// Farmer Clem's brain (Granny Hattie runs on it too): he sees along a cone that walls block, hears dashes, hops,
// rustling hay and corn decoys, grows suspicious, spots, chases along A* paths, cuts the turkey off by aiming at
// where it is heading, throws carving knives after a readable wind-up, lunges to grab at close range, searches the
// hiding places where he lost the bird, and slips on gravy. Every state carries an intent the HUD shows.

import { FARMER, TILE } from '../core/config.js';
import { T, boxHitsSolid, findPath, hideTilesNear, lineOfSight, moveBody, nearestWalkable, tileAtPoint, tileCenter, toTile } from '../core/grid.js';
import { CLEM_LINES, HATTIE_LINES } from './lines.js';

export const CHASER = {
  PATROL: 'patrol',
  SUSPICIOUS: 'suspicious',
  CHASE: 'chase',
  AIM: 'aim',
  WINDUP: 'windup',
  LUNGE: 'lunge',
  RECOVER: 'recover',
  SEARCH: 'search',
  DISTRACTED: 'distracted',
  STUNNED: 'stunned',
  GLOAT: 'gloat',
};

const HALF = 11;
const HUNTING = new Set([CHASER.CHASE, CHASER.AIM, CHASER.WINDUP, CHASER.LUNGE, CHASER.RECOVER]);
export const isHunting = (ch) => HUNTING.has(ch.state);

const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export function createChaser(kind, name, spawn, params, patrolTiles) {
  return {
    kind,
    name,
    spawn: { ...spawn },
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    facing: Math.PI,
    face: -1,
    params,
    patrol: patrolTiles.map(([c, r]) => tileCenter(c, r)),
    patrolIndex: 0,
    state: CHASER.PATROL,
    stateT: 0,
    pauseT: 0,
    suspicion: 0,
    sees: false,
    lastSeen: null,
    lostT: 0,
    investigate: null,
    searchT: 0,
    searchSpots: [],
    searchPhase: 'goto',
    pokeT: 0,
    throwCd: params.throwEvery > 0 ? params.throwEvery * 0.7 : Infinity,
    lungeCd: 0,
    aimX: 0,
    aimY: 0,
    lungeX: 0,
    lungeY: 0,
    cornering: false,
    path: null,
    pathT: 0,
    pathGoal: -1,
    walkPhase: 0,
    line: null,
    lineT: 0,
    lineCd: 1.2,
    stunT: 0,
    lookBase: Math.PI,
  };
}

/** Back to the start, calm, as after a catch. */
export function resetChaser(ch) {
  Object.assign(ch, {
    x: ch.spawn.x,
    y: ch.spawn.y,
    vx: 0,
    vy: 0,
    state: CHASER.PATROL,
    stateT: 0,
    suspicion: 0,
    sees: false,
    lastSeen: null,
    path: null,
    pathGoal: -1,
    patrolIndex: 0,
    throwCd: ch.params.throwEvery > 0 ? ch.params.throwEvery : Infinity,
  });
}

function say(ch, world, situation, force = false) {
  if (!force && ch.lineCd > 0) return;
  const book = ch.kind === 'cook' ? HATTIE_LINES : CLEM_LINES;
  const lines = book[situation];
  if (!lines) return;
  ch.line = world.rng.pick(lines);
  ch.lineT = 2.6;
  ch.lineCd = FARMER.lineEvery;
}

function setState(ch, state) {
  ch.state = state;
  ch.stateT = 0;
  ch.pauseT = 0;
  ch.path = null;
  ch.pathGoal = -1;
}

function startChase(ch, world) {
  const wasCalm = !isHunting(ch);
  setState(ch, CHASER.CHASE);
  ch.suspicion = 1;
  ch.lostT = 0;
  if (wasCalm) {
    ch.alarmT = 1.2;
    say(ch, world, 'spotted', true);
    world.events.push({ type: 'spotted', who: ch.kind });
    world.stats.spotted += 1;
  }
}

function turnToward(ch, angle, maxStep) {
  const d = angleDiff(angle, ch.facing);
  ch.facing += Math.max(-maxStep, Math.min(maxStep, d));
}

/** Whether a farmer-sized box can walk the straight line between two points. */
function clearWalk(grid, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8);
  for (let i = 1; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    if (boxHitsSolid(grid, x, y, HALF, false)) return false;
    const tile = tileAtPoint(grid, x, y);
    if (tile === T.LOW) return false;
  }
  return true;
}

/** Walk toward a point along an A* path; returns the distance left. */
function walkTo(ch, world, tx, ty, speed, dt) {
  const grid = world.grid;
  ch.pathT -= dt;
  const gc = toTile(tx);
  const gr = toTile(ty);
  const goalKey = gr * grid.cols + gc;
  if (!ch.path || ch.pathT <= 0 || ch.pathGoal !== goalKey) {
    const goal = nearestWalkable(grid, gc, gr);
    ch.path = findPath(grid, toTile(ch.x), toTile(ch.y), goal.c, goal.r) || [];
    ch.pathGoal = goalKey;
    ch.pathT = FARMER.repathEvery;
  }
  let wx = tx;
  let wy = ty;
  if (!clearWalk(grid, ch.x, ch.y, tx, ty)) {
    while (ch.path.length >= 2) {
      const next = tileCenter(ch.path[1].c, ch.path[1].r);
      if (!clearWalk(grid, ch.x, ch.y, next.x, next.y)) break;
      ch.path.shift();
    }
    if (ch.path.length > 0) {
      const c = tileCenter(ch.path[0].c, ch.path[0].r);
      wx = c.x;
      wy = c.y;
      if (Math.hypot(wx - ch.x, wy - ch.y) < 6) ch.path.shift();
    }
  }
  const dx = wx - ch.x;
  const dy = wy - ch.y;
  const d = Math.hypot(dx, dy);
  const slow = tileAtPoint(grid, ch.x, ch.y) === T.SLOW ? 0.62 : 1;
  const want = d < 2 ? 0 : speed * slow;
  const k = Math.min(1, 11 * dt);
  ch.vx += ((d > 0 ? dx / d : 0) * want - ch.vx) * k;
  ch.vy += ((d > 0 ? dy / d : 0) * want - ch.vy) * k;
  moveBody(grid, ch, ch.vx * dt, ch.vy * dt, HALF, false);
  const sp = Math.hypot(ch.vx, ch.vy);
  if (sp > 12) turnToward(ch, Math.atan2(ch.vy, ch.vx), 8 * dt);
  ch.walkPhase += sp * dt * 0.05;
  return Math.hypot(tx - ch.x, ty - ch.y);
}

function stop(ch, dt) {
  const k = Math.min(1, 10 * dt);
  ch.vx -= ch.vx * k;
  ch.vy -= ch.vy * k;
}

/** Where the turkey will be in `lead` seconds, pulled back onto ground the farmer can reach. */
function predict(world, lead) {
  const t = world.turkey;
  let x = t.x + t.vx * lead;
  let y = t.y + t.vy * lead;
  x = Math.max(TILE, Math.min(world.grid.cols * TILE - TILE, x));
  y = Math.max(TILE, Math.min(world.grid.rows * TILE - TILE, y));
  const tile = nearestWalkable(world.grid, toTile(x), toTile(y));
  const c = tileCenter(tile.c, tile.r);
  return lineOfSight(world.grid, t.x, t.y, c.x, c.y) ? c : { x: t.x, y: t.y };
}

function perceive(ch, world) {
  const t = world.turkey;
  const dx = t.x - ch.x;
  const dy = t.y - ch.y;
  const dist = Math.hypot(dx, dy);
  const sight = ch.params.sight * world.rage.sight;
  let sees = false;
  if (!t.hidden && world.turkeyActive && ch.state !== CHASER.STUNNED && ch.state !== CHASER.GLOAT && dist < sight) {
    const inCone = Math.abs(angleDiff(Math.atan2(dy, dx), ch.facing)) < FARMER.fov / 2;
    if (inCone || dist < FARMER.closeSense || (isHunting(ch) && dist < sight * 0.7)) sees = lineOfSight(world.grid, ch.x, ch.y - 8, t.x, t.y);
  }
  ch.sees = sees;
  if (sees) {
    const near = Math.max(0, Math.min(1, dist / sight));
    const rate = (FARMER.suspicionNear + (FARMER.suspicionFar - FARMER.suspicionNear) * near) * ch.params.suspicion * (ch.state === CHASER.SEARCH ? 1.6 : 1);
    ch.suspicion = Math.min(1, ch.suspicion + rate * world.dt);
    ch.lastSeen = { x: t.x, y: t.y };
    ch.lostT = 0;
  } else if (!isHunting(ch)) {
    ch.suspicion = Math.max(0, ch.suspicion - FARMER.suspicionDecay * world.dt);
  }
  return dist;
}

function hear(ch, world, dist) {
  for (const noise of world.noises) {
    const d = Math.hypot(noise.x - ch.x, noise.y - ch.y);
    if (d > noise.radius) continue;
    if (noise.kind === 'decoy') {
      if (!(isHunting(ch) && ch.sees && dist < 110) && ch.state !== CHASER.STUNNED) {
        setState(ch, CHASER.DISTRACTED);
        ch.investigate = { x: noise.x, y: noise.y };
        say(ch, world, 'decoy', true);
        world.events.push({ type: 'distracted', who: ch.kind });
        world.stats.decoys += 1;
      }
      continue;
    }
    if (ch.state === CHASER.PATROL || (ch.state === CHASER.SUSPICIOUS && noise.kind !== 'rustle')) {
      setState(ch, CHASER.SUSPICIOUS);
      ch.investigate = { x: noise.x, y: noise.y };
      ch.suspicion = Math.max(ch.suspicion, 0.35);
      say(ch, world, 'suspicious');
    } else if (ch.state === CHASER.SEARCH) {
      ch.lastSeen = { x: noise.x, y: noise.y };
      ch.searchPhase = 'goto';
      ch.suspicion = Math.max(ch.suspicion, 0.6);
    }
  }
}

function startSearch(ch, world) {
  setState(ch, CHASER.SEARCH);
  ch.searchT = 0;
  ch.searchPhase = 'goto';
  const from = ch.lastSeen ?? { x: ch.x, y: ch.y };
  ch.searchSpots = hideTilesNear(world.grid, from.x, from.y, 5).slice(0, 3).map((s) => tileCenter(s.c, s.r));
  say(ch, world, 'lost', true);
  world.events.push({ type: 'lost', who: ch.kind });
}

function contact(ch, world, dist) {
  const t = world.turkey;
  if (dist > FARMER.catchRadius || t.hopping || t.invuln > 0 || !world.turkeyActive) return;
  if (t.hidden) {
    flush(ch, world);
    return;
  }
  if (!isHunting(ch)) {
    startChase(ch, world);
    ch.lungeCd = 0.35;
    return;
  }
  setState(ch, CHASER.GLOAT);
  say(ch, world, 'caught', true);
  world.catchTurkey(ch);
}

function flush(ch, world) {
  world.turkey.revealT = 1.1;
  world.turkey.hidden = false;
  say(ch, world, 'flush', true);
  world.events.push({ type: 'flushed', who: ch.kind });
  startChase(ch, world);
}

/** One step of a chaser. */
export function updateChaser(ch, world, dt) {
  ch.stateT += dt;
  ch.alarmT = Math.max(0, (ch.alarmT ?? 0) - dt);
  ch.lineT = Math.max(0, ch.lineT - dt);
  ch.lineCd = Math.max(0, ch.lineCd - dt);
  ch.throwCd -= dt * (1 / world.rage.throwGap);
  ch.lungeCd = Math.max(0, ch.lungeCd - dt);
  const t = world.turkey;
  const dist = perceive(ch, world);
  hear(ch, world, dist);

  for (const slick of world.slicks) {
    if (!slick.used && ch.state !== CHASER.STUNNED && Math.hypot(slick.x - ch.x, slick.y - ch.y) < 22) {
      slick.used = true;
      setState(ch, CHASER.STUNNED);
      ch.stunT = FARMER.stunTime;
      say(ch, world, 'slip', true);
      world.events.push({ type: 'slip', who: ch.kind });
      world.stats.slips += 1;
    }
  }

  if (ch.suspicion >= 1 && !isHunting(ch) && ch.state !== CHASER.STUNNED && ch.state !== CHASER.GLOAT && ch.state !== CHASER.DISTRACTED) startChase(ch, world);

  const speedChase = ch.params.chaseSpeed * world.rage.speed;
  switch (ch.state) {
    case CHASER.PATROL: {
      const target = ch.patrol[ch.patrolIndex % ch.patrol.length];
      if (ch.pauseT > 0) {
        ch.pauseT -= dt;
        stop(ch, dt);
        ch.facing = ch.lookBase + Math.sin((0.7 - ch.pauseT) * 4.2) * 0.9;
        if (ch.pauseT <= 0) ch.patrolIndex += 1;
      } else if (walkTo(ch, world, target.x, target.y, ch.params.patrolSpeed, dt) < 10) {
        ch.pauseT = 0.7;
        ch.lookBase = ch.facing;
      }
      if (ch.sees && ch.suspicion > 0.22) {
        setState(ch, CHASER.SUSPICIOUS);
        ch.investigate = { ...ch.lastSeen };
        say(ch, world, 'suspicious', true);
        world.events.push({ type: 'suspicious', who: ch.kind });
      } else if (world.rng.chance(dt * 0.12)) say(ch, world, 'patrol');
      break;
    }
    case CHASER.SUSPICIOUS: {
      if (ch.sees) ch.investigate = { ...ch.lastSeen };
      const left = walkTo(ch, world, ch.investigate.x, ch.investigate.y, ch.params.patrolSpeed * 1.2, dt);
      if (ch.sees) turnToward(ch, Math.atan2(t.y - ch.y, t.x - ch.x), 6 * dt);
      if (left < 16 && !ch.sees) {
        ch.lastSeen = { ...ch.investigate };
        startSearch(ch, world);
        ch.searchT = FARMER.searchTime * 0.5;
      }
      if (ch.stateT > 7 || ch.suspicion <= 0) setState(ch, CHASER.PATROL);
      break;
    }
    case CHASER.CHASE: {
      let target;
      ch.cornering = false;
      if (ch.sees) {
        if (dist > 150 && t.speed > 90) {
          target = predict(world, 0.6);
          ch.cornering = Math.hypot(target.x - t.x, target.y - t.y) > 40;
          if (ch.cornering) say(ch, world, 'corner');
        } else target = { x: t.x, y: t.y };
      } else {
        target = ch.lastSeen ?? { x: t.x, y: t.y };
        ch.lostT += dt;
        if (ch.lostT > FARMER.loseSightTime) {
          startSearch(ch, world);
          break;
        }
      }
      walkTo(ch, world, target.x, target.y, speedChase, dt);
      if (ch.sees) turnToward(ch, Math.atan2(t.y - ch.y, t.x - ch.x), 10 * dt);
      if (ch.sees && dist < FARMER.lungeRange && ch.lungeCd <= 0 && !t.hopping) {
        setState(ch, CHASER.WINDUP);
      } else if (ch.sees && ch.params.throwEvery > 0 && ch.throwCd <= 0 && dist > FARMER.throwMin && dist < FARMER.throwMax) {
        setState(ch, CHASER.AIM);
        ch.aimX = t.x;
        ch.aimY = t.y;
        say(ch, world, 'aim', true);
        world.events.push({ type: 'aim', who: ch.kind });
      } else if (world.rng.chance(dt * 0.25)) say(ch, world, 'chase');
      break;
    }
    case CHASER.AIM: {
      stop(ch, dt);
      if (ch.stateT < FARMER.aimTime - 0.2) {
        const lead = predict(world, Math.min(0.5, dist / 900));
        ch.aimX = lead.x;
        ch.aimY = lead.y;
      }
      turnToward(ch, Math.atan2(ch.aimY - ch.y, ch.aimX - ch.x), 12 * dt);
      if (ch.stateT >= FARMER.aimTime) {
        const ax = ch.aimX - ch.x;
        const ay = ch.aimY - (ch.y - 14);
        const al = Math.hypot(ax, ay) || 1;
        world.spawnKnife(ch.x + (ax / al) * 18, ch.y - 14 + (ay / al) * 18, ax / al, ay / al, 'throw');
        ch.throwCd = ch.params.throwEvery * world.rng.range(0.8, 1.25);
        setState(ch, CHASER.CHASE);
      }
      break;
    }
    case CHASER.WINDUP: {
      stop(ch, dt);
      turnToward(ch, Math.atan2(t.y - ch.y, t.x - ch.x), 12 * dt);
      if (ch.stateT >= FARMER.lungeWindup) {
        const lx = t.x - ch.x;
        const ly = t.y - ch.y;
        const ll = Math.hypot(lx, ly) || 1;
        ch.lungeX = lx / ll;
        ch.lungeY = ly / ll;
        setState(ch, CHASER.LUNGE);
        world.events.push({ type: 'lunge', who: ch.kind });
      }
      break;
    }
    case CHASER.LUNGE: {
      ch.vx = ch.lungeX * FARMER.lungeSpeed;
      ch.vy = ch.lungeY * FARMER.lungeSpeed;
      moveBody(world.grid, ch, ch.vx * dt, ch.vy * dt, HALF, false);
      if (ch.stateT >= FARMER.lungeTime) {
        setState(ch, CHASER.RECOVER);
        ch.lungeCd = FARMER.lungeCooldown;
        if (t.hopping && Math.hypot(t.x - ch.x, t.y - ch.y) < 60) world.events.push({ type: 'dodgeGrab', who: ch.kind });
      }
      break;
    }
    case CHASER.RECOVER: {
      stop(ch, dt);
      if (ch.stateT >= FARMER.recoverTime) setState(ch, CHASER.CHASE);
      break;
    }
    case CHASER.SEARCH: {
      ch.searchT += dt;
      const from = ch.lastSeen ?? { x: ch.x, y: ch.y };
      if (ch.searchPhase === 'goto') {
        if (walkTo(ch, world, from.x, from.y, speedChase * 0.72, dt) < 18 || ch.stateT > 4) {
          ch.searchPhase = 'look';
          ch.stateT = 0;
          ch.lookBase = ch.facing;
        }
      } else if (ch.searchPhase === 'look') {
        stop(ch, dt);
        ch.facing = ch.lookBase + Math.sin(ch.stateT * 3.4) * 1.5;
        if (ch.stateT > 1.4) {
          ch.searchPhase = 'check';
          ch.stateT = 0;
          say(ch, world, 'search');
        }
      } else if (ch.searchSpots.length > 0) {
        const spot = ch.searchSpots[0];
        if (ch.pokeT > 0) {
          ch.pokeT -= dt;
          stop(ch, dt);
          if (t.hidden && t.inHide && Math.hypot(t.x - spot.x, t.y - spot.y) < TILE * 1.3) {
            flush(ch, world);
            break;
          }
          if (ch.pokeT <= 0) ch.searchSpots.shift();
        } else if (walkTo(ch, world, spot.x, spot.y, ch.params.patrolSpeed * 1.25, dt) < 20 || ch.stateT > 3.5) {
          ch.pokeT = 0.6;
          ch.stateT = 0;
        }
      } else {
        walkTo(ch, world, from.x + Math.cos(ch.searchT) * 60, from.y + Math.sin(ch.searchT) * 60, ch.params.patrolSpeed, dt);
      }
      if (ch.searchT > FARMER.searchTime) {
        say(ch, world, 'giveUp', true);
        setState(ch, CHASER.PATROL);
        ch.suspicion = 0;
        world.events.push({ type: 'giveUp', who: ch.kind });
      }
      break;
    }
    case CHASER.DISTRACTED: {
      const left = walkTo(ch, world, ch.investigate.x, ch.investigate.y, speedChase * 0.8, dt);
      if (left < 20) {
        stop(ch, dt);
        ch.pauseT += dt;
      }
      if (ch.pauseT > 1.4 || ch.stateT > FARMER.distractTime + 3) {
        ch.pauseT = 0;
        ch.lastSeen = { ...ch.investigate };
        ch.suspicion = 0.5;
        startSearch(ch, world);
      }
      break;
    }
    case CHASER.STUNNED: {
      stop(ch, dt);
      ch.stunT -= dt;
      if (ch.stunT <= 0) {
        if (ch.suspicion > 0.5 && ch.lastSeen) setState(ch, CHASER.CHASE);
        else startSearch(ch, world);
      }
      break;
    }
    case CHASER.GLOAT: {
      stop(ch, dt);
      break;
    }
    default:
      break;
  }
  if (Math.abs(ch.vx) > 10) ch.face = Math.sign(ch.vx);
  else if (ch.state === CHASER.AIM || ch.state === CHASER.WINDUP) ch.face = Math.sign(t.x - ch.x) || ch.face;
  if (ch.state !== CHASER.STUNNED && ch.state !== CHASER.GLOAT) contact(ch, world, Math.hypot(t.x - ch.x, t.y - ch.y));
}

/** What the chaser is about to do, for the HUD: a short label, a line of detail, an icon and a colour key. */
export function chaserIntent(ch, hideName) {
  switch (ch.state) {
    case CHASER.PATROL:
      return { icon: '...', label: 'PATROLLING', detail: 'Walking his rounds', tone: 'calm' };
    case CHASER.SUSPICIOUS:
      return { icon: '?', label: 'SUSPICIOUS', detail: 'Coming to look', tone: 'warn' };
    case CHASER.CHASE:
      return ch.cornering
        ? { icon: '!', label: 'CUTTING YOU OFF', detail: 'Heading where you\'re going', tone: 'alert' }
        : { icon: '!', label: 'CHASING YOU', detail: ch.sees ? 'Eyes on you!' : 'Running to where he saw you', tone: 'alert' };
    case CHASER.AIM:
      return { icon: '!', label: 'AIMING A KNIFE', detail: 'Dodge sideways or hop!', tone: 'alert' };
    case CHASER.WINDUP:
    case CHASER.LUNGE:
      return { icon: '!!', label: 'GRABBING!', detail: 'Hop to slip the grab!', tone: 'alert' };
    case CHASER.RECOVER:
      return { icon: '~', label: 'CATCHING BREATH', detail: 'Now run!', tone: 'warn' };
    case CHASER.SEARCH:
      return { icon: '?', label: 'SEARCHING', detail: `Checking the ${hideName}`, tone: 'warn' };
    case CHASER.DISTRACTED:
      return { icon: '?', label: 'DISTRACTED', detail: 'Off after your corn decoy', tone: 'calm' };
    case CHASER.STUNNED:
      return { icon: '*', label: 'SLIPPED!', detail: 'Flat on the gravy', tone: 'calm' };
    case CHASER.GLOAT:
      return { icon: '!', label: 'GOT YOU!', detail: 'Into the roasting pan', tone: 'alert' };
    default:
      return { icon: '', label: '', detail: '', tone: 'calm' };
  }
}


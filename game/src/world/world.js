// One stage in play: the turkey, Farmer Clem (and Granny Hattie in the kitchen), the ovens, knives, items and
// particles, the dinner clock and the stage's result. stepWorld advances it one fixed step from the player's
// intent; everything random draws on streams seeded from the run, so a seed and an input replay exactly.

import { DIFFICULTY, SCORE, STEP, TURKEY } from '../core/config.js';
import { T, tileAtPoint, tileCenter } from '../core/grid.js';
import { streamFor } from '../core/rng.js';
import { breakCombo, createCombo, pushCombo, updateCombo } from './combo.js';
import { CHASER, createChaser, isHunting, resetChaser, updateChaser } from './farmer.js';
import { createKnife, createOven, createRack, updateKnives, updateOvens, updateRacks } from './hazards.js';
import { buildGrid, placeGoals, placePowerups, scatterCorn } from './level.js';
import { CLEM_LINES, HATTIE_LINES, TOM_LINES } from './lines.js';
import { ambientParticles, spawnParticles, updateParticles } from './particles.js';
import { objectiveProgress, selectNextItem, updatePickups, updateThrowables, useItem } from './pickups.js';
import { createTurkey, respawnTurkey, updateTurkey } from './turkey.js';

export const HIDE_NAMES = { farmyard: 'hay', barn: 'hay', pantry: 'flour sacks', kitchen: 'tablecloth' };

/** How hard the chasers press: the difficulty's multipliers, sharpened once the dinner bell rings. */
function rageFor(session, enraged) {
  const d = DIFFICULTY[session.difficulty] ?? DIFFICULTY.normal;
  return enraged ? { speed: d.speed * 1.14, sight: d.sight * 1.15, throwGap: d.throwGap * 0.75 } : { speed: d.speed, sight: d.sight, throwGap: d.throwGap };
}

export function createWorld(stage, session) {
  const grid = buildGrid(stage);
  const rng = streamFor(session.seed, `stage-${stage.id}-${session.attempt}`);
  const fxRng = streamFor(session.seed, `fx-${stage.id}-${session.attempt}`);
  const world = {
    stage,
    session,
    grid,
    rng,
    fxRng,
    dt: STEP,
    time: 0,
    clock: stage.timeLimit,
    turkey: createTurkey(grid.spawn),
    chasers: [createChaser('farmer', 'Farmer Clem', grid.farmerSpawn, stage.farmer, stage.patrol)],
    ovens: [],
    racks: stage.racks.map(createRack),
    knives: [],
    corn: [],
    goals: placeGoals(stage),
    powerups: placePowerups(stage),
    decoys: [],
    slicks: [],
    particles: [],
    popups: [],
    noises: [],
    events: [],
    combo: createCombo(),
    rage: rageFor(session, false),
    enraged: false,
    exitOpen: false,
    turkeyActive: true,
    respawnT: 0,
    result: null,
    resultT: 0,
    stats: { spotted: 0, nearMisses: 0, hopKnives: 0, corn: 0, hides: 0, decoys: 0, slips: 0, hits: 0, caught: 0, sneaks: 0, time: 0 },
    shake: 0,
    flash: 0,
    flashTone: 'red',
    tomLine: null,
    tomLineT: 0,
    tomLineCd: 0,
    sneakCd: 0,
    camera: { x: 0, y: 0 },
  };
  world.ovens = stage.ovens.map((def, i) => createOven(def, i, streamFor(session.seed, `oven-${stage.id}-${i}`)));
  world.corn = scatterCorn(grid, stage, streamFor(session.seed, `corn-${stage.id}`));
  if (stage.cook) world.chasers.push(createChaser('cook', stage.cook.name, tileCenter(stage.cook.spawn[0], stage.cook.spawn[1]), stage.cook, stage.cook.patrol));

  world.addScore = (n) => {
    session.score += Math.round(n);
  };
  world.spawnParticles = (kind, x, y, count, area) => spawnParticles(world, kind, x, y, count, area);
  world.spawnKnife = (x, y, dx, dy, from) => {
    world.knives.push(createKnife(x, y, dx, dy, from));
    world.events.push({ type: from === 'rack' ? 'rackKnife' : 'throw', x, y });
  };
  world.tomSays = (lines, force = false) => {
    if (!force && world.tomLineCd > 0) return;
    world.tomLine = world.rng.pick(lines);
    world.tomLineT = 1.8;
    world.tomLineCd = 3.2;
  };
  world.nearMiss = (kind, x, y) => {
    if (kind === 'hop') {
      world.stats.hopKnives += 1;
      session.totals.hopKnives += 1;
      pushCombo(world, SCORE.hopKnife, 'HOPPED IT!', x, y - 70, 'gold');
    } else {
      world.stats.nearMisses += 1;
      session.totals.nearMisses += 1;
      pushCombo(world, SCORE.nearMiss, kind === 'flame' ? 'TOO HOT!' : 'NEAR MISS!', x, y - 70, kind === 'flame' ? 'fire' : 'gold');
    }
    world.tomSays(TOM_LINES.nearMiss);
    world.events.push({ type: 'nearMiss', kind });
  };
  world.hurtTurkey = (kind, fromX, fromY) => {
    const t = world.turkey;
    if (t.invuln > 0 || !world.turkeyActive) return;
    session.lives -= 1;
    world.stats.hits += 1;
    t.invuln = TURKEY.hurtInvuln;
    t.hurtT = 0.5;
    const dx = t.x - fromX;
    const dy = t.y - fromY;
    const d = Math.hypot(dx, dy) || 1;
    t.vx = (dx / d) * 260;
    t.vy = (dy / d) * 260;
    breakCombo(world.combo);
    world.spawnParticles('feather', t.x, t.y - 12, 14);
    world.shake = 9;
    world.flash = 0.35;
    world.flashTone = kind === 'flame' ? 'fire' : 'red';
    world.popups = world.popups.filter((q) => !q.big);
    world.popups.push({ text: kind === 'flame' ? 'SINGED!' : 'NICKED!', x: t.x, y: t.y - 84, t: 0, life: 1.2, big: true, tone: 'bad' });
    world.tomSays(TOM_LINES.hit, true);
    world.events.push({ type: 'hit', kind });
    if (session.lives <= 0) endInCapture();
  };
  world.catchTurkey = (ch) => {
    if (!world.turkeyActive) return;
    session.lives -= 1;
    world.stats.caught += 1;
    breakCombo(world.combo);
    world.turkeyActive = false;
    world.respawnT = 1.4;
    world.shake = 12;
    world.flash = 0.5;
    world.flashTone = 'red';
    world.spawnParticles('feather', world.turkey.x, world.turkey.y - 12, 20);
    world.popups = world.popups.filter((q) => !q.big);
    world.popups.push({ text: 'CAUGHT!', x: world.turkey.x, y: world.turkey.y - 44, t: 0, life: 1.4, big: true, tone: 'bad' });
    world.events.push({ type: 'caught', who: ch.kind });
    if (session.lives <= 0) endInCapture();
  };
  function endInCapture() {
    world.turkeyActive = false;
    world.result = 'caught';
    world.resultT = 0;
    world.respawnT = 0;
    session.caughtBy = world.chasers[0].name;
    world.events.push({ type: 'gameOver' });
  }
  world.objectives = () => objectiveProgress(world);
  world.tomSays(TOM_LINES.start, true);
  snapCamera(world);
  return world;
}

/** How much the field is magnified on screen; the camera keeps Tom (and a hunter close behind him) in view. */
export const CAMERA_ZOOM = 1.28;

/** Where the camera wants to centre: on Tom, leaning toward the nearest chaser who is hunting him. */
function cameraTarget(world) {
  const t = world.turkey;
  let fx = t.x;
  let fy = t.y - 20;
  let best = Infinity;
  for (const ch of world.chasers) {
    const d = Math.hypot(ch.x - t.x, ch.y - t.y);
    if (isHunting(ch) && d < best && d < 420) {
      best = d;
      fx = t.x + (ch.x - t.x) * 0.38;
      fy = t.y - 20 + (ch.y - t.y) * 0.38;
    }
  }
  const halfW = world.grid.cols * 16 / CAMERA_ZOOM;
  const halfH = world.grid.rows * 16 / CAMERA_ZOOM;
  return {
    x: Math.max(halfW, Math.min(world.grid.cols * 32 - halfW, fx)),
    y: Math.max(halfH, Math.min(world.grid.rows * 32 - halfH, fy)),
  };
}

export function snapCamera(world) {
  world.camera = cameraTarget(world);
}

function followCamera(world, dt) {
  const target = cameraTarget(world);
  const k = Math.min(1, 5 * dt);
  world.camera.x += (target.x - world.camera.x) * k;
  world.camera.y += (target.y - world.camera.y) * k;
}

/** A point on the field's screen area (0..960, 0..704) as a world point, through the camera. */
export function screenToWorld(world, sx, sy) {
  return {
    x: world.camera.x + (sx - world.grid.cols * 16) / CAMERA_ZOOM,
    y: world.camera.y + (sy - world.grid.rows * 16) / CAMERA_ZOOM,
  };
}

export const isExitTile = (world, x, y) => tileAtPoint(world.grid, x, y) === T.EXIT;

/** The player's intent for one step: a move direction and button presses (see game/controls). */
export const NO_INTENT = Object.freeze({ moveX: 0, moveY: 0, hop: false, dash: false, use: false, swap: false, throwAt: null });

export function stepWorld(world, intent) {
  const dt = world.dt;
  world.time += dt;
  world.events = [];
  world.noises = [];
  world.tomLineT = Math.max(0, world.tomLineT - dt);
  world.tomLineCd = Math.max(0, world.tomLineCd - dt);
  world.shake = Math.max(0, world.shake - dt * 30);
  world.flash = Math.max(0, world.flash - dt);
  world.sneakCd = Math.max(0, world.sneakCd - dt);
  for (const p of world.popups) p.t += dt;
  world.popups = world.popups.filter((p) => p.t < p.life);

  if (world.result) {
    world.resultT += dt;
    updateParticles(world, dt);
    for (const ch of world.chasers) {
      ch.lineT = Math.max(0, ch.lineT - dt);
    }
    return world.events;
  }

  world.stats.time += dt;
  if (!world.enraged) {
    world.clock = Math.max(0, world.clock - dt);
    if (world.clock <= 0) {
      world.enraged = true;
      world.rage = rageFor(world.session, true);
      world.events.push({ type: 'enraged' });
      for (const ch of world.chasers) {
        ch.line = world.rng.pick((ch.kind === 'cook' ? HATTIE_LINES : CLEM_LINES).enraged);
        ch.lineT = 2.6;
      }
    }
  }

  if (!world.turkeyActive && world.respawnT > 0) {
    world.respawnT -= dt;
    if (world.respawnT <= 0) {
      respawnTurkey(world.turkey, world.grid.spawn);
      for (const ch of world.chasers) resetChaser(ch);
      world.knives = [];
      world.turkeyActive = true;
      world.events.push({ type: 'respawn' });
    }
  }

  if (world.turkeyActive) {
    updateTurkey(world.turkey, intent, world, dt);
    if (intent.swap) selectNextItem(world.session);
    if (intent.throwAt) {
      const slot = world.session.items.findIndex((it) => it.kind === 'decoy');
      if (slot >= 0) {
        world.session.selected = slot;
        useItem(world, intent.throwAt.x, intent.throwAt.y);
      }
    } else if (intent.use) useItem(world);
    if (world.turkey.dashT > 0 && world.fxRng.chance(0.6)) world.spawnParticles('dust', world.turkey.x, world.turkey.y, 1);
  }

  for (const ch of world.chasers) updateChaser(ch, world, dt);
  if (world.events.some((e) => e.type === 'spotted')) {
    world.flash = Math.max(world.flash, 0.3);
    world.flashTone = 'warn';
  }
  updateOvens(world, dt);
  updateRacks(world, dt);
  updateKnives(world, dt);
  updateThrowables(world, dt);
  updatePickups(world);
  updateCombo(world.combo, dt);
  sneakPast(world);
  if (world.turkey.hidden && world.turkey.hiddenFor < dt * 1.5) {
    world.stats.hides += 1;
    world.session.totals.hides += 1;
  }

  const progress = objectiveProgress(world);
  if (progress.allDone && !world.exitOpen) {
    world.exitOpen = true;
    world.events.push({ type: 'exitOpen' });
    for (const ch of world.chasers) {
      ch.line = world.rng.pick((ch.kind === 'cook' ? HATTIE_LINES : CLEM_LINES).exitOpen);
      ch.lineT = 2.6;
    }
  }
  if (world.exitOpen && world.turkeyActive && isExitTile(world, world.turkey.x, world.turkey.y)) {
    world.result = 'clear';
    world.resultT = 0;
    world.turkeyActive = false;
    world.events.push({ type: 'stageClear' });
  }

  ambientParticles(world, dt);
  updateParticles(world, dt);
  followCamera(world, dt);
  return world.events;
}

/** Hidden in cover while Clem walks right past: a big bonus once per close call. */
function sneakPast(world) {
  const t = world.turkey;
  if (!t.hidden || world.sneakCd > 0) return;
  for (const ch of world.chasers) {
    if (ch.state === CHASER.STUNNED) continue;
    if (Math.hypot(ch.x - t.x, ch.y - t.y) < 64 && (ch.state === CHASER.SEARCH || isHunting(ch) || ch.state === CHASER.PATROL)) {
      world.sneakCd = 4;
      world.stats.sneaks += 1;
      world.session.totals.sneaks += 1;
      pushCombo(world, 150, 'SO CLOSE!', t.x, t.y - 96, 'blue');
      world.events.push({ type: 'sneak' });
      return;
    }
  }
}

/** The worst threat on screen right now, for the music and the alert meter: calm, warn or alert. */
export function threatLevel(world) {
  let level = 0;
  for (const ch of world.chasers) {
    if (isHunting(ch)) level = Math.max(level, 2);
    else if (ch.state === CHASER.SUSPICIOUS || ch.state === CHASER.SEARCH || ch.suspicion > 0.3) level = Math.max(level, 1);
  }
  return level;
}

/** The highest suspicion any chaser holds, 0..1. */
export const alertValue = (world) => Math.max(...world.chasers.map((ch) => (isHunting(ch) ? 1 : ch.suspicion)));


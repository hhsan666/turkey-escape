// The dangers besides Clem himself: ovens that rattle, glow and then blast a jet of flame out of their door on a
// readable beat (or sit dark once their dial is taken), carving knives that Clem throws or wall racks fire, which
// stick quivering in the walls, and the near misses both of them hand out when the turkey slips past by a feather.

import { KNIFE, OVEN, TILE } from '../core/config.js';
import { blocksSight, tileAtPoint } from '../core/grid.js';

export function createOven(def, index, rng) {
  return {
    index,
    c: def.c,
    r: def.r,
    face: def.face,
    kind: def.kind,
    x: def.c * TILE + TILE,
    y: def.r * TILE + TILE,
    phase: 'idle',
    t: 0,
    idleTime: 1.2 + def.phase * 3,
    off: false,
    blasts: 0,
    nearMissed: false,
    singed: false,
    rng,
  };
}

/** The flame jet's rectangle right now (zero length when not blasting), stopped by the first wall it meets. */
export function flameRect(oven, grid) {
  let length = 0;
  if (oven.phase === 'blast') {
    const grow = Math.min(1, oven.t / 0.15);
    const fade = Math.min(1, (OVEN.blastTime - oven.t) / 0.15);
    length = OVEN.flameLength * Math.max(0, Math.min(grow, fade));
  }
  const w = OVEN.flameWidth;
  const x0 = oven.c * TILE;
  const y0 = oven.r * TILE;
  const reach = (sx, sy, dx, dy) => {
    for (let d = 4; d < length; d += 6) if (blocksSight(tileAtPoint(grid, sx + dx * d, sy + dy * d))) return d;
    return length;
  };
  switch (oven.face) {
    case 'up': {
      const l = reach(x0 + TILE, y0, 0, -1);
      return { x: x0 + TILE - w / 2, y: y0 - l, w, h: l, length: l };
    }
    case 'left': {
      const l = reach(x0, y0 + TILE, -1, 0);
      return { x: x0 - l, y: y0 + TILE - w / 2, w: l, h: w, length: l };
    }
    case 'right': {
      const l = reach(x0 + 2 * TILE, y0 + TILE, 1, 0);
      return { x: x0 + 2 * TILE, y: y0 + TILE - w / 2, w: l, h: w, length: l };
    }
    default: {
      const l = reach(x0 + TILE, y0 + 2 * TILE, 0, 1);
      return { x: x0 + TILE - w / 2, y: y0 + 2 * TILE, w, h: l, length: l };
    }
  }
}

const distToRect = (px, py, r) => {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
};

export function updateOvens(world, dt) {
  const t = world.turkey;
  for (const oven of world.ovens) {
    if (oven.off) {
      oven.phase = 'off';
      continue;
    }
    oven.t += dt;
    if (oven.phase === 'idle' && oven.t >= oven.idleTime) {
      oven.phase = 'warn';
      oven.t = 0;
      world.events.push({ type: 'ovenWarn', x: oven.x, y: oven.y });
    } else if (oven.phase === 'warn' && oven.t >= OVEN.warnTime) {
      oven.phase = 'blast';
      oven.t = 0;
      oven.blasts += 1;
      oven.nearMissed = false;
      oven.singed = false;
      world.events.push({ type: 'ovenBlast', x: oven.x, y: oven.y });
      world.shake = Math.max(world.shake, 3);
    } else if (oven.phase === 'blast' && oven.t >= OVEN.blastTime) {
      oven.phase = 'idle';
      oven.t = 0;
      oven.idleTime = oven.rng.range(1.7, 2.9) * (world.enraged ? 0.75 : 1);
    }
    if (oven.phase !== 'blast' || !world.turkeyActive) continue;
    const rect = flameRect(oven, world.grid);
    if (rect.length < 6) continue;
    if (oven.t > 0.08) world.spawnParticles('flame', rect.x + rect.w / 2, rect.y + rect.h / 2, 1, rect);
    const d = distToRect(t.x, t.y - 6, rect);
    if (d < 9 && t.invuln <= 0 && !oven.singed) {
      oven.singed = true;
      world.hurtTurkey('flame', rect.x + rect.w / 2, rect.y + rect.h / 2);
    } else if (d < OVEN.nearMiss && !oven.nearMissed && !oven.singed && t.invuln <= 0) {
      oven.nearMissed = true;
      world.nearMiss('flame', t.x, t.y - 30);
    }
  }
}

export function createRack(def) {
  const dirs = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
  const [dx, dy] = dirs[def.face];
  return {
    c: def.c,
    r: def.r,
    face: def.face,
    dx,
    dy,
    x: def.c * TILE + TILE / 2 + dx * (TILE / 2 + 4),
    y: def.r * TILE + TILE / 2 + dy * (TILE / 2 + 4),
    period: def.period,
    t: def.phase,
    warn: false,
  };
}

export function updateRacks(world, dt) {
  for (const rack of world.racks) {
    rack.t += dt * (world.enraged ? 1.2 : 1);
    rack.warn = rack.t > rack.period - 0.65;
    if (rack.t >= rack.period) {
      rack.t -= rack.period;
      world.spawnKnife(rack.x, rack.y, rack.dx, rack.dy, 'rack');
      world.events.push({ type: 'rackFire', x: rack.x, y: rack.y });
    }
  }
}

export function createKnife(x, y, dx, dy, from) {
  return {
    x,
    y,
    dx,
    dy,
    from,
    speed: from === 'rack' ? KNIFE.rackSpeed : KNIFE.speed,
    angle: Math.atan2(dy, dx),
    stuck: false,
    stuckT: 0,
    life: 3.2,
    minDist: Infinity,
    underHop: false,
    resolved: false,
    age: 0,
  };
}

/** Knives fly, spin (thrown ones), stick in walls, hit the turkey unless it hops over, or grant a near miss. */
export function updateKnives(world, dt) {
  const t = world.turkey;
  const keep = [];
  for (const knife of world.knives) {
    knife.age += dt;
    if (knife.stuck) {
      knife.stuckT += dt;
      if (knife.stuckT < KNIFE.stickTime) keep.push(knife);
      continue;
    }
    const travel = knife.speed * dt;
    const steps = Math.max(1, Math.ceil(travel / 6));
    let gone = false;
    for (let i = 0; i < steps && !gone; i += 1) {
      const nx = knife.x + (knife.dx * travel) / steps;
      const ny = knife.y + (knife.dy * travel) / steps;
      if (blocksSight(tileAtPoint(world.grid, nx, ny)) && knife.age > 0.04) {
        knife.stuck = true;
        world.events.push({ type: 'thunk', x: nx, y: ny });
        world.spawnParticles('spark', nx, ny, 5);
        break;
      }
      knife.x = nx;
      knife.y = ny;
      if (knife.resolved || !world.turkeyActive) continue;
      const d = Math.hypot(knife.x - t.x, knife.y - (t.y - 10));
      if (d < KNIFE.radius + 11) {
        if (t.hopping && t.height > 8) knife.underHop = true;
        else if (t.invuln <= 0) {
          knife.resolved = true;
          gone = true;
          world.hurtTurkey('knife', knife.x, knife.y);
        }
      }
      if (d < knife.minDist) knife.minDist = d;
      else if (!knife.resolved && knife.minDist < KNIFE.nearMiss && d > knife.minDist + 8) {
        knife.resolved = true;
        if (t.invuln <= 0 || knife.underHop) world.nearMiss(knife.underHop ? 'hop' : 'knife', t.x, t.y - 34);
      }
    }
    if (knife.from === 'throw') knife.angle += dt * 17;
    knife.life -= dt;
    if (!gone && knife.life > 0) keep.push(knife);
  }
  world.knives = keep;
}

// A simple autopilot that plays Tom the way a careful player does: walk the A* path to the nearest objective (then
// the exit), grab corn and power-ups on the way, hop knives that are about to hit, wait out an oven's blast, dash
// away from a close Clem and hop his grab. The title screen's demo, the screenshot scenes and the dev checks use it.

import { TILE } from '../core/config.js';
import { findPath, hideTilesNear, tileCenter, toTile } from '../core/grid.js';
import { CHASER, isHunting } from '../world/farmer.js';
import { flameRect } from '../world/hazards.js';

export function createAutopilot(options = {}) {
  return { path: null, pathT: 0, goalKey: '', hopCd: 0, hideSpot: null, hideT: 0, options };
}

/** When a chaser is onto Tom, the nearest hiding tile closer to Tom than to any chaser, if one is near. */
function hidingSpotFor(world) {
  const t = world.turkey;
  let best = null;
  for (const spot of hideTilesNear(world.grid, t.x, t.y, 5)) {
    const p = tileCenter(spot.c, spot.r);
    const mine = Math.hypot(p.x - t.x, p.y - t.y);
    if (world.chasers.some((ch) => Math.hypot(p.x - ch.x, p.y - ch.y) < mine + 40)) continue;
    best = p;
    break;
  }
  return best;
}

function nearestOf(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const item of list) {
    const d = Math.hypot(item.x - x, item.y - y);
    if (d < bestD) {
      bestD = d;
      best = item;
    }
  }
  return best ? { item: best, d: bestD } : null;
}

function inRect(x, y, r, pad) {
  return x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;
}

export function autopilotIntent(ap, world) {
  const t = world.turkey;
  const intent = { moveX: 0, moveY: 0, hop: false, dash: false, use: false, swap: false, throwAt: null };
  if (!world.turkeyActive) return intent;
  ap.pathT -= world.dt;
  ap.hopCd -= world.dt;

  let target = null;
  if (ap.options.hideWhenChased) {
    const alarmed = world.chasers.some((ch) => isHunting(ch) || ch.state === CHASER.SEARCH || ch.state === CHASER.SUSPICIOUS);
    if (alarmed && !ap.hideSpot) ap.hideSpot = hidingSpotFor(world);
    if (!alarmed) {
      ap.hideSpot = null;
      ap.hideT = 0;
    }
    if (ap.hideSpot) {
      ap.hideT += world.dt;
      if (ap.hideT > 9) ap.hideSpot = null;
      else if (t.inHide && Math.hypot(ap.hideSpot.x - t.x, ap.hideSpot.y - t.y) < 12) return intent;
      else target = ap.hideSpot;
    }
  }
  const goals = world.goals.filter((g) => !g.taken);
  if (!target && ap.options.target) target = ap.options.target;
  if (!target) {
    if (goals.length > 0) target = nearestOf(goals, t.x, t.y).item;
    else if (world.exitOpen) {
      const exit = world.grid.exits[0];
      target = tileCenter(exit.c, exit.r);
    }
    const power = nearestOf(world.powerups.filter((p) => !p.taken), t.x, t.y);
    if (power && power.d < 150 && !ap.options.ignorePowerups) target = power.item;
    const corn = nearestOf(world.corn.filter((k) => !k.taken), t.x, t.y);
    if (corn && corn.d < 70) target = corn.item;
  }
  if (!target) return intent;

  const key = `${toTile(target.x)},${toTile(target.y)}`;
  if (!ap.path || ap.pathT <= 0 || ap.goalKey !== key) {
    ap.path = findPath(world.grid, toTile(t.x), toTile(t.y), toTile(target.x), toTile(target.y)) || [];
    ap.goalKey = key;
    ap.pathT = 0.35;
  }
  let wx = target.x;
  let wy = target.y;
  if (ap.path.length > 1) {
    const c = tileCenter(ap.path[0].c, ap.path[0].r);
    wx = c.x;
    wy = c.y;
    if (Math.hypot(wx - t.x, wy - t.y) < 8) ap.path.shift();
  }
  let mx = wx - t.x;
  let my = wy - t.y;
  const ml = Math.hypot(mx, my) || 1;
  mx /= ml;
  my /= ml;

  // Wait out a flame jet in the way.
  for (const oven of world.ovens) {
    if (oven.phase !== 'blast' && !(oven.phase === 'warn' && oven.t > 0.4)) continue;
    const rect = flameRect({ ...oven, phase: 'blast', t: 0.5 }, world.grid);
    if (inRect(t.x + mx * 26, t.y + my * 26, rect, 16) && !inRect(t.x, t.y, rect, 4)) {
      mx = 0;
      my = 0;
    }
  }

  // Knives about to hit: hop when we can, else step aside.
  for (const knife of world.knives) {
    if (knife.stuck || knife.resolved) continue;
    const rx = t.x - knife.x;
    const ry = t.y - 10 - knife.y;
    const along = rx * knife.dx + ry * knife.dy;
    if (along < 0 || along > knife.speed * 0.42) continue;
    const miss = Math.abs(rx * knife.dy - ry * knife.dx);
    if (miss > 26) continue;
    if (along < knife.speed * 0.2 && ap.hopCd <= 0 && !t.hopping) {
      intent.hop = true;
      ap.hopCd = 0.6;
    } else if (!t.hopping) {
      const side = rx * knife.dy - ry * knife.dx >= 0 ? 1 : -1;
      mx = knife.dy * side;
      my = -knife.dx * side;
    }
  }

  // Clem close by: dash away, hop his grab.
  for (const ch of world.chasers) {
    const d = Math.hypot(ch.x - t.x, ch.y - t.y);
    if (ch.state === CHASER.WINDUP && d < 120 && !t.hopping && ap.hopCd <= 0) {
      intent.hop = true;
      ap.hopCd = 0.5;
    }
    if (isHunting(ch) && d < 120 && t.dashCd <= 0 && !ap.options.noDash) intent.dash = true;
  }
  intent.moveX = mx;
  intent.moveY = my;
  if (t.hidden && ap.options.lingerHidden && world.chasers.some((ch) => Math.hypot(ch.x - t.x, ch.y - t.y) < TILE * 4)) {
    intent.moveX = 0;
    intent.moveY = 0;
  }
  return intent;
}

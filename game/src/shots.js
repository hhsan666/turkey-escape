// The screenshot scenes behind ?shot=<name>. Each plays the real game forward from a fresh run with the
// autopilot steering Tom, so the frame shows what a run really looks like, and picks the liveliest moment of the
// stretch it plays by a fixed score of what is on screen: the same seed always gives the same frame.
//   cover    the kitchen: Clem chasing and throwing, an oven blasting, a near-miss combo
//   hide     an earlier stage: Tom hidden in cover while Clem searches nearby
//   title    the title screen
//   end      the ending card after the run

import { STEP } from './core/config.js';
import { createAutopilot, autopilotIntent } from './game/autopilot.js';
import { SCREEN } from './game/app.js';
import { CHASER, isHunting } from './world/farmer.js';
import { STAGES } from './world/stages.js';
import { CAMERA_ZOOM, snapCamera, stepWorld } from './world/world.js';

/** How lively a moment is, for the scene being staged. */
export function dramaScore(world, scene) {
  const t = world.turkey;
  if (!world.turkeyActive) return -1;
  let score = 0;
  const clem = world.chasers[0];
  const dClem = Math.hypot(clem.x - t.x, clem.y - t.y);
  const central = t.x > 150 && t.x < 810 && t.y > 150 && t.y < 600;
  if (central) score += 3;
  if (world.popups.some((p) => p.big && p.y < 110)) score -= 3;
  // Tom must read clearly: no big popup or chaser printed over him
  const covered = world.popups.some((p) => p.big && Math.abs(p.x - t.x) < p.text.length * 9 + 20 && p.y - p.t * 30 > t.y - t.height - 90 && p.y - p.t * 30 < t.y + 10);
  if (covered) score -= 6;
  if (world.chasers.some((ch) => Math.abs(ch.x - t.x) < 40 && t.y < ch.y && t.y > ch.y - 120)) score -= 4;
  if (t.x > 840) score -= 2;
  if (scene === 'cover') {
    if (dClem > 140 && dClem < 300) score += 3;
    else if (dClem < 95) score -= 3;
    if (world.chasers.some((ch) => ch !== clem && Math.hypot(ch.x - t.x, ch.y - t.y) < 90)) score -= 2;
    if (isHunting(clem)) score += 3;
    if (clem.state === CHASER.AIM) score += 2;
    if (clem.lineT > 0.5) score += 1;
    if (dClem > 110 && dClem < 320) score += 2;
    if (world.knives.some((k) => !k.stuck && k.from === 'throw' && Math.hypot(k.x - t.x, k.y - t.y) < 150)) score += 3;
    else if (world.knives.some((k) => !k.stuck && Math.hypot(k.x - t.x, k.y - t.y) < 150)) score += 1.5;
    const blasting = world.ovens.filter((o) => o.phase === 'blast' && o.t > 0.25 && o.t < 0.9);
    if (blasting.length > 0) score += 4;
    const halfW = (world.grid.cols * 16) / CAMERA_ZOOM;
    const halfH = (world.grid.rows * 16) / CAMERA_ZOOM;
    if (blasting.some((o) => Math.abs(o.x - world.camera.x) < halfW - 40 && o.y - 40 > world.camera.y - halfH && o.y < world.camera.y + halfH)) score += 3;
    if (blasting.some((o) => Math.hypot(o.x - t.x, o.y - t.y) < 330)) score += 2;
    if (world.ovens.every((o) => o.off)) score -= 6;
    if (world.combo.mult >= 3) score += 2 + world.combo.mult * 0.3;
    if (world.popups.some((p) => p.big && p.t < 0.6 && p.y > 110)) score += 3;
    if (t.hopping) score += 1.5;
    if (world.session.lives >= 2) score += 1;
    if (t.hidden) score -= 4;
    if (world.chasers.length > 1 && isHunting(world.chasers[1])) score += 1;
    const inView = (x, y, pad = 30) => Math.abs(x - world.camera.x) < halfW - pad && Math.abs(y - world.camera.y) < halfH - pad;
    if (world.chasers.every((ch) => inView(ch.x, ch.y - 40))) score += 2;
    if (inView(clem.x, clem.y - 60) && inView(t.x, t.y - 30)) score += 2;
    if (world.knives.some((k) => !k.stuck && inView(k.x, k.y))) score += 1;
  } else if (scene === 'hide') {
    if (t.hidden && t.inHide) score += 5;
    else score -= 6;
    if (clem.state === CHASER.SEARCH) score += 4;
    else if (clem.state === CHASER.SUSPICIOUS || clem.state === CHASER.CHASE) score += 1;
    if (dClem > 60 && dClem < 150) score += 3;
    if (clem.lineT > 0.5) score += 2;
    if (world.popups.some((p) => p.big && p.text === 'SO CLOSE!' && p.t < 0.8)) score += 3;
    if (world.popups.some((p) => p.big && Math.abs(p.x - clem.x) < p.text.length * 9 + 20 && p.y > clem.y - 150 && p.y < clem.y)) score -= 4;
    const halfW = (world.grid.cols * 16) / CAMERA_ZOOM;
    const halfH = (world.grid.rows * 16) / CAMERA_ZOOM;
    if (world.ovens.some((o) => o.phase === 'blast' && o.t > 0.2 && Math.abs(o.x - world.camera.x) < halfW - 40 && o.y - 40 > world.camera.y - halfH)) score += 4;
    if (world.session.lives >= 2) score += 1;
    if (world.session.score > 0) score += 1;
  }
  return score;
}

/** Play the run forward with the autopilot to the given stage and step count. */
export function playTo(app, seed, stageIndex, steps, options = {}) {
  app.startRun(seed);
  app.session.lives = Math.max(app.session.lives, options.lives ?? 3);
  while (app.session.stageIndex < stageIndex) {
    const earlier = createAutopilot(options);
    let guard = 0;
    while (!app.world.result && guard < 240 / STEP) {
      stepWorld(app.world, autopilotIntent(earlier, app.world));
      guard += 1;
    }
    if (app.world.result !== 'clear') return false;
    app.clearStage();
    app.beginStage(app.session.stageIndex + 1);
  }
  app.screen = SCREEN.PLAY;
  const ap = createAutopilot(options);
  for (let i = 0; i < steps && !app.world.result; i += 1) stepWorld(app.world, autopilotIntent(ap, app.world));
  app.t = app.world.time;
  return true;
}

/** Find the liveliest step of a stage for a scene (the same seed gives the same answer). */
export function findMoment(app, seed, stageIndex, scene, options = {}) {
  const ap = createAutopilot(options);
  playTo(app, seed, stageIndex, 0, options);
  let best = -Infinity;
  let bestStep = 0;
  for (let i = 0; i < (options.window ?? 60) / STEP && !app.world.result; i += 1) {
    stepWorld(app.world, autopilotIntent(ap, app.world));
    const s = dramaScore(app.world, scene);
    if (s > best) {
      best = s;
      bestStep = i + 1;
    }
  }
  return { step: bestStep, score: best };
}

/**
 * A staged moment: a real run played to the stage, then Tom and the chasers placed for the scene (Tom heading for
 * a target, or holding still in cover; Clem on his trail), and from there the game's own rules play it out and
 * the liveliest step by dramaScore is kept (or the step `stopAt`, to draw it).
 */
export function stageMoment(app, spec) {
  playTo(app, spec.seed, spec.stage ?? 3, Math.round((spec.warmup ?? 0) / STEP), {});
  const w = app.world;
  w.knives = [];
  const [tx, ty, cx, cy, gx, gy] = spec.place;
  Object.assign(w.turkey, { x: tx, y: ty });
  const clem = w.chasers[0];
  const lead = spec.lastSeen ?? [tx, ty];
  Object.assign(clem, { x: cx, y: cy, state: CHASER.CHASE, stateT: 0, suspicion: 1, lastSeen: { x: lead[0], y: lead[1] }, throwCd: spec.throwIn ?? 0.4, facing: Math.atan2(ty - cy, tx - cx) });
  if (w.chasers[1] && gx !== undefined) Object.assign(w.chasers[1], { x: gx, y: gy });
  w.stats.spotted = Math.max(w.stats.spotted, 1);
  for (const oven of w.ovens) {
    oven.phase = 'idle';
    oven.t = 0;
  }
  if (spec.ovenIdle) spec.ovenIdle.forEach((v, i) => w.ovens[i] && (w.ovens[i].idleTime = v));
  snapCamera(w);
  const ap = spec.hold ? null : createAutopilot({ target: { x: spec.target[0], y: spec.target[1] }, noDash: true });
  const still = { moveX: 0, moveY: 0, hop: false, dash: false, use: false, swap: false, throwAt: null };
  let best = -Infinity;
  let bestStep = 0;
  const last = spec.stopAt ?? Math.round((spec.window ?? 4) / STEP);
  for (let i = 1; i <= last && !w.result; i += 1) {
    stepWorld(w, ap ? autopilotIntent(ap, w) : still);
    let score = dramaScore(w, spec.scene ?? 'cover');
    if (spec.needCombo && w.combo.mult < spec.needCombo) score -= 5;
    if (score > best) {
      best = score;
      bestStep = i;
    }
  }
  app.t = w.time;
  return { best, bestStep };
}

export const SHOTS = {
  cover: { mode: 'stage', scene: 'cover', stage: 3, seed: 24, place: [496, 112, 720, 112, 848, 304], target: [140, 300], throwIn: 0.6, ovenIdle: [0.2, 1.2], stopAt: 147, needCombo: 3 },
  hide: { mode: 'stage', scene: 'hide', stage: 0, seed: 3, hold: true, warmup: 10, place: [704, 304, 900, 233], lastSeen: [740, 327], ovenIdle: [1.42], throwIn: 9, stopAt: 153 },
  end: { seed: 28 },
};

export function stageShot(name, app, seed, overrides = {}) {
  if (name === 'title') {
    app.screen = SCREEN.TITLE;
    app.t = 1.5;
    return;
  }
  if (name === 'end') {
    playTo(app, SHOTS.end.seed, STAGES.length - 1, 0, {});
    const ap = createAutopilot({});
    let guard = 0;
    while (!app.world.result && guard < 240 / STEP) {
      stepWorld(app.world, autopilotIntent(ap, app.world));
      guard += 1;
    }
    if (app.world.result === 'clear') {
      app.clearStage();
      app.finishRun('escaped');
    } else app.finishRun('caught');
    app.t = 3.1;
    return;
  }
  const spec = { ...(SHOTS[name] ?? SHOTS.cover), ...overrides };
  if (spec.mode === 'stage') {
    if (overrides.step) spec.stopAt = overrides.step;
    stageMoment(app, spec);
    return;
  }
  const useSeed = spec.seed ?? seed;
  const step = spec.step ?? findMoment(app, useSeed, spec.stage, name, spec.options).step;
  playTo(app, useSeed, spec.stage, step, spec.options);
}

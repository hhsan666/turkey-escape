// Searches farm seeds for the screenshot scenes without a browser: for each seed, plays the run with the
// autopilot (as shots.js does), checks it reaches the kitchen with lives to spare and escapes, and scores the
// liveliest cover moment and the best hiding moment. Run: node tools/find-shots.mjs [fromSeed] [toSeed]
import { STEP } from '../game/src/core/config.js';
import { createAutopilot, autopilotIntent } from '../game/src/game/autopilot.js';
import { createApp } from '../game/src/game/app.js';
import { findMoment, playTo } from '../game/src/shots.js';
import { stepWorld } from '../game/src/world/world.js';

const stub = new Proxy(function () {}, { get: (t, k) => (k === 'width' || k === 'height' ? 10 : stub), set: () => true, apply: () => stub });
const makeCanvas = (w, h) => ({ width: w, height: h, getContext: () => stub });
const quiet = { unlock() {}, play() {}, onEvents() {}, setMood() {}, update() {}, toggleMute() {}, muted: true };
const fresh = () => createApp({ makeCanvas, sound: quiet, baseSeed: 1, record: { best: 0, badges: [], runs: 0, escapes: 0 }, persist: false });

const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? 30);
const rows = [];
for (let seed = from; seed <= to; seed += 1) {
  const app = fresh();
  const reached = playTo(app, seed, 3, 0, {});
  const livesAtKitchen = app.session.lives;
  let cover = { score: -1, step: 0 };
  let escaped = false;
  let endLives = 0;
  let endScore = 0;
  if (reached) {
    cover = findMoment(fresh(), seed, 3, 'cover', { window: 45 });
    const ap = createAutopilot({});
    let guard = 0;
    while (!app.world.result && guard < 240 / STEP) {
      stepWorld(app.world, autopilotIntent(ap, app.world));
      guard += 1;
    }
    escaped = app.world.result === 'clear';
    endLives = app.session.lives;
    endScore = app.session.score;
  }
  const hide0 = findMoment(fresh(), seed, 0, 'hide', { window: 80, hideWhenChased: true });
  const hide1 = reached || true ? findMoment(fresh(), seed, 1, 'hide', { window: 80, hideWhenChased: true }) : { score: -1 };
  rows.push({ seed, reached, livesAtKitchen, cover: cover.score.toFixed(1), coverStep: cover.step, escaped, endLives, endScore, hide0: `${hide0.score.toFixed(1)}@${hide0.step}`, hide1: `${hide1.score.toFixed(1)}@${hide1.step}` });
}
console.table(rows);

// Draws every screen and every stage, before and after the dinner bell, through a do-nothing 2D context in Node,
// failing on any exception a drawing path throws (a missing name, a bad property). Run: node tools/render-smoke.mjs
import { STEP } from '../game/src/core/config.js';
import { createApp, SCREEN } from '../game/src/game/app.js';
import { STAGES } from '../game/src/world/stages.js';
import { NO_INTENT, stepWorld } from '../game/src/world/world.js';

const stub = new Proxy(function () {}, { get: (t, k) => (k === 'width' ? 10 : k === 'height' ? 10 : stub), set: () => true, apply: () => stub });
const makeCanvas = (w, h) => ({ width: w, height: h, getContext: () => stub });
const quiet = { unlock() {}, play() {}, onEvents() {}, setMood() {}, update() {}, toggleMute() {}, muted: true };
let failures = 0;
const attempt = (label, fn) => {
  try {
    fn();
    console.log(`ok   ${label}`);
  } catch (err) {
    failures += 1;
    console.log(`FAIL ${label}: ${err.stack.split('\n').slice(0, 2).join(' | ')}`);
  }
};
for (const difficulty of ['easy', 'normal', 'hard']) {
  const app = createApp({ makeCanvas, sound: quiet, baseSeed: 3, record: { best: 0, badges: [], runs: 0, escapes: 0, difficulty }, persist: false });
  attempt(`${difficulty} title`, () => app.render(stub, null));
  app.startRun(3, difficulty);
  for (let s = 0; s < STAGES.length; s += 1) {
    if (s > 0) app.beginStage(s);
    attempt(`${difficulty} ${STAGES[s].id} intro`, () => app.render(stub, null));
    app.screen = SCREEN.PLAY;
    app.session.lives = 99;
    for (let i = 0; i < (STAGES[s].timeLimit + 5) / STEP && !app.world.result; i += 1) stepWorld(app.world, NO_INTENT);
    attempt(`${difficulty} ${STAGES[s].id} after bell (enraged=${app.world.enraged})`, () => app.render(stub, { x: 300, y: 300, inside: true }));
    app.screen = SCREEN.PAUSE;
    attempt(`${difficulty} ${STAGES[s].id} pause`, () => app.render(stub, null));
  }
  app.clearStage();
  attempt(`${difficulty} stage clear card`, () => app.render(stub, null));
  app.finishRun('escaped');
  attempt(`${difficulty} escaped ending`, () => app.render(stub, null));
  app.session.outcome = null;
  app.finishRun('caught');
  attempt(`${difficulty} caught ending`, () => app.render(stub, null));
  app.screen = SCREEN.HOWTO;
  attempt(`${difficulty} how to play`, () => app.render(stub, null));
}
console.log(failures ? `${failures} failure(s)` : 'all screens draw');
process.exit(failures ? 1 : 0);

// Tries cover set-ups (see stageCoverChase in shots.js) in Node and prints the liveliest step of each.
import { createApp } from '../game/src/game/app.js';
import { stageCoverChase } from '../game/src/shots.js';
const stub = new Proxy(function () {}, { get: (t, k) => (k === 'width' || k === 'height' ? 10 : stub), set: () => true, apply: () => stub });
const makeCanvas = (w, h) => ({ width: w, height: h, getContext: () => stub });
const quiet = { unlock() {}, play() {}, onEvents() {}, setMood() {}, update() {}, toggleMute() {}, muted: true };
const places = [
  [460, 420, 200, 470, 820, 520],
  [520, 400, 260, 380, 760, 560],
  [430, 380, 190, 520, 820, 380],
  [560, 430, 300, 560, 220, 300],
];
const targets = [[784, 144], [784, 420], [880, 600]];
const rows = [];
for (const seed of [24, 27, 38, 56]) {
  for (let p = 0; p < places.length; p += 1) {
    for (let k = 0; k < targets.length; k += 1) {
      for (const throwIn of [0.2, 0.9]) {
        const app = createApp({ makeCanvas, sound: quiet, baseSeed: 1, record: { best: 0, badges: [], runs: 0, escapes: 0 }, persist: false });
        const spec = { seed, place: places[p], target: targets[k], throwIn, window: 4, ovenIdle: [0.6, 1.4] };
        const r = stageCoverChase(app, spec);
        rows.push({ seed, p, k, throwIn, best: r.best.toFixed(1), step: r.bestStep });
      }
    }
  }
}
rows.sort((a, b) => b.best - a.best);
console.table(rows.slice(0, 14));

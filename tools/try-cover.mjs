// Tries many cover set-ups (stageMoment in shots.js) in Node: Tom, Clem and Granny placed on open kitchen
// floor by a seeded stream, and prints the liveliest step of the best ones. Run: node tools/try-cover.mjs [count]
import { createApp } from '../game/src/game/app.js';
import { createRng } from '../game/src/core/rng.js';
import { T, tileAt } from '../game/src/core/grid.js';
import { buildGrid } from '../game/src/world/level.js';
import { STAGES } from '../game/src/world/stages.js';
import { stageMoment } from '../game/src/shots.js';
const stub = new Proxy(function () {}, { get: (t, k) => (k === 'width' || k === 'height' ? 10 : stub), set: () => true, apply: () => stub });
const makeCanvas = (w, h) => ({ width: w, height: h, getContext: () => stub });
const quiet = { unlock() {}, play() {}, onEvents() {}, setMood() {}, update() {}, toggleMute() {}, muted: true };
const grid = buildGrid(STAGES[3]);
const open = [];
for (let r = 3; r < 14; r += 1) for (let c = 2; c < 28; c += 1) if (tileAt(grid, c, r) === T.FLOOR || tileAt(grid, c, r) === T.PATH) open.push([c * 32 + 16, r * 32 + 16]);
const rng = createRng(2026);
const count = Number(process.argv[2] ?? 120);
const targets = [[784, 144], [880, 200], [784, 420], [368, 144], [140, 300]];
const rows = [];
const t0 = Date.now();
for (let i = 0; i < count; i += 1) {
  const tp = rng.pick(open);
  let cp = rng.pick(open);
  for (let g = 0; g < 20 && (Math.hypot(cp[0] - tp[0], cp[1] - tp[1]) < 170 || Math.hypot(cp[0] - tp[0], cp[1] - tp[1]) > 330); g += 1) cp = rng.pick(open);
  const gp = rng.pick(open);
  const spec = { seed: 24, place: [...tp, ...cp, ...gp], target: rng.pick(targets), throwIn: rng.pick([0.2, 0.6, 1.0]), ovenIdle: [rng.pick([0.2, 0.7, 1.2]), rng.pick([0.2, 0.7, 1.2])], window: 6, needCombo: 3 };
  const app = createApp({ makeCanvas, sound: quiet, baseSeed: 1, record: { best: 0, badges: [], runs: 0, escapes: 0 }, persist: false });
  const r = stageMoment(app, { ...spec, mode: 'stage', scene: 'cover', stage: 3 });
  rows.push({ best: Number(r.best.toFixed(1)), step: r.bestStep, spec: JSON.stringify({ place: spec.place, target: spec.target, throwIn: spec.throwIn, ovenIdle: spec.ovenIdle }) });
}
rows.sort((a, b) => b.best - a.best);
console.log(`${count} set-ups in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const r of rows.slice(0, 8)) console.log(r.best, r.step, r.spec);

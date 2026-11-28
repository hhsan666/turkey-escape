// Tries staged hiding moments in the farmyard (stageMoment in shots.js): Tom holding still in a hay pile, Clem
// arriving from different places and angles, the brick oven on different beats. Prints the best steps.
import { createApp } from '../game/src/game/app.js';
import { createRng } from '../game/src/core/rng.js';
import { stageMoment } from '../game/src/shots.js';
const stub = new Proxy(function () {}, { get: (t, k) => (k === 'width' || k === 'height' ? 10 : stub), set: () => true, apply: () => stub });
const makeCanvas = (w, h) => ({ width: w, height: h, getContext: () => stub });
const quiet = { unlock() {}, play() {}, onEvents() {}, setMood() {}, update() {}, toggleMute() {}, muted: true };
const hays = [[704, 304], [720, 336], [848, 432], [688, 528], [144, 336]];
const rng = createRng(77);
const rows = [];
const count = Number(process.argv[2] ?? 300);
for (let i = 0; i < count; i += 1) {
  const [tx, ty] = rng.pick(hays);
  const a = rng.range(0, Math.PI * 2);
  const d = rng.range(120, 260);
  const cx = Math.max(60, Math.min(900, tx + Math.cos(a) * d));
  const cy = Math.max(60, Math.min(650, ty + Math.sin(a) * d));
  const spec = { seed: 3, stage: 0, scene: 'hide', hold: true, warmup: rng.pick([10, 16, 22]), place: [tx, ty, cx, cy], lastSeen: [tx + rng.range(-40, 40), ty + rng.range(-40, 40)], ovenIdle: [rng.range(0.2, 2.5)], window: 8, throwIn: 9 };
  const app = createApp({ makeCanvas, sound: quiet, baseSeed: 1, record: { best: 0, badges: [], runs: 0, escapes: 0 }, persist: false });
  const r = stageMoment(app, spec);
  rows.push({ best: Number(r.best.toFixed(1)), step: r.bestStep, spec: JSON.stringify({ warmup: spec.warmup, place: spec.place.map(Math.round), lastSeen: spec.lastSeen.map(Math.round), ovenIdle: [Number(spec.ovenIdle[0].toFixed(2))] }) });
}
rows.sort((a, b) => b.best - a.best);
for (const r of rows.slice(0, 8)) console.log(r.best, r.step, r.spec);

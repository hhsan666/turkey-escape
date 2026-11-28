// Boots Not on the Menu: sizes the 1280 by 800 canvas to the window, runs the game at a fixed 60 steps a second,
// and hands keyboard and mouse to the screens. ?seed=N picks the farm's seed; ?shot=<name> instead stages one of
// the screenshot scenes (see shots.js) and draws it once, for the maker's screenshot tool.

import { createSound } from './audio/sound.js';
import { createApp } from './game/app.js';
import { createInput } from './core/input.js';
import { STEP, VIEW } from './core/config.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

const params = new URLSearchParams(window.location.search);
/** Backing-store pixels per game pixel: sharp on large and high-density screens (a shot draws at exactly 1). */
let pixelScale = 1;

function fitToWindow() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  pixelScale = params.has('shot') ? 1 : Math.max(1, Math.min(2, scale * (window.devicePixelRatio || 1)));
  canvas.width = Math.round(VIEW.width * pixelScale);
  canvas.height = Math.round(VIEW.height * pixelScale);
}
window.addEventListener('resize', fitToWindow);
fitToWindow();

const today = new Date();
const seed = params.has('seed') && Number.isFinite(Number(params.get('seed'))) ? Number(params.get('seed')) : (today.getMonth() + 1) * 100 + today.getDate();
const shot = params.get('shot');
const status = document.getElementById('status');

if (shot) {
  const quiet = { unlock() {}, play() {}, onEvents() {}, setMood() {}, update() {}, toggleMute() {}, muted: true };
  const app = createApp({ makeCanvas, sound: quiet, baseSeed: seed, record: { best: 0, badges: [], runs: 0, escapes: 0 }, persist: false });
  const overrides = {};
  for (const key of ['seed', 'step', 'stage']) if (params.has(`shot_${key}`)) overrides[key] = Number(params.get(`shot_${key}`));
  if (params.has('shot_spec')) Object.assign(overrides, JSON.parse(params.get('shot_spec')));
  stageShot(shot, app, seed, overrides);
  app.render(ctx, null);
  document.body.dataset.shot = 'ready';
} else {
  const sound = createSound();
  const input = createInput(canvas);
  const app = createApp({ makeCanvas, sound, baseSeed: seed });
  let last = performance.now();
  let acc = 0;
  let lastScreen = '';
  const frame = (now) => {
    acc = Math.min(acc + (now - last) / 1000, 0.25);
    last = now;
    let stepped = false;
    while (acc >= STEP) {
      app.update(input, STEP);
      acc -= STEP;
      if (!stepped) {
        input.endFrame();
        stepped = true;
      }
    }
    ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
    app.render(ctx, input.mouse);
    if (app.screen !== lastScreen) {
      lastScreen = app.screen;
      status.textContent = `Screen: ${app.screen}${app.world ? `, stage ${app.world.stage.name}` : ''}`;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

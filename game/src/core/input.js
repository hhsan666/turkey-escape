// Keyboard and mouse. Keys are tracked held and pressed-this-frame by KeyboardEvent.code; the mouse position and
// left clicks are mapped from the page into the game's 1280 by 800 canvas pixels, whatever size it is shown at.

import { VIEW } from './config.js';

const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'KeyP', 'KeyM', 'KeyH', 'KeyR', 'KeyT', 'Enter', 'Escape']);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let clicks = [];
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * VIEW.width, y: ((event.clientY - rect.top) / rect.height) * VIEW.height };
  };
  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!held.has(event.code)) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => {
    Object.assign(mouse, toCanvas(event), { inside: true });
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const p = toCanvas(event);
    clicks.push(p);
    Object.assign(mouse, p, { inside: true });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return {
    mouse,
    isDown: (code) => held.has(code),
    wasPressed: (...codes) => codes.some((code) => pressed.has(code)),
    anyPressed: () => pressed.size > 0 || clicks.length > 0,
    takeClicks() {
      const list = clicks;
      clicks = [];
      return list;
    },
    endFrame() {
      pressed.clear();
      clicks = [];
    },
  };
}

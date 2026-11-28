// The score multiplier: near misses, hopping a knife, slipping past Clem while hidden, landing a decoy and taking
// objectives each push it up one step to x5; a streak of corn does too. It holds for a few seconds after each
// push, then steps back down, and any hit or catch breaks it. Every push throws a big popup over the action.

import { COMBO } from '../core/config.js';

export function createCombo() {
  return { mult: 1, timer: 0, best: 1, cornStreak: 0, cornT: 0, pushes: 0 };
}

/** A skill moment: raise the multiplier, score `points` at the new multiplier, and show `label` big. */
export function pushCombo(world, points, label, x, y, tone = 'gold') {
  const combo = world.combo;
  combo.mult = Math.min(COMBO.max, combo.mult + 1);
  combo.timer = COMBO.hold;
  combo.best = Math.max(combo.best, combo.mult);
  combo.pushes += 1;
  const gained = points * combo.mult;
  world.addScore(gained);
  world.popups = world.popups.filter((p) => !p.big);
  world.popups.push({ text: label, sub: `+${gained}`, mult: combo.mult, x, y, t: 0, life: 1.5, big: true, tone });
  world.events.push({ type: 'combo', mult: combo.mult });
  return gained;
}

/** A corn kernel: a little score at the current multiplier, and every few in a quick row push the combo. */
export function cornCombo(world, points, x, y) {
  const combo = world.combo;
  combo.cornStreak = combo.cornT > 0 ? combo.cornStreak + 1 : 1;
  combo.cornT = COMBO.cornWindow;
  if (combo.mult > 1) combo.timer = Math.min(COMBO.hold, combo.timer + 0.45);
  const gained = points * combo.mult;
  world.addScore(gained);
  world.popups.push({ text: `+${gained}`, x, y, t: 0, life: 0.7, big: false, tone: 'corn' });
  if (combo.cornStreak > 0 && combo.cornStreak % COMBO.cornStreak === 0) pushCombo(world, 50, 'CORN STREAK!', x, y - 26, 'corn');
}

export function updateCombo(combo, dt) {
  combo.cornT = Math.max(0, combo.cornT - dt);
  if (combo.cornT === 0) combo.cornStreak = 0;
  if (combo.mult <= 1) return;
  combo.timer -= dt;
  if (combo.timer <= 0) {
    combo.mult -= 1;
    combo.timer = combo.mult > 1 ? COMBO.decayStep : 0;
  }
}

export function breakCombo(combo) {
  combo.mult = 1;
  combo.timer = 0;
  combo.cornStreak = 0;
}

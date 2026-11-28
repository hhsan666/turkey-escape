// What Tom picks up and uses: loose corn, the stage's objective items (golden cobs, the rusty key, recipe cards,
// oven dials that shut an oven down), and the five power-ups. Four of them go in the three item slots and are
// used with E (or the corn decoy thrown at the mouse with a click); the pumpkin pie is eaten on the spot.

import { NOISE, SCORE, TURKEY } from '../core/config.js';
import { cornCombo, pushCombo } from './combo.js';
import { TOM_LINES } from './lines.js';

export const POWERUPS = {
  decoy: { name: 'Corn Decoy', short: 'DECOY', uses: 2, help: 'Click to toss: Clem goes to look' },
  boost: { name: 'Feather Boost', short: 'BOOST', uses: 1, help: '5 s of extra speed' },
  gravy: { name: 'Gravy Slick', short: 'GRAVY', uses: 2, help: 'Drop it: Clem slips flat' },
  cloak: { name: 'Scarecrow Hat', short: 'HAT', uses: 1, help: '5 s nobody sees you' },
  pie: { name: 'Pumpkin Pie', short: 'PIE', uses: 0, help: '+1 life, eaten at once' },
};
export const POWERUP_COUNT = Object.keys(POWERUPS).length;
export const SLOT_COUNT = 3;

const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;

function addItem(world, kind) {
  const items = world.session.items;
  const def = POWERUPS[kind];
  const have = items.find((it) => it.kind === kind);
  if (have) have.uses += def.uses;
  else if (items.length < SLOT_COUNT) items.push({ kind, uses: def.uses });
  else {
    items[world.session.selected] = { kind, uses: def.uses };
  }
}

export function updatePickups(world) {
  const t = world.turkey;
  if (!world.turkeyActive) return;
  for (const kernel of world.corn) {
    if (kernel.taken || !near(kernel, t, 18)) continue;
    kernel.taken = true;
    world.stats.corn += 1;
    world.session.totals.corn += 1;
    cornCombo(world, SCORE.corn, kernel.x, kernel.y - 16);
    world.events.push({ type: 'corn' });
  }
  for (const goal of world.goals) {
    if (goal.taken || !near(goal, t, 22)) continue;
    goal.taken = true;
    pushCombo(world, SCORE.golden, goal.kind === 'dial' ? 'OVEN OFF!' : goal.kind === 'key' ? 'GOT THE KEY!' : 'OBJECTIVE!', goal.x, goal.y - 96, 'gold');
    world.spawnParticles('star', goal.x, goal.y, 12);
    world.events.push({ type: 'goal', kind: goal.kind });
    world.tomSays(TOM_LINES.goal);
    if (goal.kind === 'dial' && world.ovens[goal.index]) world.ovens[goal.index].off = true;
  }
  for (const power of world.powerups) {
    if (power.taken || !near(power, t, 22)) continue;
    power.taken = true;
    world.addScore(SCORE.powerup);
    if (power.kind === 'pie') {
      world.session.lives = Math.min(TURKEY.maxLives, world.session.lives + 1);
      world.popups = world.popups.filter((q) => !q.big);
      world.popups.push({ text: '+1 LIFE!', x: power.x, y: power.y - 90, t: 0, life: 1.3, big: true, tone: 'gold' });
    } else {
      addItem(world, power.kind);
      world.popups = world.popups.filter((q) => !q.big);
      world.popups.push({ text: POWERUPS[power.kind].name.toUpperCase(), x: power.x, y: power.y - 90, t: 0, life: 1.3, big: true, tone: 'blue' });
    }
    world.spawnParticles('star', power.x, power.y, 8);
    world.events.push({ type: 'powerup', kind: power.kind });
  }
}

/** Use the selected item; a decoy flies to (aimX, aimY) when given, else ahead of the turkey. */
export function useItem(world, aimX, aimY) {
  const session = world.session;
  const item = session.items[session.selected];
  if (!item || !world.turkeyActive) return false;
  const t = world.turkey;
  if (item.kind === 'decoy') {
    let tx = aimX ?? t.x + t.dirX * 170;
    let ty = aimY ?? t.y + t.dirY * 170;
    const d = Math.hypot(tx - t.x, ty - t.y);
    if (d > 300) {
      tx = t.x + ((tx - t.x) / d) * 300;
      ty = t.y + ((ty - t.y) / d) * 300;
    }
    world.decoys.push({ x0: t.x, y0: t.y - 10, x1: tx, y1: ty, x: t.x, y: t.y, t: 0, flight: 0.25 + Math.min(d, 300) / 700, landed: false, life: 4.5 });
    world.events.push({ type: 'throwDecoy' });
  } else if (item.kind === 'boost') {
    t.boostT = TURKEY.boostTime;
    world.events.push({ type: 'boost' });
  } else if (item.kind === 'gravy') {
    world.slicks.push({ x: t.x - t.dirX * 26, y: t.y - t.dirY * 26, used: false, t: 0, life: 14 });
    world.events.push({ type: 'dropGravy' });
  } else if (item.kind === 'cloak') {
    t.cloakT = TURKEY.cloakTime;
    world.events.push({ type: 'cloak' });
  }
  item.uses -= 1;
  if (item.uses <= 0) {
    session.items.splice(session.selected, 1);
    session.selected = Math.max(0, Math.min(session.selected, session.items.length - 1));
  }
  return true;
}

export function selectNextItem(session) {
  if (session.items.length > 0) session.selected = (session.selected + 1) % session.items.length;
}

/** Decoys arc through the air and, landing, make the noise that draws Clem; gravy slicks wait to be stepped in. */
export function updateThrowables(world, dt) {
  for (const decoy of world.decoys) {
    decoy.t += dt;
    if (!decoy.landed) {
      const p = Math.min(1, decoy.t / decoy.flight);
      decoy.x = decoy.x0 + (decoy.x1 - decoy.x0) * p;
      decoy.y = decoy.y0 + (decoy.y1 - decoy.y0) * p;
      decoy.height = Math.sin(Math.PI * p) * 46;
      if (p >= 1) {
        decoy.landed = true;
        decoy.height = 0;
        world.noises.push({ x: decoy.x, y: decoy.y, radius: NOISE.decoy, kind: 'decoy' });
        world.spawnParticles('corn', decoy.x, decoy.y, 10);
        world.events.push({ type: 'decoyLand' });
      }
    } else decoy.life -= dt;
  }
  world.decoys = world.decoys.filter((d) => d.life > 0);
  for (const slick of world.slicks) slick.t += dt;
  world.slicks = world.slicks.filter((s) => !s.used && s.t < s.life);
}

/** How many of this stage's objectives are done, for the checklist. */
export function objectiveProgress(world) {
  const stage = world.stage;
  const main = world.goals.filter((g) => g.extra === undefined);
  const lines = [{ label: stage.objective.label, have: main.filter((g) => g.taken).length, need: stage.objective.count }];
  stage.extraGoals.forEach((goal, index) => {
    const g = world.goals.find((x) => x.extra === index);
    lines.push({ label: goal.label, have: g && g.taken ? 1 : 0, need: 1 });
  });
  const allDone = lines.every((l) => l.have >= l.need);
  lines.push({ label: stage.exitLabel, have: world.result === 'clear' ? 1 : 0, need: 1, locked: !allDone });
  return { lines, allDone };
}

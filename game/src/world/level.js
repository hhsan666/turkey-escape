// Builds a playable level from a stage definition: the parsed grid with the ovens' tiles made solid, the corn
// scattered by the run's seed on open floor away from both starts, and the objective items and power-ups placed.

import { TILE } from '../core/config.js';
import { T, parseMap, setTile, tileAt, tileCenter } from '../core/grid.js';

/** The stage's grid, ovens included (each oven stands on 2 by 2 tiles). */
export function buildGrid(stage) {
  const grid = parseMap(stage.map);
  for (const oven of stage.ovens) {
    for (let dr = 0; dr < 2; dr += 1) for (let dc = 0; dc < 2; dc += 1) setTile(grid, oven.c + dc, oven.r + dr, T.BLOCK);
  }
  return grid;
}

/** Tiles where loose corn may lie: open floor or path, not too near the starts, not on an item. */
function cornTiles(grid, stage) {
  const taken = new Set();
  const mark = (c, r) => taken.add(`${c},${r}`);
  stage.objective.spots.forEach(([c, r]) => mark(c, r));
  stage.extraGoals.forEach(({ spot: [c, r] }) => mark(c, r));
  stage.powerups.forEach(({ c, r }) => mark(c, r));
  const open = [];
  for (let r = 1; r < grid.rows - 1; r += 1) {
    for (let c = 1; c < grid.cols - 1; c += 1) {
      const tile = tileAt(grid, c, r);
      if (tile !== T.FLOOR && tile !== T.PATH) continue;
      if (taken.has(`${c},${r}`)) continue;
      const p = tileCenter(c, r);
      if (Math.hypot(p.x - grid.spawn.x, p.y - grid.spawn.y) < 3 * TILE) continue;
      if (Math.hypot(p.x - grid.farmerSpawn.x, p.y - grid.farmerSpawn.y) < 2 * TILE) continue;
      open.push({ c, r });
    }
  }
  return open;
}

/** Corn in small trails of 2 to 4 kernels, so collecting them is a line to follow, not a carpet. */
export function scatterCorn(grid, stage, rng) {
  const open = cornTiles(grid, stage);
  const byKey = new Map(open.map((t) => [`${t.c},${t.r}`, t]));
  const used = new Set();
  const corn = [];
  let guard = 0;
  while (corn.length < stage.corn && guard < 600) {
    guard += 1;
    const start = rng.pick(open);
    const dir = rng.pick([[1, 0], [0, 1], [-1, 0], [0, -1]]);
    const length = rng.int(2, 4);
    for (let i = 0; i < length && corn.length < stage.corn; i += 1) {
      const key = `${start.c + dir[0] * i},${start.r + dir[1] * i}`;
      if (!byKey.has(key) || used.has(key)) break;
      used.add(key);
      const t = byKey.get(key);
      const p = tileCenter(t.c, t.r);
      corn.push({ x: p.x + rng.range(-5, 5), y: p.y + rng.range(-5, 5), taken: false, bob: rng.range(0, 6.28) });
    }
  }
  return corn;
}

/** The stage's objective items: the main collectable kind plus any extra goal (a key). */
export function placeGoals(stage) {
  const goals = stage.objective.spots.map(([c, r], index) => ({ kind: stage.objective.kind, index, ...tileCenter(c, r), taken: false }));
  stage.extraGoals.forEach((goal, index) => goals.push({ kind: goal.kind, index, extra: index, ...tileCenter(goal.spot[0], goal.spot[1]), taken: false }));
  return goals;
}

export function placePowerups(stage) {
  return stage.powerups.map((p) => ({ kind: p.kind, ...tileCenter(p.c, p.r), taken: false }));
}

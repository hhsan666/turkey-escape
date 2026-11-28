// Development check for the stage maps: every row the right width, every item and oven on open ground, and
// every objective, power-up and exit reachable on foot from the turkey's start (no hop needed), every patrol
// point reachable by the farmer. Run: node tools/check-stages.mjs
import { STAGES } from '../game/src/world/stages.js';
import { buildGrid } from '../game/src/world/level.js';
import { T, tileAt, toTile, walkableForFarmer } from '../game/src/core/grid.js';

let failures = 0;
const fail = (stage, message) => {
  failures += 1;
  console.log(`  FAIL ${stage.id}: ${message}`);
};

function flood(grid, c0, r0, passable) {
  const seen = new Set([`${c0},${r0}`]);
  const queue = [[c0, r0]];
  while (queue.length) {
    const [c, r] = queue.shift();
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      const key = `${nc},${nr}`;
      if (seen.has(key) || !passable(tileAt(grid, nc, nr))) continue;
      seen.add(key);
      queue.push([nc, nr]);
    }
  }
  return seen;
}

const turkeyWalk = (t) => t !== T.WALL && t !== T.BLOCK && t !== T.LOW;

for (const stage of STAGES) {
  console.log(`stage ${stage.number} ${stage.id}`);
  let grid;
  try {
    grid = buildGrid(stage);
  } catch (err) {
    fail(stage, err.message);
    continue;
  }
  for (const oven of stage.ovens) {
    for (let dr = 0; dr < 2; dr += 1) for (let dc = 0; dc < 2; dc += 1) {
      const ch = stage.map[oven.r + dr][oven.c + dc];
      if (ch !== '.' && ch !== ',') fail(stage, `oven at ${oven.c},${oven.r} covers '${ch}'`);
    }
  }
  const reach = flood(grid, toTile(grid.spawn.x), toTile(grid.spawn.y), turkeyWalk);
  const need = (c, r, what) => {
    if (!turkeyWalk(tileAt(grid, c, r))) fail(stage, `${what} at ${c},${r} is not on open ground`);
    else if (!reach.has(`${c},${r}`)) fail(stage, `${what} at ${c},${r} cannot be reached on foot`);
  };
  stage.objective.spots.forEach(([c, r]) => need(c, r, stage.objective.kind));
  stage.extraGoals.forEach((g) => need(g.spot[0], g.spot[1], g.kind));
  stage.powerups.forEach((p) => need(p.c, p.r, p.kind));
  grid.exits.forEach((e) => {
    const inside = [[e.c, e.r + 1], [e.c, e.r - 1], [e.c + 1, e.r], [e.c - 1, e.r]].some(([c, r]) => reach.has(`${c},${r}`));
    if (!inside) fail(stage, `exit at ${e.c},${e.r} cannot be reached`);
  });
  const farmerReach = flood(grid, toTile(grid.farmerSpawn.x), toTile(grid.farmerSpawn.y), walkableForFarmer);
  stage.patrol.forEach(([c, r]) => {
    if (!farmerReach.has(`${c},${r}`)) fail(stage, `patrol point ${c},${r} unreachable for the farmer`);
  });
  if (stage.cook) stage.cook.patrol.forEach(([c, r]) => {
    if (!farmerReach.has(`${c},${r}`)) fail(stage, `cook patrol point ${c},${r} unreachable`);
  });
  if (!farmerReach.has(`${toTile(grid.spawn.x)},${toTile(grid.spawn.y)}`)) fail(stage, 'the farmer cannot reach the turkey start');
  const open = [...grid.tiles].filter((t) => t === T.FLOOR || t === T.PATH).length;
  console.log(`  ok so far: ${open} open tiles, ${reach.size} reachable, ${stage.ovens.length} ovens, ${stage.racks.length} racks`);
}
console.log(failures === 0 ? 'all stages pass' : `${failures} problem(s)`);
process.exit(failures === 0 ? 0 : 1);

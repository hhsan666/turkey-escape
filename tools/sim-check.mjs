// Development check of the simulation without a browser: play every stage with the autopilot for a few seeds,
// report how each run went and fail on any exception or non-finite position. Run: node tools/sim-check.mjs
import { STEP } from '../game/src/core/config.js';
import { createAutopilot, autopilotIntent } from '../game/src/game/autopilot.js';
import { createSession } from '../game/src/game/session.js';
import { STAGES } from '../game/src/world/stages.js';
import { createWorld, stepWorld } from '../game/src/world/world.js';

const seeds = process.argv.slice(2).map(Number).filter(Number.isFinite);
const runSeeds = seeds.length ? seeds : [1, 2, 3];
let bad = 0;
for (const seed of runSeeds) {
  for (const stage of STAGES) {
    const session = createSession(seed);
    session.lives = 9;
    const world = createWorld(stage, session);
    const ap = createAutopilot();
    const counts = {};
    let steps = 0;
    try {
      for (; steps < 200 / STEP && !world.result; steps += 1) {
        const events = stepWorld(world, autopilotIntent(ap, world));
        for (const e of events) counts[e.type] = (counts[e.type] ?? 0) + 1;
        for (const body of [world.turkey, ...world.chasers]) {
          if (!Number.isFinite(body.x) || !Number.isFinite(body.y)) throw new Error(`non-finite position at step ${steps}`);
        }
      }
    } catch (err) {
      bad += 1;
      console.log(`seed ${seed} ${stage.id}: EXCEPTION ${err.stack}`);
      continue;
    }
    const ev = ['spotted', 'throw', 'rackKnife', 'nearMiss', 'hit', 'caught', 'goal', 'ovenBlast', 'lost', 'flushed', 'combo'].map((k) => `${k}=${counts[k] ?? 0}`).join(' ');
    console.log(`seed ${seed} ${stage.id}: ${world.result ?? 'timeout'} in ${(steps * STEP).toFixed(1)}s lives=${session.lives} score=${session.score} bestx${world.combo.best} | ${ev}`);
  }
}
process.exit(bad ? 1 : 0);

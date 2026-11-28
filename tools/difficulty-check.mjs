// Plays whole runs with the autopilot (hiding when chased) on each difficulty and reports how far they get,
// a rough check that Free Range is forgiving and Butterball is hard but not hopeless. Run: node tools/difficulty-check.mjs
import { STEP } from '../game/src/core/config.js';
import { createAutopilot, autopilotIntent } from '../game/src/game/autopilot.js';
import { bankStageClear, createSession } from '../game/src/game/session.js';
import { STAGES } from '../game/src/world/stages.js';
import { createWorld, stepWorld } from '../game/src/world/world.js';

for (const difficulty of ['easy', 'normal', 'hard']) {
  let escapes = 0;
  const reached = [0, 0, 0, 0];
  const runs = 30;
  for (let seed = 1; seed <= runs; seed += 1) {
    const session = createSession(seed, difficulty);
    let stage = 0;
    for (; stage < STAGES.length; stage += 1) {
      session.stageIndex = stage;
      const world = createWorld(STAGES[stage], session);
      const ap = createAutopilot({ hideWhenChased: true });
      for (let i = 0; i < 240 / STEP && !world.result; i += 1) stepWorld(world, autopilotIntent(ap, world));
      if (world.result !== 'clear') break;
      bankStageClear(session, world);
    }
    reached[Math.min(stage, 3)] += 1;
    if (stage === STAGES.length) escapes += 1;
  }
  console.log(`${difficulty.padEnd(6)} escapes ${escapes}/${runs}; runs ended in stage 1..4: ${reached.join(' / ')}`);
}

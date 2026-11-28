// Regression check for the dinner bell: leaves Tom standing still in every stage until the clock runs out and the
// chasers turn furious, on every difficulty, failing on any exception. Run: node tools/bell-check.mjs
import { STEP } from '../game/src/core/config.js';
import { createSession } from '../game/src/game/session.js';
import { STAGES } from '../game/src/world/stages.js';
import { NO_INTENT, createWorld, stepWorld } from '../game/src/world/world.js';

let failures = 0;
for (const difficulty of ['easy', 'normal', 'hard']) {
  for (const stage of STAGES) {
    const session = createSession(7, difficulty);
    session.lives = 99;
    const world = createWorld(stage, session);
    try {
      let rang = false;
      for (let i = 0; i < (stage.timeLimit + 20) / STEP && !world.result; i += 1) {
        if (stepWorld(world, NO_INTENT).some((e) => e.type === 'enraged')) rang = true;
      }
      if (!rang && !world.result) throw new Error('the dinner bell never rang');
      console.log(`ok   ${difficulty.padEnd(6)} ${stage.id.padEnd(8)} bell=${rang} rage=${JSON.stringify(world.rage)}`);
    } catch (err) {
      failures += 1;
      console.log(`FAIL ${difficulty} ${stage.id}: ${err.message}`);
    }
  }
}
process.exit(failures ? 1 : 0);

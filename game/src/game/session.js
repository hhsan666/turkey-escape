// One run from the farmyard to the front door: lives, score, the item slots carried between stages, totals for
// the badges, and the tally at each stage clear and at the end (escaped or caught), with a rank and stars.

import { DIFFICULTY, SCORE, TURKEY } from '../core/config.js';
import { STAGES } from '../world/stages.js';

export function createSession(seed, difficulty = 'normal') {
  return {
    seed,
    difficulty: DIFFICULTY[difficulty] ? difficulty : 'normal',
    stageIndex: 0,
    attempt: 0,
    lives: DIFFICULTY[difficulty]?.lives ?? TURKEY.startLives,
    livesLost: 0,
    score: 0,
    items: [],
    selected: 0,
    totals: { corn: 0, nearMisses: 0, hopKnives: 0, hides: 0, sneaks: 0, spotted: 0, slips: 0, decoys: 0, bestCombo: 1, time: 0 },
    stageResults: [],
    caughtBy: null,
    outcome: null,
    badges: [],
  };
}

/** Bank a cleared stage: its bonuses as tally lines, added to the score. */
export function bankStageClear(session, world) {
  const s = world.stats;
  const lines = [
    { label: 'Stage cleared', value: SCORE.stageClear },
    { label: `Time to spare (${Math.ceil(world.clock)} s)`, value: Math.ceil(world.clock) * SCORE.timeBonus },
  ];
  if (s.spotted === 0) lines.push({ label: 'Never spotted', value: SCORE.unseenBonus });
  if (s.hits === 0 && s.caught === 0) lines.push({ label: 'Not a feather lost', value: SCORE.noHitBonus });
  const bonus = lines.reduce((n, l) => n + l.value, 0);
  session.score += bonus;
  mergeTotals(session, world);
  const result = { stage: world.stage, lines, bonus, stats: { ...s }, bestCombo: world.combo.best, clock: world.clock };
  session.stageResults.push(result);
  return result;
}

/** Fold a stage's counters into the run's totals (on a clear, or when the run ends in it). */
export function mergeTotals(session, world) {
  const s = world.stats;
  session.totals.spotted += s.spotted;
  session.totals.slips += s.slips;
  session.totals.decoys += s.decoys;
  session.totals.time += s.time;
  session.totals.bestCombo = Math.max(session.totals.bestCombo, world.combo.best);
  session.livesLost += s.hits + s.caught;
}

export function bankEscape(session) {
  const lines = [
    { label: 'Escaped Haskins Farm', value: SCORE.escapeBonus },
    { label: `Lives left x ${session.lives}`, value: session.lives * SCORE.lifeBonus },
  ];
  session.score += lines.reduce((n, l) => n + l.value, 0);
  session.outcome = 'escaped';
  return lines;
}

/** A title and 0 to 3 stars for how the run went. */
export function rankFor(session) {
  const escaped = session.outcome === 'escaped';
  const score = session.score;
  if (escaped && session.livesLost === 0 && score >= 16000) return { title: 'Free-Range Legend', stars: 3 };
  if (escaped && score >= 12000) return { title: 'Great Escaper', stars: 3 };
  if (escaped) return { title: 'Gobbler on the Loose', stars: 2 };
  const reached = session.stageIndex + 1;
  if (reached >= 4) return { title: 'So Close to Freedom', stars: 1 };
  if (reached >= 3) return { title: 'Pantry Prowler', stars: 1 };
  if (reached >= 2) return { title: 'Barnyard Runner', stars: 0 };
  return { title: 'Dinner, Probably', stars: 0 };
}

export const STAGE_COUNT = STAGES.length;

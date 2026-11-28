// The twelve badges a run can earn, each a check over the run's totals, and which ones are new this run.

export const BADGES = [
  { id: 'pen', name: 'Out of the Pen', desc: 'Clear the Farmyard', test: (s) => s.stageResults.length >= 1 },
  { id: 'barn', name: 'Barnstormer', desc: 'Clear the Barn', test: (s) => s.stageResults.length >= 2 },
  { id: 'pantry', name: 'Pantry Raider', desc: 'Clear the Pantry', test: (s) => s.stageResults.length >= 3 },
  { id: 'free', name: 'Free Range', desc: 'Escape Haskins Farm', test: (s) => s.outcome === 'escaped' },
  { id: 'ghost', name: 'Ghost Gobbler', desc: 'Clear a stage unseen', test: (s) => s.stageResults.some((r) => r.stats.spotted === 0) },
  { id: 'shave', name: 'Close Shave', desc: '10 near misses in a run', test: (s) => s.totals.nearMisses >= 10 },
  { id: 'hopper', name: 'Knife Hopper', desc: 'Hop over 5 knives', test: (s) => s.totals.hopKnives >= 5 },
  { id: 'combo', name: 'Gravy Train', desc: 'Reach an x5 combo', test: (s) => s.totals.bestCombo >= 5 },
  { id: 'corn', name: 'Corn Hoarder', desc: 'Eat 100 corn in a run', test: (s) => s.totals.corn >= 100 },
  { id: 'slip', name: 'Slippery Customer', desc: 'Make Clem slip on gravy', test: (s) => s.totals.slips >= 1 },
  { id: 'decoy', name: 'Sweetcorn Trick', desc: 'Fool Clem with a decoy', test: (s) => s.totals.decoys >= 1 },
  { id: 'feather', name: 'Not a Feather Lost', desc: 'Escape without losing a life', test: (s) => s.outcome === 'escaped' && s.livesLost === 0 },
];

/** Badges the run has earned that `owned` (ids from earlier runs) does not hold yet. */
export function newBadges(session, owned) {
  return BADGES.filter((b) => b.test(session) && !owned.includes(b.id));
}

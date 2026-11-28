// Every tuning number in one place: the screen layout, the turkey's moves, Farmer Clem's senses, the hazards'
// timing and the scoring. The world modules read these; nothing else hides a magic number.

export const VIEW = { width: 1280, height: 800 };
export const TILE = 32;
export const GRID = { cols: 30, rows: 22 };
/** The play field: the stage map, left of the side panel and between the top bar and the controls bar. */
export const FIELD = { x: 0, y: 56, width: GRID.cols * TILE, height: GRID.rows * TILE };
export const SIDEBAR = { x: 960, y: 56, width: 320, height: 704 };
export const STEP = 1 / 60;

export const TURKEY = {
  radius: 12,
  walkSpeed: 205,
  accel: 16,
  slipAccel: 2.6,
  mudFactor: 0.55,
  dashSpeed: 430,
  dashTime: 0.24,
  dashCooldown: 0.9,
  hopTime: 0.5,
  hopHeight: 30,
  hopCooldown: 0.18,
  boostFactor: 1.45,
  boostTime: 5,
  cloakTime: 5,
  hurtInvuln: 1.6,
  respawnInvuln: 2.2,
  startLives: 3,
  maxLives: 5,
};

export const NOISE = { dash: 170, hopLand: 120, rustle: 70, decoy: 280 };

export const FARMER = {
  radius: 14,
  catchRadius: 24,
  fov: (80 * Math.PI) / 180,
  closeSense: 46,
  suspicionNear: 2.2,
  suspicionFar: 0.9,
  suspicionDecay: 0.3,
  aimTime: 0.55,
  throwMin: 120,
  throwMax: 430,
  lungeRange: 74,
  lungeWindup: 0.3,
  lungeTime: 0.26,
  lungeSpeed: 430,
  lungeCooldown: 1.1,
  recoverTime: 0.45,
  loseSightTime: 1.0,
  searchTime: 7.5,
  stunTime: 1.8,
  distractTime: 2.4,
  repathEvery: 0.22,
  lineEvery: 3.6,
};

export const KNIFE = { speed: 450, rackSpeed: 500, radius: 7, stickTime: 2.2, nearMiss: 38, hopClear: 26 };

export const OVEN = { warnTime: 0.9, blastTime: 1.15, flameLength: 3.2 * TILE, flameWidth: 1.25 * TILE, nearMiss: 26 };

export const SCORE = {
  corn: 10,
  golden: 250,
  nearMiss: 50,
  hopKnife: 100,
  sneakPast: 150,
  decoy: 100,
  powerup: 75,
  stageClear: 1000,
  timeBonus: 10,
  unseenBonus: 600,
  noHitBonus: 400,
  escapeBonus: 2500,
  lifeBonus: 1000,
};

export const COMBO = { max: 5, hold: 4.2, decayStep: 2.2, cornStreak: 8, cornWindow: 1.6 };

/** The three ways to play: lives, and how fast, sharp-eyed and knife-happy the chasers are (Farm Fresh is the
 *  tuning the stages were built around). */
export const DIFFICULTY = {
  easy: { key: 'easy', label: 'FREE RANGE', blurb: '5 lives, slower farmers', lives: 5, speed: 0.9, sight: 0.85, throwGap: 1.3 },
  normal: { key: 'normal', label: 'FARM FRESH', blurb: '3 lives, the real deal', lives: 3, speed: 1, sight: 1, throwGap: 1 },
  hard: { key: 'hard', label: 'BUTTERBALL', blurb: '2 lives, sharper farmers', lives: 2, speed: 1.08, sight: 1.15, throwGap: 0.8 },
};
export const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];

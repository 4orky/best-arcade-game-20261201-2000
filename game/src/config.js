// SCRAPSTAR: tuning. One job: every number the rules and the renderer share,
// so a balance change lands in exactly one place.
export const CANVAS = { width: 1280, height: 720 };

// The play field: the HUD bar owns the top 64 pixels; the ship and its
// enemies live below it. The field is the whole canvas otherwise.
export const FIELD = { left: 8, right: 1272, top: 76, bottom: 712 };
export const HUD_HEIGHT = 64;

export const PLAYER = {
  radius: 16,
  speed: 430,
  fireInterval: 0.16,
  bulletSpeed: 760,
  bulletRadius: 5,
  lives: 3,
  invulnSeconds: 2.0,
  startX: 130,
  startY: 396,
};

export const BULLET = { playerDamage: 1, enemyDamage: 1 };

// Enemy kinds. speed is base px/s before the wave scaler; score is the base
// before the combo multiplier; scrap is how many scrap cores one drops.
export const ENEMIES = {
  drifter: { hp: 1, speed: 165, radius: 14, score: 50, scrap: 1, color: '#ff5d5d' },
  weaver: { hp: 2, speed: 175, radius: 15, score: 100, scrap: 2, color: '#c77dff' },
  bruiser: { hp: 6, speed: 62, radius: 27, score: 250, scrap: 4, color: '#ff9f1c' },
  asteroid: { hp: 3, speed: 110, radius: 22, score: 75, scrap: 1, color: '#9c7b54' },
};

export const SCRAP = { score: 25, collectRadius: 30, magnetRadius: 170, magnetSpeed: 420 };
export const COMBO = { max: 5, windowSeconds: 3.0 };

// Power-ups: shield eats one hit, rapid halves the fire interval, magnet pulls
// scrap from anywhere on screen. durations in seconds.
export const POWERUPS = {
  shield: { duration: 0, label: 'SHIELD', color: '#4cc9f0' },
  rapid: { duration: 9, label: 'RAPID', color: '#ffe66d' },
  magnet: { duration: 10, label: 'MAGNET', color: '#80ed99' },
};

export const WAVE = {
  bannerSeconds: 2.0,
  clearSeconds: 2.6,
  // Spawn pacing: interval shrinks with the wave, never below the floor.
  baseInterval: 0.72,
  intervalPerWave: 0.055,
  minInterval: 0.34,
  speedPerWave: 0.045,
  maxSpeedScale: 1.9,
  clearBonusPerWave: 100,
};

export const COLORS = {
  skyTop: '#0b1030',
  skyBottom: '#1b1440',
  nebulaTeal: 'rgba(45, 212, 191, 0.16)',
  nebulaAmber: 'rgba(255, 159, 28, 0.13)',
  nebulaViolet: 'rgba(150, 110, 255, 0.14)',
  hudPanel: 'rgba(8, 12, 34, 0.72)',
  hudLine: 'rgba(140, 170, 255, 0.35)',
  text: '#eaf2ff',
  textDim: '#9fb4dd',
  scoreGold: '#ffd166',
  scrapAmber: '#ffb703',
  heart: '#ff5d73',
  heartEmpty: 'rgba(255, 93, 115, 0.25)',
  shipTeal: '#2ec4b6',
  shipAmber: '#ffb703',
  bullet: '#ffe66d',
  enemyBullet: '#e0aaff',
};

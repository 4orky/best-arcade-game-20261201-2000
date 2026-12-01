// SCRAPSTAR tuning: every number the salvage run plays by, in one place.
// The canvas is 1280 by 720; the top strip is the instrument bar and the
// rest is open field. Nothing here touches the network or the DOM.
export const VIEW = {
  width: 1280,
  height: 720,
  barHeight: 64,
  fieldTop: 64,
  fieldBottom: 720,
};

export const PALETTE = {
  skyTop: '#0a0e2c',
  skyBottom: '#070a1c',
  bar: '#0a0f2e',
  barEdge: '#2a3560',
  label: '#8b93b8',
  gold: '#f6c945',
  scoreGold: '#ffd34d',
  white: '#f2f4ff',
  faintWhite: '#c7cdea',
  heart: '#ff5d73',
  heartEmpty: '#43283d',
  hull: '#2ee6c8',
  hullDark: '#0e7a6e',
  bolt: '#ffd94d',
  scrap: '#f5b81f',
  scrapCore: '#ffe08a',
  drifter: '#ff5a5a',
  weaver: '#b07cff',
  bruteFill: '#6b4e2e',
  bruteEdge: '#f5a623',
  bruteCore: '#ff8c2e',
  rock: '#7a6a55',
  rockDark: '#5a4a3a',
  shield: '#37e0ff',
  magnet: '#a78bfa',
  rapid: '#ff9f2e',
  titleTop: '#7cf2a8',
  titleBottom: '#ffd94d',
  overRed: '#ff5d73',
};

export const TUNING = {
  hulls: 3,
  shipSpeed: 300,
  shipRadius: 16,
  fireGap: 0.12,
  rapidGap: 0.06,
  bulletSpeed: 660,
  bulletLife: 1.2,
  bulletRadius: 5,
  bannerSeconds: 2.2,
  clearPause: 2.5,
  clearBonus: 100,
  scrapPoints: 25,
  invulnSeconds: 2.0,
  rapidSeconds: 8,
  magnetSeconds: 10,
  pickupChance: 0.12,
  magnetReach: 130,
  magnetBoost: 260,
  maxCombo: 9,
  spawnGap: 0.9,
  starCount: 144,
  nebulaCount: 5,
};

// What each rogue earns when it is blasted, and what it leaves behind.
export const FOE_DEFS = {
  drifter: { score: 50, hp: 1, radius: 14, speed: 120, scrap: 1 },
  weaver: { score: 80, hp: 2, radius: 16, speed: 85, scrap: 2 },
  rock: { score: 40, hp: 3, radius: 22, speed: 55, scrap: 1 },
  brute: { score: 150, hp: 6, radius: 34, speed: 38, scrap: 3 },
};

// How a wave is built: the count grows, and heavier rogues join later.
export function waveRoster(wave) {
  const roster = [];
  const drifters = 3 + wave;
  const weavers = 1 + Math.floor(wave / 2);
  const rocks = wave >= 2 ? Math.floor(wave / 2) : 0;
  const brutes = wave >= 2 ? Math.floor((wave - 1) / 2) : 0;
  for (let i = 0; i < drifters; i += 1) roster.push('drifter');
  for (let i = 0; i < weavers; i += 1) roster.push('weaver');
  for (let i = 0; i < rocks; i += 1) roster.push('rock');
  for (let i = 0; i < brutes; i += 1) roster.push('brute');
  return roster;
}

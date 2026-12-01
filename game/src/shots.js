// The four staged scenes the screenshots are taken from. Each one poses
// the run exactly as the cover, title, wave and game-over shots show it:
// the same numbers on the instruments, the same mix of rogues, scrap and
// bolts on the field. The scenes are frozen tableaus: the entry point
// renders the posed run and never steps it while a shot is staged.
import { FOE_DEFS } from './config.js';

function placeFoe(run, kind, x, y, hp = null) {
  const def = FOE_DEFS[kind];
  const foe = {
    kind,
    x,
    y,
    vx: -def.speed,
    vy: 0,
    hp: hp === null ? def.hp : hp,
    maxHp: def.hp,
    radius: def.radius,
    spin: 0.7,
    wobble: 1.1,
    alive: true,
  };
  run.foes.push(foe);
  return foe;
}

function placeShot(run, x, y, vx = 660, vy = 0) {
  run.shots.push({ x, y, vx, vy, life: 1.2 });
}

function placeHex(run, x, y) {
  run.salvage.push({ x, y, vx: 0, vy: 0, value: 1 });
}

function placePickup(run, kind, x, y) {
  run.pickups.push({ kind, x, y, vx: 0, vy: 0, life: 9 });
}

function placeFloater(run, x, y, text) {
  run.floaters.push({ x, y, text, life: 0.5, maxLife: 0.9 });
}

function placeRing(run, x, y, radius) {
  run.rings.push({ x, y, radius, maxRadius: radius, life: 0.3, maxLife: 0.6 });
}

function clearField(run) {
  run.shots = [];
  run.foes = [];
  run.salvage = [];
  run.pickups = [];
  run.floaters = [];
  run.rings = [];
  run.sparks = [];
  run.phase = 'fight';
  run.phaseT = 0;
  run.over = false;
  run.overNote = '';
}

function poseCover(run) {
  clearField(run);
  run.wave = 2;
  run.score = 700;
  run.combo = 2;
  run.bestCombo = 2;
  run.scrap = 3;
  run.hull = 3;
  run.waveKills = 5;
  run.waveTotal = 9;
  run.player.x = 150;
  run.player.y = 360;
  run.player.angle = 0;
  for (let i = 0; i < 8; i += 1) placeShot(run, 215 + i * 97, 360);
  placeShot(run, 1215, 452);
  placeShot(run, 895, 448);
  placeHex(run, 712, 392);
  placeHex(run, 738, 372);
  placeHex(run, 758, 412);
  placeHex(run, 772, 388);
  placeHex(run, 720, 420);
  placeHex(run, 1105, 75);
  placeHex(run, 1130, 35);
  placeHex(run, 1022, 298);
  placeHex(run, 1062, 288);
  placeFoe(run, 'brute', 1045, 325);
  placeRing(run, 1130, 420, 130);
  placeFloater(run, 1110, 445, '+150');
  placeFoe(run, 'weaver', 905, 165);
  placeFoe(run, 'weaver', 1245, 100);
  placeFoe(run, 'drifter', 1000, 255);
  placeFoe(run, 'drifter', 800, 525);
  placeFoe(run, 'drifter', 1130, 525);
  placeFoe(run, 'drifter', 1200, 555);
  placeFoe(run, 'drifter', 895, 675);
  placeFoe(run, 'drifter', 1010, 685);
  placeFoe(run, 'drifter', 1145, 640);
  return 'play';
}

function poseTitle(run) {
  clearField(run);
  run.wave = 1;
  run.score = 300;
  run.combo = 3;
  run.bestCombo = 3;
  run.scrap = 0;
  run.hull = 3;
  run.waveKills = 7;
  run.waveTotal = 10;
  run.player.x = 150;
  run.player.y = 300;
  run.player.angle = 0;
  for (let i = 0; i < 7; i += 1) placeShot(run, 215 + i * 100, 300);
  placeShot(run, 1015, 300);
  placeShot(run, 1120, 300);
  placeShot(run, 1215, 300);
  placeFoe(run, 'drifter', 490, 175);
  placeFoe(run, 'drifter', 640, 125);
  placeFoe(run, 'drifter', 800, 500);
  placeFoe(run, 'weaver', 905, 165);
  placeHex(run, 920, 255);
  placeHex(run, 1090, 240);
  placeHex(run, 1220, 300);
  placeFloater(run, 1090, 235, '+150');
  return 'title';
}

function poseWave(run) {
  clearField(run);
  run.wave = 4;
  run.score = 3475;
  run.combo = 3;
  run.bestCombo = 3;
  run.scrap = 14;
  run.hull = 2;
  run.waveKills = 11;
  run.waveTotal = 13;
  run.player.x = 60;
  run.player.y = 360;
  run.player.angle = 0;
  for (let i = 0; i < 6; i += 1) placeShot(run, 160 + i * 105, 360);
  placeShot(run, 1080, 150);
  placeShot(run, 1215, 140);
  placeHex(run, 685, 415);
  placeHex(run, 715, 405);
  placeHex(run, 730, 430);
  placeHex(run, 700, 445);
  placeHex(run, 955, 100);
  placeHex(run, 985, 125);
  placeHex(run, 1105, 135);
  placeHex(run, 1245, 130);
  placePickup(run, 'shield', 325, 300);
  placePickup(run, 'shield', 465, 300);
  placePickup(run, 'magnet', 430, 210);
  placePickup(run, 'magnet', 700, 265);
  placeRing(run, 695, 240, 130);
  placeFloater(run, 690, 205, '+150');
  placeFoe(run, 'weaver', 850, 255);
  placeFoe(run, 'weaver', 785, 215, 1);
  placeFoe(run, 'drifter', 715, 255);
  placeFoe(run, 'drifter', 575, 470);
  placeFoe(run, 'drifter', 260, 505);
  placeFoe(run, 'drifter', 895, 675);
  placeFoe(run, 'drifter', 600, 680);
  placeFoe(run, 'brute', 990, 330);
  placeFoe(run, 'brute', 990, 385);
  placeFoe(run, 'rock', 1075, 335);
  for (const [sx, sy] of [[40, 340], [55, 355], [30, 365], [48, 375], [35, 385]]) {
    run.sparks.push({ x: sx, y: sy, vx: -40, vy: 0, life: 0.35, maxLife: 0.35, size: 2.2, color: '#ffb02e' });
  }
  return 'play';
}

function poseOver(run) {
  clearField(run);
  run.wave = 2;
  run.score = 2650;
  run.combo = 1;
  run.bestCombo = 5;
  run.scrap = 14;
  run.hull = 0;
  run.kills = 15;
  run.waveKills = 6;
  run.waveTotal = 9;
  run.over = true;
  run.overNote = 'Hull torn open by a rogue drone.';
  run.player.x = 150;
  run.player.y = 360;
  run.player.angle = 0;
  placeShot(run, 815, 285);
  placeShot(run, 900, 335);
  placeShot(run, 950, 385);
  placeShot(run, 1020, 435);
  placeShot(run, 1100, 490);
  placeShot(run, 1160, 545);
  placeShot(run, 1215, 600);
  placeFoe(run, 'rock', 855, 195);
  placeFoe(run, 'weaver', 590, 180);
  placeHex(run, 855, 300);
  placeHex(run, 700, 200);
  return 'over';
}

export function poseScene(name, run) {
  if (name === 'cover') return poseCover(run);
  if (name === 'title') return poseTitle(run);
  if (name === 'wave') return poseWave(run);
  if (name === 'over') return poseOver(run);
  return 'title';
}

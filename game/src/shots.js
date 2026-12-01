// SCRAPSTAR: staged screenshot scenes. Each scene plays the real rules
// forward from a fresh world with a scripted autopilot — steer, fire and
// collect through stepWorld, the same functions a player uses — then composes
// the shot's moment through the game's own spawn functions. The frame is then
// drawn by the real renderer, so every screenshot is a real render of real
// game state, never a mock-up. One seed, one frame, every time.
import { FIELD } from './config.js';
import { clamp } from './random.js';
import { resetWorld, spawnEnemy, spawnPowerup, spawnScrap, stepWorld } from './world.js';

const SHOT_SEED = 7;
const SIM_DT = 1 / 30;

function fakeInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mouseClicked: false,
    mouseActive: false,
  };
}

function simStep(world, input) {
  stepWorld(world, SIM_DT, input);
  input.pressed.clear();
  input.mouseClicked = false;
}

/** Steer toward a point with the keyboard, for up to `maxSeconds`. */
function steerToward(world, input, tx, ty, maxSeconds = 2) {
  const p = world.player;
  let elapsed = 0;
  while (elapsed < maxSeconds && !world.gameOver) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    if (Math.hypot(dx, dy) < 14) return true;
    input.keys.clear();
    if (dy < -10) input.keys.add('w');
    if (dy > 10) input.keys.add('s');
    if (dx < -10) input.keys.add('a');
    if (dx > 10) input.keys.add('d');
    input.keys.add(' ');
    simStep(world, input);
    elapsed += SIM_DT;
  }
  return Math.hypot(tx - p.x, ty - p.y) < 60;
}

/**
 * The autopilot: fire constantly (a shmup player holds the trigger), dodge
 * whatever is about to hit the skiff, and chase the nearest scrap when the
 * sky is clear. `reckless` flies into danger instead — the game-over shot.
 */
function autopilotStep(world, input, reckless) {
  const p = world.player;
  input.keys.clear();
  input.keys.add(' ');
  // Nearest thing that can hurt the skiff: an enemy or orb closing in.
  let threat = null;
  let threatD = Infinity;
  for (const e of world.enemies) {
    const dx = e.x - p.x;
    if (dx < -40 || dx > 320) continue;
    const d = Math.hypot(dx, e.y - p.y);
    if (d < threatD) {
      threatD = d;
      threat = e;
    }
  }
  for (const o of world.enemyBullets) {
    const dx = o.x - p.x;
    if (dx < -20 || dx > 300) continue;
    const d = Math.hypot(dx, o.y - p.y);
    if (d < threatD) {
      threatD = d;
      threat = o;
    }
  }
  let tx = 150;
  let ty = 360;
  if (reckless && threat !== null) {
    tx = threat.x;
    ty = threat.y;
  } else if (threat !== null && threatD < 240) {
    // Dodge vertically away from the threat, and drift left for room.
    ty = threat.y > p.y ? p.y - 130 : p.y + 130;
    tx = p.x - 60;
  } else {
    // Chase the nearest scrap, but stay in the left half of the field.
    let scrap = null;
    let scrapD = Infinity;
    for (const s of world.scraps) {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < scrapD) {
        scrapD = d;
        scrap = s;
      }
    }
    if (scrap !== null && scrapD < 420) {
      tx = clamp(scrap.x, 90, 480);
      ty = scrap.y;
    } else {
      tx = 150;
      ty = 360 + Math.sin(world.time * 0.7) * 90;
    }
  }
  ty = clamp(ty, FIELD.top + 24, FIELD.bottom - 24);
  tx = clamp(tx, 60, 1100);
  if (ty < p.y - 10) input.keys.add('w');
  if (ty > p.y + 10) input.keys.add('s');
  if (tx < p.x - 10) input.keys.add('a');
  if (tx > p.x + 10) input.keys.add('d');
  simStep(world, input);
}

/** Play the autopilot forward for `seconds` of game time. */
function playFor(world, input, seconds, reckless = false) {
  for (let t = 0; t < seconds && !world.gameOver; t += SIM_DT) {
    autopilotStep(world, input, reckless);
  }
}

/** Step the world until the wave banner is over (at most `maxSeconds`): a
 *  staged action shot never lands on a banner frame. */
function settleToFight(world, input, maxSeconds = 3) {
  for (let t = 0; t < maxSeconds && world.waveState === 'banner' && !world.gameOver; t += SIM_DT) {
    autopilotStep(world, input, false);
  }
}

export const SHOT_NAMES = ['cover', 'title', 'wave', 'over'];

/**
 * Stage the named scene and return the screen to draw over it. Any other
 * name stages the cover. The world is left paused on the staged moment.
 */
export function stageShot(name, world) {
  const input = fakeInput();
  resetWorld(world, SHOT_SEED);
  if (name === 'title') {
    // A live field drifting behind the title card.
    playFor(world, input, 8);
    return 'title';
  }
  if (name === 'wave') {
    // A late wave: bruisers on screen, a power-up in reach, combo running.
    playFor(world, input, 64);
    if (world.gameOver) {
      resetWorld(world, SHOT_SEED);
      playFor(world, input, 40);
    }
    spawnEnemy(world, 'bruiser', 1010, 330);
    spawnEnemy(world, 'weaver', 940, 180);
    spawnEnemy(world, 'weaver', 980, 540);
    spawnPowerup(world, 'shield', 520, 300);
    spawnScrap(world, 760, 420, 4);
    playFor(world, input, 0.5);
    settleToFight(world, input);
    return 'play';
  }
  if (name === 'over') {
    // A real death: the reckless pilot flies into the field until it ends.
    playFor(world, input, 90, true);
    if (!world.gameOver) {
      world.lives = 1;
      world.player.invuln = 0;
      spawnEnemy(world, 'drifter', world.player.x + 10, world.player.y);
      for (let t = 0; t < 5 && !world.gameOver; t += SIM_DT) simStep(world, input);
    }
    // Let the hit flash fade and the wreck's debris settle before the frame.
    for (let t = 0; t < 1.2; t += SIM_DT) simStep(world, input);
    return 'over';
  }
  // Cover: a mid-run firefight — wave 2-3, bullets out, scrap in the air.
  playFor(world, input, 22);
  if (world.gameOver) {
    resetWorld(world, SHOT_SEED);
    playFor(world, input, 14);
  }
  spawnEnemy(world, 'bruiser', 1050, 300);
  spawnEnemy(world, 'weaver', 990, 170);
  spawnEnemy(world, 'weaver', 1030, 540);
  spawnEnemy(world, 'asteroid', 1120, 420);
  spawnEnemy(world, 'drifter', 1150, 240);
  spawnEnemy(world, 'drifter', 1180, 620);
  // Scrap far to the right, so it is still in the air when the frame lands.
  spawnScrap(world, 860, 380, 5);
  spawnScrap(world, 1020, 300, 3);
  playFor(world, input, 0.5);
  settleToFight(world, input);
  return 'play';
}

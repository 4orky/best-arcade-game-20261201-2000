// SCRAPSTAR: the entry point. Wires input, the world and the renderer into a
// requestAnimationFrame loop, owns the title / play / paused / over screens,
// and stages a screenshot scene when the page opens with ?shot=<name>.
import { CANVAS } from './config.js';
import { createInput, endFrame, keyPressed } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { stageShot } from './shots.js';
import { playQueued, sounds, toggleMute, unlockAudio } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 20261201;

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');

const world = createWorld(seed);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let lastTime = performance.now();
let muted = false;
let best = 0;

function startGame() {
  resetWorld(world, (seed + Math.floor(Math.random() * 100000)) % 2147483647);
  screen = SCREEN_PLAY;
}

function endGame() {
  best = Math.max(best, world.score);
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (screen === SCREEN_PLAY) {
    if (keyPressed(input, 'p')) {
      screen = SCREEN_PAUSED;
    } else {
      stepWorld(world, dt, input);
      if (world.gameOver) {
        endGame();
        screen = SCREEN_OVER;
      }
    }
  } else if (screen === SCREEN_PAUSED) {
    if (keyPressed(input, 'p')) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER) {
    if (keyPressed(input, 'r') || input.mouseClicked) {
      startGame();
    }
  }
  // The title screen does not step the rules: the field behind the card
  // stays a fresh sky, and its animation runs on wall-clock time below.
  if (keyPressed(input, 'm')) {
    muted = toggleMute();
  }
  playQueued(world);
  render(ctx, world, screen, screen === SCREEN_TITLE ? now / 1000 : world.time, best);
  endFrame(input);
  requestAnimationFrame(loop);
}

canvas.addEventListener('mousedown', () => {
  unlockAudio();
  if (screen === SCREEN_TITLE) {
    sounds.click();
    startGame();
  }
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ((key === 'enter' || key === ' ') && screen === SCREEN_TITLE) {
    unlockAudio();
    if (key === 'enter') sounds.click();
    startGame();
  }
});

// Screenshot mode: stage the scene synchronously, draw one frame, and stop.
// The frame the headless browser captures is the staged game, rendered live.
if (shotName !== null) {
  screen = stageShot(shotName, world);
  render(ctx, world, screen, world.time, 0);
  document.title = `SCRAPSTAR — shot ${shotName}`;
  window.__scrapstar = { world, screen: 'shot', shot: shotName };
} else {
  window.__scrapstar = { world, get screen() { return screen; }, get best() { return best; } };
  requestAnimationFrame(loop);
}

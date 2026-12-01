// SCRAPSTAR entry: builds the run, owns the four screens, and drives the
// frame loop. With ?shot=<name>&seed=<n> in the address it poses one frozen
// scene instead of playing, which is how the screenshots are taken.
// Played live it restarts instantly, answers in the same frame, and needs
// no network at all: every file it loads lives under game/.
import { VIEW } from './config.js';
import { clearHits, keyHit, makeControls } from './input.js';
import { drawRun } from './render.js';
import { advanceRun, newRun, resetRun } from './world.js';
import { poseScene } from './shots.js';
import { makeSoundboard } from './audio.js';

const query = new URLSearchParams(window.location.search);
const shotName = query.get('shot');
const seedText = Number(query.get('seed'));
const baseSeed = Number.isInteger(seedText) && seedText > 0 ? seedText : 20261201;

const canvas = document.querySelector('#game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d', { alpha: false });

const run = newRun(baseSeed);
const controls = makeControls(canvas);
const board = makeSoundboard();

let screen = 'title';
let staged = null;
let previous = performance.now();
let soundOff = false;
let bestRun = 0;

if (shotName) {
  staged = poseScene(shotName, run);
  screen = staged;
}

function launch() {
  const freshSeed = (baseSeed + Date.now()) % 2147483647;
  resetRun(run, freshSeed);
  screen = 'play';
}

function finish() {
  if (run.score > bestRun) bestRun = run.score;
}

function playEvents() {
  for (const event of run.events) {
    if (event === 'shoot') board.shoot();
    else if (event === 'blast') board.blast();
    else if (event === 'chime') board.chime();
    else if (event === 'thud') board.thud();
    else if (event === 'wave') board.waveHorn();
    else if (event === 'power') board.power();
  }
  run.events.length = 0;
}

function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;

  if (keyHit(controls, 'm')) {
    soundOff = !soundOff;
    board.setMuted(soundOff);
  }

  if (staged === null) {
    if (screen === 'title') {
      if (keyHit(controls, 'enter') || controls.pointerHit) {
        board.unlock();
        launch();
      }
    } else if (screen === 'play') {
      if (keyHit(controls, 'p')) {
        screen = 'paused';
      } else {
        advanceRun(run, dt, controls);
        playEvents();
        if (run.over) {
          finish();
          screen = 'over';
        }
      }
    } else if (screen === 'paused') {
      if (keyHit(controls, 'p')) screen = 'play';
    } else if (screen === 'over') {
      if (keyHit(controls, 'r') || controls.pointerHit) {
        board.unlock();
        launch();
      }
    }
  }

  drawRun(ctx, run, screen, now);
  clearHits(controls);
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => board.unlock());
window.addEventListener('keydown', () => board.unlock());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && staged === null && screen === 'play') screen = 'paused';
});
requestAnimationFrame(frame);

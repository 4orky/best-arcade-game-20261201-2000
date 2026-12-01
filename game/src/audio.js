// SCRAPSTAR: sound, synthesised at play time with WebAudio — no audio files,
// no network. Every effect is a few oscillators or a burst of filtered noise.
// Nothing here runs until the player first interacts (the browser's autoplay
// rule), and a headless screenshot render never creates the context at all.
let ctx = null;
let muted = false;
let noiseBuffer = null;

export function unlockAudio() {
  if (ctx !== null) return;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (AudioContext === undefined) return;
    ctx = new AudioContext();
    const len = ctx.sampleRate * 0.4;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (ctx === null || muted) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

function noise(dur, vol, filterFreq) {
  if (ctx === null || muted || noiseBuffer === null) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

/** Play one named effect. Unknown names are ignored. */
export const sounds = {
  shoot() {
    tone(720, 0.07, 'square', 0.05, 340);
  },
  explode() {
    noise(0.28, 0.22, 900);
    tone(140, 0.22, 'sawtooth', 0.08, 42);
  },
  coin() {
    tone(988, 0.07, 'sine', 0.09);
    setTimeout(() => tone(1319, 0.1, 'sine', 0.09), 55);
  },
  hit() {
    noise(0.3, 0.28, 500);
    tone(90, 0.3, 'sawtooth', 0.14, 38);
  },
  shield() {
    tone(520, 0.12, 'triangle', 0.1, 780);
  },
  wave() {
    tone(220, 0.28, 'sawtooth', 0.07, 440);
    setTimeout(() => tone(330, 0.28, 'sawtooth', 0.07, 660), 120);
  },
  clear() {
    tone(523, 0.12, 'triangle', 0.1);
    setTimeout(() => tone(659, 0.12, 'triangle', 0.1), 110);
    setTimeout(() => tone(784, 0.2, 'triangle', 0.1), 220);
  },
  powerup() {
    tone(660, 0.09, 'sine', 0.1, 990);
    setTimeout(() => tone(990, 0.14, 'sine', 0.1), 80);
  },
  over() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => setTimeout(() => tone(n, 0.32, 'triangle', 0.12), i * 190));
  },
  click() {
    tone(600, 0.05, 'sine', 0.07);
  },
};

/** Drain a world's queued effect names into the synth. */
export function playQueued(world) {
  if (world.sfx.length === 0) return;
  for (const name of world.sfx) {
    const fn = sounds[name];
    if (fn !== undefined) fn();
  }
  world.sfx.length = 0;
}

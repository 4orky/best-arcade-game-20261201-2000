// Synthesised sound effects, built with the Web Audio API alone: no audio
// files, no network. The context is created on the first player gesture,
// because browsers keep it suspended until then. Every effect is a short
// oscillator or filtered-noise burst through one master gain.
export function makeSoundboard() {
  const board = {
    ctx: null,
    master: null,
    muted: false,
  };

  function ensure() {
    if (board.ctx) {
      if (board.ctx.state === 'suspended') board.ctx.resume();
      return board.ctx;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    board.ctx = new Ctor();
    board.master = board.ctx.createGain();
    board.master.gain.value = board.muted ? 0 : 0.22;
    board.master.connect(board.ctx.destination);
    return board.ctx;
  }

  function tone(freqFrom, freqTo, seconds, kind, loud) {
    const ctx = ensure();
    if (!ctx || board.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
    gain.gain.setValueAtTime(loud, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(board.master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, filterFreq, loud) {
    const ctx = ensure();
    if (!ctx || board.muted) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(loud, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(board.master);
    source.start(now);
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(muted) {
      board.muted = muted;
      if (board.master) board.master.gain.value = muted ? 0 : 0.22;
    },
    isMuted() {
      return board.muted;
    },
    shoot() {
      tone(880, 320, 0.08, 'square', 0.16);
    },
    blast() {
      noise(0.28, 900, 0.5);
      tone(180, 40, 0.25, 'sine', 0.4);
    },
    chime() {
      tone(660, 660, 0.09, 'sine', 0.25);
      tone(990, 990, 0.12, 'sine', 0.2);
    },
    thud() {
      noise(0.2, 300, 0.5);
      tone(120, 50, 0.2, 'sawtooth', 0.3);
    },
    waveHorn() {
      tone(220, 220, 0.12, 'triangle', 0.25);
      tone(330, 330, 0.16, 'triangle', 0.25);
    },
    power() {
      tone(440, 880, 0.18, 'sine', 0.28);
    },
  };
}

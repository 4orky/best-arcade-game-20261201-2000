// The salvage run itself: waves, the skiff, rogues, scrap, pickups and
// the score. Pure simulation, no DOM and no sound: it reports what happened
// through `run.events`, and the entry point turns those into sounds.
// A run is deterministic for its seed: the same seed plays the same field.
import { FOE_DEFS, TUNING, VIEW, waveRoster } from './config.js';
import { makeRng, shuffleWith } from './random.js';

const PICKUP_KINDS = ['shield', 'rapid', 'magnet'];
const NEBULA_TINTS = [
  'rgba(45, 212, 191, 0.10)',
  'rgba(139, 92, 246, 0.12)',
  'rgba(59, 110, 246, 0.10)',
  'rgba(245, 184, 31, 0.07)',
];

function buildBackdrop(rng) {
  const stars = [];
  for (let i = 0; i < TUNING.starCount; i += 1) {
    stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      r: rng.range(0.6, 1.8),
      tw: rng.range(0, Math.PI * 2),
    });
  }
  const nebulae = [];
  for (let i = 0; i < TUNING.nebulaCount; i += 1) {
    nebulae.push({
      x: rng.range(80, VIEW.width - 80),
      y: rng.range(100, VIEW.height - 100),
      radius: rng.range(120, 320),
      tint: NEBULA_TINTS[i % NEBULA_TINTS.length],
    });
  }
  return { stars, nebulae };
}

export function newRun(seed) {
  const run = {
    seed,
    rng: null,
    score: 0,
    scrap: 0,
    kills: 0,
    combo: 1,
    bestCombo: 1,
    wave: 1,
    phase: 'banner',
    phaseT: 0,
    hull: TUNING.hulls,
    over: false,
    overNote: '',
    shotsFired: 0,
    elapsed: 0,
    waveKills: 0,
    waveTotal: 0,
    pickupCycle: 0,
    spawnT: 0,
    thrustT: 0,
    player: null,
    shots: [],
    foes: [],
    salvage: [],
    pickups: [],
    floaters: [],
    rings: [],
    sparks: [],
    queue: [],
    backdrop: null,
    events: [],
  };
  resetRun(run, seed);
  return run;
}

export function resetRun(run, seed) {
  run.seed = seed;
  run.rng = makeRng(seed);
  run.score = 0;
  run.scrap = 0;
  run.kills = 0;
  run.combo = 1;
  run.bestCombo = 1;
  run.wave = 1;
  run.phase = 'banner';
  run.phaseT = 0;
  run.hull = TUNING.hulls;
  run.over = false;
  run.overNote = '';
  run.shotsFired = 0;
  run.elapsed = 0;
  run.pickupCycle = 0;
  run.spawnT = 0;
  run.thrustT = 0;
  run.player = {
    x: 150,
    y: VIEW.height / 2,
    angle: 0,
    invuln: 0,
    shield: false,
    rapidT: 0,
    magnetT: 0,
    fireT: 0,
    thrust: false,
  };
  run.shots = [];
  run.foes = [];
  run.salvage = [];
  run.pickups = [];
  run.floaters = [];
  run.rings = [];
  run.sparks = [];
  run.backdrop = buildBackdrop(run.rng);
  run.queue = shuffleWith(run.rng, waveRoster(1));
  run.waveTotal = run.queue.length;
  run.waveKills = 0;
  run.events = [];
}

export function launchFoe(run, kind, x, y) {
  const def = FOE_DEFS[kind];
  const foe = {
    kind,
    x,
    y,
    vx: -def.speed * run.rng.range(0.9, 1.15),
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    spin: run.rng.range(0, Math.PI * 2),
    wobble: run.rng.range(0, Math.PI * 2),
    alive: true,
  };
  run.foes.push(foe);
  return foe;
}

export function dropSalvage(run, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    run.salvage.push({
      x: x + run.rng.range(-18, 18),
      y: y + run.rng.range(-18, 18),
      vx: run.rng.range(-30, -8),
      vy: run.rng.range(-14, 14),
      value: 1,
    });
  }
}

function burstSparks(run, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = run.rng.range(0, Math.PI * 2);
    const v = run.rng.range(speed * 0.3, speed);
    run.sparks.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: run.rng.range(0.3, 0.7),
      maxLife: 0.7,
      size: run.rng.range(1.5, 3.5),
      color,
    });
  }
}

function addFloater(run, x, y, text) {
  run.floaters.push({ x, y, text, life: 0.9, maxLife: 0.9 });
}

function addRing(run, x, y, maxRadius) {
  run.rings.push({ x, y, radius: 8, maxRadius, life: 0.6, maxLife: 0.6 });
}

function killFoe(run, foe) {
  const def = FOE_DEFS[foe.kind];
  foe.alive = false;
  const earned = def.score * run.combo;
  run.score += earned;
  run.kills += 1;
  run.waveKills += 1;
  run.combo = Math.min(run.combo + 1, TUNING.maxCombo);
  if (run.combo > run.bestCombo) run.bestCombo = run.combo;
  dropSalvage(run, foe.x, foe.y, def.scrap);
  if (run.rng.chance(TUNING.pickupChance)) {
    const kind = PICKUP_KINDS[run.pickupCycle % PICKUP_KINDS.length];
    run.pickupCycle += 1;
    run.pickups.push({ kind, x: foe.x, y: foe.y, vx: -20, vy: 0, life: 9 });
  }
  addFloater(run, foe.x, foe.y - 18, `+${earned}`);
  addRing(run, foe.x, foe.y, 130);
  burstSparks(run, foe.x, foe.y, '#ffd94d', 14, 260);
  run.events.push('blast');
}

function hurtPlayer(run, foe) {
  const player = run.player;
  foe.alive = false;
  burstSparks(run, player.x, player.y, '#ff5d73', 18, 300);
  addRing(run, player.x, player.y, 90);
  if (player.shield) {
    player.shield = false;
    player.invuln = 1;
    addFloater(run, player.x, player.y - 30, 'SHIELD DOWN');
    run.events.push('thud');
    return;
  }
  run.hull -= 1;
  run.combo = 1;
  player.invuln = TUNING.invulnSeconds;
  addFloater(run, player.x, player.y - 30, 'HULL HIT');
  run.events.push('thud');
  if (run.hull <= 0) {
    run.over = true;
    run.overNote = 'Hull torn open by a rogue drone.';
    addRing(run, player.x, player.y, 170);
    burstSparks(run, player.x, player.y, '#2ee6c8', 26, 340);
  }
}

function stepPlayer(run, dt, controls) {
  const player = run.player;
  let mx = 0;
  let my = 0;
  if (controls.down.has('w') || controls.down.has('arrowup')) my -= 1;
  if (controls.down.has('s') || controls.down.has('arrowdown')) my += 1;
  if (controls.down.has('a') || controls.down.has('arrowleft')) mx -= 1;
  if (controls.down.has('d') || controls.down.has('arrowright')) mx += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    player.x += (mx / len) * TUNING.shipSpeed * dt;
    player.y += (my / len) * TUNING.shipSpeed * dt;
    player.thrust = true;
    run.thrustT -= dt;
    if (run.thrustT <= 0) {
      run.thrustT = 0.05;
      const back = player.angle + Math.PI;
      run.sparks.push({
        x: player.x + Math.cos(back) * 20,
        y: player.y + Math.sin(back) * 20,
        vx: Math.cos(back) * 90 + run.rng.range(-20, 20),
        vy: Math.sin(back) * 90 + run.rng.range(-20, 20),
        life: 0.35,
        maxLife: 0.35,
        size: 2.2,
        color: '#ffb02e',
      });
    }
  } else {
    player.thrust = false;
  }
  player.x = Math.max(24, Math.min(VIEW.width - 24, player.x));
  player.y = Math.max(VIEW.barHeight + 24, Math.min(VIEW.height - 24, player.y));

  if (controls.pointerSeen) {
    player.angle = Math.atan2(controls.pointer.y - player.y, controls.pointer.x - player.x);
  } else {
    player.angle = 0;
  }

  if (player.invuln > 0) player.invuln -= dt;
  if (player.rapidT > 0) player.rapidT -= dt;
  if (player.magnetT > 0) player.magnetT -= dt;

  const firing = controls.down.has(' ') || controls.pointerDown;
  player.fireT -= dt;
  if (firing && player.fireT <= 0) {
    player.fireT = player.rapidT > 0 ? TUNING.rapidGap : TUNING.fireGap;
    const nose = 24;
    run.shots.push({
      x: player.x + Math.cos(player.angle) * nose,
      y: player.y + Math.sin(player.angle) * nose,
      vx: Math.cos(player.angle) * TUNING.bulletSpeed,
      vy: Math.sin(player.angle) * TUNING.bulletSpeed,
      life: TUNING.bulletLife,
    });
    run.shotsFired += 1;
    run.events.push('shoot');
  }
}

function stepFoes(run, dt) {
  for (const foe of run.foes) {
    if (!foe.alive) continue;
    if (foe.kind === 'drifter') {
      foe.y += Math.sin(run.elapsed * 2 + foe.wobble) * 30 * dt;
    } else if (foe.kind === 'weaver') {
      foe.y += Math.sin(run.elapsed * 3 + foe.wobble) * 95 * dt;
    } else if (foe.kind === 'rock') {
      foe.spin += dt * 1.2;
      foe.y += Math.sin(run.elapsed * 1.2 + foe.wobble) * 18 * dt;
    } else {
      foe.y += Math.sin(run.elapsed * 1.5 + foe.wobble) * 22 * dt;
    }
    foe.x += foe.vx * dt;
    if (foe.x < -70) {
      foe.x = VIEW.width + 40;
      foe.y = run.rng.range(90, VIEW.height - 60);
    }
  }
  run.foes = run.foes.filter((foe) => foe.alive);
}

function stepShots(run, dt) {
  for (const shot of run.shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    for (const foe of run.foes) {
      if (!foe.alive || shot.life <= 0) continue;
      const dx = foe.x - shot.x;
      const dy = foe.y - shot.y;
      const reach = foe.radius + TUNING.bulletRadius;
      if (dx * dx + dy * dy < reach * reach) {
        shot.life = 0;
        foe.hp -= 1;
        burstSparks(run, shot.x, shot.y, '#ffd94d', 4, 160);
        if (foe.hp <= 0) killFoe(run, foe);
        break;
      }
    }
  }
  run.shots = run.shots.filter(
    (shot) => shot.life > 0 && shot.x > -20 && shot.x < VIEW.width + 20 && shot.y > -20 && shot.y < VIEW.height + 20,
  );
}

function stepSalvage(run, dt) {
  const player = run.player;
  const reach = player.magnetT > 0 ? TUNING.magnetBoost : TUNING.magnetReach;
  for (const hex of run.salvage) {
    const dx = player.x - hex.x;
    const dy = player.y - hex.y;
    const dist = Math.hypot(dx, dy);
    if (dist < reach && dist > 1) {
      hex.vx += (dx / dist) * 900 * dt;
      hex.vy += (dy / dist) * 900 * dt;
    } else {
      hex.vx += (0 - hex.vx) * 0.5 * dt;
      hex.vy += (0 - hex.vy) * 0.5 * dt;
    }
    hex.x += hex.vx * dt;
    hex.y += hex.vy * dt;
    if (dist < 28) {
      hex.value = 0;
      run.scrap += 1;
      run.score += TUNING.scrapPoints;
      addFloater(run, hex.x, hex.y - 12, `+${TUNING.scrapPoints}`);
      run.events.push('chime');
    }
  }
  run.salvage = run.salvage.filter((hex) => hex.value > 0 && hex.x > -30);
}

function stepPickups(run, dt) {
  const player = run.player;
  for (const item of run.pickups) {
    item.x += item.vx * dt;
    item.life -= dt;
    const dx = player.x - item.x;
    const dy = player.y - item.y;
    if (dx * dx + dy * dy < 30 * 30) {
      item.life = 0;
      if (item.kind === 'shield') {
        player.shield = true;
        addFloater(run, player.x, player.y - 30, 'SHIELD UP');
      } else if (item.kind === 'rapid') {
        player.rapidT = TUNING.rapidSeconds;
        addFloater(run, player.x, player.y - 30, 'RAPID FIRE');
      } else {
        player.magnetT = TUNING.magnetSeconds;
        addFloater(run, player.x, player.y - 30, 'MAGNET');
      }
      run.events.push('power');
    }
  }
  run.pickups = run.pickups.filter((item) => item.life > 0 && item.x > -30);
}

function stepAmbient(run, dt) {
  for (const floater of run.floaters) {
    floater.y -= 30 * dt;
    floater.life -= dt;
  }
  run.floaters = run.floaters.filter((floater) => floater.life > 0);
  for (const ring of run.rings) {
    ring.life -= dt;
    ring.radius = ring.maxRadius * (1 - Math.max(0, ring.life) / ring.maxLife);
  }
  run.rings = run.rings.filter((ring) => ring.life > 0);
  for (const spark of run.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.98;
    spark.vy *= 0.98;
    spark.life -= dt;
  }
  run.sparks = run.sparks.filter((spark) => spark.life > 0);
}

function checkRam(run) {
  const player = run.player;
  if (player.invuln > 0) return;
  for (const foe of run.foes) {
    if (!foe.alive) continue;
    const dx = foe.x - player.x;
    const dy = foe.y - player.y;
    const reach = foe.radius + TUNING.shipRadius - 4;
    if (dx * dx + dy * dy < reach * reach) {
      hurtPlayer(run, foe);
      if (run.over) return;
      break;
    }
  }
}

function spawnFromQueue(run, dt) {
  if (run.queue.length === 0) return;
  run.spawnT -= dt;
  if (run.spawnT > 0) return;
  run.spawnT = TUNING.spawnGap;
  const kind = run.queue.shift();
  launchFoe(run, kind, VIEW.width + 40, run.rng.range(90, VIEW.height - 60));
}

export function advanceRun(run, dt, controls) {
  run.elapsed += dt;
  if (run.over) {
    stepAmbient(run, dt);
    return;
  }
  if (run.phase === 'banner') {
    run.phaseT += dt;
    stepPlayer(run, dt, controls);
    stepAmbient(run, dt);
    if (run.phaseT >= TUNING.bannerSeconds) {
      run.phase = 'fight';
      run.phaseT = 0;
      run.events.push('wave');
    }
    return;
  }
  if (run.phase === 'clear') {
    run.phaseT += dt;
    stepPlayer(run, dt, controls);
    stepAmbient(run, dt);
    if (run.phaseT >= TUNING.clearPause) {
      run.wave += 1;
      run.phase = 'banner';
      run.phaseT = 0;
      run.queue = shuffleWith(run.rng, waveRoster(run.wave));
      run.waveTotal = run.queue.length;
      run.waveKills = 0;
    }
    return;
  }
  spawnFromQueue(run, dt);
  stepPlayer(run, dt, controls);
  stepFoes(run, dt);
  stepShots(run, dt);
  stepSalvage(run, dt);
  stepPickups(run, dt);
  stepAmbient(run, dt);
  checkRam(run);
  if (!run.over && run.queue.length === 0 && run.foes.length === 0) {
    const bonus = TUNING.clearBonus * run.wave;
    run.score += bonus;
    run.phase = 'clear';
    run.phaseT = 0;
    addFloater(run, VIEW.width / 2, VIEW.height / 2 - 40, `WAVE CLEAR +${bonus}`);
    run.events.push('wave');
  }
}

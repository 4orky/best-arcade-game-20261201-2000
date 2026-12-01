// SCRAPSTAR: the rules. No DOM, no canvas, no sound here — just state and
// the step function, so the same code runs in the browser, in the screenshot
// stager and in a headless logic test. A world is built from one seed, so a
// staged scene always comes back the same.
import {
  BULLET, CANVAS, COLORS, COMBO, ENEMIES, FIELD, PLAYER, POWERUPS, SCRAP, WAVE,
} from './config.js';
import { clamp, mulberry32, pick, randInt, randRange } from './random.js';

const ENEMY_KINDS = ['drifter', 'weaver', 'bruiser', 'asteroid'];

/** The starfield and nebulae behind the game, placed once from the seed. */
function makeBackdrop(rng) {
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = layer === 0 ? 70 : layer === 1 ? 46 : 28;
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rng() * CANVAS.width,
        y: rng() * CANVAS.height,
        layer,
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        tw: rng() * Math.PI * 2,
      });
    }
  }
  const nebulae = [];
  const tints = [COLORS.nebulaTeal, COLORS.nebulaAmber, COLORS.nebulaViolet];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: rng() * CANVAS.width,
      y: 60 + rng() * (CANVAS.height - 120),
      r: 150 + rng() * 190,
      tint: tints[i % tints.length],
    });
  }
  return { stars, nebulae };
}

/** A fresh world from `seed`. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    time: 0,
    wave: 0,
    waveState: 'banner',
    waveT: WAVE.bannerSeconds,
    spawnQueue: [],
    spawnTimer: 0,
    score: 0,
    scrap: 0,
    lives: PLAYER.lives,
    combo: 1,
    comboT: 0,
    bestCombo: 1,
    player: {
      x: PLAYER.startX,
      y: PLAYER.startY,
      fireCd: 0,
      invuln: 0,
      shield: false,
      rapidT: 0,
      magnetT: 0,
      tilt: 0,
      thrust: 0,
      trailT: 0,
    },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    scraps: [],
    powerups: [],
    particles: [],
    floaters: [],
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    wavesCleared: 0,
    scrapCollected: 0,
    gameOver: false,
    overReason: '',
    shake: 0,
    flash: 0,
    sfx: [],
    backdrop: makeBackdrop(rng),
  };
  startWave(world, 1);
  return world;
}

/** Rebuild `world` in place from a new seed (same object, fresh state). */
export function resetWorld(world, seed) {
  Object.assign(world, createWorld(seed));
}

function sfx(world, name) {
  world.sfx.push(name);
}

/** The wave's speed multiplier: faster every wave, capped. */
function speedScale(world) {
  return Math.min(WAVE.maxSpeedScale, 1 + (world.wave - 1) * WAVE.speedPerWave);
}

/** How fast this wave spawns: quicker every wave, floored. */
function spawnInterval(world) {
  return Math.max(WAVE.minInterval, WAVE.baseInterval - (world.wave - 1) * WAVE.intervalPerWave);
}

/** The spawn list for a wave: drifters always, weavers from wave 2, bruisers
 *  from wave 4, asteroids mixed in from wave 2. Shuffled, so no two waves
 *  feel identical. */
function buildWaveQueue(world, wave) {
  const queue = [];
  const drifters = 4 + wave * 2;
  for (let i = 0; i < drifters; i += 1) queue.push('drifter');
  if (wave >= 2) {
    const weavers = 1 + Math.floor(wave / 2);
    for (let i = 0; i < weavers; i += 1) queue.push('weaver');
    const rocks = Math.floor(wave / 2);
    for (let i = 0; i < rocks; i += 1) queue.push('asteroid');
  }
  if (wave >= 4) {
    const bruisers = Math.floor((wave - 2) / 2);
    for (let i = 0; i < bruisers; i += 1) queue.push('bruiser');
  }
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}

function startWave(world, wave) {
  world.wave = wave;
  world.waveState = 'banner';
  world.waveT = WAVE.bannerSeconds;
  world.spawnQueue = buildWaveQueue(world, wave);
  world.spawnTimer = 0.6;
}

/** Put an enemy of `kind` into the field at (x, y). */
export function spawnEnemy(world, kind, x, y) {
  const spec = ENEMIES[kind];
  const enemy = {
    kind,
    x,
    y,
    hp: spec.hp,
    radius: spec.radius,
    score: spec.score,
    scrap: spec.scrap,
    color: spec.color,
    speed: spec.speed * speedScale(world) * randRange(world.rng, 0.9, 1.1),
    phase: world.rng() * Math.PI * 2,
    rot: world.rng() * Math.PI * 2,
    rotSpeed: randRange(world.rng, -1.4, 1.4),
    fireCd: randRange(world.rng, 1.6, 2.8),
    seed: world.rng(),
    alive: true,
  };
  // Asteroids vary in size; the radius follows the draw size.
  if (kind === 'asteroid') {
    enemy.radius = randRange(world.rng, 17, 30);
    enemy.hp = enemy.radius > 24 ? 4 : 3;
  }
  world.enemies.push(enemy);
  return enemy;
}

/** Drop `count` scrap cores around (x, y) with a little scatter. */
export function spawnScrap(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    world.scraps.push({
      x: clamp(x + randRange(world.rng, -18, 18), 20, CANVAS.width - 20),
      y: clamp(y + randRange(world.rng, -18, 18), FIELD.top + 10, FIELD.bottom - 10),
      vx: randRange(world.rng, -70, -20),
      vy: randRange(world.rng, -30, 30),
      phase: world.rng() * Math.PI * 2,
      alive: true,
    });
  }
}

/** Drop a power-up of `kind` at (x, y). */
export function spawnPowerup(world, kind, x, y) {
  world.powerups.push({ kind, x, y, vx: -46, phase: world.rng() * Math.PI * 2, alive: true });
}

function burst(world, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = randRange(world.rng, speed * 0.25, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: randRange(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: randRange(world.rng, 2, 5),
      color,
      shape: 'shard',
    });
  }
  if (world.particles.length > 420) world.particles.splice(0, world.particles.length - 420);
}

function ring(world, x, y, color) {
  world.particles.push({ x, y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45, size: 8, color, shape: 'ring' });
}

function floater(world, x, y, text, color = '#eaf2ff', size = 16) {
  world.floaters.push({ x, y, text, life: 1.1, maxLife: 1.1, color, size });
  if (world.floaters.length > 24) world.floaters.shift();
}

function addScore(world, points, x, y) {
  world.score += points;
  if (x !== undefined) floater(world, x, y, `+${points}`, '#ffd166', 15);
}

function firePlayerBullet(world) {
  const p = world.player;
  world.bullets.push({
    x: p.x + 26,
    y: p.y - 4,
    vx: PLAYER.bulletSpeed,
    vy: 0,
    radius: PLAYER.bulletRadius,
    alive: true,
  });
  world.bullets.push({
    x: p.x + 26,
    y: p.y + 4,
    vx: PLAYER.bulletSpeed,
    vy: 0,
    radius: PLAYER.bulletRadius,
    alive: true,
  });
  world.shotsFired += 2;
  world.particles.push({
    x: p.x + 30, y: p.y, vx: 120, vy: 0, life: 0.08, maxLife: 0.08, size: 9, color: '#ffe66d', shape: 'dot',
  });
  sfx(world, 'shoot');
}

/** Kill an enemy: score with the combo, scrap, maybe a power-up, debris. */
function killEnemy(world, enemy) {
  enemy.alive = false;
  world.kills += 1;
  if (world.comboT > 0) world.combo = Math.min(COMBO.max, world.combo + 1);
  else world.combo = 1;
  world.comboT = COMBO.windowSeconds;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  addScore(world, enemy.score * world.combo, enemy.x, enemy.y);
  spawnScrap(world, enemy.x, enemy.y, enemy.scrap);
  burst(world, enemy.x, enemy.y, enemy.color, enemy.kind === 'bruiser' ? 26 : 14);
  ring(world, enemy.x, enemy.y, enemy.color);
  world.shake = Math.max(world.shake, enemy.kind === 'bruiser' ? 9 : 4);
  sfx(world, 'explode');
  if (world.rng() < 0.12) {
    spawnPowerup(world, pick(world.rng, ['shield', 'rapid', 'magnet']), enemy.x, enemy.y);
  }
}

/** The player takes a hit: shield eats it, else a life goes and the combo dies. */
function damagePlayer(world, x, y) {
  const p = world.player;
  if (p.invuln > 0 || world.gameOver) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.0;
    burst(world, p.x, p.y, '#4cc9f0', 16, 200);
    ring(world, p.x, p.y, '#4cc9f0');
    floater(world, p.x, p.y - 30, 'SHIELD DOWN', '#4cc9f0', 15);
    sfx(world, 'shield');
    return;
  }
  world.lives -= 1;
  world.combo = 1;
  world.comboT = 0;
  p.invuln = PLAYER.invulnSeconds;
  world.shake = 16;
  world.flash = 0.35;
  burst(world, p.x, p.y, '#ff5d73', 24, 320);
  ring(world, p.x, p.y, '#ff5d73');
  sfx(world, 'hit');
  if (world.lives <= 0) {
    world.gameOver = true;
    world.overReason = 'The debris field claims another skiff.';
    burst(world, p.x, p.y, '#ffb703', 40, 420);
    burst(world, p.x, p.y, '#2ec4b6', 30, 360);
    sfx(world, 'over');
  }
}

/** Fire an enemy orb from (x, y) toward the player. */
function fireEnemyOrb(world, enemy) {
  const p = world.player;
  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = 200;
  world.enemyBullets.push({
    x: enemy.x - enemy.radius,
    y: enemy.y,
    vx: (dx / d) * speed,
    vy: (dy / d) * speed,
    radius: 6,
    alive: true,
  });
}

function stepPlayer(world, dt, input) {
  const p = world.player;
  if (world.gameOver) return;
  let mx = 0;
  let my = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) mx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) mx += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) my -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER.speed * dt;
    p.y += (my / len) * PLAYER.speed * dt;
    p.tilt = clamp((my / len) * 0.35, -0.35, 0.35);
  } else if (input.mouseActive) {
    // Mouse steers: ease toward the pointer, faster the further away it is.
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const step = Math.min(d, PLAYER.speed * 1.15 * dt);
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
      p.tilt = clamp((dy / d) * 0.3, -0.3, 0.3);
    } else {
      p.tilt *= 0.9;
    }
  } else {
    p.tilt *= 0.9;
  }
  p.x = clamp(p.x, FIELD.left + 20, FIELD.right - 20);
  p.y = clamp(p.y, FIELD.top + 20, FIELD.bottom - 20);
  p.thrust = mx !== 0 || my !== 0 || (input.mouseActive && Math.hypot(input.mouseX - p.x, input.mouseY - p.y) > 30) ? 1 : 0;

  p.fireCd -= dt;
  const firing = input.keys.has(' ') || input.mouseDown;
  if (firing && p.fireCd <= 0) {
    firePlayerBullet(world);
    p.fireCd = p.rapidT > 0 ? PLAYER.fireInterval / 2 : PLAYER.fireInterval;
  }
  // Engine trail, throttled so it stays a trail and not a flood.
  p.trailT -= dt;
  if (p.thrust > 0 && p.trailT <= 0) {
    p.trailT = 0.03;
    world.particles.push({
      x: p.x - 24, y: p.y + randRange(world.rng, -4, 4),
      vx: -140, vy: randRange(world.rng, -12, 12),
      life: 0.28, maxLife: 0.28, size: 3, color: '#ffb703', shape: 'dot',
    });
  }
}

function stepEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    if (!e.alive) continue;
    const t = world.time;
    if (e.kind === 'drifter') {
      e.x -= e.speed * dt;
      e.y += Math.sin(t * 2.2 + e.phase) * 34 * dt;
    } else if (e.kind === 'weaver') {
      e.x -= e.speed * dt;
      e.y += Math.sin(t * 3.1 + e.phase) * 150 * dt;
      e.fireCd -= dt;
      if (e.fireCd <= 0 && world.wave >= 3 && e.x > 320 && e.x < 1220 && !world.gameOver) {
        fireEnemyOrb(world, e);
        e.fireCd = randRange(world.rng, 2.0, 2.9);
      }
    } else if (e.kind === 'bruiser') {
      e.x -= e.speed * dt;
      e.y += clamp(p.y - e.y, -34, 34) * dt;
      e.fireCd -= dt;
      if (e.fireCd <= 0 && e.x > 340 && e.x < 1220 && !world.gameOver) {
        fireEnemyOrb(world, e);
        e.fireCd = randRange(world.rng, 2.4, 3.2);
      }
    } else if (e.kind === 'asteroid') {
      e.x -= e.speed * 0.85 * dt;
      e.y += Math.sin(t * 1.4 + e.phase) * 22 * dt;
      e.rot += e.rotSpeed * dt;
    }
    e.y = clamp(e.y, FIELD.top + e.radius, FIELD.bottom - e.radius);
    if (e.x < -70) e.alive = false;
  }
  world.enemies = world.enemies.filter((e) => e.alive);
}

function stepPickups(world, dt) {
  const p = world.player;
  for (const s of world.scraps) {
    if (!s.alive) continue;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d = Math.hypot(dx, dy);
    const magnet = p.magnetT > 0 || d < SCRAP.magnetRadius;
    if (magnet && !world.gameOver && d > 1) {
      const pull = p.magnetT > 0 ? SCRAP.magnetSpeed * 1.6 : SCRAP.magnetSpeed;
      s.vx += (dx / d) * pull * dt * 3;
      s.vy += (dy / d) * pull * dt * 3;
      const sp = Math.hypot(s.vx, s.vy);
      const cap = p.magnetT > 0 ? 620 : 460;
      if (sp > cap) {
        s.vx = (s.vx / sp) * cap;
        s.vy = (s.vy / sp) * cap;
      }
    } else {
      s.vx += (s.vx < -30 ? 0 : -30 - s.vx) * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt + Math.sin(world.time * 3 + s.phase) * 12 * dt;
    if (s.x < -30) s.alive = false;
    if (!world.gameOver && d < SCRAP.collectRadius) {
      s.alive = false;
      world.scrap += 1;
      world.scrapCollected += 1;
      addScore(world, SCRAP.score, s.x, s.y);
      world.particles.push({
        x: s.x, y: s.y, vx: 0, vy: -40, life: 0.3, maxLife: 0.3, size: 5, color: '#ffb703', shape: 'dot',
      });
      sfx(world, 'coin');
    }
  }
  world.scraps = world.scraps.filter((s) => s.alive);
  for (const u of world.powerups) {
    if (!u.alive) continue;
    u.x += u.vx * dt;
    u.y += Math.sin(world.time * 2.4 + u.phase) * 26 * dt;
    if (u.x < -30) u.alive = false;
    if (!world.gameOver && Math.hypot(p.x - u.x, p.y - u.y) < 34) {
      u.alive = false;
      const spec = POWERUPS[u.kind];
      if (u.kind === 'shield') {
        p.shield = true;
        floater(world, p.x, p.y - 32, 'SHIELD UP', spec.color, 16);
      } else if (u.kind === 'rapid') {
        p.rapidT = spec.duration;
        floater(world, p.x, p.y - 32, 'RAPID FIRE', spec.color, 16);
      } else {
        p.magnetT = spec.duration;
        floater(world, p.x, p.y - 32, 'SCRAP MAGNET', spec.color, 16);
      }
      ring(world, p.x, p.y, spec.color);
      sfx(world, 'powerup');
    }
  }
  world.powerups = world.powerups.filter((u) => u.alive);
}

function collide(world) {
  const p = world.player;
  // Player bullets vs enemies and vs enemy bullets.
  for (const b of world.bullets) {
    if (!b.alive) continue;
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
        b.alive = false;
        e.hp -= BULLET.playerDamage;
        world.shotsHit += 1;
        burst(world, b.x, b.y, '#ffe66d', 3, 120);
        if (e.hp <= 0) killEnemy(world, e);
        break;
      }
    }
    if (!b.alive) continue;
    for (const o of world.enemyBullets) {
      if (!o.alive) continue;
      if (Math.hypot(b.x - o.x, b.y - o.y) < b.radius + o.radius) {
        b.alive = false;
        o.alive = false;
        burst(world, b.x, b.y, '#e0aaff', 4, 140);
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((b) => b.alive);
  world.enemyBullets = world.enemyBullets.filter((o) => o.alive);
  if (world.gameOver) return;
  // Enemies and enemy bullets vs the player.
  for (const e of world.enemies) {
    if (!e.alive) continue;
    if (Math.hypot(p.x - e.x, p.y - e.y) < PLAYER.radius + e.radius - 4) {
      e.hp -= 2;
      if (e.hp <= 0) killEnemy(world, e);
      else burst(world, e.x, e.y, e.color, 8, 180);
      damagePlayer(world, e.x, e.y);
      if (world.gameOver) return;
    }
  }
  for (const o of world.enemyBullets) {
    if (!o.alive) continue;
    if (Math.hypot(p.x - o.x, p.y - o.y) < PLAYER.radius + o.radius - 2) {
      o.alive = false;
      damagePlayer(world, o.x, o.y);
      if (world.gameOver) return;
    }
  }
  world.enemyBullets = world.enemyBullets.filter((o) => o.alive);
}

/** One step of the rules. `input` is { keys:Set, pressed:Set, mouseX, mouseY,
 *  mouseDown, mouseClicked, mouseActive } — the same shape input.js builds. */
export function stepWorld(world, dt, input) {
  if (world.gameOver) {
    // Let the wreck's debris settle and the hit flash fade; the world is
    // otherwise frozen.
    world.flash = Math.max(0, world.flash - dt * 1.6);
    world.shake = Math.max(0, world.shake - dt * 34);
    updateFx(world, dt);
    return;
  }
  world.time += dt;
  const p = world.player;
  p.invuln = Math.max(0, p.invuln - dt);
  p.rapidT = Math.max(0, p.rapidT - dt);
  p.magnetT = Math.max(0, p.magnetT - dt);
  world.comboT = Math.max(0, world.comboT - dt);
  if (world.comboT === 0) world.combo = 1;
  world.shake = Math.max(0, world.shake - dt * 34);
  world.flash = Math.max(0, world.flash - dt * 1.6);

  // Wave state machine.
  if (world.waveState === 'banner') {
    world.waveT -= dt;
    if (world.waveT <= 0) {
      world.waveState = 'fight';
      sfx(world, 'wave');
    }
  } else if (world.waveState === 'fight') {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0 && world.spawnQueue.length > 0) {
      const kind = world.spawnQueue.shift();
      spawnEnemy(world, kind, CANVAS.width + 40, randRange(world.rng, FIELD.top + 36, FIELD.bottom - 36));
      world.spawnTimer = spawnInterval(world) * randRange(world.rng, 0.75, 1.25);
    }
    if (world.spawnQueue.length === 0 && world.enemies.length === 0) {
      world.waveState = 'clear';
      world.waveT = WAVE.clearSeconds;
      const bonus = WAVE.clearBonusPerWave * world.wave;
      world.score += bonus;
      world.wavesCleared += 1;
      floater(world, CANVAS.width / 2, 300, `WAVE BONUS +${bonus}`, '#ffd166', 24);
      sfx(world, 'clear');
    }
  } else if (world.waveState === 'clear') {
    world.waveT -= dt;
    if (world.waveT <= 0) startWave(world, world.wave + 1);
  }

  stepPlayer(world, dt, input);
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x > CANVAS.width + 20) b.alive = false;
  }
  stepEnemies(world, dt);
  for (const o of world.enemyBullets) {
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.x < -20 || o.x > CANVAS.width + 20 || o.y < FIELD.top - 20 || o.y > CANVAS.height + 20) o.alive = false;
  }
  stepPickups(world, dt);
  collide(world);
  updateFx(world, dt);
}

function updateFx(world, dt) {
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 1 - 2.4 * dt;
    pt.vy *= 1 - 2.4 * dt;
    if (pt.shape === 'ring') pt.size += 260 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

// SCRAPSTAR: the renderer. One job: turn a world into a frame — the deep-space
// backdrop, the ships and scrap, the HUD, and the title / pause / game-over
// screens. Everything it draws comes from the world, so a staged world renders
// exactly what a played world would.
import { CANVAS, COLORS, COMBO, ENEMIES, FIELD, HUD_HEIGHT, PLAYER, POWERUPS, WAVE } from './config.js';
import { clamp } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'Verdana, Arial, sans-serif';

function hexPath(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = rot + (i * Math.PI) / 3;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.55);
  ctx.bezierCurveTo(x - s, y - s * 0.25, x - s * 0.45, y - s, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.25, x, y + s * 0.55);
  ctx.closePath();
}

function drawBackground(ctx, world, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  for (const n of world.backdrop.nebulae) {
    const nx = (((n.x - time * 4) % (CANVAS.width + 400)) + CANVAS.width + 400) % (CANVAS.width + 400) - 200;
    const g = ctx.createRadialGradient(nx, n.y, 0, nx, n.y, n.r);
    g.addColorStop(0, n.tint);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(nx - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of world.backdrop.stars) {
    const speed = 8 + s.layer * 16;
    const sx = (((s.x - time * speed) % CANVAS.width) + CANVAS.width) % CANVAS.width;
    const alpha = 0.45 + 0.4 * Math.sin(time * 2 + s.tw);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.layer === 2 ? '#cfe4ff' : '#8fa8d8';
    ctx.fillRect(sx, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawScrap(ctx, world, time) {
  for (const s of world.scraps) {
    const rot = time * 2 + s.phase;
    ctx.save();
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = 12;
    hexPath(ctx, s.x, s.y, 10, rot);
    ctx.fillStyle = '#ffb703';
    ctx.fill();
    hexPath(ctx, s.x, s.y, 5, -rot);
    ctx.fillStyle = '#ffe66d';
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerups(ctx, world, time) {
  for (const u of world.powerups) {
    const spec = POWERUPS[u.kind];
    const bob = Math.sin(time * 3 + u.phase) * 4;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(8, 12, 34, 0.9)';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = spec.color;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.kind === 'shield' ? 'S' : u.kind === 'rapid' ? 'R' : 'M', u.x, u.y + bob + 0.5);
    ctx.restore();
  }
}

function drawAsteroid(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const r = e.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + e.seed * 12));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#8a6d4b';
  ctx.fill();
  ctx.strokeStyle = '#5e4630';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.arc(-e.radius * 0.3, -e.radius * 0.2, e.radius * 0.28, 0, Math.PI * 2);
  ctx.arc(e.radius * 0.35, e.radius * 0.3, e.radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, world, e, time) {
  if (e.kind === 'asteroid') {
    drawAsteroid(ctx, e, time);
  } else if (e.kind === 'drifter') {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.moveTo(-e.radius, 0);
    ctx.lineTo(e.radius * 0.7, -e.radius * 0.75);
    ctx.lineTo(e.radius * 0.4, 0);
    ctx.lineTo(e.radius * 0.7, e.radius * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd6d6';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.35, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'weaver') {
    ctx.save();
    ctx.translate(e.x, e.y);
    const flap = Math.sin(time * 9 + e.phase) * 0.5;
    ctx.fillStyle = e.color;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.5 + flap * 0.4));
      ctx.beginPath();
      ctx.ellipse(side * e.radius * 0.9, 0, e.radius * 0.85, e.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#3b1d5e';
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * 0.62, e.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.3, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // bruiser: a heavy hex plate with a glowing core.
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(time * 0.8 + e.phase) * 0.08);
    hexPath(ctx, 0, 0, e.radius, Math.PI / 6);
    ctx.fillStyle = '#7a3c00';
    ctx.fill();
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = e.color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6';
    ctx.fill();
    ctx.restore();
  }
  // A small health bar over anything tougher than one hit.
  const maxHp = ENEMIES[e.kind].hp;
  if (maxHp > 1 && e.hp < maxHp) {
    const w = 34;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 5);
    ctx.fillStyle = '#ff5d5d';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w * clamp(e.hp / maxHp, 0, 1), 5);
  }
}

function drawPlayer(ctx, world, time) {
  const p = world.player;
  if (world.gameOver) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0) ctx.globalAlpha = 0.45 + 0.3 * Math.sin(time * 22);
  // Engine flame, flickering with time and thrust.
  const flame = (10 + Math.sin(time * 31) * 4 + Math.sin(time * 57) * 3) * (0.6 + p.thrust * 0.6);
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(-18, -5);
  ctx.lineTo(-18 - flame, 0);
  ctx.lineTo(-18, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.moveTo(-18, -2.5);
  ctx.lineTo(-18 - flame * 0.55, 0);
  ctx.lineTo(-18, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(p.tilt);
  // The skiff: a sleek dart hull with a salvage claw at the nose.
  ctx.save();
  ctx.shadowColor = '#2ec4b6';
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.shipTeal;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-20, -6);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-20, 6);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#0e7c74';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-20, -6);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-20, 6);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = COLORS.shipAmber;
  ctx.fillRect(-8, -2, 22, 4);
  ctx.fillStyle = '#d8f6f2';
  ctx.beginPath();
  ctx.ellipse(8, 0, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Salvage claw.
  ctx.strokeStyle = COLORS.shipAmber;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(28, -3);
  ctx.lineTo(36, -8);
  ctx.moveTo(28, 3);
  ctx.lineTo(36, 8);
  ctx.stroke();
  ctx.restore();
  // Shield ring.
  if (p.shield) {
    ctx.save();
    ctx.globalAlpha = 0.75 + 0.2 * Math.sin(time * 5);
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Active power-up timers as small pips under the ship.
  let pipY = p.y + 30;
  ctx.save();
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  if (p.rapidT > 0) {
    ctx.fillStyle = '#ffe66d';
    ctx.fillText(`RAPID ${Math.ceil(p.rapidT)}`, p.x, pipY);
    pipY += 14;
  }
  if (p.magnetT > 0) {
    ctx.fillStyle = '#80ed99';
    ctx.fillText(`MAGNET ${Math.ceil(p.magnetT)}`, p.x, pipY);
  }
  ctx.restore();
}

function drawBullets(ctx, world) {
  for (const b of world.bullets) {
    ctx.save();
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 8;
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.roundRect(b.x - 10, b.y - 2.5, 20, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    ctx.roundRect(b.x - 4, b.y - 1.5, 10, 3, 1.5);
    ctx.fill();
    ctx.restore();
  }
  for (const o of world.enemyBullets) {
    ctx.save();
    ctx.shadowColor = '#c77dff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.enemyBullet;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFx(ctx, world) {
  for (const pt of world.particles) {
    const a = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'shard') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.life * 9);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const f of world.floaters) {
    const a = clamp(f.life / f.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.font = `bold ${f.size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, CANVAS.width, HUD_HEIGHT);
  ctx.fillStyle = COLORS.hudLine;
  ctx.fillRect(0, HUD_HEIGHT, CANVAS.width, 2);
  // Lives: hearts, top-left.
  for (let i = 0; i < PLAYER.lives; i += 1) {
    ctx.save();
    ctx.translate(34 + i * 36, 33);
    heartPath(ctx, 0, 0, 11);
    ctx.fillStyle = i < world.lives ? COLORS.heart : COLORS.heartEmpty;
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('HULL', 24, 58);
  // Score: big, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('S C O R E', CANVAS.width / 2, 20);
  ctx.fillStyle = COLORS.scoreGold;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), CANVAS.width / 2, 50);
  // Wave: top-centre-right.
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('W A V E', 900, 20);
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(world.wave), 900, 50);
  // Scrap: top-right, hex icon + count.
  ctx.save();
  ctx.translate(1150, 32);
  hexPath(ctx, 0, 0, 11, 0.4);
  ctx.fillStyle = COLORS.scrapAmber;
  ctx.fill();
  hexPath(ctx, 0, 0, 5, -0.4);
  ctx.fillStyle = '#ffe66d';
  ctx.fill();
  ctx.restore();
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('S C R A P', 1256, 20);
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(world.scrap), 1256, 50);
  // Combo bar along the bottom of the HUD, only while a combo is live.
  if (world.combo > 1 && world.comboT > 0) {
    const w = 220 * clamp(world.comboT / COMBO.windowSeconds, 0, 1);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ctx.fillRect(CANVAS.width / 2 - 110, HUD_HEIGHT - 5, 220, 4);
    ctx.fillStyle = COLORS.scoreGold;
    ctx.fillRect(CANVAS.width / 2 - 110, HUD_HEIGHT - 5, w, 4);
    ctx.fillStyle = COLORS.scoreGold;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`COMBO x${world.combo}`, CANVAS.width / 2 + 122, 60);
  }
}

function drawBanner(ctx, world) {
  if (world.waveState === 'banner') {
    const a = clamp(world.waveT / WAVE.bannerSeconds, 0, 1);
    const pop = 1 + 0.12 * Math.sin(clamp(1 - a, 0, 1) * Math.PI);
    ctx.save();
    ctx.globalAlpha = clamp(a * 2, 0, 1);
    ctx.translate(CANVAS.width / 2, 300);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(`WAVE ${world.wave}`, 0, 0);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Clear the field — salvage the scrap', 0, 40);
    ctx.restore();
  } else if (world.waveState === 'clear') {
    const a = clamp(world.waveT / WAVE.clearSeconds, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp(a * 2, 0, 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.scoreGold;
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText(`WAVE ${world.wave} CLEARED`, CANVAS.width / 2, 290);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`Bonus +${WAVE.clearBonusPerWave * world.wave} — next wave incoming`, CANVAS.width / 2, 330);
    ctx.restore();
  }
}

function drawTitle(ctx, world, time, best) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.62)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(0, 170, 0, 260);
  grad.addColorStop(0, '#7bf1e6');
  grad.addColorStop(1, '#ffb703');
  ctx.fillStyle = grad;
  ctx.font = `bold 92px ${FONT}`;
  ctx.fillText('SCRAPSTAR', CANVAS.width / 2, 248);
  ctx.fillStyle = COLORS.text;
  ctx.font = `22px ${FONT}`;
  ctx.fillText('A salvage run through the debris field', CANVAS.width / 2, 292);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('Blast rogue drones and tumbling asteroids. Catch the scrap they drop.', CANVAS.width / 2, 326);
  ctx.fillText('Three hulls. Every wave hits harder. How far can one skiff fly?', CANVAS.width / 2, 352);
  // Controls card.
  ctx.fillStyle = 'rgba(8, 12, 34, 0.78)';
  ctx.strokeStyle = COLORS.hudLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(CANVAS.width / 2 - 300, 392, 600, 108, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('WASD / ARROWS or MOUSE — steer the skiff', CANVAS.width / 2, 428);
  ctx.fillText('SPACE or CLICK — fire the salvage cannons', CANVAS.width / 2, 456);
  ctx.fillText('P — pause      M — mute', CANVAS.width / 2, 484);
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.scoreGold;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO FLY', CANVAS.width / 2, 566);
  ctx.restore();
  if (best > 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`BEST ${best.toLocaleString('en-US')}`, CANVAS.width / 2, 606);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.66)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('PAUSED', CANVAS.width / 2, 340);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to keep flying', CANVAS.width / 2, 384);
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(10, 4, 10, 0.72)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText('GAME OVER', CANVAS.width / 2, 228);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(world.overReason, CANVAS.width / 2, 268);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('F I N A L   S C O R E', CANVAS.width / 2, 330);
  ctx.fillStyle = COLORS.scoreGold;
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), CANVAS.width / 2, 420);
  ctx.fillStyle = COLORS.text;
  ctx.font = `20px ${FONT}`;
  const stats = `WAVE ${world.wave}  ·  SCRAP ${world.scrap}  ·  DRONES DOWN ${world.kills}  ·  BEST COMBO x${world.bestCombo}`;
  ctx.fillText(stats, CANVAS.width / 2, 470);
  if (best > 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = `17px ${FONT}`;
    ctx.fillText(`BEST ${best.toLocaleString('en-US')}`, CANVAS.width / 2, 506);
  }
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4 + 1);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.scoreGold;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', CANVAS.width / 2, 566);
  ctx.restore();
}

/** Draw one frame. `screen` is one of the SCREEN_* constants; `time` drives
 *  animation (in shot mode the world's own time is passed). */
export function render(ctx, world, screen, time, best = 0) {
  ctx.save();
  if (world.shake > 0.2) {
    const ox = Math.sin(time * 127.1) * world.shake * 0.5;
    const oy = Math.cos(time * 149.7) * world.shake * 0.5;
    ctx.translate(ox, oy);
  }
  drawBackground(ctx, world, time);
  drawScrap(ctx, world, time);
  drawPowerups(ctx, world, time);
  for (const e of world.enemies) drawEnemy(ctx, world, e, time);
  drawPlayer(ctx, world, time);
  drawBullets(ctx, world);
  drawFx(ctx, world);
  ctx.restore();
  // Hit flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${clamp(world.flash, 0, 0.4)})`;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }
  drawHud(ctx, world);
  if (screen === SCREEN_PLAY) drawBanner(ctx, world);
  else if (screen === SCREEN_TITLE) drawTitle(ctx, world, time, best);
  else if (screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (screen === SCREEN_OVER) drawOver(ctx, world, best);
}

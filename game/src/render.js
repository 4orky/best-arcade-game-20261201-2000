// Everything the player sees: the field, the skiff, the rogues, the HUD
// and the title, pause and game-over cards. Canvas 2D only, no images and
// no fonts from the network; the system sans is the only typeface.
import { PALETTE, VIEW } from './config.js';

function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function hexPath(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = rot + (Math.PI / 3) * i - Math.PI / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 1.25, y - s * 0.1, x - s * 0.65, y - s, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.65, y - s, x + s * 1.25, y - s * 0.1, x, y + s * 0.85);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pad6(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

function paintSky(ctx, run, nowMs) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const nebula of run.backdrop.nebulae) {
    const glow = ctx.createRadialGradient(
      nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius,
    );
    glow.addColorStop(0, nebula.tint);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }
  for (const star of run.backdrop.stars) {
    const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(nowMs / 700 + star.tw));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintBar(ctx) {
  ctx.fillStyle = PALETTE.bar;
  ctx.fillRect(0, 0, VIEW.width, VIEW.barHeight);
  ctx.fillStyle = PALETTE.barEdge;
  ctx.fillRect(0, VIEW.barHeight - 1, VIEW.width, 1);
}

function paintHud(ctx, run) {
  for (let i = 0; i < 3; i += 1) {
    const x = 28 + i * 34;
    heartPath(ctx, x, 30, 9);
    ctx.fillStyle = i < run.hull ? PALETTE.heart : PALETTE.heartEmpty;
    ctx.fill();
  }
  ctx.letterSpacing = '2px';
  text(ctx, 'HULL', 28, 54, '600 11px Arial, sans-serif', PALETTE.label, 'left');
  ctx.letterSpacing = '3px';
  text(ctx, 'SCORE', VIEW.width / 2, 17, '600 12px Arial, sans-serif', PALETTE.label);
  ctx.letterSpacing = '0px';
  text(ctx, pad6(run.score), VIEW.width / 2, 43, '800 30px Arial, sans-serif', PALETTE.scoreGold);
  const progress = run.waveTotal > 0 ? Math.min(1, run.waveKills / run.waveTotal) : 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.fillRect(505, 58, 270, 5);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(505, 58, 270 * progress, 5);
  text(ctx, `COMBO x${run.combo}`, 790, 60, '700 13px Arial, sans-serif', PALETTE.gold, 'left');
  ctx.letterSpacing = '3px';
  text(ctx, 'WAVE', 875, 17, '600 12px Arial, sans-serif', PALETTE.label);
  ctx.letterSpacing = '0px';
  text(ctx, String(run.wave), 875, 43, '800 30px Arial, sans-serif', PALETTE.white);
  ctx.letterSpacing = '3px';
  text(ctx, 'SCRAP', 1255, 17, '600 12px Arial, sans-serif', PALETTE.label, 'right');
  ctx.letterSpacing = '0px';
  hexPath(ctx, 1170, 36, 11);
  ctx.fillStyle = PALETTE.scrap;
  ctx.fill();
  hexPath(ctx, 1170, 36, 5);
  ctx.fillStyle = PALETTE.scrapCore;
  ctx.fill();
  text(ctx, String(run.scrap), 1255, 43, '800 30px Arial, sans-serif', PALETTE.white, 'right');
}

function paintSkiff(ctx, run, nowMs) {
  const player = run.player;
  if (player.invuln > 0 && Math.floor(nowMs / 110) % 2 === 0) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (player.thrust) {
    const flick = 14 + Math.sin(nowMs / 40) * 4;
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = PALETTE.hull;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.hull;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-14, -15);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, 15);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#d8fff4';
  ctx.beginPath();
  ctx.ellipse(6, 0, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hullDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-14, -15);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-14, 15);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  if (player.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(55, 224, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function paintFoe(ctx, foe, nowMs) {
  ctx.save();
  ctx.translate(foe.x, foe.y);
  if (foe.kind === 'drifter') {
    ctx.fillStyle = PALETTE.drifter;
    ctx.shadowColor = PALETTE.drifter;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(11, -9);
    ctx.lineTo(6, 0);
    ctx.lineTo(11, 9);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd2d2';
    ctx.beginPath();
    ctx.arc(-2, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (foe.kind === 'weaver') {
    const flap = Math.sin(nowMs / 90 + foe.wobble) * 0.35;
    ctx.fillStyle = PALETTE.weaver;
    ctx.shadowColor = PALETTE.weaver;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(-8, -8 - flap * 10, 13, 6, -0.6 - flap, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-8, 8 + flap * 10, 13, 6, 0.6 + flap, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#efe6ff';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (foe.kind === 'rock') {
    ctx.rotate(foe.spin);
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (Math.PI * 2 * i) / 7;
      const r = foe.radius * (0.78 + 0.22 * Math.sin(foe.wobble + i * 2.1));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.arc(-6, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, 6, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.shadowColor = PALETTE.bruteCore;
    ctx.shadowBlur = 14;
    hexPath(ctx, 0, 0, foe.radius);
    ctx.fillStyle = PALETTE.bruteFill;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.bruteEdge;
    ctx.stroke();
    hexPath(ctx, 0, 0, foe.radius * 0.55);
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.bruteEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.bruteCore;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (foe.maxHp > 1 && foe.hp < foe.maxHp) {
    const w = 30;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(foe.x - w / 2, foe.y - foe.radius - 12, w, 4);
    ctx.fillStyle = '#ff5d5d';
    ctx.fillRect(foe.x - w / 2, foe.y - foe.radius - 12, (w * foe.hp) / foe.maxHp, 4);
  }
}

function paintShot(ctx, shot) {
  const angle = Math.atan2(shot.vy, shot.vx);
  ctx.save();
  ctx.translate(shot.x, shot.y);
  ctx.rotate(angle);
  ctx.shadowColor = PALETTE.bolt;
  ctx.shadowBlur = 8;
  ctx.fillStyle = PALETTE.bolt;
  ctx.fillRect(-9, -6, 18, 3.5);
  ctx.fillRect(-9, 2.5, 18, 3.5);
  ctx.restore();
}

function paintSalvage(ctx, hex, nowMs) {
  const bob = Math.sin(nowMs / 300 + hex.x * 0.05) * 1.5;
  ctx.save();
  ctx.shadowColor = PALETTE.scrap;
  ctx.shadowBlur = 10;
  hexPath(ctx, hex.x, hex.y + bob, 10);
  ctx.fillStyle = PALETTE.scrap;
  ctx.fill();
  ctx.shadowBlur = 0;
  hexPath(ctx, hex.x, hex.y + bob, 5);
  ctx.fillStyle = PALETTE.scrapCore;
  ctx.fill();
  ctx.restore();
}

function paintPickup(ctx, item, nowMs) {
  const bob = Math.sin(nowMs / 300 + item.x * 0.05) * 2;
  const y = item.y + bob;
  ctx.save();
  ctx.translate(item.x, y);
  if (item.kind === 'shield') {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(55, 224, 255, 0.18)';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 2;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.rotate(-Math.PI / 4);
    text(ctx, 'S', 0, 0, '800 13px Arial, sans-serif', PALETTE.shield);
  } else if (item.kind === 'rapid') {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(255, 159, 46, 0.18)';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeStyle = PALETTE.rapid;
    ctx.lineWidth = 2;
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.rotate(-Math.PI / 4);
    text(ctx, 'R', 0, 0, '800 13px Arial, sans-serif', PALETTE.rapid);
  } else {
    ctx.strokeStyle = PALETTE.magnet;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'M', 0, 0, '800 12px Arial, sans-serif', PALETTE.magnet);
  }
  ctx.restore();
}

function paintRings(ctx, run) {
  for (const ring of run.rings) {
    const alpha = Math.max(0, ring.life / ring.maxLife) * 0.45;
    ctx.strokeStyle = `rgba(255, 200, 150, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, Math.max(1, ring.radius), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintSparks(ctx, run) {
  for (const spark of run.sparks) {
    ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintFloaters(ctx, run) {
  for (const floater of run.floaters) {
    const alpha = Math.max(0, floater.life / floater.maxLife);
    ctx.globalAlpha = alpha;
    const isBonus = floater.text.startsWith('WAVE');
    text(
      ctx,
      floater.text,
      floater.x,
      floater.y,
      isBonus ? '800 22px Arial, sans-serif' : '700 15px Arial, sans-serif',
      isBonus ? PALETTE.gold : PALETTE.scoreGold,
    );
  }
  ctx.globalAlpha = 1;
}

function paintBanner(ctx, run) {
  if (run.phase === 'banner') {
    text(ctx, `WAVE ${run.wave}`, VIEW.width / 2, 330, '900 64px Arial, sans-serif', PALETTE.white);
    ctx.letterSpacing = '4px';
    text(ctx, 'CLEAR THE FIELD', VIEW.width / 2, 385, '600 16px Arial, sans-serif', PALETTE.faintWhite);
    ctx.letterSpacing = '0px';
  } else if (run.phase === 'clear') {
    text(ctx, 'WAVE CLEAR', VIEW.width / 2, 330, '900 56px Arial, sans-serif', PALETTE.gold);
  }
}

function paintTitle(ctx, run) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const grad = ctx.createLinearGradient(0, 165, 0, 260);
  grad.addColorStop(0, PALETTE.titleTop);
  grad.addColorStop(1, PALETTE.titleBottom);
  ctx.font = '900 92px Arial, sans-serif';
  ctx.fillStyle = grad;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCRAPSTAR', VIEW.width / 2, 212);
  text(ctx, 'A salvage run through the debris field', VIEW.width / 2, 308, '400 22px Arial, sans-serif', PALETTE.white);
  text(ctx, 'Blast rogue drones and tumbling asteroids. Catch the scrap they drop.', VIEW.width / 2, 345, '400 17px Arial, sans-serif', PALETTE.faintWhite);
  text(ctx, 'Three hulls. Every wave hits harder. How far can one skiff fly?', VIEW.width / 2, 370, '400 17px Arial, sans-serif', PALETTE.faintWhite);
  roundRect(ctx, 355, 395, 570, 110, 12);
  ctx.fillStyle = 'rgba(10, 14, 40, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 160, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'WASD / ARROWS or MOUSE — steer the skiff', VIEW.width / 2, 425, '700 16px Arial, sans-serif', PALETTE.white);
  text(ctx, 'SPACE or CLICK — fire the salvage cannons', VIEW.width / 2, 453, '700 16px Arial, sans-serif', PALETTE.white);
  text(ctx, 'P — pause      M — mute', VIEW.width / 2, 481, '700 16px Arial, sans-serif', PALETTE.white);
  ctx.letterSpacing = '2px';
  text(ctx, 'CLICK OR PRESS ENTER TO FLY', VIEW.width / 2, 575, '800 26px Arial, sans-serif', PALETTE.gold);
  ctx.letterSpacing = '0px';
}

function paintOver(ctx, run) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'GAME OVER', VIEW.width / 2, 225, '900 76px Arial, sans-serif', PALETTE.overRed);
  text(ctx, 'The debris field claims another skiff.', VIEW.width / 2, 300, '400 20px Arial, sans-serif', PALETTE.faintWhite);
  ctx.letterSpacing = '4px';
  text(ctx, 'FINAL SCORE', VIEW.width / 2, 360, '600 18px Arial, sans-serif', PALETTE.label);
  ctx.letterSpacing = '0px';
  text(ctx, pad6(run.score), VIEW.width / 2, 445, '900 84px Arial, sans-serif', PALETTE.scoreGold);
  text(
    ctx,
    `WAVE ${run.wave} · SCRAP ${run.scrap} · DRONES DOWN ${run.kills} · BEST COMBO x${run.bestCombo}`,
    VIEW.width / 2,
    505,
    '400 19px Arial, sans-serif',
    PALETTE.white,
  );
  ctx.letterSpacing = '2px';
  text(ctx, 'PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 590, '800 24px Arial, sans-serif', PALETTE.gold);
  ctx.letterSpacing = '0px';
}

function paintPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, 300, '900 64px Arial, sans-serif', PALETTE.white);
  ctx.letterSpacing = '2px';
  text(ctx, 'P — RESUME · M — MUTE', VIEW.width / 2, 360, '600 18px Arial, sans-serif', PALETTE.faintWhite);
  ctx.letterSpacing = '0px';
}

export function drawRun(ctx, run, screen, nowMs) {
  paintSky(ctx, run, nowMs);
  paintBar(ctx);
  paintRings(ctx, run);
  for (const hex of run.salvage) paintSalvage(ctx, hex, nowMs);
  for (const item of run.pickups) paintPickup(ctx, item, nowMs);
  for (const foe of run.foes) paintFoe(ctx, foe, nowMs);
  for (const shot of run.shots) paintShot(ctx, shot);
  if (!run.over) paintSkiff(ctx, run, nowMs);
  paintSparks(ctx, run);
  paintFloaters(ctx, run);
  paintHud(ctx, run);
  if (screen === 'play') paintBanner(ctx, run);
  if (screen === 'title') paintTitle(ctx, run);
  if (screen === 'over') paintOver(ctx, run);
  if (screen === 'paused') paintPaused(ctx);
}

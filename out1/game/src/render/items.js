// Things to pick up, drawn small on the field and large in the HUD slots: loose corn kernels, golden cobs, the
// rusty key, recipe cards, oven dials, the five power-ups, plus a thrown corn decoy and a gravy slick on the floor.

import { INK, PAL, ellipse, inked, roundRect, text } from './art.js';

export function drawKernel(ctx, x, y) {
  ellipse(ctx, x, y, 3.6, 4.4);
  inked(ctx, '#ffd24a', 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ellipse(ctx, x - 1, y - 1.5, 1.1, 1.4);
  ctx.fill();
}

export function drawCob(ctx, x, y, s = 1, golden = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.5);
  ctx.beginPath();
  ctx.moveTo(-3, 8);
  ctx.quadraticCurveTo(-16, 2, -12, -12);
  ctx.quadraticCurveTo(-5, -2, -2, 6);
  inked(ctx, '#8fae4a', 2);
  ctx.beginPath();
  ctx.moveTo(3, 8);
  ctx.quadraticCurveTo(16, 2, 12, -12);
  ctx.quadraticCurveTo(5, -2, 2, 6);
  inked(ctx, '#7c9c3c', 2);
  ellipse(ctx, 0, -3, 6.5, 12);
  inked(ctx, golden ? PAL.gold : '#f3cf52', 2.4);
  ctx.fillStyle = 'rgba(190, 120, 20, 0.55)';
  for (let r = -9; r <= 6; r += 4) for (let c = -3; c <= 3; c += 3) ctx.fillRect(c - 0.8, r - 0.8, 1.6, 1.6);
  ctx.restore();
}

export function drawKey(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.6);
  ellipse(ctx, -7, 0, 6.5, 6.5);
  inked(ctx, '#c98b3a', 2.4);
  ellipse(ctx, -7, 0, 2.6, 2.6);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, -1, -2.2, 17, 4.4, 2);
  inked(ctx, '#c98b3a', 2);
  ctx.fillStyle = '#c98b3a';
  ctx.fillRect(10, 1, 3, 5);
  ctx.fillRect(14, 1, 2.5, 4);
  ctx.restore();
}

export function drawRecipe(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.12);
  roundRect(ctx, -10, -12, 20, 24, 2);
  inked(ctx, '#fffaf0', 2.2);
  ctx.fillStyle = PAL.cranberry;
  ctx.fillRect(-7, -8, 14, 3);
  ctx.fillStyle = '#9a8b70';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(-7, -2 + i * 3.5, 12 - (i % 2) * 4, 1.4);
  ctx.restore();
}

export function drawDial(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, 0, 10, 10);
  inked(ctx, '#2f2f36', 2.4);
  ellipse(ctx, 0, 0, 6, 6);
  inked(ctx, PAL.mustard, 1.8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -8);
  ctx.stroke();
  ctx.restore();
}

/** An objective item by kind, bobbing, with a soft golden halo so it reads as the thing to get. */
export function drawGoal(ctx, goal, t) {
  const bob = Math.sin(t * 3 + goal.x * 0.05) * 3;
  ctx.fillStyle = 'rgba(255, 215, 80, 0.32)';
  ellipse(ctx, goal.x, goal.y + 2, 17, 7);
  ctx.fill();
  const y = goal.y - 8 + bob;
  if (goal.kind === 'cob') drawCob(ctx, goal.x, y, 1);
  else if (goal.kind === 'key') drawKey(ctx, goal.x, y, 1.1);
  else if (goal.kind === 'recipe') drawRecipe(ctx, goal.x, y, 1);
  else drawDial(ctx, goal.x, y, 1.1);
}

/** A power-up icon: decoy (corn sack), boost (feather), gravy (gravy boat), cloak (scarecrow hat), pie. */
export function drawPowerupIcon(ctx, kind, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (kind === 'decoy') {
    ctx.beginPath();
    ctx.moveTo(-9, 9);
    ctx.quadraticCurveTo(-12, -6, -4, -9);
    ctx.lineTo(4, -9);
    ctx.quadraticCurveTo(12, -6, 9, 9);
    ctx.closePath();
    inked(ctx, '#c9a66b', 2.2);
    for (const [kx, ky] of [[-3, -10], [2, -12], [5, -9], [-1, -13]]) {
      ellipse(ctx, kx, ky, 2.4, 2.8);
      inked(ctx, PAL.gold, 1.2);
    }
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(6, -6);
    ctx.stroke();
  } else if (kind === 'boost') {
    ctx.rotate(-0.6);
    ellipse(ctx, 0, 0, 5, 13);
    inked(ctx, '#e8f4ff', 2.2);
    ctx.strokeStyle = '#7fb6e0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 13);
    for (let i = -8; i < 10; i += 4) {
      ctx.moveTo(0, i);
      ctx.lineTo(4, i - 3);
      ctx.moveTo(0, i);
      ctx.lineTo(-4, i - 3);
    }
    ctx.stroke();
  } else if (kind === 'gravy') {
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.quadraticCurveTo(-10, 9, 0, 9);
    ctx.quadraticCurveTo(10, 9, 12, -4);
    ctx.lineTo(16, -6);
    ctx.lineTo(10, -2);
    ctx.lineTo(-11, -2);
    inked(ctx, '#f4efe4', 2.2);
    ellipse(ctx, 0, -2, 10, 3);
    inked(ctx, '#9a5a2a', 1.6);
  } else if (kind === 'cloak') {
    ellipse(ctx, 0, 5, 14, 4.5);
    inked(ctx, '#d8b25a', 2.2);
    roundRect(ctx, -7, -8, 14, 13, 4);
    inked(ctx, '#c99a3e', 2.2);
    ctx.fillStyle = '#8b3a1a';
    ctx.fillRect(-7, 0, 14, 3);
    ctx.strokeStyle = '#a77a2a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-15, 10);
    ctx.moveTo(12, 7);
    ctx.lineTo(15, 10);
    ctx.stroke();
  } else if (kind === 'pie') {
    ellipse(ctx, 0, 2, 13, 7);
    inked(ctx, '#c97a2e', 2.2);
    ellipse(ctx, 0, 0, 11, 5);
    inked(ctx, '#e8892b', 1.6);
    ctx.strokeStyle = '#f3c58a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(-2, 1);
    ctx.moveTo(2, -2);
    ctx.lineTo(6, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPowerup(ctx, p, t) {
  const bob = Math.sin(t * 3.4 + p.y * 0.03) * 3;
  ctx.fillStyle = 'rgba(95, 180, 230, 0.3)';
  ellipse(ctx, p.x, p.y + 3, 16, 6);
  ctx.fill();
  roundRect(ctx, p.x - 14, p.y - 26 + bob, 28, 28, 8);
  inked(ctx, 'rgba(255, 244, 220, 0.92)', 2.4);
  drawPowerupIcon(ctx, p.kind, p.x, p.y - 12 + bob, 0.95);
}

export function drawDecoy(ctx, d) {
  const h = d.height ?? 0;
  ctx.fillStyle = 'rgba(40,20,8,0.25)';
  ellipse(ctx, d.x, d.y, 8, 3);
  ctx.fill();
  drawPowerupIcon(ctx, 'decoy', d.x, d.y - 8 - h, 0.8);
  if (d.landed) {
    ctx.strokeStyle = `rgba(255, 215, 80, ${Math.max(0, 0.8 - d.t * 0.3)})`;
    ctx.lineWidth = 3;
    ellipse(ctx, d.x, d.y, 18 + (d.t % 0.8) * 40, 8 + (d.t % 0.8) * 16);
    ctx.stroke();
  }
}

export function drawSlick(ctx, s) {
  ctx.fillStyle = '#8a5226';
  ellipse(ctx, s.x, s.y, 22, 11);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 220, 150, 0.45)';
  ellipse(ctx, s.x - 6, s.y - 3, 7, 3);
  ctx.fill();
  text(ctx, 'GRAVY', s.x, s.y + 4, { size: 10, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 3 });
}

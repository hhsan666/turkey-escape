// The loud bits: oven flame jets, carving knives in flight with their motion trails and quivering in walls, the
// particles (feathers, smoke, sparks, leaves, steam, stars), the big combo popups ("NEAR MISS! x3") and the
// screen flash when Tom is hit or caught.

import { flameRect } from '../world/hazards.js';
import { CAMERA_ZOOM } from '../world/world.js';
import { LEAF_COLORS } from '../world/particles.js';
import { drawCarvingKnife, drawStar } from './characters.js';
import { INK, PAL, ellipse, inked, text } from './art.js';

export function drawFlames(ctx, world, t) {
  for (const oven of world.ovens) {
    if (oven.phase !== 'blast' && !(oven.phase === 'warn')) continue;
    if (oven.phase === 'warn') {
      // smoke puffing from the door as a tell
      const r = flameRect({ ...oven, phase: 'blast', t: 0.5 }, world.grid);
      ctx.fillStyle = `rgba(255, 170, 60, ${0.12 + 0.1 * Math.sin(oven.t * 30)})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255, 210, 80, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      continue;
    }
    const r = flameRect(oven, world.grid);
    if (r.length < 2) continue;
    const vertical = oven.face === 'down' || oven.face === 'up';
    const n = Math.max(3, Math.floor(r.length / 12));
    for (let layer = 0; layer < 3; layer += 1) {
      const color = ['#e8401c', '#f68a1e', '#ffe066'][layer];
      const shrink = 1 - layer * 0.28;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i <= n; i += 1) {
        const k = i / n;
        const wob = Math.sin(t * 40 + i * 1.7 + layer) * 4;
        const half = ((vertical ? r.w : r.h) / 2) * shrink * (1 - k * 0.35) + wob;
        if (vertical) {
          const yy = oven.face === 'down' ? r.y + k * r.h : r.y + r.h - k * r.h;
          ctx.ellipse(r.x + r.w / 2, yy, Math.max(2, half), 10 * shrink, 0, 0, Math.PI * 2);
        } else {
          const xx = oven.face === 'right' ? r.x + k * r.w : r.x + r.w - k * r.w;
          ctx.ellipse(xx, r.y + r.h / 2, 10 * shrink, Math.max(2, half), 0, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
  }
}

export function drawKnives(ctx, world) {
  for (const knife of world.knives) {
    if (knife.stuck) {
      const quiver = Math.sin(knife.stuckT * 50) * Math.max(0, 0.25 - knife.stuckT) * 2;
      drawCarvingKnife(ctx, knife.x - knife.dx * 12, knife.y - knife.dy * 12, Math.atan2(knife.dy, knife.dx) + quiver, 1);
      continue;
    }
    // motion trail
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(knife.x - knife.dx * 64, knife.y - knife.dy * 64);
    ctx.lineTo(knife.x, knife.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40, 20, 8, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(knife.x - knife.dx * 30, knife.y - knife.dy * 30 + 16);
    ctx.lineTo(knife.x, knife.y + 16);
    ctx.stroke();
    if (knife.from === 'throw') {
      ctx.strokeStyle = 'rgba(220, 235, 245, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(knife.x, knife.y, 15, knife.angle, knife.angle + 2.2);
      ctx.stroke();
    }
    drawCarvingKnife(ctx, knife.x, knife.y, knife.angle, 1.6);
  }
}

export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const k = p.t / p.life;
    const a = Math.max(0, 1 - k);
    ctx.globalAlpha = p.kind === 'leaf' ? Math.min(1, (1 - k) * 3) : a;
    switch (p.kind) {
      case 'feather':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ellipse(ctx, 0, 0, p.size * 0.45, p.size);
        inked(ctx, p.tint % 2 ? '#8d5a33' : '#efe2c2', 1.2);
        ctx.restore();
        break;
      case 'smoke':
      case 'steam':
        ctx.fillStyle = p.kind === 'smoke' ? 'rgba(80, 70, 66, 0.5)' : 'rgba(255, 255, 255, 0.45)';
        ellipse(ctx, p.x, p.y, p.size * (1 + k), p.size * (1 + k));
        ctx.fill();
        break;
      case 'flame':
        ctx.fillStyle = k < 0.5 ? '#ffd35a' : '#f06a24';
        ellipse(ctx, p.x, p.y, p.size * (1 - k * 0.6), p.size * (1 - k * 0.6));
        ctx.fill();
        break;
      case 'spark':
        ctx.fillStyle = '#fff2a8';
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        break;
      case 'dust':
        ctx.fillStyle = 'rgba(200, 170, 120, 0.6)';
        ellipse(ctx, p.x, p.y, p.size * (1 + k), p.size * 0.6 * (1 + k));
        ctx.fill();
        break;
      case 'leaf':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ellipse(ctx, 0, 0, p.size, p.size * 0.5);
        inked(ctx, LEAF_COLORS[p.tint], 1);
        ctx.restore();
        break;
      case 'mote':
        ctx.fillStyle = 'rgba(255, 236, 170, 0.7)';
        ctx.fillRect(p.x, p.y, p.size, p.size);
        break;
      case 'star':
        drawStar(ctx, p.x, p.y, p.size, PAL.gold);
        break;
      case 'corn':
        ctx.fillStyle = PAL.gold;
        ellipse(ctx, p.x, p.y, p.size, p.size * 1.2);
        ctx.fill();
        break;
      default:
        break;
    }
  }
  ctx.globalAlpha = 1;
}

const TONES = {
  gold: { fill: PAL.gold, sub: PAL.cream },
  fire: { fill: '#ff8a2a', sub: '#ffe9a8' },
  blue: { fill: '#8fd4ff', sub: PAL.cream },
  corn: { fill: '#ffe066', sub: PAL.cream },
  bad: { fill: '#ff5a44', sub: PAL.cream },
};

/** Popups float up and fade: big ones (combo pushes, hits) with the multiplier stamped beside them. */
export function drawPopups(ctx, world) {
  const top = world.camera.y - (world.grid.rows * 16) / CAMERA_ZOOM + 46;
  for (const p of world.popups) {
    const k = p.t / p.life;
    const rise = k * (p.big ? 30 : 22);
    const pop = p.big ? Math.min(1, p.t * 9) : 1;
    const a = k > 0.75 ? (1 - k) / 0.25 : 1;
    const tone = TONES[p.tone] ?? TONES.gold;
    ctx.globalAlpha = a;
    if (p.big) {
      const size = 36 * (0.6 + 0.4 * pop);
      const y = Math.max(top + 22, p.y - rise);
      text(ctx, p.text, p.x, y, { size, weight: 900, face: 'display', color: tone.fill, align: 'center', stroke: INK, sw: 8 });
      if (p.mult && p.mult > 1) {
        // the multiplier stamp rides on the label's top-right corner, clear of whoever stands beside it
        ctx.save();
        ctx.translate(p.x + p.text.length * size * 0.24, y - size * 0.95);
        ctx.rotate(0.16);
        text(ctx, `x${p.mult}`, 0, 0, { size: size * 1.2, weight: 900, face: 'display', color: PAL.cranberry, align: 'center', stroke: PAL.cream, sw: 8 });
        ctx.restore();
      }
      if (p.sub) text(ctx, p.sub, p.x, y + 22, { size: 18, weight: 900, color: tone.sub, align: 'center', stroke: INK, sw: 5 });
    } else {
      text(ctx, p.text, p.x, Math.max(top - 20, p.y - rise), { size: 15, weight: 900, color: tone.fill, align: 'center', stroke: INK, sw: 4 });
    }
  }
  ctx.globalAlpha = 1;
}

export function drawFlash(ctx, world, w, h) {
  if (world.flash <= 0) return;
  const a = Math.min(0.45, world.flash);
  if (world.flashTone === 'warn') {
    // spotted: an amber glow pulsing in from the edges of the field
    const g = ctx.createRadialGradient(w * 0.375, h / 2, h * 0.25, w * 0.375, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(255, 190, 40, 0)');
    g.addColorStop(1, `rgba(255, 150, 20, ${a * 1.6})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  ctx.fillStyle = world.flashTone === 'fire' ? `rgba(255, 140, 40, ${a})` : `rgba(220, 40, 30, ${a})`;
  ctx.fillRect(0, 0, w, h);
}


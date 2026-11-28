// What the characters show of their minds, drawn over the field: Clem's vision cone (clipped by walls, coloured by
// how alarmed he is), his aim line before a throw, the intent tag over his hat, the dotted route to where he is
// heading when he searches or cuts you off, speech bubbles, and Tom's own HIDDEN tag and quips.

import { FARMER } from '../core/config.js';
import { castRay } from '../core/grid.js';
import { CHASER, chaserIntent, isHunting } from '../world/farmer.js';
import { HIDE_NAMES } from '../world/world.js';
import { INK, PAL, ellipse, inked, roundRect, text, textWidth } from './art.js';

const TONE_COLOR = { calm: PAL.calm, warn: PAL.warn, alert: PAL.alert };

export function drawVisionCone(ctx, world, ch) {
  if (ch.state === CHASER.STUNNED || ch.state === CHASER.GLOAT) return;
  const sight = ch.params.sight * world.rage.sight;
  const ex = ch.x;
  const ey = ch.y - 8;
  const rays = 30;
  const tone = isHunting(ch) ? 'rgba(229, 72, 47,' : ch.suspicion > 0.2 || ch.state === CHASER.SEARCH ? 'rgba(242, 193, 46,' : 'rgba(255, 244, 200,';
  const grad = ctx.createRadialGradient(ex, ey, 10, ex, ey, sight);
  grad.addColorStop(0, `${tone} 0.42)`);
  grad.addColorStop(1, `${tone} 0.06)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  for (let i = 0; i <= rays; i += 1) {
    const a = ch.facing - FARMER.fov / 2 + (FARMER.fov * i) / rays;
    const d = castRay(world.grid, ex, ey, a, sight);
    ctx.lineTo(ex + Math.cos(a) * d, ey + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = `${tone} 0.65)`;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The dashed red line from Clem's raised knife to where it will fly. */
export function drawAimLine(ctx, ch) {
  if (ch.state !== CHASER.AIM) return;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -ch.stateT * 60;
  ctx.strokeStyle = 'rgba(229, 72, 47, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ch.x, ch.y - 30);
  ctx.lineTo(ch.aimX, ch.aimY - 10);
  ctx.stroke();
  ctx.setLineDash([]);
  ellipse(ctx, ch.aimX, ch.aimY - 4, 14, 7);
  ctx.strokeStyle = PAL.alert;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** A dotted trail to the spot he is heading for while he hunts, searches or investigates. */
export function drawIntentRoute(ctx, ch) {
  let target = null;
  if (ch.state === CHASER.SEARCH && ch.lastSeen) target = ch.searchPhase === 'check' && ch.searchSpots[0] ? ch.searchSpots[0] : ch.lastSeen;
  else if ((ch.state === CHASER.SUSPICIOUS || ch.state === CHASER.DISTRACTED) && ch.investigate) target = ch.investigate;
  else if (ch.state === CHASER.CHASE && ch.cornering && ch.path && ch.path.length > 0) {
    const last = ch.path[ch.path.length - 1];
    target = { x: last.c * 32 + 16, y: last.r * 32 + 16 };
  }
  if (!target) return;
  ctx.save();
  ctx.fillStyle = ch.state === CHASER.CHASE ? 'rgba(229, 72, 47, 0.85)' : 'rgba(242, 193, 46, 0.9)';
  const d = Math.hypot(target.x - ch.x, target.y - ch.y);
  const n = Math.floor(d / 16);
  for (let i = 1; i < n; i += 1) {
    ellipse(ctx, ch.x + ((target.x - ch.x) * i) / n, ch.y + ((target.y - ch.y) * i) / n, 2.6, 2.6);
    ctx.fill();
  }
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(target.x - 8, target.y - 8);
  ctx.lineTo(target.x + 8, target.y + 8);
  ctx.moveTo(target.x + 8, target.y - 8);
  ctx.lineTo(target.x - 8, target.y + 8);
  ctx.stroke();
  ctx.restore();
}

/** The tag over the chaser's hat: an icon disc and what he is doing, coloured calm, warn or alert. */
export function drawIntentTag(ctx, world, ch, lift = 0) {
  const intent = chaserIntent(ch, HIDE_NAMES[world.stage.theme]);
  if (!intent.label) return;
  const head = ch.kind === 'cook' ? 98 : 134;
  const y = ch.y - head - lift;
  const w = textWidth(ctx, intent.label, 13, 900) + 40;
  const x = Math.max(4, Math.min(956 - w, ch.x - w / 2));
  const color = TONE_COLOR[intent.tone];
  roundRect(ctx, x, y - 13, w, 24, 12);
  inked(ctx, intent.tone === 'alert' ? PAL.alert : 'rgba(42, 23, 13, 0.88)', 2.5);
  ellipse(ctx, x + 12, y - 1, 10, 10);
  inked(ctx, intent.tone === 'alert' ? PAL.cream : color, 2);
  text(ctx, intent.icon, x + 12, y + 0.5, { size: intent.icon.length > 1 ? 11 : 15, weight: 900, color: intent.tone === 'alert' ? PAL.alert : INK, align: 'center', baseline: 'middle' });
  text(ctx, intent.label, x + 26, y + 0.5, { size: 13, weight: 900, color: PAL.cream, baseline: 'middle' });
  if (ch.suspicion > 0 && !isHunting(ch)) {
    ctx.fillStyle = 'rgba(42, 23, 13, 0.7)';
    ctx.fillRect(x + 8, y + 13, w - 16, 5);
    ctx.fillStyle = ch.suspicion > 0.6 ? PAL.alert : PAL.warn;
    ctx.fillRect(x + 8, y + 13, (w - 16) * ch.suspicion, 5);
  }
}

/** The moment a chaser spots Tom: a red alarm stamp, SPOTTED!, bursting over the chaser's tag. */
export function drawSpottedAlarm(ctx, ch, lift = 0) {
  if (!ch.alarmT || ch.alarmT <= 0) return;
  const k = 1 - ch.alarmT / 1.2;
  const pop = Math.min(1, k * 8);
  const side = ch.x > 760 ? -1 : 1;
  const y = ch.y - (ch.kind === 'cook' ? 64 : 88) - lift;
  ctx.save();
  ctx.translate(ch.x + side * 92, y);
  ctx.rotate(side * 0.12);
  ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  ctx.globalAlpha = ch.alarmT < 0.25 ? ch.alarmT / 0.25 : 1;
  text(ctx, 'SPOTTED!', 0, 0, { size: 30, weight: 900, face: 'display', color: PAL.alert, align: 'center', baseline: 'middle', stroke: PAL.cream, sw: 8 });
  ctx.restore();
}

/** A comic speech bubble above (x, y) with its tail pointing down at the speaker. */
export function drawSpeech(ctx, x, y, line, opts = {}) {
  const { size = 16, color = INK, fill = '#ffffff', shout = false } = opts;
  const w = Math.min(300, textWidth(ctx, line, size, 800) + 22);
  const h = size + 16;
  const bx = Math.max(6, Math.min(954 - w, x - w / 2));
  const by = y - h;
  ctx.beginPath();
  ctx.moveTo(Math.max(bx + 12, Math.min(bx + w - 26, x - 8)), by + h - 1);
  ctx.lineTo(x - 2, y + 12);
  ctx.lineTo(Math.max(bx + 26, Math.min(bx + w - 12, x + 10)), by + h - 1);
  ctx.closePath();
  inked(ctx, fill, 2.5);
  roundRect(ctx, bx, by, w, h, 10);
  inked(ctx, fill, shout ? 3.5 : 2.5);
  ctx.fillStyle = fill;
  ctx.fillRect(Math.max(bx + 12, Math.min(bx + w - 26, x - 8)) + 2, by + h - 4, 18, 5);
  text(ctx, line, bx + w / 2, by + h / 2 + 1, { size, weight: 800, color, align: 'center', baseline: 'middle', maxWidth: w - 14 });
}

export function drawChaserSpeech(ctx, ch, lift = 0) {
  if (!ch.line || ch.lineT <= 0) return;
  const head = ch.kind === 'cook' ? 120 : 156;
  drawSpeech(ctx, ch.x + ch.face * 10, ch.y - head - lift, ch.line, { shout: isHunting(ch) });
}

/** How far to raise each chaser's tag and bubble so two chasers close together do not print over each other. */
export function labelLifts(chasers) {
  const lifts = chasers.map(() => 0);
  for (let i = 1; i < chasers.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      const a = chasers[i];
      const b = chasers[j];
      if (Math.abs(a.x - b.x) < 190 && Math.abs(a.y - lifts[i] - (b.y - lifts[j])) < 60) lifts[i] = lifts[j] + 64;
    }
  }
  return lifts;
}

export function drawTurkeyTags(ctx, world) {
  const t = world.turkey;
  if (!world.turkeyActive) return;
  if (t.hidden) {
    const label = t.cloakT > 0 ? 'DISGUISED' : 'HIDDEN';
    const w = textWidth(ctx, label, 12, 900) + 16;
    roundRect(ctx, t.x - w / 2, t.y - 62, w, 18, 9);
    inked(ctx, PAL.blue, 2);
    text(ctx, label, t.x, t.y - 52.5, { size: 12, weight: 900, color: INK, align: 'center', baseline: 'middle' });
  }
  if (world.tomLine && world.tomLineT > 0) drawSpeech(ctx, t.x, t.y - 74 - t.height, world.tomLine, { size: 15, fill: '#fff7d6' });
}

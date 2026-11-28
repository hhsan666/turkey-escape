// The cast, drawn in code in the game's inked storybook style: Tom Tailfeather (a bronze wild turkey with a
// banded fan tail, blue head and red wattle), Farmer Clem (straw hat, white beard, red flannel, denim overalls,
// carving knife in hand) and Granny Hattie (grey bun, spectacles, apron, rolling pin). Each is drawn facing right
// around its feet at the origin and mirrored for the left; poses follow the simulation's state.

import { INK, PAL, ellipse, inked, roundRect, shadowBlob } from './art.js';

const TOM = { body: '#6f3f22', bodyLight: '#8d5a33', wing: '#523018', head: '#b8cde2', wattle: '#d63a2c', beak: '#f2b53c', leg: '#e8962f' };
const FAN = ['#3b2414', '#f1dca4', '#4a2a16', '#c8742e', '#7b4524'];

/** A banded fan-tail feather from the fan's centre, `len` long, at `angle`. */
function fanFeather(ctx, angle, len, width) {
  ctx.save();
  ctx.rotate(angle);
  const bands = [1, 0.86, 0.78, 0.6, 0.42];
  bands.forEach((k, i) => {
    ellipse(ctx, len * k * 0.55, 0, len * k * 0.5, width * (0.6 + k * 0.4));
    inked(ctx, FAN[i], i === 0 ? 2.5 : 0);
  });
  ctx.restore();
}

/**
 * Tom at feet (x, y), `scale` times game size. opts: face (1 right, -1 left), walk (phase), height (hop), mood
 * ('calm' | 'scared' | 'smug' | 'hurt'), hidden (only his head peeks out), alpha, boost, cloak.
 */
export function drawTurkey(ctx, x, y, scale, opts = {}) {
  const { face = 1, walk = 0, height = 0, mood = 'calm', hidden = false, alpha = 1, boost = false, cloak = false, flap = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (!hidden) shadowBlob(ctx, 0, 1, 15 * scale * (1 - height / 90), 5 * scale * (1 - height / 90), 0.3);
  ctx.translate(0, -height);
  ctx.scale(scale * face, scale);
  ctx.globalAlpha = alpha;
  const bob = Math.abs(Math.sin(walk * 2)) * 2;
  if (hidden) {
    // a ghost of Tom crouched in the cover, his head peeking out
    ctx.globalAlpha = 0.38 * alpha;
    ellipse(ctx, -2, -12, 15, 11);
    inked(ctx, TOM.body, 2);
    for (let i = 0; i < 7; i += 1) fanFeather(ctx, -Math.PI + 0.35 + (i / 6) * (Math.PI - 0.7), 20, 4.4);
    ctx.globalAlpha = alpha;
    drawTurkeyHead(ctx, 9, -20, mood, true, walk);
    ctx.restore();
    return;
  }
  ctx.translate(0, -bob);
  // fan tail
  ctx.save();
  ctx.translate(-9, -24);
  const spread = flap > 0 ? 1.15 : 1;
  for (let i = 0; i < 9; i += 1) {
    const a = -Math.PI + 0.25 + (i / 8) * (Math.PI - 0.5) * spread - (spread - 1) * 0.6;
    fanFeather(ctx, a, 25, 5.2);
  }
  ellipse(ctx, 0, 2, 9, 7);
  inked(ctx, TOM.wing, 2.5);
  ctx.restore();
  // legs
  const swing = Math.sin(walk * 2) * 4;
  ctx.strokeStyle = TOM.leg;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  for (const [lx, s] of [[-3, swing], [5, -swing]]) {
    ctx.beginPath();
    ctx.moveTo(lx, -8);
    ctx.lineTo(lx + s, 0);
    ctx.lineTo(lx + s + 4, 0.5);
    ctx.stroke();
  }
  // body
  ellipse(ctx, 0, -17, 15, 12.5, -0.15);
  inked(ctx, TOM.body, 3);
  ctx.save();
  ellipse(ctx, 0, -17, 14, 11.5, -0.15);
  ctx.clip();
  ctx.strokeStyle = 'rgba(30, 14, 6, 0.45)';
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      ctx.beginPath();
      ctx.arc(-12 + col * 6 + (row % 2) * 3, -26 + row * 5.5, 3, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }
  ellipse(ctx, 3, -22, 9, 4, -0.2);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.18)';
  ctx.fill();
  ctx.restore();
  // wing: layered flight feathers with pale tips
  ctx.save();
  ctx.translate(-3, -16);
  ctx.rotate(-0.25 + (flap > 0 ? -0.6 * flap : 0));
  for (let i = 0; i < 3; i += 1) {
    ellipse(ctx, -2 + i * 3, 2 + i * 1.5, 9 - i, 5.2);
    inked(ctx, i === 0 ? '#3f2412' : i === 1 ? TOM.wing : '#6a3e1f', 2);
  }
  ctx.strokeStyle = 'rgba(239, 226, 194, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(-6, 5, 4, 0.2, 1.4);
  ctx.moveTo(0, 7);
  ctx.arc(-1, 6.5, 4, 0.3, 1.3);
  ctx.stroke();
  ctx.restore();
  // neck and head
  ctx.beginPath();
  ctx.moveTo(8, -24);
  ctx.quadraticCurveTo(14, -28, 13, -36);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = TOM.head;
  ctx.stroke();
  drawTurkeyHead(ctx, 14, -38, mood, false, walk);
  if (cloak) drawScarecrowHat(ctx, 14, -45);
  ctx.restore();
  if (boost && !hidden) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 230, 140, 0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - face * (22 + i * 6), y - 18 - height + i * 7);
      ctx.lineTo(x - face * (38 + i * 6), y - 18 - height + i * 7);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawTurkeyHead(ctx, hx, hy, mood, peeking, walk) {
  // snood and wattle
  ellipse(ctx, hx + 4.5, hy + 8, 3.4, 6.2, 0.15);
  inked(ctx, TOM.wattle, 2.2);
  ellipse(ctx, hx, hy, 7, 7);
  inked(ctx, TOM.head, 2.8);
  ctx.beginPath();
  ctx.moveTo(hx + 5, hy - 2);
  ctx.lineTo(hx + 13, hy + 1);
  ctx.lineTo(hx + 5, hy + 3.5);
  ctx.closePath();
  inked(ctx, TOM.beak, 2.2);
  ctx.beginPath();
  ctx.moveTo(hx + 4, hy - 4);
  ctx.quadraticCurveTo(hx + 9, hy - 3, hx + 8, hy + 3);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = TOM.wattle;
  ctx.stroke();
  // eye
  ellipse(ctx, hx + 0.5, hy - 2, 3.4, 3.8);
  inked(ctx, '#ffffff', 1.6);
  const look = peeking ? Math.sin(walk * 0.8) * 1.4 : 1;
  ellipse(ctx, hx + 1 + look, hy - 1.6, 1.7, 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  if (mood === 'scared' || mood === 'hurt') {
    ctx.moveTo(hx - 3.5, hy - 5.5);
    ctx.lineTo(hx + 3.5, hy - 7.5);
  } else if (mood === 'smug') {
    ctx.moveTo(hx - 3.5, hy - 7.5);
    ctx.lineTo(hx + 3.5, hy - 5.8);
  } else {
    ctx.moveTo(hx - 3, hy - 6.8);
    ctx.lineTo(hx + 3.5, hy - 6.8);
  }
  ctx.stroke();
  if (mood === 'scared') {
    ellipse(ctx, hx - 7, hy - 6, 1.8, 3);
    inked(ctx, '#bfe6ff', 1.2);
  }
}

function drawScarecrowHat(ctx, hx, hy) {
  ellipse(ctx, hx, hy + 2, 14, 4);
  inked(ctx, '#d8b25a', 2.4);
  roundRect(ctx, hx - 7, hy - 9, 14, 11, 4);
  inked(ctx, '#c99a3e', 2.4);
  ctx.fillStyle = '#8b3a1a';
  ctx.fillRect(hx - 7, hy - 1, 14, 3);
}

const CLEM = { hat: '#e6c06a', hatBand: '#a3321f', skin: '#f2c29a', nose: '#e0786a', beard: '#ebe6dc', shirt: '#b8322e', shirtDark: '#6e1a17', denim: '#3d5f92', denimDark: '#2b4670', boot: '#4a2a17' };

/** A carving knife in hand: walnut handle, steel blade with a bright edge. */
export function drawCarvingKnife(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  roundRect(ctx, -10, -3, 11, 6, 2);
  inked(ctx, '#6b3a1c', 2);
  ctx.fillStyle = '#d8c08a';
  ctx.fillRect(-7, -1, 2, 2);
  ctx.fillRect(-3, -1, 2, 2);
  ctx.beginPath();
  ctx.moveTo(1, -3.5);
  ctx.lineTo(24, -2.2);
  ctx.quadraticCurveTo(29, 0, 24, 3);
  ctx.lineTo(1, 3.5);
  ctx.closePath();
  inked(ctx, PAL.steel, 2);
  ctx.beginPath();
  ctx.moveTo(3, 2.2);
  ctx.lineTo(24, 2.2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Farmer Clem at feet (x, y). opts: face, walk, pose ('walk' | 'aim' | 'grab' | 'stunned' | 'look' | 'gloat'),
 * angry (eyebrows), t (seconds, for small idle motion).
 */
export function drawFarmer(ctx, x, y, scale, opts = {}) {
  const { face = 1, walk = 0, pose = 'walk', angry = false, t = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  shadowBlob(ctx, 0, 1, 20 * scale, 6.5 * scale, 0.32);
  ctx.scale(scale * face, scale);
  if (pose === 'stunned') {
    drawClemStunned(ctx, t);
    ctx.restore();
    return;
  }
  const lean = pose === 'grab' ? 0.18 : pose === 'aim' ? -0.06 : 0;
  ctx.rotate(lean);
  const swing = pose === 'walk' ? Math.sin(walk * 2) * 5 : 0;
  const bob = pose === 'walk' ? Math.abs(Math.sin(walk * 2)) * 2 : 0;
  // legs and boots
  for (const [lx, s] of [[-6, swing], [6, -swing]]) {
    roundRect(ctx, lx - 5 + s * 0.4, -24, 10, 22, 3);
    inked(ctx, CLEM.denim, 2.5);
    roundRect(ctx, lx - 6 + s * 0.6, -5, 14, 7, 3);
    inked(ctx, CLEM.boot, 2.5);
  }
  ctx.translate(0, -bob);
  // back arm
  const backArm = pose === 'grab' ? [22, -46] : pose === 'aim' ? [-20, -66] : [-14 - swing * 0.5, -30];
  limb(ctx, -8, -50, backArm[0], backArm[1], CLEM.shirt);
  // torso: shirt then bib
  roundRect(ctx, -15, -58, 30, 38, 9);
  inked(ctx, CLEM.shirt, 3);
  ctx.save();
  roundRect(ctx, -14, -57, 28, 36, 8);
  ctx.clip();
  ctx.strokeStyle = CLEM.shirtDark;
  ctx.lineWidth = 2.2;
  for (let px = -14; px < 15; px += 7) {
    ctx.beginPath();
    ctx.moveTo(px, -58);
    ctx.lineTo(px, -20);
    ctx.stroke();
  }
  for (let py = -55; py < -20; py += 7) {
    ctx.beginPath();
    ctx.moveTo(-15, py);
    ctx.lineTo(15, py);
    ctx.stroke();
  }
  ctx.restore();
  roundRect(ctx, -11, -46, 22, 26, 4);
  inked(ctx, CLEM.denim, 2.5);
  ctx.fillStyle = CLEM.denimDark;
  ctx.fillRect(-11, -26, 22, 6);
  ctx.strokeStyle = CLEM.denim;
  ctx.lineWidth = 4;
  for (const sx of [-7, 7]) {
    ctx.beginPath();
    ctx.moveTo(sx, -46);
    ctx.lineTo(sx * 1.3, -57);
    ctx.stroke();
    ellipse(ctx, sx, -44, 2.2, 2.2);
    inked(ctx, PAL.mustard, 1.5);
  }
  roundRect(ctx, -5, -40, 10, 7, 2);
  inked(ctx, CLEM.denimDark, 1.5);
  // head
  ellipse(ctx, 2, -66, 11, 11);
  inked(ctx, CLEM.skin, 3);
  // beard
  ctx.beginPath();
  ctx.moveTo(-8, -66);
  ctx.quadraticCurveTo(-10, -50, 3, -48);
  ctx.quadraticCurveTo(15, -50, 13, -65);
  ctx.quadraticCurveTo(8, -60, 3, -61);
  ctx.quadraticCurveTo(-3, -60, -8, -66);
  inked(ctx, CLEM.beard, 2.5);
  ellipse(ctx, 9, -63, 6, 2.6, -0.1);
  inked(ctx, CLEM.beard, 2);
  ellipse(ctx, 10, -66.5, 3.4, 3);
  inked(ctx, CLEM.nose, 2);
  // eye and brow
  ellipse(ctx, 6, -70, 1.8, 2.2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#d9d3c7';
  ctx.beginPath();
  if (angry) {
    ctx.moveTo(1, -77);
    ctx.lineTo(10, -73);
  } else {
    ctx.moveTo(1, -74.5);
    ctx.lineTo(10, -75);
  }
  ctx.stroke();
  // straw hat
  ellipse(ctx, 1, -76, 21, 5.5, -0.04);
  inked(ctx, CLEM.hat, 3);
  ctx.beginPath();
  ctx.moveTo(-10, -77);
  ctx.quadraticCurveTo(-9, -91, 1, -91);
  ctx.quadraticCurveTo(12, -91, 12, -77);
  ctx.closePath();
  inked(ctx, CLEM.hat, 3);
  ctx.fillStyle = CLEM.hatBand;
  ctx.fillRect(-10, -81, 22, 4);
  ctx.strokeStyle = 'rgba(120, 80, 20, 0.5)';
  ctx.lineWidth = 1;
  for (let i = -16; i < 18; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, -74);
    ctx.lineTo(i + 3, -78);
    ctx.stroke();
  }
  // front arm with the carving knife
  const frontArm = pose === 'grab' ? [26, -50] : pose === 'aim' ? [-14, -82] : [14 + swing * 0.4, -30];
  limb(ctx, 8, -50, frontArm[0], frontArm[1], CLEM.shirt);
  const knifeAngle = pose === 'aim' ? -2.2 + Math.sin(t * 20) * 0.05 : pose === 'grab' ? 0.1 : 1.25;
  if (pose !== 'grab') drawCarvingKnife(ctx, frontArm[0], frontArm[1], knifeAngle, 1);
  else {
    ellipse(ctx, frontArm[0] + 3, frontArm[1], 5, 5);
    inked(ctx, CLEM.skin, 2);
  }
  ctx.restore();
}

function limb(ctx, x0, y0, x1, y1, color) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = color;
  ctx.stroke();
  ellipse(ctx, x1, y1, 4.4, 4.4);
  inked(ctx, CLEM.skin, 2);
}

function drawClemStunned(ctx, t) {
  // flat on his back in the gravy, boots up, stars circling
  ellipse(ctx, 0, -6, 34, 8);
  inked(ctx, '#a8692a', 2.5);
  roundRect(ctx, -24, -20, 40, 16, 8);
  inked(ctx, CLEM.shirt, 3);
  roundRect(ctx, -12, -20, 22, 14, 4);
  inked(ctx, CLEM.denim, 2.5);
  roundRect(ctx, 14, -30, 9, 20, 3);
  inked(ctx, CLEM.denim, 2.5);
  roundRect(ctx, 12, -36, 14, 8, 3);
  inked(ctx, CLEM.boot, 2.5);
  ellipse(ctx, -28, -13, 10, 10);
  inked(ctx, CLEM.skin, 3);
  ellipse(ctx, -30, -6, 8, 5);
  inked(ctx, CLEM.beard, 2);
  ellipse(ctx, -36, -26, 15, 5, 0.6);
  inked(ctx, CLEM.hat, 2.5);
  for (let i = 0; i < 3; i += 1) {
    const a = t * 5 + (i * Math.PI * 2) / 3;
    drawStar(ctx, -28 + Math.cos(a) * 16, -34 + Math.sin(a) * 6, 4.5, PAL.gold);
  }
}

export function drawStar(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  inked(ctx, color, 1.5);
}

const HATTIE = { dress: '#7d4f8f', dressDark: '#5a3468', apron: '#f7f0e0', hair: '#c9c6c2', skin: '#f0c4a2', pin: '#c48a4e' };

/** Granny Hattie at feet (x, y): grey bun, round spectacles, plum dress, white apron, rolling pin. */
export function drawGranny(ctx, x, y, scale, opts = {}) {
  const { face = 1, walk = 0, pose = 'walk', angry = false, t = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  shadowBlob(ctx, 0, 1, 18 * scale, 6 * scale, 0.3);
  ctx.scale(scale * face, scale);
  if (pose === 'stunned') {
    ctx.rotate(-1.3);
    ctx.translate(-6, 10);
  }
  const bob = pose === 'walk' ? Math.abs(Math.sin(walk * 2)) * 1.6 : 0;
  ctx.translate(0, -bob);
  for (const lx of [-5, 5]) {
    roundRect(ctx, lx - 4, -8, 8, 9, 3);
    inked(ctx, '#3a2418', 2.2);
  }
  ctx.beginPath();
  ctx.moveTo(-15, -6);
  ctx.quadraticCurveTo(-13, -40, 0, -46);
  ctx.quadraticCurveTo(13, -40, 15, -6);
  ctx.closePath();
  inked(ctx, HATTIE.dress, 3);
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.quadraticCurveTo(-7, -34, 0, -36);
  ctx.quadraticCurveTo(9, -34, 9, -8);
  ctx.closePath();
  inked(ctx, HATTIE.apron, 2.5);
  ctx.fillStyle = PAL.cranberry;
  for (const [fx, fy] of [[-10, -16], [10, -24], [-6, -30], [11, -12]]) {
    ellipse(ctx, fx, fy, 1.8, 1.8);
    ctx.fill();
  }
  const reach = pose === 'grab' || pose === 'aim';
  limb2(ctx, 6, -38, reach ? 24 : 15, reach ? -40 : -24);
  ctx.save();
  ctx.translate(reach ? 24 : 15, reach ? -40 : -24);
  ctx.rotate(reach ? -0.3 + Math.sin(t * 14) * 0.25 : 1.1);
  roundRect(ctx, -3, -14, 6, 28, 3);
  inked(ctx, HATTIE.pin, 2.2);
  roundRect(ctx, -2, -20, 4, 6, 2);
  inked(ctx, HATTIE.pin, 1.8);
  roundRect(ctx, -2, 14, 4, 6, 2);
  inked(ctx, HATTIE.pin, 1.8);
  ctx.restore();
  ellipse(ctx, 1, -54, 10, 10);
  inked(ctx, HATTIE.skin, 3);
  ellipse(ctx, -6, -62, 7, 6);
  inked(ctx, HATTIE.hair, 2.5);
  ctx.beginPath();
  ctx.arc(1, -57, 10, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineWidth = 6;
  ctx.strokeStyle = HATTIE.hair;
  ctx.stroke();
  ellipse(ctx, 6, -54, 3.5, 3.2);
  inked(ctx, 'rgba(255,255,255,0.35)', 1.6);
  ellipse(ctx, 6, -54, 1.2, 1.4);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#8f8a84';
  ctx.beginPath();
  ctx.moveTo(2, angry ? -61 : -59.5);
  ctx.lineTo(9, angry ? -58.5 : -59.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(7, -49, 3, 0.2, Math.PI - 0.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function limb2(ctx, x0, y0, x1, y1) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = 9;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.strokeStyle = HATTIE.dress;
  ctx.stroke();
  ellipse(ctx, x1, y1, 3.8, 3.8);
  inked(ctx, HATTIE.skin, 2);
}

/** A chaser (Clem or Hattie) drawn from its simulation state. */
export function drawChaser(ctx, ch, scale, t) {
  const poseByState = { aim: 'aim', windup: 'grab', lunge: 'grab', stunned: 'stunned', gloat: 'gloat', search: 'look' };
  const pose = poseByState[ch.state] ?? 'walk';
  const angry = ch.state === 'chase' || ch.state === 'aim' || ch.state === 'windup' || ch.state === 'lunge';
  const opts = { face: ch.face, walk: ch.walkPhase, pose, angry, t };
  if (ch.kind === 'cook') drawGranny(ctx, ch.x, ch.y, scale, opts);
  else drawFarmer(ctx, ch.x, ch.y, scale, opts);
}

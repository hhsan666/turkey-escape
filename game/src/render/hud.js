// The heads-up display around the field: the top bar (lives, score, combo multiplier, stage and the dinner clock),
// the side panel (Farmer Clem's portrait and what he is doing, the alert meter, the objective checklist, the three
// item slots, the combo and run stats) and the controls bar along the bottom edge.

import { COMBO, DIFFICULTY, FIELD, SIDEBAR, TURKEY, VIEW } from '../core/config.js';
import { isHunting } from '../world/farmer.js';
import { chaserIntent } from '../world/farmer.js';
import { POWERUPS } from '../world/pickups.js';
import { STAGES } from '../world/stages.js';
import { CAMERA_ZOOM, HIDE_NAMES, alertValue } from '../world/world.js';
import { INK, PAL, ellipse, inked, keyCap, paperPanel, roundRect, text, woodPanel } from './art.js';
import { drawFarmer, drawGranny, drawTurkey } from './characters.js';
import { drawPowerupIcon } from './items.js';

const TONE_COLOR = { calm: PAL.calm, warn: PAL.warn, alert: PAL.alert };

const fmtScore = (n) => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const fmtClock = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

export function drawTopBar(ctx, world, t) {
  const session = world.session;
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.y);
  grad.addColorStop(0, '#4a2a14');
  grad.addColorStop(1, '#2e180b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, FIELD.y);
  ctx.fillStyle = PAL.mustard;
  ctx.fillRect(0, FIELD.y - 4, VIEW.width, 4);
  // lives as little turkeys
  text(ctx, `LIVES ${session.lives}`, 14, 20, { size: 12, weight: 900, color: PAL.parchmentDark });
  for (let i = 0; i < TURKEY.maxLives; i += 1) {
    const alive = i < session.lives;
    ctx.globalAlpha = alive ? 1 : 0.22;
    drawTurkey(ctx, 26 + i * 31, 52, 0.5, { face: 1, mood: alive ? 'calm' : 'hurt' });
    ctx.globalAlpha = 1;
  }
  // score
  text(ctx, 'SCORE', 182, 22, { size: 12, weight: 900, color: PAL.parchmentDark });
  text(ctx, fmtScore(session.score), 182, 48, { size: 28, weight: 900, color: PAL.cream, stroke: INK, sw: 5 });
  // combo badge
  const combo = world.combo;
  const cx = 372;
  const cy = 28;
  ellipse(ctx, cx, cy, 23, 23);
  inked(ctx, combo.mult > 1 ? PAL.cranberry : '#5a3a26', 3);
  if (combo.mult > 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * combo.timer) / COMBO.hold);
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  text(ctx, `x${combo.mult}`, cx, cy + 1, { size: 21, weight: 900, face: 'display', color: combo.mult > 1 ? PAL.gold : PAL.parchmentDark, align: 'center', baseline: 'middle', stroke: INK, sw: 4 });
  text(ctx, 'COMBO', cx + 34, 22, { size: 12, weight: 900, color: PAL.parchmentDark });
  text(ctx, combo.mult > 1 ? 'HOT STREAK!' : 'chain near misses', cx + 34, 42, { size: 13, weight: 800, color: combo.mult > 1 ? PAL.gold : PAL.parchmentDark });
  // stage and clock
  const stage = world.stage;
  text(ctx, `STAGE ${stage.number}/${STAGES.length}  ·  ${(DIFFICULTY[session.difficulty] ?? DIFFICULTY.normal).label}`, 600, 22, { size: 12, weight: 900, color: PAL.parchmentDark });
  text(ctx, stage.name.toUpperCase(), 600, 48, { size: 24, weight: 900, face: 'display', color: PAL.cream, stroke: INK, sw: 5 });
  const clockX = 1000;
  ellipse(ctx, clockX, 28, 17, 17);
  inked(ctx, PAL.cream, 3);
  const frac = world.clock / stage.timeLimit;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(clockX, 28);
  ctx.lineTo(clockX + Math.cos(-Math.PI / 2 + (1 - frac) * Math.PI * 2) * 12, 28 + Math.sin(-Math.PI / 2 + (1 - frac) * Math.PI * 2) * 12);
  ctx.moveTo(clockX, 28);
  ctx.lineTo(clockX + 7, 28);
  ctx.stroke();
  if (world.enraged) {
    const blink = Math.sin(t * 8) > 0;
    text(ctx, 'DINNER BELL!', clockX + 28, 36, { size: 22, weight: 900, face: 'display', color: blink ? PAL.alert : PAL.gold, stroke: INK, sw: 5 });
    text(ctx, 'Clem is faster now', clockX + 28, 52, { size: 11, weight: 800, color: PAL.parchmentDark });
  } else {
    text(ctx, `${stage.clock}  ·  DINNER AT 6`, clockX + 28, 22, { size: 12, weight: 900, color: PAL.parchmentDark });
    text(ctx, `DINNER IN ${fmtClock(world.clock)}`, clockX + 28, 47, { size: 22, weight: 900, color: world.clock < 30 ? PAL.alert : PAL.cream, stroke: INK, sw: 4 });
  }
}

export function drawSidebar(ctx, world, t) {
  const x = SIDEBAR.x;
  ctx.fillStyle = '#3b2010';
  ctx.fillRect(x, SIDEBAR.y, SIDEBAR.width, SIDEBAR.height);
  ctx.fillStyle = PAL.mustard;
  ctx.fillRect(x, SIDEBAR.y, 4, SIDEBAR.height);
  const px = x + 12;
  const pw = SIDEBAR.width - 22;
  drawFarmerCard(ctx, world, px, 64, pw, 150, t);
  drawAlertMeter(ctx, world, px, 222, pw, 58);
  drawObjectives(ctx, world, px, 288, pw, 152);
  drawItems(ctx, world, px, 448, pw, 128);
  drawMapCard(ctx, world, px, 584, pw, 168);
}

function drawFarmerCard(ctx, world, x, y, w, h, t) {
  const clem = world.chasers[0];
  const intent = chaserIntent(clem, HIDE_NAMES[world.stage.theme]);
  woodPanel(ctx, x, y, w, h);
  // portrait window
  roundRect(ctx, x + 10, y + 12, 104, h - 24, 8);
  inked(ctx, isHunting(clem) ? '#f7c2a6' : '#f3dfb0', 3);
  ctx.save();
  roundRect(ctx, x + 12, y + 14, 100, h - 28, 7);
  ctx.clip();
  const pose = clem.state === 'aim' ? 'aim' : clem.state === 'windup' || clem.state === 'lunge' ? 'grab' : clem.state === 'stunned' ? 'stunned' : 'look';
  drawFarmer(ctx, x + 60, y + h + 58, 1.95, { face: 1, pose, angry: isHunting(clem), t });
  ctx.restore();
  text(ctx, 'FARMER CLEM', x + 124, y + 30, { size: 15, weight: 900, face: 'display', color: PAL.cream, stroke: INK, sw: 4 });
  const color = TONE_COLOR[intent.tone];
  roundRect(ctx, x + 122, y + 40, w - 132, 34, 8);
  inked(ctx, intent.tone === 'alert' ? PAL.alert : intent.tone === 'warn' ? '#6b4a14' : '#3f5a24', 2.5);
  text(ctx, intent.label, x + 122 + (w - 132) / 2, y + 58, { size: intent.label.length > 12 ? 14 : 17, weight: 900, color: intent.tone === 'alert' ? PAL.cream : color, align: 'center', baseline: 'middle', maxWidth: w - 140 });
  text(ctx, intent.detail, x + 124, y + 92, { size: 12, weight: 800, color: PAL.parchment, maxWidth: w - 134 });
  const cook = world.chasers[1];
  if (cook) {
    const ci = chaserIntent(cook, HIDE_NAMES[world.stage.theme]);
    text(ctx, 'GRANNY HATTIE', x + 124, y + 116, { size: 12, weight: 900, color: PAL.parchmentDark });
    text(ctx, ci.label, x + 124, y + 134, { size: 13, weight: 900, color: TONE_COLOR[ci.tone], stroke: INK, sw: 3 });
  } else {
    text(ctx, 'Sight', x + 124, y + 118, { size: 12, weight: 800, color: PAL.parchmentDark });
    text(ctx, `${Math.round(clem.params.sight / 32)} tiles · speed ${Math.round(clem.params.chaseSpeed)}`, x + 124, y + 134, { size: 12, weight: 900, color: PAL.cream });
  }
}

function drawAlertMeter(ctx, world, x, y, w, h) {
  paperPanel(ctx, x, y, w, h);
  text(ctx, 'ALERT', x + 14, y + 22, { size: 13, weight: 900, color: INK });
  const value = alertValue(world);
  const bx = x + 74;
  const bw = w - 90;
  const segments = [{ label: 'CALM', color: PAL.calm }, { label: 'SUSPICIOUS', color: PAL.warn }, { label: 'SPOTTED!', color: PAL.alert }];
  segments.forEach((s, i) => {
    roundRect(ctx, bx + (i * bw) / 3, y + 10, bw / 3 - 3, 18, 4);
    inked(ctx, s.color, 2);
    text(ctx, s.label, bx + (i * bw) / 3 + bw / 6 - 1.5, y + 20, { size: 9.5, weight: 900, color: INK, align: 'center', baseline: 'middle' });
  });
  const level = value >= 1 ? 2.5 : value * 2;
  const mx = bx + (Math.min(2.95, level) / 3) * bw;
  ctx.beginPath();
  ctx.moveTo(mx, y + 32);
  ctx.lineTo(mx - 8, y + 46);
  ctx.lineTo(mx + 8, y + 46);
  ctx.closePath();
  inked(ctx, INK, 0);
  text(ctx, value >= 1 ? 'He has seen you!' : value > 0.3 ? 'He noticed something' : 'Unseen', x + 14, y + 46, { size: 12, weight: 800, color: '#5a3a1a' });
}

function drawObjectives(ctx, world, x, y, w, h) {
  paperPanel(ctx, x, y, w, h);
  text(ctx, 'OBJECTIVES', x + 14, y + 24, { size: 14, weight: 900, face: 'display', color: PAL.cranberry });
  const { lines } = world.objectives();
  lines.forEach((line, i) => {
    const ly = y + 52 + i * 30;
    const done = line.have >= line.need;
    roundRect(ctx, x + 14, ly - 13, 20, 20, 4);
    inked(ctx, done ? PAL.calm : line.locked ? '#c9b48a' : PAL.cream, 2.2);
    if (done) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 18, ly - 3);
      ctx.lineTo(x + 23, ly + 3);
      ctx.lineTo(x + 31, ly - 9);
      ctx.stroke();
    }
    text(ctx, line.label, x + 42, ly + 2, { size: 13, weight: 800, color: done ? '#6a7a4a' : line.locked ? '#9a8a6a' : INK, maxWidth: w - 100 });
    if (done) {
      ctx.strokeStyle = 'rgba(80, 90, 50, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 42, ly - 2);
      ctx.lineTo(x + 42 + Math.min(w - 100, ctx.measureText(line.label).width), ly - 2);
      ctx.stroke();
    }
    const tag = line.locked ? 'LOCKED' : `${Math.min(line.have, line.need)}/${line.need}`;
    text(ctx, tag, x + w - 14, ly + 2, { size: 13, weight: 900, color: done ? PAL.moss : line.locked ? '#9a8a6a' : PAL.cranberry, align: 'right' });
  });
}

function drawItems(ctx, world, x, y, w, h) {
  woodPanel(ctx, x, y, w, h);
  text(ctx, 'ITEMS', x + 14, y + 24, { size: 14, weight: 900, face: 'display', color: PAL.cream, stroke: INK, sw: 4 });
  text(ctx, 'E use · Q swap · click: toss decoy', x + w - 12, y + 23, { size: 10.5, weight: 800, color: PAL.parchment, align: 'right' });
  const session = world.session;
  const sw = (w - 28 - 16) / 3;
  for (let i = 0; i < 3; i += 1) {
    const sx = x + 14 + i * (sw + 8);
    const sy = y + 34;
    const item = session.items[i];
    const selected = item && i === session.selected;
    roundRect(ctx, sx, sy, sw, 82, 8);
    inked(ctx, selected ? '#fff1c4' : '#e9d6a8', selected ? 4 : 2.5, selected ? PAL.pumpkin : INK);
    if (item) {
      drawPowerupIcon(ctx, item.kind, sx + sw / 2, sy + 30, 1.45);
      text(ctx, POWERUPS[item.kind].short, sx + sw / 2, sy + 62, { size: 12, weight: 900, color: INK, align: 'center' });
      text(ctx, `x${item.uses}`, sx + sw - 8, sy + 16, { size: 13, weight: 900, color: PAL.cranberry, align: 'right' });
      if (selected) text(ctx, '[E]', sx + sw / 2, sy + 77, { size: 10, weight: 900, color: PAL.pumpkinDark, align: 'center' });
    } else {
      text(ctx, 'empty', sx + sw / 2, sy + 46, { size: 12, weight: 700, color: '#a8926a', align: 'center' });
    }
  }
}

/** The farm map: the whole stage in miniature (walls, cover, mud, the exit), Tom, the chasers and their gaze,
 *  what is left to collect, and the part of the stage the camera shows; beside it the run's counters. */
function drawMapCard(ctx, world, x, y, w, h) {
  paperPanel(ctx, x, y, w, h);
  text(ctx, 'FARM MAP', x + 14, y + 24, { size: 14, weight: 900, face: 'display', color: PAL.cranberry });
  const grid = world.grid;
  const s = 5.4;
  const mx = x + 12;
  const my = y + 34;
  const colors = { 0: '#e9d7ad', 1: '#d9bf8a', 2: '#5a3418', 3: '#9b6a3a', 4: '#f2c94c', 5: '#8a5a2e', 6: world.exitOpen ? '#ffd24a' : '#b3263a', 7: '#2f2f36' };
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      ctx.fillStyle = colors[grid.tiles[r * grid.cols + c]];
      ctx.fillRect(mx + c * s, my + r * s, s + 0.4, s + 0.4);
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, grid.cols * s, grid.rows * s);
  const k = s / 32;
  const dot = (px, py, r, fill) => {
    ellipse(ctx, mx + px * k, my + py * k, r, r);
    inked(ctx, fill, 1.5);
  };
  for (const g of world.goals) if (!g.taken) dot(g.x, g.y, 3, PAL.gold);
  for (const p of world.powerups) if (!p.taken) dot(p.x, p.y, 2.6, PAL.blue);
  for (const ch of world.chasers) {
    ctx.fillStyle = isHunting(ch) ? 'rgba(229, 72, 47, 0.45)' : 'rgba(255, 244, 200, 0.6)';
    ctx.beginPath();
    ctx.moveTo(mx + ch.x * k, my + ch.y * k);
    ctx.arc(mx + ch.x * k, my + ch.y * k, ch.params.sight * k, ch.facing - 0.7, ch.facing + 0.7);
    ctx.closePath();
    ctx.fill();
    dot(ch.x, ch.y, 4, ch.kind === 'cook' ? '#9b6bb0' : PAL.alert);
  }
  dot(world.turkey.x, world.turkey.y, 4.2, world.turkey.hidden ? PAL.blue : PAL.cream);
  const halfW = (grid.cols * 16) / CAMERA_ZOOM;
  const halfH = (grid.rows * 16) / CAMERA_ZOOM;
  ctx.strokeStyle = 'rgba(42, 23, 13, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(mx + (world.camera.x - halfW) * k, my + (world.camera.y - halfH) * k, halfW * 2 * k, halfH * 2 * k);
  ctx.setLineDash([]);
  const session = world.session;
  const eaten = world.corn.filter((c) => c.taken).length;
  const rows = [
    ['NEAR MISSES', session.totals.nearMisses],
    ['KNIVES HOPPED', session.totals.hopKnives],
    ['CORN', `${eaten}/${world.corn.length}`],
    ['SPOTTED', world.stats.spotted],
  ];
  const sx = mx + grid.cols * s + 12;
  rows.forEach(([label, value], i) => {
    const ry = y + 46 + i * 30;
    text(ctx, label, sx, ry, { size: 9.5, weight: 900, color: '#8a6a3a' });
    text(ctx, String(value), sx, ry + 17, { size: 17, weight: 900, color: INK });
  });
  text(ctx, `Farm seed #${session.seed}`, x + 14, y + h - 10, { size: 11, weight: 800, color: '#9a8058' });
}

/** The keys along the bottom edge. */
export function drawControlsBar(ctx) {
  const y = FIELD.y + FIELD.height;
  ctx.fillStyle = '#2e180b';
  ctx.fillRect(0, y, VIEW.width, VIEW.height - y);
  ctx.fillStyle = PAL.mustard;
  ctx.fillRect(0, y, VIEW.width, 3);
  const items = [
    [['W', 'A', 'S', 'D'], 'or arrows: move'],
    [['SPACE'], 'flap-hop'],
    [['SHIFT'], 'dash'],
    [['E'], 'use item'],
    [['Q'], 'swap'],
    [['CLICK'], 'toss decoy'],
    [['P'], 'pause'],
    [['M'], 'mute'],
  ];
  let cx = 14;
  for (const [keys, label] of items) {
    for (const k of keys) cx += keyCap(ctx, k, cx, y + 9, 24) + 3;
    text(ctx, label, cx + 3, y + 26, { size: 14, weight: 800, color: PAL.parchment });
    cx += ctx.measureText(label).width + 24;
  }
}

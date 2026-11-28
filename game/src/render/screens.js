// The menus and cards: the title screen (Haskins Farm at sunset, Tom and Farmer Clem, the logo, what the game
// holds), the how-to-play card, each stage's intro card, the stage-clear tally, the pause card, and the two
// endings, ESCAPED down the open road or CAUGHT on the platter, each with the score, rank, stars and badges.

import { DIFFICULTY, DIFFICULTY_ORDER, VIEW } from '../core/config.js';
import { BADGES } from '../game/badges.js';
import { POWERUP_COUNT } from '../world/pickups.js';
import { OBJECTIVE_COUNT, STAGES } from '../world/stages.js';
import { INK, PAL, ellipse, inked, keyCap, paperPanel, ribbon, roundRect, text, woodPanel } from './art.js';
import { drawCarvingKnife, drawFarmer, drawGranny, drawStar, drawTurkey } from './characters.js';
import { drawControlsBar } from './hud.js';
import { drawCob, drawPowerupIcon } from './items.js';
import { LEAF_COLORS } from '../world/particles.js';

const W = VIEW.width;
const H = VIEW.height;
const fmt = (n) => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Haskins Farm at sunset: sky, hills, the red barn, the farmhouse, pumpkins and hay in front. */
function drawFarmScene(ctx, t, opts = {}) {
  const { road = false } = opts;
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
  sky.addColorStop(0, '#5b3a5e');
  sky.addColorStop(0.45, '#d9734a');
  sky.addColorStop(1, '#f6c27a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // setting sun
  ctx.fillStyle = 'rgba(255, 228, 150, 0.9)';
  ellipse(ctx, W * 0.52, H * 0.5, 120, 120);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 120, 0.25)';
  ellipse(ctx, W * 0.52, H * 0.5, 190, 190);
  ctx.fill();
  // hills
  ctx.fillStyle = '#9a5a3a';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.6);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H * 0.56 + Math.sin(x * 0.006) * 30);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
  ctx.fillStyle = '#7d6a2e';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.68);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H * 0.66 + Math.sin(x * 0.009 + 1.4) * 24);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
  // barn
  if (!road) {
    const bx = 70;
    const by = 300;
    ctx.beginPath();
    ctx.moveTo(bx, by + 60);
    ctx.lineTo(bx + 110, by - 20);
    ctx.lineTo(bx + 220, by + 60);
    ctx.lineTo(bx + 220, by + 230);
    ctx.lineTo(bx, by + 230);
    ctx.closePath();
    inked(ctx, '#a63a24', 4);
    ctx.beginPath();
    ctx.moveTo(bx - 14, by + 66);
    ctx.lineTo(bx + 110, by - 34);
    ctx.lineTo(bx + 234, by + 66);
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#3b2010';
    ctx.stroke();
    roundRect(ctx, bx + 70, by + 120, 80, 110, 4);
    inked(ctx, '#f3e6c8', 4);
    ctx.strokeStyle = '#a63a24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx + 74, by + 124);
    ctx.lineTo(bx + 146, by + 226);
    ctx.moveTo(bx + 146, by + 124);
    ctx.lineTo(bx + 74, by + 226);
    ctx.stroke();
    roundRect(ctx, bx + 92, by + 40, 36, 36, 3);
    inked(ctx, '#ffd98a', 3);
    // farmhouse
    const hx = 1010;
    const hy = 330;
    roundRect(ctx, hx, hy, 220, 170, 4);
    inked(ctx, '#e9dcc0', 4);
    ctx.beginPath();
    ctx.moveTo(hx - 18, hy + 4);
    ctx.lineTo(hx + 110, hy - 80);
    ctx.lineTo(hx + 238, hy + 4);
    ctx.closePath();
    inked(ctx, '#5a3a3a', 4);
    for (const wx of [hx + 26, hx + 150]) {
      roundRect(ctx, wx, hy + 40, 46, 46, 3);
      inked(ctx, '#ffd36b', 3);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + 23, hy + 40);
      ctx.lineTo(wx + 23, hy + 86);
      ctx.moveTo(wx, hy + 63);
      ctx.lineTo(wx + 46, hy + 63);
      ctx.stroke();
    }
    roundRect(ctx, hx + 92, hy + 90, 40, 80, 3);
    inked(ctx, '#7d4c2c', 3);
    roundRect(ctx, hx + 150, hy - 70, 24, 50, 2);
    inked(ctx, '#8f3f2a', 3);
    for (let i = 0; i < 3; i += 1) {
      const k = (t * 0.3 + i / 3) % 1;
      ctx.fillStyle = `rgba(230, 220, 210, ${0.5 * (1 - k)})`;
      ellipse(ctx, hx + 162 + k * 30, hy - 80 - k * 70, 10 + k * 16, 8 + k * 12);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#c39a5f';
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - 20, H * 0.6);
    ctx.lineTo(W * 0.5 + 20, H * 0.6);
    ctx.lineTo(W * 0.5 + 380, H);
    ctx.lineTo(W * 0.5 - 380, H);
    ctx.closePath();
    ctx.fill();
  }
  // ground, pumpkins, hay
  ctx.fillStyle = '#6f5a26';
  ctx.fillRect(0, H * 0.84, W, H * 0.16);
  for (const [px, py, s] of [[310, 640, 1.2], [370, 660, 0.9], [880, 650, 1.1], [950, 668, 0.8], [40, 660, 1]]) drawPumpkin(ctx, px, py, s);
  for (let i = 0; i < 14; i += 1) {
    const lx = (i * 97 + t * 40 * (1 + (i % 3) * 0.3)) % (W + 40) - 20;
    const ly = (i * 53 + t * 60 * (1 + (i % 2) * 0.4)) % (H * 0.8);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(t * 2 + i);
    ellipse(ctx, 0, 0, 7, 3.5);
    inked(ctx, LEAF_COLORS[i % LEAF_COLORS.length], 1.2);
    ctx.restore();
  }
}

export function drawPumpkin(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const [dx, rx] of [[-14, 14], [14, 14], [0, 18]]) {
    ellipse(ctx, dx, 0, rx, 20);
    inked(ctx, PAL.pumpkin, 3);
  }
  roundRect(ctx, -3, -28, 7, 12, 2);
  inked(ctx, '#5d6b2a', 2.5);
  ctx.restore();
}

function drawLogo(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.035);
  text(ctx, 'NOT ON THE', 0, -64, { size: 54, weight: 900, face: 'display', color: PAL.cream, align: 'center', stroke: INK, sw: 12, shadow: 6 });
  text(ctx, 'MENU!', 0, 40, { size: 128, weight: 900, face: 'display', color: PAL.gold, align: 'center', stroke: INK, sw: 16, shadow: 9 });
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-170, -14, 340, 6);
  ctx.restore();
  ribbon(ctx, x - 260, y + 66, 520, 40, 'TOM TAILFEATHER\'S THANKSGIVING ESCAPE', { size: 20 });
}

export function drawTitle(ctx, t, info) {
  drawFarmScene(ctx, t);
  drawLogo(ctx, W / 2, 140, t);
  // start prompt right under the logo
  const blink = info.steady || Math.sin(t * 5) > -0.2;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO START', W / 2, 296, { size: 30, weight: 900, face: 'display', color: PAL.gold, align: 'center', stroke: INK, sw: 8, shadow: 4 });
  text(ctx, 'H  how to play   ·   M  sound on/off', W / 2, 328, { size: 17, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 5 });
  text(ctx, `BEST ${fmt(info.best)}   ·   BADGES ${info.badges}/${BADGES.length}   ·   ESCAPES ${info.escapes}`, W / 2, 356, { size: 16, weight: 900, color: PAL.parchment, align: 'center', stroke: INK, sw: 5 });
  drawDifficultyPicker(ctx, info.difficulty ?? 'normal');
  // the chase: an oven belching flame, Clem with the carving knife raised, Tom bolting with a knife whizzing past
  drawRangeProp(ctx, 1070, 560, 1.5, t);
  drawFarmer(ctx, 905, 690, 3.3, { face: -1, pose: 'aim', angry: true, t, walk: t * 4 });
  drawTurkey(ctx, 390, 670, 4.6, { face: -1, walk: t * 6, mood: 'scared', flap: 1 });
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(660, 498);
  ctx.lineTo(800, 506);
  ctx.moveTo(670, 516);
  ctx.lineTo(770, 522);
  ctx.stroke();
  drawCarvingKnife(ctx, 610, 500, Math.PI + 0.05, 2.4);
  speechBig(ctx, 918, 336, 'HERE, TURKEY TURKEY!', 'left');
  speechBig(ctx, 250, 430, 'NOT TODAY, CLEM!', 'left');
  // what's inside
  const facts = [`${STAGES.length} STAGES`, `${OBJECTIVE_COUNT} OBJECTIVES`, `${POWERUP_COUNT} POWER-UPS`, `${BADGES.length} BADGES`, '2 CHASERS', `${DIFFICULTY_ORDER.length} DIFFICULTIES`];
  const widths = facts.map((f) => f.length * 12 + 30);
  let fx = W / 2 - (widths.reduce((a, b) => a + b, 0) + 18 * (facts.length - 1)) / 2;
  facts.forEach((f, i) => {
    roundRect(ctx, fx, 712, widths[i], 34, 17);
    inked(ctx, PAL.cranberry, 3);
    text(ctx, f, fx + widths[i] / 2, 730, { size: 17, weight: 900, color: PAL.cream, align: 'center', baseline: 'middle' });
    fx += widths[i] + 18;
  });
  text(ctx, 'Haskins Farm · Thanksgiving Day', W - 18, 30, { size: 15, weight: 800, color: PAL.cream, align: 'right', stroke: INK, sw: 4 });
  drawControlsBar(ctx);
}

/** The difficulty picker under the title: arrows either side of the chosen way to play (left/right or click). */
function drawDifficultyPicker(ctx, key) {
  const d = DIFFICULTY[key];
  const y = 392;
  for (const [x, dir] of [[490, -1], [790, 1]]) {
    ellipse(ctx, x, y, 18, 18);
    inked(ctx, PAL.cranberry, 3);
    ctx.beginPath();
    ctx.moveTo(x + dir * 7, y);
    ctx.lineTo(x - dir * 5, y - 8);
    ctx.lineTo(x - dir * 5, y + 8);
    ctx.closePath();
    inked(ctx, PAL.cream, 0);
  }
  roundRect(ctx, 520, y - 21, 240, 42, 12);
  inked(ctx, 'rgba(42, 23, 13, 0.82)', 3);
  text(ctx, d.label, W / 2, y - 3, { size: 20, weight: 900, face: 'display', color: key === 'hard' ? PAL.alert : key === 'easy' ? PAL.calm : PAL.gold, align: 'center', baseline: 'middle' });
  text(ctx, d.blurb, W / 2, y + 13, { size: 11, weight: 800, color: PAL.parchment, align: 'center', baseline: 'middle' });
}

function speechBig(ctx, x, y, line, side) {
  ctx.font = `900 24px ${'"Rockwell", "Bitstream Charter", "DejaVu Serif", Georgia, serif'}`;
  const w = ctx.measureText(line).width + 36;
  const bx = side === 'right' ? x - w + 40 : x - 40;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 22);
  ctx.lineTo(x + (side === 'right' ? 6 : -6), y + 56);
  ctx.lineTo(x + 16, y + 22);
  ctx.closePath();
  inked(ctx, '#ffffff', 3.5);
  roundRect(ctx, bx, y - 26, w, 50, 16);
  inked(ctx, '#ffffff', 3.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 8, y + 18, 22, 8);
  text(ctx, line, bx + w / 2, y + 1, { size: 24, weight: 900, face: 'display', color: INK, align: 'center', baseline: 'middle' });
}

function drawRangeProp(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // flame blasting out of the open door, toward the chase
  for (let i = 0; i < 7; i += 1) {
    const k = (t * 1.8 + i / 7) % 1;
    ctx.fillStyle = k < 0.4 ? '#ffe066' : k < 0.7 ? '#f68a1e' : '#e8401c';
    ellipse(ctx, 10 - k * 90, 46 + Math.sin(i * 2.3 + t * 11) * 8, 22 * (1 - k * 0.5), 15 * (1 - k * 0.4));
    ctx.fill();
  }
  roundRect(ctx, 0, -10, 90, 90, 8);
  inked(ctx, '#2f2f36', 4);
  roundRect(ctx, 36, -60, 16, 50, 2);
  inked(ctx, '#2b2b30', 3);
  roundRect(ctx, 10, 22, 50, 48, 6);
  inked(ctx, '#ffb347', 3);
  for (let i = 0; i < 3; i += 1) {
    ellipse(ctx, 18 + i * 26, 4, 5, 5);
    inked(ctx, PAL.mustard, 2);
  }
  ctx.restore();
}

export function drawHowTo(ctx, t) {
  ctx.fillStyle = 'rgba(30, 15, 6, 0.78)';
  ctx.fillRect(0, 0, W, H);
  paperPanel(ctx, 140, 70, 1000, 640);
  text(ctx, 'HOW TO ESCAPE', W / 2, 130, { size: 40, weight: 900, face: 'display', color: PAL.cranberry, align: 'center' });
  const rows = [
    ['WASD', 'Move Tom. Arrow keys work too.'],
    ['SPACE', 'Flap-hop: sail over fences, crates, gravy, and over flying knives.'],
    ['SHIFT', 'Dash to outrun Clem. It makes noise he can hear.'],
    ['E / Q', 'Use / swap items. CLICK to toss a corn decoy where you aim.'],
    ['HIDE', 'Stand still in hay, flour sacks or under the tablecloth: Clem walks right past.'],
    ['CONE', 'Clem only sees inside his cone, and walls block it. Watch his tag: he says what he will do.'],
    ['OVENS', 'They rattle and glow, then blast flame. Take an oven dial to shut one down.'],
    ['COMBO', 'Near misses, knife hops and sneaking past raise the multiplier up to x5.'],
    ['CLOCK', 'Dinner is at six. When the bell rings, Clem gets faster.'],
  ];
  rows.forEach(([k, line], i) => {
    const y = 180 + i * 52;
    keyCap(ctx, k, 200, y - 6, 30);
    text(ctx, line, 320, y + 15, { size: 19, weight: 800, color: INK });
  });
  text(ctx, 'Press H, ESC or click to go back', W / 2, 682, { size: 18, weight: 900, color: PAL.pumpkinDark, align: 'center' });
}

/** The card shown as a stage begins, over the stage itself. */
export function drawStageIntro(ctx, stage, k, t) {
  ctx.fillStyle = `rgba(30, 15, 6, ${0.55 * Math.min(1, k * 3)})`;
  ctx.fillRect(0, 0, W, H);
  const y = 150 - (1 - Math.min(1, k * 4)) * 60;
  woodPanel(ctx, 230, y, 820, 430);
  ribbon(ctx, 400, y - 22, 480, 52, `STAGE ${stage.number} · ${stage.name.toUpperCase()}`, { size: 26 });
  text(ctx, `${stage.clock}  ·  dinner at six`, W / 2, y + 74, { size: 20, weight: 900, color: PAL.gold, align: 'center', stroke: INK, sw: 5 });
  paperPanel(ctx, 260, y + 96, 760, 230);
  text(ctx, stage.blurb, W / 2, y + 136, { size: 19, weight: 800, color: INK, align: 'center', maxWidth: 720 });
  const goals = [stage.objective.label, ...stage.extraGoals.map((g) => g.label), stage.exitLabel];
  goals.forEach((g, i) => {
    roundRect(ctx, 330, y + 166 + i * 34, 20, 20, 4);
    inked(ctx, PAL.cream, 2.2);
    text(ctx, g, 362, y + 182 + i * 34, { size: 19, weight: 800, color: INK });
  });
  text(ctx, `TIP: ${stage.tip}`, W / 2, y + 304, { size: 15, weight: 800, color: PAL.pumpkinDark, align: 'center', maxWidth: 720 });
  drawFarmer(ctx, 1000, y + 420, 1.6, { face: -1, pose: 'look', t });
  drawTurkey(ctx, 290, y + 420, 1.9, { face: 1, walk: t * 5, mood: 'calm' });
  if (stage.cook) drawGranny(ctx, 930, y + 420, 1.5, { face: -1, t });
  if (Math.sin(t * 5) > -0.3) text(ctx, 'PRESS ANY KEY TO RUN', W / 2, y + 392, { size: 22, weight: 900, face: 'display', color: PAL.cream, align: 'center', stroke: INK, sw: 6 });
}

export function drawStageClear(ctx, result, session, t) {
  ctx.fillStyle = 'rgba(30, 15, 6, 0.6)';
  ctx.fillRect(0, 0, W, H);
  woodPanel(ctx, 300, 120, 680, 520);
  text(ctx, 'STAGE CLEAR!', W / 2, 200, { size: 60, weight: 900, face: 'display', color: PAL.gold, align: 'center', stroke: INK, sw: 12, shadow: 5 });
  text(ctx, `${result.stage.name} · out with ${Math.ceil(result.clock)} s to spare`, W / 2, 240, { size: 19, weight: 800, color: PAL.cream, align: 'center', stroke: INK, sw: 4 });
  paperPanel(ctx, 340, 262, 600, 268);
  result.lines.forEach((l, i) => {
    const y = 302 + i * 36;
    text(ctx, l.label, 372, y, { size: 21, weight: 800, color: INK });
    text(ctx, `+${fmt(l.value)}`, 908, y, { size: 22, weight: 900, color: PAL.cranberry, align: 'right' });
  });
  const s = result.stats;
  text(ctx, `Near misses ${s.nearMisses} · Knives hopped ${s.hopKnives} · Spotted ${s.spotted} · Best combo x${result.bestCombo}`, W / 2, 500, { size: 15, weight: 800, color: '#6a4a2a', align: 'center' });
  text(ctx, `SCORE ${fmt(session.score)}`, W / 2, 580, { size: 34, weight: 900, face: 'display', color: PAL.cream, align: 'center', stroke: INK, sw: 7 });
  if (Math.sin(t * 5) > -0.3) text(ctx, result.stage.number < STAGES.length ? 'ENTER  next stage' : 'ENTER  make a run for it', W / 2, 620, { size: 19, weight: 900, color: PAL.gold, align: 'center', stroke: INK, sw: 5 });
  drawTurkey(ctx, 230, 640, 2.6, { face: 1, mood: 'smug', walk: t * 3 });
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(30, 15, 6, 0.6)';
  ctx.fillRect(0, 0, W, H);
  woodPanel(ctx, 440, 250, 400, 240);
  text(ctx, 'PAUSED', W / 2, 330, { size: 56, weight: 900, face: 'display', color: PAL.gold, align: 'center', stroke: INK, sw: 10 });
  text(ctx, 'P  resume', W / 2, 390, { size: 20, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 4 });
  text(ctx, 'T  back to the title', W / 2, 424, { size: 20, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 4 });
  text(ctx, 'M  sound on/off', W / 2, 458, { size: 20, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 4 });
}

/** The ending: ESCAPED (Tom down the open road at sunset) or CAUGHT (Tom on the platter, Clem gloating). */
export function drawEnd(ctx, session, info, t) {
  const escaped = session.outcome === 'escaped';
  if (escaped) {
    drawFarmScene(ctx, t, { road: true });
    drawFarmer(ctx, 640, 492, 0.9, { face: -1, pose: 'aim', angry: true, t });
    speechSmall(ctx, 640, 380, 'COME BACK HERE!');
    drawTurkey(ctx, 640 + Math.sin(t * 2) * 6, 690, 3.6, { face: 1, walk: t * 7, mood: 'smug', flap: 1 });
  } else {
    drawKitchenTable(ctx, t);
  }
  const head = escaped ? 'ESCAPED!' : 'CAUGHT!';
  text(ctx, head, W / 2, 112, { size: 100, weight: 900, face: 'display', color: escaped ? PAL.gold : PAL.alert, align: 'center', stroke: INK, sw: 16, shadow: 8 });
  text(ctx, escaped ? 'Tom Tailfeather is free range. Not on the menu this year!' : `${session.caughtBy ?? 'Farmer Clem'} got you in ${STAGES[session.stageIndex].name}. Supper is served at six...`, W / 2, 156, { size: 21, weight: 800, color: PAL.cream, align: 'center', stroke: INK, sw: 5 });
  // result card
  const cx = 36;
  const cy = 190;
  const cw = 390;
  paperPanel(ctx, cx, cy, cw, 486);
  text(ctx, 'FINAL SCORE', cx + cw / 2, cy + 40, { size: 20, weight: 900, color: PAL.cranberry, align: 'center' });
  text(ctx, fmt(session.score), cx + cw / 2, cy + 96, { size: 54, weight: 900, face: 'display', color: INK, align: 'center' });
  if (session.score >= info.best && session.score > 0) {
    ctx.save();
    ctx.translate(cx + cw - 56, cy + 34);
    ctx.rotate(0.3);
    roundRect(ctx, -44, -16, 88, 30, 6);
    inked(ctx, PAL.cranberry, 3);
    text(ctx, 'NEW BEST', 0, 1, { size: 15, weight: 900, color: PAL.cream, align: 'center', baseline: 'middle' });
    ctx.restore();
  }
  for (let i = 0; i < 3; i += 1) drawStar(ctx, cx + cw / 2 - 60 + i * 60, cy + 140, 22, i < info.rank.stars ? PAL.gold : '#d8c8a8');
  text(ctx, info.rank.title.toUpperCase(), cx + cw / 2, cy + 196, { size: 25, weight: 900, face: 'display', color: PAL.pumpkinDark, align: 'center', maxWidth: cw - 30 });
  const tot = session.totals;
  const rows = [
    ['Difficulty', DIFFICULTY[session.difficulty]?.label ?? 'FARM FRESH'],
    ['Stages cleared', `${session.stageResults.length}/${STAGES.length}`],
    ['Near misses', tot.nearMisses],
    ['Knives hopped', tot.hopKnives],
    ['Corn eaten', tot.corn],
    ['Best combo', `x${tot.bestCombo}`],
    ['Time on the run', `${Math.floor(tot.time / 60)}m ${String(Math.floor(tot.time % 60)).padStart(2, '0')}s`],
  ];
  rows.forEach(([label, value], i) => {
    const y = cy + 232 + i * 29;
    text(ctx, label, cx + 30, y, { size: 18, weight: 700, color: '#5a3a1a' });
    text(ctx, String(value), cx + cw - 30, y, { size: 19, weight: 900, color: INK, align: 'right' });
  });
  text(ctx, `Farm seed #${session.seed}`, cx + 30, cy + 466, { size: 13, weight: 800, color: '#9a8058' });
  // badges card
  const bw = 390;
  const bx = W - bw - 36;
  woodPanel(ctx, bx, cy, bw, 300);
  text(ctx, `BADGES ${info.owned}/${BADGES.length}`, bx + bw / 2, cy + 38, { size: 22, weight: 900, face: 'display', color: PAL.gold, align: 'center', stroke: INK, sw: 5 });
  BADGES.forEach((b, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = bx + 52 + col * 96;
    const y = cy + 86 + row * 72;
    const got = info.ownedIds.includes(b.id);
    const isNew = info.fresh.includes(b.id);
    ellipse(ctx, x, y, 24, 24);
    inked(ctx, got ? (isNew ? PAL.gold : PAL.mustard) : '#6b4a30', 3);
    if (got) drawCob(ctx, x, y + 2, 0.9, true);
    else text(ctx, '?', x, y + 1, { size: 22, weight: 900, color: '#a8865e', align: 'center', baseline: 'middle' });
    text(ctx, b.name, x, y + 38, { size: 11, weight: 900, color: got ? PAL.cream : '#b89a72', align: 'center', maxWidth: 92 });
    if (isNew) text(ctx, 'NEW!', x + 20, y - 18, { size: 12, weight: 900, color: PAL.cranberry, align: 'center', stroke: PAL.cream, sw: 3 });
  });
  woodPanel(ctx, bx, cy + 316, bw, 170);
  if (info.steady || Math.sin(t * 5) > -0.3) text(ctx, escaped ? 'ENTER  run again' : 'R or ENTER  try again', bx + bw / 2, cy + 374, { size: 27, weight: 900, face: 'display', color: PAL.gold, align: 'center', stroke: INK, sw: 6 });
  text(ctx, 'T  title screen', bx + bw / 2, cy + 414, { size: 18, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 4 });
  text(ctx, `BEST ${fmt(Math.max(info.best, session.score))}  ·  a new farm every run`, bx + bw / 2, cy + 450, { size: 15, weight: 900, color: PAL.parchment, align: 'center', stroke: INK, sw: 3 });
  drawControlsBar(ctx);
}

function speechSmall(ctx, x, y, line) {
  ctx.font = `900 18px ${'"Rockwell", "Bitstream Charter", "DejaVu Serif", Georgia, serif'}`;
  const w = ctx.measureText(line).width + 26;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 16);
  ctx.lineTo(x, y + 40);
  ctx.lineTo(x + 10, y + 16);
  ctx.closePath();
  inked(ctx, '#ffffff', 3);
  roundRect(ctx, x - w / 2, y - 18, w, 36, 12);
  inked(ctx, '#ffffff', 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 6, y + 12, 14, 6);
  text(ctx, line, x, y + 1, { size: 18, weight: 900, face: 'display', color: INK, align: 'center', baseline: 'middle' });
}

function drawKitchenTable(ctx, t) {
  ctx.fillStyle = '#3a2214';
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = '#e8d6b0';
    ctx.fillRect(x, 0, 32, H * 0.6);
  }
  ctx.fillStyle = 'rgba(58, 34, 20, 0.5)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7d4c2c';
  ctx.fillRect(0, H * 0.72, W, H * 0.28);
  drawFarmer(ctx, 760, 560, 2.3, { face: -1, pose: 'aim', angry: false, t });
  drawGranny(ctx, 520, 560, 1.9, { face: 1, t });
  roundRect(ctx, 420, 520, 440, 120, 10);
  inked(ctx, '#f7f0e2', 4);
  ctx.fillStyle = 'rgba(201, 70, 58, 0.5)';
  for (let i = 0; i < 14; i += 2) ctx.fillRect(420 + i * 32, 520, 32, 120);
  ellipse(ctx, 640, 560, 150, 40);
  inked(ctx, '#e8e2d2', 4);
  ellipse(ctx, 640, 560, 120, 28);
  ctx.strokeStyle = '#b8b09c';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawTurkey(ctx, 640, 584, 3, { face: -1, mood: 'hurt' });
  for (const [px, py] of [[520, 572], [760, 572], [560, 588], [720, 590]]) {
    ellipse(ctx, px, py, 14, 9);
    inked(ctx, '#7fa34a', 2);
  }
}

// The stage art. Each theme paints its own floor (farmyard grass and dirt paths, barn planks and straw, pantry
// flagstones and rugs, kitchen checkerboard), its tall walls in a three-quarter view (hedges and woodpiles, red
// barn boards, jar-laden shelves, enamel counters), its low hop-overs (fences, crates, barrels, chairs), its hiding
// places (hay, flour sacks, the long dinner table under its cloth), mud and gravy, the exit door and its sign, and
// the ovens and knife racks. The floor is painted once per stage into a cached layer; tall things go row by row.

import { TILE } from '../core/config.js';
import { T, tileAt } from '../core/grid.js';
import { createRng, hashSeed } from '../core/rng.js';
import { INK, PAL, ellipse, inked, roundRect, text } from './art.js';

export const WALL_H = 18;

export const THEMES = {
  farmyard: { floor: ['#8fa346', '#86993f', '#97ab4e'], path: '#c39a5f', pathDark: '#a57d47', slow: '#6b4a2b', wallTop: '#5f8a3a', wallFront: '#456b2a', wallStone: '#9c9184', low: '#b0773f', lowDark: '#7d5128', hide: '#e8c35c', hideDark: '#b8902f', door: '#9e3a22', sky: '#f4b770' },
  barn: { floor: ['#b88b57', '#ad8150', '#c19563'], path: '#d8b874', pathDark: '#b8964f', slow: '#6b4a2b', wallTop: '#a5452c', wallFront: '#7e2f1e', wallStone: '#5e2416', low: '#9b6a3a', lowDark: '#6c4524', hide: '#ecc75e', hideDark: '#bb9431', door: '#5b3a1f', sky: '#3d2a1c' },
  pantry: { floor: ['#cdbb9b', '#c3b190', '#d6c5a6'], path: '#8e3b2c', pathDark: '#6d2a20', slow: '#5d2c10', wallTop: '#9a6738', wallFront: '#6e4524', wallStone: '#4b2e17', low: '#8f5d33', lowDark: '#5f3b1e', hide: '#efe6cf', hideDark: '#c9b993', door: '#6e4524', sky: '#2e1f15' },
  kitchen: { floor: ['#efe2c2', '#d3b98c'], path: '#a83c2f', pathDark: '#7c2a21', slow: '#8a5226', wallTop: '#efe8d6', wallFront: '#7d4c2c', wallStone: '#5a3420', low: '#a46a3a', lowDark: '#6f4424', hide: '#f7f0e2', hideDark: '#c9463a', door: '#7d4c2c', sky: '#2c1d14' },
};

const isWallLike = (t) => t === T.WALL || t === T.BLOCK;

/** Paint the stage's floor once: tiles, paths, mud or gravy, the shadows tall walls cast, small dressing. */
export function paintBackdrop(canvas, stage, grid, seed) {
  const ctx = canvas.getContext('2d');
  const theme = THEMES[stage.theme];
  const rng = createRng(hashSeed(seed, 'backdrop', stage.id));
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      const tile = tileAt(grid, c, r);
      const x = c * TILE;
      const y = r * TILE;
      paintFloorTile(ctx, stage.theme, theme, x, y, c, r, rng);
      if (tile === T.PATH || tile === T.EXIT) paintPath(ctx, stage.theme, theme, grid, c, r, rng);
      if (tile === T.SLOW) paintPuddle(ctx, stage.theme, theme, x, y, grid, c, r);
    }
  }
  // soft shadows under walls (cast down and right)
  ctx.fillStyle = 'rgba(40, 20, 8, 0.22)';
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      if (!isWallLike(tileAt(grid, c, r))) continue;
      if (!isWallLike(tileAt(grid, c, r + 1))) ctx.fillRect(c * TILE, (r + 1) * TILE, TILE, 9);
      if (!isWallLike(tileAt(grid, c + 1, r))) ctx.fillRect((c + 1) * TILE, r * TILE - WALL_H + 6, 7, TILE + 4);
    }
  }
}

function paintFloorTile(ctx, name, theme, x, y, c, r, rng) {
  if (name === 'kitchen') {
    ctx.fillStyle = (c + r) % 2 === 0 ? theme.floor[0] : theme.floor[1];
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 2, y + 2, TILE - 4, 3);
    return;
  }
  ctx.fillStyle = theme.floor[(c * 7 + r * 13) % theme.floor.length];
  ctx.fillRect(x, y, TILE, TILE);
  if (name === 'farmyard') {
    for (let i = 0; i < 5; i += 1) {
      const gx = x + rng.range(2, TILE - 2);
      const gy = y + rng.range(4, TILE - 2);
      ctx.strokeStyle = rng.chance(0.5) ? '#6f8530' : '#a9bd5c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + rng.range(-2, 2), gy - rng.range(3, 6));
      ctx.stroke();
    }
    if (rng.chance(0.18)) {
      ctx.fillStyle = rng.pick(['#d9602b', '#e8a33a', '#b8452a']);
      ellipse(ctx, x + rng.range(6, 26), y + rng.range(6, 26), 3.5, 2, rng.range(0, 3));
      ctx.fill();
    }
  } else if (name === 'barn') {
    ctx.fillStyle = 'rgba(60, 32, 12, 0.35)';
    ctx.fillRect(x, y + TILE - 2, TILE, 2);
    if ((c + r * 3) % 4 === 0) ctx.fillRect(x + TILE - 2, y, 2, TILE);
    if (rng.chance(0.35)) {
      ctx.strokeStyle = '#e8c86a';
      ctx.lineWidth = 1.2;
      const sx = x + rng.range(4, 28);
      const sy = y + rng.range(4, 28);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + rng.range(-7, 7), sy + rng.range(-3, 3));
      ctx.stroke();
    }
  } else if (name === 'pantry') {
    ctx.strokeStyle = 'rgba(90, 70, 45, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    if (rng.chance(0.2)) {
      ctx.beginPath();
      ctx.moveTo(x + rng.range(4, 28), y + 4);
      ctx.lineTo(x + rng.range(4, 28), y + rng.range(12, 28));
      ctx.stroke();
    }
  }
}

function paintPath(ctx, name, theme, grid, c, r, rng) {
  const x = c * TILE;
  const y = r * TILE;
  if (name === 'farmyard' || name === 'barn') {
    ctx.fillStyle = theme.path;
    roundRect(ctx, x - 2, y - 2, TILE + 4, TILE + 4, 10);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = theme.pathDark;
      ellipse(ctx, x + rng.range(4, 28), y + rng.range(4, 28), rng.range(1.5, 3), rng.range(1, 2));
      ctx.fill();
    }
  } else {
    ctx.fillStyle = theme.path;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = PAL.mustard;
    ctx.lineWidth = 2;
    const up = tileAt(grid, c, r - 1) === T.PATH;
    const down = tileAt(grid, c, r + 1) === T.PATH;
    const left = tileAt(grid, c - 1, r) === T.PATH;
    const right = tileAt(grid, c + 1, r) === T.PATH;
    ctx.beginPath();
    if (!up) { ctx.moveTo(x, y + 4); ctx.lineTo(x + TILE, y + 4); }
    if (!down) { ctx.moveTo(x, y + TILE - 4); ctx.lineTo(x + TILE, y + TILE - 4); }
    if (!left) { ctx.moveTo(x + 4, y); ctx.lineTo(x + 4, y + TILE); }
    if (!right) { ctx.moveTo(x + TILE - 4, y); ctx.lineTo(x + TILE - 4, y + TILE); }
    ctx.stroke();
  }
}

function paintPuddle(ctx, name, theme, x, y, grid, c, r) {
  const gravy = name === 'kitchen' || name === 'pantry';
  ctx.fillStyle = theme.slow;
  roundRect(ctx, x - 3, y - 3, TILE + 6, TILE + 6, 14);
  ctx.fill();
  ctx.fillStyle = gravy ? 'rgba(255, 210, 140, 0.35)' : 'rgba(255, 255, 255, 0.12)';
  ellipse(ctx, x + 11, y + 10, 6, 3, -0.3);
  ctx.fill();
  if (gravy && (c + r) % 2 === 0) {
    ellipse(ctx, x + 22, y + 20, 3, 2);
    ctx.fill();
  }
}

/** Every tall thing of one row (walls, fences, hiding places, oven bodies), drawn before that row's characters. */
export function drawTallRow(ctx, world, r, t) {
  const { grid, stage } = world;
  const theme = THEMES[stage.theme];
  for (let c = 0; c < grid.cols; c += 1) {
    const tile = tileAt(grid, c, r);
    const x = c * TILE;
    const y = r * TILE;
    if (tile === T.WALL) drawWall(ctx, stage.theme, theme, grid, c, r, x, y);
    else if (tile === T.LOW) drawLow(ctx, stage.theme, theme, grid, c, r, x, y);
    else if (tile === T.HIDE) drawHide(ctx, stage.theme, theme, grid, c, r, x, y, t);
    else if (tile === T.EXIT) drawExit(ctx, world, theme, c, r, x, y, t);
  }
  for (const sign of stage.signs ?? []) if (sign.r === r) drawSignpost(ctx, sign);
  for (const oven of world.ovens) if (oven.r + 1 === r) drawOven(ctx, oven, t);
  for (const rack of world.racks) if (rack.r === r) drawRack(ctx, rack, t);
}

function drawWall(ctx, name, theme, grid, c, r, x, y) {
  const below = tileAt(grid, c, r + 1);
  const border = r === 0 || c === 0 || r === grid.rows - 1 || c === grid.cols - 1;
  const top = r === 0 ? y - 4 : y - WALL_H;
  if (name === 'farmyard') {
    if (border) {
      // hedge on a fieldstone footing
      ctx.fillStyle = theme.wallFront;
      ctx.fillRect(x, top + 6, TILE, TILE + WALL_H - 6);
      for (let i = 0; i < 3; i += 1) {
        ellipse(ctx, x + 6 + i * 10, top + 8 + ((c + i) % 2) * 3, 9, 8);
        inked(ctx, i % 2 ? theme.wallTop : '#6c9a42', 2);
      }
      if (!isWallLike(below)) {
        ctx.fillStyle = theme.wallStone;
        ctx.fillRect(x, y + TILE - 12, TILE, 12);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y + TILE - 12, TILE, 12);
        ctx.beginPath();
        ctx.moveTo(x + (r % 2 ? 10 : 20), y + TILE - 12);
        ctx.lineTo(x + (r % 2 ? 10 : 20), y + TILE);
        ctx.stroke();
      }
    } else {
      // a woodpile: stacked log ends
      ctx.fillStyle = '#6b4424';
      ctx.fillRect(x, top, TILE, TILE + WALL_H);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, top, TILE, TILE + WALL_H);
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          ellipse(ctx, x + 8 + col * 16 + (row % 2) * 4, top + 9 + row * 15, 7, 6.5);
          inked(ctx, '#c79a5c', 2);
          ellipse(ctx, x + 8 + col * 16 + (row % 2) * 4, top + 9 + row * 15, 3, 2.6);
          ctx.strokeStyle = '#8b6234';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    return;
  }
  if (name === 'barn') {
    ctx.fillStyle = theme.wallFront;
    ctx.fillRect(x, top, TILE, TILE + WALL_H);
    ctx.fillStyle = theme.wallTop;
    ctx.fillRect(x, top, TILE, TILE);
    ctx.strokeStyle = 'rgba(40, 12, 6, 0.6)';
    ctx.lineWidth = 2;
    for (let px = x + 8; px < x + TILE; px += 8) {
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, y + TILE);
      ctx.stroke();
    }
    if (!isWallLike(below)) {
      ctx.strokeStyle = '#f0e2c4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + TILE - WALL_H + 4);
      ctx.lineTo(x + TILE, y + TILE - WALL_H + 4);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, top, TILE, TILE + WALL_H);
    return;
  }
  if (name === 'pantry') {
    ctx.fillStyle = theme.wallFront;
    ctx.fillRect(x, top, TILE, TILE + WALL_H);
    ctx.fillStyle = theme.wallTop;
    ctx.fillRect(x, top, TILE, 10);
    // jars and cans on the shelf front
    const jar = ['#c0392b', '#e67e22', '#f1c40f', '#7fa34a', '#8e5aa8'];
    for (let i = 0; i < 3; i += 1) {
      const jx = x + 3 + i * 10;
      const h = 12 + ((c * 3 + i * 5 + r) % 3) * 3;
      roundRect(ctx, jx, y + TILE - 6 - h, 8, h, 2);
      inked(ctx, jar[(c + i * 2 + r) % jar.length], 1.5);
      ctx.fillStyle = '#efe6cf';
      ctx.fillRect(jx + 1, y + TILE - 6 - h + 3, 6, 3);
    }
    ctx.fillStyle = theme.wallStone;
    ctx.fillRect(x, y + TILE - 6, TILE, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, top, TILE, TILE + WALL_H);
    return;
  }
  // kitchen: butcher-block counter tops over sage-green cabinets with brass pulls, joined into runs, a few
  // Thanksgiving things set out on them (a pumpkin pie, a stock pot, cranberry sauce, a bowl of potatoes)
  const wallAt = (dc, dr) => isWallLike(tileAt(grid, c + dc, r + dr));
  ctx.fillStyle = '#6f8a4c';
  ctx.fillRect(x, top, TILE, TILE + WALL_H);
  ctx.fillStyle = '#d39a5b';
  ctx.fillRect(x, top, TILE, TILE - 2);
  ctx.strokeStyle = 'rgba(120, 70, 30, 0.35)';
  ctx.lineWidth = 1;
  for (let gy = top + 6; gy < top + TILE - 4; gy += 7) {
    ctx.beginPath();
    ctx.moveTo(x, gy + ((c * 3) % 4));
    ctx.lineTo(x + TILE, gy + ((c * 3) % 4));
    ctx.stroke();
  }
  if (!wallAt(0, 1)) {
    ctx.fillStyle = '#c9ced4';
    ctx.fillRect(x, top + TILE - 3, TILE, 3);
    roundRect(ctx, x + 3, y + TILE - WALL_H + 3, TILE - 6, WALL_H - 7, 3);
    inked(ctx, '#86a45f', 1.5);
    roundRect(ctx, x + TILE / 2 - 5, y + TILE - WALL_H / 2 - 2, 10, 3, 1.5);
    inked(ctx, PAL.mustard, 1);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (!wallAt(0, -1)) { ctx.moveTo(x, top); ctx.lineTo(x + TILE, top); }
  if (!wallAt(-1, 0)) { ctx.moveTo(x, top); ctx.lineTo(x, y + TILE); }
  if (!wallAt(1, 0)) { ctx.moveTo(x + TILE, top); ctx.lineTo(x + TILE, y + TILE); }
  if (!wallAt(0, 1)) { ctx.moveTo(x, y + TILE); ctx.lineTo(x + TILE, y + TILE); ctx.moveTo(x, top + TILE - 2); ctx.lineTo(x + TILE, top + TILE - 2); }
  ctx.stroke();
  const pick = (c * 7 + r * 13) % 11;
  if (border && (r === 0 || r === grid.rows - 1)) return;
  const px = x + TILE / 2;
  const py = top + TILE / 2 - 2;
  if (pick === 1) {
    ellipse(ctx, px, py + 2, 12, 7);
    inked(ctx, '#c97a2e', 2);
    ellipse(ctx, px, py, 10, 5.5);
    inked(ctx, '#e8892b', 1.5);
  } else if (pick === 4) {
    roundRect(ctx, px - 9, py - 8, 18, 14, 3);
    inked(ctx, '#5b6470', 2);
    ellipse(ctx, px, py - 8, 9, 3);
    inked(ctx, '#7c8692', 1.5);
  } else if (pick === 7) {
    roundRect(ctx, px - 5, py - 9, 10, 13, 2);
    inked(ctx, PAL.cranberry, 1.8);
    ctx.fillStyle = '#efe6cf';
    ctx.fillRect(px - 4, py - 6, 8, 3);
  } else if (pick === 9) {
    ellipse(ctx, px, py + 1, 11, 6);
    inked(ctx, '#e8e2d2', 2);
    for (const [ox, oy] of [[-4, -1], [2, -2], [5, 1], [-1, 2]]) {
      ellipse(ctx, px + ox, py + oy, 3, 2.4);
      inked(ctx, '#c99a5c', 1);
    }
  }
}

function drawLow(ctx, name, theme, grid, c, r, x, y) {
  if (name === 'farmyard') {
    // split-rail fence: posts and two rails joining neighbours
    const left = tileAt(grid, c - 1, r) === T.LOW;
    const right = tileAt(grid, c + 1, r) === T.LOW;
    const up = tileAt(grid, c, r - 1) === T.LOW;
    const down = tileAt(grid, c, r + 1) === T.LOW;
    ctx.lineCap = 'round';
    const rail = (x0, y0, x1, y1) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = theme.low;
      ctx.stroke();
    };
    const cx = x + TILE / 2;
    for (const off of [10, 18]) {
      if (left || !(up || down)) rail(x, y + TILE - off, cx, y + TILE - off);
      if (right || !(up || down)) rail(cx, y + TILE - off, x + TILE, y + TILE - off);
    }
    if (up) rail(cx, y - 6, cx, y + TILE - 10);
    if (down) rail(cx, y + TILE - 10, cx, y + TILE + 12);
    roundRect(ctx, cx - 4, y + TILE - 26, 8, 24, 2);
    inked(ctx, theme.lowDark, 2.2);
    return;
  }
  if (name === 'barn') {
    // wooden crate
    roundRect(ctx, x + 2, y + 2 - 10, TILE - 4, TILE - 2, 3);
    inked(ctx, theme.low, 2.5);
    ctx.strokeStyle = theme.lowDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 6);
    ctx.lineTo(x + TILE - 4, y + TILE - 4);
    ctx.moveTo(x + TILE - 4, y - 6);
    ctx.lineTo(x + 4, y + TILE - 4);
    ctx.stroke();
    return;
  }
  if (name === 'pantry') {
    // barrel
    ellipse(ctx, x + TILE / 2, y + TILE / 2 - 4, 13, 15);
    inked(ctx, theme.low, 2.5);
    ctx.strokeStyle = '#3d2a1c';
    ctx.lineWidth = 2.4;
    for (const dy of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(x + 4, y + TILE / 2 - 4 + dy);
      ctx.lineTo(x + TILE - 4, y + TILE / 2 - 4 + dy);
      ctx.stroke();
    }
    ellipse(ctx, x + TILE / 2, y + 2, 11, 4);
    inked(ctx, '#b27a46', 2);
    return;
  }
  // kitchen chair: seat and ladder back
  roundRect(ctx, x + 5, y + 8, TILE - 10, 12, 3);
  inked(ctx, theme.low, 2.4);
  roundRect(ctx, x + 6, y - 10, TILE - 12, 18, 3);
  inked(ctx, theme.lowDark, 2.4);
  ctx.strokeStyle = theme.low;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 9, y - 4);
  ctx.lineTo(x + TILE - 9, y - 4);
  ctx.moveTo(x + 9, y + 2);
  ctx.lineTo(x + TILE - 9, y + 2);
  ctx.stroke();
}

function drawHide(ctx, name, theme, grid, c, r, x, y, t) {
  if (name === 'kitchen') {
    drawTableTile(ctx, theme, grid, c, r, x, y);
    return;
  }
  if (name === 'pantry') {
    // two plump flour sacks
    for (const [sx, sy] of [[x + 9, y + 18], [x + 23, y + 14]]) {
      ellipse(ctx, sx, sy, 10, 12);
      inked(ctx, theme.hide, 2.4);
      ctx.fillStyle = theme.hideDark;
      ctx.fillRect(sx - 4, sy - 13, 8, 4);
      text(ctx, 'F', sx, sy + 4, { size: 10, weight: 900, color: '#9b8a68', align: 'center' });
    }
    return;
  }
  // a mound of hay, bristling
  const wob = ((c * 5 + r * 3) % 4) - 2;
  ctx.beginPath();
  ctx.moveTo(x - 3, y + TILE);
  ctx.quadraticCurveTo(x - 2, y - 6 + wob, x + TILE / 2, y - 10 + wob);
  ctx.quadraticCurveTo(x + TILE + 2, y - 6 - wob, x + TILE + 3, y + TILE);
  ctx.closePath();
  inked(ctx, theme.hide, 2.6);
  ctx.strokeStyle = theme.hideDark;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i += 1) {
    const sx = x + 3 + i * 4.3;
    ctx.beginPath();
    ctx.moveTo(sx, y + TILE - 2);
    ctx.lineTo(sx + ((i % 3) - 1) * 3, y + 2 + ((i * 7) % 9) + wob);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff2b0';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 4 + wob);
  ctx.lineTo(x + 14, y - 3 + wob);
  ctx.stroke();
}

/** One tile of the long dinner table: a red gingham cloth hanging to the floor, plates and the empty platter. */
function drawTableTile(ctx, theme, grid, c, r, x, y) {
  const up = tileAt(grid, c, r - 1) === T.HIDE;
  const down = tileAt(grid, c, r + 1) === T.HIDE;
  const left = tileAt(grid, c - 1, r) === T.HIDE;
  const right = tileAt(grid, c + 1, r) === T.HIDE;
  const top = y - 14;
  ctx.fillStyle = theme.hide;
  ctx.fillRect(x, top, TILE, TILE);
  ctx.fillStyle = 'rgba(201, 70, 58, 0.55)';
  for (let i = 0; i < 4; i += 1) {
    if ((c + i) % 2 === 0) ctx.fillRect(x + i * 8, top, 8, TILE);
    if ((r * 4 + i) % 2 === 0) ctx.fillRect(x, top + i * 8, TILE, 8);
  }
  if (!down) {
    ctx.fillStyle = theme.hideDark;
    ctx.fillRect(x, top + TILE, TILE, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 4; i += 1) {
      ctx.moveTo(x + i * 8, top + TILE);
      ctx.lineTo(x + i * 8 + 2, top + TILE + 14);
    }
    ctx.stroke();
    ctx.fillStyle = PAL.cream;
    for (let i = 0; i < 4; i += 1) {
      ellipse(ctx, x + 4 + i * 8, top + TILE + 14, 3, 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (!up) { ctx.moveTo(x, top); ctx.lineTo(x + TILE, top); }
  if (!left) { ctx.moveTo(x, top); ctx.lineTo(x, top + TILE + (down ? 0 : 14)); }
  if (!right) { ctx.moveTo(x + TILE, top); ctx.lineTo(x + TILE, top + TILE + (down ? 0 : 14)); }
  if (!down) { ctx.moveTo(x, top + TILE + 14); ctx.lineTo(x + TILE, top + TILE + 14); }
  ctx.stroke();
  // place settings along the long edges, the empty platter in the middle
  if (!up && c % 3 === 0) {
    ellipse(ctx, x + 16, top + 11, 9, 6);
    inked(ctx, '#ffffff', 2);
    ellipse(ctx, x + 16, top + 11, 5, 3.2);
    ctx.strokeStyle = '#7ea6c4';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  if (up && down && (c === 14 || c === 15)) {
    if (c === 14) {
      ellipse(ctx, x + TILE, top + 16, 26, 14);
      inked(ctx, '#e8e2d2', 2.5);
      ellipse(ctx, x + TILE, top + 16, 19, 9);
      ctx.strokeStyle = '#b8b09c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, 'RESERVED', x + TILE, top + 13, { size: 8, weight: 900, color: PAL.cranberry, align: 'center' });
      text(ctx, 'FOR TOM', x + TILE, top + 22, { size: 8, weight: 900, color: PAL.cranberry, align: 'center' });
    }
  }
}

function drawExit(ctx, world, theme, c, r, x, y, t) {
  const grid = world.grid;
  const open = world.exitOpen;
  const exits = grid.exits;
  const first = exits[0];
  const horizontal = exits.length > 1 && exits[1].r === first.r;
  const isFirst = c === first.c && r === first.r;
  const top = y - WALL_H;
  ctx.fillStyle = open ? '#ffe9a8' : '#3a2418';
  ctx.fillRect(x, top, TILE, TILE + WALL_H);
  if (open) {
    ctx.fillStyle = `rgba(255, 210, 90, ${0.35 + Math.sin(t * 6) * 0.15})`;
    ctx.fillRect(x - 4, top - 4, TILE + 8, TILE + WALL_H + 8);
  } else {
    ctx.fillStyle = theme.door;
    ctx.fillRect(x + 2, top + 2, TILE - 4, TILE + WALL_H - 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let px = x + 8; px < x + TILE; px += 8) {
      ctx.beginPath();
      ctx.moveTo(px, top + 2);
      ctx.lineTo(px, y + TILE - 2);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, top, TILE, TILE + WALL_H);
  if (!isFirst) return;
  // sign and lock, centred on the doorway
  const span = horizontal ? TILE * exits.length : TILE;
  const cx = horizontal ? x + span / 2 : x + TILE / 2;
  const cy = horizontal ? (r === 0 ? y + TILE + 18 : top - 20) : y + (TILE * exits.length) / 2 - WALL_H / 2;
  const signX = horizontal ? cx : c === 0 ? x + TILE + 34 : x - 40;
  const label = world.stage.exitSign;
  ctx.save();
  ctx.font = `900 14px ${'"Rockwell", "Bitstream Charter", "DejaVu Serif", Georgia, serif'}`;
  const w = Math.max(60, ctx.measureText(label).width + 22);
  roundRect(ctx, signX - w / 2, cy - 13, w, 24, 5);
  inked(ctx, open ? PAL.mustard : PAL.parchment, 2.5);
  text(ctx, label, signX, cy + 1, { size: 14, weight: 900, face: 'display', color: INK, align: 'center', baseline: 'middle' });
  if (!open) {
    const lx = signX + w / 2 + 2;
    roundRect(ctx, lx, cy - 7, 14, 12, 3);
    inked(ctx, PAL.mustard, 2);
    ctx.beginPath();
    ctx.arc(lx + 7, cy - 7, 4.5, Math.PI, 0);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else {
    const bounce = Math.sin(t * 7) * 4;
    const ay = horizontal ? (r === 0 ? cy + 26 + bounce : cy - 26 - bounce) : cy;
    const ax = horizontal ? cx : c === 0 ? signX + w / 2 + 16 + bounce : signX - w / 2 - 16 - bounce;
    ctx.beginPath();
    if (horizontal && r === 0) { ctx.moveTo(ax, ay - 12); ctx.lineTo(ax - 10, ay); ctx.lineTo(ax + 10, ay); }
    else if (horizontal) { ctx.moveTo(ax, ay + 12); ctx.lineTo(ax - 10, ay); ctx.lineTo(ax + 10, ay); }
    else if (c === 0) { ctx.moveTo(ax - 12, ay); ctx.lineTo(ax, ay - 10); ctx.lineTo(ax, ay + 10); }
    else { ctx.moveTo(ax + 12, ay); ctx.lineTo(ax, ay - 10); ctx.lineTo(ax, ay + 10); }
    ctx.closePath();
    inked(ctx, PAL.gold, 2.5);
  }
  ctx.restore();
}

/** A hand-painted wooden signpost with a two-line tip, planted on the stage for first-time players. */
function drawSignpost(ctx, sign) {
  const x = sign.c * TILE + TILE / 2;
  const y = sign.r * TILE + TILE - 4;
  roundRect(ctx, x - 3, y - 34, 6, 34, 2);
  inked(ctx, '#7d5128', 2);
  ctx.save();
  ctx.translate(x, y - 46);
  ctx.rotate(-0.04);
  roundRect(ctx, -46, -16, 92, 32, 4);
  inked(ctx, '#c99a5c', 2.5);
  text(ctx, sign.lines[0], 0, -4, { size: 10.5, weight: 900, color: INK, align: 'center', baseline: 'middle' });
  text(ctx, sign.lines[1], 0, 8, { size: 10.5, weight: 900, color: PAL.cranberry, align: 'center', baseline: 'middle' });
  ctx.restore();
}

/** An oven: brick dome (farmyard), pot-belly stove (barn) or cast-iron range (house), glowing by its phase. */
export function drawOven(ctx, oven, t) {
  const x = oven.c * TILE;
  const y = oven.r * TILE;
  const glow = oven.phase === 'off' ? 0 : oven.phase === 'warn' ? 0.55 + Math.sin(oven.t * 40) * 0.25 : oven.phase === 'blast' ? 1 : 0.25;
  const shake = oven.phase === 'warn' ? Math.sin(oven.t * 60) * 1.5 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  const door = (dx, dy, w, h) => {
    roundRect(ctx, dx, dy, w, h, 5);
    inked(ctx, '#1d120c', 2.5);
    roundRect(ctx, dx + 3, dy + 3, w - 6, h - 6, 3);
    ctx.fillStyle = glow > 0 ? `rgba(255, ${Math.round(140 + 90 * glow)}, 40, ${0.25 + glow * 0.75})` : '#2a1a12';
    ctx.fill();
  };
  if (oven.kind === 'brick') {
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 2 * TILE);
    ctx.lineTo(x + 2, y + 10);
    ctx.quadraticCurveTo(x + TILE, y - 34, x + 2 * TILE - 2, y + 10);
    ctx.lineTo(x + 2 * TILE - 2, y + 2 * TILE);
    ctx.closePath();
    inked(ctx, '#b4553a', 3);
    ctx.strokeStyle = 'rgba(60, 20, 10, 0.5)';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 5; row += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 12 + row * 10);
      ctx.lineTo(x + 2 * TILE - 4, y + 12 + row * 10);
      ctx.stroke();
    }
    roundRect(ctx, x + 22, y - 32, 12, 18, 2);
    inked(ctx, '#8f3f2a', 2.5);
    door(x + 14, y + 26, 36, 30);
  } else if (oven.kind === 'potbelly') {
    roundRect(ctx, x + 27, y - 40, 10, 30, 2);
    inked(ctx, '#2b2b30', 2.5);
    ellipse(ctx, x + TILE, y + 30, 27, 30);
    inked(ctx, '#34343b', 3);
    ellipse(ctx, x + TILE, y + 2, 20, 6);
    inked(ctx, '#45454d', 2.5);
    door(x + 17, y + 26, 30, 24);
    roundRect(ctx, x + 10, y + 56, 44, 8, 3);
    inked(ctx, '#2b2b30', 2.5);
  } else {
    roundRect(ctx, x, y - 20, 2 * TILE, 2 * TILE + 20, 6);
    inked(ctx, '#2f2f36', 3);
    ctx.fillStyle = '#4a4a52';
    ctx.fillRect(x + 4, y - 16, 2 * TILE - 8, 14);
    for (const bx of [x + 16, x + 48]) {
      ellipse(ctx, bx, y - 9, 9, 4);
      inked(ctx, '#1d1d22', 2);
    }
    for (let i = 0; i < 3; i += 1) {
      ellipse(ctx, x + 14 + i * 18, y + 6, 4, 4);
      inked(ctx, oven.off && i === 1 ? '#555' : PAL.mustard, 1.6);
    }
    door(x + 8, y + 16, 2 * TILE - 16, 34);
    ctx.fillStyle = '#c9c9cf';
    ctx.fillRect(x + 14, y + 14, 2 * TILE - 28, 3);
  }
  if (oven.phase === 'warn') {
    text(ctx, '!', x + TILE, y - 48, { size: 26, weight: 900, color: PAL.gold, align: 'center', stroke: INK, sw: 5 });
  }
  if (oven.phase === 'off') {
    text(ctx, 'OFF', x + TILE, y + 12, { size: 13, weight: 900, color: PAL.cream, align: 'center', stroke: INK, sw: 4 });
  }
  ctx.restore();
}

/** A wall knife rack: a walnut block with knife handles, its blade glinting just before it fires. */
export function drawRack(ctx, rack, t) {
  const x = rack.c * TILE + TILE / 2;
  const y = rack.r * TILE + TILE / 2 - WALL_H / 2;
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, -12, -14, 24, 26, 4);
  inked(ctx, '#5a3418', 2.5);
  for (let i = 0; i < 3; i += 1) {
    roundRect(ctx, -9 + i * 7, -20, 4, 9, 2);
    inked(ctx, '#2b1a10', 1.4);
  }
  if (rack.warn) {
    const a = 0.5 + Math.sin(t * 30) * 0.5;
    ctx.fillStyle = `rgba(255, 255, 210, ${a})`;
    ellipse(ctx, rack.dx * 14, rack.dy * 14, 9, 9);
    ctx.fill();
    text(ctx, '!', rack.dx * 26, rack.dy * 26 + 7, { size: 20, weight: 900, color: PAL.gold, align: 'center', stroke: INK, sw: 4 });
  }
  ctx.restore();
}

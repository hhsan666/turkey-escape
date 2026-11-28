// The look shared by every drawing: a harvest palette of pumpkin, cranberry, mustard, barn red and walnut brown,
// thick walnut ink outlines, two type faces (a slab serif for signs and titles, a heavy sans for the HUD), and the
// helpers that draw outlined shapes, wooden and parchment panels, ribbons and outlined text.

export const INK = '#2a170d';

export const PAL = {
  ink: INK,
  cream: '#fff4dc',
  parchment: '#f6e6bf',
  parchmentDark: '#e2c98f',
  walnut: '#5a3418',
  walnutDark: '#3b2010',
  wood: '#8a5428',
  woodLight: '#b07a43',
  pumpkin: '#e8772a',
  pumpkinDark: '#b8521b',
  cranberry: '#b3263a',
  cranberryDark: '#7c1426',
  mustard: '#e9b23a',
  gold: '#ffd24a',
  sage: '#7f9a4a',
  moss: '#5b7432',
  sky: '#f3b169',
  dusk: '#5b3a5e',
  denim: '#3d5f92',
  steel: '#d9e1e8',
  calm: '#79b04a',
  warn: '#f2c12e',
  alert: '#e5482f',
  blue: '#5fb4e6',
};

export const FONT = {
  display: '"Rockwell", "Roboto Slab", "Bitstream Charter", "Charter", "DejaVu Serif", Georgia, serif',
  ui: '"Inter", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
};

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}

/** Fill the current path, then outline it in ink. */
export function inked(ctx, fill, width = 3, stroke = INK) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (width > 0) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function shadowBlob(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.fillStyle = `rgba(40, 20, 8, ${alpha})`;
  ellipse(ctx, x, y, rx, ry);
  ctx.fill();
}

/**
 * Outlined text: `size` px, `weight`, `face` display or ui, `color`, an ink `stroke` of `sw` px drawn under the fill,
 * `align` and `baseline`, an optional drop `shadow` offset, and `maxWidth` to squeeze long strings.
 */
export function text(ctx, str, x, y, opts = {}) {
  const { size = 18, weight = 800, face = 'ui', color = PAL.cream, stroke = INK, sw = 0, align = 'left', baseline = 'alphabetic', shadow = 0, maxWidth, italic = false } = opts;
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT[face]}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.fillStyle = 'rgba(30, 14, 6, 0.55)';
    ctx.fillText(str, x + shadow, y + shadow, maxWidth);
  }
  if (sw > 0) {
    ctx.lineWidth = sw;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y, maxWidth);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y, maxWidth);
}

export function textWidth(ctx, str, size, weight = 800, face = 'ui') {
  ctx.font = `${weight} ${size}px ${FONT[face]}`;
  return ctx.measureText(str).width;
}

/** A wooden board panel with plank lines and corner nails. */
export function woodPanel(ctx, x, y, w, h, opts = {}) {
  const { fill = PAL.wood, light = PAL.woodLight, planks = true, r = 10 } = opts;
  roundRect(ctx, x, y, w, h, r);
  inked(ctx, fill, 4);
  ctx.save();
  roundRect(ctx, x + 2, y + 2, w - 4, h - 4, r - 2);
  ctx.clip();
  if (planks) {
    ctx.strokeStyle = 'rgba(42, 23, 13, 0.35)';
    ctx.lineWidth = 2;
    for (let py = y + 22; py < y + h; py += 22) {
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
    }
  }
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x, y, w, 5);
  ctx.globalAlpha = 1;
  ctx.restore();
  for (const [nx, ny] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
    ellipse(ctx, nx, ny, 2.6, 2.6);
    inked(ctx, '#d8c08a', 1.5);
  }
}

/** A parchment card with a darker rim. */
export function paperPanel(ctx, x, y, w, h, opts = {}) {
  const { fill = PAL.parchment, r = 10, width = 4 } = opts;
  roundRect(ctx, x, y, w, h, r);
  inked(ctx, fill, width);
  ctx.save();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(2, r - 4));
  ctx.strokeStyle = 'rgba(160, 110, 50, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.restore();
}

/** A ribbon banner with forked tails, its label centred. */
export function ribbon(ctx, x, y, w, h, label, opts = {}) {
  const { fill = PAL.cranberry, dark = PAL.cranberryDark, size = 22, color = PAL.cream } = opts;
  const tail = h * 0.7;
  for (const side of [-1, 1]) {
    const ex = side < 0 ? x - tail : x + w + tail;
    const bx = side < 0 ? x + 10 : x + w - 10;
    ctx.beginPath();
    ctx.moveTo(bx, y + 8);
    ctx.lineTo(ex, y + 8);
    ctx.lineTo(ex + side * -12, y + 8 + h / 2);
    ctx.lineTo(ex, y + h + 8);
    ctx.lineTo(bx, y + h + 8);
    ctx.closePath();
    inked(ctx, dark, 3);
  }
  roundRect(ctx, x, y, w, h, 4);
  inked(ctx, fill, 3);
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, weight: 900, face: 'display', color, align: 'center', baseline: 'middle', stroke: INK, sw: 4 });
}

/** A key cap with its label, for the controls bar and help. Returns its width. */
export function keyCap(ctx, label, x, y, h = 24) {
  const w = Math.max(h, textWidth(ctx, label, 13, 900) + 14);
  roundRect(ctx, x, y, w, h, 5);
  inked(ctx, PAL.cream, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x + 2, y + h - 6, w - 4, 4);
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size: 13, weight: 900, color: INK, align: 'center', baseline: 'middle' });
  return w;
}

export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));

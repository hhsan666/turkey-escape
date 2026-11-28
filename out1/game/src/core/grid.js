// The stage grid: parsing a stage's ASCII map into tiles, and the questions the world asks of it, namely who may
// stand where (box collision with wall sliding), who can see whom (line of sight and vision rays) and how Farmer
// Clem walks from here to there (A* over the tiles). Coordinates are field pixels, 0..960 by 0..704.

import { GRID, TILE } from './config.js';

export const T = { FLOOR: 0, PATH: 1, WALL: 2, LOW: 3, HIDE: 4, SLOW: 5, EXIT: 6, BLOCK: 7 };

const MAP_CHARS = { '.': T.FLOOR, ',': T.PATH, '#': T.WALL, '=': T.LOW, h: T.HIDE, '~': T.SLOW, E: T.EXIT, S: T.FLOOR, F: T.FLOOR };

/** A stage map (GRID.rows strings of GRID.cols characters) as a grid with the turkey's and the farmer's starts. */
export function parseMap(lines) {
  if (lines.length !== GRID.rows) throw new Error(`a stage map has ${GRID.rows} rows, not ${lines.length}`);
  const tiles = new Uint8Array(GRID.cols * GRID.rows);
  const grid = { cols: GRID.cols, rows: GRID.rows, tiles, spawn: null, farmerSpawn: null, exits: [] };
  lines.forEach((line, r) => {
    if (line.length !== GRID.cols) throw new Error(`stage map row ${r} has ${line.length} columns, not ${GRID.cols}`);
    for (let c = 0; c < GRID.cols; c += 1) {
      const ch = line[c];
      const tile = MAP_CHARS[ch];
      if (tile === undefined) throw new Error(`stage map row ${r} col ${c}: unknown tile '${ch}'`);
      tiles[r * GRID.cols + c] = tile;
      if (ch === 'S') grid.spawn = tileCenter(c, r);
      if (ch === 'F') grid.farmerSpawn = tileCenter(c, r);
      if (ch === 'E') grid.exits.push({ c, r });
    }
  });
  if (!grid.spawn || !grid.farmerSpawn || grid.exits.length === 0) throw new Error('a stage map needs S, F and E');
  return grid;
}

export const tileCenter = (c, r) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 });
export const toTile = (v) => Math.floor(v / TILE);

export function tileAt(grid, c, r) {
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return T.WALL;
  return grid.tiles[r * grid.cols + c];
}

export function setTile(grid, c, r, tile) {
  if (c >= 0 && r >= 0 && c < grid.cols && r < grid.rows) grid.tiles[r * grid.cols + c] = tile;
}

export const tileAtPoint = (grid, x, y) => tileAt(grid, toTile(x), toTile(y));
export const isSolid = (tile, hopping) => tile === T.WALL || tile === T.BLOCK || (tile === T.LOW && !hopping);
export const blocksSight = (tile) => tile === T.WALL || tile === T.BLOCK;

/** Whether a box of half-size `half` centred on (x, y) overlaps a tile it may not stand on. */
export function boxHitsSolid(grid, x, y, half, hopping) {
  const c0 = toTile(x - half);
  const c1 = toTile(x + half - 0.01);
  const r0 = toTile(y - half);
  const r1 = toTile(y + half - 0.01);
  for (let r = r0; r <= r1; r += 1) {
    for (let c = c0; c <= c1; c += 1) if (isSolid(tileAt(grid, c, r), hopping)) return true;
  }
  return false;
}

/**
 * Move a body by (dx, dy), one axis at a time in steps of at most 6 px, sliding along walls and nudging round
 * corners it clips by a few pixels, so a turkey never snags on a fence post. Returns which axes were blocked.
 */
export function moveBody(grid, body, dx, dy, half, hopping) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
  const sx = dx / steps;
  const sy = dy / steps;
  let blockedX = false;
  let blockedY = false;
  for (let i = 0; i < steps; i += 1) {
    if (sx !== 0) {
      if (!boxHitsSolid(grid, body.x + sx, body.y, half, hopping)) body.x += sx;
      else if (sy === 0 && nudge(grid, body, sx, 0, half, hopping)) body.x += sx;
      else blockedX = true;
    }
    if (sy !== 0) {
      if (!boxHitsSolid(grid, body.x, body.y + sy, half, hopping)) body.y += sy;
      else if (sx === 0 && nudge(grid, body, 0, sy, half, hopping)) body.y += sy;
      else blockedY = true;
    }
  }
  return { blockedX, blockedY };
}

/** Slide a blocked body up to 9 px sideways when that frees its way, as players expect at corners. */
function nudge(grid, body, sx, sy, half, hopping) {
  for (let off = 1; off <= 9; off += 1) {
    for (const sign of [-1, 1]) {
      const ox = sy !== 0 ? off * sign : 0;
      const oy = sx !== 0 ? off * sign : 0;
      if (!boxHitsSolid(grid, body.x + ox, body.y + oy, half, hopping) && !boxHitsSolid(grid, body.x + ox + sx, body.y + oy + sy, half, hopping)) {
        body.x += Math.sign(ox) * Math.min(2, off);
        body.y += Math.sign(oy) * Math.min(2, off);
        return !boxHitsSolid(grid, body.x + sx, body.y + sy, half, hopping);
      }
    }
  }
  return false;
}

/** Whether nothing tall stands between two points (sampled every 6 px). */
export function lineOfSight(grid, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const n = Math.ceil(Math.hypot(dx, dy) / 6);
  for (let i = 1; i < n; i += 1) {
    if (blocksSight(tileAtPoint(grid, x0 + (dx * i) / n, y0 + (dy * i) / n))) return false;
  }
  return true;
}

/** How far a sight ray from (x, y) at `angle` travels before a tall tile stops it, up to `maxDist`. */
export function castRay(grid, x, y, angle, maxDist) {
  const cx = Math.cos(angle);
  const cy = Math.sin(angle);
  for (let d = 6; d < maxDist; d += 6) {
    if (blocksSight(tileAtPoint(grid, x + cx * d, y + cy * d))) return d;
  }
  return maxDist;
}

/** Every hiding tile within `radius` tiles of a point, nearest first. */
export function hideTilesNear(grid, x, y, radius) {
  const found = [];
  const c0 = toTile(x);
  const r0 = toTile(y);
  for (let r = r0 - radius; r <= r0 + radius; r += 1) {
    for (let c = c0 - radius; c <= c0 + radius; c += 1) {
      if (tileAt(grid, c, r) === T.HIDE) found.push({ c, r, d: Math.hypot(c - c0, r - r0) });
    }
  }
  return found.sort((a, b) => a.d - b.d || a.r - b.r || a.c - b.c);
}

/** The nearest tile the farmer may walk on, by breadth-first search from (c, r). */
export function nearestWalkable(grid, c, r) {
  if (walkableForFarmer(tileAt(grid, c, r))) return { c, r };
  const seen = new Set([r * grid.cols + c]);
  const queue = [{ c, r }];
  while (queue.length > 0) {
    const at = queue.shift();
    for (const [dc, dr] of NEIGHBOURS4) {
      const nc = at.c + dc;
      const nr = at.r + dr;
      if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
      const key = nr * grid.cols + nc;
      if (seen.has(key)) continue;
      seen.add(key);
      if (walkableForFarmer(tileAt(grid, nc, nr))) return { c: nc, r: nr };
      queue.push({ c: nc, r: nr });
    }
  }
  return { c, r };
}

const NEIGHBOURS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NEIGHBOURS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export const walkableForFarmer = (tile) => tile !== T.WALL && tile !== T.BLOCK && tile !== T.LOW;

/** A small binary heap of [priority, value] pairs for the path search. */
function createHeap() {
  const items = [];
  return {
    get size() {
      return items.length;
    },
    push(priority, value) {
      items.push([priority, value]);
      let i = items.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (items[p][0] <= items[i][0]) break;
        [items[p], items[i]] = [items[i], items[p]];
        i = p;
      }
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length > 0) {
        items[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1;
          const r = l + 1;
          let m = i;
          if (l < items.length && items[l][0] < items[m][0]) m = l;
          if (r < items.length && items[r][0] < items[m][0]) m = r;
          if (m === i) break;
          [items[m], items[i]] = [items[i], items[m]];
          i = m;
        }
      }
      return top[1];
    },
  };
}

/**
 * Farmer Clem's route from one tile to another: A* over 8 neighbours, never cutting a corner past a wall, with
 * mud and gravy costing more so he skirts them. Returns the tiles after the start, the goal last, or null.
 */
export function findPath(grid, sc, sr, tc, tr) {
  const cols = grid.cols;
  const total = cols * grid.rows;
  const start = sr * cols + sc;
  const goal = tr * cols + tc;
  if (start === goal) return [];
  const g = new Float32Array(total).fill(Infinity);
  const from = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const heap = createHeap();
  const h = (c, r) => Math.hypot(c - tc, r - tr);
  g[start] = 0;
  heap.push(h(sc, sr), start);
  while (heap.size > 0) {
    const at = heap.pop();
    if (closed[at]) continue;
    if (at === goal) break;
    closed[at] = 1;
    const c = at % cols;
    const r = (at - c) / cols;
    for (const [dc, dr] of NEIGHBOURS8) {
      const nc = c + dc;
      const nr = r + dr;
      const tile = tileAt(grid, nc, nr);
      if (!walkableForFarmer(tile)) continue;
      if (dc !== 0 && dr !== 0 && (!walkableForFarmer(tileAt(grid, c + dc, r)) || !walkableForFarmer(tileAt(grid, c, r + dr)))) continue;
      const next = nr * cols + nc;
      if (closed[next]) continue;
      const step = (dc !== 0 && dr !== 0 ? Math.SQRT2 : 1) * (tile === T.SLOW ? 2.5 : 1);
      const cost = g[at] + step;
      if (cost < g[next]) {
        g[next] = cost;
        from[next] = at;
        heap.push(cost + h(nc, nr), next);
      }
    }
  }
  if (from[goal] === -1) return null;
  const path = [];
  for (let at = goal; at !== start; at = from[at]) path.push({ c: at % cols, r: Math.floor(at / cols) });
  return path.reverse();
}

// Particles as world state, stepped with the simulation and seeded like it, so a screenshot replays exactly:
// feathers when Tom is hit, smoke and flame licks from the ovens, sparks off knives, dust from dashes, falling
// autumn leaves in the farmyard, hay motes in the barn, steam in the kitchen, stars for objectives.

const KINDS = {
  feather: { life: [0.9, 1.6], speed: [60, 190], gravity: 60, drag: 2.2, size: [5, 9] },
  smoke: { life: [0.9, 1.6], speed: [10, 40], gravity: -40, drag: 1.2, size: [7, 14] },
  flame: { life: [0.25, 0.5], speed: [20, 70], gravity: -60, drag: 3, size: [6, 12] },
  spark: { life: [0.2, 0.45], speed: [80, 220], gravity: 300, drag: 1, size: [2, 3] },
  dust: { life: [0.3, 0.6], speed: [20, 70], gravity: -10, drag: 3, size: [4, 8] },
  leaf: { life: [5, 8], speed: [8, 24], gravity: 14, drag: 0.2, size: [5, 8] },
  mote: { life: [3, 5], speed: [4, 12], gravity: 2, drag: 0.1, size: [1.5, 3] },
  steam: { life: [1.2, 2], speed: [6, 18], gravity: -26, drag: 0.6, size: [8, 16] },
  star: { life: [0.5, 0.9], speed: [60, 160], gravity: 0, drag: 3, size: [4, 7] },
  corn: { life: [0.4, 0.7], speed: [40, 120], gravity: 260, drag: 1, size: [3, 4] },
};

export const LEAF_COLORS = ['#d9602b', '#e8a33a', '#b8452a', '#c98a2e', '#8f3a1e'];

export function spawnParticles(world, kind, x, y, count, area) {
  const def = KINDS[kind];
  const rng = world.fxRng;
  for (let i = 0; i < count; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const s = rng.range(def.speed[0], def.speed[1]);
    const px = area ? rng.range(area.x, area.x + area.w) : x;
    const py = area ? rng.range(area.y, area.y + area.h) : y;
    world.particles.push({
      kind,
      x: px,
      y: py,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - (kind === 'feather' ? 60 : 0),
      t: 0,
      life: rng.range(def.life[0], def.life[1]),
      size: rng.range(def.size[0], def.size[1]),
      rot: rng.range(0, Math.PI * 2),
      vr: rng.range(-6, 6),
      tint: rng.int(0, 4),
    });
  }
  if (world.particles.length > 420) world.particles.splice(0, world.particles.length - 420);
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    const def = KINDS[p.kind];
    p.t += dt;
    p.vx -= p.vx * def.drag * dt;
    p.vy -= p.vy * def.drag * dt;
    p.vy += def.gravity * dt;
    if (p.kind === 'leaf') p.vx += Math.sin(p.t * 2 + p.rot) * 12 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);
}

/** The stage's weather: leaves drift in the farmyard, motes in the barn, steam over the kitchen stove. */
export function ambientParticles(world, dt) {
  const rng = world.fxRng;
  const theme = world.stage.theme;
  if (theme === 'farmyard' && rng.chance(dt * 2.2)) spawnParticles(world, 'leaf', rng.range(0, 960), -8, 1);
  if (theme === 'barn' && rng.chance(dt * 3)) spawnParticles(world, 'mote', rng.range(0, 960), rng.range(0, 704), 1);
  if ((theme === 'kitchen' || theme === 'pantry') && rng.chance(dt * 1.6)) {
    const oven = world.ovens.length > 0 ? rng.pick(world.ovens) : null;
    if (oven && !oven.off) spawnParticles(world, 'steam', oven.x + rng.range(-20, 20), oven.y - 34, 1);
  }
}

// Composes one frame of play: the cached floor, Clem's cone and plans, the pickups, then walls, props and
// characters row by row so they overlap the right way in the three-quarter view, then flames, knives, particles,
// bubbles and popups, the hit flash, and the HUD around the field.

import { FIELD, VIEW } from '../core/config.js';
import { isHunting } from '../world/farmer.js';
import { CAMERA_ZOOM } from '../world/world.js';
import { drawChaser, drawTurkey } from './characters.js';
import { drawFlames, drawFlash, drawKnives, drawParticles, drawPopups } from './effects.js';
import { drawControlsBar, drawSidebar, drawTopBar } from './hud.js';
import { drawDecoy, drawGoal, drawKernel, drawPowerup, drawSlick } from './items.js';
import { drawAimLine, drawChaserSpeech, drawIntentRoute, drawIntentTag, drawSpottedAlarm, drawTurkeyTags, drawVisionCone, labelLifts } from './overlays.js';
import { paintBackdrop, drawTallRow } from './scene.js';

const ACTOR_SCALE = 1.3;
/** Tom is drawn a little larger than the farmers' scale so the hero reads first; his body for collisions is unchanged. */
const TOM_SCALE = 1.5;

/** A per-stage cache of the painted floor. */
export function createStageView(world, makeCanvas) {
  const canvas = makeCanvas(FIELD.width, FIELD.height);
  paintBackdrop(canvas, world.stage, world.grid, world.session.seed);
  return { canvas };
}

function turkeyMood(world) {
  const t = world.turkey;
  if (t.hurtT > 0) return 'hurt';
  if (t.hidden) return 'smug';
  for (const ch of world.chasers) if (isHunting(ch) && Math.hypot(ch.x - t.x, ch.y - t.y) < 260) return 'scared';
  return 'calm';
}

export function drawPlayFrame(ctx, view, world, t) {
  ctx.save();
  const shake = world.shake;
  const sx = shake > 0 ? Math.sin(world.time * 97) * shake * 0.6 : 0;
  const sy = shake > 0 ? Math.cos(world.time * 83) * shake * 0.6 : 0;
  ctx.translate(FIELD.x, FIELD.y);
  ctx.beginPath();
  ctx.rect(0, 0, FIELD.width, FIELD.height);
  ctx.clip();
  ctx.fillStyle = '#2a170d';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.translate(FIELD.width / 2 + sx, FIELD.height / 2 + sy);
  ctx.scale(CAMERA_ZOOM, CAMERA_ZOOM);
  ctx.translate(-world.camera.x, -world.camera.y);
  ctx.drawImage(view.canvas, 0, 0);

  for (const s of world.slicks) drawSlick(ctx, s);
  for (const ch of world.chasers) drawVisionCone(ctx, world, ch);
  for (const ch of world.chasers) drawIntentRoute(ctx, ch);
  for (const k of world.corn) if (!k.taken) drawKernel(ctx, k.x, k.y + Math.sin(t * 4 + k.bob) * 1.2);
  for (const g of world.goals) if (!g.taken) drawGoal(ctx, g, t);
  for (const p of world.powerups) if (!p.taken) drawPowerup(ctx, p, t);
  for (const d of world.decoys) if (d.landed) drawDecoy(ctx, d);

  const actors = [];
  const tk = world.turkey;
  if (world.turkeyActive || world.result === 'clear') actors.push({ y: tk.y, draw: () => drawTurkey(ctx, tk.x, tk.y, TOM_SCALE, { face: tk.face, walk: tk.walkPhase, height: tk.height, mood: turkeyMood(world), hidden: tk.hidden && tk.cloakT <= 0, alpha: tk.invuln > 0 && Math.sin(t * 30) > 0 ? 0.45 : tk.cloakT > 0 ? 0.6 : 1, boost: tk.boostT > 0, cloak: tk.cloakT > 0, flap: tk.hopping ? 1 : 0 }) });
  for (const ch of world.chasers) actors.push({ y: ch.y, draw: () => drawChaser(ctx, ch, ACTOR_SCALE, t) });
  actors.sort((a, b) => a.y - b.y);
  let next = 0;
  for (let r = 0; r < world.grid.rows; r += 1) {
    drawTallRow(ctx, world, r, t);
    const rowBottom = (r + 1) * 32;
    while (next < actors.length && actors[next].y < rowBottom) {
      actors[next].draw();
      next += 1;
    }
  }
  while (next < actors.length) {
    actors[next].draw();
    next += 1;
  }

  drawFlames(ctx, world, t);
  for (const ch of world.chasers) drawAimLine(ctx, ch);
  drawKnives(ctx, world);
  for (const d of world.decoys) if (!d.landed) drawDecoy(ctx, d);
  drawParticles(ctx, world);
  const lifts = labelLifts(world.chasers);
  world.chasers.forEach((ch, i) => drawIntentTag(ctx, world, ch, lifts[i]));
  world.chasers.forEach((ch, i) => drawChaserSpeech(ctx, ch, lifts[i]));
  world.chasers.forEach((ch, i) => drawSpottedAlarm(ctx, ch, lifts[i]));
  drawTurkeyTags(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
  drawFlash(ctx, world, VIEW.width, VIEW.height);
  drawTopBar(ctx, world, t);
  drawSidebar(ctx, world, t);
  drawControlsBar(ctx);
}

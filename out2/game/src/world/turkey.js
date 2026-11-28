// Tom Tailfeather, the player: walking with quick acceleration, the flap-hop that clears knives, fences and spills,
// the dash that outruns Clem (and makes a racket), hiding by standing still in cover, and sliding on gravy.

import { NOISE, TURKEY } from '../core/config.js';
import { T, boxHitsSolid, moveBody, tileAtPoint } from '../core/grid.js';

export const TURKEY_HALF = 10;

export function createTurkey(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    face: 1,
    dirX: 1,
    dirY: 0,
    hopping: false,
    hopT: 0,
    hopCd: 0,
    height: 0,
    dashT: 0,
    dashCd: 0,
    dashX: 0,
    dashY: 0,
    boostT: 0,
    cloakT: 0,
    inHide: false,
    hidden: false,
    hiddenFor: 0,
    rustleT: 0,
    invuln: 0,
    hurtT: 0,
    walkPhase: 0,
    speed: 0,
    onSlow: false,
    slipping: false,
    revealT: 0,
  };
}

/** Put the turkey back at a start point after a catch, briefly untouchable. */
export function respawnTurkey(turkey, spawn) {
  Object.assign(turkey, createTurkey(spawn), { invuln: TURKEY.respawnInvuln, boostT: 0 });
}

/** One step of the turkey under the player's intent; noises it makes go to world.noises, cues to world.events. */
export function updateTurkey(turkey, intent, world, dt) {
  const grid = world.grid;
  turkey.hopCd = Math.max(0, turkey.hopCd - dt);
  turkey.dashCd = Math.max(0, turkey.dashCd - dt);
  turkey.dashT = Math.max(0, turkey.dashT - dt);
  turkey.boostT = Math.max(0, turkey.boostT - dt);
  turkey.cloakT = Math.max(0, turkey.cloakT - dt);
  turkey.invuln = Math.max(0, turkey.invuln - dt);
  turkey.hurtT = Math.max(0, turkey.hurtT - dt);
  turkey.revealT = Math.max(0, turkey.revealT - dt);

  let mx = intent.moveX;
  let my = intent.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  if (len > 0.1) {
    turkey.dirX = mx / Math.max(len, 1e-6);
    turkey.dirY = my / Math.max(len, 1e-6);
  }

  if (intent.hop && !turkey.hopping && turkey.hopCd <= 0) {
    turkey.hopping = true;
    turkey.hopT = 0;
    world.events.push({ type: 'hop' });
  }
  if (intent.dash && turkey.dashCd <= 0) {
    turkey.dashT = TURKEY.dashTime;
    turkey.dashCd = TURKEY.dashCooldown;
    const dl = Math.hypot(turkey.dirX, turkey.dirY) || 1;
    turkey.dashX = turkey.dirX / dl;
    turkey.dashY = turkey.dirY / dl;
    world.noises.push({ x: turkey.x, y: turkey.y, radius: NOISE.dash, kind: 'dash' });
    world.events.push({ type: 'dash' });
  }

  const tile = tileAtPoint(grid, turkey.x, turkey.y);
  turkey.onSlow = tile === T.SLOW && !turkey.hopping;
  const gravyFloor = world.stage.theme === 'kitchen' || world.stage.theme === 'pantry';
  turkey.slipping = turkey.onSlow && gravyFloor;
  let speed = TURKEY.walkSpeed * (turkey.boostT > 0 ? TURKEY.boostFactor : 1);
  if (turkey.onSlow && !gravyFloor) speed *= TURKEY.mudFactor;
  let wantX = mx * speed;
  let wantY = my * speed;
  if (turkey.dashT > 0) {
    wantX = turkey.dashX * TURKEY.dashSpeed;
    wantY = turkey.dashY * TURKEY.dashSpeed;
  }
  const accel = turkey.slipping ? TURKEY.slipAccel : TURKEY.accel;
  const k = Math.min(1, accel * dt);
  turkey.vx += (wantX - turkey.vx) * k;
  turkey.vy += (wantY - turkey.vy) * k;
  const blocked = moveBody(grid, turkey, turkey.vx * dt, turkey.vy * dt, TURKEY_HALF, turkey.hopping);
  if (blocked.blockedX) turkey.vx *= 0.2;
  if (blocked.blockedY) turkey.vy *= 0.2;
  turkey.speed = Math.hypot(turkey.vx, turkey.vy);
  if (Math.abs(turkey.vx) > 18) turkey.face = Math.sign(turkey.vx);
  turkey.walkPhase += turkey.speed * dt * 0.06;

  if (turkey.hopping) {
    turkey.hopT += dt;
    const p = Math.min(1, turkey.hopT / TURKEY.hopTime);
    turkey.height = Math.sin(Math.PI * p) * TURKEY.hopHeight;
    if (p >= 1) {
      if (boxHitsSolid(grid, turkey.x, turkey.y, TURKEY_HALF, false) && turkey.hopT < TURKEY.hopTime + 0.35) {
        turkey.height = 4;
      } else {
        if (boxHitsSolid(grid, turkey.x, turkey.y, TURKEY_HALF, false)) pushToFreeSpot(grid, turkey);
        turkey.hopping = false;
        turkey.height = 0;
        turkey.hopCd = TURKEY.hopCooldown;
        world.noises.push({ x: turkey.x, y: turkey.y, radius: NOISE.hopLand, kind: 'land' });
        world.events.push({ type: 'land' });
      }
    }
  }

  const here = tileAtPoint(grid, turkey.x, turkey.y);
  turkey.inHide = here === T.HIDE;
  const concealed = turkey.inHide && !turkey.hopping && turkey.dashT <= 0;
  const wasHidden = turkey.hidden;
  turkey.hidden = turkey.revealT <= 0 && (concealed || turkey.cloakT > 0);
  turkey.hiddenFor = turkey.hidden ? turkey.hiddenFor + dt : 0;
  if (turkey.hidden && !wasHidden && turkey.inHide) world.events.push({ type: 'hide' });
  if (turkey.inHide && turkey.speed > 60) {
    turkey.rustleT -= dt;
    if (turkey.rustleT <= 0) {
      turkey.rustleT = 0.45;
      world.noises.push({ x: turkey.x, y: turkey.y, radius: NOISE.rustle, kind: 'rustle' });
    }
  }
}

/** After a hop that ended over a fence, the nearest spot the turkey can stand on. */
function pushToFreeSpot(grid, turkey) {
  for (let radius = 4; radius <= 48; radius += 4) {
    for (let a = 0; a < 16; a += 1) {
      const x = turkey.x + Math.cos((a / 16) * Math.PI * 2) * radius;
      const y = turkey.y + Math.sin((a / 16) * Math.PI * 2) * radius;
      if (!boxHitsSolid(grid, x, y, TURKEY_HALF, false)) {
        turkey.x = x;
        turkey.y = y;
        return;
      }
    }
  }
}

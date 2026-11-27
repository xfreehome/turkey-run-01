// The turkey: the player. It runs on its own; the player steers its speed,
// jumps, ducks, hides behind hay bales and spends feather bursts.
// Physics live here; the world (field.js) owns collisions and scoring.
import { FIELD, TURKEY, BURST } from './config.js';

export function createTurkey() {
  return {
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    speed: TURKEY.run,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    ducking: false,
    hiding: false,
    hideTime: 0,
    burstLeft: BURST.count,
    burstTime: 0,
    burstCooldown: 0,
    invulnerable: 0,
    legPhase: 0,
    flap: 0,
  };
}

/**
 * Advance the turkey one step. `move` is -1 (slow down), 0 (cruise) or 1
 * (speed up); `jump`, `duck` and `burst` are edge/level inputs. Returns a
 * list of events the world reacts to: 'jump', 'land', 'burst', 'hide', 'emerge'.
 */
export function updateTurkey(turkey, dt, move, jump, duck, burst) {
  const events = [];
  const target = move > 0 ? TURKEY.max : move < 0 ? TURKEY.walk : TURKEY.run;
  const boost = turkey.burstTime > 0 ? BURST.boost : 0;
  const want = target + boost;
  if (turkey.speed < want) turkey.speed = Math.min(want, turkey.speed + TURKEY.accel * dt);
  else if (turkey.speed > want) turkey.speed = Math.max(want, turkey.speed - TURKEY.accel * dt);

  if (turkey.burstTime > 0) turkey.burstTime -= dt;
  if (turkey.burstCooldown > 0) turkey.burstCooldown -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

  if (burst && turkey.burstLeft > 0 && turkey.burstCooldown <= 0 && !turkey.hiding) {
    turkey.burstLeft -= 1;
    turkey.burstTime = BURST.seconds;
    turkey.burstCooldown = BURST.cooldown;
    events.push('burst');
  }

  turkey.ducking = duck && turkey.onGround && !turkey.hiding;
  if (turkey.hiding) turkey.hideTime += dt;

  if (jump && turkey.onGround && !turkey.hiding) {
    turkey.vy = -TURKEY.jumpV;
    turkey.onGround = false;
    turkey.flap = 0.25;
    events.push('jump');
  }

  if (!turkey.onGround) {
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
      events.push('land');
    }
  }

  turkey.height = turkey.ducking || turkey.hiding ? TURKEY.duckHeight : TURKEY.height;
  if (turkey.onGround) turkey.y = FIELD.groundY - turkey.height;
  turkey.legPhase += (turkey.speed / 60) * dt;
  if (turkey.flap > 0) turkey.flap -= dt;
  return events;
}

export function turkeyHeight(turkey) {
  return turkey.height;
}

export function turkeyTop(turkey) {
  return turkey.y;
}

export function turkeyBottom(turkey) {
  return turkey.y + turkey.height;
}

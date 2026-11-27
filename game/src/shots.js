// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (jump the obstacle ahead, slow for a falling
// knife, chase the corn, speed up when the farmer closes in), so the frame
// is what a short game really looks like and the same seed always gives the
// same frame. The end scene's pilot looks only a moment ahead, so it is
// caught out once the kitchen speeds up, as a hurried player is.
import { FIELD, STEP, TURKEY } from './config.js';
import {
  EVENT_OVER, EVENT_ESCAPED,
} from './field.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_ESCAPED,
} from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 8;
const KITCHEN_SECONDS = 60;
const END_LIMIT_SECONDS = 600;

/** A fake input the autopilot drives instead of the keyboard. */
function fakeInput() {
  const held = new Set();
  const pressed = new Set();
  return {
    held(action) { return held.has(action); },
    pressed(action) { return pressed.has(action); },
    set(action, on) { if (on) held.add(action); else held.delete(action); },
    tap(action) { pressed.add(action); },
    endFrame() { pressed.clear(); },
  };
}

/** The nearest obstacle ahead of the turkey, if any, with its screen x. */
function nextObstacle(field) {
  let best = null;
  let bestX = Infinity;
  for (const ob of field.obstacles) {
    const sx = ob.worldX - field.scrollX;
    if (sx > TURKEY.x - 20 && sx < bestX) { best = ob; bestX = sx; }
  }
  return best ? { ob: best, x: bestX } : null;
}

/** A knife about to land near where the turkey is heading, if any. */
function knifeThreat(field) {
  for (const knife of field.knives) {
    if (knife.state === 'gone' || knife.state === 'stuck') continue;
    if (knife.targetX > TURKEY.x - 40 && knife.targetX < TURKEY.x + 260) return knife;
  }
  return null;
}

/** Steer one step: jump obstacles, speed up for knives, chase corn, outrun the farmer.
 * The jump window (95–112px ahead) is the range where a full jump clears the
 * obstacle: the turkey is above a 46px fence from 0.05s to 0.71s of its
 * 0.76s jump, and above a 92px oven from 0.11s to 0.65s. The turkey only
 * speeds up when no obstacle is within 300px, because a jump at top speed
 * covers 302px and two obstacles 310px apart cannot both be jumped then. */
function autopilot(field, horizon) {
  const input = fakeInput();
  const turkey = field.turkey;
  const near = nextObstacle(field);
  const threat = knifeThreat(field);
  const obstacleNear = near && (near.x - turkey.x) < 300 && near.ob.kind !== 'mud';
  let move = 0;
  if (!obstacleNear && field.farmer.gap < 150) move = 1;
  if (threat && !obstacleNear) move = 1;
  if (near && near.ob.kind !== 'mud' && turkey.onGround) {
    const dist = near.x - turkey.x;
    const lo = horizon < 0.5 ? 40 : 95;
    const hi = horizon < 0.5 ? 70 : 112;
    if (dist >= lo && dist <= hi) input.tap('jump');
  }
  input.set('right', move > 0);
  input.set('left', move < 0);
  return input;
}

/**
 * Set `field` to the named scene and return the screen to draw over it and
 * the best distance to show. Names: start, play, kitchen, end.
 */
export function stageShot(name, field, updateField) {
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      updateField(field, STEP, fakeInput());
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'kitchen' ? KITCHEN_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? 0.25 : 0.7;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const input = autopilot(field, horizon);
    const events = updateField(field, STEP, input);
    input.endFrame();
    if (events & EVENT_OVER) break;
    if (name === 'kitchen' && field.distanceM >= 680) break;
  }
  if (field.escaped) return { screen: SCREEN_ESCAPED, best: field.score };
  const over = field.lives <= 0 || field.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: field.score };
}

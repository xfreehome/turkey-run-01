// Headless tests for the game logic (Node 22, no browser): run the field
// forward with a scripted input and assert the rules hold — distance grows,
// jumps leave the ground, corn pays, a fence costs a life, hiding makes the
// farmer search, the stages change, and the escape and caught endings both
// fire. Also runs the screenshot autopilot end to end (play / kitchen / end)
// and reports how far each scene gets. Usage: node test/test.mjs
import { createRandom } from '../game/src/random.js';
import {
  createField, resetField, updateField,
  EVENT_HIT, EVENT_CORN, EVENT_GOLD, EVENT_CAUGHT, EVENT_ESCAPED,
  EVENT_STAGE, EVENT_OVER, EVENT_BURST, EVENT_JUMP,
} from '../game/src/field.js';
import { STEP, TURKEY, ESCAPE_M } from '../game/src/config.js';
import { stageShot } from '../game/src/shots.js';

let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) { passed += 1; console.log('PASS  ' + name + (detail ? ' — ' + detail : '')); }
  else { failed += 1; console.log('FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}

/** A scripted input: hold keys, tap a key for one step. */
function scriptedInput() {
  const held = new Set();
  const pressed = new Set();
  return {
    held(action) { return held.has(action); },
    pressed(action) { return pressed.has(action); },
    hold(action) { held.add(action); },
    release(action) { held.delete(action); },
    tap(action) { pressed.add(action); },
    endFrame() { pressed.clear(); },
  };
}

/** Run the field forward for `seconds` with a per-step driver function. */
function run(field, seconds, drive) {
  let events = 0;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = drive ? drive(field, i) : scriptedInput();
    events |= updateField(field, STEP, input);
    if (input.endFrame) input.endFrame();
    if (field.over) break;
  }
  return events;
}

function newField(seed) {
  return createField(createRandom(seed));
}

// 1. The turkey starts with three lives and advances when it runs.
{
  const field = newField(1);
  check('three lives at start', field.lives === 3, 'lives ' + field.lives);
  run(field, 10, null);
  check('distance grows (10s)', field.distanceM > 20, field.distanceM.toFixed(1) + 'm');
  check('farmer behind turkey', field.farmer.gap > 0, 'gap ' + field.farmer.gap.toFixed(0) + 'px');
}

// 2. Jump leaves the ground and lands back.
{
  const field = newField(2);
  const input = scriptedInput();
  input.tap('jump');
  updateField(field, STEP, input);
  check('jump lifts the turkey', field.turkey.vy < 0 || !field.turkey.onGround, 'vy ' + field.turkey.vy.toFixed(0));
  let landed = false;
  for (let i = 0; i < 120; i += 1) {
    updateField(field, STEP, scriptedInput());
    if (field.turkey.onGround) { landed = true; break; }
  }
  check('turkey lands again', landed);
}

// 3. Corn pays 50, golden corn pays 150.
{
  const field = newField(3);
  field.corns.push({ worldX: TURKEY.x + 40, y: 600, kind: 'corn', taken: false, bob: 0 });
  field.corns.push({ worldX: TURKEY.x + 80, y: 600, kind: 'gold', taken: false, bob: 0 });
  const before = field.score;
  const events = run(field, 1, null);
  check('corn collected', field.score - before >= 50, 'score ' + before + ' -> ' + field.score);
  check('corn event fired', (events & EVENT_CORN) !== 0 || (events & EVENT_GOLD) !== 0);
}

// 4. A fence in the way costs a life (and the hit event fires).
{
  const field = newField(4);
  field.obstacles.push({ worldX: TURKEY.x + 30, kind: 'fence', width: 62, height: 46 });
  const events = run(field, 1, null);
  check('fence costs a life', field.lives === 2, 'lives ' + field.lives);
  check('hit event fired', (events & EVENT_HIT) !== 0);
}

// 5. Hiding behind a bale makes the farmer search.
{
  const field = newField(5);
  field.farmer.gap = 140;
  field.obstacles.push({ worldX: TURKEY.x + 20, kind: 'bale', width: 62, height: 46 });
  const input = scriptedInput();
  input.hold('duck');
  let searched = false;
  for (let i = 0; i < 30; i += 1) {
    updateField(field, STEP, input);
    if (field.farmer.state === 'searching') { searched = true; break; }
  }
  check('hiding makes the farmer search', searched, 'farmer state ' + field.farmer.state);
}

// 6. The stages change with distance.
{
  const field = newField(6);
  field.distanceM = 299;
  field.scrollX = 299 * 8;
  let events = 0;
  for (let i = 0; i < 120; i += 1) {
    events |= updateField(field, STEP, scriptedInput());
    if (field.stageIndex === 1) break;
  }
  check('stage changes to the barn', field.stageIndex === 1, 'stage ' + field.stageIndex);
  check('stage event fired', (events & EVENT_STAGE) !== 0);
}

// 7. Reaching 1000m escapes the turkey.
{
  const field = newField(7);
  field.distanceM = 995;
  field.scrollX = 995 * 8;
  const events = run(field, 5, null);
  check('escape fires at 1000m', field.escaped && (events & EVENT_ESCAPED) !== 0, 'distance ' + field.distanceM.toFixed(1) + 'm');
  check('escape ends the run', field.over);
}

// 8. Losing all lives ends the run as caught.
{
  const field = newField(8);
  field.lives = 1;
  field.obstacles.push({ worldX: TURKEY.x + 30, kind: 'fence', width: 62, height: 46 });
  const events = run(field, 2, null);
  check('caught ends the run', field.over && !field.escaped, 'lives ' + field.lives);
  check('over event fires', (events & EVENT_OVER) !== 0);
}

// 9. A feather burst speeds the turkey up and is spent.
{
  const field = newField(9);
  const before = field.turkey.burstLeft;
  const input = scriptedInput();
  input.tap('burst');
  updateField(field, STEP, input);
  check('burst is spent', field.turkey.burstLeft === before - 1, 'bursts ' + before + ' -> ' + field.turkey.burstLeft);
  for (let i = 0; i < 10; i += 1) updateField(field, STEP, scriptedInput());
  check('burst raises speed', field.turkey.speed > 270, 'speed ' + field.turkey.speed.toFixed(0));
}

// 10. The screenshot autopilot plays: play reaches a real distance, kitchen
//    reaches the kitchen, and end finishes (caught or escaped).
{
  const play = newField(11);
  const playScene = stageShot('play', play, updateField);
  check('play scene: distance > 100m', play.distanceM > 100, play.distanceM.toFixed(1) + 'm, lives ' + play.lives + ', score ' + play.score);
  check('play scene: still playing', playScene.screen === 'play' || playScene.screen === 'over');

  const kitchen = newField(12);
  const kitchenScene = stageShot('kitchen', kitchen, updateField);
  check('kitchen scene: reaches the kitchen', kitchen.stageIndex >= 2, 'stage ' + kitchen.stageIndex + ' at ' + kitchen.distanceM.toFixed(1) + 'm');
  check('kitchen scene: score > 0', kitchen.score > 0, 'score ' + kitchen.score);

  const end = newField(13);
  const endScene = stageShot('end', end, updateField);
  check('end scene: the run finishes', end.over, 'distance ' + end.distanceM.toFixed(1) + 'm, lives ' + end.lives + ', screen ' + endScene.screen);
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);

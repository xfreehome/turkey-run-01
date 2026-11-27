// Boot and the one loop: input is read every frame, the field advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens:
// title, play, paused, caught and escaped.
//
// ?seed=N fixes the pattern. ?shot=start|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createField, resetField, updateField, EVENT_HIT, EVENT_CORN, EVENT_GOLD, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_STAGE, EVENT_OVER, EVENT_BURST, EVENT_JUMP } from './field.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_JUMP, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_ESCAPED } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const field = createField(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, field, updateField);
  let painted = 0;
  function paint() {
    renderer.draw(field, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetField(field, Math.floor(Math.random() * 4294967296));
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.gobble();
    audio.startAmbience();
    announce('Playing. Three lives. Reach the woods, 1000 metres away.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (field.distanceM > best) {
      best = Math.floor(field.distanceM);
      saveBest(best);
    }
    audio.stopAmbience();
    if (escaped) audio.win();
    else audio.caught();
    announce(escaped
      ? `Escaped! Distance ${Math.floor(field.distanceM)} metres. Score ${field.score}.`
      : `Caught at ${Math.floor(field.distanceM)} metres. Score ${field.score}. Best ${best}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_GOLD) audio.gold();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_BURST) audio.burst();
    if (events & EVENT_CAUGHT) { audio.caught(); announce('The farmer grabbed you! A life lost.'); }
    if (events & EVENT_STAGE) { audio.stage(); announce('A new stage: ' + field.stageIndex); }
    if (events & EVENT_OVER) endGame((events & EVENT_ESCAPED) !== 0);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (input.pressed(ACTION_MUTE)) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      renderer.draw(field, SCREEN_TITLE, best);
      if (input.pressed(ACTION_CONFIRM)) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (input.pressed(ACTION_PAUSE)) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else {
        accumulator += elapsed;
        while (accumulator >= STEP) {
          const events = updateField(field, STEP, input);
          handleEvents(events);
          accumulator -= STEP;
          if (screen !== SCREEN_PLAY) break;
        }
        // Draw the screen the run is on now: if the run just ended, that is
        // the caught or escaped screen, not the play screen.
        renderer.draw(field, screen, best);
      }
    } else if (screen === SCREEN_PAUSED) {
      renderer.draw(field, SCREEN_PAUSED, best);
      if (input.pressed(ACTION_PAUSE) || input.pressed(ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else {
      renderer.draw(field, screen, best);
      if (input.pressed(ACTION_CONFIRM)) startGame();
    }
    input.endFrame();
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Keyboard and mouse input: one object the game loop reads every frame.
// Keys are held levels; jump/burst/confirm are edge-triggered (true only on
// the frame they were pressed). A mouse click jumps during play and confirms
// on menus, so the game is playable with keyboard and mouse alike.
export const ACTION_LEFT = 'left';
export const ACTION_RIGHT = 'right';
export const ACTION_JUMP = 'jump';
export const ACTION_DUCK = 'duck';
export const ACTION_BURST = 'burst';
export const ACTION_PAUSE = 'pause';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_MUTE = 'mute';

const KEYMAP = {
  ArrowLeft: ACTION_LEFT,
  KeyA: ACTION_LEFT,
  ArrowRight: ACTION_RIGHT,
  KeyD: ACTION_RIGHT,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  Space: ACTION_JUMP,
  ArrowDown: ACTION_DUCK,
  KeyS: ACTION_DUCK,
  ShiftLeft: ACTION_BURST,
  ShiftRight: ACTION_BURST,
  KeyF: ACTION_BURST,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  Enter: ACTION_CONFIRM,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = false;

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (action === ACTION_JUMP || action === ACTION_BURST || action === ACTION_PAUSE || action === ACTION_CONFIRM || action === ACTION_MUTE) {
      if (!event.repeat) pressed.add(action);
    }
    held.add(action);
    if (action === ACTION_JUMP || action === ACTION_CONFIRM) event.preventDefault();
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  }

  function onMouseDown(event) {
    event.preventDefault();
    click = true;
    pressed.add(ACTION_JUMP);
    pressed.add(ACTION_CONFIRM);
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    held(action) {
      return held.has(action);
    },
    pressed(action) {
      return pressed.has(action);
    },
    clicked() {
      return click;
    },
    /** Call at the end of each frame: edge presses live for one frame only. */
    endFrame() {
      pressed.clear();
      click = false;
    },
  };
}

// Keyboard and pointer input. Held keys give a steering vector; the mouse steers too —
// move the pointer and the ember chases it, which reads naturally on a desktop. One-shot
// presses (start or restart, pause, dash) are queued as flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

/** How long, in seconds, a mouse position stays live after the pointer stops moving. */
const MOUSE_ALIVE = 2.5;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const DASH = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
const PAUSE = new Set(['KeyP', 'Escape']);

/**
 * `toField` converts a pointer event's client coordinates to playfield coordinates
 * (the renderer's scale), or returns null when the pointer is outside the canvas.
 */
export function createInput(canvas, toField) {
  const keys = new Set();
  let actions = 0;
  let dashQueued = false;
  let pointer = null;
  let pointerAt = -Infinity;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code) || RIGHT.has(event.code) || UP.has(event.code) || DOWN.has(event.code)) {
      keys.add(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) dashQueued = true;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointermove', (event) => {
    const field = toField(event.clientX, event.clientY);
    if (field !== null) {
      pointer = field;
      pointerAt = performance.now() / 1000;
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const field = toField(event.clientX, event.clientY);
    if (field !== null) {
      pointer = field;
      pointerAt = performance.now() / 1000;
    }
    actions |= ACTION_CONFIRM;
  });

  return {
    /**
     * The steering vector for this frame, each component in [-1, 1]: the keys when any
     * are held, else a pull toward a live mouse position, else still.
     */
    move(playerX, playerY) {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        if (LEFT.has(code)) x -= 1;
        else if (RIGHT.has(code)) x += 1;
        else if (UP.has(code)) y -= 1;
        else if (DOWN.has(code)) y += 1;
      }
      if (x !== 0 || y !== 0) {
        const length = Math.hypot(x, y);
        return { x: x / length, y: y / length };
      }
      if (pointer !== null && performance.now() / 1000 - pointerAt < MOUSE_ALIVE) {
        const dx = pointer.x - playerX;
        const dy = pointer.y - playerY;
        const distance = Math.hypot(dx, dy);
        if (distance > 6) {
          const strength = Math.min(1, distance / 140);
          return { x: (dx / distance) * strength, y: (dy / distance) * strength };
        }
      }
      return { x: 0, y: 0 };
    },
    /** True once for each Space or Shift press since the last call. */
    takeDash() {
      const taken = dashQueued;
      dashQueued = false;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

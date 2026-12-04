// Keyboard state for the owner avatar.
export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (!e.target?.closest?.('input, textarea, select')) e.preventDefault();
    }
    keys.add(e.code);
    pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  return {
    isDown: (code) => keys.has(code),
    take: (code) => {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      return { x, y };
    },
    clear() { keys.clear(); pressed.clear(); },
  };
}

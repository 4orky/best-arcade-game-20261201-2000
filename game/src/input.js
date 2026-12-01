// Keyboard and pointer state for one frame. Keys are kept by their lower
// case value (so 'W' and 'w' are the same key, and the space bar is ' ').
// `hit` holds keys and clicks that went down since the last frame ended;
// the game clears it once a frame, so a press is never read twice.
export function makeControls(canvas) {
  const controls = {
    down: new Set(),
    hit: new Set(),
    pointer: { x: 0, y: 0 },
    pointerDown: false,
    pointerHit: false,
    pointerSeen: false,
  };

  function canvasPoint(event) {
    const box = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, box.width);
    const scaleY = canvas.height / Math.max(1, box.height);
    return {
      x: (event.clientX - box.left) * scaleX,
      y: (event.clientY - box.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) controls.hit.add(key);
    controls.down.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase();
    controls.down.delete(key);
  });
  window.addEventListener('blur', () => {
    controls.down.clear();
    controls.pointerDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    controls.pointer = canvasPoint(event);
    controls.pointerSeen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    controls.pointer = canvasPoint(event);
    controls.pointerSeen = true;
    controls.pointerDown = true;
    controls.pointerHit = true;
  });
  window.addEventListener('pointerup', () => {
    controls.pointerDown = false;
  });
  return controls;
}

// Forget this frame's presses. Held keys stay in `down`.
export function clearHits(controls) {
  controls.hit.clear();
  controls.pointerHit = false;
}

// True when the key went down this frame, or is being held.
export function keyDown(controls, key) {
  return controls.down.has(key);
}

export function keyHit(controls, key) {
  return controls.hit.has(key);
}

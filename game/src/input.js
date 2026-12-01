// SCRAPSTAR: keyboard and mouse state. One job: turn DOM events into the
// plain object the rules read — keys held, keys just pressed, the pointer's
// canvas position, and whether the mouse button is down. The world never sees
// an event, only this shape, which the screenshot stager fakes by hand.
import { CANVAS } from './config.js';

/** The input shape the world reads. */
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouseX: CANVAS.width / 2,
    mouseY: CANVAS.height / 2,
    mouseDown: false,
    mouseClicked: false,
    mouseActive: false,
  };
  let lastMouseMove = 0;

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * CANVAS.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * CANVAS.height;
    input.mouseActive = true;
    lastMouseMove = performance.now();
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    input.mouseDown = true;
    input.mouseClicked = true;
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * CANVAS.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * CANVAS.height;
    input.mouseActive = true;
    lastMouseMove = performance.now();
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  // A pointer that has not moved in a while stops steering: the keyboard
  // takes over instead of the ship drifting after a stale pointer.
  input._ageMouse = function ageMouse(now) {
    if (now - lastMouseMove > 2500) input.mouseActive = false;
  };
  return input;
}

/** True when `key` was pressed since the last endFrame. */
export function keyPressed(input, key) {
  return input.pressed.has(key);
}

/** Clear the edge-triggered state at the end of a frame. */
export function endFrame(input) {
  input.pressed.clear();
  input.mouseClicked = false;
  input._ageMouse(performance.now());
}

// The Last Light — input: mouse and touch, hover and clicks.
//
// The whole game is one verb: click. Hovering a hotspot or the keeper
// changes the cursor to a pointer and shows the object's name, so the
// player always knows what answers back before clicking it.

import { VIEW } from './config.js';
import { hotspotAt } from './world.js';
import { slotAt } from './inventory.js';

// Fresh input state: where the pointer is, what it hovers, what was clicked.
export function createInput() {
  return {
    x: -1,
    y: -1,
    hovered: null,
    hoveredSlot: -1,
    clicked: null,
    clickedSlot: -1,
  };
}

// Convert a client point on the canvas into a point in the 1280x800 scene.
export function toScene(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW.width,
    y: ((clientY - rect.top) / rect.height) * VIEW.height,
  };
}

// What the cursor should be over this scene point: a pointer over anything
// that answers a click, the default arrow everywhere else.
export function cursorFor(world, x, y) {
  if (hotspotAt(world, x, y)) return 'pointer';
  if (slotAt(x, y) >= 0 && world.inventory[slotAt(x, y)]) return 'pointer';
  return 'default';
}

// Wire the canvas up. `onClick` gets the scene point of each click;
// `onHover` gets the scene point of each pointer move.
export function attachInput(input, canvas, world, onClick, onHover) {
  function updateHover(clientX, clientY) {
    const point = toScene(canvas, clientX, clientY);
    input.x = point.x;
    input.y = point.y;
    input.hovered = hotspotAt(world, point.x, point.y);
    input.hoveredSlot = slotAt(point.x, point.y);
    canvas.style.cursor = cursorFor(world, point.x, point.y);
    if (onHover) onHover(point.x, point.y);
  }

  canvas.addEventListener('pointermove', (event) => {
    updateHover(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toScene(canvas, event.clientX, event.clientY);
    input.x = point.x;
    input.y = point.y;
    input.clicked = hotspotAt(world, point.x, point.y);
    input.clickedSlot = slotAt(point.x, point.y);
    if (onClick) onClick(point.x, point.y);
  });
  canvas.addEventListener('pointerleave', () => {
    input.x = -1;
    input.y = -1;
    input.hovered = null;
    input.hoveredSlot = -1;
    canvas.style.cursor = 'default';
  });
}

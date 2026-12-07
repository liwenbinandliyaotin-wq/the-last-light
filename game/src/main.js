// The Last Light — the entry point: game loop, clicks, and the
// deterministic screenshot mode behind ?shot=start|play|end.
//
// Played live, the loop repaints every animation frame, so rain falls,
// the lamp flickers and the hotspot rings pulse. Opened with a ?shot=
// query, the game instead stages one scene synchronously and paints
// exactly one frame at a fixed clock: that is what the screenshots are
// taken from, so each one is a real render of the game's own code, not a
// mock-up.

import { VIEW } from './config.js';
import { attachInput, createInput } from './input.js';
import { createWorld, clickAt } from './world.js';
import { render } from './render.js';
import { SHOT_TIME, stageShot } from './shots.js';
import { slotAt, toggleSelectItem } from './inventory.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const input = createInput();
const world = createWorld();

// A testing and debugging handle: the play-test script reads the world
// through it and clicks through the puzzle. It changes nothing in play.
window.__game = { world, input };

function announce(text) {
  if (status) status.textContent = text;
}

function onClick(x, y) {
  const slot = slotAt(x, y);
  if (slot >= 0 && world.inventory[slot]) {
    toggleSelectItem(world, world.inventory[slot].id);
    announce(`${world.inventory[slot].name} selected.`);
    return;
  }
  const line = clickAt(world, x, y);
  if (line) announce(line);
  else if (world.toast) announce(world.toast);
}

attachInput(input, canvas, world, onClick, null);

// Screenshot mode: stage the scene, paint one frame at a fixed clock,
// and stop. No animation loop, no Date.now anywhere in the frame.
if (shotName) {
  stageShot(shotName, world);
  render(ctx, world, input, SHOT_TIME);
} else {
  const startedAt = performance.now();
  function frame(now) {
    const time = (now - startedAt) / 1000;
    render(ctx, world, input, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

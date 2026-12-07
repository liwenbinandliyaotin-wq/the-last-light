// The Last Light — the world: what the player has done, and what each
// click does next.
//
// One room, one night, one small puzzle chain, in story order:
//   1. take the oil can from the supply shelf
//   2. pour the oil into the great lamp so it burns
//   3. the lamplight shows a brass key on the sill — take it
//   4. unlock the keeper's desk drawer with the key
//   5. turn the crank on the lamp, and the light sweeps the sea
// Every step is a click on one of the three hotspots, or on Marta. The
// world never decides anything on its own; it only answers clicks.

import { HOTSPOTS, KEEPER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './config.js';
import { addItem, hasItem } from './inventory.js';
import { keeperLineFor } from './dialogue.js';

export { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON };

// A fresh night: the lamp is dark, the drawer is locked, Marta is waiting.
export function createWorld() {
  return {
    screen: SCREEN_TITLE,
    oilTaken: false,
    lampLit: false,
    keyTaken: false,
    drawerOpen: false,
    cranked: false,
    talkedToKeeper: false,
    inventory: [],
    selectedItem: null,
    // The line in the dialogue box. The title screen opens with Marta's
    // first words, so the cover already shows a dialogue line.
    dialogue: 'Marta: "Storm\'s coming in hard. Tonight\'s my last watch — the light must burn, or the ships won\'t see the rocks."',
    hovered: null,
    // A short-lived toast for clicks that change nothing, e.g. an empty shelf.
    toast: '',
    toastUntil: 0,
    startedAt: 0,
  };
}

// Which hotspot (or the keeper) holds this canvas point, if any.
export function hotspotAt(world, x, y) {
  void world;
  for (const key of Object.keys(HOTSPOTS)) {
    const h = HOTSPOTS[key];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id;
  }
  const dx = x - KEEPER.x;
  const dy = y - KEEPER.y;
  if (dx * dx + dy * dy <= KEEPER.r * KEEPER.r) return 'keeper';
  return null;
}

// The current objective, one short line for the top-right corner.
export function objectiveLine(world) {
  if (world.screen === SCREEN_WON) return 'The light sweeps the sea — dawn will find the ships safe.';
  if (!world.oilTaken) return 'Find oil for the great lamp.';
  if (!world.lampLit) return 'Pour the oil into the great lamp.';
  if (!world.keyTaken) return 'Something glints in the lamplight…';
  if (!world.drawerOpen) return 'Unlock the desk drawer with the brass key.';
  return 'Turn the crank on the great lamp.';
}

// Talk to Marta. She remembers what you have done: her line follows the
// furthest step of the puzzle you have reached, never the first one.
export function talkToKeeper(world) {
  world.talkedToKeeper = true;
  world.dialogue = keeperLineFor(world);
  return world.dialogue;
}

// The shelf: the oil can, and nothing else worth taking afterwards.
export function clickShelf(world) {
  if (!world.oilTaken) {
    world.oilTaken = true;
    addItem(world, { id: 'oil-can', name: 'Oil can', blurb: 'Heavy, and sloshing full.' });
    world.dialogue = 'You take the oil can. It is heavy, and sloshing full.';
    return world.dialogue;
  }
  world.toast = 'The shelf holds only dust and empty jars now.';
  world.toastUntil = Date.now() + 2500;
  return world.toast;
}

// The lamp: three moments — dry, oiled, and cranked.
export function clickLamp(world) {
  if (!world.lampLit) {
    if (!hasItem(world, 'oil-can')) {
      world.dialogue = 'The great lamp stands dark. Its tank is dry as bone — it needs oil.';
      return world.dialogue;
    }
    world.lampLit = true;
    world.dialogue = 'You pour the oil in, strike the match — and the great lamp catches. In the new light, something glints on the sill: a brass key.';
    return world.dialogue;
  }
  if (!world.keyTaken) {
    world.keyTaken = true;
    addItem(world, { id: 'brass-key', name: 'Brass key', blurb: 'Warm from the lamplight.' });
    world.dialogue = 'You take the brass key from the sill. It is warm from the lamplight.';
    return world.dialogue;
  }
  if (!world.drawerOpen) {
    world.dialogue = 'The lamp burns steady. The drawer is still locked — the crank handle sleeps inside it.';
    return world.dialogue;
  }
  if (!world.cranked) {
    world.cranked = true;
    world.screen = SCREEN_WON;
    world.dialogue = 'You fit the crank handle and turn — once, twice, three times. The beam swings out over the black sea, and Marta laughs for the first time tonight.';
    return world.dialogue;
  }
  world.toast = 'The beam sweeps the sea, steady as a heartbeat.';
  world.toastUntil = Date.now() + 2500;
  return world.toast;
}

// The desk: a locked drawer, a logbook, and the crank handle inside.
export function clickDesk(world) {
  if (!world.drawerOpen) {
    if (!hasItem(world, 'brass-key')) {
      world.dialogue = 'The desk drawer is locked. The keyhole is brass, old as the tower itself.';
      return world.dialogue;
    }
    world.drawerOpen = true;
    world.dialogue = 'The brass key turns. Inside the drawer: the crank handle, and the logbook, open at its last page — "Crank three turns, and she\'ll sweep the sea one last time."';
    return world.dialogue;
  }
  world.dialogue = 'The logbook lies open at its last page: "Crank three turns, and she\'ll sweep the sea one last time."';
  return world.dialogue;
}

// One click anywhere in the room: route it to the keeper, a hotspot, or
// the inventory strip, and return the line it produced.
export function clickAt(world, x, y) {
  if (world.screen === SCREEN_TITLE) {
    world.screen = SCREEN_PLAY;
    world.startedAt = Date.now();
    world.dialogue = 'Marta: "Storm\'s coming in hard. Tonight\'s my last watch — the light must burn, or the ships won\'t see the rocks."';
    return world.dialogue;
  }
  if (world.screen === SCREEN_WON) {
    const fresh = createWorld();
    fresh.screen = SCREEN_PLAY;
    fresh.startedAt = Date.now();
    Object.assign(world, fresh);
    return world.dialogue;
  }
  const target = hotspotAt(world, x, y);
  if (target === 'keeper') return talkToKeeper(world);
  if (target === 'shelf') return clickShelf(world);
  if (target === 'lamp') return clickLamp(world);
  if (target === 'desk') return clickDesk(world);
  return '';
}

// The puzzle is solved when the crank has turned and the beam is out.
export function isWon(world) {
  return world.screen === SCREEN_WON;
}

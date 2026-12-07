// The Last Light — inventory: the two things the player can carry.
//
// The strip holds at most two objects: the oil can from the shelf and
// the brass key the lamplight reveals. Picking one up adds it; clicking
// a filled slot selects it, and the lamp and desk answers use whichever
// of the two the puzzle needs, so a selected item is a promise, never a
// dead end.

import { INVENTORY } from './config.js';

// Add an item to the strip, unless it is already there.
export function addItem(world, item) {
  if (world.inventory.some((held) => held.id === item.id)) return false;
  if (world.inventory.length >= INVENTORY.slots) return false;
  world.inventory.push(item);
  return true;
}

// Does the player carry this item?
export function hasItem(world, id) {
  return world.inventory.some((held) => held.id === id);
}

// Take an item out of the strip (used up, or handed over).
export function removeItem(world, id) {
  const at = world.inventory.findIndex((held) => held.id === id);
  if (at === -1) return false;
  world.inventory.splice(at, 1);
  if (world.selectedItem === id) world.selectedItem = null;
  return true;
}

// Select the item in a slot, or clear the selection by clicking it again.
export function toggleSelectItem(world, id) {
  if (!hasItem(world, id)) return false;
  world.selectedItem = world.selectedItem === id ? null : id;
  return true;
}

// Which inventory slot, if any, holds this canvas point.
export function slotAt(x, y) {
  if (y < INVENTORY.y || y > INVENTORY.y + INVENTORY.slot) return -1;
  for (let i = 0; i < INVENTORY.slots; i += 1) {
    const left = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
    if (x >= left && x <= left + INVENTORY.slot) return i;
  }
  return -1;
}

// The label under a carried item, for the tooltip and the status line.
export function itemBlurb(item) {
  return `${item.name} — ${item.blurb}`;
}

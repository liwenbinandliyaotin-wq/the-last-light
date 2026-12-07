// The Last Light — dialogue: what Marta says, and what the room says.
//
// Marta is the game's memory. She never repeats her first line once the
// player has moved on: the line she gives follows the furthest step of
// the puzzle reached, so talking to her twice tells you where you are.

import { SCREEN_WON } from './config.js';

// Marta's line for the furthest puzzle step reached. Ordered from the
// end backwards, so the first matching step wins.
export function keeperLineFor(world) {
  if (world.screen === SCREEN_WON || world.cranked) {
    return 'Marta: "There she goes… Thank you, keeper. The light remembers you."';
  }
  if (world.drawerOpen) {
    return 'Marta: "Turn the crank, love. Three turns, and she\'ll sweep the sea one last time."';
  }
  if (world.keyTaken) {
    return 'Marta: "That key opens the desk drawer. The crank handle\'s been sleeping in there for years."';
  }
  if (world.lampLit) {
    return 'Marta: "She burns! Now the drawer — the crank handle sleeps inside, and it\'s locked tight."';
  }
  if (world.oilTaken) {
    return 'Marta: "Good — the oil. The lamp drinks first, always."';
  }
  if (world.talkedToKeeper) {
    return 'Marta: "The shelf by the door keeps the oil. Mind the step — the floor\'s older than I am."';
  }
  return 'Marta: "Storm\'s coming in hard. Tonight\'s my last watch — the light must burn, or the ships won\'t see the rocks."';
}

// The opening line, shown on the title screen before the first click.
export function openingLine() {
  return 'Marta: "Storm\'s coming in hard. Tonight\'s my last watch — the light must burn, or the ships won\'t see the rocks."';
}

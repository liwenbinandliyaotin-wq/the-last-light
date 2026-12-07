// The Last Light — the screenshot scenes behind ?shot=start|play|end.
//
// Each scene plays the real rules forward from a fresh world, by calling
// the same click handlers a player uses, so every frame is what a short
// game really looks like. The start scene is the title over the dark
// room; the play scene is mid-puzzle, lamp lit, with the oil can and the
// brass key in the inventory and Marta mid-conversation; the end scene
// has turned the crank and shows the beam sweeping the sea.
//
// The shot clock is fixed at 1.6 seconds, so rain, flicker and the
// pulsing hotspot rings land in the same place on every run.

import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './config.js';
import { clickDesk, clickLamp, clickShelf, talkToKeeper } from './world.js';

export const SHOT_TIME = 1.6;

// Play the puzzle forward to the named scene and return the screen to draw.
export function stageShot(name, world) {
  if (name === 'play') {
    world.screen = SCREEN_PLAY;
    clickShelf(world);
    clickLamp(world);
    clickLamp(world);
    talkToKeeper(world);
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    world.screen = SCREEN_PLAY;
    clickShelf(world);
    clickLamp(world);
    clickLamp(world);
    clickDesk(world);
    clickLamp(world);
    world.dialogue =
      'Marta: "There she goes… Thank you, keeper. The light remembers you."';
    return SCREEN_WON;
  }
  // Anything else is the start scene: the title over the dark room.
  world.screen = SCREEN_TITLE;
  return SCREEN_TITLE;
}

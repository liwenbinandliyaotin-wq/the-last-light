// The Last Light — every number that shapes the lamp room lives here.
//
// The game paints one fixed 1280x800 scene: the lamp room of a lighthouse
// on a stormy night. All positions below are canvas pixels in that scene,
// so tuning the layout means editing this file, not hunting through the
// drawing code.

export const VIEW = { width: 1280, height: 800 };

// The three screens the game moves through: title, play, and won.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';

// The three usable hotspots, left to right across the room. Each one is a
// rectangle the player can click; render.js draws a pulsing gold ring
// around the matching object so the hotspot reads as usable at a glance.
export const HOTSPOTS = {
  shelf: { id: 'shelf', x: 96, y: 330, w: 224, h: 200, label: 'Supply shelf' },
  lamp: { id: 'lamp', x: 552, y: 96, w: 176, h: 336, label: 'The great lamp' },
  desk: { id: 'desk', x: 948, y: 372, w: 244, h: 208, label: "Keeper's desk" },
};

// The keeper herself: Marta stands between the lamp and the desk. She is
// not one of the three hotspots — she is the character you talk to — but
// she answers clicks the same way, with a circle instead of a rectangle.
export const KEEPER = { x: 852, y: 470, r: 78, label: 'Marta, the keeper' };

// The inventory strip along the bottom of the screen: two slots, filled
// left to right as the player picks things up.
export const INVENTORY = { x: 24, y: 716, slot: 76, gap: 12, slots: 2 };

// The dialogue box sits just above the inventory strip.
export const DIALOGUE = { x: 24, y: 596, w: 1232, h: 104 };

// The title banner and the objective line at the top of the screen.
export const TITLE = { x: 24, y: 16 };
export const OBJECTIVE = { x: 1256, y: 16 };

// Palette: a cold storm night outside, warm brass and lamplight inside.
export const COLORS = {
  skyTop: '#0b1026',
  skyBottom: '#233457',
  sea: '#16283f',
  wall: '#2a2118',
  wallLight: '#3a2d20',
  floor: '#241a12',
  floorLine: '#17100a',
  brass: '#c9973f',
  brassDark: '#8a6420',
  brassLight: '#f2c96b',
  glass: '#bfe3ff',
  flame: '#ffd27a',
  flameCore: '#fff3c4',
  beam: 'rgba(255, 214, 120, 0.20)',
  text: '#f4ead2',
  textDim: '#c9b896',
  textDim2: '#c9b896',
  panel: 'rgba(12, 10, 8, 0.82)',
  panelEdge: '#c9973f',
  hotspot: '#ffd27a',
  danger: '#ff9d7a',
};

// A tiny seeded generator, so the stars and rain streaks are the same on
// every run and every screenshot. Mulberry32, written out in full.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Eighty stars scattered across the sky, fixed by seed 7.
export const STARS = (() => {
  const rand = mulberry32(7);
  const stars = [];
  for (let i = 0; i < 80; i += 1) {
    stars.push({
      x: 40 + rand() * 1200,
      y: 20 + rand() * 300,
      r: 0.6 + rand() * 1.4,
      twinkle: rand() * Math.PI * 2,
    });
  }
  return stars;
})();

// Sixty rain streaks outside the windows, fixed by seed 11.
export const RAIN = (() => {
  const rand = mulberry32(11);
  const drops = [];
  for (let i = 0; i < 60; i += 1) {
    drops.push({
      x: rand() * 1280,
      y: rand() * 800,
      len: 14 + rand() * 18,
      speed: 420 + rand() * 260,
    });
  }
  return drops;
})();

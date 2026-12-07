// The Last Light — render: everything the player sees, drawn by hand.
//
// One Canvas 2D scene, no images: a stormy night outside three arched
// windows, and inside the lamp room the great lamp, the supply shelf,
// the keeper's desk, and Marta herself. The same draw call paints every
// screen — title, play and won — with the overlays changing, so the
// screenshots are always the game itself, never a mock-up.

import {
  COLORS,
  DIALOGUE,
  HOTSPOTS,
  INVENTORY,
  KEEPER,
  OBJECTIVE,
  RAIN,
  SCREEN_TITLE,
  SCREEN_WON,
  STARS,
  TITLE,
  VIEW,
} from './config.js';
import { objectiveLine } from './world.js';
import { itemBlurb } from './inventory.js';

// --- small drawing helpers -------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

// Wrap text to a width and return the lines, so the dialogue box never
// overflows its panel.
export function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// --- the room ---------------------------------------------------------------

function drawSkyInWindow(ctx, x, y, w, h, time) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Stars, twinkling gently with the clock.
  for (const star of STARS) {
    if (star.x < x || star.x > x + w || star.y < y || star.y > y + h) continue;
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#e8f0ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The moon, low over the sea in the right window.
  if (x > 800) {
    ctx.fillStyle = '#f2ead0';
    ctx.beginPath();
    ctx.arc(x + w - 70, y + 62, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.skyBottom;
    ctx.beginPath();
    ctx.arc(x + w - 82, y + 54, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // The sea at the bottom of the window, with slow wave lines.
  const seaTop = y + h - 58;
  ctx.fillStyle = COLORS.sea;
  ctx.fillRect(x, seaTop, w, 58);
  ctx.strokeStyle = 'rgba(160, 200, 240, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    const waveY = seaTop + 12 + row * 16;
    for (let px = x; px <= x + w; px += 16) {
      const py = waveY + Math.sin(px * 0.03 + time * 1.2 + row * 2) * 3;
      if (px === x) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Rain streaks, falling diagonally, wrapping down the window.
  ctx.strokeStyle = 'rgba(180, 210, 255, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of RAIN) {
    if (drop.x < x || drop.x > x + w || drop.y < y || drop.y > y + h) continue;
    const fall = (drop.y + time * drop.speed) % (h + 40);
    const dy = y + fall - 20;
    ctx.moveTo(drop.x - 6, dy);
    ctx.lineTo(drop.x + 2, dy + drop.len);
  }
  ctx.stroke();
  ctx.restore();
}

function drawWindow(ctx, x, y, w, h, time) {
  drawSkyInWindow(ctx, x, y, w, h, time);
  // The stone arch and mullions around the glass.
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 10;
  ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
  ctx.beginPath();
  ctx.arc(x + w / 2, y, w / 2, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#3a2d1e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.45);
  ctx.lineTo(x + w, y + h * 0.45);
  ctx.stroke();
}

function drawWallAndFloor(ctx) {
  // Planked wooden wall, darker at the edges.
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(0, 0, VIEW.width, 566);
  ctx.strokeStyle = COLORS.wallLight;
  ctx.lineWidth = 2;
  for (let x = 0; x <= VIEW.width; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 566);
    ctx.stroke();
  }
  // Wooden floor with long planks and a worn rug under the lamp.
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, 566, VIEW.width, 234);
  ctx.strokeStyle = COLORS.floorLine;
  ctx.lineWidth = 2;
  for (let y = 580; y < 800; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#4a2c1e';
  ellipse(ctx, 640, 640, 260, 46);
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ellipse(ctx, 640, 640, 236, 38);
  ctx.stroke();
}

// --- the three hotspots ------------------------------------------------------

function drawLamp(ctx, world, time) {
  const cx = 640;
  const lit = world.lampLit;
  const won = world.screen === SCREEN_WON;
  // Warm glow spilling onto the wall when the lamp burns.
  if (lit) {
    const glow = ctx.createRadialGradient(cx, 270, 40, cx, 270, 420);
    glow.addColorStop(0, 'rgba(255, 210, 122, 0.45)');
    glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 420, 0, 840, 566);
  }
  // The sweeping beam after the crank turns: two arms swinging slowly.
  if (won) {
    const sweep = Math.sin(time * 0.5) * 0.9;
    ctx.save();
    ctx.translate(cx, 270);
    ctx.rotate(sweep);
    ctx.fillStyle = COLORS.beam;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(560, -150);
    ctx.lineTo(560, 150);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(560, -150);
    ctx.lineTo(560, 150);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Brass pedestal.
  ctx.fillStyle = COLORS.brassDark;
  ctx.fillRect(cx - 46, 432, 92, 134);
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(cx - 58, 420, 116, 18);
  ctx.fillRect(cx - 58, 552, 116, 14);
  // The Fresnel lens: stacked glass panels in a brass frame.
  const lensTop = 132;
  const lensBottom = 420;
  const lensW = 150;
  if (lit) {
    const flicker = 0.9 + 0.1 * Math.sin(time * 9) * Math.sin(time * 5.3);
    ctx.fillStyle = `rgba(255, 240, 190, ${0.85 * flicker})`;
  } else {
    ctx.fillStyle = '#1d2f45';
  }
  roundRect(ctx, cx - lensW / 2, lensTop, lensW, lensBottom - lensTop, 60);
  ctx.fill();
  // Fresnel rings: horizontal arcs across the glass.
  ctx.strokeStyle = lit ? 'rgba(255, 255, 220, 0.75)' : 'rgba(140, 190, 230, 0.4)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i += 1) {
    const ry = lensTop + 24 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, ry, lensW / 2 - 8, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The flame inside, when lit.
  if (lit) {
    const flicker = 1 + 0.12 * Math.sin(time * 11);
    ctx.fillStyle = COLORS.flameCore;
    ctx.beginPath();
    ctx.ellipse(cx, 300, 16 * flicker, 34 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.flame;
    ctx.beginPath();
    ctx.ellipse(cx, 312, 26 * flicker, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Brass frame: verticals and rings, plus the cap and finial.
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx - lensW / 2, lensTop);
  ctx.lineTo(cx - lensW / 2, lensBottom);
  ctx.moveTo(cx + lensW / 2, lensTop);
  ctx.lineTo(cx + lensW / 2, lensBottom);
  ctx.stroke();
  ctx.lineWidth = 6;
  for (const ry of [lensTop, 200, 276, 352, lensBottom]) {
    ctx.beginPath();
    ctx.moveTo(cx - lensW / 2 - 6, ry);
    ctx.lineTo(cx + lensW / 2 + 6, ry);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.moveTo(cx - 70, lensTop);
  ctx.lineTo(cx + 70, lensTop);
  ctx.lineTo(cx + 46, lensTop - 34);
  ctx.lineTo(cx - 46, lensTop - 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, lensTop - 44, 10, 0, Math.PI * 2);
  ctx.fill();
  // The brass key on the sill, once the lamplight reveals it.
  if (lit && !world.keyTaken) {
    const glint = 0.5 + 0.5 * Math.sin(time * 4);
    ctx.strokeStyle = `rgba(242, 201, 107, ${0.6 + 0.4 * glint})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + 96, 452, 12, 0, Math.PI * 2);
    ctx.moveTo(cx + 96, 464);
    ctx.lineTo(cx + 96, 492);
    ctx.moveTo(cx + 96, 480);
    ctx.lineTo(cx + 108, 480);
    ctx.stroke();
  }
}

function drawOilCanIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // A red oil can: body, spout, handle.
  ctx.fillStyle = '#a33327';
  roundRect(ctx, -16, -8, 34, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.moveTo(18, -2);
  ctx.lineTo(32, -14);
  ctx.lineTo(36, -10);
  ctx.lineTo(20, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7c241b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -8, 12, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#f2c96b';
  ctx.beginPath();
  ctx.arc(8, 5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKeyIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#f2c96b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-10, 0, 9, 0, Math.PI * 2);
  ctx.moveTo(-1, 0);
  ctx.lineTo(20, 0);
  ctx.moveTo(12, 0);
  ctx.lineTo(12, 10);
  ctx.moveTo(20, 0);
  ctx.lineTo(20, 10);
  ctx.stroke();
  ctx.restore();
}

function drawShelf(ctx, world) {
  const x = 96;
  // Two wooden planks on iron brackets.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(x, 396, 224, 14);
  ctx.fillRect(x, 486, 224, 14);
  ctx.strokeStyle = '#2c1e12';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, 396, 224, 14);
  ctx.strokeRect(x, 486, 224, 14);
  // The oil can, until the player takes it.
  if (!world.oilTaken) {
    drawOilCanIcon(ctx, 180, 372, 1.5);
  } else {
    // An empty hook where it hung, and a note of dust.
    ctx.strokeStyle = '#8a6420';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(180, 388, 8, Math.PI, 0);
    ctx.stroke();
  }
  // Jars and a tin on the lower plank.
  ctx.fillStyle = '#5a6b7a';
  roundRect(ctx, 130, 446, 34, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#7a5a3a';
  roundRect(ctx, 200, 452, 30, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#3f5a3a';
  roundRect(ctx, 258, 440, 36, 46, 6);
  ctx.fill();
  // A coiled rope under the shelf.
  ctx.strokeStyle = '#a88a5a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(210, 528, 16 + i * 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDesk(ctx, world, time) {
  const x = 948;
  const topY = 470;
  // Desk top, legs, and the drawer with its brass keyhole.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(x, topY, 244, 16);
  ctx.fillRect(x + 8, topY + 16, 14, 96);
  ctx.fillRect(x + 222, topY + 16, 14, 96);
  ctx.fillStyle = '#3a2817';
  ctx.fillRect(x + 22, topY + 16, 200, 52);
  ctx.strokeStyle = '#2c1e12';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 22, topY + 16, 200, 52);
  // The keyhole: a dark slot, glowing gold once the drawer is open.
  ctx.fillStyle = world.drawerOpen ? '#f2c96b' : '#120c06';
  ctx.beginPath();
  ctx.arc(x + 122, topY + 38, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 119, topY + 38, 6, 14);
  // The logbook, open on the desk; its pages show once the drawer opens.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(x + 40, topY - 4);
  ctx.lineTo(x + 96, topY - 12);
  ctx.lineTo(x + 96, topY + 2);
  ctx.lineTo(x + 40, topY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 96, topY - 12);
  ctx.lineTo(x + 152, topY - 4);
  ctx.lineTo(x + 152, topY + 6);
  ctx.lineTo(x + 96, topY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 48, topY - 2 + i * 3);
    ctx.lineTo(x + 88, topY - 6 + i * 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 104, topY - 6 + i * 3);
    ctx.lineTo(x + 144, topY - 2 + i * 3);
    ctx.stroke();
  }
  // A candle in a brass holder, burning low.
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(x + 186, topY - 8, 22, 8);
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(x + 192, topY - 30, 10, 22);
  const flameWobble = Math.sin(time * 7) * 1.5;
  ctx.fillStyle = COLORS.flame;
  ctx.beginPath();
  ctx.ellipse(x + 197 + flameWobble, topY - 38, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // The crank handle, resting on the desk once the drawer is open.
  if (world.drawerOpen) {
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 30, topY - 22);
    ctx.lineTo(x + 30, topY - 40);
    ctx.lineTo(x + 52, topY - 40);
    ctx.stroke();
    ctx.fillStyle = '#8a6420';
    ctx.beginPath();
    ctx.arc(x + 52, topY - 40, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKeeper(ctx, world, time) {
  const kx = KEEPER.x;
  const baseY = 622;
  const bob = Math.sin(time * 1.1) * 2;
  // Her lantern glows warm at her side.
  const lanternGlow = ctx.createRadialGradient(kx + 62, 520 + bob, 6, kx + 62, 520 + bob, 90);
  lanternGlow.addColorStop(0, 'rgba(255, 200, 110, 0.35)');
  lanternGlow.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.fillRect(kx - 30, 420, 190, 200);
  // Long dark dress and shawl, a silhouette that reads at a glance.
  ctx.fillStyle = '#1c222c';
  ctx.beginPath();
  ctx.moveTo(kx - 34, baseY);
  ctx.lineTo(kx - 22, 500 + bob);
  ctx.lineTo(kx + 22, 500 + bob);
  ctx.lineTo(kx + 34, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a1f1f';
  ctx.beginPath();
  ctx.moveTo(kx - 30, 508 + bob);
  ctx.quadraticCurveTo(kx - 44, 556 + bob, kx - 26, 566 + bob);
  ctx.lineTo(kx + 26, 566 + bob);
  ctx.quadraticCurveTo(kx + 44, 556 + bob, kx + 30, 508 + bob);
  ctx.closePath();
  ctx.fill();
  // Her arm, reaching down to the lantern.
  ctx.strokeStyle = '#1c222c';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(kx + 20, 512 + bob);
  ctx.lineTo(kx + 56, 540 + bob);
  ctx.stroke();
  // The lantern itself.
  ctx.strokeStyle = '#3a2d1e';
  ctx.lineWidth = 3;
  ctx.strokeRect(kx + 50, 540 + bob, 24, 30);
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(kx + 54, 544 + bob, 16, 22);
  // Head, grey bun, and her face turned toward the lamp.
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath();
  ctx.arc(kx - 6, 472 + bob, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfc8bd';
  ctx.beginPath();
  ctx.arc(kx - 10, 456 + bob, 16, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(kx - 24, 458 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  // A small speech bubble, so the player knows she talks.
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.arc(kx + 44, 420 + bob, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(kx + 34, 434 + bob);
  ctx.lineTo(kx + 26, 448 + bob);
  ctx.lineTo(kx + 44, 436 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('…', kx + 44, 422 + bob);
  ctx.globalAlpha = 1;
}

// --- hotspots, HUD and overlays ----------------------------------------------

function drawHotspotRings(ctx, world, input, time) {
  for (const key of Object.keys(HOTSPOTS)) {
    const h = HOTSPOTS[key];
    const cx = h.x + h.w / 2;
    const cy = h.y + h.h / 2;
    const hovered = input.hovered === h.id;
    const pulse = 0.55 + 0.35 * Math.sin(time * 2.6 + cx);
    ctx.save();
    ctx.globalAlpha = hovered ? 1 : pulse;
    ctx.strokeStyle = COLORS.hotspot;
    ctx.lineWidth = hovered ? 4 : 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, h.w / 2 + 8, h.h / 2 + 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // A small hand pointer at the ring's top, so it reads as clickable.
    ctx.fillStyle = COLORS.hotspot;
    ctx.beginPath();
    ctx.arc(cx, h.y - 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2118';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦', cx, h.y - 13);
    ctx.restore();
    if (hovered) {
      ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
      ctx.font = 'bold 15px Georgia, serif';
      const labelWidth = ctx.measureText(h.label).width + 20;
      roundRect(ctx, cx - labelWidth / 2, h.y - 46, labelWidth, 26, 8);
      ctx.fill();
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.label, cx, h.y - 32);
    }
  }
  // The keeper's own hover label.
  if (input.hovered === 'keeper') {
    ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
    ctx.font = 'bold 15px Georgia, serif';
    const labelWidth = ctx.measureText(KEEPER.label).width + 20;
    roundRect(ctx, KEEPER.x - labelWidth / 2, KEEPER.y - KEEPER.r - 34, labelWidth, 26, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(KEEPER.label, KEEPER.x, KEEPER.y - KEEPER.r - 20);
  }
}

function drawItemIcon(ctx, item, x, y) {
  if (item.id === 'oil-can') drawOilCanIcon(ctx, x, y, 1.1);
  else if (item.id === 'brass-key') drawKeyIcon(ctx, x, y, 1.1);
}

function drawInventoryStrip(ctx, world, input) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 12, INVENTORY.y - 12, VIEW.width - 24, INVENTORY.slot + 24, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 12, INVENTORY.y - 12, VIEW.width - 24, INVENTORY.slot + 24, 12);
  ctx.stroke();
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', 24, INVENTORY.y + INVENTORY.slot / 2);
  for (let i = 0; i < INVENTORY.slots; i += 1) {
    const left = INVENTORY.x + 150 + i * (INVENTORY.slot + INVENTORY.gap);
    const top = INVENTORY.y;
    const item = world.inventory[i];
    const hovered = input.hoveredSlot === i && item;
    const selected = item && world.selectedItem === item.id;
    ctx.fillStyle = selected ? 'rgba(242, 201, 107, 0.25)' : 'rgba(255, 255, 255, 0.05)';
    roundRect(ctx, left, top, INVENTORY.slot, INVENTORY.slot, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? COLORS.brassLight : hovered ? COLORS.hotspot : '#6a5a42';
    ctx.lineWidth = selected || hovered ? 3 : 2;
    roundRect(ctx, left, top, INVENTORY.slot, INVENTORY.slot, 10);
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, left + INVENTORY.slot / 2 - 4, top + 30);
      ctx.fillStyle = COLORS.text;
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.name, left + INVENTORY.slot / 2, top + INVENTORY.slot - 10);
    } else {
      ctx.fillStyle = '#6a5a42';
      ctx.font = '20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('·', left + INVENTORY.slot / 2, top + INVENTORY.slot / 2 + 2);
    }
  }
  // A hint about the selected item, or the objective, at the strip's right.
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const selected = world.inventory.find((held) => held.id === world.selectedItem);
  ctx.fillText(
    selected ? itemBlurb(selected) : 'Click a hotspot — or Marta — to interact.',
    VIEW.width - 28,
    INVENTORY.y + INVENTORY.slot / 2,
  );
}

function drawDialogueBox(ctx, world) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.stroke();
  ctx.fillStyle = COLORS.brassLight;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('MARTA', DIALOGUE.x + 20, DIALOGUE.y + 12);
  ctx.fillStyle = COLORS.text;
  ctx.font = '17px Georgia, serif';
  const lines = wrapText(ctx, world.dialogue, DIALOGUE.w - 40);
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, DIALOGUE.x + 20, DIALOGUE.y + 36 + i * 22);
  });
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('THE LAST LIGHT', TITLE.x, TITLE.y);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'right';
  const objective = objectiveLine(world);
  ctx.fillText(objective, OBJECTIVE.x, OBJECTIVE.y + 4);
}

function drawTitleOverlay(ctx, world, time) {
  // A banner across the top, so the lamp room — lamp, keeper, hotspots —
  // stays visible behind the title instead of hiding under a panel.
  ctx.fillStyle = 'rgba(8, 8, 14, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(12, 10, 8, 0.78)';
  roundRect(ctx, 240, 30, 800, 132, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 240, 30, 800, 132, 16);
  ctx.stroke();
  ctx.fillStyle = COLORS.brassLight;
  ctx.font = 'bold 48px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('THE LAST LIGHT', 640, 52);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('A lighthouse keeper\'s last night', 640, 116);
  ctx.fillStyle = COLORS.text;
  ctx.font = '16px Georgia, serif';
  const lines = wrapText(ctx, 'The storm is coming in. Light the great lamp, find what the light reveals, and turn the crank — one last time.', 760);
  lines.forEach((line, i) => ctx.fillText(line, 640, 186 + i * 24));
  // The prompt stays at full strength: a pulsing alpha would land near
  // invisible at the screenshot's fixed clock.
  ctx.fillStyle = COLORS.brassLight;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('— Click anywhere to begin —', 640, 238);
  void world;
}

function drawWonOverlay(ctx) {
  ctx.fillStyle = 'rgba(8, 8, 14, 0.35)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(12, 10, 8, 0.72)';
  roundRect(ctx, 290, 190, 700, 240, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 190, 700, 240, 16);
  ctx.stroke();
  ctx.fillStyle = COLORS.brassLight;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('THE LIGHT SWEEPS THE SEA', 640, 216);
  ctx.fillStyle = COLORS.text;
  ctx.font = '18px Georgia, serif';
  const lines = wrapText(ctx, 'Three turns of the crank, and the beam is out over the black water. Dawn will find the ships safe. Marta hangs up her keys — her last night is done.', 620);
  lines.forEach((line, i) => ctx.fillText(line, 640, 276 + i * 26));
  ctx.fillStyle = COLORS.brassLight;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('— Click to play again —', 640, 386);
}

// --- the frame -----------------------------------------------------------------

export function render(ctx, world, input, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWallAndFloor(ctx);
  drawWindow(ctx, 70, 50, 330, 270, time);
  drawWindow(ctx, 490, 40, 300, 300, time);
  drawWindow(ctx, 880, 50, 330, 270, time);
  drawShelf(ctx, world);
  drawDesk(ctx, world, time);
  drawLamp(ctx, world, time);
  drawKeeper(ctx, world, time);
  drawHotspotRings(ctx, world, input, time);
  drawTopBar(ctx, world);
  drawDialogueBox(ctx, world);
  drawInventoryStrip(ctx, world, input);
  if (world.toast && Date.now() < world.toastUntil) {
    ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
    ctx.font = 'italic 15px Georgia, serif';
    const w = ctx.measureText(world.toast).width + 24;
    roundRect(ctx, 640 - w / 2, 556, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.toast, 640, 572);
  }
  if (world.screen === SCREEN_TITLE) drawTitleOverlay(ctx, world, time);
  if (world.screen === SCREEN_WON) drawWonOverlay(ctx);
}

// Frostbloom input: mouse clicks on beds, moths, panels and buttons, plus
// the keyboard. Hit-testing lives here; the game logic lives in state.js.

import { CROP_ORDER } from './crops.js';
import { buySeed, harvestPlot, plantSeed, shooMoth, toggleLamp, waterPlot, endDay, restartSeason } from './state.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';

export const TOOLS = [
  { id: 'can', name: 'Watering Can', key: '1' },
  { id: 'trowel', name: 'Trowel', key: '2' },
  { id: 'basket', name: 'Harvest Basket', key: '3' },
  { id: 'lamp', name: 'Heat Lamp', key: '4' },
];

/** Layout constants shared with render.js (same numbers, one source). */
export const LAYOUT = {
  topBar: 58,
  calendar: 34,
  leftW: 232,
  rightX: 1016,
  gardenX: 232,
  gardenY: 92,
  gardenW: 784,
  gardenH: 648,
  bottomBar: 60,
  plotGap: 14,
  plotCols: 4,
  plotRows: 3,
};

/** A bed's rectangle, by plot index 0..11. */
export function plotRect(index) {
  const col = index % LAYOUT.plotCols;
  const row = Math.floor(index / LAYOUT.plotCols);
  const w = (LAYOUT.gardenW - LAYOUT.plotGap * (LAYOUT.plotCols + 1)) / LAYOUT.plotCols;
  const h = (LAYOUT.gardenH - LAYOUT.plotGap * (LAYOUT.plotRows + 1) - 96) / LAYOUT.plotRows;
  return {
    x: LAYOUT.gardenX + LAYOUT.plotGap + col * (w + LAYOUT.plotGap),
    y: LAYOUT.gardenY + LAYOUT.plotGap + row * (h + LAYOUT.plotGap),
    w, h,
  };
}

/** Which plot, if any, holds a point. */
export function plotAt(x, y) {
  for (let i = 0; i < 12; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

/** Whether a point is inside a rectangle. */
function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** The seed-packet row rectangles (left panel). */
export function seedRowRect(i) {
  return { x: 12, y: 150 + i * 46, w: 208, h: 42 };
}

/** The tool button rectangles (left panel). */
export function toolRect(i) {
  return { x: 12 + i * 53, y: 462, w: 49, h: 52 };
}

/** The market card rectangles (right panel). */
export function marketRect(i) {
  return { x: 1028, y: 470 + i * 62, w: 240, h: 56 };
}

/** The End Day button rectangle (bottom bar). */
export const END_DAY_RECT = { x: 1092, y: 748, w: 176, h: 44 };

/** Convert a mouse event to canvas coordinates (canvas is 1280x800). */
function canvasPoint(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - r.left) / r.width) * 1280,
    y: ((ev.clientY - r.top) / r.height) * 800,
  };
}

/** Use the selected tool on a plot; returns the note to show, if any. */
function useToolOnPlot(state, index) {
  if (state.selectedTool === 'can') { sfx.water(); return waterPlot(state, index); }
  if (state.selectedTool === 'trowel') { sfx.plant(); return plantSeed(state, index); }
  if (state.selectedTool === 'basket') { sfx.harvest(); return harvestPlot(state, index); }
  if (state.selectedTool === 'lamp') { sfx.lamp(); return toggleLamp(state, index); }
  return null;
}

/** Wire mouse and keyboard to the game. */
export function attachInput(canvas, state) {
  canvas.addEventListener('mousemove', (ev) => {
    const p = canvasPoint(canvas, ev);
    state.hover.x = p.x;
    state.hover.y = p.y;
    state.hover.plot = plotAt(p.x, p.y);
    let moth = -1;
    state.moths.forEach((m, i) => {
      if (Math.hypot(m.x - p.x, m.y - p.y) < 26) moth = i;
    });
    state.hover.moth = moth;
  });

  canvas.addEventListener('click', (ev) => {
    ensureAudio();
    if (state.screen === 'season-end') {
      const p = canvasPoint(canvas, ev);
      if (inside(p.x, p.y, { x: 540, y: 560, w: 200, h: 52 })) {
        restartSeason(state);
        sfx.day();
      }
      return;
    }
    const p = canvasPoint(canvas, ev);
    // End Day button.
    if (inside(p.x, p.y, END_DAY_RECT)) {
      sfx.day();
      endDay(state);
      return;
    }
    // Seed packets.
    for (let i = 0; i < CROP_ORDER.length; i++) {
      if (inside(p.x, p.y, seedRowRect(i))) {
        state.selectedSeed = CROP_ORDER[i];
        state.selectedTool = 'trowel';
        sfx.click();
        return;
      }
    }
    // Tool belt.
    for (let i = 0; i < TOOLS.length; i++) {
      if (inside(p.x, p.y, toolRect(i))) {
        state.selectedTool = TOOLS[i].id;
        sfx.click();
        return;
      }
    }
    // Market cards.
    for (let i = 0; i < 3; i++) {
      if (inside(p.x, p.y, marketRect(i))) {
        const note = buySeed(state, marketCrop(state, i));
        if (note) sfx.error();
        else sfx.coin();
        if (note) state.messages.push({ text: note, t: 3 });
        return;
      }
    }
    // A frost moth.
    if (state.hover.moth >= 0) {
      sfx.moth();
      shooMoth(state, state.hover.moth);
      return;
    }
    // A bed.
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) {
      const note = useToolOnPlot(state, plot);
      if (note) {
        sfx.error();
        state.messages.push({ text: note, t: 3 });
      }
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key >= '1' && ev.key <= '4') {
      state.selectedTool = TOOLS[Number(ev.key) - 1].id;
      sfx.click();
    } else if (ev.key === 'q' || ev.key === 'Q') {
      const i = CROP_ORDER.indexOf(state.selectedSeed);
      state.selectedSeed = CROP_ORDER[(i + 1) % CROP_ORDER.length];
      state.selectedTool = 'trowel';
    } else if (ev.key === 'e' || ev.key === 'E') {
      const i = CROP_ORDER.indexOf(state.selectedSeed);
      state.selectedSeed = CROP_ORDER[(i - 1 + CROP_ORDER.length) % CROP_ORDER.length];
      state.selectedTool = 'trowel';
    } else if (ev.key === ' ') {
      ev.preventDefault();
      if (state.screen === 'play') { sfx.day(); endDay(state); }
    } else if (ev.key === 'm' || ev.key === 'M') {
      toggleMute();
    } else if (ev.key === 'h' || ev.key === 'H') {
      state.help = !state.help;
    } else if (ev.key === 'p' || ev.key === 'P') {
      state.paused = !state.paused;
    } else if (ev.key === 'r' || ev.key === 'R') {
      if (state.screen === 'season-end') restartSeason(state);
    }
  });
}

/** The market's three offered crops for today (rotates by day). */
export function marketCrop(state, slot) {
  const order = [...CROP_ORDER];
  const shift = state.day % CROP_ORDER.length;
  const rotated = order.slice(shift).concat(order.slice(0, shift));
  return rotated[slot * 2];
}

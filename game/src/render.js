// Frostbloom renderer: every pixel of the winter garden is drawn on one
// canvas — the beds, the crops at each growth stage, Wren with the watering
// can in hand, and the full HUD (tasks, meters, calendar, market, data bar).

import { CROPS, CROP_ORDER, STAGE_NAMES, growthStage, isRipe } from './crops.js';
import { SEASON_DAYS, bonusCropForDay, taskProgress, sellPrice } from './state.js';
import { LAYOUT, plotRect, seedRowRect, toolRect, marketRect, END_DAY_RECT, TOOLS } from './input.js';
import { marketCrop } from './input.js';
import { isMuted } from './audio.js';

const W = 1280;
const H = 800;

/** Round a rectangle path. */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A panel with a soft fill and border. */
function panel(ctx, x, y, w, h, fill = 'rgba(16,32,52,0.92)', stroke = 'rgba(125,249,232,0.25)') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** A small section label. */
function label(ctx, text, x, y, color = '#7df9e8', size = 13) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

/** A horizontal meter with a label and a numeric readout. */
function meter(ctx, x, y, w, title, value, color, note) {
  label(ctx, title, x, y, '#b8d4e8', 12);
  ctx.fillStyle = '#0a1626';
  rr(ctx, x, y + 6, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x, y + 6, Math.max(6, (w * value) / 100), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#e8f4f8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(value)}${note || ''}`, x + w, y + 11);
  ctx.textAlign = 'left';
}

/** Format seconds as mm:ss. */
function mmss(s) {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/** The weather glyph for a forecast code. */
function weatherGlyph(w) {
  if (w === 'clear') return '☀';
  if (w === 'snow') return '❄';
  if (w === 'frost') return '🧊';
  return '🌨';
}

/** The weather's name. */
function weatherName(w) {
  if (w === 'clear') return 'Clear';
  if (w === 'snow') return 'Snow';
  if (w === 'frost') return 'Frost night';
  return 'Storm';
}

// ---------------------------------------------------------------- plants

/** Draw one crop at a growth stage, centred at (x, y) on the soil line. */
function drawPlant(ctx, cropId, stage, x, y, s, t) {
  const c = CROPS[cropId];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (stage === 0) {
    // A freshly sown seed: a small mound and three seed dots.
    ctx.fillStyle = '#4a3423';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9a0';
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(dx, -3, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Two sprout leaves.
    ctx.strokeStyle = c.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-3, -12, -8, -18);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3, -12, 9, -17);
    ctx.stroke();
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.ellipse(-9, -19, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(10, -18, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawMaturePlant(ctx, cropId, stage, t);
  }
  ctx.restore();
}

/** Stages 2–4: the crop's own recognisable shape. */
function drawMaturePlant(ctx, cropId, stage, t) {
  const c = CROPS[cropId];
  const sway = Math.sin(t * 1.4 + cropId.length) * 1.5;
  ctx.translate(sway, 0);
  if (cropId === 'frostkale') {
    // Wide ruffled blue-green leaves.
    ctx.fillStyle = c.leaf;
    for (const [dx, dy, rx, ry, rot] of [[-14, -14, 15, 9, -0.5], [14, -14, 15, 9, 0.5], [0, -24, 16, 11, 0], [-8, -30, 12, 8, -0.3], [9, -30, 12, 8, 0.3]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = c.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -18, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 4) {
      ctx.fillStyle = '#dff5e6';
      ctx.beginPath();
      ctx.ellipse(-12, -26, 5, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(12, -26, 5, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'icicle-radish') {
    // Crimson leaves, pale root tip poking from the soil.
    ctx.fillStyle = c.leaf;
    for (const [dx, dy, rot] of [[-10, -16, -0.7], [0, -22, 0], [10, -16, 0.7], [-5, -28, -0.2], [6, -28, 0.2]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 7, 12, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 3) {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -2, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b8455e';
      ctx.beginPath();
      ctx.ellipse(0, -6, 9, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropId === 'mooncarrot') {
    // Feathery silver-blue tops; the orange root shows when ripe.
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 2.5;
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(Math.sin(a) * 14, -18, Math.sin(a) * 20, -30 - Math.abs(a) * -6);
      ctx.stroke();
    }
    if (stage === 4) {
      ctx.fillStyle = c.fruit;
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(6, -4);
      ctx.lineTo(0, 14);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cropId === 'snowpea') {
    // A climbing vine with curls and hanging pods.
    ctx.strokeStyle = c.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-12, -16, -4, -32);
    ctx.quadraticCurveTo(4, -44, -2, -52);
    ctx.stroke();
    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(8, -34, 6, 0.3, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = c.leaf;
    for (const [dx, dy] of [[-10, -22], [6, -30], [-4, -44]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 8, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 3) {
      ctx.fillStyle = c.fruit;
      for (const [dx, dy] of [[-12, -12], [8, -20], [-2, -36]]) {
        rr(ctx, dx - 3, dy - 8, 6, 16, 3);
        ctx.fill();
      }
    }
  } else if (cropId === 'ember-pepper') {
    // Dark bush with glowing ember peppers.
    ctx.fillStyle = c.leaf;
    for (const [dx, dy, rx, ry] of [[-13, -16, 13, 10, 0], [13, -16, 13, 10, 0], [0, -28, 15, 12, 0], [0, -12, 12, 8, 0]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 3) {
      const glow = 0.5 + Math.sin(t * 3) * 0.2;
      ctx.fillStyle = `rgba(255,90,42,${0.35 + glow * 0.3})`;
      for (const [dx, dy] of [[-12, -8], [12, -10], [0, -20]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = c.fruit;
      for (const [dx, dy] of [[-12, -8], [12, -10], [0, -20]]) {
        ctx.beginPath();
        ctx.ellipse(dx, dy, 5, 7, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (cropId === 'glowberry') {
    // Round bush with berries that glow at dusk.
    ctx.fillStyle = c.leaf;
    for (const [dx, dy, r] of [[-12, -14, 12], [12, -14, 12], [0, -26, 14], [-6, -8, 10], [7, -8, 10]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage >= 3) {
      const pulse = 0.6 + Math.sin(t * 2.4) * 0.35;
      for (const [dx, dy] of [[-12, -18], [10, -24], [0, -12], [14, -8], [-14, -6]]) {
        ctx.fillStyle = `rgba(125,249,232,${0.3 * pulse})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.fruit;
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// ---------------------------------------------------------------- Wren

/** Wren, the keeper — a big hand-drawn gardener with the watering can in hand. */
function drawWren(ctx, state, x, y, t) {
  const bob = Math.sin(t * 1.8) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Boots.
  ctx.fillStyle = '#5a3a22';
  rr(ctx, -16, -12, 13, 12, 3);
  ctx.fill();
  rr(ctx, 3, -12, 13, 12, 3);
  ctx.fill();
  // Red coat.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-20, -12);
  ctx.quadraticCurveTo(-26, -58, -14, -64);
  ctx.lineTo(14, -64);
  ctx.quadraticCurveTo(26, -58, 20, -12);
  ctx.quadraticCurveTo(0, -6, -20, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#96281b';
  ctx.fillRect(-20, -16, 40, 5);
  // Buttons.
  ctx.fillStyle = '#f4d35e';
  for (const by of [-52, -40, -28]) {
    ctx.beginPath();
    ctx.arc(0, by, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Teal scarf, fluttering.
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath();
  ctx.moveTo(-12, -62);
  ctx.quadraticCurveTo(0, -70, 13, -62);
  ctx.lineTo(11, -54);
  ctx.quadraticCurveTo(0, -60, -11, -54);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -58);
  ctx.quadraticCurveTo(22 + Math.sin(t * 2.2) * 3, -48, 18, -34);
  ctx.lineTo(10, -36);
  ctx.quadraticCurveTo(12, -48, 4, -56);
  ctx.closePath();
  ctx.fill();
  // Head and hair bun.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -80, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath();
  ctx.arc(0, -84, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -98, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.arc(0, -98, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  // Eyes and smile.
  ctx.fillStyle = '#1d3557';
  ctx.beginPath();
  ctx.arc(-5.5, -80, 1.8, 0, Math.PI * 2);
  ctx.arc(5.5, -80, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -75, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(230,57,70,0.5)';
  ctx.beginPath();
  ctx.arc(-9, -74, 2.6, 0, Math.PI * 2);
  ctx.arc(9, -74, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Arm holding the copper watering can.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -56);
  ctx.quadraticCurveTo(30, -48, 38, -36);
  ctx.stroke();
  // The can itself.
  ctx.fillStyle = '#b87333';
  ctx.beginPath();
  ctx.moveTo(34, -40);
  ctx.lineTo(52, -40);
  ctx.lineTo(50, -22);
  ctx.lineTo(36, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a24';
  ctx.fillRect(38, -44, 10, 5);
  ctx.strokeStyle = '#b87333';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(52, -34);
  ctx.quadraticCurveTo(62, -30, 64, -20);
  ctx.stroke();
  // Water droplets when the can is the selected tool.
  if (state.selectedTool === 'can') {
    ctx.fillStyle = 'rgba(125,200,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const dy = ((t * 60 + i * 13) % 34);
      const dx = 64 + Math.sin(i * 2.1) * 3;
      ctx.beginPath();
      ctx.ellipse(dx, -18 + dy, 2.2, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- moths

/** A frost moth drifting over the beds. */
function drawMoth(ctx, moth, t) {
  const flap = Math.sin(t * 14 + moth.t * 3) * 0.7;
  ctx.save();
  ctx.translate(moth.x, moth.y);
  ctx.fillStyle = 'rgba(220,235,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(-7, -3 * flap, 9, 5, -0.5 - flap * 0.3, 0, Math.PI * 2);
  ctx.ellipse(7, -3 * flap, 9, 5, 0.5 + flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fa8c8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a7ba6';
  ctx.beginPath();
  ctx.arc(-2, -6, 1.6, 0, Math.PI * 2);
  ctx.arc(2, -6, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- frame

/** The whole frame: sky, panels, garden, Wren, HUD and data bar. */
export function drawGame(ctx, state, t) {
  const night = state.timeOfDay > 0.72;
  const dusk = state.timeOfDay > 0.55 && state.timeOfDay <= 0.72;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { sky.addColorStop(0, '#0a1424'); sky.addColorStop(1, '#16283d'); }
  else if (dusk) { sky.addColorStop(0, '#2c3e63'); sky.addColorStop(1, '#4a5d7e'); }
  else { sky.addColorStop(0, '#274b6d'); sky.addColorStop(1, '#3d6b8e'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawLeftPanel(ctx, state);
  drawGarden(ctx, state, t, night);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawMessages(ctx, state);
  if (state.help) drawHelp(ctx);
  if (state.screen === 'season-end') drawSeasonEnd(ctx, state);
  // Snow over everything.
  ctx.fillStyle = '#ffffff';
  for (const f of state.snow) {
    ctx.globalAlpha = f.a;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Night dim over the garden only.
  if (night) {
    ctx.fillStyle = 'rgba(6,12,28,0.28)';
    ctx.fillRect(LAYOUT.gardenX, LAYOUT.gardenY, LAYOUT.gardenW, LAYOUT.gardenH);
  }
}

/** The top bar: title carrying four numbers, coins, score, day countdown. */
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,38,0.95)';
  ctx.fillRect(0, 0, W, LAYOUT.topBar);
  ctx.fillStyle = '#f4d35e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('❄ FROSTBLOOM', 16, 36);
  ctx.fillStyle = '#7df9e8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WINTER GARDEN · WREN HOLLOW', 252, 35);
  // Four numbered pills: day, plots, coins, moths.
  const planted = state.plots.filter((p) => p.crop !== null).length;
  const pills = [
    `DAY ${state.day}/${SEASON_DAYS}`,
    `${planted}/12 PLOTS`,
    `${state.coins} COINS`,
    `${state.moths.length} MOTHS`,
  ];
  let px = 480;
  for (const pill of pills) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(pill).width + 22;
    ctx.fillStyle = 'rgba(244,211,94,0.16)';
    rr(ctx, px, 13, w, 32, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,211,94,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(pill, px + w / 2, 35);
    px += w + 10;
  }
  // Score and the day countdown.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8f4f8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score}`, 1010, 27);
  ctx.fillStyle = '#b8d4e8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`DAY ENDS ${mmss(state.daySecondsLeft)}`, 1010, 45);
  // Countdown bar.
  ctx.fillStyle = '#0a1626';
  rr(ctx, 1040, 16, 140, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.daySecondsLeft < 15 ? '#e63946' : '#7df9e8';
  rr(ctx, 1040, 16, Math.max(4, (140 * state.daySecondsLeft) / 75), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#b8d4e8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DAY', 1040, 44);
  ctx.textAlign = 'right';
  ctx.fillText(state.paused ? '❚❚ PAUSED' : (state.demo ? 'PHOTO MODE' : '● LIVE'), 1264, 44);
  ctx.textAlign = 'left';
}

/** The season calendar: Dec 1–12 with the bonus week marked. */
function drawCalendar(ctx, state) {
  const y = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(23,42,66,0.95)';
  ctx.fillRect(0, y, W, LAYOUT.calendar);
  label(ctx, 'DECEMBER', 16, y + 22, '#f4d35e', 13);
  const cellW = 30;
  const startX = 120;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const x = startX + (d - 1) * (cellW + 6);
    const isToday = d === state.day;
    const isPast = d < state.day;
    const inBonusWeek = Math.ceil(d / 4) === Math.ceil(state.day / 4);
    ctx.fillStyle = isToday ? '#f4d35e' : inBonusWeek ? 'rgba(125,249,232,0.22)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x, y + 5, cellW, 24, 5);
    ctx.fill();
    ctx.fillStyle = isToday ? '#1d3557' : isPast ? '#7d9bb5' : '#e8f4f8';
    ctx.font = `bold ${isToday ? 14 : 12}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, y + 22);
    if (isPast) {
      ctx.strokeStyle = '#7df9e8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 17);
      ctx.lineTo(x + 14, y + 22);
      ctx.lineTo(x + 22, y + 10);
      ctx.stroke();
    }
  }
  const bonus = CROPS[bonusCropForDay(state.day)];
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7df9e8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`WEEK ${Math.ceil(state.day / 4)} BONUS: ${bonus.name.toUpperCase()} SELLS ×2`, W - 16, y + 22);
  ctx.textAlign = 'left';
}

/** A vector icon for a tool, drawn so it renders on any system font. */
function drawToolIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (id === 'can') {
    // Copper watering can with a droplet.
    ctx.fillStyle = '#b87333';
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(8, -4);
    ctx.lineTo(6, 8);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b87333';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.quadraticCurveTo(14, 2, 15, 8);
    ctx.stroke();
    ctx.fillStyle = '#4da6ff';
    ctx.beginPath();
    ctx.ellipse(15, 12, 2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'trowel') {
    // Trowel: wooden handle, steel blade.
    ctx.strokeStyle = '#8a5a24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-2, -2);
    ctx.stroke();
    ctx.fillStyle = '#c8d4dc';
    ctx.beginPath();
    ctx.moveTo(-2, -3);
    ctx.lineTo(10, 2);
    ctx.lineTo(4, 12);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'basket') {
    // Harvest basket.
    ctx.strokeStyle = '#8a5a24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(10, 2);
    ctx.lineTo(7, 11);
    ctx.lineTo(-7, 11);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2, 8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.arc(-4, -1, 3.4, 0, Math.PI * 2);
    ctx.arc(4, -2, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'lamp') {
    // Heat lamp: glowing bulb on a stand.
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ctx.beginPath();
    ctx.arc(0, -2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 12);
    ctx.moveTo(-6, 12);
    ctx.lineTo(6, 12);
    ctx.stroke();
  }
  ctx.restore();
}

/** The left panel: seed packets, tool belt, meters, crop notes. */
function drawLeftPanel(ctx, state) {
  const x = 8;
  panel(ctx, x, LAYOUT.gardenY, 216, 648);
  label(ctx, '🌱 SEED PACKETS', x + 12, 122);
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const c = CROPS[id];
    const r = seedRowRect(i);
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? 'rgba(244,211,94,0.22)' : 'rgba(255,255,255,0.05)';
    rr(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f4d35e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Mini plant glyph.
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.ellipse(r.x + 20, r.y + 22, 9, 6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(r.x + 28, r.y + 22, 9, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 24, r.y + 16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8f4f8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(c.name, r.x + 42, r.y + 18);
    ctx.fillStyle = '#b8d4e8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${c.days}d · ${c.seedCost}c seed · sells ${c.sellPrice}c`, r.x + 42, r.y + 34);
    ctx.fillStyle = '#f4d35e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.seeds[id]}`, r.x + r.w - 10, r.y + 26);
    ctx.textAlign = 'left';
  }
  label(ctx, '🧰 TOOLS  (keys 1–4)', x + 12, 452);
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    const selected = state.selectedTool === TOOLS[i].id;
    ctx.fillStyle = selected ? 'rgba(125,249,232,0.28)' : 'rgba(255,255,255,0.06)';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#7df9e8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    drawToolIcon(ctx, TOOLS[i].id, r.x + r.w / 2, r.y + 22);
    ctx.fillStyle = '#b8d4e8';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(TOOLS[i].key, r.x + r.w / 2, r.y + 45);
    ctx.textAlign = 'left';
  }
  const sel = CROPS[state.selectedSeed];
  label(ctx, 'METERS', x + 12, 540);
  const lampCount = state.plots.filter((p) => p.lamp).length;
  const sunlight = Math.round(Math.max(4, Math.sin(Math.PI * Math.min(1, state.timeOfDay)) * 92) * (state.weather.today === 'clear' ? 1 : state.weather.today === 'snow' ? 0.75 : 0.6));
  const heat = Math.max(5, Math.min(100, 42 + lampCount * 7 + (state.weather.today === 'clear' ? 12 : 0) - (state.weather.today === 'frost' ? 16 : 0) - (state.timeOfDay > 0.72 ? 10 : 0)));
  meter(ctx, x + 12, 552, 192, '💧 WATER TANK', state.waterTank, '#4da6ff', '%');
  meter(ctx, x + 12, 596, 192, '☀ SUNLIGHT', sunlight, '#f4d35e', '%');
  meter(ctx, x + 12, 640, 192, '🔥 GREENHOUSE HEAT', heat, '#ff7a3d', '%');
  // Selected crop note.
  ctx.fillStyle = 'rgba(244,211,94,0.12)';
  rr(ctx, x + 12, 676, 192, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`${sel.name} — ${sel.days} day${sel.days > 1 ? 's' : ''}`, x + 20, 694);
  ctx.fillStyle = '#d8e8f4';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(sel.blurb, x + 20, 712);
  if (sel.needsLight) ctx.fillText('Needs a heat lamp at night.', x + 20, 724);
  else if (!sel.hardy) ctx.fillText('Hates hard frost — lamp it.', x + 20, 724);
}

/** The garden: beds, crops, lamps, moths and Wren. */
function drawGarden(ctx, state, t, night) {
  // Soil ground.
  ctx.fillStyle = '#1a2f22';
  rr(ctx, LAYOUT.gardenX, LAYOUT.gardenY, LAYOUT.gardenW, LAYOUT.gardenH, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc(LAYOUT.gardenX + ((i * 173) % 760) + 12, LAYOUT.gardenY + ((i * 97) % 620) + 12, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12; i++) drawBed(ctx, state, i, t, night);
  for (const moth of state.moths) drawMoth(ctx, moth, t);
  // Wren's corner: sign, compost, Wren with the can.
  drawWren(ctx, state, 330, 726, t);
  ctx.fillStyle = '#6b4a2f';
  rr(ctx, 470, 700, 92, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WREN HOLLOW', 516, 719);
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.ellipse(620, 718, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5da864';
  ctx.beginPath();
  ctx.ellipse(612, 710, 10, 6, -0.4, 0, Math.PI * 2);
  ctx.ellipse(626, 708, 11, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8d4e8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('COMPOST +18 nutrients per harvest', 620, 736);
  ctx.textAlign = 'left';
  // Frost warning banner in the empty right end of Wren's strip.
  if (state.weather.tomorrow === 'frost' || state.weather.today === 'frost') {
    ctx.fillStyle = 'rgba(230,57,70,0.85)';
    rr(ctx, 700, 700, 300, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.weather.today === 'frost' ? '🧊 FROST NIGHT — LAMP YOUR TENDER CROPS' : '🧊 FROST COMING TOMORROW NIGHT', 850, 720);
    ctx.textAlign = 'left';
  }
}

/** One bed: soil, water, crop, lamp, frost, hover. */
function drawBed(ctx, state, i, t, night) {
  const r = plotRect(i);
  const plot = state.plots[i];
  const hovered = state.hover.plot === i;
  // Bed frame.
  ctx.fillStyle = hovered ? '#3d5a3a' : '#2c4429';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#7df9e8' : '#1d2f1b';
  ctx.lineWidth = hovered ? 2.5 : 2;
  ctx.stroke();
  // Soil.
  ctx.fillStyle = plot.water > 55 ? '#3a2a1c' : '#4a3524';
  rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 34, 7);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let f = 0; f < 3; f++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 16, r.y + 30 + f * 16);
    ctx.lineTo(r.x + r.w - 16, r.y + 30 + f * 16);
    ctx.stroke();
  }
  // Water sheen.
  if (plot.water > 40) {
    ctx.fillStyle = `rgba(77,166,255,${0.08 + (plot.water / 100) * 0.14})`;
    rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 34, 7);
    ctx.fill();
  }
  // The crop.
  if (plot.crop !== null) {
    const stage = growthStage(plot.growth);
    const cx = r.x + r.w / 2;
    const soilY = r.y + r.h - 52;
    const s = 0.9 + stage * 0.28;
    drawPlant(ctx, plot.crop, stage, cx, soilY, s, t);
    // Ripe glow.
    if (isRipe(plot)) {
      ctx.fillStyle = `rgba(244,211,94,${0.25 + Math.sin(t * 3) * 0.12})`;
      ctx.beginPath();
      ctx.arc(cx, soilY - 30, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4d35e';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ RIPE — HARVEST ✦', cx, r.y + 22);
      ctx.textAlign = 'left';
    }
    // Growth bar.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, r.x + 14, r.y + r.h - 26, r.w - 28, 6, 3);
    ctx.fill();
    ctx.fillStyle = isRipe(plot) ? '#f4d35e' : '#7df9e8';
    rr(ctx, r.x + 14, r.y + r.h - 26, Math.max(4, (r.w - 28) * plot.growth), 6, 3);
    ctx.fill();
  } else {
    // Empty bed: a ghost of the selected seed on hover.
    ctx.fillStyle = 'rgba(232,244,248,0.45)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2 - 6);
    if (hovered && state.selectedTool === 'trowel') {
      ctx.globalAlpha = 0.55;
      drawPlant(ctx, state.selectedSeed, 1, r.x + r.w / 2, r.y + r.h - 52, 0.9, t);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#7df9e8';
      ctx.fillText(`plant ${CROPS[state.selectedSeed].name}`, r.x + r.w / 2, r.y + r.h / 2 + 14);
    }
    ctx.textAlign = 'left';
  }
  // Heat lamp.
  if (plot.lamp) {
    const lx = r.x + r.w - 16;
    const ly = r.y + 14;
    if (night) {
      const glow = ctx.createRadialGradient(lx, ly + 18, 4, lx, ly + 18, 60);
      glow.addColorStop(0, 'rgba(255,190,80,0.5)');
      glow.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly + 18, 60, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx, ly + 26);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(lx, ly + 30, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(lx, ly + 30, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Frost crystals on a frosted bed.
  if (plot.frosted) {
    ctx.strokeStyle = 'rgba(200,230,255,0.9)';
    ctx.lineWidth = 1.5;
    for (const [fx, fy] of [[14, 16], [r.w - 20, 18], [20, r.h - 44], [r.w - 26, r.h - 40]]) {
      ctx.beginPath();
      ctx.moveTo(r.x + fx - 6, r.y + fy);
      ctx.lineTo(r.x + fx + 6, r.y + fy);
      ctx.moveTo(r.x + fx, r.y + fy - 6);
      ctx.lineTo(r.x + fx, r.y + fy + 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#cfe8ff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❄ FROSTED — water to thaw', r.x + r.w / 2, r.y + r.h - 30);
    ctx.textAlign = 'left';
  }
  // Bed footer: crop name + stage + water.
  ctx.fillStyle = '#d8e8f4';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  if (plot.crop !== null) {
    const stage = growthStage(plot.growth);
    ctx.fillText(`${CROPS[plot.crop].name} · ${STAGE_NAMES[stage]}`, r.x + 12, r.y + r.h - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = plot.water < 25 ? '#ff9e9e' : '#9fc8e8';
    ctx.fillText(`💧${Math.round(plot.water)}`, r.x + r.w - 12, r.y + r.h - 8);
    ctx.textAlign = 'left';
  } else {
    ctx.fillText('—', r.x + 12, r.y + r.h - 8);
  }
}

/** The right panel: tasks, weather, harvest basket, market. */
function drawRightPanel(ctx, state) {
  const x = LAYOUT.rightX;
  panel(ctx, x, LAYOUT.gardenY, 256, 648);
  label(ctx, '✅ TODAY’S TASKS', x + 12, 122);
  for (let i = 0; i < state.tasks.length; i++) {
    const task = state.tasks[i];
    const done = taskProgress(state, task);
    const complete = done >= task.target;
    const y = 132 + i * 48;
    ctx.fillStyle = complete ? 'rgba(125,249,232,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, x + 12, y, 232, 42, 7);
    ctx.fill();
    ctx.fillStyle = complete ? '#7df9e8' : '#e8f4f8';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`${complete ? '✓ ' : '○ '}${task.text}`, x + 22, y + 17);
    ctx.fillStyle = '#b8d4e8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${done}/${task.target}  ·  reward ${task.reward}c`, x + 22, y + 33);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, x + 196, y + 10, 40, 6, 3);
    ctx.fill();
    ctx.fillStyle = complete ? '#7df9e8' : '#f4d35e';
    rr(ctx, x + 196, y + 10, Math.max(3, 40 * (done / task.target)), 6, 3);
    ctx.fill();
  }
  label(ctx, '🌡 WEATHER', x + 12, 292);
  const days = [
    { name: 'TODAY', w: state.weather.today },
    { name: 'TOMORROW', w: state.weather.tomorrow },
    { name: 'DAY AFTER', w: state.weather.dayAfter },
  ];
  for (let i = 0; i < 3; i++) {
    const cx = x + 12 + i * 79;
    ctx.fillStyle = i === 0 ? 'rgba(244,211,94,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, cx, 300, 73, 52, 7);
    ctx.fill();
    ctx.fillStyle = '#b8d4e8';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(days[i].name, cx + 36, 316);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(weatherGlyph(days[i].w), cx + 36, 338);
    ctx.fillStyle = '#e8f4f8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(weatherName(days[i].w), cx + 36, 350);
    ctx.textAlign = 'left';
  }
  label(ctx, '🧺 HARVEST BASKET', x + 12, 374);
  let hi = 0;
  for (const id of CROP_ORDER) {
    const col = hi % 2;
    const row = Math.floor(hi / 2);
    const hx = x + 12 + col * 120;
    const hy = 382 + row * 24;
    const c = CROPS[id];
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.arc(hx + 8, hy + 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8f4f8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${c.short} ×${state.harvest[id]}`, hx + 18, hy + 10);
    hi++;
  }
  const basketValue = CROP_ORDER.reduce((n, id) => n + state.harvest[id] * sellPrice(state, id), 0);
  ctx.fillStyle = '#f4d35e';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`Basket value: ${basketValue}c  ·  sold at dusk`, x + 12, 462);
  label(ctx, '🛒 MARKET — BUY SEEDS', x + 12, 484);
  for (let i = 0; i < 3; i++) {
    const id = marketCrop(state, i);
    const c = CROPS[id];
    const r = marketRect(i);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,211,94,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = c.leaf;
    ctx.beginPath();
    ctx.ellipse(r.x + 22, r.y + 28, 10, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(r.x + 32, r.y + 28, 10, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 27, r.y + 20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8f4f8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`${c.name} seeds`, r.x + 54, r.y + 22);
    ctx.fillStyle = '#b8d4e8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${c.days}d · sells ${c.sellPrice}c${bonusCropForDay(state.day) === id ? ' ×2' : ''}`, r.x + 54, r.y + 40);
    ctx.fillStyle = state.coins >= c.seedCost ? '#f4d35e' : '#ff9e9e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`BUY ${c.seedCost}c`, r.x + r.w - 12, r.y + 32);
    ctx.textAlign = 'left';
  }
  // Moth count + tip.
  ctx.fillStyle = 'rgba(125,249,232,0.10)';
  rr(ctx, x + 12, 664, 232, 62, 8);
  ctx.fill();
  ctx.fillStyle = '#7df9e8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`Frost moths in the garden: ${state.moths.length}`, x + 22, 684);
  ctx.fillStyle = '#d8e8f4';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('Click a moth to shoo it — moths nibble', x + 22, 702);
  ctx.fillText('growth off your crops at dusk.', x + 22, 716);
}

/** The bottom data bar: frame numbers, stats, hints, End Day. */
function drawBottomBar(ctx, state) {
  const y = H - LAYOUT.bottomBar;
  ctx.fillStyle = 'rgba(10,22,38,0.95)';
  ctx.fillRect(0, y, W, LAYOUT.bottomBar);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = '12px monospace, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`FRAME ${String(state.frame).padStart(6, '0')} · ${state.fps} FPS · DAY ${state.day}/${SEASON_DAYS} · ${state.timeOfDay < 0.72 ? 'DAYLIGHT' : 'NIGHT'} · ${state.weather.today.toUpperCase()}`, 16, y + 24);
  ctx.fillStyle = '#e8f4f8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`PLANTED ${state.stats.planted} · WATERED ${state.stats.watered} · HARVESTED ${state.stats.harvested} · MOTHS ${state.stats.mothsShooed} · EARNED ${state.stats.earnedToday}c TODAY`, 16, y + 44);
  ctx.fillStyle = '#b8d4e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('1–4 tools · Q/E seeds · Space end day · M mute · H help', 1076, y + 44);
  ctx.textAlign = 'left';
  // End Day button.
  const r = END_DAY_RECT;
  ctx.fillStyle = '#f4d35e';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = '#1d3557';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 END DAY', r.x + r.w / 2, r.y + 28);
  ctx.textAlign = 'left';
  if (isMuted()) {
    ctx.fillStyle = '#ff9e9e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('🔇 MUTED', 1060, y + 24);
  }
}

/** Floating toast messages, in the strip between the beds and Wren. */
function drawMessages(ctx, state) {
  let y = 644;
  ctx.textAlign = 'center';
  for (const msg of state.messages) {
    ctx.globalAlpha = Math.min(1, msg.t);
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(msg.text).width + 28;
    ctx.fillStyle = 'rgba(10,22,38,0.9)';
    rr(ctx, 640 - w / 2, y, w, 30, 15);
    ctx.fill();
    ctx.strokeStyle = '#f4d35e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(msg.text, 640, y + 20);
    y += 36;
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/** The help overlay. */
function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(6,12,28,0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 600, 500, 'rgba(16,32,52,0.98)');
  ctx.fillStyle = '#f4d35e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('❄ HOW TO PLAY FROSTBLOOM ❄', 640, 200);
  ctx.fillStyle = '#e8f4f8';
  ctx.font = '15px system-ui, sans-serif';
  const lines = [
    'You are Wren, keeper of the last warm garden in a snowbound valley.',
    '',
    '• Click a bed with the TROWEL to plant the selected seed.',
    '• Click with the WATERING CAN to water — dry crops barely grow.',
    '• Click a ripe crop with the BASKET to harvest it for coins.',
    '• Click with the HEAT LAMP to protect a bed from frost nights.',
    '• Click frost moths to shoo them before they nibble your crops.',
    '',
    '• Water and soil carry between days. Frost nights damage unheated,',
    '  tender crops. Snow refills your water tank.',
    '• Each week one crop sells for DOUBLE — plant for the bonus week.',
    '• Finish the 12-day December season with the best harvest.',
    '',
    'Keys: 1–4 tools · Q/E change seed · Space end day · P pause · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 240 + i * 26));
  ctx.fillStyle = '#7df9e8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Press H to close', 640, 620);
  ctx.textAlign = 'left';
}

/** The season-end screen with the final score. */
function drawSeasonEnd(ctx, state) {
  ctx.fillStyle = 'rgba(6,12,28,0.86)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 130, 600, 480, 'rgba(16,32,52,0.98)');
  ctx.fillStyle = '#f4d35e';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('❄ THE SEASON ENDS ❄', 640, 190);
  ctx.fillStyle = '#e8f4f8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Twelve December days, and the garden held against the winter.', 640, 226);
  const harvested = Object.values(state.harvest).reduce((n, c) => n + c, 0);
  const rows = [
    ['Garden score', state.score],
    ['Crops harvested', `${harvested}  (+${harvested * 5})`],
    ['Coins in hand', `${state.coins}`],
    ['Tasks completed', state.stats.tasksDone],
    ['FINAL SCORE', state.finalScore],
  ];
  rows.forEach(([k, v], i) => {
    const y = 280 + i * 44;
    ctx.fillStyle = i === rows.length - 1 ? '#f4d35e' : '#d8e8f4';
    ctx.font = `${i === rows.length - 1 ? 'bold 20' : '16'}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(k, 420, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(v), 860, y);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#f4d35e';
  rr(ctx, 540, 560, 200, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#1d3557';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('↻ PLAY AGAIN  (R)', 640, 592);
  ctx.textAlign = 'left';
}

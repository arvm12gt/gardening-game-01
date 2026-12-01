// Frostbloom season state: the day cycle, the economy, tasks, weather,
// pests and everything the garden remembers between days. Water and soil
// carry between days; frost nights and moths are the winter's pushback.

import { CROPS, CROP_ORDER, growthFactor, isRipe } from './crops.js';

export const SEASON_DAYS = 12;
export const DAY_LENGTH_S = 75;
export const PLOT_COUNT = 12;
export const WEATHERS = ['clear', 'snow', 'frost', 'storm'];

/** The season-bonus crop for a week (weeks of 4 days). */
export function bonusCropForDay(day) {
  if (day <= 4) return 'frostkale';
  if (day <= 8) return 'glowberry';
  return 'ember-pepper';
}

/** A fresh empty plot. */
export function emptyPlot() {
  return { crop: null, growth: 0, water: 45, nutrients: 60, lamp: false, frosted: false };
}

/** A fresh season. */
export function createState() {
  const state = {
    day: 1,
    coins: 40,
    score: 0,
    seeds: { 'icicle-radish': 3, frostkale: 3, mooncarrot: 2, snowpea: 2, 'ember-pepper': 1, glowberry: 1 },
    harvest: { 'icicle-radish': 0, frostkale: 0, mooncarrot: 0, snowpea: 0, 'ember-pepper': 0, glowberry: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    waterTank: 100,
    heat: 55,
    tasks: [],
    weather: { today: 'snow', tomorrow: 'frost', dayAfter: 'clear' },
    moths: [],
    timeOfDay: 0.18,
    daySecondsLeft: DAY_LENGTH_S,
    paused: false,
    demo: null,
    stats: { planted: 0, watered: 0, harvested: 0, mothsShooed: 0, earnedToday: 0, tasksDone: 0 },
    messages: [],
    screen: 'play',
    finalScore: null,
    selectedTool: 'can',
    selectedSeed: 'frostkale',
    hover: { plot: -1, x: 0, y: 0, moth: -1 },
    snow: [],
    help: false,
    frame: 0,
    fps: 60,
    mothTimer: 0,
    lampBill: 0,
  };
  state.tasks = rollTasks(state);
  seedSnow(state);
  return state;
}

/** Fill the drifting snow particle field. */
export function seedSnow(state) {
  state.snow = [];
  for (let i = 0; i < 130; i++) {
    state.snow.push({
      x: Math.random() * 1280, y: Math.random() * 800,
      r: 1 + Math.random() * 2.6, vy: 12 + Math.random() * 26, vx: -8 + Math.random() * 16,
      a: 0.25 + Math.random() * 0.55,
    });
  }
}

/** Roll three daily tasks for the current day. */
export function rollTasks(state) {
  const pool = [
    { kind: 'water', text: 'Water 5 plots', target: 5, reward: 10 },
    { kind: 'plant', text: 'Plant 3 seeds', target: 3, reward: 10 },
    { kind: 'harvest', text: 'Harvest 3 crops', target: 3, reward: 15 },
    { kind: 'earn', text: 'Earn 40 coins today', target: 40, reward: 20 },
    { kind: 'moths', text: 'Shoo 2 frost moths', target: 2, reward: 12 },
    { kind: 'bonus', text: `Harvest 2 ${CROPS[bonusCropForDay(state.day)].name}`, target: 2, reward: 25 },
  ];
  const picked = [];
  const bag = [...pool];
  while (picked.length < 3 && bag.length > 0) {
    const i = Math.floor(Math.random() * bag.length);
    picked.push({ ...bag.splice(i, 1)[0], done: 0, claimed: false });
  }
  return picked;
}

/** A task's progress counter for the day. */
export function taskProgress(state, task) {
  if (task.kind === 'water') return Math.min(state.stats.watered, task.target);
  if (task.kind === 'plant') return Math.min(state.stats.planted, task.target);
  if (task.kind === 'harvest') return Math.min(state.stats.harvested, task.target);
  if (task.kind === 'earn') return Math.min(state.stats.earnedToday, task.target);
  if (task.kind === 'moths') return Math.min(state.stats.mothsShooed, task.target);
  if (task.kind === 'bonus') {
    return Math.min(state.stats['bonus_' + bonusCropForDay(state.day)] || 0, task.target);
  }
  return 0;
}

/** Pay out newly completed tasks. */
export function settleTasks(state) {
  for (const task of state.tasks) {
    if (!task.claimed && taskProgress(state, task) >= task.target) {
      task.claimed = true;
      state.coins += task.reward;
      state.score += task.reward;
      state.stats.tasksDone++;
      addMessage(state, `Task done: ${task.text}  +${task.reward}c`);
    }
  }
}

/** A floating toast message. */
export function addMessage(state, text) {
  state.messages.push({ text, t: 3.2 });
  if (state.messages.length > 4) state.messages.shift();
}

/** The sell price of a crop, doubled in its bonus week. */
export function sellPrice(state, cropId) {
  const base = CROPS[cropId].sellPrice;
  return bonusCropForDay(state.day) === cropId ? base * 2 : base;
}

/** Plant the selected seed in a plot. Returns a note for the player. */
export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.crop !== null) return 'Already planted here';
  const seed = state.selectedSeed;
  if ((state.seeds[seed] || 0) <= 0) return `No ${CROPS[seed].name} seeds — buy more at the Market`;
  state.seeds[seed]--;
  plot.crop = seed;
  plot.growth = 0;
  plot.nutrients = Math.max(20, plot.nutrients);
  plot.frosted = false;
  state.stats.planted++;
  state.score += 1;
  settleTasks(state);
  return null;
}

/** Water a plot from the tank. Returns a note for the player. */
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.waterTank < 8) return 'Tank empty — snow refills it, or wait for rain';
  state.waterTank -= 8;
  plot.water = Math.min(100, plot.water + 55);
  if (plot.frosted) plot.frosted = false;
  state.stats.watered++;
  settleTasks(state);
  return null;
}

/** Harvest a ripe plot into the basket. Returns a note for the player. */
export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.crop === null) return 'Nothing grows here yet';
  if (!isRipe(plot)) return `${CROPS[plot.crop].name} is not ripe yet`;
  const cropId = plot.crop;
  const price = sellPrice(state, cropId);
  state.harvest[cropId]++;
  state.coins += price;
  state.score += price;
  state.stats.harvested++;
  state.stats.earnedToday += price;
  if (cropId === bonusCropForDay(state.day)) {
    state.stats['bonus_' + cropId] = (state.stats['bonus_' + cropId] || 0) + 1;
  }
  plot.crop = null;
  plot.growth = 0;
  plot.nutrients = Math.min(100, plot.nutrients + 18);
  plot.water = Math.max(15, plot.water - 10);
  settleTasks(state);
  return null;
}

/** Toggle a plot's heat lamp. Lamps cost 3 coins a day, charged overnight. */
export function toggleLamp(state, plotIndex) {
  const plot = state.plots[plotIndex];
  plot.lamp = !plot.lamp;
  if (plot.lamp) addMessage(state, 'Heat lamp on — 3c a night, frost-proof');
  return null;
}

/** Buy one seed packet from the market. Returns a note for the player. */
export function buySeed(state, cropId) {
  const cost = CROPS[cropId].seedCost;
  if (state.coins < cost) return `Need ${cost}c for ${CROPS[cropId].name} seeds`;
  state.coins -= cost;
  state.seeds[cropId]++;
  state.score += 1;
  return null;
}

/** Shoo a frost moth. Returns a note for the player. */
export function shooMoth(state, mothIndex) {
  if (mothIndex < 0 || mothIndex >= state.moths.length) return null;
  state.moths.splice(mothIndex, 1);
  state.stats.mothsShooed++;
  state.score += 2;
  settleTasks(state);
  return null;
}

/** Roll tomorrow's weather, weighted toward winter. */
export function rollWeather() {
  const r = Math.random();
  if (r < 0.3) return 'clear';
  if (r < 0.6) return 'snow';
  if (r < 0.85) return 'frost';
  return 'storm';
}

/** Spawn a frost moth at dusk over a planted plot. */
export function spawnMoth(state) {
  const planted = state.plots.map((p, i) => (p.crop !== null ? i : -1)).filter((i) => i >= 0);
  if (planted.length === 0) return;
  const plot = planted[Math.floor(Math.random() * planted.length)];
  state.moths.push({ plot, x: 260 + Math.random() * 700, y: 150 + Math.random() * 420, vx: 14 + Math.random() * 20, vy: 8 + Math.random() * 14, t: 0 });
}

/** Advance the clock, growth, tank and moths by dt seconds. */
export function tick(state, dt) {
  if (state.paused || state.screen !== 'play') return;
  state.timeOfDay = Math.min(1, state.timeOfDay + dt / DAY_LENGTH_S);
  state.daySecondsLeft = Math.max(0, state.daySecondsLeft - dt);
  const night = state.timeOfDay > 0.72;
  const env = { frostTonight: state.weather.today === 'frost', night };
  for (const plot of state.plots) {
    if (plot.crop === null) continue;
    const rate = (1 / CROPS[plot.crop].days) * growthFactor(plot, env) / DAY_LENGTH_S;
    plot.growth = Math.min(1, plot.growth + rate * dt);
    plot.water = Math.max(0, plot.water - dt * 0.55);
    plot.nutrients = Math.max(0, plot.nutrients - dt * 0.12);
  }
  // The tank refills passively, faster in snow.
  const refill = state.weather.today === 'snow' ? 2.4 : state.weather.today === 'storm' ? 3.2 : 0.9;
  state.waterTank = Math.min(100, state.waterTank + refill * dt);
  // Moths arrive at dusk.
  if (state.timeOfDay > 0.6 && state.moths.length < 3) {
    state.mothTimer += dt;
    if (state.mothTimer > 9) {
      state.mothTimer = 0;
      spawnMoth(state);
    }
  }
  for (const moth of state.moths) {
    moth.t += dt;
    moth.x += Math.sin(moth.t * 1.7) * 26 * dt;
    moth.y += Math.cos(moth.t * 1.3) * 18 * dt;
    const plot = state.plots[moth.plot];
    if (plot && plot.crop !== null) plot.growth = Math.max(0, plot.growth - dt * 0.004);
  }
  for (const flake of state.snow) {
    flake.y += flake.vy * dt;
    flake.x += flake.vx * dt + Math.sin(flake.y * 0.02) * 0.4;
    if (flake.y > 800) { flake.y = -4; flake.x = Math.random() * 1280; }
    if (flake.x < -6) flake.x = 1280;
  }
  for (const msg of state.messages) msg.t -= dt;
  state.messages = state.messages.filter((m) => m.t > 0);
  if (state.daySecondsLeft <= 0) endDay(state);
}

/** Close the day: frost damage, lamp bills, weather roll, new tasks. */
export function endDay(state) {
  const frostNight = state.weather.today === 'frost' || state.weather.today === 'storm';
  let frostHits = 0;
  let lampCount = 0;
  for (const plot of state.plots) {
    if (plot.lamp) lampCount++;
    if (plot.crop === null) continue;
    if (frostNight && !plot.lamp && !CROPS[plot.crop].hardy) {
      plot.growth = Math.max(0, plot.growth - 0.4);
      plot.frosted = true;
      frostHits++;
    }
    plot.water = Math.max(0, plot.water - 12);
  }
  if (lampCount > 0) {
    const bill = lampCount * 3;
    state.coins = Math.max(0, state.coins - bill);
    state.lampBill = bill;
  } else {
    state.lampBill = 0;
  }
  if (frostHits > 0) addMessage(state, `Frost night! ${frostHits} unheated bed${frostHits > 1 ? 's' : ''} damaged`);
  else if (frostNight) addMessage(state, 'Frost night — your lamps held the cold');
  state.weather = { today: state.weather.tomorrow, tomorrow: state.weather.dayAfter, dayAfter: rollWeather() };
  state.day++;
  state.timeOfDay = 0.12;
  state.daySecondsLeft = DAY_LENGTH_S;
  state.stats.earnedToday = 0;
  state.stats.planted = 0;
  state.stats.watered = 0;
  state.stats.harvested = 0;
  state.stats.mothsShooed = 0;
  state.moths = [];
  state.tasks = rollTasks(state);
  if (state.day > SEASON_DAYS) {
    state.screen = 'season-end';
    state.finalScore = state.score + Object.values(state.harvest).reduce((n, c) => n + c, 0) * 5 + state.coins;
  }
}

/** Start a fresh season. */
export function restartSeason(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

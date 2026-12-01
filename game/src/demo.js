// Frostbloom photo mode: deterministic mid-game states for screenshots.
// ?demo=cover|plant|harvest|frost loads a rich, frozen moment of the game —
// still the game's own code rendering its own state, with the day timer
// paused so the frame is stable. Real play never uses these states.

import { emptyPlot } from './state.js';

/** Fill a plot with a crop at a given growth, water and lamp state. */
function setPlot(state, i, crop, growth, water, lamp = false, frosted = false) {
  state.plots[i] = { crop, growth, water, nutrients: 62, lamp, frosted };
}

/** The four photo states. */
export function applyDemo(state, name) {
  state.demo = name;
  state.paused = true;
  state.daySecondsLeft = 41;
  state.timeOfDay = name === 'frost' ? 0.86 : 0.42;
  state.moths = [];
  if (name === 'cover') {
    state.day = 7;
    state.coins = 486;
    state.score = 1240;
    state.waterTank = 62;
    state.weather = { today: 'snow', tomorrow: 'frost', dayAfter: 'clear' };
    state.seeds = { 'icicle-radish': 4, frostkale: 5, mooncarrot: 3, snowpea: 2, 'ember-pepper': 2, glowberry: 1 };
    state.harvest = { 'icicle-radish': 6, frostkale: 4, mooncarrot: 3, snowpea: 2, 'ember-pepper': 1, glowberry: 0 };
    state.selectedTool = 'can';
    state.selectedSeed = 'frostkale';
    state.stats = { planted: 9, watered: 14, harvested: 6, mothsShooed: 2, earnedToday: 86, tasksDone: 5 };
    setPlot(state, 0, 'frostkale', 1, 82);
    setPlot(state, 1, 'icicle-radish', 1, 74);
    setPlot(state, 2, 'glowberry', 0.72, 58, true);
    setPlot(state, 3, 'mooncarrot', 0.45, 66);
    setPlot(state, 4, 'snowpea', 0.9, 48);
    setPlot(state, 5, 'ember-pepper', 0.6, 70, true);
    setPlot(state, 6, 'frostkale', 0.2, 40);
    setPlot(state, 7, 'icicle-radish', 0.55, 88);
    setPlot(state, 8, 'mooncarrot', 1, 52);
    setPlot(state, 9, 'glowberry', 0.35, 61);
    setPlot(state, 10, 'snowpea', 0.15, 44);
    setPlot(state, 11, 'frostkale', 1, 79);
    state.moths = [
      { plot: 2, x: 640, y: 300, vx: 16, vy: 10, t: 1 },
      { plot: 5, x: 820, y: 380, vx: 18, vy: 12, t: 2 },
      { plot: 8, x: 470, y: 470, vx: 14, vy: 9, t: 3 },
    ];
    state.tasks = [
      { kind: 'harvest', text: 'Harvest 3 crops', target: 3, reward: 15, done: 0, claimed: true },
      { kind: 'water', text: 'Water 5 plots', target: 5, reward: 10, done: 0, claimed: false },
      { kind: 'bonus', text: 'Harvest 2 Glowberry', target: 2, reward: 25, done: 0, claimed: false },
    ];
    state.stats.watered = 4;
    state.stats.harvested = 3;
    state.stats['bonus_glowberry'] = 1;
  } else if (name === 'plant') {
    state.day = 3;
    state.coins = 128;
    state.score = 210;
    state.waterTank = 88;
    state.weather = { today: 'clear', tomorrow: 'snow', dayAfter: 'snow' };
    state.seeds = { 'icicle-radish': 5, frostkale: 6, mooncarrot: 3, snowpea: 3, 'ember-pepper': 1, glowberry: 1 };
    state.harvest = { 'icicle-radish': 2, frostkale: 1, mooncarrot: 0, snowpea: 0, 'ember-pepper': 0, glowberry: 0 };
    state.selectedTool = 'trowel';
    state.selectedSeed = 'frostkale';
    state.hover = { plot: 6, x: 500, y: 480, moth: -1 };
    state.stats = { planted: 2, watered: 6, harvested: 3, mothsShooed: 0, earnedToday: 24, tasksDone: 1 };
    setPlot(state, 0, 'frostkale', 0.55, 70);
    setPlot(state, 1, 'icicle-radish', 1, 60);
    setPlot(state, 2, 'mooncarrot', 0.3, 55);
    state.plots[3] = emptyPlot();
    state.plots[4] = emptyPlot();
    state.plots[5] = emptyPlot();
    state.plots[6] = emptyPlot();
    state.plots[7] = emptyPlot();
    setPlot(state, 8, 'snowpea', 0.4, 64);
    state.plots[9] = emptyPlot();
    state.plots[10] = emptyPlot();
    state.plots[11] = emptyPlot();
    state.tasks = [
      { kind: 'plant', text: 'Plant 3 seeds', target: 3, reward: 10, done: 0, claimed: false },
      { kind: 'water', text: 'Water 5 plots', target: 5, reward: 10, done: 0, claimed: false },
      { kind: 'earn', text: 'Earn 40 coins today', target: 40, reward: 20, done: 0, claimed: false },
    ];
    state.stats.planted = 2;
    state.stats.watered = 3;
    state.stats.earnedToday = 24;
  } else if (name === 'harvest') {
    state.day = 9;
    state.coins = 812;
    state.score = 2310;
    state.waterTank = 45;
    state.weather = { today: 'clear', tomorrow: 'clear', dayAfter: 'frost' };
    state.seeds = { 'icicle-radish': 2, frostkale: 3, mooncarrot: 2, snowpea: 1, 'ember-pepper': 1, glowberry: 2 };
    state.harvest = { 'icicle-radish': 11, frostkale: 9, mooncarrot: 6, snowpea: 5, 'ember-pepper': 3, glowberry: 2 };
    state.selectedTool = 'basket';
    state.selectedSeed = 'glowberry';
    state.hover = { plot: 0, x: 330, y: 190, moth: -1 };
    state.stats = { planted: 6, watered: 9, harvested: 8, mothsShooed: 3, earnedToday: 164, tasksDone: 8 };
    setPlot(state, 0, 'frostkale', 1, 58);
    setPlot(state, 1, 'icicle-radish', 1, 61);
    setPlot(state, 2, 'glowberry', 1, 49, true);
    setPlot(state, 3, 'ember-pepper', 1, 66, true);
    setPlot(state, 4, 'mooncarrot', 1, 55);
    setPlot(state, 5, 'snowpea', 1, 52);
    setPlot(state, 6, 'frostkale', 0.7, 72);
    setPlot(state, 7, 'mooncarrot', 0.85, 63);
    setPlot(state, 8, 'icicle-radish', 1, 59);
    setPlot(state, 9, 'snowpea', 0.5, 68);
    setPlot(state, 10, 'glowberry', 0.8, 54, true);
    setPlot(state, 11, 'ember-pepper', 0.65, 71, true);
    state.tasks = [
      { kind: 'harvest', text: 'Harvest 3 crops', target: 3, reward: 15, done: 0, claimed: true },
      { kind: 'bonus', text: 'Harvest 2 Ember Pepper', target: 2, reward: 25, done: 0, claimed: false },
      { kind: 'earn', text: 'Earn 40 coins today', target: 40, reward: 20, done: 0, claimed: true },
    ];
    state.stats.harvested = 3;
    state.stats['bonus_ember-pepper'] = 1;
    state.stats.earnedToday = 164;
  } else if (name === 'frost') {
    state.day = 11;
    state.coins = 640;
    state.score = 2980;
    state.waterTank = 71;
    state.weather = { today: 'frost', tomorrow: 'storm', dayAfter: 'clear' };
    state.seeds = { 'icicle-radish': 3, frostkale: 2, mooncarrot: 2, snowpea: 1, 'ember-pepper': 2, glowberry: 1 };
    state.harvest = { 'icicle-radish': 14, frostkale: 12, mooncarrot: 8, snowpea: 7, 'ember-pepper': 4, glowberry: 3 };
    state.selectedTool = 'lamp';
    state.selectedSeed = 'ember-pepper';
    state.stats = { planted: 4, watered: 11, harvested: 5, mothsShooed: 1, earnedToday: 92, tasksDone: 10 };
    setPlot(state, 0, 'frostkale', 0.85, 74);
    setPlot(state, 1, 'snowpea', 0.6, 42, false, true);
    setPlot(state, 2, 'glowberry', 0.9, 58, true);
    setPlot(state, 3, 'mooncarrot', 0.75, 66);
    setPlot(state, 4, 'ember-pepper', 0.8, 70, true);
    setPlot(state, 5, 'frostkale', 1, 63);
    setPlot(state, 6, 'icicle-radish', 0.9, 69);
    setPlot(state, 7, 'snowpea', 0.45, 38, false, true);
    setPlot(state, 8, 'glowberry', 0.65, 60, true);
    setPlot(state, 9, 'mooncarrot', 1, 57);
    setPlot(state, 10, 'ember-pepper', 0.55, 72, true);
    setPlot(state, 11, 'frostkale', 0.7, 64);
    state.moths = [{ plot: 4, x: 760, y: 330, vx: 15, vy: 11, t: 2 }];
    state.tasks = [
      { kind: 'moths', text: 'Shoo 2 frost moths', target: 2, reward: 12, done: 0, claimed: false },
      { kind: 'water', text: 'Water 5 plots', target: 5, reward: 10, done: 0, claimed: false },
      { kind: 'harvest', text: 'Harvest 3 crops', target: 3, reward: 15, done: 0, claimed: false },
    ];
    state.stats.mothsShooed = 1;
    state.stats.watered = 4;
    state.stats.harvested = 2;
    state.messages = [{ text: 'Frost night — your lamps held the cold', t: 3.2 }];
  }
}

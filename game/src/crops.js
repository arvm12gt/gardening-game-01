// Frostbloom crop catalogue: every crop the winter garden grows.
// Each crop has its own schedule, price, cold tolerance and light need, so
// the choice of what to plant now against what the season rewards is real.

export const CROPS = {
  'icicle-radish': {
    id: 'icicle-radish', name: 'Icicle Radish', short: 'RADISH',
    days: 1, seedCost: 4, sellPrice: 9,
    hardy: true, needsLight: false,
    leaf: '#b8455e', fruit: '#f4f7f5', stem: '#7fae7a',
    blurb: 'Ready tomorrow. Tough as ice.',
  },
  'frostkale': {
    id: 'frostkale', name: 'Frostkale', short: 'KALE',
    days: 2, seedCost: 6, sellPrice: 15,
    hardy: true, needsLight: false,
    leaf: '#4d8f6b', fruit: '#7fc79b', stem: '#3c7a55',
    blurb: 'Sweetens after a frost.',
  },
  'mooncarrot': {
    id: 'mooncarrot', name: 'Mooncarrot', short: 'CARROT',
    days: 3, seedCost: 8, sellPrice: 22,
    hardy: true, needsLight: false,
    leaf: '#8fa8c8', fruit: '#ff9e4d', stem: '#6d87a8',
    blurb: 'Grows fastest under moonlight.',
  },
  'snowpea': {
    id: 'snowpea', name: 'Snowpea', short: 'PEA',
    days: 3, seedCost: 9, sellPrice: 24,
    hardy: false, needsLight: false,
    leaf: '#5da864', fruit: '#a8e063', stem: '#4a8f52',
    blurb: 'Climbs fast, hates hard frost.',
  },
  'ember-pepper': {
    id: 'ember-pepper', name: 'Ember Pepper', short: 'PEPPER',
    days: 4, seedCost: 14, sellPrice: 38,
    hardy: false, needsLight: true,
    leaf: '#2f6b4f', fruit: '#ff5a2a', stem: '#7a3b1e',
    blurb: 'Needs a heat lamp. Pays like fire.',
  },
  'glowberry': {
    id: 'glowberry', name: 'Glowberry', short: 'BERRY',
    days: 5, seedCost: 18, sellPrice: 55,
    hardy: false, needsLight: true,
    leaf: '#3f7d8c', fruit: '#7df9e8', stem: '#2c5f6e',
    blurb: 'Glows at night. The winter prize.',
  },
};

/** The seed-packet order shown in the left panel. */
export const CROP_ORDER = ['icicle-radish', 'frostkale', 'mooncarrot', 'snowpea', 'ember-pepper', 'glowberry'];

/** Growth stage names, by progress 0..1. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Leaves', 'Bud', 'Ripe'];

/** A crop's growth stage index (0..4) from its progress 0..1. */
export function growthStage(progress) {
  if (progress <= 0.02) return 0;
  if (progress < 0.35) return 1;
  if (progress < 0.65) return 2;
  if (progress < 0.98) return 3;
  return 4;
}

/** Whether a crop is ready to harvest. */
export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

/** A plot's growth speed multiplier from its water, nutrients, heat and light. */
export function growthFactor(plot, env) {
  let f = 1;
  if (plot.water < 25) f *= 0.35;
  else if (plot.water < 55) f *= 0.75;
  if (plot.nutrients < 25) f *= 0.6;
  if (env.frostTonight && !plot.lamp && !CROPS[plot.crop].hardy) f *= 0.5;
  if (CROPS[plot.crop].needsLight && !plot.lamp && env.night) f *= 0.55;
  return f;
}

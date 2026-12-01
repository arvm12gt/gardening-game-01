// Frostbloom boot and game loop: wires state, input, audio and rendering
// together and runs the frame. The game starts directly in play — no title
// screen — so the first frame is already a garden in progress.

import { createState, tick } from './state.js';
import { attachInput } from './input.js';
import { drawGame } from './render.js';
import { applyDemo } from './demo.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createState();

// Photo mode for screenshots: ?demo=cover|plant|harvest|frost.
const demoName = new URLSearchParams(window.location.search).get('demo');
if (demoName !== null) applyDemo(state, demoName);

attachInput(canvas, state);

// A small handle for play-testing and screenshots (drives the real game).
window.__frostbloom = { state, applyDemo };

let last = performance.now();
let fpsAccum = 0;
let fpsFrames = 0;
let fpsTime = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  state.frame++;
  fpsAccum += dt;
  fpsFrames++;
  fpsTime += dt;
  if (fpsTime >= 0.5) {
    state.fps = Math.max(1, Math.round(fpsFrames / fpsAccum));
    fpsAccum = 0;
    fpsFrames = 0;
    fpsTime = 0;
  }
  const t = now / 1000;
  tick(state, dt);
  drawGame(ctx, state, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

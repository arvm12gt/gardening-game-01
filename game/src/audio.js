// Frostbloom sounds: tiny WebAudio synth, no audio files. Every effect is
// generated in code so the game ships with zero network requests.

let ctx = null;
let muted = false;

/** Create (or reuse) the audio context on first user gesture. */
export function ensureAudio() {
  if (ctx === null) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Whether sound is muted. */
export function isMuted() {
  return muted;
}

/** Toggle mute. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** One short oscillator blip. */
function blip(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A soft filtered noise burst (water, snow). */
function noise(dur, vol, freq) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { blip(220, 0.12, 'sine', 0.18, 0, 130); noise(0.08, 0.08, 900); },
  water() { noise(0.35, 0.16, 1600); blip(520, 0.2, 'sine', 0.06, 0.05, 300); },
  harvest() { blip(660, 0.14, 'triangle', 0.2); blip(880, 0.2, 'triangle', 0.2, 0.09); blip(1320, 0.24, 'sine', 0.12, 0.18); },
  lamp() { blip(440, 0.1, 'square', 0.07); blip(660, 0.14, 'square', 0.06, 0.08); },
  coin() { blip(990, 0.1, 'sine', 0.16); blip(1480, 0.16, 'sine', 0.14, 0.07); },
  error() { blip(140, 0.22, 'sawtooth', 0.1, 0, 90); },
  moth() { blip(700, 0.07, 'sine', 0.14, 0, 1400); },
  day() { blip(523, 0.16, 'triangle', 0.16); blip(659, 0.16, 'triangle', 0.16, 0.12); blip(784, 0.3, 'triangle', 0.16, 0.24); },
  click() { blip(800, 0.05, 'sine', 0.08); },
};

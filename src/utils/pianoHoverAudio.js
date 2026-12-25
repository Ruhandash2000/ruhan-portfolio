/* Musical felt-piano hover/scroll keystrokes: warm C-Major Pentatonic phrasing, quantized cadence, zero jarring jumps */
import { audioManager } from './audioManager.js';

/* Warm C-Major Pentatonic across 2.5 octaves (no dissonant tritones or harsh high/low jumps) */
const HARMONIC_SCALE = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

let pianoCtx = null;
let lastStrokeMs = 0;
let phraseStep = 0;

function getPianoContext(allowCreate = false) {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!pianoCtx && allowCreate) {
    pianoCtx = new AudioCtx();
  }
  return pianoCtx;
}

export function unlockPianoAudio() {
  const ctx = getPianoContext(true);
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

/* Assign notes smoothly in ascending-then-descending phrase order based on DOM sibling position */
const elementNoteMap = new WeakMap();

function getNoteForElement(el) {
  if (elementNoteMap.has(el)) return elementNoteMap.get(el);

  const parent = el.parentElement;
  let index = phraseStep;
  if (parent) {
    const siblings = Array.from(parent.children);
    const pos = siblings.indexOf(el);
    if (pos >= 0) index = pos;
  }
  phraseStep = (phraseStep + 1) % HARMONIC_SCALE.length;

  /* Gentle wave contour: 0,1,2,3,4,5,6,7,8,9,10,9,8,7... */
  const cycle = HARMONIC_SCALE.length * 2 - 2;
  const posInCycle = index % cycle;
  const scaleIdx = posInCycle < HARMONIC_SCALE.length ? posInCycle : cycle - posInCycle;
  const freq = HARMONIC_SCALE[scaleIdx];

  elementNoteMap.set(el, freq);
  return freq;
}

export function playPianoStroke(el, { minGapMs = 75, gainScale = 1 } = {}) {
  if (!el) return;
  const ctx = getPianoContext(false);
  if (!ctx || ctx.state !== 'running') return;

  const nowMs = performance.now();
  if (nowMs - lastStrokeMs < minGapMs) return;
  lastStrokeMs = nowMs;

  const audioState = audioManager.getState();
  const freq = getNoteForElement(el);
  const now = ctx.currentTime;
  const baseVol = audioState.muted ? 0.22 : Math.max(0.18, audioState.volume || 0.2);
  const peak = 0.042 * Math.min(1.1, baseVol * 2.2) * gainScale;

  /* Warm felt-piano lowpass envelope */
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(2600, freq * 3.2), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.25), now + 0.34);
  filter.Q.setValueAtTime(0.55, now);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(peak, now + 0.01);
  master.gain.exponentialRampToValueAtTime(peak * 0.32, now + 0.14);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, now);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.14, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

  osc1.connect(filter);
  osc2.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.48);
  osc2.stop(now + 0.48);
}

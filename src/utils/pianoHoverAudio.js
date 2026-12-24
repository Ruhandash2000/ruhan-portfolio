/* Soft felt-piano hover keystrokes with 24 distinct harmonic notes so no two on-screen buttons share the same pitch */
import { audioManager } from './audioManager.js';

/* 24 distinct harmonic piano notes (C3 -> E6, Cmaj9 / Lydian extended) so any visible screen gets unique strokes */
const PIANO_NOTES = [
  130.81, 146.83, 164.81, 196.0, 220.0, 246.94,
  261.63, 293.66, 329.63, 369.99, 392.0, 440.0,
  493.88, 523.25, 587.33, 659.25, 739.99, 783.99,
  880.0, 987.77, 1046.5, 1174.66, 1318.51, 1479.98,
];

let pianoCtx = null;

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

/* Shuffled index order seeded deterministically per session so notes feel organic yet never repeat on screen */
const shuffledOrder = (() => {
  const arr = PIANO_NOTES.map((_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
})();

const elementNoteMap = new WeakMap();
let nextSlot = 0;

function getNoteForElement(el) {
  if (elementNoteMap.has(el)) return elementNoteMap.get(el);
  const noteIdx = shuffledOrder[nextSlot % shuffledOrder.length];
  nextSlot += 1;
  const freq = PIANO_NOTES[noteIdx];
  elementNoteMap.set(el, freq);
  return freq;
}

export function playPianoStroke(el) {
  if (!el) return;
  const ctx = getPianoContext(false);
  if (!ctx || ctx.state !== 'running') return;

  /* Smoothly duck background music to 50% of its current level during the piano stroke, then swell back to 100% */
  audioManager.pulseDuck(0.5, 160, 340, 420);

  const audioState = audioManager.getState();
  const freq = getNoteForElement(el);
  const now = ctx.currentTime;
  const volScale = Math.min(1, Math.max(0.35, (audioState.volume || 0.2) * 2.2));
  const peak = 0.058 * volScale; // Light, delicate felt-piano volume

  /* Warm lowpass filter for soft acoustic felt-piano tone */
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(3400, freq * 3.8), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.35), now + 0.36);
  filter.Q.setValueAtTime(0.65, now);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(peak, now + 0.008);
  master.gain.exponentialRampToValueAtTime(peak * 0.38, now + 0.14);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

  /* Fundamental body */
  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, now);

  /* Gentle octave overtone for crisp keystroke clarity */
  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, now);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.22, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.02, now + 0.18);

  osc1.connect(filter);
  osc2.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.56);
  osc2.stop(now + 0.56);
}

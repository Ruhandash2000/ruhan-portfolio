/* Home-page felt-piano hover/tap strokes using the shared voice & strict mute/volume control */
import {
  PENTATONIC_NOTES,
  getToolNoteFreq,
  isUiAudioAllowed,
  playFeltPianoNote,
} from './feltPiano.js';
import { unlockSharedAudioContext } from './sharedAudioContext.js';

let lastStrokeMs = 0;
let phraseStep = 0;
const elementNoteMap = new WeakMap();

export function unlockPianoAudio() {
  if (!isUiAudioAllowed()) return;
  unlockSharedAudioContext();
}

function getNoteForElement(el) {
  const toolName = el.getAttribute?.('data-tool-name');
  if (toolName) return getToolNoteFreq(toolName);
  if (elementNoteMap.has(el)) return elementNoteMap.get(el);

  const parent = el.parentElement;
  let index = phraseStep;
  if (parent) {
    const pos = Array.from(parent.children).indexOf(el);
    if (pos >= 0) index = pos;
  }
  phraseStep = (phraseStep + 1) % PENTATONIC_NOTES.length;

  const cycle = PENTATONIC_NOTES.length * 2 - 2;
  const posInCycle = index % cycle;
  const scaleIdx = posInCycle < PENTATONIC_NOTES.length ? posInCycle : cycle - posInCycle;
  const freq = PENTATONIC_NOTES[scaleIdx];

  elementNoteMap.set(el, freq);
  return freq;
}

export function playPianoStroke(el, { minGapMs = 75, gainScale = 1 } = {}) {
  if (!el || !isUiAudioAllowed()) return;

  const nowMs = performance.now();
  if (nowMs - lastStrokeMs < minGapMs) return;
  lastStrokeMs = nowMs;

  playFeltPianoNote({
    freq: getNoteForElement(el),
    level: 0.048 * gainScale,
    brightness: 1.0,
    duration: 0.44,
  });
}

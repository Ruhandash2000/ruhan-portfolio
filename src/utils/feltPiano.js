/* Shared felt-piano voice and C-major pentatonic note map for loader & home UI */
import { audioManager } from './audioManager.js';
import { getSharedAudioContext } from './sharedAudioContext.js';

/* C-major pentatonic across C4..C6 */
export const PENTATONIC_NOTES = [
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

const ORDERED_TOOLS = [
  'React 19', 'TypeScript', 'JavaScript', 'Python', 'Java',
  'C', 'C++', 'SQL', 'PostgreSQL', 'MySQL',
  'SQLite', 'TanStack Start/Router', 'TanStack', 'React Query', 'Vite',
  'Vite 6', 'Supabase', 'HTML5', 'CSS3', 'Tailwind CSS',
  'Radix UI', 'Docker Desktop', 'Git', 'GitHub', 'Figma',
  'Canva', 'Adobe Lightroom', 'Adobe Premiere Pro',
];

const TOOL_NOTE_MAP = Object.fromEntries(
  ORDERED_TOOLS.map((name, idx) => [name, PENTATONIC_NOTES[idx % PENTATONIC_NOTES.length]]),
);

export function getToolNoteFreq(toolName, fallbackIndex = 0) {
  if (toolName && TOOL_NOTE_MAP[toolName]) return TOOL_NOTE_MAP[toolName];
  if (toolName) {
    let hash = 0;
    for (let i = 0; i < toolName.length; i += 1) {
      hash = (hash * 31 + toolName.charCodeAt(i)) >>> 0;
    }
    return PENTATONIC_NOTES[hash % PENTATONIC_NOTES.length];
  }
  return PENTATONIC_NOTES[Math.abs(fallbackIndex) % PENTATONIC_NOTES.length];
}

export function isUiAudioAllowed() {
  const state = audioManager.getState();
  return Boolean(state.enabled && !state.muted && (state.volume ?? 0) > 0);
}

export function getUiVolumeScale() {
  const state = audioManager.getState();
  if (!state.enabled || state.muted) return 0;
  const vol = typeof state.volume === 'number' ? state.volume : 0.2;
  return Math.min(1, Math.max(0, vol));
}

/* Single warm felt-piano voice. Returns null (zero oscillators created) when muted, disabled, or locked. */
export function playFeltPianoNote({
  freq,
  when,
  level = 0.08,
  brightness = 1,
  detune = 0,
  duration = 0.56,
  destination = null,
} = {}) {
  if (!isUiAudioAllowed()) return null;
  const ctx = getSharedAudioContext(false);
  if (!ctx || ctx.state !== 'running') return null;

  const volScale = getUiVolumeScale();
  const safeLevel = Math.min(0.26, Math.max(0.001, level * Math.min(1.6, volScale * 2.5)));
  const startAt = typeof when === 'number' ? Math.max(ctx.currentTime, when) : ctx.currentTime;
  const out = destination || ctx.destination;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(2600, freq * 3.2 * brightness), startAt);
  filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.2), startAt + Math.min(0.38, duration * 0.7));
  filter.Q.setValueAtTime(0.6, startAt);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startAt);
  env.gain.linearRampToValueAtTime(safeLevel, startAt + 0.012);
  env.gain.exponentialRampToValueAtTime(safeLevel * 0.3, startAt + Math.min(0.16, duration * 0.3));
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  const body = ctx.createOscillator();
  body.type = 'triangle';
  body.frequency.setValueAtTime(freq, startAt);
  if (detune) body.detune.setValueAtTime(detune, startAt);

  const overtone = ctx.createOscillator();
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(freq * 2, startAt);
  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.16, startAt);

  body.connect(filter);
  overtone.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(env);
  env.connect(out);

  body.start(startAt);
  overtone.start(startAt);
  body.stop(startAt + duration + 0.04);
  overtone.stop(startAt + duration + 0.04);

  const cleanupMs = Math.max(80, Math.round((startAt - ctx.currentTime + duration + 0.1) * 1000));
  window.setTimeout(() => {
    try {
      body.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
      filter.disconnect();
      env.disconnect();
    } catch {}
  }, cleanupMs);

  return env;
}

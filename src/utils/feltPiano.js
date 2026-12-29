/* Shared felt-piano voice, C-major pentatonic map, master compressor bus, and cached noise buffer */
import { audioManager } from './audioManager.js';
import { getSharedAudioContext } from './sharedAudioContext.js';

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

const masterBusByCtx = new WeakMap();
const noiseBufferByCtx = new WeakMap();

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

/* Shared master bus with DynamicsCompressorNode (created lazily only when audio is allowed & running) */
export function getSharedMasterBus(ctx) {
  if (!ctx) return null;
  if (masterBusByCtx.has(ctx)) return masterBusByCtx.get(ctx);

  const busGain = ctx.createGain();
  busGain.gain.setValueAtTime(0.88, ctx.currentTime);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, ctx.currentTime);
  compressor.knee.setValueAtTime(10, ctx.currentTime);
  compressor.ratio.setValueAtTime(8, ctx.currentTime);
  compressor.attack.setValueAtTime(0.003, ctx.currentTime);
  compressor.release.setValueAtTime(0.12, ctx.currentTime);

  busGain.connect(compressor);
  compressor.connect(ctx.destination);

  masterBusByCtx.set(ctx, busGain);
  return busGain;
}

/* Single cached 2-second smooth pink-ish noise buffer per AudioContext */
export function getCachedNoiseBuffer(ctx) {
  if (!ctx) return null;
  if (noiseBufferByCtx.has(ctx)) return noiseBufferByCtx.get(ctx);

  const sampleRate = ctx.sampleRate || 44100;
  const length = sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-0.95, Math.min(0.95, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }
  noiseBufferByCtx.set(ctx, buffer);
  return buffer;
}

/* Single warm felt-piano voice. Returns null (zero nodes created) when muted, disabled, or locked. */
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
  const safeLevel = Math.min(0.34, Math.max(0.001, level * Math.min(1.6, Math.sqrt(volScale) * 2.2)));
  const startAt = typeof when === 'number' ? Math.max(ctx.currentTime, when) : ctx.currentTime;
  const out = destination || getSharedMasterBus(ctx);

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

/* Render worst-case simultaneous peak suction + felt-piano chord in OfflineAudioContext */
export async function renderOfflineMixPeak() {
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtx) return 0;
  const ctx = new OfflineCtx(1, 44100, 44100);
  const bus = getSharedMasterBus(ctx);

  // Peak suction whoosh
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getCachedNoiseBuffer(ctx);
  noiseSrc.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(680, 0);
  bp.Q.setValueAtTime(2.6, 0);
  const sGain = ctx.createGain();
  sGain.gain.setValueAtTime(0.14, 0);
  noiseSrc.connect(bp);
  bp.connect(sGain);
  sGain.connect(bus);
  noiseSrc.start(0);
  noiseSrc.stop(1);

  // Simultaneous felt-piano blast chord
  [261.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
    const startAt = idx * 0.02;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startAt);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(0.22, startAt + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.55);
    osc.connect(g);
    g.connect(bus);
    osc.start(startAt);
    osc.stop(startAt + 0.6);
  });

  const rendered = await ctx.startRendering();
  const samples = rendered.getChannelData(0);
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const v = Math.abs(samples[i]);
    if (v > maxAbs) maxAbs = v;
  }
  return maxAbs;
}

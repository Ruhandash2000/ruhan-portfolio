/* Procedural Web Audio synthesizer for Preloader: 26 distinct icon voices (20% start + 10% hold steps) + pop/blast */

/* 26 unique frequency, waveform, harmonic interval, and rhythm profiles — one per tool icon */
export const TOOL_AUDIO_PROFILES = {
  'React 19': { freq: 523.25, wave: 'sine', interval: 1.5, shimmer: 0.45, pulseMs: 220 },
  TypeScript: { freq: 392.0, wave: 'triangle', interval: 1.25, shimmer: 0.3, pulseMs: 240 },
  JavaScript: { freq: 587.33, wave: 'triangle', interval: 1.333, shimmer: 0.42, pulseMs: 190 },
  Python: { freq: 293.66, wave: 'sine', interval: 1.5, shimmer: 0.25, pulseMs: 270 },
  Java: { freq: 246.94, wave: 'triangle', interval: 1.5, shimmer: 0.22, pulseMs: 260 },
  C: { freq: 220.0, wave: 'sine', interval: 2.0, shimmer: 0.16, pulseMs: 300 },
  'C++': { freq: 233.08, wave: 'triangle', interval: 1.5, shimmer: 0.28, pulseMs: 255 },
  SQL: { freq: 311.13, wave: 'sine', interval: 1.25, shimmer: 0.2, pulseMs: 250 },
  PostgreSQL: { freq: 277.18, wave: 'triangle', interval: 1.5, shimmer: 0.24, pulseMs: 265 },
  MySQL: { freq: 349.23, wave: 'sine', interval: 1.333, shimmer: 0.22, pulseMs: 245 },
  SQLite: { freq: 466.16, wave: 'sine', interval: 1.5, shimmer: 0.32, pulseMs: 215 },
  TanStack: { freq: 493.88, wave: 'triangle', interval: 1.2, shimmer: 0.38, pulseMs: 205 },
  'React Query': { freq: 554.37, wave: 'sine', interval: 1.5, shimmer: 0.42, pulseMs: 210 },
  Vite: { freq: 698.46, wave: 'triangle', interval: 1.25, shimmer: 0.5, pulseMs: 175 },
  Supabase: { freq: 415.3, wave: 'sine', interval: 1.5, shimmer: 0.35, pulseMs: 235 },
  HTML5: { freq: 329.63, wave: 'triangle', interval: 1.333, shimmer: 0.26, pulseMs: 240 },
  CSS3: { freq: 440.0, wave: 'sine', interval: 1.25, shimmer: 0.36, pulseMs: 230 },
  'Tailwind CSS': { freq: 622.25, wave: 'sine', interval: 1.5, shimmer: 0.44, pulseMs: 195 },
  'Radix UI': { freq: 261.63, wave: 'sine', interval: 1.2, shimmer: 0.18, pulseMs: 285 },
  'Docker Desktop': { freq: 369.99, wave: 'triangle', interval: 1.25, shimmer: 0.26, pulseMs: 250 },
  Git: { freq: 392.0, wave: 'sine', interval: 1.5, shimmer: 0.34, pulseMs: 220 },
  GitHub: { freq: 196.0, wave: 'sine', interval: 1.5, shimmer: 0.2, pulseMs: 280 },
  Figma: { freq: 659.25, wave: 'sine', interval: 1.333, shimmer: 0.48, pulseMs: 185 },
  Canva: { freq: 739.99, wave: 'sine', interval: 1.25, shimmer: 0.46, pulseMs: 190 },
  'Adobe Lightroom': { freq: 587.33, wave: 'sine', interval: 1.5, shimmer: 0.34, pulseMs: 225 },
  'Adobe Premiere Pro': { freq: 493.88, wave: 'sine', interval: 1.25, shimmer: 0.4, pulseMs: 210 },
};

/* Clean voice output ceiling so 20% start -> 100% hold is clearly audible, smooth, and never harsh */
const MAX_VOICE_GAIN = 0.55;

export function createPreloaderAudio() {
  let ctx = null;
  let masterGain = null;
  let catchState = null;
  let pendingCatch = null;
  let currentTheme = 'light';
  let disposed = false;

  const ensureContext = () => {
    if (disposed) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);
      masterGain.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + 0.06);
    }

    if (ctx.state === 'suspended') {
      ctx.resume()
        .then(() => {
          if (disposed) return;
          if (pendingCatch) {
            const { toolName, theme } = pendingCatch;
            pendingCatch = null;
            startCatch(toolName, theme);
          }
        })
        .catch(() => {});
    }
    return ctx;
  };

  const unlock = () => {
    const audio = ensureContext();
    return Boolean(audio && audio.state === 'running');
  };

  const releaseCatch = () => {
    pendingCatch = null;
    if (!catchState || !ctx) {
      catchState = null;
      return;
    }
    const now = ctx.currentTime;
    const { gainNode, osc1, osc2, timer } = catchState;
    if (timer) window.clearInterval(timer);
    catchState = null;

    try {
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc1.stop(now + 0.05);
      osc2.stop(now + 0.05);
      window.setTimeout(() => {
        try {
          osc1.disconnect();
          osc2.disconnect();
          gainNode.disconnect();
        } catch {}
      }, 65);
    } catch {}
  };

  const startCatch = (toolName, theme) => {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    const audio = ensureContext();
    if (!audio || !masterGain) return;

    if (audio.state === 'suspended') {
      pendingCatch = { toolName, theme: currentTheme };
      return;
    }

    releaseCatch();

    const profile = TOOL_AUDIO_PROFILES[toolName] || {
      freq: 440,
      wave: 'sine',
      interval: 1.5,
      shimmer: 0.3,
      pulseMs: 240,
    };

    const baseFreq = currentTheme === 'dark' ? profile.freq * 0.94 : profile.freq;
    const now = audio.currentTime;
    const startGain = MAX_VOICE_GAIN * 0.2; // Starts at 20% volume

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(baseFreq * 2.2, now);
    filter.Q.setValueAtTime(2.0, now);

    const gainNode = audio.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(startGain, now + 0.09);

    const osc1 = audio.createOscillator();
    osc1.type = profile.wave;
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = audio.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * profile.interval, now);

    const subGain = audio.createGain();
    subGain.gain.setValueAtTime(0.42, now);

    osc1.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(masterGain);

    osc1.start(now);
    osc2.start(now);

    /* Smooth +10% volume step per hold interval (20% -> 30% -> 40% ... -> 100%) */
    let step = 0;
    const timer = window.setInterval(() => {
      if (!catchState || !ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      step += 1;
      const levelPct = Math.min(1, 0.2 + step * 0.1);
      const targetGain = MAX_VOICE_GAIN * levelPct;
      const freqMult = step % 2 === 0 ? 1 : profile.interval;

      catchState.osc2.frequency.setTargetAtTime(baseFreq * freqMult * (1 + levelPct * 0.03), t, 0.05);
      catchState.gainNode.gain.setTargetAtTime(targetGain, t, 0.08);
    }, Math.max(150, profile.pulseMs));

    catchState = { osc1, osc2, filter, gainNode, baseFreq, profile, timer, tension: 0 };
  };

  const setTension = (tension) => {
    if (!catchState || !ctx) return;
    const clamped = Math.min(1, Math.max(0, tension));
    catchState.tension = clamped;
    const now = ctx.currentTime;
    const { filter, osc1, baseFreq, profile } = catchState;

    filter.frequency.setTargetAtTime(baseFreq * (2.2 + clamped * 4.0), now, 0.06);
    osc1.detune.setTargetAtTime(clamped * 14 * profile.shimmer, now, 0.06);
  };

  const playBlast = (theme) => {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    releaseCatch();
    const audio = ensureContext();
    if (!audio || !masterGain || audio.state !== 'running') return;

    const now = audio.currentTime;
    const notes = currentTheme === 'dark' ? [220, 329.63, 440, 659.25] : [261.63, 392, 523.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);
      g.gain.setValueAtTime(0.0001, now + idx * 0.025);
      g.gain.exponentialRampToValueAtTime(0.05, now + idx * 0.025 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.025 + 0.55);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + idx * 0.025);
      osc.stop(now + idx * 0.025 + 0.6);
    });
  };

  const destroy = () => {
    disposed = true;
    pendingCatch = null;
    releaseCatch();
    if (ctx) {
      const closingCtx = ctx;
      ctx = null;
      if (masterGain) {
        try {
          masterGain.gain.setTargetAtTime(0.0001, closingCtx.currentTime, 0.04);
        } catch {}
      }
      window.setTimeout(() => {
        closingCtx.close().catch(() => {});
      }, 120);
    }
  };

  return {
    unlock,
    startCatch,
    setTension,
    releaseCatch,
    playBlast,
    destroy,
  };
}

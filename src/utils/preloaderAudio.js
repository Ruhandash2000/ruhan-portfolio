/* Preloader felt-piano audio engine using the shared AudioContext (never closes it on unmount) */
import {
  getToolNoteFreq,
  getUiVolumeScale,
  isUiAudioAllowed,
  playFeltPianoNote,
} from './feltPiano.js';
import { getSharedAudioContext, unlockSharedAudioContext } from './sharedAudioContext.js';

const MIN_BEAT_HZ = 1.2;
const MAX_BEAT_HZ = 3.0;

export function createPreloaderAudio() {
  let masterGain = null;
  let compressor = null;
  let activeHold = null;
  let lastHoverMs = 0;
  let disposed = false;

  const ensureGraph = (allowCreate = false) => {
    if (disposed || !isUiAudioAllowed()) return null;
    const ctx = getSharedAudioContext(allowCreate);
    if (!ctx) return null;
    if (!masterGain || masterGain.context !== ctx) {
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.15, ctx.currentTime);

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.95, ctx.currentTime);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
    }
    return ctx;
  };

  /* Unlock audio on valid user gesture only (never creates context while muted/disabled) */
  const unlock = () => {
    if (disposed || !isUiAudioAllowed()) return false;
    const ctx = ensureGraph(true);
    if (!ctx) return false;
    unlockSharedAudioContext();
    return ctx.state === 'running';
  };

  /* Soft hover note on loader icons (silent before first gesture or when muted/disabled) */
  const playHover = (toolName) => {
    if (disposed || !isUiAudioAllowed()) return;
    const nowMs = performance.now();
    if (nowMs - lastHoverMs < 75) return;
    lastHoverMs = nowMs;
    const ctx = ensureGraph(false);
    if (!ctx || ctx.state !== 'running') return;
    playFeltPianoNote({
      freq: getToolNoteFreq(toolName),
      level: 0.055,
      brightness: 0.95,
      duration: 0.42,
      destination: masterGain,
    });
  };

  const getBeatRateHz = (holdSec, urgency = null) => {
    const t = typeof urgency === 'number' ? Math.min(1, Math.max(0, urgency)) : Math.min(1, Math.max(0, holdSec / 2.2));
    return MIN_BEAT_HZ + (MAX_BEAT_HZ - MIN_BEAT_HZ) * t;
  };

  const stopHold = (fadeMs = 120) => {
    if (!activeHold) return;
    const hold = activeHold;
    activeHold = null;
    if (hold.lookaheadTimer) {
      window.clearInterval(hold.lookaheadTimer);
    }
    const ctx = getSharedAudioContext(false);
    if (!ctx) return;
    const now = ctx.currentTime;
    const fadeSec = Math.max(0.02, fadeMs / 1000);
    hold.activeEnvs.forEach((env) => {
      try {
        env.gain.cancelScheduledValues(now);
        env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch {}
    });
    hold.activeEnvs.length = 0;
  };

  const startCatch = (toolName, theme) => {
    stopHold(80);
    const freq = getToolNoteFreq(toolName);
    const baseFreq = theme === 'dark' ? freq * 0.94387 : freq;
    const ctx = ensureGraph(false);
    const nowPerf = performance.now();

    const holdState = {
      toolName,
      baseFreq,
      startPerf: nowPerf,
      startAudioTime: ctx ? ctx.currentTime : 0,
      nextBeatAudioTime: ctx ? ctx.currentTime : 0,
      beatCount: 0,
      activeEnvs: [],
      lookaheadTimer: 0,
    };
    activeHold = holdState;

    const scheduleAhead = () => {
      if (activeHold !== holdState) return;
      if (!isUiAudioAllowed()) return;
      const audio = ensureGraph(false);
      if (!audio || audio.state !== 'running') return;

      const now = audio.currentTime;
      const horizon = now + 0.25;
      while (holdState.nextBeatAudioTime <= horizon) {
        const beatTime = Math.max(now, holdState.nextBeatAudioTime);
        const holdSec = Math.max(0, beatTime - holdState.startAudioTime);
        const progress = Math.min(1, holdSec / 2.2);
        const level = 0.08 + progress * 0.1;
        const noteMult = holdState.beatCount % 4 === 2 ? 1.5 : 1;
        const env = playFeltPianoNote({
          freq: holdState.baseFreq * noteMult,
          when: beatTime,
          level,
          brightness: 0.9 + progress * 0.3,
          duration: 0.48,
          destination: masterGain,
        });
        if (env) {
          holdState.activeEnvs.push(env);
          if (holdState.activeEnvs.length > 8) holdState.activeEnvs.shift();
        }
        const rateHz = getBeatRateHz(holdSec);
        holdState.nextBeatAudioTime = beatTime + 1 / rateHz;
        holdState.beatCount += 1;
      }
    };

    if (ctx && ctx.state === 'running' && isUiAudioAllowed()) {
      scheduleAhead();
    }
    holdState.lookaheadTimer = window.setInterval(scheduleAhead, 60);
  };

  /* Blink phase synced to ctx.currentTime when running & unmuted, otherwise performance.now() */
  const getHoldPulse = (nowPerf, urgency = null) => {
    if (!activeHold) return { active: false, pulse: 0, rateHz: MIN_BEAT_HZ };
    const ctx = getSharedAudioContext(false);
    let holdSec = Math.max(0, (nowPerf - activeHold.startPerf) / 1000);
    if (ctx && ctx.state === 'running' && isUiAudioAllowed()) {
      const outputLatency = typeof ctx.outputLatency === 'number' ? ctx.outputLatency : 0;
      holdSec = Math.max(0, ctx.currentTime - activeHold.startAudioTime - outputLatency);
    }
    const rateHz = getBeatRateHz(holdSec, urgency);
    const cycles = holdSec * ((MIN_BEAT_HZ + rateHz) * 0.5);
    const frac = cycles - Math.floor(cycles);
    const pulse = Math.max(0, 1 - frac * 2.4);
    return { active: true, pulse, rateHz };
  };

  const releaseCatch = () => {
    stopHold(120);
  };

  const playBlast = (theme) => {
    stopHold(120);
    if (!isUiAudioAllowed() || getUiVolumeScale() <= 0) return;
    const ctx = ensureGraph(false);
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const notes = theme === 'dark' ? [261.63, 329.63, 392.0, 523.25] : [261.63, 392.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      playFeltPianoNote({
        freq,
        when: now + idx * 0.025,
        level: 0.11,
        brightness: 1.05,
        duration: 0.52,
        destination: masterGain,
      });
    });
  };

  const destroy = () => {
    disposed = true;
    stopHold(60);
    if (masterGain) {
      try {
        masterGain.disconnect();
        compressor?.disconnect();
      } catch {}
      masterGain = null;
      compressor = null;
    }
    // Never close the shared AudioContext
  };

  return {
    unlock,
    playHover,
    startCatch,
    getHoldPulse,
    releaseCatch,
    playBlast,
    destroy,
  };
}

/* Preloader felt-piano + procedural water-vortex suction sound on the shared master bus */
import {
  getCachedNoiseBuffer,
  getSharedMasterBus,
  getToolNoteFreq,
  getUiVolumeScale,
  isUiAudioAllowed,
  playFeltPianoNote,
} from './feltPiano.js';
import { getSharedAudioContext, unlockSharedAudioContext } from './sharedAudioContext.js';

const MIN_BEAT_HZ = 1.2;
const MAX_BEAT_HZ = 3.0;
const SUCTION_UPDATE_MIN_MS = 34; // <= 30 updates per second

export function createPreloaderAudio() {
  let activeHold = null;
  let activeSuction = null;
  let lastHoverMs = 0;
  let lastSuctionUpdateMs = 0;
  let disposed = false;

  const getRunningCtx = () => {
    if (disposed || !isUiAudioAllowed()) return null;
    const ctx = getSharedAudioContext(false);
    if (!ctx || ctx.state !== 'running') return null;
    return ctx;
  };

  /* Unlock audio on valid user gesture only (never creates context while muted/disabled) */
  const unlock = () => {
    if (disposed || !isUiAudioAllowed()) return false;
    const ctx = getSharedAudioContext(true);
    if (!ctx) return false;
    unlockSharedAudioContext();
    return ctx.state === 'running';
  };

  const playHover = (toolName) => {
    if (disposed || !isUiAudioAllowed()) return;
    const nowMs = performance.now();
    if (nowMs - lastHoverMs < 75) return;
    lastHoverMs = nowMs;
    const ctx = getRunningCtx();
    if (!ctx) return;
    playFeltPianoNote({
      freq: getToolNoteFreq(toolName),
      level: 0.06,
      brightness: 0.95,
      duration: 0.42,
      destination: getSharedMasterBus(ctx),
    });
  };

  const stopSuction = (fadeMs = 120) => {
    if (!activeSuction) return;
    const s = activeSuction;
    activeSuction = null;
    const ctx = getSharedAudioContext(false);
    const fadeSec = Math.max(0.02, fadeMs / 1000);
    if (ctx) {
      try {
        const now = ctx.currentTime;
        s.gain.gain.cancelScheduledValues(now);
        s.gain.gain.setValueAtTime(Math.max(0.0001, s.gain.gain.value), now);
        s.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        s.source.stop(now + fadeSec + 0.02);
      } catch {}
    }
    window.setTimeout(() => {
      try {
        s.source.disconnect();
        s.filter.disconnect();
        s.gain.disconnect();
      } catch {}
    }, fadeMs + 60);
  };

  /* Start looped bandpass noise through the shared master bus (creates 0 nodes when muted or locked) */
  const startSuction = (mode = 'idle') => {
    if (disposed || !isUiAudioAllowed()) return;
    const ctx = getRunningCtx();
    if (!ctx) return;

    stopSuction(60);

    const volScale = getUiVolumeScale();
    if (volScale <= 0) return;

    const bus = getSharedMasterBus(ctx);
    const buffer = getCachedNoiseBuffer(ctx);
    if (!bus || !buffer) return;

    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(220, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.start(now);

    if (mode === 'idle') {
      const peak = Math.min(0.11, 0.08 * Math.min(1.5, volScale * 2.2));
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.32);
      filter.frequency.exponentialRampToValueAtTime(720, now + 0.34);
    } else {
      const base = Math.min(0.04, 0.02 * Math.min(1.5, volScale * 2.2));
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, base), now + 0.08);
    }

    activeSuction = { source, filter, gain, mode };
    lastSuctionUpdateMs = performance.now();
  };

  /* Update suction filter sweep & gain from suction power (throttled <= 30 Hz) */
  const setSuctionPower = (power) => {
    if (!activeSuction || !isUiAudioAllowed()) return;
    const nowMs = performance.now();
    if (nowMs - lastSuctionUpdateMs < SUCTION_UPDATE_MIN_MS) return;
    lastSuctionUpdateMs = nowMs;

    const ctx = getRunningCtx();
    if (!ctx) return;
    const p = Math.min(1, Math.max(0, power));
    const volScale = getUiVolumeScale();
    const targetFreq = 220 + p * 580;
    const targetGain = Math.max(0.0005, Math.min(0.12, (0.015 + p * 0.085) * Math.min(1.5, volScale * 2.2)));

    try {
      const now = ctx.currentTime;
      activeSuction.filter.frequency.setTargetAtTime(targetFreq, now, 0.04);
      activeSuction.gain.gain.setTargetAtTime(targetGain, now, 0.04);
    } catch {}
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
    const ctx = getRunningCtx();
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
      if (activeHold !== holdState || !isUiAudioAllowed()) return;
      const audio = getRunningCtx();
      if (!audio) return;

      const bus = getSharedMasterBus(audio);
      const now = audio.currentTime;
      const horizon = now + 0.25;
      while (holdState.nextBeatAudioTime <= horizon) {
        const beatTime = Math.max(now, holdState.nextBeatAudioTime);
        const holdSec = Math.max(0, beatTime - holdState.startAudioTime);
        const progress = Math.min(1, holdSec / 2.2);
        const level = 0.1 + progress * 0.11;
        const noteMult = holdState.beatCount % 4 === 2 ? 1.5 : 1;
        const env = playFeltPianoNote({
          freq: holdState.baseFreq * noteMult,
          when: beatTime,
          level,
          brightness: 0.95 + progress * 0.3,
          duration: 0.46,
          destination: bus,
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

    if (ctx) scheduleAhead();
    holdState.lookaheadTimer = window.setInterval(scheduleAhead, 60);
  };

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
    stopSuction(120);
  };

  const playBlast = (theme) => {
    stopHold(120);
    stopSuction(120);
    if (!isUiAudioAllowed() || getUiVolumeScale() <= 0) return;
    const ctx = getRunningCtx();
    if (!ctx) return;

    const bus = getSharedMasterBus(ctx);
    const now = ctx.currentTime;
    const notes = theme === 'dark' ? [261.63, 329.63, 392.0, 523.25] : [261.63, 392.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      playFeltPianoNote({
        freq,
        when: now + idx * 0.025,
        level: 0.13,
        brightness: 1.05,
        duration: 0.52,
        destination: bus,
      });
    });
  };

  const destroy = () => {
    disposed = true;
    stopHold(60);
    stopSuction(60);
    // Never close the shared AudioContext
  };

  return {
    unlock,
    playHover,
    startSuction,
    setSuctionPower,
    stopSuction,
    startCatch,
    getHoldPulse,
    releaseCatch,
    playBlast,
    destroy,
  };
}

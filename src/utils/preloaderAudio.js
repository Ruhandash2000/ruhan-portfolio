/* Preloader felt-piano + procedural water-vortex suction sound on the shared master bus */
import {
  getCachedNoiseBuffer,
  getSharedMasterBus,
  getToolNoteFreq,
  getUiVolumeScale,
  isUiAudioAllowed,
  playFeltPianoNote,
} from './feltPiano.js';
import { audioManager } from './audioManager.js';
import { getSharedAudioContext, unlockSharedAudioContext } from './sharedAudioContext.js';

const MIN_BEAT_HZ = 1.2;
const MAX_BEAT_HZ = 3.0;
const SUCTION_UPDATE_MIN_MS = 34; // <= 30 updates per second

export function createPreloaderAudio() {
  let activeHold = null;
  let activeSuction = null;
  let pendingSuctionMode = null;
  let lastHoverMs = 0;
  let lastSuctionUpdateMs = 0;
  let disposed = false;

  const syncLoaderMusicSilence = () => {
    audioManager.setLoaderEffectActive(Boolean(activeHold || activeSuction));
  };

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
      level: 0.13,
      brightness: 0.95,
      duration: 0.42,
      destination: getSharedMasterBus(ctx),
    });
  };

  const stopSuction = (fadeMs = 120) => {
    pendingSuctionMode = null;
    if (!activeSuction) return;
    const s = activeSuction;
    activeSuction = null;
    syncLoaderMusicSilence();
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

  const beginSuction = (ctx, mode) => {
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
      const peak = Math.min(0.16, 0.12 * Math.min(1.5, Math.sqrt(volScale) * 2.0));
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.32);
      filter.frequency.exponentialRampToValueAtTime(720, now + 0.34);
    } else {
      const base = Math.min(0.08, 0.045 * Math.min(1.5, Math.sqrt(volScale) * 2.0));
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, base), now + 0.08);
    }

    activeSuction = { source, filter, gain, mode };
    syncLoaderMusicSilence();
    lastSuctionUpdateMs = performance.now();
  };

  /* Start looped bandpass noise through the shared master bus (creates 0 nodes when muted or locked) */
  const startSuction = (mode = 'idle') => {
    if (disposed || !isUiAudioAllowed()) return;
    const ctx = getRunningCtx();
    if (ctx) {
      beginSuction(ctx, mode);
      return;
    }
    if (mode === 'idle') return;
    pendingSuctionMode = mode;
    const shared = unlockSharedAudioContext();
    if (shared && typeof shared.resume === 'function') {
      shared
        .resume()
        .then(() => {
          if (!disposed && pendingSuctionMode === mode && activeHold) {
            const ready = getRunningCtx();
            if (ready) {
              pendingSuctionMode = null;
              beginSuction(ready, mode);
            }
          }
        })
        .catch(() => {});
    }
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
    if (activeHold) activeHold.urgency = p;
    const volScale = getUiVolumeScale();
    const targetFreq = 220 + p * 580;
    const targetGain = Math.max(0.0005, Math.min(0.16, (0.03 + p * 0.12) * Math.min(1.5, Math.sqrt(volScale) * 2.0)));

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
    syncLoaderMusicSilence();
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
    if (isUiAudioAllowed()) {
      unlockSharedAudioContext();
    }
    const freq = getToolNoteFreq(toolName);
    const baseFreq = theme === 'dark' ? freq * 0.94387 : freq;
    const ctx = getRunningCtx();
    const nowPerf = performance.now();

    const holdState = {
      toolName,
      baseFreq,
      startPerf: nowPerf,
      startAudioTime: ctx ? ctx.currentTime : null,
      nextBeatAudioTime: ctx ? ctx.currentTime : null,
      beatCount: 0,
      beatTimes: [],
      urgency: 0,
      visualPhase: 0,
      lastVisualPerf: nowPerf,
      activeEnvs: [],
      lookaheadTimer: 0,
    };
    activeHold = holdState;
    syncLoaderMusicSilence();

    const scheduleAhead = () => {
      if (activeHold !== holdState || !isUiAudioAllowed()) return;
      const audio = getRunningCtx();
      if (!audio) return;

      const bus = getSharedMasterBus(audio);
      const now = audio.currentTime;
      if (holdState.startAudioTime === null || holdState.nextBeatAudioTime === null) {
        holdState.startAudioTime = now;
        holdState.nextBeatAudioTime = now;
      }
      const horizon = now + 0.25;
      while (holdState.nextBeatAudioTime <= horizon) {
        const beatTime = Math.max(now, holdState.nextBeatAudioTime);
        const holdSec = Math.max(0, beatTime - holdState.startAudioTime);
        const progress = Math.min(1, Math.max(holdState.urgency, holdSec / 2.2));
        const level = 0.16 + progress * 0.14;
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
        holdState.beatTimes.push(beatTime);
        const rateHz = getBeatRateHz(holdSec, holdState.urgency);
        holdState.nextBeatAudioTime = beatTime + 1 / rateHz;
        holdState.beatCount += 1;
      }
      // Keep recent and upcoming beat timestamps only
      const minKeep = now - 1.5;
      while (holdState.beatTimes.length > 0 && holdState.beatTimes[0] < minKeep) {
        holdState.beatTimes.shift();
      }
    };

    if (ctx) {
      scheduleAhead();
    } else if (isUiAudioAllowed()) {
      const shared = getSharedAudioContext(false);
      if (shared && typeof shared.resume === 'function') {
        shared
          .resume()
          .then(() => {
            if (activeHold === holdState) scheduleAhead();
          })
          .catch(() => {});
      }
    }
    holdState.lookaheadTimer = window.setInterval(scheduleAhead, 60);
  };

  const getHoldPulse = (nowPerf, urgency = null) => {
    if (!activeHold) return { active: false, pulse: 0, rateHz: MIN_BEAT_HZ };
    if (typeof urgency === 'number') {
      activeHold.urgency = Math.min(1, Math.max(0, urgency));
    }
    const ctx = getSharedAudioContext(false);
    const holdSecFallback = Math.max(0, (nowPerf - activeHold.startPerf) / 1000);
    const rateHz = getBeatRateHz(holdSecFallback, activeHold.urgency);

    if (ctx && ctx.state === 'running' && isUiAudioAllowed() && activeHold.beatTimes.length > 0) {
      const outputLatency = typeof ctx.outputLatency === 'number' ? ctx.outputLatency : 0;
      const audioNow = ctx.currentTime - outputLatency;
      let latestBeat = null;
      for (let i = activeHold.beatTimes.length - 1; i >= 0; i -= 1) {
        if (activeHold.beatTimes[i] <= audioNow) {
          latestBeat = activeHold.beatTimes[i];
          break;
        }
      }
      if (latestBeat === null) {
        return { active: true, pulse: 0, rateHz };
      }
      const elapsed = audioNow - latestBeat;
      const pulse = Math.max(0, 1 - elapsed / 0.22);
      return { active: true, pulse, rateHz };
    }

    // Visual fallback when muted/locked: monotonic phase accumulation so blink never jumps backward
    const dt = Math.min(0.1, Math.max(0, (nowPerf - activeHold.lastVisualPerf) / 1000));
    activeHold.lastVisualPerf = nowPerf;
    activeHold.visualPhase += dt * rateHz;
    const frac = activeHold.visualPhase - Math.floor(activeHold.visualPhase);
    const pulse = Math.max(0, 1 - frac * 2.4);
    return { active: true, pulse, rateHz };
  };

  const releaseCatch = () => {
    stopHold(120);
    stopSuction(120);
    syncLoaderMusicSilence();
  };

  const playBlast = (theme) => {
    stopHold(120);
    stopSuction(120);
    syncLoaderMusicSilence();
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
        level: 0.18,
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
    syncLoaderMusicSilence();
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

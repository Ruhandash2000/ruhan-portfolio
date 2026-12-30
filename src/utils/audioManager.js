/* Centralized 9-track AudioManager: single reused HTMLAudioElement through GainNode on shared AudioContext */
import { getSharedAudioContext, probeSharedAudioContext, unlockSharedAudioContext } from './sharedAudioContext.js';

const STORAGE_KEY = 'ruhan-audio-prefs';
const LOADER_MUSIC_VOLUME = 0.12;

/* Exact 9 tracks in public/Music/ (including 3 CC-BY 4.0 tracks) with analyzed loopStart & loopEnd timestamps */
export const TRACK_POOL = [
  {
    src: '/Music/Louie%20Zong%20-%20Ghost%20Duet.m4a',
    label: 'Louie Zong - Ghost Duet',
    loopStart: 1.52,
    loopEnd: 58.65,
  },
  {
    src: '/Music/Kevin%20MacLeod%20-%20Electrodoodle.m4a',
    label: 'Kevin MacLeod - Electrodoodle',
    loopStart: 0,
    loopEnd: 165.65,
  },
  {
    src: '/Music/Kevin%20MacLeod%20-%20Half%20Mystery.m4a',
    label: 'Kevin MacLeod - Half Mystery',
    loopStart: 0,
    loopEnd: 427.7,
  },
  {
    src: '/Music/Kevin%20MacLeod%20-%20Galactic%20Rap.m4a',
    label: 'Kevin MacLeod - Galactic Rap',
    loopStart: 0,
    loopEnd: 134.0,
  },
  {
    src: '/Music/Jasper,%20creamy%20-%20ghost%20choir.m4a',
    label: 'Jasper, creamy - ghost choir',
    loopStart: 0,
    loopEnd: 86.8,
  },
  {
    src: '/Music/AJ%20Ghent%20%5B%20j-ent%20%5D%20-%20Forever%20Yours.m4a',
    label: 'AJ Ghent - Forever Yours',
    loopStart: 0.67,
    loopEnd: 267.6,
  },
  {
    src: '/Music/mage%20tears%20-%20cats%20in%20the%20cold.m4a',
    label: 'mage tears - cats in the cold',
    loopStart: 0.78,
    loopEnd: 164.6,
  },
  {
    src: '/Music/Myrone%20-%20Play%20the%20Space%20Dude.m4a',
    label: 'Myrone - Play the Space Dude',
    loopStart: 0,
    loopEnd: 177.45,
  },
  {
    src: '/Music/Trees%20and%20Lucy%20-%20Skate.m4a',
    label: 'Trees and Lucy - Skate',
    loopStart: 0,
    loopEnd: 116.45,
  },
];

function loadPrefs() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: parsed.enabled !== false,
        muted: Boolean(parsed.muted),
        volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.2,
      };
    }
  } catch {}
  return { enabled: true, muted: false, volume: 0.2 };
}

function savePrefs(prefs) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

function createAudioManager() {
  const listeners = new Set();
  const recentSrcs = []; // Last 4 played tracks so no song repeats across consecutive steps
  const phaseTracks = new Map(); // phase -> track

  let state = {
    ...loadPrefs(),
    playing: false,
    phase: 'loading',
    label: 'Loading Music',
    unavailable: false,
  };

  let audioEl = null;
  let mediaSource = null;
  let musicGain = null;
  let ctxRef = null;
  let activeTrack = null;

  let hasUserGesture = false;
  let probeStarted = false;
  let loaderActive = true;
  let loaderEffectActive = false;
  let duckFactor = 1;
  let duckTimer = 0;
  let fadeTimer = 0;
  let transitionSeq = 0;

  const notify = () => {
    listeners.forEach((fn) => fn({ ...state }));
  };

  const targetGain = () => {
    if (!state.enabled || state.muted || loaderEffectActive) return 0;
    const base = loaderActive ? Math.min(state.volume, LOADER_MUSIC_VOLUME) : state.volume;
    return Math.max(0, Math.min(1, base * duckFactor));
  };

  const clearFadeTimer = () => {
    if (fadeTimer) {
      window.clearTimeout(fadeTimer);
      fadeTimer = 0;
    }
  };

  const rampGain = (toValue, durationSec = 0.25, onDone = null) => {
    clearFadeTimer();
    const safeTo = Math.max(0, Math.min(1, toValue));
    if (!musicGain || !ctxRef) {
      if (onDone) onDone();
      return;
    }
    try {
      const now = ctxRef.currentTime;
      const g = musicGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0, Math.min(1, g.value)), now);
      if (durationSec <= 0.01) {
        g.setValueAtTime(safeTo, now);
      } else {
        g.linearRampToValueAtTime(safeTo, now + durationSec);
      }
    } catch {}
    if (onDone) {
      fadeTimer = window.setTimeout(() => {
        fadeTimer = 0;
        onDone();
      }, Math.max(15, Math.round(durationSec * 1000) + 20));
    }
  };

  const isActuallyPlaying = () =>
    Boolean(
      state.enabled &&
      !state.muted &&
      ctxRef &&
      ctxRef.state === 'running' &&
      audioEl &&
      !audioEl.paused,
    );

  const syncPlayingState = () => {
    const nextPlaying = isActuallyPlaying();
    if (nextPlaying !== state.playing) {
      state = { ...state, playing: nextPlaying };
      notify();
    }
  };

  const logPlayError = (err) => {
    if (import.meta.env?.DEV) {
      console.warn('[audioManager] play() rejected:', err?.name || err);
    }
  };

  const recoverPlayback = () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!state.enabled || state.muted || !hasUserGesture) return;
    if (ctxRef && (ctxRef.state === 'suspended' || ctxRef.state === 'interrupted')) {
      ctxRef.resume().then(syncPlayingState).catch(logPlayError);
    }
    if (audioEl && activeTrack && audioEl.paused) {
      audioEl.play().then(syncPlayingState).catch((err) => {
        logPlayError(err);
        syncPlayingState();
      });
    } else {
      syncPlayingState();
    }
    if (isActuallyPlaying()) {
      rampGain(targetGain(), 0.22);
    }
  };

  const ensureAudioGraph = () => {
    if (audioEl && musicGain && ctxRef) return true;
    const ctx = getSharedAudioContext(true);
    if (!ctx) return false;

    const el = new Audio();
    el.preload = 'none';
    el.loop = true;
    el.volume = 1; // All volume, fades, and ducking happen on the GainNode

    el.addEventListener('loadedmetadata', () => {
      if (activeTrack?.loopStart && el.currentTime < activeTrack.loopStart) {
        try {
          el.currentTime = activeTrack.loopStart;
        } catch {}
      }
    });

    el.addEventListener('timeupdate', () => {
      if (activeTrack?.loopEnd && el.currentTime >= activeTrack.loopEnd) {
        try {
          el.currentTime = activeTrack.loopStart || 0;
        } catch {}
      }
    });

    el.addEventListener('playing', syncPlayingState);
    el.addEventListener('pause', syncPlayingState);
    el.addEventListener('ended', syncPlayingState);

    el.addEventListener('error', () => {
      if (activeTrack) {
        phaseTracks.delete(state.phase);
        activeTrack = null;
        state = { ...state, playing: false };
        notify();
      }
    });

    const source = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    source.connect(gain);
    gain.connect(ctx.destination);

    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'running' && state.enabled && !state.muted && hasUserGesture && !document.hidden) {
        if (el.paused && activeTrack) {
          el.play().then(syncPlayingState).catch((err) => {
            logPlayError(err);
            syncPlayingState();
          });
        } else {
          syncPlayingState();
        }
        if (isActuallyPlaying()) {
          rampGain(targetGain(), 0.2);
        }
      } else {
        syncPlayingState();
      }
    });

    ctxRef = ctx;
    audioEl = el;
    mediaSource = source;
    musicGain = gain;
    return true;
  };

  const pickNonRepeatingTrack = (phase) => {
    if (phaseTracks.has(phase)) return phaseTracks.get(phase);

    const candidates = TRACK_POOL.filter((t) => !recentSrcs.includes(t.src));
    const pool = candidates.length > 0 ? candidates : TRACK_POOL.filter((t) => t.src !== activeTrack?.src);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || TRACK_POOL[0];

    phaseTracks.set(phase, chosen);
    recentSrcs.push(chosen.src);
    if (recentSrcs.length > 4) recentSrcs.shift();
    return chosen;
  };

  /* Smoothly dip background music (e.g., to 50% for piano hover) then restore on the GainNode */
  const setDuck = (active, factor = 0.5, durationMs = 240) => {
    window.clearTimeout(duckTimer);
    duckFactor = active ? factor : 1;
    if (musicGain && state.playing && !fadeTimer) {
      rampGain(targetGain(), durationMs / 1000);
    }
  };

  const pulseDuck = (factor = 0.5, downMs = 160, holdMs = 360, upMs = 420) => {
    window.clearTimeout(duckTimer);
    duckFactor = factor;
    if (musicGain && state.playing) {
      rampGain(targetGain(), downMs / 1000);
    }
    duckTimer = window.setTimeout(() => {
      duckFactor = 1;
      if (musicGain && state.playing) {
        rampGain(targetGain(), upMs / 1000);
      }
    }, downMs + holdMs);
  };

  const playPhase = (phase) => {
    const seq = ++transitionSeq;
    const track = pickNonRepeatingTrack(phase);
    state = { ...state, phase, label: track.label };

    if (!hasUserGesture || !state.enabled || state.muted) {
      clearFadeTimer();
      rampGain(0, 0.12, () => {
        if (audioEl && !audioEl.paused) audioEl.pause();
      });
      state = { ...state, playing: false };
      notify();
      return;
    }

    if (!ensureAudioGraph() || !audioEl || !ctxRef) return;

    if (ctxRef.state === 'suspended' || ctxRef.state === 'interrupted') {
      ctxRef.resume().catch(() => {});
    }

    /* Same track is already loaded and playing: just sync gain */
    if (activeTrack?.src === track.src && !audioEl.paused) {
      state = { ...state, playing: true };
      rampGain(targetGain(), 0.25);
      notify();
      return;
    }

    const startNext = () => {
      if (seq !== transitionSeq) return;
      if (!state.enabled || state.muted) return;

      activeTrack = track;
      audioEl.preload = 'auto';
      if (audioEl.getAttribute('src') !== track.src) {
        audioEl.setAttribute('src', track.src);
        audioEl.load();
      }
      if (track.loopStart && audioEl.currentTime < track.loopStart) {
        try {
          audioEl.currentTime = track.loopStart;
        } catch {}
      }

      rampGain(0, 0);
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (seq !== transitionSeq) return;
            state = { ...state, playing: isActuallyPlaying(), unavailable: false };
            rampGain(targetGain(), 0.38);
            notify();
          })
          .catch((err) => {
            logPlayError(err);
            if (seq !== transitionSeq) return;
            state = { ...state, playing: false };
            notify();
          });
      }
    };

    /* Sequential transition: fade out current track and pause BEFORE swapping src (zero overlap) */
    if (activeTrack && !audioEl.paused) {
      rampGain(0, 0.26, () => {
        if (seq !== transitionSeq) return;
        audioEl.pause();
        startNext();
      });
    } else {
      startNext();
    }
  };

  const setContext = ({ theme, isLoading }) => {
    const wasLoading = loaderActive;
    loaderActive = Boolean(isLoading);
    const nextPhase = theme === 'dark' ? 'night' : 'day';
    const changed = nextPhase !== state.phase;

    if (changed) {
      if (phaseTracks.has(nextPhase)) {
        phaseTracks.delete(nextPhase);
      }
      playPhase(nextPhase);
      return;
    }

    if (wasLoading && !loaderActive && hasUserGesture && state.enabled && !state.muted) {
      if (audioEl && activeTrack && !audioEl.paused) {
        rampGain(targetGain(), 0.42);
      } else {
        playPhase(state.phase);
      }
    }
  };

  const setLoaderEffectActive = (active) => {
    const next = Boolean(active);
    if (next === loaderEffectActive) return;
    loaderEffectActive = next;
    if (musicGain && state.playing) {
      rampGain(targetGain(), 0.08);
    }
  };

  /* On load, probe the shared AudioContext (<= 250 ms). If running and unmuted, start one track immediately */
  const probeAutoplay = async () => {
    if (!state.enabled || state.muted || hasUserGesture || probeStarted) return;
    probeStarted = true;
    const allowed = await probeSharedAudioContext(250);
    if (!allowed || hasUserGesture || !state.enabled || state.muted) return;
    hasUserGesture = true;
    playPhase(state.phase);
  };

  const unlockAndPlay = () => {
    if (!state.enabled || state.muted) return;
    unlockSharedAudioContext();
    hasUserGesture = true;
    if (isActuallyPlaying()) return;
    if (ctxRef && ctxRef.state !== 'running') {
      ctxRef.resume().then(syncPlayingState).catch(logPlayError);
    }
    if (audioEl && activeTrack && audioEl.paused) {
      audioEl.play()
        .then(() => {
          syncPlayingState();
          if (isActuallyPlaying()) rampGain(targetGain(), 0.22);
        })
        .catch((err) => {
          logPlayError(err);
          syncPlayingState();
        });
      return;
    }
    playPhase(state.phase);
  };

  const togglePlay = () => {
    unlockSharedAudioContext();
    hasUserGesture = true;
    if (!state.enabled || state.muted || !state.playing) {
      state = { ...state, enabled: true, muted: false };
      savePrefs({ enabled: state.enabled, muted: state.muted, volume: state.volume });
      playPhase(state.phase);
    } else {
      transitionSeq += 1;
      clearFadeTimer();
      state = { ...state, muted: true, playing: false };
      savePrefs({ enabled: state.enabled, muted: state.muted, volume: state.volume });
      if (audioEl && !audioEl.paused) {
        rampGain(0, 0.22, () => {
          if (audioEl && state.muted) audioEl.pause();
        });
      }
      notify();
    }
  };

  const setVolume = (vol) => {
    const nextVol = Math.min(1, Math.max(0, Number(vol)));
    if (nextVol > 0) {
      unlockSharedAudioContext();
      hasUserGesture = true;
    }
    state = { ...state, volume: nextVol, muted: nextVol === 0, enabled: true };
    savePrefs({ enabled: state.enabled, muted: state.muted, volume: state.volume });
    if (audioEl && activeTrack && !audioEl.paused && nextVol > 0) {
      rampGain(targetGain(), 0.08);
    } else if (nextVol > 0) {
      playPhase(state.phase);
      return;
    } else if (audioEl && !audioEl.paused) {
      rampGain(0, 0.12, () => {
        if (audioEl && state.muted) audioEl.pause();
      });
    }
    notify();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!audioEl) return;
      if (document.hidden) {
        audioEl.pause();
      } else {
        recoverPlayback();
      }
    });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pageshow', recoverPlayback);
    window.addEventListener('focus', recoverPlayback);
  }

  return {
    getState: () => ({ ...state, playing: isActuallyPlaying() }),
    isActuallyPlaying,
    subscribe: (fn) => {
      listeners.add(fn);
      fn({ ...state, playing: isActuallyPlaying() });
      return () => listeners.delete(fn);
    },
    setContext,
    setLoaderEffectActive,
    probeAutoplay,
    unlockAndPlay,
    togglePlay,
    setVolume,
    setDuck,
    pulseDuck,
  };
}

export const audioManager = createAudioManager();

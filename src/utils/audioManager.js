/* Centralized 9-track sequential AudioManager: zero overlapping playback, smooth fade-out -> fade-in, 20% default volume */

const STORAGE_KEY = 'ruhan-audio-prefs';

/* Exact 9 tracks in public/Music/ (including 3 CC-BY 4.0 tracks) with ffmpeg-analyzed loopStart & loopEnd timestamps */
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
  const trackCache = new Map();
  const recentSrcs = []; // Keeps last 4 played tracks so no song repeats across 3-4 consecutive steps
  const phaseTracks = new Map(); // phase -> track

  let state = {
    ...loadPrefs(),
    playing: false,
    phase: 'loading',
    label: 'Loading Music',
    unavailable: false,
  };

  let activeAudio = null;
  let activeTrack = null;
  let hasUserGesture = false;
  let fadeRaf = 0;
  let duckRaf = 0;
  let duckTimer = 0;
  let duckFactor = 1;
  let transitionSeq = 0;

  const notify = () => {
    listeners.forEach((fn) => fn({ ...state }));
  };

  const pauseAllExcept = (keepEl = null) => {
    trackCache.forEach((el) => {
      if (el !== keepEl) {
        el.volume = 0;
        if (!el.paused) el.pause();
      }
    });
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

  const getOrCreateAudio = (track) => {
    if (trackCache.has(track.src)) return trackCache.get(track.src);
    const el = new Audio();
    el.preload = 'none';
    el.src = track.src;
    el.loop = true;
    el.volume = 0;

    el.addEventListener('loadedmetadata', () => {
      if (track.loopStart && el.currentTime < track.loopStart) {
        try {
          el.currentTime = track.loopStart;
        } catch {}
      }
    });

    el.addEventListener('timeupdate', () => {
      if (track.loopEnd && el.currentTime >= track.loopEnd) {
        el.currentTime = track.loopStart || 0;
      }
    });

    el.addEventListener('error', () => {
      if (activeTrack?.src === track.src) {
        phaseTracks.delete(state.phase);
        activeAudio = null;
        activeTrack = null;
        state = { ...state, playing: false };
        notify();
      }
    });

    trackCache.set(track.src, el);
    return el;
  };

  const targetVolume = () => (state.enabled && !state.muted ? state.volume * duckFactor : 0);

  const animateDuck = (toFactor, durationMs = 260) => {
    if (duckRaf) window.cancelAnimationFrame(duckRaf);
    const fromFactor = duckFactor;
    if (Math.abs(toFactor - fromFactor) < 0.005 || durationMs <= 0) {
      duckFactor = toFactor;
      if (activeAudio && !activeAudio.paused && !fadeRaf) {
        activeAudio.volume = targetVolume();
      }
      return;
    }

    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      duckFactor = fromFactor + (toFactor - fromFactor) * eased;
      if (activeAudio && !activeAudio.paused && !fadeRaf) {
        activeAudio.volume = targetVolume();
      }
      if (p < 1) {
        duckRaf = window.requestAnimationFrame(step);
      } else {
        duckRaf = 0;
      }
    };
    duckRaf = window.requestAnimationFrame(step);
  };

  /* Smoothly dip background music to 50% (without altering the 20% UI slider) then restore to 100% */
  const setDuck = (active, factor = 0.5, durationMs = 240) => {
    window.clearTimeout(duckTimer);
    animateDuck(active ? factor : 1, durationMs);
  };

  const pulseDuck = (factor = 0.5, downMs = 160, holdMs = 360, upMs = 420) => {
    window.clearTimeout(duckTimer);
    animateDuck(factor, downMs);
    duckTimer = window.setTimeout(() => {
      animateDuck(1, upMs);
    }, downMs + holdMs);
  };

  const animateVolume = (el, fromVol, toVol, durationMs, onDone) => {
    if (fadeRaf) window.cancelAnimationFrame(fadeRaf);
    if (!el || durationMs <= 0) {
      if (el) el.volume = Math.max(0, Math.min(1, toVol));
      if (onDone) onDone();
      return;
    }

    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = p * (2 - p); // Smooth quadratic ease-out
      el.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * eased));
      if (p < 1) {
        fadeRaf = window.requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
        if (onDone) onDone();
      }
    };
    fadeRaf = window.requestAnimationFrame(step);
  };

  const playPhase = (phase) => {
    const seq = ++transitionSeq;
    const track = pickNonRepeatingTrack(phase);
    state = { ...state, phase, label: track.label };

    if (!hasUserGesture || !state.enabled || state.muted) {
      if (fadeRaf) window.cancelAnimationFrame(fadeRaf);
      pauseAllExcept(null);
      activeAudio = null;
      activeTrack = null;
      state = { ...state, playing: false };
      notify();
      return;
    }

    const nextEl = getOrCreateAudio(track);
    nextEl.preload = 'auto';

    /* Same track is already playing cleanly: ensure no others are playing */
    if (activeAudio === nextEl && !nextEl.paused) {
      pauseAllExcept(nextEl);
      nextEl.volume = targetVolume();
      state = { ...state, playing: true };
      notify();
      return;
    }

    const prevEl = activeAudio && !activeAudio.paused ? activeAudio : null;
    pauseAllExcept(prevEl);

    const startNext = () => {
      if (seq !== transitionSeq) return;
      pauseAllExcept(null);

      if (track.loopStart && nextEl.currentTime < track.loopStart) {
        try {
          nextEl.currentTime = track.loopStart;
        } catch {}
      }

      nextEl.volume = 0;
      activeAudio = nextEl;
      activeTrack = track;

      const playPromise = nextEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (seq !== transitionSeq) {
              nextEl.pause();
              nextEl.volume = 0;
              return;
            }
            pauseAllExcept(nextEl);
            state = { ...state, playing: true, unavailable: false };
            animateVolume(nextEl, 0, targetVolume(), 380);
            notify();
          })
          .catch(() => {
            if (seq !== transitionSeq) return;
            nextEl.pause();
            nextEl.volume = 0;
            activeAudio = null;
            activeTrack = null;
            state = { ...state, playing: false };
            notify();
          });
      }
    };

    /* Sequential transition: smoothly fade out current track and stop it BEFORE starting next track */
    if (prevEl && prevEl !== nextEl) {
      animateVolume(prevEl, prevEl.volume, 0, 280, () => {
        prevEl.pause();
        prevEl.volume = 0;
        startNext();
      });
    } else {
      startNext();
    }
  };

  const setContext = ({ theme }) => {
    const nextPhase = theme === 'dark' ? 'night' : 'day';
    const changed = nextPhase !== state.phase;
    if (changed) {
      if (phaseTracks.has(nextPhase)) {
        phaseTracks.delete(nextPhase);
      }
      playPhase(nextPhase);
    }
  };

  const unlockAndPlay = () => {
    hasUserGesture = true;
    if (!state.enabled || state.muted) return;
    if (activeAudio && !activeAudio.paused) return;
    playPhase(state.phase);
  };

  const togglePlay = () => {
    hasUserGesture = true;
    if (!state.enabled || state.muted || !state.playing) {
      state = { ...state, enabled: true, muted: false };
      savePrefs({ enabled: state.enabled, muted: state.muted, volume: state.volume });
      playPhase(state.phase);
    } else {
      transitionSeq += 1;
      state = { ...state, muted: true, playing: false };
      savePrefs({ enabled: state.enabled, muted: state.muted, volume: state.volume });
      const current = activeAudio;
      if (current && !current.paused) {
        animateVolume(current, current.volume, 0, 240, () => {
          pauseAllExcept(null);
        });
      } else {
        pauseAllExcept(null);
      }
      notify();
    }
  };

  const setVolume = (vol) => {
    const nextVol = Math.min(1, Math.max(0, Number(vol)));
    if (nextVol > 0) hasUserGesture = true;
    state = { ...state, volume: nextVol, muted: nextVol === 0, enabled: true };
    savePrefs({ enabled: state.enabled, muted: state.muted, volume: state.volume });
    if (activeAudio && !activeAudio.paused) {
      activeAudio.volume = targetVolume();
    } else if (nextVol > 0) {
      playPhase(state.phase);
      return;
    }
    notify();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!activeAudio) return;
      if (document.hidden) {
        activeAudio.pause();
      } else if (state.enabled && !state.muted && state.playing) {
        activeAudio.play().catch(() => {});
      }
    });
  }

  return {
    getState: () => ({ ...state }),
    subscribe: (fn) => {
      listeners.add(fn);
      fn({ ...state });
      return () => listeners.delete(fn);
    },
    setContext,
    unlockAndPlay,
    togglePlay,
    setVolume,
    setDuck,
    pulseDuck,
  };
}

export const audioManager = createAudioManager();

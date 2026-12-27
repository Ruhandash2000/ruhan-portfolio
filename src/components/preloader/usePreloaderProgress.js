import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUTO_SNAP_MS,
  BRAND_FADE_MS,
  EXIT_DURATION_MS,
  HARD_CAP_MS,
  ICON_ENTRY_DURATION_MS,
  ICON_ENTRY_EASE,
  IDLE_EXIT_START_MS,
  LOGO_POP_EASE,
  LOGO_POP_MS,
  REDUCED_MOTION_TOTAL_MS,
  RELEASE_GLIDE_MS,
  VACUUM_DURATION_MS,
  VACUUM_EASE,
  VACUUM_START_MS,
  clamp,
  getIconLayout,
} from './preloaderConstants.js';

export function usePreloaderProgress({
  orbitalIcons,
  stageRef,
  badgeRef,
  toolRefsMap,
  iconAnimsRef,
  ripplesRef,
  audioRef,
  spawnVacuumRings,
  wakeLoop,
  onAutoSnapRef,
  setVisible,
}) {
  // 'entering' | 'vacuuming' | 'holding' | 'releasing' | 'exiting'
  const [phase, setPhase] = useState('entering');
  const [isBlasting, setIsBlasting] = useState(false);

  const phaseRef = useRef('entering');
  const barFillRef = useRef(null);
  const barBrandFillRef = useRef(null);
  const barGlowRef = useRef(null);
  const percentRef = useRef(null);
  const statusTextRef = useRef(null);

  const mountTimeRef = useRef(0);
  const holdStartTimeRef = useRef(0);
  const releaseStartTimeRef = useRef(0);
  const releaseStartValueRef = useRef(0.99);
  const releaseWithBlastRef = useRef(false);
  const currentProgressRef = useRef(0.01);
  const vacuumStartedRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const setPhaseSync = useCallback((nextPhase) => {
    if (phaseRef.current === 'exiting' && nextPhase !== 'exiting') return;
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const pullIconsIntoBadge = useCallback(
    (excludeName = null, durationMs = VACUUM_DURATION_MS) => {
      if (reducedMotionRef.current) return;
      toolRefsMap.current.forEach((el, name) => {
        if (!el || name === excludeName) return;
        const anim = iconAnimsRef.current.get(name);
        if (anim) {
          try {
            anim.cancel();
          } catch {}
          iconAnimsRef.current.delete(name);
        }
        const computed = window.getComputedStyle(el);
        const startTransform =
          computed.transform && computed.transform !== 'none'
            ? computed.transform
            : el.style.transform || 'translate3d(0px, 0px, 0) scale(1)';
        const startOpacity = parseFloat(computed.opacity) || 1;
        el.animate(
          [
            { transform: startTransform, opacity: startOpacity },
            { transform: 'translate3d(0px, 0px, 0) scale(0.16)', opacity: 0 },
          ],
          { duration: durationMs, easing: VACUUM_EASE, fill: 'forwards' },
        );
      });
    },
    [iconAnimsRef, toolRefsMap],
  );

  const startHold = useCallback(
    (caughtToolName) => {
      if (
        phaseRef.current === 'vacuuming' ||
        phaseRef.current === 'releasing' ||
        phaseRef.current === 'exiting'
      ) {
        return;
      }
      holdStartTimeRef.current = performance.now();
      setPhaseSync('holding');
      // Pull all ungrabbed icons inward into the badge immediately
      pullIconsIntoBadge(caughtToolName, 260);
    },
    [pullIconsIntoBadge, setPhaseSync],
  );

  const endHold = useCallback(
    (cancelled = false) => {
      if (phaseRef.current !== 'holding') return;
      const now = performance.now();
      const elapsed = now - mountTimeRef.current;

      audioRef.current?.releaseCatch();

      if (cancelled) {
        if (barBrandFillRef.current) barBrandFillRef.current.style.opacity = '0';
        if (barGlowRef.current) barGlowRef.current.style.opacity = '0';
        if (elapsed < VACUUM_START_MS) {
          setPhaseSync('entering');
        } else {
          setPhaseSync('exiting');
          setVisible(false);
        }
        return;
      }

      if (elapsed < IDLE_EXIT_START_MS + EXIT_DURATION_MS) {
        // Early release (< 2.7s): NO blast; finish smoothly to 100% and exit at 2.7s
        if (barBrandFillRef.current) barBrandFillRef.current.style.opacity = '0';
        if (barGlowRef.current) barGlowRef.current.style.opacity = '0';
        releaseWithBlastRef.current = false;
        setPhaseSync('entering');
      } else {
        // Late release (2.7s..4.3s): one blast cue, glide to 100%, exit
        releaseStartTimeRef.current = now;
        releaseStartValueRef.current = Math.min(0.9999, Math.max(0.99, currentProgressRef.current));
        releaseWithBlastRef.current = true;
        setPhaseSync('releasing');
      }
    },
    [audioRef, setPhaseSync, setVisible],
  );

  const skipIntro = useCallback(() => {
    if (phaseRef.current === 'exiting') return;
    audioRef.current?.releaseCatch();
    setPhaseSync('exiting');
    setVisible(false);
  }, [audioRef, setPhaseSync, setVisible]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotionRef.current = reducedMotion;

    const mountTime = performance.now();
    mountTimeRef.current = mountTime;
    performance.mark('preloader:mount');

    // 1. Logo badge pop (0..400ms)
    if (badgeRef.current) {
      if (reducedMotion) {
        badgeRef.current.style.opacity = '1';
        badgeRef.current.style.transform = 'scale(1)';
      } else {
        badgeRef.current.animate(
          [
            { opacity: 0, transform: 'scale(0.84)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: LOGO_POP_MS, easing: LOGO_POP_EASE, fill: 'forwards' },
        );
      }
    }

    // 2. Icons settle into 2-3 semicircle arcs below badge by ~1.2s
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    orbitalIcons.forEach((icon) => {
      const el = toolRefsMap.current.get(icon.name);
      if (!el) return;
      el._iconMeta = icon;
      const layout = getIconLayout(icon, vw, vh);

      if (reducedMotion) {
        el.style.opacity = '1';
        el.style.transform = `translate3d(${layout.targetX}px, ${layout.targetY}px, 0) scale(1)`;
      } else {
        const anim = el.animate(layout.keyframes, {
          duration: ICON_ENTRY_DURATION_MS,
          delay: icon.delayMs,
          easing: ICON_ENTRY_EASE,
          fill: 'forwards',
        });
        iconAnimsRef.current.set(icon.name, anim);
      }
    });

    let frameId = 0;
    let exitTimer = 0;
    let lastPctText = '';
    let lastStatusText = '';
    let blastedOnce = false;

    const setProgressDom = (scale, text) => {
      currentProgressRef.current = scale;
      if (barFillRef.current) {
        barFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      }
      if (barBrandFillRef.current) {
        barBrandFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      }
      if (barGlowRef.current) {
        barGlowRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      }
      if (percentRef.current && text !== lastPctText) {
        lastPctText = text;
        percentRef.current.textContent = text;
      }
    };

    const setStatusText = (text) => {
      if (statusTextRef.current && text !== lastStatusText) {
        lastStatusText = text;
        statusTextRef.current.textContent = text;
      }
    };

    const triggerBlastAndExit = (withBlast) => {
      if (phaseRef.current === 'exiting') return;
      setPhaseSync('exiting');
      setProgressDom(1, '100%');
      setStatusText('READY');

      if (withBlast && !blastedOnce) {
        blastedOnce = true;
        setIsBlasting(true);
        const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        audioRef.current?.playBlast(theme);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([12, 24, 16]);
        }
        const stage = stageRef.current;
        if (stage && !reducedMotion) {
          const rect = stage.getBoundingClientRect();
          ripplesRef.current.push({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            startTime: performance.now(),
            durationMs: 700,
            startRadius: 18,
            maxRadius: 240,
            splash: true,
          });
          wakeLoop();
        }
      }

      exitTimer = window.setTimeout(() => {
        setVisible(false);
      }, withBlast ? 40 : 0);
    };

    const idleEndMs = reducedMotion
      ? Math.max(180, REDUCED_MOTION_TOTAL_MS - EXIT_DURATION_MS)
      : IDLE_EXIT_START_MS;

    const tick = (now) => {
      if (phaseRef.current === 'exiting') return;
      const wallElapsed = Math.max(0, now - mountTime);

      // Keep WAAPI icon animations synced with wall clock across tab stalls
      if (!reducedMotion && iconAnimsRef.current.size > 0) {
        iconAnimsRef.current.forEach((anim) => {
          if (anim.playState === 'running' && typeof anim.currentTime === 'number') {
            if (Math.abs(anim.currentTime - wallElapsed) > 80) {
              anim.currentTime = wallElapsed;
            }
          }
        });
      }

      // Hard cap safety: guarantee reveal by 4.7s from mount
      if (wallElapsed >= HARD_CAP_MS - EXIT_DURATION_MS) {
        audioRef.current?.releaseCatch();
        triggerBlastAndExit(false);
        return;
      }

      if (phaseRef.current === 'entering') {
        const t = Math.min(1, wallElapsed / idleEndMs);
        const scale = 0.01 + t * 0.99;
        const pct = Math.max(1, Math.min(100, Math.round(scale * 100)));
        setProgressDom(scale, `${String(pct).padStart(2, '0')}%`);
        setStatusText('LOADING');

        if (!reducedMotion && !vacuumStartedRef.current && wallElapsed >= VACUUM_START_MS) {
          vacuumStartedRef.current = true;
          setPhaseSync('vacuuming');
          pullIconsIntoBadge(null, VACUUM_DURATION_MS);
          const stage = stageRef.current;
          if (stage) {
            const rect = stage.getBoundingClientRect();
            spawnVacuumRings(rect.left + rect.width / 2, rect.top + rect.height / 2);
          }
        } else if (t >= 1) {
          triggerBlastAndExit(false);
          return;
        }
      } else if (phaseRef.current === 'vacuuming') {
        const t = Math.min(1, wallElapsed / idleEndMs);
        const scale = 0.01 + t * 0.99;
        const pct = Math.max(1, Math.min(100, Math.round(scale * 100)));
        setProgressDom(scale, `${String(pct).padStart(2, '0')}%`);
        setStatusText('ENTERING');

        if (wallElapsed >= idleEndMs) {
          triggerBlastAndExit(false);
          return;
        }
      } else if (phaseRef.current === 'holding') {
        // Auto-snap at 4.3s from mount
        if (wallElapsed >= AUTO_SNAP_MS) {
          audioRef.current?.releaseCatch();
          onAutoSnapRef.current?.();
          releaseStartTimeRef.current = now;
          releaseStartValueRef.current = Math.min(0.9999, Math.max(0.99, currentProgressRef.current));
          releaseWithBlastRef.current = true;
          setPhaseSync('releasing');
          frameId = window.requestAnimationFrame(tick);
          return;
        }

        const holdElapsed = Math.max(0, now - holdStartTimeRef.current);
        const urgency = clamp((wallElapsed - 1200) / (AUTO_SNAP_MS - 1200), 0, 1);
        const brandOpacity = reducedMotion ? 1 : Math.min(1, holdElapsed / BRAND_FADE_MS);
        const glowOpacity = reducedMotion ? 0.45 : Math.min(0.95, 0.2 + urgency * 0.75);

        if (barBrandFillRef.current) {
          barBrandFillRef.current.style.opacity = brandOpacity.toFixed(3);
        }
        if (barGlowRef.current) {
          barGlowRef.current.style.opacity = glowOpacity.toFixed(3);
        }

        // Sync icon blink, glow, and rising tremble with urgency & audio beat clock
        const activeEntry = Array.from(toolRefsMap.current.entries()).find(([, el]) =>
          el?.classList.contains('preloader__tool--active'),
        );
        if (activeEntry) {
          const toolEl = activeEntry[1];
          const blinkEl = toolEl.querySelector('.preloader__tool-blink');
          const toolGlowEl = toolEl.querySelector('.preloader__tool-glow');
          const innerEl = toolEl.querySelector('.preloader__tool-inner');
          if (toolGlowEl) {
            toolGlowEl.style.opacity = glowOpacity.toFixed(3);
          }
          if (blinkEl) {
            if (reducedMotion) {
              blinkEl.style.opacity = '0.35';
            } else {
              const { pulse } = audioRef.current?.getHoldPulse(now, urgency) || { pulse: 0 };
              blinkEl.style.opacity = (pulse * 0.85).toFixed(3);
            }
          }
          if (innerEl && !reducedMotion) {
            const amp = 0.6 + urgency * 4.2;
            const freq = 18 + urgency * 32;
            const sec = holdElapsed * 0.001;
            const tx = Math.sin(sec * freq * Math.PI * 2) * amp;
            const ty = Math.cos(sec * freq * 0.82 * Math.PI * 2) * amp * 0.75;
            innerEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
          }
        }

        if (wallElapsed < IDLE_EXIT_START_MS + EXIT_DURATION_MS) {
          // Climb smoothly to 99% by 2.7s
          const t = Math.min(1, wallElapsed / (IDLE_EXIT_START_MS + EXIT_DURATION_MS));
          const scale = Math.min(0.99, 0.01 + t * 0.98);
          const pct = Math.max(1, Math.min(99, Math.round(scale * 100)));
          setProgressDom(scale, `${String(pct).padStart(2, '0')}%`);
          setStatusText('HOLDING');
        } else {
          // 2.7s..4.3s: stay strictly within 99.01..99.99; never 100% while held
          const sec = holdElapsed * 0.001;
          const wave = reducedMotion
            ? 0.5
            : 0.5 + 0.31 * Math.sin(sec * 8.1) + 0.19 * Math.cos(sec * 18.7);
          const frac = Math.min(99, Math.max(1, Math.round(1 + wave * 98)));
          const scale = 0.99 + (frac / 100) * 0.0099;
          setProgressDom(scale, `99.${String(frac).padStart(2, '0')}%`);
          setStatusText('RELEASE TO ENTER');
        }
      } else if (phaseRef.current === 'releasing') {
        const relElapsed = Math.max(0, now - releaseStartTimeRef.current);
        const relT = Math.min(1, relElapsed / RELEASE_GLIDE_MS);
        const startVal = releaseStartValueRef.current;
        const scale = startVal + (1 - startVal) * relT;
        const display = relT >= 1 ? '100%' : `${(scale * 100).toFixed(2)}%`;
        setProgressDom(scale, display);
        setStatusText('ENTERING');

        if (relT >= 1) {
          triggerBlastAndExit(releaseWithBlastRef.current);
          return;
        }
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(exitTimer);
      iconAnimsRef.current.forEach((anim) => {
        try {
          anim.cancel();
        } catch {}
      });
      iconAnimsRef.current.clear();
    };
  }, [
    audioRef,
    badgeRef,
    iconAnimsRef,
    onAutoSnapRef,
    orbitalIcons,
    pullIconsIntoBadge,
    ripplesRef,
    setPhaseSync,
    setVisible,
    spawnVacuumRings,
    stageRef,
    toolRefsMap,
    wakeLoop,
  ]);

  return {
    phase,
    isBlasting,
    barFillRef,
    barBrandFillRef,
    barGlowRef,
    percentRef,
    statusTextRef,
    startHold,
    endHold,
    skipIntro,
    phaseRef,
    mountTimeRef,
  };
}

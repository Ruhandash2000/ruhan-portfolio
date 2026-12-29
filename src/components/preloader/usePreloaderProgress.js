import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUTO_SNAP_MS,
  BADGE_LIFT_DURATION_MS,
  BADGE_LIFT_EASE,
  BADGE_LIFT_START_MS,
  BRAND_FADE_MS,
  EXIT_DURATION_MS,
  GRAB_STAGGER_SPAN_MS,
  HARD_CAP_MS,
  ICON_ENTRY_DURATION_MS,
  ICON_ENTRY_EASE,
  IDLE_EXIT_START_MS,
  LOGO_POP_EASE,
  LOGO_POP_MS,
  REDUCED_MOTION_TOTAL_MS,
  RELEASE_GLIDE_MS,
  VACUUM_DURATION_MS,
  VACUUM_START_MS,
  buildSpiralSuctionKeyframes,
  clamp,
  getBadgeLiftY,
} from './preloaderConstants.js';
import { getIconLayout } from './preloaderConstants.js';

export function usePreloaderProgress({
  orbitalIcons,
  stageRef,
  badgeRef,
  badgeLiftRef,
  toolRefsMap,
  iconAnimsRef,
  ripplesRef,
  suctionPowerRef,
  vortexCenterRef,
  dragProgressRef,
  audioRef,
  spawnContractingRipple,
  wakeLoop,
  onAutoSnapRef,
  onEarlyReleaseIconRef,
  onTickHoldRef,
  setVisible,
}) {
  // 'entering' | 'lifting' | 'vacuuming' | 'holding' | 'releasing' | 'exiting'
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
  const vacuumStartTimeRef = useRef(0);
  const releaseStartTimeRef = useRef(0);
  const releaseStartValueRef = useRef(0.99);
  const releaseWithBlastRef = useRef(false);
  const earlyExitAtRef = useRef(0);
  const currentProgressRef = useRef(0.01);
  const liftedRef = useRef(false);
  const vacuumStartedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const arrivalTimersRef = useRef([]);

  const setPhaseSync = useCallback((nextPhase) => {
    if (phaseRef.current === 'exiting' && nextPhase !== 'exiting') return;
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const updateCachedVortexCenter = useCallback(
    (liftYOffset = 0) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      vortexCenterRef.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2 + liftYOffset,
        initialized: true,
      };
    },
    [stageRef, vortexCenterRef],
  );

  const triggerBadgeLift = useCallback(() => {
    if (liftedRef.current || reducedMotionRef.current) return;
    liftedRef.current = true;
    const liftY = getBadgeLiftY(window.innerHeight);
    updateCachedVortexCenter(liftY);
    if (badgeLiftRef.current) {
      badgeLiftRef.current.animate(
        [
          { transform: 'translate3d(0, 0px, 0) scale(1)' },
          { transform: 'translate3d(0, 6px, 0) scale(0.96)', offset: 0.28 },
          { transform: `translate3d(0, ${liftY}px, 0) scale(1.06)` },
        ],
        { duration: BADGE_LIFT_DURATION_MS, easing: BADGE_LIFT_EASE, fill: 'forwards' },
      );
    }
  }, [badgeLiftRef, updateCachedVortexCenter]);

  const suckIconsSpiraling = useCallback(
    (excludeName = null, staggerSpanMs = 110, flightMs = 240, withArrivalRipples = false) => {
      if (reducedMotionRef.current) return;
      const liftY = getBadgeLiftY(window.innerHeight);
      const vc = vortexCenterRef.current;
      const entries = Array.from(toolRefsMap.current.entries()).filter(
        ([name, el]) => el && name !== excludeName,
      );
      const count = Math.max(1, entries.length);
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      entries.forEach(([name, el], idx) => {
        const anim = iconAnimsRef.current.get(name);
        if (anim) {
          try {
            anim.cancel();
          } catch {}
          iconAnimsRef.current.delete(name);
        }
        const meta = el._iconMeta;
        const layout = meta ? getIconLayout(meta, vw, vh) : { targetX: 0, targetY: 110 };
        const keyframes = buildSpiralSuctionKeyframes(layout.targetX, layout.targetY, 0, liftY);
        const delay = count > 1 ? Math.round((idx / (count - 1)) * staggerSpanMs) : 0;

        el.animate(keyframes, {
          duration: flightMs,
          delay,
          easing: 'ease-in',
          fill: 'forwards',
        });

        if (withArrivalRipples && idx % 3 === 0) {
          const timer = window.setTimeout(() => {
            if (phaseRef.current !== 'exiting') {
              spawnContractingRipple(vc.x, vc.y, 124);
            }
          }, delay + Math.round(flightMs * 0.72));
          arrivalTimersRef.current.push(timer);
        }
      });
    },
    [iconAnimsRef, spawnContractingRipple, toolRefsMap, vortexCenterRef],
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
      triggerBadgeLift();
      // Stagger ungrabbed icons along spiral paths over ~560ms (still moving at 200ms, gone ~800ms)
      suckIconsSpiraling(caughtToolName, GRAB_STAGGER_SPAN_MS, 240, true);
      audioRef.current?.startSuction('hold');
      wakeLoop();
    },
    [audioRef, setPhaseSync, suckIconsSpiraling, triggerBadgeLift, wakeLoop],
  );

  const endHold = useCallback(
    (cancelled = false) => {
      if (phaseRef.current !== 'holding') return;
      const now = performance.now();
      const elapsed = now - mountTimeRef.current;

      audioRef.current?.releaseCatch();

      if (cancelled) {
        suctionPowerRef.current = 0;
        if (barBrandFillRef.current) barBrandFillRef.current.style.opacity = '0';
        if (barGlowRef.current) barGlowRef.current.style.opacity = '0';
        setPhaseSync('exiting');
        setVisible(false);
        return;
      }

      if (elapsed < IDLE_EXIT_START_MS + EXIT_DURATION_MS) {
        // Released before 2.7s: NO blast, spiral released icon in, finish to 100%, reveal by <= 2.9s
        if (barBrandFillRef.current) barBrandFillRef.current.style.opacity = '0';
        if (barGlowRef.current) barGlowRef.current.style.opacity = '0';
        onEarlyReleaseIconRef.current?.();
        releaseWithBlastRef.current = false;
        earlyExitAtRef.current = Math.min(2740, Math.max(IDLE_EXIT_START_MS, elapsed + 180));
        releaseStartTimeRef.current = now;
        releaseStartValueRef.current = currentProgressRef.current;
        setPhaseSync('releasing');
      } else {
        // Released from 2.7s to 4.3s: one blast cue, reveal by <= 4.7s
        releaseStartTimeRef.current = now;
        releaseStartValueRef.current = Math.min(0.9999, Math.max(0.99, currentProgressRef.current));
        releaseWithBlastRef.current = true;
        setPhaseSync('releasing');
      }
    },
    [audioRef, onEarlyReleaseIconRef, setPhaseSync, setVisible, suctionPowerRef],
  );

  const skipIntro = useCallback(() => {
    if (phaseRef.current === 'exiting') return;
    suctionPowerRef.current = 0;
    audioRef.current?.releaseCatch();
    setPhaseSync('exiting');
    setVisible(false);
  }, [audioRef, setPhaseSync, setVisible, suctionPowerRef]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotionRef.current = reducedMotion;

    const mountTime = performance.now();
    mountTimeRef.current = mountTime;
    performance.mark('preloader:mount');
    updateCachedVortexCenter(0);

    const onResize = () => updateCachedVortexCenter(liftedRef.current ? getBadgeLiftY(window.innerHeight) : 0);
    window.addEventListener('resize', onResize);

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

    // 2. Icons settle into 2-3 semicircle arcs below badge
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
    let smoothedPower = 0;

    const setProgressDom = (scale, text) => {
      currentProgressRef.current = scale;
      if (barFillRef.current) barFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      if (barBrandFillRef.current) barBrandFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      if (barGlowRef.current) barGlowRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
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
      suctionPowerRef.current = 0;
      setPhaseSync('exiting');
      setProgressDom(1, '100%');
      setStatusText('READY');
      audioRef.current?.stopSuction(120);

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
          const vc = vortexCenterRef.current;
          ripplesRef.current.push({
            x: vc.x,
            y: vc.y,
            startTime: performance.now(),
            durationMs: 650,
            startRadius: 18,
            maxRadius: 230,
            splash: true,
          });
          wakeLoop();
        }
      }

      exitTimer = window.setTimeout(() => {
        setVisible(false);
      }, withBlast ? 20 : 0);
    };

    const idleEndMs = reducedMotion
      ? Math.max(180, REDUCED_MOTION_TOTAL_MS - EXIT_DURATION_MS)
      : IDLE_EXIT_START_MS;

    const tick = (now) => {
      if (phaseRef.current === 'exiting') return;
      const wallElapsed = Math.max(0, now - mountTime);

      // Hard cap guarantee: reveal by 4.7s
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

        if (!reducedMotion && wallElapsed >= BADGE_LIFT_START_MS) {
          setPhaseSync('lifting');
          triggerBadgeLift();
        } else if (t >= 1) {
          triggerBlastAndExit(false);
          return;
        }
      } else if (phaseRef.current === 'lifting') {
        const t = Math.min(1, wallElapsed / idleEndMs);
        const scale = 0.01 + t * 0.99;
        const pct = Math.max(1, Math.min(99, Math.round(scale * 100)));
        setProgressDom(scale, `${String(pct).padStart(2, '0')}%`);

        if (wallElapsed >= VACUUM_START_MS && !vacuumStartedRef.current) {
          vacuumStartedRef.current = true;
          vacuumStartTimeRef.current = now;
          setPhaseSync('vacuuming');
          suckIconsSpiraling(null, 110, 240, true);
          audioRef.current?.startSuction('idle');
          wakeLoop();
        }
      } else if (phaseRef.current === 'vacuuming') {
        const vElapsed = now - vacuumStartTimeRef.current;
        const vT = clamp(vElapsed / VACUUM_DURATION_MS, 0, 1);
        suctionPowerRef.current = Math.pow(vT, 0.8);
        wakeLoop();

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
        if (wallElapsed >= AUTO_SNAP_MS) {
          performance.mark('preloader:snap');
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
        const holdSpan = Math.max(200, AUTO_SNAP_MS - (holdStartTimeRef.current - mountTime));
        const timeProgress = clamp(holdElapsed / holdSpan, 0, 1);
        const dragProgress = clamp(dragProgressRef.current || 0, 0, 1);
        const targetPower = clamp(0.7 * timeProgress + 0.3 * dragProgress, 0, 1);
        smoothedPower += (targetPower - smoothedPower) * 0.18;
        suctionPowerRef.current = reducedMotion ? 0 : smoothedPower;
        audioRef.current?.setSuctionPower(smoothedPower);
        if (!reducedMotion) {
          onTickHoldRef?.current?.();
        }
        wakeLoop();

        const brandOpacity = reducedMotion ? 1 : Math.min(1, holdElapsed / BRAND_FADE_MS);
        const glowOpacity = reducedMotion ? 0.45 : Math.min(0.95, 0.2 + smoothedPower * 0.75);

        if (barBrandFillRef.current) barBrandFillRef.current.style.opacity = brandOpacity.toFixed(3);
        if (barGlowRef.current) barGlowRef.current.style.opacity = glowOpacity.toFixed(3);

        // Drive grabbed icon tremble, glow, and beat-synced blink (<= 3 Hz)
        const activeEntry = Array.from(toolRefsMap.current.entries()).find(([, el]) =>
          el?.classList.contains('preloader__tool--active'),
        );
        if (activeEntry) {
          const toolEl = activeEntry[1];
          const blinkEl = toolEl.querySelector('.preloader__tool-blink');
          const toolGlowEl = toolEl.querySelector('.preloader__tool-glow');
          const innerEl = toolEl.querySelector('.preloader__tool-inner');
          if (toolGlowEl) toolGlowEl.style.opacity = glowOpacity.toFixed(3);
          if (blinkEl) {
            if (reducedMotion) {
              blinkEl.style.opacity = '0.35';
            } else {
              const { pulse } = audioRef.current?.getHoldPulse(now, smoothedPower) || { pulse: 0 };
              blinkEl.style.opacity = (pulse * 0.85).toFixed(3);
            }
          }
          if (innerEl && !reducedMotion) {
            const amp = 0.8 + smoothedPower * 4.6;
            const freq = 16 + smoothedPower * 34;
            const sec = holdElapsed * 0.001;
            const tx = Math.sin(sec * freq * Math.PI * 2) * amp;
            const ty = Math.cos(sec * freq * 0.83 * Math.PI * 2) * amp * 0.78;
            innerEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
          }
        }

        if (wallElapsed < IDLE_EXIT_START_MS + EXIT_DURATION_MS) {
          const t = Math.min(1, wallElapsed / (IDLE_EXIT_START_MS + EXIT_DURATION_MS));
          const scale = Math.min(0.99, 0.01 + t * 0.98);
          const pct = Math.max(1, Math.min(99, Math.round(scale * 100)));
          setProgressDom(scale, `${String(pct).padStart(2, '0')}%`);
          setStatusText('HOLDING');
        } else {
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
        const span = releaseWithBlastRef.current
          ? RELEASE_GLIDE_MS
          : Math.max(RELEASE_GLIDE_MS, earlyExitAtRef.current - (releaseStartTimeRef.current - mountTime));
        const relT = clamp((now - releaseStartTimeRef.current) / span, 0, 1);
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
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(exitTimer);
      arrivalTimersRef.current.forEach((t) => window.clearTimeout(t));
      arrivalTimersRef.current = [];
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
    dragProgressRef,
    iconAnimsRef,
    onAutoSnapRef,
    onEarlyReleaseIconRef,
    onTickHoldRef,
    orbitalIcons,
    ripplesRef,
    setPhaseSync,
    setVisible,
    suckIconsSpiraling,
    suctionPowerRef,
    toolRefsMap,
    triggerBadgeLift,
    updateCachedVortexCenter,
    vortexCenterRef,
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
  };
}

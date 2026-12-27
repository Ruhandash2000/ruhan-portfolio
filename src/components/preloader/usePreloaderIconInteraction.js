import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HIT_RADIUS_PX,
  MAX_INWARD_PULL_PX,
  buildSpiralSuctionKeyframes,
  clamp,
  getBadgeLiftY,
  getThemeBrandColor,
} from './preloaderConstants.js';

export function usePreloaderIconInteraction({
  loaderRef,
  stageRef,
  toolRefsMap,
  iconAnimsRef,
  audioRef,
  pointerRef,
  suctionPowerRef,
  vortexCenterRef,
  dragProgressRef,
  phaseRef,
  onStartHold,
  onEndHold,
  onSpawnShard,
  onPointerStillDownAtExit,
  spawnRipple,
}) {
  const [caughtName, setCaughtName] = useState(null);
  const [heldBrand, setHeldBrand] = useState(null);

  const activePointerIdRef = useRef(null);
  const caughtDataRef = useRef(null);
  const lastHoveredRef = useRef(null);
  const stageCenterRef = useRef({ x: 0, y: 0 });
  const pullRafRef = useRef(0);

  const refreshStageCenter = useCallback(() => {
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      stageCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    return stageCenterRef.current;
  }, [stageRef]);

  useEffect(() => {
    refreshStageCenter();
    window.addEventListener('resize', refreshStageCenter);
    return () => window.removeEventListener('resize', refreshStageCenter);
  }, [refreshStageCenter]);

  const applyHeldPosition = useCallback(() => {
    pullRafRef.current = 0;
    const data = caughtDataRef.current;
    if (!data) return;
    const el = toolRefsMap.current.get(data.name);
    if (!el) return;

    const ptr = pointerRef.current;
    const sc = stageCenterRef.current;
    const liftY = getBadgeLiftY(window.innerHeight);

    // Pointer position in stage-local coordinates
    const ptrLocalX = ptr.x - sc.x;
    const ptrLocalY = ptr.y - sc.y;

    // Pull inward toward lifted badge by suctionPower * MAX_INWARD_PULL_PX (<= 28px -> always within 30px of pointer)
    const toBadgeX = 0 - ptrLocalX;
    const toBadgeY = liftY - ptrLocalY;
    const distToBadge = Math.hypot(toBadgeX, toBadgeY) || 1;
    const pullMag = clamp(suctionPowerRef.current || 0, 0, 1) * MAX_INWARD_PULL_PX;
    const pullX = (toBadgeX / distToBadge) * Math.min(pullMag, distToBadge);
    const pullY = (toBadgeY / distToBadge) * Math.min(pullMag, distToBadge);

    const tx = ptrLocalX + pullX;
    const ty = ptrLocalY + pullY;
    data.curX = tx;
    data.curY = ty;

    el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(1.18)`;
  }, [pointerRef, suctionPowerRef, toolRefsMap]);

  const scheduleHeldRaf = useCallback(() => {
    if (pullRafRef.current) return;
    pullRafRef.current = window.requestAnimationFrame(applyHeldPosition);
  }, [applyHeldPosition]);

  const spiralIconIntoBadge = useCallback(
    (data, durationMs = 200) => {
      const el = toolRefsMap.current.get(data.name);
      if (!el) return;
      const innerEl = el.querySelector('.preloader__tool-inner');
      if (innerEl) innerEl.style.transform = '';
      const anim = iconAnimsRef.current.get(data.name);
      if (anim) {
        try {
          anim.cancel();
        } catch {}
        iconAnimsRef.current.delete(data.name);
      }
      const liftY = getBadgeLiftY(window.innerHeight);
      const startX = typeof data.curX === 'number' ? data.curX : data.anchorX;
      const startY = typeof data.curY === 'number' ? data.curY : data.anchorY;
      const keyframes = buildSpiralSuctionKeyframes(startX, startY, 0, liftY);
      el.animate(keyframes, {
        duration: durationMs,
        easing: 'ease-in',
        fill: 'forwards',
      });
    },
    [iconAnimsRef, toolRefsMap],
  );

  const releaseGrab = useCallback(
    (clientX, clientY, pointerType = 'mouse', cancelled = false, isAutoSnap = false) => {
      const data = caughtDataRef.current;
      if (!data) return;

      if (pullRafRef.current) {
        window.cancelAnimationFrame(pullRafRef.current);
        pullRafRef.current = 0;
      }

      const px = typeof clientX === 'number' ? clientX : pointerRef.current.x;
      const py = typeof clientY === 'number' ? clientY : pointerRef.current.y;
      const isTouch = pointerType === 'touch' || data.isTouch;
      const activeId = activePointerIdRef.current;

      caughtDataRef.current = null;
      activePointerIdRef.current = null;
      dragProgressRef.current = 0;
      setCaughtName(null);

      if (isAutoSnap) {
        onPointerStillDownAtExit?.(activeId);
      }

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      spiralIconIntoBadge(data, isAutoSnap ? 160 : 240);

      if (!cancelled && !reducedMotion && Number.isFinite(px) && Number.isFinite(py)) {
        const dx = px - data.startClientX;
        const dy = py - data.startClientY;
        const rotate = Math.round((Math.atan2(dy || data.anchorY, dx || data.anchorX) * 180) / Math.PI + 135);
        onSpawnShard?.({
          x: px,
          y: py,
          rotate,
          brandColor: data.brandColor,
          isTouch,
        });
        spawnRipple(px, py, true);
      }

      if (!isAutoSnap) {
        onEndHold(cancelled);
      }
    },
    [
      dragProgressRef,
      onEndHold,
      onPointerStillDownAtExit,
      onSpawnShard,
      pointerRef,
      spawnRipple,
      spiralIconIntoBadge,
    ],
  );

  const autoSnap = useCallback(() => {
    if (!caughtDataRef.current) return;
    releaseGrab(undefined, undefined, caughtDataRef.current.isTouch ? 'touch' : 'mouse', false, true);
  }, [releaseGrab]);

  const spiralReleasedIcon = useCallback(() => {
    // Already triggered inside releaseGrab via spiralIconIntoBadge
  }, []);

  const handlePointerDown = useCallback(
    (e) => {
      // Grabbing closes at 2.2s (when vacuum starts)
      if (
        phaseRef.current === 'vacuuming' ||
        phaseRef.current === 'releasing' ||
        phaseRef.current === 'exiting'
      ) {
        return;
      }
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointerIdRef.current !== null) return;

      pointerRef.current = { x: e.clientX, y: e.clientY, active: e.pointerType !== 'touch' };
      spawnRipple(e.clientX, e.clientY, true);

      if (e.pointerType !== 'touch') {
        audioRef.current?.unlock();
      }

      const sc = refreshStageCenter();
      let bestMatch = null;
      let bestDist = HIT_RADIUS_PX;

      toolRefsMap.current.forEach((el, name) => {
        if (!el) return;
        const opacity = parseFloat(window.getComputedStyle(el).opacity);
        if (opacity < 0.95) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
        if (dist <= bestDist) {
          bestDist = dist;
          bestMatch = { el, name, cx, cy };
        }
      });

      if (!bestMatch) return;

      activePointerIdRef.current = e.pointerId;
      try {
        loaderRef.current?.setPointerCapture(e.pointerId);
      } catch {}

      const anchorX = bestMatch.cx - sc.x;
      const anchorY = bestMatch.cy - sc.y;

      const anim = iconAnimsRef.current.get(bestMatch.name);
      if (anim) {
        try {
          anim.cancel();
        } catch {}
        iconAnimsRef.current.delete(bestMatch.name);
      }
      bestMatch.el.style.opacity = '1';
      bestMatch.el.style.transform = `translate3d(${anchorX.toFixed(1)}px, ${anchorY.toFixed(1)}px, 0) scale(1.18)`;

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const brandColor = getThemeBrandColor(bestMatch.name, isDark);

      caughtDataRef.current = {
        name: bestMatch.name,
        anchorX,
        anchorY,
        curX: anchorX,
        curY: anchorY,
        brandColor,
        isTouch: e.pointerType === 'touch',
        startClientX: e.clientX,
        startClientY: e.clientY,
      };

      const vc = vortexCenterRef.current;
      const distFromBadge = Math.hypot(e.clientX - vc.x, e.clientY - vc.y);
      dragProgressRef.current = clamp(
        (distFromBadge / Math.max(window.innerWidth, window.innerHeight)) * 1.4,
        0,
        1,
      );

      setCaughtName(bestMatch.name);
      setHeldBrand(brandColor);

      audioRef.current?.startCatch(bestMatch.name, isDark ? 'dark' : 'light');
      onStartHold(bestMatch.name);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14);
      }
    },
    [
      audioRef,
      dragProgressRef,
      iconAnimsRef,
      loaderRef,
      onStartHold,
      phaseRef,
      pointerRef,
      refreshStageCenter,
      spawnRipple,
      toolRefsMap,
      vortexCenterRef,
    ],
  );

  const handlePointerMove = useCallback(
    (e) => {
      const ptr = pointerRef.current;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.active = e.pointerType !== 'touch';

      if (!caughtDataRef.current) {
        if (e.pointerType !== 'touch') {
          const lastX = ptr.lastRippleX ?? -999;
          const lastY = ptr.lastRippleY ?? -999;
          if ((e.clientX - lastX) ** 2 + (e.clientY - lastY) ** 2 >= 484) {
            ptr.lastRippleX = e.clientX;
            ptr.lastRippleY = e.clientY;
            spawnRipple(e.clientX, e.clientY, false);
          }

          const hoverEl = e.target instanceof Element ? e.target.closest?.('[data-tool-name]') : null;
          const hoverName = hoverEl?.getAttribute('data-tool-name') || null;
          if (hoverName && hoverName !== lastHoveredRef.current) {
            lastHoveredRef.current = hoverName;
            audioRef.current?.playHover?.(hoverName);
          } else if (!hoverName) {
            lastHoveredRef.current = null;
          }
        }
        return;
      }

      if (activePointerIdRef.current !== e.pointerId) return;

      // Distance changes intensity ONLY — never releases, finishes, or blasts
      const vc = vortexCenterRef.current;
      const distFromBadge = Math.hypot(e.clientX - vc.x, e.clientY - vc.y);
      dragProgressRef.current = clamp(
        (distFromBadge / Math.max(window.innerWidth, window.innerHeight)) * 1.4,
        0,
        1,
      );
      scheduleHeldRaf();
    },
    [audioRef, dragProgressRef, pointerRef, scheduleHeldRaf, spawnRipple, vortexCenterRef],
  );

  const handlePointerUp = useCallback(
    (e) => {
      if (e.pointerType === 'touch') {
        audioRef.current?.unlock();
      }
      if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
        return;
      }
      try {
        if (loaderRef.current?.hasPointerCapture?.(e.pointerId)) {
          loaderRef.current.releasePointerCapture(e.pointerId);
        }
      } catch {}
      releaseGrab(e.clientX, e.clientY, e.pointerType, false, false);
    },
    [audioRef, loaderRef, releaseGrab],
  );

  const handlePointerCancel = useCallback(
    (e) => {
      if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
        return;
      }
      releaseGrab(e.clientX, e.clientY, e.pointerType, true, false);
    },
    [releaseGrab],
  );

  const handleTouchEndUnlock = useCallback(() => {
    audioRef.current?.unlock();
  }, [audioRef]);

  useEffect(() => {
    const onBlur = () => {
      pointerRef.current.active = false;
      if (caughtDataRef.current) {
        releaseGrab(undefined, undefined, 'mouse', true, false);
      }
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [pointerRef, releaseGrab]);

  return {
    caughtName,
    heldBrand,
    autoSnap,
    spiralReleasedIcon,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleTouchEndUnlock,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HIT_RADIUS_PX,
  VACUUM_EASE,
  getIconLayout,
  getThemeBrandColor,
} from './preloaderConstants.js';

export function usePreloaderIconInteraction({
  loaderRef,
  stageRef,
  toolRefsMap,
  iconAnimsRef,
  audioRef,
  pointerRef,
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
  const pullRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, rafId: 0 });
  const stageRectRef = useRef(null);

  const refreshStageRect = useCallback(() => {
    if (stageRef.current) {
      stageRectRef.current = stageRef.current.getBoundingClientRect();
    }
    return stageRectRef.current;
  }, [stageRef]);

  useEffect(() => {
    refreshStageRect();
    window.addEventListener('resize', refreshStageRect);
    return () => window.removeEventListener('resize', refreshStageRect);
  }, [refreshStageRect]);

  const applyGrabTransform = useCallback(() => {
    const data = caughtDataRef.current;
    if (!data) return;
    const el = toolRefsMap.current.get(data.name);
    if (!el) return;
    const pull = pullRef.current;
    const tx = data.anchorX + pull.x;
    const ty = data.anchorY + pull.y;
    el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(1.18)`;
  }, [toolRefsMap]);

  const schedulePullRaf = useCallback(() => {
    const pull = pullRef.current;
    if (pull.rafId) return;
    const step = () => {
      pull.rafId = 0;
      if (!caughtDataRef.current) return;
      pull.x += (pull.targetX - pull.x) * 0.45;
      pull.y += (pull.targetY - pull.y) * 0.45;
      applyGrabTransform();
      if (Math.abs(pull.targetX - pull.x) > 0.15 || Math.abs(pull.targetY - pull.y) > 0.15) {
        pull.rafId = window.requestAnimationFrame(step);
      }
    };
    pull.rafId = window.requestAnimationFrame(step);
  }, [applyGrabTransform]);

  const snapIconIntoBadge = useCallback(
    (data) => {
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
      const computed = window.getComputedStyle(el);
      const startTransform =
        computed.transform && computed.transform !== 'none'
          ? computed.transform
          : el.style.transform || `translate3d(${data.anchorX}px, ${data.anchorY}px, 0) scale(1.18)`;
      el.animate(
        [
          { transform: startTransform, opacity: 1 },
          { transform: 'translate3d(0px, 0px, 0) scale(0.16)', opacity: 0 },
        ],
        { duration: 240, easing: VACUUM_EASE, fill: 'forwards' },
      );
    },
    [iconAnimsRef, toolRefsMap],
  );

  const releaseGrab = useCallback(
    (clientX, clientY, pointerType = 'mouse', cancelled = false, isAutoSnap = false) => {
      const data = caughtDataRef.current;
      if (!data) return;

      const pull = pullRef.current;
      if (pull.rafId) {
        window.cancelAnimationFrame(pull.rafId);
        pull.rafId = 0;
      }

      const px = typeof clientX === 'number' ? clientX : pointerRef.current.x;
      const py = typeof clientY === 'number' ? clientY : pointerRef.current.y;
      const isTouch = pointerType === 'touch' || data.isTouch;
      const activeId = activePointerIdRef.current;

      caughtDataRef.current = null;
      activePointerIdRef.current = null;
      pull.x = 0;
      pull.y = 0;
      pull.targetX = 0;
      pull.targetY = 0;
      setCaughtName(null);

      if (isAutoSnap) {
        onPointerStillDownAtExit?.(activeId);
      }

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (isAutoSnap) {
        snapIconIntoBadge(data);
        if (!reducedMotion && Number.isFinite(px) && Number.isFinite(py)) {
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
        return;
      }

      // Restore icon smoothly if released manually before vacuum, else snap in
      const el = toolRefsMap.current.get(data.name);
      if (el) {
        const innerEl = el.querySelector('.preloader__tool-inner');
        if (innerEl) innerEl.style.transform = '';
        const layout = getIconLayout(data.icon, window.innerWidth, window.innerHeight);
        const anim = iconAnimsRef.current.get(data.name);
        if (anim) {
          try {
            anim.cancel();
          } catch {}
          iconAnimsRef.current.delete(data.name);
        }
        el.animate(
          [
            {
              transform:
                el.style.transform || `translate3d(${data.anchorX}px, ${data.anchorY}px, 0) scale(1.18)`,
              opacity: 1,
            },
            {
              transform: `translate3d(${layout.targetX}px, ${layout.targetY}px, 0) scale(1)`,
              opacity: 1,
            },
          ],
          { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
        );
      }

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

      onEndHold(cancelled);
    },
    [
      iconAnimsRef,
      onEndHold,
      onPointerStillDownAtExit,
      onSpawnShard,
      pointerRef,
      snapIconIntoBadge,
      spawnRipple,
      toolRefsMap,
    ],
  );

  const autoSnap = useCallback(() => {
    if (!caughtDataRef.current) return;
    releaseGrab(undefined, undefined, caughtDataRef.current.isTouch ? 'touch' : 'mouse', false, true);
  }, [releaseGrab]);

  const handlePointerDown = useCallback(
    (e) => {
      // Grabbing closes once vacuum starts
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

      // Touch audio unlocks on pointerup/touchend, never pointerdown
      if (e.pointerType !== 'touch') {
        audioRef.current?.unlock();
      }

      const stageRect = refreshStageRect();
      if (!stageRect) return;

      // Single hit test: nearest fully visible icon center within 24px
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

      const anchorX = bestMatch.cx - (stageRect.left + stageRect.width / 2);
      const anchorY = bestMatch.cy - (stageRect.top + stageRect.height / 2);

      const anim = iconAnimsRef.current.get(bestMatch.name);
      if (anim) {
        try {
          anim.cancel();
        } catch {}
        iconAnimsRef.current.delete(bestMatch.name);
      }
      bestMatch.el.style.opacity = '1';
      bestMatch.el.style.transform = `translate3d(${anchorX.toFixed(2)}px, ${anchorY.toFixed(2)}px, 0) scale(1.18)`;

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const brandColor = getThemeBrandColor(bestMatch.name, isDark);

      caughtDataRef.current = {
        name: bestMatch.name,
        anchorX,
        anchorY,
        brandColor,
        isTouch: e.pointerType === 'touch',
        icon: bestMatch.el._iconMeta,
        startClientX: e.clientX,
        startClientY: e.clientY,
      };
      pullRef.current.x = 0;
      pullRef.current.y = 0;
      pullRef.current.targetX = 0;
      pullRef.current.targetY = 0;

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
      iconAnimsRef,
      loaderRef,
      onStartHold,
      phaseRef,
      pointerRef,
      refreshStageRect,
      spawnRipple,
      toolRefsMap,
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

          // Hover sound only — never grabs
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

      const data = caughtDataRef.current;
      const dx = e.clientX - data.startClientX;
      const dy = e.clientY - data.startClientY;
      const dist = Math.hypot(dx, dy) || 1;
      const maxPull = 34;
      const resist = maxPull * Math.tanh(dist / 75);
      pullRef.current.targetX = (dx / dist) * resist;
      pullRef.current.targetY = (dy / dist) * resist;
      schedulePullRaf();
    },
    [audioRef, pointerRef, schedulePullRaf, spawnRipple],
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
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleTouchEndUnlock,
  };
}

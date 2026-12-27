import { useCallback, useEffect, useRef, useState } from 'react';
import { TOOL_BRANDS } from '../../data/portfolio.js';
import { audioManager } from '../../utils/audioManager.js';
import { BREAK_AWAY_PX, clamp } from './preloaderConstants.js';

export function usePreloaderIconInteraction({
  stageRef,
  audioRef,
  pointerRef,
  isPointerDownRef,
  isHeldRef,
  isBlastingRef,
  caughtIconRef,
  isBadgeHeld,
  setIsBadgeHeld,
  isBadgeHeldRef,
  spawnRipple,
}) {
  const [caughtIcon, setCaughtIcon] = useState(null);
  const [pullOffset, setPullOffset] = useState({ x: 0, y: 0 });
  const [rippedIcons, setRippedIcons] = useState(() => new Map());
  const [tornShards, setTornShards] = useState([]);
  const [heldBrand, setHeldBrand] = useState(null);

  const caughtToolRef = useRef(null);
  const caughtInnerRef = useRef(null);
  const caughtDirRef = useRef({ dirX: 0, dirY: 0, startTime: 0 });
  const pullOffsetRef = useRef({ x: 0, y: 0 });
  const shardIdRef = useRef(0);

  useEffect(() => {
    caughtIconRef.current = caughtIcon;
    isBadgeHeldRef.current = isBadgeHeld;
    isHeldRef.current = Boolean(caughtIcon || isBadgeHeld);
  }, [caughtIcon, isBadgeHeld, caughtIconRef, isBadgeHeldRef, isHeldRef]);

  /* Real-time escalating desperation tremor + gradual brand-color tension (0 -> 1) */
  useEffect(() => {
    if (!caughtIcon) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    let rafId = 0;
    const start = performance.now();
    const len = Math.hypot(caughtIcon.anchorX, caughtIcon.anchorY) || 1;
    const dirX = -caughtIcon.anchorX / len;
    const dirY = -caughtIcon.anchorY / len;
    const perpX = -dirY;
    const perpY = dirX;
    caughtDirRef.current = { dirX, dirY, startTime: start };

    const animateTension = (now) => {
      const el = caughtInnerRef.current;
      const toolEl = caughtToolRef.current;
      const p = Math.min(1, (now - start) / 1720);
      const easeP = p * p;

      if (toolEl) {
        toolEl.style.setProperty('--tension', easeP.toFixed(3));
      }
      audioRef.current?.setTension(easeP);

      if (el) {
        const pullMag = 1.5 + easeP * 8;
        const freq = 18 + easeP * 44;
        const vibAmp = 0.25 + easeP * 3.1;
        const vib = Math.sin((now - start) * 0.001 * freq * Math.PI * 2) * vibAmp;
        const jitterFwd = Math.cos((now - start) * 0.001 * (freq * 0.7) * Math.PI * 2) * (0.4 + easeP * 2.2);

        const tx = dirX * (pullMag + jitterFwd) + perpX * vib;
        const ty = dirY * (pullMag + jitterFwd) + perpY * vib;
        const sc = 1 - easeP * 0.06;

        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(3)})`;
      }
      rafId = window.requestAnimationFrame(animateTension);
    };

    rafId = window.requestAnimationFrame(animateTension);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (caughtInnerRef.current) {
        caughtInnerRef.current.style.transform = '';
      }
      if (caughtToolRef.current) {
        caughtToolRef.current.style.removeProperty('--tension');
      }
    };
  }, [caughtIcon, audioRef]);

  const getStageCoords = useCallback(
    (clientX, clientY) => {
      const stage = stageRef.current;
      if (!stage) return { x: 0, y: 0 };
      const rect = stage.getBoundingClientRect();
      return {
        x: clientX - (rect.left + rect.width / 2),
        y: clientY - (rect.top + rect.height / 2),
      };
    },
    [stageRef],
  );

  const tearCaughtIcon = useCallback(
    (forceReleasePointer = false) => {
      const current = caughtIconRef.current;
      if (!current) return;

      const tearX = current.anchorX + pullOffsetRef.current.x;
      const tearY = current.anchorY + pullOffsetRef.current.y;
      const ptr = pointerRef.current;
      const tipPos = ptr.active ? getStageCoords(ptr.x, ptr.y) : { x: tearX, y: tearY };

      const dx = tipPos.x - tearX;
      const dy = tipPos.y - tearY;
      const grabLen = Math.hypot(dx, dy);
      const refX = grabLen > 4 ? dx : current.anchorX;
      const refY = grabLen > 4 ? dy : current.anchorY;
      const shardRotate = Math.round((Math.atan2(refY, refX) * 180) / Math.PI + 135);

      caughtIconRef.current = null;
      pullOffsetRef.current = { x: 0, y: 0 };
      setCaughtIcon(null);
      setPullOffset({ x: 0, y: 0 });
      const theme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      audioRef.current?.playBlast(theme);
      audioManager.setDuck(false, 1, 380);

      if (forceReleasePointer) {
        isPointerDownRef.current = false;
        isHeldRef.current = false;
      }

      setRippedIcons((prev) => {
        const next = new Map(prev);
        next.set(current.name, current.brandBg);
        return next;
      });

      const id = ++shardIdRef.current;
      setTornShards((prev) => [
        ...prev,
        { id, x: tipPos.x, y: tipPos.y, rotate: shardRotate, brandBg: current.brandBg },
      ]);
      window.setTimeout(() => {
        setTornShards((prev) => prev.filter((s) => s.id !== id));
      }, 380);

      const stage = stageRef.current;
      if (stage) {
        const rect = stage.getBoundingClientRect();
        spawnRipple(rect.left + rect.width / 2 + tipPos.x, rect.top + rect.height / 2 + tipPos.y, true);
      }
    },
    [audioRef, caughtIconRef, getStageCoords, isHeldRef, isPointerDownRef, pointerRef, spawnRipple, stageRef],
  );

  const tearCaughtIconRef = useRef(tearCaughtIcon);
  useEffect(() => {
    tearCaughtIconRef.current = tearCaughtIcon;
  }, [tearCaughtIcon]);

  const isElementCatchable = useCallback(
    (el) => {
      if (!el || isBlastingRef.current) return false;
      return parseFloat(window.getComputedStyle(el).opacity) > 0.25;
    },
    [isBlastingRef],
  );

  const catchIcon = useCallback(
    (name, anchorX, anchorY, clientX, clientY) => {
      if (caughtIconRef.current || isBlastingRef.current) return;
      const brandBg =
        TOOL_BRANDS[name]?.bg ||
        (name === 'TanStack' ? TOOL_BRANDS['TanStack Start/Router']?.bg : null) ||
        '#f2f2ec';
      const next = { name, anchorX, anchorY, brandBg };
      caughtIconRef.current = next;
      pullOffsetRef.current = { x: 0, y: 0 };
      isHeldRef.current = true;
      setHeldBrand(brandBg);
      setCaughtIcon(next);
      setPullOffset({ x: 0, y: 0 });
      spawnRipple(clientX, clientY, true);

      const theme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      audioRef.current?.startCatch(name, theme);
      audioManager.setDuck(true, 0.5, 240);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14);
      }
    },
    [audioRef, caughtIconRef, isBlastingRef, isHeldRef, spawnRipple],
  );

  const handleStagePointerDown = useCallback(
    (e) => {
      isPointerDownRef.current = true;
      pointerRef.current = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, active: true };
      spawnRipple(e.clientX, e.clientY, true);

      if (caughtIconRef.current) {
        audioRef.current?.unlock();
      } else {
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-tool-name]');
        const toolName = el?.getAttribute('data-tool-name');
        if (toolName && isElementCatchable(el)) {
          const pos = getStageCoords(e.clientX, e.clientY);
          catchIcon(toolName, pos.x, pos.y, e.clientX, e.clientY);
        }
      }
    },
    [audioRef, catchIcon, caughtIconRef, getStageCoords, isElementCatchable, isPointerDownRef, pointerRef, spawnRipple],
  );

  const handleStagePointerMove = useCallback(
    (e) => {
      const ptr = pointerRef.current;
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.active = true;

      const dx = e.clientX - ptr.lastX;
      const dy = e.clientY - ptr.lastY;
      if (dx * dx + dy * dy >= 484) {
        ptr.lastX = e.clientX;
        ptr.lastY = e.clientY;
        spawnRipple(e.clientX, e.clientY, false);
      }

      if (tornShards.length > 0) {
        const tip = getStageCoords(e.clientX, e.clientY);
        setTornShards((prev) =>
          prev.length === 0 ? prev : prev.map((s) => ({ ...s, x: tip.x, y: tip.y })),
        );
      }

      const active = caughtIconRef.current;
      if (active) {
        const pos = getStageCoords(e.clientX, e.clientY);
        const offsetX = pos.x - active.anchorX;
        const offsetY = pos.y - active.anchorY;
        const dist = Math.hypot(offsetX, offsetY);

        if (dist > BREAK_AWAY_PX) {
          tearCaughtIcon(false);
          isHeldRef.current = Boolean(isBadgeHeldRef.current);
        } else {
          const nextPull = {
            x: Math.round(clamp(offsetX * 0.36, -22, 22)),
            y: Math.round(clamp(offsetY * 0.36, -22, 22)),
          };
          pullOffsetRef.current = nextPull;
          setPullOffset(nextPull);
        }
      } else if (e.pointerType === 'touch' || isPointerDownRef.current) {
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-tool-name]');
        const toolName = el?.getAttribute('data-tool-name');
        if (toolName && isElementCatchable(el)) {
          const pos = getStageCoords(e.clientX, e.clientY);
          catchIcon(toolName, pos.x, pos.y, e.clientX, e.clientY);
        }
      }
    },
    [
      catchIcon,
      caughtIconRef,
      getStageCoords,
      isBadgeHeldRef,
      isElementCatchable,
      isHeldRef,
      isPointerDownRef,
      pointerRef,
      spawnRipple,
      tearCaughtIcon,
      tornShards.length,
    ],
  );

  const handleStagePointerUp = useCallback(() => {
    isPointerDownRef.current = false;
    tearCaughtIcon(true);
    setIsBadgeHeld(false);
    isHeldRef.current = false;
  }, [isHeldRef, isPointerDownRef, setIsBadgeHeld, tearCaughtIcon]);

  const handleStagePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
    isPointerDownRef.current = false;
    tearCaughtIcon(true);
    setIsBadgeHeld(false);
    isHeldRef.current = false;
  }, [isHeldRef, isPointerDownRef, pointerRef, setIsBadgeHeld, tearCaughtIcon]);

  return {
    caughtIcon,
    pullOffset,
    rippedIcons,
    tornShards,
    heldBrand,
    caughtToolRef,
    caughtInnerRef,
    tearCaughtIconRef,
    getStageCoords,
    isElementCatchable,
    catchIcon,
    handleStagePointerDown,
    handleStagePointerMove,
    handleStagePointerUp,
    handleStagePointerLeave,
  };
}

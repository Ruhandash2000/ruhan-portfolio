import { useEffect, useRef, useState } from 'react';
import { audioManager } from '../../utils/audioManager.js';
import {
  BLAST_SETTLE_MS,
  IDLE_SETTLE_MS,
  LOAD_DURATION_MS,
  MAX_HOLD_MS,
} from './preloaderConstants.js';

export function usePreloaderProgress({
  stageRef,
  ripplesRef,
  audioRef,
  isHeldRef,
  isBadgeHeldRef,
  isPointerDownRef,
  isBlastingRef,
  caughtIconRef,
  tearCaughtIconRef,
  setIsBadgeHeld,
  setVisible,
}) {
  const [isHoldingAtEdge, setIsHoldingAtEdge] = useState(false);
  const [isNearBlast, setIsNearBlast] = useState(false);
  const [isBlasting, setIsBlasting] = useState(false);

  const barFillRef = useRef(null);
  const percentRef = useRef(null);
  const elapsedMsRef = useRef(0);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reducedMotion ? 500 : LOAD_DURATION_MS;
    let lastTime = performance.now();
    let elapsed = 0;
    let postOrbitHoldMs = 0;
    let frameId = 0;
    let exitTimer = 0;
    let finishing = false;
    let lastEdge = false;
    let lastNear = false;
    let lastPctText = '';

    const setProgressDom = (scale, text) => {
      if (barFillRef.current) {
        barFillRef.current.style.transform = `scaleX(${scale.toFixed(4)})`;
      }
      if (percentRef.current && text !== lastPctText) {
        lastPctText = text;
        percentRef.current.textContent = text;
      }
    };

    const syncEdgeFlags = (edge, near) => {
      if (edge !== lastEdge) {
        lastEdge = edge;
        setIsHoldingAtEdge(edge);
      }
      if (near !== lastNear) {
        lastNear = near;
        setIsNearBlast(near);
      }
    };

    const tick = (now) => {
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      if (!finishing) {
        elapsed += dt;
        elapsedMsRef.current = elapsed;
        const rawT = Math.min(1, elapsed / duration);

        if (rawT >= 1 && isHeldRef.current) {
          postOrbitHoldMs += dt;
          if (postOrbitHoldMs < MAX_HOLD_MS) {
            const frac = Math.min(99, Math.round((postOrbitHoldMs / 230) * 99));
            setProgressDom(0.99 + (frac / 100) * 0.0099, `99.${String(frac).padStart(2, '0')}%`);
            syncEdgeFlags(true, true);
            frameId = window.requestAnimationFrame(tick);
            return;
          }
          tearCaughtIconRef.current(true);
          setIsBadgeHeld(false);
          isBadgeHeldRef.current = false;
          isPointerDownRef.current = false;
          isHeldRef.current = false;
        }

        if (rawT < 1) {
          const exactScale = 0.01 + rawT * 0.99;
          const pct = Math.max(1, Math.min(99, Math.round(exactScale * 100)));
          const atEdge = isHeldRef.current && pct >= 99;
          setProgressDom(exactScale, `${String(pct).padStart(2, '0')}%`);
          syncEdgeFlags(atEdge, atEdge);
          frameId = window.requestAnimationFrame(tick);
        } else {
          finishing = true;
          isBlastingRef.current = true;
          setProgressDom(1, '100%');
          syncEdgeFlags(false, false);

          const hadCaughtIcon = Boolean(caughtIconRef.current);
          const shouldBlast = postOrbitHoldMs > 0;
          if (shouldBlast) {
            setIsBlasting(true);
            if (hadCaughtIcon) {
              const theme =
                document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
              audioRef.current?.playBlast(theme);
              audioManager.setDuck(false, 1, 380);
            }
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate([12, 24, 16]);
            }
            const stage = stageRef.current;
            if (stage) {
              const rect = stage.getBoundingClientRect();
              ripplesRef.current.push({
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
                radius: 18,
                maxRadius: 260,
                alpha: 0.42,
                lineWidth: 2,
                speed: 4.8,
                decay: 0.955,
              });
            }
          }

          exitTimer = window.setTimeout(() => {
            setVisible(false);
          }, shouldBlast ? BLAST_SETTLE_MS : IDLE_SETTLE_MS);
        }
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(exitTimer);
    };
  }, [
    audioRef,
    caughtIconRef,
    isBadgeHeldRef,
    isBlastingRef,
    isHeldRef,
    isPointerDownRef,
    ripplesRef,
    setIsBadgeHeld,
    setVisible,
    stageRef,
    tearCaughtIconRef,
  ]);

  return { barFillRef, percentRef, isHoldingAtEdge, isNearBlast, isBlasting };
}

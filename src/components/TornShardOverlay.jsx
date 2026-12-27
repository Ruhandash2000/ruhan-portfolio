/* External torn-shard layer rendered outside LoadingScreen so it can outlive the 4.7s exit */
import { useEffect, useRef } from 'react';
import { SHARD_LIFETIME_MS } from './preloader/preloaderConstants.js';

export function TornShardOverlay({ shard, onDone }) {
  const shardRef = useRef(null);
  const targetRef = useRef({ x: 0, y: 0, isTouch: false });

  useEffect(() => {
    if (!shard) return undefined;
    const el = shardRef.current;
    if (!el) return undefined;

    targetRef.current = { x: shard.x, y: shard.y, isTouch: Boolean(shard.isTouch) };
    let curX = shard.x;
    let curY = shard.isTouch ? shard.y - 28 : shard.y;
    const startTime = performance.now();
    let rafId = 0;

    const apply = (now) => {
      const t = (now - startTime) / SHARD_LIFETIME_MS;
      if (t >= 1) {
        onDone?.(shard.id);
        return;
      }
      const destX = targetRef.current.x;
      const destY = targetRef.current.isTouch ? targetRef.current.y - 28 : targetRef.current.y;
      curX += (destX - curX) * 0.48;
      curY += (destY - curY) * 0.48;
      const opacity = Math.max(0, 1 - t * t);
      const scale = 1 - t * 0.22;
      el.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(${shard.rotate}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      rafId = window.requestAnimationFrame(apply);
    };

    const onMove = (e) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      if (e.pointerType === 'touch') targetRef.current.isTouch = true;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(apply);

    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [onDone, shard]);

  if (!shard) return null;

  return (
    <div className="torn-shard-overlay" aria-hidden="true">
      <div
        ref={shardRef}
        className="torn-shard-overlay__piece"
        style={{ '--tool-brand': shard.brandColor }}
      >
        <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path
            d="M11 2 H6 C3.8 2 2 3.8 2 6 V11 L5.5 8.5 L8 9 L9.5 5.5 Z"
            fill="currentColor"
            fillOpacity="0.4"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

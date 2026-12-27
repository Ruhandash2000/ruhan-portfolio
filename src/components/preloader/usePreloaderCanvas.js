import { useCallback, useEffect, useRef } from 'react';

const RIPPLE_DURATION_MS = 920;
const SPLASH_DURATION_MS = 1080;
const VACUUM_RING_DURATION_MS = 340;

export function usePreloaderCanvas({ visible, pointerRef }) {
  const canvasRef = useRef(null);
  const ripplesRef = useRef([]);
  const vacuumRingsRef = useRef([]);
  const wakeLoopRef = useRef(null);

  const wakeLoop = useCallback(() => {
    wakeLoopRef.current?.();
  }, []);

  const spawnRipple = useCallback(
    (x, y, splash = false) => {
      const ripples = ripplesRef.current;
      if (ripples.length > 26) ripples.shift();
      ripples.push({
        x,
        y,
        startTime: performance.now(),
        durationMs: splash ? SPLASH_DURATION_MS : RIPPLE_DURATION_MS,
        startRadius: splash ? 8 : 4,
        maxRadius: splash ? 168 : 104,
        splash,
      });
      wakeLoop();
    },
    [wakeLoop],
  );

  /* Contracting ripple rings during the 2.2-2.5s badge vacuum */
  const spawnVacuumRings = useCallback(
    (cx, cy) => {
      const baseTime = performance.now();
      const rings = vacuumRingsRef.current;
      [0, 65, 130].forEach((delayMs, idx) => {
        rings.push({
          x: cx,
          y: cy,
          startTime: baseTime + delayMs,
          durationMs: VACUUM_RING_DURATION_MS,
          startRadius: 210 - idx * 24,
          endRadius: 20,
        });
      });
      wakeLoop();
    },
    [wakeLoop],
  );

  useEffect(() => {
    if (!visible) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let running = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (now) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ptr = pointerRef.current;
      const ripples = ripplesRef.current;
      const vacuumRings = vacuumRingsRef.current;

      ctx.clearRect(0, 0, w, h);

      if (!ptr.active && ripples.length === 0 && vacuumRings.length === 0) {
        running = false;
        rafId = 0;
        return;
      }

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const inkRgb = isDark ? '242, 242, 236' : '23, 24, 22';

      if (ptr.active) {
        const grad = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 120);
        grad.addColorStop(0, `rgba(${inkRgb}, ${isDark ? 0.095 : 0.09})`);
        grad.addColorStop(0.5, `rgba(${inkRgb}, ${isDark ? 0.03 : 0.025})`);
        grad.addColorStop(1, `rgba(${inkRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 120, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const r = ripples[i];
        const t = (now - r.startTime) / r.durationMs;
        if (t >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - t, 3);
        const radius = r.startRadius + (r.maxRadius - r.startRadius) * ease;
        const baseAlpha = isDark ? (r.splash ? 0.32 : 0.2) : (r.splash ? 0.54 : 0.46);
        const alpha = baseAlpha * Math.pow(1 - t, 1.45);
        const lineWidth = isDark ? (r.splash ? 1.45 : 1.0) : (r.splash ? 1.85 : 1.4);

        if (alpha <= 0.008) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `rgba(${inkRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        if (!isDark) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.65).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(r.x, r.y, Math.max(2, radius - lineWidth * 1.15), 0, Math.PI * 2);
          ctx.stroke();
        }

        if (radius > 16) {
          ctx.strokeStyle = `rgba(${inkRgb}, ${(alpha * 0.4).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, lineWidth * 0.55);
          ctx.beginPath();
          ctx.arc(r.x, r.y, radius * 0.68, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      /* Contracting vacuum rings */
      for (let i = vacuumRings.length - 1; i >= 0; i -= 1) {
        const vr = vacuumRings[i];
        const t = (now - vr.startTime) / vr.durationMs;
        if (t < 0) continue;
        if (t >= 1) {
          vacuumRings.splice(i, 1);
          continue;
        }
        const ease = t * t;
        const radius = vr.startRadius + (vr.endRadius - vr.startRadius) * ease;
        const baseAlpha = isDark ? 0.36 : 0.52;
        const alpha = baseAlpha * Math.sin(t * Math.PI);
        ctx.strokeStyle = `rgba(${inkRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = isDark ? 1.3 : 1.7;
        ctx.beginPath();
        ctx.arc(vr.x, vr.y, Math.max(2, radius), 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(render);
    };

    const ensureLoop = () => {
      if (running) return;
      running = true;
      rafId = window.requestAnimationFrame(render);
    };

    wakeLoopRef.current = ensureLoop;
    if (
      pointerRef.current.active ||
      ripplesRef.current.length > 0 ||
      vacuumRingsRef.current.length > 0
    ) {
      ensureLoop();
    }

    return () => {
      wakeLoopRef.current = null;
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pointerRef, visible]);

  return { canvasRef, ripplesRef, spawnRipple, spawnVacuumRings, wakeLoop };
}

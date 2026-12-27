import { useCallback, useEffect, useRef } from 'react';

export function usePreloaderCanvas({ visible, pointerRef }) {
  const canvasRef = useRef(null);
  const ripplesRef = useRef([]);

  const spawnRipple = useCallback((x, y, splash = false) => {
    const ripples = ripplesRef.current;
    if (ripples.length > 26) ripples.shift();
    ripples.push({
      x,
      y,
      radius: splash ? 8 : 4,
      maxRadius: splash ? 165 : 102,
      alpha: splash ? 0.32 : 0.2,
      lineWidth: splash ? 1.45 : 1.0,
      speed: splash ? 2.5 : 1.85,
      decay: splash ? 0.96 : 0.954,
    });
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ptr = pointerRef.current;
      const ripples = ripplesRef.current;

      if (!ptr.active && ripples.length === 0) {
        ctx.clearRect(0, 0, w, h);
        rafId = window.requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const inkRgb = isDark ? '242, 242, 236' : '23, 24, 22';

      if (ptr.active) {
        const grad = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 120);
        grad.addColorStop(0, `rgba(${inkRgb}, ${isDark ? 0.095 : 0.06})`);
        grad.addColorStop(0.5, `rgba(${inkRgb}, ${isDark ? 0.03 : 0.02})`);
        grad.addColorStop(1, `rgba(${inkRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ptr.x, ptr.y, 120, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const r = ripples[i];
        r.radius += r.speed;
        r.alpha *= r.decay;

        if (r.alpha <= 0.008 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `rgba(${inkRgb}, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();

        if (r.radius > 16) {
          ctx.strokeStyle = `rgba(${inkRgb}, ${(r.alpha * 0.4).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, r.lineWidth * 0.55);
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 0.68, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [visible, pointerRef]);

  return { canvasRef, ripplesRef, spawnRipple };
}

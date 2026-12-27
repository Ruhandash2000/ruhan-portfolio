import { useCallback, useEffect, useRef } from 'react';

const RIPPLE_DURATION_MS = 900;
const SPLASH_DURATION_MS = 1040;
const CONTRACT_DURATION_MS = 320;
const MAX_DPR = 1.25;

function createGlowSprite(isDark) {
  const size = 240;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const inkRgb = isDark ? '242, 242, 236' : '17, 18, 16';
  const grad = octx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${inkRgb}, ${isDark ? 0.095 : 0.13})`);
  grad.addColorStop(0.5, `rgba(${inkRgb}, ${isDark ? 0.03 : 0.045})`);
  grad.addColorStop(1, `rgba(${inkRgb}, 0)`);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

function initVortexPools(isCompact, maxR) {
  const ringCount = isCompact ? 5 : 8;
  const arcCount = isCompact ? 8 : 12;
  const streakCount = isCompact ? 24 : 40;

  const rings = Array.from({ length: ringCount }, (_, i) => ({
    phase: i / ringCount,
  }));

  const arcs = Array.from({ length: arcCount }, (_, i) => ({
    angle: (i / arcCount) * Math.PI * 2,
    phase: (i * 0.618) % 1,
    span: 0.42 + (i % 3) * 0.14,
  }));

  const streaks = Array.from({ length: streakCount }, (_, i) => ({
    angle: (i / streakCount) * Math.PI * 2 + (i % 2) * 0.08,
    phase: (i * 0.37) % 1,
    lenFactor: 0.09 + (i % 4) * 0.028,
    curve: (i % 2 === 0 ? 1 : -1) * 0.22,
  }));

  return { rings, arcs, streaks, maxR };
}

export function usePreloaderCanvas({ visible, pointerRef, suctionPowerRef, vortexCenterRef }) {
  const canvasRef = useRef(null);
  const ripplesRef = useRef([]);
  const arrivalsRef = useRef([]);
  const wakeLoopRef = useRef(null);

  const wakeLoop = useCallback(() => {
    wakeLoopRef.current?.();
  }, []);

  const spawnRipple = useCallback(
    (x, y, splash = false) => {
      const ripples = ripplesRef.current;
      if (ripples.length > 22) ripples.shift();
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

  /* Contracting arrival ripple ring when a sucked icon reaches the lifted badge */
  const spawnContractingRipple = useCallback(
    (cx, cy, startRadius = 110) => {
      const arrivals = arrivalsRef.current;
      if (arrivals.length > 10) arrivals.shift();
      arrivals.push({
        x: cx,
        y: cy,
        startTime: performance.now(),
        durationMs: CONTRACT_DURATION_MS,
        startRadius,
        endRadius: 18,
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
    let lastNow = performance.now();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let isCompact = width < 600;
    let pools = initVortexPools(isCompact, Math.min(width, height) * 0.44);
    let lastThemeDark = document.documentElement.getAttribute('data-theme') === 'dark';
    let glowSprite = createGlowSprite(lastThemeDark);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isCompact = width < 600;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pools = initVortexPools(isCompact, Math.min(width, height) * 0.44);
      if (!vortexCenterRef.current.initialized) {
        vortexCenterRef.current = { x: width / 2, y: height / 2 - 28, initialized: true };
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (now) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;

      const ptr = pointerRef.current;
      const ripples = ripplesRef.current;
      const arrivals = arrivalsRef.current;
      const power = suctionPowerRef.current || 0;

      ctx.clearRect(0, 0, width, height);

      if (!ptr.active && ripples.length === 0 && arrivals.length === 0 && power <= 0.005) {
        running = false;
        rafId = 0;
        return;
      }

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark !== lastThemeDark) {
        lastThemeDark = isDark;
        glowSprite = createGlowSprite(isDark);
      }
      const inkRgb = isDark ? '242, 242, 236' : '17, 18, 16';

      // Cached pointer glow (no per-frame createRadialGradient)
      if (ptr.active && glowSprite) {
        ctx.drawImage(glowSprite, ptr.x - 120, ptr.y - 120);
      }

      // Water-vortex driven by single suction power (0..1)
      if (power > 0.005) {
        const vc = vortexCenterRef.current;
        const cx = vc.x;
        const cy = vc.y;
        const maxR = pools.maxR * (0.85 + power * 0.35);
        const minR = 26;
        const ringSpeed = 0.55 + power * 1.45;
        const arcSpin = 0.9 + power * 2.8;
        const streakSpeed = 0.7 + power * 1.9;
        const dayBoost = isDark ? 0 : 0.35;

        // 1. Contracting rings
        for (let i = 0; i < pools.rings.length; i += 1) {
          const ring = pools.rings[i];
          ring.phase = (ring.phase + ringSpeed * dtSec) % 1;
          const p = ring.phase;
          const radius = maxR - (maxR - minR) * (p * p);
          const alphaBase = isDark ? 0.28 : 0.72;
          const alpha = alphaBase * power * Math.sin(p * Math.PI);
          if (alpha <= 0.01) continue;

          ctx.strokeStyle = `rgba(${inkRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isDark ? 1.1 + power * 0.65 : 1.85 + power * 0.85;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();

          if (!isDark) {
            ctx.strokeStyle = `rgba(60, 64, 58, ${(alpha * 0.45).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(4, radius - 2.6), 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // 2. Spiral flow arcs converging on lifted badge
        for (let i = 0; i < pools.arcs.length; i += 1) {
          const arc = pools.arcs[i];
          arc.phase = (arc.phase + ringSpeed * 0.85 * dtSec) % 1;
          arc.angle += arcSpin * dtSec;
          const p = arc.phase;
          const radius = maxR * 0.92 * (1 - p * p) + minR * p;
          const alphaBase = isDark ? 0.32 : 0.76;
          const alpha = alphaBase * power * Math.sin(p * Math.PI);
          if (alpha <= 0.01) continue;

          ctx.strokeStyle = `rgba(${inkRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = isDark ? 1.25 + power * 0.5 : 2.0 + power * 0.75;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, arc.angle, arc.angle + arc.span + power * 0.28);
          ctx.stroke();
        }

        // 3. Surface pull streaks racing inward
        const streakAlphaBase = isDark
          ? 0.28 * power
          : Math.min(0.72, 0.24 + power * 0.56);
        ctx.strokeStyle = `rgba(${inkRgb}, ${streakAlphaBase.toFixed(3)})`;
        ctx.lineWidth = isDark ? 1.0 + dayBoost * 0.5 : 1.75;
        ctx.beginPath();
        for (let i = 0; i < pools.streaks.length; i += 1) {
          const s = pools.streaks[i];
          s.phase = (s.phase + streakSpeed * dtSec) % 1;
          const p = s.phase;
          const rOuter = maxR * (1 - p * p) + minR * p;
          const rInner = Math.max(minR, rOuter - maxR * s.lenFactor * (0.6 + power * 0.85));
          const a1 = s.angle + power * 0.35 * p;
          const a2 = a1 + s.curve * (0.4 + power * 0.6);
          ctx.moveTo(cx + Math.cos(a1) * rOuter, cy + Math.sin(a1) * rOuter);
          ctx.lineTo(cx + Math.cos(a2) * rInner, cy + Math.sin(a2) * rInner);
        }
        ctx.stroke();
      }

      // Standard expanding water ripples (elapsed-time driven)
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const r = ripples[i];
        const t = (now - r.startTime) / r.durationMs;
        if (t >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - t, 3);
        const radius = r.startRadius + (r.maxRadius - r.startRadius) * ease;
        const baseAlpha = isDark ? (r.splash ? 0.32 : 0.2) : (r.splash ? 0.68 : 0.58);
        const alpha = baseAlpha * Math.pow(1 - t, 1.45);
        const lineWidth = isDark ? (r.splash ? 1.45 : 1.0) : (r.splash ? 2.1 : 1.65);

        if (alpha <= 0.008) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `rgba(${inkRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(0.5, radius), 0, Math.PI * 2);
        ctx.stroke();

        if (!isDark) {
          ctx.strokeStyle = `rgba(60, 64, 58, ${(alpha * 0.42).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(r.x, r.y, Math.max(2, radius - lineWidth * 1.25), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Contracting icon-arrival ripple rings
      for (let i = arrivals.length - 1; i >= 0; i -= 1) {
        const a = arrivals[i];
        const t = (now - a.startTime) / a.durationMs;
        if (t >= 1) {
          arrivals.splice(i, 1);
          continue;
        }
        const radius = a.startRadius + (a.endRadius - a.startRadius) * (t * t);
        const alpha = (isDark ? 0.34 : 0.68) * Math.sin(t * Math.PI);
        ctx.strokeStyle = `rgba(${inkRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = isDark ? 1.2 : 1.9;
        ctx.beginPath();
        ctx.arc(a.x, a.y, Math.max(4, radius), 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(render);
    };

    const ensureLoop = () => {
      if (running) return;
      running = true;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(render);
    };

    wakeLoopRef.current = ensureLoop;
    if (
      pointerRef.current.active ||
      ripplesRef.current.length > 0 ||
      arrivalsRef.current.length > 0 ||
      (suctionPowerRef.current || 0) > 0.005
    ) {
      ensureLoop();
    }

    return () => {
      wakeLoopRef.current = null;
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pointerRef, suctionPowerRef, visible, vortexCenterRef]);

  return { canvasRef, ripplesRef, spawnRipple, spawnContractingRipple, wakeLoop };
}

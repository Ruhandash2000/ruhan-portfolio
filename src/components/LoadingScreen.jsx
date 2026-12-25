/* Opening preloader: interactive water-ripple canvas, brand-glowing single-catch icon with 2s max tear-free + torn corner shard */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TOOL_BRANDS } from '../data/portfolio.js';
import { TOOL_ICONS } from '../data/toolIcons.jsx';
import { audioManager } from '../utils/audioManager.js';
import { createPreloaderAudio } from '../utils/preloaderAudio.js';
import { BrandMark } from './Icons.jsx';

const EASE_OUT = [0.22, 1, 0.36, 1];
const CONVERGE_EASE = [0.22, 1, 0.36, 1];

/* Timing constants (in ms/s). Keep MAX_ICON_DELAY_S + ICON_DURATION_S === LOAD_DURATION_MS / 1000 for 1:1 sync. */
const LOAD_DURATION_MS = 2520;
const ICON_DURATION_S = 0.9;
const MAX_ICON_DELAY_S = 1.62;
const IDLE_SETTLE_MS = 40;
const BLAST_SETTLE_MS = 240;
const EXIT_DURATION_S = 0.22;
const MAX_HOLD_MS = 1080;
const BREAK_AWAY_PX = 68;

const BLAST_RAYS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 360) / 12;
  const rad = (angle * Math.PI) / 180;
  return {
    id: i,
    tx: Math.round(Math.cos(rad) * 190),
    ty: Math.round(Math.sin(rad) * 190),
    angle,
  };
});

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

/* Distribute icons across dual alternating spiral orbits */
const ICON_COUNT = TOOL_ICONS.length;
const ORBITAL_ICONS = TOOL_ICONS.map((icon, index) => {
  const angle = -90 + (index * 360) / ICON_COUNT;
  const radius = index % 2 === 0 ? 222 : 172;
  const delay = Number(((index / (ICON_COUNT - 1)) * MAX_ICON_DELAY_S).toFixed(3));
  return { ...icon, angle, radius, delay };
});

export function LoadingScreen({ onComplete }) {
  const [visible, setVisible] = useState(true);
  const [caughtIcon, setCaughtIcon] = useState(null); // { name, anchorX, anchorY, brandBg }
  const [pullOffset, setPullOffset] = useState({ x: 0, y: 0 });
  const [rippedIcons, setRippedIcons] = useState(() => new Map()); // name -> brandBg
  const [tornShards, setTornShards] = useState([]); // [{ id, x, y, brandBg }]
  const [isBadgeHeld, setIsBadgeHeld] = useState(false);
  const [isHoldingAtEdge, setIsHoldingAtEdge] = useState(false);
  const [isNearBlast, setIsNearBlast] = useState(false);
  const [isBlasting, setIsBlasting] = useState(false);
  const [heldBrand, setHeldBrand] = useState(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 600 : false,
  );

  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const barFillRef = useRef(null);
  const percentRef = useRef(null);
  const audioRef = useRef(null);
  const ripplesRef = useRef([]);
  const pointerRef = useRef({ x: -999, y: -999, lastX: -999, lastY: -999, active: false });
  const isPointerDownRef = useRef(false);
  const isHeldRef = useRef(false);
  const elapsedMsRef = useRef(0);
  const isBlastingRef = useRef(false);
  const caughtIconRef = useRef(null);
  const caughtToolRef = useRef(null);
  const caughtInnerRef = useRef(null);
  const caughtDirRef = useRef({ dirX: 0, dirY: 0, startTime: 0 });
  const pullOffsetRef = useRef({ x: 0, y: 0 });
  const shardIdRef = useRef(0);

  const isBadgeHeldRef = useRef(false);

  useEffect(() => {
    caughtIconRef.current = caughtIcon;
    isBadgeHeldRef.current = isBadgeHeld;
    isHeldRef.current = Boolean(caughtIcon || isBadgeHeld);
  }, [caughtIcon, isBadgeHeld]);

  /* Tool-icon catch/tension/blast audio lifecycle (only initializes when an icon is actually caught) */
  useEffect(() => {
    const audio = createPreloaderAudio();
    audioRef.current = audio;

    return () => {
      audioManager.setDuck(false, 1, 320);
      audio.destroy();
      audioRef.current = null;
    };
  }, []);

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
  }, [caughtIcon]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)');
    const onResize = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onResize);
    return () => mq.removeEventListener('change', onResize);
  }, []);

  /* Interactive water-ripple canvas following cursor or finger */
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
  }, [visible]);

  /* Progress loop: 4000ms total; hangs & trembles at 99% (99.99% if held), then blasts to 100% */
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

        /* Hold past 2.52s: max 1080ms ONLY while an icon or badge is actively held */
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
  }, []);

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

  const getStageCoords = useCallback((clientX, clientY) => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const rect = stage.getBoundingClientRect();
    return {
      x: clientX - (rect.left + rect.width / 2),
      y: clientY - (rect.top + rect.height / 2),
    };
  }, []);

  const tearCaughtIcon = useCallback(
    (forceReleasePointer = false) => {
      const current = caughtIconRef.current;
      if (!current) return;

      const tearX = current.anchorX + pullOffsetRef.current.x;
      const tearY = current.anchorY + pullOffsetRef.current.y;
      const ptr = pointerRef.current;
      const tipPos = ptr.active ? getStageCoords(ptr.x, ptr.y) : { x: tearX, y: tearY };

      /* Physical tear angle: intact edge faces cursor/finger, jagged tear faces ripping icon */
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
    [getStageCoords, spawnRipple],
  );

  const tearCaughtIconRef = useRef(tearCaughtIcon);
  useEffect(() => {
    tearCaughtIconRef.current = tearCaughtIcon;
  }, [tearCaughtIcon]);

  const isElementCatchable = useCallback((el) => {
    if (!el || isBlastingRef.current) return false;
    return parseFloat(window.getComputedStyle(el).opacity) > 0.25;
  }, []);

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
    [spawnRipple],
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
    [catchIcon, getStageCoords, isElementCatchable, spawnRipple],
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

      /* Keep any fading torn corner sliver attached to the cursor/finger tip */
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
    [catchIcon, getStageCoords, isBadgeHeld, isElementCatchable, spawnRipple, tearCaughtIcon, tornShards.length],
  );

  const handleStagePointerUp = useCallback(() => {
    isPointerDownRef.current = false;
    tearCaughtIcon(true);
    setIsBadgeHeld(false);
    isHeldRef.current = false;
  }, [tearCaughtIcon]);

  const handleStagePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
    isPointerDownRef.current = false;
    tearCaughtIcon(true);
    setIsBadgeHeld(false);
    isHeldRef.current = false;
  }, [tearCaughtIcon]);

  const radiusScale = isMobile ? 0.66 : 1;

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          className={`preloader${isHoldingAtEdge ? ' preloader--holding' : ''}${
            isNearBlast ? ' preloader--near-blast' : ''
          }`}
          style={heldBrand ? { '--held-brand': heldBrand } : undefined}
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: EXIT_DURATION_S, ease: EASE_OUT }}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={handleStagePointerLeave}
        >
          <canvas ref={canvasRef} className="preloader__water-canvas" aria-hidden="true" />

          <div ref={stageRef} className="preloader__stage">
            <div className="preloader__ring preloader__ring--outer" aria-hidden="true" />
            <div className="preloader__ring preloader__ring--inner" aria-hidden="true" />
            <div className="preloader__icons" aria-hidden="true">
              {ORBITAL_ICONS.map((icon) => {
                const rad = (icon.angle * Math.PI) / 180;
                const swirlRad = ((icon.angle + 18) * Math.PI) / 180;
                const startX = Math.round(Math.cos(rad) * icon.radius * radiusScale);
                const startY = Math.round(Math.sin(rad) * icon.radius * radiusScale);
                const midX = Math.round(Math.cos(swirlRad) * icon.radius * 0.72 * radiusScale);
                const midY = Math.round(Math.sin(swirlRad) * icon.radius * 0.72 * radiusScale);

                const isCaught = caughtIcon?.name === icon.name;
                const rippedBrand = rippedIcons.get(icon.name);
                const wasRipped = Boolean(rippedBrand);
                const isLockedOut = Boolean(caughtIcon) && !isCaught;

                const brandColor =
                  TOOL_BRANDS[icon.name]?.bg ||
                  (icon.name === 'TanStack' ? TOOL_BRANDS['TanStack Start/Router']?.bg : null) ||
                  '#f2f2ec';
                const isDarkBrand = icon.name === 'GitHub' || icon.name === 'Radix UI';

                let animateTarget;
                let transitionConfig;

                if (isCaught) {
                  animateTarget = {
                    x: caughtIcon.anchorX + pullOffset.x,
                    y: caughtIcon.anchorY + pullOffset.y,
                    opacity: 1,
                    scale: 1.26,
                    rotate: 0,
                  };
                  transitionConfig = {
                    type: 'spring',
                    stiffness: 420,
                    damping: 26,
                    mass: 0.7,
                  };
                } else if (wasRipped) {
                  animateTarget = {
                    x: 0,
                    y: 0,
                    opacity: [1, 0.9, 0],
                    scale: [1.18, 0.72, 0.36],
                    rotate: 8,
                  };
                  transitionConfig = {
                    duration: 0.32,
                    ease: EASE_OUT,
                    times: [0, 0.45, 1],
                  };
                } else {
                  animateTarget = {
                    x: [startX, midX, 0],
                    y: [startY, midY, 0],
                    opacity: [0, 1, 0.96, 0],
                    scale: [0.76, 1, 0.86, 0.44],
                    rotate: [-6, 0, 4],
                  };
                  transitionConfig = {
                    duration: ICON_DURATION_S,
                    delay: icon.delay,
                    ease: CONVERGE_EASE,
                    times: [0, 0.18, 0.88, 1],
                  };
                }

                return (
                  <motion.div
                    key={icon.name}
                    ref={isCaught ? caughtToolRef : undefined}
                    data-tool-name={icon.name}
                    data-dark-brand={isDarkBrand ? 'true' : undefined}
                    data-delay={icon.delay}
                    data-anchor-x={midX}
                    data-anchor-y={midY}
                    style={{ '--tool-brand': brandColor }}
                    className={`preloader__tool${isCaught ? ' preloader__tool--active' : ''}${
                      wasRipped ? ' preloader__tool--ripped' : ''
                    }${isLockedOut ? ' preloader__tool--locked' : ''}`}
                    initial={{ x: startX, y: startY, opacity: 0, scale: 0.7, rotate: -8 }}
                    animate={animateTarget}
                    transition={transitionConfig}
                    onPointerEnter={(e) => {
                      if (
                        e.pointerType !== 'touch' &&
                        !caughtIconRef.current &&
                        isElementCatchable(e.currentTarget)
                      ) {
                        const pos = getStageCoords(e.clientX, e.clientY);
                        catchIcon(icon.name, pos.x, pos.y, e.clientX, e.clientY);
                      }
                    }}
                  >
                    <span
                      ref={isCaught ? caughtInnerRef : undefined}
                      className="preloader__tool-inner"
                    >
                      {icon.svg}
                    </span>
                    {isCaught && (
                      <>
                        <span className="preloader__leak-ring preloader__leak-ring--1" aria-hidden="true" />
                        <span className="preloader__leak-ring preloader__leak-ring--2" aria-hidden="true" />
                        <span className="preloader__leak-ring preloader__leak-ring--3" aria-hidden="true" />
                      </>
                    )}
                  </motion.div>
                );
              })}

              {/* Tiny directional corner sliver attached to cursor/finger tip after rip (no pop/spin) */}
              {tornShards.map((shard) => (
                <motion.div
                  key={shard.id}
                  className="preloader__torn-shard"
                  style={{ '--tool-brand': shard.brandBg }}
                  initial={{ x: shard.x, y: shard.y, scale: 1, opacity: 0.92, rotate: shard.rotate }}
                  animate={{
                    x: shard.x,
                    y: shard.y,
                    scale: 1,
                    opacity: [0.92, 0.72, 0],
                    rotate: shard.rotate,
                  }}
                  transition={{ duration: 0.36, ease: EASE_OUT }}
                >
                  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path
                      d="M11 2 H6 C3.8 2 2 3.8 2 6 V11 L5.5 8.5 L8 9 L9.5 5.5 Z"
                      fill="currentColor"
                      fillOpacity="0.34"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.div>
              ))}
            </div>

            <div className="preloader__water-pulse" aria-hidden="true" />
            {isBlasting && (
              <div className="preloader__blast" aria-hidden="true">
                <div className="preloader__blast-ring" />
                {BLAST_RAYS.map((ray) => (
                  <motion.span
                    key={ray.id}
                    className="preloader__blast-spark"
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.95, rotate: ray.angle }}
                    animate={{ x: ray.tx, y: ray.ty, scale: 1.1, opacity: 0, rotate: ray.angle }}
                    transition={{ duration: 0.4, ease: EASE_OUT }}
                  />
                ))}
              </div>
            )}
            <motion.div
              className={`preloader__badge${isBadgeHeld ? ' preloader__badge--held' : ''}${
                isBlasting ? ' preloader__badge--blast' : ''
              }`}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: isBlasting ? 1.14 : isBadgeHeld ? 1.05 : 1, opacity: 1 }}
              transition={{ duration: isBlasting ? 0.28 : 0.35, ease: EASE_OUT }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch' && !caughtIconRef.current) {
                  setIsBadgeHeld(true);
                  isHeldRef.current = true;
                  spawnRipple(e.clientX, e.clientY, true);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  setIsBadgeHeld(false);
                }
              }}
            >
              <BrandMark className="brand-mark--preloader" />
            </motion.div>
          </div>

          <div className="preloader__footer">
            <div className={`preloader__bar${isNearBlast ? ' preloader__bar--tremble' : ''}`} aria-hidden="true">
              <div ref={barFillRef} className="preloader__bar-fill" style={{ transform: 'scaleX(0.01)' }} />
            </div>
            <div className="preloader__meta">
              <span>{isHoldingAtEdge ? 'RELEASE TO ENTER' : 'LOADING'}</span>
              <span
                ref={percentRef}
                className={`preloader__percent${isNearBlast ? ' preloader__percent--tremble' : ''}${
                  isBlasting ? ' preloader__percent--blast' : ''
                }`}
              >
                01%
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

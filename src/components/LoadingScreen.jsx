/* Opening preloader: interactive water-ripple canvas, brand-glowing single-catch icon with torn corner shard */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { TOOL_BRANDS } from '../data/portfolio.js';
import { audioManager } from '../utils/audioManager.js';
import { createPreloaderAudio } from '../utils/preloaderAudio.js';
import { BrandMark } from './Icons.jsx';
import {
  BLAST_RAYS,
  CONVERGE_EASE,
  EASE_OUT,
  EXIT_DURATION_S,
  ICON_DURATION_S,
  ORBITAL_ICONS,
} from './preloader/preloaderConstants.js';
import { usePreloaderCanvas } from './preloader/usePreloaderCanvas.js';
import { usePreloaderIconInteraction } from './preloader/usePreloaderIconInteraction.js';
import { usePreloaderProgress } from './preloader/usePreloaderProgress.js';

export function LoadingScreen({ onComplete }) {
  const [visible, setVisible] = useState(true);
  const [isBadgeHeld, setIsBadgeHeld] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 600 : false,
  );

  const stageRef = useRef(null);
  const audioRef = useRef(null);
  const pointerRef = useRef({ x: -999, y: -999, lastX: -999, lastY: -999, active: false });
  const isPointerDownRef = useRef(false);
  const isHeldRef = useRef(false);
  const isBlastingRef = useRef(false);
  const caughtIconRef = useRef(null);
  const isBadgeHeldRef = useRef(false);

  useEffect(() => {
    const audio = createPreloaderAudio();
    audioRef.current = audio;

    return () => {
      audioManager.setDuck(false, 1, 320);
      audio.destroy();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)');
    const onResize = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onResize);
    return () => mq.removeEventListener('change', onResize);
  }, []);

  const { canvasRef, ripplesRef, spawnRipple } = usePreloaderCanvas({ visible, pointerRef });

  const {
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
  } = usePreloaderIconInteraction({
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
  });

  const { barFillRef, percentRef, isHoldingAtEdge, isNearBlast, isBlasting } = usePreloaderProgress({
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
  });

  const handleSkip = () => {
    isBlastingRef.current = true;
    setVisible(false);
  };

  const radiusScale = isMobile ? 0.66 : 1;

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <m.div
          className={`preloader${isHoldingAtEdge ? ' preloader--holding' : ''}${
            isNearBlast ? ' preloader--near-blast' : ''
          }`}
          style={heldBrand ? { '--held-brand': heldBrand } : undefined}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: EXIT_DURATION_S, ease: EASE_OUT }}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={handleStagePointerLeave}
        >
          <button
            type="button"
            className="preloader__skip"
            onClick={handleSkip}
            onPointerDown={(e) => e.stopPropagation()}
          >
            Skip intro
          </button>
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
                  <m.div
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
                  </m.div>
                );
              })}

              {tornShards.map((shard) => (
                <m.div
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
                </m.div>
              ))}
            </div>

            <div className="preloader__water-pulse" aria-hidden="true" />
            {isBlasting && (
              <div className="preloader__blast" aria-hidden="true">
                <div className="preloader__blast-ring" />
                {BLAST_RAYS.map((ray) => (
                  <m.span
                    key={ray.id}
                    className="preloader__blast-spark"
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.95, rotate: ray.angle }}
                    animate={{ x: ray.tx, y: ray.ty, scale: 1.1, opacity: 0, rotate: ray.angle }}
                    transition={{ duration: 0.4, ease: EASE_OUT }}
                  />
                ))}
              </div>
            )}
            <m.div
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
            </m.div>
          </div>

          <div className="preloader__footer">
            <div className={`preloader__bar${isNearBlast ? ' preloader__bar--tremble' : ''}`} aria-hidden="true">
              <div ref={barFillRef} className="preloader__bar-fill" style={{ transform: 'scaleX(0.01)' }} />
            </div>
            <div className="preloader__meta">
              <span role="status" aria-live="polite">
                {isHoldingAtEdge ? 'RELEASE TO ENTER' : 'LOADING'}
              </span>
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
        </m.div>
      )}
    </AnimatePresence>
  );
}

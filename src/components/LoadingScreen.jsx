/* Opening preloader: interactive water-vortex canvas, badge lift, 2.7s idle, 4.3s auto-snap */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { createPreloaderAudio } from '../utils/preloaderAudio.js';
import { BrandMark } from './Icons.jsx';
import {
  BLAST_RAYS,
  EASE_OUT,
  EXIT_DURATION_S,
  ORBITAL_ICONS,
  getThemeBrandColor,
} from './preloader/preloaderConstants.js';
import { usePreloaderCanvas } from './preloader/usePreloaderCanvas.js';
import { usePreloaderIconInteraction } from './preloader/usePreloaderIconInteraction.js';
import { usePreloaderProgress } from './preloader/usePreloaderProgress.js';

export function LoadingScreen({
  icons,
  onComplete,
  onSpawnShard,
  onPointerStillDownAtExit,
}) {
  const [visible, setVisible] = useState(true);
  const [isDarkTheme, setIsDarkTheme] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme') === 'dark'
      : false,
  );

  const orbitalIcons = useMemo(() => icons || ORBITAL_ICONS, [icons]);

  const loaderRef = useRef(null);
  const stageRef = useRef(null);
  const badgeRef = useRef(null);
  const badgeLiftRef = useRef(null);
  const audioRef = useRef(null);
  const toolRefsMap = useRef(new Map());
  const iconAnimsRef = useRef(new Map());
  const onAutoSnapRef = useRef(null);
  const onEarlyReleaseIconRef = useRef(null);
  const onTickHoldRef = useRef(null);
  const pointerRef = useRef({ x: -999, y: -999, active: false });
  const suctionPowerRef = useRef(0);
  const vortexCenterRef = useRef({ x: 0, y: 0, initialized: false });
  const dragProgressRef = useRef(0);

  useEffect(() => {
    const audio = createPreloaderAudio();
    audioRef.current = audio;

    const observer = new MutationObserver(() => {
      setIsDarkTheme(document.documentElement.getAttribute('data-theme') === 'dark');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      observer.disconnect();
      audio.destroy();
      audioRef.current = null;
    };
  }, []);

  const { canvasRef, ripplesRef, spawnRipple, spawnContractingRipple, wakeLoop } =
    usePreloaderCanvas({
      visible,
      pointerRef,
      suctionPowerRef,
      vortexCenterRef,
    });

  const {
    phase,
    isBlasting,
    barFillRef,
    barBrandFillRef,
    barGlowRef,
    percentRef,
    statusTextRef,
    startHold,
    endHold,
    skipIntro,
    phaseRef,
  } = usePreloaderProgress({
    orbitalIcons,
    stageRef,
    badgeRef,
    badgeLiftRef,
    toolRefsMap,
    iconAnimsRef,
    ripplesRef,
    suctionPowerRef,
    vortexCenterRef,
    dragProgressRef,
    audioRef,
    spawnContractingRipple,
    wakeLoop,
    onAutoSnapRef,
    onEarlyReleaseIconRef,
    onTickHoldRef,
    setVisible,
  });

  const {
    caughtName,
    heldBrand,
    autoSnap,
    spiralReleasedIcon,
    applyHeldPosition,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handleTouchEndUnlock,
  } = usePreloaderIconInteraction({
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
    onStartHold: startHold,
    onEndHold: endHold,
    onSpawnShard,
    onPointerStillDownAtExit,
    spawnRipple,
  });

  onAutoSnapRef.current = autoSnap;
  onEarlyReleaseIconRef.current = spiralReleasedIcon;
  onTickHoldRef.current = applyHeldPosition;

  const setToolRef = useCallback(
    (name) => (el) => {
      if (el) {
        toolRefsMap.current.set(name, el);
      } else {
        toolRefsMap.current.delete(name);
      }
    },
    [],
  );

  const handleExitComplete = useCallback(() => {
    performance.mark('preloader:reveal');
    onComplete?.();
  }, [onComplete]);

  const isHolding = phase === 'holding';

  return (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {visible && (
        <m.div
          ref={loaderRef}
          className={`preloader${isHolding ? ' preloader--holding' : ''}${
            isHolding ? ' preloader--near-blast' : ''
          }`}
          style={heldBrand ? { '--held-brand': heldBrand } : undefined}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: EXIT_DURATION_S, ease: EASE_OUT }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onLostPointerCapture={handlePointerCancel}
          onTouchEnd={handleTouchEndUnlock}
        >
          <button
            type="button"
            className="preloader__skip"
            onClick={skipIntro}
            onPointerDown={(e) => e.stopPropagation()}
          >
            Skip intro
          </button>
          <canvas ref={canvasRef} className="preloader__water-canvas" aria-hidden="true" />

          <div ref={stageRef} className="preloader__stage">
            <div className="preloader__ring preloader__ring--outer" aria-hidden="true" />
            <div className="preloader__ring preloader__ring--inner" aria-hidden="true" />
            <div className="preloader__icons" aria-hidden="true">
              {orbitalIcons.map((icon) => {
                const isCaught = caughtName === icon.name;
                const isLockedOut = Boolean(caughtName) && !isCaught;
                const brandColor = getThemeBrandColor(icon.name, isDarkTheme);

                return (
                  <div
                    key={icon.name}
                    ref={setToolRef(icon.name)}
                    data-tool-name={icon.name}
                    style={{ '--tool-brand': brandColor }}
                    className={`preloader__tool${isCaught ? ' preloader__tool--active' : ''}${
                      isLockedOut ? ' preloader__tool--locked' : ''
                    }`}
                  >
                    <span className="preloader__tool-glow" aria-hidden="true" />
                    <span className="preloader__tool-blink" aria-hidden="true" />
                    <span className="preloader__tool-inner">{icon.svg}</span>
                  </div>
                );
              })}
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
            <div ref={badgeLiftRef} className="preloader__badge-lift">
              <div
                ref={badgeRef}
                className={`preloader__badge${isBlasting ? ' preloader__badge--blast' : ''}`}
              >
                <BrandMark className="brand-mark--preloader" />
              </div>
            </div>
          </div>

          <div className="preloader__footer">
            <div className="preloader__bar" aria-hidden="true">
              <div ref={barFillRef} className="preloader__bar-fill" />
              <div ref={barBrandFillRef} className="preloader__bar-fill preloader__bar-fill--brand" />
              <div ref={barGlowRef} className="preloader__bar-glow" />
            </div>
            <div className="preloader__meta">
              <span ref={statusTextRef} role="status" aria-live="polite">
                LOADING
              </span>
              <span
                ref={percentRef}
                className={`preloader__percent${isBlasting ? ' preloader__percent--blast' : ''}`}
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

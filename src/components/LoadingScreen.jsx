/* Opening preloader: stable rounded monogram badge + 26 converging tool icons + 01%-100% bar */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TOOL_ICONS } from '../data/toolIcons.jsx';
import { BrandMark } from './Icons.jsx';

const EASE_OUT = [0.22, 1, 0.36, 1];
const CONVERGE_EASE = [0.4, 0, 0.2, 1];

/* Timing constants (in ms/s). Keep MAX_ICON_DELAY_S + ICON_DURATION_S === LOAD_DURATION_MS / 1000 for 1:1 sync. */
const LOAD_DURATION_MS = 2100;
const ICON_DURATION_S = 0.7;
const MAX_ICON_DELAY_S = 1.4;
const SETTLE_MS = 100;
const EXIT_DURATION_S = 0.35;

/* Distribute icons across dual alternating spiral orbits */
const ICON_COUNT = TOOL_ICONS.length;
const ORBITAL_ICONS = TOOL_ICONS.map((icon, index) => {
  const angle = -90 + (index * 360) / ICON_COUNT;
  const radius = index % 2 === 0 ? 222 : 172;
  const delay = Number(((index / (ICON_COUNT - 1)) * MAX_ICON_DELAY_S).toFixed(3));
  return { ...icon, angle, radius, delay };
});

export function LoadingScreen({ onComplete }) {
  const [progress, setProgress] = useState(1);
  const [barScale, setBarScale] = useState(0.01);
  const [visible, setVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 600 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)');
    const onResize = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onResize);
    return () => mq.removeEventListener('change', onResize);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reducedMotion ? 500 : LOAD_DURATION_MS;
    const startTime = performance.now();
    let frameId = 0;
    let exitTimer = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const exactScale = 0.01 + t * 0.99;
      const next = Math.max(1, Math.min(100, Math.round(exactScale * 100)));
      setBarScale(exactScale);
      setProgress(next);

      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setBarScale(1);
        setProgress(100);
        exitTimer = window.setTimeout(() => {
          setVisible(false);
        }, SETTLE_MS);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(exitTimer);
    };
  }, []);

  const radiusScale = isMobile ? 0.66 : 1;

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          className="preloader"
          role="status"
          aria-live="polite"
          aria-label={`Loading portfolio, ${progress} percent`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: EXIT_DURATION_S, ease: EASE_OUT }}
        >
          <div className="preloader__stage">
            <div className="preloader__ring preloader__ring--outer" aria-hidden="true" />
            <div className="preloader__ring preloader__ring--inner" aria-hidden="true" />
            <div className="preloader__icons" aria-hidden="true">
              {ORBITAL_ICONS.map((icon) => {
                const rad = (icon.angle * Math.PI) / 180;
                const swirlRad = ((icon.angle + 18) * Math.PI) / 180;
                const startX = Math.round(Math.cos(rad) * icon.radius * radiusScale);
                const startY = Math.round(Math.sin(rad) * icon.radius * radiusScale);
                const midX = Math.round(Math.cos(swirlRad) * icon.radius * 0.56 * radiusScale);
                const midY = Math.round(Math.sin(swirlRad) * icon.radius * 0.56 * radiusScale);
                return (
                  <motion.div
                    key={icon.name}
                    className="preloader__tool"
                    initial={{ x: startX, y: startY, opacity: 0, scale: 0.7, rotate: -8 }}
                    animate={{
                      x: [startX, midX, 0],
                      y: [startY, midY, 0],
                      opacity: [0, 1, 1, 0],
                      scale: [0.7, 1, 0.78, 0.45],
                      rotate: [-8, 0, 6],
                    }}
                    transition={{
                      duration: ICON_DURATION_S,
                      delay: icon.delay,
                      ease: CONVERGE_EASE,
                      times: [0, 0.28, 0.82, 1],
                    }}
                  >
                    {icon.svg}
                  </motion.div>
                );
              })}
            </div>

            <motion.div
              className="preloader__badge"
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              <BrandMark className="brand-mark--preloader" />
            </motion.div>
          </div>

          <div className="preloader__footer">
            <div className="preloader__bar" aria-hidden="true">
              <div className="preloader__bar-fill" style={{ transform: `scaleX(${barScale})` }} />
            </div>
            <div className="preloader__meta">
              <span>LOADING</span>
              <span className="preloader__percent">{String(progress).padStart(2, '0')}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

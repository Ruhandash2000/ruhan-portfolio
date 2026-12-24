import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandMark } from './Icons.jsx';

const EASE_OUT = [0.22, 1, 0.36, 1];
const CONVERGE_EASE = [0.4, 0, 0.2, 1];
const LOAD_DURATION_MS = 3800;

const TOOL_ICONS = [
  {
    name: 'React',
    angle: -90,
    radius: 195,
    delay: 0.05,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    angle: -60,
    radius: 210,
    delay: 0.32,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M7.5 11.5h5M10 11.5v6M14.5 16.5c.6.7 1.4 1 2.2 1 1.1 0 1.8-.6 1.8-1.4 0-.9-.7-1.2-1.8-1.5-1-.3-1.8-.7-1.8-1.6 0-.9.8-1.5 1.9-1.5.8 0 1.5.3 2 .8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'JavaScript',
    angle: -30,
    radius: 190,
    delay: 0.6,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M10.5 11.5v4.3c0 1.1-.6 1.7-1.6 1.7-.7 0-1.3-.3-1.6-.8M14 16.5c.6.7 1.4 1 2.2 1 1.1 0 1.8-.6 1.8-1.4 0-.9-.7-1.2-1.8-1.5-1-.3-1.8-.7-1.8-1.6 0-.9.8-1.5 1.9-1.5.8 0 1.5.3 2 .8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'Python',
    angle: 0,
    radius: 215,
    delay: 0.88,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4c-3.2 0-3 1.4-3 1.4V7h6v1H7.5S5 7.7 5 11.5 7.2 15 7.2 15H9v-2.2s-.1-2.3 2.3-2.3h3.9s2.2 0 2.2-2.1V5.8S17.7 4 12 4Z" />
        <path d="M12 20c3.2 0 3-1.4 3-1.4V17H9v-1h7.5s2.5.3 2.5-3.5S16.8 9 16.8 9H15v2.2s.1 2.3-2.3 2.3H8.8s-2.2 0-2.2 2.1v2.6S6.3 20 12 20Z" />
        <circle cx="10.2" cy="5.8" r="0.6" fill="currentColor" />
        <circle cx="13.8" cy="18.2" r="0.6" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'Java',
    angle: 30,
    radius: 195,
    delay: 1.15,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 10h10v4a5 5 0 0 1-10 0v-4Z" />
        <path d="M16 11h1.8a2 2 0 0 1 0 4H16" />
        <path d="M5 19h12" />
        <path d="M9.5 4.5c0 1.4-1.2 1.8-1.2 3M13 4c0 1.4-1.2 1.8-1.2 3" />
      </svg>
    ),
  },
  {
    name: 'SQL',
    angle: 60,
    radius: 205,
    delay: 1.42,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <ellipse cx="12" cy="6" rx="7" ry="2.8" />
        <path d="M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6" />
        <path d="M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8" />
      </svg>
    ),
  },
  {
    name: 'Supabase',
    angle: 90,
    radius: 195,
    delay: 1.68,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M13.2 3.5 5.8 13.3h6.4l-1.4 7.2 7.4-9.8h-6.4l1.4-7.2Z" />
      </svg>
    ),
  },
  {
    name: 'Docker',
    angle: 120,
    radius: 210,
    delay: 1.94,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <rect x="6" y="10" width="3" height="2.6" />
        <rect x="9.8" y="10" width="3" height="2.6" />
        <rect x="13.6" y="10" width="3" height="2.6" />
        <rect x="9.8" y="6.8" width="3" height="2.6" />
        <path d="M3.5 13.5h15.2c1.2 0 2.1-.6 2.5-1.5.5 2.4-.8 6.5-6.2 6.5H8.5c-3.2 0-5-2.2-5-5Z" />
      </svg>
    ),
  },
  {
    name: 'Git',
    angle: 150,
    radius: 192,
    delay: 2.2,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="7" cy="6" r="2.2" />
        <circle cx="7" cy="18" r="2.2" />
        <circle cx="17" cy="12" r="2.2" />
        <path d="M7 8.2v7.6M9.2 6h2.3a4 4 0 0 1 4 4v-.2" />
      </svg>
    ),
  },
  {
    name: 'Figma',
    angle: 180,
    radius: 215,
    delay: 2.45,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M9.5 3.5h2.5v5.5H9.5a2.75 2.75 0 1 1 0-5.5Z" />
        <path d="M12 3.5h2.5a2.75 2.75 0 1 1 0 5.5H12V3.5Z" />
        <path d="M9.5 9h2.5v5.5H9.5a2.75 2.75 0 1 1 0-5.5Z" />
        <circle cx="14.75" cy="11.75" r="2.75" />
        <path d="M9.5 14.5H12V17a2.75 2.75 0 1 1-2.5-2.5Z" />
      </svg>
    ),
  },
  {
    name: 'Vite',
    angle: 210,
    radius: 195,
    delay: 2.7,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M4 5.5 12 20l8-14.5-8 2.2-8-2.2Z" />
        <path d="M13.8 4.2 9.8 11.4h3l-1 4.4 4.2-6.8h-2.8l.6-4.8Z" />
      </svg>
    ),
  },
  {
    name: 'Code',
    angle: 240,
    radius: 205,
    delay: 2.95,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5 20 12l-4.5 4.5M13.5 5.5l-3 13" />
      </svg>
    ),
  },
];

export function LoadingScreen({ onComplete }) {
  const [progress, setProgress] = useState(1);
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
    const duration = reducedMotion ? 600 : LOAD_DURATION_MS;
    const startTime = performance.now();
    let frameId = 0;
    let exitTimer = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-in-out progress curve from 1 to 100
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const next = Math.max(1, Math.min(100, Math.round(1 + eased * 99)));
      setProgress(next);

      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        exitTimer = window.setTimeout(() => {
          setVisible(false);
        }, 220);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(exitTimer);
    };
  }, []);

  const radiusScale = isMobile ? 0.68 : 1;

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
          transition={{ duration: 0.5, ease: EASE_OUT }}
        >
          <div className="preloader__stage">
            <div className="preloader__ring" aria-hidden="true" />
            <div className="preloader__icons" aria-hidden="true">
              {TOOL_ICONS.map((icon) => {
                const rad = (icon.angle * Math.PI) / 180;
                const startX = Math.round(Math.cos(rad) * icon.radius * radiusScale);
                const startY = Math.round(Math.sin(rad) * icon.radius * radiusScale);
                return (
                  <motion.div
                    key={icon.name}
                    className="preloader__tool"
                    initial={{ x: startX, y: startY, opacity: 0, scale: 0.72 }}
                    animate={{
                      x: [startX, startX * 0.74, startX * 0.12, 0],
                      y: [startY, startY * 0.74, startY * 0.12, 0],
                      opacity: [0, 0.95, 0.85, 0],
                      scale: [0.72, 1, 0.72, 0.45],
                    }}
                    transition={{
                      duration: 1.05,
                      delay: icon.delay,
                      ease: CONVERGE_EASE,
                      times: [0, 0.28, 0.78, 1],
                    }}
                  >
                    {icon.svg}
                  </motion.div>
                );
              })}
            </div>

            <div className="preloader__badge">
              <BrandMark className="brand-mark--preloader" />
            </div>
          </div>

          <div className="preloader__footer">
            <div className="preloader__bar" aria-hidden="true">
              <div className="preloader__bar-fill" style={{ transform: `scaleX(${progress / 100})` }} />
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

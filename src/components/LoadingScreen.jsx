import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandMark } from './Icons.jsx';

const EASE_OUT = [0.22, 1, 0.36, 1];
const CONVERGE_EASE = [0.4, 0, 0.2, 1];

// Synchronized 2.55s fast timeline:
// - 0.00s..2.10s: Fast steady 01%->100% progress + all 26 icons converge behind logo (26th icon lands at 2.10s)
// - 2.10s..2.20s: 100ms crisp 100% settle
// - 2.20s..2.55s: 350ms smooth fade-up exit
const LOAD_DURATION_MS = 2100;
const ICON_DURATION_S = 0.7;
const MAX_ICON_DELAY_S = 1.4; // 1.40 + 0.70 = 2.10s exact sync with 100%
const SETTLE_MS = 100;
const EXIT_DURATION_S = 0.35;

const TOOL_ICONS = [
  {
    name: 'React 19',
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
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M7.5 11.5h5M10 11.5v6M14.5 16.5c.6.7 1.4 1 2.2 1 1.1 0 1.8-.6 1.8-1.4 0-.9-.7-1.2-1.8-1.5-1-.3-1.8-.7-1.8-1.6 0-.9.8-1.5 1.9-1.5.8 0 1.5.3 2 .8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'JavaScript',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M10.5 11.5v4.3c0 1.1-.6 1.7-1.6 1.7-.7 0-1.3-.3-1.6-.8M14 16.5c.6.7 1.4 1 2.2 1 1.1 0 1.8-.6 1.8-1.4 0-.9-.7-1.2-1.8-1.5-1-.3-1.8-.7-1.8-1.6 0-.9.8-1.5 1.9-1.5.8 0 1.5.3 2 .8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'Python',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4c-3.2 0-3 1.4-3 1.4V7h6v1H7.5S5 7.7 5 11.5 7.2 15 7.2 15H9v-2.2s-.1-2.3 2.3-2.3h3.9s2.2 0 2.2-2.1V5.8S17.7 4 12 4Z" />
        <path d="M12 20c3.2 0 3-1.4 3-1.4V17H9v-1h7.5s2.5.3 2.5-3.5S16.8 9 16.8 9H15v2.2s.1 2.3-2.3 2.3H8.8s-2.2 0-2.2 2.1v2.6S6.3 20 12 20Z" />
        <circle cx="10.2" cy="5.8" r="0.6" fill="currentColor" />
        <circle cx="13.8" cy="18.2" r="0.6" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'Java',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 10h10v4a5 5 0 0 1-10 0v-4Z" />
        <path d="M16 11h1.8a2 2 0 0 1 0 4H16" />
        <path d="M5 19h12" />
        <path d="M9.5 4.5c0 1.4-1.2 1.8-1.2 3M13 4c0 1.4-1.2 1.8-1.2 3" />
      </svg>
    ),
  },
  {
    name: 'C',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" />
        <path d="M14.8 9.6a4 4 0 1 0 0 4.8" />
      </svg>
    ),
  },
  {
    name: 'C++',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" />
        <path d="M10.5 9.8a3.2 3.2 0 1 0 0 4.4M13.5 12h2.4M14.7 10.8v2.4M17 12h2.4M18.2 10.8v2.4" />
      </svg>
    ),
  },
  {
    name: 'SQL',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
        <ellipse cx="12" cy="6" rx="7" ry="2.8" />
        <path d="M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6" />
        <path d="M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8" />
      </svg>
    ),
  },
  {
    name: 'PostgreSQL',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7.5 9.5C7.5 6.5 9.5 4.5 12 4.5s4.5 2 4.5 5c0 2.2-.8 4-2 5.2v4.3c0 .8-.7 1.5-1.5 1.5s-1.5-.7-1.5-1.5v-3" />
        <path d="M7.5 9.5c-2 0-3.2 1.4-3 3.2.2 1.6 1.5 2.5 3 2.3M16.5 9.5c2 0 3.2 1.4 3 3.2-.2 1.6-1.5 2.5-3 2.3" />
        <circle cx="10.2" cy="9.5" r="0.7" fill="currentColor" />
        <circle cx="13.8" cy="9.5" r="0.7" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'MySQL',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 16.5c2.5-4.5 5.5-8 10.5-9.5 2-.6 3.5.4 3.5 2 0 1.8-1.5 3-3.5 3.5-2.2.5-4.2 1.5-5.5 3.5" />
        <path d="M15 7l2-2.5M7 17.5h11.5" />
      </svg>
    ),
  },
  {
    name: 'SQLite',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M16.5 6.5c-4.5 1.5-7 5-8 11M10 11.5l5 1.5M12 8.5l3.5 1" />
      </svg>
    ),
  },
  {
    name: 'TanStack',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M6.5 15.5c3-2.5 8-2.5 11 0M9 10.5c1.8-1.5 4.2-1.5 6 0M12 6.5v11" />
      </svg>
    ),
  },
  {
    name: 'React Query',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.5 8.5A6.5 6.5 0 0 0 6.2 9.5M6.5 15.5a6.5 6.5 0 0 0 11.3-1" />
        <polyline points="18 4.5 18 8.8 13.8 8.8" />
        <polyline points="6 19.5 6 15.2 10.2 15.2" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: 'Vite',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round">
        <path d="M4 5.5 12 20l8-14.5-8 2.2-8-2.2Z" />
        <path d="M13.8 4.2 9.8 11.4h3l-1 4.4 4.2-6.8h-2.8l.6-4.8Z" />
      </svg>
    ),
  },
  {
    name: 'Supabase',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round">
        <path d="M13.2 3.5 5.8 13.3h6.4l-1.4 7.2 7.4-9.8h-6.4l1.4-7.2Z" />
      </svg>
    ),
  },
  {
    name: 'HTML5',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 4h15l-1.4 13.5L12 20l-6.1-2.5L4.5 4Z" />
        <path d="M8.2 8.5h7.6M8.5 12h6.8l-.5 4-2.8 1-2.8-1-.2-1.8" />
      </svg>
    ),
  },
  {
    name: 'CSS3',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 4h15l-1.4 13.5L12 20l-6.1-2.5L4.5 4Z" />
        <path d="M8.2 8.5h7.6l-.4 3.5H9.2M8.8 15l3.2 1.2 3.2-1.2.3-3" />
      </svg>
    ),
  },
  {
    name: 'Tailwind CSS',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7.5 10c1-2.7 2.8-4 5.2-4 3.5 0 4 2.5 5.8 2.8 1.2.2 2.2-.3 3-1.3-1 2.7-2.8 4-5.2 4-3.5 0-4-2.5-5.8-2.8-1.2-.2-2.2.3-3 1.3Z" />
        <path d="M3.5 15.5c1-2.7 2.8-4 5.2-4 3.5 0 4 2.5 5.8 2.8 1.2.2 2.2-.3 3-1.3-1 2.7-2.8 4-5.2 4-3.5 0-4-2.5-5.8-2.8-1.2-.2-2.2.3-3 1.3Z" />
      </svg>
    ),
  },
  {
    name: 'Radix UI',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 4.5h4.5a3 3 0 0 1 0 6H6.5v-6Z" />
        <rect x="6.5" y="13" width="4.5" height="6.5" rx="1" />
        <circle cx="15.5" cy="7.5" r="3" />
        <circle cx="15.5" cy="16.2" r="3" />
      </svg>
    ),
  },
  {
    name: 'Docker Desktop',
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
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="7" cy="6" r="2.2" />
        <circle cx="7" cy="18" r="2.2" />
        <circle cx="17" cy="12" r="2.2" />
        <path d="M7 8.2v7.6M9.2 6h2.3a4 4 0 0 1 4 4v-.2" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 19.5c-4.2 1.2-4.2-2-6-2.5m12 4.5v-3.2a2.8 2.8 0 0 0-.8-2.2c2.7-.3 5.5-1.3 5.5-5.9a4.6 4.6 0 0 0-1.2-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.2a11.4 11.4 0 0 0-6 0C6.8 3.5 5.8 3.8 5.8 3.8a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.5 10.2c0 4.6 2.8 5.6 5.5 5.9a2.8 2.8 0 0 0-.8 2.2v3.2" />
      </svg>
    ),
  },
  {
    name: 'Figma',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55">
        <path d="M9.5 3.5h2.5v5.5H9.5a2.75 2.75 0 1 1 0-5.5Z" />
        <path d="M12 3.5h2.5a2.75 2.75 0 1 1 0 5.5H12V3.5Z" />
        <path d="M9.5 9h2.5v5.5H9.5a2.75 2.75 0 1 1 0-5.5Z" />
        <circle cx="14.75" cy="11.75" r="2.75" />
        <path d="M9.5 14.5H12V17a2.75 2.75 0 1 1-2.5-2.5Z" />
      </svg>
    ),
  },
  {
    name: 'Canva',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M14.8 9.4a3.8 3.8 0 1 0 0 5.2" />
      </svg>
    ),
  },
  {
    name: 'Adobe Lightroom',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3.5" />
        <path d="M7.5 8.5v7h3.5M13.5 15.5v-4.2c0-1 .7-1.6 1.8-1.6h.8" />
      </svg>
    ),
  },
  {
    name: 'Adobe Premiere Pro',
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3.5" />
        <path d="M7.5 15.5v-7h2.4a2 2 0 0 1 0 4H7.5M14 15.5v-4.2c0-1 .7-1.6 1.8-1.6h.7" />
      </svg>
    ),
  },
];

// Distribute all 26 icons across dual alternating spiral orbits, synced to finish at 3.40s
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
      // Steady progression so 01%->100% never races ahead or stalls at 99% while icons are still converging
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
                    initial={{ x: startX, y: startY, opacity: 0, scale: 0.65, rotate: -10 }}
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

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { AudioControl } from './components/AudioControl.jsx';
import { LoadingScreen } from './components/LoadingScreen.jsx';
import { buildOrbitalIcons } from './components/preloader/preloaderConstants.js';
import { TornShardOverlay } from './components/TornShardOverlay.jsx';
import { SiteFooter } from './components/SiteFooter.jsx';
import { SiteHeader } from './components/SiteHeader.jsx';
import {
  getGithubPortfolioSync,
  getLoaderTools,
  mergeProjects,
  mergeToolGroups,
} from './data/githubSync.js';
import { navigation, projects, toolGroups } from './data/portfolio.js';
import { useActiveSection } from './hooks/useActiveSection.js';
import { useMobileWave } from './hooks/useMobileWave.js';
import { usePianoHover } from './hooks/usePianoHover.js';
import { setLenisPaused, useSmoothScroll } from './hooks/useSmoothScroll.js';
import { useTheme } from './hooks/useTheme.js';
import { useWaterRipple } from './hooks/useWaterRipple.js';
import { AboutSection } from './sections/AboutSection.jsx';
import { ContactSection } from './sections/ContactSection.jsx';
import { HeroSection } from './sections/HeroSection.jsx';
import { StudiesSection } from './sections/StudiesSection.jsx';
import { ToolkitSection } from './sections/ToolkitSection.jsx';
import { WorkSection } from './sections/WorkSection.jsx';
import { audioManager } from './utils/audioManager.js';
import { playLampSwitchSound } from './utils/lampAudio.js';

const PortfolioMain = memo(function PortfolioMain({
  heroStageRef,
  spotlightRef,
  heroTitleRef,
  portraitRef,
  heroReady,
  theme,
  syncedToolGroups,
  visibleProjects,
}) {
  return (
      <main id="main" tabIndex={-1}>
      <HeroSection
        heroStageRef={heroStageRef}
        spotlightRef={spotlightRef}
        heroTitleRef={heroTitleRef}
        portraitRef={portraitRef}
        heroReady={heroReady}
        theme={theme}
      />
      <AboutSection />
      <ToolkitSection syncedToolGroups={syncedToolGroups} />
      <WorkSection visibleProjects={visibleProjects} />
      <StudiesSection />
      <ContactSection />
    </main>
  );
});

function App() {
  const { theme, toggleTheme } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [tornShard, setTornShard] = useState(null);
  const shardIdRef = useRef(0);
  const postExitGuardRef = useRef(false);
  const guardCleanupRef = useRef(null);
  useSmoothScroll({ ready: !isLoading });
  useWaterRipple();
  useMobileWave();
  usePianoHover(!isLoading);
  const heroStageRef = useRef(null);
  const spotlightRef = useRef(null);
  const heroTitleRef = useRef(null);
  const portraitRef = useRef(null);
  const shellRef = useRef(null);
  const sectionIds = useMemo(() => navigation.map((item) => item.id), []);
  const activeSection = useActiveSection(sectionIds);
  const heroReady = !isLoading;
  const githubSync = getGithubPortfolioSync();

  const syncedToolGroups = useMemo(
    () => (githubSync ? mergeToolGroups(toolGroups, githubSync.discoveredTools) : toolGroups),
    [githubSync],
  );

  const visibleProjects = useMemo(
    () => mergeProjects(projects, githubSync),
    [githubSync],
  );

  const loaderIcons = useMemo(
    () => buildOrbitalIcons(getLoaderTools(toolGroups, githubSync)),
    [githubSync],
  );

  useEffect(() => {
    setLenisPaused('preloader', isLoading);
    if (shellRef.current) {
      shellRef.current.inert = isLoading;
    }
    return () => setLenisPaused('preloader', false);
  }, [isLoading]);

  useEffect(() => {
    audioManager.setContext({ theme, isLoading });
  }, [isLoading, theme]);

  useEffect(() => {
    const syncVisibility = () => {
      document.documentElement.dataset.tabHidden = document.hidden ? 'true' : 'false';
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const targets = document.querySelectorAll('.status-dot, .lamp-toggle, .dip-kernel__grid, .tool-card');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
        });
      },
      { rootMargin: '80px 0px' },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const tryStart = (event) => {
      if (postExitGuardRef.current) return;
      if (
        event.target instanceof Element &&
        (event.target.closest('.audio-dock') || event.target.closest('.preloader'))
      ) {
        return;
      }
      if (!audioManager.getState().playing) {
        audioManager.unlockAndPlay();
      }
    };
    window.addEventListener('pointerdown', tryStart, { passive: true });
    window.addEventListener('keydown', tryStart, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', tryStart);
      window.removeEventListener('keydown', tryStart);
    };
  }, []);

  const handleToggleTheme = useCallback(
    (event) => {
      const nextTheme = theme === 'light' ? 'dark' : 'light';
      playLampSwitchSound(nextTheme);
      toggleTheme(event);
    },
    [theme, toggleTheme],
  );

  const handleSpawnShard = useCallback((shard) => {
    const id = ++shardIdRef.current;
    setTornShard({ ...shard, id });
  }, []);

  const handleShardDone = useCallback((id) => {
    setTornShard((prev) => (prev && prev.id === id ? null : prev));
  }, []);

  /* Prevent a finger/pointer still held down at loader exit from clicking home page or starting music */
  const handlePointerStillDownAtExit = useCallback(() => {
    guardCleanupRef.current?.();
    postExitGuardRef.current = true;
    const clear = () => {
      postExitGuardRef.current = false;
      window.removeEventListener('pointerup', swallow, true);
      window.removeEventListener('click', swallow, true);
      window.removeEventListener('touchend', swallow, true);
      window.clearTimeout(timer);
      guardCleanupRef.current = null;
    };
    const swallow = (event) => {
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
      if (event.type === 'pointerup' || event.type === 'click' || event.type === 'touchend') {
        window.setTimeout(clear, 60);
      }
    };
    const timer = window.setTimeout(clear, 1500);
    window.addEventListener('pointerup', swallow, true);
    window.addEventListener('click', swallow, true);
    window.addEventListener('touchend', swallow, true);
    guardCleanupRef.current = clear;
  }, []);

  useEffect(() => () => guardCleanupRef.current?.(), []);

  const handleLoadingComplete = useCallback(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
    setIsLoading(false);
    window.requestAnimationFrame(() => {
      if (!window.location.hash) {
        const mainEl = document.getElementById('main');
        mainEl?.focus({ preventScroll: true });
      }
    });
  }, []);

  useEffect(() => {
    const stage = heroStageRef.current;
    if (!stage) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reducedMotion || !finePointer) return undefined;

    let stageRect = stage.getBoundingClientRect();
    let rafId = 0;
    let targetX = 0.5;
    let targetY = 0.5;
    let active = false;

    const refreshRect = () => {
      stageRect = stage.getBoundingClientRect();
    };

    const setWillChange = (value) => {
      if (portraitRef.current) portraitRef.current.style.willChange = value;
      if (heroTitleRef.current) heroTitleRef.current.style.willChange = value;
      if (spotlightRef.current) spotlightRef.current.style.willChange = value;
    };

    const commit = () => {
      rafId = 0;
      const px = (targetX - 0.5) * 16;
      const py = (targetY - 0.5) * 12;

      if (portraitRef.current) {
        portraitRef.current.style.transform = `translate3d(calc(-50% + ${(px * 0.45).toFixed(2)}px), ${(py * 0.2).toFixed(2)}px, 0)`;
      }
      if (heroTitleRef.current) {
        heroTitleRef.current.style.transform = `translate3d(${(px * -0.22).toFixed(2)}px, ${(py * -0.18).toFixed(2)}px, 0)`;
      }
      if (spotlightRef.current && stageRect.width && stageRect.height) {
        const sx = targetX * stageRect.width - 260;
        const sy = targetY * stageRect.height - 260;
        spotlightRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        spotlightRef.current.style.opacity = active ? '0.72' : '0';
      }
    };

    const onPointerMove = (event) => {
      if (!stageRect.width || !stageRect.height) return;
      if (!active) {
        active = true;
        setWillChange('transform');
      }
      targetX = Math.min(1, Math.max(0, (event.clientX - stageRect.left) / stageRect.width));
      targetY = Math.min(1, Math.max(0, (event.clientY - stageRect.top) / stageRect.height));
      if (!rafId) rafId = window.requestAnimationFrame(commit);
    };

    const onPointerLeave = () => {
      active = false;
      targetX = 0.5;
      targetY = 0.5;
      setWillChange('auto');
      if (!rafId) rafId = window.requestAnimationFrame(commit);
    };

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', refreshRect, { passive: true });
    window.addEventListener('scroll', refreshRect, { passive: true });
    return () => {
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', refreshRect);
      window.removeEventListener('scroll', refreshRect);
      if (rafId) window.cancelAnimationFrame(rafId);
      setWillChange('auto');
    };
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {isLoading && (
          <LoadingScreen
            icons={loaderIcons}
            onComplete={handleLoadingComplete}
            onSpawnShard={handleSpawnShard}
            onPointerStillDownAtExit={handlePointerStillDownAtExit}
          />
        )}
        <TornShardOverlay shard={tornShard} onDone={handleShardDone} />
        <div ref={shellRef} className="site-shell">
          <a className="skip-link" href="#main">Skip to content</a>
          <SiteHeader theme={theme} onToggleTheme={handleToggleTheme} activeSection={activeSection} />

          <PortfolioMain
            heroStageRef={heroStageRef}
            spotlightRef={spotlightRef}
            heroTitleRef={heroTitleRef}
            portraitRef={portraitRef}
            heroReady={heroReady}
            theme={theme}
            syncedToolGroups={syncedToolGroups}
            visibleProjects={visibleProjects}
          />

          <SiteFooter />
          <AudioControl />
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}

export default App;

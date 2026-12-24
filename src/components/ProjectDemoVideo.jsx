/* Looping Neo Cash AI presentation video — auto-plays only while #work is visible in the viewport */
import { useEffect, useRef, useState } from 'react';

export function ProjectDemoVideo() {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const userPausedRef = useRef(false);
  const [isPaused, setIsPaused] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      userPausedRef.current = true;
      video.pause();
      setIsPaused(true);
      return undefined;
    }

    const attemptPlay = () => {
      if (userPausedRef.current) return;
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          setIsPaused(true);
        });
      }
    };

    if (typeof IntersectionObserver === 'undefined') {
      attemptPlay();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          attemptPlay();
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          setIsPaused(true);
        });
      }
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  };

  return (
    <div ref={containerRef} className="project-art project-art--video">
      <span className="project-art__index" aria-hidden="true">01</span>
      <video
        ref={videoRef}
        className="project-video"
        src="/videos/neo-cash-ai-demo.mp4"
        poster="/images/neo-cash-ai-poster.png"
        loop
        muted
        playsInline
        preload="metadata"
        onPlay={() => setIsPaused(false)}
        onPause={() => setIsPaused(true)}
        aria-label="Neo Cash AI animated presentation walkthrough"
      />
      <button
        type="button"
        className="project-art__control"
        onClick={togglePlayback}
        aria-pressed={isPaused}
        aria-label={isPaused ? 'Play Neo Cash AI presentation animation' : 'Pause Neo Cash AI presentation animation'}
      >
        {isPaused ? 'Play deck ▶' : 'Pause deck ❚❚'}
      </button>
    </div>
  );
}

/* Looping project walkthrough video — auto-plays only while #work is visible in the viewport */
import { useEffect, useRef, useState } from 'react';

export function ProjectDemoVideo({
  index = '01',
  src = '/videos/neo-cash-ai-demo.mp4',
  poster = '/images/neo-cash-ai-poster.png',
  posterWidth = 960,
  posterHeight = 540,
  playbackRate = 1.3,
  ariaLabel = 'Neo Cash AI animated presentation walkthrough',
  playLabel = 'Play deck ▶',
  pauseLabel = 'Pause deck ❚❚',
  playAriaLabel = 'Play Neo Cash AI presentation animation',
  pauseAriaLabel = 'Pause Neo Cash AI presentation animation',
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const userPausedRef = useRef(false);
  const [isPaused, setIsPaused] = useState(true);
  const [nearViewport, setNearViewport] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const posterBase = poster ? poster.replace(/\.(png|jpe?g|webp|avif)$/i, '') : '';

  useEffect(() => {
    if (containerRef.current && posterWidth > 0 && posterHeight > 0) {
      containerRef.current.style.setProperty('--video-ratio', `${posterWidth} / ${posterHeight}`);
    }
  }, [posterWidth, posterHeight]);

  useEffect(() => {
    setHasFrame(false);
    const video = videoRef.current;
    if (!video || typeof video.requestVideoFrameCallback !== 'function') return undefined;
    const handle = video.requestVideoFrameCallback(() => {
      setHasFrame(true);
    });
    return () => {
      if (typeof video.cancelVideoFrameCallback === 'function') {
        video.cancelVideoFrameCallback(handle);
      }
    };
  }, [src]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return undefined;
    }

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );

    preloadObserver.observe(container);
    return () => preloadObserver.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return undefined;

    video.defaultPlaybackRate = playbackRate;
    video.playbackRate = playbackRate;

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
  }, [playbackRate]);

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
      <span className="project-art__index" aria-hidden="true">{index}</span>
      {!hasFrame && poster && (
        <picture className="project-video-poster">
          <source srcSet={`${posterBase}.avif`} type="image/avif" />
          <source srcSet={`${posterBase}.webp`} type="image/webp" />
          <img
            src={poster}
            alt=""
            width={posterWidth}
            height={posterHeight}
            loading="lazy"
            decoding="async"
          />
        </picture>
      )}
      <video
        ref={videoRef}
        className="project-video"
        src={src}
        width={posterWidth}
        height={posterHeight}
        loop
        muted
        playsInline
        preload={nearViewport ? 'metadata' : 'none'}
        onLoadedMetadata={(e) => {
          e.currentTarget.defaultPlaybackRate = playbackRate;
          e.currentTarget.playbackRate = playbackRate;
        }}
        onPlay={(e) => {
          e.currentTarget.playbackRate = playbackRate;
          setIsPaused(false);
        }}
        onTimeUpdate={(e) => {
          if (!hasFrame && e.currentTarget.currentTime > 0 && e.currentTarget.readyState >= 2) {
            setHasFrame(true);
          }
        }}
        onPause={() => setIsPaused(true)}
        aria-label={ariaLabel}
      />
      <button
        type="button"
        className="project-art__control"
        onClick={togglePlayback}
        aria-label={isPaused ? playAriaLabel : pauseAriaLabel}
      >
        {isPaused ? playLabel : pauseLabel}
      </button>
    </div>
  );
}

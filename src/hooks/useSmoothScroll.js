/* Single Lenis instance with autoRaf, deep-link hash support (66px header offset), and pause/resume */
import { useEffect } from 'react';
import Lenis from 'lenis';

const HEADER_OFFSET = -66;

let activeLenis = null;
let pausedReasons = new Set();
const scrollListeners = new Set();
let anchorScrollingUntil = 0;

export function isAnchorScrolling() {
  return typeof performance !== 'undefined' && performance.now() < anchorScrollingUntil;
}

export function scrollByImmediate(deltaY) {
  if (!deltaY) return;
  const nextY = Math.max(0, window.scrollY + deltaY);
  if (activeLenis) {
    activeLenis.scrollTo(nextY, { immediate: true });
  } else {
    window.scrollTo(0, nextY);
  }
}

export function setLenisPaused(reason, paused) {
  if (paused) {
    pausedReasons.add(reason);
  } else {
    pausedReasons.delete(reason);
  }
  if (!activeLenis) return;
  if (pausedReasons.size > 0) {
    activeLenis.stop();
  } else {
    activeLenis.start();
  }
}

export function subscribeLenisScroll(listener) {
  scrollListeners.add(listener);
  return () => scrollListeners.delete(listener);
}

function scrollToHash(hash, { immediate = false } = {}) {
  if (!hash || hash === '#') return false;
  const target = document.querySelector(hash);
  if (!target) return false;
  const offset = hash === '#home' ? 0 : HEADER_OFFSET;
  if (!immediate) {
    anchorScrollingUntil = performance.now() + 1300;
  }

  if (activeLenis) {
    activeLenis.scrollTo(target, { offset, immediate, duration: immediate ? 0 : 1.15 });
  } else {
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);
    window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' });
  }
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
  }
  target.focus({ preventScroll: true });
  return true;
}

export function useSmoothScroll({ ready = true } = {}) {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let lenis = null;
    if (!reducedMotion) {
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        smoothWheel: true,
        wheelMultiplier: 0.9,
        touchMultiplier: 0.95,
      });
      activeLenis = lenis;
      if (!window.location.hash) {
        lenis.scrollTo(0, { immediate: true });
      }
      if (pausedReasons.size > 0) {
        lenis.stop();
      }
    }

    const onLenisScroll = ({ scroll }) => {
      scrollListeners.forEach((fn) => fn(scroll));
    };
    if (lenis) lenis.on('scroll', onLenisScroll);

    const onAnchorClick = (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      if (!document.querySelector(hash)) return;
      event.preventDefault();
      if (window.location.hash !== hash) {
        window.history.pushState(null, '', hash);
      }
      scrollToHash(hash);
    };

    const onHashChange = () => {
      scrollToHash(window.location.hash);
    };

    document.addEventListener('click', onAnchorClick);
    window.addEventListener('hashchange', onHashChange);

    return () => {
      document.removeEventListener('click', onAnchorClick);
      window.removeEventListener('hashchange', onHashChange);
      if (lenis) {
        lenis.off('scroll', onLenisScroll);
        lenis.destroy();
        if (activeLenis === lenis) activeLenis = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!ready || !window.location.hash) return undefined;
    const id = window.requestAnimationFrame(() => {
      scrollToHash(window.location.hash);
    });
    return () => window.cancelAnimationFrame(id);
  }, [ready]);
}

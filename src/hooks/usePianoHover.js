/* Plays unique, light felt-piano strokes on hover/glide/tap across interactive home-page elements */
import { useEffect } from 'react';
import { playPianoStroke, unlockPianoAudio } from '../utils/pianoHoverAudio.js';

const PIANO_TARGET_SELECTOR = [
  '.nav-link',
  '.hero-contact',
  '.hero-link',
  '.text-link',
  '.tag--interactive',
  '.foundation-list li',
  '.project-link',
  '.project-art__control',
  '.study-row',
  '.dip-kernel__cell',
  '.contact-button',
  '.download-link',
  '.footer-links a',
  '.footer-top-link',
].join(', ');

export function usePianoHover(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;

    let lastTarget = null;
    let lastTime = 0;

    const trigger = (el) => {
      const now = performance.now();
      if (!el || (el === lastTarget && now - lastTime < 140)) return;
      lastTarget = el;
      lastTime = now;
      playPianoStroke(el);
    };

    const onPointerDown = (event) => {
      unlockPianoAudio();
      const target = event.target.closest?.(PIANO_TARGET_SELECTOR);
      if (target) trigger(target);
    };

    const onPointerOver = (event) => {
      const target = event.target.closest?.(PIANO_TARGET_SELECTOR);
      if (target && target !== lastTarget) {
        trigger(target);
      } else if (!target) {
        lastTarget = null;
      }
    };

    const onKeyDown = () => unlockPianoAudio();

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerover', onPointerOver);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled]);
}

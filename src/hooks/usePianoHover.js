/* Felt-piano strokes on hover, touch-glide, and tap; touch unlocks only at pointerup/touchend */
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

    const hitAtPoint = (clientX, clientY) => {
      const el = document.elementFromPoint(clientX, clientY);
      const target = el?.closest?.(PIANO_TARGET_SELECTOR);
      if (target && target !== lastTarget) {
        trigger(target);
      } else if (!target) {
        lastTarget = null;
      }
    };

    const onPointerDown = (event) => {
      if (event.pointerType !== 'touch') {
        unlockPianoAudio();
      }
      const target = event.target.closest?.(PIANO_TARGET_SELECTOR);
      if (target) trigger(target);
    };

    const onPointerUp = () => {
      unlockPianoAudio();
    };

    const onTouchEnd = () => {
      unlockPianoAudio();
    };

    const onTouchStart = (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      const el = document.elementFromPoint(touch.clientX, touch.clientY);
      const target = el?.closest?.(PIANO_TARGET_SELECTOR);
      if (target) trigger(target);
    };

    let touchRaf = 0;
    const onTouchMove = (event) => {
      const touch = event.touches[0];
      if (!touch || touchRaf) return;
      const x = touch.clientX;
      const y = touch.clientY;
      touchRaf = window.requestAnimationFrame(() => {
        touchRaf = 0;
        hitAtPoint(x, y);
      });
    };

    const onPointerOver = (event) => {
      if (event.pointerType === 'touch') return;
      const target = event.target.closest?.(PIANO_TARGET_SELECTOR);
      if (target && target !== lastTarget) {
        trigger(target);
      } else if (!target) {
        lastTarget = null;
      }
    };

    const onKeyDown = () => unlockPianoAudio();

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('pointerover', onPointerOver);
      window.removeEventListener('keydown', onKeyDown);
      if (touchRaf) window.cancelAnimationFrame(touchRaf);
    };
  }, [enabled]);
}

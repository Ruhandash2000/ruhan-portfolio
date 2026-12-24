/* Global water-ripple touch/click feedback on interactive pills and buttons */
import { useEffect } from 'react';

const RIPPLE_SELECTOR = '.hero-contact, .contact-button, .download-link, .lamp-toggle, .menu-toggle, .project-art__control';

export function useWaterRipple() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const onPointerDown = (event) => {
      const target = event.target.closest(RIPPLE_SELECTOR);
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.45;
      const x = event.clientX ? event.clientX - rect.left - size / 2 : rect.width / 2 - size / 2;
      const y = event.clientY ? event.clientY - rect.top - size / 2 : rect.height / 2 - size / 2;

      const ripple = document.createElement('span');
      ripple.className = 'water-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      target.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);
}

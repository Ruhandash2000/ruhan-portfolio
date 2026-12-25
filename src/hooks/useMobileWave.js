/* Enables downward-only left-to-right scroll-wave (synced with scroll speed + piano keystrokes) plus instant pop on tap, cursor glide, or finger drag. */
import { useEffect } from 'react';
import { playPianoStroke } from '../utils/pianoHoverAudio.js';

const GROUP_SELECTOR = '.tool-card, .foundation-list, .project-stack, .dip-kernel__grid';
const ITEM_SELECTOR = '.tag--interactive, .foundation-list li, .dip-kernel__cell';

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

export function useMobileWave() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const timers = new Map();
    const groupWaveTimers = new Map();
    let lastGlided = null;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let scrollDir = 'down';
    let scrollSpeed = 0; // px per ms

    const popItem = (el, holdMs = 520) => {
      if (!el) return;
      const existing = timers.get(el);
      if (existing) window.clearTimeout(existing);

      el.classList.add('is-popped');
      const timer = window.setTimeout(() => {
        el.classList.remove('is-popped');
        timers.delete(el);
        if (lastGlided === el) lastGlided = null;
      }, holdMs);
      timers.set(el, timer);
    };

    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const dy = y - lastScrollY;
      const dt = Math.max(16, now - lastScrollTime);

      if (Math.abs(dy) > 1) {
        scrollDir = dy > 0 ? 'down' : 'up';
        scrollSpeed = Math.abs(dy) / dt;
        lastScrollY = y;
        lastScrollTime = now;
      }
    };

    const onPointerDown = (event) => {
      const item = event.target.closest(ITEM_SELECTOR);
      if (item) {
        lastGlided = item;
        popItem(item, 680);
      }
    };

    const onPointerMove = (event) => {
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const item = target?.closest?.(ITEM_SELECTOR);
      if (item && item !== lastGlided) {
        lastGlided = item;
        popItem(item, 620);
      } else if (!item) {
        lastGlided = null;
      }
    };

    const onTouchMove = (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      const item = target?.closest?.(ITEM_SELECTOR);
      if (item && item !== lastGlided) {
        lastGlided = item;
        popItem(item, 640);
      } else if (!item) {
        lastGlided = null;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });

    let observer = null;
    if (typeof IntersectionObserver !== 'undefined') {
      const playedGroups = new WeakSet();
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const group = entry.target;

            if (!entry.isIntersecting) {
              /* Reset group when user scrolls back above it so downward scroll replays cleanly */
              if (entry.boundingClientRect.top > window.innerHeight * 0.85) {
                playedGroups.delete(group);
                const pending = groupWaveTimers.get(group);
                if (pending) {
                  pending.forEach((id) => window.clearTimeout(id));
                  groupWaveTimers.delete(group);
                }
              }
              return;
            }

            /* Only animate left-to-right when scrolling down (top -> bottom) */
            if (scrollDir !== 'down' || playedGroups.has(group)) return;
            playedGroups.add(group);

            const items = Array.from(group.querySelectorAll(ITEM_SELECTOR));
            /* Sort strictly top-to-bottom, left-to-right by visual position */
            items.sort((a, b) => {
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              const rowDiff = Math.round(ra.top / 16) - Math.round(rb.top / 16);
              return rowDiff !== 0 ? rowDiff : ra.left - rb.left;
            });

            /* Quantized rhythmic cadence (95ms grid) — play crisp felt-piano arpeggio on the first 6 keys without muddying */
            const stepMs = Math.round(clamp(96 - scrollSpeed * 12, 72, 96));
            const holdMs = Math.round(clamp(460 - scrollSpeed * 40, 320, 460));

            const scheduled = items.map((item, index) =>
              window.setTimeout(() => {
                popItem(item, holdMs);
                if (index < 6 && index % 2 === 0) {
                  playPianoStroke(item, { minGapMs: 85, gainScale: 0.78 });
                }
              }, 90 + index * stepMs),
            );
            groupWaveTimers.set(group, scheduled);
          });
        },
        { threshold: 0.2 },
      );

      document.querySelectorAll(GROUP_SELECTOR).forEach((group) => observer.observe(group));
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('touchmove', onTouchMove);
      if (observer) observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      groupWaveTimers.forEach((list) => list.forEach((id) => window.clearTimeout(id)));
    };
  }, []);
}

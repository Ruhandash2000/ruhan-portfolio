/* Enables downward-only left-to-right scroll-wave (synced with scroll speed + piano keystrokes) plus instant pop on tap, cursor glide, or finger drag. */
import { useEffect } from 'react';
import { playPianoStroke } from '../utils/pianoHoverAudio.js';

const GROUP_SELECTOR = '.tool-card, .foundation-list, .project-stack, .dip-kernel__grid';
const ITEM_SELECTOR = '.tag--interactive, .foundation-list li, .dip-kernel__cell';

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

const wavePopTimers = new Map();
const manualWaveTimers = new WeakMap();

export function triggerWaveForGroup(groupEl) {
  if (!groupEl || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const existingList = manualWaveTimers.get(groupEl);
  if (existingList) {
    existingList.forEach((id) => window.clearTimeout(id));
  }

  const items = Array.from(groupEl.querySelectorAll(ITEM_SELECTOR));
  if (items.length === 0) return;

  const stepMs = 76;
  const holdMs = 420;
  const scheduled = items.map((item, index) =>
    window.setTimeout(() => {
      const prevTimer = wavePopTimers.get(item);
      if (prevTimer) window.clearTimeout(prevTimer);
      item.classList.remove('is-popped');
      void item.offsetWidth;
      item.classList.add('is-popped');
      const t = window.setTimeout(() => {
        item.classList.remove('is-popped');
        wavePopTimers.delete(item);
      }, holdMs);
      wavePopTimers.set(item, t);
      if (index < 6 && index % 2 === 0) {
        playPianoStroke(item, { minGapMs: 85, gainScale: 0.78 });
      }
    }, 40 + index * stepMs),
  );
  manualWaveTimers.set(groupEl, scheduled);
}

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
      if (event.pointerType === 'touch') return;
      const item = event.target?.closest?.(ITEM_SELECTOR);
      if (item && item !== lastGlided) {
        lastGlided = item;
        popItem(item, 620);
      } else if (!item) {
        lastGlided = null;
      }
    };

    let touchRaf = 0;
    const onTouchMove = (event) => {
      const touch = event.touches[0];
      if (!touch || touchRaf) return;
      const x = touch.clientX;
      const y = touch.clientY;
      touchRaf = window.requestAnimationFrame(() => {
        touchRaf = 0;
        const target = document.elementFromPoint(x, y);
        const item = target?.closest?.(ITEM_SELECTOR);
        if (item && item !== lastGlided) {
          lastGlided = item;
          popItem(item, 640);
        } else if (!item) {
          lastGlided = null;
        }
      });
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

      const observeGroup = (group) => {
        if (!observedGroups.has(group)) {
          observedGroups.add(group);
          observer.observe(group);
        }
      };

      const observedGroups = new WeakSet();
      document.querySelectorAll(GROUP_SELECTOR).forEach(observeGroup);

      const mutationRoot = document.getElementById('main') || document.body;
      let mutationObserver = null;
      if (typeof MutationObserver !== 'undefined' && mutationRoot) {
        mutationObserver = new MutationObserver((mutations) => {
          for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
              if (!(node instanceof Element)) continue;
              if (node.matches(GROUP_SELECTOR)) observeGroup(node);
              node.querySelectorAll?.(GROUP_SELECTOR).forEach(observeGroup);
            }
          }
        });
        mutationObserver.observe(mutationRoot, { childList: true, subtree: true });
      }

      return () => {
        window.removeEventListener('scroll', onScroll);
        document.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('touchmove', onTouchMove);
        observer.disconnect();
        if (mutationObserver) mutationObserver.disconnect();
        timers.forEach((t) => window.clearTimeout(t));
        groupWaveTimers.forEach((list) => list.forEach((id) => window.clearTimeout(id)));
      };
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('touchmove', onTouchMove);
      timers.forEach((t) => window.clearTimeout(t));
      groupWaveTimers.forEach((list) => list.forEach((id) => window.clearTimeout(id)));
    };
  }, []);
}

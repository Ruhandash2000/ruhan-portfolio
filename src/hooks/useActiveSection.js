/* Tracks which page section is in view via IntersectionObserver (zero scroll-time layout reads) */
import { useEffect, useState } from 'react';

export function useActiveSection(sectionIds) {
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const visibleRatios = new Map();
    const heroEl = document.getElementById('home');

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleRatios.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleRatios.delete(entry.target.id);
          }
        });

        let bestId = '';
        let bestRatio = -1;
        for (const id of sectionIds) {
          const ratio = visibleRatios.get(id);
          if (ratio !== undefined && ratio >= bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveSection(bestId);
        }
      },
      { rootMargin: '-34% 0px -56% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    const heroObserver = heroEl
      ? new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              setActiveSection('');
            }
          },
          { threshold: 0.55 },
        )
      : null;

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });
    if (heroEl && heroObserver) heroObserver.observe(heroEl);

    return () => {
      sectionObserver.disconnect();
      if (heroObserver) heroObserver.disconnect();
    };
  }, [sectionIds]);

  return activeSection;
}

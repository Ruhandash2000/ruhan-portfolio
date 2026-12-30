import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import { Reveal } from '../components/Reveal.jsx';
import { SectionHeading } from '../components/SectionHeading.jsx';
import { ToolTag } from '../components/ToolTag.jsx';
import { foundations } from '../data/portfolio.js';
import { triggerWaveForGroup } from '../hooks/useMobileWave.js';
import { isAnchorScrolling, scrollByImmediate } from '../hooks/useSmoothScroll.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

export const ToolkitSection = memo(function ToolkitSection({ syncedToolGroups }) {
  // On mobile (<=600px), all three groups start closed and only one opens at a time.
  // On desktop/tablet, CSS keeps all group bodies always visible.
  const [openGroup, setOpenGroup] = useState('');
  const [pulsingGroup, setPulsingGroup] = useState('');

  const sectionRef = useRef(null);
  const cardRefs = useRef(new Map());
  const pulseTimerRef = useRef(0);
  const scrollCompRef = useRef(null);
  const openGroupRef = useRef(openGroup);
  openGroupRef.current = openGroup;

  useEffect(() => () => {
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
  }, []);

  // Scroll compensation when collapsing while the section is above the viewport (Safari-safe)
  useLayoutEffect(() => {
    const comp = scrollCompRef.current;
    const section = sectionRef.current;
    if (!comp || !section) return;
    scrollCompRef.current = null;
    const heightDelta = comp.heightBefore - section.offsetHeight;
    const alreadyShifted = comp.scrollYBefore - window.scrollY;
    const remaining = heightDelta - alreadyShifted;
    if (Math.abs(remaining) > 1) {
      scrollByImmediate(-remaining);
    }
  }, [openGroup]);

  // Auto-collapse on mobile when whole section leaves viewport AND scrolling is idle for 150ms
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return undefined;
    const mobileQuery = window.matchMedia('(max-width: 600px)');

    let isOutOfView = false;
    let idleTimer = 0;

    const tryCollapse = () => {
      idleTimer = 0;
      if (!mobileQuery.matches || !isOutOfView || !openGroupRef.current) return;
      if (isAnchorScrolling()) return;

      const rect = section.getBoundingClientRect();
      if (rect.bottom <= 0) {
        scrollCompRef.current = {
          heightBefore: section.offsetHeight,
          scrollYBefore: window.scrollY,
        };
      }
      setOpenGroup('');
    };

    const scheduleCollapse = () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      if (!isOutOfView || !openGroupRef.current || !mobileQuery.matches) return;
      idleTimer = window.setTimeout(tryCollapse, 150);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isOutOfView = !entry.isIntersecting;
        if (isOutOfView) {
          scheduleCollapse();
        } else if (idleTimer) {
          window.clearTimeout(idleTimer);
          idleTimer = 0;
        }
      },
      { threshold: 0 },
    );
    observer.observe(section);

    const onScroll = () => {
      if (isOutOfView) scheduleCollapse();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (idleTimer) window.clearTimeout(idleTimer);
    };
  }, []);

  const handleToggleGroup = (index) => {
    const willOpen = openGroup !== index;
    setOpenGroup(willOpen ? index : '');
    if (!willOpen) return;

    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    setPulsingGroup(index);
    pulseTimerRef.current = window.setTimeout(() => {
      pulseTimerRef.current = 0;
      setPulsingGroup('');
    }, 420);

    // Trigger wave + piano notes after the accordion body is visible (two frames)
    if (window.matchMedia('(max-width: 600px)').matches) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const cardEl = cardRefs.current.get(index);
          if (cardEl) triggerWaveForGroup(cardEl);
        });
      });
    }
  };

  return (
    <section ref={sectionRef} className="toolkit-section frame-section" id="toolkit">
      <Reveal>
        <SectionHeading
          number="02"
          eyebrow="Stack"
          title="Tools I reach for"
          accent="daily."
          summary="Languages, databases, and design tools behind my work."
        />
      </Reveal>
      <div className="tool-grid">
        {syncedToolGroups.map((group, idx) => {
          const isOpen = openGroup === group.index;
          const isPulsing = pulsingGroup === group.index;
          const panelId = `toolkit-panel-${group.index}`;
          return (
            <m.article
              ref={(el) => {
                if (el) cardRefs.current.set(group.index, el);
                else cardRefs.current.delete(group.index);
              }}
              className={`tool-card${isOpen ? ' tool-card--open' : ''}${isPulsing ? ' tool-card--pulse' : ''}`}
              key={group.index}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.55, delay: idx * 0.07, ease: EASE }}
            >
              <button
                type="button"
                className="tool-card__trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => handleToggleGroup(group.index)}
              >
                <span className="tool-card__top">
                  <span className="tool-card__num">{group.index}</span>
                  <span className="tool-card__count">{group.tools.length} tools</span>
                </span>
                <span className="tool-card__heading-row">
                  <h3>{group.title}</h3>
                  <span className="tool-card__chevron" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                </span>
              </button>
              <div id={panelId} className="tool-card__body">
                <p>{group.detail}</p>
                <div className="tag-list" aria-label={group.title + ' technologies'}>
                  {group.tools.map((tool, toolIdx) => (
                    <ToolTag key={tool} tool={tool} delay={0.04 + toolIdx * 0.03} amount={0.1} />
                  ))}
                </div>
              </div>
            </m.article>
          );
        })}
      </div>
      <Reveal delay={0.08}>
        <div className="foundation-strip">
          <span className="foundation-strip__label">CSE foundations</span>
          <ul className="foundation-list" aria-label="CSE foundations">
            {foundations.map((item, fIdx) => (
              <m.li
                key={item}
                initial={{ opacity: 0, x: -10, y: 8 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: fIdx * 0.055, ease: EASE }}
              >
                {item}
              </m.li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
});

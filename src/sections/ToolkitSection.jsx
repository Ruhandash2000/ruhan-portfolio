import { memo, useState } from 'react';
import { m } from 'motion/react';
import { Reveal } from '../components/Reveal.jsx';
import { SectionHeading } from '../components/SectionHeading.jsx';
import { ToolTag } from '../components/ToolTag.jsx';
import { foundations } from '../data/portfolio.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

export const ToolkitSection = memo(function ToolkitSection({ syncedToolGroups }) {
  // On mobile (<=600px) groups are collapsible accordions with the first group open by default.
  // On desktop/tablet CSS keeps all group bodies always visible.
  const [openGroup, setOpenGroup] = useState(syncedToolGroups[0]?.index || '01');

  return (
    <section className="toolkit-section frame-section" id="toolkit">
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
          const panelId = `toolkit-panel-${group.index}`;
          return (
            <m.article
              className={`tool-card${isOpen ? ' tool-card--open' : ''}`}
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
                onClick={() => setOpenGroup((prev) => (prev === group.index ? '' : group.index))}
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

import { memo } from 'react';
import { m } from 'motion/react';
import { Reveal } from '../components/Reveal.jsx';
import { SectionHeading } from '../components/SectionHeading.jsx';
import { ToolTag } from '../components/ToolTag.jsx';
import { foundations } from '../data/portfolio.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

export const ToolkitSection = memo(function ToolkitSection({ syncedToolGroups }) {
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
        {syncedToolGroups.map((group, idx) => (
          <m.article
            className="tool-card"
            key={group.index}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.55, delay: idx * 0.07, ease: EASE }}
          >
            <div className="tool-card__top">
              <span>{group.index}</span>
              <span className="tool-card__count">{group.tools.length} tools</span>
            </div>
            <h3>{group.title}</h3>
            <p>{group.detail}</p>
            <div className="tag-list" aria-label={group.title + ' technologies'}>
              {group.tools.map((tool, toolIdx) => (
                <ToolTag key={tool} tool={tool} delay={0.06 + toolIdx * 0.045} amount={0.15} />
              ))}
            </div>
          </m.article>
        ))}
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

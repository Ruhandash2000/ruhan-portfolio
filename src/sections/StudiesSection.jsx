import { memo } from 'react';
import { m } from 'motion/react';
import { Reveal } from '../components/Reveal.jsx';
import { SectionHeading } from '../components/SectionHeading.jsx';
import { kernelValues, studyAreas } from '../data/portfolio.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

export const StudiesSection = memo(function StudiesSection() {
  return (
    <section className="studies-section frame-section" id="studies">
      <Reveal>
        <SectionHeading
          number="04"
          eyebrow="Studies"
          title="Four years of"
          accent="computer science."
          summary="Core CSE foundations paired with Digital Image Processing as my fourth-year elective."
        />
      </Reveal>
      <div className="study-table" role="region" aria-label="Four-year CSE study areas">
        <div className="study-table__head" aria-hidden="true">
          <span>Year</span>
          <span>Focus</span>
          <span>Core subjects</span>
        </div>
        {studyAreas.map((row, idx) => (
          <m.article
            className="study-row"
            key={row.year}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT}
            transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE }}
          >
            <span className="study-year">{row.year}</span>
            <h3>{row.title}</h3>
            <p>{row.topics}</p>
          </m.article>
        ))}
      </div>
      <Reveal delay={0.08}>
        <div className="education-note">
          <span>B.Sc. Computer Science &amp; Engineering</span>
          <span>National University · Dhaka, Bangladesh</span>
        </div>
      </Reveal>
      <Reveal delay={0.1}>
        <aside className="dip-feature" aria-label="Digital Image Processing elective">
          <div className="dip-feature__head">
            <span className="dip-feature__index">Elective · 4th Year</span>
            <h3>Digital Image <em className="editorial-italic">Processing.</em></h3>
          </div>
          <div className="dip-feature__copy">
            <p>Sampling, quantization, histogram enhancement, spatial and frequency filtering, noise restoration, color models, compression, and segmentation.</p>
            <div className="dip-kernel" aria-label="3 by 3 spatial smoothing kernel">
              <span className="dip-kernel__label">3×3 SPATIAL FILTER</span>
              <div className="dip-kernel__grid">
                {kernelValues.map((cell, index) => (
                  <span key={index} className={cell.active ? 'dip-kernel__cell dip-kernel__cell--active' : 'dip-kernel__cell'}>
                    {cell.v}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </Reveal>
    </section>
  );
});

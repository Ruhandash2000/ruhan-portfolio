import { memo } from 'react';
import { m } from 'motion/react';
import { ArrowIcon } from '../components/Icons.jsx';
import { profileFacts } from '../data/portfolio.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

export const AboutSection = memo(function AboutSection() {
  return (
    <section className="intro-section frame-section" id="about">
      <m.div
        className="intro-title"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.62, ease: EASE }}
      >
        <p className="section-kicker">01 / About</p>
        <h2>Backend logic,<br />human <em className="editorial-italic">interfaces.</em></h2>
      </m.div>
      <m.div
        className="intro-copy"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.62, delay: 0.08, ease: EASE }}
      >
        <p className="intro-lead">I’m Ruhan — a Computer Science student who builds both the engine underneath and the screen in front of it.</p>
        <p>Most of my recent work went into Neo Cash AI, a solo finance and campus-operations app covering student verification, wallets, fee flows, and admin approvals. Outside of shipping web apps, I spend time in databases, systems, and image processing.</p>
        <a className="text-link" href="#studies">See my CS background <ArrowIcon /></a>
      </m.div>
      <m.dl
        className="profile-facts"
        aria-label="Overview"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.62, delay: 0.16, ease: EASE }}
      >
        {profileFacts.map((fact) => (
          <div className="profile-fact" key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </m.dl>
    </section>
  );
});

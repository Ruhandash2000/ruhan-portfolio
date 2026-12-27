import { memo } from 'react';
import { m } from 'motion/react';
import { ArrowIcon } from '../components/Icons.jsx';
import { SITE_LINKS } from '../data/portfolio.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

export const ContactSection = memo(function ContactSection() {
  return (
    <section className="contact-section frame-section" id="contact">
      <m.div
        className="contact-heading"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.62, ease: EASE }}
      >
        <p className="section-kicker">05 / Contact</p>
        <h2>Let’s <em className="editorial-italic">talk.</em></h2>
      </m.div>
      <m.div
        className="contact-copy"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.62, delay: 0.08, ease: EASE }}
      >
        <p>Looking for backend, UI/UX, or software engineering roles — or an interesting product to build.</p>
        <div className="contact-actions">
          <a className="contact-button" href={SITE_LINKS.email} aria-label="Send an email to Ruhan">Email me <ArrowIcon diagonal /></a>
          <a className="download-link" href={SITE_LINKS.resumePdf} download={SITE_LINKS.resumeDownloadName}>Download Resume <span aria-hidden="true">↓</span></a>
          <a className="download-link" href={SITE_LINKS.githubProfile} target="_blank" rel="noreferrer">GitHub <ArrowIcon diagonal /></a>
        </div>
      </m.div>
      <m.div
        className="contact-side"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT}
        transition={{ duration: 0.62, delay: 0.14, ease: EASE }}
      >
        <span><i className="status-dot status-dot--available" aria-hidden="true" /> Available for work</span>
      </m.div>
    </section>
  );
});

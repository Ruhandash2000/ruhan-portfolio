import { memo } from 'react';
import { m } from 'motion/react';
import { ArrowIcon } from '../components/Icons.jsx';

const EASE = [0.22, 1, 0.36, 1];

const HERO_PHRASES = [
  {
    phraseClass: 'hero-phrase hero-phrase--intro',
    words: [
      { className: 'hero-word hero-word--im', text: 'I’m', duration: 0.62, delay: 0.04 },
      { className: 'hero-word hero-word--name', text: 'Ruhan', duration: 0.64, delay: 0.12 },
    ],
  },
  {
    phraseClass: 'hero-phrase hero-phrase--build',
    words: [
      { className: 'hero-word hero-word--and', text: 'and I', duration: 0.64, delay: 0.2 },
      { className: 'hero-word hero-word--build', text: 'build', duration: 0.64, delay: 0.28 },
    ],
  },
  {
    phraseClass: 'hero-phrase hero-phrase--idea',
    words: [
      { className: 'hero-word hero-word--ideas', text: 'ideas', duration: 0.64, delay: 0.36 },
      { className: 'hero-word hero-word--work', text: 'into code.', duration: 0.66, delay: 0.44 },
    ],
  },
];

export const HeroSection = memo(function HeroSection({
  heroStageRef,
  spotlightRef,
  heroTitleRef,
  portraitRef,
  heroReady,
  theme,
}) {
  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <m.div
        className="hero-topline"
        initial={{ opacity: 0, y: -8 }}
        animate={heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
        transition={{ duration: 0.48, ease: EASE }}
      >
        <p><span className="status-dot" aria-hidden="true" /> B.Sc. Computer Science &amp; Engineering</p>
      </m.div>
      <div ref={heroStageRef} className="hero-stage">
        <div ref={spotlightRef} className="hero-spotlight" aria-hidden="true" />
        <span className="hero-cross hero-cross--tl" aria-hidden="true">+</span>
        <span className="hero-cross hero-cross--tr" aria-hidden="true">+</span>
        <span className="hero-cross hero-cross--bl" aria-hidden="true">+</span>
        <span className="hero-cross hero-cross--br" aria-hidden="true">+</span>
        <m.div
          className="hero-side-note hero-side-note--right"
          initial={{ opacity: 0, y: -6 }}
          animate={heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.55, delay: 0.24, ease: EASE }}
        >
          Backend Systems<br />UI/UX Design
        </m.div>

        <h1 ref={heroTitleRef} className="hero-title" id="hero-title">
          {HERO_PHRASES.map((phrase) => (
            <span key={phrase.phraseClass} className={phrase.phraseClass}>
              {phrase.words.map((word) => (
                <span key={word.className} className={`hero-word-mask ${word.className}`}>
                  <m.span
                    className="hero-word-inner"
                    initial={{ opacity: 0, y: '108%' }}
                    animate={heroReady ? { opacity: 1, y: '0%' } : { opacity: 0, y: '108%' }}
                    transition={{ duration: word.duration, delay: word.delay, ease: EASE }}
                  >
                    {word.text}
                  </m.span>
                </span>
              ))}
            </span>
          ))}
        </h1>

        <m.div
          ref={portraitRef}
          className="hero-portrait"
          initial={{ opacity: 0 }}
          animate={heroReady ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.75, delay: 0.14, ease: EASE }}
        >
          <m.picture
            className="portrait-picture"
            initial={{ scale: 0.96, y: 18 }}
            animate={heroReady ? { scale: 1, y: 0 } : { scale: 0.96, y: 18 }}
            transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
          >
            <source
              srcSet={theme === 'dark' ? '/images/hero-portrait-dark.avif' : '/images/hero-portrait.avif'}
              type="image/avif"
            />
            <source
              srcSet={theme === 'dark' ? '/images/hero-portrait-dark.webp' : '/images/hero-portrait.webp'}
              type="image/webp"
            />
            <img
              className="portrait-photo"
              src={theme === 'dark' ? '/images/hero-portrait-dark.png' : '/images/hero-portrait.png'}
              alt="Monochrome portrait of Ruhan"
              width={theme === 'dark' ? 461 : 1704}
              height={theme === 'dark' ? 541 : 2000}
              fetchPriority="high"
              decoding="async"
            />
          </m.picture>
        </m.div>
      </div>
      <m.div
        className="hero-bottomline"
        initial={{ opacity: 0, y: 10 }}
        animate={heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{ duration: 0.55, delay: 0.38, ease: EASE }}
      >
        <span className="hero-bottomline__meta">Backend · Web · Visual computing</span>
        <a className="hero-contact" href="#contact">Let’s talk <ArrowIcon diagonal /></a>
        <a className="hero-work-link" href="#work">Selected work <span aria-hidden="true">↓</span></a>
      </m.div>
    </section>
  );
});

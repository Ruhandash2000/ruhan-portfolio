import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  foundations,
  kernelValues,
  navigation,
  profileFacts,
  projects,
  SITE_LINKS,
  studyAreas,
  TOOL_BRANDS,
  toolGroups,
} from './data/portfolio.js';
import { getToolIcon } from './data/toolIcons.jsx';
import { loadGithubPortfolioSync, mergeToolGroups } from './data/githubSync.js';
import { useActiveSection } from './hooks/useActiveSection.js';
import { useMobileWave } from './hooks/useMobileWave.js';
import { usePianoHover } from './hooks/usePianoHover.js';
import { useSmoothScroll } from './hooks/useSmoothScroll.js';
import { useTheme } from './hooks/useTheme.js';
import { useWaterRipple } from './hooks/useWaterRipple.js';
import { ArrowIcon } from './components/Icons.jsx';
import { AudioControl } from './components/AudioControl.jsx';
import { LoadingScreen } from './components/LoadingScreen.jsx';
import { ProjectDemoVideo } from './components/ProjectDemoVideo.jsx';
import { ProjectRepoSpecimen } from './components/ProjectRepoSpecimen.jsx';
import { Reveal } from './components/Reveal.jsx';
import { SectionHeading } from './components/SectionHeading.jsx';
import { SiteFooter } from './components/SiteFooter.jsx';
import { SiteHeader } from './components/SiteHeader.jsx';
import { audioManager } from './utils/audioManager.js';
import { playLampSwitchSound } from './utils/lampAudio.js';

const EASE = [0.22, 1, 0.36, 1];
const VIEWPORT = { once: true, amount: 0.14 };

function App() {
  const { theme, toggleTheme } = useTheme();
  useSmoothScroll();
  useWaterRipple();
  useMobileWave();
  const [isLoading, setIsLoading] = useState(true);
  const [githubSync, setGithubSync] = useState(null);
  usePianoHover(!isLoading);
  const heroStageRef = useRef(null);
  const sectionIds = useMemo(() => navigation.map((item) => item.id), []);
  const activeSection = useActiveSection(sectionIds);
  const heroReady = !isLoading;

  useEffect(() => {
    let active = true;
    loadGithubPortfolioSync().then((data) => {
      if (active && data) setGithubSync(data);
    });
    return () => { active = false; };
  }, []);

  const syncedToolGroups = useMemo(
    () => (githubSync ? mergeToolGroups(toolGroups, githubSync.discoveredTools) : toolGroups),
    [githubSync],
  );

  const visibleProjects = useMemo(() => {
    const base = projects.slice(0, 2);
    return githubSync?.latestProject ? [...base, githubSync.latestProject] : base;
  }, [githubSync]);

  useEffect(() => {
    audioManager.setContext({ theme, isLoading });
    audioManager.unlockAndPlay();
  }, [isLoading, theme]);

  useEffect(() => {
    const tryStart = () => {
      if (!audioManager.getState().playing) {
        audioManager.unlockAndPlay();
      }
    };
    tryStart();
    window.addEventListener('click', tryStart, { passive: true });
    window.addEventListener('pointerdown', tryStart, { passive: true });
    window.addEventListener('pointerup', tryStart, { passive: true });
    window.addEventListener('touchstart', tryStart, { passive: true });
    window.addEventListener('keydown', tryStart, { passive: true });
    return () => {
      window.removeEventListener('click', tryStart);
      window.removeEventListener('pointerdown', tryStart);
      window.removeEventListener('pointerup', tryStart);
      window.removeEventListener('touchstart', tryStart);
      window.removeEventListener('keydown', tryStart);
    };
  }, []);

  const handleToggleTheme = (event) => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    playLampSwitchSound(nextTheme);
    toggleTheme(event);
  };

  useEffect(() => {
    const stage = heroStageRef.current;
    if (!stage) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    let rafId = 0;
    let targetX = 0.5;
    let targetY = 0.5;

    const commit = () => {
      rafId = 0;
      stage.style.setProperty('--mx', `${(targetX * 100).toFixed(2)}%`);
      stage.style.setProperty('--my', `${(targetY * 100).toFixed(2)}%`);
      stage.style.setProperty('--px', `${((targetX - 0.5) * 16).toFixed(2)}px`);
      stage.style.setProperty('--py', `${((targetY - 0.5) * 12).toFixed(2)}px`);
    };

    const onPointerMove = (event) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      targetY = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      if (!rafId) rafId = window.requestAnimationFrame(commit);
    };

    const onPointerLeave = () => {
      targetX = 0.5;
      targetY = 0.5;
      if (!rafId) rafId = window.requestAnimationFrame(commit);
    };

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {isLoading && (
        <LoadingScreen
          onComplete={() => {
            window.scrollTo(0, 0);
            setIsLoading(false);
          }}
        />
      )}
      <div className="site-shell">
        <a className="skip-link" href="#main">Skip to content</a>
        <SiteHeader theme={theme} onToggleTheme={handleToggleTheme} activeSection={activeSection} />

        <main id="main">
          {/* ============================================================
              00 / HERO — Main headline, portrait, and quick actions
             ============================================================ */}
          <section className="hero" id="home" aria-labelledby="hero-title">
            <motion.div
              className="hero-topline"
              initial={{ opacity: 0, y: -8 }}
              animate={heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.48, ease: EASE }}
            >
              <p><span className="status-dot" aria-hidden="true" /> B.Sc. Computer Science &amp; Engineering</p>
            </motion.div>
            <div ref={heroStageRef} className="hero-stage">
              <div className="hero-spotlight" aria-hidden="true" />
              <span className="hero-cross hero-cross--tl" aria-hidden="true">+</span>
              <span className="hero-cross hero-cross--tr" aria-hidden="true">+</span>
              <span className="hero-cross hero-cross--bl" aria-hidden="true">+</span>
              <span className="hero-cross hero-cross--br" aria-hidden="true">+</span>
              <motion.div
                className="hero-side-note hero-side-note--right"
                initial={{ opacity: 0, y: -6 }}
                animate={heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.55, delay: 0.24, ease: EASE }}
              >
                Backend Systems<br />UI/UX Design
              </motion.div>
              <h1 className="hero-title" id="hero-title">
                <span className="hero-phrase hero-phrase--intro">
                  <motion.span
                    className="hero-word hero-word--im"
                    initial={{ opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    animate={heroReady ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    transition={{ duration: 0.62, delay: 0.04, ease: EASE }}
                  >
                    I’m
                  </motion.span>
                  <motion.span
                    className="hero-word hero-word--name"
                    initial={{ opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    animate={heroReady ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    transition={{ duration: 0.64, delay: 0.12, ease: EASE }}
                  >
                    Ruhan
                  </motion.span>
                </span>
                <span className="hero-phrase hero-phrase--build">
                  <motion.span
                    className="hero-word hero-word--and"
                    initial={{ opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    animate={heroReady ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    transition={{ duration: 0.64, delay: 0.2, ease: EASE }}
                  >
                    and I
                  </motion.span>
                  <motion.span
                    className="hero-word hero-word--build"
                    initial={{ opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    animate={heroReady ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    transition={{ duration: 0.64, delay: 0.28, ease: EASE }}
                  >
                    build
                  </motion.span>
                </span>
                <span className="hero-phrase hero-phrase--idea">
                  <motion.span
                    className="hero-word hero-word--ideas"
                    initial={{ opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    animate={heroReady ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    transition={{ duration: 0.64, delay: 0.36, ease: EASE }}
                  >
                    ideas
                  </motion.span>
                  <motion.span
                    className="hero-word hero-word--work"
                    initial={{ opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    animate={heroReady ? { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' } : { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' }}
                    transition={{ duration: 0.66, delay: 0.44, ease: EASE }}
                  >
                    into code.
                  </motion.span>
                </span>
              </h1>
              <motion.div
                className="hero-portrait"
                initial={{ opacity: 0 }}
                animate={heroReady ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.75, delay: 0.14, ease: EASE }}
              >
                <motion.img
                  className="portrait-photo"
                  src={theme === 'dark' ? '/images/hero-portrait-dark.png' : '/images/hero-portrait.png'}
                  alt="Monochrome portrait of Ruhan"
                  fetchPriority="high"
                  initial={{ scale: 0.96, y: 18 }}
                  animate={heroReady ? { scale: 1, y: 0 } : { scale: 0.96, y: 18 }}
                  transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
                />
              </motion.div>
            </div>
            <motion.div
              className="hero-bottomline"
              initial={{ opacity: 0, y: 10 }}
              animate={heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: 0.55, delay: 0.38, ease: EASE }}
            >
              <span>Backend · Web · Visual computing</span>
              <a className="hero-contact" href="#contact">Let’s talk <ArrowIcon diagonal /></a>
              <a href="#work">Selected work <span aria-hidden="true">↓</span></a>
            </motion.div>
          </section>

          {/* ============================================================
              01 / ABOUT — Short bio and 3-row quick facts rail
             ============================================================ */}
          <section className="intro-section frame-section" id="about">
            <motion.div
              className="intro-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.62, ease: EASE }}
            >
              <p className="section-kicker">01 / About</p>
              <h2>Backend logic,<br />human <em className="editorial-italic">interfaces.</em></h2>
            </motion.div>
            <motion.div
              className="intro-copy"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.62, delay: 0.08, ease: EASE }}
            >
              <p className="intro-lead">I’m Ruhan — a Computer Science student who builds both the engine underneath and the screen in front of it.</p>
              <p>Most of my recent work went into Neo Cash AI, a solo finance and campus-operations app covering student verification, wallets, fee flows, and admin approvals. Outside of shipping web apps, I spend time in databases, systems, and image processing.</p>
              <a className="text-link" href="#studies">See my CS background <ArrowIcon /></a>
            </motion.div>
            <motion.dl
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
            </motion.dl>
          </section>

          {/* ============================================================
              02 / STACK — 3-column tools grid + CSE foundations strip
             ============================================================ */}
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
                <motion.article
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
                    {group.tools.map((tool, toolIdx) => {
                      const brand = TOOL_BRANDS[tool];
                      const icon = getToolIcon(tool);
                      return (
                        <motion.span
                          className={tool === 'React 19' ? 'tag tag--interactive tag--react' : 'tag tag--interactive'}
                          key={tool}
                          style={brand ? { '--tag-bg': brand.bg, '--tag-fg': brand.fg } : undefined}
                          initial={{ opacity: 0, x: -8, y: 8 }}
                          whileInView={{ opacity: 1, x: 0, y: 0 }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{ duration: 0.38, delay: 0.06 + toolIdx * 0.045, ease: EASE }}
                        >
                          <span className="tag__sheen" aria-hidden="true" />
                          {icon && <span className="tag__icon" aria-hidden="true">{icon}</span>}
                          <span className="tag__label">{tool}</span>
                        </motion.span>
                      );
                    })}
                  </div>
                </motion.article>
              ))}
            </div>
            <Reveal delay={0.08}>
              <div className="foundation-strip">
                <span className="foundation-strip__label">CSE foundations</span>
                <ul className="foundation-list" aria-label="CSE foundations">
                  {foundations.map((item, fIdx) => (
                    <motion.li
                      key={item}
                      initial={{ opacity: 0, x: -10, y: 8 }}
                      whileInView={{ opacity: 1, x: 0, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, delay: fIdx * 0.055, ease: EASE }}
                    >
                      {item}
                    </motion.li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </section>

          {/* ============================================================
              03 / WORK — Project 01 (Morph video) & Project 02 (Walkthrough video)
             ============================================================ */}
          <section className="work-section frame-section" id="work">
            <Reveal>
              <SectionHeading
                number="03"
                eyebrow="Work"
                title="Selected"
                accent="projects."
                summary="Two builds I’ve designed, engineered, and shipped from scratch."
              />
            </Reveal>
            <div className={visibleProjects.length === 3 ? 'project-grid project-grid--three' : 'project-grid'}>
              {visibleProjects.map((project, idx) => (
                <motion.article
                  className="project-card"
                  key={project.index}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT}
                  transition={{ duration: 0.62, delay: idx * 0.1, ease: EASE }}
                >
                  {project.index === '01' ? (
                    <ProjectDemoVideo />
                  ) : project.index === '02' ? (
                    <ProjectDemoVideo
                      index="02"
                      src="/videos/portfolio-demo.mp4"
                      poster="/images/portfolio-demo-poster.png"
                      ariaLabel="Personal Portfolio day and night mode animated walkthrough"
                      playLabel="Play demo ▶"
                      pauseLabel="Pause demo ❚❚"
                      playAriaLabel="Play Personal Portfolio walkthrough video"
                      pauseAriaLabel="Pause Personal Portfolio walkthrough video"
                    />
                  ) : (
                    <ProjectRepoSpecimen project={project} />
                  )}
                  <div className="project-info">
                    <div className="project-info__meta"><span>{project.type}</span><span>{project.index} / 0{visibleProjects.length}</span></div>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                    {project.note && <p className="project-note">{project.note}</p>}
                    <div className="project-stack" aria-label={project.title + ' technologies'}>
                      {project.stack.map((tool, toolIdx) => {
                        const brand = TOOL_BRANDS[tool];
                        const icon = getToolIcon(tool);
                        return (
                          <motion.span
                            className={tool === 'React 19' ? 'tag tag--interactive tag--react' : 'tag tag--interactive'}
                            key={tool}
                            style={brand ? { '--tag-bg': brand.bg, '--tag-fg': brand.fg } : undefined}
                            initial={{ opacity: 0, x: -8, y: 8 }}
                            whileInView={{ opacity: 1, x: 0, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.38, delay: 0.06 + toolIdx * 0.05, ease: EASE }}
                          >
                            <span className="tag__sheen" aria-hidden="true" />
                            {icon && <span className="tag__icon" aria-hidden="true">{icon}</span>}
                            <span className="tag__label">{tool}</span>
                          </motion.span>
                        );
                      })}
                    </div>
                    {project.href && (
                      <a className="project-link" href={project.href} target="_blank" rel="noreferrer">
                        View GitHub repository <ArrowIcon diagonal />
                      </a>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </section>

          {/* ============================================================
              04 / STUDIES — 4-year curriculum table & DIP elective card
             ============================================================ */}
          <section className="studies-section frame-section" id="studies">
            <Reveal>
              <SectionHeading
                number="04"
                eyebrow="Studies"
                title="Four years of"
                accent="computer science."
                summary="Core foundations across software, systems, and visual computing."
              />
            </Reveal>
            <div className="study-table">
              <div className="study-table__head"><span>YEAR</span><span>FOCUS</span><span>SELECTED TOPICS</span></div>
              {studyAreas.map((area, idx) => (
                <motion.article
                  className="study-row"
                  key={area.year}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT}
                  transition={{ duration: 0.5, delay: idx * 0.05, ease: EASE }}
                >
                  <span className="study-year">{area.year}</span>
                  <h3>{area.title}</h3>
                  <p>{area.topics}</p>
                </motion.article>
              ))}
            </div>
            <Reveal delay={0.08}>
              <div className="education-note">
                <strong>B.Sc. Engineering from Dhaka City College</strong>
              </div>
            </Reveal>
            <Reveal delay={0.12}>
              <div className="dip-feature">
                <div className="dip-feature__title">
                  <p className="section-kicker">04 / Elective</p>
                  <h3>Digital Image<br /><em className="editorial-italic">Processing.</em></h3>
                </div>
                <div className="dip-feature__copy">
                  <div className="dip-feature__index">4TH YEAR · THEORY &amp; LAB</div>
                  <p>Spatial and frequency filtering, histogram enhancement, restoration, color models, compression, and segmentation.</p>
                  <div className="dip-kernel" aria-hidden="true">
                    <span className="dip-kernel__label">3×3 LAPLACIAN KERNEL</span>
                    <div className="dip-kernel__grid">
                      {kernelValues.map((cell, i) => (
                        <span className={cell.active ? 'dip-kernel__cell dip-kernel__cell--active' : 'dip-kernel__cell'} key={i}>
                          {cell.v}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>

          {/* ============================================================
              05 / CONTACT — Email, Resume download, and GitHub links
             ============================================================ */}
          <section className="contact-section frame-section" id="contact">
            <motion.div
              className="contact-heading"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.62, ease: EASE }}
            >
              <p className="section-kicker">05 / Contact</p>
              <h2>Let’s <em className="editorial-italic">talk.</em></h2>
            </motion.div>
            <motion.div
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
            </motion.div>
            <motion.div
              className="contact-side"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.62, delay: 0.14, ease: EASE }}
            >
              <span><i className="status-dot status-dot--available" aria-hidden="true" /> Available for work</span>
            </motion.div>
          </section>
        </main>

        <SiteFooter />
        <AudioControl />
      </div>
    </MotionConfig>
  );
}

export default App;

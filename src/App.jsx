import { useEffect, useRef, useState } from 'react';

const navigation = [
  { label: 'About', href: '#about', id: 'about' },
  { label: 'Stack', href: '#toolkit', id: 'toolkit' },
  { label: 'Work', href: '#work', id: 'work' },
  { label: 'Studies', href: '#studies', id: 'studies' },
  { label: 'Contact', href: '#contact', id: 'contact' },
];

const profileFacts = [
  { label: 'Focus', value: 'Backend · UI/UX' },
  { label: 'Degree', value: 'B.Sc. Computer Science & Engineering' },
  { label: 'Location', value: 'Dhaka, Bangladesh' },
];

const toolGroups = [
  {
    index: '01',
    title: 'Languages & data',
    detail: 'Core languages and relational databases',
    tools: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'SQL', 'PostgreSQL', 'MySQL', 'SQLite'],
  },
  {
    index: '02',
    title: 'Web & backend',
    detail: 'App architecture, auth, storage, and interfaces',
    tools: ['React 19', 'TanStack Start/Router', 'React Query', 'Vite', 'Supabase', 'HTML5', 'CSS3', 'Tailwind CSS', 'Radix UI'],
  },
  {
    index: '03',
    title: 'Tooling & design',
    detail: 'Containers, version control, and visual craft',
    tools: ['Docker Desktop', 'Git', 'GitHub', 'Figma', 'Canva', 'Adobe Lightroom', 'Adobe Premiere Pro'],
  },
];

const foundations = [
  'Data structures',
  'Algorithms',
  'Databases',
  'Operating systems',
  'Computer networking',
  'Artificial intelligence',
  'Digital Image Processing',
];

const studyAreas = [
  {
    year: '01',
    title: 'Programming foundations',
    topics: 'C · Digital systems · Discrete mathematics · Calculus · Linear algebra',
  },
  {
    year: '02',
    title: 'Data & software design',
    topics: 'Data structures · Algorithms · OOP · Databases · Computer architecture',
  },
  {
    year: '03',
    title: 'Systems & networks',
    topics: 'Operating systems · Networking · Software engineering · Embedded systems',
  },
  {
    year: '04',
    title: 'Intelligence & visual computing',
    topics: 'AI · Compilers · Graphics · Security · Digital Image Processing elective',
  },
];

const projects = [
  {
    index: '01',
    type: 'SOLO PROJECT · SEP 2025 – PRESENT',
    title: 'Neo Cash AI',
    description:
      'A cashless campus finance app built solo — handling student admission checks, admin approvals, role-based access, wallets, fee workflows, and partial-payment tracking.',
    note: 'The in-app AI help chat is currently a prototype; live model integration is next.',
    stack: ['React 19', 'TypeScript', 'TanStack Start/Router', 'Supabase', 'React Query', 'Figma'],
    href: 'https://github.com/Ruhandash2000/neo-cash-clone',
  },
  {
    index: '02',
    type: 'PERSONAL BUILD',
    title: 'Personal Portfolio',
    description:
      'This site — designed and coded from scratch in React 19 and custom CSS with a monochrome editorial grid, lamp-switched day/night themes, and responsive layouts.',
    stack: ['React 19', 'JavaScript', 'Vite 6', 'HTML5', 'CSS3'],
    href: 'https://github.com/Ruhandash2000/ruhan-portfolio',
  },
];

const kernelValues = [
  { v: '0', active: false },
  { v: '-1', active: false },
  { v: '0', active: false },
  { v: '-1', active: false },
  { v: '+4', active: true },
  { v: '-1', active: false },
  { v: '0', active: false },
  { v: '-1', active: false },
  { v: '0', active: false },
];

function ArrowIcon({ diagonal = false }) {
  return (
    <svg
      aria-hidden="true"
      className={diagonal ? 'arrow-icon arrow-icon--diagonal' : 'arrow-icon'}
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M3.5 10h12M10 4.5l5.5 5.5-5.5 5.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function BrandMark({ className = '' }) {
  return <span className={className ? 'brand-mark ' + className : 'brand-mark'} aria-hidden="true" />;
}

function LampToggle({ theme, onToggle }) {
  const isDay = theme === 'light';

  return (
    <button
      type="button"
      className={isDay ? 'lamp-toggle lamp-toggle--on' : 'lamp-toggle lamp-toggle--off'}
      onClick={onToggle}
      aria-pressed={!isDay}
      aria-label={isDay ? 'Lamp is on (Day mode). Switch to Night mode' : 'Lamp is off (Night mode). Switch to Day mode'}
      title={isDay ? 'Turn lamp off (Night mode)' : 'Turn lamp on (Day mode)'}
    >
      <span className="lamp-toggle__icon" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none">
          <line x1="14" y1="1.5" x2="14" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.5 14.5C8.5 10.6 10.9 7.5 14 7.5C17.1 7.5 19.5 10.6 19.5 14.5H8.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className="lamp-shade" />
          <line x1="18.2" y1="14.5" x2="18.2" y2="19.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" className="lamp-cord" />
          <circle cx="18.2" cy="20.4" r="1.2" fill="currentColor" className="lamp-cord" />
          <path d="M11.6 14.5C11.6 16.2 12.6 17.4 14 17.4C15.4 17.4 16.4 16.2 16.4 14.5" stroke="currentColor" strokeWidth="1.4" className="lamp-bulb" />
          <g className="lamp-rays" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <line x1="14" y1="20.5" x2="14" y2="24" />
            <line x1="9.4" y1="19.2" x2="7.4" y2="21.8" />
            <line x1="18.6" y1="19.2" x2="20.6" y2="21.8" />
          </g>
        </svg>
      </span>
      <span className="lamp-toggle__label">{isDay ? 'Day' : 'Night'}</span>
    </button>
  );
}

function SiteHeader({ theme, onToggleTheme, activeSection }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Ruhan, home" onClick={closeMenu}>
          <BrandMark className="brand-mark--header" />
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={activeSection === item.id ? 'nav-link nav-link--active' : 'nav-link'}
              aria-current={activeSection === item.id ? 'location' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-controls">
          <LampToggle theme={theme} onToggle={onToggleTheme} />
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span>{menuOpen ? 'Close' : 'Menu'}</span>
            <span className={menuOpen ? 'menu-glyph menu-glyph--open' : 'menu-glyph'} aria-hidden="true"><i /><i /></span>
          </button>
        </div>
        {menuOpen && (
          <nav className="mobile-nav" id="mobile-menu" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={activeSection === item.id ? 'mobile-nav__link mobile-nav__link--active' : 'mobile-nav__link'}
                onClick={closeMenu}
              >
                {item.label}
                <ArrowIcon diagonal />
              </a>
            ))}
          </nav>
        )}
      </header>
      {menuOpen && <div className="mobile-backdrop" aria-hidden="true" onClick={closeMenu} />}
    </>
  );
}

function ProjectDemoVideo() {
  const videoRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      video.pause();
      setIsPaused(true);
    } else {
      video.play().catch(() => {
        setIsPaused(true);
      });
    }
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPaused(false)).catch(() => {});
    } else {
      video.pause();
      setIsPaused(true);
    }
  };

  return (
    <div className="project-art project-art--video">
      <span className="project-art__index" aria-hidden="true">01</span>
      <video
        ref={videoRef}
        className="project-video"
        src="/videos/neo-cash-ai-demo.mp4"
        poster="/images/neo-cash-ai-poster.png"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-label="Neo Cash AI animated presentation walkthrough"
      />
      <button
        type="button"
        className="project-art__control"
        onClick={togglePlayback}
        aria-pressed={isPaused}
        aria-label={isPaused ? 'Play Neo Cash AI presentation animation' : 'Pause Neo Cash AI presentation animation'}
      >
        {isPaused ? 'Play deck ▶' : 'Pause deck ❚❚'}
      </button>
    </div>
  );
}

function PortfolioSpecimen() {
  return (
    <div className="project-art project-art--specimen" aria-hidden="true">
      <span className="project-art__index">02</span>
      <div className="specimen-sheet">
        <div className="specimen-sheet__top">
          <BrandMark className="brand-mark--specimen" />
          <div className="specimen-dots"><i /><i /><i /></div>
        </div>
        <div className="specimen-sheet__grid">
          <div className="specimen-cell specimen-cell--type">
            <span>EDITORIAL SYSTEM</span>
            <strong>Monochrome<br /><em>Craft.</em></strong>
          </div>
          <div className="specimen-cell specimen-cell--meta">
            <span>REACT 19</span>
            <span>VITE 6</span>
            <span>DAY / NIGHT</span>
          </div>
        </div>
      </div>
      <span className="project-art__label">Design system</span>
    </div>
  );
}

function SectionHeading({ number, eyebrow, title, accent, summary }) {
  return (
    <div className="section-heading">
      <div className="section-heading__meta">
        <span>{number}</span>
        <span className="meta-sep" aria-hidden="true">/</span>
        <span>{eyebrow}</span>
      </div>
      <div className="section-heading__main">
        <h2>
          {title}
          {accent && <> <em className="editorial-italic">{accent}</em></>}
        </h2>
        {summary && <p>{summary}</p>}
      </div>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('ruhan-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('ruhan-theme', theme);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#111210' : '#f4f4f0');
    }
  }, [theme]);

  useEffect(() => {
    const sectionIds = navigation.map((item) => item.id);
    const updateActive = () => {
      if (window.scrollY < 180) {
        setActiveSection('');
        return;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40) {
        setActiveSection('contact');
        return;
      }
      const triggerY = window.scrollY + window.innerHeight * 0.34;
      let current = '';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= triggerY) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader theme={theme} onToggleTheme={toggleTheme} activeSection={activeSection} />

      <main id="main">
        <section className="hero" id="home" aria-labelledby="hero-title">
          <div className="hero-topline">
            <p><span className="status-dot" aria-hidden="true" /> B.Sc. Computer Science &amp; Engineering</p>
            <p className="hero-topline__meta">
              <span>Backend · UI/UX</span>
              <span className="meta-dot" aria-hidden="true">·</span>
              <span>Dhaka, Bangladesh</span>
            </p>
          </div>
          <div className="hero-stage">
            <div className="hero-side-note hero-side-note--left">Backend Systems<br />UI/UX Design</div>
            <h1 className="hero-title" id="hero-title">
              <span className="hero-phrase hero-phrase--intro">
                <span className="hero-word hero-word--im">I’m</span>
                <span className="hero-word hero-word--name">Ruhan</span>
              </span>
              <span className="hero-phrase hero-phrase--build">
                <span className="hero-word hero-word--and">and I</span>
                <span className="hero-word hero-word--build">build</span>
              </span>
              <span className="hero-phrase hero-phrase--idea">
                <span className="hero-word hero-word--ideas">ideas</span>
                <span className="hero-word hero-word--work">into code.</span>
              </span>
            </h1>
            <div className="hero-portrait">
              <img
                className="portrait-photo"
                src={theme === 'dark' ? '/images/hero-portrait-dark.png' : '/images/hero-portrait.png'}
                alt="Monochrome portrait of Ruhan"
              />
            </div>
          </div>
          <div className="hero-bottomline">
            <span>Backend · Web · Visual computing</span>
            <a className="hero-contact" href="#contact">Let’s talk <ArrowIcon diagonal /></a>
            <a href="#work">Selected work <span aria-hidden="true">↓</span></a>
          </div>
        </section>

        <section className="intro-section frame-section" id="about">
          <div className="intro-title">
            <p className="section-kicker">01 / About</p>
            <h2>Backend logic,<br />human <em className="editorial-italic">interfaces.</em></h2>
          </div>
          <div className="intro-copy">
            <p className="intro-lead">I’m Ruhan — a Computer Science student who builds both the engine underneath and the screen in front of it.</p>
            <p>Most of my recent work went into Neo Cash AI, a solo finance and campus-operations app covering student verification, wallets, fee flows, and admin approvals. Outside of shipping web apps, I spend time in databases, systems, and image processing.</p>
            <a className="text-link" href="#studies">See my CS background <ArrowIcon /></a>
          </div>
          <dl className="profile-facts" aria-label="Overview">
            {profileFacts.map((fact) => (
              <div className="profile-fact" key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="toolkit-section frame-section" id="toolkit">
          <SectionHeading
            number="02"
            eyebrow="Stack"
            title="Tools I reach for"
            accent="daily."
            summary="Languages, databases, and design tools behind my work."
          />
          <div className="tool-grid">
            {toolGroups.map((group) => (
              <article className="tool-card" key={group.index}>
                <div className="tool-card__top">
                  <span>{group.index}</span>
                  <span className="tool-card__count">{group.tools.length} tools</span>
                </div>
                <h3>{group.title}</h3>
                <p>{group.detail}</p>
                <div className="tag-list" aria-label={group.title + ' technologies'}>
                  {group.tools.map((tool) => <span className="tag" key={tool}>{tool}</span>)}
                </div>
              </article>
            ))}
          </div>
          <div className="foundation-strip">
            <span className="foundation-strip__label">CSE foundations</span>
            <ul className="foundation-list" aria-label="CSE foundations">
              {foundations.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        </section>

        <section className="work-section frame-section" id="work">
          <SectionHeading
            number="03"
            eyebrow="Work"
            title="Selected"
            accent="projects."
            summary="Two builds I’ve designed, engineered, and shipped from scratch."
          />
          <div className="project-grid">
            {projects.map((project) => (
              <article className="project-card" key={project.index}>
                {project.index === '01' ? <ProjectDemoVideo /> : <PortfolioSpecimen />}
                <div className="project-info">
                  <div className="project-info__meta"><span>{project.type}</span><span>{project.index} / 02</span></div>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  {project.note && <p className="project-note">{project.note}</p>}
                  <div className="project-stack" aria-label={project.title + ' technologies'}>
                    {project.stack.map((tool) => <span className="tag" key={tool}>{tool}</span>)}
                  </div>
                  {project.href && (
                    <a className="project-link" href={project.href} target="_blank" rel="noreferrer">
                      View GitHub repository <ArrowIcon diagonal />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="studies-section frame-section" id="studies">
          <SectionHeading
            number="04"
            eyebrow="Studies"
            title="Four years of"
            accent="computer science."
            summary="Core foundations across software, systems, and visual computing."
          />
          <div className="study-table">
            <div className="study-table__head"><span>YEAR</span><span>FOCUS</span><span>SELECTED TOPICS</span></div>
            {studyAreas.map((area) => (
              <article className="study-row" key={area.year}>
                <span className="study-year">{area.year}</span>
                <h3>{area.title}</h3>
                <p>{area.topics}</p>
              </article>
            ))}
          </div>
          <div className="education-note">
            <strong>B.Sc. Engineering from Dhaka City College</strong>
          </div>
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
        </section>

        <section className="contact-section frame-section" id="contact">
          <div className="contact-heading">
            <p className="section-kicker">05 / Contact</p>
            <h2>Let’s <em className="editorial-italic">talk.</em></h2>
          </div>
          <div className="contact-copy">
            <p>Looking for backend, UI/UX, or software engineering roles — or an interesting product to build.</p>
            <div className="contact-actions">
              <a className="contact-button" href="mailto:Ruhandashdibya.ed@gmail.com" aria-label="Send an email to Ruhan">Email me <ArrowIcon diagonal /></a>
              <a className="download-link" href="/documents/Ruhan_Dash_Dibya_Resume.pdf" download="Ruhan_Dash_Dibya_Resume.pdf">Download Resume <span aria-hidden="true">↓</span></a>
              <a className="download-link" href="https://github.com/Ruhandash2000" target="_blank" rel="noreferrer">GitHub <ArrowIcon diagonal /></a>
            </div>
          </div>
          <div className="contact-side">
            <span><i className="status-dot" aria-hidden="true" /> Open to work</span>
            <p>Dhaka, Bangladesh</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <a className="footer-brand" href="#home" aria-label="Ruhan, back to top">
            <BrandMark className="brand-mark--footer" />
          </a>
          <span>B.Sc. Computer Science &amp; Engineering</span>
          <a href="#home">Back to top ↑</a>
        </div>
        <div className="footer-bottom">
          <span className="footer-copyright">
            © 2026 <BrandMark className="brand-mark--copy" />
          </span>
          <span>Dhaka, Bangladesh</span>
        </div>
      </footer>
    </div>
  );
}

export default App;

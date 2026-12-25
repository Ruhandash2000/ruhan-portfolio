/* Sticky top bar: monogram home link, desktop nav, Day/Night lamp switch, and mobile drawer */
import { useEffect, useRef, useState } from 'react';
import { navigation } from '../data/portfolio.js';
import { ArrowIcon, BrandMark } from './Icons.jsx';
import { LampToggle } from './LampToggle.jsx';

export function SiteHeader({ theme, onToggleTheme, activeSection }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const progressBarRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    let maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    let rafId = 0;

    const commitProgress = () => {
      rafId = 0;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(commitProgress);
    };

    const onResize = () => {
      maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      onScroll();
    };

    commitProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const desktopQuery = window.matchMedia('(min-width: 601px)');
    const onViewportChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    desktopQuery.addEventListener('change', onViewportChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      desktopQuery.removeEventListener('change', onViewportChange);
    };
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
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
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
                aria-current={activeSection === item.id ? 'location' : undefined}
                onClick={closeMenu}
              >
                {item.label}
                <ArrowIcon diagonal />
              </a>
            ))}
          </nav>
        )}
        <span ref={progressBarRef} className="header-scroll-progress" aria-hidden="true" />
      </header>
      {menuOpen && <div className="mobile-backdrop" aria-hidden="true" onClick={closeMenu} />}
    </>
  );
}

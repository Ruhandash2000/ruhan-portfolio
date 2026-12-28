/* Sticky top bar: monogram home link, desktop nav, Day/Night lamp switch, and mobile drawer */
import { useEffect, useRef, useState } from 'react';
import { navigation } from '../data/portfolio.js';
import { setLenisPaused, subscribeLenisScroll } from '../hooks/useSmoothScroll.js';
import { AudioControl } from './AudioControl.jsx';
import { ArrowIcon, BrandMark } from './Icons.jsx';
import { LampToggle } from './LampToggle.jsx';

export function SiteHeader({ theme, onToggleTheme, activeSection }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const progressBarRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    let maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    let currentScroll = window.scrollY;
    let rafId = 0;

    const commitProgress = () => {
      rafId = 0;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, currentScroll / maxScroll)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const scheduleCommit = (scrollPos) => {
      currentScroll = scrollPos;
      if (!rafId) rafId = window.requestAnimationFrame(commitProgress);
    };

    const refreshBounds = () => {
      maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      scheduleCommit(window.scrollY);
    };

    commitProgress();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const unsubscribeLenis = reducedMotion ? null : subscribeLenisScroll(scheduleCommit);
    const onNativeScroll = () => scheduleCommit(window.scrollY);
    if (reducedMotion) {
      window.addEventListener('scroll', onNativeScroll, { passive: true });
    }

    let bodyObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      bodyObserver = new ResizeObserver(refreshBounds);
      bodyObserver.observe(document.body);
    }
    window.addEventListener('resize', refreshBounds, { passive: true });

    return () => {
      if (unsubscribeLenis) unsubscribeLenis();
      if (reducedMotion) window.removeEventListener('scroll', onNativeScroll);
      if (bodyObserver) bodyObserver.disconnect();
      window.removeEventListener('resize', refreshBounds);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    setLenisPaused('mobile-menu', menuOpen);
    document.documentElement.dataset.menuOpen = menuOpen ? 'true' : 'false';
    return () => {
      setLenisPaused('mobile-menu', false);
      document.documentElement.dataset.menuOpen = 'false';
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const bgTargets = [
      document.getElementById('main'),
      document.querySelector('.site-footer'),
      document.querySelector('.audio-dock'),
    ].filter(Boolean);
    bgTargets.forEach((el) => {
      el.inert = true;
    });

    const menuEl = mobileMenuRef.current;
    const firstLink = menuEl?.querySelector('a, button');
    firstLink?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key === 'Tab' && menuEl) {
        const focusables = [
          menuButtonRef.current,
          ...Array.from(menuEl.querySelectorAll('a[href], button:not([disabled])')),
        ].filter(Boolean);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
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
      bgTargets.forEach((el) => {
        el.inert = false;
      });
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
          <AudioControl menuOpen={menuOpen} />
          <button
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => {
              setMenuOpen((open) => {
                if (open) menuButtonRef.current?.focus();
                return !open;
              });
            }}
          >
            <span>{menuOpen ? 'Close' : 'Menu'}</span>
            <span className={menuOpen ? 'menu-glyph menu-glyph--open' : 'menu-glyph'} aria-hidden="true"><i /><i /></span>
          </button>
        </div>
        {menuOpen && (
          <nav ref={mobileMenuRef} className="mobile-nav" id="mobile-menu" aria-label="Mobile navigation">
            {navigation.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                className={activeSection === item.id ? 'mobile-nav__link mobile-nav__link--active' : 'mobile-nav__link'}
                aria-current={activeSection === item.id ? 'location' : undefined}
                onClick={closeMenu}
              >
                <span className="mobile-nav__item">
                  <span className="mobile-nav__num" aria-hidden="true">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="mobile-nav__label">{item.label}</span>
                </span>
                <ArrowIcon diagonal />
              </a>
            ))}
          </nav>
        )}
        <span ref={progressBarRef} className="header-scroll-progress" aria-hidden="true" />
      </header>
      {menuOpen && (
        <div
          className="mobile-backdrop"
          aria-hidden="true"
          onClick={() => {
            closeMenu();
            menuButtonRef.current?.focus();
          }}
        />
      )}
    </>
  );
}

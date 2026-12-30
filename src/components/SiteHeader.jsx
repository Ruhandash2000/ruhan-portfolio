/* Sticky top bar: monogram home link, desktop nav, Day/Night lamp switch, audio control, and mobile drawer */
import { useCallback, useEffect, useRef, useState } from 'react';
import { navigation, SITE_LINKS } from '../data/portfolio.js';
import { setLenisPaused, subscribeLenisScroll } from '../hooks/useSmoothScroll.js';
import { AudioControl } from './AudioControl.jsx';
import { ArrowIcon, BrandMark } from './Icons.jsx';
import { LampToggle } from './LampToggle.jsx';

const MENU_EXIT_MS = 160;

export function SiteHeader({ theme, onToggleTheme, activeSection }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);
  const [audioExpanded, setAudioExpanded] = useState(false);
  const [pressedHref, setPressedHref] = useState(null);
  const menuButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const progressBarRef = useRef(null);
  const closeTimerRef = useRef(0);
  const audioExpandedRef = useRef(audioExpanded);
  audioExpandedRef.current = audioExpanded;

  const finishCloseMenu = useCallback((returnFocus = false) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = 0;
    }
    setMenuOpen(false);
    setMenuClosing(false);
    setAudioExpanded(false);
    setPressedHref(null);
    if (returnFocus) {
      window.requestAnimationFrame(() => menuButtonRef.current?.focus());
    }
  }, []);

  const closeMenu = useCallback((returnFocus = false) => {
    if (!menuOpen || closeTimerRef.current) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finishCloseMenu(returnFocus);
      return;
    }
    setMenuClosing(true);
    setAudioExpanded(false);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = 0;
      finishCloseMenu(returnFocus);
    }, MENU_EXIT_MS);
  }, [finishCloseMenu, menuOpen]);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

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

    // Audio control stays visible AND usable while the menu is open (NOT inert)
    const bgTargets = [
      document.getElementById('main'),
      document.querySelector('.site-footer'),
    ].filter(Boolean);
    bgTargets.forEach((el) => {
      el.inert = true;
    });

    const menuEl = mobileMenuRef.current;
    const firstLink = menuEl?.querySelector('a, button');
    firstLink?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (audioExpandedRef.current) {
          setAudioExpanded(false);
          document.querySelector('.audio-dock__expand')?.focus();
          return;
        }
        closeMenu(true);
        return;
      }
      if (event.key === 'Tab' && menuEl) {
        const audioControls = Array.from(
          document.querySelectorAll('.audio-dock button, .audio-dock input[tabindex="0"]'),
        );
        const menuLinks = Array.from(menuEl.querySelectorAll('a[href], button:not([disabled])'));
        const focusables = [
          ...audioControls,
          menuButtonRef.current,
          ...menuLinks,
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
      if (event.matches) finishCloseMenu(false);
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
  }, [closeMenu, finishCloseMenu, menuOpen]);

  const clearPressed = () => setPressedHref(null);

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Ruhan, home" onClick={() => closeMenu(false)}>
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
          <AudioControl
            menuOpen={menuOpen}
            expanded={audioExpanded}
            onExpandedChange={setAudioExpanded}
          />
          <button
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => {
              if (menuOpen) {
                closeMenu(true);
              } else {
                setMenuClosing(false);
                setMenuOpen(true);
              }
            }}
          >
            <span>{menuOpen ? 'Close' : 'Menu'}</span>
            <span className={menuOpen ? 'menu-glyph menu-glyph--open' : 'menu-glyph'} aria-hidden="true"><i /><i /></span>
          </button>
        </div>
        {menuOpen && (
          <nav
            ref={mobileMenuRef}
            className={`mobile-nav${menuClosing ? ' mobile-nav--closing' : ''}`}
            id="mobile-menu"
            aria-label="Mobile navigation"
          >
            <div className="mobile-nav__links">
              {navigation.map((item, idx) => {
                const isActive = activeSection === item.id;
                const isPressed = pressedHref === item.href;
                const cls = [
                  'mobile-nav__link',
                  isActive ? 'mobile-nav__link--active' : '',
                  isPressed ? 'is-pressed' : '',
                ].filter(Boolean).join(' ');
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className={cls}
                    aria-current={isActive ? 'location' : undefined}
                    onPointerDown={() => setPressedHref(item.href)}
                    onPointerUp={clearPressed}
                    onPointerCancel={clearPressed}
                    onPointerLeave={clearPressed}
                    onClick={() => closeMenu(false)}
                  >
                    <span className="mobile-nav__item">
                      <span className="mobile-nav__num" aria-hidden="true">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="mobile-nav__label">{item.label}</span>
                      {isActive && <span className="mobile-nav__dot" aria-hidden="true" />}
                    </span>
                    <span className="mobile-nav__arrow" aria-hidden="true">
                      <ArrowIcon diagonal />
                    </span>
                  </a>
                );
              })}
            </div>

            <div className="mobile-nav__footer" aria-label="Quick links">
              <a
                className="mobile-nav__quick"
                href={SITE_LINKS.email}
                onClick={() => closeMenu(false)}
              >
                Email
              </a>
              <a
                className="mobile-nav__quick"
                href={SITE_LINKS.githubProfile}
                target="_blank"
                rel="noreferrer"
                onClick={() => closeMenu(false)}
              >
                GitHub <ArrowIcon diagonal />
              </a>
              <a
                className="mobile-nav__quick"
                href={SITE_LINKS.resumePdf}
                download={SITE_LINKS.resumeDownloadName}
                onClick={() => closeMenu(false)}
              >
                Resume <span aria-hidden="true">↓</span>
              </a>
            </div>
          </nav>
        )}
        <span ref={progressBarRef} className="header-scroll-progress" aria-hidden="true" />
      </header>
      {menuOpen && (
        <div
          className={`mobile-backdrop${menuClosing ? ' mobile-backdrop--closing' : ''}`}
          aria-hidden="true"
          onClick={() => closeMenu(true)}
        />
      )}
    </>
  );
}

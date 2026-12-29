/* Premium monochrome OLED iPhone frame with floating 2px scroll progress indicator */
import { useEffect, useRef } from 'react';
import { VISIBLE_SOCIALS } from '../../data/socials.js';
import { BackIcon, SocialIcon } from './SocialIcons.jsx';
import { SocialScreen, VisitButton } from './SocialScreens.jsx';

export function PhoneMockup({
  platform,
  canGoBack,
  onBack,
  onSelectPlatform,
}) {
  const hasScreenshot = Boolean(platform?.screenshot);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const vp = viewportRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!vp || !track || !thumb) return undefined;

    vp.scrollTop = 0;

    const updateIndicator = () => {
      rafRef.current = 0;
      const maxScroll = vp.scrollHeight - vp.clientHeight;
      if (maxScroll <= 1) {
        track.style.opacity = '0';
        return;
      }
      track.style.opacity = '1';
      const trackHeight = track.clientHeight;
      const thumbHeight = Math.max(24, Math.min(trackHeight * 0.42, (vp.clientHeight / vp.scrollHeight) * trackHeight));
      const travel = Math.max(0, trackHeight - thumbHeight);
      const progress = Math.min(1, Math.max(0, vp.scrollTop / maxScroll));
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${progress * travel}px, 0)`;
    };

    const scheduleUpdate = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(updateIndicator);
    };

    scheduleUpdate();
    vp.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    const img = vp.querySelector('img');
    if (img && !img.complete) {
      img.addEventListener('load', scheduleUpdate, { once: true });
    }

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(scheduleUpdate);
      ro.observe(vp);
      if (img) ro.observe(img);
    }

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      vp.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (img) img.removeEventListener('load', scheduleUpdate);
      if (ro) ro.disconnect();
    };
  }, [platform.id]);

  return (
    <div className="socials-phone-wrap">
      <span className="socials-phone__btn socials-phone__btn--vol-up" aria-hidden="true" />
      <span className="socials-phone__btn socials-phone__btn--vol-down" aria-hidden="true" />
      <span className="socials-phone__btn socials-phone__btn--power" aria-hidden="true" />

      <div className="socials-phone" role="group" aria-label={`${platform.label} phone preview`}>
        <div className="socials-phone__screen">
          <div className="socials-phone__status" aria-hidden="true">
            <span className="socials-phone__time">9:41</span>
            <span className="socials-phone__island">
              <span className="socials-phone__camera" />
            </span>
            <span className="socials-phone__indicators">
              <span className="socials-phone__signal">
                <i />
                <i />
                <i />
              </span>
              <span className="socials-phone__battery">
                <i />
              </span>
            </span>
          </div>

          <div className="socials-phone__header">
            <button
              type="button"
              className="socials-phone__back"
              onClick={onBack}
              aria-label={canGoBack ? 'Back to previous platform' : 'Close socials preview'}
            >
              <BackIcon />
              <span>{canGoBack ? 'Back' : 'Close'}</span>
            </button>
            <span className="socials-phone__title">{platform.label}</span>
            <span className="socials-phone__spacer" aria-hidden="true" />
          </div>

          <div className="socials-phone__viewport-wrap">
            <div
              ref={viewportRef}
              className={`socials-phone__viewport${hasScreenshot ? ' socials-phone__viewport--edge' : ''}`}
              data-lenis-prevent
            >
              <div key={platform.id} className="socials-screen-wrap">
                <SocialScreen platform={platform} />
              </div>
            </div>

            <div className="socials-phone__fade socials-phone__fade--top" aria-hidden="true" />
            <div className="socials-phone__fade socials-phone__fade--bottom" aria-hidden="true" />

            <div ref={trackRef} className="socials-phone__scroll-track" aria-hidden="true">
              <span ref={thumbRef} className="socials-phone__scroll-thumb" />
            </div>
          </div>

          <div className="socials-phone__footer">
            <div className="socials-phone__cta">
              <VisitButton platform={platform} />
            </div>

            <nav className="socials-phone__dock" aria-label="Switch social platform">
              {VISIBLE_SOCIALS.map((item) => {
                const isCurrent = item.id === platform.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`socials-dock-btn${isCurrent ? ' socials-dock-btn--active' : ''}`}
                    onClick={() => onSelectPlatform(item.id)}
                    aria-label={`View ${item.label} preview`}
                    aria-current={isCurrent ? 'page' : undefined}
                  >
                    <SocialIcon id={item.id} />
                  </button>
                );
              })}
            </nav>

            <div className="socials-phone__home-bar" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}

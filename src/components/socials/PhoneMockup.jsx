/* Theme-adaptive monochrome iPhone frame with 2px GPU scroll rail, mouse drag-scroll, and sliding dock indicator */
import { useEffect, useRef } from 'react';
import { VISIBLE_SOCIALS } from '../../data/socials.js';
import { BackIcon, SocialIcon } from './SocialIcons.jsx';
import { SocialScreen, VisitButton } from './SocialScreens.jsx';

export function PhoneMockup({
  platform,
  direction = 0,
  canGoBack,
  onBack,
  onSelectPlatform,
}) {
  const hasScreenshot = Boolean(platform?.screenshot);
  const activeIndex = Math.max(0, VISIBLE_SOCIALS.findIndex((item) => item.id === platform.id));

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const fadeTopRef = useRef(null);
  const fadeBottomRef = useRef(null);
  const indicatorRef = useRef(null);
  const rafRef = useRef(0);
  const idleTimerRef = useRef(0);

  // Slide active dock pill purely with transform
  useEffect(() => {
    if (indicatorRef.current) {
      indicatorRef.current.style.transform = `translate3d(${activeIndex * 100}%, 0, 0)`;
    }
  }, [activeIndex]);

  // 2px overlay rail (translateY + scaleY), edge fade masks, and mouse-only drag-to-scroll
  useEffect(() => {
    const vp = viewportRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    const fadeTop = fadeTopRef.current;
    const fadeBottom = fadeBottomRef.current;
    if (!vp || !track || !thumb) return undefined;

    vp.scrollTop = 0;

    const showRailBriefly = () => {
      if (vp.scrollHeight - vp.clientHeight <= 1) {
        track.style.opacity = '0';
        return;
      }
      track.style.opacity = '1';
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        track.style.opacity = '0';
      }, 900);
    };

    const updateIndicator = (reveal = false) => {
      rafRef.current = 0;
      const maxScroll = vp.scrollHeight - vp.clientHeight;
      if (fadeTop) fadeTop.style.opacity = vp.scrollTop > 4 ? '1' : '0';
      if (fadeBottom) fadeBottom.style.opacity = maxScroll > 4 && vp.scrollTop < maxScroll - 4 ? '1' : '0';

      if (maxScroll <= 1) {
        track.style.opacity = '0';
        thumb.style.transform = 'translate3d(0, 0, 0) scaleY(1)';
        return;
      }
      const trackHeight = track.clientHeight || 1;
      const visibleRatio = Math.min(1, Math.max(0.08, vp.clientHeight / vp.scrollHeight));
      const thumbPx = trackHeight * visibleRatio;
      const travel = Math.max(0, trackHeight - thumbPx);
      const progress = Math.min(1, Math.max(0, vp.scrollTop / maxScroll));
      thumb.style.transform = `translate3d(0, ${(progress * travel).toFixed(2)}px, 0) scaleY(${visibleRatio.toFixed(4)})`;
      if (reveal) showRailBriefly();
    };

    const scheduleUpdate = (reveal = false) => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => updateIndicator(reveal));
    };

    const onScroll = () => scheduleUpdate(true);
    const onResize = () => scheduleUpdate(false);

    // Mouse-only drag-to-scroll (preserves native touch & wheel scrolling)
    let dragging = false;
    let startY = 0;
    let startScrollTop = 0;

    const onPointerDown = (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      dragging = true;
      startY = event.clientY;
      startScrollTop = vp.scrollTop;
      vp.classList.add('is-dragging');
      if (typeof vp.setPointerCapture === 'function') {
        vp.setPointerCapture(event.pointerId);
      }
    };

    const onPointerMove = (event) => {
      if (!dragging) return;
      const dy = event.clientY - startY;
      vp.scrollTop = startScrollTop - dy;
    };

    const endDrag = (event) => {
      if (!dragging) return;
      dragging = false;
      vp.classList.remove('is-dragging');
      if (event?.pointerId != null && vp.hasPointerCapture?.(event.pointerId)) {
        vp.releasePointerCapture(event.pointerId);
      }
    };

    updateIndicator(false);
    vp.addEventListener('scroll', onScroll, { passive: true });
    vp.addEventListener('pointerdown', onPointerDown);
    vp.addEventListener('pointermove', onPointerMove);
    vp.addEventListener('pointerup', endDrag);
    vp.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', onResize, { passive: true });

    const imgs = Array.from(vp.querySelectorAll('img'));
    const onImgLoad = () => scheduleUpdate(false);
    imgs.forEach((img) => {
      if (!img.complete) img.addEventListener('load', onImgLoad, { once: true });
    });

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(onResize);
      ro.observe(vp);
      imgs.forEach((img) => ro.observe(img));
    }

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      vp.removeEventListener('scroll', onScroll);
      vp.removeEventListener('pointerdown', onPointerDown);
      vp.removeEventListener('pointermove', onPointerMove);
      vp.removeEventListener('pointerup', endDrag);
      vp.removeEventListener('pointercancel', endDrag);
      vp.classList.remove('is-dragging');
      window.removeEventListener('resize', onResize);
      imgs.forEach((img) => img.removeEventListener('load', onImgLoad));
      if (ro) ro.disconnect();
    };
  }, [platform.id]);

  const screenDirClass = direction > 0
    ? ' socials-screen-wrap--next'
    : direction < 0
      ? ' socials-screen-wrap--prev'
      : '';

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
            {canGoBack ? (
              <button
                type="button"
                className="socials-phone__back"
                onClick={onBack}
                aria-label="Back to previous platform"
              >
                <BackIcon />
                <span>Back</span>
              </button>
            ) : (
              <span className="socials-phone__spacer" aria-hidden="true" />
            )}
            <span className="socials-phone__title">{platform.label}</span>
            <span className="socials-phone__spacer" aria-hidden="true" />
          </div>

          <div className="socials-phone__viewport-wrap">
            <div
              ref={viewportRef}
              className={`socials-phone__viewport${hasScreenshot ? ' socials-phone__viewport--edge' : ''}`}
              tabIndex={0}
              role="region"
              aria-label={`${platform.label} profile preview, scrollable`}
              data-lenis-prevent
            >
              <div key={platform.id} className={`socials-screen-wrap${screenDirClass}`}>
                <SocialScreen platform={platform} />
              </div>
            </div>

            <div ref={fadeTopRef} className="socials-phone__fade socials-phone__fade--top" aria-hidden="true" />
            <div ref={fadeBottomRef} className="socials-phone__fade socials-phone__fade--bottom" aria-hidden="true" />

            <div ref={trackRef} className="socials-phone__scroll-track" aria-hidden="true">
              <span ref={thumbRef} className="socials-phone__scroll-thumb" />
            </div>
          </div>

          <div className="socials-phone__footer">
            <div className="socials-phone__cta">
              <VisitButton platform={platform} />
            </div>

            <nav className="socials-phone__dock" aria-label="Switch social platform">
              <span ref={indicatorRef} className="socials-dock-indicator" aria-hidden="true" />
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

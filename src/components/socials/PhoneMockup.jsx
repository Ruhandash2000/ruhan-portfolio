/* Stylized minimalist monochrome iPhone frame (pure CSS, thin bezel, ~94% screen-to-body ratio) */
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

  return (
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

        <div
          className={`socials-phone__viewport${hasScreenshot ? ' socials-phone__viewport--edge' : ''}`}
          data-lenis-prevent
        >
          <div key={platform.id} className="socials-screen-wrap">
            <SocialScreen platform={platform} />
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
  );
}

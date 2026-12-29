/* Socials entry row displayed below .contact-actions inside ContactSection */
import { VISIBLE_SOCIALS } from '../../data/socials.js';
import { SocialIcon } from './SocialIcons.jsx';
import './socials.css';

export function SocialsEntry({ onOpen }) {
  if (VISIBLE_SOCIALS.length === 0) return null;

  return (
    <div className="socials-entry" role="group" aria-label="Social profiles">
      <span className="socials-entry__label">Socials</span>
      <div className="socials-entry__list">
        {VISIBLE_SOCIALS.map((platform) => (
          <button
            key={platform.id}
            type="button"
            className="socials-entry__btn"
            aria-label={`Open ${platform.label} profile preview`}
            onClick={(event) => onOpen(platform.id, event.currentTarget)}
          >
            <span className="socials-entry__icon" aria-hidden="true">
              <SocialIcon id={platform.id} />
            </span>
            <span className="socials-entry__text">{platform.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

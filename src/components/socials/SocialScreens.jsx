/* Screenshot-only monochrome screens inside the compact iPhone mockup */
import { useState } from 'react';
import { safeHttpsUrl } from '../../data/githubSync.js';
import { ExternalIcon } from './SocialIcons.jsx';

const LOCAL_SOCIAL_IMAGE_RE = /^\/images\/socials\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp|avif)$/i;

function normalizeScreenshot(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') {
    return LOCAL_SOCIAL_IMAGE_RE.test(entry) ? { src: entry, webp: null, width: undefined, height: undefined } : null;
  }
  if (typeof entry === 'object' && typeof entry.src === 'string' && LOCAL_SOCIAL_IMAGE_RE.test(entry.src)) {
    const webp = typeof entry.webp === 'string' && LOCAL_SOCIAL_IMAGE_RE.test(entry.webp) ? entry.webp : null;
    const width = Number.isFinite(entry.width) && entry.width > 0 ? entry.width : undefined;
    const height = Number.isFinite(entry.height) && entry.height > 0 ? entry.height : undefined;
    return { src: entry.src, webp, width, height };
  }
  return null;
}

export function VisitButton({ platform }) {
  const href = safeHttpsUrl(platform?.url);
  if (!href) return null;
  return (
    <a
      className="socials-visit-btn"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span>Visit {platform.label}</span>
      <ExternalIcon />
    </a>
  );
}

export function SocialScreen({ platform }) {
  const [loadFailed, setLoadFailed] = useState(false);

  if (!platform) return null;

  const shot = normalizeScreenshot(platform.screenshot);
  if (!shot || loadFailed) {
    return (
      <div className="socials-missing">
        <h3 className="socials-missing__name">{platform.label}</h3>
      </div>
    );
  }

  const alt = platform.screenshotAlt || `${platform.label} profile screenshot`;

  return (
    <div className="socials-screenshot-wrap">
      {shot.webp ? (
        <picture>
          <source srcSet={shot.webp} type="image/webp" />
          <img
            className="socials-screenshot"
            src={shot.src}
            alt={alt}
            width={shot.width}
            height={shot.height}
            loading="lazy"
            decoding="async"
            onError={() => setLoadFailed(true)}
          />
        </picture>
      ) : (
        <img
          className="socials-screenshot"
          src={shot.src}
          alt={alt}
          width={shot.width}
          height={shot.height}
          loading="lazy"
          decoding="async"
          onError={() => setLoadFailed(true)}
        />
      )}
    </div>
  );
}

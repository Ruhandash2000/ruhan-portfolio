/* Screenshot-only monochrome screens inside the compact iPhone mockup (supports single or light/dark pairs) */
import { useState } from 'react';
import { safeHttpsUrl } from '../../data/githubSync.js';
import { ExternalIcon } from './SocialIcons.jsx';

const LOCAL_SOCIAL_IMAGE_RE = /^\/images\/socials\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp|avif)$/i;

function normalizeSingle(entry) {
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

function normalizeScreenshot(entry) {
  if (!entry) return null;
  if (typeof entry === 'object' && (entry.light || entry.dark)) {
    const light = normalizeSingle(entry.light);
    const dark = normalizeSingle(entry.dark);
    if (light && dark) return { paired: true, light, dark };
    return light || dark ? { paired: false, single: light || dark } : null;
  }
  const single = normalizeSingle(entry);
  return single ? { paired: false, single } : null;
}

function ScreenshotImage({ shot, alt, className = '', onError }) {
  const cls = `socials-screenshot${className ? ` ${className}` : ''}`;
  if (shot.webp) {
    return (
      <picture>
        <source srcSet={shot.webp} type="image/webp" />
        <img
          className={cls}
          src={shot.src}
          alt={alt}
          width={shot.width}
          height={shot.height}
          loading="lazy"
          decoding="async"
          onError={onError}
        />
      </picture>
    );
  }
  return (
    <img
      className={cls}
      src={shot.src}
      alt={alt}
      width={shot.width}
      height={shot.height}
      loading="lazy"
      decoding="async"
      onError={onError}
    />
  );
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

  const parsed = normalizeScreenshot(platform.screenshot);
  if (!parsed || loadFailed) {
    return (
      <div className="socials-missing">
        <h3 className="socials-missing__name">{platform.label}</h3>
      </div>
    );
  }

  const alt = platform.screenshotAlt || `${platform.label} profile screenshot`;

  if (parsed.paired) {
    return (
      <div className="socials-screenshot-wrap">
        <ScreenshotImage
          shot={parsed.light}
          alt={alt}
          className="socials-screenshot--day"
          onError={() => setLoadFailed(true)}
        />
        <ScreenshotImage
          shot={parsed.dark}
          alt={alt}
          className="socials-screenshot--night"
          onError={() => setLoadFailed(true)}
        />
      </div>
    );
  }

  return (
    <div className="socials-screenshot-wrap">
      <ScreenshotImage
        shot={parsed.single}
        alt={alt}
        onError={() => setLoadFailed(true)}
      />
    </div>
  );
}

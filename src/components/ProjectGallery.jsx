import { useState } from 'react';

export function ProjectGallery({ screenshots = [], title }) {
  const [activeIdx, setActiveIdx] = useState(0);
  if (!Array.isArray(screenshots) || screenshots.length === 0) return null;

  const total = screenshots.length;
  const current = screenshots[activeIdx] || screenshots[0];

  const prev = () => setActiveIdx((i) => (i - 1 + total) % total);
  const next = () => setActiveIdx((i) => (i + 1) % total);

  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      prev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      next();
    }
  };

  return (
    <div
      className="project-gallery"
      role="region"
      aria-label={`${title} screenshots`}
      onKeyDown={onKeyDown}
    >
      <div className="project-gallery__frame">
        <picture className="project-gallery__picture">
          <source srcSet={current.avif} type="image/avif" />
          <source srcSet={current.webp} type="image/webp" />
          <img
            src={current.fallback}
            alt={current.alt}
            width={current.width}
            height={current.height}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </div>
      {total > 1 && (
        <div className="project-gallery__controls">
          <button type="button" className="project-gallery__btn" onClick={prev} aria-label="Previous screenshot">
            ←
          </button>
          <span className="project-gallery__counter" aria-live="polite">
            {String(activeIdx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <button type="button" className="project-gallery__btn" onClick={next} aria-label="Next screenshot">
            →
          </button>
        </div>
      )}
    </div>
  );
}

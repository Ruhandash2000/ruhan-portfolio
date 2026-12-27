export function ArrowIcon({ diagonal = false }) {
  return (
    <svg
      aria-hidden="true"
      className={diagonal ? 'arrow-icon arrow-icon--diagonal' : 'arrow-icon'}
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M3.5 10h12M10 4.5l5.5 5.5-5.5 5.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function BrandMark({ className = '' }) {
  return <span className={className ? 'brand-mark ' + className : 'brand-mark'} aria-hidden="true" />;
}

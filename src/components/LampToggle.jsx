export function LampToggle({ theme, onToggle }) {
  const isDay = theme === 'light';

  return (
    <button
      type="button"
      className={isDay ? 'lamp-toggle lamp-toggle--on' : 'lamp-toggle lamp-toggle--off'}
      onClick={onToggle}
      aria-pressed={!isDay}
      aria-label={isDay ? 'Lamp is on (Day mode). Switch to Night mode' : 'Lamp is off (Night mode). Switch to Day mode'}
      title={isDay ? 'Turn lamp off (Night mode)' : 'Turn lamp on (Day mode)'}
    >
      <span className="lamp-toggle__icon" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none">
          <line x1="14" y1="1.5" x2="14" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.5 14.5C8.5 10.6 10.9 7.5 14 7.5C17.1 7.5 19.5 10.6 19.5 14.5H8.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className="lamp-shade" />
          <line x1="18.2" y1="14.5" x2="18.2" y2="19.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" className="lamp-cord" />
          <circle cx="18.2" cy="20.4" r="1.2" fill="currentColor" className="lamp-cord" />
          <path d="M11.6 14.5C11.6 16.2 12.6 17.4 14 17.4C15.4 17.4 16.4 16.2 16.4 14.5" stroke="currentColor" strokeWidth="1.4" className="lamp-bulb" />
          <g className="lamp-rays" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <line x1="14" y1="20.5" x2="14" y2="24" />
            <line x1="9.4" y1="19.2" x2="7.4" y2="21.8" />
            <line x1="18.6" y1="19.2" x2="20.6" y2="21.8" />
          </g>
        </svg>
      </span>
      <span className="lamp-toggle__label">{isDay ? 'Day' : 'Night'}</span>
    </button>
  );
}

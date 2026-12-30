/* Minimal audio control with 3 states (playing, muted by user, waiting for tap) */
import { useEffect, useState } from 'react';
import { audioManager } from '../utils/audioManager.js';

export function AudioControl({
  menuOpen = false,
  expanded: controlledExpanded,
  onExpandedChange,
}) {
  const [audio, setAudio] = useState(() => audioManager.getState());
  const [internalExpanded, setInternalExpanded] = useState(false);

  const isControlled = typeof controlledExpanded === 'boolean';
  const expanded = isControlled ? controlledExpanded : internalExpanded;
  const setExpanded = (next) => {
    const val = typeof next === 'function' ? next(expanded) : next;
    if (onExpandedChange) {
      onExpandedChange(val);
    }
    if (!isControlled) {
      setInternalExpanded(val);
    }
  };

  useEffect(() => audioManager.subscribe(setAudio), []);

  const isMuted = audio.muted || !audio.enabled;
  const isPlaying = audio.playing && !isMuted;
  const isWaiting = !isMuted && !isPlaying;
  const volPercent = isMuted ? 0 : Math.round(audio.volume * 100);

  const dockClasses = [
    'audio-dock',
    isPlaying ? 'audio-dock--playing' : '',
    isMuted ? 'audio-dock--muted' : '',
    isWaiting ? 'audio-dock--waiting' : '',
    expanded ? 'audio-dock--open' : '',
  ].filter(Boolean).join(' ');

  const toggleLabel = isPlaying
    ? `${audio.label} — playing, mute portfolio music`
    : isMuted
      ? 'Music muted by you — unmute and play portfolio music'
      : 'Waiting for tap — press to start portfolio music';

  return (
    <div
      className={dockClasses}
      data-menu-open={menuOpen ? 'true' : undefined}
      onMouseLeave={() => {
        if (!menuOpen) setExpanded(false);
      }}
    >
      <button
        type="button"
        className="audio-dock__toggle"
        onClick={() => audioManager.togglePlay()}
        aria-pressed={isPlaying}
        aria-label={toggleLabel}
      >
        <span className="audio-wave" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        {isWaiting && <span className="audio-dock__dot" aria-hidden="true" />}
      </button>

      <div id="audio-dock-panel" className="audio-dock__panel" aria-hidden={!expanded}>
        <span className="audio-dock__label">{audio.label}</span>
        <input
          type="range"
          min="0"
          max="100"
          value={volPercent}
          onChange={(e) => audioManager.setVolume(Number(e.target.value) / 100)}
          aria-label="Music volume"
          className="audio-dock__slider"
          tabIndex={expanded ? 0 : -1}
        />
        <span className="audio-dock__vol" aria-hidden="true">{volPercent}%</span>
      </div>

      <button
        type="button"
        className="audio-dock__expand"
        aria-expanded={expanded}
        aria-controls="audio-dock-panel"
        aria-label={expanded ? 'Collapse audio controls' : 'Show track and volume controls'}
        onClick={() => setExpanded((open) => !open)}
      >
        {expanded ? '×' : '⋯'}
      </button>
    </div>
  );
}

/* Minimal floating audio control — collapsed to 44x44 by default so it never covers links or headings */
import { useEffect, useState } from 'react';
import { audioManager } from '../utils/audioManager.js';

export function AudioControl({ menuOpen = false }) {
  const [audio, setAudio] = useState(() => audioManager.getState());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => audioManager.subscribe(setAudio), []);

  useEffect(() => {
    if (menuOpen) setExpanded(false);
  }, [menuOpen]);

  const isActive = audio.playing && !audio.muted;
  const volPercent = audio.muted ? 0 : Math.round(audio.volume * 100);

  return (
    <div
      className={`audio-dock${isActive ? ' audio-dock--playing' : ''}${expanded ? ' audio-dock--open' : ''}`}
      onMouseLeave={() => setExpanded(false)}
    >
      <button
        type="button"
        className="audio-dock__toggle"
        onClick={() => audioManager.togglePlay()}
        aria-pressed={isActive}
        aria-label={isActive ? `${audio.label} — mute portfolio music` : `${audio.label} — play portfolio music`}
      >
        <span className="audio-wave" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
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

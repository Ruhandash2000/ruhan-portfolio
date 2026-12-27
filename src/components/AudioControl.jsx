/* Minimal floating audio control: Music ON/OFF, sound-wave indicator, track status, and keyboard/touch accessible 20% volume slider */
import { useEffect, useState } from 'react';
import { audioManager } from '../utils/audioManager.js';

export function AudioControl() {
  const [audio, setAudio] = useState(() => audioManager.getState());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => audioManager.subscribe(setAudio), []);

  const isActive = audio.playing && !audio.muted;
  const volPercent = audio.muted ? 0 : Math.round(audio.volume * 100);

  return (
    <div
      className={`audio-dock${isActive ? ' audio-dock--playing' : ''}${expanded ? ' audio-dock--open' : ''}`}
      onMouseEnter={() => setExpanded(true)}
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
        <span className="audio-dock__label">
          {audio.label}
        </span>
      </button>

      <button
        type="button"
        className="audio-dock__vol-btn"
        aria-expanded={expanded}
        aria-controls="audio-dock-volume"
        aria-label={expanded ? 'Hide volume control' : 'Adjust music volume'}
        onClick={() => setExpanded((open) => !open)}
      >
        <span className="audio-dock__vol-pct">{volPercent}%</span>
      </button>

      <div id="audio-dock-volume" className="audio-dock__slider-wrap">
        <input
          type="range"
          min="0"
          max="100"
          value={volPercent}
          onChange={(e) => audioManager.setVolume(Number(e.target.value) / 100)}
          aria-label="Music volume"
          className="audio-dock__slider"
        />
        <span className="audio-dock__vol" aria-hidden="true">{volPercent}%</span>
      </div>
    </div>
  );
}

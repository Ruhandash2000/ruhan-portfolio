/* Minimal floating audio control: Music ON/OFF, sound-wave indicator, track status, and 20% default volume slider */
import { useEffect, useState } from 'react';
import { audioManager } from '../utils/audioManager.js';

export function AudioControl() {
  const [audio, setAudio] = useState(() => audioManager.getState());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => audioManager.subscribe(setAudio), []);

  const isActive = audio.playing && !audio.muted;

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
        aria-label={isActive ? 'Mute portfolio music' : 'Play portfolio music'}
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

      <div className="audio-dock__slider-wrap">
        <input
          type="range"
          min="0"
          max="100"
          value={audio.muted ? 0 : Math.round(audio.volume * 100)}
          onChange={(e) => audioManager.setVolume(Number(e.target.value) / 100)}
          aria-label="Music volume"
          className="audio-dock__slider"
        />
        <span className="audio-dock__vol">{audio.muted ? '0%' : `${Math.round(audio.volume * 100)}%`}</span>
      </div>
    </div>
  );
}

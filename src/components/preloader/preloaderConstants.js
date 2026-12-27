import { TOOL_ICONS } from '../../data/toolIcons.jsx';

export const EASE_OUT = [0.22, 1, 0.36, 1];
export const CONVERGE_EASE = [0.22, 1, 0.36, 1];

/* Timing constants (in ms/s). Keep MAX_ICON_DELAY_S + ICON_DURATION_S === LOAD_DURATION_MS / 1000 for 1:1 sync. */
export const LOAD_DURATION_MS = 2520;
export const ICON_DURATION_S = 0.9;
export const MAX_ICON_DELAY_S = 1.62;
export const IDLE_SETTLE_MS = 40;
export const BLAST_SETTLE_MS = 240;
export const EXIT_DURATION_S = 0.22;
export const MAX_HOLD_MS = 1080;
export const BREAK_AWAY_PX = 68;

export const BLAST_RAYS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 360) / 12;
  const rad = (angle * Math.PI) / 180;
  return {
    id: i,
    tx: Math.round(Math.cos(rad) * 190),
    ty: Math.round(Math.sin(rad) * 190),
    angle,
  };
});

export const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

const ICON_COUNT = TOOL_ICONS.length;
export const ORBITAL_ICONS = TOOL_ICONS.map((icon, index) => {
  const angle = -90 + (index * 360) / ICON_COUNT;
  const radius = index % 2 === 0 ? 222 : 172;
  const delay = Number(((index / (ICON_COUNT - 1)) * MAX_ICON_DELAY_S).toFixed(3));
  return { ...icon, angle, radius, delay };
});

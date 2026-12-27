import { TOOL_ICONS } from '../../data/toolIcons.jsx';
import { TOOL_BRANDS } from '../../data/portfolio.js';

export const EASE_OUT = [0.22, 1, 0.36, 1];
export const LOGO_POP_EASE = 'cubic-bezier(0.22, 1.24, 0.36, 1)';
export const ICON_ENTRY_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const VACUUM_EASE = 'cubic-bezier(0.55, 0.06, 0.68, 0.19)';

/* Single wall-clock timeline constants (ms) */
export const LOGO_POP_MS = 400;
export const ICON_ENTRY_START_MS = 140;
export const ICON_STAGGER_MS = 18;
export const ICON_ENTRY_DURATION_MS = 520;
export const FORMATION_MAX_MS = 1700;
export const VACUUM_START_MS = 2200;
export const VACUUM_DURATION_MS = 300;
export const IDLE_EXIT_START_MS = 2500;
export const EXIT_DURATION_MS = 200;
export const EXIT_DURATION_S = EXIT_DURATION_MS / 1000;
export const REDUCED_MOTION_TOTAL_MS = 420;
export const AUTO_SNAP_MS = 4300;
export const HARD_CAP_MS = 4700;
export const RELEASE_GLIDE_MS = 140;
export const BRAND_FADE_MS = 1200;
export const SHARD_LIFETIME_MS = 600;
export const HIT_RADIUS_PX = 24;
export const MAX_LOADER_ICONS = 30;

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

function getArcCounts(total) {
  if (total <= 12) return [total];
  if (total <= 20) {
    const inner = Math.round(total * 0.42);
    return [inner, total - inner];
  }
  const inner = Math.min(8, Math.round(total * 0.27));
  const mid = Math.min(10, Math.round(total * 0.34));
  return [inner, mid, total - inner - mid];
}

export function buildOrbitalIcons(iconList) {
  const capped = iconList.slice(0, MAX_LOADER_ICONS);
  const arcCounts = getArcCounts(capped.length);
  const arcStarts = [];
  let running = 0;
  for (let i = 0; i < arcCounts.length; i += 1) {
    arcStarts.push(running);
    running += arcCounts[i];
  }

  return capped.map((icon, index) => {
    let arcIndex = 0;
    for (let a = arcStarts.length - 1; a >= 0; a -= 1) {
      if (index >= arcStarts[a]) {
        arcIndex = a;
        break;
      }
    }
    const slotInArc = index - arcStarts[arcIndex];
    const arcTotal = arcCounts[arcIndex];
    const delayMs = ICON_ENTRY_START_MS + index * ICON_STAGGER_MS;
    return {
      ...icon,
      index,
      arcIndex,
      slotInArc,
      arcTotal,
      arcCount: arcCounts.length,
      delayMs,
    };
  });
}

export const ORBITAL_ICONS = buildOrbitalIcons(TOOL_ICONS);

/* Compute responsive target & curved-entry keyframes for each icon */
export function getIconLayout(icon, viewportWidth, viewportHeight) {
  const isCompactPhone = viewportWidth <= 420;
  const isShortLandscape = viewportHeight <= 460;

  let rxList;
  let ryList;
  let spanDegList;
  let startYBase;

  if (isShortLandscape) {
    rxList = [164, 214, 264];
    ryList = [76, 102, 128];
    spanDegList = [78, 92, 104];
    startYBase = -112;
  } else if (isCompactPhone) {
    rxList = [112, 132, 148];
    ryList = [96, 130, 164];
    spanDegList = [78, 92, 104];
    startYBase = -138;
  } else {
    rxList = [156, 200, 244];
    ryList = [108, 144, 180];
    spanDegList = [76, 92, 104];
    startYBase = -168;
  }

  const arcIdx = clamp(icon.arcIndex, 0, rxList.length - 1);
  const rx = rxList[arcIdx];
  const ry = ryList[arcIdx];
  const spanDeg = spanDegList[arcIdx];
  const t = icon.arcTotal > 1 ? icon.slotInArc / (icon.arcTotal - 1) : 0.5;
  const targetDeg = 90 - spanDeg / 2 + t * spanDeg;
  const targetRad = (targetDeg * Math.PI) / 180;

  const targetX = Math.round(Math.cos(targetRad) * rx);
  const targetY = Math.round(Math.sin(targetRad) * ry);

  const sideSign = targetX >= 0 ? 1 : -1;
  const startSpread = (t - 0.5) * (isCompactPhone ? 120 : 180);
  const startX = Math.round(startSpread);
  const startY = Math.round(startYBase - arcIdx * 14);

  const startAngle = -Math.PI / 2 + (t - 0.5) * 0.55;
  const sweepDir = sideSign;
  let endAngle = Math.atan2(targetY / ry, targetX / rx);
  if (sweepDir > 0 && endAngle < startAngle) endAngle += Math.PI * 2;
  if (sweepDir < 0 && endAngle > startAngle) endAngle -= Math.PI * 2;
  const delta = clamp(endAngle - startAngle, -1.5 * Math.PI, 1.5 * Math.PI);

  const steps = 6;
  const keyframes = [];
  for (let s = 0; s <= steps; s += 1) {
    const p = s / steps;
    const ang = startAngle + delta * p;
    const curRx = rx * (0.72 + 0.28 * p);
    const curRy = (s === 0 ? Math.abs(startY) : ry) * (0.85 + 0.15 * p);
    const x = s === 0 ? startX : s === steps ? targetX : Math.round(Math.cos(ang) * curRx);
    const y = s === 0 ? startY : s === steps ? targetY : Math.round(Math.sin(ang) * curRy);
    const sc = s === 0 ? 0.65 : s === steps ? 1 : 0.84 + 0.16 * p;
    const op = s === 0 ? 0 : s === 1 ? 0.88 : 1;
    const rot = Math.round((1 - p) * -14 * sweepDir);
    keyframes.push({
      transform: `translate3d(${x}px, ${y}px, 0) scale(${sc.toFixed(3)}) rotate(${rot}deg)`,
      opacity: op,
    });
  }

  return { targetX, targetY, startX, startY, keyframes };
}

function parseHex(hex) {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function toHex([r, g, b]) {
  return (
    '#' +
    [r, g, b]
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

/* Theme-adjusted brand color: darkened on light if faint, lightened on dark if near-black */
export function getThemeBrandColor(toolName, isDark) {
  const raw =
    TOOL_BRANDS[toolName]?.bg ||
    (toolName === 'TanStack' ? TOOL_BRANDS['TanStack Start/Router']?.bg : null) ||
    '#575852';

  if (toolName === 'GitHub' || toolName === 'Radix UI') {
    return isDark ? '#d8dad2' : '#171816';
  }

  const rgb = parseHex(raw);
  if (!rgb) return isDark ? '#f2f2ec' : '#171816';

  const [r, g, b] = rgb;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  if (!isDark && lum > 0.34) {
    const factor = lum > 0.65 ? 0.42 : 0.62;
    return toHex([r * factor + 23 * (1 - factor), g * factor + 24 * (1 - factor), b * factor + 22 * (1 - factor)]);
  }
  if (isDark && lum < 0.14) {
    return toHex([r + (242 - r) * 0.45, g + (242 - g) * 0.45, b + (236 - b) * 0.45]);
  }
  return raw;
}

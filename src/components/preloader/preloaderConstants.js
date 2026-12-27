import { TOOL_ICONS } from '../../data/toolIcons.jsx';
import { getToolEntry } from '../../data/toolRegistry.js';

export const EASE_OUT = [0.22, 1, 0.36, 1];
export const LOGO_POP_EASE = 'cubic-bezier(0.22, 1.24, 0.36, 1)';
export const ICON_ENTRY_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const VACUUM_EASE = 'cubic-bezier(0.55, 0.06, 0.68, 0.19)';
export const BADGE_LIFT_EASE = 'cubic-bezier(0.34, 1.32, 0.64, 1)';

/* Single wall-clock timeline constants (ms, exit included) */
export const LOGO_POP_MS = 400;
export const ICON_ENTRY_START_MS = 120;
export const ICON_STAGGER_MS = 18;
export const ICON_ENTRY_DURATION_MS = 500;
export const BADGE_LIFT_START_MS = 2050;
export const BADGE_LIFT_DURATION_MS = 150;
export const VACUUM_START_MS = 2200;
export const VACUUM_DURATION_MS = 350;
export const IDLE_EXIT_START_MS = 2550;
export const EXIT_DURATION_MS = 150;
export const EXIT_DURATION_S = EXIT_DURATION_MS / 1000;
export const REDUCED_MOTION_TOTAL_MS = 420;
export const AUTO_SNAP_MS = 4300;
export const HARD_CAP_MS = 4700;
export const RELEASE_GLIDE_MS = 100;
export const BRAND_FADE_MS = 1100;
export const GRAB_STAGGER_SPAN_MS = 560;
export const SHARD_LIFETIME_MS = 600;
export const HIT_RADIUS_PX = 24;
export const MAX_LOADER_ICONS = 30;
export const MAX_INWARD_PULL_PX = 28;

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

export function getBadgeLiftY(viewportHeight = 800) {
  return viewportHeight <= 460 ? -18 : -26;
}

/* Precomputed spiral suction path (7 keyframes: ease-in, tangent stretch, fade only at end) */
export function buildSpiralSuctionKeyframes(startX, startY, targetX, targetY) {
  const dx0 = startX - targetX;
  const dy0 = startY - targetY;
  const startR = Math.hypot(dx0, dy0) || 1;
  const startAngle = Math.atan2(dy0, dx0);
  const swirlSign = startX >= targetX ? 1 : -1;
  const totalSwirl = swirlSign * Math.min(0.52 * Math.PI * 2, Math.max(0.32 * Math.PI * 2, startR / 220));
  const opacities = [1, 1, 1, 1, 0.92, 0.45, 0];
  const steps = 6;
  const keyframes = [];

  for (let s = 0; s <= steps; s += 1) {
    const t = s / steps;
    const easeIn = t * t * (0.4 + 0.6 * t);
    const r = startR * (1 - easeIn);
    const ang = startAngle + totalSwirl * Math.pow(t, 0.9);
    const x = s === 0 ? startX : s === steps ? targetX : targetX + Math.cos(ang) * r;
    const y = s === 0 ? startY : s === steps ? targetY : targetY + Math.sin(ang) * r;

    // Slight stretch along inward path tangent mid-flight
    const tangentDeg = Math.round(((ang + swirlSign * Math.PI * 0.45) * 180) / Math.PI);
    const stretch = s === 0 || s === steps ? 0 : Math.sin(t * Math.PI) * 0.16;
    const baseScale = 1 - easeIn * 0.86;
    const sx = baseScale * (1 + stretch);
    const sy = baseScale * (1 - stretch * 0.72);

    keyframes.push({
      transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tangentDeg}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`,
      opacity: opacities[s],
    });
  }
  return keyframes;
}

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

/* Theme-adjusted brand color read directly from the unified tool registry */
export function getThemeBrandColor(toolName, isDark) {
  const entry = getToolEntry(toolName);
  if (entry) {
    return isDark ? entry.brandDark : entry.brandLight;
  }
  return isDark ? '#d8dad2' : '#575852';
}

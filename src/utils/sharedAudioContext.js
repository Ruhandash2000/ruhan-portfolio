/* Shared Web Audio API context for UI sound effects (lamp toggle + felt-piano hover) */

let sharedCtx = null;

export function getSharedAudioContext(allowCreate = false) {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx && allowCreate) {
    sharedCtx = new AudioCtx();
  }
  return sharedCtx;
}

export function unlockSharedAudioContext() {
  const ctx = getSharedAudioContext(true);
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

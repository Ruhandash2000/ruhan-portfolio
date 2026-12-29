/* Shared Web Audio API context for UI sound effects and background music GainNode */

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
  if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

/* Probe whether the browser permits audio playback without a user gesture (waits at most timeoutMs) */
export async function probeSharedAudioContext(timeoutMs = 250) {
  const ctx = getSharedAudioContext(true);
  if (!ctx) return false;
  if (ctx.state === 'running') return true;

  let timer = 0;
  try {
    const resumePromise = ctx
      .resume()
      .then(() => ctx.state === 'running')
      .catch(() => false);
    const timeoutPromise = new Promise((resolve) => {
      timer = window.setTimeout(() => resolve(ctx.state === 'running'), timeoutMs);
    });
    const ok = await Promise.race([resumePromise, timeoutPromise]);
    return Boolean(ok || ctx.state === 'running');
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

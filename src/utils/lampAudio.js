/* Classic tactile wall-mounted light switch ON/OFF sound synthesizer (plays only on lamp toggle click) */

let switchCtx = null;

function getSwitchContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!switchCtx) {
    switchCtx = new AudioCtx();
  }
  if (switchCtx.state === 'suspended') {
    switchCtx.resume().catch(() => {});
  }
  return switchCtx;
}

function createNoiseBurst(ctx, durationSec) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const env = Math.pow(1 - i / length, 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  return src;
}

export function playLampSwitchSound(nextTheme) {
  const ctx = getSwitchContext();
  if (!ctx) return;

  const isTurningOn = nextTheme === 'light';
  const now = ctx.currentTime;

  /* 1. Tiny mechanical pre-snap (rocker spring catch) */
  const preNoise = createNoiseBurst(ctx, 0.012);
  const preFilter = ctx.createBiquadFilter();
  preFilter.type = 'bandpass';
  preFilter.frequency.setValueAtTime(isTurningOn ? 2400 : 1900, now);
  preFilter.Q.setValueAtTime(2.5, now);
  const preGain = ctx.createGain();
  preGain.gain.setValueAtTime(0.18, now);
  preGain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
  preNoise.connect(preFilter);
  preFilter.connect(preGain);
  preGain.connect(ctx.destination);
  preNoise.start(now);

  /* 2. Main physical switch clack (22ms later) */
  const snapAt = now + 0.022;
  const mainNoise = createNoiseBurst(ctx, 0.028);
  const mainFilter = ctx.createBiquadFilter();
  mainFilter.type = 'bandpass';
  mainFilter.frequency.setValueAtTime(isTurningOn ? 1650 : 1120, snapAt);
  mainFilter.Q.setValueAtTime(1.6, snapAt);
  const mainGain = ctx.createGain();
  mainGain.gain.setValueAtTime(0.36, snapAt);
  mainGain.gain.exponentialRampToValueAtTime(0.001, snapAt + 0.028);
  mainNoise.connect(mainFilter);
  mainFilter.connect(mainGain);
  mainGain.connect(ctx.destination);
  mainNoise.start(snapAt);

  /* 3. Subtle switch housing body thud */
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'triangle';
  bodyOsc.frequency.setValueAtTime(isTurningOn ? 260 : 175, snapAt);
  bodyOsc.frequency.exponentialRampToValueAtTime(isTurningOn ? 110 : 75, snapAt + 0.032);
  bodyGain.gain.setValueAtTime(0.24, snapAt);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, snapAt + 0.035);
  bodyOsc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  bodyOsc.start(snapAt);
  bodyOsc.stop(snapAt + 0.04);
}

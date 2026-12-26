// Lightweight Web Audio API tactile sound synthesizer for Duolingo-style feedback

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  peakGain = 0.08
) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context autoplay/sandbox blocks
  }
}

function triggerHapticTick(enabled: boolean, pattern: number | number[]) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore restricted haptic environments
  }
}

export function playTapSound(enabled: boolean) {
  if (!enabled) return;
  triggerHapticTick(enabled, 10);
  playTone(520, 0, 0.06, 'sine', 0.04);
}

export function playSuccessChime(enabled: boolean, combo = 1) {
  if (!enabled) return;
  triggerHapticTick(enabled, combo >= 2 ? [15, 35, 22] : 18);
  if (combo >= 2) {
    playTone(523.25, 0, 0.14, 'triangle', 0.07); // C5
    playTone(659.25, 0.07, 0.16, 'triangle', 0.07); // E5
    playTone(783.99, 0.14, 0.22, 'triangle', 0.08); // G5
    playTone(1046.5, 0.21, 0.3, 'sine', 0.08); // C6
    return;
  }
  playTone(523.25, 0, 0.14, 'triangle', 0.07); // C5
  playTone(783.99, 0.08, 0.24, 'sine', 0.08); // G5
}

export function playGentleErrorSound(enabled: boolean) {
  if (!enabled) return;
  triggerHapticTick(enabled, [24, 40, 24]);
  playTone(246.94, 0, 0.12, 'sine', 0.06); // B3
  playTone(196.0, 0.09, 0.18, 'sine', 0.06); // G3
}

export function playCelebrationFanfare(enabled: boolean) {
  if (!enabled) return;
  triggerHapticTick(enabled, [20, 40, 20, 40, 35]);
  playTone(523.25, 0, 0.14, 'triangle', 0.07); // C5
  playTone(659.25, 0.08, 0.14, 'triangle', 0.07); // E5
  playTone(783.99, 0.16, 0.16, 'triangle', 0.08); // G5
  playTone(1046.5, 0.25, 0.42, 'sine', 0.09); // C6
}

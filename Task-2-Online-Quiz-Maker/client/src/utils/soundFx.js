const MUTE_STORAGE_KEY = 'quizmaker_muted';

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    audioCtx = new AudioContextClass();
    return audioCtx;
  } catch {
    return null;
  }
}

export function isMuted() {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setMuted(muted) {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage write errors
  }
}

function playTone({
  frequency = 440,
  endFrequency = null,
  duration = 0.12,
  type = 'sine',
  volume = 0.08,
  delay = 0,
}) {
  if (isMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== null) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(endFrequency, 40),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Audio playback safely ignored if browser blocks or lacks Web Audio
  }
}

export function playSelect() {
  playTone({ frequency: 520, endFrequency: 620, duration: 0.07, type: 'triangle', volume: 0.06 });
}

export function playCorrect() {
  playTone({ frequency: 523.25, duration: 0.11, type: 'triangle', volume: 0.08, delay: 0 });
  playTone({ frequency: 659.25, duration: 0.14, type: 'triangle', volume: 0.08, delay: 0.07 });
  playTone({ frequency: 783.99, duration: 0.2, type: 'sine', volume: 0.07, delay: 0.14 });
}

export function playWrong() {
  playTone({ frequency: 240, endFrequency: 185, duration: 0.16, type: 'sawtooth', volume: 0.05, delay: 0 });
  playTone({ frequency: 190, endFrequency: 140, duration: 0.2, type: 'sawtooth', volume: 0.045, delay: 0.11 });
}

export function playTick() {
  playTone({ frequency: 880, duration: 0.045, type: 'square', volume: 0.03 });
}

export function playFinish(passed = true) {
  if (passed) {
    playTone({ frequency: 523.25, duration: 0.14, type: 'triangle', volume: 0.08, delay: 0 });
    playTone({ frequency: 659.25, duration: 0.14, type: 'triangle', volume: 0.08, delay: 0.09 });
    playTone({ frequency: 783.99, duration: 0.16, type: 'triangle', volume: 0.08, delay: 0.18 });
    playTone({ frequency: 1046.5, duration: 0.32, type: 'sine', volume: 0.09, delay: 0.27 });
  } else {
    playTone({ frequency: 392, duration: 0.18, type: 'triangle', volume: 0.07, delay: 0 });
    playTone({ frequency: 349.23, duration: 0.18, type: 'triangle', volume: 0.07, delay: 0.12 });
    playTone({ frequency: 329.63, duration: 0.28, type: 'sine', volume: 0.06, delay: 0.24 });
  }
}

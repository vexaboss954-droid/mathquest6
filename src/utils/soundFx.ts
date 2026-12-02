// Synthesized Web Audio API feedback for QuestMath 6 (no external audio assets needed)

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  type: 'correct' | 'wrong' | 'combo' | 'victory' | 'click',
  muted: boolean
): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (freq: number, start: number, duration: number, wave: OscillatorType = 'sine', gainVal = 0.08) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  if (type === 'click') {
    playNote(520, now, 0.05, 'triangle', 0.04);
  } else if (type === 'correct') {
    playNote(523.25, now, 0.12, 'triangle', 0.08);
    playNote(659.25, now + 0.08, 0.16, 'triangle', 0.09);
  } else if (type === 'combo') {
    playNote(587.33, now, 0.1, 'triangle', 0.08);
    playNote(783.99, now + 0.07, 0.1, 'triangle', 0.08);
    playNote(1046.5, now + 0.14, 0.2, 'sine', 0.09);
  } else if (type === 'wrong') {
    playNote(240, now, 0.14, 'sawtooth', 0.04);
    playNote(195, now + 0.1, 0.18, 'sawtooth', 0.04);
  } else if (type === 'victory') {
    playNote(523.25, now, 0.12, 'triangle', 0.08);
    playNote(659.25, now + 0.11, 0.12, 'triangle', 0.08);
    playNote(783.99, now + 0.22, 0.14, 'triangle', 0.09);
    playNote(1046.5, now + 0.34, 0.35, 'triangle', 0.1);
  }
}

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function beep(freq: number, duration: number, type: OscillatorType = "sine", delay = 0, gainVal = 0.16) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(ctx.destination);
  const t = ctx.currentTime + delay;
  gain.gain.setValueAtTime(gainVal, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sound = {
  click: () => beep(520, 0.08, "sine"),
  match: () => {
    beep(660, 0.1, "sine");
    beep(880, 0.12, "sine", 0.08);
    beep(1046, 0.16, "sine", 0.16);
  },
  error: () => beep(160, 0.15, "sawtooth"),
  win: () => {
    [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.2, "sine", i * 0.12));
  },
  lose: () => {
    beep(300, 0.3, "sawtooth");
    beep(200, 0.35, "sawtooth", 0.15);
  },
};

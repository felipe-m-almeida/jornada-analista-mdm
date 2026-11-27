// Efeitos sonoros sintetizados (sem arquivo de áudio).
let AC: AudioContext | null = null;
export const audio = { muted: false };

export function beep(f: number, d = 0.06, type: OscillatorType = 'square', v = 0.04, delay = 0) {
  if (audio.muted) return;
  try {
    if (!AC) AC = new AudioContext();
    const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch { /* sem áudio, segue o jogo */ }
}
export const SFX = {
  blip:  () => beep(880, 0.03),
  type:  () => beep(1200, 0.012, 'square', 0.015),
  step:  () => beep(90, 0.03, 'triangle', 0.03),
  ok:    () => { beep(660, 0.05); beep(990, 0.06, 'square', 0.04, 0.05); },
  hit:   () => beep(200, 0.12, 'sawtooth', 0.06),
  super: () => [523, 784, 1046].forEach((f, i) => beep(f, 0.08, 'square', 0.04, i * 0.06)),
  hurt:  () => beep(120, 0.18, 'sawtooth', 0.07),
  bad:   () => { beep(300, 0.1); beep(220, 0.15, 'square', 0.04, 0.1); },
  win:   () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.12, 'square', 0.04, i * 0.12)),
  learn: () => [392, 523, 659, 784].forEach((f, i) => beep(f, 0.1, 'triangle', 0.06, i * 0.09)),
  door:  () => [196, 262, 330].forEach((f, i) => beep(f, 0.14, 'square', 0.05, i * 0.1)),
  swoosh:() => [880, 660, 440, 330, 220].forEach((f, i) => beep(f, 0.05, 'square', 0.035, i * 0.04)),
};

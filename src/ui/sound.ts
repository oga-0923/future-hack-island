import { useGame } from '../store';

let ctx: AudioContext | null = null;
function note(f: number, at: number, len: number, vol: number, type: OscillatorType = 'triangle'): void {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + at;
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(ctx!.destination);
  o.start(t);
  o.stop(t + len);
}
/** 短い効果音（すべてその場で合成） */
export function play(kind: 'tap' | 'ok' | 'ng' | 'restore'): void {
  if (!useGame.getState().save.settings.sound) return;
  try {
    ctx ??= new AudioContext();
    if (kind === 'tap') note(520, 0, 0.07, 0.04);
    if (kind === 'ok') [660, 880].forEach((f, i) => note(f, i * 0.09, 0.28, 0.07));
    if (kind === 'ng') note(230, 0, 0.22, 0.05, 'sine');
    if (kind === 'restore') [392, 523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.7, 0.07));
  } catch {
    // 音が出せない端末では鳴らさない
  }
}

// 効果音とBGM。音源ファイルは使わず、その場で合成する
import { useGame } from '../store';

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    const lim = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(lim).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
const hz = (semi: number) => 261.63 * 2 ** (semi / 12);
function note(f: number, at: number, len: number, vol: number, type: OscillatorType = 'triangle', to?: number): void {
  const c = audio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0005, t + len);
  o.connect(g).connect(out!);
  o.start(t);
  o.stop(t + len + 0.02);
}
function noise(at: number, len: number, vol: number, freq: number): void {
  const c = audio(), n = Math.floor(c.sampleRate * len), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b;
  f.type = 'bandpass';
  f.frequency.value = freq;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(out!);
  s.start(c.currentTime + at);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
export type Sfx = 'tap' | 'ng' | 'restore' | 'clear' | 'charge' | 'open' | 'legend' | 'phaseup' | 'coin' | 'door' | 'wave' | 'warp' | 'lock' | 'bell' | 'rattle' | 'creak' | 'cast' | 'bite' | 'splash' | 'knock';
export function play(kind: Sfx | { combo: number }): void {
  if (!useGame.getState().save.settings.sound) return;
  try {
    // つづけて開けるほど、音が高く、厚くなる
    if (typeof kind === 'object') {
      const r = SCALE[Math.min(kind.combo, SCALE.length) - 1]!;
      [0, 4, 7].forEach((s, i) => note(hz(r + s + 12), i * 0.055, 0.36, 0.085));
      if (kind.combo >= 3) note(hz(r + 24), 0.17, 0.5, 0.05, 'sine');
      if (kind.combo >= 5) noise(0, 0.32, 0.1, 5200);
    } else if (kind === 'tap') note(hz(17), 0, 0.06, 0.04);
    else if (kind === 'coin') note(hz(24), 0, 0.12, 0.05, 'square', hz(29));
    else if (kind === 'door') { [0, 0.11].forEach((t) => note(170, t, 0.08, 0.16, 'sine', 90)); noise(0.24, 0.4, 0.05, 900); [12, 16, 19].forEach((s, i) => note(hz(s), 0.4 + i * 0.07, 0.5, 0.05)); }
    else if (kind === 'wave') { noise(0, 1.1, 0.16, 700); noise(0.5, 1.2, 0.1, 1500); [0, 7, 12].forEach((s, i) => note(hz(s), 0.15 + i * 0.16, 0.7, 0.05, 'sine')); }
    else if (kind === 'warp') { note(hz(0), 0, 0.42, 0.06, 'sine', hz(24)); noise(0, 0.4, 0.05, 2600); }
    else if (kind === 'lock') { noise(0, 0.16, 0.2, 500); note(120, 0.02, 0.24, 0.2, 'sine', 50); [0, 7].forEach((s, i) => note(hz(s), 0.24 + i * 0.09, 0.3, 0.06, 'square')); }
    else if (kind === 'bell') [19, 16, 12, 16, 19, 24].forEach((s, i) => note(hz(s), i * 0.12, 0.8, 0.07, 'sine'));
    else if (kind === 'rattle') Array.from({ length: 9 }, (_, i) => noise(i * 0.115, 0.07, 0.05 + i * 0.014, 700 + i * 90));
    else if (kind === 'creak') { [0, 0.34, 0.62, 0.9, 1.14].forEach((t, i) => note(150 + i * 26, t, 0.26, 0.05, 'sawtooth', 190 + i * 34)); [0, 4, 7, 12].forEach((s, i) => note(hz(s), 0.3 + i * 0.28, 1.3 - i * 0.2, 0.045, 'sine')); }
    else if (kind === 'cast') { noise(0, 0.28, 0.07, 2400); noise(0.48, 0.3, 0.13, 900); note(hz(12), 0.48, 0.2, 0.05, 'sine', hz(4)); }
    else if (kind === 'bite') [0, 0.13, 0.26].forEach((t) => note(hz(24), t, 0.11, 0.1, 'square', hz(28)));
    else if (kind === 'splash') { noise(0, 0.7, 0.22, 1300); noise(0.12, 0.5, 0.12, 3200); note(hz(2), 0, 0.5, 0.08, 'triangle', hz(19)); }
    else if (kind === 'knock') { note(210, 0, 0.09, 0.14, 'triangle', 130); noise(0, 0.06, 0.08, 1400); }
    else if (kind === 'ng') note(hz(-8), 0, 0.3, 0.09, 'sine', hz(-14));
    else if (kind === 'restore') [0, 5, 9, 12, 17].forEach((s, i) => note(hz(s), i * 0.11, 0.7, 0.08));
    else if (kind === 'charge') { note(90, 0, 1.7, 0.1, 'sawtooth', 760); noise(0.1, 1.6, 0.06, 900); }
    else if (kind === 'open') { noise(0, 0.5, 0.18, 3000); [7, 12, 16].forEach((s, i) => note(hz(s + 12), i * 0.06, 0.6, 0.08)); }
    else if (kind === 'legend') { noise(0, 0.9, 0.2, 5000); [0, 4, 7, 11, 14, 19, 24].forEach((s, i) => note(hz(s + 7), i * 0.075, 1.3, 0.08)); }
    else {
      const big = kind === 'phaseup';
      noise(0, big ? 1.1 : 0.6, big ? 0.32 : 0.2, 1900);
      note(big ? 58 : 82, 0, 0.6, 0.3, 'sine', 38);
      const mel = big ? [0, 0, 0, 5, 9, 7, 9, 12] : [0, 4, 7, 12];
      const when = big ? [0, 0.14, 0.28, 0.42, 0.7, 0.98, 1.12, 1.26] : [0, 0.12, 0.24, 0.4];
      mel.forEach((s, i) => { const last = i === mel.length - 1; [0, 4, 7].forEach((x) => note(hz(s + x), when[i]!, last ? 1.8 : 0.26, 0.055, 'sawtooth')); note(hz(s + 12), when[i]!, last ? 2 : 0.3, 0.08); });
    }
  } catch {
    // 音が出せない端末では鳴らさない
  }
}

// ---- BGM: 島はゆったり、挑戦中は同じ和音のまま拍が速くなる
const CHORDS = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [-5, -1, 2, 5]];
const TUNE = [16, 14, 12, -99, 11, 12, 7, -99, 9, 12, 14, 16, 14, -99, 11, 7];
let timer: ReturnType<typeof setInterval> | null = null;
let step = 0, at = 0;
export type Mood = 'off' | 'island' | 'run';
let mood: Mood = 'off';
export function music(m: Mood): void {
  mood = m;
  if (m === 'off') {
    if (timer) clearInterval(timer);
    timer = null;
    return;
  }
  if (timer) return;
  try {
    at = audio().currentTime + 0.1;
  } catch {
    return;
  }
  timer = setInterval(() => {
    const c = audio();
    if (document.hidden) { at = c.currentTime + 0.1; return; }
    if (at < c.currentTime) at = c.currentTime + 0.05;
    while (at < c.currentTime + 0.35) {
      const run = mood === 'run', len = run ? 0.2 : 0.3, t = at - c.currentTime, ch = CHORDS[Math.floor(step / 8) % 4]!;
      note(hz(ch[step % 4]! + (step % 8 > 3 ? 12 : 0)), t, len * 2.2, run ? 0.022 : 0.026, 'sine');
      if (step % 8 === 0) note(hz(ch[0]! - 12), t, len * 7, 0.05, 'triangle');
      if (run && step % 4 === 0) note(110, t, 0.13, 0.1, 'sine', 45);
      if (run && step % 4 === 2) noise(t, 0.07, 0.035, 7500);
      const tune = TUNE[Math.floor(step / 2) % 16]!;
      if (step % 2 === 0 && tune > -50 && Math.floor(step / 32) % 2) note(hz(tune), t, len * 3, 0.022);
      step += 1;
      at += len;
    }
  }, 90);
}

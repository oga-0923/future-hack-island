// 人物。4頭身ほどで、髪・服・小物を組み合わせて作る（住人も主人公も同じ作り）
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { around, ball, box, BRASS, CEDAR, cyl, GILT, IRON, knob, lamp, pigment, put, ring, rng, rod, row, shade, sheet, slab, TEAK, tube, turn, type Part, type V3 } from '../content/build';
import type { Look } from '../save';
import { Build } from './parts';

// ---- 顔。頭の丸みに沿わせて描く
/** 頭の輪かく [半径, 高さ]。あごへ向けて細くなる */
const SKULL = [[0, -0.262], [0.07, -0.255], [0.125, -0.226], [0.176, -0.166], [0.212, -0.085], [0.231, 0.01], [0.232, 0.09], [0.212, 0.17], [0.162, 0.236], [0.086, 0.274], [0, 0.284]];
const DEEP = 1.03;
const wide = (y: number) => { for (let i = 1; i < SKULL.length; i++) { const [r1, y1] = SKULL[i]!, [r0, y0] = SKULL[i - 1]!; if (y <= y1!) return r0! + ((r1! - r0!) * (y - y0!)) / (y1! - y0!); } return 0; };
const FACE = (() => {
  const n = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / n, x = (u - 0.5) * 0.36, y = -0.225 + v * 0.36, r = Math.max(0.01, wide(y) + 0.0035);
    pos.push(x, y, Math.sqrt(Math.max(0.0004, r * r - x * x)) * DEEP);
    uv.push(u, v);
    if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();
const faces = new Map<string, THREE.CanvasTexture>();
function face(kind: 'open' | 'blink', skin: string, brow: string): THREE.CanvasTexture {
  const id = `${kind}|${skin}|${brow}`, hit = faces.get(id);
  if (hit) return hit;
  const c = document.createElement('canvas'), g = c.getContext('2d')!, S = pigment(skin), ink = '#2c211e', dark = shade(S, 0.62), v = (s: string, a: number) => { const n = parseInt(s.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  c.width = c.height = 256;
  // 絵の具のない所も肌の色にしておく（ふちが白くにじまないように）
  g.fillStyle = v(S, 0.004);
  g.fillRect(0, 0, 256, 256);
  g.lineCap = g.lineJoin = 'round';
  // ほおの赤み
  for (const x of [58, 198]) { const q = g.createRadialGradient(x, 150, 2, x, 150, 28); q.addColorStop(0, 'rgba(196,84,62,.26)'); q.addColorStop(1, 'rgba(196,84,62,0)'); g.fillStyle = q; g.fillRect(x - 30, 120, 60, 60); }
  for (const s of [-1, 1]) {
    const x = 128 + s * 45, y = 122;
    if (kind === 'open') {
      g.fillStyle = '#f3ece0';
      g.beginPath(); g.ellipse(x, y, 15, 14, 0, 0, 7); g.fill();
      g.fillStyle = '#4b3527';
      g.beginPath(); g.ellipse(x - s * 1.5, y + 0.5, 10.5, 13, 0, 0, 7); g.fill();
      g.fillStyle = '#1b1413';
      g.beginPath(); g.ellipse(x - s * 1.5, y, 6, 8, 0, 0, 7); g.fill();
      g.fillStyle = '#fffaf0';
      g.beginPath(); g.ellipse(x + 2.5, y - 5.5, 3, 3.6, 0, 0, 7); g.fill();
      // まつげ。外へ向けて太くなる
      g.fillStyle = ink;
      g.beginPath(); g.moveTo(x - s * 16, y - 3); g.quadraticCurveTo(x - s * 4, y - 19, x + s * 13, y - 12); g.lineTo(x + s * 21, y - 9); g.quadraticCurveTo(x + s * 17, y - 5, x + s * 15, y - 3); g.quadraticCurveTo(x + s * 3, y - 14, x - s * 16, y - 3); g.fill();
      g.strokeStyle = v(dark, 0.6);
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x - 9, y + 15); g.quadraticCurveTo(x, y + 18, x + 9, y + 15); g.stroke();
    } else {
      g.strokeStyle = ink;
      g.lineWidth = 4.5;
      g.beginPath(); g.moveTo(x - 15, y); g.quadraticCurveTo(x, y + 9, x + 15, y); g.stroke();
    }
    g.fillStyle = v(shade(pigment(brow), 0.72), 0.92);
    g.beginPath(); g.moveTo(x - s * 15, y - 25); g.quadraticCurveTo(x, y - 36, x + s * 20, y - 27); g.quadraticCurveTo(x, y - 30, x - s * 14, y - 20); g.fill();
  }
  // 鼻の影と、口
  g.strokeStyle = v(dark, 0.55);
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(121, 152); g.quadraticCurveTo(128, 157, 135, 152); g.stroke();
  g.strokeStyle = shade(S, 0.42);
  g.lineWidth = 3.6;
  g.beginPath(); g.moveTo(111, 178); g.quadraticCurveTo(128, 188, 146, 176); g.stroke();
  g.strokeStyle = v(dark, 0.32);
  g.beginPath(); g.moveTo(121, 194); g.quadraticCurveTo(128, 197, 135, 194); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  faces.set(id, t);
  return t;
}

// ---- 髪。頭のてっぺんから、毛束を1本ずつ流す
const on = (a: number, t: number, k = 1): V3 => [Math.sin(a) * Math.sin(t) * 0.246 * k, 0.02 + Math.cos(t) * 0.284 * k, Math.cos(a) * Math.sin(t) * 0.25 * k];
/** a の向きへ、t0 から t1 まで頭に沿い、そこから drop だけ下がる毛束。sweep は横への流れ */
const lock = (c: string, a: number, t0: number, t1: number, r: number, o: { drop?: number; out?: number; sweep?: number; lift?: number } = {}): Part => {
  const { drop = 0, out = 0, sweep = 0, lift = 0 } = o, P = [0, 0.35, 0.7, 1].map((u): V3 => { const p = on(a + sweep * u * u, t0 + (t1 - t0) * u, 0.985); return [p[0], p[1] + Math.sin(u * Math.PI) * lift, p[2]]; });
  if (drop) { const e = P[3]!, x = Math.sin(a + sweep), z = Math.cos(a + sweep); P.push([e[0] + x * out * 0.6, e[1] - drop * 0.5, e[2] + z * out * 0.6], [e[0] + x * out, e[1] - drop, e[2] + z * out]); }
  return tube(c, P, r, r * (drop ? 0.55 : 0.4), 'hair', 7);
};
const HAIR_ = (kind: string, c: string): Part[] => {
  if (kind === 'none') return [];
  const f = rng(kind.length * 17 + 3), tone = (i: number) => shade(c, 0.84 + ((i * 5) % 7) * 0.05), out: Part[] = [];
  // 下地。すき間から肌が見えないように、頭をひとまわり大きくおおう
  out.push({ ...turn(shade(c, 0.86), Array.from({ length: 9 }, (_, i) => { const t = 1.72 - (i / 8) * 1.72; return [Math.max(0, Math.sin(t)) * 0.262, Math.cos(t) * 0.296]; }), [0, 0.02, -0.008], 'hair', 22), rot: [-0.4, 0, 0] });
  const around_ = (n: number, a0: number, a1: number, g: (a: number, i: number) => Part) => { for (let i = 0; i < n; i++) out.push(g(a0 + ((a1 - a0) * (i + 0.5)) / n + (f() - 0.5) * 0.06, i)); };
  const fringe = (len = 1.08) => around_(10, -1.08, 1.0, (a, i) => lock(tone(i), a * 0.92 + 0.02, 0.24, len + 0.13 + ((i * 3) % 4) * 0.045, 0.068, { sweep: 0.3, lift: 0.012 })), sides = (d: number, o: number) => { for (const s of [-1, 1]) for (const [k, a] of [1.12, 1.42].entries()) out.push(lock(tone(k + 2), s * a, 0.3, 1.5, 0.064, { drop: d * (k ? 1 : 0.8), out: o })); };
  if (kind === 'short') { fringe(); sides(0.07, 0); around_(13, 1.65, 4.63, (a, i) => lock(tone(i), a, 0.25, 1.95 + (i % 3) * 0.1, 0.07, { lift: 0.01 })); out.push(lock(tone(2), 2.6, 0.5, 0.1, 0.03, { lift: 0.09 })); }
  if (kind === 'bob') { fringe(1.16); sides(0.2, -0.015); around_(15, 1.5, 4.78, (a, i) => lock(tone(i), a, 0.2, 1.6, 0.06, { drop: 0.21 + (i % 2) * 0.015, out: 0.03 - (i % 3) * 0.012 })); }
  if (kind === 'long') { fringe(1.12); sides(0.36, 0.03); around_(15, 1.6, 4.68, (a, i) => lock(tone(i), a, 0.2, 1.62, 0.06, { drop: 0.46 + ((i * 3) % 4) * 0.035, out: 0.03 + (i % 2) * 0.02 })); }
  if (kind === 'bun') { around_(9, -1.1, 1.1, (a, i) => lock(tone(i), a, 1.16, 0.3, 0.064, { sweep: 0.12, lift: 0.014 })); around_(13, 1.2, 5.08, (a, i) => lock(tone(i), a, 1.86, 0.35, 0.066)); for (const s of [-1, 1]) out.push(lock(tone(3), s * 1.05, 0.9, 1.4, 0.022, { drop: 0.13, out: 0.012 })); out.push(ball(shade(c, 0.9), [0.2, 0.18, 0.2], [0, 0.36, -0.08], undefined, { m: 'hair' }), ...[0, 1, 2].map((i): Part => ({ ...ring(tone(i * 2), [0.2 - i * 0.045, 0.2 - i * 0.045, 1], [0, 0.335 + i * 0.045, -0.08], [Math.PI / 2 - 0.2, 0, i], { r: 0.034, m: 'hair' }) })), rod(BRASS, [0.014, 0.34, 0.014], [0, 0.37, -0.08], [0, 0, 1.2])); }
  if (kind === 'curly') for (let i = 0; i < 84; i++) { const t = Math.acos(1 - ((i + 0.5) / 84) * 1.42), a = i * 2.39996, p = on(a, t, 1.06 + f() * 0.1), front = Math.cos(a) > 0.35 && t > 1.3; if (front) continue; const q = 0.062 + f() * 0.022; out.push(ball(tone(i), [q * 2, q * 1.9, q * 2], p, undefined, { m: 'hair' })); if (i % 3 === 0) out.push(ring(shade(tone(i), 1.12), [q * 2.1, q * 2.1, 1], p, [f() * 3, f() * 3, 0], { r: 0.012, m: 'hair' })); }
  if (kind === 'spiky') { around_(8, -1.05, 1.05, (a, i) => lock(tone(i), a, 0.3, 1.08 + (i % 2) * 0.12, 0.07, { drop: 0.02, out: 0.075, lift: 0.045 })); around_(9, 1.2, 5.08, (a, i) => lock(tone(i), a, 0.35, 1.36 + (i % 3) * 0.14, 0.064, { drop: 0.0001 + (i % 2) * 0.04, out: 0.12, lift: 0.02 })); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, p = on(a, 0.42, 1), q = on(a + 0.12, 0.62, 1.42); out.push(tube(tone(i), [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.035, (p[2] + q[2]) / 2], q], 0.06, 0.006, 'hair', 6)); } }
  return out;
};

// ---- 頭の小物
const HEADS: Record<string, () => Part[]> = {
  glasses: () => [...[-1, 1].flatMap((s) => [ring('#3a2f2a', [0.128, 0.128, 1], [s * 0.074, -0.002, 0.238], [0, s * 0.24, 0], { r: 0.0075 }), tube('#3a2f2a', [[s * 0.132, 0.008, 0.215], [s * 0.226, 0.014, 0.08], [s * 0.236, -0.01, -0.03]], 0.0065)]), tube('#3a2f2a', [[-0.018, 0.012, 0.245], [0, 0.02, 0.25], [0.018, 0.012, 0.245]], 0.0065)],
  goggles: () => [...[-1, 1].flatMap((s) => put([turn(BRASS, [[0.062, -0.02], [0.074, -0.02], [0.08, 0.03], [0.066, 0.045], [0.054, 0.04]], [0, 0, 0], 'metal', 18, [Math.PI / 2 - 0.42, 0, 0]), cyl('#8fb7b4', [0.118, 0.012, 0.118], [0, 0.009, 0.024], [Math.PI / 2 - 0.42, 0, 0], { m: 'glass' })], s * 0.082, 0.17, 0.222, s * 0.2)), ring('#5b4030', [0.535, 0.535, 1], [0, 0.155, -0.012], [Math.PI / 2 - 0.12, 0, 0], { r: 0.02, m: 'cloth' })],
  shades: () => [...[-1, 1].map((s) => cyl('#8a3f5c', [0.155, 0.012, 0.13], [s * 0.076, 0, 0.243], [Math.PI / 2, 0, 0], { m: 'metal', n: 8 })), ...[-1, 1].map((s) => tube('#2f2a2c', [[s * 0.14, 0.03, 0.22], [s * 0.23, 0.02, 0.08], [s * 0.238, -0.01, -0.03]], 0.0085)), tube('#2f2a2c', [[-0.15, 0.036, 0.226], [0, 0.042, 0.256], [0.15, 0.036, 0.226]], 0.0095)],
  cap: () => [{ ...turn('#b4482f', [[0.282, 0.02], [0.285, 0.1], [0.25, 0.2], [0.17, 0.275], [0, 0.31]], [0, 0.03, -0.005], 'cloth', 24), n: 24 }, ...around(6, 1, (x, z) => tube(shade('#b4482f', 0.76), [[x * 0.286, 0.13, z * 0.286], [x * 0.252, 0.232, z * 0.252], [x * 0.17, 0.308, z * 0.17], [0, 0.343, 0]], 0.0055, 0.0055, 'cloth', 4)), slab('#a03f29', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * 0.235, Math.sin(a) * 0.23]; }), 0.018, [0, 0.062, 0.17], 'cloth', [Math.PI / 2 + 0.2, 0, 0]), knob('#b4482f', [0.04, 0.025, 0.04], [0, 0.345, 0]), ring('#e8dcc0', [0.13, 0.13, 1], [0, 0.17, 0.268], [-0.35, 0, 0], { r: 0.007 }), slab('#e8dcc0', [[-0.03, -0.03], [0.03, -0.03], [0, 0.04]], 0.008, [0, 0.17, 0.27], 'cloth', [-0.35, 0, 0])],
  catears: () => [ring('#39322f', [0.52, 0.52, 1], [0, 0.03, -0.02], undefined, { r: 0.012 }), ...[-1, 1].flatMap((s) => put([{ ...turn('#39322f', [[0.088, 0], [0.066, 0.07], [0.03, 0.14], [0, 0.17]], [0, 0, 0], 'cloth', 10), s: [1, 1, 0.5] as V3, rot: [0, 0, -s * 0.36] as V3 }, { ...turn('#c98a92', [[0.056, 0.01], [0.042, 0.06], [0, 0.128]], [0, 0, 0.026], 'cloth', 10), s: [1, 1, 0.5] as V3, rot: [0, 0, -s * 0.36] as V3 }], s * 0.155, 0.238, -0.01))],
  flowercrown: () => [ring('#6f8a4c', [0.565, 0.565, 1], [0, 0.155, -0.01], [Math.PI / 2 - 0.12, 0, 0], { r: 0.014, m: 'rope' }), ...around(11, 0.268, (x, z, i, a) => { const c = ['#e3a3ae', '#efe6d2', '#d9ab4a'][i % 3]!, y = 0.16 + z * 0.12; return put([...around(5, 0.034, (p, q) => ball(c, [0.044, 0.052, 0.02], [p, q, 0.01])), ball('#c98a3a', [0.03, 0.03, 0.026], [0, 0, 0.02]), slab('#7f9a55', [[0, 0], [0.045, 0.02], [0.09, 0], [0.045, -0.02]], 0.004, [0.02, -0.04, 0], 'plain', [0, 0, -0.5])], x, y, z - 0.01, a); })],
  antenna: () => [ring('#5d6a70', [0.53, 0.53, 1], [0, 0.03, -0.02], undefined, { r: 0.012 }), turn(BRASS, [[0, 0], [0.04, 0], [0.03, 0.03], [0, 0.04]], [0, 0.268, -0.02], 'metal', 12), ...Array.from({ length: 3 }, (_, i) => ring('#8b979b', [0.06 - i * 0.008, 0.06 - i * 0.008, 1], [0, 0.325 + i * 0.035, -0.02], [Math.PI / 2, 0, 0], { r: 0.007 })), tube('#8b979b', [[0, 0.3, -0.02], [0, 0.5, -0.02], [0.02, 0.6, -0.02]], 0.007, 0.005), lamp('ball', '#a8e4e0', [0.085, 0.085, 0.085], [0.02, 0.625, -0.02])],
  halo: () => [ring('#e6c987', [0.44, 0.44, 1], [0, 0.43, -0.02], [Math.PI / 2 - 0.12, 0, 0], { r: 0.012 }), { ...ring('#fff0bd', [0.4, 0.4, 1], [0, 0.43, -0.02], [Math.PI / 2 - 0.12, 0, 0], { r: 0.012 }), glow: true }, ...around(12, 0.225, (x, z, i, a) => rod('#e6c987', [0.007, i % 2 ? 0.045 : 0.08, 0.007], [x, 0.43 + z * 0.12, z - 0.02], [Math.PI / 2, 0, -a]))],
  crown: () => [turn(GILT, [[0.198, 0], [0.208, 0], [0.214, 0.018], [0.206, 0.03], [0.214, 0.085], [0.204, 0.085], [0.196, 0.03]], [0, 0.222, -0.01], 'metal', 28), ...around(8, 0.21, (x, z, i, a) => [slab(GILT, [[-0.052, 0], [0.052, 0], [0.018, 0.045], [0, i % 2 ? 0.075 : 0.12], [-0.018, 0.045]], 0.012, [x, 0.3, z - 0.01], 'metal', [-0.1, a, 0]), knob('#e9cf95', [0.03, 0.03, 0.03], [x * 1.03, i % 2 ? 0.385 : 0.43, z * 1.03 - 0.01]), knob(i % 2 ? '#4a7a86' : '#a3382f', [0.032, 0.032, 0.022], [x * 1.02, 0.263, z * 1.02 - 0.01])]), turn('#8a3a3a', [[0.195, 0.03], [0.17, 0.1], [0.08, 0.125], [0, 0.12]], [0, 0.222, -0.01], 'cloth', 20)],
  beret: () => [{ ...turn('#7d3a3c', [[0.225, 0], [0.24, 0.02], [0.315, 0.06], [0.3, 0.105], [0.18, 0.135], [0, 0.14]], [0.03, 0.18, -0.03], 'cloth', 26), rot: [-0.16, 0, -0.16] }, ring('#5d2a2c', [0.49, 0.49, 1], [0.02, 0.182, -0.02], [Math.PI / 2 - 0.16, 0.12, 0], { r: 0.014, m: 'cloth' }), tube('#5d2a2c', [[0.05, 0.31, -0.05], [0.06, 0.35, -0.05]], 0.01)],
  headphones: () => [tube('#3a3431', Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.292, Math.sin(a) * 0.33, -0.01]; }), 0.02, 0.02, 'cloth', 8), ...[-1, 1].flatMap((s) => [turn('#3f6a7c', [[0, 0], [0.078, 0], [0.09, 0.02], [0.08, 0.05], [0, 0.055]], [s * 0.262, -0.01, -0.005], 'metal', 20, [0, 0, -s * Math.PI / 2]), ring('#4d443e', [0.17, 0.17, 1], [s * 0.255, -0.01, -0.005], [0, Math.PI / 2, 0], { r: 0.024, m: 'cloth' }), ring(BRASS, [0.1, 0.1, 1], [s * 0.32, -0.01, -0.005], [0, Math.PI / 2, 0], { r: 0.005 })])],
};
// ---- 首から下の小物
const BODIES: Record<string, () => Part[]> = {
  scarf: () => [ring('#77577f', [0.27, 0.27, 1], [0, 1.13, 0.004], [Math.PI / 2 + 0.12, 0, 0], { r: 0.046, m: 'cloth' }), ring('#86658e', [0.25, 0.25, 1], [0, 1.165, 0.004], [Math.PI / 2 - 0.1, 0, 0], { r: 0.036, m: 'cloth' }), sheet('#77577f', [[0.03, 1.12, 0.15], [0.12, 1.12, 0.14], [0.14, 0.78, 0.17], [0.05, 0.78, 0.18]], 0, 0.008), ...row(5, 0.055, 0.135, (x) => rod('#77577f', [0.01, 0.05, 0.01], [x, 0.76, 0.175]))],
  cape: () => [sheet('#a23a2c', [[-0.17, 1.13, -0.09], [0.17, 1.13, -0.09], [0.31, 0.32, -0.36], [-0.31, 0.32, -0.36]], 0.05, 0.028), sheet('#6b4a35', [[-0.165, 1.12, -0.085], [0.165, 1.12, -0.085], [0.3, 0.33, -0.35], [-0.3, 0.33, -0.35]], 0.05, 0.028), tube('#a23a2c', [[-0.18, 1.11, -0.06], [-0.13, 1.14, 0.08], [0, 1.1, 0.125], [0.13, 1.14, 0.08], [0.18, 1.11, -0.06]], 0.03, 0.03, 'cloth', 7), knob(BRASS, [0.05, 0.05, 0.03], [0, 1.1, 0.16])],
  wings: () => [-1, 1].flatMap((s) => [tube('#8fa9a8', [[s * 0.06, 1, -0.17], [s * 0.3, 1.24, -0.27], [s * 0.56, 1.2, -0.3]], 0.022, 0.012, 'metal', 6), ...Array.from({ length: 7 }, (_, i): Part => { const u = i / 6, L = 0.58 - u * 0.24; return { ...slab(['#dfeae6', '#bcd6d8', '#a9bfd4'][i % 3]!, [[0, 0], [0.045, -L * 0.3], [0.042, -L * 0.75], [0, -L], [-0.04, -L * 0.7], [-0.042, -L * 0.3]], 0.008, [s * (0.54 - u * 0.4), 1.2 - Math.abs(u - 0.4) * 0.12, -0.29 + u * 0.06], 'cloth', [0.12, s * -0.2, s * (0.52 - u * 0.34)]) }; })]),
  ruff: () => [cyl('#efe8d8', [0.36, 0.03, 0.34], [0, 1.135, 0.005], undefined, { m: 'cloth' }), ...around(22, 0.168, (x, z, i, a) => ({ ...ring('#efe8d8', [0.075, 0.062, 1], [x, 1.135 + (i % 2) * 0.012, z + 0.005], [0, a + Math.PI / 2, 0], { r: 0.0065, m: 'cloth' }) }))],
  ruler: () => [box('#c79a44', [0.05, 0.92, 0.016], [0.06, 0.86, -0.2], [0, 0, 0.55], { m: 'metal' }), ...row(11, -0.4, 0.4, (t, i) => box('#4a3a22', [i % 5 ? 0.018 : 0.032, 0.005, 0.02], [0.06 - Math.sin(0.55) * t, 0.86 + Math.cos(0.55) * t, -0.2], [0, 0, 0.55])), knob(BRASS, [0.06, 0.06, 0.03], [-0.17, 1.24, -0.2])],
  brush: () => [rod('#8a5a3c', [0.03, 0.62, 0.03], [-0.1, 0.9, -0.19], [0, 0, -0.5]), ...[0.16, 0.24].map((t) => rod(BRASS, [0.036, 0.022, 0.036], [-0.1 + Math.sin(0.5) * t, 0.9 + Math.cos(0.5) * t, -0.19], [0, 0, -0.5], { m: 'metal' })), { ...turn('#2a2422', [[0.016, 0], [0.036, 0.05], [0.028, 0.1], [0, 0.17]], [-0.1 + Math.sin(0.5) * 0.3, 0.9 + Math.cos(0.5) * 0.3, -0.19], 'hair', 10), rot: [0, 0, -0.5] }],
};

// ---- 服。体の厚みは、横はばの7割ほど
const flat = (p: Part, k = 0.72): Part => ({ ...p, s: [1, 1, k] });
const belt = (y: number, r: number, c = '#5d4333'): Part[] => [flat(turn(c, [[r - 0.01, y - 0.026], [r + 0.008, y - 0.026], [r + 0.008, y + 0.026], [r - 0.01, y + 0.026]], [0, 0, 0], 'cloth', 22)), box(BRASS, [0.062, 0.056, 0.014], [0, y, (r + 0.012) * 0.72], undefined, { m: 'metal' }), box(c, [0.036, 0.03, 0.017], [0, y, (r + 0.012) * 0.72])];
const lapel = (c: string, w = 0.075, y0 = 1.13, y1 = 0.9): Part[] => [-1, 1].map((s) => slab(c, [[s * 0.018, 0], [s * (w + 0.03), 0.01], [s * (w + 0.018), -(y0 - y1) * 0.45], [s * 0.006, y1 - y0]], 0.014, [0, y0, 0.122], 'cloth', [-0.1, s * 0.14, 0]));
const neck = (skin: string): Part[] => [turn(skin, [[0, 1.08], [0.072, 1.08], [0.06, 1.15], [0.062, 1.24], [0, 1.24]], [0, 0, 0], 'plain', 14)];
const torso = (c: string, low = 0.6, hem = 0.19): Part => flat(turn(c, [[0, low], [hem, low], [hem * 0.97, low + 0.05], [0.163, 0.8], [0.178, 0.95], [0.186, 1.04], [0.158, 1.1], [0.085, 1.142], [0, 1.15]], [0, 0, 0], 'cloth', 24));
const hips = (c: string): Part => flat(turn(c, [[0, 0.5], [0.12, 0.51], [0.172, 0.57], [0.168, 0.7], [0, 0.72]], [0, 0, 0], 'cloth', 22), 0.76);
function body(look: Look): Part[] {
  const { top, bottom, skin } = look, dark = shade(pigment(top), 0.7), pale = '#ebe2cf', kit = look.outfit ?? 'jacket', out: Part[] = [];
  if (kit === 'doll') return [torso('#d9cdb4'), hips('#d9cdb4'), turn('#d9cdb4', [[0, 1.08], [0.06, 1.08], [0.055, 1.24], [0, 1.24]], [0, 0, 0], 'cloth', 12), ...[0.72, 0.95].map((y) => ring('#a8967a', [0.36, 0.266, 1], [0, y, 0], [Math.PI / 2, 0, 0], { r: 0.004 }))];
  out.push(...neck(skin), hips(bottom));
  if (kit === 'jacket') out.push(torso(top, 0.565, 0.2), flat(turn(dark, [[0.198, 0.562], [0.206, 0.562], [0.204, 0.6], [0.194, 0.6]], [0, 0, 0], 'cloth', 24)), slab(pale, [[-0.06, 0], [0.06, 0], [0, -0.13]], 0.012, [0, 1.128, 0.117], 'cloth', [-0.12, 0, 0]), ...lapel(dark), box(dark, [0.016, 0.33, 0.01], [0.004, 0.76, 0.124], [-0.03, 0, 0], { m: 'cloth' }), ...[0.68, 0.77, 0.86].map((y) => knob(BRASS, [0.022, 0.022, 0.014], [0.026, y, 0.128])), ...[-1, 1].flatMap((s) => [box(dark, [0.085, 0.08, 0.014], [s * 0.106, 0.665, 0.116], [0, s * 0.42, 0], { m: 'cloth' }), box(shade(dark, 0.86), [0.09, 0.026, 0.018], [s * 0.106, 0.702, 0.118], [0, s * 0.42, 0], { m: 'cloth' })]),
    // ななめがけの測量かばん
    tube('#6a4a36', [[-0.14, 1.1, 0.03], [-0.06, 0.98, 0.136], [0.08, 0.8, 0.13], [0.19, 0.64, 0.05]], 0.013, 0.013, 'cloth', 5), tube('#6a4a36', [[-0.14, 1.1, 0.02], [-0.08, 1, -0.13], [0.08, 0.8, -0.13], [0.19, 0.64, -0.02]], 0.013, 0.013, 'cloth', 5), box('#7d5a42', [0.075, 0.155, 0.2], [0.232, 0.56, 0.01], [0, 0, 0.05], { m: 'cloth', r: 0.02 }), box('#6a4a36', [0.084, 0.075, 0.208], [0.235, 0.61, 0.01], [0, 0, 0.05], { m: 'cloth', r: 0.02 }), knob(BRASS, [0.016, 0.03, 0.03], [0.28, 0.578, 0.01]));
  if (kit === 'coat') out.push(torso(top), flat(turn(top, [[0.158, 0.76], [0.2, 0.6], [0.25, 0.3], [0.24, 0.3], [0.19, 0.6]], [0, 0, 0], 'cloth', 26), 0.78), flat(turn(GILT, [[0.244, 0.3], [0.256, 0.3], [0.254, 0.32], [0.243, 0.32]], [0, 0, 0], 'cloth', 26), 0.78), box(dark, [0.02, 0.52, 0.012], [0, 0.58, 0.162], [-0.16, 0, 0], { m: 'cloth' }), ...lapel(dark, 0.09, 1.135, 0.84), ...[0, 1, 2].map((i) => box(pale, [0.1 - i * 0.018, 0.045, 0.02], [0, 1.12 - i * 0.042, 0.126 + i * 0.006], [-0.15, 0, 0], { m: 'cloth', r: 0.01 })), ...[-1, 1].flatMap((s) => [0.7, 0.78, 0.86].map((y) => knob(BRASS, [0.022, 0.022, 0.014], [s * 0.046, y, 0.124]))), ...belt(0.72, 0.172), tube(BRASS, [[0.05, 0.72, 0.135], [0.1, 0.64, 0.155], [0.13, 0.7, 0.125]], 0.005), cyl(BRASS, [0.056, 0.016, 0.056], [0.1, 0.62, 0.162], [Math.PI / 2, 0, 0], { m: 'metal' }));
  if (kit === 'overall') out.push(torso(top), flat(turn(bottom, [[0.171, 0.6], [0.178, 0.72], [0.17, 0.8]], [0, 0, 0], 'cloth', 24), 0.75), box(bottom, [0.2, 0.22, 0.02], [0, 0.89, 0.127], [-0.05, 0, 0], { m: 'cloth', r: 0.012 }), box(shade(bottom, 0.84), [0.11, 0.09, 0.014], [0, 0.9, 0.142], [-0.05, 0, 0], { m: 'cloth' }), ...[-1, 1].flatMap((s) => [tube(bottom, [[s * 0.082, 0.98, 0.128], [s * 0.096, 1.1, 0.07], [s * 0.09, 1.11, -0.04], [s * 0.06, 0.82, -0.13]], 0.019, 0.019, 'cloth', 5), knob(BRASS, [0.028, 0.028, 0.014], [s * 0.082, 0.975, 0.142])]), ...lapel(shade(pigment(top), 0.85), 0.06, 1.14, 1.06), ...belt(0.7, 0.184, '#7a5238'), box('#7a5238', [0.1, 0.12, 0.05], [-0.15, 0.62, 0.09], [0, -0.5, 0], { m: 'cloth', r: 0.015 }), rod(TEAK, [0.018, 0.17, 0.018], [-0.17, 0.71, 0.1], [0.1, 0, 0.1]), box(IRON, [0.07, 0.03, 0.03], [-0.178, 0.8, 0.108], [0, 0.4, 0.1], { m: 'metal' }), rod(IRON, [0.014, 0.15, 0.014], [-0.125, 0.7, 0.12], [0.05, 0, -0.1], { m: 'metal' }));
  if (kit === 'apron') out.push(torso(top), flat(turn(bottom, [[0.16, 0.76], [0.2, 0.6], [0.255, 0.26], [0.245, 0.26], [0.19, 0.6]], [0, 0, 0], 'cloth', 26), 0.8), sheet(pale, [[-0.12, 0.76, 0.128], [0.12, 0.76, 0.128], [0.17, 0.32, 0.205], [-0.17, 0.32, 0.205]], -0.012, 0.004), box(pale, [0.17, 0.24, 0.014], [0, 0.88, 0.13], [-0.05, 0, 0], { m: 'cloth' }), ...[-1, 1].flatMap((s) => [tube(pale, [[s * 0.07, 0.99, 0.13], [s * 0.09, 1.1, 0.07], [s * 0.05, 1.12, -0.05]], 0.013, 0.013, 'cloth', 5), box(shade(pale, 0.88), [0.085, 0.08, 0.01], [s * 0.065, 0.56, 0.17], [-0.17, 0, 0], { m: 'cloth' })]), ring(pale, [0.36, 0.266, 1], [0, 0.755, 0], [Math.PI / 2, 0, 0], { r: 0.016, m: 'cloth' }), ...lapel(dark, 0.06, 1.14, 1.04), rod('#c79a44', [0.012, 0.13, 0.012], [0.06, 0.62, 0.166], [-0.1, 0, 0.12]));
  if (kit === 'haori') out.push(flat(turn(bottom, [[0.165, 0.78], [0.182, 0.6], [0.176, 0.1], [0.166, 0.1], [0.16, 0.6]], [0, 0, 0], 'cloth', 26), 0.84), torso(top, 0.7, 0.182), ...[-1, 1].flatMap((s) => [sheet(top, [[s * 0.16, 1.1, 0.04], [s * 0.05, 1.12, 0.12], [s * 0.09, 0.36, 0.2], [s * 0.25, 0.36, 0.1]], 0, 0.006), tube(shade(pigment(top), 0.66), [[s * 0.06, 1.145, 0.05], [s * 0.052, 1.1, 0.126], [s * 0.086, 0.36, 0.204]], 0.015, 0.015, 'cloth', 5)]), sheet(top, [[-0.17, 1.11, -0.09], [0.17, 1.11, -0.09], [0.24, 0.36, -0.2], [-0.24, 0.36, -0.2]], 0.02, 0.012), ...[-1, 1].map((s) => slab(pale, [[s * -0.01, -0.12], [s * 0.05, 0], [s * 0.076, 0], [s * 0.012, -0.14]], 0.012, [0, 1.14, 0.122 + (s > 0 ? 0.006 : 0)], 'cloth', [-0.1, 0, 0])), flat(turn('#c9a45c', [[0.172, 0.72], [0.182, 0.72], [0.18, 0.86], [0.17, 0.86]], [0, 0, 0], 'cloth', 24)), ring('#8d3b30', [0.385, 0.285, 1], [0, 0.79, 0], [Math.PI / 2, 0, 0], { r: 0.01, m: 'rope' }), box('#c9a45c', [0.2, 0.16, 0.07], [0, 0.82, -0.17], undefined, { m: 'cloth', r: 0.03 }), tube('#ece3d0', [[-0.05, 0.96, 0.126], [0, 0.93, 0.14], [0.05, 0.96, 0.126]], 0.009, 0.009, 'rope', 5));
  if (kit === 'doublet') out.push(torso(top, 0.64, 0.182), flat(turn(top, [[0.16, 0.72], [0.215, 0.58], [0.205, 0.58], [0.15, 0.7]], [0, 0, 0], 'cloth', 14), 0.78), ...around(12, 1, (x, z) => tube(GILT, [[x * 0.166, 0.71, z * 0.124], [x * 0.217, 0.58, z * 0.166]], 0.0065, 0.0065, 'cloth', 4)), ...[-0.075, 0, 0.075].map((x) => tube(GILT, [[x * 0.8, 1.1, 0.12], [x, 0.94, 0.132 - Math.abs(x) * 0.15], [x * 0.8, 0.74, 0.12]], 0.0075, 0.0075, 'cloth', 5)), ...row(4, 0.78, 1.04, (y) => knob(BRASS, [0.024, 0.024, 0.014], [0, y, 0.136])), ...belt(0.715, 0.17), ...[-1, 1].map((s) => flat(turn(bottom, [[0, 0.44], [0.07, 0.44], [0.112, 0.5], [0.1, 0.6], [0, 0.62]], [s * 0.088, 0, 0], 'cloth', 14), 1)));
  if (kit === 'smock') out.push(torso(pale), ...[-1, 1].flatMap((s) => [sheet(top, [[s * 0.17, 1.1, 0.03], [s * 0.055, 1.12, 0.12], [s * 0.075, 0.48, 0.175], [s * 0.23, 0.48, 0.08]], 0, 0.006), sheet(top, [[s * 0.172, 1.1, 0.03], [s * 0.172, 1.1, -0.06], [s * 0.235, 0.48, -0.1], [s * 0.235, 0.48, 0.08]], 0, 0.004), box(dark, [0.075, 0.075, 0.012], [s * 0.132, 0.66, 0.15], [-0.08, s * 0.4, 0], { m: 'cloth' })]), sheet(top, [[-0.17, 1.11, -0.08], [0.17, 1.11, -0.08], [0.235, 0.48, -0.16], [-0.235, 0.48, -0.16]], 0.02, 0.008), ...lapel(dark, 0.08, 1.14, 0.92), ...belt(0.68, 0.178), tube('#a3382f', [[-0.03, 1.12, 0.128], [0, 1.1, 0.14], [0.03, 1.12, 0.128]], 0.02, 0.02, 'cloth', 6), sheet('#a3382f', [[-0.015, 1.1, 0.14], [0.02, 1.1, 0.14], [0.045, 0.98, 0.15], [-0.03, 0.97, 0.15]], 0, 0.004), rod('#ece2ca', [0.05, 0.34, 0.05], [0.17, 0.62, -0.12], [0.2, 0, 0.5], { m: 'cloth' }), ...[-0.012, 0.014].map((d, i) => rod(i ? '#8d3b30' : '#c79a44', [0.012, 0.12, 0.012], [-0.13 + d, 0.72, 0.158], [0, 0, d * 4])));
  return out;
}
const legParts = (look: Look): Part[] => {
  if (look.outfit === 'doll') return [turn('#d9cdb4', [[0, 0], [0.074, 0], [0.05, -0.28], [0.045, -0.54], [0, -0.55]], [0, 0, 0], 'cloth', 12)];
  const c = look.bottom, tall = look.outfit === 'coat' || look.outfit === 'overall' || !look.outfit, boot = look.outfit === 'haori' ? '#e6dcc6' : tall ? '#5a4032' : '#4a3a34', h = tall ? -0.33 : -0.43;
  return [turn(c, [[0, 0.02], [0.088, 0.01], [0.082, -0.16], [0.066, -0.3], [0.066, h - 0.02], [0, h - 0.02]], [0, 0, 0], 'cloth', 14), ...(tall ? [] : [turn(shade(pigment(c), 0.8), [[0.064, h - 0.01], [0.074, h - 0.01], [0.074, h + 0.035], [0.064, h + 0.035]], [0, 0, 0], 'cloth', 14)]),
    turn(boot, [[0, h + 0.01], [0.071, h + 0.012], [0.073, h - 0.012], [0.058, h - 0.03], [0.054, -0.5], [0.062, -0.55], [0, -0.56]], [0, 0, 0], 'cloth', 14), box(boot, [0.112, 0.085, 0.215], [0, -0.535, 0.038], undefined, { m: 'cloth', r: 0.04 }), box(shade(boot, 0.56), [0.12, 0.028, 0.228], [0, -0.582, 0.038], undefined, { r: 0.012 }), box(shade(boot, 0.56), [0.1, 0.034, 0.06], [0, -0.575, -0.045]), ...(tall ? [0, 1, 2].map((i) => tube('#d9cbb0', [[-0.026, -0.44 - i * 0.026, 0.056 + i * 0.012], [0.026, -0.432 - i * 0.026, 0.056 + i * 0.012]], 0.0055, 0.0055, 'rope', 4)) : [])];
};
const armParts = (look: Look, s: number): Part[] => {
  const c = look.outfit === 'smock' ? '#ebe2cf' : look.top, k = look.skin, dark = shade(pigment(c), 0.72);
  if (look.outfit === 'doll') return [turn('#d9cdb4', [[0, 0.02], [0.056, 0], [0.04, -0.2], [0, -0.22]], [0, 0, 0], 'cloth', 12)];
  const hand: Part[] = [ball(k, [0.074, 0.088, 0.06], [0, -0.405, 0.004]), ...[-0.022, 0, 0.022].map((z) => tube(k, [[0, -0.42, z], [s * -0.004, -0.455, z + 0.003], [s * -0.014, -0.476, z + 0.004]], 0.0135, 0.011, 'plain', 6)), tube(k, [[0, -0.392, 0.026], [s * -0.016, -0.425, 0.045]], 0.0145, 0.012, 'plain', 6)];
  if (look.outfit === 'haori') return [ball(c, [0.15, 0.13, 0.14], [0, -0.02, 0], undefined, { m: 'cloth' }), flat(turn(c, [[0, 0.02], [0.062, 0], [0.078, -0.16], [0.125, -0.36], [0.112, -0.36], [0.05, -0.2], [0, -0.2]], [0, 0, 0], 'cloth', 16), 0.7), ring('#ece3d0', [0.25, 0.25, 1], [0, -0.355, 0], [Math.PI / 2, 0, 0], { r: 0.007, m: 'cloth' }), turn(k, [[0, -0.2], [0.033, -0.2], [0.03, -0.38], [0, -0.38]], [0, 0, 0], 'plain', 10), ...hand];
  const puff = look.outfit === 'doublet', roll = look.outfit === 'overall' || look.outfit === 'apron';
  return [ball(c, puff ? [0.19, 0.17, 0.18] : [0.142, 0.13, 0.13], [0, -0.012, 0], undefined, { m: 'cloth' }), ...(puff ? around(7, 0.074, (x, z) => tube(GILT, [[x * 0.6, 0.06, z * 0.6], [x * 1.27, -0.012, z * 1.22], [x * 0.7, -0.09, z * 0.7]], 0.007, 0.007, 'cloth', 4)) : []), turn(c, roll ? [[0, 0], [0.066, 0], [0.062, -0.2], [0, -0.2]] : [[0, 0], [0.066, 0], [0.057, -0.17], [0.055, -0.2], [0.05, -0.35], [0, -0.35]], [0, 0, 0], 'cloth', 14), turn(roll ? shade(pigment(c), 0.84) : dark, roll ? [[0.05, -0.17], [0.07, -0.17], [0.071, -0.215], [0.05, -0.215]] : [[0.045, -0.305], [0.06, -0.305], [0.062, -0.355], [0.045, -0.355]], [0, 0, 0], 'cloth', 14), ...(roll ? [] : [knob(BRASS, [0.016, 0.016, 0.016], [s * 0.058, -0.33, 0.012])]), turn(k, [[0, -0.18], [0.042, -0.19], [0.04, -0.27], [0.03, -0.38], [0, -0.38]], [0, 0, 0], 'plain', 10), ...hand];
};
const headParts = (look: Look): Part[] => look.outfit === 'doll' ? [flat(turn('#e2d7bf', SKULL, [0, 0, 0], 'cloth', 24), DEEP), turn(CEDAR, [[0, 0.27], [0.03, 0.27], [0.02, 0.31], [0, 0.33]], [0, 0, 0], 'wood', 10), ...(HEADS[look.extra]?.() ?? [])] : [
  flat(turn(look.skin, SKULL, [0, 0, 0], 'plain', 28), DEEP), ball(look.skin, [0.034, 0.036, 0.04], [0, -0.052, 0.236]), ...[-1, 1].flatMap((s) => [ball(look.skin, [0.044, 0.09, 0.066], [s * 0.228, -0.022, -0.012], [0, s * 0.3, 0]), ball(shade(pigment(look.skin), 0.78), [0.02, 0.05, 0.034], [s * 0.245, -0.02, -0.002])]),
  ...HAIR_(look.hair, look.hairColor), ...(HEADS[look.extra]?.() ?? []),
];

/** 立ち姿をまるごと1つの形にしたもの（画面の中の絵に使う） */
export const figure = (l: Look): Part[] => [...body(l), ...(BODIES[l.extra]?.() ?? []), ...put(headParts(l), 0, 1.44, 0), ...[-1, 1].flatMap((s) => [...put(armParts(l, s), s * 0.225, 1.055, 0), ...put(legParts(l), s * 0.092, 0.6, 0)])];
export const faceMesh = (l: Look, y: number): THREE.Mesh => { const m = new THREE.Mesh(FACE, new THREE.MeshLambertMaterial({ map: face('open', l.skin, l.hairColor), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.y = y; return m; };

export function Person({ look, walking, scale = 1 }: { look: Look; walking?: React.RefObject<boolean>; scale?: number }) {
  const body_ = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null), legR = useRef<THREE.Group>(null), armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null);
  const faceMat = useRef<THREE.MeshLambertMaterial>(null);
  const seed = useMemo(() => Math.random() * 10, []);
  const amp = useRef(0), doll = look.outfit === 'doll', id = Object.values(look).join('|');
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + seed;
    amp.current += ((walking?.current ? 1 : 0) - amp.current) * Math.min(1, dt * 10);
    const s = Math.sin(t * 9) * amp.current;
    if (legL.current) legL.current.rotation.x = s * 0.7;
    if (legR.current) legR.current.rotation.x = -s * 0.7;
    if (armL.current) armL.current.rotation.x = -s * 0.6 + (doll ? 0 : Math.sin(t * 1.8) * 0.02 - 0.05);
    if (armR.current) armR.current.rotation.x = s * 0.6 + (doll ? 0 : Math.sin(t * 1.8 + 1) * 0.02 - 0.05);
    if (doll) return;
    if (body_.current) { body_.current.position.y = Math.abs(Math.cos(t * 9)) * 0.045 * amp.current + Math.sin(t * 1.8) * 0.005; body_.current.rotation.x = amp.current * 0.05; }
    if (head.current) head.current.rotation.set(Math.sin(t * 0.7) * 0.02, Math.sin(t * 0.43) * 0.06 * (1 - amp.current), Math.sin(t * 0.9) * 0.015);
    if (faceMat.current) {
      const m = face(t % 4.3 < 0.13 ? 'blink' : 'open', look.skin, look.hairColor);
      if (faceMat.current.map !== m) faceMat.current.map = m;
    }
  });
  return (
    <group scale={scale}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02} geometry={SHADE} material={SHADES} />
      <group ref={body_}>
        {([[-0.092, legL], [0.092, legR]] as const).map(([x, r]) => <group key={x} ref={r} position={[x, 0.6, 0]}><Build id={`leg|${id}`} parts={() => legParts(look)} ground={false} firm /></group>)}
        <Build id={`body|${id}`} parts={() => [...body(look), ...(BODIES[look.extra]?.() ?? [])]} ground={false} firm />
        {([[-1, armL], [1, armR]] as const).map(([s, r]) => <group key={s} ref={r} position={[s * 0.2, 1.055, 0]} rotation-z={s * 0.13}><Build id={`arm|${s}|${id}`} parts={() => armParts(look, s)} ground={false} firm /></group>)}
        <group ref={head} position-y={1.44}>
          <Build id={`head|${id}`} parts={() => headParts(look)} ground={false} firm />
          {!doll && <mesh geometry={FACE} renderOrder={1}><meshLambertMaterial ref={faceMat} map={face('open', look.skin, look.hairColor)} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></mesh>}
        </group>
      </group>
    </group>
  );
}
/** 足もとの影。まん中が濃く、ふちはぼける */
const SHADE = (() => { const g = new THREE.CircleGeometry(0.34, 24), p = g.getAttribute('position'), c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c.set([0.09, 0.1, 0.12, i ? 0 : 0.5], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; })();
const SHADES = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });

// 建物。形も色も、あとから何度でも変えられる。扉の大きさと位置は world/town.tsx の HomeDoor と合わせる
import { around, awning, barrel, board, BRASS, brick, CEDAR, CHAR, crate, door_, flower_, four, gable, GILT, GRANITE, IRON, knob, lamp, leaf, LEAFY, mix, OAK, pane, plank, pool, post, pot, put, ring, rng, rod, ROPE, row, sconce, shade, sheet, slab, STEEL, stone, TEAK, tube, turn, wall, window_, wood, type Part } from './build';

export interface Design { shape: string; roof: string; deco: string; floors: number; wall: string; top: string; door: string }
export const FLOOR_H = 1.7;
const BASE = 0.14;
/** 1つの階の壁。四角は柱と梁を見せ、丸と六角は帯をまわす */
function storey(d: Design, i: number, w: number, f: number, y: number, last: boolean, seed: number): Part[] {
  const out: Part[] = [], T = i % 2 ? CEDAR : TEAK, r = rng(seed + i * 7), shut = mix(d.door, '#6b6259', 0.18), low = mix(CHAR, d.top, 0.12);
  if (d.shape === 'round' || d.shape === 'hex') {
    const n = d.shape === 'hex' ? 6 : 26, m = d.shape === 'hex' ? 1 : 1, R = f * m;
    out.push(turn(d.wall, [[0, y], [R, y], [R - 0.02, y + FLOOR_H], [0, y + FLOOR_H]], [0, 0, 0], 'plaster', n));
    if (!i) out.push(turn(low, [[R + 0.035, y], [R + 0.035, y + 0.46], [R - 0.05, y + 0.5]], [0, 0, 0], 'board', n), turn(shade(T, 0.9), [[R - 0.02, y + 0.46], [R + 0.06, y + 0.46], [R + 0.06, y + 0.53], [R - 0.02, y + 0.53]], [0, 0, 0], 'wood', n));
    out.push(turn(T, [[R - 0.05, y + FLOOR_H - 0.12], [R + 0.055, y + FLOOR_H - 0.12], [R + 0.055, y + FLOOR_H], [R - 0.05, y + FLOOR_H]], [0, 0, 0], 'wood', n));
    if (d.shape === 'hex') out.push(...around(6, R / Math.cos(Math.PI / 6) - 0.01, (x, z, _k, a) => wood(T, [0.12, FLOOR_H, 0.12], [x, y + FLOOR_H / 2, z], [0, a, 0]), Math.PI / 6));
    const spots = d.shape === 'hex' ? [1, 2, 3, 4, 5] : [1.05, 2.1, 3.14, 4.18, 5.23], arch = d.shape === 'round';
    for (const s of spots) { const a = d.shape === 'hex' ? (s * Math.PI) / 3 : s, k = arch ? 0.985 : 1.005; out.push(...put(window_(0.44, 0.6, { arch, shut: i ? undefined : undefined, box: r() > 0.62 ? '#b8523f' : undefined }), Math.sin(a) * R * k, y + 0.98, Math.cos(a) * R * k, a)); }
    if (i) out.push(...put(window_(0.6, 0.72, { arch, bars: 1, box: '#c98a7a' }), 0, y + 0.92, R * (arch ? 0.985 : 1.005)));
    return out;
  }
  const h = w / 2;
  out.push(wall(d.wall, [w - 0.04, FLOOR_H, w - 0.04], [0, y + FLOOR_H / 2, 0]));
  out.push(...four(h - 0.05, h - 0.05, (x, z) => wood(T, [0.14, FLOOR_H, 0.14], [x, y + FLOOR_H / 2, z])));
  for (const s of [-1, 1]) for (const [k, t] of [[FLOOR_H - 0.07, 0.13], ...(i ? [[0.05, 0.11]] : [])] as [number, number][]) out.push(wood(T, [w - 0.1, t, 0.06], [0, y + k, s * (h - 0.01)]), wood(T, [0.06, t, w - 0.1], [s * (h - 0.01), y + k, 0]));
  if (!i) {
    // 腰板（焼杉）と、見切りの横木
    for (const s of [-1, 1]) out.push(board(low, [0.035, 0.46, w - 0.24], [s * h, y + 0.23, 0]), wood(shade(T, 0.9), [0.07, 0.05, w - 0.2], [s * h, y + 0.48, 0]));
    out.push(board(low, [w - 0.24, 0.46, 0.035], [0, y + 0.23, -h]), wood(shade(T, 0.9), [w - 0.2, 0.05, 0.07], [0, y + 0.48, -h]));
    for (const s of [-1, 1]) out.push(board(low, [h - 0.62, 0.46, 0.035], [s * (h + 0.42) / 2 + s * 0.02, y + 0.23, h]), wood(shade(T, 0.9), [h - 0.6, 0.05, 0.07], [s * (h + 0.42) / 2 + s * 0.02, y + 0.48, h]), ...put(window_(0.36, 0.5, { box: s > 0 ? '#c98a7a' : undefined }), s * 0.85, y + 1.02, h));
  } else {
    out.push(...put(window_(0.64, 0.74, { shut, bars: 1, box: last ? '#b8523f' : undefined }), 0, y + 0.92, h), ...[-1, 1].map((s) => wood(T, [0.07, 0.62, 0.05], [s * (h - 0.36), y + 0.44, h - 0.005], [0, 0, s * 0.75])));
  }
  for (const s of [-1, 1]) out.push(...put(window_(0.56, 0.64, { shut, box: i && s > 0 ? '#d2a03d' : undefined }), s * h, y + 0.99, -0.1, (s * Math.PI) / 2));
  return [...out, ...put(window_(0.6, 0.6), 0.3, y + 1, -h, Math.PI)];
}
export function houseParts(d: Design): Part[] {
  const many = d.shape === 'round' ? 26 : d.shape === 'hex' ? 6 : 4, boxy = many === 4, seed = d.floors * 5 + d.shape.length * 3 + d.roof.length, out: Part[] = [];
  const wide = (i: number) => (d.shape === 'step' ? 2.6 - i * 0.5 : boxy ? 2.5 : 2.7), face = (i: number) => (d.shape === 'hex' ? (wide(i) / 2) * Math.cos(Math.PI / 6) : wide(i) / 2);
  out.push(boxy ? stone(GRANITE, [2.84, BASE + 0.08, 2.84], [0, 0.07, 0], undefined, { r: 0.04 }) : turn(GRANITE, [[0, 0], [1.44, 0], [1.44, BASE + 0.03], [0, BASE + 0.04]].map(([r, y]) => [d.shape === 'hex' ? r! * 0.92 : r!, y!]), [0, 0, 0], 'stone', many));
  for (let i = 0; i < d.floors; i++) {
    const y = BASE + i * FLOOR_H;
    out.push(...storey(d, i, wide(i), face(i), y, i === d.floors - 1, seed));
    if (i && d.shape === 'step') {
      // 段々の上は、手すりと鉢のある小さなテラス
      const q = wide(i - 1) / 2;
      out.push(plank(OAK, [q * 2 + 0.08, 0.05, q * 2 + 0.08], [0, y + 0.02, 0]), ...[-1, 1].flatMap((s) => [wood(CEDAR, [q * 2, 0.05, 0.05], [0, y + 0.42, s * q]), wood(CEDAR, [0.05, 0.05, q * 2], [s * q, y + 0.42, 0]), ...row(7, -q + 0.04, q - 0.04, (x) => [wood(CEDAR, [0.03, 0.4, 0.03], [x, y + 0.22, s * q]), wood(CEDAR, [0.03, 0.4, 0.03], [s * q, y + 0.22, x])])]), ...[[-q + 0.12, q - 0.12], [q - 0.12, q - 0.12]].flatMap(([x, z], k) => [...put(pot(k ? '#7a8f86' : undefined, 0.5), x!, y + 0.04, z!), leaf(k ? '#c98a7a' : LEAFY, [0.28, 0.26, 0.28], [x!, y + 0.27, z!], k ? 'bloom' : 'ivy', 10)]));
    }
  }
  const f0 = face(0), n = d.floors - 1, w = wide(n), y = BASE + d.floors * FLOOR_H, W = d.shape === 'hex' ? w * 0.866 : w;
  // 玄関。ひさし・灯り・踏み石・鉢
  out.push(...put(door_(d.door), 0, BASE, f0), ...put(sconce(), 0.56, 1.32, f0 + 0.01), stone(shade(GRANITE, 1.06), [1.02, 0.14, 0.42], [0, 0.06, f0 + 0.24], undefined, { r: 0.035 }), pool('#ffc97a', 1.7, [0, 0.05, f0 + 0.9]));
  if (d.deco === 'awning') out.push(...awning(d.top, 2.3, 0.72, 1.86, f0 + 0.03, 0.36));
  else out.push({ g: 'box', m: 'tile', c: d.top, s: [1.08, 0.07, 0.46], at: [0, 1.62, f0 + 0.19], rot: [0.42, 0, 0] }, wood(CEDAR, [1.12, 0.06, 0.05], [0, 1.52, f0 + 0.4]), ...[-0.44, 0.44].map((x) => tube(CEDAR, [[x, 1.28, f0 + 0.02], [x, 1.42, f0 + 0.18], [x, 1.52, f0 + 0.36]], 0.024, 0.024, 'wood', 5)));
  const side = f0 + (boxy ? 0.14 : -0.12), k = rng(seed)();
  out.push(...put(pot(), -0.72, 0.06, side), leaf(LEAFY, [0.34, 0.36, 0.34], [-0.72, 0.52, side], 'ivy', 14), leaf(k > 0.5 ? '#c98a7a' : '#d2b15a', [0.3, 0.26, 0.3], [-0.72, 0.64, side], 'bloom', 9));
  if (boxy) out.push(...put(k > 0.4 ? barrel() : crate(0.42, 0.36, 0.36), f0 + 0.12, 0.02, 0.8, 0.3, 0.8), leaf(LEAFY, [0.16, 1.1, 0.7], [-f0 - 0.03, 0.78, -0.86], 'ivy', 22), tube(shade(STEEL, 0.75), [[f0 + 0.05, y - 0.05, f0 - 0.12], [f0 + 0.05, 0.3, f0 - 0.12], [f0 + 0.14, 0.18, f0 - 0.1]], 0.028));
  else out.push(leaf(LEAFY, [0.6, 1, 0.3], [-f0 * 0.72, 0.72, -f0 * 0.74], 'ivy', 20), ...put(barrel(), f0 * 0.76, 0.05, f0 * 0.76, 0, 0.72));

  let peak = y;
  if (d.roof === 'gable') {
    const h = 1.12;
    out.push(slab(d.wall, [[-W / 2 + 0.03, 0], [W / 2 - 0.03, 0], [0, h * 0.86]], W - 0.1, [0, y, 0], 'plaster'), ...gable(d.top, W + 0.62, h, W + 0.5, y - 0.12));
    for (const s of [-1, 1]) out.push(wood(TEAK, [W - 0.1, 0.11, 0.05], [0, y + 0.02, s * (W / 2 - 0.04)]), wood(TEAK, [0.08, h * 0.74, 0.05], [0, y + h * 0.36, s * (W / 2 - 0.04)]), ...put([pane('#ffcf87', [0.26, 0.26, 0.03], [0, 0, 0], [0, 0, Math.PI / 4]), ...[0, 1, 2, 3].map((q) => wood('#d9cfba', [0.32, 0.04, 0.05], [Math.sin(q * 1.5708 + 0.785) * 0.14, Math.cos(q * 1.5708 + 0.785) * 0.14, 0.01], [0, 0, -(q * 1.5708 + 0.785)]))], 0, y + h * 0.36, s * (W / 2 - 0.01), s > 0 ? 0 : Math.PI));
    peak = y + h + 0.1;
  } else if (d.roof === 'cone') {
    const R = W / 2 + 0.3;
    out.push(turn(d.top, [[0, 0], [R - 0.06, 0], [R, 0.05], [R * 0.7, 0.36], [R * 0.4, 0.88], [R * 0.14, 1.5], [0.03, 1.8]], [0, y - 0.05, 0], boxy ? 'tile' : 'shingle', many), turn(CEDAR, [[R - 0.16, -0.07], [R - 0.03, -0.07], [R - 0.01, 0.03], [R - 0.16, 0.03]], [0, y - 0.05, 0], 'wood', many));
    if (many < 9) out.push(...around(many, 1, (x, z) => { const q = 1 / Math.cos(Math.PI / many), p = (r: number, h: number) => [x * r * q, y - 0.02 + h, z * r * q]; return tube(shade(d.top, 0.78), [p(R, 0.05), p(R * 0.7, 0.36), p(R * 0.4, 0.88), p(R * 0.14, 1.5), p(0.02, 1.8)], 0.065, 0.05, 'plain', 6); }, Math.PI / many));
    out.push(turn(BRASS, [[0, 0], [0.09, 0], [0.05, 0.08], [0.09, 0.16], [0.03, 0.26], [0, 0.42]], [0, y + 1.7, 0], 'metal', 10));
    peak = y + 1.98;
  } else if (d.roof === 'dome') {
    const R = W / 2, prof = (o: number) => Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * (Math.PI / 2 - 0.1); return [Math.cos(a) * (R + o), 0.16 + Math.sin(a) * (R * 0.84 + o)]; });
    out.push(boxy ? wood(CEDAR, [W + 0.26, 0.14, W + 0.26], [0, y + 0.05, 0]) : turn(CEDAR, [[0, -0.02], [R + 0.13, -0.02], [R + 0.13, 0.12], [0, 0.14]], [0, y, 0], 'wood', many), turn(d.top, prof(-0.01), [0, y, 0], 'metal', 26), ...around(boxy ? 8 : 12, 1, (x, z) => tube(shade(d.top, 0.76), prof(0.01).map(([r, h]) => [x * r!, y + h!, z * r!]), 0.03, 0.022, 'metal', 5)));
    const t = y + 0.16 + R * 0.84;
    out.push(turn('#d9cfba', [[0.2, -0.06], [0.24, -0.06], [0.24, 0.02], [0.2, 0.02]], [0, t, 0], 'wood', 8), ...around(8, 0.18, (x, z) => post('#d9cfba', [0.03, 0.26, 0.03], [x, t + 0.14, z])), pane('#ffcf87', [0.22, 0.22, 0.22], [0, t + 0.12, 0]), turn(shade(d.top, 0.86), [[0, 0.26], [0.26, 0.26], [0.18, 0.36], [0, 0.46]], [0, t, 0], 'metal', 12), knob(BRASS, [0.09, 0.13, 0.09], [0, t + 0.5, 0]));
    peak = t + 0.54;
  } else {
    const R = W / 2 + 0.1, green = d.roof === 'garden', lip = green ? 0.2 : 0.3;
    out.push(turn(d.top, [[0, 0.06], [R - 0.12, 0.06], [R - 0.12, lip], [R, lip], [R, -0.02], [0, -0.02]].reverse(), [0, y, 0], green ? 'board' : 'plaster', many), turn(shade(GRANITE, 1.1), [[R - 0.16, lip], [R + 0.04, lip], [R + 0.04, lip + 0.05], [R - 0.16, lip + 0.05]], [0, y, 0], 'plaster', many));
    peak = y + lip;
    if (green) {
      out.push(turn('#5b4a34', [[0, 0.14], [R - 0.13, 0.14]], [0, y, 0], 'soil', many), leaf(LEAFY, [W * 0.92, 0.3, W * 0.92], [0, y + 0.2, 0], 'ivy', 60), ...around(5, W * 0.3, (x, z, i) => (i % 2 ? [leaf('#c98a7a', [0.5, 0.42, 0.5], [x, y + 0.4, z], 'bloom', 16)] : put(flower_(['#d2b15a', '#e4dac3', '#b8523f'][i % 3]!, 0.42, 1.2, i + 3), x, y + 0.2, z))), tube('#6b5442', [[0.1, y + 0.1, -0.1], [0.14, y + 0.5, -0.12], [0.08, y + 0.95, -0.1]], 0.05, 0.025, 'bark', 6), leaf(shade(LEAFY, 1.1), [0.86, 0.62, 0.86], [0.08, y + 1.1, -0.1], 'leaf', 40));
    } else out.push(plank(OAK, [W * 0.6, 0.05, W * 0.6], [0, y + 0.08, 0]), ...put(crate(0.4, 0.32, 0.36), -W * 0.24, y + 0.08, -W * 0.24, 0.3), ...put(pot(undefined, 0.8), W * 0.3, y + 0.06, -W * 0.28), leaf(LEAFY, [0.44, 0.5, 0.44], [W * 0.3, y + 0.52, -W * 0.28], 'ivy', 16), ...[-1, 1].map((s) => rod(IRON, [0.03, 0.9, 0.03], [s * W * 0.36, y + 0.45, W * 0.12])), tube(ROPE, [[-W * 0.36, y + 0.86, W * 0.12], [0, y + 0.78, W * 0.12], [W * 0.36, y + 0.86, W * 0.12]], 0.008, 0.008, 'rope', 4), ...[[-0.5, '#e4dac3', 0.42], [0, d.door, 0.5], [0.46, '#e4dac3', 0.36]].map(([x, c, h]) => sheet(c as string, [[(x as number) - 0.2, y + 0.82, W * 0.12], [(x as number) + 0.2, y + 0.82, W * 0.12], [(x as number) + 0.19, y + 0.82 - (h as number), W * 0.12 + 0.04], [(x as number) - 0.19, y + 0.82 - (h as number), W * 0.12 + 0.04]], 0, 0.03)));
  }
  if (d.deco === 'chimney') { const x = W * 0.3, z = -W * 0.18; out.push(brick('#a5674f', [0.42, 1.5, 0.42], [x, y + 0.66, z]), stone(GRANITE, [0.54, 0.09, 0.54], [x, y + 1.44, z]), ...[-0.09, 0.09].map((e) => turn('#a65f41', [[0.05, 0], [0.085, 0], [0.07, 0.24], [0.085, 0.27], [0.05, 0.27]], [x + e, y + 1.48, z], 'plaster', 10))); }
  if (d.deco === 'star') out.push(tube(IRON, [[0, peak - 0.1, 0], [0, peak + 0.5, 0]], 0.025, 0.018), ring(BRASS, [0.62, 0.62, 1], [0, peak + 0.78, 0], undefined, { r: 0.014 }), ...[0, Math.PI / 2].map((a): Part => ({ g: 'slab', m: 'metal', c: GILT, s: [1, 1, 0.05], at: [0, peak + 0.78, 0], rot: [0, a, 0], p: Array.from({ length: 10 }, (_, i) => { const t = (i * Math.PI) / 5 + Math.PI / 2, r = i % 2 ? 0.12 : 0.29; return [Math.cos(t) * r, Math.sin(t) * r]; }) })), lamp('ball', '#ffd98c', [0.13, 0.13, 0.13], [0, peak + 0.78, 0]));
  if (d.deco === 'flag') out.push(tube(IRON, [[0, peak - 0.1, 0], [0, peak + 1.3, 0]], 0.022, 0.014), knob(BRASS, [0.09, 0.09, 0.09], [0, peak + 1.32, 0]), sheet(d.door, [[0.02, peak + 1.24, 0], [0.8, peak + 1.16, 0.05], [0.62, peak + 0.96, 0.06], [0.02, peak + 0.8, 0]], 0, 0.06));
  return out;
}

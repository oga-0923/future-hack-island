// 画面の中で使う絵。平たいイラストを別に描かず、島にある物と同じ形から起こす
import { ball, box, BRASS, CEDAR, cyl, IRON, knob, leaf, LEAFY, mix, OAK, put, ring, row, shade, slab, TEAK, turn, wood, plank, type Part, type V3 } from '../content/build';
import { freshDesign, houseParts } from '../content/goods';
import { TOWN_SHAPES } from '../content/shapes-town';
import type { Look } from '../save';
import { lighthouse } from './landmarks';
import { picture } from './model';
import { faceMesh, figure } from './person';
import { dinghy } from './town';

const key = (l: Look) => Object.values(l).join('|');
/** 胸から上の姿 */
export const portrait = (l: Look): string => picture(`bust|${key(l)}`, () => figure(l), { size: [208, 208], look: [0, 1.44, 0], eye: [0.62, 1.56, 3.1], fov: 17.5, add: () => faceMesh(l, 1.44) });
/** 舟に乗った姿。右へ進む */
export const voyager = (l: Look): string => picture(`voy|${key(l)}`, () => [...put(dinghy(), 0, 0, 0, Math.PI / 2), ...put(figure(l), -0.42, 0.1, 0, 0.75)], { size: [640, 560], look: [0, 1.08, 0], eye: [0.5, 1.9, 9], fov: 19.5, add: () => { const m = faceMesh(l, 1.44); m.rotation.y = 0.75; m.position.x = -0.42; m.position.y += 0.1; return m; } });

const mound = (w: number, d: number): Part[] => [
  { ...turn('#cdb88f', [[0, -0.5], [1.06, -0.5], [1, 0.02], [0.9, 0.12], [0, 0.14]], [0, 0, 0], 'soil', 34), s: [w, 1, d] }, { ...turn('#7d9455', [[0.92, 0.06], [0.88, 0.3], [0.7, 0.46], [0, 0.6]], [0, 0, 0], 'plain', 34), s: [w, 1, d] },
];
const tree = TOWN_SHAPES.tree!, pine = TOWN_SHAPES.pine!;
/** 海の向こうに見える、行き先 */
export const isle = (town: boolean): string => picture(`isle|${town}`, () => town ? [
  ...mound(6.4, 3.4), ...put(houseParts({ ...freshDesign(), floors: 2 }), -2.5, 0.4, 0.2, 0.35, 0.8), ...put(houseParts({ ...freshDesign(), top: '#3f7fd6', door: '#e4573d' }), 0.35, 0.42, 0.6, -0.2, 0.8), ...put(TOWN_SHAPES.windmill!('#a8452f'), 3.1, 0.36, -0.1, -0.3, 0.92), ...put(tree(LEAFY), -4.5, 0.2, 0, 0, 0.8), ...put(tree('#6f8a4c'), 4.8, 0.2, 0.2, 1, 0.66), ...put(pine('#5b7a4a'), 1.7, 0.5, -1.1, 0, 0.8),
] : [
  ...mound(6.4, 3.4), ...put(lighthouse(3, true, '#22B08A'), 1.6, 0.4, 0, -0.2, 0.62), ...put(tree(LEAFY), -1, 0.45, 0.6, 0, 0.92), ...put(tree('#6f8a4c'), -2.9, 0.3, -0.2, 2, 0.8), ...put(pine('#5b7a4a'), -4.3, 0.2, 0.3, 0, 0.84), ...put(pine('#5b7a4a'), 4.4, 0.25, 0, 1, 0.7), leaf('#6a8049', [1.4, 0.7, 0.9], [3.3, 0.6, 0.7], 'leaf', 40),
], { size: [640, 420], look: [0, 3.15, 0], eye: [1, 3.9, 24], fov: 22.5 });

// ---- 宝箱。ふた・箱・留め金を別々に描いて、画面の上で動かす
const strap = '#7c6338', W = 1.56, D = 0.92;
const nails = (x: number, y0: number, y1: number, n: number, z: number): Part[] => row(n, y0, y1, (y) => knob(BRASS, [0.034, 0.034, 0.024], [x, y, z]));
const CHEST: Record<'lid' | 'base' | 'clasp', () => Part[]> = {
  base: () => [
    ...row(4, 0.22, 0.8, (y, i) => plank(shade(CEDAR, 0.86 + ((i * 3) % 4) * 0.06), [W - 0.04, 0.186, D - 0.03], [0, y, 0])), box('#2f231b', [W - 0.12, 0.02, D - 0.12], [0, 0.892, 0]), wood(TEAK, [W + 0.06, 0.1, D + 0.06], [0, 0.13, 0]), wood(shade(OAK, 0.9), [W + 0.05, 0.055, D + 0.05], [0, 0.868, 0]),
    ...[-0.66, -0.3, 0.3, 0.66].flatMap((x) => [box(strap, [0.1, 0.74, 0.02], [x, 0.51, D / 2 + 0.002], undefined, { m: 'metal' }), ...nails(x, 0.24, 0.78, 4, D / 2 + 0.016)]),
    ...[-1, 1].flatMap((s) => [slab(BRASS, [[0, 0], [s * 0.2, 0], [s * 0.16, 0.06], [s * 0.06, 0.08], [s * 0.05, 0.2], [0, 0.24]], 0.02, [s * -0.8, 0.09, D / 2 + 0.028], 'metal'), ring(IRON, [0.16, 0.2, 1], [s * 0.81, 0.52, 0.1], [0, Math.PI / 2, 0], { r: 0.018 })]), ...[-0.62, 0.62].map((x) => ball(IRON, [0.17, 0.13, 0.17], [x, 0.06, 0.3], undefined, { m: 'metal' })),
  ],
  lid: () => [
    ...Array.from({ length: 9 }, (_, i) => { const a = ((i + 0.5) / 9) * Math.PI; return plank(shade(CEDAR, 0.88 + ((i * 5) % 4) * 0.06), [W - 0.04, 0.05, 0.19], [0, 0.93 + Math.sin(a) * 0.47, Math.cos(a) * (D / 2 - 0.02)], [Math.PI / 2 - a, 0, 0]); }), wood(shade(OAK, 0.95), [W + 0.05, 0.075, D + 0.05], [0, 0.935, 0]), ...[-1, 1].map((s) => slab(shade(CEDAR, 0.8), Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * (D / 2 - 0.02), Math.sin(a) * 0.47]; }), 0.05, [s * (W / 2 - 0.02), 0.93, 0], 'wood', [0, Math.PI / 2, 0])),
    ...[-0.66, -0.3, 0.3, 0.66].flatMap((x) => Array.from({ length: 14 }, (_, i): Part[] => { const a = ((i + 0.5) / 14) * Math.PI, at: V3 = [x, 0.94 + Math.sin(a) * 0.5, Math.cos(a) * (D / 2 + 0.008)]; return [box(strap, [0.1, 0.02, 0.13], at, [Math.PI / 2 - a, 0, 0], { m: 'metal' }), ...(i % 2 ? [] : [knob(BRASS, [0.034, 0.034, 0.034], [x, at[1] + Math.sin(a) * 0.012, at[2] + Math.cos(a) * 0.012])])]; }).flat()),
  ],
  clasp: () => [slab(BRASS, [[-0.17, 0.16], [0.17, 0.16], [0.19, 0.02], [0.13, -0.16], [0, -0.24], [-0.13, -0.16], [-0.19, 0.02]], 0.03, [0, 0.84, D / 2 + 0.04], 'metal'), slab(mix(BRASS, '#3a2c18', 0.35), [[-0.13, 0.12], [0.13, 0.12], [0.145, 0.02], [0.1, -0.13], [0, -0.19], [-0.1, -0.13], [-0.145, 0.02]], 0.02, [0, 0.84, D / 2 + 0.055], 'metal'), cyl('#1d1712', [0.075, 0.02, 0.075], [0, 0.87, D / 2 + 0.068], [Math.PI / 2, 0, 0]), slab('#1d1712', [[-0.018, 0.02], [0.018, 0.02], [0.036, -0.12], [-0.036, -0.12]], 0.02, [0, 0.86, D / 2 + 0.068], 'plain'), ...[[-0.14, 0.12], [0.14, 0.12], [-0.13, -0.1], [0.13, -0.1]].map(([x, y]) => knob('#e6cd92', [0.03, 0.03, 0.02], [x!, 0.84 + y!, D / 2 + 0.06]))],
};
export const chest = (k: keyof typeof CHEST): string => picture(`chest|${k}`, CHEST[k], { size: [480, 432], look: [0, 0.9, 0], eye: [0, 2.7, 14], fov: 7.3 });

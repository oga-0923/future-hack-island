// 形の部品。建物も小物も、ここの部品を並べたデータで書く（3Dにする所は world/model.ts）
export type V3 = [number, number, number];
/** 素材。描き方は world/skin.ts */
export type Mat = 'plain' | 'plaster' | 'plank' | 'board' | 'wood' | 'stone' | 'brick' | 'tile' | 'metal' | 'cloth' | 'cobble' | 'soil' | 'bark' | 'rope' | 'shingle' | 'tin' | 'glass' | 'lamp' | 'water' | 'hair';
/** 葉のかたまりの種類 */
export type Leaf = 'leaf' | 'needle' | 'bloom' | 'ivy';
export interface Part {
  /** box 角を落とした箱／cyl・cup・cone・hex・pyramid・ball・dome 回転体／lathe 輪かく p を回した形／tube 点 p を通る管／slab 多角形 p の板／sheet 4点 p に張った布／leaf 葉のかたまり／pool 地面に落ちる明かり */
  g: 'box' | 'ball' | 'cyl' | 'cup' | 'cone' | 'pyramid' | 'hex' | 'dome' | 'prism' | 'ring' | 'gem' | 'rock' | 'lathe' | 'tube' | 'slab' | 'sheet' | 'leaf' | 'pool';
  c: string;
  s: V3;
  at: V3;
  rot?: V3;
  glow?: boolean;
  m?: Mat;
  leaf?: Leaf;
  p?: number[][];
  /** 角や、葉の枚数 */
  n?: number;
  /** 角の丸み・管の細さ */
  r?: number;
  /** まとめて動かした跡 [x, y, z, 向き, 大きさ]。内側から順にかける */
  t?: [number, number, number, number, number][];
}

/** 顔料。記録に残っている明るい色を、日に焼けた絵の具の色に直して使う */
const ink = new Map<string, string>();
export function pigment(c: string): string {
  let hit = ink.get(c);
  if (hit) return hit;
  const v = parseInt(c.slice(1), 16), r = (v >> 16) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
  const l = 0.3 * r + 0.59 * g + 0.11 * b, sat = Math.max(r, g, b) - Math.min(r, g, b), k = sat > 0.42 ? 0.74 : 0.86;
  // くすませて、わずかに黄みへ寄せる
  const f = (x: number, w: number) => Math.round(Math.max(0, Math.min(1, (l + (x - l) * k) * w)) * 255).toString(16).padStart(2, '0');
  ink.set(c, (hit = `#${f(r, 0.965)}${f(g, 0.945)}${f(b, 0.9)}`));
  return hit;
}
/** 明るさを変える。k は 1 で同じ */
export const shade = (c: string, k: number): string => `#${[16, 8, 0].map((s) => Math.round(Math.max(0, Math.min(255, ((parseInt(c.slice(1), 16) >> s) & 255) * k))).toString(16).padStart(2, '0')).join('')}`;
/** 画面で使う、染めた布の色。生成りの文字をのせても、紙に書いても読める濃さ */
export const dye = (c: string): string => shade(pigment(c), 0.74);
export const mix = (a: string, b: string, k: number): string => `#${[16, 8, 0].map((s) => { const x = (parseInt(a.slice(1), 16) >> s) & 255, y = (parseInt(b.slice(1), 16) >> s) & 255; return Math.round(x + (y - x) * k).toString(16).padStart(2, '0'); }).join('')}`;
/** 決まった並びの乱数 */
export const rng = (seed: number) => { let s = (seed * 48271 + 11) % 2147483647 || 7; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };

// 島で使う色
export const LIME = '#ece4d3', CEDAR = '#8a6545', CHAR = '#453c37', OAK = '#a98058', TEAK = '#6f4f38', IRON = '#39414a', STEEL = '#8d979c', BRASS = '#c39a4a', COPPER = '#a8653f', PATINA = '#6f9f8d', GRANITE = '#a7a297', SLATE = '#5d6a74', KAWARA = '#5b646c', BENGARA = '#a8452f', INDIGO = '#34506e', CANVAS = '#e7dcc2', MOSS = '#6f8a4c', LEAFY = '#5f8a4a', ROPE = '#c0a578', GILT = '#d6a83c';

const mk = (g: Part['g'], m: Mat) => (c: string, s: V3, at: V3, rot?: V3, more?: Partial<Part>): Part => ({ g, m, c, s, at, rot, ...more });
export const wood = mk('box', 'wood'), plank = mk('box', 'plank'), board = mk('box', 'board'), wall = mk('box', 'plaster'), stone = mk('box', 'stone'), brick = mk('box', 'brick'), tile = mk('box', 'tile'), iron = mk('box', 'metal'), box = mk('box', 'plain'), cloth = mk('box', 'cloth'), pane = mk('box', 'glass'), tin = mk('box', 'tin'), shingle = mk('box', 'shingle');
export const cyl = mk('cyl', 'plain'), post = mk('cyl', 'wood'), rod = mk('cyl', 'metal'), cup = mk('cup', 'plain'), cone = mk('cone', 'plain'), ball = mk('ball', 'plain'), knob = mk('ball', 'metal'), dome = mk('dome', 'metal'), ring = mk('ring', 'metal'), gem = mk('gem', 'plain'), rock = mk('rock', 'plain'), lamp = (g: Part['g'], c: string, s: V3, at: V3, rot?: V3): Part => ({ g, c, s, at, rot, m: 'lamp', glow: true });
/** 輪かく [半径, 高さ] を回した形 */
export const turn = (c: string, p: number[][], at: V3 = [0, 0, 0], m: Mat = 'plain', n?: number, rot?: V3): Part => ({ g: 'lathe', c, m, s: [1, 1, 1], at, p, n, rot });
/** 点を通る管。r0 から r1 へ細くなる */
export const tube = (c: string, p: number[][], r0: number, r1 = r0, m: Mat = 'metal', n = 7): Part => ({ g: 'tube', c, m, s: [r0, r1, 1], at: [0, 0, 0], p, n });
/** 多角形の板。厚みは d */
export const slab = (c: string, p: number[][], d: number, at: V3, m: Mat = 'wood', rot?: V3): Part => ({ g: 'slab', c, m, s: [1, 1, d], at, p, rot });
/** 4点に張った布。たるみと波 */
export const sheet = (c: string, p: V3[], sag = 0.06, ripple = 0, m: Mat = 'cloth'): Part => ({ g: 'sheet', c, m, s: [sag, ripple, 1], at: [0, 0, 0], p });
export const leaf = (c: string, s: V3, at: V3, kind: Leaf = 'leaf', n?: number): Part => ({ g: 'leaf', c, s, at, leaf: kind, n });
/** 夜だけ見える、足もとの明かり */
export const pool = (c: string, r: number, at: V3): Part => ({ g: 'pool', c, s: [r, 1, r], at });
/** まとめて動かす */
export const put = (ps: Part[], x: number, y: number, z: number, ry = 0, k = 1): Part[] => ps.map((q) => ({ ...q, t: [...(q.t ?? []), [x, y, z, ry, k]] }));
export const four = (x: number, z: number, f: (x: number, z: number, i: number) => Part): Part[] => [f(-x, -z, 0), f(x, -z, 1), f(-x, z, 2), f(x, z, 3)];
/** 円の上に n 個。3つめは番号、4つめは外を向く角度 */
export const around = (n: number, r: number, f: (x: number, z: number, i: number, a: number) => Part | Part[], from = 0): Part[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return f(Math.sin(a) * r, Math.cos(a) * r, i, a); }).flat();
export const row = (n: number, a: number, b: number, f: (x: number, i: number) => Part | Part[]): Part[] => Array.from({ length: n }, (_, i) => f(n < 2 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1), i)).flat();

// ---- よく使う組み合わせ
/** 窓。わくの前面が z = 0。shut は雨戸の色 */
export function window_(w: number, h: number, o: { frame?: string; shut?: string; arch?: boolean; box?: string; bars?: number } = {}): Part[] {
  const f = o.frame ?? '#d9cfba', t = 0.055, out: Part[] = [];
  out.push(pane('#ffcf87', [w, h, 0.03], [0, 0, -0.012]));
  for (const s of [-1, 1]) out.push(wood(f, [t, h + t, 0.085], [(s * w) / 2, 0, 0.015]));
  out.push(wood(f, [w + t * 2.6, t * 1.1, 0.11], [0, h / 2 + t / 2, 0.02]), stone('#c4bba8', [w + 0.2, 0.06, 0.16], [0, -h / 2 - 0.045, 0.035]));
  for (let i = 1; i <= (o.bars ?? 1); i++) out.push(wood(f, [0.026, h, 0.045], [-w / 2 + (w * i) / ((o.bars ?? 1) + 1), 0, 0.012]));
  out.push(wood(f, [w, 0.026, 0.045], [0, h * 0.12, 0.012]));
  if (o.arch) out.push(slab(f, Array.from({ length: 9 }, (_, i) => { const a = (Math.PI * i) / 8; return [Math.cos(a) * (w / 2 + t), Math.sin(a) * w * 0.3]; }), 0.08, [0, h / 2 + 0.05, 0.02]));
  if (o.shut) for (const s of [-1, 1]) {
    const x = s * (w / 2 + w * 0.26 + 0.045);
    out.push(board(o.shut, [w * 0.48, h + 0.05, 0.035], [x, 0, 0.03]), ...[-0.3, 0.3].map((k) => wood(shade(o.shut!, 0.8), [w * 0.46, 0.045, 0.025], [x, h * k, 0.056])));
  }
  if (o.box) out.push(wood(CEDAR, [w + 0.12, 0.13, 0.16], [0, -h / 2 - 0.13, 0.11]), leaf(LEAFY, [w + 0.12, 0.2, 0.2], [0, -h / 2 - 0.02, 0.12], 'ivy', 9), leaf(o.box, [w + 0.08, 0.17, 0.18], [0, -h / 2 + 0.05, 0.14], 'bloom', 8));
  return out;
}
/** 扉（0.7 × 1.2）。前面が z = 0 */
export function door_(c: string, o: { w?: number; h?: number; lite?: boolean } = {}): Part[] {
  const w = o.w ?? 0.7, h = o.h ?? 1.2, f = shade(TEAK, 0.9), out: Part[] = [];
  for (const s of [-1, 1]) out.push(wood(f, [0.08, h + 0.1, 0.13], [s * (w / 2 + 0.04), h / 2 + 0.03, 0]));
  out.push(wood(f, [w + 0.24, 0.1, 0.17], [0, h + 0.09, 0.01]), board(c, [w, h, 0.07], [0, h / 2, 0.01]));
  out.push(...[0.18, 0.62].map((k) => iron(IRON, [w * 0.66, 0.045, 0.02], [-w * 0.14, h * k, 0.055])), ring(BRASS, [0.1, 0.1, 0.1], [w * 0.32, h * 0.47, 0.062], undefined, { r: 0.011 }), knob(BRASS, [0.05, 0.05, 0.04], [w * 0.32, h * 0.52, 0.055]));
  if (o.lite !== false) out.push(pane('#ffcf87', [w * 0.34, w * 0.34, 0.02], [0, h * 0.8, 0.05], [0, 0, Math.PI / 4]), ...[-1, 1].flatMap((s) => [wood(f, [w * 0.4, 0.03, 0.03], [s * w * 0.12, h * 0.8 + w * 0.12, 0.055], [0, 0, (-s * Math.PI) / 4]), wood(f, [w * 0.4, 0.03, 0.03], [s * w * 0.12, h * 0.8 - w * 0.12, 0.055], [0, 0, (s * Math.PI) / 4])]));
  return out;
}
/** 四角い灯ろうの灯り。底が y = 0 */
export const lantern_ = (c = '#ffce7a', k = 1): Part[] => put([
  iron(IRON, [0.24, 0.03, 0.24], [0, 0.015, 0]), lamp('box', c, [0.16, 0.22, 0.16], [0, 0.14, 0]), ...four(0.095, 0.095, (x, z) => iron(IRON, [0.018, 0.25, 0.018], [x, 0.14, z])),
  { g: 'pyramid', m: 'metal', c: IRON, s: [0.29, 0.11, 0.29], at: [0, 0.32, 0] }, ring(IRON, [0.09, 0.09, 0.09], [0, 0.41, 0], undefined, { r: 0.01 }),
], 0, 0, 0, 0, k);
/** 壁の灯り。壁が z = 0 */
export const sconce = (c?: string): Part[] => [tube(IRON, [[0, 0.08, 0], [0, 0.17, 0.1], [0, 0.1, 0.17]], 0.012), iron(IRON, [0.06, 0.16, 0.015], [0, 0.04, 0.008]), ...put(lantern_(c, 0.62), 0, -0.14, 0.17)];
export const barrel = (c = OAK): Part[] => [turn(c, [[0, 0], [0.2, 0], [0.245, 0.16], [0.255, 0.3], [0.245, 0.44], [0.2, 0.6], [0.17, 0.6], [0.17, 0.57], [0, 0.57]], [0, 0, 0], 'board', 14), ...[0.1, 0.23, 0.4, 0.51].map((y) => turn(IRON, [[0.232, y - 0.022], [0.262 - Math.abs(y - 0.3) * 0.09, y - 0.022], [0.262 - Math.abs(y - 0.3) * 0.09, y + 0.022], [0.232, y + 0.022]], [0, 0, 0], 'metal', 14))];
export const crate = (w = 0.5, h = 0.4, d = 0.4, c = OAK): Part[] => [plank(c, [w - 0.05, h - 0.03, d - 0.05], [0, h / 2, 0]), ...[-1, 1].flatMap((s) => [...[0.04, h - 0.04].map((y) => wood(shade(c, 0.86), [w, 0.07, 0.035], [0, y, (s * d) / 2 - s * 0.01])), ...[-1, 1].map((k) => wood(shade(c, 0.8), [0.065, h - 0.02, 0.045], [k * (w / 2 - 0.04), h / 2, (s * d) / 2 - s * 0.008]))])];
export const pot = (c = '#a65f41', k = 1): Part[] => put([turn(c, [[0, 0], [0.13, 0], [0.2, 0.26], [0.23, 0.27], [0.23, 0.33], [0.19, 0.33], [0.18, 0.29], [0, 0.29]], [0, 0, 0], 'plaster', 14), cyl('#4a3a2c', [0.36, 0.02, 0.36], [0, 0.295, 0], undefined, { m: 'soil' })], 0, 0, 0, 0, k);
/** 茎と葉と花びらのある花 */
export function flower_(c: string, h = 0.4, k = 1, seed = 1): Part[] {
  const r = rng(seed), a = r() * 6, lean = (r() - 0.5) * 0.12, out: Part[] = [tube('#5b7c3f', [[0, 0, 0], [lean * 0.4, h * 0.6, 0], [lean, h, 0.02]], 0.012, 0.008, 'plain', 5)];
  for (const s of [0, 2.4]) out.push(ball('#6c9048', [0.045, 0.018, 0.17], [Math.sin(a + s) * 0.08, h * (0.34 + s * 0.06), Math.cos(a + s) * 0.08], [-0.6, a + s, 0]));
  for (let i = 0; i < 6; i++) { const b = a + (i * Math.PI) / 3; out.push(ball(shade(c, 0.93 + (i % 2) * 0.1), [0.085 * k, 0.028 * k, 0.15 * k], [lean + Math.sin(b) * 0.075 * k, h + 0.012, 0.02 + Math.cos(b) * 0.075 * k], [-0.34, b, 0])); }
  return [...out, ball('#d9a63a', [0.075 * k, 0.055 * k, 0.075 * k], [lean, h + 0.022, 0.02])];
}
/** 鉄の手すり。円い台のふちに回す */
export const rail_ = (r: number, y: number, n = 14, h = 0.42, c = IRON): Part[] => [...[0.5, 1].map((k) => ring(c, [r * 2.128, r * 2.128, 1], [0, y + h * k, 0], [Math.PI / 2, 0, 0], { r: k === 1 ? 0.024 : 0.014 })), ...around(n, r, (x, z) => rod(c, [0.032, h, 0.032], [x, y + h / 2, z]))];
/** 切妻屋根。棟は z の向き。w は軒までの幅、h は高さ、d は奥行き */
export function gable(c: string, w: number, h: number, d: number, y: number, m: Mat = 'tile'): Part[] {
  const a = Math.atan2(h, w / 2), len = Math.hypot(w / 2, h), fascia = shade(CEDAR, 0.85), out: Part[] = [];
  for (const s of [-1, 1]) {
    out.push({ g: 'box', m, c, s: [len + 0.04, 0.1, d], at: [(s * w) / 4, y + h / 2 + 0.05, 0], rot: [0, 0, -s * a], r: 0.03 });
    for (const e of [-1, 1]) out.push(wood(fascia, [len + 0.05, 0.13, 0.05], [(s * w) / 4, y + h / 2 - 0.02, e * (d / 2 - 0.05)], [0, 0, -s * a]));
    out.push(...row(Math.round(d / 0.32), -d / 2 + 0.16, d / 2 - 0.16, (z) => wood(CEDAR, [0.26, 0.055, 0.07], [s * (w / 2 - 0.1), y + 0.02, z], [0, 0, -s * a])));
    // 軒先の丸瓦
    if (m === 'tile') out.push(...row(Math.round(d / 0.22), -d / 2 + 0.11, d / 2 - 0.11, (z) => cyl(shade(c, 0.9), [0.12, 0.09, 0.12], [s * (w / 2 + 0.005), y + 0.04, z], [0, 0, Math.PI / 2 - s * a], { m: 'plain', n: 8 })));
  }
  out.push(...row(Math.round(d / 0.26), -d / 2 + 0.12, d / 2 - 0.12, (z) => cyl(shade(c, 0.86), [0.2, 0.29, 0.17], [0, y + h + 0.11, z], [Math.PI / 2, 0, 0], { n: 10 })));
  return [...out, ...[-1, 1].map((e) => cyl(shade(c, 0.76), [0.27, 0.07, 0.25], [0, y + h + 0.12, e * (d / 2 + 0.01)], [Math.PI / 2, 0, 0], { n: 10 }))];
}
/** 木の幹と枝。葉は別にのせる */
export const trunk = (h: number, r: number, seed: number, c = '#6b5442'): Part[] => {
  const f = rng(seed), b = () => (f() - 0.5) * h * 0.13, mid = [b(), h * 0.5, b()], top = [b() * 1.4, h, b() * 1.4], out: Part[] = [tube(c, [[0, -0.12, 0], [mid[0]! * 0.4, h * 0.2, 0], mid, top], r * 1.25, r * 0.45, 'bark', 9)];
  for (let i = 0; i < 4; i++) { const a = f() * 6.3, k = 0.45 + f() * 0.3, x = mid[0]! + (top[0]! - mid[0]!) * (k - 0.4), z = mid[2]! + (top[2]! - mid[2]!) * (k - 0.4), L = h * (0.32 + f() * 0.2); out.push(tube(c, [[x, h * k, z], [x + Math.sin(a) * L * 0.5, h * k + L * 0.42, z + Math.cos(a) * L * 0.5], [x + Math.sin(a) * L * 0.9, h * k + L * 0.95, z + Math.cos(a) * L * 0.9]], r * 0.42, r * 0.16, 'bark', 6)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + f(); out.push(tube(c, [[Math.sin(a) * r * 0.5, 0.16, Math.cos(a) * r * 0.5], [Math.sin(a) * r * 1.7, 0.02, Math.cos(a) * r * 1.7], [Math.sin(a) * r * 2.4, -0.06, Math.cos(a) * r * 2.4]], r * 0.5, r * 0.18, 'bark', 5)); }
  return out;
};
/** ひもに並んだ三角の旗 */
export function bunting(a: V3, b: V3, n: number, colors: string[], sag = 0.3): Part[] {
  const at = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k];
  return [tube(ROPE, Array.from({ length: 7 }, (_, i) => at(i / 6)), 0.011, 0.011, 'rope', 4), ...Array.from({ length: n }, (_, i) => { const p = at((i + 0.18) / n), q = at((i + 0.82) / n), d: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.3, (p[2] + q[2]) / 2 + 0.03]; return sheet(colors[i % colors.length]!, [p, q, d, d], 0, 0.02); })];
}
/** しま模様の日よけ。壁から前へ下がる。左右のまん中が x = 0 */
export const awning = (c: string, w: number, d: number, y: number, z: number, drop = 0.42, n = Math.round(w / 0.3)): Part[] => {
  const k = w / n, out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * k, col = i % 2 ? CANVAS : c;
    out.push(sheet(col, [[x, y, z], [x + k, y, z], [x + k, y - drop, z + d], [x, y - drop, z + d]], 0.05), sheet(shade(col, 0.94), [[x, y - drop, z + d], [x + k, y - drop, z + d], [x + k * 0.8, y - drop - 0.17, z + d + 0.015], [x + k * 0.2, y - drop - 0.17, z + d + 0.015]], 0));
  }
  return [...out, rod(IRON, [0.035, w + 0.06, 0.035], [0, y - drop + 0.005, z + d], [0, 0, Math.PI / 2])];
};

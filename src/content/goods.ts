// マイタウンに置けるもの。形は部品の並び（データ）で書き、3Dと一覧の絵の両方がこれを使う。
import { ITEMS } from './items';
import { PLACES } from './places';

type V3 = [number, number, number];
/** 部品。大きさ 1 の形を s 倍して at に置く */
export interface Part {
  g: 'box' | 'ball' | 'cyl' | 'cup' | 'cone' | 'pyramid' | 'hex' | 'dome' | 'prism' | 'ring' | 'gem';
  c: string;
  s: V3;
  at: V3;
  rot?: V3;
  glow?: boolean;
}
const p = (g: Part['g']) => (c: string, s: V3, at: V3, rot?: V3, glow?: boolean): Part => ({ g, c, s, at, rot, glow });
const box = p('box'), ball = p('ball'), cyl = p('cyl'), cup = p('cup'), cone = p('cone'), prism = p('prism'), ring = p('ring'), gem = p('gem'), dome = p('dome');
const lit = (q: Part): Part => ({ ...q, glow: true });
const four = (x: number, z: number, f: (x: number, z: number) => Part): Part[] => [f(-x, -z), f(x, -z), f(-x, z), f(x, z)];
const around = (n: number, r: number, f: (x: number, z: number, i: number) => Part): Part[] => Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, i));

const WOOD = '#b9824d', DARK = '#7d5636', INK = '#2b3a55', STONE = '#cfc9bc', GOLD = '#ffc93c', WHITE = '#f6f3ea', LEAF = '#4f9c58';
export type Where = 'town' | 'home';
export interface Good {
  id: string;
  name: string;
  /** 置ける場所 */
  where: Where | 'both';
  /** 広さ（よこ・おく行き） */
  size: [number, number];
  price: number;
  tints: string[];
  /** 床や地面にしくもの。上に物を重ねられ、上を歩ける */
  flat?: boolean;
  /** 浮かんでいて、下を歩ける */
  air?: boolean;
  /** 高く飛んでいて、ほかの物の上にも置ける */
  sky?: boolean;
  parts: (c: string) => Part[];
}
const BRIGHT = ['#f2674a', '#ffd35c', '#22b08a', '#4c8dff', '#8b6cf0', '#f6f3ea'];
const SOFT = ['#f7b7c5', '#ffe2a0', '#a8dcc0', '#a9cdf2', '#cbbcf2', '#f6f3ea'];
const TIMBER = ['#c98d50', '#7d5636', '#e8d3ac', '#5a6b86', '#f6f3ea'];
const g = (id: string, name: string, where: Good['where'], size: [number, number], price: number, tints: string[], parts: Good['parts'], more: Partial<Good> = {}): Good => ({ id, name, where, size, price, tints, parts, ...more });

/** 長靴。釣れたままの形と、植木ばちになった形の両方で使う */
const boot = (c: string): Part[] => [cyl(c, [0.52, 0.8, 0.52], [-0.08, 0.5, -0.1]), box(c, [0.5, 0.3, 0.5], [-0.08, 0.2, 0.05]), ball(c, [0.5, 0.42, 0.62], [-0.08, 0.2, 0.3]), cyl(WHITE, [0.58, 0.1, 0.58], [-0.08, 0.88, -0.1]), box(INK, [0.54, 0.08, 0.86], [-0.08, 0.04, 0.12])];
/** ショップにならぶもの */
export const GOODS: Good[] = [
  // ---- 町
  g('path', '石だたみ', 'town', [1, 1], 5, ['#d8d0bf', '#c58d6b', '#8d97a3', '#f0dcae'], (c) => [box(c, [0.96, 0.05, 0.96], [0, 0.025, 0])], { flat: true }),
  g('flowers', '花だん', 'town', [1, 1], 15, BRIGHT, (c) => [box(DARK, [0.94, 0.2, 0.94], [0, 0.1, 0]), box(LEAF, [0.8, 0.1, 0.8], [0, 0.22, 0]), ...[[-0.22, -0.2], [0.22, -0.24], [0, 0.04], [-0.25, 0.25], [0.24, 0.22]].flatMap(([x, z]) => [cyl(LEAF, [0.04, 0.3, 0.04], [x!, 0.4, z!]), ball(c, [0.24, 0.2, 0.24], [x!, 0.58, z!]), ball('#fff3b8', [0.1, 0.1, 0.1], [x!, 0.68, z!])])]),
  g('hedge', '生けがき', 'town', [2, 1], 20, ['#4f9c58', '#7bb661', '#2f7d64', '#c98a4b'], (c) => [box(c, [1.94, 0.8, 0.6], [0, 0.4, 0]), ...[-0.6, 0, 0.6].map((x) => ball(c, [0.75, 0.4, 0.66], [x, 0.82, 0]))]),
  g('fence', '木のさく', 'town', [2, 1], 15, TIMBER, (c) => [...[-0.85, 0, 0.85].map((x) => box(c, [0.14, 0.9, 0.14], [x, 0.45, 0])), box(c, [1.96, 0.12, 0.08], [0, 0.68, 0]), box(c, [1.96, 0.12, 0.08], [0, 0.36, 0])]),
  g('tree', '丸い木', 'town', [1, 1], 25, ['#4f9c58', '#f29bb7', '#e8893f', '#e9c84a', '#a8dcc0'], (c) => [cyl('#8a6242', [0.3, 1.4, 0.3], [0, 0.7, 0]), ball(c, [1.7, 1.5, 1.7], [0, 1.95, 0]), ball(c, [1.1, 1, 1.1], [0.3, 2.7, 0.1])]),
  g('pine', 'とがった木', 'town', [1, 1], 25, ['#2f7d64', '#4f9c58', '#dfeef2', '#5f7fb8'], (c) => [cyl('#8a6242', [0.26, 0.8, 0.26], [0, 0.4, 0]), cone(c, [1.6, 1.3, 1.6], [0, 1.25, 0]), cone(c, [1.25, 1.2, 1.25], [0, 1.95, 0]), cone(c, [0.85, 1.05, 0.85], [0, 2.65, 0])]),
  g('lamp', '街灯', 'town', [1, 1], 35, ['#ffd98a', '#9fe8ff', '#ffb0c4', '#c9ffb8'], (c) => [cyl(INK, [0.4, 0.14, 0.4], [0, 0.07, 0]), cyl(INK, [0.11, 2.4, 0.11], [0, 1.2, 0]), lit(ball(c, [0.52, 0.56, 0.52], [0, 2.6, 0])), cone(INK, [0.6, 0.26, 0.6], [0, 2.96, 0])]),
  g('seat', '木かげの長いす', 'town', [2, 1], 30, TIMBER, (c) => [box(c, [1.8, 0.12, 0.6], [0, 0.48, 0]), box(c, [1.8, 0.5, 0.1], [0, 0.85, -0.28]), ...four(0.75, 0.2, (x, z) => box(INK, [0.1, 0.46, 0.1], [x, 0.23, z]))]),
  g('cafe', 'カフェの席', 'town', [2, 2], 60, BRIGHT, (c) => [cyl(WHITE, [1, 0.08, 1], [0, 0.8, 0]), cyl(INK, [0.09, 2.5, 0.09], [0, 1.25, 0]), cone(c, [2.1, 0.55, 2.1], [0, 2.55, 0]), ...[-0.75, 0.75].flatMap((x) => [cyl(c, [0.5, 0.1, 0.5], [x, 0.5, 0]), cyl(INK, [0.08, 0.5, 0.08], [x, 0.25, 0])]), cup(WHITE, [0.17, 0.17, 0.17], [0.22, 0.92, 0.2])]),
  g('pond', '小さな池', 'town', [3, 2], 70, ['#7fd3ee', '#8fe3c4', '#a9b8f2'], (c) => [cyl(STONE, [2.9, 0.22, 1.9], [0, 0.11, 0]), cyl(c, [2.5, 0.06, 1.5], [0, 0.23, 0]), cyl('#62a850', [0.5, 0.04, 0.4], [0.6, 0.28, 0.2]), ball('#ff9fc0', [0.22, 0.2, 0.22], [0.62, 0.38, 0.2]), cyl('#62a850', [0.34, 0.04, 0.3], [-0.6, 0.28, -0.25])]),
  g('arch', '花のアーチ', 'town', [3, 1], 80, SOFT, (c) => [...[-1.2, 1.2].map((x) => box(WHITE, [0.2, 2.3, 0.3], [x, 1.15, 0])), box(WHITE, [2.7, 0.2, 0.36], [0, 2.38, 0]), ...Array.from({ length: 9 }, (_, i) => ball(i % 2 ? c : LEAF, [0.5, 0.42, 0.5], [-1.24 + i * 0.31, 2.5 + (i % 2) * 0.1, 0])), ...[-1.2, 1.2].flatMap((x) => [0.7, 1.3, 1.9].map((y, i) => ball(i % 2 ? LEAF : c, [0.34, 0.34, 0.42], [x, y, 0.05])))], { air: true }),
  g('swing', 'ブランコ', 'town', [3, 2], 80, BRIGHT, (c) => [...[-1.25, 1.25].flatMap((x) => [-1, 1].map((s) => cyl(c, [0.12, 2.6, 0.12], [x, 1.2, s * 0.38], [-s * 0.3, 0, 0]))), cyl(c, [0.13, 2.7, 0.13], [0, 2.42, 0], [0, 0, Math.PI / 2]), ...[-0.55, 0.55].flatMap((x) => [box(DARK, [0.6, 0.08, 0.3], [x, 0.6, 0]), ...[-0.24, 0.24].map((d) => cyl('#8d97a3', [0.03, 1.8, 0.03], [x + d, 1.52, 0]))])]),
  g('tent', 'キャンプのテント', 'town', [2, 2], 90, BRIGHT, (c) => [prism(c, [1.9, 1.6, 1.8], [0, 0, 0]), prism(INK, [0.8, 1, 0.04], [0, 0, 0.91]), cyl(DARK, [0.08, 0.5, 0.08], [0, 1.7, 0.9])]),
  g('windmill', '風車', 'town', [2, 2], 150, BRIGHT, (c) => [cup(WHITE, [1.7, 3, 1.7], [0, 1.5, 0], [Math.PI, 0, 0]), cone(c, [1.7, 0.9, 1.7], [0, 3.4, 0]), box(DARK, [0.55, 0.95, 0.1], [0, 0.48, 0.8]), ...[0, 1, 2, 3].map((i) => box(c, [0.34, 1.5, 0.06], [Math.sin((i * Math.PI) / 2 + 0.5) * 0.85, 2.7 + Math.cos((i * Math.PI) / 2 + 0.5) * 0.85, 0.95], [0, 0, -(i * Math.PI) / 2 - 0.5])), ball(DARK, [0.26, 0.26, 0.26], [0, 2.7, 0.95])]),
  g('stage', '小さなステージ', 'town', [4, 2], 160, BRIGHT, (c) => [box(WOOD, [3.9, 0.4, 1.9], [0, 0.2, 0]), box(c, [3.9, 2, 0.12], [0, 1.4, -0.86]), ...[-1.8, 1.8].map((x) => cyl(INK, [0.1, 2.5, 0.1], [x, 1.5, 0.8])), ...Array.from({ length: 7 }, (_, i) => lit(ball(i % 2 ? '#fff3b8' : '#ffd84d', [0.2, 0.2, 0.2], [-1.8 + i * 0.6, 2.7 - Math.sin((i / 6) * Math.PI) * 0.3, 0.8]))), cyl(INK, [0.05, 1, 0.05], [0, 0.9, 0.3]), ball('#8d97a3', [0.16, 0.2, 0.16], [0, 1.45, 0.3])]),
  g('boots', '長靴の植木ばち', 'town', [1, 1], 20, BRIGHT, (c) => [...boot(c), ...[[-0.2, -0.12, 1.12], [0.02, -0.26, 1.3], [0.06, 0.02, 1.16]].flatMap(([x, z, y]) => [cyl(LEAF, [0.05, 0.5, 0.05], [x!, y! - 0.25, z!]), ball('#ffd35c', [0.26, 0.22, 0.26], [x!, y!, z!]), ball('#ffffff', [0.12, 0.12, 0.12], [x!, y! + 0.08, z! + 0.04])])]),
  // 釣りができる水辺。町に1つだけ
  g('spot', '釣りスポット', 'town', [3, 3], 1000, ['#4fb4dc', '#4fc7a6', '#8d8fe0'], (c) => [
    cyl(STONE, [2.96, 0.26, 2.96], [0, 0.13, 0]), cyl(c, [2.56, 0.06, 2.56], [0, 0.26, 0]),
    ...around(9, 1.36, (x, z, i) => ball(i % 2 ? '#b9b3a6' : '#e2ddd0', [0.42, 0.3, 0.42], [x, 0.28, z])),
    ...[-0.36, 0, 0.36].map((x) => box(WOOD, [0.33, 0.1, 1.3], [x, 0.38, 0.86])), ...four(0.48, 0.5, (x, z) => cyl(DARK, [0.13, 0.7, 0.13], [x, 0.35, z + 0.86])),
    ...[[-0.95, -0.6, 0.9], [-0.8, -0.8, 1.2], [-1.05, -0.35, 0.7]].flatMap(([x, z, h]) => [cyl(LEAF, [0.06, h!, 0.06], [x!, 0.2 + h! / 2, z!]), ball('#8a6242', [0.13, 0.32, 0.13], [x!, 0.2 + h!, z!])]),
    cyl('#62a850', [0.5, 0.04, 0.42], [0.7, 0.3, -0.5]), ball('#ff9fc0', [0.22, 0.2, 0.22], [0.72, 0.4, -0.5]),
    cyl(DARK, [0.1, 1.7, 0.1], [1.2, 0.85, 0.9]), box(WHITE, [0.95, 0.6, 0.08], [1.2, 1.6, 0.94]), ball('#4c8dff', [0.46, 0.26, 0.08], [1.15, 1.6, 0.99]), prism('#4c8dff', [0.24, 0.2, 0.06], [1.5, 1.6, 0.96], [0, 0, Math.PI / 2]),
  ]),
  // ---- 家の中
  g('rug', '丸いラグ', 'home', [3, 3], 25, SOFT, (c) => [cyl(c, [2.9, 0.03, 2.9], [0, 0.015, 0]), cyl(WHITE, [2.2, 0.04, 2.2], [0, 0.02, 0]), cyl(c, [1.9, 0.05, 1.9], [0, 0.025, 0])], { flat: true }),
  g('mat', '長いラグ', 'home', [3, 2], 25, BRIGHT, (c) => [box(c, [2.9, 0.03, 1.8], [0, 0.015, 0]), ...[-0.9, 0, 0.9].map((x) => box(WHITE, [0.2, 0.04, 1.8], [x, 0.02, 0]))], { flat: true }),
  g('bed', 'ベッド', 'home', [2, 3], 60, SOFT, (c) => [box(WOOD, [1.8, 0.4, 2.8], [0, 0.2, 0]), box(WOOD, [1.8, 1.1, 0.14], [0, 0.55, -1.36]), box(WHITE, [1.66, 0.26, 2.6], [0, 0.5, 0]), box(c, [1.74, 0.3, 1.75], [0, 0.53, 0.45]), box('#ffffff', [1.1, 0.22, 0.5], [0, 0.72, -0.95])]),
  g('desk', 'つくえ', 'home', [2, 1], 35, TIMBER, (c) => [box(c, [1.9, 0.12, 0.94], [0, 0.94, 0]), ...four(0.84, 0.36, (x, z) => box(c, [0.12, 0.9, 0.12], [x, 0.45, z])), box('#4c8dff', [0.42, 0.06, 0.32], [-0.4, 1.03, 0.1], [0, 0.3, 0]), box('#f2674a', [0.36, 0.06, 0.28], [-0.38, 1.09, 0.1], [0, -0.1, 0])]),
  g('chair', 'いす', 'home', [1, 1], 20, BRIGHT, (c) => [box(c, [0.7, 0.12, 0.7], [0, 0.52, 0]), box(c, [0.7, 0.7, 0.1], [0, 0.92, -0.3]), ...four(0.27, 0.27, (x, z) => box(DARK, [0.09, 0.5, 0.09], [x, 0.25, z]))]),
  g('sofa', 'ソファ', 'home', [3, 1], 70, BRIGHT, (c) => [box(c, [2.8, 0.5, 0.94], [0, 0.3, 0]), box(c, [2.8, 0.8, 0.28], [0, 0.8, -0.33]), ...[-1.27, 1.27].map((x) => box(c, [0.26, 0.76, 0.94], [x, 0.44, 0])), ball('#ffffff', [0.55, 0.5, 0.26], [-0.8, 0.78, -0.06])]),
  g('table', '丸テーブル', 'home', [2, 2], 40, TIMBER, (c) => [cyl(c, [1.8, 0.1, 1.8], [0, 0.72, 0]), cyl(c, [0.2, 0.7, 0.2], [0, 0.35, 0]), cyl(c, [0.9, 0.08, 0.9], [0, 0.04, 0]), cup('#ffffff', [0.2, 0.2, 0.2], [0.35, 0.87, 0.2]), ball('#f2674a', [0.24, 0.22, 0.24], [-0.2, 0.88, -0.1])]),
  g('shelf', '本だな', 'home', [2, 1], 55, TIMBER, (c) => [box(c, [1.9, 2.3, 0.1], [0, 1.15, -0.4]), ...[-0.9, 0.9].map((x) => box(c, [0.1, 2.3, 0.8], [x, 1.15, -0.04])), ...[0.06, 0.8, 1.54, 2.26].map((y) => box(c, [1.9, 0.09, 0.8], [0, y, -0.04])), ...[0, 1, 2].flatMap((r) => Array.from({ length: 7 - r }, (_, i) => box(BRIGHT[(i + r * 2) % 6]!, [0.17, 0.46 + ((i * 7) % 3) * 0.06, 0.5], [-0.72 + i * 0.21, 0.37 + r * 0.74, -0.04])))]),
  g('light', 'スタンドライト', 'home', [1, 1], 30, ['#ffd98a', '#9fe8ff', '#ffb0c4', '#c9ffb8'], (c) => [cyl(INK, [0.5, 0.08, 0.5], [0, 0.04, 0]), cyl(INK, [0.07, 1.7, 0.07], [0, 0.85, 0]), lit(cup(c, [0.7, 0.5, 0.7], [0, 1.85, 0], [Math.PI, 0, 0]))]),
  g('plant', '大きな鉢うえ', 'home', [1, 1], 25, ['#f2674a', '#f6f3ea', '#4c8dff', '#2b3a55'], (c) => [cup(c, [0.6, 0.5, 0.6], [0, 0.25, 0]), cyl('#8a6242', [0.08, 0.7, 0.08], [0, 0.75, 0]), ...around(6, 0.3, (x, z, i) => ball(LEAF, [0.42, 0.6, 0.42], [x, 1.2 + (i % 2) * 0.25, z])), ball('#6bb566', [0.5, 0.6, 0.5], [0, 1.65, 0])]),
  g('screen', '大きな画面', 'home', [3, 1], 90, ['#7df0ff', '#ffb0c4', '#c9ffb8', '#ffd98a'], (c) => [box(WOOD, [2.8, 0.5, 0.7], [0, 0.25, 0]), box(INK, [2.4, 1.4, 0.12], [0, 1.3, -0.1]), lit(box(c, [2.24, 1.24, 0.02], [0, 1.3, -0.03])), box(WHITE, [0.9, 0.12, 0.02], [-0.4, 1.5, 0]), box(WHITE, [1.4, 0.12, 0.02], [-0.15, 1.2, 0])]),
  g('tank', '水そう', 'home', [2, 1], 80, ['#8fdcf2', '#8fe3c4', '#b7b4f5'], (c) => [box(DARK, [1.8, 0.7, 0.8], [0, 0.35, 0]), box(c, [1.7, 0.86, 0.7], [0, 1.14, 0]), box(INK, [1.8, 0.1, 0.8], [0, 1.6, 0]), box('#f0dcae', [1.72, 0.12, 0.72], [0, 0.78, 0]), ...[[-0.45, 1.2, '#ff7a4d'], [0.2, 1.36, '#ffd84d'], [0.5, 1.05, '#ff7a4d']].map(([x, y, k]) => ball(k as string, [0.3, 0.18, 0.06], [x as number, y as number, 0.36])), cyl(LEAF, [0.08, 0.5, 0.06], [-0.1, 1.05, 0.35])]),
  g('kitchen', 'キッチン', 'home', [3, 1], 100, SOFT, (c) => [box(c, [2.9, 0.9, 0.9], [0, 0.45, 0]), box(WHITE, [2.96, 0.08, 0.96], [0, 0.93, 0]), ...[-0.96, 0, 0.96].map((x) => box(WHITE, [0.8, 0.6, 0.02], [x, 0.45, 0.46])), box('#8d97a3', [0.8, 0.03, 0.5], [-0.8, 0.98, 0]), ...[0.6, 1.1].map((x) => cyl(INK, [0.36, 0.04, 0.36], [x, 0.99, 0])), cyl('#f2674a', [0.36, 0.28, 0.36], [0.6, 1.14, 0]), cyl('#8d97a3', [0.05, 0.4, 0.05], [-0.8, 1.15, -0.3])]),
  g('piano', 'ピアノ', 'home', [2, 1], 150, [INK, WHITE, '#8a3b46', WOOD], (c) => [box(c, [1.9, 1.3, 0.5], [0, 0.65, -0.2]), box(c, [1.9, 0.14, 0.9], [0, 0.72, 0]), box('#ffffff', [1.7, 0.05, 0.32], [0, 0.81, 0.24]), ...Array.from({ length: 10 }, (_, i) => box('#16243a', [0.07, 0.06, 0.18], [-0.74 + i * 0.165, 0.85, 0.17])), ...[-0.85, 0.85].map((x) => box(c, [0.12, 0.7, 0.12], [x, 0.35, 0.36]))]),
];

// ---- 建物。はじめの1つは自分の家。形も色も、あとから何度でも変えられる
export interface Design { shape: string; roof: string; deco: string; floors: number; wall: string; top: string; door: string }
export const SHAPES: Record<string, string> = { box: '四角', round: '丸', hex: '六角', step: '段々' };
export const ROOFS: Record<string, string> = { gable: '三角', cone: 'とんがり', dome: 'ドーム', flat: '平ら', garden: '庭つき' };
export const DECOS: Record<string, string> = { none: 'なし', chimney: 'えんとつ', awning: 'ひさし', star: '星', flag: '旗' };
export const WALLS = ['#f6f3ea', '#f7c9a8', '#f2a9b4', '#a8dcc0', '#a9cdf2', '#cbbcf2', '#ffe2a0', '#8d97a3', '#2b3a55'];
export const TOPS = ['#e4573d', '#f2a03c', '#ffd35c', '#22b08a', '#3f7fd6', '#7a5aa8', '#e07ba4', '#7d5636', '#2b3a55'];
export const freshDesign = (): Design => ({ shape: 'box', roof: 'gable', deco: 'none', floors: 1, wall: WALLS[0]!, top: TOPS[0]!, door: TOPS[4]! });
export const HOUSE_SIZE: [number, number] = [3, 3];
export const HOUSE_PRICE = 100;
export const isHouse = (id: string): boolean => id === 'home' || id === 'house';
const FLOOR_H = 1.7;
export function houseParts(d: Design): Part[] {
  const out: Part[] = [box(STONE, [2.9, 0.14, 2.9], [0, 0.07, 0])];
  const body: Part['g'] = d.shape === 'round' ? 'cyl' : d.shape === 'hex' ? 'hex' : 'box';
  const wide = (i: number) => (d.shape === 'step' ? 2.6 - i * 0.5 : d.shape === 'round' || d.shape === 'hex' ? 2.7 : 2.5);
  const face = (i: number) => (d.shape === 'hex' ? (wide(i) / 2) * Math.cos(Math.PI / 6) : wide(i) / 2);
  for (let i = 0; i < d.floors; i++) {
    const w = wide(i), y = 0.14 + i * FLOOR_H, f = face(i);
    out.push({ g: body, c: d.wall, s: [w, FLOOR_H, w], at: [0, y + FLOOR_H / 2, 0] });
    if (i) out.push({ g: body, c: '#ffffff', s: [w + 0.1, 0.09, w + 0.1], at: [0, y, 0] });
    // 窓。1階は扉の両わき、2階から上は正面のまん中
    if (i) out.push(box('#ffffff', [0.86, 0.86, 0.1], [0, y + 0.92, f]), lit(box('#ffe9a8', [0.68, 0.68, 0.12], [0, y + 0.92, f])), box('#ffffff', [0.07, 0.7, 0.14], [0, y + 0.92, f]));
    else if (body === 'box') out.push(...[-0.85, 0.85].flatMap((x) => [box('#ffffff', [0.52, 0.62, 0.1], [x, y + 0.95, f]), lit(box('#ffe9a8', [0.38, 0.48, 0.12], [x, y + 0.95, f]))]));
    if (body === 'box') out.push(...[-1, 1].flatMap((s) => [box('#ffffff', [0.1, 0.72, 0.82], [s * f, y + 0.95, 0]), lit(box('#ffe9a8', [0.12, 0.56, 0.66], [s * f, y + 0.95, 0]))]));
  }
  const f0 = face(0), n = d.floors - 1, w = wide(n), y = 0.14 + d.floors * FLOOR_H;
  out.push(box('#ffffff', [0.86, 1.3, 0.1], [0, 0.79, f0]), box(d.door, [0.7, 1.2, 0.14], [0, 0.74, f0]), ball(GOLD, [0.1, 0.1, 0.1], [0.22, 0.74, f0 + 0.09]), box(STONE, [1, 0.12, 0.4], [0, 0.16, f0 + 0.2]));
  let peak = y;
  if (d.roof === 'gable') { out.push(prism(d.top, [w + 0.5, 1.25, w + 0.4], [0, y, 0])); peak = y + 1.2; }
  else if (d.roof === 'cone') { out.push(body === 'box' ? { g: 'pyramid', c: d.top, s: [w + 0.5, 1.7, w + 0.5], at: [0, y + 0.85, 0] } : cone(d.top, [w + 0.5, 1.7, w + 0.5], [0, y + 0.85, 0])); peak = y + 1.7; }
  else if (d.roof === 'dome') { out.push({ g: body, c: '#ffffff', s: [w + 0.16, 0.14, w + 0.16], at: [0, y + 0.05, 0] }, dome(d.top, [w, w * 0.8, w], [0, y + 0.1, 0])); peak = y + w * 0.4 + 0.1; }
  else {
    out.push({ g: body, c: d.top, s: [w + 0.3, 0.26, w + 0.3], at: [0, y + 0.13, 0] });
    peak = y + 0.26;
    if (d.roof === 'garden') { out.push({ g: body, c: '#7bbf6a', s: [w, 0.12, w], at: [0, peak, 0] }, ...around(5, w * 0.3, (x, z, i) => ball(i % 2 ? '#ff9fc0' : LEAF, [0.5, 0.5, 0.5], [x, peak + 0.24, z]))); }
  }
  if (d.deco === 'chimney') out.push(box('#a5553f', [0.4, 1.3, 0.4], [w * 0.3, y + 0.8, -w * 0.18]), box('#ffffff', [0.5, 0.12, 0.5], [w * 0.3, y + 1.46, -w * 0.18]));
  if (d.deco === 'awning') out.push(...Array.from({ length: 6 }, (_, i) => box(i % 2 ? '#ffffff' : d.top, [0.4, 0.07, 0.8], [-1 + i * 0.4, 1.72, f0 + 0.32], [0.42, 0, 0])));
  if (d.deco === 'star') out.push(cyl(GOLD, [0.08, 0.5, 0.08], [0, peak + 0.2, 0]), lit(gem(GOLD, [0.7, 0.9, 0.7], [0, peak + 0.8, 0])));
  if (d.deco === 'flag') out.push(cyl('#ffffff', [0.07, 1.4, 0.07], [0, peak + 0.6, 0]), box(d.door, [0.8, 0.46, 0.04], [0.42, peak + 1.05, 0]));
  return out;
}

// ---- 集めたもの。宝箱から出たものと、PHASE UP の記念碑は、ここで飾れる
const RARE = { N: '#8fb4d8', R: '#ff8ac6', L: GOLD };
const TRAIL: Record<string, string[]> = { petal: ['#ff9fc0', '#ffd0df'], bubble: ['#bfefff', '#ffffff'], spark: ['#ffd84d', '#ff7a4d'], aurora: ['#7df0d0', '#8bb8ff', '#c79bff'] };
const PLAZA: Record<string, { size: [number, number]; air?: boolean; sky?: boolean; parts: Part[] }> = {
  bench: { size: [2, 1], parts: [box('#c98d50', [1.8, 0.12, 0.56], [0, 0.48, 0]), box('#c98d50', [1.8, 0.5, 0.08], [0, 0.85, -0.26]), ...[-0.7, 0.7].map((x) => box('#3a4658', [0.1, 0.46, 0.44], [x, 0.23, 0])), lit(gem('#7df0ff', [0.3, 0.4, 0.3], [0.7, 1.3, -0.26]))] },
  balloons: { size: [1, 1], parts: [box(DARK, [0.44, 0.3, 0.44], [0, 0.15, 0]), cyl('#e8e2d0', [0.03, 2.4, 0.03], [0, 1.4, 0]), ...['#ff7a6b', '#ffd84d', '#4c8dff', '#22b08a', '#8b6cf0'].map((c, i) => ball(c, [0.78, 0.94, 0.78], [Math.cos(i * 1.25) * 0.5, 2.7 + (i % 2) * 0.6, Math.sin(i * 1.25) * 0.5]))] },
  lanterns: { size: [3, 1], air: true, parts: [...[-1.35, 1.35].map((x) => cyl('#6b4a2f', [0.1, 2.5, 0.1], [x, 1.25, 0])), cyl('#6b4a2f', [0.05, 2.7, 0.05], [0, 2.45, 0], [0, 0, Math.PI / 2]), ...[-0.9, -0.3, 0.3, 0.9].map((x, i) => lit(ball(i % 2 ? '#ffd84d' : '#ff9a5c', [0.42, 0.5, 0.42], [x, 2.12, 0])))] },
  flags: { size: [2, 1], parts: [cyl('#e8e2d0', [0.1, 3.8, 0.1], [-0.7, 1.9, 0]), ...['#ff7a6b', '#ffd84d', '#4c8dff'].map((c, i) => box(c, [1.2 - i * 0.16, 0.48, 0.05], [-0.06 - i * 0.08, 3.5 - i * 0.56, 0]))] },
  fountain: { size: [3, 3], parts: [cup(STONE, [2.7, 0.5, 2.7], [0, 0.25, 0]), lit(cyl('#7fdcff', [2.3, 0.08, 2.3], [0, 0.5, 0])), cyl(STONE, [0.4, 1.2, 0.4], [0, 0.9, 0]), cup(STONE, [1.2, 0.26, 1.2], [0, 1.5, 0]), lit(cone('#c9f1ff', [0.5, 1, 0.5], [0, 2.1, 0])), ...around(8, 0.72, (x, z, i) => lit(ball('#c9f1ff', [0.16, 0.22, 0.16], [x, 0.8 + (i % 3) * 0.28, z])))] },
  telescope: { size: [2, 2], parts: [...[0, 2.1, 4.2].map((a) => cyl('#6b4a2f', [0.1, 1.7, 0.1], [Math.cos(a) * 0.35, 0.8, Math.sin(a) * 0.35], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35])), cup(INK, [0.55, 2.2, 0.55], [0, 2, 0], [0.9, 0, 0]), cyl(GOLD, [0.6, 0.16, 0.6], [0, 2.62, 0.8], [0.9, 0, 0])] },
  whale: { size: [2, 3], air: true, sky: true, parts: [ball('#5b8fe0', [1.7, 1.6, 3.2], [0, 6, 0]), ball('#eaf3ff', [1.4, 1.1, 2.8], [0, 5.76, 0.05]), ...[-1, 1].flatMap((s) => [ball('#16243a', [0.16, 0.16, 0.16], [s * 0.7, 6.05, 1.02]), box('#4a7bc8', [0.95, 0.09, 0.45], [s * 1.05, 5.75, 0.25], [0, s * 0.4, -s * 0.3]), box('#4a7bc8', [0.8, 0.1, 0.45], [s * 0.36, 6.35, -1.7], [0.3, s * 0.5, 0])])] },
  planet: { size: [2, 2], parts: [cup(STONE, [1.1, 0.4, 1.1], [0, 0.2, 0], [Math.PI, 0, 0]), ball('#7ad0c8', [1.5, 1.5, 1.5], [0, 1.8, 0]), lit(ring('#ffb0c4', [2.4, 2.4, 1.4], [0, 1.8, 0], [1.25, 0.2, 0])), lit(ball(GOLD, [0.32, 0.32, 0.32], [1.05, 2.5, 0.2]))] },
};
const COLLECT: Good[] = ITEMS.map((i) => {
  const c = RARE[i.rarity];
  if (i.kind === 'plaza') return g(i.id, i.name, 'town', PLAZA[i.id]!.size, 0, ['#ffffff'], () => PLAZA[i.id]!.parts, { air: PLAZA[i.id]!.air, sky: PLAZA[i.id]!.sky });
  if (i.kind === 'trail') return g(i.id, `${i.name}のびん`, 'both', [1, 1], 0, ['#ffffff'], () => [cyl(c, [0.8, 0.5, 0.8], [0, 0.25, 0]), cyl('#e6f4fb', [0.6, 0.06, 0.6], [0, 0.55, 0]), ...around(9, 0.17, (x, z, k) => lit(gem(TRAIL[i.id]![k % TRAIL[i.id]!.length]!, [0.24, 0.24, 0.24], [x, 0.72 + k * 0.08, z]))), cyl(DARK, [0.34, 0.12, 0.34], [0, 1.56, 0])]);
  return g(i.id, i.name, 'both', [1, 1], 0, ['#ffffff'], () => [cyl(c, [0.94, 0.3, 0.94], [0, 0.15, 0]), cyl('#ffffff', [0.8, 0.06, 0.8], [0, 0.32, 0])]);
});
const EMBLEM: Record<string, (c: string) => Part[]> = {
  math: (c) => [gem(c, [0.9, 1.1, 0.9], [0, 0.6, 0])],
  science: (c) => [ball(c, [0.5, 0.5, 0.5], [0, 0.6, 0]), ...[0, 1.05, 2.1].map((r) => ring('#ffffff', [1.05, 1.05, 0.6], [0, 0.6, 0], [1.2, r, 0]))],
  social: (c) => [ball(c, [0.85, 0.85, 0.85], [0, 0.6, 0]), ring('#ffffff', [1.05, 1.05, 0.7], [0, 0.6, 0], [0.4, 0.3, 0])],
  japanese: (c) => [box('#ffffff', [0.8, 1, 0.08], [0, 0.6, 0]), ...[-0.2, 0, 0.2].map((x) => box(c, [0.09, 0.7, 0.1], [x, 0.6, 0.02]))],
  english: (c) => [cup(c, [0.9, 0.34, 0.9], [0, 0.75, 0], [0.7, 0, 0]), cyl('#ffffff', [0.09, 0.7, 0.09], [0, 0.35, 0]), ball(GOLD, [0.18, 0.18, 0.18], [0, 1, 0.2])],
};
/** PHASE UP の記念碑。上がるたびに台が1段ふえる。c は「段数」 */
const trophyParts = (id: string, color: string, steps: number): Part[] => [
  ...Array.from({ length: steps }, (_, i) => cyl(i % 2 ? GOLD : '#ffffff', [0.96 - i * 0.12, 0.3, 0.96 - i * 0.12], [0, 0.15 + i * 0.3, 0])),
  ...EMBLEM[id]!(color).map((q): Part => ({ ...q, s: q.s.map((v) => v * 0.9) as V3, at: [q.at[0] * 0.9, q.at[1] * 0.9 + steps * 0.3, q.at[2] * 0.9] })),
];
export const TROPHIES: Good[] = PLACES.map((q) => g(`trophy-${q.id}`, `${q.name}の記念碑`, 'both', [1, 1], 0, ['1', '2', '3', '4'], (c) => trophyParts(q.id, q.color, Number(c))));

// ---- 釣りで出るもの
export const SPOT = 'spot';
export const FISHABLE: string[] = GOODS.filter((x) => x.id !== 'path' && x.id !== SPOT).map((x) => x.id);
export const goldOf = (id: string): string => `gold-${id}`;
export const isGold = (id: string): boolean => id.startsWith('gold-');
/** 明るさはそのままに、色だけを金にする */
const GILT = ['#8f5a0c', '#c98a16', '#f2b625', '#ffd64f', '#ffefa6'];
const gild = (q: Part): Part => {
  const v = parseInt(q.c.slice(1), 16), l = (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 256;
  return { ...q, c: GILT[Math.floor(l * GILT.length)]! };
};
const GOLDEN: Good[] = GOODS.filter((x) => FISHABLE.includes(x.id)).map((x) => ({
  ...x, id: goldOf(x.id), name: `黄金の${x.name}`, price: 0, tints: [GOLD],
  parts: () => [...x.parts(x.tints[0]!).map(gild), ...(x.flat ? [] : four(x.size[0] / 2 - 0.12, x.size[1] / 2 - 0.12, (a, b) => lit(gem('#fff6c2', [0.16, 0.26, 0.16], [a, 0.16, b]))))],
}));
/** 釣り上げたままの姿。長靴のほかは、色があせて傾いている */
export const wreck = (id: string): Part[] => {
  if (id === 'boots') return boot('#7b8a5e');
  return good(id)!.parts(good(id)!.tints[0]!).map((q, i): Part => {
    const v = parseInt(q.c.slice(1), 16), l = Math.round((0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) * 0.62), h = (k: number) => Math.min(255, l + k).toString(16).padStart(2, '0');
    return { ...q, glow: false, c: `#${h(26)}${h(34)}${h(28)}`, rot: [(q.rot?.[0] ?? 0) + (i % 3 - 1) * 0.07, q.rot?.[1] ?? 0, (q.rot?.[2] ?? 0) + (i % 2 ? 0.1 : -0.06)] };
  });
};

export const ALL: Good[] = [...GOODS, ...COLLECT, ...TROPHIES, ...GOLDEN];
const BY = new Map(ALL.map((x) => [x.id, x]));
export const good = (id: string): Good | undefined => BY.get(id);
export const isWear = (id: string): boolean => ITEMS.some((i) => i.id === id && i.kind === 'wear');
export const isCollection = (id: string): boolean => !GOODS.some((x) => x.id === id) && !isHouse(id) && !isGold(id);
export const nameOf = (id: string): string => (id === 'home' ? '自分の家' : id === 'house' ? '建物' : good(id)?.name ?? '');

export const WALLPAPER = ['#f6ead2', '#f7c9c4', '#bfe3cf', '#bcd7f3', '#d6caf3', '#3a4a6b'];
export const FLOORING = ['#d9a871', '#8a5f3f', '#e9dcc3', '#9fb0c4', '#d98a7a', '#5d7a66'];

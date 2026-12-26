// マイタウンに置けるもの。形は部品の並び（データ）で書き、3Dと一覧の絵の両方がこれを使う。
import { ITEMS } from './items';
import { PLACES } from './places';
import { around, ball, BRASS, four, GRANITE, IRON, knob, lamp, mix, OAK, put, pool, ring, rod, shade, slab, TEAK, tube, turn, box, wood, type Part } from './build';
import { houseParts, type Design } from './house';
import { HOME_SHAPES } from './shapes-home';
import { boot, PLAZA_SHAPES, TOWN_SHAPES } from './shapes-town';

export { houseParts, type Design, type Part };

const GOLD = '#ffc93c', INK = '#2b3a55', WHITE = '#f6f3ea', WOOD = '#b9824d';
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

/** ショップにならぶもの */
export const GOODS: Good[] = [
  // ---- 町
  g('path', '石だたみ', 'town', [1, 1], 5, ['#d8d0bf', '#c58d6b', '#8d97a3', '#f0dcae'], TOWN_SHAPES.path!, { flat: true }),
  g('flowers', '花だん', 'town', [1, 1], 15, BRIGHT, TOWN_SHAPES.flowers!),
  g('hedge', '生けがき', 'town', [2, 1], 20, ['#4f9c58', '#7bb661', '#2f7d64', '#c98a4b'], TOWN_SHAPES.hedge!),
  g('fence', '木のさく', 'town', [2, 1], 15, TIMBER, TOWN_SHAPES.fence!),
  g('tree', '丸い木', 'town', [1, 1], 25, ['#4f9c58', '#f29bb7', '#e8893f', '#e9c84a', '#a8dcc0'], TOWN_SHAPES.tree!),
  g('pine', 'とがった木', 'town', [1, 1], 25, ['#2f7d64', '#4f9c58', '#dfeef2', '#5f7fb8'], TOWN_SHAPES.pine!),
  g('lamp', '街灯', 'town', [1, 1], 35, ['#ffd98a', '#9fe8ff', '#ffb0c4', '#c9ffb8'], TOWN_SHAPES.lamp!),
  g('seat', '木かげの長いす', 'town', [2, 1], 30, TIMBER, TOWN_SHAPES.seat!),
  g('cafe', 'カフェの席', 'town', [2, 2], 60, BRIGHT, TOWN_SHAPES.cafe!),
  g('pond', '小さな池', 'town', [3, 2], 70, ['#7fd3ee', '#8fe3c4', '#a9b8f2'], TOWN_SHAPES.pond!),
  g('arch', '花のアーチ', 'town', [3, 1], 80, SOFT, TOWN_SHAPES.arch!, { air: true }),
  g('swing', 'ブランコ', 'town', [3, 2], 80, BRIGHT, TOWN_SHAPES.swing!),
  g('tent', 'キャンプのテント', 'town', [2, 2], 90, BRIGHT, TOWN_SHAPES.tent!),
  g('windmill', '風車', 'town', [2, 2], 150, BRIGHT, TOWN_SHAPES.windmill!),
  g('stage', '小さなステージ', 'town', [4, 2], 160, BRIGHT, TOWN_SHAPES.stage!),
  g('boots', '長靴の植木ばち', 'town', [1, 1], 20, BRIGHT, TOWN_SHAPES.boots!),
  // 釣りができる水辺。町に1つだけ
  g('spot', '釣りスポット', 'town', [3, 3], 1000, ['#4fb4dc', '#4fc7a6', '#8d8fe0'], TOWN_SHAPES.spot!),
  // ---- 家の中
  g('rug', '丸いラグ', 'home', [3, 3], 25, SOFT, HOME_SHAPES.rug!, { flat: true }),
  g('mat', '長いラグ', 'home', [3, 2], 25, BRIGHT, HOME_SHAPES.mat!, { flat: true }),
  g('bed', 'ベッド', 'home', [2, 3], 60, SOFT, HOME_SHAPES.bed!),
  g('desk', 'つくえ', 'home', [2, 1], 35, TIMBER, HOME_SHAPES.desk!),
  g('chair', 'いす', 'home', [1, 1], 20, BRIGHT, HOME_SHAPES.chair!),
  g('sofa', 'ソファ', 'home', [3, 1], 70, BRIGHT, HOME_SHAPES.sofa!),
  g('table', '丸テーブル', 'home', [2, 2], 40, TIMBER, HOME_SHAPES.table!),
  g('shelf', '本だな', 'home', [2, 1], 55, TIMBER, HOME_SHAPES.shelf!),
  g('light', 'スタンドライト', 'home', [1, 1], 30, ['#ffd98a', '#9fe8ff', '#ffb0c4', '#c9ffb8'], HOME_SHAPES.light!),
  g('plant', '大きな鉢うえ', 'home', [1, 1], 25, ['#f2674a', '#f6f3ea', '#4c8dff', '#2b3a55'], HOME_SHAPES.plant!),
  g('screen', '大きな画面', 'home', [3, 1], 90, ['#7df0ff', '#ffb0c4', '#c9ffb8', '#ffd98a'], HOME_SHAPES.screen!),
  g('tank', '水そう', 'home', [2, 1], 80, ['#8fdcf2', '#8fe3c4', '#b7b4f5'], HOME_SHAPES.tank!),
  g('kitchen', 'キッチン', 'home', [3, 1], 100, SOFT, HOME_SHAPES.kitchen!),
  g('piano', 'ピアノ', 'home', [2, 1], 150, [INK, WHITE, '#8a3b46', WOOD], HOME_SHAPES.piano!),
];

// ---- 建物。はじめの1つは自分の家。形も色も、あとから何度でも変えられる
export const SHAPES: Record<string, string> = { box: '四角', round: '丸', hex: '六角', step: '段々' };
export const ROOFS: Record<string, string> = { gable: '三角', cone: 'とんがり', dome: 'ドーム', flat: '平ら', garden: '庭つき' };
export const DECOS: Record<string, string> = { none: 'なし', chimney: 'えんとつ', awning: 'ひさし', star: '星', flag: '旗' };
export const WALLS = ['#f6f3ea', '#f7c9a8', '#f2a9b4', '#a8dcc0', '#a9cdf2', '#cbbcf2', '#ffe2a0', '#8d97a3', '#2b3a55'];
export const TOPS = ['#e4573d', '#f2a03c', '#ffd35c', '#22b08a', '#3f7fd6', '#7a5aa8', '#e07ba4', '#7d5636', '#2b3a55'];
export const freshDesign = (): Design => ({ shape: 'box', roof: 'gable', deco: 'none', floors: 1, wall: WALLS[0]!, top: TOPS[0]!, door: TOPS[4]! });
export const HOUSE_SIZE: [number, number] = [3, 3];
export const HOUSE_PRICE = 100;
export const isHouse = (id: string): boolean => id === 'home' || id === 'house';

// ---- 集めたもの。宝箱から出たものと、PHASE UP の記念碑は、ここで飾れる
const RARE = { N: '#7d8f98', R: '#a8653f', L: '#c39a4a' };
const TRAIL: Record<string, string[]> = { petal: ['#e79ab4', '#f3cdd6'], bubble: ['#a9dbe2', '#eef6f4'], spark: ['#ffc65c', '#ef7d4a'], aurora: ['#83dcc4', '#8fb0e6', '#b99ae0'] };
const PLAZA: Record<string, { size: [number, number]; air?: boolean; sky?: boolean }> = {
  bench: { size: [2, 1] }, balloons: { size: [1, 1] }, lanterns: { size: [3, 1], air: true }, flags: { size: [2, 1] }, fountain: { size: [3, 3] }, telescope: { size: [2, 2] }, whale: { size: [2, 3], air: true, sky: true }, planet: { size: [2, 2] },
};
/** 飾り台。段のついた石と、金具のふち */
const plinth = (c: string, r: number, y: number, h: number): Part[] => [turn(GRANITE, [[0, 0], [r, 0], [r, h * 0.24], [r * 0.9, h * 0.34], [r * 0.86, h * 0.76], [r * 0.94, h * 0.86], [r * 0.94, h], [0, h]], [0, y, 0], 'stone', 20), ring(c, [r * 2.02, r * 2.02, 1], [0, y + h * 0.86, 0], [Math.PI / 2, 0, 0], { r: 0.018 })];
/** 足あとの光を閉じこめた、コルク栓のびん */
const jar = (c: string, glow: string[]): Part[] => [
  ...plinth(c, 0.38, 0, 0.2), ...around(10, 1, (x, z, k) => lamp(k % 3 ? 'ball' : 'gem', glow[k % glow.length]!, [0.1, 0.1, 0.1], [x * (0.06 + (k % 4) * 0.035), 0.34 + k * 0.055, z * (0.06 + (k % 4) * 0.035)])),
  ...around(6, 0.225, (x, z) => tube('#cfdedd', [[x, 0.24, z], [x * 1.06, 0.5, z * 1.06], [x, 0.86, z], [x * 0.5, 1, z * 0.5]], 0.008, 0.008, 'metal', 4)), ...[0.26, 0.56, 0.86].map((y) => ring('#cfdedd', [0.49, 0.49, 1], [0, y, 0], [Math.PI / 2, 0, 0], { r: 0.009 })),
  turn('#b8c9c6', [[0.09, 0.98], [0.13, 0.98], [0.12, 1.1], [0.15, 1.12], [0.15, 1.16], [0.09, 1.16]], [0, 0, 0], 'metal', 14), turn(OAK, [[0, 1.08], [0.09, 1.08], [0.11, 1.26], [0, 1.27]], [0, 0, 0], 'bark', 12), tube('#c0a578', [[0.13, 1.05, 0], [0.2, 0.94, 0.05], [0.18, 0.84, 0.1]], 0.01, 0.01, 'rope', 4), slab('#e7dcc2', [[-0.07, 0], [0.07, 0], [0.07, -0.13], [0, -0.17], [-0.07, -0.13]], 0.01, [0.19, 0.86, 0.12], 'cloth', [0, 0.8, 0.1]), pool(glow[0]!, 1.2, [0, 0.05, 0]),
];
const COLLECT: Good[] = ITEMS.map((i) => {
  const c = RARE[i.rarity];
  if (i.kind === 'plaza') return g(i.id, i.name, 'town', PLAZA[i.id]!.size, 0, ['#ffffff'], () => PLAZA_SHAPES[i.id]!, { air: PLAZA[i.id]!.air, sky: PLAZA[i.id]!.sky });
  if (i.kind === 'trail') return g(i.id, `${i.name}のびん`, 'both', [1, 1], 0, ['#ffffff'], () => jar(c, TRAIL[i.id]!));
  return g(i.id, i.name, 'both', [1, 1], 0, ['#ffffff'], () => plinth(c, 0.46, 0, 0.34));
});
const bronze = (c: string) => mix(c, '#7c6242', 0.4);
/** 場所ごとの記念碑: 天球儀・灯台・てんびん・灯ろう・鐘 */
const EMBLEM: Record<string, (c: string) => Part[]> = {
  math: (c) => [rod(BRASS, [0.06, 0.3, 0.06], [0, 0.14, 0]), ...[0, 1.05, 2.1].map((a) => ring(BRASS, [0.8, 0.8, 1], [0, 0.62, 0], [0, a, 0], { r: 0.016 })), ring(bronze(c), [0.88, 0.88, 1], [0, 0.62, 0], [1.2, 0, 0], { r: 0.03 }), knob(bronze(c), [0.26, 0.26, 0.26], [0, 0.62, 0]), tube(BRASS, [[-0.2, 0.22, 0], [0.2, 1.02, 0]], 0.011)],
  science: (c) => [turn('#e4dccb', [[0, 0], [0.2, 0], [0.13, 0.66], [0, 0.66]], [0, 0, 0], 'plaster', 16), ...[0.12, 0.36].map((y) => turn(bronze(c), [[0.12, y], [0.21 - y * 0.106, y], [0.21 - (y + 0.12) * 0.106, y + 0.12], [0.12, y + 0.12]], [0, 0, 0], 'plaster', 16)), ring(IRON, [0.42, 0.42, 1], [0, 0.68, 0], [Math.PI / 2, 0, 0], { r: 0.016 }), lamp('cyl', '#ffd68a', [0.17, 0.17, 0.17], [0, 0.77, 0]), turn(bronze(c), [[0, 0.86], [0.15, 0.86], [0.05, 0.98], [0, 1.04]], [0, 0, 0], 'metal', 12)],
  social: (c) => [turn(BRASS, [[0, 0], [0.2, 0], [0.18, 0.05], [0.04, 0.1], [0.03, 0.8], [0.05, 0.84], [0, 0.88]], [0, 0, 0], 'metal', 14), tube(BRASS, [[-0.38, 0.72, 0], [0, 0.82, 0], [0.38, 0.72, 0]], 0.02), ...[-0.38, 0.38].flatMap((x) => [...[-0.12, 0.12].map((d) => tube(IRON, [[x, 0.72, 0], [x + d, 0.42, 0]], 0.006, 0.006, 'metal', 4)), turn(bronze(c), [[0, 0.36], [0.1, 0.37], [0.15, 0.42], [0.13, 0.42], [0, 0.39]], [x, 0, 0], 'metal', 14)]), ball('#b8523f', [0.12, 0.12, 0.12], [-0.38, 0.45, 0]), knob(BRASS, [0.1, 0.1, 0.1], [0.38, 0.45, 0])],
  japanese: (c) => [turn(GRANITE, [[0, 0], [0.24, 0], [0.2, 0.08], [0.09, 0.14], [0.08, 0.46], [0.2, 0.54], [0.2, 0.6], [0, 0.6]], [0, 0, 0], 'stone', 6), lamp('box', '#ffcf87', [0.17, 0.2, 0.17], [0, 0.7, 0]), ...four(0.11, 0.11, (x, z) => box(GRANITE, [0.05, 0.22, 0.05], [x, 0.7, z])), turn(bronze(c), [[0, 0.8], [0.32, 0.8], [0.34, 0.86], [0.14, 0.95], [0.04, 1], [0, 1.1]], [0, 0, 0], 'metal', 6)],
  english: (c) => [...[-0.26, 0.26].map((x) => wood(TEAK, [0.06, 0.92, 0.08], [x, 0.46, 0])), wood(TEAK, [0.74, 0.08, 0.12], [0, 0.94, 0]), turn(bronze(c), [[0, 0.8], [0.06, 0.8], [0.13, 0.68], [0.15, 0.46], [0.22, 0.34], [0.2, 0.34], [0.12, 0.48], [0, 0.72]], [0, 0, 0], 'metal', 18), knob(BRASS, [0.08, 0.08, 0.08], [0, 0.34, 0]), tube('#c0a578', [[0, 0.32, 0], [0.03, 0.2, 0.02], [0, 0.1, 0]], 0.012, 0.016, 'rope', 5)],
};
/** PHASE UP の記念碑。上がるたびに台が1段ふえる。c は「段数」 */
const trophyParts = (id: string, color: string, steps: number): Part[] => [
  ...Array.from({ length: steps }, (_, i) => plinth(i % 2 ? BRASS : shade(color, 0.8), 0.48 - i * 0.055, i * 0.27, 0.27)).flat(), ...put(EMBLEM[id]!(color), 0, steps * 0.27, 0, 0, 0.95),
];
export const TROPHIES: Good[] = PLACES.map((q) => g(`trophy-${q.id}`, `${q.name}の記念碑`, 'both', [1, 1], 0, ['1', '2', '3', '4'], (c) => trophyParts(q.id, q.color, Number(c))));

// ---- 釣りで出るもの
export const SPOT = 'spot';
export const FISHABLE: string[] = GOODS.filter((x) => x.id !== 'path' && x.id !== SPOT).map((x) => x.id);
export const goldOf = (id: string): string => `gold-${id}`;
export const isGold = (id: string): boolean => id.startsWith('gold-');
/** 明るさはそのままに、色だけを金にする */
const LEAFING = ['#7a5216', '#a87420', '#cf9a34', '#e8bd58', '#f6dfa0'];
const gild = (q: Part): Part => {
  const v = parseInt(q.c.slice(1), 16), l = (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 256;
  return { ...q, c: LEAFING[Math.floor(l * LEAFING.length)]!, ...(q.m && !['glass', 'lamp', 'water'].includes(q.m) && { m: 'metal' as const }) };
};
const GOLDEN: Good[] = GOODS.filter((x) => FISHABLE.includes(x.id)).map((x) => ({
  ...x, id: goldOf(x.id), name: `黄金の${x.name}`, price: 0, tints: [GOLD],
  parts: () => [...x.parts(x.tints[0]!).map(gild), ...(x.flat ? [] : four(x.size[0] / 2 - 0.12, x.size[1] / 2 - 0.12, (a, b) => lamp('gem', '#ffe6a0', [0.1, 0.18, 0.1], [a, 0.12, b])))],
}));
/** 釣り上げたままの姿。長靴のほかは、色があせて傾いている */
export const wreck = (id: string): Part[] => {
  if (id === 'boots') return boot('#7b8a5e');
  return good(id)!.parts(good(id)!.tints[0]!).map((q, i): Part => {
    const v = parseInt(q.c.slice(1), 16), l = Math.round((0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) * 0.62), h = (k: number) => Math.min(255, l + k).toString(16).padStart(2, '0');
    return { ...q, glow: false, c: `#${h(26)}${h(34)}${h(28)}`, rot: [(q.rot?.[0] ?? 0) + (i % 3 - 1) * 0.045, q.rot?.[1] ?? 0, (q.rot?.[2] ?? 0) + (i % 2 ? 0.05 : -0.035)] };
  });
};

export const ALL: Good[] = [...GOODS, ...COLLECT, ...TROPHIES, ...GOLDEN];
const BY = new Map(ALL.map((x) => [x.id, x]));
export const good = (id: string): Good | undefined => BY.get(id);
export const isWear = (id: string): boolean => ITEMS.some((i) => i.id === id && i.kind === 'wear');
export const isCollection = (id: string): boolean => !GOODS.some((x) => x.id === id) && !isHouse(id) && !isGold(id);
export const nameOf = (id: string): string => (id === 'home' ? '自分の家' : id === 'house' ? '建物' : good(id)?.name ?? '');

export const WALLPAPER = ['#f6ead2', '#f7c9c4', '#bfe3cf', '#9fc6ee', '#c9b9f0', '#3a4a6b'];
export const FLOORING = ['#d9a871', '#8a5f3f', '#e9dcc3', '#9fb0c4', '#d98a7a', '#5d7a66'];

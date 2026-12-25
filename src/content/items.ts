// カプセルの中身。すべて見た目だけで、強さや進み方は変わらない。お金では引けない。
export type Rarity = 'N' | 'R' | 'L';
export interface Item {
  id: string;
  name: string;
  kind: 'wear' | 'trail' | 'plaza';
  rarity: Rarity;
}
export const ITEMS: Item[] = [
  { id: 'shades', name: '星のサングラス', kind: 'wear', rarity: 'N' },
  { id: 'catears', name: 'ネコ耳', kind: 'wear', rarity: 'N' },
  { id: 'flowercrown', name: '花かんむり', kind: 'wear', rarity: 'N' },
  { id: 'antenna', name: '通信アンテナ', kind: 'wear', rarity: 'N' },
  { id: 'cape', name: '風のマント', kind: 'wear', rarity: 'R' },
  { id: 'halo', name: '光の輪', kind: 'wear', rarity: 'R' },
  { id: 'wings', name: '結晶の翼', kind: 'wear', rarity: 'L' },
  { id: 'crown', name: '金のかんむり', kind: 'wear', rarity: 'L' },
  { id: 'petal', name: '花びらの足あと', kind: 'trail', rarity: 'N' },
  { id: 'bubble', name: '泡の足あと', kind: 'trail', rarity: 'N' },
  { id: 'spark', name: '火花の足あと', kind: 'trail', rarity: 'R' },
  { id: 'aurora', name: 'オーロラの足あと', kind: 'trail', rarity: 'L' },
  { id: 'bench', name: '広場のベンチ', kind: 'plaza', rarity: 'N' },
  { id: 'balloons', name: '気球の束', kind: 'plaza', rarity: 'N' },
  { id: 'lanterns', name: 'つり灯り', kind: 'plaza', rarity: 'N' },
  { id: 'flags', name: '祭りの旗', kind: 'plaza', rarity: 'N' },
  { id: 'fountain', name: '光る噴水', kind: 'plaza', rarity: 'R' },
  { id: 'telescope', name: '大きな望遠鏡', kind: 'plaza', rarity: 'R' },
  { id: 'whale', name: '空とぶクジラ', kind: 'plaza', rarity: 'L' },
  { id: 'planet', name: '小さな惑星', kind: 'plaza', rarity: 'L' },
];
export const item = (id: string): Item | undefined => ITEMS.find((i) => i.id === id);
export const PRICE: Record<Rarity, number> = { N: 120, R: 220, L: 400 };
export const RARITY: Record<Rarity, string> = { N: 'NORMAL', R: 'RARE', L: 'LEGEND' };
const WEIGHT: Record<Rarity, number> = { N: 60, R: 30, L: 10 };

/** 持っていないものから1つ。同じものは出ない。全部そろったら null */
export function draw(owned: readonly string[], rnd: () => number): Item | null {
  const pool = ITEMS.filter((i) => !owned.includes(i.id));
  let r = rnd() * pool.reduce((s, i) => s + WEIGHT[i.rarity], 0);
  for (const i of pool) if ((r -= WEIGHT[i.rarity]) < 0) return i;
  return pool.at(-1) ?? null;
}

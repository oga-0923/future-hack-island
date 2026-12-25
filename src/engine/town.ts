// マイタウンのルール。3Dにも画面にも頼らない。
import { freshDesign, FLOORING, good, GOODS, HOUSE_PRICE, HOUSE_SIZE, isCollection, isHouse, SPOT, WALLPAPER, type Design, type Where } from '../content/goods';
import type { Save } from '../save';

export interface Put {
  /** 置いたものの番号 */
  u: number;
  id: string;
  x: number;
  z: number;
  /** 90度ごとの向き */
  r: number;
  /** 色の番号 */
  c: number;
  d?: Design;
}
export interface Town {
  name: string;
  /** はじめて来たときの案内を見た */
  seen: boolean;
  n: number;
  /** ショップの品物の持ち数（置いてあるものもふくむ） */
  own: Record<string, number>;
  town: Put[];
  home: Put[];
  /** しまった建物のデザイン。次に置くとき戻る */
  stash: Design[];
  wall: number;
  floor: number;
}
export const freshTown = (): Town => ({
  name: '', seen: false, n: 1,
  own: { path: 6, flowers: 2, tree: 2, lamp: 1, bed: 1, table: 1, chair: 1, rug: 1 },
  town: [{ u: 0, id: 'home', x: 0, z: -4, r: 0, c: 0, d: freshDesign() }], home: [], stash: [], wall: 0, floor: 0,
});
/** 物を置ける範囲（まん中が 0） */
export const AREA_OF: Record<Where, { x0: number; x1: number; z0: number; z1: number }> = { town: { x0: -11, x1: 11, z0: -7.5, z1: 8 }, home: { x0: -5, x1: 5, z0: -4, z1: 4 } };
export const LIMIT: Record<Where, number> = { town: 120, home: 60 };
export const HOUSES = 6;

export const sizeOf = (id: string, r: number): [number, number] => {
  const [w, d] = isHouse(id) ? HOUSE_SIZE : good(id)?.size ?? [1, 1];
  return r % 2 ? [d, w] : [w, d];
};
const flat = (id: string) => !!good(id)?.flat;
/** しきもの・ふつう・空。ちがう高さどうしは重ねられる */
const layer = (id: string) => (flat(id) ? 0 : good(id)?.sky ? 2 : 1);
export function fits(t: Town, w: Where, q: Pick<Put, 'id' | 'x' | 'z' | 'r'>, skip = -1): boolean {
  const [a, b] = sizeOf(q.id, q.r), o = AREA_OF[w], e = 0.01;
  if (q.x - a / 2 < o.x0 - e || q.x + a / 2 > o.x1 + e || q.z - b / 2 < o.z0 - e || q.z + b / 2 > o.z1 + e) return false;
  return t[w].every((p) => {
    if (p.u === skip || layer(p.id) !== layer(q.id)) return true;
    const [c, d] = sizeOf(p.id, p.r);
    return Math.abs(p.x - q.x) >= (a + c) / 2 - e || Math.abs(p.z - q.z) >= (b + d) / 2 - e;
  });
}
const snap = (v: number) => Math.round(v * 2) / 2;
/** (x, z) からいちばん近い、置ける場所 */
export function spot(t: Town, w: Where, id: string, r: number, x: number, z: number, skip = -1, reach = 99): [number, number] | null {
  const o = AREA_OF[w];
  let best: [number, number] | null = null, bd = reach + 0.001;
  for (let i = o.x0; i <= o.x1; i += 0.5)
    for (let j = o.z0; j <= o.z1; j += 0.5) {
      const d = Math.hypot(i - x, j - z);
      if (d < bd && fits(t, w, { id, x: i, z: j, r }, skip)) [best, bd] = [[i, j], d];
    }
  return best;
}

type Owned = Pick<Save, 'items' | 'places'>;
/** 持っている数。集めたものは1つずつ、記念碑は PHASE UP した場所の分 */
export function owned(t: Town, s: Owned, id: string): number {
  if (id === 'home') return 1;
  if (id.startsWith('trophy-')) return (s.places[id.slice(7) as keyof Owned['places']]?.phase ?? 1) > 1 ? 1 : 0;
  if (isCollection(id)) return s.items.includes(id) ? 1 : 0;
  return t.own[id] ?? 0;
}
/** まだ置いていない数 */
export const spare = (t: Town, s: Owned, id: string): number => owned(t, s, id) - [...t.town, ...t.home].filter((p) => p.id === id).length;
/** 記念碑の段数は、いまの PHASE で決まる */
export const tintOf = (p: Pick<Put, 'id' | 'c'>, s: Owned): string =>
  p.id.startsWith('trophy-') ? String(Math.max(1, Math.min(4, s.places[p.id.slice(7) as keyof Owned['places']].phase - 1))) : good(p.id)?.tints[p.c] ?? good(p.id)?.tints[0] ?? '#ffffff';

export function put(t: Town, s: Owned, w: Where, id: string, x: number, z: number): { town: Town; u: number } | null {
  const k = isHouse(id) ? 'town' : good(id)?.where;
  if (!k || (k !== 'both' && k !== w) || spare(t, s, id) < 1 || t[w].length >= LIMIT[w]) return null;
  const at = spot(t, w, id, 0, x, z);
  if (!at) return null;
  const stash = [...t.stash], d = id === 'house' ? stash.pop() ?? { ...freshDesign(), top: '#3f7fd6', door: '#e4573d' } : undefined;
  return { u: t.n, town: { ...t, n: t.n + 1, stash, [w]: [...t[w], { u: t.n, id, x: at[0], z: at[1], r: 0, c: 0, ...(d && { d }) }] } };
}
export const find = (t: Town, w: Where, u: number | null): Put | undefined => t[w].find((p) => p.u === u);
const edit = (t: Town, w: Where, u: number, f: Partial<Put>): Town => ({ ...t, [w]: t[w].map((p) => (p.u === u ? { ...p, ...f } : p)) });
/** さした場所へ動かす。少しずれれば入るときは、寄せて置く */
export function move(t: Town, w: Where, u: number, x: number, z: number): Town | null {
  const p = find(t, w, u), o = AREA_OF[w];
  if (!p) return null;
  const [a, b] = sizeOf(p.id, p.r), far = Math.hypot(x - Math.max(o.x0, Math.min(o.x1, x)), z - Math.max(o.z0, Math.min(o.z1, z)));
  if (far > 1.5) return null;
  const at = spot(t, w, p.id, p.r, snap(Math.max(o.x0 + a / 2, Math.min(o.x1 - a / 2, x))), snap(Math.max(o.z0 + b / 2, Math.min(o.z1 - b / 2, z))), u, 1);
  return at ? edit(t, w, u, { x: at[0], z: at[1] }) : null;
}
export function turn(t: Town, w: Where, u: number): Town | null {
  const p = find(t, w, u);
  if (!p) return null;
  const r = (p.r + 1) % 4, at = spot(t, w, p.id, r, p.x, p.z, u, 2);
  return at ? edit(t, w, u, { r, x: at[0], z: at[1] }) : null;
}
export const tint = (t: Town, w: Where, u: number, c: number): Town => edit(t, w, u, { c });
export const design = (t: Town, u: number, d: Partial<Design>): Town => {
  const p = find(t, 'town', u);
  return p?.d ? edit(t, 'town', u, { d: { ...p.d, ...d } }) : t;
};
export function away(t: Town, w: Where, u: number): Town | null {
  const p = find(t, w, u);
  if (!p || p.id === 'home') return null;
  return { ...t, stash: p.d ? [...t.stash, p.d] : t.stash, [w]: t[w].filter((q) => q.u !== u) };
}

export const priceOf = (id: string): number => (id === 'house' ? HOUSE_PRICE : GOODS.find((x) => x.id === id)?.price ?? Infinity);
export const canBuy = (t: Town, bits: number, id: string): boolean => bits >= priceOf(id) && (id !== 'house' || (t.own.house ?? 0) < HOUSES - 1) && (id !== SPOT || !t.own[SPOT]);
/** 交換所: 置いていない品物1つを、同じか安い品物1つと替える */
export const swappable = (give: string, take: string): boolean => give !== take && give !== SPOT && take !== SPOT && !isHouse(give) && !isHouse(take) && priceOf(take) <= priceOf(give) && priceOf(give) < Infinity;
export function swap(t: Town, s: Owned, give: string, take: string): Town | null {
  if (!swappable(give, take) || spare(t, s, give) < 1) return null;
  return { ...t, own: { ...t.own, [give]: t.own[give]! - 1, [take]: (t.own[take] ?? 0) + 1 } };
}

/** 保存から読む。知らない品物や、こわれた値は落とす */
export function readTown(d: Partial<Town> | undefined): Town {
  const e = freshTown();
  if (!d || typeof d !== 'object') return e;
  const ok = (w: Where) => (Array.isArray(d[w]) ? d[w]! : []).filter((p) => p && [p.u, p.x, p.z, p.r, p.c].every(Number.isFinite) && (isHouse(p.id) ? w === 'town' && !!p.d : !!good(p.id)));
  const t: Town = { ...e, ...d, own: { ...(d.own ?? e.own) }, town: ok('town'), home: ok('home'), stash: Array.isArray(d.stash) ? d.stash : [] };
  if (!t.town.some((p) => p.id === 'home')) t.town = [...e.town, ...t.town];
  t.wall = WALLPAPER[t.wall] ? t.wall : 0;
  t.floor = FLOORING[t.floor] ? t.floor : 0;
  t.n = Math.max(1, ...[...t.town, ...t.home].map((p) => p.u + 1));
  return t;
}

// ---- 歩く
/** 町の島の形（角の丸い四角）。half は外の半分、r は角の丸み */
export const LAND = { x: 14.3, z: 11.3, r: 4.5 };
/** 動かない店（まん中の x, z） */
export const STALLS: Record<'shop' | 'swap', [number, number]> = { shop: [-5.5, -9.6], swap: [5.5, -9.6] };
export function walk(t: Town, w: Where, x: number, z: number): [number, number] {
  const R = 0.32;
  const rects = t[w].filter((p) => !flat(p.id) && !good(p.id)?.air).map((p): [number, number, number, number] => [p.x, p.z, ...sizeOf(p.id, p.r)]);
  if (w === 'town') rects.push(...Object.values(STALLS).map(([a, b]): [number, number, number, number] => [a, b, 3.2, 1.8]));
  for (const [a, b, c, d] of rects) {
    const hx = c / 2 - 0.1 + R, hz = d / 2 - 0.1 + R, dx = x - a, dz = z - b;
    if (Math.abs(dx) >= hx || Math.abs(dz) >= hz) continue;
    // 浅いほうへ押し出すので、壁にそってすべる
    if (hx - Math.abs(dx) < hz - Math.abs(dz)) x = a + Math.sign(dx || 1) * hx;
    else z = b + Math.sign(dz || 1) * hz;
  }
  if (w === 'home') return [Math.max(-4.6, Math.min(4.6, x)), Math.max(-3.6, Math.min(4, z))];
  const cx = Math.max(-(LAND.x - LAND.r), Math.min(LAND.x - LAND.r, x)), cz = Math.max(-(LAND.z - LAND.r), Math.min(LAND.z - LAND.r, z)), k = Math.hypot(x - cx, z - cz);
  return k > LAND.r ? [cx + ((x - cx) / k) * LAND.r, cz + ((z - cz) / k) * LAND.r] : [x, z];
}

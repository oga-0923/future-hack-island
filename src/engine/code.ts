// 町を合言葉（文字の並び）にする。サーバーは使わず、合言葉そのものに町が入っている。
// 入れるのは、置いたもの・建物の形と色・壁と床・主人公の姿と、選んで決めた自己紹介（旗印、称号、あいさつ、宝物）。
// 自由に書いた言葉（呼び名、町の名前）、進み方、ビットは入れない。
import { DECOS, FLOORING, good, isHouse, ROOFS, SHAPES, TOPS, WALLPAPER, WALLS, type Design, type Where } from '../content/goods';
import { EXTRAS, HAIR_COLORS, HAIRS, PANTS, SHIRTS, SKINS } from '../content/looks';
import { ITEMS } from '../content/items';
import { COLORS, EMBLEMS, HELLOS, TITLES } from '../content/profile';
import type { Look, Save } from '../save';
import { ID_BITS, type Me } from './social';
import { AREA_OF, fits, freshTown, LIMIT, tintOf, type Put, type Town } from './town';

/** 番号の表。前に作った合言葉が読めなくなるので、並べかえず、足すときは後ろに足す */
export const CODE_IDS = [
  'home', 'house', 'path', 'flowers', 'hedge', 'fence', 'tree', 'pine', 'lamp', 'seat', 'cafe', 'pond', 'arch', 'swing', 'tent', 'windmill', 'stage',
  'rug', 'mat', 'bed', 'desk', 'chair', 'sofa', 'table', 'shelf', 'light', 'plant', 'screen', 'tank', 'kitchen', 'piano',
  'shades', 'catears', 'flowercrown', 'antenna', 'cape', 'halo', 'wings', 'crown', 'petal', 'bubble', 'spark', 'aurora',
  'bench', 'balloons', 'lanterns', 'flags', 'fountain', 'telescope', 'whale', 'planet',
  'trophy-math', 'trophy-science', 'trophy-social', 'trophy-japanese', 'trophy-english',
  'boots', 'spot',
  'gold-flowers', 'gold-hedge', 'gold-fence', 'gold-tree', 'gold-pine', 'gold-lamp', 'gold-seat', 'gold-cafe', 'gold-pond', 'gold-arch', 'gold-swing', 'gold-tent', 'gold-windmill', 'gold-stage', 'gold-boots',
  'gold-rug', 'gold-mat', 'gold-bed', 'gold-desk', 'gold-chair', 'gold-sofa', 'gold-table', 'gold-shelf', 'gold-light', 'gold-plant', 'gold-screen', 'gold-tank', 'gold-kitchen', 'gold-piano',
];
const WEAR = [...EXTRAS, 'shades', 'catears', 'flowercrown', 'antenna', 'cape', 'halo', 'wings', 'crown'];
const LOOKS: [keyof Look, string[], number][] = [['skin', SKINS, 3], ['hair', HAIRS, 3], ['hairColor', HAIR_COLORS, 3], ['top', SHIRTS, 3], ['bottom', PANTS, 3], ['extra', WEAR, 5]];
const DESIGN: [keyof Design, readonly (string | number)[], number][] = [['shape', Object.keys(SHAPES), 3], ['roof', Object.keys(ROOFS), 3], ['deco', Object.keys(DECOS), 3], ['floors', [1, 2, 3], 2], ['wall', WALLS, 4], ['top', TOPS, 4], ['door', TOPS, 4]];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const HEAD = 'FHI1.';
const FORM = /FHI1\.([\w-]{8,1200})/;
const BITS: Record<Where, [number, number]> = { town: [6, 5], home: [5, 5] };

/** 友達に見せる町 */
export interface Guest { town: Town; look: Look; me: Me | null }
/** 自己紹介のうしろに足すところ。番号 → 表の長さ、ビット数 */
const CARD: [Exclude<keyof Me, 'id' | 'fav'>, number, number][] = [['emblem', EMBLEMS.length, 4], ['color', COLORS.length, 3], ['title', TITLES.length, 5], ['hello', HELLOS.length, 4]];

/** 写しまちがいを見つけるための数 */
const check = (b: readonly number[]): number => b.reduce((h, v) => ((h ^ v) * 31 + 7) % 4093, 17);
export function encode(t: Town, look: Look, s: Pick<Save, 'items' | 'places'>, me?: Me): string {
  const b: number[] = [];
  const w = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) b.push((v >> i) & 1); };
  const at = (list: readonly unknown[], v: unknown) => Math.max(0, list.indexOf(v));
  w(t.wall, 3);
  w(t.floor, 3);
  for (const [k, list, n] of LOOKS) w(at(list, look[k]), n);
  for (const k of ['town', 'home'] as const) {
    const o = AREA_OF[k];
    w(t[k].length, 7);
    for (const p of t[k]) {
      w(at(CODE_IDS, p.id), 7);
      w(Math.round((p.x - o.x0) * 2), BITS[k][0]);
      w(Math.round((p.z - o.z0) * 2), BITS[k][1]);
      w(p.r, 2);
      // 記念碑は、いまの段数を入れる
      w(p.id.startsWith('trophy-') ? Number(tintOf(p, s)) - 1 : p.c, 3);
      if (isHouse(p.id)) for (const [q, list, n] of DESIGN) w(at(list, p.d?.[q]), n);
    }
  }
  if (me) {
    w(me.id, ID_BITS);
    for (const [k, , n] of CARD) w(me[k], n);
    w(ITEMS.findIndex((x) => x.id === me.fav) + 1, 6);
  }
  while (b.length % 6) b.push(0);
  const six: number[] = [];
  for (let i = 0; i < b.length; i += 6) six.push(b.slice(i, i + 6).reduce((a, v) => a * 2 + v, 0));
  const c = check(six);
  return HEAD + [...six, c >> 6, c & 63].map((v) => ABC[v]).join('');
}

/** 合言葉から町を作る。人から受け取る文字なので、1つずつ確かめ、おかしければ null */
/** 覚えておくための、よけいな文字のない合言葉 */
export const clean = (text: string): string => [text.replace(/\s+/g, ''), text].map((t) => FORM.exec(t)).find((m) => open(m))?.[0] ?? '';
export function decode(text: string): Guest | null {
  // 改行で切れていればつなぎ、うしろに別の文が続いていれば、そこで切る
  return open(FORM.exec(text.replace(/\s+/g, ''))) ?? open(FORM.exec(text));
}
function open(m: RegExpExecArray | null): Guest | null {
  if (!m) return null;
  const six = [...m[1]!].map((c) => ABC.indexOf(c)), lo = six.pop()!, hi = six.pop()!;
  if (check(six) !== hi * 64 + lo) return null;
  let i = 0, bad = false;
  const r = (n: number): number => {
    let v = 0;
    for (let k = 0; k < n; k++, i++) {
      const d = six[Math.floor(i / 6)];
      if (d === undefined) { bad = true; return 0; }
      v = v * 2 + ((d >> (5 - (i % 6))) & 1);
    }
    return v;
  };
  const of = <T,>(list: readonly T[], n: number): T => {
    const v = list[r(n)];
    if (v === undefined) bad = true;
    return v ?? list[0]!;
  };
  const wall = WALLPAPER.indexOf(of(WALLPAPER, 3)), floor = FLOORING.indexOf(of(FLOORING, 3));
  const look = Object.fromEntries(LOOKS.map(([k, list, n]) => [k, of(list, n)])) as unknown as Look;
  let t: Town = { ...freshTown(), own: {}, seen: true, town: [], home: [], wall, floor };
  let u = 0;
  for (const k of ['town', 'home'] as const) {
    const o = AREA_OF[k], n = r(7);
    if (n > LIMIT[k]) return null;
    for (let j = 0; j < n && !bad; j++) {
      const id = of(CODE_IDS, 7), p: Put = { u: u++, id, x: o.x0 + r(BITS[k][0]) / 2, z: o.z0 + r(BITS[k][1]) / 2, r: r(2), c: r(3) };
      if (isHouse(id)) p.d = Object.fromEntries(DESIGN.map(([q, list, m2]) => [q, of(list, m2)])) as unknown as Design;
      const w = isHouse(id) ? 'town' : good(id)?.where;
      if (bad || (w !== 'both' && w !== k) || (!isHouse(id) && !good(id)!.tints[p.c]) || !fits(t, k, p)) return null;
      t = { ...t, n: u, [k]: [...t[k], p] };
    }
  }
  // 前に作った合言葉には、自己紹介がない（残りは6ビットより短い）
  let me: Me | null = null;
  if (!bad && six.length * 6 - i >= 6) {
    const id = r(ID_BITS), v = CARD.map(([k, len, n]) => { const x = r(n); if (x >= len) bad = true; return [k, x]; }), f = r(6);
    if (f > ITEMS.length) bad = true;
    me = { ...(Object.fromEntries(v) as Omit<Me, 'id' | 'fav'>), id, fav: ITEMS[f - 1]?.id ?? '' };
  }
  return bad || t.town.filter((p) => p.id === 'home').length !== 1 ? null : { town: t, look, me };
}

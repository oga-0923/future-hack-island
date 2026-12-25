// 開発者画面で使う記録。「完成」は、すべてを終えて、持てるものを全部持っている状態
import { FISHABLE, freshDesign, goldOf, GOODS, isHouse, SPOT, type Design } from '../content/goods';
import { ITEMS } from '../content/items';
import { EXTRAS, HAIR_COLORS, HAIRS, PANTS, SHIRTS, SKINS } from '../content/looks';
import { COLORS, EMBLEMS, HELLOS, TITLES } from '../content/profile';
import { SETS, setsOf } from '../content/sets';
import type { Phase } from '../content/types';
import { encode } from '../engine/code';
import { DAY } from '../engine/review';
import { MAX } from '../engine/social';
import { HOUSES, freshTown, type Put, type Town } from '../engine/town';
import { emptySave, PLACE_IDS, type Look, type Save } from '../save';

export const TOP = { bits: 999999, bait: 999, own: 99, chain: 8 };
type Row = [string, number, number, number?, number?, Partial<Design>?];
export const TOWN: Row[] = [
  ['home', 0, -4, 0, 0, { shape: 'round', roof: 'dome', deco: 'star', floors: 3, wall: '#ffe2a0', top: '#7a5aa8', door: '#e4573d' }],
  ['house', -8.5, -5, 0, 0, { shape: 'hex', roof: 'cone', deco: 'flag', floors: 2, wall: '#a9cdf2', top: '#3f7fd6', door: '#ffd35c' }],
  ['house', -4.5, -5, 0, 0, { shape: 'box', roof: 'gable', deco: 'chimney', floors: 1, wall: '#f6f3ea', top: '#e4573d', door: '#3f7fd6' }],
  ['house', 4.5, -5, 0, 0, { shape: 'box', roof: 'flat', deco: 'awning', floors: 2, wall: '#f7c9a8', top: '#22b08a', door: '#7d5636' }],
  ['house', 8.5, -5, 0, 0, { shape: 'step', roof: 'garden', deco: 'none', floors: 3, wall: '#a8dcc0', top: '#f2a03c', door: '#e07ba4' }],
  ['house', -9, 1, 1, 0, { shape: 'round', roof: 'cone', deco: 'chimney', floors: 1, wall: '#cbbcf2', top: '#e07ba4', door: '#ffd35c' }],
  ...Array.from({ length: 9 }, (_, i): Row => ['path', 0, i - 2, 0, 3]),
  ...[-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8].map((x): Row => ['path', x, 1, 0, 3]),
  ...PLACE_IDS.map((p, i): Row => [`trophy-${p}`, 3 + i * 1.5, -1.5]),
  ['telescope', -5, -1.5], ['planet', -2.5, -1.5], ['fountain', -3.5, 3.5], ['whale', 0, 3], ['lanterns', 0, 0], ['bench', 2.5, 0], ['flags', 5.5, 0], ['balloons', 2, 2],
  ['windmill', 10, 0.5, 0, 1], [SPOT, 8, 4.5], ['cafe', 4, 3.5], ['stage', 3.5, 6.5, 0, 4], ['pond', -8, 4], ['swing', -8, 6.5, 0, 1], ['tent', -4.5, 6.5, 0, 2], ['boots', -1.5, 1.5],
  ['tree', 10.5, 7.5, 0, 1], ['tree', -10.5, 7.5], ['pine', -10.5, 5.5, 0, 2], ['lamp', 1.5, 5], [goldOf('tree'), 10.5, 3], [goldOf('lamp'), -1.5, 5.5], ['flowers', 1.5, 3, 0, 3], ['flowers', 10.5, 6], ['seat', 8, 7], ['hedge', -2, 7.5], ['fence', 6.5, 1.5],
];
export const HOME: Row[] = [
  ['rug', 0, 1, 0, 3], ['mat', -3.5, 1, 0, 1], ['kitchen', -3.5, -3.5, 0, 2], ['shelf', -0.5, -3.5], ['piano', 2, -3.5], ['tank', 4, -3.5], ['bed', 4, -0.5, 0, 3], ['screen', 1, -1.5], ['table', 0, 1],
  ['chair', 1.5, 1, 3], ['chair', -1.5, 1, 1, 2], ['sofa', -3.5, -0.5, 0, 3], ['desk', -4, 3.5, 2], ['plant', 4.5, 3.5], ['light', 4.5, 2], [goldOf('chair'), -1.5, -1], [goldOf('plant'), -2, 3.5],
];
const lay = (rows: Row[], from: number): Put[] => rows.map(([id, x, z, r = 0, c = 0, d], i) => ({ u: id === 'home' ? 0 : from + i, id, x, z, r, c, ...(isHouse(id) && { d: { ...freshDesign(), ...d } }) }));
export const fullTown = (): Town => ({
  ...freshTown(), name: 'みなと町', seen: true, n: 100 + HOME.length, town: lay(TOWN, 1), home: lay(HOME, 100), wall: 3, floor: 2,
  own: { ...Object.fromEntries(GOODS.map((g) => [g.id, TOP.own])), ...Object.fromEntries(FISHABLE.map((id) => [goldOf(id), 1])), house: HOUSES - 1, [SPOT]: 1 },
});

/** 5つの場所をすべて、その PHASE の始まりにそろえる。5 は ALL CLEAR */
const upTo = (phase: Phase): Pick<Save, 'places' | 'first' | 'mem'> => {
  const past = SETS.filter((s) => s.phase < phase).flatMap((s) => s.problems.map((p) => p.id));
  return {
    places: Object.fromEntries(PLACE_IDS.map((p) => [p, { phase, cleared: SETS.filter((s) => s.place === p && s.phase < phase).map((s) => s.id), rematch: 0 }])) as Save['places'],
    first: Object.fromEntries(past.map((id) => [id, true])),
    mem: Object.fromEntries(past.map((id) => [id, { step: 4, due: Date.now() + 35 * DAY, tries: 5, ok: true }])),
  };
};
const of = <T,>(a: readonly T[], i: number): T => a[i % a.length]!;
const friends = (s: Save): Save['friends'] => Array.from({ length: MAX.friends }, (_, i) => {
  const id = 1000 + i, look: Look = { skin: of(SKINS, i), hair: of(HAIRS, i), hairColor: of(HAIR_COLORS, i + 1), top: of(SHIRTS, i * 5 + 1), bottom: of(PANTS, i), extra: of([...EXTRAS, ...ITEMS.filter((x) => x.kind === 'wear').map((x) => x.id)], i) };
  const town = { ...s.town, wall: i % 6, floor: i % 5, town: s.town.town.filter((p, k) => p.id === 'home' || (k * 7 + i) % 5 !== 0).map((p) => (p.d ? { ...p, d: { ...p.d, shape: of(['box', 'round', 'hex', 'step'], i + p.u), floors: 1 + ((i + p.u) % 3) } } : p)) };
  return { k: `p${id}`, code: encode(town, look, s, { id, emblem: i % EMBLEMS.length, color: i % COLORS.length, title: i % TITLES.length, hello: i % HELLOS.length, fav: of(ITEMS, i).id }), memo: `見本${i + 1}`, at: Date.now() - i * DAY };
});

export const BASES = { full: '完成（全部クリア・全部マックス）', p4: 'PHASE 4 の始まり', p3: 'PHASE 3 の始まり', p2: 'PHASE 2 の始まり', p1: 'PHASE 1 の始まり', new: 'はじめて開いた人' } as const;
export type Base = keyof typeof BASES;
export function makeSave(b: Base): Save {
  const e = emptySave();
  if (b === 'new') return e;
  const all = Object.fromEntries(PLACE_IDS.map((p) => [p, true]));
  const s: Save = {
    ...e, ...upTo(b === 'full' ? 5 : (Number(b[1]) as Phase)), started: true, nickname: '開発者', look: { ...e.look, extra: 'crown', top: '#8b6cf0' }, trail: 'aurora',
    booted: all, met: { ...all, guide: true }, found: all, bits: TOP.bits, items: ITEMS.map((i) => i.id), best: TOP.chain, clears: SETS.length, town: fullTown(), bridge: true,
    fish: { bait: TOP.bait, casts: 9999, junk: Object.fromEntries(FISHABLE.map((id) => [id, 3])) }, me: { id: 77, emblem: 1, color: 3, title: TITLES.length - 1, hello: 0, fav: 'crown' }, kept: Date.now(),
  };
  s.friends = friends(s);
  s.groups = Array.from({ length: MAX.groups }, (_, i) => ({ id: i + 1, name: `グループ${i + 1}`, color: i % COLORS.length, members: s.friends.slice(i * 6, i * 6 + (i ? 6 : MAX.members)).map((f) => f.k) }));
  return s;
}
/** いまの値と、上限。開発者画面の表に出す */
export const meters = (s: Save): [string, number, number][] => [
  ['ALL CLEAR した場所', PLACE_IDS.filter((p) => s.places[p].phase === 5).length, PLACE_IDS.length],
  ['CLEAR したセット', PLACE_IDS.reduce((n, p) => n + ([1, 2, 3, 4] as Phase[]).reduce((m, f) => m + (s.places[p].phase > f ? setsOf(p, f).length : setsOf(p, f).filter((x) => s.places[p].cleared.includes(x.id)).length), 0), 0), SETS.length],
  ['開けたロック', Object.values(s.first).filter(Boolean).length, SETS.length * 12],
  ['戦利品', s.items.length, ITEMS.length],
  ['称号', TITLES.filter((t) => t.ok(s)).length, TITLES.length],
  ['黄金の品', FISHABLE.filter((id) => s.town.own[goldOf(id)]).length, FISHABLE.length],
  ['ショップの品', GOODS.filter((g) => s.town.own[g.id]).length, GOODS.length],
  ['建物', s.town.town.filter((p) => isHouse(p.id)).length, HOUSES],
  ['フレンド', s.friends.length, MAX.friends],
  ['グループ', s.groups.length, MAX.groups],
  ['連鎖', s.best, TOP.chain],
  ['ビット', s.bits, TOP.bits],
  ['エサ', s.fish.bait, TOP.bait],
];

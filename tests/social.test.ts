import { expect, it } from 'vitest';
import { ITEMS } from '../src/content/items';
import { COLORS, EMBLEMS, HELLOS, TITLES } from '../src/content/profile';
import { decode, encode } from '../src/engine/code';
import { caller, forget, join, keyFor, makeGroup, MAX, meet, type Friend } from '../src/engine/social';
import { emptySave, readSave } from '../src/save';
import { pack, unpack } from '../src/ui/backup';

const f = (k: string): Friend => ({ k, code: `c${k}`, memo: k, at: 1 });
it('自己紹介は、合言葉でそのまま戻る。はしの番号でも読める', () => {
  const s = emptySave();
  const me = { ...s.me, id: 2 ** 30 - 1, emblem: EMBLEMS.length - 1, color: COLORS.length - 1, title: TITLES.length - 1, hello: HELLOS.length - 1, fav: ITEMS.at(-1)!.id };
  for (const m of [me, { ...s.me, id: 1 }]) expect(decode(encode(s.town, s.look, s, m))!.me).toEqual(m);
  expect(decode(encode(s.town, s.look, s))!.me).toBeNull();
});
it('同じ人の新しいカードは、入れかわる。呼び名は残る', () => {
  const list = [{ ...f('p1'), memo: 'アオ' }], r = meet(list, 'p1', 'new', 9);
  expect(r).toEqual({ kind: 'updated', friends: [{ k: 'p1', code: 'new', memo: 'アオ', at: 9 }] });
  expect(meet(r.friends, 'p1', 'new', 20).kind).toBe('same');
  expect(meet(list, 'p2', 'x', 9).friends).toHaveLength(2);
  expect(meet(Array.from({ length: MAX.friends }, (_, i) => f(`p${i}`)), 'z', 'x', 9).kind).toBe('full');
  expect([keyFor(5, 'c'), keyFor(undefined, 'c')]).toEqual(['p5', 'c']);
});
it('グループ: 作る、入れる、はずす。フレンドをはずすとグループからも消える', () => {
  let g = makeGroup([], ' 部活 ')!;
  expect(g[0]!.name).toBe('部活');
  g = join(join(g, 1, 'p1'), 1, 'p2');
  expect(g[0]!.members).toEqual(['p1', 'p2']);
  expect(join(g, 1, 'p1')[0]!.members).toEqual(['p2']);
  expect(forget([f('p1'), f('p2')], g, 'p1')).toMatchObject({ friends: [{ k: 'p2' }], groups: [{ members: ['p2'] }] });
  expect(makeGroup([], '  ')).toBeNull();
});
it('遊びに来る人は、続けて同じ人にならない', () => {
  for (let i = 0; i < 20; i++) expect(caller([f('a'), f('b')], 'a', Math.random)!.k).toBe('b');
  expect(caller([f('a')], 'a', Math.random)!.k).toBe('a');
  expect(caller([], null, Math.random)).toBeNull();
});
it('引きつぎファイルで、記録がそのまま戻る。ほかのファイルや、こわれた値は受けつけない', () => {
  const s = { ...emptySave(), started: true, nickname: 'アオ', bits: 77, items: ['crown'], friends: [f('p1')], groups: [{ id: 1, name: 'A', color: 2, members: ['p1'] }] };
  expect(unpack(pack(s))).toEqual(s);
  for (const x of ['', '{}', 'null', '[]', '{"app":"other","save":{"v":2}}']) expect(unpack(x)).toBeNull();
  const bad = readSave(JSON.stringify({ v: 2, bits: 'x', items: 5, look: 3, places: { math: { phase: 9 } }, friends: [{}, 1], groups: [{ id: 1, members: 'x' }], settings: null, town: 4, me: { id: -1, title: 999 } }));
  expect({ ...bad, me: 0 }).toEqual({ ...emptySave(), me: 0, groups: [{ id: 1, name: '', color: 0, members: [] }] });
});
it('前の版の記録も読める。フレンドも残る', () => {
  const s = readSave(JSON.stringify({ v: 2, started: true, friends: [{ code: 'FHI1.x', memo: 'ミナト' }] }));
  expect(s.friends).toEqual([{ k: 'FHI1.x', code: 'FHI1.x', memo: 'ミナト', at: 0 }]);
  expect(s.me.id).toBeGreaterThan(0);
});

import { describe, expect, it } from 'vitest';
import { ALL, DECOS, freshDesign, GOODS, houseParts, ROOFS, SHAPES } from '../src/content/goods';
import { ITEMS } from '../src/content/items';
import { AREA_OF, away, canBuy, design, fits, freshTown, move, owned, put, readTown, spare, swap, tintOf, turn, walk, type Town } from '../src/engine/town';
import { emptySave, readSave } from '../src/save';

const s = { ...emptySave(), items: ['whale', 'crown'] };
const must = <T,>(v: T | null | undefined): T => { if (v == null) throw new Error('null'); return v; };

describe('品物', () => {
  it('番号が重ならず、どの色でも形があり、床の下にもぐらない', () => {
    expect(new Set(ALL.map((g) => g.id)).size).toBe(ALL.length);
    for (const g of ALL) for (const c of g.tints) {
      const ps = g.parts(c);
      expect(ps.length, g.id).toBeGreaterThan(0);
      for (const p of ps) expect([...p.s, ...p.at].every(Number.isFinite), g.id).toBe(true);
    }
    for (const i of ITEMS) expect(ALL.some((g) => g.id === i.id), i.id).toBe(true);
  });
  it('建物は、どの組み合わせでも作れる', () => {
    for (const shape in SHAPES) for (const roof in ROOFS) for (const deco in DECOS) for (const floors of [1, 2, 3]) expect(houseParts({ ...freshDesign(), shape, roof, deco, floors }).length).toBeGreaterThan(5);
  });
});

describe('置く・動かす', () => {
  it('重ならず、はみ出さず、持っている数しか置けない', () => {
    let t = freshTown();
    t = { ...t, own: { ...t.own, tree: 30, pond: 5, seat: 9 } };
    for (const id of [...Array(30).fill('tree'), ...Array(5).fill('pond'), ...Array(9).fill('seat')] as string[]) t = must(put(t, s, 'town', id, 0, 0)).town;
    for (const p of t.town) expect(fits(t, 'town', p, p.u), p.id).toBe(true);
    expect(spare(t, s, 'tree')).toBe(0);
    expect(put(t, s, 'town', 'tree', 0, 0)).toBeNull();
    expect(put(t, s, 'town', 'bed', 0, 0)).toBeNull();
    expect(put(t, s, 'home', 'path', 0, 0)).toBeNull();
  });
  it('しきものの上には置け、しきものどうしは重ならない', () => {
    const a = must(put(freshTown(), s, 'home', 'rug', 0, 0)).town, b = must(put(a, s, 'home', 'table', 0, 0)).town;
    expect(b.home.map((p) => [p.x, p.z])).toEqual([[0, 0], [0, 0]]);
    expect(fits(b, 'home', { id: 'mat', x: 0, z: 0, r: 0 })).toBe(false);
  });
  it('回しても、はみ出さない。動かせない場所では動かない', () => {
    const a = must(put(freshTown(), s, 'home', 'bed', -4, 0));
    let t = a.town;
    for (let i = 0; i < 4; i++) { t = must(turn(t, 'home', a.u)); expect(fits(t, 'home', t.home[0]!, a.u)).toBe(true); }
    expect(t.home[0]!.r).toBe(0);
    expect(move(t, 'home', a.u, 40, 40)).toBeNull();
    const o = AREA_OF.home, m = must(move(t, 'home', a.u, o.x1, o.z1)).home[0]!;
    expect([m.x, m.z]).toEqual([4, 2.5]);
  });
  it('しまうと手もとに戻る。家はしまえない。建物のデザインは残る', () => {
    const a = must(put(freshTown(), s, 'town', 'tree', 5, 5));
    expect(spare(must(away(a.town, 'town', a.u)), s, 'tree')).toBe(2);
    expect(away(freshTown(), 'town', 0)).toBeNull();
    const b = must(put({ ...freshTown(), own: { house: 1 } }, s, 'town', 'house', 5, 0)), c = must(away(design(b.town, b.u, { roof: 'dome', floors: 3 }), 'town', b.u));
    expect(must(put(c, s, 'town', 'house', -5, 0)).town.town.at(-1)!.d).toMatchObject({ roof: 'dome', floors: 3 });
  });
});

describe('集めたもの', () => {
  it('手に入れたものだけ、1つずつ飾れる', () => {
    expect([owned(freshTown(), s, 'whale'), owned(freshTown(), s, 'planet')]).toEqual([1, 0]);
    const t = must(put(freshTown(), s, 'town', 'whale', 0, 5)).town;
    expect(put(t, s, 'town', 'whale', 5, 5)).toBeNull();
  });
  it('記念碑は PHASE UP した場所だけ。上がるほど段がふえる', () => {
    expect(owned(freshTown(), s, 'trophy-math')).toBe(0);
    const at = (phase: 1 | 2 | 3 | 4 | 5) => ({ ...s, places: { ...s.places, math: { ...s.places.math, phase } } });
    expect(owned(freshTown(), at(2), 'trophy-math')).toBe(1);
    expect(([2, 3, 4, 5] as const).map((p) => tintOf({ id: 'trophy-math', c: 0 }, at(p)))).toEqual(['1', '2', '3', '4']);
  });
});

describe('ショップと交換所', () => {
  it('ビットが足りるときだけ。建物は自分の家と合わせて6つまで', () => {
    expect([canBuy(freshTown(), 24, 'tree'), canBuy(freshTown(), 25, 'tree'), canBuy({ ...freshTown(), own: { house: 5 } }, 999, 'house')]).toEqual([false, true, false]);
    expect(canBuy(freshTown(), 99999, 'whale')).toBe(false);
  });
  it('同じか安いものとだけ、1つずつ替わる。置いてあるものは出さない', () => {
    const t = must(swap(freshTown(), s, 'lamp', 'tree'));
    expect([t.own.lamp, t.own.tree]).toEqual([0, 3]);
    expect(swap(freshTown(), s, 'tree', 'windmill')).toBeNull();
    expect(swap(freshTown(), s, 'whale', 'tree')).toBeNull();
    expect(swap(must(put(freshTown(), s, 'town', 'lamp', 0, 5)).town, s, 'lamp', 'tree')).toBeNull();
    for (const g of GOODS.filter((x) => x.id !== 'spot')) expect(swap({ ...freshTown(), own: { [g.id]: 1 } }, s, g.id, 'path') === null).toBe(g.id === 'path');
  });
});

it('歩いても、物の中や島の外へ出ない', () => {
  const t = must(put(freshTown(), s, 'town', 'tree', 5, 5)).town;
  const [x, z] = walk(t, 'town', 5.1, 5);
  expect(Math.max(Math.abs(x - 5), Math.abs(z - 5))).toBeGreaterThan(0.5);
  expect(Math.hypot(...walk(t, 'town', 99, 99))).toBeLessThan(19);
  expect(walk(t, 'home', 9, 9)).toEqual([4.6, 4]);
});
it('前からの記録にも町ができ、こわれた町は直る。町の記録はそのまま戻る', () => {
  expect(readSave('{"v":2,"started":true,"bits":70}')).toMatchObject({ bits: 70, town: { town: [{ id: 'home' }] } });
  expect(readTown({ town: [{ u: 1, id: 'nazo', x: 0, z: 0, r: 0, c: 0 }], wall: 99 } as Partial<Town>)).toMatchObject({ town: [{ id: 'home' }], wall: 0 });
  const t = must(put(freshTown(), s, 'home', 'bed', 0, 0)).town;
  expect(readTown(JSON.parse(JSON.stringify(t)) as Town)).toEqual(t);
});

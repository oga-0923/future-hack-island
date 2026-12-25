import { describe, expect, it } from 'vitest';
import { FISHABLE, good, GOODS, isCollection, wreck } from '../src/content/goods';
import { CODE_IDS, decode, encode } from '../src/engine/code';
import { BAIT, GOLD_PRICE, hook, mendPrice, ODDS, readFishing } from '../src/engine/fish';
import { canBuy, freshTown, priceOf, put, swappable } from '../src/engine/town';
import { emptySave, readSave } from '../src/save';
import { nextTip, TIPS } from '../src/content/tips';
import { ashore, BRIDGE, onBridge, resolve, route, TOWN_Z } from '../src/world/layout';

/** 決まった並びの乱数 */
const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

describe('釣り', () => {
  it('出やすさは合わせて1000で、黄金はちょうど1000回に1回', () => {
    expect(Object.values(ODDS).reduce((a, b) => a + b, 0)).toBe(1000);
    expect(ODDS.gold).toBe(1);
    const n = 400_000, rnd = seeded(7), got: Record<string, number> = { boots: 0, broken: 0, chest: 0, gold: 0 };
    for (let i = 0; i < n; i++) got[hook(rnd).kind]! += 1;
    for (const [k, v] of Object.entries(ODDS)) expect(Math.abs(got[k]! / n - v / 1000), k).toBeLessThan(k === 'gold' ? 0.0003 : 0.005);
  });
  it('どれが出ても、置ける品物になる', () => {
    for (const r of [0, 0.0005, 0.002, 0.079, 0.081, 0.49, 0.51, 0.9999]) for (const q of [0, 0.5, 0.9999]) { let i = 0; const c = hook(() => (i++ ? q : r)); expect(good(c.id), c.id).toBeTruthy(); }
    for (const id of FISHABLE) { expect(wreck(id).length).toBeGreaterThan(0); expect(good(`gold-${id}`)?.name).toBe(`黄金の${good(id)!.name}`); expect(isCollection(`gold-${id}`)).toBe(false); }
  });
  it('直す値段は半額。釣りスポットは1つだけで、交換には出せない', () => {
    for (const id of FISHABLE) expect(mendPrice(id)).toBe(Math.ceil(priceOf(id) / 2));
    expect(priceOf('spot')).toBe(1000);
    expect(canBuy(freshTown(), 1000, 'spot')).toBe(true);
    expect(canBuy(freshTown(), 999, 'spot')).toBe(false);
    expect(canBuy({ ...freshTown(), own: { spot: 1 } }, 9999, 'spot')).toBe(false);
    expect(GOODS.some((g) => swappable('spot', g.id) || swappable(g.id, 'spot') || swappable('gold-tree', g.id) || swappable(g.id, 'gold-tree'))).toBe(false);
  });
  it('お金の回り方が、ねらった範囲におさまる', () => {
    const avg = FISHABLE.reduce((s, id) => s + priceOf(id), 0) / FISHABLE.length, per = (k: keyof typeof ODDS) => (BAIT.clear * ODDS[k]) / 1000;
    // CLEAR 1回の平均: 40〜70 の平均、金のロック（4回に1回 +50）、PHASE UP（120回の CLEAR で20回 +200）
    const income = 55 + 50 / 4 + (200 * 20) / 120;
    const mend = per('broken') * (avg / 2) + per('boots') * mendPrice('boots');
    // 全部直すと、入ってくる分の半分から9割。ビットが余り続けも、足りなくなりもしない
    expect(mend / income).toBeGreaterThan(0.5);
    expect(mend / income).toBeLessThan(0.95);
    // 黄金を売る分は、ならすと収入の2割まで
    expect((per('gold') * GOLD_PRICE) / income).toBeLessThan(0.2);
  });
  it('保存から読める。おかしな値は落とす', () => {
    const s = { ...emptySave(), bridge: true, fish: { bait: 7, junk: { tree: 2, boots: 1 }, casts: 9 } };
    expect(readSave(JSON.stringify(s)).fish).toEqual(s.fish);
    expect(readSave(JSON.stringify(s)).bridge).toBe(true);
    expect(readSave(JSON.stringify({ ...s, fish: undefined, bridge: undefined })).fish).toEqual({ bait: 0, junk: {}, casts: 0 });
    expect(readFishing({ bait: -4, junk: { tree: -1, nothing: 5, home: 2 }, casts: NaN })).toEqual({ bait: 0, junk: {}, casts: 0 });
  });
  it('黄金の品と釣りスポットも、合言葉で運べる', () => {
    expect(CODE_IDS.length).toBeLessThanOrEqual(128);
    expect(new Set(CODE_IDS).size).toBe(CODE_IDS.length);
    for (const g of [...GOODS.map((x) => x.id), ...FISHABLE.map((id) => `gold-${id}`)]) expect(CODE_IDS, g).toContain(g);
    const e = emptySave();
    let t = { ...freshTown(), own: { spot: 1, 'gold-pond': 1 } as Record<string, number> };
    t = put(t, e, 'town', 'spot', 6, 4)!.town;
    t = put(t, e, 'town', 'gold-pond', -6, 4)!.town;
    expect(decode(encode(t, e.look, e))!.town.town.map((p) => p.id)).toEqual(['home', 'spot', 'gold-pond']);
  });
});

describe('橋', () => {
  it('橋の上はまっすぐ渡れ、横には落ちない。橋の外からは乗れない', () => {
    let x = 0, z = 17;
    for (let i = 0; i < 400 && z < BRIDGE.b; i++) [x, z] = onBridge(x, z, x + 0.05, z + 0.1) ?? resolve(x + 0.02, z + 0.1);
    expect(z).toBeGreaterThanOrEqual(BRIDGE.b);
    expect(Math.abs(x)).toBeLessThanOrEqual(1);
    expect(onBridge(5, 17.5, 5, 18.6)).toBeNull();
    expect(onBridge(0, 25, 3, 25)).toEqual([1, 25]);
  });
  it('海をさしても、行き先は歩ける岸か橋の上になる', () => {
    for (let x = -20; x <= 20; x += 2) for (let z = 10; z < 40; z++) {
      const [a, b] = ashore(x, z);
      if (b > BRIDGE.a + 0.01 && b < BRIDGE.b) expect(Math.abs(a), `${x},${z}`).toBeLessThanOrEqual(1);
    }
  });
  it('向こう岸をさすと、橋の両はしを通る', () => {
    expect(route(0, 10)).toEqual([]);
    expect(route(0, TOWN_Z).map((p) => p[1])).toEqual([17.9, BRIDGE.b + 0.5]);
    expect(route(TOWN_Z, 0).map((p) => p[1])).toEqual([BRIDGE.b + 0.5, 17.9]);
    expect(route(25, 0)).toHaveLength(1);
  });
});

it('舟のひとことは1行におさまり、ひと回りするまで同じものが出ない', () => {
  for (const t of TIPS) expect([...t].length, t).toBeLessThanOrEqual(24);
  expect(new Set(TIPS.map(() => nextTip())).size).toBe(TIPS.length);
});

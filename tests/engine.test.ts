import { describe, expect, it } from 'vitest';
import { shuffle } from '../src/engine/judge';
import { ARGUMENT, argumentOk, demand, ENGLISH, linearOk, marketOk, OHM, ohmOk, OHMS, supply, VOLTS } from '../src/engine/labs';
import { DAY, dueList, update } from '../src/engine/review';
import { readSave } from '../src/store';

const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

describe('装置は、かならず解けて、答えが1つに決まる', () => {
  it('光の直線', () => {
    for (const i of [0, 1, 2]) expect(range(-3, 3, 0.5).flatMap((a) => range(-4, 8, 1).filter((b) => linearOk(i, a, b)))).toHaveLength(1);
  });
  it('電流', () => {
    OHM.forEach((s, i) => {
      const vs = s.fixV ? [s.fixV] : VOLTS;
      const rs = s.fixR ? [s.fixR] : OHMS;
      expect(vs.flatMap((v) => rs.filter((r) => ohmOk(i, v, r)))).toHaveLength(1);
    });
  });
  it('市場。猛暑では価格も量も上がり、不作では価格が上がって量が減る', () => {
    const eq = [0, 1, 2].map((i) => range(100, 600, 50).filter((p) => marketOk(i, p)));
    expect(eq).toEqual([[300], [400], [400]]);
    expect(demand(1, 400)).toBeGreaterThan(demand(0, 300));
    expect(supply(2, 400)).toBeLessThan(supply(0, 300));
  });
  it('言葉の橋', () => {
    ARGUMENT.forEach((r, i) => {
      expect(r.evidence.flatMap((e) => r.reason.filter((x) => argumentOk(i, e.text, x.text)))).toHaveLength(1);
      for (const c of [...r.evidence.slice(1), ...r.reason.slice(1)]) expect(c.note).toBeTruthy();
    });
  });
  it('ドローン', () => {
    for (const r of ENGLISH) {
      const combos = r.slots.length === 1 ? r.slots[0]!.map((_, i) => [i]) : r.slots[0]!.flatMap((_, i) => r.slots[1]!.map((__, j) => [i, j]));
      expect(combos.filter((c) => r.go(c) === r.target)).toHaveLength(1);
    }
  });
});

describe('復習', () => {
  it('思い出せるたびに間隔がのびる。勘で当たったときはのびない', () => {
    let m = update(undefined, true, 'sure', 0);
    expect(m.due).toBe(DAY);
    m = update(m, true, 'sure', m.due);
    expect(m.due).toBe(DAY + 3 * DAY);
    expect(update(m, true, 'guess', m.due).step).toBe(0);
  });
  it('続けて解いても、間隔は進まない', () => {
    const m = update(undefined, true, 'sure', 0);
    expect(update(m, true, 'sure', 1000)).toMatchObject({ step: 0, due: m.due });
  });
  it('まちがえたら翌日に戻る。自信があったものが先に出る', () => {
    const a = update(undefined, false, 'guess', 0);
    const b = update(undefined, false, 'sure', 5);
    expect(b.surprise).toBe(true);
    expect(dueList({ a, b }, DAY * 2)).toEqual(['b', 'a']);
    expect(dueList({ a, b }, 10)).toEqual([]);
  });
});

it('並べかえは中身を変えない', () => {
  expect(shuffle([1, 2, 3, 4], 7).sort()).toEqual([1, 2, 3, 4]);
  expect(shuffle([1, 2, 3, 4], 7)).toEqual(shuffle([1, 2, 3, 4], 7));
});
it('こわれたセーブでも始められる', () => {
  expect(readSave('{').started).toBe(false);
  expect(readSave('{"v":1,"started":true}').settings.sound).toBe(true);
});

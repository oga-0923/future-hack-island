import { describe, expect, it } from 'vitest';
import { CURRICULUM } from '../src/content/curriculum';
import { SUBJECTS } from '../src/content/subjects';
import { UNITS } from '../src/content/units';
import { correctText, judge, parseNumber } from '../src/engine/judge';

describe('学習内容', () => {
  it('5教科すべてに単元と住人がいて、地図の一覧からたどれる', () => {
    for (const s of SUBJECTS) {
      expect(UNITS.find((u) => u.id === s.unitId)?.subject).toBe(s.id);
      expect(CURRICULUM.filter((c) => c.unitId === s.unitId)).toHaveLength(1);
      for (const g of [0, 1, 2, 3]) expect(CURRICULUM.some((c) => c.subject === s.id && c.grade === g)).toBe(true);
    }
  });
  it('各単元に、基本・標準・応用・高校への橋がそろう', () => {
    for (const u of UNITS) {
      expect(u.problems).toHaveLength(8);
      expect(new Set(u.problems.map((p) => p.level))).toEqual(new Set(['basic', 'standard', 'advanced', 'bridge']));
    }
  });
  it('問題IDは重ならず、解説とヒントがある', () => {
    const all = UNITS.flatMap((u) => u.problems);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    for (const p of all) expect(p.hint.length * p.why.length, p.id).toBeGreaterThan(0);
  });
  it('選択肢は重ならず、誤答すべてに考え違いの説明がある', () => {
    for (const p of UNITS.flatMap((u) => u.problems)) {
      if (p.type !== 'choice') continue;
      expect(new Set(p.options.map((o) => o.text)).size, p.id).toBe(4);
      p.options.slice(1).forEach((o, i) => expect(judge(p, { type: 'choice', index: i + 1 }), p.id + o.text).toMatchObject({ ok: false, note: expect.any(String) }));
      expect(judge(p, { type: 'choice', index: 0 }).ok).toBe(true);
    }
  });
  it('数値の答えを別の計算で確かめる', () => {
    const check: Record<string, number> = {
      'linear-2': -2 * 3 + 5, 'linear-4': (9 - 3) / (4 - 1), 'linear-5': 3 - 2 * 1, 'linear-6': (40 - 10) / 3, 'linear-7': (7 - 1) / (1 + 2), 'linear-8': (1000 - 400) / (35 - 20),
      'ohm-2': 6 / 20, 'ohm-3': 15 * 0.4, 'ohm-5': 6 / (10 + 20), 'ohm-6': 6 / 10 + 6 / 30, 'ohm-7': 500 / 100, 'ohm-8': 1 / (1 / 20 + 1 / 30),
      'market-6': 40 - 20, 'argument-5': '私は/昨日/図書館で/本を/借りた'.split('/').length,
    };
    for (const p of UNITS.flatMap((u) => u.problems)) {
      if (p.type !== 'number') continue;
      expect(p.answer, p.id).toBeCloseTo(check[p.id]!, 9);
      expect(judge(p, { type: 'number', raw: correctText({ ...p, unit: undefined }) }).ok, p.id).toBe(true);
      for (const s of p.slips ?? []) expect(judge(p, { type: 'number', raw: String(s.value) }), p.id).toEqual({ ok: false, note: s.note });
    }
  });
  it('全角・マイナス記号・分数で入力できる', () => {
    expect(parseNumber('−１')).toBe(-1);
    expect(parseNumber('０．３')).toBe(0.3);
    expect(parseNumber('3/10')).toBeCloseTo(0.3);
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1/0')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });
});

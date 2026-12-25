import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/content/places';
import { READY, SETS, setsOf } from '../src/content/sets';
import { correctText, judge, parseNumber } from '../src/engine/judge';

const all = SETS.flatMap((s) => s.problems);
/** 手で書いた答えとは別に、式から計算し直した値 */
const CHECK: Record<string, number> = {
  'm1-sign-1': -3 + 5, 'm1-sign-2': 4 - 9, 'm1-sign-3': -6 + -7, 'm1-sign-4': -4 * -5, 'm1-sign-5': 36 / -9, 'm1-sign-6': 5 - -8, 'm1-sign-7': -(3 ** 2) + 10,
  'm1-letter-2': 3 * -2 + 10, 'm1-letter-6': 2 * 3 - -4,
  'm1-equation-1': 12 - 7, 'm1-equation-2': -18 / 3, 'm1-equation-3': (9 + 5) / 2, 'm1-equation-4': (16 - 4) / (5 - 2), 'm1-equation-5': 3 * 4, 'm1-equation-6': 15 / 3 + 2, 'm1-equation-7': (870 - 120) / 5, 'm1-equation-8': (60 * 10) / (80 - 60),
  'm1-gear-1': 3 * -4, 'm1-gear-2': (10 / 2) * 7, 'm1-gear-3': 24 / 6, 'm1-gear-4': (3 * 8) / 4, 'm1-gear-6': (40 * 3) / 20, 'm1-gear-8': (240 / 80) * 5,
  'm1-blueprint-4': 12 * 5, 'm1-blueprint-5': (6 * 6 * 4) / 3, 'm1-blueprint-7': 12 - 1 - 3 - 4,
  'm1-data-1': (12 + 15 + 9 + 14 + 10) / 5, 'm1-data-2': [3, 9, 4, 8, 6].sort((a, b) => a - b)[2]!, 'm1-data-3': 22, 'm1-data-4': 31 - 14, 'm1-data-5': 14 / 40, 'm1-data-6': 4 + 7 + 9, 'm1-data-7': (10 + 20) / 2,
  's1-light-1': 35, 's1-light-7': 340 * 4, 's1-light-8': 200 / 0.5, 's1-force-2': 350 / 100, 's1-force-3': (3 / 2) * 6, 's1-force-7': 600 / 100 / 6, 's1-force-8': (18 - 12) / 2,
  's1-matter-1': 54 / 20, 's1-solution-1': (10 / (90 + 10)) * 100, 's1-solution-2': 150 * 0.2, 's1-solution-5': 110 - 32, 's1-earth-4': 80 / 4 - 80 / 8,
  'g1-globe-3': 135 / 15, 'g1-globe-6': (135 + 75) / 15, 'g1-capital-1': 710, 'g1-capital-2': 794, 'j1-frame-3': '明日は/朝から/雨が/降る'.split('/').length,
  'linear-2': -2 * 3 + 5, 'linear-4': (9 - 3) / (4 - 1), 'linear-5': 3 - 2, 'linear-6': (40 - 10) / 3, 'linear-7': (7 - 1) / (1 + 2), 'linear-8': (1000 - 400) / (35 - 20),
  'ohm-2': 6 / 20, 'ohm-3': 15 * 0.4, 'ohm-5': 6 / 30, 'ohm-6': 6 / 10 + 6 / 30, 'ohm-7': 500 / 100, 'ohm-8': 1 / (1 / 20 + 1 / 30), 'market-6': 40 - 20, 'argument-5': '私は/昨日/図書館で/本を/借りた'.split('/').length,
};

describe('ロックの中身', () => {
  it('Phase 1 は、5か所それぞれに6セット。1セットは必ず8つ', () => {
    for (const p of PLACES) expect(setsOf(p.id, 1), p.id).toHaveLength(6);
    for (const s of SETS) {
      expect(s.problems, s.id).toHaveLength(8);
      expect(s.rules, s.id).toHaveLength(3);
    }
    expect(READY).toEqual({ 1: true, 2: false, 3: false });
  });
  it('IDが重ならず、理由が書いてある', () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    expect(new Set(SETS.map((s) => s.code)).size).toBe(SETS.length);
    for (const p of all) expect(p.why.length, p.id).toBeGreaterThan(3);
  });
  it('選択肢は4つで重ならず、合うのは1つ', () => {
    for (const p of all) {
      if (p.type !== 'choice') continue;
      expect(new Set(p.options.map((o) => o.text)).size, p.id).toBe(4);
      expect(p.options.map((_, index) => judge(p, { type: 'choice', index }).ok), p.id).toEqual([true, false, false, false]);
    }
  });
  it('数の答えは、すべて計算し直して確かめる', () => {
    for (const p of all) {
      if (p.type !== 'number') continue;
      expect(CHECK[p.id], `${p.id} の検算がない`).toBeDefined();
      expect(p.answer, p.id).toBeCloseTo(CHECK[p.id]!, 9);
      expect(judge(p, { type: 'number', raw: correctText({ ...p, unit: undefined }) }).ok, p.id).toBe(true);
    }
  });
  it('並べる言葉は重ならない', () => {
    for (const p of all) if (p.type === 'order') expect(new Set(p.parts).size, p.id).toBe(p.parts.length);
  });
  it('入力はゆるく受けとる', () => {
    expect([parseNumber('−１'), parseNumber('０．３'), parseNumber('abc'), parseNumber('1/0')]).toEqual([-1, 0.3, null, null]);
  });
});

describe('勉強の気配を消す', () => {
  const BAN = ['問題', '正解', '不正解', '復習', '勉強', '学習', '宿題', '授業', '教科', '科目', '数学', '理科', '国語', '英語', '社会科', '中学', '高校', '学年', '年生', '先生', '採点', '解説', '単元', '基本', '応用', 'テスト', '教科書'];
  it('ロックに出る文字に、学校の言葉がない', () => {
    for (const s of SETS) {
      const text = [s.code, ...s.rules, ...s.problems.flatMap((p) => [p.q, p.why, ...(p.type === 'choice' ? p.options.flatMap((o) => [o.text, o.note ?? '']) : [])])].join('\n');
      for (const w of BAN) expect(text.includes(w), `${s.id}: ${w}`).toBe(false);
    }
  });
  it('画面と会話にも、学校の言葉がない（保護者・先生向けの About だけ例外）', () => {
    const files = [...readdirSync('src/ui').map((f) => `src/ui/${f}`), 'src/content/places.ts', 'src/content/items.ts', 'src/engine/labs.ts', 'src/engine/run.ts', 'src/world/world.tsx', 'src/world/devices.tsx'].filter((f) => /\.tsx?$/.test(f) && !f.endsWith('About.tsx'));
    for (const f of files) {
      const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const w of BAN) expect(text.includes(w), `${f}: ${w}`).toBe(false);
    }
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACES } from '../src/content/places';
import { READY, SETS, setsOf } from '../src/content/sets';
import { POOL } from '../src/engine/run';
import { correctText, judge, parseNumber } from '../src/engine/judge';

const all = SETS.flatMap((s) => s.problems);
const ints = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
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
  'm2-expr-5': 4 * 2 - 2 * -3, 'm2-expr-8': 2 * (3 * 1 - 2) - 3 * (1 - 2 * 2),
  'm2-pair-1': (10 + 4) / 2, 'm2-pair-2': 2 * (12 / 3), 'm2-pair-3': (13 - 7) / 2, 'm2-pair-4': (16 + 4) / 5, 'm2-pair-5': (150 * 8 - 1080) / (150 - 120), 'm2-pair-6': (28 - 20) / 2, 'm2-pair-7': (2 - 12 / 12) / (1 / 4 - 1 / 12),
  'm2-pair-8': Array.from({ length: 90 }, (_, i) => i + 10).filter((x) => { const a = Math.floor(x / 10), b = x % 10; return a + b === 9 && b * 10 + a - x === 27; })[0]!,
  'm2-angle-1': 70, 'm2-angle-2': 180 - 50 - 60, 'm2-angle-3': 45 + 65, 'm2-angle-4': 180 * (6 - 2), 'm2-angle-5': (180 * (8 - 2)) / 8, 'm2-angle-6': 360, 'm2-angle-7': 1080 / 180 + 2, 'm2-angle-8': 360 / 30,
  'm2-twin-3': (180 - 40) / 2, 'm2-twin-5': 180 - 110, 'm2-chance-4': (4 * 3) / 2, 'm2-chance-5': 4 * 3, 'm2-chance-7': [2, 4, 5, 7, 8, 10, 13].filter((x) => x < 7)[1]!, 'm2-chance-8': 10 - 4,
  's2-mass-2': 2 + 2 / 4, 's2-mass-3': (1.5 * 2) / 3, 's2-mass-4': 2 + 50 - 0.8, 's2-mass-8': (5 * 4) / 5, 's2-sky-1': (12 / 20) * 100, 's2-sky-8': 600 / 0.2, 'g2-shape-4': 1 + 1 + 2 + 43, 'g2-shape-8': (4 * 25000) / 100,
  'm3-root-7': Math.floor(Math.sqrt(10)), 'm3-factor-7': 101 * 99, 'm3-quad-6': (1 + Math.sqrt(1 + 48)) / 2, 'm3-quad-7': (-1 + Math.sqrt(1 + 4 * 56)) / 2, 'm3-quad-8': (3 + Math.sqrt(9 + 160)) / 2,
  'm3-curve-1': 2 * 3 ** 2, 'm3-curve-2': 12 / 2 ** 2, 'm3-curve-3': -((-4) ** 2), 'm3-curve-5': (3 ** 2 - 1 ** 2) / (3 - 1), 'm3-curve-7': 5 * 3 ** 2, 'm3-curve-8': 6 * (60 / 30) ** 2,
  'm3-shadow-1': (6 / 2) * 3, 'm3-shadow-2': 3 ** 2, 'm3-shadow-3': 2 ** 3, 'm3-shadow-4': 4 / 0.8, 'm3-shadow-5': 10 / 2, 'm3-shadow-6': 100 / 2, 'm3-shadow-7': 180 / 2, 'm3-shadow-8': (3 * 500) / 100,
  'm3-tri-1': Math.hypot(3, 4), 'm3-tri-2': Math.sqrt(13 ** 2 - 5 ** 2), 'm3-tri-5': Math.hypot(4 - 1, 6 - 2), 'm3-tri-8': 50 / (5 / 40),
  's3-move-1': 3 + 4, 's3-move-2': Math.hypot(3, 4), 's3-move-5': 4 / 0.1, 's3-energy-1': 20 * 3, 's3-energy-2': 60 / 4, 's3-acid-8': (15 / 10) * 30, 's3-star-2': 360 / 24,
  'g3-postwar-3': 1946 + 1, 'g3-gov-2': 4, 'j3-poem-1': 5 + 7 + 5 + 7 + 7,
  'h1-form-4': 5 ** 2 - 2 * 3, 'h1-form-8': 5 - 4, 'h1-logic-2': new Set([1, 2, 3, 4, 3, 4, 5]).size, 'h1-logic-3': 40 - (25 + 20 - 10),
  'h1-ineq-5': 3 + 5, 'h1-ineq-6': ints(-10, 10).filter((x) => Math.abs(x) < 4).length, 'h1-ineq-7': Math.max(...ints(0, 20).filter((x) => 120 * x + 100 <= 1000)), 'h1-ineq-8': ints(1, 30).find((x) => 600 + 80 * x < 200 * x)!,
  'h1-parab-3': Math.min(...ints(-9, 9).map((x) => x * x - 6 * x + 10)), 'h1-parab-4': Math.max(...ints(-9, 9).map((x) => -x * x + 4 * x + 1)), 'h1-parab-5': Math.max(...[0, 1, 2, 3].map((x) => x * x - 2 * x)), 'h1-parab-6': (-4) ** 2 - 4 * 4 === 0 ? 1 : -1, 'h1-parab-8': Math.max(...ints(1, 9).map((x) => x * (10 - x))),
  'h1-trig-2': Math.sin(Math.PI / 6), 'h1-trig-3': Math.tan(Math.PI / 4), 'h1-trig-5': Math.sqrt(1 - 0.6 ** 2), 'h1-trig-6': 100 * Math.sin(Math.PI / 6), 'h1-trig-7': 0.5 * 6 * 8 * Math.sin(Math.PI / 6), 'h1-trig-8': Math.sqrt(25 + 64 - 80 * Math.cos(Math.PI / 3)),
  'h1-count-1': 5 * 4 * 3 * 2, 'h1-count-2': 5 * 4 * 3, 'h1-count-3': (5 * 4 * 3) / 6, 'h1-count-4': (4 * 3 * 2) / 4, 'h1-count-8': ints(100, 555).filter((x) => { const d = [...String(x)]; return x % 2 === 0 && new Set(d).size === 3 && d.every((k) => k >= '1' && k <= '5'); }).length,
  'h2-speed-1': (10 - 2) / 4, 'h2-speed-2': 3 * 5, 'h2-speed-3': 0.5 * 2 * 6 ** 2, 'h2-speed-4': 4 * 3 + 0.5 * 2 * 3 ** 2, 'h2-speed-6': 9.8 * 2, 'h2-speed-7': 5 + 1,
  'h2-force-1': 2 * 3, 'h2-force-2': 20 / 4, 'h2-force-3': 5 * 9.8, 'h2-force-4': (10 - 4) / 2, 'h2-force-8': 60,
  'h2-mole-1': 1 * 2 + 16, 'h2-mole-2': 12 + 16 * 2, 'h2-mole-3': 36 / 18, 'h2-mole-4': 0.5 * 32, 'h2-mole-5': 22.4 * 2, 'h2-mole-6': 3 / 6, 'h2-mole-7': 4 / 2, 'h2-mole-8': (6 / 12) * 44,
  'h2-dna-2': (100 - 30 * 2) / 2, 'h2-dna-5': 90 / 3, 'h2-earth-2': (8 * 1e6) / 1e5, 'h2-earth-6': (360 / 7.2) * 900, 'h2-earth-7': 1.5e8 / 3e5,
  'h3-law-3': 8, 'h3-law-4': 20 + (30 - 20) + (50 - 30), 'h3-law-8': 8 * 5,
  // 追加の4つ（9〜12）
  'm1-sign-9': -8 + 3, 'm1-sign-10': (-2) ** 3, 'm1-sign-11': -18 / -3 + 2, 'm1-letter-10': (-3) ** 2 + 1, 'm1-equation-9': -4 + 9, 'm1-equation-10': (-13 - 3) / 4, 'm1-equation-11': (4 + 1) * 2, 'm1-equation-12': (3 + 6) / (5 - 4),
  'm1-gear-9': 2 * -9, 'm1-gear-12': -12 / 4, 'm1-blueprint-10': 4 * 4 * 6, 'm1-blueprint-12': 90, 'm1-data-9': (6 + 8 + 10 + 8) / 4, 'm1-data-10': (5 + 9) / 2, 'm1-data-12': 300 / 500,
  's1-light-9': 90 - 30, 's1-force-12': (10 / 5) * 2, 's1-matter-9': 0.8 * 50, 's1-solution-9': (15 / 300) * 100, 's1-solution-10': 200 * 0.05, 'g1-globe-11': (135 - 30) / 15, 'j1-frame-10': '私の/兄は/駅で/働く'.split('/').length,
  'm2-pair-9': 8 / 4, 'm2-pair-10': (5 + 7) / 4, 'm2-pair-11': (11 + 1) / 4, 'm2-pair-12': (3800 - 3000) / (500 - 300), 'linear-10': 6 / 3, 'linear-11': 4 / 2,
  'm2-angle-9': 48, 'm2-angle-10': 35 + 75, 'm2-angle-11': 360 - 80 - 95 - 110, 'm2-angle-12': 180 * 3, 'm2-twin-9': 180 / 3, 'ohm-9': 6 * 2, 'ohm-10': 40 * 50, 'ohm-11': 5 * 2, 'ohm-12': 1.2 - 0.5,
  's2-atom-10': 2, 's2-mass-9': 7 + 4, 's2-mass-10': 4 / 4, 's2-mass-12': 80, 's2-sky-12': 1000 * 100, 'j2-classic-12': 8,
  'm3-root-9': Math.sqrt(36) + Math.sqrt(4), 'm3-root-11': 5, 'm3-factor-12': 52 ** 2 - 48 ** 2, 'm3-quad-11': (6 - 4) / 2, 'm3-quad-12': ints(1, 50).find((x) => x * x === 5 * x + 14)!,
  'm3-curve-9': 16 / 2, 'm3-curve-11': -18 / 9, 'm3-curve-12': ints(1, 50).find((x) => x * x === x + 6)!, 'm3-shadow-9': (6 * 6) / 4, 'm3-shadow-10': 35 * 2, 'm3-shadow-11': 48, 'm3-shadow-12': 4 ** 2,
  'm3-tri-9': Math.hypot(8, 15), 'm3-tri-10': 3 * 2, 'm3-tri-11': Math.hypot(2, 3, 6), 's3-move-9': 24 / 3, 's3-energy-9': 5 * 2, 's3-energy-10': (30 / 100) * 100, 's3-gene-12': 46 / 2, 'j3-poem-9': 5 + 7 + 5,
  'h1-form-10': 7 ** 2 - 2 * 10, 'h1-logic-10': ints(1, 20).filter((x) => x % 3 !== 0).length, 'h1-ineq-11': Math.abs(-7) + Math.abs(2), 'h1-ineq-12': Math.max(...ints(-9, 20).filter((x) => 2 * x + 3 < 12)),
  'h1-parab-10': Math.min(...ints(-9, 9).map((x) => x * x + 4 * x + 7)), 'h1-parab-11': 1 - 4 < 0 ? 0 : 1, 'h1-trig-9': 10 * Math.cos(Math.PI / 3), 'h1-trig-11': 20 * Math.tan(Math.PI / 4), 'h1-trig-12': 0.5 * 10 * 4 * Math.sin(Math.PI / 6),
  'h1-count-9': 6 * 5, 'h1-count-10': (6 * 5) / 2, 'h1-count-11': 4 * 3, 'h2-speed-9': 10 + 2 * 4, 'h2-speed-10': 0.5 * 9.8, 'h2-speed-12': 20 - 8, 'h2-force-9': 1000 * 2, 'h2-force-11': 3 * 9.8,
  'h2-mole-9': 12 + 4, 'h2-mole-10': 11.2 / 22.4, 'h2-mole-11': 88 / 44, 'h2-dna-10': 4 ** 3, 'h2-earth-12': 45000 / 900, 'h3-law-12': ((105 - 100) / 100) * 100,
  'linear-2': -2 * 3 + 5, 'linear-4': (9 - 3) / (4 - 1), 'linear-5': 3 - 2, 'linear-6': (40 - 10) / 3, 'linear-7': (7 - 1) / (1 + 2), 'linear-8': (1000 - 400) / (35 - 20),
  'ohm-2': 6 / 20, 'ohm-3': 15 * 0.4, 'ohm-5': 6 / 30, 'ohm-6': 6 / 10 + 6 / 30, 'ohm-7': 500 / 100, 'ohm-8': 1 / (1 / 20 + 1 / 30), 'market-6': 40 - 20, 'argument-5': '私は/昨日/図書館で/本を/借りた'.split('/').length,
};

describe('ロックの中身', () => {
  it('Phase 1〜4 は、5か所それぞれに6セット。1セットは必ず12個', () => {
    for (const p of PLACES) for (const ph of [1, 2, 3, 4] as const) expect(setsOf(p.id, ph), `${p.id} ${ph}`).toHaveLength(6);
    expect(setsOf('math', 2).map((s) => s.id)).toEqual(['m2-expr', 'm2-pair', 'linear', 'm2-angle', 'm2-twin', 'm2-chance']);
    expect(setsOf('social', 3).map((s) => s.id)).toEqual(['g3-wars', 'g3-postwar', 'g3-rights', 'g3-gov', 'market', 'g3-world']);
    for (const s of SETS) {
      expect(s.problems, s.id).toHaveLength(POOL);
      expect(s.rules, s.id).toHaveLength(3);
    }
    expect(READY).toEqual({ 1: true, 2: true, 3: true, 4: true, 5: false });
  });
  it('IDが重ならず、理由が書いてある', () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    expect(new Set(SETS.map((s) => s.code)).size).toBe(SETS.length);
    // 同じセットの中で、同じ問いが出ない
    for (const x of SETS) expect(new Set(x.problems.map((p) => p.q)).size, x.id).toBe(POOL);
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
    const files = [...readdirSync('src/ui').map((f) => `src/ui/${f}`), 'src/content/places.ts', 'src/content/items.ts', 'src/content/goods.ts', 'src/content/tips.ts', 'src/world/town.tsx', 'src/engine/labs.ts', 'src/engine/run.ts', 'src/world/world.tsx', 'src/world/devices.tsx'].filter((f) => /\.tsx?$/.test(f) && !f.endsWith('About.tsx'));
    for (const f of files) {
      const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const w of BAN) expect(text.includes(w), `${f}: ${w}`).toBe(false);
    }
  });
});

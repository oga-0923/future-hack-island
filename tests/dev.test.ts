import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decode } from '../src/engine/code';
import { fits, LIMIT, walk } from '../src/engine/town';
import { BASES, makeSave, meters, type Base } from '../src/dev/full';
import { SCREENS } from '../src/dev/screens';
import { readSave } from '../src/save';

describe('開発者画面', () => {
  const s = makeSave('full');
  it('完成の記録は、どの値も上限', () => {
    for (const [name, v, max] of meters(s)) expect(v, name).toBe(max);
  });
  it('ふつうの記録として、そのまま読める', () => {
    for (const b of Object.keys(BASES) as Base[]) { const v = makeSave(b); expect(readSave(JSON.stringify(v)), b).toEqual(v); }
  });
  it('町と家の品物は、重ならず、決まりの中におさまる', () => {
    for (const w of ['town', 'home'] as const) {
      expect(s.town[w].length).toBeLessThanOrEqual(LIMIT[w]);
      for (const p of s.town[w]) expect(fits(s.town, w, p, p.u), `${w} ${p.id} ${p.x},${p.z}`).toBe(true);
    }
    expect(walk(s.town, 'town', 0, 10)).toEqual([0, 10]);
  });
  it('見本のフレンドの町は、すべて読める', () => {
    for (const f of s.friends) expect(decode(f.code), f.memo).not.toBeNull();
  });
  it('どの種類の画面も、一覧にある', () => {
    const type = readFileSync('src/store.ts', 'utf8').split('export type Panel =')[1]!.split('\n\n')[0]!;
    const kinds = [...type.matchAll(/kind: '(\w+)'/g)].map((m) => m[1]!), have = new Set<string | undefined>(SCREENS.map((x) => x.kind));
    expect(kinds.filter((k) => !have.has(k))).toEqual([]);
    expect(new Set(SCREENS.map((x) => x.id)).size).toBe(SCREENS.length);
  });
});

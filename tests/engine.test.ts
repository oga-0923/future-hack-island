import { describe, expect, it } from 'vitest';
import { draw, ITEMS } from '../src/content/items';
import { setsOf } from '../src/content/sets';
import { shuffle } from '../src/engine/judge';
import { ARGUMENT, argumentOk, ENGLISH, linearOk, marketOk, OHM, ohmOk, OHMS, VOLTS } from '../src/engine/labs';
import { DAY, dueList, update } from '../src/engine/review';
import { advance, cheer, freshPlace, goalName, next, type Next, phaseName, pick, type PlaceState, POOL, SIZE, toPhaseUp } from '../src/engine/run';
import { readSave } from '../src/save';

const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const ids = setsOf('math', 1).flatMap((s) => s.problems.map((p) => p.id));
/** 実際に挑む数（セットは12個から8つを選ぶ） */
const size = (n: Exclude<Next, { kind: 'fog' }>) => (n.kind === 'set' ? pick(n.ids, {}, Math.random) : n.ids).length;
/** 初見で miss 個を開けられなかった記録 */
const record = (miss: number) => Object.fromEntries(ids.map((id, i) => [id, i >= miss]));
/** PHASE UP か、行き止まりまで CLEAR し続ける */
function play(first: Record<string, boolean>) {
  let s = freshPlace();
  const log: string[] = [];
  for (let i = 0; i < 40; i++) {
    const n = next('math', s, first);
    if (n.kind === 'fog') break;
    const r = advance('math', s, n, first);
    log.push(`${n.kind}${size(n)}${r.up ? '↑' : ''}`);
    s = r.state;
    if (r.up) break;
  }
  return { log, s };
}

describe('進み方', () => {
  it('CLEAR すると、次に話したとき別のセットになる', () => {
    const s = freshPlace(), a = next('math', s, {});
    const b = next('math', advance('math', s, a, record(3)).state, record(3));
    expect(a.kind === 'set' && b.kind === 'set' && a.set.id !== b.set.id).toBe(true);
  });
  it('初見で12個のがしたら、再戦は8個と4個に分かれ、そのあと PHASE UP', () => {
    const { log, s } = play(record(12));
    expect(log).toEqual(['set8', 'set8', 'set8', 'set8', 'set8', 'set8', 'rematch8', 'rematch4↑']);
    expect(s).toMatchObject({ phase: 2, rematch: 0 });
  });
  it('8個に足りなくても、そのまま再戦する', () => expect(play(record(3)).log.slice(-1)).toEqual(['rematch3↑']));
  it('一度ものがさなければ、再戦なしで PHASE UP', () => expect(play(record(0)).log).toEqual(['set8', 'set8', 'set8', 'set8', 'set8', 'set8↑']));
  it('PHASE 4 も再戦をへて ALL CLEAR になり、そこで止まる', () => {
    const miss = setsOf('science', 4).flatMap((x) => x.problems.map((p) => p.id)).slice(0, 9), first = Object.fromEntries(miss.map((id) => [id, false]));
    let s: PlaceState = { phase: 4, cleared: [], rematch: 0 };
    const log: number[] = [];
    while (s.phase === 4 && log.length < 20) { const n = next('science', s, first); if (n.kind === 'fog') break; log.push(size(n)); s = advance('science', s, n, first).state; }
    expect([log, s.phase]).toEqual([[8, 8, 8, 8, 8, 8, 8, 1], 5]);
    expect(next('science', s, first).kind).toBe('fog');
    expect(toPhaseUp('science', s, first)).toBeNull();
    expect([phaseName(4), phaseName(5), goalName(3), goalName(4)]).toEqual(['PHASE 4', 'ALL CLEAR', 'PHASE UP', 'ALL CLEAR']);
  });
  it('PHASE 3 も、同じように PHASE 4 へ上がる。先に市場を終えていた人は、残りの5つから', () => {
    let s: PlaceState = { phase: 3, cleared: ['market'], rematch: 0 }, i = 0;
    while (s.phase === 3 && i < 20) { const n = next('social', s, {}); if (n.kind === 'fog') break; s = advance('social', s, n, {}).state; i++; }
    expect([i, s.phase]).toEqual([5, 4]);
  });
  it('PHASE 2 も、のがした分だけ再戦して PHASE 3 へ上がる。PHASE 1 のミスは混ざらない', () => {
    const two = setsOf('english', 2), miss = two[0]!.problems.map((p) => p.id).concat(two[4]!.problems.slice(0, 1).map((p) => p.id));
    const first = Object.fromEntries([...miss, 'e1-be-1'].map((id) => [id, false]));
    let s: PlaceState = { phase: 2, cleared: [], rematch: 0 };
    const log: number[] = [];
    while (s.phase === 2) { const n = next('english', s, first); if (n.kind === 'fog') break; log.push(size(n)); if (n.kind === 'rematch') expect(n.ids).not.toContain('e1-be-1'); s = advance('english', s, n, first).state; }
    expect([log, s.phase]).toEqual([[8, 8, 8, 8, 8, 8, 8, 5], 3]);
  });
  it('残りの表示', () => {
    expect(toPhaseUp('math', freshPlace(), record(9))).toEqual({ done: 0, total: 6 });
    expect(toPhaseUp('math', { phase: 1, cleared: setsOf('math', 1).map((x) => x.id), rematch: 1 }, record(9))).toEqual({ done: 7, total: 8 });
  });
  it('連続するほど、呼び名が大きくなる', () => expect([cheer(1), cheer(8), cheer(50)]).toEqual(['HACK!', 'LEGENDARY!', 'LEGENDARY!']));
});

describe('12個から8つを選ぶ', () => {
  const pool = setsOf('math', 1)[0]!.problems.map((p) => p.id);
  const rnd = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  it('重ならずに8つ。人によって中身がちがう', () => {
    const picks = [11, 222, 3333, 44444, 555555].map((s) => pick(pool, {}, rnd(s)));
    for (const x of picks) { expect(x).toHaveLength(SIZE); expect(new Set(x).size).toBe(SIZE); }
    expect(new Set(picks.map((x) => [...x].sort().join())).size).toBeGreaterThan(1);
    expect(new Set(picks.flat()).size).toBe(POOL);
  });
  it('前に開けられなかったものは、次に必ず出る。まだ見ていないものが、その次', () => {
    for (let s = 1; s < 60; s++) {
      const a = pick(pool, {}, rnd(s * 97)), wrong = a.slice(0, s % 9);
      const mem = Object.fromEntries(a.map((id) => [id, update(undefined, !wrong.includes(id), 0)]));
      const b = pick(pool, mem, rnd(s * 131));
      for (const id of wrong) expect(b).toContain(id);
      expect(b.filter((id) => !a.includes(id))).toHaveLength(Math.min(POOL - SIZE, SIZE - wrong.length));
    }
  });
});

describe('カプセル', () => {
  it('同じものは出ず、20回で全部そろう', () => {
    const own: string[] = [];
    let seed = 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = draw(own, rnd); i; i = draw(own, rnd)) own.push(i.id);
    expect(new Set(own).size).toBe(ITEMS.length);
    expect(own).toHaveLength(ITEMS.length);
  });
});

describe('装置は、かならず動き、答えが1つに決まる', () => {
  it('5つとも', () => {
    for (const i of [0, 1, 2]) {
      expect(range(-3, 3, 0.5).flatMap((a) => range(-4, 8, 1).filter((b) => linearOk(i, a, b)))).toHaveLength(1);
      expect(range(100, 600, 50).filter((p) => marketOk(i, p))).toHaveLength(1);
      const o = OHM[i]!;
      expect((o.fixV ? [o.fixV] : VOLTS).flatMap((v) => (o.fixR ? [o.fixR] : OHMS).filter((r) => ohmOk(i, v, r)))).toHaveLength(1);
      const r = ARGUMENT[i]!;
      expect(r.evidence.flatMap((e) => r.reason.filter((x) => argumentOk(i, e.text, x.text)))).toHaveLength(1);
      const e = ENGLISH[i]!;
      const combos = e.slots.length === 1 ? e.slots[0]!.map((_, k) => [k]) : e.slots[0]!.flatMap((_, k) => e.slots[1]!.map((__, j) => [k, j]));
      expect(combos.filter((c) => e.go(c) === e.target)).toHaveLength(1);
    }
  });
});

describe('残響', () => {
  it('開け直せるたびに間隔がのび、開かなければ翌日に戻る。続けて開けても進まない', () => {
    const a = update(undefined, true, 0);
    expect(a.due).toBe(DAY);
    expect(update(a, true, a.due).due).toBe(4 * DAY);
    expect(update(a, true, 1000)).toMatchObject({ step: 0, due: a.due });
    expect(update(a, false, a.due)).toMatchObject({ step: 0, due: 2 * DAY });
    expect(dueList({ a }, DAY)).toEqual(['a']);
    expect(dueList({ a }, DAY - 1)).toEqual([]);
  });
});

it('並べかえは中身を変えない', () => expect(shuffle([1, 2, 3, 4], 7).sort()).toEqual([1, 2, 3, 4]));
it('こわれたセーブでも始められ、前の版の姿と装置は引きつぐ', () => {
  expect(readSave('{').started).toBe(false);
  expect(readSave('{"v":1,"started":true,"nickname":"A","labs":{"ohm":true}}')).toMatchObject({ v: 2, started: true, nickname: 'A', booted: { science: true }, places: { science: { phase: 1 } } });
});

// 進み方のルール
//  1セットには12個あり、そこから8つがランダムに出る。前に開けられなかったものは、次に必ず出る
//  8つ全部を1回の挑戦で開けると CLEAR → 次に話すと別のセット
//  その Phase の全セットを CLEAR → 初めて見たときに開けられなかったものだけを、8つずつ再戦
//  再戦も全部開けると PHASE UP
import { problem, READY, setsOf } from '../content/sets';
import type { LockSet, Phase, SubjectId } from '../content/types';
import type { Memory } from './review';

export const SIZE = 8;
/** 1セットに用意してある数 */
export const POOL = 12;
/** すべて開け終えた状態 */
export const LAST: Phase = 5;
export const phaseName = (p: Phase): string => (p === LAST ? 'ALL CLEAR' : `PHASE ${p}`);
/** つぎに待っている変化の名前 */
export const goalName = (p: Phase): string => (p === LAST - 1 ? 'ALL CLEAR' : 'PHASE UP');
export interface PlaceState {
  phase: Phase;
  /** CLEAR したセットのID */
  cleared: string[];
  /** いまの Phase で終えた再戦の数 */
  rematch: number;
}
export const freshPlace = (): PlaceState => ({ phase: 1, cleared: [], rematch: 0 });

export type Next =
  /** ids は12個すべて。挑むときに pick で8つにしぼる */
  | { kind: 'set'; set: LockSet; ids: string[]; index: number; total: number }
  | { kind: 'rematch'; ids: string[]; index: number; total: number }
  /** 用意されている分は、すべて CLEAR した */
  | { kind: 'fog' };

/** 初めて見たときに開けられなかったもの（出てくる順） */
export const missed = (place: SubjectId, phase: Phase, first: Record<string, boolean>): string[] =>
  setsOf(place, phase).flatMap((s) => s.problems.map((p) => p.id)).filter((id) => first[id] === false);

export const chunks = (ids: string[]): string[][] => Array.from({ length: Math.ceil(ids.length / SIZE) }, (_, i) => ids.slice(i * SIZE, (i + 1) * SIZE));

const mix = <T,>(xs: T[], rnd: () => number): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
};
/** 12個から8つを選ぶ。前に開けられなかったもの → まだ見ていないもの → 残り、の順に入れる */
export function pick(ids: string[], mem: Record<string, Memory>, rnd: () => number): string[] {
  const wrong = ids.filter((id) => mem[id]?.ok === false), fresh = ids.filter((id) => !mem[id]), rest = ids.filter((id) => mem[id]?.ok);
  return [...mix(wrong, rnd), ...mix(fresh, rnd), ...mix(rest, rnd)].slice(0, SIZE);
}

export function next(place: SubjectId, s: PlaceState, first: Record<string, boolean>): Next {
  const sets = setsOf(place, s.phase);
  const i = sets.findIndex((x) => !s.cleared.includes(x.id));
  if (i >= 0) return { kind: 'set', set: sets[i]!, ids: sets[i]!.problems.map((p) => p.id), index: i, total: sets.length };
  const cs = READY[s.phase] ? chunks(missed(place, s.phase, first)) : [];
  if (s.rematch < cs.length) return { kind: 'rematch', ids: cs[s.rematch]!, index: s.rematch, total: cs.length };
  return { kind: 'fog' };
}

/** CLEAR したあとの状態。up が true なら PHASE UP */
export function advance(place: SubjectId, s: PlaceState, n: Next, first: Record<string, boolean>): { state: PlaceState; up: boolean } {
  if (n.kind === 'fog') return { state: s, up: false };
  const after: PlaceState = n.kind === 'set' ? { ...s, cleared: [...s.cleared, n.set.id] } : { ...s, rematch: s.rematch + 1 };
  if (READY[s.phase] && s.phase < LAST && next(place, after, first).kind === 'fog') return { state: { ...after, phase: (s.phase + 1) as Phase, rematch: 0 }, up: true };
  return { state: after, up: false };
}

/** PHASE UP までの残り（再戦もふくむ）。先がまだ用意されていなければ null */
export function toPhaseUp(place: SubjectId, s: PlaceState, first: Record<string, boolean>): { done: number; total: number } | null {
  if (!READY[s.phase] || s.phase === LAST) return null;
  const sets = setsOf(place, s.phase), done = sets.filter((x) => s.cleared.includes(x.id)).length;
  // 再戦の数は、セットを全部終えてから足す（途中で残りが増えて見えないように）
  const re = done === sets.length ? chunks(missed(place, s.phase, first)).length : 0;
  return { done: done + s.rematch, total: sets.length + re };
}

/** つづけて開けたときの呼び名。連続するほど大きくなる */
export const CHEERS = ['HACK!', 'NICE!', 'GREAT!', 'AWESOME!', 'AMAZING!', 'FANTASTIC!', 'UNSTOPPABLE!', 'LEGENDARY!'];
export const cheer = (combo: number): string => CHEERS[Math.min(combo, CHEERS.length) - 1] ?? CHEERS[0]!;

export const exists = (id: string): boolean => problem(id) !== undefined;

import { LATER } from './later';
import { MORE1 } from './more1';
import { MORE2 } from './more2';
import { MORE3 } from './more3';
import { MORE4 } from './more4';
import { PHASE1 } from './phase1';
import { PHASE2 } from './phase2';
import { PHASE3 } from './phase3';
import { PHASE4 } from './phase4';
import type { LockSet, Phase, Problem, SubjectId } from './types';

/** 監修前の下書き */
export const DRAFT = true;
/** Phase 2 で出てくる順。先に作った3つを、つながりのよい所へ入れる */
const ORDER2 = [
  'm2-expr', 'm2-pair', 'linear', 'm2-angle', 'm2-twin', 'm2-chance', 'ohm', 's2-magnet', 's2-atom', 's2-mass', 's2-body', 's2-sky',
  'g2-shape', 'g2-work', 'g2-region', 'g2-unify', 'g2-edo', 'g2-meiji', 'j2-verb', 'j2-aux', 'j2-honor', 'j2-logic', 'j2-classic', 'j2-word',
  'e2-will', 'e2-must', 'e2-to', 'e2-link', 'comparison', 'e2-passive',
];
const pool2 = [...PHASE2, ...LATER.filter((s) => s.phase === 2)].sort((a, b) => ORDER2.indexOf(a.id) - ORDER2.indexOf(b.id));
/** Phase 3 の市場（経済）は、憲法と政治のあと、国際社会の前に入れる */
const pool3 = PHASE3.flatMap((s) => (s.id === 'g3-world' ? [...LATER.filter((x) => x.phase === 3), s] : [s]));
const MORE = { ...MORE1, ...MORE2, ...MORE3, ...MORE4 };
/** はじめの8つに、追加の4つを足して12個にする（IDは続き番号） */
const grow = (s: LockSet): LockSet => ({ ...s, problems: [...s.problems, ...(MORE[s.id] ?? []).map((p, i) => ({ ...p, id: `${s.id}-${s.problems.length + i + 1}` }) as Problem)] });
export const SETS: LockSet[] = [...PHASE1, ...LATER.filter((s) => s.phase === 1), ...pool2, ...pool3, ...PHASE4].map(grow);
/** すべてのセットがそろっている Phase。そろうまで、その先の PHASE UP は起きない */
export const READY: Record<Phase, boolean> = { 1: true, 2: true, 3: true, 4: true, 5: false };

export const setsOf = (place: SubjectId, phase: Phase): LockSet[] => SETS.filter((s) => s.place === place && s.phase === phase);
const all = new Map(SETS.flatMap((s) => s.problems.map((p) => [p.id, p] as const)));
export const problem = (id: string): Problem | undefined => all.get(id);
export const setOf = (problemId: string): LockSet | undefined => SETS.find((s) => s.problems.some((p) => p.id === problemId));

import { LATER } from './later';
import { PHASE1 } from './phase1';
import { PHASE2 } from './phase2';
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
export const SETS: LockSet[] = [...PHASE1, ...LATER.filter((s) => s.phase === 1), ...pool2, ...LATER.filter((s) => s.phase === 3)];
/** すべてのセットがそろっている Phase。そろうまで、その先の PHASE UP は起きない */
export const READY: Record<Phase, boolean> = { 1: true, 2: true, 3: false };

export const setsOf = (place: SubjectId, phase: Phase): LockSet[] => SETS.filter((s) => s.place === place && s.phase === phase);
const all = new Map(SETS.flatMap((s) => s.problems.map((p) => [p.id, p] as const)));
export const problem = (id: string): Problem | undefined => all.get(id);
export const setOf = (problemId: string): LockSet | undefined => SETS.find((s) => s.problems.some((p) => p.id === problemId));

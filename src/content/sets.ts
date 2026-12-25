import { LATER } from './later';
import { PHASE1 } from './phase1';
import type { LockSet, Phase, Problem, SubjectId } from './types';

/** 監修前の下書き */
export const DRAFT = true;
export const SETS: LockSet[] = [...PHASE1, ...LATER];
/** すべてのセットがそろっている Phase。そろうまで、その先の PHASE UP は起きない */
export const READY: Record<Phase, boolean> = { 1: true, 2: false, 3: false };

export const setsOf = (place: SubjectId, phase: Phase): LockSet[] => SETS.filter((s) => s.place === place && s.phase === phase);
const all = new Map(SETS.flatMap((s) => s.problems.map((p) => [p.id, p] as const)));
export const problem = (id: string): Problem | undefined => all.get(id);
export const setOf = (problemId: string): LockSet | undefined => SETS.find((s) => s.problems.some((p) => p.id === problemId));

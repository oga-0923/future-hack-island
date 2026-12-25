// ロックを短く書くための部品
import type { LockSet, Phase, Problem, SubjectId } from './types';

export type P = Problem extends infer T ? (T extends Problem ? Omit<T, 'id'> : never) : never;
/** 4択: 文、合っているもの、ほか3つ、理由 */
export const c = (q: string, right: string, a: string, b: string, d: string, why: string, table?: string[][]): P => ({ type: 'choice', q, options: [right, a, b, d].map((text) => ({ text })), why, ...(table && { table }) });
export const n = (q: string, answer: number, unit: string, why: string): P => ({ type: 'number', q, answer, why, ...(unit && { unit }) });
export const o = (q: string, parts: string[], why: string): P => ({ type: 'order', q, parts, joiner: ' ', why });
export const setFor = (phase: Phase) => (place: SubjectId, key: string, code: string, topic: string, rules: string[], ps: P[]): LockSet => ({ id: key, place, phase, code, topic, rules, problems: ps.map((p, i) => ({ ...p, id: `${key}-${i + 1}` }) as Problem) });

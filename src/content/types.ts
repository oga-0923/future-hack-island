/** 場所のID。教科は画面に出さない（保護者・先生向けのページだけに書く） */
export type SubjectId = 'math' | 'science' | 'social' | 'japanese' | 'english';
/** 5 は、すべて開け終えた「ALL CLEAR」。中身はない */
export type Phase = 1 | 2 | 3 | 4 | 5;

interface ProblemBase {
  id: string;
  q: string;
  table?: string[][];
  /** 答えのあとに見せる、短い理由 */
  why: string;
}
export interface ChoiceProblem extends ProblemBase {
  type: 'choice';
  /** 最初が合っているもの。画面では並べかえる */
  options: { text: string; note?: string }[];
}
export interface NumberProblem extends ProblemBase {
  type: 'number';
  answer: number;
  unit?: string;
  slips?: { value: number; note: string }[];
}
export interface OrderProblem extends ProblemBase {
  type: 'order';
  parts: string[];
  joiner: string;
}
export type Problem = ChoiceProblem | NumberProblem | OrderProblem;

/** 8つのロックで1セット */
export interface LockSet {
  id: string;
  place: SubjectId;
  phase: Phase;
  /** 画面に出す名前 */
  code: string;
  /** 実際の学習範囲（保護者・先生向けのページだけに出す） */
  topic: string;
  /** 「スキャン」で見られる、この場所のルール */
  rules: string[];
  problems: Problem[];
}

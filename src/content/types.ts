export type SubjectId = 'math' | 'science' | 'social' | 'japanese' | 'english';
export type Grade = 1 | 2 | 3;
/** 基本・標準・応用・高校への橋（高1の範囲だが中学の知識で解ける） */
export type Level = 'basic' | 'standard' | 'advanced' | 'bridge';

interface ProblemBase {
  id: string;
  level: Level;
  q: string;
  /** 問題といっしょに見せる資料（表） */
  table?: string[][];
  hint: string;
  why: string;
}
export interface ChoiceProblem extends ProblemBase {
  type: 'choice';
  /** 最初が正解。画面では並べかえる。note は、選んだ人への説明 */
  options: [{ text: string }, ...{ text: string; note: string }[]];
}
export interface NumberProblem extends ProblemBase {
  type: 'number';
  answer: number;
  unit?: string;
  /** 起きやすいまちがいと、その説明 */
  slips?: { value: number; note: string }[];
}
export interface OrderProblem extends ProblemBase {
  type: 'order';
  /** 正しい順 */
  parts: string[];
  joiner: string;
}
export type Problem = ChoiceProblem | NumberProblem | OrderProblem;

export interface Unit {
  id: string;
  subject: SubjectId;
  grade: Grade;
  title: string;
  /** 困りごと（住人の依頼） */
  request: string[];
  /** 体験のあとのまとめ */
  summary: { term: string; text: string }[];
  /** 使われている仕事や場面 */
  use: string;
  /** 直ったときの島の変化 */
  restored: string;
  problems: Problem[];
}

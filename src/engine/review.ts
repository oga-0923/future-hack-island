// 間をあけた復習。思い出せるたびに間隔をのばし、まちがえたら翌日に戻す。
export type Confidence = 'sure' | 'maybe' | 'guess';
export interface Memory {
  /** INTERVALS の何番目か */
  step: number;
  due: number;
  tries: number;
  /** 最後に答えたときの結果 */
  ok: boolean;
  /** 自信があったのに違った（思い込みに気づくチャンス） */
  surprise: boolean;
}
export const DAY = 86_400_000;
export const INTERVALS = [1, 3, 7, 16, 35];

export function update(m: Memory | undefined, ok: boolean, c: Confidence, now: number): Memory {
  const tries = (m?.tries ?? 0) + 1;
  if (!ok) return { step: 0, due: now + DAY, tries, ok, surprise: c === 'sure' };
  // 期限より早く解き直しても、間隔はのばさない。勘で当たったときも進めない
  const early = m !== undefined && m.ok && now < m.due;
  const step = !m || !m.ok || c === 'guess' ? 0 : early ? m.step : Math.min(m.step + 1, INTERVALS.length - 1);
  return { step, due: early ? m.due : now + INTERVALS[step]! * DAY, tries, ok, surprise: false };
}

/** いま復習できる問題。思い込みのあったもの → 期限が古いもの の順 */
export function dueList(mem: Record<string, Memory>, now: number, max = 8): string[] {
  return Object.entries(mem)
    .filter(([, m]) => m.due <= now)
    .sort(([, a], [, b]) => Number(b.surprise) - Number(a.surprise) || a.due - b.due)
    .slice(0, max)
    .map(([id]) => id);
}

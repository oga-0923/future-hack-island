// 残響（エコー）: 開けたロックが、日をおいて島に戻ってくる。開け直せるたびに間隔がのび、開かなければ翌日に戻る。
export interface Memory {
  /** INTERVALS の何番目か */
  step: number;
  due: number;
  tries: number;
  /** 最後に答えたときの結果 */
  ok: boolean;
}
export const DAY = 86_400_000;
export const INTERVALS = [1, 3, 7, 16, 35];

export function update(m: Memory | undefined, ok: boolean, now: number): Memory {
  const tries = (m?.tries ?? 0) + 1;
  if (!ok) return { step: 0, due: now + DAY, tries, ok };
  // 期限より早く開け直しても、間隔はのばさない
  const early = m !== undefined && m.ok && now < m.due;
  const step = !m || !m.ok ? 0 : early ? m.step : Math.min(m.step + 1, INTERVALS.length - 1);
  return { step, due: early ? m.due : now + INTERVALS[step]! * DAY, tries, ok };
}

/** いま戻ってきているもの（古い順） */
export function dueList(mem: Record<string, Memory>, now: number, max = 8): string[] {
  return Object.entries(mem)
    .filter(([, m]) => m.due <= now)
    .sort(([, a], [, b]) => a.due - b.due)
    .slice(0, max)
    .map(([id]) => id);
}

import type { Problem } from '../content/types';

/** 全角の数字・記号・分数も受けつける。読めなければ null */
export function parseNumber(raw: string): number | null {
  const s = raw.normalize('NFKC').replace(/[−‐–―ー]/g, '-').replace(/[\s,]/g, '');
  const frac = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}

export type Answer = { type: 'choice'; index: number } | { type: 'number'; raw: string } | { type: 'order'; parts: string[] };

/** 答え合わせ。note は、その答えを選んだ人への説明 */
export function judge(p: Problem, a: Answer): { ok: boolean; note?: string } {
  if (p.type === 'choice' && a.type === 'choice') {
    const o = p.options[a.index];
    return a.index === 0 ? { ok: true } : { ok: false, note: o && 'note' in o ? o.note : undefined };
  }
  if (p.type === 'number' && a.type === 'number') {
    const v = parseNumber(a.raw);
    if (v === null) return { ok: false, note: '数字で入力しよう。' };
    if (Math.abs(v - p.answer) < 1e-6) return { ok: true };
    return { ok: false, note: p.slips?.find((s) => Math.abs(s.value - v) < 0.05)?.note };
  }
  if (p.type === 'order' && a.type === 'order') return { ok: a.parts.join('|') === p.parts.join('|') };
  return { ok: false };
}

export const correctText = (p: Problem): string =>
  p.type === 'choice' ? p.options[0]!.text : p.type === 'number' ? `${String(p.answer).replace('-', '−')}${p.unit ? ` ${p.unit}` : ''}` : p.parts.join(p.joiner);

/** 決まった種で並べかえる（同じ種なら同じ並び） */
export function shuffle<T>(xs: readonly T[], seed: number): T[] {
  const out = [...xs];
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

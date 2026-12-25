// 釣りのルール。3Dにも画面にも頼らない。数の根拠は docs/DESIGN.md「釣りの数値」。
// エサは CLEAR でだけ手に入り、ビットでもお金でも買えない。何かを賭けて引く形にしないための、いちばん大事な約束。
import { FISHABLE, goldOf } from '../content/goods';
import { priceOf } from './town';

export interface Fishing {
  bait: number;
  /** 釣り上げたまま、まだ直していないもの（品物の番号 → 数） */
  junk: Record<string, number>;
  casts: number;
}
export const freshFishing = (): Fishing => ({ bait: 0, junk: {}, casts: 0 });

/** 1000回あたりの出やすさ。合わせて1000 */
export const ODDS = { boots: 500, broken: 420, chest: 79, gold: 1 } as const;
export type CatchKind = keyof typeof ODDS;
export interface Catch { kind: CatchKind; id: string }
/** CLEAR 1回、残響1回、釣りスポットを買ったときにもらえるエサ */
export const BAIT = { clear: 5, echo: 2, start: 10 } as const;
/** 黄金の品は、どれでも同じ値段で引き取る */
export const GOLD_PRICE = 3000;
export const BOOTS = 'boots';
const BROKEN = FISHABLE.filter((id) => id !== BOOTS);

export function hook(rnd: () => number): Catch {
  let r = rnd() * 1000;
  const one = (list: string[]) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))]!;
  if ((r -= ODDS.gold) < 0) return { kind: 'gold', id: goldOf(one(FISHABLE)) };
  if ((r -= ODDS.chest) < 0) return { kind: 'chest', id: one(FISHABLE) };
  if ((r -= ODDS.broken) < 0) return { kind: 'broken', id: one(BROKEN) };
  return { kind: 'boots', id: BOOTS };
}
/** 直す値段は、新品の半額（はしたは切り上げ） */
export const mendPrice = (id: string): number => Math.ceil(priceOf(id) / 2);

export function readFishing(d: Partial<Fishing> | undefined): Fishing {
  const n = (v: unknown) => (Number.isFinite(v) && (v as number) > 0 ? Math.min(99999, Math.floor(v as number)) : 0);
  if (!d || typeof d !== 'object') return freshFishing();
  const junk = d.junk && typeof d.junk === 'object' ? Object.fromEntries(FISHABLE.map((id) => [id, n(d.junk![id])] as const).filter(([, v]) => v)) : {};
  return { bait: n(d.bait), junk, casts: n(d.casts) };
}

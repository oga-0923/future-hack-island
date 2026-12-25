import { create } from 'zustand';
import { draw, item, PRICE, type Item } from './content/items';
import type { Phase } from './content/types';
import { dueList, update } from './engine/review';
import { advance, exists, next, pick, type Next } from './engine/run';
import { emptySave, readSave, type PlaceId, type Save } from './save';

export type { Look, PlaceId, Save } from './save';

/** CLEAR の結果。演出はこれを見て動く */
export interface Win {
  bits: number;
  lucky: boolean;
  item: Item | null;
  up: { from: Phase; to: Phase } | null;
}
export type Panel =
  | { kind: 'title' } | { kind: 'avatar' } | { kind: 'map' } | { kind: 'items' } | { kind: 'settings' } | { kind: 'about' }
  | { kind: 'talk'; who: PlaceId | 'guide'; fresh?: boolean }
  | { kind: 'lab'; place: PlaceId }
  /** ロックに挑む。step が null なら、島に戻ってきた残響 */
  | { kind: 'run'; place: PlaceId; ids: string[]; step: Next | null; seed: number }
  | { kind: 'phaseup'; place: PlaceId; from: Phase; to: Phase };

/** 装置のいまの状態。3Dと操作パネルの両方が見る */
export interface LabState {
  round: number;
  a: number; b: number;
  volt: number; ohm: number;
  price: number;
  evidence: string | null; reason: string | null;
  picks: (number | null)[];
  flight: 'A' | 'B' | 'C' | null;
  result: 'none' | 'ok' | 'ng';
}
export const freshLab = (round = 0): LabState => ({
  round, a: 0, b: 1, volt: round === 0 ? 2 : round === 1 ? 8 : 12, ohm: round === 0 ? 20 : 10, price: 100, evidence: null, reason: null, picks: [null, null], flight: null, result: 'none',
});
/** 3Dの火花。n が変わるたびに1回はじける */
export interface Fx {
  n: number;
  at: [number, number, number];
  power: number;
  color: string;
}

const KEY = 'future-hack-island';
const load = (): Save => {
  try {
    return readSave(localStorage.getItem(KEY));
  } catch {
    return emptySave();
  }
};

interface State {
  save: Save;
  panel: Panel | null;
  lab: LabState;
  near: PlaceId | 'guide' | null;
  warp: PlaceId | 'guide' | null;
  fx: Fx;
  /** 場所に入ったときに出す名前 */
  banner: { n: number; id: PlaceId } | null;
  open(p: Panel | null): void;
  patch(f: (s: Save) => Partial<Save>): void;
  setLab(p: Partial<LabState>): void;
  startLab(p: PlaceId): void;
  /** 装置が動いた */
  boot(p: PlaceId): void;
  /** 次のロックへ。用意がなければ false */
  startRun(p: PlaceId): boolean;
  startEcho(): void;
  answer(id: string, ok: boolean): void;
  /** 全部開けた */
  win(p: PlaceId, step: Next | null, lucky: boolean): Win;
  buy(id: string): boolean;
  burst(at: [number, number, number], power: number, color: string): void;
  reset(): void;
}
export const useGame = create<State>((set, get) => ({
  save: load(),
  panel: { kind: 'title' },
  lab: freshLab(),
  near: null,
  warp: null,
  fx: { n: 0, at: [0, 0, 0], power: 0, color: '#fff' },
  banner: null,
  open: (panel) => set({ panel }),
  patch: (f) => {
    const save = { ...get().save, ...f(get().save) };
    set({ save });
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      // 保存できない設定のブラウザでも、遊ぶことはできる
    }
  },
  setLab: (p) => set({ lab: { ...get().lab, ...p } }),
  boot: (p) => {
    const fresh = !get().save.booted[p];
    get().patch((v) => ({ booted: { ...v.booted, [p]: true } }));
    set({ panel: fresh ? { kind: 'talk', who: p, fresh } : null });
  },
  startLab: (place) => set({ lab: freshLab(), panel: { kind: 'lab', place } }),
  startRun: (p) => {
    const s = get().save, step = next(p, s.places[p], s.first);
    if (step.kind === 'fog') return false;
    set({ panel: { kind: 'run', place: p, ids: step.kind === 'set' ? pick(step.ids, s.mem, Math.random) : step.ids, step, seed: Date.now() % 100000 } });
    return true;
  },
  startEcho: () => {
    const ids = dueList(get().save.mem, Date.now(), 3).filter(exists);
    if (ids.length) set({ panel: { kind: 'run', place: 'math', ids, step: null, seed: Date.now() % 100000 } });
  },
  answer: (id, ok) => {
    if (!exists(id)) return;
    get().patch((v) => ({ mem: { ...v.mem, [id]: update(v.mem[id], ok, Date.now()) }, first: id in v.first ? v.first : { ...v.first, [id]: ok } }));
  },
  win: (p, step, lucky) => {
    const s = get().save;
    if (!step || step.kind === 'fog') {
      const bits = 30;
      get().patch((v) => ({ bits: v.bits + bits }));
      return { bits, lucky: false, item: null, up: null };
    }
    const r = advance(p, s.places[p], step, s.first);
    const got = draw(s.items, Math.random);
    // 量は毎回少しゆれる。金のロックを開けていれば増える
    const bits = 40 + Math.floor(Math.random() * 31) + (lucky ? 50 : 0) + (r.up ? 200 : 0) + (got ? 0 : 60);
    get().patch((v) => ({ bits: v.bits + bits, clears: v.clears + 1, items: got ? [...v.items, got.id] : v.items, places: { ...v.places, [p]: r.state } }));
    return { bits, lucky, item: got, up: r.up ? { from: s.places[p].phase, to: r.state.phase } : null };
  },
  buy: (id) => {
    const i = item(id), s = get().save;
    if (!i || s.items.includes(id) || s.bits < PRICE[i.rarity]) return false;
    get().patch((v) => ({ bits: v.bits - PRICE[i.rarity], items: [...v.items, id] }));
    return true;
  },
  burst: (at, power, color) => set({ fx: { n: get().fx.n + 1, at, power, color } }),
  reset: () => {
    get().patch(emptySave);
    set({ panel: { kind: 'title' }, lab: freshLab(), near: null });
  },
}));

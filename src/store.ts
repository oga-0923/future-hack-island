import { create } from 'zustand';
import { SUBJECTS } from './content/subjects';
import type { SubjectId } from './content/types';
import { problem, UNITS } from './content/units';
import { update, type Confidence, type Memory } from './engine/review';

export interface Look {
  skin: string;
  hair: string;
  hairColor: string;
  top: string;
  bottom: string;
  extra: string;
}
/** 端末に残すもの。名前・学校・位置は聞かない（ニックネームは任意で、端末の中だけ） */
export interface Save {
  v: 1;
  started: boolean;
  nickname: string;
  look: Look;
  /** 体験を終えた単元 */
  labs: Record<string, boolean>;
  /** 体験をとばした、またはまとめまで進んだ単元 */
  opened: Record<string, boolean>;
  met: Record<string, boolean>;
  mem: Record<string, Memory>;
  settings: { sound: boolean; quality: 'high' | 'low'; restNotice: boolean };
}
export type Panel =
  | { kind: 'title' } | { kind: 'avatar' } | { kind: 'map' } | { kind: 'note' } | { kind: 'settings' }
  | { kind: 'talk'; who: SubjectId | 'guide' }
  | { kind: 'lab'; subject: SubjectId }
  | { kind: 'summary'; subject: SubjectId }
  | { kind: 'quiz'; ids: string[]; title: string; subject: SubjectId | null };

/** 装置のいまの状態。3Dと操作パネルの両方が見る */
export interface LabState {
  round: number;
  a: number; b: number;
  volt: number; ohm: number;
  price: number;
  evidence: string | null; reason: string | null;
  picks: (number | null)[];
  /** ドローンの行き先 */
  flight: 'A' | 'B' | 'C' | null;
  /** 試した結果 */
  result: 'none' | 'ok' | 'ng';
}
export const freshLab = (round = 0): LabState => ({
  round, a: 0, b: 1, volt: round === 0 ? 2 : round === 1 ? 8 : 12, ohm: round === 0 ? 20 : 10, price: 100, evidence: null, reason: null, picks: [null, null], flight: null, result: 'none',
});

const KEY = 'future-hack-island';
const emptySave = (): Save => ({
  v: 1, started: false, nickname: '', look: { skin: '#f0c7a0', hair: 'short', hairColor: '#2f2622', top: '#f2f4f8', bottom: '#2b3a55', extra: 'none' },
  labs: {}, opened: {}, met: {}, mem: {}, settings: { sound: true, quality: 'high', restNotice: true },
});
export function readSave(raw: string | null): Save {
  try {
    const d = JSON.parse(raw ?? 'null') as Partial<Save> | null;
    if (d?.v !== 1) return emptySave();
    const e = emptySave();
    return { ...e, ...d, look: { ...e.look, ...d.look }, settings: { ...e.settings, ...d.settings } };
  } catch {
    return emptySave();
  }
}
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
  /** 近くにいる人 */
  near: SubjectId | 'guide' | null;
  /** 地図からの移動 */
  warp: SubjectId | 'guide' | null;
  open(p: Panel | null): void;
  patch(f: (s: Save) => Partial<Save>): void;
  setLab(p: Partial<LabState>): void;
  startLab(s: SubjectId): void;
  finishLab(s: SubjectId): void;
  answer(id: string, ok: boolean, c: Confidence): void;
  reset(): void;
}
export const useGame = create<State>((set, get) => ({
  save: load(),
  panel: { kind: 'title' },
  lab: freshLab(),
  near: null,
  warp: null,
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
  startLab: (subject) => set({ lab: freshLab(), panel: { kind: 'lab', subject } }),
  finishLab: (s) => {
    const id = SUBJECTS.find((x) => x.id === s)!.unitId;
    get().patch((v) => ({ labs: { ...v.labs, [id]: true }, opened: { ...v.opened, [id]: true } }));
    set({ panel: { kind: 'summary', subject: s } });
  },
  answer: (id, ok, c) => {
    if (problem(id)) get().patch((v) => ({ mem: { ...v.mem, [id]: update(v.mem[id], ok, c, Date.now()) } }));
  },
  reset: () => {
    get().patch(emptySave);
    set({ panel: { kind: 'title' }, lab: freshLab(), near: null });
  },
}));

/** 単元の進み具合（0〜1）。体験が3割、問題が7割 */
export function progress(save: Save, unitId: string): number {
  const u = UNITS.find((x) => x.id === unitId);
  if (!u) return 0;
  const ok = u.problems.filter((p) => save.mem[p.id]?.ok).length;
  return (save.labs[unitId] ? 0.3 : 0) + (ok / u.problems.length) * 0.7;
}

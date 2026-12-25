import type { SubjectId } from './content/types';
import type { Memory } from './engine/review';
import { freshPlace, type PlaceState } from './engine/run';
import { freshTown, readTown, type Town } from './engine/town';

export interface Look {
  skin: string;
  hair: string;
  hairColor: string;
  top: string;
  bottom: string;
  extra: string;
}
export type PlaceId = SubjectId;
export const PLACE_IDS: PlaceId[] = ['math', 'science', 'social', 'japanese', 'english'];

/** 端末に残すもの。名前・学校・位置は聞かない（呼び名は任意で、端末の中だけ） */
export interface Save {
  v: 2;
  started: boolean;
  nickname: string;
  look: Look;
  trail: string;
  /** 装置を動かした場所 */
  booted: Record<string, boolean>;
  met: Record<string, boolean>;
  /** 行ったことのある場所（地図に名前が出る） */
  found: Record<string, boolean>;
  places: Record<PlaceId, PlaceState>;
  /** 初めて見たときに開けられたか */
  first: Record<string, boolean>;
  mem: Record<string, Memory>;
  bits: number;
  items: string[];
  best: number;
  clears: number;
  /** 自分の町 */
  town: Town;
  /** 覚えている友達の町。memo は自分で書く、この端末だけのメモ */
  friends: { code: string; memo: string }[];
  settings: { sound: boolean; music: boolean; quality: 'high' | 'low'; restNotice: boolean; calm: boolean };
}
export const emptySave = (): Save => ({
  v: 2, started: false, nickname: '', look: { skin: '#f0c7a0', hair: 'short', hairColor: '#2f2622', top: '#f2f4f8', bottom: '#2b3a55', extra: 'none' }, trail: 'none',
  booted: {}, met: {}, found: {}, places: Object.fromEntries(PLACE_IDS.map((p) => [p, freshPlace()])) as Record<PlaceId, PlaceState>,
  first: {}, mem: {}, bits: 0, items: [], best: 0, clears: 0, town: freshTown(), friends: [],
  settings: { sound: true, music: true, quality: 'high', restNotice: true, calm: false },
});
const OLD_UNITS: Record<string, PlaceId> = { linear: 'math', ohm: 'science', market: 'social', argument: 'japanese', comparison: 'english' };

export function readSave(raw: string | null): Save {
  const e = emptySave();
  try {
    const d = JSON.parse(raw ?? 'null') as (Partial<Omit<Save, 'v'>> & { v?: number; labs?: Record<string, boolean> }) | null;
    // 前の版: 姿と、動かした装置だけを引きつぐ
    if (d?.v === 1) return { ...e, started: d.started ?? false, nickname: d.nickname ?? '', look: { ...e.look, ...d.look }, booted: Object.fromEntries(Object.keys(d.labs ?? {}).flatMap((k) => (OLD_UNITS[k] ? [[OLD_UNITS[k], true]] : []))) };
    if (d?.v !== 2) return e;
    return { ...e, ...d, v: 2, look: { ...e.look, ...d.look }, places: { ...e.places, ...d.places }, town: readTown(d.town), friends: (Array.isArray(d.friends) ? d.friends : []).filter((f) => typeof f?.code === 'string' && typeof f.memo === 'string'), settings: { ...e.settings, ...d.settings } };
  } catch {
    return e;
  }
}

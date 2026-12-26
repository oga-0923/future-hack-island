import { item } from './content/items';
import type { SubjectId } from './content/types';
import type { Memory } from './engine/review';
import { freshPlace, type PlaceState } from './engine/run';
import { freshFishing, readFishing, type Fishing } from './engine/fish';
import { freshMe, readFriends, readGroups, readMe, type Friend, type Group, type Me } from './engine/social';
import { freshTown, readTown, type Town } from './engine/town';

export interface Look {
  skin: string;
  hair: string;
  hairColor: string;
  top: string;
  bottom: string;
  extra: string;
  /** 住人だけの服。主人公とフレンドは、いつも同じ上着 */
  outfit?: 'coat' | 'overall' | 'apron' | 'haori' | 'doublet' | 'smock' | 'doll';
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
  fish: Fishing;
  /** 橋がかかる場面を見た */
  bridge: boolean;
  me: Me;
  friends: Friend[];
  groups: Group[];
  /** 最後に引きつぎファイルを作った時刻 */
  kept: number;
  settings: { sound: boolean; music: boolean; quality: 'high' | 'low'; restNotice: boolean; calm: boolean };
}
export const emptySave = (): Save => ({
  v: 2, started: false, nickname: '', look: { skin: '#f0c7a0', hair: 'short', hairColor: '#2f2622', top: '#f2f4f8', bottom: '#2b3a55', extra: 'none' }, trail: 'none',
  booted: {}, met: {}, found: {}, places: Object.fromEntries(PLACE_IDS.map((p) => [p, freshPlace()])) as Record<PlaceId, PlaceState>,
  first: {}, mem: {}, bits: 0, items: [], best: 0, clears: 0, town: freshTown(), fish: freshFishing(), bridge: false, me: freshMe(), friends: [], groups: [], kept: 0,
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
    // 人から受け取ったファイルのこともあるので、形を1つずつ確かめる
    const n = (v: unknown) => (Number.isFinite(v) && (v as number) > 0 ? Math.floor(v as number) : 0);
    const obj = <T extends object>(v: T | undefined): T => (v && typeof v === 'object' && !Array.isArray(v) ? v : ({} as T));
    const str = <T extends object>(base: T, v: Partial<T> | undefined): T => Object.fromEntries(Object.entries(base).map(([k, x]) => [k, typeof obj(v)[k as keyof T] === typeof x ? obj(v)[k as keyof T] : x])) as T;
    const places = Object.fromEntries(PLACE_IDS.map((p) => {
      const x = obj(d.places)[p];
      return [p, x && [1, 2, 3, 4, 5].includes(x.phase) && Array.isArray(x.cleared) ? { ...e.places[p], ...x } : e.places[p]];
    })) as Save['places'];
    const friends = readFriends(d.friends);
    return {
      v: 2, started: d.started === true, nickname: typeof d.nickname === 'string' ? d.nickname.slice(0, 10) : '', look: str(e.look, d.look), trail: typeof d.trail === 'string' ? d.trail : 'none',
      booted: obj(d.booted), met: obj(d.met), found: obj(d.found), places, first: obj(d.first), mem: obj(d.mem),
      bits: n(d.bits), items: (Array.isArray(d.items) ? d.items : []).filter((x, i, a) => !!item(x) && a.indexOf(x) === i), best: n(d.best), clears: n(d.clears),
      town: readTown(d.town), fish: readFishing(d.fish), bridge: d.bridge === true, me: readMe(d.me), friends, groups: readGroups(d.groups, friends), kept: n(d.kept), settings: str(e.settings, d.settings),
    };
  } catch {
    return e;
  }
}

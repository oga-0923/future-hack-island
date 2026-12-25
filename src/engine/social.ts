// プロフィールと、覚えたフレンド・グループ。すべてこの端末の中だけで、通信はしない
import { COLORS, EMBLEMS, HELLOS, TITLES } from '../content/profile';
import { item } from '../content/items';

/** 見せる自己紹介。どれも番号で、自由に書いた言葉は入らない */
export interface Me {
  /** カードが新しくなったとき、同じ人だと分かるための、でたらめな番号 */
  id: number;
  emblem: number;
  color: number;
  title: number;
  hello: number;
  /** いちばんの宝物（戦利品の id）。なければ空 */
  fav: string;
}
export interface Friend {
  k: string;
  code: string;
  /** 自分でつけた呼び名。相手にも、だれにも送らない */
  memo: string;
  /** 最後にカードを受け取った時刻 */
  at: number;
}
export interface Group { id: number; name: string; color: number; members: string[] }
export const MAX = { friends: 50, groups: 8, members: 20 };
export const ID_BITS = 30;

export const freshMe = (): Me => ({ id: 1 + Math.floor(Math.random() * (2 ** ID_BITS - 1)), emblem: 0, color: 0, title: 0, hello: 0, fav: '' });
const int = (v: unknown, n: number): number => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
export function readMe(d: Partial<Me> | undefined): Me {
  const e = freshMe();
  return {
    id: int(d?.id, 2 ** ID_BITS) || e.id, emblem: int(d?.emblem, EMBLEMS.length), color: int(d?.color, COLORS.length), title: int(d?.title, TITLES.length), hello: int(d?.hello, HELLOS.length),
    fav: typeof d?.fav === 'string' && item(d.fav) ? d.fav : '',
  };
}

const text = (v: unknown, n: number): string => (typeof v === 'string' ? v.slice(0, n) : '');
export function readFriends(d: unknown): Friend[] {
  const out: Friend[] = [];
  for (const f of Array.isArray(d) ? (d as Partial<Friend>[]) : []) {
    if (typeof f?.code !== 'string') continue;
    const k = typeof f.k === 'string' ? f.k : f.code;
    if (!out.some((x) => x.k === k)) out.push({ k, code: f.code, memo: text(f.memo, 12), at: Number.isFinite(f.at) ? f.at! : 0 });
  }
  return out.slice(0, MAX.friends);
}
export const readGroups = (d: unknown, friends: readonly Friend[]): Group[] =>
  (Array.isArray(d) ? (d as Partial<Group>[]) : []).filter((g) => Number.isInteger(g?.id)).slice(0, MAX.groups).map((g) => ({
    id: g.id!, name: text(g.name, 12), color: int(g.color, COLORS.length), members: (Array.isArray(g.members) ? g.members : []).filter((k) => friends.some((f) => f.k === k)).slice(0, MAX.members),
  }));

/** その人を見分ける鍵。番号のないカードは、合言葉そのもの */
export const keyFor = (id: number | undefined, code: string): string => (id ? `p${id}` : code);
/** カードを受け取る。知っている人なら新しい町に入れかえ、呼び名とグループは残す */
export function meet(list: readonly Friend[], k: string, code: string, now: number): { friends: Friend[]; kind: 'new' | 'updated' | 'same' | 'full' } {
  const old = list.find((f) => f.k === k);
  if (old) return { friends: list.map((f) => (f === old ? { ...f, code, at: old.code === code ? old.at : now } : f)), kind: old.code === code ? 'same' : 'updated' };
  if (list.length >= MAX.friends) return { friends: [...list], kind: 'full' };
  return { friends: [...list, { k, code, memo: '', at: now }], kind: 'new' };
}
/** フレンドからはずす。グループからもいなくなる */
export const forget = (friends: readonly Friend[], groups: readonly Group[], k: string): { friends: Friend[]; groups: Group[] } => ({
  friends: friends.filter((f) => f.k !== k),
  groups: groups.map((g) => ({ ...g, members: g.members.filter((m) => m !== k) })),
});
export function makeGroup(groups: readonly Group[], name: string): Group[] | null {
  if (!name.trim() || groups.length >= MAX.groups) return null;
  const id = Math.max(0, ...groups.map((g) => g.id)) + 1;
  return [...groups, { id, name: name.trim().slice(0, 12), color: id % COLORS.length, members: [] }];
}
export const join = (groups: readonly Group[], id: number, k: string): Group[] =>
  groups.map((g) => (g.id !== id ? g : { ...g, members: g.members.includes(k) ? g.members.filter((m) => m !== k) : g.members.length < MAX.members ? [...g.members, k] : g.members }));
/** 遊びに来る人。前と同じ人は、ほかにいれば選ばない */
export function caller(friends: readonly Friend[], last: string | null, rnd: () => number): Friend | null {
  const pool = friends.length > 1 ? friends.filter((f) => f.k !== last) : friends;
  return pool[Math.floor(rnd() * pool.length)] ?? null;
}

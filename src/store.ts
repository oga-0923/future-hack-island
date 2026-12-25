import { create } from 'zustand';
import { draw, item, PRICE, type Item } from './content/items';
import { PLACES } from './content/places';
import { HELLOS } from './content/profile';
import type { Phase } from './content/types';
import { dueList, update } from './engine/review';
import { advance, exists, next, pick, type Next } from './engine/run';
import { away, canBuy, move, priceOf, put, spare, swap, turn, type Town } from './engine/town';
import { BAIT, GOLD_PRICE, hook, mendPrice, type Catch } from './engine/fish';
import { clean, decode, type Guest } from './engine/code';
import { caller, keyFor, meet, type Friend } from './engine/social';
import { isGold, SPOT, type Where } from './content/goods';
import { TOWN_Z } from './world/layout';
import { control } from './world/control';
import { emptySave, readSave, type Look, type PlaceId, type Save } from './save';

export type { Look, PlaceId, Save } from './save';

/** CLEAR の結果。演出はこれを見て動く */
export interface Win {
  bits: number;
  lucky: boolean;
  item: Item | null;
  /** もらったエサ（釣りスポットを持っているときだけ） */
  bait: number;
  up: { from: Phase; to: Phase } | null;
}
export type Panel =
  | { kind: 'title' } | { kind: 'avatar' } | { kind: 'map'; of?: 'town' | 'all' } | { kind: 'items' } | { kind: 'settings' } | { kind: 'about' }
  | { kind: 'talk'; who: PlaceId | 'guide'; fresh?: boolean }
  | { kind: 'lab'; place: PlaceId }
  /** ロックに挑む。step が null なら、島に戻ってきた残響 */
  | { kind: 'run'; place: PlaceId; ids: string[]; step: Next | null; seed: number; /** 開発者画面だけ: 結果の画面から始める */ demo?: 'clear' | 'lucky' | 'near' }
  /** 町や家の中をつくる / 建物のデザイン / ショップ / 交換所 */
  | { kind: 'edit' } | { kind: 'design'; u: number } | { kind: 'shop' } | { kind: 'swap' } | { kind: 'fish'; /** 開発者画面だけ: 釣れたところから始める */ demo?: Catch } | { kind: 'bridge' }
  | { kind: 'friends'; tab?: 'list' | 'groups' | 'add' | 'show' } | { kind: 'profile' } | { kind: 'policy' }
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

/** 近くにあって、ボタンで使える場所 */
export type Door = 'boat' | 'back' | 'shop' | 'swap' | 'home' | 'exit' | 'fish';
export type Stage = 'island' | Where;
/** 画面が変わるときの幕。out で閉じ、in で開く */
export type Curtain = 'door' | 'boat' | 'warp' | 'lock';
export interface Shift { kind: Curtain; step: 'out' | 'in'; title: string; sub: string; look: Look | null; tip: string }

let lastCaller: string | null = null;
/** 開発者画面（dev.html）では、保存先を分けて、ふつうの記録にさわらない */
const KEY = typeof document !== 'undefined' && document.documentElement.dataset.dev !== undefined ? 'future-hack-island-dev' : 'future-hack-island';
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
  /** いまいる所 */
  where: Stage;
  door: Door | null;
  /** 見に来ている友達の町。null なら自分の町 */
  guest: (Guest & { code: string; k: string }) | null;
  /** 町に遊びに来ているフレンド */
  visitor: (Friend & { look: Look; hello: string; n: number }) | null;
  /** グループの町めぐり。keys を順にまわる */
  tour: { name: string; keys: string[]; i: number } | null;
  shift: Shift | null;
  /** 着いたあとに少しだけ残る、場所の名前 */
  arrive: { n: number; title: string; sub: string } | null;
  /** つくる画面で選んでいるもの */
  sel: number | null;
  /** さした場所に入らなかった */
  tight: boolean;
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
  go(to: Stage): void;
  /** 合言葉の町へ行く。読めなければ false */
  visit(code: string): boolean;
  /** フレンドの町として覚える。知っている人なら、町を新しくする */
  keep(): 'new' | 'updated' | 'same' | 'full' | null;
  leave(): void;
  /** 町を書きかえる。null が返ったら何もしない */
  town(f: (t: Town, s: Save) => Town | null): boolean;
  putDown(id: string): boolean;
  moveTo(x: number, z: number): boolean;
  rotate(): boolean;
  stow(): boolean;
  buyGood(id: string): boolean;
  /** 1回釣る。エサがなければ null */
  fishUp(): Catch | null;
  /** 釣ったものを、半額で新品と替える */
  mend(id: string): boolean;
  sellGold(id: string): boolean;
  /** 橋を歩いて、となりへ渡る。場所はつながったまま、数える原点だけを移す */
  cross(): void;
  /** いまいる所の中で、すぐ移る */
  stand(x: number, z: number, ry?: number): void;
  swapGood(give: string, take: string): boolean;
  burst(at: [number, number, number], power: number, color: string): void;
  reset(): void;
}
/** いま見ている町（友達の町か、自分の町） */
export const townOf = (s: Pick<State, 'guest' | 'save'>): Town => s.guest?.town ?? s.save.town;
export const hasBridge = (s: Save): boolean => PLACES.every((p) => s.booted[p.id]);
const own = (t: Town, id: string, n: number): Town => ({ ...t, own: { ...t.own, [id]: Math.max(0, (t.own[id] ?? 0) + n) } });
/** 覚えたフレンドのだれかの姿が、遊びに来る */
const invite = (friends: Friend[]): State['visitor'] => {
  const f = caller(friends, lastCaller, Math.random), g = f && decode(f.code);
  lastCaller = f?.k ?? null;
  return f && g ? { ...f, look: g.look, hello: HELLOS[g.me?.hello ?? 0]!, n: Date.now() } : null;
};
export const useGame = create<State>((set, get) => ({
  save: load(),
  // HP の「おうちの方・先生へ」からは、説明のページをすぐ開く
  panel: { kind: typeof location !== 'undefined' && location.hash === '#about' ? 'about' : 'title' },
  lab: freshLab(),
  near: null,
  warp: null,
  where: 'island',
  door: null,
  guest: null,
  visitor: null,
  tour: null,
  shift: null,
  arrive: null,
  sel: null,
  tight: false,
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
      const bits = 30, bait = s.town.own[SPOT] ? BAIT.echo : 0;
      get().patch((v) => ({ bits: v.bits + bits, fish: { ...v.fish, bait: v.fish.bait + bait } }));
      return { bits, lucky: false, item: null, up: null, bait };
    }
    const r = advance(p, s.places[p], step, s.first);
    const got = draw(s.items, Math.random);
    // 量は毎回少しゆれる。金のロックを開けていれば増える
    const bits = 40 + Math.floor(Math.random() * 31) + (lucky ? 50 : 0) + (r.up ? 200 : 0) + (got ? 0 : 60);
    const bait = s.town.own[SPOT] ? BAIT.clear : 0;
    get().patch((v) => ({ bits: v.bits + bits, fish: { ...v.fish, bait: v.fish.bait + bait }, clears: v.clears + 1, items: got ? [...v.items, got.id] : v.items, places: { ...v.places, [p]: r.state } }));
    return { bits, lucky, bait, item: got, up: r.up ? { from: s.places[p].phase, to: r.state.phase } : null };
  },
  buy: (id) => {
    const i = item(id), s = get().save;
    if (!i || s.items.includes(id) || s.bits < PRICE[i.rarity]) return false;
    get().patch((v) => ({ bits: v.bits - PRICE[i.rarity], items: [...v.items, id] }));
    return true;
  },
  go: (to) => {
    const from = get().where, home = townOf(get()).town.find((p) => p.id === 'home')!;
    // 家から出たときは扉の前、それ以外は舟の前に立つ
    const a = (home.r * Math.PI) / 2, at = to === 'island' ? [0, 17.4] : to === 'home' ? [0, 3] : from === 'home' ? [home.x + Math.sin(a) * 2.3, home.z + Math.cos(a) * 2.3] : [0, 10];
    control.pos.set(at[0]!, 0, at[1]!);
    control.ry = to === 'town' && from === 'home' ? a : Math.PI;
    control.target = control.onArrive = null;
    control.snap = true;
    control.view.set(home.x, 0, home.z + 3);
    // 島から自分の町に着いたとき、覚えたフレンドのだれかの姿が遊びに来ている
    let visitor = to === 'island' || get().guest ? null : get().visitor;
    if (to === 'town' && from === 'island' && !get().guest) {
      visitor = invite(get().save.friends);
    }
    set({ where: to, visitor, ...(to === 'island' && { guest: null, tour: null }), door: null, near: null, sel: null, panel: null, banner: null });
  },
  visit: (text) => {
    const g = decode(text);
    if (!g) return false;
    const code = clean(text), k = keyFor(g.me?.id, code);
    set({ guest: { ...g, code, k }, where: 'island' });
    // 知っている人の新しいカードなら、覚えている町も新しくする
    if (get().save.friends.some((f) => f.k === k)) get().keep();
    get().go('town');
    return true;
  },
  keep: () => {
    const g = get().guest;
    if (!g) return null;
    const r = meet(get().save.friends, g.k, g.code, Date.now());
    if (r.kind !== 'same' && r.kind !== 'full') get().patch(() => ({ friends: r.friends }));
    return r.kind;
  },
  leave: () => {
    set({ guest: null, tour: null, where: 'island' });
    get().go('town');
  },
  town: (f) => {
    if (get().guest) return false;
    const s = get().save, t = f(s.town, s);
    if (t) get().patch(() => ({ town: t }));
    return !!t;
  },
  putDown: (id) => {
    const s = get().save, w = get().where;
    if (w === 'island' || get().guest) return false;
    const r = put(s.town, s, w, id, w === 'town' ? control.view.x : 0, w === 'town' ? control.view.z : 0);
    if (!r) return false;
    get().patch(() => ({ town: r.town }));
    set({ sel: r.u, tight: false });
    return true;
  },
  moveTo: (x, z) => {
    const { where: w, sel } = get();
    return w !== 'island' && sel !== null && get().town((t) => move(t, w, sel, x, z));
  },
  rotate: () => {
    const { where: w, sel } = get();
    return w !== 'island' && sel !== null && get().town((t) => turn(t, w, sel));
  },
  stow: () => {
    const { where: w, sel } = get();
    const ok = w !== 'island' && sel !== null && get().town((t) => away(t, w, sel));
    if (ok) set({ sel: null });
    return ok;
  },
  buyGood: (id) => {
    const s = get().save;
    if (!canBuy(s.town, s.bits, id)) return false;
    get().patch((v) => ({ bits: v.bits - priceOf(id), town: own(v.town, id, 1), ...(id === SPOT && { fish: { ...v.fish, bait: v.fish.bait + BAIT.start } }) }));
    return true;
  },
  fishUp: () => {
    const s = get().save;
    if (s.fish.bait < 1 || !s.town.own[SPOT]) return null;
    const c = hook(Math.random), raw = c.kind === 'boots' || c.kind === 'broken';
    get().patch((v) => ({
      fish: { bait: v.fish.bait - 1, casts: v.fish.casts + 1, junk: raw ? { ...v.fish.junk, [c.id]: (v.fish.junk[c.id] ?? 0) + 1 } : v.fish.junk },
      ...(!raw && { town: own(v.town, c.id, 1) }),
    }));
    return c;
  },
  mend: (id) => {
    const s = get().save, cost = mendPrice(id);
    if (!s.fish.junk[id] || s.bits < cost) return false;
    get().patch((v) => ({ bits: v.bits - cost, fish: { ...v.fish, junk: { ...v.fish.junk, [id]: v.fish.junk[id]! - 1 } }, town: own(v.town, id, 1) }));
    return true;
  },
  sellGold: (id) => {
    const s = get().save;
    if (!isGold(id) || spare(s.town, s, id) < 1) return false;
    get().patch((v) => ({ bits: v.bits + GOLD_PRICE, town: own(v.town, id, -1) }));
    return true;
  },
  cross: () => {
    const to = get().where === 'island' ? 'town' : 'island', by = to === 'town' ? -TOWN_Z : TOWN_Z;
    control.hop = by;
    control.pos.z += by;
    for (const v of [control.target, ...control.via]) if (v) v.z += by;
    set({ where: to, door: null, near: null, sel: null, banner: null, visitor: to === 'town' ? invite(get().save.friends) : null, arrive: { n: Date.now(), title: to === 'town' ? get().save.town.name || 'マイタウン' : '島', sub: '' } });
  },
  stand: (x, z, ry = Math.PI) => {
    control.pos.set(x, 0, z);
    control.ry = ry;
    control.target = control.onArrive = null;
    control.via = [];
    control.snap = true;
    set({ panel: null });
  },
  swapGood: (give, take) => get().town((t, s) => swap(t, s, give, take)),
  burst: (at, power, color) => set({ fx: { n: get().fx.n + 1, at, power, color } }),
  reset: () => {
    get().patch(emptySave);
    set({ panel: { kind: 'title' }, lab: freshLab(), near: null, where: 'island', guest: null, visitor: null, tour: null, door: null, sel: null });
  },
}));
// 自己紹介の番号などを、はじめに1回だけ書きこんでおく
useGame.getState().patch(() => ({}));

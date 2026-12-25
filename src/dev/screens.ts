// すべての画面の一覧。画面を足したら、ここにも1行足す（tests/dev.test.ts が、抜けている種類を知らせる）
import { FISHABLE, goldOf } from '../content/goods';
import { ITEMS, type Rarity } from '../content/items';
import { PLACES } from '../content/places';
import { SETS, setsOf } from '../content/sets';
import type { Phase, Problem } from '../content/types';
import { next } from '../engine/run';
import type { PlaceId, Save } from '../save';
import { freshLab, useGame, type Panel, type Stage } from '../store';
import { control } from '../world/control';
import { travel } from '../ui/Scene';
import { makeSave } from './full';

const g = useGame.getState;
/** 記録では出せない画面を、上に重ねて見せる */
export type Over = 'boot' | 'rest' | 'sorry' | null;
export interface Kit {
  /** この画面の間だけ、記録を変える */
  borrow(f: (s: Save) => Partial<Save>): void;
  over(o: Over): void;
  /** 文字の始まりが合うボタンを押す */
  tap(text: string): Promise<void>;
  wait(ms: number): Promise<void>;
  /** いまのロックに答える */
  answer(ok: boolean): Promise<void>;
}
export interface Screen {
  id: string; group: string; name: string;
  /** はじめに立つ所 */
  at?: Stage;
  /** 出ていれば「開けた」と分かる要素 */
  want: string;
  kind?: Panel['kind'];
  run(k: Kit): void | Promise<void>;
}
const list: Screen[] = [];
const add = (group: string, rows: [id: string, name: string, want: string, run: Screen['run'], at?: Stage, kind?: Panel['kind']][]) => rows.forEach(([id, name, want, run, at, kind]) => list.push({ id, group, name, want, run, at, kind }));
const open = (p: Panel) => () => g().open(p);
const phase = (id: PlaceId, n: Phase, more = {}) => (s: Save): Partial<Save> => ({ places: { ...s.places, [id]: { phase: n, cleared: [], rematch: 0, ...more } } });

add('はじまり', [
  ['title', 'タイトル（続きから）', '.title', open({ kind: 'title' }), 'island', 'title'],
  ['title-new', 'タイトル（はじめて）', '.title', (k) => { k.borrow(() => makeSave('new')); g().open({ kind: 'title' }); }],
  ['avatar-new', '姿を決める（はじめて）', '.avatar', (k) => { k.borrow(() => makeSave('new')); g().open({ kind: 'avatar' }); }],
  ['avatar', '身じたく（全部もっている）', '.avatar', open({ kind: 'avatar' }), 'island', 'avatar'],
  ['boot', '読みこみ中', '.boot', (k) => k.over('boot')],
]);
add('島', [
  ['island', '島を歩く', '.menu', () => {}],
  ['island-new', '眠っている島（はじめて）', '.menu', (k) => { k.borrow(() => ({ ...makeSave('new'), started: true })); }],
  ['map', '全体マップ（橋あり）', '.map-list', open({ kind: 'map' }), 'island', 'map'],
  ['map-new', '全体マップ（霧の中）', '.map-top', (k) => { k.borrow(() => ({ ...makeSave('new'), started: true })); g().open({ kind: 'map' }); }],
  ['bridge', '橋がかかる場面', '.bridge', (k) => { k.borrow(() => ({ bridge: false })); g().open({ kind: 'bridge' }); }, 'island', 'bridge'],
  ['on-bridge', '橋の上', '.menu', () => g().stand(0, 24, 0)],
  ['echo', '残響に挑む', '.lock', (k) => { const id = SETS[0]!.problems[0]!.id; k.borrow((s) => ({ mem: { ...s.mem, [id]: { step: 0, due: 1, tries: 1, ok: true } } })); g().startEcho(); }],
]);
add('会話', [
  ['guide-new', 'レオナ・ダビ（初対面）', '.talk', (k) => { k.borrow(() => ({ ...makeSave('new'), started: true })); g().open({ kind: 'talk', who: 'guide' }); }],
  ['guide', 'レオナ・ダビ（全部クリア後）', '.talk', open({ kind: 'talk', who: 'guide' }), 'island', 'talk'],
  ...PLACES.flatMap((p): Parameters<typeof add>[1] => {
    const talk = () => g().open({ kind: 'talk', who: p.id }), n = p.resident.name;
    return [
      [`talk-${p.id}-new`, `${n}（初対面）`, '.talk', (k) => { k.borrow((s) => ({ booted: { ...s.booted, [p.id]: false }, met: {} })); talk(); }],
      [`talk-${p.id}-boot`, `${n}（装置が動いた）`, '.talk', (k) => { k.borrow((s) => ({ booted: { ...s.booted, [p.id]: false } })); g().boot(p.id); }],
      ...([1, 2, 3, 4] as Phase[]).map((f): Parameters<typeof add>[1][number] => [`talk-${p.id}-${f}`, `${n}（PHASE ${f}）`, '.talk', (k) => { k.borrow(phase(p.id, f)); talk(); }]),
      [`talk-${p.id}-re`, `${n}（再戦の前）`, '.talk', (k) => { const s1 = setsOf(p.id, 1); k.borrow((s) => ({ ...phase(p.id, 1, { cleared: s1.map((x) => x.id) })(s), first: { ...s.first, [s1[0]!.problems[0]!.id]: false } })); talk(); }],
      [`talk-${p.id}-all`, `${n}（ALL CLEAR）`, '.talk', talk],
    ];
  }),
]);
add('装置', PLACES.flatMap((p) => [0, 1, 2].map((r): Parameters<typeof add>[1][number] => [`lab-${p.id}-${r}`, `${p.name} ${r + 1}段階目`, '.lab', () => { g().startLab(p.id); useGame.setState({ lab: freshLab(r) }); }, 'island', 'lab'])));

const all = SETS.flatMap((s) => s.problems.map((p) => ({ p, place: s.place, phase: s.phase })));
/** 形のそろった8つで挑む */
const locks = (k: Kit, ok: (p: Problem) => boolean, seed = 1) => {
  const hit = all.find((x) => ok(x.p))!, same = all.filter((x) => x.place === hit.place && ok(x.p)).slice(0, 8);
  k.borrow(phase(hit.place, hit.phase));
  g().open({ kind: 'run', place: hit.place, ids: same.map((x) => x.p.id), step: next(hit.place, g().save.places[hit.place], g().save.first), seed });
};
add('ロック', [
  ['lock-choice', '選ぶロック', '.choices', (k) => locks(k, (p) => p.type === 'choice'), 'island', 'run'],
  ['lock-number', '数を回すロック', '.dial', (k) => locks(k, (p) => p.type === 'number')],
  ['lock-order', 'つなぐロック', '.order', (k) => locks(k, (p) => p.type === 'order')],
  ['lock-table', '表のあるロック', '.lock table', (k) => locks(k, (p) => !!p.table)],
  ['lock-long', 'いちばん長い文のロック', '.lock', (k) => { const m = Math.max(...all.map((x) => x.p.q.length)); locks(k, (p) => p.q.length === m); }],
  ['lock-gold', '金のロック', '.lock.gold', (k) => locks(k, (p) => p.type === 'choice', 8)],
  ['lock-scan', 'スキャン', '.scan', async (k) => { locks(k, (p) => p.type === 'choice'); await k.tap('スキャンする'); }],
  ['lock-ok', '開いたとき', '.lock.ok', async (k) => { locks(k, (p) => p.type === 'choice'); await k.answer(true); }],
  ['lock-ng', '閉じたままのとき', '.lock.ng', async (k) => { locks(k, (p) => p.type === 'choice'); await k.answer(false); }],
]);
/** 結果の画面。rarity があれば、その戦利品だけを残して必ず出す */
const result = (k: Kit, demo: 'clear' | 'lucky' | 'near', rarity?: Rarity, up = false) => {
  const sets = setsOf('math', 2), miss = ITEMS.find((i) => i.rarity === rarity)?.id;
  k.borrow((s) => ({ ...phase('math', 2, up ? { cleared: sets.slice(1).map((x) => x.id) } : {})(s), items: s.items.filter((i) => i !== miss) }));
  const s = g().save;
  g().open({ kind: 'run', place: 'math', ids: sets[0]!.problems.slice(0, 8).map((p) => p.id), step: next('math', s.places.math, s.first), seed: 1, demo });
};
add('結果とごほうび', [
  ['near', 'あと少し', '.near', (k) => result(k, 'near')],
  ['clear-n', 'CLEAR → 宝箱 NORMAL', '.coffer', async (k) => { result(k, 'clear', 'N'); await k.wait(2300); }],
  ['clear-r', 'CLEAR → 宝箱 RARE', '.coffer', async (k) => { result(k, 'clear', 'R'); await k.wait(2300); }],
  ['clear-l', 'CLEAR → 宝箱 LEGEND', '.coffer', async (k) => { result(k, 'clear', 'L'); await k.wait(2300); }],
  ['clear-gold', 'CLEAR（金のロックあり・宝箱なし）', '.gauge', async (k) => { result(k, 'lucky'); await k.wait(2300); }],
  ['clear-up', 'CLEAR → PHASE UP の前ぶれ', '.omen', async (k) => { result(k, 'clear', undefined, true); await k.wait(2300); }],
  ...PLACES.flatMap((p) => ([2, 3, 4, 5] as Phase[]).map((to): Parameters<typeof add>[1][number] => [`up-${p.id}-${to}`, `${p.name} ${to === 5 ? 'ALL CLEAR' : `PHASE ${to} へ`}`, '.phase-note', async (k) => { k.borrow(phase(p.id, to)); g().open({ kind: 'phaseup', place: p.id, from: (to - 1) as Phase, to }); await k.wait(3600); }, 'island', 'phaseup'])),
]);
add('マイタウン', [
  ['town', '町を歩く', '.menu', () => {}, 'town'],
  ['town-first', 'はじめて町に来た', '.welcome', (k) => { k.borrow(() => ({ town: makeSave('new').town })); }, 'town'],
  ['town-map', '町のマップ', '.map-list', open({ kind: 'map' }), 'town'],
  ['home', '家の中', '.menu', () => {}, 'home'],
  ['edit', '町をつくる（持ちもの）', '.tray .shelf', open({ kind: 'edit' }), 'town', 'edit'],
  ['edit-col', '町をつくる（コレクション）', '.tray', async (k) => { g().open({ kind: 'edit' }); await k.tap('コレクション'); }, 'town'],
  ['edit-name', '町の名前', '.tray input', async (k) => { g().open({ kind: 'edit' }); await k.tap('町の名前'); }, 'town'],
  ['edit-sel', '置いたものを選ぶ', '.tray .swatch', () => { const p = g().save.town.town.find((x) => x.id === 'stage')!; control.view.set(p.x, 0, p.z); useGame.setState({ sel: p.u }); g().open({ kind: 'edit' }); }, 'town'],
  ['edit-home', '模様替え（持ちもの）', '.tray .shelf', open({ kind: 'edit' }), 'home'],
  ['edit-wall', '模様替え（壁と床）', '.tray .paint', async (k) => { g().open({ kind: 'edit' }); await k.tap('壁と床'); }, 'home'],
  ['design', '建物のデザイン', '.sheet', () => { useGame.setState({ sel: 0 }); g().open({ kind: 'design', u: 0 }); }, 'town', 'design'],
]);
add('ショップと交換所', [
  ['shop', 'ショップ（町のもの）', '.goods', open({ kind: 'shop' }), 'town', 'shop'],
  ['shop-home', 'ショップ（家の中のもの）', '.goods', async (k) => { g().open({ kind: 'shop' }); await k.tap('家の中のもの'); }, 'town'],
  ['shop-bring', 'ショップ（持ちこみ・黄金の品）', '.gilt', async (k) => { g().open({ kind: 'shop' }); await k.tap('持ちこみ'); }, 'town'],
  ['shop-poor', 'ショップ（ビットが足りない）', '.goods button:disabled', (k) => { k.borrow(() => ({ bits: 0 })); g().open({ kind: 'shop' }); }, 'town'],
  ['swap', '交換所', '.shelf', open({ kind: 'swap' }), 'town', 'swap'],
  ['swap-pick', '交換所（選んだあと）', '.shelf button[aria-pressed=true]', async (k) => { g().open({ kind: 'swap' }); await k.tap('風車'); }, 'town'],
]);
const fish = (kind: 'boots' | 'broken' | 'chest' | 'gold', id: string) => open({ kind: 'fish', demo: { kind, id } });
add('釣り', [
  ['fish', '釣りをする', '.fish', open({ kind: 'fish' }), 'town', 'fish'],
  ['fish-wait', 'うきを待つ → 沈む', '.fish', async (k) => { g().open({ kind: 'fish' }); await k.tap('釣る'); }, 'town'],
  ['fish-none', 'エサがない', '.fish button:disabled', (k) => { k.borrow((s) => ({ fish: { ...s.fish, bait: 0 } })); g().open({ kind: 'fish' }); }, 'town'],
  ['fish-boots', '長靴が釣れた', '.haul', fish('boots', 'boots'), 'town'],
  ['fish-broken', 'こわれものが釣れた', '.haul', fish('broken', 'windmill'), 'town'],
  ['fish-chest', '宝箱が釣れた', '.coffer', fish('chest', 'piano'), 'town'],
  ['fish-gold', '黄金の品が釣れた', '.haul.gold', fish('gold', goldOf(FISHABLE.at(-1)!)), 'town'],
]);
const guest = (k: Kit, known: boolean) => { const f = g().save.friends[3]!; if (!known) k.borrow(() => ({ friends: [], groups: [] })); g().visit(f.code); };
add('フレンドとプロフィール', [
  ['friends', 'フレンド一覧（50人）', '.people', open({ kind: 'friends' }), 'island', 'friends'],
  ['friends-none', 'フレンドがいない', '.box', (k) => { k.borrow(() => ({ friends: [], groups: [] })); g().open({ kind: 'friends' }); }],
  ['friends-more', 'フレンドの管理', '.more-box', async (k) => { g().open({ kind: 'friends' }); await k.tap('管理'); }],
  ['groups', 'グループ', '.people', open({ kind: 'friends', tab: 'groups' })],
  ['groups-more', 'グループの管理', '.more-box', async (k) => { g().open({ kind: 'friends', tab: 'groups' }); await k.tap('管理'); }],
  ['friends-add', 'カードを読みこむ', '.box textarea', open({ kind: 'friends', tab: 'add' })],
  ['friends-show', '自分のカード', 'img.card', open({ kind: 'friends', tab: 'show' })],
  ['guest', '友達の町', '.menu', (k) => guest(k, true), 'town'],
  ['guest-new', 'はじめての友達の町', '.menu .hot', (k) => guest(k, false), 'town'],
  ['guest-keep', 'フレンドになった', '.welcome', async (k) => { guest(k, false); await k.tap('フレンドに追加'); }, 'town'],
  ['guest-home', '友達の家', '.menu', (k) => { guest(k, true); g().go('home'); }, 'town'],
  ['tour', '町めぐり', '.menu .hot', (k) => { guest(k, true); const s = g().save.groups[0]!; useGame.setState({ tour: { name: s.name, keys: s.members, i: 0 } }); }, 'town'],
  ['visitor', 'フレンドの姿が来た', '.knock', () => { useGame.setState({ where: 'island' }); g().go('town'); }, 'town'],
  ['profile', 'プロフィール', '.id-card', open({ kind: 'profile' }), 'island', 'profile'],
]);
add('画面の切りかえ', [
  ['go-boat', '乗船画面（島 → 町）', '.voy', () => travel('boat', () => g().go('town'), { title: g().save.town.name || 'マイタウン' })],
  ['go-back', '乗船画面（町 → 島）', '.voy', () => travel('boat', () => g().go('island'), { title: '島', sub: 'FUTURE HACK ISLAND' }), 'town'],
  ['go-friend', '乗船画面（友達の町へ）', '.voy', async (k) => { g().open({ kind: 'friends' }); await k.tap('行く'); }],
  ['go-door', '家の扉', '.k-door', () => travel('door', () => g().go('home'), { title: '自分の家' }), 'town'],
  ['go-warp', '丸い窓', '.k-warp', () => travel('warp', () => g().open(null))],
  ['go-lock', '門扉', '.k-lock', () => travel('lock', () => g().open(null))],
]);
add('コレクションと設定', [
  ['items', 'コレクション（全部）', '.items', open({ kind: 'items' }), 'island', 'items'],
  ['items-none', 'コレクション（なにもない）', '.items', (k) => { k.borrow(() => ({ items: [], bits: 0 })); g().open({ kind: 'items' }); }],
  ['settings', '設定', '.page .switch', open({ kind: 'settings' }), 'island', 'settings'],
  ['settings-del', '記録を消す確認', '.danger', async (k) => { g().open({ kind: 'settings' }); await k.tap('記録を消す'); }],
  ['policy', '利用のきまりとプライバシー', '.page', open({ kind: 'policy' }), 'island', 'policy'],
  ['about', '大人の方へ', '.page', open({ kind: 'about' }), 'island', 'about'],
  ['rest', '休むきっかけのお知らせ', '.toast', (k) => k.over('rest')],
  ['sorry', '不具合のときの画面', '.sorry', (k) => k.over('sorry')],
]);
export const SCREENS: readonly Screen[] = list;

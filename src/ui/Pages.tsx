import { useState } from 'react';
import { ITEMS, PRICE, RARITY } from '../content/items';
import { PLACES } from '../content/places';
import { phaseName, toPhaseUp } from '../engine/run';
import { useGame, type Look } from '../store';
import { EXTRAS, HAIRS } from '../world/person';
import { play } from './sound';

export function Title() {
  const { save, open } = useGame();
  return (
    <div className="title">
      <div>
        <h1>FUTURE<br />HACK<br />ISLAND</h1>
        <p className="sub">眠っている島を、起こせ。</p>
        <button className="main big" autoFocus onClick={() => { play('restore'); open(save.started ? null : { kind: 'avatar' }); }}>{save.started ? '続きから' : 'はじめる'}</button>
        <p className="fine">開発中の版です。記録は、この端末の中だけに残ります。</p>
      </div>
    </div>
  );
}

const OPTIONS: { key: keyof Look; label: string; color: boolean; items: string[]; names?: Record<string, string> }[] = [
  { key: 'skin', label: '肌', color: true, items: ['#f8dcc4', '#f0c7a0', '#d9a47c', '#a9744f', '#75492f'] },
  { key: 'hair', label: '髪型', color: false, items: HAIRS, names: { short: 'ショート', bob: 'ボブ', long: 'ロング', bun: 'おだんご', curly: 'カール', spiky: 'スパイキー' } },
  { key: 'hairColor', label: '髪の色', color: true, items: ['#2f2622', '#6b4430', '#b5542e', '#d8b26a', '#8d8f98', '#4b5fb5'] },
  { key: 'top', label: '上の服', color: true, items: ['#f2f4f8', '#26344f', '#f2674a', '#22b08a', '#f2c14e', '#8b6cf0'] },
  { key: 'bottom', label: '下の服', color: true, items: ['#2b3a55', '#3c3c44', '#6b5844', '#8a93a8', '#5a4668'] },
];
const EXTRA_NAMES: Record<string, string> = { none: 'なし', glasses: 'めがね', cap: 'キャップ', beret: 'ベレー帽', scarf: 'マフラー', headphones: 'ヘッドホン' };
export function Avatar() {
  const { save, patch, open } = useGame();
  const set = (p: Partial<Look>) => patch((s) => ({ look: { ...s.look, ...p } }));
  const random = () => set(Object.fromEntries(OPTIONS.map((o) => [o.key, o.items[Math.floor(Math.random() * o.items.length)]!])));
  const own = (kind: string) => ITEMS.filter((i) => i.kind === kind && save.items.includes(i.id));
  return (
    <section className="sheet avatar" aria-label="身じたく">
      <h2>{save.started ? '身じたく' : '島での姿を決める'}</h2>
      <label className="field">呼び名（なくてもよい。この端末の外には出ません）<input maxLength={10} value={save.nickname} onChange={(e) => patch(() => ({ nickname: e.target.value }))} autoComplete="off" /></label>
      {OPTIONS.map((o) => (
        <fieldset className="pick" key={o.key}>
          <legend>{o.label}</legend>
          <div className="pick-row">{o.items.map((v, i) => (
            <button key={v} className={o.color ? 'swatch' : 'opt'} style={o.color ? { background: v } : undefined} aria-label={o.color ? `${o.label} ${i + 1}` : undefined} aria-pressed={save.look[o.key] === v} onClick={() => set({ [o.key]: v })}>{o.names?.[v]}</button>
          ))}</div>
        </fieldset>
      ))}
      <fieldset className="pick"><legend>身につけるもの</legend><div className="pick-row">
        {EXTRAS.map((v) => <button key={v} className="opt" aria-pressed={save.look.extra === v} onClick={() => set({ extra: v })}>{EXTRA_NAMES[v]}</button>)}
        {own('wear').map((v) => <button key={v.id} className={`opt r${v.rarity}`} aria-pressed={save.look.extra === v.id} onClick={() => set({ extra: v.id })}>{v.name}</button>)}
      </div></fieldset>
      {own('trail').length > 0 && (
        <fieldset className="pick"><legend>足あと</legend><div className="pick-row">
          <button className="opt" aria-pressed={save.trail === 'none'} onClick={() => patch(() => ({ trail: 'none' }))}>なし</button>
          {own('trail').map((v) => <button key={v.id} className={`opt r${v.rarity}`} aria-pressed={save.trail === v.id} onClick={() => patch(() => ({ trail: v.id }))}>{v.name}</button>)}
        </div></fieldset>
      )}
      <footer><button className="main" onClick={() => { patch(() => ({ started: true })); open(null); }}>{save.started ? 'これでいく' : '島に上がる'}</button><button className="ghost" onClick={random}>おまかせ</button></footer>
    </section>
  );
}

/** 島の全体図。3Dの島そのものを上から見せ、行った場所だけ名前が分かる */
export function MapView() {
  const { save, open } = useGame();
  const go = (warp: (typeof PLACES)[number]['id'] | 'guide') => { play('tap'); useGame.setState({ warp }); open(null); };
  const hidden = PLACES.filter((p) => !save.found[p.id]).length;
  return (
    <>
      <header className="map-top"><p>{hidden ? `霧の中に、まだ見ていない場所が ${hidden}つ` : '島のすべての場所が見えた'}</p><button onClick={() => open(null)}>閉じる</button></header>
      <nav className="map-list" aria-label="行ける場所">
        <button onClick={() => go('guide')}><b>広場</b><small>レオナ・ダビ</small></button>
        {PLACES.filter((p) => save.found[p.id]).map((p) => {
          const b = toPhaseUp(p.id, save.places[p.id], save.first);
          return <button key={p.id} style={{ '--c': p.color } as React.CSSProperties} onClick={() => go(p.id)}><b>{p.name}</b><small>{save.booted[p.id] ? `${phaseName(save.places[p.id].phase)}${b ? `・あと${b.total - b.done}` : ''}` : '眠っている'}</small></button>;
        })}
      </nav>
    </>
  );
}

const KIND = { wear: '身につける', trail: '足あと', plaza: '広場と町' } as const;
export function Items() {
  const { save, buy } = useGame();
  return (
    <Page title="コレクション">
      <section className="stats">
        <p><small>ビット</small><b>{save.bits}</b></p><p><small>最高連鎖</small><b>{save.best}</b></p><p><small>クリア</small><b>{save.clears}</b></p><p><small>集めた数</small><b>{save.items.length}<span>/{ITEMS.length}</span></b></p>
      </section>
      <p className="fine">クリアのたびに、カプセルから1つ出ます。同じものは出ません。待ちきれないときは、ビットで選んで手に入れられます。集めたものは、マイタウンにも飾れます。</p>
      <ul className="items">
        {ITEMS.map((i) => {
          const own = save.items.includes(i.id), price = PRICE[i.rarity];
          return (
            <li key={i.id} className={`${own ? 'own' : ''} r${i.rarity}`}>
              <small>{RARITY[i.rarity]}・{KIND[i.kind]}</small>
              <b>{i.name}</b>
              {own ? <em>手に入れた</em> : <button disabled={save.bits < price} onClick={() => buy(i.id) && play(i.rarity === 'L' ? 'legend' : 'open')}>{price} ビット</button>}
            </li>
          );
        })}
      </ul>
    </Page>
  );
}

export function Settings() {
  const { save, patch, reset, open } = useGame();
  const [sure, setSure] = useState(false);
  const set = (p: Partial<typeof save.settings>) => patch((s) => ({ settings: { ...s.settings, ...p } }));
  const sw = (key: 'sound' | 'music' | 'restNotice' | 'calm', label: string) => <label className="switch"><input type="checkbox" checked={save.settings[key]} onChange={(e) => set({ [key]: e.target.checked })} />{label}</label>;
  return (
    <Page title="設定">
      {sw('sound', '効果音')}
      {sw('music', '音楽')}
      <label className="switch"><input type="checkbox" checked={save.settings.quality === 'high'} onChange={(e) => set({ quality: e.target.checked ? 'high' : 'low' })} />きれいな影（動きが重いときは切る）</label>
      {sw('calm', '演出をひかえめに（光や紙ふぶきを減らす）')}
      {sw('restNotice', '25分ごとと22時以降に、休むきっかけを知らせる')}
      <button onClick={() => open({ kind: 'about' })}>大人の方へ</button>
      <h3>記録</h3>
      <p>記録はこのブラウザの中だけにあり、どこにも送っていません。</p>
      {sure ? <div className="row"><button className="danger" onClick={reset}>すべて消して最初から</button><button className="ghost" onClick={() => setSure(false)}>やめる</button></div> : <button onClick={() => setSure(true)}>記録を消す</button>}
    </Page>
  );
}

export function Page({ title, back = '島に戻る', children }: { title: string; back?: string; children: React.ReactNode }) {
  const open = useGame((s) => s.open);
  return (
    <div className="full" role="dialog" aria-label={title}>
      <header className="bar"><span>{title}</span><button className="ghost" autoFocus onClick={() => open(null)}>{back}</button></header>
      <div className="page">{children}</div>
    </div>
  );
}

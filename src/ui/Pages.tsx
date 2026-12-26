import { useRef, useState } from 'react';
import { dye, pigment } from '../content/build';
import { ITEMS, PRICE, RARITY } from '../content/items';
import { PLACES } from '../content/places';
import { phaseName, toPhaseUp } from '../engine/run';
import { STALLS } from '../engine/town';
import { useGame, type Look } from '../store';
import { fishAt, spotOf } from '../world/town';
import { EXTRAS, HAIR_COLORS, HAIRS, PANTS, SHIRTS, SKINS } from '../content/looks';
import { download, unpack } from './backup';
import { Face } from './Face';
import { Pic } from './Pic';
import { travel } from './Scene';
import { play } from './sound';

export function Title() {
  const { save, open } = useGame();
  return (
    <div className="title">
      <div>
        <h1>FUTURE<br />HACK<br />ISLAND</h1>
        <p className="sub">眠っている島を、起こせ。</p>
        <button className="main big" autoFocus onClick={() => { play('restore'); void navigator.storage?.persist?.().catch(() => false); travel('warp', () => open(save.started ? null : { kind: 'avatar' }), { title: save.started ? 'おかえり' : '' }); }}>{save.started ? '続きから' : 'はじめる'}</button>
        <p className="fine">ベータ版。無料。記録は、この端末の中だけに残ります。</p>
        <p className="links"><button onClick={() => open({ kind: 'policy' })}>利用のきまりとプライバシー</button><button onClick={() => open({ kind: 'about' })}>大人の方へ</button></p>
      </div>
    </div>
  );
}

const OPTIONS: { key: keyof Look; label: string; color: boolean; items: string[]; names?: Record<string, string> }[] = [
  { key: 'skin', label: '肌', color: true, items: SKINS },
  { key: 'hair', label: '髪型', color: false, items: HAIRS, names: { short: 'ショート', bob: 'ボブ', long: 'ロング', bun: 'おだんご', curly: 'カール', spiky: 'スパイキー' } },
  { key: 'hairColor', label: '髪の色', color: true, items: HAIR_COLORS },
  { key: 'top', label: '上の服', color: true, items: SHIRTS },
  { key: 'bottom', label: '下の服', color: true, items: PANTS },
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
            <button key={v} className={o.color ? 'swatch' : 'opt'} style={o.color ? { background: pigment(v) } : undefined} aria-label={o.color ? `${o.label} ${i + 1}` : undefined} aria-pressed={save.look[o.key] === v} onClick={() => set({ [o.key]: v })}>{o.names?.[v]}</button>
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
  const { save, open, where, panel } = useGame();
  const all = where === 'island' || (panel?.kind === 'map' && panel.of === 'all');
  const flip = where === 'town' && <button onClick={() => { play('tap'); open({ kind: 'map', of: all ? 'town' : 'all' }); }}>{all ? '町だけ見る' : '島も見る'}</button>;
  const top = (text: string) => <header className="map-top"><p>{text}</p><span>{flip}<button onClick={() => open(null)}>閉じる</button></span></header>;
  if (!all) return <TownMap top={top(`${save.town.name || 'マイタウン'}のいま`)} />;
  const go = (warp: (typeof PLACES)[number]['id'] | 'guide') => travel('warp', () => { useGame.setState({ warp }); open(null); });
  const hidden = PLACES.filter((p) => !save.found[p.id]).length, left = PLACES.filter((p) => !save.booted[p.id]).length;
  return (
    <>
      {top(left ? `装置があと${left}つ動くと、橋がかかる` : hidden ? `霧の中に、まだ見ていない場所が ${hidden}つ` : '島と町が橋でつながった')}
      <nav className="map-list" aria-label="行ける場所">
        <button className="to-town" onClick={() => (where === 'town' ? open(null) : travel('boat', () => useGame.getState().go('town'), { title: save.town.name || 'マイタウン' }))}><b>{save.town.name || 'マイタウン'}</b><small>{where === 'town' ? 'いまいる所' : left ? '舟で行ける' : '舟でも、歩いても行ける'}</small></button>
        <button onClick={() => go('guide')}><b>広場</b><small>レオナ・ダビ</small></button>
        {PLACES.filter((p) => save.found[p.id]).map((p) => {
          const b = toPhaseUp(p.id, save.places[p.id], save.first);
          return <button key={p.id} style={{ '--c': dye(p.color) } as React.CSSProperties} onClick={() => go(p.id)}><b>{p.name}</b><small>{save.booted[p.id] ? `${phaseName(save.places[p.id].phase)}${b ? `・あと${b.total - b.done}` : ''}` : '眠っている'}</small></button>;
        })}
      </nav>
    </>
  );
}
/** 町を真上から見たマップ。写っているのは、いまの町そのもの */
function TownMap({ top }: { top: React.ReactNode }) {
  const { save, stand } = useGame(), t = save.town, home = t.town.find((p) => p.id === 'home')!, spot = spotOf(t), a = (home.r * Math.PI) / 2;
  const to = (x: number, z: number, ry?: number) => () => travel('warp', () => stand(x, z, ry));
  const built = t.town.filter((p) => p.id === 'house').length;
  return (
    <>
      {top}
      <nav className="map-list" aria-label="町の中で行ける場所">
        <button onClick={to(home.x + Math.sin(a) * 2.3, home.z + Math.cos(a) * 2.3)}><b>自分の家</b><small>建物 {built + 1}・置いたもの {t.town.length - built - 1}</small></button>
        <button style={{ '--c': dye('#f2674a') } as React.CSSProperties} onClick={to(STALLS.shop[0], STALLS.shop[1] + 1.6)}><b>ショップ</b><small>買う・持ちこむ</small></button>
        <button style={{ '--c': dye('#22b08a') } as React.CSSProperties} onClick={to(STALLS.swap[0], STALLS.swap[1] + 1.6)}><b>交換所</b><small>品物を替える</small></button>
        {spot && <button style={{ '--c': dye('#3f7fd6') } as React.CSSProperties} onClick={() => { const [x, z, r] = fishAt(spot); travel('warp', () => stand(x - Math.sin(r) * 1.1, z - Math.cos(r) * 1.1, r)); }}><b>釣りスポット</b><small>エサ {save.fish.bait}</small></button>}
        <button style={{ '--c': dye('#3f7fd6') } as React.CSSProperties} onClick={to(0, 10)}><b>舟着き場</b><small>島へ戻る舟</small></button>
        {save.bridge && <button style={{ '--c': dye('#7d5636') } as React.CSSProperties} onClick={to(0, -10.6)}><b>橋</b><small>島まで歩く</small></button>}
      </nav>
    </>
  );
}

const KIND = { wear: '身につける', trail: '足あと', plaza: '広場と町' } as const;
/** 足あとの絵。くつの跡のまわりに、残るものを散らす */
const STEPS: Record<string, [string[], string]> = { petal: [['#d995a4', '#e8bcc4'], 'M0-5Q4-1 0 5Q-4-1 0-5z'], bubble: [['#7fb0ba', '#b9d6d6'], 'M4 0A4 4 0 1 1-4 0 4 4 0 1 1 4 0zM2.600 0A2.600 2.600 0 1 0-2.600 0 2.600 2.600 0 1 0 2.600 0z'], spark: [['#c8643a', '#d9a23f'], 'M0-6L1.300-1.300 5 0 1.300 1.300 0 6-1.300 1.300-5 0-1.300-1.300z'], aurora: [['#5f9e8a', '#7d6aa0', '#5b8bb0'], 'M-2-7Q3-3 0 1T2 8L-1 6Q-4 2-2-1T-2-7z'] };
const Steps = ({ id }: { id: string }) => <svg className="steps" viewBox="0 0 76 76" width="76" height="76" aria-hidden="true">{[[24, 60, 10], [44, 40, 22], [30, 18, 4]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} fill="#6a5f50" opacity={0.4 + i * 0.2}><ellipse cy="-4" rx="4.500" ry="6.500" /><ellipse cy="6.500" rx="3.400" ry="3" /></g>)}{Array.from({ length: 9 }, (_, i) => <path key={i} d={STEPS[id]?.[1]} fill={STEPS[id]?.[0][i % STEPS[id]![0].length]} transform={`translate(${16 + ((i * 29) % 47)} ${66 - i * 6.700}) rotate(${i * 47}) scale(${0.8 + (i % 3) * 0.25})`} />)}</svg>;
export function Items() {
  const { save, buy } = useGame();
  return (
    <Page title="コレクション">
      <section className="stats">
        <p><small>ビット</small><b>{save.bits}</b></p><p><small>最高連鎖</small><b>{save.best}</b></p><p><small>クリア</small><b>{save.clears}</b></p><p><small>集めた数</small><b>{save.items.length}<span>/{ITEMS.length}</span></b></p>
      </section>
      <p className="fine">クリアのたびに、宝箱から1つ出ます。同じものは出ません。待ちきれないときは、ビットで選んで手に入れられます。集めたものは、マイタウンにも飾れます。</p>
      <ul className="items">
        {ITEMS.map((i) => {
          const own = save.items.includes(i.id), price = PRICE[i.rarity];
          return (
            <li key={i.id} className={`${own ? 'own' : ''} r${i.rarity}`}>
              <small>{RARITY[i.rarity]}・{KIND[i.kind]}</small>
              {i.kind === 'trail' ? <Steps id={i.id} /> : i.kind === 'wear' ? <Face look={{ ...save.look, extra: i.id }} size={76} /> : <Pic id={i.id} />}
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
      <Backup />
      <section className="box"><h3>ホーム画面に置く</h3><p>アプリのように全画面で遊べる。<b>iPhone・iPad</b>：Safari の共有ボタン →「ホーム画面に追加」。<b>Android</b>：Chrome のメニュー →「ホーム画面に追加」。</p><p className="fine">iPhone・iPad では、ホーム画面から開くと記録が別になります。先に「ファイルに保存」をして、ホーム画面のほうで読みこんでください。</p></section>
      <div className="row"><button onClick={() => open({ kind: 'policy' })}>利用のきまりとプライバシー</button><button onClick={() => open({ kind: 'about' })}>大人の方へ</button></div>
      <h3>記録を消す</h3>
      <p>フレンドと町もふくめて、すべて消えます。元には戻せません。</p>
      {sure ? <div className="row"><button className="danger" onClick={reset}>すべて消して最初から</button><button className="ghost" onClick={() => setSure(false)}>やめる</button></div> : <button onClick={() => setSure(true)}>記録を消す</button>}
    </Page>
  );
}

/** 記録をファイルに書き出す・読みもどす */
function Backup() {
  const { save, patch } = useGame();
  const [got, setGot] = useState<typeof save | null>(null), [note, setNote] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const read = async (f: File | undefined) => {
    if (!f) return;
    const s = f.size < 5_000_000 ? unpack(await f.text()) : null;
    setGot(s);
    setNote(s ? '' : 'このゲームの記録ファイルではないか、こわれている。');
    play(s ? 'tap' : 'ng');
  };
  return (
    <section className="box">
      <h3>記録の引きつぎ</h3>
      <p>記録はこのブラウザの中だけにあり、機種を変えたり、ブラウザの履歴を消したり、長く開かなかったりすると、消えることがあります。ときどきファイルに保存しておくと、元に戻せます。</p>
      <div className="row">
        <button className="main" onClick={() => { download(save); play('coin'); patch(() => ({ kept: Date.now() })); setNote('保存した。なくさない場所に置こう。'); }}>ファイルに保存</button>
        <button onClick={() => file.current?.click()}>ファイルから読みこむ</button>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label="記録ファイル" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {save.kept > 0 && <p className="fine">最後に保存した日：{new Date(save.kept).toLocaleDateString('ja-JP')}</p>}
      <p role="status">{note}</p>
      {got && (
        <>
          <p>読みこむ記録：<b>クリア {got.clears}・{got.bits}ビット・戦利品 {got.items.length}・フレンド {got.friends.length}</b><br />今の記録（クリア {save.clears}・{save.bits}ビット・戦利品 {save.items.length}・フレンド {save.friends.length}）は、置きかわって消えます。</p>
          <div className="row"><button className="danger" onClick={() => { patch(() => got); play('restore'); setGot(null); setNote('読みこんだ。続きから遊べる。'); }}>置きかえる</button><button className="ghost" onClick={() => setGot(null)}>やめる</button></div>
        </>
      )}
      <p className="fine">ファイルには、呼び名、進み方、フレンドの町が入ります。人には渡さないでください。</p>
    </section>
  );
}

export function Page({ title, back = '島に戻る', children }: { title: string; back?: string; children: React.ReactNode }) {
  const fresh = useGame((s) => !s.save.started), show = useGame((s) => s.open);
  // まだ始めていない人は、タイトルへ戻す
  const open = (p: null) => show(fresh ? { kind: 'title' } : p);
  return (
    <div className="full" role="dialog" aria-label={title}>
      <header className="bar"><span>{title}</span><button className="ghost" autoFocus onClick={() => open(null)}>{fresh ? 'タイトルに戻る' : back}</button></header>
      <div className="page">{children}</div>
    </div>
  );
}

// マイタウンの画面。町のボタン、つくる画面、建物のデザイン、ショップ、交換所
import { useRef, useState } from 'react';
import { pigment } from '../content/build';
import { ALL, DECOS, FLOORING, good, GOODS, nameOf, isCollection, isGold, ROOFS, SHAPES, SPOT, TOPS, WALLPAPER, WALLS, type Design } from '../content/goods';
import { canBuy, design, find, HOUSES, LIMIT, owned, priceOf, spare, swappable, tint, tintOf } from '../engine/town';
import { useGame, type Door } from '../store';
import { control } from '../world/control';
import { BAIT, GOLD_PRICE, mendPrice } from '../engine/fish';
import { Page } from './Pages';
import { pay } from './pay';
import { Pic } from './Pic';
import { travel } from './Scene';
import { play } from './sound';

export const DOORS: Record<Door, string> = { boat: '舟でマイタウンへ', back: '舟で島へ戻る', shop: 'ショップを見る', swap: '交換所を見る', home: '家に入る', exit: '外に出る', fish: '釣りをする' };
export function enterDoor(d: Door): void {
  const g = useGame.getState();
  if (g.shift) return;
  const mine = g.save.town.name || 'マイタウン';
  if (d === 'shop' || d === 'swap' || d === 'fish') { play('tap'); g.open({ kind: d }); }
  else if (d === 'back' && g.guest) travel('boat', g.leave, { title: mine, sub: 'おかえり' });
  else if (d === 'back') travel('boat', () => g.go('island'), { title: '島', sub: 'FUTURE HACK ISLAND' });
  else if (d === 'boat') travel('boat', () => g.go('town'), { title: mine });
  else travel('door', () => g.go(d === 'home' ? 'home' : 'town'), { title: d === 'exit' ? '' : g.guest ? '友達の家' : '自分の家' });
}

export function TownHud() {
  const { save, where, open, town } = useGame();
  const [name, setName] = useState('');
  const edit = () => { play('tap'); useGame.setState({ sel: null }); open({ kind: 'edit' }); };
  return (
    <>
      <div className="status"><p className="wallet"><i />{save.bits}<span className="sr">ビット</span></p></div>
      <nav className="menu">
        <button className="hot" onClick={edit}>{where === 'town' ? '町をつくる' : '模様替え'}</button>
        <button onClick={() => enterDoor(where === 'town' ? 'home' : 'exit')}>{where === 'town' ? '家に入る' : '外に出る'}</button>
        {where === 'town' && <button onClick={() => { play('tap'); open({ kind: 'map' }); }}>マップ</button>}
        {where === 'town' && <button onClick={() => { play('tap'); open({ kind: 'friends' }); }}>フレンド</button>}
        <button onClick={() => { play('tap'); open({ kind: 'profile' }); }}>プロフィール</button>
        <button onClick={() => enterDoor('back')}>島へ戻る</button>
      </nav>
      {!save.town.seen && where === 'town' && (
        <form className="welcome" onSubmit={(e) => { e.preventDefault(); town((t) => ({ ...t, name: name.trim(), seen: true })); edit(); }}>
          <h2>ここは、あなたの町。</h2>
          <p>建物も、道も、家の中も、好きな形にできる。集めたコレクションも、ここに飾れる。</p>
          <label className="field">町の名前（あとで変えられる。この端末の外には出ません）<input maxLength={10} value={name} onChange={(e) => setName(e.target.value)} placeholder="マイタウン" autoComplete="off" /></label>
          <button className="main">町をつくりはじめる</button>
        </form>
      )}
    </>
  );
}

type Tab = 'goods' | 'treasure' | 'look';
/** 置く・動かす・色を変える */
export function Edit() {
  const { save, where, sel, tight, open, town, putDown, rotate, stow, burst } = useGame();
  const [tab, setTab] = useState<Tab>('goods');
  const [note, setNote] = useState('');
  if (where === 'island') return null;
  const t = save.town, p = find(t, where, sel), g = p && good(p.id);
  const can = (id: string) => { const w = id === 'house' ? 'town' : good(id)!.where; return w === 'both' || w === where; };
  const list = ['house', ...ALL.map((x) => x.id)].filter((id) => can(id) && (tab === 'treasure') === isCollection(id) && spare(t, save, id) > 0);
  const add = (id: string) => {
    if (!putDown(id)) {
      play('ng');
      setNote(t[where].length >= LIMIT[where] ? `ここに置けるのは ${LIMIT[where]}個まで。` : '置ける場所がない。何かを動かすか、しまおう。');
      return;
    }
    setNote('');
    play({ combo: 2 });
    const s = useGame.getState(), q = find(s.save.town, where, s.sel)!;
    if (!save.settings.calm) burst([q.x, 0.8, q.z], 0.34, '#ffd84d');
  };
  const act = (f: () => boolean) => () => { const ok = f(); play(ok ? 'tap' : 'ng'); useGame.setState({ tight: !ok }); };
  const close = () => { play('tap'); useGame.setState({ sel: null }); open(null); };
  return (
    <section className="tray" aria-label={where === 'town' ? '町をつくる' : '模様替え'}>
      <header>
        {p ? <b>{nameOf(p.id)}</b> : (
          <div className="tabs" role="group" aria-label="種類">
            {([['goods', '持ちもの'], ['treasure', 'コレクション'], ['look', where === 'town' ? '町の名前' : '壁と床']] as [Tab, string][]).map(([k, v]) => <button key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setNote(''); }}>{v}</button>)}
          </div>
        )}
        <button className="main" onClick={p ? () => { play('tap'); useGame.setState({ sel: null }); } : close}>{p ? '決定' : 'できた'}</button>
      </header>
      {p ? (
        <>
          <p className="fine" role="status">{tight ? 'そこには入らない。もう少し広い所を押そう。' : '行き先の地面を押すと動く。'}</p>
          <div className="row">
            <button onClick={act(rotate)}>回す</button>
            {p.d && <button onClick={() => { play('tap'); open({ kind: 'design', u: p.u }); }}>デザインを変える</button>}
            {p.id !== 'home' && <button onClick={act(stow)}>しまう</button>}
          </div>
          {g && g.tints.length > 1 && !isCollection(p.id) && <div className="row" role="group" aria-label="色">{g.tints.map((c, i) => <button key={c} className="swatch" style={{ background: pigment(c) }} aria-label={`色 ${i + 1}`} aria-pressed={p.c === i} onClick={() => { play('tap'); town((x) => tint(x, where, p.u, i)); }} />)}</div>}
        </>
      ) : tab === 'look' ? (
        where === 'town'
          ? <label className="field">町の名前（この端末の外には出ません）<input maxLength={10} value={t.name} placeholder="マイタウン" onChange={(e) => town((x) => ({ ...x, name: e.target.value }))} autoComplete="off" /></label>
          : <>{([['壁', 'wall', WALLPAPER], ['床', 'floor', FLOORING]] as const).map(([label, key, cs]) => <div key={key} className="row paint" role="group" aria-label={label}><b>{label}</b>{cs.map((c, i) => <button key={c} className="swatch" style={{ background: pigment(c) }} aria-label={`${label} ${i + 1}`} aria-pressed={t[key] === i} onClick={() => { play('tap'); town((x) => ({ ...x, [key]: i })); }} />)}</div>)}</>
      ) : (
        <>
          <p className="fine" role="status">{note || (where === 'town' ? '選ぶと町に出る。置いてあるものは、押すと動かせる。なぞると見る場所が変わる。' : '選ぶと部屋に出る。置いてあるものは、押すと動かせる。')}</p>
          <ul className="shelf">
            {list.map((id) => <li key={id}><button onClick={() => add(id)}><Pic id={id} c={id.startsWith('trophy') ? tintOf({ id, c: 0 }, save) : undefined} /><span>{nameOf(id)}</span>{spare(t, save, id) > 1 && <em>{spare(t, save, id)}</em>}</button></li>)}
            {tab === 'goods' && <li><button className="more" onClick={() => { play('tap'); open({ kind: 'shop' }); }}><b>＋</b><span>ショップ</span></button></li>}
          </ul>
          {!list.length && tab === 'treasure' && <p>{where === 'home' ? 'ここに飾れるコレクションは、まだ手もとにない。' : 'まだ手もとにない。'}島で CLEAR すると、宝箱から出てくる。PHASE UP すると、記念碑が手に入る。</p>}
        </>
      )}
    </section>
  );
}

export function DesignPanel({ u }: { u: number }) {
  const { save, town, open } = useGame();
  const d = find(save.town, 'town', u)?.d;
  if (!d) return null;
  const set = (f: Partial<Design>) => { play('tap'); town((t) => design(t, u, f)); };
  const any = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!;
  const names = (label: string, key: 'shape' | 'roof' | 'deco', o: Record<string, string>) => (
    <fieldset className="pick"><legend>{label}</legend><div className="pick-row">{Object.entries(o).map(([k, v]) => <button key={k} className="opt" aria-pressed={d[key] === k} onClick={() => set({ [key]: k })}>{v}</button>)}</div></fieldset>
  );
  const colors = (label: string, key: 'wall' | 'top' | 'door', cs: string[]) => (
    <fieldset className="pick"><legend>{label}</legend><div className="pick-row">{cs.map((c, i) => <button key={c} className="swatch" style={{ background: pigment(c) }} aria-label={`${label} ${i + 1}`} aria-pressed={d[key] === c} onClick={() => set({ [key]: c })} />)}</div></fieldset>
  );
  return (
    <section className="sheet" aria-label="建物のデザイン">
      <h2>建物のデザイン</h2>
      {names('形', 'shape', SHAPES)}
      <fieldset className="pick"><legend>高さ</legend><div className="pick-row">{[1, 2, 3].map((n) => <button key={n} className="opt" aria-pressed={d.floors === n} onClick={() => set({ floors: n })}>{n}階</button>)}</div></fieldset>
      {names('屋根', 'roof', ROOFS)}
      {names('飾り', 'deco', DECOS)}
      {colors('壁の色', 'wall', WALLS)}
      {colors('屋根の色', 'top', TOPS)}
      {colors('扉の色', 'door', TOPS)}
      <footer>
        <button className="main" onClick={() => { play('restore'); open({ kind: 'edit' }); }}>これでいく</button>
        <button className="ghost" onClick={() => set({ shape: any(Object.keys(SHAPES)), roof: any(Object.keys(ROOFS)), deco: any(Object.keys(DECOS)), floors: any([1, 2, 3]), wall: any(WALLS), top: any(TOPS), door: any(TOPS) })}>おまかせ</button>
      </footer>
    </section>
  );
}

const back = (w: string) => (w === 'home' ? '部屋に戻る' : '町に戻る');
export function Shop() {
  const { save, where, buyGood } = useGame();
  const [w, setW] = useState<'town' | 'home' | 'bring'>(where === 'home' ? 'home' : 'town');
  const junk = Object.entries(save.fish.junk).filter(([, n]) => n > 0), golds = Object.keys(save.town.own).filter((id) => isGold(id) && owned(save.town, save, id) > 0), count = junk.reduce((s, [, n]) => s + n, 0) + golds.length;
  const [got, setGot] = useState('');
  // 演出の間だけ、まだ流れ出ていない分を財布に足して見せる
  const [flow, setFlow] = useState(0);
  const purse = useRef<HTMLParagraphElement>(null);
  const list = [...(w === 'town' ? ['house'] : []), ...GOODS.filter((g) => g.where === w).map((g) => g.id)];
  return (
    <Page title="ショップ" back={back(where)}>
      <div className="shop-top">
        <div className="tabs" role="group" aria-label="売り場">{([['town', '町のもの'], ['home', '家の中のもの'], ['bring', '持ちこみ']] as const).map(([k, v]) => <button key={k} aria-pressed={w === k} onClick={() => { play('tap'); setW(k); setGot(''); }}>{v}{k === 'bring' && count > 0 && <em>{count}</em>}</button>)}</div>
        <p ref={purse} className={`wallet ${flow ? 'pour' : ''}`}><i />{save.bits + flow}<span className="sr">ビット</span></p>
      </div>
      {w === 'bring' && <Bring say={got} junk={junk} golds={golds} onMend={(id, li) => { if (useGame.getState().mend(id)) { pay(purse.current!, li, mendPrice(id), (d) => setFlow((v) => v + d)); setGot(`${nameOf(id)}が、新品になった。`); } }} onSell={(id) => { if (useGame.getState().sellGold(id)) { play('legend'); setGot(`${nameOf(id)}を売って、${GOLD_PRICE}ビット受け取った。`); } }} />}
      {w !== 'bring' && <><p className="fine" role="status">{got ? `${got}を手に入れた。「${w === 'town' ? '町をつくる' : '模様替え'}」で置ける。` : '同じものを、いくつでも持てる。色は、置いてから変えられる。'}</p>
      <ul className="goods">
        {list.map((id) => {
          const n = owned(save.town, save, id), full = id === 'house' && n >= HOUSES - 1;
          return (
            <li key={id}>
              <Pic id={id} />
              <b>{nameOf(id)}</b>
              <small>{id === 'house' ? '形も色も自分で決める' : id === SPOT && !n ? `町で釣りができる。エサ${BAIT.start}つきで、1つだけ` : n ? `持っている数 ${n}` : ' '}</small>
              <button disabled={!canBuy(save.town, save.bits, id)} aria-label={`${nameOf(id)}を ${priceOf(id)}ビットで手に入れる`} onClick={(e) => { const li = e.currentTarget.closest('li')!; if (buyGood(id)) { pay(purse.current!, li, priceOf(id), (d) => setFlow((v) => v + d)); setGot(nameOf(id)); } }}>{id === SPOT && n ? '手に入れた' : full ? 'これ以上は建てられない' : <><i />{priceOf(id)}</>}</button>
            </li>
          );
        })}
      </ul></>}
    </Page>
  );
}
/** 釣ったものを直す・黄金の品を売る */
function Bring({ say, junk, golds, onMend, onSell }: { say: string; junk: [string, number][]; golds: string[]; onMend: (id: string, li: HTMLElement) => void; onSell: (id: string) => void }) {
  const save = useGame((s) => s.save), [ask, setAsk] = useState('');
  return (
    <>
      <p className="fine" role="status">{say || '釣ったものを持ってくると、半額で新品と取りかえる。黄金の品は、どれでも同じ値段で買い取る。'}</p>
      {!junk.length && !golds.length && <p>{save.town.own[SPOT] ? '持ちこめるものは、まだない。釣りスポットで釣ってみよう。' : '持ちこめるものは、まだない。「町のもの」にある釣りスポットを置くと、釣りができる。'}</p>}
      {golds.length > 0 && <><h3>黄金の品</h3><ul className="goods">{golds.map((id) => {
        const free = spare(save.town, save, id) > 0;
        return <li key={id} className="gilt"><Pic id={id} /><b>{nameOf(id)}</b><small>{free ? '売ると、手もとからなくなる' : 'しまうと、売れるようになる'}</small><button disabled={!free} onClick={() => (ask === id ? (setAsk(''), onSell(id)) : (play('tap'), setAsk(id)))}>{ask === id ? '本当に売る' : <>売る<i />{GOLD_PRICE}</>}</button></li>;
      })}</ul></>}
      {junk.length > 0 && <><h3>釣ったもの</h3><ul className="goods">{junk.map(([id, n]) => (
        <li key={id}><Pic id={id} raw /><b>{id === 'boots' ? '長靴' : `こわれた${nameOf(id)}`}</b><small>{n}つ・直すと「{nameOf(id)}」</small><button disabled={save.bits < mendPrice(id)} aria-label={`${nameOf(id)}を ${mendPrice(id)}ビットで新品にする`} onClick={(e) => onMend(id, e.currentTarget.closest('li')!)}>新品に<i />{mendPrice(id)}</button></li>
      ))}</ul></>}
    </>
  );
}

export function Swap() {
  const { save, where, swapGood } = useGame();
  const [give, setGive] = useState<string | null>(null);
  const [done, setDone] = useState('');
  const mine = GOODS.filter((g) => spare(save.town, save, g.id) > 0);
  const from = mine.find((g) => g.id === give);
  return (
    <Page title="交換所" back={back(where)}>
      <p>使っていないものを1つ出すと、同じか、それより安いものと交換できる。</p>
      <h3>出すもの</h3>
      {mine.length ? <ul className="shelf wrap">{mine.map((g) => <li key={g.id}><button aria-pressed={from?.id === g.id} onClick={() => { play('tap'); setGive(g.id); setDone(''); }}><Pic id={g.id} /><span>{g.name}</span><em>{spare(save.town, save, g.id)}</em></button></li>)}</ul> : <p className="fine">手もとにあるものは、全部置いてある。しまうと、ここに出せる。</p>}
      <p role="status"><b>{done}</b></p>
      {from && (
        <>
          <h3>{from.name}と交換できるもの</h3>
          <ul className="shelf wrap">{GOODS.filter((g) => swappable(from.id, g.id)).map((g) => <li key={g.id}><button onClick={() => { if (swapGood(from.id, g.id)) { play('restore'); setDone(`${from.name}が、${g.name}になった。`); } }}><Pic id={g.id} /><span>{g.name}</span></button></li>)}</ul>
          {!GOODS.some((g) => swappable(from.id, g.id)) && <p className="fine">これより安いものは、ショップにない。</p>}
        </>
      )}
    </Page>
  );
}

/** つくる画面のキー操作。使ったら true */
export function editKey(k: string): boolean {
  const g = useGame.getState();
  if (g.panel?.kind === 'design' && k === 'escape') { g.open({ kind: 'edit' }); return true; }
  if (g.panel?.kind !== 'edit' || g.where === 'island') return false;
  const p = find(g.save.town, g.where, g.sel), d: Record<string, [number, number]> = { arrowleft: [-0.5, 0], arrowright: [0.5, 0], arrowup: [0, -0.5], arrowdown: [0, 0.5] };
  if (d[k]) {
    if (p) { if (!g.moveTo(p.x + d[k][0], p.z + d[k][1])) play('ng'); }
    else control.view.set(Math.max(-11, Math.min(11, control.view.x + d[k][0] * 2)), 0, Math.max(-7, Math.min(8, control.view.z + d[k][1] * 2)));
    return true;
  }
  if (!p) return false;
  if (k === 'r') play(g.rotate() ? 'tap' : 'ng');
  else if (k === 'delete' || k === 'backspace') play(g.stow() ? 'tap' : 'ng');
  else if (k === 'escape') useGame.setState({ sel: null });
  else return false;
  return true;
}

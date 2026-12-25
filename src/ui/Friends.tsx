// フレンドとグループ。通信はせず、合言葉かカードの画像を手わたしする
import { useMemo, useRef, useState } from 'react';
import { isCollection } from '../content/goods';
import { COLORS, HELLOS, TITLES } from '../content/profile';
import { decode, encode, type Guest } from '../engine/code';
import { forget, join, keyFor, makeGroup, MAX, type Friend, type Group } from '../engine/social';
import { useGame } from '../store';
import { card, copy, readCard } from './card';
import { Emblem, Face } from './Face';
import { Page } from './Pages';
import { travel } from './Scene';
import { play } from './sound';

type Tab = 'list' | 'groups' | 'add' | 'show';
const TABS: [Tab, string][] = [['list', 'フレンド'], ['groups', 'グループ'], ['add', '追加'], ['show', 'カード']];
const nameOf = (f: Friend | undefined) => f?.memo || '名前のないフレンド';
/** 町へ出かける。読めない合言葉なら false */
export function sail(code: string, tour: { name: string; keys: string[]; i: number } | null = null): boolean {
  const g = decode(code), s = useGame.getState().save;
  if (!g) return false;
  const k = keyFor(g.me?.id, code), f = s.friends.find((x) => x.k === k), mine = g.me?.id === s.me.id;
  travel('boat', () => { useGame.getState().visit(code); useGame.setState({ tour }); }, { title: mine ? '自分の町' : f?.memo ? `${f.memo}の町` : '友達の町', sub: tour ? `${tour.name}  ${tour.i + 1} / ${tour.keys.length}` : g.me ? HELLOS[g.me.hello]! : '', look: g.look });
  return true;
}
/** グループの町めぐりの、i 番目へ */
function stop(name: string, keys: string[], i: number): void {
  const f = useGame.getState().save.friends.find((x) => x.k === keys[i]);
  if (f) sail(f.code, { name, keys, i });
}

export function Friends({ tab: first = 'list' }: { tab?: Tab }) {
  const [tab, setTab] = useState<Tab>(first), where = useGame((s) => s.where);
  return (
    <Page title="フレンド" back={where === 'island' ? '島に戻る' : '町に戻る'}>
      <div className="tabs shop-top" role="group" aria-label="見るもの">
        {TABS.map(([k, label]) => <button key={k} aria-pressed={tab === k} onClick={() => { play('tap'); setTab(k); }}>{label}</button>)}
      </div>
      {tab === 'list' && <List add={() => setTab('add')} />}
      {tab === 'groups' && <Groups add={() => setTab('add')} />}
      {tab === 'add' && <Add />}
      {tab === 'show' && <Show />}
    </Page>
  );
}

const useCards = (friends: Friend[]) => useMemo(() => new Map(friends.map((f) => [f.k, decode(f.code)])), [friends]);
const Who = ({ f, g }: { f: Friend; g: Guest | null | undefined }) => (
  <>
    {g && <Face look={g.look} size={52} />}
    <div><b>{nameOf(f)}</b><small>{g?.me ? TITLES[g.me.title]!.name : '町のカード'}{f.at > 0 && `・${new Date(f.at).toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' })}の町`}</small></div>
    {g?.me && <Emblem me={g.me} />}
  </>
);
function List({ add }: { add(): void }) {
  const { save, patch } = useGame();
  const [open, setOpen] = useState(''), [sure, setSure] = useState(''), cards = useCards(save.friends);
  if (!save.friends.length)
    return <section className="box"><h3>まだフレンドがいない</h3><p>友達の「町のカード」を受け取って町へ行き、「フレンドに追加」を押すと、ここに並ぶ。</p><button className="main" onClick={add}>カードを読みこむ</button></section>;
  return (
    <>
      <p className="fine">{save.friends.length} / {MAX.friends}人。フレンドの姿は、ときどき舟であなたの町へ遊びに来る（本人が動かしているわけではありません）。</p>
      <ul className="people">
        {save.friends.map((f) => (
          <li key={f.k}>
            <div className="who-row">
              <Who f={f} g={cards.get(f.k)} />
              <button className="main" aria-label={`${nameOf(f)}の町へ行く`} onClick={() => sail(f.code)}>行く</button>
              <button className="ghost" aria-expanded={open === f.k} aria-label={`${nameOf(f)}の管理`} onClick={() => { play('tap'); setSure(''); setOpen(open === f.k ? '' : f.k); }}>{open === f.k ? '閉じる' : '管理'}</button>
            </div>
            {open === f.k && (
              <div className="more-box">
                <NameBox f={f} />
                <Teams k={f.k} />
                {sure === f.k
                  ? <div className="row"><button className="danger" onClick={() => { play('tap'); patch((s) => forget(s.friends, s.groups, f.k)); }}>フレンドからはずす</button><button className="ghost" onClick={() => setSure('')}>やめる</button></div>
                  : <button className="ghost" style={{ justifySelf: 'start' }} onClick={() => setSure(f.k)}>フレンドからはずす……</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="fine">見えるのは、カードを作ったときの町です。新しいカードをもらって読みこむと、同じフレンドの町が新しくなります。</p>
    </>
  );
}
function NameBox({ f }: { f: Friend }) {
  const patch = useGame((s) => s.patch);
  return <label className="field">呼び名（この端末の中だけ。相手には見えません）<input maxLength={12} value={f.memo} placeholder="だれの町？" autoComplete="off" onChange={(e) => patch((s) => ({ friends: s.friends.map((x) => (x.k === f.k ? { ...x, memo: e.target.value } : x)) }))} /></label>;
}
/** どのグループに入れるか */
function Teams({ k }: { k: string }) {
  const { save, patch } = useGame();
  if (!save.groups.length) return null;
  return <div className="chips"><span className="fine">グループ</span>{save.groups.map((g) => <button key={g.id} className="opt" aria-pressed={g.members.includes(k)} onClick={() => { play('tap'); patch((s) => ({ groups: join(s.groups, g.id, k) })); }}>{g.name || '名前なし'}</button>)}</div>;
}

function Groups({ add }: { add(): void }) {
  const { save, patch } = useGame();
  const [name, setName] = useState(''), [open, setOpen] = useState(0), [sure, setSure] = useState(0), cards = useCards(save.friends);
  const edit = (id: number, p: Partial<Group>) => patch((s) => ({ groups: s.groups.map((g) => (g.id === id ? { ...g, ...p } : g)) }));
  return (
    <>
      <p>フレンドをグループにまとめると、みんなの町を順番にめぐれる。</p>
      {save.groups.length < MAX.groups ? (
        <form className="inline" onSubmit={(e) => { e.preventDefault(); const gs = makeGroup(save.groups, name); if (gs) { play('open'); patch(() => ({ groups: gs })); setName(''); setOpen(gs.at(-1)!.id); } }}>
          <input aria-label="新しいグループの名前" placeholder="新しいグループの名前" maxLength={12} value={name} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          <button className="main" disabled={!name.trim()}>作る</button>
        </form>
      ) : <p className="fine">グループは{MAX.groups}つまで。</p>}
      <ul className="people">
        {save.groups.map((g) => (
          <li key={g.id}>
            <div className="who-row">
              <i className="dot" style={{ background: COLORS[g.color], fontStyle: 'normal' }}>{g.members.length}</i>
              <div><b>{g.name || '名前なし'}</b><small>{g.members.length ? g.members.map((k) => nameOf(save.friends.find((f) => f.k === k))).join('、') : 'まだだれもいない'}</small></div>
              <button className="main" disabled={!g.members.length} onClick={() => stop(g.name || 'グループ', g.members, 0)}>町めぐり</button>
              <button className="ghost" aria-expanded={open === g.id} aria-label={`${g.name}の管理`} onClick={() => { play('tap'); setSure(0); setOpen(open === g.id ? 0 : g.id); }}>{open === g.id ? '閉じる' : '管理'}</button>
            </div>
            {open === g.id && (
              <div className="more-box">
                <label className="field">グループの名前（この端末の中だけ）<input maxLength={12} value={g.name} autoComplete="off" onChange={(e) => edit(g.id, { name: e.target.value })} /></label>
                <div className="pick-row">{COLORS.map((c, i) => <button key={c} className="swatch" style={{ background: c }} aria-label={`色 ${i + 1}`} aria-pressed={g.color === i} onClick={() => edit(g.id, { color: i })} />)}</div>
                {save.friends.length ? (
                  <div className="chips">{save.friends.map((f) => <button key={f.k} className="opt" aria-pressed={g.members.includes(f.k)} onClick={() => { play('tap'); patch((s) => ({ groups: join(s.groups, g.id, f.k) })); }}>{cards.get(f.k) && <Face look={cards.get(f.k)!.look} size={28} />}{nameOf(f)}</button>)}</div>
                ) : <p>入れられるフレンドが、まだいない。<button onClick={add}>フレンドを追加する</button></p>}
                {sure === g.id
                  ? <div className="row"><button className="danger" onClick={() => patch((s) => ({ groups: s.groups.filter((x) => x.id !== g.id) }))}>グループを消す</button><button className="ghost" onClick={() => setSure(0)}>やめる</button></div>
                  : <button className="ghost" style={{ justifySelf: 'start' }} onClick={() => setSure(g.id)}>グループを消す……</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="fine">グループを消しても、フレンドは残ります。</p>
    </>
  );
}

const BAD = '合言葉が読めなかった。はじめの「FHI1.」から終わりまで、全部入っているか見てみよう。';
function Add() {
  const [text, setText] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const enter = (code: string, ng: string) => { if (!sail(code)) { play('ng'); setNote(ng); } };
  const read = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setNote('');
    const code = await readCard(f);
    setBusy(false);
    enter(code ?? '', '画像から町を見つけられなかった。QRコード全体が、明るくまっすぐ写っているものを選ぼう。');
  };
  return (
    <>
      <section className="box">
        <h3>カードの画像で行く</h3>
        <p>友達の「町のカード」を選ぶか、友達の画面に出ているカードを写真にとる。</p>
        <input ref={file} type="file" accept="image/*" hidden aria-label="カードの画像" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
        <button className="main" disabled={busy} onClick={() => file.current?.click()}>{busy ? '読みこんでいる……' : '画像を選ぶ・写真をとる'}</button>
      </section>
      <form className="box" onSubmit={(e) => { e.preventDefault(); enter(text, BAD); }}>
        <h3>合言葉で行く</h3>
        <label className="field">友達から届いた合言葉<textarea rows={3} value={text} placeholder="FHI1.……" spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => setText(e.target.value)} /></label>
        <button className="main" disabled={!text.trim()}>この町へ行く</button>
      </form>
      <p role="status" className="warn">{note}</p>
      <p className="fine">町に着いたら「フレンドに追加」で覚えられる。読みこむのは、知っている友達のカードだけにしよう。</p>
    </>
  );
}

function Show() {
  const save = useGame((s) => s.save);
  const code = useMemo(() => encode(save.town, save.look, save, save.me), [save.town, save.look, save.places, save.items, save.me]);
  const img = useMemo(() => card(code, save.me), [code]);
  const [note, setNote] = useState('');
  return (
    <>
      <p>このカードを友達に送るか、画面を写真にとってもらうと、今の町を見に来てもらえる。</p>
      <img className="card" src={img} alt="自分の町の写真とQRコードがのったカード" />
      <div className="row">
        <a className="btn main" href={img} download="my-town.jpg" onClick={() => play('tap')}>画像を保存</a>
        <button onClick={() => void copy(code).then((ok) => { play(ok ? 'tap' : 'ng'); setNote(ok ? '合言葉をコピーした。友達に送ろう。' : 'コピーできなかった。カードの画像を使おう。'); })}>合言葉をコピー</button>
      </div>
      <p role="status"><b>{note}</b></p>
      <p className="fine">保存のボタンが動かないときは、画像を長押しして保存できます。</p>
      <p className="fine">カードと合言葉に入るのは、町と家の中の様子、キャラクターの姿、プロフィールで選んだ旗印・称号・あいさつ・宝物と、同じ人のカードだと見分けるための番号だけです。呼び名と町の名前は入りません。渡すのは、知っている友達だけにしよう。SNSなど、だれでも見られる所にはのせないこと。</p>
    </>
  );
}

/** 友達の町にいるとき */
export function GuestHud() {
  const { save, guest, where, tour, go, leave, keep } = useGame();
  const [fresh, setFresh] = useState(false);
  if (!guest) return null;
  const n = [...guest.town.town, ...guest.town.home].filter((p) => isCollection(p.id)).length, f = save.friends.find((x) => x.k === guest.k), mine = guest.me?.id === save.me.id;
  const inside = where === 'home', more = tour && tour.i + 1 < tour.keys.length;
  const back = () => travel('boat', leave, { title: save.town.name || 'マイタウン', sub: 'おかえり' });
  return (
    <>
      <div className="status">
        <p className="wallet">{mine ? '自分の町' : f?.memo ? `${f.memo}の町` : '友達の町'}</p>
        <p className="goal-chip"><small>{tour ? `${tour.name} ${tour.i + 1}/${tour.keys.length}` : '飾ってある戦利品'}</small><b>{tour ? '町めぐり' : n}</b></p>
      </div>
      <nav className="menu">
        <button onClick={() => travel('door', () => go(inside ? 'town' : 'home'), { title: inside ? '' : '友達の家' })}>{inside ? '外に出る' : '家に入る'}</button>
        {!mine && !f && <button className="hot" disabled={save.friends.length >= MAX.friends} onClick={() => { play('clear'); if (keep() === 'new') setFresh(true); }}>{save.friends.length >= MAX.friends ? 'いっぱい' : 'フレンドに追加'}</button>}
        {more && <button className="hot" onClick={() => stop(tour.name, tour.keys, tour.i + 1)}>次の町へ</button>}
        <button onClick={back}>自分の町へ</button>
      </nav>
      {fresh && f && (
        <form className="welcome" onSubmit={(e) => { e.preventDefault(); play('tap'); setFresh(false); }}>
          <div className="who-row"><Face look={guest.look} /><h2>フレンドになった！</h2></div>
          <NameBox f={f} />
          <Teams k={f.k} />
          <button className="main">決定</button>
        </form>
      )}
    </>
  );
}

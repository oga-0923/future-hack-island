// 友達の町を見に行く・自分の町を見せる。通信はせず、合言葉かカードの画像を手わたしする
import { useMemo, useRef, useState } from 'react';
import { isCollection } from '../content/goods';
import { encode } from '../engine/code';
import { useGame } from '../store';
import { card, copy, readCard } from './card';
import { Page } from './Pages';
import { play } from './sound';

const BAD = '合言葉が読めなかった。はじめの「FHI1.」から終わりまで、全部入っているか見てみよう。';
export function Friends() {
  const [tab, setTab] = useState<'go' | 'show'>('go');
  return (
    <Page title="友達の町" back="町に戻る">
      <div className="tabs shop-top" role="group" aria-label="すること">
        <button aria-pressed={tab === 'go'} onClick={() => setTab('go')}>見に行く</button>
        <button aria-pressed={tab === 'show'} onClick={() => setTab('show')}>自分の町を見せる</button>
      </div>
      {tab === 'go' ? <Go /> : <Show />}
    </Page>
  );
}

function Go() {
  const { save, visit, patch } = useGame();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const enter = (code: string, ng: string) => {
    if (visit(code)) play('open');
    else { play('ng'); setNote(ng); }
  };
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
      <h3>覚えている町</h3>
      {save.friends.length ? (
        <ul className="friends">
          {save.friends.map((f, i) => (
            <li key={f.code}>
              <input aria-label={`${i + 1}つ目の町のメモ`} maxLength={12} value={f.memo} placeholder="だれの町？" onChange={(e) => patch((s) => ({ friends: s.friends.map((x) => (x.code === f.code ? { ...x, memo: e.target.value } : x)) }))} autoComplete="off" />
              <button onClick={() => enter(f.code, BAD)}>行く</button>
              <button className="ghost" onClick={() => { play('tap'); patch((s) => ({ friends: s.friends.filter((x) => x.code !== f.code) })); }}>はずす</button>
            </li>
          ))}
        </ul>
      ) : <p className="fine">友達の町で「覚えておく」を押すと、ここからまた行ける。</p>}
      <p className="fine">見えるのは、カードを作ったときの町です。友達が町を変えたら、新しいカードをもらおう。</p>
    </>
  );
}

function Show() {
  const save = useGame((s) => s.save);
  const code = useMemo(() => encode(save.town, save.look, save), [save.town, save.look, save.places]);
  const img = useMemo(() => card(code), [code]);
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
      <p className="fine">カードと合言葉に入るのは、町と家の中の様子、キャラクターの姿だけです。呼び名と町の名前は入りません。渡すのは、知っている友達だけにしよう。</p>
    </>
  );
}

/** 友達の町にいるとき */
export function GuestHud() {
  const { save, guest, where, go, leave, patch } = useGame();
  if (!guest) return null;
  const n = [...guest.town.town, ...guest.town.home].filter((p) => isCollection(p.id)).length, kept = save.friends.some((f) => f.code === guest.code);
  return (
    <>
      <div className="status"><p className="wallet">友達の町</p><p className="goal-chip"><small>飾ってある戦利品</small><b>{n}</b></p></div>
      <nav className="menu">
        <button onClick={() => { play('open'); go(where === 'town' ? 'home' : 'town'); }}>{where === 'town' ? '家に入る' : '外に出る'}</button>
        <button disabled={kept || save.friends.length >= 30} onClick={() => { play('coin'); patch((s) => ({ friends: [...s.friends, { code: guest.code, memo: '' }] })); }}>{kept ? '覚えた' : '覚えておく'}</button>
        <button className="hot" onClick={() => { play('open'); leave(); }}>自分の町へ</button>
      </nav>
    </>
  );
}

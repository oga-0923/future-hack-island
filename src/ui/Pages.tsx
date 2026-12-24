import { useState } from 'react';
import { CURRICULUM } from '../content/curriculum';
import { subject, SUBJECTS } from '../content/subjects';
import type { SubjectId } from '../content/types';
import { problem, unit, UNITS } from '../content/units';
import { dueList } from '../engine/review';
import { progress, useGame, type Look } from '../store';
import { EXTRAS, HAIRS } from '../world/person';
import { LEVEL } from './Quiz';

export function Title() {
  const { save, open } = useGame();
  return (
    <div className="title">
      <div>
        <p className="sub">仕組みを解き明かして、未来を書きかえる</p>
        <h1>FUTURE<br />HACK<br />ISLAND</h1>
        <button className="main big" autoFocus onClick={() => open(save.started ? null : { kind: 'avatar' })}>{save.started ? '続きから' : 'はじめる'}</button>
        <p className="fine">中学生の5教科。記録はこの端末の中だけに保存します。<br />開発中の版です。学習内容は確認中です。</p>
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
  { key: 'extra', label: '小物', color: false, items: EXTRAS, names: { none: 'なし', glasses: 'めがね', cap: 'キャップ', beret: 'ベレー帽', scarf: 'マフラー', headphones: 'ヘッドホン' } },
];
export function Avatar() {
  const { save, patch, open } = useGame();
  const set = (p: Partial<Look>) => patch((s) => ({ look: { ...s.look, ...p } }));
  const random = () => set(Object.fromEntries(OPTIONS.map((o) => [o.key, o.items[Math.floor(Math.random() * o.items.length)]!])));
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
      <footer><button className="main" onClick={() => { patch(() => ({ started: true })); open(null); }}>{save.started ? 'これでいく' : '島に上がる'}</button><button className="ghost" onClick={random}>おまかせ</button></footer>
    </section>
  );
}

const GRADES = [[1, '中学1年'], [2, '中学2年'], [3, '中学3年'], [0, '高校への橋']] as const;
export function MapView() {
  const { save, open } = useGame();
  const [id, setId] = useState<SubjectId>('math');
  const s = subject(id), u = unit(s.unitId);
  const go = (warp: SubjectId | 'guide') => { useGame.setState({ warp }); open(null); };
  return (
    <Page title="マップ" color={s.color}>
      <div className="tabs" role="tablist">{SUBJECTS.map((x) => <button key={x.id} role="tab" aria-selected={x.id === id} style={{ '--c': x.color } as React.CSSProperties} onClick={() => setId(x.id)}>{x.name}</button>)}</div>
      <div className="place">
        <div><h2>{s.place}</h2><p>{s.resident.name}（{s.resident.role}）・{u.title} {Math.round(progress(save, u.id) * 100)}%</p></div>
        <button className="main" onClick={() => go(id)}>ここへ行く</button>
        <button className="ghost" onClick={() => go('guide')}>広場へ</button>
      </div>
      {GRADES.map(([g, name]) => (
        <section key={g} className="grade">
          <h3>{name}</h3>
          {g === 0 && <p className="fine">高校1年の範囲のうち、中学の知識で解けるもの</p>}
          <ul>{CURRICULUM.filter((c) => c.subject === id && c.grade === g).map((c) => <li key={c.title} className={c.unitId ? 'open' : ''}>{c.title}{c.unitId && <em>遊べます</em>}</li>)}</ul>
        </section>
      ))}
      <p className="fine">中学校学習指導要領（平成29年告示）をもとにした一覧です。色のついた単元から順に開いていきます。</p>
    </Page>
  );
}

export function Note() {
  const { save, open } = useGame();
  const now = Date.now(), due = dueList(save.mem, now);
  const tried = UNITS.filter((u) => u.problems.some((p) => save.mem[p.id]));
  const next = Object.values(save.mem).filter((m) => m.due > now).sort((a, b) => a.due - b.due)[0];
  const surprise = Object.entries(save.mem).filter(([, m]) => m.surprise).map(([id]) => id);
  return (
    <Page title="手帳">
      <section className="due">
        <h2>{due.length ? `思い出すころの問題が ${due.length}問` : 'いま復習する問題はありません'}</h2>
        <p>{due.length ? '忘れかけたころに思い出すと、記憶は強くなります。教科は混ざって出ます。' : next ? `次は ${new Date(next.due).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric' })}ごろ。それまでは、別のことをしていて大丈夫です。` : '問題を解くと、日をおいてここに戻ってきます。'}</p>
        {due.length > 0 && <button className="main" onClick={() => open({ kind: 'quiz', ids: due, title: '復習', subject: null })}>復習する</button>}
      </section>
      {surprise.length > 0 && (
        <section>
          <h3>思い込みの記録</h3>
          <p className="fine">自信があったのに違った問題。気づけた分だけ、次は強い。</p>
          <ul className="list">{surprise.map((id) => <li key={id}>{problem(id)!.q}</li>)}</ul>
        </section>
      )}
      <section>
        <h3>単元ごとの手ごたえ</h3>
        {tried.length === 0 && <p>まだ記録がありません。</p>}
        {tried.map((u) => (
          <div key={u.id} className="unit" style={{ '--c': subject(u.subject).color } as React.CSSProperties}>
            <p><b>{subject(u.subject).name}</b> {u.title}</p>
            <ol>{u.problems.map((p) => { const m = save.mem[p.id]; return <li key={p.id} className={m ? (m.ok ? 'ok' : 'ng') : ''} title={`${LEVEL[p.level]}：${m ? (m.ok ? '解けた' : 'もう一歩') : 'まだ'}`}><span className="sr">{LEVEL[p.level]} {m ? (m.ok ? '解けた' : 'もう一歩') : 'まだ'}</span></li>; })}</ol>
          </div>
        ))}
        <p className="fine">ほかの人と比べる表示はありません。比べる相手は、前の自分だけです。</p>
      </section>
    </Page>
  );
}

export function Settings() {
  const { save, patch, reset } = useGame();
  const [sure, setSure] = useState(false);
  const set = (p: Partial<typeof save.settings>) => patch((s) => ({ settings: { ...s.settings, ...p } }));
  return (
    <Page title="設定">
      <label className="switch"><input type="checkbox" checked={save.settings.sound} onChange={(e) => set({ sound: e.target.checked })} />効果音</label>
      <label className="switch"><input type="checkbox" checked={save.settings.quality === 'high'} onChange={(e) => set({ quality: e.target.checked ? 'high' : 'low' })} />きれいな影（動きが重いときは切る）</label>
      <label className="switch"><input type="checkbox" checked={save.settings.restNotice} onChange={(e) => set({ restNotice: e.target.checked })} />25分ごとと22時以降に、休むきっかけを知らせる</label>
      <h3>記録</h3>
      <p>記録はこのブラウザの中だけにあり、どこにも送っていません。</p>
      {sure ? <div className="row"><button className="danger" onClick={reset}>すべて消して最初から</button><button className="ghost" onClick={() => setSure(false)}>やめる</button></div> : <button onClick={() => setSure(true)}>記録を消す</button>}
    </Page>
  );
}

function Page({ title, color, children }: { title: string; color?: string; children: React.ReactNode }) {
  const open = useGame((s) => s.open);
  return (
    <div className="full" style={{ '--c': color ?? '#f2674a' } as React.CSSProperties} role="dialog" aria-label={title}>
      <header className="bar"><span>{title}</span><button className="ghost" autoFocus onClick={() => open(null)}>島に戻る</button></header>
      <div className="page">{children}</div>
    </div>
  );
}

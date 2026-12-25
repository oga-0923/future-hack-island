// 開発者画面の机。左に全画面の一覧と中身、右に本物のゲーム
import { useEffect, useMemo, useRef, useState } from 'react';
import { PLACES } from '../content/places';
import { SETS } from '../content/sets';
import type { Phase } from '../content/types';
import { correctText } from '../engine/judge';
import type { Save } from '../save';
import { BASES, meters, type Base } from './full';
import { Game, type Api } from './Game';
import { SCREENS } from './screens';

/** パソコンの中と GitHub Pages では、窓の大きさを変えて見られる。claude.ai のリンク版では、窓の中に窓を作れない（?flat で、その形を試せる） */
const FRAMES = ['localhost', '127.0.0.1', 'oga-0923.github.io'].includes(location.hostname) && !location.search.includes('flat');
const SIZES = { full: ['画面いっぱい', 0, 0], phone: ['スマホ', 390, 844], small: ['小さいスマホ', 375, 667], wide: ['スマホ横', 844, 390], tablet: ['タブレット', 820, 1180], pc: ['パソコン', 1280, 800] } as const;
type Size = keyof typeof SIZES;
type Mark = { s: '' | 'ok' | 'fix'; memo: string };
const KEY = 'fhi-dev-marks';
const read = (): Record<string, Mark> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Mark>; } catch { return {}; } };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const GROUPS = [...new Set(SCREENS.map((s) => s.group))];

export function Desk() {
  const [tab, setTab] = useState<'screens' | 'locks' | 'state'>('screens'), [cur, setCur] = useState(''), [hide, setHide] = useState(innerWidth < 800);
  const [marks, setMarks] = useState(read), [errs, setErrs] = useState<Record<string, string>>({}), [size, setSize] = useState<Size>('full');
  const [base, setBase] = useState<Base>('full'), [find, setFind] = useState(''), [only, setOnly] = useState<'all' | 'todo' | 'fix' | 'err'>('all'), [auto, setAuto] = useState(0), [note, setNote] = useState('');
  const frame = useRef<HTMLIFrameElement>(null), stop = useRef(false), stage = useRef<HTMLDivElement>(null), [fit, setFit] = useState(1);
  const api = async (): Promise<Api> => {
    for (;;) {
      const w = (FRAMES ? frame.current?.contentWindow : window) as { __dev?: Api } | null | undefined;
      if (w?.__dev) return w.__dev;
      await wait(60);
    }
  };
  const mark = (id: string, p: Partial<Mark>) => setMarks((m) => {
    const v = { ...m, [id]: { s: '' as const, memo: '', ...m[id], ...p } };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 保存できなくても、見ることはできる */ }
    return v;
  });
  const show = async (id: string) => {
    setCur(id);
    if (innerWidth < 800) setHide(true);
    const e = await (await api()).show(id);
    setErrs((x) => ({ ...x, [id]: e }));
    return e;
  };
  const shown = useMemo(() => SCREENS.filter((s) => (s.group + s.name).includes(find) && (only === 'all' || (only === 'err' ? !!errs[s.id] : only === 'fix' ? marks[s.id]?.s === 'fix' : !marks[s.id]?.s))), [find, only, marks, errs]);
  const at = SCREENS.findIndex((s) => s.id === cur), step = (d: number) => void show(SCREENS[(at + d + SCREENS.length) % SCREENS.length]!.id);
  const tour = async () => {
    if (auto) { stop.current = true; return; }
    stop.current = false;
    let bad = 0;
    for (let i = 0; i < SCREENS.length && !stop.current; i++) {
      setAuto(i + 1);
      if (await show(SCREENS[i]!.id)) bad++;
      await wait(350);
    }
    setAuto(0);
    setNote(stop.current ? '途中で止めた。' : bad ? `${bad}つの画面で、おかしな所が見つかった。「異常」で絞りこめる。` : `${SCREENS.length}画面すべて、エラーなしで開けた。`);
  };
  const report = async () => {
    const name = (id: string) => { const s = SCREENS.find((x) => x.id === id), l = SETS.find((x) => x.id === id); return s ? `${s.group}／${s.name}` : l ? `ロック／${l.code}（${l.id}）` : id; };
    const text = Object.entries(marks).filter(([, m]) => m.s === 'fix' || m.memo).map(([id, m]) => `- ${name(id)}${m.memo ? `：${m.memo}` : ''}`).join('\n');
    if (!text) return setNote('「直す」やメモを付けたものは、まだない。');
    try { await navigator.clipboard.writeText(`直してほしいところ\n${text}`); setNote('コピーした。そのまま Claude に貼れる。'); } catch { setNote(text); }
  };
  useEffect(() => {
    const f = () => { const r = stage.current?.getBoundingClientRect(), [, w, h] = SIZES[size]; if (r) setFit(w ? Math.min(1, (r.width - 24) / w, (r.height - 24) / h) : 1); };
    f();
    const o = new ResizeObserver(f);
    o.observe(stage.current!);
    return () => o.disconnect();
  }, [size]);
  const [, w, h] = SIZES[size], ok = SCREENS.filter((s) => marks[s.id]?.s === 'ok').length, now = SCREENS[at];
  return (
    <div className={`desk ${hide ? 'hide' : ''}`}>
      <aside aria-label="開発者画面" inert={hide}>
        <header><b>開発者画面</b><button onClick={() => setHide(true)}>隠す</button></header>
        <div className="dtabs" role="group" aria-label="見るもの">{([['screens', '画面'], ['locks', 'ロックの中身'], ['state', '状態']] as const).map(([k, v]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{v}</button>)}</div>
        {note && <p className="dnote" role="status">{note}<button onClick={() => setNote('')}>閉じる</button></p>}
        {tab === 'screens' && (
          <>
            <p className="done"><span><i style={{ width: `${(ok / SCREENS.length) * 100}%` }} /></span>確認ずみ {ok} / {SCREENS.length}</p>
            <div className="drow"><button onClick={() => void tour()}>{auto ? `止める（${auto} / ${SCREENS.length}）` : '全画面を自動で開く'}</button><button onClick={() => void report()}>直す所をコピー</button></div>
            <input type="search" id="dev-find" aria-label="画面をさがす" placeholder="画面をさがす" value={find} onChange={(e) => setFind(e.target.value)} />
            <div className="dtabs small" role="group" aria-label="絞りこみ">{([['all', '全部'], ['todo', '未確認'], ['fix', '直す'], ['err', '異常']] as const).map(([k, v]) => <button key={k} aria-pressed={only === k} onClick={() => setOnly(k)}>{v}</button>)}</div>
            <div className="dlist">
              {GROUPS.map((gr) => { const l = shown.filter((s) => s.group === gr); return l.length > 0 && (
                <details key={gr} open={!!find || only !== 'all' || now?.group === gr || gr === GROUPS[0]}>
                  <summary>{gr}<small>{l.filter((s) => marks[s.id]?.s === 'ok').length} / {l.length}</small></summary>
                  {l.map((s) => <button key={s.id} className={`it ${marks[s.id]?.s ?? ''} ${errs[s.id] ? 'err' : ''}`} aria-current={cur === s.id} onClick={() => void show(s.id)}><i />{s.name}</button>)}
                </details>
              ); })}
              {!shown.length && <p>あてはまる画面はない。</p>}
            </div>
          </>
        )}
        {tab === 'locks' && <Locks marks={marks} mark={mark} play={async (id) => { setCur(''); if (innerWidth < 800) setHide(true); await (await api()).playSet(id); }} />}
        {tab === 'state' && <State api={api} base={base} setBase={(b) => { setBase(b); setCur(''); }} />}
      </aside>
      <main>
        <div className="dbar">
          {hide && <button onClick={() => setHide(false)}>一覧</button>}
          <button onClick={() => step(-1)} aria-label="前の画面">前</button>
          <button onClick={() => step(1)} aria-label="次の画面">次</button>
          {now ? (
            <>
              <b>{now.name}</b>
              <button className="good" aria-pressed={marks[cur]?.s === 'ok'} onClick={() => mark(cur, { s: marks[cur]?.s === 'ok' ? '' : 'ok' })}>OK</button>
              <button className="bad" aria-pressed={marks[cur]?.s === 'fix'} onClick={() => mark(cur, { s: marks[cur]?.s === 'fix' ? '' : 'fix' })}>直す</button>
              <input id="dev-memo" aria-label="メモ" placeholder="気づいたことをメモ" value={marks[cur]?.memo ?? ''} onChange={(e) => mark(cur, { memo: e.target.value })} />
              <button onClick={() => void show(cur)}>もう一度</button>
            </>
          ) : <b className="free">自由に遊べます（状態: {BASES[base]}）</b>}
          {FRAMES && <select id="dev-size" aria-label="画面の大きさ" value={size} onChange={(e) => setSize(e.target.value as Size)}>{Object.entries(SIZES).map(([k, [n, a, b]]) => <option key={k} value={k}>{n}{a ? ` ${a}×${b}` : ''}</option>)}</select>}
        </div>
        {errs[cur] && <p className="derr" role="alert">{errs[cur]}</p>}
        <div className="stage" ref={stage}>
          {FRAMES ? <iframe ref={frame} title="ゲーム" src={`${location.pathname}?game`} style={w ? { width: w, height: h, transform: `translate(-50%, -50%) scale(${fit})`, left: '50%', top: '50%' } : { width: '100%', height: '100%' }} /> : <Game />}
        </div>
      </main>
    </div>
  );
}

/** ロックの中身を、答えと理由つきで読む */
function Locks({ marks, mark, play }: { marks: Record<string, Mark>; mark(id: string, p: Partial<Mark>): void; play(id: string): void }) {
  const [p, setP] = useState(PLACES[0]!.id), [f, setF] = useState<Phase>(1);
  const list = SETS.filter((s) => s.place === p && s.phase === f), ok = SETS.filter((s) => marks[s.id]?.s === 'ok').length;
  return (
    <>
      <p className="done"><span><i style={{ width: `${(ok / SETS.length) * 100}%` }} /></span>確認ずみ {ok} / {SETS.length}セット</p>
      <select id="dev-place" aria-label="場所" value={p} onChange={(e) => setP(e.target.value as typeof p)}>{PLACES.map((x) => <option key={x.id} value={x.id}>{x.name}（{{ math: '数学', science: '理科', social: '社会', japanese: '国語', english: '英語' }[x.id]}）</option>)}</select>
      <div className="dtabs small" role="group" aria-label="PHASE">{([1, 2, 3, 4] as Phase[]).map((n) => <button key={n} aria-pressed={f === n} onClick={() => setF(n)}>PHASE {n}</button>)}</div>
      <div className="dlist">
        {list.map((s) => (
          <details key={s.id}>
            <summary className={marks[s.id]?.s}>{s.code}<small>{s.topic}</small></summary>
            <div className="drow">
              <button onClick={() => play(s.id)}>遊んでみる</button>
              <button className="good" aria-pressed={marks[s.id]?.s === 'ok'} onClick={() => mark(s.id, { s: marks[s.id]?.s === 'ok' ? '' : 'ok' })}>OK</button>
              <button className="bad" aria-pressed={marks[s.id]?.s === 'fix'} onClick={() => mark(s.id, { s: marks[s.id]?.s === 'fix' ? '' : 'fix' })}>直す</button>
            </div>
            <input aria-label={`${s.code}のメモ`} placeholder="気づいたことをメモ" value={marks[s.id]?.memo ?? ''} onChange={(e) => mark(s.id, { memo: e.target.value })} />
            <p className="rules">スキャン: {s.rules.join('／')}</p>
            <ol>{s.problems.map((q) => (
              <li key={q.id}><p>{q.q}</p>{q.table && <table><tbody>{q.table.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>}
                {q.type === 'choice' && <p className="opts">{q.options.slice(1).map((o) => o.text).join('／')}</p>}
                <p className="ans">答え {correctText(q)}</p><p className="opts">{q.why}</p></li>
            ))}</ol>
          </details>
        ))}
      </div>
    </>
  );
}

/** 記録の状態と、見え方 */
function State({ api, base, setBase }: { api(): Promise<Api>; base: Base; setBase(b: Base): void }) {
  const [s, setS] = useState<Save | null>(null), [time, setTime] = useState('');
  useEffect(() => { const f = () => void api().then((a) => setS(a.save())); f(); const t = setInterval(f, 1000); return () => clearInterval(t); }, []);
  const sw = (k: 'sound' | 'music' | 'calm', label: string) => s && <label className="dsw"><input type="checkbox" checked={s.settings[k]} onChange={(e) => { const v = e.target.checked; void api().then((a) => { a.set({ [k]: v }); setS(a.save()); }); }} />{label}</label>;
  return (
    <div className="dlist">
      <h3>記録の状態</h3>
      {(Object.keys(BASES) as Base[]).map((b) => <button key={b} className="it" aria-current={base === b} onClick={() => { setBase(b); void api().then((a) => a.base(b)); }}>{BASES[b]}</button>)}
      <h3>いまの値</h3>
      {s && <table className="meters"><tbody>{meters(s).map(([n, v, m]) => <tr key={n}><th scope="row">{n}</th><td>{v.toLocaleString()} / {m.toLocaleString()}</td><td>{v >= m ? '最大' : ''}</td></tr>)}</tbody></table>}
      <h3>見え方と音</h3>
      <div className="dtabs small" role="group" aria-label="時間帯">{([['day', '昼'], ['evening', '夕方'], ['night', '夜']] as const).map(([k, v]) => <button key={k} aria-pressed={time === k} onClick={() => { setTime(k); void api().then((a) => a.time(k)); }}>{v}</button>)}</div>
      {sw('calm', '演出をひかえめにする')}{sw('sound', '効果音')}{sw('music', '音楽')}
      <p className="opts">この画面の記録は、ふつうのゲームの記録とは別です。開き直すと、いつも完成した状態から始まります。確認の印とメモは残ります。</p>
    </div>
  );
}

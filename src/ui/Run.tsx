// ロックに挑む画面。学びの内容は、島の仕掛けを開ける鍵として出す
import { useEffect, useMemo, useRef, useState } from 'react';
import { RARITY } from '../content/items';
import { place } from '../content/places';
import { problem, setOf } from '../content/sets';
import type { Problem } from '../content/types';
import { correctText, judge, shuffle, type Answer } from '../engine/judge';
import { cheer, goalName, LAST, phaseName, toPhaseUp } from '../engine/run';
import { useGame, type Panel, type Win } from '../store';
import { AREA } from '../world/layout';
import { Confetti } from './Confetti';
import { Chest } from './Chest';
import { travel } from './Scene';
import { play } from './sound';

type RunPanel = Extract<Panel, { kind: 'run' }>;
const PARTY = ['#ffd84d', '#ff5f8f', '#5fd4ff', '#ffffff', '#8bff9f'];

export function Run({ run }: { run: RunPanel }) {
  const { open, answer, burst, patch, save } = useGame();
  const p = place(run.place), [x, z] = AREA[run.place];
  const ids = useMemo(() => shuffle(run.ids, run.seed), [run]);
  const [res, setRes] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [lucky, setLucky] = useState(false);
  const [end, setEnd] = useState(false);
  /** いまのロックの結果（次へ進むまで） */
  const [hit, setHit] = useState<boolean | null>(null);
  /** ときどき、1つだけ金のロックがまざる */
  const gold = run.step && run.seed % 4 === 0 ? run.seed % ids.length : -1;
  const at = res.length;
  const cur = problem(ids[Math.min(at, ids.length - 1)]!)!;
  const set = run.step?.kind === 'set' ? run.step.set : null;

  const done = (ok: boolean) => {
    const c = ok ? combo + 1 : 0;
    setCombo(c);
    setHit(ok);
    answer(ids[at]!, ok);
    play(ok ? { combo: c } : 'ng');
    if (ok) {
      if (at === gold) setLucky(true);
      if (c > save.best) patch(() => ({ best: c }));
      // 成功したときだけ、続いた数に合わせて大きくする
      if (run.step) burst([x - 1 + Math.random() * 2, 4.5, z - 0.5], 0.5 + Math.min(c, 8) * 0.09, at === gold ? '#ffd84d' : p.color);
    }
  };
  if (end) return res.every(Boolean) ? <Clear run={run} lucky={lucky} total={ids.length} /> : <Near run={run} open={res.filter(Boolean).length} total={ids.length} />;
  return (
    <div className="run" style={{ '--c': run.step ? p.color : '#7df0ff' } as React.CSSProperties}>
      <header className="run-top">
        <button className="ghost" onClick={() => travel('warp', () => open(null))}>離れる</button>
        <p>{set ? set.code : run.step ? '戻ってきたロック' : '残響'}</p>
        <span className={`combo ${combo >= 2 ? 'on' : ''}`} key={combo} aria-live="polite">{combo >= 2 ? `${combo} CHAIN` : ''}</span>
      </header>
      <ol className="locks" aria-label={`${ids.length}つのうち ${at + 1}つ目`}>
        {ids.map((id, i) => <li key={id} className={`${i < at || (i === at && hit !== null) ? ((res[i] ?? hit) ? 'open' : 'shut') : i === at ? 'now' : ''} ${i === gold ? 'gold' : ''}`}><i /></li>)}
      </ol>
      <Lock key={cur.id} p={cur} seed={run.seed + at} gold={at === gold} combo={combo} rules={setOf(cur.id)?.rules ?? []} onAnswer={done} onNext={(ok) => { setHit(null); setRes([...res, ok]); if (at + 1 === ids.length) setEnd(true); }} last={at + 1 === ids.length} />
    </div>
  );
}

function Lock({ p, seed, gold, combo, rules, onAnswer, onNext, last }: { p: Problem; seed: number; gold: boolean; combo: number; rules: string[]; onAnswer: (ok: boolean) => void; onNext: (ok: boolean) => void; last: boolean }) {
  const [pick, setPick] = useState<number | null>(null);
  const [raw, setRaw] = useState('');
  const [parts, setParts] = useState<string[]>([]);
  const [scan, setScan] = useState(false);
  const [done, setDone] = useState<{ ok: boolean; note?: string } | null>(null);
  const left = useRef(false);
  const order = useMemo(() => shuffle(p.type === 'choice' ? p.options.map((_, i) => i) : [], seed * 31 + p.q.length), [p, seed]);
  const pool = useMemo(() => {
    if (p.type !== 'order') return [];
    const s = shuffle(p.parts, seed * 17 + p.q.length);
    return s.join() === p.parts.join() ? [...s.slice(1), s[0]!] : s;
  }, [p, seed]);
  const submit = (a: Answer) => {
    if (done) return;
    const r = judge(p, a);
    setDone(r);
    onAnswer(r.ok);
  };
  const go = () => {
    if (!done || left.current) return;
    left.current = true;
    onNext(done.ok);
  };
  // 開いたときは、間をあけずに次へ進む（読みたいときは、ふれている間は止まる）
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (!done?.ok || hold) return;
    const t = setTimeout(go, 2100);
    return () => clearTimeout(t);
  }, [done, hold]);
  const key = (k: string) => setRaw((v) => (k === '⌫' ? v.slice(0, -1) : k === '−' ? (v.startsWith('−') ? v.slice(1) : `−${v}`) : k === '.' && v.includes('.') ? v : v.length < 8 ? v + k : v));
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      if (done) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } return; }
      if (p.type === 'choice' && /^[1-4]$/.test(e.key)) { const i = order[Number(e.key) - 1]!; setPick(i); submit({ type: 'choice', index: i }); }
      if (p.type === 'number') {
        if (/^[0-9.]$/.test(e.key)) key(e.key);
        if (e.key === '-') key('−');
        if (e.key === 'Backspace') key('⌫');
        if (e.key === 'Enter' && raw) { e.preventDefault(); submit({ type: 'number', raw }); }
      }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });
  return (
    <>
      {done?.ok && <p className={`cheer c${Math.min(8, combo)}`} aria-hidden>{gold ? 'GOLD!!' : cheer(combo)}</p>}
      <article className={`lock ${done ? (done.ok ? 'ok' : 'ng') : ''} ${gold ? 'gold' : ''}`}>
        {gold && <p className="gold-tag">金のロック</p>}
        <h2>{p.q}</h2>
        {p.table && <div className="table"><table><tbody>{p.table.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody></table></div>}
        <div inert={done !== null}>
          {p.type === 'choice' && <div className="choices">{order.map((i, k) => (
            <button key={i} className={`choice ${done ? (i === 0 ? 'right' : pick === i ? 'wrong' : 'dim') : ''}`} onClick={() => { setPick(i); submit({ type: 'choice', index: i }); }}><kbd>{k + 1}</kbd>{p.options[i]!.text}</button>
          ))}</div>}
          {p.type === 'number' && (
            <div className="dial">
              <output aria-label="入れた数">{raw || <span>?</span>}{p.unit && <small>{p.unit}</small>}</output>
              <div className="keys-pad">{['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '.'].map((k) => <button key={k} onClick={() => key(k)} aria-label={k === '−' ? 'マイナス' : k === '.' ? '小数点' : k}>{k}</button>)}</div>
              <div className="dial-go"><button onClick={() => key('⌫')} aria-label="1文字消す">⌫</button><button className="main" disabled={!raw} onClick={() => submit({ type: 'number', raw })}>回す</button></div>
            </div>
          )}
          {p.type === 'order' && (
            <div className={`order ${p.joiner ? 'inline' : ''}`}>
              <div className="line" aria-label="つないだ順">{parts.length ? parts.map((x) => <button key={x} onClick={() => setParts(parts.filter((y) => y !== x))}>{x}</button>) : <span>下の言葉を順にタップ</span>}</div>
              <div className="pool">{pool.filter((x) => !parts.includes(x)).map((x) => <button key={x} onClick={() => setParts([...parts, x])}>{x}</button>)}</div>
              {parts.length === p.parts.length && <button className="main" onClick={() => submit({ type: 'order', parts })}>つなぐ</button>}
            </div>
          )}
        </div>
        {!done && (scan ? <ul className="scan">{rules.map((r) => <li key={r}>{r}</li>)}</ul> : <button className="scan-btn" onClick={() => { play('tap'); setScan(true); }}>スキャンする</button>)}
        <div role="status">{done && (
          <div className="after" onPointerDown={() => setHold(true)}>
            {done.ok ? <p>{p.why}</p> : <><p className="shut">まだ閉じている。鍵は <b>{correctText(p)}</b></p>{done.note && <p>{done.note}</p>}<p>{p.why}</p></>}
            <button className="main" autoFocus={!done.ok} onClick={go}>{last ? '扉を見る' : '次のロック'}</button>
          </div>
        )}</div>
      </article>
    </>
  );
}

/** あと少しで開くところ */
function Near({ run, open: n, total }: { run: RunPanel; open: number; total: number }) {
  const { open, startRun } = useGame();
  const rest = total - n;
  return (
    <div className="run end near" style={{ '--c': place(run.place).color } as React.CSSProperties}>
      <div className="end-box">
        <p className="ratio"><b>{n}</b> / {total}</p>
        <h2>{rest === 1 ? 'あと、ひとつ！' : rest <= 3 ? `あと${rest}つで、開く。` : '仕掛けの形が、見えてきた。'}</h2>
        <p>{total}つ全部を1回で開けると、扉が動く。閉じていたロックは、次もかならず現れる。ほかは、入れかわるかもしれない。</p>
        <div className="row">
          <button className="main" autoFocus onClick={() => travel('lock', () => (run.step ? startRun(run.place) : open({ ...run, seed: run.seed + 7919 })))}>もう一度いく</button>
          <button className="ghost" onClick={() => travel('warp', () => open(null))}>いったん離れる</button>
        </div>
      </div>
    </div>
  );
}

function Count({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    const t = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / 900);
      setV(Math.round(to * (1 - (1 - k) ** 3)));
      if (k === 1) clearInterval(t);
    }, 33);
    return () => clearInterval(t);
  }, [to]);
  return <>{v}</>;
}

/** 全部開けた。CLEAR → ビット → 宝箱 → 残り、の順に見せる */
function Clear({ run, lucky, total }: { run: RunPanel; lucky: boolean; total: number }) {
  const { open, win, save, burst } = useGame();
  const [w, setW] = useState<Win | null>(null);
  const [step, setStep] = useState(0);
  const [chest, setChest] = useState<'shut' | 'shake' | 'open'>('shut');
  const once = useRef(false);
  const p = place(run.place), [x, z] = AREA[run.place];
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    setW(win(run.place, run.step, lucky));
    play('clear');
    if (run.step) [0, 260, 520].forEach((t, i) => setTimeout(() => burst([x - 3 + i * 3, 6 + (i % 2) * 1.5, z - 1], 1.25, i === 1 ? '#ffd84d' : p.color), t));
    setTimeout(() => { setStep(1); play('coin'); }, 1150);
    setTimeout(() => setStep(2), 2000);
  }, []);
  const crack = () => {
    if (chest !== 'shut') return;
    setChest('shake');
    play('charge');
    setTimeout(() => {
      setChest('open');
      play(w?.item?.rarity === 'L' ? 'legend' : 'open');
    }, 1250);
  };
  const bar = run.step ? toPhaseUp(run.place, save.places[run.place], save.first) : null;
  const ready = !w?.item || chest === 'open';
  return (
    <div className="run end clear" style={{ '--c': run.step ? p.color : '#7df0ff' } as React.CSSProperties}>
      <div className="rays" aria-hidden />
      <Confetti n={1} power={1.5} colors={[...PARTY, p.color]} />
      {chest === 'open' && w?.item && <Confetti n={2} power={{ N: 0.6, R: 1.1, L: 2.2 }[w.item.rarity]} colors={w.item.rarity === 'L' ? ['#ffd84d', '#fff3b8', '#ffffff'] : PARTY} />}
      <div className="end-box">
        <h2 className="slam" aria-label="クリア！">{[...'CLEAR!!'].map((c, i) => <span key={i} style={{ animationDelay: `${i * 0.06}s` }}>{c}</span>)}</h2>
        <p className="ratio"><b>{total}</b> / {total}</p>
        {step >= 1 && w && <p className="bits"><i />+<Count to={w.bits} />{w.lucky && <em>金のロック</em>}</p>}
        {step >= 2 && w?.item && (
          <button className={`loot ${chest} r${chest === 'open' ? w.item.rarity : ''}`} onClick={crack} disabled={chest !== 'shut'} autoFocus>
            <Chest />
            <span role="status">{chest === 'open' ? <><em>{RARITY[w.item.rarity]}</em><b>{w.item.name}</b><small>{w.item.kind === 'plaza' ? '広場に置かれた' : '「身じたく」で身につけられる'}</small></> : chest === 'shake' ? '……' : '押して宝箱を開ける'}</span>
          </button>
        )}
        {step >= 2 && ready && w && (
          <>
            {w.up ? <p className="omen">島が、ふるえている……</p> : bar && <Gauge done={bar.done} total={bar.total} to={goalName(save.places[run.place].phase)} />}
            <button className="main big" autoFocus onClick={() => open(w.up ? { kind: 'phaseup', place: run.place, ...w.up } : null)}>{w.up ? '見届ける' : '島に戻る'}</button>
          </>
        )}
      </div>
    </div>
  );
}

export function Gauge({ done, total, to }: { done: number; total: number; to: string }) {
  return (
    <div className="gauge">
      <span>{Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? (i === done - 1 ? 'on last' : 'on') : ''} />)}</span>
      <p>{to} まで あと <b>{total - done}</b></p>
    </div>
  );
}

export function PhaseUp({ panel }: { panel: Extract<Panel, { kind: 'phaseup' }> }) {
  const { open, burst } = useGame();
  const p = place(panel.place), [x, z] = AREA[panel.place];
  const [to] = useState(panel.to);
  const [step, setStep] = useState(0);
  useEffect(() => {
    play('charge');
    const ts = [
      setTimeout(() => {
        // この瞬間に、建物が新しい姿になる
        useGame.setState({ panel: { ...panel, from: to } });
        setStep(1);
        play('phaseup');
      }, 1700),
      ...Array.from({ length: 11 }, (_, i) => setTimeout(() => burst([x - 6 + Math.random() * 12, 6 + Math.random() * 4.5, z - 2 + Math.random() * 2], 1.5, [p.color, '#ffd84d', '#ff5f8f', '#5fd4ff'][i % 4]!), 1750 + i * 330)),
      setTimeout(() => setStep(2), 3300),
    ];
    return () => ts.forEach(clearTimeout);
  }, []);
  return (
    <div className={`phaseup s${step}`} style={{ '--c': p.color } as React.CSSProperties}>
      {step === 0 && <p className="omen" role="status">{p.name}が、変わろうとしている……</p>}
      {step > 0 && (
        <>
          <Confetti n={step} power={step === 1 ? 2.6 : 1.4} colors={[...PARTY, p.color]} />
          <h1 aria-label={to === LAST ? 'オールクリア！' : 'フェーズアップ！'}>{(to === LAST ? ['ALL', 'CLEAR!!'] : ['PHASE', 'UP!!']).map((l, r) => <span key={l}>{[...l].map((c, i) => <i key={i} style={{ animationDelay: `${(r * 5 + i) * 0.055}s` }}>{c}</i>)}</span>)}</h1>
          <p className="num" role="status">{to === LAST ? <b>{p.name}</b> : <><span>PHASE {to - 1}</span><b>{phaseName(to)}</b></>}</p>
        </>
      )}
      {step === 2 && (
        <div className="phase-note">
          <p>{p.upgrades[to - 2]}</p>
          <button className="main big" autoFocus onClick={() => travel('warp', () => open(null))}>島に戻る</button>
        </div>
      )}
    </div>
  );
}

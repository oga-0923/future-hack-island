import { useMemo, useState } from 'react';
import { subject } from '../content/subjects';
import type { Problem, SubjectId } from '../content/types';
import { problem, UNITS } from '../content/units';
import { correctText, judge, shuffle, type Answer } from '../engine/judge';
import type { Confidence } from '../engine/review';
import { useGame } from '../store';
import { play } from './sound';

export const LEVEL = { basic: '基本', standard: '標準', advanced: '応用', bridge: '高校への橋' } as const;
const CONF: [Confidence, string][] = [['sure', '自信がある'], ['maybe', 'たぶん'], ['guess', '勘']];

export function Quiz({ ids, title, subjectId }: { ids: string[]; title: string; subjectId: SubjectId | null }) {
  const [at, setAt] = useState(0);
  const [log, setLog] = useState<{ ok: boolean; c: Confidence }[]>([]);
  const open = useGame((s) => s.open);
  const p = problem(ids[at] ?? '');
  if (!p) return <Result ids={ids} log={log} title={title} subjectId={subjectId} />;
  const u = UNITS.find((x) => x.problems.includes(p))!;
  return (
    <div className="full" style={{ '--c': subject(u.subject).color } as React.CSSProperties}>
      <header className="bar">
        <button className="ghost" onClick={() => open(null)}>中断する</button>
        <span>{title}</span>
        <span className="count">{at + 1} / {ids.length}</span>
      </header>
      <div className="track"><i style={{ width: `${(at / ids.length) * 100}%` }} /></div>
      <One key={p.id} p={p} label={`${subject(u.subject).name}・${u.title}`} seed={log.length + ids.length} onDone={(r) => { setLog([...log, r]); setAt(at + 1); }} last={at + 1 === ids.length} />
    </div>
  );
}

function One({ p, label, seed, onDone, last }: { p: Problem; label: string; seed: number; onDone: (r: { ok: boolean; c: Confidence }) => void; last: boolean }) {
  const [pick, setPick] = useState<number | null>(null);
  const [raw, setRaw] = useState('');
  const [parts, setParts] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState<{ ok: boolean; note?: string; c: Confidence } | null>(null);
  const answer = useGame((s) => s.answer);
  const order = useMemo(() => shuffle(p.type === 'choice' ? p.options.map((_, i) => i) : [], p.id.length * 31 + seed + p.q.length), [p, seed]);
  const pool = useMemo(() => {
    if (p.type !== 'order') return [];
    const s = shuffle(p.parts, p.q.length + seed);
    return s.join() === p.parts.join() ? [...s.slice(1), s[0]!] : s;
  }, [p, seed]);
  const ready = p.type === 'choice' ? pick !== null : p.type === 'number' ? raw.trim() !== '' : parts.length === p.parts.length;
  const submit = (c: Confidence) => {
    const a: Answer = p.type === 'choice' ? { type: 'choice', index: pick! } : p.type === 'number' ? { type: 'number', raw } : { type: 'order', parts };
    const r = judge(p, a);
    play(r.ok ? 'ok' : 'ng');
    answer(p.id, r.ok, hint && c === 'sure' ? 'maybe' : c);
    setDone({ ...r, c });
  };
  return (
    <article className="problem">
      <p className="meta"><span className={`level ${p.level}`}>{LEVEL[p.level]}</span>{label}</p>
      <h2>{p.q}</h2>
      {p.table && <div className="table"><table><tbody>{p.table.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody></table></div>}
      <div inert={done !== null}>
        {p.type === 'choice' && <div className="choices" role="radiogroup" aria-label="選択肢">{order.map((i) => (
          <button key={i} role="radio" aria-checked={pick === i} className={`choice ${done ? (i === 0 ? 'right' : pick === i ? 'wrong' : '') : ''}`} onClick={() => setPick(i)}>{p.options[i]!.text}</button>
        ))}</div>}
        {p.type === 'number' && <label className="number"><input inputMode="text" autoComplete="off" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="答え" aria-label="答えの数" />{p.unit}<small>分数は 3/10 のように入力できます</small></label>}
        {p.type === 'order' && (
          <div className={`order ${p.joiner ? 'inline' : ''}`}>
            <div className="line" aria-label="並べた順">{parts.length ? parts.map((x) => <button key={x} onClick={() => setParts(parts.filter((y) => y !== x))}>{x}</button>) : <span>下から順に選ぶと、ここに並びます</span>}</div>
            <div className="pool">{pool.filter((x) => !parts.includes(x)).map((x) => <button key={x} onClick={() => setParts([...parts, x])}>{x}</button>)}</div>
          </div>
        )}
      </div>
      {!done && (
        <div className="submit">
          {hint ? <p className="hint">{p.hint}</p> : <button className="ghost" onClick={() => setHint(true)}>考え方を見る</button>}
          <p id="conf">答えの自信はどのくらい？ 選ぶと答え合わせをします</p>
          <div className="conf" role="group" aria-labelledby="conf">{CONF.map(([c, t]) => <button key={c} disabled={!ready} onClick={() => submit(c)}>{t}</button>)}</div>
        </div>
      )}
      <div role="status">{done && (
        <div className={`explain ${done.ok ? 'ok' : 'ng'}`}>
          <h3>{done.ok ? (done.c === 'guess' ? '合っている。理由も確かめておこう' : '合っている') : done.c === 'sure' ? '思い込みを見つけた' : 'もう一歩'}</h3>
          {!done.ok && done.note && <p>{done.note}</p>}
          {!done.ok && <p>答え：<b>{correctText(p)}</b></p>}
          <p>{p.why}</p>
          <button className="main" autoFocus onClick={() => onDone(done)}>{last ? '結果を見る' : '次へ'}</button>
        </div>
      )}</div>
    </article>
  );
}

function Result({ ids, log, title, subjectId }: { ids: string[]; log: { ok: boolean; c: Confidence }[]; title: string; subjectId: SubjectId | null }) {
  const open = useGame((s) => s.open);
  const ng = ids.filter((_, i) => !log[i]!.ok);
  const sure = log.filter((l) => l.c === 'sure'), surprises = sure.filter((l) => !l.ok).length;
  return (
    <div className="full result-page" style={{ '--c': subjectId ? subject(subjectId).color : '#f2674a' } as React.CSSProperties}>
      <article className="problem">
        <p className="meta">{title}</p>
        <h2>{ng.length === 0 ? '全部、自分の力で解けた。' : `${ids.length}問のうち、${log.length - ng.length}問が解けた。`}</h2>
        <ul className="facts">
          {surprises > 0 && <li>「自信がある」と答えて違ったのが <b>{surprises}問</b>。ここが、いちばん伸びるところ。</li>}
          {surprises === 0 && sure.length > 0 && <li>「自信がある」と答えた {sure.length}問は、すべて合っていた。自分の力を正しく見積もれている。</li>}
          <li>解いた問題は、日をおいて「復習」に戻ってくる。忘れかけたころに思い出すと、残りやすい。</li>
        </ul>
        <div className="row">
          {ng.length > 0 && <button className="main" onClick={() => open({ kind: 'quiz', ids: ng, title: '解き直し', subject: subjectId })}>違った {ng.length}問を解き直す</button>}
          <button className={ng.length ? 'ghost' : 'main'} onClick={() => open(null)}>島に戻る</button>
        </div>
      </article>
    </div>
  );
}

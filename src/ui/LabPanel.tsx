import { useState } from 'react';
import { dye } from '../content/build';
import { place } from '../content/places';
import { ARGUMENT, argumentOk, current, demand, ENGLISH, LINEAR, linearOk, MARKET, marketOk, OHM, ohmOk, OHMS, ROUNDS, supply, VOLTS } from '../engine/labs';
import { shuffle } from '../engine/judge';
import { freshLab, useGame, type LabState, type PlaceId } from '../store';
import { AREA } from '../world/layout';
import { travel } from './Scene';
import { play } from './sound';

const sign = (n: number) => String(n).replace('-', '−');
/** x の係数。1 は書かない */
const coef = (a: number) => (a === 1 ? '' : a === -1 ? '−' : sign(a));

function Slider({ label, value, min, max, step, onChange, show }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show: string }) {
  const move = (d: number) => onChange(Math.min(max, Math.max(min, value + d * step)));
  return (
    <div className="slider">
      <span className="slider-label">{label}</span>
      <button className="step" onClick={() => move(-1)} aria-label={`${label}を減らす`}>−</button>
      <input type="range" aria-label={label} aria-valuetext={show} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <button className="step" onClick={() => move(1)} aria-label={`${label}を増やす`}>＋</button>
      <b>{show}</b>
    </div>
  );
}
function Pick<T extends string | number>({ label, items, value, onPick, show, column }: { label: string; items: T[]; value: T | null; onPick: (v: T) => void; show?: (v: T) => string; column?: boolean }) {
  return (
    <fieldset className="pick">
      <legend>{label}</legend>
      <div className={column ? 'pick-col' : 'pick-row'}>
        {items.map((v) => <button key={v} className="opt" aria-pressed={v === value} onClick={() => onPick(v)}>{show ? show(v) : v}</button>)}
      </div>
    </fieldset>
  );
}

/** 体験の結果を、住人のひと言で返す */
function check(id: PlaceId, l: LabState): { ok: boolean; text: string } {
  const i = l.round;
  if (id === 'math') {
    if (linearOk(i, l.a, l.b)) return { ok: true, text: `y = ${coef(l.a)}x ${l.b < 0 ? '−' : '+'} ${Math.abs(l.b)}。2点を通る光は、これ1本だけだ。` };
    const n = LINEAR[i]!.points.filter(([x, y]) => l.a * x + l.b === y).length;
    return { ok: false, text: n ? '1枚には当たった。その点を通ったまま、傾きだけ変えるには？' : '2枚とも外れている。まず片方の点を通すことだけ考えてみよう。' };
  }
  if (id === 'science') {
    const { total } = current(i, l.volt, l.ohm), t = OHM[i]!.target;
    if (ohmOk(i, l.volt, l.ohm)) return { ok: true, text: `${total} A、ぴったり。式にすると ${l.volt} V ÷ ${l.ohm} Ω = ${Math.round((l.volt / l.ohm) * 100) / 100} A${OHM[i]!.parallel ? '。上の列の 0.4 A と合わせて 0.7 A' : ''}。` };
    return { ok: false, text: total > t ? `流れすぎ。目標より ${Math.round((total - t) * 100) / 100} A 多い。何を変えれば減る？` : `足りない。目標まであと ${Math.round((t - total) * 100) / 100} A。` };
  }
  if (id === 'social') {
    const d = demand(i, l.price), s = supply(i, l.price);
    if (marketOk(i, l.price)) return { ok: true, text: `${l.price}円で、買いたい量も売りたい量も ${d} 個。売れ残りも品切れもありません。` };
    return { ok: false, text: s > d ? `${s - d} 個、売れ残りました。売り手は値段をどうしたくなるでしょう。` : `${d - s} 個、足りませんでした。もう少し高くても買う、という声もあります。` };
  }
  if (id === 'japanese') {
    const r = ARGUMENT[i]!;
    if (!l.evidence || !l.reason) return { ok: false, text: '二枚とも置いてみて。片方だけでは渡れないの。' };
    if (argumentOk(i, l.evidence, l.reason)) return { ok: true, text: 'しっかり支えている。事実があって、主張までの道すじも見える。' };
    return { ok: false, text: r.evidence.find((c) => c.text === l.evidence)?.note ?? r.reason.find((c) => c.text === l.reason)?.note ?? '' };
  }
  const r = ENGLISH[i]!;
  const picks = r.slots.map((_, k) => l.picks[k] ?? null);
  if (picks.some((p) => p === null)) return { ok: false, text: '空いているところが残ってる。全部うめてから飛ばそう。' };
  const to = r.go(picks as number[]);
  if (to === r.target) return { ok: true, text: `Tower ${to}. 伝わった！ 比べる相手がはっきりしてる。` };
  return { ok: false, text: to ? `Tower ${to} へ行っちゃった。文は通じてる。ただ、ねらいの塔とちがう。` : r.slots.map((s, k) => s[picks[k]!]!.note).find(Boolean) ?? 'その条件に合う塔がない。2つの条件を見直してみよう。' };
}

export function LabPanel({ id }: { id: PlaceId }) {
  const { lab, setLab, open, boot, burst } = useGame();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const s = place(id), i = lab.round, [ax, az] = AREA[id];
  const set = (p: Partial<LabState>) => {
    setMsg(null);
    setLab({ ...p, result: 'none', flight: null });
  };
  const run = () => {
    const r = check(id, lab);
    play(r.ok ? { combo: i + 2 } : 'ng');
    if (r.ok) burst([ax, 4, az], 0.7 + i * 0.25, s.color);
    setMsg(r);
    const e = ENGLISH[i]!;
    const full = e.slots.every((_, k) => lab.picks[k] !== null);
    setLab({ result: r.ok ? 'ok' : 'ng', flight: id === 'english' && full ? e.go(lab.picks.slice(0, e.slots.length) as number[]) : null });
  };
  const next = () => {
    setMsg(null);
    if (i + 1 < ROUNDS) return useGame.setState({ lab: freshLab(i + 1) });
    play('restore');
    burst([ax, 5, az], 1.5, '#ffd84d');
    boot(id);
  };
  const say = { math: LINEAR, science: OHM, social: MARKET, japanese: ARGUMENT, english: ENGLISH }[id][i]!.say;
  const locked = msg?.ok ?? false;
  return (
    <section className="sheet lab" style={{ '--c': dye(s.color) } as React.CSSProperties} aria-label={`${s.name}の装置`}>
      <header>
        <span className="tag">{s.name}</span>
        <span className="dots" aria-label={`${i + 1}段階目、全${ROUNDS}段階`}>{Array.from({ length: ROUNDS }, (_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</span>
        <button className="ghost" onClick={() => travel('warp', () => open(null))}>島に戻る</button>
      </header>
      <p className="say">{say}</p>
      <div className="controls" inert={locked}>
        {id === 'math' && (
          <>
            <p className="formula">y = <b>{coef(lab.a)}</b>x {lab.b < 0 ? '−' : '+'} <b>{Math.abs(lab.b)}</b></p>
            <Slider label="傾き" value={lab.a} min={-3} max={3} step={0.5} onChange={(a) => set({ a })} show={sign(lab.a)} />
            <Slider label="始まりの高さ" value={lab.b} min={-4} max={8} step={1} onChange={(b) => set({ b })} show={sign(lab.b)} />
          </>
        )}
        {id === 'science' && (
          <>
            {OHM[i]!.fixV ? <p className="fixed">電圧 {OHM[i]!.fixV} V（固定）</p> : <Pick label="電圧" items={VOLTS} value={lab.volt} onPick={(volt) => set({ volt })} show={(v) => `${v} V`} />}
            {OHM[i]!.fixR ? <p className="fixed">抵抗 {OHM[i]!.fixR} Ω（固定）</p> : <Pick label={OHM[i]!.parallel ? '下の列の抵抗' : '抵抗'} items={OHMS} value={lab.ohm} onPick={(ohm) => set({ ohm })} show={(v) => `${v} Ω`} />}
            <p className="goal">目標 <b>{OHM[i]!.target} A</b></p>
          </>
        )}
        {id === 'social' && <Slider label="値段" value={lab.price} min={100} max={600} step={50} onChange={(price) => set({ price })} show={`${lab.price}円`} />}
        {id === 'japanese' && (
          <>
            <p className="claim"><span>主張</span>{ARGUMENT[i]!.claim}</p>
            <Pick label="根拠（事実）" column items={shuffle(ARGUMENT[i]!.evidence.map((c) => c.text), 11 + i)} value={lab.evidence} onPick={(evidence) => set({ evidence })} />
            <Pick label="理由づけ" column items={shuffle(ARGUMENT[i]!.reason.map((c) => c.text), 23 + i)} value={lab.reason} onPick={(reason) => set({ reason })} />
          </>
        )}
        {id === 'english' && (() => {
          const e = ENGLISH[i]!;
          const word = (k: number) => (lab.picks[k] === null || lab.picks[k] === undefined ? '＿＿＿' : e.slots[k]![lab.picks[k]!]!.text);
          return (
            <>
              <p className="english" lang="en">{e.before} <b>{word(0)}</b> {e.mid} {e.mid && <b>{word(1)}</b>} {e.after}</p>
              {e.slots.map((o, k) => <Pick key={`${i}-${k}`} label={e.slots.length > 1 ? `${k + 1}つ目` : '入れる言葉'} items={shuffle(o.map((_, n) => n), 5 + i * 3 + k)} value={lab.picks[k] ?? null} onPick={(n) => set({ picks: lab.picks.map((p, m) => (m === k ? n : p)) })} show={(n) => o[n]!.text} />)}
            </>
          );
        })()}
      </div>
      <div role="status">{msg && <p className={`result ${msg.ok ? 'ok' : 'ng'}`}>{msg.text}</p>}</div>
      <footer>{locked ? <button className="main" onClick={next}>{i + 1 < ROUNDS ? '次の段階へ' : '起動する'}</button> : <button className="main" onClick={run}>試す</button>}</footer>
    </section>
  );
}

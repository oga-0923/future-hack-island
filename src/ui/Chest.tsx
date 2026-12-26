import { useEffect, useRef, useState } from 'react';
import type { Rarity } from '../content/items';
import { useGame } from '../store';
import { chest } from '../world/portrait';
import { play } from './sound';

/** 奥の部分（光・ふた・内側） */
const Back = () => (
  <svg className="chest" viewBox="0 0 200 180" aria-hidden>
    <defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--lit)" stopOpacity=".95" /><stop offset="1" stopColor="var(--lit)" stopOpacity="0" /></linearGradient></defs>
    <g className="beam">{[-34, -20, -7, 7, 20, 34].map((a, i) => <path key={a} d={`M${100 + a * 0.9} 90L${100 + a * 2.3} ${-22 - (i % 3) * 14}h${11 + (i % 2) * 9}L${106 + a} 90z`} fill="url(#beam)" />)}</g>
    <image className="lid" href={chest('lid')} width="200" height="180" />
    <g className="inside"><path d="M26 92 L34 78 H166 L174 92 Z" fill="#2a1d15" /><ellipse cx="100" cy="88" rx="58" ry="8" fill="var(--lit)" opacity=".85" /></g>
  </svg>
);
/** 手前の部分。お宝は、奥と手前の間からせり上がる */
const Front = () => <svg className="chest front" viewBox="0 0 200 180" aria-hidden><image href={chest('base')} width="200" height="180" /><image className="clasp" href={chest('clasp')} width="200" height="180" /></svg>;

/** ふるえる → ふたがゆっくり開く → お宝がせり上がる、の区切り（ミリ秒）。CSS の長さとそろえる */
const BEAT = { shake: 1100, lid: 1500, rise: 1300 };
type Step = 'shut' | 'shake' | 'open' | 'out' | 'done';
/** 宝箱。押すと開きはじめ、名前まで見せ終えたら onDone を呼ぶ */
export function Treasure({ rarity, tag, name, note, art, onOut, onDone }: { rarity: Rarity; tag: string; name: string; note: string; art: React.ReactNode; onOut?: () => void; onDone: () => void }) {
  const calm = useGame((s) => s.save.settings.calm), [step, setStep] = useState<Step>('shut');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const crack = () => {
    if (step !== 'shut') return;
    const k = calm || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.15 : 1, at = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms * k));
    setStep('shake');
    play('rattle');
    at(BEAT.shake, () => { setStep('open'); play('creak'); });
    at(BEAT.shake + BEAT.lid, () => { setStep('out'); play(rarity === 'L' ? 'legend' : 'open'); onOut?.(); });
    at(BEAT.shake + BEAT.lid + BEAT.rise, () => { setStep('done'); onDone(); });
  };
  const seen = step === 'out' || step === 'done';
  return (
    <button className={`loot ${step} r${step === 'shut' || step === 'shake' ? '' : rarity}`} onClick={crack} disabled={step !== 'shut'} autoFocus>
      <span className="coffer"><Back /><span className="prize">{art}</span><Front /></span>
      <span className="say" role="status">{seen ? <><em>{tag}</em><b>{name}</b><small>{note}</small></> : step === 'shut' ? '押して宝箱を開ける' : '……'}</span>
    </button>
  );
}

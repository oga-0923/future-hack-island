import { useEffect, useRef, useState } from 'react';
import type { Rarity } from '../content/items';
import { useGame } from '../store';
import { play } from './sound';

/** 奥の部分（光・ふた・内側） */
const Back = () => (
  <svg className="chest" viewBox="0 0 200 180" aria-hidden>
    <g className="beam"><path d="M58 92 L8 -30 H192 L142 92 Z" fill="var(--lit)" opacity=".45" /><path d="M76 92 L52 -30 H148 L124 92 Z" fill="#fff" opacity=".6" /></g>
    <g className="lid">
      <path d="M22 88 V66 Q22 26 62 26 H138 Q178 26 178 66 V88 Z" fill="#a8642f" />
      <path d="M22 66 Q22 26 62 26 H138 Q178 26 178 66 Z" fill="#c47c3f" />
      <path d="M40 34 Q30 48 30 88 H50 Q50 46 60 26 Q48 27 40 34 Z M160 34 Q170 48 170 88 H150 Q150 46 140 26 Q152 27 160 34 Z" fill="#ffc93c" />
      <path d="M18 78 H182 V92 H18 Z" fill="#ffd84d" />
    </g>
    <g className="inside"><path d="M26 92 L36 74 H164 L174 92 Z" fill="#5a3218" /><ellipse cx="100" cy="88" rx="62" ry="13" fill="var(--lit)" /></g>
  </svg>
);
/** 手前の部分。お宝は、奥と手前の間からせり上がる */
const Front = () => (
  <svg className="chest front" viewBox="0 0 200 180" aria-hidden>
    <path d="M22 90 H178 V158 Q178 168 168 168 H32 Q22 168 22 158 Z" fill="#a8642f" />
    <path d="M22 112 H178 M22 138 H178" stroke="#86491f" strokeWidth="4" />
    <path d="M30 90 H50 V168 H32 Q30 168 30 160 Z M150 90 H170 V160 Q170 168 168 168 H150 Z" fill="#ffc93c" />
    <path d="M18 90 H182 V102 H18 Z" fill="#ffd84d" />
    <g className="clasp"><rect x="82" y="78" width="36" height="42" rx="7" fill="#fff3b8" stroke="#16243a" strokeWidth="5" /><circle cx="100" cy="95" r="6" fill="#16243a" /><path d="M97 97 H103 L105 110 H95 Z" fill="#16243a" /></g>
  </svg>
);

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

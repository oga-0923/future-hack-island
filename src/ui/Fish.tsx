// 釣りの画面。竿とうきは3D（world/town.tsx の Rod）が、control.rod を見て動かす
import { useEffect, useRef, useState } from 'react';
import { nameOf } from '../content/goods';
import { BAIT, GOLD_PRICE, mendPrice, ODDS, type Catch } from '../engine/fish';
import { useGame } from '../store';
import { control } from '../world/control';
import { fishAt, spotOf } from '../world/town';
import { Treasure } from './Chest';
import { Confetti } from './Confetti';
import { Pic, Prize } from './Pic';
import { play } from './sound';

type Step = 'idle' | 'wait' | 'bite' | 'pull' | 'show';
const GOLDS = ['#ffd84d', '#fff3b8', '#ffffff'];
const pct = (n: number) => `${n / 10}%`;

export function FishPanel({ demo }: { demo?: Catch }) {
  const { save, open } = useGame();
  const [step, setStep] = useState<Step>(demo ? 'show' : 'idle'), [note, setNote] = useState(''), [got, setGot] = useState<Catch | null>(demo ?? null), [ready, setReady] = useState(!!demo && demo.kind !== 'chest');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const to = (s: Step) => { control.rod = s === 'show' ? 'idle' : s; setStep(s); };
  const later = (ms: number, f: () => void) => { clearTimeout(timer.current); timer.current = setTimeout(f, ms); };
  useEffect(() => {
    const p = spotOf(useGame.getState().save.town);
    if (p) { const [x, z, a] = fishAt(p); control.pos.set(x, 0, z); control.ry = a; control.target = null; control.via = []; }
    control.rod = 'idle';
    return () => { clearTimeout(timer.current); control.rod = 'idle'; };
  }, []);
  const cast = () => {
    setNote('');
    to('wait');
    play('cast');
    later(1300 + Math.random() * 2300, () => {
      to('bite');
      play('bite');
      // 逃しても、エサは減らない
      later(save.settings.calm ? 4000 : 1800, () => { to('idle'); setNote('逃げられた！ エサは残っている。'); play('ng'); });
    });
  };
  const pull = () => {
    if (step === 'wait') { clearTimeout(timer.current); to('idle'); setNote('早すぎた。うきが沈んだら引こう。エサは残っている。'); return; }
    // 結果はこの時点で保存される。演出の途中で閉じても、なくならない
    const c = useGame.getState().fishUp();
    if (!c) { to('idle'); return; }
    to('pull');
    play('splash');
    later(750, () => { setGot(c); setReady(c.kind !== 'chest'); to('show'); if (c.kind === 'gold') play('legend'); else if (c.kind !== 'chest') play('tap'); });
  };
  const n = save.fish.bait;
  const again = () => { setGot(null); to('idle'); if (useGame.getState().save.fish.bait > 0) cast(); };
  if (step === 'show' && got) {
    const raw = got.kind === 'boots' || got.kind === 'broken', gold = got.kind === 'gold';
    return (
      <div className={`run end catch ${gold ? 'gold' : ''}`} style={{ '--c': '#4c8dff' } as React.CSSProperties}>
        {!raw && <div className="rays" aria-hidden />}
        {gold && <Confetti n={3} power={2.4} colors={GOLDS} />}
        {got.kind === 'chest' && ready && <Confetti n={4} power={1.1} colors={GOLDS} />}
        <div className="end-box">
          {gold && <h2 className="slam">1000分の1!!</h2>}
          {got.kind === 'chest'
            ? <><p className="ratio">宝箱が釣れた！</p><Treasure rarity="R" tag="新品" name={nameOf(got.id)} note="「町をつくる」か「模様替え」で置ける" art={<Prize id={got.id} />} onDone={() => setReady(true)} /></>
            : <div className={`haul ${got.kind}`} role="status"><Pic id={got.id} raw={raw} /><b>{raw ? (got.kind === 'boots' ? '長靴' : `こわれた${nameOf(got.id)}`) : nameOf(got.id)}</b><small>{gold ? `飾っても、ショップで ${GOLD_PRICE}ビットで売ってもいい` : `ショップに持っていくと、${mendPrice(got.id)}ビットで新品の「${nameOf(got.id)}」になる`}</small></div>}
          {ready && <>
            <button className="main big" autoFocus onClick={n ? again : () => open(null)}>{n ? `もう1回釣る（エサ ${n}）` : '町に戻る'}</button>
            {n > 0 && <button className="ghost lite" onClick={() => open(null)}>ここまでにする</button>}
          </>}
        </div>
      </div>
    );
  }
  return (
    <section className="fish" aria-label="釣りスポット">
      {step === 'bite' && <p className="hit" aria-hidden>!</p>}
      <div className="fish-bar">
        <p role="status">{step === 'bite' ? 'いまだ！' : step === 'pull' ? '……！' : step === 'wait' ? 'うきが沈むのを待つ……' : note || (n ? '糸をたらしてみよう。' : `エサがない。島で CLEAR すると、${BAIT.clear}つもらえる。`)}</p>
        <button className={`main big ${step === 'bite' ? 'now' : ''}`} autoFocus disabled={step === 'pull' || (step === 'idle' && !n)} onClick={step === 'idle' ? cast : pull}>{step === 'idle' ? '釣る' : '引く！'}</button>
        <p className="bait">エサ <b>{n}</b></p>
        {step === 'idle' && <button onClick={() => { play('tap'); open(null); }}>やめる</button>}
      </div>
      {step === 'idle' && <details><summary>何が釣れる？</summary><p>長靴 {pct(ODDS.boots)}・こわれもの {pct(ODDS.broken)}・宝箱 {pct(ODDS.chest)}・黄金の品 {pct(ODDS.gold)}（1000回に1回）。何回釣っても、割合は変わらない。エサは島で CLEAR したときだけもらえて、ためておける。</p></details>}
    </section>
  );
}
/** 橋がかかる場面 */
export function BridgePanel() {
  const { open, patch, burst } = useGame(), [done, setDone] = useState(false);
  useEffect(() => {
    const quiet = useGame.getState().save.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), len = quiet ? 300 : 3600;
    control.built = 0;
    play('charge');
    let beat = 0;
    const t = setInterval(() => {
      control.built = Math.min(1, (performance.now() - t0) / len);
      if (!quiet && control.built * 9 > beat + 1) { beat += 1; play('knock'); }
      if (control.built < 1) return;
      clearInterval(t);
      patch(() => ({ bridge: true }));
      play('phaseup');
      if (!quiet) [0, 1, 2].forEach((i) => burst([i * 2 - 2, 4.4, 26 + i * 4], 1.1, '#ffd84d'));
      setDone(true);
    }, 33);
    return () => { clearInterval(t); control.built = 1; };
  }, []);
  return (
    <section className="bridge" role="status">
      <h2>{done ? '橋がかかった！' : '海の上に、道ができていく……'}</h2>
      {done && <><p>島とマイタウンが、歩いて行き来できるようになった。</p><div className="row"><button className="main" autoFocus onClick={() => { useGame.getState().stand(0, 16.6, 0); play('tap'); }}>橋のたもとへ</button><button onClick={() => open(null)}>あとで</button></div></>}
    </section>
  );
}

import { useState } from 'react';
import { dye } from '../content/build';
import { GUIDE, place, PLACES } from '../content/places';
import { goalName, LAST, next, phaseName, toPhaseUp } from '../engine/run';
import { useGame, type PlaceId } from '../store';
import { Gauge } from './Run';
import { travel } from './Scene';
import { play } from './sound';

const WELCOME = [
  '船の音が聞こえたから、来てみたよ。私はレオナ・ダビ。この島の設計者だ。',
  'ここには、不思議な場所が5つある。でも、仕掛けを動かせる人がいなくなって、ほとんど眠っている。',
  '答えを知っている人を待っていたわけじゃない。自分の手で、確かめようとする人だ。',
  'どこに何があるかは、言わないでおく。歩いて、さわって、見つけてくれ。',
];
export function Talk({ who, fresh }: { who: PlaceId | 'guide'; fresh?: boolean }) {
  const { save, patch, open, startLab, startRun } = useGame();
  const guide = who === 'guide', p = guide ? null : place(who), r = guide ? GUIDE : p!.resident;
  const [first] = useState(!save.met[who]);
  const [chat] = useState(() => Math.floor(Math.random() * 3));
  const [i, setI] = useState(0);
  const say = p ? p.chat[chat + 3 * (Math.min(save.places[p.id].phase, 4) - 1)]! : '';
  const on = p ? !!save.booted[p.id] : false;
  const n = p && on ? next(p.id, save.places[p.id], save.first) : null;
  const bar = p && on ? toPhaseUp(p.id, save.places[p.id], save.first) : null;
  const you = save.nickname ? `${save.nickname}、` : '';
  const lines = (() => {
    if (guide) {
      if (first) return WELCOME;
      const boot = PLACES.filter((x) => save.booted[x.id]).length, top = Math.max(...PLACES.map((x) => save.places[x.id].phase));
      if (boot === 0) return ['道の先に、気になるものはあったかい。近いところからで、かまわないよ。'];
      const all = PLACES.filter((x) => save.places[x.id].phase === LAST).length;
      if (all === PLACES.length) return [`${you}5本の光の柱が、全部そろったね。島は、もう眠らない。`, '設計したのは私だが、起こしたのはきみだ。……次は、きみが何かを設計する番かもしれないよ。'];
      if (all > 0) return [`光の柱が${all}本、空まで届いている。設計図の最後のページにだけ、描いておいたものだ。`, '5本そろった空を、私もまだ見たことがない。'];
      if (top > 1) return [`${you}見たよ、あの変わりよう。設計図には、あんな姿は描いていなかった。`, 'この島は、動かした人に合わせて育つらしい。'];
      return [`広場の柱が${boot}本、光っている。全部光ると、まん中が目を覚ますはずだ。`];
    }
    if (!on) return p!.intro;
    if (fresh) return [p!.booted];
    if (n!.kind === 'rematch') return [n!.index === 0 ? '……戻ってきたよ。前に、一度で開かなかったロックたちだ。' : 'まだ少し、残っている。', `今度は${n!.ids.length}つ。ここを抜ければ、何かが変わる気がする。`];
    if (save.places[p!.id].phase === LAST) return p!.farewell;
    if (n!.kind === 'fog') return [say, 'この先は、まだ霧が濃い。道ができたら、いちばんに知らせる。'];
    return [say];
  })();
  const last = i === lines.length - 1;
  const seen = () => patch((v) => ({ met: { ...v.met, [who]: true } }));
  const leave = () => { seen(); open(null); };
  return (
    <section className="talk" style={{ '--c': dye(p?.color ?? '#f2674a') } as React.CSSProperties} aria-label={`${r.name}との会話`}>
      <p className="who"><b>{r.name}</b><span>{r.role}</span>{p && on && <em>{phaseName(save.places[p.id].phase)}</em>}</p>
      <p className="line" aria-live="polite">{lines[i]}</p>
      {last && bar && !fresh && <Gauge done={bar.done} total={bar.total} to={goalName(save.places[p!.id].phase)} />}
      <div className="row">
        {!last && <button className="main" autoFocus onClick={() => { play('tap'); setI(i + 1); }}>次へ</button>}
        {last && guide && <button className="main" autoFocus onClick={leave}>{first ? '島を歩く' : 'また来る'}</button>}
        {last && p && !on && <button className="main" autoFocus onClick={() => { seen(); travel('warp', () => startLab(p.id)); }}>動かしてみる</button>}
        {last && p && n && n.kind !== 'fog' && <button className="main go" autoFocus onClick={() => { seen(); travel('lock', () => startRun(p.id)); }}>{n.kind === 'set' ? `「${n.set.code}」を開ける` : `${n.ids.length}つのロックに挑む`}</button>}
        {last && p && <button className="ghost" onClick={leave}>またあとで</button>}
        {last && p && on && !fresh && <button className="ghost" onClick={() => { seen(); travel('warp', () => startLab(p.id)); }}>装置で遊ぶ</button>}
      </div>
    </section>
  );
}

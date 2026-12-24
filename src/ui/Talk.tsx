import { useState } from 'react';
import { GUIDE, subject, SUBJECTS } from '../content/subjects';
import { unit } from '../content/units';
import type { SubjectId } from '../content/types';
import { useGame } from '../store';
import { play } from './sound';

const WELCOME = [
  '船の音が聞こえたから、来てみたよ。私はレオナ・ダビ。この島の設計者だ。',
  'ここには、未来を動かす5つの研究所がある。でも、仕組みを分かる人がいなくなって、ほとんど止まっている。',
  '答えを知っている人を待っていたわけじゃない。必要なのは、「なぜ動くのか」を自分で確かめる人だ。',
  '順番は任せる。気になるところから回ってくれ。迷ったら「マップ」から移動できる。',
];
function guideLines(done: number, name: string): string[] {
  const you = name ? `${name}、` : '';
  if (done === 0) return ['どこから始めてもいい。分野はちがっても、「仕組みを見つける」という点では、全部つながっているから。'];
  if (done < 5) return [`${you}広場の塔を見てごらん。明かりが${done}つ、戻っている。`, 'ひとつ分かると、別のところの見え方も変わる。それが学ぶことの、いちばん面白いところだと思うんだ。'];
  return [`${you}5つとも動きだした。塔の芯まで光が届いている。`, 'ここから先は、まだ地図にない場所だ。解いた問題は「手帳」にある。ときどき戻って、確かめておくといい。'];
}

export function Talk({ who }: { who: SubjectId | 'guide' }) {
  const { save, patch, open, startLab } = useGame();
  const isGuide = who === 'guide';
  const s = isGuide ? null : subject(who), u = s && unit(s.unitId);
  const [first] = useState(!save.met[who]);
  const done = SUBJECTS.filter((x) => save.labs[x.unitId]).length;
  const lines = isGuide ? (first ? WELCOME : guideLines(done, save.nickname)) : save.labs[u!.id] ? [u!.restored, 'おかげで助かった。装置はいつでも触っていい。問題のほうも、必要なときに使って。'] : u!.request;
  const [i, setI] = useState(0);
  const [bio, setBio] = useState(false);
  const r = isGuide ? GUIDE : s!.resident;
  const last = i === lines.length - 1;
  const seen = () => patch((v) => ({ met: { ...v.met, [who]: true } }));
  const leave = () => { seen(); open(null); };
  return (
    <section className="talk" style={{ '--c': s?.color ?? '#f2674a' } as React.CSSProperties} aria-label={`${r.name}との会話`}>
      <p className="who"><b>{r.name}</b><span>{r.role}</span><button className="ghost" onClick={() => setBio(!bio)} aria-expanded={bio}>人物の由来</button></p>
      {bio && <p className="bio">{r.bio}</p>}
      <p className="line" aria-live="polite">{lines[i]}</p>
      <div className="row">
        {!last && <button className="main" autoFocus onClick={() => { play('tap'); setI(i + 1); }}>次へ</button>}
        {last && isGuide && <button className="main" autoFocus onClick={leave}>{first ? '島を歩く' : 'また来る'}</button>}
        {last && s && u && (
          <>
            <button className="main" autoFocus onClick={() => { seen(); startLab(s.id); }}>{save.labs[u.id] ? '装置をもう一度動かす' : '装置を動かす'}</button>
            <button onClick={() => { seen(); open({ kind: 'quiz', ids: u.problems.map((p) => p.id), title: u.title, subject: s.id }); }}>問題を解く</button>
            <button className="ghost" onClick={leave}>またあとで</button>
          </>
        )}
      </div>
    </section>
  );
}

export function Summary({ id }: { id: SubjectId }) {
  const open = useGame((s) => s.open);
  const s = subject(id), u = unit(s.unitId);
  return (
    <section className="sheet" style={{ '--c': s.color } as React.CSSProperties} aria-label="まとめ">
      <p className="restored">{u.restored}</p>
      <h2>いま動かした仕組みの名前</h2>
      <dl>{u.summary.map((x) => <div key={x.term}><dt>{x.term}</dt><dd>{x.text}</dd></div>)}</dl>
      <h3>どこで使う？</h3>
      <p>{u.use}</p>
      <footer>
        <button className="main" onClick={() => open({ kind: 'quiz', ids: u.problems.map((p) => p.id), title: u.title, subject: id })}>問題で確かめる（{u.problems.length}問）</button>
        <button className="ghost" onClick={() => open(null)}>島に戻る</button>
      </footer>
    </section>
  );
}

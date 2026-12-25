// 画面が変わるときの演出。幕が閉じている間に場所を入れかえ、開いたら場所の名前が残る。
// 家は扉、町と島の間は乗船画面（2秒の舟の旅と、ひとことアドバイス）、マップは丸い窓、ロックは門扉。
// 行き先ごとに変えて、どこへ行くのかが見て分かるようにする
import { nextTip } from '../content/tips';
import { useGame, type Curtain, type Look, type Shift } from '../store';
import { control } from '../world/control';
import { Face } from './Face';
import { play } from './sound';

/** [閉じるまで, 閉じたまま見せる, 開くまで] ミリ秒。CSS の長さとそろえる */
const TIME: Record<Curtain, [number, number, number]> = { door: [820, 70, 480], boat: [400, 2000, 400], warp: [380, 70, 460], lock: [430, 70, 480] };
const quiet = () => useGame.getState().save.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function travel(kind: Curtain, act: () => void, say: { title?: string; sub?: string; look?: Look } = {}): void {
  const g = useGame.getState();
  if (g.shift) return;
  const { title = '', sub = '', look = null } = say, [out, hold, into] = quiet() ? [160, kind === 'boat' ? 2000 : 70, 160] : TIME[kind];
  const base = { kind, title, sub, look, tip: kind === 'boat' ? nextTip() : '' };
  play(kind === 'boat' ? 'wave' : kind);
  control.target = control.onArrive = null;
  control.via = [];
  // 町の側にいるときだけ、扉がある
  if (kind === 'door' && g.where === 'town') control.doorTo = 1;
  useGame.setState({ shift: { ...base, step: 'out' }, arrive: null });
  setTimeout(() => {
    try {
      act();
    } finally {
      const now = useGame.getState();
      control.doorTo = 0;
      control.door = kind === 'door' && now.where === 'town' ? 1 : 0;
      control.snap = true;
      // 新しい場所が1度描かれてから、幕を開ける
      setTimeout(() => {
        useGame.setState({ shift: { ...base, step: 'in' }, ...(title && !now.panel && { arrive: { n: Date.now(), title, sub } }) });
        setTimeout(() => {
          useGame.setState({ shift: null });
          if (useGame.getState().visitor && kind === 'boat') play('bell');
        }, into);
      }, hold);
    }
  }, out);
}

const Swell = ({ c, i }: { c: string; i: number }) => (
  <svg className={`swell s${i}`} viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true"><path fill={c} d="M0 30Q50 0 100 30T200 30T300 30T400 30T500 30T600 30T700 30T800 30T900 30T1000 30T1100 30T1200 30V300H0z" /></svg>
);
const Isle = ({ side, town }: { side: string; town: boolean }) => (
  <svg className={`isle ${side}`} viewBox="0 0 160 80" aria-hidden="true">
    <path d="M0 80Q14 52 46 50T112 46T160 80z" fill="#6bb566" /><path d="M0 80Q10 66 30 66H132Q150 66 160 80z" fill="#f0dcae" />
    {town ? <><path d="M50 52V34h22v18z" fill="#f6f3ea" /><path d="M45 36l16-14 16 14z" fill="#e4573d" /><path d="M88 50V26h18v24z" fill="#a9cdf2" /><path d="M84 28l13-13 13 13z" fill="#3f7fd6" /></> : <><path d="M72 50V14h12v36z" fill="#f3f0e8" /><circle cx="78" cy="11" r="7" fill="#ffd84d" /><circle cx="46" cy="42" r="11" fill="#4f9c58" /><circle cx="112" cy="40" r="12" fill="#4f9c58" /></>}
  </svg>
);
/** 乗船画面。自分の乗った舟が、行き先へ進む。下にひとことアドバイス */
function Voyage({ s }: { s: Shift }) {
  const look = useGame((g) => g.save.look), home = s.title === '島';
  return (
    <div className={`voy ${control.time}`}>
      <i className="sun" /><i className="cloud c1" /><i className="cloud c2" /><i className="cloud c3" />
      <Isle side="from" town={home} /><Isle side="to" town={!home} />
      <Swell c="#7cc4e4" i={1} /><Swell c="#4fa9d6" i={2} />
      <div className="ship">
        <span className="rider"><Face look={look} size={64} bg="none" /></span>
        <svg viewBox="0 0 120 110" aria-hidden="true">
          <path d="M74 6v70" stroke="#7d5636" strokeWidth="5" strokeLinecap="round" />
          <path d="M79 10c24 14 31 34 33 54H79z" fill="#fff6df" /><path d="M74 6l-16 7 16 7z" fill="#ffd84d" />
          <path d="M8 74h104c-5 20-16 30-30 30H40c-16 0-27-10-32-30z" fill="#e4573d" /><path d="M8 74h104l-2 8H10z" fill="#ffffff" />
        </svg>
      </div>
      <Swell c="#2f86bd" i={3} /><Swell c="#1f6fa8" i={4} />
      <div className="where">{s.look && <Face look={s.look} size={72} bg="#ffffff" />}<b>{s.title}へ</b>{s.sub && s.sub !== 'FUTURE HACK ISLAND' && <span>{s.sub}</span>}</div>
      <p className="tip"><b>TIPS</b><span>{s.tip}</span></p>
    </div>
  );
}
export function Scene() {
  const s = useGame((g) => g.shift), calm = useGame((g) => g.save.settings.calm);
  if (!s) return null;
  // 舟だけは、進んでいる途中で作り直さない（key を変えない）
  if (s.kind === 'boat') return <div className={`shift k-boat ${s.step}`} role="status"><Voyage s={s} /></div>;
  if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return <div className={`shift plain-${s.step}`} />;
  return (
    <div key={s.step} className={`shift k-${s.kind} ${s.step}`} aria-hidden="true">
      {(s.kind === 'door' || s.kind === 'warp') && <i className="iris" />}
      {s.kind === 'lock' && <><i className="gate top" /><i className="gate bottom" /><b className="bolt"><i /></b></>}
    </div>
  );
}
export function Arrive() {
  const a = useGame((g) => g.arrive), go = useGame((g) => g.shift);
  return a && !go ? <p key={a.n} className="banner arrive" role="status">{a.title}{a.sub && <small>{a.sub}</small>}</p> : null;
}
/** フレンドの姿が着いた知らせ */
export function Knock() {
  const v = useGame((g) => g.visitor), hide = useGame((g) => !!g.shift || !!g.panel || g.where !== 'town');
  if (!v || hide || Date.now() - v.n > 9000) return null;
  return <div className="knock" role="status"><Face look={v.look} size={52} /><p><b>{v.memo || 'フレンド'}の姿が、舟で着いた！</b><span>「{v.hello}」</span></p></div>;
}

// 画面が変わるときの演出。幕が閉じている間に場所を入れかえ、開いたら場所の名前が残る。
// 家は扉、町と島の間は舟と波、マップは丸い窓、ロックは門扉。行き先ごとに変えて、どこへ行くのかが見て分かるようにする
import { useGame, type Curtain, type Look } from '../store';
import { control } from '../world/control';
import { Face } from './Face';
import { play } from './sound';

/** [閉じるまで, 開くまで] ミリ秒。CSS の長さとそろえる */
const TIME: Record<Curtain, [number, number]> = { door: [820, 480], boat: [900, 800], warp: [380, 460], lock: [430, 480] };
const quiet = () => useGame.getState().save.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function travel(kind: Curtain, act: () => void, say: { title?: string; sub?: string; look?: Look } = {}): void {
  const g = useGame.getState();
  if (g.shift) return;
  const { title = '', sub = '', look = null } = say, [out, into] = quiet() ? [160, 160] : TIME[kind];
  const base = { kind, title, sub, look };
  play(kind === 'boat' ? 'wave' : kind);
  control.target = control.onArrive = null;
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
      }, 70);
    }
  }, out);
}

const Boat = () => (
  <svg className="ship" viewBox="0 0 120 110" aria-hidden="true">
    <path d="M60 8v66" stroke="#7d5636" strokeWidth="5" strokeLinecap="round" />
    <path d="M65 12c26 14 34 34 36 54H65z" fill="#fff6df" /><path d="M55 24C40 36 32 50 30 66h25z" fill="#ffd84d" />
    <path d="M12 74h96c-5 18-16 28-30 28H42c-14 0-25-10-30-28z" fill="#e4573d" /><path d="M12 74h96l-2 7H14z" fill="#ffffff" />
  </svg>
);
const Wave = ({ c, i }: { c: string; i: number }) => (
  <svg className={`wave w${i}`} viewBox="0 0 1200 1000" preserveAspectRatio="none" aria-hidden="true"><path fill={c} d="M0 60Q75 0 150 60T300 60T450 60T600 60T750 60T900 60T1050 60T1200 60V1000H0z" /></svg>
);
export function Scene() {
  const s = useGame((g) => g.shift), calm = useGame((g) => g.save.settings.calm);
  if (!s) return null;
  if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return <div className={`shift plain-${s.step}`} />;
  return (
    <div key={s.step} className={`shift k-${s.kind} ${s.step}`} aria-hidden="true">
      {(s.kind === 'door' || s.kind === 'warp') && <i className="iris" />}
      {s.kind === 'lock' && <><i className="gate top" /><i className="gate bottom" /><b className="bolt"><i /></b></>}
      {s.kind === 'boat' && <><Wave c="#8fd3ec" i={1} /><Wave c="#4fa9d6" i={2} /><Boat /><Wave c="#1f6fa8" i={3} /></>}
      {s.kind === 'boat' && s.title && <div className="where">{s.look && <Face look={s.look} size={84} bg="#ffffff" />}<b>{s.title}</b>{s.sub && <span>{s.sub}</span>}</div>}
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

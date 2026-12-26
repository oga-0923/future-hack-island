// 画面が変わるときの演出。幕が閉じている間に場所を入れかえ、開いたら場所の名前が残る。
// 家は扉、町と島の間は乗船画面（2秒の舟の旅と、ひとことアドバイス）、マップは丸い窓、ロックは門扉。
// 行き先ごとに変えて、どこへ行くのかが見て分かるようにする
import { nextTip } from '../content/tips';
import { useGame, type Curtain, type Look, type Shift } from '../store';
import { control } from '../world/control';
import { isle, voyager } from '../world/portrait';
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

/** 波。山の線を重ねて、版画のように見せる */
const CREST = (y: number) => `M0 ${y}${Array.from({ length: 12 }, (_, i) => `C${i * 100 + 26} ${y - 1} ${i * 100 + 44} ${y - 25} ${i * 100 + 68} ${y - 22}C${i * 100 + 80} ${y - 20} ${i * 100 + 84} ${y - 4} ${(i + 1) * 100} ${y}`).join('')}`;
const Swell = ({ c, i }: { c: string; i: number }) => (
  <svg className={`swell s${i}`} viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
    <path fill={c} d={`${CREST(28)}V300H0z`} />
    {[34, 44, 58].map((y, k) => <path key={y} d={CREST(y)} fill="none" stroke="#efe6cf" strokeWidth={2.4 - k * 0.7} opacity={0.75 - k * 0.24} vectorEffect="non-scaling-stroke" />)}
  </svg>
);
const Isle = ({ side, town }: { side: string; town: boolean }) => <img className={`isle ${side}`} src={isle(town)} alt="" />;
/** 横にたなびく雲 */
const Cloud = ({ i }: { i: number }) => <svg className={`cloud c${i}`} viewBox="0 0 220 44" aria-hidden="true"><path d="M8 31q22-9 46-7 12-14 32-11 14-11 34-4 18-6 30 6 22-4 34 6 14 0 28 9-30 6-62 4-26 7-52 2-28 5-50-1-24 2-40-4z" /></svg>;
/** 乗船画面。自分の乗った舟が、行き先へ進む。下にひとことアドバイス */
function Voyage({ s }: { s: Shift }) {
  const look = useGame((g) => g.save.look), home = s.title === '島', src = voyager(look);
  return (
    <div className={`voy ${control.time}`}>
      <i className="sun" /><Cloud i={1} /><Cloud i={2} /><Cloud i={3} />
      <Isle side="from" town={home} /><Isle side="to" town={!home} />
      <Swell c="#7fa3a8" i={1} /><Swell c="#55828f" i={2} />
      <div className="ship">{src && <img src={src} alt="" />}</div>
      <Swell c="#38637a" i={3} /><Swell c="#27495f" i={4} />
      <div className="where">{s.look && <Face look={s.look} size={72} />}<b>{s.title}へ</b>{s.sub && s.sub !== 'FUTURE HACK ISLAND' && <span>{s.sub}</span>}</div>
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

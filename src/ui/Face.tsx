// 一覧や演出で使う、キャラクターの顔と旗印
import { COLORS, EMBLEMS } from '../content/profile';
import type { Me } from '../engine/social';
import type { Look } from '../save';
import { portrait } from '../world/portrait';

/** 胸から上の姿。島を歩いている形を、そのまま描く */
export function Face({ look, size = 56, bg = '#d9ccb0' }: { look: Look; size?: number; bg?: string }) {
  const src = portrait(look);
  return <span className={bg === 'none' ? 'face bare' : 'face'} style={{ width: size, height: size, background: bg === 'none' ? undefined : bg }} aria-hidden="true">{src && <img src={src} alt="" draggable={false} />}</span>;
}
export const Emblem = ({ me, size = 30 }: { me: Pick<Me, 'emblem' | 'color'>; size?: number }) => (
  <span className="emblem" style={{ background: COLORS[me.color], width: size, height: size }} role="img" aria-label={`旗印：${EMBLEMS[me.emblem]!.name}`}>
    <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none" stroke="#f7efdc" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={EMBLEMS[me.emblem]!.d} /></svg>
  </span>
);

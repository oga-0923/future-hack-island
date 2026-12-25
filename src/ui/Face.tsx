// 一覧や演出で使う、キャラクターの顔と旗印
import { COLORS, EMBLEMS } from '../content/profile';
import type { Me } from '../engine/social';
import type { Look } from '../save';

const BACK: Record<string, React.ReactNode> = {
  bob: <path d="M15 26c0-14 34-14 34 0v14H15z" />,
  long: <path d="M14 26c0-15 36-15 36 0v28H14z" />,
  bun: <circle cx="32" cy="9" r="6.5" />,
  curly: <>{[[17, 22], [22, 14], [32, 11], [42, 14], [47, 22], [16, 31], [48, 31]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" />)}</>,
  spiky: <path d="M14 26l-1-12 9 4 2-12 8 8 8-8 2 12 9-4-1 12z" />,
};
const EXTRA: Record<string, React.ReactNode> = {
  glasses: <g fill="none" stroke="#2a2f3a" strokeWidth="1.8"><circle cx="26" cy="31" r="5" /><circle cx="38" cy="31" r="5" /></g>,
  shades: <g fill="#ff5fa2"><circle cx="26" cy="31" r="5.6" /><circle cx="38" cy="31" r="5.6" /><path d="M26 28h12v2H26z" fill="#2a2f3a" /></g>,
  cap: <path d="M15 24c0-15 34-15 34 0h6v3H15z" fill="#e4573d" />,
  beret: <ellipse cx="35" cy="14" rx="18" ry="7" fill="#8a3b46" />,
  scarf: <rect x="20" y="45" width="24" height="7" rx="3.5" fill="#7a5aa8" />,
  headphones: <g fill="#4c8dff"><path d="M14 30c0-24 36-24 36 0" fill="none" stroke="#2a2f3a" strokeWidth="3" /><rect x="10" y="26" width="7" height="11" rx="3" /><rect x="47" y="26" width="7" height="11" rx="3" /></g>,
  catears: <path d="M16 20l1-14 10 8zM48 20l-1-14-10 8z" fill="#2a2f3a" />,
  flowercrown: <g>{[16, 24, 32, 40, 48].map((x, i) => <circle key={x} cx={x} cy={17 + Math.abs(i - 2) * 1.8} r="4" fill={['#ff9fc0', '#ffffff', '#ffd84d'][i % 3]} />)}</g>,
  antenna: <g><path d="M32 14V3" stroke="#8a93a8" strokeWidth="2" /><circle cx="32" cy="4" r="3.4" fill="#4cc9e8" /></g>,
  halo: <ellipse cx="32" cy="6" rx="13" ry="3.6" fill="none" stroke="#ffc93c" strokeWidth="3" />,
  crown: <path d="M20 16l-2-12 8 6 6-8 6 8 8-6-2 12z" fill="#ffc93c" />,
  cape: <path d="M16 64l3-18h26l3 18z" fill="#d8432f" opacity=".85" />,
  wings: <path d="M14 58L0 42l13 4zM50 58l14-16-13 4z" fill="#9fd0ff" />,
};
export function Face({ look, size = 56, bg = '#dde8f3' }: { look: Look; size?: number; bg?: string }) {
  return (
    <svg className="face" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill={bg} />
      <g fill={look.hairColor}>{BACK[look.hair]}</g>
      {(look.extra === 'wings' || look.extra === 'cape') && EXTRA[look.extra]}
      <path d="M17 64c0-12 6-16 15-16s15 4 15 16z" fill={look.top} />
      <rect x="28.5" y="42" width="7" height="8" rx="3" fill={look.skin} />
      <ellipse cx="32" cy="30" rx="15.5" ry="16" fill={look.skin} />
      <path d="M16.4 29C15 9 49 9 47.6 29c-3-7-8-9.5-12-9.5-6 0-14 1.500-19.200 9.500z" fill={look.hairColor} />
      <g fill="#2a2f3a"><ellipse cx="26" cy="32" rx="1.9" ry="2.6" /><ellipse cx="38" cy="32" rx="1.900" ry="2.600" /></g>
      <path d="M28.500 38.500q3.500 3 7 0" fill="none" stroke="#2a2f3a" strokeWidth="1.700" strokeLinecap="round" />
      {look.extra !== 'wings' && look.extra !== 'cape' && EXTRA[look.extra]}
    </svg>
  );
}
export const Emblem = ({ me, size = 30 }: { me: Pick<Me, 'emblem' | 'color'>; size?: number }) => (
  <span className="emblem" style={{ background: COLORS[me.color], width: size, height: size }} role="img" aria-label={`旗印：${EMBLEMS[me.emblem]!.name}`}>
    <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none" stroke="#fff" strokeWidth="2.100" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={EMBLEMS[me.emblem]!.d} /></svg>
  </span>
);

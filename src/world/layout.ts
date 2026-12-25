import type { SubjectId } from '../content/types';

export type Spot = SubjectId | 'guide';
/** 教科のエリアの中心（x, z）。カメラは南（+z）から見る */
export const AREA: Record<SubjectId, [number, number]> = { math: [-17, 0], science: [-13, -17], english: [0, -23], social: [13, -17], japanese: [17, 0] };
/** 住人の立ち位置 */
export const STAND: Record<Spot, [number, number]> = {
  guide: [2.4, 0.4],
  math: [-12.6, 3.4], science: [-9, -13.6], english: [4.6, -19.4], social: [8.6, -13.6], japanese: [12.6, 3.4],
};
export const CENTER: [number, number] = [0, -8];
export const RADIUS = 28;

/** 歩けない場所（円） */
export const BLOCKS: [number, number, number][] = [
  [0, -3, 2.1],
  ...Object.values(AREA).flatMap(([x, z]): [number, number, number][] => [[x - 3, z - 1, 1.9], [x, z - 1, 1.9], [x + 3, z - 1, 1.9]]),
  ...Object.values(STAND).map(([x, z]): [number, number, number] => [x, z, 0.5]),
];
/** マイタウンは島の南どなり。その中心の、島から見た位置（z） */
export const TOWN_Z = 48;
/** 橋。島の岸と町の岸（どちらも島から見た z）と、歩ける半分の幅 */
export const BRIDGE = { a: 18.4, b: TOWN_Z - 11.3, half: 1 };
/** 橋の上なら、直した位置。町にいるときの座標は、島の座標に直してから渡す */
export function onBridge(x0: number, z0: number, x: number, z: number): [number, number] | null {
  const deck = z0 > BRIDGE.a + 0.05 && z0 < BRIDGE.b - 0.05 && Math.abs(x0) <= BRIDGE.half + 0.05;
  if (!deck && !(Math.abs(x) <= BRIDGE.half && z > BRIDGE.a && z < BRIDGE.b)) return null;
  return [Math.max(-BRIDGE.half, Math.min(BRIDGE.half, x)), z];
}
/** さした所が海や岸のきわなら、歩ける岸まで寄せる（島から見た座標） */
export function ashore(x: number, z: number): [number, number] {
  if (z > BRIDGE.a - 0.6 && z < BRIDGE.b && Math.abs(x) > 1.6) return z < (BRIDGE.a + BRIDGE.b) / 2 ? resolve(x, z) : [x, BRIDGE.b + 0.3];
  return z > BRIDGE.a && z < BRIDGE.b ? [Math.max(-1, Math.min(1, x)), z] : [x, z];
}
/** 橋はまん中が少し高い */
export const deckY = (z: number): number => {
  const t = (z - 23) / 12.4;
  return t <= 0 || t >= 1 ? 0 : 0.45 * (1 - Math.cos(t * Math.PI * 2));
};
/** 岸をまたぐとき、先に通る橋の両はし（島から見た座標） */
export function route(z0: number, z1: number): [number, number][] {
  const side = (z: number) => (z <= BRIDGE.a ? 0 : z >= BRIDGE.b ? 2 : 1), a = side(z0), b = side(z1), n: [number, number] = [0, BRIDGE.a - 0.5], s: [number, number] = [0, BRIDGE.b + 0.5];
  if (a === b) return [];
  return a === 0 ? (b === 2 ? [n, s] : [n]) : a === 2 ? (b === 0 ? [s, n] : [s]) : b === 0 ? [n] : [s];
}
/** 島の外と、物の中に入らないように位置を直す */
export function resolve(x: number, z: number): [number, number] {
  for (const [bx, bz, r] of BLOCKS) {
    const dx = x - bx, dz = z - bz, d = Math.hypot(dx, dz), min = r + 0.32;
    if (d < min && d > 1e-6) {
      x = bx + (dx / d) * min;
      z = bz + (dz / d) * min;
    }
  }
  const dx = x - CENTER[0], dz = z - CENTER[1], d = Math.hypot(dx, dz), max = RADIUS - 1.6;
  return d > max ? [CENTER[0] + (dx / d) * max, CENTER[1] + (dz / d) * max] : [x, z];
}

/** 決まった並びの乱数（木や花の位置） */
export function scatter(n: number, seed: number, avoid: number): [number, number, number][] {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const out: [number, number, number][] = [];
  for (let i = 0; i < n * 30 && out.length < n; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (RADIUS - 2.4), k = rnd();
    const x = CENTER[0] + Math.cos(a) * r, z = CENTER[1] + Math.sin(a) * r;
    const nearPath = Object.values(AREA).some(([ax, az]) => {
      const t = Math.max(0, Math.min(1, (x * ax + z * az) / (ax * ax + az * az)));
      return Math.hypot(x - ax * t, z - az * t) < avoid * 0.62;
    });
    if (nearPath || Math.hypot(x, z) < avoid + 2 || Object.values(AREA).some(([ax, az]) => Math.hypot(x - ax, z - az) < 7.4 + avoid * 0.2) || (Math.abs(x) < 3 && z > 0)) continue;
    out.push([x, z, k]);
  }
  return out;
}

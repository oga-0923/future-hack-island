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

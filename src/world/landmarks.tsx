// Phase が上がるたびに育つ建物と、CLEAR のたびに灯る明かり、広場の飾り、火花
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGame, type PlaceId } from '../store';
import { ball, BRASS, barrel, box, brick, bunting, CEDAR, crate, cyl, door_, four, gable, GRANITE, iron, IRON, knob, lamp, lantern_, leaf, LEAFY, LIME, mix, OAK, pane, PATINA, pool, post, put, rail_, ring, rod, ROPE, row, sconce, shade, sheet, slab, stone, TEAK, tube, turn, window_, wood, around, type Part, type V3 } from '../content/build';
import { PLAZA_SHAPES } from '../content/shapes-town';
import { Build } from './parts';
import { SKY } from './skin';

/** 現れるときに、ぐんと大きくなって収まる */
function Pop({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (t.current >= 1) return;
    t.current = Math.min(1, t.current + dt * 1.5);
    const k = t.current - 1, s = 1 + 2.7 * k * k * k + 1.7 * k * k;
    ref.current!.scale.setScalar(Math.max(0.01, s));
  });
  return <group ref={ref} scale={0.01}>{children}</group>;
}
function Spin({ speed, children, bob = 0 }: { speed: number; bob?: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current!.rotation.y = clock.elapsedTime * speed;
    if (bob) ref.current!.position.y = Math.sin(clock.elapsedTime * 1.2) * bob;
  });
  return <group ref={ref}>{children}</group>;
}
/** 光のすじ。先へいくほど広がって、うすれる */
const RAY = (() => { const g = new THREE.CylinderGeometry(1, 0.14, 1, 24, 6, true).translate(0, 0.5, 0).rotateZ(-Math.PI / 2), p = g.getAttribute('position'), c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c.set([1, 0.92, 0.7, 0.34 * Math.pow(1 - p.getX(i), 1.6)], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; })();
const RAYS = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
function Beam({ len }: { len: number }) {
  useFrame(() => { RAYS.opacity = 0.22 + SKY.night.value * 0.7; });
  return <mesh geometry={RAY} material={RAYS} scale={[len, 1.25, 1.25]} />;
}
const Air = ({ id, parts }: { id: string; parts: () => Part[] }) => <Build id={`mark|${id}`} parts={parts} ground={false} />;

const METAL = ['#6f9a8c', '#6f9a8c', '#c3cbcf', '#cfa24a'];
const metal = (lv: number) => METAL[Math.min(3, lv)]!;
const star = (r: number, d: number, c: string, at: V3, rot?: V3, n = 5, m: 'metal' | 'lamp' = 'metal'): Part => slab(c, Array.from({ length: n * 2 }, (_, i) => { const t = (i * Math.PI) / n + Math.PI / 2, k = i % 2 ? r * 0.42 : r; return [Math.cos(t) * k, Math.sin(t) * k]; }), d, at, m, rot);
/** 目もりを刻んだ金属の輪 */
const hoop = (c: string, r: number, w: number, ticks = 0): Part[] => [turn(c, [[r - w * 0.4, -w], [r + w * 0.4, -w], [r + w * 0.4, w], [r - w * 0.4, w], [r - w * 0.4, -w]], [0, 0, 0], 'metal', 64), ...(ticks ? around(ticks, r + w * 0.45, (x, z, i, a) => box(shade(c, 0.6), [0.02, i % 5 ? w : w * 1.8, 0.02], [x, 0, z], [0, a, 0], { m: 'metal' })) : [])];
/** 塔のまわりを回って上る外階段 */
const stair = (r: number, y0: number, y1: number, a0: number, a1: number): Part[] => {
  const n = Math.round((y1 - y0) / 0.17), P = (i: number, k: number, up = 0): V3 => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * k, y0 + ((y1 - y0) * i) / n + up, Math.cos(a) * k]; };
  return [...Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [wood(shade(OAK, 0.88 + (i % 3) * 0.07), [0.36, 0.05, 0.6], P(i, r + 0.29), [0, a, 0]), ...(i % 2 ? [] : [rod(IRON, [0.022, 0.6, 0.022], P(i, r + 0.55, 0.3)), tube(IRON, [P(i, r - 0.02, -0.28), P(i, r + 0.4, -0.03)], 0.02, 0.02, 'metal', 5)])]; }).flat(), tube(TEAK, Array.from({ length: 7 }, (_, i) => P((i / 6) * n, r + 0.55, 0.62)), 0.03, 0.03, 'wood', 6)];
};

/** 天文台。石の腰・しっくいの壁・外階段・まわり縁。ドームは銅ぶきで、切れ目から望遠鏡がのぞく */
function observatory(lv: number, on: boolean, color: string): Part[] {
  const h = 1.9 + Math.min(lv, 3) * 0.9, M = metal(lv), R = 1.36, frame = mix(color, '#5b6470', 0.5), dome = (o: number, a0 = 0, a1 = Math.PI / 2) => Array.from({ length: 13 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 12; return [Math.cos(a) * (1.42 + o), h + 0.2 + Math.sin(a) * (1.42 + o)]; });
  const wall = (y: number) => 1.52 + (R - 1.52) * (y / h), put_ = (ps: Part[], a: number, y: number) => put(ps, Math.sin(a) * wall(y) * 0.985, y, Math.cos(a) * wall(y) * 0.985, a);
  return [
    turn(GRANITE, [[0, 0], [1.78, 0], [1.76, 0.2], [1.66, 0.26], [1.62, 0.62], [1.5, 0.68], [0, 0.68]], [0, 0, 0], 'stone', 30), turn(lv > 1 ? LIME : '#d3c8b2', [[0, 0.6], [wall(0.6), 0.6], [R, h], [0, h]], [0, 0, 0], 'plaster', 30),
    turn(shade(GRANITE, 1.08), [[wall(h * 0.62) - 0.05, h * 0.62], [wall(h * 0.62) + 0.06, h * 0.62], [wall(h * 0.62) + 0.06, h * 0.62 + 0.12], [wall(h * 0.62) - 0.05, h * 0.62 + 0.12]], [0, 0, 0], 'plaster', 30),
    ...put_(door_(frame, { w: 0.68, h: 1.16 }), 0.5, 0.1), stone(GRANITE, [0.95, 0.14, 0.4], [Math.sin(0.5) * 1.86, 0.06, Math.cos(0.5) * 1.86], [0, 0.5, 0]), ...put_(sconce(), 0.86, 1.32),
    ...[-0.35, 1.35, -1.6, 2.6].flatMap((a) => put_(window_(0.42, 0.66, { arch: true, frame }), a, h * 0.62 + 0.42 > h - 0.5 ? 1.15 : h * 0.62 + 0.46)),
    ...(lv > 1 ? [-0.5, 1.3].flatMap((a) => put_(window_(0.36, 0.5, { arch: true, frame, box: '#c98a7a' }), a, 1.25)) : []), ...stair(1.46, 0.5, h - 0.1, 0.95, 4.6),
    // まわり縁と、持ちおくり
    ...around(14, 1.62, (x, z, _i, a) => wood(TEAK, [0.09, 0.12, 0.52], [x, h - 0.02, z], [0, a, 0])), turn(OAK, [[1.3, h + 0.04], [1.96, h + 0.04], [1.96, h + 0.1], [1.3, h + 0.1]], [0, 0, 0], 'wood', 34), ...rail_(1.88, h + 0.1, 22, 0.42, IRON),
    turn(CEDAR, [[1.3, h + 0.08], [1.47, h + 0.08], [1.47, h + 0.24], [1.3, h + 0.24]], [0, 0, 0], 'wood', 30), turn(M, dome(0), [0, 0, 0], 'metal', 34), ...around(12, 1, (x, z) => tube(shade(M, 0.74), dome(0.012, 0, 1.42).map(([r, y]) => [x * r!, y!, z * r!]), 0.024, 0.018, 'metal', 5)),
    // 観測の切れ目
    ...put([...[-1, 1].map((s) => tube(shade(M, 0.6), dome(0.03, 0.12, 1.5).map(([r, y]) => [s * 0.27, y!, r!]), 0.042, 0.042, 'metal', 6)), ...Array.from({ length: 9 }, (_, i) => { const a = 0.18 + i * 0.145; return box('#2a2f33', [0.5, 0.24, 0.05], [0, h + 0.2 + Math.sin(a) * 1.425, Math.cos(a) * 1.425], [-a, 0, 0]); }),
      turn('#3d4c5a', [[0, 0], [0.2, 0], [0.2, 0.5], [0.24, 0.52], [0.24, 1.24], [0.29, 1.26], [0.29, 1.4], [0.24, 1.4], [0.22, 1.3], [0, 1.3]], [0, h + 0.85, 0.42], 'metal', 18, [0.82, 0, 0]), ...[0.5, 1.02].map((k) => ring(BRASS, [0.53, 0.53, 1], [0, h + 0.85 + Math.cos(0.82) * k, 0.42 + Math.sin(0.82) * k], [0.82 - Math.PI / 2, 0, 0], { r: 0.026 })), on ? lamp('cyl', '#d8ecf5', [0.42, 0.03, 0.42], [0, h + 0.85 + Math.cos(0.82) * 1.35, 0.42 + Math.sin(0.82) * 1.35], [0.82, 0, 0]) : cyl('#5c676c', [0.42, 0.03, 0.42], [0, h + 0.85 + Math.cos(0.82) * 1.35, 0.42 + Math.sin(0.82) * 1.35], [0.82, 0, 0], { m: 'glass' })], 0, 0, 0, 0.5),
    turn(BRASS, [[0, 0], [0.12, 0], [0.05, 0.08], [0.02, 0.36], [0, 0.4]], [0, h + 1.6, 0], 'metal', 10), tube(IRON, [[0, h + 1.9, 0], [0, h + 2.4, 0]], 0.014), ...[0, 1.57].map((a) => rod(IRON, [0.014, 0.42, 0.014], [0, h + 2.14, 0], [Math.PI / 2, 0, a])),
    // 足もと。測量の三脚・水おけ・つた
    leaf(LEAFY, [0.7, 1.7, 0.4], [-1.3, 1.3, 0.75], 'ivy', 34), ...put(barrel(), 1.15, 0, 1.72, 0, 0.8), ...around(3, 0.26, (x, z) => tube(TEAK, [[x - 1.1, 0, z + 2], [x * 0.2 - 1.1, 0.86, z * 0.2 + 2]], 0.022, 0.018, 'wood', 5)), cyl(BRASS, [0.2, 0.12, 0.2], [-1.1, 0.92, 2], undefined, { m: 'metal' }), rod('#3d4c5a', [0.07, 0.34, 0.07], [-1.1, 1.03, 2], [1.4, 0, 0.4]), pool('#ffc77a', 2.2, [Math.sin(0.6) * 2.3, 0.04, Math.cos(0.6) * 2.3]),
  ];
}
/** 空に浮かぶ星図。点を細い線でつなぐ */
const chart = (): Part[] => {
  const P = Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 15) * Math.PI * 2, r = 2.5 + (i % 3) * 0.5; return [Math.cos(a) * r, (i % 4) * 0.7 + (i % 2) * 0.3, Math.sin(a) * r]; });
  return P.flatMap((p, i) => [lamp('ball', '#ffeebc', [0.1 + (i % 3) * 0.05, 0.1 + (i % 3) * 0.05, 0.1 + (i % 3) * 0.05], p), ...(i % 5 < 4 ? [{ ...tube('#cfe0e8', [p, P[(i + 1) % 15]!], 0.009, 0.009, 'metal', 4), glow: true }] : [])]);
};
function Observatory({ lv, on, color }: { lv: number; on: boolean; color: string }) {
  const h = 1.9 + Math.min(lv, 3) * 0.9;
  return (
    <group position={[-6.4, 0, -1.6]}>
      <Build id={`mark|obs|${Math.min(lv, 3)}|${on}`} parts={() => observatory(lv, on, color)} />
      {lv > 1 && <group position-y={h + 0.9} rotation-x={0.36}><Spin speed={0.5}><Air id={`halo|${metal(lv)}`} parts={() => [...hoop(metal(lv), 2.25, 0.04, 40), ...around(12, 2.25, (x, z) => lamp('ball', '#cfe6f2', [0.11, 0.11, 0.11], [x, 0.06, z]))]} /></Spin></group>}
      {lv > 2 && <group position-y={h + 2.2}><Spin speed={0.2} bob={0.2}><Air id="chart" parts={chart} /></Spin></group>}
    </group>
  );
}
/** 灯台。石積みに白い塗り、色の帯、回り縁とガラスの灯室。となりに灯台守の小屋 */
export function lighthouse(lv: number, on: boolean, color: string): Part[] {
  const h = 3.4 + Math.min(lv, 3) * 1.5, band = lv >= 3 ? '#c79a44' : mix(color, '#4c5f58', 0.28), R = (y: number) => 1.06 - 0.46 * Math.pow(y / h, 0.8), at = (ps: Part[], a: number, y: number) => put(ps, Math.sin(a) * R(y) * 0.98, y, Math.cos(a) * R(y) * 0.98, a), prof = (y0: number, y1: number, o = 0) => Array.from({ length: 7 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 6; return [R(y) + o, y]; });
  return [
    turn(GRANITE, [[0, 0], [1.46, 0], [1.42, 0.22], [1.24, 0.28], [1.2, 0.56], [1, 0.62]], [0, 0, 0], 'stone', 28), turn('#efe8d8', prof(0.5, h), [0, 0, 0], 'plaster', 28), ...[0.27, 0.6].map((k) => turn(band, [[R(h * k) - 0.05, h * k], ...prof(h * k, h * k + 0.78, 0.014), [R(h * k + 0.78) - 0.05, h * k + 0.78]], [0, 0, 0], 'plaster', 28)),
    ...put(door_(mix(color, '#4b4f4c', 0.35), { w: 0.58, h: 1.05 }), Math.sin(0.35) * 1.1, 0.1, Math.cos(0.35) * 1.1, 0.35), ...at(sconce(), 0.86, 1.3), ...[[0.35, 0.44], [-0.8, 0.54], [0.5, 0.76], [2.2, 0.5], [1.5, 0.8]].flatMap(([a, k]) => at(window_(0.26, 0.42, { arch: true, bars: 1 }), a!, h * k!)),
    // 回り縁
    turn('#e6decd', [[0.5, h - 0.34], [0.62, h - 0.3], [0.7, h - 0.12], [0.98, h - 0.02], [0.98, h + 0.05], [0, h + 0.05]], [0, 0, 0], 'plaster', 26), ...around(12, 0.8, (x, z, _i, a) => box('#d8cfbc', [0.08, 0.16, 0.26], [x, h - 0.12, z], [0, a, 0])), ...rail_(0.92, h + 0.05, 16, 0.4, IRON),
    // 灯室。レンズは、ガラスの輪を重ねたもの
    turn(band, [[0, h + 0.05], [0.58, h + 0.05], [0.58, h + 0.2], [0, h + 0.2]], [0, 0, 0], 'metal', 12), ...around(8, 0.54, (x, z, _i, a) => iron(IRON, [0.04, 0.86, 0.04], [x, h + 0.62, z], [0, a, 0])), ...[h + 0.62, h + 1.02].map((y) => ring(IRON, [1.14, 1.14, 1], [0, y, 0], [Math.PI / 2, 0, 0], { r: 0.018 })),
    on ? lamp('ball', '#fff0c4', [0.46, 0.62, 0.46], [0, h + 0.6, 0]) : cyl('#7a8588', [0.44, 0.62, 0.44], [0, h + 0.6, 0], undefined, { m: 'glass' }), ...[-0.24, -0.12, 0, 0.12, 0.24].map((y) => ring(BRASS, [0.62 - Math.abs(y) * 0.5, 0.62 - Math.abs(y) * 0.5, 1], [0, h + 0.6 + y, 0], [Math.PI / 2, 0, 0], { r: 0.014 })),
    turn(band, [[0, h + 1], [0.76, h + 1], [0.8, h + 1.06], [0.46, h + 1.34], [0.16, h + 1.5], [0.12, h + 1.62], [0, h + 1.62]], [0, 0, 0], 'metal', 16), ...around(8, 1, (x, z) => tube(shade(band, 0.72), [[x * 0.79, h + 1.07, z * 0.79], [x * 0.46, h + 1.36, z * 0.46], [x * 0.15, h + 1.52, z * 0.15]], 0.018, 0.014, 'metal', 4)), knob(BRASS, [0.2, 0.2, 0.2], [0, h + 1.72, 0]), tube(IRON, [[0, h + 1.8, 0], [0, h + 2.4, 0]], 0.014),
    ...(lv >= 3 ? [ring('#cfa24a', [1.84, 1.84, 1], [0, h + 0.5, 0], [Math.PI / 2, 0, 0], { r: 0.04 }), ...around(10, 0.89, (x, z, i, a) => [slab('#cfa24a', [[-0.13, 0], [0.13, 0], [0, i % 2 ? 0.34 : 0.52]], 0.035, [x, h + 0.5, z], 'metal', [0, a, 0]), knob('#e2c07a', [0.09, 0.09, 0.09], [x, h + (i % 2 ? 0.88 : 1.06), z])])] : []),
    // 灯台守の小屋・浮き・道具
    ...put([stone(GRANITE, [1.5, 0.2, 1.2], [0, 0.1, 0]), box(LIME, [1.36, 1, 1.06], [0, 0.66, 0], undefined, { m: 'plaster' }), ...gable(mix(color, '#5e5a50', 0.45), 1.72, 0.62, 1.5, 1.12), slab(LIME, [[-0.66, 0], [0.66, 0], [0, 0.5]], 1.04, [0, 1.14, 0], 'plaster'), ...put(door_(mix(color, '#4b4f4c', 0.35), { w: 0.44, h: 0.82 }), -0.28, 0.2, 0.54, 0, 1), ...put(window_(0.34, 0.4, { box: '#c98a7a' }), 0.34, 0.72, 0.54), brick('#a5674f', [0.24, 0.8, 0.24], [0.42, 1.6, -0.2])], 1.35, 0, -1.7, 0.2),
    ...[[-1.3, 1.1, '#b8523f'], [-1.5, 0.72, '#d9cdb2'], [-1.05, 1.36, '#d2a03d']].flatMap(([x, z, c]) => [ball(c as string, [0.32, 0.32, 0.32], [x as number, 0.15, z as number]), ring(ROPE, [0.35, 0.35, 1], [x as number, 0.15, z as number], [0.5, x as number, 0], { r: 0.013, m: 'rope' })]), ...put(crate(0.5, 0.4, 0.4), 1.36, 0, 0.7, -0.4), leaf(LEAFY, [0.5, 1.3, 0.3], [-0.86, 0.9, 0.68], 'ivy', 22), pool('#ffc77a', 2, [0.8, 0.04, 1.6]),
  ];
}
function Lighthouse({ lv, on, color }: { lv: number; on: boolean; color: string }) {
  const h = 3.4 + Math.min(lv, 3) * 1.5, n = lv === 1 ? 1 : lv === 2 ? 2 : 4;
  return (
    <group position={[-6.4, 0, -1.8]}>
      <Build id={`mark|light|${Math.min(lv, 3)}|${on}`} parts={() => lighthouse(lv, on, color)} />
      {on && <group position-y={h + 0.6}><Spin speed={0.5}>{Array.from({ length: n }, (_, i) => <group key={i} rotation-y={(i * Math.PI * 2) / n}><Beam len={7 + Math.min(lv, 3) * 3} /></group>)}</Spin></group>}
    </group>
  );
}
/** 帆船。船体はあばらに沿ってふくらみ、甲板・帆げた・綱までつける */
const ship = (hull: string, trim: string, sail: string, masts: number[]): Part[] => {
  const L = 2.9, W = (t: number) => 0.98 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.62), top = (t: number) => 1 + t * t * 0.42, out: Part[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const y = k / 4, w = Math.pow(0.18 + y * 0.82, 0.55);
    out.push(tube(k === 4 ? trim : shade(hull, 0.82 + k * 0.06), Array.from({ length: 9 }, (_, i) => { const t = (i / 4 - 1) * (0.9 + y * 0.1); return [t * L, -0.28 + y * (top(t) + 0.28), s * (W(t * 0.99) * w + 0.03)]; }), 0.165, 0.165, 'wood', 6));
  }
  out.push(slab(OAK, Array.from({ length: 24 }, (_, i) => { const t = 1 - (i % 12) / 5.5, s = i < 12 ? 1 : -1; return [t * s * L * 0.95, s * W(t) * 0.92]; }), 0.05, [0, 0.86, 0], 'plank', [-Math.PI / 2, 0, 0]), box(shade(hull, 0.9), [1, 0.56, 1.1], [-1.9, 1.15, 0], undefined, { m: 'board' }), wood(trim, [1.14, 0.07, 1.24], [-1.9, 1.45, 0]), ...row(3, -2.2, -1.6, (x) => pane('#ffcf87', [0.18, 0.2, 0.02], [x, 1.18, 0.56])), tube(TEAK, [[2.5, 1.2, 0], [4, 1.85, 0]], 0.06, 0.035, 'wood', 7), ...put(barrel(), 0.4, 0.88, 0.3, 0, 0.6), ...put(crate(0.4, 0.3, 0.34), 0.2, 0.88, -0.3, 0.3));
  for (const x of masts) {
    const H = 5.3 - Math.abs(x) * 0.25;
    out.push(tube('#7d6248', [[x, 0.8, 0], [x, H + 0.5, 0]], 0.085, 0.045, 'wood', 8), ...[[H * 0.46, 1.02], [H * 0.74, 0.84], [H * 0.95, 0.6]].map(([y, w]) => tube('#7d6248', [[x + 0.06 + (w! + 0.1) * 0.9, y!, w! + 0.1], [x + 0.06 - (w! + 0.1) * 0.9, y!, -w! - 0.1]], 0.03, 0.03, 'wood', 6)), sheet(sail, [[x + 0.08 + -0.8 * 0.9, H * 0.74, -0.8], [x + 0.08 + 0.8 * 0.9, H * 0.74, 0.8], [x + 0.08 + 0.98 * 0.9, H * 0.47, 0.98], [x + 0.08 + -0.98 * 0.9, H * 0.47, -0.98]], 0.32, 0.015), sheet(shade(sail, 0.96), [[x + 0.08 + -0.56 * 0.9, H * 0.95, -0.56], [x + 0.08 + 0.56 * 0.9, H * 0.95, 0.56], [x + 0.08 + 0.78 * 0.9, H * 0.75, 0.78], [x + 0.08 + -0.78 * 0.9, H * 0.75, -0.78]], 0.24, 0.015), ...[-1, 1].flatMap((s) => [-0.5, 0, 0.5].map((d) => tube(ROPE, [[x, H * 0.8, 0], [x + d, 1.05, s * 0.88]], 0.012, 0.012, 'rope', 4))), sheet(trim, [[x, H + 0.46, 0], [x - 0.02, H + 0.46, 0], [x - 0.75, H + 0.34, 0.06], [x, H + 0.2, 0]], 0, 0.05));
  }
  out.push(sheet(shade(sail, 1.02), [[3.8, 1.75, 0], [3.8, 1.75, 0], [masts.at(-1)! + 0.1, 3.9, 0], [masts.at(-1)! + 0.4, 1.4, 0]], 0.16), tube(ROPE, [[3.95, 1.84, 0], [masts.at(-1)!, 5, 0]], 0.012, 0.012, 'rope', 4), ...put(lantern_(undefined, 0.6), -2.75, 1.46, 0));
  return out;
};
/** 市場の時計塔。れんがの腰、柱と梁、文字盤、鐘つき堂 */
function clock(lv: number, color: string): Part[] {
  const h = lv >= 3 ? 6.4 : 4.6, w = 1.86, trim = lv >= 3 ? '#cfa24a' : TEAK, roof = lv >= 3 ? '#cfa24a' : mix(color, '#7b4a38', 0.4), out: Part[] = [];
  out.push(stone(GRANITE, [2.24, 0.24, 2.24], [0, 0.12, 0]), brick('#b0765c', [w + 0.06, 1.3, w + 0.06], [0, 0.86, 0]), box(LIME, [w, h - 1.4, w], [0, 1.4 + (h - 1.4) / 2, 0], undefined, { m: 'plaster' }), wood(CEDAR, [w + 0.18, 0.12, w + 0.18], [0, 1.55, 0]), ...four(w / 2, w / 2, (x, z) => wood(CEDAR, [0.14, h - 1.5, 0.14], [x, 1.5 + (h - 1.5) / 2, z])), wood(trim, [w + 0.3, 0.16, w + 0.3], [0, h - 1.62, 0]), wood(trim, [w + 0.42, 0.18, w + 0.42], [0, h, 0]), ...put(door_(mix(color, '#5a4a40', 0.4), { w: 0.7, h: 1.1 }), 0, 0.22, w / 2 + 0.03));
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    out.push(...put([cyl(trim, [1.5, 0.1, 1.5], [0, 0, 0.02], [Math.PI / 2, 0, 0], { m: 'metal', n: 36 }), lamp('cyl', '#f4e9c8', [1.3, 0.1, 1.3], [0, 0, 0.035], [Math.PI / 2, 0, 0]), ...Array.from({ length: 12 }, (_, i) => { const t = (i * Math.PI) / 6; return box('#3a332c', [i % 3 ? 0.03 : 0.055, i % 3 ? 0.09 : 0.17, 0.02], [Math.sin(t) * 0.54, Math.cos(t) * 0.54, 0.092], [0, 0, -t]); }), box('#3a332c', [0.055, 0.48, 0.02], [0, 0.2, 0.105]), box('#3a332c', [0.065, 0.34, 0.02], [0.14, -0.06, 0.1], [0, 0, -1.98]), cyl(BRASS, [0.12, 0.05, 0.12], [0, 0, 0.1], [Math.PI / 2, 0, 0], { m: 'metal' })].map((p) => ({ ...p, at: [p.at[0], p.at[1] + h - 0.82, p.at[2]] as V3 })), Math.sin(a) * (w / 2), 0, Math.cos(a) * (w / 2), a));
    if (h > 5) out.push(...put(window_(0.5, 0.72, { arch: true, box: '#c98a7a' }), Math.sin(a) * (w / 2), 3.1, Math.cos(a) * (w / 2), a));
    if (a) out.push(...put(window_(0.5, 0.6), Math.sin(a) * (w / 2), 2.2, Math.cos(a) * (w / 2), a)); else out.push(...put([slab(shade(color, 0.7), [[-0.55, 0], [0.55, 0], [0.48, -0.34], [-0.48, -0.34]], 0.05, [0, 2.4, 0.05], 'wood'), leaf('#c98a7a', [0.5, 0.2, 0.1], [0, 2.44, 0.1], 'bloom', 8)], 0, 0, w / 2));
  }
  // 鐘つき堂
  out.push(...four(0.7, 0.7, (x, z) => wood(CEDAR, [0.14, 0.86, 0.14], [x, h + 0.5, z])), turn('#b88a3c', [[0, 0.46], [0.08, 0.46], [0.2, 0.36], [0.24, 0.12], [0.34, 0], [0.3, 0], [0.2, 0.14], [0, 0.38]], [0, h + 0.22, 0], 'metal', 18), wood(CEDAR, [1.5, 0.1, 0.1], [0, h + 0.76, 0]), ...around(12, 0.72, (x, z) => rod(CEDAR, [0.03, 0.3, 0.03], [x, h + 0.24, z])), wood(trim, [1.9, 0.12, 1.9], [0, h + 0.96, 0]), turn(roof, [[0, 0], [1.02, 0], [1.05, 0.06], [0.6, 0.5], [0.3, 1.05], [0.04, 1.6]], [0, h + 1, 0], lv >= 3 ? 'metal' : 'tile', 4), turn(BRASS, [[0, 0], [0.08, 0], [0.05, 0.12], [0, 0.4]], [0, h + 2.56, 0], 'metal', 8), tube(IRON, [[0, h + 2.9, 0], [0, h + 3.4, 0]], 0.014), slab(BRASS, [[-0.3, 0], [0.16, -0.07], [0.3, 0], [0.16, 0.07]], 0.02, [0, h + 3.25, 0], 'metal'));
  for (const s of [-1, 1]) out.push(...bunting([s * 1.05, h - 0.5, 0.6], [s * 6, h - 2.9, 2.2], 13, ['#b8523f', '#d2a03d', '#e4dac3', '#4a7a86'], 0.5), wood(CEDAR, [0.1, h - 2.8, 0.1], [s * 6, (h - 2.8) / 2, 2.2]));
  return [...out, pool('#ffc77a', 2.6, [0, 0.04, 2])];
}
const stock = (color: string): Part[] => [...put(barrel(), -5.4, 0, -2.4, 0.4), ...put(barrel(), -6.05, 0, -1.7, 1.1), ...put(crate(0.8, 0.6, 0.6), -6.3, 0, -2.75, 0.3), ...put(crate(0.6, 0.45, 0.5, '#a88a62'), -6.25, 0.6, -2.7, 0.7), sheet('#b9aa8a', [[5.3, 1.7, -2.9], [6.9, 1.7, -2.9], [7, 1.3, -1.7], [5.2, 1.3, -1.7]], 0.12, 0.02), ...[[5.3, -2.85, 1.7], [6.9, -2.85, 1.7], [5.25, -1.72, 1.3], [6.95, -1.72, 1.3]].map(([x, z, h]) => wood(CEDAR, [0.08, h!, 0.08], [x!, h! / 2, z!])), ...put(crate(0.62, 0.36, 0.5), 5.7, 0, -2.3, 0.1), ...put(crate(0.62, 0.36, 0.5), 6.45, 0, -2.25, -0.15), ...[['#b8523f', 5.7], [mix(color, '#c98a3a', 0.4), 6.45]].flatMap(([c, x]) => Array.from({ length: 9 }, (_, i) => ball(c as string, [0.17, 0.16, 0.17], [(x as number) - 0.18 + (i % 3) * 0.18, 0.41 + (i % 2) * 0.03, -2.42 + Math.floor(i / 3) * 0.16]))), leaf('#7f9a55', [0.5, 0.2, 0.4], [6.1, 0.12, -1.6], 'ivy', 12)];
function MarketTower({ lv, color }: { lv: number; color: string }) {
  return (
    <group>
      <Build id="mark|stock" parts={() => stock(color)} />
      {lv > 1 && <group position={[0, 0, -4.6]}><Build id={`mark|clock|${Math.min(3, lv)}`} parts={() => clock(lv, color)} /></group>}
      {lv > 2 && <group position={[8.5, -0.6, -13]}><Spin speed={0} bob={0.16}><Air id="ship1" parts={() => ship('#8a5a3c', '#cfa24a', '#e9e0ca', [-1.25, 0.95])} /></Spin></group>}
    </group>
  );
}
/** らんかんと灯籠。擬宝珠と金具をつけた朱ぬり */
function balusters(lv: number): Part[] {
  const c = lv >= 3 ? '#cfa24a' : '#b8432f', m = lv >= 3 ? 'metal' : 'wood', bar = (s: V3, at: V3) => box(c, s, at, undefined, { m }), out: Part[] = [];
  for (const z of [-0.95, 0.95]) {
    out.push(bar([5.7, 0.1, 0.13], [0, 0.74, z]), bar([5.6, 0.07, 0.08], [0, 0.42, z]), bar([5.6, 0.06, 0.08], [0, 0.16, z]), ...row(21, -2.5, 2.5, (x) => bar([0.04, 0.26, 0.04], [x, 0.29, z])));
    for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) out.push(post(c, [0.17, 0.98, 0.17], [x, 0.46, z]), turn(lv >= 3 ? '#e0bd74' : BRASS, [[0, 0], [0.09, 0], [0.1, 0.05], [0.06, 0.09], [0.1, 0.15], [0.09, 0.22], [0.02, 0.32], [0, 0.34]], [x, 0.94, z], 'metal', 12), ...[0.12, 0.74].map((y) => ring(BRASS, [0.2, 0.2, 1], [x, y, z], [Math.PI / 2, 0, 0], { r: 0.014 })));
    for (const x of [-1.95, -0.65, 0.65, 1.95]) out.push(rod(IRON, [0.014, 0.1, 0.014], [x, 0.66, z * 1.16]), turn('#3c342e', [[0, 0.62], [0.08, 0.62], [0.08, 0.59], [0, 0.59]], [x, 0, z * 1.16], 'wood', 12), lamp('ball', '#ffcf8a', [0.23, 0.29, 0.23], [x, 0.45, z * 1.16]), ...[-0.08, 0, 0.08].map((y) => ring('#a8573a', [0.24 - Math.abs(y) * 0.4, 0.24 - Math.abs(y) * 0.4, 1], [x, 0.45 + y, z * 1.16], [Math.PI / 2, 0, 0], { r: 0.006, m: 'plain' })), turn('#3c342e', [[0, 0.32], [0.07, 0.32], [0.07, 0.29], [0, 0.29]], [x, 0, z * 1.16], 'wood', 12), tube('#b8432f', [[x, 0.29, z * 1.16], [x, 0.14, z * 1.16]], 0.016, 0.024, 'cloth', 5));
    if (lv >= 3) {
      const A = (r: number, n = 17): V3[] => Array.from({ length: n }, (_, i) => { const a = (Math.PI * i) / (n - 1); return [Math.cos(a) * r, Math.sin(a) * r - 0.1, z]; });
      out.push(tube('#cfa24a', A(2.98), 0.1, 0.1, 'metal', 8), tube('#cfa24a', A(2.6), 0.05, 0.05, 'metal', 6), ...Array.from({ length: 15 }, (_, i) => { const a = (Math.PI * (i + 1)) / 16, b = a + (i % 2 ? 0.1 : -0.1); return tube('#b88c3a', [[Math.cos(a) * 2.6, Math.sin(a) * 2.6 - 0.1, z], [Math.cos(b) * 2.96, Math.sin(b) * 2.96 - 0.1, z]], 0.026, 0.026, 'metal', 5); }));
    }
  }
  if (lv >= 3) out.push(...Array.from({ length: 5 }, (_, i) => { const a = (Math.PI * (i + 1)) / 6; return [rod('#b88c3a', [0.07, 1.9, 0.07], [Math.cos(a) * 2.8, Math.sin(a) * 2.8 - 0.1, 0], [Math.PI / 2, 0, 0], { m: 'metal' }), ...put(lantern_(undefined, 0.7), Math.cos(a) * 2.8, Math.sin(a) * 2.8 - 0.62, 0)]; }).flat());
  return [...out, pool('#ffb870', 3.2, [0, -1.48, 0.8])];
}
const BridgeDeco = ({ lv, on }: { lv: number; on: boolean }) => (lv < 2 || !on ? null : <group position-y={1.6}><Air id={`balu|${Math.min(3, lv)}`} parts={() => balusters(lv)} /></group>);
/** 三つ塔の上。灯りと旗、とがり屋根 */
const pennants = (lv: number, color: string): Part[] => ([[-2.9, 1.86], [0, 3.1], [2.9, 4.34]] as const).flatMap(([x, h], i) => {
  const c = lv >= 3 ? '#cfa24a' : ['#b8523f', '#d2a03d', '#4f8a72'][i]!;
  return put([...around(8, 0.93, (a, b) => [tube(IRON, [[a * 0.88, -0.02, b * 0.88], [a * 1.04, 0.05, b * 1.04], [a * 1.06, -0.06, b * 1.06]], 0.013, 0.013, 'metal', 4), lamp('ball', '#ffd68c', [0.13, 0.16, 0.13], [a * 1.06, -0.15, b * 1.06])]), tube('#cbbfa8', [[-0.72, 0, -0.34], [-0.72, 1.75, -0.34]], 0.035, 0.024, 'wood', 6), knob(BRASS, [0.1, 0.1, 0.1], [-0.72, 1.79, -0.34]), sheet(c, [[-0.7, 1.7, -0.34], [0.16, 1.62, -0.3], [-0.04, 1.42, -0.28], [-0.7, 1.18, -0.34]], 0, 0.05), ...(lv >= 3 ? [ring('#cfa24a', [1.94, 1.94, 1], [0, 0.18, 0], [Math.PI / 2, 0, 0], { r: 0.045 }), ...around(12, 0.92, (a, b, k, r) => slab('#cfa24a', [[-0.1, 0], [0.1, 0], [0, k % 2 ? 0.2 : 0.32]], 0.03, [a, 0.18, b], 'metal', [0, r, 0])), ...around(8, 0.5, (a, b) => tube('#b88c3a', [[a * 1.72, 0.2, b * 1.72], [a * 1.3, 0.62, b * 1.3], [a * 0.1, 0.9, b * 0.1]], 0.028, 0.022, 'metal', 5)), star(0.2, 0.05, '#e0bd74', [0, 1.1, 0])] : []), ...(color ? [] : [])], x, h, 0);
});
/** 塔と塔をつなぐ、灯りの綱橋 */
const spans = (): Part[] => [[-1.45, 1.86, 3.1, -2.9, 0], [1.45, 3.1, 4.34, 0, 2.9]].flatMap(([, h0, h1, x0, x1]) => [-0.26, 0.26].flatMap((z) => { const P = Array.from({ length: 11 }, (_, i): V3 => { const t = i / 10; return [x0! + (x1! - x0!) * t, h0! + (h1! - h0!) * t + 0.28 + Math.sin(t * Math.PI) * 0.85, z]; }); return [tube('#d9c9ec', P, 0.03, 0.03, 'metal', 6), ...P.slice(1, -1).map((p) => lamp('ball', '#e6d6ff', [0.11, 0.11, 0.11], [p[0], p[1] + 0.06, p[2]])), ...(z > 0 ? P.slice(1, -1).map((p) => box('#b9a5dc', [0.09, 0.03, 0.56], [p[0], p[1] - 0.02, 0], undefined, { m: 'wood' })) : [])]; }));
function TowersDeco({ lv, color }: { lv: number; color: string }) {
  if (lv < 2) return null;
  return (
    <group>
      <Air id={`penn|${Math.min(3, lv)}`} parts={() => pennants(lv, color)} />
      <group position-y={6.3} rotation-x={0.22}><Spin speed={0.35}><Air id={`oh|${lv >= 3}`} parts={() => [...hoop(lv >= 3 ? '#cfa24a' : '#a99ac0', 3.9, 0.05, 60), ...around(20, 3.9, (x, z) => lamp('ball', '#ece0ff', [0.12, 0.12, 0.12], [x, 0.08, z]))]} /></Spin></group>
      {lv >= 3 && <Air id="spans" parts={spans} />}
    </group>
  );
}

const PRISM = ['#d9695a', '#e0954a', '#dcc25a', '#69ad7f', '#5b92bd', '#8d78b8'];
/** 気球。縞の布をぬい合わせ、網と籠をつるす */
const balloon = (c: string): Part[] => {
  const prof = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [1.42 * Math.pow(Math.sin(Math.PI * (0.06 + t * 0.94)), 0.72) * (0.78 + t * 0.3), -1.5 + t * 3.1]; }), out: Part[] = [];
  out.push(turn(c, prof, [0, 0, 0], 'cloth', 32), ...around(16, 1, (x, z, i) => tube(i % 2 ? '#e4dac3' : shade(c, 0.72), prof.map(([r, y]) => [x * (r! + 0.006), y!, z * (r! + 0.006)]), i % 2 ? 0.075 : 0.022, i % 2 ? 0.06 : 0.018, 'cloth', 5)), ...[-0.55, 0.35].map((y) => { const q = prof.reduce((a, b) => (Math.abs(b[1]! - y) < Math.abs(a[1]! - y) ? b : a)); return ring(ROPE, [q[0]! * 2.14, q[0]! * 2.14, 1], [0, q[1]!, 0], [Math.PI / 2, 0, 0], { r: 0.03, m: 'rope' }); }));
  out.push(...around(8, 0.36, (x, z) => tube(ROPE, [[x * 1.6, -1.35, z * 1.6], [x * 1.05, -2.36, z * 1.05]], 0.014, 0.014, 'rope', 4)), lamp('cone', '#ffc766', [0.2, 0.4, 0.2], [0, -1.62, 0]), turn('#a07c50', [[0, -2.9], [0.36, -2.9], [0.42, -2.36], [0.36, -2.36], [0.33, -2.84], [0, -2.84]], [0, 0, 0], 'rope', 14), ring('#6d4c33', [0.86, 0.86, 1], [0, -2.36, 0], [Math.PI / 2, 0, 0], { r: 0.035, m: 'wood' }), ...around(5, 0.44, (x, z) => ball('#b6a27c', [0.17, 0.24, 0.17], [x, -2.66, z], undefined, { m: 'cloth' })));
  return out;
};
const cherry = (s: number): Part[] => [tube('#5f473c', [[0, -0.1, 0], [s * 0.16, 0.9, 0.05], [0, 1.7, 0], [s * 0.3, 2.6, 0]], 0.26, 0.09, 'bark', 9), ...[[1.1, 2.7, 0.3], [-1, 2.6, -0.2], [0.2, 2.5, 1], [-0.2, 3.3, -0.4]].map(([x, y, z]) => tube('#5f473c', [[0, 1.6, 0], [x! * 0.5, 2.1, z! * 0.5], [x!, y!, z!]], 0.11, 0.035, 'bark', 6)), ...([[0.1, 3.4, 0, 2.1, 1.3, 2], [1.15, 2.9, 0.3, 1.5, 0.95, 1.4], [-1.1, 2.85, -0.2, 1.6, 1, 1.5], [0.2, 2.75, 1.05, 1.4, 0.85, 1.2]] as const).map(([x, y, z, a, b, c], i) => leaf(i % 2 ? '#e3b3bf' : '#ecc6cc', [a, b, c], [x, y, z], 'bloom', 66)), leaf('#e8bfc7', [2.6, 0.05, 2.4], [0, 0.05, 0.2], 'bloom', 26)];
/** PHASE 4 で加わる、空まで届く仕上げ。ドームや塔の上に重ねる */
function Crown({ id, on }: { id: PlaceId; on: boolean }) {
  if (id === 'math') return (
    <group position={[-6.4, 5.5, -1.6]}><group scale={0.7}>
      <Spin speed={0.24}><Air id="sphere" parts={() => [...hoop('#cfa24a', 3.5, 0.07, 72)]} />{[0, 1.05, 2.1].map((a) => <group key={a} rotation={[Math.PI / 2, 0, a]}><Air id="sphere2" parts={() => hoop('#b88c3a', 3.44, 0.05, 48)} /></group>)}<group rotation-x={0.41}><Air id="sphere3" parts={() => [...hoop('#c3cbcf', 3.6, 0.09, 72), ...around(12, 3.66, (x, z) => lamp('ball', '#dcecf4', [0.13, 0.13, 0.13], [x, 0, z]))]} /></group></Spin>
      </group>
      <Air id="milky" parts={() => Array.from({ length: 34 }, (_, i) => { const t = i / 34, k = (0.2 - t * 0.11) * (i % 3 ? 0.55 : 1); return i % 3 ? lamp('ball', '#e8e2cf', [k, k, k], [Math.sin(i * 0.34) * 0.8 + Math.sin(i * 5) * 0.25, 4 + t * 8, Math.cos(i * 3) * 0.3]) : star(k * 1.3, 0.05, '#ffeebc', [Math.sin(i * 0.34) * 0.8, 4 + t * 8, 0], [0, i, 0], 4, 'lamp'); })} />
    </group>
  );
  if (id === 'science') return (
    <group position={[-6.4, 12.2, -1.8]}>
      <Spin speed={0.6} bob={0.22}>
        <Air id="crystal" parts={() => [...([[0, 0, 0, 1.5, 0.62, 0], [0.34, -0.25, 0.1, 0.95, 0.4, -0.35], [-0.32, -0.28, 0.12, 0.85, 0.36, 0.4], [0.05, -0.3, -0.34, 0.8, 0.34, 0.1]] as const).map(([x, y, z, h, w, r]): Part => ({ ...turn('#bfe9e6', [[0, -h * 0.6], [w * 0.38, -h * 0.34], [w * 0.5, h * 0.26], [0, h * 0.66]], [x, y, z], 'plain', 6, [0, x * 3, r]), glow: true })), ...hoop('#c3cbcf', 1.7, 0.035, 36), ...around(6, 1.7, (x, z, i) => lamp('gem', PRISM[i]!, [0.26, 0.42, 0.26], [x, 0, z]))]} />
      </Spin>
    </group>
  );
  if (id === 'social') return (
    <>
      {([[-4.6, 8.4, -5, '#b8523f'], [4.8, 9.6, -6, '#4a7a96']] as const).map(([x, y, z, c]) => <group key={c} position={[x, y, z]}><Spin speed={0.12} bob={0.35}><Air id={`ballo|${c}`} parts={() => balloon(c)} /></Spin></group>)}
      <group position={[-8, -0.6, -14]} scale={0.85}><Spin speed={0} bob={0.2}><Air id="ship2" parts={() => ship('#5d6b62', '#c98a4a', '#d9a06a', [-0.9, 1.1])} /></Spin></group>
    </>
  );
  if (id === 'japanese') return !on ? null : (
    <>
      <mesh position={[0, 0.4, -2.4]} geometry={BOW} material={BOWS} />
      {[-5.2, 5.2].map((x) => <group key={x} position={[x, 0, -2.6]}><Build id={`mark|cherry|${x}`} parts={() => cherry(Math.sign(x))} /></group>)}
    </>
  );
  return (
    <group position={[0, 8.6, 0]}>
      <Spin speed={0.5} bob={0.25}><Air id="bigstar" parts={() => [star(1.35, 0.26, '#e0bd74', [0, 0, 0]), star(1.02, 0.36, '#ffe6a8', [0, 0, 0], undefined, 5, 'lamp'), ring('#cfa24a', [3.3, 3.3, 1], [0, 0, 0], undefined, { r: 0.04 }), ...Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 + Math.PI / 2; return rod('#cfa24a', [0.03, i % 2 ? 0.75 : 0.28, 0.03], [Math.cos(a) * (i % 2 ? 1.12 : 1.44), Math.sin(a) * (i % 2 ? 1.12 : 1.44), 0], [0, 0, a - Math.PI / 2]); })]} /></Spin>
      <Spin speed={-0.3}><Air id="moons" parts={() => around(10, 2.7, (x, z, i) => lamp('gem', PRISM[i % 6]!, [0.17, 0.3, 0.17], [x, Math.sin(i * 1.3) * 0.4, z]))} /></Spin>
    </group>
  );
}
/** 霧の上の虹。色のさかいを溶かし、足もとは消える */
const BOW = new THREE.RingGeometry(5.1, 7, 72, 1, 0, Math.PI);
const BOWS = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 p; vec3 h(float t) { return clamp(abs(fract(t + vec3(0.0, 0.67, 0.33)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); } void main() { float k = clamp((7.0 - length(p)) / 1.9, 0.0, 1.0); float a = smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.7, k) * smoothstep(0.4, 3.6, p.y) * 0.3; gl_FragColor = vec4(mix(vec3(0.92), h(k * 0.78), 0.62), a); }' });

/** ALL CLEAR で立つ、空まで届く光の柱。建物を隠さないよう、てっぺんから上に立てる */
const PILLAR: Record<PlaceId, [number, number, number]> = { math: [-6.4, 7.6, -1.6], science: [-6.4, 12.6, -1.8], social: [0, 9.4, -4.6], japanese: [0, 4.6, -0.4], english: [0, 9, 0] };
const COLUMN = new THREE.CylinderGeometry(1, 1, 44, 28, 1, true).translate(0, 22, 0);
const columns = new Map<string, THREE.ShaderMaterial>();
/** 光の柱。ふちはやわらかく、上へいくほど空にとける */
const column = (c: string) => {
  let m = columns.get(c);
  if (!m) columns.set(c, (m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, time: SKY.time }, vertexShader: 'varying float y; varying float f; varying float a; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); f = abs(dot(n, normalize(-v.xyz))); y = position.y; a = atan(position.z, position.x); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform vec3 c; uniform float time; varying float y; varying float f; varying float a; void main() { float s = 0.82 + 0.18 * sin(a * 7.0 + y * 0.5 - time * 1.6); gl_FragColor = vec4(mix(c, vec3(1.0, 0.98, 0.92), pow(f, 2.5) * 0.65), pow(f, 1.7) * 0.42 * s * smoothstep(0.0, 1.2, y) * smoothstep(44.0, 14.0, y)); }' })));
  return m;
};
function Pillar({ id, color }: { id: PlaceId; color: string }) {
  return (
    <group position={PILLAR[id]}>
      <mesh geometry={COLUMN} material={column(color)} /><mesh geometry={COLUMN} material={column(color)} scale={[0.4, 1, 0.4]} />
      <Spin speed={0.7}><Air id={`motes|${id}`} parts={() => Array.from({ length: 26 }, (_, i) => { const k = 0.08 + (i % 4) * 0.045; return lamp('gem', i % 2 ? mix(color, '#ffffff', 0.3) : '#ffe6a8', [k, k * 1.7, k], [Math.cos(i * 0.7) * (1.4 + (i % 3) * 0.25), i * 0.6, Math.sin(i * 0.7) * (1.4 + (i % 3) * 0.25)]); })} /></Spin>
    </group>
  );
}

export function Landmark({ id, lv, on, color }: { id: PlaceId; lv: number; on: boolean; color: string }) {
  return (
    <Pop key={lv}>
      {id === 'math' && <Observatory lv={lv} on={on} color={color} />}
      {id === 'science' && <Lighthouse lv={lv} on={on} color={color} />}
      {id === 'social' && <MarketTower lv={lv} color={color} />}
      {id === 'japanese' && <BridgeDeco lv={lv} on={on} />}
      {id === 'english' && <TowersDeco lv={lv} color={color} />}
      {lv > 3 && <Crown id={id} on={on} />}
      {lv > 4 && <Pillar id={id} color={color} />}
    </Pop>
  );
}

/** CLEAR したセットの数だけ灯る、広場のふちの明かり */
export function Lamps({ total, lit, color }: { total: number; lit: number; color: string }) {
  return (
    <>
      {Array.from({ length: total }, (_, i) => {
        const a = 0.42 + (i / Math.max(1, total - 1)) * (Math.PI - 0.84), on = i < lit;
        return <group key={i} position={[Math.cos(a) * 6.5, 0, 1.4 + Math.sin(a) * 5.4]} rotation-y={Math.PI / 2 - a}><Build id={`bollard|${on ? color : 'off'}`} parts={() => bollard(on ? color : null)} /></group>;
      })}
    </>
  );
}
const bollard = (c: string | null): Part[] => [turn(GRANITE, [[0, 0], [0.2, 0], [0.19, 0.12], [0.12, 0.17], [0, 0.17]], [0, 0, 0], 'stone', 8), turn(IRON, [[0, 0.15], [0.09, 0.15], [0.06, 0.24], [0.05, 0.66], [0.08, 0.7], [0.15, 0.76], [0.15, 0.8], [0, 0.8]], [0, 0, 0], 'metal', 12), c ? lamp('cyl', mix(c, '#ffffff', 0.4), [0.2, 0.26, 0.2], [0, 0.93, 0]) : cyl('#838b8c', [0.2, 0.26, 0.2], [0, 0.93, 0], undefined, { m: 'glass' }), ...four(0.1, 0.1, (x, z) => rod(IRON, [0.018, 0.27, 0.018], [x, 0.93, z])), turn(PATINA, [[0, 1.06], [0.18, 1.06], [0.1, 1.15], [0.03, 1.18], [0.03, 1.23], [0, 1.24]], [0, 0, 0], 'metal', 12), ...(c ? [pool(c, 1.3, [0, 0.05, 0])] : [])];

/** 宝箱から出た、広場の飾り。町に置けるものと同じ形 */
export function Plaza() {
  const items = useGame((s) => s.save.items);
  const fly = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * 0.16;
    fly.current?.position.set(Math.cos(a) * 15, 3.4 + Math.sin(a * 4) * 0.7, -7 + Math.sin(a) * 13);
    if (fly.current) fly.current.rotation.set(0, -a, Math.sin(a * 4) * 0.05);
  });
  const has = (id: string) => items.includes(id);
  const One = ({ id, at, r = 0, k = 1 }: { id: string; at: V3; r?: number; k?: number }) => <group position={at} rotation-y={r} scale={k}><Build id={`plaza|${id}`} parts={() => PLAZA_SHAPES[id]!} ground={id !== 'whale'} /></group>;
  return (
    <>
      {has('bench') && <><One id="bench" at={[-3.6, 0, 2.8]} r={0.7} /><One id="bench" at={[4.1, 0, 3]} r={-0.7} /></>}
      {has('balloons') && <One id="balloons" at={[-4.9, 0, -1.6]} />}
      {has('lanterns') && Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; return <One key={i} id="lanterns" at={[Math.sin(a) * 5.9, 0, Math.cos(a) * 5.9 - 0.4]} r={a} />; })}
      {has('flags') && <><One id="flags" at={[-3, 0, 8]} /><One id="flags" at={[3.4, 0, 8]} /></>}
      {has('fountain') && <One id="fountain" at={[-3.5, 0, -4.7]} k={0.86} />}
      {has('telescope') && <One id="telescope" at={[4.7, 0, -1.8]} r={0.4} k={0.9} />}
      {has('planet') && <group position={[0, 3.5, -3]}><Spin speed={0.3} bob={0.2}><Air id="planet" parts={() => PLAZA_SHAPES.planet!.filter((p) => p.at[1] > 1.2 && p.g !== 'pool')} /></Spin></group>}
      {has('whale') && <group ref={fly}><group><One id="whale" at={[0, 0, 0]} /></group></group>}
    </>
  );
}

/** 戻ってきた残響。ふれると挑める */
export const ECHO_AT: [number, number][] = [[-8.2, 0.2], [6.2, -8.2], [8.4, 0.2]];
export function Echoes({ n }: { n: number }) {
  return (
    <>
      {ECHO_AT.slice(0, n).map(([x, z], i) => (
        <group key={i} position={[x, 1.1, z]}>
          <Spin speed={1.6} bob={0.16}>
            <Air id="echo" parts={() => [...([[0, 0, 0, 0.62, 0], [0.15, -0.12, 0.05, 0.38, -0.5], [-0.14, -0.13, -0.04, 0.34, 0.5]] as const).map(([x, y, z, h, r]): Part => ({ ...turn('#b7ebe6', [[0, -h * 0.55], [h * 0.2, -h * 0.25], [h * 0.23, h * 0.2], [0, h * 0.6]], [x, y, z], 'plain', 6, [0, x * 4, r]), glow: true })), ...hoop('#c3cbcf', 0.62, 0.02, 24), pool('#9fe6e0', 1.4, [0, -1.05, 0])]} />
          </Spin>
        </group>
      ))}
    </>
  );
}

const N = 110;
const TINT = ['#fff4d8', '#ffcf6b', '#f08a5c', '#a9dfe0'];
/** 火花。store の fx が変わるたびに1つはじける（同時に5つまで） */
function Emitter({ slot }: { slot: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const st = useRef({ seen: 0, t: 9, v: new Float32Array(N * 3), at: [0, 0, 0] as [number, number, number], power: 1 });
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.075).scale(0.55, 2, 0.55), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => { ref.current!.visible = false; ref.current!.frustumCulled = false; }, []);
  useFrame((_, dt) => {
    const s = st.current, fx = useGame.getState().fx, m = ref.current!;
    if (fx.n !== s.seen && fx.n % 5 === slot) {
      s.t = 0; s.at = fx.at; s.power = fx.power;
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), sp = (2.6 + Math.random() * 4.4) * fx.power;
        s.v.set([Math.cos(a) * r * sp, u * sp + 2.4, Math.sin(a) * r * sp], i * 3);
        m.setColorAt(i, new THREE.Color(i % 2 ? fx.color : TINT[i % 4]));
      }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.visible = true;
    }
    if (fx.n % 5 === slot || s.t < 1.7) s.seen = fx.n;
    if (s.t > 1.7) { m.visible = false; return; }
    s.t += dt;
    const drag = (1 - Math.exp(-s.t * 2.2)) / 2.2, k = Math.max(0, 1 - s.t / 1.6);
    for (let i = 0; i < N; i++) {
      o.position.set(s.at[0] + s.v[i * 3]! * drag * 1.6, s.at[1] + s.v[i * 3 + 1]! * drag * 1.6 - 1.9 * s.t * s.t, s.at[2] + s.v[i * 3 + 2]! * drag * 1.6);
      o.rotation.set(s.t * 5 + i, s.t * 4, i);
      o.scale.setScalar(k * (0.6 + s.power * 0.6));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mat, N]} />;
}
export const Fireworks = () => <>{[0, 1, 2, 3, 4].map((i) => <Emitter key={i} slot={i} />)}</>;

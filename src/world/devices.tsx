// 5つの装置。操作パネル（ui/LabPanel）と同じ状態を見て動く
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ARGUMENT, current, demand, ENGLISH, LINEAR, OHM, onLine, supply, TOWERS, type Tower } from '../engine/labs';
import type { LabState } from '../store';
import { around, awning, ball, barrel, box, BRASS, CEDAR, COPPER, crate, cyl, door_, four, gable, GRANITE, iron, IRON, knob, lamp, leaf, LEAFY, LIME, mix, OAK, pane, plank, pool, post, put, ring, rock, rod, ROPE, row, shade, slab, stone, TEAK, tube, turn, window_, wood, type Part, type V3 } from '../content/build';
import { Ball, Box, Build, Label, toon } from './parts';

interface D {
  lab: LabState | null;
  done: boolean;
  color: string;
}

/** 装置の枠。木と真ちゅうの、大きな計測盤 */
const frame = (w: number, h: number, y: number, z: number, face: string): Part[] => [
  box(face, [w, h, 0.1], [0, y, z], undefined, { m: 'plaster' }), ...[-1, 1].flatMap((s) => [wood(TEAK, [0.22, h + 0.36, 0.26], [s * (w / 2 + 0.06), y, z]), wood(TEAK, [w + 0.5, 0.2, 0.28], [0, y + s * (h / 2 + 0.06), z]), ...[-1, 1].flatMap((t) => [box(BRASS, [0.36, 0.05, 0.3], [s * (w / 2 + 0.02), y + t * (h / 2 + 0.06), z], undefined, { m: 'metal' }), box(BRASS, [0.05, 0.36, 0.3], [s * (w / 2 + 0.06), y + t * (h / 2 + 0.02), z], undefined, { m: 'metal' }), knob(BRASS, [0.07, 0.07, 0.07], [s * (w / 2 + 0.06), y + t * (h / 2 + 0.06), z + 0.16])]),
    stone(GRANITE, [0.6, 0.3, 0.9], [s * (w / 2 - 0.6), 0.14, z]), tube(TEAK, [[s * (w / 2 - 0.6), 0.2, z - 0.4], [s * (w / 2 - 0.6), y, z - 0.12]], 0.07, 0.06, 'wood', 6)]), wood(TEAK, [w - 0.4, 0.14, 0.1], [0, y + 0.3, z - 0.12]),
];
/** 星見の丘: 座標の板と光の直線 */
const starboard = (): Part[] => [
  ...frame(8.7, 5.1, 2.86, -0.16, '#2b3f58'), ...Array.from({ length: 9 }, (_, i) => box(i ? '#6d86a0' : '#e6dcc2', [i ? 0.018 : 0.05, 6 * UY, 0.02], [i - 4, 0.7 + 3 * UY, -0.1])), ...Array.from({ length: 7 }, (_, i) => box(i ? '#6d86a0' : '#e6dcc2', [8, i ? 0.018 : 0.05, 0.02], [0, 0.7 + i * UY, -0.1])),
  // 目もりのびょう、すみの星座、反射板とレンズ
  ...Array.from({ length: 9 }, (_, i) => knob(BRASS, [0.07, 0.07, 0.05], [i - 4, 0.7, -0.08])), ...Array.from({ length: 6 }, (_, i) => knob(BRASS, [0.07, 0.07, 0.05], [-4, 0.7 + (i + 1) * UY, -0.08])),
  ...put([tube(BRASS, [[0, 0, 0], [0.12, 0.3, 0]], 0.03), turn(BRASS, [[0.02, 0], [0.2, 0.02], [0.24, 0.2], [0.2, 0.2], [0.16, 0.06]], [0.12, 0.3, 0], 'metal', 16, [0, 0, -1])], -4.42, 5.55, -0.1), ...put([ring(BRASS, [0.7, 0.7, 1], [0, 0.42, 0], undefined, { r: 0.03 }), cyl('#b9d3d6', [0.6, 0.03, 0.6], [0, 0.42, 0], [Math.PI / 2, 0, 0], { m: 'glass' }), rod(BRASS, [0.05, 0.2, 0.05], [0, 0.04, 0])], 4.1, 5.55, -0.1),
];
const UY = 0.72;
function MathDevice({ lab, done }: D) {
  const a = lab ? lab.a : done ? 0.5 : 0, b = lab ? lab.b : done ? 2 : 0;
  const px = (x: number) => x - 4, py = (y: number) => 0.7 + y * UY;
  const seg = useMemo(() => {
    // 板（0≦x≦8、0≦y≦6）の中だけを光らせる
    let x0 = 0, x1 = 8;
    if (a !== 0) {
      const p = -b / a, q = (6 - b) / a;
      x0 = Math.max(0, Math.min(p, q));
      x1 = Math.min(8, Math.max(p, q));
    } else if (b < 0 || b > 6) return null;
    return x1 - x0 < 0.02 ? null : { x0, x1 };
  }, [a, b]);
  const on = lab !== null || done;
  const len = seg ? Math.hypot(seg.x1 - seg.x0, a * (seg.x1 - seg.x0) * UY) : 0;
  return (
    <group>
      <Build id="dev|math" parts={starboard} />
      {lab && [2, 4, 6, 8].map((i) => <Label key={i} text={String(i)} bg="none" h={0.36} at={[px(i), py(0) - 0.24, 0.1]} />)}
      {lab && [2, 4, 6].map((i) => <Label key={i} text={String(i)} bg="none" h={0.36} at={[px(0) - 0.24, py(i), 0.1]} />)}
      {on && seg && <Box c="#fff2a8" glow={0.9} size={[len, 0.075, 0.075]} at={[px((seg.x0 + seg.x1) / 2), py(a * ((seg.x0 + seg.x1) / 2) + b), 0.05]} rot={[0, 0, Math.atan(a * UY)]} shadow={false} />}
      {lab && LINEAR[lab.round]!.points.map((p) => {
        const hit = onLine(a, b, p);
        return (
          <group key={p.join()} position={[px(p[0]), py(p[1]), 0.12]}>
            <group rotation-x={Math.PI / 2}><Build id={`dev|peg|${hit}`} ground={false} shadow={false} parts={() => [turn(BRASS, [[0, -0.05], [0.2, -0.05], [0.2, 0.02], [0.15, 0.05], [0, 0.05]], [0, 0, 0], 'metal', 20), lamp('ball', hit ? '#ffdf7a' : '#e8705a', [0.24, 0.16, 0.24], [0, 0.06, 0])]} /></group>
            <Label text={`(${p[0]}, ${p[1]})`} h={0.34} at={[0.1, 0.42, 0.1]} />
          </group>
        );
      })}
    </group>
  );
}

const wires = (parallel: boolean, W: number, H: number, y0: number): Part[] => {
  const c = '#b87646', L = (p: V3[]) => tube(c, p, 0.045, 0.045, 'metal', 8), out: Part[] = [...frame(8.6, 5, 2.7, -0.3, '#34484a')];
  // 銅の線と、陶器の碍子
  out.push(L([[-W / 2, y0, 0], [W / 2, y0, 0]]), L([[-W / 2, y0 + H, 0], [W / 2, y0 + H, 0]]), ...[-1, 1].flatMap((s) => [L([[(s * W) / 2, y0, 0], [(s * W) / 2, y0 + H, 0]]), ...[y0, y0 + H].map((y) => knob(COPPER, [0.17, 0.17, 0.17], [(s * W) / 2, y, 0]))]));
  const insul = (x: number, y: number) => turn('#e6ddca', [[0, 0], [0.09, 0], [0.12, 0.06], [0.07, 0.1], [0.11, 0.15], [0.06, 0.2], [0, 0.22]], [x, y, -0.23], 'plain', 12, [Math.PI / 2, 0, 0]);
  for (const x of [-2.4, -0.9, 1.4, 2.6]) out.push(insul(x, y0 + H)); for (const x of [-2.4, 2.2]) out.push(insul(x, y0));
  // 抵抗: 陶器の筒に、色の帯
  const res = (x: number, y: number, w: number, bands: string[]): Part[] => [turn('#dccfb4', [[0, -w / 2], [0.12, -w / 2], [0.19, -w / 2 + 0.08], [0.2, -w / 2 + 0.2], [0.17, -w / 2 + 0.28], [0.17, w / 2 - 0.28], [0.2, w / 2 - 0.2], [0.19, w / 2 - 0.08], [0.12, w / 2], [0, w / 2]], [x, y, 0], 'plain', 18, [0, 0, Math.PI / 2]), ...bands.map((k, i) => cyl(k, [0.36, 0.09, 0.36], [x - 0.2 + i * 0.2, y, 0], [0, 0, Math.PI / 2], { n: 18 }))];
  out.push(...res(0.2, y0, 1.3, ['#7a4a2a', '#2f2f36', '#c79a44']));
  if (parallel) out.push(L([[-1.5, y0, 0], [-1.5, y0 + 1.5, 0], [-1.5, y0 + 1.5, 0]]), L([[1.9, y0, 0], [1.9, y0 + 1.5, 0]]), L([[-1.5, y0 + 1.5, 0], [1.9, y0 + 1.5, 0]]), ...[-1.5, 1.9].flatMap((x) => [y0, y0 + 1.5].map((y) => knob(COPPER, [0.15, 0.15, 0.15], [x, y, 0]))), ...res(0.2, y0 + 1.5, 1.2, ['#a8452f', '#2f2f36', '#c79a44']));
  // 発電機: 巻き線・歯車・丸い計器
  out.push(...put([iron('#4c5a5c', [1, 1.4, 0.7], [0, 0, 0]), box(BRASS, [1.06, 0.07, 0.76], [0, 0.66, 0], undefined, { m: 'metal' }), box(BRASS, [1.06, 0.07, 0.76], [0, -0.66, 0], undefined, { m: 'metal' }), cyl('#e9e1cc', [0.56, 0.06, 0.56], [0, 0.28, 0.36], [Math.PI / 2, 0, 0]), ring(BRASS, [0.62, 0.62, 1], [0, 0.28, 0.39], undefined, { r: 0.03 }), box('#8a3a2a', [0.02, 0.22, 0.015], [0.05, 0.34, 0.4], [0, 0, -0.5]), ...row(7, -0.7, 1.0, (t) => box('#4a4238', [0.014, 0.05, 0.012], [Math.sin(t) * 0.21, 0.24 + Math.cos(t) * 0.21, 0.395], [0, 0, -t])), ...row(6, -0.34, 0.34, (x) => ring(COPPER, [0.34, 0.34, 1], [x, -0.34, 0.3], [0, Math.PI / 2, 0], { r: 0.035 })), ...[-0.44, 0.44].flatMap((x) => [0.58, -0.58].map((y) => knob(BRASS, [0.06, 0.06, 0.06], [x, y, 0.36])))], -W / 2, y0 + H / 2, 0));
  // 街灯の受け口
  out.push(...put([turn(BRASS, [[0, -0.66], [0.13, -0.66], [0.16, -0.5], [0.3, -0.46], [0.3, -0.4], [0.24, -0.36], [0.24, -0.24], [0, -0.24]], [0, 0, 0], 'metal', 18), ...around(6, 0.5, (x, z) => tube(BRASS, [[x * 0.5, -0.4, z * 0.5], [x * 1.08, 0, z * 1.08], [x * 0.5, 0.5, z * 0.5], [0, 0.6, 0]], 0.014, 0.014, 'metal', 4)), knob(BRASS, [0.14, 0.14, 0.14], [0, 0.62, 0])], W / 2, y0 + H / 2, 0));
  return out;
};
/** 灯台のふもと: 回路。粒の速さが電流の大きさ */
function ScienceDevice({ lab, done, color }: D) {
  const dots = useRef<THREE.Group>(null);
  const s = lab ? OHM[lab.round]! : null;
  const I = lab ? current(lab.round, lab.volt, lab.ohm).total : done ? 0.3 : 0;
  const rate = s ? I / s.target : done ? 1 : 0;
  const over = rate > 1.001;
  const W = 7, H = 3.4, y0 = 0.9;
  const path = (t: number): [number, number] => {
    const L = 2 * (W + H);
    let d = (((t % 1) + 1) % 1) * L;
    if (d < H) return [-W / 2, y0 + d];
    d -= H;
    if (d < W) return [-W / 2 + d, y0 + H];
    d -= W;
    if (d < H) return [W / 2, y0 + H - d];
    return [W / 2 - (d - H), y0];
  };
  const phase = useRef(0);
  useFrame((_, dt) => {
    phase.current += dt * I * 0.28;
    dots.current?.children.forEach((c, i, all) => {
      const [x, y] = path(phase.current + i / all.length);
      c.position.set(x, y, 0.05);
      c.visible = I > 0;
    });
  });
  const heat = Math.min(1, rate);
  return (
    <group>
      <Build id={`dev|wire|${!!s?.parallel}`} parts={() => wires(!!s?.parallel, W, H, y0)} />
      {s?.parallel && <Label text={`${s.parallel} Ω`} h={0.42} at={[0.2, y0 + 2, 0.3]} />}
      {lab && <Label text={`${lab.volt} V`} h={0.44} at={[-W / 2, y0 + H / 2 + 1.05, 0.5]} />}
      {lab && <Label text={`${lab.ohm} Ω`} h={0.42} at={[0.2, y0 + 0.5, 0.3]} />}
      <group position={[W / 2, y0 + H / 2, 0]}><Ball c={over ? '#e8604a' : heat > 0.05 ? mix('#8f8a78', '#ffe3a0', Math.round(heat * 10) / 10) : '#98a3a3'} glow={heat > 0.05 ? 1 : 0} r={0.44} /></group>
      {lab && <Label text={`${I.toFixed(2)} A`} h={0.66} bg={over ? '#c23d2c' : '#0d1a22'} fg="#ffe9a8" at={[0, y0 + H + 0.62, 0.3]} />}
      <group ref={dots}>{Array.from({ length: 18 }, (_, i) => <Ball key={i} c="#c6eef0" glow={1} r={0.075} shadow={false} />)}</group>
    </group>
  );
}

const booth = (color: string): Part[] => [
  board_(2.6), plank(OAK, [2.8, 0.08, 1.3], [0, 1.03, -0.6]), ...[-1.2, 1.2].flatMap((x) => [post(TEAK, [0.13, 3.1, 0.13], [x, 1.55, -1.1]), post(TEAK, [0.13, 2.8, 0.13], [x, 1.4, 0]), tube(TEAK, [[x, 2.3, 0], [x * 0.75, 2.72, 0]], 0.035, 0.035, 'wood', 5)]), wood(TEAK, [2.7, 0.1, 0.1], [0, 2.76, 0]), wood(TEAK, [2.7, 0.1, 0.1], [0, 3.06, -1.1]), ...awning(mix(color, '#b8523f', 0.35), 2.9, 1.5, 3.12, -1.15, 0.42),
  // びん・天びん・果物かご
  ...[-1.05, -0.86, -0.68].flatMap((x, i) => [turn(['#b8523f', '#d2a03d', '#7f9a55'][i]!, [[0, 0], [0.07, 0], [0.075, 0.2], [0.035, 0.27], [0.035, 0.34], [0, 0.34]], [x, 1.07, -0.3 - (i % 2) * 0.16], 'glass', 12), cyl(OAK, [0.055, 0.06, 0.055], [x, 1.43, -0.3 - (i % 2) * 0.16], undefined, { m: 'bark' })]), ...put([turn(BRASS, [[0, 0], [0.13, 0], [0.03, 0.05], [0.025, 0.42], [0, 0.44]], [0, 0, 0], 'metal', 12), tube(BRASS, [[-0.24, 0.38, 0], [0, 0.44, 0], [0.24, 0.38, 0]], 0.014), ...[-0.24, 0.24].flatMap((x) => [tube(IRON, [[x, 0.38, 0], [x, 0.18, 0]], 0.006, 0.006, 'metal', 4), turn(BRASS, [[0, 0.15], [0.07, 0.15], [0.11, 0.19], [0, 0.17]], [x, 0, 0], 'metal', 12)])], 0.86, 1.07, -0.45),
  ...[-0.26, 0.14].flatMap((x, i) => [turn('#a8824e', [[0, 0], [0.16, 0], [0.22, 0.13], [0.2, 0.13], [0.15, 0.03], [0, 0.03]], [x, 1.07, -0.5], 'rope', 14), ...around(5, 0.09, (a, b) => ball(i ? '#c98a3a' : '#b8523f', [0.13, 0.12, 0.13], [x + a, 1.2, -0.5 + b]))]), ...put(barrel(), -1.75, 0, -1.1, 0, 0.9), ...put(crate(0.6, 0.44, 0.5), 1.8, 0, -1.2, 0.2), pool('#ffc77a', 2, [0, 0.05, 0.4]), knob(BRASS, [0.05, 0.05, 0.05], [0, 0.6, 0]),
];
const board_ = (w: number): Part => ({ g: 'box', m: 'board', c: '#9a6f47', s: [w, 0.98, 1.1], at: [0, 0.5, -0.6] });
const COATS = ['#46688c', '#a5533f', '#4f8a72', '#77679c', '#c09a4c'], SKINS = ['#e3b892', '#c98f68', '#efcdb0', '#9c6b4a', '#d9a47c'], HAIR = ['#3b2c2a', '#6b4430', '#8d8f98', '#241d20', '#8a5a34'];
/** 列にならぶ人。帽子や買い物かごで、少しずつちがう */
const shopper = (i: number): Part[] => { const c = COATS[i % 5]!, h = HAIR[(i * 3) % 5]!, k = i % 3; return put([
  ...[-0.07, 0.07].flatMap((x) => [post('#4a4038', [0.11, 0.34, 0.12], [x, 0.2, 0]), box('#33291f', [0.12, 0.08, 0.2], [x, 0.04, 0.03], undefined, { r: 0.03 })]), turn(c, [[0, 0.24], [0.21, 0.24], [0.19, 0.42], [0.15, 0.56], [0.17, 0.72], [0.12, 0.8], [0, 0.82]], [0, 0, 0], 'cloth', 16), ring(shade(c, 0.6), [0.33, 0.33, 1], [0, 0.55, 0], [Math.PI / 2, 0, 0], { r: 0.016, m: 'cloth' }), ...[-1, 1].map((s) => tube(shade(c, 0.94), [[s * 0.15, 0.73, 0], [s * 0.22, 0.56, 0.02], [s * 0.19, 0.42, 0.08]], 0.05, 0.045, 'cloth', 8)), ...[-1, 1].map((s) => ball(SKINS[i % 5]!, [0.08, 0.08, 0.08], [s * 0.19, 0.4, 0.09])),
  ball(SKINS[i % 5]!, [0.29, 0.31, 0.29], [0, 0.96, 0]), ball(h, [0.33, 0.33, 0.32], [0, 1, -0.03]), ...[-0.055, 0.055].map((x) => ball('#2a2320', [0.03, 0.045, 0.02], [x, 0.95, 0.143])), ...(k === 0 ? [turn('#c2a266', [[0, 1.08], [0.27, 1.06], [0.27, 1.08], [0.15, 1.11], [0.13, 1.22], [0, 1.24]], [0, 0, 0], 'rope', 18)] : k === 1 ? [ball(h, [0.15, 0.15, 0.15], [0, 1.18, -0.06])] : [turn(shade(c, 0.7), [[0, 1.09], [0.17, 1.07], [0.16, 1.17], [0.08, 1.22], [0, 1.23]], [0, 0, 0], 'cloth', 16)]), ...(i % 2 ? [turn('#a8824e', [[0, 0.16], [0.09, 0.16], [0.12, 0.28], [0, 0.26]], [0.23, 0, 0.12], 'rope', 12), ring('#8a6a3e', [0.2, 0.2, 1], [0.23, 0.31, 0.12], undefined, { r: 0.01, m: 'rope' })] : []),
], 0, 0, 0, 0.55 + (i % 4) * 0.12, 1 + (i % 3) * 0.05); };
/** 潮風市場: 買いたい人（左の列）と、並べる品（右の箱）。1つが5個分 */
function SocialDevice({ lab, done, color }: D) {
  const price = lab ? lab.price : 300, round = lab?.round ?? 0;
  const d = lab ? demand(round, price) : done ? 30 : 10, s = lab ? supply(round, price) : done ? 30 : 0;
  return (
    <group>
      <Build id={`dev|booth|${color}`} parts={() => booth(color)} />
      <Label text={`${price} 円`} h={0.72} at={[0, 1.75, 0.2]} />
      {Array.from({ length: Math.round(d / 5) }, (_, i) => {
        const x = -2.1 - (i % 5) * 0.62, z = 0.9 - Math.floor(i / 5) * 0.85;
        return <group key={i} position={[x, 0, z]}><Build id={`dev|man|${i % 15}`} parts={() => shopper(i % 15)} /></group>;
      })}
      {Array.from({ length: Math.round(s / 5) }, (_, i) => {
        const col = i % 4, row = Math.floor(i / 4) % 2, lay = Math.floor(i / 8);
        return (
          <group key={i} position={[2.2 + col * 0.72, 0.27 + lay * 0.54, 0.7 - row * 0.74]}>
            <Build id={`dev|crate|${color}`} ground={false} parts={() => [...put(crate(0.64, 0.44, 0.6), 0, -0.25, 0), ...Array.from({ length: 7 }, (_, k) => ball(k % 3 ? mix(color, '#c98a3a', 0.4) : '#c0693a', [0.21, 0.2, 0.21], [Math.cos(k * 1.05) * (k ? 0.18 : 0), 0.2 + (k ? 0 : 0.05), Math.sin(k * 1.05) * (k ? 0.17 : 0)])), leaf('#7f9a55', [0.2, 0.1, 0.2], [0.05, 0.3, 0], 'ivy', 5)]} />
          </group>
        );
      })}
      {lab && <Label text={`買いたい量 ${d}`} h={0.44} bg="#2b5bb8" at={[-3.3, 2, 0.4]} />}
      {lab && <Label text={`売りたい量 ${s}`} h={0.44} bg="#b35a14" at={[3.3, 2.6, 0.4]} />}
    </group>
  );
}

const banks = (done: boolean): Part[] => [
  ...[-1, 1].flatMap((s) => [stone('#a39c8e', [2.1, 1.44, 2.4], [s * 3.7, 0.7, 0], undefined, { r: 0.05 }), stone(GRANITE, [2.24, 0.14, 2.54], [s * 3.7, 1.42, 0]), ...row(3, -0.9, 0.9, (z, i) => rock('#8f897e', [0.7, 0.5 + (i % 2) * 0.2, 0.7], [s * 2.6, 0.12, z], [0, i, 0])), leaf('#7f9a55', [0.5, 0.5, 0.9], [s * 2.62, 0.95, 0.5 * s], 'ivy', 18), ...[-0.95, 0.95].flatMap((z) => [post('#8d3b30', [0.2, 1.7, 0.2], [s * 2.85, 2.2, z]), turn(BRASS, [[0, 0], [0.11, 0], [0.12, 0.06], [0.07, 0.11], [0.12, 0.18], [0.1, 0.27], [0, 0.4]], [s * 2.85, 3.03, z], 'metal', 12), ...[1.6, 2.86].map((y) => ring(BRASS, [0.24, 0.24, 1], [s * 2.85, y, z], [Math.PI / 2, 0, 0], { r: 0.018 }))]), ...row(4, 0, 0.9, (t) => stone(shade(GRANITE, 0.96 + t * 0.06), [0.32, 0.36 + t * 1.15, 1.2], [s * (5.1 - t * 0.36), (0.36 + t * 1.15) / 2, 0]))]),
  // 水ぎわの葦と、つないだ小舟
  ...row(9, -2.2, 2.2, (x, i) => tube('#8a9a5a', [[x, 0.05, 2.2 + (i % 3) * 0.12], [x + 0.05, 0.5, 2.24 + (i % 3) * 0.12], [x + 0.16, 0.8 + (i % 4) * 0.12, 2.3]], 0.018, 0.005, 'plain', 4)), ...put([{ ...turn('#7d5a42', [[0, 0], [0.26, 0], [0.4, 0.24], [0.36, 0.24], [0.24, 0.05], [0, 0.05]], [0, 0, 0], 'wood', 18) }, wood(OAK, [0.66, 0.04, 0.14], [0, 0.18, 0]), rod(TEAK, [0.035, 1.5, 0.035], [0.1, 0.3, 0], [0, 0, 1.2])], -1.4, 0.06, 1.2, 0.5, 1.2),
  // 書庫。くら造り
  ...put([stone(GRANITE, [1.86, 0.2, 1.36], [0, 0.08, 0]), box(LIME, [1.7, 1.4, 1.2], [0, 0.86, 0], undefined, { m: 'plaster' }), { g: 'box', m: 'board', c: '#4a403a', s: [1.74, 0.5, 1.24], at: [0, 0.42, 0] }, ...gable('#5f666b', 2.2, 0.8, 1.8, 1.52), slab(LIME, [[-0.83, 0], [0.83, 0], [0, 0.66]], 1.18, [0, 1.54, 0], 'plaster'), ...four(0.84, 0.59, (x, z) => wood(CEDAR, [0.1, 1.4, 0.1], [x, 0.86, z])), ...put(door_('#5b4a42', { w: 0.5, h: 0.9 }), -0.4, 0.16, 0.6), done ? lamp('box', '#ffd68c', [0.42, 0.42, 0.04], [0.4, 0.98, 0.6]) : pane('#6a6a68', [0.42, 0.42, 0.04], [0.4, 0.98, 0.6]), ...row(4, 0.24, 0.56, (x) => wood(TEAK, [0.03, 0.46, 0.05], [x, 0.98, 0.62])), wood(TEAK, [0.52, 0.05, 0.07], [0.4, 1.22, 0.62]), wood(TEAK, [0.52, 0.05, 0.07], [0.4, 0.75, 0.62]), cyl(BRASS, [0.3, 0.05, 0.3], [0, 1.9, 0.61], [Math.PI / 2, 0, 0], { m: 'metal' })], 4.1, 1.46, -1.9),
];
/** 橋の材料。言葉を焼き印した、大きな板 */
const beam_ = (c: string): Part[] => [...row(5, -0.7, 0.7, (z, i) => wood(shade(c, 0.9 + (i % 3) * 0.07), [1.66, 0.14, 0.33], [0, 0, z])), ...[-0.62, 0.62].flatMap((x) => [wood(CEDAR, [0.14, 0.1, 1.8], [x, -0.11, 0]), ...row(5, -0.7, 0.7, (z) => knob(IRON, [0.06, 0.04, 0.06], [x, 0.075, z]))]), ...[-0.9, 0.9].map((z) => tube(ROPE, [[-0.84, 0.02, z], [0, 0.05, z], [0.84, 0.02, z]], 0.035, 0.035, 'rope', 6))];
/** 霧の渡し: 主張・理由づけ・根拠の3枚で橋がかかる */
function JapaneseDevice({ lab, done, color }: D) {
  const planks = [
    { name: '主張', on: lab !== null || done, x: -1.75 },
    { name: '理由づけ', on: lab ? lab.reason !== null : done, x: 0 },
    { name: '根拠', on: lab ? lab.evidence !== null : done, x: 1.75 },
  ];
  const ref = useRef<THREE.Group>(null);
  const r = lab ? ARGUMENT[lab.round]! : null;
  const bad = (name: string) => lab?.result === 'ng' && ((name === '根拠' && lab.evidence !== r!.evidence[0]!.text) || (name === '理由づけ' && lab.reason !== r!.reason[0]!.text));
  useFrame((_, dt) => {
    ref.current?.children.forEach((g, i) => {
      const p = planks[i]!;
      const k = Math.min(1, dt * 6), ty = bad(p.name) ? 0.35 : p.on ? 1.5 : 4.4;
      g.position.y += (ty - g.position.y) * k;
      g.rotation.z += ((bad(p.name) ? 0.5 : 0) - g.rotation.z) * k;
      g.visible = p.on || g.position.y < 4.2;
    });
  });
  return (
    <group>
      <Build id="dev|pool" ground={false} shadow={false} parts={() => [{ g: 'box', m: 'water', c: '#5f9698', s: [5.4, 0.04, 5], at: [0, 0.07, 0] }, ...[-1, 1].flatMap((s) => row(9, -2.5, 2.5, (x, i) => rock('#948d81', [0.6, 0.3 + (i % 3) * 0.08, 0.42], [x, 0.08, s * 2.45], [0, i, 0]))), ...[[-1.6, 1.7], [-0.7, -1.6], [1.5, 1.3]].map(([x, z], i) => cyl('#6f8f55', [0.5 - i * 0.08, 0.02, 0.5 - i * 0.08], [x!, 0.1, z!], undefined, { m: 'cloth', n: 14 }))]} />
      <Build id={`dev|bank|${done}`} parts={() => banks(done)} />
      <group ref={ref}>
        {planks.map((p) => (
          <group key={p.name} position={[p.x, 4.4, 0]}>
            <Build id={`dev|plank|${p.name}|${color}`} ground={false} parts={() => beam_(p.name === '主張' ? mix(color, '#8d5a44', 0.45) : p.name === '根拠' ? '#a87b4c' : '#c9ab80')} />
            {lab && <Label text={p.name} h={0.44} at={[0, 0.46, 0.95]} />}
          </group>
        ))}
      </group>
    </group>
  );
}

/** 三つ塔の丘: 高さのちがう3つの塔と、伝言ドローン */
const TX: Record<Tower, number> = { A: -2.9, B: 0, C: 2.9 };
const TH = (t: Tower) => TOWERS[t] * 0.62;
/** 張り出した2階をもつ、木組みの塔 */
const tower = (h: number, color: string): Part[] => {
  const low = Math.max(0.7, h * 0.42), trim = mix(color, '#4b4353', 0.4), r = (y: number) => 0.84 - 0.2 * (y / h);
  return [
    turn(GRANITE, [[0, 0], [1, 0], [0.98, 0.16], [0.88, 0.2], [0.88, 0.3], [0, 0.3]], [0, 0, 0], 'stone', 20), turn('#cdbfa6', [[r(0.2), 0.2], [r(low), low]], [0, 0, 0], 'stone', 20), turn(CEDAR, [[r(low) - 0.05, low], [r(low) + 0.07, low], [r(low) + 0.07, low + 0.1], [r(low) - 0.05, low + 0.1]], [0, 0, 0], 'wood', 20), turn(LIME, [[r(low) + 0.02, low + 0.08], [r(h) + 0.03, h]], [0, 0, 0], 'plaster', 20),
    ...around(10, 1, (x, z, i, a) => { const y0 = low + 0.1, y1 = h - 0.08, b = a + (i % 2 ? 0.31 : -0.31); return [tube(CEDAR, [[x * (r(y0) + 0.03), y0, z * (r(y0) + 0.03)], [x * (r(y1) + 0.04), y1, z * (r(y1) + 0.04)]], 0.035, 0.035, 'wood', 5), tube(CEDAR, [[x * (r(y0) + 0.03), y0, z * (r(y0) + 0.03)], [Math.sin((a + b) / 2) * (r((y0 + y1) / 2) + 0.045), (y0 + y1) / 2, Math.cos((a + b) / 2) * (r((y0 + y1) / 2) + 0.045)], [Math.sin(b) * (r(y1) + 0.04), y1, Math.cos(b) * (r(y1) + 0.04)]], 0.026, 0.026, 'wood', 5)]; }),
    ...put(door_(trim, { w: 0.46, h: 0.62 }), 0, 0.14, 0.86), ...[1.4, -1.4, 3].flatMap((a) => (h - low > 0.9 ? put(window_(0.28, 0.42, { arch: true, box: '#c98a7a' }), Math.sin(a) * (r(h * 0.72) + 0.02), h * 0.72, Math.cos(a) * (r(h * 0.72) + 0.02), a) : [])),
    // 発着の台
    ...around(10, 0.78, (x, z, _i, a) => wood(TEAK, [0.07, 0.09, 0.34], [x, h - 0.12, z], [0, a, 0])), turn(OAK, [[0, h - 0.07], [0.98, h - 0.07], [0.98, h], [0, h]], [0, 0, 0], 'plank', 24), turn(trim, [[0.96, h - 0.09], [1.01, h - 0.09], [1.01, h + 0.03], [0.96, h + 0.03]], [0, 0, 0], 'wood', 24), ...around(14, 0.93, (x, z) => rod(IRON, [0.018, 0.22, 0.018], [x, h + 0.1, z])), ring(IRON, [1.98, 1.98, 1], [0, h + 0.21, 0], [Math.PI / 2, 0, 0], { r: 0.016 }), leaf(LEAFY, [0.3, h * 0.5, 0.3], [-0.72, h * 0.28, 0.42], 'ivy', 16), pool('#ffc77a', 1.2, [0, 0.05, 1]),
  ];
};
const pad = (hot: boolean): Part[] => [turn(BRASS, [[0, 0], [0.52, 0], [0.52, 0.05], [0.44, 0.07], [0, 0.07]], [0, 0, 0], 'metal', 24), hot ? lamp('cyl', '#ffdf8a', [0.8, 0.05, 0.8], [0, 0.07, 0]) : cyl('#8a8f92', [0.8, 0.05, 0.8], [0, 0.07, 0], undefined, { m: 'glass' }), ...(hot ? [pool('#ffd98a', 1.7, [0, 0.14, 0])] : [])];
/** 伝言ドローン。真ちゅうの胴に、手紙の筒を下げている */
const drone_ = (bad: boolean): Part[] => [
  turn('#5d6a70', [[0, -0.16], [0.16, -0.14], [0.27, -0.02], [0.26, 0.06], [0.16, 0.13], [0, 0.16]], [0, 0, 0], 'metal', 20), ring(BRASS, [0.58, 0.58, 1], [0, 0.01, 0], [Math.PI / 2, 0, 0], { r: 0.022 }), cyl(BRASS, [0.2, 0.07, 0.2], [0, 0, 0.26], [Math.PI / 2, 0, 0], { m: 'metal' }), lamp('ball', bad ? '#e8604a' : '#a5e6d4', [0.14, 0.14, 0.1], [0, 0, 0.29]), ...[-1, 1].flatMap((s) => [tube(BRASS, [[s * 0.2, 0.06, 0], [s * 0.4, 0.13, 0], [s * 0.58, 0.12, 0]], 0.024, 0.02), cyl(IRON, [0.1, 0.1, 0.1], [s * 0.58, 0.13, 0], undefined, { m: 'metal' }), ring(BRASS, [0.62, 0.62, 1], [s * 0.58, 0.17, 0], [Math.PI / 2, 0, 0], { r: 0.012 }), tube(IRON, [[s * 0.12, -0.12, 0], [s * 0.18, -0.3, 0], [s * 0.18, -0.32, 0.12]], 0.013)]), rod('#b08a58', [0.13, 0.34, 0.13], [0, -0.23, 0], [0, 0, Math.PI / 2]), ...[-0.17, 0.17].map((x) => cyl(BRASS, [0.15, 0.035, 0.15], [x, -0.23, 0], [0, 0, Math.PI / 2], { m: 'metal' })), tube(IRON, [[0, 0.14, -0.05], [0.02, 0.36, -0.08]], 0.008), ball('#b8523f', [0.05, 0.05, 0.05], [0.02, 0.38, -0.08]),
];
function EnglishDevice({ lab, done, color }: D) {
  const drone = useRef<THREE.Group>(null);
  const target = lab ? ENGLISH[lab.round]!.target : null;
  const goal = useRef(new THREE.Vector3());
  useFrame(({ clock }, dt) => {
    const g = drone.current;
    if (!g) return;
    const t = clock.elapsedTime;
    if (lab?.flight) goal.current.set(TX[lab.flight], TH(lab.flight) + 0.95, 0);
    else if (!lab && done) goal.current.set(Math.sin(t * 0.5) * 3.4, 4.2 + Math.sin(t * 1.3) * 0.6, 1);
    else goal.current.set(-4.4, 0.9, 1.4);
    g.position.lerp(goal.current, Math.min(1, dt * 2.4));
    g.position.y += Math.sin(t * 4) * 0.004;
    g.rotation.z = lab?.result === 'ng' && !lab.flight ? Math.sin(t * 16) * 0.25 : 0;
    g.children.forEach((c) => c.name === 'rotor' && (c.rotation.y = t * 24));
  });
  return (
    <group>
      {(['A', 'B', 'C'] as Tower[]).map((k) => (
        <group key={k} position={[TX[k], 0, 0]}>
          <Build id={`dev|tower|${k}|${color}`} parts={() => tower(TH(k), color)} />
          <group position-y={TH(k)}><Build id={`dev|pad|${target === k}`} ground={false} parts={() => pad(target === k)} /></group>
          <Label text={k} h={0.7} at={[0, Math.max(1.12, TH(k) * 0.56), 1.02]} />
        </group>
      ))}
      <group ref={drone} position={[-4.4, 0.9, 1.4]}>
        <Build id={`dev|drone|${lab?.result === 'ng'}`} ground={false} parts={() => drone_(lab?.result === 'ng')} />
        {[-0.58, 0.58].map((x) => <mesh key={x} name="rotor" position={[x, 0.18, 0]} scale={[0.52, 0.012, 0.06]} material={toon('#d5cdb8')}><boxGeometry /></mesh>)}
      </group>
    </group>
  );
}
export const DEVICES = { math: MathDevice, science: ScienceDevice, social: SocialDevice, japanese: JapaneseDevice, english: EnglishDevice };

// マイタウン。町の島と、家の中
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOORING, good, houseParts, isWear, SPOT, WALLPAPER, type Where } from '../content/goods';
import { AREA_OF, find, LAND, sizeOf, STALLS, tintOf, walk, type Put } from '../engine/town';
import { HELLOS } from '../content/profile';
import type { Look } from '../save';
import { townOf, useGame, type Door } from '../store';
import { play } from '../ui/sound';
import { stroll } from './bridge';
import { control } from './control';
import { around, awning, ball, barrel, box, BRASS, CHAR, crate, cyl, door_, iron, IRON, knob, lantern_, leaf, LEAFY, mix, OAK, PATINA, plank, pool, post, pot, put, ring, rng, rock, rod, ROPE, row, sconce, shade, sheet, slab, TEAK, tube, turn, wood, type Part, type V3 } from '../content/build';
import { Land, Sward } from './ground';
import { Box, Build, Label, toon } from './parts';
import { Person } from './person';

const inEdit = () => useGame.getState().panel?.kind === 'edit';
/** 服を見せる人形 */
const DOLL: Look = { skin: '#f4f1ea', hair: 'none', hairColor: '#f4f1ea', top: '#dfe4ea', bottom: '#c9d1db', extra: 'none', outfit: 'doll' };

export const keyOf = (p: Put, color: string): string => (p.d ? `house|${Object.values(p.d).join('|')}` : `${p.id}|${color}`);
export const spotOf = (t: { town: Put[] }): Put | undefined => t.town.find((p) => p.id === SPOT);
/** 釣りを見るカメラの、正面からのずれ */
const ANGLE = -0.7;
function Thing({ p }: { p: Put }) {
  const color = useGame((s) => (s.guest ? good(p.id)?.tints[p.c] ?? '#ffffff' : tintOf(p, s.save)));
  const on = useGame((s) => s.sel === p.u && s.panel?.kind === 'edit');
  const ref = useRef<THREE.Group>(null), pop = useRef(0);
  const g = good(p.id);
  const float = p.id === 'whale' || p.id === 'balloons';
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    // 置いた瞬間に、ぽんとふくらむ
    pop.current = Math.min(1, pop.current + dt * 3.4);
    const k = pop.current, s = k < 1 ? 1 + Math.sin(k * Math.PI * 2.5) * (1 - k) * 0.28 : 1;
    ref.current.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    ref.current.position.y = float ? Math.sin(clock.elapsedTime * 1.1 + p.u) * 0.12 : 0;
  });
  const [w, d] = sizeOf(p.id, p.r);
  // 建物をデザインするとき、手前で視界をふさぐものはかくす
  const hide = useGame((s) => {
    const fish = s.panel?.kind === 'fish';
    const q = s.panel?.kind === 'design' ? find(s.save.town, 'town', s.panel.u) : fish ? spotOf(s.save.town) : undefined;
    if (!q || q.u === p.u || good(p.id)?.flat) return false;
    const a = (q.r * Math.PI) / 2 + (fish ? ANGLE : 0.35), dx = p.x - q.x, dz = p.z - q.z;
    return dx * Math.sin(a) + dz * Math.cos(a) > 0 || Math.hypot(dx, dz) < 4;
  });
  return (
    <group position={[p.x, 0, p.z]} visible={!hide} onClick={(e) => {
      if (e.delta > 8 || !inEdit()) return;
      // 物を選んでいるとき、道やラグは地面として扱う（その上に置ける）
      const s = useGame.getState(), cur = s.where === 'island' ? undefined : find(s.save.town, s.where, s.sel);
      if (cur && cur.u !== p.u && g?.flat && !good(cur.id)?.flat) return;
      e.stopPropagation();
      if (useGame.getState().sel !== p.u) play('tap');
      useGame.setState({ sel: p.u, tight: false });
    }}>
      <group ref={ref} rotation-y={(p.r * Math.PI) / 2}>
        <Build id={keyOf(p, color)} parts={() => (p.d ? houseParts(p.d) : g!.parts(color))} />
        {isWear(p.id) && <group position-y={0.34}><Person look={{ ...DOLL, extra: p.id }} scale={0.9} /></group>}
      </group>
      {on && <Frame w={w} d={d} />}
    </group>
  );
}
/** 選んでいるものの足もとの枠 */
function Frame({ w, d }: { w: number; d: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => ref.current!.scale.setScalar(1.04 + Math.sin(clock.elapsedTime * 5) * 0.025));
  return (
    <group ref={ref} position-y={0.09}>
      <mesh rotation-x={-Math.PI / 2}><planeGeometry args={[w, d]} /><meshBasicMaterial color="#f2d38a" transparent opacity={0.32} depthWrite={false} /></mesh>
      {[-1, 1].map((s) => <group key={s}><Box c="#e0b04c" glow={0.8} shadow={false} size={[w + 0.12, 0.08, 0.1]} at={[0, 0, (s * d) / 2]} /><Box c="#e0b04c" glow={0.8} shadow={false} size={[0.1, 0.08, d + 0.12]} at={[(s * w) / 2, 0, 0]} /></group>)}
    </group>
  );
}
const Things = ({ w }: { w: Where }) => useGame((s) => townOf(s)[w]).map((p) => <Thing key={p.u} p={p} />);

/** 地面をさしたとき: つくる画面なら動かし、ふだんは歩く */
const press = (e: { delta: number; point: THREE.Vector3; stopPropagation(): void }) => {
  if (e.delta > 8) return;
  const g = useGame.getState();
  e.stopPropagation();
  if (inEdit()) {
    if (g.sel === null) return;
    const ok = g.moveTo(e.point.x, e.point.z);
    play(ok ? 'tap' : 'ng');
    useGame.setState({ tight: !ok });
  } else if (!g.panel) stroll(e.point.x, e.point.z);
};
function Grid({ w }: { w: Where }) {
  const on = useGame((s) => s.panel?.kind === 'edit');
  const o = AREA_OF[w];
  const geo = useMemo(() => {
    const v: number[] = [];
    for (let x = o.x0; x <= o.x1; x++) v.push(x, 0, o.z0, x, 0, o.z1);
    for (let z = o.z0; z <= o.z1 + 0.01; z += 1) v.push(o.x0, 0, z, o.x1, 0, z);
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  }, [o]);
  return <lineSegments geometry={geo} position-y={0.07} visible={on}><lineBasicMaterial color="#ffffff" transparent opacity={0.4} /></lineSegments>;
}

/** 木の小舟。板を重ねばりした胴に、腰かけ・かい・たたみかけの帆 */
export const dinghy = (): Part[] => {
  const L = 1.5, W = (u: number) => 0.7 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.3)), 0.6), out: Part[] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) out.push(tube(k === 3 ? '#b8523f' : shade('#e2d6bd', 0.84 + k * 0.05), Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1, y = k / 3; return [s * (W(u * 0.99) * Math.pow(0.24 + y * 0.76, 0.5) + 0.015), -0.36 + y * (0.44 + u * u * 0.2), u * L * (0.88 + y * 0.12)]; }), 0.078, 0.078, 'wood', 6));
  out.push(slab(OAK, Array.from({ length: 24 }, (_, i) => { const u = 1 - (i % 12) / 5.5, s = i < 12 ? 1 : -1; return [s * W(u) * 0.86, u * s * L * 0.9]; }), 0.03, [0, -0.2, 0], 'plank', [-Math.PI / 2, 0, 0]), ...[-0.7, 0.15, 0.85].map((z) => wood(TEAK, [W(z / L) * 1.9, 0.045, 0.24], [0, 0.03, z])), tube('#8a6a48', [[0, -0.2, -0.32], [0, 2.5, -0.32]], 0.045, 0.028, 'wood', 7), tube('#8a6a48', [[0, 0.55, -0.32], [0.12, 0.6, 1.15]], 0.028, 0.022, 'wood', 6), sheet('#e9dfc8', [[0, 2.36, -0.3], [0.01, 2.36, -0.29], [0.12, 0.64, 1.1], [0, 0.6, -0.28]], 0.16, 0.012), ...[0.62, 1.05, 1.5].map((y) => ring(ROPE, [0.13, 0.13, 1], [0, y, -0.32], [Math.PI / 2, 0, 0], { r: 0.012, m: 'rope' })), ...[-1, 1].flatMap((s) => [tube(TEAK, [[s * 0.34, 0.08, 1.05], [s * 0.42, 0.12, -0.5]], 0.018, 0.018, 'wood', 5), box(OAK, [0.13, 0.02, 0.36], [s * 0.43, 0.125, -0.66], undefined, { m: 'wood' }), ball('#c98a3a', [0.16, 0.3, 0.16], [s * 0.76, -0.06, 0.3], undefined, { m: 'cloth' }), tube(ROPE, [[s * 0.7, 0.14, 0.3], [s * 0.77, 0.08, 0.3]], 0.01, 0.01, 'rope', 4)]), ...put(lantern_(undefined, 0.5), 0, 0.12, -1.2), ring(ROPE, [0.34, 0.34, 1], [0.1, -0.13, 0.5], [Math.PI / 2, 0, 0], { r: 0.03, m: 'rope' }));
  return out;
};
export function Boat({ at }: { at: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { ref.current!.position.y = at[1] + Math.sin(clock.elapsedTime * 1.3) * 0.06; ref.current!.rotation.z = Math.sin(clock.elapsedTime) * 0.03; });
  return (
    <group ref={ref} position={at}>
      <Build id="town|boat" parts={dinghy} ground={false} />
    </group>
  );
}
const KEEPER: Record<'shop' | 'swap', { label: string; c: string; look: Look }> = {
  shop: { label: 'ショップ', c: '#f2674a', look: { skin: '#d9a47c', hair: 'curly', hairColor: '#6b4430', top: '#ffd35c', bottom: '#2b3a55', extra: 'cap', outfit: 'apron' } },
  swap: { label: '交換所', c: '#22b08a', look: { skin: '#f8dcc4', hair: 'bob', hairColor: '#8d8f98', top: '#22b08a', bottom: '#5a4668', extra: 'glasses', outfit: 'overall' } },
};
/** 屋台。帆布のひさしと、いっぱいの棚。店は雑貨、交換所は荷札と秤 */
const stall = (id: 'shop' | 'swap', c: string): Part[] => [
  ...row(12, -1.42, 1.42, (x) => wood(shade('#d3c6ab', 0.94 + ((x * 37) % 1) * 0.05), [0.25, 0.09, 1.9], [x, 0.045, -0.1])), { g: 'box', m: 'board', c: id === 'shop' ? '#8b5f41' : '#5d6f63', s: [3, 0.86, 0.6], at: [0, 0.5, 0.5] }, ...[-1.45, -0.5, 0.5, 1.45].map((x) => wood(TEAK, [0.09, 0.88, 0.08], [x, 0.5, 0.81])), plank(OAK, [3.16, 0.07, 0.84], [0, 0.96, 0.52]), wood(TEAK, [3.06, 0.08, 0.06], [0, 0.84, 0.82]),
  ...[-1.46, 1.46].flatMap((x) => [post(TEAK, [0.13, 2.7, 0.13], [x, 1.4, 0.72]), post(TEAK, [0.13, 3.1, 0.13], [x, 1.6, -0.92]), wood(TEAK, [0.08, 0.1, 1.7], [x, 2.66, -0.1]), tube(TEAK, [[x, 2.2, 0.72], [x * 0.78, 2.66, 0.72]], 0.036, 0.036, 'wood', 5)]), wood(TEAK, [3.1, 0.11, 0.1], [0, 2.72, 0.72]), wood(TEAK, [3.1, 0.11, 0.1], [0, 3.12, -0.92]), ...awning(mix(c, '#7a5a44', 0.12), 3.34, 2.02, 3.18, -1, 0.5),
  // うしろの棚
  { g: 'box', m: 'board', c: '#7d5a42', s: [2.8, 2.1, 0.06], at: [0, 1.2, -0.94] }, ...[1.25, 1.85].map((y) => wood(OAK, [2.7, 0.05, 0.3], [0, y, -0.78])), ...[1.28, 1.88].flatMap((y, j) => row(9, -1.2, 1.2, (x, i) => ((i + j) % 3 === 0 ? put(pot(['#b8523f', '#5d7a8c', '#d2a03d'][i % 3], 0.42), x, y, -0.78) : (i + j) % 3 === 1 ? [turn(['#7f9a55', '#a9c3bd', '#c98a7a'][i % 3]!, [[0, 0], [0.075, 0], [0.08, 0.18], [0.035, 0.24], [0.035, 0.3], [0, 0.3]], [x, y, -0.78], 'glass', 12)] : [box(['#8d4334', '#3f6a5c', '#c2954a'][i % 3]!, [0.2, 0.16, 0.2], [x, y + 0.08, -0.78], [0, i, 0], { m: 'cloth' }), box('#e4dac3', [0.03, 0.165, 0.205], [x, y + 0.08, -0.78], [0, i, 0])]))),
  // 看板と灯り
  slab(shade(c, 0.62), [[-0.7, 0], [0.7, 0], [0.62, -0.17], [0.7, -0.34], [-0.7, -0.34], [-0.62, -0.17]], 0.05, [0, 2.62, 0.82], 'wood'), ...(id === 'shop' ? [ring('#efe3c6', [0.2, 0.2, 1], [0, 2.49, 0.86], undefined, { r: 0.012 }), slab('#efe3c6', [[-0.13, 0], [0.13, 0], [0.1, -0.16], [-0.1, -0.16]], 0.02, [0, 2.47, 0.86], 'plain')] : [-1, 1].map((s) => slab('#efe3c6', [[-0.2, -0.02], [0.08, -0.02], [0.08, -0.07], [0.2, 0.02], [0.08, 0.11], [0.08, 0.05], [-0.2, 0.05]].map(([x, y]) => [x! * s, y! * s]), 0.02, [0, 2.45 + s * 0.07, 0.86], 'plain'))), ...[-1.1, 1.1].flatMap((x) => [tube(IRON, [[x, 2.7, 0.8], [x, 2.55, 0.8]], 0.008, 0.008, 'metal', 4), ...put(lantern_(undefined, 0.62), x, 2.22, 0.8)]), pool('#ffc77a', 2.5, [0, 0.1, 1.5]),
  ...(id === 'shop' ? [
    turn('#a8824e', [[0, 0], [0.2, 0], [0.27, 0.14], [0.24, 0.14], [0.18, 0.03], [0, 0.03]], [-1.08, 1, 0.55], 'rope', 16), ...around(6, 0.12, (x, z, i) => ball(i % 2 ? '#b8523f' : '#c98a3a', [0.15, 0.14, 0.15], [x - 1.08, 1.14, z + 0.55])), ...[['#d2a03d', -0.62], ['#5d7a8c', -0.46], ['#b8523f', -0.3]].map(([k, z], i) => cyl(k as string, [0.13, 0.6, 0.13], [-0.6 + i * 0.13, 1.06 + (i % 2) * 0.09, 0.56 + (z as number) * 0], [Math.PI / 2, 0.2, 0], { m: 'cloth' })), ...put([turn(TEAK, [[0, 0], [0.12, 0], [0.12, 0.02], [0, 0.02]], [0, 0, 0], 'wood', 16), slab('#c98a7a', [[-0.02, 0.02], [0.02, 0.02], [0.17, 0.24], [-0.17, 0.24]], 0.12, [0, 0, 0], 'cloth')], 0.62, 1, 0.5), ...put(crate(0.42, 0.3, 0.32), 1.12, 1, 0.52, 0.2), ...row(3, 1, 1.26, (x, i) => ball(['#d2a03d', '#7f9a55', '#b8523f'][i]!, [0.13, 0.13, 0.13], [x, 1.34, 0.52], undefined, { m: 'cloth' })), ...put(crate(0.7, 0.44, 0.4), 1.95, 0, 0.6, -0.2), leaf('#7f9a55', [0.6, 0.34, 0.4], [1.95, 0.54, 0.6], 'ivy', 16), leaf('#d8a9a0', [0.5, 0.26, 0.34], [1.95, 0.66, 0.6], 'bloom', 12),
  ] : [
    ...put(crate(0.5, 0.36, 0.38), -1.08, 1, 0.5, 0.2), ...put(crate(0.34, 0.24, 0.28, '#b08a62'), -1.06, 1.36, 0.48, -0.2), slab('#efe3c6', [[-0.07, 0], [0.07, 0], [0.07, -0.15], [0, -0.19], [-0.07, -0.15]], 0.01, [-1.02, 1.3, 0.73], 'cloth', [0, 0, 0.12]), ...put([turn(IRON, [[0, 0], [0.18, 0], [0.16, 0.06], [0.04, 0.1], [0.035, 0.42], [0, 0.44]], [0, 0, 0], 'metal', 14), turn(BRASS, [[0, 0.44], [0.1, 0.44], [0.2, 0.52], [0.18, 0.52], [0, 0.47]], [0, 0, 0], 'metal', 16), cyl('#ece3cd', [0.24, 0.05, 0.24], [0, 0.26, 0.07], [Math.PI / 2, 0, 0]), ring(BRASS, [0.27, 0.27, 1], [0, 0.26, 0.1], undefined, { r: 0.015 }), box('#8a3a2a', [0.014, 0.1, 0.01], [0.02, 0.29, 0.1], [0, 0, -0.5])], 0.98, 1, 0.5), ...['#8d4334', '#3b5878'].map((k, i) => box(k, [0.36, 0.05, 0.26], [0.42, 1.03 + i * 0.055, 0.55], [0, 0.15 + i * 0.3, 0])), ...put(barrel(), 1.95, 0, 0.5, 0, 0.85), ...put(crate(0.6, 0.44, 0.5), -1.98, 0, 0.45, 0.2),
  ]),
];
function Stall({ id }: { id: 'shop' | 'swap' }) {
  const k = KEEPER[id], [x, z] = STALLS[id];
  const near = useGame((s) => s.door === id), show = useGame((s) => s.where === 'town' && (!s.panel || s.panel.kind === 'edit'));
  return (
    <group position={[x, 0, z]} onClick={(e) => {
      if (e.delta > 8 || useGame.getState().panel || useGame.getState().guest || useGame.getState().where !== 'town') return;
      e.stopPropagation();
      control.walkTo(x, z + 1.5, () => useGame.getState().open({ kind: id }));
    }}>
      <Build id={`town|stall|${id}`} parts={() => stall(id, k.c)} />
      <group position={[0, 0.12, -0.15]}><Person look={k.look} /></group>
      {show && <Label text={k.label} at={[0, 3.5, 0.6]} h={0.55} bg={near ? k.c : '#16243acc'} />}
    </group>
  );
}

/** 出入りのときだけ動く、自分の家の扉。形は houseParts の扉に重ねる */
function HomeDoor({ home }: { home: Put }) {
  const all = useRef<THREE.Group>(null), hinge = useRef<THREE.Group>(null);
  const s = home.d!.shape, f = s === 'hex' ? 1.35 * Math.cos(Math.PI / 6) : s === 'round' ? 1.35 : s === 'step' ? 1.3 : 1.25;
  useFrame((_, dt) => {
    control.door += (control.doorTo - control.door) * Math.min(1, dt * 7);
    if (control.door < 0.004) control.door = control.doorTo;
    all.current!.visible = control.door > 0;
    hinge.current!.rotation.y = -1.9 * control.door;
  });
  return (
    <group position={[home.x, 0, home.z]} rotation-y={(home.r * Math.PI) / 2}>
      <group ref={all} visible={false}>
        <mesh position={[0, 0.74, f + 0.076]}><planeGeometry args={[0.7, 1.2]} /><meshBasicMaterial color="#ffe9a8" /></mesh>
        <mesh position={[0, 0.235, f + 0.95]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.9, 1.1]} /><meshBasicMaterial color="#ffe9a8" transparent opacity={0.4} depthWrite={false} /></mesh>
        <group ref={hinge} position={[-0.35, 0.74, f + 0.1]}><group position={[0.35, -0.6, -0.05]}><Build id={`town|leaf|${home.d!.door}`} ground={false} parts={() => door_(home.d!.door, { w: 0.68, h: 1.18 }).filter((p) => p.m !== 'stone')} /></group></group>
      </group>
    </group>
  );
}
/** 遊びに来たフレンドの姿。舟をおりて、家の近くまで歩いてくる */
function Visitor({ home }: { home: Put }) {
  const v = useGame((s) => s.visitor)!, show = useGame((s) => !s.panel);
  const ref = useRef<THREE.Group>(null), turn = useRef<THREE.Group>(null), walking = useRef(true), at = useRef({ x: 1.2, z: 11, t: 0, goal: null as [number, number] | null });
  useFrame((_, raw) => {
    // 舟の画面が出ている間は、まだ動きださない
    if (useGame.getState().shift?.step === 'out') return;
    const dt = Math.min(raw, 0.05), a = at.current, r = (home.r * Math.PI) / 2, town = townOf(useGame.getState());
    a.t += dt;
    a.goal ??= [home.x + Math.sin(r) * 3.4 - Math.cos(r) * 1.7, home.z + Math.cos(r) * 3.4 + Math.sin(r) * 1.7];
    const dx = a.goal[0] - a.x, dz = a.goal[1] - a.z, d = Math.hypot(dx, dz);
    // 物にさえぎられて着けないときは、その場で立ち止まる
    walking.current = d > 0.3 && a.t < 9;
    let want = Math.atan2(control.pos.x - a.x, control.pos.z - a.z);
    if (walking.current) {
      const [x, z] = walk(town, 'town', a.x + (dx / d) * 2.6 * dt, a.z + (dz / d) * 2.6 * dt);
      [a.x, a.z, want] = [x, z, Math.atan2(dx, dz)];
    }
    const y = turn.current!.rotation;
    y.y += (((want - y.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 7);
    // 着いたら、うれしくて2回はねる
    const k = a.t - 0.2;
    ref.current!.position.set(a.x, !walking.current && k < 11 ? Math.abs(Math.sin(k * 6)) * 0.22 : 0, a.z);
  });
  return <group ref={ref} visible={show}><group ref={turn}><Person look={v.look} walking={walking} /></group><Label text={v.memo || 'フレンド'} at={[0, 2.35, 0]} h={0.42} bg="#16936e" /></group>;
}

const quay = (): Part[] => {
  const f = rng(41), out: Part[] = [...row(15, 11.4, 16.2, (z, i) => wood(shade(OAK, 0.86 + ((i * 7) % 5) * 0.06), [2.46 + ((i * 3) % 4) * 0.03, 0.08, 0.3], [0, 0.02, z])), ...[-0.85, 0.85].map((x) => wood(CHAR, [0.18, 0.2, 5], [x, -0.12, 13.8]))];
  for (const x of [-1.1, 1.1]) for (const z of [12, 13.9, 15.8]) out.push(post('#6d5a48', [0.23, 2.3, 0.23], [x, -0.5, z]), cyl('#55633f', [0.26, 0.26, 0.26], [x, -0.66, z], undefined, { m: 'bark' }), iron(PATINA, [0.26, 0.05, 0.26], [x, 0.66, z]), ...row(3, 0.3, 0.42, (y) => ring(ROPE, [0.3, 0.3, 1], [x, y, z], [Math.PI / 2, 0, 0], { r: 0.027, m: 'rope' })));
  out.push(...put(lantern_(undefined, 0.75), 1.1, 0.68, 15.8), ...put(lantern_(undefined, 0.75), -1.1, 0.68, 12), pool('#ffc77a', 1.9, [0.8, 0.08, 15.4]), pool('#ffc77a', 1.9, [-0.9, 0.06, 12.2]), ...put(crate(0.5, 0.42, 0.42), -0.8, 0.06, 13.2, 0.15));
  // 岸の岩
  for (let i = 0; i < 26; i++) { const a = f() * 6.283, k = 0.35 + f() * 0.9, x = Math.cos(a), z = Math.sin(a), bx = LAND.x - LAND.r, bz = LAND.z - LAND.r; if (Math.abs(x) < 0.24) continue; let r = 5; while (Math.hypot(Math.max(0, Math.abs(x * r) - bx), Math.max(0, Math.abs(z * r) - bz)) < LAND.r + 2.7) r += 0.1; out.push(rock(shade('#958e82', 0.85 + f() * 0.25), [k * 1.2, k * 0.8, k], [x * r, -0.5, z * r], [f() * 0.4, f() * 6, 0])); }
  return out;
};
const signpost = (): Part[] => [...[-1.02, 1.02].flatMap((x) => [post(TEAK, [0.17, 1.95, 0.17], [x, 0.97, 0]), turn(BRASS, [[0, 0], [0.11, 0], [0.09, 0.06], [0.05, 0.1], [0, 0.18]], [x, 1.94, 0], 'metal', 12), rock('#958e82', [0.5, 0.3, 0.44], [x * 1.05, 0.06, 0.08])]), ...row(3, 1.16, 1.68, (y, i) => wood(shade('#8b5f41', 0.92 + i * 0.07), [2.76 + (i % 2) * 0.08, 0.25, 0.1], [0, y, 0])), wood(TEAK, [2.5, 0.07, 0.13], [0, 1.86, 0]), wood(TEAK, [2.5, 0.07, 0.13], [0, 0.98, 0]), ...[-1.15, 1.15].flatMap((x) => [1.16, 1.42, 1.68].map((y) => knob(IRON, [0.06, 0.06, 0.05], [x, y, 0.06]))), leaf(LEAFY, [0.5, 0.7, 0.3], [-1.05, 0.5, 0.05], 'ivy', 18), leaf('#d8a9a0', [0.7, 0.3, 0.36], [0.95, 0.2, 0.16], 'bloom', 14), leaf(LEAFY, [0.8, 0.26, 0.4], [0.95, 0.1, 0.14], 'ivy', 14)];
export function Town() {
  const quality = useGame((s) => s.save.settings.quality), taken = useGame((s) => townOf(s).town);
  const grow = useMemo(() => {
    // 置いた物と、店や道の上には生やさない
    const f = rng(97), free = (x: number, z: number, m: number) => Math.hypot(Math.max(0, Math.abs(x) - (LAND.x - LAND.r)), Math.max(0, Math.abs(z) - (LAND.z - LAND.r))) < LAND.r + 0.9 && !(Math.abs(x) < 1.4 && Math.abs(z) > 5) && !Object.values(STALLS).some(([a, b]) => Math.abs(x - a) < 2.4 && Math.abs(z - b) < 2) && !taken.some((p) => { const [w, d] = sizeOf(p.id, p.r); return Math.abs(x - p.x) < w / 2 + m && Math.abs(z - p.z) < d / 2 + m; });
    const pick = (n: number, m: number) => Array.from({ length: n }, (): [number, number, number] => [(f() - 0.5) * 2 * (LAND.x + 1), (f() - 0.5) * 2 * (LAND.z + 1), f()]).filter(([x, z]) => free(x, z, m));
    const g = pick(quality === 'high' ? 1500 : 450, 0.05), w = pick(80, 0.2);
    return { a: g.filter((_, i) => i % 2), b: g.filter((_, i) => !(i % 2)), c: w.filter((_, i) => i % 2), d: w.filter((_, i) => !(i % 2)) };
  }, [taken, quality]);
  const name = useGame((s) => (s.guest ? '友達の町' : s.save.town.name)), home = useGame((s) => townOf(s).town.find((p) => p.id === 'home')!);
  const guest = useGame((s) => s.guest), visitor = useGame((s) => s.visitor);
  const show = useGame((s) => s.where === 'town' && (!s.panel || s.panel.kind === 'edit'));
  const fishing = useGame((s) => s.panel?.kind === 'fish'), map = useGame((s) => (s.panel?.kind !== 'map' ? null : s.where === 'island' || s.panel.of === 'all' ? 'all' : 'town'));
  const spot = useGame((s) => spotOf(townOf(s)));
  return (
    <group>
      <Land shore="town" onClick={press} />
      <Sward color="#8b9d5e" items={grow.a} /><Sward color="#a3a868" items={grow.b} /><Sward color="#ece6d6" flower items={grow.c} /><Sward color="#d9b04c" flower items={grow.d} />
      <Build id="town|quay" parts={quay} ground={false} />
      <Boat at={[2.5, -0.42, 17]} />
      <Stall id="shop" />
      <Stall id="swap" />
      {/* 町の名前の看板 */}
      <group name="sign" position={[3.4, 0, 9]} rotation-y={-0.2} scale={0.7}>
        <Build id="town|sign" parts={signpost} />
        <Label text={name || 'マイタウン'} at={[0, 1.42, 0.16]} h={Math.min(0.52, 2.7 / Math.max(5, name.length))} bg="none" fg="#f3e8cc" />
      </group>
      <Grid w="town" />
      <Things w="town" />
      {guest && <Owner look={guest.look} home={home} hello={guest.me ? HELLOS[guest.me.hello]! : 'ようこそ！'} />}
      {visitor && <Visitor key={visitor.n} home={home} />}
      <HomeDoor home={home} />
      {fishing && spot && <Rod spot={spot} />}
      {map === 'all' && <Label text={name || 'マイタウン'} at={[0, 8, 0]} h={3} bg="#ffd84d" fg="#16243a" front />}
      {map === 'town' && <Signs home={home} spot={spot} />}
      {show && <Label text={guest ? '友達の家' : '自分の家'} at={[home.x, 0.5 + home.d!.floors * 1.7 + 2.5, home.z]} h={0.42} bg="#16243acc" />}
    </group>
  );
}
/** 町のマップに出す、場所の名前 */
function Signs({ home, spot }: { home: Put; spot: Put | undefined }) {
  const tall = useThree((s) => s.size.width / s.size.height < 0.95), linked = useGame((s) => s.save.bridge && !s.guest), h = tall ? 1.7 : 1.25;
  const list: [string, number, number, string][] = [['自分の家', home.x, home.z - 2.4, '#16243a'], ['ショップ', STALLS.shop[0], STALLS.shop[1] - 1, KEEPER.shop.c], ['交換所', STALLS.swap[0], STALLS.swap[1] - 1, KEEPER.swap.c], ['舟着き場', 0, 14.4, '#3f7fd6'], ...(spot ? [['釣りスポット', spot.x, spot.z - 1.9, '#3f7fd6'] as [string, number, number, string]] : []), ...(linked ? [['島への橋', 0, -13.4, '#7d5636'] as [string, number, number, string]] : [])];
  return <>{list.map(([t, x, z, c]) => <Label key={t} text={t} at={[x, 6, z]} h={h} bg={c} front />)}</>;
}
/** 竿と糸とうき。ようすは control.rod を見る */
function Rod({ spot }: { spot: Put }) {
  const line = useRef<THREE.Mesh>(null), float = useRef<THREE.Group>(null), pole = useRef<THREE.Group>(null), rings = useRef<THREE.Group>(null), st = useRef({ now: 'idle', t: 0 });
  const [tip, end, mid] = useMemo(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], []);
  useFrame(({ clock }, dt) => {
    const s = st.current, a = (spot.r * Math.PI) / 2, T = clock.elapsedTime;
    if (s.now !== control.rod) { s.now = control.rod; s.t = 0; }
    s.t += dt;
    const c = control.pos, up = s.now === 'pull' ? Math.min(1, s.t * 4) : 0, bend = s.now === 'bite' ? Math.sin(T * 38) * 0.05 + 0.16 : 0;
    // 手もとから池のまん中へ向けて、竿をのばす
    const reach = 1.25 - up * 0.75, high = 1.75 + up * 0.85 - bend * 1.6;
    tip.set(c.x - Math.sin(a) * reach + Math.cos(a) * 0.3, high, c.z - Math.cos(a) * reach - Math.sin(a) * 0.3);
    mid.set(c.x + Math.cos(a) * 0.3, 0.85, c.z - Math.sin(a) * 0.3);
    pole.current!.position.copy(mid).lerp(tip, 0.5);
    pole.current!.lookAt(tip);
    pole.current!.scale.z = mid.distanceTo(tip);
    // 投げると山なりに飛び、当たりで沈み、引くと手もとへ上がる
    const fly = Math.min(1, s.t / 0.5), wet = 0.33 + (s.now === 'wait' ? Math.sin(T * 2.6) * 0.025 : s.now === 'bite' ? -0.14 + Math.sin(T * 26) * 0.05 : 0);
    end.set(spot.x - Math.sin(a) * 0.35, wet, spot.z - Math.cos(a) * 0.35);
    if (s.now === 'idle') end.copy(tip).setY(tip.y - 0.75 + Math.sin(T * 1.5) * 0.04);
    else if (s.now === 'wait' && fly < 1) end.lerpVectors(tip, end, fly).setY(tip.y + (wet - tip.y) * fly + Math.sin(fly * Math.PI) * 0.8);
    else if (s.now === 'pull') end.lerp(tip, Math.min(0.8, s.t * 2)).setY(wet + Math.min(1.6, s.t * 4));
    float.current!.position.copy(end);
    line.current!.position.copy(tip).lerp(end, 0.5);
    line.current!.lookAt(end);
    line.current!.scale.z = Math.max(0.01, tip.distanceTo(end));
    const busy = s.now === 'bite' || (s.now === 'wait' && s.t > 0.5);
    rings.current!.visible = busy;
    rings.current!.position.set(spot.x - Math.sin(a) * 0.35, 0.305, spot.z - Math.cos(a) * 0.35);
    rings.current!.children.forEach((m, i) => {
      const k = (T * (s.now === 'bite' ? 1.9 : 0.55) + i * 0.5) % 1;
      m.scale.setScalar(0.15 + k * (s.now === 'bite' ? 0.95 : 0.6));
      ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
    });
  });
  return (
    <>
      <group ref={pole}><mesh rotation-x={Math.PI / 2} material={toon('#b0935a')} castShadow><cylinderGeometry args={[0.012, 0.032, 1, 8]} /></mesh><mesh rotation-x={Math.PI / 2} position-z={-0.4} material={toon('#5a4030')}><cylinderGeometry args={[0.04, 0.045, 0.2, 10]} /></mesh>{[-0.28, -0.05, 0.18, 0.38].map((z) => <mesh key={z} rotation-x={Math.PI / 2} position-z={z} material={toon('#8a3a2a')}><cylinderGeometry args={[0.028 - z * 0.022, 0.029 - z * 0.022, 0.018, 8]} /></mesh>)}</group>
      <mesh ref={line}><boxGeometry args={[0.018, 0.018, 1]} /><meshBasicMaterial color="#ffffff" /></mesh>
      <group ref={float}><Build id="town|float" ground={false} parts={() => [turn('#c0482f', [[0.13, 0], [0.12, 0.08], [0.05, 0.16], [0, 0.17]], [0, 0, 0], 'plain', 16), turn('#efe6d0', [[0, -0.16], [0.06, -0.14], [0.12, -0.07], [0.13, 0]], [0, 0, 0], 'plain', 16), ring('#2f2a25', [0.275, 0.275, 1], [0, 0, 0], [Math.PI / 2, 0, 0], { r: 0.008 }), tube('#d2a03d', [[0, 0.14, 0], [0, 0.36, 0]], 0.016, 0.01, 'wood', 6), ball('#c0482f', [0.05, 0.05, 0.05], [0, 0.38, 0])]} /></group>
      <group ref={rings}>{[0, 1].map((i) => <mesh key={i} rotation-x={-Math.PI / 2}><ringGeometry args={[0.86, 1, 40]} /><meshBasicMaterial color="#ffffff" transparent depthWrite={false} /></mesh>)}</group>
    </>
  );
}
/** 釣りスポットの正面（立つ所と、向き） */
export function fishAt(p: Put): [number, number, number] {
  const a = (p.r * Math.PI) / 2;
  return [p.x + Math.sin(a) * 1.05, p.z + Math.cos(a) * 1.05, a + Math.PI];
}
/** 友達の町の持ち主。家の前で迎える */
function Owner({ look, home, hello }: { look: Look; home: Put; hello: string }) {
  const a = (home.r * Math.PI) / 2, ref = useRef<THREE.Group>(null);
  const [x, z] = useMemo(() => walk(townOf(useGame.getState()), 'town', home.x + Math.sin(a) * 2.6 + Math.cos(a) * 1.3, home.z + Math.cos(a) * 2.6 - Math.sin(a) * 1.3), [home, a]);
  const age = useRef(0);
  useFrame((_, dt) => {
    // 着いてすぐは、はねて喜ぶ
    if (useGame.getState().shift?.step === 'out') return;
    age.current += dt;
    ref.current!.position.y = age.current < 3.2 ? Math.abs(Math.sin(age.current * 6)) * 0.26 : 0;
    const want = Math.atan2(control.pos.x - x, control.pos.z - z), r = ref.current!.rotation;
    r.y += (((want - r.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 5);
  });
  return <group position={[x, 0, z]}><group ref={ref}><Person look={look} /></group><Label text={hello} at={[0, 2.35, 0]} h={0.42} bg="#16243acc" /></group>;
}
/** 町ぜんたいの写真。カードにのせるので、町の名前の看板は写さない */
export function Shot() {
  const { gl, scene } = useThree();
  useEffect(() => {
    control.shot = (g, w, h) => {
      const size = gl.getSize(new THREE.Vector2()), ratio = gl.getPixelRatio(), cam = new THREE.PerspectiveCamera(30, w / h, 1, 400), sign = scene.getObjectByName('sign');
      cam.position.set(0, 20, 28);
      cam.lookAt(0, 0.8, -0.8);
      cam.updateMatrixWorld();
      if (sign) sign.visible = false;
      gl.setPixelRatio(1);
      gl.setSize(w, h, false);
      gl.render(scene, cam);
      g.drawImage(gl.domElement, 0, 0, w, h);
      if (sign) sign.visible = true;
      gl.setPixelRatio(ratio);
      gl.setSize(size.x, size.y, false);
    };
    return () => { control.shot = null; };
  }, [gl, scene]);
  return null;
}
/** 部屋。床板・腰板・柱と梁・窓の外の景色 */
const room = (w: string, f: string, time: 'day' | 'evening' | 'night'): Part[] => {
  const o = AREA_OF.home, z0 = o.z0, T = '#7a573e', sky = { day: ['#b9d6dd', '#6fa3a8', '#8b9d5e'], evening: ['#f0b98a', '#8d8791', '#6d6a4a'], night: ['#26385c', '#1d3354', '#22303a'] }[time], out: Part[] = [], g = (c: string, s: V3, at: V3): Part => ({ g: 'box', m: 'lamp', glow: true, c, s, at });
  // 床板は1枚ずつ。長さと濃さがちがう
  for (let i = 0; i < 20; i++) { const z = z0 + 0.2 + i * 0.4; let x = -5; for (let k = 0; x < 5 - 0.01; k++) { const L = Math.min(5 - x, k ? 1.7 + ((i * 7 + k * 5) % 6) * 0.3 : 0.7 + ((i * 5) % 6) * 0.42); out.push(box(shade(f, 0.92 + ((i * 3 + k * 7) % 6) * 0.028), [L - 0.012, 0.1, 0.388], [x + L / 2, -0.05, z], undefined, { m: 'wood', r: 0.008 })); x += L; } }
  out.push(wood(T, [10.5, 0.36, 0.14], [0, -0.17, o.z1 + 0.06]), box(shade(f, 0.7), [10.4, 0.2, 8.3], [0, -0.22, 0], undefined, { m: 'wood' }));
  // 奥の壁は、窓の所をあける
  const panel = (x: number, W: number, y: number, h: number) => box(w, [W, h, 0.2], [x, y, z0 - 0.1], undefined, { m: 'plaster' });
  out.push(panel(0, 3.04, 1.8, 3.6), panel(-4.25, 1.94, 1.8, 3.6), panel(4.25, 1.94, 1.8, 3.6), ...[-2.4, 2.4].flatMap((x) => [panel(x, 1.8, 0.65, 1.3), panel(x, 1.8, 3.25, 0.7)]));
  for (const s of [-1, 1]) out.push(box(w, [0.2, 3.6, 8.2], [s * 5.1, 1.8, 0], undefined, { m: 'plaster' }), { g: 'box', m: 'board', c: shade('#a98462', 0.95), s: [0.05, 0.92, 8], at: [s * 4.98, 0.5, 0] }, wood(T, [0.09, 0.07, 8.1], [s * 4.97, 0.98, 0]), wood(T, [0.07, 0.14, 8.1], [s * 4.97, 0.07, 0]), wood(T, [0.24, 0.2, 8.3], [s * 5.08, 3.62, 0]), wood(T, [0.2, 3.6, 0.2], [s * 4.94, 1.8, z0 + 0.06]), wood(T, [0.24, 3.7, 0.2], [s * 5.08, 1.8, o.z1 + 0.05]));
  out.push({ g: 'box', m: 'board', c: shade('#a98462', 0.95), s: [9.9, 0.92, 0.05], at: [0, 0.5, z0 + 0.02] }, wood(T, [9.9, 0.07, 0.1], [0, 0.98, z0 + 0.04]), wood(T, [9.9, 0.14, 0.07], [0, 0.07, z0 + 0.04]), wood(T, [10.3, 0.22, 0.26], [0, 3.62, z0]), wood(T, [0.18, 3.6, 0.14], [0, 1.8, z0 + 0.03]), ...[-1, 1].flatMap((s) => [tube(T, [[s * 0.06, 2.9, z0 + 0.08], [s * 0.7, 3.54, z0 + 0.08]], 0.05, 0.05, 'wood', 5)]));
  for (const x of [-2.4, 2.4]) {
    // 窓の外: 空・海・丘
    out.push(g(sky[0]!, [2.6, 2, 0.02], [x, 2.1, z0 - 0.9]), g(sky[1]!, [2.6, 0.62, 0.02], [x, 1.4, z0 - 0.86]), { ...slab(sky[2]!, [[-1.3, 0], [1.3, 0], [1.3, 0.3], [0.7, 0.42], [0, 0.26], [-0.6, 0.38], [-1.3, 0.2]], 0.02, [x, 1.2, z0 - 0.82], 'plain'), glow: true });
    out.push(...[-0.93, 0.93].map((k) => wood('#e6dcc6', [0.13, 1.72, 0.3], [x + k, 2.1, z0 - 0.06])), wood('#e6dcc6', [2.1, 0.14, 0.3], [x, 2.93, z0 - 0.06]), wood(T, [2.24, 0.09, 0.44], [x, 1.27, z0 + 0.04]), wood('#e6dcc6', [0.06, 1.6, 0.06], [x, 2.1, z0 - 0.08]), ...[1.76, 2.34].map((y) => wood('#e6dcc6', [1.8, 0.05, 0.05], [x, y, z0 - 0.08])), rod(BRASS, [0.035, 2.5, 0.035], [x, 3.08, z0 + 0.14], [0, 0, Math.PI / 2]), ...[-1.25, 1.25].map((k) => knob(BRASS, [0.1, 0.1, 0.1], [x + k, 3.08, z0 + 0.14])));
    for (const s of [-1, 1]) out.push(...row(5, 0.78, 1.16, (k, i) => tube(shade('#d9cbb0', 0.92 + (i % 2) * 0.1), [[x + s * k, 3.06, z0 + 0.14], [x + s * (k + 0.02), 2.2, z0 + 0.15 + (i % 2) * 0.03], [x + s * (k + 0.06), 1.12, z0 + 0.14]], 0.055, 0.075, 'cloth', 6)));
    out.push(...put(pot(undefined, 0.55), x + 0.5, 1.32, z0 + 0.1), leaf(LEAFY, [0.32, 0.34, 0.3], [x + 0.5, 1.62, z0 + 0.1], 'ivy', 14));
  }
  // 灯り・額・玄関マット
  out.push(...[-1, 1].flatMap((s) => put(sconce(), s * 0.75, 2.3, z0 + 0.02)), wood(T, [0.62, 0.5, 0.04], [-3.98, 2.2, z0 + 0.03]), box('#e9dfc6', [0.5, 0.38, 0.02], [-3.98, 2.2, z0 + 0.055]), slab('#6f9096', [[-0.2, -0.12], [0.2, -0.12], [0.2, -0.02], [0.06, 0.08], [-0.04, 0], [-0.12, 0.05], [-0.2, -0.02]], 0.01, [-3.98, 2.2, z0 + 0.07], 'plain'), box('#8a5a44', [1.64, 0.03, 0.72], [0, 0.015, 3.6], undefined, { m: 'cloth' }), ...[-0.72, 0.72].map((x) => box('#d9cbb0', [0.05, 0.034, 0.72], [x, 0.017, 3.6], undefined, { m: 'cloth' })), box('#d9cbb0', [1.2, 0.033, 0.05], [0, 0.017, 3.36], undefined, { m: 'cloth' }), box('#d9cbb0', [1.2, 0.033, 0.05], [0, 0.017, 3.84], undefined, { m: 'cloth' }));
  return out;
};
export function Home() {
  const { wall, floor } = useGame(townOf), o = AREA_OF.home, w = WALLPAPER[wall]!, f = FLOORING[floor]!;
  return (
    <group>
      <Build id={`room|${w}|${f}|${control.time}`} parts={() => room(w, f, control.time)} ground={false} />
      <mesh visible={false} rotation-x={-Math.PI / 2} onClick={press}><planeGeometry args={[o.x1 * 2, o.z1 * 2]} /></mesh>
      <Grid w="home" />
      <Things w="home" />
    </group>
  );
}

/** 近くで使える場所を見つける（毎フレーム） */
export function useTownDoor(): () => void {
  return () => {
    const g = useGame.getState(), { x, z } = control.pos;
    const at = (a: number, b: number, r: number) => Math.hypot(x - a, z - b) < r;
    let d: Door | null = null;
    if (g.where === 'island') d = at(0, 18.4, 1.9) ? 'boat' : null;
    else if (g.where === 'home') d = at(0, 4, 1.4) ? 'exit' : null;
    else {
      const h = townOf(g).town.find((p) => p.id === 'home')!, a = (h.r * Math.PI) / 2;
      d = !g.guest && at(STALLS.shop[0], STALLS.shop[1] + 1.4, 1.9) ? 'shop' : !g.guest && at(STALLS.swap[0], STALLS.swap[1] + 1.4, 1.9) ? 'swap' : at(h.x + Math.sin(a) * 1.9, h.z + Math.cos(a) * 1.9, 1.3) ? 'home' : at(0, 11.4, 1.3) ? 'back' : null;
      const f = spotOf(townOf(g));
      if (!d && !g.guest && f && at(f.x, f.z, 2.6)) d = 'fish';
    }
    if (d !== g.door) useGame.setState({ door: d });
  };
}

const V = 2 * Math.tan((18 * Math.PI) / 180);
/** 町と家の中のカメラ */
export function townCamera(p: THREE.Vector3, t: THREE.Vector3, A: number, height: number): void {
  const { where, panel, save, shift } = useGame.getState(), tall = A < 0.95;
  if (panel?.kind === 'design') {
    // パネルは、横長なら右、縦長なら下に出る
    const q = find(save.town, 'town', panel.u);
    if (!q) return;
    const a = (q.r * Math.PI) / 2, h = 2.7 + (q.d?.floors ?? 1) * 1.7, d = Math.max(tall ? 5.4 / (V * A) : 9, (h * 1.3) / (V * (tall ? 0.44 : 0.9)));
    const side = tall ? 0 : 0.19 * V * d * A, down = tall ? 0.25 * V * d : 0;
    t.set(q.x + Math.cos(a) * side, h * 0.5 - down, q.z - Math.sin(a) * side);
    const b = a + (tall ? 0.45 : 0.3);
    p.set(t.x + Math.sin(b) * d, t.y + d * 0.28, t.z + Math.cos(b) * d);
    return;
  }
  if (panel?.kind === 'fish' && where === 'town') {
    const q = spotOf(save.town);
    if (!q) return;
    // 近すぎると品物が透けるので、少し引いた所から見る
    const a = (q.r * Math.PI) / 2 + ANGLE, d = tall ? 13 : 11.5, down = 0.19 * V * d;
    t.set(q.x, 0.9 - down, q.z);
    p.set(q.x + Math.sin(a) * d * 0.88, 0.9 - down + d * 0.46, q.z + Math.cos(a) * d * 0.88);
    return;
  }
  if (panel?.kind === 'map' && where === 'town') {
    // まっすぐ上から見た、町の姿
    const d = Math.max(38 / (V * A), 42 / V);
    t.set(0, 0, 1.5);
    p.set(0, d, 1.5 + d * 0.1);
    return;
  }
  const edit = panel?.kind === 'edit', tray = edit ? Math.min(0.5, 250 / height) : 0;
  if (where === 'home') {
    const d = Math.max(11.6 / (V * A), 9.4 / (V * (1 - tray)));
    const k = edit ? 0.95 : 0.62, n = Math.hypot(1, k);
    t.set(0, 0.7, (tray / 2) * V * d * 0.9);
    p.set(0, 0.7 + (d * k) / n, t.z + d / n);
    return;
  }
  if (edit) {
    const d = tall ? 30 : 27;
    t.set(control.view.x, 0, control.view.z + (tray / 2) * V * d * 1.2);
    p.set(t.x, d * 0.8, t.z + d * 0.6);
    return;
  }
  const k = tall ? 1.2 : 1;
  t.set(control.pos.x, 1, control.pos.z - 2.6);
  p.set(control.pos.x, 1 + 5.8 * k, control.pos.z + 9 * k);
  // 家に入るときは、扉へ寄る
  if (shift?.kind === 'door' && shift.step === 'out' && control.doorTo) {
    const h = townOf(useGame.getState()).town.find((q) => q.id === 'home')!;
    t.set(h.x, 1, h.z);
    p.set(h.x, 2.6, h.z + 5.4 * k);
  }
}
/** 町をつくる間、なぞって見る場所をずらす */
export function Pan() {
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    let id = -1, x = 0, y = 0;
    const down = (e: PointerEvent) => { if (inEdit() && useGame.getState().where === 'town') [id, x, y] = [e.pointerId, e.clientX, e.clientY]; };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const k = (V * 28) / el.clientHeight, o = AREA_OF.town;
      control.view.x = Math.max(o.x0, Math.min(o.x1, control.view.x - (e.clientX - x) * k));
      control.view.z = Math.max(o.z0, Math.min(o.z1, control.view.z - (e.clientY - y) * k * 1.25));
      [x, y] = [e.clientX, e.clientY];
    };
    const up = (e: PointerEvent) => { if (e.pointerId === id) id = -1; };
    el.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
  }, [el]);
  return null;
}

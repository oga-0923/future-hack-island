// マイタウン。町の島と、家の中
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FLOORING, good, houseParts, isWear, SPOT, WALLPAPER, type Part, type Where } from '../content/goods';
import { AREA_OF, find, LAND, sizeOf, STALLS, tintOf, walk, type Put } from '../engine/town';
import { HELLOS } from '../content/profile';
import type { Look } from '../save';
import { townOf, useGame, type Door } from '../store';
import { play } from '../ui/sound';
import { stroll } from './bridge';
import { control } from './control';
import { GLOW, model, SOLID } from './model';
import { Ball, Box, Label, Pole, toon } from './parts';
import { Person } from './person';

const inEdit = () => useGame.getState().panel?.kind === 'edit';
const Model = ({ id, parts }: { id: string; parts: () => Part[] }) => {
  const m = model(id, parts);
  return (
    <>
      {m.solid && <mesh geometry={m.solid} material={SOLID} castShadow receiveShadow />}
      {m.glow && <mesh geometry={m.glow} material={GLOW} />}
    </>
  );
};
/** 服を見せる人形 */
const DOLL: Look = { skin: '#f4f1ea', hair: 'none', hairColor: '#f4f1ea', top: '#dfe4ea', bottom: '#c9d1db', extra: 'none' };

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
        <Model id={keyOf(p, color)} parts={() => (p.d ? houseParts(p.d) : g!.parts(color))} />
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
      <mesh rotation-x={-Math.PI / 2}><planeGeometry args={[w, d]} /><meshBasicMaterial color="#ffd84d" transparent opacity={0.34} depthWrite={false} /></mesh>
      {[-1, 1].map((s) => <group key={s}><Box c="#ffc93c" glow={0.6} shadow={false} size={[w + 0.12, 0.08, 0.1]} at={[0, 0, (s * d) / 2]} /><Box c="#ffc93c" glow={0.6} shadow={false} size={[0.1, 0.08, d + 0.12]} at={[(s * w) / 2, 0, 0]} /></group>)}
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

const land = (grow: number, depth: number) => {
  const s = new THREE.Shape(), r = LAND.r + 1.4 + grow, x = LAND.x - LAND.r, z = LAND.z - LAND.r;
  ([[x, z, 0], [-x, z, 1], [-x, -z, 2], [x, -z, 3]] as const).forEach(([cx, cz, q]) => {
    for (let i = 0; i <= 14; i++) {
      const a = ((q + i / 14) * Math.PI) / 2, k = r + Math.sin(a * 6 + 1) * 0.14;
      s[q || i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * k, cz + Math.sin(a) * k);
    }
  });
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
};
export function Boat({ at }: { at: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { ref.current!.position.y = at[1] + Math.sin(clock.elapsedTime * 1.3) * 0.06; ref.current!.rotation.z = Math.sin(clock.elapsedTime) * 0.03; });
  return (
    <group ref={ref} position={at}>
      <mesh material={toon('#c4573f')} scale={[0.75, 0.55, 1.5]} rotation-x={Math.PI} castShadow><sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={toon('#e8d3ac')} scale={[0.72, 1.46, 1]} rotation-x={-Math.PI / 2} position-y={0.02}><circleGeometry args={[1, 24]} /></mesh>
      <Pole c="#7d5636" r={0.05} h={2.4} at={[0, 1.2, -0.1]} />
      <mesh material={toon('#fff6df')} position={[0, 1.5, 0.35]} rotation={[0, Math.PI / 2, 0]} castShadow><cylinderGeometry args={[0.04, 0.72, 1.5, 3]} /></mesh>
      <Box c="#7d5636" size={[1.1, 0.08, 0.3]} at={[0, 0.1, 0.7]} />
    </group>
  );
}
const KEEPER: Record<'shop' | 'swap', { label: string; c: string; look: Look }> = {
  shop: { label: 'ショップ', c: '#f2674a', look: { skin: '#d9a47c', hair: 'curly', hairColor: '#6b4430', top: '#ffd35c', bottom: '#2b3a55', extra: 'cap' } },
  swap: { label: '交換所', c: '#22b08a', look: { skin: '#f8dcc4', hair: 'bob', hairColor: '#8d8f98', top: '#22b08a', bottom: '#5a4668', extra: 'glasses' } },
};
function Stall({ id }: { id: 'shop' | 'swap' }) {
  const k = KEEPER[id], [x, z] = STALLS[id];
  const near = useGame((s) => s.door === id), show = useGame((s) => s.where === 'town' && (!s.panel || s.panel.kind === 'edit'));
  return (
    <group position={[x, 0, z]} onClick={(e) => {
      if (e.delta > 8 || useGame.getState().panel || useGame.getState().guest || useGame.getState().where !== 'town') return;
      e.stopPropagation();
      control.walkTo(x, z + 1.5, () => useGame.getState().open({ kind: id }));
    }}>
      <Box c="#b9824d" size={[3, 0.9, 0.7]} at={[0, 0.45, 0.5]} />
      <Box c="#f6f3ea" size={[3.1, 0.1, 0.85]} at={[0, 0.95, 0.5]} />
      {[-1.45, 1.45].map((a) => <Pole key={a} c="#7d5636" r={0.07} h={2.7} at={[a, 1.35, 0.7]} />)}
      {[-1.45, 1.45].map((a) => <Pole key={a} c="#7d5636" r={0.07} h={3.1} at={[a, 1.55, -0.7]} />)}
      {Array.from({ length: 8 }, (_, i) => <Box key={i} c={i % 2 ? '#ffffff' : k.c} size={[0.42, 0.08, 1.9]} at={[-1.47 + i * 0.42, 2.85, 0.05]} rot={[0.26, 0, 0]} />)}
      {id === 'shop'
        ? <><Ball c="#ff7a6b" r={0.17} at={[-1, 1.15, 0.5]} /><Pole c="#4c8dff" r={0.13} h={0.36} at={[-0.55, 1.18, 0.5]} /><Box c="#ffd35c" size={[0.34, 0.34, 0.34]} at={[0.95, 1.17, 0.5]} rot={[0, 0.5, 0]} /></>
        : <><Box c="#c98d50" size={[0.5, 0.36, 0.4]} at={[-0.95, 1.18, 0.5]} rot={[0, 0.3, 0]} /><Box c="#8b6cf0" size={[0.42, 0.3, 0.36]} at={[0.95, 1.15, 0.5]} rot={[0, -0.3, 0]} /></>}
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
        <group ref={hinge} position={[-0.35, 0.74, f + 0.1]}><Box c={home.d!.door} size={[0.7, 1.2, 0.06]} at={[0.35, 0, 0]} /><Ball c="#ffc93c" r={0.05} at={[0.58, 0, 0.06]} /></group>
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

export function Town() {
  const geo = useMemo(() => ({ grass: land(0, 0.7), sand: land(1.9, 0.5), foam: land(2.5, 0.01) }), []);
  const name = useGame((s) => (s.guest ? '友達の町' : s.save.town.name)), home = useGame((s) => townOf(s).town.find((p) => p.id === 'home')!);
  const guest = useGame((s) => s.guest), visitor = useGame((s) => s.visitor);
  const show = useGame((s) => s.where === 'town' && (!s.panel || s.panel.kind === 'edit'));
  const fishing = useGame((s) => s.panel?.kind === 'fish'), map = useGame((s) => (s.panel?.kind !== 'map' ? null : s.where === 'island' || s.panel.of === 'all' ? 'all' : 'town'));
  const spot = useGame((s) => spotOf(townOf(s)));
  return (
    <group>
      <group rotation-x={-Math.PI / 2}>
        <mesh geometry={geo.grass} material={toon('#8fcf74')} position-z={-0.7} receiveShadow onClick={press} />
        <mesh geometry={geo.sand} material={toon('#f0dcae')} position-z={-0.95} receiveShadow onClick={press} />
        <mesh geometry={geo.foam} position-z={-0.7}><meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} /></mesh>
      </group>
      <Box c="#a9784c" size={[2.4, 0.2, 5]} at={[0, -0.05, 13.6]} />
      {[-1.1, 1.1].flatMap((x) => [12, 15.6].map((z) => <Pole key={`${x}${z}`} c="#7d5636" r={0.11} h={1.4} at={[x, 0, z]} />))}
      <Boat at={[2.4, -0.5, 14.4]} />
      <Stall id="shop" />
      <Stall id="swap" />
      {/* 町の名前の看板 */}
      <group name="sign" position={[3.4, 0, 9]} rotation-y={-0.2} scale={0.7}>
        {[-0.95, 0.95].map((x) => <Pole key={x} c="#7d5636" r={0.08} h={1.5} at={[x, 0.75, 0]} />)}
        <Box c="#c98d50" size={[2.7, 0.8, 0.14]} at={[0, 1.4, 0]} />
        <Label text={name || 'マイタウン'} at={[0, 1.42, 0.2]} h={Math.min(0.5, 2.6 / Math.max(5, name.length))} bg="none" fg="#ffffff" />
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
      <group ref={pole}><mesh rotation-x={Math.PI / 2} material={toon('#7d5636')} castShadow><cylinderGeometry args={[0.02, 0.045, 1, 8]} /></mesh></group>
      <mesh ref={line}><boxGeometry args={[0.018, 0.018, 1]} /><meshBasicMaterial color="#ffffff" /></mesh>
      <group ref={float}><Ball c="#f2674a" glow={0.3} r={0.13} at={[0, 0.05, 0]} /><Ball c="#ffffff" r={0.125} at={[0, -0.02, 0]} /><Pole c="#ffd84d" glow={0.4} r={0.025} h={0.26} at={[0, 0.24, 0]} /></group>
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
export function Home() {
  const { wall, floor } = useGame(townOf), o = AREA_OF.home, w = WALLPAPER[wall]!, f = FLOORING[floor]!;
  const night = control.time === 'night';
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={toon(f)} receiveShadow onClick={press}><planeGeometry args={[o.x1 * 2, o.z1 * 2]} /></mesh>
      <Box c={f} size={[10.4, 0.3, 8.4]} at={[0, -0.17, 0]} />
      <Box c={w} shadow={false} size={[10.4, 3.6, 0.2]} at={[0, 1.8, o.z0 - 0.1]} />
      {[-1, 1].map((s) => <Box key={s} c={w} shadow={false} size={[0.2, 3.6, 8.2]} at={[s * 5.1, 1.8, 0]} />)}
      <Box c="#ffffff" shadow={false} size={[10, 0.24, 0.06]} at={[0, 0.12, o.z0 + 0.03]} />
      {[-1, 1].map((s) => <Box key={s} c="#ffffff" shadow={false} size={[0.06, 0.24, 8]} at={[s * 4.97, 0.12, 0]} />)}
      {/* 窓 */}
      {[-2.4, 2.4].map((x) => (
        <group key={x} position={[x, 2.1, o.z0 + 0.02]}>
          <Box c="#ffffff" shadow={false} size={[1.9, 1.5, 0.08]} />
          <mesh position-z={0.05}><planeGeometry args={[1.66, 1.26]} /><meshBasicMaterial color={night ? '#1b2b52' : control.time === 'evening' ? '#f6b48c' : '#a9dcf2'} /></mesh>
          <Box c="#ffffff" shadow={false} size={[0.07, 1.3, 0.12]} />
          <Box c="#ffffff" shadow={false} size={[1.7, 0.07, 0.12]} />
        </group>
      ))}
      <Box c="#8a3b46" shadow={false} size={[1.6, 0.04, 0.7]} at={[0, 0.02, 3.6]} />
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

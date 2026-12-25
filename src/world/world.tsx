import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GUIDE, PLACES } from '../content/places';
import { problem, setsOf } from '../content/sets';
import type { Phase } from '../content/types';
import { dueList } from '../engine/review';
import { hasBridge, townOf, useGame, type Panel, type PlaceId } from '../store';
import { Bridge, stroll } from './bridge';
import { DEVICES } from './devices';
import { control } from './control';
import { AREA, CENTER, deckY, onBridge, RADIUS, resolve, scatter, STAND, TOWN_Z, type Spot } from './layout';
import { ECHO_AT, Echoes, Fireworks, Lamps, Landmark, Plaza } from './landmarks';
import { Ball, Box, Label, leafy, Pole, toon } from './parts';
import { Person } from './person';
import { Boat, Home, Pan, Shot, Town, townCamera, useTownDoor } from './town';
import { walk } from '../engine/town';

export type Time = 'day' | 'evening' | 'night';
const SKY: Record<Time, { sky: string; sea: string; sun: string; sunI: number; hemi: string; hemiI: number }> = {
  day: { sky: '#a9dcf2', sea: '#3fa7cf', sun: '#fff3dc', sunI: 1.9, hemi: '#e8f6ff', hemiI: 1.25 },
  evening: { sky: '#f6b48c', sea: '#4c86ad', sun: '#ffb877', sunI: 2, hemi: '#ffdcc4', hemiI: 1.15 },
  night: { sky: '#1b2b52', sea: '#1d4270', sun: '#a9c0ff', sunI: 1.25, hemi: '#7f97d6', hemiI: 1.35 },
};

/** 1つの場所に寄って見る画面なら、その場所 */
const FOCUS = (p: Panel | null): PlaceId | null => (p && (p.kind === 'lab' || p.kind === 'phaseup' || (p.kind === 'run' && p.step)) ? p.place : null);

function Instances({ items, geo, color, y, size, vary = 0.35, tree = false }: { tree?: boolean; items: [number, number, number][]; geo: THREE.BufferGeometry; color: string; y: number; size: number; vary?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    items.forEach(([x, z, k], i) => {
      const s = size * (1 - vary / 2 + k * vary);
      o.position.set(x, y * s, z);
      o.rotation.y = k * 6;
      o.scale.setScalar(s);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [items, y, size, vary]);
  return <instancedMesh ref={ref} args={[geo, tree ? leafy(color) : toon(color), items.length]} castShadow receiveShadow />;
}

function Ground({ onWalk }: { onWalk: (x: number, z: number) => void }) {
  const save = useGame((s) => s.save);
  const trees = useMemo(() => scatter(58, 91, 3.2), []);
  const flowers = useMemo(() => scatter(190, 407, 1.6), []);
  const tufts = useMemo(() => scatter(520, 733, 1.5), []);
  const geo = useMemo(() => ({
    trunk: new THREE.CylinderGeometry(0.13, 0.19, 1.3, 8), crown: new THREE.IcosahedronGeometry(0.95, 2), top: new THREE.IcosahedronGeometry(0.66, 2), flower: new THREE.SphereGeometry(0.11, 8, 6), tuft: new THREE.ConeGeometry(0.09, 0.34, 4),
  }), []);
  const land = useMemo(() => {
    const ring = (r: number, seed: number) => {
      const s = new THREE.Shape();
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2, rr = r + Math.sin(a * 5 + seed) * 0.5 + Math.sin(a * 3 + 1) * 0.6;
        s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      return s;
    };
    const ext = (r: number, depth: number) => new THREE.ExtrudeGeometry(ring(r, 0), { depth, bevelEnabled: false });
    return { grass: ext(RADIUS, 0.7), sand: ext(RADIUS + 2.3, 0.5) };
  }, []);
  const labOn = useGame((s) => FOCUS(s.panel) !== null);
  // 装置を見るとき、手前で視界をふさぐ木はかくす
  const [far, front] = useMemo(() => {
    const blocks = ([x, z]: [number, number, number]) => Object.values(AREA).some(([ax, az]) => Math.abs(x - ax) < 9 && z > az && z < az + 24);
    return [trees.filter((t) => !blocks(t)), trees.filter(blocks)];
  }, [trees]);
  const allDone = PLACES.every((p) => save.booted[p.id]);
  return (
    <group>
      <group position={[CENTER[0], 0, CENTER[1]]} rotation-x={-Math.PI / 2}>
        <mesh geometry={land.grass} material={toon('#86c56a')} position-z={-0.7} receiveShadow
          onClick={(e) => { if (e.delta < 8 && !useGame.getState().panel) { e.stopPropagation(); onWalk(e.point.x, e.point.z); } }} />
        <mesh geometry={land.sand} material={toon('#f0dcae')} position-z={-0.95} receiveShadow />
      </group>
      {/* 道と広場 */}
      {Object.entries(AREA).map(([id, [x, z]]) => {
        const l = Math.hypot(x, z);
        return (
          <group key={id}>
            <mesh rotation={[-Math.PI / 2, 0, Math.atan2(-z, x)]} position={[x / 2, 0.02, z / 2]} material={toon('#e8d8b4')} receiveShadow><planeGeometry args={[l, 2]} /></mesh>
            <mesh rotation-x={-Math.PI / 2} position={[x, 0.03, z]} material={toon('#ddcfae')} receiveShadow><circleGeometry args={[7.2, 48]} /></mesh>
          </group>
        );
      })}
      <mesh rotation-x={-Math.PI / 2} position-y={0.04} material={toon('#efe3c8')} receiveShadow><circleGeometry args={[5, 48]} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05} material={toon('#d9c8a2')} receiveShadow><ringGeometry args={[4.1, 4.4, 48]} /></mesh>
      {/* 中央の塔: 5本の柱が、直した研究所の色に光る */}
      <group position={[0, 0, -3]}>
        <Pole c="#d8d3c8" r={1.75} r2={2} h={0.4} at={[0, 0.2, 0]} seg={32} />
        {PLACES.map((s, i) => {
          const a = (i / 5) * Math.PI * 2 + Math.PI / 2, on = !!save.booted[s.id];
          return <group key={s.id} position={[Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2]}><Pole c="#f3f0e8" r={0.13} h={1.5} at={[0, 1.05, 0]} /><Ball c={on ? s.color : '#8d97a3'} glow={on ? 0.8 : 0} r={0.21} at={[0, 1.92, 0]} /></group>;
        })}
        <Core on={allDone} />
      </group>
      {/* 桟橋 */}
      <Box c="#a9784c" size={[2.6, 0.2, 6]} at={[0, -0.05, 21.6]} />
      {[-1.2, 1.2].flatMap((x) => [19.4, 21.6, 23.8].map((z) => <Pole key={`${x}${z}`} c="#7d5636" r={0.12} h={1.5} at={[x, 0, z]} />))}
      {[far, front].map((ts, i) => (
        <group key={i} visible={i === 0 || !labOn}>
          <Instances items={ts} tree geo={geo.trunk} color="#8a6242" y={0.6} size={1.15} />
          <Instances items={ts} tree geo={geo.crown} color="#4f9c58" y={1.75} size={1.15} />
          <Instances items={ts} tree geo={geo.top} color="#6bb566" y={2.7} size={1.15} />
        </group>
      ))}
      <Instances items={tufts} geo={geo.tuft} color="#62a850" y={0.15} size={1} />
      {['#ffffff', '#ffd35c', '#f08aa8'].map((c, i) => <Instances key={c} items={flowers.filter((_, j) => j % 3 === i)} geo={geo.flower} color={c} y={0.12} size={1} />)}
    </group>
  );
}
function Core({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * (on ? 0.9 : 0.12);
    ref.current.position.y = 1.35 + Math.sin(clock.elapsedTime) * 0.08;
  });
  return (
    <group ref={ref}>
      {[0, 1].map((i) => <mesh key={i} material={toon(on ? '#ffe28a' : '#9aa5b3', on ? 0.7 : 0)} rotation={[i * 1.3, 0, 0.4]} castShadow><torusGeometry args={[0.72 - i * 0.16, 0.055, 10, 36]} /></mesh>)}
      <mesh material={toon(on ? '#ffffff' : '#7b8797', on ? 0.8 : 0)}><octahedronGeometry args={[0.3]} /></mesh>
    </group>
  );
}

const Sea = ({ color }: { color: string }) => <mesh rotation-x={-Math.PI / 2} position-y={-0.72}><planeGeometry args={[900, 900]} /><meshBasicMaterial color={color} /></mesh>;
/** 島の波うちぎわ */
function Foam() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => ref.current?.children.forEach((c, i) => c.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.7 + i * 2) * 0.012)));
  return (
    <group ref={ref} position={[CENTER[0], -0.7, CENTER[1]]}>
      {[1.2, 3].map((d, i) => <mesh key={d} rotation-x={-Math.PI / 2}><ringGeometry args={[RADIUS + 2 + d, RADIUS + 2.35 + d, 96]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.4 - i * 0.18} depthWrite={false} /></mesh>)}
    </group>
  );
}

function Areas() {
  const { save, panel, lab, near, where } = useGame();
  const focus = FOCUS(panel);
  const map = panel?.kind === 'map';
  const tall = useThree((s) => s.size.width / s.size.height < 0.95);
  return (
    <>
      {PLACES.map((p) => {
        const Device = DEVICES[p.id], [x, z] = AREA[p.id], done = !!save.booted[p.id], st = save.places[p.id];
        // 全部開け終えたあとは、最後の PHASE の明かりを灯したままにする
        const own = setsOf(p.id, Math.min(st.phase, 4) as Phase), total = own.length, lit = own.filter((s) => st.cleared.includes(s.id)).length;
        // PHASE UP の演出では、変わる瞬間まで前の姿を見せる
        const lv = panel?.kind === 'phaseup' && panel.place === p.id ? panel.from : st.phase;
        return (
          <group key={p.id} position={[x, 0, z - 1.4]} visible={!focus || focus === p.id || AREA[focus][1] > z}>
            <Device lab={panel?.kind === 'lab' && focus === p.id ? lab : null} done={done} color={p.color} />
            <Landmark id={p.id} lv={lv} on={done} color={p.color} />
            {done && <Lamps total={total} lit={lit} color={p.color} />}
            {map && !save.found[p.id] && <Mist />}
            {map && (
              <group onClick={(e) => { e.stopPropagation(); if (save.found[p.id]) useGame.setState({ warp: p.id, panel: null }); }}>
                <Label text={save.found[p.id] ? p.name : '？？？'} at={[0, 8.4, 0]} h={tall ? 3 : 2.1} bg={save.found[p.id] ? p.color : '#16243a'} front />
              </group>
            )}
          </group>
        );
      })}
      {([...PLACES.map((p) => [p.id, p.resident, p.color]), ['guide', GUIDE, '#26364f']] as [Spot, typeof GUIDE, string][]).map(([id, r, c]) => (
        <Resident key={id} id={id} look={r.look} name={r.name} color={c} near={near === id} hide={focus !== null || map || where !== 'island'} away={focus !== null && focus !== id} />
      ))}
    </>
  );
}
/** 全体マップで、まだ行っていない場所をおおう霧 */
function Mist() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => ref.current!.children.forEach((c, i) => (c.position.x = c.userData.x + Math.sin(clock.elapsedTime * 0.4 + i) * 0.5)));
  return (
    <group ref={ref}>
      {Array.from({ length: 13 }, (_, i) => {
        const a = i * 2.4, r = Math.sqrt(i / 13) * 6.4, x = Math.cos(a) * r;
        return <mesh key={i} userData={{ x }} position={[x, 2.4 + (i % 3) * 1.1, Math.sin(a) * r]} scale={[3.3, 2.3, 3.1]}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color={i % 2 ? '#ffffff' : '#e4ecf6'} transparent opacity={0.94} /></mesh>;
      })}
    </group>
  );
}
function Resident({ id, look, name, color, near, hide, away }: { away: boolean; id: Spot; look: typeof GUIDE.look; name: string; color: string; near: boolean; hide: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const [x, z] = STAND[id];
  const isNew = useGame((s) => !s.save.met[id]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const d = Math.hypot(control.pos.x - x, control.pos.z - z);
    const want = d < 6 ? Math.atan2(control.pos.x - x, control.pos.z - z) : 0;
    const diff = ((want - ref.current.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    ref.current.rotation.y += diff * Math.min(1, dt * 6);
  });
  return (
    <group position={[x, 0, z]} visible={!away}>
      <group ref={ref} onClick={(e) => {
        if (e.delta > 8 || useGame.getState().where !== 'island') return;
        e.stopPropagation();
        const a = Math.atan2(control.pos.x - x, control.pos.z - z);
        control.walkTo(x + Math.sin(a) * 1.3, z + Math.cos(a) * 1.3, () => useGame.getState().open({ kind: 'talk', who: id }));
      }}>
        <Person look={look} scale={1.06} />
      </group>
      {!hide && <Label text={name} at={[0, 2.35, 0]} h={0.4} bg={near ? color : '#16243acc'} front />}
      {!hide && isNew && <Label text="!" at={[0, 2.95, 0]} h={0.55} bg="#ffd84d" fg="#16243a" front />}
    </group>
  );
}

/** 島に浮かぶ残響の数（3つの束まで） */
export const echoCount = (mem: Parameters<typeof dueList>[0]): number => Math.min(3, Math.ceil(dueList(mem, Date.now(), 9).length / 3));

const linked = (g: ReturnType<typeof useGame.getState>): boolean => g.where !== 'home' && !g.guest && g.save.bridge && hasBridge(g.save);
const SPEED = 5.2;
const NEAR = 2.3;
function Player() {
  const where = useGame((s) => s.where);
  const look = useGame((s) => s.save.look);
  const zone = useRef<PlaceId | null>(null);
  const echo = useRef(0);
  const armed = useRef(true);
  const due = useGame((s) => echoCount(s.save.mem));
  useEffect(() => { echo.current = due; }, [due]);
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const door = useTownDoor();
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const g = useGame.getState();
    if (g.warp) {
      if (g.where !== 'island') g.go('island');
      const [x, z] = STAND[g.warp];
      control.pos.set(x, 0, z + 1.8);
      control.ry = Math.PI;
      control.target = null;
      control.snap = true;
      useGame.setState({ warp: null });
    }
    const [ix, iz] = g.panel || g.shift ? [0, 0] : control.input();
    let vx = ix, vz = iz;
    if (vx || vz) control.target = null;
    else if (control.target && !g.panel) {
      while (control.via[0] && Math.hypot(control.via[0].x - control.pos.x, control.via[0].z - control.pos.z) < 0.6) { control.via.shift(); control.stuck = 0; }
      const goal = control.via[0] ?? control.target;
      const dx = goal.x - control.pos.x, dz = goal.z - control.pos.z, d = Math.hypot(dx, dz);
      control.stuck += dt;
      if ((!control.via.length && d < 0.16) || control.stuck > 9) {
        const f = control.onArrive;
        control.target = control.onArrive = null;
        control.via = [];
        if (d < 1.2) f?.();
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }
    let over = false;
    const l = Math.hypot(vx, vz);
    walking.current = l > 0.05;
    if (walking.current) {
      const s = (SPEED * Math.min(1, l)) / l;
      const nx = control.pos.x + vx * s * dt, nz = control.pos.z + vz * s * dt;
      const o = g.where === 'town' ? TOWN_Z : 0, on = linked(g) ? onBridge(control.pos.x, control.pos.z + o, nx, nz + o) : null;
      const [x, z] = on ? [on[0], on[1] - o] : g.where === 'island' ? resolve(nx, nz) : walk(townOf(g), g.where, nx, nz);
      control.pos.set(x, 0, z);
      // 橋のまん中で、となりへ移る。行ったり来たりしても切りかわり続けないように、境目をずらす
      over = !!on && (g.where === 'island' ? on[1] > 30.5 : on[1] < 29.5);
      control.ry = Math.atan2(vx, vz);
    }
    group.current!.position.copy(control.pos);
    // 橋の反りと、釣りの足場の高さに乗せる
    const wz = control.pos.z + (g.where === 'town' ? TOWN_Z : 0);
    if (g.panel?.kind === 'fish') group.current!.position.y = 0.43;
    else if (linked(g) && onBridge(control.pos.x, wz, control.pos.x, wz)) group.current!.position.y = deckY(wz) + 0.05;
    const diff = ((control.ry - inner.current!.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    inner.current!.rotation.y += diff * Math.min(1, dt * 14);
    group.current!.visible = !FOCUS(g.panel) && g.panel?.kind !== 'design';
    if (over) {
      g.cross();
      group.current!.position.z = control.pos.z;
      return;
    }
    door();
    if (g.where !== 'island') {
      zone.current = null;
      return;
    }
    // 場所に入ったら、名前を出して地図に記録する
    const here = PLACES.find((p) => Math.hypot(control.pos.x - AREA[p.id][0], control.pos.z - AREA[p.id][1]) < 8.2)?.id ?? null;
    if (here !== zone.current) {
      zone.current = here;
      if (here && !g.panel) {
        useGame.setState({ banner: { n: (g.banner?.n ?? 0) + 1, id: here } });
        if (!g.save.found[here]) g.patch((v) => ({ found: { ...v.found, [here]: true } }));
      }
    }
    // 残響にふれたら挑戦
    const near = Math.min(...ECHO_AT.slice(0, echo.current).map(([x, z]) => Math.hypot(control.pos.x - x, control.pos.z - z)), 99);
    // 離れたあと、その場でまた始まらないように、いちど遠ざかるまで待つ
    if (near > 1.8) armed.current = true;
    if (!g.panel && armed.current && near < 1) {
      armed.current = false;
      g.startEcho();
    }
    let best: Spot | null = null, bd = NEAR;
    for (const [id, [x, z]] of Object.entries(STAND) as [Spot, [number, number]][]) {
      const d = Math.hypot(control.pos.x - x, control.pos.z - z);
      if (d < bd) [best, bd] = [id, d];
    }
    if (best !== g.near) useGame.setState({ near: best });
  });
  return (
    <>
      <group ref={group}><group ref={inner}><Person look={look} walking={walking} /></group></group>
      <Trail walking={walking} />
      {where === 'island' && <Echoes n={due} />}
    </>
  );
}

const TRAILS: Record<string, { colors: string[]; rise: number; size: number }> = {
  petal: { colors: ['#ff9fc0', '#ffd0df'], rise: 0.5, size: 0.11 }, bubble: { colors: ['#bfefff', '#ffffff'], rise: 1.3, size: 0.13 },
  spark: { colors: ['#ffd84d', '#ff7a4d'], rise: 0.9, size: 0.1 }, aurora: { colors: ['#7df0d0', '#8bb8ff', '#c79bff'], rise: 0.7, size: 0.17 },
};
/** 歩いたあとに残る光 */
function Trail({ walking }: { walking: React.RefObject<boolean> }) {
  const kind = useGame((s) => s.save.trail);
  const t = TRAILS[kind];
  const ref = useRef<THREE.Group>(null);
  const st = useRef({ i: 0, wait: 0 });
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g || !t) return;
    st.current.wait -= dt;
    if (walking.current && st.current.wait < 0) {
      st.current.wait = 0.06;
      const m = g.children[(st.current.i = (st.current.i + 1) % g.children.length)]!;
      m.position.set(control.pos.x + (Math.random() - 0.5) * 0.4, 0.2, control.pos.z + (Math.random() - 0.5) * 0.4);
      m.userData.life = 1;
    }
    for (const m of g.children) {
      m.userData.life = Math.max(0, (m.userData.life ?? 0) - dt * 1.1);
      m.position.y += dt * t.rise;
      m.scale.setScalar(Math.max(0.001, m.userData.life as number) * t.size);
    }
  });
  if (!t) return null;
  return <group ref={ref}>{Array.from({ length: 22 }, (_, i) => <mesh key={i} scale={0.001} material={toon(t.colors[i % t.colors.length]!, 0.9)}><icosahedronGeometry args={[1, 0]} /></mesh>)}</group>;
}

/** マップで、いまいる所を指す */
function Here() {
  const ref = useRef<THREE.Group>(null), on = useGame((s) => s.panel?.kind === 'map'), wide = useGame((s) => s.where === 'island' || (s.panel?.kind === 'map' && s.panel.of === 'all'));
  useFrame(({ clock }) => ref.current?.position.set(control.pos.x, (wide ? 4.6 : 3.4) + Math.sin(clock.elapsedTime * 4) * 0.35, control.pos.z));
  return on ? <group ref={ref} scale={wide ? 1.7 : 1}><mesh rotation-x={Math.PI} renderOrder={11}><coneGeometry args={[0.75, 1.5, 20]} /><meshBasicMaterial color="#ff3d6e" depthTest={false} transparent toneMapped={false} /></mesh><mesh position-y={1} renderOrder={11}><sphereGeometry args={[0.75, 20, 14]} /><meshBasicMaterial color="#ff3d6e" depthTest={false} transparent toneMapped={false} /></mesh></group> : null;
}
function Rig({ quality }: { quality: 'high' | 'low' }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const { camera, size } = useThree();
  const at = useRef(new THREE.Vector3(0, 1, 12));
  const to = useRef({ p: new THREE.Vector3(), t: new THREE.Vector3() });
  useFrame(({ clock, scene }, dt) => {
    const { panel, where } = useGame.getState();
    // 橋を渡って原点が移ったら、陸もカメラも同じだけ動かす。見た目は変わらない
    if (control.hop) {
      camera.position.z += control.hop;
      at.current.z += control.hop;
      control.hop = 0;
    }
    if (control.isle) control.isle.position.z = where === 'town' ? -TOWN_Z : 0;
    if (control.town) control.town.position.z = where === 'island' ? TOWN_Z : 0;
    // 全体マップは、かすませない
    const fog = scene.fog as THREE.Fog | null;
    if (fog) [fog.near, fog.far] = panel?.kind === 'map' ? [900, 1000] : [100, 340];
    const tall = size.width / size.height < 0.95;
    const { p, t } = to.current;
    const focus = FOCUS(panel);
    const o = where === 'town' ? TOWN_Z : 0, whole = panel?.kind === 'map' && (where === 'island' || panel.of === 'all');
    if (where !== 'island' && panel?.kind !== 'avatar' && !whole) townCamera(p, t, size.width / size.height, size.height);
    else if (panel?.kind === 'bridge') {
      // 板がかかっていく先を、横から追う
      const z = 24 + control.built * 7, d = tall ? 21 : 16;
      t.set(0, 0.4, z);
      p.set(d * 0.72, d * 0.42, z + d * 0.62);
    } else if (panel?.kind === 'map') {
      const A = size.width / size.height, V = 2 * Math.tan((18 * Math.PI) / 180);
      // 島と、南どなりのマイタウンが、両方おさまる
      const dist = Math.max(66 / (V * A), (tall ? 108 : 116) / V);
      t.set(0, 0, 13 + (tall ? 5 : 10) - o);
      p.set(0, dist * 0.86, t.z + dist * 0.5);
    } else if (focus && panel?.kind !== 'lab') {
      // ロックに挑む間と PHASE UP は、建物の全体が見える引いた位置で、ゆっくり回る
      const [x, z] = AREA[focus], up = panel?.kind === 'phaseup', top = panel?.kind === 'phaseup' && panel.to > 3, a = Math.sin(clock.elapsedTime * (up ? 0.35 : 0.12)) * (up ? 0.5 : 0.22);
      const A = size.width / size.height, d = Math.max(17, 17 / (0.65 * A)) * (up ? 1.12 : 1) * (top ? 1.4 : 1);
      t.set(x - 0.8, tall ? (up ? (top ? 5 : 2.6) : -d * 0.16) : up ? (top ? 5.4 : 3.2) : 0.2, z - 1.4);
      p.set(t.x + Math.sin(a) * d, t.y + d * 0.24, t.z + Math.cos(a) * d);
    } else if (panel?.kind === 'lab') {
      const [x, z] = AREA[panel.place];
      // 操作パネルは、横長なら右、縦長なら下に出る。残った場所に、装置（幅10ほど）がちょうど入る距離と向きにする
      const A = size.width / size.height, V = 2 * Math.tan((18 * Math.PI) / 180);
      const side = tall ? 0 : (Math.min(430, size.width * 0.4) + 30) / size.width;
      const dist = Math.max(tall ? 10 / (V * A) : 10.6 / (V * A * (1 - side)), 11.5);
      const cy = 2.9 - (tall ? 0.25 * V * dist : 0);
      t.set(x + (side / 2) * V * A * dist, cy, z - 1.4);
      p.set(t.x, cy + dist * 0.12, z - 1.4 + dist);
    } else if (panel?.kind === 'title') {
      const a = clock.elapsedTime * 0.05;
      t.set(0, 0, -7);
      p.set(Math.sin(a) * 40, 21, -7 + Math.cos(a) * 40 + (tall ? 14 : 0));
    } else if (panel?.kind === 'avatar') {
      const c = control.pos;
      t.set(c.x + (tall ? 0 : 0.85), tall ? 0.35 : 0.95, c.z);
      p.set(t.x, 1.5, c.z + (tall ? 5.4 : 4.4));
      control.ry = 0;
    } else {
      const k = tall ? 1.2 : 1;
      t.set(control.pos.x, 1, control.pos.z - 2.6);
      p.set(control.pos.x, 1 + 5.6 * k, control.pos.z + 9 * k);
    }
    if (!panel && where !== 'home' && linked(useGame.getState())) {
      // 橋の上では高く引いて、渡る先（手前）まで見せる
      const wz = control.pos.z + o, k = Math.min(THREE.MathUtils.smoothstep(wz, 15, 21), 1 - THREE.MathUtils.smoothstep(wz, 35, 41)) * (1 - THREE.MathUtils.smoothstep(Math.abs(control.pos.x), 2, 6));
      t.z += k * 3.4;
      p.y += k * 5;
      p.z += k * 5;
    }
    const f = control.snap ? 1 : 1 - Math.exp(-dt * 4.2);
    control.snap = false;
    camera.position.lerp(p, f);
    at.current.lerp(t, f);
    camera.lookAt(at.current);
    sun.current!.position.set(at.current.x + 9, 18, at.current.z + 9);
    sun.current!.target.position.copy(at.current);
    sun.current!.target.updateMatrixWorld();
  });
  const home = useGame((s) => s.where === 'home');
  // 家の中は、いつでも明るい
  const sky = SKY[home ? 'day' : control.time], back = home ? '#22314f' : sky.sky;
  return (
    <>
      <color attach="background" args={[back]} />
      <fog attach="fog" args={[back, 100, 340]} />
      <hemisphereLight args={[sky.hemi, '#c9b892', sky.hemiI]} />
      <directionalLight ref={sun} color={sky.sun} intensity={sky.sunI} castShadow={quality === 'high'} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.04}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 17, -17, 1, 60]} />
      </directionalLight>
      {!home && <Sea color={sky.sea} />}
    </>
  );
}
/** 開発中の確認用（非表示のタブでは画面の更新が止まるため、手で進める） */
function Dev() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    (window as unknown as { __fhi: unknown }).__fhi = { game: useGame, control, key: (id: string) => problem(id), step: (n: number) => { for (let i = 0; i < n; i++) advance(performance.now() / 1000 + i / 60); } };
  }, [advance]);
  return null;
}

export function World() {
  const quality = useGame((s) => s.save.settings.quality), where = useGame((s) => s.where), of = useGame((s) => s.guest?.code ?? 'mine');
  // 橋がかかったあとと、全体マップを見ている間は、となりの陸も描く
  const both = useGame((s) => s.where !== 'home' && !s.guest && (hasBridge(s.save) || (s.panel?.kind === 'map' && (s.where === 'island' || s.panel.of === 'all'))));
  return (
    <Canvas key={quality} shadows={quality === 'high'} dpr={quality === 'high' ? [1, 2] : 1} camera={{ fov: 36, near: 0.3, far: 420, position: [0, 21, 34] }} gl={{ antialias: true, powerPreference: 'high-performance' }} flat>
      {(where === 'island' || both) && (
        <group ref={(g) => { control.isle = g; }} position-z={where === 'town' ? -TOWN_Z : 0}>
          <Ground onWalk={(x, z) => !useGame.getState().panel && stroll(x, z)} />
          <Foam />
          <Bridge />
          <Areas />
          <Plaza />
          <Boat at={[2.6, -0.5, 20.6]} />
        </group>
      )}
      {(where === 'town' || both) && <group ref={(g) => { control.town = g; }} position-z={where === 'island' ? TOWN_Z : 0}><Town key={of} /></group>}
      {where === 'home' && <Home key={of} />}
      <Fireworks />
      <Player />
      <Here />
      {/* カメラは、主人公が動いたあとに合わせる */}
      <Rig quality={quality} />
      <Pan />
      <Shot />
      {import.meta.env.DEV && <Dev />}
    </Canvas>
  );
}

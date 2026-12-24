import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GUIDE, SUBJECTS } from '../content/subjects';
import { useGame } from '../store';
import { DEVICES } from './devices';
import { control } from './control';
import { AREA, CENTER, RADIUS, resolve, scatter, STAND, type Spot } from './layout';
import { Ball, Box, Label, leafy, Pole, toon } from './parts';
import { Person } from './person';

export type Time = 'day' | 'evening' | 'night';
const SKY: Record<Time, { sky: string; sea: string; sun: string; sunI: number; hemi: string; hemiI: number }> = {
  day: { sky: '#a9dcf2', sea: '#3fa7cf', sun: '#fff3dc', sunI: 1.9, hemi: '#e8f6ff', hemiI: 1.25 },
  evening: { sky: '#f6b48c', sea: '#4c86ad', sun: '#ffb877', sunI: 2, hemi: '#ffdcc4', hemiI: 1.15 },
  night: { sky: '#1b2b52', sea: '#1d4270', sun: '#a9c0ff', sunI: 1.25, hemi: '#7f97d6', hemiI: 1.35 },
};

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
  const labOn = useGame((s) => s.panel?.kind === 'lab' || s.panel?.kind === 'summary');
  // 装置を見るとき、手前で視界をふさぐ木はかくす
  const [far, front] = useMemo(() => {
    const blocks = ([x, z]: [number, number, number]) => Object.values(AREA).some(([ax, az]) => Math.abs(x - ax) < 9 && z > az && z < az + 24);
    return [trees.filter((t) => !blocks(t)), trees.filter(blocks)];
  }, [trees]);
  const allDone = SUBJECTS.every((s) => save.labs[s.unitId]);
  return (
    <group>
      <group position={[CENTER[0], 0, CENTER[1]]} rotation-x={-Math.PI / 2}>
        <mesh geometry={land.grass} material={toon('#86c56a')} position-z={-0.7} receiveShadow
          onClick={(e) => { if (e.delta < 8) { e.stopPropagation(); onWalk(e.point.x, e.point.z); } }} />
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
        {SUBJECTS.map((s, i) => {
          const a = (i / 5) * Math.PI * 2 + Math.PI / 2, on = !!save.labs[s.unitId];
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

function Sea({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => ref.current?.children.forEach((c, i) => c.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.7 + i * 2) * 0.012)));
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.72}><planeGeometry args={[400, 400]} /><meshBasicMaterial color={color} /></mesh>
      <group ref={ref} position={[CENTER[0], -0.7, CENTER[1]]}>
        {[1.2, 3].map((d, i) => <mesh key={d} rotation-x={-Math.PI / 2}><ringGeometry args={[RADIUS + 2 + d, RADIUS + 2.35 + d, 96]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.4 - i * 0.18} depthWrite={false} /></mesh>)}
      </group>
    </>
  );
}

function Areas() {
  const { save, panel, lab, near } = useGame();
  const labOf = panel?.kind === 'lab' ? panel.subject : null;
  const focus = panel?.kind === 'lab' || panel?.kind === 'summary' ? panel.subject : null;
  return (
    <>
      {SUBJECTS.map((s) => {
        const Device = DEVICES[s.id], [x, z] = AREA[s.id], done = !!save.labs[s.unitId];
        return (
          <group key={s.id} position={[x, 0, z - 1.4]} visible={!focus || focus === s.id || AREA[focus][1] > z}>
            <Device lab={labOf === s.id ? lab : null} done={done} color={s.color} />
            {/* 直ると灯る街灯 */}
            {[-6.3, 6.3].map((lx) => <group key={lx} position={[lx, 0, 3.4]}><Pole c="#3a4658" r={0.07} h={2.2} at={[0, 1.1, 0]} /><Ball c={done ? '#ffe9a6' : '#8d97a3'} glow={done ? 0.8 : 0} r={0.21} at={[0, 2.3, 0]} /></group>)}
          </group>
        );
      })}
      {([...SUBJECTS.map((s) => [s.id, s.resident, s.color]), ['guide', GUIDE, '#26364f']] as [Spot, typeof GUIDE, string][]).map(([id, r, c]) => (
        <Resident key={id} id={id} look={r.look} name={r.name} color={c} near={near === id} hide={focus !== null} away={focus !== null && focus !== id} />
      ))}
    </>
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
        if (e.delta > 8) return;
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

const SPEED = 5.2;
const NEAR = 2.3;
function Player() {
  const look = useGame((s) => s.save.look);
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const walking = useRef(false);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const g = useGame.getState();
    if (g.warp) {
      const [x, z] = STAND[g.warp];
      control.pos.set(x, 0, z + 1.8);
      control.ry = Math.PI;
      control.target = null;
      control.snap = true;
      useGame.setState({ warp: null });
    }
    const [ix, iz] = g.panel ? [0, 0] : control.input();
    let vx = ix, vz = iz;
    if (vx || vz) control.target = null;
    else if (control.target && !g.panel) {
      const dx = control.target.x - control.pos.x, dz = control.target.z - control.pos.z, d = Math.hypot(dx, dz);
      control.stuck += dt;
      if (d < 0.16 || control.stuck > 9) {
        const f = control.onArrive;
        control.target = control.onArrive = null;
        if (d < 1.2) f?.();
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }
    const l = Math.hypot(vx, vz);
    walking.current = l > 0.05;
    if (walking.current) {
      const s = (SPEED * Math.min(1, l)) / l;
      const [x, z] = resolve(control.pos.x + vx * s * dt, control.pos.z + vz * s * dt);
      control.pos.set(x, 0, z);
      control.ry = Math.atan2(vx, vz);
    }
    group.current!.position.copy(control.pos);
    const diff = ((control.ry - inner.current!.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    inner.current!.rotation.y += diff * Math.min(1, dt * 14);
    group.current!.visible = g.panel?.kind !== 'lab' && g.panel?.kind !== 'summary';
    let best: Spot | null = null, bd = NEAR;
    for (const [id, [x, z]] of Object.entries(STAND) as [Spot, [number, number]][]) {
      const d = Math.hypot(control.pos.x - x, control.pos.z - z);
      if (d < bd) [best, bd] = [id, d];
    }
    if (best !== g.near) useGame.setState({ near: best });
  });
  return <group ref={group}><group ref={inner}><Person look={look} walking={walking} /></group></group>;
}

function Rig({ quality }: { quality: 'high' | 'low' }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const { camera, size } = useThree();
  const at = useRef(new THREE.Vector3(0, 1, 12));
  const to = useRef({ p: new THREE.Vector3(), t: new THREE.Vector3() });
  useFrame(({ clock }, dt) => {
    const { panel } = useGame.getState();
    const tall = size.width / size.height < 0.95;
    const { p, t } = to.current;
    if (panel?.kind === 'lab' || panel?.kind === 'summary') {
      const [x, z] = AREA[panel.subject];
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
    const f = control.snap ? 1 : 1 - Math.exp(-dt * 4.2);
    control.snap = false;
    camera.position.lerp(p, f);
    at.current.lerp(t, f);
    camera.lookAt(at.current);
    sun.current!.position.set(at.current.x + 9, 18, at.current.z + 9);
    sun.current!.target.position.copy(at.current);
    sun.current!.target.updateMatrixWorld();
  });
  const sky = SKY[control.time];
  return (
    <>
      <color attach="background" args={[sky.sky]} />
      <fog attach="fog" args={[sky.sky, 45, 130]} />
      <hemisphereLight args={[sky.hemi, '#c9b892', sky.hemiI]} />
      <directionalLight ref={sun} color={sky.sun} intensity={sky.sunI} castShadow={quality === 'high'} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.04}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 17, -17, 1, 60]} />
      </directionalLight>
      <Sea color={sky.sea} />
    </>
  );
}
/** 開発中の確認用（非表示のタブでは画面の更新が止まるため、手で進める） */
function Dev() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    (window as unknown as { __fhi: unknown }).__fhi = { game: useGame, control, step: (n: number) => { for (let i = 0; i < n; i++) advance(performance.now() / 1000 + i / 60); } };
  }, [advance]);
  return null;
}

export function World() {
  const quality = useGame((s) => s.save.settings.quality);
  return (
    <Canvas key={quality} shadows={quality === 'high'} dpr={quality === 'high' ? [1, 2] : 1} camera={{ fov: 36, near: 0.3, far: 260, position: [0, 21, 34] }} gl={{ antialias: true, powerPreference: 'high-performance' }} flat>
      <Rig quality={quality} />
      <Ground onWalk={(x, z) => !useGame.getState().panel && control.walkTo(x, z)} />
      <Areas />
      <Player />
      {import.meta.env.DEV && <Dev />}
    </Canvas>
  );
}

// Phase が上がるたびに育つ建物と、CLEAR のたびに灯る明かり、広場の飾り、火花
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGame, type PlaceId } from '../store';
import { Ball, Box, Pole, toon } from './parts';

const GOLD = '#ffc93c', SILVER = '#dfe6f0', STONE = '#d8d3c8';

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
const Ring = ({ r, t = 0.05, c, at, rot, glow = 0 }: { r: number; t?: number; c: string; at?: [number, number, number]; rot?: [number, number, number]; glow?: number }) => (
  <mesh material={toon(c, glow)} position={at} rotation={rot}><torusGeometry args={[r, t, 10, 48]} /></mesh>
);
const Cone = ({ r, h, c, at, seg = 16 }: { r: number; h: number; c: string; at: [number, number, number]; seg?: number }) => (
  <mesh material={toon(c)} position={at} castShadow><coneGeometry args={[r, h, seg]} /></mesh>
);
function Beam({ len }: { len: number }) {
  return (
    <mesh position={[len / 2, 0, 0]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[1.1, 0.16, len, 20, 1, true]} />
      <meshBasicMaterial color="#fff2b0" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Observatory({ lv, on, color }: { lv: number; on: boolean; color: string }) {
  const h = 1.9 + lv * 0.9, dome = lv >= 3 ? GOLD : lv === 2 ? SILVER : '#8fa3bd';
  return (
    <group position={[-6.4, 0, -1.6]}>
      <Pole c={lv > 1 ? '#f7f4ec' : STONE} r={1.35} r2={1.6} h={h} at={[0, h / 2, 0]} seg={24} />
      <Pole c={color} r={1.44} r2={1.44} h={0.24} at={[0, h * 0.62, 0]} seg={24} />
      <mesh material={toon(dome, lv >= 3 ? 0.25 : 0)} position-y={h} castShadow><sphereGeometry args={[1.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <group position={[0, h + 0.7, 0]} rotation={[0.8, 0.5, 0]}><Pole c="#2b3a55" r={0.26} r2={0.34} h={2.4} at={[0, 0.8, 0]} /><Pole c={on ? '#bfe4ff' : '#7b8797'} glow={on ? 0.7 : 0} r={0.3} h={0.1} at={[0, 2.03, 0]} /></group>
      {lv > 1 && <Spin speed={0.6}><Ring r={2.2} c={lv >= 3 ? GOLD : '#9fd0ff'} glow={0.7} at={[0, h + 0.9, 0]} rot={[1.2, 0, 0]} /></Spin>}
      {lv > 2 && (
        <Spin speed={0.25} bob={0.2}>
          {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return <mesh key={i} material={toon('#fff2a8', 0.9)} position={[Math.cos(a) * (2.6 + (i % 3) * 0.5), h + 2.2 + (i % 4) * 0.7, Math.sin(a) * (2.6 + (i % 3) * 0.5)]}><octahedronGeometry args={[0.13 + (i % 3) * 0.05]} /></mesh>; })}
        </Spin>
      )}
    </group>
  );
}
function Lighthouse({ lv, on, color }: { lv: number; on: boolean; color: string }) {
  const h = 3.4 + lv * 1.5;
  return (
    <group position={[-6.4, 0, -1.8]}>
      <Pole c="#f7f4ec" r={0.6} r2={1.05} h={h} at={[0, h / 2, 0]} seg={24} />
      {[0.3, 0.62].map((k) => <Pole key={k} c={lv >= 3 ? GOLD : color} r={1.05 - 0.45 * k - 0.02} r2={1.05 - 0.45 * k + 0.09} h={0.62} at={[0, h * k, 0]} seg={24} />)}
      <Pole c="#26364f" r={0.9} h={0.16} at={[0, h, 0]} seg={24} />
      <Pole c={on ? '#ffe79a' : '#7b8797'} glow={on ? 0.9 : 0} r={0.44} h={0.86} at={[0, h + 0.5, 0]} />
      <Cone r={0.78} h={0.8} c={lv >= 3 ? GOLD : color} at={[0, h + 1.3, 0]} />
      {lv >= 3 && Array.from({ length: 6 }, (_, i) => <Cone key={i} r={0.12} h={0.5} c={GOLD} at={[Math.cos(i * 1.047) * 0.84, h + 0.3, Math.sin(i * 1.047) * 0.84]} seg={6} />)}
      {on && <group position-y={h + 0.5}><Spin speed={0.7}>{Array.from({ length: lv === 1 ? 1 : lv === 2 ? 2 : 4 }, (_, i) => <group key={i} rotation-y={(i * Math.PI * 2) / (lv === 1 ? 1 : lv === 2 ? 2 : 4)}><Beam len={5 + lv * 2.5} /></group>)}</Spin></group>}
    </group>
  );
}
function MarketTower({ lv, color }: { lv: number; color: string }) {
  const g = lv >= 3 ? GOLD : '#c98d50', h = lv >= 3 ? 6.4 : 4.6;
  return (
    <group>
      {[[-5.4, -2.4], [-6, -1.6]].map(([x, z]) => <Pole key={x} c="#8a5a34" r={0.38} h={0.8} at={[x!, 0.4, z!]} />)}
      {lv > 1 && (
        <group position={[0, 0, -4.6]}>
          <Box c="#fff3df" size={[1.9, h, 1.9]} at={[0, h / 2, 0]} />
          <Box c={g} size={[2.2, 0.3, 2.2]} at={[0, h, 0]} />
          <mesh material={toon(lv >= 3 ? GOLD : color)} position-y={h + 0.95} rotation-y={Math.PI / 4} castShadow><coneGeometry args={[1.6, 1.7, 4]} /></mesh>
          <Pole c="#ffffff" glow={0.25} r={0.66} h={0.1} at={[0, h - 0.9, 0.97]} rot={[Math.PI / 2, 0, 0]} />
          <Box c="#26334d" size={[0.08, 0.46, 0.06]} at={[0, h - 0.72, 1.05]} /><Box c="#26334d" size={[0.34, 0.08, 0.06]} at={[0.15, h - 0.9, 1.05]} />
          {[-1, 1].map((s) => Array.from({ length: 6 }, (_, i) => <mesh key={`${s}${i}`} material={toon(['#ff7a6b', '#ffd84d', '#4c8dff'][i % 3]!)} position={[s * (1.2 + i * 0.85), h - 0.7 - i * 0.36, 0.3 + i * 0.3]} rotation-z={Math.PI}><coneGeometry args={[0.24, 0.44, 3]} /></mesh>))}
        </group>
      )}
      {lv > 2 && (
        <group position={[8.5, -0.6, -13]}>
          <Spin speed={0} bob={0.16}>
            <Box c="#8a5a34" size={[5.4, 1.1, 1.9]} at={[0, 0.5, 0]} /><Box c={GOLD} size={[5.6, 0.18, 2]} at={[0, 1.08, 0]} />
            {[-1.3, 1.1].map((x) => <group key={x} position-x={x}><Pole c="#5b3a22" r={0.1} h={4.8} at={[0, 3.2, 0]} /><Box c="#ffffff" size={[1.9, 2.4, 0.08]} at={[0.1, 3.6, 0.1]} rot={[0, 0.3, 0]} /></group>)}
          </Spin>
        </group>
      )}
    </group>
  );
}
function BridgeDeco({ lv, on }: { lv: number; on: boolean }) {
  if (lv < 2 || !on) return null;
  const c = lv >= 3 ? GOLD : '#d8432f';
  return (
    <group position-y={1.6}>
      {[-0.95, 0.95].map((z) => (
        <group key={z} position-z={z}>
          <Box c={c} size={[5.6, 0.12, 0.12]} at={[0, 0.72, 0]} /><Box c={c} size={[5.6, 0.08, 0.08]} at={[0, 0.4, 0]} />
          {[-2.6, -1.3, 0, 1.3, 2.6].map((x) => <group key={x} position-x={x}><Pole c={c} r={0.08} h={0.95} at={[0, 0.45, 0]} /><Ball c="#ffe9a6" glow={0.9} r={0.14} at={[0, 1.04, 0]} /></group>)}
        </group>
      ))}
      {lv >= 3 && [-0.95, 0.95].map((z) => <mesh key={z} material={toon(GOLD, 0.2)} position={[0, -0.1, z]} castShadow><torusGeometry args={[2.95, 0.13, 10, 48, Math.PI]} /></mesh>)}
      {lv >= 3 && Array.from({ length: 9 }, (_, i) => { const a = (Math.PI * (i + 1)) / 10; return <Ball key={i} c="#fff2a8" glow={0.9} r={0.12} at={[Math.cos(a) * 2.95, Math.sin(a) * 2.95 - 0.3, 0]} />; })}
    </group>
  );
}
function TowersDeco({ lv, color }: { lv: number; color: string }) {
  if (lv < 2) return null;
  const T: [number, number][] = [[-2.9, 1.86], [0, 3.1], [2.9, 4.34]];
  return (
    <group>
      {T.map(([x, h], i) => (
        <group key={x} position={[x, h, 0]}>
          {Array.from({ length: 8 }, (_, k) => <Ball key={k} c="#ffe9a6" glow={0.9} r={0.09} at={[Math.cos(k * 0.785) * 0.88, -0.2, Math.sin(k * 0.785) * 0.88]} />)}
          <Pole c="#e8e2f6" r={0.04} h={1.5} at={[-0.7, 0.75, -0.3]} /><Box c={lv >= 3 ? GOLD : ['#ff7a6b', '#ffd84d', '#22b08a'][i]!} size={[0.7, 0.42, 0.04]} at={[-0.33, 1.26, -0.3]} />
          {lv >= 3 && <><Cone r={1.02} h={0.5} c={GOLD} at={[0, -0.02, -0.02]} /><Ring r={0.92} t={0.07} c={GOLD} at={[0, 0.1, 0]} rot={[Math.PI / 2, 0, 0]} /></>}
        </group>
      ))}
      <Spin speed={0.5}><Ring r={3.9} c={lv >= 3 ? GOLD : color} glow={0.7} at={[0, 5.6, 0]} rot={[1.35, 0, 0]} /></Spin>
      {lv >= 3 && [[-1.45, 2.5, 0.4], [1.45, 3.7, 0.4]].map(([x, y]) => <mesh key={x} material={toon('#bfa8ff', 0.8)} position={[x!, y!, 0]} rotation-z={0.4}><torusGeometry args={[1.55, 0.06, 8, 32, Math.PI]} /></mesh>)}
    </group>
  );
}

const RAINBOW = ['#ff7a6b', '#ffb04d', '#ffe066', '#5fd38a', '#5aa8ff', '#a58bff'];
/** PHASE 4 で加わる、空まで届く仕上げ。ドームや塔の上に重ねる */
function Crown({ id, on }: { id: PlaceId; on: boolean }) {
  if (id === 'math') return (
    <group position={[-6.4, 6, -1.6]}>
      <Spin speed={0.3}>{[0, 1.05, 2.1].map((a) => <Ring key={a} r={3.5} t={0.08} c={GOLD} glow={0.5} rot={[0, a, 0]} />)}<Ring r={3.5} t={0.12} c="#9fd0ff" glow={0.8} rot={[1.35, 0, 0]} /></Spin>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} material={toon('#fff2a8', 0.9)} position={[Math.sin(i * 0.55) * 0.9, 4.2 + i * 0.75, 0]}><octahedronGeometry args={[0.26 - i * 0.018]} /></mesh>)}
    </group>
  );
  if (id === 'science') return (
    <group position={[-6.4, 12.2, -1.8]}>
      <Spin speed={0.8} bob={0.25}>
        <mesh material={toon('#7df0ff', 0.9)} scale={[0.75, 1.25, 0.75]}><octahedronGeometry args={[0.9]} /></mesh>
        {RAINBOW.map((c, i) => <Ball key={c} c={c} glow={0.8} r={0.2} at={[Math.cos(i * 1.047) * 1.7, 0, Math.sin(i * 1.047) * 1.7]} />)}
        <Ring r={1.7} t={0.04} c="#ffffff" glow={0.9} rot={[Math.PI / 2, 0, 0]} />
      </Spin>
    </group>
  );
  if (id === 'social') return (
    <>
      {[[-4.6, 8.2, -5, '#ff7a6b'], [4.8, 9.4, -6, '#5aa8ff']].map(([x, y, z, c]) => (
        <group key={c} position={[x as number, y as number, z as number]}>
          <Spin speed={0.15} bob={0.35}>
            <Ball c={c as string} r={1.3} scale={[1, 1.15, 1]} /><Ring r={1.31} t={0.09} c={GOLD} rot={[Math.PI / 2, 0, 0]} />
            {[0, 1.57, 3.14, 4.71].map((a) => <Pole key={a} c="#8a5a34" r={0.025} h={1.3} at={[Math.cos(a) * 0.36, -1.8, Math.sin(a) * 0.36]} seg={6} />)}
            <Box c="#c98d50" size={[0.8, 0.55, 0.8]} at={[0, -2.6, 0]} />
          </Spin>
        </group>
      ))}
      <group position={[-8, -0.6, -14]} scale={0.8}>
        <Spin speed={0} bob={0.2}><Box c="#6b4a2f" size={[5, 1.1, 1.8]} at={[0, 0.5, 0]} /><Pole c="#5b3a22" r={0.1} h={4.8} at={[0, 3.2, 0]} /><Box c="#ff9a5c" size={[2.6, 2.6, 0.08]} at={[0.1, 3.6, 0.1]} rot={[0, 0.3, 0]} /></Spin>
      </group>
    </>
  );
  if (id === 'japanese') return !on ? null : (
    <>
      {RAINBOW.map((c, i) => <mesh key={c} position={[0, 0.6, -2.2]}><torusGeometry args={[6.6 - i * 0.24, 0.12, 8, 56, Math.PI]} /><meshBasicMaterial color={c} transparent opacity={0.6} depthWrite={false} /></mesh>)}
      {[-5.2, 5.2].map((x) => (
        <group key={x} position={[x, 0, -2.6]}>
          <Pole c="#6b4a3a" r={0.16} r2={0.28} h={2.4} at={[0, 1.2, 0]} />
          {[[0, 3, 0, 1.15], [0.85, 2.6, 0.2, 0.8], [-0.85, 2.7, -0.1, 0.85], [0.1, 2.6, 0.8, 0.7]].map(([a, b, d, r]) => <Ball key={`${a}${d}`} c="#ffb7cf" r={r!} at={[a!, b!, d!]} />)}
        </group>
      ))}
    </>
  );
  return (
    <group position={[0, 8.4, 0]}>
      <Spin speed={0.6} bob={0.25}>
        {[0, 1, 2, 3, 4].map((i) => <group key={i} rotation-z={i * 1.2566}><mesh material={toon(GOLD, 0.6)} position-y={0.85} scale={[1, 1, 0.5]}><coneGeometry args={[0.5, 1.2, 4]} /></mesh></group>)}
        <Ball c="#fff2a8" glow={0.9} r={0.58} scale={[1, 1, 0.6]} />
      </Spin>
      <Spin speed={-0.4}>{Array.from({ length: 10 }, (_, i) => <Ball key={i} c={RAINBOW[i % 6]!} glow={0.9} r={0.13} at={[Math.cos(i * 0.628) * 2.7, Math.sin(i * 1.3) * 0.4, Math.sin(i * 0.628) * 2.7]} />)}</Spin>
    </group>
  );
}

/** ALL CLEAR で立つ、空まで届く光の柱。建物を隠さないよう、てっぺんから上に立てる */
const PILLAR: Record<PlaceId, [number, number, number]> = { math: [-6.4, 7.6, -1.6], science: [-6.4, 12.6, -1.8], social: [0, 8, -4.6], japanese: [0, 4.6, -0.4], english: [0, 9, 0] };
function Pillar({ id, color }: { id: PlaceId; color: string }) {
  return (
    <group position={PILLAR[id]}>
      {[[1, 0.55, color], [0.34, 0.75, '#ffffff']].map(([r, op, c], i) => (
        <mesh key={c} position-y={22} renderOrder={i}><cylinderGeometry args={[r as number, (r as number) * 0.55, 44, 28, 1, true]} /><meshBasicMaterial color={c as string} transparent opacity={op as number} depthWrite={false} toneMapped={false} fog={false} /></mesh>
      ))}
      <Spin speed={0.9}>{Array.from({ length: 24 }, (_, i) => <mesh key={i} material={toon(i % 2 ? color : GOLD, 0.9)} position={[Math.cos(i * 0.7) * 1.7, i * 0.6, Math.sin(i * 0.7) * 1.7]}><octahedronGeometry args={[0.2]} /></mesh>)}</Spin>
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
        return (
          <group key={i} position={[Math.cos(a) * 6.5, 0, 1.4 + Math.sin(a) * 5.4]}>
            <Pole c="#3a4658" r={0.05} h={0.9} at={[0, 0.45, 0]} seg={8} />
            <Ball c={on ? color : '#9aa5b3'} glow={on ? 0.9 : 0} r={on ? 0.24 : 0.15} at={[0, 1.02, 0]} />
          </group>
        );
      })}
    </>
  );
}

/** カプセルから出た、広場の飾り */
export function Plaza() {
  const items = useGame((s) => s.save.items);
  const fly = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * 0.16;
    fly.current?.position.set(Math.cos(a) * 13, 7.4 + Math.sin(a * 4) * 0.7, -6 + Math.sin(a) * 11);
    if (fly.current) fly.current.rotation.y = -a - Math.PI / 2;
  });
  const has = (id: string) => items.includes(id);
  return (
    <>
      {has('bench') && [[-3.4, 2.6, 0.7], [3.9, 2.9, -0.7]].map(([x, z, r]) => <group key={x} position={[x!, 0, z!]} rotation-y={r}><Box c="#c98d50" size={[1.7, 0.12, 0.5]} at={[0, 0.45, 0]} /><Box c="#c98d50" size={[1.7, 0.5, 0.08]} at={[0, 0.8, -0.24]} />{[-0.7, 0.7].map((l) => <Box key={l} c="#3a4658" size={[0.1, 0.45, 0.4]} at={[l, 0.22, 0]} />)}</group>)}
      {has('balloons') && <group position={[-4.7, 0, -1.6]}>{['#ff7a6b', '#ffd84d', '#4c8dff', '#22b08a', '#8b6cf0'].map((c, i) => <Spin key={c} speed={0} bob={0.08 + i * 0.02}><Ball c={c} r={0.4} scale={[1, 1.2, 1]} at={[Math.cos(i * 1.25) * 0.55, 2.7 + (i % 2) * 0.6, Math.sin(i * 1.25) * 0.55]} /></Spin>)}<Pole c="#e8e2d0" r={0.02} h={2.3} at={[0, 1.2, 0]} /><Box c="#7d5636" size={[0.4, 0.3, 0.4]} at={[0, 0.15, 0]} /></group>}
      {has('lanterns') && Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <group key={i} position={[Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2]}><Pole c="#6b4a2f" r={0.04} h={2.3} at={[0, 1.15, 0]} seg={8} /><Ball c="#ff9a5c" glow={0.8} r={0.21} scale={[1, 1.2, 1]} at={[0, 2.35, 0]} /></group>; })}
      {has('flags') && [-1, 1].map((s) => <group key={s} position={[s * 2.4, 0, 8]}><Pole c="#e8e2d0" r={0.05} h={3.8} at={[0, 1.9, 0]} />{[0, 1, 2].map((i) => <Box key={i} c={['#ff7a6b', '#ffd84d', '#4c8dff'][i]!} size={[0.95 - i * 0.12, 0.45, 0.04]} at={[-s * 0.5, 3.5 - i * 0.55, 0]} />)}</group>)}
      {has('fountain') && <group position={[-3.2, 0, -4.4]}><Pole c={STONE} r={1.1} r2={1.2} h={0.45} at={[0, 0.22, 0]} seg={28} /><Pole c="#7fdcff" glow={0.5} r={0.96} h={0.08} at={[0, 0.46, 0]} seg={28} /><Pole c="#c9f1ff" glow={0.7} r={0.07} r2={0.2} h={1.3} at={[0, 1, 0]} /><Spin speed={1.5}>{Array.from({ length: 9 }, (_, i) => <Ball key={i} c="#c9f1ff" glow={0.8} r={0.08} at={[Math.cos(i * 0.7) * 0.5, 1.55 - (i % 3) * 0.3, Math.sin(i * 0.7) * 0.5]} />)}</Spin></group>}
      {has('telescope') && <group position={[4.5, 0, -1.8]}>{[0, 2.1, 4.2].map((a) => <Pole key={a} c="#6b4a2f" r={0.05} h={1.6} at={[Math.cos(a) * 0.3, 0.75, Math.sin(a) * 0.3]} rot={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]} />)}<Pole c="#2b3a55" r={0.17} r2={0.24} h={1.9} at={[0, 1.7, 0]} rot={[0.9, 0, 0]} /><Pole c={GOLD} r={0.27} h={0.14} at={[0, 1.13, -0.72]} rot={[0.9, 0, 0]} /></group>}
      {has('planet') && <group position={[0, 5.6, -3]}><Spin speed={0.4} bob={0.2}><Ball c="#7ad0c8" r={0.95} /><Ball c="#ffd84d" glow={0.6} r={0.2} at={[1.9, 0.3, 0]} /><Ring r={1.55} t={0.09} c="#ffb0c4" glow={0.4} rot={[1.25, 0.2, 0]} /></Spin></group>}
      {has('whale') && <group ref={fly}><Ball c="#5b8fe0" r={1.2} scale={[0.8, 0.74, 1.5]} /><Ball c="#eaf3ff" r={1.02} scale={[0.76, 0.56, 1.42]} at={[0, -0.3, 0.05]} />{[-1, 1].map((s) => <group key={s}><Ball c="#16243a" r={0.1} at={[s * 0.82, 0.08, 1.05]} /><Box c="#4a7bc8" size={[1.1, 0.1, 0.5]} at={[s * 1.15, -0.25, 0.25]} rot={[0, s * 0.4, -s * 0.3]} /><Box c="#4a7bc8" size={[0.95, 0.12, 0.5]} at={[s * 0.42, 0.42, -2]} rot={[0.3, s * 0.5, 0]} /></group>)}</group>}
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
            <mesh material={toon('#7df0ff', 0.9)}><octahedronGeometry args={[0.34]} /></mesh>
            <Ring r={0.62} t={0.03} c="#ffffff" glow={0.9} rot={[1.2, 0, 0]} />
          </Spin>
        </group>
      ))}
    </>
  );
}

const N = 110;
const TINT = ['#ffffff', '#ffd84d', '#ff7a6b', '#7df0ff'];
/** 火花。store の fx が変わるたびに1つはじける（同時に5つまで） */
function Emitter({ slot }: { slot: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const st = useRef({ seen: 0, t: 9, v: new Float32Array(N * 3), at: [0, 0, 0] as [number, number, number], power: 1 });
  const geo = useMemo(() => new THREE.TetrahedronGeometry(0.13), []);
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

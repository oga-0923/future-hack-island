// 人物。3.5頭身ほどで、髪・服・小物を組み合わせて作る（住人も主人公も同じ部品）
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Look } from '../save';
import { Ball, Box, Pole, toon } from './parts';

const faces = new Map<string, THREE.CanvasTexture>();
function face(kind: 'open' | 'blink'): THREE.CanvasTexture {
  const hit = faces.get(kind);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.strokeStyle = g.fillStyle = '#2a2430';
  g.lineCap = 'round';
  for (const x of [42, 86]) {
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x - 10, 40);
    g.quadraticCurveTo(x, 35, x + 10, 40);
    g.stroke();
    if (kind === 'open') {
      g.beginPath();
      g.ellipse(x, 62, 6.5, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(x + 2.4, 57.5, 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2a2430';
    } else {
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x - 8, 63);
      g.lineTo(x + 8, 63);
      g.stroke();
    }
  }
  g.lineWidth = 4;
  g.beginPath();
  g.arc(64, 80, 10, Math.PI * 0.18, Math.PI * 0.82);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  faces.set(kind, t);
  return t;
}

export const HAIRS = ['short', 'bob', 'long', 'bun', 'curly', 'spiky'];
function Hair({ kind, c }: { kind: string; c: string }) {
  const cap = (
    <mesh material={toon(c)} position={[0, 0.03, -0.02]} rotation-x={-0.5} castShadow>
      <sphereGeometry args={[0.295, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.53]} />
    </mesh>
  );
  const fringe = <Ball c={c} r={0.1} at={[0.1, 0.19, 0.2]} scale={[1.7, 0.7, 0.7]} shadow={false} />;
  const back = (h: number) => <Ball c={c} r={0.26} at={[0, -h * 0.35, -0.1]} scale={[1.06, h * 1.7 + 0.5, 0.75]} />;
  return (
    <>
      {cap}
      {kind !== 'curly' && fringe}
      {kind === 'bob' && back(0.32)}
      {kind === 'long' && back(0.72)}
      {kind === 'bun' && <Ball c={c} r={0.13} at={[0, 0.3, -0.14]} />}
      {kind === 'curly' && [[-0.18, 0.18, 0.12], [0.02, 0.26, 0.13], [0.2, 0.17, 0.1], [-0.25, 0.04, -0.05], [0.25, 0.04, -0.05], [0, 0.18, -0.2], [-0.12, 0.28, -0.04], [0.14, 0.29, -0.05]].map((p, i) => <Ball key={i} c={c} r={0.115} at={p as [number, number, number]} />)}
      {kind === 'spiky' && [-0.16, 0, 0.16].map((x) => (
        <mesh key={x} material={toon(c)} position={[x, 0.29, 0.02]} rotation={[0.35, 0, -x * 2]}>
          <coneGeometry args={[0.09, 0.2, 6]} />
        </mesh>
      ))}
    </>
  );
}

export const EXTRAS = ['none', 'glasses', 'cap', 'beret', 'scarf', 'headphones'];
function HeadExtra({ kind }: { kind: string }) {
  if (kind === 'glasses' || kind === 'goggles') {
    const up = kind === 'goggles' ? 0.2 : 0;
    return (
      <group position={[0, up, up ? 0.21 : 0.262]} rotation-x={up ? -0.5 : 0}>
        {[-0.09, 0.09].map((x) => (
          <mesh key={x} position-x={x} material={toon(up ? '#d9a441' : '#2a2f3a')}>
            <torusGeometry args={[up ? 0.075 : 0.062, up ? 0.022 : 0.009, 8, 20]} />
          </mesh>
        ))}
        {up > 0 && <Box c="#6b4a2f" size={[0.5, 0.05, 0.03]} at={[0, 0, -0.03]} />}
      </group>
    );
  }
  if (kind === 'cap')
    return (
      <group position-y={0.09}>
        <mesh material={toon('#e4573d')} castShadow>
          <sphereGeometry args={[0.31, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        </mesh>
        <Box c="#e4573d" size={[0.3, 0.025, 0.2]} at={[0, 0.05, 0.34]} rot={[0.12, 0, 0]} />
      </group>
    );
  if (kind === 'shades') return <group position={[0, 0.03, 0.262]}>{[-0.095, 0.095].map((x) => <mesh key={x} position-x={x} rotation-x={Math.PI / 2} material={toon('#ff5fa2', 0.3)}><cylinderGeometry args={[0.085, 0.085, 0.02, 5]} /></mesh>)}<Box c="#2a2f3a" size={[0.5, 0.02, 0.02]} at={[0, 0.04, -0.02]} /></group>;
  if (kind === 'catears') return <>{[-0.17, 0.17].map((x) => <group key={x} position={[x, 0.29, 0]} rotation-z={-x * 1.4}><mesh material={toon('#2a2f3a')} castShadow><coneGeometry args={[0.1, 0.2, 4]} /></mesh><mesh material={toon('#ff9fc0')} position={[0, -0.015, 0.035]}><coneGeometry args={[0.055, 0.13, 4]} /></mesh></group>)}</>;
  if (kind === 'flowercrown') return <>{Array.from({ length: 9 }, (_, i) => <Ball key={i} c={['#ff9fc0', '#ffffff', '#ffd84d'][i % 3]!} r={0.068} at={[Math.cos(i * 0.698) * 0.27, 0.17, Math.sin(i * 0.698) * 0.27]} />)}</>;
  if (kind === 'antenna') return <group position-y={0.27}><Pole c="#8a93a8" r={0.012} h={0.3} at={[0, 0.12, 0]} /><Ball c="#7df0ff" glow={0.9} r={0.055} at={[0, 0.3, 0]} /></group>;
  if (kind === 'halo') return <mesh material={toon('#ffe98a', 0.9)} position-y={0.45} rotation-x={Math.PI / 2}><torusGeometry args={[0.21, 0.025, 8, 28]} /></mesh>;
  if (kind === 'crown') return <group position-y={0.28}><mesh><cylinderGeometry args={[0.2, 0.18, 0.1, 16, 1, true]} /><meshToonMaterial color="#ffc93c" side={2} /></mesh>{Array.from({ length: 6 }, (_, i) => <mesh key={i} material={toon('#ffc93c', 0.2)} position={[Math.cos(i * 1.047) * 0.19, 0.1, Math.sin(i * 1.047) * 0.19]}><coneGeometry args={[0.04, 0.12, 4]} /></mesh>)}<Ball c="#ff4f6d" glow={0.4} r={0.04} at={[0, 0.01, 0.2]} /></group>;
  if (kind === 'beret') return <Ball c="#8a3b46" r={0.29} at={[0.05, 0.25, -0.02]} scale={[1.05, 0.36, 1.05]} />;
  if (kind === 'headphones')
    return (
      <group>
        <mesh material={toon('#2a2f3a')}>
          <torusGeometry args={[0.31, 0.022, 8, 24, Math.PI]} />
        </mesh>
        {[-0.3, 0.3].map((x) => <Pole key={x} c="#4c8dff" r={0.09} h={0.07} at={[x, 0, 0]} rot={[0, 0, Math.PI / 2]} />)}
      </group>
    );
  return null;
}
/** 首から下の小物 */
function BodyExtra({ kind }: { kind: string }) {
  if (kind === 'scarf') return <mesh material={toon('#7a5aa8')} position={[0, 1.12, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[0.15, 0.06, 8, 20]} /></mesh>;
  if (kind === 'cape') return <mesh material={toon('#d8432f')} position={[0, 0.78, -0.2]} rotation-x={0.16} castShadow><boxGeometry args={[0.5, 0.78, 0.03]} /></mesh>;
  if (kind === 'wings') return <>{[-1, 1].map((s) => [0, 1, 2].map((i) => <mesh key={`${s}${i}`} material={toon(['#bfe9ff', '#9fd0ff', '#d8c8ff'][i]!, 0.6)} position={[s * (0.3 + i * 0.11), 1.06 - i * 0.17, -0.22]} rotation={[0, s * 0.3, s * (-1 - i * 0.35)]} scale={[0.09, 0.42 - i * 0.07, 0.03]}><octahedronGeometry /></mesh>))}</>;
  if (kind === 'ruff') return <Pole c="#ffffff" r={0.27} r2={0.22} h={0.07} at={[0, 1.13, 0]} seg={12} />;
  if (kind === 'ruler') return <Box c="#f2c14e" size={[0.05, 0.9, 0.02]} at={[0.16, 0.85, -0.2]} rot={[0, 0, 0.5]} />;
  if (kind === 'brush') return <group position={[-0.2, 0.9, -0.18]} rotation-z={-0.4}><Pole c="#8a5a34" r={0.02} h={0.6} /><Ball c="#1f1b24" r={0.045} at={[0, 0.33, 0]} scale={[1, 1.7, 1]} /></group>;
  return null;
}

export function Person({ look, walking, scale = 1 }: { look: Look; walking?: React.RefObject<boolean>; scale?: number }) {
  const body = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const faceMat = useRef<THREE.MeshBasicMaterial>(null);
  const seed = useMemo(() => Math.random() * 10, []);
  const amp = useRef(0);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + seed;
    amp.current += ((walking?.current ? 1 : 0) - amp.current) * Math.min(1, dt * 10);
    const s = Math.sin(t * 9) * amp.current;
    if (legL.current) legL.current.rotation.x = s * 0.7;
    if (legR.current) legR.current.rotation.x = -s * 0.7;
    if (armL.current) armL.current.rotation.x = -s * 0.6;
    if (armR.current) armR.current.rotation.x = s * 0.6;
    if (body.current) body.current.position.y = Math.abs(Math.cos(t * 9)) * 0.045 * amp.current + Math.sin(t * 1.8) * 0.006;
    if (faceMat.current) {
      const m = face(t % 4.3 < 0.13 ? 'blink' : 'open');
      if (faceMat.current.map !== m) faceMat.current.map = m;
    }
  });
  const leg = (x: number, r: React.RefObject<THREE.Group | null>) => (
    <group ref={r} position={[x, 0.6, 0]}>
      <mesh material={toon(look.bottom)} position-y={-0.24} castShadow><capsuleGeometry args={[0.085, 0.34, 4, 10]} /></mesh>
      <Ball c="#f4f4f2" r={0.1} at={[0, -0.52, 0.04]} scale={[0.95, 0.62, 1.5]} />
    </group>
  );
  const arm = (x: number, r: React.RefObject<THREE.Group | null>) => (
    <group ref={r} position={[x, 1.04, 0]} rotation-z={x > 0 ? 0.16 : -0.16}>
      <mesh material={toon(look.top)} position-y={-0.15} castShadow><capsuleGeometry args={[0.066, 0.2, 4, 10]} /></mesh>
      <mesh material={toon(look.skin)} position-y={-0.38} castShadow><capsuleGeometry args={[0.05, 0.13, 4, 10]} /></mesh>
    </group>
  );
  return (
    <group scale={scale}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <circleGeometry args={[0.3, 20]} />
        <meshBasicMaterial color="#14202c" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {leg(-0.1, legL)}
        {leg(0.1, legR)}
        <mesh material={toon(look.top)} position-y={0.87} scale={[1, 1, 0.74]} castShadow><capsuleGeometry args={[0.2, 0.27, 6, 16]} /></mesh>
        <Ball c={look.bottom} r={0.208} at={[0, 0.65, 0]} scale={[1, 0.72, 0.78]} />
        {arm(-0.24, armL)}
        {arm(0.24, armR)}
        <Pole c={look.skin} r={0.065} h={0.14} at={[0, 1.18, 0]} />
        <BodyExtra kind={look.extra} />
        <group position-y={1.45}>
          <Ball c={look.skin} r={0.275} scale={[0.97, 1.04, 0.96]} />
          <mesh position={[0, -0.02, 0.268]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshBasicMaterial ref={faceMat} map={face('open')} transparent depthWrite={false} />
          </mesh>
          <Hair kind={look.hair} c={look.hairColor} />
          <HeadExtra kind={look.extra} />
        </group>
      </group>
    </group>
  );
}

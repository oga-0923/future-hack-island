// 5つの装置。操作パネル（ui/LabPanel）と同じ状態を見て動く
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ARGUMENT, current, demand, ENGLISH, LINEAR, OHM, onLine, supply, TOWERS, type Tower } from '../engine/labs';
import type { LabState } from '../store';
import { Ball, Box, Label, Pole, toon } from './parts';

interface D {
  lab: LabState | null;
  done: boolean;
  color: string;
}

/** 数学: 座標の板と光の直線 */
const UY = 0.72;
function MathDevice({ lab, done, color }: D) {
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
      <Box c="#1c2f52" size={[8.7, 5.1, 0.16]} at={[0, 2.86, -0.14]} />
      {[-3.6, 3.6].map((x) => <Box key={x} c="#6f7f95" size={[0.24, 1, 0.24]} at={[x, 0.3, -0.2]} />)}
      {Array.from({ length: 9 }, (_, i) => <Box key={`v${i}`} c={i === 0 ? '#ffffff' : '#46618f'} size={[i === 0 ? 0.05 : 0.02, 6 * UY, 0.03]} at={[px(i), py(3), -0.04]} shadow={false} />)}
      {Array.from({ length: 7 }, (_, i) => <Box key={`h${i}`} c={i === 0 ? '#ffffff' : '#46618f'} size={[8, i === 0 ? 0.05 : 0.02, 0.03]} at={[0, py(i), -0.04]} shadow={false} />)}
      {lab && [2, 4, 6, 8].map((i) => <Label key={i} text={String(i)} bg="none" h={0.36} at={[px(i), py(0) - 0.24, 0.1]} />)}
      {lab && [2, 4, 6].map((i) => <Label key={i} text={String(i)} bg="none" h={0.36} at={[px(0) - 0.24, py(i), 0.1]} />)}
      {on && seg && <Box c="#fff2a8" glow={0.9} size={[len, 0.075, 0.075]} at={[px((seg.x0 + seg.x1) / 2), py(a * ((seg.x0 + seg.x1) / 2) + b), 0.05]} rot={[0, 0, Math.atan(a * UY)]} shadow={false} />}
      {lab && LINEAR[lab.round]!.points.map((p) => {
        const hit = onLine(a, b, p);
        return (
          <group key={p.join()} position={[px(p[0]), py(p[1]), 0.12]}>
            <Ball c={hit ? '#ffd84d' : '#ff7a6b'} glow={hit ? 0.8 : 0.2} r={0.17} shadow={false} />
            <Label text={`(${p[0]}, ${p[1]})`} h={0.34} at={[0.1, 0.42, 0.1]} />
          </group>
        );
      })}
      {/* 灯台 */}
      <group position={[-6.1, 0, -1.4]}>
        <Pole c="#f7f4ec" r={0.62} r2={1} h={5} at={[0, 2.5, 0]} />
        <Pole c={color} r={0.77} r2={0.84} h={0.7} at={[0, 2.3, 0]} />
        <Pole c="#26364f" r={0.86} h={0.16} at={[0, 5.05, 0]} />
        <Pole c={on ? '#ffe79a' : '#7b8797'} glow={on ? 0.8 : 0} r={0.42} h={0.8} at={[0, 5.5, 0]} />
        <mesh material={toon(color)} position-y={6.2} castShadow><coneGeometry args={[0.72, 0.7, 16]} /></mesh>
      </group>
    </group>
  );
}

/** 理科: 回路。粒の速さが電流の大きさ */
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
  const wire = '#c47a3a';
  const lamp = Math.min(1, rate);
  return (
    <group>
      <Box c="#233a44" size={[8.6, 5, 0.16]} at={[0, 2.7, -0.3]} />
      <Box c={wire} size={[W, 0.08, 0.08]} at={[0, y0, 0]} />
      <Box c={wire} size={[W, 0.08, 0.08]} at={[0, y0 + H, 0]} />
      {[-W / 2, W / 2].map((x) => <Box key={x} c={wire} size={[0.08, H, 0.08]} at={[x, y0 + H / 2, 0]} />)}
      {s?.parallel && (
        <>
          <Box c={wire} size={[3.4, 0.08, 0.08]} at={[0.2, y0 + 1.5, 0]} />
          {[-1.5, 1.9].map((x) => <Box key={x} c={wire} size={[0.08, 1.5, 0.08]} at={[x, y0 + 0.75, 0]} />)}
          <Box c="#efe3c8" size={[1.2, 0.36, 0.36]} at={[0.2, y0 + 1.5, 0]} />
          <Label text={`${s.parallel} Ω`} h={0.42} at={[0.2, y0 + 2, 0.3]} />
        </>
      )}
      {/* 電源 */}
      <group position={[-W / 2, y0 + H / 2, 0]}>
        <Box c="#3f4c5a" size={[1, 1.4, 0.8]} />
        <Box c={color} size={[1.02, 0.32, 0.82]} at={[0, 0.36, 0]} />
        <Label text={lab ? `${lab.volt} V` : '電源'} h={0.44} at={[0, 1.05, 0.5]} />
      </group>
      {/* 抵抗 */}
      <Box c="#efe3c8" size={[1.3, 0.4, 0.4]} at={[0.2, y0, 0]} />
      {['#7a4a2a', '#2f2f36', '#d9a441'].map((c, i) => <Box key={c} c={c} size={[0.12, 0.42, 0.42]} at={[-0.15 + i * 0.3, y0, 0]} shadow={false} />)}
      {lab && <Label text={`${lab.ohm} Ω`} h={0.42} at={[0.2, y0 + 0.5, 0.3]} />}
      {/* 街灯 */}
      <group position={[W / 2, y0 + H / 2, 0]}>
        <Pole c="#6f7f8c" r={0.26} h={0.4} at={[0, -0.42, 0]} />
        <Ball c={over ? '#ff6b57' : lamp > 0.05 ? '#ffe27a' : '#9fb0ba'} glow={Math.round(lamp * 10) / 10} r={0.5} />
      </group>
      {lab && <Label text={`${I.toFixed(2)} A`} h={0.66} bg={over ? '#c23d2c' : '#0d1a22'} fg="#ffe9a8" at={[0, y0 + H + 0.62, 0.3]} />}
      <group ref={dots}>{Array.from({ length: 18 }, (_, i) => <Ball key={i} c="#8ff0ff" glow={0.7} r={0.075} shadow={false} />)}</group>
    </group>
  );
}

/** 社会: 買いたい人（左の列）と、並べる品（右の箱）。1つが5個分 */
function SocialDevice({ lab, done, color }: D) {
  const price = lab ? lab.price : 300, round = lab?.round ?? 0;
  const d = lab ? demand(round, price) : done ? 30 : 10, s = lab ? supply(round, price) : done ? 30 : 0;
  return (
    <group>
      <Box c="#a9703f" size={[2.6, 1, 1.1]} at={[0, 0.5, -0.6]} />
      {[-1.2, 1.2].map((x) => <Pole key={x} c="#7d5230" r={0.07} h={3} at={[x, 1.5, -1]} />)}
      {Array.from({ length: 6 }, (_, i) => <Box key={i} c={i % 2 ? '#fff7ea' : color} size={[0.5, 0.1, 1.9]} at={[-1.25 + i * 0.5, 3, -0.6]} rot={[0.22, 0, 0]} />)}
      <Label text={`${price} 円`} h={0.72} at={[0, 1.75, 0.2]} />
      {Array.from({ length: Math.round(d / 5) }, (_, i) => {
        const x = -2.1 - (i % 5) * 0.62, z = 0.9 - Math.floor(i / 5) * 0.85;
        const c = ['#4c8dff', '#e4573d', '#22b08a', '#8b6cf0', '#f2c14e'][i % 5]!;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh material={toon(c)} position-y={0.42} castShadow><capsuleGeometry args={[0.17, 0.34, 4, 12]} /></mesh>
            <Ball c="#f0c7a0" r={0.18} at={[0, 0.92, 0]} />
          </group>
        );
      })}
      {Array.from({ length: Math.round(s / 5) }, (_, i) => {
        const col = i % 4, row = Math.floor(i / 4) % 2, lay = Math.floor(i / 8);
        return (
          <group key={i} position={[2.2 + col * 0.72, 0.27 + lay * 0.54, 0.7 - row * 0.74]}>
            <Box c="#c98d50" size={[0.64, 0.5, 0.64]} />
            <Ball c={color} r={0.17} at={[0, 0.28, 0]} />
          </group>
        );
      })}
      {lab && <Label text={`買いたい量 ${d}`} h={0.44} bg="#2b5bb8" at={[-3.3, 2, 0.4]} />}
      {lab && <Label text={`売りたい量 ${s}`} h={0.44} bg="#b35a14" at={[3.3, 2.6, 0.4]} />}
    </group>
  );
}

/** 国語: 主張・理由づけ・根拠の3枚で橋がかかる */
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
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.09, 0]}>
        <planeGeometry args={[5.4, 5]} />
        <meshToonMaterial color="#5bb4d6" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 3.7, 0, 0]}>
          <Box c="#b9b2a5" size={[2.1, 1.4, 2.4]} at={[0, 0.7, 0]} />
          <Box c="#8fbf6b" size={[2.2, 0.16, 2.5]} at={[0, 1.46, 0]} />
          {[-0.95, 0.95].map((z) => <Pole key={z} c="#6b3a4a" r={0.09} h={1.6} at={[-s * 0.85, 2.2, z]} />)}
        </group>
      ))}
      <group ref={ref}>
        {planks.map((p) => (
          <group key={p.name} position={[p.x, 4.4, 0]}>
            <Box c={p.name === '主張' ? color : p.name === '根拠' ? '#c98d50' : '#e8c9a0'} size={[1.68, 0.18, 1.8]} />
            <Label text={p.name} h={0.44} at={[0, 0.46, 0.95]} />
          </group>
        ))}
      </group>
      {/* 向こう岸の書庫 */}
      <group position={[4.1, 1.5, -1.9]}>
        <Box c="#f0e2cf" size={[1.7, 1.5, 1.2]} at={[0, 0.75, 0]} />
        <mesh material={toon('#6b3a4a')} position-y={1.9} rotation-y={Math.PI / 4} castShadow><coneGeometry args={[1.5, 0.9, 4]} /></mesh>
        <Box c={done ? '#ffe08a' : '#5b5560'} glow={done ? 0.7 : 0} size={[0.5, 0.5, 0.06]} at={[0, 0.8, 0.62]} />
      </group>
    </group>
  );
}

/** 英語: 高さのちがう3つの塔と、伝言ドローン */
const TX: Record<Tower, number> = { A: -2.9, B: 0, C: 2.9 };
const TH = (t: Tower) => TOWERS[t] * 0.62;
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
          <Pole c="#efe9f8" r={0.62} r2={0.82} h={TH(k)} at={[0, TH(k) / 2, 0]} />
          <Pole c={color} r={0.86} h={0.2} at={[0, TH(k), 0]} />
          <Pole c={target === k ? '#ffd84d' : '#cfc6ea'} glow={target === k ? 0.8 : 0} r={0.5} h={0.12} at={[0, TH(k) + 0.14, 0]} />
          <Label text={k} h={0.7} at={[0, Math.max(0.75, TH(k) * 0.5), 0.95]} />
          <Box c="#5a4a86" size={[0.5, 0.36, 0.06]} at={[0, 0.2, 0.8]} />
        </group>
      ))}
      <group ref={drone} position={[-4.4, 0.9, 1.4]}>
        <Ball c="#26304a" r={0.27} scale={[1.2, 0.7, 1]} />
        <Ball c={lab?.result === 'ng' ? '#ff6b57' : '#7df0d0'} glow={0.8} r={0.08} at={[0, 0, 0.26]} shadow={false} />
        {[-0.42, 0.42].map((x) => <Box key={x} c="#8a93a8" size={[0.42, 0.04, 0.06]} at={[x * 0.8, 0.1, 0]} />)}
        {[-0.58, 0.58].map((x) => <mesh key={x} name="rotor" position={[x, 0.18, 0]} scale={[0.5, 0.02, 0.07]} material={toon('#dfe4f2')}><boxGeometry /></mesh>)}
      </group>
    </group>
  );
}
export const DEVICES = { math: MathDevice, science: ScienceDevice, social: SocialDevice, japanese: JapaneseDevice, english: EnglishDevice };

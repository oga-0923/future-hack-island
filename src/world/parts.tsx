// 3Dの小さな部品（画像ファイルは使わず、形も素材も描き起こす）
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { pigment, type Mat, type Part, type V3 } from '../content/build';
import { FIRM, HAZE, LEAVES, model, SOLID } from './model';
import { skin, SKY } from './skin';

const paints = new Map<string, THREE.MeshPhongMaterial>();
/** 1色の塗り。同じ色は同じ素材を使いまわす（板や石の質感がいるものは、Build を使う） */
export function toon(color: string, glow = 0): THREE.MeshPhongMaterial {
  const key = `${color}|${glow}`;
  let m = paints.get(key);
  if (!m) paints.set(key, (m = skin({ vertex: false, color: glow ? color : pigment(color), glow })));
  return m;
}

/** 部品の並びを、1つの形として描く。firm は、カメラに近づいても透かさないもの */
export function Build({ id, parts, ground = true, firm = false, shadow = true }: { id: string; parts: () => Part[]; ground?: boolean; firm?: boolean; shadow?: boolean }) {
  const m = model(id, parts, ground);
  return (
    <>
      {m.solid && <mesh geometry={m.solid} material={firm ? FIRM : SOLID} castShadow={shadow} receiveShadow />}
      {m.leaf && <mesh geometry={m.leaf} material={LEAVES} castShadow={shadow} receiveShadow />}
      {m.haze && <Haze geo={m.haze} />}
    </>
  );
}
/** 夜だけ、足もとに落ちる明かり */
function Haze({ geo }: { geo: THREE.BufferGeometry }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => { const n = SKY.night.value; ref.current!.visible = n > 0.05; HAZE.opacity = n * n * 0.85; });
  return <mesh ref={ref} geometry={geo} material={HAZE} renderOrder={2} />;
}
interface P {
  c: string;
  at?: V3;
  rot?: V3;
  glow?: number;
  shadow?: boolean;
  m?: Mat;
}
const One = ({ part, at, rot, shadow = true }: { part: Part; at?: V3; rot?: V3; shadow?: boolean }) => (
  <group position={at} rotation={rot}><Build id={`one|${JSON.stringify(part)}`} parts={() => [part]} ground={false} firm shadow={shadow} /></group>
);
export const Box = ({ c, at, rot, glow, size, shadow, m }: P & { size: V3 }) => <One part={{ g: 'box', c, s: size, at: [0, 0, 0], m, glow: !!glow }} at={at} rot={rot} shadow={shadow} />;
export const Ball = ({ c, at, rot, glow, r, scale = [1, 1, 1], shadow, m }: P & { r: number; scale?: V3 }) => <One part={{ g: 'ball', c, s: [r * 2 * scale[0], r * 2 * scale[1], r * 2 * scale[2]], at: [0, 0, 0], m, glow: !!glow }} at={at} rot={rot} shadow={shadow} />;
export const Pole = ({ c, at, rot, glow, r, r2, h, seg, shadow, m }: P & { r: number; r2?: number; h: number; seg?: number }) => (
  <One part={{ g: 'lathe', c, s: [1, 1, 1], at: [0, 0, 0], m, n: seg, glow: !!glow, p: [[0, -h / 2], [(r2 ?? r) * 0.94, -h / 2], [r2 ?? r, -h / 2 + r * 0.06], [r, h / 2 - r * 0.06], [r * 0.94, h / 2], [0, h / 2]] }} at={at} rot={rot} shadow={shadow} />
);

const LABEL = '"Zen Antique", "Zen Kaku Gothic New", "Hiragino Mincho ProN", "Noto Serif JP", serif';
/** 名札。生成りの紙に墨で書き、色はふちの帯にだけ使う。bg が none のときは文字だけ */
function labelTexture(text: string, bg: string, fg: string): { tex: THREE.CanvasTexture; ratio: number } {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = `52px ${LABEL}`;
  g.font = font;
  const lines = text.split('\n');
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 60;
  const h = lines.length * 64 + 30;
  c.width = w;
  c.height = h;
  g.font = font;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const free = bg === 'none', plain = bg.startsWith('#16243a');
  if (!free) {
    const k = 9, card = (o: number) => { g.beginPath(); g.moveTo(o + k, o); g.lineTo(w - o - k, o); g.lineTo(w - o, o + k); g.lineTo(w - o, h - o - k); g.lineTo(w - o - k, h - o); g.lineTo(o + k, h - o); g.lineTo(o, h - o - k); g.lineTo(o, o + k); g.closePath(); };
    g.fillStyle = plain ? '#2b2621' : pigment(bg);
    card(0);
    g.fill();
    g.fillStyle = '#f4ecd8';
    card(5);
    g.fill();
  }
  g.fillStyle = free ? fg : '#2b2621';
  lines.forEach((l, i) => g.fillText(l, w / 2, 15 + 34 + i * 64));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, ratio: w / h };
}
/** いつもカメラを向く文字。h は1行の高さ */
export function Label({ text, at, h = 0.5, bg = '#16243a', fg = '#ffffff', front = false }: { text: string; at: V3; h?: number; bg?: string; fg?: string; front?: boolean }) {
  const { tex, ratio } = useMemo(() => labelTexture(text, bg, fg), [text, bg, fg]);
  const hh = h * text.split('\n').length;
  return (
    <sprite position={at} scale={[hh * ratio, hh, 1]} renderOrder={front ? 10 : 1}>
      <spriteMaterial map={tex} transparent depthTest={!front} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

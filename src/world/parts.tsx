// 3Dの小さな部品（素材画像は使わず、すべて形と色で作る）
import { useMemo } from 'react';
import * as THREE from 'three';

let ramp: THREE.DataTexture | null = null;
export function gradient(): THREE.DataTexture {
  if (!ramp) {
    ramp = new THREE.DataTexture(new Uint8Array([125, 200, 255]), 3, 1, THREE.RedFormat);
    ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
    ramp.needsUpdate = true;
  }
  return ramp;
}
const toonCache = new Map<string, THREE.MeshToonMaterial>();
/** 同じ色は同じ素材を使いまわす */
export function toon(color: string, glow = 0): THREE.MeshToonMaterial {
  const key = `${color}|${glow}`;
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: gradient(), emissive: glow ? color : '#000000', emissiveIntensity: glow });
    toonCache.set(key, m);
  }
  return m;
}

/** 木の素材。カメラのすぐ前に来たところは網目に透かして、主人公をかくさない */
export function leafy(color: string): THREE.MeshToonMaterial {
  const key = `leafy|${color}`;
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: gradient() });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float near = length(vViewPosition);
        float cell = mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 4.0) / 4.0;
        if (near < 7.2 + cell * 2.4) discard;`);
    };
    toonCache.set(key, m);
  }
  return m;
}

type V3 = [number, number, number];
interface P {
  c: string;
  at?: V3;
  rot?: V3;
  glow?: number;
  shadow?: boolean;
}
export const Box = ({ c, at, rot, glow, size, shadow = true }: P & { size: V3 }) => (
  <mesh position={at} rotation={rot} material={toon(c, glow)} castShadow={shadow} receiveShadow scale={size}>
    <boxGeometry />
  </mesh>
);
export const Ball = ({ c, at, glow, r, scale, shadow = true }: P & { r: number; scale?: V3 }) => (
  <mesh position={at} material={toon(c, glow)} castShadow={shadow} scale={scale ? [r * scale[0], r * scale[1], r * scale[2]] : r}>
    <sphereGeometry args={[1, 20, 14]} />
  </mesh>
);
export const Pole = ({ c, at, rot, glow, r, r2, h, seg = 16, shadow = true }: P & { r: number; r2?: number; h: number; seg?: number }) => (
  <mesh position={at} rotation={rot} material={toon(c, glow)} castShadow={shadow} receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
  </mesh>
);

function labelTexture(text: string, bg: string, fg: string): { tex: THREE.CanvasTexture; ratio: number } {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = '700 52px "Zen Kaku Gothic New", "Hiragino Sans", "Noto Sans JP", sans-serif';
  g.font = font;
  const lines = text.split('\n');
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 56;
  const h = lines.length * 64 + 28;
  c.width = w;
  c.height = h;
  g.font = font;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  if (bg !== 'none') {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(0, 0, w, h, 20);
    g.fill();
  }
  g.fillStyle = fg;
  lines.forEach((l, i) => g.fillText(l, w / 2, 14 + 34 + i * 64));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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

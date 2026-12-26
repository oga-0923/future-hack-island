// 地面・海・空と、そこに生えるもの
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { leaf, pigment, rng, rock, shade, slab, trunk, tube, type Part } from '../content/build';
import { LAND } from '../engine/town';
import { control } from './control';
import { AREA, CENTER, RADIUS } from './layout';
import { LEAVES, model, SOLID } from './model';
import { layerOf, skins, SKY } from './skin';

const PI = Math.PI;
export type Shore = 'isle' | 'town';
const MID: Record<Shore, [number, number]> = { isle: CENTER, town: [0, 0] };
/** 草地のふちまでの距離（まん中から、角度 a の向き） */
function edge(k: Shore, a: number): number {
  if (k === 'isle') return RADIUS + Math.sin(a * 5) * 0.5 + Math.sin(a * 3 + 1) * 0.6 + Math.sin(a * 11 + 2) * 0.16;
  const R = LAND.r + 1.4, bx = LAND.x - LAND.r, bz = LAND.z - LAND.r, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  let lo = 0, hi = 40;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (Math.hypot(Math.max(0, m * c - bx), Math.max(0, m * s - bz)) < R) lo = m; else hi = m; }
  return lo + Math.sin(a * 9 + 1) * 0.12;
}
/** 岸の断面 [ふちからの距離, 高さ]。草地の端から、砂浜をへて海の中へ */
const SLOPE = [[0, 0], [0.3, -0.05], [0.9, -0.2], [1.6, -0.37], [2.3, -0.55], [3, -0.76], [4, -1.15], [6, -2]] as const;
function terrain(k: Shore): THREE.BufferGeometry {
  const N = 180, pos: number[] = [], off: number[] = [], idx: number[] = [], [cx, cz] = MID[k], B = Array.from({ length: N }, (_, i) => edge(k, (i / N) * 2 * PI)), inner = [0.001, 0.2, 0.4, 0.6, 0.75, 0.88, 0.95], S = k === 'town' ? 0.82 : 1;
  const rows = inner.length + SLOPE.length;
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * PI, b = B[i]!, s = j - inner.length, r = s < 0 ? b * inner[j]! : b + SLOPE[s]![0] * S;
    pos.push(cx + Math.cos(a) * r, s < 0 ? 0 : SLOPE[s]![1], cz + Math.sin(a) * r);
    off.push(r - b);
    if (j) { const p = (j - 1) * N + i, q = (j - 1) * N + ((i + 1) % N), t = j * N + i, u = j * N + ((i + 1) % N); idx.push(p, q, t, q, u, t); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('off', new THREE.Float32BufferAttribute(off, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const SPAN = 64;
/** 道と石だたみの場所。R は土、G は石だたみ。ふちは、素材の凹凸に合わせてくっきり切る */
function mask(k: Shore): THREE.CanvasTexture {
  const c = document.createElement('canvas'), S = 768, q = S / SPAN, g = c.getContext('2d')!, f = rng(12), [cx, cz] = MID[k];
  c.width = c.height = S;
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.setTransform(q, 0, 0, q, S / 2 - cx * q, S / 2 - cz * q);
  g.lineCap = g.lineJoin = 'round';
  g.globalCompositeOperation = 'lighter';
  g.filter = 'blur(5px)';
  const path = (pts: number[][], w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x!, z!)); g.stroke(); }, disc = (x: number, z: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 2 * PI, b = r * (1 + Math.sin(a * 5 + x) * 0.025 + Math.sin(a * 9 + z) * 0.02); g.lineTo(x + Math.cos(a) * b, z + Math.sin(a) * b); } g.fill(); };
  const wind = (x0: number, z0: number, x1: number, z1: number) => { const s = f() < 0.5 ? 1 : -1, l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l; return Array.from({ length: 13 }, (_, i) => { const t = i / 12, o = Math.sin(t * PI * 2) * 0.34 * s; return [x0 + (x1 - x0) * t + nx * o, z0 + (z1 - z0) * t + nz * o]; }); };
  if (k === 'isle') {
    for (const [x, z] of Object.values(AREA)) { path(wind(0, 0, x, z), 2, '#d00000'); disc(x, z, 7.2, '#a00000'); disc(x, z - 0.8, 5.6, '#00c000'); }
    path(wind(0, 0, 0, 20), 2.1, '#d00000');
    disc(0, 0, 6, '#900000');
    disc(0, 0, 5.2, '#00e000');
    disc(0, -3, 3.4, '#00a000');
  } else {
    path(wind(0, 5, 0, 12.6), 1.9, '#c80000');
    path(wind(0, -7, 0, -12.6), 1.9, '#c80000');
    for (const x of [-5, 5]) disc(x, -8.4, 2.4, '#8a0000');
    disc(0, 11, 1.9, '#900000');
  }
  // 踏まれて草がうすくなった所
  for (let i = 0; i < 40; i++) disc(cx + (f() - 0.5) * 48, cz + (f() - 0.5) * 48, 0.4 + f() * 1.3, `rgb(${Math.round(30 + f() * 66)},0,0)`);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.anisotropy = 4;
  return t;
}
const TINT = { grassA: '#74894f', grassB: '#93995a', grassC: '#566f44', sand: '#d9c59b', soil: '#bca27a', pave: '#b9b09f' };
const v = (c: string) => new THREE.Color(c);
function landSkin(k: Shore): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSkin: { value: skins() }, uMask: { value: mask(k) }, uMid: { value: new THREE.Vector2(...MID[k]) }, uA: { value: v(TINT.grassA) }, uB: { value: v(TINT.grassB) }, uC: { value: v(TINT.grassC) }, uSand: { value: v(TINT.sand) }, uSoil: { value: v(TINT.soil) }, uPave: { value: v(TINT.pave) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float off;\nvarying float vOff;\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOff = off;\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      uniform sampler2DArray uSkin; uniform sampler2D uMask; uniform vec2 uMid;
      uniform vec3 uA, uB, uC, uSand, uSoil, uPave;
      varying float vOff; varying vec3 vAt;
      vec3 sk(float l, vec2 p) { return texture(uSkin, vec3(p, l)).rgb * 1.3333; }`)
      .replace('#include <color_fragment>', `
        vec2 p = vAt.xz;
        vec3 big = sk(${layerOf('plaster')}.0, p / 23.0), mid = sk(0.0, p.yx / 9.0), blade = sk(18.0, p / 2.1), blade2 = sk(18.0, p.yx / 3.7 + 0.3);
        vec4 mk = texture2D(uMask, (p - uMid) / ${SPAN}.0 + 0.5);
        float dry = smoothstep(0.86, 1.12, big.g * 0.7 + mid.g * 0.3), lush = smoothstep(0.98, 0.8, big.r);
        vec3 col = mix(mix(uA, uB, dry), uC, lush * 0.75) * mix(blade, blade2, 0.5);
        vec3 soil = sk(${layerOf('soil')}.0, p / 2.4), pave = sk(${layerOf('cobble')}.0, p / 2.5);
        float ws = smoothstep(0.4, 0.62, mk.r + (blade.g - 1.0) * 0.55 + (mid.g - 1.0) * 0.8);
        col = mix(col, uSoil * soil * mix(0.93, 1.07, mid.r), ws);
        float wp = smoothstep(0.42, 0.56, mk.g + (pave.g - 0.95) * 0.7 + (big.g - 1.0) * 0.5);
        // 石のすき間に、こけと草
        float moss = smoothstep(0.76, 0.6, pave.g) * smoothstep(0.9, 1.1, mid.g);
        col = mix(col, mix(uPave * pave, uC * 0.8, moss * 0.8), wp);
        // 砂浜。草との境目は入り組ませ、波のかかる所は濡れて暗い
        float beach = smoothstep(-0.25, 0.3, vOff + (blade.g - 1.0) * 1.6 + (mid.g - 1.0) * 2.2);
        vec3 sand = uSand * mix(vec3(1.0), soil, 0.55) * mix(0.94, 1.06, big.g);
        sand *= mix(1.0, 0.66, smoothstep(-0.46, -0.62, vAt.y));
        col = mix(col, sand, beach);
        diffuseColor.rgb = col;`);
  };
  m.customProgramCacheKey = () => 'land';
  return m;
}

const SEA_V = 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const SEA_F = `
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uSkin; uniform float uTime, uNight; uniform vec3 uShallow, uMid, uDeep, uSky, uSunC; uniform vec2 uAt; uniform vec2 uOn; uniform vec3 uTown; uniform vec3 uEye;
varying vec3 vP;
float isle(vec2 p) { p -= vec2(${CENTER[0]}.0, uAt.x + ${CENTER[1]}.0); float a = atan(p.y, p.x); return length(p) - (${RADIUS}.0 + sin(a * 5.0) * 0.5 + sin(a * 3.0 + 1.0) * 0.6); }
float town(vec2 p) { p = abs(p - vec2(0.0, uAt.y)) - (uTown.xy - uTown.z); return length(max(p, 0.0)) + min(max(p.x, p.y), 0.0) - uTown.z - 1.4; }
vec3 sk(float l, vec2 p) { return texture(uSkin, vec3(p, l)).rgb * 1.3333; }
void main() {
  vec2 p = vP.xz;
  float d = min(uOn.x > 0.5 ? isle(p) : 90.0, uOn.y > 0.5 ? town(p) + 0.4 : 90.0) - 2.7;
  vec3 a = sk(17.0, p / 7.0 + vec2(uTime * 0.012, uTime * 0.02)), b = sk(17.0, p.yx / 4.3 - vec2(uTime * 0.017, -uTime * 0.01)), n = sk(1.0, p / 17.0 + uTime * 0.003);
  float w = a.g * 0.5 + b.g * 0.5;
  vec3 c = mix(uShallow, uMid, smoothstep(0.0, 5.0, d + (n.g - 1.0) * 6.0));
  c = mix(c, uDeep, smoothstep(4.0, 26.0, d + (n.g - 1.0) * 20.0));
  c *= mix(1.0, w, 0.5);
  vec3 V = normalize(uEye - vP);
  c = mix(c, uSky, 0.5 * pow(1.0 - max(V.y, 0.0), 3.0));
  // 日の光のきらめき
  c += uSunC * smoothstep(1.17, 1.34, w) * 0.34;
  // 寄せては返す波。岸から2本、ふちはちぎれる
  float t = uTime * 0.32, e = n.g * 1.6 + b.g * 0.7;
  for (int i = 0; i < 2; i++) { float k = fract(t + float(i) * 0.5), x = mix(3.4, -0.5, k) + e - 2.3; float l = smoothstep(0.34, 0.02, abs(d - x)) * smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.72, k); c = mix(c, uSunC * 0.4 + 0.52, clamp(l * smoothstep(0.78, 1.06, a.g), 0.0, 1.0) * 0.72 * mix(1.0, 0.45, uNight)); }
  c = mix(c, uSunC * 0.42 + 0.5, smoothstep(0.4, -0.15, d + (b.g - 1.0) * 1.2) * 0.62 * mix(1.0, 0.45, uNight));
  c = mix(c, uSky, smoothstep(90.0, 330.0, length(vP.xz - uEye.xz)));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
export interface Air { top: string; low: string; sun: string; shallow: string; mid: string; deep: string; night: number }
/** 海。岸に近いほど浅く、明るい */
export function Sea({ air, on }: { air: Air; on: [boolean, boolean] }) {
  const m = useMemo(() => new THREE.ShaderMaterial({ vertexShader: SEA_V, fragmentShader: SEA_F, uniforms: { uSkin: { value: skins() }, uTime: SKY.time, uNight: SKY.night, uShallow: { value: v('#fff') }, uMid: { value: v('#fff') }, uDeep: { value: v('#fff') }, uSky: { value: v('#fff') }, uSunC: { value: v('#fff') }, uAt: { value: new THREE.Vector2() }, uOn: { value: new THREE.Vector2() }, uTown: { value: new THREE.Vector3(LAND.x, LAND.z, LAND.r) }, uEye: { value: new THREE.Vector3() } } }), []);
  const u = m.uniforms as Record<string, { value: THREE.Color & THREE.Vector2 & THREE.Vector3 }>;
  u.uShallow!.value.set(air.shallow); u.uMid!.value.set(air.mid); u.uDeep!.value.set(air.deep); u.uSky!.value.set(air.low); u.uSunC!.value.set(air.sun);
  (u.uOn!.value as THREE.Vector2).set(on[0] ? 1 : 0, on[1] ? 1 : 0);
  useFrame(({ camera }) => { (u.uEye!.value as THREE.Vector3).copy(camera.position); (u.uAt!.value as THREE.Vector2).set(control.isle?.position.z ?? 0, control.town?.position.z ?? 0); });
  return <mesh material={m} rotation-x={-PI / 2} position-y={-0.72}><planeGeometry args={[900, 900]} /></mesh>;
}
const DOME_F = `
precision highp float; uniform vec3 uTop, uLow, uSun; uniform float uTime, uNight; varying vec3 vD;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return n(p) * 0.52 + n(p * 2.1 + 3.0) * 0.27 + n(p * 4.3 + 7.0) * 0.14 + n(p * 8.7) * 0.07; }
void main() {
  vec3 d = normalize(vD); float y = max(d.y, 0.0);
  vec3 c = mix(uLow, uTop, pow(smoothstep(0.0, 0.62, y), 0.7));
  vec2 q = d.xz / (d.y + 0.2) * 1.5 + uTime * 0.004;
  float k = smoothstep(0.5, 0.74, fb(q)) * smoothstep(0.02, 0.2, d.y), s = smoothstep(0.5, 0.82, fb(q + vec2(0.1, 0.12)));
  c = mix(c, mix(uSun, mix(uTop, uLow, 0.55), s * 0.75), k * mix(0.86, 0.4, uNight));
  vec3 g = floor(d * 130.0); float star = step(0.9975, h(g.xy + g.z * 7.7)) * uNight * smoothstep(0.08, 0.4, d.y) * (1.0 - k);
  gl_FragColor = vec4(c + star * 0.8, 1.0);
  #include <colorspace_fragment>
}`;
/** 空。上ほど濃く、うすい雲が流れる */
export function Dome({ air }: { air: Air }) {
  const ref = useRef<THREE.Mesh>(null);
  const m = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DOME_F, uniforms: { uTop: { value: v('#fff') }, uLow: { value: v('#fff') }, uSun: { value: v('#fff') }, uTime: SKY.time, uNight: SKY.night } }), []);
  m.uniforms.uTop!.value.set(air.top); m.uniforms.uLow!.value.set(air.low); m.uniforms.uSun!.value.set(air.sun);
  useFrame(({ camera }) => ref.current!.position.copy(camera.position));
  return <mesh ref={ref} material={m} renderOrder={-5} frustumCulled={false}><sphereGeometry args={[390, 32, 20]} /></mesh>;
}

// ---- 生えるもの
/** 1つの形を、たくさん並べて描く */
export function Many({ id, parts, items, size = 1, vary = 0.35, y = 0, tone = 0.12, shadow = true }: { id: string; parts: () => Part[]; items: [number, number, number][]; size?: number; vary?: number; y?: number; tone?: number; shadow?: boolean }) {
  const m = model(id, parts);
  const place = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return;
    const o = new THREE.Object3D(), c = new THREE.Color();
    items.forEach(([x, z, k], i) => {
      o.position.set(x, y, z);
      o.rotation.y = k * 40;
      o.scale.setScalar(size * (1 - vary / 2 + k * vary));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      const t = 1 - tone + ((k * 7) % 1) * tone * 2;
      mesh.setColorAt(i, c.setRGB(t * (1 + tone * (((k * 13) % 1) - 0.3)), t, t * 0.97));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  if (!items.length) return null;
  return <>{m.solid && <instancedMesh ref={place} args={[m.solid, SOLID, items.length]} castShadow={shadow} receiveShadow />}{m.leaf && <instancedMesh ref={place} args={[m.leaf, LEAVES, items.length]} castShadow={shadow} receiveShadow />}</>;
}
/** 島の木。くすのき・浜の松・若い木 */
export const TREES: Record<'camphor' | 'pine' | 'young', () => Part[]> = {
  camphor: () => [...trunk(2.3, 0.2, 5), leaf('#6b8447', [1.9, 1.2, 1.8], [-0.4, 2.5, 0.2], 'leaf', 92), leaf('#7b9350', [1.6, 1.15, 1.6], [0.6, 2.95, -0.2], 'leaf', 80), leaf('#5d7741', [1.35, 0.85, 1.3], [0.55, 2.1, 0.62], 'leaf', 54), leaf('#86a058', [1.25, 0.95, 1.25], [-0.15, 3.5, 0], 'leaf', 56), leaf('#5d7741', [1.1, 0.75, 1.1], [-0.7, 1.95, -0.55], 'leaf', 40)],
  pine: () => [tube('#7d5b47', [[0, -0.15, 0], [0.18, 0.7, 0.05], [-0.12, 1.5, 0.1], [0.3, 2.3, 0], [0.12, 3.1, -0.05]], 0.2, 0.06, 'bark', 9), ...([[-0.12, 1.5, 0.1, -1.05, 1.85, 0.3], [0.25, 2.2, 0, 1.15, 2.4, -0.25], [0.1, 1.9, 0, 0.3, 2.2, 0.95], [0.2, 2.6, 0, -0.6, 2.95, -0.4]] as const).map(([a, b, c, d, e, f]) => tube('#7d5b47', [[a, b, c], [(a + d) / 2, (b + e) / 2 - 0.08, (c + f) / 2], [d, e, f]], 0.075, 0.03, 'bark', 6)), leaf('#4d6b4a', [1.35, 0.46, 1.15], [-1.05, 2, 0.3], 'needle', 34), leaf('#567551', [1.4, 0.48, 1.2], [1.12, 2.56, -0.25], 'needle', 36), leaf('#4d6b4a', [1.15, 0.42, 1.1], [0.3, 2.35, 0.95], 'needle', 28), leaf('#5d7d55', [1.2, 0.44, 1.05], [-0.6, 3.08, -0.4], 'needle', 30), leaf('#668759', [1.35, 0.5, 1.25], [0.14, 3.28, -0.05], 'needle', 36)],
  young: () => [...trunk(1.7, 0.09, 13, '#8a7a66'), leaf('#8c9c50', [1.05, 1.25, 1.05], [0.05, 1.95, 0], 'leaf', 60), leaf('#9aa95b', [0.75, 0.8, 0.75], [-0.1, 2.6, 0.05], 'leaf', 34)],
};
export const BUSH = (): Part[] => [leaf('#6a8049', [0.95, 0.62, 0.85], [0, 0.28, 0], 'leaf', 40), leaf('#7a8f52', [0.6, 0.5, 0.6], [0.36, 0.3, 0.2], 'leaf', 20)];
export const ROCK = (): Part[] => [rock('#98928a', [0.8, 0.56, 0.66], [0, 0.1, 0], [0.1, 0.4, 0.1]), rock('#8a857c', [0.42, 0.34, 0.4], [0.44, 0.06, 0.22], [0, 1.2, 0])];

/** 草の束。葉の根もとは地面の色、先は明るい */
function blades(flower: boolean): THREE.BufferGeometry {
  const f = rng(flower ? 9 : 4), pos: number[] = [], tone: number[] = [], nor: number[] = [];
  const add = (p: number[][], c: [number, number, number][]) => p.forEach((q, i) => { pos.push(q[0]!, q[1]!, q[2]!); tone.push(...c[i]!); nor.push(0, 1, 0); });
  const lo: [number, number, number] = flower ? [0.1, 0.17, 0.06] : [0.55, 0.62, 0.5], hi: [number, number, number] = flower ? [0.16, 0.26, 0.08] : [1.12, 1.16, 0.95];
  for (let i = 0; i < (flower ? 4 : 9); i++) {
    const a = f() * 2 * PI, h = flower ? 0.17 + f() * 0.13 : 0.09 + f() * 0.14, b = 0.04 + f() * 0.09, w = 0.013 + f() * 0.009, x = Math.cos(a), z = Math.sin(a), r = f() * 0.08, X = x * r, Z = z * r, px = -z * w, pz = x * w, m = [X + x * b * 0.4, h * 0.6, Z + z * b * 0.4], t = [X + x * b, h, Z + z * b];
    add([[X - px, 0, Z - pz], [X + px, 0, Z + pz], [m[0]! + px * 0.8, m[1]!, m[2]! + pz * 0.8], [X - px, 0, Z - pz], [m[0]! + px * 0.8, m[1]!, m[2]! + pz * 0.8], [m[0]! - px * 0.8, m[1]!, m[2]! - pz * 0.8], [m[0]! - px * 0.8, m[1]!, m[2]! - pz * 0.8], [m[0]! + px * 0.8, m[1]!, m[2]! + pz * 0.8], t], [lo, lo, hi, lo, hi, hi, hi, hi, hi]);
    if (flower && i < 3) {
      const y = h + 0.03, C: [number, number, number] = [1, 1, 1], D: [number, number, number] = [0.72, 0.7, 0.66];
      for (let k = 0; k < 6; k++) { const q = (k * PI) / 3, e = 0.05, c = t; add([[c[0]!, y - 0.012, c[2]!], [c[0]! + Math.cos(q - 0.42) * e, y + 0.012, c[2]! + Math.sin(q - 0.42) * e], [c[0]! + Math.cos(q + 0.42) * e, y + 0.012, c[2]! + Math.sin(q + 0.42) * e]], [D, C, C]); }
      for (let k = 0; k < 4; k++) { const q = (k * PI) / 2; add([[t[0]!, y + 0.022, t[2]!], [t[0]! + Math.cos(q) * 0.016, y + 0.004, t[2]! + Math.sin(q) * 0.016], [t[0]! + Math.cos(q + 1.57) * 0.016, y + 0.004, t[2]! + Math.sin(q + 1.57) * 0.016]], [[0.8, 0.5, 0.1], [0.7, 0.4, 0.08], [0.7, 0.4, 0.08]]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  return g;
}
const BLADE = (() => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = SKY.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        transformed.x += sin(uTime * 1.6 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5) * position.y * position.y * 0.55;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  return m;
})();
let geos: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
export function Sward({ items, color, flower = false }: { items: [number, number, number][]; color: string; flower?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  geos ??= [blades(false), blades(true)];
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color(), mesh = ref.current!;
    items.forEach(([x, z, k], i) => {
      o.position.set(x, 0, z);
      o.rotation.y = k * 50;
      o.scale.set(0.8 + k * 0.6, 0.7 + ((k * 9) % 1) * 0.7, 0.8 + k * 0.6);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.set(flower ? pigment(color) : shade(color, 0.86 + ((k * 5) % 1) * 0.34)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, color, flower]);
  return <instancedMesh ref={ref} args={[geos[flower ? 1 : 0], BLADE, items.length]} receiveShadow />;
}

const lands = new Map<Shore, { geo: THREE.BufferGeometry; skin: THREE.Material }>();
/** 島と町の地面。押した所を拾うのは、見えない平らな面 */
export function Land({ shore, onClick }: { shore: Shore; onClick(e: { delta: number; point: THREE.Vector3; stopPropagation(): void }): void }) {
  let l = lands.get(shore);
  if (!l) lands.set(shore, (l = { geo: terrain(shore), skin: landSkin(shore) }));
  const [x, z] = MID[shore];
  return (
    <>
      <mesh geometry={l.geo} material={l.skin} receiveShadow />
      <mesh visible={false} rotation-x={-PI / 2} position={[x, 0, z]} onClick={onClick}><circleGeometry args={[shore === 'isle' ? RADIUS + 2.6 : 19, 40]} /></mesh>
    </>
  );
}
/** 水平線にかすむ島影 */
export const FAR = (): Part[] => { const f = rng(31); return [[-150, -190, 120, 13], [-40, -250, 170, 17], [90, -225, 100, 10], [175, -150, 120, 15], [-215, -60, 90, 11], [220, 10, 100, 10], [-190, 90, 90, 9]].flatMap(([x, z, w, h]) => [0, 1].map((k) => { const s = f() * 9, n = 40, top = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, y = Math.pow(Math.sin(t * PI), 0.7) * (0.5 + 0.28 * Math.sin(t * 5 + s) + 0.13 * Math.sin(t * 13 + s * 2) + 0.06 * Math.sin(t * 31 + s)); return [(t - 0.5) * w! * (k ? 0.7 : 1) + k * w! * 0.12, Math.max(0, y) * h! * (k ? 0.62 : 1)]; }); return { ...slab(k ? '#6f8583' : '#8b9ea0', [...top, [top[n]![0]!, -6], [top[0]![0]!, -6]], 1, [x! * (1 - k * 0.05), -0.8, z! * (1 - k * 0.05)], 'plain', [0, Math.atan2(-x!, -z!), 0]) } as Part; })); };

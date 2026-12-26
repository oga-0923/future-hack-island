// 素材。画像ファイルは使わず、起動したときに筆の跡から描いて、1つの束にする。
// どの形も同じ素材1つで描けるので、細かく作っても描く回数は増えない
import * as THREE from 'three';
import type { Leaf, Mat } from '../content/build';

type G = CanvasRenderingContext2D;
const N = 256;
/** 1枚の絵が、何メートル分か */
const REPEAT: Record<Mat, number> = { plain: 3, plaster: 2.6, plank: 0.8, board: 0.8, wood: 1.1, stone: 1.7, brick: 0.9, tile: 0.9, metal: 1.4, cloth: 0.34, cobble: 2.2, soil: 2.4, bark: 0.7, rope: 0.24, shingle: 0.9, tin: 0.8, glass: 1.2, lamp: 1, water: 2, hair: 0.2 };
const LAYERS = ['plain', 'plaster', 'plank', 'wood', 'stone', 'brick', 'tile', 'metal', 'cloth', 'cobble', 'soil', 'bark', 'rope', 'shingle', 'tin', 'glass', 'lamp', 'water', 'grass', 'hair'] as const;
export const layerOf = (m: Mat): number => LAYERS.indexOf(m === 'board' ? 'plank' : m);
export const repeatOf = (m: Mat): number => REPEAT[m];

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** くり返してもつながる、むらの模様（-1〜1） */
function cloud(period: number, octaves: number): (x: number, y: number) => number {
  const grids = Array.from({ length: octaves }, (_, o) => { const n = period << o; return { n, v: Float32Array.from({ length: n * n }, () => rnd() * 2 - 1) }; });
  return (x, y) => {
    let sum = 0, amp = 0.55;
    for (const { n, v } of grids) {
      const u = (x / N) * n, w = (y / N) * n, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), at = (p: number, q: number) => v[((q % n + n) % n) * n + ((p % n + n) % n)]!;
      sum += amp * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t);
      amp *= 0.52;
    }
    return sum;
  };
}
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
const base = (g: G, v = 191) => { g.fillStyle = grey(v); g.fillRect(0, 0, N, N); };
/** はしをまたぐ絵を、反対側にも描く */
const wrap = (g: G, f: () => void) => { for (const x of [-N, 0, N]) for (const y of [-N, 0, N]) { g.save(); g.translate(x, y); f(); g.restore(); } };
function strokes(g: G, n: number, f: () => { x: number; y: number; dx: number; dy: number; w: number; c: string }) {
  for (let i = 0; i < n; i++) { const s = f(); wrap(g, () => { g.strokeStyle = s.c; g.lineWidth = s.w; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x, s.y); g.quadraticCurveTo(s.x + s.dx / 2 + s.dy * 0.08, s.y + s.dy / 2 + s.dx * 0.05, s.x + s.dx, s.y + s.dy); g.stroke(); }); }
}
const grain = (g: G, n: number, y0: number, y1: number, a = 0.2) => { for (let i = 0; i < n; i++) { const y = y0 + rnd() * (y1 - y0), k = (rnd() - 0.5) * 3; g.strokeStyle = rnd() < 0.68 ? grey(80, a * (0.4 + rnd())) : grey(255, a * 0.7 * rnd()); g.lineWidth = 0.6 + rnd() * 1.3; g.beginPath(); for (let x = 0; x <= N; x += 16) g.lineTo(x, y + Math.sin((x / N) * Math.PI * 2) * k + Math.sin((x / N) * Math.PI * 4 + i) * 0.8); g.stroke(); } };
/** 積んだ石や板を1つずつ塗る。上のふちは明るく、下は暗い */
const block = (g: G, x: number, y: number, w: number, h: number, v: number, r = 4) => wrap(g, () => { g.fillStyle = grey(v); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.fillStyle = grey(255, 0.2); g.fillRect(x + r, y, w - r * 2, 2.5); g.fillStyle = grey(0, 0.16); g.fillRect(x + r, y + h - 3, w - r * 2, 3); });

const PAINT: Record<(typeof LAYERS)[number], [paint: (g: G) => void, mottle: number, period: number]> = {
  plain: [(g) => base(g), 0.07, 4],
  plaster: [(g) => { base(g, 194); strokes(g, 130, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 80, dy: (rnd() - 0.5) * 34, w: 3 + rnd() * 9, c: rnd() < 0.5 ? grey(255, 0.07) : grey(110, 0.06) })); strokes(g, 5, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 60, dy: 20 + rnd() * 30, w: 0.9, c: grey(90, 0.35) })); }, 0.12, 3],
  plank: [(g) => { base(g); for (let i = 0; i < 4; i++) { const y = i * 64; g.fillStyle = grey(168 + rnd() * 46); g.fillRect(0, y, N, 64); grain(g, 26, y + 3, y + 61, 0.24); const x = rnd() * N; g.fillStyle = grey(70); g.fillRect(x, y, 2.6, 64); g.fillStyle = grey(60, 0.75); for (const d of [-7, 9]) for (const e of [15, 49]) { g.beginPath(); g.arc((x + d + N) % N, y + e, 1.9, 0, 7); g.fill(); } g.fillStyle = grey(48); g.fillRect(0, y + 60.5, N, 3.5); g.fillStyle = grey(240, 0.5); g.fillRect(0, y, N, 2); } }, 0.08, 4],
  wood: [(g) => { base(g, 188); grain(g, 120, 0, N, 0.26); for (let i = 0; i < 3; i++) { const x = rnd() * N, y = rnd() * N; for (let k = 5; k > 0; k--) wrap(g, () => { g.strokeStyle = grey(95, 0.42); g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, y, k * 5, k * 1.9, 0, 0, 7); g.stroke(); }); } }, 0.08, 4],
  stone: [(g) => { base(g, 118); let y = 0; for (const h of [58, 74, 54, 70]) { let x = rnd() * 60; const end = x + N; while (x < end - 8) { let w = 44 + rnd() * 58; if (end - x - w < 34) w = end - x; block(g, x + 2, y + 2, w - 4, h - 4, 168 + rnd() * 52, 7); x += w; } y += h; } strokes(g, 90, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 18, dy: (rnd() - 0.5) * 12, w: 1 + rnd() * 2.5, c: rnd() < 0.5 ? grey(255, 0.16) : grey(60, 0.14) })); }, 0.12, 5],
  brick: [(g) => { base(g, 206); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) block(g, i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28, 140 + rnd() * 62, 3); }, 0.12, 5],
  tile: [(g) => { base(g, 90); for (let j = 3; j >= 0; j--) for (let i = 0; i < 8; i++) { const x = i * 32, y = j * 64, v = 172 + rnd() * 44, s = g.createLinearGradient(x, 0, x + 32, 0); s.addColorStop(0, grey(v * 0.55)); s.addColorStop(0.32, grey(v * 1.12)); s.addColorStop(0.62, grey(v)); s.addColorStop(1, grey(v * 0.5)); g.fillStyle = s; g.fillRect(x, y, 32, 56); g.beginPath(); g.ellipse(x + 16, y + 54, 16, 9, 0, 0, Math.PI); g.fill(); g.strokeStyle = grey(255, 0.28); g.lineWidth = 1.6; g.beginPath(); g.ellipse(x + 16, y + 52, 15, 8.5, 0, 0.1, Math.PI - 0.1); g.stroke(); g.fillStyle = grey(0, 0.3); g.fillRect(x, y, 32, 7); } }, 0.12, 4],
  metal: [(g) => { base(g, 188); strokes(g, 150, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 5, dy: 30 + rnd() * 70, w: 1 + rnd() * 5, c: rnd() < 0.5 ? grey(255, 0.08) : grey(70, 0.07) })); }, 0.16, 4],
  cloth: [(g) => { base(g, 188); for (let i = 0; i < N; i += 4) { g.fillStyle = grey(i % 8 ? 110 : 255, 0.06); g.fillRect(i, 0, 2, N); g.fillStyle = grey(i % 8 ? 255 : 110, 0.06); g.fillRect(0, i, N, 2); } }, 0.08, 4],
  cobble: [(g) => {
    const P = Array.from({ length: 34 }, (_, i) => [((i % 6) + 0.5 + (rnd() - 0.5) * 0.75) * (N / 6), (Math.floor(i / 6) + 0.5 + (rnd() - 0.5) * 0.75) * (N / 5.7), 160 + rnd() * 56]), d = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 1e9, b = 1e9, v = 0;
      for (const [px, py, c] of P) { const dx = Math.min(Math.abs(x - px!), N - Math.abs(x - px!)), dy = Math.min(Math.abs(y - py!), N - Math.abs(y - py!)), q = Math.hypot(dx, dy); if (q < a) { b = a; a = q; v = c!; } else if (q < b) b = q; }
      const e = Math.min(1, Math.max(0, (b - a - 1.5) / 7)), k = 96 + (v - 96 + 14 * (1 - a / 30)) * e;
      d.data.set([k, k, k, 255], (y * N + x) * 4);
    }
    g.putImageData(d, 0, 0);
  }, 0.12, 5],
  soil: [(g) => { base(g, 186); for (let i = 0; i < 150; i++) { const x = rnd() * N, y = rnd() * N, r = 0.8 + rnd() * 3, v = 120 + rnd() * 120; wrap(g, () => { g.fillStyle = grey(70, 0.3); g.beginPath(); g.ellipse(x + 0.8, y + 1.2, r * 1.2, r * 0.9, 0, 0, 7); g.fill(); g.fillStyle = grey(v, 0.75); g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.85, 0, 0, 7); g.fill(); }); } }, 0.15, 4],
  bark: [(g) => { base(g, 160); strokes(g, 210, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 16, dy: 24 + rnd() * 50, w: 2 + rnd() * 5, c: rnd() < 0.5 ? grey(225, 0.3) : grey(50, 0.34) })); }, 0.14, 5],
  rope: [(g) => { base(g, 190); for (let i = -4; i < 12; i++) { g.strokeStyle = grey(82, 0.7); g.lineWidth = 7; g.beginPath(); g.moveTo(i * 64 - 64, N); g.lineTo(i * 64 + 64, 0); g.stroke(); g.strokeStyle = grey(240, 0.5); g.lineWidth = 8; g.beginPath(); g.moveTo(i * 64 - 38, N); g.lineTo(i * 64 + 90, 0); g.stroke(); } }, 0.05, 5],
  shingle: [(g) => { base(g, 70); for (let j = 4; j >= 0; j--) { const h = N / 5; let x = rnd() * 30; const end = x + N; while (x < end - 4) { let w = 22 + rnd() * 24; if (end - x - w < 18) w = end - x; block(g, x + 1, j * h - 6, w - 2, h + 2 - rnd() * 5, 148 + rnd() * 66, 2); x += w; } wrap(g, () => { g.fillStyle = grey(0, 0.24); g.fillRect(0, j * h, N, 6); }); } grain(g, 0, 0, N); strokes(g, 160, () => ({ x: rnd() * N, y: rnd() * N, dx: 0, dy: 14 + rnd() * 20, w: 0.8, c: grey(60, 0.25) })); }, 0.1, 5],
  tin: [(g) => { for (let x = 0; x < N; x++) { g.fillStyle = grey(176 + Math.sin((x / 32) * Math.PI * 2) * 52); g.fillRect(x, 0, 1, N); } g.fillStyle = grey(70, 0.5); g.fillRect(0, 126, N, 3); for (let i = 0; i < 8; i++) { g.fillStyle = grey(60, 0.6); g.beginPath(); g.arc(i * 32 + 8, 134, 2.2, 0, 7); g.fill(); } }, 0.18, 4],
  glass: [(g) => { const s = g.createLinearGradient(0, 0, 0, N); s.addColorStop(0, grey(235)); s.addColorStop(0.5, grey(150)); s.addColorStop(1, grey(205)); g.fillStyle = s; g.fillRect(0, 0, N, N); strokes(g, 6, () => ({ x: rnd() * N, y: rnd() * N, dx: 60, dy: -90, w: 9 + rnd() * 10, c: grey(255, 0.32) })); }, 0.05, 4],
  lamp: [(g) => base(g), 0.03, 4],
  water: [(g) => { base(g, 176); strokes(g, 70, () => ({ x: rnd() * N, y: rnd() * N, dx: 24 + rnd() * 46, dy: (rnd() - 0.5) * 10, w: 1.2 + rnd() * 2.4, c: rnd() < 0.7 ? grey(255, 0.34) : grey(90, 0.2) })); }, 0.12, 4],
  grass: [(g) => { base(g, 178); strokes(g, 1500, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 9, dy: -5 - rnd() * 11, w: 0.8 + rnd() * 1.5, c: rnd() < 0.55 ? grey(232, 0.3) : grey(84, 0.3) })); }, 0.16, 4],
  hair: [(g) => { base(g, 184); strokes(g, 150, () => ({ x: rnd() * N, y: rnd() * N, dx: (rnd() - 0.5) * 12, dy: 90 + rnd() * 150, w: 1.2 + rnd() * 3.4, c: rnd() < 0.5 ? grey(250, 0.22) : grey(60, 0.26) })); }, 0.06, 4],
};
let pack: THREE.DataArrayTexture | null = null;
export function skins(): THREE.DataArrayTexture {
  if (pack) return pack;
  const data = new Uint8Array(N * N * 4 * LAYERS.length), c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  LAYERS.forEach((name, i) => {
    const [paint, amp, period] = PAINT[name];
    seed = 101 + i * 977;
    g.setTransform(1, 0, 0, 1, 0, 0);
    paint(g);
    const src = g.getImageData(0, 0, N, N).data, a = cloud(period, 4), b = cloud(3, 2);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      // 上下を入れかえて、絵の上が形の上になるようにする。むらは、明るさと色みの2つ
      const s = (y * N + x) * 4, d = (i * N * N + (N - 1 - y) * N + x) * 4, v = src[s]! * (1 + a(x, y) * amp * 1.6), w = b(x, y) * amp * 0.45;
      data[d] = Math.min(255, v * (1 + w)); data[d + 1] = Math.min(255, v); data[d + 2] = Math.min(255, v * (1 - w * 1.2)); data[d + 3] = 255;
    }
  });
  pack = new THREE.DataArrayTexture(data, N, N, LAYERS.length);
  pack.wrapS = pack.wrapT = THREE.RepeatWrapping;
  pack.minFilter = THREE.LinearMipmapLinearFilter;
  pack.magFilter = THREE.LinearFilter;
  pack.generateMipmaps = true;
  pack.anisotropy = 4;
  pack.needsUpdate = true;
  return pack;
}

/** どの素材にもかかる、時間と風と夜の深さ */
export const SKY = { night: { value: 0 }, time: { value: 0 } };
interface Skin { vertex?: boolean; glow?: number; color?: string; see?: boolean; side?: THREE.Side; sway?: boolean }
/** 共通の素材。layer と muv を持たない形では、色だけの塗りになる */
export function skin({ vertex = true, color = '#ffffff', glow = 0, see = false, side = THREE.FrontSide }: Skin): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ color, vertexColors: vertex, side, shininess: 34, specular: '#ffffff', emissive: glow ? color : '#000000', emissiveIntensity: glow });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSkin = { value: skins() };
    s.uniforms.uNight = SKY.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float layer;\nattribute vec2 muv;\nvarying float vLayer;\nvarying vec2 vMuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer = layer;\nvMuv = muv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray uSkin;
        uniform float uNight;
        varying float vLayer;
        varying vec2 vMuv;`)
      .replace('#include <clipping_planes_fragment>', see ? `#include <clipping_planes_fragment>
        // カメラのすぐ前に来たところは網目に透かして、主人公をかくさない
        float cell = mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 4.0) / 4.0;
        if (length(vViewPosition) < 6.4 + cell * 1.8) discard;` : '#include <clipping_planes_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float skL = floor(vLayer + 0.5);
        vec3 skT = texture(uSkin, vec3(vMuv, skL)).rgb;
        diffuseColor.rgb *= skT * 1.3333;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec2 dU = dFdx(vMuv), dV = dFdy(vMuv);
          vec2 dH = vec2(texture(uSkin, vec3(vMuv + dU, skL)).g, texture(uSkin, vec3(vMuv + dV, skL)).g) - skT.g;
          vec3 sx = normalize(dFdx(-vViewPosition) + 1e-7), sy = normalize(dFdy(-vViewPosition) + 1e-7);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float dt = dot(sx, r1) * faceDirection;
          normal = normalize(abs(dt) * normal - sign(dt) * (dH.x * r1 + dH.y * r2) * 1.5);
        }`)
      .replace('#include <specularmap_fragment>', `float specularStrength = skL == ${layerOf('metal')}.0 ? 0.42 : skL == ${layerOf('glass')}.0 || skL == ${layerOf('water')}.0 ? 0.8 : skL == ${layerOf('tile')}.0 || skL == ${layerOf('tin')}.0 ? 0.14 : skL == ${layerOf('hair')}.0 ? 0.1 : 0.025;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (skL == ${layerOf('glass')}.0) {
          // 窓。昼は空を映し、夜は中の灯りがもれる
          totalEmissiveRadiance += diffuseColor.rgb * uNight * 1.05;
          diffuseColor.rgb = mix(vec3(0.13, 0.2, 0.25) * skT * 1.6, diffuseColor.rgb * 0.1, uNight);
        } else if (skL == ${layerOf('lamp')}.0) {
          totalEmissiveRadiance += diffuseColor.rgb * mix(0.62, 1.12, uNight);
          diffuseColor.rgb *= 0.4;
        }`);
  };
  m.customProgramCacheKey = () => `skin${see}`;
  return m;
}

// ---- 葉
const CELL: Leaf[] = ['leaf', 'needle', 'bloom', 'ivy'];
export const cellOf = (k: Leaf): [number, number] => { const i = CELL.indexOf(k); return [(i % 2) / 2, i < 2 ? 0.5 : 0]; };
let leaves: THREE.CanvasTexture | null = null;
/** 葉のかたまりの絵。広葉・松葉・花・つたの4つ */
function leafMap(): THREE.CanvasTexture {
  if (leaves) return leaves;
  // 画面のない所（検査）では、空のまま返す
  if (typeof document === 'undefined') return new THREE.CanvasTexture(null as unknown as HTMLCanvasElement);
  const c = document.createElement('canvas'), H = 256;
  c.width = c.height = H * 2;
  const g = c.getContext('2d')!;
  seed = 4242;
  const one = (k: number, f: (g: G) => void) => { g.save(); g.beginPath(); g.rect((k % 2) * H, k < 2 ? 0 : H, H, H); g.clip(); g.translate((k % 2) * H + H / 2, (k < 2 ? 0 : H) + H / 2); f(g); g.restore(); };
  const blade = (x: number, y: number, a: number, l: number, w: number, v: number) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = grey(v); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, l * 0.25, w * 0.8, l * 0.75, 0, l); g.bezierCurveTo(-w * 0.8, l * 0.75, -w, l * 0.25, 0, 0); g.fill(); g.strokeStyle = grey(v * 0.8, 0.8); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, l * 0.9); g.stroke(); g.restore(); };
  one(0, () => { for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 82; blade(Math.cos(a) * r, Math.sin(a) * r, a - 1.57 + (rnd() - 0.5) * 1.6, 34 + rnd() * 12, 10 + rnd() * 5, 165 + (i / 46) * 90); } });
  one(1, () => { for (let k = 0; k < 9; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 62, x = Math.cos(a) * r, y = Math.sin(a) * r; for (let i = 0; i < 26; i++) { const b = (i / 26) * 6.28 + rnd() * 0.2, l = 42 + rnd() * 16; g.strokeStyle = grey(150 + k * 9 + rnd() * 30); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } } });
  one(2, () => { for (let k = 0; k < 24; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 90, x = Math.cos(a) * r, y = Math.sin(a) * r, s = 12 + rnd() * 6, b = rnd() * 6, v = 205 + rnd() * 50; for (let i = 0; i < 5; i++) { g.fillStyle = grey(v); g.beginPath(); g.ellipse(x + Math.cos(b + i * 1.257) * s * 0.72, y + Math.sin(b + i * 1.257) * s * 0.72, s * 0.68, s * 0.5, b + i * 1.257, 0, 7); g.fill(); } g.fillStyle = grey(150); g.beginPath(); g.arc(x, y, s * 0.24, 0, 7); g.fill(); } });
  one(3, () => { for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 88, x = Math.cos(a) * r, y = Math.sin(a) * r, s = 13 + rnd() * 7, b = rnd() * 6; g.fillStyle = grey(160 + rnd() * 85); g.beginPath(); for (let k = 0; k < 3; k++) { const q = b + (k - 1) * 0.95; g.moveTo(x, y); g.ellipse(x + Math.cos(q) * s * 0.6, y + Math.sin(q) * s * 0.6, s * 0.72, s * 0.42, q, 0, 7); } g.fill(); } });
  // 透明な所にも葉の明るさを敷いて、ふちが黒ずまないようにする
  const d = g.getImageData(0, 0, H * 2, H * 2);
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3]! < 8) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 190; d.data[i + 3] = 1; }
  g.putImageData(d, 0, 0);
  leaves = new THREE.CanvasTexture(c);
  leaves.anisotropy = 4;
  return leaves;
}
const leafy = new Map<string, THREE.MeshLambertMaterial>();
/** 葉の素材。風でゆれる */
export function leafSkin(see = true): THREE.MeshLambertMaterial {
  const hit = leafy.get(String(see));
  if (hit) return hit;
  const m = new THREE.MeshLambertMaterial({ map: leafMap(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = SKY.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vEye;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float sw = sin(uTime * 1.1 + position.x * 1.7 + position.z * 1.3) + sin(uTime * 2.3 + position.y * 2.1);
      transformed += vec3(0.018, 0.006, 0.014) * sw * min(position.y, 2.0);`).replace('#include <project_vertex>', '#include <project_vertex>\nvEye = mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <clipping_planes_fragment>', see ? `#include <clipping_planes_fragment>
      float cell = mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 4.0) / 4.0;
      if (length(vEye) < 7.2 + cell * 2.2) discard;` : '#include <clipping_planes_fragment>')
      // 裏を向いた葉も、球の形にそった明るさのままにする
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => `leaf${see}`;
  leafy.set(String(see), m);
  return m;
}
/** 夜の足もとの明かり */
export const HAZE = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });

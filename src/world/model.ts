// 部品の並び（content/build.ts）を、1つの形にまとめる。1つ置いても描く回数は1〜3回ですむ
import * as THREE from 'three';
import { pigment, rng, type Part, type V3 } from '../content/build';
import { cellOf, HAZE, layerOf, leafSkin, repeatOf, skin, SKY } from './skin';

const PI = Math.PI;
export type P3 = readonly [number, number, number];
/** 三角形をためる所。pos・法線・模様の位置（メートル） */
class Mesh {
  pos: number[] = []; nor: number[] = []; uv: number[] = [];
  v(p: P3, n: P3, u: number, w: number) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(u, w); }
  /** 4点の面。n は点ごとの法線。表が外を向くように、必要なら回りを逆にする */
  quad(p: P3[], n: P3[], u: [number, number][]) {
    for (const t of [[0, 1, 2], [0, 2, 3]]) this.tri(t.map((i) => p[i]!), t.map((i) => n[i]!), t.map((i) => u[i]!));
  }
  tri(p: P3[], n: P3[], u: [number, number][]) {
    const [a, b, c] = p as [P3, P3, P3], x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
    const cx = y1 * z2 - z1 * y2, cy = z1 * x2 - x1 * z2, cz = x1 * y2 - y1 * x2;
    if (cx * cx + cy * cy + cz * cz < 1e-14) return;
    const m = [0, 1, 2].map((i) => n[0]![i]! + n[1]![i]! + n[2]![i]!), o = cx * m[0]! + cy * m[1]! + cz * m[2]! >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of o) this.v(p[i]!, n[i]!, u[i]![0], u[i]![1]);
  }
}

/** 角を落とした箱。広い面は細かく割って、陰をのせられるようにする */
function box(M: Mesh, [w, h, d]: V3, r: number | undefined, swap: boolean, cut: number) {
  const H = [w / 2, h / 2, d / 2], small = [...H].sort((a, b) => a - b), b = small[1]! < 0.035 ? 0 : Math.min(r ?? 0.018, small[0]! * 0.45), long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  const pt = (ax: number, s: number, u: number, a: number, v: number, c: number): P3 => { const p: [number, number, number] = [0, 0, 0]; p[ax] = s * H[ax]!; p[u] = a; p[v] = c; return p; };
  for (let ax = 0; ax < 3; ax++) {
    const [u, v] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1], hu = H[u!]! - b, hv = H[v!]! - b, nu = Math.max(1, Math.min(9, Math.ceil((hu * 2) / cut))), nv = Math.max(1, Math.min(9, Math.ceil((hv * 2) / cut)));
    // 木目は、長いほうへ流す
    const turn = swap && long === v;
    for (const s of [-1, 1]) {
      const n: [number, number, number] = [0, 0, 0];
      n[ax] = s;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a0 = -hu + (2 * hu * i) / nu, a1 = -hu + (2 * hu * (i + 1)) / nu, c0 = -hv + (2 * hv * j) / nv, c1 = -hv + (2 * hv * (j + 1)) / nv, q = [[a0, c0], [a1, c0], [a1, c1], [a0, c1]] as const;
        M.quad(q.map(([a, c]) => pt(ax, s, u!, a, v!, c)), [n, n, n, n], q.map(([a, c]) => (turn ? [c, a] : [a, c])));
      }
    }
  }
  if (!b) return;
  const at = (s: number[], ax: number): P3 => [0, 1, 2].map((i) => s[i]! * (i === ax ? H[i]! : H[i]! - b)) as unknown as P3, N = (s: number[], ax: number): P3 => [0, 1, 2].map((i) => (i === ax ? s[i]! : 0)) as unknown as P3;
  for (const [i, j, k] of [[0, 1, 2], [1, 2, 0], [0, 2, 1]] as const) for (const a of [-1, 1]) for (const c of [-1, 1]) {
    const e = (t: number) => { const s = [0, 0, 0]; s[i] = a; s[j] = c; s[k] = t; return s; }, A = e(-1), B = e(1);
    M.quad([at(A, i), at(B, i), at(B, j), at(A, j)], [N(A, i), N(B, i), N(B, j), N(A, j)], [[-H[k]!, 0], [H[k]!, 0], [H[k]!, b], [-H[k]!, b]]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; M.tri([at(s, 0), at(s, 1), at(s, 2)], [N(s, 0), N(s, 1), N(s, 2)], [[0, 0], [b, 0], [0, b]]); }
}
/** 輪かく [半径, 高さ] を回す。角ばった所は面を分け、なだらかな所はつなげる。n が 8 以下なら多角形 */
function lathe(M: Mesh, prof: number[][], n: number, flat: boolean, kx = 1, kz = 1) {
  const seg = prof.slice(1).map((q, i) => { const p = prof[i]!, dr = q[0]! - p[0]!, dy = q[1]! - p[1]!, l = Math.hypot(dr, dy) || 1; return { n: [dy / l, -dr / l] as const, l }; });
  // 外側を向くように、向きをそろえる
  let area = 0;
  prof.forEach((p, i) => { const q = prof[(i + 1) % prof.length]!; area += p[0]! * q[1]! - q[0]! * p[1]!; });
  const flip = area < 0 ? -1 : 1, big = Math.max(...prof.map((p) => p[0]!)), k = flat ? 1 / Math.cos(PI / n) : 1, off = flat ? PI / n : 0;
  const join = (i: number, j: number) => { const a = seg[i], b = seg[j]; if (!a || !b || a.n[0] * b.n[0] + a.n[1] * b.n[1] < 0.72) return (a ?? b)!.n; const x = a.n[0] + b.n[0], y = a.n[1] + b.n[1], l = Math.hypot(x, y); return [x / l, y / l] as const; };
  let run = 0;
  seg.forEach((s, i) => {
    const p = prof[i]!, q = prof[i + 1]!, n0 = join(i, i - 1), n1 = join(i, i + 1), y0 = run;
    run += s.l;
    // 高い面は、陰をのせるために割る
    const cuts = Math.max(1, Math.min(7, Math.ceil(s.l / 0.7)));
    for (let c = 0; c < cuts; c++) {
      const t0 = c / cuts, t1 = (c + 1) / cuts, at = (t: number) => [p[0]! + (q[0]! - p[0]!) * t, p[1]! + (q[1]! - p[1]!) * t] as const, nn = (t: number) => [n0[0] + (n1[0] - n0[0]) * t, n0[1] + (n1[1] - n0[1]) * t] as const;
      for (let j = 0; j < n; j++) {
        const a0 = (j / n) * 2 * PI - off, a1 = ((j + 1) / n) * 2 * PI - off, am = (a0 + a1) / 2;
        const pt = (r: readonly [number, number], a: number): P3 => [Math.sin(a) * r[0] * k * kx, r[1], Math.cos(a) * r[0] * k * kz], no = (m: readonly [number, number], a: number): P3 => { const b = flat ? am : a, x = (Math.sin(b) * m[0]) / kx, z = (Math.cos(b) * m[0]) / kz, l = Math.hypot(x, m[1], z) || 1; return [(flip * x) / l, (flip * m[1]) / l, (flip * z) / l]; };
        const A = at(t0), B = at(t1), u0 = a0 * big, u1 = a1 * big;
        M.quad([pt(A, a0), pt(A, a1), pt(B, a1), pt(B, a0)], [no(nn(t0), a0), no(nn(t0), a1), no(nn(t1), a1), no(nn(t1), a0)], [[u0, y0 + s.l * t0], [u1, y0 + s.l * t0], [u1, y0 + s.l * t1], [u0, y0 + s.l * t1]]);
      }
    }
  });
}
function tube(M: Mesh, pts: number[][], r0: number, r1: number, n: number, round = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), k = pts.length < 3 ? 1 : Math.min(16, (pts.length - 1) * 3), f = curve.computeFrenetFrames(k, false), len = curve.getLength();
  const ring = (i: number) => { const c = curve.getPointAt(i / k), u = i / k, r = (r0 + (r1 - r0) * u) * (round && u > 0.72 ? Math.sqrt(Math.max(0.01, 1 - ((u - 0.72) / 0.28) ** 2)) : 1); return Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * 2 * PI, d = f.normals[i]!.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i]!, Math.sin(a)); return { n: [d.x, d.y, d.z] as P3, p: [c.x + d.x * r, c.y + d.y * r, c.z + d.z * r] as P3 }; }); };
  let a = ring(0);
  for (let i = 0; i < k; i++) {
    const b = ring(i + 1), v0 = (i / k) * len, v1 = ((i + 1) / k) * len;
    for (let j = 0; j < n; j++) { const u0 = (j / n) * 2 * PI * r0, u1 = ((j + 1) / n) * 2 * PI * r0; M.quad([a[j]!.p, a[j + 1]!.p, b[j + 1]!.p, b[j]!.p], [a[j]!.n, a[j + 1]!.n, b[j + 1]!.n, b[j]!.n], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); }
    a = b;
  }
  for (const i of [0, k]) { const c = curve.getPointAt(i / k), t = f.tangents[i]!.clone().multiplyScalar(i ? 1 : -1), q = ring(i), N: P3 = [t.x, t.y, t.z]; for (let j = 0; j < n; j++) M.tri([[c.x, c.y, c.z], q[j]!.p, q[j + 1]!.p], [N, N, N], [[0, 0], [0.02, 0], [0, 0.02]]); }
}
/** 4点に張った布。上下のはし以外が、たるんで波うつ */
function sheet(M: Mesh, [a, b, c, d]: number[][], sag: number, ripple: number) {
  const n = sag || ripple ? 6 : 1, w = Math.hypot(b![0]! - a![0]!, b![1]! - a![1]!, b![2]! - a![2]!), h = Math.hypot(d![0]! - a![0]!, d![1]! - a![1]!, d![2]! - a![2]!);
  const V = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]), N = V(b!).sub(V(a!)).cross(V(d!).sub(V(a!))).normalize();
  const at = (s: number, t: number) => { const p = V(a!).multiplyScalar((1 - s) * (1 - t)).addScaledVector(V(b!), s * (1 - t)).addScaledVector(V(c!), s * t).addScaledVector(V(d!), (1 - s) * t); return p.addScaledVector(N, Math.sin(t * PI) * -sag + Math.sin(s * 9 + t * 3) * ripple * (0.3 + s)); };
  const g = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => at(i / n, j / n)));
  const no = (i: number, j: number): P3 => { const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(n, j + 1), v = g[i1]![j]!.clone().sub(g[i0]![j]!).cross(g[i]![j1]!.clone().sub(g[i]![j0]!)).normalize(); return [v.x, v.y, v.z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const; M.quad(q.map(([x, y]) => g[x]![y]!.toArray()), q.map(([x, y]) => no(x, y)), q.map(([x, y]) => [(x / n) * w, (y / n) * h])); }
}
/** three の形を、そのまま取りこむ */
function take(M: Mesh, g: THREE.BufferGeometry, kx = 1, ky = 1) {
  const q = g.index ? g.toNonIndexed() : g, p = q.getAttribute('position'), n = q.getAttribute('normal'), u = q.getAttribute('uv');
  for (let i = 0; i < p.count; i++) M.v([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], u ? u.getX(i) * kx : p.getX(i) + p.getZ(i), u ? u.getY(i) * ky : p.getY(i));
}
const arc = (n: number, r: number, h: number, a0: number, a1: number) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * h]; });

function shape(p: Part, i: number): Mesh {
  const M = new Mesh(), [x, y, z] = p.s, r = Math.max(x, z) / 2, n = p.n ?? Math.round(Math.max(8, Math.min(26, 9 + r * 11))), e = Math.min(0.02, y * 0.2, r * 0.3), flat = (p.n ?? 99) <= 8, kz = z / (x || 1);
  switch (p.g) {
    case 'box': box(M, p.s, p.r, p.m === 'wood' || p.m === 'board', 0.75); break;
    case 'cyl': lathe(M, [[0, -y / 2], [x / 2 - e, -y / 2], [x / 2, -y / 2 + e], [x / 2, y / 2 - e], [x / 2 - e, y / 2], [0, y / 2]], n, flat, 1, kz); break;
    case 'cup': lathe(M, [[0, -y / 2], [x * 0.36, -y / 2], [x / 2, y / 2 - e], [x / 2 - e, y / 2], [0, y / 2]], n, flat, 1, kz); break;
    case 'cone': lathe(M, [[0, -y / 2], [x / 2 - e, -y / 2], [x / 2, -y / 2 + e], [0.01, y / 2]], n, flat, 1, kz); break;
    case 'hex': lathe(M, [[0, -y / 2], [x / 2 - 0.02, -y / 2], [x / 2, -y / 2 + 0.02], [x / 2, y / 2 - 0.02], [x / 2 - 0.02, y / 2], [0, y / 2]].map(([a, b]) => [a! * 0.866, b!]), 6, true, 1, kz); break;
    case 'pyramid': lathe(M, [[0, -y / 2], [x / 2, -y / 2], [0.005, y / 2]], 4, true, 1, kz); break;
    case 'ball': lathe(M, arc(r > 0.2 ? 10 : r > 0.07 ? 6 : 4, x / 2, y / 2, -PI / 2, PI / 2), r > 0.2 ? n : r > 0.07 ? 9 : 6, false, 1, kz); break;
    case 'dome': lathe(M, [[0, 0], ...arc(9, x / 2, y / 2, 0, PI / 2)], n, flat, 1, kz); break;
    case 'lathe': lathe(M, p.p!, p.n ?? Math.round(Math.max(10, Math.min(28, 10 + Math.max(...p.p!.map((q) => q[0]!)) * 9))), flat, x, z); break;
    case 'tube': tube(M, p.p!, x, y, p.n ?? 7, p.m === 'hair'); break;
    case 'ring': take(M, new THREE.TorusGeometry(x * 0.47, p.r ?? x * 0.03, x < 0.3 ? 5 : 8, x < 0.3 ? 12 : Math.min(52, 20 + Math.round(x * 6))), x * 3, 0.1); break;
    case 'gem': take(M, new THREE.OctahedronGeometry(0.5).scale(x, y, z)); break;
    case 'prism': take(M, new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-x / 2, 0), new THREE.Vector2(x / 2, 0), new THREE.Vector2(0, y)]), { depth: z, bevelEnabled: false }).translate(0, 0, -z / 2)); break;
    case 'slab': take(M, new THREE.ExtrudeGeometry(new THREE.Shape(p.p!.map((q) => new THREE.Vector2(q[0]! * x, q[1]! * y))), { depth: z, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -z / 2)); break;
    case 'sheet': sheet(M, p.p!, x, y); break;
    case 'rock': {
      // 面を残した岩。同じ点は同じだけ動かす
      const g = new THREE.IcosahedronGeometry(0.5, p.n ?? 2), a = g.getAttribute('position');
      for (let k = 0; k < a.count; k++) { const u = a.getX(k), v = a.getY(k), w = a.getZ(k), q = 1 + 0.24 * Math.sin(u * 7 + i * 1.7) * Math.cos(w * 6 + i) + 0.14 * Math.sin(v * 11 + u * 9 + i * 2.3); a.setXYZ(k, u * q * x, Math.max(-0.5, v * q) * y, w * q * z); }
      g.deleteAttribute('uv');
      g.computeVertexNormals();
      take(M, g);
      break;
    }
    default: break;
  }
  return M;
}
const tmp = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
function matrix(p: Part): THREE.Matrix4 {
  tmp.position.set(...p.at);
  tmp.rotation.set(...(p.rot ?? [0, 0, 0]));
  tmp.scale.setScalar(1);
  tmp.updateMatrix();
  const m = tmp.matrix.clone();
  for (const [x, y, z, ry, k] of p.t ?? []) m.premultiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, ry), new THREE.Vector3(k, k, k)));
  return m;
}
const CELL = 0.2, key = (x: number, y: number, z: number) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;
/** 物のすき間・軒下・地面ぎわの陰。形を小さなマスに分け、まわりがどれだけふさがっているかを数える */
function occlude(pos: Float32Array, nor: Float32Array, col: Float32Array, ground: boolean) {
  const full = new Set<number>(), n = pos.length / 3;
  for (let i = 0; i < n; i += 3) {
    const a = i * 3, L = Math.max(Math.hypot(pos[a + 3]! - pos[a]!, pos[a + 4]! - pos[a + 1]!, pos[a + 5]! - pos[a + 2]!), Math.hypot(pos[a + 6]! - pos[a]!, pos[a + 7]! - pos[a + 1]!, pos[a + 8]! - pos[a + 2]!)), k = Math.max(1, Math.min(8, Math.ceil(L / CELL)));
    for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const p = u / k, q = v / k, w = 1 - p - q; full.add(key(pos[a]! * w + pos[a + 3]! * p + pos[a + 6]! * q, pos[a + 1]! * w + pos[a + 4]! * p + pos[a + 7]! * q, pos[a + 2]! * w + pos[a + 5]! * p + pos[a + 8]! * q)); }
  }
  for (let i = 0; i < n; i++) {
    const a = i * 3, x = pos[a]!, y = pos[a + 1]!, z = pos[a + 2]!, X = nor[a]!, Y = nor[a + 1]!, Z = nor[a + 2]!, side = Math.abs(Y) < 0.9 ? [Z, 0, -X] : [1, 0, 0], other = [Y * side[2]! - Z * side[1]!, Z * side[0]! - X * side[2]!, X * side[1]! - Y * side[0]!];
    let hit = 0, all = 0;
    for (const [s, t] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]] as const) {
      const dx = X + side[0]! * s + other[0]! * t, dy = Y + side[1]! * s + other[1]! * t, dz = Z + side[2]! * s + other[2]! * t, l = Math.hypot(dx, dy, dz);
      for (const [d, w] of [[0.34, 1], [0.62, 0.7], [1, 0.4]] as const) {
        all += w;
        const py = y + (dy / l) * d;
        if ((ground && py < 0) || full.has(key(x + (dx / l) * d, py, z + (dz / l) * d))) { hit += w; break; }
      }
    }
    const k = 1 - Math.min(0.62, (hit / all) * 0.78);
    // 陰は、少し青くしずませる
    col[a]! *= k; col[a + 1]! *= k * 0.4 + 0.6 * Math.pow(k, 0.92); col[a + 2]! *= Math.pow(k, 0.82);
  }
}
const col = new THREE.Color(), v3 = new THREE.Vector3();
function solid(parts: Part[], ground: boolean): THREE.BufferGeometry | null {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], lay: number[] = [], tone: number[] = [], at = rng(parts.length + 3);
  parts.forEach((p, i) => {
    const M = shape(p, i), m = matrix(p), nm = new THREE.Matrix3().getNormalMatrix(m), mat = p.glow ? 'lamp' : p.m ?? 'plain', k = 1 / repeatOf(mat), L = layerOf(mat), jit = 0.96 + at() * 0.08, ou = at(), ov = mat === 'plank' || mat === 'tile' || mat === 'brick' || mat === 'shingle' ? 0 : at();
    col.set(pigment(p.c)).multiplyScalar(p.glow ? 1 : jit);
    for (let q = 0; q < M.pos.length; q += 3) {
      v3.set(M.pos[q]!, M.pos[q + 1]!, M.pos[q + 2]!).applyMatrix4(m); pos.push(v3.x, v3.y, v3.z);
      v3.set(M.nor[q]!, M.nor[q + 1]!, M.nor[q + 2]!).applyMatrix3(nm).normalize(); nor.push(v3.x, v3.y, v3.z);
      const w = (q / 3) * 2, U = M.uv[w]! * k, V = M.uv[w + 1]! * k;
      // 縦張りの板は、模様を寝かせる
      if (p.m === 'board' && p.g !== 'box') uv.push(V + ou, U); else uv.push(U + ou, V + ov);
      lay.push(L);
      tone.push(col.r, col.g, col.b);
    }
  });
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry(), P = new Float32Array(pos), N = new Float32Array(nor), C = new Float32Array(tone);
  occlude(P, N, C, ground);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('muv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('layer', new THREE.BufferAttribute(new Float32Array(lay), 1));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}
/** 葉のかたまり。小さな葉の束をたくさん、丸い形の表面に散らす */
function foliage(parts: Part[]): THREE.BufferGeometry | null {
  if (!parts.length) return null;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], tone: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3();
  parts.forEach((p, i) => {
    const f = rng(i * 31 + parts.length * 7 + 5), m = matrix(p), nm = new THREE.Matrix3().getNormalMatrix(m), [w, h, l] = p.s, size = Math.cbrt(w * h * l), kind = p.leaf ?? 'leaf', card = Math.max(0.16, Math.min(0.92, (kind === 'needle' ? 0.62 : 0.52) * Math.pow(size, 0.75))), n = p.n ?? Math.round(Math.min(120, 14 + (size * size * 15) / (card * 1.6))), [cu, cv] = cellOf(kind);
    col.set(pigment(p.c));
    for (let k = 0; k < n; k++) {
      // むらなく散るように、らせんに並べて少しずらす
      const y = 1 - ((k + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), t = k * 2.39996 + f() * 0.7;
      d.set(Math.cos(t) * r, y, Math.sin(t) * r);
      const rad = 0.72 + f() * 0.34, c = card * (0.8 + f() * 0.45), o = [(d.x * w * rad) / 2, (d.y * h * rad) / 2, (d.z * l * rad) / 2] as const;
      a.set(f() - 0.5, f() - 0.5, f() - 0.5).addScaledVector(d, 0.9).normalize();
      b.set(f() - 0.5, f() - 0.5, f() - 0.5).cross(a).normalize().multiplyScalar(c / 2);
      const e = a.clone().cross(b), v = (0.74 + 0.3 * (d.y * 0.5 + 0.5)) * (0.86 + f() * 0.26), warm = 0.96 + f() * 0.1;
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, u]) => [o[0] + b.x * s! + e.x * u!, o[1] + b.y * s! + e.y * u!, o[2] + b.z * s! + e.z * u!, cu + (s! > 0 ? 0.5 : 0), cv + (u! > 0 ? 0.5 : 0)]);
      for (const j of [0, 1, 2, 0, 2, 3]) {
        const s = P[j]!;
        q.set(s[0]!, s[1]!, s[2]!).applyMatrix4(m); pos.push(q.x, q.y, q.z);
        q.set(d.x, d.y * 0.85 + 0.25, d.z).applyMatrix3(nm).normalize(); nor.push(q.x, q.y, q.z);
        uv.push(s[3]!, s[4]!);
        tone.push(col.r * v * warm, col.g * v, col.b * v * (2 - warm) * 0.98);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [n, v, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', tone, 3]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), k));
  return g;
}
/** 夜の足もとの明かり。まん中が明るく、ふちで消える円 */
function haze(parts: Part[]): THREE.BufferGeometry | null {
  if (!parts.length) return null;
  const pos: number[] = [], tone: number[] = [];
  for (const p of parts) {
    const m = matrix(p);
    col.set(p.c).multiplyScalar(0.34);
    const pt = (r: number, a: number, k: number) => { v3.set(Math.sin(a) * r * p.s[0], 0, Math.cos(a) * r * p.s[2]).applyMatrix4(m); pos.push(v3.x, v3.y, v3.z); tone.push(col.r * k, col.g * k, col.b * k); };
    const R = [[0, 1], [0.3, 0.72], [0.62, 0.24], [1, 0]] as const;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI; for (let j = 0; j < 3; j++) { const [r0, k0] = R[j]!, [r1, k1] = R[j + 1]!; pt(r0, a, k0); pt(r1, a, k1); pt(r1, b, k1); pt(r0, a, k0); pt(r1, b, k1); pt(r0, b, k0); } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tone), 3));
  return g;
}
export interface Model { solid: THREE.BufferGeometry | null; leaf: THREE.BufferGeometry | null; haze: THREE.BufferGeometry | null }
const cache = new Map<string, Model>();
/** ground は、地面（y = 0）ぎわを暗くするか */
export function model(id: string, parts: () => Part[], ground = true): Model {
  let m = cache.get(id);
  if (!m) {
    const ps = parts();
    m = { solid: solid(ps.filter((p) => p.g !== 'leaf' && p.g !== 'pool'), ground), leaf: foliage(ps.filter((p) => p.g === 'leaf')), haze: haze(ps.filter((p) => p.g === 'pool')) };
    // 建物の色を何度も変えると増えるので、古いものから手放す
    if (cache.size > 500) {
      const [k, old] = cache.entries().next().value!;
      cache.delete(k);
      for (const g of [old.solid, old.leaf, old.haze]) g?.dispose();
    }
    cache.set(id, m);
  }
  return m;
}
export const SOLID = skin({ see: true, side: THREE.DoubleSide });
/** 手にとって見る物・人の服など、透かさないもの */
export const FIRM = skin({ side: THREE.DoubleSide });
export const LEAVES = leafSkin();

/** 一覧に出す小さな絵。はじめて見せるときに1枚だけ描いて、使いまわす */
const pics = new Map<string, string>();
let studio: { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; a: THREE.Mesh; b: THREE.Mesh } | null = null;
/** 決まった向きから描くときの、絵の大きさとカメラ。add は形のほかに足すもの（顔など） */
export interface View { size: [number, number]; look: P3; eye: P3; fov: number; add?: () => THREE.Object3D }
export function picture(id: string, parts: () => Part[], view?: View): string {
  const hit = pics.get(id);
  if (hit !== undefined) return hit;
  let url = '';
  const night = SKY.night.value;
  try {
    if (!studio) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100), sun = new THREE.DirectionalLight('#fff0d6', 2.5);
      sun.position.set(6, 8, 5);
      const a = new THREE.Mesh(undefined, skin({ side: THREE.DoubleSide })), b = new THREE.Mesh(undefined, leafSkin(false));
      scene.add(new THREE.HemisphereLight('#dfeaf2', '#a8947a', 1.7), sun, a, b);
      studio = { r, scene, cam, a, b };
    }
    SKY.night.value = 0.55;
    const m = model(id, parts), { r, scene, cam, a, b } = studio, bounds = new THREE.Box3();
    for (const [mesh, g] of [[a, m.solid], [b, m.leaf]] as const) {
      mesh.visible = !!g;
      if (!g) continue;
      mesh.geometry = g;
      g.computeBoundingBox();
      bounds.union(g.boundingBox!);
    }
    const s = bounds.getBoundingSphere(new THREE.Sphere()), d = (s.radius / Math.sin((13 * PI) / 180)) * 0.92;
    cam.position.set(s.center.x + d * 0.42, s.center.y + d * 0.36, s.center.z + d * 0.83);
    cam.fov = view?.fov ?? 26;
    cam.aspect = view ? view.size[0] / view.size[1] : 1;
    if (view) cam.position.set(...view.eye);
    cam.lookAt(view ? new THREE.Vector3(...view.look) : s.center);
    cam.updateProjectionMatrix();
    r.setSize(...(view?.size ?? [184, 184] as [number, number]), false);
    const more = view?.add?.();
    if (more) scene.add(more);
    r.render(scene, cam);
    if (more) scene.remove(more);
    url = r.domElement.toDataURL();
  } catch {
    // 絵が描けない端末では、名前だけを出す
  }
  SKY.night.value = night;
  pics.set(id, url);
  return url;
}
export { HAZE };

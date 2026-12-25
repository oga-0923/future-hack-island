// 部品の並び（content/goods.ts）を、1つの形にまとめる。1つ置いても描く回数は1〜2回ですむ
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Part } from '../content/goods';
import { gradient } from './parts';

const HALF = Math.PI / 2;
function make(g: Part['g']): THREE.BufferGeometry {
  switch (g) {
    case 'box': return new THREE.BoxGeometry(1, 1, 1);
    case 'ball': return new THREE.SphereGeometry(0.5, 18, 12);
    case 'cyl': return new THREE.CylinderGeometry(0.5, 0.5, 1, 22);
    case 'cup': return new THREE.CylinderGeometry(0.5, 0.36, 1, 22);
    case 'cone': return new THREE.CylinderGeometry(0.02, 0.5, 1, 22);
    case 'pyramid': return new THREE.CylinderGeometry(0.02, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
    case 'hex': return new THREE.CylinderGeometry(0.5, 0.5, 1, 6).rotateY(Math.PI / 6);
    case 'dome': return new THREE.SphereGeometry(0.5, 24, 10, 0, Math.PI * 2, 0, HALF);
    case 'ring': return new THREE.TorusGeometry(0.47, 0.03, 8, 32);
    case 'gem': return new THREE.OctahedronGeometry(0.5);
    case 'prism': {
      const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
      return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
    }
  }
}
const base = new Map<Part['g'], THREE.BufferGeometry>();
function shape(g: Part['g']): THREE.BufferGeometry {
  let b = base.get(g);
  if (!b) {
    const m = make(g);
    b = m.index ? m.toNonIndexed() : m;
    // 平らな面をはっきり見せる形
    if (g === 'hex' || g === 'pyramid') b.computeVertexNormals();
    b.deleteAttribute('uv');
    base.set(g, b);
  }
  return b;
}
function join(parts: Part[]): THREE.BufferGeometry | null {
  if (!parts.length) return null;
  const o = new THREE.Object3D(), col = new THREE.Color();
  return mergeGeometries(parts.map((p) => {
    o.position.set(...p.at);
    o.rotation.set(...(p.rot ?? [0, 0, 0]));
    o.scale.set(...p.s);
    o.updateMatrix();
    const g = shape(p.g).clone().applyMatrix4(o.matrix), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    col.set(p.c);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }));
}
export interface Model { solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null }
const cache = new Map<string, Model>();
export function model(key: string, parts: () => Part[]): Model {
  let m = cache.get(key);
  if (!m) {
    const ps = parts();
    m = { solid: join(ps.filter((p) => !p.glow)), glow: join(ps.filter((p) => p.glow)) };
    // 建物の色を何度も変えると増えるので、古いものから手放す
    if (cache.size > 400) {
      const [k, old] = cache.entries().next().value!;
      cache.delete(k);
      old.solid?.dispose();
      old.glow?.dispose();
    }
    cache.set(key, m);
  }
  return m;
}
const see = (m: THREE.Material) => {
  // カメラのすぐ前に来たところは網目に透かして、主人公をかくさない
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float cell = mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 4.0) / 4.0;
      if (length(vEye) < 7.4 + cell * 2.2) discard;`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <project_vertex>', '#include <project_vertex>\nvEye = mvPosition.xyz;');
  };
  return m;
};
const solidOf = () => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient(), side: THREE.DoubleSide });
export const SOLID = see(solidOf());
export const GLOW = see(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));

/** 一覧に出す小さな絵。はじめて見せるときに1枚だけ描いて、使いまわす */
const pics = new Map<string, string>();
let studio: { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; a: THREE.Mesh; b: THREE.Mesh } | null = null;
export function picture(key: string, parts: () => Part[]): string {
  const hit = pics.get(key);
  if (hit !== undefined) return hit;
  let url = '';
  try {
    if (!studio) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(144, 144, false);
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100), sun = new THREE.DirectionalLight('#fff3dc', 1.9);
      sun.position.set(4, 7, 6);
      const a = new THREE.Mesh(undefined, solidOf()), b = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ vertexColors: true }));
      scene.add(new THREE.HemisphereLight('#e8f6ff', '#c9b892', 1.25), sun, a, b);
      studio = { r, scene, cam, a, b };
    }
    const m = model(key, parts), { r, scene, cam, a, b } = studio, bounds = new THREE.Box3();
    for (const [mesh, g] of [[a, m.solid], [b, m.glow]] as const) {
      mesh.visible = !!g;
      if (!g) continue;
      mesh.geometry = g;
      g.computeBoundingBox();
      bounds.union(g.boundingBox!);
    }
    const s = bounds.getBoundingSphere(new THREE.Sphere()), d = (s.radius / Math.sin((13 * Math.PI) / 180)) * 0.98;
    cam.position.set(s.center.x + d * 0.42, s.center.y + d * 0.42, s.center.z + d * 0.8);
    cam.lookAt(s.center);
    r.render(scene, cam);
    url = r.domElement.toDataURL();
  } catch {
    // 絵が描けない端末では、名前だけを出す
  }
  pics.set(key, url);
  return url;
}

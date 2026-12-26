// 島とマイタウンをつなぐ橋。かかる前は、海の中に土台だけが見えている
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CEDAR, CHAR, cyl, IRON, iron, knob, lantern_, OAK, PATINA, pool, post, put, ring, rock, rod, ROPE, shade, tube, wood, type Part } from '../content/build';
import { hasBridge, useGame } from '../store';
import { control } from './control';
import { ashore, BRIDGE, deckY, route, TOWN_Z } from './layout';
import { model, SOLID } from './model';
import { Build } from './parts';

/** 地面をさして歩く。向こう岸なら、橋を通る */
export function stroll(x: number, z: number): void {
  const g = useGame.getState(), o = g.where === 'town' ? TOWN_Z : 0;
  const linked = g.where !== 'home' && !g.guest && hasBridge(g.save);
  if (!linked) return control.walkTo(x, z);
  const to = ashore(x, z + o), via = route(control.pos.z + o, to[1]);
  control.walkTo(to[0], to[1] - o, undefined, via.map(([a, b]) => [a, b - o]));
}
const FROM = 24.7, TO = BRIDGE.b - 1.2;
/** 島の側から順に並べる。先頭から少しずつ描くと、板が1枚ずつかかっていく */
function deck(): Part[] {
  const out: Part[] = [], n = 26, step = (TO - FROM) / n;
  for (let i = 0; i < n; i++) {
    const z = FROM + step * (i + 0.5), y = deckY(z), tilt = -Math.atan2(deckY(z + 0.2) - deckY(z - 0.2), 0.4), c = shade(OAK, 0.88 + ((i * 7) % 5) * 0.06);
    for (const x of [-0.95, 0.95]) out.push(wood(CHAR, [0.18, 0.22, step * 1.1], [x, y - 0.2, z], [tilt, 0, 0]));
    // 1マスに、幅のちがう板を2枚。長さも少しずつちがう
    for (const [d, w] of [[-0.25, 0.46], [0.25, 0.47]] as const) out.push(wood(d < 0 ? c : shade(c, 1.07), [2.62 + ((i * 5 + (d > 0 ? 3 : 0)) % 4) * 0.035, 0.085, step * w], [0, y - 0.05, z + d * step], [tilt, 0, 0]));
    for (const x of [-0.95, 0.95]) out.push(knob(IRON, [0.05, 0.03, 0.05], [x, y - 0.005, z - step * 0.25]));
    for (const x of [-1.28, 1.28]) {
      if (i % 3 === 0) out.push(wood(CEDAR, [0.13, 1.3, 0.13], [x, y + 0.35, z]), { g: 'pyramid', m: 'metal', c: PATINA, s: [0.18, 0.09, 0.18], at: [x, y + 1.04, z] }, iron(IRON, [0.15, 0.05, 0.15], [x, y + 0.12, z]), ring(ROPE, [0.2, 0.2, 1], [x, y + 0.82, z], [Math.PI / 2, 0, 0], { r: 0.026, m: 'rope' }));
      // 太い綱の手すり。柱と柱の間でたるむ
      const sag = (k: number) => [0, 0.09, 0.09, 0][k]!, k = i % 3;
      if (i < n - 1) for (const [h, r] of [[0.82, 0.03], [0.44, 0.022]] as const) out.push(tube(ROPE, [[x, y + h - sag(k), z], [x, (y + deckY(z + step)) / 2 + h - (sag(k) + sag(k + 1)) / 2, z + step / 2], [x, deckY(z + step) + h - sag(k + 1), z + step]], r, r, 'rope', 6));
    }
  }
  return out;
}
const piles = (): Part[] => [27.4, 30.2, 33].flatMap((z) => [
  ...[-0.95, 0.95].flatMap((x) => [post('#6d5a48', [0.3, 2.6, 0.3], [x, -1.15, z]), cyl('#55633f', [0.33, 0.34, 0.33], [x, -0.62, z], undefined, { m: 'bark' }), iron(IRON, [0.33, 0.06, 0.33], [x, -0.12, z]), rock('#8f897e', [0.95, 0.5, 0.85], [x * 1.1, -0.86, z + 0.15])]),
  wood('#6d5a48', [2.5, 0.2, 0.24], [0, 0.03, z]), rod('#6d5a48', [0.09, 2.1, 0.09], [0, -0.42, z + 0.05], [0, 0, 1.2]),
]);
const lights = (): Part[] => [FROM + 0.2, (FROM + TO) / 2, TO - 0.2].flatMap((z) => [-1.28, 1.28].flatMap((x) => [wood(CEDAR, [0.15, 2, 0.15], [x, deckY(z) + 0.7, z]), tube(IRON, [[x, deckY(z) + 1.6, z], [x * 0.94, deckY(z) + 1.75, z], [x * 0.84, deckY(z) + 1.66, z]], 0.018), ...put(lantern_(undefined, 0.62), x * 0.84, deckY(z) + 1.24, z), pool('#ffc77a', 1.15, [x * 0.3, deckY(z) + 0.05, z])]));

export function Bridge() {
  const on = useGame((s) => hasBridge(s.save) && (s.save.bridge || s.panel?.kind === 'bridge'));
  const floor = useRef<THREE.Mesh>(null), lamp = useRef<THREE.Group>(null);
  const [d, p] = useMemo(() => [model('bridge|deck', deck).solid!, model('bridge|piles', piles).solid!], []);
  useFrame(() => {
    const total = d.getAttribute('position').count;
    d.setDrawRange(0, Math.floor((total * control.built) / 3) * 3);
    if (floor.current) floor.current.visible = on && control.built > 0;
    if (lamp.current) lamp.current.visible = on && control.built >= 1;
  });
  return (
    <group onClick={(e) => {
      const g = useGame.getState();
      if (e.delta > 8 || g.panel || !hasBridge(g.save)) return;
      e.stopPropagation();
      stroll(Math.max(-1, Math.min(1, e.point.x)), e.point.z);
    }}>
      <mesh geometry={p} material={SOLID} castShadow receiveShadow />
      <mesh ref={floor} visible={false} geometry={d} material={SOLID} castShadow receiveShadow />
      <group ref={lamp} visible={false}><Build id="bridge|lights" parts={lights} ground={false} /></group>
    </group>
  );
}

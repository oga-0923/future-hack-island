// 島とマイタウンをつなぐ橋。かかる前は、海の中に土台だけが見えている
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Part } from '../content/goods';
import { hasBridge, useGame } from '../store';
import { control } from './control';
import { ashore, BRIDGE, deckY, route, TOWN_Z } from './layout';
import { GLOW, model, SOLID } from './model';

/** 地面をさして歩く。向こう岸なら、橋を通る */
export function stroll(x: number, z: number): void {
  const g = useGame.getState(), o = g.where === 'town' ? TOWN_Z : 0;
  const linked = g.where !== 'home' && !g.guest && hasBridge(g.save);
  if (!linked) return control.walkTo(x, z);
  const to = ashore(x, z + o), via = route(control.pos.z + o, to[1]);
  control.walkTo(to[0], to[1] - o, undefined, via.map(([a, b]) => [a, b - o]));
}
const FROM = 24.7, TO = BRIDGE.b - 1.2;
const part = (g: Part['g'], c: string, s: Part['s'], at: Part['at'], rot?: Part['rot'], glow?: boolean): Part => ({ g, c, s, at, rot, glow });
/** 島の側から順に並べる。先頭から少しずつ描くと、板が1枚ずつかかっていく */
function deck(): Part[] {
  const out: Part[] = [], n = 26, step = (TO - FROM) / n;
  for (let i = 0; i < n; i++) {
    const z = FROM + step * (i + 0.5), y = deckY(z), tilt = -Math.atan2(deckY(z + 0.2) - deckY(z - 0.2), 0.4);
    out.push(part('box', i % 2 ? '#c98d50' : '#b9824d', [2.6, 0.14, step * 0.93], [0, y - 0.03, z], [tilt, 0, 0]));
    for (const x of [-1.32, 1.32]) {
      out.push(part('box', '#f6f3ea', [0.1, 0.1, step * 1.12], [x, y + 0.95, z], [tilt, 0, 0]));
      if (i % 3 === 0) out.push(part('cyl', '#7d5636', [0.16, 1.1, 0.16], [x, y + 0.45, z]));
    }
  }
  return out;
}
const piles = (): Part[] => [27.4, 30.2, 33].flatMap((z) => [-1.1, 1.1].flatMap((x) => [part('cyl', '#8d97a3', [0.44, 1.5, 0.44], [x, -0.75, z]), part('cyl', '#cfc9bc', [0.56, 0.16, 0.56], [x, -0.04, z])]));
const lights = (): Part[] => [FROM + 0.2, (FROM + TO) / 2, TO - 0.2].flatMap((z) => [-1.32, 1.32].map((x) => part('ball', '#ffe29a', [0.36, 0.42, 0.36], [x, deckY(z) + 1.28, z], undefined, true)));

export function Bridge() {
  const on = useGame((s) => hasBridge(s.save) && (s.save.bridge || s.panel?.kind === 'bridge'));
  const floor = useRef<THREE.Mesh>(null), lamp = useRef<THREE.Mesh>(null);
  const [d, p, l] = useMemo(() => [model('bridge|deck', deck).solid!, model('bridge|piles', piles).solid!, model('bridge|lights', lights).glow!], []);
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
      <mesh ref={lamp} visible={false} geometry={l} material={GLOW} />
    </group>
  );
}

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GUIDE, PLACES } from '../content/places';
import { problem, setsOf } from '../content/sets';
import type { Phase } from '../content/types';
import { dueList } from '../engine/review';
import { hasBridge, townOf, useGame, type Panel, type PlaceId } from '../store';
import { around, ball, barrel, box, BRASS, CHAR, crate, cyl, four, GRANITE, IRON, iron, lamp, mix, OAK, PATINA, pool, post, put, ring, rng, rock, rod, ROPE, row, shade, tube, turn, wood, type Part } from '../content/build';
import { Bridge, stroll } from './bridge';
import { BUSH, Dome, FAR, Land, Many, ROCK, Sea, Sward, TREES, type Air } from './ground';
import { SKY } from './skin';
import { DEVICES } from './devices';
import { control } from './control';
import { AREA, CENTER, deckY, onBridge, RADIUS, resolve, scatter, STAND, TOWN_Z, type Spot } from './layout';
import { ECHO_AT, Echoes, Fireworks, Lamps, Landmark, Plaza } from './landmarks';
import { Build, Label, toon } from './parts';
import { Person } from './person';
import { Boat, Home, Pan, Shot, Town, townCamera, useTownDoor } from './town';
import { walk } from '../engine/town';

export type Time = 'day' | 'evening' | 'night';
const AIR: Record<Time, Air & { sunI: number; sunC: string; hemi: string; floor: string; hemiI: number; at: [number, number, number] }> = {
  day: { top: '#5b93b8', low: '#cfe0dd', sun: '#fff8ea', shallow: '#8dc3b4', mid: '#4b93a0', deep: '#2b6480', night: 0, sunC: '#fff0d4', sunI: 2.75, hemi: '#d3e4ee', floor: '#a3946f', hemiI: 1.35, at: [11, 17, 8] },
  evening: { top: '#6d7fa3', low: '#f0b98a', sun: '#ffe0b4', shallow: '#c0a88a', mid: '#6d7f8f', deep: '#3d5570', night: 0.55, sunC: '#ffb36e', sunI: 2.7, hemi: '#cdbfd0', floor: '#99795f', hemiI: 1.15, at: [15, 9, 7] },
  night: { top: '#131d38', low: '#33466b', sun: '#93a6c8', shallow: '#436f85', mid: '#24476a', deep: '#142a4a', night: 1, sunC: '#b4c8ee', sunI: 1.5, hemi: '#8b9dca', floor: '#5d5862', hemiI: 1.7, at: [-9, 17, 10] },
};

/** 1つの場所に寄って見る画面なら、その場所 */
const FOCUS = (p: Panel | null): PlaceId | null => (p && (p.kind === 'lab' || p.kind === 'phaseup' || (p.kind === 'run' && p.step)) ? p.place : null);

const inland = ([x, z]: [number, number, number], d: number) => Math.hypot(x - CENTER[0], z - CENTER[1]) < RADIUS - d;
/** 岸辺の岩と、浜に上がったもの */
const shore = (): Part[] => {
  const f = rng(77), out: Part[] = [];
  for (let i = 0; i < 46; i++) {
    const a = f() * Math.PI * 2, r = RADIUS + 1.2 + f() * 2.6, x = CENTER[0] + Math.cos(a) * r, z = CENTER[1] + Math.sin(a) * r, k = 0.35 + f() * f() * 1.5;
    if (Math.abs(x) < 4 && z > 0) continue;
    out.push(rock(shade('#958e82', 0.85 + f() * 0.25), [k * 1.2, k * 0.85, k], [x, -0.55, z], [f() * 0.4, f() * 6, 0]));
    if (k > 0.9) out.push(rock('#8b8478', [k * 0.5, k * 0.4, k * 0.5], [x + k * 0.7, -0.6, z + 0.3], [0, f() * 6, 0]));
  }
  // 流木・浮き・つぶれた木箱
  out.push(tube('#b5a68f', [[-9, -0.3, 19.6], [-8.2, -0.12, 19.9], [-7.2, -0.28, 19.5]], 0.13, 0.05, 'bark', 7), tube('#b5a68f', [[-8.2, -0.14, 19.9], [-8, 0.12, 20.3]], 0.05, 0.02, 'bark', 5), ...put(crate(0.7, 0.5, 0.5), 7.2, -0.42, 19, 0.7), ...put(barrel(), 8.2, -0.36, 18.6, 0.2, 0.9));
  for (const [x, z, c] of [[8.9, 19.2, '#b8523f'], [9.2, 18.8, '#d2a03d'], [-6.2, 20.2, '#b8523f']] as const) out.push(ball(c, [0.36, 0.36, 0.36], [x, -0.3, z]), ring(ROPE, [0.39, 0.39, 1], [x, -0.3, z], [0.4, x, 0], { r: 0.014, m: 'rope' }));
  return out;
};
const pier = (): Part[] => [
  ...row(17, 18.8, 24.4, (z, i) => wood(shade(OAK, 0.86 + ((i * 7) % 5) * 0.06), [2.66 + ((i * 3) % 4) * 0.03, 0.08, 0.31], [0, 0.02, z])),
  ...[-0.95, 0.95].map((x) => wood(CHAR, [0.18, 0.2, 5.8], [x, -0.12, 21.6])),
  ...[-1.2, 1.2].flatMap((x) => [19.4, 21.6, 23.8].flatMap((z) => [post('#6d5a48', [0.24, 2.4, 0.24], [x, -0.55, z]), cyl('#55633f', [0.27, 0.26, 0.27], [x, -0.66, z], undefined, { m: 'bark' }), iron(PATINA, [0.27, 0.05, 0.27], [x, 0.66, z]), ...row(3, 0.3, 0.42, (y) => ring(ROPE, [0.31, 0.31, 1], [x, y, z], [Math.PI / 2, 0, 0], { r: 0.028, m: 'rope' }))])),
  // 係船柱・巻いた綱・荷
  turn(IRON, [[0, 0], [0.16, 0], [0.12, 0.06], [0.09, 0.22], [0.17, 0.3], [0.17, 0.35], [0, 0.38]], [-0.98, 0.06, 20.5], 'metal', 14), ...row(4, 0.08, 0.2, (y, i) => ring(ROPE, [0.52 - i * 0.03, 0.52 - i * 0.03, 1], [-0.9, y, 22.7], [Math.PI / 2, 0, 0], { r: 0.035, m: 'rope' })), ...put(crate(0.5, 0.42, 0.42), 0.95, 0.06, 20.4, 0.15),
];
/** 広場のまん中。海図を刻んだ石の台に、天球儀がのる。5本の柱の灯りは、直した場所の色 */
const monument = (): Part[] => [
  turn(GRANITE, [[0, 0], [2, 0], [2, 0.14], [1.93, 0.18], [1.72, 0.18], [1.72, 0.36], [1.66, 0.4], [0, 0.4]], [0, 0, 0], 'stone', 40), ring(BRASS, [3.36, 3.36, 1], [0, 0.4, 0], [Math.PI / 2, 0, 0], { r: 0.022 }),
  ...around(16, 1.44, (x, z, i, a) => box(BRASS, [0.03, 0.012, i % 4 ? 0.2 : 0.42], [x, 0.405, z], [0, a, 0], { m: 'metal' })),
  turn('#cfc6b4', [[0, 0.4], [0.5, 0.4], [0.5, 0.48], [0.3, 0.56], [0.2, 0.7], [0.18, 0.86], [0.3, 0.96], [0.3, 1.02], [0, 1.02]], [0, 0, 0], 'plaster', 22),
  ...PLACES.flatMap((_, i) => { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; return put([box(GRANITE, [0.4, 0.16, 0.4], [0, 0.46, 0], undefined, { m: 'stone' }), turn('#d8cfbc', [[0, 0.54], [0.14, 0.54], [0.11, 0.62], [0.09, 1.5], [0.13, 1.56], [0.15, 1.62], [0, 1.62]], [0, 0, 0], 'plaster', 12), turn(PATINA, [[0, 1.62], [0.17, 1.62], [0.17, 1.67], [0, 1.67]], [0, 0, 0], 'metal', 8), ...four(0.12, 0.12, (x, z) => rod(PATINA, [0.022, 0.32, 0.022], [x, 1.83, z])), turn(PATINA, [[0, 1.98], [0.22, 1.98], [0.12, 2.08], [0.03, 2.12], [0.03, 2.2], [0, 2.2]], [0, 0, 0], 'metal', 8)], Math.cos(a) * 1.42, 0, Math.sin(a) * 1.42, -a); }),
];
const GRASS = ['#8b9d5e', '#a3a868', '#6f8850'];
function Ground({ onWalk }: { onWalk: (x: number, z: number) => void }) {
  const save = useGame((s) => s.save), quality = save.settings.quality;
  const labOn = useGame((s) => FOCUS(s.panel) !== null);
  const g = useMemo(() => {
    const trees = scatter(58, 91, 3.2).filter((t) => inland(t, 3));
    // 装置を見るとき、手前で視界をふさぐ木はかくす
    const blocks = ([x, z]: [number, number, number]) => Object.values(AREA).some(([ax, az]) => Math.abs(x - ax) < 9 && z > az && z < az + 24);
    return { trees: [trees.filter((t) => !blocks(t)), trees.filter(blocks)], flowers: scatter(210, 407, 1.6), grass: scatter(quality === 'high' ? 3400 : 900, 733, 1.7), bushes: scatter(46, 219, 2.4), rocks: scatter(26, 611, 2.2) };
  }, [quality]);
  const kinds = ['camphor', 'pine', 'young'] as const;
  return (
    <group>
      <Land shore="isle" onClick={(e) => { if (e.delta < 8 && !useGame.getState().panel) { e.stopPropagation(); onWalk(e.point.x, e.point.z); } }} />
      <Build id="isle|shore" parts={shore} ground={false} />
      <Build id="isle|pier" parts={pier} ground={false} />
      <group position={[0, 0, -3]}>
        <Build id="isle|monument" parts={monument} />
        {PLACES.map((s, i) => { const a = (i / 5) * Math.PI * 2 + Math.PI / 2, on = !!save.booted[s.id]; return <Build key={s.id} id={`isle|lit|${s.id}|${on}`} ground={false} parts={() => (on ? [lamp('cyl', mix(s.color, '#ffffff', 0.35), [0.17, 0.28, 0.17], [Math.cos(a) * 1.42, 1.83, Math.sin(a) * 1.42]), pool(s.color, 1.1, [Math.cos(a) * 1.6, 0.42, Math.sin(a) * 1.6])] : [cyl('#7f898c', [0.17, 0.28, 0.17], [Math.cos(a) * 1.42, 1.83, Math.sin(a) * 1.42], undefined, { m: 'glass' })])} />; })}
        <Core on={PLACES.every((p) => save.booted[p.id])} />
      </group>
      {g.trees.map((ts, i) => <group key={i} visible={i === 0 || !labOn}>{kinds.map((k, j) => <Many key={k} id={`tree|${k}`} parts={TREES[k]} items={ts.filter((_, n) => [0, 1, 0, 2, 1][n % 5] === j)} size={1.12} />)}</group>)}
      <Many id="bush" parts={BUSH} items={g.bushes} vary={0.6} tone={0.18} />
      <Many id="rock" parts={ROCK} items={g.rocks} vary={0.9} />
      {GRASS.map((c, i) => <Sward key={c} color={c} items={useThird(g.grass, i)} />)}
      {['#ece6d6', '#d9b04c', '#b9849a'].map((c, i) => <Sward key={c} color={c} flower items={useThird(g.flowers, i)} />)}
    </group>
  );
}
const useThird = (a: [number, number, number][], i: number) => useMemo(() => a.filter((_, j) => j % 3 === i), [a, i]);
const orb = (r: number, ticks: number): Part[] => [turn(BRASS, [[r - 0.03, -0.035], [r + 0.03, -0.035], [r + 0.03, 0.035], [r - 0.03, 0.035], [r - 0.03, -0.035]], [0, 0, 0], 'metal', 44), ...around(ticks, r + 0.032, (x, z, i, a) => box(i % 3 ? BRASS : PATINA, [0.014, i % 3 ? 0.05 : 0.09, 0.02], [x, 0, z], [0, a, 0], { m: 'metal' }))];
/** 天球儀。5つともそろうと、中の球に火が入って回りだす */
function Core({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (on ? 0.6 : 0.06);
    ref.current!.children.forEach((c, i) => { if (i) c.rotation.set(0.4 + i * 0.5, t * (i % 2 ? 1 : -0.7), i * 0.9); });
  });
  return (
    <group ref={ref} position-y={1.78}>
      <group><Build id={`isle|heart|${on}`} ground={false} parts={() => [on ? lamp('ball', '#ffdc96', [0.42, 0.42, 0.42], [0, 0, 0]) : ball(PATINA, [0.42, 0.42, 0.42], [0, 0, 0], undefined, { m: 'metal' }), rod(BRASS, [0.03, 1.5, 0.03], [0, 0, 0], [0, 0, 0.41]), turn(BRASS, [[0.76, -0.77], [0.82, -0.72], [0.3, -0.76], [0.1, -0.8]].slice(2), [0, 0, 0], 'metal', 16), ...(on ? [pool('#ffd08a', 4.4, [0, -1.72, 0])] : [])]} /></group>
      <Build2 id="isle|orb1" parts={() => orb(0.74, 36)} />
      <Build2 id="isle|orb2" parts={() => orb(0.63, 24)} />
      <Build2 id="isle|orb3" parts={() => orb(0.52, 18)} />
    </group>
  );
}
const Build2 = (p: { id: string; parts: () => Part[] }) => <group><Build {...p} ground={false} /></group>;

function Areas() {
  const { save, panel, lab, near, where } = useGame();
  const focus = FOCUS(panel);
  const map = panel?.kind === 'map';
  const tall = useThree((s) => s.size.width / s.size.height < 0.95);
  return (
    <>
      {PLACES.map((p) => {
        const Device = DEVICES[p.id], [x, z] = AREA[p.id], done = !!save.booted[p.id], st = save.places[p.id];
        // 全部開け終えたあとは、最後の PHASE の明かりを灯したままにする
        const own = setsOf(p.id, Math.min(st.phase, 4) as Phase), total = own.length, lit = own.filter((s) => st.cleared.includes(s.id)).length;
        // PHASE UP の演出では、変わる瞬間まで前の姿を見せる
        const lv = panel?.kind === 'phaseup' && panel.place === p.id ? panel.from : st.phase;
        return (
          <group key={p.id} position={[x, 0, z - 1.4]} visible={!focus || focus === p.id || AREA[focus][1] > z}>
            <Device lab={panel?.kind === 'lab' && focus === p.id ? lab : null} done={done} color={p.color} />
            <Landmark id={p.id} lv={lv} on={done} color={p.color} />
            {done && <Lamps total={total} lit={lit} color={p.color} />}
            {map && !save.found[p.id] && <Mist />}
            {map && (
              <group onClick={(e) => { e.stopPropagation(); if (save.found[p.id]) useGame.setState({ warp: p.id, panel: null }); }}>
                <Label text={save.found[p.id] ? p.name : '？？？'} at={[0, 8.4, 0]} h={tall ? 3 : 2.1} bg={save.found[p.id] ? p.color : '#16243a'} front />
              </group>
            )}
          </group>
        );
      })}
      {([...PLACES.map((p) => [p.id, p.resident, p.color]), ['guide', GUIDE, '#26364f']] as [Spot, typeof GUIDE, string][]).map(([id, r, c]) => (
        <Resident key={id} id={id} look={r.look} name={r.name} color={c} near={near === id} hide={focus !== null || map || where !== 'island'} away={focus !== null && focus !== id} />
      ))}
    </>
  );
}
/** 全体マップで、まだ行っていない場所をおおう霧。ふちのぼけた雲を重ねる */
const mistMap = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement('canvas'), g = c.getContext('2d')!, f = rng(5); c.width = c.height = 128; for (let i = 0; i < 46; i++) { const a = f() * 7, d = Math.sqrt(f()) * 36, r = 12 + f() * 16, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.7, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return (t = new THREE.CanvasTexture(c)); }; })();
function Mist() {
  const ref = useRef<THREE.Group>(null), tone = control.time === 'night' ? '#8b9ab8' : control.time === 'evening' ? '#ecd3bf' : '#eef0ea';
  useFrame(({ clock }) => ref.current!.children.forEach((c, i) => (c.position.x = c.userData.x + Math.sin(clock.elapsedTime * 0.3 + i) * 0.7)));
  return (
    <group ref={ref}>
      {Array.from({ length: 22 }, (_, i) => {
        const a = i * 2.4, r = Math.sqrt(i / 22) * 6.6, x = Math.cos(a) * r, k = 7 + (i % 4) * 1.3;
        return <sprite key={i} userData={{ x }} position={[x, 1.6 + (i % 4) * 1.3, Math.sin(a) * r]} scale={[k * 1.2, k * 0.85, 1]}><spriteMaterial map={mistMap()} color={tone} transparent depthWrite={false} rotation={i * 0.7} fog={false} /></sprite>;
      })}
    </group>
  );
}
function Resident({ id, look, name, color, near, hide, away }: { away: boolean; id: Spot; look: typeof GUIDE.look; name: string; color: string; near: boolean; hide: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const [x, z] = STAND[id];
  const isNew = useGame((s) => !s.save.met[id]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const d = Math.hypot(control.pos.x - x, control.pos.z - z);
    const want = d < 6 ? Math.atan2(control.pos.x - x, control.pos.z - z) : 0;
    const diff = ((want - ref.current.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    ref.current.rotation.y += diff * Math.min(1, dt * 6);
  });
  return (
    <group position={[x, 0, z]} visible={!away}>
      <group ref={ref} onClick={(e) => {
        if (e.delta > 8 || useGame.getState().where !== 'island') return;
        e.stopPropagation();
        const a = Math.atan2(control.pos.x - x, control.pos.z - z);
        control.walkTo(x + Math.sin(a) * 1.3, z + Math.cos(a) * 1.3, () => useGame.getState().open({ kind: 'talk', who: id }));
      }}>
        <Person look={look} scale={1.06} />
      </group>
      {!hide && <Label text={name} at={[0, 2.35, 0]} h={0.4} bg={near ? color : '#16243acc'} front />}
      {!hide && isNew && <Label text="!" at={[0, 2.95, 0]} h={0.55} bg="#ffd84d" fg="#16243a" front />}
    </group>
  );
}

/** 島に浮かぶ残響の数（3つの束まで） */
export const echoCount = (mem: Parameters<typeof dueList>[0]): number => Math.min(3, Math.ceil(dueList(mem, Date.now(), 9).length / 3));

const linked = (g: ReturnType<typeof useGame.getState>): boolean => g.where !== 'home' && !g.guest && g.save.bridge && hasBridge(g.save);
const SPEED = 5.2;
const NEAR = 2.3;
function Player() {
  const where = useGame((s) => s.where);
  const look = useGame((s) => s.save.look);
  const zone = useRef<PlaceId | null>(null);
  const echo = useRef(0);
  const armed = useRef(true);
  const due = useGame((s) => echoCount(s.save.mem));
  useEffect(() => { echo.current = due; }, [due]);
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const door = useTownDoor();
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const g = useGame.getState();
    if (g.warp) {
      if (g.where !== 'island') g.go('island');
      const [x, z] = STAND[g.warp];
      control.pos.set(x, 0, z + 1.8);
      control.ry = Math.PI;
      control.target = null;
      control.snap = true;
      useGame.setState({ warp: null });
    }
    const [ix, iz] = g.panel || g.shift ? [0, 0] : control.input();
    let vx = ix, vz = iz;
    if (vx || vz) control.target = null;
    else if (control.target && !g.panel) {
      while (control.via[0] && Math.hypot(control.via[0].x - control.pos.x, control.via[0].z - control.pos.z) < 0.6) { control.via.shift(); control.stuck = 0; }
      const goal = control.via[0] ?? control.target;
      const dx = goal.x - control.pos.x, dz = goal.z - control.pos.z, d = Math.hypot(dx, dz);
      control.stuck += dt;
      if ((!control.via.length && d < 0.16) || control.stuck > 9) {
        const f = control.onArrive;
        control.target = control.onArrive = null;
        control.via = [];
        if (d < 1.2) f?.();
      } else {
        vx = dx / d;
        vz = dz / d;
      }
    }
    let over = false;
    const l = Math.hypot(vx, vz);
    walking.current = l > 0.05;
    if (walking.current) {
      const s = (SPEED * Math.min(1, l)) / l;
      const nx = control.pos.x + vx * s * dt, nz = control.pos.z + vz * s * dt;
      const o = g.where === 'town' ? TOWN_Z : 0, on = linked(g) ? onBridge(control.pos.x, control.pos.z + o, nx, nz + o) : null;
      const [x, z] = on ? [on[0], on[1] - o] : g.where === 'island' ? resolve(nx, nz) : walk(townOf(g), g.where, nx, nz);
      control.pos.set(x, 0, z);
      // 橋のまん中で、となりへ移る。行ったり来たりしても切りかわり続けないように、境目をずらす
      over = !!on && (g.where === 'island' ? on[1] > 30.5 : on[1] < 29.5);
      control.ry = Math.atan2(vx, vz);
    }
    group.current!.position.copy(control.pos);
    // 橋の反りと、釣りの足場の高さに乗せる
    const wz = control.pos.z + (g.where === 'town' ? TOWN_Z : 0);
    if (g.panel?.kind === 'fish') group.current!.position.y = 0.43;
    else if (linked(g) && onBridge(control.pos.x, wz, control.pos.x, wz)) group.current!.position.y = deckY(wz) + 0.05;
    const diff = ((control.ry - inner.current!.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    inner.current!.rotation.y += diff * Math.min(1, dt * 14);
    group.current!.visible = !FOCUS(g.panel) && g.panel?.kind !== 'design';
    if (over) {
      g.cross();
      group.current!.position.z = control.pos.z;
      return;
    }
    door();
    if (g.where !== 'island') {
      zone.current = null;
      return;
    }
    // 場所に入ったら、名前を出して地図に記録する
    const here = PLACES.find((p) => Math.hypot(control.pos.x - AREA[p.id][0], control.pos.z - AREA[p.id][1]) < 8.2)?.id ?? null;
    if (here !== zone.current) {
      zone.current = here;
      if (here && !g.panel) {
        useGame.setState({ banner: { n: (g.banner?.n ?? 0) + 1, id: here } });
        if (!g.save.found[here]) g.patch((v) => ({ found: { ...v.found, [here]: true } }));
      }
    }
    // 残響にふれたら挑戦
    const near = Math.min(...ECHO_AT.slice(0, echo.current).map(([x, z]) => Math.hypot(control.pos.x - x, control.pos.z - z)), 99);
    // 離れたあと、その場でまた始まらないように、いちど遠ざかるまで待つ
    if (near > 1.8) armed.current = true;
    if (!g.panel && armed.current && near < 1) {
      armed.current = false;
      g.startEcho();
    }
    let best: Spot | null = null, bd = NEAR;
    for (const [id, [x, z]] of Object.entries(STAND) as [Spot, [number, number]][]) {
      const d = Math.hypot(control.pos.x - x, control.pos.z - z);
      if (d < bd) [best, bd] = [id, d];
    }
    if (best !== g.near) useGame.setState({ near: best });
  });
  return (
    <>
      <group ref={group}><group ref={inner}><Person look={look} walking={walking} /></group></group>
      <Trail walking={walking} />
      {where === 'island' && <Echoes n={due} />}
    </>
  );
}

const TRAILS: Record<string, { colors: string[]; rise: number; size: number }> = {
  petal: { colors: ['#ff9fc0', '#ffd0df'], rise: 0.5, size: 0.11 }, bubble: { colors: ['#bfefff', '#ffffff'], rise: 1.3, size: 0.13 },
  spark: { colors: ['#ffd84d', '#ff7a4d'], rise: 0.9, size: 0.1 }, aurora: { colors: ['#7df0d0', '#8bb8ff', '#c79bff'], rise: 0.7, size: 0.17 },
};
/** 歩いたあとに残る光 */
function Trail({ walking }: { walking: React.RefObject<boolean> }) {
  const kind = useGame((s) => s.save.trail);
  const t = TRAILS[kind];
  const ref = useRef<THREE.Group>(null);
  const st = useRef({ i: 0, wait: 0 });
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g || !t) return;
    st.current.wait -= dt;
    if (walking.current && st.current.wait < 0) {
      st.current.wait = 0.06;
      const m = g.children[(st.current.i = (st.current.i + 1) % g.children.length)]!;
      m.position.set(control.pos.x + (Math.random() - 0.5) * 0.4, 0.2, control.pos.z + (Math.random() - 0.5) * 0.4);
      m.userData.life = 1;
    }
    for (const m of g.children) {
      m.userData.life = Math.max(0, (m.userData.life ?? 0) - dt * 1.1);
      m.position.y += dt * t.rise;
      m.scale.setScalar(Math.max(0.001, m.userData.life as number) * t.size);
    }
  });
  if (!t) return null;
  return <group ref={ref}>{Array.from({ length: 22 }, (_, i) => <mesh key={i} scale={0.001} rotation={[i, i * 2, 0]} material={toon(t.colors[i % t.colors.length]!, 0.9)}>{kind === 'petal' ? <circleGeometry args={[1, 7, 0, 4]} /> : kind === 'bubble' ? <torusGeometry args={[0.8, 0.12, 6, 20]} /> : <octahedronGeometry args={[0.8]} />}</mesh>)}</group>;
}

/** 海図の留め針の形 */
const PIN = (() => { const s = new THREE.Shape(); s.moveTo(0, -1.3); s.bezierCurveTo(-0.3, -0.5, -0.85, -0.1, -0.85, 0.45); s.absarc(0, 0.45, 0.85, Math.PI, 0, true); s.bezierCurveTo(0.85, -0.1, 0.3, -0.5, 0, -1.3); return s; })();
/** マップで、いまいる所を指す */
function Here() {
  const ref = useRef<THREE.Group>(null), on = useGame((s) => s.panel?.kind === 'map'), wide = useGame((s) => s.where === 'island' || (s.panel?.kind === 'map' && s.panel.of === 'all'));
  useFrame(({ clock, camera }) => void (ref.current?.quaternion.copy(camera.quaternion), ref.current?.position.set(control.pos.x, (wide ? 4.6 : 3.4) + Math.sin(clock.elapsedTime * 4) * 0.35, control.pos.z)));
  return on ? <group ref={ref} scale={wide ? 1.7 : 1}>{([[1, '#f6eedb'], [0.8, '#b8442f']] as const).map(([k, c], i) => <mesh key={c} position={[0, 0.5 - k * 0.5, i * 0.02]} scale={k} renderOrder={11 + i}><shapeGeometry args={[PIN]} /><meshBasicMaterial color={c} depthTest={false} transparent side={THREE.DoubleSide} /></mesh>)}<mesh position={[0, 0.66, 0.05]} renderOrder={13}><circleGeometry args={[0.24, 20]} /><meshBasicMaterial color="#f6eedb" depthTest={false} transparent /></mesh></group> : null;
}
function Rig({ quality }: { quality: 'high' | 'low' }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const { camera, size } = useThree();
  const at = useRef(new THREE.Vector3(0, 1, 12));
  const to = useRef({ p: new THREE.Vector3(), t: new THREE.Vector3() });
  useFrame(({ clock, scene }, dt) => {
    const { panel, where } = useGame.getState();
    // 橋を渡って原点が移ったら、陸もカメラも同じだけ動かす。見た目は変わらない
    if (control.hop) {
      camera.position.z += control.hop;
      at.current.z += control.hop;
      control.hop = 0;
    }
    if (control.isle) control.isle.position.z = where === 'town' ? -TOWN_Z : 0;
    if (control.town) control.town.position.z = where === 'island' ? TOWN_Z : 0;
    // 全体マップは、かすませない
    const fog = scene.fog as THREE.Fog | null;
    if (fog) [fog.near, fog.far] = panel?.kind === 'map' ? [900, 1000] : [100, 340];
    const tall = size.width / size.height < 0.95;
    const { p, t } = to.current;
    const focus = FOCUS(panel);
    const o = where === 'town' ? TOWN_Z : 0, whole = panel?.kind === 'map' && (where === 'island' || panel.of === 'all');
    if (where !== 'island' && panel?.kind !== 'avatar' && !whole) townCamera(p, t, size.width / size.height, size.height);
    else if (panel?.kind === 'bridge') {
      // 板がかかっていく先を、横から追う
      const z = 24 + control.built * 7, d = tall ? 21 : 16;
      t.set(0, 0.4, z);
      p.set(d * 0.72, d * 0.42, z + d * 0.62);
    } else if (panel?.kind === 'map') {
      const A = size.width / size.height, V = 2 * Math.tan((18 * Math.PI) / 180);
      // 島と、南どなりのマイタウンが、両方おさまる
      const dist = Math.max(66 / (V * A), (tall ? 108 : 116) / V);
      t.set(0, 0, 13 + (tall ? 5 : 10) - o);
      p.set(0, dist * 0.86, t.z + dist * 0.5);
    } else if (focus && panel?.kind !== 'lab') {
      // ロックに挑む間と PHASE UP は、建物の全体が見える引いた位置で、ゆっくり回る
      const [x, z] = AREA[focus], up = panel?.kind === 'phaseup', top = panel?.kind === 'phaseup' && panel.to > 3, a = Math.sin(clock.elapsedTime * (up ? 0.35 : 0.12)) * (up ? 0.5 : 0.22);
      const A = size.width / size.height, d = Math.max(17, 17 / (0.65 * A)) * (up ? 1.12 : 1) * (top ? 1.4 : 1);
      t.set(x - 0.8, tall ? (up ? (top ? 5 : 2.6) : -d * 0.16) : up ? (top ? 5.4 : 3.2) : 0.2, z - 1.4);
      p.set(t.x + Math.sin(a) * d, t.y + d * 0.24, t.z + Math.cos(a) * d);
    } else if (panel?.kind === 'lab') {
      const [x, z] = AREA[panel.place];
      // 操作パネルは、横長なら右、縦長なら下に出る。残った場所に、装置（幅10ほど）がちょうど入る距離と向きにする
      const A = size.width / size.height, V = 2 * Math.tan((18 * Math.PI) / 180);
      const side = tall ? 0 : (Math.min(430, size.width * 0.4) + 30) / size.width;
      const dist = Math.max(tall ? 10 / (V * A) : 10.6 / (V * A * (1 - side)), 11.5);
      const cy = 2.9 - (tall ? 0.25 * V * dist : 0);
      t.set(x + (side / 2) * V * A * dist, cy, z - 1.4);
      p.set(t.x, cy + dist * 0.12, z - 1.4 + dist);
    } else if (panel?.kind === 'title') {
      const a = clock.elapsedTime * 0.05;
      t.set(0, 0, -7);
      p.set(Math.sin(a) * 40, 21, -7 + Math.cos(a) * 40 + (tall ? 14 : 0));
    } else if (panel?.kind === 'avatar') {
      const c = control.pos;
      t.set(c.x + (tall ? 0 : 0.85), tall ? 0.35 : 0.95, c.z);
      p.set(t.x, 1.5, c.z + (tall ? 5.4 : 4.4));
      control.ry = 0;
    } else {
      const k = tall ? 1.2 : 1;
      t.set(control.pos.x, 1, control.pos.z - 2.6);
      p.set(control.pos.x, 1 + 5.6 * k, control.pos.z + 9 * k);
    }
    if (!panel && where !== 'home' && linked(useGame.getState())) {
      // 橋の上では高く引いて、渡る先（手前）まで見せる
      const wz = control.pos.z + o, k = Math.min(THREE.MathUtils.smoothstep(wz, 15, 21), 1 - THREE.MathUtils.smoothstep(wz, 35, 41)) * (1 - THREE.MathUtils.smoothstep(Math.abs(control.pos.x), 2, 6));
      t.z += k * 3.4;
      p.y += k * 5;
      p.z += k * 5;
    }
    const f = control.snap ? 1 : 1 - Math.exp(-dt * 4.2);
    control.snap = false;
    camera.position.lerp(p, f);
    at.current.lerp(t, f);
    camera.lookAt(at.current);
    const day = AIR[useGame.getState().where === 'home' ? 'day' : control.time];
    SKY.time.value = clock.elapsedTime;
    SKY.night.value = day.night;
    sun.current!.position.set(at.current.x + day.at[0], day.at[1], at.current.z + day.at[2]);
    sun.current!.target.position.copy(at.current);
    sun.current!.target.updateMatrixWorld();
  });
  const home = useGame((s) => s.where === 'home');
  // 家の中は、いつでも明るい
  const sky = AIR[home ? 'day' : control.time], back = home ? '#2a2622' : sky.low;
  const both = useGame((s) => s.where !== 'home' && !s.guest && (hasBridge(s.save) || (s.panel?.kind === 'map' && (s.where === 'island' || s.panel.of === 'all'))));
  const where = useGame((s) => s.where);
  return (
    <>
      <color attach="background" args={[back]} />
      <fog attach="fog" args={[back, 100, 340]} />
      <hemisphereLight args={[home ? '#f3e6d0' : sky.hemi, home ? '#a8875f' : sky.floor, sky.hemiI]} />
      <directionalLight ref={sun} color={sky.sunC} intensity={home ? 2.1 : sky.sunI} castShadow={quality === 'high'} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03} shadow-radius={2.5}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 17, -17, 1, 60]} />
      </directionalLight>
      {!home && <><Dome air={sky} /><Sea air={sky} on={[where === 'island' || both, where === 'town' || both]} /><Build id="far" parts={FAR} ground={false} shadow={false} /></>}
    </>
  );
}
/** 開発中の確認用（非表示のタブでは画面の更新が止まるため、手で進める） */
function Dev() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    (window as unknown as { __fhi: unknown }).__fhi = { game: useGame, control, key: (id: string) => problem(id), step: (n: number) => { for (let i = 0; i < n; i++) advance(performance.now() / 1000 + i / 60); } };
  }, [advance]);
  return null;
}

/** コマが落ちる端末では、絵の細かさを少しずつ下げる（形や色は変えない） */
function Ease() {
  const setDpr = useThree((s) => s.setDpr), dpr = useThree((s) => s.viewport.dpr), m = useRef({ n: 0, t: 0 });
  useFrame((_, dt) => {
    const a = m.current;
    // 読みこみや、画面を離れたあとの長いコマは数えない
    if (dt > 0.2) return;
    a.n += 1;
    a.t += dt;
    if (a.n < 90) return;
    if (a.t / a.n > 0.027 && dpr > 1) setDpr(Math.max(1, dpr - 0.3));
    a.n = a.t = 0;
  });
  return null;
}
export function World() {
  const quality = useGame((s) => s.save.settings.quality), where = useGame((s) => s.where), of = useGame((s) => s.guest?.code ?? 'mine');
  // 橋がかかったあとと、全体マップを見ている間は、となりの陸も描く
  const both = useGame((s) => s.where !== 'home' && !s.guest && (hasBridge(s.save) || (s.panel?.kind === 'map' && (s.where === 'island' || s.panel.of === 'all'))));
  return (
    <Canvas key={quality} shadows={quality === 'high' ? 'percentage' : false} dpr={quality === 'high' ? [1, matchMedia('(pointer: coarse)').matches ? 1.6 : 2] : 1} camera={{ fov: 36, near: 0.3, far: 420, position: [0, 21, 34] }} gl={{ antialias: true, powerPreference: 'high-performance' }} flat>
      {(where === 'island' || both) && (
        <group ref={(g) => { control.isle = g; }} position-z={where === 'town' ? -TOWN_Z : 0}>
          <Ground onWalk={(x, z) => !useGame.getState().panel && stroll(x, z)} />
          <Bridge />
          <Areas />
          <Plaza />
          <Boat at={[3, -0.42, 25]} />
        </group>
      )}
      {(where === 'town' || both) && <group ref={(g) => { control.town = g; }} position-z={where === 'island' ? TOWN_Z : 0}><Town key={of} /></group>}
      {where === 'home' && <Home key={of} />}
      <Fireworks />
      <Player />
      <Here />
      {/* カメラは、主人公が動いたあとに合わせる */}
      <Rig quality={quality} />
      <Ease />
      <Pan />
      <Shot />
      {import.meta.env.DEV && <Dev />}
    </Canvas>
  );
}

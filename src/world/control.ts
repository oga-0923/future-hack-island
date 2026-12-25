import { Vector3, type Group } from 'three';
import type { Time } from './world';

const h = new Date().getHours();
/** 歩く操作と、主人公の位置（毎フレーム変わるので、画面の状態とは分ける） */
export const control = {
  pos: new Vector3(0, 0, 9),
  /** 町をつくるとき、画面のまん中に見る所 */
  view: new Vector3(0, 0, 0),
  /** 町の写真をとって、絵に描きこむ */
  shot: null as ((g: CanvasRenderingContext2D, w: number, h: number) => void) | null,
  /** 家の扉の開き（0〜1）と、向かう先 */
  door: 0,
  doorTo: 0,
  ry: Math.PI,
  target: null as Vector3 | null,
  /** 目的地の手前で通る所（橋の両はし） */
  via: [] as Vector3[],
  /** 橋のまん中で原点を移した量。カメラが同じだけ動いて、見た目はつながる */
  hop: 0,
  /** 島と町の、陸のかたまり */
  isle: null as Group | null,
  town: null as Group | null,
  /** 橋のでき具合（0〜1） */
  built: 1,
  /** 釣りのようす。3Dの竿とうきが見る */
  rod: 'idle' as 'idle' | 'wait' | 'bite' | 'pull',
  onArrive: null as (() => void) | null,
  stuck: 0,
  snap: true,
  joy: { x: 0, y: 0 },
  keys: new Set<string>(),
  time: (h >= 19 || h < 5 ? 'night' : h >= 16 ? 'evening' : 'day') as Time,
  walkTo(x: number, z: number, then?: () => void, via: [number, number][] = []) {
    this.via = via.map(([a, b]) => new Vector3(a, 0, b));
    this.target = new Vector3(x, 0, z);
    this.onArrive = then ?? null;
    this.stuck = 0;
  },
  input(): [number, number] {
    const k = this.keys;
    const x = Number(k.has('arrowright') || k.has('d')) - Number(k.has('arrowleft') || k.has('a')) + this.joy.x;
    const z = Number(k.has('arrowdown') || k.has('s')) - Number(k.has('arrowup') || k.has('w')) + this.joy.y;
    return [x, z];
  },
};

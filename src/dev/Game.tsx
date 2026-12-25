// 開発者画面の中で動く、本物のゲーム。一覧から呼べるように、操作の口（api）を出す
import { useEffect, useState } from 'react';
import { problem, setOf, SETS } from '../content/sets';
import { next } from '../engine/run';
import type { Save } from '../save';
import { useGame, type Stage } from '../store';
import { control } from '../world/control';
import { App, Rest } from '../ui/App';
import { Safe, Sorry } from '../ui/Safe';
import { makeSave, type Base } from './full';
import { SCREENS, type Kit, type Over } from './screens';

export interface Api {
  show(id: string): Promise<string>;
  playSet(id: string): Promise<void>;
  base(b: Base): Promise<void>;
  time(t: 'day' | 'evening' | 'night'): void;
  set(p: Partial<Save['settings']>): void;
  save(): Save;
}
const g = useGame.getState;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let held: Save | null = null;
let errors: string[] = [];
addEventListener('error', (e) => errors.push(e.message));
addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));
const real = console.error;
console.error = (...a: unknown[]) => { errors.push(a.map(String).join(' ').slice(0, 200)); real(...a); };
g().patch(() => makeSave('full'));

const root = () => document.querySelector('.dev-game')!;
async function pickOne(text: string) {
  [...root().querySelectorAll<HTMLButtonElement>('.choice')].find((b) => b.textContent!.slice(1) === text)?.click();
  await wait(60);
}
async function until<T>(f: () => T | null | undefined | false, ms = 4000): Promise<T | null> {
  for (const t0 = performance.now(); performance.now() - t0 < ms; await wait(40)) { const v = f(); if (v) return v; }
  return null;
}

export function Game() {
  const [over, setOver] = useState<Over>(null), [n, setN] = useState(0);
  useEffect(() => {
    /** 借りた記録を戻し、何も開いていない所から始める */
    const clean = async (at: Stage) => {
      await until(() => !g().shift);
      setOver(null);
      if (root().querySelector('.sorry')) setN((v) => v + 1);
      if (held) { const s = held; held = null; g().patch(() => s); }
      control.built = 1;
      useGame.setState({ guest: null, tour: null, visitor: null, arrive: null, where: at === 'home' ? 'town' : 'island' });
      g().go(at);
      useGame.setState({ visitor: null });
      await wait(60);
    };
    const kit: Kit = {
      wait,
      over: setOver,
      borrow: (f) => { held ??= g().save; g().patch(f); },
      tap: async (text) => {
        const b = await until(() => [...root().querySelectorAll('button')].find((x) => !x.disabled && x.innerText.trim().startsWith(text)));
        if (!b) throw new Error(`「${text}」のボタンが見つからない`);
        b.click();
        await wait(60);
      },
      answer: async (ok) => {
        const q = await until(() => root().querySelector('.lock h2')?.textContent), run = g().panel;
        const p = run?.kind === 'run' ? run.ids.map((id) => problem(id)!).find((x) => x.q === q) : null;
        if (p?.type === 'choice') await pickOne(p.options[ok ? 0 : 1]!.text);
      },
    };
    const api: Api = {
      show: async (id) => {
        const s = SCREENS.find((x) => x.id === id);
        if (!s) return '一覧にない';
        await clean(s.at ?? 'island');
        errors = [];
        try {
          await s.run(kit);
          // カメラの移動を待たずに、すぐ見られるようにする
          control.snap = true;
          if (!(await until(() => root().querySelector(s.want)))) errors.push(`出るはずのもの（${s.want}）が出ない`);
        } catch (e) { errors.push(String(e)); }
        return errors.join('\n');
      },
      playSet: async (id) => {
        const s = SETS.find((x) => x.id === id)!;
        await clean('island');
        kit.borrow((v) => ({ places: { ...v.places, [s.place]: { phase: s.phase, cleared: SETS.filter((x) => x.place === s.place && x.phase === s.phase && x.id !== id).map((x) => x.id), rematch: 0 } } }));
        const step = next(s.place, g().save.places[s.place], g().save.first);
        g().open({ kind: 'run', place: s.place, ids: setOf(s.problems[0]!.id)!.problems.slice(0, 8).map((p) => p.id), step, seed: Date.now() % 100000 });
      },
      base: async (b) => { await clean('island'); g().patch(() => ({ ...makeSave(b), settings: g().save.settings })); g().open(b === 'new' ? { kind: 'title' } : null); },
      // 空の色は描き直したときに変わるので、ゲームごと作り直す
      time: (t) => { control.time = t; setN((v) => v + 1); },
      set: (p) => g().patch((s) => ({ settings: { ...s.settings, ...p } })),
      save: () => g().save,
    };
    (window as unknown as { __dev?: Api }).__dev = api;
    g().open(null);
  }, []);
  return (
    <div className="dev-game" key={n}>
      <Safe><App /></Safe>
      {over === 'rest' && <Rest close={() => setOver(null)} />}
      {over === 'sorry' && <Sorry />}
      {over === 'boot' && <div className="boot"><i />島へ向かっています……</div>}
    </div>
  );
}

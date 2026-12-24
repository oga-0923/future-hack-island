import { useEffect, useState } from 'react';
import { subject, SUBJECTS } from '../content/subjects';
import { unit } from '../content/units';
import { dueList } from '../engine/review';
import { progress, useGame } from '../store';
import { control } from '../world/control';
import { World } from '../world/world';
import { Joystick } from './Joystick';
import { LabPanel } from './LabPanel';
import { Avatar, MapView, Note, Settings, Title } from './Pages';
import { Quiz } from './Quiz';
import { play } from './sound';
import { Summary, Talk } from './Talk';

function useKeys() {
  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('input,select,textarea') !== null;
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey) return;
      const g = useGame.getState(), k = e.key.toLowerCase();
      if (!g.panel) {
        control.keys.add(k);
        if (k.startsWith('arrow')) e.preventDefault();
        if ((k === 'e' || (k === 'enter' && !(e.target instanceof HTMLButtonElement))) && g.near) {
          e.preventDefault();
          g.open({ kind: 'talk', who: g.near });
        }
      } else if (k === 'escape' && g.panel.kind !== 'title' && g.panel.kind !== 'quiz' && g.save.started) g.open(null);
    };
    const up = (e: KeyboardEvent) => control.keys.delete(e.key.toLowerCase());
    const clear = () => control.keys.clear();
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', clear);
    return () => {
      removeEventListener('keydown', down);
      removeEventListener('keyup', up);
      removeEventListener('blur', clear);
    };
  }, []);
}

/** 25分つづけたときと、22時以降に1回だけ、区切りを提案する（止めはしない） */
function useRest(): [string | null, () => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let min = 0, night = false;
    const tick = () => {
      if (document.hidden || !useGame.getState().save.settings.restNotice) return;
      min += 1;
      const h = new Date().getHours();
      if (!night && (h >= 22 || h < 5)) {
        night = true;
        setMsg('22時をまわっています。覚えたことは、眠っているあいだに整理されます。区切りのいいところで休むのも、作戦のうちです。');
      } else if (min % 25 === 0) setMsg(`${min}分たちました。少し目を離して、体を動かすと集中が戻りやすくなります。`);
    };
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);
  return [msg, () => setMsg(null)];
}

export function App() {
  const { panel, near, open, save } = useGame();
  const [rest, closeRest] = useRest();
  useKeys();
  const due = dueList(save.mem, Date.now()).length;
  return (
    <>
      <div className="world" inert={panel?.kind === 'quiz'}><World /></div>
      {!panel && (
        <>
          <Hud due={due} />
          <Joystick />
          {near && (
            <button className="talk-btn" onClick={() => { play('tap'); open({ kind: 'talk', who: near }); }}>
              {near === 'guide' ? 'レオナ・ダビ' : subject(near).resident.name}と話す<kbd>E</kbd>
            </button>
          )}
        </>
      )}
      {panel?.kind === 'title' && <Title />}
      {panel?.kind === 'avatar' && <Avatar />}
      {panel?.kind === 'talk' && <Talk key={panel.who} who={panel.who} />}
      {panel?.kind === 'lab' && <LabPanel key={panel.subject} id={panel.subject} />}
      {panel?.kind === 'summary' && <Summary id={panel.subject} />}
      {panel?.kind === 'quiz' && <Quiz key={panel.ids.join() + panel.title} ids={panel.ids} title={panel.title} subjectId={panel.subject} />}
      {panel?.kind === 'map' && <MapView />}
      {panel?.kind === 'note' && <Note />}
      {panel?.kind === 'settings' && <Settings />}
      {rest && panel?.kind !== 'quiz' && <div className="toast" role="status"><p>{rest}</p><button onClick={closeRest}>わかった</button></div>}
    </>
  );
}

function Hud({ due }: { due: number }) {
  const { save, open } = useGame();
  const go = (kind: 'map' | 'note' | 'avatar' | 'settings') => () => { play('tap'); open({ kind }); };
  return (
    <>
      <ul className="progress" aria-label="研究所の復旧">
        {SUBJECTS.map((s) => {
          const p = progress(save, s.unitId);
          return <li key={s.id} style={{ '--c': s.color, '--p': `${p * 360}deg` } as React.CSSProperties} title={`${s.name}・${unit(s.unitId).title} ${Math.round(p * 100)}%`}><span>{s.name[0]}</span></li>;
        })}
      </ul>
      <nav className="menu">
        <button onClick={go('map')}>マップ</button>
        <button onClick={go('note')}>手帳{due > 0 && <em aria-label={`復習できる問題 ${due}問`}>{due}</em>}</button>
        <button onClick={go('avatar')}>身じたく</button>
        <button onClick={go('settings')}>設定</button>
      </nav>
      <p className="keys">矢印キーか WASD で歩く・地面をクリックでも移動</p>
    </>
  );
}

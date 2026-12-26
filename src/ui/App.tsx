import { useEffect, useState } from 'react';
import { dye } from '../content/build';
import { GUIDE, place, PLACES } from '../content/places';
import { goalName, phaseName, toPhaseUp } from '../engine/run';
import { hasBridge, useGame } from '../store';
import { control } from '../world/control';
import { World } from '../world/world';
import { About, Policy } from './About';
import { BridgePanel, FishPanel } from './Fish';
import { Friends, GuestHud } from './Friends';
import { Joystick } from './Joystick';
import { LabPanel } from './LabPanel';
import { Avatar, Items, MapView, Settings, Title } from './Pages';
import { Profile } from './Profile';
import { PhaseUp, Run } from './Run';
import { Arrive, Knock, Scene, travel } from './Scene';
import { music, play } from './sound';
import { Talk } from './Talk';
import { DesignPanel, DOORS, Edit, editKey, enterDoor, Shop, Swap, TownHud } from './TownUi';

/** Esc では閉じない画面（途中の結果が消えるため） */
const KEEP = ['title', 'run', 'phaseup', 'bridge'];
function useKeys() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target instanceof Element && e.target.closest('input,select,textarea')) || e.metaKey || e.ctrlKey) return;
      const g = useGame.getState(), k = e.key.toLowerCase();
      if (g.shift) { e.preventDefault(); return; }
      if (!g.panel) {
        control.keys.add(k);
        if (k.startsWith('arrow')) e.preventDefault();
        if (k === 'm' && g.where !== 'home' && !g.guest) g.open({ kind: 'map' });
        if ((k === 'e' || (k === 'enter' && !(e.target instanceof HTMLButtonElement))) && (g.near || g.door)) {
          e.preventDefault();
          if (g.near) g.open({ kind: 'talk', who: g.near });
          else enterDoor(g.door!);
        }
      } else if (editKey(k)) e.preventDefault();
      else if ((k === 'escape' || (k === 'm' && g.panel.kind === 'map')) && !KEEP.includes(g.panel.kind) && g.save.started) g.open(null);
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

const NIGHT = '22時をまわった。体を休めると、今日つかんだ感覚が明日もっと鋭くなる。島は、いつでもここで待っている。';
export const Rest = ({ msg = NIGHT, close }: { msg?: string; close(): void }) => <div className="toast" role="status"><p>{msg}</p><button onClick={close}>わかった</button></div>;
/** 25分つづけたときと、22時以降に1回だけ、区切りを提案する（止めはしない） */
function useRest(): [string | null, () => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let min = 0, night = false;
    const t = setInterval(() => {
      if (document.hidden || !useGame.getState().save.settings.restNotice) return;
      min += 1;
      const h = new Date().getHours();
      if (!night && (h >= 22 || h < 5)) {
        night = true;
        setMsg(NIGHT);
      } else if (min % 25 === 0) setMsg(`${min}分、島にいる。いちど遠くを見て、体を動かそう。戻ってきたときのほうが、うまくいく。`);
    }, 60_000);
    return () => clearInterval(t);
  }, []);
  return [msg, () => setMsg(null)];
}

export function App() {
  const { panel, near, door, where, guest, banner, open, save, shift } = useGame();
  const [rest, closeRest] = useRest();
  useKeys();
  const kind = panel?.kind;
  useEffect(() => {
    music(!save.settings.music || kind === 'title' || kind === 'phaseup' ? 'off' : kind === 'run' ? 'run' : 'island');
  }, [kind, save.settings.music]);
  // 5つの装置がそろったら、島に立ったところで橋がかかる
  const link = where === 'island' && !panel && !shift && !save.bridge && hasBridge(save);
  useEffect(() => {
    if (!link) return;
    const t = setTimeout(() => open({ kind: 'bridge' }), 700);
    return () => clearTimeout(t);
  }, [link]);
  const busy = kind === 'run' || kind === 'phaseup';
  return (
    <div className={save.settings.calm ? 'calm' : ''}>
      <div className="world" inert={busy}><World /></div>
      {!panel && (
        <>
          {where === 'island' ? <Hud /> : guest ? <GuestHud /> : <TownHud />}
          <Joystick />
          <Arrive />
          <Knock />
          {banner && <p key={banner.n} className="banner" role="status" style={{ '--c': dye(place(banner.id).color) } as React.CSSProperties}>{place(banner.id).name}{save.booted[banner.id] && <small>{phaseName(save.places[banner.id].phase)}</small>}</p>}
          {near && <button className="talk-btn" onClick={() => { play('tap'); open({ kind: 'talk', who: near }); }}>{near === 'guide' ? GUIDE.name : place(near).resident.name}と話す<kbd>E</kbd></button>}
          {!near && door && <button className="talk-btn" onClick={() => enterDoor(door)}>{door === 'back' && guest ? '舟で自分の町へ' : DOORS[door]}<kbd>E</kbd></button>}
        </>
      )}
      {panel?.kind === 'title' && <Title />}
      {panel?.kind === 'avatar' && <Avatar />}
      {panel?.kind === 'talk' && <Talk key={panel.who + String(panel.fresh)} who={panel.who} fresh={panel.fresh} />}
      {panel?.kind === 'lab' && <LabPanel key={panel.place} id={panel.place} />}
      {panel?.kind === 'run' && <Run key={panel.seed} run={panel} />}
      {panel?.kind === 'phaseup' && <PhaseUp panel={panel} />}
      {panel?.kind === 'map' && <MapView />}
      {panel?.kind === 'items' && <Items />}
      {panel?.kind === 'settings' && <Settings />}
      {panel?.kind === 'about' && <About />}
      {panel?.kind === 'edit' && <Edit />}
      {panel?.kind === 'design' && <DesignPanel u={panel.u} />}
      {panel?.kind === 'shop' && <Shop />}
      {panel?.kind === 'swap' && <Swap />}
      {panel?.kind === 'fish' && <FishPanel key={panel.demo?.id} demo={panel.demo} />}
      {panel?.kind === 'bridge' && <BridgePanel />}
      {panel?.kind === 'friends' && <Friends key={panel.tab} tab={panel.tab} />}
      {panel?.kind === 'profile' && <Profile />}
      {panel?.kind === 'policy' && <Policy />}
      <Scene />
      {rest && !busy && <Rest msg={rest} close={closeRest} />}
    </div>
  );
}

function Hud() {
  const { save, open } = useGame();
  const go = (kind: 'map' | 'items' | 'friends' | 'profile' | 'settings') => () => { play('tap'); open({ kind }); };
  // いちばん近い変化を、いつも1つだけ見せる
  const goal = PLACES.filter((p) => save.booted[p.id]).map((p) => ({ p, b: toPhaseUp(p.id, save.places[p.id], save.first) })).filter((g) => g.b).sort((a, b) => a.b!.total - a.b!.done - (b.b!.total - b.b!.done))[0];
  return (
    <>
      <div className="status">
        <p className="wallet"><i />{save.bits}<span className="sr">ビット</span></p>
        {goal && (
          <button className="goal-chip" style={{ '--c': dye(goal.p.color) } as React.CSSProperties} onClick={() => travel('warp', () => useGame.setState({ warp: goal.p.id }))}>
            <small>{goal.p.name}</small>
            <b>{goalName(save.places[goal.p.id].phase)} まで あと{goal.b!.total - goal.b!.done}</b>
            <span>{Array.from({ length: goal.b!.total }, (_, i) => <i key={i} className={i < goal.b!.done ? 'on' : ''} />)}</span>
          </button>
        )}
      </div>
      <nav className="menu">
        <button className="hot" onClick={() => enterDoor('boat')}>マイタウン</button>
        <button onClick={go('map')}>マップ</button>
        <button onClick={go('items')}>コレクション</button>
        <button onClick={go('friends')}>フレンド</button>
        <button onClick={go('profile')}>プロフィール</button>
        <button onClick={go('settings')}>設定</button>
      </nav>
      <p className="keys">矢印キーか WASD で歩く・地面をクリックでも移動</p>
    </>
  );
}

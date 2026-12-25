// 自分のプロフィール。カードにのせて見せるものは、自由に書かず、ここから選ぶ
import { ITEMS } from '../content/items';
import { COLORS, EMBLEMS, HELLOS, TITLES } from '../content/profile';
import type { Me } from '../engine/social';
import { useGame } from '../store';
import { Emblem, Face } from './Face';
import { Page } from './Pages';
import { play } from './sound';

export function Profile() {
  const { save, patch, open, where } = useGame(), { me } = save;
  const set = (p: Partial<Me>) => { play('tap'); patch((s) => ({ me: { ...s.me, ...p } })); };
  const got = TITLES.map((t) => t.ok(save)), own = ITEMS.filter((i) => save.items.includes(i.id));
  return (
    <Page title="プロフィール" back={where === 'island' ? '島に戻る' : '町に戻る'}>
      <section className="id-card">
        <Face look={save.look} size={92} />
        <div><p>{TITLES[me.title]!.name}</p><h2>{save.nickname || '名前のない旅人'}</h2><q>{HELLOS[me.hello]}</q></div>
        <Emblem me={me} size={46} />
      </section>
      <section className="stats">
        <p><small>クリア</small><b>{save.clears}</b></p><p><small>最高連鎖</small><b>{save.best}</b></p><p><small>戦利品</small><b>{save.items.length}<span>/{ITEMS.length}</span></b></p><p><small>フレンド</small><b>{save.friends.length}</b></p>
      </section>
      <div className="row"><button className="main" onClick={() => open({ kind: 'avatar' })}>姿を変える</button><button onClick={() => open({ kind: 'friends', tab: 'show' })}>自分のカードを見せる</button></div>
      <label className="field">呼び名（この端末の中だけ。カードにはのりません）<input maxLength={10} value={save.nickname} autoComplete="off" onChange={(e) => patch(() => ({ nickname: e.target.value }))} /></label>
      <h3>友達のカードに出るもの</h3>
      <fieldset className="pick"><legend>旗印</legend>
        <div className="pick-row">{EMBLEMS.map((e, i) => <button key={e.name} className="mark" aria-pressed={me.emblem === i} aria-label={e.name} onClick={() => set({ emblem: i })}><Emblem me={{ emblem: i, color: me.color }} size={40} /></button>)}</div>
        <div className="pick-row" style={{ marginTop: 10 }}>{COLORS.map((c, i) => <button key={c} className="swatch" style={{ background: c }} aria-label={`色 ${i + 1}`} aria-pressed={me.color === i} onClick={() => set({ color: i })} />)}</div>
      </fieldset>
      <fieldset className="pick"><legend>あいさつ</legend><div className="pick-row">{HELLOS.map((h, i) => <button key={h} className="opt" aria-pressed={me.hello === i} onClick={() => set({ hello: i })}>{h}</button>)}</div></fieldset>
      <fieldset className="pick"><legend>称号（{got.filter(Boolean).length} / {TITLES.length}）</legend><div className="pick-row">{TITLES.map((t, i) => <button key={t.name} className="opt" disabled={!got[i]} aria-pressed={me.title === i} onClick={() => set({ title: i })}>{got[i] ? t.name : '？？？'}<small>{t.how}</small></button>)}</div></fieldset>
      <fieldset className="pick"><legend>いちばんの宝物</legend><div className="pick-row">
        <button className="opt" aria-pressed={!me.fav} onClick={() => set({ fav: '' })}>えらばない</button>
        {own.map((i) => <button key={i.id} className={`opt r${i.rarity}`} aria-pressed={me.fav === i.id} onClick={() => set({ fav: i.id })}>{i.name}</button>)}
      </div></fieldset>
    </Page>
  );
}

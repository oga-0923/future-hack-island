// 保護者・先生向け。ここだけは学校の言葉で、何を学べるかを正直に書く
import { PLACES } from '../content/places';
import { READY, setsOf } from '../content/sets';
import { missed } from '../engine/run';
import type { Phase, SubjectId } from '../content/types';
import { useGame } from '../store';
import { Page } from './Pages';

const SUBJECT: Record<SubjectId, string> = { math: '数学', science: '理科', social: '社会', japanese: '国語', english: '英語' };
export function About() {
  const save = useGame((s) => s.save);
  return (
    <Page title="大人の方へ">
      <p>FUTURE HACK ISLAND は、中学校の5教科を、島の仕掛けを開ける遊びとして体験するゲームです。遊ぶ人の画面には、教科名や学年を出していません。何を学んでいるかは、このページで確かめられます。</p>
      <section><h3>場所と内容</h3>
        {PLACES.map((p) => (
          <div key={p.id} className="topic">
            <h4>{p.name}：{SUBJECT[p.id]}</h4>
            <p className="fine">{p.resident.name}のモデル：{p.model}</p>
            {([1, 2, 3, 4] as Phase[]).map((ph) => {
              const sets = setsOf(p.id, ph);
              if (!sets.length) return null;
              const cur = save.places[p.id], m = missed(p.id, ph, save.first);
              return <div key={ph}><p><b>Phase {ph}（{ph === 4 ? '中学の知識で考えられる、高校1年の内容' : `中学${ph}年の範囲`}）</b>{!READY[ph] && ' 制作中'}</p><ul>{sets.map((s) => <li key={s.id} className={cur.cleared.includes(s.id) ? 'ok' : ''}>{s.topic}<small>「{s.code}」{cur.cleared.includes(s.id) ? ' 全問正解ずみ' : ''}</small></li>)}</ul>{m.length > 0 && <p className="fine">初めて見たときに間違えた問題：{m.length}問</p>}</div>;
            })}
          </div>
        ))}
      </section>
      <section><h3>進み方</h3>
        <p>1つの範囲に12問あり、挑戦するたびに8問がランダムに出ます。前回間違えた問題は、次の挑戦に必ず入ります。8問を1回で全問正解すると、次に話しかけたとき別の範囲になります。Phase の全セットを終えると、初見で間違えた問題だけを8問ずつ解き直し、それも終えると次の Phase に進みます。Phase 4 は、高校1年の内容を、画面の「スキャン」で見られる決まりと中学の知識で考える形にしたものです。解いた問題は、日をおいて島に「残響」として戻ります（間隔をあけた復習）。</p>
      </section>
      <section><h3>マイタウン</h3>
        <p>遊んで集めたポイント（ビット）と飾りで、自分の町と家の中をデザインする場所です。5教科とは別に、配置や色、形を考える創作を楽しめます。友達に見せるときは、本人が「町のカード」（QRコード付きの画像）か合言葉を手わたしします。入っているのは町と家の中の様子、キャラクターの姿だけで、呼び名や町の名前、学習の記録は入りません。通信、チャット、知らない人とのつながりはありません。</p>
      </section>
      <section><h3>安心して遊んでもらうために</h3>
        <ul className="plain">
          <li>課金、広告、ランキングはありません。宝箱は遊ぶと必ずもらえるもので、お金では引けず、同じものは出ません。中身は見た目だけです。</li>
          <li>毎日続けないと失うもの、期間限定で消えるものはありません。</li>
          <li>25分ごとと22時以降に、休むきっかけを知らせます（設定で切れます）。</li>
          <li>名前や学校は聞きません。記録はこの端末の中だけにあり、外には送りません。</li>
        </ul>
      </section>
      <p className="fine">内容は中学校学習指導要領（平成29年告示）をもとにした下書きで、監修前です。まちがいがあるかもしれません。</p>
    </Page>
  );
}

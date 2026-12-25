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
        <p>遊んで集めたポイント（ビット）と飾りで、自分の町と家の中をデザインする場所です。5教科とは別に、配置や色、形を考える創作を楽しめます。</p>
      </section>
      <section><h3>フレンドとグループ</h3>
        <p>友達に見せるときは、本人が「町のカード」（QRコード付きの画像）か合言葉を手わたしします。入っているのは、町と家の中の様子、キャラクターの姿、選択式の旗印・称号・あいさつ・宝物、同じ人のカードだと見分けるためのでたらめな番号だけです。呼び名や町の名前など、自由に書いた言葉は入りません。称号には「クリア10回」など、遊んだ量の目安になるものがあり、どれを出すかは本人が選びます。</p>
        <p>グループは、受け取ったカードを自分の端末の中で整理するためのもので、ほかの人には見えません。通信、チャット、検索、知らない人とのつながりはありません。フレンドの姿が町に遊びに来ることがありますが、カードをもとにした演出で、本人が動かしているものではありません。</p>
      </section>
      <section><h3>安心して遊んでもらうために</h3>
        <ul className="plain">
          <li>課金、広告、ランキングはありません。宝箱は遊ぶと必ずもらえるもので、お金では引けず、同じものは出ません。中身は見た目だけです。</li>
          <li>町の釣りには、1000回に1回だけ出る品があります。エサは島での CLEAR でだけもらえ、ゲーム内のビットでもお金でも買えません。出る割合は、釣りの画面にすべて書いています。期限も、1日の回数の催促もありません。</li>
          <li>毎日続けないと失うもの、期間限定で消えるものはありません。</li>
          <li>25分ごとと22時以降に、休むきっかけを知らせます（設定で切れます）。</li>
          <li>名前や学校は聞きません。記録はこの端末の中だけにあり、外には送りません。</li>
        </ul>
      </section>
      <p className="fine">内容は中学校学習指導要領（平成29年告示）をもとにした下書きで、監修前です。まちがいがあるかもしれません。</p>
    </Page>
  );
}

export function Policy() {
  return (
    <Page title="利用のきまりとプライバシー">
      <p className="fine">2026年12月25日 作成。ベータ版のため、変わることがあります。</p>
      <section><h3>このゲームについて</h3><ul className="plain">
        <li>株式会社AMITOA が作っている、無料のベータ版です。課金と広告はありません。</li>
        <li>内容は監修前の下書きで、まちがいがあるかもしれません。成績や入試の判断には使わないでください。</li>
        <li>不具合で記録が消えることがあります。設定の「記録の引きつぎ」で、ファイルに保存できます。</li>
        <li>予告なく、内容を変えたり、止めたりすることがあります。</li>
      </ul></section>
      <section><h3>集めない情報</h3><ul className="plain">
        <li>氏名、学校、メールアドレス、位置は聞きません。登録もありません。</li>
        <li>遊んだ記録、呼び名、町、フレンド、グループは、この端末のブラウザの中だけに保存し、わたしたちには届きません。</li>
        <li>読みこんだ写真は、QRコードを読むためだけに端末の中で使い、保存も送信もしません。</li>
        <li>アクセス解析や、広告のための追跡は入れていません。</li>
      </ul></section>
      <section><h3>外の会社とつながるところ</h3><ul className="plain">
        <li>ゲームのファイルは GitHub Pages（GitHub社）から、文字の形は Google Fonts（Google社）から届きます。そのとき、一般のウェブサイトと同じように、IPアドレスやブラウザの種類が各社に伝わります。</li>
      </ul></section>
      <section><h3>友達とカードを交換するとき</h3><ul className="plain">
        <li>知っている友達とだけ交換してください。SNSなど、だれでも見られる所にはのせないでください。</li>
        <li>渡したカードは、あとから取り消せません。</li>
        <li>友達のカードや画面を、勝手に広めないでください。</li>
      </ul></section>
      <section><h3>記録を消すには</h3><p>設定の「記録を消す」で、この端末の記録がすべて消えます。書き出したファイルや、友達に渡したカードは消えません。</p></section>
      <section><h3>問い合わせ</h3><p><a href="https://oga-0923.github.io/amitoa-website/#contact" target="_blank" rel="noreferrer">株式会社AMITOA の問い合わせ先</a>。18歳未満の方は、保護者の方といっしょに連絡してください。</p><p><a href="./licenses.txt" target="_blank" rel="noreferrer">使っているソフトウェアのライセンス</a></p></section>
    </Page>
  );
}

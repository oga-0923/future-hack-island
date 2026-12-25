import type { SubjectId } from './types';

export interface Resident {
  name: string;
  role: string;
  look: { skin: string; hair: string; hairColor: string; top: string; bottom: string; extra: string };
}
export interface Place {
  id: SubjectId;
  /** 場所の名前。何が待っているかは書かない（自分で確かめてもらう） */
  name: string;
  color: string;
  resident: Resident;
  /** 名前のもとになった人（保護者・先生向けのページにだけ出す） */
  model: string;
  intro: string[];
  /** 装置が動いた直後 */
  booted: string;
  /** 会うたびのひと言 */
  chat: string[];
  /** Phase が上がったときの変化 */
  upgrades: [string, string];
}
export const PLACES: Place[] = [
  {
    id: 'math', name: '星見の丘', color: '#4C8DFF', model: 'ルネ・デカルト（1596〜1650年）',
    resident: { name: 'デカル・トオル', role: '星の観測者', look: { skin: '#f0c7a0', hair: 'long', hairColor: '#3b2c2a', top: '#31539b', bottom: '#26334d', extra: 'ruler' } },
    intro: ['いいところに来た。観測台の光が、反射板に当たらなくなったんだ。', '光はまっすぐにしか進まない。だから、2つのつまみで通り道は全部決まる。', '感覚でいい。動かしてみてくれ。'],
    booted: '光が通った！ ……待て、丘の下から何か浮かんでくる。ロックだ。8つある。',
    chat: ['星は動いて見えるけど、動き方にはきまりがある。そこが好きなんだ。', '昨日の自分が見えなかったものが、今日は見える。そういう夜がある。', 'きみが開けるたびに、望遠鏡の見える範囲が広がっていく。'],
    upgrades: ['観測ドームが銀色に変わり、光の輪が回りはじめた。', '観測ドームが金色に輝き、空に星図が浮かんだ。'],
  },
  {
    id: 'science', name: '灯台のふもと', color: '#22B08A', model: 'マイケル・ファラデー（1791〜1867年）',
    resident: { name: 'ファラ・デイジ', role: '灯台守', look: { skin: '#d9a47c', hair: 'bun', hairColor: '#b5542e', top: '#1f8a6e', bottom: '#44505c', extra: 'goggles' } },
    intro: ['灯台が消えたままなの。発電機は回ってるのに。', '流れが多すぎると切れるし、少なすぎると点かない。ちょうどを探したい。', '計器は信用できる。あとは、あなたのカンと手でやってみて。'],
    booted: '点いた！ ……ねえ、足もとが光ってる。ロックが8つ。ずっと下に隠れてたんだ。',
    chat: ['見えないものほど、ちゃんと動いてる。それを見つけるのが仕事。', '失敗した記録も捨てないよ。いちばん役に立つから。', '灯台の光、前より遠くまで届いてる。気づいてた？'],
    upgrades: ['灯台が高くなり、光が2本になった。', '灯台に金の冠がつき、光が島じゅうをめぐりはじめた。'],
  },
  {
    id: 'social', name: '潮風市場', color: '#F08A3C', model: 'アダム・スミス（1723〜1790年）',
    resident: { name: 'アダム・スミレ', role: '市場の世話役', look: { skin: '#f3d3b3', hair: 'bob', hairColor: '#7a5aa8', top: '#e08a45', bottom: '#5a4636', extra: 'scarf' } },
    intro: ['いらっしゃい。果実ジュースの値段が決まらなくて、困っているんです。', '高いと売れ残る。安いと足りなくて、けんかになる。', '並ぶ人と、箱の数。両方を見ながら、折り合う値段を探してもらえますか。'],
    booted: 'ぴったりです！ ……あら、屋台の裏から光が。ロックが8つも。',
    chat: ['ここには、世界中の荷物が集まります。荷物には、必ず話がついてくるんですよ。', '昔の看板を集めているんです。古いほど、今とのつながりが見えて面白い。', '船が増えました。うわさを聞いて来たそうですよ。'],
    upgrades: ['時計塔が立ち、市場に旗がひるがえった。', '金の時計塔が鳴り、港に大きな帆船が着いた。'],
  },
  {
    id: 'japanese', name: '霧の渡し', color: '#D9547A', model: '清少納言（平安時代中期）',
    resident: { name: 'セイナ・ゴン', role: '渡し守', look: { skin: '#f6d9c2', hair: 'long', hairColor: '#1f1b24', top: '#c9486d', bottom: '#4b2b45', extra: 'brush' } },
    intro: ['橋が落ちてしまったの。この橋、材料が言葉でできているのよ。', '言いたいことだけでは、宙に浮く。支えるものと、つなぐものがいる。', 'あなたが、ほんとうに納得できる組み合わせを選んで。'],
    booted: '渡れる……！ 見て、霧の中に光が8つ。あれは、橋のロックね。',
    chat: ['朝の霧は、いいものよ。見えないぶん、よく聞こえる。', '同じ景色でも、言葉を変えると別の場所になる。', '橋を渡る人が増えたわ。あなたの足音も、すぐ分かる。'],
    upgrades: ['橋に朱色のらんかんと灯籠がついた。', '橋が金色に輝き、大きなアーチがかかった。'],
  },
  {
    id: 'english', name: '三つ塔の丘', color: '#8B6CF0', model: 'ウィリアム・シェイクスピア（1564〜1616年）',
    resident: { name: 'シェイ・クスピ', role: '劇団の脚本家', look: { skin: '#a9744f', hair: 'curly', hairColor: '#2b1d18', top: '#6d51c9', bottom: '#2d2a45', extra: 'ruff' } },
    intro: ['やあ、いいところに！ 伝言ドローンが、言うことを聞かないんだ。', '外の海の言葉でしか動かない。しかも「あれ」じゃ通じない。', '光っている塔へ飛ばしたい。言葉を選んでくれる？'],
    booted: '飛んだ！ ……おっと、塔の下が光った。8つのロックだ。芝居みたいな展開だね。',
    chat: ['言葉がひとつ通じると、世界がひとつ増える。これ、次の芝居のせりふにしようかな。', 'まちがえたせりふのほうが、客は覚えてるものさ。', '塔から手紙が届いてる。きみ宛てかもしれないよ。'],
    upgrades: ['3つの塔に旗と灯りがつき、空に光の輪が浮かんだ。', '塔が金の屋根になり、空を光の橋がつないだ。'],
  },
];
export const place = (id: SubjectId): Place => PLACES.find((p) => p.id === id)!;

export const GUIDE: Resident = { name: 'レオナ・ダビ', role: '島の設計者', look: { skin: '#e9bd96', hair: 'short', hairColor: '#8d8f98', top: '#26364f', bottom: '#6b5844', extra: 'beret' } };

import type { SubjectId } from './types';

/** 監修前の下書き */
export const DRAFT = true;

export interface Resident {
  name: string;
  role: string;
  bio: string;
  look: { skin: string; hair: string; hairColor: string; top: string; bottom: string; extra: string };
}
export interface Subject {
  id: SubjectId;
  name: string;
  place: string;
  color: string;
  unitId: string;
  resident: Resident;
}

export const SUBJECTS: Subject[] = [
  {
    id: 'math', name: '数学', place: '座標の岬', color: '#4C8DFF', unitId: 'linear',
    resident: {
      name: 'デカル・トオル', role: '測量士',
      bio: 'モデルはルネ・デカルト（1596〜1650年、フランス）。位置を数の組で表す考え方を『幾何学』で示し、図形と式を結びつけました。いま使っている座標のもとになった考え方です。',
      look: { skin: '#f0c7a0', hair: 'long', hairColor: '#3b2c2a', top: '#31539b', bottom: '#26334d', extra: 'ruler' },
    },
  },
  {
    id: 'science', name: '理科', place: '発電の谷', color: '#22B08A', unitId: 'ohm',
    resident: {
      name: 'ファラ・デイジ', role: '電気技師',
      bio: 'モデルはマイケル・ファラデー（1791〜1867年、イギリス）。製本の仕事をしながら本を読んで学び、のちに電磁誘導を発見しました。発電機の原理です。',
      look: { skin: '#d9a47c', hair: 'bun', hairColor: '#b5542e', top: '#1f8a6e', bottom: '#44505c', extra: 'goggles' },
    },
  },
  {
    id: 'social', name: '社会', place: '潮風市場', color: '#F08A3C', unitId: 'market',
    resident: {
      name: 'アダム・スミレ', role: '市場の世話役',
      bio: 'モデルはアダム・スミス（1723〜1790年、スコットランド）。『国富論』で、一人ひとりの取引が市場を通して社会全体につながる仕組みを論じました。',
      look: { skin: '#f3d3b3', hair: 'bob', hairColor: '#7a5aa8', top: '#e08a45', bottom: '#5a4636', extra: 'scarf' },
    },
  },
  {
    id: 'japanese', name: '国語', place: '言の葉の渡し', color: '#D9547A', unitId: 'argument',
    resident: {
      name: 'セイナ・ゴン', role: '随筆家',
      bio: 'モデルは清少納言（平安時代中期）。『枕草子』で、身のまわりのものごとを鋭く観察し、自分の見方を短い言葉で書き残しました。',
      look: { skin: '#f6d9c2', hair: 'long', hairColor: '#1f1b24', top: '#c9486d', bottom: '#4b2b45', extra: 'brush' },
    },
  },
  {
    id: 'english', name: '英語', place: '伝言の丘', color: '#8B6CF0', unitId: 'comparison',
    resident: {
      name: 'シェイ・クスピ', role: '劇団の脚本家',
      bio: 'モデルはウィリアム・シェイクスピア（1564〜1616年、イギリス）。『ハムレット』などの戯曲で知られ、その言い回しは今の英語にも残っています。',
      look: { skin: '#a9744f', hair: 'curly', hairColor: '#2b1d18', top: '#6d51c9', bottom: '#2d2a45', extra: 'ruff' },
    },
  },
];
export const subject = (id: SubjectId): Subject => SUBJECTS.find((s) => s.id === id)!;

export const GUIDE: Resident = {
  name: 'レオナ・ダビ', role: '島の設計者',
  bio: 'モデルはレオナルド・ダ・ヴィンチ（1452〜1519年、イタリア）。絵画、解剖、機械の設計まで、分野をまたいで観察を重ねました。',
  look: { skin: '#e9bd96', hair: 'short', hairColor: '#8d8f98', top: '#26364f', bottom: '#6b5844', extra: 'beret' },
};

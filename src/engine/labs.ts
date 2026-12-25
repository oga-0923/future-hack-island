// 5つの装置のルール（画面と3Dから使う。純粋関数だけ）

/** 星見の丘: 光の直線 y = ax + b が、2つの反射板を通ればよい */
export const LINEAR = [
  { points: [[1, 3], [3, 5]], say: 'まずは近くの反射板。光を右上がりにしよう。' },
  { points: [[2, 4], [6, 2]], say: '次は下り坂の光だ。傾きをマイナスにするとどうなる？' },
  { points: [[2, 1], [4, 4]], say: '最後は急な角度。始まりの高さは、水面より下かもしれない。' },
] as { points: [number, number][]; say: string }[];
export const onLine = (a: number, b: number, [x, y]: [number, number]): boolean => Math.abs(a * x + b - y) < 1e-6;
export const linearOk = (i: number, a: number, b: number): boolean => LINEAR[i]!.points.every((p) => onLine(a, b, p));

/** 灯台のふもと: 電圧と抵抗で、目標の電流に合わせる */
export const OHM = [
  { target: 0.3, fixR: 20, fixV: null, parallel: null, say: '抵抗は 20 Ω で固定。電圧だけで 0.3 A に合わせて。' },
  { target: 0.2, fixR: null, fixV: 8, parallel: null, say: '今度は電圧が 8 V で固定。どの抵抗なら 0.2 A になる？' },
  { target: 0.7, fixR: null, fixV: 12, parallel: 30, say: '抵抗が2列（並列）。上の列は 30 Ω。下の列を選んで、合計を 0.7 A に。' },
] as { target: number; fixR: number | null; fixV: number | null; parallel: number | null; say: string }[];
export const VOLTS = [2, 4, 6, 8, 10, 12];
export const OHMS = [10, 20, 30, 40, 60];
export function current(i: number, v: number, r: number): { total: number; upper: number; lower: number } {
  const s = OHM[i]!;
  const lower = v / r;
  const upper = s.parallel ? v / s.parallel : 0;
  return { total: Math.round((lower + upper) * 1000) / 1000, upper, lower };
}
export const ohmOk = (i: number, v: number, r: number): boolean => Math.abs(current(i, v, r).total - OHM[i]!.target) < 1e-6;

/** 潮風市場: 需要と供給がつり合う価格を探す */
export const MARKET = [
  { d: 60, s: 0, say: 'ふつうの日です。買いたい人と、並べる品の数が同じになる値段を探してください。' },
  { d: 80, s: 0, say: '猛暑です。同じ値段でも、買いたい人が増えました。つり合う値段はどう動くでしょう。' },
  { d: 60, s: -20, say: '不作の年です。売り手が出せる量が減りました。値段と、売れる量を見てください。' },
] as { d: number; s: number; say: string }[];
export const demand = (i: number, price: number): number => Math.max(0, MARKET[i]!.d - price / 10);
export const supply = (i: number, price: number): number => Math.max(0, price / 10 + MARKET[i]!.s);
export const marketOk = (i: number, price: number): boolean => demand(i, price) === supply(i, price) && demand(i, price) > 0;

/** 霧の渡し: 主張を支える根拠と理由づけを選ぶ（先頭が正解） */
export interface Card {
  text: string;
  note?: string;
}
export const ARGUMENT: { claim: string; say: string; evidence: Card[]; reason: Card[] }[] = [
  {
    claim: '島の夜道に、灯りを増やすべきだ。', say: 'まずは一枚目。確かめられる事実を選んでみて。',
    evidence: [
      { text: '先月、夜道で転んだ人が十二人いた。' },
      { text: '夜道は、とにかくこわい。', note: '気持ちは分かる。でも、確かめられる事実ではないね。' },
      { text: '島の灯りは、丸い形をしている。', note: '事実だけれど、増やす理由とつながっていない。' },
    ],
    reason: [
      { text: '灯りがあれば、足もとの段差に気づける。' },
      { text: '灯りは、昔から使われてきた。', note: '古くからあることは、「増やすべき」の説明にならない。' },
      { text: '転ぶ人は、注意が足りない。', note: 'それだと「注意しよう」という別の主張になってしまう。' },
    ],
  },
  {
    claim: '市場は、朝に開くのがよい。', say: '二枚目。似た言葉が入っていても、支えているとは限らないよ。',
    evidence: [
      { text: '買い物客の七割が、午前中に来ている。' },
      { text: '朝の海は、とても美しい。', note: '美しさは、市場の時間の理由になるだろうか。' },
      { text: '市場には、店が二十軒ある。', note: '店の数は、時間帯と関係がない。' },
    ],
    reason: [
      { text: '客の多い時間に開けば、多くの人が利用できる。' },
      { text: '朝は、一日の始まりだ。', note: '正しいけれど、「よい」理由の説明が足りない。' },
      { text: '午後に来る人は、少ないほうがよい。', note: '客が少ないほうがよい、とは言っていない。' },
    ],
  },
  {
    claim: '新しい橋は、石で作るべきだ。', say: '最後は選びにくいはず。主張と、いちばん深く関わるものを。',
    evidence: [
      { text: '木の橋は、この十年で三回流された。' },
      { text: '石の橋は、写真で見ると格好いい。', note: '見た目の感想。流されない橋がほしい、という話と離れている。' },
      { text: '島には、木がたくさん生えている。', note: 'むしろ「木で作ろう」という主張の根拠になりそう。' },
    ],
    reason: [
      { text: '石は重く、増水しても流されにくい。' },
      { text: '石は、どこにでも落ちている。', note: '材料が手に入る理由にはなる。でも「流された」事実とつながらない。' },
      { text: '流された橋は、もう古かった。', note: 'それなら「新しい木の橋」でもよいことになる。' },
    ],
  },
];
export const argumentOk = (i: number, e: string | null, r: string | null): boolean => ARGUMENT[i]!.evidence[0]!.text === e && ARGUMENT[i]!.reason[0]!.text === r;

/** 三つ塔の丘: 文を完成させると、ドローンがその塔へ飛ぶ */
export type Tower = 'A' | 'B' | 'C';
export const TOWERS: Record<Tower, number> = { A: 3, B: 5, C: 7 };
export interface EnglishRound {
  target: Tower;
  say: string;
  before: string;
  mid?: string;
  after: string;
  slots: { text: string; note?: string }[][];
  /** 選んだ言葉の番号から、ドローンの行き先（通じない文なら null） */
  go(picks: number[]): Tower | null;
}
export const ENGLISH: EnglishRound[] = [
  {
    target: 'C', say: '光っている塔へ飛ばしたい。3つの中で、どんな塔だろう？',
    before: 'Go to the', after: 'tower of the three.',
    slots: [[{ text: 'tallest' }, { text: 'shortest' }, { text: 'taller', note: '“the taller of the three” では、どれのことか決まらない。3つの中の1つは、最上級で言う。' }]],
    go: ([p]) => (p === 0 ? 'C' : p === 1 ? 'A' : null),
  },
  {
    target: 'B', say: 'まん中の塔だ。AとC、両方と比べれば1つに決まる。',
    before: 'Go to the tower. It is', mid: 'Tower A, but it is', after: 'Tower C.',
    slots: [
      [{ text: 'taller than' }, { text: 'shorter than' }, { text: 'the tallest', note: 'than がないので、比べる相手につながらない。' }],
      [{ text: 'shorter than' }, { text: 'taller than' }, { text: 'the shortest', note: 'than がないので、比べる相手につながらない。' }],
    ],
    go: ([p, q]) => (p === 2 || q === 2 ? null : (['A', 'B', 'C'] as Tower[]).find((t) => (p === 0 ? TOWERS[t] > TOWERS.A : TOWERS[t] < TOWERS.A) && (q === 0 ? TOWERS[t] < TOWERS.C : TOWERS[t] > TOWERS.C)) ?? null),
  },
  {
    target: 'A', say: '最後は than を使わない言い方。「…ほど高くない」はどう言う？',
    before: 'Go to the tower. It is', after: 'Tower B.',
    slots: [[{ text: 'not as tall as' }, { text: 'as tall as' }, { text: 'not taller as', note: 'as と as のあいだは、もとの形（tall）のまま。' }]],
    go: ([p]) => (p === 0 ? 'A' : p === 1 ? 'B' : null),
  },
];
export const ROUNDS = 3;

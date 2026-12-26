# FUTURE HACK ISLAND

眠っている島を起こす3Dアドベンチャー。中身は中学生向けの5教科。設計の根拠は `docs/DESIGN.md`。

## 守ること
- **遊ぶ人の画面に、勉強の気配を出さない。** 問題・正解・復習・教科名・学年などは使わない（言いかえの表は DESIGN.md 3章、検査は `tests/content.test.ts`）。例外は `src/ui/About.tsx`（大人の方へ）だけで、そこには教科と範囲を正直に書く。
- どの場所で何が学べるかを、ゲームの中で言わない。
- 対象は12〜15歳。子ども扱いせず、対等に話す。
- 進み方（8つ1組、1回で全部、初見のミスだけ再戦、PHASE UP）は `src/engine/run.ts`。変えるときはテストも直す。
- 失わせてつなぎとめる仕組み、ランキング、お金で引くくじは入れない。課金はまだ入れない。
- 個人情報は取らない。保存は端末の中だけ。
- 中身はオリジナルだけ。数の答えは `tests/content.test.ts` の CHECK に検算の式を足す。監修前は `DRAFT = true`。

## 作り
- Vite + React 19 + React Three Fiber + zustand。TypeScript strict。
- `src/content` 中身（places / phase1 / phase2 / phase3 / phase4 / later / items。`make.ts` は短く書く部品）／`src/engine` ルール（純粋関数）／`src/world` 3D（landmarks に育つ建物・飾り・火花）／`src/ui` 画面と音
- マイタウン: `content/goods.ts`（品物と建物の形）、`engine/town.ts`（置く・買う・替える・歩く）、`world/town.tsx` と `world/model.ts`（3D）、`ui/TownUi.tsx`（画面）。品物を足すときは goods.ts に1行足すだけで、3D・絵・ショップに出る（`engine/code.ts` の CODE_IDS の最後にも足す。並べかえると、配られた合言葉が読めなくなる）
- セットを足すとき: `phase1〜4.ts` に8つ、`more1〜4.ts` に4つ、合わせて12個で1組。挑むときは `pick` が8つ選ぶ（Phase 2 の並び順は `sets.ts` の ORDER2）。その PHASE が5か所ともそろったら `sets.ts` の `READY` を true にする

- 見た目: 決まりは DESIGN.md「見た目の決まり」。形はすべて `Part[]` のデータで、部品は `content/build.ts`、素材（描いた絵の束）は `world/skin.ts`、組み立ては `world/model.ts`、置くのは `<Build>`（`world/parts.tsx`）。町の品は `content/shapes-town.ts`、家の中は `shapes-home.ts`、建物は `house.ts`、地面と木は `world/ground.tsx`、人は `world/person.tsx`、画面の中の絵は `world/portrait.ts`。`model()` は id で覚えるので、形を直したらページを読みなおす
- CSS は、置き方が `ui/style.css`、素材（紙・板・真ちゅう）が `ui/finish.css`。`.s1` のような短い名前は、必ず親の名前を付けて書く（別の画面に効いてしまう）
- 画面を切りかえるボタンは、`ui/Scene.tsx` の `travel()` を通す（演出と、二重押しの防止）。CSS の演出は `.k-door` などの名前を使う
- 釣り: `engine/fish.ts`（割合と値段。根拠は DESIGN.md「釣りの数値」）、`ui/Fish.tsx`、3D は `world/town.tsx` の Rod。**エサはビットでもお金でも売らない。** 品物を足すと `gold-` の黄金版も自動でできるので、CODE_IDS に両方足す（128個まで）
- 島と町は1つの世界に並ぶ。町にいるときの座標は、島の座標から TOWN_Z を引いたもの。橋は `world/bridge.tsx` と `world/layout.ts`
- 舟のひとことは `content/tips.ts`（24字まで）
- フレンド・グループ・プロフィール: `engine/social.ts`、`content/profile.ts`、`ui/Friends.tsx`、`ui/Profile.tsx`。合言葉に入れてよいのは、選択式のものだけ
- 開発者画面: `dev.html` と `src/dev`（`npm run dev` → `/dev.html`、ビルドは `npm run build:dev` → `dist-dev`）。完成した記録は `full.ts`、全画面の一覧は `screens.ts`。**画面や Panel の種類を足したら `screens.ts` にも1行足す**（`tests/dev.test.ts` が抜けを知らせる）。保存先は `future-hack-island-dev` で、ふつうの記録とは別。公開用の `npm run build` には入らない

## 公開のしかた
- GitHub Pages: ユーザー画面 `https://oga-0923.github.io/future-hack-island/`、開発者画面 `…/dev/`。`main` に push すると `.github/workflows/pages.yml` が検査とビルドをして、両方を出す（**push = 公開**）。手元で同じ形を作るのは `npm run build:site` → `site/`

### AMITOA のHPにも載せるとき（まだ載せていない）
公開先は AMITOA のHPの下（`https://oga-0923.github.io/amitoa-website/hack-island/`）。HPは push するとすぐ公開される。
1. `npm run licenses`（部品を変えたとき）→ `npm test` → `npm run build`
2. `git clone https://github.com/oga-0923/amitoa-website.git` を作業用の場所に作り、`node scripts/homepage.mjs <そのフォルダ>`
3. 中を確かめ、ユーザーの了解をもらってから commit と push

## 動かし方
- Node は `~/.local/node/bin`。`PATH=$HOME/.local/node/bin:$PATH npm run dev / test / build`
- Claude のプレビューは `~/Downloads` を読めない。スクラッチパッドへビルドして確かめる。開発ビルドだけ `window.__fhi` がある。

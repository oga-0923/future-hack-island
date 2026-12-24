# FUTURE HACK ISLAND

中学生向けの5教科3D学習ゲーム。設計の根拠は `docs/DESIGN.md`。

## 守ること
- 対象は12〜15歳。子ども扱いしない。命令・説教・幼い言い回しを使わない。漢字かな交じりの普通の文で書く。
- 体験 → まとめ → 問題 の順。ただし体験はとばせる。
- ランキング、連続ログインの罰、期間限定であおる表示は入れない。
- 個人情報は取らない。保存は端末の中だけ。
- 問題はオリジナルだけ。すべて `tests/` で形と答えを検査する。監修前は `DRAFT = true`。
- 既存ゲームのキャラクター・画面・音楽をまねしない。課金はまだ入れない。

## 作り
- Vite + React 19 + React Three Fiber + zustand。TypeScript strict。
- `src/content` 学習内容（データ）／`src/engine` 判定・復習（純粋関数）／`src/world` 3D／`src/ui` 画面
- 単元を足すとき: `content/units/<教科>.ts` に追加 → 装置を `world/devices.tsx` と `ui/LabPanel.tsx` に追加 → `curriculum.ts` の `unitId` を設定

## 動かし方
- Node は `~/.local/node/bin`。`PATH=$HOME/.local/node/bin:$PATH npm run dev / test / build`
- Claude のプレビューは `~/Downloads` を読めない。スクラッチパッドへビルドして確かめる。開発ビルドだけ `window.__fhi` がある。

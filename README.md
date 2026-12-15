# Brew Works 2

ビール醸造の放置・運搬ゲーム「Brew Works」の続編。スマホ縦画面のブラウザゲーム。

- 技術：Vite + TypeScript、絵は SVG パーツを Canvas に焼いて描く
- 画風ルールと仕様の経緯：[HANDOFF.md](HANDOFF.md)

## 動かし方

```sh
npm install
npm run dev      # 開発サーバー
npm run build    # dist/ に書き出し
npm test         # 小さなテスト（配置・セーブ・辞書・判定・自動プレイ）
npm run sim      # 画面なしの自動プレイ（腕前ごとの比較表）
npm run e2e      # build のあと：実際の指の操作で確認
npm run shots    # build のあと：スクショを docs/dev/shots/ に撮る
```

土台のしくみ（ミニゲームのつなぎ方、`window.__game` など）は [docs/dev/README.md](docs/dev/README.md)。

## フォルダ

- `src/` … ゲーム本体（`core/` 中身、`data/` 配置・辞書・数値、`view/` 描画、`input/` 指、`minigames/`、`art/` 色・パーツ）
- `bw1/` … Brew Works 1 の最終版（参考。`pwa_old/` は古いPWA一式）
- `bw2/` … 2 の画風試作（flat2.py など）
- `tools/` … 自動プレイでのバランス確認

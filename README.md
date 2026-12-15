# Brew Works 2

ビール醸造の放置・運搬ゲーム「Brew Works」の続編。スマホ縦画面のブラウザゲーム。

- 技術：Vite + TypeScript、絵は SVG パーツを Canvas に焼いて描く
- 画風ルールと仕様の経緯：[HANDOFF.md](HANDOFF.md)

## 動かし方

```sh
npm install
npm run dev      # 開発サーバー
npm run build    # dist/ に書き出し
```

## フォルダ

- `src/` … ゲーム本体（`src/art/` に色・パーツ・焼き込み）
- `bw1/` … Brew Works 1 の最終版（参考。`pwa_old/` は古いPWA一式）
- `bw2/` … 2 の画風試作（flat2.py など）
- `tools/` … 自動プレイでのバランス確認

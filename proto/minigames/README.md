# ミニゲーム試作（8種）

手触り（気持ちいいか）を確かめるためだけの見本。本編のコードではない。
設計：`docs/design/06-minigames.md`、音：`docs/design/sound.md`、見た目：`docs/visual/`（太いふち・ステンレス・フラット）。

## 動かす
```
npm install
npx vite -c vite.proto.config.ts         # 開発サーバー
npx vite build -c vite.proto.config.ts   # → dist-proto/
node tools/inline-proto.mjs              # → dist-proto/minigames.html（1ファイル。スマホでそのまま開ける）
```

## 中身（src/proto/minigames/）
| ファイル | 作業 | 指 | 判定の関数 |
|---|---|---|---|
| games/mill.ts | 粉砕 | 長押し（緑で離す・行きすぎると詰まる） | judgeMill |
| games/mash.ts | 糖化 | 長押し＝加熱、離す＝冷める。少し遅れて効く | judgeMash |
| games/hops.ts | 煮沸・ホップ | 目印で上にスワイプ | judgeThrow / judgeHops |
| games/racking.ts | おりびき | 長押しで開ける。ベージュ→金色で離す（音も変わる） | judgeRacking |
| games/kegfill.ts | ケグに詰める | 長押し。満タンの線で離す（音の高さが上がる） | judgeKeg |
| games/kegwash.ts | ケグ洗浄 | こする → 長押しで殺菌 | judgeWash |
| games/pour.ts | 注ぐ | 長押し。離したあと泡が少し盛り上がる | judgePour |
| games/leak.ts | トラブル：配管もれ | タップ（もぐらたたき） | judgeLeak |

- 調整値は各ファイルの先頭（`// ---- 調整値 ----`）。「もっと簡単に」はここを変える。
- 共通：`draw.ts`（ふち付きの図形・部屋の背景・エフェクト）、`sfx.ts`（WebAudio 合成の効果音・長押し中の音・振動）、`main.ts`（メニュー・判定の演出・コイン・コンボ・知識カード）。
- 判定はどれも純粋な関数（10章）。本編の `MiniGame` の形（土台スレッド）には、down/move/up を press-start/drag/press-end に読みかえる薄いつなぎで載せられる。

## 知識カード
- 正本は `docs/design/zukan.md` の 2章の表（116枚）。`node tools/cards-from-zukan.mjs` で `src/data/knowledge-cards.json` を作る。
- 各ゲームの `cards` に関係するカードの id を並べる。パーフェクトで、まだ持っていないカードを順に出す（全部持っていたら残りからランダム）。
- 何かを追加するときは、その知識カードも表に足す（決定 2026-12-16）。

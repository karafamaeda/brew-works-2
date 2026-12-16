# ゲームの土台（しくみの説明）

設計書（`docs/design/`）の 01・03・09・10章、`branding.md`（日英）を土台として形にしたもの。
**絵・数値・工程は仮**。見た目スレッド・数値表スレッド・ミニゲーム試作スレッドの成果で差しかえる前提。

## 全体の流れ

```
入力（指・マウス）→ input/ → main.ts が振り分け
                                 ├ ミニゲーム中 → minigames/（MiniGame）
                                 ├ 吹き出し・ボタン → core/model.ts の complete()
                                 └ ドラッグ・ホイール → view/camera.ts
中身は 1/10 秒きざみ：core/model.ts の step(state, 0.1)
描画は毎フレーム：view/render.ts（state を見て描くだけ）
```

- **中身と描画を分けた**：`core/` は DOM を使わない。だから Node で自動プレイ・テストができる。
- **乱数は種つき**（`core/rng.ts`）。乱数の状態もセーブに入るので、同じ種なら同じ結果。

## フォルダ

| 場所 | 中身 |
|---|---|
| `src/core/state.ts` | セーブされる中身（コイン・設備数・作業の列 など） |
| `src/core/model.ts` | 進行。**今は仮の最小ループ**（仕込み→発酵→ケグ詰め→注ぐ→洗浄） |
| `src/core/layout.ts` + `src/data/layout.ts` | 配置データ（列・段だけ）→ 座標を計算（09章） |
| `src/core/save.ts` | セーブ・ロード・書き出し文字列。版（v）と移行表つき |
| `src/core/i18n.ts` + `src/data/strings.ts` | 言葉の辞書。日英を並べて書く。`t('key', {n: 3})` |
| `src/core/sim.ts` | 自動プレイ（腕前・反応・作業時間を変えて速回し） |
| `src/core/minigame.ts` | ミニゲームの差し込み口 |
| `src/input/` | 指の見分け（タップ・長押し・スワイプ・ドラッグ）。判定部分は純粋な関数 |
| `src/view/camera.ts` | 画面の移動。ドラッグ＋慣性、左右は列にそろう、`focusOn` で飛ぶ |
| `src/view/render.ts` | 描画、画面外の矢印、上のコイン帯、下のボタン帯、設定パネル（仮） |
| `src/art/` | パレット、SVG パーツ、焼き込み（SVG→Canvas は1回だけ） |
| `src/data/tuning.ts` | 仮の数値。数値表ができたら置きかえ |

## 画面の決まり
- 論理サイズ 390×800（スマホ縦）。上のコイン帯 56px、下のボタン帯 72px、その間だけマップ（01章「重ならないためのルール」）。
- マップは 3列（左・真ん中・右）× 6段。1列＝1画面の幅。1段 150px。数字は `DEFAULT_LAYOUT` で変えられる。
- 区画を足す・動かす：`src/data/layout.ts` に1行足すだけ。`half: 0|1` で1段を左右に分けられる。
- 設備を増やす：`state.counts.tanks` などを増やすと、区画の中で自動で並び直す。

## 指の動き（03章 3-1）
| 指 | 届く入力 | 使いどころ |
|---|---|---|
| すぐ離す | `tap` | 選ぶ（吹き出し・ボタン） |
| 180ms 止まって押す | `press-start` → `press-end`（`dur` ms） | 作業（ミニゲーム） |
| 速く払う | `swipe`（`dx, dy, vx, vy`） | 材料を投げる |
| ゆっくり動かす | `drag` → `drag-end` | 画面の移動 |
| PC | ホイール＝スクロール、←→キー＝列の移動 | |

## ミニゲームのつなぎ方
`src/core/minigame.ts` の形で作り、`registerMiniGame(作業の種類, () => makeXxx())` で登録する。
今は全作業に仮の「長押しして緑で離す」（`src/minigames/hold.ts`）が入っている。

```ts
interface MiniGame {
  id: string;
  start(ctx: { rng; t; sfx; params? }): void;
  update(dt: number): void;
  render(g: CanvasRenderingContext2D, box: { x, y, w, h }): void; // マップの上に重ねて描く
  onInput(ev: GameInput): void; // 座標は box の左上が 0,0
  done(): 'perfect' | 'good' | 'miss' | null;
}
```
- 判定は `judgeXxx(...) => Grade` の純粋な関数に分けて、`tests/` にテストを書く（10章）。
- ミニゲーム中も時間は進む（オーバークック式の忙しさ）。お客さんが帰ったら自動で閉じる。

## 自動プレイ・テスト用の口 `window.__game`
1 と同じ名前。ブラウザのコンソールや Playwright から使う。

| 名前 | 中身 |
|---|---|
| `state` / `jobs` / `layout` / `camera` | 今の中身 |
| `step(秒)` | 描画なしで進める |
| `simulate(秒, {perfect, react, work, easy, seed})` | 自動プレイ。結果の表を返す |
| `complete(jobId, 'perfect')` / `startJob(jobId)` | 作業を終える／ミニゲームを開く |
| `pause()` / `focus('shop')` / `setScale(3)` / `setLang('en')` / `setEasy(true)` | 場面づくり |
| `save()` / `load()` / `reset(種)` / `exportState()` / `importState(文字列)` | セーブまわり |

URL：`?fresh=1`（セーブを読まない）、`?seed=7`、`?lang=en`。

画面なしで回すなら `npm run sim -- 秒 種`（Node だけで動く）。

## まだ入れていないもの（次の段階）
- 放置中の収入（08章：25%・最大4時間・おかえり画面）。セーブに `savedAt` は入っている。
- 音（WebAudio の合成。sound.md）。ミニゲームの `sfx()` は今は空。
- スタッフ配置・強化・図鑑の画面（ボタンは「まだ作っていません」を出す）。
- 規模アップの工事演出、物が飛ぶ演出（流れのデータ `FLOWS` は用意済み）。

## スクショ（`npm run shots`）
| | | |
|---|---|---|
| ![](shots/01-start.png) | ![](shots/03-shop.png) | ![](shots/03b-arrows.png) |
| 最初（真ん中の列・下） | 店（お客さんと「注ぐ」） | 画面外の作業は端に矢印 |
| ![](shots/05-right.png) | ![](shots/06-minigame.png) | ![](shots/07-settings-en.png) |
| 右の列（準備中の看板） | 仮ミニゲーム | 英語・設定 |

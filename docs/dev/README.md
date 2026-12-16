# 試作1：1つの醸造所で遊べる（2026-12-16）

土台の上に、最初の遊べる形をのせた。**1つの醸造所で**
仕込み（ミル→糖化→煮沸）→ 冷却（自動）→ 発酵 → おりびき（スタイル判定）→ ケグ詰め → 冷蔵庫 → タップ（自動でつなぐ）→ 注いで売る → 空ケグ → 洗浄
を回し、**規模アップ（自家醸造 → ナノ醸造所）を1回**できるところまで。

| 何 | どこ | 元にしたもの |
|---|---|---|
| 進行（中身） | `src/core/model.ts`・`state.ts`（セーブ版2） | 02・04・05章 |
| チュートリアル（S01〜S15 をまとめたもの） | `src/core/tutorial.ts` | `docs/design/tutorial.md` |
| 数値 | `src/data/tuning.ts` が `data/balance.json` を読む | PR #12 |
| スタイル・材料（規模1の6種・7材料）とレシピ判定 | `src/data/tuning.ts` の `judgeStyle` | zukan.md・balance.json |
| 作業ごとの知識カード | `src/data/jobcards.ts` | PR #11 の cards |
| ミニゲーム（試作の7種をそのまま使う） | `src/minigames/proto.ts`（つなぎ） | PR #11 |
| マップの絵（B 建物の断面・太いふち） | `src/view/world.ts` | docs/visual v3 |
| 上下の帯・パネル（仕込み・仕入れ・強化・図鑑・発見・設定） | `src/view/ui.ts` | 01章・visual |

- 1ファイル版（スマホでそのまま開ける）：`npm run bundle` → `dist/brew-works-2.html`
- 自動プレイ：`npm run sim`（チュートリアルも最後まで進む）。テスト：`npm test`、指の操作：`npm run build && npm run e2e`、スクショ：`npm run shots`
- URL：`?fresh=1`（はじめから）、`?skiptut=1`（チュートリアルなし）、`?lang=en`

## 試作で決めたこと（設計とちがう所）
- 規模2の値段は **10万コイン**（balance.json は 140万）。10分前後で届くように。お客さんの間隔 7〜13秒・待ち30秒も試作の値。
- 材料は「仕込みの吹き出し → 材料を選ぶパネル」で選ぶ（台本の「袋をスワイプ」はまだ）。
- ケグはタップへ自動でつなぐ（台本 S08 と同じ。手でつなぐのは後で）。
- 1回の注文＝2杯（balance の cups_per_group）。ケグ1本で20回。
- 醸造長のひとことは**上**に出す（指で隠れないルール）。台本では左下。
- ミニゲームの中の文字は日本語だけ（英語は後で）。
- ミニゲームは「たまに・任意」（2026-12-16 オーナー決定）。ふだんの仕事はタップ1回で完了。今はホップ挑戦（材料画面の緑ボタン）だけ。トラブル・イベントは次。

## まだ入れていないもの
スタッフ・強化（規模アップ以外）・放置収入・BGM・配管もれ・特注・2号店以降。区画は看板だけ。

![](shots/04-shop-taproom.png)

---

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
| ![](shots/01-start.png) | ![](shots/03-mill.png) | ![](shots/04-shop-taproom.png) |
| はじまり（醸造長のひとこと） | ミニゲーム（粉砕） | 店（お客さん・タップ） |
| ![](shots/05-discover.png) | ![](shots/07-kegwash.png) | ![](shots/10-scale2.png) |
| スタイル発見 | 左の列：ケグ洗浄 | 規模2（タンク4本） |

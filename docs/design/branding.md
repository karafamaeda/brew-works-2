# 名前・ロゴ・日英切り替え

状態：名前は暫定決定、ロゴは C（看板）に決定して仕上げ中、日英切り替えは相談中

## 1. ゲームの名前

### 暫定の決定（2026-12-16 オーナー）
**Homebrew to Factory**（ホームブリュー・トゥ・ファクトリー）。副題は「自家醸造から、工場まで。」
- 「育っていく醸造所」の雰囲気を名前で出したい、というオーナーの希望から。
- 暫定なので、公開前にもう一度見直す。開発中の呼び名は「BW2」のまま（リポジトリ名も変えない）。

### 検討した候補
- Brew Works（数字なし）／Brew Works 2：1とのつながりは残るが、育つ感じは伝わらない。
- 「〇〇から〇〇へ」の形：Homebrew to Mega、Bucket to Brewery、20L to 20,000L、Garage to Giga、One Pint to a Million、Bucket to Factory、Garage to Factory。
- そのほか：Brewery Rise、Brewtopia、Tank by Tank、Brew Boom、Pint to Plant、ビール工房、増築中！、醸造長の成り上がり、ちいさな醸造所。

### 名前かぶりの確認（2026-12-15〜16、Web検索）
- 「Homebrew to Factory」という名前のゲームは見つからなかった。
- 同じ名前やよく似た名前があるので避けたもの：Beer Factory（Steam に2本）、Brew Up、HopUp、Keep Brewing、Brewer、Brews & Kings（なので Kettle to Kingdom も外した）、Brew Town、Brew Story、Brewmaster、Brewery Boss、Idle Brewery 系、TapBrew、Brewpub Simulator、Fiz、Brew Crafters、Homebrewers。
- ※商標の正式な調査ではない。ストアに出す前に、特許庁の J-PlatPat で確認する。

## 2. ロゴ

画風ルール（HANDOFF 4-1）どおり：色はパレット内だけ、影は1段（右下にずらす）、光は左上、グラデーションと輪郭線なし。
文字はフォントからパスに変換してあるので、フォントがなくても同じ見た目で出る。
「HOMEBREW to」を小さく、「FACTORY」を大きくして、**文字の大きさでも育っていく感じ**を出している。

### 決定：C 看板（2026-12-16 オーナー）
後ろのケトルを外し、両サイドをリアル寄りのホップ（苞が重なった毬花＋ギザギザの葉）と麦の穂（大麦の粒＋のぎ）にした。

![ロゴ C](logo/logo-c-sign.png)

### 比べた案
![ロゴ案](logo/preview.png)

| 案 | 中身 | ファイル |
|---|---|---|
| A だんだん大きく | バケツ → タンク → 工場と、絵が左から右へ大きくなる。名前の意味が絵でも伝わる | [logo-a-grow.svg](logo/logo-a-grow.svg) |
| B ジョッキ | FACTORY の O が泡つきジョッキ。ホップの葉つき。いちばんポップ | [logo-b-mug.svg](logo/logo-b-mug.svg) |
| **C 看板（採用）** | 木の看板＋ホップと麦の穂。店っぽさがいちばん強い | [logo-c-sign.svg](logo/logo-c-sign.svg) |

- アプリアイコン（ホーム画面・ファビコン）は、小さなバケツと大きなタンクの組み合わせ：[icon.svg](logo/icon.svg)。32px でも形が分かる。
- B のジョッキの O は A に足してもよい（A＋B の合わせ技）。
- タイトル画面では、ロゴの絵がバケツ → タンク → 工場と順に出てくる演出が合う（画面の章で決める）。

使ったフォント（どちらも商用可の SIL OFL。ライセンス文は `tools/logo/`）
- 英字：Lilita One
- 日本語：M PLUS Rounded 1c Black

作り直すとき：`tools/logo/gen.mjs`（Node＋opentype.js）。手順は `tools/logo/README.md`。

## 3. 日本語と英語の切り替え

### 方針（案）
- **はじめは端末の言語で決める**（日本語の端末なら日本語、それ以外は英語）。設定画面でいつでも切り替えられる。1と同じ。
- **ロゴは日英共通で英字の「HOMEBREW to FACTORY」**。日本語のときは副題「自家醸造から、工場まで。」、英語のときは副題なし（名前が英語なので要らない）。
- 文章は全部「言葉の辞書」ファイルにまとめる（日本語と英語を並べて書く）。画面のコードに文章を直接書かない。
- ビールのスタイル名は英語の正式名を元にする（IPA、Stout、Hefeweizen など）。日本語ではカタカナ表記（ヴァイツェン など）。
- 材料名も同じ（Pilsner Malt／ピルスナーモルト、Citra／シトラ）。
- 図鑑の説明文・知識カードは、**日本語を先に完成させて、英語は公開前にまとめて訳す**（勉強の中身はかおるさんの日本語が元になるので）。
- 数字の単位はゲーム内では共通（L、杯、°C）。コインの a, b, c 表記も共通。
- 英語の文章は日本語より長くなりやすいので、ボタンやカードは長い方に合わせて作る。

### 決めてほしいこと
1. ロゴ C の細部（ホップと麦の量・向き）
2. 日英切り替えの方針：上のままでよいか

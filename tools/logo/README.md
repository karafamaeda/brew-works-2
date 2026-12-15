# ロゴの書き出し

`docs/design/logo/` の SVG を作るスクリプト。文字はフォントからパスに変換する。

```sh
mkdir -p tools/logo/fonts && cd tools/logo/fonts
curl -LO https://raw.githubusercontent.com/google/fonts/main/ofl/lilitaone/LilitaOne-Regular.ttf
curl -LO https://raw.githubusercontent.com/google/fonts/main/ofl/mplusrounded1c/MPLUSRounded1c-Black.ttf
cd .. && npm i --no-save opentype.js && node gen.mjs ../../docs/design/logo
```

フォントのライセンス（SIL OFL）は `OFL-*.txt`。

// dist-proto/index.html の JS を埋め込んで1ファイルにする（スマホでそのまま開ける）
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2] || 'dist-proto';
let html = readFileSync(`${dir}/index.html`, 'utf8');
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/, (_, p) =>
  `<script type="module">${readFileSync(`${dir}/${p}`, 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
writeFileSync(`${dir}/minigames.html`, html);
console.log('wrote', `${dir}/minigames.html`, html.length);

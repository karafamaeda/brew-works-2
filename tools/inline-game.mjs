// 本編を1ファイルにする（スマホでそのまま開ける・アーティファクトで公開する用）
// 使い方：npx vite build --base ./ && node tools/inline-game.mjs → dist/brew-works-2.html
import { readFileSync, writeFileSync } from 'node:fs';
const dir = 'dist';
let html = readFileSync(`${dir}/index.html`, 'utf8');
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/, (_, p) =>
  `<script type="module">${readFileSync(`${dir}/${p}`, 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/, (_, p) => `<style>${readFileSync(`${dir}/${p}`, 'utf8')}</style>`);
html = html.replace(/<link rel="icon"[^>]*>\n?/, '');
writeFileSync(`${dir}/brew-works-2.html`, html);
console.log('wrote', `${dir}/brew-works-2.html`, html.length, html.includes('assets/') ? '(まだ外部ファイルあり)' : '');

// docs/design/zukan.md の知識カードの表 → src/data/knowledge-cards.json
// 表が正本。カードを足したら `node tools/cards-from-zukan.mjs` を実行する。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const md = readFileSync('docs/design/zukan.md', 'utf8');
const sec = md.slice(md.indexOf('\n## 2. 知識カード'), md.indexOf('\n## 3. '));
const cards = [];
let group = '';
for (const line of sec.split('\n')) {
  const h = line.match(/^### (.+?)（\d+）/);
  if (h) { group = h[1].replace(/・追加$/, ''); continue; }
  const m = line.match(/^\| (k_[a-z0-9_]+) \| (.+?) \| (.+?) \| (.+?) \|$/);
  if (m) cards.push({ id: m[1], group, title: m[2], body: m[3], unlock: m[4] });
}
const ids = new Set();
for (const c of cards) { if (ids.has(c.id)) throw new Error('同じ id: ' + c.id); ids.add(c.id); if (c.title.length > 15) console.warn('見出しが長い:', c.id, c.title); if (c.body.length > 120) console.warn('本文が長い:', c.id, c.body.length); }
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/knowledge-cards.json', JSON.stringify(cards, null, 1) + '\n');
console.log(cards.length, '枚 →', 'src/data/knowledge-cards.json');

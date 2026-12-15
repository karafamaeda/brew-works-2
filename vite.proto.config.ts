// ミニゲーム試作ページのビルド：npx vite build -c vite.proto.config.ts → dist-proto/
import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  root: 'proto/minigames',
  build: { outDir: '../../dist-proto', emptyOutDir: true, assetsInlineLimit: 100000000, modulePreload: false },
});

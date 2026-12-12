import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Menulis daftar semua file hasil build → dipakai sw.js agar seluruh aplikasi tersimpan untuk offline.
const assetList = {
  name: 'jejakpola-asset-list',
  apply: 'build',
  generateBundle(_opts, bundle) {
    const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html');
    this.emitFile({ type: 'asset', fileName: 'asset-list.json', source: JSON.stringify({ version: pkg.version, build: Date.now(), files }) });
  },
};

export default defineConfig({
  base: './',
  plugins: [assetList],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    outDir: 'dist',
    target: 'es2019', // aman untuk WebView Android 8 yang sudah diperbarui
    chunkSizeWarningLimit: 800, // three.js dimuat terpisah (lazy) hanya di layar Tangga Pola
  },
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node',
  },
});

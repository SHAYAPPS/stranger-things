import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { NAME } from './src/name';
// One self-contained index.html: open it from disk, host it anywhere.
export default defineConfig({
  base: './',
  plugins: [{ name: 'game-name', transformIndexHtml: (h) => h.replaceAll('%NAME%', NAME) }, viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 4000, cssCodeSplit: false },
  server: { host: '127.0.0.1', port: 5173 },
});

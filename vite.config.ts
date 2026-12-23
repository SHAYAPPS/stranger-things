import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { ABOUT, NAME } from './src/name';
/** The game itself goes to the end of the page, behind the dark porch of the first screen: that one is there while the rest is still on its way. */
const scriptLast = (): Plugin => ({
  name: 'script-last',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, files) {
      for (const f of Object.values(files)) {
        if (f.type !== 'asset' || !f.fileName.endsWith('.html')) continue;
        const s = String(f.source),
          a = s.indexOf('<script type="module"'),
          b = s.indexOf('</script>', a) + 9,
          e = s.lastIndexOf('</body>');
        if (a >= 0 && b > a && e > b) f.source = s.slice(0, a) + s.slice(b, e) + s.slice(a, b) + s.slice(e);
      }
    },
  },
});
// One self-contained index.html: open it from disk, host it anywhere.
export default defineConfig({
  base: './',
  plugins: [
    { name: 'game-name', transformIndexHtml: (h) => h.replaceAll('%NAME%', NAME).replaceAll('%ABOUT%', ABOUT) },
    viteSingleFile(),
    scriptLast(),
  ],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 4000, cssCodeSplit: false },
  server: { host: '127.0.0.1', port: 5173 },
});

// node tests/shot.mjs "<query>" out.png [w] [h]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = createRequire('/usr/local/lib/node_modules/')('playwright');
}
const [, , q, out, w = 1280, h = 720] = process.argv;
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => {
  if (m.type() === 'error' || (m.type() === 'warning' && !m.text().includes('ReadPixels')) || m.text().startsWith('LAB'))
    console.log(m.type(), m.text().slice(0, 1500));
});
p.on('pageerror', (e) => console.log('PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')));
await p.goto('http://127.0.0.1:5173/?' + q);
await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }).catch(() => console.log('timeout'));
console.log(await p.evaluate(() => window.__ready));
await p.screenshot({ path: out });
await b.close();

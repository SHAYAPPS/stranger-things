// node tests/shots.mjs outdir name1 "query1" name2 "query2" ...   several stills at once, in parallel pages
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = createRequire('/usr/local/lib/node_modules/')('playwright');
}
const [, , dir, ...a] = process.argv;
const W = +(process.env.W || 1280),
  H = +(process.env.H || 720),
  base = process.env.BASE || 'http://127.0.0.1:5173/';
const jobs = [];
for (let i = 0; i < a.length; i += 2) jobs.push([a[i], a[i + 1]]);
await Promise.all(
  jobs.map(async ([n, q]) => {
    const t = Date.now(),
      b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await b.newPage({ viewport: { width: W, height: H } });
    p.on('console', (m) => {
      const x = m.text();
      if (m.type() === 'error' || (m.type() === 'warning' && !x.includes('ReadPixels')) || x.startsWith('LAB')) console.log(n, x.slice(0, 900));
    });
    p.on('pageerror', (e) => console.log(n, 'PAGEERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')));
    await p.goto(base + '?' + q);
    await p.waitForFunction(() => window.__ready, null, { timeout: 100000 }).catch(() => console.log(n, 'timeout'));
    await p.screenshot({ path: `${dir}/${n}.png` });
    await b.close();
    console.log(n, ((Date.now() - t) / 1000).toFixed(1) + 's');
  }),
);

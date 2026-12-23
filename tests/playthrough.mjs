// Plays the season with the built-in automated player. Usage: node tests/playthrough.mjs [episodes] [timeoutSeconds]
// Each episode runs in its own page, two at a time (PAR), and every scene must finish without an error. CAMS=1 also lists shots where somebody stood in the way of the camera.
import { createRequire } from 'module';
import { existsSync, readFileSync } from 'fs';
import { createServer } from 'http';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const eps = (process.argv[2] || '1,2,3,4,5,6,7,8').split(',').map(Number),
  limit = +(process.argv[3] || 240) * 1000,
  par = +(process.env.PAR || 2);
let base = process.env.BASE,
  srv;
if (!base) {
  const f = new URL('../dist/index.html', import.meta.url);
  if (!existsSync(f)) {
    console.error('Run "npm run build" first, or set BASE to a dev server');
    process.exit(1);
  }
  const html = readFileSync(f);
  srv = createServer((_, r) => {
    r.setHeader('content-type', 'text/html');
    r.end(html);
  }).listen(0);
  base = `http://127.0.0.1:${srv.address().port}/`;
}
const br = await pw.chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
});
let bad = 0;
async function one(ep) {
  const p = await br.newPage({ viewport: { width: 320, height: 180 } }),
    errs = [];
  p.on('pageerror', (e) => errs.push('page error: ' + e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 700)));
  if (process.env.CAMS)
    await p.addInitScript(() => {
      window.__cams = [];
    });
  const t0 = Date.now();
  await p.goto(`${base}?bot=1&q=low&only=1&ep=${ep}&sc=${process.env.SC || 0}`);
  let log = [],
    done = false,
    what = '',
    same = 0;
  while (!done && Date.now() - t0 < limit) {
    await new Promise((r) => setTimeout(r, 1000));
    const s = await p.evaluate(() => ({ log: window.__log || [], bot: window.__bot || {} })).catch(() => null);
    if (!s) continue;
    log = s.log;
    done = log.some((l) => l.done);
    const w = (s.bot.what || '') + Math.round(s.bot.dist || 0);
    same = w === what ? same + 1 : 0;
    what = w;
    if (same > 40) break;
  }
  const bot = await p
    .evaluate(() => {
      const g = window.__g,
        P = g?.E.player;
      return { ...window.__bot, pos: P?.pos?.toArray?.().map((v) => +v.toFixed(2)), mode: P?.mode, t: Math.round(g?.E.t || 0) };
    })
    .catch(() => ({}));
  const sc = log.filter((l) => l.n),
    fails = sc.filter((l) => !l.ok);
  const ok = done && !fails.length && !errs.length;
  if (!ok) bad++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} episode ${ep}: ${sc.filter((l) => l.ok).length} scenes in ${((Date.now() - t0) / 1000).toFixed(0)} s${done ? '' : '  STOPPED AT ' + bot.what + ' pos ' + bot.pos + ' ' + bot.mode + ' dist ' + (bot.dist || 0).toFixed?.(1)}`,
  );
  for (const l of sc) console.log(`   ${l.ok ? 'ok  ' : 'FAIL'} ${l.e}.${l.i} ${l.n}${l.ok ? `  (${l.t} s of play)` : '\n' + l.err}`);
  for (const n of bot.notes || []) console.log('   note:', n);
  if (process.env.CAMS) for (const c of await p.evaluate(() => window.__cams).catch(() => [])) console.log('   shot:', c);
  for (const e of [...new Set(errs)].slice(0, 6)) console.log('   error:', e);
  await p.close();
}
const q = [...eps];
await Promise.all(
  Array.from({ length: Math.min(par, q.length) }, async () => {
    while (q.length) await one(q.shift());
  }),
);
await br.close();
srv?.close();
console.log(bad ? `${bad} episode(s) need work` : 'Every episode plays through.');
process.exit(bad ? 1 : 0);

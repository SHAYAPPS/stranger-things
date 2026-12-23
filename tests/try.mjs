// Runs one sandbox scene (src/tries) and takes pictures of it. node tests/try.mjs <name> [seconds,seconds,...] ["extra=query&bits"]
// OUT=folder for the pictures, W=640, Q=low|high. Without times it only plays the scene with the test player and says whether it worked.
import { each, finish, open, settle, sheets } from './lib.mjs';
const [, , name, ts = '', extra = ''] = process.argv,
  out = process.env.OUT || '/tmp',
  W = +(process.env.W || 640),
  times = ts ? ts.split(',').map(Number) : [];
if (!name) {
  console.log('which one? node tests/try.mjs <name> [times] [query]');
  process.exit(1);
}
let bad = 0;
await each([0], 1, async () => {
  const p = await open(`bot=1&try=${name}&q=${process.env.Q || 'low'}${times.length ? '&watch=1' : ''}${extra ? '&' + extra : ''}`, {
      view: { viewport: { width: W, height: Math.round(W * 0.5625) } },
      log: name,
    }),
    files = [];
  const over = () => p.evaluate(() => (window.__log || []).some((l) => l.done));
  for (const [i, t] of times.entries()) {
    await p.evaluate(
      (t) =>
        new Promise((res) => {
          const E = window.__g?.E,
            T0 = performance.now(),
            go = () => {
              const d = window.__g?.dir();
              if ((d && d.t >= t) || d?.dead || performance.now() - T0 > 60000) return (E && (E.ff = 0), res());
              if (E) ((E.draw = false), (E.ff = Math.max(1, Math.min(12, Math.ceil((t - (d?.t || 0)) * 30)))));
              setTimeout(go, 0);
            };
          go();
        }),
      t,
    );
    await settle(p);
    await p.waitForTimeout(120);
    const f = `${out}/try-${name}-${String(i).padStart(2, '0')}.png`;
    await p.screenshot({ path: f });
    files.push(f);
    console.log(f, await p.evaluate(() => window.__bot?.what || ''));
  }
  if (!times.length) {
    await p.waitForFunction(() => (window.__log || []).some((l) => l.done), null, { timeout: 90000 }).catch(() => 0);
    const l = await p.evaluate(() => window.__log);
    console.log(JSON.stringify(l), (await over()) ? '' : 'did not finish: ' + (await p.evaluate(() => window.__bot?.what)));
    if (!l.some((x) => x.ok)) bad++;
  }
  for (const e of new Set(p.errs)) (bad++, console.log('ERROR', e));
  if (files.length > 1) console.log('sheet:', sheets(files, `${out}/try-${name}`, +(process.env.COL || 3)).join(' '));
  await p.close();
});
await finish(bad ? 1 : 0);

// Contact sheets of real play, at the pace a person would see it. node tests/sheet.mjs outdir name "ep.sc@t,t,t" "ep.sc@*15" ...
// sc is a scene id ("1.three-plates@4,9") or its number counted from 0. Times are seconds into the scene; *15 means a picture every 15 seconds until the scene ends (MAX pictures, 24 unless set).
// WAIT=60 seconds until the level must stand (more on a busy computer). W=640 width, Q=low|high, COL=3, ROW=4, PAR=2 pages at once. UI=0 hides the interface.
import { each, finish, open, settle, sheets } from './lib.mjs';
const [, , out, name, ...jobs] = process.argv,
  W = +(process.env.W || 640),
  H = Math.round(W * 0.5625),
  MAX = +(process.env.MAX || 24),
  files = [];
let bad = 0;
await each(jobs, +(process.env.PAR || 2), async (j, ji) => {
  const [es, ts] = j.split('@'),
    [ep, sc] = es.split('.'),
    step = ts.startsWith('*') ? +ts.slice(1) : 0,
    times = step ? Array.from({ length: MAX }, (_, i) => 3 + i * step) : ts.split(',').map(Number);
  let p;
  try {
    p = await open(`bot=1&watch=1&only=1&q=${process.env.Q || 'low'}&ep=${ep}&sc=${sc}`, { view: { viewport: { width: W, height: H } }, log: es });
    await p.waitForFunction(() => window.__g?.E.world, null, { timeout: +(process.env.WAIT || 60) * 1000 });
    if (process.env.UI === '0') await p.addStyleTag({ content: '.ui{visibility:hidden!important}' });
    for (const [i, t] of times.entries()) {
      const t0 = Date.now(),
        r = await p.evaluate(
          ([t, id]) =>
            new Promise((res) => {
              const E = window.__g.E,
                T0 = performance.now();
              E.draw = false;
              const go = () => {
                const d = window.__g.dir(),
                  here = d && d.label.startsWith(id + ' ') && !d.dead;
                if (!here || d.t >= t || performance.now() - T0 > 60000)
                  return ((E.ff = 0), res({ here, line: `${d?.label} t=${d?.t.toFixed(1)} ${window.__bot?.what || ''}` }));
                E.ff = Math.max(1, Math.min(12, Math.ceil((t - d.t) * 30)));
                setTimeout(go, 0);
              };
              go();
            }),
          [t, `${ep}.${sc}`],
        );
      if (!r.here) {
        if (!step) console.log(`${name}_${ji}_${i} the scene was over before ${t} s`);
        break;
      }
      await settle(p);
      const f = `${out}/${name}_${ji}_${String(i).padStart(2, '0')}.png`;
      await p.waitForTimeout(120);
      await p.screenshot({ path: f });
      files.push([ji, i, f]);
      console.log(`${name}_${ji}_${i}`, r.line, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
  } catch (e) {
    bad++;
    console.log('FAIL', j, e.message.slice(0, 200));
  }
  for (const e of [...new Set(p?.errs || [])].slice(0, 5)) (bad++, console.log('ERROR', es, e));
  await p?.close();
});
files.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
if (files.length)
  console.log(
    'sheets:',
    sheets(
      files.map((f) => f[2]),
      `${out}/${name}`,
      +(process.env.COL || 3),
      +(process.env.ROW || 4),
    ).join(' '),
  );
await finish(bad ? 1 : 0);

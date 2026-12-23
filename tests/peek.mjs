// Screenshots at chosen moments of a real play session. node tests/peek.mjs outdir ep sc t1,t2,t3 [name] ; times are seconds of game time; env AUTO=1 lets the automated player steer, SPEED= steps per frame between shots
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const [, , out, ep, sc, ts, name = 'p'] = process.argv,
  W = +(process.env.W || 1280),
  H = +(process.env.H || 720),
  B = process.env.BASE || 'http://127.0.0.1:5173/';
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await br.newPage({ viewport: { width: W, height: H } });
p.on('pageerror', (e) => console.log('ERR', e.message));
p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text().slice(0, 500)));
await p.goto(`${B}?bot=1&watch=1&only=1&q=${process.env.Q || 'high'}&ep=${ep}&sc=${sc}`);
await p.waitForFunction(() => window.__g?.E.world, null, { timeout: 60000 });
for (const [i, t] of ts.split(',').map(Number).entries()) {
  const t0 = Date.now();
  await p.evaluate(
    ([t]) =>
      new Promise((r) => {
        const E = window.__g.E,
          D = window.__g.dir;
        const go = () => {
          const d = D();
          if (!d || d.t >= t) {
            E.ff = 0;
            E.draw = true;
            E.ff = 1;
            for (let k = 0; k < 24 && E.world; k++) E.pool.update(E.world, E.cam.position, E.shot && E.cine ? E.aim : E.player.focus(), 0.05, E.t);
            const n = E.frame + 3;
            const w = () => (E.frame >= n ? ((E.ff = 0), r(0)) : setTimeout(w, 10));
            w();
          } else {
            E.draw = false;
            E.ff = Math.max(1, Math.min(12, Math.ceil((t - d.t) * 30)));
            setTimeout(go, 5);
          }
        };
        go();
      }),
    [t],
  );
  await p.screenshot({ path: `${out}/${name}${i}.png` });
  const inf = await p.evaluate(() => {
    const g = window.__g,
      d = g.dir();
    return `${d?.label} t=${d?.t.toFixed(1)} calls ${g.E.r.info.render.calls} tris ${(g.E.r.info.render.triangles / 1000) | 0}k`;
  });
  console.log(`${name}${i}`, inf, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await br.close();

// Plays the last scene at normal pace and carries on past it: porch light, credits, the shot after the credits, title screen.
// node tests/ending.mjs outdir   (BASE = a running server)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const [, , out] = process.argv,
  B = process.env.BASE || 'http://127.0.0.1:5173/';
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await br.newPage({ viewport: { width: 960, height: 540 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(`${B}?bot=1&watch=1&only=1&end=1&q=high&ep=8&sc=6`);
await p.waitForFunction(() => window.__g?.dir?.(), null, { timeout: 30000 });
/** play on without drawing until `more` seconds after the start of a part, then draw one good frame */
await p.evaluate(() => {
  const E = window.__g.E,
    M = (window.__marks = {});
  const is = {
    credits: () => document.querySelector('.cred')?.classList.contains('v'),
    after: () => E.world?.name?.startsWith('old') || !!E.world?.obj?.signP,
    title: () => !!document.querySelector('.title'),
  };
  const st = E.step.bind(E);
  E.step = (dt) => {
    st(dt);
    for (const k in is) if (M[k] === undefined && is[k]()) M[k] = E.t;
  };
});
const to = (what, more) =>
  p.evaluate(
    ([what, more]) =>
      new Promise((res) => {
        const E = window.__g.E,
          M = window.__marks,
          T0 = performance.now();
        E.draw = false;
        const go = () => {
          const at = M[what];
          if ((at !== undefined && E.t - at >= more) || performance.now() - T0 > 45000) {
            E.ff = 1;
            E.draw = true;
            for (let k = 0; k < 24 && E.world; k++) E.pool.update(E.world, E.cam.position, E.shot && E.cine ? E.aim : E.player.focus(), 0.05, E.t);
            const n = E.frame + 2;
            const w = () =>
              E.frame >= n
                ? ((E.ff = 0), res(`${what}+${more}: ${at === undefined ? 'NEVER' : (E.t - at).toFixed(1)} world=${E.world?.name}`))
                : setTimeout(w, 5);
            w();
          } else {
            E.ff = at === undefined ? 4 : Math.max(1, Math.min(6, Math.ceil((more - (E.t - at)) * 30)));
            setTimeout(go, 0);
          }
        };
        go();
      }),
    [what, more],
  );
let i = 0;
for (const [w, m] of [
  ['credits', 5],
  ['credits', 14],
  ['credits', 27],
  ['credits', 40],
  ['after', 3.4],
  ['after', 9.4],
  ['after', 14.6],
  ['title', 2.5],
]) {
  console.log(await to(w, m));
  await p.screenshot({ path: `${out}/end${i++}.png` });
}
const saved = await p.evaluate(() => localStorage.getItem('porchlight.progress'));
console.log('saved', (saved || '').slice(0, 60), '... done:', /"done":true/.test(saved || ''));
console.log(errs.length ? 'ERRORS ' + errs.slice(0, 3).join(' | ') : 'no errors');
await br.close();
process.exit(errs.length || !/"done":true/.test(saved || '') ? 1 : 0);

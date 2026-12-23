// Contact sheets of real play. node tests/sheet.mjs outdir name "ep.sc@t,t,t" "ep.sc@t,t" ...  Each argument runs in its own page (PAR at a time); frames are 640x360 and joined with PIL.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const [, , out, name, ...jobs] = process.argv,
  W = +(process.env.W || 640),
  H = Math.round(W * 0.5625),
  B = process.env.BASE || 'http://127.0.0.1:5173/',
  PAR = +(process.env.PAR || 3),
  Q = process.env.Q || 'low';
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const files = [];
async function run(j, ji) {
  const [es, ts] = j.split('@'),
    [ep, sc] = es.split('.');
  const p = await br.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('ERR', es, e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CON', es, m.text().slice(0, 400)));
  await p.goto(`${B}?bot=1&watch=1&only=1&q=${Q}&ep=${ep}&sc=${sc}`);
  await p.waitForFunction(() => window.__g?.E.world, null, { timeout: 60000 });
  for (const [i, t] of ts.split(',').map(Number).entries()) {
    const t0 = Date.now();
    const inf = await p.evaluate(
      ([t, sc]) =>
        new Promise((r) => {
          const E = window.__g.E,
            D = window.__g.dir;
          const T0 = performance.now();
          const go = () => {
            const d = D();
            const here = d && d.label.startsWith(sc + ' ');
            if (!d || (here && d.t >= t) || (!here && d.label > sc) || performance.now() - T0 > 60000) {
              E.ff = 0;
              E.draw = true;
              E.ff = 1;
              /* let the lights finish fading in, as they would have in real time */ for (let k = 0; k < 24 && E.world; k++)
                E.pool.update(E.world, E.cam.position, E.shot && E.cine ? E.aim : E.player.focus(), 0.05, E.t);
              const n = E.frame + 2;
              const w = () => {
                if (E.frame >= n) {
                  E.ff = 0;
                  r(`${d?.label} t=${d?.t.toFixed(1)} ${window.__bot?.what || ''}`);
                } else setTimeout(w, 5);
              };
              w();
            } else {
              E.draw = false;
              E.ff = Math.max(1, Math.min(10, Math.ceil((t - d.t) * 40)));
              setTimeout(go, 0);
            }
          };
          go();
        }),
      [t, `${ep}.${sc}`],
    );
    const f = `${out}/${name}_${ji}_${i}.png`;
    await p.screenshot({ path: f });
    files.push([ji, i, f]);
    console.log(`${name}_${ji}_${i}`, inf, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  await p.close();
}
const q = jobs.map((j, i) => [j, i]);
await Promise.all(
  Array.from({ length: PAR }, async () => {
    while (q.length) {
      const [j, i] = q.shift();
      await run(j, i).catch((e) => console.log('FAIL', j, e.message.slice(0, 200)));
    }
  }),
);
await br.close();
files.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const COL = +(process.env.COL || 3),
  PG = COL * +(process.env.ROW || 4);
for (let k = 0; k * PG < files.length; k++)
  execFileSync('python3', [
    '-c',
    `import sys\nfrom PIL import Image\nc=int(sys.argv[1]);o=sys.argv[2];F=sys.argv[3:]\nI=[Image.open(f).convert('RGB') for f in F]\nw,h=I[0].size\nS=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))\n[S.paste(im,((i%c)*w,(i//c)*h)) for i,im in enumerate(I)]\nS.save(o,quality=88)`,
    String(COL),
    `${out}/${name}${k || ''}.jpg`,
    ...files.slice(k * PG, (k + 1) * PG).map((f) => f[2]),
  ]);

// Takes the pictures on the plan page straight from the running game. node tests/plan-shots.mjs outdir [names...]   (BASE = a running server)
// Each: [name, episode, scene, when, keep the interface?]. `when` is seconds into the scene, or 'mini+N': N seconds into the next hands-on moment ('mini2+N' the second one); 'play+N': N seconds after the player gets control; 'say:words': when somebody says them.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const JOBS = [
  ['hero', 8, 3, 30],
  ['ep1', 1, 1, 12.1],
  ['ep2', 2, 0, 12.1],
  ['ep3', 3, 1, 70.2],
  ['ep4', 4, 2, 50.2],
  ['ep5', 5, 3, 44],
  ['ep6', 6, 0, 60.1],
  ['ep7', 7, 2, 20.2],
  ['ep8', 8, 5, 84.1],
  ['above', 3, 1, 48.9],
  ['below', 8, 5, 30.1],
  ['title', 0, 0, '', 1],
  ['episodes', 0, 0, 'Episodes', 1],
  ['phone', 4, 2, 'play+6', 1, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['play-ride', 1, 2, 20.1, 1],
  ['play-hide', 2, 2, 51, 1],
  ['play-drive', 3, 2, 'play+11', 1],
  ['talk', 1, 5, 'say:only one with moths', 1],
  ['talk-phone', 4, 0, 'say:see your lights', 1],
  ['mini-deck', 1, 1, 'mini+3', 1],
  ['mini-tuner', 2, 3, 'mini+1.3', 1],
  ['mini-wires', 3, 0, 'mini+0.9', 1],
  ['mini-bearing', 3, 1, 'mini+1.5', 1],
  ['mini-winch', 3, 3, 'mini+1.4', 1],
  ['mini-film', 4, 1, 'mini+1.2', 1],
  ['mini-hum', 5, 1, 'mini+3', 1],
  ['mini-crayon', 7, 0, 'mini+2.2', 1],
  ['mini-toll', 8, 4, 'mini+1.6', 1],
];
const [, , out, ...only] = process.argv,
  B = process.env.BASE || 'http://127.0.0.1:5173/',
  todo = JOBS.filter((j) => !only.length || only.includes(j[0]));
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(
  Array.from({ length: +(process.env.PAR || 2) }, async () => {
    for (let j; (j = todo.shift());) {
      const [name, ep, sc, when, ui, view] = j,
        t0 = Date.now();
      const p = await br.newPage(view || { viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
      p.on('pageerror', (e) => console.log(name, 'ERR', e.message));
      try {
        if (!ep) {
          /* the title screen, or a menu opened from it */ await p.addInitScript((m) => {
            if (m)
              localStorage.setItem(
                'porchlight.progress',
                JSON.stringify({ seen: Array.from({ length: 5 }, (_, e) => [0, 1, 2, 3, 4, 5].map((k) => e + 1 + '.' + k)).flat(), ep: 5, sc: 1 }),
              );
          }, when);
          await p.goto(B + '?q=high');
          await p.waitForFunction(() => document.querySelector('.title .list'), null, { timeout: 60000 });
          await p.evaluate(() => {
            window.__g.E.draw = false;
          });
          await p.waitForTimeout(1500);
          if (when) {
            await p.getByRole('button', { name: when }).first().click();
            await p.waitForTimeout(500);
          }
          await p.evaluate(
            () =>
              new Promise((res) => {
                const E = window.__g.E;
                for (let k = 0; k < 24; k++) E.pool.update(E.world, E.cam.position, E.aim, 0.05, E.t);
                E.draw = true;
                const n = E.frame + 2,
                  w = () => (E.frame >= n ? ((E.draw = false), res()) : setTimeout(w, 5));
                w();
              }),
          );
          await p.waitForTimeout(700);
          await p.screenshot({ path: `${out}/${name}.png`, timeout: 90000 });
          console.log(name, ((Date.now() - t0) / 1000).toFixed(0) + 's');
          await p.close();
          continue;
        }
        await p.goto(`${B}?bot=1&watch=1&only=1&q=high&ep=${ep}&sc=${sc}`);
        await p.waitForFunction(() => window.__g?.dir?.(), null, { timeout: 60000 });
        const r = await p.evaluate(
          ([when]) =>
            new Promise((res) => {
              const E = window.__g.E,
                D = window.__g.dir,
                T0 = performance.now(),
                mini = typeof when === 'string',
                say = mini && when.startsWith('say:') ? when.slice(4) : '',
                play = mini && when.startsWith('play'),
                more = say ? 1.1 : mini ? +when.split('+')[1] : 0;
              let at = null,
                nth = mini && !say ? +(when.match(/^mini(\d)/)?.[1] || 1) : 1,
                open = false;
              E.draw = false;
              const go = () => {
                const d = D();
                if (
                  mini &&
                  at === null &&
                  (say
                    ? document.querySelector('.ui')?.innerText.includes(say)
                    : play
                      ? !E.cine && E.player.mode !== 'none'
                      : ((o) => {
                          const fresh = o && !open;
                          open = o;
                          return fresh && --nth <= 0;
                        })(!!document.querySelector('.mini.v')))
                )
                  at = E.t;
                const left = mini ? (at === null ? 99 : more - (E.t - at)) : when - (d?.t ?? 1e9);
                if (left <= 0 || !d || performance.now() - T0 > 90000) {
                  E.ff = 1;
                  E.draw = true;
                  for (let k = 0; k < 24; k++) E.pool.update(E.world, E.cam.position, E.shot && E.cine ? E.aim : E.player.focus(), 0.05, E.t);
                  const n = E.frame + 2,
                    w = () =>
                      E.frame >= n
                        ? ((E.ff = 0), (E.draw = false), res(`${d?.label} t=${d?.t.toFixed(1)} ${mini && at === null ? 'NEVER CAME' : ''}`))
                        : setTimeout(w, 5);
                  w();
                } else {
                  E.ff = Math.max(1, Math.min(8, Math.ceil(left * 30)));
                  setTimeout(go, 0);
                }
              };
              go();
            }),
          [when],
        );
        if (!ui) await p.addStyleTag({ content: '.ui{visibility:hidden!important}' });
        await p.waitForTimeout(ui ? 350 : 60);
        await p.screenshot({ path: `${out}/${name}.png`, timeout: 90000 });
        console.log(name, r, ((Date.now() - t0) / 1000).toFixed(0) + 's');
      } catch (e) {
        console.log(name, 'FAILED', e.message.slice(0, 200));
      }
      await p.close();
    }
  }),
);
await br.close();

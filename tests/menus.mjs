// Opens the game the way a person does: title, how to play, settings, start, pause, episode select, back to title. node tests/menus.mjs outdir [desk|phone|end]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = require('/opt/node22/lib/node_modules/playwright');
}
const [, , out = '.', kind = 'desk'] = process.argv,
  B = process.env.BASE || 'http://127.0.0.1:5173/';
const br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await br.newContext(
  kind === 'phone'
    ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: +(process.env.DPR || 1) }
    : { viewport: { width: 1024, height: 576 }, deviceScaleFactor: +(process.env.DPR || 1) },
);
const p = await ctx.newPage(),
  errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
await p.addInitScript((k) => {
  try {
    localStorage.setItem('porchlight.settings', JSON.stringify({ q: 'low', quality: 'low' }));
  } catch {}
  void k;
}, kind);
let n = 0;
const T0 = Date.now(),
  say = (m) => console.log(`${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`);
const draw = (v) =>
  p
    .evaluate((v) => {
      window.__g.E.draw = v;
    }, v)
    .catch(() => 0); /* pictures are only drawn when one is taken: software rendering is slow */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const snap = async (name) => {
  await draw(true);
  await wait(900);
  await p.screenshot({ path: `${out}/menu_${kind}_${n++}_${name}.jpg`, type: 'jpeg', quality: 86, timeout: 20000 });
  say('shot ' + name);
  await draw(false);
};
const click = async (t) => {
  const b = p.getByRole('button', { name: t }).first();
  await b.waitFor({ timeout: 9000 });
  await b.evaluate((e) => {
    e.scrollIntoView({ block: 'center' });
    const r = e.getBoundingClientRect(),
      hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!(hit === e || e.contains(hit))) throw new Error('the button "' + e.textContent + '" is covered or off screen');
    e.click();
  });
};
try {
  await p.goto(B + `?q=${process.env.Q || 'low'}`);
  await p.waitForFunction(() => document.querySelector('.title .list'), null, { timeout: 40000 });
  await wait(600);
  await snap('title');
  if (kind !== 'end') {
    await click('How to play');
    await wait(500);
    await snap('how');
    await click('Done');
    await wait(300);
    await click('Settings');
    await wait(500);
    await snap('settings');
    await p.keyboard.press('Escape');
    await wait(400);
    say('back on ' + (await p.evaluate(() => (document.querySelector('.title') ? 'title' : document.body.innerText.slice(0, 80)))));
    await click('Start episode one');
    await p.waitForFunction(() => window.__g.dir(), null, { timeout: 20000 });
    await wait(1500);
    await snap('intro');
    await p.evaluate(() => {
      window.__g.E.input.press?.('skip');
    });
    await p
      .waitForFunction(
        () => {
          const g = window.__g;
          g.E.ff = 30;
          return !g.E.cine && g.E.player.mode !== 'none';
        },
        null,
        { timeout: 40000 },
      )
      .catch(() => say('still in the opening'));
    await p.evaluate(() => {
      window.__g.E.ff = 1;
    });
    await wait(1500);
    await snap('play');
    if (kind === 'phone') {
      say(
        'touch controls: ' +
          (await p.evaluate(() =>
            [...document.querySelectorAll('.touch *, .pad *, [class*=touch]')]
              .map((e) => e.className + '|' + e.textContent)
              .slice(0, 12)
              .join('  '),
          )),
      );
    }
    await p.keyboard.press('Escape');
    await wait(700);
    await snap('pause');
    await click('Episodes');
    await wait(500);
    await snap('episodes');
    await p.keyboard.press('Escape');
    await wait(300);
    await click('Title screen');
    await p.waitForFunction(() => document.querySelector('.title .list'), null, { timeout: 20000 });
    await wait(900);
    await snap('title_again');
  }
} catch (e) {
  say('STOPPED ' + e.message.slice(0, 300));
  await snap('stopped').catch(() => 0);
  process.exitCode = 1;
}
say(errs.length ? 'errors: ' + errs.join(' | ') : 'no errors');
await br.close();

// Opens the game the way a person does: title, how to play, settings, start, pause, episode select, back to title. node tests/menus.mjs outdir [desk|phone|end]
import { finish, open } from './lib.mjs';
const [, , out = '.', kind = 'desk'] = process.argv,
  dpr = +(process.env.DPR || 1);
const p = await open(`q=${process.env.Q || 'low'}`, {
  view:
    kind === 'phone'
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: dpr }
      : { viewport: { width: 1024, height: 576 }, deviceScaleFactor: dpr },
  init: () => {
    try {
      localStorage.setItem('porchlight.settings', JSON.stringify({ quality: 'low' }));
    } catch {
      /* private mode */
    }
  },
});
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
say(p.errs.length ? 'errors: ' + p.errs.join(' | ') : 'no errors');
await finish(process.exitCode || (p.errs.length ? 1 : 0));

// Goes through everything that is not the story, the way a person does, and says what it could not do.
//   node tests/menus.mjs outdir [desk|phone|upright|small|keys|pad|thumb|end|words ...]       several at once share one turn
// desk, phone (844 x 390), upright (390 x 844), small (360 x 640): the first screen, the comfort step, the lines of the pause menu, with pictures.
// keys, pad, thumb: the same way with nothing but the keyboard, a pad, or one finger. No pictures: it checks where the light is and what happened.
// (tests/glass.mjs does these three without a browser, and a dozen more.)
// end: the first screen after the last episode. words: every goal in the story, whether it is short and names the thing (needs no browser).
import { readFileSync, readdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
let out = '.',
  bad = 0,
  /** where the lines go */
  tell = console.log;
const SIZE = {
  phone: [844, 390],
  upright: [390, 844],
  small: [360, 640],
  thumb: [844, 390],
  end: [1024, 576],
  keys: [1024, 576],
  pad: [1024, 576],
  desk: [1280, 720],
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms)),
  /** only pictures need a browser: tests/glass.mjs goes the ways of the hands without one */
  lib = () => import('./lib.mjs'),
  /** on a very busy machine: SLOW=8 waits eight times as long for everything */
  SLOW = +(process.env.SLOW || 1);
/** one turn of the queue is enough for all of them: the first page stays open, empty, until the last one is done */
let first = null,
  home = '';
async function page(query, o) {
  if (!first) return (first = await (await lib()).open(query, o));
  const p = await (await first.context().browser().newContext(o.view)).newPage();
  p.errs = [];
  p.on('pageerror', (e) => p.errs.push('page error: ' + e.message));
  p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text().slice(0, 700)));
  await p.addInitScript(o.init, o.arg);
  await p.goto(home + '?' + query);
  return p;
}
/** goes one way through everything. `open(query, { view, init, arg })` gives it a page, whatever it opens is closed by whoever opened it */
export async function visit(kind, dir, get, log) {
  out = dir;
  tell = log || tell;
  const was = bad;
  await one(kind, get);
  return bad - was;
}
async function one(kind, get) {
  const [w, h] = SIZE[kind],
    touch = ['phone', 'upright', 'small', 'thumb'].includes(kind),
    T0 = Date.now(),
    say = (m) => tell(`${kind} ${((Date.now() - T0) / 1000).toFixed(1)}s ${m}`),
    wrong = (m) => (bad++, say('WRONG: ' + m)),
    files = [];
  const p = await get(`q=${process.env.Q || 'low'}`, {
    view: { viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 },
    arg: kind,
    init: (kind) => {
      /* a pad that the test holds: __pad(button) presses it for a tenth of a second of the game, __stick(x, y) pushes the left stick */
      if (kind === 'pad') {
        const g = {
          id: 'Test pad (STANDARD GAMEPAD)',
          index: 0,
          connected: true,
          mapping: 'standard',
          timestamp: 0,
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
        };
        window.__gp = g;
        navigator.getGamepads = () => [g];
      }
      if (kind === 'end') {
        const seen = ['last-goodnight', 'everybodys-home'];
        localStorage.setItem(
          'porchlight.progress',
          JSON.stringify({ v: 2, at: 'last-goodnight', far: 'last-goodnight', ep: 1, sc: 0, seen, done: true, ends: 1, mark: '', aim: '', last: 1 }),
        );
      }
    },
  });
  /** the game is stepped by hand: quicker than real time on a busy machine, and nothing is drawn unless a picture is taken */
  const run = (sec) =>
      p.evaluate((sec) => {
        const E = window.__g.E;
        for (let t = 0; t < sec; t += 1 / 30) E.step(1 / 30);
      }, sec),
    go = (f, a) => p.evaluate(f, a),
    where = () =>
      go(() =>
        (document.activeElement?.innerText || document.activeElement?.closest?.('.frow')?.innerText || document.activeElement?.tagName || '')
          .split('\n')[0]
          .trim(),
      );
  const snap = async (name) => {
    await pause(450);
    await go(
      () =>
        new Promise((res) => {
          const E = window.__g.E;
          E.draw = true;
          const n = E.frame + 2,
            w = () => (E.frame >= n ? ((E.draw = false), res()) : setTimeout(w, 5));
          w();
        }),
    );
    const f = `${out}/menu_${kind}_${files.length}_${name}.jpg`;
    await p.screenshot({ path: f, type: 'jpeg', quality: 86, timeout: 60000 * SLOW });
    files.push(f);
    /* nothing may stick out of the window, lie under something else, or be too small for a thumb */
    const l = await go((touch) => {
      const o = [];
      for (const b of document.querySelectorAll('.menu button:not(:disabled), .menu input')) {
        const box = b.closest('.rows, .lines, .bigtape, .panel'),
          r = b.getBoundingClientRect(),
          q = box?.getBoundingClientRect(),
          t = (b.innerText || b.id || '').split('\n')[0].slice(0, 24);
        if (!r.width || (q && (r.bottom > q.bottom + 1 || r.top < q.top - 1))) continue;
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) o.push(`"${t}" sticks out of the window`);
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (hit && !(hit === b || b.contains(hit) || hit.contains(b))) o.push(`"${t}" lies under ${hit.className || hit.tagName}`);
        if (touch && r.height < 37.5) o.push(`"${t}" is only ${r.height | 0} px high`);
      }
      return o;
    }, touch);
    for (const m of l) wrong(name + ': ' + m);
    say('picture ' + name);
  };
  const on = (f, arg, what, sec = 40) =>
    p.waitForFunction(f, arg, { timeout: sec * SLOW * 1000, polling: 50 }).then(
      () => true,
      () => (wrong('never came: ' + what), false),
    );
  const click = async (t) => {
    const ok = await go((t) => {
      const b = [...document.querySelectorAll('.menu button')].find((x) => x.innerText.trim().startsWith(t));
      b?.scrollIntoView({ block: 'center' });
      b?.click();
      return !!b;
    }, t);
    if (!ok) wrong('no line "' + t + '"');
    await run(0.1);
  };
  const tap = async (t) => {
    const r = await go((t) => {
      const b = [...document.querySelectorAll('.menu button')].find((x) => x.innerText.trim().startsWith(t));
      b?.scrollIntoView({ block: 'center' });
      const r = b?.getBoundingClientRect();
      return r && [r.x + r.width / 2, r.y + r.height / 2];
    }, t);
    if (!r) return wrong('no line "' + t + '"');
    await p.touchscreen.tap(...r);
    await run(0.1);
  };
  /** what the hand of this kind does for one word of the plan */
  const PAD = { use: 0, back: 1, pause: 9, up: 12, down: 13, left: 14, right: 15, skip: 8 },
    KEY = { use: 'Enter', back: 'Escape', pause: 'Escape', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', skip: 'Space' };
  const press = async (a) => {
    if (kind === 'pad') {
      await go((b) => void (window.__gp.buttons[b] = { pressed: true, value: 1 }), PAD[a]);
      await run(0.1);
      await go((b) => void (window.__gp.buttons[b] = { pressed: false, value: 0 }), PAD[a]);
      await run(0.1);
    } else {
      await p.keyboard.press(KEY[a]);
      await run(0.1);
    }
  };
  /** move the light until it stands on a line, then press it */
  const walk = async (t, way = 'down', then = 'use') => {
    for (let i = 0; i < 16; i++) {
      if ((await where()).startsWith(t)) {
        if (then) await press(then);
        return true;
      }
      await press(way);
    }
    wrong(`could not get to "${t}", stopped at "${await where()}"`);
    return false;
  };
  const playing = async () => {
    await on(() => window.__g.dir()?.w, null, 'episode one');
    await go(async () => {
      const g = window.__g,
        E = g.E,
        free = () => !E.cine && E.player.mode !== 'none' && !E.player.frozen && g.ui.fadeV < 0.5 && !g.dir()?.modal;
      for (let k = 0; k < 900 && !free(); k++) {
        if (E.cine) E.input.down.add('skip');
        else g.dir()?.want?.auto?.();
        for (let i = 0; i < 8; i++) E.step(1 / 30);
        await new Promise((r) => setTimeout(r));
      }
      E.input.down.delete('skip');
    });
  };
  try {
    await on(() => document.querySelector('.front'), null, 'the first screen', 90);
    await go(() => void (window.__g.E.draw = false));
    await run(0.5);
    if (['desk', 'phone', 'upright', 'small', 'end'].includes(kind)) {
      await snap('dark');
      if (touch) await p.tap('.wall');
      else await p.keyboard.press('Enter');
      await run(2.6);
      await pause(900);
      if (await go(() => !!document.querySelector('.wall'))) wrong('the switch is still there');
      await snap('light');
      if (kind !== 'end') {
        await click('Settings');
        for (const t of ['Comfort', 'Sound', 'Controls', 'Picture']) {
          await click(t);
          await snap(t.toLowerCase());
        }
        await click('Done');
        await click('Start episode one');
        await run(0.1);
        if (kind === 'upright' || kind === 'small') {
          await snap('side');
          await click('Stay like this');
        }
        await playing();
        await run(1.5);
        await snap('play');
        await go(() => window.__g.ui.onPause());
        await snap('pause');
        for (const [t, n] of [
          ['What did they say?', 'said'],
          ['How to play', 'how'],
          ['Episodes', 'episodes'],
        ]) {
          await click(t);
          await snap(n);
          await go(() => window.__g.ui.back());
        }
        await click('Title screen');
        await on(() => document.querySelector('.front .list'), null, 'the first screen again');
        await run(1);
        await pause(700);
        await snap('back');
      }
      say('sheet ' + (await lib()).sheets(files, `${out}/menu_${kind}`, w > h ? 3 : 6, 4).join(' '));
    } else if (kind === 'thumb') {
      await p.tap('.wall');
      await run(2.6);
      await pause(500);
      await p.tap('.pno button:nth-child(3)');
      if ((await go(() => window.__g.settings.subs)) !== 1.55) wrong('a finger on the biggest letters changes nothing');
      await tap('Start episode one');
      await playing();
      const c = await p.context().newCDPSession(p),
        T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      /* the right thumb first: a few steps further something may begin that nobody can look away from */
      const yaw = await go(() => window.__g.E.player.cy);
      await T('touchStart', 600, 180);
      await T('touchMove', 690, 180);
      await run(0.2);
      await T('touchEnd');
      if (Math.abs((await go(() => window.__g.E.player.cy)) - yaw) < 0.1) wrong('the right thumb does not turn the view');
      const at = await go(() => window.__g.E.player.pos.toArray());
      /* a thumb on the left, pushed up */
      await T('touchStart', 140, 280);
      await T('touchMove', 140, 225);
      await run(1.2);
      await T('touchEnd');
      const d = await go((a) => Math.hypot(window.__g.E.player.pos.x - a[0], window.__g.E.player.pos.z - a[2]), at);
      if (d < 0.5) wrong(`the left thumb only walks ${d.toFixed(2)} m`);
      await p.tap('.touch [aria-label=Pause]').catch(() => wrong('no button for the pause'));
      await run(0.1);
      if (!(await go(() => window.__g.E.paused))) wrong('the pause button does not pause');
      await tap('Keep going');
      if (await go(() => window.__g.E.paused)) wrong('"Keep going" does not go on');
    } else {
      /* keyboard or pad, and nothing else */
      if (kind === 'keys') await p.keyboard.press('KeyE');
      else await press('use');
      await run(2.6);
      await pause(300);
      if (!(await where()).startsWith('Start')) wrong(`the light stands on "${await where()}", not on Start`);
      await walk('can catch me', 'up', null);
      const loud = await go(() => window.__g.settings.loud);
      for (let i = 0; i < 6 && !(await where()).startsWith('Loudness'); i++) await press('up');
      await press('left');
      if ((await go(() => window.__g.settings.loud)) >= loud) wrong('left does not turn the loudness down');
      await walk('Settings');
      await run(0.1);
      if (!(await go(() => !!document.querySelector('.setup')))) wrong('no settings');
      if (!(await where()).startsWith('Loudness')) wrong(`the settings open on "${await where()}"`);
      await press('back');
      if (!(await where()).startsWith('Settings')) wrong(`back leads to "${await where()}", not to the line it came from`);
      await walk('Start', 'up');
      await playing();
      if (kind === 'pad') await go(() => void (window.__gp.axes[1] = -1));
      else await p.keyboard.down('KeyW');
      const at = await go(() => window.__g.E.player.pos.toArray());
      await run(1.2);
      if (kind === 'pad') await go(() => void (window.__gp.axes[1] = 0));
      else await p.keyboard.up('KeyW');
      if ((await go((a) => Math.hypot(window.__g.E.player.pos.x - a[0], window.__g.E.player.pos.z - a[2]), at)) < 0.5) wrong('does not walk');
      await press('pause');
      if (!(await go(() => window.__g.E.paused))) wrong('does not pause');
      if (!(await where()).startsWith('Keep going')) wrong(`the pause menu opens on "${await where()}"`);
      await walk('Episodes');
      await press('back');
      await press('back');
      if (await go(() => window.__g.E.paused)) wrong('back does not lead out of the pause');
    }
  } catch (e) {
    wrong('stopped: ' + e.message.slice(0, 300));
    await snap('stopped').catch(() => 0);
  }
  if (p.errs.length) wrong('errors: ' + p.errs.join(' | ').slice(0, 900));
  say('done');
}
/** every goal in the story: six words at most, and it names the thing. Needs no browser */
function words() {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'story');
  let n = 0;
  for (const f of readdirSync(dir).filter((x) => /^(ep\d|kit).*\.ts$/.test(x))) {
    const lines = readFileSync(join(dir, f), 'utf8').split('\n');
    lines.forEach((l, i) => {
      for (const m of l.matchAll(/(?:\bgoal\(|\bs\.go\(|\bgoal: )(['"`])((?:\\.|(?!\1).)+)\1/g)) {
        const t = m[2].replace(/\$\{[^}]*\}/g, 'one').replace(/[*\\]/g, '');
        n++;
        const why =
          t.split(/\s+/).length > 6
            ? 'more than six words'
            : /^(now|go!?|look again|again|wait|(go to|call|find|follow|help|get|talk to) (her|him|it|them))[.!]?$/i.test(t)
              ? 'does not name the thing'
              : '';
        if (why) tell(`words ${f}:${i + 1} "${t}": ${why}`);
      }
    });
  }
  tell(`words ${n} goals looked at`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , dir = '.', ...kinds] = process.argv;
  out = dir;
  let last = null;
  const get = async (query, o) => {
    /* the one before is not needed any more. The first keeps the turn, on an empty page */
    if (last && last !== first) await last.context().close();
    else if (last) ((home = first.url().split('?')[0]), await first.goto('about:blank'));
    return (last = await page(query, o));
  };
  for (const k of kinds.length ? kinds : ['desk']) k === 'words' ? words() : await one(k, get);
  console.log(bad ? bad + ' things are wrong' : 'everything went well');
  await (await lib()).finish(bad ? 1 : 0);
}

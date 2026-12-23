// Pictures of everything that stands on the glass, at every size, in a few minutes: the game runs in the page without a browser (glass-page.mjs)
// and writes down what is there, and ONE page of a real browser paints it. The place behind the words is a plain gradient, not the 3D picture.
//   node tests/glass-shots.mjs OUT [desk phone upright small low tablet] [front back done menus glass bar jam side]
// It also says what sticks out of the window, lies under something else, is cut off, or is too small for a finger.
import { execFile } from 'child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { createServer } from 'http';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const SIZE = { desk: [1280, 720], phone: [844, 390, 1], upright: [390, 844, 1], small: [360, 640, 1], low: [667, 331, 1], tablet: [1024, 768, 1] },
  SETS = ['front', 'back', 'done', 'menus', 'glass', 'bar', 'jam', 'side'],
  me = fileURLToPath(import.meta.url),
  args = process.argv.slice(2);

if (args[0] === '--write') await write(...args.slice(1));
else {
  const out = args.shift() || 'out',
    sizes = args.filter((a) => SIZE[a]),
    sets = args.filter((a) => SETS.includes(a)),
    tmp = mkdtempSync(join(tmpdir(), 'glass-shots-')),
    jobs = (sizes.length ? sizes : ['desk', 'phone', 'upright', 'small']).flatMap((s) =>
      (sets.length ? sets : ['front', 'back', 'done', 'menus']).filter((k) => k !== 'side' || SIZE[s][2]).map((k) => [s, k]),
    ),
    todo = [...jobs];
  mkdirSync(out, { recursive: true });
  const worker = async () => {
    for (let j; (j = todo.shift());)
      await new Promise((r) =>
        execFile(process.execPath, ['--max-old-space-size=1500', me, '--write', ...j, join(tmp, j.join('_'))], { timeout: 240000 }, (e, o) => {
          if (o.trim()) console.log(o.trim());
          if (e) console.log(j.join(' '), 'stopped:', String(e.message).slice(0, 300));
          r();
        }),
      );
  };
  await Promise.all([worker(), worker()]);
  await paint(out, jobs, tmp);
  rmSync(tmp, { recursive: true, force: true });
}

/** goes to every state and writes down the elements, their classes and styles */
async function write(size, set, file) {
  const { open } = await import('./glass-page.mjs'),
    [w, h, touch] = SIZE[size],
    out = [],
    dash = (k) => (k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())),
    esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
    styles = (e) =>
      Object.keys(e.style)
        .filter((k) => e.style[k] !== '')
        .map((k) => `${dash(k)}:${e.style[k]}`)
        .join(';'),
    text = (e) => {
      if (e.nodeType === 3) return esc(e.data);
      const t = e.tagName.toLowerCase();
      if (/^(script|style)$/.test(t)) return '';
      if (t === 'canvas')
        return e.classList.contains('gl')
          ? '<div class="BACK"></div>'
          : `<div class="${e.className}" style="width:${e.width}px;height:${e.height}px;background:#46443a"></div>`;
      const a = {
        ...e.attr,
        ...(styles(e) ? { style: styles(e) } : {}),
        ...(t === 'input' ? { value: e.value } : {}),
        ...(document.activeElement === e ? { 'data-light': 1 } : {}),
      };
      return `<${t}${Object.entries(a)
        .map(([k, v]) => ` ${k}="${esc(v)}"`)
        .join('')}>${/^(br|img|input|hr)$/.test(t) ? '' : e.childNodes.map(text).join('') + `</${t}>`}`;
    },
    snap = (name) => out.push({ name, sub: styles(document.documentElement), html: document.body.childNodes.map(text).join('') }),
    SEEN =
      'last-goodnight road-into-the-lake beat-the-lamps three-plates a-shortcut twelve-past-three fourteen-hours toast three-gardens midnight-to-six one-coat-hanger three-bearings shoreline-road'.split(
        ' ',
      ),
    PLACE = {
      v: 2,
      at: 'shoreline-road',
      far: 'shoreline-road',
      ep: 3,
      sc: 2,
      seen: SEEN,
      done: false,
      aim: 'Find where the road goes under',
      mark: '',
      last: 1,
      ends: 0,
    },
    kept = (o) => Object.fromEntries(Object.entries({ comfort: { v: 1 }, ...o }).map(([k, v]) => ['porchlight.' + k, JSON.stringify(v)])),
    pic =
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><path fill="#c97c4a" d="M0 0h480v270H0z"/><path fill="#101820" d="M0 190h480v80H0zM120 90h90v110h-90z"/></svg>',
      ),
    BACK = kept({
      progress: PLACE,
      album: { p: [{ id: 'a', ep: 3, src: pic, cap: 'Ray on Shoreline Road', at: 1 }] },
      tapes: {
        v: 1,
        cur: 0,
        list: [
          { name: 'First tape', last: Date.now(), ep: 3, aim: '', done: false, found: 4 },
          { name: 'Milla', last: Date.now() - 1728e5, ep: 6, aim: '', done: false, found: 9 },
          null,
        ],
      },
    });
  let p, g, E;
  const wait = (s) => p.sleep(s * 1000),
    start = async (query, store) => {
      p = await open('q=low&' + query, { w, h, touch: !!touch, ...(store ? { store } : {}) });
      await p.waitForFunction(() => window.__g && (/ep=|try=/.test(query) ? window.__g.dir?.()?.w : document.querySelector('.front')), null, {
        timeout: 120000,
      });
      g = window.__g;
      E = g.E;
      E.draw = false;
      if (touch) E.input.dev = 'touch';
      await wait(0.4);
    },
    press = async (t) => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.innerText.trim().startsWith(t));
      if (!b) return console.log(size, set, 'there is no line', t);
      b.focus();
      b.click();
      await wait(0.3);
    },
    first = () => (touch ? p.tap('.wall') : p.keyboard.press('Enter')),
    /** until the player is free to walk */
    walk = async () => {
      for (let k = 0; k < 3000 && (E.cine || E.player.mode === 'none' || E.player.frozen || g.ui.fadeV > 0.5 || g.dir()?.modal); k++) {
        if (E.cine) E.input.down.add('skip');
        for (let i = 0; i < 8; i++) E.step(1 / 30);
        await p.sleep();
      }
      E.input.down.delete('skip');
      await wait(1);
    };
  const DO = {
    async front() {
      await start('clock=2026-10-01T22:10');
      snap('dark');
      await first();
      await wait(3.2);
      snap('step');
      document.querySelectorAll('.aa .pno button')[2].click();
      await wait(0.3);
      snap('huge');
    },
    async back() {
      await start('clock=2026-10-22T19:10', BACK);
      await wait(1);
      snap('back');
      await p.keyboard.type('dez');
      await wait(1.2);
      snap('word');
      await wait(6);
      await press('Episodes');
      snap('tape');
      await press('Somebody else');
      snap('three');
      await press('Erase');
      snap('erase');
    },
    async done() {
      await start(
        'clock=2026-10-22T23:10',
        kept({ progress: { ...PLACE, at: 'last-goodnight', far: 'last-goodnight', ep: 1, sc: 0, done: true, aim: '', ends: 1 } }),
      );
      snap('off');
      await first();
      await wait(3.2);
      snap('on');
    },
    async menus() {
      await start('ep=1&sc=road-into-the-lake', kept({}));
      await walk();
      snap('play');
      const u = g.ui;
      u.sub('Dez', '#d9c46a', 'That is not on *any* chart.', { dur: 2, who: 'best friend' });
      u.sub('June', '#8fd0c4', 'Then it is a new one.');
      u.sub('Dez', '#d9c46a', 'There are no *new* ones, June. Somebody would have to bring it in on a truck, and there would be a form.', {
        radio: true,
        dur: 6,
      });
      u.subOff();
      g.dir().t += 90;
      u.onPause();
      await wait(0.3);
      snap('pause');
      for (const [line, name] of [
        ['What did they say', 'said'],
        ['How to play', 'how'],
        ['Restart this scene', 'ask'],
      ]) {
        if (name === 'ask') u.onPause();
        await press(line);
        snap(name);
        u.back();
        await wait(0.1);
      }
      E.paused = false;
      u.close();
      u.onPause();
      await press('Settings');
      snap('comfort');
      for (const x of ['Sound', 'Controls', 'Picture']) {
        await press(x);
        snap(x.toLowerCase());
      }
      u.back();
      u.back();
      await wait(0.3);
      g.settings.two = true;
      u.pov('Vic', '#f08a9a', 'Seventeen. The entire night staff of WMRW.');
      await wait(0.3);
      snap('two');
    },
    async glass() {
      await start('try=glass');
      await wait(1);
      for (let i = 0; i < 22; i++) {
        snap('glass' + String(i).padStart(2, '0'));
        await wait(2.1);
      }
    },
    async bar() {
      await start('try=bar');
      await wait(1.5);
      snap('bar');
    },
    async jam() {
      p = await open('q=low&try=jam', { w, h, touch: !!touch });
      await p.waitForFunction(() => /jammed/.test(document.querySelector('.menu')?.innerText || ''), null, { timeout: 60000 });
      snap('jam');
    },
    async side() {
      await start('clock=2026-10-22T19:10', kept({ progress: { ...PLACE, ep: 1, sc: 1, at: 'road-into-the-lake', far: 'road-into-the-lake' } }));
      await press('Continue');
      snap('side');
    },
  };
  try {
    await DO[set]();
  } catch (e) {
    console.log(size, set, 'stopped:', String(e.stack || e).slice(0, 400));
  }
  for (const e of new Set(p?.errs || [])) console.log(size, set, e.slice(0, 200));
  writeFileSync(file, JSON.stringify(out));
  process.exit(0);
}

/** one page of a real browser for all of them */
async function paint(out, jobs, tmp) {
  /* an empty page: the game itself is not wanted here */
  const srv = createServer((_, r) => r.setHeader('content-type', 'text/html').end('<!doctype html><title>glass</title>'));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  process.env.BASE = `http://127.0.0.1:${srv.address().port}/`;
  const { open, finish, sheets } = await import('./lib.mjs'),
    html = readFileSync(process.env.HTML || join(dirname(me), '..', 'dist', 'index.html'), 'utf8'),
    css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  /* one turn in the queue for all of it: this page only keeps the place, and there is never more than one other */
  const place = await open(''),
    browser = place.context().browser();
  let bad = 0;
  for (const size of [...new Set(jobs.map((j) => j[0]))]) {
    const [w, h, touch] = SIZE[size],
      ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }),
      p = await ctx.newPage(),
      list = [];
    await p.goto(process.env.BASE);
    p.setDefaultTimeout(300000);
    for (const [, set] of jobs.filter((j) => j[0] === size)) {
      let states = [];
      try {
        states = JSON.parse(readFileSync(join(tmp, `${size}_${set}`), 'utf8'));
      } catch {
        /* it said why */
      }
      for (const x of states) {
        const day = set === 'menus' ? 'linear-gradient(#8fb0cc,#d8cdb4 55%,#8a8474 56%,#5f5c55)' : 'linear-gradient(#26324a,#141c22 60%,#0b1012)';
        await p.setContent(
          `<!doctype html><html style="${x.sub}"><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${css}
*,*::before,*::after{animation-duration:.001s!important;animation-delay:0s!important;transition:none!important}.BACK{position:absolute;inset:0;background:${day}}</style></head><body>${x.html}</body></html>`,
          { waitUntil: 'load' },
        );
        await p.evaluate(async () => {
          await document.fonts.ready;
          document.querySelector('[data-light]')?.focus({ preventScroll: true });
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        });
        const f = join(out, `glass_${size}_${set}_${x.name}.jpg`);
        await p.screenshot({ path: f, type: 'jpeg', quality: 86 });
        list.push(f);
        for (const l of await p.evaluate(look, !!touch)) {
          bad++;
          console.log(`${size} ${set} ${x.name}: ${l}`);
        }
      }
    }
    for (const s of sheets(list, join(out, `glass_${size}`), w > h ? 3 : 6, w > h ? 4 : 2)) console.log(s);
    await ctx.close();
  }
  await place.close();
  console.log(bad ? `${bad} things to look at` : 'everything is inside, on top, and big enough');
  await finish(0);
}
/** what sticks out, lies under something, is cut off, or is too small for a finger */
function look(touch) {
  const o = [],
    W = innerWidth,
    H = innerHeight,
    seen = (e) => {
      for (let q = e; q; q = q.parentElement) {
        const c = getComputedStyle(q);
        if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false;
      }
      return true;
    },
    box = (e) => [e.left, e.top, e.right, e.bottom].map(Math.round).join(' ');
  if (document.documentElement.scrollWidth > W + 1) o.push('the page is wider than the window');
  for (const e of document.querySelectorAll(
    'button, input, h2, .logo, .goal, .sub, .lesson, .prompt, .pov, .handset, .caps span, .spine b, .cass b',
  )) {
    if (e.offsetParent === null || !seen(e)) continue;
    const r = e.getBoundingClientRect(),
      c = e.closest('.rows, .lines, .bigtape, .said')?.getBoundingClientRect(),
      t = (e.innerText || e.id || String(e.className)).split('\n')[0].slice(0, 26);
    if (!r.width || (c && (r.bottom > c.bottom + 1 || r.top < c.top - 1) && !e.matches('.spine b'))) continue;
    if (e.matches('.spine b') && (r.top < c.top - 1 || r.bottom > c.bottom + 1)) o.push(`the name is longer than the spine (${box(r)} in ${box(c)})`);
    else if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) o.push(`"${t}" sticks out: ${box(r)}`);
    if (!/BUTTON|INPUT/.test(e.tagName) || e.disabled) continue;
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (hit && hit !== e && !e.contains(hit) && !hit.contains(e)) o.push(`"${t}" lies under ${String(hit.className || hit.tagName).slice(0, 30)}`);
    if (touch && e.type !== 'range' && (r.height < 43.5 || r.width < 43.5)) o.push(`"${t}" is ${Math.round(r.width)} x ${Math.round(r.height)}`);
  }
  return [...new Set(o)];
}

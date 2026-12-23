// Goes through everything that is not the story, without a browser: which line has the light, what a key does, what is kept, what happens when something
// breaks. It needs no turn in the queue. How things look is not in here: node tests/menus.mjs OUT desk phone upright small.
//   node tests/glass.mjs                          all of them, two at a time
//   node tests/glass.mjs first tapes              only these
//   HTML=/some/index.html node tests/glass.mjs    another build than dist/
// keys, pad and thumb are the ways of menus.mjs.
import { execFile } from 'child_process';
import { existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { open } from './glass-page.mjs';
const me = fileURLToPath(import.meta.url),
  tell = (s) => process.stdout.write(s + '\n'),
  has = (f) => existsSync(join(dirname(me), '..', f));
let p, g, E, bad;
const ok = (v, what) => {
  if (!v) bad++;
  tell(`  ${v ? 'ok   ' : 'WRONG'} ${what}`);
  return v;
};

// ---- what has been kept before the page opens
const SEEN =
  'last-goodnight road-into-the-lake beat-the-lamps three-plates a-shortcut twelve-past-three fourteen-hours toast three-gardens midnight-to-six one-coat-hanger three-bearings shoreline-road'.split(
    ' ',
  );
/** somebody who is in the middle of episode three */
const THREE = {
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
};
const at1 = (sc, id) => ({ ...THREE, ep: 1, sc, at: id, far: id, seen: SEEN.slice(0, sc + 1), aim: '' });
const kept = (o) => Object.fromEntries(Object.entries({ comfort: { v: 1 }, ...o }).map(([k, v]) => ['porchlight.' + k, JSON.stringify(v)]));

// ---- hands and eyes
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
/** the game goes on by itself for so long */
const go = (sec) => p.sleep(sec * 1000);
/** the same as fast as it can, without the clock of the page */
const run = (sec) => {
  for (let t = 0; t < sec; t += 1 / 30) E.step(1 / 30);
};
const flat = (s) => (s || '').replace(/\s*\n\s*/g, ' / ');
const menu = () => ($('.menu')?.hidden ? '' : flat($('.menu')?.innerText));
const front = () => flat($('.front .col')?.innerText);
/** the line that has the light */
const light = () => {
  const a = document.activeElement;
  return (a?.innerText || a?.closest('.frow')?.innerText || a?.tagName || '').split('\n')[0].trim();
};
const line = (t) => $$('button').find((b) => b.offsetParent && b.innerText.trim().startsWith(t));
const click = async (t) => {
  const b = line(t);
  if (!ok(b, `there is a line "${t}"`)) throw new Error('without it the rest makes no sense: ' + menu());
  b.click();
  await go(0.25);
};
const key = async (k, sec = 0.1) => {
  await p.keyboard.press(k);
  await go(sec);
};
const free = () => !E.cine && E.player.mode !== 'none' && !E.player.frozen && g.ui.fadeV < 0.5 && !g.dir()?.modal;
/** until the player can walk: cuts are skipped, what is asked for is done */
const playing = async (what) => {
  await p.waitForFunction(() => g.dir()?.w, null, { timeout: 90000 });
  for (let k = 0; k < 3000 && !free(); k++) {
    if (E.cine) E.input.down.add('skip');
    else g.dir()?.want?.auto?.();
    for (let i = 0; i < 8; i++) E.step(1 / 30);
    await p.sleep();
  }
  E.input.down.delete('skip');
  return ok(free(), `${what}: "${g.dir()?.id}"`);
};
/** somebody else plays the scene that is on, in a hurry, until `until` is true */
const hurry = async (until, sec = 400) => {
  await g.helper();
  const end = performance.now() + sec * 1000;
  while (!until() && performance.now() < end) {
    const d = g.dir();
    if (d) d.fast = true;
    await p.sleep(30);
  }
  return until();
};
const start = async (query, o = {}) => {
  p = await open('q=low&' + query, o);
  await p.waitForFunction(() => window.__g && (/ep=/.test(query) ? window.__g.dir?.()?.w : $('.front')), null, { timeout: 90000 });
  g = window.__g;
  E = g.E;
  E.draw = false;
  await go(0.4);
};
/** the first screen comes back */
const porch = async () => {
  await p.waitForFunction(() => $('.front')?.offsetParent, null, { timeout: 60000 });
  await go(2.5);
};
const EVENING = 'clock=2026-10-22T19:10';

const WAYS = {
  async first() {
    await start('clock=2026-10-01T22:10');
    ok(light() === 'Turn on the porch light', `the light stands on "${light()}"`);
    ok(!$('.wall').hidden && !$('.comfort').offsetParent, 'and nothing else is there');
    await key('Enter', 1);
    ok(E.world.obj.porch.on, 'a second later the lamp is on');
    await go(2.5);
    ok(!$('.wall') && light() === 'Start episode one', `then the light stands on "${light()}"`);
    tell('       ' + front());
    ok(!$('.hush').hidden && g.settings.captions, 'nothing can be heard here: it says so, and sounds have words');
    await click('We are two');
    ok(g.settings.two === true, 'on');
    await click('We are two');
    ok(g.settings.two === false, 'and off again');
    await click('Settings');
    for (const t of ['Sound', 'Controls', 'Picture', 'Comfort']) {
      await click(t);
      ok($$('.rows .frow').length > 2, `${$$('.rows .frow').length} rows`);
      for (const b of $$('.rows .pno button')) b.click();
      await go(0.1);
    }
    await click('Done');
    ok($('.comfort')?.offsetParent, 'back on the porch');
    await click('How to play');
    tell('       ' + menu().slice(0, 300));
    await click('Done');
    await click('Start episode one');
    await playing('the first scene');
    ok(JSON.parse(p.kept.get('porchlight.comfort')).v === 1, 'the four rows will not come again');
  },
  async words() {
    await start(EVENING, { store: kept({ progress: THREE }) });
    const things = () => E.world.scene.children.length;
    for (const w of 'moth toast pasty loon duane biscuit frog moose bell lamps goodnight marrow here windrow off linnea wren june toby dez vic fern ada ray gil vale lamp lamp light light'.split(
      ' ',
    )) {
      const n = things(),
        e = p.errs.length,
        s = new Set();
      await p.keyboard.type(w);
      for (let t = 0; t < 16; t += 0.2) {
        run(0.17);
        await p.sleep(30);
        for (const x of $$('.front .aside, .front .pop')) s.add(x.innerText);
      }
      /* the loon stays until morning, and the lamps along the shore stay on */
      ok(p.errs.length === e && (things() <= n || /loon|marrow/.test(w)) && $('.front') && !g.dir(), `${w}: ${[...s].join(' | ')}`);
    }
  },
  async back() {
    await start(EVENING, { store: kept({ progress: THREE }) });
    ok(!$('.wall') && light().startsWith('Continue'), `the lamp is on already, and the light stands on "${light()}"`);
    tell('       ' + front());
    await click('Start over');
    ok(light() === 'Keep my place', `the question stands on "${light()}"`);
    await click('Keep my place');
    await click('Episodes');
    await key('Escape');
    ok(!$('.bigtape') && $('.front')?.offsetParent, 'Escape leads back');
    await click('Continue');
    await playing('on it goes');
    ok(g.dir().id === THREE.at, 'where it was');
  },
  async over() {
    const season = { found: ['tape.frog'], fresh: [], met: {}, fav: {}, flags: {}, scores: {} };
    await start(EVENING, { store: kept({ progress: THREE, season }) });
    await click('Start over');
    await click('Start from the beginning');
    await playing('from the beginning');
    ok(g.dir().id === SEEN[0] && g.progress.seen.length >= SEEN.length, `and ${g.progress.seen.length} scenes stay on the tape`);
    ok(JSON.parse(p.kept.get('porchlight.season')).found.includes('tape.frog'), 'so does the shoebox');
  },
  async tapes() {
    await start(EVENING, { store: kept({ progress: THREE }) });
    await click('Episodes');
    await click('Somebody else wants to play');
    tell('       ' + menu());
    ok($$('.shell').length === 3, 'three tapes');
    $$('.shell')[1].click();
    await go(0.3);
    if (!ok(document.activeElement.tagName === 'INPUT', 'a blank one asks whose it is')) return;
    document.activeElement.value = 'Milla';
    await key('Enter', 1);
    await porch();
    ok(g.tape.shelf.cur === 1 && g.progress.ep === 1, 'Milla starts in episode one');
    tell('       ' + front());
    await click('Another tape');
    $$('.shell')[0].click();
    await go(1);
    await porch();
    ok(g.tape.shelf.cur === 0 && g.progress.at === THREE.at, 'and the first one is where it was');
    await click('Episodes');
    await click('Somebody else wants to play');
    $$('.less button')
      .filter((b) => b.innerText === 'Erase')
      .pop()
      .click();
    await go(0.2);
    tell('       ' + menu());
    await click('Erase it');
    ok(!g.tape.shelf.list[1] && g.progress.at === THREE.at, 'erased, and nobody else lost anything');
  },
  async private() {
    await start(EVENING, { keep: false });
    await key('Enter', 3);
    ok(/remember/.test(front()), front());
    await click('Start episode one');
    await playing('it can be played all the same');
  },
  async pause() {
    await start('ep=1&sc=road-into-the-lake', { store: kept({}) });
    await playing('in the middle of');
    await go(1);
    await key('Escape');
    ok(E.paused && light() === 'Keep going', `paused, and the light stands on "${light()}"`);
    tell('       ' + menu());
    const t = g.dir().t;
    await go(1);
    ok(g.dir().t === t, 'the clock of the scene stands still');
    await click('What did they say?');
    tell('       ' + menu().slice(0, 300));
    await click('Done');
    if (line('Show me the way')) {
      await click('Show me the way');
      ok(!E.paused, 'the way, and on');
      await key('Escape');
    }
    await click('Restart this scene');
    await go(0.6);
    await playing('nothing much would be lost, so it starts again without a question');
    g.dir().t += 90;
    await key('Escape');
    await click('Restart this scene');
    ok(light() === 'Keep going', `after a minute and a half it asks, and stands on "${light()}": ` + menu());
    await click('Keep going');
    ok(!E.paused, 'and on');
    await key('Escape');
    await click('Title screen');
    await porch();
    tell('       ' + front());
    ok(light().startsWith('Continue'), light());
  },
  async pick() {
    await start(EVENING, { store: kept({ progress: THREE }) });
    await click('Episodes');
    $('[data-e="1"]').click();
    await go(0.2);
    tell('       ' + menu().slice(0, 700));
    await click('Wren: The last goodnight');
    await go(0.5);
    await playing('an old scene');
    ok(g.tape.ahead()?.ep === 3, 'the story stays in episode three');
    await key('Escape');
    await click('Title screen');
    await porch();
    tell('       ' + front());
    await click('Back to episode three');
    await go(0.5);
    await playing('back');
    ok(g.dir().id === THREE.at && !g.tape.ahead(), 'where the story was');
  },
  async looked() {
    await start('ep=1&sc=beat-the-lamps', { store: kept({ progress: THREE }) });
    g.play(1, 'a-shortcut', { look: true, sat: true });
    await go(0.6);
    ok(await hurry(() => /That was/.test(menu())), 'an old scene is over: ' + menu());
    await click('Back to episode three');
    await go(0.8);
    await playing('back');
    ok(g.dir().id === THREE.at, 'where the story was');
  },
  async jam() {
    await start('ep=1&sc=road-into-the-lake', { store: kept({}) });
    await playing('in the middle of');
    const trip = async () => {
      const f = () => {
        throw new Error('on purpose');
      };
      E.hooks.push(f);
      await go(0.6);
      E.hooks = E.hooks.filter((x) => x !== f);
    };
    await trip();
    ok(light() === 'Start this scene again', menu());
    await key('Enter', 0.6);
    await playing('again');
    await trip();
    ok(light() === 'Skip to the next scene', `the second time the light stands on "${light()}"`);
    await key('Enter', 0.6);
    await playing('the next one');
    p.errs = p.errs.filter((e) => !/on purpose/.test(e));
    ok(JSON.parse(p.kept.get('porchlight.wrong')).l.length, 'it has been written down');
  },
  async end() {
    await start('clock=2026-10-22T23:10', { store: kept({ progress: { ...at1(0, SEEN[0]), seen: SEEN, done: true, ends: 1 } }) });
    ok(light() === 'Turn it back on', `after the last episode the lamp is out: "${light()}"`);
    await key('Enter', 3);
    tell('       ' + front());
    await click('Play it again');
    await go(0.5);
    await playing('and again');
    ok(!g.progress.done, 'the season has begun');
  },
  async after() {
    await start('ep=1&sc=twelve-past-three', { store: kept({ progress: at1(5, 'twelve-past-three') }) });
    ok(await hurry(() => g.progress.at === 'fourteen-hours'), 'the end of an episode: the place is safe in the next one');
    /* whatever the season has to show in between: Enter leads on */
    for (let i = 0; i < 12 && g.dir()?.id !== 'fourteen-hours'; i++) {
      const s = $$('button').filter((b) => b.offsetParent && !b.closest('.touch'));
      if (s.length) tell(`       "${light()}" of ${s.map((b) => flat(b.innerText).slice(0, 40)).join(' | ')}`);
      await key('Enter', 2.5);
    }
    await playing('and with nothing but Enter');
    ok(g.progress.ep === 2, 'that is episode two');
  },
  async two() {
    await start('ep=1&sc=road-into-the-lake', { store: kept({ settings: { two: true } }) });
    await playing('in the middle of');
    g.ui.pov('Vic', '#f08a9a', 'Seventeen. The entire night staff of WMRW.');
    await go(0.1);
    ok(E.paused, menu());
    await key('Enter');
    ok(!E.paused && !menu(), 'whoever takes over says so, and it goes on');
  },
  async talk() {
    await start('ep=1&sc=road-into-the-lake', { store: kept({}) });
    await playing('in the middle of');
    const u = g.ui;
    for (const [how, keys, want] of [
      ['down and E', ['ArrowDown', 'KeyE'], 1],
      ['3', ['Digit3'], 2],
    ]) {
      let n = -2;
      u.choose(['One', 'Two', 'Three'], 'Which?').then((x) => (n = x));
      await go(0.1);
      for (const k of keys) await key(k);
      ok(n === want, `${how} takes answer ${n + 1}`);
    }
    u.sub(
      'Dez',
      '#d9c46a',
      'That is not on *any* chart. I have looked at every chart there is, twice, and once upside down, and there is no lamp there.',
      { dur: 6, who: 'from next door' },
    );
    await go(0.1);
    const a = $('.sub').innerText;
    await go(4.5);
    ok(a !== $('.sub').innerText, `a long line comes in two parts: "${flat(a)}" and "${flat($('.sub').innerText)}"`);
    u.subOff();
    u.tooHard(2);
    await go(0.6);
    tell('       ' + flat($('.lesson').innerText));
    await key('KeyT', 0.6);
    ok(g.settings.story === true, 'T: from here on it only scares me');
    u.clear();
    ok(g.settings.story === false, 'until the scene is over');
    u.goal('Dad’s list', [{ t: 'A light bulb' }, { t: 'Bottles', n: 1, of: 3 }]);
    await go(0.4);
    tell('       ' + flat($('.goal').innerText));
    u.goal('Dad’s list', [
      { t: 'A light bulb', done: true },
      { t: 'Bottles', n: 3, of: 3 },
    ]);
    ok($$('.goal p.x').length === 2, 'both are crossed out');
    let read = false;
    u.doc({ kind: 'hand', title: 'Note', body: ['One.'] }).then(() => (read = true));
    await go(0.3);
    await key('KeyE');
    ok(read, 'E puts a paper down');
    u.walkie('Dez');
    await go(0.1);
    ok($('.handset').innerText.length > 2, 'the radio says who is on it: ' + flat($('.handset').innerText));
  },
  async bindings() {
    await start('ep=1&sc=road-into-the-lake', { store: kept({}) });
    await playing('in the middle of');
    if (!E.input.bind) return tell('       (keys cannot be changed yet)');
    const cell = (a, k = 0) => $(`[data-k="${a}${k}"]`),
      saved = () => JSON.parse(p.kept.get('porchlight.settings') || '{}').keys || {};
    await key('Escape');
    await click('Settings');
    await click('Controls');
    cell('light').click();
    await go(0.1);
    ok(/new key/.test(cell('light').innerText), 'the flashlight: ' + cell('light').innerText);
    await key('KeyG');
    ok(E.input.keys.light[0] === 'KeyG' && saved().light?.[0] === 'KeyG', `now on ${cell('light').innerText}, and kept`);
    ok(document.activeElement === cell('light'), 'the light stays on that key');
    cell('light').click();
    await key('Escape');
    ok(E.input.keys.light[0] === 'KeyG' && $('.keytab'), 'Escape changes nothing and leaves nothing');
    /* a key that already does something */
    const was = E.input.keys.use[0];
    cell('light').click();
    await key(was);
    ok(E.input.keys.light[0] === was, `${was} is the flashlight now, and "use" has ${E.input.keys.use.map((c) => c || 'nothing').join(' and ')}`);
    ok(E.input.keys.use.some(Boolean), 'nothing is left without a key');
    await click('As they were');
    ok(E.input.keys.light[0] === 'KeyF' && E.input.keys.use[0] === was && !Object.keys(saved()).length, 'and everything as it was');
    await key('Escape');
    await key('Escape');
    ok(!E.paused, 'and on');
  },
  async card() {
    await start(EVENING, { store: kept({ progress: at1(1, 'road-into-the-lake') }), touch: true, w: 390, h: 844 });
    await click('Continue');
    ok(/side/.test(menu()), menu());
    await click('Stay like this');
    await go(0.5);
    await playing('and it plays upright');
    await go(0.5);
    ok($('.touch') && !$('.pads').hidden, 'with buttons for two thumbs');
  },
  async hot() {
    let note = null;
    const was = { ep: 1, sc: 'beat-the-lamps' };
    globalThis.claude = { hot: { data: was, ready: (f) => setTimeout(() => f(was), 20), snapshot: (f) => (note = f) } };
    p = await open('q=low', { store: kept({}) });
    await p.waitForFunction(() => window.__g?.dir?.()?.w, null, { timeout: 90000 });
    g = window.__g;
    E = g.E;
    await go(1);
    ok(g.dir().id === was.sc, `the page was changed under the player's hands, and it is still "${g.dir().id}"`);
    ok(note?.().sc === was.sc, 'the next one will know: ' + JSON.stringify(note?.()));
  },
  /** the shoebox and the camera, opened from the pause: they keep the keys to themselves, and Escape comes back to the same line */
  async boxes() {
    if (!has('src/ui/shoebox.ts') || !has('src/play/camera.ts')) return tell('       (not there yet)');
    const season = { found: ['tape.frog', 'keep.puck'], fresh: ['keep.puck'], met: {}, fav: {}, flags: {}, scores: {} };
    await start('ep=1&sc=road-into-the-lake', { store: kept({ season }) });
    await playing('in the middle of');
    for (const t of ['June’s shoebox', 'Take a picture']) {
      await key('Escape');
      for (let i = 0; i < 9 && !light().startsWith(t); i++) await key('ArrowDown', 0.05);
      ok(light().startsWith(t), `down to "${light()}"`);
      await key('Enter', 1.5);
      const there = () => $$('.over').some((e) => e.offsetParent),
        s = g.dir().t;
      ok(there(), 'it is open');
      for (const k of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'KeyQ', 'KeyT']) await key(k, 0.3);
      ok(there() && g.dir().t === s, 'and stays open, and the scene stands still');
      for (let i = 0; i < 2 && there(); i++) await key('Escape', 0.8);
      ok(!there(), 'Escape puts it away');
      if (E.paused) await key('Escape');
      await go(0.5);
      ok(free(), 'and on we go');
    }
  },
};
for (const k of ['keys', 'pad', 'thumb'])
  WAYS[k] = async () => {
    const { visit } = await import('./menus.mjs');
    bad += await visit(
      k,
      '.',
      async (query, o) =>
        (p = await open(query, { w: o.view.viewport.width, h: o.view.viewport.height, touch: o.view.hasTouch, init: o.init, arg: o.arg })),
      (s) => tell('  ' + s),
    );
  };

/** a game to a process: this one starts itself again for every way */
const child = (k) =>
  new Promise((done) =>
    execFile(process.execPath, ['--max-old-space-size=1500', '--no-warnings', me, '=' + k], { timeout: 900000, maxBuffer: 1 << 26 }, (e, out) => {
      tell(out.trimEnd() + (e && !/things? wrong/.test(out) ? `\n== ${k}: WRONG, it stopped: ${String(e.message).slice(0, 300)}` : ''));
      done(!e);
    }),
  );
const names = process.argv.slice(2);
if (names[0]?.[0] === '=') {
  const k = names[0].slice(1),
    t0 = process.hrtime.bigint();
  bad = 0;
  tell('== ' + k);
  try {
    await WAYS[k]();
  } catch (e) {
    ok(false, 'stopped: ' + (e.stack || e));
  }
  for (const e of new Set(p?.errs || [])) ok(false, e);
  tell(`== ${k}: ${bad ? `${bad} ${bad > 1 ? 'things' : 'thing'} wrong` : 'all right'}, ${Number((process.hrtime.bigint() - t0) / 1000000000n)} s`);
  process.exit(bad ? 1 : 0);
} else {
  const todo = names.length ? names : Object.keys(WAYS),
    no = todo.filter((k) => !WAYS[k]);
  if (no.length) throw new Error(`There is no "${no.join('", "')}". There are: ${Object.keys(WAYS).join(' ')}`);
  let wrong = 0;
  const one = async () => {
    for (let k; (k = todo.shift());) if (!(await child(k))) wrong++;
  };
  await Promise.all([one(), one()]);
  tell(wrong ? `${wrong} of them went wrong` : 'everything went well');
  process.exit(wrong ? 1 : 0);
}

import { NAME } from './name';
import { E, settings } from './core/engine';
import { A } from './core/audio';
import { ui, h, Menu } from './ui/ui';
import { plain } from './ui/dom';
import { clock, loading, porch } from './ui/front';
import { album } from './play/album';
import { season } from './play/state';
import { FINDS } from './play/finds/finds';
import { Cancel, Dir, Fail, progress, save, settle } from './story/director';
import { EPISODES } from './story/index';
import './play/finds/index';
import { V, nextFrame, isTouch } from './core/util';
const q = new URLSearchParams(location.search),
  app = document.getElementById('app')!;
const BOT = q.has('bot');
let dir: Dir | null = null,
  tok = 0,
  titleTok = 0;
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const log = ((window as any).__log = [] as any[]);
const seen = (e: number, s: number) => settings.unlock || progress.seen.includes(EPISODES[e - 1].scenes[s].id);
/** a scene by its place in the episode or by its id */
const place = (ep: number, sc: number | string) =>
  /^\d+$/.test('' + sc)
    ? +sc
    : Math.max(
        0,
        EPISODES[ep - 1].scenes.findIndex((S) => S.id === sc),
      );
const started = () => progress.seen.length > 0;
/** run the season from a given scene, straight through to the credits */
export async function play(ep: number, sc0: number | string) {
  const sc = place(ep, sc0);
  const me = ++tok;
  titleTok++;
  /* what is playing on the porch ends by itself, under the dark */
  const quiet = dir ? 1.2 : 2.5;
  dir?.end();
  dir = null;
  ui.close(0.35);
  ui.fade(1, 0.35);
  A.music(null, quiet);
  await new Promise((r) => setTimeout(r, BOT ? 0 : 420));
  if (me !== tok) return;
  ui.close();
  E.shot = null;
  E.cine = false;
  E.paused = false;
  ui.blockPause = false;
  ui.relock();
  const lastEp = BOT && q.has('only') ? ep : EPISODES.length;
  for (let e = ep; e <= lastEp; e++) {
    const P = EPISODES[e - 1];
    for (let i = e === ep ? sc : 0; i < P.scenes.length; i++) {
      const S = P.scenes[i];
      progress.ep = e;
      progress.sc = i;
      progress.at = S.id;
      if (!progress.seen.includes(S.id)) progress.seen.push(S.id);
      save();
      const d = (dir = new Dir());
      d.fast = BOT && !q.has('watch');
      d.label = `${e}.${i} ${S.name}`;
      d.id = S.id;
      ui.fade(1, 0.2);
      const t0 = performance.now(),
        g0 = E.t;
      try {
        await S.run(d);
        log.push({ e, i, n: S.name, ok: true, ms: Math.round(performance.now() - t0), t: Math.round(E.t - g0), fails: d.fails });
      } catch (err: any) {
        if (me !== tok || err instanceof Cancel) return;
        /* caught where no `attempt` or `steps` was waiting for it: the scene starts again, nothing is broken */
        if (err instanceof Fail) {
          i--;
          continue;
        }
        console.error(`scene ${e}.${i} ${S.name}`, err);
        log.push({ e, i, n: S.name, ok: false, err: String(err?.stack || err).slice(0, 900) });
        if (!BOT) {
          d.end();
          return trouble(e, i, err);
        }
      } finally {
        d.end();
      }
      if (me !== tok) return;
      ui.saved();
    }
  }
  if (BOT && !q.has('end')) {
    log.push({ done: true });
    return;
  }
  progress.done = true;
  progress.ep = 1;
  progress.sc = 0;
  progress.at = EPISODES[0].scenes[0].id;
  save();
  /* somebody has turned it off on the way out */
  porchOff = true;
  title();
}
/** the last few things that went wrong, for whoever made this (they can be copied from the settings) */
const wrong = ((window as any).__wrong = [] as string[]);
const remember = (err: any) => {
  const t = `${dir?.label || 'title'}: ${String(err?.stack || err?.message || err).slice(0, 600)}`;
  if (wrong[wrong.length - 1] !== t) wrong.push(t);
  if (wrong.length > 5) wrong.shift();
};
/** how often each scene has broken since the page was opened */
const jams: Record<string, number> = {};
/** a scene cannot go on: start it again, or leave it out. Nothing is lost */
function trouble(e: number, i: number, err?: any) {
  remember(err);
  const id = EPISODES[e - 1].scenes[i].id,
    again = (jams[id] = (jams[id] || 0) + 1) > 1;
  tok++;
  E.input.unlock();
  E.paused = true;
  A.mute(true);
  ui.blockPause = true;
  const go = (f: () => void) => () => {
    A.mute(false);
    f();
  };
  ui.open(
    {
      el: h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'pause' },
          h('h2', {}, 'The tape jammed'),
          h('p', { class: 'where' }, 'Something in this scene broke. Your place is safe.'),
          h(
            'div',
            { class: 'list' },
            ui.btn(
              'Start this scene again',
              go(() => play(e, i)),
              { 'data-first': !again },
            ),
            i + 1 < EPISODES[e - 1].scenes.length
              ? ui.btn(
                  'Skip to the next scene',
                  go(() => play(e, i + 1)),
                  { 'data-first': again },
                )
              : e < EPISODES.length
                ? ui.btn(
                    'Go to the next episode',
                    go(() => play(e + 1, 0)),
                    { 'data-first': again },
                  )
                : null,
            ui.btn(
              'Title screen',
              go(() => title()),
            ),
          ),
        ),
      ),
    },
    true,
  );
}
/** the graphics are gone (phones do this when you switch between apps): only a new page brings them back */
function lost() {
  E.paused = true;
  E.input.unlock();
  ui.blockPause = true;
  ui.open(
    {
      el: h(
        'div',
        { class: 'panel' },
        h(
          'div',
          { class: 'pause' },
          h('h2', {}, 'The picture is gone'),
          h('p', { class: 'where' }, 'The computer needed its memory for something else. Your place is safe.'),
          h(
            'div',
            { class: 'list' },
            ui.btn('Bring it back', () => location.reload(), { 'data-first': true }),
          ),
        ),
      ),
    },
    true,
  );
}
/** the season as a cassette inlay: Side A is episodes one to four, Side B five to eight */
function tape(): Menu {
  const sides = [EPISODES.slice(0, 4), EPISODES.slice(4)];
  let openE = progress.ep;
  const el = h('div', { class: 'panel' });
  const draw = () => {
    el.innerHTML = '';
    const col = (l: string, eps: typeof EPISODES) =>
      h(
        'div',
        { class: 'side' },
        h('h3', {}, l),
        ...eps.map((P) => {
          const on = P.scenes.some((_, i) => seen(P.n, i)) || P.n === 1;
          const b = h(
            'button',
            {
              type: 'button',
              disabled: !on,
              onclick: () => {
                A.unlock();
                A.sfx('uiok');
                openE = openE === P.n ? 0 : P.n;
                draw();
                el.querySelector<HTMLElement>(`[data-e="${P.n}"]`)?.focus();
              },
              'data-e': P.n,
              'aria-expanded': openE === P.n ? 'true' : 'false',
            },
            h('em', {}, String(P.n)),
            h('span', {}, on ? P.title : 'Not recorded yet'),
            h('small', {}, on ? `${P.date}. ${P.blurb}` : ''),
          );
          return h(
            'div',
            { class: 'trk' + (on ? '' : ' no') },
            b,
            openE === P.n && on
              ? h(
                  'div',
                  { class: 'scn' },
                  ...P.scenes.map((S, i) =>
                    h(
                      'button',
                      {
                        type: 'button',
                        disabled: !(seen(P.n, i) || (P.n === 1 && i === 0)),
                        onclick: () => {
                          A.unlock();
                          A.sfx('uiok');
                          play(P.n, i);
                        },
                      },
                      `${S.who}: ${S.name}`,
                    ),
                  ),
                )
              : null,
          );
        }),
      );
    el.append(
      h(
        'div',
        { class: 'tape' },
        h('div', { class: 'spine' }, h('b', {}, NAME)),
        col('Side A', sides[0]),
        col('Side B', sides[1]),
        h(
          'div',
          { class: 'tfoot' },
          h('span', {}, 'Pick a scene to replay it. The story carries on from there.'),
          h('button', { type: 'button', onclick: () => ui.back() }, 'Close'),
        ),
      ),
    );
  };
  draw();
  return { el };
}
function howto(): Menu {
  const k = E.input;
  void k;
  const r = (a: string, b: string) => [h('kbd', {}, a), h('span', {}, b)];
  return {
    el: h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'set' },
        h('h2', {}, 'How to play'),
        h(
          'div',
          { class: 'how' },
          ...(isTouch()
            ? [
                ['Left thumb', 'Drag to walk. Push further to run, but it can hear you run'],
                ['Right thumb', 'Drag to look around'],
                ['Tap', 'Use, talk, hide, step out'],
                ['Duck', 'Slower, much quieter'],
                ['Light', 'Your flashlight, when you have one'],
                ['Moth', 'Lost? It knows the way to where you need to be'],
                ['Hold to skip', 'Jump past a scene'],
                ['II', 'Pause'],
              ]
            : [
                ['W A S D', 'Walk'],
                ['Mouse', 'Look'],
                ['E', 'Use, talk, hide, step out'],
                ['Shift', 'Run. It can hear you run'],
                ['C', 'Crouch. Slower, much quieter'],
                ['F', 'Flashlight, when you have one'],
                ['Q', 'Send a moth. It knows the way to where you need to be'],
                ['Space', 'Hold to skip a scene'],
                ['Esc', 'Pause'],
              ]
          ).flatMap(([a, b]) => r(a, b)),
        ),
        h(
          'p',
          { class: 'fine' },
          'You never choose who you are. The story hands you whoever is standing in the worst place at the worst time. Gamepads work too.',
        ),
        h(
          'div',
          { class: 'list' },
          ui.btn('Done', () => ui.back(), { 'data-first': true }),
        ),
      ),
    ),
  };
}
/**
 * Built by others beside us. Vite looks for these files when it builds: as long as one is missing its line is not in the menus,
 * and nobody has to touch this file when it comes. Each opens a page of its own, or gives back a `Menu` for us to open
 */
const part = (m: Record<string, () => Promise<any>>, f: string) => {
  const load = Object.values(m)[0];
  return (
    load &&
    (async () => {
      const r = await (await load())[f]();
      if (r?.el) ui.open(r);
    })
  );
};
const openShoebox = part(import.meta.glob('./ui/shoebox.ts'), 'openShoebox'),
  openCamera = part(import.meta.glob('./play/camera.ts'), 'openCamera');
function pause() {
  if (!dir || E.paused || ui.blockPause) return;
  E.paused = true;
  A.mute(true);
  const d = dir,
    e = progress.ep,
    i = progress.sc,
    P = EPISODES[e - 1],
    S = P.scenes[i];
  const resume = () => {
    ui.close();
    E.paused = false;
    A.mute(false);
    ui.relock();
  };
  const way = d.want?.p && !E.cine && !d.modal && E.player.mode !== 'none';
  ui.open({
    el: h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'pause' },
        h('h2', {}, 'Paused'),
        h('p', { class: 'where' }, `Episode ${NUM[e]}, ${P.title}. You are ${S.who}.`),
        d.goalText ? h('p', { class: 'aim' }, plain(d.goalText)) : null,
        h(
          'div',
          { class: 'list' },
          ui.btn('Keep going', resume, { 'data-first': true }),
          way
            ? ui.btn('Show me the way', () => {
                resume();
                E.input.press('alt');
                E.input.release('alt');
              })
            : null,
          openShoebox ? ui.btn("June's shoebox", openShoebox) : null,
          openCamera ? ui.btn('Take a picture', openCamera) : null,
          ui.btn('Episodes', () => ui.open(tape())),
          ui.btn('How to play', () => ui.open(howto())),
          ui.btn('Settings', () => ui.open(ui.settingsMenu())),
        ),
        h(
          'div',
          { class: 'list apart' },
          ui.btn('Restart this scene', () => {
            A.mute(false);
            play(e, i);
          }),
          ui.btn('Title screen', () => {
            A.mute(false);
            title();
          }),
        ),
      ),
    ),
    back: resume,
  });
}
/** somebody goes, or may be about to: what they were doing stands beside "Continue" next time */
function leave() {
  if (!dir || BOT || !dir.goalText) return;
  progress.aim = dir.goalText;
  save();
}
/** one small scene from the sandbox, by name */
async function attempt(name: string) {
  const { TRIES } = await import('./tries/index');
  const f = TRIES[name];
  if (!f) throw new Error(`no try called ${name}; there is ${Object.keys(TRIES).join(', ')}`);
  tok++;
  ui.close();
  ui.blockPause = false;
  E.input.wantLock = !isTouch();
  const d = (dir = new Dir());
  d.fast = BOT && !q.has('watch');
  d.label = 'try ' + name;
  try {
    await f(d);
    log.push({ n: name, ok: true, t: Math.round(d.t) }, { done: true });
  } catch (e: any) {
    if (e instanceof Fail) {
      d.end();
      return attempt(name);
    }
    if (!(e instanceof Cancel)) console.error('try ' + name, e);
    log.push({ n: name, ok: false, err: String(e?.stack || e).slice(0, 900) }, { done: true });
  }
}
const TRY = import.meta.env.VITE_RELEASE ? null : q.get('try');
/** the porch light is off when the page is opened after the last episode, and when the last episode ends */
let porchOff = progress.done;
/** the first screen (src/ui/front.ts). `L`: the picture that is on the page until this one is ready */
export async function title(L?: ReturnType<typeof loading>) {
  const me = ++titleTok;
  tok++;
  leave();
  dir?.end();
  dir = null;
  ui.close(0.4);
  ui.fade(1, 0.4);
  ui.blockPause = true;
  E.paused = false;
  E.input.unlock();
  if (!L) await new Promise((r) => setTimeout(r, 450));
  if (me !== titleTok) return;
  E.player.release();
  E.ff = 1;
  const again = progress.done,
    fresh = !started() && !again,
    P = EPISODES[progress.ep - 1],
    morning = clock().getHours() >= 6 && clock().getHours() < 16;
  await porch(
    {
      alive: () => me === titleTok,
      fresh,
      dark: (fresh && !dir) || (again && porchOff),
      far: progress.seen.length / EPISODES.reduce((a, e) => a + e.scenes.length, 0),
      loon: season.found.some((id) => FINDS.get(id)?.kind === 'loon'),
      switchText: again ? 'Turn it back on' : 'Turn on the porch light' + (morning ? ' anyway' : ''),
      greeting: greeting(fresh, again),
      lines: () => [
        fresh
          ? ui.btn('Start episode one', () => play(1, 0), { 'data-first': true, class: 'wide' })
          : again
            ? ui.btn('Play it again', () => play(1, 0), { 'data-first': true, class: 'wide', small: 'From the beginning. The shoebox stays yours' })
            : ui.btn('Continue', () => play(progress.ep, progress.sc), {
                'data-first': true,
                class: 'wide',
                small: `Episode ${NUM[progress.ep]}, ${P.title}` + (progress.aim ? `<br>${plain(progress.aim)}` : ''),
              }),
        !fresh && ui.btn('Episodes', () => ui.open(tape())),
        !fresh && openShoebox && ui.btn('June’s shoebox', openShoebox),
        !fresh && !again && ui.btn('Start over', () => play(1, 0)),
        ui.btn('How to play', () => ui.open(howto())),
        ui.btn('Settings', () => ui.open(ui.settingsMenu())),
      ],
      picture: fresh ? null : album[album.length - 1],
      start: () => play(1, 0),
      howto: () => ui.open(howto()),
      settings: () => ui.open(ui.settingsMenu()),
    },
    L,
  );
  porchOff = false;
}
/** what stands under the name */
function greeting(fresh: boolean, again: boolean) {
  const d = clock(),
    k = d.getMonth() === 9 && d.getDate() >= 20 && d.getDate() <= 26 ? EPISODES.find((P) => +P.date.split(' ')[1] === d.getDate()) : null;
  /* the same week, a good many years later */
  if (k) return `Today is ${k.date.split(' ').slice(1, 3).join(' ')}. So is episode ${NUM[k.n]}.`;
  if (fresh) return 'Be home before the lights come on.';
  if (again) return 'It’s Monday in Marrow.';
  return `Welcome back. It’s ${EPISODES[progress.ep - 1].date.split(' ')[0]} in Marrow.`;
}
async function boot() {
  const L = loading();
  L.set(0.12);
  const F = [
    '400 40px Caprasimo',
    '400 16px Overpass',
    '600 16px Overpass',
    '800 16px Overpass',
    "400 16px 'Courier Prime'",
    "700 16px 'Courier Prime'",
    "400 16px 'Permanent Marker'",
  ];
  await Promise.all(F.map((f) => document.fonts.load(f).catch(() => 0)));
  try {
    E.init(app);
  } catch (e) {
    console.error(e);
    app.append(
      h(
        'div',
        { class: 'nogl' },
        h('h1', {}, NAME),
        h(
          'p',
          {},
          'This game needs 3D graphics (WebGL 2), and this browser has them switched off. Try a current version of Chrome, Edge, Firefox or Safari, with hardware acceleration turned on.',
        ),
      ),
    );
    return;
  }
  ui.init(app);
  settle(EPISODES);
  E.late.push((dt) => A.frame(dt, E.cam, !!E.world?.env.deep));
  ui.onPause = pause;
  E.broken = (err, what) => {
    remember(err);
    if (what === 'picture') return lost();
    /* the test player reads it in the console, and the title can do without whatever it was */
    if (BOT || !dir) return;
    const d = dir;
    trouble(progress.ep, progress.sc, err);
    d.end();
  };
  addEventListener('error', (e) => remember(e.error || e.message));
  addEventListener('unhandledrejection', (e) => remember(e.reason));
  (window as any).__g = { E, ui, play, title, progress, settings, A, V, dir: () => dir, EPISODES };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    leave();
    if (dir && !E.paused && !BOT) pause();
  });
  const wake = () => {
    A.unlock();
  };
  addEventListener('pointerdown', wake, { once: true });
  addEventListener('keydown', wake, { once: true });
  if (BOT) {
    const { bot } = await import('./bot');
    bot(() => dir);
    L.done();
    if (TRY) attempt(TRY);
    else play(+(q.get('ep') || 1), q.get('sc') || 0);
    E.run();
    return;
  }
  L.set(0.45);
  await nextFrame();
  await nextFrame();
  E.run();
  if (TRY) {
    L.set(1);
    L.done();
    attempt(TRY);
    return;
  }
  if (q.has('ep')) {
    L.set(1);
    L.done();
    play(+q.get('ep')!, q.get('sc') || 0);
    return;
  }
  L.set(0.7);
  await nextFrame();
  await title(L);
}
if (!import.meta.env.VITE_RELEASE && q.has('view')) import('./view').then((m) => m.view(q));
else if (!import.meta.env.VITE_RELEASE && q.has('lab')) import('./lab').then((m) => m.lab(app));
else boot();

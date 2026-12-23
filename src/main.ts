import { LOGO, NAME } from './name';
import { E, settings } from './core/engine';
import { A } from './core/audio';
import { ui, h, Menu } from './ui/ui';
import { Cancel, Dir, Fail, progress, save, settle } from './story/director';
import { EPISODES } from './story/index';
import { house } from './levels/house';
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
  dir?.end();
  dir = null;
  ui.fade(1, 0.35);
  A.music(null, 1.2);
  await new Promise((r) => setTimeout(r, BOT ? 0 : 420));
  if (me !== tok) return;
  ui.close();
  E.shot = null;
  E.cine = false;
  E.paused = false;
  ui.blockPause = false;
  E.input.wantLock = !isTouch();
  if (!isTouch() && !BOT) E.input.lock();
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
          ui.fade(0, 0.2);
          return trouble(e, i);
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
  title();
}
function trouble(e: number, i: number) {
  E.input.unlock();
  ui.blockPause = true;
  ui.open({
    el: h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'pause' },
        h('h2', {}, 'The tape jammed'),
        h('p', { class: 'where' }, 'Something in this scene broke. Your place is saved.'),
        h(
          'div',
          { class: 'list' },
          ui.btn('Restart this scene', () => play(e, i), { 'data-first': true }),
          i + 1 < EPISODES[e - 1].scenes.length
            ? ui.btn('Skip to the next scene', () => play(e, i + 1))
            : e < EPISODES.length
              ? ui.btn('Go to the next episode', () => play(e + 1, 0))
              : null,
          ui.btn('Title screen', () => title()),
        ),
      ),
    ),
  });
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
                ['Light', 'Your torch, when you have one'],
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
                ['F', 'Torch, when you have one'],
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
function pause() {
  if (!dir || E.paused || ui.blockPause) return;
  E.paused = true;
  A.mute(true);
  const e = progress.ep,
    i = progress.sc,
    P = EPISODES[e - 1],
    S = P.scenes[i];
  const resume = () => {
    ui.close();
    E.paused = false;
    A.mute(false);
    E.input.wantLock = !isTouch();
    if (!isTouch()) E.input.lock();
  };
  ui.open({
    el: h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'pause' },
        h('h2', {}, 'Paused'),
        h('p', { class: 'where' }, `Episode ${NUM[e]}, ${P.title}. You are ${S.who}.`),
        h(
          'div',
          { class: 'list' },
          ui.btn('Keep going', resume, { 'data-first': true }),
          ui.btn('Restart this scene', () => {
            A.mute(false);
            play(e, i);
          }),
          ui.btn('Episodes', () => ui.open(tape())),
          ui.btn('How to play', () => ui.open(howto())),
          ui.btn('Settings', () => ui.open(ui.settingsMenu())),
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
export async function title() {
  const me = ++titleTok;
  tok++;
  dir?.end();
  dir = null;
  ui.fade(1, 0.4);
  ui.blockPause = true;
  E.paused = false;
  E.input.unlock();
  await new Promise((r) => setTimeout(r, 450));
  if (me !== titleTok) return;
  ui.close();
  E.player.release();
  E.ff = 1;
  const w = house('title');
  E.setWorld(w);
  A.amb('shorenight');
  A.music('title', 2);
  E.cine = true;
  const views = [
    [[-5.4, 1.55, 17.6], [-3.2, 1.85, 13.8], [2.8, 2.25, 4.6], [1.9, 2.3, 4.6], 40, 34],
    [[5.6, 1.2, 11.6], [3.4, 1.5, 9.6], [0.2, 2.2, 4.4], [0.4, 2.3, 4.4], 36, 40],
  ];
  const drift = async () => {
    for (let k = 0; me === titleTok; k++) {
      const v = views[k % views.length] as any;
      await E.move({ from: v[0], to: v[1], look: v[2], lookTo: v[3], fov: v[4], fovTo: v[5], dur: 46, ease: 'io', dof: 0.35, range: 7, hand: 0.6 });
    }
  };
  drift();
  const el = h(
    'div',
    { class: 'title' },
    h('div', { class: 'logo', html: LOGO, 'aria-label': NAME }),
    h('p', { class: 'tag' }, 'Be home before the lights come on.'),
    h(
      'div',
      { class: 'list' },
      started() && !progress.done
        ? ui.btn('Continue', () => play(progress.ep, progress.sc), {
            'data-first': true,
            small: `Episode ${NUM[progress.ep]}, ${EPISODES[progress.ep - 1].title}`,
          })
        : ui.btn('Start episode one', () => play(1, 0), { 'data-first': true }),
      started() ? ui.btn('Episodes', () => ui.open(tape())) : null,
      started() && !progress.done ? ui.btn('Start over', () => play(1, 0)) : null,
      ui.btn('How to play', () => ui.open(howto())),
      ui.btn('Settings', () => ui.open(ui.settingsMenu())),
    ),
    h('div', {
      class: 'keys',
      html: '<kbd>W A S D</kbd><span>Walk</span><kbd>Mouse</kbd><span>Look</span><kbd>E</kbd><span>Use</span><kbd>Shift</kbd><span>Run</span><kbd>C</kbd><span>Crouch</span><kbd>Q</kbd><span>Lost? Send a moth</span>',
    }),
  );
  await nextFrame();
  await nextFrame();
  if (me !== titleTok) return;
  ui.open({ el }, true);
  ui.fade(0, 1.6);
}
async function boot() {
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
  (window as any).__g = { E, ui, play, title, progress, settings, A, V, dir: () => dir, EPISODES };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dir && !E.paused && !BOT) pause();
  });
  const wake = () => {
    A.unlock();
  };
  addEventListener('pointerdown', wake, { once: true });
  addEventListener('keydown', wake, { once: true });
  if (BOT) {
    const { bot } = await import('./bot');
    bot(() => dir);
    if (TRY) attempt(TRY);
    else play(+(q.get('ep') || 1), q.get('sc') || 0);
    E.run();
    return;
  }
  const L = ui.load();
  L.set(0.35);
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
  const t = title();
  L.set(0.8, 'Leaving a light on');
  await t;
  L.set(1);
  L.done();
}
if (!import.meta.env.VITE_RELEASE && q.has('view')) import('./view').then((m) => m.view(q));
else if (!import.meta.env.VITE_RELEASE && q.has('lab')) import('./lab').then((m) => m.lab(app));
else boot();

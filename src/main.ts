import { NAME } from './name';
import { E, settings, store } from './core/engine';
import { A } from './core/audio';
import { ui, h, Menu } from './ui/ui';
import { plain } from './ui/dom';
import { clock, loading, porch } from './ui/front';
import { knock, sideways } from './ui/touch';
import { NUM, ask, seasonTape, tapes, type PickO } from './ui/picker';
import { album, take } from './play/album';
import { ahead, changed, finish, note, over, played, reach, shelve, swap, shelf } from './play/tapes';
import { season } from './play/state';
import { minds } from './play/talk';
import { FINDS, count, ofEpisode } from './play/finds/finds';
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
const log = ((window as any).__log = [] as any[]);
/** a scene by its place in the episode or by its id */
const place = (ep: number, sc: number | string) =>
  /^\d+$/.test('' + sc)
    ? +sc
    : Math.max(
        0,
        EPISODES[ep - 1].scenes.findIndex((S) => S.id === sc),
      );
/** the scene after this one */
const after = (e: number, i: number) =>
  i + 1 < EPISODES[e - 1].scenes.length ? { ep: e, sc: i + 1 } : e < EPISODES.length ? { ep: e + 1, sc: 0 } : null;

// ---- built by others beside us
/**
 * Vite looks for these files when it builds: as long as one is missing, a small stand-in does its job, and nobody has to touch this file when it comes.
 * A page either opens itself, or gives back a `Menu` for us to open
 */
const part = (m: Record<string, () => Promise<any>>, f: string, stand: () => Menu | void) => {
  const load = Object.values(m)[0];
  return async () => {
    const r = load ? await (await load())[f]() : stand();
    if (r?.el) ui.open(r);
  };
};
/** June's shoebox: everything that has been found (src/ui/shoebox.ts) */
const openShoebox = part(import.meta.glob('./ui/shoebox.ts'), 'openShoebox', () => ({
  el: h(
    'div',
    { class: 'panel' },
    h(
      'div',
      { class: 'set' },
      h('h2', {}, 'June’s shoebox'),
      season.found.length
        ? h(
            'div',
            { class: 'things' },
            ...season.found.flatMap((id) => (FINDS.get(id) ? [h('b', {}, FINDS.get(id)!.name), h('span', {}, plain(FINDS.get(id)!.text))] : [])),
          )
        : h('p', { class: 'where' }, 'Nothing yet. Keep your eyes open.'),
      h(
        'div',
        { class: 'list' },
        ui.btn('Done', () => ui.back(), { 'data-first': true }),
      ),
    ),
  ),
}));
/** the instant camera (src/play/camera.ts) */
const openCamera = part(import.meta.glob('./play/camera.ts'), 'openCamera', () => {
  resume();
  take('own.' + Date.now().toString(36), progress.ep);
  A.sfx('flash', { v: 0.6 });
  ui.note('', 'Kept in the shoebox');
  setTimeout(() => ui.noteOff(), 1800);
});
/**
 * What stands round the scenes (src/ui/season.ts): `seasonFrame.before` runs before every scene (the titles, "previously"; `sat`: somebody has just
 * sat down), `seasonFrame.after` when an episode is over and the place is safe: the card, "next time", and whether they go on or take a break
 */
interface Round {
  before?: (s: Dir, ep: number, sc: number, sat: boolean) => Promise<void>;
  after?: (s: Dir, ep: number) => Promise<'on' | 'break'>;
}
const frame = Object.values(import.meta.glob('./ui/season.ts'))[0] as (() => Promise<any>) | undefined;
/** until the closing card is there: the two buttons */
function interval(ep: number): Promise<'on' | 'break'> {
  const all = ofEpisode(ep),
    N = EPISODES[ep];
  E.cine = true;
  ui.blockPause = true;
  ui.fade(1, 0.8);
  return new Promise((res) => {
    const go = (r: 'on' | 'break') => () => res(r);
    ui.open(
      {
        el: h(
          'div',
          { class: 'panel black' },
          h(
            'div',
            { class: 'pause' },
            h('h2', {}, `End of episode ${NUM[ep]}`),
            h('p', { class: 'where' }, all.length ? `${count(all)} of ${all.length} things found. Your place is safe.` : 'Your place is safe.'),
            h(
              'div',
              { class: 'list' },
              ui.btn('Next episode', go('on'), { 'data-first': true, class: 'wide', small: `${N.title}. ${N.date}` }),
              ui.btn('Take a break', go('break')),
            ),
          ),
        ),
      },
      true,
    );
  });
}

// ---- playing
/** when the last place in this scene was kept, by the scene's own clock (it stands still in the pause menu): what a restart would cost */
let since = 0,
  sinceMark = '';
export interface PlayO {
  /** go on at the last place that was kept inside the scene */
  keep?: boolean;
  /** chosen from the tape: when the scene is over, ask whether the story goes on from here */
  look?: boolean;
  /** somebody has just sat down */
  sat?: boolean;
}
/** run the season from a given scene, straight through to the credits */
export async function play(ep: number, sc0: number | string, o: PlayO = {}) {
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
  if (!o.keep) progress.mark = '';
  const round: Round = (!BOT && frame && (await frame()).seasonFrame) || {};
  /** something that stands round a scene runs like a small scene of its own. A mistake in it never stops the story */
  const beside = async <T>(f: (s: Dir) => Promise<T>): Promise<T | null> => {
    const d = (dir = new Dir());
    d.label = 'frame';
    try {
      return await f(d);
    } catch (err) {
      if (me === tok && !(err instanceof Cancel)) {
        console.error(err);
        remember(err);
      }
      return null;
    } finally {
      d.end();
      ui.blockPause = false;
    }
  };
  const lastEp = BOT && q.has('only') ? ep : EPISODES.length;
  let look = o.look,
    sat = !!o.sat;
  for (let e = ep; e <= lastEp; e++) {
    const P = EPISODES[e - 1];
    for (let i = e === ep ? sc : 0; i < P.scenes.length; i++) {
      const S = P.scenes[i];
      reach(e, i, S.id);
      if (round.before) {
        await beside((s) => round.before!(s, e, i, sat));
        if (me !== tok) return;
      }
      sat = false;
      const d = (dir = new Dir());
      d.fast = BOT && !q.has('watch');
      d.label = `${e}.${i} ${S.name}`;
      d.id = S.id;
      d.from = sinceMark = progress.mark;
      since = 0;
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
      const n = after(e, i),
        far = look && !BOT ? ahead() : null;
      look = false;
      /* they have looked at an old scene again: the story is still where it was */
      if (far && n && (n.ep !== far.ep || n.sc !== far.sc)) {
        const back = await which(S.name, far.ep);
        if (me !== tok) return;
        if (back) return play(far.ep, far.sc);
      }
    }
    if (BOT) continue;
    const last = e >= EPISODES.length;
    /* the place is safe before anything else is shown */
    if (last) finish();
    else reach(e + 1, 0, EPISODES[e].scenes[0].id);
    dir = null;
    const go = round.after ? await beside((s) => round.after!(s, e)) : last ? null : await interval(e);
    if (me !== tok) return;
    if (last) break;
    if (go === 'break') return void title();
    ui.close(0.35);
    ui.blockPause = false;
    ui.relock();
  }
  if (BOT) {
    if (!q.has('end')) return void log.push({ done: true });
    finish();
  }
  /* somebody has turned it off on the way out */
  porchOff = true;
  title();
}
/** a scene from the tape is over: on from here, or back to where the story is? */
const which = (name: string, ep: number) =>
  new Promise<boolean>((res) => {
    ui.blockPause = true;
    ui.fade(1, 0.6);
    const go = (v: boolean) => () => {
      ui.close(0.3);
      ui.blockPause = false;
      ui.relock();
      res(v);
    };
    ui.open(
      {
        el: h(
          'div',
          { class: 'panel black' },
          h(
            'div',
            { class: 'pause' },
            h('h2', {}, 'That was the scene'),
            h('p', { class: 'where' }, `“${name}”. Your story is in episode ${NUM[ep]}.`),
            h('div', { class: 'list' }, ui.btn(`Back to episode ${NUM[ep]}`, go(true), { 'data-first': true }), ui.btn('Go on from here', go(false))),
          ),
        ),
      },
      true,
    );
  });
/** the last few things that went wrong, for whoever made this (they can be copied from the settings) */
const wrong = ((window as any).__wrong = store.get('wrong', { l: [] as string[] }).l);
const remember = (err: any) => {
  const t = `${dir?.label || 'title'}: ${String(err?.stack || err?.message || err).slice(0, 600)}`;
  if (wrong[wrong.length - 1] === t) return;
  wrong.push(t);
  if (wrong.length > 5) wrong.shift();
  store.set('wrong', { l: wrong });
};
/** how often each scene has broken since the page was opened */
const jams: Record<string, number> = {};
/** a scene cannot go on: start it again, or leave it out. Nothing is lost */
function trouble(e: number, i: number, err?: any) {
  remember(err);
  const id = EPISODES[e - 1].scenes[i].id,
    again = (jams[id] = (jams[id] || 0) + 1) > 1,
    n = after(e, i);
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
            /* the second time not from the middle of it: that may be what breaks */
            ui.btn(
              'Start this scene again',
              go(() => play(e, i, { keep: !again })),
              { 'data-first': !again },
            ),
            n &&
              ui.btn(
                n.ep === e ? 'Skip to the next scene' : 'Go to the next episode',
                go(() => play(n.ep, n.sc)),
                { 'data-first': again },
              ),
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

// ---- menus
const picker: PickO = {
  play(ep, sc) {
    const f = ahead(),
      far = f && f.ep === ep && f.sc === sc;
    A.mute(false);
    play(ep, sc, { look: !far });
  },
  fresh() {
    A.mute(false);
    porchOff = false;
    title();
  },
};
function howto(): Menu {
  const touch = E.input.dev === 'touch' || isTouch(),
    k = (a: string) => h('i', { html: ui.keycap(a) });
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
          ...(
            (touch
              ? [
                  ['Left thumb', 'Walk. Push to the edge to run, but it can hear you run'],
                  ['Right thumb', 'Look around'],
                  ['Big button', 'It says what it would do. Keep it down when a ring fills'],
                  ['Duck', 'Slower, much quieter'],
                  ['Light', 'Your flashlight, when you have one'],
                  ['Lost?', 'Send a moth. It knows the way to where you need to be'],
                ]
              : [
                  [k('W A S D'), 'Walk'],
                  [k('Mouse'), 'Look'],
                  [k('use'), 'Use, talk, hide, step out. Keep it down when a ring fills'],
                  [k('run'), 'Run. It can hear you run'],
                  [k('crouch'), 'Duck. Slower, much quieter'],
                  [k('light'), 'Flashlight, when you have one'],
                  [k('alt'), 'Lost? Send a moth. It knows the way'],
                  [k('talk'), 'Answer the radio, when you have one'],
                  [k('skip'), 'Hold it to skip while people are talking'],
                  [k('pause'), 'Pause'],
                ]) as [any, string][]
          ).flatMap(([a, b]) => [typeof a === 'string' ? h('i', {}, h('kbd', {}, a)) : a, h('span', {}, b)]),
        ),
        h('p', { class: 'fine' }, 'You never choose who you are. The story hands you whoever is standing in the worst place at the worst time.'),
        h(
          'div',
          { class: 'list' },
          ui.btn('Done', () => ui.back(), { 'data-first': true }),
        ),
      ),
    ),
  };
}
/** from the pause menu back into the game */
function resume() {
  ui.close();
  E.paused = false;
  A.mute(false);
  ui.relock();
}
function pause() {
  if (!dir || E.paused || ui.blockPause) return;
  E.paused = true;
  A.mute(true);
  ui.snd('pause', { v: 0.5 });
  const d = dir,
    e = progress.ep,
    i = progress.sc,
    P = EPISODES[e - 1],
    S = P.scenes[i],
    n = after(e, i);
  /** seconds of play that would have to be done again */
  const cost = d.t - since;
  const way = d.want?.p && !E.cine && !d.modal && E.player.mode !== 'none';
  const restart = () => {
    A.mute(false);
    play(e, i, { keep: true });
  };
  const again = `You start ${progress.mark ? 'where this part began' : 'at the beginning of this scene'}.`;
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
          { class: 'cols' },
          h(
            'div',
            { class: 'list' },
            ui.btn('Keep going', resume, { 'data-first': true }),
            way &&
              ui.btn('Show me the way', () => {
                resume();
                E.input.press('alt');
                E.input.release('alt');
              }),
            d.fails > 2 && n && ui.btn('Skip this scene', () => (A.mute(false), play(n.ep, n.sc))),
            ui.btn('What did they say?', () => ui.open(ui.saidMenu())),
            ui.btn('June’s shoebox', openShoebox),
            ui.btn('Take a picture', openCamera),
          ),
          h(
            'div',
            { class: 'list' },
            ui.btn('Episodes', () => ui.open(seasonTape(picker))),
            ui.btn('How to play', () => ui.open(howto())),
            ui.btn('Settings', () => ui.open(ui.settingsMenu())),
            h(
              'div',
              { class: 'apart' },
              ui.btn('Restart this scene', () =>
                cost > 60
                  ? ui.open(
                      ask({ title: 'Start this scene again?', text: again, yes: 'Start it again', no: 'Keep going', then: restart, not: resume }),
                    )
                  : restart(),
              ),
              ui.btn(
                'Title screen',
                () => {
                  A.mute(false);
                  title();
                },
                cost > 60 ? { small: `Next time: ${again[0].toLowerCase()}${again.slice(1, -1)}` } : {},
              ),
            ),
          ),
        ),
      ),
    ),
    back: resume,
  });
}
/** somebody goes, or may be about to: what they were doing stands beside "Continue" next time */
function leave() {
  if (!dir || BOT || !dir.goalText || progress.done) return;
  progress.aim = dir.goalText;
  note();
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

// ---- the first screen
/** the porch light is off when the page is opened after the last episode, and when the last episode ends */
let porchOff = progress.done;
/** the first screen (src/ui/front.ts). `L`: the picture that is on the page until this one is ready */
export async function title(L?: ReturnType<typeof loading>) {
  const me = ++titleTok;
  tok++;
  leave();
  dir?.end();
  dir = null;
  ui.hand = '';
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
    fresh = !played() && !again,
    P = EPISODES[progress.ep - 1],
    far = ahead(),
    hr = clock().getHours();
  /** from the beginning. Nobody's story is taped over without a question */
  const sit = (ep: number, sc: number, o: PlayO = {}) => void sideways(ui).then(() => play(ep, sc, { sat: true, ...o })),
    start = () => sit(1, 0),
    anew = () =>
      ui.open(
        ask({
          title: 'Tape over it?',
          text: `You are in episode ${NUM[progress.ep]}. The shoebox stays.`,
          yes: 'Start from the beginning',
          no: 'Keep my place',
          then: () => {
            over();
            start();
          },
          more: ['Use another tape', () => ui.open(tapes(picker))],
        }),
      );
  await porch(
    {
      alive: () => me === titleTok,
      fresh,
      dark: (fresh && !!L) || (again && porchOff),
      found: season.found.filter((id) => FINDS.get(id)?.kind === 'keep').length,
      loon: season.found.some((id) => FINDS.get(id)?.kind === 'loon'),
      home: again,
      switchText: again ? 'Turn it back on' : 'Turn on the porch light' + (hr >= 6 && hr < 16 ? ' anyway' : ''),
      greeting: greeting(fresh, again),
      lines: () => [
        fresh
          ? ui.btn('Start episode one', start, { 'data-first': true, class: 'wide' })
          : again
            ? ui.btn('Play it again', () => (over(), start()), {
                'data-first': true,
                class: 'wide',
                small: 'From the beginning. The shoebox stays yours',
              })
            : ui.btn(far ? 'Go on from here' : 'Continue', () => sit(progress.ep, progress.sc, { keep: true }), {
                'data-first': true,
                class: 'wide',
                small: `Episode ${NUM[progress.ep]}, ${P.title}` + (progress.aim ? `<br>${plain(progress.aim)}` : ''),
              }),
        far && ui.btn(`Back to episode ${NUM[far.ep]}`, () => sit(far.ep, far.sc)),
        !fresh && ui.btn('Episodes', () => ui.open(seasonTape(picker))),
        !fresh && ui.btn('June’s shoebox', openShoebox),
        !fresh && !again && ui.btn('Start over', anew),
        fresh && shelf.list.some((t, i) => t && i !== shelf.cur) && ui.btn('Another tape', () => ui.open(tapes(picker))),
      ],
      minutes: P.minutes || 20,
      picture: fresh ? null : album[album.length - 1],
      forgetful: !store.ok,
      start,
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
  if (fresh) return 'Be home before the lights come on.';
  /* the same week, a good many years later */
  if (k) return `Today is ${k.date.split(' ').slice(1, 3).join(' ')}. So is episode ${NUM[k.n]}.`;
  if (again) return 'It’s Monday in Marrow.';
  return `Welcome back. It’s ${EPISODES[progress.ep - 1].date.split(' ')[0]} in Marrow.`;
}

// ---- the page
/**
 * When a new version of the game is published, every page that is open is loaded anew, also in the middle of a scene. The page that goes leaves a note,
 * and the one that comes reads it
 */
const hot = () => (window as any).claude?.hot;
interface Note {
  ep?: number;
  sc?: string;
  /** only where this browser keeps nothing: everything */
  all?: { progress: typeof progress; season: typeof season };
}
const left = () =>
  new Promise<Note>((res) => {
    const H = hot();
    if (!H?.ready) return res(H?.data ?? {});
    setTimeout(() => res({}), 1500);
    H.ready((d: Note) => res(d ?? {}));
  });
async function boot() {
  const L = loading();
  L.set(0.12);
  const was = left(),
    F = [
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
  ui.prompts.whom = () => {
    const it = dir?.near,
      m = it?.id.startsWith('talk ') && minds(dir!).all.find((x) => x.it === it);
    return m ? { at: m.a.headPos(), fresh: m.n < (m.says.talks?.length || 0) } : null;
  };
  ui.solver = () => (dir?.want?.k === 'mini' && dir.want.auto) || null;
  const N = await was;
  if (N.all && !store.ok) {
    Object.assign(progress, N.all.progress);
    Object.assign(season, N.all.season);
  }
  settle(EPISODES);
  shelve();
  porchOff = progress.done;
  /* somebody else's tape: nobody else's lines, and somebody new gets the first lessons again */
  changed.push(() => {
    ui.talk.forget();
    if (!played()) ui.lessons.forget();
  });
  hot()?.snapshot?.((): Note => ({
    ...(dir && !BOT ? { ep: progress.ep, sc: progress.at } : {}),
    ...(store.ok ? {} : { all: { progress, season } }),
  }));
  E.late.push((dt) => A.frame(dt, E.cam, !!E.world?.env.deep));
  let caught = false;
  E.hooks.push((dt) => {
    if (dir && progress.mark !== sinceMark) {
      sinceMark = progress.mark;
      since = dir.t;
    }
    if (E.paused || ui.menu || !dir || BOT) return;
    ui.lessons.watch(dt, dir);
    if (dir.failT && !caught) knock(40);
    caught = !!dir.failT;
  });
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
  /** the test player */
  const helper = () => import('./bot').then((m) => m.bot(() => dir));
  /* for tests. `helper`: from here on somebody plays by themselves, in a game that knows nothing of it (menus, cards between the episodes) */
  (window as any).__g = {
    E,
    ui,
    play,
    title,
    progress,
    settings,
    A,
    V,
    dir: () => dir,
    EPISODES,
    tape: { swap, shelf, ahead, reach, finish },
    helper,
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    leave();
    if (dir && !E.paused && !BOT) pause();
  });
  const wake = () => {
    /* the switch on the porch is the first sound of all, and nothing may be in its way */
    if (document.querySelector('.wall')) return;
    A.unlock();
    removeEventListener('pointerdown', wake);
    removeEventListener('keydown', wake);
  };
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);
  if (BOT) {
    await helper();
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
  /** straight into the game */
  const into = (f: () => void) => {
    L.set(1);
    L.done();
    f();
  };
  if (TRY) return into(() => attempt(TRY));
  if (q.has('ep')) return into(() => play(+q.get('ep')!, q.get('sc') || 0));
  if (N.ep) {
    into(() => play(N.ep!, N.sc || 0, { keep: true }));
    ui.note('', 'A new version has come in. You are where you were.');
    setTimeout(() => ui.noteOff(), 4500);
    return;
  }
  L.set(0.7);
  await nextFrame();
  await title(L);
}
if (!import.meta.env.VITE_RELEASE && q.has('view')) import('./view').then((m) => m.view(q));
else if (!import.meta.env.VITE_RELEASE && q.has('lab')) import('./lab').then((m) => m.lab(app));
else boot();

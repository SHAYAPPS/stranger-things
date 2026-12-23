// The two picture houses, the drive-in and the Vista on Main Street, each to be tried by itself. What they are for: docs/handbook/screens.md.
// The two scenes in here are sketches without words. They show that everything a scene needs is there, and in what order it is meant to be used.
import type * as THREE from 'three';
import { A } from '../core/audio';
import { E } from '../core/engine';
import { bigScreen, drivein, type Drive, type DriveV } from '../levels/drivein';
import { driveinLife } from '../levels/drivein/life';
import { type Cam, cinema, type Cinema } from '../levels/cinema';
import type { Does } from '../levels/cinema/crowd';
import { LAST_REEL, NEATLY, PICTURES, reelOf, type Shot, slide } from '../levels/cinema/film';
import { cinemaLife } from '../levels/cinema/life';
import { town } from '../levels/town';
import { vistaLife } from '../levels/shops/vista';
import type { World } from '../core/world';
import type { Dir } from '../story/director';
import { ui } from '../ui/ui';
const q = new URLSearchParams(location.search);
const houses = async (s: Dir) => (await s.level(() => cinema('both'))).obj as unknown as Cinema;
const field = async (s: Dir, v: DriveV) => (await s.level(() => drivein(v))).obj as unknown as Drive;
/** one of the places where the level itself would put a camera */
const from = (s: Dir, c: Cam, dur = 9, o: Partial<Parameters<Dir['shot']>[0]> = {}) =>
  s.shot({ from: c.from, look: c.look, fov: c.fov, dur, hand: 0.5, dof: 0, ...o });
type Place = { make: () => World; life: (s: Dir) => () => void; who: string; at: string };
const PLACES: Record<string, Place> = {
  vista: { make: () => cinema('both'), life: (s) => cinemaLife(s, { in: 'vista' }), who: 'june', at: 'vista.foyer' },
  lyric: { make: () => cinema('both'), life: (s) => cinemaLife(s, { in: 'lyric' }), who: 'toby', at: 'lyric.foyer' },
  drivein: { make: () => drivein((q.get('v') as DriveV) || 'wed'), life: (s) => driveinLife(s), who: 'ray', at: 'gate' },
  street: { make: () => town((q.get('v') as 'night') || 'night'), life: (s) => vistaLife(s), who: 'june', at: 'vista.entry' },
};
/** walk about, with everything switched on that can be touched: ?try=screens&in=vista|lyric|drivein|street&v=..&who=..&at=<mark> */
async function walk(s: Dir) {
  const p = PLACES[q.get('in') || 'vista'];
  await s.level(p.make);
  s.play(s.actor(q.get('who') || p.who, q.get('at') || p.at));
  E.player.canLight = true;
  p.life(s);
  await s.fadeIn(0.4);
  await s.until(() => s.fast);
}
/** touches everything there is, once with everybody who might come by: the quickest way to find out that something is broken */
async function touch(s: Dir) {
  const only = q.get('in');
  for (const [k, p] of Object.entries(PLACES)) {
    if (only && only !== k) continue;
    const w = await s.level(p.make),
      a = s.actor(p.who, p.at);
    s.play(a);
    await s.fadeIn(0.1);
    p.life(s);
    for (const who of ['june', 'toby', 'dez', 'ray']) {
      a.id = who;
      for (const it of w.inter.filter((i) => /^(cin|di|vis)-/.test(i.id))) {
        const t = s.t;
        it.cb();
        await s.until(() => it.on || !w.inter.includes(it) || s.t - t > 40);
        if (s.t - t > 40) console.error(`${k}: ${it.id} never came to an end for ${who}`);
      }
      if (!s.fast) break;
    }
  }
}
// ---------------------------------------------------------------- the picture houses
/** what the projector knows: ?try=screens-film for all of it, &id=feet&y=1962 for one picture */
async function pictures(s: Dir) {
  const o = await houses(s),
    id = q.get('id'),
    d = s.fast ? 0.4 : +(q.get('d') || (id ? 30 : 6)),
    all: Shot[] = id
      ? [{ id, d, y: +(q.get('y') || 1962) }]
      : [...Object.keys(PICTURES).map((k) => ({ id: k, d, y: 1962 })), ...reelOf([1951, 1976, 1983], d / 2, d / 3)];
  await s.fadeIn(0.2);
  await s.cut(async () => {
    void from(s, o.cams[q.get('cam') || 'lyric.wide'], 999);
    o.show.onShot = (x) => ui.note(x.id, x.y ? String(x.y) : '');
    await o.show.run(all);
  });
}
/** They do what the screen says. One slide for everything they can do */
const SAYS: [Does, string, string?][] = [
  ['hats', 'PLEASE REMOVE\nYOUR HATS', 'Thank you'],
  ['hush', 'QUIET\nPLEASE'],
  ['count', 'IS THE SEAT\nNEXT TO YOU TAKEN?', 'Look again'],
  ['chew', 'POPCORN', '5¢ in the lobby'],
  ['cry', 'CRYING CHILDREN\nIN THE LOBBY', 'So may their fathers'],
  ['drop', 'DID YOU DROP\nSOMETHING?'],
  ['lean', 'WHO IS THE VILLAIN?', 'Do not tell your neighbor'],
  ['feet', 'FEET OFF\nTHE SEATS'],
  ['part', 'BACK ROW', 'We can see you'],
  ['look', 'ONE GLOVE, LEFT', 'Is it yours?'],
  ['saucer', 'OUR DISHES', 'A free saucer with every ticket'],
  ['turn', 'YOUR PROJECTIONIST', 'He is up there'],
  ['left', 'AT THE ORGAN', 'Please do not help'],
  ['close', 'IT IS COLD OUT', 'Sit closer'],
  ['down', 'PLEASE\nBE SEATED'],
  ['sigh', 'THE END'],
  ['leave', 'INTERMISSION', 'Five minutes'],
  ['sit', 'THE PICTURE\nWILL GO ON'],
  ['tip', 'GOOD EVENING'],
  ['talk', 'TALK AMONG\nYOURSELVES'],
];
async function slides(s: Dir) {
  const o = await houses(s);
  await s.fadeIn(0.2);
  await s.cut(async () => {
    for (const [what, a, b] of SAYS) {
      void from(s, o.cams[what === 'leave' || what === 'sit' ? 'lyric.above' : what === 'turn' ? 'lyric.beam' : 'lyric.faces'], 30);
      o.machine.slide(slide(a, b));
      ui.note(what, a.replace('\n', ' '));
      await Promise.all([o.aud.obey(what), s.wait(4)]);
      if (what === 'hats') await o.aud.hats(false);
    }
  });
}
/** down the aisles with somebody very tall in them: ?try=screens-usher&up=1 while everybody is standing */
async function usher(s: Dir) {
  const o = await houses(s),
    toby = s.play(s.actor('toby', 'lyric.in1'));
  o.show.run(reelOf([1953, 1958, 1964, 1971, 1979]), { loop: true });
  await s.fadeIn(0.3);
  if (q.get('up')) await o.aud.obey('leave');
  await s.attempt(async () => {
    toby.put(...at3(s, 'lyric.in1'), 0);
    s.hunter({ at: 'lyric.u5', patrol: Array.from({ length: 12 }, (_, i) => 'lyric.u' + (((i + 4) % 12) + 1)), run: 2.6, walk: 0.9, sight: 6 });
    await s.go('Get to the door beside the screen', 'lyric.exit', 1);
  });
}
const at3 = (s: Dir, m: string) => s.w.at(m).toArray() as [number, number, number];
/** `same-projector`, from end to end: one projector, two rooms */
async function projector(s: Dir) {
  const o = await houses(s),
    { show, aud, machine, cams } = o,
    toby = s.actor('toby', 'lyric.in1'),
    june = s.actor('june', 'vista.booth.machine');
  s.play(toby);
  /* Below. It turns by itself. While their feet are walking it is dark in here, and when they get to the light it is not */
  show.run(reelOf([1953, 1958, 1964, 1971, 1979]), { loop: true });
  await s.fadeIn(0.6);
  await s.attempt(async () => {
    toby.put(...at3(s, 'lyric.in1'), 0);
    aud.mind({ who: () => E.player.pos, secs: 1.7, on: (k) => ui.threat(k, 1), seen: () => s.fail('seen') });
    await s.go('Go while it is *dark*. Stand still while it is *light*', 'lyric.D1', 0.9);
  });
  aud.mind(null);
  ui.threat(0, 0);
  /* Somebody parks a car very neatly */
  await s.cut(async () => {
    void from(s, cams['lyric.hall'], 30);
    await show.run(s.fast ? NEATLY.map((x) => ({ ...x, d: 0.2 })) : NEATLY);
    /* ...and then the picture jumps. It is Thursday afternoon, and June has struck the arc */
    show.film('porch').jump();
    A.sfx('filmflap', { v: 0.6 });
    await s.wait(0.9);
    machine.run = machine.arc = 1;
    machine.slide(null);
    A.sfx('arc', { p: s.w.at('vista.booth.machine'), v: 0.7 });
    void from(s, cams['vista.machine'], 14);
    await s.wait(1.6);
    /* what comes to a real lamp, comes to this one */
    machine.come = show.over.moths = 1;
    await s.wait(3);
    void from(s, cams['lyric.hall'], 9);
    aud.obey('turn');
    await s.wait(3);
    show.over.hand = 1;
    june.do('reach');
    await s.wait(2.6);
    show.over.hand = show.over.moths = 0;
  });
  /* Above. A box of slides, and a room full of people who still do what the screen says */
  s.play(june);
  const put = async (c: HTMLCanvasElement, what: Does | null, cam: string, wait: number) => {
    s.play(june);
    await s.use('vista.booth.slides', 'Take a slide', { goal: 'The box of slides', r: 1.3 });
    await s.use('vista.booth.machine', 'Put it in', { goal: 'Put it in the machine', r: 1.3 });
    machine.slide(c);
    A.sfx('slidein', { p: june.pos, v: 0.6 });
    await s.cut(async () => {
      void from(s, cams['vista.atWindow'], 4);
      await s.wait(1.2);
      void from(s, cams[cam], 20);
      const did = aud.obey(what);
      await Promise.all([did, s.wait(wait)]);
    });
  };
  await put(slide('PLEASE REMOVE\nYOUR HATS', 'Thank you'), 'hats', 'lyric.faces', 4);
  await put(slide('INTERMISSION', 'Five minutes'), 'leave', 'lyric.above', 6);
  /* Below. They stand in both aisles with a gap down the middle, and they make room */
  s.play(toby);
  await s.attempt(async () => {
    toby.put(...at3(s, 'lyric.D1'), 0);
    s.hunter({
      at: 'lyric.u11',
      patrol: ['lyric.u10', 'lyric.u9', 'lyric.u8', 'lyric.u7', 'lyric.u6', 'lyric.u5', 'lyric.u4'],
      run: 2.4,
      walk: 0.8,
      sight: 5,
    });
    await s.go('Walk between them', 'lyric.front', 1.4);
  });
  const L = s.lamp!;
  L.set('script');
  /* One lamp, two screens. He climbs into the light, and in the dry house, where nobody stands, his shadow is on the wall */
  await s.go('Up the steps', 'lyric.stage', 0.8);
  await s.cut(async () => {
    machine.slide(null);
    void aud.obey('sit');
    toby.put(...at3(s, 'lyric.stage'), Math.PI);
    void from(s, cams['lyric.shadow'], 12);
    await s.wait(1.8);
    toby.do('wave');
    await s.wait(0.9);
    void from(s, cams['vista.shadow'], 14);
    await s.wait(1.2);
    toby.do('wave');
    await s.wait(2.2);
    /* She has only got a hand to answer with. It is as big as a house */
    void from(s, cams['vista.lens'], 5);
    june.do('reach');
    await s.wait(1.4);
    show.over.hand = 1;
    void from(s, cams['lyric.shadow'], 14);
    await s.wait(1.6);
    show.over.pat = 1;
    await s.wait(4.2);
    show.over.hand = show.over.pat = 0;
    await s.wait(1.2);
  });
  /* The last one is clear glass and a grease pencil */
  await put(slide('KEEP\nTALKING', '', { hand: true }), null, 'lyric.aisle', 5);
  await s.cut(async () => {
    /* It turns round, and looks up the beam. So do all of them */
    s.bg(L.go(s.w.at('lyric.back'), 0.9));
    void aud.obey('turn');
    void from(s, cams['lyric.fromScreen'], 12);
    await s.wait(4);
    machine.come = 0;
    void from(s, cams['vista.machine'], 6);
    await s.wait(2.4);
  });
  s.play(june);
  await s.use('vista.booth.machine', 'Pull the rods apart', { goal: 'Put it out', r: 1.4 });
  machine.arc = machine.run = 0;
  show.lamp(0);
  A.sfx('switch', { p: june.pos, v: 0.8, r: 0.6 });
  L.show(false);
  await s.wait(2);
}
/** the epilogue: the reel that has been missing since 1950 */
async function last(s: Dir) {
  const o = await houses(s);
  o.reel.visible = false;
  o.machine.run = o.machine.arc = 1;
  s.lights('vista.work', false);
  await s.fadeIn(0.4);
  await s.cut(async () => {
    void from(s, o.cams['vista.machine'], 4);
    await s.wait(3);
    void from(s, o.cams['vista.hall'], 30);
    await o.show.run(s.fast ? [{ ...LAST_REEL[0], d: 1 }] : [{ id: 'count', n: 3, each: 0.8, d: 2.4 }, ...LAST_REEL]);
    o.show.cast(null);
    await s.wait(2);
  });
}
// ---------------------------------------------------------------- the drive-in
/** Somebody small counts, out of a loudspeaker. `A.counting` comes with the sound; without it the line only crackles */
const counts = (n: number, p: THREE.Vector3) => {
  const f = (A as unknown as { counting?: (n: number, o: unknown) => { n: number; stop(t?: number): void } }).counting;
  if (f) return f.call(A, n, { p, v: 0.5 });
  const l = A.loop('static', { p, v: 0.12 });
  return { n: n + 3, stop: (t = 0.2) => l.stop(t) };
};
/** `row-f`: one of forty speakers is counting, and it is always the next one. The needle, and the wrong ones, belong to whisperers() in src/play/mini/speaker.ts */
async function rowf(s: Dir) {
  const D = await field(s, 'wed'),
    ray = s.play(s.actor('ray', 'gate'));
  s.torch(true);
  await s.fadeIn(0.6);
  let n = 4006;
  for (const id of D.trail) {
    const p = D.field.speaker(id),
      small = counts(n, p);
    await s.use(p, 'Listen', { goal: 'Somebody is counting. *Listen*', r: 1.5 });
    ray.lookAt(p);
    A.sfx('click', { p, v: 0.4 });
    await s.wait(1.2);
    n = small.n + 1;
    small.stop(0.2);
    ray.lookAt(null);
  }
  /* The last one hangs at the fence, and beyond it a light is standing on the water */
  D.water.want = 1;
  await s.go('Go down to the water', 'bank', 1.6);
  await s.cut(async () => {
    void from(s, D.cams.water, 8);
    await s.wait(3);
    D.water.blink();
    await s.wait(3);
    D.water.want = 0;
    await s.wait(2);
  });
}
/** Sunday: Wally's power, and what the whole lake can see from then on */
async function sunday(s: Dir) {
  const D = await field(s, 'sun');
  s.play(s.actor(q.get('who') || 'june', 'booth.door'));
  driveinLife(s, { skip: ['lever'] });
  await s.fadeIn(0.6);
  await s.use('booth.lever', 'Throw the big switch', { goal: 'Turn it on', r: 1.4, h: 1.4 });
  D.houses.lever.k = 1;
  A.sfx('breaker', { p: E.player.pos, v: 0.9 });
  await s.cut(async () => {
    void from(s, D.cams.field, 14);
    await D.power(true);
    void from(s, D.cams.screen, 8);
    D.show.over.moths = 1;
    await s.wait(4);
    void from(s, D.cams.lake, 8);
    await s.wait(4);
  });
  if (!s.fast) await s.go('Look around', 'last', 1.4);
}
/** the cheap one, for any other level: it stands in front of the town's own screen and hides it. from the end of the pier, or &at=<mark> */
async function lake(s: Dir) {
  const w = await s.level(() => town((q.get('v') as 'night') || 'night'));
  s.play(s.actor('june', q.get('at') || 'pier'));
  const big = bigScreen(w, 135.4, w.phys.height(135.4, -6), -6, { yaw: -Math.PI / 2 });
  await s.fadeIn(0.4);
  await s.wait(1.5);
  big.want = 1;
  await s.wait(2);
  await s.cut(async () => {
    const e = E.player.pos;
    void s.shot({ from: [e.x + 2, e.y + 1.7, e.z + 1], look: big.p, fov: 34, dur: 12, dof: 0 });
    await s.wait(5);
  });
  await s.until(() => s.fast);
}
export const tries = {
  screens: walk,
  'screens-touch': touch,
  'screens-film': pictures,
  'screens-slides': slides,
  'screens-usher': usher,
  'screens-projector': projector,
  'screens-last': last,
  'screens-rowf': rowf,
  'screens-sunday': sunday,
  'screens-lake': lake,
};

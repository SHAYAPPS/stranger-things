// June's shoebox, the camera and the prints, by themselves (docs/handbook/shoebox.md). Nothing in here is written to the saved game.
//   ?try=shoebox&n=3      the box with n things in it: 0, 3, 12, 100. What the game has comes first; the rest is made up, and only here
//        &at=<find id>    what is taken out first     &pics=4 &who=6   so many pictures and people     &fresh=1  nothing has been looked at yet
//        &town=1          real pictures of the town (slow: it is built for them). Otherwise painted ones
//   ?try=camera           the viewfinder, with company     &who=june,ray  &level=town:dusk  &at=x,z,yaw
//   ?try=print            a print that develops in your hand
import type { Dir } from '../story/director';
import { progress } from '../story/director';
import { LEVELS } from '../levels/index';
import { emptyRoom } from '../levels/empty';
import { E, store } from '../core/engine';
import { SONGS } from '../core/songs';
import { canvas, rng } from '../core/util';
import { loon } from '../kit/landmarks';
import { mat } from '../gfx/materials';
import { define, FINDS, ofKind, type Find, type Kind } from '../play/finds';
import { season } from '../play/state';
import { TOWN } from '../play/folk';
import { PLACES } from '../play/places';
import { album, expose, playAlbum } from '../play/album';
import { openShoebox } from '../ui/shoebox';
import { openCamera } from '../play/camera';
import { wing } from '../ui/desk';
const q = new URLSearchParams(location.search),
  num = (k: string, d: number) => (q.has(k) ? +q.get(k)! : d);
/** in here nothing is remembered */
const dry = () => {
  store.set = () => true;
  playAlbum();
};

// ---- things that exist only here
type Make = NonNullable<Find['model']>;
const iron = () => mat(null, { color: '#8f959a', rough: 0.35, metal: 0.85 }),
  brass = () => mat(null, { color: '#c89a48', rough: 0.3, metal: 0.9 }),
  plain = (c: string, rough = 0.7) => mat(null, { color: c, rough });
const SHAPES: [string, Make][] = [
  ['An enamel cup', (b) => (b.use(plain('#e6e2d4', 0.25)), b.lathe(0, 0, 0, [[0, 0], [0.036, 0], [0.04, 0.07], [0.043, 0.072]], 20), b.use(plain('#2f4f7a', 0.3)), b.tube([[0.04, 0.056, 0], [0.066, 0.05, 0], [0.064, 0.022, 0], [0.038, 0.016, 0]], 0.0045))], // prettier-ignore
  ['A door key', (b) => (b.use(brass()), b.tube([[0.012, 0, 0], [0.026, 0, 0.014], [0.012, 0, 0.028], [-0.004, 0, 0.014], [0.012, 0, 0]], 0.003, 6), b.bar(0.012, 0, 0.028, 0.012, 0, 0.086, 0.003), b.box(0.019, 0, 0.078, 0.012, 0.003, 0.005), b.box(0.018, 0, 0.068, 0.009, 0.003, 0.004))], // prettier-ignore
  ['A ball of red wool', (b) => (b.use(plain('#a8322a', 1)), b.sphere(0, 0.04, 0, 0.042), b.tube([[0.03, 0.02, 0.02], [0.08, 0.003, 0.04], [0.12, 0.003, 0], [0.14, 0.003, 0.05]], 0.002, 5))], // prettier-ignore
  ['A tobacco tin', (b) => (b.use(plain('#3f6e4a', 0.35)), b.box(0, 0.012, 0, 0.1, 0.024, 0.066), b.use(brass()), b.box(0, 0.026, 0, 0.102, 0.004, 0.068))], // prettier-ignore
  ['A whistle', (b) => (b.use(iron()), b.sphere(0, 0.014, 0, 0.014, 0.014, 0.012), b.box(0.024, 0.02, 0, 0.034, 0.012, 0.016), b.bar(-0.014, 0.024, 0, -0.022, 0.034, 0, 0.0025))], // prettier-ignore
  ['A walking stick', (b) => (b.use(mat('wood', { color: '#6a4426' })), b.bar(0, 0, 0, 0, 0.82, 0, 0.011), b.tube([[0, 0.82, 0], [0.01, 0.87, 0], [0.05, 0.89, 0], [0.09, 0.86, 0]], 0.012))], // prettier-ignore
  ['One rubber boot', (b) => (b.use(plain('#2b332e', 0.45)), b.lathe(0, 0.06, 0, [[0.05, 0], [0.052, 0.12], [0.06, 0.24], [0.062, 0.24]], 18), b.sphere(0, 0.035, 0.07, 0.048, 0.036, 0.1), b.use(plain('#c8b48a')), b.box(0, 0.006, 0.05, 0.1, 0.012, 0.25))], // prettier-ignore
  ['A pair of glasses', (b) => (b.use(plain('#2a1c14', 0.3)), [-1, 1].forEach((s) => (b.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [s * 0.032 + Math.sin((i / 8) * 6.283) * 0.024, 0.024 + Math.cos((i / 8) * 6.283) * 0.02, 0]), 0.0028), b.bar(s * 0.056, 0.03, 0, s * 0.06, 0.024, -0.12, 0.0025))), b.bar(-0.008, 0.028, 0, 0.008, 0.028, 0, 0.0026))], // prettier-ignore
  ['A small brass bell', (b) => (b.use(brass()), b.lathe(0, 0, 0, [[0.04, 0], [0.034, 0.012], [0.026, 0.034], [0.014, 0.05], [0, 0.053]], 22), b.use(mat('wood', { color: '#3a2418' })), b.lathe(0, 0.052, 0, [[0.006, 0], [0.01, 0.02], [0.007, 0.05], [0, 0.054]], 12))], // prettier-ignore
];
const NAMES = 'Aune Lehto,Oskar Bly,Ruth Pell,Harlan Voss,Mabel Finch,Tauno Kari,Iris Holm,Walter Dace,Edith Marsh'.split(',');
/** a card with a moth on it */
const card = (name: string, seed: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  const R = rng(seed);
  g.fillStyle = '#efe2c2';
  g.fillRect(0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, `hsl(${200 + R() * 150},38%,24%)`);
  s.addColorStop(1, `hsl(${10 + R() * 40},56%,46%)`);
  const m = w * 0.055;
  g.fillStyle = s;
  g.fillRect(m, m, w - m * 2, h - m * 2);
  g.save();
  g.translate(w * 0.5, h * 0.42);
  for (const k of [1, -1]) (g.save(), g.scale(k, 1), wing(g, w * 0.34, w * 0.44), g.restore());
  g.restore();
  g.fillStyle = '#2f6a68';
  g.fillRect(m, h * 0.8, w - m * 2, h * 0.115);
  g.fillStyle = '#efe2c2';
  g.fillRect(m, h * 0.812, w - m * 2, 2);
  g.textAlign = 'center';
  g.font = `${w * 0.092}px Caprasimo, serif`;
  g.fillText(name, w / 2, h * 0.878, w * 0.8);
};
function invent(kind: Kind, i: number): Find {
  const id = `try-${kind}${i}`,
    ep = 1 + (i % 8),
    songs = Object.keys(SONGS).filter((k) => SONGS[k].style !== 'cabinet'),
    who = Object.keys(TOWN);
  if (kind === 'loon')
    return { id, kind, ep, name: 'Duane, day ' + 'one,two,three,four,five,six,seven,eight'.split(',')[i % 8], text: 'He was not here yesterday. He looks like he was.', where: 'on the bait shop roof', model: (b) => loon(b, 0, 0, 0, 0, 1) }; // prettier-ignore
  if (kind === 'tape') {
    const s = songs[i % songs.length];
    return i % 9 === 4
      ? { id, kind, ep, name: 'For whoever finds this', text: 'Somebody talks on it. Then somebody puts it down.', where: 'behind the jukebox', hint: 'It hums behind something that hums.', rec: { len: 24, words: [{ t: 1, line: 'Is it on? The little light is on.' }, { t: 6, line: 'Well. We had soup. It was good soup.' }, { t: 12, line: 'If you find this, the back door sticks. Lift it a bit.' }, { t: 19, line: 'That is all. How do I...' }] } } // prettier-ignore
      : { id, kind, ep, name: SONGS[s].title, text: SONGS[s].note || 'Taped off the radio. The first word is missing.', song: s, where: 'under a pew', hint: 'Somebody left the radio on.' }; // prettier-ignore
  }
  if (kind === 'card') {
    const n = 'Porch Moth,Sock Moth,The Third Moth,Attic Moth,Moth on a Bus,Sunday Moth,Unwell Moth,Old Mister Moth,Night Shift Moth,Just a Leaf'.split(',')[i % 10]; // prettier-ignore
    return { id, kind, ep, name: n, text: 'Wingspan: enough. Favorite food: other people’s sweaters.', art: card(n, i + 3), where: 'in a bag of chips', hint: 'Somebody trades these at school.' }; // prettier-ignore
  }
  if (kind === 'note' || kind === 'lamp')
    return { id, kind, ep: kind === 'lamp' ? 1 + i : ep, name: kind === 'lamp' ? 'The lamp on Harbor Street' : 'A shopping list', text: kind === 'lamp' ? 'No moths. I waited for ten minutes. Toby counted.' : 'Milk, matches, fourteen lightbulbs, bread if there is any, more lightbulbs.', where: kind === 'lamp' ? 'by the phone booth' : 'in a coat' }; // prettier-ignore
  const [name, model] = SHAPES[i % SHAPES.length];
  return { id, kind, ep, name, model, text: 'It was put down for a minute. The minute is still going on.', who: NAMES[(i * 5) % 9], year: 1951 + i, age: 20 + ((i * 17) % 50), job: ['baker', 'ferryman', 'teacher', 'roofer'][i % 4], where: 'under the pier', hint: 'Somebody took it off to wash their hands.', ...(who.length && { tie: [who[i % who.length], 'They sang in the same choir. Badly.'] as [string, string] }) }; // prettier-ignore
}
/** how many of each kind for `n` things */
const SHARE: [Kind, number][] = [['keep', 36], ['card', 24], ['tape', 12], ['loon', 8], ['lamp', 8], ['note', 12]]; // prettier-ignore
async function fill(s: Dir, n: number, o: { pics?: number; who?: number; fresh?: boolean } = {}) {
  const want: string[] = [];
  /* the spoon of ?try=talk is nobody's */
  FINDS.delete('try-spoon');
  /* three of nothing yet: a tape, a card, a cup. From then on in the proportions of the whole game */
  const take: Kind[] =
    n <= 3 ? (['tape', 'keep', 'card'] as Kind[]).slice(0, n) : SHARE.flatMap(([k, m]) => Array(Math.min(m, Math.round((m * n) / 100))).fill(k));
  for (const k of new Set(take)) {
    const need = take.filter((x) => x === k).length,
      whole = SHARE.find((x) => x[0] === k)![1];
    for (let i = 0; ofKind(k).length < whole; i++) if (!FINDS.has(`try-${k}${i}`)) define(invent(k, i));
    const l = ofKind(k),
      gap = l.length / need;
    for (let i = 0; i < need; i++) want.push(l[Math.min(l.length - 1, Math.floor(i * gap))].id);
  }
  season.found = [...new Set(want)];
  season.fresh = (o.fresh ?? q.has('fresh')) ? [...season.found] : season.found.slice(-Math.min(3, n));
  const people = Math.min(Object.keys(TOWN).length, o.who ?? num('who', n < 4 ? 0 : n < 50 ? 4 : 99));
  season.met = Object.fromEntries(Object.keys(TOWN).slice(0, people).map((k) => [k, 1])); // prettier-ignore
  season.been = PLACES.slice(0, n < 1 ? 0 : n < 4 ? 2 : n < 50 ? 14 : 99).map((p) => p.id);
  progress.done = n >= 50;
  progress.seen = n < 4 ? [] : ['beat-the-lamps', 'three-plates', 'toast'];
  progress.ep = Math.max(1, Math.min(8, Math.round(n / 12)));
  const pics = o.pics ?? num('pics', n < 3 ? 0 : n < 50 ? 3 : 24);
  if (!pics) return playAlbum();
  const CAP = ['Harbor Street, Monday', 'The pier, Monday', 'Main Street, Wednesday night'],
    shots = (q.has('town') ? await snaps(s) : [0, 1, 2, 3, 4].map(evening)).map((c) => c.toDataURL('image/jpeg', 0.84));
  /* every third one is June's own, the others were taken in passing */
  playAlbum(
    Array.from({ length: pics }, (_, i) => {
      const ep = 1 + ((i / 3) | 0),
        mine = i < 3 || !(i % 3);
      return {
        id: mine ? `own.${i + 1}` : `${ep}.~try.${i}`,
        ep,
        n: ep * 1000 + i,
        cap: CAP[i] ?? (mine ? '' : `Number ${i + 1}`),
        src: shots[i % shots.length],
      };
    }),
  );
}
/** the town as it stands, from three places. It takes its time: the whole town is built for it */
async function snaps(s: Dir) {
  await s.level(() => LEVELS.town('dusk'));
  await s.wait(0.2);
  E.draw = true;
  const cam = E.cam.clone(),
    out: HTMLCanvasElement[] = [];
  cam.aspect = 4 / 3;
  for (const [p, l] of [
    [
      [-6, 1.7, -14],
      [14, 2.6, -9],
    ],
    [
      [0, 1.2, -4],
      [2, 2.2, 14],
    ],
    [
      [22, 3.4, -16],
      [-8, 2, -10],
    ],
  ]) {
    // prettier-ignore
    cam.position.set(p[0], p[1], p[2]);
    cam.lookAt(l[0], l[1], l[2]);
    cam.updateProjectionMatrix();
    const c = await expose(640, 480, { cam, keep: true });
    if (c) out.push(c);
  }
  return out.length ? out : [evening(0)];
}
/** an evening by the lake, painted: a picture that is there at once */
function evening(i: number) {
  const [c, g] = canvas(640, 480),
    R = rng(i + 5),
    sky = g.createLinearGradient(0, 0, 0, 300),
    H = [262, 236, 290, 220, 250][i % 5];
  sky.addColorStop(0, `hsl(${H},45%,16%)`);
  sky.addColorStop(0.65, `hsl(${H + 60},48%,42%)`);
  sky.addColorStop(1, 'hsl(26,82%,62%)');
  g.fillStyle = sky;
  g.fillRect(0, 0, 640, 300);
  const sea = g.createLinearGradient(0, 300, 0, 480);
  sea.addColorStop(0, 'hsl(22,60%,46%)');
  sea.addColorStop(0.3, `hsl(${H + 40},36%,26%)`);
  sea.addColorStop(1, `hsl(${H},40%,10%)`);
  g.fillStyle = sea;
  g.fillRect(0, 300, 640, 180);
  g.fillStyle = `hsl(${H},34%,12%)`;
  g.beginPath();
  g.moveTo(0, 302);
  for (let x = 0; x <= 640; x += 8) g.lineTo(x, 296 - R() * 10 - 26 * Math.max(0, Math.sin(x * 0.006 + i * 1.7)));
  g.lineTo(640, 302);
  g.fill();
  for (let k = 0; k < 70; k++) {
    g.fillStyle = `hsla(30,90%,70%,${0.04 + R() * 0.2})`;
    g.fillRect(R() * 640, 304 + R() * R() * 170, 8 + R() * 60, 1.5);
  }
  /* a lamp, and somebody small under it */
  const x = 130 + ((i * 173) % 390),
    shine = g.createRadialGradient(x, 150, 4, x, 150, 210);
  shine.addColorStop(0, 'rgba(255,214,140,.95)');
  shine.addColorStop(0.08, 'rgba(255,190,110,.5)');
  shine.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = 'hsl(250,30%,8%)';
  g.fillRect(0, 420, 640, 60);
  g.fillRect(x - 3, 150, 6, 280);
  g.fillRect(x - 16, 140, 32, 7);
  const who = (px: number, h: number, coat: string) => {
    g.fillStyle = coat;
    g.beginPath();
    g.ellipse(px, 424 - h * 0.42, h * 0.17, h * 0.3, 0, 0, 7);
    g.fill();
    g.fillRect(px - h * 0.11, 424 - h * 0.25, h * 0.09, h * 0.25);
    g.fillRect(px + h * 0.02, 424 - h * 0.25, h * 0.09, h * 0.25);
    g.fillStyle = '#2a1c1c';
    g.beginPath();
    g.arc(px, 424 - h * 0.86, h * 0.13, 0, 7);
    g.fill();
  };
  who(x + 46, 128, '#7a2f2a');
  if (i % 2 === 0) who(x + 96, 100, '#2f4a6a');
  g.fillStyle = shine;
  g.fillRect(0, 0, 640, 480);
  return c;
}
/** what a hand on the keys would do, for the test player: every corner, every button, and out again */
const press = (code: string) =>
  new Promise<void>((r) => {
    dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
    setTimeout(() => {
      dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true }));
      setTimeout(r, 40);
    }, 60);
  });
async function run(codes: string) {
  for (const c of codes.split(' ')) await press(c);
}
async function shoebox(s: Dir) {
  dry();
  await s.level(() => emptyRoom('shoebox', ''));
  s.play(s.actor('june', [0, 0, 0], 0));
  await fill(s, num('n', 12));
  await s.fadeIn(0.05);
  const shut = openShoebox({ at: q.get('at') || undefined });
  /* for a test page, and for whoever opens the console: another number of things, in the same room */
  (window as any).__box = async (n: number, o: { at?: string; pics?: number; who?: number; fresh?: boolean } = {}) => {
    await fill(s, n, o);
    void openShoebox({ at: o.at });
  };
  if (s.fast) {
    await new Promise((r) => setTimeout(r, 1500));
    await run(
      'KeyT KeyE ArrowRight KeyE KeyT ArrowDown KeyT KeyE KeyT KeyT KeyR KeyR KeyT KeyT KeyE ArrowLeft Escape KeyQ Escape Escape Escape Escape',
    );
    return shut;
  }
  await shut;
  await s.until(() => false);
}
async function camera(s: Dir) {
  dry();
  const [l, v] = (q.get('level') || 'house:evening').split(':'),
    home = l === 'house';
  await s.level(() => LEVELS[l](v));
  s.id = home ? 'three-plates' : 'beat-the-lamps';
  /* in the house, everybody stands downstairs, by the table with three plates on it */
  const [x, z, yaw] = (q.get('at') || (home ? '-1.15,-1.2,-1.92' : '-8,-12,1.6')).split(',').map(Number),
    at = (x: number, z: number) => (home ? [x, 0, z] : [x, z]);
  (q.get('who') || (home ? 'june,ray' : 'june,toby')).split(',').forEach((id, i) => {
    const a = s.actor(id, i ? at(x + (home ? -1.1 : 1.5) * i, z + 0.5 * i) : at(x, z), i ? yaw + (home ? 2.4 : 2.7) : yaw);
    if (!i) s.play(a);
  });
  E.player.cy = num('cy', yaw + 0.7);
  await s.fadeIn(0.05);
  await s.wait(0.5);
  const shut = openCamera();
  if (s.fast) {
    await run('KeyW KeyD KeyR KeyF KeyT KeyR KeyT KeyR KeyT KeyR KeyT KeyR KeyR KeyE');
    /* the print has come out; keep it, and put the camera away */
    for (let i = 0; i < 300 && !document.querySelector('.out .print .real'); i++) await new Promise((r) => setTimeout(r, 200));
    if (!document.querySelector('.out .print .real')) throw new Error('no print came out');
    const n = album.length;
    await run('KeyE');
    for (let i = 0; i < 50 && album.length === n; i++) await new Promise((r) => setTimeout(r, 100));
    if (album.length !== n + 1) throw new Error('the print is not in the album');
    await run('Escape');
  }
  await shut;
}
async function print(s: Dir) {
  dry();
  await s.level(() => LEVELS.house('evening'));
  s.play(s.actor('june', [-1.15, 0, -1.2], -1.9));
  s.actor('ray', [-2.2, 0, -0.7], 0.5);
  await s.fadeIn(0.05);
  await s.wait(0.3);
  const { Print } = await import('../ui/print');
  E.draw = true;
  const c = await expose(1152, 864, { fine: true });
  if (!c) throw new Error('nothing to print');
  const p = new Print(c, {
    w: Math.min(innerWidth - 40, 780, (innerHeight - 40) * 1.3),
    cap: 'Three plates, Monday',
    date: 'OCT 86',
    seed: 12,
    edit: () => {},
    develop: true,
  });
  Object.assign(p.el.style, { position: 'fixed', zIndex: '70', left: '20px', top: '20px' });
  document.body.append(p.el);
  await p.develop(2.5);
  if (!s.fast) await s.until(() => false);
  p.el.remove();
}
export const tries = { shoebox, camera, print };

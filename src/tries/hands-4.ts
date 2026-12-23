// Things to do with the hands, numbers 8 to 13: ?try=stoveclock, knot, tug, longwinch, telephone, nametag, scales.
// &pace=1 lets the test player play at a person's speed (for pictures). longwinch: &quiet=1 leaves out what people say, &secs=60 makes it short.
// tug: &place=below. telephone: &kind=booth|desk|wall &n=0136 (what the test player dials) &day=sat &who=toby &ring=1 &dimes=3 &flap=1 &note=1;
// &kind=booth is the box on the promenade, with &place=main the one on Main Street;
// &shop=heron: whatever hangs in that shop on Main Street, if you can go in.
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { ui } from '../ui/ui';
import { V } from '../core/util';
import { Truck } from '../actors/truck';
import { Knot } from '../play/mini/knot';
import { LongWinch, longWinch } from '../play/mini/longwinch';
import { NameTag } from '../play/mini/nametag';
import { Scales } from '../play/mini/scales';
import { StoveClock } from '../play/mini/stoveclock';
import { Tug } from '../play/mini/tug';
import { NOTEBOOK, phone, type PhoneKind, type When } from '../play/phone';
type P3 = Parameters<Dir['actor']>[1];
type Pos = ReturnType<typeof V>;
const q = new URLSearchParams(location.search),
  pace = <T extends { warp: number }>(m: T): T => ((m.warp = +(q.get('pace') || m.warp)), m);
/** what came back, on the screen for a moment and in the log */
async function told(s: Dir, r: unknown) {
  const t = JSON.stringify(r);
  console.log('LAB result ' + t);
  ui.note('Gives back', t);
  await s.wait(1.6);
  ui.noteOff();
}
/** somebody in a place, seen from over there */
async function stand(s: Dir, level: () => any, who: string, at: P3, yaw: number | undefined, from: Pos, look: Pos) {
  await s.level(level);
  const a = s.actor(who, at, yaw);
  s.play(a);
  s.shot({ from, look, fov: 46, dur: 400, dof: 0 });
  E.cine = true;
  await s.fadeIn(0.4);
  return a;
}
/** the shore at night with the truck backed up to the water, looking over the winch at the lake */
async function shore(s: Dir, who = 'ray') {
  const w = await s.level(() => LEVELS.shore('night')),
    g = (x: number, z: number) => w.phys.ground(x, z, 9),
    tr = new Truck().add(w);
  tr.put(-1.2, g(-1.2, -15.4), -15.4, Math.PI);
  tr.lights(true);
  tr.beaconOn = true;
  s.play(s.actor(who, [-1.2, -11.4], 0));
  s.shot({ from: V(-0.2, g(0, -14) + 2.3, -14.2), to: V(0.1, g(0, -14) + 2.3, -13.8), look: V(0, 0.2, 14), fov: 52, dur: 400, dof: 0 });
  E.cine = true;
  await s.fadeIn(0.4);
}
async function longwinch(s: Dir) {
  await shore(s);
  const secs = +(q.get('secs') || 175);
  if (q.has('quiet')) return told(s, await s.mini(pace(new LongWinch({ secs }))));
  await told(s, await longWinch(s, { secs }));
}
async function stoveclock(s: Dir) {
  await stand(s, () => LEVELS.house('night'), 'june', 'stove', undefined, V(-2.6, 1.75, -1.7), V(-4.6, 1.3, -2.9));
  await told(s, await s.mini(pace(new StoveClock({ who: 'june' }))));
}
async function knot(s: Dir) {
  await shore(s, 'ada');
  await told(s, await s.mini(pace(new Knot())));
}
async function tug(s: Dir) {
  if (q.get('place') === 'below') {
    await stand(s, () => LEVELS.oldtown('deep'), 'ada', [0, 8], 0, V(-2, 2.2, 4), V(1, 1.4, 14));
    return told(s, await s.mini(pace(new Tug({ place: 'below' }))));
  }
  await shore(s, 'ada');
  await told(s, await s.mini(pace(new Tug())));
}
async function telephone(s: Dir) {
  const kind = (q.get('kind') || undefined) as PhoneKind | undefined,
    shop = q.get('shop'),
    who = q.get('who') || 'june',
    day = (q.get('day') || 'mon') as When;
  if (shop) {
    const w = await s.level(() => LEVELS.town('day')),
      at = ['.a', '.till', '.in'].map((q) => shop + q).find((q) => w.marks[q]);
    if (!at) throw new Error(`nobody can go into "${shop}"`);
    const a = s.actor(who, at),
      p = a.pos;
    s.play(a);
    s.shot({ from: p.clone().add(V(-1.6, 1.7, 2.2)), look: p.clone().add(V(0, 1.2, 0)), fov: 46, dur: 400, dof: 0 });
    E.cine = true;
    await s.fadeIn(0.4);
    await s.wait(0.3);
  } else if (kind === 'booth' && q.get('place') === 'main')
    await stand(s, () => LEVELS.town('night'), who, 'phone', undefined, V(-21.9, 1.9, -16.6), V(-19.1, 1.5, -20));
  else if (kind === 'booth') await stand(s, () => LEVELS.town('night'), who, [60, 44.1], 0, V(57.4, 2, 41.4), V(60.2, 1.4, 45));
  else if (kind === 'desk') await stand(s, () => LEVELS.dam('inside'), who, [6.2, -4.3], 2.2, V(4.2, 1.9, -2.6), V(6.9, 1, -5));
  else await stand(s, () => LEVELS.house('evening'), who, 'phone', undefined, V(1.4, 1.8, 0.6), V(-0.8, 1.3, -1.1));
  E.cine = false;
  E.shot = null;
  const n = await phone(s, {
    kind,
    day,
    bot: q.get('n') || '0152',
    dimes: q.has('dimes') ? +q.get('dimes')! : undefined,
    flap: q.has('flap'),
    note: q.has('note') ? { text: 'no name', number: NOTEBOOK } : null,
    ring: q.has('ring')
      ? (_s, c) =>
          c.say(['lorraine', "It's Lorraine, next door. Is that smoke yours?"], ['me', "It's a pasty."], ['lorraine', 'It *was* a pasty, honey.'])
      : undefined,
  });
  await told(s, n);
}
async function nametag(s: Dir) {
  await stand(s, () => LEVELS.dam('inside'), 'dez', 'locker', undefined, V(-12, 1.8, -1.2), V(-13.4, 1.2, -4));
  await told(s, await s.mini(pace(new NameTag())));
}
async function scales(s: Dir) {
  await stand(s, () => LEVELS.house('day'), 'toby', 'dining', undefined, V(-1.2, 1.9, -0.2), V(-3.4, 0.8, -2));
  s.actor('ada', [-3.9, -2.9], 0);
  await told(s, await s.mini(pace(new Scales())));
}
export const tries = { stoveclock, knot, tug, longwinch, telephone, nametag, scales };

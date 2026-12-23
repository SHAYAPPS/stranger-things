// ARVO KIVELA, 52, the hardware store. He ordered forty pumpkins and got four hundred, and every day there is one more on somebody's doorstep. What he
// will not say: that he puts them there himself, and at whose house he begins.
//
// koski.part        he has given Dez the burner for Mr. Koski's lamp (koski.ts). Only offered once somebody has looked into the box (`koski.asked`)
// poster.hardware   he has said where Toby goes, and June has a roll of wire
// `BULB` is the errand on Monday (`three-dollars`): one bulb for the porch, sixty watts, clear.
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { plaid } from '../../actors/cast';
import { A } from '../../core/audio';
import { flag, met, setFlag } from '../state';
import type { Line, Talk } from '../talk';
import { thing } from '../../story/kit';
import { LIGHTS, neighbours, type Ctx } from './who';
import { carry, headOf, hold, offer, poster, remembers, says, scene, walkingOff, wear, type Lines } from './kit-a';
import { apron } from './cloth-a';
import * as T from './things-a';
/** June and Toby at his counter on Monday. The scene puts the bulb on the counter itself */
export const BULB: Line[] = [
  ['arvo', 'Clear. Nobody else asks for clear. I keep them under here for him.', { g: 'low' }],
  ['toby', 'Why does he get one every month?'],
  ['arvo', "They'd last two. He doesn't wait to find out.", { after: 0.6 }],
  ['june', 'He just likes it clear.'],
];
export const ARVO: Lines = {
  mon: ["Forty watts, sixty watts, a hundred. Everybody's got a favorite. It's always sixty.", '~Sixty.'],
  wed: ['I wrote forty. They sent four hundred. Take one. Take a few.', '~Take a few.'],
  fri: {
    wren: ['Would you like a pumpkin? Please.', '~Two? Would you like two?'],
    vic: ["It's about three hundred and sixty too many. Do you want one?", '~Do you want one?'],
    any: ['She weighs it, I lift it. Forty years. Take a pumpkin.', '~Take a pumpkin.'],
  },
  sat: ['Your dad was in. He bought two bulbs. He never buys two.', '~Two.'],
  satdusk: ["I brought one for lane five. Dot says it isn't regulation.", "~It's rounder than most of them."],
  week: ["Three left. I've started to like them.", '~Not those three.'],
};
const wick = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c,
        dez = t.or('dez');
      await t.say(
        [dez, 'Have you got a burner for an oil lamp? Brass. Number two.'],
        ['arvo', "I've had one since we opened. Nobody ever asked.", { to: dez }],
      );
      const H = s.w.obj.hardware?.obj,
        i = H?.burner ? (H.drawers.at as { distanceTo(p: unknown): number }[]).findIndex((p) => p.distanceTo(H.burner.p) < 0.02) : -1;
      if (i >= 0) {
        /* number so-and-so of three hundred and twenty-four. He does not have to look for it */
        const p = H.drawers.at[i].clone().setY(H.drawers.at[i].y + 0.02);
        H.drawers.open(i);
        t.see(p, Math.atan2(a.pos.x - p.x, a.pos.z - p.z), { d: 0.75, h: 0.42, fov: 32, push: 0.12 });
        await s.wait(1.6);
        H.burner.take();
        H.drawers.shut();
        await s.wait(0.5);
      } else {
        a.do('low');
        A.sfx('creak', { v: 0.25 });
        await s.wait(0.9);
      }
      hold(a, 'R', T.burner, { rx: 0.35, y: -0.02 });
      await t.say([dez, 'How much is it?'], ['arvo', 'It says ninety cents.', { to: dez }], [dez, "It's been here since 1952."]);
      await t.say(['arvo', "Then it's ninety cents. Who's it for?", { after: 0.3 }], ['me', 'Mr. Koski.']);
      await t.hold('arvo', 1.5, { d: 1 });
      a.drop('R');
      const D = t.here(dez);
      if (D) hold(D, 'R', T.burner, { rx: 0.4 });
      await t.say(['arvo', 'Put your money away. Tell him his order came in.', { g: 'offer', after: 0.6 }]);
      D?.drop('R');
      setFlag('koski.part');
      walkingOff(s, a, 4.4, ['dez', "He didn't order it."], ['me', 'I know.'], ['dez', 'Thirty-three years. I think that *is* the order.']);
    },
    ['dez'],
  );
/** three of the four hundred, wherever he is */
const few = (s: Dir, a: Actor, n = 3) => {
  const g = a.yaw + Math.PI / 2;
  s.w.obj.arvos ??= thing(s.w, [a.pos.x + Math.sin(g) * 0.85, a.pos.y, a.pos.z + Math.cos(g) * 0.85], (b) => T.pumpkins(b, n), a.yaw);
};
neighbours({
  id: 'arvo',
  name: 'Arvo Kivela',
  who: 'hardware and pumpkins',
  job: "Kivela's Hardware. Has one of everything, and four hundred of one thing.",
  look: {
    name: 'Arvo Kivela',
    age: 52,
    h: 1.86,
    lod: 0.7,
    skin: '#dca98a',
    blush: '#c4745c',
    eye: '#5f7a84',
    brow: '#7a6a50',
    browT: 1.2,
    build: 1.05,
    belly: 0.012,
    sh: 0.94,
    nose: 1.2,
    jaw: 1.06,
    seed: 5231,
    hair: { s: 'bald', c: '#8a7a5c' },
    top: {
      p: apron(plaid('#5f7f8a', '#38505a', '#c8d0c4', 9, 7), '#7a5634', '#4a4438'),
      sp: plaid('#5f7f8a', '#38505a', '#c8d0c4', 5, 7),
      fit: 0.45,
      sleeve: 0.74,
      collar: 'shirt',
      collarC: '#5f7f8a',
      hem: -0.24,
    },
    pants: { p: plaid('#4a4438', '#453f34', '#4e483c', 6, 6), fit: 0.5 },
    shoes: { c: '#5a3a22', sole: '#1c1814', t: 'boot' },
  },
  c: '#c0b090',
  p: 0.75,
  light: 'hardware',
  days: {
    mon: { at: 'hardware.counter', or: [-43.4, -18.7], yaw: 0, do: 'write' },
    wed: { at: 'hardware.counter', or: [-43.4, -18.7], yaw: 0, do: 'write' },
    fri: { at: 'scales', or: [64.8, -16.6], yaw: 0.2 },
    sat: { at: [-40.0, -17.7], yaw: 0 },
    satdusk: { at: 'lanes.seat15', do: 'sit' },
    week: { at: 'scales', or: [64.8, -16.6], yaw: 0.2, do: 'stand' },
  },
  /* a carpenter's pencil behind the ear. There is another one behind the other ear. He has not noticed yet */
  dress({ s, a }) {
    const H = headOf(a);
    wear(s, a, 'head', 'pencil', (b) => {
      for (const k of [1, -1]) {
        b.push()
          .t(k * (H.ear.x + 0.005), H.ear.y + 0.024, H.ear.z + 0.022)
          .rx(1.32)
          .rz(-k * 0.08);
        b.use(T.M.paint(), k > 0 ? '#c23a2a' : '#d8a832').box(0, -0.075, 0, 0.0062, 0.135, 0.0095, { r: 0.0015 });
        b.col('#e4c896').box(0, 0.06, 0, 0.0052, 0.013, 0.008);
        b.col('#2a2622').box(0, 0.073, 0, 0.0025, 0.006, 0.005);
        b.pop();
      }
    });
  },
  here(c) {
    const { s, day, a } = c;
    if (day === 'sat' || day === 'week') few(s, a, 3);
    /* he has one with him for whoever stands still */
    if (day === 'fri' || day === 'sat') carry(s, a, 'arvo', (b) => T.pumpkin(b, 0.145, 4), { y: 0.02, z: 0.1 });
    if (day === 'wed')
      offer(s, a, 'Ask about the burner', wick(c), { r: 2.6, on: () => flag('koski.asked') && !flag('koski.part') && !flag('koski.burner') });
  },
  talk: (c: Ctx) => {
    const l = says(ARVO)(c);
    if (c.day !== 'wed') return l;
    return {
      ...l,
      talks: poster(
        c,
        'hardware',
        ['arvo', "On the door. It sticks. They'll have time to look at him."],
        ['me', 'Thank you. How much is wire?'],
        ['arvo', "I'm not measuring today. Take the roll.", { g: 'offer', after: 0.4 }],
      ),
    };
  },
});
remembers('arvo', 1961, ['arvo', "I'm named after him. He made my crib."], ['arvo', 'It floats. We checked.', { after: 0.6 }]);
LIGHTS.arvo = {
  order: 67,
  light: 'hardware',
  line: (n = met('arvo')) => (n ? 'Kivela Hardware. Look at the doorsteps. I gave out candles, too.' : 'Kivela Hardware. Every socket in the store.'),
};

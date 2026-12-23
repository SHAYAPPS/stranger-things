// KYLE, 17, sets the pins at the Lanes, and CONNIE LUND, 16, is the druggist's girl. They are not talking. Everybody hears about it, one half at a time.
// What neither of them will say: that they have not been talking since the evening he told her she was the best thing about the whole town.
import { met } from '../state';
import { denim, plain, stripes } from '../../actors/cast';
import type { Actor } from '../../actors/actor';
import { WORK } from '../../actors/work';
import { LIGHTS, neighbours } from './who';
import { hold, says, wear, type Lines } from './kit-a';
import * as T from './things-a';
export const KYLE: Lines = {
  wed: ["I'm only here because I can reach.", '~I can reach.'],
  fri: {
    vic: [[['kyle', "It's about... Is she listening to this?"], ['me', 'Who?'], ['kyle', '...Nobody. Lights.']], '~Is she?'], // prettier-ignore
    any: ["Is she looking? Don't look. Is she?", "~Don't look."],
  },
  sat: ["You're shorter than your poster. I put it up pretty high.", '~Way shorter.'],
  satdusk: ["Throw it easy. I'm back here somewhere.", '~Easy!'],
  week: ["Can't talk. We're talking.", '~Shh.'],
};
export const CONNIE: Lines = {
  wed: ["He holds, I tape. It's not a conversation.", '~I tape.'],
  fri: {
    vic: ["It's about how far away he's standing. I've got it at thirty feet.", '~Twenty-eight.'],
    any: ["Tell him I'm not talking to him. Tell him slowly.", '~Slowly.'],
  },
  sat: ["There's tape in my hair because of you. ...Hi.", '~Hi.'],
  satdusk: ["I'm not looking at anything. Lane four. Nothing.", '~Nothing.'],
  week: ["He asked me what my favorite kind of tape is. Nobody's ever asked me that.", '~The wide kind.'],
};
/**
 * Where they are on the day they spend taping his face to things: at the pole in the middle of the street, she in front of it with the tape, he next to her
 * with the rest, because he can reach. Hers is not up yet: she is just doing it
 */
function taping(a: Actor, side: number, back: number) {
  const q = a.w.obj.posters?.at?.('pole2') as { p: { x: number; z: number }; yaw: number; take(): void } | undefined;
  if (!q) return false;
  const n = [Math.sin(q.yaw), Math.cos(q.yaw)],
    x = q.p.x + n[0] * back - n[1] * side,
    z = q.p.z + n[1] * back + n[0] * side;
  a.put(x, a.w.phys.ground(x, z, 0.4), z, q.yaw + Math.PI);
  if (!side && WORK.poster) {
    q.take();
    a.busy('poster');
  }
  return true;
}
neighbours(
  {
    id: 'kyle',
    name: 'Kyle',
    who: 'behind the pins',
    job: 'Sets the pins. From the knees down, everybody knows him.',
    look: {
      name: 'Kyle',
      age: 17,
      h: 1.88,
      lod: 0.65,
      skin: '#ecc2a2',
      blush: '#e08a74',
      eye: '#6a8aa8',
      brow: '#a88448',
      build: 0.9,
      sh: 0.96,
      nose: 1.1,
      freckles: true,
      seed: 1731,
      hair: { s: 'mop', c: '#d8b468', c2: '#b8904a' },
      top: { p: stripes('#e8e0cc', '#3f6a8a', 8, 0.4), fit: 0.4, collar: 'crew', collarC: '#3f6a8a', hem: -0.02 },
      jacket: {
        p: plain('#5a6a3c'),
        sp: plain('#5a6a3c'),
        fit: 0.8,
        open: 0.56,
        collar: 'hood',
        collarC: '#5a6a3c',
        hem: -0.03,
        edge: '#e8e0cc',
        sleeve: 0.86,
      },
      pants: { p: denim('#6a83a8'), fit: 0.4, len: 0.93 },
      shoes: { c: '#8a2f3a', sole: '#e0a83a', t: 'shoe' },
    },
    c: '#c8d8a8',
    p: 0.79,
    pace: 0.9,
    light: 'lanes',
    days: {
      wed: { at: [6.4, -16.9], yaw: 0.2, do: 'stand' },
      fri: { at: [-15.2, -16.6], yaw: 1.0, do: 'stand' },
      sat: { at: [-12.4, -5.6], yaw: Math.PI + 0.2, do: 'lean' },
      satdusk: { at: 'lanes.kyle', do: 'stand' },
      week: { at: [-12.0, -13.9], yaw: 0.9, do: 'talk' },
    },
    dress({ a, day }) {
      if (day !== 'wed') return;
      taping(a, 0.62, 0.74);
      hold(a, 'R', T.poster, { rx: 0.1, y: -0.1 });
    },
    talk: says(KYLE),
  },
  {
    id: 'connie',
    name: 'Connie Lund',
    who: 'from the drugstore',
    job: "Lund's Drugs, after school. Has tape on her wrist and somebody on her mind.",
    look: {
      name: 'Connie Lund',
      age: 16,
      h: 1.61,
      lod: 0.65,
      skin: '#efc6a6',
      blush: '#e2867a',
      eye: '#4f7a5a',
      brow: '#8a5a34',
      lips: '#d0605a',
      build: 0.94,
      fem: 0.75,
      seed: 1617,
      hair: { s: 'pony', c: '#a86a38', c2: '#c88a4c' },
      ribbon: '#e8485a',
      top: { p: stripes('#f0b43a', '#e8485a', 7, 0.42), fit: 1.15, collar: 'crew', collarC: '#e8485a', hem: -0.05, sleeve: 0.84 },
      skirt: { p: denim('#5a7394'), len: 0.17, flare: 0.04 },
      pants: { p: plain('#2f3a56'), fit: 0.05 },
      shoes: { c: '#f0ece0', sole: '#d0ccc0', t: 'sneaker' },
    },
    c: '#f0b8b0',
    p: 1.2,
    pace: 1.15,
    light: 'drugs',
    days: {
      wed: { at: [5.7, -16.4], yaw: 0.6, do: 'stand' },
      fri: { at: [-9.0, -12.4], yaw: -1.3, do: 'watch' },
      sat: { at: [-13.6, -6.2], yaw: Math.PI - 0.25, do: 'stand' },
      satdusk: { at: 'lanes.railR', do: 'watch' },
      week: { at: [-11.2, -13.2], yaw: -2.2, do: 'talk' },
    },
    here: ({ a, day }) => void (day === 'wed' && taping(a, 0, 0.6)),
    /* a roll of tape on her wrist, as if it were a bracelet */
    dress({ s, a }) {
      const J = a.B.J;
      wear(s, a, 'loR', 'tape', (b) => {
        const x = J.haR.x,
          y = J.haR.y + 0.035;
        b.push().t(x, y, 0.004).rz(0.1);
        b.use(T.M.paint(), '#c8a878');
        b.lathe(0, 0, 0, [[0.031, 0], [0.043, 0], [0.0432, 0.02], [0.031, 0.02], [0.031, 0]], 24); // prettier-ignore
        b.pop();
      });
    },
    talk: says(CONNIE),
  },
);
LIGHTS.kyle = {
  order: 86,
  light: 'lanes',
  line: (n = met('kyle')) =>
    n ? "It's the pin light. Back of lane four. I'm back here somewhere." : "It's the sign on the Lanes. I'm just holding the switch.",
};
LIGHTS.connie = {
  order: 87,
  light: 'drugs',
  line: (n = met('connie')) =>
    n ? "Lund's Drugs. Is Kyle's on? Don't say I asked." : "Lund's Drugs. My uncle says it's on the house. The light, I mean.",
};

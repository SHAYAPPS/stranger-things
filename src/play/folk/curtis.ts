// CURTIS BEAUDRY, 20, the change booth of the Quarter Moon. Dot's grandson (dot.ts). He has watched everybody in town lose, and has never put a quarter
// of his own into anything. What he will not say: that he unplugs the losing sound after midnight and plays every one of them for nothing.
//
// poster.arcade   he has said where Toby goes
import { denim } from '../../actors/cast';
import { met } from '../state';
import { LIGHTS, neighbours, type Ctx } from './who';
import { cloth, poster, says, wear, type Lines } from './kit-a';
import { tee } from './cloth-a';
import * as T from './things-a';
export const CURTIS: Lines = {
  mon: ["Four to the dollar. Don't ask me about Star Pike.", '~I said don\'t ask.'], // prettier-ignore
  wed: ["Nobody's playing. They come in and they stand there. I left them all on.", '~I left them on.'],
  fri: {
    wren: [
      [
        ['curtis', "I've watched everybody in this town lose. I don't know you."],
        ['me', "I've not had a turn yet."],
        ['curtis', 'Four to the dollar.'],
      ],
      '~Go on. Lose something.',
    ],
    vic: ["About nine o'clock. ...Oh. What's it *about*.", '~I said nine.'],
    any: ['Free play till ten. I put a sign up. Nobody believes the sign.', '~Read the sign.'],
  },
  sat: ['You owe Statistics a quarter. He told me twice.', '~Twice.'],
  week: ['He paid it. In pennies. We all stood up.', '~Twenty-five of them.'],
};
neighbours({
  id: 'curtis',
  name: 'Curtis Beaudry',
  who: 'from the arcade',
  job: 'The change booth of the Quarter Moon.',
  look: {
    name: 'Curtis Beaudry',
    age: 20,
    h: 1.9,
    lod: 0.7,
    skin: '#b98562',
    blush: '#a86a4c',
    eye: '#3a2a1e',
    brow: '#1f1814',
    browT: 1.15,
    build: 0.9,
    sh: 0.98,
    nose: 1.12,
    jaw: 1.04,
    seed: 2041,
    hair: { s: 'mop', c: '#1c1613' },
    top: {
      p: tee('#22305a', (g, w, h) => {
        /* a quarter moon, asleep */
        g.fillStyle = '#f0c84a';
        g.beginPath();
        g.arc(0, 0, h * 0.62, 0, 7);
        g.fill();
        g.fillStyle = '#22305a';
        g.beginPath();
        g.arc(h * 0.3, -h * 0.1, h * 0.56, 0, 7);
        g.fill();
        g.strokeStyle = '#22305a';
        g.lineWidth = h * 0.05;
        g.beginPath();
        g.arc(-h * 0.36, -h * 0.02, h * 0.09, 0.3, 2.8);
        g.stroke();
      }),
      sp: tee('#f0c84a', () => {}),
      fit: 0.75,
      sleeve: 0.36,
      collar: 'crew',
      collarC: '#f0c84a',
      hem: -0.03,
    },
    pants: { p: denim('#52688a'), fit: 0.35 },
    shoes: { c: '#e8e4da', sole: '#c8c4ba', t: 'sneaker' },
  },
  c: '#a8b0e0',
  p: 0.8,
  light: 'arcade',
  days: {
    mon: { at: 'arcade.counter', or: [33.4, -18.6], yaw: 0, do: 'lean' },
    wed: { at: 'arcade.counter', or: [33.4, -18.6], yaw: 0, do: 'watch' },
    fri: { at: 'doorway4', or: [34, -19.2], yaw: 0, do: 'lean' },
    sat: { at: 'arcade.door', or: [33.0, -18.2], yaw: 0, do: 'lean' },
    week: { at: 'doorway4', or: [34, -19.2], yaw: 0, do: 'lean' },
  },
  /* a coin changer on his belt: four barrels, and it only ever gives quarters */
  dress({ s, a }) {
    const at = cloth(a),
      y = at.belt + 0.012;
    wear(s, a, 'hips', 'coins', (b) => {
      b.use(T.M.paint(), '#1c1816');
      b.tube(
        Array.from({ length: 33 }, (_, i) => at(y, (i / 32) * Math.PI * 2, 0.004)),
        0.0105,
        5,
      );
      const q = at(y, -0.5, 0.02);
      b.push()
        .t(q[0], y - 0.05, q[2])
        .ry(-0.5);
      for (let i = 0; i < 4; i++) {
        const x = -0.039 + i * 0.026;
        b.use(T.M.tin(), '#d0d0c8').cyl(x, -0.012, 0.004, 0.0122, 0.0122, 0.094, 14);
        b.col('#a8a8a0').cyl(x, 0.082, 0.004, 0.0128, 0.0128, 0.005, 14);
        b.use(T.M.paint(), '#1c1816').box(x, -0.026, 0.012, 0.012, 0.012, 0.016, { r: 0.002 });
      }
      b.use(T.M.tin(), '#8a8a84').box(0, 0.026, -0.006, 0.112, 0.014, 0.012, { r: 0.002 });
      b.pop();
    });
  },
  talk: (c: Ctx) => {
    const l = says(CURTIS)(c);
    if (c.day !== 'wed') return l;
    return { ...l, talks: poster(c, 'arcade', ['curtis', "By the scores. That's the only wall anybody reads."], ['me', "He isn't on it."], ['curtis', 'He is now.', { after: 0.6 }]) }; // prettier-ignore
  },
});
LIGHTS.curtis = {
  order: 78,
  line: (n = met('curtis')) =>
    n
      ? "Quarter Moon. They're all on free play. I'll hear about it Monday."
      : "Quarter Moon. The sign, and all the machines. Somebody's got to pay for that.",
};

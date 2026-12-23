// The chains: secrets that lead to one another over several episodes. Every link is worth finding by itself, nothing ever says that there is a next one,
// and nobody who misses a link has missed any of the story. All of them, step by step: docs/handbook/secrets.md. The ends of most of them can be
// seen on the Friday after (friday.ts); "dial the year" is years.ts, the last reel is reel.ts, the hour that happens twice is hour.ts.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { PI, rng, V } from '../../core/util';
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import { TOWN, type Ctx } from '../folk/who';
import type { Line } from '../talk';
import { flag, has, setFlag } from '../state';
import { define, gain } from './finds';
import { everywhere, hidden } from './hide';
import { label, on, type G } from './make';
import { surely } from './remember';
import { downTheLine, ringing } from './sounds';

// ---------------------------------------------------------------- one more thing to say
interface Extra {
  id: string;
  key: string;
  when: (c: Ctx) => boolean;
  lines: Line[];
}
const EXTRA: Extra[] = [];
/** somebody in town has one more thing to say, once, as soon as `when` is true. Everything else they say stays as it is. `key` is the flag for it */
export const alsoSays = (id: string, key: string, when: (c: Ctx) => boolean, ...lines: Line[]) => void EXTRA.push({ id, key, when, lines });
let tied = false;
everywhere(() => {
  if (tied) return;
  tied = true;
  for (const x of EXTRA) {
    const n = TOWN[x.id];
    if (!n) continue;
    const was = n.talk,
      /* the last word has been said: from now on it is known */
      lines = x.lines.map(([who, text, how], i): Line => [
        who,
        text,
        i === x.lines.length - 1 ? { ...how, start: () => setFlag(x.key) } : (how ?? {}),
      ]);
    n.talk = (c) => {
      const q = was?.(c) ?? null;
      return flag(x.key) || !x.when(c) ? q : { ...q, talks: [...(q?.talks || []), lines] };
    };
  }
});

// ---------------------------------------------------------------- one glove, left
// 1951   "LOST: one red mitten, left hand. Ask for Wren." on the board in the street, and the mitten on the last coat peg of the school (keep-wren)
// Oct    the same words on page four of the Current, every October for thirty-five years. Always the same lady pays for it
// Thu    the other pair, behind glass in the History Room
// Sat    whoever has found it can let Ada call the paper
// week   FOUND, on page four. And Wren wears two
/** a telephone in two pieces, because the receiver is in somebody's hand after a while */
function telephone(w: World, x: number, y: number, z: number, yaw: number) {
  const g = new THREE.Group(),
    dark = () => mat(null, { rough: 0.3, key: 'bake' }),
    body = new Builder(),
    top = new Builder(),
    up = new THREE.Group();
  body.use(dark(), '#7c2a24');
  body.push().rx(0.12).box(0, 0.005, 0, 0.2, 0.085, 0.19, { r: 0.03 }).pop();
  for (const s of [1, -1]) body.box(s * 0.05, 0.08, -0.05, 0.03, 0.03, 0.05, { r: 0.008 });
  body.use(mat(null, { rough: 0.4, metal: 0.7, key: 'tel ring' }), '#c8c4b8');
  body.push().t(0, 0.082, 0.052).rx(0.5).cyl(0, 0, 0, 0.044, 0.044, 0.007, 20);
  body.use(mat(null, { rough: 0.6, key: 'tel holes' }), '#2a1614');
  for (let i = 0; i < 10; i++) {
    const a = 0.6 + (i / 12) * 2 * PI;
    body.cyl(Math.sin(a) * 0.031, 0.0066, Math.cos(a) * 0.031, 0.006, 0.006, 0.0012, 10);
  }
  body.pop();
  top.use(dark(), '#7c2a24');
  top.box(0, 0.1, -0.05, 0.225, 0.03, 0.042, { r: 0.014 });
  for (const s of [1, -1]) top.box(s * 0.09, 0.078, -0.05, 0.05, 0.042, 0.054, { r: 0.016 });
  body.build(g);
  top.build(up);
  g.add(up);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  w.scene.add(g);
  return { g, up };
}
hidden('saturday-league', (s) => {
  const w = s.w,
    m = w.marks.shoes;
  if (!m || s.fast || !has('keep-wren') || flag('mitten.told')) return;
  /* on the counter where the shoes are handed out, at the free end of it, the dial towards the people */
  const x = m[0] + 0.72,
    y = m[1] + 1.04,
    z = m[2] + 0.68,
    tel = telephone(w, x, y, z, PI - 0.25);
  s.side(
    [x, y + 0.12, z],
    'Call the Current',
    async () => {
      const ada = E.player.a as Actor;
      await s.cut(async () => {
        ada.put(x - 0.04, m[1], m[2] - 0.02, 0.35);
        ada.hold('phone', 'R', 'phone');
        tel.up.visible = false;
        A.sfx('pickup');
        s.close(ada, { ang: -0.6, d: 1.3, dur: 12, push: 0.2 });
        await s.wait(0.5);
        const off = downTheLine((d, t) => ringing(d, t), 7);
        await s.wait(2.7);
        off();
        const paper = (text: string, o: any = {}) => surely(s, 'nora', text, { dev: 'phone', after: 0.35, ...o }),
          me = (text: string, o: any = {}) => surely(s, ada.id, text, { after: 0.35, ...o });
        await paper("The Current. It had better be good. I'm setting Monday.");
        await me("It's Ada. You can take out the mitten.");
        await paper('...Page four?', { after: 0.5 });
        s.close(ada, { ang: 0.44, d: 1.1, dur: 30, push: 0.22 });
        await me('Page four.');
        await paper('Did somebody *find* it?', { after: 0.6 });
        await me('It was hanging on its peg.', { after: 0.9 });
        await paper("That's thirty-five Octobers. At a quarter each.");
        await me('Eight seventy-five. I can add.', { after: 0.5 });
        await paper('...Do you want it back?', { after: 0.6 });
        await me("No. Put “found.” I'll pay for one more.", { after: 0.8 });
        setFlag('mitten.told');
        ada.drop('R');
        tel.up.visible = true;
        A.sfx('hangup');
        await s.wait(0.7);
      });
    },
    { r: 1.5, id: 'chain mitten' },
  );
});
/** what is hers, on her hands. Both of them (friday.ts, and whoever places her on that Friday) */
export function mittens(a: Actor) {
  const H = a.look.h,
    red = () => mat('fabric', { rough: 1, key: 'mitten red' });
  for (const [bone, side] of [
    ['haL', 1],
    ['haR', -1],
  ] as const) {
    const b = new Builder();
    b.use(red(), '#a8261e');
    b.push().s(H);
    /* the hand hangs down from the wrist, the thumb is in front */
    b.sphere(0, -0.052, 0.004, 0.0275, 0.038, 0.0215, 14, 12);
    b.lathe(0, -0.05, 0.003, [[0.0275, 0], [0.0265, 0.026], [0.0235, 0.042]], 16); // prettier-ignore
    b.push()
      .t(side * -0.004, -0.034, 0.024)
      .rx(0.5)
      .sphere(0, 0, 0, 0.0105, 0.021, 0.0105, 10, 8)
      .pop();
    /* the cuff is folded, and it is the piece that has faded least */
    b.use(red(), '#7c1812').lathe(0, -0.01, 0.002, [[0.023, 0], [0.0252, 0.002], [0.0252, 0.022], [0.023, 0.024]], 16); // prettier-ignore
    b.pop();
    const g = new THREE.Group();
    b.build(g);
    g.name = 'mitten';
    const at = a.B.bones[bone];
    if (!at.children.some((q: THREE.Object3D) => q.name === 'mitten')) at.add(g);
  }
}

// ---------------------------------------------------------------- two forks
// Main St.  carved into the first bench: R.P. + F.D. 1961, and below it, in one hand instead of two, STILL 1964
// Thu       they sit next to each other in the Lyric, and what they have left lies on the seats beside them (keep-1962, keep-1964)
// phones    1962 is a kitchen with the radio on. 1964 is somebody eating pie at the same table every day
// week      booth four is laid (friday.ts), and Fern has an answer when somebody asks her
/** letters for a pocket knife: only straight cuts. In a box one high, y down */
const CUT: Record<string, [wide: number, ...cuts: number[][]]> = {
  R: [0.8, [0, 1, 0, 0, 0.5, 0, 0.62, 0.14, 0.62, 0.34, 0.5, 0.48, 0, 0.48], [0.28, 0.48, 0.66, 1]],
  P: [0.76, [0, 1, 0, 0, 0.5, 0, 0.62, 0.14, 0.62, 0.36, 0.5, 0.5, 0, 0.5]],
  F: [0.74, [0, 1, 0, 0, 0.6, 0], [0, 0.48, 0.46, 0.48]],
  D: [0.8, [0, 0, 0, 1, 0.4, 1, 0.62, 0.76, 0.62, 0.24, 0.4, 0, 0, 0]],
  S: [0.8, [0.6, 0.12, 0.46, 0, 0.14, 0, 0, 0.14, 0, 0.34, 0.12, 0.46, 0.5, 0.54, 0.62, 0.68, 0.62, 0.86, 0.48, 1, 0.12, 1, 0, 0.9]],
  T: [0.8, [0, 0, 0.64, 0], [0.32, 0, 0.32, 1]],
  I: [0.36, [0.1, 0, 0.1, 1]],
  L: [0.72, [0, 0, 0, 1, 0.54, 1]],
  1: [0.46, [0, 0.2, 0.2, 0, 0.2, 1]],
  4: [0.8, [0.46, 1, 0.46, 0, 0, 0.66, 0.64, 0.66]],
  6: [0.78, [0.46, 0, 0.1, 0.5, 0, 0.66, 0, 0.84, 0.14, 1, 0.46, 1, 0.6, 0.84, 0.6, 0.62, 0.46, 0.5, 0.12, 0.5]],
  9: [0.78, [0.6, 0.42, 0.46, 0.54, 0.14, 0.54, 0, 0.4, 0, 0.16, 0.14, 0, 0.46, 0, 0.6, 0.16, 0.6, 0.6, 0.3, 1]],
  '+': [0.9, [0.34, 0.24, 0.34, 0.78], [0.06, 0.51, 0.62, 0.51]],
  '.': [0.32, [0.06, 0.92, 0.1, 1]],
  ' ': [0.5],
};
/** cut into wood. `deep` is how hard somebody pressed. `y` is the line it stands on */
export function carve(g: G, t: string, x: number, y: number, px: number, o: { deep?: number; seed?: number; wild?: number } = {}) {
  const r = rng(o.seed ?? 4),
    k = o.deep ?? 1,
    wild = (o.wild ?? 1) * px * 0.035;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const ch of t) {
    const [wide, ...cuts] = CUT[ch] ?? CUT[' '],
      dy = r.r(-1, 1) * wild;
    for (const c of cuts) {
      const p: [number, number][] = [];
      for (let i = 0; i < c.length; i += 2) p.push([x + c[i] * px + r.r(-1, 1) * wild, y - (1 - c[i + 1]) * px + dy + r.r(-1, 1) * wild]);
      for (const [col, w, d] of [
        ['rgba(222,182,128,.75)', 0.13, 0.034],
        [`rgba(30,16,8,${0.62 + 0.36 * k})`, 0.07 + 0.045 * k, 0],
      ] as const) {
        g.strokeStyle = col;
        g.lineWidth = px * w;
        g.beginPath();
        p.forEach(([a, b], i) => (i ? g.lineTo(a + d * px, b + d * px) : g.moveTo(a + d * px, b + d * px)));
        g.stroke();
      }
    }
    x += wide * px * 1.06;
  }
  g.restore();
  return x;
}
const WHO = 'R.P. + F.D. 1961',
  LATER = 'STILL 1964';
define({
  id: 'note-bench',
  kind: 'note',
  ep: 1,
  name: 'A bench on Main Street',
  text: 'Two people did the first line. One person did the other.',
  where: 'on the first bench on Main Street, behind your back',
  hint: 'Somebody who sits down on Main Street should turn around.',
  ratio: 1.9,
  art: on(760, 400, (g, w, h) => {
    const r = rng(61);
    g.fillStyle = '#17130f';
    g.fillRect(0, 0, w, h);
    /* three boards, and a street behind them that nobody looks at */
    for (let i = 0; i < 3; i++) {
      const y = 14 + i * 128,
        H = 112,
        l = g.createLinearGradient(0, y, 0, y + H);
      l.addColorStop(0, '#a5805a');
      l.addColorStop(0.16, '#8f6b48');
      l.addColorStop(1, '#6f5036');
      g.fillStyle = l;
      g.fillRect(0, y, w, H);
      for (let n = 0; n < 34; n++) {
        const y0 = y + r() * H;
        g.strokeStyle = `rgba(${r() < 0.6 ? '52,32,16' : '196,158,112'},${0.08 + r() * 0.16})`;
        g.lineWidth = 0.7 + r() * 1.6;
        g.beginPath();
        g.moveTo(0, y0);
        g.bezierCurveTo(w * 0.3, y0 + r.r(-7, 7), w * 0.7, y0 + r.r(-7, 7), w, y0 + r.r(-5, 5));
        g.stroke();
      }
      g.fillStyle = 'rgba(255,236,200,.22)';
      g.fillRect(0, y, w, 2.5);
    }
    carve(g, WHO, 66, 106, 62, { deep: 0.55, seed: 7, wild: 0.8 });
    carve(g, LATER, 66, 234, 62, { deep: 1, seed: 21, wild: 1.1 });
  }),
});
/** on the back of the first bench, wherever that street is open */
hidden(['three-dollars', 'beat-the-lamps', 'have-you-seen-him', 'one-with-your-name-on-it', 'twenty-two-cents', 'lantern-night-again'], (s) => {
  const m = s.w.marks.bench1;
  if (!m) return;
  const g = new THREE.Group(),
    b = new Builder(),
    /* the front of the back rest, and the middle of its upper two boards */
    z = m[2] - 0.92 + 0.0022;
  for (const [k, t, y, deep, seed, wild] of [
    ['who', WHO, 0.835, 0.55, 7, 0.8],
    ['later', LATER, 0.715, 1, 21, 1.1],
  ] as const) {
    b.use(
      label('bench ' + k, 880, 110, (c) => void carve(c, t, 14, 88, 64, { deep, seed, wild }), { cut: true, rough: 0.95 }),
      '#ffffff',
    );
    b.pic(m[0] + 0.08, m[1] + y, z, 0.6, 0.075);
  }
  b.build(g);
  s.w.scene.add(g);
  if (has('note-bench') || s.fast) return;
  s.side(
    [m[0] + 0.05, m[1] + 0.8, z + 0.05],
    'Read the back of the bench',
    async () => {
      E.player.a?.do('low');
      await gain(s, 'note-bench');
    },
    { r: 1.35, id: 'chain bench' },
  );
});

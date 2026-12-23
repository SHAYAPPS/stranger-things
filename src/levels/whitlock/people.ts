// What the Whitlocks wear at home. In a scene: s.actor('marcus', 'marcus', undefined, s.w.obj.looks.marcus)
import type { Look, Painter } from '../../actors/character';
import { CAST, denim, LOCALS, plain } from '../../actors/cast';
import { cloth } from './prints';
/** a garment cut from her twelve yards */
export const leaves =
  (k = 0.62): Painter =>
  (g, w, h) => {
    const p = g.createPattern(cloth().image as HTMLCanvasElement, 'repeat')!;
    p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
    g.fillStyle = p;
    g.fillRect(0, 0, w, h);
    const v = g.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, 'rgba(255,240,210,.1)');
    v.addColorStop(1, 'rgba(40,16,4,.24)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,16,4,.22)';
    g.fillRect(w * 0.497, 0, 3, h);
  };
/** a white shirt that has been gray since the third wash, and which he irons himself, because nobody else gets the collar right */
const shift: Painter = (g, w, h, r) => {
  plain('#ccd1d4', 0.12)(g, w, h, r);
  g.fillStyle = 'rgba(60,70,84,.13)';
  for (let x = 0; x < w; x += w / 96) g.fillRect(x, 0, 1.4, h);
  g.fillStyle = 'rgba(0,0,0,.16)';
  g.fillRect(w * 0.488, 0, 2.5, h);
  g.fillRect(w * 0.511, 0, 2.5, h);
  g.fillStyle = '#f2efe4';
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.arc(w / 2, h * (0.06 + i * 0.14), 4.5, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.2)';
  g.lineWidth = 2.5;
  g.strokeRect(w * 0.545, h * 0.27, w * 0.055, h * 0.15);
  /* two pens and a tester, every day of his life */
  for (const [x, c] of [
    [0.556, '#1c1a18'],
    [0.564, '#b8402c'],
    [0.572, '#d8a83a'],
  ] as [number, string][]) {
    g.fillStyle = c;
    g.fillRect(w * x, h * 0.235, w * 0.0035, h * 0.06);
  }
};
/** the jacket the power company gives its engineers, once */
const engineer: Painter = (g, w, h, r) => {
  plain('#3d4a42', 0.16)(g, w, h, r);
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (const x of [0.14, 0.86]) {
    g.fillRect(w * (x - 0.055), h * 0.24, w * 0.11, h * 0.16);
    g.fillRect(w * (x - 0.06), h * 0.62, w * 0.12, h * 0.2);
  }
  g.fillStyle = '#b8c4c8';
  g.fillRect(w * 0.84, h * 0.2, 5, h * 0.09);
  g.fillStyle = '#a8402c';
  g.fillRect(w * 0.858, h * 0.2, 5, h * 0.09);
};
/** the close cut and the finer faces come with the people specialist's heads. Until those are here he keeps a rounder cut, which exists already */
const finer = 'face' in CAST.dez;
/** their faces, as the folk writer has them. If the town already knows somebody of that name, that face wins, so nobody has two. Put next to each other, they make Dez */
const FACES: Record<string, Partial<Look> & { face?: any }> = {
  marcus: {
    name: 'Mr. Whitlock',
    age: 41,
    h: 1.85,
    fem: 0,
    build: 1.06,
    sh: 1.06,
    belly: 0.012,
    skin: '#7a4a2e',
    blush: '#8c4a30',
    brow: '#17100c',
    eye: '#2e1c12',
    nose: 1.14,
    jaw: 1.06,
    lips: '#8c4a3c',
    hair: { s: finer ? 'fade' : 'afro', c: '#17110e' },
    stache: '#17110e',
    face: {
      jaw: 1.06,
      chin: 0.25,
      cheek: 0.35,
      bone: 0.3,
      nose: 1.1,
      noseW: 1.32,
      noseL: 0.05,
      bridge: 0,
      eyeR: 0.98,
      mouth: 1.12,
      upLip: 1.3,
      loLip: 1.35,
    },
    glasses: { c: '#2a2420' },
    seed: 4141,
  },
  lorraine: {
    name: 'Mrs. Whitlock',
    age: 40,
    h: 1.7,
    fem: 0.9,
    build: 1,
    sh: 0.98,
    skin: '#7a4a2e',
    blush: '#8c4a30',
    brow: '#17100c',
    eye: '#3a2416',
    nose: 1.02,
    jaw: 0.96,
    lips: '#a8443c',
    /* pressed on Wednesday. That is what the comb by the stove is for */
    hair: { s: 'bobr', c: '#16100d', c2: '#241914' },
    face: {
      jaw: 0.95,
      chin: 0.05,
      cheek: 0.6,
      bone: 0.35,
      nose: 1,
      noseW: 1.26,
      noseL: -0.1,
      bridge: 0,
      eyeR: 1.04,
      mouth: 1.14,
      upLip: 1.45,
      loLip: 1.4,
    },
    seed: 3737,
  },
};
const face = (id: string): Look => {
  const f = { ...FACES[id] } as any,
    q = LOCALS[id] as any;
  if (q) for (const k of [...Object.keys(f), 'glasses', 'stache', 'freckles', 'browT', 'hip']) if (k !== 'age') f[k] = q[k];
  return f;
};
/** what they wear at home on a Thursday. `marcusOut` is the same man on his way to work, `dez` is Dez without the backpack */
export function looks() {
  const marcus: Look = {
      ...face('marcus'),
      top: { p: shift, sp: plain('#c8cdd2', 0.12), fit: 0.36, collar: 'shirt', collarC: '#d6dade', hem: 0.05, sleeve: 0.6 },
      pants: { p: plain('#4a4238'), fit: 0.35 },
      shoes: { c: '#3a2a1c', sole: '#17120e', t: 'shoe' },
    },
    marcusOut: Look = {
      ...marcus,
      top: { p: shift, fit: 0.32, collar: 'shirt', collarC: '#d6dade', hem: 0.05 },
      tie: '#7a2f2a',
      jacket: { p: engineer, sp: plain('#3d4a42'), fit: 0.7, open: 0.34, collar: 'flat', collarC: '#2f3a34', hem: -0.1 },
      shoes: { c: '#2a1c14', t: 'boot' },
    },
    lorraine: Look = {
      ...face('lorraine'),
      top: { p: leaves(0.7), sp: leaves(0.7), fit: 0.4, collar: 'shirt', collarC: '#e9b44c', hem: 0.04 },
      /* the good cardigan, with a pencil forgotten in the pocket */
      jacket: { p: plain('#2f6a66'), sp: plain('#2f6a66'), fit: 0.55, open: 0.62, collar: 'none', edge: '#255450', hem: -0.05 },
      pants: { p: denim('#3a4a66'), fit: 0.42 },
      shoes: { c: '#8a3a28', sole: '#2a1c14', t: 'shoe' },
    },
    { jacket: _j, pack: _p, ...dez } = CAST.dez;
  return { marcus, marcusOut, lorraine, dez: dez as Look };
}
/** what to pass as the last argument of `s.say` for somebody the cast list does not know yet */
export const SAYS = { lorraine: { name: 'Mom' }, marcus: { name: 'Dad' } };

// How Marcus and Lorraine look until the folk writer dresses them. Use: s.actor('marcus', at, yaw, MARCUS)
import type { Look, Painter } from '../../actors/character';
import { denim, plain, workJacket } from '../../actors/cast';
import { cloth } from './prints';
/** a garment cut from her eleven yards */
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
/** the Navy's blue shirt with his name on it, which he irons himself, because nobody else gets the collar right */
const shift: Painter = (g, w, h, r) => {
  plain('#58708a', 0.16)(g, w, h, r);
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.fillRect(w * 0.488, 0, 2.5, h);
  g.fillRect(w * 0.511, 0, 2.5, h);
  g.fillStyle = '#d8d0bc';
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    g.arc(w / 2, h * (0.06 + i * 0.14), 4.5, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.28)';
  g.lineWidth = 2.5;
  for (const x of [0.405, 0.545]) g.strokeRect(w * x, h * 0.27, w * 0.055, h * 0.15);
  g.fillStyle = '#efe6d0';
  g.fillRect(w * 0.55, h * 0.2, w * 0.052, h * 0.05);
  g.fillStyle = '#9a2f24';
  g.font = `800 ${h * 0.034}px Overpass`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('MARCUS', w * 0.576, h * 0.227, w * 0.047);
  /* two pens and a tester, every day of his life */
  for (const [x, c] of [
    [0.417, '#1c1a18'],
    [0.424, '#b8402c'],
    [0.431, '#d8c8a0'],
  ] as [number, string][]) {
    g.fillStyle = c;
    g.fillRect(w * x, h * 0.235, w * 0.0035, h * 0.06);
  }
};
export const MARCUS: Look = {
  name: 'Marcus',
  age: 42,
  h: 1.85,
  skin: '#6b4129',
  blush: '#7c4630',
  eye: '#33200f',
  lips: '#85493a',
  brow: '#17100c',
  browT: 1.25,
  nose: 1.12,
  build: 1.1,
  belly: 0.012,
  sh: 1.06,
  seed: 442,
  /* like father, like son. When the hair kit gets a close crop for him, he should have it */
  hair: { s: 'afro', c: '#1d1613' },
  stache: '#1d1613',
  top: { p: shift, sp: plain('#58708a', 0.16), fit: 0.4, collar: 'shirt', collarC: '#617a95', hem: 0.05 },
  pants: { p: plain('#2f3a48'), fit: 0.4 },
  shoes: { c: '#3a2a1c', sole: '#17120e', t: 'boot' },
};
/** the same man, on his way to work */
export const MARCUS_OUT: Look = {
  ...MARCUS,
  jacket: {
    p: workJacket('#7a5a34', '#4a3620'),
    sp: plain('#7a5a34'),
    fit: 0.7,
    open: 0.45,
    collar: 'fur',
    collarC: '#c8a878',
    edge: '#5a4226',
    hem: -0.02,
  },
  hat: { s: 'cap', c: '#2f3a48', c2: '#c8a45a' },
};
export const LORRAINE: Look = {
  name: 'Lorraine',
  age: 40,
  h: 1.68,
  skin: '#8a5636',
  blush: '#9c5a40',
  eye: '#3a2414',
  lips: '#a04438',
  brow: '#1f1511',
  build: 1.03,
  fem: 0.85,
  hip: 1.08,
  seed: 409,
  hair: { s: 'bobr', c: '#1f1613', c2: '#4a3428' },
  glasses: { c: '#8c2f3a', round: false },
  top: { p: leaves(0.7), sp: leaves(0.7), fit: 0.4, collar: 'shirt', collarC: '#e9b44c', hem: 0.04 },
  /* the good cardigan, with a pencil forgotten in the pocket */
  jacket: { p: plain('#2f6a66'), sp: plain('#2f6a66'), fit: 0.55, open: 0.62, collar: 'none', edge: '#255450', hem: -0.05 },
  pants: { p: denim('#3a4a66'), fit: 0.42 },
  shoes: { c: '#8a3a28', sole: '#2a1c14', t: 'shoe' },
};
/** what to pass as the last argument of `s.say` for somebody the cast list does not know yet */
export const SAYS = { lorraine: { name: 'Mom' }, marcus: { name: 'Dad' } };

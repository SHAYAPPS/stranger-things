// Behind the wall: forty metres of corridor in three characters, seven rooms along it, a way round behind them, and four stairs down to the turbines.
import * as THREE from 'three';
import { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import * as N from '../../kit/int';
import { PI, rng, TAU, V } from '../../core/util';
import {
  chromeM,
  clothM,
  darkM,
  Dials,
  drum,
  finish,
  jars,
  leaf,
  Leds,
  metalM,
  mover,
  paintM,
  paneM,
  Paper,
  part,
  Plan,
  wheel,
  woodM,
} from '../works/kit';
import * as Q from '../works/props';
import { sheets } from './paper';
import { boardM, bulkheads, cart, conM, falling, haz, hide, inEnv, raw, rippling, type Ctx } from './shared';
import { cableWay, closet, control, crew, duct, mess, office } from './rooms';
import { gallery, hall } from './hall';
export const H = 3;
const PLA = () => mat('plaster', { bump: 0.25 }),
  CON = conM;
const WEST = '#d8d0b2',
  MID = '#a4b2ac',
  EAST = '#a6a99e',
  FRAME = '#5a6e62';
export function inside(): World {
  const w = new World(0),
    O = w.obj;
  w.name = 'dam';
  w.env = inEnv({
    hemi: { s: '#8c9aa0', g: '#544c3e', i: 0.78 },
    fog: { c: '#0b1312', d: 0.011, max: 0.8 },
    post: { stock: 'works', exposure: 1.26, bloom: 0.6, sat: 1.04, shadow: '#6c7c7c', high: '#988a66', vig: 0.5 },
  });
  w.phys.height = () => -8;
  w.phys.bounds = [-20.6, -9, 21.9, 27];
  const leds = (O.leds = new Leds()),
    dials = (O.dials = new Dials(w)),
    paper = (O.paper = new Paper('dam', 2048, sheets())),
    plan = (O.house = new Plan(w)),
    C: Ctx = { w, b: w.b, O, leds, dials, paper, plan };
  dials.time(23, 9, 20);
  shell(C);
  west(C);
  middle(C);
  east(C);
  stairs(C, -1);
  stairs(C, 1);
  crew(C);
  cableWay(C);
  control(C);
  office(C);
  duct(C);
  mess(C);
  closet(C);
  gallery(C);
  hall(C);
  lamps(C);
  rooms(C);
  marks(C);
  w.surf = (x, z) =>
    z > 6
      ? 'tile'
      : Math.abs(x) > 8.4 && z > 1.4
        ? 'metal'
        : z > 1.4
          ? 'tile'
          : z > -1.4
            ? x > -0.6 && x < 1.7
              ? 'metal'
              : 'concrete'
            : x > 0.6 && x < 9.2
              ? x > 3.4 && x < 6.8 && z > -5.8 && z < -3
                ? 'carpet'
                : 'wood'
              : x < -2 && z > -7.4
                ? 'tile'
                : 'concrete';
  /* one shadow for the hall, one for the gallery, one for each stairwell, and four along the corridor with the rooms beside it: a lamp only reaches one or two of them */
  return finish(w, {
    min: 0.0007,
    part: (x, z) =>
      z > 5.9 ? 'hall' : z > 1.5 ? 'gal' + (Math.abs(x) < 8.4 ? 0 : Math.sign(x)) : 'cor' + (x < -9.5 ? 0 : x < 0.6 ? 1 : x < 10 ? 2 : 3),
  });
}
/** a box from corner to corner */
const bx = (b: Builder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, solid = true, o: any = {}) => {
  if (x0 > x1) [x0, x1] = [x1, x0];
  if (z0 > z1) [z0, z1] = [z1, z0];
  b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, { solid: solid ? true : undefined, ...o });
};
// ---------------------------------------------------------------- walls, floors, ceilings
function shell({ w, b }: Ctx) {
  const P = PLA(),
    K = CON(),
    form = boardM(),
    lino = mat('lino');
  /** a wall. The first color and material belong to its left side as you go from a to b */
  const W = (ax: number, az: number, bx_: number, bz: number, ic: string, oc = ic, ops: N.Op[] = [], im = P, om = P) =>
    N.wall(w, ax, az, bx_, bz, H, { in_: im, ic: im === K ? raw(ic) : ic, out: om, oc: om === K ? raw(oc) : oc, base: '#414b45', trim: FRAME, ops });
  /* floors: polished in front, bare at the back */
  N.floor(w, -20.4, -1.4, -9, 1.4, 0, lino, '#8c8a74');
  N.floor(w, -9, -1.4, 2.05, 1.4, 0, K, raw('#8f9a98'));
  N.floor(w, 2.05, -1.4, 20.4, 1.4, 0, K, raw('#8d8a80'));
  N.floor(w, -18, -7.4, -10.4, -1.4, 0, mat('tile'), '#a8b4a4');
  N.floor(w, -9, -7.4, -2, -1.4, 0, lino, '#5f6f68');
  N.floor(w, -2, -4.4, 0.6, -1.4, 0, K, raw('#6f7a78'));
  N.floor(w, 0.6, -7.4, 9.2, -1.4, 0, mat('parquet'), '#8a6844');
  N.floor(w, 11, -7.4, 17.4, -1.4, 0, mat('tile'), '#c0a888');
  N.floor(w, 17.4, -3.2, 20.4, -1.4, 0, K, raw('#7d7a70'));
  N.floor(w, -11.8, -8.8, -2.2, -7.4, 0, K, raw('#6d6d64'));
  N.floor(w, 7.5, -8.8, 12.4, -7.4, 0, K, raw('#6d6d64'));
  N.floor(w, -8.4, 1.4, 8.4, 6, 0, mat('tile'), '#b4b096');
  N.floor(w, 20.4, -1.05, 21.95, 1.05, 0, metalM(), '#6a706a');
  /* ceilings: painted where people work, panels with holes in them where somebody wanted it quiet, bare boards where nobody looks up */
  const quiet = mat('ceiling', { bump: 0.3 }),
    top = (x0: number, z0: number, x1: number, z1: number, col: string, m = P) => N.ceil(w, x0, z0, x1, z1, H, m, col);
  top(-20.4, -1.4, -9, 1.4, '#c4c0a8');
  top(-9, -1.4, 2.05, 1.4, '#a8b0aa');
  top(2.05, -1.4, 20.4, 1.4, '#e4e4dc', form);
  top(-20.4, -7.4, -10.4, -1.4, '#c0c8bc');
  top(-10.4, -7.4, -2, -1.4, '#b4bcb0', quiet);
  top(-2, -7.4, 0.6, -1.4, '#d8dcd8', form);
  top(0.6, -7.4, 9.2, -1.4, '#b8a684');
  top(9.2, -7.4, 17.4, -1.4, '#cfc3a0');
  top(17.4, -7.4, 20.4, -1.4, '#d8d8cc', form);
  top(-8.4, 1.4, 8.4, 6, '#d4ceb6', quiet);
  /* along the corridor, north side */
  W(-20.4, -1.4, -18, -1.4, WEST);
  W(-18, -1.4, -10.4, -1.4, WEST, '#b9c4ae', [{ u: 5, w: 1.1, k: 'door' }]);
  W(-10.4, -1.4, -9, -1.4, WEST);
  W(-9, -1.4, -2, -1.4, MID, '#7f9086', [{ u: 5, w: 1.1, k: 'door' }]);
  W(-2, -1.4, 0.6, -1.4, MID, '#8a9290', [{ u: 1.05, w: 1.9, k: 'arch', y1: 2.4 }], P, K);
  W(0.6, -1.4, 2.05, -1.4, MID, '#a8916a');
  W(2.05, -1.4, 9.2, -1.4, EAST, '#a8916a', [{ u: 0.95, w: 1.1, k: 'door' }], K);
  W(9.2, -1.4, 11, -1.4, EAST, EAST, [], K, K);
  W(11, -1.4, 17.4, -1.4, EAST, '#d8c48a', [{ u: 2, w: 1.1, k: 'door' }], K);
  W(17.4, -1.4, 20.4, -1.4, EAST, '#8f8c7e', [{ u: 1.2, w: 0.9, k: 'door' }], K, K);
  /* south side */
  W(20.4, 1.4, 8.4, 1.4, EAST, '#8f948a', [{ u: 2.5, w: 1.2, k: 'arch', y1: 2.25 }], K, K);
  W(8.4, 1.4, 2.05, 1.4, EAST, '#c9c3a2', [{ u: 2.4, w: 1.9, k: 'arch', y1: 2.35 }], K);
  W(2.05, 1.4, -8.4, 1.4, MID, '#c9c3a2', [
    { u: 2.05, w: 3, k: 'win', y0: 1.0, y1: 2.2 },
    { u: 8.05, w: 1.9, k: 'arch', y1: 2.35 },
  ]);
  W(-8.4, 1.4, -9, 1.4, MID, '#8f948a', [], P, K);
  W(-9, 1.4, -20.4, 1.4, WEST, '#8f948a', [{ u: 8.9, w: 1.2, k: 'arch', y1: 2.25 }], P, K);
  W(-20.4, 1.4, -20.4, -1.4, WEST, WEST, [{ u: 1.4, w: 1.1, k: 'door' }]);
  /* the lift is a hole in the wall at the far end */
  W(20.4, -1.4, 20.4, 1.4, '#8f8c7e', EAST, [{ u: 1.4, w: 1.6, k: 'arch', y1: 2.3 }], K, K);
  /* between the rooms */
  W(-18, -1.4, -18, -7.4, '#b9c4ae');
  W(-10.4, -1.4, -10.4, -7.4, '#b9c4ae');
  W(-9, -1.4, -9, -7.4, '#7f9086');
  W(-2, -1.4, -2, -7.4, '#8a9290', '#7f9086', [], K, P);
  W(0.6, -1.4, 0.6, -7.4, '#a8916a', '#8a9290', [], P, K);
  W(9.2, -1.4, 9.2, -7.4, '#a8916a');
  W(11, -1.4, 11, -7.4, '#d8c48a');
  W(17.4, -1.4, 17.4, -7.4, '#8f8c7e', '#d8c48a', [], K, P);
  W(20.4, -3.2, 20.4, -1.4, EAST, '#8f8c7e', [], K, K);
  W(17.4, -3.2, 20.4, -3.2, '#8f8c7e', '#8f8c7e', [], K, K);
  /* behind them, with the ways through */
  W(-18, -7.4, -10.4, -7.4, '#b9c4ae', '#77776c', [{ u: 6.8, w: 0.95, k: 'arch', y1: 1.95 }], P, K);
  W(-9, -7.4, -2, -7.4, '#7f9086', '#77776c', [{ u: 6.25, w: 0.9, k: 'arch', y1: 1.95 }], P, K);
  W(0.6, -7.4, 9.2, -7.4, '#a8916a', '#77776c', [{ u: 7.5, w: 0.9, k: 'arch', y1: 1.95 }], P, K);
  W(11, -7.4, 17.4, -7.4, '#d8c48a', '#77776c', [{ u: 0.72, w: 0.9, k: 'arch', y1: 1.95 }], P, K);
  /* the ways themselves: raw, low, and not for you */
  const low = (x0: number, x1: number, gap: [number, number]) => {
    b.use(K, raw('#7a786c'));
    bx(b, x0 - 0.15, 0, -8.95, x1 + 0.15, 2.6, -8.75);
    bx(b, x0 - 0.15, 0, -8.75, x0, 2.6, -7.48);
    bx(b, x1, 0, -8.75, x1 + 0.15, 2.6, -7.48);
    bx(b, gap[0], 0, -7.52, gap[1], 2.6, -7.48);
    b.use(form, raw('#7c7f74'));
    bx(b, x0 - 0.15, 2.2, -8.95, x1 + 0.15, 2.35, -7.48);
  };
  low(-11.8, -2.2, [-10.4, -9]);
  low(7.5, 12.4, [9.2, 11]);
  /* gallery: its short sides, each with a way down */
  W(-8.4, 6, -8.4, 1.4, '#c9c3a2', '#8f948a', [{ u: 3.8, w: 1.0, k: 'arch', y1: 2.15 }], P, K);
  W(8.4, 1.4, 8.4, 6, '#c9c3a2', '#8f948a', [{ u: 0.8, w: 1.0, k: 'arch', y1: 2.15 }], P, K);
}
/** a painted stripe along a wall of the corridor, with gaps where something else is */
function stripe(b: Builder, z: number, x0: number, x1: number, gaps: [number, number][], y0: number, y1: number, col: string, t = 0.012) {
  const s = z < 0 ? 1 : -1;
  b.use(paintM(), col);
  let x = x0;
  for (const [a, c] of [...gaps.slice().sort((p, q) => p[0] - q[0]), [x1, x1] as [number, number]]) {
    const e = Math.min(a, x1);
    if (e - x > 0.05) b.box((x + e) / 2, y0, z + (s * t) / 2, e - x, y1 - y0, t);
    x = Math.max(x, c);
  }
}
/** a steel frame across the corridor */
function portal(b: Builder, x: number, col: string, top = 2.5, side = 1.05) {
  b.use(metalM(), col);
  for (const s of [1, -1]) b.box(x, 0, s * ((side + 1.32) / 2), 0.26, H, 1.32 - side, { solid: { nocam: true } });
  b.box(x, top, 0, 0.26, H - top, side * 2 + 0.02);
  b.col(new THREE.Color(col).multiplyScalar(1.25));
  for (const q of [0.14, -0.14]) {
    for (const s of [1, -1]) b.box(x + q, 0, s * (side + 0.03), 0.03, top + 0.06, 0.07);
    b.box(x + q, top, 0, 0.03, 0.07, side * 2 + 0.12);
  }
  b.use(chromeM(), '#8c8c80');
  for (const q of [0.135, -0.135])
    for (const s of [1, -1]) for (let y = 0.25; y < 2.9; y += 0.42) b.box(x + q, y, s * (side + 0.17), 0.012, 0.035, 0.035);
}
/** a grey enamelled plate or a sheet on a wall. side: 1 faces +z, -1 faces -z */
const sign = (
  { b, paper }: Ctx,
  n: string,
  x: number,
  y: number,
  z: number,
  side: number,
  W: number,
  o: { rz?: number; back?: string; curl?: number } = {},
) => {
  b.push()
    .t(x, y, z)
    .ry(side > 0 ? 0 : PI);
  if (o.back) {
    b.use(metalM(), o.back);
    b.box(0, -(W * paper.at[n].a) / 2 - 0.012, 0.006, W + 0.024, W * paper.at[n].a + 0.024, 0.012);
  }
  paper.pic(b, n, 0, 0, o.back ? 0.0135 : 0.006, W, o);
  b.pop();
};
// ---------------------------------------------------------------- the end where the visitors and the crew come in: cream and green, somebody mops here
const ND = -1.32,
  SD = 1.32;
function west(C: Ctx) {
  const { w, b, O, dials, paper } = C;
  const gN: [number, number][] = [
      [-13.68, -12.32],
      [-9.12, -9],
    ],
    gS: [number, number][] = [
      [-18.62, -17.18],
      [-9.12, -9],
    ];
  for (const [z, g] of [
    [ND, gN],
    [SD, gS],
  ] as [number, [number, number][]][]) {
    stripe(b, z, -20.32, -9, g, 0.13, 1.14, '#4e7864');
    stripe(b, z, -20.32, -9, g, 1.14, 1.17, '#2f4a3e', 0.015);
  }
  /* a runner worn down the middle */
  b.use(mat('carpet'), '#5a3a30');
  b.box(-14.6, 0.002, 0, 10.6, 0.007, 1.05);
  b.col('#c0a468');
  for (const s of [1, -1]) b.box(-14.6, 0.004, s * 0.47, 10.6, 0.007, 0.035);
  /* clocking in */
  b.use(metalM(), '#5f6a62');
  b.box(-19.2, 1.12, ND + 0.09, 0.34, 0.5, 0.18, { r: 0.02 });
  b.use(darkM(), '#1c1a16');
  b.box(-19.2, 1.2, ND + 0.185, 0.12, 0.014, 0.012);
  dials.clock(b, -19.2, 1.46, ND + 0.175, 0.125);
  b.use(chromeM(), '#a8a490');
  b.bar(-19.02, 1.26, ND + 0.1, -18.97, 1.12, ND + 0.17, 0.012, 6);
  b.use(woodM(), '#6a4a2c');
  b.box(-18.72, 1.02, ND + 0.02, 0.46, 0.78, 0.035);
  for (let i = 0; i < 4; i++) b.box(-18.72, 1.06 + i * 0.185, ND + 0.05, 0.44, 0.03, 0.03);
  const r = rng(5);
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++) {
      if (i === 0 && k === 3) continue;
      if (i * 4 + k > 11 || (i === 2 && k === 1)) continue;
      paper.pic(b, i === 0 && k === 0 ? 'valecard' : 'timecard', -18.88 + k * 0.105, 1.745 - i * 0.185, ND + 0.052 + 0.004 * r(), 0.078, {
        rz: r.r(-0.03, 0.03),
        tint: i === 0 && k === 0 ? '#ffffff' : ['#ffffff', '#efe6d8', '#f4f0e8'][k % 3],
      });
    }
  O.cards = V(-18.88, 1.7, ND + 0.05);
  /* what they are proud of */
  sign(C, 'days', -15.3, 1.72, SD, -1, 1.05, { back: '#2a3a32' });
  O.days = V(-15.3, 1.72, SD);
  sign(C, 'gus2', -11.95, 1.66, ND, 1, 0.42, { curl: 0.02 });
  sign(C, 'gus3', -16.35, 1.66, ND, 1, 0.42);
  b.push()
    .t(-20.31, 2.36, 0)
    .ry(PI / 2);
  paper.pic(b, 'sPlant', 0, 0, 0.008, 1.0);
  b.pop();
  /* the hose, and the thing for putting out what the hose must not */
  b.push().t(-13.4, 0.75, SD).ry(PI);
  b.use(darkM(), '#9c2a1c');
  b.box(0, 0, 0.07, 0.72, 0.82, 0.14);
  b.use(darkM(), '#2a1410');
  b.box(0, 0.05, 0.141, 0.62, 0.72, 0.004);
  b.use(clothM(), '#d8cba8');
  for (let i = 0; i < 3; i++) {
    const R = 0.12 + i * 0.055,
      p: number[][] = [];
    for (let k = 0; k <= 20; k++) p.push([Math.sin((k / 20) * TAU) * R, 0.42 + Math.cos((k / 20) * TAU) * R, 0.15]);
    b.tube(p, 0.024, 5, false);
  }
  b.use(chromeM(), '#c8a458');
  b.bar(0.05, 0.42, 0.165, 0.2, 0.2, 0.17, 0.022, 8);
  b.use(paneM(), '#a8c0c8');
  b.pic(0, 0.41, 0.186, 0.62, 0.72);
  b.use(darkM(), '#9c2a1c');
  for (const s of [1, -1]) {
    b.box(s * 0.335, 0, 0.165, 0.05, 0.82, 0.05);
    b.box(0, s > 0 ? 0.77 : 0, 0.165, 0.72, 0.05, 0.05);
  }
  b.pop();
  Q.extinguisher(b, -12.75, 0.0, SD - 0.12, PI);
  /* a cart of laundry on its way since Tuesday: somebody can sit behind it */
  cart(b, -10.0, 0.82, 0, '#cfc4a4');
  hide(w, -11.0, 0.8, PI / 2, true, 'behind', { eye: V(-10.72, 0.86, 0.98) });
  O.entry = leaf(w, -20.4, 0, 0, PI / 2, { w: 1.06, col: '#5d7568', steel: true, pane: [1.3, 1.78, 0.32], dir: 1, use: true });
  Q.wasteBin(b, -20.05, 0, 1.05, '#4e6a5c', 1);
  Q.foldChair(b, -17.0, 0, -1.02, 0.1, '#5a6a60');
  /* the pressure door that has stood open since somebody painted over its hinges */
  portal(b, -9, FRAME);
  b.push().t(-10.12, 0, ND + 0.09);
  b.use(metalM(), '#6d8074');
  b.box(0, 0.05, 0, 1.94, 2.38, 0.07, { r: 0.03 });
  b.col('#5a6e62');
  for (const q of [0.5, 1.25, 2.0]) b.box(0, q, 0.045, 1.86, 0.07, 0.03);
  for (const s of [1, -1]) b.box(s * 0.62, 0.1, 0.045, 0.07, 2.28, 0.03);
  wheel(b, 0, 1.66, 0.16, 0.23, '#a8402c', 5);
  b.pop();
  sign(C, 'shut', -9.72, 1.02, ND + 0.125, 1, 0.42, { rz: 0.02 });
  O.shutDoor = V(-9.72, 1.1, ND);
}
// ---------------------------------------------------------------- the middle: two pipes, a stile over them, and a window with the river in it
function middle(C: Ctx) {
  const { w, b, O, dials } = C;
  const gN: [number, number][] = [
      [-9, -8.86],
      [-4.68, -3.32],
      [-2.02, 0.12],
    ],
    gS: [number, number][] = [
      [-9, -8.86],
      [-7.07, -4.93],
      [-1.72, 1.72],
    ];
  stripe(b, ND, -9, 2.05, gN, 0.13, 1.1, '#5b7480');
  stripe(b, SD, -9, 2.05, gS, 0.13, 1.1, '#5b7480');
  stripe(b, ND, -9, 2.05, gN, 1.1, 1.13, '#c8a03a', 0.015);
  stripe(b, SD, -9, 2.05, gS, 1.1, 1.13, '#c8a03a', 0.015);
  /* cable trays under the ceiling, and everything that has been added since */
  b.use(metalM(), '#7a807a');
  for (const z of [-0.98, -0.72]) {
    for (const s of [1, -1]) b.box(-3.5, 2.6, z + s * 0.11, 11, 0.05, 0.008);
    for (let x = -8.8; x < 2; x += 0.5) b.box(x, 2.6, z, 0.03, 0.008, 0.22);
  }
  const r = rng(12);
  b.use(darkM(), '#1c1a18');
  for (let i = 0; i < 7; i++) {
    const z = [-1.06, -1.0, -0.94, -0.9, -0.79, -0.73, -0.66][i];
    b.col(['#23211d', '#5a2a20', '#23211d', '#2c4450', '#23211d', '#6a5a2c', '#23211d'][i]);
    b.tube(
      [-9, -6.5, -4, -1.5, 2].map((x) => [x, 2.63 + r() * 0.03, z + r.r(-0.02, 0.02)]),
      r.r(0.011, 0.022),
      5,
      false,
    );
  }
  /* a wall phone with four numbers on it */
  N.wallphone(w, [-7.7, 1.5, ND, 0], '#23211e');
  O.phone = V(-7.7, 1.45, ND + 0.1);
  sign(C, 'phone', -7.45, 1.62, ND, 1, 0.2);
  sign(C, 'sVis', -7.72, 1.98, SD, -1, 0.72);
  sign(C, 'sVis', 4.2, 1.98, SD, -1, 0.72);
  sign(C, 'gus1', -3.35, 1.62, SD, -1, 0.42);
  /* over the control room: red means somebody in there is counting under his breath */
  b.use(darkM(), '#2a2620');
  b.box(-4, 2.28, ND + 0.05, 0.2, 0.13, 0.1);
  C.leds.put(b, -4, 2.345, ND + 0.101, 0.13, 0.07, '#ff4a2a', 1.4, { g: 0, d: 0.03 });
  /* ---- the pipes come down here and go through under the window */
  const px = [0.3, 0.8];
  b.use(metalM(), '#7a5a3c');
  px.forEach((x, i) => {
    b.col(['#4f7a72', '#8a5236'][i]);
    b.tube(
      [
        [x, 3, -1.12],
        [x, 0.6, -1.12],
        [x, 0.36, -1.02],
        [x, 0.27, -0.8],
        [x, 0.27, 1.6],
      ],
      0.2,
      14,
      false,
    );
    b.col(['#3f6660', '#74452c'][i]);
    for (const [y, z] of [
      [2.2, -1.12],
      [0.95, -1.12],
    ])
      b.cyl(x, y, z, 0.245, 0.245, 0.06, 16);
    b.push()
      .t(x, 0.27, SD - 0.05)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.26, 0.26, 0.06, 16);
    b.pop();
    w.phys.cyl(x, -1.12, 0.23, 0.6, 3, { nocam: true });
  });
  b.use(paintM(), '#e8c23a');
  for (const x of px) b.cyl(x, 1.5, -1.12, 0.203, 0.203, 0.09, 16, { cap: false });
  wheel(b, 0.8, 1.28, -0.86, 0.13, '#b03424');
  b.use(metalM(), '#74452c');
  b.push()
    .t(0.8, 1.28, -1.0)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.06, 0.05, 0.12, 10);
  b.pop();
  /* a stile: two steps up, a landing, two steps down. .28 deep, .2 high */
  const step = (x0: number, x1: number, y: number) => {
    b.use(metalM(), '#7d857c');
    b.box((x0 + x1) / 2, y - 0.045, 0.22, x1 - x0, 0.045, 2.16);
    b.use(paintM(), '#d9a82a');
    b.box((x0 + x1) / 2, y - 0.044, 0.22, x1 - x0 + 0.004, 0.03, 2.165);
    b.use(metalM(), '#8c948a');
    b.box((x0 + x1) / 2, y, 0.22, x1 - x0 - 0.03, 0.003, 2.12);
    w.phys.box((x0 + x1) / 2, 0.22, x1 - x0, 2.18, 0, y, 0, { nocam: true });
  };
  step(-0.58, -0.3, 0.2);
  step(-0.3, -0.02, 0.4);
  step(-0.02, 1.12, 0.6);
  step(1.12, 1.4, 0.4);
  step(1.4, 1.68, 0.2);
  b.use(metalM(), '#5f675f');
  for (const z of [-0.84, 1.27]) {
    for (const s of [0, 1]) {
      const X = (q: number) => (s ? 1.1 - q : q);
      b.bar(X(-0.58), 0.02, z, X(0.02), 0.56, z, 0.025, 6);
      b.box(X(0.03), 0, z, 0.05, 0.56, 0.05);
    }
    b.box(0.55, 0.51, z, 1.14, 0.05, 0.04);
  }
  /* handrail on the side of the window, worn bright on top */
  b.use(paintM(), '#d9a82a');
  for (const x of [-0.02, 1.12]) b.bar(x, 0.56, 1.24, x, 1.5, 1.24, 0.016, 7);
  b.use(chromeM(), '#c8b888');
  b.tube(
    [
      [-0.62, 0.9, 1.24],
      [-0.1, 1.47, 1.24],
      [0.0, 1.52, 1.24],
      [1.1, 1.52, 1.24],
      [1.2, 1.47, 1.24],
      [1.72, 0.9, 1.24],
    ],
    0.019,
    8,
  );
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  for (const s of [1, -1]) {
    b.push()
      .t(s > 0 ? 1.683 : -0.583, 0.1, 0.22)
      .ry((s * PI) / 2);
    b.pic(0, 0, 0, 2.1, 0.15);
    b.pop();
  }
  O.stile = V(0.55, 0.6, 0.2);
  /* ---- the niche */
  const nz = -4.2;
  b.use(CON(), raw('#7c8684'));
  bx(b, -1.92, 0, nz - 0.12, 0.52, 0.72, nz);
  bx(b, -1.92, 2.36, nz - 0.12, 0.52, 3, nz);
  bx(b, -1.92, 0.72, nz - 0.12, -1.66, 2.36, nz);
  bx(b, 0.26, 0.72, nz - 0.12, 0.52, 2.36, nz);
  w.phys.box(-0.7, nz - 0.06, 2.44, 0.12, 0, 3);
  b.use(metalM(), '#4a5450');
  for (const [x0, y0, x1, y1] of [
    [-1.7, 0.66, 0.3, 0.76],
    [-1.7, 2.32, 0.3, 2.42],
    [-1.72, 0.66, -1.62, 2.42],
    [0.22, 0.66, 0.32, 2.42],
    [-0.73, 0.7, -0.67, 2.4],
  ])
    bx(b, x0, y0, nz - 0.06, x1, y1, nz + 0.05, false);
  b.use(chromeM(), '#7c8078');
  for (let i = 0; i < 9; i++) for (const y of [0.71, 2.37]) b.sphere(-1.62 + i * 0.231, y, nz + 0.052, 0.014, 0.014, 0.01, 6, 4);
  b.cast = false;
  b.use(paneM(), '#a8d0d0');
  b.pic(-0.7, 1.54, nz + 0.01, 1.9, 1.6);
  b.cast = true;
  /* no wider than its own shaft, or it hangs in the rooms on both sides like a curtain */
  O.fall = falling(w, -0.7, 1.5, nz - 0.75, 0, 2.42, 3.6);
  /* the light of it, wherever it falls */
  O.ripple = rippling(w, (q) => {
    const g = (p: number[][], k: number[], s = 1) => {
      const i = p.map((v, n) => {
        q.tint.setRGB(k[n], 0, 0);
        return q.v(v[0], v[1], v[2], 0, 1, 0, v[3] * s, v[4] * s);
      });
      q.tri(i[0], i[1], i[2]);
      q.tri(i[0], i[2], i[3]);
    };
    /* floor: into the corridor, weaker the further it goes */
    g(
      [
        [-1.92, 0.008, -1.5, -1.92, 1.5],
        [0.52, 0.008, -1.5, 0.52, 1.5],
        [0.52, 0.008, nz, 0.52, 4.2],
        [-1.92, 0.008, nz, -1.92, 4.2],
      ],
      [0.62, 0.62, 0.9, 0.9],
    );
    g(
      [
        [-3.1, 0.012, 1.31, -3.1, -1.3],
        [-0.58, 0.012, 1.31, -0.58, -1.3],
        [-0.58, 0.012, -1.5, -0.58, 1.5],
        [-1.86, 0.012, -1.5, -1.86, 1.5],
      ],
      [0, 0.3, 0.62, 0.62],
    );
    /* sides of the niche */
    for (const [x, s] of [
      [-1.915, 1],
      [0.515, -1],
    ]) {
      const z0 = s > 0 ? -1.5 : nz,
        z1 = s > 0 ? nz : -1.5;
      g(
        [
          [x, 0, z0, z0, 0],
          [x, 0, z1, z1, 0],
          [x, 2.95, z1, z1, 2.95],
          [x, 2.95, z0, z0, 2.95],
        ],
        s > 0 ? [0.5, 0.9, 0.75, 0.35] : [0.9, 0.5, 0.35, 0.75],
      );
    }
    /* the wall across the corridor, beside its window, and the ceiling */
    g(
      [
        [-1.7, 0, 1.312, -1.7, 0],
        [-3.6, 0, 1.312, -3.6, 0],
        [-3.6, 2.9, 1.312, -3.6, 2.9],
        [-1.7, 2.9, 1.312, -1.7, 2.9],
      ],
      [0.62, 0, 0, 0.55],
    );
    g(
      [
        [-2.9, 2.985, -1.3, -2.9, -1.3],
        [1.0, 2.985, -1.3, 1.0, -1.3],
        [1.4, 2.985, 1.3, 1.4, 1.3],
        [-3.2, 2.985, 1.3, -3.2, 1.3],
      ],
      [0.35, 0.35, 0.0, 0.0],
    );
    g(
      [
        [-1.92, 2.985, nz, -1.92, 4.2],
        [0.52, 2.985, nz, 0.52, 4.2],
        [0.52, 2.985, -1.4, 0.52, 1.4],
        [-1.92, 2.985, -1.4, -1.92, 1.4],
      ],
      [0.8, 0.8, 0.45, 0.45],
    );
  });
  /* what is kept in here: three valves nobody turns, one gauge everybody knocks on */
  b.push()
    .t(-1.92, 0, -2.65)
    .ry(PI / 2);
  b.use(metalM(), '#5a6a64');
  b.tube(
    [
      [-0.62, 0.0, 0.12],
      [-0.62, 1.95, 0.12],
      [0.62, 1.95, 0.12],
      [0.62, 3, 0.12],
    ],
    0.055,
    8,
    false,
  );
  for (const [x, c] of [
    [-0.36, '#b03424'],
    [0, '#d9a82a'],
    [0.36, '#2f5f8a'],
  ] as [number, string][]) {
    b.use(metalM(), '#5a6a64');
    b.cyl(x, 0, 0.12, 0.045, 0.045, 1.95, 8, { cap: false });
    b.cyl(x, 1.08, 0.12, 0.07, 0.07, 0.16, 10);
    wheel(b, x, 1.16, 0.27, 0.12, c, 4);
  }
  b.use(chromeM(), '#c8a458');
  b.push().t(0, 1.95, 0.12);
  b.cyl(0, 0, 0, 0.02, 0.02, 0.09, 8);
  b.pop();
  dials.round(b, 0, 2.13, 0.1, 0.1, 40, { red: 0.8, d: 0.05 });
  b.pop();
  dials.set(40, 0.62, 0.05);
  O.gauge = V(-1.75, 2.1, -2.65);
  sign(C, 'swim', -0.7, 0.42, nz + 0.012, 1, 0.42);
  /* wet floor, a mop, a bucket, a window seat somebody made out of a cable drum */
  Q.bucket(b, 0.2, 0, -1.78, '#7c8a88');
  b.push().t(0.36, 0, -1.72).ry(-1.2);
  Q.broom(b, 0, 0, 0, 0, 0.16);
  b.pop();
  b.push().t(-0.95, 0, -3.62);
  b.use(woodM(), '#a8865a');
  b.cyl(0, 0, 0, 0.31, 0.31, 0.045, 18);
  b.cyl(0, 0.4, 0, 0.31, 0.31, 0.045, 18);
  b.cyl(0, 0.04, 0, 0.17, 0.17, 0.36, 12, { cap: false });
  b.use(clothM(), '#7a3a34');
  b.cyl(0, 0.445, 0, 0.24, 0.22, 0.05, 16);
  b.solid(0, 0, 0, 0.55, 0.47, 0.55, { nocam: true });
  b.pop();
  Q.mug(b, -1.45, 0.76, nz + 0.0, '#5a7a8a', { full: true });
  hide(w, 0.2, -2.5, -0.4, false, 'behind', { eye: V(0.36, 1.35, -2.1) });
  /* the frame at the end of it, and what it says */
  portal(b, 2.05, '#6a5a4a', 2.5, 1.05);
}
// ---------------------------------------------------------------- the far end: raw concrete, water in it, nobody mops
function east(C: Ctx) {
  const { w, b, O, leds, paper } = C;
  sign(C, 'sMop', 17.86, 1.72, ND, 1, 0.3, { rz: -0.03 });
  sign(C, 'sHall', 16.6, 1.92, SD, -1, 0.62);
  sign(C, 'sHall', -16.7, 1.92, SD, -1, 0.62);
  /* a line on the floor, after which it is somebody else's building */
  b.use(paintM(), '#c8a03a');
  b.box(10.4, 0.003, 0, 0.1, 0.004, 2.62);
  b.use(paintM(), '#b8b4a4');
  for (let i = 0; i < 5; i++) b.box(10.95 + i * 0.02, 0.003, -1 + i * 0.5, 0.36, 0.0035, 0.16);
  /* water finds its way. Somebody keeps emptying the bucket */
  b.use(paintM(), '#5c5b52');
  const r = rng(9);
  for (let i = 0; i < 15; i++) {
    const x = 5.6 + r() * 13.4,
      s = r() < 0.5 ? 1 : -1,
      h = r.r(0.5, 1.9);
    if ((s < 0 && [3, 13, 18.6].some((q) => Math.abs(x - q) < 0.85)) || (s > 0 && [6, 17.9].some((q) => Math.abs(x - q) < 1.2))) continue;
    b.box(x, 3 - h, s * (1.32 - 0.004), r.r(0.03, 0.09), h - 0.08, 0.006);
  }
  b.use(mat(null, { rough: 0.06, metal: 0.1, key: 'puddle' }), '#2a302e');
  for (const [x, z, a, c] of [
    [7.5, -0.72, 0.62, 0.34],
    [8.3, -0.4, 0.3, 0.2],
    [12.0, 0.9, 0.5, 0.26],
    [15.9, -0.55, 0.42, 0.24],
  ])
    b.at(x, 0.004, z, x, () => {
      b.push().s(a, 1, c);
      b.cyl(0, 0, 0, 1, 1, 0.002, 18);
      b.pop();
    });
  Q.bucket(b, 7.42, 0, -0.92, '#7c8a88');
  O.drip = V(7.42, 0.2, -0.92);
  /* chairs for a talk that was called off, drums of something heavy */
  for (let i = 0; i < 6; i++) {
    b.push()
      .t(9.62 + i * 0.075, 0, -1.2 + i * 0.03)
      .rx(-0.12);
    b.use(metalM(), i % 2 ? '#5f6a60' : '#6c756a');
    b.box(0.0, 0.02, 0, 0.4, 0.86, 0.018, { r: 0.006 });
    b.pop();
  }
  w.phys.box(9.8, -1.08, 0.9, 0.36, 0, 0.88, 0, { nocam: true });
  hide(w, 11.2, -0.85, -PI / 2, true, 'behind', { eye: V(11.05, 0.94, -1.0) });
  hide(w, 15.0, 0.85, PI / 2, true, 'behind', { eye: V(15.25, 0.94, 1.02) });
  drum(b, 10.55, 0, -0.95, '#4a6a78');
  drum(b, 10.08, 0, -0.72, '#8a5a30');
  drum(b, 16.35, 0, 0.98, '#4a6a78');
  drum(b, 15.78, 0, 0.96, '#5f6a4a');
  drum(b, 16.05, 0, 0.55, '#8a5a30', 0.29, 0.88);
  b.use(clothM(), '#5a5a48');
  b.box(16.1, 0.885, 0.9, 0.7, 0.05, 0.4, { r: 0.02 });
  /* ---- the lift */
  b.push()
    .t(20.32, 0, 0)
    .ry(-PI / 2);
  b.use(metalM(), '#8a4a34');
  for (const s of [1, -1]) b.box(s * 0.92, 0, 0.03, 0.24, 2.42, 0.07);
  b.box(0, 2.3, 0.03, 2.08, 0.16, 0.07);
  b.use(mat(null, { map: haz(1), rough: 0.6, key: 'haz' }));
  b.pic(0, 2.38, 0.067, 2.0, 0.13);
  paper.pic(b, 'depth', 0, 2.68, 0.03, 0.62);
  /* the reader for the card */
  b.use(darkM(), '#2a2c28');
  b.box(1.18, 1.05, 0.04, 0.13, 0.3, 0.05, { r: 0.008 });
  b.use(darkM(), '#0c0c0b');
  b.box(1.18, 1.13, 0.067, 0.085, 0.01, 0.004);
  leds.put(b, 1.18, 1.3, 0.066, 0.022, 0.022, '#ff4a2a', 3, { g: 10 });
  leds.put(b, 1.18, 1.21, 0.066, 0.04, 0.04, '#ffb03a', 0.9, { g: 10 });
  b.pop();
  O.lift = V(20.0, 1.2, 0);
  O.reader = V(20.2, 1.25, 1.18);
  sign(C, 'sLift', 19.42, 1.72, SD, -1, 0.7);
  /* the cage of it: a box with a lamp, a stool and a mirror for looking brave in */
  const K = metalM();
  b.use(K, '#6a7068');
  bx(b, 20.46, 0, -0.98, 21.95, 2.4, -0.92, false);
  bx(b, 20.46, 0, 0.92, 21.95, 2.4, 0.98, false);
  bx(b, 21.88, 0, -0.98, 21.95, 2.4, 0.98, false);
  bx(b, 20.4, 2.36, -1.0, 21.95, 2.44, 1.0, false);
  b.use(woodM(), '#6a4428');
  for (const s of [1, -1]) b.box(21.2, 0.3, s * 0.905, 1.3, 0.75, 0.02);
  b.box(21.865, 0.3, 0, 0.02, 0.75, 1.6);
  b.use(chromeM(), '#c8a458');
  b.box(21.86, 1.05, 0, 0.03, 0.035, 1.7);
  w.phys.box(21.2, -0.95, 1.6, 0.08, 0, 2.4);
  w.phys.box(21.2, 0.95, 1.6, 0.08, 0, 2.4);
  w.phys.box(21.92, 0, 0.08, 2, 0, 2.4);
  /* two lattice gates that fold to the sides */
  const col = w.phys.box(20.4, 0, 0.12, 1.6, 0, 2.3),
    gs = [1, -1].map((s) =>
      part(w, 20.36, 0.02, s * 0.79, (q) => {
        q.use(metalM(), '#b89a58');
        for (let i = 0; i <= 5; i++) q.box(0, 0, -s * i * 0.156, 0.022, 2.2, 0.012);
        for (let i = 0; i < 5; i++)
          for (let k = 0; k < 6; k++) {
            const a = -s * i * 0.156,
              c = -s * (i + 1) * 0.156,
              y = 0.06 + k * 0.36;
            q.bar(0, y, a, 0, y + 0.34, c, 0.0055, 4);
            q.bar(0, y + 0.34, a, 0, y, c, 0.0055, 4);
          }
      }),
    );
  O.liftGate = mover(w, (k) => gs.forEach((g) => (g.scale.z = 1 - 0.84 * k)), { v: 2.4, col });
  /* where it is. The last floor has no name */
  const hand = part(w, 20.32 - 0.05, 2.68 - 0.146, 0, (q) => {
    q.use(paintM(), '#a82c1c');
    q.prism(
      [
        [-0.012, -0.02],
        [0.012, -0.02],
        [0.002, 0.2],
        [-0.002, 0.2],
      ],
      -0.003,
      0.003,
    );
    q.use(chromeM(), '#c8a458');
    q.push().rx(PI / 2);
    q.cyl(0, -0.006, 0, 0.016, 0.016, 0.016, 10);
    q.pop();
  });
  hand.rotation.y = -PI / 2;
  O.depth = { /** 0 road, 1 here, 2 hall, 3 lake, 4 the one without a name */ at: 1, v: 1 };
  w.ups.push((dt, t) => {
    const d = O.depth;
    d.v += Math.max(-dt * 0.6, Math.min(dt * 0.6, d.at - d.v));
    const m = d.v !== d.at ? 0.03 * Math.sin(t * 31) : 0;
    hand.rotation.set(0, -PI / 2, -(((d.v + 0.5) / 5) * PI - PI / 2) + m, 'YXZ');
  });
  O.liftLamp = w.light(21.1, 2.15, 0, '#ffd8a0', 7, 4.5, { tag: 'lift' });
  {
    const q = new Builder();
    q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd8a0').multiplyScalar(2.6) }));
    q.cyl(21.1, 2.31, 0, 0.13, 0.13, 0.05, 16);
    O.liftLamp.mesh = q.build(w.scene).children as THREE.Mesh[];
  }
  O.d5 = leaf(w, 18.6, 0, -1.4, 0, { w: 0.86, col: '#6f6a58', dir: 1, pane: null, steel: true, kick: '#8a8674', use: true });
}
// ---------------------------------------------------------------- four flights of stairs. s: -1 west, 1 east
function stairs(C: Ctx, s: number) {
  const { w, b, paper } = C,
    K = CON(),
    c = raw('#8f948a'),
    X = (x: number) => s * x,
    B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col = c, solid = true) => {
      b.use(K, col);
      bx(b, X(x0), y0, z0, X(x1), y1, z1, solid);
    };
  /* walls of the well: x counts away from the middle of the house */
  B(18.5, 0, 1.4, 18.65, 3, 4.7);
  B(16.75, -4, 1.48, 17.25, 3, 2.92);
  B(17.25, -4.3, 2.92, 17.4, 0, 4.7);
  const mid = (y0: number, y1: number, a: number, e: number) => B(a, y0, 2.92, e, y1, 3.08);
  mid(-4, 3, 8.48, 15.5);
  mid(-1.7, 3, 15.5, 16.7);
  mid(-4, 3, 16.7, 17.25);
  const out = (y0: number, y1: number, a: number, e: number) => B(a, y0, 4.52, e, y1, 4.68);
  out(-4, 3, 8.48, 9.9);
  out(-1.7, 3, 9.9, 11.1);
  out(-4, 3, 11.1, 15.5);
  out(-1.7, 3, 15.5, 16.7);
  out(-4, 3, 16.7, 18.65);
  B(9.72, -4, 3.08, 9.9, 3, 4.52);
  b.use(boardM(), raw('#8f958a'));
  bx(b, X(8.4), 3, 1.4, X(18.65), 3.15, 4.7);
  /* the way out into the hall, under each of them */
  for (const [a, e] of [
    [9.9, 11.1],
    [15.5, 16.7],
  ]) {
    B(a - 0.16, -4, 4.68, a, -1.6, 6.02);
    B(e, -4, 4.68, e + 0.16, -1.6, 6.02);
    B(a - 0.16, -1.7, 4.5, e + 0.16, -1.5, 6.02);
  }
  /* floors of the landings */
  const f = raw('#8d8a80');
  B(17.25, -0.3, 1.32, 18.65, 0, 4.7, f);
  B(8.4, -0.3, 1.48, 9.3, 0, 2.92, f);
  B(9.72, -4.3, 2.92, 11.1, -4, 6.02, f);
  B(15.5, -4.3, 1.48, 16.75, -4, 6.02, f);
  /* the flights. dir: which way they go down, seen from the middle of the house: -1 inwards */
  const flight = (x0: number, dir: number, z0: number, z1: number) => {
    const n = 22,
      R = 6.2 / n,
      zc = (z0 + z1) / 2,
      W = z1 - z0;
    for (let i = 0; i < n; i++) {
      const x = X(x0 + dir * (i + 0.5) * R),
        y = -((i + 1) * 4) / n + 4 / n;
      if (i === 0) continue;
      b.use(K, raw('#908d82'));
      b.box(x, y - 0.24, zc, R, 0.24, W);
      b.use(metalM(), '#b0a888');
      b.box(X(x0 + dir * i * R) + s * dir * 0.018, y - 0.026, zc, 0.036, 0.03, W - 0.04);
    }
    b.push()
      .t(X(x0 + dir * 3.1), -2, zc)
      .rz(-s * dir * Math.atan2(4, 6.2));
    b.use(K, raw('#7c7a70'));
    b.box(0, -0.4, 0, Math.hypot(4, 6.2), 0.16, W);
    b.pop();
    w.phys.ramp(X(x0 + dir * 3.1), zc, W, 6.2, 0, -4, (s * dir * PI) / 2);
    /* rails on both sides */
    b.use(paintM(), '#d9a82a');
    for (const z of [z0 + 0.07, z1 - 0.07]) {
      b.tube(
        [
          [X(x0 - dir * 0.25), 0.92, z],
          [X(x0), 0.92, z],
          [X(x0 + dir * 6.2), -3.08, z],
          [X(x0 + dir * 6.45), -3.08, z],
        ],
        0.019,
        7,
      );
      for (let i = 0; i < 4; i++) {
        const t = 0.1 + i * 0.27;
        b.bar(X(x0 + dir * 6.2 * t), 0.92 - 4 * t, z, X(x0 + dir * 6.2 * t), 0.84 - 4 * t, z < zc ? z - 0.07 : z + 0.07, 0.009, 5);
      }
    }
  };
  flight(17.3, -1, 3.08, 4.52);
  flight(9.3, 1, 1.48, 2.92);
  /* how far down that is */
  const y = -1.9;
  b.use(paintM(), '#7fb0c0');
  for (const [z, sd] of [
    [4.512, -1],
    [2.928, -1],
  ]) {
    b.box(X(12.9), y, z, 4.6, 0.035, 0.008);
    b.push()
      .t(X(sd === -1 && z > 4 ? 13.6 : 12.6), y + 0.16, z - 0.005)
      .ry(PI);
    paper.pic(b, 'lake', 0, 0, 0, 0.86);
    b.pop();
    b.use(paintM(), '#7fb0c0');
  }
}
// ---------------------------------------------------------------- light. Everything the corridor has hangs on one breaker
function lamps(C: Ctx) {
  const { w, O } = C;
  const l = jars(
    w,
    [
      [-17.9, H, 0],
      [-13, H, 0],
      [-8.4, H, 0.1],
      [-4, H, 0],
    ],
    { c: '#ffd79c', i: 9.5, r: 6.6, tag: 'cor', floor: 0, size: 3.5, bright: 0.2 },
  );
  /* bare concrete drinks light: the same lamps, one size up */
  l.push(
    ...jars(
      w,
      [
        [3.1, H, 0],
        [13, H, 0],
        [18.2, H, 0],
      ],
      { c: '#ffd79c', i: 13, r: 7.4, tag: 'cor', floor: 0, size: 3.8, bright: 0.22 },
    ),
  );
  /* the one that has been reported four times */
  jars(w, [[8.2, H, 0]], { c: '#ffe0b0', i: 12, r: 7, tag: 'cor', fl: 'dying', floor: 0, size: 3.3, bright: 0.18 });
  O.corLamps = l;
  bulkheads(w, [[20.2, 2.84, 1.12, -PI / 2]], { c: '#ff5a3a', i: 4, r: 4.5, tag: 'cor' });
  bulkheads(
    w,
    [
      [-13.2, 0.55, 4.5, PI],
      [-13.4, 0.1, 1.5, 0],
      [13.2, 0.55, 4.5, PI],
      [13.4, 0.1, 1.5, 0],
      /* on the landings, so that from the corridor one can see that there are stairs */
      [-17.95, 2.3, 4.5, PI],
      [17.95, 2.3, 4.5, PI],
    ],
    { c: '#ffc890', i: 8, r: 7, tag: 'stairs' },
  );
  /* the water has a light of its own */
  w.light(-0.7, 1.4, -3.5, '#8fd8d4', 9, 6.5, { tag: 'water', fl: 'pulse', pri: 1.6 });
}
/** which place is where, and what one can see and hear from it */
function rooms(C: Ctx) {
  const { w, plan, O } = C,
    d = O,
    cor = O.corLamps[0];
  plan
    .room('ctl', -9, -7.4, -2, -1.4)
    .room('crew', -18, -7.4, -10.4, -1.4)
    .room('cable', -11.9, -9, -2, -7.4)
    .room('niche', -2, -5.2, 0.6, -1.4)
    .room('office', 0.6, -7.4, 9.2, -1.4)
    .room('duct', 7.4, -9, 12.6, -7.4)
    .room('mess', 11, -7.4, 17.4, -1.4)
    .room('closet', 17.4, -3.3, 20.4, -1.4)
    .room('lift', 20.4, -1.4, 22, 1.4)
    .room('cw', -20.6, -1.4, -9, 1.4)
    .room('cm', -9, -1.4, 2.05, 1.4)
    .room('ce', 2.05, -1.4, 20.4, 1.4)
    .room('gal', -8.4, 1.4, 8.4, 6)
    .room('sw', -18.7, 1.4, -8.4, 6, -5, 3.2)
    .room('se', 8.4, 1.4, 18.7, 6, -5, 3.2)
    .room('hall', -17.4, 5.9, 17.4, 27.4, -5, 12)
    .link('cw', 'cm')
    .link('cm', 'ce')
    .link('cw', 'crew', { d: d.d1 })
    .link('cm', 'ctl', { d: d.d2 })
    .link('ce', 'office', { d: d.d3, pane: true })
    .link('ce', 'mess', { d: d.d4 })
    .link('ce', 'closet', { d: d.d5 })
    .link('ce', 'lift')
    .link('cm', 'niche')
    .link('cm', 'gal', { k: 0.8 })
    .link('ce', 'gal', { k: 0.8 })
    .link('gal', 'hall', { k: 0.32 })
    .link('cw', 'sw')
    .link('ce', 'se')
    .link('gal', 'sw', { k: 0.7, see: false })
    .link('gal', 'se', { k: 0.7, see: false })
    .link('sw', 'hall', { k: 0.8 })
    .link('se', 'hall', { k: 0.8 })
    .link('crew', 'cable', { k: 0.7 })
    .link('cable', 'ctl', { k: 0.7 })
    .link('office', 'duct', {
      d: O.hatch
        ? {
            get a() {
              return O.hatch.k * 1.4;
            },
          }
        : undefined,
      k: 0.7,
    })
    .link('duct', 'mess', { k: 0.7 })
    .hear('niche', 'stream', 0.75, [-0.7, 1.4, -4.4])
    .hear('hall', 'turbine', 0.55, [-4, -2, 15.5])
    .hear('ctl', 'hum', 0.22, [-5.6, 1.4, -7.2])
    .hear('mess', 'fridge', 0.3, [16.9, 0.8, -6.9])
    .hear('office', 'whir', 0.1, [7.4, 0.9, -5.4])
    /* one lamp with shadows for whoever is where */
    .key('cw', [-17.9, 2.86, 0], [-17.2, 0, 0.05], '#ffd9a0', 46, 1.12, 9, { l: cor })
    .key('cw', [-13, 2.86, 0], [-13, 0, 0.1], '#ffd9a0', 46, 1.12, 9, { l: cor })
    .key('cm', [-8.4, 2.86, 0.1], [-8.6, 0, 0.1], '#ffd9a0', 42, 1.12, 9, { l: cor })
    .key('cm', [-4, 2.86, 0], [-4, 0, 0.1], '#ffd9a0', 42, 1.12, 9, { l: cor })
    .key('ce', [3.1, 2.86, 0], [3.1, 0, 0.1], '#ffd9a0', 42, 1.12, 9, { l: cor })
    .key('ce', [13, 2.86, 0], [13, 0, 0.1], '#ffd9a0', 42, 1.12, 9, { l: cor })
    .key('ce', [18.2, 2.86, 0], [18.2, 0, 0.1], '#ffd9a0', 42, 1.12, 9, { l: cor });
  /* 'rooms' still means all of them */
  const set = w.setLights.bind(w);
  w.setLights = (tag, on) => {
    if (tag === 'rooms') for (const t of ['crew', 'ctl', 'mess', 'mop']) set(t, on);
    else set(tag, on);
  };
}
function marks({ w }: Ctx) {
  w.mark('entry', -19.4, 0, PI / 2, 0)
    .mark('locker', -13.2, -3.4, PI, 0)
    .mark('lockerdoor', -13, -0.3, PI, 0)
    .mark('breaker', -4, -3.2, PI, 0)
    .mark('panel', -3.0, -4.4, PI / 2, 0)
    .mark('office', 3.4, -2.6, PI, 0)
    .mark('officedoor', 3, -0.3, PI, 0)
    .mark('ledger', 5.8, -3.6, PI / 2, 0)
    .mark('gallery', 0, 3.2, 0, 0)
    .mark('galL', -6, 3, 0, 0)
    .mark('galR', 6, 3, 0, 0)
    .mark('stores', 13.4, -3.2, PI, 0)
    .mark('lift', 19.2, 0, PI / 2, 0)
    .mark('pA', -16, 0, PI / 2, 0)
    .mark('pB', -1, 0, PI / 2, 0)
    .mark('pC', 17.5, 0, -PI / 2, 0)
    .mark('pD', 8.5, 0, -PI / 2, 0)
    .mark('gA', -6.6, 3.3, PI / 2, 0)
    .mark('gB', 6.6, 3.3, -PI / 2, 0)
    .mark('hardhat', 4.6, 2.15, PI, 0)
    .mark('loon', -5.95, -2.55, -2.63, 0)
    /* new */
    .mark('clockin', -19.1, -0.55, PI, 0)
    .mark('niche', -0.75, -2.5, PI, 0)
    .mark('stile', 0.55, 0.2, PI / 2, 0.6)
    .mark('stairW', -17.9, 0.6, 0, 0)
    .mark('stairE', 17.9, 0.6, 0, 0)
    .mark('liftin', 21.1, 0, -PI / 2, 0)
    .mark('hA', -8, 9.2, PI / 2, -4)
    .mark('hB', 8, 9.2, -PI / 2, -4)
    .mark('hC', 8, 22, -PI / 2, -4)
    .mark('hD', -7.9, 21.3, PI / 2, -4);
}

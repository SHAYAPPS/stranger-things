// Footsteps: what somebody wears on what they walk on. A step is a heel, a ball of a foot a moment later, what lies on the ground, and what the floor
// itself has to say about it.
import type { Node_, Syn } from './syn';
import type { Fx } from './fx';

export type Floor =
  | 'wood'
  | 'planks'
  | 'stairs'
  | 'tile'
  | 'lino'
  | 'concrete'
  | 'stone'
  | 'road'
  | 'gravel'
  | 'sand'
  | 'grass'
  | 'leaves'
  | 'mud'
  | 'wet'
  | 'water'
  | 'silt'
  | 'carpet'
  | 'metal';
export type Shoe = 'sneaker' | 'boot' | 'shoe' | 'heels' | 'socks' | 'bare' | 'wet' | 'paws' | 'cane';
/** [how hard the sole is, how heavy the step, how much of the ground comes through] */
const SHOE: Record<Shoe, [number, number, number]> = {
  sneaker: [0.35, 0.9, 1],
  boot: [0.62, 1.25, 1.1],
  shoe: [0.9, 1, 0.95],
  heels: [1.25, 0.8, 0.8],
  socks: [0.04, 0.55, 0.45],
  bare: [0.12, 0.7, 0.7],
  wet: [0.3, 1, 1],
  paws: [0.1, 0.4, 0.7],
  cane: [0.8, 0.95, 0.95],
};
type Step = (
  S: Syn,
  d: Node_,
  t: number,
  k: { h: number; m: number; g: number; run: number; r: number; R: () => number; shoe: Shoe; odd: boolean },
) => void;
/** a floor that bends a little: heel, ball, and the space under it */
const boards =
  (f: number, deep: number, creak: number): Step =>
  (S, d, t, { h, m, r, R, run }) => {
    const b = 0.085 - 0.035 * run;
    S.knock(d, t, 'hollow', f * r, 0.75 * m);
    S.knock(d, t, 'wood', f * 2.7 * r, 0.2 + 0.6 * h);
    S.knock(d, t + b, 'hollow', f * 1.22 * r, 0.3 * m);
    S.knock(d, t + b, 'wood', f * 3.3 * r, 0.06 + 0.3 * h);
    S.nz(d, t, 0.05, 0.26 * m, { k: 'pink', f: 900, q: 0.6 });
    if (deep) S.osc(d, t, deep * r, 0.16, 0.3 * m, { to: deep * 0.6 });
    if (R() < creak * (1 - 0.5 * run))
      S.rub(
        d,
        t + 0.03,
        [
          [0, 34 + 20 * R()],
          [0.16, 58 + 30 * R()],
          [0.26, 40],
        ],
        0.09,
        {
          body: [
            [560, 7, 1],
            [1280, 8, 0.7],
          ],
          jit: 0.2,
        },
      );
  };
/** a floor that does not give way */
const hard =
  (stuff: 'stone' | 'plastic', f: number, v: number, grit: number): Step =>
  (S, d, t, { h, m, g, r, R, run, shoe }) => {
    const b = 0.09 - 0.04 * run;
    S.knock(d, t, 'soft', 170 * r, 0.24 * m);
    S.knock(d, t, stuff, f * r, v * (0.5 + 1.5 * h));
    S.knock(d, t + b, 'soft', 215 * r, 0.1 * m);
    S.knock(d, t + b, stuff, f * 1.24 * r, v * (0.16 + 0.8 * h));
    /* the sole lets go of the floor again */
    S.nz(d, t + b * 0.5, 0.08, 0.2 * g, { f: 2300 * r, to: 3100 * r, q: 0.6, a: 0.025 });
    if (grit) S.spikes(d, t, 0.13, Math.round(grit * g), 0.5, { f: 3100 * r, q: 0.8, ms: 4 });
    /* rubber on something smooth */
    if (!grit && shoe === 'sneaker' && R() < 0.05 + 0.08 * run)
      S.rub(
        d,
        t + b,
        [
          [0, 700 + 400 * R()],
          [0.07, 980 + 300 * R()],
        ],
        0.05,
        {
          body: [
            [1500, 5, 1],
            [2700, 6, 0.6],
          ],
        },
      );
  };
/** something that lies about and gives way: `n` grains for the heel and as many for the ball */
const loose =
  (n: number, f: number, ms: number, v: number, under: number): Step =>
  (S, d, t, { m, g, r, run }) => {
    const b = 0.11 - 0.04 * run;
    S.knock(d, t, 'soft', under * r, 0.3 * m);
    S.spikes(d, t, 0.1, Math.round(n * g), (u) => v * (1.2 - 0.6 * u), { f: f * r, q: 0.75, ms });
    S.spikes(d, t + b, 0.12, Math.round(n * 0.8 * g), (u) => v * 0.8 * (1 - 0.6 * u), { f: f * 1.25 * r, q: 0.75, ms });
  };
export const FLOORS: Record<Floor, Step> = {
  /* boards in a house: there is a cellar under them */
  wood: boards(145, 0, 0.045),
  /* a pier, a porch: air and water under them, and gaps between */
  planks: (S, d, t, k) => {
    boards(108, 62, 0.07)(S, d, t, k);
    if (k.R() < 0.3) S.knock(d, t + 0.05 + 0.04 * k.R(), 'wood', 310 * k.r, 0.16);
  },
  stairs: (S, d, t, k) => boards(k.odd ? 122 : 134, 74, 0.09)(S, d, t, k),
  tile: hard('stone', 1500, 0.55, 0),
  lino: hard('plastic', 520, 0.5, 0),
  concrete: hard('stone', 700, 0.42, 3),
  /* a church, a cellar from before the war */
  stone: hard('stone', 1020, 0.55, 1),
  road: hard('stone', 560, 0.34, 7),
  gravel: loose(20, 2300, 9, 0.75, 95),
  sand: (S, d, t, { m, g, r }) => {
    S.knock(d, t, 'soft', 95 * r, 0.2 * m);
    S.nz(d, t, 0.2, 0.6 * g, { k: 'pink', f: 1500 * r, to: 900, q: 0.5, a: 0.04 });
    S.spikes(d, t + 0.02, 0.17, 26, 0.16, { f: 4300, q: 0.7, ms: 3 });
  },
  grass: (S, d, t, { m, g, r, run }) => {
    S.knock(d, t, 'soft', 105 * r, 0.2 * m);
    S.nz(d, t, 0.13, 0.34 * g, { f: 3300 * r, to: 2100, q: 0.5, a: 0.03 });
    S.spikes(d, t + 0.02, 0.16 - 0.05 * run, 16, 0.4 * g, { f: 3700 * r, q: 0.6, ms: 9 });
  },
  leaves: (S, d, t, k) => {
    loose(24, 3300, 13, 0.6, 95)(S, d, t, k);
    S.nz(d, t, 0.2, 0.16 * k.g, { f: 2600 * k.r, to: 4200, q: 0.5, a: 0.05 });
    if (k.R() < 0.12) S.knock(d, t + 0.03, 'wood', 1300, 0.3);
  },
  mud: (S, d, t, { m, g, r, run }) => {
    S.knock(d, t, 'soft', 88 * r, 0.4 * m);
    S.nz(d, t, 0.07, 0.4 * g, { k: 'pink', f: 700 * r, q: 0.7, a: 0.01 });
    /* and it wants to keep the shoe */
    const q = t + 0.17 - 0.06 * run;
    S.nz(d, q, 0.13, 0.42 * g, { k: 'pink', f: 380 * r, to: 1500 * r, q: 2.2, a: 0.07 });
    S.bub(d, q + 0.1, 300 * r, 0.12, 0.05);
  },
  /* a street after the rain */
  wet: (S, d, t, k) => {
    hard('stone', 560, 0.3, 2)(S, d, t, k);
    S.nz(d, t, 0.09, 0.34 * k.g, { f: 1900 * k.r, to: 3200, q: 0.6, a: 0.006 });
    S.spikes(d, t + 0.04, 0.16, 12, 0.3 * k.g, { f: 4200, q: 1, ms: 5 });
  },
  water: (S, d, t, { m, r, R, run }) => {
    S.nz(d, t, 0.3, 0.6 * m, { k: 'pink', f: 560 * r, to: 1700, q: 0.6, a: 0.02 });
    S.nz(d, t + 0.05, 0.24, 0.12 + 0.12 * run, { f: 3300, q: 0.7, a: 0.03 });
    for (let i = 0; i < 3; i++) S.bub(d, t + 0.08 + 0.2 * R(), (380 + 700 * R()) * r, 0.12, 0.06);
  },
  /* the bottom of the lake: it goes up like smoke and comes down again when you are gone */
  silt: (S, d, t, { m, r, R }) => {
    S.osc(d, t, 66 * r, 0.22, 0.55 * m, { to: 38 });
    S.nz(d, t, 0.42, 0.5, { k: 'pink', ty: 'lowpass', f: 760 * r, to: 420, q: 0.7, a: 0.05 });
    if (R() < 0.35) S.bub(d, t + 0.1 + 0.2 * R(), (260 + 260 * R()) * r, 0.12, 0.09);
  },
  carpet: (S, d, t, { h, m, g, r, run }) => {
    S.knock(d, t, 'soft', 120 * r, 0.75 * m);
    S.knock(d, t + 0.09 - 0.04 * run, 'soft', 160 * r, 0.3 * m);
    S.nz(d, t, 0.1, 0.2 * g + 0.05 * h, { k: 'pink', f: 760, q: 0.6, a: 0.02 });
  },
  /* a grating over nothing */
  metal: (S, d, t, { h, m, r, R, run }) => {
    const b = 0.09 - 0.04 * run;
    S.knock(d, t, 'iron', 215 * r, 0.42 * m, { cut: 0.16 });
    S.knock(d, t, 'steel', 640 * r, 0.1 + 0.24 * h, { cut: 0.2 });
    S.knock(d, t + b, 'iron', 262 * r, 0.2 * m, { cut: 0.1 });
    S.knock(d, t, 'soft', 130 * r, 0.4 * m);
    if (R() < 0.4) S.knock(d, t + 0.03 + 0.04 * R(), 'steel', 1500 + 700 * R(), 0.06, { cut: 0.04 });
  },
};
/** names that mean one of the above */
const SAME: Record<string, Floor> = {
  asphalt: 'road',
  street: 'road',
  pavement: 'concrete',
  earth: 'mud',
  dirt: 'mud',
  rug: 'carpet',
  brick: 'stone',
  floor: 'wood',
  parquet: 'wood',
  snow: 'sand',
  marsh: 'mud',
  puddle: 'water',
  ladder: 'metal',
  pier: 'planks',
  porch: 'planks',
};
export const floorOf = (n: string): Floor => (FLOORS[n as Floor] ? (n as Floor) : (SAME[n] ?? 'road'));
/** one step. `run` 0 is a walk, 1 as fast as they can; `size` 1 a grown-up, 0.8 a child */
export function step(S: Syn, d: Node_, t: number, floor: Floor, shoe: Shoe, run: number, size: number, odd: boolean) {
  const R = S.r,
    [h, m, g] = SHOE[shoe] ?? SHOE.sneaker,
    /* the left foot is not the right foot, and no two steps are the same */
    r = (odd ? 1.03 : 0.97) * (0.93 + 0.14 * R()) * Math.pow(size, -0.5),
    k = { h: h * (0.8 + 0.4 * R()), m: m * size * (0.85 + 0.3 * R()) * (1 + 0.15 * run), g, run, r, R, shoe, odd };
  FLOORS[floor](S, d, t, k);
  const bare = floor === 'water' || floor === 'silt';
  if (bare) return;
  switch (shoe) {
    case 'wet':
      S.nz(d, t + 0.02, 0.09, 0.3, { k: 'pink', f: 640 * r, to: 1500 * r, q: 1.8, a: 0.03 });
      S.nz(d, t + 0.15, 0.08, 0.16, { k: 'pink', f: 1300 * r, to: 600 * r, q: 2, a: 0.03 });
      if (R() < 0.5) S.bub(d, t + 0.13, (420 + 200 * R()) * r, 0.1, 0.05);
      break;
    case 'socks':
      S.nz(d, t, 0.1, 0.07, { k: 'pink', f: 1500, q: 0.6, a: 0.03 });
      break;
    case 'bare':
      S.nz(d, t, 0.035, 0.24, { k: 'pink', f: 950 * r, q: 0.8 });
      S.knock(d, t, 'card', 420 * r, 0.16);
      break;
    case 'paws':
      if (floor !== 'carpet' && floor !== 'grass' && floor !== 'mud' && floor !== 'sand')
        for (const q of [0.004, 0.02]) S.knock(d, t + q + 0.01 * R(), 'plastic', 2300 + 900 * R(), 0.13);
      break;
    case 'heels':
      if (h) S.knock(d, t, 'plastic', 1750 * r, floor === 'carpet' || floor === 'grass' ? 0.02 : 0.24);
      break;
    case 'boot':
      if (R() < 0.35) S.nz(d, t + 0.05, 0.09, 0.05, { f: 1500, q: 2, a: 0.03 });
      break;
    case 'cane':
      if (odd) S.knock(d, t + 0.16, floor === 'carpet' || floor === 'grass' ? 'soft' : 'wood', 620 * r, 0.4);
      break;
  }
}
/** for the test: a step of every kind as if it were an effect */
export const asFx = (f: Floor, s: Shoe): Fx => [-34, 0, (S, d, t) => step(S, d, t, f, s, 0, 1, false)];

// The eight machines of the Quarter Moon: what they are built of, what stands on top of them, and what is on the glass.
// Place, light and prompt height of every machine are the same as they have always been: episode six wakes them one after the other in the dark.
import * as THREE from 'three';
import type { LightDef, World } from '../../../core/world';
import * as ARCADE from '../../../play/arcade';
import { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import { canvasTex } from '../../../gfx/textures';
import { F, fit } from '../../../kit/signs';
import { E } from '../../../core/engine';
import { canvas, PI, rng } from '../../../core/util';
import { hoop, M, woken, type G, type Sheet } from '../common-b';
/** one machine, for scenes: `l` its light (screen and sign follow it), `p` where the prompt is, `n` its name */
export interface Cab {
  l: LightDef;
  p: THREE.Vector3;
  n: string;
  id: string;
  /** the middle of the glass and the way it looks */
  glass: { p: THREE.Vector3; n: THREE.Vector3 };
  /** what is on the glass */
  screen: THREE.Texture;
}
interface Kind {
  id: string;
  n: string;
  /** what it throws on the carpet */
  c: string;
  /** the wood, the edge, the panel with the stick and its stripe, the ball on the stick, the caps of the buttons */
  wood: string;
  edge: string;
  panel: string;
  stripe: string;
  ball: string;
  cap: string[];
  /** is the picture taller than wide? */
  up: boolean;
  shape: 'plain' | 'round' | 'sharp' | 'letter' | 'old';
}
/** in the order they stand: four on the left from the door on, four on the right */
export const KINDS: Kind[] = [
  {
    id: 'mothrun',
    n: 'Moth Run',
    c: '#ffc25a',
    wood: '#16203a',
    edge: '#d8953a',
    panel: '#182642',
    stripe: '#e9a83f',
    ball: '#c8432c',
    cap: ['#f4c04a'],
    up: true,
    shape: 'plain',
  },
  {
    id: 'muskiepatrol',
    n: 'Muskie Patrol',
    c: '#5ad8a0',
    wood: '#1c3a34',
    edge: '#e0b050',
    panel: '#22474a',
    stripe: '#f0c070',
    ball: '#d8703c',
    cap: ['#3f74cc'],
    up: false,
    shape: 'sharp',
  },
  {
    id: 'coppercage',
    n: 'Copper Cage',
    c: '#ff8a4a',
    wood: '#38221f',
    edge: '#58b894',
    panel: '#4c2c22',
    stripe: '#d8783a',
    ball: '#e8a050',
    cap: ['#58b894'],
    up: true,
    shape: 'sharp',
  },
  {
    id: 'nightmail',
    n: 'Rural Route',
    c: '#7a9cff',
    wood: '#22305a',
    edge: '#c93a36',
    panel: '#24376a',
    stripe: '#f6f1e2',
    ball: '#f0a040',
    cap: ['#d8403c'],
    up: false,
    shape: 'letter',
  },
  {
    id: 'loonlake',
    n: 'Loon Dive',
    c: '#58d8e8',
    wood: '#5a3c26',
    edge: '#cfe0da',
    panel: '#0f3a48',
    stripe: '#7cc4c8',
    ball: '#101418',
    cap: ['#e8efe8'],
    up: true,
    shape: 'round',
  },
  {
    id: 'sawmill',
    n: 'Saw Mill',
    c: '#ff6a4a',
    wood: '#6a3424',
    edge: '#f0b24a',
    panel: '#7a3a26',
    stripe: '#f0b24a',
    ball: '#f4cf8e',
    cap: ['#c8402e', '#3f8a4c'],
    up: false,
    shape: 'plain',
  },
  {
    id: 'rustbelt',
    n: 'Rust Belt',
    c: '#ffb878',
    wood: '#3a1d1a',
    edge: '#d9803a',
    panel: '#54271e',
    stripe: '#f2b659',
    ball: '#263248',
    cap: ['#e8d05c'],
    up: false,
    shape: 'sharp',
  },
  {
    id: 'starpike',
    n: 'Star Pike',
    c: '#a88aff',
    wood: '#1b1c2a',
    edge: '#6a6c80',
    panel: '#20223a',
    stripe: '#5a60a0',
    ball: '#3a3c50',
    cap: ['#9a9ab0'],
    up: false,
    shape: 'old',
  },
];
type P2 = [z: number, y: number];
/** where the pieces of a machine are, seen from the side: +z is where you stand */
interface Cut {
  /** outline of the two sides, from the back foot round to the back again */
  side: P2[];
  /** under the shelf with the stick, its lip, its top edge, the foot of the glass, the head of the glass */
  shelf: [P2, P2, P2, P2];
  head: P2;
  /** the lit sign: lower and upper edge */
  sign: [P2, P2];
  roof: P2[];
}
const arc = (cz: number, cy: number, rz: number, ry: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cz + Math.cos(a) * rz, cy + Math.sin(a) * ry];
  });
const CUT: Record<Kind['shape'], Cut> = {
  plain: {
    side: [
      [-0.42, 0],
      [0.33, 0],
      [0.33, 0.74],
      [0.47, 0.88],
      [0.47, 0.99],
      [0.24, 1.1],
      [0.14, 1.62],
      [0.36, 1.8],
      [0.32, 2.02],
      [-0.42, 2.02],
    ],
    shelf: [
      [0.31, 0.72],
      [0.455, 0.87],
      [0.455, 0.965],
      [0.2, 1.06],
    ],
    head: [0.085, 1.62],
    sign: [
      [0.335, 1.815],
      [0.3, 1.99],
    ],
    roof: [
      [0.3, 2.005],
      [-0.42, 2.005],
    ],
  },
  /* fake walnut and no corners: the first one Dot ever bought */
  round: {
    side: [
      [-0.42, 0],
      [0.28, 0],
      ...arc(0.28, 0.14, 0.06, 0.14, -PI / 2, 0, 3),
      [0.34, 0.7],
      ...arc(0.4, 0.9, 0.085, 0.1, -PI / 2, PI / 2, 5),
      [0.27, 1.07],
      ...arc(0.44, 1.38, 0.3, 0.3, PI * 1.28, PI * 0.72, 6),
      [0.36, 1.77],
      ...arc(-0.02, 1.76, 0.385, 0.3, 0, PI / 2, 6),
      ...arc(-0.02, 1.76, 0.4, 0.3, PI / 2, PI, 5),
    ],
    shelf: [
      [0.32, 0.72],
      [0.46, 0.85],
      [0.46, 0.95],
      [0.2, 1.06],
    ],
    head: [0.085, 1.61],
    sign: [
      [0.33, 1.8],
      [0.25, 1.955],
    ],
    roof: [[0.25, 1.96], ...arc(-0.02, 1.745, 0.36, 0.3, 0.9, PI / 2, 3), ...arc(-0.02, 1.745, 0.385, 0.3, PI / 2, PI, 5)],
  },
  /* cut with a ruler by somebody in a hurry */
  sharp: {
    side: [
      [-0.42, 0],
      [0.24, 0],
      [0.38, 0.62],
      [0.49, 0.92],
      [0.46, 1.0],
      [0.23, 1.09],
      [0.1, 1.66],
      [0.44, 1.83],
      [0.38, 2.04],
      [-0.2, 2.12],
      [-0.42, 1.94],
    ],
    shelf: [
      [0.35, 0.6],
      [0.472, 0.905],
      [0.448, 0.975],
      [0.2, 1.06],
    ],
    head: [0.085, 1.62],
    sign: [
      [0.41, 1.835],
      [0.36, 2.01],
    ],
    roof: [
      [0.36, 2.025],
      [-0.2, 2.102],
      [-0.42, 1.92],
    ],
  },
  /* the top half is a mailbox */
  letter: {
    side: [
      [-0.42, 0],
      [0.32, 0],
      [0.32, 0.76],
      [0.46, 0.88],
      [0.46, 0.99],
      [0.23, 1.09],
      [0.14, 1.6],
      [0.3, 1.66],
      [-0.42, 1.66],
    ],
    shelf: [
      [0.3, 0.74],
      [0.445, 0.87],
      [0.445, 0.965],
      [0.2, 1.06],
    ],
    head: [0.085, 1.61],
    sign: [
      [0.401, 1.7],
      [0.401, 1.86],
    ],
    roof: [
      [0.3, 1.66],
      [-0.42, 1.66],
    ],
  },
  /* taller, older, with cheeks beside the glass so that nobody sees how you are doing */
  old: {
    side: [
      [-0.42, 0],
      [0.36, 0],
      [0.36, 0.8],
      [0.48, 0.86],
      [0.48, 0.98],
      [0.4, 1.06],
      [0.4, 1.95],
      [0.28, 2.1],
      [-0.42, 2.1],
    ],
    shelf: [
      [0.34, 0.78],
      [0.465, 0.85],
      [0.465, 0.96],
      [0.2, 1.06],
    ],
    head: [0.085, 1.62],
    sign: [
      [0.37, 1.76],
      [0.37, 1.95],
    ],
    roof: [
      [0.37, 1.965],
      [0.27, 2.085],
      [-0.42, 2.085],
    ],
  },
};
const HW = 0.38,
  T = 0.022;
/** an outline with a picture on it, standing in the plane x = `x` and seen from the side `s` */
function plate(b: Builder, S: Sheet, cell: string, pts: P2[], x: number, s: number) {
  const [u0, v0, u1, v1] = S.uv(cell),
    ids: number[] = [];
  b.use(S.m);
  for (const [z, y] of pts) {
    /* the pictures are painted with the front on the right hand; the other side sees them in a mirror, as they were printed */
    const k = (z + 0.45) / 0.95;
    ids.push(b.v(x, y, z, s, 0, 0, u0 + (u1 - u0) * k, v0 + (v1 - v0) * Math.min(1, y / 2.12)));
  }
  const c = pts.map(([z, y]) => new THREE.Vector2(z, y));
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(c, [])) {
    const a = pts[i],
      q = pts[j],
      r = pts[k],
      ccw = (q[0] - a[0]) * (r[1] - a[1]) - (q[1] - a[1]) * (r[0] - a[0]) > 0;
    /* seen from +x the z axis runs to the left */
    if (ccw === s < 0) b.tri(ids[i], ids[j], ids[k]);
    else b.tri(ids[i], ids[k], ids[j]);
  }
}
/** a strip from one point of the side to the next, across the whole machine */
function strip(b: Builder, a: P2, c: P2, w = HW - T, uv?: number[]) {
  b.quad([-w, a[1], a[0]], [w, a[1], a[0]], [w, c[1], c[0]], [-w, c[1], c[0]], uv as any);
}
/** the wood, the stick, the coin door. You stand at +z */
function body(b: Builder, S: Sheet, k: Kind, i: number) {
  const C = CUT[k.shape],
    r = rng(i * 31 + 5),
    [f0, f1, f2, f3] = C.shelf;
  for (const s of [1, -1]) {
    plate(b, S, 'side' + i, C.side, s * HW, s);
    b.use(M.dark(), k.wood);
    b.push().ry(-PI / 2);
    b.prism(
      C.side.map(([z, y]) => [z, y]),
      s > 0 ? -HW + 0.0008 : HW - T,
      s > 0 ? -HW + T : HW - 0.0008,
    );
    b.pop();
    /* the plastic edge, coming off where shoes get at it */
    b.use(M.paint(), k.edge);
    const n = C.side.length;
    for (let q = 1; q < n; q++) {
      const [z0, y0] = C.side[q],
        [z1, y1] = C.side[(q + 1) % n];
      if (q === n - 1 || (z0 < -0.41 && z1 < -0.41)) continue;
      const l = Math.hypot(z1 - z0, y1 - y0) || 1,
        nz = ((y1 - y0) / l) * 0.0035,
        ny = (-(z1 - z0) / l) * 0.0035;
      const x0 = s * (HW + 0.0015),
        x1 = s * (HW - T - 0.001),
        L = Math.min(x0, x1),
        R = Math.max(x0, x1);
      b.quad([L, y0 + ny, z0 + nz], [R, y0 + ny, z0 + nz], [R, y1 + ny, z1 + nz], [L, y1 + ny, z1 + nz]);
    }
  }
  /* front: kick board, then the steel door with the slots */
  const foot = C.side[1][0] - 0.02;
  b.use(M.dark(), k.wood);
  strip(b, [foot, 0.02], [f0[0] - 0.01, f0[1]]);
  strip(b, f0, f1);
  const lean = Math.atan2(f0[0] - 0.01 - foot, f0[1]);
  b.push().t(0, 0.02, foot).rx(lean);
  b.use(M.dark(), '#1a1a1e');
  b.box(0, 0.0, 0.004, 0.7, 0.09, 0.012);
  b.use(M.dark(), '#33343a');
  b.box(0, 0.2, 0.006, 0.34, 0.36, 0.02, { r: 0.008 });
  b.use(M.dark(), '#15151a');
  b.box(0, 0.215, 0.018, 0.29, 0.12, 0.006);
  for (const s of [1, -1]) {
    b.box(s * 0.075, 0.37, 0.018, 0.1, 0.15, 0.006);
    b.use(M.chrome(), '#c8c8c4');
    b.box(s * 0.075, 0.44, 0.026, 0.026, 0.05, 0.006, { r: 0.002 });
    b.use(M.dark(), '#0a0a0c');
    b.box(s * 0.075, 0.45, 0.0295, 0.004, 0.03, 0.002);
  }
  b.use(M.chrome(), '#a8a8a4');
  b.cyl(0.13, 0.36, 0.02, 0.012, 0.012, 0, 8);
  b.pop();
  /* the shelf: a stripe, a stick, a button or two */
  const sl = Math.atan2(f3[1] - f2[1], f2[0] - f3[0]);
  b.use(M.dark(), k.panel);
  strip(b, f1, f2);
  strip(b, f2, f3);
  const top = (x: number, d: number, f: () => void) => {
    b.push()
      .t(x, f2[1] + (f3[1] - f2[1]) * d, f2[0] + (f3[0] - f2[0]) * d)
      .rx(sl);
    f();
    b.pop();
  };
  top(0, 0.5, () => {
    b.use(M.paint(), k.stripe);
    b.box(0, 0.001, 0.098, 0.7, 0.002, 0.012);
    b.box(0, 0.001, 0.082, 0.7, 0.002, 0.004);
    /* the two buttons for one and for two, and the dark patch where hands lie */
    for (const x of [0.26, 0.31]) b.cyl(x, 0, -0.07, 0.011, 0.011, 0.007, 10);
    b.use(M.matte(), '#0c0c10');
    b.cyl(-0.17, 0.0012, 0.02, 0.06, 0.06, 0, 16);
  });
  top(-0.17, 0.43, () => {
    b.use(M.chrome(), '#d0d0cc');
    b.cyl(0, 0, 0, 0.03, 0.026, 0.006, 14);
    if (k.id === 'coppercage') {
      /* the stick came off */
      b.use(M.matte(), '#050507');
      b.cyl(0, 0.0062, 0, 0.018, 0.018, 0, 12);
      S.pic(
        (b
          .push()
          .t(0.0, 0.009, 0.005)
          .rx(-PI / 2)
          .rz(0.2),
        b),
        'stick',
        0,
        0,
        0,
        0.1,
      );
      b.pop();
      return;
    }
    b.cyl(0, 0, 0, 0.007, 0.006, 0.075, 8);
    b.use(M.shiny(), k.ball);
    b.sphere(0, 0.086, 0, 0.021, 0.021, 0.021, 12, 8);
  });
  k.cap.forEach((c, q) =>
    top(0.1 + q * 0.09, 0.4 + q * 0.12, () => {
      b.use(M.dark(), '#101014');
      b.cyl(0, 0, 0, 0.022, 0.021, 0.006, 14);
      b.use(M.shiny(), c);
      b.cyl(0, 0.006, 0, 0.0155, 0.0145, 0.006, 14);
    }),
  );
  /* round the glass: black board, and the card with the rules that nobody reads */
  const h = C.head;
  b.use(M.matte(), '#0b0b10');
  strip(b, f3, h);
  strip(b, h, C.sign[0]);
  const tilt = Math.atan2(f3[0] - h[0], h[1] - f3[1]);
  b.push()
    .t(0, (f3[1] + h[1]) / 2, (f3[0] + h[0]) / 2)
    .rx(-tilt);
  S.pic(b, 'how' + i, k.up ? -0.283 : 0, k.up ? 0.02 : -0.246, 0.003, k.up ? 0.12 : 0.3, k.up ? 0.26 : 0.046);
  if (k.up) S.pic(b, 'how' + i, 0.283, 0.02, 0.003, 0.12, 0.26);
  b.pop();
  /* where the noise comes out */
  b.push()
    .t(0, (h[1] + C.sign[0][1]) / 2, (h[0] + C.sign[0][0]) / 2)
    .rx(Math.atan2(C.sign[0][0] - h[0], C.sign[0][1] - h[1]));
  b.use(M.dark(), '#26262c');
  for (let q = -3; q <= 3; q++) b.box(q * 0.026, -0.05, 0.002, 0.01, 0.1, 0.004);
  b.pop();
  if (k.shape === 'letter') box(b, S, k);
  else {
    b.use(M.dark(), k.wood);
    for (let q = 0; q < C.roof.length - 1; q++) strip(b, C.roof[q], C.roof[q + 1]);
    b.use(M.chrome(), '#b0aca0');
    for (const e of C.sign) b.bar(-HW + T, e[1], e[0] + 0.004, HW - T, e[1], e[0] + 0.004, 0.006, 5);
  }
  crown(b, S, k, C, r);
}
/** Rural Route wears a mailbox */
function box(b: Builder, S: Sheet, k: Kind) {
  const R = HW - 0.01,
    y0 = 1.66,
    z1 = 0.36;
  b.use(M.dark(), '#8c979c');
  b.surf(
    16,
    1,
    (u, v) => {
      const a = u * PI;
      return [Math.cos(a) * R, y0 + Math.sin(a) * R, z1 - v * 0.78];
    },
    { flip: true },
  );
  /* the back, for whoever looks behind it */
  const half = (z: number, r: number, f: 1 | -1) => {
    const n = 18,
      c = b.v(0, y0 + 0.15, z, 0, 0, f, 0, 0),
      ids: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * PI;
      ids.push(b.v(Math.cos(a) * r, y0 + Math.sin(a) * r, z, 0, 0, f, 0, 0));
    }
    for (let i = 0; i < n; i++) f > 0 ? b.tri(c, ids[i], ids[i + 1]) : b.tri(c, ids[i + 1], ids[i]);
    f > 0 ? b.tri(c, ids[n], ids[0]) : b.tri(c, ids[0], ids[n]);
  };
  half(z1 - 0.78, R, -1);
  /* the little door that lets down, and the sign on it */
  b.use(M.dark(), '#a4aeb2');
  half(z1 + 0.018, R + 0.012, 1);
  b.surf(
    18,
    1,
    (u, v) => {
      const a = u * PI;
      return [Math.cos(a) * (R + 0.012), y0 + Math.sin(a) * (R + 0.012), z1 + 0.018 - v * 0.04];
    },
    { flip: true },
  );
  b.use(M.dark(), k.edge);
  b.box(0, 1.686, z1 + 0.026, 0.73, 0.188, 0.026, { r: 0.006 });
  b.use(M.chrome(), '#d8d8d4');
  b.box(0, y0 + R - 0.035, z1 + 0.018, 0.05, 0.03, 0.02, { r: 0.006 });
  S.pic(b, 'boxno', 0, y0 + 0.268, z1 + 0.021, 0.3);
  /* the flag is up: there is mail */
  b.use(M.paint(), k.edge);
  b.push().t(R + 0.012, y0 + 0.12, 0.2);
  b.box(0, 0, 0, 0.012, 0.3, 0.03);
  b.box(0, 0.22, -0.045, 0.012, 0.09, 0.12);
  b.use(M.chrome(), '#d8d8d4');
  b.sphere(0.008, 0.015, 0, 0.012, 0.012, 0.012, 8, 5);
  b.pop();
}
/** what stands on top. Every machine has something, and none of it was in the catalog */
function crown(b: Builder, S: Sheet, k: Kind, C: Cut, r: ReturnType<typeof rng>) {
  const y = Math.max(...C.side.map((p) => p[1]));
  if (k.id === 'mothrun') {
    /* a bulb on a bracket, for the paper moths on their wires */
    b.use(M.dark(), '#2a2c30');
    b.bar(0, y, 0.05, 0, y + 0.12, 0.05, 0.012);
    b.cyl(0, y + 0.1, 0.05, 0.026, 0.022, 0.05, 10);
    b.use(M.shiny(), '#f6e6b4');
    b.sphere(0, y + 0.2, 0.05, 0.046, 0.056, 0.046, 10, 8);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + r.r(-0.2, 0.2),
        q = r.r(0.16, 0.3),
        p = [Math.sin(a) * q, y + 0.1 + r.r(0.02, 0.24), 0.05 + Math.cos(a) * q * 0.7];
      b.use(M.chrome(), '#9a9a94');
      b.bar(0, y + 0.01, 0.05, p[0], p[1], p[2], 0.0013, 3);
      b.push().t(p[0], p[1], p[2]).ry(a).rx(r.r(-0.6, 0.2));
      /* folded out of wrapping paper: a big wing and a small one on each side */
      b.use(M.cloth(), i % 3 ? '#e2bd80' : '#c99a5c');
      for (const s of [1, -1]) {
        const v = (x: number, yy: number, z: number, nz: number) => b.v(s * x, yy, z, 0, 0, nz, 0, 0);
        for (const nz of [1, -1]) {
          const q = [v(0, 0.004, 0, nz), v(0.05, 0.038, -0.016, nz), v(0.056, 0.004, -0.018, nz), v(0.036, -0.03, -0.01, nz), v(0, -0.022, 0, nz)];
          for (let j = 1; j < 4; j++) s * nz > 0 ? b.tri(q[0], q[j + 1], q[j]) : b.tri(q[0], q[j], q[j + 1]);
        }
      }
      b.pop();
    }
  } else if (k.id === 'muskiepatrol') {
    /* the one that got away, cut out of plywood by the deputy himself */
    b.push().t(0, y - 0.02, -0.02);
    b.use(M.dark(), '#4a3422');
    b.box(-0.18, 0, 0, 0.03, 0.1, 0.03);
    b.box(0.18, 0, 0, 0.03, 0.1, 0.03);
    const L = 0.48,
      hh = (u: number) => 0.075 * (u < 0.25 ? 0.25 + 0.75 * Math.sin((u / 0.25) * 1.57) : u < 0.72 ? 1 : 1 - (u - 0.72) * 2.6),
      up: number[][] = [],
      dn: number[][] = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      up.push([-L + u * L * 1.75, 0.17 + hh(u)]);
      dn.push([-L + u * L * 1.75, 0.17 - hh(u) * 0.85]);
    }
    const tail = [
      [L * 0.96, 0.29],
      [L * 0.88, 0.17],
      [L * 0.96, 0.05],
    ];
    const out = [...dn, tail[2], tail[1], tail[0], ...up.reverse()];
    b.use(M.dark(), '#5a7a3a');
    b.prism(out as any, -0.012, 0.012);
    b.use(M.paint(), '#e8d9a0');
    for (const s of [1, -1]) {
      b.cyl(-L + 0.1, 0.19, s * 0.0125, 0.011, 0.011, 0.001, 8);
      b.push().t(-L + 0.1, 0.19, s * 0.013);
      b.sphere(0, 0, 0, 0.011, 0.011, 0.004, 8, 5);
      b.use(M.dark(), '#101010');
      b.sphere(0, 0, s * 0.003, 0.005, 0.005, 0.003, 6, 4);
      b.pop();
      b.use(M.dark(), '#3c5428');
      for (let i = 0; i < 7; i++) b.box(-0.27 + i * 0.075, 0.12, s * 0.0128, 0.012, 0.085, 0.001);
      b.use(M.paint(), '#e8d9a0');
    }
    b.pop();
  } else if (k.id === 'coppercage') {
    /* the wheel over the shaft */
    b.push().t(0, y - 0.05, 0.02);
    b.use(M.dark(), '#5a3a2c');
    for (const s of [1, -1]) for (const z of [0.12, -0.16]) b.bar(s * 0.09, 0, z, s * 0.03, 0.36, -0.02, 0.013, 5);
    b.push().ry(PI / 2);
    b.use(M.dark(), '#8a4a2c');
    hoop(b, 0.02, 0.38, 0, 0.17, 0.016, 24, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      b.bar(0.02, 0.38, 0, 0.02 + Math.cos(a) * 0.165, 0.38 + Math.sin(a) * 0.165, 0, 0.006, 4);
    }
    b.use(M.chrome(), '#c89a70');
    b.bar(-0.15, 0.4, 0, -0.15, 0.04, 0, 0.004, 4);
    b.bar(0.02, 0.38, -0.06, 0.02, 0.38, 0.06, 0.012, 6);
    b.pop();
    b.pop();
    /* and half a gate at each cheek */
    b.use(M.chrome(), '#a87048');
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) b.bar(s * (HW - 0.035 - i * 0.02), 1.1, 0.225 - i * 0.002, s * (HW - 0.035 - i * 0.02), 1.6, 0.115, 0.004, 4);
  } else if (k.id === 'loonlake') {
    /* a decoy that worked too well */
    b.push()
      .t(0.02, y - 0.012, 0.04)
      .ry(0.5);
    b.use(M.dark(), '#15181c');
    b.sphere(0, 0.05, 0, 0.085, 0.07, 0.17, 14, 8);
    b.tube(
      [
        [0, 0.08, 0.11],
        [0, 0.14, 0.14],
        [0, 0.19, 0.145],
      ],
      (t) => 0.036 - t * 0.008,
      9,
    );
    b.sphere(0, 0.2, 0.155, 0.036, 0.034, 0.05, 10, 7);
    b.tube(
      [
        [0, 0.198, 0.19],
        [0, 0.194, 0.265],
      ],
      (t) => 0.013 * (1 - t) + 0.002,
      6,
    );
    b.use(M.paint(), '#eef0ea');
    b.sphere(0, 0.035, 0.02, 0.078, 0.05, 0.155, 12, 6);
    for (let i = 0; i < 26; i++) {
      const a = r.r(-1.15, 1.15),
        z = r.r(-0.12, 0.08),
        q = Math.sqrt(Math.max(0, 1 - (z / 0.17) ** 2));
      b.push()
        .t(Math.sin(a) * 0.086 * q, 0.05 + Math.cos(a) * 0.071 * q, z)
        .rz(-a);
      b.box(0, -0.001, 0, 0.012, 0.002, 0.007);
      b.pop();
    }
    b.use(M.dark(), '#b02a22');
    for (const s of [1, -1]) b.sphere(s * 0.03, 0.208, 0.176, 0.007, 0.007, 0.007, 6, 4);
    b.pop();
  } else if (k.id === 'sawmill') {
    /* a round blade on its way through the roof */
    b.push().t(0, y - 0.05, -0.02);
    const n = 28,
      q = (i: number, R: number) => [Math.cos((i / n) * PI * 2) * R, Math.sin((i / n) * PI * 2) * R + 0.04];
    const o: number[][] = [];
    for (let i = 0; i < n; i++) o.push(q(i, 0.23), q(i + 0.75, 0.265));
    b.use(M.chrome(), '#b8bcbe');
    b.prism(o as any, -0.004, 0.004);
    b.use(M.dark(), '#a83a2a');
    for (const s of [1, -1]) {
      b.push()
        .t(0, 0.04, s * 0.0045)
        .rx((s * PI) / 2);
      b.cyl(0, 0, 0, 0.08, 0.08, 0.002, 18);
      b.pop();
    }
    b.pop();
    b.use(M.wood(), '#c89a60');
    b.box(0.17, y - 0.015, 0.03, 0.26, 0.04, 0.09);
    b.box(-0.2, y - 0.015, -0.1, 0.24, 0.04, 0.09);
  } else if (k.id === 'rustbelt') {
    /* an ore car, full. It is not candy */
    b.push().t(-0.04, y - 0.06, -0.02);
    b.use(M.dark(), '#6a6e72');
    for (const z of [0.08, -0.08]) b.box(0, 0, z, 0.68, 0.014, 0.014);
    b.use(M.dark(), '#4a4038');
    for (let i = 0; i < 6; i++) b.box(-0.28 + i * 0.112, -0.012, 0, 0.04, 0.012, 0.24);
    b.use(M.dark(), '#7a3a26');
    b.prism(
      [
        [-0.17, 0.05],
        [0.17, 0.05],
        [0.23, 0.2],
        [-0.23, 0.2],
      ],
      -0.1,
      0.1,
    );
    b.use(M.dark(), '#1c1c20');
    for (const x of [-0.11, 0.11])
      for (const s of [1, -1]) {
        b.push()
          .t(x, 0.045, s * 0.085)
          .rx(PI / 2);
        b.cyl(0, -0.008, 0, 0.033, 0.033, 0.016, 12);
        b.pop();
      }
    b.use(M.matte(), '#6a4a42');
    for (let i = 0; i < 46; i++) {
      const x = r.r(-0.2, 0.2),
        z = r.r(-0.085, 0.085);
      b.sphere(x, 0.2 + 0.03 * (1 - Math.abs(x) / 0.2) + r.r(-0.004, 0.006), z, 0.016, 0.014, 0.016, 5, 3);
    }
    S.pic(b, 'pellets', 0, 0.115, 0.1015, 0.3);
    b.pop();
  } else if (k.id === 'starpike') {
    /* warm on top, and nobody has ever moved it: the only plant in the place, and it is doing very well */
    b.push().t(-0.08, y, 0);
    b.use(M.dark(), '#b8663c');
    b.lathe(
      0,
      0,
      0,
      [
        [0.0, 0],
        [0.07, 0],
        [0.09, 0.12],
        [0.1, 0.12],
        [0.1, 0.15],
        [0.085, 0.15],
        [0.08, 0.13],
        [0.0, 0.13],
      ],
      14,
    );
    b.use(M.matte(), '#4f8a4a');
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        l = r.r(0.2, 0.42),
        up = r.r(0.06, 0.2),
        w = r.r(0.018, 0.03);
      b.col(['#4f8a4a', '#3f7440', '#6aa256'][i % 3]);
      b.push().ry(a);
      const leaf = (f: number) =>
        b.surf(
          2,
          6,
          (u, v) => {
            const q = Math.sin(Math.min(1, v * 1.02) * PI) * w + 0.003;
            return [(u - 0.5) * 2 * q, 0.14 + Math.sin(v * 2.4) * up * 1.4 - v * v * up * 1.1, 0.02 + v * l];
          },
          { flip: f < 0 },
        );
      leaf(1);
      leaf(-1);
      b.pop();
    }
    b.pop();
    S.pic(
      (b
        .push()
        .t(0.2, y + 0.002, 0.16)
        .rx(-PI / 2)
        .rz(0.12),
      b),
      'plant',
      0,
      0,
      0,
      0.2,
    );
    b.pop();
  }
}
// ---- what is on the glass
interface Show {
  tex: THREE.Texture;
  tick(dt: number): void;
}
/** `attract(id)` and `sign(id, g, w, h)` come with the games. Without them there is only a name on the glass and a coin to be put in */
const games = ARCADE as unknown as {
  attract?: (id: string) => Show & { W: number; H: number; dispose(): void };
  sign?: (id: string, g: G, w: number, h: number) => void;
};
function plain(k: Kind, i: number): Show {
  const [c, g] = canvas(k.up ? 112 : 144, k.up ? 144 : 112),
    tex = canvasTex(c),
    r = rng(i * 77 + 3),
    dots = Array.from({ length: 26 }, () => [r() * c.width, r() * c.height, r.r(4, 16)]);
  tex.magFilter = THREE.NearestFilter;
  let t = 0,
    acc = i * 0.013;
  const draw = () => {
    g.fillStyle = '#04060c';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = k.stripe;
    for (const [x, y, v] of dots) g.fillRect(Math.floor((x + t * v) % c.width), Math.floor(y), 2, 2);
    g.fillStyle = k.c;
    fit(g, k.n, c.width / 2, c.height * 0.36, c.width * 0.9, 26, F.ov, 800);
    if (k.id !== 'starpike' && t % 1.4 < 0.9) {
      g.fillStyle = '#ffffff';
      fit(g, 'INSERT COIN', c.width / 2, c.height * 0.74, c.width * 0.7, 12, F.ov, 800);
    }
    tex.needsUpdate = true;
  };
  draw();
  return {
    tex,
    tick(dt) {
      t += dt;
      if (k.id === 'starpike' || (acc += dt) < 0.1) return;
      acc %= 0.1;
      draw();
    },
  };
}
/** the lit sign, and under it a strip of plain colors for the small lamps on the coin door */
const signs = new Map<string, THREE.Texture>();
function signOf(k: Kind) {
  let t = signs.get(k.id);
  if (!t) {
    const [c, g] = canvas(512, 128);
    g.save();
    g.beginPath();
    g.rect(0, 0, 512, 104);
    g.clip();
    if (games.sign) games.sign(k.id, g, 512, 104);
    else {
      g.fillStyle = k.c;
      g.fillRect(0, 0, 512, 104);
      g.fillStyle = '#0a0a14';
      fit(g, k.n, 256, 54, 470, 80, F.cap);
    }
    g.restore();
    g.fillStyle = '#ff5a2a';
    g.fillRect(0, 104, 256, 24);
    g.fillStyle = '#ffe8b0';
    g.fillRect(256, 104, 256, 24);
    t = canvasTex(c);
    signs.set(k.id, t);
  }
  return t;
}
/**
 * Builds all eight. `b` makes the still parts, `to` takes the glowing ones. `lit` is whether they are running.
 * Local coordinates of the room: x to the right when you look out, z towards the street.
 */
export function machines(
  w: World,
  b: Builder,
  S: Sheet,
  to: THREE.Object3D,
  o: { W: number; lit: boolean; world: (x: number, y: number, z: number) => THREE.Vector3; on: () => boolean },
): Cab[] {
  const cabs: Cab[] = [],
    shows: { s: Show; p: THREE.Vector3; l: LightDef }[] = [];
  const idle = new Builder(null);
  idle.cast = false;
  idle.use(glow('#ffffff', 0.55, { vc: true }));
  KINDS.forEach((k, i) => {
    const s = i < 4 ? -1 : 1,
      cx = s * (o.W / 2 - 0.85),
      cz = -2.4 - (i % 4) * 2.5,
      yaw = (-s * PI) / 2,
      C = CUT[k.shape],
      [, , , f3] = C.shelf;
    b.push().t(cx, 0.017, cz).ry(yaw);
    body(b, S, k, i);
    b.pop();
    b.solid(cx, 0, cz, 0.95, 2, 0.85);
    /* the part that glows */
    const show: Show = games.attract ? games.attract(k.id) : plain(k, i);
    if ((show as any).dispose) w.disposables.push(show as any);
    else w.disposables.push(show.tex);
    const g = new THREE.Group();
    g.position.set(cx, 0.017, cz);
    g.rotation.y = yaw;
    const tilt = Math.atan2(f3[0] - C.head[0], C.head[1] - f3[1]),
      my = (f3[1] + C.head[1]) / 2 + 0.012,
      mz = (f3[0] + C.head[0]) / 2;
    const q = new Builder(null);
    q.cast = false;
    q.use(glow('#ffffff', 1.55, { map: show.tex }));
    q.push().t(0, my, mz).rx(-tilt).t(0, 0, 0.006);
    if (k.up) q.pic(0, 0, 0, 0.4, 0.4 * (288 / 224));
    else q.pic(0, 0.02, 0, 0.56, 0.56 * (224 / 288));
    q.pop();
    q.use(glow('#ffffff', 1.4, { map: signOf(k) }));
    const [a0, a1] = C.sign,
      sw = k.shape === 'letter' ? 0.68 : (HW - T) * 2;
    q.quad([-sw / 2, a0[1], a0[0]], [sw / 2, a0[1], a0[0]], [sw / 2, a1[1], a1[0]], [-sw / 2, a1[1], a1[0]], [
      0, 0.1875, 1, 0.1875, 1, 1, 0, 1,
    ] as any);
    const foot = C.side[1][0] - 0.02;
    q.push()
      .t(0, 0.02, foot)
      .rx(Math.atan2(C.shelf[0][0] - 0.01 - foot, C.shelf[0][1]));
    for (const x of [-0.075, 0.075]) q.pic(x, 0.4, 0.0225, 0.05, 0.022, 0.1, 0.03, 0.3, 0.14);
    q.pop();
    const made = q.build(g) as THREE.Object3D;
    to.add(g);
    /* the lamp that says there is power, even when it sleeps */
    idle.push().t(cx, 0.017, cz).ry(yaw);
    idle.col(new THREE.Color(k.c).multiplyScalar(0.55));
    idle.box(0, a0[1] - 0.012, a0[0] + 0.002, 0.6, 0.007, 0.004);
    idle.col('#ff3a20');
    idle
      .push()
      .t(0, 0.02, foot)
      .rx(Math.atan2(C.shelf[0][0] - 0.01 - foot, C.shelf[0][1]));
    idle.box(0.13, 0.5, 0.017, 0.008, 0.008, 0.002);
    idle.pop();
    idle.pop();
    const l = w.light(cx - s * 0.75, 1.5, cz, k.c, 11, 5, { mesh: made.children as any, tag: 'cab' });
    l.on = o.lit;
    const dir = o
        .world(-s, 0, 0)
        .sub(o.world(0, 0, 0))
        .normalize(),
      n = dir.clone().multiplyScalar(Math.cos(tilt)).setY(Math.sin(tilt)),
      p = o.world(cx - s * mz, 0.017 + my + 0.02 * (k.up ? 0 : 1), cz);
    cabs.push({ l, p: o.world(cx - s * 0.95, 1.2, cz), n: k.n, id: k.id, glass: { p, n }, screen: show.tex });
    shows.push({ s: show, p, l });
  });
  /* glass in front of all of them */
  b.use(mat(null, { rough: 0.05, metal: 0, transparent: true, opacity: 0.1, env: 2.4, key: 'arcglass2' }), '#aab4c0');
  const cast = b.cast;
  b.cast = false;
  KINDS.forEach((k, i) => {
    const s = i < 4 ? -1 : 1,
      C = CUT[k.shape],
      f3 = C.shelf[3];
    b.push()
      .t(s * (o.W / 2 - 0.85), 0.017, -2.4 - (i % 4) * 2.5)
      .ry((-s * PI) / 2);
    strip(b, [f3[0] + 0.02, f3[1] + 0.005], [C.head[0] + 0.02, C.head[1] - 0.005]);
    b.pop();
  });
  b.cast = cast;
  const power = idle.build(to) as THREE.Object3D;
  power.visible = o.lit;
  woken(w, (on) => (power.visible = on));
  /* ten pictures a second for the nearest ones, a few for the rest, nothing for a machine that is off or out of sight */
  let turn = 0;
  w.ups.push((dt) => {
    if (!o.on()) return;
    turn++;
    const c = E.cam.position;
    const l = shows.filter((x) => x.l.on).map((x) => ({ x, d: x.p.distanceTo(c) }));
    l.sort((a, q) => a.d - q.d);
    l.forEach(({ x, d }, i) => {
      if (i < 3 && d < 7) x.s.tick(dt);
      else if (d < 14 && (turn + i) % 4 === 0) x.s.tick(dt * 1.6);
    });
  });
  return cabs;
}

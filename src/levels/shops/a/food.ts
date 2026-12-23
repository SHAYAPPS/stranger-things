// What the Blue Heron makes: pies by the slice, and pasties, crimped by thumb
import type { Builder } from '../../../gfx/builder';
import { clamp, PI, TAU } from '../../../core/util';
import { M } from './parts';
export type Pie = 'apple' | 'blueberry' | 'lemon' | 'thimbleberry' | 'pumpkin';
const FILL: Record<Pie, string> = { apple: '#c98f3c', blueberry: '#2c1a3c', lemon: '#e8c040', thimbleberry: '#9c1c24', pumpkin: '#b8621c' };
/** one pie in its tin, 25 cm across. `left` is how much of it is still there, `yaw` turns the cut */
export function pie(b: Builder, x: number, y: number, z: number, kind: Pie, left = 1, yaw = 0, k = 1) {
  const arc = TAU * clamp(left, 0.05, 1),
    R = 0.118;
  b.push().t(x, y, z).ry(yaw).s(k);
  b.use(M.paint(), '#a8a8a0');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.002],
      [0.086, 0],
      [R, 0.03],
      [R + 0.008, 0.031],
      [R + 0.008, 0.034],
      [R - 0.004, 0.032],
      [0.08, 0.004],
    ],
    22,
  );
  b.use(M.dull(), '#d09a52');
  /* the rim, pinched all the way round */
  b.surf(
    Math.round(34 * left) + 2,
    4,
    (u, v) => {
      const a = u * arc,
        p = 0.5 + 0.5 * Math.sin((a * 22) / 1),
        r = R - 0.012 + 0.02 * v + 0.002 * p,
        h = 0.032 + (0.011 + 0.005 * p) * Math.sin(v * PI);
      return [Math.sin(a) * r, h, Math.cos(a) * r];
    },
    { flip: true, shade: (u, v) => 0.78 + 0.3 * Math.sin(v * PI) * (0.6 + 0.4 * Math.sin(u * arc * 22)) },
  );
  const IN = R - 0.011;
  if (kind === 'apple') {
    b.col('#d8a458');
    b.surf(
      Math.round(26 * left) + 2,
      5,
      (u, v) => {
        const a = u * arc,
          r = IN * v;
        return [Math.sin(a) * r, 0.032 + 0.021 * (1 - v * v) + 0.0016 * Math.sin(a * 5 + v * 9), Math.cos(a) * r];
      },
      { flip: true, shade: (u, v) => 0.86 + 0.2 * v * v - (Math.abs((((u * arc * 4) / TAU) % 1) - 0.5) < 0.045 && v > 0.25 && v < 0.75 ? 0.5 : 0) },
    );
  } else if (kind === 'lemon') {
    b.col('#f4ead0');
    b.surf(
      Math.round(30 * left) + 2,
      7,
      (u, v) => {
        const a = u * arc,
          r = IN * v,
          q = Math.sin(a * 6 + v * 5) * Math.sin(v * 11);
        return [Math.sin(a) * r, 0.035 + 0.045 * Math.sqrt(1 - v * v * 0.96) + 0.009 * q, Math.cos(a) * r];
      },
      { flip: true, shade: (u, v) => 0.8 + 0.22 * (1 - Math.max(0, Math.sin(u * arc * 6 + v * 5) * Math.sin(v * 11)) * 1.5) },
    );
  } else {
    b.use(M.gloss(), FILL[kind]);
    b.surf(Math.round(22 * left) + 2, 1, (u, v) => [Math.sin(u * arc) * IN * v, 0.036, Math.cos(u * arc) * IN * v], {
      flip: true,
      shade: (u, v) => 0.8 + 0.4 * Math.abs(Math.sin(u * 19 + v)),
    });
    if (kind !== 'pumpkin') {
      b.use(M.dull(), '#d8a458');
      /* a lattice: only the strips that are not cut away */
      if (left > 0.97)
        for (const t of [0, 1])
          for (let i = -2; i <= 2; i++) {
            const o = i * 0.037,
              L = 2 * Math.sqrt(IN * IN - o * o);
            b.push()
              .ry(t ? PI / 2 : 0)
              .t(o, 0.036 + t * 0.003, 0);
            b.box(0, 0, 0, 0.015, 0.005, L, { r: 0.002 });
            b.pop();
          }
      else
        for (let i = 0; i < Math.round(left * 9); i++) {
          const a = ((i + 0.5) / Math.round(left * 9)) * arc;
          b.push().ry(a);
          b.box(0, 0.036, IN * 0.52, 0.014, 0.005, IN * 0.95, { r: 0.002 });
          b.pop();
        }
    } else {
      b.use(M.gloss(), '#f4ecd8');
      b.sphere(0, 0.04, 0, 0.022, 0.014, 0.022, 9, 5);
    }
  }
  if (left < 0.99) {
    /* where the knife went */
    b.use(M.gloss(), FILL[kind]);
    for (const [a, s] of [
      [0, 1],
      [arc, -1],
    ]) {
      const c = Math.cos(a) * IN,
        q = Math.sin(a) * IN,
        h = kind === 'lemon' ? 0.06 : 0.036;
      s > 0 ? b.quad([q, 0.006, c], [0, 0.006, 0], [0, h, 0], [q, 0.034, c]) : b.quad([0, 0.006, 0], [q, 0.006, c], [q, 0.034, c], [0, h, 0]);
    }
    b.use(M.dull(), '#6a5a44');
    b.cyl(0, 0.0045, 0, 0.078, 0.078, 0.0006, 16);
  }
  b.pop();
}
/** a slice on a plate is a pie that is nearly gone */
export function slice(b: Builder, x: number, y: number, z: number, kind: Pie, yaw = 0) {
  b.use(M.gloss(), '#ece6d8');
  b.lathe(
    x,
    y,
    z,
    [
      [0.001, 0.004],
      [0.05, 0.002],
      [0.085, 0.012],
      [0.088, 0.013],
      [0.055, 0.007],
      [0.001, 0.007],
    ],
    18,
  );
  b.push()
    .t(x, y + 0.006, z)
    .ry(yaw)
    .t(0, 0, -0.055);
  const a = 0.36,
    R = 0.115,
    p: [number, number][] = [
      [0, 0],
      [Math.sin(a) * R, Math.cos(a) * R],
      [-Math.sin(a) * R, Math.cos(a) * R],
    ];
  b.use(M.gloss(), FILL[kind]);
  for (const [i, j] of [
    [0, 1],
    [2, 0],
  ])
    b.quad([p[i][0], 0, p[i][1]], [p[j][0], 0, p[j][1]], [p[j][0], 0.036, p[j][1]], [p[i][0], 0.036, p[i][1]]);
  b.use(M.dull(), '#d8a458');
  b.quad([0, 0.038, 0], [p[2][0], 0.038, p[2][1]], [0, 0.04, R * 1.02], [p[1][0], 0.038, p[1][1]]);
  b.tube(
    [
      [p[2][0], 0.03, p[2][1]],
      [0, 0.034, R * 1.03],
      [p[1][0], 0.03, p[1][1]],
    ],
    0.012,
    6,
  );
  b.pop();
}
/** a pasty: half a moon of crust, 19 cm, the seam along the round side (+z) */
export function pasty(b: Builder, x: number, y: number, z: number, yaw = 0, k = 1) {
  b.push().t(x, y, z).ry(yaw).s(k);
  b.use(M.dull(), '#c98c44');
  const e = (u: number) => {
    /* round the front, straight along the back */
    const a = u * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    return [0.095 * c, s > 0 ? 0.062 * s : 0.024 * s];
  };
  b.surf(
    26,
    6,
    (u, v) => {
      const [ex, ez] = e(u),
        h = 0.048 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.6)));
      return [ex * v, h + 0.0012 * Math.sin(u * 40 + v * 7), ez * v + 0.004];
    },
    { closed: true, shade: (u, v) => 0.72 + 0.42 * Math.pow(v, 1.5) - (Math.abs(u - 0.75) < 0.02 && v > 0.1 && v < 0.5 ? 0.35 : 0) },
  );
  /* the crimp, a thumb wide each */
  const n = 34,
    p: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * PI * 1.06 - 0.03 * PI;
    p.push([Math.cos(a) * 0.098, 0.013 + 0.003 * Math.sin(i * 1.7), Math.sin(a) * 0.066 + 0.004]);
  }
  b.col('#b87a38');
  b.tube(p, (t) => 0.0088 + 0.0042 * Math.sin(t * n * 1.7) * Math.sin(Math.min(1, Math.min(t, 1 - t) * 9) * 1.57), 6);
  b.pop();
}
/** the white bag it goes home in, 26 cm high. `open` shows the inside; folded down it is ready to go */
export function bag(b: Builder, x: number, y: number, z: number, yaw = 0, open = false) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.dull(), '#e6dcc4');
  const w = 0.17,
    d = 0.1,
    h = open ? 0.27 : 0.2;
  if (open) {
    const t = 0.0016;
    b.box(0, 0, d / 2, w, h, t);
    b.box(0, 0, -d / 2, w, h, t);
    b.box(w / 2, 0, 0, t, h, d);
    b.box(-w / 2, 0, 0, t, h, d);
    b.box(0, 0, 0, w, 0.002, d);
  } else {
    b.prism(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, h * 0.86],
        [w * 0.42, h],
        [-w * 0.42, h],
        [-w / 2, h * 0.86],
      ],
      -d / 2,
      d / 2,
    );
    b.col('#d8ccb0');
    b.push()
      .t(0, h * 0.86, d / 2 - 0.004)
      .rx(0.16);
    b.box(0, 0, 0.004, w * 0.9, 0.055, 0.006, { r: 0.002 });
    b.pop();
  }
  b.pop();
}

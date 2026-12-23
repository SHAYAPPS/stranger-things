// Old Marrow, 1951, one inch to twenty feet: the same street as in src/levels/oldtown.ts, with north on the left.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { PI, rng, TAU, noise2 } from '../../core/util';
import { aluM, chromeM, paintM, type Leds } from '../works/kit';
/** a place in the town, as the model shows it */
const at = (x: number, z: number): [number, number] => [(z + 8) * 0.0215, -x * 0.0215];
/** Draws the town on a board 2.4 by 1.4 m, standing on y = 0. Its lamps are group `g` of `L`. Returns the top of the lamp by the church */
export function oldMarrow(b: Builder, L: Leds, g: number): number[] {
  const r = rng(36),
    W = 1.2,
    D = 0.7,
    /* the land rises to the hills on both sides, and to the north */
    hill = (x: number, z: number) => {
      const a = Math.max(0, Math.abs(z) - 0.42) / 0.28,
        n = Math.max(0, -x - 0.78) / 0.42;
      return 0.075 * a * a + 0.05 * n * n + 0.012 * (noise2(x * 5 + 3, z * 5) - 0.3) * Math.min(1, a + n);
    };
  b.cast = false;
  b.use(mat('grass', { bump: 0.2 }), '#aab488');
  b.surf(
    40,
    24,
    (u, v) => {
      const x = (u - 0.5) * 2 * W,
        z = (v - 0.5) * 2 * D;
      return [x, 0.004 + hill(x, z), z];
    },
    { flip: false, us: 3, vs: 2 },
  );
  b.use(mat(null, { rough: 0.9, key: 'matt' }), '#7a5a3a');
  for (const s of [1, -1])
    b.surf(24, 1, (u, v) => {
      const x = s * (u - 0.5) * 2 * W;
      return [x, v * (0.004 + hill(x, s * D)), s * D];
    });
  for (const s of [1, -1])
    b.surf(24, 1, (u, v) => {
      const z = -s * (u - 0.5) * 2 * D;
      return [s * W, v * (0.004 + hill(s * W, z)), z];
    });
  const road = (p: number[][], w: number, c: string, y = 0.007) => {
    b.use(paintM(), c);
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1],
        [bx, bz] = p[i],
        l = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.round(l / 0.1)),
        ox = (-(bz - az) / l) * (w / 2),
        oz = ((bx - ax) / l) * (w / 2);
      for (let k = 0; k < n; k++) {
        const u = k / n,
          v = (k + 1) / n,
          q = (t: number, s: number) => {
            const x = ax + (bx - ax) * t + s * ox,
              z = az + (bz - az) * t + s * oz;
            return [x, y + hill(x, z), z];
          };
        b.quad(q(u, 1), q(v, 1), q(v, -1), q(u, -1));
      }
    }
  };
  road(
    [
      [-1.19, 0],
      [0.62, 0],
    ],
    0.13,
    '#a89a80',
  );
  road(
    [
      [0.68, -0.3],
      [0.68, 0.3],
    ],
    0.12,
    '#a89a80',
    0.0072,
  );
  for (const s of [1, -1]) {
    road(
      [
        [-0.9, s * 0.098],
        [0.6, s * 0.098],
      ],
      0.04,
      '#c8c0ac',
      0.009,
    );
    road(
      [
        [-0.25, s * 0.07],
        [-0.25, s * 0.62],
      ],
      0.045,
      '#9a8a6a',
    );
  }
  road(
    [
      [0.3, 0.6],
      [0.3, 0.12],
    ],
    0.045,
    '#9a8a6a',
  );
  b.cast = true;
  const gable = (w: number, h: number, d: number, c: string, o = 0.007) => {
    b.use(paintM(), c);
    b.prism(
      [
        [-w / 2 - o, 0],
        [w / 2 + o, 0],
        [0, h],
      ],
      -d / 2 - o,
      d / 2 + o,
    );
  };
  /** a house facing local +z */
  const house = (
    x: number,
    z: number,
    yaw: number,
    o: { w?: number; d?: number; h?: number; col?: string; roof?: string; porch?: boolean; lit?: number; gutter?: boolean } = {},
  ) => {
    const w = o.w ?? r.r(0.075, 0.1),
      d = o.d ?? r.r(0.07, 0.09),
      h = o.h ?? r.r(0.045, 0.07),
      col = o.col || r.pick(['#dcd4bc', '#c4c0a8', '#cfae94', '#aebab4', '#e4dcc8', '#b8a888']),
      rc = o.roof || r.pick(['#5a4038', '#4a4a44', '#6a3a2c', '#3f4a4a']);
    b.push().t(x, hill(x, z), z).ry(yaw);
    b.use(paintM(), col);
    b.box(0, 0, 0, w, h, d);
    b.push().t(0, h, 0);
    gable(w, 0.044, d, rc);
    b.pop();
    b.use(paintM(), '#8a4a3a');
    b.box(w * 0.26, h + 0.016, -d * 0.2, 0.012, 0.045, 0.012);
    b.use(paintM(), '#3a3630');
    b.box(0, 0, d / 2, 0.015, 0.032, 0.002);
    for (const s of [1, -1])
      for (const q of h > 0.06 ? [0.012, 0.04] : [0.016]) {
        const wx = s * w * 0.3;
        b.use(paintM(), '#f0ead8');
        b.box(wx, q - 0.002, d / 2, 0.019, 0.021, 0.0015);
        L.put(b, wx, q + 0.008, d / 2 + 0.001, 0.014, 0.016, '#ffc070', r() < (o.lit ?? 0.55) ? 1.7 : 0.05, { g, d: 0.0005 });
      }
    if (o.porch !== false) {
      b.use(paintM(), rc);
      b.box(0, 0.034, d / 2 + 0.014, w * 0.8, 0.003, 0.03);
      b.use(paintM(), '#efe8d8');
      for (const s of [1, -1]) b.box(s * w * 0.37, 0, d / 2 + 0.026, 0.003, 0.034, 0.003);
    }
    if (o.gutter) {
      /* everybody finds this first */
      b.use(chromeM(), '#c8ccc8');
      b.bar(-w / 2, h + 0.001, d / 2 + 0.01, w / 2 - 0.02, h - 0.001, d / 2 + 0.01, 0.0028, 5);
      b.bar(w / 2 - 0.02, h - 0.001, d / 2 + 0.01, w / 2 + 0.028, h - 0.034, d / 2 + 0.014, 0.0028, 5);
      b.bar(-w / 2, h, d / 2 + 0.01, -w / 2, 0.002, d / 2 + 0.01, 0.0022, 5);
    }
    b.pop();
  };
  /* the street, as it stood */
  const H: [number, number, number, any][] = [
    [-13, -26, PI / 2, { w: 0.11, d: 0.1, h: 0.07, col: '#d8c89a', roof: '#5a4038' }],
    [14, -29, -PI / 2, { h: 0.07, col: '#b8b49e' }],
    [-13.4, -10.5, PI / 2, { w: 0.1, h: 0.05, col: '#a8b49a', gutter: true, lit: 1 }],
    [14.2, 12.5, -PI / 2, { h: 0.07, col: '#c0b098' }],
    [-14, 26, PI / 2, { h: 0.07, col: '#b0b4a4' }],
    [15.5, 28.5, -PI / 2, { h: 0.045, col: '#b8a890' }],
    [-13, -43, PI / 2, {}],
    [13.5, -45, -PI / 2, {}],
  ];
  for (const [x, z, a, o] of H) {
    const [mx, mz] = at(x, z);
    house(mx, mz, a + PI / 2, o);
  }
  /* school: white, with a bell */
  {
    const [x, z] = at(13.5, -2);
    b.push().t(x, 0, z);
    b.use(paintM(), '#efe8d8');
    b.box(0, 0, 0, 0.19, 0.085, 0.13);
    b.push()
      .t(0, 0.085, 0)
      .ry(PI / 2);
    gable(0.13, 0.06, 0.19, '#4a5a52');
    b.pop();
    b.use(paintM(), '#efe8d8');
    b.box(0, 0.12, 0, 0.034, 0.05, 0.034);
    b.use(paintM(), '#4a5a52');
    b.push()
      .t(0, 0.17, 0)
      .ry(PI / 4);
    b.cyl(0, 0, 0, 0.034, 0.001, 0.034, 4);
    b.pop();
    for (let i = 0; i < 4; i++) {
      b.use(paintM(), '#3a3a34');
      b.box(-0.07 + i * 0.045, 0.026, 0.0655, 0.018, 0.036, 0.001);
      L.put(b, -0.07 + i * 0.045, 0.044, 0.0662, 0.014, 0.032, '#ffc070', 0.9, { g, d: 0.0005 });
    }
    b.use(chromeM(), '#c8c4b8');
    b.cyl(-0.13, 0, 0.08, 0.002, 0.0015, 0.17, 5);
    b.use(paintM(), '#a8301c');
    b.box(-0.113, 0.146, 0.08, 0.032, 0.02, 0.0015);
    b.pop();
  }
  /* Halvorsen's, and the creamery with the milk cans outside */
  for (const [x, z, c, s] of [
    [-9.6, 5.4, '#a8604a', '#2f5a4a'],
    [-9.6, 16, '#c89a7a', '#a88a4a'],
  ] as const) {
    const [mx, mz] = at(x, z);
    b.push().t(mx, 0, mz).ry(PI);
    b.use(paintM(), c);
    const hh = z < 10 ? 0.09 : 0.055;
    b.box(0, 0, 0, z < 10 ? 0.19 : 0.15, hh, 0.12);
    b.use(paintM(), '#4a4640');
    b.box(0, hh, 0, 0.13, 0.004, 0.1);
    b.use(paintM(), s);
    b.box(0, 0.036, 0.061, 0.14, 0.016, 0.003);
    b.use(paintM(), '#efe6d0');
    b.box(0, 0.041, 0.0628, 0.09, 0.006, 0.0008);
    L.put(b, 0, 0.018, 0.061, 0.12, 0.026, '#ffd090', 1.1, { g, d: 0.0008 });
    if (z > 10) {
      b.use(aluM(), '#c8ccc8');
      for (let i = 0; i < 3; i++) b.cyl(0.085 + i * 0.011, 0, 0.07, 0.004, 0.003, 0.014, 7);
    }
    b.pop();
  }
  /* the church at the bottom of the street */
  const cx = 1.0;
  b.push().t(cx, 0, 0);
  b.use(paintM(), '#f4eee0');
  b.box(0.02, 0, 0, 0.21, 0.105, 0.14);
  b.push()
    .t(0.02, 0.105, 0)
    .ry(PI / 2);
  gable(0.14, 0.085, 0.21, '#3f4a4a');
  b.pop();
  b.use(paintM(), '#f4eee0');
  b.box(-0.115, 0, 0, 0.066, 0.235, 0.066);
  b.box(-0.115, 0.24, 0, 0.052, 0.046, 0.052);
  b.use(paintM(), '#26241f');
  for (const s of [0, 1, 2, 3]) {
    b.push()
      .t(-0.115, 0.248, 0)
      .ry((s * PI) / 2);
    b.box(0, 0, 0.0262, 0.024, 0.03, 0.0008);
    b.pop();
  }
  b.use(chromeM(), '#c8a04a');
  b.sphere(-0.115, 0.262, 0, 0.012, 0.012, 0.012, 8, 6);
  b.use(paintM(), '#3f4a4a');
  b.push()
    .t(-0.115, 0.286, 0)
    .ry(PI / 4);
  b.cyl(0, 0, 0, 0.044, 0.0008, 0.15, 4);
  b.pop();
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1]) {
      b.push()
        .t(-0.05 + i * 0.048, 0.03, s * 0.07)
        .ry(s > 0 ? 0 : PI);
      L.put(b, 0, 0.022, 0.001, 0.016, 0.044, ['#ffb060', '#ff8a5a', '#8ac8d8', '#ffd070'][i], 0.8, { g, d: 0.0005 });
      b.pop();
    }
  b.use(paintM(), '#6a4a30');
  b.box(-0.149, 0, 0, 0.002, 0.045, 0.026);
  b.use(paintM(), '#b8b4a8');
  for (let i = 0; i < 14; i++) b.box(-0.04 + (i % 5) * 0.032, 0, 0.17 + Math.floor(i / 5) * 0.03, 0.009, 0.014 + r() * 0.006, 0.003);
  b.pop();
  /* lanes behind the street, for everybody else */
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1,
      x = -0.96 + Math.floor(i / 2) * 0.142 + r.r(-0.014, 0.014),
      z = s * r.r(0.46, 0.56);
    if (Math.abs(x + 0.25) < 0.075 || (s > 0 && Math.abs(x - 0.3) < 0.075) || (x > 0.84 && s > 0)) continue;
    house(x, z, s > 0 ? PI : 0, { porch: r() < 0.5 });
  }
  /* the sign with the number on it, a trough, the mailbox at the corner */
  const [sx, sz] = at(5.6, -47);
  b.at(sx, hill(sx, sz), sz, -PI / 2 + 0.3, () => {
    b.use(paintM(), '#7a6e5c');
    for (const s of [1, -1]) b.box(s * 0.016, 0, 0, 0.003, 0.034, 0.003);
    b.use(paintM(), '#efe6d0');
    b.box(0, 0.017, 0.002, 0.044, 0.02, 0.0025);
  });
  b.use(paintM(), '#a8a498');
  b.cyl(0.7, 0.006, -0.058, 0.016, 0.015, 0.006, 12);
  b.use(paintM(), '#2f4f8a');
  b.box(-0.222, 0.008, 0.098, 0.008, 0.017, 0.008, { r: 0.002 });
  /* five street lamps. They are the right ones */
  let top = [0, 0, 0];
  for (const [x, z] of [
    [-4.4, -38],
    [4.4, -17],
    [-4.4, -1],
    [4.4, 8.5],
    [-4.6, 21.5],
  ]) {
    const [mx, mz] = at(x, z),
      y = hill(mx, mz),
      s = Math.sign(-mz);
    b.use(paintM(), '#3a4a42');
    b.bar(mx, y, mz, mx, y + 0.095, mz, 0.0018, 5);
    b.bar(mx, y + 0.095, mz, mx, y + 0.099, mz + s * 0.02, 0.0014, 4);
    b.cyl(mx, y + 0.0965, mz + s * 0.02, 0.006, 0.0015, 0.004, 8);
    b.push()
      .t(mx, y + 0.094, mz + s * 0.02)
      .rx(-PI / 2);
    L.put(b, 0, 0, 0, 0.0075, 0.0075, '#ffd090', 6, { g, d: 0.003 });
    b.pop();
    top = [mx, y + 0.094, mz + s * 0.02];
  }
  /* October: everything that has leaves is on fire */
  const lf = mat(null, { rough: 1, key: 'matt' });
  for (let i = 0; i < 120; i++) {
    const x = r.r(-1.16, 1.16),
      z = (r() < 0.5 ? 1 : -1) * (r() < 0.4 ? r.r(0.13, 0.2) : r.r(0.38, 0.68)),
      [hx, hz] = at(-13.4, -10.5);
    if (Math.abs(x + 0.25) < 0.05 || (z > 0 && Math.abs(x - 0.3) < 0.05) || Math.abs(x - 0.68) < 0.08 || (x > 0.8 && Math.abs(z) < 0.14)) continue;
    if (Math.hypot(x - hx, z - hz) < 0.1 || (Math.abs(z) < 0.2 && x > 0.15 && x < 0.6)) continue;
    const y = hill(x, z),
      k = r.r(0.75, 1.25);
    b.use(paintM(), '#4a3524');
    b.cyl(x, y, z, 0.003, 0.002, 0.02 * k, 4, { cap: false });
    if (r() < 0.3) {
      b.use(lf, r.pick(['#3f5240', '#36483a']));
      b.cyl(x, y + 0.01, z, 0.018 * k, 0.001, 0.062 * k, 7);
    } else {
      b.use(lf, r.pick(['#c8702c', '#d99a3a', '#a84a24', '#b8602a', '#7a7a40']));
      b.sphere(x, y + 0.036 * k, z, 0.019 * k, 0.022 * k, 0.019 * k, 7, 5);
    }
  }
  /* fences */
  b.use(paintM(), '#efe8d8');
  for (const [ax, az, bx] of [
    [-0.49, 0.2, -0.29],
    [-0.2, 0.2, 0.05],
    [0.0, -0.185, 0.26],
  ]) {
    b.box((ax + bx) / 2, 0.012, az, bx - ax, 0.002, 0.0015);
    for (let x = ax; x <= bx; x += 0.012) b.box(x, 0.004, az, 0.002, 0.013, 0.002);
  }
  void THREE;
  void TAU;
  return top;
}

// The dress. September 1972: a high collar, long sleeves, and something blue. It hangs between the winter coats and the hub caps, and nobody mentions it.
import { Builder } from '../../gfx/builder';
import { clamp, lerp, smooth, TAU } from '../../core/util';
import { M } from './mats';
import { paperMat, uv } from './paper';
const SATIN = '#ebe2d0',
  LACE = '#fbf6ea',
  BLUE = '#9fb6c6';
/** a strip of lace over something: nu by nv patches, all of it `ku` by `kv` of the pattern (more than 1 of it starts again). v runs downwards */
function laced(b: Builder, nu: number, nv: number, ku: number, kv: number, f: (u: number, v: number) => number[]) {
  const [u0, v0, u1, v1] = uv('lace'),
    /* so many patches side by side until the pattern ends */
    fit = Math.max(1, Math.round(ku >= 0.5 ? nu : 1 / ku)),
    U = (i: number) => lerp(u0, u1, (i / fit) * (ku >= 0.5 ? ku : 1)),
    Y = (j: number) => lerp(v1, v0, (j / nv) * kv);
  b.use(paperMat(), LACE);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = i % fit;
      b.quad(f(i / nu, (j + 1) / nv), f((i + 1) / nu, (j + 1) / nv), f((i + 1) / nu, j / nv), f(i / nu, j / nv), [
        U(k),
        Y(j + 1),
        U(k + 1),
        Y(j + 1),
        U(k + 1),
        Y(j),
        U(k),
        Y(j),
      ]);
    }
}
/** hangs from (x, top, z), front to +z, 1.36 m long. The loft's floor is y = 0 here */
export function dress(b: Builder, x: number, top: number, z: number) {
  const WAIST = -0.3,
    HEM = -1.36,
    wave = (a: number) => Math.sin(a * 9 + 0.9 * Math.sin(a * 2 + 1)),
    /* the skirt: gathered under the ribbon, and deeper folds the further down */
    skirt = (u: number, k: number, out = 0) => {
      const a = u * TAU,
        f = 1 + 0.12 * Math.pow(k, 0.9) * wave(a) + 0.035 * (1 - k) * Math.sin(a * 14);
      return [
        x + Math.sin(a) * (lerp(0.118, 0.3, Math.pow(k, 0.8)) * f + out),
        top + lerp(WAIST, HEM, k) - 0.014 * Math.abs(Math.sin(a * 14)) * smooth(0.94, 1, k),
        z + Math.cos(a) * (lerp(0.055, 0.096, Math.pow(k, 0.7)) * f + out),
      ];
    };
  b.use(M.paint(), SATIN);
  b.surf(56, 9, (u, k) => skirt(u, k), {
    closed: true,
    flip: true,
    shade: (u, k) => 1 - 0.3 * Math.pow(k, 0.6) * (0.5 - 0.5 * wave(u * TAU)) - 0.12 * (1 - smooth(0, 0.14, k)),
  });
  /* shoulders like a hanger, because there is one */
  const S = [
      [WAIST, 0.118, 0.055],
      [-0.2, 0.139, 0.066],
      [-0.11, 0.15, 0.064],
      [-0.062, 0.166, 0.04],
      [-0.02, 0.078, 0.036],
      [-0.01, 0.046, 0.033],
    ],
    body = (a: number, v: number, out = 0) => {
      const f = clamp(v) * (S.length - 1),
        i = Math.min(S.length - 2, Math.floor(f)),
        q = S[i].map((c, j) => lerp(c, S[i + 1][j], f - i));
      return [x + Math.sin(a) * (q[1] + out), top + q[0], z + Math.cos(a) * (q[2] + out)];
    };
  b.surf(24, 5, (u, v) => body(u * TAU, 1 - v), { closed: true, flip: true });
  for (const s of [1, -1]) {
    /* it begins inside the shoulder, so that there is a seam and not a step */
    const way = [
        [0.118, -0.046, 0.012],
        [0.139, -0.066, 0.031],
        [0.166, -0.12, 0.041],
        [0.194, -0.2, 0.041],
        [0.22, -0.34, 0.034],
        [0.233, -0.5, 0.042],
        [0.237, -0.6, 0.05],
        [0.232, -0.655, 0.024],
      ],
      arm = (u: number, v: number) => {
        const f = v * (way.length - 1),
          i = Math.min(way.length - 2, Math.floor(f)),
          q = way[i].map((c, j) => lerp(c, way[i + 1][j], f - i)),
          a = u * TAU;
        return [x + s * q[0] + Math.sin(a) * q[2], top + q[1], z + 0.006 + 0.012 * v + Math.cos(a) * q[2] * 0.85];
      };
    b.use(M.paint(), SATIN);
    b.surf(12, 14, arm, { closed: true, flip: true, shade: (u, v) => 0.84 + 0.16 * Math.cos(u * TAU) - 0.1 * smooth(0.86, 1, v) });
    laced(b, 14, 1, 0.8, 0.22, (u, v) => {
      const a = u * TAU;
      return [x + s * 0.232 + Math.sin(a) * lerp(0.025, 0.042, v), top - 0.65 - 0.052 * v, z + 0.018 + Math.cos(a) * lerp(0.021, 0.036, v)];
    });
  }
  /* lace: a yoke as far as the ribbon, a collar, and round the hem */
  laced(b, 12, 10, 0.95, 1, (u, v) => body((u - 0.5) * lerp(2.3, 0.8, v), 0.985 - v * 0.985, 0.0035));
  laced(b, 16, 1, 0.9, 0.24, (u, v) => {
    const a = u * TAU;
    return [x + Math.sin(a) * lerp(0.052, 0.046, v), top + lerp(0.04, -0.014, v), z + Math.cos(a) * lerp(0.041, 0.034, v)];
  });
  laced(b, 56, 1, 0.25, 0.8, (u, v) => skirt(u, lerp(0.905, 1, v), 0.004));
  b.use(M.paint(), LACE);
  for (let i = 0; i < 5; i++) {
    const p = body(0, 0.93 - i * 0.2, 0.008);
    b.sphere(p[0], p[1], p[2], 0.0055, 0.0055, 0.004, 6, 4);
  }
  /* something blue */
  b.col(BLUE);
  b.surf(24, 1, (u, v) => [x + Math.sin(u * TAU) * 0.127, top + WAIST + 0.014 - 0.028 * v, z + Math.cos(u * TAU) * 0.0645], {
    closed: true,
    flip: true,
  });
  for (const s of [1, -1]) {
    b.push().t(x + s * 0.021, top + WAIST, z + 0.069).rz(s * 0.3); // prettier-ignore
    b.sphere(0, 0, 0, 0.022, 0.011, 0.008, 9, 5);
    b.pop();
    b.push().t(x + s * 0.006, top + WAIST - 0.004, z + 0.068).rz(s * 0.07).rx(-0.055); // prettier-ignore
    b.box(0, s > 0 ? -0.36 : -0.42, 0, 0.015, s > 0 ? 0.36 : 0.42, 0.0025);
    b.pop();
  }
}

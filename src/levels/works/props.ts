// Small things that make a workplace: mugs, boots, jackets, tools. Origin on whatever they stand on, facing +z, drawn into the builder you pass.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { lerp, PI, rng, TAU } from '../../core/util';
import { aluM, chromeM, clothM, darkM, metalM, paintM, paneM, softM, woodM, type Dials, type Leds, type Paper } from './kit';
const china = () => mat(null, { rough: 0.25, key: 'china' });
export const mug = (b: Builder, x: number, y: number, z: number, col = '#efe8d6', o: { brush?: boolean; full?: boolean; yaw?: number } = {}) =>
  b.at(x, y, z, o.yaw ?? 0.6, () => {
    b.use(china(), col);
    b.cyl(0, 0, 0, 0.036, 0.04, 0.092, 12, { cap: false });
    b.cyl(0, 0.002, 0, 0.034, 0.034, 0.004, 12);
    b.tube(
      [
        [0.038, 0.075, 0],
        [0.066, 0.07, 0],
        [0.064, 0.03, 0],
        [0.036, 0.022, 0],
      ],
      0.0055,
      5,
      false,
    );
    b.use(darkM(), o.brush ? '#c8d8d8' : '#2a1608');
    b.cyl(0, o.full === false ? 0.012 : 0.066, 0, 0.036, 0.036, 0.003, 12);
    if (o.brush) {
      b.use(paintM(), '#3f8a8a');
      b.bar(0.012, 0.02, 0, 0.03, 0.165, 0.01, 0.004, 5);
      b.use(paintM(), '#f4f0e4');
      b.push().t(0.031, 0.166, 0.011).rz(-0.12);
      b.box(0, 0, 0.004, 0.009, 0.026, 0.014);
      b.pop();
    }
  });
export const thermos = (b: Builder, x: number, y: number, z: number, col = '#3f5a4a', tartan = true) =>
  b.at(x, y, z, 0, () => {
    b.use(metalM(), col);
    b.cyl(0, 0, 0, 0.046, 0.046, 0.2, 14);
    if (tartan) {
      b.use(paintM(), '#c8502f');
      for (const q of [0.05, 0.13]) b.cyl(0, q, 0, 0.0468, 0.0468, 0.012, 14, { cap: false });
    }
    b.use(darkM(), '#c8b890');
    b.cyl(0, 0.2, 0, 0.046, 0.03, 0.025, 14);
    b.use(aluM(), '#b8b4a8');
    b.cyl(0, 0.225, 0, 0.036, 0.038, 0.05, 14);
  });
export const pasty = (b: Builder, x: number, y: number, z: number, yaw = 0, bitten = false) =>
  b.at(x, y, z, yaw, () => {
    b.use(china(), '#e8e0cc');
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.005],
        [0.07, 0.006],
        [0.11, 0.018],
        [0.112, 0.02],
        [0.06, 0],
        [0.001, 0],
      ],
      18,
    );
    b.use(paintM(), '#c8904a');
    b.surf(
      12,
      6,
      (u, v) => {
        const a = lerp(0, PI, u),
          k = bitten ? Math.min(1, 0.5 + u * 1.2) : 1,
          q = Math.sin(v * PI);
        return [Math.cos(a) * 0.085 * k, 0.012 + 0.036 * q * (0.6 + 0.4 * Math.sin(a)), (v - 0.5) * 0.11 * Math.pow(Math.sin(a) + 0.02, 0.6)];
      },
      { flip: true },
    );
    if (bitten) {
      b.col('#8a5a30');
      b.sphere(-0.04, 0.026, 0, 0.012, 0.016, 0.03, 8, 6);
    }
  });
/**
 * Hangs from a hook at the origin and faces +z. `L`: how long. `W`: half as wide in a locker (0.72). `oil`: stiff and shiny, with a hood and clasps, for bad weather.
 * `hanger: false` when it hangs by its own loop, `zip: false` for buttons
 */
export const jacket = (
  b: Builder,
  col: string,
  o: { trim?: string; L?: number; W?: number; patch?: (b: Builder) => void; hanger?: boolean; thin?: number; oil?: boolean; zip?: boolean } = {},
) => {
  const L = o.L ?? 0.66,
    T = o.thin ?? 1,
    W = o.W ?? 1,
    dark = new THREE.Color(o.trim || new THREE.Color(col).multiplyScalar(0.6)),
    long = L > 0.7,
    cloth = o.oil ? paintM : softM;
  if (o.hanger !== false) {
    b.use(chromeM(), '#b8b4a8');
    b.tube(
      [
        [0.012, -0.012, 0],
        [0.012, 0.018, 0],
        [-0.004, 0.026, 0],
        [-0.014, 0.012, 0],
      ],
      0.003,
      4,
    );
    b.bar(0, -0.01, 0, 0, -0.06, 0, 0.003, 4);
  }
  /* neck, shoulders that slope, a little waist, a hem that swings */
  b.use(cloth(), col);
  b.surf(
    20,
    9,
    (u, v) => {
      const a = u * TAU,
        s = Math.sin(a),
        c = Math.cos(a),
        e = Math.pow(Math.abs(s), 1.5);
      if (v < 0.2) {
        const t = v / 0.2;
        return [s * lerp(0.062, 0.198, Math.sqrt(t)) * W, -0.045 - 0.028 * t - 0.058 * e * t, c * lerp(0.045, 0.07 * T, t)];
      }
      const t = (v - 0.2) / 0.8,
        fold = 0.007 * t * Math.sin(a * 7 + 1) * (long ? 1.8 : 1);
      return [
        s * (0.198 - 0.014 * Math.sin(PI * Math.min(1, t * 1.7)) + (long ? 0.05 : 0.016) * t * t + fold) * W,
        lerp(-0.073 - 0.058 * e, -0.06 - L, t),
        c * (0.07 + (long ? 0.045 : 0.026) * t) * T + fold,
      ];
    },
    { closed: true, flip: true, us: 3, vs: 4 },
  );
  /* sleeves with an elbow in them, and cuffs */
  for (const s of [1, -1]) {
    b.use(cloth(), col);
    b.tube(
      [
        [s * 0.165 * W, -0.112, 0],
        [s * 0.212 * W, -0.17, 0.006],
        [s * 0.236 * W, -0.32, 0.018],
        [s * 0.234 * W, -0.47, 0.046],
        [s * 0.222 * W, -0.585, 0.082],
      ],
      (t) => (0.06 - 0.012 * t) * (0.8 + 0.2 * Math.min(1, T)),
      9,
      false,
    );
    b.use(cloth(), dark);
    b.bar(s * 0.2225 * W, -0.575, 0.078, s * 0.2185 * W, -0.625, 0.096, 0.047, 9);
  }
  b.use(cloth(), dark);
  if (o.oil) {
    /* the hood hangs down behind, and three clasps shut it */
    b.col(new THREE.Color(col).multiplyScalar(0.82));
    b.sphere(0, -0.13, -0.075 * T, 0.115 * W, 0.12, 0.055, 12, 7);
    b.tube(
      [
        [-0.062 * W, -0.05, 0.045],
        [-0.085 * W, -0.035, -0.02],
        [0, -0.02, -0.062],
        [0.085 * W, -0.035, -0.02],
        [0.062 * W, -0.05, 0.045],
      ],
      0.022,
      7,
    );
  } else {
    b.tube(
      [
        [-0.03 * W, -0.082, 0.062],
        [-0.075 * W, -0.05, 0.02],
        [-0.055 * W, -0.032, -0.035],
        [0, -0.028, -0.05],
        [0.055 * W, -0.032, -0.035],
        [0.075 * W, -0.05, 0.02],
        [0.03 * W, -0.082, 0.062],
      ],
      0.017,
      7,
    );
    if (!long) b.box(0, -0.075 - L, 0, 0.42 * W, 0.045, 0.19 * T, { r: 0.02 });
  }
  /* the front: a strip down the middle, two pockets */
  const F = (y: number) => (0.072 + (long ? 0.045 : 0.026) * Math.min(1, Math.max(0, (-y - 0.1) / L))) * T;
  b.push()
    .t(0, -0.1, F(-0.1))
    .rx(-Math.atan2(F(-0.06 - L) - F(-0.1), L - 0.04));
  b.col(new THREE.Color(col).multiplyScalar(0.84));
  b.box(0.012, -L + 0.045, -0.002, 0.05, L - 0.06, 0.012, { r: 0.004 });
  b.use(chromeM(), '#c8c0a8');
  if (o.oil) for (let i = 0; i < 4; i++) b.box(0.0, -0.05 - (i * (L - 0.2)) / 3.4, 0.01, 0.036, 0.014, 0.006, { r: 0.003 });
  else if (o.zip !== false) b.box(-0.014, -L + 0.05, 0.008, 0.006, L - 0.08, 0.004);
  else {
    b.use(paintM(), dark);
    for (let i = 0; i < 5; i++) b.sphere(0.012, -0.03 - (i * (L - 0.12)) / 4.4, 0.009, 0.009, 0.009, 0.004, 8, 4);
  }
  b.use(cloth(), dark);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.108 * W, -L * 0.62, -0.012)
      .ry(s * 0.34);
    b.box(0, 0, 0, 0.1 * W, 0.028, 0.012, { r: 0.004 });
    b.pop();
  }
  b.pop();
  if (o.patch) {
    b.push().t(0, 0, 0.092 * T);
    o.patch(b);
    b.pop();
  }
};
export const boots = (b: Builder, x: number, y: number, z: number, yaw: number, col = '#4a3a2a', lace = '#c8b48a', gap = 0.12) =>
  b.at(x, y, z, yaw, () => {
    for (const s of [1, -1]) {
      b.push()
        .t((s * gap) / 2, 0, 0)
        .ry(s * 0.08);
      b.use(darkM(), '#1a1612');
      b.box(0, 0, 0.02, 0.092, 0.024, 0.27, { r: 0.01 });
      b.use(paintM(), col);
      b.box(0, 0.022, 0.085, 0.086, 0.062, 0.13, { r: 0.028 });
      b.box(0, 0.022, -0.04, 0.084, 0.1, 0.15, { r: 0.026 });
      b.cyl(0, 0.1, -0.052, 0.044, 0.05, 0.15, 12, { cap: false });
      b.use(darkM(), '#120e0a');
      b.cyl(0, 0.236, -0.052, 0.046, 0.046, 0.003, 12);
      b.use(paintM(), lace);
      for (let i = 0; i < 5; i++) b.box(0, 0.09 + i * 0.028, 0.03 - i * 0.012, 0.05, 0.005, 0.008);
      b.pop();
    }
  });
/** the shape of a low shoe: where its bottom, its top and its sides are, from the heel (0) to the toe (1) */
type Last = (v: number) => [z: number, half: number, low: number, high: number];
const soft = (k: number) => {
  const q = Math.min(1, Math.max(0, k));
  return q * q * (3 - 2 * q);
};
const onLast = (L: Last, a: number, v: number, out = 0, sq = 0.85) => {
  const [z, w, y0, y1] = L(v),
    s = Math.sin(a),
    c = Math.cos(a),
    h = (y1 - y0) / 2;
  return [Math.sign(s) * Math.pow(Math.abs(s), sq) * (w + out), (y0 + y1) / 2 + Math.sign(c) * Math.pow(Math.abs(c), sq) * (h + out), z];
};
const lasted = (b: Builder, L: Last, o: { a?: [number, number]; v?: [number, number]; out?: number; sq?: number; nu?: number; nv?: number } = {}) => {
  const [a0, a1] = o.a ?? [0, TAU],
    [v0, v1] = o.v ?? [0, 1];
  b.surf(o.nu ?? 14, o.nv ?? 12, (u, v) => onLast(L, lerp(a0, a1, u), lerp(v0, v1, v), o.out ?? 0, o.sq), { closed: !o.a, flip: true });
};
const pair = (b: Builder, x: number, y: number, z: number, yaw: number, gap: number, f: (side: number) => void) =>
  b.at(x, y, z, yaw, () => {
    for (const s of [1, -1]) {
      b.push()
        .t((s * gap) / 2, 0, 0)
        .ry(s * 0.09);
      f(s);
      b.pop();
    }
  });
/** a pair of heels, or only the right one (one: -1) */
export const heels = (b: Builder, x: number, y: number, z: number, yaw: number, col = '#6a3a24', trim = '#c89a3c', one = 0) => {
  const L: Last = (v) => {
    const y0 = 0.066 * (1 - soft(v / 0.62)) + 0.003,
      w = v < 0.7 ? lerp(0.017, 0.037, soft(v / 0.62)) : 0.037 * Math.sqrt(Math.max(0, 1 - ((v - 0.7) / 0.3) ** 2));
    return [
      lerp(-0.105, 0.122, v),
      w,
      y0,
      y0 + (v < 0.5 ? lerp(0.05, 0.021, soft(v / 0.5)) : lerp(0.021, 0.03, soft((v - 0.5) / 0.2)) * (v > 0.8 ? 1 - (v - 0.8) * 2.6 : 1)),
    ];
  };
  pair(b, x, y, z, yaw, 0.1, (s) => {
    if (one && s !== one) return;
    b.use(paintM(), col);
    lasted(b, L);
    b.cyl(0, 0.003, -0.09, 0.0085, 0.017, 0.07, 10);
    b.use(darkM(), '#2a1a12');
    lasted(b, L, { a: [-1.0, 1.0], v: [0.07, 0.6], out: 0.0014, nu: 6, nv: 8 });
    b.cyl(0, 0, -0.09, 0.0095, 0.0095, 0.004, 10);
    b.use(paintM(), trim);
    const q = onLast(L, 0, 0.67, 0.002);
    b.box(0, q[1] - 0.002, q[2], 0.03, 0.007, 0.012, { r: 0.003 });
  });
};
/** a pair of canvas sneakers. paint: what somebody has dropped on them */
export const sneakers = (b: Builder, x: number, y: number, z: number, yaw: number, col = '#8a7a5c', sole = '#d8d0bc', paint?: string) => {
  const w = (v: number) =>
      v < 0.08
        ? lerp(0.024, 0.034, v / 0.08)
        : v < 0.68
          ? lerp(0.034, 0.046, soft((v - 0.08) / 0.55))
          : 0.046 * Math.sqrt(Math.max(0, 1 - ((v - 0.68) / 0.32) ** 2)),
    L: Last = (v) => [lerp(-0.12, 0.146, v), w(v), 0.012, v < 0.42 ? lerp(0.094, 0.078, soft(v / 0.42)) : lerp(0.078, 0.04, soft((v - 0.42) / 0.5))],
    low: Last = (v) => [lerp(-0.124, 0.15, v), w(v) + 0.004, 0, 0.026];
  pair(b, x, y, z, yaw, 0.112, (s) => {
    b.use(paintM(), sole);
    lasted(b, low, { sq: 0.45, nu: 16 });
    lasted(b, L, { v: [0.84, 1], out: 0.0022, nv: 5 });
    b.use(clothM(), col);
    lasted(b, L);
    b.use(darkM(), '#1c1612');
    lasted(b, L, { a: [-0.95, 0.95], v: [0.05, 0.4], out: 0.0014, nu: 6, nv: 6 });
    b.use(paintM(), '#efe8d8');
    for (let i = 0; i < 5; i++) {
      const q = onLast(L, 0, 0.47 + i * 0.075, 0.002);
      b.box(0, q[1] - 0.002, q[2], 0.044 - i * 0.003, 0.004, 0.006);
    }
    if (!paint) return;
    b.use(paintM(), paint);
    const r = rng(s + 5);
    for (let i = 0; i < 9; i++) {
      const q = onLast(L, r.r(-1, 1), r.r(0.55, 0.92), 0.0026),
        k = r.r(0.002, 0.0065);
      b.sphere(q[0], q[1], q[2], k, 0.0016, k * r.r(1, 1.7), 7, 4);
    }
  });
};
/** a sleeping bag along z, head at -z. rolled: tied up for the day */
export const sleepingBag = (b: Builder, col = '#3f6a5a', lining = '#c8602f', rolled = false) => {
  b.use(clothM(), col);
  if (rolled) {
    b.push()
      .t(-0.32, 0.13, 0)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.125, 0.125, 0.64, 16);
    b.col(lining);
    b.cyl(0, -0.002, 0, 0.07, 0.07, 0.644, 12);
    b.use(paintM(), '#e4dac2');
    for (const q of [0.16, 0.46]) b.cyl(0, q, 0, 0.128, 0.128, 0.02, 16, { cap: false });
    b.pop();
    return;
  }
  b.surf(
    14,
    22,
    (u, v) => {
      const x = (u - 0.5) * 2,
        w = lerp(0.36, 0.27, v),
        e = Math.pow(Math.abs(x), 4),
        q = 0.075 * (1 - e) * (0.75 + 0.25 * Math.sin(v * 46)) + 0.02 * Math.sin(v * 9 + u * 6) * (1 - e);
      return [x * w + 0.03 * Math.sin(v * 5), 0.012 + Math.max(0, q), -0.5 + v * 1.5];
    },
    { flip: true, us: 1, vs: 2 },
  );
  /* thrown open at the top */
  b.use(clothM(), lining);
  b.surf(
    10,
    8,
    (u, v) => {
      const x = lerp(-0.36, 0.34, u);
      return [x + 0.1 * v * (u - 0.2), 0.016 + 0.03 * Math.sin(u * 7 + v * 4) * v + 0.03 * Math.sin(v * PI), -0.52 + v * 0.42];
    },
    { flip: true },
  );
  b.col(col);
  b.tube(
    [
      [-0.37, 0.05, -0.1],
      [-0.1, 0.09, -0.06],
      [0.16, 0.085, -0.1],
      [0.36, 0.045, -0.04],
    ],
    0.042,
    8,
  );
};
export const pillow = (b: Builder, x: number, y: number, z: number, yaw = 0, col = '#e8e0cc', w = 0.5) =>
  b.at(x, y, z, yaw, () => {
    b.use(clothM(), col);
    b.surf(
      12,
      8,
      (u, v) => {
        const a = u * TAU,
          q = (v - 0.5) * PI,
          c = Math.cos(q),
          k = 1 - 0.12 * Math.pow(Math.abs(Math.sin(2 * a)), 2);
        return [
          Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6) * c * (w / 2) * k,
          0.06 + Math.sin(q) * 0.055,
          Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.6) * c * 0.17 * k,
        ];
      },
      { closed: true },
    );
  });
/** a wall switch. on: which way it points */
export const wallSwitch = (b: Builder, x: number, y: number, z: number, on = true) => {
  b.use(paintM(), '#e0d4b8');
  b.box(x, y, z + 0.003, 0.075, 0.115, 0.006, { r: 0.002 });
  b.use(darkM(), '#efe8d6');
  b.push()
    .t(x, y + 0.057, z + 0.01)
    .rx(on ? -0.5 : 0.5);
  b.box(0, -0.012, 0, 0.012, 0.024, 0.014);
  b.pop();
};
export const extinguisher = (b: Builder, x: number, y: number, z: number, yaw = 0) =>
  b.at(x, y, z, yaw, () => {
    b.use(darkM(), '#a8281c');
    b.cyl(0, 0, 0, 0.075, 0.075, 0.42, 14);
    b.sphere(0, 0.42, 0, 0.075, 0.05, 0.075, 14, 6);
    b.use(chromeM(), '#b8b4a8');
    b.cyl(0, 0.46, 0, 0.02, 0.02, 0.05, 8);
    b.box(0.03, 0.5, 0, 0.12, 0.014, 0.02);
    b.use(darkM(), '#1c1a18');
    b.tube(
      [
        [-0.02, 0.49, 0],
        [-0.1, 0.44, 0.02],
        [-0.095, 0.2, 0.04],
        [-0.07, 0.1, 0.05],
      ],
      0.01,
      6,
    );
    b.use(paintM(), '#efe6d0');
    b.box(0, 0.2, 0.072, 0.07, 0.1, 0.006);
  });
export const wasteBin = (b: Builder, x: number, y: number, z: number, col = '#5a6a5e', full = 2) => {
  b.use(metalM(), col);
  b.cyl(x, y, z, 0.11, 0.14, 0.3, 14, { cap: false });
  b.cyl(x, y + 0.004, z, 0.11, 0.11, 0.005, 14);
  b.use(darkM(), '#23211d');
  b.cyl(x, y + 0.24, z, 0.132, 0.132, 0.002, 14);
  b.use(paintM(), '#e4dcc8');
  const r = rng(x * 9 + z);
  for (let i = 0; i < full; i++) b.sphere(x + r.r(-0.05, 0.05), y + 0.27 + i * 0.015, z + r.r(-0.05, 0.05), 0.045, 0.035, 0.04, 6, 4);
};
export const headphones = (b: Builder, x: number, y: number, z: number, yaw = 0) =>
  b.at(x, y, z, yaw, () => {
    b.use(darkM(), '#23211f');
    b.push().rx(-1.25);
    const p: number[][] = [];
    for (let i = 0; i <= 10; i++) p.push([Math.cos((i / 10) * PI) * 0.085, Math.sin((i / 10) * PI) * 0.1, 0]);
    b.tube(p, 0.008, 6);
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.085, -0.01, 0)
        .rz(PI / 2);
      b.cyl(0, -0.018, 0, 0.042, 0.038, 0.036, 14);
      b.pop();
    }
    b.pop();
  });
/** a flat reel on its side: axis +z */
export const reel = (b: Builder, x: number, y: number, z: number, R = 0.125, tape = 0.8, col = '#c8c0a8') => {
  b.push()
    .t(x, y, z)
    .rx(PI / 2);
  b.use(darkM(), '#3a2418');
  b.cyl(0, 0.003, 0, R * lerp(0.36, 0.94, tape), R * lerp(0.36, 0.94, tape), 0.008, 22);
  b.use(aluM(), col);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    b.push().ry(a);
    b.box(0, 0.011, R * 0.62, R * 0.34, 0.002, R * 0.72, { r: 0.001 });
    b.pop();
  }
  b.cyl(0, 0.0, 0, R * 0.32, R * 0.32, 0.015, 14);
  b.use(chromeM(), '#d8d4c8');
  b.cyl(0, 0.014, 0, 0.012, 0.01, 0.014, 8);
  b.pop();
};
/** a wire milk crate of records standing up. faces: how many you see from the front */
export const lpCrate = (b: Builder, x: number, y: number, z: number, yaw: number, seed = 1, n = 26, col = '#a8402c') =>
  b.at(x, y, z, yaw, () => {
    const r = rng(seed * 3 + 2),
      W = 0.36,
      D = 0.34,
      H = 0.27;
    b.use(darkM(), col);
    for (const q of [0.0, 0.1, 0.24]) {
      for (const s of [1, -1]) {
        b.box(0, q, (s * D) / 2, W, 0.025, 0.012);
        b.box((s * W) / 2, q, 0, 0.012, 0.025, D);
      }
    }
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box((sx * W) / 2, 0, (sz * D) / 2, 0.03, H, 0.03);
    b.box(0, 0.004, 0, W, 0.008, D);
    const cs = ['#7a2f2a', '#2f4a5a', '#c9a24a', '#e0d4b4', '#3f5a40', '#6a3f5a', '#c8602f', '#8a7a5a', '#a8b0a4'];
    for (let i = 0; i < n; i++) {
      const q = -D / 2 + 0.03 + (i / n) * (D - 0.06);
      b.use(paintM(), r.pick(cs));
      b.push()
        .t(r.r(-0.004, 0.004), 0.012, q)
        .rx(-0.1 - 0.12 * (i / n));
      b.box(0, 0, 0, 0.314, 0.314, 0.004);
      if (i === n - 1) {
        b.col(r.pick(cs));
        b.box(0, 0.09, 0.003, 0.2, 0.16, 0.002);
        b.col('#f0e6cc');
        b.box(0, 0.262, 0.003, 0.24, 0.03, 0.002);
      }
      b.pop();
    }
  });
export const plant = (b: Builder, x: number, y: number, z: number, s = 1, pot = '#a8553a', seed = 1, dead = false) =>
  b.at(x, y, z, seed, () => {
    const r = rng(seed);
    b.use(paintM(), pot);
    b.cyl(0, 0, 0, 0.05 * s, 0.07 * s, 0.1 * s, 12);
    b.use(paintM(), '#2a1e14');
    b.cyl(0, 0.098 * s, 0, 0.066 * s, 0.066 * s, 0.004, 12);
    b.use(mat(null, { rough: 0.7, side: THREE.DoubleSide, key: 'w-leaf' }), dead ? '#8a7a4a' : '#3f6a3a');
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        L = r.r(0.12, 0.24) * s,
        u = r.r(0.5, 1.2) * (dead ? 0.4 : 1),
        w = 0.022 * s;
      b.push()
        .t(0, 0.1 * s, 0)
        .ry(a);
      b.surf(1, 4, (p, q) => [(p - 0.5) * 2 * w * Math.sin(q * PI * 0.92 + 0.12), Math.sin(q * 1.7) * L * u, q * L * (0.5 + q * 0.4)], {
        flip: true,
      });
      b.pop();
    }
  });
/** steel chair that folds */
export const foldChair = (b: Builder, x: number, y: number, z: number, yaw: number, col = '#6a746a', solid = true) =>
  b.at(x, y, z, yaw, () => {
    b.use(metalM(), col);
    for (const s of [1, -1]) {
      b.bar(s * 0.2, 0, 0.22, s * 0.19, 0.84, -0.2, 0.011, 6);
      b.bar(s * 0.18, 0, -0.24, s * 0.18, 0.44, 0.14, 0.011, 6);
    }
    b.box(0, 0.43, 0, 0.38, 0.022, 0.38, { r: 0.008 });
    b.push().t(0, 0.62, -0.115).rx(-0.27);
    b.box(0, 0, 0, 0.37, 0.18, 0.016, { r: 0.007 });
    b.pop();
    if (solid) b.solid(0, 0, 0, 0.42, 0.85, 0.44, { nocam: true });
  });
/** small table radio with a handle and an aerial. Its dial glows on its own (give it a lamp in `leds`) */
export const radio = (b: Builder, x: number, y: number, z: number, yaw: number, leds?: Leds, g = 0, col = '#c8b48a') =>
  b.at(x, y, z, yaw, () => {
    b.use(darkM(), col);
    b.box(0, 0, 0, 0.27, 0.16, 0.085, { r: 0.018 });
    b.use(aluM(), '#8a8272');
    b.box(-0.05, 0.02, 0.043, 0.15, 0.12, 0.004, { r: 0.002 });
    b.use(darkM(), '#23201c');
    for (let i = 0; i < 7; i++) b.box(-0.05, 0.03 + i * 0.015, 0.046, 0.13, 0.006, 0.002);
    b.box(0.08, 0.095, 0.043, 0.08, 0.042, 0.003);
    leds?.put(b, 0.08, 0.116, 0.045, 0.07, 0.022, '#ffb45e', 1.6, { g, d: 0.001 });
    b.use(chromeM(), '#c8c4b8');
    for (const q of [0.06, 0.1]) {
      b.push()
        .t(q, 0.05, 0.043)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.015, 0.013, 0.014, 10);
      b.pop();
    }
    b.bar(0.11, 0.155, -0.02, 0.2, 0.46, -0.05, 0.0025, 4);
  });
export const speaker = (b: Builder, x: number, y: number, z: number, yaw: number, H = 0.36) =>
  b.at(x, y, z, yaw, () => {
    b.use(woodM(), '#6a3f24');
    b.box(0, 0, 0, H * 0.72, H, H * 0.6, { r: 0.008 });
    b.use(clothM(), '#4a4438');
    b.box(0, H * 0.06, H * 0.3, H * 0.62, H * 0.88, 0.012, { r: 0.004 });
    b.use(darkM(), '#1c1a17');
    b.push()
      .t(0, H * 0.36, H * 0.315)
      .rx(PI / 2);
    b.cyl(0, 0, 0, H * 0.24, H * 0.24, 0.003, 20);
    b.pop();
  });
export const stepStool = (b: Builder, x: number, y: number, z: number, yaw: number, col = '#8a4a34') =>
  b.at(x, y, z, yaw, () => {
    b.use(woodM(), col);
    b.box(0, 0.2, 0.12, 0.38, 0.025, 0.2);
    b.box(0, 0.4, -0.08, 0.38, 0.025, 0.2);
    for (const s of [1, -1]) {
      b.box(s * 0.175, 0, 0.12, 0.024, 0.2, 0.18);
      b.box(s * 0.175, 0, -0.08, 0.024, 0.4, 0.18);
    }
    b.solid(0, 0, 0, 0.4, 0.42, 0.4, { nocam: true });
  });
export const broom = (b: Builder, x: number, y: number, z: number, yaw: number, lean = 0.14) =>
  b.at(x, y, z, yaw, () => {
    b.push().rx(-lean);
    b.use(woodM(), '#c89a5a');
    b.cyl(0, 0.2, 0, 0.012, 0.012, 1.15, 7);
    b.use(paintM(), '#a8302a');
    b.box(0, 0.2, 0, 0.1, 0.04, 0.04, { r: 0.01 });
    b.use(clothM(), '#c8a85a');
    b.prism(
      [
        [-0.14, 0],
        [0.14, 0],
        [0.06, 0.2],
        [-0.06, 0.2],
      ],
      -0.022,
      0.022,
    );
    b.pop();
  });
export const bucket = (b: Builder, x: number, y: number, z: number, col = '#8a9290') =>
  b.at(x, y, z, 0.4, () => {
    b.use(mat('metal', { rough: 0.8, side: THREE.DoubleSide }), col);
    b.cyl(0, 0, 0, 0.105, 0.145, 0.26, 18, { cap: false });
    b.cyl(0, 0.004, 0, 0.105, 0.105, 0.004, 18);
    b.use(chromeM(), '#a8a8a0');
    b.tube(
      [
        [-0.146, 0.24, 0],
        [-0.13, 0.2, 0.1],
        [0, 0.15, 0.165],
        [0.13, 0.2, 0.1],
        [0.146, 0.24, 0],
      ],
      0.004,
      5,
    );
  });
/** a coil of cable lying flat */
export const coil = (b: Builder, x: number, y: number, z: number, R = 0.2, col = '#1c1a18', n = 4, r = 0.012) => {
  b.use(darkM(), col);
  const p: number[][] = [];
  for (let i = 0; i <= n * 16; i++) {
    const a = (i / 16) * TAU,
      q = R * (0.86 + 0.14 * Math.sin(i * 0.7));
    p.push([x + Math.cos(a) * q, y + r + Math.floor(i / 16) * r * 1.5, z + Math.sin(a) * q]);
  }
  b.tube(p, r, 5);
};
/** a rope or cable through points, hanging a little between them */
export const sag = (b: Builder, a: number[], c: number[], d: number, r = 0.008, col = '#1c1a18', n = 10) => {
  b.use(darkM(), col);
  const p: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.push([lerp(a[0], c[0], t), lerp(a[1], c[1], t) - 4 * d * t * (1 - t), lerp(a[2], c[2], t)]);
  }
  b.tube(p, r, 5);
};
/** glass bottles of pop. n in a row along x */
export const bottles = (b: Builder, x: number, y: number, z: number, n = 3, cols = ['#c8602f', '#5a3a6a', '#6a3a1a', '#8ab04a']) => {
  for (let i = 0; i < n; i++) {
    b.use(paneM(), cols[i % cols.length]);
    b.lathe(
      x + i * 0.075,
      y,
      z,
      [
        [0.026, 0.002],
        [0.027, 0.12],
        [0.011, 0.17],
        [0.011, 0.21],
      ],
      10,
    );
    b.use(paintM(), cols[i % cols.length]);
    b.cyl(x + i * 0.075, y + 0.003, z, 0.022, 0.022, 0.09, 8);
  }
};
/** a nineteen inch rack full of equipment. ch: first needle of its dials */
export const gearRack = (
  b: Builder,
  x: number,
  z: number,
  yaw: number,
  o: { H?: number; W?: number; seed: number; leds: Leds; dials: Dials; ch: number; g?: number; col?: string; paper?: [Paper, string] },
) =>
  b.at(x, 0, z, yaw, () => {
    const r = rng(o.seed * 31 + 7),
      W = o.W ?? 0.56,
      H = o.H ?? 2.05,
      g = o.g ?? 1;
    let ch = o.ch;
    b.use(metalM(), o.col || '#4a5450');
    b.box(0, 0, 0, W, H, 0.5, { r: 0.01, solid: true });
    b.use(chromeM(), '#8a8c84');
    for (const s of [1, -1]) for (let q = 0.16; q < H - 0.1; q += 0.19) b.box(s * (W / 2 - 0.026), q, 0.262, 0.008, 0.008, 0.003);
    let y = 0.1,
      last = -1;
    while (y < H - 0.12) {
      let k = Math.floor(r() * 5);
      if (k === last) k = (k + 1) % 5;
      last = k;
      const h = Math.min(H - 0.06 - y, [0.2, 0.26, 0.12, 0.16, 0.22][k]);
      b.use(metalM(), r.pick(['#2c3230', '#5a625c', '#3c4440', '#6a6a58', '#35424a']));
      b.box(0, y, 0.252, W - 0.05, h - 0.012, 0.016, { r: 0.003 });
      const m = y + h / 2 - 0.006;
      if (k === 0) {
        for (let i = 0; i < 4; i++) {
          b.use(darkM(), '#14130f');
          b.push()
            .t(-W / 2 + 0.1 + i * ((W - 0.2) / 3), m - 0.02, 0.26)
            .rx(PI / 2);
          b.cyl(0, 0, 0, 0.022, 0.019, 0.022, 12);
          b.pop();
          b.use(paintM(), '#e8e0cc');
          b.box(-W / 2 + 0.1 + i * ((W - 0.2) / 3), m - 0.004, 0.2825, 0.003, 0.014, 0.001);
        }
        for (let i = 0; i < 8; i++)
          o.leds.put(b, -W / 2 + 0.09 + i * ((W - 0.18) / 7), m + 0.055, 0.26, 0.008, 0.008, i < 5 ? '#5aff8a' : '#ffb03a', r() < 0.7 ? 2.2 : 0.2, {
            g,
          });
      } else if (k === 1 && ch < o.ch + 2) {
        o.dials.vu(b, -0.12, m, 0.262, 0.19, ch++);
        o.dials.round(b, 0.13, m, 0.26, 0.068, ch++, { red: 0.78, d: 0.012 });
      } else if (k === 2 || k === 1) {
        for (let i = 0; i < 12; i++)
          o.leds.put(
            b,
            -W / 2 + 0.08 + i * ((W - 0.16) / 11),
            m,
            0.26,
            0.01,
            0.01,
            r.pick(['#ff4a2a', '#5aff8a', '#ffb03a', '#5aff8a']),
            r() < 0.75 ? 2.3 : 0.2,
            { g, r: r() < 0.35 ? 21.5 + r() * 5 : 0, ph: r() },
          );
      } else if (k === 3) {
        b.use(darkM(), '#121110');
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 14; j++) b.box(-W / 2 + 0.07 + j * ((W - 0.14) / 13), m - 0.045 + i * 0.04, 0.261, 0.011, 0.011, 0.003);
        for (let i = 0; i < 4; i++) {
          const p = -W / 2 + 0.07 + r.i(0, 6) * ((W - 0.14) / 13),
            q = p + r.i(3, 7) * ((W - 0.14) / 13);
          b.use(darkM(), r.pick(['#c8402c', '#e8b84a', '#2f5a8a', '#e8e0cc']));
          b.tube(
            [
              [p, m + 0.04, 0.262],
              [p, m + 0.02, 0.31],
              [(p + q) / 2, m - 0.1 - r() * 0.05, 0.325],
              [q, m - 0.02, 0.31],
              [q, m, 0.262],
            ],
            0.0055,
            5,
          );
        }
      } else {
        b.use(darkM(), '#16161a');
        for (let i = 0; i < 6; i++) b.box(0, m - 0.075 + i * 0.026, 0.261, W - 0.18, 0.01, 0.003);
        o.leds.put(b, W / 2 - 0.06, m, 0.26, 0.012, 0.012, '#ff5a3a', 2.6, { g, r: 1.1 + r(), ph: r() });
      }
      y += h;
    }
  });

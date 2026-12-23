// What people wear, where it hangs and where it is put away. Passed on by int.ts: N.coat, N.pegs, N.wardrobe ...
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { damp, lerp, PI, TAU } from '../core/util';
import type { World } from '../core/world';
import type { Actor } from '../actors/actor';
import { at, blk, ch, cloth, dial, fab, gloss, lacquer, linen, P, pt, put, shade, small, wood, ball } from './base';
type B = Builder;
// ---------- clothes, on hooks and on the floor
export interface CoatO {
  c?: string;
  /** length, and how big the person is: 1 = a grown woman */
  L?: number;
  k?: number;
  hood?: boolean;
  /** second colour: collar, stripes on a jacket */
  c2?: string;
  kind?: 'coat' | 'parka' | 'plaid' | 'slicker';
  /** three big buttons of this colour instead of four small dark ones */
  btn?: string;
  /** a pale film on the shoulders: nobody has worn it for a long time */
  dust?: boolean;
}
/** a coat on a hook. The hook is at x, y, z; the wall is behind it, at -z */
export const coat = (b: B, x: number, y: number, z: number, o: CoatO = {}) => {
  const L = o.L ?? 0.86,
    k = o.k ?? 1,
    c = o.c || '#3c5a6a',
    m = o.kind === 'slicker' ? gloss() : cloth(),
    sway = Math.sin(x * 7 + z * 13 + L * 5);
  b.push()
    .t(x, y, z)
    .rz(sway * 0.03);
  b.use(m, c);
  const half = (v: number) =>
    (v < 0.1 ? lerp(0.03, 0.15, v / 0.1) : v < 0.24 ? lerp(0.15, 0.185, (v - 0.1) / 0.14) : lerp(0.185, 0.23, (v - 0.24) / 0.76)) * k;
  b.surf(
    16,
    8,
    (u, v) => {
      const a = u * TAU,
        e = v * v,
        f = 1 + 0.1 * Math.sin(a * 5 + sway * 2) * e,
        w = half(v) * f,
        d = (0.034 + 0.05 * Math.min(1, v * 3)) * (0.8 + 0.2 * k) * f;
      return [Math.sin(a) * w, 0.015 - v * L, Math.cos(a) * d + d * 0.72];
    },
    {
      closed: true,
      flip: true,
      shade: (u, v) =>
        (o.dust && v < 0.3 ? 1.32 - v : 1) * (0.86 + 0.14 * Math.cos(u * TAU)) * (o.kind === 'plaid' && Math.floor(v * 9) % 2 ? 0.55 : 1),
    },
  );
  for (const s of [1, -1])
    b.tube(
      [
        /* the first one is the round of the shoulder */
        [s * 0.112 * k, -0.058 * L, 0.055 * k],
        [s * 0.148 * k, -0.1 * L, 0.058 * k],
        [s * 0.19 * k, -0.2 * L - 0.02, 0.065 * k],
        [s * 0.215 * k, -0.42 * L - 0.04, 0.075 * k],
        [s * 0.21 * k, -0.62 * L - 0.02, 0.09 * k],
      ],
      (t) => (0.056 - 0.014 * t) * k * (t < 0.1 ? 0.35 : 1),
      8,
    );
  b.col(o.c2 || shade(c, 0.72));
  if (o.hood)
    b.surf(
      10,
      5,
      (u, v) => {
        const a = u * TAU;
        return [
          Math.sin(a) * 0.105 * k * Math.sin(v * PI * 0.8 + 0.25),
          -0.02 - v * 0.2 * k,
          0.075 * k + Math.cos(a) * 0.055 * k * Math.sin(v * PI * 0.8 + 0.3) + 0.045 * k,
        ];
      },
      { closed: true, flip: true },
    );
  else
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.052 * k, -0.075 * k, 0.09 * k)
        .rz(s * 0.42);
      b.box(0, -0.05 * k, 0, 0.055 * k, 0.12 * k, 0.012, { r: 0.004 });
      b.pop();
    }
  small(b, () => {
    /* the buttons follow the cloth, or half of them sink into it */
    const front = (v: number) => 1.72 * (0.034 + 0.05 * Math.min(1, v * 3)) * (0.8 + 0.2 * k) * (1 + 0.1 * Math.sin(sway * 2) * v * v);
    b.use(pt(), shade(c, 0.45));
    b.tube(
      [0.14, 0.35, 0.6, 0.98].map((v) => [0.012 * k, 0.015 - v * L, front(v)]),
      0.0028,
      4,
    );
    b.use(gloss(), o.btn || (o.kind === 'parka' ? '#c8a24a' : '#2a221a'));
    for (let i = 0; i < (o.btn ? 3 : 4); i++) {
      const v = 0.215 + i * (o.btn ? 0.24 : 0.17);
      dial(b, -0.018 * k, 0.015 - L * v, front(v) + 0.002, o.btn ? 0.015 : 0.0095, 0.007, 10);
    }
  });
  b.pop();
};
/** a board with hooks and what hangs on them, first hook at -x. Leave one `null` and it stays bare. Hooks that are close together (`gap`) make the coats hang
 * a little sideways, one in front of the other, with their buttons towards +x; `turn` says how far, and -0.5 is the other way */
export const pegs = (w: World, p: P, list: (CoatO | null)[], o: { gap?: number; col?: string; shelf?: boolean; turn?: number } = {}) =>
  at(w, p, (b) => {
    const g = o.gap ?? 0.2,
      n = list.length,
      W = g * n,
      a = o.turn ?? (n > 1 ? 0.62 * Math.min(1, Math.max(0, (0.36 - g) / 0.16)) : 0);
    b.use(wood(), o.col || '#8a5a34');
    b.box(0, -0.06, 0.012, W + 0.06, 0.11, 0.022, { r: 0.006 });
    if (o.shelf) {
      b.box(0, 0.13, 0.11, W + 0.1, 0.022, 0.24, { r: 0.006 });
      for (const s of [1, -1]) b.box(s * (W / 2 - 0.02), 0.03, 0.07, 0.022, 0.1, 0.14);
    }
    list.forEach((c, i) => {
      const x = -W / 2 + g * (i + 0.5);
      small(b, () => {
        b.use(ch(), '#b89a5a');
        b.tube(
          [
            [x, -0.02, 0.02],
            [x, -0.035, 0.055],
            [x, 0.005, 0.075],
          ],
          0.0065,
          6,
        );
        ball(b, x, 0.012, 0.076, 0.011, 7);
      });
      if (!c) return;
      b.push()
        .t(x, -0.012, 0.03)
        .ry(a)
        .s(1 - 0.12 * Math.abs(a), 1, 1 - 0.3 * Math.abs(a));
      coat(b, 0, 0, 0, c);
      b.pop();
    });
  });
export interface ShoeO {
  kind?: 'rubber' | 'work' | 'shoe' | 'sneaker' | 'slipper';
  c?: string;
  /** 1 = a grown man */
  s?: number;
  dust?: boolean;
  sole?: string;
  /** one has fallen over */
  tip?: boolean;
}
/** a pair, toes towards +z */
export const boots = (b: B, x: number, y: number, z: number, yaw = 0, o: ShoeO = {}) =>
  put(b, x, y, z, yaw, () => {
    const s = o.s ?? 1,
      K = o.kind || 'rubber',
      c = o.c || (K === 'rubber' ? '#2c3a34' : '#5a3a22'),
      top = { rubber: 0.27, work: 0.17, shoe: 0.075, sneaker: 0.09, slipper: 0.05 }[K] * s,
      m = K === 'rubber' || K === 'shoe' ? gloss() : K === 'slipper' ? fab() : pt(),
      q = o.dust ? 1.45 : 1;
    for (const e of [1, -1]) {
      b.push()
        .t(e * 0.058 * s, 0, e * 0.012)
        .ry(e * 0.09);
      if (o.tip && e > 0) b.t(0.05 * s, 0.045 * s, 0.02).rz(-PI / 2 + 0.12);
      b.use(pt(), o.sole || (K === 'sneaker' ? '#e8e2d2' : shade(c, 0.5)));
      b.box(0, 0, 0.035 * s, 0.088 * s, 0.022 * s, 0.27 * s, { r: 0.01 });
      if (K === 'shoe' || K === 'work') b.box(0, 0, -0.065 * s, 0.076 * s, 0.026 * s, 0.07 * s);
      b.use(m, shade(c, q));
      b.surf(
        10,
        5,
        (u, v) => {
          const a = u * TAU,
            t = Math.sin(v * PI * 0.5);
          return [
            Math.sin(a) * 0.044 * s * (1 - 0.86 * v * v),
            (0.018 + 0.068 * t) * s,
            (0.035 + Math.cos(a) * 0.128 * (1 - 0.75 * v) - 0.012 * v) * s,
          ];
        },
        { closed: true },
      );
      b.surf(
        10,
        2,
        (u, v) => {
          const a = u * TAU,
            r = (K === 'rubber' ? 0.05 : 0.041) * s;
          return [Math.sin(a) * r, 0.03 * s + v * (top - 0.0), -0.045 * s + Math.cos(a) * r * 1.12];
        },
        { closed: true },
      );
      /* what you look into: a dark lining a little below the edge */
      b.use(blk(), K === 'slipper' ? '#6a5a4a' : '#16130f');
      const r = (K === 'rubber' ? 0.05 : 0.041) * s;
      b.cyl(0, top + 0.03 * s - 0.009, -0.045 * s, r * 1.02, r * 1.02, 0.004, 10);
      if (K !== 'rubber' && K !== 'slipper') {
        b.use(pt(), K === 'sneaker' || o.c === '#f2efe6' ? '#d8d4c8' : '#2a1c10');
        for (let i = 0; i < 3; i++) b.box(0, (0.075 - i * 0.012) * s, (0.02 + i * 0.026) * s, 0.052 * s, 0.006, 0.006);
      }
      b.pop();
    }
  });
/** a towel on a hook at x, y, z; the wall is at -z */
export const towel = (b: B, x: number, y: number, z: number, o: { c?: string; c2?: string; L?: number; W?: number } = {}) => {
  const L = o.L ?? 0.72,
    W = o.W ?? 0.3;
  b.push().t(x, y, z);
  b.use(cloth(), o.c || '#c8d4cc');
  const f = (u: number, v: number, k = 1) => {
    const e = Math.min(1, v * 2.4),
      q = (u - 0.5) * W * lerp(0.12, 1, e) * k;
    return [q, 0.01 - v * L * (0.86 + 0.14 * Math.cos((u - 0.5) * 5)), 0.045 + 0.022 * Math.sin(u * 17 + 1) * (0.4 + e * 0.6) + 0.012 * e];
  };
  b.surf(16, 7, (u, v) => f(u, v), { flip: false, shade: (u, v) => 0.86 + 0.14 * Math.sin(u * 17 + 1) + (v > 0.99 ? -0.1 : 0) });
  if (o.c2) {
    b.col(o.c2);
    for (const q of [0.8, 0.88])
      b.surf(16, 1, (u, v) => {
        const a = f(u, q + v * 0.035);
        return [a[0], a[1], a[2] + 0.003];
      });
  }
  b.pop();
};
/** a dress or a uniform on a hanger. x, y, z is the hook the hanger hangs from; the wall is at -z */
export const dress = (b: B, x: number, y: number, z: number, o: { c?: string; L?: number; k?: number; collar?: string; pin?: string } = {}) => {
  const L = o.L ?? 1.0,
    k = o.k ?? 1,
    c = o.c || '#dfe6e4';
  b.push().t(x, y, z);
  small(b, () => {
    b.use(ch(), '#a8a498');
    b.tube(
      [
        [0.012, 0.005, 0.03],
        [0, 0.03, 0.03],
        [-0.018, 0.005, 0.03],
        [0, -0.03, 0.03],
        [0, -0.05, 0.03],
      ],
      0.0028,
      5,
    );
    b.use(wood(), '#b8895a');
    for (const s of [1, -1]) b.bar(0, -0.048, 0.03, s * 0.185 * k, -0.098, 0.03, 0.009, 6);
  });
  b.use(cloth(), c);
  b.surf(
    18,
    8,
    (u, v) => {
      const a = u * TAU,
        /* shoulders, waist, skirt */
        w = (v < 0.1 ? lerp(0.075, 0.19, v / 0.1) : v < 0.42 ? lerp(0.19, 0.138, (v - 0.1) / 0.32) : lerp(0.138, 0.245, (v - 0.42) / 0.58)) * k,
        d = v < 0.1 ? 0.026 : lerp(0.045, 0.075, v),
        f = 1 + 0.13 * Math.sin(a * 6) * Math.max(0, v - 0.45);
      return [Math.sin(a) * w * f, -0.062 - v * L, 0.03 + Math.cos(a) * d * f + d * 0.3];
    },
    { closed: true, shade: (u) => 0.88 + 0.12 * Math.cos(u * TAU) },
  );
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.15 * k, -0.105, 0.035],
        [s * 0.215 * k, -0.17, 0.04],
        [s * 0.235 * k, -0.25, 0.045],
      ],
      (t) => (0.046 + 0.012 * t) * k,
      9,
      false,
    );
  small(b, () => {
    b.use(cloth(), o.collar || '#f4f2ea');
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.045 * k, -0.075, 0.072)
        .rz(s * 0.55);
      b.box(0, -0.055, 0, 0.05 * k, 0.085, 0.006, { r: 0.002 });
      b.pop();
    }
    b.col(shade(c, 0.9));
    b.box(0, -0.062 - L * 0.43, 0.092, 0.285 * k, 0.03, 0.006);
    b.use(gloss(), '#f4f2ea');
    for (let i = 0; i < 5; i++) dial(b, 0, -0.17 - i * L * 0.12, 0.088 + (i > 2 ? 0.012 : 0), 0.008, 0.005, 7);
    if (o.pin) {
      b.use(pt(), o.pin);
      b.box(0.085 * k, -0.2, 0.082, 0.062, 0.02, 0.004);
    }
  });
  b.pop();
};
// ---------- places to put things away
export interface Wardrobe {
  /** in front of the doors */ p: THREE.Vector3;
  /** 0 = shut, 1 = wide open; `ajar` is 0.07 */ open(k: number): void;
  k: number;
  doors: THREE.Group[];
}
/** a wardrobe with two doors and a rail inside. `clothes`: colours of what hangs in it, left to right */
export const wardrobe = (
  w: World,
  p: P,
  /** `gap`: half of what stays free between the clothes, so that somebody can stand in there and see something else than sleeves */
  o: { W?: number; H?: number; D?: number; col?: string; clothes?: string[]; k?: number; mirror?: boolean; gap?: number } = {},
): Wardrobe => {
  const W = o.W ?? 1.14,
    H = o.H ?? 1.94,
    D = o.D ?? 0.56,
    c = o.col || '#7a4a28',
    M = lacquer,
    base = new Builder();
  at(w, p, (b) => {
    b.use(M(), c);
    for (const s of [1, -1]) b.box(s * (W / 2 - 0.0125), 0.1, 0, 0.025, H - 0.14, D);
    b.box(0, 0.1, -D / 2 + 0.008, W, H - 0.14, 0.016);
    b.box(0, 0.08, 0, W, 0.03, D);
    b.box(0, H - 0.06, 0, W, 0.025, D);
    b.box(0, H - 0.04, 0.012, W + 0.07, 0.045, D + 0.05, { r: 0.012 });
    b.box(0, 0, 0.0, W - 0.02, 0.09, D - 0.05);
    b.col(shade(c, 0.8));
    b.box(0, 0.012, D / 2 - 0.012, W - 0.12, 0.06, 0.016, { r: 0.004 });
    b.use(ch(), '#a8987a');
    b.bar(-W / 2 + 0.02, H - 0.17, 0, W / 2 - 0.02, H - 0.17, 0, 0.012, 7);
    (o.clothes || []).forEach((q, i, a) => {
      const m = Math.ceil(a.length / 2),
        x = o.gap
          ? i < m
            ? lerp(-W / 2 + 0.08, -o.gap, m < 2 ? 0 : i / (m - 1))
            : lerp(o.gap, W / 2 - 0.08, a.length - m < 2 ? 1 : (i - m) / (a.length - m - 1))
          : lerp(-W / 2 + 0.16, W / 2 - 0.16, a.length < 2 ? 0.5 : i / (a.length - 1));
      b.push()
        .t(x, H - 0.17, 0)
        .ry(PI / 2 + Math.sin(i * 7) * 0.12);
      b.use(cloth(), q);
      const L = 0.82 + 0.3 * Math.abs(Math.sin(i * 3.1));
      b.surf(
        10,
        5,
        (u, v) => {
          const e = u * TAU,
            ww = (v < 0.12 ? lerp(0.03, 0.19, v / 0.12) : lerp(0.19, 0.215, v)) * (1 + 0.06 * Math.sin(e * 5) * v);
          return [Math.sin(e) * ww, -0.02 - v * L, Math.cos(e) * 0.026 * (0.7 + v * 0.5)];
        },
        { closed: true },
      );
      b.pop();
    });
    b.solid(0, 0, 0, W, H, D, { nocam: false });
    base.M.copy(b.M);
  });
  const doors = [1, -1].map((s) => {
    const q = new Builder(),
      dw = W / 2 - 0.018;
    q.use(M(), shade(c, 1.06));
    q.box((-s * dw) / 2, 0.115, 0, dw, H - 0.19, 0.022, { r: 0.004 });
    q.col(shade(c, 0.86));
    q.box((-s * dw) / 2, 0.2, 0.011, dw - 0.13, H * 0.34, 0.008, { r: 0.003 });
    q.box((-s * dw) / 2, 0.2 + H * 0.4, 0.011, dw - 0.13, H * 0.42, 0.008, { r: 0.003 });
    q.col('#c8a060');
    q.sphere(-s * (dw - 0.045), H * 0.5, 0.028, 0.015, 0.015, 0.015, 8, 5);
    const g = new THREE.Group();
    g.add(q.build());
    g.position.copy(base.world(s * (W / 2 - 0.008), 0, D / 2 + 0.012));
    w.scene.add(g);
    return g;
  });
  let k = o.k ?? 0;
  const r: Wardrobe = {
    p: base.world(0, 1.0, D / 2 + 0.05),
    k,
    doors,
    open(q) {
      r.k = q;
    },
  };
  const set = () => doors.forEach((g, i) => (g.rotation.y = p[3] + (i ? -1 : 1) * k * 1.9));
  set();
  w.ups.push((dt) => {
    if (Math.abs(k - r.k) < 1e-3) return;
    k = damp(k, r.k, 5, dt);
    set();
  });
  return r;
};
export const basket = (b: B, x: number, y: number, z: number, yaw = 0, o: { W?: number; full?: string[] } = {}) =>
  put(b, x, y, z, yaw, () => {
    const W = o.W ?? 0.46;
    b.use(mat('kraft'), '#c8a060');
    const side = (k: number, y0: number) => (u: number, v: number) => {
      const a = u * TAU,
        r = k * lerp(0.8, 1, v) * (1 + 0.012 * (Math.round(v * 5) % 2)),
        q = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      return [((Math.sin(a) * W) / 2) * r * (0.9 + 0.1 / q), y0 + v * (0.26 - y0), ((Math.cos(a) * W * 0.66) / 2) * r * (0.9 + 0.1 / q)];
    };
    b.surf(18, 5, side(1, 0), { closed: true, shade: (u, v) => (Math.round(v * 5 + u * 18) % 2 ? 0.78 : 1) });
    b.surf(18, 1, side(0.97, 0.1), { closed: true, flip: true, shade: (u) => (Math.round(u * 18) % 2 ? 0.5 : 0.62) });
    b.col('#a87a40');
    b.tube(
      [...Array(19)].map((_, i) => side(0.985, 0)(i / 18, 1)),
      0.0115,
      5,
    );
    b.use(blk(), '#5a4226');
    b.box(0, 0.004, 0, W * 0.72, 0.004, W * 0.46);
    (o.full || []).forEach((c, i) => {
      b.use(linen(), c);
      const px = Math.sin(i * 2.4) * W * 0.2,
        pz = Math.cos(i * 3.7) * W * 0.12,
        s = 0.6 + 0.3 * Math.abs(Math.sin(i * 5));
      b.surf(
        9,
        5,
        (u, v) => {
          const a = u * TAU,
            r = Math.sin(v * PI * 0.5) * 0.13 * s * (1 + 0.22 * Math.sin(a * 3 + i));
          return [px + Math.sin(a) * r, 0.19 + 0.13 * s * Math.cos(v * PI * 0.5) + 0.02 * v * Math.sin(a * 4 + i * 2), pz + Math.cos(a) * r * 0.85];
        },
        { closed: true, flip: true },
      );
    });
  });
// ---------- a moth, four feet tall
/** one upper wing: muslin over wire with an eye painted on it, 0.5 long, its root at 0, 0, 0; it spreads towards +x and +y. Not `done`: still white, with the pins in it */
export const mothwing = (b: B, done = true) => {
  const f = (u: number, v: number) => {
    const a = v * 1.9 - 0.35,
      r = u * (0.42 + 0.1 * Math.cos(a * 2) - 0.05 * Math.sin(a * 5));
    return [Math.cos(a) * r, Math.sin(a) * r, 0.02 * Math.sin(u * 7) * (0.4 + v)];
  };
  small(b, () => {
    b.use(linen(), done ? '#d8a860' : '#e8e0cc');
    b.surf(8, 16, f, { flip: false, us: 0.6, vs: 0.9, shade: (u) => (done ? 0.75 + 0.45 * Math.abs(Math.sin(u * 7)) : 1) });
    if (done)
      for (const [r, q, k] of [
        [0.062, '#3a2418', 0.004],
        [0.042, '#c8502f', 0.007],
        [0.018, '#f0e4c4', 0.01],
      ] as [number, string, number][]) {
        b.use(linen(), q);
        b.push().t(0.2, 0.17, 0.012);
        dial(b, 0, 0, k, r, 0.001, 16);
        b.pop();
      }
    else {
      b.use(gloss(), '#c8402c');
      for (let i = 0; i < 6; i++) {
        const p = f(0.94, 0.12 + i * 0.15);
        ball(b, p[0], p[1], p[2] + 0.006, 0.0055, 5);
      }
    }
    b.use(ch(), '#8a8a84');
    b.tube(
      Array.from({ length: 15 }, (_, i) => f(1, i / 14)),
      0.0035,
      4,
    );
  });
};
/**
 * All of it, on somebody who is in the level already: `const m = N.mothwings(toby)`. Four wings between the shoulder blades and two feelers on the head.
 * They hang a little, open when he runs, and tremble when he stands still. `m.open`: 0 to 1 instead of that, `undefined` again: by themselves. `m.off()`
 */
export const mothwings = (a: Actor) => {
  const B = a.B,
    H = a.look.h,
    k = H / 1.27,
    y = lerp(B.J.chest.y, B.J.neck.y, 0.5),
    g = new THREE.Group(),
    m: { g: THREE.Group; open?: number; off(): void } = {
      g,
      off() {
        g.removeFromParent();
        feel.removeFromParent();
        const i = a.w.ups.indexOf(tick);
        if (i >= 0) a.w.ups.splice(i, 1);
      },
    };
  g.position.set(0, y - B.J.chest.y, -B.dim.back(y) - 0.012 * k - B.J.chest.z);
  /* the painted side looks at whoever walks behind him */
  g.rotation.y = PI;
  const two = [1, -1].map((s) => {
    const b = new Builder(),
      o = new THREE.Group();
    b.push().s(s * k, k, k);
    mothwing(b);
    b.push().rz(-1.12).t(0, 0, -0.006).s(0.68, 0.68, 1);
    mothwing(b);
    b.pop();
    b.pop();
    o.add(b.build());
    g.add(o);
    return o;
  });
  B.bones.chest.add(g);
  const q = new Builder(),
    feel = new THREE.Group();
  small(q, () => {
    for (const s of [1, -1]) {
      const p = (t: number) => [s * (0.035 + 0.075 * t), 0.13 * t - 0.035 * t * t, 0.03 + 0.05 * t * t];
      q.use(blk(), '#3a2418');
      q.tube(
        Array.from({ length: 9 }, (_, i) => p(i / 8)),
        0.0032,
        5,
      );
      q.use(cloth(), '#c89858');
      for (let i = 2; i < 9; i++) {
        const c = p(i / 8),
          L = 0.03 * Math.sin((i / 9.4) * PI);
        q.quad([c[0] - L, c[1] + 0.012, c[2]], [c[0], c[1] - 0.004, c[2]], [c[0], c[1] + 0.004, c[2]], [c[0] - L, c[1] + 0.019, c[2]]);
        q.quad([c[0], c[1] - 0.004, c[2]], [c[0] + L, c[1] + 0.012, c[2]], [c[0] + L, c[1] + 0.019, c[2]], [c[0], c[1] + 0.004, c[2]]);
      }
    }
  });
  feel.add(q.build());
  feel.position.y = B.hh * 0.93;
  feel.scale.setScalar(k);
  B.bones.head.add(feel);
  let t = 0,
    now = 0.4;
  const tick = (dt: number) => {
    const run = Math.min(1, (a.speed || 0) / 2.6);
    t += dt * (1.6 + 9 * run);
    now = damp(now, m.open ?? 0.42 + 0.4 * run, 6, dt);
    const w = now + (0.025 + 0.13 * run) * Math.sin(t) + 0.02 * Math.sin(t * 2.7);
    two.forEach((o, i) => {
      o.rotation.set(0.05, (i ? 1 : -1) * (1.25 - 1.15 * w), 0);
    });
    feel.rotation.x = 0.06 * Math.sin(t * 1.3 + 1);
  };
  tick(0);
  a.w.ups.push(tick);
  return m;
};

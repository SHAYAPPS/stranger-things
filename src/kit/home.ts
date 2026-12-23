// Things people have at home, 1955 to 1986. Everything stands on its origin and looks towards +z, like the furniture in int.ts (which passes these on: N.kettle ...).
// What has a `w` puts something in the world of its own (a light, a part that moves); what only has a `b` is modelled into the builder you give it.
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { glow, mat } from '../gfx/materials';
import { halo, softTex } from '../gfx/fx';
import { E } from '../core/engine';
import { damp, PI, TAU, V } from '../core/util';
import type { World, LightDef } from '../core/world';
import { paint, F } from './signs';
import { at, ball, blk, ch, clear, dial, gloss, P, pt, put, shade, small, wood } from './base';
type B = Builder;
// ---------- steam
export interface Steam {
  p: THREE.Vector3;
  /** it keeps rising while this is true */
  on: boolean;
  /** one breath of it: water on hot stones */
  puff(k?: number): void;
}
/** a little steam over something hot: a kettle, a pie, stones that somebody has thrown water on. Only drawn while there is some */
export const steam = (
  w: World,
  p: [number, number, number],
  o: { size?: number; up?: number; n?: number; on?: boolean; a?: number; lean?: number } = {},
): Steam => {
  const n = o.n ?? 4,
    size = o.size ?? 0.12,
    up = o.up ?? 0.34,
    q: Steam & { k: number; b: number } = {
      p: w.b.world(...p),
      on: !!o.on,
      k: 0,
      b: 0,
      puff(k = 1) {
        q.b = Math.max(q.b, k);
      },
    },
    S = Array.from({ length: n }, (_, i) => {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: softTex(), color: '#dfe2e0', transparent: true, opacity: 0, depthWrite: false, rotation: i * 1.9 }),
      );
      m.visible = false;
      w.scene.add(m);
      return m;
    });
  w.ups.push((dt, t) => {
    q.k = damp(q.k, q.on ? 1 : 0, 1.1, dt);
    q.b = Math.max(0, q.b - dt * 0.28);
    const all = Math.min(1, q.k + q.b);
    S.forEach((m, i) => {
      m.visible = all > 0.02;
      if (!m.visible) return;
      const h = (t * 0.42 + i / n) % 1,
        k = size * (0.45 + 1.5 * h) * (1 + q.b);
      m.position.set(
        q.p.x + (o.lean ?? 0) * h + 0.16 * size * Math.sin(t * 1.3 + i * 2.1),
        q.p.y + up * h * (1 + q.b * 0.6),
        q.p.z + 0.16 * size * Math.cos(t + i * 1.7),
      );
      m.scale.set(k, k, 1);
      (m.material as THREE.SpriteMaterial).opacity = (o.a ?? 0.5) * all * Math.sin(PI * Math.min(1, h * 1.02)) ** 1.4;
    });
  });
  return q;
};
// ---------- kitchen
/** a whistling kettle. Its spout points to +x */
export const kettle = (b: B, x: number, y: number, z: number, yaw = 0, col = '#3f6a72') =>
  put(b, x, y, z, yaw, () => {
    b.use(gloss(), col);
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.002],
        [0.086, 0.002],
        [0.102, 0.02],
        [0.104, 0.055],
        [0.084, 0.102],
        [0.046, 0.124],
      ],
      18,
    );
    b.tube(
      [
        [0.084, 0.05, 0],
        [0.125, 0.074, 0],
        [0.148, 0.124, 0],
      ],
      (t) => 0.021 - 0.009 * t,
      8,
    );
    b.use(blk(), '#23201c');
    b.tube(
      [
        [-0.078, 0.1, 0],
        [-0.074, 0.182, 0],
        [-0.03, 0.212, 0],
        [0.03, 0.212, 0],
        [0.074, 0.182, 0],
        [0.078, 0.1, 0],
      ],
      0.008,
      6,
      false,
    );
    b.cyl(0, 0.122, 0, 0.047, 0.036, 0.01, 14);
    ball(b, 0, 0.143, 0, 0.013);
  });
/** the coffee pot that stands on the stove all day */
export const percolator = (b: B, x: number, y: number, z: number, yaw = 0, col = '#b8b8b0') =>
  put(b, x, y, z, yaw, () => {
    b.use(ch(), col);
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.001],
        [0.066, 0.001],
        [0.067, 0.012],
        [0.056, 0.15],
        [0.06, 0.158],
        [0.05, 0.186],
        [0.014, 0.2],
      ],
      16,
    );
    b.tube(
      [
        [0.054, 0.095, 0],
        [0.082, 0.125, 0],
        [0.094, 0.16, 0],
      ],
      (t) => 0.014 - 0.005 * t,
      7,
    );
    b.use(gloss(), '#c89a4a');
    b.cyl(0, 0.2, 0, 0.015, 0.011, 0.026, 10);
    b.use(blk(), '#1c1916');
    b.tube(
      [
        [-0.056, 0.145, 0],
        [-0.1, 0.148, 0],
        [-0.106, 0.09, 0],
        [-0.064, 0.04, 0],
      ],
      0.0095,
      6,
    );
  });
export const toaster = (b: B, x: number, y: number, z: number, yaw = 0) =>
  put(b, x, y, z, yaw, () => {
    b.use(blk(), '#23201c');
    b.box(0, 0, 0, 0.29, 0.02, 0.165, { r: 0.006 });
    b.box(0, 0.158, 0, 0.2, 0.034, 0.03);
    b.box(0, 0.158, 0.045, 0.2, 0.034, 0.03);
    b.box(0.15, 0.1, 0.02, 0.022, 0.016, 0.03, { r: 0.004 });
    b.use(ch(), '#c4c2ba');
    b.box(0, 0.018, 0.02, 0.284, 0.17, 0.17, { r: 0.034 });
  });
/** a dish out of the oven, with foil over it and a name on a strip of tape. `kind` round or long */
export const casserole = (b: B, x: number, y: number, z: number, yaw = 0, o: { col?: string; long?: boolean; foil?: boolean; s?: number } = {}) =>
  put(b, x, y, z, yaw, () => {
    const s = o.s ?? 1,
      c = o.col || '#8c2f24';
    b.use(gloss(), c);
    if (o.long) {
      b.box(0, 0, 0, 0.32 * s, 0.07, 0.21 * s, { r: 0.022 });
      b.box(0, 0.052, 0, 0.4 * s, 0.014, 0.13 * s, { r: 0.006 });
      b.use(o.foil === false ? pt() : ch(), o.foil === false ? '#c8843c' : '#b8bab8');
      b.box(0, 0.058, 0, 0.312 * s, 0.022, 0.2 * s, { r: 0.008 });
    } else {
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0.001],
          [0.095 * s, 0.001],
          [0.125 * s, 0.03],
          [0.13 * s, 0.085],
          [0.138 * s, 0.088],
        ],
        18,
      );
      for (const q of [1, -1]) b.box(q * 0.148 * s, 0.066, 0, 0.04, 0.014, 0.07, { r: 0.006 });
      b.use(o.foil === false ? pt() : ch(), o.foil === false ? '#c8843c' : '#b8bab8');
      b.lathe(
        0,
        0,
        0,
        [
          [0.134 * s, 0.084],
          [0.09 * s, 0.1],
          [0.001, 0.106],
        ],
        14,
      );
    }
  });
/** a pie in a tin, pale at the rim, with four cuts in the lid */
export const pie = (b: B, x: number, y: number, z: number, yaw = 0, fill = '#7a2f38', o: { cut?: number; lattice?: boolean } = {}) =>
  put(b, x, y, z, yaw, () => {
    b.use(ch(), '#a8a69c');
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0.001],
        [0.088, 0.001],
        [0.118, 0.032],
        [0.128, 0.034],
        [0.12, 0.0365],
      ],
      18,
    );
    const crust = '#d8a660';
    b.use(pt(), crust);
    b.surf(
      20,
      3,
      (u, v) => {
        const a = u * TAU,
          r = [0.124, 0.112, 0.06, 0.001][Math.round(v * 3)];
        return [Math.sin(a) * r, [0.036 + 0.006 * Math.cos(a * 10), 0.036, 0.047, 0.05][Math.round(v * 3)], Math.cos(a) * r];
      },
      { closed: true },
    );
    if (o.lattice !== false) {
      b.use(gloss(), fill);
      b.cyl(0, 0.036, 0, 0.1, 0.095, 0.014, 16);
      b.use(pt(), crust);
      for (let i = -2; i <= 2; i++) {
        const L = 2 * Math.sqrt(Math.max(0, 0.104 * 0.104 - (i * 0.04) ** 2));
        b.box(i * 0.04, 0.047, 0, 0.018, 0.006, L);
        b.box(0, 0.049, i * 0.04, L, 0.006, 0.018);
      }
    } else {
      b.col('#8a5a2c');
      for (let i = 0; i < 4; i++) {
        b.push().ry((i / 4) * TAU + 0.4);
        b.box(0, 0.046, 0.05, 0.006, 0.005, 0.04);
        b.pop();
      }
    }
  });
/** preserves. `open`: the lid is off, for once */
export const jar = (b: B, x: number, y: number, z: number, col = '#8a2f3a', h = 0.15, full = 0.92, open = false) => {
  b.use(gloss(), col);
  b.cyl(x, y, z, 0.036, 0.038, h * full * 0.86, 9);
  b.use(pt(), '#d8cfb4');
  if (full < 0.7) {
    b.use(clear(), '#dce4e0');
    b.cyl(x, y + h * full * 0.86, z, 0.038, 0.034, h * (1 - full) * 0.86, 9);
  }
  b.use(ch(), '#b89a5a');
  if (!open) b.cyl(x, y + h * 0.86, z, 0.033, 0.033, h * 0.14, 9);
};
export const mug = (b: B, x: number, y: number, z: number, yaw = 0, col = '#c8642f', full = true) =>
  put(b, x, y, z, yaw, () => {
    b.use(gloss(), col);
    b.lathe(
      0,
      0,
      0,
      [
        [0.036, 0],
        [0.04, 0.092],
        [0.037, 0.092],
        [0.035, full ? 0.07 : 0.012],
      ],
      14,
    );
    b.tube(
      [
        [0.036, 0.075, 0],
        [0.064, 0.07, 0],
        [0.062, 0.03, 0],
        [0.036, 0.022, 0],
      ],
      0.006,
      5,
    );
    b.use(pt(), full ? '#2c1a10' : shade(col, 0.45));
    b.cyl(0, full ? 0.07 : 0.012, 0, 0.037, 0.037, 0.004, 12);
  });
export const bowl = (b: B, x: number, y: number, z: number, col = '#c9a24a', r = 0.08, full = '') => {
  b.use(gloss(), col);
  b.lathe(
    x,
    y,
    z,
    [
      [r * 0.5, 0],
      [r * 0.6, 0.006],
      [r * 0.9, r * 0.34],
      [r, r * 0.74],
      [r * 0.95, r * 0.74],
      [r * 0.84, r * 0.36],
      [r * 0.5, r * 0.12],
      [0.001, r * 0.1],
    ],
    16,
  );
  if (full) {
    b.use(pt(), full);
    b.cyl(x, y + r * 0.45, z, r * 0.87, r * 0.87, 0.004, 14);
  }
};
export const saltpepper = (b: B, x: number, y: number, z: number, yaw = 0) =>
  put(b, x, y, z, yaw, () => {
    for (const [q, c] of [
      [-0.03, '#f0e9d8'],
      [0.03, '#3a3632'],
    ] as [number, string][]) {
      b.use(clear(), '#e0e8e4');
      b.cyl(q, 0, 0, 0.019, 0.015, 0.06, 10);
      b.use(pt(), c);
      b.cyl(q, 0.003, 0, 0.016, 0.014, 0.034, 8);
      b.use(ch(), '#c4c2ba');
      b.cyl(q, 0.06, 0, 0.0165, 0.012, 0.016, 10);
    }
  });
/** plates standing to dry */
export const dishrack = (b: B, x: number, y: number, z: number, yaw = 0, n = 4, cols = ['#efe8d6', '#efe8d6', '#c9d8d4', '#e8c8a0']) =>
  put(b, x, y, z, yaw, () => {
    b.use(ch(), '#c8c4b8');
    for (const q of [1, -1]) {
      b.bar(-0.2, 0.02, q * 0.13, 0.2, 0.02, q * 0.13, 0.004, 5);
      b.bar(-0.2, 0.1, q * 0.13, 0.2, 0.1, q * 0.13, 0.004, 5);
      for (const e of [-0.2, 0.2]) b.bar(e, 0, q * 0.13, e, 0.1, q * 0.13, 0.004, 5);
    }
    for (const e of [-0.2, 0.2]) b.bar(e, 0.1, -0.13, e, 0.1, 0.13, 0.004, 5);
    for (let i = 0; i < n; i++) {
      b.use(gloss(), cols[i % cols.length]);
      b.push()
        .t(-0.14 + i * 0.055, 0.135, 0)
        .rz(-1.3);
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0],
          [0.07, 0],
          [0.118, 0.018],
          [0.115, 0.02],
          [0.07, 0.007],
          [0.001, 0.006],
        ],
        16,
      );
      b.pop();
    }
    b.use(ch(), '#c8c4b8');
    b.lathe(
      0.15,
      0.02,
      0.05,
      [
        [0.03, 0],
        [0.036, 0.1],
        [0.034, 0.1],
        [0.03, 0.03],
        [0.001, 0.03],
      ],
      10,
    );
    for (let i = 0; i < 4; i++) b.bar(0.14 + (i % 2) * 0.02, 0.05, 0.04 + (i > 1 ? 0.02 : 0), 0.12 + i * 0.02, 0.2, 0.03 + (i % 3) * 0.02, 0.004, 4);
  });
export const bottle = (b: B, x: number, y: number, z: number, col = '#3f6a3a', h = 0.24) => {
  b.use(gloss(), col);
  b.lathe(
    x,
    y,
    z,
    [
      [0.03, 0],
      [0.031, h * 0.55],
      [0.013, h * 0.78],
      [0.012, h],
      [0.001, h - 0.002],
    ],
    9,
  );
};
export interface Radio {
  p: THREE.Vector3;
  on: boolean;
  set(on: boolean): void;
}
/** a kitchen radio. Its dial is lit while it is on */
export const radio = (w: World, p: P, o: { col?: string; on?: boolean } = {}): Radio => {
  const q = new Builder();
  at(w, p, (b) => {
    small(b, () => {
      b.use(gloss(), o.col || '#e2d6b4');
      b.box(0, 0.01, 0, 0.32, 0.18, 0.11, { r: 0.028 });
      b.use(blk(), '#2c261e');
      b.box(-0.06, 0.036, 0.0545, 0.16, 0.126, 0.003);
      b.box(0.095, 0.108, 0.0545, 0.1, 0.05, 0.003);
      for (const e of [-0.11, 0.11]) b.box(e, 0, 0, 0.03, 0.012, 0.08);
      b.use(ch(), '#b8995a');
      for (let i = 0; i < 9; i++) b.box(-0.06, 0.043 + i * 0.0135, 0.057, 0.152, 0.0045, 0.004);
      dial(b, 0.068, 0.062, 0.055, 0.02, 0.018);
      dial(b, 0.122, 0.062, 0.055, 0.02, 0.018);
      b.bar(0.13, 0.18, -0.03, 0.24, 0.52, -0.05, 0.0028, 4);
    });
    q.M.copy(b.M);
  });
  const m = glow('#ffb45a', 1.6);
  q.use(m);
  q.box(0.095, 0.113, 0.0562, 0.09, 0.04, 0.001);
  q.use(blk(), '#3a2210');
  q.cast = false;
  for (let i = 0; i < 9; i++) q.box(0.058 + i * 0.0092, 0.122 + (i % 2) * 0.004, 0.0572, 0.0016, 0.012, 0.0008);
  q.box(0.082, 0.113, 0.0574, 0.0024, 0.04, 0.0008);
  q.build(w.scene);
  const c = m.color.clone(),
    r: Radio = {
      p: q.world(0, 0.1, 0.06),
      on: true,
      set(on) {
        r.on = on;
        m.color.copy(c).multiplyScalar(on ? 1 : 0.06);
      },
    };
  r.set(o.on !== false);
  return r;
};
// ---------- telephones
export interface Tel {
  p: THREE.Vector3;
  /** take the receiver off (or hang it up). It also happens by itself when somebody next to it holds one */
  lift(off: boolean): void;
  off: boolean;
}
/**
 * A telephone whose receiver comes off, on a cord that goes with it. `wall`: hangs at p, otherwise it stands there.
 * Whoever has `a.hold('phone')` within three metres is on this telephone, and the cord hangs between the two
 */
export const telephone = (w: World, p: P, o: { col?: string; wall?: boolean; cord?: number; dial?: boolean } = {}): Tel => {
  const col = o.col || (o.wall ? '#d8c49a' : '#1c1a18'),
    L = o.cord ?? 2.2,
    q = new Builder(),
    hs = new Builder();
  at(w, p, (b) => {
    small(b, () => {
      b.use(gloss(), col);
      if (o.wall) {
        b.box(0, -0.13, 0.03, 0.2, 0.27, 0.06, { r: 0.022 });
        b.box(0, -0.115, 0.064, 0.15, 0.155, 0.012, { r: 0.005 });
        b.box(0, 0.075, 0.078, 0.07, 0.05, 0.045, { r: 0.014 });
      } else {
        b.push().rx(0.14);
        b.box(0, 0.005, 0.01, 0.21, 0.085, 0.2, { r: 0.03 });
        b.pop();
        for (const s of [1, -1]) b.box(s * 0.052, 0.085, -0.055, 0.03, 0.045, 0.05, { r: 0.01 });
      }
      b.push();
      if (!o.wall) b.t(0, 0.092, 0.045).rx(-PI / 2 + 0.5);
      else b.t(0, -0.035, 0.071);
      if (o.dial !== false) {
        b.use(ch(), '#c8c4b8');
        dial(b, 0, 0, 0, 0.062, 0.006, 18);
        b.use(blk(), '#23201c');
        for (let i = 0; i < 10; i++) {
          const a = 0.7 + i * 0.5;
          dial(b, Math.sin(a) * 0.045, Math.cos(a) * 0.045, 0.006, 0.0088, 0.0012, 7);
        }
        b.use(pt(), '#f0e9d8');
        dial(b, 0, 0, 0.006, 0.022, 0.002, 12);
      } else {
        b.use(pt(), '#efe6d2');
        for (let i = 0; i < 12; i++) b.box(-0.036 + (i % 3) * 0.036, 0.034 - Math.floor(i / 3) * 0.03, 0.004, 0.024, 0.02, 0.008, { r: 0.003 });
      }
      b.pop();
    });
    q.M.copy(b.M);
  });
  /* the receiver, lying in its cradle */
  hs.M.copy(q.M);
  if (o.wall) hs.t(0, 0.02, 0.13);
  else
    hs.t(0, 0.143, -0.055)
      .rz(PI / 2)
      .rx(-PI / 2);
  hs.cast = false;
  hs.use(gloss(), col);
  hs.tube(
    [
      [0, -0.085, -0.02],
      [0, -0.06, 0.008],
      [0, 0.06, 0.008],
      [0, 0.085, -0.02],
    ],
    0.0135,
    8,
  );
  for (const s of [1, -1]) {
    hs.push()
      .t(0, s * 0.082, -0.03)
      .rx(PI / 2);
    hs.cyl(0, -0.014, 0, 0.026, 0.023, 0.028, 12);
    hs.pop();
  }
  const H = hs.build(w.scene),
    /* where the cord leaves the box, and where it hangs while nobody is on the line */
    from = q.world(o.wall ? -0.06 : -0.1, o.wall ? -0.13 : 0.03, o.wall ? 0.03 : 0),
    home = hs.world(0, -0.1, -0.03),
    side = q.world(o.wall ? -0.16 : -0.3, o.wall ? -0.13 : 0.01, o.wall ? 0.06 : 0.05),
    N_ = 84,
    S = 4,
    pos = new Float32Array((N_ + 1) * S * 3),
    nor = new Float32Array(pos.length),
    ix: number[] = [];
  for (let i = 0; i < N_; i++)
    for (let k = 0; k < S; k++) {
      const a = i * S + k,
        c = i * S + ((k + 1) % S);
      ix.push(a, c, c + S, a, c + S, a + S);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const cc = new THREE.Color(shade(col, 0.8)),
    ca = new Float32Array(pos.length);
  for (let i = 0; i < ca.length; i += 3) cc.toArray(ca, i);
  g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(((N_ + 1) * S * 2) | 0), 2));
  g.setIndex(ix);
  const cord = new THREE.Mesh(g, gloss());
  cord.frustumCulled = false;
  cord.name = 'cord';
  w.scene.add(cord);
  const A = V(),
    D = V(),
    n1 = V(),
    n2 = V(),
    c0 = V();
  /** a coil along a line that sags as much as there is cord left */
  const hang = (a: THREE.Vector3, b: THREE.Vector3) => {
    const d = a.distanceTo(b),
      sag = Math.min(1.1, Math.sqrt(Math.max(0, L * 0.42 * (L * 0.42) - d * d * 0.2)) * 0.62),
      R = 0.0125;
    D.copy(b).sub(a);
    n1.set(D.z, 0, -D.x);
    if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0);
    n1.normalize();
    for (let i = 0; i <= N_; i++) {
      const t = i / N_,
        ang = i * 1.9;
      A.copy(a).lerp(b, t);
      A.y -= sag * 4 * t * (1 - t);
      const fl = q.M.elements[13] + (o.wall ? -10 : 0.012);
      if (A.y < fl) A.y = fl;
      n2.set(0, 1, 0);
      c0.copy(A).addScaledVector(n1, Math.cos(ang) * R);
      c0.y += Math.sin(ang) * R;
      for (let k = 0; k < S; k++) {
        const e = (k / S) * TAU,
          j = (i * S + k) * 3,
          x = Math.cos(e),
          y = Math.sin(e);
        pos[j] = c0.x + n1.x * x * 0.0036;
        pos[j + 1] = c0.y + y * 0.0036;
        pos[j + 2] = c0.z + n1.z * x * 0.0036;
        nor[j] = n1.x * x;
        nor[j + 1] = y;
        nor[j + 2] = n1.z * x;
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  const t: Tel = {
    p: q.world(0, 0, 0.1),
    off: false,
    lift(off) {
      if (off === t.off) return;
      t.off = off;
      H.visible = !off;
      if (!off) hang(from, home);
    },
  };
  hang(from, home);
  let forced = false;
  const lift = t.lift;
  t.lift = (off) => {
    forced = off;
    lift(off);
  };
  const hand = V();
  w.ups.push(() => {
    let who: any = null;
    for (const a of w.actors)
      if (
        a.an?.carry === 'phone' &&
        a.root.visible !== false &&
        (a.held.L || a.held.R) &&
        a.pos.distanceToSquared(t.p) < 9 &&
        Math.abs(a.pos.y - t.p.y) < 2.4
      )
        who = a.held.L || a.held.R;
    if (!who) {
      if (t.off && !forced) lift(false);
      if (t.off) hang(from, side);
      return;
    }
    if (!t.off) lift(true);
    who.updateWorldMatrix(true, false);
    hand.set(0, -0.1, 0.03).applyMatrix4(who.matrixWorld);
    if (E.draw) hang(from, hand);
  });
  return t;
};
// ---------- music
export interface Piano {
  /** middle of the keys */ p: THREE.Vector3;
  /** 0 = lid down, 1 = up */ lid(k: number): void;
  up: number;
  /** key i of the eight that have a strip of tape, 0 to 7 */ key(i: number): THREE.Vector3;
  /** push one of the eight down, or let it go */ press(i: number, down?: boolean): void;
  /** what the eight are, in the middle of the keyboard: G, G sharp, A, B, C, D, E, and the G above */ midi: number[];
}
/**
 * An upright. The lid is down until somebody lifts it, and then eight keys can be played.
 * `tape`: a number on a strip of tape for each of the eight, stuck there for somebody who cannot read music
 */
export const piano = (w: World, p: P, o: { col?: string; name?: string; open?: boolean; tape?: boolean } = {}): Piano => {
  const col = o.col || '#6a3a22',
    W = 1.46,
    L = new Builder(),
    K = new Builder();
  at(w, p, (b) => {
    b.use(mat('wood', { rough: 0.35 }), col);
    b.box(0, 0.06, -0.15, W, 1.14, 0.28, { r: 0.012 });
    b.box(0, 1.2, -0.13, W + 0.05, 0.035, 0.36, { r: 0.012 });
    b.box(0, 0.6, 0.13, W, 0.07, 0.3, { r: 0.012 });
    for (const s of [1, -1]) {
      b.box(s * (W / 2 - 0.035), 0.67, 0.13, 0.07, 0.12, 0.3, { r: 0.012 });
      b.box(s * (W / 2 - 0.045), 0.06, 0.24, 0.07, 0.54, 0.07, { r: 0.015 });
      b.box(s * (W / 2 - 0.045), 0, 0.08, 0.09, 0.07, 0.44, { r: 0.015 });
    }
    b.col(shade(col, 0.72));
    b.box(0, 0.15, -0.004, W - 0.2, 0.4, 0.014, { r: 0.004 });
    for (const s of [1, -1]) b.box(s * W * 0.25, 0.83, -0.004, W * 0.42, 0.33, 0.014, { r: 0.004 });
    /* the ledge for the music */
    b.col(shade(col, 1.12));
    b.box(0, 0.815, 0.02, 0.86, 0.016, 0.07, { r: 0.005 });
    b.box(0, 0.825, 0.05, 0.86, 0.014, 0.01);
    small(b, () => {
      b.use(ch(), '#c9a24a');
      for (const s of [-0.1, 0, 0.1]) b.box(s, 0.055, 0.1, 0.035, 0.012, 0.16, { r: 0.005 });
      for (const s of [1, -1]) b.sphere(s * 0.33, 0.985, 0.03, 0.012, 0.012, 0.012, 6, 4);
    });
    b.solid(0, 0, 0, W, 1.24, 0.62, { nocam: true });
    K.M.copy(b.M);
    L.M.identity();
  });
  /* the keys: only there while the lid is up. White key 0 is the lowest A. The eight are seven white ones, and the black one after the first */
  const EIGHT = [27, 27, 28, 29, 30, 31, 32, 34],
    X0 = -0.62,
    kw = 1.24 / 52,
    black = (i: number) => [1, 0, 1, 1, 0, 1, 1][i % 7],
    white = (b: Builder, i: number) => {
      b.use(gloss(), '#efe6d0');
      b.box(X0 + (i + 0.5) * kw, 0.67, 0.165, kw - 0.0012, 0.022, 0.15, { r: 0.0024 });
    },
    sharp = (b: Builder, i: number) => {
      b.use(blk(), '#16130f');
      b.box(X0 + (i + 1) * kw, 0.69, 0.135, 0.0125, 0.013, 0.088, { r: 0.002 });
    };
  K.cast = false;
  K.use(blk(), '#16130f');
  K.box(0, 0.664, 0.165, 1.24, 0.006, 0.15);
  for (let i = 0; i < 52; i++) {
    if (!EIGHT.includes(i)) white(K, i);
    if (black(i) && i < 51 && i !== 27) sharp(K, i);
  }
  const lidded = new THREE.Group();
  lidded.add(K.build());
  const tape =
    o.tape &&
    mat(null, {
      rough: 0.9,
      key: 'piano tape',
      map: paint('pianotape', 256, 32, (g) => {
        g.fillStyle = '#e8dcb4';
        g.fillRect(0, 0, 256, 32);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `700 25px ${F.mk}`;
        g.fillStyle = '#3a4458';
        for (let i = 0; i < 8; i++) g.fillText(String(i + 1), i * 32 + 16, 18);
      }),
    });
  const keyX = (i: number) => X0 + (EIGHT[i] + (i === 1 ? 1 : 0.5)) * kw;
  const keys = EIGHT.map((n, i) => {
    const b = new Builder(),
      g = new THREE.Group(),
      dark = i === 1;
    b.cast = false;
    b.M.copy(K.M);
    if (dark) sharp(b, n);
    else white(b, n);
    if (tape) {
      b.use(tape);
      b.push()
        .t(keyX(i), dark ? 0.7034 : 0.6926, dark ? 0.16 : 0.222)
        .rx(-PI / 2);
      b.pic(0, 0, 0, dark ? 0.0105 : 0.0165, dark ? 0.0125 : 0.0165, i / 8, 0, (i + 1) / 8, 1);
      b.pop();
    }
    g.add(b.build());
    lidded.add(g);
    return { g, k: 0, to: 0 };
  });
  w.scene.add(lidded);
  /* the lid, hinged at the back of the keys */
  L.use(mat('wood', { rough: 0.35 }), shade(col, 1.08));
  L.cast = false;
  L.box(0, 0, 0.1, 1.31, 0.02, 0.21, { r: 0.008 });
  L.box(0, -0.055, 0.2, 1.31, 0.07, 0.016, { r: 0.006 });
  if (o.name) {
    const t = paint('piano' + o.name, 512, 64, (g, a, h) => {
      g.fillStyle = '#' + shade(col, 0.55).getHexString();
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#d8b45a';
      g.font = `400 34px ${F.cap}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(o.name!, a / 2, h / 2 + 2);
    });
    L.use(mat(null, { map: t, rough: 0.4, key: 'piano' + o.name }));
    /* on the underside, so that it can be read when the lid is up */
    L.push()
      .t(0, -0.0012, 0.1)
      .rx(PI / 2);
    L.pic(0, 0, 0, 0.42, 0.0525);
    L.pop();
  }
  const G = L.build(),
    H = new THREE.Group();
  H.add(G);
  const hinge = K.world(0, 0.735, 0.045);
  H.position.copy(hinge);
  H.rotation.set(0, p[3], 0, 'YXZ');
  w.scene.add(H);
  let k = o.open ? 1 : 0;
  const r: Piano = {
    p: K.world(0, 0.7, 0.16),
    up: k,
    lid(q) {
      r.up = q;
    },
    key: (i) => K.world(keyX(i), i === 1 ? 0.703 : 0.692, i === 1 ? 0.16 : 0.215),
    press(i, down = true) {
      if (keys[i]) keys[i].to = down ? 1 : 0;
    },
    midi: [67, 68, 69, 71, 72, 74, 76, 79],
  };
  const set = () => {
    H.rotation.x = -k * 1.75;
    lidded.visible = k > 0.02;
  };
  set();
  w.ups.push((dt) => {
    for (const q of keys)
      if (q.k !== q.to) {
        q.k = damp(q.k, q.to, q.to ? 42 : 18, dt);
        if (Math.abs(q.k - q.to) < 0.01) q.k = q.to;
        q.g.position.y = -0.009 * q.k;
      }
    if (Math.abs(k - r.up) < 0.001) return;
    k = damp(k, r.up, 6, dt);
    if (Math.abs(k - r.up) < 0.002) k = r.up;
    set();
  });
  return r;
};
export const metronome = (b: B, x: number, y: number, z: number, yaw = 0, col = '#6a3a22') =>
  put(b, x, y, z, yaw, () => {
    b.use(wood(), col);
    b.push().ry(PI / 4);
    b.cyl(0, 0, 0, 0.078, 0.03, 0.21, 4);
    b.pop();
    b.use(gloss(), '#e2d6b4');
    b.push().t(0, 0.02, 0.05).rx(-0.16);
    b.box(0, 0, 0, 0.03, 0.15, 0.002);
    b.pop();
    b.use(ch(), '#c9a24a');
    b.push().t(0, 0.03, 0.054).rx(-0.16).rz(0.24);
    b.box(0, 0, 0, 0.004, 0.16, 0.003);
    b.box(0, 0.1, 0, 0.018, 0.02, 0.008);
    b.pop();
  });
// ---------- light
/**
 * A hurricane lantern: kerosene, a glass chimney, a wire to carry it by. Its flame moves.
 * `hang`: p is the hook and the lantern hangs from it
 */
export const hurricane = (
  w: World,
  p: P,
  o: { on?: boolean; tag?: string; i?: number; r?: number; col?: string; hang?: boolean; pri?: number; moths?: boolean } = {},
): LightDef => {
  const q = new Builder();
  at(w, p, (b) => {
    if (o.hang) b.t(0, -0.365, 0);
    small(b, () => {
      b.use(gloss(), o.col || '#8c2f24');
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0.001],
          [0.074, 0.001],
          [0.078, 0.016],
          [0.07, 0.05],
          [0.034, 0.066],
          [0.03, 0.082],
        ],
        16,
      );
      b.lathe(
        0,
        0.232,
        0,
        [
          [0.042, 0],
          [0.05, 0.012],
          [0.028, 0.03],
          [0.03, 0.05],
          [0.001, 0.056],
        ],
        14,
      );
      for (const s of [1, -1]) {
        b.tube(
          [
            [s * 0.066, 0.045, 0],
            [s * 0.082, 0.1, 0],
            [s * 0.078, 0.21, 0],
            [s * 0.03, 0.27, 0],
          ],
          0.007,
          6,
        );
        b.use(ch(), '#a8a498');
        b.tube(
          [
            [s * 0.078, 0.2, 0],
            [s * 0.074, 0.3, 0],
            [s * 0.03, 0.362, 0],
            [0, 0.366, 0],
          ],
          0.0025,
          4,
        );
        b.use(gloss(), o.col || '#8c2f24');
      }
      b.use(ch(), '#b8995a');
      b.cyl(0, 0.082, 0, 0.02, 0.026, 0.016, 10);
      b.use(clear(), '#f0e8d4');
      b.lathe(
        0,
        0.096,
        0,
        [
          [0.028, 0],
          [0.05, 0.045],
          [0.046, 0.09],
          [0.036, 0.138],
        ],
        14,
      );
    });
    q.M.copy(b.M);
  });
  const f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 7), glow('#ffc26a', 7));
  f.scale.set(0.0085, 0.024, 0.0085);
  f.position.copy(q.world(0, 0.128, 0));
  const h = halo('#ffb45a', 0.55, 0.5);
  h.position.copy(f.position);
  w.scene.add(f, h);
  const l = w.light(0, 0, 0, '#ffb060', o.i ?? 7, o.r ?? 6, { mesh: f, halo: h, tag: o.tag, fl: 'fire', pri: o.pri, moths: o.moths });
  l.p.copy(q.world(0, 0.2, 0));
  l.on = o.on !== false;
  w.ups.push((_, t) => {
    f.scale.y = 0.024 * (1 + 0.16 * Math.sin(t * 9 + l.ph) + 0.1 * Math.sin(t * 23));
    f.position.y = l.p.y - 0.072 + f.scale.y * 0.6 - 0.0144;
  });
  return l;
};

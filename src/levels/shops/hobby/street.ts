// Main Street on a table, one to fifty-two. He has been at it since 1952. Every lamp has its moth on a wire, and none of them has a bulb.
// One lamp is on. It isn't one of his.
import * as THREE from 'three';
import type { Builder } from '../../../gfx/builder';
import { glow } from '../../../gfx/materials';
import { noise2, PI, rng, V } from '../../../core/util';
import { LAMP_STEPS } from '../../../play/finds/lamp';
import { kind, M, part, type Sheet } from '../common-b';
import type { Shop } from '../shell';
import { NORTH, SOUTH, type Front } from './paper';
const K = 1 / 52;
/** his ten lamps stand where the real ones do: in one row, on the sidewalk with the lake behind it */
const LAMPS = Array.from({ length: 10 }, (_, i): [number, number] => [-62 + i * 14.2, -6.98]);
/** and the other one stands where the other one stands, as long as that is on his table */
const odd1 = (day: string) => LAMP_STEPS.find((l) => l.day === day && l.at[1] < 12)?.at;
export interface Street {
  /** the lamp, the boy in the hockey sweater, and whether the ten have light. Any day of the week */
  day(d: string): void;
  /** is there power on the table at all? */
  on(v: boolean): void;
  /** put your eye at one end of the street: camera, what it looks at */
  eye: THREE.Vector3;
  far: THREE.Vector3;
  /** the lamp that is on, or the first of the ten, and two places to look at it from */
  lamp: THREE.Vector3;
  near: [THREE.Vector3, THREE.Vector3];
  /** over the middle of the table */
  p: THREE.Vector3;
  /** the boy, when he is on the bench */
  boy: THREE.Vector3;
}
/** a pole with its arm over the road, which is on -z. `n`: which of the ten; the other one has neither bulb nor moth */
const poleOf = (b: Builder, n = -1) => {
  b.use(M.dark(), '#26241f');
  b.cyl(0, 0, 0, 0.0032, 0.0018, 0.112, 6);
  b.bar(0, 0.11, 0, 0, 0.116, -0.022, 0.0014, 4);
  b.cyl(0, 0.111, -0.022, 0.0085, 0.003, 0.007, 8);
  if (n >= 0) {
    b.use(M.matte(), '#b8b4a4');
    b.sphere(0, 0.109, -0.022, 0.0052, 0.005, 0.0052, 8, 6);
    /* he even did the moths */
    b.use(M.dark(), '#8a8478');
    const a = n * 2.4;
    b.bar(0, 0.112, -0.022, Math.sin(a) * 0.014, 0.117, -0.022 + Math.cos(a) * 0.014, 0.0003, 3);
    b.use(M.matte(), '#efe6cc');
    b.push()
      .t(Math.sin(a) * 0.014, 0.117, -0.022 + Math.cos(a) * 0.014)
      .ry(a);
    b.quad([0, 0, 0], [0.0042, 0.0016, -0.001], [0.0036, 0.0016, 0.004], [0, 0, 0.002]);
    b.quad([0, 0, 0.002], [-0.0036, 0.0016, 0.004], [-0.0042, 0.0016, -0.001], [0, 0, 0]);
    b.pop();
  }
};
const person = (b: Builder, x: number, z: number, h: number, coat: string, legs = '#2a3040', stripe?: string) => {
  b.use(M.matte(), legs);
  b.cyl(x, 0.0008, z, h * 0.12, h * 0.13, h * 0.42, 7);
  b.col(coat);
  b.cyl(x, h * 0.4, z, h * 0.19, h * 0.11, h * 0.4, 8);
  if (stripe) {
    b.col(stripe);
    b.cyl(x, h * 0.52, z, h * 0.178, h * 0.165, h * 0.08, 8);
  }
  b.col('#e8b896');
  b.sphere(x, h * 0.88, z, h * 0.11, h * 0.12, h * 0.11, 8, 6);
  b.col('#5a3a20');
  b.sphere(x, h * 0.92, z - h * 0.015, h * 0.118, h * 0.095, h * 0.115, 8, 6);
};
/** the table with the town on it. The middle of the table is at x, z; the street runs along the shop, its west end towards the window */
export function street(S: Shop, b: Builder, P: Sheet, L: THREE.Object3D, x: number, z: number, bench: [number, number, number]): Street {
  const Y = 0.64,
    LEN = 2.5,
    WID = 0.94,
    yaw = PI / 2;
  b.push().t(x, 0, z).ry(yaw);
  /* the table: old, solid, and one leg on a book */
  b.use(M.wood(), '#7a4c2a');
  b.box(0, Y - 0.05, 0, LEN, 0.05, WID, { r: 0.008 });
  for (const s of [1, -1]) {
    b.box(0, Y - 0.17, s * (WID / 2 - 0.05), LEN - 0.12, 0.12, 0.024);
    b.box(s * (LEN / 2 - 0.05), Y - 0.17, 0, 0.024, 0.12, WID - 0.1);
    for (const q of [1, -1]) {
      const up = s > 0 && q > 0 ? 0.034 : 0;
      b.box(s * (LEN / 2 - 0.07), up, q * (WID / 2 - 0.07), 0.07, Y - 0.05 - up, 0.07);
    }
  }
  b.box(0, 0.16, 0, LEN - 0.2, 0.02, WID - 0.16);
  b.use(M.paint(), '#3a4a6a');
  b.box(LEN / 2 - 0.07, 0, WID / 2 - 0.07, 0.15, 0.034, 0.11);
  b.solid(0, 0, 0, LEN, Y, WID, { nocam: true });
  /* below it, everything he has taken out of the town again */
  const r = rng(52);
  for (let i = 0; i < 9; i++) {
    const c = r.pick(['#8a6a48', '#93754f', '#6a5a4a']);
    b.use(M.matte(), c);
    b.box(-1.0 + i * 0.25 + r.r(-0.02, 0.02), 0.18, r.r(-0.18, 0.18), 0.2, r.r(0.09, 0.2), r.r(0.24, 0.36));
  }
  /* the ground, north side away from the door. Its middle is x 1, z -12 of the real street */
  b.t(0, Y, 0);
  const g = (X: number, Z: number): [number, number] => [(X - 1) * K, (Z + 5.6) * K];
  b.use(M.cloth(), '#7a7a3e');
  b.surf(
    44,
    14,
    (u, v) => {
      const X = (u - 0.5) * (LEN - 0.04),
        Q = (0.5 - v) * (WID - 0.04);
      return [X, 0.0015 + 0.0025 * noise2(X * 22, Q * 22) - 0.001, Q];
    },
    { shade: (u, v) => 0.8 + 0.4 * noise2(u * 60, v * 24) },
  );
  b.use(M.wood(), '#c89a62');
  for (const s of [1, -1]) {
    b.box(0, -0.008, s * (WID / 2 - 0.006), LEN, 0.028, 0.012);
    b.box(s * (LEN / 2 - 0.006), -0.008, 0, 0.012, 0.028, WID);
  }
  /* the road, from the painted sheet */
  {
    const [x0, z0] = g(-62, -20.3),
      [x1, z1] = g(64, -3.7),
      [u0, v0, u1, v1] = P.uv('road');
    b.use(P.m);
    b.quad([x0, 0.0052, z1], [x1, 0.0052, z1], [x1, 0.0052, z0], [x0, 0.0052, z0], [u0, v0, u1, v0, u1, v1, u0, v1]);
  }
  /* the lake: blue, two coats, along the edge nearest to it */
  b.use(M.shiny(), '#2f5f7a');
  {
    const [, z0] = g(0, 13.2);
    b.surf(40, 3, (u, v) => {
      const X = (u - 0.5) * (LEN - 0.03);
      return [X, 0.0062 + 0.0012 * noise2(X * 40, v * 9), WID / 2 - 0.012 - v * (WID / 2 - 0.012 - z0 - 0.02 * noise2(X * 3, 4))];
    });
  }
  const lot = (q: Front, north: boolean) => {
    const fl = q.fl ?? 2,
      H = (fl === 1 ? 5.4 : fl === 2 ? 8 : q.id === 'hall' ? 13 : 11) * K,
      D = (north ? 10.5 : 9) * K,
      W2 = q.w * K,
      [cx, fz] = g(q.x, north ? -20.2 : -3.8);
    b.push().t(cx, 0.004, fz);
    if (!north) b.ry(PI);
    b.use(M.matte(), q.wall);
    b.box(0, 0, -D / 2, W2, H, D);
    b.col('#4a443c');
    b.box(0, H, -D / 2, W2 * 0.94, 0.0016, D * 0.94);
    b.col(q.wall);
    b.box(0, H, -0.003, W2 * 1.02, 0.006, 0.008);
    P.pic(b, 'lot ' + q.id, 0, H / 2, 0.0008, W2, H);
    if (q.aw) {
      b.use(M.matte(), q.aw);
      b.push()
        .t(0, H * 0.31, 0.009)
        .rx(0.5);
      b.box(0, 0, 0, W2 * 0.86, 0.0014, 0.022);
      b.pop();
    }
    if (q.id === 'vista') {
      b.use(M.matte(), '#7a1f2a');
      b.box(0, H * 0.3, 0.018, W2 * 0.7, 0.012, 0.036);
      b.box(0, H * 0.36, 0.012, 0.016, H * 0.62, 0.02);
      b.col('#f4e8c8');
      b.box(0, H * 0.306, 0.0365, W2 * 0.66, 0.008, 0.001);
    }
    if (q.id === 'hall') {
      b.use(M.matte(), '#8a8a7c');
      b.box(0, H, -0.03, 0.05, 0.05, 0.05);
      b.cyl(0, H + 0.05, -0.03, 0.036, 0.0, 0.05, 4);
    }
    if (q.id === 'arcade') {
      b.use(M.chrome(), '#e8c860');
      b.tube(
        Array.from({ length: 9 }, (_, i) => {
          const a = -1.2 + i * 0.3;
          return [0.012 - Math.cos(a) * 0.018, H * 0.86 + Math.sin(a) * 0.018, 0.004];
        }),
        (t) => 0.004 * Math.sin(Math.max(0.05, t) * PI),
        5,
      );
    }
    if (q.id === 'bank') {
      /* the first thing anybody sees who comes in from the west. It is turned round, so its west side is on the right */
      b.push()
        .t(W2 / 2 + 0.0006, H * 0.52, -D / 2)
        .ry(PI / 2);
      P.pic(b, 'ghost', 0, 0, 0, D * 0.98, H * 0.94);
      b.pop();
    }
    b.pop();
  };
  for (const q of NORTH) lot(q, true);
  for (const q of SOUTH) lot(q, false);
  LAMPS.forEach(([X, Z], i) => {
    const [a, c] = g(X, Z);
    b.push().t(a, 0.005, c);
    poleOf(b, i);
    b.pop();
  });
  /* cars, trees, a mailbox, and people he likes */
  const car = (X: number, Z: number, yw: number, c: string, long = 1) => {
    const [a, q] = g(X, Z);
    b.push().t(a, 0.0056, q).ry(yw);
    b.use(M.shiny(), c);
    b.box(0, 0.004, 0, 0.034, 0.012, 0.088 * long, { r: 0.003 });
    b.box(0, 0.015, -0.004 * long, 0.03, 0.012, 0.046 * long, { r: 0.004 });
    b.use(M.dark(), '#101214');
    for (const s of [1, -1])
      for (const t of [1, -1]) {
        b.push()
          .t(s * 0.0155, 0.0055, t * 0.027 * long)
          .rz(PI / 2);
        b.cyl(0, -0.002, 0, 0.0055, 0.0055, 0.004, 8);
        b.pop();
      }
    b.pop();
  };
  car(-39, -16.2, PI / 2, '#4a6a4a');
  car(-12, -8, -PI / 2, '#c8c0a8');
  car(24, -16.2, PI / 2, '#7a2a24');
  car(48, -8, -PI / 2, '#3a5a7a', 1.1);
  for (let i = 0; i < 30; i++) {
    const X = -60 + i * 4.3 + r.r(-1, 1),
      [a, q] = g(X, r.r(7, 10.5));
    b.use(M.cloth(), r.pick(['#b8642a', '#c88a34', '#8a4a22', '#4a5a34']));
    b.cyl(a, 0.004, q, 0.0018, 0.0014, 0.03, 4);
    b.sphere(a, 0.045 + r() * 0.012, q, 0.016 + r() * 0.008, 0.02 + r() * 0.01, 0.016 + r() * 0.008, 7, 5);
  }
  const at = (X: number, Z: number, h: number, coat: string, legs?: string, stripe?: string) => {
    const [a, q] = g(X, Z);
    b.push().t(a, 0.0052, q);
    person(b, 0, 0, h * K, coat, legs, stripe);
    b.pop();
  };
  at(-24.6, -18.8, 1.7, '#2a2a30');
  at(-4.6, -5.4, 1.75, '#f0ece0', '#5a5a5a');
  at(-33, -18.6, 1.65, '#8ab0c4', '#d8d0c0');
  at(40.6, -18.2, 1.7, '#3a4a6a', '#1c2430');
  at(10.6, -5.2, 1.55, '#c8552a', '#3a4a5a');
  at(9.6, -5.6, 1.5, '#3a7a6a', '#5a4a3a');
  b.pop();
  /* a few bushes at the end of town, where his table was too short for a church */
  for (let i = 0; i < 7; i++) {
    const [a, q] = g(-61 + r.r(-0.6, 0.8), i < 4 ? -1.5 + i * 1.7 : -23.5 - (i - 4) * 1.6);
    b.push().t(x, Y, z).ry(yaw);
    b.use(M.cloth(), r.pick(['#4a5a34', '#6a6a38', '#8a5a2a']));
    b.sphere(a, 0.012, q, 0.012 + r() * 0.006, 0.014 + r() * 0.008, 0.012 + r() * 0.006, 7, 5);
    b.pop();
  }
  /* what changes: the ten bulbs, the other lamp, the boy */
  const G = new THREE.Group();
  G.position.set(x, Y, z);
  G.rotation.y = yaw;
  L.add(G);
  const warm = glow('#ffd890', 2.2),
    bulbs = part(G, 0, 0, 0, (q) => {
      LAMPS.forEach(([X, Z]) => {
        const [a, c] = g(X, Z);
        q.use(warm);
        q.sphere(a, 0.1135, c - 0.022, 0.0056, 0.0054, 0.0056, 8, 6);
      });
    }),
    halo = glow('#ffcf80', 0.9, { add: true, transparent: true, opacity: 0.55, map: soft() } as any),
    pools = part(G, 0, 0, 0, (q) => {
      LAMPS.forEach(([X, Z]) => {
        const [a, c] = g(X, Z - 1.1);
        q.use(halo);
        q.push()
          .t(a, 0.0066, c)
          .rx(-PI / 2);
        q.pic(0, 0, 0, 0.15, 0.13);
        q.pop();
      });
    });
  const odd = part(G, 0, 0, 0, (q) => {
    poleOf(q);
    q.use(glow('#fff0c8', 3.4));
    q.sphere(0, 0.1085, -0.022, 0.0058, 0.0056, 0.0058, 8, 6);
    q.use(halo);
    q.push()
      .t(0, 0.0016, -0.022)
      .rx(-PI / 2);
    q.pic(0, 0, 0, 0.17, 0.15);
    q.pop();
  });
  const boy = part(G, 0, 0, 0, (q) => person(q, 0, 0, 1.27 * K, '#e8e4d8', '#3a4a6a', '#b5261c')),
    coat = part(G, 0, 0, 0, (q) => person(q, 0, 0, 1.27 * K, '#2f5a9a', '#3a4a6a')),
    dog = part(G, 0, 0, 0, (q) => {
      q.use(M.matte(), '#8a5a30');
      q.box(0, 0.002, 0, 0.0035, 0.004, 0.0075);
      q.box(0, 0.005, 0.0045, 0.003, 0.0032, 0.0034);
      q.bar(0, 0.005, -0.004, 0, 0.009, -0.0055, 0.0005, 3);
    });
  const Q = { eye: V(), far: V(), lamp: V(), near: [V(), V()], p: S.at(x, Y + 0.12, z), boy: S.at(...bench) } as unknown as Street;
  G.updateMatrixWorld(true);
  const wd = (X: number, y: number, Z: number) => {
    const [a, c] = g(X, Z);
    return S.at(x + Math.cos(yaw) * a + Math.sin(yaw) * c, Y + y, z - Math.sin(yaw) * a + Math.cos(yaw) * c);
  };
  Q.eye = wd(-66, 0.052, -13.2);
  Q.far = wd(20, 0.045, -11.4);
  let power = true,
    ten = false;
  const light = () => (bulbs.visible = pools.visible = power && ten);
  Q.on = (v) => {
    power = v;
    light();
  };
  Q.day = (day) => {
    const d = kind(day),
      o = odd1(day),
      [X, Z] = o ?? LAMPS[4];
    odd.visible = !!o;
    if (o) {
      const [a, c] = g(X, Z);
      odd.position.set(a, 0.0062, c);
    }
    Q.lamp.copy(wd(X, 0.088, Z));
    /* from over the road, and closer */
    const k = Z > 0 ? 1 : -1;
    Q.near[0].copy(wd(X - 9, 0.1, Z + k * 7));
    Q.near[1].copy(wd(X - 7.6, 0.092, Z + k * 5.9));
    ten = d === 'sat';
    light();
    boy.visible = d === 'mon';
    coat.visible = d !== 'mon';
    dog.visible = ten;
    const [a, c] = g(13.6, -5.4);
    boy.position.set(a, 0.0058, c);
    boy.rotation.y = PI;
    if (d === 'wed') {
      /* he stands on the bench, under the lamp, and the paint is still wet */
      const q = G.worldToLocal(L.localToWorld(V(...bench)));
      coat.position.copy(q);
    } else coat.position.set(a, 0.0058, c);
    const [e, f] = g(14.8, -5.7);
    dog.position.set(e, 0.0056, f);
    dog.rotation.y = -1.9;
    for (const q of [odd, boy, coat, dog]) q.updateMatrix();
  };
  for (const q of [odd, boy, coat, dog]) q.matrixAutoUpdate = true;
  Q.day('mon');
  return Q;
}
let dot: THREE.Texture | null = null;
/** a soft round spot */
function soft() {
  if (dot) return dot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!,
    q = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)');
  q.addColorStop(0.4, 'rgba(255,255,255,.4)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(c);
  dot.colorSpace = THREE.SRGBColorSpace;
  return dot;
}

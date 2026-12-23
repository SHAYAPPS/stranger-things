// "Helping Hand". It has been played some four thousand times and has paid nothing, and it is not cheating: it means well and has no grip.
// Among the toys lies a brass key with a red tag. It opens the machine.
import * as THREE from 'three';
import type { Dir } from '../../../story/director';
import { Mini } from '../../../story/mini';
import { Builder } from '../../../gfx/builder';
import { glow } from '../../../gfx/materials';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { clamp, damp, PI, rng, TAU, V } from '../../../core/util';
import { flag, setFlag } from '../../../play/state';
import { hoop, M, part, quick, snd, type G } from '../common-b';
import { paper } from './paper';
import type { Reels } from './pinball';
/** how often it had been played on the Monday it all begins */
const PLAYED0 = 4211;
const FL = 0.86,
  RIM = 1.02,
  UP = 1.54,
  CX = 0.27,
  CZ = 0.24;
/** the hole is in the corner on your left, in front */
const HOLE = { x0: -0.385, x1: -0.15, z0: 0.14, z1: 0.375 };
interface Toy {
  /** where it lies, and how */
  p: THREE.Vector3;
  q: THREE.Quaternion;
  r: number;
  a: number;
  z: number;
}
export interface Claw {
  p: THREE.Vector3;
  play(s: Dir): Promise<number>;
  /** move the key nearer to the hole as the week goes on: 0 Monday, 1 Wednesday, 2 Saturday */
  day(n: number): void;
}
/** `b` stands on the floor in the middle of it, +z is where the player stands; `G0` is a group in the same place. `street` is the side that looks out of the window */
export function claw(b: Builder, G0: THREE.Object3D, reels: Reels, street: 1 | -1, glows: THREE.Object3D[]): Claw {
  const P = paper(),
    RED = '#b02a1e',
    p0 = b.world(0, 1.2, 0);
  /* ---- the box */
  b.use(M.dark(), '#141214');
  b.box(0, 0, 0, 0.74, 0.08, 0.72);
  b.use(M.dark(), RED);
  b.box(0, 0.08, 0, 0.8, FL - 0.1, 0.78, { r: 0.02 });
  b.box(0, 1.74, 0, 0.8, 0.29, 0.78, { r: 0.02 });
  b.use(M.dark(), '#e8b84a');
  for (const y of [0.12, 0.8, 1.725, 2.02]) b.box(0, y, 0, 0.812, 0.018, 0.792);
  b.use(M.chrome(), '#d8d8d2');
  for (const s of [1, -1]) for (const t of [1, -1]) b.box(s * 0.387, FL - 0.02, t * 0.377, 0.026, 1.76 - FL, 0.026);
  /* the wall at the back: a night with a beach ball for a moon, which came with it */
  b.use(M.matte(), '#25408a');
  b.box(0, FL - 0.02, -0.372, 0.75, 1.76 - FL, 0.01);
  b.use(M.matte(), '#f2d27a');
  b.push()
    .t(0.16, 1.45, -0.366)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.09, 0.09, 0.001, 22);
  b.pop();
  b.use(M.cloth(), '#e8dcc0');
  b.box(0, FL - 0.03, 0, 0.75, 0.03, 0.74);
  /* the hole, which has never been used */
  b.use(M.matte(), '#070608');
  b.box((HOLE.x0 + HOLE.x1) / 2, FL, (HOLE.z0 + HOLE.z1) / 2, HOLE.x1 - HOLE.x0, 0.002, HOLE.z1 - HOLE.z0);
  b.use(M.chrome(), '#d8d8d2');
  b.bar(HOLE.x1, RIM, HOLE.z0, HOLE.x1, RIM, HOLE.z1, 0.006, 6);
  b.bar(HOLE.x0, RIM, HOLE.z0, HOLE.x1, RIM, HOLE.z0, 0.006, 6);
  b.bar(HOLE.x1, FL, HOLE.z0, HOLE.x1, RIM, HOLE.z0, 0.006, 6);
  /* where you stand: a shelf with a stick, a door for prizes with the maker's film still on it */
  b.use(M.dark(), '#2a2c34');
  b.box(0, 0.76, 0.44, 0.66, 0.05, 0.15, { r: 0.012 });
  b.use(M.chrome(), '#d0d0cc');
  b.cyl(-0.12, 0.81, 0.45, 0.026, 0.022, 0.006, 12);
  b.use(M.dark(), '#1c1a18');
  b.push().t(0.16, 0.81, 0.45);
  b.cyl(0, 0, 0, 0.03, 0.028, 0.006, 14);
  b.use(M.shiny(), '#e8b84a');
  b.cyl(0, 0.006, 0, 0.023, 0.022, 0.008, 14);
  b.pop();
  b.use(M.dark(), '#1a1a1e');
  b.box(-0.2, 0.2, 0.386, 0.28, 0.26, 0.014, { r: 0.004 });
  b.use(M.chrome(), '#c8ccca');
  b.box(-0.2, 0.215, 0.394, 0.25, 0.2, 0.006);
  P.pic(b, 'played', 0.19, 0.58, 0.3925, 0.32);
  b.use(M.dark(), '#33343a');
  b.box(0.19, 0.22, 0.386, 0.22, 0.26, 0.012, { r: 0.004 });
  b.use(M.chrome(), '#d0d0cc');
  b.box(0.19, 0.38, 0.393, 0.03, 0.05, 0.006);
  b.use(M.glass(), '#d4e0e6');
  const gh = 1.745 - FL,
    gy = FL + gh / 2 - 0.01;
  b.pic(0, gy, 0.3895, 0.75, gh);
  for (const s of [1, -1]) {
    b.push().ry((s * PI) / 2);
    b.pic(0, gy, 0.3995, 0.73, gh);
    b.pop();
  }
  for (const f of [0, PI]) {
    b.push()
      .t(HOLE.x1, (FL + RIM) / 2, (HOLE.z0 + HOLE.z1) / 2)
      .ry(PI / 2 + f);
    b.pic(0, 0, 0, HOLE.z1 - HOLE.z0, RIM - FL);
    b.pop();
    b.push()
      .t((HOLE.x0 + HOLE.x1) / 2, (FL + RIM) / 2, HOLE.z0)
      .ry(f);
    b.pic(0, 0, 0, HOLE.x1 - HOLE.x0, RIM - FL);
    b.pop();
  }
  b.solid(0, 0, 0, 0.84, 2.03, 0.86);
  /* ---- what glows: the sign on two sides, a tube under the roof */
  const g = new Builder(null);
  g.cast = false;
  g.use(glow('#ffffff', 1.0, { map: P.tex }));
  {
    const [u0, v0, u1, v1] = P.uv('claw');
    g.pic(0, 1.885, 0.3925, 0.76, 0.235, u0, v0, u1, v1);
    g.push().ry((street * PI) / 2);
    g.pic(0, 1.885, 0.4025, 0.74, 0.235, u0, v0, u1, v1);
    g.pop();
  }
  g.use(glow('#fff4dc', 1.5));
  g.box(0, 1.72, 0.345, 0.66, 0.014, 0.02);
  const gl = g.build(G0) as THREE.Object3D;
  glows.push(...gl.children);
  const q = new Builder(null);
  q.cast = false;
  q.use(reels.m);
  q.pic(0.19 - 0.32 * 0.17, 0.58 - 0.096 * 0.12, 0.394, 0.32 * 0.52, 0.096 * 0.42, ...reels.uv(1));
  q.build(G0);
  const count = () => PLAYED0 + ((flag('arcade.claw') as number) || 0);
  reels.show(1, count(), 5);
  /* ---- the toys: all in one piece, moved one at a time by hand */
  const T: Toy[] = [],
    r = rng(4211),
    tb = new Builder(null);
  tb.cast = false;
  const put = (rad: number, f: (c: Builder) => void) => {
    tb.use(M.cloth());
    const a = tb.g.p.length / 3;
    f(tb);
    tb.use(M.cloth());
    T.push({ p: V(), q: new THREE.Quaternion(), r: rad, a, z: tb.g.p.length / 3 });
  };
  const bear = (c: string, m: string, ears: 'round' | 'long') => (o: Builder) => {
    o.col(c);
    o.sphere(0, 0, 0, 0.052, 0.056, 0.048, 9, 6);
    o.sphere(0, 0.078, 0.004, 0.041, 0.038, 0.038, 9, 6);
    for (const s of [1, -1]) {
      if (ears === 'round') o.sphere(s * 0.029, 0.112, 0, 0.0155, 0.0155, 0.01, 6, 4);
      else o.sphere(s * 0.018, 0.138, -0.004, 0.012, 0.04, 0.008, 6, 5);
      o.sphere(s * 0.054, 0.028, 0.012, 0.017, 0.03, 0.017, 6, 4);
      o.sphere(s * 0.03, -0.04, 0.032, 0.02, 0.019, 0.03, 6, 4);
    }
    o.col(m);
    o.sphere(0, 0.069, 0.036, 0.016, 0.013, 0.011, 6, 4);
    o.sphere(0, 0.0, 0.034, 0.03, 0.036, 0.02, 7, 5);
    o.col('#171412');
    for (const s of [1, -1]) o.sphere(s * 0.0155, 0.088, 0.036, 0.0045, 0.005, 0.004, 5, 3);
    o.sphere(0, 0.074, 0.046, 0.005, 0.004, 0.004, 5, 3);
  };
  const fish = (c: string, c2: string) => (o: Builder) => {
    o.col(c);
    o.sphere(0, 0, 0, 0.03, 0.045, 0.075, 9, 7);
    o.col(c2);
    o.push().ry(PI / 2);
    o.prism(
      [
        [0.06, 0],
        [0.115, -0.042],
        [0.105, 0],
        [0.115, 0.042],
      ],
      -0.008,
      0.008,
    );
    o.prism(
      [
        [-0.03, 0.036],
        [0.03, 0.036],
        [0.036, 0.068],
      ],
      -0.005,
      0.005,
    );
    o.pop();
    o.col('#f4f0e4');
    for (const s of [1, -1]) o.sphere(s * 0.023, 0.012, 0.046, 0.007, 0.01, 0.01, 6, 4);
    o.col('#171412');
    for (const s of [1, -1]) o.sphere(s * 0.029, 0.012, 0.049, 0.004, 0.005, 0.005, 5, 3);
  };
  const duck = (o: Builder) => {
    o.col('#f0c83a');
    o.sphere(0, 0, 0, 0.048, 0.042, 0.062, 9, 6);
    o.sphere(0, 0.066, 0.03, 0.034, 0.033, 0.034, 8, 6);
    o.sphere(0, 0.024, -0.058, 0.02, 0.012, 0.026, 6, 4);
    o.col('#e07a2a');
    o.sphere(0, 0.058, 0.066, 0.017, 0.007, 0.018, 6, 4);
    o.col('#171412');
    for (const s of [1, -1]) o.sphere(s * 0.018, 0.076, 0.055, 0.005, 0.006, 0.004, 5, 3);
  };
  const ball = (c: string, c2: string) => (o: Builder) => {
    const a = new THREE.Color(c),
      z = new THREE.Color(c2);
    o.col('#ffffff');
    for (let i = 0; i < 6; i++) {
      o.tint.copy(i & 1 ? a : z);
      o.surf(2, 6, (u, v) => {
        const p = ((i + u) / 6) * TAU,
          t = v * PI;
        return [Math.cos(p) * Math.sin(t) * 0.056, -Math.cos(t) * 0.056, -Math.sin(p) * Math.sin(t) * 0.056];
      });
    }
  };
  const loon = (o: Builder) => {
    o.col('#17191d');
    o.sphere(0, 0, 0, 0.044, 0.036, 0.074, 9, 6);
    o.tube(
      [
        [0, 0.01, 0.045],
        [0, 0.05, 0.062],
        [0, 0.078, 0.06],
      ],
      0.019,
      7,
    );
    o.sphere(0, 0.09, 0.066, 0.022, 0.021, 0.028, 7, 5);
    o.sphere(0, 0.088, 0.1, 0.005, 0.005, 0.024, 5, 4);
    o.col('#f0f0ea');
    o.sphere(0, -0.012, 0.004, 0.04, 0.028, 0.068, 8, 5);
    for (let i = 0; i < 8; i++) o.sphere((i % 2 ? 1 : -1) * 0.026, 0.026, -0.04 + i * 0.009, 0.004, 0.004, 0.004, 4, 3);
    o.col('#b02a22');
    for (const s of [1, -1]) o.sphere(s * 0.019, 0.096, 0.076, 0.004, 0.004, 0.004, 5, 3);
  };
  /* one of them is a hand-knitted one that Dot put in when it looked empty */
  const sock = (o: Builder) => {
    for (let i = 0; i < 9; i++) {
      o.col(i % 3 === 1 ? '#f0e8d4' : i % 3 ? '#a8301e' : '#2f5a7a');
      const a = i * 0.62;
      o.sphere(Math.cos(a) * 0.05, -0.02 + i * 0.004, Math.sin(a) * 0.05, 0.026, 0.024, 0.026, 7, 5);
    }
    o.col('#171412');
    for (const s of [1, -1]) o.sphere(Math.cos(4.96) * 0.05 + s * 0.012, 0.034, Math.sin(4.96) * 0.05, 0.004, 0.004, 0.004, 5, 3);
  };
  const kinds: [number, (c: Builder) => void][] = [
    [0.072, bear('#a86a3a', '#e8d0a8', 'round')],
    [0.072, bear('#d86a8a', '#f4dce0', 'long')],
    [0.06, fish('#e07a2a', '#f0c83a')],
    [0.056, ball('#d8342a', '#f4f0e4')],
    [0.064, duck],
    [0.072, bear('#6a7ac8', '#d8dcf0', 'round')],
    [0.064, loon],
    [0.06, fish('#3a8a9a', '#a8d8c8')],
    [0.056, ball('#2a5ab8', '#f0c83a')],
    [0.072, bear('#e8dcc0', '#c8a878', 'long')],
  ];
  for (let i = 0; i < 27; i++) {
    const [rad, f] = kinds[(i * 7) % 10];
    put(i === 19 ? 0.07 : rad, i === 19 ? sock : f);
  }
  const toys = tb.build(G0) as THREE.Object3D,
    tm = toys.children[0] as THREE.Mesh,
    pos = tm.geometry.attributes.position as THREE.BufferAttribute,
    nor = tm.geometry.attributes.normal as THREE.BufferAttribute,
    P0 = (pos.array as Float32Array).slice(),
    N0 = (nor.array as Float32Array).slice(),
    v = V();
  tm.geometry.computeBoundingSphere();
  tm.frustumCulled = false;
  const pose = (t: Toy) => {
    for (let i = t.a; i < t.z; i++) {
      v.set(P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2])
        .applyQuaternion(t.q)
        .add(t.p);
      pos.setXYZ(i, v.x, v.y, v.z);
      v.set(N0[i * 3], N0[i * 3 + 1], N0[i * 3 + 2]).applyQuaternion(t.q);
      nor.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
  /* let them fall in, one after the other */
  const inHole = (x: number, z: number, m: number) => x < HOLE.x1 + m && z > HOLE.z0 - m;
  T.forEach((t, i) => {
    let bx = 0,
      bz = 0,
      by = 9;
    for (let k = 0; k < 14; k++) {
      const x = r.r(-0.31, 0.31),
        z = r.r(-0.3, 0.31);
      if (inHole(x, z, t.r)) continue;
      let y = FL + t.r * 0.8;
      for (let j = 0; j < i; j++) {
        const o = T[j],
          d = Math.hypot(o.p.x - x, o.p.z - z),
          s = (o.r + t.r) * 0.84;
        if (d < s) y = Math.max(y, o.p.y + Math.sqrt(s * s - d * d));
      }
      if (y < by) [bx, by, bz] = [x, y, z];
    }
    t.p.set(bx, by, bz);
    t.q.setFromEuler(new THREE.Euler(r.r(-1.3, 0.5), r.r(-1.4, 1.4), r.r(-0.9, 0.9)));
    pose(t);
  });
  /* ---- the key */
  const key = part(G0, 0, 0, 0, (c) => {
    c.use(M.chrome(), '#e0b040');
    c.push().rx(-PI / 2 + 0.3);
    hoop(c, 0, 0, 0, 0.014, 0.0035, 14, 5);
    c.box(0, -0.066, 0, 0.0065, 0.052, 0.0045);
    c.box(0.008, -0.064, 0, 0.012, 0.006, 0.0035);
    c.box(0.007, -0.053, 0, 0.009, 0.005, 0.0035);
    c.pop();
    c.push()
      .t(0.0, 0.002, -0.05)
      .rx(-PI / 2 + 0.25)
      .rz(0.3);
    P.pic(c, 'tag key', 0, 0, 0.002, 0.084);
    c.push().ry(PI);
    P.pic(c, 'tag key', 0, 0, 0.002, 0.084);
    c.pop();
    c.pop();
    c.use(M.chrome(), '#a8a8a2');
    c.bar(0, 0.002, -0.014, 0.006, 0.004, -0.034, 0.0018, 4);
  });
  key.traverse((o) => (o.matrixAutoUpdate = true));
  /* ---- the hand */
  const move = new THREE.Group();
  G0.add(move);
  b.use(M.chrome(), '#a8acae');
  for (const s of [1, -1]) b.bar(s * 0.355, 1.695, -0.36, s * 0.355, 1.695, 0.36, 0.007, 6);
  const bridge = part(G0, 0, 1.685, 0, (c) => {
    c.use(M.chrome(), '#c0c4c4');
    c.box(0, -0.007, 0, 0.72, 0.014, 0.03);
  });
  const head = part(move, 0, 0, 0, (c) => {
    c.use(M.chrome(), '#dcdcd8');
    c.cyl(0, 0.0, 0, 0.034, 0.03, 0.045, 14);
    c.sphere(0, 0.0, 0, 0.034, 0.018, 0.034, 14, 6);
    c.use(M.dark(), RED);
    c.cyl(0, 0.045, 0, 0.022, 0.014, 0.03, 12);
  });
  const rope = part(move, 0, 0.07, 0, (c) => {
    c.use(M.dark(), '#1c1c20');
    c.cyl(0, 0, 0, 0.0045, 0.0045, 1, 6);
  });
  const fingers = [0, 1, 2].map((i) => {
    const hinge = new THREE.Group();
    hinge.rotation.y = (i / 3) * TAU + PI / 6;
    head.add(hinge);
    const f = part(hinge, 0, 0.004, 0.03, (c) => {
      c.use(M.chrome(), '#d0d4d4');
      c.tube(
        [
          [0, 0, 0],
          [0, -0.03, 0.034],
          [0, -0.075, 0.04],
          [0, -0.112, 0.018],
          [0, -0.124, 0.0],
        ],
        (t) => 0.0065 - t * 0.002,
        6,
      );
    });
    return f;
  });
  const C = { x: 0, z: 0, y: UP, open: 1, sway: 0 };
  const hand = () => {
    move.position.set(C.x, C.y, C.z);
    move.rotation.z = Math.sin(E.t * 5.2) * C.sway;
    bridge.position.z = C.z;
    rope.scale.y = Math.max(0.01, 1.69 - C.y - 0.07);
    for (const f of fingers) f.rotation.x = 0.1 - C.open * 0.62;
  };
  for (const o of [move, bridge]) o.traverse((c) => (c.matrixAutoUpdate = true));
  C.x = 0.1;
  C.z = -0.1;
  hand();
  /** 0 it lies there, 1 it hangs on the edge of the hole, 2 it hangs on the hand itself */
  const st = () => (flag('arcade.key') as number) || 0;
  const HANG = V(HOLE.x1, RIM - 0.012, 0.25);
  let when = 0;
  const lie = () => {
    const k = st();
    key.removeFromParent();
    if (k === 2) {
      fingers[0].add(key);
      key.position.set(0, -0.082, 0.036);
      key.rotation.set(1.1, 0, 0);
    } else {
      G0.add(key);
      if (k === 1) {
        key.position.copy(HANG);
        key.rotation.set(1.25, 1.2, 0);
      } else {
        const [x, z, yaw] = [
          [0.2, -0.16, 0.6],
          [0.06, 0.02, -0.4],
          [-0.08, 0.16, -1.0],
        ][when];
        let y = FL + 0.03;
        for (const t of T) {
          const d = Math.hypot(t.p.x - x, t.p.z - z);
          if (d < t.r) y = Math.max(y, t.p.y + Math.sqrt(t.r * t.r - d * d) + 0.012);
        }
        key.position.set(x, y, z);
        key.rotation.set(0.1, yaw, 0.06);
      }
    }
    key.traverse((o) => o.updateMatrix());
  };
  lie();
  const world = (x: number, y: number, z: number) => G0.localToWorld(V(x, y, z));
  return {
    p: p0,
    day(n) {
      when = clamp(Math.round(n), 0, 2);
      lie();
    },
    async play(s) {
      if (quick(s)) {
        await s.wait(0.05);
        return 0;
      }
      let n = 0;
      const a = E.player.a!;
      a.root.visible = false;
      try {
        await s.cut(
          async () => {
            const tall = innerHeight > innerWidth;
            s.shot({ from: world(0.02, 1.55, tall ? 1.35 : 1.12), look: world(0, 1.18, 0), fov: tall ? 62 : 47, dur: 1e5, dof: 0, hand: 0.1 });
            n = await s.mini(
              new Hand({
                C,
                T,
                key,
                hand,
                pose,
                lie,
                at: () => world(C.x, C.y, C.z),
                coin() {
                  setFlag('arcade.claw', count() - PLAYED0 + 1);
                  return count();
                },
                roll: (x) => reels.show(1, x, 5),
                count,
                st,
              }),
            );
          },
          { skip: false, bars: false },
        );
      } finally {
        a.root.visible = true;
        C.open = 1;
        C.y = UP;
        C.sway = 0;
        hand();
      }
      return n;
    },
  };
}
interface Rig {
  C: { x: number; z: number; y: number; open: number; sway: number };
  T: Toy[];
  key: THREE.Object3D;
  hand(): void;
  pose(t: Toy): void;
  lie(): void;
  at(): THREE.Vector3;
  coin(): number;
  roll(x: number): void;
  count(): number;
  st(): number;
}
/** one quarter after the other, until you have had enough. Gives back how often */
class Hand extends Mini<number> {
  help: [string, string][] = [
    ['A D', 'Left and right'],
    ['W S', 'Back and front'],
    ['use', 'Let it down'],
    ['alt', 'Walk away'],
  ];
  private st: 'aim' | 'down' | 'shut' | 'up' | 'go' | 'drop' | 'end' = 'aim';
  private k = 0;
  private left = 20;
  private n = 0;
  private toy: Toy | null = null;
  private withKey = false;
  private how: 'air' | 'pat' | 'slip' | 'rim' | 'heavy' | 'key' = 'air';
  private p0 = V();
  private q0 = new THREE.Quaternion();
  private low = FL + 0.12;
  private num = 0;
  private word = '';
  private wordT = 0;
  private fall = -1;
  private vy = 0;
  private hum: ReturnType<Mini['loop']>;
  private drag = false;
  constructor(private R: Rig) {
    super(960, 540);
    this.num = R.count();
    if (E.input.dev === 'touch')
      this.help = [
        ['Drag', 'Move it'],
        ['Tap', 'Let it down'],
        ['alt', 'Walk away'],
      ];
    this.hum = this.loop('hum', { v: 0 });
  }
  private to(s: typeof this.st) {
    this.st = s;
    this.k = 0;
  }
  private say(t: string, d = 2.2) {
    this.word = t;
    this.wordT = d;
  }
  /** what will it get hold of? The nearest thing under it, or nothing */
  private choose() {
    const { C, T, key } = this.R;
    this.withKey = false;
    this.toy = null;
    this.low = FL + 0.13;
    const k = this.R.st(),
      kx = key.position;
    if (k < 2 && Math.hypot(kx.x - C.x, kx.z - C.z) < 0.062) {
      this.withKey = true;
      this.how = 'key';
      this.low = kx.y + 0.118;
      return;
    }
    let best = 0.085;
    for (const t of T) {
      const d = Math.hypot(t.p.x - C.x, t.p.z - C.z);
      if (d < best + (t.p.y - FL) * 0.06) {
        /* the one on top wins */
        if (this.toy && t.p.y < this.toy.p.y - 0.02) continue;
        best = Math.max(0.05, d);
        this.toy = t;
      }
    }
    if (!this.toy) {
      this.how = 'air';
      return;
    }
    this.low = this.toy.p.y + 0.115;
    this.how = (['slip', 'pat', 'rim', 'heavy'] as const)[this.n % 4];
    this.p0.copy(this.toy.p);
    this.q0.copy(this.toy.q);
  }
  step(dt: number) {
    const R = this.R,
      C = R.C,
      i = E.input;
    if (this.bot || this.t > 900) return this.win(this.n, 0);
    if (i.hit.has('alt') && !this.ended) return this.win(this.n, 0);
    this.wordT -= dt;
    this.k += dt;
    /* the counter turns over */
    if (this.num < R.count()) {
      this.num = Math.min(R.count(), this.num + dt * 2.4);
      R.roll(this.num);
    }
    let on = 0;
    const move = (x: number, z: number, v = 0.34) => {
      const a = clamp(C.x + x * v * dt, -CX, CX + 0.04),
        c = clamp(C.z + z * v * dt, -CZ - 0.04, CZ);
      if (Math.abs(a - C.x) + Math.abs(c - C.z) > 1e-5) on = 1;
      C.x = a;
      C.z = c;
    };
    const glide = (x: number, z: number) => {
      const dx = x - C.x,
        dz = z - C.z,
        d = Math.hypot(dx, dz);
      if (d < 0.004) return true;
      const s = Math.min(d, 0.26 * dt) / d;
      C.x += dx * s;
      C.z += dz * s;
      on = 1;
      return false;
    };
    const height = (y: number, v: number) => {
      const d = y - C.y;
      C.y += Math.sign(d) * Math.min(Math.abs(d), v * dt);
      if (Math.abs(d) > 1e-3) on = 1;
      return Math.abs(y - C.y) < 1e-3;
    };
    if (this.st === 'aim') {
      const fx = (i.down.has('right') ? 1 : 0) - (i.down.has('left') ? 1 : 0) || i.mx,
        fz = (i.down.has('down') ? 1 : 0) - (i.down.has('up') ? 1 : 0) || -i.my;
      if (this.n || this.k > 0.3) {
        if (Math.abs(fx) + Math.abs(fz) > 0.1) move(clamp(fx, -1, 1), clamp(fz, -1, 1));
        if (this.held && Math.abs(this.dx) + Math.abs(this.dy) > 0.6) {
          this.drag = true;
          C.x = clamp(C.x + this.dx * 0.0011, -CX, CX + 0.04);
          C.z = clamp(C.z + this.dy * 0.0013, -CZ - 0.04, CZ);
          on = 1;
        }
        if (on || this.left < 20) this.left -= dt;
      }
      C.sway = damp(C.sway, on ? 0.05 : 0.015, 4, dt);
      const go = i.hit.has('use') || i.hit.has('skip') || (!this.held && this.was && !this.drag);
      if (!this.held) this.drag = false;
      if ((go && this.k > 0.4) || this.left <= 0) {
        A.sfx('coin', { p: R.at(), v: 0.4 });
        R.coin();
        this.choose();
        this.to('down');
        this.word = '';
      }
    } else if (this.st === 'down') {
      if (height(this.low, 0.3)) this.to('shut');
    } else if (this.st === 'shut') {
      if (this.how === 'pat') {
        /* there, there */
        const p = this.k * 2.6;
        C.open = p < 3 ? 0.55 + 0.4 * Math.cos(p * TAU) : 1;
        C.y = this.low + (p < 3 ? 0.012 * Math.cos(p * TAU) : 0);
        if (this.toy && p < 3) this.nod(Math.sin(p * TAU) * 0.012);
        if (p > 3.5) {
          this.say('There, there');
          this.to('up');
        }
      } else {
        C.open = Math.max(this.how === 'air' ? 0 : 0.36, C.open - dt * 1.3);
        if (this.k > 0.9) {
          if (this.how === 'heavy' && this.k < 2.6) {
            /* the motor does what it can */
            C.y = this.low + Math.abs(Math.sin(this.k * 22)) * 0.004;
            this.nod(Math.sin(this.k * 44) * 0.002);
            on = 0.7;
          } else this.to('up');
        }
      }
    } else if (this.st === 'up') {
      if (this.how === 'heavy') C.open = Math.min(1, C.open + dt * 3);
      const top = height(UP, 0.2);
      if (this.withKey) {
        R.key.position.set(C.x, C.y - 0.118, C.z);
        R.key.rotation.x = damp(R.key.rotation.x, 1.2, 4, dt);
      } else if (this.toy && (this.how === 'slip' || this.how === 'rim')) {
        if (this.how === 'slip' && C.y > this.low + 0.13) {
          /* it was all going so well */
          C.open = 0.62;
          this.fall = 0;
          this.vy = 0;
          this.how = 'air';
          snd('squeak', R.at(), 0.35, 1.3);
        } else if (this.fall < 0) this.carry();
      }
      if (top && this.fall < 0) this.to(this.how === 'rim' || this.withKey ? 'go' : 'end');
    } else if (this.st === 'go') {
      const there = this.withKey && R.st() === 1 ? glide(0.1, -0.1) : glide(HOLE.x1 + (this.withKey ? 0.0 : 0.03), 0.25);
      C.sway = damp(C.sway, 0.03, 3, dt);
      if (this.withKey) R.key.position.set(C.x, C.y - 0.118, C.z);
      else this.carry();
      if (there) this.to('drop');
    } else if (this.st === 'drop') {
      if (this.withKey) {
        if (R.st() === 1) {
          /* it opens, it shakes, it means it. The key stays where it is */
          C.open = this.k < 1.6 ? 0.36 + 0.6 * Math.abs(Math.sin(this.k * 4)) : damp(C.open, 1, 5, dt);
          C.sway = 0.09;
          if (this.k > 1.9) {
            setFlag('arcade.key', 2);
            R.lie();
            this.say('Now it has a key');
            this.to('end');
          }
        } else if (height(RIM + 0.13, 0.22)) {
          C.open = Math.min(1, C.open + dt * 1.6);
          R.key.position.lerp(V(HOLE.x1, RIM - 0.012, 0.25), 0.2);
          if (this.k > 2) {
            snd('plink', R.at(), 0.7);
            setFlag('arcade.key', 1);
            R.lie();
            this.say('On the hook');
            this.to('end');
          }
        }
      } else if (this.toy) {
        /* it lands on the edge. It thinks about it */
        const t = this.toy;
        if (this.k < 0.5) {
          C.open = Math.min(1, C.open + dt * 2.4);
          t.p.y = damp(t.p.y, RIM + t.r * 0.8, 9, dt);
        } else {
          const a = Math.min(1, (this.k - 0.5) / 2.3),
            sw = Math.sin(this.k * 4.2) * 0.3 * (1 - a * 0.4);
          t.q.setFromEuler(new THREE.Euler(0, 0, -sw)).multiply(this.q0);
          t.p.x = HOLE.x1 + 0.012 - sw * 0.05;
          if (this.k > 2.8) {
            /* back to the others */
            this.fall = 0;
            this.vy = 0.12;
            this.say('It thought about it');
            this.to('end');
          }
        }
        R.pose(t);
      }
    } else if (this.st === 'end') {
      C.open = damp(C.open, 1, 4, dt);
      C.sway = damp(C.sway, 0.015, 2, dt);
      height(UP, 0.3);
      if (this.k > 1.1 && this.fall < 0) {
        this.n++;
        this.left = 20;
        this.toy = null;
        this.withKey = false;
        this.to('aim');
      }
    }
    if (this.fall >= 0 && this.toy) this.drop(dt);
    this.hum.vol(on ? 0.16 : 0, 0.06);
    this.was = this.held;
    R.hand();
  }
  private was = false;
  /** it hangs in the hand */
  private carry() {
    const t = this.toy!,
      C = this.R.C;
    t.p.set(C.x, C.y - 0.115, C.z);
    t.q.setFromEuler(new THREE.Euler(0, 0, Math.sin(E.t * 5.2) * C.sway * 1.6)).multiply(this.q0);
    this.R.pose(t);
  }
  private nod(d: number) {
    const t = this.toy;
    if (!t) return;
    t.p.y = this.p0.y + d;
    this.R.pose(t);
  }
  /** back to where it was, or near enough */
  private drop(dt: number) {
    const t = this.toy!;
    this.fall += dt;
    this.vy -= 6.5 * dt;
    t.p.y += this.vy * dt;
    t.p.x = damp(t.p.x, this.p0.x, 7, dt);
    t.p.z = damp(t.p.z, this.p0.z, 7, dt);
    t.q.slerp(this.q0, 1 - Math.exp(-6 * dt));
    if (t.p.y <= this.p0.y) {
      t.p.copy(this.p0);
      if (this.vy < -0.5) {
        A.sfx('thud', { p: this.R.at(), v: 0.16, r: 1.9 });
        this.vy *= -0.22;
        t.p.y += 0.002;
      } else {
        this.fall = -1;
        t.q.copy(this.q0);
      }
    }
    this.R.pose(t);
  }
  draw(g: G) {
    const line = (t: string, x: number, y: number, px: number, a = 1, c = '#fff2d2') => {
      g.globalAlpha = a;
      g.font = `700 ${px}px Overpass`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = px * 0.22;
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(10,8,14,.75)';
      g.strokeText(t, x, y);
      g.fillStyle = c;
      g.fillText(t, x, y);
      g.globalAlpha = 1;
    };
    if (this.st === 'aim' && this.left < 19.9)
      line(String(Math.max(0, Math.ceil(this.left))), this.W / 2, 42, 30, 1, this.left < 5 ? '#ff9a6a' : '#ffe08a');
    if (this.wordT > 0) line(this.word, this.W / 2, 92, 24, clamp(this.wordT * 2.5), '#ffe08a');
  }
}

// The things in Second Reel that do something: the snail that rewinds, the popcorn machine, the beads, the set, the slot for returns.
// Each builds itself where the builder stands, facing +z, and gives back what a scene can call.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import { Builder } from '../../../gfx/builder';
import { glow } from '../../../gfx/materials';
import { E } from '../../../core/engine';
import { clamp, damp, noise2, PI, rng, smooth, TAU, V } from '../../../core/util';
import { programme, tube, type Set_ } from '../../../play/tv';
import { hoop, M, part, snd, tick, type G, type Sheet } from '../common-b';
import type { Shop } from '../shell';
import { cover } from './covers';
import { film } from './films';
import { F, fit } from '../../../kit/signs';
type Lv = THREE.Object3D;
const spot = (g: THREE.Object3D, x = 0, y = 0, z = 0) => g.localToWorld(V(x, y, z));
// ---- the snail
export interface Snail {
  /** put a tape in: the shell turns, the eyes come out, it rings. Resolves the seconds it takes */
  go(): number;
  busy(): boolean;
  p: THREE.Vector3;
}
/** a tape rewinder in the shape of a snail. The shell is the reel, the eyes go up while it works. It looks along +x */
export function snail(w: World, S: Shop, P: Sheet, L: Lv, x: number, y: number, z: number, yaw: number): Snail {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  L.add(g);
  part(g, 0, 0, 0, (b) => {
    /* the foot: long, flat, turned up at the front into a neck */
    b.use(M.shiny(), '#e6c88c');
    const spine: [number, number, number, number][] = [
      [-0.2, 0.008, 0.006, 0.006],
      [-0.17, 0.018, 0.034, 0.016],
      [-0.1, 0.028, 0.056, 0.026],
      [0.02, 0.032, 0.062, 0.03],
      [0.11, 0.036, 0.054, 0.032],
      [0.16, 0.058, 0.043, 0.036],
      [0.185, 0.1, 0.036, 0.034],
      [0.2, 0.138, 0.036, 0.034],
      [0.216, 0.158, 0.024, 0.02],
      [0.226, 0.162, 0.002, 0.002],
    ];
    const n = spine.length - 1;
    b.surf(
      12,
      n * 2,
      (u, v) => {
        const k = v * n,
          i = Math.min(n - 1, Math.floor(k)),
          f = k - i,
          q = [0, 1, 2, 3].map((j) => spine[i][j] + (spine[i + 1][j] - spine[i][j]) * f),
          a = u * TAU,
          t = i < 5 ? 0 : (i + f - 5) * 0.32;
        return [q[0] - Math.sin(a) * q[3] * Math.sin(t), Math.max(0.002, q[1] + Math.sin(a) * q[3] * Math.cos(t)), Math.cos(a) * q[2]];
      },
      { closed: true, flip: true },
    );
    b.use(M.dark(), '#3a2a20');
    b.push()
      .t(0.224, 0.128, 0)
      .ry(PI / 2);
    b.box(0, -0.004, 0, 0.034, 0.005, 0.004);
    b.pop();
    /* a button where nobody expects one */
    b.use(M.paint(), '#b5261c');
    b.cyl(-0.135, 0.036, 0, 0.012, 0.012, 0.012, 12);
  });
  const shell = part(g, -0.02, 0.148, 0, (b) => {
    b.use(M.paint(), '#d8762e');
    b.push().rx(PI / 2);
    b.cyl(0, -0.047, 0, 0.116, 0.12, 0.094, 28);
    b.pop();
    b.use(M.chrome(), '#d8c08a');
    for (const s of [1, -1]) hoop(b, 0, 0, s * 0.047, 0.119, 0.0045, 24, 5);
    P.pic(b, 'spiral', 0, 0, 0.0485, 0.226);
    b.push().ry(PI);
    P.pic(b, 'spiral', 0, 0, 0.0485, 0.226);
    b.pop();
  });
  /* the slot is on top and does not turn */
  part(g, -0.02, 0.262, 0, (b) => {
    b.use(M.dark(), '#2a201a');
    b.box(0, 0, 0, 0.15, 0.022, 0.05, { r: 0.006 });
  });
  const tape = part(g, -0.02, 0.27, 0, (b) => {
    b.use(M.dark(), '#1c1a1c');
    b.box(0, 0, 0, 0.13, 0.075, 0.018);
    P.pic(b, 'case', 0, 0.045, 0.0095, 0.09, 0.022);
  });
  tape.visible = false;
  const eyes = part(g, 0.2, 0.15, 0, (b) => {
    for (const s of [1, -1]) {
      b.use(M.shiny(), '#e6c88c');
      b.bar(0, -0.05, s * 0.012, 0.012, 0.062, s * 0.032, 0.0055, 7);
      b.use(M.shiny(), '#fbf4e0');
      b.sphere(0.013, 0.07, s * 0.033, 0.0135, 0.0135, 0.0135, 10, 8);
      b.use(M.dark(), '#141012');
      b.sphere(0.0235, 0.071, s * 0.034, 0.0052, 0.0062, 0.0062, 8, 6);
    }
  });
  let t = -1,
    up = 0;
  const T = 4.6,
    q = { p: V() } as Snail;
  let said = 0;
  q.go = () => {
    if (t < 0) {
      t = 0;
      said = 0;
      tape.visible = true;
      snd('tape', q.p, 0.8);
    }
    return T;
  };
  q.busy = () => t >= 0;
  tick(w, S, (dt, now) => {
    if (t >= 0) {
      t += dt;
      const run = smooth(0.5, 1.1, t) * (1 - smooth(T - 0.9, T - 0.5, t));
      shell.rotation.z += dt * 19 * run;
      tape.position.y = 0.27 - 0.052 * smooth(0, 0.4, t) + 0.052 * smooth(T - 0.4, T - 0.15, t);
      if (t > 0.6 + said * 0.42 && t < T - 0.9) {
        said++;
        snd('spin', q.p, 0.5, 1 + said * 0.03);
      }
      if (t > T - 0.35 && said < 99) {
        said = 99;
        snd('ding', q.p, 0.8);
      }
      if (t > T + 6) {
        tape.visible = false;
        t = -1;
      } else if (t > T + 0.4) up = Math.min(up, 0.55);
    }
    const on = t >= 0 && t < T;
    up = damp(up, on ? 1 : 0.12 + 0.1 * Math.sin(now * 0.7) * Math.sin(now * 0.23), on ? 7 : 2, dt);
    eyes.position.y = 0.112 + up * 0.05;
    eyes.rotation.z = on ? Math.sin(now * 23) * 0.06 : 0.25 * Math.sin(now * 0.31);
  });
  g.updateWorldMatrix(true, false);
  q.p = spot(g, 0, 0.2, 0);
  return q;
}
// ---- popcorn
export interface Popper {
  /** a kettle full: it rattles, jumps and is done after a while */
  pop(): void;
  busy(): boolean;
  on(k: boolean): void;
  p: THREE.Vector3;
}
/** the machine from the drive-in, on its own two wheels */
export function popper(w: World, S: Shop, P: Sheet, b: Builder, L: Lv, x: number, z: number, yaw: number, light: { on: boolean }): Popper {
  const red = '#a8241b',
    bulb = glow('#ffdf9a', 1.5);
  b.push().t(x, 0, z).ry(yaw);
  b.use(M.paint(), red);
  b.box(0, 0.34, 0, 0.62, 0.52, 0.44, { r: 0.012 });
  b.col('#d8b45a');
  for (const y of [0.37, 0.8]) b.box(0, y, 0, 0.635, 0.014, 0.455);
  b.use(M.chrome(), '#d4d8d6');
  b.box(0, 0.86, 0.02, 0.66, 0.022, 0.52, { r: 0.006 });
  /* wheels at the back, feet at the front, a handle to pull */
  b.use(M.paint(), '#d8b45a');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.335, 0.27, -0.06)
      .ry(PI / 2);
    hoop(b, 0, 0, 0, 0.26, 0.012, 20, 5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 10) * TAU;
      b.bar(-Math.cos(a) * 0.255, -Math.sin(a) * 0.255, 0, Math.cos(a) * 0.255, Math.sin(a) * 0.255, 0, 0.006, 4);
    }
    b.cyl(0, 0, 0, 0.025, 0.025, 0.0, 8);
    b.pop();
    b.bar(s * 0.27, 0, 0.17, s * 0.27, 0.35, 0.17, 0.014, 6);
    b.bar(s * 0.3, 0.72, -0.2, s * 0.3, 0.86, -0.46, 0.012, 6);
  }
  b.bar(-0.3, 0.86, -0.46, 0.3, 0.86, -0.46, 0.015, 7);
  P.pic(b, 'pelto', 0, 0.71, 0.2215, 0.52);
  /* the case */
  b.use(M.paint(), red);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.285, 0.88, sz * 0.195, 0.022, 0.56, 0.022);
  b.box(0, 1.44, 0, 0.63, 0.13, 0.45, { r: 0.012 });
  b.push().t(0, 1.57, 0);
  b.prism(
    [
      [-0.315, 0],
      [0.315, 0],
      [0.2, 0.09],
      [-0.2, 0.09],
    ],
    -0.225,
    0.225,
  );
  b.pop();
  P.pic(b, 'popcorn', 0, 1.505, 0.2265, 0.56);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.3165, 1.505, 0)
      .ry((s * PI) / 2);
    P.pic(b, 'popcorn', 0, 0, 0, 0.4, 0.115);
    b.pop();
  }
  b.use(bulb);
  b.box(0, 1.415, 0, 0.4, 0.02, 0.05);
  /* kettle, and what came out of it */
  b.use(M.chrome(), '#b8bcba');
  b.cyl(0.06, 1.2, -0.03, 0.09, 0.1, 0.12, 16, { cap: true });
  b.bar(0.06, 1.32, -0.03, 0.06, 1.44, -0.03, 0.012, 6);
  b.bar(0.06, 1.3, -0.03, 0.28, 1.3, -0.03, 0.009, 6);
  b.use(M.matte(), '#ffeeb8');
  b.surf(
    12,
    9,
    (u, v) => {
      const X = (u - 0.5) * 0.54,
        Z = (v - 0.5) * 0.36,
        e = Math.min(1, 6 * Math.min(u, 1 - u, v, 1 - v));
      return [X, 0.884 + e * (0.13 + 0.09 * noise2(X * 9 + 3, Z * 9) + 0.05 * (0.27 - Math.abs(X + 0.05)) + 0.018 * noise2(X * 60, Z * 60)), -Z];
    },
    {},
  );
  const r = rng(8);
  for (let i = 0; i < 46; i++) {
    const X = r.r(-0.24, 0.24),
      Z = r.r(-0.15, 0.17);
    b.col(r.pick(['#fff6d4', '#ffe9a8', '#fff2c8']));
    b.sphere(X, 0.884 + 0.13 + 0.09 * noise2(X * 9 + 3, -Z * 9) + 0.006, Z, r.r(0.012, 0.02), r.r(0.01, 0.016), r.r(0.012, 0.02), 5, 4);
  }
  /* bags, and a scoop with its handle out */
  b.use(M.paint(), '#f4efe0');
  for (let i = 0; i < 7; i++) b.box(-0.19 + i * 0.004, 0.882, 0.235 + i * 0.004, 0.1, 0.16 + (i % 3) * 0.006, 0.0025);
  b.use(M.chrome(), '#c8ccca');
  b.cyl(0.18, 0.9, 0.24, 0.035, 0.03, 0.06, 10);
  b.bar(0.18, 0.93, 0.24, 0.28, 0.98, 0.26, 0.007, 5);
  b.use(M.glass(), '#fff4e0');
  b.pic(0, 1.16, 0.2, 0.55, 0.55);
  b.solid(0, 0, 0, 0.68, 1.66, 0.6, { nocam: true });
  const q = { p: b.world(0, 1.1, 0.2) } as Popper;
  b.pop();
  /* the ones in the air */
  const N = 26,
    seed = new Builder(null);
  seed.use(M.matte(), '#fff3cc');
  seed.sphere(0, 0, 0, 0.014, 0.011, 0.014, 5, 4);
  const im = new THREE.InstancedMesh(seed.merged(), M.matte(), N),
    g = new THREE.Group();
  im.frustumCulled = false;
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  g.add(im);
  L.add(g);
  const at = Array.from({ length: N }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, r: 0 })),
    m = new THREE.Matrix4(),
    e = new THREE.Euler(),
    qq = new THREE.Quaternion(),
    one = V(1, 1, 1);
  let left = 0,
    next = 0;
  im.visible = false;
  q.pop = () => {
    if (left > 0) return;
    left = 9;
    next = 0;
    im.visible = true;
  };
  q.busy = () => left > 0;
  q.on = (k) => {
    light.on = k;
    bulb.color.set(k ? '#ffdf9a' : '#5a4a34').multiplyScalar(k ? 1.5 : 0.5);
  };
  let sounds = 0;
  tick(w, S, (dt) => {
    if (left <= -1.5) return;
    left -= dt;
    if (left <= -1.5) {
      im.visible = false;
      return;
    }
    if (left > 0.6 && (sounds -= dt) < 0) {
      sounds = 1.7;
      snd('pops', q.p, left > 6 || left < 2 ? 0.35 : 0.7);
    }
    next -= dt;
    if (left > 0 && next < 0) {
      next = Math.random() * (left > 6 ? 0.3 : 0.09);
      const k = at.find((a) => a.y < 0.9);
      if (k)
        Object.assign(k, {
          x: 0.06,
          y: 1.33,
          z: -0.03,
          vx: -Math.random() * 0.9 + 0.2,
          vy: 0.5 + Math.random() * 0.5,
          vz: Math.random() * 0.7 - 0.3,
          r: Math.random() * 9,
        });
    }
    at.forEach((k, i) => {
      if (k.y > 0) {
        k.vy -= 5.5 * dt;
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        k.z += k.vz * dt;
        k.r += dt * 8;
        if (Math.abs(k.x) > 0.25) k.vx *= -0.4;
        if (Math.abs(k.z) > 0.17) k.vz *= -0.4;
        k.x = clamp(k.x, -0.26, 0.26);
        k.z = clamp(k.z, -0.18, 0.18);
        if (k.y > 1.4) k.vy = -Math.abs(k.vy) * 0.3;
        if (k.y < 1.02) k.y = -9;
      }
      m.compose(V(k.x, k.y, k.z), qq.setFromEuler(e.set(k.r, k.r * 0.7, 0)), one);
      im.setMatrixAt(i, m);
    });
    im.instanceMatrix.needsUpdate = true;
  });
  return q;
}
// ---- the beads
/** strings of wooden beads in a doorway `W` wide, hanging from y. They part for whoever walks through, and talk about it */
export function beads(w: World, S: Shop, L: Lv, x: number, y: number, z: number, W: number) {
  const N = Math.round(W / 0.036),
    n = 27,
    len = y - 0.16,
    s = new Builder(null),
    r = rng(12);
  for (let i = 0; i < n; i++) {
    const long = i % 3 !== 1;
    s.use(M.shiny(), ['#c98a4a', '#f0d8a0', '#8a4a2a'][i % 3]);
    s.lathe(
      0,
      -((i + 1) * len) / n,
      0,
      long
        ? [
            [0.002, 0],
            [0.0105, 0.014],
            [0.0105, len / n - 0.016],
            [0.002, len / n - 0.002],
          ]
        : [
            [0.002, 0.004],
            [0.015, len / n / 2],
            [0.002, len / n - 0.006],
          ],
      5,
    );
  }
  const im = new THREE.InstancedMesh(s.merged(), M.shiny(), N),
    g = new THREE.Group(),
    c = new THREE.Color(),
    st = Array.from({ length: N }, (_, i) => ({ x: -W / 2 + (i + 0.5) * (W / N), a: 0, va: 0, b: 0, vb: 0 }));
  /* a hill and a sun, if you stand far enough away: a picture in the colours of the strings */
  st.forEach((_, i) => {
    const k = i / (N - 1);
    c.set(Math.abs(k - 0.62) < 0.13 ? '#ffb45a' : k < 0.36 + 0.05 * Math.sin(i) ? '#8fae7a' : r() < 0.5 ? '#ffffff' : '#ead9b8');
    im.setColorAt(i, c);
  });
  im.frustumCulled = false;
  g.position.set(x, y, z);
  g.add(im);
  L.add(g);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = V(),
    o = V(),
    one = V(1, 1, 1);
  let calm = 1,
    hush = 0,
    was = 0;
  const lay = () => {
    st.forEach((k, i) => {
      m.compose(v.set(k.x, 0, 0), q.setFromEuler(e.set(k.a, 0, k.b)), one);
      im.setMatrixAt(i, m);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  lay();
  const p = S.at(x, 1.2, z);
  tick(w, S, (dt) => {
    hush -= dt;
    dt = Math.min(dt, 0.04);
    let near = false,
      side = 0;
    const push: { x: number; z: number; v: number }[] = [];
    for (const a of w.actors) {
      const at = (a as any).pos as THREE.Vector3 | undefined;
      if (!at || at.distanceTo(p) > 1.6) continue;
      g.worldToLocal(o.copy(at));
      push.push({ x: o.x, z: o.z, v: (a as any).speed ?? 0 });
      if (Math.abs(o.x) < W / 2 + 0.2 && Math.abs(o.z) < 0.4) near = true;
      if (a === E.player.a) side = Math.sign(o.z);
    }
    if (near) calm = 0;
    else calm += dt;
    if (side && was && side !== was && hush < 0) {
      hush = 0.6;
      snd('beads', p, 0.75);
    }
    if (side) was = side;
    if (calm > 5) return;
    for (const k of st) {
      let fa = -34 * Math.sin(k.a) - 1.5 * k.va,
        fb = -34 * Math.sin(k.b) - 1.9 * k.vb;
      for (const q of push) {
        const dx = k.x - q.x,
          dz = -q.z,
          d = Math.hypot(dx, dz);
        if (d < 0.36) {
          const f = (0.36 - d) * 420;
          /* a push on the body of the string swings it away from whoever comes */
          fb += (dx / (d || 1)) * f;
          fa -= (dz / (d || 1)) * f * 0.8;
        }
      }
      k.va += fa * dt;
      k.vb += fb * dt;
      k.a = clamp(k.a + k.va * dt, -0.7, 0.7);
      k.b = clamp(k.b + k.vb * dt, -0.5, 0.5);
    }
    lay();
  });
  return p;
}
// ---- the television that is never off
const still = new Map<string, HTMLCanvasElement>();
const frame = (id: string) => {
  let c = still.get(id);
  if (!c) {
    c = document.createElement('canvas');
    c.width = 320;
    c.height = 480;
    cover(id)(c.getContext('2d')!, 320, 480);
    still.set(id, c);
  }
  return c;
};
const noise = (g: G, t: number) => {
  /* a tape that has been played often: a tear along the bottom, a soft line that climbs */
  g.globalAlpha = 0.16;
  g.fillStyle = '#fff';
  const y = 240 - ((t * 31) % 300);
  g.fillRect(0, y, 320, 5);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? '#c8c8d8' : '#1a1a20';
    g.fillRect(Math.random() * 320, 229 + Math.random() * 10, 20 + Math.random() * 90, 1.6);
  }
  g.globalAlpha = 0.07;
  g.fillStyle = '#000';
  for (let k = 0; k < 240; k += 3) g.fillRect(0, k, 320, 1);
  g.globalAlpha = 1;
};
/** what a trailer says between its pictures */
const COMING: [string, string, string][] = [
  ['truck', 'One road.', 'Two trucks.'],
  ['umbrella', 'It was only', 'an umbrella.'],
  ['casserole', 'They crossed the stars', 'for one dish.'],
  ['back', 'You have a back.', 'So has Connie Duquette.'],
  ['undertaker', 'Somebody in this town', 'will need him.'],
  ['moose', 'This winter', 'he is going south.'],
  ['mink', 'It is a mink.', 'That is all it is.'],
  ['stairs', 'Do not go up.', 'Do not go down.'],
];
programme('reel', {
  ch: 3,
  name: 'Coming attractions',
  draw(g, t) {
    const n = Math.floor(t / 9.5) % COMING.length,
      [id, a, b] = COMING[n],
      k = t % 9.5,
      c = frame(id);
    g.fillStyle = '#08080c';
    g.fillRect(0, 0, 320, 240);
    const shot = (z: number, x: number, y: number, dx: number, dy: number, q: number) => {
      const w = 320 / z,
        h = 240 / z;
      g.drawImage(c, clamp(x + dx * q, 0, 320 - w), clamp(y + dy * q, 0, 460 - h), w, h, 0, 0, 320, 240);
    };
    if (k < 1.7) shot(2.2, 20 + n * 9, 170, 26, 12, k);
    else if (k < 3) {
      g.fillStyle = '#fff6e0';
      fit(g, a, 160, 122, 280, 30, F.cap);
    } else if (k < 4.7) shot(2.6, 110, 250 - n * 6, -16, -14, k - 3);
    else if (k < 6) {
      g.fillStyle = '#fff6e0';
      fit(g, b, 160, 122, 280, 30, F.cap);
    } else {
      shot(1, 0, 0, 0, 34, k - 6);
      g.fillStyle = 'rgba(0,0,0,.62)';
      g.fillRect(0, 186, 320, 54);
      g.fillStyle = '#ffd94a';
      fit(g, film(id).t, 160, 206, 300, 24, F.cap);
      g.fillStyle = '#fff6e0';
      fit(g, 'Here. On that wall.', 160, 226, 280, 14, F.mk);
    }
    noise(g, t);
  },
  says: [
    'One road. Two trucks. Neither of them has reverse.',
    'She came for a room. The stairs came with it.',
    'Starring a moose, as himself.',
    'You have never seen a mink like this mink.',
  ],
});
programme('fish', {
  ch: 3,
  name: 'Two hours of fish',
  draw(g, t) {
    const q = g.createLinearGradient(0, 0, 0, 240);
    q.addColorStop(0, '#5ab8c8');
    q.addColorStop(1, '#123a5a');
    g.fillStyle = q;
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = '#c8b080';
    g.fillRect(0, 212, 320, 28);
    g.strokeStyle = '#2f7a4a';
    g.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(16 + i * 37, 214);
      g.quadraticCurveTo(16 + i * 37 + Math.sin(t + i) * 12, 180 - (i % 3) * 14, 16 + i * 37 + Math.sin(t * 0.8 + i) * 18, 146 - (i % 4) * 16);
      g.stroke();
    }
    /* a castle, and one fish, who is not in a hurry */
    g.fillStyle = '#8a6a8a';
    g.fillRect(226, 160, 54, 54);
    for (let i = 0; i < 4; i++) g.fillRect(226 + i * 15, 150, 9, 12);
    g.fillStyle = '#1c2a3a';
    g.beginPath();
    g.arc(253, 196, 11, PI, 0);
    g.fillRect(242, 196, 22, 18);
    g.fill();
    const a = t * 0.16,
      x = 160 + Math.sin(a) * 118,
      d = Math.cos(a) > 0 ? 1 : -1,
      y = 112 + Math.sin(t * 0.5) * 20;
    g.save();
    g.translate(x, y);
    g.scale(d, 1);
    g.fillStyle = '#f08a2a';
    g.beginPath();
    g.ellipse(0, 0, 27, 15, 0, 0, TAU);
    g.moveTo(-20, 0);
    g.lineTo(-45 - Math.sin(t * 6) * 4, -14);
    g.lineTo(-40 - Math.sin(t * 6) * 4, 13);
    g.fill();
    g.fillStyle = '#fff0d0';
    g.fillRect(-6, -14, 6, 28);
    g.beginPath();
    g.arc(14, -3, 4.4, 0, TAU);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(15, -3, 2, 0, TAU);
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(70 + Math.sin(t * 2 + i) * 5, 212 - ((t * 26 + i * 40) % 212), 3 + (i % 3), 0, TAU);
      g.stroke();
    }
    noise(g, t);
  },
  says: ['...'],
});
/** the set is off: the last night, before the lights come back */
programme('reel.off', {
  ch: 3,
  name: 'Nothing',
  draw(g) {
    g.fillStyle = '#0b0c0e';
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = 'rgba(160,180,200,.05)';
    g.fillRect(24, 18, 90, 60);
  },
});
/** The tape without a label. Somebody has stood in front of a porch for twenty seconds, holding their breath */
export const HOME = 20;
let began = -1;
programme('reel.blank', {
  ch: 3,
  name: 'No label',
  draw(g, t) {
    if (began < 0) began = t;
    const k = t - began;
    g.fillStyle = '#000';
    g.fillRect(0, 0, 320, 240);
    if (k < 0.5 || k > HOME + 0.5) {
      if (k > HOME + 0.5) noise(g, t);
      return;
    }
    g.save();
    /* it is held by hand, and the hand gets tired */
    const e = 1 + k * 0.05;
    g.translate(Math.sin(k * 1.3) * 1.8 * e + Math.sin(k * 0.47) * 3, Math.sin(k * 1.9 + 1) * 1.4 * e + k * 0.35);
    g.fillStyle = '#05070b';
    g.fillRect(-20, -20, 360, 290);
    /* boards, a door, a step, as far as the light goes */
    const q = g.createRadialGradient(196, 74, 4, 190, 96, 150);
    q.addColorStop(0, '#f2d694');
    q.addColorStop(0.16, '#a8844a');
    q.addColorStop(0.5, '#3a2c1c');
    q.addColorStop(1, 'rgba(6,8,12,0)');
    g.fillStyle = q;
    g.fillRect(-20, -20, 360, 290);
    g.fillStyle = 'rgba(8,6,6,.34)';
    for (let y = 6; y < 236; y += 13) g.fillRect(-20, y, 360, 1.6);
    g.fillStyle = 'rgba(20,14,12,.86)';
    g.fillRect(92, 66, 62, 172);
    g.fillStyle = 'rgba(210,170,96,.34)';
    g.fillRect(90, 64, 66, 3);
    g.fillRect(152, 64, 3, 172);
    g.fillRect(143, 150, 4, 4);
    g.fillStyle = 'rgba(120,92,56,.5)';
    g.fillRect(40, 222, 190, 5);
    /* the lamp. Look as long as you like: there is nothing round it */
    const s = g.createRadialGradient(198, 80, 2, 198, 80, 40);
    s.addColorStop(0, '#fffdf0');
    s.addColorStop(0.3, 'rgba(255,240,190,.9)');
    s.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = s;
    g.fillRect(150, 30, 100, 100);
    g.fillStyle = '#2a2018';
    g.fillRect(190, 58, 16, 5);
    g.fillRect(196, 50, 4, 9);
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.86)';
    g.font = `700 15px ${F.ov}`;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillText('OCT 26 84', 20, 222);
    g.textAlign = 'right';
    g.fillText('3:12 AM', 300, 222);
    noise(g, t);
  },
});
/** the set at the end of the counter. Facing +z; about 0.6 wide */
export function telly(
  w: World,
  S: Shop,
  b: Builder,
  x: number,
  y: number,
  z: number,
  yaw: number,
): Set_ & { p: THREE.Vector3; top: THREE.Vector3; now: string } {
  const set = tube('reel') as Set_ & { p: THREE.Vector3; top: THREE.Vector3; now: string },
    show = set.show;
  set.now = 'reel';
  set.show = (id) => {
    set.now = id ?? '';
    began = -1;
    show(id);
  };
  w.disposables?.push(set.tex);
  b.push().t(x, y, z).ry(yaw);
  /* the recorder underneath has never been told what time it is */
  b.use(M.dark(), '#2c2a2a');
  b.box(0, 0, -0.02, 0.46, 0.085, 0.34, { r: 0.006 });
  b.use(M.dark(), '#0c0c0e');
  b.box(-0.07, 0.035, 0.151, 0.22, 0.032, 0.004);
  b.use(M.wood(), '#6a4226');
  b.box(0, 0.09, -0.04, 0.62, 0.45, 0.4, { r: 0.012 });
  b.use(M.dark(), '#1a1918');
  b.box(0, 0.11, 0.162, 0.585, 0.41, 0.012);
  b.box(-0.02, 0.15, -0.3, 0.36, 0.3, 0.16, { r: 0.03 });
  b.use(M.chrome(), '#c8c4b8');
  for (const [i, k] of [
    [0, 0.024],
    [1, 0.024],
    [2, 0.012],
    [3, 0.012],
  ]) {
    b.push()
      .t(0.245, 0.44 - i * 0.075, 0.17)
      .rx(PI / 2);
    b.cyl(0, 0, 0, k, k * 0.9, 0.014, 12);
    b.pop();
  }
  /* rabbit ears, one of them helped by a coat hanger */
  b.bar(0, 0.54, -0.1, -0.24, 0.94, -0.16, 0.003, 4);
  b.bar(0, 0.54, -0.1, 0.2, 0.86, -0.14, 0.003, 4);
  b.use(M.dark(), '#1a1918');
  b.cyl(0, 0.54, -0.1, 0.045, 0.03, 0.02, 12);
  const m = glow('#ffffff', 0.95, { map: set.tex });
  b.use(m);
  /* the glass is a little round */
  b.surf(8, 6, (u, v) => {
    const X = (u - 0.5) * 2,
      Y = (v - 0.5) * 2;
    return [-0.045 + X * 0.228, 0.315 + Y * 0.172, 0.17 + 0.022 * (1 - X * X * 0.7) * (1 - Y * Y * 0.7)];
  });
  set.p = b.world(-0.04, 0.32, 0.2);
  set.top = b.world(0, 0.545, 0);
  b.pop();
  let far = 0;
  tick(w, S, (dt) => {
    /* ten pictures a second for somebody in the shop, one for the street */
    const d = E.cam.position.distanceTo(set.p);
    far += dt;
    if (d > 10 && far < 0.7) return;
    set.tick(far);
    far = 0;
  });
  return set;
}

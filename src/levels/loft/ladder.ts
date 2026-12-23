// How you get up there, and everything that knows whether you are allowed to: the ladder, the trapdoor with the rules on it, three boards that creak,
// the way under the workbench, and a lift for one small dog.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { mat } from '../../gfx/materials';
import { clamp, damp, dampA, lerp, PI, smooth, V } from '../../core/util';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import { F, HATCH, HOLE, LoftV, RAFTERS, Z } from './plan';
import { M } from './mats';
import { stick } from './paper';
import { slats } from './attic';
const Z0 = -3.2,
  Z1 = -1.95,
  LX = 0.6,
  TH = Math.atan((Z1 - Z0) / F),
  LEN = Math.hypot(F, Z1 - Z0);
/** where the ladder is at height y */
const at = (y: number) => lerp(Z0, Z1, y / F);
interface Going {
  a: Actor;
  up: boolean;
  t: number;
  T: number;
  from: THREE.Vector3;
  yaw0: number;
  cam: boolean;
  rung: number;
  res: () => void;
}
export class Ladder {
  /** where you stand before you climb, and where you come out */
  foot = V(LX, 0, -3.56);
  top = V(LX, F, -1.5);
  busy = false;
  /** called at the end of every climb */
  onClimb: ((a: Actor, up: boolean) => void) | null = null;
  private go: Going[] = [];
  private cam = { on: false, k: 0, p: V(), q: new THREE.Quaternion(), fov: 50, key: '' };
  constructor(private w: World) {
    const up = w.use('ladder', [LX, 1.05, Z0 - 0.02], 'Climb up', () => this.mine(true), { r: 1.15 }),
      down = w.use('ladder.down', [LX, F + 0.55, Z1 - 0.05], 'Climb down', () => this.mine(false), { r: 0.95 });
    this.uses = [up, down];
    w.ups.push((dt) => this.step(dt));
  }
  private uses: { on: boolean }[];
  /** switch the ladder off for the player (somebody is holding on to it with both hands) */
  set on(v: boolean) {
    for (const u of this.uses) u.on = v;
  }
  private mine(up: boolean) {
    const a = E.player.a;
    if (a && !this.busy) void this.climb(a, up);
  }
  /** somebody goes up or down, wherever they are standing now. The camera comes along if it is the player and nobody else holds the camera */
  climb(a: Actor, up: boolean, o: { v?: number; cam?: boolean } = {}): Promise<void> {
    if (this.go.some((g) => g.a === a)) return Promise.resolve();
    a.path = [];
    a.parentAct = this;
    a.faceT = null;
    const me = a === E.player.a;
    if (me) {
      this.busy = true;
      E.player.crouch = false;
      E.player.vel.set(0, 0, 0);
    }
    a.speed = 0;
    return new Promise((res) =>
      this.go.push({
        a,
        up,
        t: 0,
        T: (up ? 2.5 : 2.3) / (o.v ?? 1),
        from: a.pos.clone(),
        yaw0: a.yaw,
        cam: me && o.cam !== false && !E.cine,
        rung: 0,
        res,
      }),
    );
  }
  /** everybody who is on it is where they were going, now */
  finish() {
    for (const g of [...this.go]) g.t = g.T + 1;
    this.step(0);
  }
  private step(dt: number) {
    for (const g of [...this.go]) {
      const { a } = g,
        h = a.look.h,
        p = a.pos;
      g.t += dt;
      const u = clamp(g.t / g.T),
        /* 0 to .13: get there; to .9: climb; the rest: step off */
        k1 = smooth(0, 0.13, u),
        k2 = clamp((u - 0.1) / 0.78),
        k3 = smooth(0.84, 1, u),
        y = g.up ? k2 * F : (1 - k2) * F;
      let yaw = dampA(a.yaw, 0, 12, dt);
      if (g.up) {
        p.set(LX, y, at(y) - 0.17);
        if (u < 0.13) p.lerpVectors(g.from, V(LX, y, at(y) - 0.17), k1);
        else if (k3 > 0) p.lerp(this.top, k3).setY(F - (1 - k3) * (F - y));
      } else {
        p.set(LX, y, at(y) - 0.17);
        if (u < 0.13) p.lerpVectors(g.from, V(LX, F, Z1 + 0.05), k1);
        else if (k2 < 0.12) p.z = lerp(Z1 + 0.05, p.z, k2 / 0.12);
        if (k3 > 0) {
          p.lerp(this.foot, k3).setY(y * (1 - k3));
          yaw = dampA(a.yaw, -0.95, 9, dt);
        }
      }
      a.yaw = yaw;
      a.root.rotation.set(0.26 * smooth(0.05, 0.2, u) * (1 - k3), yaw, 0, 'YXZ');
      a.an.speed = u < 0.93 ? 1.15 : 0;
      a.an.crouch = 0;
      /* hands: one up, the other up */
      const n = Math.floor(k2 * 9.99);
      if (n !== g.rung) {
        g.rung = n;
        A.sfx('creak', { p, v: 0.05 + 0.05 * Math.random(), r: 1.25 + Math.random() * 0.3, ref: 3 });
      }
      if (u > 0.06 && k3 < 0.7)
        for (const [s, x, o] of [
          ['L', 1, 0],
          ['R', -1, 1],
        ] as ['L' | 'R', number, number][]) {
          const q = (n + o) % 2 ? 0.2 : 0,
            yh = Math.min(F + 0.86, y + h * 0.6 + q);
          (a.an.reach[s] ??= V()).lerp(V(LX + x * 0.33, yh, at(yh) - 0.1), a.an.reach[s]!.lengthSq() ? 1 - Math.exp(-14 * dt) : 1);
        }
      else a.an.reach = {};
      if (g.cam) this.film(g, u, y);
      if (u >= 1) {
        this.go.splice(this.go.indexOf(g), 1);
        a.parentAct = null;
        a.an.reach = {};
        a.an.speed = 0;
        const e = g.up ? this.top : this.foot;
        a.root.rotation.set(0, a.yaw, 0, 'XYZ');
        a.root.position.copy(e);
        if (a === E.player.a) {
          this.busy = false;
          E.player.yaw = a.yaw;
          E.player.vel.set(0, 0, 0);
          if (g.cam) E.player.cy = a.yaw;
        }
        this.cam.on = false;
        g.res();
        this.onClimb?.(a, g.up);
      }
    }
  }
  /** two pictures: from below until the head goes through the hole, then the other floor */
  private film(g: Going, u: number, y: number) {
    const P = E.player,
      c = this.cam,
      above = y > 1.75;
    if (!c.on) {
      c.on = true;
      c.key = '';
      c.k = 0;
      const late = (dt: number) => {
        if (E.cine) c.on = false;
        c.k = damp(c.k, c.on ? 1 : 0, c.on ? 60 : 4.5, dt);
        if (!c.on && c.k < 0.01) {
          c.k = 0;
          E.late.splice(E.late.indexOf(late), 1);
          return;
        }
        if (E.cine) return;
        const w = smooth(0, 1, c.k),
          cam = E.cam;
        cam.position.lerp(c.p, w);
        cam.quaternion.slerp(c.q, w);
        cam.fov = lerp(cam.fov, c.fov, w);
        cam.updateProjectionMatrix();
      };
      E.late.push(late);
      P.cy = 0;
      P.cp = 0.1;
    }
    const q = V(LX, y + g.a.look.h * 0.72, at(y)),
      to = above
        ? { p: V(-0.72, F + 1.42, -0.62), a: V(0.62, F + 0.42 + 0.25 * smooth(0.6, 1, u), -2.2), f: 52 }
        : { p: V(-0.62, 1.02 + 0.2 * y, -1.05), a: V(0.55, q.y + 0.1, -2.75), f: 54 };
    if (above) to.a.lerp(q, 0.35);
    c.p.copy(to.p);
    c.fov = to.f;
    c.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(to.p, to.a, V(0, 1, 0)));
    /* the ordinary camera takes over behind them, looking into the loft */
    if (u > 0.9) c.on = false;
    void P;
  }
}
/** a goal for a scene: the player climbs up (or down), the test player too */
export async function climb(s: Dir, up = true, goal = up ? 'Climb up' : 'Climb down') {
  const L: Ladder = s.w.obj.ladder,
    P = E.player,
    done = () => !L.busy && (up ? P.pos.y > F - 0.4 : P.pos.y < 0.8);
  if (done()) return;
  L.on = true;
  if (goal) s.goal(goal);
  const q = up ? L.foot : L.top;
  await s.until(done, { k: 'use', p: q, r: 1.1, id: up ? 'ladder' : 'ladder.down' } as any);
  s.goal('');
}
export function wayUp(w: World, v: LoftV) {
  const b = w.b;
  // ---------- the ladder: somebody took it off a grain elevator
  b.push().t(LX, 0, Z0).rx(TH);
  b.use(M.wood(), '#9a7a50');
  for (const s of [1, -1]) b.box(s * 0.25, 0, 0, 0.045, LEN + 0.02, 0.1, { r: 0.006 });
  const n = 11;
  for (let i = 1; i <= n; i++) {
    const y = (i * LEN) / (n + 0.6);
    b.push().t(0, y, 0).rx(-TH);
    /* worn in the middle, where the feet go */
    b.col(i % 3 ? '#b8946a' : '#a88458');
    b.box(0, -0.015, 0, 0.47, 0.03, 0.12, { r: 0.007 });
    b.pop();
  }
  b.pop();
  /* the rail: hickory, polished by hands */
  b.use(mat('wood', { rough: 0.42, bump: 0.3 }), '#c08a4a');
  for (const s of [1, -1]) {
    const x = LX + s * 0.33,
      P = (y: number, o = 0.1): number[] => [x, y, at(y) - o];
    b.tube([P(0.82), P(1.4), P(2.1), P(2.8), P(F + 0.4), P(F + 0.8), [x, F + 0.86, at(F + 0.8) - 0.02]], 0.021, 8);
    b.sphere(x, F + 0.865, at(F + 0.8) + 0.0, 0.032, 0.032, 0.032, 10, 8);
  }
  b.use(M.dark(), '#2a2826');
  for (const s of [1, -1]) for (const y of [0.95, 1.85, 2.7]) b.bar(LX + s * 0.27, y, at(y) - 0.02, LX + s * 0.33, y, at(y) - 0.1, 0.008, 5);
  w.phys.box(LX, Z0 + 0.32, 0.62, 0.75, 0, 1.9, 0, { nocam: true, tag: 'ladder' });
  // ---------- the trapdoor stands open. What it says on the other side is for whoever comes up
  const dz = (HOLE.z0 + HOLE.z1) / 2,
    lean = 0.1;
  b.push()
    .t(HOLE.x1 + 0.025, F, dz)
    .rz(-lean);
  b.use(M.wood(), '#a8845a');
  for (let i = 0; i < 8; i++) b.box(0.012, 0.012, -0.57 + i * 0.163, 0.026, 0.9, 0.158, { r: 0.004 });
  b.col('#8a6a46');
  for (const y of [0.1, 0.72]) b.box(0.036, y, 0, 0.024, 0.1, 1.26, { r: 0.004 });
  b.push()
    .t(-0.0035, 0.465, 0.06)
    .ry(-PI / 2);
  stick(b, 'rules', 0, 0, 0, 0.93);
  if (v === 'week') stick(b, 'rules2', -0.36, -0.14, 0.004, 0.4, -0.05);
  b.pop();
  b.use(M.dark(), '#2a2826');
  for (const z of [-0.42, 0.42]) b.box(-0.004, 0, z, 0.02, 0.05, 0.14);
  b.lathe(0.0, 0.8, -0.5, [[0.001, 0], [0.001, 0.001]], 3); // prettier-ignore
  b.pop();
  /* a chain that keeps it from falling on anybody's head, again */
  b.tube(
    Array.from({ length: 9 }, (_, i) => {
      const k = i / 8;
      return [lerp(HOLE.x1 + 0.12, 1.24, k), F + lerp(0.84, 1.02, k) - 0.05 * Math.sin(k * PI), lerp(-1.98, RAFTERS[3] - 0.07, k)];
    }),
    0.006,
    5,
    false,
  );
  w.phys.box(HOLE.x1 + 0.07, dz, 0.1, HOLE.z1 - HOLE.z0, F, F + 0.92, 0, { nocam: true });
  // ---------- a rail round the rest of the hole
  b.use(M.wood(), '#8d6f49');
  for (const [x, z] of [
    [HOLE.x0 - 0.05, HOLE.z1 - 0.02],
    [HOLE.x0 - 0.05, HOLE.z0 - 0.05],
    [HOLE.x1 + 0.03, HOLE.z0 - 0.05],
  ])
    b.box(x, F, z, 0.07, 0.86, 0.07, { r: 0.008 });
  b.use(mat('wood', { rough: 0.42, bump: 0.3 }), '#b07c42');
  b.box(HOLE.x0 - 0.05, F + 0.82, dz - 0.035, 0.06, 0.045, 1.37, { r: 0.012 });
  b.box((HOLE.x0 + HOLE.x1) / 2, F + 0.82, HOLE.z0 - 0.05, 1.0, 0.045, 0.06, { r: 0.012 });
  b.use(M.wood(), '#8d6f49');
  b.box(HOLE.x0 - 0.05, F + 0.42, dz - 0.035, 0.022, 0.09, 1.3);
  b.box((HOLE.x0 + HOLE.x1) / 2, F + 0.42, HOLE.z0 - 0.05, 0.94, 0.09, 0.022);
  w.phys.box(HOLE.x0 - 0.05, dz - 0.03, 0.08, 1.36, F, F + 0.88, 0, { nocam: true });
  w.phys.box((HOLE.x0 + HOLE.x1) / 2, HOLE.z0 - 0.05, 1.0, 0.08, F, F + 0.88, 0, { nocam: true });
  // ---------- the lift: up to one Moose
  const lx = HATCH.x + 0.08,
    lz = -Z - 1.25,
    ly = F + 0.34;
  slats(b, lx, ly, lz, 0, 0.5, 0.26, 0.4, '#b8945f');
  b.use(M.cloth(), '#a83a2c');
  b.box(lx, ly + 0.012, lz, 0.44, 0.045, 0.34, { r: 0.018 });
  b.use(mat(null, { rough: 0.95, key: 'twine' }), '#b09a6a');
  for (const s of [1, -1]) for (const q of [1, -1]) b.bar(lx + s * 0.24, ly + 0.26, lz + q * 0.19, lx, ly + 0.72, lz, 0.007, 5);
  b.bar(lx, ly + 0.72, lz, lx, F + 2.12, lz, 0.011, 5);
  b.bar(lx + 0.16, F + 2.12, lz, HATCH.x + 0.46, F + 1.05, -Z - 0.1, 0.009, 5);
  b.push().t(lx, ly + 0.14, lz + 0.207);
  stick(b, 'lift', 0, 0, 0, 0.34, 0.03);
  b.pop();
}
/** boards that tell on you. They have a chalk cross each, because everybody up here knows where they are */
export function creaks(w: World) {
  const p = [V(-0.42, F, -1.85), V(2.95, F, 0.55), V(-0.55, F, 1.75)],
    o = {
      p,
      /** somebody trod on board i. Not called when they walk on it on purpose and slowly? It is. It is always called */
      onCreak: null as ((i: number, p: THREE.Vector3) => void) | null,
      /** louder for whoever listens from below */
      v: 0.5,
    },
    b = w.b;
  b.use(mat(null, { rough: 1, decal: true, key: 'chalk' }), '#e8e4d8');
  for (const q of p)
    for (const a of [0.7, -0.9]) {
      b.push()
        .t(q.x, F + 0.0025, q.z)
        .ry(a);
      b.box(0, 0, 0, 0.013, 0.0006, 0.15);
      b.pop();
    }
  let on = -1,
    cd = 0;
  w.ups.push((dt) => {
    cd -= dt;
    const P = E.player;
    if (P.mode !== 'foot' || !P.a || Math.abs(P.pos.y - F) > 0.3) return;
    let k = -1;
    p.forEach((q, i) => {
      if (Math.abs(P.pos.x - q.x) < 0.2 && Math.abs(P.pos.z - q.z) < 0.42) k = i;
    });
    if (k >= 0 && k !== on && cd <= 0) {
      cd = 0.5;
      A.sfx('creak', { p: p[k], v: o.v, r: [0.82, 0.68, 0.95][k], ref: 4 });
      o.onCreak?.(k, p[k]);
    }
    on = k;
  });
  return o;
}
/** the way under the workbench into the other office. Whoever has stopped growing stays outside */
export function crawl(w: World, den: { p: THREE.Vector3; under: THREE.Vector3; block: { off?: boolean } }) {
  let low = false,
    keep = { c: true, r: true };
  const u = w.use(
    'den',
    [den.under.x, 0.62, den.under.z - 0.25],
    'Crawl under',
    () => {
      E.player.crouch = true;
    },
    { r: 0.95 },
  );
  w.ups.push(() => {
    const P = E.player;
    if (P.mode !== 'foot' || !P.a) return;
    const p = P.pos,
      small = P.a.look.h < 1.56,
      under = p.y < 1 && p.x > -3.62 && p.x < -1.28 && p.z < -3.62;
    den.block.off = small;
    u.on = small && !P.crouch && p.y < 1;
    if (under && !low) {
      low = true;
      keep = { c: P.canCrouch, r: P.canRun };
      P.crouch = true;
      P.canCrouch = P.canRun = false;
    } else if (!under && low) {
      low = false;
      P.canCrouch = keep.c;
      P.canRun = keep.r;
      /* on the far side there is room to sit up */
      if (p.x < -3.6 || p.z > -3.6) P.crouch = false;
    }
  });
  w.disposables.push({
    dispose() {
      if (low) ((E.player.canCrouch = keep.c), (E.player.canRun = keep.r));
    },
  } as any);
}
void damp;

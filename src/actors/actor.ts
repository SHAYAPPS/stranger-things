// Somebody: a body, how it moves, what it holds, where it is going. Scenes make them with `s.actor(id, mark)`.
import * as THREE from 'three';
import { instance, shapeOf, type Built, type Look, type Shape } from './character';
import { Anim, type Expr } from './anim';
import { CAST, LOCALS } from './cast';
import { closed, SHAPES, type Side } from './limbs';
import { fit, GRIP, known, prop, thing } from './props';
import { WORK } from './work';
import { lighter, Street, type Walkon } from './street';
import { clamp, damp, dampA, wrapA } from '../core/util';
import { E } from '../core/engine';
import type { World } from '../core/world';
export { prop } from './props';
export { Bike } from './bike';

// ---------- looks that have been made already. Whoever is in no level any more is kept for a while, then forgotten
interface Kept {
  S: Shape;
  /** how many levels have them in it */ n: number;
  t: number;
}
const LOOKS = new Map<Look, Kept>(),
  /** whoever is asked for by name alone has one body, wherever they are */ BODY = new Map<string, Built>(),
  SPARE = 24;
let clock = 0;
function look(L: Look): Shape {
  let k = LOOKS.get(L);
  if (!k) LOOKS.set(L, (k = { S: shapeOf(L), n: 0, t: 0 }));
  k.t = ++clock;
  return k.S;
}
function free(S: Shape) {
  S.geo.dispose();
  S.tex.dispose();
  S.mat.dispose();
  S.glass?.geo.dispose();
  S.glass?.mat.dispose();
}
/** let go of the looks nobody has worn for the longest time */
function tidy() {
  const idle = [...LOOKS].filter(([, k]) => !k.n).sort((a, b) => a[1].t - b[1].t);
  for (const [L, k] of idle.slice(0, Math.max(0, idle.length - SPARE))) {
    free(k.S);
    LOOKS.delete(L);
    for (const [id, b] of BODY) if (b.shape === k.S) BODY.delete(id);
  }
}
const ONE = new THREE.Matrix4();

export class Actor {
  readonly isActor = true;
  B: Built;
  an: Anim;
  root: THREE.Group;
  id: string;
  yaw = 0;
  w!: World;
  speed = 0;
  path: THREE.Vector3[] = [];
  pspeed = 1.4;
  private done: (() => void) | null = null;
  faceT: THREE.Vector3 | number | null = null;
  follow: { a: { root: THREE.Object3D }; d: number; off?: number } | null = null;
  held: Record<string, THREE.Object3D> = {};
  look: Look;
  ground = true;
  vis = true;
  stepSnd: ((run: number, p: THREE.Vector3) => void) | null = null;
  fixedY: number | null = null;
  parentAct: any = null;
  sway = 0;
  r = 0.28;
  private stuck = 0;
  /** nobody can walk through somebody solid. Switch it off for people who have to stand close (they never block during a cutscene) */ solid = true;
  /** how long the player has been leaning on them */ bump = 0;
  /** above 0: they let the player through */ ghost = 0;
  /** where they stood before they made room, so that they can go back */ private away: {
    x: number;
    z: number;
    yaw: number;
    t: number;
    back: boolean;
  } | null = null;
  /** the light version of them, for the street */ private on: Walkon;
  /** worth a new pose every so many frames */ private pace = 1;
  private lag = 0;
  private tick = Math.floor(Math.random() * 8);
  constructor(id: string, look_?: Look) {
    this.id = id;
    this.look = look_ || CAST[id] || LOCALS[id];
    if (!this.look) throw new Error('no cast member ' + id);
    const S = look(this.look);
    let b = look_ ? undefined : BODY.get(id);
    if (!b || b.shape !== S) {
      b = instance(S);
      if (!look_) BODY.set(id, b);
    }
    this.B = b;
    this.root = b.root;
    this.root.visible = true;
    this.an = new Anim(b);
    this.an.stepCb = (run) => this.stepSnd?.(run, this.root.position);
    this.an.onJob = () => this.equip();
    this.an.probe = () => this.feel();
    for (const h in b.carried) this.hush(h);
    for (const k of ['haL', 'haR', 'head', 'chest'] as const) for (const c of [...b.bones[k].children]) if (!(c as any).isBone) b.bones[k].remove(c);
    for (const o of [b.root, ...Object.values(b.bones)]) for (const c of [...o.children]) if (c.userData.on) o.remove(c);
    this.on = b.on ??= {
      root: b.root,
      bones: b.meshes[0].skeleton.bones,
      inv: b.shape.inv,
      lods: [],
      h: this.look.h,
      own: b.meshes,
      star: !look_ && CAST[id] ? 1 : 0,
    };
    this.on.pace = (n) => (this.pace = n);
  }
  get pos() {
    return this.root.position;
  }
  put(x: number, y: number, z: number, yaw = this.yaw) {
    this.root.position.set(x, y, z);
    this.yaw = yaw;
    this.root.rotation.set(0, yaw, 0);
    this.path = [];
    this.speed = 0;
    this.faceT = null;
    this.away = null;
    const d = this.done;
    this.done = null;
    d?.();
    return this;
  }
  add(w: World) {
    this.w = w;
    w.scene.add(this.root);
    if (!w.actors.includes(this)) w.actors.push(this);
    this.in(w);
    return this;
  }
  /** from now on the street of this level draws them */
  private in(w: World) {
    const B = this.B;
    if (B.street && B.street.w !== w) this.out();
    if (!B.street) {
      this.on.lods = lighter(B.shape);
      this.on.tile = B.shape.tile;
      B.street = Street.of(w);
      B.street.join(this.on);
      const k = LOOKS.get(this.look);
      if (k) k.n++;
      /* the level is thrown away: so is whatever only this level needed */
      w.disposables.push({ dispose: () => this.out(w) });
      tidy();
    }
    for (const h in this.held) this.show(h);
    for (const h in this.tools) this.show(h);
  }
  /** stop for good, as they stand (or sit) now: the people of the old town, somebody in a crowd. They cost next to nothing. What comes back is a group to put, turn and hide */
  freeze(w: World) {
    const g = new THREE.Group();
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    for (let i = 0; i < 3; i++) this.an.update(0.4, this.root);
    g.add(this.root);
    this.root.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
    w.scene.add(g);
    this.in(w);
    return g;
  }
  /** no longer drawn by the street of a level */
  private out(w?: World) {
    const B = this.B;
    if (!B.street || (w && B.street.w !== w)) return;
    for (const h in B.carried) this.hush(h);
    B.street.leave(this.on);
    B.street = undefined;
    for (const m of B.meshes) m.visible = true;
    B.meshes[0].skeleton.dispose();
    const k = LOOKS.get(this.look);
    if (k) {
      k.n = Math.max(0, k.n - 1);
      k.t = ++clock;
    }
  }
  remove() {
    this.root.removeFromParent();
    if (this.w) this.w.actors = this.w.actors.filter((a) => a !== this);
    if (this.B.street && !this.w.actors.some((a) => a.B === this.B)) this.out();
    const d = this.done;
    this.done = null;
    d?.();
  }
  /** what they hold is drawn by the street too */
  private show(hand: string) {
    const o = this.held[hand] || this.tools[hand],
      B = this.B,
      st = B.street;
    if (!o || !st || !known(o.name) || B.carried?.[hand]?.root === o) return;
    this.hush(hand);
    st.join(((B.carried ??= {})[hand] = { root: o, bones: [o], inv: [ONE], lods: [thing(o.name)], h: 0.3, by: this.on }));
    for (const c of o.children) c.visible = false;
  }
  private hush(hand: string) {
    const B = this.B,
      c = B.carried?.[hand];
    if (!c) return;
    B.street?.leave(c);
    for (const m of c.root.children) m.visible = true;
    delete B.carried![hand];
  }
  hold(n: string, hand: 'L' | 'R' = 'R', carry?: any) {
    this.drop(hand);
    if (!n) {
      return null;
    }
    const o = prop(n),
      H = this.look.h,
      B = this.B;
    if (n === 'phone' && carry === 'phone') {
      const e = B.dim.ear,
        q = hand === 'L' ? 1 : -1;
      this.an.side = hand;
      o.position.set(q * (e[0] + 0.03 * H), e[1] - 0.04 * H, e[2] + 0.026 * H);
      o.rotation.set(-0.38, q * -1.42, 0, 'YXZ');
      o.scale.setScalar(clamp(H / 1.65, 0.86, 1.05));
      B.bones.head.add(o);
    } else {
      fit(o, n, hand === 'L' ? 1 : -1, B.dim.hand);
      B.bones[hand === 'R' ? 'haR' : 'haL'].add(o);
    }
    this.held[hand] = o;
    this.show(hand);
    this.grip();
    if (carry !== undefined) this.an.carry = carry;
    return o;
  }
  /** what is in the hands because of the job they are at */ tools: Record<string, THREE.Object3D> = {};
  /** fetch what the job needs, and put away what the last one needed */
  private equip() {
    for (const k in this.tools) {
      this.hush(k);
      this.tools[k].removeFromParent();
    }
    this.tools = {};
    const b = this.an.body;
    if (b) {
      const [kind, other] = this.an.job!.split(':'),
        T = WORK[kind].things || {};
      let first = true;
      for (const k in T) {
        const [n, on] = T[k],
          what = first && other && known(other) ? other : n;
        first = false;
        /* they brought something of their own */
        if ((on === 'L' || on === 'R') && this.held[on]) continue;
        const o = prop(what);
        if (on === 'L' || on === 'R') {
          fit(o, what, on === 'L' ? 1 : -1, this.B.dim.hand);
          this.B.bones[`ha${on}`].add(o);
        } else if (on === 'root') this.root.add(o);
        else this.B.bones[on].add(o);
        o.userData.on = on;
        this.tools[k] = b.things[k] = o;
        this.show(k);
      }
    }
    this.grip();
  }
  /** what is round them, for the jobs: a counter in front, a wall or a car to lean on, and how the others near by are standing */
  private feel() {
    const o = { top: 0, edge: 0, wall: { back: 9, left: 9, right: 9, front: 9 }, high: { back: 9, left: 9, right: 9, front: 9 } },
      w = this.w,
      p = this.root.position,
      an = this.an;
    an.taken = [];
    if (!w) return o;
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      at = new THREE.Vector3(),
      d = new THREE.Vector3();
    for (const [k, x, z] of [
      ['back', 0, -1],
      ['left', 1, 0],
      ['right', -1, 0],
      ['front', 0, 1],
    ] as const) {
      d.set(x * c + z * s, 0, -x * s + z * c);
      o.wall[k] = w.phys.ray(at.set(p.x, p.y + 0.8, p.z), d, 1.2, false);
      o.high[k] = w.phys.ray(at.set(p.x, p.y + Math.min(1.45, this.look.h * 0.82), p.z), d, 1.2, false);
      if (o.wall[k] >= 1.2) o.wall[k] = 9;
      if (o.high[k] >= 1.2) o.high[k] = 9;
    }
    /* d is straight ahead now: is there something to put the hands on? */
    for (let z = 0.15; z < 0.85 && !o.top; z += 0.1) {
      const g = w.phys.ground(p.x + d.x * z, p.z + d.z * z, p.y + 1.22, 0) - p.y;
      if (g < 0.42) continue;
      o.top = g;
      o.edge = w.phys.ray(at.set(p.x, p.y + g - 0.04, p.z), d, z + 0.1, false);
    }
    for (const a of w.actors as Actor[])
      if (a !== this && (a as any).isActor && a.an.body?.way && a.pos.distanceTo(p) < 12) an.taken.push(a.an.body.way);
    return o;
  }
  private seen = { t: 0, next: 0.5, who: null as unknown, since: 0 };
  /** somebody who comes close gets a glance; whoever is being looked at makes the hands stop for a moment */
  private notice(dt: number) {
    const e = this.seen,
      an = this.an,
      P = E.player,
      me = P?.a;
    let near = 0;
    if (this.lookTgt !== e.who) {
      e.who = this.lookTgt;
      e.since = 0;
    }
    e.since += dt;
    if (this.lookTgt) near = this.lookTgt instanceof Actor && e.since < 3 ? 1 : 0;
    else if (me && me !== this && !E.cine && P.mode !== 'none' && !P.hidden && E.world === this.w && !this.parentAct && me.w === this.w) {
      const p = this.root.position,
        dx = me.pos.x - p.x,
        dz = me.pos.z - p.z,
        d = Math.hypot(dx, dz);
      e.next -= dt;
      if (d > 5) e.next = Math.min(e.next, 0.2 + an.seed * 0.5);
      else if (e.t <= 0 && e.next <= 0 && d < 3.4 && Math.abs(wrapA(Math.atan2(dx, dz) - this.yaw)) < 1.75 && Math.abs(me.pos.y - p.y) < 1.5) {
        e.t = 1.2 + Math.random() * 1.4;
        e.next = 8 + Math.random() * 9;
      }
      if (e.t > 0) {
        e.t -= dt;
        near = 1;
        an.lookW = me.headPos(new THREE.Vector3());
      }
    }
    an.near = damp(an.near, near, 7, dt);
  }
  private pal: Actor | null = null;
  private palT = 0;
  /** two people whose job is to talk find each other */
  private meet(dt: number) {
    const an = this.an;
    if (!an.job?.startsWith('talk')) {
      an.mate = this.pal = null;
      return;
    }
    const p = this.root.position;
    if ((this.palT -= dt) < 0) {
      this.palT = 0.7;
      let best = 2.6;
      this.pal = null;
      for (const a of (this.w?.actors || []) as Actor[]) {
        if (a === this || !(a as any).isActor || !a.an.job?.startsWith('talk') || !a.root.parent) continue;
        const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z);
        if (d < best) {
          best = d;
          this.pal = a;
        }
      }
    }
    const q = this.pal;
    if (!q) return void (an.mate = null);
    const h = this.root.worldToLocal(q.headPos(new THREE.Vector3())),
      k = Math.sin((p.x + q.pos.x) * 12.9 + (p.z + q.pos.z) * 78.2) * 437.5;
    an.mate = { x: h.x, y: h.y, z: h.z, pair: k - Math.floor(k), time: E.t, first: p.x + p.z * 0.31 < q.pos.x + q.pos.z * 0.31 };
  }
  /** how the fingers close round what is in the hands */
  private grip() {
    for (const s of ['L', 'R'] as Side[]) {
      const o = this.held[s] || Object.values(this.tools).find((t) => t.userData.on === s),
        g = o && GRIP[o.name];
      this.an.holds[s] = o ? o.name || '?' : '';
      this.an.grips[s] = !o ? null : g?.hand ? SHAPES[g.hand] : closed(g?.r ?? 0.016, this.B.dim.hand);
    }
  }
  drop(hand: 'L' | 'R' = 'R') {
    this.hush(hand);
    this.held[hand]?.removeFromParent();
    delete this.held[hand];
    this.grip();
  }
  empty() {
    this.drop('L');
    this.drop('R');
    this.an.carry = '';
    return this;
  }
  expr(e: Expr) {
    this.an.expr = e;
    return this;
  }
  do(g: string) {
    this.an.play(g);
    return this;
  }
  /** what they are doing with their hands while nothing else is going on: 'sweep', 'read', 'lean'... It pauses while they walk or talk. null: nothing */
  busy(k: string | null) {
    const an = this.an,
      m = k && WORK[k.split(':')[0]]?.mode,
      was = an.busy && WORK[an.busy.split(':')[0]]?.mode;
    an.busy = k;
    if (m) an.mode = m;
    else if (was && an.mode === was) an.mode = 'loco';
    return this;
  }
  lookAt(t: THREE.Vector3 | Actor | null) {
    this.lookTgt = t;
    return this;
  }
  lookTgt: THREE.Vector3 | Actor | null = null;
  face(t: THREE.Vector3 | Actor | number | null) {
    this.faceT = t instanceof Actor ? t.pos : t;
    return this;
  }
  headPos(o = new THREE.Vector3()) {
    return this.B.bones.head.getWorldPosition(o).add(new THREE.Vector3(0, this.B.hh * 0.32, 0));
  }
  walk(to: THREE.Vector3 | THREE.Vector3[], speed = 1.4, nav = true): Promise<void> {
    this.done?.();
    this.done = null;
    this.stuck = 0;
    this.away = null;
    let p = Array.isArray(to) ? to.map((v) => v.clone()) : [to.clone()];
    if (nav && this.w && !Array.isArray(to)) {
      const q = this.w.phys.path(this.pos, to, 0.26, 12000);
      if (q && q.length > 1) p = q.slice(1);
    }
    this.path = p;
    this.pspeed = speed;
    this.follow = null;
    this.faceT = null;
    return new Promise((r) => (this.done = r));
  }
  finish() {
    if (this.path.length) {
      const e = this.path[this.path.length - 1],
        q = this.path.length > 1 ? this.path[this.path.length - 2] : this.pos;
      this.yaw = Math.atan2(e.x - q.x, e.z - q.z);
      this.root.position.set(e.x, this.ground && this.w ? this.w.phys.ground(e.x, e.z, e.y + 0.6) : e.y, e.z);
      this.path = [];
    }
    this.speed = 0;
    const d = this.done;
    this.done = null;
    d?.();
  }
  update(dt: number, driven = false) {
    const p = this.root.position,
      an = this.an;
    const y0 = this.yaw;
    if (!driven && !this.parentAct) {
      let want = 0,
        go: number | null = null;
      if (this.follow && !this.path.length) {
        const T = this.follow.a.root.position,
          d = Math.hypot(T.x - p.x, T.z - p.z);
        if (d > 14 && this.w) {
          const q = this.w.phys.path(p, T, 0.26, 6000);
          if (q && q.length > 2) {
            this.path = q.slice(1, -1);
            this.pspeed = 4;
          }
        } else if (d > this.follow.d + (this.speed > 0.2 ? 0 : 0.7)) {
          const a = Math.atan2(T.x - p.x, T.z - p.z) + (this.follow.off || 0) * clamp(1.5 / d);
          this.yaw = dampA(this.yaw, a, 7, dt);
          want = clamp((d - this.follow.d) * 1.9, 0.8, 5.2);
        } else if (this.speed < 0.3 && !this.faceT) this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), 2, dt);
      }
      if (this.path.length) {
        const T = this.path[0],
          dx = T.x - p.x,
          dz = T.z - p.z,
          d = Math.hypot(dx, dz);
        const last = this.path.length === 1;
        if (d < (last ? 0.12 : 0.35)) {
          this.path.shift();
          if (!this.path.length) {
            this.speed = 0;
            const f = this.done;
            this.done = null;
            f?.();
          }
        } else {
          if (this.sidle) go = Math.atan2(dx, dz);
          else this.yaw = dampA(this.yaw, Math.atan2(dx, dz), 9, dt);
          want = last ? Math.min(this.pspeed, Math.max(0.6, d * 3)) : this.pspeed;
        }
      }
      this.speed = damp(this.speed, want, 8, dt);
      if (this.speed > 0.02) {
        const ox = p.x,
          oz = p.z;
        p.x += Math.sin(go ?? this.yaw) * this.speed * dt;
        p.z += Math.cos(go ?? this.yaw) * this.speed * dt;
        if (this.w && this.ground) {
          this.w.phys.resolve(p, this.r, 1.2);
          if (want > 0.3 && Math.hypot(p.x - ox, p.z - oz) < want * dt * 0.25) {
            this.stuck += dt;
            if (this.stuck > 1.2 && this.path.length) {
              const T = this.path[0];
              p.set(T.x, this.w.phys.ground(T.x, T.z, T.y + 0.5), T.z);
              this.stuck = 0;
            }
          } else this.stuck = 0;
        }
      }
      if (this.faceT !== null && !this.path.length) {
        const a = typeof this.faceT === 'number' ? this.faceT : Math.atan2(this.faceT.x - p.x, this.faceT.z - p.z);
        this.yaw = dampA(this.yaw, a, 6, dt);
      }
      if (this.ground && this.w) {
        const g = this.w.phys.ground(p.x, p.z, p.y);
        p.y = Math.abs(g - p.y) > 1.5 ? g : damp(p.y, g, 16, dt);
      }
      an.speed = this.speed;
      an.yawRate = wrapA(this.yaw - y0) / Math.max(dt, 1e-3);
      this.root.rotation.y = this.yaw;
    }
    an.lookW = this.lookTgt ? (this.lookTgt instanceof Actor ? this.lookTgt.headPos(new THREE.Vector3()) : this.lookTgt) : null;
    this.notice(dt);
    this.meet(dt);
    an.deep = this.w?.env?.deep ? 1 : 0;
    this.on.talk = an.talk > 0 ? 1 : 0;
    /* somebody small in the picture, or behind you, gets a new pose less often */
    this.lag += dt;
    if (this.pace > 1 && ++this.tick % this.pace) return;
    an.update(this.lag, this.root);
    this.lag = 0;
  }
  /** make room: one step to the side (x, z says which), and back again once there is nobody in the way */
  stepAside(x: number, z: number, d: number, speed = 1.3) {
    if (this.away || this.path.length || this.follow || this.an.mode !== 'loco' || !this.w) return;
    const p = this.root.position;
    for (const s of [1, -1]) {
      const T = new THREE.Vector3(p.x + x * d * s, p.y, p.z + z * d * s),
        q = T.clone();
      this.w.phys.resolve(q, this.r, 1.2);
      if (Math.hypot(q.x - T.x, q.z - T.z) > 0.1 || Math.abs(this.w.phys.ground(T.x, T.z, p.y) - p.y) > 0.3) continue;
      this.away = { x: p.x, z: p.z, yaw: this.yaw, t: 0, back: false };
      this.path = [T];
      this.pspeed = speed;
      this.sidle = true;
      return;
    }
  }
  /** moving without turning */ private sidle = false;
  /** back to the old place when nobody is there any more */
  easeBack(dt: number, who: THREE.Vector3 | null) {
    const a = this.away;
    if (!a || this.path.length) return;
    this.sidle = false;
    if (a.back) {
      this.away = null;
      this.faceT ??= a.yaw;
      return;
    }
    a.t = who && Math.hypot(who.x - a.x, who.z - a.z) < 1.5 ? 0 : a.t + dt;
    if (a.t < 1.4) return;
    a.back = true;
    this.path = [new THREE.Vector3(a.x, this.root.position.y, a.z)];
    this.pspeed = 0.9;
    this.sidle = true;
  }
}

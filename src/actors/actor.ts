// Somebody: a body, how it moves, what it holds, where it is going. Scenes make them with `s.actor(id, mark)`.
import * as THREE from 'three';
import { instance, shapeOf, type Built, type Look, type Shape } from './character';
import { Anim, type Expr } from './anim';
import { CAST } from './cast';
import { dressed } from './wardrobe';
import { closed, SHAPES, type Side } from './limbs';
import { fit, GRIP, known, prop, thing, type Grip } from './props';
import { Scarf, type ScarfLook } from './worn';
import { Pair, partner, TOUCH, type Touch } from './pair';
import { Bike } from './bike';
import { WORK } from './work';
import { lighter, Street, type Walkon } from './street';
import { clamp, damp, dampA, wrapA } from '../core/util';
import { E } from '../core/engine';
import { A } from '../core/audio';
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
let clock = 0,
  /** when anybody last did what they always do: never two at once */ lastHabit = 0;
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
const ONE = new THREE.Matrix4(),
  m_ = new THREE.Matrix4(),
  at_ = new THREE.Vector3(),
  d_ = new THREE.Vector3(),
  x_ = new THREE.Vector3(),
  y_ = new THREE.Vector3(),
  z_ = new THREE.Vector3(),
  q_ = new THREE.Quaternion(),
  r_ = new THREE.Quaternion();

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
  /** `wear`: other clothes than the ones they always wear (wardrobe.ts), one over the other */
  constructor(id: string, look_?: Look, ...wear: (string | undefined)[]) {
    this.id = id;
    this.look = look_ || dressed(id, ...wear);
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
    this.wet(0);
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
    this.wrap();
  }
  private scarf: Scarf | null = null;
  /** put on something that has a life of its own. `wear('scarf')` is June's; `{ c, c2, len, over }` changes it (src/actors/worn.ts), `null` takes it off again */
  wear(_what: 'scarf', o: ScarfLook | null = {}) {
    this.hush('scarf');
    this.scarf?.g.removeFromParent();
    this.scarf = o && new Scarf(this.B, o);
    this.wrap();
    return this;
  }
  /** out of the rain, or out of the lake: 1 is dripping. Hair and clothes get dark and shine */
  wet(k: number) {
    this.B.shape.mat.userData.soak.value = k;
    return this;
  }
  private wrap() {
    const B = this.B,
      s = this.scarf;
    if (!s || !B.street || B.carried?.scarf === s.on) return;
    s.on.by = this.on;
    B.street.join(((B.carried ??= {}).scarf = s.on));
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
    this.pair?.end();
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
      B = this.B;
    if (n === 'phone' && carry === 'phone') {
      this.an.side = hand;
      this.toEar(o, hand);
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
  /** a receiver goes with the head, and the hand goes with the receiver */
  private toEar(o: THREE.Object3D, hand: Side) {
    const e = this.B.dim.ear,
      q = hand === 'L' ? 1 : -1,
      H = this.look.h;
    o.position.set(q * (e[0] + 0.03 * H), e[1] - 0.04 * H, e[2] + 0.026 * H);
    o.rotation.set(-0.38, q * -1.42, 0, 'YXZ');
    o.scale.setScalar(clamp(H / 1.65, 0.86, 1.05));
    this.B.bones.head.add(o);
  }
  /** what hangs from a hand, and where its lower end is just now (in the world), and was a moment ago */
  private hangs: { o: THREE.Object3D; s: Side; g: Grip; a: THREE.Vector3; b: THREE.Vector3; new: boolean }[] = [];
  /** a lantern hangs straight down and swings a little, whatever the hand does */
  private swing(dt: number) {
    const hs = this.B.dim.hand;
    for (const h of this.hangs) {
      const hand = this.B.bones[`ha${h.s}`],
        k = h.s === 'L' ? 1 : -1;
      hand.updateWorldMatrix(true, false);
      const P = at_.set(-k * (0.0105 * hs + (h.g.r ?? 0.012)), -0.046 * hs, 0.002 * hs).applyMatrix4(hand.matrixWorld),
        l = 0.27;
      if (h.new || h.a.distanceToSquared(P) > 1) {
        h.a.set(P.x, P.y - l, P.z);
        h.b.copy(h.a);
        h.new = false;
      }
      const t = Math.min(dt, 0.04);
      d_.subVectors(h.a, h.b).multiplyScalar(Math.exp(-1.7 * t));
      h.b.copy(h.a);
      h.a.add(d_);
      h.a.y -= 9.8 * t * t;
      d_.subVectors(h.a, P).setLength(l);
      h.a.copy(P).add(d_);
      /* y of the thing points up the string, and it turns with whoever carries it */
      y_.copy(d_).negate().normalize();
      x_.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      x_.addScaledVector(y_, -x_.dot(y_)).normalize();
      z_.crossVectors(x_, y_);
      q_.setFromRotationMatrix(m_.makeBasis(x_, y_, z_));
      hand.getWorldQuaternion(r_).invert();
      h.o.quaternion.copy(r_.multiply(q_));
      h.o.position.set(-k * (0.0105 * hs + (h.g.r ?? 0.012)), -0.046 * hs, 0.002 * hs);
      if (h.g.at) h.o.position.sub(d_.fromArray(h.g.at).applyQuaternion(h.o.quaternion));
    }
  }
  /** a bicycle they push along */ bike: Bike | null = null;
  /** what is in the hands because of the job they are at */ tools: Record<string, THREE.Object3D> = {};
  /** fetch what the job needs, and put away what the last one needed */
  private equip() {
    for (const k in this.tools) {
      this.hush(k);
      this.tools[k].removeFromParent();
    }
    this.tools = {};
    this.bike?.g.removeFromParent();
    this.bike = null;
    const b = this.an.body;
    if (b) {
      const [kind, other] = this.an.job!.split(':'),
        J = WORK[kind].things,
        T = typeof J === 'function' ? J(b) : J || {};
      let first = typeof J !== 'function';
      if (kind === 'push') {
        this.bike = new Bike(['#c8402c', '#3f7a72', '#d0a040', '#5a4a8c'][Math.floor(b.s * 997) % 4], { basket: b.s > 0.6 });
        this.root.add(this.bike.g);
        this.bike.put(-0.4, 0, 0.12, 0);
        this.bike.lean = -0.04;
      }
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
        else if (what === 'phone') this.toEar(o, 'R');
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
    const o = { top: 0, edge: 0, floor: 0, wall: { back: 9, left: 9, right: 9, front: 9 }, high: { back: 9, left: 9, right: 9, front: 9 } },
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
    if (an.mode === 'sit' || an.mode === 'doze') {
      const f = w.phys.ground(p.x + d.x * 0.45, p.z + d.z * 0.45, p.y + 0.1, 0) - p.y;
      o.floor = f < -0.05 ? Math.max(f, -3) : 0;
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
    an.eyeOn = null;
    if (me && me !== this && /^(watch|wave)/.test(an.job || '') && me.w === this.w && me.root.visible && me.pos.distanceTo(this.root.position) < 16)
      an.eyeOn = this.root.worldToLocal(me.headPos(new THREE.Vector3()));
    if (an.lookW) near = (this.lookTgt || this.soft!.a) instanceof Actor && e.since < 3 ? 1 : 0;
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
        an.lookW = me.headPos(this.eyeAt);
        an.lookK = 0.9;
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
      const old = this.hangs.find((h) => h.s === s);
      if (old && old.o === o) continue;
      this.hangs = this.hangs.filter((h) => h.s !== s);
      if (o && g?.hang) this.hangs.push({ o, s, g, a: new THREE.Vector3(), b: new THREE.Vector3(), new: true });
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
  /** a gesture (gestures.ts). `at` is what it is for: what they point at, reach for or hold something out to. Without it they point at whatever they are looking at */
  do(g: string, at: THREE.Vector3 | Actor | null = null) {
    if (TOUCH.includes(g)) return this.touch(g as Touch, at instanceof Actor ? at : null);
    if (g !== 'nod' && g !== 'shake') this.pair?.end();
    this.an.play(g, at instanceof Actor ? at.headPos() : at);
    return this;
  }
  /** somebody they hold, or who holds them (src/actors/pair.ts) */ pair: Pair | null = null;
  /** two people: 'hug', 'arm' (round the shoulders), 'hands' (hand in hand, they may walk), 'carry' (a sleeping child). It is enough to tell one of them.
   * Without `b` it is whoever they look at, or whoever is closest in front of them. It ends with `do('')`, or with any other gesture of either */
  private touch(g: Touch, b: Actor | null) {
    const has = this.pair;
    if (has?.kind === g && (!b || b === has.a || b === has.b)) return this;
    const you = b || (this.w ? partner(this, this.w.actors) : null);
    if (you && you.w === this.w) new Pair(g, this, you);
    return this;
  }
  /** look at it, point at it, and look back at whoever is being shown it */
  pointAt(p: THREE.Vector3, who: Actor | null = null) {
    this.soft = { a: p, k: 1, t: who ? 1.1 : 2.4, then: who };
    return this.do('point', p);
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
    this.lineTgt = null;
    return this;
  }
  lookTgt: THREE.Vector3 | Actor | null = null;
  /** `lookTgt` came with a line that is over (`to:`): whoever speaks next may have their eyes */ lineTgt: Actor | null = null;
  /** where they look by themselves: at whoever speaks (src/story/act.ts). What a scene has told them always wins. `t`: seconds until they stop, `then`: who comes next */
  soft: { a: THREE.Vector3 | Actor; k: number; t?: number; then?: Actor | null } | null = null;
  private eyeAt = new THREE.Vector3();
  /** what they look at just now, a place in the world */
  eyes(): THREE.Vector3 | null {
    const s = this.soft,
      own = this.lookTgt,
      by = s && (!own || own === this.lineTgt),
      t = by ? s.a : own;
    this.an.lookK = by ? s.k : 1;
    if (!t) return null;
    if (!(t instanceof Actor)) return t;
    return t.root.parent ? t.headPos(this.eyeAt) : null;
  }
  private quiet = 0;
  private due = 4 + Math.random() * 7;
  /** everything somebody does by themselves, whoever moves them: the mouth goes with the voice, and now and then they do what they always do */
  live(dt: number) {
    const an = this.an,
      s = this.soft;
    an.lips = an.talk > 0 ? A.lips(this.id) : null;
    if (s?.t !== undefined && (s.t -= dt) < 0) this.soft = s.then ? { a: s.then, k: 0.95, t: 2 } : null;
    this.quiet += dt;
    if (
      an.talk > 0 ||
      an.speed > 0.15 ||
      an.gesture ||
      an.busy ||
      an.crouch > 0.2 ||
      an.deep ||
      an.hunch > 0.1 ||
      an.mode !== 'loco' ||
      this.parentAct
    )
      this.quiet = 0;
    if (this.quiet < this.due || this.pace > 1) return;
    /* one at a time, and never in front of somebody who has other worries */
    if (
      E.t - lastHabit < 3.5 ||
      !['neutral', 'happy', 'smirk', 'still', 'proud', 'doubtful', 'relieved', 'polite'].includes(an.expr) ||
      (an.carry && an.carry !== 'torch')
    )
      return;
    this.quiet = 0;
    this.due = 8 + Math.random() * 6;
    const h = an.manner.habit;
    if (h.length) {
      lastHabit = E.t;
      an.play(h[Math.random() < 0.65 ? 0 : Math.floor(Math.random() * h.length)]);
    }
  }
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
    this.pair?.step(dt, this);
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
    an.lookW = this.eyes();
    if (this.pair) {
      an.speed = Math.max(an.speed, this.pair.feet(this));
      /* a head that lies on a shoulder does not look about */
      if (this.pair.blind(this)) an.lookW = null;
    }
    this.live(dt);
    this.notice(dt);
    this.meet(dt);
    an.deep = this.w?.env?.deep ? 1 : 0;
    this.on.talk = an.talk > 0 ? 1 : 0;
    /* somebody small in the picture, or behind you, gets a new pose less often */
    this.lag += dt;
    if (this.pace > 1 && ++this.tick % this.pace) return;
    an.update(this.lag, this.root);
    if (this.hangs.length) this.swing(this.lag);
    this.scarf?.step(this.lag, this.w?.env.interior ? 0 : (this.w?.env.wind ?? 1), !!an.deep);
    if (this.bike) {
      this.bike.v = this.speed;
      this.bike.sync(this.lag);
    }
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

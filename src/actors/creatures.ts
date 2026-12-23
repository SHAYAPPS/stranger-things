import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat, glow, patch } from '../gfx/materials';
import { halo, cone } from '../gfx/fx';
import { clamp, damp, dampA, lerp, smooth, wrapA, PI, TAU, rng, noise2 } from '../core/util';
import type { World, LightDef } from '../core/world';
const V3 = THREE.Vector3;
/** THE LAMPLIGHTER. Stands like a street lamp. Is not a street lamp. */
export class Lamplighter {
  root = new THREE.Group();
  pos = this.root.position;
  yaw = 0;
  w: World;
  light: LightDef;
  head = new THREE.Group();
  core: THREE.Mesh;
  hal: THREE.Sprite;
  con: THREE.Mesh;
  neckM: THREE.Mesh;
  legs: THREE.Object3D[][] = [];
  arms: THREE.Object3D[][] = [];
  coat: THREE.Group;
  hips = new THREE.Group();
  chest = new THREE.Group();
  /** 0 = lamp-post, 1 = unfolded and hunting */
  open = 0;
  openT = 0;
  hot = 0;
  hotT = 0;
  /* 0 amber, 1 white */ stun = 0;
  speed = 0;
  state: 'post' | 'lure' | 'search' | 'hunt' | 'stun' | 'script' = 'post';
  ph = 0;
  t = Math.random() * 50;
  path: THREE.Vector3[] = [];
  repath = 0;
  target: THREE.Object3D | null = null;
  heard: THREE.Vector3 | null = null;
  heardT = 0;
  seeT = 0;
  runV = 3.9;
  walkV = 1.5;
  onCatch: (() => void) | null = null;
  onState: ((s: string) => void) | null = null;
  onStep: ((p: THREE.Vector3) => void) | null = null;
  reachK = 0;
  look = new V3();
  bright = 1;
  vis = true;
  patrol: THREE.Vector3[] = [];
  pi = 0;
  sight = 13;
  hidden: () => boolean = () => false;
  private done: (() => void) | null = null;
  /** nobody is ever caught: it comes close, has a look, and loses interest */
  safe = false;
  // ---- what it senses and wants (docs/handbook/danger.md)
  /**
   * What it is in the middle of, for whoever moves and sounds it: it has noticed something, has lost you and walks to where it last saw you,
   * stands and counts to three, bends down to a hiding place it saw you climb into, folds up into a lamp again, lies on its hands because
   * something has caught its foot, waits for the end of a sum because somebody is counting out loud
   */
  beat: '' | 'notice' | 'lost' | 'count' | 'peer' | 'fold' | 'trip' | 'heed' = '';
  /** seconds since that began */
  beatT = 0;
  onBeat: ((b: Lamplighter['beat'], n?: number) => void) | null = null;
  /** how easily it notices whoever it is after, from more than 6 m away: 1 walking, 0.5 crouching, 0.1 standing still */
  quiet: () => number = () => 1;
  /** do they carry a light? */
  lit: () => boolean = () => false;
  /** how fast they run when they run well. With this its speed in a chase follows the distance; without it `runV` is what it is */
  pace: (() => number) | null = null;
  /** all its speeds times this: below 1 for somebody who has asked for the easier way */
  ease = 1;
  /** never loses them: for a chase that ends at a door */
  keen = false;
  /** a chase begins when they do: for so many seconds it only walks, until whoever it is after has moved */
  grace = 0;
  /** stands where it is and knows nothing: between two tries, in the dark */
  still = false;
  /** real lamps, with moths round them: it does not step into their light and sees nobody who stands in it */
  moths: { p: THREE.Vector3; r: number; on: boolean }[] = [];
  /** it goes in your footprints instead of the shortest way: whatever you have run round, it runs round, and what you stepped over, it steps over */
  tracks = false;
  private trail: THREE.Vector3[] = [];
  /** seconds since it last saw them, and where that was */
  saw = 99;
  last = new V3();
  /** how long it stands as a lamp at each point of its round before it walks on. 0: it does not stop */
  rest = 0;
  private stand = Infinity;
  private was = false;
  private knows: THREE.Vector3 | null = null;
  private bored = 0;
  private blind = 0;
  private stuck = 0;
  private heedT = 0;
  private heedP = new V3();
  /** it counts along: its light gives a little with every number */
  private nod = 0;
  /** how far it has fallen on its hands, 0 to 1 */
  private tip = 0;
  scale = 1;
  constructor(w: World) {
    this.w = w;
    const wet = mat(null, { rough: 0.34, metal: 0.08, rim: 2.4, side: THREE.DoubleSide, sway: true }),
      hide = mat('bark', { rim: 2, bump: 1.4 }),
      bone = mat(null, { rough: 0.5, rim: 1.6 }),
      seg = (l: number, r0: number, r1: number, kn = 1) => {
        const b = new Builder(),
          r = rng(l * 99 + r0 * 1e4);
        b.use(hide, '#8f8a80');
        const p: number[][] = [];
        for (let i = 0; i <= 8; i++) p.push([r.r(-0.008, 0.008), -(l * i) / 8, r.r(-0.008, 0.008)]);
        b.tube(p, (t) => lerp(r0, r1, t) * (1 + 0.55 * kn * Math.exp(-((t / 0.09) ** 2)) + 0.22 * Math.sin(t * 9) * 0.3), 8);
        return b.build();
      };
    for (const s of [1, -1]) {
      const th = seg(1.02, 0.062, 0.042),
        sh = seg(1.06, 0.044, 0.026);
      sh.position.y = -1.02;
      th.add(sh);
      const f = new Builder();
      f.use(hide, '#8f8a80');
      for (const a of [-0.5, 0, 0.5])
        f.tube(
          [
            [0, 0, 0],
            [Math.sin(a) * 0.09, -0.03, Math.cos(a) * 0.1],
            [Math.sin(a) * 0.19, -0.075, Math.cos(a) * 0.24],
          ],
          (t) => lerp(0.024, 0.007, t),
          5,
        );
      f.tube(
        [
          [0, 0, 0],
          [0, -0.05, -0.1],
          [0, -0.08, -0.14],
        ],
        (t) => lerp(0.02, 0.006, t),
        5,
      );
      const ft = f.build();
      ft.position.y = -1.06;
      sh.add(ft);
      th.position.set(s * 0.1, 0, 0);
      this.hips.add(th);
      this.legs.push([th, sh, ft]);
    }
    const tb = new Builder();
    tb.use(hide, '#7c776c');
    tb.surf(
      14,
      14,
      (u, v) => {
        const a = u * TAU,
          rib = 1 + 0.07 * Math.sin(v * 46) * smooth(0.35, 0.6, v),
          rx = lerp(0.1, 0.19, smooth(0, 0.75, v)) * (v > 0.86 ? lerp(1, 0.35, (v - 0.86) / 0.14) : 1) * rib;
        return [Math.sin(a) * rx, v * 0.92, Math.cos(a) * rx * 0.72 - 0.14 * v * v * 0.4];
      },
      { closed: true, us: 2, vs: 1 },
    );
    tb.build(this.chest);
    this.hips.position.y = 2.06;
    this.root.add(this.hips);
    this.hips.add(this.chest);
    for (const s of [1, -1]) {
      const u = seg(0.86, 0.044, 0.03),
        l = seg(0.98, 0.032, 0.021);
      l.position.y = -0.86;
      u.add(l);
      const h = new Builder();
      h.use(hide, '#a09a8c');
      for (let i = 0; i < 4; i++) {
        const a = -0.42 + i * 0.28;
        h.tube(
          [
            [0, 0, 0],
            [Math.sin(a) * 0.05, -0.12, Math.cos(a) * 0.03],
            [Math.sin(a) * 0.085, -0.27, 0.05],
            [Math.sin(a) * 0.09, -0.42, 0.015],
          ],
          (t) => lerp(0.014, 0.0045, t),
          5,
        );
      }
      h.tube(
        [
          [0, 0, 0],
          [-s * 0.07, -0.07, 0.04],
          [-s * 0.09, -0.19, 0.07],
        ],
        (t) => lerp(0.013, 0.005, t),
        5,
      );
      const hd = h.build();
      hd.position.y = -0.98;
      l.add(hd);
      u.position.set(s * 0.17, 0.8, -0.05);
      this.chest.add(u);
      this.arms.push([u, l, hd]);
    }
    // coat: overlapping wet oilskin strips from the shoulders
    this.coat = new THREE.Group();
    const cb = new Builder(),
      r = rng(13);
    cb.use(wet);
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + 0.15,
        len = r.r(1.55, 2.25),
        wd = r.r(0.17, 0.28),
        k = r.r(0.05, 0.12);
      cb.col(new THREE.Color('#20262a').multiplyScalar(r.r(0.6, 1.5)));
      cb.surf(4, 12, (u, v) => {
        const R = lerp(0.17, 0.33, Math.pow(v, 0.6)) + k * v,
          q = a + (u - 0.5) * (wd / R) * (1 - 0.35 * v),
          rag = v > 0.99 ? 0.12 * noise2(u * 9 + i * 7, 3) : 0;
        return [Math.sin(q) * R, 0.86 - v * len + rag, Math.cos(q) * R * 0.86 - 0.06 + 0.02 * Math.sin(u * 9 + v * 7)];
      });
    }
    cb.build(this.coat);
    this.chest.add(this.coat);
    const mt = patch(new THREE.MeshStandardMaterial({ color: '#57524a', roughness: 0.75 }), { rim: 2 });
    const ng = new THREE.BufferGeometry();
    const N = 15 * 9;
    ng.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    ng.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const ix: number[] = [];
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 8; j++) {
        const q = i * 9 + j;
        ix.push(q, q + 1, q + 10, q, q + 10, q + 9);
      }
    ng.setIndex(ix);
    this.neckM = new THREE.Mesh(ng, mt);
    this.neckM.frustumCulled = false;
    this.neckM.castShadow = true;
    this.root.add(this.neckM);
    // head: an enamel-shade carapace over a cage of finger-bones, with the light inside
    const hb = new Builder();
    hb.use(mat(null, { rough: 0.4, rim: 1.5, side: THREE.DoubleSide }), '#2c3433');
    hb.lathe(
      0,
      0,
      0,
      [
        [0.235, -0.02],
        [0.225, 0.0],
        [0.15, 0.075],
        [0.075, 0.125],
        [0.05, 0.17],
        [0.001, 0.18],
      ],
      24,
    );
    hb.use(bone, '#cfc3a4');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2,
        q = r.r(0.9, 1.1);
      hb.tube(
        [
          [Math.sin(a) * 0.14, 0.02, Math.cos(a) * 0.14],
          [Math.sin(a) * 0.165 * q, -0.09, Math.cos(a) * 0.165 * q],
          [Math.sin(a) * 0.12, -0.2, Math.cos(a) * 0.12],
          [Math.sin(a) * 0.035, -0.275 * q, Math.cos(a) * 0.035],
        ],
        (t) => lerp(0.0125, 0.004, t),
        5,
      );
    }
    hb.build(this.head);
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), glow('#ffb454', 9));
    this.core.scale.y = 1.25;
    this.core.position.y = -0.09;
    this.head.add(this.core);
    this.hal = halo('#ffb060', 2.2, 0.9);
    this.hal.position.y = -0.09;
    this.head.add(this.hal);
    this.con = cone('#ffb868', 1.7, 3.4, 0.2, 0.2);
    this.head.add(this.con);
    this.root.add(this.head);
    this.root.traverse((m: any) => {
      if (m.isMesh && m !== this.core && m !== this.con) m.castShadow = true;
    });
    this.light = w.light(0, -50, 0, '#ffae5a', 46, 15, { pri: 1.6 });
    w.scene.add(this.root);
    w.obj.lamp = this;
  }
  put(x: number, z: number, yaw = 0, y?: number) {
    this.pos.set(x, y ?? this.w.phys.ground(x, z, 50), z);
    this.yaw = yaw;
    this.root.rotation.y = yaw;
    this.path = [];
    return this;
  }
  set(s: Lamplighter['state']) {
    if (s === this.state) return this;
    this.state = s;
    this.openT = s === 'post' ? 0 : s === 'lure' ? 0.12 : 1;
    this.hotT = s === 'hunt' ? 1 : s === 'search' ? 0.25 : 0;
    if (s !== 'hunt' && s !== 'search') {
      this.path = [];
    }
    /* a lamp stands for ever, one with a round to walk only for a while */
    this.stand = s === 'lure' && this.rest && this.patrol.length ? this.rest : Infinity;
    if (s === 'hunt' || s === 'stun' || s === 'post') this.feel('');
    if (s === 'hunt') {
      this.saw = 0;
      this.leaving = false;
    }
    this.onState?.(s);
    return this;
  }
  private feel(b: Lamplighter['beat']) {
    this.beatT = 0;
    if (this.beat === b) return;
    this.beat = b;
    if (b) this.onBeat?.(b);
  }
  show(v: boolean) {
    this.vis = v;
    this.root.visible = v;
    this.light.on = v;
    return this;
  }
  /** it comes to a voice. 1 carries 16 m */
  hear(p: THREE.Vector3, loud = 1) {
    if (this.state === 'script' || this.state === 'stun' || !this.vis) return;
    if (this.pos.distanceTo(p) > 16 * loud) return;
    if (this.state === 'hunt') {
      /* steps round the corner only tell it where to run; a voice from somewhere else takes it away, unless it is looking at you */
      const t = this.target?.position;
      if (t && t.distanceTo(p) < 2) {
        if (this.saw > 0.5) this.last.copy(p);
        return;
      }
      if (this.saw < 0.4 || this.keen) return;
    }
    this.goSee(p);
    if (this.state !== 'search') this.set('search');
    this.feel('notice');
  }
  /** it has seen enough here: it turns round and walks there */
  leave(p: THREE.Vector3) {
    this.goSee(p);
    this.leaving = true;
  }
  leaving = false;
  /** walk there, stand, count to three */
  private goSee(p: THREE.Vector3) {
    this.leaving = false;
    this.heard = p.clone();
    this.heardT = 9 + this.pos.distanceTo(p) / Math.max(0.5, this.walkV);
    this.repath = 0;
    this.stuck = 0;
    if (this.beat === 'count' || this.beat === 'fold') this.feel('');
  }
  /** it has lost them */
  lose() {
    this.seeT = 0;
    this.set('search');
    this.goSee(this.last);
    this.feel('lost');
  }
  /** what is left of your footprints from where it stands */
  prints() {
    const p = this.pos,
      t = this.trail,
      far = (q: THREE.Vector3) => Math.hypot(q.x - p.x, q.z - p.z);
    let b = 0;
    for (let i = 1; i < Math.min(14, t.length); i++) if (far(t[i]) < far(t[b])) b = i;
    t.splice(0, far(t[b]) < 1 ? b + 1 : b);
    /* a long way from them: the usual way to where they begin */
    if (t.length && far(t[0]) > 3) return [...(this.w.phys.path(p, t[0], 0.34, 9000)?.slice(1) || []), ...t.slice(1, 8)];
    return t.slice(0, 8).map((q) => q.clone());
  }
  /** begin with these footprints (none: right behind them) */
  follow(t: THREE.Vector3[] = []) {
    this.tracks = true;
    this.trail = t;
  }
  /**
   * Somebody counts out loud. It stops where it is and waits for the end of the sum: `sec` seconds more with every number. When no more
   * numbers come it knows where to go
   */
  heed(p: THREE.Vector3, sec = 2.2) {
    if (this.state === 'script' || this.state === 'stun' || !this.vis || !this.target) return false;
    if (this.state === 'post') this.set('lure');
    if (this.beat !== 'heed') this.feel('heed');
    this.heedT = sec;
    this.heedP.copy(p);
    this.nod = 1;
    this.path = [];
    this.onBeat?.('heed', 1);
    return true;
  }
  private heeds(dt: number) {
    if (this.heedT <= 0) return false;
    this.heedT -= dt;
    this.path = [];
    this.saw = Math.min(this.saw, 1);
    const q = this.heedP;
    if (this.open > 0.3) this.yaw = dampA(this.yaw, Math.atan2(q.x - this.pos.x, q.z - this.pos.z), 1.6, dt);
    this.look.copy(q).setY(q.y + 1);
    if (this.heedT <= 0) {
      this.repath = 0;
      this.feel('');
      if (this.state === 'hunt') this.saw = 0;
      else {
        this.goSee(q);
        this.set('search');
        this.feel('notice');
      }
    }
    return true;
  }
  /** seen enough: a lamp again, right here. With a round to walk it goes on after a while */
  fold() {
    this.heard = null;
    this.knows = null;
    this.feel('fold');
    this.set('lure');
    this.stand = this.patrol.length ? Math.max(2.4, this.rest) : Infinity;
  }
  ring(p: THREE.Vector3, R = 9, t = 3.6) {
    if (this.vis && this.pos.distanceTo(p) < R) {
      this.stun = t;
      this.set('stun');
      return true;
    }
    return false;
  }
  /** something has caught its foot: down on its hands for t seconds. Then it gets up and goes to look where it last saw you */
  trip(t = 4) {
    this.root.rotation.order = 'YXZ';
    this.stun = t;
    this.set('stun');
    this.feel('trip');
  }
  /** the light of a real lamp that this spot is in, if any */
  inMoths(q: THREE.Vector3, more = 0) {
    return this.moths.find((m) => m.on && Math.hypot(q.x - m.p.x, q.z - m.p.z) < m.r + more);
  }
  go(to: THREE.Vector3, v = 1.5): Promise<void> {
    this.done?.();
    this.path = (this.w.phys.path(this.pos, to, 0.3, 20000) || [to]).slice(0);
    this.walkV = v;
    this.state = 'script';
    return new Promise((r) => (this.done = r));
  }
  update(dt: number) {
    this.t += dt;
    if (this.still) {
      this.speed = 0;
      return this.pose(dt);
    }
    const p = this.pos;
    let want = 0;
    const T = this.target?.position;
    this.beatT += dt;
    if (this.state === 'stun') {
      this.stun -= dt;
      if (this.stun <= 0) {
        this.seeT = 0;
        if (T && !this.safe) {
          this.goSee(this.saw < 30 ? this.last : p);
          this.set('search');
        } else this.set('post');
      }
    } else if (this.state === 'script') {
      if (this.path.length) want = this.walkV;
    } else if (T && this.vis && this.state !== 'post') want = this.heeds(dt) ? 0 : this.think(dt, T);
    if (this.path.length && want) {
      const q = this.path[0],
        dx = q.x - p.x,
        dz = q.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.4) {
        this.path.shift();
        if (!this.path.length) {
          const f = this.done;
          this.done = null;
          f?.();
        }
      } else {
        this.yaw = dampA(this.yaw, Math.atan2(dx, dz), this.state === 'hunt' ? 7 : 3.4, dt);
      }
    } else want = 0;
    this.speed = damp(this.speed, want, 5, dt);
    p.x += Math.sin(this.yaw) * this.speed * dt;
    p.z += Math.cos(this.yaw) * this.speed * dt;
    const m = this.state !== 'script' && this.inMoths(p, 0.4);
    if (m) {
      const a = Math.atan2(p.x - m.p.x, p.z - m.p.z);
      p.x = m.p.x + Math.sin(a) * (m.r + 0.4);
      p.z = m.p.z + Math.cos(a) * (m.r + 0.4);
    }
    /* forwards on its hands, quicker and quicker, and slowly up again */
    const lies = this.state === 'stun' && this.beat === 'trip' && this.stun > 1;
    if (lies && this.tip < 1) {
      this.tip = Math.min(1, this.tip + dt / 0.5);
      if (this.tip === 1) this.onBeat?.('trip', 1);
    } else if (!lies) this.tip = Math.max(0, this.tip - dt / 0.9);
    this.root.rotation.x = 1.06 * (lies ? this.tip * this.tip : smooth(0, 1, this.tip));
    if (this.state !== 'post') p.y = damp(p.y, this.w.phys.ground(p.x, p.z, p.y + 0.3), 12, dt);
    this.root.rotation.y = this.yaw;
    if (T && this.state === 'hunt') this.look.copy(T).setY(T.y + 1);
    this.pose(dt);
  }
  /**
   * The rules. It sees what moves. It comes to a voice. It loses you after three seconds, walks to where it last saw you, counts to three
   * and folds up. It looks into a hiding place only if it saw you climb in. Gives back how fast it wants to go
   */
  private think(dt: number, T: THREE.Vector3) {
    const p = this.pos,
      hid = this.hidden(),
      d = Math.hypot(T.x - p.x, T.z - p.z),
      hunts = this.state === 'hunt',
      sees = (y: number, h: number) => this.w.phys.sees(new V3(p.x, p.y + y, p.z), new V3(T.x, T.y + h, T.z));
    this.blind = Math.max(0, this.blind - dt);
    const moth = !!this.inMoths(T),
      see = !hid && !moth && !this.blind && d < this.sight && (d < 3.2 || sees(1.9, 0.9));
    if (hid && !this.was) this.knows = this.saw < 0.7 && this.seeT > 0.35 ? T.clone() : null;
    if (!hid) this.knows = null;
    this.was = hid;
    if (see) {
      const to = Math.abs(wrapA(Math.atan2(T.x - p.x, T.z - p.z) - this.yaw)),
        far = d > 6,
        k = (to < 1.1 || d < 4 || this.keen ? 1 : 0.25) * (far ? this.quiet() : 2) * (this.lit() ? 2 : 1);
      this.seeT = Math.min(2, this.seeT + dt * k);
      this.saw = 0;
      this.last.copy(T);
    } else {
      /* somebody who steps into the light of a real lamp is gone almost at once */
      this.saw += dt * (moth ? 3 : 1);
      this.seeT = Math.max(0, this.seeT - dt * (hunts ? 0.66 : 0.4));
    }
    if (!hunts && this.seeT > 0.8) this.set('hunt');
    else if (!hunts && this.seeT > 0.25 && see && (!this.beat || this.beat === 'fold')) this.feel('notice');
    else if (this.beat === 'notice' && this.seeT <= 0 && !this.heard) this.feel('');
    this.repath -= dt;
    if (this.tracks && Math.hypot(T.x - (this.trail.at(-1)?.x ?? 1e9), T.z - (this.trail.at(-1)?.z ?? 1e9)) > 0.5) this.trail.push(T.clone());
    if (this.state === 'hunt') {
      if (this.saw > 3 && !this.keen) {
        this.lose();
        return 0;
      }
      if (this.safe && !this.keen && d < 5 && (this.bored += dt) > 3.5) {
        this.bored = 0;
        this.blind = 9;
        this.lose();
        return 0;
      }
      if (this.repath <= 0) {
        this.repath = 0.35;
        const to = this.saw < 0.5 || this.keen ? T : this.last;
        if (d < 5 && this.saw < 0.5 && sees(0.6, 0.6)) this.path = [T.clone()];
        else if (this.tracks && this.trail.length > 2) this.path = this.prints();
        else this.path = this.w.phys.path(p, to, 0.34, 9000)?.slice(1) || [];
      }
      const kn = this.knows;
      if (kn && hid && Math.hypot(kn.x - p.x, kn.z - p.z) < 2.1) {
        this.path = [];
        this.set('search');
        this.feel('peer');
        return 0;
      }
      if (this.open < 0.6) return 0;
      if (d < 1.15 && !hid && !moth && !this.safe) this.onCatch?.();
      let v = (this.pace ? this.pace() * clamp(0.8 + 0.03 * d, 0.86, 1.12) : this.runV) * this.ease;
      if (this.grace > 0) {
        this.grace = this.quiet() > 0.2 ? Math.min(this.grace, 0.3) - dt : this.grace - dt;
        v = Math.min(v, 1.1);
      }
      return this.safe ? (d < 2.6 ? 0 : Math.min(v, d < 4.5 ? 2.2 : 99)) : v;
    }
    if (this.state === 'lure') {
      if ((this.stand -= dt) > 0) return 0;
      this.feel('');
      this.set('search');
    }
    // searching: on the way somewhere, standing and counting, or on its round
    if (this.beat === 'count') {
      const n = Math.floor((this.beatT - 0.5) / 0.9),
        was = Math.floor((this.beatT - dt - 0.5) / 0.9);
      if (n > was && n < 3 && n >= 0) this.onBeat?.('count', n + 1);
      this.yaw += Math.cos(this.beatT * 2.1) * 1.3 * dt;
      if (this.beatT > 3.2) this.fold();
      return 0;
    }
    if (this.beat === 'peer') {
      const k = this.knows;
      if (!k || !hid) this.goSee(this.last);
      else {
        this.yaw = dampA(this.yaw, Math.atan2(k.x - p.x, k.z - p.z), 5, dt);
        this.look.copy(k).setY(k.y + 0.7);
        if (this.beatT > 1.5) {
          if (this.safe) this.fold();
          else this.onCatch?.();
        }
      }
      return 0;
    }
    const goal = this.heard || (this.patrol.length ? this.patrol[this.pi % this.patrol.length] : null);
    if (!goal) {
      this.feel('count');
      return 0;
    }
    this.heardT -= dt;
    const far = Math.hypot(goal.x - p.x, goal.z - p.z);
    this.stuck = this.speed < 0.15 && this.open > 0.7 ? this.stuck + dt : 0;
    if (this.heard) {
      const k = this.knows;
      if (k && hid && Math.hypot(k.x - p.x, k.z - p.z) < 2.1) {
        this.path = [];
        this.feel('peer');
        return 0;
      }
      if (far < 1.3 || this.heardT <= 0 || this.stuck > 1.6) {
        this.path = [];
        this.heard = null;
        this.feel('count');
        return 0;
      }
    } else if (far < 1.4 || this.stuck > 2.5) {
      this.pi++;
      this.repath = 0;
      this.stuck = 0;
      if (this.rest) {
        this.fold();
        return 0;
      }
    }
    if (this.repath <= 0) {
      this.repath = 1.2;
      this.path = this.w.phys.path(p, goal, 0.34, 9000)?.slice(1) || [];
    }
    return this.open < 0.6 ? 0 : this.walkV * this.ease * (this.beat === 'lost' ? 1.5 : 1);
  }
  private pose(dt: number) {
    this.open = damp(this.open, this.openT, this.openT > this.open ? 3.2 : 2, dt);
    this.hot = damp(this.hot, this.state === 'stun' ? 0.6 : this.hotT, 4, dt);
    const o = this.open,
      t = this.t,
      st = this.state === 'stun' ? 1 : 0,
      pf = this.ph;
    this.ph += (this.speed * dt * TAU) / 3.1;
    const f = this.ph,
      sp = clamp(this.speed / 1.4),
      run = smooth(2, 4, this.speed);
    if (Math.floor(pf / PI) !== Math.floor(f / PI) && this.speed > 0.3) this.onStep?.(this.pos);
    const s = Math.sin(f),
      c = Math.cos(f);
    this.hips.position.y = lerp(2.06, 1.62, o) - 0.1 * run + sp * 0.05 * Math.cos(2 * f) - st * 0.2;
    this.hips.rotation.set(lerp(0, 0.3 + 0.25 * run, o), 0, sp * 0.05 * c);
    this.legs.forEach(([a, b, g], i) => {
      const k = i ? -1 : 1,
        ss = s * k,
        cc = c * k;
      a.position.x = k * lerp(0.035, 0.12, o);
      a.rotation.set(lerp(0, -0.72, o) - this.hips.rotation.x * 0.8 - 0.5 * ss * sp, 0, k * lerp(0.0, 0.09, o));
      b.rotation.x = lerp(0, 1.05, o) + sp * 0.75 * Math.max(0, cc);
      g.rotation.x = -(a.rotation.x + b.rotation.x + this.hips.rotation.x) * 0.9 + 0.3 * sp * Math.max(0, -ss);
    });
    this.chest.rotation.set(lerp(0, 0.34, o) + 0.02 * Math.sin(t * 1.3), 0.05 * s * sp, 0.02 * Math.sin(t * 0.7));
    this.arms.forEach(([a, b, h], i) => {
      const k = i ? -1 : 1,
        r = this.reachK;
      a.position.x = k * lerp(0.09, 0.19, o);
      a.rotation.set(
        lerp(-0.03, -0.62, o) + 0.34 * s * k * sp - 1.0 * run * (0.6 + 0.4 * Math.sin(t * 9 + i * 2)) - r * 0.9 + st * -1.4,
        0,
        k * (lerp(0.01, 0.28, o) + st * 0.5),
      );
      b.rotation.x = lerp(-0.02, -0.62, o) + r * 0.3 - st * 1.2;
      h.rotation.x = lerp(0, 0.3, o) + 0.06 * Math.sin(t * 3 + i);
      h.scale.setScalar(lerp(0.8, 1, o));
    });
    this.coat.scale.set(lerp(0.52, 1.12, o), lerp(1.12, 1, o), lerp(0.52, 1.12, o));
    // neck: gooseneck when it is being a lamp; a reaching thing when it isn't
    this.root.updateMatrixWorld(true);
    const A = this.root.worldToLocal(this.chest.localToWorld(new V3(0, 0.88, -0.1)));
    const jit = st * 0.12;
    const top = new V3(
        lerp(0, 0.1 * Math.sin(t * 0.9), o) + jit * Math.sin(t * 41),
        lerp(3.96, 3.02 - 0.35 * run, o) + 0.03 * Math.sin(t * 1.1) + jit * Math.sin(t * 37),
        lerp(0.12, 0.42 + 0.3 * run, o),
      ),
      tip = new V3(
        lerp(0, 0.16 * Math.sin(t * 0.7), o) + jit * Math.sin(t * 53),
        lerp(3.72, 2.62 - 0.55 * run - 0.4 * this.reachK, o) + jit * Math.sin(t * 47),
        lerp(0.72, 0.98 + 0.45 * run + 0.5 * this.reachK, o),
      );
    const cv = new THREE.CubicBezierCurve3(
      A,
      new V3(A.x, lerp(A.y + 0.62, A.y + 0.42, o), lerp(A.z, A.z - 0.22, o)),
      new V3(top.x, top.y + 0.2, top.z + lerp(0.12, 0.05, o)),
      tip,
    );
    const P = this.neckM.geometry.attributes.position as THREE.BufferAttribute,
      Nn = this.neckM.geometry.attributes.normal as THREE.BufferAttribute,
      pt = new V3(),
      tn = new V3(),
      nx = new V3(1, 0, 0),
      bn = new V3(),
      q = new V3();
    for (let i = 0; i < 15; i++) {
      const u = i / 14;
      cv.getPoint(u, pt);
      cv.getTangent(u, tn);
      bn.crossVectors(tn, nx).normalize();
      const R = lerp(0.058, 0.03, u) * (1 + 0.16 * Math.sin(u * 60) * o);
      for (let j = 0; j < 9; j++) {
        const a = (j / 8) * TAU;
        q.copy(nx).multiplyScalar(Math.cos(a)).addScaledVector(bn, Math.sin(a));
        Nn.setXYZ(i * 9 + j, q.x, q.y, q.z);
        P.setXYZ(i * 9 + j, pt.x + q.x * R, pt.y + q.y * R, pt.z + q.z * R);
      }
    }
    P.needsUpdate = Nn.needsUpdate = true;
    this.head.position.copy(tip);
    this.head.rotation.set(
      lerp(0, -0.55 - 0.3 * run + 0.12 * Math.sin(t * 1.9), o) + jit * Math.sin(t * 60),
      0.35 * o * Math.sin(t * 0.8) * (1 - run),
      lerp(0, 0.2 * Math.sin(t * 0.63), o) + (this.beat === 'heed' ? 0.32 * smooth(0, 0.6, this.beatT) : 0),
    );
    this.nod = damp(this.nod, 0, 5, dt);
    const fl = (st ? (Math.sin(t * 60) > 0 ? 0.25 : 1.1) : 0.94 + 0.06 * Math.sin(t * 13) * Math.sin(t * 7)) * (1 + 0.45 * this.nod),
      am = new THREE.Color('#ffae5a').lerp(new THREE.Color('#dfeeff'), this.hot);
    (this.core.material as any).color.copy(am).multiplyScalar(9 * fl * this.bright);
    this.hal.material.color.copy(am);
    this.hal.material.opacity = 0.9 * fl * this.bright;
    this.hal.scale.setScalar(2.2 + this.hot * 1.4);
    const cu = (this.con.material as any).uniforms;
    cu.uC.value.copy(am);
    cu.uI.value = 0.2 * fl * (1 - 0.35 * o) * this.bright;
    this.light.c.copy(am);
    this.light.i = (46 + 40 * this.hot) * fl * this.bright;
    this.head.getWorldPosition(this.light.p);
    this.light.p.y -= 0.35;
  }
}
/** MOOSE. Four kilos of dog. */
export class Dog {
  root = new THREE.Group();
  pos = this.root.position;
  yaw = 0;
  speed = 0;
  ph = 0;
  t = 0;
  w!: World;
  body = new THREE.Group();
  head = new THREE.Group();
  tail = new THREE.Group();
  legs: THREE.Object3D[][] = [];
  ears: THREE.Object3D[] = [];
  sit = 0;
  sitT = 0;
  bark = 0;
  sniff = 0;
  wag = 1;
  path: THREE.Vector3[] = [];
  pspeed = 2;
  private done: (() => void) | null = null;
  follow: any = null;
  look: Dog = this;
  id = 'moose';
  parentAct: any = null;
  constructor() {
    const fz = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { rim: 1.6, fuzz: 1.1 }),
      sh = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), { rim: 0.6 }),
      r = rng(17);
    const tuft = (b: Builder, x: number, y: number, z: number, R: number, n: number, c: string[], fl = 0.5) => {
      for (let i = 0; i < n; i++) {
        const a = r() * TAU,
          e = r.r(-0.9, 1),
          q = Math.sqrt(1 - e * e),
          d = [Math.cos(a) * q, e, Math.sin(a) * q];
        b.col(new THREE.Color(r.pick(c)).multiplyScalar(r.r(0.75, 1.15)));
        b.tube(
          [
            [x + d[0] * R * 0.7, y + d[1] * R * 0.7, z + d[2] * R * 0.7],
            [x + d[0] * R * 1.08, y + d[1] * R * 1.02 - R * 0.1, z + d[2] * R * 1.08 - R * fl * 0.3],
            [x + d[0] * R * 1.25, y + d[1] * R * 0.95 - R * 0.42, z + d[2] * R * 1.2 - R * fl],
          ],
          (t) => R * 0.17 * (1 - t * 0.85),
          4,
          false,
        );
      }
    };
    const C1 = ['#b98a54', '#a87a46', '#c99a64'],
      C2 = ['#e6d9be', '#efe6d0'],
      C3 = ['#4a3626', '#5a4330'];
    const b = new Builder();
    b.use(fz, C1[0]);
    b.surf(
      14,
      10,
      (u, v) => {
        const a = u * TAU,
          z = lerp(-0.155, 0.145, v),
          R = 0.07 * Math.pow(Math.sin(clamp(0.08 + v * 0.86) * PI), 0.45);
        return [Math.sin(a) * R * 0.92, Math.cos(a) * R + 0.004 * Math.sin(v * 5), z];
      },
      { closed: true, flip: true },
    );
    tuft(b, 0, 0.012, -0.09, 0.066, 60, [...C1, ...C3]);
    tuft(b, 0, 0.012, 0.0, 0.068, 60, [...C1, ...C3]);
    tuft(b, 0, 0.0, 0.09, 0.072, 70, [...C1, ...C2]);
    b.build(this.body);
    this.body.position.y = 0.205;
    this.root.add(this.body);
    const h = new Builder();
    h.use(fz, C1[0]);
    h.sphere(0, 0.03, 0.03, 0.058, 0.054, 0.06, 14, 10);
    h.col(C2[0]);
    h.surf(
      10,
      6,
      (u, v) => {
        const a = u * TAU,
          R = lerp(0.036, 0.021, v) * (v > 0.98 ? 0.4 : 1);
        return [Math.sin(a) * R, 0.014 + Math.cos(a) * R * 0.85, lerp(0.06, 0.135, v)];
      },
      { closed: true, flip: true },
    );
    tuft(h, 0, 0.045, 0.015, 0.05, 46, C1, 0.3);
    tuft(h, 0, 0.0, 0.092, 0.03, 44, C2, 0.1);
    tuft(h, 0, 0.072, 0.05, 0.02, 14, C2, -0.6);
    h.use(sh, '#0f0c0b');
    h.sphere(0, 0.026, 0.141, 0.013, 0.01, 0.009, 10, 7);
    for (const s of [1, -1]) {
      h.col('#120d0a');
      h.sphere(s * 0.026, 0.047, 0.081, 0.0105, 0.0115, 0.008, 10, 8);
      h.col('#ffffff');
      h.sphere(s * 0.026 + 0.003, 0.051, 0.088, 0.0022, 0.0022, 0.0015, 5, 4);
    }
    h.use(fz, '#b8412f');
    h.push().t(0, -0.022, -0.012).rx(0.9);
    const cl: number[][] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * TAU;
      cl.push([Math.sin(a) * 0.053, 0, Math.cos(a) * 0.053]);
    }
    h.tube(cl, 0.007, 6, false);
    h.pop();
    h.use(sh, '#d8b04a');
    h.sphere(0, -0.052, 0.038, 0.012, 0.013, 0.004, 8, 6);
    h.build(this.head);
    this.head.position.set(0, 0.27, 0.15);
    this.root.add(this.head);
    for (const s of [1, -1]) {
      const e = new Builder();
      e.use(fz, C3[0]);
      e.surf(6, 6, (u, v) => {
        const w = 0.026 * Math.sin(Math.min(1, 0.35 + v * 0.65) * PI) + 0.002,
          fold = v > 0.55 ? (v - 0.55) * 0.06 : 0;
        return [s * (0.006 + (u - 0.5) * w * 1.3), v * 0.055 - fold * 1.6, fold + 0.008 * Math.sin(u * PI)];
      });
      e.surf(
        6,
        6,
        (u, v) => {
          const w = 0.026 * Math.sin(Math.min(1, 0.35 + v * 0.65) * PI) + 0.002,
            fold = v > 0.55 ? (v - 0.55) * 0.06 : 0;
          return [s * (0.006 + (u - 0.5) * w * 1.3), v * 0.055 - fold * 1.6, fold - 0.004];
        },
        { flip: true },
      );
      const g = e.build();
      g.position.set(s * 0.036, 0.07, 0.015);
      g.rotation.set(0.1, s * 0.35, -s * 0.35);
      this.head.add(g);
      this.ears.push(g);
    }
    const tl = new Builder();
    tl.use(fz, C1[1]);
    tl.tube(
      [
        [0, 0, 0],
        [0, 0.05, -0.03],
        [0, 0.1, -0.03],
        [0, 0.135, 0.0],
      ],
      (t) => 0.014 * (1 - 0.6 * t),
      6,
    );
    tuft(tl, 0, 0.075, -0.03, 0.028, 26, [...C1, ...C2], 0.5);
    tl.build(this.tail);
    this.tail.position.set(0, 0.245, -0.145);
    this.root.add(this.tail);
    for (const [x, z] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const u = new Builder();
      u.use(fz, C1[1]);
      u.tube(
        [
          [0, 0.02, 0],
          [0, -0.09, z > 0 ? 0.004 : -0.012],
        ],
        (t) => lerp(z > 0 ? 0.022 : 0.03, 0.014, t),
        7,
      );
      tuft(u, 0, -0.02, 0, 0.024, 16, C1, 0.1);
      const g = u.build(),
        l = new Builder();
      l.use(fz, C2[0]);
      l.tube(
        [
          [0, 0, 0],
          [0, -0.08, 0.004],
        ],
        0.012,
        6,
      );
      l.sphere(0, -0.086, 0.01, 0.016, 0.011, 0.021, 8, 6);
      tuft(l, 0, -0.05, 0, 0.014, 14, C2, 0.1);
      const k = l.build();
      k.position.set(0, -0.09, z > 0 ? 0.004 : -0.012);
      g.add(k);
      g.position.set(x * 0.043, 0.19, z * 0.1 - 0.01);
      this.root.add(g);
      this.legs.push([g, k]);
    }
    this.root.traverse((m: any) => {
      if (m.isMesh) m.castShadow = true;
    });
  }
  add(w: World) {
    this.w = w;
    w.scene.add(this.root);
    w.actors.push(this);
    return this;
  }
  put(x: number, y: number, z: number, yaw = 0) {
    this.pos.set(x, y, z);
    this.yaw = yaw;
    this.path = [];
    this.speed = 0;
    return this;
  }
  headPos(o = new V3()) {
    return this.head.getWorldPosition(o);
  }
  remove() {
    this.root.removeFromParent();
    this.w.actors = this.w.actors.filter((a) => a !== this);
  }
  walk(to: THREE.Vector3, v = 2.4) {
    this.done?.();
    this.path = (this.w.phys.path(this.pos, to, 0.18, 12000) || [this.pos, to]).slice(1);
    this.pspeed = v;
    return new Promise<void>((r) => (this.done = r));
  }
  finish() {
    const e = this.path[this.path.length - 1];
    if (e) this.pos.copy(e);
    this.path = [];
    const d = this.done;
    this.done = null;
    d?.();
  }
  update(dt: number, driven = false) {
    this.t += dt;
    const p = this.pos;
    if (!driven) {
      let want = 0;
      if (this.follow && !this.path.length) {
        const T = this.follow.a.root.position,
          d = Math.hypot(T.x - p.x, T.z - p.z);
        this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), 6, dt);
        if (d > this.follow.d) want = clamp((d - this.follow.d) * 2, 0.6, 5.5);
      }
      if (this.path.length) {
        const T = this.path[0],
          d = Math.hypot(T.x - p.x, T.z - p.z);
        if (d < 0.25) {
          this.path.shift();
          if (!this.path.length) {
            const f = this.done;
            this.done = null;
            f?.();
          }
        } else {
          this.yaw = dampA(this.yaw, Math.atan2(T.x - p.x, T.z - p.z), 9, dt);
          want = this.pspeed;
        }
      }
      this.speed = damp(this.speed, want, 8, dt);
      p.x += Math.sin(this.yaw) * this.speed * dt;
      p.z += Math.cos(this.yaw) * this.speed * dt;
      this.w.phys.resolve(p, 0.16, 0.4, 0.3);
      p.y = damp(p.y, this.w.phys.ground(p.x, p.z, p.y + 0.2), 16, dt);
    }
    this.root.rotation.y = this.yaw;
    this.sit = damp(this.sit, this.sitT && this.speed < 0.2 ? 1 : 0, 7, dt);
    this.bark = Math.max(0, this.bark - dt * 4);
    this.ph += this.speed * dt * 11;
    const f = this.ph,
      k = clamp(this.speed / 1.5),
      run = smooth(2.4, 4.4, this.speed),
      S = this.sit,
      s = Math.sin;
    this.body.position.y = 0.205 + k * 0.008 * Math.abs(s(f)) + run * 0.02 * s(f) - S * 0.028;
    this.body.rotation.x = -S * 0.62 + run * 0.12 * s(f + 1);
    this.head.position.set(0, 0.27 + S * 0.028 + k * 0.008 * s(f * 2) - this.sniff * 0.16, 0.15 - S * 0.03 + this.sniff * 0.05);
    this.head.rotation.set(
      -0.05 + 0.05 * s(this.t * 1.4) - this.bark * 0.5 + this.sniff * (0.75 + 0.06 * s(this.t * 19)),
      0.12 * s(this.t * 0.6) * (1 - this.sniff),
      0.05 * s(this.t * 0.9),
    );
    this.tail.rotation.set(-0.2 - run * 0.5, 0, 0.55 * this.wag * s(this.t * 13));
    this.tail.position.y = 0.245 - S * 0.09;
    this.legs.forEach(([a, b], i) => {
      const fr = i < 2,
        q = f + (run > 0.5 ? (fr ? 0 : PI * 0.8) + (i % 2) * 0.5 : i === 0 || i === 3 ? 0 : PI);
      a.rotation.x = -0.62 * k * s(q) * (1 + 0.5 * run) + (fr ? S * 0.0 : -S * 1.35);
      b.rotation.x = k * 0.8 * Math.max(0, Math.cos(q)) + (fr ? 0 : S * 1.15);
      a.position.y = 0.19 - (fr ? -S * 0.012 : S * 0.115);
    });
    this.ears.forEach((e, i) => (e.rotation.x = 0.1 + 0.12 * s(f * 1) * k + this.bark * 0.3 + 0.05 * s(this.t * 2 + i)));
  }
}

// The children. They sit, cut paper leaves, look at the lake; when the bell rings they are all in the corridor, and when it rings again
// nobody is. And they look at you until you look at them.
import * as THREE from 'three';
import { Actor } from '../../actors/actor';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { clamp, PI, rng } from '../../core/util';
import { din } from './own';
import { type Ctx, FOUR_PLAN, FOUR_SEATS, SIX_PLAN, SIX_SEATS } from './plan';
import { FOUR, type Pupil, SIX } from './pupils';
export type Room = 'six' | 'four';
type Pose = 'lap' | 'write' | 'chin' | 'fold' | 'doze' | 'cut';
export interface Spot {
  x: number;
  z: number;
  yaw: number;
  /** stand: on both feet; talk: with whoever stands near by; reach: hands in a locker or on a hook; kneel: a shoelace; sit: on the bench */
  do?: 'stand' | 'talk' | 'reach' | 'kneel' | 'sit';
  /** eyes rest here: x, y, z */
  look?: [number, number, number];
}
export interface Kid {
  a: Actor;
  p: Pupil;
  room: Room;
  /** place in the room, from 0 (mark six-1, four-1) */
  i: number;
  pose: Pose;
  spot: Spot;
  /** seconds until something else is more interesting */
  t: number;
  /** does not look away */
  brave: boolean;
  /** seconds before getting up, and what is left of the way */
  wait: number;
  way: THREE.Vector3[] | null;
  out: boolean;
  /** the class is complete: they may be seen */
  ready: boolean;
  /** is drawn, and moves */
  on: boolean;
}
const S = (x: number, z: number, yaw: number, d: Spot['do'] = 'stand', look?: Spot['look']): Spot => ({ x, z, yaw, do: d, look }),
  N = PI;
/** where they are between lessons. The middle of the corridor stays free, and so does the place at Toby's hook */
const SPOTS: Record<Room, Spot[]> = {
  six: [
    S(-16.7, -2.36, N, 'reach'),
    S(-15.5, -2.36, N, 'reach'),
    S(-14.0, -2.36, N, 'reach'),
    S(-12.8, -2.36, N, 'reach'),
    S(-14.75, -0.62, 1.2, 'talk'),
    S(-14.05, -0.55, -1.3, 'talk'),
    S(-14.4, -1.02, 0, 'talk'),
    S(-11.45, -0.42, 2.0, 'talk'),
    S(-10.9, -0.7, -1.1, 'talk'),
    S(-6.75, -0.66, 0, 'stand', [-6.4, 1.6, 0]),
    S(-5.6, -0.7, 0, 'stand', [-5.9, 1.3, 0]),
    S(-4.75, -2.5, N, 'stand', [-4.5, 1.1, -3.5]),
    S(-3.3, -2.5, N, 'stand', [-3.7, 1.5, -3.5]),
    S(-17.4, -1.15, -PI / 2, 'stand', [-22, 1.2, -1.6]),
    S(-8.45, -0.5, -1.4, 'talk'),
    S(-9.1, -0.62, 1.4, 'talk'),
    S(-12.45, -0.62, 0.5, 'kneel'),
  ],
  four: [
    S(2.2, -1.02, 0, 'reach'),
    S(1.55, -1.02, 0, 'reach'),
    S(0.8, -1.02, 0, 'reach'),
    S(0.05, -1.05, 0, 'reach'),
    S(-2.35, -1.02, 0, 'reach'),
    S(-2.95, -1.02, 0, 'reach'),
    S(-3.55, -1.02, 0, 'reach'),
    S(4.3, -0.5, -PI / 2),
    S(4.8, -0.5, -PI / 2),
    S(5.3, -0.52, -PI / 2),
    S(5.85, -0.5, -PI / 2),
    S(0.15, -2.72, N, 'stand', [0.3, 1.0, -3.6]),
    S(0.75, -2.6, -2.5, 'stand', [0.2, 1.1, -2.8]),
    S(8.5, -0.3, N, 'sit'),
    S(9.0, -0.3, N, 'sit'),
    S(7.9, -2.86, N, 'stand', [7.2, 1.5, -5]),
    S(8.45, -2.86, N, 'stand', [7.1, 1.6, -5]),
    S(11.2, -0.75, PI / 2, 'stand', [24, 1, 2]),
    S(11.45, -1.35, PI / 2, 'stand', [24, 1, 4]),
  ],
};
const v = new THREE.Vector3(),
  u = new THREE.Vector3();
export class Kids {
  all: Kid[] = [];
  private full: Partial<Record<Room, boolean>> = {};
  /** 'lesson': in their rooms; 'break': in the corridor */
  now: 'lesson' | 'break' = 'lesson';
  /** seconds since the last bell */
  since = 1e3;
  /** the children look at whoever is played, and away again */
  shy = true;
  /** called with 'lesson' or 'break' when the last of them has arrived */
  onSettled: ((n: Kids['now']) => void) | null = null;
  /** what they sound like when they are let out */
  private din: ReturnType<typeof din> | null = null;
  private jobs: { room: Room; left: number[]; made: Kid[]; done: (() => void)[] }[] = [];
  private r = rng(77);
  private moving = 0;
  constructor(
    public c: Ctx,
    /** what they look at in front: the screen, or the teacher */ private front: Record<Room, THREE.Vector3>,
  ) {
    c.w.ups.push((dt, t) => this.tick(dt, t));
  }
  /** bring in a class, one child a frame. Resolves when all of them sit. `now`: all of them at once */
  fill(room: Room, now = false): Promise<void> {
    if (this.full[room]) return Promise.resolve();
    let j = this.jobs.find((q) => q.room === room);
    if (!j) {
      const plan = room === 'six' ? SIX_PLAN : FOUR_PLAN,
        list = room === 'six' ? SIX : FOUR;
      this.jobs.push((j = { room, left: plan.map((_, i) => i).filter((i) => list[plan[i]]?.look), made: [], done: [] }));
    }
    const k = j;
    if (now) while (this.jobs.includes(k)) this.next(k);
    return this.jobs.includes(k) ? new Promise((r) => k.done.push(r)) : Promise.resolve();
  }
  get(id: string) {
    return this.all.find((k) => k.p.id === id);
  }
  in(room: Room) {
    return this.all.filter((k) => k.room === room);
  }
  private next(j: Kids['jobs'][0]) {
    const { room } = j,
      i = j.left.shift();
    if (i !== undefined) {
      const six = room === 'six',
        p = (six ? SIX : FOUR)[(six ? SIX_PLAN : FOUR_PLAN)[i]],
        a = new Actor(p.id, p.look!).add(this.c.w),
        n = j.made.length;
      a.root.visible = false;
      a.ground = false;
      const poses: Pose[] = six
        ? this.c.mon
          ? ['write', 'chin', 'lap', 'write', 'fold']
          : ['lap', 'chin', 'fold', 'lap', 'chin']
        : this.c.mon
          ? ['write', 'lap', 'write', 'chin']
          : ['cut', 'cut', 'write', 'lap'];
      const k: Kid = {
        a,
        p,
        room,
        i,
        pose: p.id === 'k-dean' && !this.c.mon ? 'doze' : poses[(i * 3 + n) % poses.length],
        spot: SPOTS[room][n % SPOTS[room].length],
        t: this.r() * 3,
        brave: p.id === 'k-missy' || p.id === 'k-krista',
        wait: 0,
        way: null,
        out: false,
        ready: false,
        on: false,
      };
      /* whoever cannot be seen keeps still */
      const up = a.update.bind(a);
      a.update = (dt: number, d?: boolean) => {
        if (k.on || a.path.length) up(dt, d);
      };
      j.made.push(k);
      this.all.push(k);
      return;
    }
    this.jobs.splice(this.jobs.indexOf(j), 1);
    this.full[room] = true;
    for (const k of j.made) {
      k.ready = true;
      this.now === 'break' ? this.stand(k) : this.sit(k);
    }
    this.see();
    for (const f of j.done) f();
  }
  seat(k: Kid) {
    return (k.room === 'six' ? SIX_SEATS : FOUR_SEATS)[k.i];
  }
  /** on the chair, at once */
  sit(k: Kid) {
    const [x, z] = this.seat(k),
      six = k.room === 'six',
      a = k.a,
      d = six ? -1 : 1;
    a.put(x, 0, z, (six ? -PI / 2 : PI / 2) + 0.06 * Math.sin(k.i * 7));
    a.busy(k.pose === 'write' ? 'write' : k.pose === 'lap' ? 'sit' : null);
    a.an.mode = k.pose === 'doze' ? 'doze' : 'sit';
    a.an.seat = six ? 0.475 : 0.41;
    a.an.lean = k.i % 2 ? 1 : -1;
    a.an.reach = {};
    a.an.gesture = '';
    a.expr(k.pose === 'doze' ? 'neutral' : 'neutral');
    k.out = false;
    k.way = null;
    k.wait = 0;
    /* hands: on the table, under the chin, or in the lap */
    const T = six ? 0.735 : 0.6,
      H = (n: 'L' | 'R', f: number, s: number, y = T) => (a.an.reach[n] = new THREE.Vector3(x + d * f, y, z + (n === 'L' ? -1 : 1) * d * s));
    if (k.pose === 'cut') {
      H('L', 0.34, 0.12);
      H('R', 0.33, 0.1);
    } else if (k.pose === 'chin') {
      const h = a.look.h || 1.4;
      H('R', 0.13, 0.05, (six ? 0.475 : 0.41) + h * 0.315);
      H('L', 0.28, 0.12);
    } else if (k.pose === 'fold') {
      H('L', 0.3, 0.02);
      H('R', 0.27, -0.03, T + 0.02);
    }
  }
  /** at the place in the corridor, at once */
  stand(k: Kid) {
    const s = k.spot,
      a = k.a;
    a.put(s.x, 0, s.z, s.yaw);
    this.arrive(k);
  }
  private arrive(k: Kid) {
    const s = k.spot,
      a = k.a;
    a.busy(s.do === 'talk' ? 'talk' : s.do === 'stand' ? 'stand' : s.do === 'sit' ? 'sit' : null);
    a.an.mode = s.do === 'sit' ? 'sit' : s.do === 'kneel' ? 'kneel' : 'loco';
    a.an.seat = 0.47;
    a.an.reach = {};
    a.face(s.yaw);
    if (s.do === 'reach') {
      const f = Math.cos(s.yaw),
        h = a.look.h || 1.35;
      a.an.reach.R = new THREE.Vector3(s.x + 0.1 * f, h * (0.72 + 0.1 * Math.sin(k.i * 5)), s.z + 0.36 * f);
      if (k.i % 2) a.an.reach.L = new THREE.Vector3(s.x - 0.12 * f, h * 0.66, s.z + 0.34 * f);
    }
    k.out = true;
    k.way = null;
    if (k.room === 'six' && s.do === 'reach') this.locker(s)?.open();
  }
  /** the one a child stands at */
  private locker(s: Spot) {
    const n = 14 + Math.round((s.x + 17.35) / 0.3);
    return this.c.w.obj.lockers?.[n];
  }
  /** the way from the chair to the door and out */
  private route(k: Kid): THREE.Vector3[] {
    const [x, z] = this.seat(k),
      s = k.spot,
      P = (...l: number[][]) => l.map(([a, b]) => new THREE.Vector3(a, 0, b)),
      j = ((k.i * 37) % 10) / 40 - 0.12;
    if (k.room === 'six') {
      const a = z > 4 ? 6.1 : 2.1;
      return P([x + 0.12, a + j], [-9.6 + j, a + j], [-9.7, 0.9], [-9.8, -0.45], [clamp(s.x, -9.8 - 1, -9.8 + 1), -1.45 + j * 2], [s.x, s.z]);
    }
    const a = z < 2.4 ? 1.42 : z < 4 ? 3.6 : z < 5.6 ? 4.7 : 6.62,
      p = P([x - 0.1, a + j * 0.4]);
    if (a > 5) p.push(...P([2.0, 6.6 + j * 0.4], [2.35, 4.2]));
    else if (a > 2) p.push(...P([2.5 + j, a + j * 0.4]));
    p.push(...P([3.2, 1.2], [3.3, -0.45], [clamp(s.x, 2.3, 4.3), -1.4 + j * 2], [s.x, s.z]));
    return p;
  }
  /**
   * The bell. 'break': they get up and go out; 'lesson': they go back and sit down. `snap`: no walking, they are simply there.
   * Without a word it is the other one than now.
   */
  bell(to: Kids['now'] = this.now === 'lesson' ? 'break' : 'lesson', o: { snap?: boolean; quiet?: boolean } = {}) {
    if (!o.quiet) A.sfx('schoolbell');
    this.now = to;
    this.since = 0;
    if (to === 'break') this.din ??= din(this.c.w, 'crowd', 1.35);
    if (o.snap) {
      for (const k of this.all) {
        to === 'break' ? this.stand(k) : this.sit(k);
        if (to === 'lesson' && k.room === 'six' && k.spot.do === 'reach' && k.spot.x < -13) this.locker(k.spot)?.close();
      }
      this.see();
      return;
    }
    for (const room of ['six', 'four'] as const) {
      const door = room === 'six' ? -9.8 : 3.3,
        l = this.in(room);
      if (to === 'break')
        l.sort((a, b) => Math.abs(this.seat(a)[0] - door) - Math.abs(this.seat(b)[0] - door)).forEach((k, n) => {
          k.wait = 0.5 + n * 0.5 + this.r() * 0.3 + (k.pose === 'doze' ? 6 : 0);
          k.way = this.route(k);
        });
      else
        l.sort((a, b) => Math.abs(a.spot.x - door) - Math.abs(b.spot.x - door)).forEach((k, n) => {
          /* one of them always forgets to close it */
          if (room === 'six' && k.spot.do === 'reach' && k.spot.x < -13) this.locker(k.spot)?.close();
          k.wait = 0.8 + n * 0.36 + this.r() * 0.5;
          const p = this.route(k).slice(0, -1).reverse();
          const [x, z] = this.seat(k);
          p.push(new THREE.Vector3(x, 0, z));
          k.way = p;
        });
      this.moving += l.length;
    }
    this.see();
  }
  /** who is drawn (the level asks once a frame, when it knows which rooms are) */
  see() {
    const w = this.c.areas,
      cor = w.corridor?.some((a) => a.g.visible) ?? true;
    for (const k of this.all) {
      const on = k.ready && (k.a.pos.z > 0.05 ? !!w[k.room]?.[0].g.visible : cor);
      if (on === k.on) continue;
      k.a.root.visible = k.on = on;
      /* a cut of the camera may show them in this very frame */
      if (on) k.a.an.update(0.05, k.a.root);
    }
  }
  private tick(dt: number, t: number) {
    this.since += dt;
    if (this.din) {
      const n = this.c.w.here?.n,
        out = this.now === 'break' ? Math.min(1, this.since / 9) : Math.max(0, 1 - this.since / 12);
      this.din.vol(out * (n === 'corridor' ? 0.42 : n === 'porch' ? 0.25 : n === 'yard' || n === 'walk' ? 0.06 : 0.14), 0.5);
    }
    if (this.jobs.length) this.next(this.jobs[0]);
    let left = 0;
    for (const k of this.all) {
      if (!k.way) continue;
      left++;
      if (k.wait > 0) {
        k.wait -= dt;
        continue;
      }
      const a = k.a;
      if (!a.path.length && k.wait > -50) {
        a.busy(null);
        a.an.mode = 'loco';
        a.an.reach = {};
        a.lookAt(null);
        a.walk(k.way, 1.35 + ((k.i * 13) % 7) * 0.07, false);
        k.wait = -99;
      } else if (!a.path.length) this.now === 'break' ? this.arrive(k) : this.sit(k);
    }
    if (this.moving && !left) {
      this.moving = 0;
      this.onSettled?.(this.now);
    }
    if (!this.all.length) return;
    this.mind(dt, t);
  }
  // ---- what goes on in them
  private mind(dt: number, t: number) {
    const P = E.player?.a,
      cam = E.cam;
    cam.getWorldDirection(u);
    for (const k of this.all) {
      if (!k.on || k.wait === -99) continue;
      const a = k.a;
      k.t -= dt;
      /* scissors */
      if (!k.out && a.an.reach.R && k.pose === 'cut') {
        const [x, z] = this.seat(k),
          d = k.room === 'six' ? -1 : 1,
          q = t * 5 + k.i,
          on = Math.sin(t * 0.5 + k.i * 2) > -0.35 ? 1 : 0;
        a.an.reach.R.x = x + d * (0.33 + 0.012 * Math.sin(q) * on);
        a.an.reach.R.z = z + d * (0.1 - 0.05 * Math.sin(t * 0.4 + k.i) + 0.01 * Math.cos(q * 1.3) * on);
      }
      if (k.pose === 'doze' && !k.out) continue;
      /* they look at you until you look at them */
      if (this.shy && P && P !== a) {
        a.headPos(v);
        const dx = v.x - P.pos.x,
          dz = v.z - P.pos.z,
          D = Math.hypot(dx, dz);
        if (D < (k.out ? 3.6 : 4.6) && P.an.mode !== 'sit') {
          const facing = (Math.sin(P.yaw) * dx + Math.cos(P.yaw) * dz) / D > 0.8,
            seen = facing || v.sub(cam.position).normalize().dot(u) > 0.985;
          if (seen && !k.brave) {
            if (a.lookTgt === P) {
              a.lookAt(this.down(k));
              a.expr('sad');
              k.t = 2.4;
            }
          } else if (k.t < 1.4 && a.lookTgt !== P) {
            a.lookAt(P);
            a.expr(k.brave ? 'happy' : 'neutral');
            k.t = 3 + (k.i % 4);
          }
        }
      }
      if (k.t > 0) continue;
      k.t = 1.8 + this.r() * 4.5;
      a.expr('neutral');
      if (k.out && k.spot.do === 'talk') {
        a.lookAt(null);
        continue;
      }
      if (k.out) {
        a.lookAt(k.spot.look ? new THREE.Vector3(...k.spot.look) : this.r() < 0.55 ? this.mate(k) : this.down(k));
        continue;
      }
      const q = this.r();
      if (k.room === 'six')
        a.lookAt(q < 0.62 ? this.front.six : q < 0.74 ? this.down(k) : q < 0.86 ? this.mate(k) : q < 0.93 ? this.window(k) : this.gone(k));
      else a.lookAt(q < 0.42 ? this.down(k) : q < 0.68 ? this.front.four : q < 0.82 ? this.mate(k) : q < 0.9 ? this.window(k) : this.gone(k));
    }
  }
  private down(k: Kid) {
    const p = k.a.pos,
      y = k.a.yaw;
    return new THREE.Vector3(p.x + Math.sin(y) * 0.55, k.out ? 0.3 : 0.55, p.z + Math.cos(y) * 0.55);
  }
  /** the nearest other one */
  private mate(k: Kid): Actor | null {
    let b: Actor | null = null,
      d = 2.2;
    for (const o of this.all) {
      if (o === k || o.room !== k.room) continue;
      const q = o.a.pos.distanceTo(k.a.pos);
      if (q < d && this.r() < 0.7) {
        d = q;
        b = o.a;
      }
    }
    return b;
  }
  private window(k: Kid) {
    return new THREE.Vector3(k.a.pos.x + (k.room === 'six' ? -2 : 1.5), 1.3, 8.5);
  }
  /** a chair with nobody on it */
  private gone(k: Kid) {
    const s = k.room === 'six' ? SIX_SEATS[10] : FOUR_SEATS[7];
    return new THREE.Vector3(s[0], this.c.mon ? 1.0 : 0.75, s[1]);
  }
}

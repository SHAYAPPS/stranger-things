// Faces that move: what a feeling does to brows, lids, cheeks and mouth, where the eyes go, and how a mouth speaks.
// The bones that are pulled here are made in head.ts.
import * as THREE from 'three';
import { PI, clamp, damp, lerp, smooth } from '../core/util';
import type { BoneName, Built } from './character';

/** one number for both halves of a face, or [their left, their right] */
type Two = number | [number, number];
/** a feeling. 1 is as far as a face can go */
export interface Row {
  /** inner end of the brow up or down */ bi?: Two;
  /** outer end */ bo?: Two;
  /** brows drawn together */ knit?: number;
  /** upper lid: 1 shut, -1 wide open */ lid?: Two;
  /** lower lid comes up: eyes that smile, or measure */ low?: Two;
  /** corner of the mouth up or down */ up?: Two;
  /** corner of the mouth out (+) or in (-) */ out?: Two;
  /** upper lip lifted off the teeth */ top?: number;
  /** jaw */ open?: number;
  /** lips pressed together */ press?: number;
  /** lower lip pushed out */ push?: number;
  cheek?: Two;
  /** what the head does with it: down (+), aside, tilted */ head?: [number, number, number];
  /** a chin that shakes */ shake?: number;
  /** how much of it is left after three seconds */ stay?: number;
}
const ROWS = {
  neutral: { stay: 1 },
  happy: { bi: 0.15, bo: 0.3, lid: 0.1, low: 0.55, up: [1, 0.88], out: 0.34, top: 0.42, open: 0.15, cheek: 0.95, head: [-0.03, 0, 0.04], stay: 0.74 },
  smirk: {
    bi: [-0.3, 0.15],
    bo: [0.6, -0.05],
    lid: [0.22, 0.12],
    low: [0.32, 0.1],
    up: [0.95, 0.08],
    out: [0.32, -0.05],
    cheek: [0.6, 0],
    head: [-0.02, 0, 0.07],
    stay: 0.85,
  },
  sad: { bi: 0.95, bo: -0.6, lid: 0.24, low: 0.08, up: -0.85, out: -0.1, push: 0.4, head: [0.13, 0, 0.03], stay: 0.95 },
  worried: { bi: 0.85, bo: -0.2, knit: 0.6, lid: -0.1, low: 0.12, up: -0.45, press: 0.3, head: [0.03, 0, 0], stay: 0.9 },
  scared: { bi: 1, bo: 0.4, knit: 0.45, lid: -0.95, low: -0.15, up: -0.45, out: 0.42, open: 0.3, top: 0.12, head: [-0.05, 0, 0], stay: 0.9 },
  angry: { bi: -1, bo: 0.4, knit: 1, lid: 0.1, low: 0.55, up: -0.5, out: 0.12, press: 0.65, head: [0.07, 0, 0], stay: 0.9 },
  surprised: { bi: 0.9, bo: 1, lid: -1, low: -0.25, up: 0.05, out: -0.42, open: 0.52, head: [-0.07, 0, 0], stay: 0.42 },
  still: { lid: 0.16, up: -0.05, stay: 1 },
  asleep: { bi: 0.1, bo: -0.12, lid: 1, up: 0.06, open: 0.07, stay: 1 },
  tender: { bi: 0.42, bo: -0.12, lid: 0.2, low: 0.42, up: 0.5, out: 0.04, cheek: 0.42, head: [0.03, 0, 0.1], stay: 0.85 },
  doubtful: {
    bi: [0.35, -0.6],
    bo: [1, -0.15],
    knit: 0.35,
    lid: [-0.05, 0.3],
    low: [0.1, 0.42],
    up: [-0.05, -0.55],
    out: [-0.1, 0.12],
    press: 0.35,
    head: [0.02, 0.05, -0.12],
    stay: 0.85,
  },
  tears: { bi: 1.05, bo: -0.45, knit: 0.5, lid: 0.12, low: 0.5, up: -0.75, out: 0.1, press: 0.8, push: 0.55, shake: 1, head: [0.08, 0, 0], stay: 1 },
  relieved: { bi: 0.55, bo: 0.1, lid: 0.55, low: 0.2, up: 0.55, out: 0.12, open: 0.17, cheek: 0.4, head: [-0.1, 0, 0.03], stay: 0.6 },
  focused: { bi: -0.4, bo: -0.15, knit: 0.55, lid: 0.24, low: 0.36, up: [-0.05, 0.12], out: -0.12, press: 0.4, head: [0.05, 0, 0.03], stay: 1 },
  proud: { bi: 0.05, bo: 0.55, lid: 0.3, low: 0.18, up: 0.6, out: 0.06, push: 0.3, cheek: 0.42, head: [-0.15, 0, 0], stay: 0.85 },
  /* a smile that never gets as far as the eyes */
  polite: { bi: 0.12, bo: 0.1, lid: -0.05, up: 0.62, out: 0.36, press: 0.15, head: [0.02, 0, 0.03], stay: 0.9 },
  sour: { bi: -0.45, bo: -0.1, knit: 0.6, lid: 0.12, low: 0.6, up: -0.5, top: 0.9, cheek: 0.6, head: [-0.05, 0.08, 0.03], stay: 0.7 },
} satisfies Record<string, Row>;
export type Expr = keyof typeof ROWS;
/** the names of all feelings, for sheets and for the camera */
export const FEELINGS = Object.keys(ROWS) as Expr[];

/** a face in numbers: [left, right] where the halves differ */
class Pull {
  bi = [0, 0];
  bo = [0, 0];
  lid = [0, 0];
  low = [0, 0];
  up = [0, 0];
  out = [0, 0];
  cheek = [0, 0];
  knit = 0;
  top = 0;
  open = 0;
  press = 0;
  push = 0;
  shake = 0;
  head = [0, 0, 0];
}
const TWOS = ['bi', 'bo', 'lid', 'low', 'up', 'out', 'cheek'] as const,
  ONES = ['knit', 'top', 'open', 'press', 'push', 'shake'] as const,
  /** brows are there first, then the eyes, the mouth comes last: when each group sets out, and how fast it is */
  WHEN: Record<string, [number, number]> = {
    bi: [0.05, 17],
    bo: [0.05, 17],
    knit: [0.05, 15],
    lid: [0.09, 16],
    low: [0.12, 13],
    cheek: [0.14, 11],
    up: [0.15, 10],
    out: [0.15, 10],
    top: [0.16, 10],
    open: [0.15, 11],
    press: [0.15, 10],
    push: [0.2, 9],
    shake: [0.4, 4],
  };
const at = (v: Two | undefined, i: number) => (v === undefined ? 0 : typeof v === 'number' ? v : v[i]);
const d3 = new THREE.Vector3(),
  q1 = new THREE.Quaternion(),
  SIDES = [
    ['L', 1],
    ['R', -1],
  ] as const,
  CHAIN = ['spine', 'chest', 'neck', 'head'] as const;
/** a number that follows another like a head follows the eyes: it starts slowly, and it does not overshoot */
class Swing {
  x = 0;
  v = 0;
  to(target: number, k: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.02)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (k * k * (target - this.x) - 2 * k * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}
/** what the rest of the animation knows and a face needs */
export interface Drive {
  expr: Expr;
  /** the mouth, by itself: chewing; words nobody hears */ chew: number;
  murmur: number;
  talk: number;
  /** the mouth of whoever speaks at this moment: open 0 to 1, wide -1 to 1 */ lips: [number, number] | null;
  shut: number;
  /** a feeling caught from somebody else, and how much of it */ echo: [Expr, number] | null;
  blinkT: number;
  mode: string;
  t: number;
  seed: number;
}
export class FaceRig {
  now = new Pull();
  /** in one word: the feeling each group is on its way to, and since when */ private feel: Expr = 'neutral';
  private was: Row = ROWS.neutral;
  private row: Row = ROWS.neutral;
  private since = 9;
  /** 0 to 1: how much the feeling flares up at this moment, on a word that matters */ flare = 0;
  /** the brows go up, whatever the feeling: how far, and for how many seconds */ raise: [number, number] = [0, 0];
  private lift = 0;
  private ek = 0;
  private er: Row = ROWS.neutral;
  private blink = 0;
  private closing = 0;
  private again = 0;
  /** how far the eyes are turned: [yaw, pitch] for each of them, in the head */ readonly eye = [
    [0, 0],
    [0, 0],
  ];
  private from = [
    [0, 0],
    [0, 0],
  ];
  private jump = 1;
  private last = new THREE.Vector3(0, 0, 1e3);
  private yaw = new Swing();
  private pit = new Swing();
  private twist = new Swing();
  private held = 0;
  private fix = [0, 0, 0];
  private roam = [0, 0, 0];
  /** the head in the space of the body: where, and which way */ readonly hp = new THREE.Vector3();
  readonly hq = new THREE.Quaternion();
  private hy = 0;
  private hx = 0;
  /** look away for a moment: how far to the side, how far down, for how many seconds */ aside: [number, number, number] | null = null;
  /** the resting face */ private rest: Row;
  constructor(private B: Built) {
    this.rest = B.shape.rest;
  }
  /** the same feeling once more, from the top: somebody opens their mouth again */
  fresh() {
    this.since = Math.min(this.since, 0.28);
  }
  private walk() {
    const B = this.B.bones;
    this.hp.copy(B.hips.position);
    this.hq.copy(B.hips.quaternion);
    for (const n of CHAIN) {
      this.hp.add(d3.copy(B[n].position).applyQuaternion(this.hq));
      this.hq.multiply(B[n].quaternion);
    }
  }
  /** turns chest, neck and head towards something, and the eyes before them. `to` is in the space of the body; `k` how much of it the head does; `born` they have been here all along */
  look(to: THREE.Vector3 | null, k: number, dt: number, d: Drive, born: boolean) {
    const B = this.B.bones,
      J = this.B.J,
      up = J.eyeL.y - J.head.y,
      fw = J.eyeL.z - J.head.z;
    this.walk();
    /* nobody to look at: the eyes find something by themselves, near where the face is turned */
    let yaw = 0,
      pit = 0;
    const R = this.roam;
    if (to) {
      d3.set(0, up, fw).applyQuaternion(this.hq).add(this.hp).subVectors(to, d3).applyQuaternion(q1.copy(this.hq).invert());
      yaw = Math.atan2(d3.x, d3.z);
      pit = -Math.atan2(d3.y, Math.hypot(d3.x, d3.z));
      /* what is behind somebody is not looked at */
      if (Math.abs(yaw) > 2.3) ((yaw = 0), (pit = 0), (k = 0));
    } else if ((R[2] -= dt) < 0) {
      const far = Math.random() < 0.22;
      R[0] = (Math.random() - 0.5) * (far ? 0.9 : 0.34);
      R[1] = (Math.random() - 0.35) * (far ? 0.24 : 0.14);
      R[2] = (far ? 0.7 : 1.4) + Math.random() * 2.6;
      this.begin(Math.abs(R[0]) > 0.3 ? 0.4 : 0.12, d);
    }
    const seen = to ? this.last.distanceTo(to) : this.last.z < 900 ? 9 : 0;
    if (seen > 0.22) this.begin(Math.abs(yaw - this.yaw.x) > 0.3 ? 0.55 : 0.1, d);
    if (to) this.last.copy(to);
    else this.last.set(0, 0, 1e3);
    this.held += dt;
    /* the first fifteen degrees are for the eyes alone. Whoever goes on looking lets the head come after them, little by little */
    const slack = to ? lerp(0.24, 0.05, smooth(0.6, 2.8, this.held)) : 1,
      y0 = to ? yaw : R[0] * 0.5,
      p0 = to ? pit : R[1] * 0.4,
      wait = this.held < 0.09 && !born,
      hy = wait ? this.hy : (this.hy = clamp(Math.sign(y0) * Math.max(0, Math.abs(y0) - slack), -1.22, 1.22) * k),
      hx = wait ? this.hx : (this.hx = clamp(Math.sign(p0) * Math.max(0, Math.abs(p0) - slack * 0.7), -0.55, 0.92) * 0.85 * k),
      quick = d.expr === 'scared' || d.expr === 'surprised' ? 15 : d.expr === 'sad' || d.expr === 'still' ? 7.5 : 10;
    if (born) ((this.yaw.x = hy), (this.pit.x = hx), (this.twist.x = hy * 0.2), (this.yaw.v = this.pit.v = this.twist.v = 0));
    const c = this.twist.to(Math.sign(hy) * Math.max(0, Math.abs(hy) - 0.3) * lerp(0.26, 0.44, smooth(0.7, 1.2, Math.abs(hy))), 4, dt),
      y = this.yaw.to(hy, quick, dt) - c,
      x = this.pit.to(hx, quick, dt),
      H = this.now.head;
    B.chest.rotation.y += c;
    B.neck.rotation.y += y * 0.42;
    B.neck.rotation.x += x * 0.42 + H[0] * 0.55;
    B.head.rotation.y += y * 0.58 + H[1];
    B.head.rotation.x += x * 0.58 + H[0] * 0.45;
    /* whoever turns the head far lets it drop a little to that side */
    B.head.rotation.z += -y * 0.07 + H[2];
    // the eyes take what is left over, each from where it is
    this.walk();
    q1.copy(this.hq).invert();
    this.jump = Math.min(1, this.jump + dt / 0.075);
    const s = born ? 1 : smooth(0, 1, this.jump),
      F = this.fix;
    if ((F[2] -= dt) < 0) {
      const w = d.expr === 'still' ? 0.15 : 1;
      F[0] = (Math.random() - 0.5) * 0.06 * w;
      F[1] = (Math.random() - 0.5) * 0.042 * w;
      F[2] = 0.35 + Math.random() * 1.3;
    }
    const A = this.aside;
    if (A && (A[2] -= dt) < 0) {
      this.aside = null;
      this.begin(0.3, d);
    }
    SIDES.forEach(([n], i) => {
      const e = this.eye[i],
        J1 = J[`eye${n}` as BoneName];
      let ey: number, ex: number;
      if (this.aside) {
        ey = this.aside[0];
        ex = this.aside[1];
      } else if (to) {
        d3.set(J1.x, up, fw).applyQuaternion(this.hq).add(this.hp).subVectors(to, d3).applyQuaternion(q1);
        const z = Math.max(0.22, d3.z);
        ey = Math.atan2(d3.x, d3.z < 0 ? d3.z : z);
        ex = -Math.atan2(d3.y, Math.hypot(d3.x, z));
      } else {
        ey = R[0] - y;
        ex = R[1];
      }
      ey = clamp(ey + F[0], -0.62, 0.62);
      ex = clamp(ex + F[1], -0.42, 0.5);
      e[0] = lerp(this.from[i][0], ey, s);
      e[1] = lerp(this.from[i][1], ex, s);
      B[`eye${n}` as BoneName].rotation.set(e[1], e[0], 0);
    });
  }
  /** the eyes set out for something new. `p`: how likely it is that they blink on the way */
  private begin(p: number, d: Drive) {
    this.from = this.eye.map((e) => [...e]);
    this.jump = 0;
    this.held = 0;
    if (Math.random() < p && d.blinkT < 50 && d.expr !== 'still') this.wink();
  }
  wink() {
    if (!this.closing && this.blink <= 0) this.closing = 1;
  }
  tick(dt: number, d: Drive, born: boolean) {
    const N = this.now,
      B = this.B.bones,
      J = this.B.J,
      hh = this.B.hh,
      put = (n: BoneName, x: number, y: number, z: number) =>
        B[n].position.set(J[n].x - J.head.x + x * hh, J[n].y - J.head.y + y * hh, J[n].z - J.head.z + z * hh);
    if (d.expr !== this.feel) {
      this.feel = d.expr;
      this.was = this.row;
      this.row = ROWS[d.expr] || ROWS.neutral;
      this.since = 0;
      if (Math.random() < 0.35 && d.blinkT < 50) this.wink();
    }
    this.since += dt;
    this.flare = Math.max(0, this.flare - dt * 4.5);
    this.raise[1] -= dt;
    const T = this.since,
      stay = this.row.stay ?? 0.85,
      /* it comes a little too strong, then it settles, then it wears off */
      amp = (T < 0.9 ? lerp(1.14, 1, smooth(0.25, 0.9, T)) : lerp(1, stay, smooth(1.4, 4.2, T))) + this.flare * 0.3,
      strong = this.feel === 'neutral' ? 1 : 0.35,
      slow = Math.sin(d.t * 0.61 + d.seed * 40) * Math.sin(d.t * 0.37 + d.seed * 9),
      /* whoever has a feeling of their own does not catch anybody else's */
      ek = (this.ek = damp(this.ek, d.echo && this.feel === 'neutral' ? d.echo[1] : 0, 3.5, dt)),
      er = d.echo ? (this.er = ROWS[d.echo[0]]) : this.er,
      up = (this.lift = damp(this.lift, this.raise[1] > 0 ? this.raise[0] : 0, 11, dt)),
      go = (key: string, now: number, i: number) => {
        const [late, rate] = WHEN[key],
          row = T < late && !born ? this.was : this.row,
          want =
            at((row as any)[key], i) * (row === this.row ? amp : 1) +
            at((this.rest as any)[key], i) * strong +
            at((er as any)[key], i) * ek +
            (key === 'bo' ? up : key === 'bi' ? up * 0.8 : key === 'lid' ? -up * 0.25 : 0);
        return born ? want : lerp(now, want, 1 - Math.exp(-rate * dt));
      };
    for (const n of TWOS) for (let i = 0; i < 2; i++) N[n][i] = go(n, N[n][i], i);
    for (const n of ONES) N[n] = go(n, N[n], 0);
    for (let i = 0; i < 3; i++) N.head[i] = born ? at(this.row.head as any, i) : damp(N.head[i], (this.row.head?.[i] ?? 0) * amp, 5, dt);
    // lids that shut by themselves
    d.blinkT -= dt;
    if (d.blinkT < 0) {
      this.closing = 1;
      const m = d.expr;
      d.blinkT = m === 'still' ? 9 + Math.random() * 5 : m === 'scared' || m === 'tears' ? 0.8 + Math.random() * 2 : 1.8 + Math.random() * 4.4;
      this.again = Math.random() < 0.13 ? 0.2 : 0;
    }
    if (this.closing) {
      this.blink = Math.min(1, this.blink + dt / 0.065);
      if (this.blink >= 1) this.closing = 0;
    } else {
      this.blink = Math.max(0, this.blink - dt / 0.15);
      if (this.again > 0 && (this.again -= dt) <= 0) this.closing = 1;
    }
    const bl = smooth(0, 1, this.blink),
      shut = clamp(d.shut + (d.mode === 'lie' && d.expr === 'neutral' ? 1 : 0)),
      C = this.B.shape.lids;
    SIDES.forEach(([n, k], i) => {
      const bi = N.bi[i] * 0.056 + slow * 0.003,
        bo = N.bo[i] * 0.05 + slow * 0.003,
        y = Math.max((bi + bo) / 2, -0.036),
        br = B[`brow${n}` as BoneName];
      put(`brow${n}` as BoneName, -k * N.knit * 0.022, y, y < 0 ? -y * 0.2 : -y * 0.12);
      br.rotation.z = k * clamp((bo - bi) / 0.165, -0.62, 0.62);
      /* the lid goes along with the eye: down when it looks down */
      const e = this.eye[i][1],
        low = clamp(N.low[i], -0.4, 1),
        gap = C - low * 0.24,
        l = clamp(N.lid[i], -1, 1),
        r = (l > 0 ? l * gap : l * 0.36) + (e > 0 ? e * 0.72 : e * 0.6);
      B[`lid${n}` as BoneName].rotation.x = clamp(lerp(Math.min(r, gap), gap, Math.max(bl, shut)), -0.6, gap);
      B[`ll${n}` as BoneName].rotation.x = -low * 0.24 + (e > 0 ? e * 0.22 : 0);
      const c = clamp(N.cheek[i], 0, 1.2);
      put(`ck${n}` as BoneName, k * c * 0.006, c * 0.022, c * 0.017);
    });
    // the mouth
    let o = clamp(N.open) * 0.34,
      w = 0;
    if (d.lips) {
      o = Math.max(o * 0.4, d.lips[0] * 0.24);
      w = d.lips[1];
    } else if (d.talk > 0 || d.murmur > 0) {
      const q = Math.max(d.talk, d.murmur * 0.7),
        a = d.t * 1.02 + d.seed * 9;
      o = Math.max(o * 0.4, q * 0.17 * Math.abs(Math.sin(a * 9.1) * Math.sin(a * 5.6 + 1)) * (0.6 + 0.4 * Math.sin(a * 2.1)));
      w = q * 0.7 * Math.sin(a * 5.3);
    }
    o += d.chew * 0.16;
    const shiver = N.shake * 0.0035 * Math.sin(d.t * 41) * (0.6 + 0.4 * Math.sin(d.t * 3.1)),
      cs = Math.cos(o),
      sn = Math.sin(o),
      ry = J.mD.y - J.jaw.y,
      rz = J.mD.z - J.jaw.z;
    B.jaw.rotation.x = o;
    put('jaw', 0, N.press * 0.004 + shiver, N.push * 0.006);
    let corner = 0,
      wide = 0;
    SIDES.forEach(([n, k], i) => {
      const up = N.up[i] * (d.lips ? 0.8 : 1) + slow * 0.05,
        out = clamp(N.out[i] + (w > 0 ? w * 0.45 : w * 0.85), -1.1, 1.1);
      corner += up / 2;
      wide += out / 2;
      put(
        `m${n}` as BoneName,
        k * ((out > 0 ? out * 0.026 : out * 0.036) + Math.max(0, up) * 0.016 - o * 0.03),
        (up > 0 ? up * 0.04 : up * 0.034) - o * 0.062,
        -Math.max(0, up) * 0.013 - Math.max(0, out) * 0.007 + Math.max(0, -out) * 0.014,
      );
    });
    const kiss = Math.max(0, -wide),
      /* lips that are shut press on each other a little, or light comes through */
      touch = 0.0016 * smooth(0.05, 0.01, o);
    put(
      'mU',
      0,
      N.top * 0.02 + Math.max(0, corner) * 0.004 - N.press * 0.006 + o * 0.014 - touch,
      kiss * 0.015 - Math.max(0, corner) * 0.007 - N.press * 0.005,
    );
    put(
      'mD',
      0,
      (ry * cs - rz * sn - ry) / hh + N.press * 0.0095 + N.push * 0.011 + shiver + touch,
      (ry * sn + rz * cs - rz) / hh + kiss * 0.015 + N.push * 0.016 - N.press * 0.006 - Math.max(0, corner) * 0.004,
    );
  }
}
/** the face somebody has when nothing happens. Nobody's is quite straight */
export function restOf(L: { seed?: number; age?: number; rest?: Row }): Row {
  const s = L.seed ?? 7,
    v = (i: number) => {
      const x = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453;
      return (x - Math.floor(x)) * 2 - 1;
    },
    old = smooth(45, 75, L.age ?? 30);
  return {
    bi: [v(1) * 0.14, v(1) * 0.14 + v(2) * 0.06],
    bo: [v(3) * 0.12, v(3) * 0.12 + v(4) * 0.1],
    up: [v(5) * 0.16 - old * 0.16, v(5) * 0.16 + v(6) * 0.1 - old * 0.16],
    lid: v(7) * 0.06 + old * 0.05,
    press: old * 0.2,
    ...L.rest,
  };
}

// Light that has already been on a wall. For every room there is a small map, seen from above, of how much of each lamp gets where:
// round a corner little, behind a shelf hardly any. So a dark room has a dark end, and the warm one lights up the hall outside its door.
// Worked out once when a level opens (a ray from every half meter to every lamp in reach), after that it only follows the switches.
import * as THREE from 'three';
import type { LightDef, World } from '../core/world';
import { U } from './materials';
import { clamp } from '../core/util';
import { walled, type Pane } from './windows';
interface Reach {
  l: LightDef;
  f: number;
  i0: number;
  j0: number;
  w: number;
  h: number;
  a: Float32Array;
  /** the brightness it was drawn with */
  v: number;
}
const CELL = 0.5,
  LIM = 220;
export class Bounce {
  private t: THREE.DataTexture | null = null;
  private px!: Uint8Array;
  private sum!: Float32Array;
  private lamps: Reach[] = [];
  private W = 0;
  private H = 0;
  private F = 1;
  private due = 0;
  /** what the sky's even light is multiplied with where this map does its work. In a house where the lamps are out, the eye gets used to it */
  even = 1;
  private less = 0;
  apply(w: World, panes: Pane[] = []) {
    this.t?.dispose();
    this.t = null;
    this.lamps = [];
    this.even = 1;
    this.less = 0;
    U.uBoB.value.set(0, 1, 0, 0);
    const e = w.env,
      k = e.bounce ?? 1,
      zones = w.zones.filter((z) => z.interior);
    if (k <= 0 || e.deep || (!e.interior && !zones.length)) return;
    const box = (z: number[]) => (l: LightDef) => l.p.x > z[0] - 1 && l.p.x < z[2] + 1 && l.p.z > z[1] - 1 && l.p.z < z[3] + 1;
    const at = e.interior ? w.lights : w.lights.filter((l) => zones.some((z) => box(z.box)(l) && l.p.y > z.y0 && l.p.y < z.y1));
    const o = new THREE.Vector3(),
      d = new THREE.Vector3(),
      ph = w.phys;
    /* only a lamp with walls around it lights a room; the one out in the street has nothing to send its light back */
    const inside = (l: LightDef) => walled(w, o.copy(l.p).setY(Math.min(l.p.y, ph.ground(l.p.x, l.p.z, l.p.y - 0.2, 0) + 1.7))) > 10;
    const L = at.filter((l) => l.bounce !== 0 && l.i > 0 && inside(l));
    /* a window is a lamp as well: the sky comes in through all of it, and where the sun lands the floor glows */
    const still = (p: THREE.Vector3, c: THREE.Color, i: number, r: number) => L.push({ p, c, i, r, on: true, k: 1, v: 1, ph: 0 });
    for (const q of panes) {
      const a = Math.min(q.w * q.h, 4);
      still(q.p.clone().addScaledVector(q.n, 0.35), new THREE.Color(e.hemi.s), 3.2 * a * e.hemi.i, 7);
      if (q.sun > 0.05)
        still(
          q.hit
            .clone()
            .addScaledVector(q.n, -0.1)
            .setY(q.hit.y + 0.7),
          new THREE.Color(e.sun!.c),
          2.2 * a * q.sun * e.sun!.i,
          6,
        );
    }
    if (!L.length) return;
    /* the piece of the world that has lamps in it */
    let x0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (const l of L) {
      const r = Math.min(l.r, 9);
      x0 = Math.min(x0, l.p.x - r);
      x1 = Math.max(x1, l.p.x + r);
      z0 = Math.min(z0, l.p.z - r);
      z1 = Math.max(z1, l.p.z + r);
    }
    const c = Math.max(CELL, (x1 - x0) / LIM, (z1 - z0) / LIM),
      W = (this.W = Math.ceil((x1 - x0) / c)),
      H = (this.H = Math.ceil((z1 - z0) / c)),
      floors = e.floors?.length ? e.floors : this.storeys(L.map((l) => ph.ground(l.p.x, l.p.z, l.p.y - 0.2, 0))),
      F = (this.F = floors.length);
    /* where a wall or a cupboard stands there is no air to be lit */
    const full = floors.map((y) => {
      const s = new Uint8Array(W * H);
      for (const q of ph.cols) {
        if (q.k !== 0 || q.off || q.y0 > y + 1.1 || q.y1 < y + 1.5) continue;
        const ex = Math.abs(q.hw * q.c) + Math.abs(q.hd * q.s),
          ez = Math.abs(q.hw * q.s) + Math.abs(q.hd * q.c);
        for (let j = Math.max(0, Math.floor((q.z - ez - z0) / c)); j <= Math.min(H - 1, (q.z + ez - z0) / c); j++)
          for (let i = Math.max(0, Math.floor((q.x - ex - x0) / c)); i <= Math.min(W - 1, (q.x + ex - x0) / c); i++) {
            const dx = x0 + (i + 0.5) * c - q.x,
              dz = z0 + (j + 0.5) * c - q.z;
            if (Math.abs(dx * q.c - dz * q.s) < q.hw && Math.abs(dx * q.s + dz * q.c) < q.hd) s[j * W + i] = 1;
          }
      }
      return s;
    });
    for (const l of L) {
      let f = 0;
      for (let i = 1; i < F; i++) if (l.p.y > floors[i] + 0.1) f = i;
      const r = Math.min(l.r, 10) * 1.1,
        i0 = clamp(Math.floor((l.p.x - r - x0) / c), 0, W - 1),
        j0 = clamp(Math.floor((l.p.z - r - z0) / c), 0, H - 1),
        w1 = clamp(Math.ceil((l.p.x + r - x0) / c), i0 + 1, W) - i0,
        h1 = clamp(Math.ceil((l.p.z + r - z0) / c), j0 + 1, H) - j0,
        s = full[f];
      let a = new Float32Array(w1 * h1);
      for (let j = 0; j < h1; j++)
        for (let i = 0; i < w1; i++) {
          if (s[(j + j0) * W + i + i0]) continue;
          o.set(x0 + (i + i0 + 0.5) * c, floors[f] + 1.35, z0 + (j + j0 + 0.5) * c);
          d.subVectors(l.p, o);
          const D = d.length(),
            q = Math.min(1, D / r);
          if (q >= 1) continue;
          d.divideScalar(Math.max(D, 1e-3));
          if (D > 0.6 && ph.ray(o, d, D - 0.3) < D - 0.34) continue;
          a[j * w1 + i] = (1 - q * q * q) / (D * D + 2.2);
        }
      /* light finds its way round a corner, but never through the wall */
      for (let n = 0; n < 4; n++) {
        const b = new Float32Array(a.length);
        for (let j = 0; j < h1; j++)
          for (let i = 0; i < w1; i++) {
            const last = n === 3,
              me = s[(j + j0) * W + i + i0];
            if (me && !last) continue;
            let v = me ? 0 : a[j * w1 + i] * 2,
              k = me ? 0 : 2;
            for (let y = -1; y <= 1; y++)
              for (let x = -1; x <= 1; x++) {
                const X = i + x,
                  Y = j + y;
                if ((!x && !y) || X < 0 || Y < 0 || X >= w1 || Y >= h1 || s[(Y + j0) * W + X + i0]) continue;
                v += a[Y * w1 + X];
                k++;
              }
            b[j * w1 + i] = k ? v / k : 0;
          }
        a = b;
      }
      this.lamps.push({ l, f, i0, j0, w: w1, h: h1, a, v: -1 });
    }
    this.sum = new Float32Array(W * H * F * 3);
    this.px = new Uint8Array(W * H * F * 4).fill(255);
    this.t = new THREE.DataTexture(this.px, W, H * F);
    this.t.minFilter = this.t.magFilter = THREE.LinearFilter;
    U.tBo.value = this.t;
    U.uBoA.value.set(x0, z0, 1 / (W * c), 1 / (H * c));
    U.uBoB.value.set(k, F, floors[0], F > 1 ? (floors[F - 1] - floors[0]) / (F - 1) : 1e3);
    if (e.interior) this.less = 0.42 * k;
    this.due = 0;
    this.draw();
  }
  /** the floors that lamps hang over, the lowest first */
  private storeys(y: number[]) {
    const f: number[] = [];
    for (const v of y.sort((a, b) => a - b)) if (!f.length || v - f[f.length - 1] > 1.6) f.push(v);
    return f;
  }
  private draw() {
    const { W, H, F, sum, px } = this;
    sum.fill(0);
    let on = 0,
      all = 0;
    for (const q of this.lamps) {
      const v = (q.v = q.l.on ? q.l.v : Math.min(q.l.v, q.l.k)) * q.l.i * (q.l.bounce ?? 1) * 0.4;
      on += v;
      all += q.l.i * (q.l.bounce ?? 1) * 0.4;
      if (v <= 0) continue;
      const { r, g, b } = q.l.c;
      for (let j = 0; j < q.h; j++)
        for (let i = 0; i < q.w; i++) {
          const a = q.a[j * q.w + i] * v;
          if (!a) continue;
          const k = ((q.f * H + j + q.j0) * W + i + q.i0) * 3;
          sum[k] += a * r;
          sum[k + 1] += a * g;
          sum[k + 2] += a * b;
        }
    }
    this.even = 1 - this.less * clamp((1.7 * on) / Math.max(all, 1e-3), 0, 1);
    for (let i = 0; i < W * H * F; i++) for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.min(255, Math.sqrt(sum[i * 3 + k] / 8) * 255);
    this.t!.needsUpdate = true;
  }
  update(t: number) {
    if (!this.t || t < this.due) return;
    this.due = t + 0.08;
    for (const q of this.lamps)
      if (Math.abs(q.v - q.l.v) > 0.05) {
        this.draw();
        return;
      }
  }
}

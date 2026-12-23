// What people put on that has a life of its own. For now: a scarf. The ring round the neck goes with the chest; its two ends are chains of short pieces that hang, swing,
// trail behind somebody on a bicycle and float under the lake. It is drawn with everybody else (street.ts), so it costs no draw call.
import * as THREE from 'three';
import { KIND, pack, partId, surf, weld, WHITE, type Pack, type Soup } from './body';
import type { Built } from './character';
import type { Walkon } from './street';
import { clamp, lerp, PI, rng, smooth, TAU } from '../core/util';

export interface ScarfLook {
  c?: string;
  /** the stripes near the ends, and the fringe */ c2?: string;
  /** how long the ends are: 1 is down to the belt */ len?: number;
  /** one end is thrown over the left shoulder and hangs down the back */ over?: boolean;
}
/** June's. Her brother gets it if you are quick */
export const SCARF: ScarfLook = { c: '#a5382b', c2: '#e6dac0', len: 1, over: false };
const LINKS = 5,
  BONES = 1 + 2 * LINKS;
type P3 = [number, number, number];
/** cloth made of sheets of points, each hung on the ring (0) or on the pieces of a chain */
class Knit {
  pos: number[] = [];
  col: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  ix: number[] = [];
  /** `f(u, w)`: where it is, how bright, and which bones carry it. u goes round (closed) or across */
  sheet(nu: number, nv: number, closed: boolean, f: (u: number, w: number) => { p: P3; c: THREE.Color; b?: [number, number, number] }) {
    const base = this.pos.length / 3,
      m = closed ? nu : nu + 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i < m; i++) {
        const q = f(i / nu, j / nv),
          b = q.b || [0, 0, 0];
        this.pos.push(...q.p);
        this.col.push(q.c.r, q.c.g, q.c.b);
        this.si.push(b[0], b[1], 0, 0);
        this.sw.push(1 - b[2], b[2], 0, 0);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * m + i,
          b = base + j * m + ((i + 1) % m),
          c = a + m,
          d = b + m;
        this.ix.push(a, c, b, b, c, d);
      }
  }
  soup(): Soup {
    const n = this.pos.length / 3,
      g = new THREE.BufferGeometry(),
      s = surf(0.95, 1.1, 0.9, KIND.plain),
      uv = new Float32Array(n * 2),
      mt = new Uint8Array(n * 4);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    for (let i = 0; i < n; i++) {
      uv[i * 2] = WHITE[0];
      uv[i * 2 + 1] = WHITE[1];
      mt.set(s, i * 4);
    }
    return {
      n,
      pos: new Float32Array(this.pos),
      nor: new Float32Array(g.attributes.normal.array),
      uv,
      col: new Float32Array(this.col),
      mt,
      si: new Uint8Array(this.si),
      sw: new Float32Array(this.sw),
      pt: new Uint8Array(n).fill(partId('scarf')),
      ch: new Uint8Array(n),
      ix: new Uint32Array(this.ix),
    };
  }
}
interface Cut {
  lods: Pack[];
  /** where the two ends begin, seen from between the feet, and how long a piece is */ at: P3[];
  l: number;
}
const cuts = new Map<string, Cut>(),
  v = new THREE.Vector3(),
  w_ = new THREE.Vector3(),
  X = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  Mi = new THREE.Matrix4();
function cut(B: Built, o: Required<ScarfLook>): Cut {
  const [ny, R0] = B.dim.throat,
    H = B.L.h,
    key = [o.c, o.c2, o.len, o.over, H, R0.toFixed(4), ny.toFixed(3)].join(),
    had = cuts.get(key);
  if (had) return had;
  const k = new Knit(),
    c = new THREE.Color(o.c),
    c2 = new THREE.Color(o.c2),
    r = rng(7),
    d = B.dim,
    /* round the neck: `a` 0 in front, + is their left */
    ring = (y: number, R: number, thk: number, tilt: number, ph: number, a0 = -PI, a1 = PI) =>
      k.sheet(a1 - a0 > TAU - 0.01 ? 40 : 26, 9, a1 - a0 > TAU - 0.01, (u, w) => {
        const a = lerp(a0, a1, u),
          e = lerp(-0.9, PI * 1.12, w),
          m = 1 + 0.09 * Math.sin(a * 3 + ph) + 0.07 * Math.sin(w * 14 + a * 2 + ph),
          fore = 0.5 + 0.5 * Math.cos(a),
          q = R + thk * H * Math.sin(e) * m,
          /* it comes out of the knot */
          thin = a1 - a0 > TAU - 0.01 ? 1 : smooth(0, 0.12, u) * 0.4 + 0.6;
        return {
          p: [Math.sin(a) * q, ny + (y - tilt * fore) * H - thk * H * 1.05 * Math.cos(e) * m * thin, Math.cos(a) * q * 0.95 - 0.004 * H],
          c: c.clone().multiplyScalar(0.8 + 0.2 * Math.sin(w * 14 + a * 2 + ph)),
        };
      });
  ring(-0.002, R0 + 0.004 * H, 0.0135, 0.02, 0);
  ring(0.017, R0 - 0.003 * H, 0.0145, 0.009, 2);
  const kx = 0.027 * H,
    ky = ny - 0.031 * H,
    kz = Math.max(d.front(ky), R0 * 0.95 + 0.006 * H) + 0.013 * H,
    knot: P3 = [kx, ky, kz];
  k.sheet(12, 8, true, (u, w) => {
    const a = u * TAU,
      e = (w - 0.5) * PI,
      m = 1 + 0.12 * Math.sin(a * 3 + 1) * Math.cos(e);
    return {
      p: [kx + Math.sin(a) * Math.cos(e) * 0.019 * H * m, ky + Math.sin(e) * 0.0175 * H, kz + Math.cos(a) * Math.cos(e) * 0.0145 * H * m],
      c: c.clone().multiplyScalar(0.78 + 0.2 * Math.sin(a * 3 + w * 4)),
    };
  });
  const at: P3[] = [
    [kx - 0.007 * H, ky, kz],
    [kx + 0.009 * H, ky, kz - 0.004 * H],
  ];
  if (o.over) {
    /* the other end goes round once more and over the shoulder */
    ring(0.026, R0 + 0.006 * H, 0.012, 0.012, 4, 0.3, 2.5);
    const y = ny + 0.018 * H;
    at[1] = [0.045 * H, y, -Math.max(R0 * 0.95 * 0.75, d.back(ny - 0.01 * H) * 0.7) - 0.012 * H];
  }
  const L = 0.205 * H * o.len,
    l = L / LINKS;
  at.forEach((A, n) => {
    const far = n ? 0.9 : 1.06,
      sk = r() * 5;
    k.sheet(12, 22, true, (u, w) => {
      const e = u * TAU,
        end = w > 0.92,
        half = lerp(0.012, 0.0235, smooth(0, 0.28, w)) * H * (end ? 0.96 : 1),
        thick = lerp(0.0085, 0.0062, w) * H * (end ? 0.45 : 1),
        s = Math.sin(e),
        band = (w > 0.7 && w < 0.755) || (w > 0.8 && w < 0.855),
        y = w * L * far,
        g = Math.min(LINKS - 1e-4, (y / l) * 1) - 0.5,
        j = clamp(Math.floor(g), 0, LINKS - 2),
        b = 1 + n * LINKS;
      return {
        /* folded along its length */
        p: [A[0] + s * half, A[1] - y, A[2] + thick * Math.cos(e) + 0.0042 * H * Math.sin(s * 4.6 + sk + w * 2)],
        c: (band ? c2 : c).clone().multiplyScalar((end ? 0.78 + 0.2 * Math.sin(s * 22) : 1) * (0.84 + 0.16 * Math.sin(s * 4.6 + sk))),
        b: [b + j, b + j + 1, smooth(0, 1, clamp(g - j))],
      };
    });
  });
  const s = k.soup(),
    mid = weld(s, 0.03, 1, BONES),
    out = { lods: [pack(s, true), pack(mid, true), pack(weld(mid, 0.06, 2, BONES), true)], at, l };
  cuts.set(key, out);
  return out;
}
interface Chain {
  /** where it begins, in the space of the chest */ at: THREE.Vector3;
  p: THREE.Vector3[];
  q: THREE.Vector3[];
  /** which side of the body it lies on: 1 the front, -1 the back */ side: number;
}
export class Scarf {
  readonly g = new THREE.Group();
  readonly on: Walkon;
  private links: THREE.Object3D[] = [];
  private chains: Chain[];
  private l: number;
  private t = Math.random() * 60;
  private was = new THREE.Vector3(1e6);
  constructor(
    private B: Built,
    o: ScarfLook = {},
  ) {
    const C = cut(B, { ...SCARF, ...o } as Required<ScarfLook>),
      J = B.J.chest;
    this.l = C.l;
    this.g.name = 'scarf';
    const inv = [new THREE.Matrix4().makeTranslation(-J.x, -J.y, -J.z)];
    this.chains = C.at.map((A, n) => {
      for (let i = 0; i < LINKS; i++) {
        const k = new THREE.Object3D();
        k.matrixAutoUpdate = k.matrixWorldAutoUpdate = false;
        this.links.push(k);
        inv.push(new THREE.Matrix4().makeTranslation(-A[0], -(A[1] - i * C.l), -A[2]));
      }
      const at = new THREE.Vector3(A[0] - J.x, A[1] - J.y, A[2] - J.z),
        z = () => Array.from({ length: LINKS + 1 }, () => new THREE.Vector3());
      return { at, p: z(), q: z(), side: n && A[2] < 0 ? -1 : 1 };
    });
    this.on = { root: this.g, bones: [this.g, ...this.links], inv, lods: C.lods, h: 0.4 };
    B.bones.chest.add(this.g);
  }
  /** hangs still again, at once */
  private still() {
    const W = this.g.matrixWorld;
    for (const c of this.chains) {
      c.p.forEach((p, i) => {
        p.copy(v.set(c.at.x, c.at.y - i * this.l, c.at.z + (i ? c.side * 0.05 : 0)).applyMatrix4(W));
        c.q[i].copy(p);
      });
      for (let i = 0; i < 6; i++) this.pull(c, W);
      c.p.forEach((p, i) => c.q[i].copy(p));
    }
  }
  /** the pieces keep their length, do not fold sharply, and lie on the clothes, not in them */
  private pull(c: Chain, W: THREE.Matrix4) {
    const d = this.B.dim,
      J = this.B.J,
      H = this.B.L.h;
    c.p[0].copy(c.at).applyMatrix4(W);
    c.q[0].copy(c.p[0]);
    for (let e = 0; e < 5; e++) {
      for (let i = 1; i <= LINKS; i++) {
        const a = c.p[i - 1],
          b = c.p[i];
        v.subVectors(b, a);
        const k = v.length() || 1e-4,
          x = (k - this.l) / k;
        if (i === 1) b.addScaledVector(v, -x);
        else {
          a.addScaledVector(v, x * 0.5);
          b.addScaledVector(v, -x * 0.5);
        }
      }
      for (let i = 2; i <= LINKS; i++) {
        const k = v.subVectors(c.p[i], c.p[i - 2]).length() || 1e-4;
        if (k < this.l * 1.5) c.p[i].addScaledVector(v, ((this.l * 1.5 - k) / k) * 0.35);
      }
      for (let i = 1; i <= LINKS; i++) {
        const p = c.p[i];
        v.copy(p).applyMatrix4(Mi);
        const y = clamp(v.y + J.chest.y, J.hips.y - 0.12 * H, d.throat[0] - 0.012 * H),
          x = v.x / (d.wide(y) + 0.004 * H);
        if (Math.abs(x) >= 1) continue;
        const z = c.side * (c.side > 0 ? d.front(y) : d.back(y)) * Math.pow(1 - x * x, 0.4) + c.side * 0.0125 * H;
        if ((v.z - z) * c.side >= 0) continue;
        v.z = z;
        v.applyMatrix4(W);
        /* cloth on cloth: it is moved aside, not thrown, and it does not slide for long */
        c.q[i].add(v).sub(p).lerp(v, 0.25);
        p.copy(v);
      }
    }
  }
  /** `wind`: how strong the air is, `deep`: under the lake */
  step(dt: number, wind = 0, deep = false) {
    this.B.bones.chest.updateWorldMatrix(true, false);
    this.g.updateMatrixWorld(true);
    const W = this.g.matrixWorld;
    w_.setFromMatrixPosition(W);
    Mi.copy(W).invert();
    if (this.was.distanceToSquared(w_) > 1.2) this.still();
    this.was.copy(w_);
    const n = clamp(Math.ceil(dt / 0.02), 1, 5),
      h = Math.min(dt / n, 0.03),
      g = deep ? 0.7 : 9.8,
      drag = Math.exp(-(deep ? 2.4 : 3.6) * h);
    for (let s = 0; s < n; s++) {
      this.t += h;
      const t = this.t,
        ax = wind * (1.1 * Math.sin(t * 1.27) + 0.7 * Math.sin(t * 3.3 + 1)) + (deep ? 0.12 * Math.sin(t * 0.7) : 0),
        az = wind * (0.9 * Math.sin(t * 0.93 + 2) + 0.7 * Math.sin(t * 2.7)) + (deep ? 0.12 * Math.sin(t * 0.55 + 1) : 0),
        up = deep ? 0.55 * Math.sin(t * 0.8) : 0;
      this.chains.forEach((c, m) => {
        for (let i = 1; i <= LINKS; i++) {
          const p = c.p[i],
            q = c.q[i],
            f = i / LINKS,
            /* a little of its own at the end: it flaps when it is pulled through the air */
            /* the two ends hang a little apart */
            by = this.chains[1].side > 0 ? (m ? 1.3 : -0.9) : 0,
            sp = Math.min(1, Math.hypot(p.x - q.x, p.z - q.z) / Math.max(h, 1e-4) / 4),
            fl = sp * 5 * Math.sin(t * 17 + i * 1.1 + m * 2) * f;
          v.copy(p);
          p.x += (p.x - q.x) * drag + (ax * f + (fl + by) * W.elements[0]) * h * h;
          p.y += (p.y - q.y) * drag + (up * f - g + sp * 3 * Math.sin(t * 13 + i + m)) * h * h;
          p.z += (p.z - q.z) * drag + (az * f + (fl + by) * W.elements[2]) * h * h;
          q.copy(v);
        }
        this.pull(c, W);
      });
    }
    /* each piece hangs from the one above it, and looks away from the body */
    this.chains.forEach((c, m) => {
      X.set(W.elements[0], W.elements[1], W.elements[2]).normalize();
      for (let i = 0; i < LINKS; i++) {
        Y.subVectors(c.p[i], c.p[i + 1]).normalize();
        X.addScaledVector(Y, -X.dot(Y));
        if (X.lengthSq() < 1e-4) X.set(0, 0, 1).addScaledVector(Y, -Y.z);
        X.normalize();
        Z.crossVectors(X, Y);
        this.links[m * LINKS + i].matrixWorld.copy(M.makeBasis(X, Y, Z).setPosition(c.p[i]));
      }
    });
  }
}

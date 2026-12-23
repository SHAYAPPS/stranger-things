import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { patch } from '../gfx/materials';
import { canvasTex } from '../gfx/textures';
import { TAU, PI, clamp, curve, smooth, lerp, rng, canvas, noise2 } from '../core/util';
import type { Street, Walkon } from './street';
import { bodyMaterial, geometry, KIND, pack, partId, sheetId, SHEET, surf, WHITE, type Pack, type Part, type SK, type Soup } from './body';

export type Painter = (g: CanvasRenderingContext2D, w: number, h: number, r: ReturnType<typeof rng>) => void;
export interface Look {
  name?: string;
  h: number;
  hk?: number;
  build?: number;
  sh?: number;
  hip?: number;
  belly?: number;
  fem?: number;
  age?: number;
  skin: string;
  blush?: string;
  eye?: string;
  eyeR?: number;
  brow?: string;
  browT?: number;
  nose?: number;
  jaw?: number;
  lips?: string;
  freckles?: boolean;
  hair: { s: string; c: string; c2?: string; n?: number };
  beard?: string;
  stache?: string;
  top: {
    p: Painter;
    hem?: number;
    fit?: number;
    sleeve?: number;
    cuff?: boolean;
    collar?: 'crew' | 'shirt' | 'roll' | 'v' | 'none' | 'lapel';
    collarC?: string;
    sp?: Painter;
    flare?: number;
  };
  jacket?: {
    p: Painter;
    sp?: Painter;
    hem?: number;
    fit?: number;
    open?: number;
    collar?: 'fur' | 'flat' | 'hood' | 'none' | 'stand';
    collarC?: string;
    edge?: string;
    sleeve?: number;
  };
  skirt?: { p: Painter; len: number; flare: number };
  pants: { p: Painter; fit?: number; len?: number };
  shoes?: { c: string; sole?: string; t?: 'sneaker' | 'boot' | 'shoe' };
  socks?: string;
  hat?: { s: 'beanie' | 'cap' | 'patrol' | 'sou'; c: string; c2?: string };
  glasses?: { c: string; tint?: boolean; round?: boolean };
  phones?: 'on' | 'neck';
  scarf?: string;
  pack?: string;
  badge?: boolean;
  tie?: string;
  whistle?: boolean;
  gloves?: string;
  ribbon?: string;
  lod?: number;
  seed?: number;
}
export const BN = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'eyeL',
  'eyeR',
  'lidL',
  'lidR',
  'browL',
  'browR',
  'mU',
  'mD',
  'mL',
  'mR',
  'clL',
  'upL',
  'loL',
  'haL',
  'clR',
  'upR',
  'loR',
  'haR',
  'thL',
  'shL',
  'ftL',
  'thR',
  'shR',
  'ftR',
  /* fingers: ix, iy the index finger; gx, gy the other three; tm the thumb */
  'ixL',
  'iyL',
  'gxL',
  'gyL',
  'tmL',
  'ixR',
  'iyR',
  'gxR',
  'gyR',
  'tmR',
] as const;
export type BoneName = (typeof BN)[number];
const BI = Object.fromEntries(BN.map((n, i) => [n, i])) as Record<BoneName, number>;
const PAR: Record<string, BoneName | null> = {
  hips: null,
  spine: 'hips',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  eyeL: 'head',
  eyeR: 'head',
  lidL: 'head',
  lidR: 'head',
  browL: 'head',
  browR: 'head',
  mU: 'head',
  mD: 'head',
  mL: 'head',
  mR: 'head',
  clL: 'chest',
  upL: 'clL',
  loL: 'upL',
  haL: 'loL',
  clR: 'chest',
  upR: 'clR',
  loR: 'upR',
  haR: 'loR',
  thL: 'hips',
  shL: 'thL',
  ftL: 'shL',
  thR: 'hips',
  shR: 'thR',
  ftR: 'shR',
  ixL: 'haL',
  iyL: 'ixL',
  gxL: 'haL',
  gyL: 'gxL',
  tmL: 'haL',
  ixR: 'haR',
  iyR: 'ixR',
  gxR: 'haR',
  gyR: 'gxR',
  tmR: 'haR',
};
type W = [BoneName, number][];
type Ring = {
  x?: number;
  y: number;
  z?: number;
  rx: number;
  rz: number;
  n?: number;
  w: W;
  v?: number;
  c?: number;
  a0?: number;
  a1?: number;
  bulge?: (a: number) => number;
};
/** g: which part of the body a point belongs to, h: which piece of cloth */
type Buf = { p: number[]; n: number[]; u: number[]; c: number[]; si: number[]; sw: number[]; i: number[]; g: number[]; h: number[] };
const nb = (): Buf => ({ p: [], n: [], u: [], c: [], si: [], sw: [], i: [], g: [], h: [] });
const RC = SHEET;
type RK = SK;
/** what each kind of stuff is like: roughness, rim light, fuzz (or how metallic) */
const STUFF: Record<string, number[]> = {
  cloth: surf(0.88, 1.1, 0.35, KIND.cloth),
  skin: surf(0.56, 0.9, 0, KIND.skin),
  eye: surf(0.12, 0, 0, KIND.eye),
  hair: surf(0.52, 1.7, 0.5),
  fuzz: surf(1, 1.5, 1.1),
  trim: surf(0.8, 1, 0.3),
  shoe: surf(0.55, 0.8),
  gloss: surf(0.28, 0.6, 0.65, KIND.metal),
};

class Rig {
  buf: Record<string, Buf> = {};
  J = {} as Record<BoneName, THREE.Vector3>;
  col = new THREE.Color(1, 1, 1);
  lod: number;
  private cur = 0;
  /** where each lock of hair is: first point, how many across, how many along */ locks: [number, number, number][] = [];
  constructor(lod: number) {
    this.lod = lod;
  }
  b(k: string) {
    return (this.buf[k] = this.buf[k] || nb());
  }
  /** everything from here on belongs to this part of the body */
  at(p: Part) {
    this.cur = partId(p);
    return this;
  }
  private tag(b: Buf, rect?: RK) {
    const h = sheetId(rect);
    for (let i = b.g.length, n = b.p.length / 3; i < n; i++) {
      b.g.push(this.cur);
      b.h.push(h);
    }
  }
  /** all of it but the glass, in one piece */
  soup(): Soup {
    const ks = Object.keys(this.buf).filter((k) => k !== 'glass' && this.buf[k].i.length),
      n = ks.reduce((a, k) => a + this.buf[k].p.length / 3, 0),
      o: Soup = {
        n,
        pos: new Float32Array(n * 3),
        nor: new Float32Array(n * 3),
        uv: new Float32Array(n * 2),
        col: new Float32Array(n * 3),
        mt: new Uint8Array(n * 4),
        si: new Uint8Array(n * 4),
        sw: new Float32Array(n * 4),
        pt: new Uint8Array(n),
        ch: new Uint8Array(n),
        ix: new Uint32Array(ks.reduce((a, k) => a + this.buf[k].i.length, 0)),
      };
    let b = 0,
      j = 0;
    for (const k of ks) {
      const q = this.buf[k],
        m = q.p.length / 3,
        t = STUFF[k];
      o.pos.set(q.p, b * 3);
      o.nor.set(q.n, b * 3);
      o.uv.set(q.u, b * 2);
      o.col.set(q.c, b * 3);
      o.si.set(q.si, b * 4);
      o.sw.set(q.sw, b * 4);
      o.pt.set(q.g, b);
      o.ch.set(q.h, b);
      for (let i = b; i < b + m; i++) {
        o.mt.set(t, i * 4);
        if (!o.ch[i] && k !== 'eye') {
          o.uv[i * 2] = WHITE[0];
          o.uv[i * 2 + 1] = WHITE[1];
        }
      }
      const hid = partId('hidden');
      for (let t = 0; t < q.i.length; t += 3) {
        const [x, y, z] = [q.i[t], q.i[t + 1], q.i[t + 2]];
        if (q.g[x] === hid && q.g[y] === hid && q.g[z] === hid) continue;
        o.ix[j++] = x + b;
        o.ix[j++] = y + b;
        o.ix[j++] = z + b;
      }
      b += m;
    }
    o.ix = o.ix.slice(0, j);
    if (this.locks.length) {
      let h = 0;
      for (const k of ks) {
        if (k === 'hair') break;
        h += this.buf[k].p.length / 3;
      }
      o.thin = [2, 4].map((k) => {
        const l: number[] = [];
        for (const [b0, nu, nv] of this.locks) {
          const W1 = nu + 1,
            m = Math.max(2, Math.round(nv / k));
          for (let j = 0; j < m; j++)
            for (let u = 0; u < nu; u += 2) {
              const a = h + b0 + Math.round((j * nv) / m) * W1 + u,
                c = h + b0 + Math.round(((j + 1) * nv) / m) * W1 + u;
              l.push(a, c + 2, c, a, a + 2, c + 2);
            }
        }
        return new Uint32Array(l);
      });
    }
    return o;
  }
  /** skinned tube of horizontal rings, bottom or top first */
  loft(k: string, rings: Ring[], seg: number, rect?: RK, o: { flip?: boolean; shade?: (a: number, v: number) => number; thick?: number } = {}) {
    seg = Math.max(8, Math.round(seg * this.lod));
    const b = this.b(k),
      base = b.p.length / 3,
      n = rings.length,
      W1 = seg + 1;
    const R = rect ? RC[rect] : null;
    let len = 0;
    const vs: number[] = [0];
    for (let j = 1; j < n; j++) {
      len += Math.hypot(rings[j].y - rings[j - 1].y, rings[j].rx - rings[j - 1].rx);
      vs.push(len);
    }
    for (let j = 0; j < n; j++) {
      const r = rings[j],
        e = 2 / (r.n || 2),
        a0 = r.a0 ?? -PI,
        a1 = r.a1 ?? PI,
        v = r.v ?? vs[j] / (len || 1);
      for (let i = 0; i <= seg; i++) {
        const u = i / seg,
          a = a0 + (a1 - a0) * u,
          s = Math.sin(a),
          c = Math.cos(a),
          m = r.bulge ? r.bulge(a) : 1;
        b.p.push(
          (r.x || 0) + r.rx * m * Math.sign(s) * Math.pow(Math.abs(s), e),
          r.y,
          (r.z || 0) + r.rz * m * Math.sign(c) * Math.pow(Math.abs(c), e),
        );
        b.n.push(0, 0, 0);
        if (R) b.u.push((R[0] + 2 + u * (R[2] - 4)) / 1024, 1 - (R[1] + 2 + v * (R[3] - 4)) / 2048);
        else b.u.push(u, v);
        const q = (r.c ?? 1) * (o.shade ? o.shade(a, v) : 1);
        b.c.push(this.col.r * q, this.col.g * q, this.col.b * q);
        this.wt(b, r.w);
      }
    }
    const down = rings[n - 1].y < rings[0].y !== !!o.flip;
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < seg; i++) {
        const q = base + j * W1 + i;
        down ? b.i.push(q, q + W1, q + W1 + 1, q, q + W1 + 1, q + 1) : b.i.push(q, q + W1 + 1, q + W1, q, q + 1, q + W1 + 1);
      }
    this.tag(b, rect);
    this.norm(b, base, n, W1, Math.abs((rings[0].a1 ?? PI) - (rings[0].a0 ?? -PI) - TAU) < 1e-3);
  }
  private norm(b: Buf, base: number, n: number, W1: number, closed: boolean) {
    const P = b.p,
      N = b.n;
    const start = b.i.findIndex((v) => v >= base);
    for (let t = start; t < b.i.length; t += 3) {
      const [A, B, C] = [b.i[t] * 3, b.i[t + 1] * 3, b.i[t + 2] * 3];
      const x1 = P[B] - P[A],
        y1 = P[B + 1] - P[A + 1],
        z1 = P[B + 2] - P[A + 2],
        x2 = P[C] - P[A],
        y2 = P[C + 1] - P[A + 1],
        z2 = P[C + 2] - P[A + 2];
      const nx = y1 * z2 - z1 * y2,
        ny = z1 * x2 - x1 * z2,
        nz = x1 * y2 - y1 * x2;
      for (const q of [A, B, C]) {
        N[q] += nx;
        N[q + 1] += ny;
        N[q + 2] += nz;
      }
    }
    if (closed)
      for (let j = 0; j < n; j++) {
        const a = (base + j * W1) * 3,
          c = (base + j * W1 + W1 - 1) * 3;
        for (let k = 0; k < 3; k++) N[a + k] = N[c + k] = N[a + k] + N[c + k];
      }
    for (let i = base * 3; i < P.length; i += 3) {
      const l = Math.hypot(N[i], N[i + 1], N[i + 2]);
      if (l < 1e-14) {
        const q = i > base * 3 ? i - 3 : i + 3,
          m = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1;
        N[i] = N[q] / m;
        N[i + 1] = N[q + 1] / m || (N[q] || N[q + 2] ? 0 : 1);
        N[i + 2] = N[q + 2] / m;
      } else {
        N[i] /= l;
        N[i + 1] /= l;
        N[i + 2] /= l;
      }
    }
  }
  private wt(b: Buf, w: W) {
    let s = 0;
    const q = w
      .filter((x) => x[1] > 0.001)
      .sort((a, c) => c[1] - a[1])
      .slice(0, 4);
    for (const x of q) s += x[1];
    for (let k = 0; k < 4; k++) {
      b.si.push(q[k] ? BI[q[k][0]] : 0);
      b.sw.push(q[k] ? q[k][1] / s : 0);
    }
  }
  /** generic grid with per-vertex weights in character space */
  grid(k: string, nu: number, nv: number, f: (u: number, v: number) => { p: number[]; w: W; c?: THREE.Color; uv?: number[] }, flip = false) {
    const b = this.b(k),
      base = b.p.length / 3,
      W1 = nu + 1;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = f(i / nu, j / nv);
        b.p.push(q.p[0], q.p[1], q.p[2]);
        b.n.push(0, 0, 0);
        b.u.push(q.uv ? q.uv[0] : i / nu, q.uv ? q.uv[1] : j / nv);
        const c = q.c || this.col;
        b.c.push(c.r, c.g, c.b);
        this.wt(b, q.w);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = base + j * W1 + i;
        flip ? b.i.push(q, q + W1, q + W1 + 1, q, q + W1 + 1, q + 1) : b.i.push(q, q + W1 + 1, q + W1, q, q + 1, q + W1 + 1);
      }
    this.tag(b);
    this.norm(b, base, nv + 1, W1, false);
  }
  /** model a rigid part in the local space of a bone (origin at the joint) */
  part(bone: BoneName, k: string, f: (b: Builder) => void, tint: any = 0xffffff, w?: (p: THREE.Vector3) => W) {
    const B = new Builder();
    B.use(DUMMY, tint);
    const J = this.J[bone];
    B.t(J.x, J.y, J.z);
    f(B);
    const b = this.b(k);
    const v = new THREE.Vector3();
    for (const g of B.gs.values()) {
      const base = b.p.length / 3;
      for (let i = 0; i < g.p.length; i += 3) {
        b.p.push(g.p[i], g.p[i + 1], g.p[i + 2]);
        this.wt(b, w ? w(v.set(g.p[i], g.p[i + 1], g.p[i + 2])) : [[bone, 1]]);
      }
      for (const x of g.n) b.n.push(x);
      for (const x of g.u) b.u.push(x);
      for (const x of g.c) b.c.push(x);
      for (const x of g.i) b.i.push(x + base);
    }
    this.tag(b);
  }
}
const DUMMY = new THREE.MeshBasicMaterial();
(DUMMY as any).tile = 1;
/** head shape in head units: y -0.5 chin .. +0.5 crown, +z face */
const KW = curve([
  [-0.5, 0],
  [-0.485, 0.09],
  [-0.44, 0.16],
  [-0.36, 0.235],
  [-0.25, 0.3],
  [-0.12, 0.35],
  [0, 0.375],
  [0.12, 0.378],
  [0.26, 0.345],
  [0.38, 0.265],
  [0.46, 0.15],
  [0.5, 0],
]);
const KF = curve([
  [-0.5, 0.1],
  [-0.485, 0.25],
  [-0.44, 0.315],
  [-0.36, 0.338],
  [-0.25, 0.352],
  [-0.12, 0.372],
  [0, 0.375],
  [0.12, 0.385],
  [0.26, 0.345],
  [0.38, 0.25],
  [0.46, 0.13],
  [0.5, 0],
]);
const KB = curve([
  [-0.5, -0.1],
  [-0.485, -0.02],
  [-0.44, 0.06],
  [-0.36, 0.17],
  [-0.25, 0.28],
  [-0.12, 0.38],
  [0, 0.435],
  [0.12, 0.45],
  [0.26, 0.41],
  [0.38, 0.31],
  [0.46, 0.18],
  [0.5, 0],
]);
export class HeadShape {
  EY = -0.015;
  EX = 0.158;
  jaw: number;
  nose: number;
  round: number;
  re: number;
  constructor(public L: Look) {
    this.jaw = L.jaw ?? 1;
    this.nose = L.nose ?? 1;
    this.round = L.age !== undefined && L.age < 14 ? 1 : 0;
    this.EY = this.round ? -0.05 : -0.01;
    this.re = (this.round ? 0.092 : 0.078) * (L.eyeR ?? 1);
    this.EX = this.round ? 0.165 : 0.156;
  }
  w(y: number) {
    return KW(y) * (1 + this.round * 0.05) * (y < 0 ? lerp(1, this.jaw, smooth(0, -0.4, y)) : 1);
  }
  feat(x: number, y: number) {
    const ax = Math.abs(x),
      g = (cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    let z = 0;
    const ny = this.EY - 0.115;
    const pr = y > ny ? smooth(this.EY + 0.09, ny + 0.01, y) : smooth(ny - 0.045, ny, y);
    const sx = lerp(0.032, 0.056, smooth(this.EY + 0.03, ny, y));
    z += this.nose * (this.round ? 0.082 : 0.108) * Math.pow(pr, 1.35) * Math.exp(-((x / sx) ** 2));
    z += this.nose * 0.018 * (g(0.048, ny - 0.012, 0.022, 0.022) + g(-0.048, ny - 0.012, 0.022, 0.022));
    z -= 0.036 * Math.exp(-(((ax - this.EX) / 0.085) ** 2) - ((y - this.EY) / 0.06) ** 2);
    z += 0.014 * Math.exp(-(((ax - 0.14) / 0.12) ** 2) - ((y - this.EY - 0.105) / 0.035) ** 2);
    z += (0.014 + this.round * 0.012) * Math.exp(-(((ax - 0.2) / 0.09) ** 2) - ((y + 0.15) / 0.08) ** 2);
    z += 0.016 * g(0, -0.27, 0.11, 0.06);
    z -= 0.01 * g(0, -0.335, 0.08, 0.018);
    z += 0.02 * g(0, -0.41, 0.08, 0.05);
    return z;
  }
  p(a: number, y: number, off = 0): number[] {
    const w = this.w(y),
      s = Math.sin(a),
      c = Math.cos(a),
      e = 2 / 2.25;
    const x = w * Math.sign(s) * Math.pow(Math.abs(s), e),
      d = c > 0 ? KF(y) : KB(y);
    let z = d * Math.sign(c) * Math.pow(Math.abs(c), e);
    if (c > 0) z += this.feat(x, y) * smooth(0, 0.35, c);
    const l = Math.hypot(x, y * 0.8, z) || 1;
    return [x + (x / l) * off, y + ((y * 0.8) / l) * off, z + (z / l) * off];
  }
  fz(x: number, y: number) {
    const w = this.w(y),
      n = 2.25,
      q = clamp(Math.abs(x) / (w || 1e-3), 0, 0.999);
    return KF(y) * Math.pow(1 - Math.pow(q, n), 1 / n) + this.feat(x, y);
  }
}
type Glass = { geo: THREE.BufferGeometry; mat: THREE.Material };
export interface Dim {
  up: number;
  lo: number;
  th: number;
  sh: number;
  foot: number;
  /** middle of an ear in head space, x is for the left one */ ear: [number, number, number];
  /** size of the hands: 1.6 for somebody 1.7 m tall */ hand: number;
  /** half as wide as they are at this height, clothes and all, in metres; and how far the front and the back are from the middle */
  wide(y: number): number;
  front(y: number): number;
  back(y: number): number;
  /** middle of the mouth, seen from between the feet */ mouth: [number, number, number];
}
/** what somebody looks like: made once, shared by everybody who looks like that */
export interface Shape {
  L: Look;
  J: Record<BoneName, THREE.Vector3>;
  hh: number;
  dim: Dim;
  /** the full body */ geo: THREE.BufferGeometry;
  mat: THREE.MeshStandardMaterial;
  glass: Glass | null;
  tex: THREE.Texture;
  cv: HTMLCanvasElement;
  inv: THREE.Matrix4[];
  /** the triangles, until the lighter bodies have been made from them */ soup: Soup | null;
  /** lighter bodies for further away (see street.ts) */ lods: Pack[] | null;
  /** the cloth, small, for the shared sheet */ tile?: HTMLCanvasElement;
}
export interface Built {
  root: THREE.Group;
  bones: Record<BoneName, THREE.Bone>;
  J: Record<BoneName, THREE.Vector3>;
  L: Look;
  hh: number;
  meshes: THREE.SkinnedMesh[];
  mats: THREE.Material[];
  dim: Dim;
  shape: Shape;
  /** how the street draws them and what they carry, and which street that is (see street.ts) */ on?: Walkon;
  carried?: Record<string, Walkon>;
  street?: Street;
}

export function shapeOf(L: Look): Shape {
  const H = L.h,
    hk = L.hk ?? (L.age && L.age < 14 ? 0.204 : L.age && L.age < 20 ? 0.178 : 0.17),
    hh = H * hk,
    B = L.build ?? 1,
    kid = (L.age ?? 30) < 14,
    lod = L.lod ?? 1,
    r = rng(L.seed ?? 7),
    fem = L.fem ?? 0;
  const rig = new Rig(lod),
    J = rig.J,
    v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const legY = H * (kid ? 0.475 : 0.495),
    nb0 = H - hh * 0.93 - H * (kid ? 0.018 : 0.028),
    shY = nb0 - 0.044 * H,
    shX = H * (kid ? 0.09 : 0.1) * (L.sh ?? 1) * (1 - fem * 0.07),
    hipX = 0.05 * H * (L.hip ?? 1),
    ank = 0.048 * H,
    knee = ank + (legY - ank) * 0.5,
    up = 0.155 * H,
    lo = 0.142 * H;
  J.hips = v(0, legY + 0.015 * H, 0);
  J.spine = v(0, legY + 0.085 * H, -0.004 * H);
  J.chest = v(0, lerp(legY, nb0, 0.52), -0.008 * H);
  J.neck = v(0, nb0, -0.006 * H);
  J.head = v(0, H - hh * 0.76, -0.004 * H);
  for (const n of ['ix', 'iy', 'gx', 'gy', 'tm']) for (const s of ['L', 'R']) J[`${n}${s}` as BoneName] = v(0, 0, 0);
  for (const [s, k] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    J[`cl${s}`] = v(k * 0.03 * H, shY, 0);
    J[`up${s}`] = v(k * shX, shY, -0.004 * H);
    J[`lo${s}`] = v(k * (shX + 0.012 * H), shY - up, -0.006 * H);
    J[`ha${s}`] = v(k * (shX + 0.018 * H), shY - up - lo, 0);
    J[`th${s}`] = v(k * hipX, legY, 0);
    J[`sh${s}`] = v(k * hipX * 1.02, knee, 0.002 * H);
    J[`ft${s}`] = v(k * hipX * 1.04, ank, -0.006 * H);
  }
  const HC = v(0, H - hh * 0.5, 0.012 * H),
    hs = new HeadShape(L),
    hp = (q: number[]) => [HC.x + q[0] * hh, HC.y + q[1] * hh, HC.z + q[2] * hh];
  for (const [s, k] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const ez = hs.fz(hs.EX, hs.EY) - hs.re * 0.62;
    const e = hp([k * hs.EX, hs.EY, ez]);
    J[`eye${s}`] = v(e[0], e[1], e[2]);
    J[`lid${s}`] = J[`eye${s}`].clone();
    const b = hp([k * (hs.EX + 0.005), hs.EY + 0.128, hs.fz(hs.EX, hs.EY + 0.128) + 0.008]);
    J[`brow${s}`] = v(b[0], b[1], b[2]);
    const m = hp([k * 0.1, -0.265, hs.fz(0.1, -0.265)]);
    J[`m${s}`] = v(m[0], m[1], m[2]);
  }
  {
    const m = hp([0, -0.265, hs.fz(0, -0.265)]);
    J.mU = v(m[0], m[1], m[2]);
    J.mD = v(m[0], m[1] - 0.01, m[2]);
  }
  // ---- cloth atlas
  const Q = lod >= 0.9 ? 1 : 0.35,
    [cv, g] = canvas(1024 * Q, 2048 * Q);
  const paint = (k: RK, f?: Painter) => {
    if (!f) return;
    const R = RC[k];
    g.save();
    g.scale(Q, Q);
    g.beginPath();
    g.rect(R[0], R[1], R[2], R[3]);
    g.clip();
    g.translate(R[0], R[1]);
    f(g, R[2], R[3], r);
    g.restore();
  };
  paint('torso', L.top.p);
  const sp = L.jacket ? L.jacket.sp || L.jacket.p : L.top.sp || L.top.p;
  paint('slL', sp);
  paint('slR', sp);
  paint('legL', L.pants.p);
  paint('legR', L.pants.p);
  if (L.jacket) paint('jack', L.jacket.p);
  if (L.skirt) paint('misc', L.skirt.p);
  g.fillStyle = '#fff';
  g.fillRect(1000 * Q, 1792 * Q, 24 * Q, 256 * Q);
  const skin = new THREE.Color(L.skin),
    blush = new THREE.Color(L.blush ?? L.skin).lerp(new THREE.Color('#c2402c'), L.blush ? 0 : 0.35);
  // ---- torso
  const mix = (a: W, b: W, t: number): W => [
    ...a.map(([n, w]) => [n, w * (1 - t)] as [BoneName, number]),
    ...b.map(([n, w]) => [n, w * t] as [BoneName, number]),
  ];
  const tw = (y: number): W => {
    const a = J.hips.y,
      b = J.spine.y,
      c = J.chest.y;
    if (y < b) return mix([['hips', 1]], [['spine', 1]], smooth(a - 0.01 * H, b + 0.03 * H, y));
    if (y < c + 0.05 * H) return mix([['spine', 1]], [['chest', 1]], smooth(b, c + 0.03 * H, y));
    return mix([['chest', 1]], [['neck', 1]], smooth(nb0 - 0.02 * H, nb0 + 0.02 * H, y));
  };
  const T0 = legY - 0.03 * H,
    TW = nb0 - T0,
    sw = L.sh ?? 1,
    hw = L.hip ?? 1;
  const X = curve([
      [0, 0.09 * hw],
      [0.14, 0.094 * hw],
      [0.34, 0.081 - fem * 0.009],
      [0.55, 0.086 * sw],
      [0.74, 0.096 * sw],
      [0.84, 0.094 * sw],
      [0.91, 0.078 * sw],
      [0.96, 0.054],
      [1, 0.036],
    ]),
    Z = curve([
      [0, 0.062],
      [0.14, 0.068],
      [0.34, 0.058],
      [0.55, 0.064],
      [0.76, 0.068],
      [0.88, 0.058],
      [0.95, 0.046],
      [1, 0.033],
    ]);
  const torso = (k: string, rect: RK, t0: number, t1: number, th: number, o: { open?: number; flare?: number; n?: number; back?: boolean } = {}) => {
    const n = Math.round((o.n || 26) * Math.sqrt(lod)),
      rs: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const t = lerp(t1, t0, i / n),
        y = T0 + TW * t,
        tt = Math.max(t, 0);
      const fl = (o.flare || 0) * smooth(0.42, t0, t),
        be = (L.belly || 0) * Math.exp(-(((t - 0.3) / 0.22) ** 2)),
        bu = fem * 0.012 * Math.exp(-(((t - 0.7) / 0.1) ** 2));
      const fo = 0.0022 * smooth(0.6, 0.2, t);
      rs.push({
        y,
        z: (be * 0.5 + bu * 0.5 - 0.004) * H,
        rx: (X(tt) * B + th + fl + be * 0.45) * H,
        rz: (Z(tt) * B + th + fl * 0.9 + be * 0.6 + bu * 0.6) * H,
        n: 2.35,
        w: tw(y),
        v: 1 - (t - Math.min(t0, 0)) / (1 - Math.min(t0, 0)),
        a0: o.open ? o.open * smooth(1.02, 0.5, t) * 0.75 + o.open * 0.25 : undefined,
        a1: o.open ? TAU - (o.open * smooth(1.02, 0.5, t) * 0.75 + o.open * 0.25) : undefined,
        bulge: (a) => 1 + fo * Math.sin((y * 150) / H + Math.sin(a * 2) * 2.4) * 6 * (Math.abs(Math.sin(a)) * 0.6 + 0.4),
      });
    }
    // map open jackets so u=.5 is the spine: a0>0 means arc runs right around the back
    rig.loft(k, rs, 36, rect);
  };
  rig.col.set(0xffffff);
  const hem = L.top.hem ?? -0.02,
    tuck = hem >= 0.02 && !L.skirt,
    th = 0.006 + (L.top.fit ?? 0.3) * (tuck ? 0.012 : 0.02);
  rig.at('body');
  torso('cloth', 'torso', hem, L.top.collar === 'roll' ? 0.985 : 0.972, th, { flare: L.top.flare });
  if (L.jacket) {
    /* a shirt under a jacket is only there where it can be seen */
    const b = rig.b('cloth'),
      wide = (L.jacket.open ?? 0.5) + 0.4,
      y0 = T0 + TW * ((L.jacket.hem ?? -0.05) + 0.1),
      y1 = T0 + TW * 0.86;
    for (let i = 0; i < b.g.length; i++)
      if (b.p[i * 3 + 1] > y0 && b.p[i * 3 + 1] < y1 && Math.abs(Math.atan2(b.p[i * 3], b.p[i * 3 + 2])) > wide) b.g[i] = partId('hidden');
    rig.at('jacket');
    const jt = th + 0.006 + (L.jacket.fit ?? 0.3) * 0.013;
    const op = L.jacket.open ?? 0.5;
    torso('cloth', 'jack', L.jacket.hem ?? -0.05, 0.955, jt, { open: Math.max(0.03, op), flare: 0.006 });
    if (L.jacket.edge) {
      for (const s of [1, -1]) {
        rig.col.set(L.jacket.edge);
        rig.grid('trim', 1, 18, (u, w) => {
          const t = lerp(L.jacket!.hem ?? -0.05, 0.93, w),
            y = T0 + TW * t,
            tt = Math.max(t, 0),
            a = s * (op * smooth(1.02, 0.5, t) * 0.75 + op * 0.25 + (u - 0.5) * 0.09),
            e = 2 / 2.35;
          const R = jt + 0.0025;
          return {
            p: [
              (X(tt) * B + R) * H * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e),
              y,
              (Z(tt) * B + R) * H * Math.pow(Math.abs(Math.cos(a)), e) - 0.004 * H,
            ],
            w: tw(y),
          };
        });
      }
      rig.col.set(0xffffff);
    }
  }
  // ---- neck
  rig.at('neck').col.copy(skin).multiplyScalar(0.93);
  {
    const rs: Ring[] = [],
      nr = (kid ? 0.029 : 0.034 - fem * 0.004) * H * Math.sqrt(B);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        y = lerp(nb0 - 0.035 * H, HC.y - hh * 0.2, t);
      rs.push({
        y,
        z: lerp(-0.004, -0.002, t) * H,
        rx: nr * (1 + 0.35 * smooth(0.25, 0, t)),
        rz: nr * (1.02 + 0.2 * smooth(0.25, 0, t)),
        w: t < 0.35 ? mix([['chest', 1]], [['neck', 1]], smooth(0.05, 0.35, t)) : mix([['neck', 1]], [['head', 1]], smooth(0.35, 0.8, t)),
      });
    }
    rig.loft('skin', rs, 20);
  }
  // ---- collar
  const coll = (c: string, r0: number, r1: number, y0: number, y1: number, thk: number, a0 = -PI, a1 = PI, k = 'trim') => {
    rig.col.set(c);
    rig.grid(k, 28, 6, (u, w) => {
      const a = lerp(a0, a1, u),
        q = w * PI,
        R = lerp(r0, r1, w) + Math.sin(q) * thk,
        y = lerp(y0, y1, w) - Math.cos(q) * 0;
      return {
        p: [Math.sin(a) * R * H, nb0 + y * H, (Math.cos(a) * R * 0.95 - 0.004) * H],
        w: [
          ['chest', 0.6],
          ['neck', 0.4],
        ],
      };
    });
  };
  const cc = L.top.collarC || '#888';
  rig.at('collar');
  if (L.top.collar === 'crew') coll(cc, 0.047, 0.036, -0.012, 0.004, 0.005);
  else if (L.top.collar === 'roll') {
    coll(cc, 0.045, 0.034, -0.012, 0.022, 0.009);
  } else if (L.top.collar === 'shirt') {
    coll(cc, 0.058, 0.036, -0.022, 0.012, 0.002, 0.32, TAU - 0.32);
    for (const s of [1, -1])
      rig.part(
        'neck',
        'trim',
        (b) =>
          b.quad(
            [s * 0.004 * H, -0.004 * H, 0.043 * H],
            [s * 0.034 * H, 0.006 * H, 0.03 * H],
            [s * 0.044 * H, -0.02 * H, 0.05 * H],
            [s * 0.02 * H, -0.038 * H, 0.066 * H],
          ),
        cc,
        () => [['chest', 1]],
      );
  }
  if (L.jacket) {
    const q = L.jacket.collarC || '#666';
    if (L.jacket.collar === 'fur') coll(q, 0.085, 0.046, -0.035, 0.014, 0.016, 0.42, TAU - 0.42, 'fuzz');
    else if (L.jacket.collar === 'flat') coll(q, 0.092, 0.044, -0.034, 0.012, 0.005, 0.45, TAU - 0.45);
    else if (L.jacket.collar === 'stand') coll(q, 0.056, 0.05, -0.02, 0.026, 0.006, 0.3, TAU - 0.3);
    else if (L.jacket.collar === 'hood') {
      rig.col.set(q);
      rig.grid('trim', 22, 10, (u, w) => {
        const a = lerp(0.75, TAU - 0.75, u),
          b = w * PI * 1.25,
          bk = 0.5 - 0.5 * Math.cos(a),
          R = 0.05 + 0.03 * bk + (0.014 + 0.022 * bk) * Math.sin(b);
        return {
          p: [Math.sin(a) * R * H * 1.05, nb0 + (-0.012 - 0.02 * bk + (0.012 + 0.022 * bk) * -Math.cos(b)) * H, (Math.cos(a) * R - 0.006) * H],
          w: [
            ['chest', 0.85],
            ['neck', 0.15],
          ],
        };
      });
    }
  }
  if (L.scarf) rig.at('scarf');
  if (L.scarf) coll(L.scarf, 0.062, 0.046, -0.02, 0.022, 0.02, -PI, PI, 'fuzz');
  if (L.scarf)
    rig.part(
      'chest',
      'fuzz',
      (b) => b.box(0.03 * H, nb0 - J.chest.y - 0.15 * H, 0.078 * H * B + 0.02 * H, 0.05 * H, 0.14 * H, 0.014 * H, { r: 0.006 * H }),
      L.scarf,
    );
  rig.at('collar');
  if (L.tie)
    rig.part(
      'chest',
      'trim',
      (b) => {
        const y = nb0 - J.chest.y;
        b.prism(
          [
            [-0.012 * H, y - 0.022 * H],
            [-0.02 * H, y - 0.17 * H],
            [0, y - 0.19 * H],
            [0.02 * H, y - 0.17 * H],
            [0.012 * H, y - 0.022 * H],
          ],
          0.066 * H,
          0.075 * H,
        );
        b.sphere(0, y - 0.018 * H, 0.056 * H, 0.013 * H, 0.012 * H, 0.012 * H, 8, 6);
      },
      L.tie,
    );
  // ---- arms
  const as = (kid ? 0.92 : 1) * Math.sqrt(B) * (1 - fem * 0.1),
    jk = L.jacket ? 0.004 + (L.jacket.fit ?? 0.3) * 0.008 : 0,
    st = 0.0045 + (L.top.fit ?? 0.3) * 0.009 + jk,
    sl = L.jacket ? (L.jacket.sleeve ?? 1) : (L.top.sleeve ?? 1);
  const AR = curve([
    [-0.03, 0.026],
    [0, 0.0315],
    [0.12, 0.031],
    [0.45, 0.0255],
    [0.53, 0.0245],
    [0.62, 0.0255],
    [0.8, 0.021],
    [1, 0.0165],
  ]);
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? 1 : -1,
      S0 = J[`up${s}`],
      E = J[`lo${s}`],
      Hd = J[`ha${s}`],
      tot = up + lo;
    rig.at(`arm${s}`);
    const aw = (t: number): W => {
      if (t < 0.12)
        return mix(
          [
            [`cl${s}`, 0.35],
            [`up${s}`, 0.65],
          ],
          [[`up${s}`, 1]],
          smooth(-0.05, 0.12, t),
        );
      const e = up / tot;
      if (t < e + 0.12) return mix([[`up${s}`, 1]], [[`lo${s}`, 1]], smooth(e - 0.075, e + 0.075, t));
      return mix([[`lo${s}`, 1]], [[`ha${s}`, 1]], smooth(0.97, 1.04, t));
    };
    const cx = (t: number) => {
        const e = up / tot;
        return t < e ? lerp(S0.x, E.x, clamp(t / e)) : lerp(E.x, Hd.x, (t - e) / (1 - e));
      },
      cz = (t: number) => lerp(S0.z, Hd.z, t);
    const mk = (t0: number, t1: number, thk: number, n: number, fold: number): Ring[] => {
      const rs: Ring[] = [];
      for (let i = 0; i <= n; i++) {
        const t = lerp(t0, t1, i / n);
        const fz = fold * (Math.exp(-(((t - 0.52) / 0.09) ** 2)) + 0.8 * smooth(0.78, 0.98, t));
        rs.push({
          x: cx(t),
          y: S0.y - t * tot,
          z: cz(t),
          rx: (AR(t) * as + thk) * H,
          rz: (AR(t) * as * 1.04 + thk) * H,
          w: aw(t),
          v: clamp(t),
          bulge: (a) => 1 + fz * Math.sin(t * 95 + 1.3 * Math.sin(a)),
        });
      }
      return rs;
    };
    const cap = (rs: Ring[]): Ring[] => {
      const f = rs[0],
        o: Ring[] = [];
      for (let i = 0; i < 6; i++) {
        const q = ((i + 0.02) / 6) * PI * 0.5;
        o.push({
          ...f,
          y: f.y + Math.cos(q) * f.rx * 0.62,
          rx: f.rx * Math.sin(q),
          rz: f.rz * Math.sin(q),
          x: f.x! - k * Math.cos(q) * f.rx * 0.55,
          v: 0,
        });
      }
      return [...o, ...rs];
    };
    rig.col.set(0xffffff);
    const end = sl * 0.99;
    if (sl > 0.02) {
      const rs = cap(mk(0.0, end, st, Math.round(30 * Math.sqrt(lod)), 0.055));
      const l = rs[rs.length - 1];
      rs.push({ ...l, y: l.y - 0.004 * H, rx: l.rx * 0.93, rz: l.rz * 0.93 }, { ...l, y: l.y + 0.008 * H, rx: l.rx * 0.8, rz: l.rz * 0.8 });
      rig.loft('cloth', rs, 18, s === 'L' ? 'slL' : 'slR');
    }
    if (sl < 0.98 || L.top.cuff) {
      rig.col.copy(skin);
      rig.loft('skin', mk(Math.max(0.02, sl - 0.06), 1.03, 0, 16, 0), 14);
    } else {
      rig.col.copy(skin);
      rig.loft('skin', mk(0.88, 1.03, 0, 4, 0), 12);
    }
    // hand: modelled at the wrist, fingers down, thumb forward
    const hs2 = H * (kid ? 0.98 : 0.94) * (1 - fem * 0.06),
      hc = L.gloves ? new THREE.Color(L.gloves) : skin;
    rig.at(`hand${s}`);
    const hk2 = L.gloves ? 'fuzz' : 'skin',
      fat = L.gloves ? 1.22 : 1,
      jt = (n: string) => J[`${n}${s}` as BoneName];
    jt('ix').set(Hd.x, Hd.y - 0.049 * hs2, Hd.z + 0.0125 * hs2);
    jt('gx').set(Hd.x, Hd.y - 0.049 * hs2, Hd.z - 0.0065 * hs2);
    jt('iy').set(Hd.x, Hd.y - 0.069 * hs2, Hd.z + 0.0125 * hs2);
    jt('gy').set(Hd.x, Hd.y - 0.07 * hs2, Hd.z - 0.0065 * hs2);
    jt('tm').set(Hd.x - k * 0.002 * hs2, Hd.y - 0.016 * hs2, Hd.z + 0.0135 * hs2);
    rig.part(`ha${s}`, hk2, (b) => {
      b.col(hc);
      b.surf(
        12,
        7,
        (u, w) => {
          const a = u * TAU,
            y = -w * 0.055,
            wz = lerp(0.0165, 0.0245, smooth(0, 0.55, w)) * (1 - 0.06 * smooth(0.8, 1, w)),
            wx = lerp(0.0145, 0.0108, w) * fat,
            q = w > 0.98 ? 0.55 : 1;
          return [Math.sin(a) * wx * hs2 * q, y * hs2, Math.cos(a) * wz * hs2 * q];
        },
        { closed: true, flip: true },
      );
    });
    /* each finger bends at the knuckle and once more in the middle. They hang a little apart, the small one shorter */
    const finger = (z: number, ln: number, R: number, x: BoneName, y: BoneName, splay: number) => {
      const y0 = Hd.y - 0.047 * hs2,
        mid = J[y].y;
      rig.part(
        x,
        hk2,
        (b) => {
          b.t(-J[x].x, -J[x].y, -J[x].z);
          b.col(hc);
          const pts: number[][] = [];
          for (const t of [0, 0.3, 0.44, 0.58, 0.8, 1]) pts.push([Hd.x, y0 - ln * t * hs2, Hd.z + (z + splay * t) * hs2]);
          b.tube(pts, (t) => (R - 0.0012 * t) * hs2 * fat * (t > 0.97 ? 0.5 : t < 0.03 ? 0.92 : 1), 6);
        },
        0xffffff,
        (p) => {
          const q = smooth(mid + 0.005 * hs2, mid - 0.005 * hs2, p.y),
            f = smooth(y0 + 0.001 * hs2, y0 - 0.004 * hs2, p.y);
          return [
            [`ha${s}`, 1 - f],
            [x, f * (1 - q)],
            [y, f * q],
          ];
        },
      );
    };
    finger(0.0168, 0.0425, 0.0064, `ix${s}`, `iy${s}`, 0.0022);
    finger(0.0056, 0.0465, 0.0066, `gx${s}`, `gy${s}`, 0.0004);
    finger(-0.0058, 0.0435, 0.0063, `gx${s}`, `gy${s}`, -0.0006);
    finger(-0.0166, 0.0345, 0.0056, `gx${s}`, `gy${s}`, -0.0024);
    rig.part(
      `tm${s}`,
      hk2,
      (b) => {
        b.col(hc);
        b.tube(
          [
            [0, 0.004 * hs2, -0.003 * hs2],
            [-k * 0.0025 * hs2, -0.008 * hs2, 0.0085 * hs2],
            [-k * 0.0045 * hs2, -0.021 * hs2, 0.0165 * hs2],
            [-k * 0.0055 * hs2, -0.031 * hs2, 0.0195 * hs2],
            [-k * 0.006 * hs2, -0.0385 * hs2, 0.0195 * hs2],
          ],
          (t) => (0.0088 - 0.0024 * t) * hs2 * fat * (t > 0.96 ? 0.5 : 1),
          6,
        );
      },
      0xffffff,
      (p) => {
        const f = smooth(0, -0.007 * hs2, p.y - J[`tm${s}`].y);
        return [
          [`ha${s}`, 1 - f],
          [`tm${s}`, f],
        ];
      },
    );
  }
  // ---- legs
  const pf = 0.004 + (L.pants.fit ?? 0.35) * 0.016,
    LR = curve([
      [0, 0.042],
      [0.05, 0.0445],
      [0.12, 0.0475],
      [0.3, 0.043],
      [0.48, 0.034],
      [0.55, 0.0335],
      [0.66, 0.034],
      [0.85, 0.026],
      [1, 0.022],
    ]),
    pl = L.pants.len ?? 1;
  const legT = legY - 0.028 * H,
    legL = legT - 0.022 * H,
    ls = Math.sqrt(B);
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? 1 : -1,
      hx = J[`th${s}`].x,
      kt = (legT - knee) / legL;
    rig.at(`leg${s}`);
    const lw = (t: number): W => {
      if (t < 0.1)
        return mix(
          [
            ['hips', 0.55],
            [`th${s}`, 0.45],
          ],
          [[`th${s}`, 1]],
          smooth(-0.1, 0.1, t),
        );
      if (t < kt + 0.12) return mix([[`th${s}`, 1]], [[`sh${s}`, 1]], smooth(kt - 0.06, kt + 0.06, t));
      return mix([[`sh${s}`, 1]], [[`ft${s}`, 1]], 0.5 * smooth(0.94, 1.02, t));
    };
    const mk = (t0: number, t1: number, thk: number, n: number, fold: number): Ring[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = lerp(t0, t1, i / n),
          fz = fold * (0.7 * Math.exp(-(((t - kt) / 0.07) ** 2)) + smooth(0.82, 1, t) + 0.5 * smooth(0.14, 0.02, t));
        const tk = thk * (1 + 0.35 * smooth(0.6, 1, t));
        return {
          x: hx * lerp(0.98, 1.05, clamp(t)),
          y: legT - t * legL,
          z: lerp(0, -0.004, clamp(t)) * H,
          rx: (LR(clamp(t)) * ls * (1 + fem * 0.03) + tk) * H,
          rz: (LR(clamp(t)) * ls * 1.05 + tk) * H,
          n: 2.15,
          w: lw(t),
          v: clamp(t),
          bulge: (a) => 1 + fz * 0.05 * Math.sin(t * 120 + 1.6 * Math.sin(a + k)),
        };
      });
    rig.col.set(0xffffff);
    const end = pl * 0.985;
    const rs = mk(-0.07, end, pf, Math.round(34 * Math.sqrt(lod)), 1);
    const l = rs[rs.length - 1];
    rs.push({ ...l, rx: l.rx * 0.85, rz: l.rz * 0.85, y: l.y + 0.006 * H });
    rig.loft('cloth', rs, 20, s === 'L' ? 'legL' : 'legR');
    if (pl < 0.97) {
      rig.col.set(L.socks || L.skin);
      rig.loft(L.socks ? 'fuzz' : 'skin', mk(Math.max(0, pl - 0.08), 1.02, 0.001, 14, 0), 14);
    }
    // shoes
    const S = L.shoes || { c: '#4a3a2c' },
      ft = S.t || 'sneaker',
      fl = (kid ? 0.155 : 0.148) * H,
      fw = 0.031 * H * (kid ? 1.05 : 1),
      a0 = -ank;
    const up1 = ft === 'boot' ? 0.03 * H : 0;
    rig.at(`shoe${s}`);
    rig.part(`ft${s}`, 'shoe', (b) => {
      const zc = (w: number) => lerp(-0.034 * H, fl - 0.034 * H, w),
        wd = curve([
          [0, 0.55],
          [0.08, 0.8],
          [0.3, 0.82],
          [0.62, 1.05],
          [0.85, 0.95],
          [0.96, 0.6],
          [1, 0.05],
        ]),
        ht = curve([
          [0, 0.62],
          [0.06, 0.9],
          [0.28, 1],
          [0.45, 0.8],
          [0.65, 0.5],
          [0.88, 0.4],
          [1, 0.12],
        ]);
      const top = ank * 1.08 + up1 * 0.4,
        sh = 0.012 * H;
      b.col(S.c);
      b.surf(
        14,
        18,
        (u, w) => {
          const a = u * TAU,
            y = Math.max(0, Math.cos(a)),
            hgt = ht(w) * top;
          return [Math.sin(a) * fw * wd(w) * (1 - 0.25 * y * smooth(0.6, 0.2, w)), a0 + sh * 0.8 + y * hgt * (0.9 + 0.1 * y), zc(w)];
        },
        { closed: true, flip: true },
      );
      b.col(S.sole || '#d8d2c4');
      b.surf(
        16,
        1,
        (u, w) => {
          const t = u < 0.5 ? u * 2 : 2 - u * 2,
            sd = u < 0.5 ? 1 : -1;
          return [sd * fw * wd(t) * 1.1, a0 + (w ? sh : 0), lerp(zc(0) - 0.003 * H, zc(1) + 0.004 * H, t)];
        },
        {},
      );
      b.surf(8, 6, (u, w) => [(u - 0.5) * 2 * fw * wd(w) * 1.1, a0 + sh, lerp(zc(0) - 0.003 * H, zc(1) + 0.004 * H, w)], { flip: true });
      if (ft === 'sneaker') {
        b.col('#efeae0');
        for (let i = 0; i < 4; i++) {
          const w = 0.4 + i * 0.075;
          b.bar(-fw * 0.45, a0 + sh + ht(w) * top * 0.97, zc(w), fw * 0.45, a0 + sh + ht(w) * top * 0.97, zc(w), 0.0018 * H, 4);
        }
      }
      if (ft === 'boot') {
        b.col(S.c);
        b.surf(
          14,
          3,
          (u, w) => {
            const a = u * TAU,
              R = (0.028 + 0.002 * w) * H * ls;
            return [Math.sin(a) * R, lerp(-0.02 * H, up1 + 0.012 * H, w), Math.cos(a) * R * 1.05 - 0.002 * H];
          },
          { closed: true },
        );
      }
    });
  }
  {
    // pelvis bridge so trousers close at the crotch
    rig.at('body').col.set(0xffffff);
    const rs: Ring[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        y = lerp(legY + 0.075 * H, legY - 0.062 * H, t),
        k = Math.sqrt(1 - Math.pow(Math.max(0, (t - 0.55) / 0.46), 2));
      rs.push({
        y,
        rx: (0.09 * hw * B + (tuck ? th + 0.007 : Math.min(pf, th - 0.005))) * H * (t > 0.55 ? 0.55 + 0.45 * k : 1) * (t > 0.95 ? 0.4 : 1),
        rz: (0.066 * B + (tuck ? th + 0.007 : Math.min(pf, th - 0.005)) + (L.belly || 0) * (tuck ? 0.62 : 0.3)) * H * (0.35 + 0.65 * k),
        n: 2.3,
        w: [['hips', 1]],
        v: 0.02 + t * 0.06,
      });
    }
    if (!tuck)
      for (let i = 0; i < 3; i++) {
        rs[i].rx *= 0.86 + i * 0.04;
        rs[i].rz *= 0.86 + i * 0.04;
      }
    rig.loft('cloth', rs, 26, 'legL');
    if (tuck) {
      rig.col.set('#2a1d12');
      const br = 0.0915 * hw * B + th + 0.0085,
        bz = 0.0672 * B + th + 0.0085 + (L.belly || 0) * 0.64;
      rig.loft(
        'trim',
        [0.071, 0.07, 0.058, 0.057].map((y, i) => ({
          y: legY + y * H,
          rx: (br - (i === 0 || i === 3 ? 0.006 : 0)) * H,
          rz: (bz - (i === 0 || i === 3 ? 0.006 : 0)) * H,
          n: 2.3,
          w: [['hips', 1]] as W,
        })),
        26,
      );
      rig.part('hips', 'gloss', (b) => b.box(0, 0.042 * H, (bz + 0.001) * H, 0.024 * H, 0.016 * H, 0.004 * H, { r: 0.002 * H }), '#c9a24a');
    }
  }
  if (L.skirt) {
    rig.at('skirt').col.set(0xffffff);
    const n = 18,
      y0 = legY + 0.09 * H,
      y1 = legY - L.skirt.len * H;
    const rs: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      rs.push({
        y: lerp(y0, y1, t),
        z: -0.002 * H,
        rx: (0.088 * hw * B + 0.012 + (L.jacket ? 0.008 : 0) + L.skirt.flare * Math.pow(t, 0.85)) * H,
        rz: (0.066 * B + 0.014 + (L.jacket ? 0.008 : 0) + L.skirt.flare * 0.95 * Math.pow(t, 0.85)) * H,
        n: 2.1,
        w: [['hips', 1]],
        v: t,
        bulge: (a) => 1 + 0.05 * t * Math.sin(a * 11),
      });
    }
    const b = rig.b('cloth'),
      base = b.p.length / 3;
    rig.loft('cloth', rs, 44, 'misc');
    for (let i = base; i < b.p.length / 3; i++) {
      const x = b.p[i * 3],
        y = b.p[i * 3 + 1],
        t = clamp((y0 - y) / (y0 - y1)),
        q = smooth(0.1, 1, t) * 0.78,
        sd = smooth(-0.05 * H, 0.05 * H, x);
      const ws: [number, number][] = [
        [BI.hips, 1 - q],
        [BI.thL, q * sd],
        [BI.thR, q * (1 - sd)],
        [0, 0],
      ];
      for (let j = 0; j < 4; j++) {
        b.si[i * 4 + j] = ws[j][0];
        b.sw[i * 4 + j] = ws[j][1];
      }
    }
  }
  // ---- head
  rig.at('head');
  const lc = new THREE.Color(L.lips ?? '#b5695c'),
    tmp = new THREE.Color();
  {
    const nu = Math.round(56 * Math.sqrt(lod)),
      nv = Math.round(44 * Math.sqrt(lod));
    rig.grid('skin', nu, nv, (u, w) => {
      const t = u * 2 - 1,
        a = Math.sign(t) * PI * Math.pow(Math.abs(t), 1.45),
        y = lerp(-0.5, 0.5, 0.5 - 0.5 * Math.cos(w * PI) * 0.35 - (0.5 - w) * 0.65),
        q = hs.p(a, y),
        x = q[0],
        fr = q[2] > 0 ? 1 : 0;
      tmp.copy(skin);
      const bl =
        fr *
        (0.55 * Math.exp(-(((Math.abs(x) - 0.2) / 0.08) ** 2) - ((q[1] + 0.13) / 0.06) ** 2) +
          0.4 * Math.exp(-((x / 0.05) ** 2) - ((q[1] - hs.EY + 0.12) / 0.035) ** 2));
      tmp.lerp(blush, clamp(bl));
      const so = fr * Math.exp(-(((Math.abs(x) - hs.EX) / 0.09) ** 2) - ((q[1] - hs.EY + 0.01) / 0.055) ** 2);
      tmp.multiplyScalar(1 - 0.22 * so);
      if (L.freckles && fr && noise2(x * 90 + 7, q[1] * 90) > 0.74 && Math.abs(q[1] + 0.12) < 0.09) tmp.multiplyScalar(0.8);
      return { p: hp(q), w: [['head', 1]], c: tmp.clone() };
    });
    /* nobody sees the skull under a full head of hair */
    if (!['none', 'bald'].includes(L.hair.s)) {
      const b = rig.b('skin'),
        b0 = b.g.length - (nu + 1) * (nv + 1);
      for (let j = 0, i = b0; j <= nv; j++)
        for (let k = 0; k <= nu; k++, i++) {
          const t = (k / nu) * 2 - 1,
            y = b.p[i * 3 + 1] / hh - HC.y / hh;
          if (y > hairline(L.hair.s, Math.sign(t) * PI * Math.pow(Math.abs(t), 1.45)) + 0.05) b.g[i] = partId('hidden');
        }
    }
  }
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? 1 : -1,
      R = hs.re * hh;
    rig.at('head');
    rig.part(
      'head',
      'skin',
      (b) => {
        b.t(HC.x - J.head.x + k * hs.w(-0.02) * 0.985 * hh, HC.y - J.head.y + (hs.EY - 0.005) * hh, HC.z - J.head.z - 0.035 * hh).ry(k * 0.42);
        b.surf(
          10,
          8,
          (u, w) => {
            const a = u * TAU,
              q = w * PI,
              e = Math.sin(q);
            return [
              k * (0.02 + 0.018 * Math.cos(q)) * hh,
              Math.cos(a) * e * 0.092 * hh * (1 + 0.12 * Math.cos(a)),
              Math.sin(a) * e * 0.056 * hh * (1 + 0.1 * Math.cos(a)) - 0.01 * hh,
            ];
          },
          { flip: k < 0 },
        );
        b.col(blush.clone().multiplyScalar(0.7));
        b.surf(
          8,
          4,
          (u, w) => {
            const a = u * TAU,
              e = 0.3 + 0.7 * w;
            return [k * 0.0392 * hh - k * 0.006 * hh * (1 - w), Math.cos(a) * e * 0.05 * hh + 0.008 * hh, Math.sin(a) * e * 0.028 * hh - 0.01 * hh];
          },
          { flip: k > 0 },
        );
      },
      skin,
    );
    /* the front of the ball only. The point's colour is the iris, its place on the ball says where the pupil is */
    rig.at('eyes');
    rig.part(
      `eye${s}`,
      'eye',
      (b) => {
        b.surf(18, 14, (u, w) => {
          const a = (u - 0.5) * PI * 1.24,
            q = (w - 0.5) * PI;
          return [Math.sin(a) * Math.cos(q) * R, Math.sin(q) * R, Math.cos(a) * Math.cos(q) * R];
        });
      },
      L.eye || '#5a4632',
    );
    {
      const b = rig.b('eye'),
        n = 19 * 15;
      for (let i = b.p.length / 3 - n; i < b.p.length / 3; i++) {
        const x = (b.p[i * 3] - J[`eye${s}`].x) / R,
          y = (b.p[i * 3 + 1] - J[`eye${s}`].y) / R,
          z = b.p[i * 3 + 2] - J[`eye${s}`].z;
        b.u[i * 2] = z < 0 ? (x < 0 ? 0 : 1) : 0.5 + x * 0.5;
        b.u[i * 2 + 1] = 0.5 + y * 0.5;
      }
    }
    rig.at('lids');
    const lidc = skin.clone().lerp(blush, 0.2).multiplyScalar(0.86),
      Rl = R * 1.075;
    const lid = (e0: number, e1: number, dir: number) => (b: Builder) => {
      b.surf(
        16,
        8,
        (u, w) => {
          const a = (u - 0.5) * PI * 1.12,
            el = lerp(e0 + dir * 0.13 * (1 - Math.cos(a)) * -1, e1, w);
          return [Math.sin(a) * Math.cos(el) * Rl, Math.sin(el) * Rl, Math.cos(a) * Math.cos(el) * Rl];
        },
        { flip: dir < 0 },
      );
    };
    rig.part(`lid${s}`, 'skin', lid(0.5, 1.75, 1), lidc);
    rig.part(
      'head',
      'skin',
      (b) => {
        b.t(J[`eye${s}`].x - J.head.x, J[`eye${s}`].y - J.head.y, J[`eye${s}`].z - J.head.z);
        lid(-0.56, -1.7, -1)(b);
      },
      lidc,
    );
    rig.at('lash');
    rig.part(
      `lid${s}`,
      'hair',
      (b) => {
        const pts: number[][] = [];
        for (let i = 0; i <= 12; i++) {
          const a = (i / 12 - 0.5) * PI * 0.92,
            el = 0.5 - 0.13 * (1 - Math.cos(a)),
            q = Rl * 1.012;
          pts.push([Math.sin(a) * Math.cos(el) * q, Math.sin(el) * q, Math.cos(a) * Math.cos(el) * q]);
        }
        b.tube(pts, (t) => (0.004 + 0.0075 * Math.sin(t * PI) * (fem ? 1.25 : 0.9)) * hh, 5);
      },
      '#1a1210',
    );
    rig.at('brow');
    rig.part(
      `brow${s}`,
      'hair',
      (b) => {
        const bt = (L.browT ?? 1) * 0.0165 * hh,
          pts: number[][] = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8,
            x = k * lerp(-0.078, 0.088, t),
            yy = 0.012 * Math.sin(t * PI * 0.8) - 0.014 * t * t;
          const wx = k * (hs.EX + 0.005) + x;
          pts.push([x * hh, yy * hh, (hs.fz(wx, hs.EY + 0.128 + yy) - hs.fz(hs.EX, hs.EY + 0.128) + 0.002) * hh]);
        }
        b.tube(pts, (t) => bt * (0.45 + 0.75 * Math.sin(Math.min(1, 0.25 + t * 0.9) * PI)), 6);
      },
      L.brow || L.hair.c,
    );
  }
  {
    // mouth: lips weighted to corner / upper / lower bones, dark interior and teeth hidden until they part
    const mw = kid ? 0.092 : 0.108,
      my = -0.265,
      bw = (s: number, m: BoneName, k: number): W => {
        const c = Math.pow(Math.abs(s), 2.2);
        return [
          ['head', 1 - k],
          [m, k * (1 - c)],
          [s > 0 ? 'mL' : 'mR', k * c],
        ];
      };
    const pt = (s: number, dy: number, dz: number) => {
      const x = s * mw,
        y = my + dy + 0.006 * s * s;
      return hp([x, y, hs.fz(x, y) + dz]);
    };
    const th2 = (s: number) => Math.sqrt(Math.max(0.012, 1 - s * s));
    const NU = 14;
    rig.at('mouth');
    const lip = lc,
      edge = skin.clone().lerp(lc, 0.35);
    rig.grid(
      'skin',
      NU,
      4,
      (u, w) => {
        const s = u * 2 - 1,
          t = th2(s),
          cu = 1 - 0.3 * Math.exp(-((s / 0.16) ** 2));
        const dy = lerp(0.034 * t * cu, 0, w),
          dz = 0.0035 + 0.0115 * Math.sin(w * PI * 0.85 + 0.1) * t;
        return { p: pt(s, dy, dz), w: bw(s, 'mU', smooth(0, 1, w)), c: w < 0.2 ? edge : lip };
      },
      true,
    );
    rig.grid(
      'skin',
      NU,
      4,
      (u, w) => {
        const s = u * 2 - 1,
          t = th2(s);
        const dy = lerp(-0.001, -0.042 * t, w),
          dz = 0.0035 + 0.0155 * Math.sin((1 - w) * PI * 0.85 + 0.1) * t;
        return { p: pt(s, dy, dz), w: bw(s, 'mD', smooth(1.15, 0.2, w)), c: w > 0.8 ? edge : lip };
      },
      true,
    );
    rig.at('teeth');
    const dk = new THREE.Color('#1c0708'),
      tooth = new THREE.Color('#d9d2c2');
    rig.grid(
      'skin',
      NU,
      1,
      (u, w) => {
        const s = u * 2 - 1;
        return { p: pt(s * 0.985, w ? -0.0015 : 0.0005, 0.0022), w: bw(s, w ? 'mD' : 'mU', 1), c: dk };
      },
      true,
    );
    rig.grid(
      'skin',
      NU,
      1,
      (u, w) => {
        const s = (u * 2 - 1) * 0.72;
        return {
          p: pt(s, w ? -0.0004 : 0.0006, 0.0032),
          w: w
            ? [
                ['mU', 0.72],
                ['mD', 0.28],
              ]
            : [['mU', 1]],
          c: tooth,
        };
      },
      true,
    );
  }
  rig.at('hair');
  hair(rig, L, hs, hp, hh, J, H, r, nb0, lod);
  rig.at('gear');
  gear(rig, L, hs, hp, hh, J, HC, H, nb0, B, shX, T0, TW, X, Z);
  const gb = rig.buf.glass,
    S = rig.soup();
  let glass: Glass | null = null;
  if (gb?.i.length) {
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(gb.p, 3));
    ge.setAttribute('normal', new THREE.Float32BufferAttribute(gb.n, 3));
    ge.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(gb.si, 4));
    ge.setAttribute('skinWeight', new THREE.Float32BufferAttribute(gb.sw, 4));
    ge.setIndex(gb.i);
    glass = {
      geo: ge,
      mat: patch(
        new THREE.MeshStandardMaterial({
          color: L.glasses?.tint ? 0x2a1c10 : 0xbfd4d8,
          roughness: 0.16,
          metalness: 0.1,
          transparent: true,
          opacity: L.glasses?.tint ? 0.72 : 0.2,
          depthWrite: false,
        }),
        { nodeep: true },
      ),
    };
  }
  const tex = canvasTex(cv),
    /* the outside of whatever they wear, for hands that rest on it */
    out = th + (L.jacket ? 0.006 + (L.jacket.fit ?? 0.3) * 0.013 : 0),
    skinAt = (y: number, k: number) => {
      const t = clamp((y - T0) / TW),
        be = (L.belly || 0) * Math.exp(-(((t - 0.3) / 0.22) ** 2)),
        bu = fem * 0.012 * Math.exp(-(((t - 0.7) / 0.1) ** 2)),
        fl = L.jacket ? 0.006 : L.top.flare || 0,
        hipped = y < legY ? 0.01 : 0;
      return k === 0
        ? (X(t) * B + out + fl * 0.5 + be * 0.45 + hipped) * H
        : (Z(t) * B + out + fl * 0.4 + be * 0.6 + bu * 0.6 + (k === 1 ? 1 : -1) * (be * 0.5 + bu * 0.5 - 0.004)) * H;
    };
  return {
    L,
    J,
    hh,
    soup: S,
    lods: null,
    geo: geometry(pack(S)),
    glass,
    tex,
    cv,
    mat: bodyMaterial(tex),
    inv: BN.map((n) => new THREE.Matrix4().makeTranslation(-J[n].x, -J[n].y, -J[n].z)),
    dim: {
      up,
      lo,
      th: legY - knee,
      sh: knee - ank,
      foot: ank,
      ear: [HC.x - J.head.x + hs.w(-0.02) * 0.985 * hh, HC.y - J.head.y + (hs.EY - 0.005) * hh, HC.z - J.head.z - 0.035 * hh],
      hand: H * (kid ? 0.98 : 0.94) * (1 - fem * 0.06),
      wide: (y) => skinAt(y, 0),
      front: (y) => skinAt(y, 1),
      back: (y) => skinAt(y, 2),
      mouth: [J.mU.x, J.mU.y, J.mU.z],
    },
  };
}
/** one more of the same person: bones of their own, everything else shared */
export function instance(S: Shape): Built {
  const bones = {} as Record<BoneName, THREE.Bone>,
    root = new THREE.Group(),
    J = S.J;
  for (const n of BN) {
    const b = new THREE.Bone();
    b.name = n;
    bones[n] = b;
    const p = PAR[n];
    b.position.copy(J[n]);
    if (p) {
      b.position.sub(J[p]);
      bones[p].add(b);
    } else root.add(b);
  }
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(
      BN.map((n) => bones[n]),
      S.inv,
    ),
    meshes: THREE.SkinnedMesh[] = [],
    H = S.L.h;
  for (const [g, m] of [[S.geo, S.mat], ...(S.glass ? [[S.glass.geo, S.glass.mat]] : [])] as [THREE.BufferGeometry, THREE.Material][]) {
    const o = new THREE.SkinnedMesh(g, m);
    o.castShadow = m === S.mat;
    o.receiveShadow = true;
    /* big enough for raised arms, for sitting and for lying down */
    o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H * 0.5, 0), H * 0.85);
    root.add(o);
    o.bind(sk, new THREE.Matrix4());
    meshes.push(o);
  }
  return { root, bones, J, L: S.L, hh: S.hh, meshes, mats: S.glass ? [S.mat, S.glass.mat] : [S.mat], dim: S.dim, shape: S };
}
export const buildCharacter = (L: Look): Built => instance(shapeOf(L));

/** how low the hair comes, all round the head */
const hairline = (S: string, a: number) => {
  const q = Math.abs(a);
  return S === 'bald'
    ? q < 1.15
      ? 0.6
      : lerp(0.06, 0.12, smooth(1.2, 2.6, q))
    : q < 0.75
      ? 0.285 - 0.03 * Math.cos(q * 4)
      : q < 1.2
        ? lerp(0.27, 0.05, smooth(0.75, 1.15, q))
        : q < 1.6
          ? lerp(0.05, -0.05, smooth(1.2, 1.6, q))
          : lerp(-0.05, -0.34, smooth(1.6, 2.4, q));
};
function hair(
  rig: Rig,
  L: Look,
  hs: HeadShape,
  hp: (q: number[]) => number[],
  hh: number,
  J: any,
  H: number,
  r: ReturnType<typeof rng>,
  nb0: number,
  lod: number,
) {
  const S = L.hair.s,
    c0 = new THREE.Color(L.hair.c),
    c1 =
      S === 'big' || !L.hair.c2
        ? new THREE.Color(L.hair.c).lerp(new THREE.Color('#ffd9a8'), 0.1)
        : new THREE.Color(L.hair.c).lerp(new THREE.Color(L.hair.c2), 0.6),
    dark = c0.clone().multiplyScalar(0.45),
    tmp = new THREE.Color();
  const hd: W = [['head', 1]];
  if (S === 'none') return;
  const hl = (a: number) => hairline(S, a);
  const cap = (thk: (a: number, v: number) => number, top = 0.5, lo = 0) =>
    rig.grid('hair', Math.round(48 * Math.sqrt(lod)), Math.round(18 * Math.sqrt(lod)), (u, v) => {
      const a = (u * 2 - 1) * PI,
        y0 = hl(a) + lo,
        y = lerp(y0, top, Math.pow(v, 0.8));
      const p = hs.p(a, Math.min(y, 0.4999), thk(a, v));
      return {
        p: hp(p),
        w: hd,
        c: tmp
          .copy(dark)
          .lerp(c0, 0.35 + 0.5 * noise2(a * 14, y * 5))
          .clone(),
      };
    });
  const hatted = !!L.hat; /** a tapered clump that follows the skull until it runs out, then hangs */
  const lock = (
    a0: number,
    y0: number,
    a1: number,
    y1: number,
    w: number,
    o: { th?: number; off?: number; flick?: number; wave?: number; c?: THREE.Color; out?: number; n?: number; root?: number } = {},
  ) => {
    const n = Math.max(4, Math.round((o.n || 8) * Math.sqrt(lod))),
      P: THREE.Vector3[] = [],
      th = o.th ?? 0.028,
      ph = r() * 6;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        y = lerp(y0, y1, t),
        a = lerp(a0, a1, t) + (o.wave || 0) * Math.sin(t * 11 + ph) * t;
      const yy = Math.max(y, -0.17),
        off = Math.min(
          (o.off ?? 0.035) + (o.out || 0) * Math.sin(t * PI * 0.8) + (o.flick || 0) * Math.pow(t, 4),
          hatted ? 0.006 + 0.09 * smooth(0.2, -0.05, y) : 9,
        );
      const q = hs.p(a, Math.min(yy, 0.495), off);
      P.push(new THREE.Vector3(q[0] * (y < -0.17 ? 1 - (-0.17 - y) * 0.25 : 1), y < yy ? q[1] + (y - yy) : q[1], q[2]));
    }
    tube(P, w, th, (o.c || (r() < 0.4 ? c1 : c0)).clone().multiplyScalar(r.r(0.9, 1.06)), o.root ?? 0.62);
  };
  const tube = (P: THREE.Vector3[], w: number, th: number, cl: THREE.Color, root: number) => {
    const n = P.length - 1,
      seg = 4,
      T = new THREE.Vector3(),
      N = new THREE.Vector3(),
      Bn = new THREE.Vector3();
    /* only the outside of it: the side towards the head is never seen */
    rig.at('locks').locks.push([rig.b('hair').p.length / 3, seg, n]);
    rig.grid('hair', seg, n, (u, v) => {
      const i = Math.round(v * n),
        A = P[Math.max(0, i - 1)],
        Bq = P[Math.min(n, i + 1)],
        C = P[i];
      T.subVectors(Bq, A).normalize();
      N.set(C.x, C.y * 0.4, C.z).normalize();
      Bn.crossVectors(T, N).normalize();
      N.crossVectors(Bn, T);
      const q = -0.32 + u * (PI + 0.64),
        k = Math.sin(Math.min(1, 0.28 + v * 0.55) * PI) * (v > 0.99 ? 0.12 : 1),
        x = Math.cos(q) * w * k,
        z = Math.sin(q) * (hatted && C.y > 0.02 ? Math.min(th, 0.012) : th) * k;
      return {
        p: hp([C.x + Bn.x * x + N.x * z, C.y + Bn.y * x + N.y * z, C.z + Bn.z * x + N.z * z]),
        w: hd,
        c: tmp
          .copy(cl)
          .multiplyScalar(lerp(root, 1.08, Math.pow(v, 0.6)) * (0.9 + 0.1 * Math.sin(q)))
          .clone(),
      };
    });
    rig.at('hair');
  };
  /** a darker layer beneath the clumps so gaps read as shadowed hair, never as scalp */
  const under = (a0: number, y1: number, off = 0.02, k = 0.6) =>
    rig.grid('hair', Math.round(34 * Math.sqrt(lod)), 8, (u, v) => {
      const a = lerp(a0, TAU - a0, u),
        q = a > PI ? a - TAU : a,
        y = lerp(0.4, y1, v),
        yy = Math.max(y, -0.17),
        p = hs.p(q, yy, off + 0.006 * Math.sin(v * PI));
      if (y < yy) {
        const m = 1 - (yy - y) * 0.25;
        p[0] *= m;
        p[1] += y - yy;
      }
      return {
        p: hp(p),
        w: hd,
        c: tmp
          .copy(c0)
          .multiplyScalar(k * (0.78 + 0.4 * noise2(q * 26, y * 2.5)))
          .clone(),
      };
    });
  const N = (n: number) => Math.round(n * (lod < 0.9 ? 0.55 : 1) * (L.hair.n ?? 1)),
    hat = !!L.hat;
  /** strands fanning out from the whorl, so the top and the back of a head never read as a bare dome */
  const crown = (n: number, off: number, y1 = 0.16, w = 0.07, back = 0, th = 0.026) => {
    if (hatted) return;
    for (let i = 0; i < N(n); i++) {
      const q = ((i + r() * 0.6) / N(n)) * TAU - PI,
        f = Math.abs(q);
      lock(
        q + 0.35 * Math.sign(q),
        0.492 - r() * 0.012,
        q,
        (f < 0.9 ? 0.34 : y1) + r.r(-0.05, 0.05) - back * smooth(1.6, 2.8, f),
        w * r.r(0.85, 1.2),
        {
          off: off + r() * 0.012,
          th,
          n: 7,
          root: 0.86,
          c: c0
            .clone()
            .lerp(c1, r() * 0.5)
            .multiplyScalar(r.r(0.92, 1.05)),
        },
      );
    }
  };
  if (S === 'wave') {
    cap((a, v) => 0.02 + 0.035 * smooth(0, 0.4, v));
    under(1.0, -0.5);
    crown(34, 0.052, 0.2, 0.072, 0.1);
    for (let i = 0; i < N(74); i++) {
      const t = i / N(74),
        a = lerp(0.92, TAU - 0.92, t),
        q = a > PI ? a - TAU : a;
      lock(
        lerp(Math.abs(q) < 1.7 ? 0.1 : q * 0.8, q, 0.4),
        0.47 - r() * 0.05,
        q + r.r(-0.08, 0.08),
        -0.6 + r.r(-0.07, 0.07) + 0.06 * Math.cos(q),
        0.07,
        { off: 0.055 + r() * 0.025, flick: r.r(0.02, 0.13), th: 0.044, out: 0.055, wave: 0.075, n: 13 },
      );
    }
    for (const s of [1, -1])
      for (let i = 0; i < N(9); i++) {
        const t = i / N(9);
        lock(0.12 + s * 0.05, 0.482, s * lerp(0.42, 1.0, t), lerp(0.24, 0.02, t) + r.r(-0.02, 0.02), 0.058, {
          off: 0.06,
          th: 0.03,
          flick: 0.06,
          out: 0.03,
          wave: 0.03,
        });
      }
  } else if (S === 'bob' || S === 'bobr') {
    crown(34, 0.05, 0.2, 0.07, 0.1);
    cap((a, v) => 0.018 + 0.03 * smooth(0, 0.4, v));
    const pr = S === 'bobr' ? 0.02 : 0.32,
      len = S === 'bobr' ? -0.4 : -0.47;
    under(1.16, len + 0.05);
    for (let i = 0; i < N(78); i++) {
      const t = i / N(78),
        a = lerp(1.2, TAU - 1.2, t),
        q = a > PI ? a - TAU : a;
      const st = Math.abs(q) < 1.7 ? pr * 0.5 : q * lerp(0.8, 1, smooth(1.7, 2.9, Math.abs(q)));
      /* the front strands are tucked back, so a cheek and both eyes stay clear from the side */ lock(
        lerp(st, q, Math.abs(q) < 1.7 ? 0.58 : 0.35),
        0.47 - r() * 0.05,
        q + r.r(-0.06, 0.06),
        len + r.r(-0.05, 0.06) + 0.05 * Math.cos(q),
        0.066,
        { off: 0.05 + r() * 0.02, flick: S === 'bobr' ? -0.05 : r.r(-0.01, 0.11), th: 0.044, out: 0.045, wave: S === 'bobr' ? 0.01 : 0.028, n: 12 },
      );
    }
    for (let i = 0; i < N(17); i++) {
      const t = i / N(17),
        a = lerp(-0.72, 0.72, t);
      lock(pr + (a - pr) * 0.35, 0.475, a + r.r(-0.05, 0.05), 0.15 + r.r(-0.03, 0.05) + 0.03 * Math.abs(a), 0.05, {
        off: 0.055,
        th: 0.026,
        flick: 0.02,
      });
    }
  } else if (S === 'mop') {
    crown(32, 0.05, 0.12, 0.064, 0.2, 0.028);
    cap((a, v) => 0.02 + 0.03 * v);
    for (let i = 0; i < N(70); i++) {
      const q = r.r(-PI, PI),
        f = Math.abs(q),
        y1 = f < 0.8 ? 0.15 : f < 1.4 ? lerp(0.12, -0.12, inv01(0.8, 1.3, f)) : -0.3;
      lock(q * 0.55 + 0.3, hat ? 0.32 : 0.485 - r() * 0.09, q + r.r(-0.18, 0.18), y1 + r.r(-0.05, 0.05), 0.055, {
        off: hat ? 0.026 : 0.048 + r() * 0.02,
        flick: r.r(0, 0.05),
        th: hat ? 0.018 : 0.028,
      });
    }
    if (!hat) lock(2.6, 0.49, 2.2, 0.42, 0.03, { off: 0.09, flick: 0.12 });
  } else if (S === 'afro') {
    cap((a, v) => 0.03 + 0.085 * smooth(0, 0.35, v) + 0.03 * smooth(0.55, 1, v) + 0.012 * noise2(a * 9, v * 18));
    const m = N(280);
    for (let i = 0; i < m; i++) {
      const t = (i + 0.5) / m,
        a = i * 2.39996,
        v = 1 - t;
      const aa = ((a + PI) % TAU) - PI,
        y0 = hl(aa),
        y = lerp(y0 + 0.01, 0.5, Math.pow(v, 0.75)),
        of = 0.022 + 0.085 * smooth(0, 0.35, v) + 0.03 * smooth(0.55, 1, v),
        q = hp(hs.p(aa, Math.min(y, 0.499), of)),
        R = r.r(0.032, 0.044) * hh;
      const cl = c0.clone().multiplyScalar(r.r(0.88, 1.14));
      rig.grid('fuzz', 6, 4, (u, w) => {
        const p = u * TAU,
          z = (w - 0.5) * PI;
        return { p: [q[0] + Math.sin(p) * Math.cos(z) * R, q[1] + Math.sin(z) * R, q[2] + Math.cos(p) * Math.cos(z) * R], w: hd, c: cl };
      });
    }
  } else if (S === 'braids') {
    crown(30, 0.034, 0.12, 0.066, 0.2, 0.02);
    cap((a, v) => 0.016 + 0.028 * smooth(0, 0.4, v) - 0.02 * Math.exp(-((a / 0.05) ** 2)) * (Math.abs(a) < PI / 2 ? 1 : 1));
    for (const s of [1, -1]) {
      for (let i = 0; i < N(20); i++) {
        const t = i / N(20),
          a = lerp(0.1, 2.95, t);
        lock(s * (0.03 + 0.05 * t), 0.485 - 0.05 * t, s * lerp(a, 1.75, 0.55), lerp(0.02, -0.2, t) + r.r(-0.02, 0.02), 0.055, {
          off: 0.036,
          th: 0.022,
        });
      }
      for (let i = 0; i < N(7); i++) lock(s * 0.02, 0.48, s * (0.25 + i * 0.1), 0.24 - i * 0.02, 0.04, { off: 0.034, th: 0.018 });
      /* each braid is looped up and tied beside the ear, the way it was done for school in 1951 */
      const p0 = hp([s * 0.37, -0.12, -0.03]),
        n = 15,
        long = 0.098 * H,
        wide = 0.03 * H,
        at = (t: number) => {
          const f = t * TAU;
          const o = wide * Math.sin(f);
          return new THREE.Vector3(p0[0] + s * (0.01 * H + 0.72 * o), p0[1] - (long * (1 - Math.cos(f))) / 2, p0[2] + 0.004 * H + 0.69 * o);
        },
        side = new THREE.Vector3(-0.69 * s, 0, 0.72);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.4) / n,
          C = at(t),
          T = at(t + 0.01)
            .sub(at(t - 0.01))
            .normalize(),
          Nn = new THREE.Vector3().crossVectors(side, T).normalize(),
          R = 0.0138 * H;
        for (const q of [-1, 1]) {
          const cl = c0.clone().multiplyScalar(r.r(0.78, 1.2));
          rig.grid('hair', 8, 5, (u, w) => {
            const a = u * TAU,
              b = (w - 0.5) * PI,
              X0 = Math.sin(a) * Math.cos(b),
              Y0 = Math.sin(b),
              Z0 = Math.cos(a) * Math.cos(b),
              v = C.clone()
                .addScaledVector(Nn, q * R * 0.42 + X0 * R * 0.8 + Y0 * q * R * 0.4)
                .addScaledVector(T, (q > 0 ? -R * 0.6 : 0) + Y0 * R * 1.1)
                .addScaledVector(side, Z0 * R * 0.75);
            return { p: [v.x, v.y, v.z], w: hd, c: cl.clone().multiplyScalar(0.8 + 0.25 * Y0) };
          });
        }
      }
      /* the bow */
      const K = at(0).add(new THREE.Vector3(s * 0.008 * H, -0.004 * H, 0.004 * H)),
        blob = (x: number, y: number, z: number, a: number, b: number, d: number) =>
          rig.grid('trim', 8, 5, (u, w) => {
            const f = u * TAU,
              e = (w - 0.5) * PI;
            return { p: [K.x + x + Math.sin(f) * Math.cos(e) * a, K.y + y + Math.sin(e) * b, K.z + z + Math.cos(f) * Math.cos(e) * d], w: hd };
          });
      rig.col.set(L.ribbon || '#8c2f2a');
      blob(0, 0, 0, 0.0085 * H, 0.0085 * H, 0.0085 * H);
      for (const q of [-1, 1]) {
        blob(s * 0.004 * H, 0.003 * H, q * 0.017 * H, 0.0045 * H, 0.0105 * H, 0.0125 * H);
        blob(s * 0.005 * H, -0.018 * H, q * 0.008 * H, 0.003 * H, 0.014 * H, 0.005 * H);
      }
    }
  } else if (S === 'big') {
    crown(44, 0.098, 0.16, 0.078, 0.22, 0.036);
    cap((a, v) => 0.03 + 0.06 * smooth(0, 0.5, v));
    const st = new THREE.Color(L.hair.c2 || '#e9c46a');
    for (let i = 0; i < N(84); i++) {
      const t = i / N(84),
        a = lerp(1.02, TAU - 1.02, t),
        q = a > PI ? a - TAU : a;
      const s = i % 14 === 3;
      lock(lerp(-0.4, q, 0.4), 0.49 - r() * 0.08, q + r.r(-0.12, 0.12), r.r(-0.72, -0.42) + 0.1 * Math.cos(q), r.r(0.05, 0.075), {
        off: s ? 0.142 : 0.075 + r() * 0.05,
        flick: s ? 0.1 : r.r(0.02, 0.14),
        th: s ? 0.03 : 0.04,
        out: 0.07,
        wave: s ? 0.05 : 0.11,
        c: s ? st : undefined,
        n: s ? 16 : 13,
        root: s ? 0.9 : 0.62,
      });
    }
    for (let i = 0; i < N(20); i++) {
      const t = i / N(20),
        a = lerp(-0.7, 0.75, t);
      lock(-0.5 + a * 0.25, 0.48, a + 0.12, 0.2 + r.r(-0.02, 0.1), 0.05, {
        off: i === 13 || i === 14 ? 0.156 : 0.1 + r() * 0.035,
        th: i === 13 || i === 14 ? 0.028 : 0.035,
        flick: 0.05,
        out: 0.05,
        wave: i === 13 || i === 14 ? 0.03 : 0.07,
        n: 12,
        c: i === 13 || i === 14 ? st : undefined,
        root: i === 13 || i === 14 ? 0.9 : 0.62,
      });
    }
  } else if (S === 'short' || S === 'crop' || S === 'side') {
    crown(34, 0.034, 0.1, 0.062, 0.2, 0.022);
    cap((a, v) => 0.016 + 0.025 * v);
    const cr = S === 'crop';
    for (let i = 0; i < N(76); i++) {
      const q = r.r(-PI, PI),
        f = Math.abs(q);
      if (hat && f < 0.7) continue;
      const y1 = f < 0.75 ? (cr ? 0.2 : 0.27) : f < 1.3 ? lerp(0.2, 0.0, inv01(0.75, 1.2, f)) : f < 1.75 ? -0.05 : -0.3;
      if (f < 0.75 && !cr) lock(q, 0.29, q * 0.8 + 0.25, 0.44, 0.05, { off: 0.05 + r() * 0.03, th: 0.03, flick: 0.02 });
      else
        lock(q * 0.7 + (cr ? 0.35 : 0.1), hat ? 0.25 : 0.47 - r() * 0.12, q + r.r(-0.1, 0.1), y1 + r.r(-0.03, 0.04), 0.052, {
          off: 0.032 + r() * 0.012,
          th: 0.022,
          flick: r.r(0, 0.02),
        });
    }
  } else if (S === 'bald') {
    rig.col.copy(c0);
    rig.grid('hair', 40, 8, (u, v) => {
      const a = lerp(1.2, TAU - 1.2, u),
        q = a > PI ? a - TAU : a,
        y = lerp(-0.26, 0.1, v);
      return { p: hp(hs.p(q, y, 0.02 * Math.sin(v * PI) + 0.004)), w: hd, c: c0.clone().multiplyScalar(0.8 + 0.3 * noise2(q * 20, y * 9)) };
    });
    for (let i = 0; i < N(44); i++) {
      const a = r.r(1.25, TAU - 1.25),
        q = a > PI ? a - TAU : a;
      lock(q - Math.sign(q) * 0.12, 0.1 - r() * 0.1, q + Math.sign(q) * 0.1, -0.22 + r.r(-0.05, 0.05), 0.042, {
        off: 0.03,
        th: 0.02,
        flick: 0.03,
        root: 0.9,
      });
    }
    const scalp = (x: number, z: number, off: number) => {
      const a = Math.atan2(x, z),
        R = Math.hypot(x, z);
      let lo = 0.02,
        hi = 0.4995;
      for (let k = 0; k < 18; k++) {
        const m = (lo + hi) / 2,
          q = hs.p(a, m, 0);
        if (Math.hypot(q[0], q[2]) > R) lo = m;
        else hi = m;
      }
      const q = hs.p(a, lo, off);
      return new THREE.Vector3(q[0], q[1], q[2]);
    };
    for (let i = 0; i < 17; i++) {
      const z = 0.2 - i * 0.021 + r.r(-0.006, 0.006),
        x1 = r.r(0.2, 0.31),
        P: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        P.push(scalp(lerp(-0.335, x1, t), z - 0.05 * Math.sin(t * PI) + 0.02 * t, 0.006 + 0.008 * Math.sin(t * PI)));
      }
      tube(P, 0.0115, 0.0045, c0.clone().multiplyScalar(r.r(0.86, 1.05)), 0.9);
    }
  } else if (S === 'bun' || S === 'pony') {
    crown(34, 0.036, 0.1, 0.066, 0.12, 0.022);
    cap((a, v) => 0.018 + 0.03 * smooth(0, 0.4, v));
    for (let i = 0; i < N(44); i++) {
      const q = r.r(-PI, PI),
        y0 = Math.max(hl(q) + 0.02, -0.25);
      lock(q, y0, PI * Math.sign(q || 1) * 0.96, L.badge ? -0.08 : S === 'bun' ? 0.3 : 0.22, 0.05, { off: 0.03, th: 0.02 });
    }
    if (L.badge)
      for (let i = 0; i < N(26); i++) {
        const q = r.s() * r.r(0.3, 1.5);
        lock(q * 0.4 + 0.25, 0.47 - r() * 0.04, q, lerp(0.24, -0.02, smooth(0.6, 1.4, Math.abs(q))) + r.r(-0.03, 0.03), 0.06, {
          off: 0.045,
          th: 0.026,
          flick: 0.02,
          out: 0.02,
        });
      }
    const low = L.badge ? -0.1 : 0.27,
      c = hp([0, low, -0.47]);
    if (S === 'bun')
      for (let i = 0; i < 16; i++) {
        const a = r() * TAU,
          b = r.r(-1, 1),
          R = 0.095 * hh;
        rig.grid('hair', 6, 4, (u, w) => {
          const p = u * TAU,
            z = (w - 0.5) * PI,
            k = 0.055 * hh;
          return {
            p: [
              c[0] + Math.cos(a) * R * 0.6 + Math.sin(p) * Math.cos(z) * k,
              c[1] + b * R * 0.5 + Math.sin(z) * k,
              c[2] - Math.abs(Math.sin(a)) * R * 0.5 + Math.cos(p) * Math.cos(z) * k,
            ],
            w: hd,
            c: c0.clone().multiplyScalar(r.r(0.8, 1.15)),
          };
        });
      }
    else
      for (let i = 0; i < 14; i++) {
        const dx = r.r(-0.04, 0.04) * hh,
          ln = r.r(0.42, 0.6) * hh;
        rig.grid(
          'hair',
          5,
          6,
          (u, w) => {
            const a = u * TAU,
              R = 0.035 * hh * Math.sin(Math.min(1, 0.25 + 0.7 * w) * PI) + 0.003 * hh;
            return {
              p: [
                c[0] + dx * (0.4 + w) + Math.sin(a) * R,
                c[1] - ln * w * w * 0.9 + 0.05 * hh * w,
                c[2] - 0.12 * hh * Math.sin(w * PI * 0.6) + Math.cos(a) * R,
              ],
              w: hd,
              c: c0.clone().multiplyScalar(0.7 + 0.45 * w),
            };
          },
          true,
        );
      }
  }
  if (L.beard) {
    const bc = new THREE.Color(L.beard);
    const reg = (q: number) => lerp(-0.2, 0.0, smooth(0.45, 1.25, Math.abs(q)));
    rig.grid('hair', 40, 10, (u, v) => {
      const a = lerp(-1.5, 1.5, u),
        y = lerp(-0.495, reg(a), v),
        mo = Math.exp(-((a / 0.34) ** 2) - ((y + 0.265) / 0.05) ** 2);
      return {
        p: hp(hs.p(a, y, (0.012 + 0.032 * Math.sin(clamp(v * 1.15) * PI)) * (1 - mo) - 0.012 * mo)),
        w: hd,
        c: bc.clone().multiplyScalar(0.45 + 0.3 * noise2(a * 30, y * 20)),
      };
    });
    for (let i = 0; i < N(74); i++) {
      const a = r.r(-1.35, 1.35),
        y0 = lerp(reg(a) - 0.03, -0.36, r());
      if (Math.abs(a) < 0.36 && y0 > -0.34) continue;
      lock(a, y0, a * 0.92, y0 - r.r(0.09, 0.15), 0.028, { off: 0.03, th: 0.016, flick: 0.012, c: bc, n: 5 });
    }
  }
  if (L.stache || L.beard) {
    const bc = new THREE.Color(L.stache || L.beard);
    for (const s of [1, -1])
      for (let i = 0; i < 6; i++)
        lock(s * 0.03, -0.196 - i * 0.003, s * (0.3 + i * 0.045), -0.245 - i * 0.012, 0.02, { off: 0.016, th: 0.016, c: bc, n: 6 });
  }
}
const inv01 = (a: number, b: number, v: number) => clamp((v - a) / (b - a));

function gear(
  rig: Rig,
  L: Look,
  hs: HeadShape,
  hp: (q: number[]) => number[],
  hh: number,
  J: any,
  HC: THREE.Vector3,
  H: number,
  nb0: number,
  B: number,
  shX: number,
  T0: number,
  TW: number,
  X: any,
  Z: any,
) {
  const hd: W = [['head', 1]];
  const T = L.hat;
  if (T) rig.at('hat');
  if (T?.s === 'beanie') {
    rig.col.set(T.c);
    const rib = (a: number) => 1 + 0.02 * Math.sin(a * 34);
    rig.grid('fuzz', 68, 18, (u, v) => {
      const a = (u * 2 - 1) * PI,
        y = lerp(0.17, 0.5, Math.pow(v, 0.8)),
        q = hs.p(a, Math.min(y, 0.4995), 0.075 * rib(a) + 0.03 * smooth(0.6, 1, v));
      q[1] += 0.045 * v;
      const st = T.c2 && v > 0.42 && v < 0.6;
      return { p: hp(q), w: hd, c: new THREE.Color(st ? T.c2 : T.c).multiplyScalar(0.8 + 0.2 * Math.sin(a * 34)) };
    });
    rig.grid('fuzz', 68, 6, (u, v) => {
      const a = (u * 2 - 1) * PI,
        q = hs.p(a, lerp(0.13, 0.25, v) - 0.02 * Math.cos(a), 0.085 * rib(a) + 0.022 * Math.sin(v * PI));
      return { p: hp(q), w: hd, c: new THREE.Color(T.c2 || T.c).multiplyScalar(0.75 + 0.25 * Math.sin(a * 34)) };
    });
    const c = hp([0, 0.63, -0.02]);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        z = 1 - (2 * (i + 0.5)) / 46,
        q = Math.sqrt(1 - z * z),
        R = 0.07 * hh;
      const o = [c[0] + Math.cos(a) * q * R, c[1] + z * R, c[2] + Math.sin(a) * q * R];
      rig.grid('fuzz', 5, 3, (u, w) => {
        const p = u * TAU,
          e = (w - 0.5) * PI,
          k = 0.035 * hh;
        return {
          p: [o[0] + Math.sin(p) * Math.cos(e) * k, o[1] + Math.sin(e) * k, o[2] + Math.cos(p) * Math.cos(e) * k],
          w: hd,
          c: new THREE.Color(T.c2 || '#fff').multiplyScalar(0.8 + (0.3 * ((i * 7) % 5)) / 5),
        };
      });
    }
  }
  if (T?.s === 'cap' || T?.s === 'patrol') {
    const c = new THREE.Color(T.c),
      c2 = new THREE.Color(T.c2 || T.c);
    rig.grid('trim', 40, 14, (u, v) => {
      const a = (u * 2 - 1) * PI,
        y = lerp(0.2, 0.5, Math.pow(v, 0.75)),
        q = hs.p(a, Math.min(y, 0.4995), 0.055 + 0.035 * Math.sin(v * PI * 0.8));
      q[1] += 0.03 * v;
      return { p: hp(q), w: hd, c: Math.abs(a) < 0.85 ? c : c2 };
    });
    rig.grid(
      'trim',
      20,
      6,
      (u, v) => {
        const a = (u - 0.5) * 1.9,
          e = hs.p(a, 0.21, 0.06),
          R = 1 + 0.52 * v * Math.cos(a * 0.9);
        return {
          p: hp([e[0] * (1 + 0.1 * v), 0.215 - 0.05 * v - 0.05 * (1 - Math.cos(a)) - 0.0 * v, e[2] * R]),
          w: hd,
          c: c.clone().multiplyScalar(0.8),
        };
      },
      true,
    );
    rig.grid('trim', 20, 6, (u, v) => {
      const a = (u - 0.5) * 1.9,
        e = hs.p(a, 0.21, 0.06),
        R = 1 + 0.52 * v * Math.cos(a * 0.9);
      return { p: hp([e[0] * (1 + 0.1 * v), 0.2 - 0.05 * v - 0.05 * (1 - Math.cos(a)), e[2] * R]), w: hd, c: c.clone().multiplyScalar(0.5) };
    });
  }
  if (L.glasses) {
    rig.at('specs');
    const z = hs.fz(0.12, hs.EY) + 0.055,
      G = L.glasses;
    for (const s of [1, -1]) {
      const cx = s * (hs.EX + 0.004),
        rx = 0.118,
        ry = G.round ? 0.112 : 0.092,
        pts: number[][] = [];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * TAU,
          e = G.round ? 1 : 0.72;
        const x = cx + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e) * rx,
          y = hs.EY - 0.008 + Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e) * ry * (Math.sin(a) < 0 && G.tint ? 1.15 : 1);
        pts.push([x * hh, (y + 0.5) * hh - (J.head.y - (HC.y - hh * 0.5)), (z - Math.abs(x) * 0.2 + 0.012) * hh + HC.z - J.head.z]);
      }
      rig.part(
        'head',
        'gloss',
        (b) => {
          b.tube(pts, 0.0085 * hh, 5, false);
          b.bar(pts[s > 0 ? 0 : 10][0], pts[5][1] - 0.04 * hh, pts[0][2], s * 0.4 * hh, pts[5][1] - 0.05 * hh, -0.02 * hh, 0.007 * hh, 5);
          if (s > 0) b.bar(0.045 * hh, pts[0][1] + 0.02 * hh, pts[10][2], -0.045 * hh, pts[0][1] + 0.02 * hh, pts[10][2], 0.007 * hh, 5);
        },
        G.c,
      );
      rig.part('head', 'glass', (b) => {
        b.quad(pts[1], pts[19], pts[0], pts[0]);
        for (let i = 1; i < 10; i++) b.quad(pts[i + 1], pts[19 - i], pts[20 - i], pts[i]);
      });
    }
  }
  rig.at('gear');
  if (L.phones) {
    const on = L.phones === 'on';
    const mk = (b: Builder) => {
      b.col('#26241f');
      const pts: number[][] = [];
      for (let i = 0; i <= 16; i++) {
        const a = lerp(-1.62, 1.62, i / 16);
        pts.push(on ? [Math.sin(a) * 0.445 * hh, Math.cos(a) * 0.585 * hh, 0] : [Math.sin(a) * 0.052 * H, 0, -Math.cos(a) * 0.05 * H]);
      }
      b.tube(pts, on ? 0.018 * hh : 0.0042 * H, 6);
      for (const s of [1, -1]) {
        b.push();
        if (on) b.t(s * 0.425 * hh, -0.05 * hh, 0).rz(PI / 2);
        else
          b.t(s * 0.05 * H, -0.004 * H, 0.012 * H)
            .ry(s * 0.5)
            .rx(PI / 2);
        const R = on ? 0.12 * hh : 0.021 * H;
        b.col('#d9682b');
        b.cyl(0, on ? (s > 0 ? -0.0 : -0.05 * hh) : -0.006 * H, 0, R, R, on ? 0.05 * hh : 0.012 * H, 16);
        b.col('#1b1a18');
        b.cyl(0, on ? -0.025 * hh : -0.009 * H, 0, R * 0.8, R * 0.8, on ? 0.05 * hh : 0.018 * H, 14);
        b.pop();
      }
    };
    if (on)
      rig.part('head', 'trim', (b) => {
        b.t(0, HC.y - J.head.y, HC.z - J.head.z - 0.02 * hh);
        mk(b);
      });
    else
      rig.part(
        'chest',
        'trim',
        (b) => {
          b.t(0, nb0 - J.chest.y - 0.002 * H, 0.012 * H);
          mk(b);
        },
        0xffffff,
        () => [['chest', 1]],
      );
  }
  if (L.pack)
    rig.at('pack').part('chest', 'fuzz', (b) => {
      const y = nb0 - J.chest.y - 0.04 * H,
        z = -(Z(0.7) * B + 0.012) * H;
      b.col(L.pack!);
      b.box(0, y - 0.23 * H, z - 0.045 * H, 0.17 * H, 0.23 * H, 0.085 * H, { r: 0.022 * H });
      b.box(0, y - 0.215 * H, z - 0.095 * H, 0.125 * H, 0.1 * H, 0.035 * H, { r: 0.012 * H });
      b.col('#e8dcc0');
      b.box(0, y - 0.15 * H, z - 0.1135 * H, 0.1 * H, 0.004 * H, 0.004 * H);
      b.col(new THREE.Color(L.pack!).multiplyScalar(0.55));
      for (const s of [1, -1]) {
        const pts: number[][] = [];
        for (let i = 0; i <= 10; i++) {
          const a = (i / 10) * PI;
          pts.push([s * 0.062 * H, y - 0.075 * H + Math.sin(a) * 0.105 * H, Math.cos(a) * ((Z(0.7) * B + 0.03) * H)]);
        }
        b.tube(pts, 0.0095 * H, 5, false);
      }
    });
  rig.at('gear');
  if (L.badge)
    rig.part('chest', 'gloss', (b) => {
      const y = nb0 - J.chest.y - 0.1 * H;
      b.col('#d8b04a');
      b.prism(
        [
          [0, -0.02],
          [0.013, -0.011],
          [0.016, 0.006],
          [0.008, 0.017],
          [-0.008, 0.017],
          [-0.016, 0.006],
          [-0.013, -0.011],
        ].map((p) => [p[0] * H + 0.052 * H, p[1] * H + y]),
        (Z(0.75) * B + 0.028) * H,
        (Z(0.75) * B + 0.034) * H,
      );
    });
  if (L.whistle)
    rig.part('chest', 'gloss', (b) => {
      const y = nb0 - J.chest.y;
      b.col('#6b5a3a');
      const pts: number[][] = [];
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * TAU;
        pts.push([Math.sin(a) * 0.045 * H, y - 0.01 * H - (0.5 + 0.5 * Math.cos(a)) * 0.085 * H, Math.cos(a) * 0.05 * H + 0.034 * H]);
      }
      b.tube(pts, 0.0016 * H, 4, false);
      b.col('#c9a24a');
      b.push()
        .t(0, y - 0.105 * H, 0.087 * H)
        .rz(PI / 2);
      b.cyl(0, -0.013 * H, 0, 0.0075 * H, 0.0075 * H, 0.026 * H, 10);
      b.pop();
    });
  if (L.ribbon && L.hair.s !== 'braids')
    rig.part(
      'head',
      'trim',
      (b) => {
        b.t(0, HC.y - J.head.y + 0.46 * hh, HC.z - J.head.z + 0.06 * hh);
        for (const s of [1, -1])
          b.surf(
            8,
            4,
            (u, w) => {
              const a = u * TAU;
              return [s * w * 0.16 * hh + 0.1 * hh, (0.03 + 0.05 * w) * hh * Math.cos(a) + 0.03 * hh, 0.02 * hh * Math.sin(a)];
            },
            {},
          );
      },
      L.ribbon,
    );
}

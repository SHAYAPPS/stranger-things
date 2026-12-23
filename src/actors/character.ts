import * as THREE from 'three';
import type { Manner } from './anim';
import { Builder } from '../gfx/builder';
import { patch } from '../gfx/materials';
import { canvasTex } from '../gfx/textures';
import { TAU, PI, clamp, curve, smooth, lerp, rng, canvas, noise2 } from '../core/util';
import type { Street, Walkon } from './street';
import { restOf, type Row } from './face';
import { beard, bow, covers, Groom, hair, hairline, hat, moustache } from './hair';
import { buildHead, headBones, HeadShape, paintFace, type Face } from './head';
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
  /** what makes this face theirs (see head.ts). Whatever is left out follows from age, build and seed */ face?: Partial<Face>;
  /** the face they have when nothing happens (see face.ts) */ rest?: Row;
  /** how they talk and how they wait (see anim.ts) */ manner?: Partial<Manner>;
  /** which way (see hair.ts): short crop side mop fade curly afro bald / bob bobr wave big braids loops bunches bun pony / none */ hair: {
    s: string;
    c: string;
    c2?: string;
    n?: number;
  };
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
    collar?: 'fur' | 'flat' | 'lapel' | 'hood' | 'none' | 'stand';
    collarC?: string;
    edge?: string;
    sleeve?: number;
  };
  skirt?: { p: Painter; len: number; flare: number };
  pants: { p: Painter; fit?: number; len?: number };
  /** `lane` are the ones you borrow at a bowling alley: two colours (`c`, `c2`). `sock` is a foot in a sock */ shoes?: {
    c: string;
    c2?: string;
    sole?: string;
    t?: 'sneaker' | 'boot' | 'shoe' | 'lane' | 'sock';
  };
  socks?: string;
  /** a blanket round the shoulders, held together in front: its color, and that of the band near the edge */ blanket?: [string, string];
  /** how many wristwatches: left, right */ watches?: [number, number];
  /** `patrol` a policeman's, `flat` tweed, `felt` a gentleman's with a brim, `sou` for rain on the lake */ hat?: {
    s: 'beanie' | 'cap' | 'patrol' | 'flat' | 'felt' | 'sou';
    c: string;
    c2?: string;
  };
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
  'jaw',
  /* cheeks, lower lids */
  'ckL',
  'ckR',
  'llL',
  'llR',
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
  jaw: 'head',
  ckL: 'head',
  ckR: 'head',
  llL: 'head',
  llR: 'head',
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
export type W = [BoneName, number][];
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
  wet: surf(0.34, 0.2),
  hair: surf(0.52, 1.7, 0.5),
  fuzz: surf(1, 1.5, 1.1),
  trim: surf(0.8, 1, 0.3),
  shoe: surf(0.55, 0.8),
  gloss: surf(0.28, 0.6, 0.65, KIND.metal),
};

export class Rig {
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
  /** generic grid with per-vertex weights in character space. With `rect` its uv (0..1, v down) lies in that piece of the sheet; `round`: the last column is the first one again */
  grid(
    k: string,
    nu: number,
    nv: number,
    f: (u: number, v: number) => { p: number[]; w: W; c?: THREE.Color; uv?: number[]; g?: Part },
    flip = false,
    rect?: RK,
    round = false,
  ) {
    const b = this.b(k),
      base = b.p.length / 3,
      W1 = nu + 1,
      R = rect ? RC[rect] : null,
      h = sheetId(rect);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = f(i / nu, j / nv);
        b.p.push(q.p[0], q.p[1], q.p[2]);
        b.n.push(0, 0, 0);
        if (R) b.u.push((R[0] + 2 + q.uv[0] * (R[2] - 4)) / 1024, 1 - (R[1] + 2 + q.uv[1] * (R[3] - 4)) / 2048);
        else b.u.push(q.uv ? q.uv[0] : i / nu, q.uv ? q.uv[1] : j / nv);
        const c = q.c || this.col;
        b.c.push(c.r, c.g, c.b);
        b.g.push(q.g ? partId(q.g) : this.cur);
        b.h.push(h);
        this.wt(b, q.w);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = base + j * W1 + i;
        flip ? b.i.push(q, q + W1, q + W1 + 1, q, q + W1 + 1, q + 1) : b.i.push(q, q + W1 + 1, q + W1, q, q + 1, q + W1 + 1);
      }
    this.norm(b, base, nv + 1, W1, round);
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
  /** where the neck begins, and how far out whatever goes round it has to be to clear the collar */ throat: [number, number];
}
/** what somebody looks like: made once, shared by everybody who looks like that */
export interface Shape {
  L: Look;
  J: Record<BoneName, THREE.Vector3>;
  hh: number;
  dim: Dim;
  /** the face when nothing happens, and how far the upper lid has to come down */ rest: Row;
  lids: number;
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
  headBones(hs, hp, (n, q) => (J[n] = v(q[0], q[1], q[2])));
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
  /* whatever is only in front (buttons, pockets, badges) is not on the sleeves as well */
  const sp = L.jacket ? L.jacket.sp || (L.jacket.p as any).sleeve || L.jacket.p : L.top.sp || (L.top.p as any).sleeve || L.top.p;
  paint('slL', sp);
  paint('slR', sp);
  paint('leg', L.pants.p);
  paint('face', (g, w, h) => paintFace(g, w, h, hs));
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
  /** how thick cloth is at a height: loose on the body, close at the neck, or there is a hole round it */
  const close = (th: number, t: number, at = 0.004) => lerp(th, Math.min(th, at), smooth(0.86, 0.975, t)),
    /** half the width and half the depth of the body at a height (0 the hem, 1 the neck) under cloth of this thickness, and how far forward its middle is */
    girth = (t: number, th: number): [number, number, number] => {
      const q = Math.max(t, 0),
        be = (L.belly || 0) * Math.exp(-(((t - 0.3) / 0.22) ** 2)),
        bu = fem * 0.012 * Math.exp(-(((t - 0.7) / 0.1) ** 2));
      return [X(q) * B + th + be * 0.45, Z(q) * B + th + be * 0.6 + bu * 0.6, be * 0.5 + bu * 0.5 - 0.004];
    },
    tuckS = !!L.skirt && (L.top.hem ?? -0.02) >= 0.02,
    /* where the skirt is, for whatever hangs over it */
    sk = L.skirt && {
      y0: legY + 0.09 * H,
      y1: legY - L.skirt.len * H,
      at: (y: number): [number, number, number] => {
        const [a, b, z] = girth((y - T0) / TW, tuckS ? 0.012 : 0.003),
          t = clamp((legY + 0.05 * H - y) / (legY + 0.05 * H - (legY - L.skirt!.len * H))),
          f = L.skirt!.flare * Math.pow(t, 0.85) + 0.004 * smooth(0, 0.1, t);
        return [Math.max(a, 0.088 * hw * B) + f, Math.max(b, 0.064 * B) + f * 0.95, z * (1 - 0.7 * t)];
      },
    };
  const torso = (
    k: string,
    rect: RK,
    t0: number,
    t1: number,
    th: number,
    o: { open?: number; flare?: number; n?: number; over?: number; neck?: number } = {},
  ) => {
    const n = Math.round((o.n || 26) * Math.sqrt(lod)),
      rs: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const t = lerp(t1, t0, i / n),
        y = T0 + TW * t,
        fl = (o.flare || 0) * smooth(0.42, t0, t),
        fo = 0.0022 * smooth(0.6, 0.2, t);
      let [rx, rz, z] = girth(t, close(th, t, o.neck));
      rx += fl;
      rz += fl * 0.9;
      if (sk && o.over !== undefined && y < sk.y0 - 0.01 * H) {
        const q = sk.at(y);
        rx = Math.max(rx, q[0] + o.over);
        rz = Math.max(rz, q[1] + o.over + Math.abs(q[2] - z));
      }
      rs.push({
        y,
        z: z * H,
        rx: rx * H,
        rz: rz * H,
        n: 2.35,
        w: tw(y),
        v: 1 - (t - Math.min(t0, 0)) / (1 - Math.min(t0, 0)),
        a0: o.open ? o.open * smooth(1.02, 0.5, t) * 0.75 + o.open * 0.25 : undefined,
        a1: o.open ? TAU - (o.open * smooth(1.02, 0.5, t) * 0.75 + o.open * 0.25) : undefined,
        bulge: (a) => 1 + fo * Math.sin((y * 150) / H + Math.sin(a * 2) * 2.4) * 6 * (Math.abs(Math.sin(a)) * 0.6 + 0.4),
      });
    }
    /* the hem is turned under, so that nobody looks into an empty shell */
    const l = rs[rs.length - 1];
    if (!o.open) rs.push({ ...l, rx: l.rx - 0.006 * H, rz: l.rz - 0.006 * H, y: l.y + 0.004 * H });
    // map open jackets so u=.5 is the spine: a0>0 means arc runs right around the back
    rig.loft(k, rs, 36, rect);
  };
  rig.col.set(0xffffff);
  const hem = L.top.hem ?? -0.02,
    tuck = hem >= 0.02 && !L.skirt,
    th = tuckS ? 0.005 + (L.top.fit ?? 0.3) * 0.006 : 0.006 + (L.top.fit ?? 0.3) * (tuck ? 0.012 : 0.02);
  rig.at('body');
  torso('cloth', 'torso', hem, L.top.collar === 'roll' ? 0.985 : 0.972, th, { flare: L.top.flare, over: tuckS ? undefined : 0.006 });
  const jt0 = th + 0.006 + (L.jacket?.fit ?? 0.3) * 0.013;
  if (L.jacket) {
    /* a shirt under a jacket is only there where it can be seen */
    const b = rig.b('cloth'),
      wide = (L.jacket.open ?? 0.5) + 0.4,
      y0 = T0 + TW * ((L.jacket.hem ?? -0.05) + 0.1),
      y1 = T0 + TW * 0.86;
    for (let i = 0; i < b.g.length; i++)
      if (b.p[i * 3 + 1] > y0 && b.p[i * 3 + 1] < y1 && Math.abs(Math.atan2(b.p[i * 3], b.p[i * 3 + 2])) > wide) b.g[i] = partId('hidden');
    rig.at('jacket');
    const jt = jt0;
    const op = L.jacket.open ?? 0.5;
    torso('cloth', 'jack', L.jacket.hem ?? -0.05, 0.955, jt, { open: Math.max(0.03, op), flare: 0.006, over: 0.012, neck: 0.012 });
    if (L.jacket.edge) {
      for (const s of [1, -1]) {
        rig.col.set(L.jacket.edge);
        rig.grid('trim', 1, 18, (u, w) => {
          const t = lerp(L.jacket!.hem ?? -0.05, 0.93, w),
            y = T0 + TW * t,
            a = s * (op * smooth(1.02, 0.5, t) * 0.75 + op * 0.25 + (u - 0.5) * 0.09),
            e = 2 / 2.35,
            [gx, gz, z] = girth(t, close(jt, t, 0.012) + 0.0025);
          return {
            p: [gx * H * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e), y, gz * H * Math.pow(Math.abs(Math.cos(a)), e) + z * H],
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
  const nk = Math.sqrt(B),
    /** half as wide as the neck, and as the hole in the top, and in the jacket */
    nr = (kid ? 0.029 : 0.034 - fem * 0.004) * nk,
    rt = girth(0.972, close(th, 0.972))[0],
    rj = girth(0.955, 0.012)[0],
    /** 1 in front, 0 at the back: every collar sits lower in front */
    fore = (a: number) => 0.5 + 0.5 * Math.cos(a),
    /** something that goes round the neck: `f(a, w)` says how far out it is and how high, w across it. The third number is how much of it the chest carries */
    round = (
      k: string,
      c: string | THREE.Color,
      nu: number,
      nv: number,
      a0: number,
      a1: number,
      f: (a: number, w: number) => number[],
      shade?: (a: number, w: number) => number,
    ) => {
      const col = new THREE.Color(c);
      rig.grid(
        k,
        nu,
        nv,
        (u, w) => {
          const a = lerp(a0, a1, u),
            [R, y, q = 0.6] = f(a, w);
          return {
            p: [Math.sin(a) * R * H, nb0 + y * H, (Math.cos(a) * R * 0.95 - 0.004) * H],
            w: [
              ['chest', q],
              ['neck', 1 - q],
            ],
            c: shade ? col.clone().multiplyScalar(shade(a, w)) : col,
          };
        },
        false,
        undefined,
        a1 - a0 > TAU - 1e-3,
      );
    },
    /** a collar that stands up and folds over: `r` how wide where it stands, `h` how high, `fall` how far down at the back, `out` how far out, `tip` how far down and out its points come, `gap` how far open in front */
    folded = (
      k: string,
      c: string,
      o: { r: number; h: number; fall: number; out: number; tip: [number, number]; gap: number; thick?: number; base: number },
    ) =>
      round(k, c, 34, 9, o.gap, TAU - o.gap, (a, w) => {
        const q = Math.min(a, TAU - a),
          /* the points, in front */
          p = smooth(o.gap + 0.62, o.gap + 0.05, q),
          top = o.h - 0.014 * fore(a),
          tk = o.thick ?? 0.0025;
        if (w < 0.34) return [lerp(o.r - 0.002, o.r, w / 0.34), lerp(o.base - 0.012 * fore(a), top - 0.002, w / 0.34), 0.5];
        const t = (w - 0.34) / 0.66,
          R = lerp(o.r + o.out, o.tip[1], p),
          y = lerp(top - o.fall, o.tip[0], p);
        return [
          lerp(o.r, R, Math.sin(t * PI * 0.5)) + tk * Math.sin(t * PI),
          lerp(top, y, 1 - Math.cos(t * PI * 0.5)) + (tk + 0.002) * Math.sin(Math.min(1, t * 2.2) * PI),
          lerp(0.55, 0.95, Math.max(p, t * 0.6)),
        ];
      });
  const cc = L.top.collarC || '#888',
    shut = !!L.tie;
  rig.at('collar');
  if (L.top.collar === 'crew')
    round('trim', cc, 34, 6, -PI, PI, (a, w) => {
      const e = lerp(-0.5, PI * 0.9, w);
      return [lerp(rt + 0.003, nr + 0.0035, w) + 0.0052 * Math.sin(e), lerp(-0.013, 0.004, w) - 0.011 * fore(a) + 0.002 * Math.sin(e)];
    });
  else if (L.top.collar === 'roll')
    /* up, over and down again */
    round(
      'fuzz',
      cc,
      44,
      8,
      -PI,
      PI,
      (a, w) => {
        const rib = 1 + 0.018 * Math.sin(a * 22);
        if (w > 0.8) return [nr + 0.0035, 0.024 - 0.006 * fore(a), 0.4];
        const e = w / 0.8;
        return [
          (nr + 0.0065 + 0.0085 * Math.sin(lerp(0.35, PI * 0.98, e))) * rib + (rt - nr - 0.004) * (1 - smooth(0, 0.3, e)),
          lerp(-0.016, 0.028, e) - 0.008 * fore(a),
          0.55,
        ];
      },
      (a, w) => (0.86 + 0.14 * Math.sin(a * 22)) * (w < 0.12 ? 0.8 : 1),
    );
  else if (L.top.collar === 'shirt')
    folded('trim', cc, {
      r: nr + 0.0045,
      h: 0.022,
      fall: 0.021,
      out: 0.011,
      tip: shut ? [-0.036, 0.062] : [-0.034, 0.07],
      gap: shut ? 0.07 : 0.3,
      base: -0.014,
    });
  if (L.jacket) {
    const q = L.jacket.collarC || '#666',
      gap = Math.max(0.3, (L.jacket.open ?? 0.5) * 0.62);
    if (L.jacket.collar === 'fur')
      /* bunches of it, thicker at the back */
      round('fuzz', q, 44, 9, gap, TAU - gap, (a, w) => {
        const e = lerp(-0.7, PI * 1.05, w),
          m = 1 + 0.09 * Math.sin(a * 17) * Math.sin(w * 9) + 0.05 * Math.sin(a * 31 + w * 5),
          en = Math.sqrt(smooth(0, 0.22, Math.min(a, TAU - a) - gap + 0.03));
        return [rj + 0.002 - 0.004 * w + 0.021 * Math.sin(e) * m * en, -0.006 - 0.021 * fore(a) - 0.019 * Math.cos(e) * m * en, 0.75];
      });
    else if (L.jacket.collar === 'flat')
      folded('trim', q, {
        r: Math.max(rj - 0.004, nr + 0.012),
        h: 0.026,
        fall: 0.035,
        out: 0.026,
        tip: [-0.056, 0.088],
        gap,
        thick: 0.004,
        base: -0.02,
      });
    else if (L.jacket.collar === 'stand')
      round('trim', q, 34, 6, gap * 0.8, TAU - gap * 0.8, (a, w) => {
        const t = Math.min(1, w * 1.25),
          y = lerp(-0.02, 0.031, t) - 0.012 * fore(a);
        return w > 0.8
          ? [rj - 0.004 - (w - 0.8) * 0.015, y - (w - 0.8) * 0.1, 0.6]
          : [lerp(rj + 0.001, rj + 0.003, t) + 0.003 * Math.sin(t * PI), y, 0.6];
      });
    else if (L.jacket.collar === 'lapel') {
      folded('trim', q, {
        r: Math.max(rj - 0.005, nr + 0.01),
        h: 0.022,
        fall: 0.03,
        out: 0.02,
        tip: [-0.036, 0.075],
        gap: gap + 0.1,
        thick: 0.003,
        base: -0.02,
      });
      /* and the two halves in front, folded back down to the button */
      const op = L.jacket.open ?? 0.5,
        c = new THREE.Color(q);
      for (const s of [1, -1])
        rig.grid(
          'trim',
          6,
          14,
          (u, w) => {
            const t = lerp(0.42, 0.93, w),
              wide = 0.34 * Math.pow(smooth(0, 0.86, w), 0.8) * (1 - 0.35 * smooth(0.9, 1, w)),
              a = s * (op * smooth(1.02, 0.5, t) * 0.75 + op * 0.25 - 0.03 + u * wide),
              e = 2 / 2.35,
              [gx, gz, z] = girth(t, close(jt0, t, 0.012) + 0.004 + 0.004 * Math.sin(u * PI));
            return {
              p: [
                gx * H * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e),
                T0 + TW * t,
                gz * H * Math.pow(Math.abs(Math.cos(a)), e) + z * H,
              ],
              w: tw(T0 + TW * t),
              c: c.clone().multiplyScalar(u > 0.9 ? 0.8 : 1),
            };
          },
          s < 0,
        );
    } else if (L.jacket.collar === 'hood')
      /* it lies on the shoulders like a bag */
      round('trim', q, 34, 12, gap, TAU - gap, (a, w) => {
        const bk = 1 - fore(a),
          e = lerp(-0.55, PI * 1.12, w),
          en = Math.sqrt(smooth(0, 0.3, Math.min(a, TAU - a) - gap + 0.02)),
          R = 0.012 + 0.03 * bk;
        return [
          rj - 0.004 + (R * 0.5 + R * 0.95 * Math.sin(e)) * en,
          -0.012 - 0.012 * fore(a) - 0.016 * bk - (0.013 + 0.026 * bk) * Math.cos(e) * en + 0.004 * Math.sin(a * 5) * w,
          0.85,
        ];
      });
  }
  if (L.scarf) wrap(L.scarf);
  /** a scarf: once round the neck and once more over it, a knot, two ends */
  function wrap(c: string) {
    const R0 = Math.max(L.jacket ? rj - 0.006 : rt, nr + 0.006),
      col = new THREE.Color(c),
      front = (y: number) => {
        const t = (y - T0) / TW,
          g = girth(t, L.jacket && (L.jacket.open ?? 0.5) < 0.3 ? close(jt0, t, 0.012) : close(th, t));
        return (g[1] + g[2]) * H;
      };
    rig.at('scarf');
    for (const [y, r, thk, tilt, ph] of [
      [-0.004, R0 + 0.004, 0.0125, 0.02, 0],
      [0.013, R0 - 0.002, 0.0135, 0.008, 2],
    ])
      round(
        'fuzz',
        c,
        40,
        9,
        -PI,
        PI,
        (a, w) => {
          const e = lerp(-0.9, PI * 1.1, w),
            m = 1 + 0.1 * Math.sin(a * 3 + ph) + 0.07 * Math.sin(w * 14 + a * 2 + ph);
          return [r + thk * Math.sin(e) * m, y - tilt * fore(a) - thk * 1.05 * Math.cos(e) * m, 0.6];
        },
        (a, w) => 0.82 + 0.18 * Math.sin(w * 14 + a * 2 + ph),
      );
    const kx = 0.026 * H,
      ky = nb0 - 0.034 * H,
      kz = Math.max(front(ky), (R0 * 0.95 + 0.006) * H) + 0.012 * H;
    rig.grid('fuzz', 10, 7, (u, w) => {
      const a = u * TAU,
        e = (w - 0.5) * PI,
        m = 1 + 0.1 * Math.sin(a * 3);
      return {
        p: [kx + Math.sin(a) * Math.cos(e) * 0.017 * H * m, ky + Math.sin(e) * 0.016 * H, kz + Math.cos(a) * Math.cos(e) * 0.013 * H * m],
        w: [['chest', 1]],
        c: col.clone().multiplyScalar(0.8 + 0.2 * Math.sin(a * 3)),
      };
    });
    for (const [x1, len, s] of [
      [0.012, 0.15, 1],
      [0.052, 0.19, -1],
    ])
      rig.grid('fuzz', 10, 14, (u, w) => {
        const e = u * TAU,
          y = ky - w * len * H,
          half = lerp(0.011, 0.021, smooth(0, 0.3, w)) * H,
          /* it folds along its length, and the fringe is thinner */
          fr = w > 0.93 ? 0.35 : 1,
          x = lerp(kx, x1 * H, smooth(0, 0.35, w)) + Math.sin(e) * half,
          z =
            Math.max(front(y), front(y + 0.03 * H)) +
            0.006 * H +
            0.004 * H * Math.sin(Math.sin(e) * 5 + s) +
            0.0055 * H * fr * (1 + Math.cos(e)) +
            (kz - front(ky) - 0.006 * H) * smooth(0.3, 0, w);
        return {
          p: [x, y, z],
          w: tw(y),
          c: col.clone().multiplyScalar((w > 0.93 ? 0.82 : 1) * (0.86 + 0.14 * Math.sin(Math.sin(e) * 5 + s)) * (w > 0.74 && w < 0.86 ? 0.72 : 1)),
        };
      });
    rig.at('collar');
  }
  if (L.tie) {
    /* it lies on the shirt, all the way down */
    const c = new THREE.Color(L.tie),
      f = (t: number) => {
        const g = girth(t, close(th, t) + 0.0035);
        return (g[1] + g[2]) * H;
      },
      top = nb0 - 0.026 * H,
      end = T0 + TW * 0.3;
    rig.grid('trim', 6, 14, (u, w) => {
      const y = lerp(top, end, w),
        x = (u - 0.5) * 2,
        half = (w > 0.9 ? lerp(0.0205, 0.001, (w - 0.9) / 0.1) : lerp(0.0085, 0.0205, w / 0.9)) * H;
      return {
        p: [x * half, y, Math.max(f((y - T0) / TW), f((y + 0.02 * H - T0) / TW) - 0.002 * H) + 0.003 * H * (1 - x * x)],
        w: tw(y),
        c: c.clone().multiplyScalar(w * 40 > 1 && Math.floor((w * 14 + x * 1.2) * 1.0) % 3 === 0 ? 0.8 : 1),
      };
    });
    rig.grid('trim', 8, 5, (u, w) => {
      const a = u * TAU,
        half = lerp(0.0145, 0.0085, w) * H;
      return {
        p: [Math.sin(a) * half, lerp(nb0 - 0.006 * H, nb0 - 0.031 * H, w), (nr + 0.013) * 0.95 * H + Math.cos(a) * 0.0075 * H + w * 0.006 * H],
        w: [
          ['chest', 0.8],
          ['neck', 0.2],
        ],
        c,
      };
    });
  }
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
    /* one watch after the other, over the sleeve if there is one */
    const wn = L.watches?.[s === 'L' ? 0 : 1] || 0;
    for (let i = 0; i < wn; i++) {
      const t = 0.965 - i * 0.052,
        R = (AR(t) * as * 1.02 + (t < sl ? st + 0.001 : 0.001)) * H,
        band = ['#2a2320', '#c9b26a', '#6b3a24', '#b8bcc0'][i % 4],
        q = [0.9, -0.5, 0.35, -0.15][i % 4],
        at = [cx(t) - J[`lo${s}`].x, S0.y - t * tot - J[`lo${s}`].y, cz(t) - J[`lo${s}`].z];
      rig.at('gear').part(`lo${s}`, i % 2 ? 'gloss' : 'trim', (b) => {
        const o = [];
        for (let a = 0; a <= 18; a++) o.push([Math.sin((a / 18) * TAU) * R, 0, Math.cos((a / 18) * TAU) * R]);
        b.t(at[0], at[1], at[2])
          .ry(k * (PI / 2 + q * 0.4))
          .rz(0.06 * q);
        b.col(band).tube(o, 0.0032 * H, 5, false);
        b.t(0, 0, R).rx(PI / 2);
        b.col('#d8d2c2').cyl(0, 0, 0, 0.0092 * H, 0.0086 * H, 0.0062 * H, 14);
        b.col('#f6f1e2').cyl(0, 0.0062 * H, 0, 0.0068 * H, 0.0068 * H, 0.0006 * H, 14);
        b.col('#1c1a18');
        b.bar(0, 0.0072 * H, 0, 0.0036 * H, 0.0072 * H, 0.0028 * H, 0.0006 * H, 4);
        b.bar(0, 0.0072 * H, 0, -0.001 * H, 0.0072 * H, -0.0054 * H, 0.0005 * H, 4);
      });
      rig.at(`arm${s}`);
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
    rig.loft('cloth', rs, 20, 'leg');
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
      const sock = ft === 'sock',
        top = ank * 1.08 + up1 * 0.4,
        sh = (sock ? 0.004 : 0.012) * H,
        upper = (w0: number, w1: number, n: number, c: string, out = 0) => {
          b.col(c);
          b.surf(
            14,
            n,
            (u, q) => {
              const w = lerp(w0, w1, q),
                a = u * TAU,
                y = Math.max(0, Math.cos(a)),
                hgt = ht(w) * top * (sock ? 0.92 : 1) + out;
              return [
                Math.sin(a) * (fw * wd(w) * (sock ? 0.9 : 1) + out) * (1 - 0.25 * y * smooth(0.6, 0.2, w)),
                a0 + sh * 0.8 + y * hgt * (0.9 + 0.1 * y),
                zc(w),
              ];
            },
            { closed: true, flip: true },
          );
        };
      if (ft === 'lane') {
        const c2 = S.c2 || '#e6dcc4';
        upper(0, 0.3, 6, k > 0 ? S.c : c2);
        upper(0.3, 0.7, 7, k > 0 ? c2 : S.c);
        upper(0.7, 1, 6, k > 0 ? S.c : c2);
        for (const q of [0.3, 0.7]) upper(q - 0.012, q + 0.012, 1, '#f2ead8', 0.0012 * H);
      } else upper(0, 1, 18, S.c);
      b.col(S.sole || (sock ? S.c : '#d8d2c4'));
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
      if (ft === 'sneaker' || ft === 'lane') {
        b.col('#efeae0');
        for (let i = 0; i < 4; i++) {
          const w = 0.4 + i * 0.075;
          b.bar(-fw * 0.45, a0 + sh + ht(w) * top * 0.97, zc(w), fw * 0.45, a0 + sh + ht(w) * top * 0.97, zc(w), 0.0018 * H, 4);
        }
      }
      if (ft === 'boot' || sock) {
        b.col(S.c);
        b.surf(
          14,
          3,
          (u, w) => {
            const a = u * TAU,
              R = ((sock ? 0.0245 : 0.028) + 0.002 * w) * H * ls;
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
    rig.loft('cloth', rs, 26, 'leg');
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
      { y0, y1, at } = sk!;
    const rs: Ring[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        y = lerp(y0, y1, t),
        [rx, rz, z] = at(y);
      rs.push({ y, z: z * H, rx: rx * H, rz: rz * H, n: lerp(2.35, 2.1, t), w: [['hips', 1]], v: t, bulge: (a) => 1 + 0.05 * t * Math.sin(a * 11) });
    }
    const l = rs[n];
    rs.push({ ...l, rx: l.rx * 0.955, rz: l.rz * 0.955, y: l.y + 0.006 * H });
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
  /* the outside of whatever they wear, for hands that rest on it and for what goes over it */
  const out = th + (L.jacket ? 0.006 + (L.jacket.fit ?? 0.3) * 0.013 : 0),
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
  // ---- a blanket round the shoulders. The arms are inside, the hands hold it together in front
  if (L.blanket) {
    const [c1, c2] = L.blanket.map((c) => new THREE.Color(c)),
      y0 = nb0 + 0.012 * H,
      y1 = legY - 0.15 * H,
      sx = J.upL.x / H,
      aR = 0.0315 * as + st,
      cv3 = (p: number[][]) => curve(p as [number, number][]),
      BX = cv3([
        [0, 0.047],
        [0.05, 0.062],
        [0.11, sx + 0.012],
        [0.2, sx + 0.06],
        [0.42, sx + 0.08],
        [0.7, sx + 0.07],
        [1, sx + 0.07],
      ]),
      BF = cv3([
        [0, 0.045],
        [0.08, 0.062],
        [0.2, 0.093],
        [0.4, 0.135],
        [0.6, 0.128],
        [1, 0.118],
      ]),
      BB = cv3([
        [0, 0.05],
        [0.08, 0.066],
        [0.25, 0.088],
        [0.6, 0.1],
        [1, 0.128],
      ]);
    rig.at('jacket');
    rig.grid(
      'fuzz',
      58,
      40,
      (u, w) => {
        const q = Math.min(u, 1 - u) * 2,
          /* the corners fall open below the hands */
          gap = 0.1 + 0.34 * smooth(0.12, 0, w) + 0.42 * Math.pow(smooth(0.42, 1, w), 1.4),
          a = lerp(gap, TAU - gap, u),
          fold = (0.0035 + 0.011 * smooth(0.12, 0.9, w)) * Math.sin(a * 9 + 1.4 * Math.sin(a * 2 + w * 2)),
          e = 2 / 2.3,
          si = Math.sin(a),
          co = Math.cos(a),
          turn = 0.008 * smooth(0.045, 0, q),
          y = lerp(y0, y1, w) + 0.012 * H * smooth(0, 0.1, w) * smooth(0.25, 0.1, w) * Math.abs(si),
          /* over the shoulders, the sleeves and the coat, whatever they have on */
          up_ = clamp((y - J.upL.y) / (aR * 0.66 * H)),
          over = 0.013 * smooth(0, 0.08, w) + 0.014 * smooth(0.15, 0.3, w),
          rx = Math.max(BX(w), up_ < 1 ? sx + aR * Math.sqrt(1 - up_ * up_) + over : 0, skinAt(y, 0) / H + over) + fold - turn,
          rz = Math.max(co > 0 ? BF(w) : BB(w), skinAt(y, co > 0 ? 1 : 2) / H + over) + fold - turn + (co > 0 ? (L.belly || 0) * 0.6 : 0),
          band = (w > 0.86 && w < 0.92) || (w > 0.945 && w < 0.965);
        let W: W = tw(Math.max(y, legY + 0.02 * H));
        if (y < legY + 0.04 * H) {
          const t = smooth(legY + 0.04 * H, y1, y) * 0.7,
            sd = smooth(-0.06, 0.06, si * rx);
          W = [
            ['hips', 1 - t],
            ['thL', t * sd],
            ['thR', t * (1 - sd)],
          ];
        }
        return {
          p: [rx * H * Math.sign(si) * Math.pow(Math.abs(si), e), y, rz * H * Math.sign(co) * Math.pow(Math.abs(co), e) - 0.002 * H],
          w: W,
          c: (band ? c2 : c1).clone().multiplyScalar(0.84 + 0.16 * Math.sin(a * 9 + 1.4 * Math.sin(a * 2 + w * 2)) - (w > 0.985 ? 0.12 : 0)),
        };
      },
      false,
    );
    /* and it lies round the neck in a thick fold */
    round('fuzz', c1, 40, 8, 0.32, TAU - 0.32, (a, w) => {
      const e = lerp(-0.7, PI * 1.05, w),
        en = Math.sqrt(smooth(0, 0.3, Math.min(a, TAU - a) - 0.3)),
        m = 1 + 0.12 * Math.sin(a * 5 + 1);
      return [0.05 + 0.017 * Math.sin(e) * m * en, 0.012 - 0.02 * fore(a) - 0.015 * Math.cos(e) * m * en, 0.8];
    });
  }
  // ---- head
  buildHead(rig, hs, {
    hh,
    HC,
    lod,
    skin,
    blush,
    /* nobody sees the skull under a full head of hair */
    hidden: ['none', 'bald'].includes(L.hair.s) ? () => false : (a, y) => y > hairline(L.hair.s, a) + 0.05,
    noEars: covers(L.hair.s, L.fem ?? 0),
  });
  const groom = new Groom(rig, L, hs, hp, r, lod, H, nb0);
  hair(groom);
  if (L.beard) beard(groom);
  if (L.beard || L.stache) moustache(groom, !!L.beard);
  if (L.hat) hat(groom);
  if (L.ribbon) bow(groom);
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
      /* clear glass is only what it mirrors: black, and added to what is behind it. Tinted glass darkens as well */
      mat: patch(
        new THREE.MeshStandardMaterial({
          color: L.glasses?.tint ? 0x2a1c10 : 0x000000,
          roughness: 0.06,
          metalness: 0,
          transparent: true,
          opacity: L.glasses?.tint ? 0.72 : 1,
          blending: L.glasses?.tint ? THREE.NormalBlending : THREE.AdditiveBlending,
          depthWrite: false,
        }),
        { nodeep: true },
      ),
    };
  }
  const tex = canvasTex(cv);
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
    rest: restOf(L),
    lids: hs.lids[0] + hs.lids[1] + 0.02,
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
      throat: [nb0, Math.max(L.jacket ? rj - 0.006 : rt, nr + 0.006) * H],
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
}

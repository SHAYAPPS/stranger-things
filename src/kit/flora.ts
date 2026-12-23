import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { canvas, clamp, lerp, rng, TAU, PI, smooth } from '../core/util';
import { cutout } from '../gfx/textures';
import { E } from '../core/engine';
import type { World } from '../core/world';
const T: Record<string, THREE.Texture> = {};
const leafShape = (g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  const n = 5;
  g.moveTo(0, s * 0.55);
  for (let i = 0; i < n; i++) {
    const t = -PI / 2 + ((i - 2) / 2) * 1.25,
      r = s * (1 - Math.abs(i - 2) * 0.16);
    g.lineTo(Math.cos(t - 0.27) * s * 0.42, Math.sin(t - 0.27) * s * 0.42);
    g.lineTo(Math.cos(t) * r, Math.sin(t) * r);
    g.lineTo(Math.cos(t + 0.27) * s * 0.42, Math.sin(t + 0.27) * s * 0.42);
  }
  g.closePath();
  g.fill();
  g.restore();
};
function leafTex(k: 'maple' | 'birch' | 'pine' | 'grass' | 'one' | 'weed') {
  if (T[k]) return T[k];
  /* a card with a twig of leaves is about a metre wide: the leaves on it are as big as leaves */
  const N = k === 'maple' || k === 'birch' ? 512 : 256,
    [c, g] = canvas(N, N),
    r = rng(k.length * 31 + 5);
  if (k === 'maple' || k === 'birch') {
    const tw: number[][] = [];
    g.strokeStyle = '#5a4634';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + r.r(-0.3, 0.3),
        L = r.r(120, 215),
        x = 256 + Math.cos(a) * L,
        y = 256 + Math.sin(a) * L;
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(256, 256);
      g.quadraticCurveTo(256 + Math.cos(a + 0.3) * L * 0.5, 256 + Math.sin(a + 0.3) * L * 0.5, x, y);
      g.stroke();
      for (let j = 0; j < 3; j++) tw.push([lerp(256, x, 0.45 + j * 0.27), lerp(256, y, 0.45 + j * 0.27)]);
    }
    for (let i = 0; i < (k === 'maple' ? 128 : 150); i++) {
      const p = tw[i % tw.length],
        d = r() * r() * 74,
        a = r() * TAU,
        v = r.r(0.58, 1),
        x = clamp(p[0] + Math.cos(a) * d, 26, 486),
        y = clamp(p[1] + Math.sin(a) * d, 26, 486);
      g.fillStyle = `rgb(${255 * v},${248 * v},${238 * v})`;
      if (k === 'maple') leafShape(g, x, y, r.r(17, 27), r() * TAU);
      else {
        g.save();
        g.translate(x, y);
        g.rotate(r() * TAU);
        g.beginPath();
        g.ellipse(0, 0, 15, 8.5, 0, 0, 7);
        g.fill();
        g.restore();
      }
    }
  } else if (k === 'one') {
    g.fillStyle = '#fff';
    leafShape(g, 128, 120, 112, 0);
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(128, 226);
    g.lineTo(128, 40);
    g.stroke();
  } else if (k === 'pine') {
    g.strokeStyle = '#6a5a48';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(128, 256);
    g.lineTo(128, 20);
    g.stroke();
    for (let k = 0; k < 13; k++) {
      const t0 = k / 13,
        y0 = lerp(238, 22, t0),
        S = k % 2 ? 1 : -1,
        BL = lerp(112, 22, t0),
        ex = 128 + S * BL,
        ey = y0 - BL * 0.5;
      g.strokeStyle = '#5a4a38';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(128, y0);
      g.lineTo(ex, ey);
      g.stroke();
      for (let i = 0; i < 46; i++) {
        const t = r(),
          x = lerp(128, ex, t),
          y = lerp(y0, ey, t),
          s = r.s(),
          L = r.r(9, 19),
          v = r.r(0.5, 1),
          a = Math.atan2(ey - y0, ex - 128) + s * r.r(0.5, 1.1);
        g.strokeStyle = `rgb(${235 * v},${255 * v},${238 * v})`;
        g.lineWidth = 1.9;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
        g.stroke();
      }
    }
  } else
    for (let i = 0; i < (k === 'grass' ? 34 : 16); i++) {
      const x = r.r(30, 226),
        h = r.r(90, 230),
        b = r.r(-46, 46),
        v = r.r(0.6, 1);
      g.fillStyle = `rgb(${255 * v},${255 * v},${235 * v})`;
      const w = k === 'grass' ? 5 : 9;
      g.beginPath();
      g.moveTo(x - w, 256);
      g.quadraticCurveTo(x + b * 0.2, 256 - h * 0.6, x + b, 256 - h);
      g.quadraticCurveTo(x + b * 0.2 + w, 256 - h * 0.5, x + w, 256);
      g.fill();
    }
  return (T[k] = cutout(c, k === 'pine' ? 0.3 : 0.4));
}
type Inst = { m: THREE.Matrix4; c: THREE.Color; n?: number[] };
/** collects every leaf, tuft and needle in a level and hands them to the GPU as a few instanced draws */
export class Flora {
  G = new Map<string, Inst[]>();
  w: World;
  b: Builder;
  r = rng(5);
  dens: number;
  deep = false;
  private o = new THREE.Object3D();
  cell = 30;
  constructor(w: World) {
    this.w = w;
    this.b = w.b;
    this.dens = clamp(E.q.dens, 0.4, 1.3);
  }
  private add(k: string, x: number, y: number, z: number, s: number, sy: number, e: [number, number, number], c: THREE.Color, n?: number[]) {
    this.o.position.set(x, y, z);
    this.o.rotation.set(e[0], e[1], e[2], 'YXZ');
    this.o.scale.set(s, sy, s);
    this.o.updateMatrix();
    const q = k + '|' + Math.floor(x / this.cell) + '|' + Math.floor(z / this.cell);
    let a = this.G.get(q);
    if (!a) this.G.set(q, (a = []));
    a.push({ m: this.o.matrix.clone(), c, n });
  }
  /** `of`: the middle of the whole tree, when this is only one of its branches */
  private crown(
    k: string,
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    n: number,
    s: number,
    pal: string[],
    r: any,
    of: number[] | null = null,
  ) {
    const p = new THREE.Vector3(),
      out = new THREE.Vector3(),
      whole = of ? new THREE.Vector3(cx - of[0], cy - of[1], cz - of[2]).normalize() : null;
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1,
        a = r() * TAU,
        q = Math.sqrt(1 - u * u),
        d = Math.pow(r(), 0.32);
      p.set(Math.cos(a) * q, u, Math.sin(a) * q);
      const lump = 0.78 + 0.3 * Math.sin(a * 3 + cx) * Math.cos(u * 4 + cz);
      const x = cx + p.x * rx * d * lump,
        y = cy + p.y * ry * d * lump,
        z = cz + p.z * rx * d * lump;
      const c = new THREE.Color(r.pick(pal)).multiplyScalar(lerp(0.42, 1.12, smooth(0.35, 1, d)) * lerp(0.62, 1.1, (u + 1) / 2));
      const S = s * r.r(0.75, 1.25);
      out.copy(p);
      if (whole) out.multiplyScalar(0.7).add(whole);
      out.y += 0.22;
      out.normalize();
      this.add(
        k,
        x,
        y,
        z,
        S,
        S,
        [-Math.asin(clamp(u * 0.8 + r.r(-0.35, 0.35), -1, 1)), Math.atan2(p.x, p.z) + r.r(-0.5, 0.5), r() * TAU],
        c,
        out.toArray(),
      );
    }
  }
  /** limbs from a trunk; returns branch tips */
  private limbs(x: number, y: number, z: number, h: number, rad: number, n: number, sp: number, r: any, m: any, col: string, depth = 1) {
    const b = this.b,
      tips: number[][] = [];
    b.use(m, col);
    const lean = [r.r(-0.2, 0.2), r.r(-0.2, 0.2)],
      pt = (t: number) => [
        x + lean[0] * t * t * h * 0.25 + 0.05 * Math.sin(t * 7 + x),
        y + t * h,
        z + lean[1] * t * t * h * 0.25 + 0.05 * Math.cos(t * 6 + z),
      ];
    const tr: number[][] = [];
    for (let i = 0; i <= 7; i++) tr.push(pt(i / 7));
    b.tube(tr, (t) => rad * (t < 0.08 ? 1.5 - t * 6 : 1.02 - t * 0.62), 9, false);
    for (let i = 0; i < n; i++) {
      const t = r.r(0.42, 0.98),
        a = (i / n) * TAU + r.r(-0.5, 0.5),
        p = pt(t),
        L = sp * r.r(0.65, 1.1) * lerp(1.1, 0.6, t),
        e = [p[0] + Math.cos(a) * L, p[1] + L * r.r(0.35, 0.85), p[2] + Math.sin(a) * L],
        md = [lerp(p[0], e[0], 0.5), lerp(p[1], e[1], 0.36), lerp(p[2], e[2], 0.5)];
      b.tube([p, md, e], (q) => lerp(rad * 0.42, rad * 0.1, q), 6, false);
      tips.push(e);
      if (depth > 1)
        for (let j = 0; j < 3; j++) {
          const q = r.r(0.4, 0.95),
            s = [lerp(p[0], e[0], q), lerp(p[1], e[1], q * 0.9), lerp(p[2], e[2], q)],
            aa = a + r.r(-1.2, 1.2),
            LL = L * r.r(0.3, 0.55),
            f = [s[0] + Math.cos(aa) * LL, s[1] + LL * r.r(0.3, 1), s[2] + Math.sin(aa) * LL];
          b.tube([s, [lerp(s[0], f[0], 0.5), lerp(s[1], f[1], 0.4), lerp(s[2], f[2], 0.5)], f], (k) => lerp(rad * 0.16, rad * 0.035, k), 4, false);
          tips.push(f);
        }
    }
    return tips;
  }
  maple(x: number, z: number, o: { h?: number; seed?: number; pal?: string[]; y?: number; bare?: boolean } = {}) {
    const r = rng((o.seed ?? 1) * 97 + 11),
      h = o.h ?? 8,
      y = o.y ?? this.w.phys.height(x, z),
      th = h * 0.52,
      rad = h * 0.027;
    const tips = this.limbs(x, y - 0.1, z, th * 1.5, rad, 8, h * 0.3, r, mat('bark'), this.deep ? '#8a8a78' : '#9a8672', o.bare || this.deep ? 2 : 1);
    this.w.phys.cyl(x, z, rad * 1.3, y - 1, y + 4, { nocam: true });
    if (o.bare || this.deep) return;
    const pal =
      o.pal ||
      r.pick([
        ['#c8702a', '#d48536', '#b45c26'],
        ['#d29a38', '#c98a2e', '#dfb04c'],
        ['#a6492c', '#b55a32', '#8f3d2a'],
        ['#b8863a', '#a07c38', '#c99a44'],
      ]);
    const n = Math.round(230 * this.dens);
    this.crown('maple', x, y + h * 0.7, z, h * 0.34, h * 0.31, n, h * 0.115, pal, r);
    for (const t of tips)
      this.crown('maple', t[0], t[1] + 0.25, t[2], h * 0.13, h * 0.11, Math.round(17 * this.dens), h * 0.1, pal, r, [x, y + h * 0.62, z]);
  }
  birch(x: number, z: number, o: { h?: number; seed?: number; y?: number; bare?: boolean } = {}) {
    const r = rng((o.seed ?? 1) * 71 + 3),
      h = o.h ?? 9,
      y = o.y ?? this.w.phys.height(x, z),
      n = r.i(1, 3);
    for (let i = 0; i < n; i++) {
      const X = x + (i ? r.r(-0.6, 0.6) : 0),
        Z = z + (i ? r.r(-0.6, 0.6) : 0),
        H = h * r.r(0.75, 1);
      const tips = this.limbs(
        X,
        y - 0.1,
        Z,
        H * 0.92,
        0.085 * r.r(0.8, 1.2),
        9,
        h * 0.16,
        r,
        mat('birch'),
        this.deep ? '#a8a898' : '#ffffff',
        this.deep ? 2 : 1,
      );
      if (!this.deep && !o.bare)
        for (const t of tips)
          this.crown(
            'birch',
            t[0],
            t[1],
            t[2],
            h * 0.12,
            h * 0.12,
            Math.round(20 * this.dens),
            h * 0.07,
            ['#d9b044', '#cc9c36', '#e3c260', '#bd8b30'],
            r,
            [X, y + H * 0.6, Z],
          );
    }
    this.w.phys.cyl(x, z, 0.16, y - 1, y + 4, { nocam: true });
  }
  pine(x: number, z: number, o: { h?: number; seed?: number; y?: number; bare?: boolean } = {}) {
    const r = rng((o.seed ?? 1) * 53 + 7),
      h = o.h ?? 12,
      y = o.y ?? this.w.phys.height(x, z),
      b = this.b;
    b.use(mat('bark'), this.deep ? '#7c7c6c' : '#7a6454');
    b.cyl(x, y - 0.2, z, h * 0.02, 0.03, h, 8, { cap: false });
    this.w.phys.cyl(x, z, h * 0.022, y - 1, y + 4, { nocam: true });
    if (this.deep) {
      for (let i = 0; i < 16; i++) {
        const t = r.r(0.25, 0.95),
          a = r() * TAU,
          L = (1 - t) * h * 0.2 + 0.2;
        b.bar(x, y + t * h, z, x + Math.cos(a) * L, y + t * h - L * 0.2, z + Math.sin(a) * L, 0.018, 4);
      }
      return;
    }
    const tiers = Math.round(h * 1.5 * lerp(0.7, 1, this.dens));
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers,
        R = lerp(h * 0.21, 0.35, Math.pow(t, 0.85)),
        n = Math.round(lerp(12, 5, t)),
        yy = y + h * lerp(0.13, 0.97, t);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + i * 1.7 + r.r(-0.2, 0.2),
          L = R * r.r(0.8, 1.12),
          c = new THREE.Color(r.pick(['#2f4a34', '#3a5a3c', '#28402f'])).multiplyScalar(r.r(0.75, 1.15));
        this.add(
          'pine',
          x + Math.sin(a) * L * 0.46,
          yy - L * 0.18,
          z + Math.cos(a) * L * 0.46,
          L * 1.15,
          L * 1.15,
          [1.16 + r.r(-0.1, 0.18), a, r.r(-0.15, 0.15)],
          c,
          [Math.sin(a) * 0.84, 0.54, Math.cos(a) * 0.84],
        );
      }
    }
  }
  bush(x: number, z: number, o: { r?: number; pal?: string[]; seed?: number; y?: number } = {}) {
    const r = rng((o.seed ?? x * 7 + z * 3) + 9),
      R = o.r ?? 0.6,
      y = o.y ?? this.w.phys.height(x, z);
    if (this.deep) {
      this.b.use(mat('bark'), '#7c7c6c');
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU;
        this.b.bar(x, y, z, x + Math.cos(a) * R, y + R * r.r(0.7, 1.5), z + Math.sin(a) * R, 0.012, 4);
      }
      return;
    }
    this.crown(
      'birch',
      x,
      y + R * 0.72,
      z,
      R,
      R * 0.8,
      Math.round(70 * R * this.dens + 18),
      0.42,
      o.pal || ['#4a5a34', '#5c6a3a', '#3c4c2e', '#6a6a34'],
      r,
    );
  }
  hedge(x0: number, z0: number, x1: number, z1: number, h = 1.3) {
    const L = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(L / 0.55));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n),
        z = lerp(z0, z1, i / n);
      const r = rng(i * 13 + x0 * 7 + 1);
      if (this.deep) {
        this.bush(x, z, { r: 0.4 });
        continue;
      }
      this.crown(
        'birch',
        x,
        this.w.phys.height(x, z) + h * 0.52,
        z,
        0.42,
        h * 0.52,
        Math.round(34 * this.dens + 10),
        0.44,
        ['#3f5230', '#4c5e36', '#35462a'],
        r,
      );
    }
    this.w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, L + 0.6, 0.7, -2, h + 1, Math.atan2(-(z1 - z0), x1 - x0), { nocam: true });
  }
  /** scatter grass over an area; skip(x,z) masks */
  grass(
    a: number[],
    n: number,
    skip: (x: number, z: number) => boolean,
    pal = ['#6a7038', '#7c7a40', '#8a8048', '#586234'],
    s = 0.42,
    k: 'grass' | 'weed' = 'grass',
  ) {
    const r = this.r;
    n = Math.round(n * this.dens * this.dens);
    for (let i = 0; i < n; i++) {
      const x = r.r(a[0], a[2]),
        z = r.r(a[1], a[3]);
      if (skip(x, z)) continue;
      const S = s * r.r(0.6, 1.3);
      this.add(
        k,
        x,
        this.w.phys.height(x, z) - 0.02,
        z,
        S,
        S * r.r(0.7, 1.2),
        [0, r() * PI, 0],
        new THREE.Color(r.pick(this.deep ? ['#6a7058', '#5a6450'] : pal)).multiplyScalar(r.r(0.7, 1.1)),
      );
    }
  }
  /** leaves lying where they fell */
  litter(a: number[], n: number, skip: (x: number, z: number) => boolean = () => false, near?: number[][]) {
    const r = this.r;
    n = Math.round(n * this.dens);
    for (let i = 0; i < n; i++) {
      let x = r.r(a[0], a[2]),
        z = r.r(a[1], a[3]);
      if (near && r() < 0.8) {
        const q = r.pick(near),
          t = r() * TAU,
          d = Math.abs(r() + r() - 1) * 4.6;
        x = q[0] + Math.cos(t) * d;
        z = q[1] + Math.sin(t) * d;
      }
      if (skip(x, z)) continue;
      const s = r.r(0.09, 0.17);
      this.add(
        'one',
        x,
        this.w.phys.ground(x, z, 0.5, 0.4) + 0.015,
        z,
        s,
        s,
        [-PI / 2 + r.r(-0.35, 0.35), r() * TAU, r.r(-0.3, 0.3)],
        new THREE.Color(r.pick(['#c4551c', '#d98a2a', '#a83a1c', '#d9a83a', '#8a5a2c', '#b8481c'])).multiplyScalar(r.r(0.6, 1.1)),
      );
    }
  }
  done() {
    const quad = (up = 0) => {
      const g = new THREE.PlaneGeometry(1, 1);
      if (up) g.translate(0, 0.5, 0);
      const n = g.attributes.position.count,
        c = new Float32Array(n * 3).fill(1);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    };
    const cross = () => {
      const b = new Builder();
      b.use(mat(null));
      for (const a of [0, PI / 2]) {
        b.push().ry(a);
        b.quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1]);
        b.pop();
      }
      const g = b.merged();
      const N = g.attributes.normal,
        P = g.attributes.position,
        c = new Float32Array(N.count * 3);
      /* lit from above like the ground it stands on, and dark at the foot */
      for (let i = 0; i < N.count; i++) {
        N.setXYZ(i, 0, 1, 0);
        c.fill(P.getY(i) > 0.5 ? 1.12 : 0.42, i * 3, i * 3 + 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    };
    const geo: Record<string, THREE.BufferGeometry> = { maple: quad(), birch: quad(), pine: quad(1), one: quad(), grass: cross(), weed: cross() };
    geo.pine.translate(0, -0.46, 0);
    const M: Record<string, THREE.Material> = {};
    for (const k in geo)
      M[k] = mat(null, {
        map: leafTex(k as any),
        alphaTest: k === 'pine' ? 0.3 : 0.4,
        a2c: E.q.msaa > 0,
        side: THREE.DoubleSide,
        rough: 0.82,
        leaf: k === 'maple' || k === 'birch' || k === 'pine' ? 'crown' : 'flat',
        wind: k === 'one' ? 0 : k === 'grass' || k === 'weed' ? 1.1 : 0.16,
        trans: k === 'one' ? 0 : 0.55,
        key: 'leaf' + k,
      });
    for (const [q, a] of this.G) {
      const k = q.split('|')[0];
      let G = geo[k];
      if (a[0].n) {
        /* the same card, with its own list of directions */
        const n = new Float32Array(a.length * 3);
        a.forEach((i, j) => n.set(i.n!, j * 3));
        G = new THREE.BufferGeometry();
        G.setIndex(geo[k].index);
        for (const q in geo[k].attributes) G.setAttribute(q, geo[k].attributes[q]);
        G.setAttribute('aN', new THREE.InstancedBufferAttribute(n, 3));
      }
      const m = new THREE.InstancedMesh(G, M[k], a.length);
      const col = new THREE.Color();
      a.forEach((i, n) => {
        m.setMatrixAt(n, i.m);
        m.setColorAt(n, col.copy(i.c));
      });
      m.castShadow = k !== 'one' && k !== 'grass' && k !== 'weed';
      m.receiveShadow = true;
      m.computeBoundingSphere();
      this.w.scene.add(m);
    }
    this.G.clear();
    return this;
  }
}

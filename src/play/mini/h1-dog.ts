// Moose, asleep, for pictures from very near: a dog lying with his head on his paws. He breathes, he runs in his dreams, one eye can open, and his tail has its own opinion.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { canvasTex } from '../../gfx/textures';
import { mat, patch } from '../../gfx/materials';
import { canvas, clamp, lerp, rng, smooth, PI, TAU } from '../../core/util';

const TAN = ['#b98a54', '#a87a46', '#c99a64'],
  CREAM = ['#e6d9be', '#efe6d0', '#dccba8'],
  DARK = ['#4a3626', '#5a4330', '#3f2d20'];
type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  len = (a: V3) => Math.hypot(a[0], a[1], a[2]) || 1,
  unit = (a: V3): V3 => {
    const l = len(a);
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  dotp = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
let plaidT: THREE.Texture | null = null;
/** a car blanket: brick, green and cream, woven */
function plaid() {
  if (plaidT) return plaidT;
  const [c, g] = canvas(512, 512),
    band = (o: number) => (o % 128 < 40 ? '#7c2f28' : o % 128 < 52 ? '#e2d2aa' : o % 128 < 92 ? '#28473b' : o % 128 < 98 ? '#d6a63e' : '#6a2822');
  for (let i = 0; i < 512; i += 2) {
    g.fillStyle = band(i);
    g.fillRect(i, 0, 2, 512);
  }
  /* the other threads go over every second one */
  for (let i = 0; i < 512; i += 2) {
    g.fillStyle = band(i);
    for (let k = 0; k < 512; k += 8) g.fillRect(k + ((i / 2) % 4) * 2, i, 4, 2);
  }
  for (let i = 0; i < 512; i += 4) {
    g.fillStyle = 'rgba(0,0,0,.1)';
    g.fillRect(0, i, 512, 1);
    g.fillRect(i, 0, 1, 512);
  }
  return (plaidT = canvasTex(c, { repeat: true }));
}
export class Sleeper {
  /** lies along x, his nose towards −x and −z, his tail towards −z. The floor is y = 0 */
  root = new THREE.Group();
  /** turns about the place where it is fastened: +x lifts it, +y swings it towards his head */
  tail = new THREE.Group();
  head = new THREE.Group();
  private body = new THREE.Group();
  private ears: THREE.Object3D[] = [];
  private paws: THREE.Object3D[] = [];
  private lid!: THREE.Object3D;
  private ball!: THREE.Object3D;
  constructor(blanket = true) {
    const fur = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { rim: 1.1, fuzz: 1.3 }),
      wet = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22 }), { rim: 0.6 }),
      r = rng(23);
    /** a lock of fur: rooted under p, it follows `flow` and lies flat */
    const lock = (b: Builder, p: V3, n: V3, flow: V3, L: number, R: number, c: string, lift = 0.16) => {
      const f = unit(add(flow, n, -dotp(flow, n))),
        q = unit([f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]]),
        sway = r.r(-0.32, 0.32);
      b.col(new THREE.Color(c).multiplyScalar(r.r(0.88, 1.1)));
      const a = add(p, n, -R * 0.7),
        m = add(add(add(p, f, L * 0.42), n, L * lift), q, sway * L * 0.35),
        e = add(add(add(p, f, L), n, L * lift * 0.35), q, sway * L);
      e[1] = Math.max(0.003, e[1] - L * 0.12);
      m[1] = Math.max(0.004, m[1]);
      b.tube([a, m, e], (t) => R * (t < 0.5 ? 1 : 1.9 - 1.8 * t), 4, false);
    };
    /* ---- the body: a bent sausage with a haunch */
    // prettier-ignore
    const S: V3[] = [[0.166, 0.044, 0.004], [0.13, 0.056, 0.036], [0.07, 0.061, 0.06], [0, 0.062, 0.066], [-0.065, 0.064, 0.05], [-0.118, 0.062, 0.018], [-0.152, 0.058, -0.02]];
    const cu = new THREE.CatmullRomCurve3(S.map((p) => new THREE.Vector3(...p))),
      rad = (v: number) => {
        const K = [0.02, 0.056, 0.06, 0.057, 0.065, 0.059, 0.044],
          x = clamp(v, 0, 0.9999) * (K.length - 1),
          i = Math.floor(x),
          k = x - i;
        return lerp(K[i], K[i + 1], k * k * (3 - 2 * k));
      },
      T = new THREE.Vector3(),
      C = new THREE.Vector3();
    /** a place on him: a goes around (0 = the spine, up), v along him from the rump to the neck */
    const at = (a: number, v: number, k = 1): { p: V3; n: V3; f: V3 } => {
      cu.getPoint(clamp(v, 0, 1), C);
      cu.getTangent(clamp(v, 0, 1), T);
      const R = rad(v) * k,
        s: V3 = unit([T.z, 0, -T.x]),
        n: V3 = [s[0] * Math.sin(a), Math.cos(a), s[2] * Math.sin(a)];
      return { p: [C.x + n[0] * R, Math.max(0.002, C.y + n[1] * R * 0.96), C.z + n[2] * R], n, f: [-T.x, -T.y, -T.z] };
    };
    const b = new Builder();
    b.use(fur, TAN[1]);
    b.surf(20, 22, (u, v) => at(u * TAU, v).p, { closed: true, shade: (u) => (Math.cos(u * TAU) < -0.3 ? 0.8 : 1) });
    const tone = (up: number, v: number) => (up > 0.55 + 0.3 * Math.abs(v - 0.42) ? DARK : up < -0.25 || v > 0.9 ? CREAM : TAN);
    for (let i = 0; i < 1050; i++) {
      const v = r() * 0.99,
        a = r.r(-2.05, 2.05),
        o = at(a, v, 0.98);
      // prettier-ignore
      lock(b, o.p, o.n, [o.f[0], o.f[1] - 0.6 * Math.abs(Math.sin(a)), o.f[2]], r.r(0.03, 0.052), r.r(0.0032, 0.0054), r.pick(tone(Math.cos(a) + r.r(-0.14, 0.14), v)), 0.09);
    }
    /* haunch and hind foot, on this side */
    const ell = (c: V3, R: V3, n: number, col: (y: number) => string[], flow: V3, L = 0.032) => {
      b.col(TAN[0]);
      b.sphere(c[0], c[1], c[2], R[0], R[1], R[2], 14, 10);
      for (let i = 0; i < n; i++) {
        const a = r() * TAU,
          e = r.r(-0.75, 1),
          q = Math.sqrt(1 - e * e),
          d: V3 = [Math.cos(a) * q, e, Math.sin(a) * q],
          p: V3 = [c[0] + d[0] * R[0] * 0.97, Math.max(0.003, c[1] + d[1] * R[1] * 0.97), c[2] + d[2] * R[2] * 0.97];
        lock(b, p, unit([d[0] / R[0], d[1] / R[1], d[2] / R[2]]), flow, L * r.r(0.85, 1.35), r.r(0.0032, 0.0052), r.pick(col(e)), 0.08);
      }
    };
    ell([0.106, 0.05, -0.006], [0.06, 0.047, 0.046], 330, (y) => (y > 0.7 ? DARK : TAN), [0.75, -0.6, 0.1]);
    ell([-0.1, 0.05, -0.022], [0.044, 0.044, 0.036], 190, (y) => (y < -0.2 ? CREAM : TAN), [0.8, -0.55, 0.2]);
    b.build(this.body);
    this.root.add(this.body);
    /* legs that can run while the rest of him sleeps */
    const leg = (p: V3[], R: number) => {
      const g = new THREE.Group(),
        q = new Builder(),
        o = p[0],
        P = p.map((x): V3 => [x[0] - o[0], x[1] - o[1], x[2] - o[2]]),
        e = P[P.length - 1],
        d = unit([e[0] - P[P.length - 2][0], 0, e[2] - P[P.length - 2][2]]);
      q.use(fur, CREAM[0]);
      q.tube(P, (t) => lerp(R * 1.25, R, t), 9, true);
      q.sphere(e[0] + d[0] * 0.006, e[1] + 0.001, e[2] + d[2] * 0.006, 0.0165, 0.0125, 0.0165, 12, 8);
      /* toes */
      q.col('#8a765a');
      for (const s of [-0.36, 0.36]) {
        const c = Math.cos(s),
          z = Math.sin(s),
          x = d[0] * c - d[2] * z,
          y = d[0] * z + d[2] * c;
        // prettier-ignore
        q.tube([[e[0] + d[0] * 0.006 + x * 0.0125, e[1] + 0.0105, e[2] + d[2] * 0.006 + y * 0.0125], [e[0] + d[0] * 0.006 + x * 0.0172, e[1] + 0.001, e[2] + d[2] * 0.006 + y * 0.0172]], 0.0012, 4, false);
      }
      for (let i = 0; i < 26; i++) {
        const k = r() * 0.8,
          x = k * (P.length - 1),
          j = Math.floor(x),
          a = r.r(-1.5, 1.5),
          c = add(P[j], [P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1], P[j + 1][2] - P[j][2]], x - j),
          n: V3 = unit([-d[2] * Math.sin(a), Math.cos(a), d[0] * Math.sin(a)]);
        lock(q, add(c, n, R), n, [d[0], -0.3, d[2]], r.r(0.016, 0.026), 0.0046, r.pick(k < 0.3 ? TAN : CREAM), 0.1);
      }
      q.build(g);
      g.position.set(...o);
      this.root.add(g);
      this.paws.push(g);
    };
    // prettier-ignore
    leg([[0.07, 0.022, -0.044], [0.036, 0.015, -0.074], [0.004, 0.0125, -0.09]], 0.0125);
    // prettier-ignore
    leg([[-0.11, 0.028, -0.045], [-0.142, 0.016, -0.094], [-0.158, 0.0125, -0.146]], 0.0125);
    // prettier-ignore
    leg([[-0.15, 0.026, -0.018], [-0.216, 0.015, -0.066], [-0.246, 0.0125, -0.112]], 0.012);
    /* ---- the head, forward is +z */
    const h = new Builder(),
      R: V3 = [0.045, 0.039, 0.047],
      skull = (x: number, y: number) => R[2] * Math.sqrt(Math.max(0, 1 - (x / R[0]) ** 2 - (y / R[1]) ** 2));
    h.use(fur, TAN[0]);
    h.sphere(0, 0, 0, R[0], R[1], R[2], 18, 12);
    h.col(CREAM[0]);
    h.surf(
      14,
      8,
      (u, v) => {
        const a = u * TAU,
          k = v > 0.86 ? Math.sqrt(1 - ((v - 0.86) / 0.14) ** 2) : 1,
          q = lerp(0.031, 0.0185, Math.pow(v, 0.8)) * k;
        return [Math.sin(a) * q * 1.04, -0.008 - 0.004 * v + Math.cos(a) * q * (Math.cos(a) > 0 ? 0.8 : 0.92), lerp(0.018, 0.094, v)];
      },
      { closed: true, flip: true },
    );
    /* a blaze down the middle, and the fur runs back from the nose */
    for (let i = 0; i < 190; i++) {
      const a = r() * TAU,
        e = r.r(-0.95, 0.72),
        q = Math.sqrt(1 - e * e),
        d: V3 = [Math.cos(a) * q, Math.sin(a) * q, e],
        p: V3 = [d[0] * R[0] * 0.98, d[1] * R[1] * 0.98, d[2] * R[2] * 0.98];
      /* not over his eyes */
      if (p[2] > 0.012 && p[1] > -0.004 && p[1] < 0.026 && Math.abs(p[0]) > 0.008) continue;
      const c = Math.abs(p[0]) < 0.0075 && d[1] > 0 ? CREAM : d[1] < -0.35 ? CREAM : d[1] > 0.62 && e < 0.3 ? DARK : TAN;
      lock(h, p, d, [d[0] * 0.5, -0.35, -1], r.r(0.018, 0.03) * (e < 0 ? 1.35 : 1), r.r(0.0038, 0.006), r.pick(c), 0.12);
    }
    for (let i = 0; i < 70; i++) {
      const v = r.r(0.08, 0.72),
        a = r.r(-2.6, 2.6),
        q = lerp(0.031, 0.0185, Math.pow(v, 0.8)),
        n: V3 = [Math.sin(a), Math.cos(a), 0.1];
      // prettier-ignore
      lock(h, [Math.sin(a) * q, -0.008 - 0.004 * v + Math.cos(a) * q * 0.84, lerp(0.018, 0.094, v)], n, [n[0] * 0.3, -0.5, -1], r.r(0.013, 0.022), 0.0036, r.pick(CREAM), 0.09);
    }
    h.use(wet, '#14100e');
    h.sphere(0, 0.0005, 0.0935, 0.0108, 0.0084, 0.0084, 14, 10);
    h.col('#2a1d17');
    // prettier-ignore
    h.tube([[0, -0.007, 0.0985], [0, -0.0155, 0.0968]], 0.0011, 4, false);
    // prettier-ignore
    for (const s of [1, -1]) h.tube([[0, -0.0155, 0.0968], [s * 0.0085, -0.0178, 0.0905], [s * 0.0165, -0.0145, 0.075], [s * 0.021, -0.0105, 0.058]], 0.00115, 4, false);
    /* whiskers, and a white one */
    h.use(fur, '#f2ead6');
    // prettier-ignore
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) h.tube([[s * 0.017, -0.008 - i * 0.0022, 0.078 - i * 0.003], [s * (0.034 + i * 0.002), -0.007 - i * 0.004, 0.079], [s * (0.05 - i * 0.003), -0.014 - i * 0.005, 0.073]], 0.00042, 3, false);
    /* the collar, and a tag that says who he is */
    h.use(fur, '#b8412f');
    const cl: number[][] = [];
    for (let i = 0; i <= 20; i++) cl.push([Math.sin((i / 20) * TAU) * 0.047, Math.cos((i / 20) * TAU) * 0.043 - 0.004, -0.032]);
    h.tube(cl, 0.0062, 7, false);
    h.build(this.head);
    /* eyes: a line when he sleeps */
    const arc = (s: number, up = 0): V3[] =>
      Array.from({ length: 7 }, (_, i): V3 => {
        const x = s * lerp(0.0115, 0.0295, i / 6),
          y = 0.0125 - 0.0036 * Math.sin((i / 6) * PI) + up;
        return [x, y, skull(x, y) + 0.0012];
      });
    for (const s of [1, -1]) {
      const g = new THREE.Group(),
        q = new Builder();
      q.use(wet, '#1b120d');
      q.tube(arc(s), (t) => 0.0007 + 0.0011 * Math.sin(t * PI), 5, false);
      q.build(g);
      this.head.add(g);
      if (s > 0) this.lid = g;
      /* a pale spot over each, as such dogs have */
      const k = new Builder();
      k.use(fur, CREAM[2]);
      k.sphere(s * 0.0195, 0.0245, skull(0.0195, 0.0245) - 0.0012, 0.0062, 0.0038, 0.0028, 8, 6);
      k.build(this.head);
    }
    {
      const q = new Builder(),
        x = 0.0205,
        y = 0.0115;
      q.use(wet, '#3a2414');
      q.sphere(0, 0, 0, 0.0092, 0.0078, 0.0052, 12, 8);
      q.col('#0c0807');
      q.sphere(-0.0008, 0.0002, 0.0032, 0.0046, 0.0048, 0.0032, 10, 7);
      q.col('#ffffff');
      q.sphere(0.0016, 0.0026, 0.0058, 0.0013, 0.0013, 0.0009, 6, 5);
      this.ball = q.build();
      this.ball.position.set(x, y, skull(x, y) - 0.0012);
      this.ball.rotation.y = 0.42;
      this.ball.visible = false;
      this.head.add(this.ball);
    }
    /* ears that hang: they begin broad, stand up a little, and then they have had enough */
    for (const s of [1, -1]) {
      const g = new THREE.Group(),
        q = new Builder(),
        /* the middle of it, from the skull to the tip, and which way it is broad */
        // prettier-ignore
        M = new THREE.CatmullRomCurve3([[0, 0, 0], [0.0125, 0.0085, 0.004], [0.0225, -0.002, 0.0095], [0.0255, -0.021, 0.013], [0.0235, -0.0405, 0.0155]].map((p) => new THREE.Vector3(...(p as V3)))),
        W: V3 = unit([0.66, -0.1, -0.74]),
        N: V3 = unit([0.72, 0.16, 0.66]),
        half = (v: number) => (v < 0.45 ? lerp(0.0135, 0.0185, smooth(0, 0.45, v)) : 0.0185 * Math.sqrt(Math.max(0, 1 - ((v - 0.45) / 0.56) ** 2.4))),
        flap = (u: number, v: number, o: number): V3 => {
          M.getPoint(clamp(v), C);
          const k = (u - 0.5) * 2 * half(v),
            /* it is a little hollow, as a leaf is */
            c = o + 0.0035 * (1 - (2 * u - 1) ** 2) * (0.4 + v);
          return [s * (C.x + W[0] * k + N[0] * c), C.y + W[1] * k + N[1] * c, C.z + W[2] * k + N[2] * c];
        };
      q.use(fur, DARK[1]);
      q.surf(10, 12, (u, v) => flap(u, v, 0.0016), { flip: s > 0 });
      q.col('#8a6a52');
      q.surf(10, 12, (u, v) => flap(u, v, -0.0016), { flip: s < 0 });
      for (let i = 0; i < 120; i++) {
        const u = r.r(0.05, 0.95),
          v = r.r(0, 0.9),
          p = flap(u, v, 0.0014),
          e = flap(u, Math.min(1, v + 0.08), 0.0014);
        // prettier-ignore
        lock(q, p, [s * N[0], N[1], N[2]], [e[0] - p[0], e[1] - p[1] - 0.001, e[2] - p[2]], r.r(0.011, 0.018), r.r(0.0022, 0.0034), r.pick(DARK), 0.07);
      }
      q.build(g);
      g.position.set(s * 0.0255, 0.0285, -0.008);
      this.head.add(g);
      this.ears.push(g);
    }
    this.head.position.set(-0.186, 0.052, -0.062);
    this.head.rotation.set(0.05, Math.atan2(-0.42, -0.9), 0.05, 'YXZ');
    this.root.add(this.head);
    /* ---- the tail: it lies across whatever is there */
    const tl = new Builder(),
      // prettier-ignore
      TP: V3[] = [[0, 0, 0], [0.012, -0.01, -0.07], [-0.02, -0.0165, -0.152], [-0.086, -0.018, -0.226], [-0.168, -0.0165, -0.28]];
    const tc = new THREE.CatmullRomCurve3(TP.map((p) => new THREE.Vector3(...p))),
      tr = (t: number) => 0.0135 * (1 - 0.72 * Math.pow(t, 1.6));
    tl.use(fur, TAN[1]);
    tl.tube(
      Array.from({ length: 14 }, (_, i) => tc.getPoint(i / 13).toArray()),
      tr,
      9,
      true,
    );
    for (let i = 0; i < 230; i++) {
      const t = Math.pow(r(), 0.8) * 0.985,
        a = r.r(-2.4, 2.4);
      tc.getPoint(t, C);
      tc.getTangent(t, T);
      const sd = unit([T.z, 0, -T.x]),
        n: V3 = unit([sd[0] * Math.sin(a), Math.cos(a), sd[2] * Math.sin(a)]);
      const p = add([C.x, C.y, C.z], n, tr(t) * 0.8),
        L = r.r(0.026, 0.05) * (0.75 + 0.5 * Math.sin(t * PI));
      /* its own floor is lower than the place it is fastened at */
      p[1] += 0.035;
      tl.push().t(0, -0.035, 0);
      lock(tl, p, n, [T.x, T.y - 0.12, T.z], L, r.r(0.0046, 0.0076) * (1 - 0.4 * t), r.pick(t > 0.8 ? CREAM : Math.cos(a) > 0.5 ? DARK : TAN), 0.2);
      tl.pop();
    }
    tl.build(this.tail);
    this.tail.position.set(0.156, 0.035, -0.012);
    this.tail.rotation.order = 'YXZ';
    this.root.add(this.tail);
    if (blanket) this.blanket();
    this.root.traverse((m: any) => m.isMesh && ((m.castShadow = true), (m.receiveShadow = true)));
  }
  private blanket() {
    const m = mat(null, { map: plaid(), rough: 1, fuzz: 0.7, side: THREE.DoubleSide, key: 'plaid' }),
      b = new Builder(),
      r = rng(5),
      W = 0.62,
      D = 0.5;
    b.use(m, '#ffffff');
    b.surf(
      30,
      24,
      (u, v) => {
        const e = Math.min(u, 1 - u, v, 1 - v),
          x = (u - 0.5) * W - 0.02,
          z = (v - 0.5) * D + 0.085;
        return [x, 0.0012 + 0.009 * smooth(0, 0.05, e) + 0.0035 * smooth(0, 0.2, e) * (1 + Math.sin(x * 19 + z * 7) * Math.sin(z * 23 - x * 5)), z];
      },
      { flip: true, us: 2.4, vs: 1.9 },
    );
    /* a fringe at both ends */
    b.use(mat(null, { rough: 1, key: 'fringe' }), '#e2d2aa');
    for (const s of [-1, 1])
      for (let i = 0; i < 40; i++) {
        const z = (i / 39 - 0.5) * D * 0.98 + 0.085,
          x = s * W * 0.5 - 0.02;
        // prettier-ignore
        b.tube([[x - s * 0.004, 0.003, z], [x + s * 0.016, 0.0022, z + r.r(-0.004, 0.004)], [x + s * r.r(0.022, 0.032), 0.0014, z + r.r(-0.007, 0.007)]], 0.0013, 3, false);
      }
    b.build(this.root);
  }
  /** 0 = asleep, 1 = one eye is open */
  eye(k: number) {
    this.ball.visible = k > 0.06;
    this.ball.scale.set(1, Math.max(0.05, k), 0.6 + 0.4 * k);
    this.lid.position.y = -0.0052 * k;
    this.lid.scale.y = 1 - 0.3 * k;
  }
  /** t = seconds, dream = how fast he is running in there (0 to 1) */
  breathe(t: number, dream = 0) {
    const s = Math.sin,
      k = s(t * 1.55);
    this.body.scale.set(1 + 0.006 * k, 1 + 0.03 * k, 1 + 0.012 * k);
    this.head.position.y = 0.052 + 0.0016 * k;
    this.head.rotation.z = 0.05 + 0.02 * dream * s(t * 13);
    this.paws.forEach((p, i) => {
      p.rotation.y = 0.13 * dream * s(t * 14 + i * 2.3);
      p.rotation.x = 0.03 * dream * Math.max(0, s(t * 14 + i * 2.3 + 1));
    });
    this.ears.forEach(
      (e, i) => (e.rotation.z = (i ? -1 : 1) * (0.02 + 0.3 * dream * Math.max(0, s(t * 9 + i * 2)) * smooth(0.3, 0.9, s(t * 1.9 + i)))),
    );
  }
}

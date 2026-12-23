// Heads. How a face is shaped, what is painted on it, and everything in it that moves: eyes, lids, brows, lips, jaw.
// Sizes are in heads: the chin is at y -0.5, the crown at 0.5; +x is the person's own left, +z the front.
import * as THREE from 'three';
import { PI, TAU, clamp, curve, lerp, rng, smooth } from '../core/util';
import type { Builder } from '../gfx/builder';
import type { BoneName, Look, Rig, W } from './character';

/** what makes a face this one and no other. Whatever a Look leaves out comes from the age, the build and the seed, so no two strangers look alike */
export interface Face {
  /** how wide the lower half is: 0.85 pointed, 1.15 square */ jaw: number;
  /** how far the chin comes forward, -1 to 1 */ chin: number;
  /** round cheeks, 0 to 1.3 */ cheek: number;
  /** cheekbones with hollows under them, 0 to 1 */ bone: number;
  /** the edge above the eyes, 0 to 1.4 */ ridge: number;
  /** how far the nose comes out */ nose: number;
  noseW: number;
  /** long 1, short -1 */ noseL: number;
  /** the tip turns up 1, down -1 */ tip: number;
  /** high between the eyes 1, flat 0 */ bridge: number;
  /** broken once, 0 to 1 */ bump: number;
  /** size of the eyes */ eyeR: number;
  /** further apart, in heads */ eyeX: number;
  eyeY: number;
  /** the outer corners go up, in radians */ tilt: number;
  /** how far the upper lid hangs over the eye when nothing happens, in radians */ hood: number;
  /** bags under the eyes, 0 to 1 */ bag: number;
  /** the pale or dark rings of somebody who has not slept, 0 to 1 */ tired: number;
  /** width of the mouth, height of it in heads, how full the lips are */ mouth: number;
  mouthY: number;
  upLip: number;
  loLip: number;
  /** size of the ears, and how far they stick out, 0 to 1 */ ear: number;
  earOut: number;
  browT: number;
  /** further from the eye, in heads */ browY: number;
  /** the inner end higher, in radians */ browA: number;
  browL: number;
  /** how much the years have drawn into the face, 0 to 1 */ lines: number;
  /** not shaved today, 0 to 1 */ stubble: number;
  /** how many freckles, 0 to 1 */ freckles: number;
  /** red from the wind, 0 to 1 */ ruddy: number;
  /** a mole, where: x and y in heads */ mole: [number, number] | null;
  /** a scar: from, to */ scar: [number, number, number, number] | null;
  /** a tooth that is missing or has only half come through: which one, counted from the middle, + left, - right, and how much of it is there */ gap:
    [number, number] | null;
  /** colour on the lids, and a line round the eyes 0 to 1 */ shadow: string | null;
  liner: number;
}
export function faceOf(L: Look): Face {
  const age = L.age ?? 30,
    kid = age < 14,
    fem = L.fem ?? 0,
    m = kid ? 0.4 : 1 - clamp(fem * 1.25),
    old = smooth(46, 74, age),
    stout = clamp((L.belly ?? 0) * 13 + ((L.build ?? 1) - 1) * 1.8),
    r = rng((L.seed ?? 7) * 271 + 19),
    v = (a: number) => (r() + r() - 1) * a,
    jaw = v(0.1),
    nose = v(0.17),
    eye = v(0.07),
    brow = v(0.4);
  return {
    jaw: L.jaw ?? 1 + jaw + (kid ? 0 : m * 0.07 - (1 - m) * 0.05) + stout * 0.05,
    chin: (kid ? -0.25 : m * 0.35 - 0.05) + v(0.4),
    cheek: (kid ? 0.9 : 0.3 + stout * 0.6 - old * 0.3) + v(0.3),
    bone: kid ? 0 : clamp(0.35 + v(0.4) + old * 0.35 - stout * 0.3),
    ridge: (kid ? 0.35 : 0.3 + m * 0.75) + v(0.25),
    nose: L.nose ?? 1 + nose + old * 0.12,
    noseW: 1 + v(0.25) + (kid ? 0 : m * 0.1),
    noseL: (kid ? -0.6 : old * 0.4) + v(0.6),
    tip: (kid ? 0.6 : fem * 0.2 - old * 0.3) + v(0.6),
    bridge: (kid ? 0 : 0.25 + m * 0.35) + v(0.35),
    bump: r() < 0.12 && !kid ? 0.6 : 0,
    eyeR: L.eyeR ?? 1 + eye,
    eyeX: v(0.014),
    eyeY: v(0.012),
    tilt: v(0.12) - old * 0.06,
    hood: (kid ? 0 : 0.06 + old * 0.14) + v(0.08),
    bag: clamp((kid ? 0 : smooth(34, 66, age) * 0.7) + v(0.25)),
    tired: clamp((kid ? 0.05 : 0.2) + v(0.25) + old * 0.2),
    mouth: 1 + v(0.16),
    mouthY: v(0.012),
    upLip: 1 + v(0.3) - old * 0.35 - m * 0.12,
    loLip: 1 + v(0.3) - old * 0.25,
    ear: 1 + v(0.12) + old * 0.18,
    earOut: clamp(0.15 + v(0.5) + (kid ? 0.1 : 0)),
    browT: L.browT ?? 1 + brow * 0.8 + (kid ? -0.1 : m * 0.25 - (1 - m) * 0.2),
    browY: v(0.014),
    browA: v(0.14),
    browL: 1 + v(0.14),
    lines: kid ? 0 : clamp(smooth(30, 72, age) * 0.95 + v(0.12) * smooth(24, 40, age)),
    stubble: kid || fem > 0.4 ? 0 : clamp(v(0.8)),
    freckles: L.freckles ? 1 : 0,
    ruddy: clamp(0.25 + v(0.4) + (kid ? 0.2 : 0)),
    mole: !kid && r() < 0.2 ? [r.s() * r.r(0.1, 0.24), r.r(-0.33, -0.16)] : null,
    scar: null,
    gap: null,
    shadow: null,
    liner: 0,
    ...L.face,
  };
}

/** half as wide as the head is at this height; how far it comes forward, and back */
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
const HEAD: W = [['head', 1]],
  SQ = 2 / 2.25,
  bump = (d: number) => Math.exp(-d * d);
export class HeadShape {
  /** the eyes: height, how far from the middle, size */ EY: number;
  EX: number;
  re: number;
  /** the mouth: height, half its width. The tip of the nose: height */ MY: number;
  MW: number;
  NY: number;
  round: number;
  /** how far each lid is from the middle of the open eye, in radians */ lids: [number, number];
  F: Face;
  constructor(public L: Look) {
    const F = (this.F = faceOf(L));
    this.round = L.age !== undefined && L.age < 14 ? 1 : 0;
    this.EY = (this.round ? -0.05 : -0.01) + F.eyeY;
    this.re = (this.round ? 0.092 : 0.078) * F.eyeR;
    this.EX = (this.round ? 0.165 : 0.156) + F.eyeX;
    this.MY = -0.265 + F.mouthY;
    this.MW = (this.round ? 0.092 : 0.106) * F.mouth;
    this.lids = [0.45 - F.hood, 0.47 - 0.05 * F.bag];
    this.NY = this.EY - 0.115 - 0.02 * F.noseL + 0.008 * F.tip;
  }
  w(y: number) {
    const F = this.F;
    return (
      KW(y) * (1 + this.round * 0.05) * (y < 0 ? lerp(1, F.jaw, smooth(0, -0.4, y)) : 1) +
      (F.cheek - 0.4) * 0.022 * bump((y + 0.2) / 0.12) +
      F.bone * 0.008 * bump((y + 0.06) / 0.06) -
      F.bone * 0.012 * bump((y + 0.23) / 0.07)
    );
  }
  /** nose, brows, cheeks, chin: how far each of them stands out */
  feat(x: number, y: number) {
    const F = this.F,
      ax = Math.abs(x),
      ny = this.NY,
      EY = this.EY,
      kid = this.round;
    let z = 0;
    if (ax < 0.16 && y > ny - 0.08 && y < EY + 0.14) {
      const root = EY + 0.09,
        t = clamp((root - y) / (root - ny)),
        out = y >= ny ? lerp(F.bridge * 0.3 * smooth(0, 0.3, t), 1, Math.pow(t, 1.4)) : smooth(ny - 0.036 - 0.014 * F.tip, ny - 0.002, y),
        sx = lerp(0.03, 0.05 * F.noseW, smooth(0.25, 1, t));
      z += F.nose * (kid ? 0.08 : 0.1) * (out + F.bump * 0.3 * bump((t - 0.42) / 0.17)) * bump(x / sx);
      z += F.nose * 0.014 * bump(x / (0.036 * F.noseW)) * bump((y - ny) / 0.03);
      z += F.nose * 0.021 * bump((ax - 0.047 * F.noseW) / 0.021) * bump((y - ny + 0.012) / 0.02);
    }
    z -= 0.036 * bump((ax - this.EX) / 0.085) * bump((y - EY) / 0.06);
    z += 0.014 * F.ridge * bump((ax - 0.14) / 0.12) * bump((y - EY - 0.105) / 0.035);
    z += 0.026 * F.cheek * bump((ax - 0.2) / 0.09) * bump((y - EY + 0.115) / 0.075);
    z +=
      F.bone * (0.012 * bump((ax - 0.23) / 0.07) * bump((y - EY + 0.075) / 0.035) - 0.016 * bump((ax - 0.21) / 0.07) * bump((y - EY + 0.2) / 0.06));
    z += 0.016 * bump(x / 0.11) * bump((y - this.MY + 0.005) / 0.06);
    z -= 0.011 * bump(x / 0.08) * bump((y - this.MY + 0.07) / 0.018);
    z += (0.02 + 0.022 * F.chin) * bump(x / 0.085) * bump((y + 0.41) / 0.05);
    z += 0.007 * F.bag * bump((ax - this.EX) / 0.07) * bump((y - EY + 0.098) / 0.017);
    return z;
  }
  /** a point of the surface: a goes round from the nose (0) to the left (+) and the right (-) */
  p(a: number, y: number, off = 0): number[] {
    const w = this.w(y),
      s = Math.sin(a),
      c = Math.cos(a);
    const x = w * Math.sign(s) * Math.pow(Math.abs(s), SQ),
      d = c > 0 ? KF(y) : KB(y);
    let z = d * Math.sign(c) * Math.pow(Math.abs(c), SQ);
    if (c > 0) z += this.feat(x, y) * smooth(0, 0.35, c);
    if (!off) return [x, y, z];
    const l = Math.hypot(x, y * 0.8, z) || 1;
    return [x + (x / l) * off, y + ((y * 0.8) / l) * off, z + (z / l) * off];
  }
  /** the same without a face: what hair and hats lie on */
  bare(a: number, y: number): number[] {
    const s = Math.sin(a),
      c = Math.cos(a);
    return [this.w(y) * Math.sign(s) * Math.pow(Math.abs(s), SQ), y, (c > 0 ? KF(y) : KB(y)) * Math.sign(c) * Math.pow(Math.abs(c), SQ)];
  }
  /** the point of the bare skull in the direction (x, y, z) from the middle of the head, `off` above it */
  on(x: number, y: number, z: number, off = 0): number[] {
    const h = Math.hypot(x, z) || 1e-6,
      el = Math.atan2(y, h),
      E = 2 / SQ,
      cx = Math.pow(Math.abs(x) / h, E),
      cz = Math.pow(Math.abs(z) / h, E);
    let lo = -0.499,
      hi = 0.4999,
      R = 0,
      q = 0;
    for (let k = 0; k < 12; k++) {
      q = (lo + hi) / 2;
      R = Math.pow(cx / Math.pow(this.w(q), E) + cz / Math.pow(z > 0 ? KF(q) : KB(q), E), -1 / E);
      if (Math.atan2(q, R) < el) lo = q;
      else hi = q;
    }
    const px = (R * x) / h,
      pz = (R * z) / h,
      l = Math.hypot(px, q * 0.8, pz) || 1;
    return [px * (1 + off / l), q * (1 + (0.8 * off) / l), pz * (1 + off / l)];
  }
  fz(x: number, y: number) {
    const w = this.w(y),
      n = 2.25,
      q = clamp(Math.abs(x) / (w || 1e-3), 0, 0.999);
    return KF(y) * Math.pow(1 - Math.pow(q, n), 1 / n) + this.feat(x, y);
  }
  /** which way round the head a point of the face is */
  angle(x: number, y: number) {
    return Math.sign(x) * Math.asin(Math.pow(clamp(Math.abs(x) / (this.w(y) || 1e-3), 0, 1), 1 / SQ));
  }
  /** the line between the lips */
  seam(x: number) {
    const s = Math.min(1.15, Math.abs(x) / this.MW);
    return this.MY + 0.007 * s * s - 0.003 * bump(s / 0.2);
  }
  /** how thick each lip is here */
  lip(x: number, up: boolean) {
    const s = Math.abs(x) / this.MW,
      q = Math.pow(Math.max(0, 1 - s * s), 0.62);
    return up ? this.F.upLip * 0.034 * q * (1 - 0.26 * bump(s / 0.15)) : this.F.loLip * 0.041 * q;
  }
  /** and how far it stands out */
  pout(x: number, y: number, up: boolean) {
    const s = Math.abs(x) / this.MW;
    if (s > 1) return 0;
    const v = Math.abs(y - this.seam(x)) / (this.lip(x, up) + 0.004),
      q = v < 0.42 ? 0.3 + 0.7 * Math.sin((v / 0.42) * PI * 0.5) : v < 1.7 ? 0.5 + 0.5 * Math.cos(((v - 0.42) / 1.28) * PI) : 0;
    return q * Math.pow(1 - s * s, 0.6) * (up ? 0.0105 * this.F.upLip : 0.0145 * this.F.loLip);
  }
  /** which bones move the skin here. `up`: above the line between the lips */
  skin(x: number, y: number, z: number, up: boolean): W {
    if (z < 0.03) return HEAD;
    const ax = Math.abs(x),
      s = ax / this.MW,
      dy = y - this.seam(x),
      c = s >= 1 ? 1 : smooth(0.15, 1, s),
      q = Math.hypot(Math.max(0, ax - this.MW) / 0.1, dy / (up ? 0.09 : 0.08)),
      k = smooth(1, 0.34, q),
      jw = up ? 0 : smooth(-0.012, -0.085, dy) * smooth(0.345, 0.2, ax) * (1 - k),
      ck = 0.9 * bump((ax - 0.205) / 0.1) * bump((y - this.EY + 0.12) / 0.075) * (1 - k) * (1 - jw),
      b0 = 0.62 * bump((y - this.EY - 0.135) / 0.055),
      bl = b0 * bump((x - this.EX) / 0.13),
      br = b0 * bump((x + this.EX) / 0.13),
      rest = Math.max(0, 1 - k - jw - ck - bl - br);
    const w: W = [
      ['head', rest],
      [up ? 'mU' : 'mD', k * (1 - c)],
      [x >= 0 ? 'mL' : 'mR', k * c],
      ['jaw', jw],
      [x >= 0 ? 'ckL' : 'ckR', ck],
      ['browL', bl],
      ['browR', br],
    ];
    return w;
  }
}

// ---------- the piece of the sheet for the face: teeth in the top eighth, under them the skin from hairline to chin, from ear to ear
const FA = 1.92,
  FT = 0.38,
  TE = 1 / 8;
const faceUV = (a: number, y: number): number[] => [
  0.5 + clamp(a / (2 * FA), -0.5, 0.5),
  TE + 0.004 + clamp((FT - y) / (FT + 0.5)) * (1 - TE - 0.004),
];
const css = (c: string, a: number) => `rgba(${c},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
/** what has to be painted on white paper so that this skin times the paper gives that colour */
const over = (want: THREE.Color, skin: THREE.Color) => {
  const c = new THREE.Color(want.r / Math.max(skin.r, 1e-3), want.g / Math.max(skin.g, 1e-3), want.b / Math.max(skin.b, 1e-3)),
    f = (v: number) => Math.round(255 * (v >= 1 ? 1 : v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  return [f(c.r), f(c.g), f(c.b)].join(',');
};
/** white paper is bare skin; everything painted here is multiplied with it */
export function paintFace(g: CanvasRenderingContext2D, w: number, h: number, hs: HeadShape) {
  const { L, F, EX, EY, MW, MY, NY, round: kid } = hs,
    r = rng((L.seed ?? 7) * 77 + 5),
    skin = new THREE.Color(L.skin),
    dark = skin.r + skin.g + skin.b < 0.75,
    fem = L.fem ?? 0,
    X = (x: number, y: number) => (0.5 + clamp(hs.angle(x, y) / (2 * FA), -0.5, 0.5)) * w,
    Y = (y: number) => (TE + clamp((FT - y) / (FT + 0.5)) * (1 - TE)) * h,
    kx = w / (2 * FA) / 0.35,
    ky = (h * (1 - TE)) / (FT + 0.5),
    both = [1, -1];
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  const dab = (x: number, y: number, rx: number, ry: number, c: string, a: number, turn = 0, hard = 0) => {
    if (a <= 0.004) return;
    g.save();
    g.translate(X(x, y), Y(y));
    g.scale(kx, ky);
    g.rotate(turn);
    g.scale(rx, ry);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(hard, css(c, a));
    q.addColorStop(lerp(hard, 1, 0.5), css(c, a * 0.5));
    q.addColorStop(1, css(c, 0));
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, 1, 0, TAU);
    g.fill();
    g.restore();
  };
  /** a band along a few points, thin at the ends */
  const band = (pts: number[][], wd: (t: number) => number, c: string) => {
    const n = 14,
      P: number[][] = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (pts.length - 1),
        k = Math.min(pts.length - 2, Math.floor(t)),
        f = t - k,
        [a, b, d, e] = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)]],
        q = (j: number) =>
          0.5 * (2 * b[j] + (d[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f * f * f);
      P.push([q(0), q(1)]);
    }
    g.fillStyle = c;
    g.beginPath();
    for (let side = 0; side < 2; side++)
      for (let j = 0; j <= n; j++) {
        const i = side ? n - j : j,
          a = P[Math.max(0, i - 1)],
          b = P[Math.min(n, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          o = (side ? -1 : 1) * wd(i / n),
          x = P[i][0] - ((b[1] - a[1]) / l) * o,
          y = P[i][1] + ((b[0] - a[0]) / l) * o;
        side || j ? g.lineTo(X(x, y), Y(y)) : g.moveTo(X(x, y), Y(y));
      }
    g.closePath();
    g.fill();
  };
  /** a fold in the skin: soft, with a darker bottom */
  const fold = (pts: number[][], wd: number, a: number, c = '128,80,66') => {
    if (a <= 0.01) return;
    for (const [k, q] of [
      [3, 0.16],
      [2, 0.2],
      [1.1, 0.26],
      [0.5, 0.36],
    ])
      band(pts, (t) => wd * k * Math.sin(clamp(0.08 + t * 0.88) * PI), css(c, a * q));
  };
  const red = dark ? '214,120,104' : '236,138,120';
  /* skin is never one colour */
  for (let i = 0; i < 26; i++)
    dab(r.r(-0.3, 0.3), r.r(-0.45, 0.3), r.r(0.05, 0.13), r.r(0.04, 0.1), i % 3 ? '232,196,186' : '214,206,188', r.r(0.05, 0.14));
  const bl = (kid ? 0.3 : 0.17) + F.ruddy * 0.42 + fem * 0.06;
  for (const s of both) {
    dab(s * 0.205, EY - 0.125, 0.115, 0.085, red, bl);
    dab(s * 0.235, EY - 0.1, 0.07, 0.05, red, bl * 0.5);
  }
  dab(0, NY + 0.004, 0.055, 0.045, red, bl * 0.85);
  dab(0, -0.42, 0.08, 0.05, red, bl * 0.3);
  dab(0, 0.2, 0.26, 0.12, '232,214,196', 0.3);
  for (const s of both) {
    /* round the eyes */
    dab(s * EX, EY + 0.075, 0.115, 0.05, '166,118,106', 0.36 + F.lines * 0.16);
    dab(s * (EX - 0.082), EY + 0.012, 0.036, 0.055, '146,96,88', 0.42);
    dab(s * EX, EY - 0.083, 0.095, 0.03, '158,106,116', 0.16 + F.tired * 0.62, s * -0.08);
    if (F.bag > 0.12)
      fold(
        [
          [s * (EX - 0.075), EY - 0.062],
          [s * (EX - 0.02), EY - 0.108],
          [s * (EX + 0.05), EY - 0.104],
          [s * (EX + 0.095), EY - 0.06],
        ],
        0.006,
        F.bag * 0.72,
      );
    /* what is left of the eyes from very far away: behind the real ones */
    dab(s * EX, EY, 0.056, 0.036, '16,12,12', 0.95, 0, 0.45);
    /* the nose: wings, nostrils */
    dab(s * 0.027 * F.noseW, NY - 0.024 + 0.006 * F.tip, 0.0165 * F.noseW, 0.0105, '28,12,10', 0.88, s * 0.35, 0.25);
    fold(
      [
        [s * 0.052 * F.noseW, NY + 0.02],
        [s * 0.07 * F.noseW, NY - 0.006],
        [s * 0.056 * F.noseW, NY - 0.034],
      ],
      0.0052,
      0.42,
    );
    dab(s * 0.045, EY - 0.03, 0.022, 0.07, '196,150,136', 0.24);
  }
  dab(0, NY - 0.046, 0.075, 0.022, '156,104,92', 0.36);
  dab(0, NY - 0.072, 0.013, 0.03, '176,124,112', 0.34);
  /* what the years have drawn */
  const A = F.lines;
  if (A > 0.05) {
    for (const s of both) {
      fold(
        [
          [s * 0.072 * F.noseW, NY + 0.006],
          [s * (0.105 + 0.012 * F.cheek), NY - 0.055],
          [s * (MW + 0.03), MY + 0.02],
          [s * (MW + 0.034), MY - 0.035],
        ],
        0.0065,
        Math.min(1, A * 1.35),
      );
      fold(
        [
          [s * (MW + 0.012), MY - 0.012],
          [s * (MW + 0.02), MY - 0.05],
          [s * (MW + 0.012), MY - 0.085],
        ],
        0.006,
        (A - 0.25) * 0.8,
      );
      for (let i = 0; i < 3; i++)
        fold(
          [
            [s * (EX + 0.1), EY + 0.02 - i * 0.022],
            [s * (EX + 0.135), EY + 0.034 - i * 0.03],
            [s * (EX + 0.165), EY + 0.04 - i * 0.042],
          ],
          0.0036,
          A * 0.85,
        );
      fold(
        [
          [s * (EX + 0.05), EY - 0.115],
          [s * (EX + 0.085), EY - 0.17],
          [s * (EX + 0.07), EY - 0.235],
        ],
        0.0085,
        (A - 0.55) * 0.55,
      );
      fold(
        [
          [s * 0.018, EY + 0.13],
          [s * 0.022, EY + 0.1],
          [s * 0.016, EY + 0.07],
        ],
        0.0046,
        A * 0.62 * clamp(F.ridge),
      );
      dab(s * 0.2, EY - 0.19, 0.07, 0.07, '176,128,116', A * 0.4 * (0.4 + F.bone));
    }
    for (let i = 0; i < 3; i++) {
      const y = EY + 0.2 + i * 0.05,
        q = 0.2 - i * 0.025;
      fold(
        [
          [-q + r.r(-0.03, 0.03), y - 0.012],
          [-q * 0.4, y + 0.004],
          [q * 0.35, y - 0.002],
          [q + r.r(-0.03, 0.03), y - 0.01],
        ],
        0.0048,
        A * [0.75, 0.62, 0.42][i],
      );
    }
    if (A > 0.75)
      for (let i = 0; i < 9; i++)
        dab(r.s() * r.r(0.12, 0.33), r.r(-0.2, 0.34), r.r(0.008, 0.02), r.r(0.006, 0.013), '196,140,108', r.r(0.3, 0.62), 0, 0.3);
  }
  /* the shadow of a beard that was shaved this morning, or yesterday */
  if (F.stubble > 0.05) {
    const s0 = F.stubble;
    for (let i = 0; i <= 10; i++) {
      const x = lerp(-0.27, 0.27, i / 10);
      dab(x, -0.36 + 0.75 * x * x, 0.085, 0.085, '128,122,126', 0.2 * s0);
    }
    dab(0, NY - 0.072, 0.1, 0.024, '122,114,116', 0.34 * s0);
    g.fillStyle = css('58,46,42', 0.3 * s0);
    for (let i = 0; i < 620; i++) {
      const x = r.r(-0.29, 0.29),
        top = Math.abs(x) < 0.12 ? NY - 0.045 : lerp(-0.26, -0.12, smooth(0.12, 0.28, Math.abs(x))),
        y = lerp(top, -0.485, Math.pow(r(), 0.8));
      if (Math.abs(x) < MW * 1.1 && y > MY - 0.055 && y < MY + 0.04) continue;
      g.fillRect(X(x, y), Y(y), w / 330, h / 230);
    }
  }
  if (F.freckles > 0) {
    const n = Math.round(58 * F.freckles);
    for (let i = 0; i < n; i++) {
      const s = r.s(),
        x = i % 4 ? s * Math.abs(0.17 + (r() + r() - 1) * 0.15) : (r() + r() - 1) * 0.07,
        y = EY - (i % 4 ? 0.12 : 0.06) + (r() + r() + r() - 1.5) * 0.062,
        q = r.r(0.003, 0.0066);
      dab(x, y, q * 1.15, q, dark ? '120,82,66' : '188,124,92', r.r(0.4, 0.92), 0, 0.5);
    }
  }
  if (F.mole) dab(F.mole[0], F.mole[1], 0.011, 0.0105, '62,34,26', 0.95, 0, 0.55);
  if (F.scar) band([F.scar.slice(0, 2), F.scar.slice(2)], (t) => 0.0062 * Math.sin((0.15 + t * 0.7) * PI), css('255,214,204', 0.9));
  /* lips: a little redder than the skin, unless somebody has painted them */
  {
    const lip = new THREE.Color(L.lips ?? (dark ? '#8a4a3c' : '#b5695c')),
      sat = Math.max(lip.r, lip.g, lip.b) / (Math.min(lip.r, lip.g, lip.b) + 1e-3),
      painted = !kid && fem > 0.5 && sat > 5.4,
      k = painted ? 0.94 : kid ? 0.46 : fem > 0.5 ? 0.62 : 0.4,
      c = skin.clone().lerp(lip, k),
      up = over(c.clone().multiplyScalar(painted ? 0.88 : 0.8), skin),
      lo = over(c, skin),
      shape = (top: boolean, grow: number) => {
        g.beginPath();
        for (let i = 0; i <= 24; i++) {
          const x = lerp(-1, 1, i / 24) * MW * (0.985 + grow * 0.6),
            y = hs.seam(x) + (top ? 1 : -1) * hs.lip(x, top) * (1.04 + grow * 2);
          i ? g.lineTo(X(x, y), Y(y)) : g.moveTo(X(x, y), Y(y));
        }
        for (let i = 24; i >= 0; i--) {
          const x = lerp(-1, 1, i / 24) * MW * 0.99,
            y = hs.seam(x) + (top ? -0.003 : 0.003);
          g.lineTo(X(x, y), Y(y));
        }
        g.closePath();
        g.fill();
      };
    dab(0, MY - 0.041 * F.loLip - 0.022, 0.075, 0.018, '158,108,96', 0.42);
    for (const [grow, a] of painted
      ? [
          [0.03, 0.4],
          [0, 0.92],
        ]
      : [
          [0.1, 0.3],
          [0.03, 0.42],
          [-0.05, 0.6],
        ]) {
      g.fillStyle = css(lo, a);
      shape(false, grow);
      g.fillStyle = css(up, a);
      shape(true, grow);
    }
    const line: number[][] = [];
    for (let i = 0; i <= 8; i++) {
      const x = lerp(-1.03, 1.03, i / 8) * MW;
      line.push([x, hs.seam(x)]);
    }
    band(line, (t) => 0.0085 * Math.sin(clamp(0.1 + t * 0.8) * PI), css('96,40,36', 0.34));
    band(line, (t) => 0.0042 * Math.sin(clamp(0.14 + t * 0.72) * PI), css('52,16,16', 0.8));
    for (const s of both) dab(s * MW * 1.05, hs.seam(MW) - 0.002, 0.018, 0.014, '122,70,60', 0.5);
  }
  /* teeth: the upper row in the left half of the strip, the lower row in the right */
  const th = h * TE,
    ivory = kid ? '#efe8da' : F.lines > 0.7 ? '#d6c8a6' : '#e4dac4';
  for (const low of [0, 1]) {
    const x0 = low * w * 0.5,
      sizes = low ? [0.62, 0.66, 0.78, 0.8, 0.86] : [1.12, 0.84, 0.94, 0.86, 0.84],
      unit = (w * 0.25 * 0.98) / sizes.reduce((a, b) => a + b);
    g.fillStyle = '#150506';
    g.fillRect(x0, 0, w * 0.5, th - 1);
    g.fillStyle = '#8f4c48';
    g.fillRect(x0, low ? th * 0.86 : 0, w * 0.5, th * 0.14 - 1);
    for (const s of both) {
      let x = x0 + w * 0.25;
      sizes.forEach((q, i) => {
        const wd = q * unit,
          there = !low && F.gap && F.gap[0] === s * (i + 1) ? F.gap[1] : 1,
          len = th * (low ? [0.66, 0.66, 0.7, 0.62, 0.6] : [0.86, 0.76, 0.84, 0.72, 0.68])[i] * there,
          a = s > 0 ? x : x - wd;
        if (len > 1) {
          g.fillStyle = i > 2 ? '#c9bda4' : ivory;
          g.fillRect(a + wd * 0.045, low ? th - 1 - len : 0, wd * 0.91, len);
          g.fillStyle = 'rgba(120,70,50,.28)';
          g.fillRect(a + wd * 0.045, low ? th - 1 - len * 0.2 : 0, wd * 0.91, len * 0.2);
        }
        x += s * wd;
      });
    }
  }
}

/** the head and everything in the face, as triangles */
export function buildHead(
  rig: Rig,
  hs: HeadShape,
  o: {
    hh: number;
    HC: THREE.Vector3;
    lod: number;
    skin: THREE.Color;
    blush: THREE.Color;
    hidden: (a: number, y: number) => boolean;
    noEars?: boolean;
  },
) {
  const { hh, HC, lod, skin, blush } = o,
    { L, F, EX, EY, MW, MY } = hs,
    J = rig.J,
    fem = L.fem ?? 0,
    kid = hs.round,
    fine = Math.sqrt(lod),
    white = new THREE.Color(1, 1, 1),
    hp = (q: number[]) => [HC.x + q[0] * hh, HC.y + q[1] * hh, HC.z + q[2] * hh],
    tmp = new THREE.Color();
  // ---- the skin, in two halves that meet at the line between the lips
  const nm = lod >= 0.9 ? 6 : lod >= 0.45 ? 4 : 3,
    no = Math.round(20 * fine),
    half: number[] = [],
    aM = hs.angle(MW, MY);
  for (let i = 0; i <= nm; i++) half.push(hs.angle((MW * i) / nm, MY));
  for (let i = 1; i <= no; i++) half.push(aM + (PI - aM) * Math.pow(i / no, 1.32));
  const As = [
      ...half
        .slice(1)
        .reverse()
        .map((a) => -a),
      ...half,
    ],
    nc = As.length - 1,
    mid = nc / 2,
    rows = (l: number[][]) => {
      const out = [l[0][0]];
      for (let i = 1; i < l.length; i++) {
        const [y, n] = l[i],
          y0 = l[i - 1][0],
          m = Math.max(1, Math.round(n * fine));
        for (let j = 1; j <= m; j++) out.push(lerp(y0, y, j / m));
      }
      return out;
    },
    low = rows([
      [-0.5, 0],
      [-0.485, 1],
      [-0.44, 2],
      [MY - 0.058, 5],
      [MY - 0.036, 2],
      [MY - 0.006, 4],
      [MY, 1],
    ]),
    high = rows([
      [MY, 0],
      [MY + 0.006, 1],
      [MY + 0.03, 4],
      [hs.NY - 0.045, 3],
      [hs.NY + 0.02, 6],
      [EY + 0.1, 8],
      [0.2, 4],
      [0.44, 6],
      [0.5, 3],
    ]),
    ends: number[] = [];
  for (const up of [false, true]) {
    const Ys = up ? high : low,
      nr = Ys.length - 1,
      base = rig.b('skin').p.length / 3;
    rig.at('head');
    rig.grid(
      'skin',
      nc,
      nr,
      (u, v) => {
        const a = As[Math.round(u * nc)],
          y0 = Ys[Math.round(v * nr)],
          x0 = Math.abs(a) < 1.4 ? hs.p(a, y0)[0] : 9,
          /* the rows near the mouth follow its line */
          y = Math.abs(a) < 1.4 ? y0 + (hs.seam(x0) - MY) * bump((y0 - MY) / 0.05) : y0,
          q = hs.p(a, y);
        if (q[2] > 0) q[2] += hs.pout(q[0], y, up);
        return {
          p: hp(q),
          w: hs.skin(q[0], y, q[2], up),
          c: tmp
            .copy(skin)
            .multiplyScalar(lerp(0.78, 1, smooth(-0.5, -0.43, y)))
            .clone(),
          uv: faceUV(a, y),
          g: y > 0.05 && o.hidden(a, y) ? 'hidden' : undefined,
        };
      },
      false,
      'face',
      true,
    );
    ends.push(up ? base : base + nr * (nc + 1));
  }
  {
    /* outside the mouth the two halves are one surface */
    const N = rig.b('skin').n;
    for (let i = 0; i <= nc; i++) {
      if (Math.abs(i - mid) < nm) continue;
      const a = (ends[0] + i) * 3,
        b = (ends[1] + i) * 3,
        s = [0, 1, 2].map((k) => N[a + k] + N[b + k]),
        l = Math.hypot(s[0], s[1], s[2]) || 1;
      for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = s[k] / l;
    }
  }
  // ---- the inside of the mouth: a dark bag, teeth on the skull and on the jaw, a tongue
  {
    const z0 = hs.fz(0, MY),
      ring: { x: number; up: boolean }[] = [];
    for (let i = -nm; i <= nm; i++) ring.push({ x: (-i * MW) / nm, up: true });
    for (let i = -nm + 1; i <= nm; i++) ring.push({ x: (i * MW) / nm, up: false });
    const n = ring.length - 1,
      inner = new THREE.Color('#5c231d'),
      deep = new THREE.Color('#1a0606');
    rig.at('mouth');
    rig.grid('wet', n, 3, (u, v) => {
      const { x, up } = ring[Math.round(u * n)],
        j = Math.round(v * 3),
        s = x / MW,
        q = Math.sqrt(Math.max(0, 1 - s * s)),
        y = hs.seam(x),
        z = hs.fz(x, y) + hs.pout(x, y, up),
        side = up ? 1 : -1,
        wi = hs.skin(x, y, z, up),
        back: W = up
          ? HEAD
          : [
              ['jaw', 0.8],
              ['head', 0.2],
            ];
      if (j === 0) return { p: hp([x, y, z - 0.0005]), w: wi, c: inner };
      if (j === 1) return { p: hp([x * 0.99, y + side * 0.002 * q, z - 0.014]), w: wi, c: inner };
      if (j === 2) return { p: hp([x * 0.95, y + side * (up ? 0.036 : 0.044) * q, Math.min(z - 0.05, z0 - 0.075 - 0.05 * s * s)]), w: back, c: deep };
      return { p: hp([x * 0.2, MY, z0 - 0.17]), w: HEAD, c: deep };
    });
    rig.at('teeth');
    for (const lowr of [0, 1])
      rig.grid(
        'wet',
        10,
        1,
        (u, v) => {
          const s = u * 2 - 1,
            x = s * MW * 0.86,
            z = z0 - 0.02 - lowr * 0.006 - 0.05 * s * s,
            y = lowr ? lerp(MY - 0.046, MY - 0.01, v) : lerp(MY - 0.009, MY + 0.03, v);
          return {
            p: hp([x, y, z - (lowr ? (1 - v) * 0.006 : v * 0.008)]),
            w: [[lowr ? 'jaw' : 'head', 1]],
            c: white,
            uv: [lowr * 0.5 + 0.004 + u * 0.492, (lowr ? 1 - v : 1 - v) * (TE - 0.006) + 0.002],
          };
        },
        false,
        'face',
      );
    rig.grid('wet', 8, 4, (u, v) => {
      const a = u * TAU,
        b = v * PI * 0.5;
      return {
        p: hp([Math.sin(a) * Math.cos(b) * MW * 0.55, MY - 0.034 + Math.sin(b) * 0.024, z0 - 0.078 + Math.cos(a) * Math.cos(b) * 0.042]),
        w: [['jaw', 1]],
        c: tmp.set('#a5524b').clone(),
      };
    });
  }
  // ---- ears, eyes, brows
  const lidc = skin
      .clone()
      .lerp(blush, 0.2)
      .multiplyScalar(kid ? 0.92 : 0.86),
    shade = F.shadow ? lidc.clone().lerp(new THREE.Color(F.shadow), 0.55) : lidc;
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? 1 : -1,
      R = hs.re * hh,
      e = J[`eye${s}`];
    rig.at('head');
    /* long hair lies over the ears */
    if (!o.noEars)
      rig.part(
        'head',
        'skin',
        (b: Builder) => {
          b.t(HC.x - J.head.x + k * hs.w(-0.02) * 0.985 * hh, HC.y - J.head.y + (EY - 0.005) * hh, HC.z - J.head.z - 0.035 * hh).ry(
            k * (0.36 + 0.5 * F.earOut),
          );
          b.surf(
            10,
            8,
            (u, w) => {
              const a = u * TAU,
                q = w * PI,
                m = Math.sin(q);
              return [
                k * (0.02 + 0.018 * Math.cos(q)) * hh,
                Math.cos(a) * m * 0.092 * hh * (1 + 0.12 * Math.cos(a)) * F.ear,
                (Math.sin(a) * m * 0.056 * hh * (1 + 0.1 * Math.cos(a)) - 0.01 * hh) * F.ear,
              ];
            },
            { flip: k < 0 },
          );
          b.col(blush.clone().multiplyScalar(0.62));
          b.surf(
            8,
            4,
            (u, w) => {
              const a = u * TAU,
                m = 0.3 + 0.7 * w;
              return [
                k * 0.0392 * hh - k * 0.006 * hh * (1 - w),
                (Math.cos(a) * m * 0.05 * hh + 0.008 * hh) * F.ear,
                (Math.sin(a) * m * 0.028 * hh - 0.01 * hh) * F.ear,
              ];
            },
            { flip: k > 0 },
          );
        },
        skin.clone().lerp(blush, 0.3),
      );
    /* the front of the ball only. The point's colour is the iris, its place on the ball says where the pupil is */
    rig.at('eyes');
    {
      const iris = new THREE.Color(L.eye || '#5a4632'),
        size = kid ? 1.1 : 1.03,
        W1: W = [[`eye${s}`, 1]];
      rig.grid('eye', 18, 14, (u, v) => {
        const a = (u - 0.5) * PI * 1.24,
          q = (v - 0.5) * PI,
          x = Math.sin(a) * Math.cos(q),
          y = Math.sin(q),
          z = Math.cos(a) * Math.cos(q);
        return {
          p: [e.x + x * R, e.y + y * R, e.z + z * R],
          w: W1,
          c: iris,
          uv: [z < 0 ? (x < 0 ? 0 : 1) : clamp(0.5 + (x / size) * 0.5), clamp(0.5 + (y / size) * 0.5)],
        };
      });
    }
    /* two lids that meet at the corners. The bone of a lid turns its middle fully and its corners not at all: they always close along one line */
    const AM = 1.17,
      wide = (a: number) => Math.pow(Math.max(0, 1 - (a / AM) ** 2), 0.62),
      [e0, e1] = hs.lids,
      cant = (a: number) => k * F.tilt * a,
      Rl = R * 1.075,
      on = (el: number, a: number, rad: number, m: number) => {
        const q = rad * (1 + 0.05 * 4 * m * (1 - m));
        return [e.x + Math.sin(a) * Math.cos(el) * q, e.y + Math.sin(el) * q, e.z + Math.cos(a) * Math.cos(el) * q];
      };
    rig.at('lids');
    for (const up of [true, false]) {
      const d = up ? 1 : -1,
        bone = `${up ? 'lid' : 'll'}${s}` as BoneName;
      rig.grid(
        'skin',
        16,
        6,
        (u, v) => {
          const a = (u - 0.5) * 2 * 1.4,
            m = wide(a),
            j = Math.round(v * 6),
            edge = (up ? e0 : -e1) * m + cant(a),
            el = j < 2 ? edge + d * 0.02 * j : lerp(edge + d * 0.02, d * 1.9, Math.pow((j - 1) / 5, 1.1)),
            q = m * (1 - 0.4 * smooth(1.2, 1.9, Math.abs(el)));
          return {
            p: on(el, a, j ? (up ? Rl : R * 1.045) : R * 1.004, m),
            w: [
              [bone, q],
              ['head', 1 - q],
            ],
            c: tmp
              .copy(up ? shade : lidc)
              .multiplyScalar((j === 0 ? 0.62 : 1) * (1 - 0.2 * bump((Math.abs(el) - 1.02) / 0.2)))
              .clone(),
          };
        },
        !up,
      );
    }
    rig.at('lash');
    {
      const n = 14,
        wing = fem > 0.5 && !kid ? 0.2 + 0.16 * F.liner : 0,
        thick = (0.0042 + 0.003 * clamp(fem) + 0.0055 * F.liner) * hh,
        pts: number[][] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = k * lerp(-AM * 0.97, AM + wing, t),
          m = wide(a),
          el = e0 * m + cant(a) + (Math.abs(a) > AM * 0.86 && t > 0.5 ? (Math.abs(a) - AM * 0.86) * 0.5 * (wing ? 1 : 0) : 0),
          q = on(el + 0.012, a, Rl * 1.012, m);
        pts.push([q[0] - e.x, q[1] - e.y, q[2] - e.z]);
      }
      rig.part(
        `lid${s}`,
        'hair',
        (b: Builder) => b.tube(pts, (t) => thick * Math.pow(Math.sin(clamp(0.03 + t * 0.94) * PI), 0.7) * lerp(0.7, 1.25, t), 5),
        '#17100e',
        (p) => {
          const m = wide(Math.atan2(p.x - e.x, p.z - e.z));
          return [
            [`lid${s}`, m],
            ['head', 1 - m],
          ];
        },
      );
    }
    rig.at('brow');
    {
      const bt = F.browT * 0.0165,
        cx = EX + 0.006,
        cy = EY + 0.128 + F.browY,
        z0 = hs.fz(cx, cy),
        col = new THREE.Color(L.brow || L.hair.c),
        n = 11,
        sl = Math.sin(F.browA),
        B0 = J[`brow${s}`];
      rig.grid(
        'hair',
        n,
        4,
        (u, v) => {
          const x = lerp(-0.082, 0.1, u) * F.browL,
            q = v * 2 - 1,
            th = bt * (0.62 + 0.5 * smooth(0, 0.3, u)) * (1 - 0.82 * smooth(0.5, 1, u)) * (1 + 0.16 * Math.sin(u * 47 + q * 2)),
            y = 0.017 * Math.sin(u * PI * 0.86) - 0.016 * u * u - sl * x + q * th,
            z = hs.fz(cx + x, cy + y) - z0 + 0.004 + 0.75 * bt * (1 - q * q) * (1 - 0.7 * u * u);
          return {
            p: [B0.x + k * x * hh, B0.y + y * hh, B0.z + z * hh],
            w: [[`brow${s}`, 1]],
            c: tmp
              .copy(col)
              .multiplyScalar(0.82 + 0.22 * Math.sin(u * 61 + q * 3) + 0.12 * q)
              .clone(),
          };
        },
        k < 0,
      );
    }
  }
}
/** where the bones of a face are, in the space of the whole body */
export function headBones(hs: HeadShape, hp: (q: number[]) => number[], put: (n: BoneName, q: number[]) => void) {
  const { EX, EY, MW, MY } = hs,
    F = hs.F;
  for (const [s, k] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const e = hp([k * EX, EY, hs.fz(EX, EY) - hs.re * 0.62]);
    put(`eye${s}`, e);
    put(`lid${s}`, e);
    put(`ll${s}`, e);
    put(`brow${s}`, hp([k * (EX + 0.006), EY + 0.128 + F.browY, hs.fz(EX, EY + 0.128 + F.browY) + 0.006]));
    put(`m${s}`, hp([k * MW, hs.seam(MW), hs.fz(MW, MY)]));
    put(`ck${s}`, hp([k * 0.205, EY - 0.12, hs.fz(0.205, EY - 0.12)]));
  }
  put('mU', hp([0, MY + 0.01, hs.fz(0, MY)]));
  put('mD', hp([0, MY - 0.012, hs.fz(0, MY)]));
  put('jaw', hp([0, -0.09, -0.03]));
}

// Hair, beards and hats. Hair is made of locks: each one is a strip of clay with two ridges and a tip, laid over the skull from where it grows to where it ends, and left to hang from there.
// Sizes are in heads, as in head.ts. A place on a head is [a, y]: a goes round from the nose (0) to their left (+) and right (-), y from the chin (-0.5) to the crown (0.5).
import * as THREE from 'three';
import { PI, TAU, clamp, lerp, noise2, rng, smooth } from '../core/util';
import type { Look, Rig, W } from './character';
import type { HeadShape } from './head';

type At = [number, number];
interface Lock {
  /** how thick, and how far above the skull */ th?: number;
  off?: number;
  /** stands out more in the middle, and at the tip */ out?: number;
  flick?: number;
  /** bends from side to side this far, this often */ wave?: number;
  freq?: number;
  /** goes round and round this far: ringlets */ curl?: number;
  /** how wide it is where it grows (0 to 1), and where it begins to get thin */ root?: number;
  tip?: number;
  /** a place that pulls it over on the way, or just how much it goes over the top (0 to 1) */ via?: At;
  rise?: number;
  c?: THREE.Color;
  /** how dark it is where it grows */ dark?: number;
  /** how many pieces along */ n?: number;
  /** which bones carry it, from where it is in the character */ w?: (p: number[]) => W;
}
const HEAD: W = [['head', 1]],
  /** below this hair leaves the skull and hangs */ FALL = -0.17,
  bump = (d: number) => Math.exp(-d * d);

/** how low the hair comes, all round the head */
export const hairline = (S: string, a: number) => {
  const q = Math.abs(a);
  if (S === 'bald') return q < 1.15 ? 0.6 : lerp(0.02, 0.1, smooth(1.2, 2.6, q));
  if (q < 0.75) return 0.285 - 0.03 * Math.cos(q * 4);
  if (q < 1.2) return lerp(0.27, 0.05, smooth(0.75, 1.15, q));
  if (q < 1.6) return lerp(0.05, -0.02, smooth(1.2, 1.6, q));
  return lerp(-0.02, -0.33, smooth(1.6, 2.35, q));
};
/** how low a hat comes: lower at the back than in front, or it looks like a pot */
export const rimOf = (hat: string, a: number) => {
  const c = 0.5 + 0.5 * Math.cos(a);
  return hat === 'beanie' ? lerp(-0.02, 0.165, c) : hat === 'patrol' ? lerp(0.07, 0.19, c) : hat === 'sou' ? lerp(0.0, 0.19, c) : lerp(0.03, 0.2, c);
};

/** everything that lays hair on one head */
export class Groom {
  readonly c0: THREE.Color;
  readonly c1: THREE.Color;
  readonly skin: THREE.Color;
  private k: number;
  private tmp = new THREE.Color();
  constructor(
    readonly rig: Rig,
    readonly L: Look,
    readonly hs: HeadShape,
    readonly hp: (q: number[]) => number[],
    readonly r: ReturnType<typeof rng>,
    readonly lod: number,
    /** how tall they are, and how high their shoulders */ readonly H: number,
    readonly neck: number,
  ) {
    this.c0 = new THREE.Color(L.hair.c);
    this.c1 =
      L.hair.c2 && L.hair.s !== 'big'
        ? this.c0.clone().lerp(new THREE.Color(L.hair.c2), 0.45)
        : this.c0.clone().multiplyScalar(1.22).lerp(new THREE.Color('#ffd9a8'), 0.012);
    this.skin = new THREE.Color(L.skin);
    this.k = (lod < 0.9 ? 0.72 : 1) * (L.hair.n ?? 1);
  }
  /** the bones for hair that lies on the shoulders: it stays behind when the head turns */
  long = (p: number[]): W => {
    const t = 0.6 * smooth(this.neck + 0.035 * this.H, this.neck - 0.07 * this.H, p[1]);
    return [
      ['head', 1 - t],
      ['chest', t],
    ];
  };
  private dir([a, y]: At) {
    const q = this.hs.bare(a, y);
    return new THREE.Vector3(q[0], q[1], q[2]).normalize();
  }
  /** one lock, over the skull and down */
  lock(from: At, to: At, wide: number, o: Lock = {}) {
    const n = Math.max(4, Math.round((o.n ?? 9) * Math.sqrt(this.lod))),
      A = this.dir(from),
      B = this.dir([to[0], Math.max(to[1], FALL)]),
      V = o.via
        ? this.dir(o.via)
        : o.rise
          ? A.clone()
              .add(B)
              .multiplyScalar(0.5)
              .add(new THREE.Vector3(0, o.rise, 0))
              .normalize()
          : null,
      hang = Math.max(0, FALL - to[1]),
      whole = A.angleTo(B),
      arc = (V ? (A.angleTo(V) + V.angleTo(B) + whole) / 2 : whole) * 0.47,
      len = arc + hang,
      w = Math.min(wide, len * 0.36 + 0.012),
      ph = this.r() * TAU,
      off = o.off ?? 0.035,
      v = new THREE.Vector3(),
      P: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = t * len,
        u = hang ? Math.min(1, s / (arc || 1e-6)) : t,
        q0 = smooth(0, 0.4, t);
      if (V)
        v.copy(A)
          .multiplyScalar((1 - u) * (1 - u))
          .addScaledVector(V, 2 * u * (1 - u))
          .addScaledVector(B, u * u);
      else {
        const sn = Math.sin(whole) || 1e-6;
        if (whole < 0.02 || whole > 3.1) v.copy(A).lerp(B, u);
        else
          v.copy(A)
            .multiplyScalar(Math.sin((1 - u) * whole) / sn)
            .addScaledVector(B, Math.sin(u * whole) / sn);
      }
      const e = t * (o.freq ?? 9) + ph,
        sway = ((o.wave ?? 0) * Math.sin(e) + (o.curl ?? 0) * Math.cos(e)) * q0,
        c = Math.cos(sway * 2),
        d = Math.sin(sway * 2),
        lift =
          off * lerp(0.5, 1, smooth(0, 0.25, t)) +
          (o.out ?? 0) * Math.sin(t * PI * 0.85) +
          (o.flick ?? 0) * Math.pow(t, 4) +
          (o.curl ?? 0) * Math.sin(e) * q0,
        q = this.hs.on(v.x * c + v.z * d, v.y, v.z * c - v.x * d, lift),
        f = Math.max(0, s - arc);
      if (hang && f > 0) {
        const m = 1 - f * 0.22;
        q[0] *= m;
        q[1] -= f;
        q[2] *= m;
      }
      P.push(new THREE.Vector3(q[0], q[1], q[2]));
    }
    this.strip(P, w, o);
  }
  /** a lock along these points */
  strip(P: THREE.Vector3[], w: number, o: Lock = {}, out?: (p: THREE.Vector3, n: THREE.Vector3) => void) {
    const { rig, r, hp } = this,
      n = P.length - 1,
      seg = 6,
      th = o.th ?? 0.03,
      T = new THREE.Vector3(),
      N = new THREE.Vector3(),
      S = new THREE.Vector3(),
      cl = (o.c ?? (r() < 0.3 ? this.c1 : this.c0)).clone().multiplyScalar(r.r(0.9, 1.07)),
      root = o.root ?? 0.5,
      tip = o.tip ?? 0.58,
      dark = o.dark ?? 0.62,
      /* the groove between the two ridges is not always in the middle */
      g = 0.5 + r.s() * 0.09;
    rig.at('locks').locks.push([rig.b('hair').p.length / 3, seg, n]);
    rig.grid('hair', seg, n, (u, v) => {
      const i = Math.round(v * n),
        C = P[i];
      T.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize();
      if (out) out(C, N);
      else N.set(C.x, C.y * 0.4, C.z).normalize();
      S.crossVectors(T, N).normalize();
      N.crossVectors(S, T);
      const q = lerp(-0.55, PI + 0.55, u),
        z = Math.sin(q),
        e = v > tip ? Math.pow(Math.max(0, 1 - ((v - tip) / (1 - tip)) ** 2), 0.62) : 1,
        k = Math.max(0.05, lerp(root, 1, smooth(0, 0.32, v)) * e),
        gr = bump((u - g) / 0.13),
        x = Math.cos(q) * w * k,
        y = z * th * Math.max(0.12, lerp(Math.max(root, 0.6), 1, smooth(0, 0.3, v)) * Math.sqrt(e)) * (1 - 0.24 * gr),
        p = hp([C.x + S.x * x + N.x * y, C.y + S.y * x + N.y * y, C.z + S.z * x + N.z * y]);
      return {
        p,
        w: o.w ? o.w(p) : HEAD,
        c: this.tmp
          .copy(cl)
          .multiplyScalar(lerp(dark, 1, smooth(0, 0.34, v)) * lerp(0.56, 1.05, smooth(-0.35, 0.8, z)) * (1 - 0.13 * gr) * (1 + 0.1 * v))
          .clone(),
      };
    });
    rig.at('hair');
  }
  /** locks side by side: `f` says where each one grows and ends, t from 0 to 1 along the row */
  row(n: number, f: (t: number, i: number) => [At, At, number, Lock?] | null) {
    const m = Math.max(1, Math.round(n * this.k)),
      wide = Math.pow(n / m, 0.85);
    for (let i = 0; i < m; i++) {
      const l = f((i + 0.5) / m, i);
      if (l) this.lock(l[0], l[1], l[2] * wide, l[3]);
    }
  }
  /** the scalp: dark, so that a gap looks like shade and never like skin. It fades out where the hair begins */
  scalp(line: (a: number) => number, o: { th?: number; k?: number; fade?: number; part?: (q: number[]) => number } = {}) {
    const s = Math.sqrt(this.lod),
      th = o.th ?? 0.014;
    this.rig.grid('hair', Math.round(48 * s), Math.round(14 * s), (u, v) => {
      const a = (u * 2 - 1) * PI,
        y = lerp(line(a), 0.4998, Math.pow(v, 0.8)),
        e = smooth(0, 0.14, v),
        q = this.hs.p(a, y, lerp(0.002, th, e)),
        c = this.tmp.copy(this.c0).multiplyScalar((o.k ?? 0.42) * (0.75 + 0.5 * noise2(a * 26, y * 5)));
      c.lerp(this.skin, Math.max((1 - e) * (o.fade ?? 0.8), o.part ? o.part(q) : 0));
      return { p: this.hp(q), w: HEAD, c: c.clone() };
    });
  }
  /** a dark sheet behind long hair, from ear to ear */
  sheet(a0: number, y1: number, off = 0.018, k = 0.42, w?: (p: number[]) => W) {
    this.rig.grid('hair', Math.round(30 * Math.sqrt(this.lod)), 7, (u, v) => {
      const a = lerp(a0, TAU - a0, u),
        q = a > PI ? a - TAU : a,
        y = lerp(0.36, y1, v),
        f = Math.max(0, FALL - y),
        p = this.hs.p(q, Math.max(y, FALL), off + 0.012 * Math.sin(v * PI));
      p[0] *= 1 - f * 0.25;
      p[1] -= f;
      p[2] *= 1 - f * 0.25;
      const o = this.hp(p);
      return {
        p: o,
        w: w ? w(o) : HEAD,
        c: this.tmp
          .copy(this.c0)
          .multiplyScalar(k * (0.7 + 0.5 * noise2(q * 26, y * 2.5)))
          .clone(),
      };
    });
  }
  /** tight curls: a cushion of them, `h` high, with a ragged edge. `sh`: how much higher at the top */
  curls(line: (a: number) => number, h: number, o: { n?: number; sh?: number; size?: number; tufts?: number; fade?: number } = {}) {
    const { rig, hs, r } = this,
      s = Math.sqrt(this.lod),
      n = Math.round((o.n ?? 150) * this.k),
      seeds: number[][] = [],
      size = (o.size ?? 0.105) / Math.sqrt(this.k),
      hi = (y: number) => h * lerp(0.75, 1 + (o.sh ?? 0.3), smooth(-0.1, 0.45, y));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n,
        q = Math.sqrt(1 - y * y),
        a = i * 2.39996 + r.s() * 0.3;
      seeds.push([Math.sin(a) * q, y, Math.cos(a) * q, r.r(0.7, 1.15), r()]);
    }
    const near = (x: number, y: number, z: number) => {
      let d = 9,
        b = seeds[0];
      for (const p of seeds) {
        const q = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2;
        if (q < d) {
          d = q;
          b = p;
        }
      }
      return [Math.sqrt(d), b[3], b[4]];
    };
    rig.at('hair');
    rig.grid('fuzz', Math.round(72 * s), Math.round(30 * s), (u, v) => {
      const a = (u * 2 - 1) * PI,
        y = lerp(line(a), 0.4998, Math.pow(v, 0.8)),
        b = hs.bare(a, y),
        l = Math.hypot(b[0], b[1], b[2]),
        [d, k, c] = near(b[0] / l, b[1] / l, b[2] / l),
        e = smooth(0, 0.16, v),
        m = Math.max(0, 1 - (d / (size * 1.55)) ** 2),
        q = hs.p(a, y, lerp(0.003, hi(y) * (0.66 + 0.5 * m * k), e));
      return {
        p: this.hp(q),
        w: HEAD,
        c: this.tmp
          .copy(this.c0)
          .multiplyScalar(lerp(0.5, 1.2, m) * lerp(0.85, 1.15, c))
          .lerp(this.skin, (1 - e) * (o.fade ?? 0.7))
          .clone(),
      };
    });
    /* and curls that stand half out of it, for the edge */
    for (const p of seeds) {
      const a = Math.atan2(p[0], p[2]),
        q = hs.on(p[0], p[1], p[2], 0);
      if (q[1] < line(a) + 0.1 + 0.05 * smooth(1.6, 2.4, Math.abs(a)) || r() > (o.tufts ?? 0.85)) continue;
      const R = size * r.r(0.4, 0.56),
        c = hs.on(p[0], p[1], p[2], hi(q[1]) * 1.02 - R * 0.34),
        cl = this.c0.clone().multiplyScalar(r.r(0.95, 1.3)),
        e0 = r() * TAU;
      rig.grid('fuzz', 7, 5, (u, w) => {
        const e = u * TAU + e0,
          f = (w - 0.5) * PI,
          /* not a marble: a curl has a dent on one side */
          m = R * (1 - 0.22 * Math.max(0, Math.sin(e * 2 + w * 5)));
        return {
          p: this.hp([c[0] + Math.sin(e) * Math.cos(f) * m, c[1] + Math.sin(f) * m, c[2] + Math.cos(e) * Math.cos(f) * m]),
          w: HEAD,
          c: this.tmp
            .copy(cl)
            .multiplyScalar(0.72 + 0.4 * w)
            .clone(),
        };
      });
    }
  }
  /** a round thing: a bun, the bobble of a hat */
  ball(at: number[], R: number, c: THREE.Color, k = 'hair', n = 8, fl = 1) {
    this.rig.grid(k, n, Math.max(4, n >> 1), (u, w) => {
      const e = u * TAU,
        f = (w - 0.5) * PI;
      return { p: this.hp([at[0] + Math.sin(e) * Math.cos(f) * R, at[1] + Math.sin(f) * R * fl, at[2] + Math.cos(e) * Math.cos(f) * R]), w: HEAD, c };
    });
  }
}

/** the line the hair is parted along: from the forehead at `pr` over the top to the whorl */
const parting = (pr: number, s: number): At =>
  s < 0.55
    ? [lerp(pr, pr * 1.3, s / 0.55), lerp(0.3, 0.488, Math.pow(s / 0.55, 0.7))]
    : [pr > 0 ? 2.75 : -2.75, lerp(0.488, 0.41, (s - 0.55) / 0.45)];

/** hair to the chin or longer, parted at `pr`, falling all round */
function fall(
  g: Groom,
  o: {
    pr: number;
    len: (q: number) => number;
    from?: number;
    n?: number;
    w?: number;
    th?: number;
    off?: number;
    out?: number;
    flick?: [number, number];
    wave?: number;
    freq?: number;
    curl?: number;
    long?: boolean;
    pick?: (i: number) => THREE.Color | undefined;
  },
) {
  const r = g.r,
    a0 = o.from ?? 1.06,
    w = o.w ?? 0.088,
    off = o.off ?? 0.046,
    lo = o.flick?.[0] ?? -0.03,
    hi = o.flick?.[1] ?? 0.04,
    carry = o.long ? g.long : undefined,
    n = o.n ?? 21,
    side = (t: number) => {
      const a = lerp(a0, TAU - a0, t);
      return a > PI ? a - TAU : a;
    },
    /* whatever ends at a temple grows at the front of the parting, whatever ends at the nape at the whorl. And it goes over the head, not across the face */
    grow = (q: number) => parting(o.pr, 0.06 + 0.94 * smooth(0.85, PI, Math.abs(q))),
    rise = (q: number) => 0.95 * smooth(2.1, 1, Math.abs(q));
  g.sheet(a0 + 0.12, Math.min(-0.3, o.len(PI) + 0.07), off * 0.4, 0.4, carry);
  g.row(n, (t) => {
    const q = side((t * n + 0.5) / (n + 0.5));
    return [
      grow(q),
      [q + r.s() * 0.05, o.len(q) + r.r(-0.03, 0.05)],
      w * 1.05,
      {
        off: off * 0.62,
        th: (o.th ?? 0.04) * 0.8,
        c: g.c0.clone().multiplyScalar(0.66),
        out: (o.out ?? 0.04) * 0.7,
        wave: o.wave,
        freq: o.freq,
        n: 10,
        w: carry,
        rise: rise(q),
      },
    ];
  });
  g.row(n, (t, i) => {
    const q = side(t);
    return [
      grow(q),
      [q + r.s() * 0.05, o.len(q) + r.r(-0.04, 0.04)],
      w * r.r(0.9, 1.12),
      {
        /* one over the other, so that they meet at an edge and not in a zigzag */
        off: off + (i % 2) * 0.013 + r() * 0.004 + (o.pick?.(i) ? 0.024 : 0),
        th: o.th ?? 0.04,
        out: o.out ?? 0.04,
        flick: r.r(lo, hi),
        wave: o.wave,
        freq: o.freq,
        curl: o.curl,
        n: o.wave || o.curl ? 13 : 11,
        tip: 0.66,
        c: o.pick?.(i),
        w: carry,
        rise: rise(q),
      },
    ];
  });
}
/** short hair at the back and the sides. `end`: where it stops */
function sides(
  g: Groom,
  end: (q: number) => number,
  o: { from?: number; w?: number; th?: number; off?: number; flick?: number; mess?: number; top?: number } = {},
) {
  const r = g.r,
    a0 = o.from ?? 1.2,
    w = o.w ?? 0.082,
    off = o.off ?? 0.03,
    m = o.mess ?? 0.03,
    top = o.top ?? 0.34,
    side = (t: number) => {
      const a = lerp(a0, TAU - a0, t);
      return a > PI ? a - TAU : a;
    };
  g.row(20, (t) => {
    const q = side(t),
      e = end(q);
    return [
      [q * 0.99, Math.max(e + 0.14, 0.13)],
      [q + r.s() * m, e + r.s() * 0.02],
      w,
      { off: off * 0.62, th: 0.022, n: 5, c: g.c0.clone().multiplyScalar(0.78), flick: o.flick, dark: 0.8 },
    ];
  });
  g.row(19, (t) => {
    const q = side((t * 19 + 0.5) / 19.5),
      e = end(q);
    return [[q * 0.97, top], [q + r.s() * m * 1.4, lerp(e, 0.13, 0.42) + r.s() * 0.025], w, { off, th: 0.026, n: 6, flick: o.flick, dark: 0.75 }];
  });
}
/** everything goes back to one place at the height `by`: from the edge all round, thin where it begins, and once more over the top */
function pulled(g: Groom, by: number) {
  const r = g.r;
  g.row(36, (t) => {
    const q = lerp(-PI, PI, t),
      f = smooth(1.5, 0.5, Math.abs(q));
    return [
      [q, Math.max(hairline('bun', q) + 0.004, -0.335)],
      [(q < 0 ? -PI : PI) * 0.97, by + r.s() * 0.03],
      0.056,
      { off: 0.024, th: 0.022, n: 9, root: 0.22, tip: 0.86, rise: 0.9 * f, out: 0.018 * f, dark: 0.82 },
    ];
  });
  g.row(18, (t, i) => {
    const q = lerp(-2.35, 2.35, t),
      f = smooth(1.7, 0.3, Math.abs(q));
    return [
      [q * 0.94, lerp(0.2, 0.325, f)],
      [(q < 0 ? -PI : PI) - q * 0.08, by + 0.05 + r.s() * 0.03],
      0.08,
      { rise: 1.1 * f, off: 0.034 + 0.016 * f + (i % 2) * 0.01, th: 0.032, out: 0.028 * f, n: 10, root: 0.3, tip: 0.86, dark: 0.78 },
    ];
  });
}
/** where short hair ends: in front of the ear, over it, behind it */
const trim =
  (burn: number, ear: number, nape: number) =>
  (q: number): number => {
    const a = Math.abs(q);
    return a < 1.5 ? lerp(burn, ear, smooth(1.32, 1.46, a)) : lerp(ear, nape, smooth(1.72, 2.25, a));
  };

type Style = {
  /** without a hat */ cut: (g: Groom) => void;
  /** what is seen of it below a hat: where it ends, how far to the front it goes, a fringe down to here */ below: {
    end: (q: number) => number;
    from?: number;
    fringe?: number;
    long?: boolean;
  };
};
const STYLES: Record<string, Style> = {
  short: {
    cut(g) {
      const r = g.r;
      g.scalp((a) => hairline('short', a));
      sides(g, trim(-0.07, 0.07, -0.31), { mess: 0.05 });
      /* brushed up from the forehead and back, a little to one side */
      g.row(9, (t) => {
        const a = lerp(-2.6, 2.6, t);
        return [[a * 0.55 + 0.1, 0.46], [a, 0.2 + r.s() * 0.02], 0.088, { off: 0.034, th: 0.028, n: 7 }];
      });
      g.row(11, (t) => {
        const a = lerp(-1.02, 1.0, t);
        return [
          [a, 0.272 - 0.05 * smooth(0.7, 1, Math.abs(a))],
          [a * 1.9 + 0.5 + r.s() * 0.1, 0.44 - 0.06 * Math.abs(a)],
          0.075,
          { via: [a * 0.95 + 0.12, 0.44], off: 0.05, th: 0.034, out: 0.034 * (1 - 0.5 * Math.abs(a)), n: 9, dark: 0.7 },
        ];
      });
    },
    below: { end: trim(-0.09, 0.05, -0.33) },
  },
  crop: {
    cut(g) {
      const r = g.r;
      g.scalp((a) => hairline('crop', a));
      sides(g, trim(-0.05, 0.075, -0.3), { w: 0.078, off: 0.026 });
      g.row(12, (t) => {
        const a = lerp(-2.7, 2.7, t);
        return [[a * 0.5 + 1.4, 0.475], [a, 0.19 + r.s() * 0.02], 0.082, { off: 0.03, th: 0.025, n: 6 }];
      });
      g.row(11, (t) => {
        const a = lerp(-1.02, 1.0, t);
        return [
          [a * 0.7 + 0.35, 0.462],
          [a + r.s() * 0.04, 0.225 - 0.09 * smooth(0.65, 1.02, Math.abs(a)) + r.s() * 0.012],
          0.07,
          { off: 0.032, th: 0.026, n: 7 },
        ];
      });
    },
    below: { end: trim(-0.06, 0.06, -0.31) },
  },
  side: {
    cut(g) {
      const r = g.r,
        pr = 0.62;
      g.scalp((a) => hairline('side', a), { part: (q) => 0.55 * bump((q[0] - 0.24) / 0.016) * smooth(0.2, 0.3, q[1]) * smooth(-0.2, 0.05, q[2]) });
      sides(g, trim(-0.06, 0.07, -0.3), { mess: 0.02 });
      g.row(6, (t) => [parting(pr, t * 0.95), [lerp(1.05, 2.5, t), lerp(0.1, 0.13, t)], 0.085, { off: 0.028, th: 0.026, n: 7 }]);
      g.row(12, (t) => {
        const s = 1 - t;
        return [
          parting(pr, s * 0.98),
          [lerp(-0.98, -2.7, s) + r.s() * 0.03, lerp(0.15, 0.17, s)],
          0.086,
          { via: [lerp(-0.12, -1.6, s), lerp(0.43, 0.5, s)], off: 0.036, th: 0.03, out: 0.016 * t, n: 10, tip: 0.7 },
        ];
      });
    },
    below: { end: trim(-0.07, 0.06, -0.32) },
  },
  mop: {
    cut(g) {
      const r = g.r;
      g.scalp((a) => hairline('mop', a));
      sides(g, trim(-0.13, -0.05, -0.37), { from: 1.0, w: 0.09, off: 0.038, flick: 0.035, mess: 0.12 });
      g.row(15, (t) => {
        const a = lerp(-2.9, 2.9, t);
        return [
          [a * 0.5 + 1.3, 0.47],
          [a + r.s() * 0.16, 0.1 + r.s() * 0.05],
          0.086,
          { off: 0.05, th: 0.034, out: 0.015, flick: r.r(0, 0.05), wave: 0.03, n: 8 },
        ];
      });
      g.row(10, (t) => {
        const a = lerp(-1.05, 1.02, t);
        return [
          [0.5 + a * 0.35, 0.455],
          [a + 0.1 + r.s() * 0.08, 0.125 - 0.03 * Math.abs(a) + r.s() * 0.025],
          0.076,
          { off: 0.052, th: 0.032, flick: r.r(-0.01, 0.035), wave: 0.025, n: 8 },
        ];
      });
      /* what no comb has ever got to lie down */
      for (const [a, b, f] of [
        [2.6, 2.1, 0.15],
        [-2.2, -1.7, 0.1],
        [1.2, 0.7, 0.09],
      ])
        g.lock([a, 0.488], [b, 0.36], 0.036, { off: 0.055, flick: f, th: 0.022, n: 7 });
    },
    below: { end: trim(-0.15, -0.07, -0.37), from: 0.86, fringe: 0.1 },
  },
  bob: {
    cut(g) {
      const r = g.r,
        pr = 0.36;
      g.scalp((a) => hairline('bob', a), { part: (q) => 0.4 * bump((q[0] - 0.13) / 0.013) * smooth(0.2, 0.3, q[1]) * smooth(-0.15, 0.1, q[2]) });
      fall(g, { pr, len: (q) => -0.45 + 0.035 * Math.cos(q), wave: 0.014, freq: 7, flick: [-0.05, 0.05] });
      /* two that frame the face, and the fringe she cuts herself */
      g.row(2, (_t, i) => [
        parting(pr, 0.03),
        [i ? -1.0 : 1.0, -0.24],
        0.062,
        { off: 0.052, th: 0.032, out: 0.02, flick: 0.02, via: [i ? -0.75 : 0.8, 0.4], n: 10 },
      ]);
      g.row(9, (t) => {
        const a = lerp(0.74, -0.86, t);
        return [
          [pr + (a - pr) * 0.22, 0.44],
          [a + r.s() * 0.03, 0.135 + 0.05 * Math.abs(a - 0.1) * smooth(0.2, 0.9, Math.abs(a - 0.1)) + r.s() * 0.02],
          0.064,
          { off: 0.044, th: 0.028, flick: 0.008, n: 7, tip: 0.7 },
        ];
      });
    },
    below: { end: (q) => -0.45 + 0.035 * Math.cos(q), from: 0.98, fringe: 0.1 },
  },
  bobr: {
    cut(g) {
      const r = g.r,
        pr = 0.5;
      g.scalp((a) => hairline('bob', a), { part: (q) => 0.5 * bump((q[0] - 0.185) / 0.014) * smooth(0.2, 0.3, q[1]) * smooth(-0.15, 0.1, q[2]) });
      /* rolled under, the way it was done in 1951 */
      fall(g, { pr, len: (q) => -0.33 + 0.03 * Math.cos(q), out: 0.07, flick: [-0.13, -0.1], th: 0.046, w: 0.092 });
      g.row(6, (t) => [
        parting(pr, 0.02 + t * 0.2),
        [lerp(-0.72, -1.02, t) + r.s() * 0.02, lerp(0.2, 0.0, t)],
        0.068,
        { via: [lerp(-0.2, -0.5, t), 0.46], off: 0.05, th: 0.034, out: 0.03, n: 9 },
      ]);
      g.row(2, (t) => [parting(pr, 0.03), [lerp(0.86, 1.0, t), lerp(0.14, 0.0, t)], 0.058, { off: 0.044, th: 0.028, n: 7 }]);
    },
    below: { end: (q) => -0.33 + 0.03 * Math.cos(q), from: 0.98 },
  },
  wave: {
    cut(g) {
      const r = g.r,
        pr = 0.16;
      g.scalp((a) => hairline('wave', a), { part: (q) => 0.45 * bump((q[0] - 0.06) / 0.013) * smooth(0.2, 0.3, q[1]) * smooth(-0.15, 0.1, q[2]) });
      fall(g, {
        pr,
        len: (q) => -0.62 + 0.07 * Math.cos(q),
        wave: 0.05,
        freq: 8,
        out: 0.055,
        flick: [0.0, 0.1],
        w: 0.094,
        th: 0.045,
        off: 0.052,
        long: true,
      });
      /* like two curtains */
      for (const s of [1, -1])
        g.row(5, (t) => [
          parting(pr, 0.02 + 0.12 * t),
          [s * lerp(0.86, 1.06, t) + r.s() * 0.02, lerp(-0.02, -0.4, t)],
          0.066,
          { via: [s * lerp(0.42, 0.7, t), lerp(0.36, 0.44, t)], off: 0.052, th: 0.034, out: 0.035, flick: 0.045, wave: 0.02, n: 11, w: g.long },
        ]);
    },
    below: { end: (q) => -0.62 + 0.07 * Math.cos(q), from: 0.98, long: true },
  },
  big: {
    cut(g) {
      const r = g.r,
        st = g.L.hair.c2 ? new THREE.Color(g.L.hair.c2) : g.c1,
        pr = -0.5,
        streak = (i: number) => (i % 7 === 2 ? st : undefined);
      g.scalp((a) => hairline('big', a), { th: 0.03 });
      fall(g, {
        pr,
        len: (q) => -0.6 + 0.1 * Math.cos(q) + 0.05 * Math.sin(q * 5),
        from: 1.0,
        n: 25,
        w: 0.094,
        th: 0.055,
        off: 0.09,
        out: 0.09,
        flick: [0.02, 0.15],
        wave: 0.075,
        freq: 9,
        long: true,
        pick: (i) => ([2, 5, 9, 16, 20, 23].includes(i) ? st : undefined),
      });
      /* teased up at the top, so that she is a hand taller */
      g.row(13, (t) => {
        const q = lerp(-2.9, 2.9, t);
        return [
          [q * 0.4 - 0.5, 0.485],
          [q, 0.14 + r.s() * 0.05],
          0.1,
          { off: 0.125, th: 0.056, out: 0.075, wave: 0.05, flick: 0.03, n: 10, c: streak(Math.round(t * 13) + 4) },
        ];
      });
      /* and the big sweep over the forehead */
      g.row(8, (t, i) => [
        [lerp(-0.72, -0.35, t), lerp(0.36, 0.45, t)],
        [lerp(0.35, 1.06, t) + r.s() * 0.04, lerp(0.17, -0.12, t * t) + r.s() * 0.03],
        0.074,
        {
          via: [lerp(0.0, 0.35, t), 0.49],
          off: 0.085,
          th: 0.045,
          out: 0.055,
          flick: 0.045,
          wave: 0.02,
          n: 12,
          c: i === 2 || i === 5 ? st : undefined,
        },
      ]);
      g.row(3, (t) => [[-0.6, 0.38], [lerp(-0.78, -1.04, t), lerp(0.14, -0.2, t)], 0.07, { off: 0.075, th: 0.04, out: 0.045, flick: 0.05, n: 9 }]);
    },
    below: { end: (q) => -0.58 + 0.1 * Math.cos(q), from: 0.95, fringe: 0.12, long: true },
  },
  braids: {
    cut(g) {
      const r = g.r;
      g.scalp((a) => hairline('braids', a), { part: (q) => 0.72 * smooth(-0.12, 0.08, q[2]) * bump(q[0] / 0.009) });
      /* parted in the middle, over the top and down to the nape; everything goes to a place behind the ear */
      for (const s of [1, -1]) {
        g.row(15, (t) => {
          const f = lerp(0.6, 3.72, t),
            at = Math.atan2(s * 0.05, Math.cos(f)),
            q = g.hs.on(s * 0.05, Math.sin(f), Math.cos(f)),
            end = lerp(1.62, 2.12, t);
          return [
            [at, q[1]],
            [s * end, -0.17 + 0.05 * Math.sin(t * PI) - 0.04 * t],
            0.07,
            {
              via: t < 0.34 ? [s * lerp(0.92, 1.25, t / 0.34), lerp(0.34, 0.42, t / 0.34)] : undefined,
              off: 0.03,
              th: 0.026,
              n: 9,
              root: 0.95,
              tip: 0.8,
              dark: 0.66,
            },
          ];
        });
        /* short ones that never made it into the braid */
        g.row(2, (t) => [
          [s * 0.95, 0.2],
          [s * (1.14 + 0.08 * t), -0.02 - 0.09 * t + r.s() * 0.02],
          0.018,
          { off: 0.03, th: 0.012, flick: 0.02, n: 5 },
        ]);
      }
    },
    below: { end: (q) => lerp(-0.02, -0.24, smooth(1.0, 2.0, Math.abs(q))), from: 0.95 },
  },
  bun: {
    cut(g) {
      const r = g.r,
        low = !!g.L.badge,
        by = low ? -0.1 : 0.2;
      g.scalp((a) => hairline('bun', a));
      pulled(g, by);
      if (low)
        /* a fringe to the side, tucked behind the ears */
        g.row(12, (t, i) => {
          const s = t < 0.36 ? 1 : -1,
            e = s > 0 ? t / 0.36 : (t - 0.36) / 0.64;
          return [
            [0.42, 0.33 + 0.12 * e],
            [s * lerp(0.62, 1.28, e) + r.s() * 0.03, lerp(0.21, -0.02, e * e) + r.s() * 0.015],
            0.07,
            { via: [s > 0 ? 0.7 : lerp(-0.1, -0.5, e), lerp(0.36, 0.47, e)], off: 0.052 + 0.004 * (i % 3), th: 0.032, out: 0.014, n: 9, tip: 0.72 },
          ];
        });
      const c = g.hs.on(0, Math.sin(by * 2), -Math.cos(by * 2), low ? 0.065 : 0.085),
        R = low ? 0.088 : 0.115,
        up = new THREE.Vector3(0, Math.sin(by * 2), -Math.cos(by * 2)),
        side = new THREE.Vector3(1, 0, 0),
        tan = new THREE.Vector3().crossVectors(up, side);
      g.ball([c[0] - up.x * 0.03, c[1] - up.y * 0.03, c[2] - up.z * 0.03], R * 0.9, g.c0.clone().multiplyScalar(0.5));
      /* one thick rope, wound up */
      for (let k = 0; k < 3; k++) {
        const P: THREE.Vector3[] = [],
          e0 = (k / 3) * TAU + 0.4;
        for (let i = 0; i <= 12; i++) {
          const t = i / 12,
            e = e0 + t * TAU * 0.62,
            q = R * lerp(1.02, 0.34, t),
            h = lerp(0, R * 0.72, t);
          P.push(
            new THREE.Vector3(c[0], c[1], c[2])
              .addScaledVector(side, Math.cos(e) * q)
              .addScaledVector(tan, Math.sin(e) * q)
              .addScaledVector(up, h - R * 0.1),
          );
        }
        g.strip(P, R * 0.46, { th: R * 0.42, root: 0.7, tip: 0.8, dark: 0.7 }, (p, n) =>
          n
            .set(p.x - c[0], p.y - c[1], p.z - c[2])
            .addScaledVector(up, R * 0.5)
            .normalize(),
        );
      }
      for (const s of [1, -1]) {
        g.lock([s * 1.02, 0.12], [s * 1.16, -0.1], 0.016, { off: 0.03, th: 0.011, flick: 0.03, n: 5 });
        g.lock([s * 2.5, -0.27], [s * 2.42, -0.4], 0.018, { off: 0.024, th: 0.012, flick: 0.03, n: 5 });
      }
    },
    below: { end: trim(-0.02, 0.02, -0.27) },
  },
  pony: {
    cut(g) {
      const r = g.r,
        by = 0.25,
        up = new THREE.Vector3(0, Math.sin(by * 2), -Math.cos(by * 2));
      g.scalp((a) => hairline('pony', a));
      pulled(g, by);
      /* the tail: up a little, over the tie, and down */
      const c = g.hs.on(up.x, up.y, up.z, 0.05);
      for (let k = 0; k < 9; k++) {
        const e = (k / 9) * TAU,
          x = Math.sin(e) * 0.055,
          z = Math.cos(e) * 0.04,
          l = r.r(0.52, 0.64),
          P: THREE.Vector3[] = [];
        for (let i = 0; i <= 11; i++) {
          const t = i / 11,
            sp = 1 + 1.5 * Math.sin(Math.min(1, t * 1.25) * PI * 0.62);
          P.push(
            new THREE.Vector3(
              c[0] + x * sp + 0.02 * Math.sin(t * 7 + k) * t,
              c[1] + 0.05 * Math.sin(Math.min(1, t * 3) * PI * 0.5) - l * t * t * (1.25 - 0.25 * t) + z * 0.4 * (1 - t),
              c[2] - 0.17 * Math.sin(Math.min(1, t * 1.7) * PI * 0.5) - z * sp * 0.8 + 0.05 * t,
            ),
          );
        }
        g.strip(P, 0.05, { th: 0.034, root: 0.5, tip: 0.6, dark: 0.75, w: g.long }, (p, n) =>
          n.set(p.x - c[0], 0.05, p.z - (c[2] - 0.13)).normalize(),
        );
      }
      /* what holds it */
      const col = new THREE.Color(g.L.ribbon || '#c8553d');
      g.rig.at('gear');
      g.rig.grid(
        'fuzz',
        14,
        6,
        (u, w) => {
          const e = u * TAU,
            f = w * TAU,
            R = 0.058 + 0.026 * Math.cos(f) * (1 + 0.12 * Math.sin(e * 7)),
            h = 0.028 * Math.sin(f);
          return {
            p: g.hp([
              c[0] + Math.sin(e) * R,
              c[1] - 0.01 + Math.cos(e) * R * Math.cos(by * 2) + h * up.y,
              c[2] - 0.012 + Math.cos(e) * R * Math.sin(by * 2) + h * up.z,
            ]),
            w: HEAD,
            c: col.clone().multiplyScalar(0.8 + 0.25 * Math.sin(e * 7)),
          };
        },
        false,
        undefined,
        true,
      );
      g.rig.at('hair');
      /* the fringe everybody had in 1986 */
      if ((g.L.age ?? 30) < 45)
        g.row(8, (t) => {
          const a = lerp(-0.76, 0.76, t);
          return [
            [a * 0.5, 0.42],
            [a * 1.05 + r.s() * 0.05, 0.155 + r.s() * 0.02],
            0.062,
            { off: 0.045, th: 0.03, out: 0.035, flick: 0.015, n: 7, tip: 0.66 },
          ];
        });
      else for (const s of [1, -1]) g.lock([s * 0.98, 0.16], [s * 1.14, -0.1], 0.018, { off: 0.03, th: 0.012, flick: 0.03, n: 5 });
    },
    below: { end: trim(-0.02, 0.02, -0.27) },
  },
  bald: {
    cut(g) {
      const r = g.r,
        line = (q: number) => lerp(0.03, 0.1, smooth(1.3, 2.2, q)) + 0.02 * Math.sin(q * 9),
        end = trim(-0.08, -0.02, -0.27);
      /* a wreath: thin where it begins, nothing like a pair of ear muffs */
      g.rig.grid('hair', Math.round(44 * Math.sqrt(g.lod)), 7, (u, v) => {
        const a = lerp(1.18, TAU - 1.18, u),
          q = a > PI ? a - TAU : a,
          f = Math.min(1, Math.min(u, 1 - u) * 14),
          y = lerp(end(q) - 0.02, line(Math.abs(q)) + 0.05, v),
          e = Math.sin(v * PI) * f;
        return {
          p: g.hp(g.hs.p(q, y, 0.002 + 0.012 * e)),
          w: HEAD,
          c: g.c0
            .clone()
            .multiplyScalar(0.6 + 0.25 * noise2(q * 24, y * 9))
            .lerp(g.skin, 1 - smooth(0, 0.7, e)),
        };
      });
      for (const [n, y0, l, off, k] of [
        [30, -0.02, 0.2, 0.016, 0.84],
        [34, 0.05, 0.22, 0.026, 1],
      ])
        g.row(n, (t) => {
          const a = lerp(1.22, TAU - 1.22, t),
            q = a > PI ? a - TAU : a,
            s = q < 0 ? -1 : 1,
            y = line(Math.abs(q)) + y0 + r.s() * 0.03,
            e = Math.max(y - l - r() * 0.07, end(q) - 0.03);
          return [
            [q - s * 0.05, y],
            [q + s * 0.12 + r.s() * 0.06, e],
            0.031,
            {
              off,
              th: 0.013,
              flick: 0.012 + r() * 0.035,
              n: 7,
              root: 0.25,
              tip: 0.35,
              dark: 0.96,
              wave: 0.02,
              c: g.c0.clone().multiplyScalar(k * r.r(0.9, 1.05)),
            },
          ];
        });
      /* and what he still combs over the top */
      for (let i = 0; i < 11; i++) {
        const z = lerp(0.34, -0.42, i / 10) + r.s() * 0.03,
          e1 = r.r(2.3, 2.62),
          P: THREE.Vector3[] = [];
        for (let k = 0; k <= 12; k++) {
          const e = lerp(0.36, e1, k / 12),
            q = g.hs.on(Math.cos(e), Math.sin(e), z + 0.05 * Math.sin(k * 0.6 + i), 0.007);
          P.push(new THREE.Vector3(q[0], q[1], q[2]));
        }
        g.strip(P, 0.0125, { th: 0.0055, root: 0.5, tip: 0.7, dark: 0.95 });
      }
    },
    below: { end: trim(-0.08, 0.0, -0.28) },
  },
  afro: { cut: (g) => g.curls((a) => hairline('afro', a), 0.1, { n: 190, sh: 0.4 }), below: { end: trim(-0.05, 0.04, -0.3) } },
  /** the same hair cut short */
  fade: {
    cut: (g) => g.curls((a) => hairline('fade', a), 0.032, { n: 260, sh: 0.5, size: 0.07, tufts: 0.2, fade: 0.9 }),
    below: { end: trim(-0.05, 0.05, -0.28) },
  },
  /** curls you can count: a perm, or born with it */
  curly: {
    cut(g) {
      const r = g.r;
      g.scalp((a) => hairline('curly', a), { th: 0.03 });
      const long = (g.L.fem ?? 0) > 0.4;
      for (const [n, y0, y1, off] of long
        ? [
            [22, 0.1, -0.44, 0.045],
            [22, 0.3, -0.24, 0.07],
            [18, 0.44, 0.02, 0.085],
          ]
        : [
            [20, 0.05, -0.28, 0.03],
            [20, 0.25, -0.02, 0.045],
            [16, 0.42, 0.14, 0.055],
          ])
        g.row(n, (t) => {
          const a = lerp(1.02, TAU - 1.02, t),
            q = a > PI ? a - TAU : a;
          return [
            [q * 0.95, y0],
            [q + r.s() * 0.08, Math.max(y1, long ? -9 : trim(-0.06, 0.05, -0.3)(q)) + r.s() * 0.03],
            0.046,
            { off, th: 0.032, curl: long ? 0.03 : 0.02, freq: long ? 14 : 11, n: long ? 20 : 9, root: 0.7, tip: 0.8, w: long ? g.long : undefined },
          ];
        });
      g.row(13, (t) => {
        const a = lerp(-1.05, 1.05, t);
        return [
          [a * 0.8, 0.46],
          [a, (long ? 0.15 : 0.23) - 0.05 * Math.abs(a) + r.s() * 0.02],
          0.05,
          { off: 0.065, th: 0.036, curl: 0.022, freq: 12, n: 9, root: 0.7, tip: 0.8 },
        ];
      });
    },
    below: { end: (q) => -0.36 + 0.05 * Math.cos(q), from: 1.0 },
  },
  /** the same, but each braid is looped up and tied beside the ear, the way it was done for school in 1951 */
  loops: { cut: (g) => STYLES.braids.cut(g), below: { end: (q) => lerp(-0.02, -0.24, smooth(1.0, 2.0, Math.abs(q))), from: 0.95 } },
  /** two bunches, for small girls */
  bunches: {
    cut(g) {
      STYLES.braids.cut(g);
      const col = new THREE.Color(g.L.ribbon || '#e8b43a'),
        curl = g.L.hair.c2 === 'curly' || lum(g.L.skin) < 0.24;
      for (const s of [1, -1]) {
        const c = g.hs.on(s * Math.sin(1.95), -0.1, Math.cos(1.95), 0.06);
        if (curl) {
          for (let i = 0; i < 26; i++) {
            const y = 1 - (2 * (i + 0.5)) / 26,
              q = Math.sqrt(1 - y * y),
              e = i * 2.4;
            g.ball(
              [c[0] + s * 0.07 + Math.sin(e) * q * 0.09, c[1] + y * 0.09, c[2] + Math.cos(e) * q * 0.09],
              0.045,
              g.c0.clone().multiplyScalar(g.r.r(0.8, 1.25)),
              'fuzz',
              6,
            );
          }
        } else
          for (let k = 0; k < 6; k++) {
            const e = (k / 6) * TAU,
              P: THREE.Vector3[] = [];
            for (let i = 0; i <= 9; i++) {
              const t = i / 9,
                w = 0.025 + 0.045 * Math.sin(Math.min(1, t * 1.2) * PI * 0.7);
              P.push(
                new THREE.Vector3(
                  c[0] + s * (0.1 * Math.sin(t * PI * 0.62) + 0.01) + Math.sin(e) * w,
                  c[1] + 0.02 * Math.sin(t * PI) - 0.34 * t * t,
                  c[2] + Math.cos(e) * w,
                ),
              );
            }
            g.strip(P, 0.04, { th: 0.03, root: 0.5, tip: 0.55, w: g.long }, (p, n) => n.set(p.x - c[0] - s * 0.08, 0, p.z - c[2]).normalize());
          }
        g.rig.at('gear');
        g.ball([c[0] - s * 0.005, c[1], c[2]], 0.04, col, 'trim', 8);
        g.rig.at('hair');
      }
    },
    below: { end: (q) => lerp(-0.02, -0.24, smooth(1.0, 2.0, Math.abs(q))), from: 0.95 },
  },
};
const lum = (c: string) => {
  const q = new THREE.Color(c);
  return q.r * 0.3 + q.g * 0.6 + q.b * 0.1;
};
/** every way to wear one's hair: `Look.hair.s` */
export const HAIR = [...Object.keys(STYLES), 'none'];

/** does it lie over the ears? */
export const covers = (s: string, fem: number) =>
  ['bob', 'bobr', 'wave', 'big', 'braids', 'loops', 'bunches'].includes(s) || (s === 'curly' && fem > 0.4);

/** hair on a head, whatever is on top of it */
export function hair(g: Groom) {
  const { L, r } = g,
    S = STYLES[L.hair.s];
  if (!S) return;
  g.rig.at('hair');
  if (!L.hat) S.cut(g);
  else {
    /* pressed flat under the edge of the hat, and out again below it */
    const o = S.below,
      hat = L.hat.s,
      a0 = o.from ?? 1.12,
      tight = ['afro', 'fade', 'curly'].includes(L.hair.s);
    if (tight) g.curls((a) => lerp(hairline('afro', a), o.end(a), 0.3), 0.04, { n: 220, sh: -0.6, size: 0.08, tufts: 0.7 });
    else {
      g.scalp((a) => hairline(L.hair.s === 'bald' ? 'short' : L.hair.s, a), { th: 0.012, k: L.hair.s === 'bald' ? 0.7 : 0.42 });
      if (o.end(PI) < -0.4) g.sheet(a0 + 0.1, o.end(PI) + 0.07, 0.014, 0.4, o.long ? g.long : undefined);
      for (const up of [0, 1])
        g.row((up ? 19 : 18) * (o.end(PI) < -0.4 ? 1 : 1.35), (t) => {
          const a = lerp(a0, TAU - a0, up ? t : clamp(t + 0.027)),
            q = a > PI ? a - TAU : a,
            top = rimOf(hat, q) + 0.06,
            e = lerp(o.end(q), top, up ? 0.16 : 0);
          return [
            [q, top],
            [q + r.s() * 0.05, Math.min(top - 0.05, e + r.s() * 0.025)],
            o.end(q) < -0.4 ? 0.082 : 0.062,
            {
              off: up ? 0.016 : 0.01,
              th: up ? 0.02 : 0.016,
              out: up ? 0.01 : 0.004,
              flick: r.r(0.012, 0.035),
              n: o.end(q) < -0.4 ? 9 : 6,
              c: up ? undefined : g.c0.clone().multiplyScalar(0.72),
              dark: 0.6,
              w: o.long ? g.long : undefined,
            },
          ];
        });
      if (o.fringe !== undefined)
        g.row(8, (t) => {
          const a = lerp(-0.84, 0.84, t);
          return [
            [a * 0.92, rimOf(hat, a) + 0.05],
            [a + 0.06 + r.s() * 0.05, o.fringe + r.s() * 0.02],
            0.062,
            { off: 0.03, th: 0.022, n: 5, flick: 0.012, dark: 0.7, tip: 0.5 },
          ];
        });
    }
  }
  if (L.hair.s === 'braids') braids(g);
  if (L.hair.s === 'loops') loops(g);
}
/** two braids over the shoulders, down to the chest */
function braids(g: Groom) {
  const { rig, L, r, H, neck, hp } = g,
    bone = (y: number): W => {
      const t = smooth(neck + 0.03 * H, neck - 0.08 * H, y);
      return [
        ['head', 1 - t],
        ['chest', t],
      ];
    };
  for (const s of [1, -1]) {
    const p0 = hp([s * 0.36, -0.18, -0.02]),
      n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        y = p0[1] - t * 0.215 * H,
        z = lerp(p0[2], 0.062 * H, smooth(0.05, 0.5, t)),
        x = lerp(p0[0], s * 0.062 * H, smooth(0, 0.6, t)),
        R = 0.0145 * H * (1 - 0.35 * t);
      for (const q of [-1, 1]) {
        const cl = g.c0.clone().multiplyScalar(r.r(0.75, 1.2));
        rig.grid('hair', 8, 5, (u, w) => {
          const a = u * TAU,
            b = (w - 0.5) * PI,
            X0 = Math.sin(a) * Math.cos(b),
            Y0 = Math.sin(b),
            Z0 = Math.cos(a) * Math.cos(b);
          return {
            p: [x + q * R * 0.42 + X0 * R * 0.8 + Y0 * q * R * 0.4, y - (q > 0 ? R * 0.6 : 0) + Y0 * R * 1.1, z + Z0 * R * 0.75],
            w: bone(y),
            c: cl.clone().multiplyScalar(0.8 + 0.25 * Y0),
          };
        });
      }
    }
    const ye = p0[1] - 0.215 * H;
    rig.col.set(L.ribbon || '#8c2f2a');
    rig.grid(
      'trim',
      10,
      4,
      (u, w) => {
        const a = u * TAU,
          R = 0.0105 * H;
        return { p: [s * 0.062 * H + Math.sin(a) * R, ye - w * 0.012 * H, 0.062 * H + Math.cos(a) * R], w: bone(ye) };
      },
      true,
    );
    for (let i = 0; i < 5; i++) {
      const cl = g.c0.clone().multiplyScalar(r.r(0.8, 1.2)),
        dx = r.r(-0.006, 0.006) * H;
      rig.grid(
        'hair',
        4,
        4,
        (u, w) => {
          const a = u * TAU,
            R = 0.0045 * H * (1 - w * 0.8);
          return { p: [s * 0.062 * H + dx * w + Math.sin(a) * R, ye - 0.012 * H - w * 0.03 * H, 0.062 * H + Math.cos(a) * R], w: bone(ye), c: cl };
        },
        true,
      );
    }
  }
}

// ---------- beards: they hang on the face, so they go with the jaw and the lips
/** whiskers from one place of the face to another */
function whisker(g: Groom, a0: number, y0: number, a1: number, y1: number, w: number, o: Lock & { up?: boolean } = {}) {
  const n = o.n ?? 5,
    P: THREE.Vector3[] = [],
    hs = g.hs;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      y = lerp(y0, y1, t),
      a = lerp(a0, a1, t),
      q = hs.p(a, Math.max(y, -0.455), (o.off ?? 0.02) * lerp(0.5, 1, smooth(0, 0.4, t)) + (o.flick ?? 0) * t * t);
    if (y < -0.455) {
      q[1] += y + 0.455;
      q[2] -= (-0.455 - y) * 0.25;
    }
    P.push(new THREE.Vector3(q[0], q[1], q[2]));
  }
  const back = g.hp([0, 0, 0]),
    one = g.hp([1, 0, 0])[0] - back[0];
  g.strip(P, w, {
    ...o,
    w: (p) => {
      const x = (p[0] - back[0]) / one,
        y = (p[1] - back[1]) / one,
        z = (p[2] - back[2]) / one;
      return hs.skin(x, y, z, o.up ?? y > hs.seam(x));
    },
  });
}
export function beard(g: Groom) {
  const { L, hs, r } = g,
    c = new THREE.Color(L.beard),
    /* round the mouth, along the cheek and up to the hair in front of the ear */
    top = (a: number) => {
      const q = Math.abs(a);
      return q < 0.42 ? lerp(hs.MY - 0.078, hs.MY + 0.02, smooth(0.22, 0.42, q)) : lerp(hs.MY + 0.02, 0.05, Math.pow(smooth(0.42, 1.42, q), 1.25));
    };
  g.rig.at('hair');
  g.rig.grid('hair', 44, 9, (u, v) => {
    const a = lerp(-1.46, 1.46, u),
      y = lerp(-0.496, top(a), v),
      e = smooth(1, 0.72, v) * smooth(1.46, 1.2, Math.abs(a)),
      q = hs.p(a, y, 0.001 + 0.02 * e);
    return {
      p: g.hp(q),
      w: hs.skin(q[0], q[1], q[2], y > hs.seam(q[0])),
      c: c
        .clone()
        .multiplyScalar(0.42 + 0.3 * noise2(a * 30, y * 20))
        .lerp(g.skin, (1 - e) * 0.75),
    };
  });
  for (const [n, k, y0, y1, w, off, z] of [
    /* on the cheeks, over the jaw, off the chin */
    [22, 1.36, -0.02, 0.15, 0.036, 0.018, 0.85],
    [20, 1.2, -0.12, 0.17, 0.04, 0.026, 0.95],
    [15, 0.86, -0.2, 0.17, 0.042, 0.034, 1],
  ])
    g.row(n, (t, i) => {
      const a = lerp(-k, k, t) + r.s() * 0.03,
        b = Math.max(top(a) + y0 + r.s() * 0.02, -0.43);
      whisker(g, a, b, a * 0.86, b - y1 - r() * 0.03, w, {
        off,
        th: 0.02,
        c: c.clone().multiplyScalar(z * (i % 4 ? 1 : 1.18)),
        root: 0.35,
        tip: 0.45,
        dark: 0.75,
      });
      return null;
    });
}
export function moustache(g: Groom, full: boolean) {
  const { L, hs, r } = g,
    c = new THREE.Color(L.stache || L.beard);
  g.rig.at('hair');
  for (const s of [1, -1])
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      whisker(
        g,
        s * lerp(0.0, 0.13, t),
        lerp(hs.MY + 0.052, hs.MY + 0.074, t),
        s * lerp(0.24, 0.44, t),
        hs.MY + lerp(0.012, full ? -0.05 : 0.004, t) + r.s() * 0.004,
        0.026,
        { off: 0.022 - 0.004 * t, th: 0.018, c: c.clone().multiplyScalar(r.r(0.92, 1.1)), root: 0.7, tip: 0.5, dark: 0.85, up: true, n: 6 },
      );
    }
}

/** a ribbon tied in a bow, at the side of the head where it is parted */
function loops(g: Groom) {
  const { rig, L, r, H, hp } = g;
  for (const s of [1, -1]) {
    const p0 = hp([s * 0.37, -0.12, -0.03]),
      n = 15,
      long = 0.098 * H,
      wide = 0.03 * H,
      at = (t: number) => {
        const f = t * TAU,
          o = wide * Math.sin(f);
        return new THREE.Vector3(p0[0] + s * (0.01 * H + 0.72 * o), p0[1] - (long * (1 - Math.cos(f))) / 2, p0[2] + 0.004 * H + 0.69 * o);
      },
      side = new THREE.Vector3(-0.69 * s, 0, 0.72);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.4) / n,
        C = at(t),
        T = at(t + 0.01)
          .sub(at(t - 0.01))
          .normalize(),
        N = new THREE.Vector3().crossVectors(side, T).normalize(),
        R = 0.0138 * H;
      for (const q of [-1, 1]) {
        const cl = g.c0.clone().multiplyScalar(r.r(0.78, 1.2)),
          v = new THREE.Vector3();
        rig.grid('hair', 8, 5, (u, w) => {
          const a = u * TAU,
            b = (w - 0.5) * PI,
            X0 = Math.sin(a) * Math.cos(b),
            Y0 = Math.sin(b),
            Z0 = Math.cos(a) * Math.cos(b);
          v.copy(C)
            .addScaledVector(N, q * R * 0.42 + X0 * R * 0.8 + Y0 * q * R * 0.4)
            .addScaledVector(T, (q > 0 ? -R * 0.6 : 0) + Y0 * R * 1.1)
            .addScaledVector(side, Z0 * R * 0.75);
          return { p: [v.x, v.y, v.z], w: HEAD, c: cl.clone().multiplyScalar(0.8 + 0.25 * Y0) };
        });
      }
    }
    /* the bow, where it is tied */
    const K = at(0).add(new THREE.Vector3(s * 0.008 * H, -0.004 * H, 0.004 * H)),
      blob = (x: number, y: number, z: number, a: number, b: number, d: number) =>
        rig.grid('trim', 8, 5, (u, w) => {
          const f = u * TAU,
            e = (w - 0.5) * PI;
          return {
            p: [K.x + (x + Math.sin(f) * Math.cos(e) * a) * H, K.y + (y + Math.sin(e) * b) * H, K.z + (z + Math.cos(f) * Math.cos(e) * d) * H],
            w: HEAD,
          };
        });
    rig.at('gear');
    rig.col.set(L.ribbon || '#8c2f2a');
    blob(0, 0, 0, 0.0085, 0.0085, 0.0085);
    for (const q of [-1, 1]) {
      blob(s * 0.004, 0.003, q * 0.017, 0.0045, 0.0105, 0.0125);
      blob(s * 0.005, -0.018, q * 0.008, 0.003, 0.014, 0.005);
    }
    rig.at('hair');
  }
}
export function bow(g: Groom) {
  const { L, hs } = g;
  if (['braids', 'loops', 'bunches', 'pony'].includes(L.hair.s) || L.hat) return;
  const c = new THREE.Color(L.ribbon),
    a = 1.15,
    d = hs.bare(a, 0.3),
    o = hs.on(d[0], d[1], d[2], L.hair.s === 'bobr' ? 0.165 : 0.12),
    n = new THREE.Vector3(o[0], o[1] * 0.8, o[2]).normalize(),
    t = new THREE.Vector3(0, 1, 0).cross(n).normalize(),
    b = new THREE.Vector3().crossVectors(n, t),
    at = (x: number, y: number, z: number) =>
      g.hp([o[0] + t.x * x + b.x * y + n.x * z, o[1] + t.y * x + b.y * y + n.y * z, o[2] + t.z * x + b.z * y + n.z * z]);
  g.rig.at('gear');
  for (const s of [1, -1]) {
    /* a loop is a band that goes out and comes back */
    g.rig.grid('trim', 14, 4, (u, v) => {
      const e = u * TAU,
        k = 0.5 - 0.5 * Math.cos(e),
        w = (v - 0.5) * 0.15 * lerp(0.3, 1, smooth(0, 0.7, k));
      return {
        p: at(s * 0.17 * k, w + 0.03 * k, 0.012 + 0.042 * Math.sin(e) * lerp(0.4, 1, k) + 0.015 * k),
        w: HEAD,
        c: c.clone().multiplyScalar((Math.sin(e) < -0.1 ? 0.55 : 1) * (0.9 + 0.12 * Math.sin(v * 9 + k * 4))),
      };
    });
    /* and an end that hangs */
    g.rig.grid('trim', 3, 6, (u, v) => ({
      p: at(s * (0.02 + 0.075 * v) + (u - 0.5) * lerp(0.03, 0.075, v), -0.17 * v - (u - 0.5) * 0.04 * s * v, 0.02 + 0.02 * Math.sin(v * 5 + s)),
      w: HEAD,
      c: c.clone().multiplyScalar(0.8 + 0.15 * Math.sin(v * 6)),
    }));
  }
  g.rig.grid('trim', 8, 5, (u, v) => {
    const e = u * TAU,
      f = (v - 0.5) * PI;
    return { p: at(Math.sin(e) * Math.cos(f) * 0.028, Math.sin(f) * 0.034, 0.024 + Math.cos(e) * Math.cos(f) * 0.024), w: HEAD, c };
  });
}

// ---------- hats
export function hat(g: Groom) {
  const { rig, L, hs, hp } = g,
    T = L.hat!,
    c = new THREE.Color(T.c),
    c2 = new THREE.Color(T.c2 || T.c),
    rim = (a: number) => rimOf(T.s, a),
    q0 = new THREE.Color();
  rig.at('hat');
  if (T.s === 'beanie') {
    const rib = (a: number) => 1 + 0.02 * Math.sin(a * 34);
    rig.grid('fuzz', 68, 16, (u, v) => {
      const a = (u * 2 - 1) * PI,
        y = lerp(rim(a) + 0.03, 0.4995, Math.pow(v, 0.8)),
        q = hs.p(a, y, 0.075 * rib(a) + 0.03 * smooth(0.6, 1, v)),
        st = T.c2 && v > 0.42 && v < 0.6;
      q[1] += 0.045 * v;
      return { p: hp(q), w: HEAD, c: (st ? c2 : c).clone().multiplyScalar(0.8 + 0.2 * Math.sin(a * 34)) };
    });
    /* the part that is turned up: round at both edges, and tight on the head below */
    rig.grid('fuzz', 68, 8, (u, v) => {
      const a = (u * 2 - 1) * PI,
        e = v * PI * 1.15 - 0.45,
        q = hs.p(a, rim(a) + 0.052 - 0.066 * Math.cos(e), Math.max(0.012, (0.062 + 0.046 * Math.sin(e)) * rib(a)));
      return {
        p: hp(q),
        w: HEAD,
        c: q0
          .copy(c2)
          .multiplyScalar(0.75 + 0.25 * Math.sin(a * 34))
          .clone(),
      };
    });
    const b = [0, 0.63, -0.02];
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        z = 1 - (2 * (i + 0.5)) / 46,
        q = Math.sqrt(1 - z * z);
      g.ball(
        [b[0] + Math.cos(a) * q * 0.07, b[1] + z * 0.07, b[2] + Math.sin(a) * q * 0.07],
        0.035,
        new THREE.Color(T.c2 || '#ffffff').multiplyScalar(0.8 + (0.3 * ((i * 7) % 5)) / 5),
        'fuzz',
        6,
      );
    }
    return;
  }
  /** a stiff brim in front, `len` long: `drop` how far down it points, `bow` how much it is bent */
  const visor = (k: string, half: number, len: number, drop: number, bow: number, off: number, col: THREE.Color, low = 0) =>
    rig.grid(k, 22, 7, (u, v) => {
      const a = (u - 0.5) * 2 * half,
        /* over the top to the edge, and back underneath */
        t = v < 0.5 ? v / 0.5 : (1 - v) / 0.5,
        e = hs.bare(a, rim(a) + low),
        l = Math.hypot(e[0], e[2]),
        x = e[0] * (1 + off / l),
        f = Math.pow(Math.max(0, Math.cos((a / half) * PI * 0.5)), 0.55);
      return {
        p: hp([
          x * (1 + 0.05 * t),
          e[1] + 0.024 - drop * t * f - bow * (x / 0.4) ** 2 * (0.1 + 0.9 * t) - (v < 0.5 ? 0 : 0.012),
          e[2] * (1 + off / l) + len * t * f,
        ]),
        w: HEAD,
        c: q0
          .copy(col)
          .multiplyScalar(v < 0.5 ? 0.92 : 0.45)
          .clone(),
      };
    });
  /** the part that goes round the head: `f(v, a)` gives how wide it is (1: as wide as the head) and how high, v from the edge to the top */
  const crown = (k: string, nv: number, f: (v: number, a: number) => [number, number, THREE.Color?]) =>
    rig.grid(k, 48, nv + 1, (u, w) => {
      const a = (u * 2 - 1) * PI,
        inside = w === 0,
        [m, y, cl] = f(Math.max(0, (w * (nv + 1) - 1) / nv), a),
        e = hs.bare(a, 0.14),
        d = inside ? 0.99 : m;
      return {
        p: hp([e[0] * d, inside ? y + 0.03 : y, e[2] * d]),
        w: HEAD,
        c: q0
          .copy(cl ?? c)
          .multiplyScalar(inside ? 0.4 : 1)
          .clone(),
      };
    });
  if (T.s === 'cap') {
    const panel = (a: number) => Math.abs(((a / (PI / 3) + 50) % 1) - 0.5) * 2;
    rig.grid('trim', 54, 15, (u, w) => {
      const a = (u * 2 - 1) * PI,
        v = Math.max(0, (w * 15 - 1) / 14),
        y = lerp(rim(a), 0.4995, Math.pow(v, 0.75)),
        fr = smooth(0.95, 0.5, Math.abs(a)),
        /* the front panel stands up, the seams lie a little lower */
        q = hs.p(
          a,
          y,
          w === 0
            ? 0.008
            : 0.046 + 0.03 * Math.sin(v * PI * 0.85) + 0.035 * fr * bump((v - 0.45) / 0.35) - 0.005 * smooth(0.9, 1, panel(a)) * (1 - v),
        );
      q[1] += w === 0 ? 0.02 : 0.03 * v;
      return {
        p: hp(q),
        w: HEAD,
        c: q0
          .copy(Math.abs(a) < 0.98 ? c : c2)
          .multiplyScalar(w === 0 ? 0.4 : v < 0.09 ? 0.86 : lerp(1, 0.86, smooth(0.93, 1, panel(a))))
          .clone(),
      };
    });
    visor('trim', 0.98, 0.215, 0.045, 0.085, 0.046, c);
    const t = hs.on(0, 1, -0.02, 0.1);
    g.ball([t[0], t[1] + 0.006, t[2]], 0.022, c.clone().multiplyScalar(0.85), 'trim', 8, 0.6);
  } else if (T.s === 'patrol') {
    /* a policeman's: a band, a crown that stands out over it, a short black peak */
    const band = c.clone().multiplyScalar(0.6);
    crown('trim', 13, (v, a) => {
      const b = rim(a),
        top = 0.42 + 0.05 * Math.cos(a),
        pt = 0.012 * Math.cos(a * 8);
      if (v < 0.3) return [1.125, lerp(b, b + 0.1, v / 0.3), band];
      if (v < 0.7) {
        const t = (v - 0.3) / 0.4;
        return [lerp(1.13, 1.33 + pt, Math.sin(t * PI * 0.5)), lerp(b + 0.1, top, t)];
      }
      const t = (v - 0.7) / 0.3;
      return [(1.33 + pt) * Math.cos(t * PI * 0.5), lerp(top, 0.53, Math.sin(t * PI * 0.5))];
    });
    visor('gloss', 0.86, 0.13, 0.075, 0.05, 0.05, new THREE.Color('#15120f'));
    rig.at('gear');
    const e = hs.bare(0, rim(0) + 0.05);
    g.ball([0, e[1] + 0.055, e[2] + 0.085], 0.034, new THREE.Color('#d8b04a'), 'gloss', 8, 1.25);
  } else if (T.s === 'flat') {
    crown('fuzz', 12, (v, a) => {
      const f = 0.5 + 0.5 * Math.cos(a),
        b = rim(a) + 0.02 * f,
        cl = q0.copy(noise2(a * 40, v * 40) > 0.5 ? c : c2).clone(),
        wide = 1.2 + 0.2 * f,
        mid = lerp(0.33, 0.3, f);
      if (v < 0.4) return [lerp(1.12, wide, Math.sin((v / 0.4) * PI * 0.5)), lerp(b, mid, v / 0.4), cl];
      const t = (v - 0.4) / 0.6;
      return [wide * Math.pow(Math.cos(t * PI * 0.5), 0.75), lerp(mid, 0.535, Math.sin(t * PI * 0.5)), cl];
    });
    visor('fuzz', 0.9, 0.12, 0.05, 0.05, 0.075, c.clone().multiplyScalar(0.9), 0.012);
  } else if (T.s === 'felt' || T.s === 'sou') {
    const sou = T.s === 'sou',
      k = sou ? 'wet' : 'fuzz';
    crown(k, 12, (v, a) => {
      const f = Math.cos(a),
        t = clamp((v - 0.62) / 0.38),
        /* two dents for the fingers, and a fold along the top */
        dent = sou ? 0 : 0.13 * smooth(0.3, 0.6, v) * bump((Math.abs(a) - 0.55) / 0.35),
        top = sou ? 0.45 : 0.52 + 0.03 * f;
      if (v < 0.62) return [lerp(1.12, sou ? 1.05 : 1.0, v / 0.62) - dent, lerp(rim(a), top, v / 0.62), !sou && v < 0.24 ? c2 : c];
      return [(sou ? 1.05 : 1 - dent) * Math.cos(t * PI * 0.5), top + (sou ? 0.1 : 0.045) * Math.sin(t * PI * (sou ? 0.5 : 0.85)), c];
    });
    /* a brim all round: rolled a little, longer at the back when it is there to keep the rain out */
    rig.grid(k, 48, 5, (u, w) => {
      const a = (u * 2 - 1) * PI,
        t = w < 0.5 ? w / 0.5 : (1 - w) / 0.5,
        f = 0.5 + 0.5 * Math.cos(a),
        e = hs.bare(a, 0.12),
        l = Math.hypot(e[0], e[2]),
        len = sou ? lerp(0.3, 0.1, f) : 0.17,
        d = 0.048 + len * t,
        up = sou ? -0.16 * t * lerp(1, 0.3, f) : 0.03 * Math.abs(Math.sin(a)) ** 3 * t - 0.035 * f * t;
      return {
        p: hp([e[0] * (1 + d / l), rim(a) + 0.004 + up - (w < 0.5 ? 0 : 0.012), e[2] * (1 + d / l)]),
        w: HEAD,
        c: q0
          .copy(c)
          .multiplyScalar(w < 0.5 ? 1 : 0.5)
          .clone(),
      };
    });
  }
}

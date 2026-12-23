// People made of plaster. They came out of the window of a dress shop in 1968 and have been children ever since.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { lerp, PI, smooth, TAU } from '../../core/util';
import type { Builder } from '../../gfx/builder';
import type { Sheet } from '../school/sheet';
import { chr, cloth, pnt, wd } from '../school/stuff';
import { SKIN } from './art';
export interface Dummy {
  /** which painted face: 0 a boy with a chipped nose, 1 a lady, 2 painted again at home, 3 a mother, 4 a shopkeeper with a moustache in marker */
  face: 0 | 1 | 2 | 3 | 4;
  /** how tall when standing */
  h: number;
  /** height of the seat. Leave it out: standing on a plate, with a rod behind the heel */
  sit?: number;
  hair: 'part' | 'waves' | 'bob' | 'cap' | 'bun';
  hc: string;
  top: string;
  bottom: string;
  skirt?: boolean;
  apron?: string;
  collar?: string;
  lady?: boolean;
  /** the head: nod, turn, lean */
  head?: [number, number, number];
  /** where the hands are, seen from the feet. null: that arm is somewhere else */
  L?: number[] | null;
  R?: number[] | null;
  /** knees to one side */
  aside?: number;
}
const skin = () => mat(null, { rough: 0.36, key: 'plaster-skin' });
const lacquer = (art: Sheet) => {
  const m = mat(null, { map: art.tex, rough: 0.36, key: 'plaster-face' });
  m.map = art.tex;
  return m;
};
type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** where the elbow is */
function elbow(S: V3, T: V3, a: number, c: number, hint: V3) {
  const d = T.clone().sub(S),
    L = Math.min(d.length(), a + c - 0.002);
  d.normalize();
  const k = (a * a - c * c + L * L) / (2 * L),
    h = Math.sqrt(Math.max(0, a * a - k * k)),
    p = hint.clone().addScaledVector(d, -hint.dot(d)).normalize();
  return { E: S.clone().addScaledVector(d, k).addScaledVector(p, h), T: S.clone().addScaledVector(d, L) };
}
/** an arm from shoulder S to hand T, `s` is +1 for the left one. Sleeve, a seam at the wrist, a hand that has never held anything */
export function arm(b: Builder, S: V3, T0: V3, s: number, h: number, sleeve: string, face: number, lady = false) {
  const q = h / 1.35,
    { E, T } = elbow(S, T0, 0.172 * h, 0.168 * h, V(s * 0.5, -1, -0.35)),
    r = (lady ? 0.034 : 0.04) * q,
    d = T.clone().sub(E).normalize(),
    W = T.clone().addScaledVector(d, -0.055 * q);
  b.use(cloth(), sleeve);
  b.sphere(S.x, S.y, S.z, r * 1.22, r * 1.2, r * 1.2, 10, 7);
  b.tube(
    [S.toArray(), S.clone().lerp(E, 0.55).toArray(), E.toArray(), E.clone().lerp(W, 0.5).toArray(), W.toArray()],
    (t) => r * (1.12 - 0.32 * t),
    9,
  );
  b.use(skin(), '#8a6a54');
  b.bar(W.x, W.y, W.z, W.x + d.x * 0.006, W.y + d.y * 0.006, W.z + d.z * 0.006, r * 0.72, 9);
  b.col(SKIN[face]);
  const m = new THREE.Matrix4(),
    up = Math.abs(d.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0),
    x = V(0, 0, 0).crossVectors(up, d).normalize(),
    y = V(0, 0, 0).crossVectors(d, x);
  m.makeBasis(x, y, d).setPosition(T);
  b.push();
  b.M.multiply(m);
  b.s(q * (lady ? 0.92 : 1));
  b.tube(
    [
      [0, 0, -0.05],
      [0, 0, -0.022],
    ],
    0.019,
    8,
  );
  b.sphere(0, 0, 0.005, 0.03, 0.012, 0.04, 10, 6);
  for (let i = 0; i < 4; i++) {
    const X = (i - 1.5) * 0.0135;
    b.tube(
      [
        [X, 0, 0.03],
        [X * 1.05, -0.001, 0.058],
        [X * 1.02, -0.008 - 0.002 * i, 0.08 - Math.abs(i - 1.6) * 0.004],
      ],
      0.0062,
      6,
    );
  }
  b.tube(
    [
      [-s * 0.022, 0, 0.002],
      [-s * 0.037, -0.004, 0.022],
      [-s * 0.036, -0.008, 0.042],
    ],
    0.0066,
    6,
  );
  b.pop();
}
/** the shoulder of a dummy, seen from its feet */
export const shoulder = (o: Dummy, s: number) => {
  const q = o.h / 1.35,
    y = o.sit === undefined ? 0.8 * o.h : o.sit + 0.05 * q + 0.31 * o.h;
  return V(s * (o.lady ? 0.128 : 0.122) * q, y - 0.028 * q, 0);
};
export function dummy(b: Builder, art: Sheet, o: Dummy) {
  const q = o.h / 1.35,
    sit = o.sit !== undefined,
    y0 = sit ? o.sit! + 0.045 * q : 0.49 * o.h,
    y1 = sit ? o.sit! + 0.05 * q + 0.31 * o.h : 0.8 * o.h;
  // ---- the body
  b.use(cloth(), o.top);
  const wide = o.lady ? [0.112, 0.078, 0.1, 0.112, 0.112, 0.045] : [0.102, 0.098, 0.108, 0.114, 0.108, 0.045],
    deep = o.lady ? [0.088, 0.066, 0.092, 0.108, 0.066, 0.042] : [0.082, 0.078, 0.082, 0.084, 0.066, 0.042],
    lev = [0, 0.32, 0.58, 0.78, 0.95, 1.05];
  b.surf(
    20,
    10,
    (u, v) => {
      const f = v * 5,
        i = Math.min(4, Math.floor(f)),
        t = f - i,
        a = u * TAU,
        rx = lerp(wide[i], wide[i + 1], t) * q,
        rz = lerp(deep[i], deep[i + 1], t) * q;
      return [Math.sin(a) * rx, y0 + (y1 - y0) * lerp(lev[i], lev[i + 1], t), Math.cos(a) * rz];
    },
    { closed: true, us: 1.4, vs: 1.4, shade: (u) => 0.94 + 0.06 * Math.cos(u * TAU * 3) },
  );
  if (o.collar) {
    b.use(cloth(), o.collar);
    b.push().t(0, y1 + 0.012 * q, 0);
    b.lathe(
      0,
      0,
      0,
      [
        [0.098 * q, -0.028 * q],
        [0.062 * q, 0.004],
        [0.046 * q, 0.012],
        [0.043 * q, 0.006],
      ],
      18,
    );
    b.pop();
  }
  // ---- legs
  const foot = sit ? 0.33 * q : 0.03;
  for (const s of [1, -1]) {
    const x = s * 0.056 * q,
      dx = o.aside ?? 0,
      hip = [x, y0 + 0.012 * q, sit ? 0.02 : 0],
      knee = sit ? [x * 1.1 + dx, o.sit! + 0.06 * q, 0.345 * q] : [x * 1.02, 0.27 * o.h, 0.012],
      ank = [x * 1.12 + dx * 1.35, 0.075, sit ? foot : 0];
    b.use(cloth(), o.skirt ? '#c9b498' : o.bottom);
    b.tube(
      [hip, knee.map((k, i) => lerp(hip[i], k, 0.6)), knee, knee.map((k, i) => lerp(k, ank[i], 0.4)), ank],
      (t) => (0.056 - 0.024 * t) * q * (o.skirt ? 0.8 : 1.06),
      9,
    );
    b.use(pnt(), '#2c1c14');
    b.sphere(ank[0], 0.045, ank[2] + 0.045 * q, 0.034 * q, 0.032, 0.085 * q, 10, 6);
    b.box(ank[0], 0.002, ank[2] + 0.045 * q, 0.06 * q, 0.02, 0.165 * q, { r: 0.008 });
    if (o.lady) b.box(ank[0], 0.002, ank[2] - 0.025, 0.022, 0.05, 0.022);
  }
  if (o.skirt) {
    b.use(cloth(), o.bottom);
    if (sit)
      b.surf(
        20,
        4,
        (u, v) => {
          const a = u * TAU,
            R = (0.125 + 0.03 * v) * q;
          return [
            Math.sin(a) * R + (o.aside ?? 0) * v * 0.9,
            y0 + 0.012 * q + Math.max(-0.07, Math.cos(a) * (0.085 - 0.012 * v)) * q - (Math.cos(a) < 0 ? 0.05 * v : 0),
            lerp(-0.09, 0.37, v) * q,
          ];
        },
        { closed: true, us: 1.6, vs: 1.2, shade: (u) => 0.9 + 0.1 * Math.cos(u * TAU * 7) },
      );
    else
      b.surf(
        24,
        5,
        (u, v) => {
          const a = u * TAU,
            R = (lerp(0.082, 0.19, Math.pow(v, 0.7)) + 0.012 * v * Math.cos(a * 9)) * q;
          return [Math.sin(a) * R, lerp(y0 + 0.1 * q, 0.27 * o.h, v), Math.cos(a) * R * 0.84];
        },
        { closed: true, flip: true, us: 1.6, vs: 1.4, shade: (u) => 0.88 + 0.12 * Math.cos(u * TAU * 9) },
      );
  }
  if (o.apron) {
    b.use(cloth(), o.apron);
    b.surf(8, 6, (u, v) => {
      const a = (u - 0.5) * 2.1,
        R = (lerp(0.09, 0.2, v) + 0.012 * v * Math.cos(a * 9)) * q;
      return [-Math.sin(a) * R, lerp(y0 + 0.09 * q, 0.31 * o.h, v), Math.cos(a) * R * 0.86 + 0.008];
    });
    b.box(0, y0 + 0.08 * q, 0.072 * q, 0.19 * q, 0.026, 0.02);
  }
  // ---- arms
  for (const s of [1, -1]) {
    const T = s > 0 ? o.L : o.R;
    if (T === null) continue;
    arm(b, shoulder(o, s), V(...((T || [s * 0.15 * q, y0 - 0.02, 0.05]) as [number, number, number])), s, o.h, o.top, o.face, o.lady);
  }
  // ---- neck and head
  const neck = (o.lady ? 0.062 : 0.045) * q,
    [nod, turn, lean] = o.head || [0, 0, 0];
  b.use(skin(), SKIN[o.face]);
  b.cyl(0, y1 - 0.01, 0, 0.041 * q, 0.035 * q, neck + 0.05 * q, 12, { cap: false });
  b.col('#8a6a54');
  b.cyl(0, y1 + neck * 0.72, 0, 0.0372 * q, 0.0372 * q, 0.003, 12, { cap: false });
  const rx = 0.079 * q,
    ry = 0.108 * q,
    rz = 0.095 * q;
  b.push()
    .t(0, y1 + neck + 0.012 * q, 0)
    .ry(turn)
    .rx(nod)
    .rz(lean)
    .t(0, 0.092 * q, 0.012 * q);
  /* the face is painted on a round front; behind the ears there is only paint of the same color */
  const uv = art.uv('face' + o.face),
    F = (a: number, c: number) => {
      const y = Math.sin(c),
        k = Math.cos(c),
        jaw = 1 - 0.3 * smooth(-0.15, -1, y),
        z = Math.cos(a) * k * (1 - 0.1 * smooth(-0.2, -1, y));
      return [Math.sin(a) * k * rx * jaw, y * ry, z * rz + (y < -0.3 && z > 0 ? 0.008 * q * smooth(-0.3, -0.8, y) : 0)];
    },
    U = 26,
    N = 18;
  b.use(lacquer(art));
  const ix: number[] = [];
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= U; i++) {
      const a = (i / U) * TAU,
        c = (j / N - 0.5) * PI,
        p = F(a, c),
        e = 0.002,
        t1 = F(a + e, c),
        t2 = F(a, Math.min(PI / 2, c + e)),
        n = V(t1[0] - p[0], t1[1] - p[1], t1[2] - p[2])
          .cross(V(t2[0] - p[0], t2[1] - p[1], t2[2] - p[2]))
          .normalize();
      if (!(n.lengthSq() > 0.5)) n.set(0, Math.sign(c) || 1, 0);
      const back = Math.cos(a) < 0.06,
        u = back ? (Math.sin(a) > 0 ? 0.985 : 0.015) : 0.5 + (p[0] / rx) * 0.47,
        w = 0.5 + (p[1] / ry) * 0.47;
      ix.push(b.v(p[0], p[1], p[2], n.x, n.y, n.z, lerp(uv[0], uv[2], u), lerp(uv[1], uv[3], w)));
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < U; i++) {
      const k = j * (U + 1) + i;
      b.tri(ix[k], ix[k + 1], ix[k + U + 2]);
      b.tri(ix[k], ix[k + U + 2], ix[k + U + 1]);
    }
  b.use(skin(), SKIN[o.face]);
  b.push()
    .t(0, -0.012 * q, rz * 0.985)
    .rx(-0.3);
  b.sphere(0, 0, 0, 0.0095 * q, 0.021 * q, 0.013 * q, 8, 6);
  b.pop();
  for (const s of [1, -1]) b.sphere(s * rx * 0.985, -0.004, -0.004, 0.009 * q, 0.022 * q, 0.014 * q, 7, 6);
  // ---- hair: a wig, or paint on a bump
  const wig = o.hair === 'waves' || o.hair === 'bun',
    line = (a: number) => {
      const f = Math.cos(a);
      if (o.hair === 'bob') return f > 0.55 ? 0.42 : lerp(-0.95, 0.42, smooth(0.18, 0.62, f));
      if (o.hair === 'waves') return f > 0.5 ? 0.78 : lerp(-1.02, 0.78, smooth(0, 0.62, f));
      return f > 0.4 ? 0.72 : lerp(-0.62, 0.72, smooth(-0.15, 0.45, f));
    },
    fat = { part: 1.07, waves: 1.3, bob: 1.13, cap: 1.05, bun: 1.1 }[o.hair];
  b.use(wig ? cloth() : pnt(), o.hc);
  b.surf(
    30,
    9,
    (u, v) => {
      const a = u * TAU,
        c = lerp(PI / 2, line(a), Math.pow(v, 0.9)),
        w =
          o.hair === 'waves'
            ? 0.05 * Math.sin(a * 5 + c * 7) * Math.sin(v * PI)
            : o.hair === 'bob'
              ? 0.012 * Math.sin(a * 26)
              : 0.016 * Math.sin(a * 17 + 1) * v,
        k = fat + w - (v > 0.93 ? 0.05 : 0),
        p = F(a, c);
      /* a side parting, a little deeper than the rest */
      const part = o.hair === 'part' ? 0.035 * smooth(0.05, 0, Math.abs(Math.sin(a) - 0.42)) * (Math.cos(a) > 0 ? 1 : 0) : 0;
      return [p[0] * (k - part), p[1] * (k - part) + (o.hair === 'waves' ? 0.012 * q : 0), p[2] * (k - part) - 0.004 * q];
    },
    { closed: true, flip: true, shade: (u, v) => 0.86 + 0.14 * Math.sin(u * TAU * 13) * v },
  );
  if (o.hair === 'bun') b.sphere(0, ry * 0.7, -rz * 0.95, 0.04 * q, 0.036 * q, 0.034 * q, 12, 8);
  if (o.hair === 'bob') {
    /* a clothespin holds the wig */
    b.use(wd(), '#e4c898');
    b.push()
      .t(rx * 1.1, ry * 0.3, rz * 0.42)
      .ry(0.42)
      .rx(0.35)
      .rz(0.1);
    for (const k of [1, -1]) b.box(0, -0.034, k * 0.0055, 0.01, 0.062, 0.008, { r: 0.002 });
    b.pop();
  }
  if (o.hair === 'cap') {
    b.use(cloth(), '#5a4a3a');
    b.sphere(0, ry * 0.72, -0.004, rx * 1.36, ry * 0.42, rz * 1.32, 16, 9);
    b.push()
      .t(0, ry * 0.6, rz * 0.98)
      .rx(0.32);
    b.sphere(0, 0, 0, rx * 0.86, 0.007, 0.05 * q, 12, 6);
    b.pop();
  }
  b.pop();
  // ---- what keeps a dummy on its feet
  if (!sit) {
    b.use(chr(), '#9a968c');
    b.bar(-0.03, 0.01, -0.06, -0.03, 0.3 * o.h, -0.05, 0.007, 6);
    b.use(wd(), '#4a3020');
    b.cyl(0, 0, 0, 0.2, 0.19, 0.018, 24);
  }
}

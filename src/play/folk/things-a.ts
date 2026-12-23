// The things that go from hand to hand in the stories of folk-a, made with a Builder, about as big as they really are (metres).
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { F, fit, missing, paint } from '../../kit/signs';
import { lerp, PI, rng, TAU } from '../../core/util';
export const M = {
  paper: () => mat(null, { rough: 0.92 }),
  paint: () => mat(null, { rough: 0.55 }),
  gloss: () => mat(null, { rough: 0.25 }),
  brass: () => mat(null, { rough: 0.38, metal: 0.8 }),
  tin: () => mat(null, { rough: 0.42, metal: 0.65 }),
  glass: () => mat(null, { rough: 0.08, transparent: true, opacity: 0.26, side: THREE.DoubleSide }),
  cloth: () => mat('fabric', { rough: 0.95 }),
};
/** a flat picture lying or standing on something: `pic` in the builder, with a painter */
export function label(
  b: Builder,
  key: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  f: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const W = 256;
  b.use(mat(null, { map: paint('fa ' + key, W, Math.max(32, Math.round((W * h) / w)), f), rough: 0.85, key: 'fa ' + key }));
  b.pic(x, y, z, w, h);
}
const FILL: Record<string, string> = { blueberry: '#2b1a3a', apple: '#c98f3c', pumpkin: '#b8621c', cherry: '#8c1c24' };
/** a whole pie in its tin, 25 cm across, standing on the origin */
export function pie(b: Builder, kind: keyof typeof FILL | string = 'blueberry') {
  const R = 0.12;
  b.use(M.tin(), '#a9aaa4');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.001],
      [0.088, 0],
      [R, 0.03],
      [R + 0.01, 0.032],
      [R + 0.01, 0.035],
      [R - 0.003, 0.033],
      [0.08, 0.004],
    ],
    24,
  );
  b.use(M.gloss(), FILL[kind] || FILL.apple);
  b.surf(24, 2, (u, v) => [Math.sin(u * TAU) * (R - 0.01) * v, 0.036 + 0.004 * Math.sin(u * 37 + v * 9), Math.cos(u * TAU) * (R - 0.01) * v], {
    shade: (u, v) => 0.75 + 0.45 * Math.abs(Math.sin(u * 23 + v * 5)),
  });
  b.use(M.paper(), '#d8a357');
  if (kind !== 'pumpkin')
    for (const t of [0, 1])
      for (let i = -2; i <= 2; i++) {
        const o = i * 0.04,
          l = 2 * Math.sqrt((R - 0.012) ** 2 - o * o);
        b.push()
          .ry(t ? PI / 2 : 0.04)
          .t(o, 0.039 + t * 0.004, 0);
        b.box(0, 0, 0, 0.017, 0.006, l, { r: 0.0025 });
        b.pop();
      }
  /* the edge, pinched all the way round by the same thumb */
  b.surf(
    72,
    5,
    (u, v) => {
      const a = u * TAU,
        p = 0.5 + 0.5 * Math.sin(a * 24),
        r = R - 0.014 + 0.024 * v,
        h = 0.034 + (0.012 + 0.006 * p) * Math.sin(v * PI);
      return [Math.sin(a) * r, h, Math.cos(a) * r];
    },
    { shade: (u, v) => 0.72 + 0.34 * Math.sin(v * PI) * (0.55 + 0.45 * Math.sin(u * TAU * 24)) },
  );
}
/** a pie in a flat box with a cleaner's ticket on it: the only one of the nine that is ready Saturday */
export function pieBox(b: Builder) {
  b.use(M.paper(), '#e8dfcb');
  b.box(0, 0, 0, 0.3, 0.085, 0.3, { r: 0.004 });
  b.col('#8a7a5c');
  b.box(0, 0.0855, 0, 0.004, 0.002, 0.302);
  b.box(0, 0.0855, 0, 0.302, 0.002, 0.004);
  b.push()
    .t(0.07, 0.0875, 0.06)
    .rx(-PI / 2)
    .rz(0.12);
  label(b, 'ready', 0, 0, 0, 0.075, 0.12, (g, w, h) => {
    g.fillStyle = '#f0c8c0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a2a24';
    fit(g, 'IDEAL CLEANERS', w / 2, h * 0.14, w * 0.86, 30, F.ov, 800);
    fit(g, '1 pie', w / 2, h * 0.45, w * 0.7, 54, F.mk);
    fit(g, 'READY SAT.', w / 2, h * 0.72, w * 0.86, 40, F.ov, 800);
  });
  b.pop();
}
/** what is left of his mother's lamp: brass foot and font, a wheel with no burner on it unless `burner`, and the glass. Standing on the origin, 30 cm high */
export function lamp(b: Builder, o: { burner?: boolean; glass?: boolean; lit?: boolean } = {}) {
  b.use(M.brass(), '#a8823c');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.062, 0.001],
      [0.064, 0.008],
      [0.04, 0.018],
      [0.022, 0.03],
      [0.02, 0.046],
      [0.05, 0.062],
      [0.066, 0.084],
      [0.064, 0.106],
      [0.04, 0.122],
      [0.021, 0.128],
      [0.021, 0.136],
      [0.001, 0.136],
    ],
    24,
  );
  /* the wick: a tongue of cotton that somebody has trimmed very straight */
  b.use(M.paper(), '#e6dcc0');
  b.box(0, 0.132, 0, 0.016, o.burner ? 0.034 : 0.03, 0.003);
  if (o.burner) {
    b.use(M.brass(), '#d4a850');
    b.lathe(
      0,
      0.134,
      0,
      [
        [0.001, 0],
        [0.022, 0],
        [0.023, 0.006],
        [0.033, 0.01],
        [0.036, 0.018],
        [0.034, 0.021],
        [0.024, 0.016],
        [0.014, 0.026],
        [0.012, 0.027],
      ],
      20,
    );
    b.push()
      .t(0.03, 0.143, 0)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.002, 0.002, 0.016, 6);
    b.cyl(0, 0.016, 0, 0.009, 0.009, 0.004, 12);
    b.pop();
  }
  if (o.lit) {
    b.use(glow('#ffd27a', 4));
    b.sphere(0, 0.178, 0, 0.008, 0.02, 0.005, 10, 8);
  }
  if (o.glass !== false) chimney(b, 0, 0.154, 0);
}
const chimney = (b: Builder, x: number, y: number, z: number) => {
  b.use(M.glass(), '#dfe8e4');
  b.lathe(
    x,
    y,
    z,
    [
      [0.024, 0],
      [0.026, 0.012],
      [0.038, 0.036],
      [0.036, 0.058],
      [0.022, 0.09],
      [0.02, 0.14],
      [0.022, 0.146],
    ],
    20,
  );
};
/** the shoebox. `open`: the lid stands against its side and one can see what is in it. It stands on the origin, long side along x */
export function shoebox(b: Builder, o: { open?: boolean; burner?: boolean } = {}) {
  const w = 0.33,
    d = 0.2,
    h = 0.118,
    end = (g: CanvasRenderingContext2D, W: number, H: number) => {
      g.fillStyle = '#e9dcbd';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#6a2a1c';
      fit(g, 'LAHTI', W / 2, H * 0.28, W * 0.7, 56, F.cap);
      g.fillStyle = '#3a2e22';
      fit(g, "men's brown 9", W / 2, H * 0.58, W * 0.8, 30, F.cp, 700);
      g.fillStyle = 'rgba(58,46,34,.6)';
      fit(g, 'Marrow, Mich.', W / 2, H * 0.8, W * 0.7, 22, F.cp);
    };
  b.use(M.paper(), '#a8875c');
  b.box(0, 0, 0, w, 0.004, d);
  for (const s of [1, -1]) {
    b.box(0, 0, (s * (d - 0.004)) / 2, w, h, 0.004);
    b.box((s * (w - 0.004)) / 2, 0, 0, 0.004, h, d);
  }
  b.push()
    .t(w / 2 + 0.0008, h * 0.46, 0)
    .ry(PI / 2);
  label(b, 'lahti', 0, 0, 0, 0.13, 0.075, end);
  b.pop();
  const lid = () => {
    b.use(M.paper(), '#8f7049');
    b.box(0, 0, 0, w + 0.012, 0.004, d + 0.012);
    for (const s of [1, -1]) {
      b.box(0, -0.026, (s * (d + 0.01)) / 2, w + 0.012, 0.028, 0.003);
      b.box((s * (w + 0.01)) / 2, -0.026, 0, 0.003, 0.028, d + 0.012);
    }
    /* string, tied by somebody who has tied up a great many parcels */
  };
  if (!o.open) {
    b.push().t(0, h + 0.002, 0);
    lid();
    b.pop();
    b.use(M.paper(), '#d9cba6');
    b.box(0, h + 0.006, 0, 0.005, 0.003, d + 0.016);
    for (const s of [1, -1]) b.box(0, 0.004, (s * (d + 0.0185)) / 2, 0.005, h, 0.003);
    b.push()
      .t(0, h + 0.01, 0)
      .ry(0.4);
    b.tube(
      [
        [0, 0, 0],
        [0.02, 0.012, 0.01],
        [0.036, 0.002, 0.004],
        [0.016, 0.004, -0.006],
        [0, 0, 0],
        [-0.02, 0.012, -0.01],
        [-0.034, 0.002, 0],
        [0, 0.001, 0],
      ],
      0.002,
      5,
    );
    b.pop();
    return;
  }
  b.push()
    .t(0, 0.1, -d / 2 - 0.03)
    .rx(-PI / 2 - 0.2);
  lid();
  b.pop();
  /* a dish towel, folded the way she folded them, and the lamp lying in it with its glass beside it */
  const r = rng(12);
  b.use(M.cloth(), '#d9d2bf');
  b.surf(
    18,
    10,
    (u, v) => {
      const x = (u - 0.5) * (w - 0.012),
        z = (v - 0.5) * (d - 0.012),
        e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2;
      return [x, 0.018 + 0.05 * e ** 4 + 0.006 * Math.sin(u * 19 + v * 7), z];
    },
    { shade: (u, v) => (Math.abs(v - 0.5) > 0.38 && Math.abs(v - 0.5) < 0.42 ? 0.6 : 0.9 + r() * 0.08) },
  );
  b.push()
    .t(-0.13, 0.068, -0.022)
    .rz(-PI / 2 + 0.06)
    .ry(0.6);
  lamp(b, { burner: o.burner, glass: false });
  b.pop();
  b.push()
    .t(-0.09, 0.052, 0.062)
    .rz(-PI / 2 + 0.03);
  chimney(b, 0, 0, 0);
  b.pop();
}
/** a burner for a Number 2 wick, in the box it came in, with the price it came at */
export function burner(b: Builder) {
  b.use(M.paper(), '#5a6a74');
  b.box(0, 0, 0, 0.07, 0.03, 0.07);
  b.push()
    .t(0, 0.0304, 0)
    .rx(-PI / 2);
  label(b, 'ninety', 0, 0, 0, 0.068, 0.068, (g, w, h) => {
    g.fillStyle = '#5a6a74';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8dcbc';
    g.fillRect(w * 0.08, h * 0.1, w * 0.84, h * 0.8);
    g.fillStyle = '#3a2e22';
    fit(g, 'BURNER', w / 2, h * 0.28, w * 0.7, 44, F.ov, 800);
    fit(g, 'No. 2', w / 2, h * 0.48, w * 0.5, 40, F.ov, 600);
    g.fillStyle = '#8c2f24';
    fit(g, '90c', w / 2, h * 0.75, w * 0.5, 56, F.mk);
  });
  b.pop();
  b.push().t(0, 0.03, 0);
  b.use(M.brass(), '#d4a850');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.022, 0],
      [0.034, 0.01],
      [0.036, 0.019],
      [0.024, 0.017],
      [0.013, 0.028],
      [0.011, 0.029],
    ],
    18,
  );
  b.pop();
}
/** the one that belongs in it: green from thirty-three years, with two letters scratched into the brass */
export function burner1953(b: Builder) {
  b.use(M.brass(), '#8a8a58');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.022, 0],
      [0.034, 0.01],
      [0.036, 0.019],
      [0.024, 0.017],
      [0.013, 0.028],
      [0.011, 0.029],
    ],
    18,
  );
  b.push()
    .t(0.03, 0.01, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.002, 0.002, 0.014, 6);
  b.cyl(0, 0.014, 0, 0.008, 0.008, 0.004, 12);
  b.pop();
}
/** a film can, flat, 25 cm across, with a strip of tape for a label. `half` is which one. On its edge it holds a door open */
export function filmCan(b: Builder, half: 1 | 2) {
  b.use(M.tin(), half === 2 ? '#8f958f' : '#a08a62');
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0.001],
      [0.124, 0],
      [0.127, 0.003],
      [0.127, 0.018],
      [0.13, 0.019],
      [0.13, 0.034],
      [0.126, 0.037],
      [0.07, 0.037],
      [0.066, 0.034],
      [0.001, 0.034],
    ],
    32,
  );
  b.push()
    .t(0, 0.0378, 0.012)
    .rx(-PI / 2)
    .rz(half === 2 ? 0.06 : -0.09);
  label(b, 'can' + half, 0, 0, 0, 0.15, 0.05, (g, w, h) => {
    g.fillStyle = '#efe6cd';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,96,60,.25)';
    for (let i = 0; i < 40; i++) g.fillRect((i * 37) % w, 0, 1.5, h);
    g.fillStyle = '#26303c';
    fit(g, "Old Marrow, Oct. '51", w / 2, h * 0.36, w * 0.9, 27, F.mk);
    g.fillStyle = '#8c2f24';
    fit(g, `${half} of 2`, w / 2, h * 0.74, w * 0.5, 26, F.mk);
  });
  b.pop();
}
/** the Heron's paper bag. `n`: how many pasties look out of it. Shut without */
export function bag(b: Builder, n = 0) {
  const r = rng(5);
  b.use(M.paper(), '#b08a5a');
  const open = n > 0;
  b.surf(
    28,
    7,
    (u, v) => {
      const a = u * TAU,
        sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.78),
        k = open ? 1 : 1 - 0.75 * Math.max(0, v - 0.72) * 3,
        c = 1 + 0.03 * Math.sin(u * 43 + v * 11);
      return [Math.sin(a) * 0.1 * sq * c, v * (open ? 0.2 : 0.24), Math.cos(a) * 0.06 * sq * k * c];
    },
    { shade: (u, v) => 0.82 + 0.22 * Math.sin(u * 31 + v * 13) },
  );
  b.box(0, 0.001, 0, 0.18, 0.002, 0.11);
  for (let i = 0; i < n; i++) {
    b.push()
      .t(-0.055 + i * 0.037, 0.16 + r() * 0.015, i % 2 ? 0.018 : -0.016)
      .ry(r.r(-0.3, 0.3))
      .rx(0.5);
    pasty(b);
    b.pop();
  }
}
/** half a moon of pastry, crimped by thumb along the round side, 17 cm */
export function pasty(b: Builder) {
  b.use(M.paper(), '#cf9a50');
  b.surf(
    20,
    8,
    (u, v) => {
      const a = (u - 0.5) * PI,
        q = (v - 0.5) * PI,
        k = 1 - 0.18 * Math.abs(Math.sin(a)) ** 3;
      return [Math.sin(a) * 0.085, 0.024 + Math.sin(q) * 0.023 * Math.cos(a) ** 0.5, Math.cos(q) * 0.04 * Math.cos(a) ** 0.6 * k];
    },
    { shade: (u, v) => 0.78 + 0.28 * v },
  );
  for (let i = 0; i < 11; i++) {
    const a = ((i - 5) / 5.4) * 1.45;
    b.col(i % 2 ? '#b87f3c' : '#d8a55c');
    b.sphere(Math.sin(a) * 0.086, 0.026, Math.cos(a) * 0.043, 0.0085, 0.0075, 0.0085, 7, 5);
  }
}
/** a stack of paper napkins with a band round it. Nobody has ever asked for that many */
export function napkins(b: Builder) {
  b.use(M.paper(), '#f0ece0');
  for (let i = 0; i < 7; i++) b.box(0.0015 * Math.sin(i * 5), i * 0.0098, 0.0015 * Math.cos(i * 7), 0.13, 0.0094, 0.13, { r: 0.003 });
  b.col('#2c4a66');
  b.box(0, -0.0005, 0, 0.034, 0.071, 0.133);
}
/** a red coat that has been ready since 1963: on a wooden hanger, in brown paper to the elbows, with its ticket. Hangs from the origin */
export function redCoat(b: Builder) {
  b.use(M.tin(), '#b8bab4');
  b.tube(
    [
      [0, -0.02, 0],
      [0, 0.03, 0],
      [0.018, 0.052, 0],
      [0.04, 0.04, 0],
      [0.036, 0.014, 0],
    ],
    0.0028,
    6,
  );
  b.use(mat('wood'), '#a87848');
  b.tube(
    [
      [-0.2, -0.075, 0],
      [-0.1, -0.03, 0],
      [0, -0.018, 0],
      [0.1, -0.03, 0],
      [0.2, -0.075, 0],
    ],
    0.011,
    7,
  );
  const body = (y0: number, y1: number, k: number, col: string, m: THREE.Material) => {
    b.use(m, col);
    b.surf(
      26,
      10,
      (u, v) => {
        const a = u * TAU,
          y = y0 + (y1 - y0) * v,
          t = -y / 1.02,
          wx = (0.19 + 0.07 * t) * Math.min(1, 0.5 + t * 7) * k,
          wz = (0.055 + 0.045 * t) * Math.min(1, 0.6 + t * 6) * k,
          f = 1 + 0.05 * Math.sin(a * 7 + 1) * t;
        return [Math.sin(a) * wx * f, y, Math.cos(a) * wz * f];
      },
      { shade: (u, v) => 0.8 + 0.2 * Math.sin(u * TAU * 7 + 1) + 0.05 * v },
    );
  };
  body(-1.02, -0.03, 1, '#b01f22', M.cloth());
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.17, -0.1, 0],
        [s * 0.225, -0.3, 0.01],
        [s * 0.235, -0.56, 0.02],
        [s * 0.232, -0.66, 0.022],
      ],
      (t) => 0.05 - 0.012 * t,
      10,
    );
  b.col('#e8d9b4');
  for (let i = 0; i < 4; i++) b.sphere(0.012, -0.62 - i * 0.1, 0.088 + i * 0.004, 0.013, 0.013, 0.006, 10, 6);
  body(-0.58, -0.02, 1.14, '#a9804c', M.paper());
  b.push().t(0.1, -0.5, 0.098).rz(-0.08);
  label(b, 'ticket413', 0, 0, 0, 0.062, 0.1, (g, w, h) => ticket(g, w, h));
  b.pop();
}
/** what a cleaner wheels out to the sidewalk when it does not rain: other people's clothes in paper, 1.6 m wide, 1.55 m high, along x */
export function rack(b: Builder, o: { red?: boolean } = {}) {
  const r = rng(63);
  b.use(M.tin(), '#a8aaa6');
  for (const s of [1, -1]) {
    b.cyl(s * 0.78, 0.06, 0, 0.014, 0.014, 1.49, 10);
    b.tube(
      [
        [s * 0.78, 0.1, 0],
        [s * 0.78, 0.075, 0.12],
        [s * 0.78, 0.06, 0.24],
      ],
      0.012,
      7,
    );
    b.tube(
      [
        [s * 0.78, 0.1, 0],
        [s * 0.78, 0.075, -0.12],
        [s * 0.78, 0.06, -0.24],
      ],
      0.012,
      7,
    );
    for (const z of [0.24, -0.24]) {
      b.col('#2a2a2a');
      b.push()
        .t(s * 0.78, 0.03, z)
        .rz(PI / 2);
      b.cyl(0, -0.012, 0, 0.03, 0.03, 0.024, 12);
      b.pop();
      b.col('#a8aaa6');
    }
  }
  b.push()
    .t(-0.78, 1.55, 0)
    .rz(-PI / 2);
  b.cyl(0, 0, 0, 0.013, 0.013, 1.56, 10);
  b.pop();
  /* shoulders, paper over them, and a slip of colour under each */
  for (let i = 0; i < 9; i++) {
    const x = -0.68 + i * 0.125 + r.r(-0.012, 0.012),
      l = r.r(0.72, 1.02),
      c = ['#2f3b46', '#6a5a4a', '#8a8f94', '#3f4a3a', '#a8967a', '#5a3a3a', '#e0d8c8', '#4a4a58'][i % 8];
    b.push()
      .t(x, 1.5, 0)
      .ry(PI / 2 + r.r(-0.07, 0.07));
    b.use(M.tin(), '#c8cac4');
    b.tube(
      [
        [0, 0, 0],
        [0, 0.052, 0],
        [0.014, 0.066, 0],
        [0.026, 0.052, 0],
      ],
      0.0018,
      5,
    );
    for (const [y0, y1, k, col, m] of [
      [-l, -0.05, 1, c, M.cloth()],
      [-l * 0.86, -0.008, 1.07, i % 3 === 2 ? '#d8cbb0' : '#c4a273', M.paper()],
    ] as [number, number, number, string, THREE.Material][]) {
      b.use(m, col);
      b.surf(
        18,
        7,
        (u, v) => {
          const a = u * TAU,
            y = y0 + (y1 - y0) * v,
            t = Math.min(1, -y * 5.5 + 0.12);
          return [Math.sin(a) * (0.04 + 0.17 * t) * k, y, Math.cos(a) * (0.014 + 0.028 * t) * k * (1 + 0.12 * Math.sin(a * 5 + i))];
        },
        { shade: (u, v) => 0.84 + 0.18 * Math.sin(u * TAU * 5 + i) + 0.05 * v },
      );
    }
    b.pop();
  }
  if (!o.red) return;
  b.push()
    .t(0.62, 1.5, 0)
    .ry(PI / 2 - 0.5);
  redCoat(b);
  b.pop();
}
/** a girl's notebook with a rubber band round it and more in it than it can hold. Lying on the origin, 10 by 15 cm */
export function notebook(b: Builder) {
  b.use(M.paper(), '#7a3a34').box(0, 0, 0, 0.1, 0.003, 0.15, { r: 0.001 });
  b.col('#efe6cc').box(0.001, 0.003, 0, 0.096, 0.011, 0.146);
  b.col('#d8d8d0').box(0.02, 0.0085, -0.006, 0.038, 0.0025, 0.152);
  b.col('#7a3a34').push().t(0, 0.0145, 0).rz(0.035);
  b.box(0, 0, 0, 0.1, 0.003, 0.15, { r: 0.001 });
  b.pop();
  b.col('#26303c').box(-0.047, 0, 0, 0.007, 0.0178, 0.151);
  b.use(M.paint(), '#c8a878');
  b.box(0.022, -0.0004, 0, 0.0035, 0.0205, 0.1515);
}
/** her ticket. The name was never filled in, until somebody has asked */
export function ticket(g: CanvasRenderingContext2D, w: number, h: number, name = '') {
  g.fillStyle = '#ecc9b4';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(110,60,30,.18)';
  g.fillRect(0, h * 0.86, w, h * 0.14);
  g.fillStyle = '#7a2a24';
  fit(g, 'IDEAL CLEANERS', w / 2, h * 0.09, w * 0.86, h * 0.075, F.ov, 800);
  fit(g, 'Main Street, Marrow', w / 2, h * 0.16, w * 0.7, h * 0.045, F.ov, 600);
  fit(g, 'No. 413', w / 2, h * 0.27, w * 0.8, h * 0.13, F.ov, 800);
  g.fillStyle = '#2c3550';
  const row = (y: number, a: string, t: string) => {
    g.fillStyle = '#7a2a24';
    fit(g, a, w * 0.08, h * y, w * 0.3, h * 0.05, F.ov, 600, 'left');
    g.fillStyle = '#2c3550';
    fit(g, t, w * 0.4, h * y, w * 0.55, h * 0.07, F.mk, 400, 'left');
    g.fillStyle = 'rgba(122,42,36,.5)';
    g.fillRect(w * 0.38, h * (y + 0.035), w * 0.55, 1.5);
  };
  row(0.42, 'Name', name);
  row(0.52, 'For', '1 coat, red');
  row(0.62, 'In', "Oct. 24, '63");
  row(0.72, 'Ready', 'Saturday');
  g.save();
  g.translate(w * 0.62, h * 0.86);
  g.rotate(-0.16);
  g.strokeStyle = g.fillStyle = '#a8322a';
  g.lineWidth = h * 0.009;
  g.strokeRect(-w * 0.26, -h * 0.05, w * 0.52, h * 0.1);
  fit(g, 'PAID', 0, h * 0.005, w * 0.4, h * 0.085, F.ov, 800);
  g.restore();
}
/** a kitchen chair, for a man who has been standing since nine */
export function chair(b: Builder) {
  b.use(mat('wood'), '#8a5c38');
  for (const [x, z] of [
    [0.19, 0.18],
    [-0.19, 0.18],
    [0.17, -0.19],
    [-0.17, -0.19],
  ])
    b.cyl(x, 0, z, 0.017, 0.02, z < 0 ? 0.92 : 0.45, 9);
  b.box(0, 0.44, 0, 0.44, 0.03, 0.42, { r: 0.01 });
  for (const y of [0.6, 0.74, 0.86]) b.box(0, y, -0.19, 0.34, 0.05, 0.016, { r: 0.006 });
  b.use(M.cloth(), '#a8483a');
  b.box(0, 0.468, 0.005, 0.38, 0.028, 0.36, { r: 0.012 });
}
/** a man's wristwatch lying flat, face up. `strap` its colour, `hour` where the hands stand (15.5 = half past three) */
export function watch(b: Builder, o: { strap?: string; face?: string; hour?: number; size?: number } = {}) {
  const r = o.size ?? 0.017,
    h = o.hour ?? 10.15;
  b.use(M.paint(), o.strap || '#3a2418');
  for (const s of [1, -1]) b.box(0, 0.0006, s * (r + 0.034), 0.014, 0.0022, 0.07, { r: 0.001 });
  b.use(M.brass(), '#d8b45c').cyl(0, 0, 0, r, r * 1.06, 0.006, 20);
  b.box(r + 0.001, 0.0015, 0, 0.003, 0.003, 0.004);
  b.use(M.paint(), o.face || '#f2ead6').cyl(0, 0.0058, 0, r * 0.88, r * 0.88, 0.0008, 20);
  b.col('#1c1a16');
  for (const [a, l, w] of [
    [((h % 12) / 12) * TAU, 0.5, 0.0016],
    [(h % 1) * TAU, 0.78, 0.0011],
  ]) {
    b.push().t(0, 0.0068, 0).ry(-a);
    b.box(0, 0, (-l * r) / 2, w, 0.0006, l * r);
    b.pop();
  }
}
/** four that do not agree, on the cloth they were lying on */
export function watches(b: Builder) {
  b.use(M.cloth(), '#2c4a3c').box(0, 0, 0, 0.16, 0.004, 0.2, { r: 0.002 });
  for (const [i, h] of [10.12, 10.2, 9.95, 11.14].entries()) {
    b.push()
      .t(-0.057 + i * 0.038, 0.0045, 0.004 * Math.sin(i * 3))
      .ry(0.05 * Math.sin(i * 7));
    watch(b, {
      hour: h,
      strap: ['#3a2418', '#1c1c1e', '#7a4a2a', '#4a4a4a'][i],
      face: ['#f2ead6', '#e8ecec', '#e8d8a8', '#1f2a3a'][i],
      size: 0.0155 + 0.001 * (i % 2),
    });
    b.pop();
  }
}
/** a letter that has been moved from one side of the counter to the other for a week */
export function letter(b: Builder) {
  b.use(M.paper(), '#e8ecf0').box(0, 0, 0, 0.165, 0.004, 0.092);
  b.push()
    .t(0, 0.0045, 0)
    .rx(-PI / 2);
  label(b, 'greenbay', 0, 0, 0, 0.163, 0.09, (g, w, h) => {
    g.fillStyle = '#eef1f3';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#26448a';
    fit(g, 'L. Peltier', w * 0.05, h * 0.13, w * 0.4, 17, F.mk, 400, 'left');
    fit(g, 'Quartz Corner', w * 0.05, h * 0.25, w * 0.4, 17, F.mk, 400, 'left');
    fit(g, 'Green Bay, Wis.', w * 0.05, h * 0.37, w * 0.4, 17, F.mk, 400, 'left');
    fit(g, 'Peltier (and Son)', w * 0.36, h * 0.6, w * 0.56, 27, F.mk, 400, 'left');
    fit(g, 'Main Street, Marrow, Mich.', w * 0.36, h * 0.79, w * 0.58, 22, F.mk, 400, 'left');
    g.fillStyle = '#a84a3a';
    g.fillRect(w * 0.83, h * 0.08, w * 0.12, h * 0.3);
    g.fillStyle = '#f4ead0';
    g.fillRect(w * 0.85, h * 0.12, w * 0.08, h * 0.22);
    g.strokeStyle = 'rgba(30,30,40,.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(w * 0.8, h * 0.22, h * 0.15, 0, 7);
    g.stroke();
  });
  b.pop();
}
/** a wire hanger, held by the hook at the origin */
export function hanger(b: Builder) {
  b.use(M.tin(), '#c8cac4');
  b.tube(
    [
      [0.02, -0.02, 0],
      [0.022, 0.012, 0],
      [0, 0.026, 0],
      [-0.018, 0.008, 0],
      [0, -0.02, 0],
      [0, -0.05, 0],
      [0.1, -0.095, 0],
      [0.205, -0.15, 0],
      [0.2, -0.165, 0],
      [0, -0.168, 0],
      [-0.2, -0.165, 0],
      [-0.205, -0.15, 0],
      [-0.1, -0.095, 0],
      [0, -0.05, 0],
    ],
    0.0017,
    5,
  );
}
/** a black desk telephone on a kitchen stool, on a cord that was never meant to come this far. The cord goes off towards -z */
export function phoneOnStool(b: Builder) {
  b.use(mat('wood'), '#8a5c38');
  for (const [x, z] of [
    [0.13, 0.13],
    [-0.13, 0.13],
    [0.13, -0.13],
    [-0.13, -0.13],
  ])
    b.tube(
      [
        [x * 1.25, 0, z * 1.25],
        [x, 0.6, z],
      ],
      0.013,
      7,
    );
  b.cyl(0, 0.6, 0, 0.18, 0.18, 0.03, 24);
  b.push().t(0, 0.63, 0);
  b.use(M.gloss(), '#17161a');
  b.push().ry(PI / 2);
  b.prism(
    [
      [-0.115, 0],
      [0.1, 0],
      [0.1, 0.03],
      [0.055, 0.082],
      [-0.03, 0.088],
      [-0.06, 0.088],
      [-0.1, 0.05],
    ]
      .map(([x, y]) => [-x, y])
      .reverse(),
    -0.082,
    0.082,
  );
  b.pop();
  b.box(0, 0, 0, 0.19, 0.014, 0.225, { r: 0.006 });
  /* the dial, on the slope in front */
  b.push().t(0, 0.052, 0.078).rx(0.86);
  b.use(M.tin(), '#c8c8c4').cyl(0, 0, 0, 0.044, 0.044, 0.006, 24);
  b.use(M.gloss(), '#efe9dc').cyl(0, 0.006, 0, 0.018, 0.018, 0.003, 20);
  b.use(M.gloss(), '#17161a');
  for (let i = 0; i < 10; i++) {
    const a = 0.9 + i * 0.5;
    b.cyl(Math.sin(a) * 0.031, 0.0062, Math.cos(a) * 0.031, 0.0062, 0.0062, 0.001, 10);
  }
  b.pop();
  /* the receiver, lying across */
  b.use(M.gloss(), '#17161a');
  b.tube(
    [
      [-0.085, 0.112, -0.012],
      [-0.05, 0.124, -0.012],
      [0.05, 0.124, -0.012],
      [0.085, 0.112, -0.012],
    ],
    0.012,
    10,
  );
  for (const s of [1, -1]) b.cyl(s * 0.093, 0.082, -0.012, 0.029, 0.025, 0.028, 16);
  b.pop();
  b.tube(
    [
      [0.02, 0.64, -0.1],
      [0.04, 0.5, -0.2],
      [0.03, 0.03, -0.3],
      [-0.1, 0.012, -0.45],
      [0.05, 0.012, -0.7],
      [-0.05, 0.012, -1.05],
    ],
    0.0045,
    5,
  );
}

/** one pumpkin, `R` metres from the middle to the side, standing on the origin. No two of the four hundred are the same */
export function pumpkin(b: Builder, R = 0.15, seed = 1) {
  const r = rng(seed * 77 + 5),
    n = 9 + Math.floor(r() * 4),
    q = r.r(0.66, 0.86),
    lean = r.r(-0.1, 0.1),
    c = ['#d9742a', '#e08a34', '#c9641f', '#dd7f2c', '#d8923c'][seed % 5];
  b.use(mat(null, { rough: 0.62 }), c);
  b.surf(
    n * 5,
    14,
    (u, v) => {
      const a = u * TAU,
        p = (v - 0.5) * PI,
        rib = 1 - 0.13 * (1 - Math.abs(Math.sin((a * n) / 2)) ** 0.55) * Math.cos(p) ** 0.4,
        e = Math.cos(p) ** 0.82 * R * rib,
        top = 0.12 * R * Math.exp(-(((v - 1) / 0.1) ** 2));
      return [Math.sin(a) * e + lean * R * v, R * q * (1 + Math.sin(p) * (1 - 0.1 * (1 - rib) * 4)) - top, Math.cos(a) * e];
    },
    { shade: (u, v) => (0.62 + 0.42 * Math.abs(Math.sin((u * TAU * n) / 2)) ** 0.5) * (0.72 + 0.32 * v) },
  );
  b.use(M.paper(), '#7a7a48');
  const h = R * q * 1.86;
  b.tube(
    [
      [lean * R, h - 0.02 * R, 0],
      [lean * R + 0.02 * R, h + 0.16 * R, 0.02 * R],
      [lean * R + 0.12 * R, h + 0.32 * R, 0.05 * R],
      [lean * R + 0.26 * R, h + 0.36 * R, 0.04 * R],
    ],
    (t) => R * (0.16 - 0.08 * t),
    6,
  );
}
/** a few of the four hundred, set down in front of something, at the origin */
export function pumpkins(b: Builder, n = 3) {
  const at = [[0, 0, 0.17], [0.36, 0.08, 0.14], [-0.31, 0.13, 0.12], [0.12, 0.33, 0.11], [-0.16, -0.26, 0.15]]; // prettier-ignore
  for (let i = 0; i < Math.min(n, at.length); i++) {
    b.push()
      .t(at[i][0], 0, at[i][1])
      .ry(i * 2.1);
    pumpkin(b, at[i][2], i + 2);
    b.pop();
  }
}
/** something large under a blanket, 1.1 m across, on two planks. It does not move */
export function blanketed(b: Builder) {
  b.use(mat('wood'), '#8a6a48');
  for (const x of [-0.24, 0.24]) b.box(x, 0, 0, 0.12, 0.06, 0.96);
  const R = 0.5;
  b.use(mat('fabric', { map: paint('fa blanket', 256, 256, (g, w, h) => {
    g.fillStyle = '#7a2f2c';
    g.fillRect(0, 0, w, h);
    for (const [c, k, n] of [['rgba(28,38,58,.55)', 0.18, 2], ['rgba(236,214,160,.5)', 0.022, 4], ['rgba(20,20,24,.35)', 0.05, 4]] as [string, number, number][]) {
      g.fillStyle = c;
      for (let i = 0; i < n; i++) {
        g.fillRect(((i + 0.36) / n) * w, 0, w * k, h);
        g.fillRect(0, ((i + 0.36) / n) * h, w, h * k);
      }
    }
  }), rough: 0.96, side: THREE.DoubleSide, key: 'fa blanket' }), '#ffffff'); // prettier-ignore
  b.surf(
    60,
    26,
    (u, v) => {
      const a = u * TAU,
        /* over the top and down the sides, and where nothing holds it any more it falls in folds */
        p = Math.min(1, v / 0.62),
        d = Math.max(0, (v - 0.62) / 0.38),
        q = p * PI * 0.52,
        f = 1 + d * (0.05 + 0.1 * Math.sin(a * 9 + Math.sin(a * 2) * 1.7)) + 0.012 * Math.sin(a * 5 + v * 7),
        rib = 1 - 0.035 * Math.abs(Math.cos(a * 4.5)) * Math.sin(q),
        x = Math.sin(q) * R * 1.04 * f * rib,
        y = 0.07 + 0.42 + Math.cos(q) * 0.31 - d * (0.42 + 0.02 * Math.sin(a * 9));
      return [Math.sin(a) * x * 1.08, Math.max(0.012, y + 0.03 * Math.exp(-((v / 0.09) ** 2))), Math.cos(a) * x];
    },
    { us: 3, vs: 2.4, shade: (u, v) => 0.86 + 0.16 * Math.sin(u * TAU * 9 + Math.sin(u * TAU * 2) * 1.7) * Math.max(0, v - 0.5) * 2 },
  );
}
/** a pair of them, tied together by the laces, held by the knot at the origin. On the heel is the size, so that nobody walks home in them */
export function shoes(b: Builder, size = '7') {
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.055, -0.27 - (s > 0 ? 0 : 0.035), 0)
      .rz(s * 0.12)
      .rx(0.95);
    b.use(M.paint(), '#d8a83a');
    const foot = (u: number, k: number) => {
      const a = u * TAU,
        z = Math.cos(a),
        w = 0.038 * (1 + 0.16 * z - 0.12 * Math.max(0, -z));
      return [Math.sin(a) * w * k, z * 0.135 * k] as const;
    };
    b.surf(28, 1, (u, v) => {
      const [x, z] = foot(u, 1.03);
      return [x, v * 0.014, z];
    });
    b.col('#5a3a24').surf(28, 2, (u, v) => {
      const [x, z] = foot(u, 1.03 * v);
      return [x, 0, z];
    }, { flip: true }); // prettier-ignore
    /* half red, half cream, the way nobody would buy them */
    for (const [c, from, to] of [
      ['#a8323a', 0, 0.5],
      ['#ece2c8', 0.5, 1],
    ] as [string, number, number][]) {
      b.use(M.gloss(), c);
      b.surf(14, 9, (u, v) => {
        const a = lerp(from, to, u),
          [x, z] = foot(a, 1),
          t = z / 0.135,
          h = 0.045 + 0.045 * Math.max(0, 0.35 - t),
          k = 1 - 0.75 * v ** 2.6;
        return [x * k, 0.014 + h * Math.sin((v * PI) / 2), z * k - 0.012 * v];
      });
    }
    b.use(M.paper(), '#f4f0e4');
    for (let i = 0; i < 4; i++) b.box(0, 0.052 + i * 0.0085, 0.058 - i * 0.024, 0.034, 0.003, 0.005);
    b.push().t(0, 0.045, -0.139).ry(PI);
    label(b, 'size' + size, 0, 0, 0, 0.034, 0.034, (g, w, h) => {
      g.fillStyle = '#a8323a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ece2c8';
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.46, 0, 7);
      g.fill();
      g.fillStyle = '#7a1f28';
      fit(g, size, w / 2, h * 0.54, w * 0.7, h * 0.8, F.ov, 800);
    });
    b.pop();
    b.pop();
    b.use(M.paper(), '#f4f0e4');
    b.tube(
      [
        [0, 0, 0],
        [s * 0.022, -0.09, 0.03],
        [s * 0.052, -0.2 - (s > 0 ? 0 : 0.035), 0.05],
      ],
      0.0022,
      4,
    );
  }
}
/** a folding table with house balls on a towel, out for a wash: 95 cm wide, 86 high */
export function balls(b: Builder) {
  b.use(M.tin(), '#8a8c88');
  for (const x of [-0.42, 0.42])
    for (const s of [1, -1])
      b.tube(
        [
          [x, 0, s * 0.17],
          [x, 0.84, -s * 0.15],
        ],
        0.011,
        6,
      );
  b.use(mat('wood'), '#a87c50').box(0, 0.83, 0, 0.95, 0.03, 0.4, { r: 0.006 });
  b.use(M.cloth(), '#e8e2d2');
  b.surf(20, 8, (u, v) => {
    const x = (u - 0.5) * 0.84,
      z = (v - 0.5) * 0.5,
      over = Math.max(0, z - 0.2);
    return [x, 0.862 - over * 1.4 + 0.002 * Math.sin(u * 40), Math.min(z, 0.206 + over * 0.05)];
  }, { shade: (u, v) => (v > 0.88 && v < 0.94 ? 0.6 : 0.95) }); // prettier-ignore
  const C = ['#1f2a4a', '#7a1f2c', '#16181c', '#2f5a4a'];
  for (let i = 0; i < 4; i++) {
    const x = -0.33 + i * 0.22,
      y = 0.862 + 0.108,
      R = 0.108;
    b.use(M.gloss(), C[i]).sphere(x, y, -0.02, R, R, R, 22, 16);
    /* a swirl, and three holes */
    b.use(M.gloss(), ['#3c4f86', '#b0485a', '#3a3e46', '#5a9a80'][i]);
    b.surf(30, 1, (u, v) => {
      const a = u * TAU * 0.8 + i,
        p = -0.5 + 1.2 * u + 0.12 * v * Math.sin(u * PI);
      return [x + Math.sin(a) * Math.cos(p) * R * 1.002, y + Math.sin(p) * R * 1.002, -0.02 + Math.cos(a) * Math.cos(p) * R * 1.002];
    });
    b.use(M.paint(), '#08080a');
    for (const [u, v] of [
      [-0.15, 0.62],
      [0.15, 0.66],
      [0.02, 0.36],
    ]) {
      const n = [Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)];
      b.push()
        .t(x + n[0] * R * 1.001, y + n[1] * R * 1.001, -0.02 + n[2] * R * 1.001)
        .ry(Math.atan2(n[0], n[2]))
        .rx(PI / 2 - Math.asin(n[1]));
      b.cyl(0, 0, 0, 0.0125, 0.0125, 0.0012, 14);
      b.pop();
    }
  }
}
/** Toby, thirty by forty, the way he hangs in every window in town. Held by the middle, facing +z */
export function poster(b: Builder) {
  b.use(mat(null, { map: missing(), rough: 0.9, side: THREE.DoubleSide, key: 'missing two' }));
  b.pic(0, 0, 0, 0.3, 0.4);
}
/** a towel with stripes over the left shoulder. `at`: the outside of what somebody wears (`cloth`), in metres from between their feet */
export function towel(b: Builder, at: (y: number, around: number, off?: number) => number[], shoulder: number) {
  const thick = 0.007,
    half = (x: number, y: number, k: 1 | -1) => {
      const rx = at(y, PI / 2, thick)[0],
        f = at(y, k > 0 ? 0 : PI, thick)[2],
        m = (at(y, 0, thick)[2] + at(y, PI, thick)[2]) / 2,
        q = Math.min(1, x / rx);
      return m + (f - m) * Math.max(0, 1 - q ** 2.35) ** (1 / 2.35);
    },
    /* how high the shoulder is, so far out */
    top = (x: number) => {
      let y = shoulder - 0.09;
      while (y < shoulder + 0.09 && at(y, PI / 2, thick)[0] > x) y += 0.004;
      return y;
    };
  b.use(mat('fabric', { map: paint('fa towel', 64, 256, (g, w, h) => {
    g.fillStyle = '#bcd2da';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a83a34';
    for (const y of [0.04, 0.075, 0.9, 0.935]) g.fillRect(0, h * y, w, h * 0.02);
    g.fillStyle = 'rgba(60,50,40,.08)';
    for (let i = 0; i < 60; i++) g.fillRect(0, (i / 60) * h, w, 1.4);
  }), rough: 0.98, side: THREE.DoubleSide, key: 'fa towel' }), '#ffffff'); // prettier-ignore
  b.surf(
    7,
    34,
    (u, v) => {
      const x = 0.066 + 0.105 * u,
        t = top(x),
        front = 0.27 + 0.012 * Math.sin(u * 5),
        back = 0.2,
        l = v * (front + back),
        k = l < front ? 1 : -1,
        y = k > 0 ? t - front + l : t - (l - front);
      return [x + 0.004 * Math.sin(v * 9 + u * 3), y + 0.004, half(x, y, k) + k * 0.003 * Math.sin(u * PI * 3 + 1)];
    },
    { us: 1, vs: 1, flip: true, shade: (u) => 0.88 + 0.14 * Math.sin(u * PI * 3 + 1) },
  );
}

import type { Builder } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { PI, lerp } from '../core/util';
export type CarKind = 'sedan' | 'wagon' | 'pickup' | 'wrecker' | 'cruiser' | 'van' | 'hatch';
/** squared-off seventies and eighties iron, built from a belt line, a greenhouse and too much chrome. faces +z */
export function carBody(b: Builder, kind: CarKind, color: string, o: { lit?: boolean; tail?: boolean; dirty?: number } = {}) {
  const S = (
    {
      sedan: { L: 4.9, W: 1.86, hood: 1.45, trunk: 1.15, roof: 1.38, bh: 0.86 },
      cruiser: { L: 5.1, W: 1.9, hood: 1.5, trunk: 1.15, roof: 1.4, bh: 0.88 },
      wagon: { L: 5.2, W: 1.9, hood: 1.45, trunk: 0.1, roof: 1.44, bh: 0.88 },
      hatch: { L: 3.9, W: 1.64, hood: 1.1, trunk: 0.25, roof: 1.36, bh: 0.84 },
      pickup: { L: 5.2, W: 1.94, hood: 1.35, trunk: 2.2, roof: 1.76, bh: 1.1 },
      wrecker: { L: 5.4, W: 2.02, hood: 1.35, trunk: 2.55, roof: 1.92, bh: 1.18 },
      van: { L: 4.9, W: 1.95, hood: 0.5, trunk: 0.05, roof: 2.05, bh: 1.12 },
    } as any
  )[kind];
  const { L, W, hood, trunk, roof, bh } = S,
    g = kind === 'pickup' || kind === 'wrecker' ? 0.42 : 0.3,
    wr = kind === 'wrecker' ? 0.4 : kind === 'pickup' ? 0.37 : 0.33,
    F = L / 2,
    wf = F - 0.86,
    wb = -F + (kind === 'pickup' || kind === 'wrecker' ? 1.05 : 0.95),
    paint = mat('metal', { rough: 0.62, bump: 0.4, env: 1.4, key: 'carpaint' }),
    ch = mat(null, { rough: 0.16, metal: 0.95 }),
    rub = mat(null, { rough: 0.85 }),
    gl = mat(null, { rough: 0.06, metal: 0.3, color: '#ffffff', env: 1.8, key: 'carglass' });
  // lower body with arches: side profile polygon, extruded
  const arch = (cz: number): number[][] => {
    const r = wr + 0.075,
      a: number[][] = [];
    for (let i = 0; i <= 8; i++) {
      const t = PI - (i / 8) * PI;
      a.push([cz + Math.cos(t) * -r, Math.max(g, wr + Math.sin(t) * r)]);
    }
    return a;
  };
  b.push().ry(-PI / 2);
  b.use(paint, color);
  const pr: number[][] = [
    [-F + 0.06, g],
    ...arch(wb),
    ...arch(wf),
    [F - 0.05, g],
    [F, g + 0.12],
    [F - 0.02, bh - 0.1],
    [F - 0.1, bh - 0.03],
    [F - hood, bh + 0.02],
    [-F + trunk, bh + 0.02],
    [-F + 0.05, bh - 0.02],
    [-F, bh - 0.14],
    [-F, g + 0.1],
  ];
  b.prism(pr, -W / 2 + 0.02, W / 2 - 0.02);
  b.pop();
  // shoulders: rounded top edge so the paint line catches light
  for (const s of [1, -1]) {
    b.box(s * (W / 2 - 0.03), bh - 0.13, 0, 0.08, 0.13, L - 0.1, { r: 0.035 });
    b.box(s * (W / 2 - 0.012), g + 0.17, (wf + wb) / 2, 0.03, 0.04, wf - wb - 2 * wr - 0.2, { r: 0.012 });
  }
  b.box(0, bh - 0.005, F - hood / 2 - 0.02, W * 0.78, 0.045, hood - 0.12, { r: 0.022 });
  if (trunk > 0.5 && kind !== 'pickup' && kind !== 'wrecker') b.box(0, bh - 0.005, -F + trunk / 2 + 0.03, W * 0.84, 0.04, trunk - 0.12, { r: 0.02 });
  // greenhouse
  const zf = F - hood,
    zb = -F + trunk,
    rk = kind === 'van' ? 0.25 : 0.52,
    rb = kind === 'wagon' || kind === 'van' ? 0.12 : kind === 'pickup' || kind === 'wrecker' ? 0.1 : 0.5,
    tw = W * 0.4,
    bw = W * 0.475;
  const q = [
      [bw, bh, zf],
      [-bw, bh, zf],
      [-tw, roof - 0.05, zf - rk],
      [tw, roof - 0.05, zf - rk],
    ],
    r = [
      [-bw, bh, zb],
      [bw, bh, zb],
      [tw, roof - 0.05, zb + rb],
      [-tw, roof - 0.05, zb + rb],
    ];
  const tint = o.lit ? '#7a6438' : '#10151a';
  b.use(gl, tint);
  b.quad(q[1], q[0], q[3], q[2]);
  b.quad(r[1], r[0], r[3], r[2]);
  b.quad(q[0], r[1], r[2], q[3]);
  b.quad(r[0], q[1], q[2], r[3]);
  b.use(paint, kind === 'cruiser' ? '#e8e4d8' : color);
  b.box(0, roof - 0.065, (zf - rk + zb + rb) / 2, tw * 2 + 0.05, 0.07, zf - rk - zb - rb + 0.08, { r: 0.032 });
  const post = (z0: number, z1: number) => {
    for (const s of [1, -1])
      b.tube(
        [
          [s * (bw + 0.004), bh - 0.01, z0],
          [s * (tw + 0.008), roof - 0.045, z1],
        ],
        0.028,
        6,
      );
  };
  post(zf, zf - rk);
  post(zb, zb + rb);
  const mid = (zf + zb) / 2;
  post(mid + 0.05, mid + 0.02);
  if (kind === 'wagon' || kind === 'van') post(zb + 0.95, zb + 0.95);
  if (kind === 'wagon') {
    b.use(mat('panel', { rough: 0.5 }), '#d9b98a');
    for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), g + 0.2, -0.05, 0.012, 0.3, L - 0.75);
  }
  if (kind === 'cruiser') {
    b.use(paint, '#e8e4d8');
    for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), g + 0.04, 0.02, 0.014, 0.5, 1.95);
    b.use(mat(null, { rough: 0.3 }), '#8c2420');
    b.box(0.3, roof, mid + 0.1, 0.5, 0.12, 0.24, { r: 0.03 });
    b.col('#22407a');
    b.box(-0.3, roof, mid + 0.1, 0.5, 0.12, 0.24, { r: 0.03 });
    b.use(ch, '#bbb');
    b.box(0, roof - 0.005, mid + 0.1, 1.2, 0.03, 0.3);
    b.use(paint, '#c9a24a');
    for (const s of [1, -1]) b.cyl(s * (W / 2 + 0.0), g + 0.33, 0.35, 0.11, 0.11, 0.0);
  }
  if (kind === 'pickup' || kind === 'wrecker') {
    b.use(paint, color);
    const z0 = zb - 0.06,
      z1 = -F + 0.04;
    b.use(mat('plank'), '#6a5a48');
    b.box(0, bh - 0.26, (z0 + z1) / 2, W - 0.3, 0.03, z0 - z1 - 0.1);
    b.use(mat(null, { rough: 0.9 }), '#15130f');
    b.box(0, bh + 0.02, (z0 + z1) / 2, W - 0.36, 0.006, z0 - z1 - 0.2);
    if (kind === 'wrecker') {
      b.use(mat('rust', { bump: 0.6 }), '#d8a050');
      for (const s of [1, -1]) {
        b.bar(s * 0.52, bh, -F + 1.9, s * 0.13, bh + 0.95, -F + 0.05, 0.045, 8);
        b.bar(s * 0.52, bh, -F + 0.7, s * 0.2, bh + 0.72, -F + 0.55, 0.035, 8);
      }
      b.bar(-0.2, bh + 0.93, -F + 0.1, 0.2, bh + 0.93, -F + 0.1, 0.05, 8);
      b.push()
        .t(0, bh + 0.2, -F + 1.95)
        .rz(PI / 2);
      b.cyl(0, -0.35, 0, 0.16, 0.16, 0.7, 16);
      b.use(mat(null, { rough: 0.5, metal: 0.6 }), '#6a645a');
      b.cyl(0, -0.28, 0, 0.19, 0.19, 0.03, 16);
      b.cyl(0, 0.25, 0, 0.19, 0.19, 0.03, 16);
      b.pop();
      b.use(mat('metal'), '#8a2f24');
      b.box(0.72, bh, -F + 1.6, 0.4, 0.42, 1.0, { r: 0.02 });
      b.box(-0.72, bh, -F + 1.6, 0.4, 0.42, 1.0, { r: 0.02 });
      b.use(mat(null, { rough: 0.5, metal: 0.5 }), '#4a443a');
      b.tube(
        [
          [0, bh + 0.93, -F + 0.05],
          [0, bh + 0.5, -F - 0.02],
          [0, bh + 0.2, -F - 0.02],
        ],
        0.012,
        5,
      );
      b.tube(
        [
          [0, bh + 0.2, -F - 0.02],
          [0.05, bh + 0.1, -F - 0.02],
          [0, bh + 0.04, -F - 0.02],
          [-0.05, bh + 0.1, -F - 0.02],
        ],
        0.018,
        6,
      );
    }
  }
  // chrome, lamps, seams
  b.use(ch, '#c4c0b6');
  b.box(0, g + 0.05, F + 0.05, W + 0.02, 0.14, 0.12, { r: 0.05 });
  b.box(0, g + 0.05, -F - 0.05, W + 0.02, 0.14, 0.12, { r: 0.05 });
  for (const s of [1, -1]) {
    b.box(s * (W / 2 + 0.002), bh - 0.15, 0.1, 0.012, 0.018, L - 0.9);
    b.box(s * (W / 2 + 0.006), bh - 0.1, mid + 0.16, 0.02, 0.022, 0.13, { r: 0.006 });
    if (kind !== 'pickup' && kind !== 'wrecker' && kind !== 'van') b.box(s * (W / 2 + 0.006), bh - 0.1, mid - 0.78, 0.02, 0.022, 0.13, { r: 0.006 });
    b.box(s * (W / 2 + 0.09), bh + 0.03, zf - 0.32, 0.12, 0.09, 0.05, { r: 0.015 });
  }
  b.use(rub, '#0d0c0b');
  b.box(0, bh - 0.33, F + 0.005, W * 0.56, 0.2, 0.02);
  b.use(ch, '#8f8b82');
  for (let i = 0; i < 6; i++) b.box(0, bh - 0.32 + i * 0.034, F + 0.018, W * 0.56, 0.007, 0.012);
  for (const s of [1, -1]) {
    b.use(ch, '#c4c0b6');
    b.box(s * W * 0.375, bh - 0.345, F + 0.0, 0.3, 0.215, 0.03, { r: 0.01 });
    b.use(o.lit ? glow('#ffefcf', 6) : mat(null, { rough: 0.1, key: 'lens', env: 2 }), o.lit ? '#fff' : '#cfd4d2');
    b.box(s * W * 0.375, bh - 0.32, F + 0.012, 0.24, 0.16, 0.02, { r: 0.01 });
    b.use(o.tail ? glow('#ff2a18', 3) : mat(null, { rough: 0.2, key: 'lensr' }), o.tail ? '#fff' : '#5a0e0a');
    b.box(s * W * 0.38, bh - 0.32, -F - 0.004, 0.32, 0.15, 0.02, { r: 0.01 });
  }
  b.use(rub, '#1a1512');
  for (const s of [1, -1]) {
    for (const z of [zf - 0.12, mid + 0.04, ...(kind === 'pickup' || kind === 'wrecker' || kind === 'van' ? [] : [zb + 0.35])])
      b.box(s * (W / 2 - 0.018), g + 0.1, z, 0.008, bh - g - 0.14, 0.008);
    b.box(s * (W / 2 - 0.1), g - 0.06, 0, 0.1, 0.08, L * 0.62);
  }
  b.use(mat(null, { rough: 0.6 }), '#d8d2c0');
  b.box(0, g + 0.075, -F - 0.116, 0.32, 0.15, 0.006);
  b.use(rub, '#0a0908');
  b.box(0, g - 0.02, 0, W * 0.8, 0.12, L * 0.9);
  const wheels = [
    [W / 2 - 0.13, wr, wf],
    [-(W / 2 - 0.13), wr, wf],
    [W / 2 - 0.13, wr, wb],
    [-(W / 2 - 0.13), wr, wb],
  ];
  const wheel = (q2: Builder) => {
    q2.push().rz(-PI / 2);
    q2.use(rub, '#141312');
    q2.lathe(
      0,
      0,
      0,
      [
        [wr * 0.6, -0.1],
        [wr * 0.92, -0.1],
        [wr, -0.065],
        [wr, 0.065],
        [wr * 0.92, 0.1],
        [wr * 0.6, 0.1],
      ],
      22,
    );
    q2.use(ch, '#b8b4aa');
    q2.lathe(
      0,
      0,
      0,
      [
        [wr * 0.62, 0.075],
        [wr * 0.56, 0.055],
        [wr * 0.4, 0.06],
        [wr * 0.3, 0.1],
        [0.001, 0.11],
      ],
      20,
    );
    q2.pop();
  };
  return { wheels, wheel, L, W, roof, bh, F };
}
export function parkedCar(b: Builder, kind: CarKind, color: string, x: number, y: number, z: number, yaw: number, o: any = {}) {
  b.push().t(x, y, z).ry(yaw);
  const k = carBody(b, kind, color, o);
  for (const w of k.wheels) {
    b.push().t(w[0], w[1], w[2]);
    if (w[0] < 0) b.ry(PI);
    k.wheel(b);
    b.pop();
  }
  b.solid(0, 0, 0, k.W, k.roof * 0.98, k.L + 0.1);
  b.pop();
  return k;
}
/** a late-forties family sedan: fat fenders, a humped roof, a split windscreen. Faces +z. `silt` lays thirty-five years of lake bed on every surface that faces up. */
export function oldCar(b: Builder, color: string, o: { silt?: string; glass?: string } = {}) {
  const paint = mat('metal', { rough: 0.7, bump: 0.5, env: 1.1, key: 'oldpaint' }),
    ch = mat(null, { rough: 0.4, metal: 0.8 }),
    rub = mat(null, { rough: 0.9 }),
    gl = mat(null, { rough: 0.15, metal: 0.2, env: 1.4, key: 'oldglass' });
  // body: a long rounded tub, a narrower bonnet with a crease, a round tail
  b.use(paint, color);
  b.box(0, 0.36, -0.28, 1.36, 0.62, 3.1, { r: 0.2 });
  b.box(0, 0.42, 1.3, 0.94, 0.56, 1.55, { r: 0.21 });
  b.sphere(0, 0.78, 1.3, 0.4, 0.27, 0.86, 18, 10);
  b.sphere(0, 0.68, -1.62, 0.62, 0.34, 0.62, 18, 10);
  b.box(0, 0.98, 1.28, 0.03, 0.09, 1.3, { r: 0.012 });
  // cabin: the hump, then dark glass standing just proud of it
  b.sphere(0, 0.92, -0.42, 0.66, 0.7, 1.24, 24, 14);
  b.use(gl, o.glass || '#0c1412');
  const pane = (a0: number, a1: number, e0: number, e1: number) => {
    for (const s of [1, -1])
      b.surf(
        8,
        5,
        (u, v) => {
          const t = lerp(a0, a1, s > 0 ? u : 1 - u) * s,
            k = lerp(e0, e1, v),
            c = Math.cos(k) * 1.012;
          return [Math.sin(t) * c * 0.66, 0.92 + Math.sin(k) * 0.7 * 1.012, -0.42 + Math.cos(t) * c * 1.24];
        },
        { us: 1 },
      );
  };
  pane(0.05, 0.86, 0.26, 0.74);
  pane(1.06, 1.52, 0.24, 0.72);
  pane(1.62, 2.14, 0.24, 0.7);
  pane(2.74, 3.1, 0.3, 0.64);
  // fenders, running boards, headlamps
  for (const s of [1, -1]) {
    b.use(paint, color);
    b.sphere(s * 0.66, 0.42, 1.36, 0.24, 0.43, 0.7, 18, 12);
    b.sphere(s * 0.66, 0.42, -1.34, 0.23, 0.42, 0.74, 18, 12);
    b.box(s * 0.72, 0.3, 0.02, 0.24, 0.06, 1.6, { r: 0.025 });
    b.sphere(s * 0.6, 0.76, 1.8, 0.13, 0.13, 0.2, 14, 10);
    b.use(ch, '#8f948a');
    b.push()
      .t(s * 0.6, 0.76, 1.93)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.125, 0.115, 0.05, 18);
    b.pop();
    b.use(gl, '#9fb0a8');
    b.sphere(s * 0.6, 0.76, 1.965, 0.098, 0.098, 0.04, 14, 8);
    b.use(ch, '#8f948a');
    b.box(s * 0.69, 0.86, 0.22, 0.03, 0.025, 0.14, { r: 0.008 });
  }
  // grille and bumpers
  b.use(rub, '#0c1210');
  b.box(0, 0.46, 2.05, 0.66, 0.4, 0.04, { r: 0.05 });
  b.use(ch, '#8f948a');
  for (let i = -4; i <= 4; i++) b.box(i * 0.07, 0.48, 2.075, 0.022, 0.37 - Math.abs(i) * 0.018, 0.025, { r: 0.008 });
  for (const k of [1, -1]) {
    b.tube(
      [
        [-0.86, 0.36, k * 1.98],
        [-0.6, 0.36, k * 2.2],
        [0, 0.36, k * 2.26],
        [0.6, 0.36, k * 2.2],
        [0.86, 0.36, k * 1.98],
      ],
      0.055,
      8,
    );
    for (const s of [1, -1]) b.box(s * 0.36, 0.28, k * 2.27, 0.06, 0.24, 0.06, { r: 0.02 });
  }
  // wheels, half sunk
  for (const s of [1, -1])
    for (const z of [1.36, -1.34]) {
      b.push()
        .t(s * 0.74, 0.3, z)
        .rz((s * -PI) / 2);
      b.use(rub, '#141a18');
      b.lathe(
        0,
        0,
        0,
        [
          [0.2, -0.1],
          [0.31, -0.1],
          [0.34, -0.05],
          [0.34, 0.06],
          [0.31, 0.1],
          [0.21, 0.1],
        ],
        22,
      );
      b.use(ch, '#8f948a');
      b.lathe(
        0,
        0,
        0,
        [
          [0.22, 0.09],
          [0.19, 0.075],
          [0.12, 0.12],
          [0.001, 0.14],
        ],
        18,
      );
      b.pop();
    }
  if (o.silt) {
    b.use(mat(null, { rough: 1, key: 'siltcap' }), o.silt);
    b.sphere(0, 1.5, -0.44, 0.46, 0.13, 0.9, 16, 8);
    b.sphere(0.03, 0.98, 1.26, 0.34, 0.1, 0.72, 14, 8);
    b.sphere(0, 0.96, -1.72, 0.44, 0.09, 0.36, 14, 8);
    for (const s of [1, -1]) {
      b.sphere(s * 0.66, 0.81, 1.3, 0.17, 0.06, 0.44, 12, 6);
      b.sphere(s * 0.66, 0.8, -1.34, 0.16, 0.06, 0.48, 12, 6);
    }
    b.col('#66736a');
    for (const s of [1, -1]) {
      b.sphere(s * 0.86, 0, 1.0, 0.4, 0.2, 0.9, 12, 6);
      b.sphere(s * 0.84, 0, -1.2, 0.42, 0.18, 0.9, 12, 6);
    }
  }
}

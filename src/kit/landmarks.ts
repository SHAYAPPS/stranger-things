// The big things you find your way by, and one small one: a church without a bell, a water tower with an opinion, a school, a police station,
// a war memorial with tenants, the old barge dock, the county's plow, a telescope on a post. And Duane.
// Everything stands on the ground at (x, z) and faces +z before it is turned.
import { timber } from './shade';
import * as THREE from 'three';
import type { Builder } from '../gfx/builder';
import type { World, LightDef } from '../core/world';
import { mat } from '../gfx/materials';
import { bench, door_, window_ } from './ext';
import { glowsOf } from './glows';
import { board, cut, fit, F, age, sheetMat, stick, type Cut } from './signs';
import { clockFace, price, small } from './street';
import { lerp, PI, rng, TAU } from '../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
const stone = () => mat('stone');
const dark = () => mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' });
type P2 = [number, number][];

/** Duane, a plastic lawn loon. Origin on the grass under him, beak towards +z. For lawns, roofs, lake beds and wherever else he turns up */
export function loon(b: Builder, x: number, y: number, z: number, yaw = 0, s = 1) {
  b.push().t(x, y, z).ry(yaw).s(s);
  b.use(mat(null, { rough: 0.34, env: 1.3, key: 'loon' }), '#191c20');
  /* one piece of 1962, blown in a mold with a seam down the middle */
  const body = (k: number): P2 => [
    [0.001, -0.26],
    [0.06 * k, -0.25],
    [0.115 * k, -0.17],
    [0.142 * k, -0.04],
    [0.138 * k, 0.08],
    [0.105 * k, 0.17],
    [0.05 * k, 0.215],
    [0.001, 0.225],
  ];
  b.push()
    .t(0, 0.13, 0)
    .rx(PI / 2);
  b.lathe(0, 0, 0, body(1), 14);
  b.pop();
  b.col('#e8e6dc');
  b.push()
    .t(0, 0.115, 0.004)
    .rx(PI / 2);
  b.lathe(0, 0, 0, body(1.012).map(([r, h]) => [r, h * 1.01] as [number, number]), 14); // prettier-ignore
  b.pop();
  b.col('#191c20');
  b.tube(
    [
      [0, 0.2, 0.13],
      [0, 0.28, 0.19],
      [0, 0.36, 0.2],
    ],
    (t) => 0.062 - t * 0.016,
    9,
  );
  b.sphere(0, 0.385, 0.215, 0.052, 0.048, 0.066, 10, 7);
  b.push()
    .t(0, 0.378, 0.27)
    .rx(PI / 2 + 0.06);
  b.cyl(0, 0, 0, 0.017, 0.003, 0.115, 6);
  b.pop();
  /* necklace, checkers, and an eye that has seen things */
  b.col('#e8e6dc');
  for (let i = 0; i < 9; i++) {
    const a = -1.3 + i * 0.325;
    b.box(Math.sin(a) * 0.055, 0.285, 0.185 + Math.cos(a) * 0.052, 0.009, 0.035, 0.009);
  }
  for (const k of [1, -1])
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const a = 0.35 + j * 0.3,
          q = 0.143 - Math.abs(i - 1.4) * 0.007;
        b.box(k * Math.sin(a) * q, 0.13 + Math.cos(a) * q - 0.004, -0.13 + i * 0.062 + (j % 2) * 0.03, 0.018, 0.008, 0.024);
      }
  b.col('#c8281e');
  for (const k of [1, -1]) b.sphere(k * 0.043, 0.397, 0.238, 0.011, 0.011, 0.011, 6, 5);
  b.pop();
}

/** a picture bent round something round: `cut` from angle a0 to a1 (0 = towards +z), radius R, between heights y0 and y1 */
export function wrap(b: Builder, c: Cut, R: number, y0: number, y1: number, a0: number, a1: number, n = 12) {
  b.use(sheetMat(c.page));
  for (let i = 0; i < n; i++) {
    const p = lerp(a0, a1, i / n),
      q = lerp(a0, a1, (i + 1) / n),
      u = lerp(c.u0, c.u1, i / n),
      v = lerp(c.u0, c.u1, (i + 1) / n),
      A = [Math.sin(p) * R, Math.cos(p) * R],
      B = [Math.sin(q) * R, Math.cos(q) * R];
    b.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [u, c.v0, v, c.v0, v, c.v1, u, c.v1]);
  }
}
/** The water tower. The county painted the name; somebody with a wide brush and no fear of heights added the rest */
export function waterTower(w: World, x: number, z: number, yaw: number, H = 21, on = true) {
  const b = w.b,
    G = glowsOf(w),
    y = w.phys.height(x, z),
    R = 4.4;
  b.push().t(x, y, z).ry(yaw);
  const M = iron();
  b.use(M, '#a8b4b0');
  const foot = 4.7,
    top = 3.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      c = ((i + 1) / 6) * TAU,
      p = (t: number, k: number) => [Math.sin(k) * lerp(foot, top, t), t * H, Math.cos(k) * lerp(foot, top, t)];
    const f = p(0, a),
      h = p(1, a);
    b.bar(f[0], -0.6, f[2], h[0], h[1], h[2], 0.17, 7);
    b.use(mat('concrete'), '#a8a498').box(f[0], -0.6, f[2], 0.9, 0.95, 0.9);
    b.use(M, '#a8b4b0');
    for (const t of [0.33, 0.67, 1]) {
      const q = p(t, a),
        s = p(t, c),
        u = p(t - 0.33, a),
        v = p(t - 0.33, c);
      b.bar(q[0], q[1], q[2], s[0], s[1], s[2], 0.07, 5);
      b.bar(u[0], u[1], u[2], s[0], s[1], s[2], 0.022, 4);
      b.bar(v[0], v[1], v[2], q[0], q[1], q[2], 0.022, 4);
    }
    w.phys.cyl(b.world(f[0], 0, f[2]).x, b.world(f[0], 0, f[2]).z, 0.5, y - 1, y + 5);
  }
  b.cyl(0, -0.5, 0, 0.5, 0.42, H + 0.8, 12, { cap: false });
  w.phys.cyl(x, z, 0.6, y - 1, y + 6);
  /* tank, walkway, roof like a hat */
  b.use(M, '#c9d4ce');
  b.lathe(0, H, 0, [[0.4, -0.2], [2.2, 0.1], [3.7, 0.9], [R, 1.9], [R, 6.2]], 28); // prettier-ignore
  b.use(M, '#7a3a30');
  b.lathe(0, H + 6.2, 0, [[R + 0.12, -0.1], [R + 0.12, 0.05], [2.6, 1.05], [0.5, 1.75], [0.001, 1.8]], 28); // prettier-ignore
  b.use(M, '#8a9692');
  b.lathe(0, H + 1.9, 0, [[R, 0], [R + 0.95, 0], [R + 0.95, 0.07], [R, 0.07]], 28); // prettier-ignore
  const rail: number[][] = [];
  for (let i = 0; i <= 28; i++) rail.push([Math.sin((i / 28) * TAU) * (R + 0.9), H + 2.95, Math.cos((i / 28) * TAU) * (R + 0.9)]);
  b.tube(rail, 0.03, 4, false);
  b.tube(rail.map((p) => [p[0], p[1] - 0.45, p[2]]), 0.018, 4, false); // prettier-ignore
  for (let i = 0; i < 28; i += 2) b.bar(rail[i][0], H + 1.95, rail[i][2], rail[i][0], H + 2.95, rail[i][2], 0.022, 4);
  /* the ladder up one leg, starting too high for most people */
  for (const s of [1, -1]) b.bar(s * 0.2, 3.2, foot * 0.98 + 0.1, s * 0.2, H + 2, top + 1.9, 0.025, 4);
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    b.bar(
      -0.2,
      lerp(3.2, H + 2, t),
      lerp(foot * 0.98 + 0.1, top + 1.9, t),
      0.2,
      lerp(3.2, H + 2, t),
      lerp(foot * 0.98 + 0.1, top + 1.9, t),
      0.014,
      3,
    );
  }
  const name = cut('tower', 900, 300, (g, W, h) => {
    g.fillStyle = '#23403e';
    fit(g, 'Marrow', W / 2, 96, W * 0.92, 190, F.cap);
    g.save();
    g.translate(W * 0.53, 246);
    g.rotate(-0.035);
    g.fillStyle = '#c8402c';
    fit(g, 'still here', 0, 0, W * 0.62, 96, F.mk);
    /* it ran */
    const r = rng(8);
    for (let i = 0; i < 9; i++) g.fillRect(r.r(-250, 250), r.r(0, 12), r.r(3, 5), r.r(18, 44));
    g.restore();
  });
  wrap(b, name, R + 0.02, H + 2.5, H + 5.9, -0.95, 0.95, 16);
  wrap(b, name, R + 0.02, H + 2.5, H + 5.9, -0.95 + PI, 0.95 + PI, 16);
  const p = b.world(0, H + 8.25, 0),
    l = w.light(0, H + 8.25, 0, '#ff4a30', 0, 1, { fl: 'pulse', noPool: true, tag: 'tower' });
  l.on = on;
  G.panel(l, b, '#ff4a30', 6, (q) => q.sphere(0, H + 8.25, 0, 0.17, 0.17, 0.17, 8, 6), { off: 0.05 });
  G.halo(l, p, 4.4, '#ff3a24', 0.9);
  b.pop();
  return { light: l, y, top: p };
}

/** a wooden church, 23 m to the weathervane. There is a belfry and there has never been a bell in it: that one is under the lake */
export function church(w: World, x: number, z: number, yaw: number, o: { lit?: boolean; asleep?: boolean } = {}) {
  const b = w.b,
    G = glowsOf(w),
    y = w.phys.height(x, z),
    sid = mat('siding'),
    roof = mat('shingle'),
    white = '#eeeade',
    lit = !!o.lit || !!o.asleep;
  b.push().t(x, y, z).ry(yaw);
  b.use(stone(), '#b0aca0');
  b.box(0, -1.5, -9.2, 9.1, 2.0, 15.6);
  b.box(0, -1.5, 0.2, 4.6, 2.0, 4.6);
  b.use(sid, white);
  b.box(0, 0.5, -9.2, 9, 5.4, 15.4);
  b.prism([[-4.5, 5.9], [4.5, 5.9], [0, 10.7]], -16.9, -1.5); // prettier-ignore
  b.solid(0, -1, -9.2, 9, 9, 15.4);
  b.use(roof, '#4c4a44');
  const sl = Math.hypot(5.1, 5.44),
    an = Math.atan2(4.8, 4.5);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 2.42, 8.22, -9.2)
      .rz(-s * an);
    b.box(0, 0, 0, sl, 0.12, 16.2);
    b.pop();
  }
  /* the tower: square, then an open belfry, then the spire */
  b.use(sid, white);
  b.box(0, 0.5, 0.2, 4.2, 11, 4.2);
  b.solid(0, -1, 0.2, 4.2, 14, 4.2);
  b.use(paint(), '#e0dac8');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 2.08, 0.5, 0.2 + q * 2.08, 0.18, 11, 0.18);
  b.box(0, 11.5, 0.2, 4.7, 0.22, 4.7);
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 1.75, 11.7, 0.2 + q * 1.75, 0.34, 2.9, 0.34);
  /* the beam it should hang from, with the marks of the rope */
  b.use(timber(), '#7a6248').box(0, 13.9, 0.2, 3.4, 0.24, 0.24);
  b.use(iron(), '#4a4038').bar(0, 13.9, 0.2, 0, 13.45, 0.2, 0.03, 5);
  b.use(paint(), '#e0dac8');
  b.box(0, 14.6, 0.2, 4.7, 0.24, 4.7);
  for (const s of [1, -1]) {
    b.box(0, 12.35, 0.2 + s * 1.75, 3.4, 0.09, 0.09);
    b.box(s * 1.75, 12.35, 0.2, 0.09, 0.09, 3.4);
  }
  b.use(roof, '#4c5a54');
  b.push().ry(PI / 4);
  b.cyl(0.141, 14.84, 0.141, 3.2, 0.05, 7.4, 4, { cap: false });
  b.pop();
  b.use(iron(), '#c8a24a');
  b.bar(0, 22.0, 0.2, 0, 23.1, 0.2, 0.035, 5);
  b.sphere(0, 22.35, 0.2, 0.13, 0.13, 0.13, 8, 6);
  /* the vane is a sturgeon. It points at the weather that has just been */
  b.push().t(0, 22.95, 0.2).ry(0.8);
  b.prism([[-0.62, 0.05], [-0.42, 0], [0.3, -0.07], [0.72, 0.01], [0.3, 0.09], [-0.1, 0.13], [-0.42, 0.08], [-0.66, 0.2]], -0.02, 0.02); // prettier-ignore
  b.pop();
  /* pointed windows, three on a side; a round one over the door */
  const light = w.light(0, 3.4, 3.6, '#ffc890', 8, 9, { tag: 'church', pri: 0.6 });
  light.on = !!o.lit;
  const pane = cut('churchpane', 120, 300, (g, W, h) => {
    const r = rng(19),
      cs = ['#e0a040', '#c85a30', '#4a7a8a', '#d8c070', '#7a9a60', '#a04a50'];
    g.fillStyle = '#2a2420';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, 90);
    g.quadraticCurveTo(4, 30, W / 2, 0);
    g.quadraticCurveTo(W - 4, 30, W, 90);
    g.lineTo(W, h);
    g.fill();
    g.save();
    g.clip();
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 4; i++) {
        g.fillStyle = r.pick(cs);
        g.globalAlpha = r.r(0.65, 1);
        g.beginPath();
        const X = i * 30 + (j % 2) * 15 - 8,
          Y = j * 26;
        g.moveTo(X + 14, Y + 1);
        g.lineTo(X + 27, Y + 13);
        g.lineTo(X + 14, Y + 25);
        g.lineTo(X + 1, Y + 13);
        g.fill();
      }
    g.restore();
  });
  const win = (X: number, Y: number, Z: number, a: number, W = 1.15, H = 2.9) => {
    b.push().t(X, Y, Z).ry(a);
    b.use(paint(), '#e0dac8');
    b.box(0, -0.12, 0.02, W + 0.3, 0.12, 0.16);
    for (const s of [1, -1]) b.box(s * (W / 2 + 0.06), 0, 0.01, 0.12, H * 0.72, 0.1);
    for (const s of [1, -1]) b.bar(s * (W / 2 + 0.06), H * 0.7, 0.03, 0, H + 0.06, 0.03, 0.065, 4);
    stick(b, pane, 0, H / 2, 0.02, W, H, '#5a605e');
    if (lit) G.panel(light, b, '#ffffff', 1.5, (q) => q.pic(0, H / 2, 0.026, W, H), { cut: pane });
    b.pop();
  };
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) win(s * 4.5, 1.7, -4.4 - i * 4.6, (s * PI) / 2);
  win(0, 5.6, 2.3, 0, 1.0, 2.6);
  for (const s of [1, -1]) win(s * 2.1, 6.4, 0.2, (s * PI) / 2, 0.8, 2.0);
  /* doors, steps, the board */
  b.use(mat('concrete'), '#b8b4a8');
  for (let i = 0; i < 3; i++) b.box(0, -0.3, 2.55 + (2 - i) * 0.34, 3.2, 0.3 + (i + 1) * 0.17, 0.36);
  {
    const p = b.world(0, 0, 2.95),
      e = b.M.elements;
    w.phys.ramp(p.x, p.z, 3.2, 1.2, y + 0.5, y, Math.atan2(-e[2], e[0]));
  }
  for (const s of [1, -1]) door_(b, s * 0.52, 0.5, 2.33, '#8c2f24', { w: 1.0, h: 2.5, trim: '#e0dac8' });
  b.push().t(3.9, 0, 4.3).ry(0.12);
  b.use(paint(), '#e8e2d0');
  for (const s of [1, -1]) b.box(s * 0.72, 0, 0, 0.09, 1.9, 0.09, { solid: { nocam: true } });
  b.box(0, 0.75, 0, 1.36, 1.05, 0.06);
  const c = cut('bellfund', 260, 200, (g, W, h) => {
    g.fillStyle = '#23303a';
    g.fillRect(0, 0, W, h);
    g.fillStyle = '#f0ead8';
    fit(g, 'First Lutheran and Everybody', W / 2, 22, W * 0.92, 22, F.cap);
    fit(g, 'Sunday 10:00', 84, 62, 140, 26, F.ov, 700);
    fit(g, 'Coffee 10:45', 84, 92, 140, 24, F.ov, 700);
    fit(g, 'Bell fund, since 1951', 84, 134, 150, 18, F.ov, 700);
    fit(g, '$ 214.60', 84, 166, 140, 38, F.mk);
    /* the thermometer */
    g.fillStyle = '#f0ead8';
    g.fillRect(206, 46, 16, 110);
    g.beginPath();
    g.arc(214, 166, 17, 0, 7);
    g.fill();
    g.fillStyle = '#c8342c';
    g.fillRect(210, 146, 8, 14);
    g.beginPath();
    g.arc(214, 166, 12, 0, 7);
    g.fill();
  });
  stick(b, c, 0, 1.27, 0.034, 1.3, 1.0);
  const bd = b.world(0, 1.2, 0.2);
  b.pop();
  const out = { light, door: b.world(0, 0, 4.4), belfry: b.world(0, 12.6, 0.2), board: bd };
  b.pop();
  return out;
}

/** Marrow Consolidated School: brick, two floors, tall windows by the dozen. 38 m wide, 14 deep; the front is z 0 */
export function school(w: World, x: number, z: number, yaw: number, o: { lit?: boolean; asleep?: boolean; day?: string; hm?: number } = {}) {
  const b = w.b,
    y = w.phys.height(x, z),
    W = 38,
    H = 8.4,
    lit = !!o.lit || !!o.asleep,
    r = rng(1951);
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('brick'), '#e0b49c');
  b.box(0, -1, -7, W, H + 1, 14);
  b.solid(0, -1, -7, W, H + 3, 14);
  /* the middle comes forward a little and goes up a little: it is where the clock is */
  b.box(0, -1, 0.35, 8.4, H + 2.1, 1.1);
  b.solid(0, -1, 0.35, 8.4, 10, 1.1);
  const con = mat('concrete');
  b.use(con, '#d0c8b4');
  b.box(0, H - 0.05, -7, W + 0.3, 0.32, 14.3);
  b.box(0, H + 1.05, 0.35, 8.8, 0.28, 1.4);
  b.box(0, 0.75, 0.02, W + 0.1, 0.16, 0.16);
  const l = w.light(0, 3.2, 3.4, '#ffd8a0', 12, 9, { tag: 'school', pri: 0.6 });
  l.on = !!o.lit;
  /* rows of windows, each with four panes; paper pumpkins in the ground floor ones: second grade */
  const pap = (k: number) =>
    cut('schoolpane' + k, 130, 170, (g, a, h) => {
      const q = rng(k * 7 + 3);
      g.fillStyle = k === 3 ? '#8a9498' : '#d8c488';
      g.fillRect(0, 0, a, h);
      g.fillStyle = 'rgba(60,40,20,.25)';
      g.fillRect(0, h * 0.72, a, h * 0.28);
      if (k < 3)
        for (let i = 0; i < 4; i++) {
          const X = 22 + i * 29,
            Y = 60 + q.r(-10, 40);
          g.fillStyle = q.pick(['#d9782a', '#c85a20', '#a83a2c', '#7a5a9a']);
          g.beginPath();
          g.ellipse(X, Y, 13, 11, 0, 0, 7);
          g.fill();
          g.fillStyle = '#2a1c12';
          g.fillRect(X - 6, Y - 4, 4, 4);
          g.fillRect(X + 2, Y - 4, 4, 4);
          g.fillRect(X - 6, Y + 3, 12, 2.5);
        }
      g.fillStyle = 'rgba(236,230,214,.9)';
      g.fillRect(0, 0, a, q.r(16, 60));
    });
  const G = glowsOf(w);
  for (let f = 0; f < 2; f++)
    for (let i = 0; i < 14; i++) {
      const X = -W / 2 + 1.7 + i * ((W - 3.4) / 13);
      if (Math.abs(X) < 4.4) continue;
      const Y = 1.25 + f * 3.6,
        on = r() < 0.3,
        c = pap(f ? 3 : i % 3);
      b.use(paint(), '#e8e2d0');
      b.box(X, Y - 0.1, 0.05, 2.06, 0.1, 0.2);
      b.box(X, Y + 2.2, 0.02, 2.0, 0.14, 0.1);
      for (const k of [-0.95, 0, 0.95]) b.box(X + k, Y, 0.0, 0.08, 2.2, 0.08);
      b.box(X, Y + 1.35, 0.0, 1.9, 0.06, 0.06);
      b.use(dark(), '#1a2226').pic(X, Y + 1.1, 0.008, 1.9, 2.2);
      small(b, () => stick(b, c, X, Y + (f ? 1.72 : 1.1), 0.014, 1.9, f ? 0.96 : 2.2, '#6c7072'));
      if (lit && on) G.panel(l, b, '#ffffff', 1.2, (q) => q.pic(X, Y + 1.1, 0.02, 1.9, 2.2), { cut: c });
    }
  board(b, 0, 7.2, 0.92, 7.6, 0.8, 'Marrow Consolidated', { bg: '#d0c8b4', fg: '#3a3028', frame: null });
  board(b, 0, 4.4, 0.92, 4.6, 0.6, 'Home of the Porcupines', { bg: '#2f5a4a', fg: '#f0e0b0', font: F.mk, frame: '#e8e2d0' });
  /* doors under a flat roof on two thin posts, six steps, a rail polished by corduroy */
  b.use(con, '#c8c0ac');
  for (let i = 0; i < 5; i++) b.box(0, -0.4, 1.4 + (4 - i) * 0.34, 5.6, 0.4 + (i + 1) * 0.13, 0.36);
  b.box(0, -0.4, 1.05, 5.6, 1.05, 0.4);
  {
    const p = b.world(0, 0, 2.05),
      e = b.M.elements;
    w.phys.ramp(p.x, p.z, 5.6, 1.9, y + 0.65, y, Math.atan2(-e[2], e[0]));
  }
  b.use(paint(), '#e8e2d0').box(0, 3.35, 1.8, 5.8, 0.18, 2.0);
  for (const s of [1, -1]) b.cyl(s * 2.6, 0, 2.6, 0.06, 0.06, 3.35, 8, { solid: { nocam: true } });
  for (const s of [-1.2, 0, 1.2]) door_(b, s, 0.65, 0.95, '#2f5a4a', { w: 1.05, h: 2.2, glass: true, lit, trim: '#e8e2d0', by: [w, l] });
  /* the clock, four minutes fast since the move */
  {
    const c = clockFace((o.hm ?? 15.5) + 4 / 60, '#d0c8b4');
    b.use(paint(), '#23302e');
    b.push()
      .t(0, 9.0, 0.86)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.98, 0.98, 0.08, 28);
    b.pop();
    b.use(sheetMat(c.page));
    const disc = (q: Builder) => {
      /* a round piece of a square picture */
      for (let i = 0; i < 24; i++) {
        const [p0, p1] = [(i / 24) * TAU, ((i + 1) / 24) * TAU],
          at = (a: number): [number, number] => [0.5 + Math.sin(a) * 0.46, 0.5 + Math.cos(a) * 0.46],
          [u0, v0] = at(p0),
          [u1, v1] = at(p1),
          P = (u: number, v: number) => [(u - 0.5) * 1.96, 9.0 + (v - 0.5) * 1.96, 0.952];
        q.quad([0, 9.0, 0.952], P(u1, v1), P(u0, v0), [0, 9.0, 0.952], [0.5, 0.5, u1, v1, u0, v0, 0.5, 0.5]);
      }
    };
    b.col('#ffffff');
    for (let i = 0; i < 24; i++) {
      const [p0, p1] = [(i / 24) * TAU, ((i + 1) / 24) * TAU],
        at = (a: number): [number, number] => [c.u0 + (c.u1 - c.u0) * (0.5 + Math.sin(a) * 0.46), c.v0 + (c.v1 - c.v0) * (0.5 + Math.cos(a) * 0.46)],
        P = (a: number) => [Math.sin(a) * 0.9, 9.0 + Math.cos(a) * 0.9, 0.95],
        m = [c.u0 + (c.u1 - c.u0) * 0.5, c.v0 + (c.v1 - c.v0) * 0.5];
      b.quad([0, 9.0, 0.95], P(p1), P(p0), [0, 9.0, 0.95], [m[0], m[1], ...at(p1), ...at(p0), m[0], m[1]]);
    }
    if (lit) G.panel(l, b, '#ffffff', 1.15, disc, { cut: c });
  }
  /* a sign with letters that move. The Q went in 1979 */
  b.push().t(-7.5, 0, 6.2).ry(0.2);
  b.use(stone(), '#b0a898').box(0, 0, 0, 2.6, 0.7, 0.5, { solid: { nocam: true } });
  const T: Record<string, string[]> = {
    mon: ['LANTERN NIGHT FRI', 'BRING A JAR', 'PORCUPINES 6  IRONS 41'],
    wed: ['TOBY MAKI GRADE 4', 'IF YOU SAW HIM CALL', '555-0114'],
    sat: ['WELCOME HOME TOBY', 'NO ONE GETS HOMEWORK', 'UNTIL MONDAY'],
  };
  const D = o.day === 'mon' ? 'mon' : o.day === 'sat' || o.day === 'sun' ? 'sat' : 'wed',
    c = cut('letters' + D, 330, 150, (g, a, h) => {
      g.fillStyle = '#e8e6da';
      g.fillRect(0, 0, a, h);
      g.fillStyle = 'rgba(0,0,0,.2)';
      for (let i = 1; i < 4; i++) g.fillRect(0, i * 37, a, 1.5);
      g.fillStyle = '#1c1f22';
      T[D].forEach((t, i) => fit(g, t, a / 2, 26 + i * 48, a * 0.92, 36, F.ov, 800));
      age(g, a, h, 0.7);
    });
  b.use(iron(), '#3a4a44').box(0, 0.7, 0, 2.5, 1.2, 0.16);
  stick(b, c, 0, 1.3, 0.085, 2.34, 1.06);
  b.pop();
  /* the pole */
  b.use(iron(), '#c8ccc8').cyl(8.2, 0, 6.4, 0.06, 0.04, 9, 8, { solid: true });
  b.use(paint(), '#d8b04a').sphere(8.2, 9.05, 6.4, 0.09, 0.09, 0.09, 8, 6);
  const out = { light: l, door: b.world(0, 0, 4.2), flag: b.world(8.2, 8.8, 6.4), clock: b.world(0, 9, 1), sign: b.world(-7.5, 1.2, 6.8) };
  b.pop();
  return out;
}

/** the police station: one floor, two globes, a door that sticks. 11 m wide, 8 deep; the front is z 0 */
export function police(w: World, x: number, z: number, yaw: number, o: { lit?: boolean; asleep?: boolean } = {}) {
  const b = w.b,
    G = glowsOf(w),
    y = w.phys.height(x, z),
    lit = !!o.lit || !!o.asleep,
    W = 11;
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('brick'), '#c8a890').box(0, -1.2, -4, W, 5, 8);
  b.solid(0, -1.2, -4, W, 6, 8);
  b.use(mat('concrete'), '#d0c8b4');
  b.box(0, 3.7, -4, W + 0.5, 0.26, 8.5);
  b.box(0, 0.62, 0.02, W + 0.08, 0.12, 0.12);
  b.box(0, -0.3, 0.8, 3.2, 0.48, 1.6);
  {
    const p = b.world(0, 0, 1.9),
      e = b.M.elements;
    w.phys.ramp(p.x, p.z, 3.2, 0.7, y + 0.18, y, Math.atan2(-e[2], e[0]));
    b.solid(0, -0.3, 0.8, 3.2, 0.48, 1.6);
  }
  board(b, 0, 3.15, 0.06, 4.6, 0.62, 'Marrow Police', { bg: '#23405a', fg: '#f0ece0', sub: 'and lost property', frame: '#d0c8b4' });
  const l = w.light(0, 2.3, 1.6, '#ffe2b0', 14, 9, { tag: 'police', moths: true });
  l.on = !!o.lit;
  door_(b, 0, 0.18, 0.04, '#23405a', { w: 1.1, h: 2.2, glass: true, lit, by: [w, l] });
  for (const s of [1, -1])
    window_(b, w, s * 3.3, 1.2, 0.03, 2.0, 1.5, { trim: '#e0dac8', lit: lit ? '#c8a86a' : undefined, by: l, pic: 'plain', i: 1.1 });
  const g = cut('globe', 130, 60, (q, a, h) => {
    q.fillStyle = '#fff4d8';
    q.fillRect(0, 0, a, h);
    q.fillStyle = '#23405a';
    fit(q, 'POLICE', a / 2, h / 2 + 2, a * 0.9, 34, F.ov, 800);
  });
  for (const s of [1, -1]) {
    b.use(iron(), '#23302e').cyl(s * 1.25, 0.18, 0.7, 0.05, 0.045, 1.7, 7, { solid: { nocam: true } });
    b.cyl(s * 1.25, 1.86, 0.7, 0.13, 0.13, 0.06, 9);
    b.push().t(s * 1.25, 2.12, 0.7);
    b.use(paint(), '#cfcab8').sphere(0, 0, 0, 0.2, 0.2, 0.2, 12, 8);
    G.panel(l, b, '#fff0cc', 1.5, (q) => q.sphere(0, 0, 0, 0.202, 0.202, 0.202, 12, 8));
    wrap(b, g, 0.206, -0.07, 0.07, -0.7, 0.7, 6);
    G.halo(l, b.world(0, 0, 0), 1.5, '#ffe0a8', 0.7);
    b.pop();
  }
  small(b, () => {
    /* the box where things wait for their owners: four gloves, all left */
    b.use(timber(), '#8a6a48').box(2.2, 0.18, 0.55, 0.7, 0.34, 0.4);
    price(b, 'Lost?|Look.', 2.2, 0.38, 0.755, 0.34, 0.2);
    b.use(paint());
    for (let i = 0; i < 4; i++) b.col(['#a8342c', '#4a6a8a', '#3f6a44', '#c8a028'][i]).box(2.0 + i * 0.13, 0.5, 0.55, 0.09, 0.05, 0.16, { r: 0.02 });
  });
  const out = { light: l, door: b.world(0, 0, 2.9), W, lost: b.world(2.2, 0.7, 0.75) };
  b.pop();
  return out;
}

/** names on stone, a bronze sturgeon nobody ordered, and wasps. Three meters square, the plate looks towards +z */
export function memorial(w: World, x: number, z: number, yaw: number) {
  const b = w.b,
    y = w.phys.height(x, z);
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('concrete'), '#c0baac');
  b.box(0, 0, 0, 3.2, 0.18, 3.2, { solid: true });
  b.box(0, 0.18, 0, 2.3, 0.18, 2.3, { solid: true });
  b.use(stone(), '#b8b6b0').box(0, 0.36, 0, 1.5, 2.3, 0.85, { r: 0.04, solid: true });
  b.use(mat('concrete'), '#cfc9ba').box(0, 2.66, 0, 1.72, 0.18, 1.05, { r: 0.03 });
  const c = cut('memorial', 330, 460, (g, W, h) => {
    const q = g.createLinearGradient(0, 0, W, h);
    q.addColorStop(0, '#6a5638');
    q.addColorStop(0.5, '#8a7248');
    q.addColorStop(1, '#5a4a32');
    g.fillStyle = q;
    g.fillRect(0, 0, W, h);
    g.strokeStyle = '#c0a468';
    g.lineWidth = 7;
    g.strokeRect(9, 9, W - 18, h - 18);
    g.fillStyle = '#ecd8a0';
    fit(g, 'They went from Marrow', W / 2, 42, W * 0.84, 30, F.cap);
    ['1917', 'E. Laine', 'T. Halvorsen', 'J. Pascoe', '1942', 'W. Niemi', 'A. Koski', 'R. Ruiz', 'H. Brandt', '1967', 'D. Kivela'].forEach((t, i) => {
      const yr = /^\d/.test(t);
      g.fillStyle = yr ? '#c8ac6a' : '#ecd8a0';
      fit(g, t, W / 2, 84 + i * 29, W * 0.7, yr ? 21 : 25, F.cp, 700);
    });
    fit(g, 'and the lake went over the rest', W / 2, h - 34, W * 0.8, 20, F.cp, 700);
    age(g, W, h, 0.6);
  });
  stick(b, c, 0, 1.5, 0.432, 1.12, 1.56);
  /* the sturgeon was meant for the fish hatchery */
  const br = mat('metal', { rough: 0.5 });
  b.use(br, '#6a7a5a');
  b.push().t(0, 3.08, 0).rz(0.1);
  b.tube([[-1.0, 0.14, 0], [-0.6, 0.02, 0.06], [-0.1, 0, 0.02], [0.4, 0.05, -0.04], [0.78, 0.12, 0], [1.02, 0.13, 0.02]], (t) => 0.03 + 0.2 * Math.sin(PI * Math.min(1, t * 1.06)) * (1 - 0.3 * t), 10); // prettier-ignore
  b.prism([[-1.0, 0.1], [-1.34, 0.52], [-1.1, 0.14], [-1.3, -0.1]], -0.02, 0.02); // prettier-ignore
  b.prism([[-0.5, 0.18], [-0.66, 0.42], [-0.28, 0.2]], -0.02, 0.02); // prettier-ignore
  for (let i = 0; i < 8; i++) b.box(-0.55 + i * 0.16, 0.17 + 0.03 * Math.sin(i), 0.01, 0.07, 0.07, 0.05);
  b.pop();
  /* under its chin: a paper nest as big as a head */
  b.use(paint(), '#a89c88');
  b.lathe(0.62, 2.7, 0.62, [[0.001, 0.36], [0.1, 0.34], [0.17, 0.24], [0.18, 0.1], [0.12, -0.04], [0.04, -0.1], [0.001, -0.1]], 10); // prettier-ignore
  small(b, () => {
    b.col('#8a7e6a');
    for (let i = 0; i < 4; i++) b.lathe(0.62, 2.7, 0.62, [[0.172 - Math.abs(i - 1.6) * 0.03, 0.29 - i * 0.1], [0.186 - Math.abs(i - 1.6) * 0.03, 0.27 - i * 0.1], [0.172 - Math.abs(i - 1.6) * 0.03, 0.25 - i * 0.1]], 10); // prettier-ignore
    b.col('#1a140e').cyl(0.62, 2.585, 0.62, 0.022, 0.022, 0.012, 7);
    price(b, 'They were here|before Easter.', -0.55, 0.52, 0.45, 0.32, 0.2);
  });
  const out = { nest: b.world(0.62, 2.8, 0.62), front: b.world(0, 0, 2.7), plate: b.world(0, 1.5, 0.45) };
  b.pop();
  /* posts and a chain, four sides, one way in */
  return out;
}

/** the old barge dock: a hundred and twenty meters of timber and iron nobody has needed since 1951. Only ever seen from far away */
export function oreDock(w: World, x: number, z: number, yaw: number, L = 124) {
  const b = w.b,
    c = b.cast,
    ch = b.chunk;
  b.cast = false;
  b.chunk = 0;
  b.push().t(x, -3, z).ry(yaw);
  b.use(timber(), '#443e38');
  const n = Math.round(L / 6);
  for (let i = 0; i <= n; i++) {
    const X = -L / 2 + (i * L) / n;
    for (const s of [1, -1]) {
      b.bar(X, 0, s * 5.2, X, 15, s * 3.4, 0.34, 4);
      if (i < n) b.bar(X, 4, s * 4.8, X + L / n, 11, s * 3.9, 0.12, 3);
    }
    b.box(X, 7, 0, 0.34, 0.4, 9);
    if (i % 2) b.box(X, 3, 0, 0.3, 0.34, 10);
  }
  b.box(0, 15, 0, L, 1.1, 7.6);
  b.box(0, 19.2, 0, L * 0.985, 0.7, 4.6);
  for (let i = 0; i < n; i++) {
    const X = -L / 2 + ((i + 0.5) * L) / n;
    /* the chutes, all up but two */
    const dn = i === 5 || i === 13;
    for (const s of [1, -1]) {
      b.box(X, 16.1, s * 2.4, L / n - 0.7, 3.1, 0.3);
      if (dn) b.bar(X, 15.6, s * 3.8, X, 8.4, s * 9, 0.42, 4);
      else b.bar(X, 15.6, s * 3.9, X, 22.6, s * 4.9, 0.36, 4);
    }
  }
  b.use(iron(), '#5a3a30');
  b.box(-L * 0.18, 19.9, 0, 5, 3.4, 4);
  b.box(L * 0.31, 19.9, 0, 3.4, 2.4, 3);
  b.bar(-L * 0.18, 23, 0, -L * 0.18 - 4, 30, 0, 0.12, 4);
  b.pop();
  b.cast = c;
  b.chunk = ch;
}

/** a coin telescope. `head` turns: rotation.y is where it looks, rotation.x up and down */
export function telescope(w: World, x: number, y: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(iron(), '#5a6a72');
  b.cyl(0, 0, 0, 0.24, 0.2, 0.09, 10);
  b.cyl(0, 0.09, 0, 0.075, 0.06, 0.99, 10, { solid: { nocam: true } });
  b.use(paint(), '#c8d0cc').cyl(0, 0.62, 0, 0.1, 0.1, 0.2, 10);
  b.pop();
  const B = b.constructor as new () => Builder,
    q = new B(),
    g = new THREE.Group();
  q.use(paint(), '#9fb0b0');
  q.push().rx(PI / 2);
  q.lathe(0, 0, 0, [[0.001, -0.3], [0.075, -0.3], [0.085, -0.26], [0.105, -0.1], [0.15, 0.04], [0.16, 0.2], [0.15, 0.34], [0.12, 0.35], [0.12, 0.3], [0.001, 0.3]], 12); // prettier-ignore
  q.pop();
  q.box(0, -0.2, -0.02, 0.17, 0.16, 0.17, { r: 0.03 });
  q.col('#22282a');
  for (const s of [1, -1]) {
    q.push()
      .t(s * 0.032, 0.02, -0.3)
      .rx(-PI / 2);
    q.cyl(0, 0, 0, 0.024, 0.02, 0.045, 8);
    q.pop();
  }
  q.use(iron(), '#c9a85a').box(0.09, -0.14, -0.02, 0.012, 0.05, 0.03);
  for (const s of [1, -1]) {
    q.push()
      .t(s * 0.12, -0.08, 0)
      .rz(PI / 2);
    q.cyl(0, -0.09, 0, 0.016, 0.016, 0.18, 6);
    q.pop();
  }
  small(q, () => price(q, '10¢|three minutes', 0, -0.13, 0.068, 0.15, 0.09));
  q.build(g);
  g.position.copy(b.world(x, y + 1.32, z));
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  w.scene.add(g);
  return { head: g, eye: b.world(x, y + 1.34, z) };
}

/** the county's plow, blade first. Its lamp has a name of its own in the last night */
export function plow(w: World, x: number, z: number, yaw: number) {
  const b = w.b,
    G = glowsOf(w),
    y = w.phys.height(x, z),
    car = mat('metal', { rough: 0.62, bump: 0.4, env: 1.4, key: 'carpaint' }),
    rub = mat(null, { rough: 0.85 });
  b.push().t(x, y, z).ry(yaw);
  b.use(car, '#d8842a');
  b.box(0, 0.95, 1.35, 1.9, 0.85, 1.9, { r: 0.09 });
  b.box(0, 0.95, 0.0, 2.2, 1.6, 1.3, { r: 0.07 });
  b.box(0, 2.5, 0.05, 2.26, 0.13, 1.5, { r: 0.04 });
  b.use(mat('rust'), '#c88a50').box(0, 1.0, -2.3, 2.4, 1.15, 3.2, { r: 0.04 });
  b.use(mat('dirt'), '#a89a84').box(0, 1.95, -2.3, 2.1, 0.34, 2.9, { r: 0.1 });
  b.use(iron(), '#3a3f3e').box(0, 0.62, -0.7, 1.1, 0.34, 6.6);
  b.use(dark(), '#141c20');
  b.pic(0, 2.02, 0.66, 1.9, 0.72);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 1.11, 2.0, 0.02)
      .ry((s * PI) / 2);
    b.pic(0, 0, 0, 0.9, 0.66);
    b.pop();
  }
  b.use(rub, '#1a1c1c');
  for (const [X, Z] of [
    [0.95, 1.5],
    [-0.95, 1.5],
    [0.95, -1.7],
    [-0.95, -1.7],
    [0.95, -2.95],
    [-0.95, -2.95],
  ] as P2) {
    b.push()
      .t(X, 0.52, Z)
      .rz(PI / 2);
    b.cyl(0, -0.17, 0, 0.52, 0.52, 0.34, 14);
    b.col('#c8882e').cyl(0, -0.18, 0, 0.24, 0.24, 0.36, 9);
    b.col('#1a1c1c');
    b.pop();
  }
  /* the blade: taller than Toby, swung to the right */
  b.push().t(0, 0.05, 3.25).ry(0.22);
  b.use(car, '#c87a26');
  b.surf(10, 5, (u, v) => {
    const X = (u - 0.5) * 3.7;
    return [X, v * 1.36, 0.4 * Math.sin(v * PI * 0.9) * -1 + 0.34 * v * v];
  });
  b.surf(10, 5, (u, v) => [(u - 0.5) * 3.7, v * 1.36, 0.4 * Math.sin(v * PI * 0.9) * -1 + 0.34 * v * v - 0.03], { flip: true });
  b.use(iron(), '#8a8f8c').box(0, -0.02, 0.0, 3.72, 0.16, 0.06);
  b.use(paint(), '#e8c23a');
  for (const s of [1, -1]) b.bar(s * 1.8, 0.1, 0.1, s * 1.8, 2.1, 0.0, 0.022, 5);
  b.pop();
  b.use(iron(), '#4a504e');
  for (const s of [1, -1]) b.bar(s * 0.5, 0.7, 2.2, s * 0.6, 0.5, 3.1, 0.07, 6);
  const name = cut('windrow', 240, 60, (g, a, h) => {
    g.fillStyle = '#1c1a16';
    fit(g, 'Windrow', a / 2, h / 2, a * 0.9, 50, F.mk);
  });
  for (const s of [1, -1]) {
    b.push()
      .t(s * 1.112, 1.36, -0.0)
      .ry((s * PI) / 2);
    stick(b, name, 0, 0, 0.002, 0.9, 0.225);
    b.pop();
  }
  b.use(iron(), '#2a2e2c').cyl(0, 2.63, 0.05, 0.12, 0.12, 0.05, 9);
  const l = w.light(0, 3.0, 0.05, '#ffb040', 13, 9, { tag: 'plow', fl: 'pulse', moths: true });
  l.on = false;
  const p = b.world(0, 2.77, 0.05);
  G.bulbs.set(l, p);
  G.panel(l, b, '#ffb040', 5, (q) => q.cyl(0, 2.68, 0.05, 0.1, 0.09, 0.17, 10), { off: 0.12 });
  G.halo(l, p, 2.6, '#ffa030', 0.9);
  G.pool(l, [0, 0.06, 0.4], 7, '#ff9a30', 0.18);
  b.solid(0, 0, -0.6, 2.4, 3, 7.4);
  const out = { light: l, cab: b.world(0, 2, 0) };
  b.pop();
  return out;
}
void bench;
export type Landmark = { light: LightDef };

/** two floors, a ramp, a bell for the night. Upstairs is where they keep you. 15 m wide, 9 deep; the front is z 0. `up` is the light upstairs */
export function clinic(w: World, x: number, z: number, yaw: number, o: { lit?: boolean; asleep?: boolean } = {}) {
  const b = w.b,
    G = glowsOf(w),
    y = w.phys.height(x, z),
    lit = !!o.lit || !!o.asleep,
    W = 15,
    H = 7;
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('brick'), '#d8c0a4').box(0, -1.4, -4.5, W, 5, 9);
  b.use(mat('siding'), '#e6dfcc').box(0, 3.6, -4.5, W - 0.04, H - 3.6, 8.96);
  b.solid(0, -1.4, -4.5, W, H + 2, 9);
  b.use(mat('concrete'), '#d0c8b4');
  b.box(0, 3.5, -4.5, W + 0.2, 0.16, 9.2);
  b.box(0, H - 0.04, -4.5, W + 0.6, 0.26, 9.6);
  b.box(0, 0.7, 0.02, W + 0.06, 0.12, 0.1);
  /* the ramp goes the long way round, because Dr. Lahti had a sister in a chair */
  b.box(-3.6, -0.4, 1.0, 5.2, 0.56, 1.7);
  b.box(0.4, -0.4, 1.0, 2.8, 0.72, 1.9);
  b.solid(0.4, -0.4, 1.0, 2.8, 0.72, 1.9);
  {
    const p = b.world(-3.6, 0, 1.0),
      e = b.M.elements,
      a = Math.atan2(-e[2], e[0]);
    w.phys.ramp(p.x, p.z, 1.7, 5.2, y, y + 0.32, a + PI / 2);
    const q = b.world(0.4, 0, 2.2);
    w.phys.ramp(q.x, q.z, 2.8, 0.7, y + 0.32, y, a);
  }
  b.use(iron(), '#8a908c');
  b.tube([[-6.1, 0.9, 1.85], [-1.0, 1.24, 1.85], [-1.0, 1.24, 1.9]], 0.022, 5); // prettier-ignore
  for (const [q, h] of [[-6.1, 0.9], [-3.6, 1.07], [-1.05, 1.24]]) b.cyl(q, 0, 1.85, 0.02, 0.02, h, 5); // prettier-ignore
  const l = w.light(0.4, 2.7, 1.4, '#eef2e0', 12, 8, { tag: 'clinic', moths: true, fl: 'tube' }),
    up = w.light(-1.5, 5.2, 1.6, '#ffe2b0', 16, 11, { tag: 'clinic', noPool: true });
  l.on = !!o.lit;
  up.on = !!o.lit;
  b.use(paint(), '#e8e2d0').box(0.4, 2.86, 0.95, 3.2, 0.14, 1.9);
  G.panel(l, b, '#f4f6e8', 2.2, (q) => q.box(0.4, 2.83, 1.0, 1.1, 0.03, 0.16), { off: 0.3 });
  door_(b, 0.4, 0.32, 0.04, '#4a6a72', { w: 1.3, h: 2.2, glass: true, lit, by: [w, l] });
  for (const q of [-5.4, -2.9, 3.4, 5.8])
    window_(b, w, q, 1.15, 0.03, 1.5, 1.4, { trim: '#e8e2d0', lit: lit && q > 0 ? '#b8b48c' : undefined, by: l, pic: 'plain', i: 0.8 });
  /* six beds and a chair. Mrs. Dunn has the night */
  for (let i = 0; i < 6; i++)
    window_(b, w, -6 + i * 2.4, 4.35, 0.03, 1.15, 1.5, {
      trim: '#d8d2c0',
      lit: lit ? '#ffcf8a' : undefined,
      by: up,
      pic: i === 3 ? 'lamp' : 'curtain',
      i: 1.25,
    });
  board(b, 0.4, 3.24, 1.93, 3.1, 0.52, 'Marrow Clinic', { bg: '#e8ecdf', fg: '#2f5a62', font: F.cap, frame: '#2f5a62' });
  small(b, () => {
    price(b, 'Day bell|Night bell|(same bell)', 1.42, 1.62, 0.06, 0.34, 0.26);
    b.use(iron(), '#c8a24a').sphere(1.42, 1.3, 0.05, 0.03, 0.03, 0.02, 7, 5);
  });
  const out = { light: l, up, door: b.world(0.4, 0, 2.9), top: b.world(0, 5.1, 0.2) };
  b.pop();
  return out;
}
/** the screen of a drive-in: 17 meters of white boards on telegraph poles, one of them gone since the wind of '83. The picture looks towards +z. Dark until `light.on` */
export function driveScreen(w: World, x: number, z: number, yaw: number) {
  const b = w.b,
    G = glowsOf(w),
    y = w.phys.height(x, z),
    W = 17,
    H = 8.6,
    y0 = 3.6;
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), '#6a5a48');
  for (let i = 0; i < 6; i++) {
    const q = -W / 2 + 0.4 + (i * (W - 0.8)) / 5;
    b.cyl(q, -0.5, -0.5, 0.2, 0.15, y0 + H + 0.6, 7, { solid: true });
    b.bar(q, 0, -5.4, q, y0 + H * 0.72, -0.6, 0.11, 6);
  }
  for (const q of [y0 + 0.4, y0 + H / 2, y0 + H - 0.4]) b.box(0, q, -0.3, W, 0.2, 0.2);
  b.use(paint());
  const nx = 8,
    ny = 5,
    r = rng(1949),
    on: [number, number, number, number][] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      if (i === 2 && j === 4) continue;
      const pw = W / nx,
        ph = H / ny,
        X = -W / 2 + (i + 0.5) * pw,
        Y = y0 + j * ph;
      const k = r.r(0.82, 1);
      b.col(new THREE.Color('#d8d6cc').multiplyScalar(k)).box(X, Y + 0.01, -0.14, pw - 0.03, ph - 0.03, 0.05);
      on.push([X, Y + ph / 2, pw - 0.05, ph - 0.05]);
    }
  b.use(paint(), '#1c2226');
  b.box(0, y0 - 0.32, -0.14, W + 0.5, 0.3, 0.1);
  b.box(0, y0 + H, -0.14, W + 0.5, 0.3, 0.1);
  for (const s of [1, -1]) b.box(s * (W / 2 + 0.12), y0 - 0.3, -0.14, 0.26, H + 0.6, 0.1);
  const l = w.light(0, y0 + H / 2, 7, '#f0f2ff', 60, 30, { tag: 'screen', noPool: true, fl: 'tv' });
  l.on = false;
  G.panel(
    l,
    b,
    '#f4f2ff',
    3.4,
    (q) => {
      for (const [X, Y, a, h] of on) q.pic(X, Y, -0.085, a, h, 0, 0, 1, 1);
    },
    {},
  );
  G.halo(l, [0, y0 + H / 2, 1.6], 30, '#c8d4ff', 0.5);
  const out = { light: l, mid: b.world(0, y0 + H / 2, 0) };
  b.pop();
  return out;
}

// What a town hall keeps because nobody can throw it away: two voting booths, a cow, three mayors, a seal with a mistake in it, and the parking meter.
import * as THREE from 'three';
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { glow } from '../../gfx/materials';
import { paint } from '../../kit/signs';
import { A } from '../../core/audio';
import { PI, rng, TAU, V } from '../../core/util';
import { chromeM, clothM, darkM, metalM, mover, paintM, paneM, part, woodM, type Paper } from '../works/kit';
import type { ArchiveV } from './paper';
/** the wall with the street behind it */
const X = 7.115;
/** a round picture: the middle of a square sheet */
function round(b: Builder, P: Paper, n: string, R: number, z: number) {
  const u = P.at[n].u,
    c = b.cast;
  b.cast = false;
  b.use(P.m, '#ffffff');
  const at = (s: number, k: number) => b.v(s * R, k * R, z, 0, 0, 1, u[0] + (u[2] - u[0]) * (0.5 + s / 2), u[1] + (u[3] - u[1]) * (0.5 + k / 2)),
    m = at(0, 0);
  let p = -1;
  for (let i = 0; i <= 32; i++) {
    const q = at(Math.sin((i / 32) * TAU), Math.cos((i / 32) * TAU));
    if (i) b.tri(m, q, p);
    p = q;
  }
  b.cast = c;
}
export function kept(w: World, v: ArchiveV, P: Paper) {
  const b = w.b,
    O = w.obj;
  booths(w, P);
  /* ---- three mayors. No wall wants them */
  b.push()
    .t(X - 0.02, 0, 3.02)
    .ry(-PI / 2);
  const frame = (x: number, z: number, W: number, Hh: number, rz: number, pic?: string, over = false) => {
    b.push()
      .t(x, Hh / 2 + 0.012 + Math.abs(rz) * W * 0.5, z)
      .rx(-0.17)
      .rz(rz + (over ? PI : 0));
    b.use(woodM(), '#5a3a22');
    b.box(0, -Hh / 2 + 0.03, -0.006, W - 0.06, Hh - 0.06, 0.012);
    b.use(chromeM(), '#a8843c');
    for (const s of [1, -1]) {
      b.box(s * (W / 2 - 0.035), -Hh / 2, 0.008, 0.07, Hh, 0.036, { r: 0.01 });
      b.box(0, s * (Hh / 2 - 0.035) - 0.035, 0.008, W, 0.07, 0.036, { r: 0.01 });
    }
    if (pic) P.pic(b, pic, 0, 0, 0.0035, W - 0.13, { h: Hh - 0.13 });
    b.pop();
  };
  frame(0.08, 0.1, 0.66, 0.84, 0);
  frame(-0.12, 0.17, 0.62, 0.8, 0.03);
  frame(-0.3, 0.25, 0.66, 0.84, 0, 'mayor');
  frame(0.52, 0.12, 0.56, 0.7, -0.02, 'mayor2', true);
  P.pic(b, 'mayors', 0.02, 1.12, 0.004, 0.3, { rz: -0.03, curl: 0.012 });
  b.pop();
  O.mayors = V(6.8, 0.55, 3.05);
  /* ---- the one parking meter this town ever had, dressed for winter */
  b.push()
    .t(6.72, 0, 4.18)
    .ry(-PI / 2 - 0.35);
  b.use(metalM(), '#8a8a80');
  b.cyl(0, 0, 0, 0.15, 0.15, 0.2, 18, { cap: false });
  b.col('#a8a498');
  b.cyl(0, 0.17, 0, 0.145, 0.145, 0.01, 18);
  b.use(metalM(), '#5f6a6a');
  b.cyl(0, 0.17, 0, 0.028, 0.026, 0.86, 10);
  b.use(paintM(), '#6a7a7c');
  b.box(0, 1.02, 0, 0.15, 0.2, 0.1, { r: 0.022 });
  b.cyl(0, 0.99, 0, 0.05, 0.062, 0.04, 14);
  b.push()
    .t(0, 1.215, -0.05)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.075, 0.075, 0.1, 20);
  b.pop();
  P.pic(b, 'expired', 0, 1.232, 0.0512, 0.094);
  b.use(paneM(), '#c8dcd8');
  b.cast = false;
  b.push()
    .t(0, 1.215, 0.052)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.068, 0.06, 0.012, 18);
  b.pop();
  b.cast = true;
  b.use(chromeM(), '#c8c4b4');
  b.box(0, 1.1, 0.052, 0.03, 0.05, 0.006, { r: 0.002 });
  b.use(darkM(), '#14120f');
  b.box(0, 1.108, 0.0555, 0.004, 0.032, 0.002);
  b.use(chromeM(), '#c8c4b4');
  b.push()
    .t(0.055, 1.1, 0.05)
    .rx(PI / 2);
  b.cyl(0, 0, 0, 0.014, 0.012, 0.03, 10);
  b.pop();
  /* somebody's mother-in-law had wool left over */
  const wool = ['#b03a2c', '#e8dcc0', '#2f5a6a', '#e8dcc0', '#b03a2c'];
  for (let i = 0; i < 5; i++) {
    b.use(clothM(), wool[i]);
    b.surf(
      20,
      1,
      (u, q) => {
        const t = (i + q) / 5,
          r = 0.088 * Math.cos(t * 1.42) + 0.004 * Math.sin(u * TAU * 10);
        return [Math.sin(u * TAU) * r * 1.02, 1.252 + 0.085 * Math.sin(t * 1.5), Math.cos(u * TAU) * r * 0.82];
      },
      { closed: true },
    );
  }
  b.use(clothM(), '#e8dcc0');
  b.sphere(0, 1.352, 0, 0.026, 0.024, 0.026, 9, 6);
  b.use(clothM(), '#e0d8c0');
  b.bar(0.03, 0.98, 0.04, 0.07, 0.84, 0.07, 0.0016, 4);
  P.pic(b, 'meter', 0.09, 0.79, 0.075, 0.15, { rz: -0.09 });
  b.solid(0, 0, 0, 0.26, 1.2, 0.26, { nocam: true });
  O.meter = b.world(0, 1.15, 0.1);
  b.pop();
  /* ---- the seal of the town. Look at it again */
  b.push().t(2.42, 1.62, 5.112).ry(PI).rz(0.035);
  b.use(woodM(), '#6a4426');
  b.push().rx(PI / 2);
  b.cyl(0, 0, 0, 0.47, 0.46, 0.035, 32);
  b.pop();
  round(b, P, 'seal', 0.44, 0.0365);
  b.pop();
  O.seal = V(2.42, 1.62, 5.05);
  pavement(w, v);
}
// ---------------------------------------------------------------- two booths with curtains. In one of them somebody is still thinking
function booths(w: World, P: Paper) {
  const b = w.b,
    O = w.obj,
    W = 0.88,
    D = 0.82,
    H = 1.96,
    Z = [0.33, 1.23];
  Z.forEach((z, i) => {
    b.push()
      .t(X - 0.01, 0, z)
      .ry(-PI / 2);
    for (const sx of [1, -1])
      for (const q of [0.03, D - 0.03]) {
        b.use(woodM(), '#8a6438');
        b.box((sx * (W - 0.045)) / 2, 0, q, 0.045, H, 0.045);
      }
    for (const y of [H - 0.05, 0.98]) {
      b.box(0, y, 0.03, W - 0.09, 0.05, 0.03);
      if (y > 1) b.box(0, y, D - 0.03, W - 0.09, 0.05, 0.035);
      for (const sx of [1, -1]) b.box((sx * (W - 0.045)) / 2, y, D / 2, 0.03, 0.05, D - 0.1);
    }
    /* the sides: thin boards the green of all public things */
    b.use(paintM(), '#5f7468');
    for (const sx of [1, -1]) b.box(sx * (W / 2 - 0.022), 0.28, D / 2, 0.012, H - 0.34, D - 0.09);
    b.box(0, 0.28, 0.014, W - 0.09, H - 0.34, 0.01);
    /* a shelf to lean on, a pencil that cannot leave */
    b.use(woodM(), '#a8784a');
    b.box(0, 0.96, 0.19, W - 0.09, 0.024, 0.32);
    b.use(clothM(), '#d8d0b8');
    b.tube(
      [
        [0.28, 1.3, 0.03],
        [0.3, 1.12, 0.07],
        [0.24, 1.0, 0.14],
        [0.16, 0.99, 0.2],
      ],
      0.0022,
      4,
    );
    b.use(paintM(), '#c89a2c');
    b.push()
      .t(0.16, 0.988, 0.2)
      .ry(0.9)
      .rz(PI / 2);
    b.cyl(0, 0, 0, 0.0035, 0.0035, 0.1, 6);
    b.pop();
    P.pic(b, 'instr', -0.16, 1.42, 0.022, 0.2, { rz: i ? 0.03 : -0.02, curl: 0.01 });
    b.use(chromeM(), '#a8a090');
    b.bar(-W / 2 + 0.03, 1.83, D + 0.005, W / 2 - 0.03, 1.83, D + 0.005, 0.009, 7);
    /* solid at the back and on both sides, so one can stand in it */
    b.solid(0, 0, 0.03, W, H, 0.08, { nocam: true });
    for (const sx of [1, -1]) b.solid(sx * (W / 2 - 0.02), 0, D / 2, 0.05, H, D, { nocam: true });
    b.pop();
  });
  /* the curtains. k: 0 drawn, 1 pulled back */
  const curtain = (z: number) => {
    const g = part(
      w,
      X - 0.01 - D - 0.008,
      0,
      z - W / 2 + 0.05,
      (q) => {
        const n = 13,
          s = (W - 0.1) / n;
        for (let i = 0; i < n; i++) {
          q.use(clothM(), ['#b8402c', '#efe4cc', '#2f4f74', '#efe4cc'][i % 4]);
          q.surf(
            3,
            4,
            (u, t) => {
              const x = (i + u) * s,
                f = Math.sin((x / (W - 0.1)) * TAU * 5.5);
              return [x, 1.82 - t * 1.24, 0.028 * f * (0.55 + 0.6 * t)];
            },
            { flip: true },
          );
          q.surf(
            3,
            4,
            (u, t) => {
              const x = (i + u) * s,
                f = Math.sin((x / (W - 0.1)) * TAU * 5.5);
              return [x, 1.82 - t * 1.24, 0.028 * f * (0.55 + 0.6 * t) - 0.004];
            },
            {},
          );
        }
        q.use(chromeM(), '#c8c0a8');
        for (let i = 0; i < 7; i++) q.cyl(((W - 0.1) / 6) * i, 1.82, 0, 0.013, 0.013, 0.024, 8);
      },
      true,
    );
    g.rotation.y = -PI / 2;
    return mover(w, (k) => (g.scale.x = 1 - 0.76 * k), { v: 6, snd: () => A.sfx('curtain', { v: 0.45, p: V(6.25, 1.5, z) }) });
  };
  O.booth = curtain(Z[0]);
  O.booth2 = curtain(Z[1]);
  O.booth2.snap(0.55);
  O.boothAt = V(6.2, 1.35, Z[0]);
  w.hide(6.45, Z[1], -PI / 2, false, { kind: 'in', p: V(5.95, 0, Z[1]), eye: V(6.62, 1.24, Z[1]), box: O.booth2, slit: 0.06 } as any);
  cow(w, Z[0]);
  /* the way there */
  b.push()
    .t(6.12, 0, 2.22)
    .ry(-PI / 2 - 0.5);
  for (const s of [1, -1]) {
    b.push()
      .t(0, 0, s * 0.16)
      .rx(-s * 0.2);
    b.use(woodM(), '#a8845a');
    b.box(0, 0.06, 0, 0.5, 0.76, 0.016, { r: 0.003 });
    for (const x of [-0.2, 0.2]) b.box(x, 0, 0, 0.05, 0.86, 0.02);
    if (s > 0) P.pic(b, 'vote', 0, 0.44, 0.0105, 0.46, { h: 0.7 });
    b.pop();
  }
  b.solid(0, 0, 0, 0.46, 0.8, 0.32, { nocam: true });
  b.pop();
}
/** from the Christmas play. It has stood in there since the election of 1980 */
function cow(w: World, z: number) {
  const b = w.b;
  b.push()
    .t(X - 0.34, 0, z)
    .ry(-PI / 2);
  b.use(paintM(), '#f0ead8');
  b.prism(
    [
      [-0.21, 0.42],
      [0.21, 0.42],
      [0.29, 0.62],
      [0.21, 0.98],
      [0.12, 1.06],
      [-0.12, 1.06],
      [-0.21, 0.98],
      [-0.29, 0.62],
    ],
    -0.012,
    0.0,
  );
  /* two feet, which is all one sees of her from outside */
  for (const s of [1, -1]) {
    b.use(paintM(), '#f0ead8');
    b.box(s * 0.13, 0.13, -0.006, 0.11, 0.34, 0.012);
    b.box(s * 0.13, 0.13, -0.004, 0.135, 0.07, 0.014);
    b.use(darkM(), '#2a221c');
    b.prism(
      [
        [s * 0.13 - 0.075, 0.045],
        [s * 0.13 + 0.075, 0.045],
        [s * 0.13 + 0.062, 0.14],
        [s * 0.13 - 0.062, 0.14],
      ],
      -0.014,
      0.006,
    );
    b.use(paintM(), '#7a4a30');
    if (s > 0) b.sphere(0.13, 0.3, 0.0, 0.04, 0.05, 0.002, 10, 6);
  }
  /* the head stands a hand in front of the rest */
  b.prism(
    [
      [-0.115, 0.76],
      [0.115, 0.76],
      [0.145, 0.88],
      [0.125, 1.04],
      [0.165, 1.24],
      [0.1, 1.34],
      [-0.1, 1.34],
      [-0.165, 1.24],
      [-0.125, 1.04],
      [-0.145, 0.88],
    ],
    0.06,
    0.075,
  );
  b.use(paintM(), '#7a4a30');
  b.prism(
    [
      [0.02, 1.06],
      [0.128, 1.05],
      [0.166, 1.24],
      [0.1, 1.34],
      [0.0, 1.3],
    ],
    0.0752,
    0.0775,
  );
  b.prism(
    [
      [-0.28, 0.5],
      [-0.08, 0.42],
      [-0.05, 0.7],
      [-0.2, 0.86],
      [-0.26, 0.72],
    ],
    0.0002,
    0.003,
  );
  for (const s of [1, -1]) {
    /* ears and horns */
    b.use(paintM(), s > 0 ? '#7a4a30' : '#f0ead8');
    b.push()
      .t(s * 0.16, 1.24, 0.062)
      .rz(s * -0.25);
    b.sphere(s * 0.075, 0, 0, 0.085, 0.036, 0.01, 12, 6);
    b.pop();
    b.use(paintM(), '#c8b88a');
    b.tube(
      [
        [s * 0.07, 1.32, 0.068],
        [s * 0.12, 1.39, 0.068],
        [s * 0.11, 1.46, 0.068],
      ],
      (t) => 0.017 - 0.012 * t,
      7,
    );
    b.use(paintM(), '#f8f4e8');
    b.sphere(s * 0.075, 1.17, 0.078, 0.034, 0.038, 0.012, 12, 8);
    b.use(darkM(), '#14120f');
    b.sphere(s * 0.068, 1.163, 0.088, 0.017, 0.021, 0.008, 10, 7);
    /* she was painted by somebody who had time for lashes */
    for (let i = 0; i < 3; i++) b.bar(s * (0.062 + i * 0.016), 1.205, 0.084, s * (0.066 + i * 0.022), 1.232 - i * 0.004, 0.084, 0.0024, 4);
  }
  b.use(paintM(), '#d89a8a');
  b.sphere(0, 0.85, 0.072, 0.115, 0.075, 0.022, 14, 8);
  b.use(darkM(), '#4a2a24');
  for (const s of [1, -1]) b.sphere(s * 0.045, 0.865, 0.092, 0.013, 0.017, 0.006, 8, 6);
  b.tube(
    [
      [-0.05, 0.815, 0.09],
      [0, 0.803, 0.094],
      [0.05, 0.815, 0.09],
    ],
    0.004,
    5,
  );
  /* and a bell */
  b.use(clothM(), '#a83a2c');
  b.box(0, 0.7, 0.012, 0.42, 0.045, 0.02, { r: 0.006 });
  b.use(chromeM(), '#c89a3c');
  b.push().t(0, 0.62, 0.05);
  b.box(0, 0, 0, 0.09, 0.085, 0.06, { r: 0.016 });
  b.box(0, 0.085, 0, 0.045, 0.018, 0.02, { r: 0.004 });
  b.pop();
  b.use(woodM(), '#8a6438');
  b.box(0, 0, 0.02, 0.5, 0.045, 0.26);
  b.pop();
}
// ---------------------------------------------------------------- a cellar window. Shoes go past it by day
function pavement(w: World, v: ArchiveV) {
  const b = w.b,
    O = w.obj,
    W = 1.02,
    Hh = 0.4,
    dark = v === 'late',
    c = dark ? '#ffab58' : v === 'after' ? '#dfe9ee' : '#c2cfda';
  const t = paint('pavement-' + v, 256, 100, (g, a, h) => {
    const q = g.createLinearGradient(0, 0, 0, h),
      r = rng(17);
    if (dark) {
      q.addColorStop(0, '#0c1220');
      q.addColorStop(1, '#23242c');
    } else {
      q.addColorStop(0, v === 'after' ? '#e8eef0' : '#aebccb');
      q.addColorStop(1, v === 'after' ? '#c8c8bc' : '#8c8f8c');
    }
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    if (dark) {
      /* the street lamp on the corner */
      const s = g.createRadialGradient(188, 16, 2, 188, 16, 90);
      s.addColorStop(0, 'rgba(255,214,150,1)');
      s.addColorStop(0.12, 'rgba(255,170,80,.75)');
      s.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = s;
      g.fillRect(0, 0, a, h);
    }
    /* the other side of the street, the curb, wet leaves */
    g.fillStyle = dark ? '#0e1016' : '#6f757a';
    g.fillRect(0, 0, 92, 40);
    g.fillRect(104, 12, 50, 28);
    g.fillStyle = dark ? '#33261c' : '#7a776c';
    g.fillRect(0, 60, a, 8);
    g.fillStyle = dark ? '#1c1714' : '#5f5d55';
    g.fillRect(0, 68, a, 40);
    for (let i = 0; i < 90; i++) {
      const x = r() * a,
        y = 100 - Math.pow(r(), 2) * 34;
      g.fillStyle = dark ? r.pick(['#4a2a16', '#3a2012', '#5a3a1a', '#241610']) : r.pick(['#a8642c', '#8a4a24', '#c8923c', '#6a3a20', '#b84c28']);
      g.save();
      g.translate(x, y);
      g.rotate(r() * 6);
      g.beginPath();
      g.ellipse(0, 0, 9 * r.r(0.6, 1.2), 4.4, 0, 0, 7);
      g.fill();
      g.restore();
    }
    /* dirt of thirty years */
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(30,26,20,${0.05 + r() * 0.1})`;
      g.fillRect(r() * a, r() * h, r.r(4, 40), r.r(1, 9));
    }
    if (dark) {
      /* real lamps have moths */
      g.fillStyle = '#e8d8b8';
      for (const s of [1, -1]) {
        g.beginPath();
        g.ellipse(150 + s * 5, 30, 7, 4.5, s * 0.6, 0, 7);
        g.fill();
      }
      g.fillStyle = '#6a5438';
      g.fillRect(148.6, 26, 3, 9);
    }
  });
  b.push()
    .t(X + 0.004, 2.24, 3.05)
    .ry(-PI / 2);
  b.cast = false;
  b.use(glow('#ffffff', dark ? 1.15 : 1.5, { map: t }));
  b.pic(0, 0, 0.004, W, Hh);
  b.cast = true;
  b.use(paintM(), '#8f8a78');
  for (const s of [1, -1]) {
    b.box(0, s * (Hh / 2 + 0.028) - 0.028, 0.03, W + 0.11, 0.056, 0.07);
    b.box(s * (W / 2 + 0.028), -Hh / 2, 0.03, 0.056, Hh, 0.07);
  }
  b.use(darkM(), '#1c1a17');
  b.box(0, -Hh / 2, 0.02, 0.026, Hh, 0.026);
  for (let i = 0; i < 7; i++) b.bar(-W / 2 + (i + 0.5) * (W / 7), -Hh / 2, 0.05, -W / 2 + (i + 0.5) * (W / 7), Hh / 2, 0.05, 0.007, 5);
  /* a jar of nails on the sill, and somebody's marble */
  b.use(paneM(), '#c8dcd0');
  b.cyl(-0.34, -Hh / 2 + 0.0, 0.085, 0.032, 0.032, 0.085, 12);
  b.use(metalM(), '#7a6a5a');
  b.cyl(-0.34, -Hh / 2 + 0.004, 0.085, 0.027, 0.027, 0.05, 10);
  b.use(woodM(), '#6a5a44');
  b.box(0, -Hh / 2 - 0.03, 0.08, W + 0.1, 0.03, 0.14);
  b.pop();
  w.light(6.7, 2.05, 3.05, c, dark ? 3.2 : v === 'after' ? 9 : 6, dark ? 4 : 5.5, { tag: 'street' });
  O.pavement = V(7.0, 2.2, 3.05);
}

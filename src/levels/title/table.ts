// The kitchen table of the Makis, from right above, close enough to see what has been written on it and with what kind of pencil.
// The closing card and the prints of "previously" lie on it. It is photographed once and then lies behind the glass as a picture.
import * as THREE from 'three';
import { World, type Env } from '../../core/world';
import { mat } from '../../gfx/materials';
import { paint, F } from '../../kit/signs';
import { PI, rng, TAU, V } from '../../core/util';

const LAMPLIGHT: Env = {
  fog: { c: '#000', d: 0 },
  hemi: { s: '#5a5a78', g: '#3a2a20', i: 0.34 },
  env: 0.3,
  amb: 'none',
  post: { exposure: 1.02, bloom: 0.3, sat: 1.06, contrast: 1.07, shadow: '#777486', high: '#96866e', vig: 0.55 },
};
/** how much of the table is in the picture, from top to bottom, in metres */
export const TALL = 0.136;
/** two boards of birch, forty years of supper, homework and one mug */
const top = () =>
  paint('title-table', 2048, 2048, (g, W, H) => {
    const r = rng(114),
      m = W / 0.34;
    const wave = (x: number, y: number, s: number) =>
      7 * Math.sin(x * 0.0031 + s) + 4 * Math.sin(x * 0.0071 + s * 2.3 + y * 0.004) + 11 * Math.sin(x * 0.0013 + y * 0.0026 + s * 0.7);
    for (const [i, [y0, y1, c]] of (
      [
        [0, 0.36, '#a66f3c'],
        [0.36, 0.77, '#b27a45'],
        [0.77, 1, '#a26a3a'],
      ] as [number, number, string][]
    ).entries()) {
      g.save();
      g.beginPath();
      g.rect(0, y0 * H, W, (y1 - y0) * H);
      g.clip();
      g.fillStyle = c;
      g.fillRect(0, y0 * H, W, (y1 - y0) * H);
      /* growth rings, seen along the board: wide soft ones, and fine ones on top */
      const kx = W * (0.3 + 0.37 * i),
        ky = (y0 + (y1 - y0) * [0.62, 0.3, 0.6][i]) * H;
      for (let n = 0; n < 430; n++) {
        const y = y0 * H - 40 + r() * ((y1 - y0) * H + 80),
          big = n < 60;
        g.strokeStyle =
          r() < 0.62 ? `rgba(78,40,16,${big ? r.r(0.05, 0.13) : r.r(0.05, 0.2)})` : `rgba(240,190,130,${big ? r.r(0.04, 0.1) : r.r(0.04, 0.14)})`;
        g.lineWidth = big ? r.r(9, 34) : r.r(0.7, 3.4);
        g.beginPath();
        for (let x = -20; x <= W + 20; x += 34) {
          /* a knot pushes the rings aside */
          const dx = (x - kx) / 150,
            dy = y - ky,
            q = y + wave(x, y, i * 4 + 1) + Math.sign(dy || 1) * 64 * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / 120);
          x < 0 ? g.moveTo(x, q) : g.lineTo(x, q);
        }
        g.stroke();
      }
      const kn = g.createRadialGradient(kx, ky + wave(kx, ky, i * 4 + 1), 4, kx, ky, 58);
      kn.addColorStop(0, 'rgba(48,22,8,.85)');
      kn.addColorStop(0.35, 'rgba(82,42,16,.6)');
      kn.addColorStop(1, 'rgba(82,42,16,0)');
      g.fillStyle = kn;
      g.beginPath();
      g.ellipse(kx, ky + wave(kx, ky, i * 4 + 1), 74, 40, 0.05, 0, TAU);
      g.fill();
      for (let n = 0; n < 2100; n++) {
        const x = r() * W,
          y = (y0 + r() * (y1 - y0)) * H;
        g.fillStyle = `rgba(58,28,10,${r.r(0.08, 0.34)})`;
        g.fillRect(x, y + wave(x, y, i * 4 + 1) * 0.4, r.r(5, 34), r.r(0.8, 2));
      }
      g.restore();
      /* the joint between two boards, with crumbs of forty years in it */
      if (i) {
        g.fillStyle = 'rgba(34,16,6,.85)';
        g.fillRect(0, y0 * H - 2, W, 5);
        g.fillStyle = 'rgba(255,214,160,.2)';
        g.fillRect(0, y0 * H + 3, W, 2);
      }
    }
    /* knives, plates, a toy truck */
    for (let n = 0; n < 60; n++) {
      const x = r() * W,
        y = r() * H,
        a = r.r(-0.9, 0.9),
        L = r.r(30, 330);
      g.strokeStyle = r() < 0.5 ? `rgba(255,226,184,${r.r(0.06, 0.2)})` : `rgba(50,24,8,${r.r(0.08, 0.24)})`;
      g.lineWidth = r.r(0.7, 2);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + r.r(-12, 12), y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L);
      g.stroke();
    }
    /* where a mug has stood, more than once */
    for (const [x, y, k] of [
      [0.27, 0.3, 0.32],
      [0.292, 0.33, 0.2],
      [0.71, 0.66, 0.24],
    ])
      for (let n = 0; n < 90; n++) {
        const a = (n / 90) * TAU,
          v = 0.35 + 0.65 * Math.abs(Math.sin(a * 1.5 + x * 9)) * (0.6 + 0.4 * Math.sin(a * 5));
        g.strokeStyle = `rgba(62,30,10,${k * v})`;
        g.lineWidth = r.r(3, 7);
        g.beginPath();
        g.arc(x * W, y * H, 0.039 * m, a, a + TAU / 88);
        g.stroke();
      }
    /* soft wood remembers what was written on a sheet of paper on top of it */
    const pressed = (t: string, x: number, y: number, px: number, a: number) => {
      g.save();
      g.translate(x * W, y * H);
      g.rotate(a);
      g.font = `${px}px ${F.mk}`;
      g.textAlign = 'left';
      g.lineWidth = 2.2;
      g.strokeStyle = 'rgba(46,20,6,.34)';
      g.strokeText(t, 0, 0);
      g.strokeStyle = 'rgba(255,220,170,.22)';
      g.strokeText(t, 1.6, 2);
      g.restore();
    };
    pressed('Dear Mom,', 0.6, 0.29, 62, -0.05);
    pressed('7 × 8 = 56', 0.14, 0.73, 52, 0.07);
    pressed('7 × 9 = 63', 0.15, 0.768, 52, 0.06);
  });
/** `half`: half of the width that something will lie on, in metres. The other things on the table keep clear of it */
export function table(half = 0.095): World {
  const w = new World(),
    b = w.b,
    r = rng(7);
  w.name = 'table';
  w.env = LAMPLIGHT;
  const t = top();
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.anisotropy = 8;
  b.use(mat(null, { map: t, rough: 0.42, env: 0.9, key: 'title-table' }));
  b.push().rx(-PI / 2);
  b.pic(0, 0, 0, 0.34, 0.34);
  for (const s of [1, -1]) {
    b.use(mat(null, { map: t, rough: 0.42, env: 0.9, key: 'title-table' }));
    b.pic(s * 0.34, 0, -0.0004, -0.34, 0.34);
  }
  b.pop();
  /* the mug, on the right. What is in it has a skin */
  const mx = half + 0.05;
  b.use(mat(null, { rough: 0.28, env: 1.1, side: THREE.DoubleSide, key: 'title-mug' }), '#d8cdb4');
  b.lathe(
    mx,
    0,
    -0.012,
    [
      [0.034, 0.0005],
      [0.0385, 0.006],
      [0.0405, 0.05],
      [0.0412, 0.086],
      [0.04, 0.0885],
      [0.0375, 0.0875],
      [0.0365, 0.06],
    ],
    40,
  );
  b.use(mat(null, { rough: 0.35, key: 'title-cocoa' }), '#5a3320');
  b.cyl(mx, 0.066, -0.012, 0.0372, 0.0372, 0.001, 40);
  b.use(mat(null, { rough: 0.28, env: 1.1, side: THREE.DoubleSide, key: 'title-mug' }), '#2f5a5a');
  b.lathe(
    mx,
    0,
    -0.012,
    [
      [0.0409, 0.068],
      [0.0413, 0.08],
    ],
    40,
  );
  /* June's pencil on the left, and what was sharpened off it */
  const px = -half - 0.0125,
    wd = mat(null, { rough: 0.45, env: 0.9, key: 'title-pencil' });
  b.push().t(px, 0.0038, 0.016).ry(0.09);
  b.use(wd, '#d9a02e');
  b.push().rx(PI / 2);
  b.cyl(0, -0.052, 0, 0.0036, 0.0036, 0.104, 6);
  b.use(wd, '#e2c79a');
  b.cyl(0, 0.052, 0, 0.0036, 0.0011, 0.015, 12);
  b.use(wd, '#2a2826');
  b.cyl(0, 0.067, 0, 0.0011, 0.0002, 0.005, 8);
  b.use(mat(null, { rough: 0.3, metal: 0.8, key: 'title-ferrule' }), '#b9b09a');
  b.cyl(0, -0.062, 0, 0.0038, 0.0038, 0.01, 14);
  b.use(wd, '#c98378');
  b.cyl(0, -0.069, 0, 0.0035, 0.0035, 0.007, 14);
  b.pop();
  b.pop();
  for (let i = 0; i < 9; i++) {
    const x = px + r.r(-0.008, 0.012),
      z = -0.052 + r.r(-0.01, 0.012);
    b.push()
      .t(x, 0.0012, z)
      .ry(r() * 6)
      .rx(r.r(-0.5, 0.5));
    b.use(wd, i % 3 ? '#d8b98a' : '#d9a02e');
    b.surf(8, 1, (u, v) => {
      const a = u * 2.6,
        R = 0.0032 + 0.0022 * v;
      return [Math.cos(a) * R, v * 0.0008, Math.sin(a) * R];
    });
    b.pop();
  }
  /* the marker, with its cap off */
  b.push()
    .t(half + 0.017, 0.0058, 0.05)
    .ry(-0.34);
  b.push().rx(PI / 2);
  b.use(mat(null, { rough: 0.35, env: 1, key: 'title-marker' }), '#1d2a4a');
  b.cyl(0, 0, 0, 0.0058, 0.0058, 0.09, 20);
  b.use(mat(null, { rough: 0.35, env: 1, key: 'title-marker' }), '#efe6d0');
  b.cyl(0, 0.012, 0, 0.00585, 0.00585, 0.03, 20);
  b.use(mat(null, { rough: 0.9, key: 'title-felt' }), '#141d38');
  b.cyl(0, -0.012, 0, 0.0018, 0.0034, 0.012, 12);
  b.pop();
  b.pop();
  /* toast was here */
  b.use(mat(null, { rough: 1, key: 'title-crumb' }), '#c08a4a');
  for (let i = 0; i < 26; i++) {
    const s = r.r(0.0004, 0.0013);
    b.sphere((r() < 0.5 ? -1 : 1) * (half + r.r(0.003, 0.05)), s * 0.6, r.r(-0.068, 0.068), s, s * 0.7, s * 1.2, 6, 4);
  }
  /* one lamp, on the left, a hand above the picture */
  w.key = { p: V(-0.2, 0.34, -0.2), t: V(0.0, 0, 0.0), c: '#ffc98c', i: 1.35, ang: 0.62, r: 2 };
  w.light(0.24, 0.2, 0.16, '#6a84c0', 0.03, 0.9, {});
  w.build();
  return w;
}
/** where the lens has to be for that picture. A narrow window sees more from top to bottom */
export const over = (aspect: number) => {
  const tall = aspect < 1 ? Math.max(TALL, 0.086 / aspect) : TALL,
    f = 24,
    h = tall / 2 / Math.tan((f * PI) / 360);
  return { from: V(0, h, h * 0.05), look: V(0, 0, 0), fov: f, tall };
};

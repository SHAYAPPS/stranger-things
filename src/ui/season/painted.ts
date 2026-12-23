// Two pictures for "next time" that are painted instead of taken: what one sees from the back row of the Lyric, and what hangs in every window.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { canvas, rng, TAU } from '../../core/util';
import { F, fit, paint } from '../../kit/signs';
type G = CanvasRenderingContext2D;

type Hat = 'felt' | 'bell' | 'feather' | 'cap' | 'none' | 'straw';
/** somebody in front of us, from behind. (0, 0) is where the neck comes out of the collar, 1 is as tall as a head */
function soul(g: G, x: number, y: number, k: number, hat: Hat) {
  const shape = () => {
    g.beginPath();
    g.moveTo(-1.5, 1.4);
    g.bezierCurveTo(-1.42, 0.5, -1.05, 0.22, -0.34, 0.1);
    g.lineTo(-0.2, -0.25);
    g.lineTo(0.2, -0.25);
    g.lineTo(0.34, 0.1);
    g.bezierCurveTo(1.05, 0.22, 1.42, 0.5, 1.5, 1.4);
    g.fill();
    g.beginPath();
    g.ellipse(0, -0.52, 0.36, 0.45, 0, 0, TAU);
    g.fill();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * 0.37, -0.48, 0.06, 0.11, 0, 0, TAU);
      g.fill();
    }
    if (hat === 'felt' || hat === 'straw') {
      const w = hat === 'felt' ? 0.72 : 0.86;
      g.beginPath();
      g.moveTo(-w, -0.7);
      g.bezierCurveTo(-w * 0.6, -0.9, w * 0.6, -0.9, w, -0.7);
      g.bezierCurveTo(w * 0.6, -0.72, -w * 0.6, -0.72, -w, -0.7);
      g.fill();
      g.beginPath();
      g.moveTo(-0.42, -0.78);
      if (hat === 'felt') {
        g.bezierCurveTo(-0.42, -1.12, -0.36, -1.32, -0.24, -1.33);
        g.quadraticCurveTo(0, -1.18, 0.24, -1.33);
        g.bezierCurveTo(0.36, -1.32, 0.42, -1.12, 0.42, -0.78);
      } else {
        g.lineTo(-0.4, -1.1);
        g.lineTo(0.4, -1.1);
        g.lineTo(0.42, -0.78);
      }
      g.fill();
    } else if (hat === 'bell' || hat === 'feather') {
      g.beginPath();
      g.moveTo(-0.56, -0.42);
      g.bezierCurveTo(-0.44, -0.62, -0.5, -1.16, 0, -1.18);
      g.bezierCurveTo(0.5, -1.16, 0.44, -0.62, 0.56, -0.42);
      g.quadraticCurveTo(0, -0.62, -0.56, -0.42);
      g.fill();
      if (hat === 'feather') {
        g.beginPath();
        g.moveTo(0.3, -0.84);
        g.bezierCurveTo(0.36, -1.36, 0.62, -1.82, 1.02, -1.98);
        g.bezierCurveTo(1.0, -1.5, 0.74, -1.06, 0.3, -0.84);
        g.fill();
      }
    } else if (hat === 'cap') {
      g.beginPath();
      g.ellipse(0, -0.93, 0.52, 0.19, -0.04, 0, TAU);
      g.fill();
    } else {
      g.beginPath();
      g.ellipse(0, -0.99, 0.2, 0.17, 0, 0, TAU);
      g.fill();
    }
  };
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  /* the light of the picture on their edges, and then themselves */
  g.fillStyle = 'rgba(158,199,176,.62)';
  g.translate(0, -0.024);
  shape();
  g.fillStyle = '#030a0b';
  g.translate(0, 0.024);
  shape();
  g.restore();
}
/** a boy, from behind as well. He is the only one in here who has a color */
function boy(g: G, x: number, y: number, k: number) {
  const back = () => {
    g.beginPath();
    g.moveTo(-1.12, 1.5);
    g.bezierCurveTo(-1.06, 0.5, -0.74, 0.24, -0.28, 0.1);
    g.lineTo(-0.2, -0.2);
    g.lineTo(0.2, -0.2);
    g.lineTo(0.28, 0.1);
    g.bezierCurveTo(0.74, 0.24, 1.06, 0.5, 1.12, 1.5);
    g.fill();
    g.beginPath();
    g.ellipse(0, -0.42, 0.42, 0.42, 0, 0, TAU);
    g.fill();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * 0.43, -0.36, 0.075, 0.12, 0, 0, TAU);
      g.fill();
    }
  };
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.translate(0, -0.03);
  g.fillStyle = 'rgba(178,214,190,.75)';
  back();
  g.translate(0, 0.03);
  g.fillStyle = '#081413';
  back();
  /* the hat with the ball on it */
  g.fillStyle = '#1d5544';
  g.beginPath();
  g.moveTo(-0.49, -0.42);
  g.bezierCurveTo(-0.52, -1.02, -0.28, -1.12, 0, -1.12);
  g.bezierCurveTo(0.28, -1.12, 0.52, -1.02, 0.49, -0.42);
  g.quadraticCurveTo(0, -0.24, -0.49, -0.42);
  g.fill();
  for (const [b, w] of [
    [-0.46, 0.14],
    [-0.85, 0.07],
  ]) {
    const e = b < -0.8 ? 0.42 : 0.485;
    g.strokeStyle = '#a5b49c';
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(-e, b - 0.02);
    g.quadraticCurveTo(0, b + 0.13, e, b - 0.02);
    g.stroke();
  }
  for (const [dx, dy, r, c] of [
    [0, -1.2, 0.165, '#a5b49c'],
    [-0.03, -1.24, 0.09, '#cfdcc4'],
  ] as [number, number, number, string][]) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(dx, dy, r, r * 0.94, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** PLEASE REMOVE YOUR HATS: a courtesy slide on the wall of the Lyric, under water, and everybody who has come */
export function hats(W: number, H: number): HTMLCanvasElement {
  const [c, g] = canvas(W, H),
    r = rng(36),
    up = H > W,
    sh = up ? (W * 0.92) / 1.36 : Math.min(H * 0.62, (W * 0.8) / 1.36),
    sw = sh * 1.36,
    x = (W - sw) / 2,
    y = up ? H * 0.24 : H * 0.165,
    cx = W / 2,
    cy = y + sh / 2;
  g.fillStyle = '#030b0d';
  g.fillRect(0, 0, W, H);
  /* the curtains, and what the picture leaves on them */
  const f = Math.max(14, H * 0.036);
  for (let i = -1; i * f < W + f; i++) {
    const a = i * f + r.r(-2, 2),
      d = Math.max(0, Math.abs(a + f / 2 - cx) - sw / 2) / (W * 0.34),
      k = Math.max(0.05, Math.exp(-d * 2.6)),
      q = g.createLinearGradient(a, 0, a + f, 0);
    q.addColorStop(0, `rgba(7,22,24,${0.9 * k})`);
    q.addColorStop(0.42, `rgba(52,96,86,${0.95 * k})`);
    q.addColorStop(0.6, `rgba(34,70,65,${0.9 * k})`);
    q.addColorStop(1, `rgba(5,17,19,${0.9 * k})`);
    g.fillStyle = q;
    g.fillRect(a, 0, f + 1, H);
  }
  const spill = g.createRadialGradient(cx, cy, sh * 0.35, cx, cy, sw * 0.98);
  spill.addColorStop(0, 'rgba(150,200,172,.5)');
  spill.addColorStop(0.5, 'rgba(96,150,132,.2)');
  spill.addColorStop(1, 'rgba(60,110,100,0)');
  g.fillStyle = spill;
  g.fillRect(0, 0, W, H);
  const dark = g.createLinearGradient(0, 0, 0, H);
  dark.addColorStop(0, 'rgba(2,8,10,.55)');
  dark.addColorStop(0.2, 'rgba(2,8,10,0)');
  dark.addColorStop(0.72, 'rgba(2,8,10,0)');
  dark.addColorStop(1, 'rgba(2,8,10,.9)');
  g.fillStyle = dark;
  g.fillRect(0, 0, W, H);
  /* the slide */
  g.save();
  g.beginPath();
  g.moveTo(x + sw * 0.006, y);
  g.lineTo(x + sw * 0.994, y);
  g.lineTo(x + sw, y + sh);
  g.lineTo(x, y + sh);
  g.closePath();
  g.clip();
  const lit = g.createRadialGradient(cx - sw * 0.06, cy - sh * 0.08, sh * 0.1, cx, cy, sw * 0.68);
  lit.addColorStop(0, '#f8f3d8');
  lit.addColorStop(0.6, '#e4e6c2');
  lit.addColorStop(1, '#a9bd98');
  g.fillStyle = lit;
  g.fillRect(x, y, sw, sh);
  g.strokeStyle = '#2f5a52';
  for (const [m, w] of [
    [0.045, 0.009],
    [0.066, 0.0035],
  ]) {
    const s = 0.05,
      a = x + sh * m,
      b = y + sh * m,
      A = x + sw - sh * m,
      B = y + sh - sh * m,
      e = sh * s;
    g.lineWidth = sh * w;
    g.beginPath();
    g.moveTo(a + e, b);
    g.lineTo(A - e, b);
    g.lineTo(A - e, b + e);
    g.lineTo(A, b + e);
    g.lineTo(A, B - e);
    g.lineTo(A - e, B - e);
    g.lineTo(A - e, B);
    g.lineTo(a + e, B);
    g.lineTo(a + e, B - e);
    g.lineTo(a, B - e);
    g.lineTo(a, b + e);
    g.lineTo(a + e, b + e);
    g.closePath();
    g.stroke();
  }
  /* somebody's Sunday hat */
  g.save();
  g.translate(cx, y + sh * 0.42);
  g.scale(sh * 0.36, sh * 0.36);
  g.rotate(-0.07);
  g.fillStyle = '#b4513a';
  g.beginPath();
  g.moveTo(0.3, -0.22);
  g.bezierCurveTo(0.42, -0.72, 0.92, -0.98, 1.3, -0.72);
  g.bezierCurveTo(1.02, -0.72, 0.98, -0.4, 0.62, -0.26);
  g.bezierCurveTo(0.5, -0.2, 0.4, -0.18, 0.3, -0.22);
  g.fill();
  g.strokeStyle = '#7c3324';
  g.lineWidth = 0.018;
  g.beginPath();
  g.moveTo(0.32, -0.22);
  g.bezierCurveTo(0.6, -0.5, 0.86, -0.74, 1.2, -0.75);
  g.stroke();
  g.fillStyle = '#28504a';
  g.beginPath();
  g.moveTo(-0.46, -0.04);
  g.bezierCurveTo(-0.5, -0.46, -0.4, -0.66, -0.2, -0.64);
  g.quadraticCurveTo(0.02, -0.52, 0.22, -0.65);
  g.bezierCurveTo(0.42, -0.66, 0.5, -0.44, 0.46, -0.04);
  g.closePath();
  g.fill();
  g.fillStyle = '#b4513a';
  g.beginPath();
  g.moveTo(-0.48, -0.2);
  g.quadraticCurveTo(0, -0.06, 0.48, -0.2);
  g.lineTo(0.47, -0.02);
  g.quadraticCurveTo(0, 0.12, -0.47, -0.02);
  g.closePath();
  g.fill();
  g.fillStyle = '#1f423d';
  g.beginPath();
  g.moveTo(-1.02, 0.02);
  g.bezierCurveTo(-0.7, -0.16, -0.5, 0.0, -0.44, -0.04);
  g.quadraticCurveTo(0, 0.12, 0.44, -0.04);
  g.bezierCurveTo(0.5, 0, 0.7, -0.16, 1.02, 0.02);
  g.bezierCurveTo(0.7, 0.24, -0.7, 0.24, -1.02, 0.02);
  g.fill();
  g.restore();
  g.fillStyle = '#23443e';
  fit(g, 'PLEASE REMOVE', cx, y + sh * 0.63, sw * 0.78, sh * 0.135, F.cap);
  fit(g, 'YOUR HATS', cx, y + sh * 0.775, sw * 0.78, sh * 0.135, F.cap);
  /* it has been shown before */
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(30,50,40,${r.r(0.1, 0.45)})`;
    g.fillRect(x + r() * sw, y + r() * sh, r.r(1, sh * 0.006), r.r(1, sh * 0.006));
  }
  g.strokeStyle = 'rgba(40,60,48,.5)';
  g.lineWidth = Math.max(1, sh * 0.0026);
  g.beginPath();
  g.moveTo(x + sw * 0.83, y + sh);
  g.bezierCurveTo(x + sw * 0.82, y + sh * 0.93, x + sw * 0.87, y + sh * 0.94, x + sw * 0.855, y + sh * 0.885);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `rgba(255,255,240,${r.r(0.12, 0.3)})`;
    g.fillRect(x + r() * sw, y, Math.max(1, sh * 0.002), sh);
  }
  g.restore();
  /* the lake goes over all of it */
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {
    const b = r() * H,
      a = r.r(0.012, 0.045),
      l = r.r(0.05, 0.12) * W;
    g.strokeStyle = `rgba(150,220,190,${a})`;
    g.lineWidth = r.r(0.004, 0.014) * H;
    g.beginPath();
    for (let q = -20, p = r() * TAU; q <= W + 20; q += 16)
      g.lineTo(q, b + Math.sin(q / l + p) * H * 0.018 + Math.sin(q / (l * 0.37) + p * 2) * H * 0.008);
    g.stroke();
  }
  g.restore();
  /* two rows of people, and one who has come in without a ticket */
  const H2: Hat[] = ['felt', 'none', 'bell', 'cap', 'straw', 'felt', 'bell', 'none', 'felt', 'cap', 'bell', 'straw'],
    u = up ? W / 1.05 : H,
    k1 = u * 0.092,
    k2 = u * 0.158,
    base = up ? y + sh + u * 0.24 : H;
  for (let i = 0, n = Math.ceil(W / (k1 * 2.5)); i <= n; i++)
    soul(g, (i + 0.25 + r.r(-0.12, 0.12)) * k1 * 2.5, base - u * 0.075 + r.r(-0.1, 0.1) * k1, k1, H2[(i * 5 + 2) % 12]);
  const n2 = Math.round(W / (k2 * 2.35)),
    mine = Math.round(n2 * 0.66);
  for (let i = 0; i <= n2; i++)
    if (i !== mine)
      soul(g, (i + r.r(-0.1, 0.1)) * (W / n2), base + u * 0.012, k2 * r.r(0.95, 1.06), i === Math.round(n2 * 0.3) ? 'feather' : H2[(i * 7) % 12]);
  boy(g, mine * (W / n2), base + u * 0.012, k2 * 0.74);
  if (up) {
    g.fillStyle = '#030a0b';
    g.fillRect(0, base + u * 0.16, W, H);
  }
  return c;
}

/** the poster that Mrs. Whitlock has put into every window: the one where he has cake on him */
export const missing = (): THREE.Texture =>
  paint('season-missing', 384, 512, (g, w) => {
    const oval = (a: number, b: number, rx: number, ry: number, c: string, q = 0) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(a, b, rx, ry, q, 0, TAU);
      g.fill();
    };
    g.fillStyle = '#f0e9d6';
    g.fillRect(0, 0, w, 512);
    g.fillStyle = '#23201c';
    fit(g, 'HAVE YOU SEEN', w / 2, 44, w * 0.86, 50, F.ov, 800);
    fit(g, 'TOBY?', w / 2, 112, w * 0.8, 92, F.ov, 800);
    const x = 58,
      y = 160,
      W = 268,
      H = 246;
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    g.fillStyle = '#a39c8d';
    g.fillRect(x, y, W, H);
    /* somebody else's birthday */
    for (let i = 0; i < 7; i++) oval(x + 14 + i * 42, y + 16 + (i % 2) * 14, 15, 18, i % 3 ? '#8a8375' : '#c4bdac');
    g.translate(192, 306);
    g.fillStyle = '#ded7c6';
    g.beginPath();
    g.moveTo(-118, 110);
    g.bezierCurveTo(-112, 60, -70, 46, -34, 40);
    g.lineTo(34, 40);
    g.bezierCurveTo(70, 46, 112, 60, 118, 110);
    g.fill();
    g.fillStyle = '#4d4a43';
    g.beginPath();
    g.moveTo(-96, 74);
    g.bezierCurveTo(-76, 50, -52, 46, -34, 40);
    g.lineTo(34, 40);
    g.bezierCurveTo(52, 46, 76, 50, 96, 74);
    g.quadraticCurveTo(0, 96, -96, 74);
    g.fill();
    for (const s of [-1, 1]) oval(s * 55, 4, 19, 30, '#544c40', s * 0.15);
    oval(0, 0, 57, 62, '#dcd3c0');
    for (const s of [-1, 1]) {
      oval(s * 22, -10, 9, 11, '#f4efe2');
      oval(s * 22 + 1, -9, 5.5, 7.5, '#23201c');
      g.strokeStyle = '#6b6152';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(s * 12, -28);
      g.quadraticCurveTo(s * 22, -34, s * 33, -27);
      g.stroke();
    }
    /* he ate the Z */
    oval(0, 27, 25, 15, '#4a3a34');
    g.fillStyle = '#f4efe2';
    g.fillRect(-15, 14, 30, 6);
    for (const [a, b, q] of [
      [-30, 22, 12],
      [-22, 38, 10],
      [28, 30, 13],
      [36, 14, 8],
      [4, 45, 11],
      [2, 6, 8],
      [-40, 8, 6],
      [17, 44, 8],
    ])
      oval(a, b, q, q * 0.8, '#fbf7ec', a * 0.02);
    g.fillStyle = '#4f4c45';
    g.beginPath();
    g.moveTo(-62, -26);
    g.bezierCurveTo(-64, -84, -34, -92, 0, -92);
    g.bezierCurveTo(34, -92, 64, -84, 62, -26);
    g.quadraticCurveTo(0, -48, -62, -26);
    g.fill();
    g.strokeStyle = '#e6dfce';
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(-61, -34);
    g.quadraticCurveTo(0, -56, 61, -34);
    g.stroke();
    oval(0, -99, 17, 16, '#e6dfce');
    oval(40, -66, 12, 9, '#fbf7ec', 0.5);
    g.restore();
    g.fillStyle = '#23201c';
    fit(g, 'Nine. Wool hat. Counts things.', w / 2, 440, w * 0.86, 30, F.ov, 700);
    fit(g, 'Call anybody.', w / 2, 480, w * 0.8, 30, F.ov, 800);
    /* it was folded once */
    g.fillStyle = 'rgba(90,70,40,.12)';
    g.fillRect(0, 255, w, 3);
    g.fillRect(w / 2 - 1, 0, 2, 512);
  });

/** a telephone pole with the poster on it, at the height of a boy's eyes. `yaw`: where the poster looks */
export function pole(w: World, p: THREE.Vector3, yaw: number) {
  const b = new Builder(),
    r = rng(14),
    R = 0.15,
    y = 1.3;
  b.use(mat('wood'), '#6d5a45');
  b.cyl(p.x, p.y - 0.3, p.z, R - 0.02, R + 0.01, 7.6, 16);
  /* what is left of all the other papers */
  b.use(mat(null, { rough: 0.4, metal: 0.8 }), '#8d8a84');
  for (let i = 0; i < 60; i++) {
    const a = r() * TAU,
      h = r.r(0.75, 2.05);
    b.push()
      .t(p.x, p.y + h, p.z)
      .ry(a);
    b.box(0, 0, R + 0.001, 0.012, 0.0025, 0.004);
    b.pop();
  }
  b.build(w.scene);
  const g = new THREE.CylinderGeometry(R + 0.004, R + 0.006, 0.4, 16, 1, true, yaw - 1, 2),
    m = new THREE.Mesh(g, mat(null, { map: missing(), rough: 0.92, key: 'season-missing' }) as THREE.Material);
  m.position.set(p.x, p.y + y, p.z);
  m.castShadow = false;
  m.receiveShadow = true;
  w.scene.add(m);
  return m;
}

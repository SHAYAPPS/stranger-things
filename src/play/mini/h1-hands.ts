// Drawn hands, in the poses the hands-on games need. Each is drawn in two layers, so that a thing can go between the fingers.
import { rng } from '../../core/util';
import { blob, dot, finger, flesh, line, oval, plaster, spline, SKIN, type G, type P2, type Skin } from './h1-kit';
/** what they wear: a knitted cuff with stripes, or a jacket */
export interface Sleeve {
  c: string;
  stripes?: string[];
  ink?: string;
  rib?: boolean;
}
export const SLEEVE: Record<string, Sleeve> = {
  toby: { c: '#e9e3d2', stripes: ['#1f5c46', '#d9a032', '#1f5c46'], ink: '#4a4334', rib: true },
  june: { c: '#2f4a4f', stripes: ['#e9dfc8', '#c8553d', '#e9dfc8'], ink: '#14201f', rib: true },
  dez: { c: '#8a7a3a', stripes: ['#5c5025'], ink: '#2f2911' },
  wren: { c: '#6d3338', stripes: [], ink: '#2c1215' },
  ada: { c: '#5a4a34', stripes: ['#8c7350'], ink: '#241a10' },
};
/** a sleeve between two edges: a and b are its cuff corners, c and d where it leaves the picture */
export function sleeve(g: G, a: P2, b: P2, c: P2, d: P2, s: Sleeve, bulge = 14) {
  const mid = (p: P2, q: P2, k: number, o = 0): P2 => {
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        L = Math.hypot(dx, dy) || 1;
      return [p[0] + dx * k - (dy / L) * o, p[1] + dy * k + (dx / L) * o];
    },
    path = () => {
      g.beginPath();
      g.moveTo(...a);
      g.quadraticCurveTo(...mid(a, b, 0.5, bulge), ...b);
      g.lineTo(...c);
      g.lineTo(...d);
      g.closePath();
    };
  g.save();
  path();
  g.fillStyle = s.c;
  g.fill();
  g.save();
  g.clip();
  const across = (k: number, w: number, col: string) => {
    const p = mid(a, d, k),
      q = mid(b, c, k);
    g.beginPath();
    g.moveTo(...mid(p, q, -0.05));
    g.quadraticCurveTo(...mid(p, q, 0.5, bulge), ...mid(p, q, 1.05));
    g.lineWidth = w;
    g.strokeStyle = col;
    g.lineCap = 'butt';
    g.stroke();
  };
  const L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
  (s.stripes || []).forEach((q, i) => across((44 + i * 21) / L, i % 2 ? 15 : 13, q));
  /* knitted ribs, or folds in cloth */
  for (let i = 1; i < 13; i++) {
    const p = mid(a, b, i / 13, bulge * 0.9),
      q = mid(d, c, i / 13);
    line(g, [p, mid(p, q, s.rib ? Math.min(1, 38 / L) : i % 4 ? 0.12 : 0.5)], s.rib ? 3 : 2, 'rgba(0,0,0,.2)', false);
  }
  /* the side away from the light */
  g.beginPath();
  g.moveTo(...mid(a, b, 0.62, bulge));
  g.lineTo(...b);
  g.lineTo(...c);
  g.lineTo(...mid(d, c, 0.62));
  g.closePath();
  g.fillStyle = 'rgba(12,8,24,.2)';
  g.fill();
  g.restore();
  path();
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.strokeStyle = s.ink || '#1a1510';
  g.stroke();
  g.restore();
}
/** the smudges of a day outdoors */
export function dirt(g: G, seed: number, n: number, x: number, y: number, w: number, h: number, c = '70,48,26') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = x + r() * w,
      b = y + r() * h,
      R = r.r(5, 17),
      q = g.createRadialGradient(a, b, 0, a, b, R);
    q.addColorStop(0, `rgba(${c},${r.r(0.12, 0.3)})`);
    q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(a - R, b - R, R * 2, R * 2);
  }
}
/**
 * A left hand seen from its own side, holding a fan of cards. The origin is where the cards meet; the arm goes down.
 * Draw 'behind', then the cards, then 'front' (the thumb). `open` lets go a little.
 */
export function fanHand(g: G, layer: 'behind' | 'front', o: { s?: Skin; sleeve?: Sleeve; open?: number; note?: string } = {}) {
  const s = o.s || SKIN.toby,
    k = o.open || 0;
  if (layer === 'behind') {
    /* fingers behind the cards; only their tips look round the edge */
    // prettier-ignore
    const F: [P2[], number[]][] = [
      [[[60, 6], [118, -46], [158 + k * 14, -92 - k * 8]], [30, 25, 20]],
      [[[70, 30], [136, -8], [180 + k * 14, -38 - k * 4]], [30, 26, 21]],
      [[[70, 60], [134, 36], [176 + k * 12, 16]], [29, 25, 20]],
      [[[56, 92], [112, 82], [150 + k * 8, 68]], [26, 21, 17]],
    ];
    for (const [p, r] of F) finger(g, p, r, s, { side: 1, w: 3.4 });
    // prettier-ignore
    flesh(g, [[-62, 270], [-80, 170], [-104, 84], [-96, 16], [-40, -34], [34, -40], [88, -6], [104, 62], [92, 140], [70, 200], [64, 270]], s, { w: 3.6, open: [2, 7] });
    dirt(g, 4, 9, -60, 40, 150, 120);
    return;
  }
  /* the thumb, with its heel, in front of the cards */
  g.save();
  // prettier-ignore
  const heel: P2[] = [[-76, 196], [-116, 118], [-112, 52], [-74, 14], [-26, 30], [2, 78], [6, 140], [-14, 206]];
  blob(g, heel);
  g.fillStyle = s.c;
  g.fill();
  g.save();
  g.clip();
  oval(g, -18, 130, 40, 82, s.sh + '77', 0.2);
  dirt(g, 9, 8, -110, 40, 100, 130);
  g.restore();
  // prettier-ignore
  finger(g, [[-84, 74], [-66, 20], [-30 - k * 16, -40], [8 - k * 30, -92 - k * 4]], [40, 38, 32, 27], s, { nail: 0.12, dirt: 0.85, crease: [0.56], side: 1, w: 3.8 });
  /* the seam between them is only skin */
  blob(g, [
    [-104, 100],
    [-116, 72],
    [-92, 38],
    [-52, 48],
    [-42, 84],
    [-64, 116],
  ]);
  g.fillStyle = s.c;
  g.fill();
  line(
    g,
    [
      [-76, 200],
      [-113, 130],
      [-118, 78],
      [-110, 46],
    ],
    3.8,
    s.ink,
  );
  line(
    g,
    [
      [-44, 62],
      [-14, 84],
      [4, 128],
      [-4, 190],
    ],
    2.6,
    s.sh,
  );
  plaster(g, -40 - k * 9, -22, 62, 25, 0.98);
  if (o.note) {
    g.save();
    g.translate(-64, 108);
    g.rotate(-0.42);
    g.fillStyle = '#2c4fa0';
    g.font = "400 25px 'Permanent Marker',cursive";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.globalAlpha = 0.78;
    g.fillText(o.note, 0, 0);
    g.restore();
  }
  dot(g, -92, 60, 2.6, '#a4603f');
  dot(g, -80, 48, 1.8, '#a4603f');
  sleeve(g, [-104, 158], [96, 150], [112, 330], [-118, 330], o.sleeve || SLEEVE.toby, 20);
  g.restore();
}
/**
 * Finger and thumb around an edge, the arm going off to the right (mirror it with g.scale(-1, 1)). The origin is the pinch.
 * Draw 'behind' (the finger), then the thing, then 'front' (the thumb and the hand).
 */
export function pinchHand(g: G, layer: 'behind' | 'front', o: { s?: Skin; sleeve?: Sleeve; open?: number; dirt?: number; nail?: number } = {}) {
  const s = o.s || SKIN.june,
    k = o.open || 0;
  if (layer === 'behind') {
    // prettier-ignore
    finger(g, [[176, -34], [104, -66 - k * 10], [38, -52 - k * 16], [-8, -14 - k * 26]], [30, 27, 23, 18], s, { side: -1, w: 3.4, crease: [0.36] });
    return;
  }
  const S = o.sleeve || SLEEVE.june;
  /* the other three, curled out of the way */
  // prettier-ignore
  finger(g, [[196, 96], [142, 118], [104, 100], [112, 72]], [26, 23, 20, 17], s, { side: 1, w: 3.4, crease: [0.34] });
  // prettier-ignore
  finger(g, [[200, 62], [134, 86], [84, 66], [92, 38]], [28, 25, 22, 18], s, { side: 1, w: 3.4, crease: [0.34] });
  // prettier-ignore
  finger(g, [[196, 22], [128, 46], [70, 28], [72, 2]], [29, 26, 22, 19], s, { side: 1, w: 3.4, crease: [0.34] });
  // prettier-ignore
  flesh(g, [[172, -66], [232, -78], [316, -48], [384, -14], [384, 120], [312, 128], [236, 132], [184, 108], [162, 50], [152, -10]], s, { w: 3.6, open: [8, 0] });
  g.save();
  g.globalAlpha = 0.4;
  // prettier-ignore
  line(g, [[176, 24], [206, 18]], 3, s.ink);
  // prettier-ignore
  line(g, [[180, 62], [208, 58]], 3, s.ink);
  g.restore();
  // prettier-ignore
  finger(g, [[214, -36], [146, -22 + k * 8], [70, -12 + k * 22], [6, 2 + k * 30]], [36, 31, 27, 21], s, { nail: -0.1, dirt: o.dirt, crease: [0.6], side: 1, w: 3.6 });
  // prettier-ignore
  blob(g, [[186, -58], [250, -66], [262, -10], [214, 6], [176, -8]]);
  g.fillStyle = s.c;
  g.fill();
  g.beginPath();
  spline(g, [
    [190, -70],
    [236, -77],
    [316, -48],
  ]);
  g.lineWidth = 3.6;
  g.strokeStyle = s.ink;
  g.stroke();
  if (o.dirt) dirt(g, 3, 7, 60, -40, 220, 120);
  sleeve(g, [330, 146], [330, -72], [620, -96], [620, 200], S, 18);
}
/**
 * A left hand laid flat on something, seen from outside: the back of it, five nails, the arm going off to the lower left.
 * The origin is the middle of the palm; it is about 400 high from the wrist to the longest finger. `press` = how hard: the fingers spread.
 */
export function palmHand(g: G, o: { s?: Skin; sleeve?: Sleeve; press?: number } = {}) {
  const s = o.s || SKIN.june,
    p = o.press ?? 1,
    f = (a: number) => a * (0.8 + 0.2 * p);
  g.save();
  // prettier-ignore
  const F: [P2[], number[]][] = [
    [[[-52, 16], [-88 + f(-6), -62], [-104 + f(-22), -132]], [27, 23, 18]],
    [[[-22, -14], [-42 + f(-3), -114], [-50 + f(-12), -200]], [29, 25, 20]],
    [[[18, -22], [16, -132], [16 + f(-2), -226]], [30, 26, 21]],
    [[[56, -12], [74 + f(3), -108], [82 + f(12), -194]], [30, 26, 21]],
  ];
  // prettier-ignore
  finger(g, [[52, 74], [112, 34], [152 + f(10), -26]], [36, 30, 24], s, { nail: -0.12, side: 1, w: 3.6, crease: [0.52] });
  for (const [a, r] of F) finger(g, a, r, s, { nail: 0, side: 1, w: 3.6, crease: [0.5] });
  // prettier-ignore
  flesh(g, [[-80, 6], [-54, -22], [-16, -40], [24, -44], [64, -34], [88, 6], [86, 66], [66, 118], [48, 176], [-44, 182], [-74, 112], [-86, 56]], s, { w: 3.6, open: [0, 5], shade: [[40, -40], [96, 0], [92, 74], [70, 128], [56, 190], [16, 190], [44, 60]] });
  /* the seams between the fingers and the hand are only skin */
  for (const [a] of F) oval(g, a[0][0] * 1.02, a[0][1] + 6, 22, 24, s.c, 0.1);
  oval(g, 62, 62, 24, 26, s.c);
  g.save();
  g.globalAlpha = 0.42;
  for (const [a] of F) {
    const [x, y] = a[0];
    // prettier-ignore
    line(g, [[x - 11, y + 2], [x, y - 5], [x + 11, y + 1]], 2.6, s.ink);
    // prettier-ignore
    line(g, [[x * 0.98, y + 26], [x * 0.7 + 1, y + 82]], 3, s.sh);
  }
  g.restore();
  sleeve(g, [-66, 150], [72, 142], [-70, 620], [-330, 520], o.sleeve || SLEEVE.june, -18);
  g.restore();
}

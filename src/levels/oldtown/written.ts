// What somebody in Old Marrow wrote by hand, scratched, stencilled or painted on a board. It goes on the second sheet, which is clear.
import { F } from '../../kit/signs';
import { rng, TAU } from '../../core/util';
import { type Cell, dot, fill, type G, hand, INK, line, MORE, paper, tx } from './art';
const GOLD = '#dcb95e',
  LEAD = 'rgba(52,50,58,.86)';
/** a pencil line that has been gone over more than once */
const pencil = (g: G, x0: number, y0: number, x1: number, y1: number, l = 2, c = LEAD) => {
  line(g, x0, y0, x1, y1, c, l);
  line(g, x0 + 1.5, y0 + 1, x1 - 1, y1 - 0.8, 'rgba(52,50,58,.35)', l);
};
/** everybody who has ever had the rope, painted by whoever came next */
const RINGERS: [years: string, name: string][] = [
  ['1889 – 1896', 'J. Trevena'],
  ['1896 – 1908', 'A. Virtanen'],
  ['1908 – 1909', 'M. Saari'],
  ['1909 – 1917', 'P. Halvorsen'],
  ['1917 – 1919', 'Mrs. P. Halvorsen'],
  ['1919 – 1934', 'H. Lindqvist'],
  ['1934 –', 'E. Calloway'],
];
const bell = (g: G, x: number, y: number, s: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - s * 0.62, y + s * 0.42);
  g.quadraticCurveTo(x - s * 0.34, y + s * 0.2, x - s * 0.33, y - s * 0.22);
  g.quadraticCurveTo(x - s * 0.3, y - s * 0.62, x, y - s * 0.64);
  g.quadraticCurveTo(x + s * 0.3, y - s * 0.62, x + s * 0.33, y - s * 0.22);
  g.quadraticCurveTo(x + s * 0.34, y + s * 0.2, x + s * 0.62, y + s * 0.42);
  g.closePath();
  g.fill();
  dot(g, x, y + s * 0.52, s * 0.13, s * 0.13, c);
  dot(g, x, y - s * 0.72, s * 0.1, s * 0.12, c);
};
/** the count that goes up again. Whoever wrote it did not come by every year */
const AGAIN = [2, 3, 4, 6, 7, 9, 10, 12, 13, 15, 16, 18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32, 33, 34, 35, 36];
/** how many there were each night after the bell, in a child's hand. The last number is the only one nobody has crossed out */
const COUNT = [214, 209, 198, 187, 171, 160, 142, 126, 103, 88, 71, 54, 39, 26, 17, 9];
const tally =
  (after: boolean): Cell[4] =>
  (g, w) => {
    const r = rng(214);
    tx(g, 'Still here', 16, 24, w * 0.7, 30, F.mk, 400, LEAD, 'left');
    COUNT.forEach((n, i) => {
      const x = 34 + (i % 4) * 78 + r.r(-5, 5),
        y = 66 + Math.floor(i / 4) * 42 + r.r(-4, 4),
        last = i === COUNT.length - 1;
      tx(g, '' + n, x, y, 70, last && !after ? 40 : 30, F.mk, 400, LEAD, 'center');
      if (!last || after) pencil(g, x - 28, y + 9 + r.r(-3, 3), x + 28, y - 9 + r.r(-3, 3), 2.6);
    });
    if (!after) return;
    // and after that it goes up again. The hand gets no older
    AGAIN.forEach((n, i) => {
      const x = 26 + (i % 7) * 45 + r.r(-3, 3),
        y = 240 + Math.floor(i / 7) * 39 + r.r(-2, 2),
        last = i === AGAIN.length - 1;
      tx(g, '' + n, x, y, 40, last ? 33 : 24, F.mk, 400, LEAD, 'center');
      if (!last) pencil(g, x - 17, y + 6, x + 17, y - 6, 1.8);
    });
  };
const label =
  (t: string, c = '#efe6cf'): Cell[4] =>
  (g, w, h) => {
    paper(g, w, h, c, t.length);
    line(g, 0, h - 1, w, h - 1, 'rgba(80,50,20,.4)', 2);
    tx(g, t, w / 2, h * 0.54, w * 0.84, h * 0.62, F.mk, 400, '#2a2f52');
  };
Object.assign(MORE, {
  // the board on the west wall of the ringing room
  ringers: [
    0,
    0,
    448,
    640,
    (g, w, h) => {
      fill(g, w, h, '#1d2c27');
      const r = rng(1889);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,240,200,.025)' : 'rgba(0,0,0,.07)';
        g.fillRect(r() * w, r() * h, r.r(1, 3), r.r(20, 130));
      }
      for (const [q, l] of [
        [14, 5],
        [24, 1.6],
      ]) {
        g.strokeStyle = GOLD;
        g.lineWidth = l;
        g.beginPath();
        // the corners are cut in, as on the lid of a good box
        const c = 20;
        g.moveTo(q + c, q);
        g.lineTo(w - q - c, q);
        g.lineTo(w - q, q + c);
        g.lineTo(w - q, h - q - c);
        g.lineTo(w - q - c, h - q);
        g.lineTo(q + c, h - q);
        g.lineTo(q, h - q - c);
        g.lineTo(q, q + c);
        g.closePath();
        g.stroke();
      }
      bell(g, w / 2, 76, 44, GOLD);
      tx(g, 'The Ringers', w / 2, 142, w * 0.8, 52, F.cap, 400, GOLD);
      tx(g, 'of Old Marrow', w / 2, 180, w * 0.6, 23, F.ov, 800, GOLD);
      line(g, 90, 204, w - 90, 204, GOLD, 2);
      RINGERS.forEach(([a, n], i) => {
        const y = 240 + i * 45;
        tx(g, a, 44, y + 2, 134, 22, F.ov, 600, '#cbb27a', 'left');
        tx(g, n, 196, y, 216, 31, F.cap, 400, i === 6 ? '#f2d58a' : GOLD, 'left');
      });
      // not painted, and not by a painter
      tx(g, 'and Wren, Sundays', 198, 552, 200, 24, F.mk, 400, 'rgba(226,222,204,.82)', 'left');
      line(g, 196, 594, 404, 594, 'rgba(220,185,94,.35)', 1.6);
    },
  ],
  notice: [
    448,
    0,
    256,
    320,
    (g, w, h) => {
      paper(g, w, h, '#ece2c6', 21);
      tx(g, 'TO ALL RINGERS', w / 2, 36, w * 0.84, 27, F.ov, 800, INK);
      line(g, 26, 58, w - 26, 58, INK, 2.5);
      ['Clean hands.', 'Ask it. Then wait.', 'Let go when it goes up.', 'Nobody sits down', 'until the last stroke.'].forEach((t, i) =>
        tx(g, t, w / 2, 88 + i * 33 - (i === 4 ? 7 : 0), w * 0.86, 21, F.cp, 700, INK),
      );
      hand(g, ['E. Calloway, sexton'], 52, h - 44, w * 0.72, 20, 20);
    },
  ],
  tally: [704, 0, 320, 400, tally(false)],
  tally2: [704, 400, 320, 432, tally(true)],
  uphill: [
    448,
    320,
    128,
    64,
    (g, w, h) => {
      paper(g, w, h, '#e6cf98', 4);
      dot(g, 12, h / 2, 5, 5, '#5a4428');
      tx(g, 'Up the hill', w / 2 + 6, h * 0.54, w * 0.76, 22, F.mk, 400, INK);
    },
  ],
  ormsby: [
    224,
    928,
    112,
    96,
    (g, w, h) => {
      paper(g, w, h, '#efe6cc', 5);
      g.strokeStyle = '#8a2f2c';
      g.lineWidth = 2;
      g.strokeRect(5, 5, w - 10, h - 10);
      tx(g, 'BACK IN', w / 2, 24, w - 24, 17, F.cap, 400, '#8a2f2c');
      tx(g, 'FIVE MINUTES', w / 2, 46, w - 20, 17, F.cap, 400, '#8a2f2c');
      tx(g, 'O. Ormsby, Mgr.', w / 2, 74, w - 22, 17, F.mk, 400, INK);
    },
  ],
  l_wren: [576, 320, 128, 48, label('Wren')],
  l_da: [576, 368, 128, 48, label('Da')],
  // a crate has a right way up. This one has been the other way since 1949
  sideup: [
    448,
    384,
    128,
    64,
    (g, w, h) => {
      tx(g, 'THIS SIDE UP', w * 0.56, h * 0.36, w * 0.8, 20, F.ov, 800, 'rgba(28,24,20,.82)');
      tx(g, 'lamp glass', w * 0.56, h * 0.74, w * 0.7, 17, F.ov, 600, 'rgba(28,24,20,.7)');
      line(g, 11, h - 8, 11, 14, 'rgba(28,24,20,.82)', 5);
      line(g, 3, 22, 11, 10, 'rgba(28,24,20,.82)', 4);
      line(g, 19, 22, 11, 10, 'rgba(28,24,20,.82)', 4);
    },
  ],
  box: [
    448,
    448,
    128,
    64,
    (g, w, h) => {
      tx(g, 'Wren', w / 2, h * 0.34, w * 0.8, 30, F.mk, 400, 'rgba(34,18,8,.9)');
      tx(g, 'not to be moved', w / 2, h * 0.76, w * 0.84, 15, F.mk, 400, 'rgba(34,18,8,.8)');
    },
  ],
  // sixty-two years of two feet, one a little behind the other
  worn: [
    576,
    416,
    128,
    128,
    (g, w, h) => {
      for (const [x, y, a] of [
        [0.33, 0.42, -0.16],
        [0.66, 0.56, 0.12],
      ]) {
        g.save();
        g.translate(w * x, h * y);
        g.rotate(a);
        g.scale(1, 1.9);
        const q = g.createRadialGradient(0, 0, 3, 0, 0, 24);
        q.addColorStop(0, 'rgba(172,130,84,.5)');
        q.addColorStop(0.6, 'rgba(160,120,78,.28)');
        q.addColorStop(1, 'rgba(160,120,78,0)');
        g.fillStyle = q;
        g.fillRect(-26, -26, 52, 52);
        g.restore();
      }
    },
  ],
  // one line for every year, all of them at the same height, until the wood is worn
  heights: [
    448,
    544,
    256,
    224,
    (g, w, h) => {
      const r = rng(35),
        m = h * 0.5;
      const q = g.createLinearGradient(0, m - 13, 0, m + 13);
      q.addColorStop(0, 'rgba(60,40,24,0)');
      q.addColorStop(0.5, 'rgba(40,28,20,.62)');
      q.addColorStop(1, 'rgba(60,40,24,0)');
      g.fillStyle = q;
      g.fillRect(20, m - 13, w - 40, 26);
      for (let i = 0; i < 35; i++) pencil(g, r.r(16, 44), m + r.r(-3.4, 3.4), w - r.r(14, 60), m + r.r(-3.4, 3.4), r.r(1, 2.2));
      // the years stand round it wherever there was room
      for (let i = 0; i < 35; i++) {
        const up = i % 2 ? -1 : 1,
          c = Math.floor(i / 2) % 6,
          l = Math.floor(i / 12);
        tx(
          g,
          i ? '’' + (51 + i) : '1951',
          30 + c * 38 + l * 8,
          m + up * (21 + l * 19),
          60,
          i ? 15 : 19,
          F.mk,
          400,
          `rgba(52,50,58,${0.86 - l * 0.14})`,
          'center',
        );
      }
      // somebody else stood here once, on the same day, and was a finger taller. One line was enough for her
      pencil(g, 30, 14, 150, 13, 2);
      tx(g, 'Ada', 186, 13, 60, 22, F.mk, 400, LEAD, 'center');
    },
  ],
  // where a lamp stood for thirty-odd years: round, and clean
  lampring: [
    192,
    640,
    64,
    64,
    (g, w, h) => {
      const q = g.createRadialGradient(w / 2, h / 2, 17, w / 2, h / 2, 32);
      q.addColorStop(0, 'rgba(214,196,150,.85)');
      q.addColorStop(0.18, 'rgba(120,96,60,.8)');
      q.addColorStop(0.34, 'rgba(196,184,150,.5)');
      q.addColorStop(1, 'rgba(196,184,150,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      dot(g, w / 2, h / 2, 16.5, 16.5, 'rgba(92,60,34,.7)');
    },
  ],
  // how high it stood for a while, and what it left when it went down again
  tide: [
    256,
    640,
    192,
    64,
    (g, w, h) => {
      const r = rng(9);
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, 'rgba(110,100,70,0)');
      q.addColorStop(0.16, 'rgba(96,84,54,.6)');
      q.addColorStop(0.22, 'rgba(126,116,84,.34)');
      q.addColorStop(1, 'rgba(126,120,92,.12)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(90,82,56,${r.r(0.05, 0.22)})`;
        g.fillRect(r() * w, 6 + r() * r() * h * 0.9, r.r(1, 5), r.r(1, 3));
      }
    },
  ],
  wrenc: [
    0,
    640,
    192,
    64,
    (g, w, h) => {
      // scratched with a compass, then gone over in ink
      tx(g, 'Wren C.', w / 2 + 1.5, h * 0.52 + 1.5, w * 0.84, 40, F.mk, 400, 'rgba(250,225,180,.35)');
      tx(g, 'Wren C.', w / 2, h * 0.52, w * 0.84, 40, F.mk, 400, 'rgba(30,18,10,.88)');
    },
  ],
  // beside the church door
  service: [
    704,
    832,
    320,
    192,
    (g, w, h) => {
      fill(g, w, h, '#efe8d4');
      g.strokeStyle = '#2f4a4a';
      g.lineWidth = 6;
      g.strokeRect(8, 8, w - 16, h - 16);
      tx(g, 'LAST SERVICE', w / 2, 38, w * 0.8, 31, F.ov, 800, '#2f4a4a');
      tx(g, 'Sunday, October 21, ten o’clock', w / 2, 66, w * 0.84, 19, F.ov, 600, INK);
      line(g, 40, 82, w - 40, 82, '#2f4a4a', 1.6);
      tx(g, 'The churchyard went up in September.', w / 2, 104, w * 0.84, 19, F.ov, 600, INK);
      tx(g, 'All 61, in the same order.', w / 2, 128, w * 0.7, 19, F.ov, 600, INK);
      tx(g, 'We follow Sunday.', w / 2, 160, w * 0.6, 26, F.cap, 400, '#7a2f24');
      const r = rng(61);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(90,70,40,${r.r(0.02, 0.08)})`;
        g.fillRect(r() * w, r() * h, r.r(2, 30), r.r(1, 3));
      }
    },
  ],
  // a rectangle where the grass is younger. White, to be tinted
  plot: [
    224,
    704,
    112,
    224,
    (g, w, h) => {
      const r = rng(3);
      for (let i = 0; i < 1500; i++) {
        const x = r() * w,
          y = r() * h,
          e = Math.min(x, w - x, (y * w) / h, ((h - y) * w) / h) / (w * 0.5),
          k = Math.min(1, e * 5);
        g.fillStyle = `rgba(${r.i(200, 255)},${r.i(200, 255)},${r.i(190, 250)},${0.34 * k})`;
        g.fillRect(x - 2, y - 4, r.r(2, 6), r.r(3, 10));
      }
    },
  ],
  // the window behind the altar: 1889, paid for by the lamplighters' society. A lamp, and round it moths
  altarglass: [
    0,
    704,
    224,
    320,
    (g, w, h) => {
      const lead = '#1a1a1c',
        rays = ['#f2c14e', '#e8a03c', '#f6d67c', '#dd8a34'];
      fill(g, w, h, '#274a6a');
      const cx = w / 2,
        cy = h * 0.44;
      const wedge = (a0: number, a1: number, R: number, c: string) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
        g.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
        g.closePath();
        g.fill();
        g.strokeStyle = lead;
        g.lineWidth = 3;
        g.stroke();
      };
      const n = 16,
        sky = ['#2f5f86', '#3f7a94', '#274a6a', '#4a6f9a', '#36648c'];
      for (let i = 0; i < n; i++) wedge((i / n) * TAU, ((i + 1) / n) * TAU, 260, sky[(i * 3) % 5]);
      for (let i = 0; i < n; i++) wedge(((i + 0.5) / n) * TAU, ((i + 1.5) / n) * TAU, 84, rays[(i * 3) % 4]);
      dot(g, cx, cy, 47, 47, lead);
      dot(g, cx, cy, 44, 44, '#fbeab0');
      // the lamp
      g.fillStyle = lead;
      g.fillRect(cx - 5, cy + 22, 10, 150);
      g.beginPath();
      g.moveTo(cx - 22, cy + 24);
      g.lineTo(cx + 22, cy + 24);
      g.lineTo(cx + 15, cy + 32);
      g.lineTo(cx - 15, cy + 32);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(cx - 26, cy - 20);
      g.lineTo(cx, cy - 42);
      g.lineTo(cx + 26, cy - 20);
      g.closePath();
      g.fill();
      dot(g, cx, cy + 4, 13, 19, '#fff8dc');
      // water below it, in long pieces
      for (let i = 0; i < 4; i++) {
        g.fillStyle = ['#2c6a72', '#3f8a86', '#255862', '#1f4a58'][i];
        g.fillRect(0, h * (0.76 + i * 0.06), w, h * 0.06);
        line(g, 0, h * (0.76 + i * 0.06), w, h * (0.76 + i * 0.06), lead, 3);
      }
      // and the moths, nine of them, cut out of milk glass
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.35,
          R = 70 + (i % 3) * 15;
        g.save();
        g.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R * 1.12);
        g.rotate(a + Math.PI / 2 + (i % 2 ? 0.3 : -0.25));
        for (const s of [1, -1]) {
          g.fillStyle = '#f6efdc';
          g.beginPath();
          g.moveTo(0, -3);
          g.quadraticCurveTo(s * 14, -15, s * 19, -5);
          g.quadraticCurveTo(s * 15, 6, s * 3, 4);
          g.quadraticCurveTo(s * 10, 12, s * 4, 14);
          g.closePath();
          g.fill();
          g.strokeStyle = lead;
          g.lineWidth = 1.8;
          g.stroke();
        }
        dot(g, 0, 2, 2.2, 8, lead);
        g.restore();
      }
      g.strokeStyle = lead;
      g.lineWidth = 9;
      g.strokeRect(0, 0, w, h);
      line(g, 0, h * 0.16, w, h * 0.16, 'rgba(26,26,28,.8)', 2.5);
      line(g, 0, h * 0.62, w, h * 0.62, 'rgba(26,26,28,.8)', 2.5);
    },
  ],
} satisfies Record<string, Cell>);
/** the numbers on the wall of the ringing room, for whoever has to say them */
export const stillHere = COUNT;

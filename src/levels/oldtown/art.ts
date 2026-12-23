// Everything that is painted, printed or written in Old Marrow, on one sheet, so that all of it together is a single draw call.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat, glow } from '../../gfx/materials';
import { paint, fit, F, age } from '../../kit/signs';
import { PI, rng, TAU } from '../../core/util';
export type G = CanvasRenderingContext2D;
export type Cell = [x: number, y: number, w: number, h: number, f: (g: G, w: number, h: number) => void];
const S = 2048,
  S2 = 1024,
  S3 = 1024,
  CREAM = '#efe6cf';
export const INK = '#231c14';
export const fill = (g: G, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
export const line = (g: G, x0: number, y0: number, x1: number, y1: number, c = INK, l = 2) => {
  g.strokeStyle = c;
  g.lineWidth = l;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
};
/** a line of text, sized to fit */
export const tx = (g: G, t: string, x: number, y: number, w: number, px: number, f = F.ov, wt = 800, c?: string, a?: CanvasTextAlign) => {
  if (c) g.fillStyle = c;
  fit(g, t, x, y, w, px, f, wt, a);
};
export const dot = (g: G, x: number, y: number, rx: number, ry: number, c: string, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  g.fill();
};
/** what you see of a lamp in a window from the street: a curtain, a shade, a sill */
const pane = (cur: string, wall: string, k: 'lamp' | 'low' | 'drawn' | 'none' | 'two') => (g: G, w: number, h: number) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, wall);
  q.addColorStop(1, '#2a1408');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const at = (x: number, y: number, s: number) => {
    const r = g.createRadialGradient(x, y, 2, x, y, w * 0.72 * s);
    r.addColorStop(0, 'rgba(255,238,190,1)');
    r.addColorStop(0.16, 'rgba(255,205,122,.92)');
    r.addColorStop(0.5, 'rgba(232,140,56,.5)');
    r.addColorStop(1, 'rgba(120,50,16,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff0c8';
    g.beginPath();
    g.moveTo(x - 17 * s, y - 20 * s);
    g.lineTo(x + 17 * s, y - 20 * s);
    g.lineTo(x + 29 * s, y + 16 * s);
    g.lineTo(x - 29 * s, y + 16 * s);
    g.fill();
    g.fillStyle = '#5a2c12';
    g.fillRect(x - 3 * s, y + 16 * s, 6 * s, 20 * s);
    g.fillRect(x - 13 * s, y + 36 * s, 26 * s, 8 * s);
  };
  if (k === 'lamp') at(w * 0.52, h * 0.66, 1);
  if (k === 'low') at(w * 0.4, h * 0.72, 0.86);
  if (k === 'two') {
    at(w * 0.35, h * 0.7, 0.8);
    at(w * 0.7, h * 0.62, 0.6);
  }
  const o = k === 'drawn' ? 0.5 : 0.27;
  for (const s of [0, 1])
    for (let i = 0; i < 9; i++) {
      const a = (w * o * i) / 9;
      g.globalAlpha = k === 'drawn' ? 0.5 + 0.22 * (i % 2) : 0.74 + 0.2 * (i % 2);
      g.fillStyle = cur;
      g.fillRect(s ? w - a - (w * o) / 9 : a, 0, (w * o) / 9 + 0.6, h);
    }
  g.globalAlpha = 0.9;
  g.fillStyle = cur;
  g.fillRect(0, 0, w, h * 0.1);
  g.globalAlpha = 1;
  if (k === 'drawn') {
    const r = g.createRadialGradient(w / 2, h * 0.6, 4, w / 2, h * 0.6, w * 0.8);
    r.addColorStop(0, 'rgba(255,196,110,.85)');
    r.addColorStop(1, 'rgba(120,50,20,.1)');
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  g.fillStyle = '#1c0e06';
  g.fillRect(0, h - 7, w, 7);
};
export const paper = (g: G, w: number, h: number, c = '#e9dfc4', s = 1) => {
  fill(g, w, h, c);
  age(g, w, h, 0.7, s);
};
/** handwriting, a few lines */
export const hand = (g: G, ls: string[], x: number, y: number, w: number, px: number, lh: number, c = '#2a2f52') =>
  ls.forEach((l, i) => tx(g, l, x, y + i * lh, w, px, F.mk, 400, c, 'left'));
const envelope = (to: string[], stamp: string, n: string) => (g: G, w: number, h: number) => {
  paper(g, w, h, '#efe4c8', to[1].length);
  g.strokeStyle = 'rgba(90,60,30,.25)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, w - 2, h - 2);
  g.fillStyle = stamp;
  g.fillRect(w - 38, 9, 28, 34);
  g.strokeStyle = '#f7f0dc';
  g.lineWidth = 2;
  g.strokeRect(w - 36, 11, 24, 30);
  tx(g, '3¢', w - 24, 27, 22, 15, F.ov, 800, '#f7f0dc');
  hand(g, to, 26, h * 0.5, w * 0.8, 19, 21);
  tx(g, n, 12, 18, 60, 12, F.mk, 400, '#7a6a58', 'left');
};
const card =
  (a: string, b: string, c = CREAM, f = INK) =>
  (g: G, w: number, h: number) => {
    fill(g, w, h, c);
    g.strokeStyle = '#a83a2c';
    g.lineWidth = 3;
    g.strokeRect(3, 3, w - 6, h - 6);
    tx(g, a, w / 2, h * 0.29, w * 0.86, 21, F.ov, 800, f);
    tx(g, b, w / 2, h * 0.67, w * 0.84, 33, F.cap, 400, '#a83a2c');
  };
const plate =
  (t: string, c = '#e8dcbc') =>
  (g: G, w: number, h: number) => {
    fill(g, w, h, c);
    g.strokeStyle = '#4a3524';
    g.lineWidth = 5;
    g.strokeRect(3, 3, w - 6, h - 6);
    tx(g, t, w / 2, h * 0.55, w * 0.86, 38, F.cap, 400, '#3a2a1c');
    age(g, w, h, 0.5, t.length);
  };
const enamel =
  (t: string, c = '#23405a') =>
  (g: G, w: number, h: number) => {
    fill(g, w, h, c);
    g.strokeStyle = '#efe6d0';
    g.lineWidth = 4;
    g.strokeRect(5, 5, w - 10, h - 10);
    tx(g, t, w / 2, h * 0.55, w * 0.84, 36, F.ov, 800, '#efe6d0');
  };
const quilt =
  (a: string[], seed: number) =>
  (g: G, w: number, h: number): void => {
    const r = rng(seed),
      n = 6,
      s = w / n;
    fill(g, w, h, '#e6dcc4');
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = i * s,
          y = j * s,
          c = r.pick(a),
          d = r.pick(a);
        g.fillStyle = c;
        g.fillRect(x + 2, y + 2, s - 4, s - 4);
        g.fillStyle = (i + j) % 2 ? '#efe6d2' : d;
        g.beginPath();
        g.moveTo(x + s / 2, y + 4);
        g.lineTo(x + s - 4, y + s / 2);
        g.lineTo(x + s / 2, y + s - 4);
        g.lineTo(x + 4, y + s / 2);
        g.fill();
        g.fillStyle = c;
        g.fillRect(x + s * 0.38, y + s * 0.38, s * 0.24, s * 0.24);
      }
    g.strokeStyle = 'rgba(60,40,20,.22)';
    g.lineWidth = 1;
    g.setLineDash([3, 3]);
    for (let i = 0; i <= n; i++) {
      g.beginPath();
      g.moveTo(i * s, 0);
      g.lineTo(i * s, h);
      g.moveTo(0, i * s);
      g.lineTo(w, i * s);
      g.stroke();
    }
    g.setLineDash([]);
  };
const goods =
  (seed: number, rows: number, cols: string[], tint = '#4a2f1a') =>
  (g: G, w: number, h: number) => {
    const r = rng(seed),
      q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#9a7a4c');
    q.addColorStop(1, '#4a3018');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let s = 0; s < rows; s++) {
      const y = ((s + 1) * h) / rows - 10;
      let x = 8;
      while (x < w - 34) {
        const k = r(),
          c = r.pick(cols),
          n = r.i(1, 5),
          bw = r.r(20, 44),
          bh = r.r(0.4, 0.8) * (h / rows - 14);
        for (let i = 0; i < n && x < w - 34; i++) {
          if (k < 0.4) {
            // tins with a paper band
            g.fillStyle = '#b8b4a4';
            g.fillRect(x, y - bh, bw, bh);
            g.fillStyle = c;
            g.fillRect(x, y - bh * 0.86, bw, bh * 0.7);
            dot(g, x + bw / 2, y - bh * 0.5, bw * 0.26, bh * 0.16, '#f1e6c8');
            g.fillStyle = 'rgba(255,255,255,.22)';
            g.fillRect(x + bw * 0.16, y - bh, bw * 0.12, bh);
          } else if (k < 0.62) {
            // bottles
            g.fillStyle = c;
            g.fillRect(x + 4, y - bh * 0.7, bw * 0.55, bh * 0.7);
            g.fillRect(x + 4 + bw * 0.17, y - bh, bw * 0.2, bh * 0.4);
            g.fillStyle = '#efe6cf';
            g.fillRect(x + 4, y - bh * 0.5, bw * 0.55, bh * 0.26);
          } else if (k < 0.85) {
            // boxes
            g.fillStyle = c;
            g.fillRect(x, y - bh, bw - 2, bh);
            g.fillStyle = 'rgba(255,248,225,.8)';
            g.fillRect(x + 4, y - bh * 0.78, bw - 10, bh * 0.2);
            g.fillStyle = 'rgba(0,0,0,.3)';
            g.fillRect(x + 4, y - bh * 0.42, bw - 10, 3);
            g.fillRect(x + 4, y - bh * 0.3, bw - 16, 3);
          } else {
            // bolts of cloth
            g.fillStyle = c;
            g.fillRect(x, y - 15 * (i + 1), bw * 1.7, 13);
            g.fillStyle = 'rgba(0,0,0,.2)';
            g.fillRect(x, y - 15 * (i + 1) + 9, bw * 1.7, 3);
            if (i < n - 1) continue;
            x += bw * 0.7;
          }
          x += bw + 2;
        }
        x += r.r(4, 18);
      }
      g.fillStyle = tint;
      g.fillRect(0, y, w, 10);
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(0, y + 10, w, 12);
    }
    g.fillStyle = 'rgba(24,10,2,.22)';
    g.fillRect(0, 0, w, 26);
  };
const poster = (bg: string, fg: string, t: string[], art: (g: G, w: number, h: number) => void, foot: string) => (g: G, w: number, h: number) => {
  fill(g, w, h, bg);
  art(g, w, h);
  t.forEach((l, i) => tx(g, l, w / 2, h * 0.66 + i * 40, w * 0.88, 44, F.cap, 400, fg));
  g.fillStyle = fg;
  g.fillRect(0, h - 40, w, 40);
  tx(g, foot, w / 2, h - 19, w * 0.88, 20, F.ov, 800, bg);
  age(g, w, h, 0.6, t[0].length);
};
/* ---- the sheet ---- */
const DAY = '"Overpass"';
const CELLS: Record<string, Cell> = {
  halvorsen: [
    0,
    0,
    1024,
    128,
    (g, w, h) => {
      fill(g, w, h, '#2f5a4a');
      g.strokeStyle = '#d8b45a';
      g.lineWidth = 4;
      g.strokeRect(9, 9, w - 18, h - 18);
      tx(g, 'Halvorsen’s', w * 0.37, h * 0.54, w * 0.52, 92, F.cap, 400, '#f0dfae');
      tx(g, 'Dry goods', w * 0.8, h * 0.34, w * 0.3, 34, F.ov, 800, '#f0dfae');
      tx(g, 'and post office', w * 0.8, h * 0.68, w * 0.3, 34, F.ov, 800, '#f0dfae');
    },
  ],
  lyric: [
    1024,
    0,
    512,
    128,
    (g, w, h) => {
      fill(g, w, h, '#7a2a2c');
      [...'LYRIC'].forEach((c, i) => {
        tx(g, c, w * (0.14 + i * 0.18) + 3, h * 0.55 + 4, 90, 108, F.cap, 400, '#3a0f12');
        tx(g, c, w * (0.14 + i * 0.18), h * 0.55, 90, 108, F.cap, 400, '#f5e2b4');
      });
    },
  ],
  creamery: [
    1536,
    0,
    512,
    128,
    (g, w, h) => {
      fill(g, w, h, '#e7ddc0');
      g.fillStyle = '#3f6a78';
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h - 10, w, 10);
      tx(g, 'Marrow Creamery', w / 2, h * 0.47, w * 0.9, 62, F.cap, 400, '#2f5564');
      tx(g, 'milk  butter  and that is all', w / 2, h * 0.8, w * 0.7, 20, F.ov, 800, '#2f5564');
    },
  ],
  marquee: [
    0,
    128,
    1024,
    160,
    (g, w, h) => {
      fill(g, w, h, '#efe9d6');
      for (let i = 1; i < 3; i++) line(g, 0, (h * i) / 3, w, (h * i) / 3, 'rgba(60,40,30,.35)', 3);
      g.fillStyle = '#8c2420';
      [
        ['FINAL WEEK   EVERY SEAT MUST GO', 0.18],
        ['THE TENANT OF PIER NINE', 0.52],
        ['SAT 7 AND 9   SUNDAY WE ARE MOVING', 0.85],
      ].forEach(([t, y]) => tx(g, t as string, w / 2, h * (y as number), w * 0.94, 46, F.ov, 800));
    },
  ],
  barber: [
    1024,
    128,
    512,
    96,
    (g, w, h) => {
      fill(g, w, h, '#e9e2d0');
      tx(g, 'V. Rautio, Barber', w / 2, h * 0.42, w * 0.86, 50, F.cap, 400, '#8c2f28');
      tx(g, 'haircut 75¢   shave 40¢   talk is free', w / 2, h * 0.8, w * 0.84, 20, F.ov, 800, '#2f3f5a');
    },
  ],
  church: [1024, 224, 256, 64, enamel('Church St.')],
  lake: [1280, 224, 256, 64, enamel('County Rd. 9')],
  mail: [
    1536,
    128,
    256,
    96,
    (g, w, h) => {
      fill(g, w, h, '#46583a');
      tx(g, 'MAIL', w / 2, h * 0.55, w * 0.7, 74, F.ov, 800, '#e4dcb8');
    },
  ],
  times: [
    1792,
    128,
    128,
    160,
    (g, w, h) => {
      paper(g, w, h, '#efe8d2', 3);
      tx(g, 'Mail goes', w / 2, 24, w * 0.86, 22, F.ov, 800, INK);
      tx(g, '8 in the morning', w / 2, 56, w * 0.88, 17, F.ov, 600);
      tx(g, '4 in the afternoon', w / 2, 78, w * 0.88, 17, F.ov, 600);
      line(g, 14, 98, w - 14, 98, '#a83a2c', 3);
      tx(g, 'Sunday 28th', w / 2, 116, w * 0.86, 18, F.mk, 400, '#a83a2c');
      tx(g, 'last collection', w / 2, 138, w * 0.86, 18, F.mk, 400, '#a83a2c');
    },
  ],
  open: [
    1920,
    128,
    128,
    80,
    (g, w, h) => {
      fill(g, w, h, '#efe6cf');
      tx(g, 'OPEN', w / 2, h * 0.54, w * 0.86, 44, F.ov, 800, '#2f5a4a');
    },
  ],
  closed: [
    1920,
    208,
    128,
    80,
    (g, w, h) => {
      fill(g, w, h, '#efe6cf');
      tx(g, 'CLOSED', w / 2, h * 0.36, w * 0.86, 30, F.ov, 800, '#8c2f28');
      tx(g, 'thank you for 41 years', w / 2, h * 0.74, w * 0.9, 13, F.mk, 400, INK);
    },
  ],
  board: [
    0,
    288,
    640,
    384,
    (g, w, h) => {
      fill(g, w, h, '#a8845a');
      const r = rng(9);
      for (let i = 0; i < 3200; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(60,34,14,.2)' : 'rgba(255,226,170,.16)';
        g.fillRect(r() * w, r() * h, 2, 2);
      }
      const pin = (x: number, y: number, a: number, W: number, H: number, c: string, f: () => void) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillStyle = 'rgba(30,14,4,.35)';
        g.fillRect(4, 5, W, H);
        g.fillStyle = c;
        g.fillRect(0, 0, W, H);
        f();
        dot(g, W / 2, 8, 5, 5, '#b8382a');
        g.restore();
      };
      pin(26, 22, -0.02, 252, 336, '#f1e4bd', () => {
        g.fillStyle = '#a83a2c';
        g.fillRect(12, 20, 228, 62);
        tx(g, 'HARVEST DANCE', 126, 52, 214, 34, F.cap, 400, '#f8eccb');
        tx(g, 'Grange Hall', 126, 106, 210, 30, F.cap, 400, INK);
        tx(g, 'Saturday, October 27, 1951', 126, 136, 214, 19, F.ov, 800);
        tx(g, 'eight until the lamps go out', 126, 158, 214, 17, F.ov, 600);
        // two people dancing, cut out of black paper
        for (const [x, s] of [
          [104, 1],
          [148, -1],
        ]) {
          dot(g, x, 186, 9, 10, INK);
          g.fillStyle = INK;
          g.beginPath();
          g.moveTo(x - 9, 198);
          g.lineTo(x + 9, 198);
          g.lineTo(x + (s < 0 ? 24 : 8), 252);
          g.lineTo(x - (s < 0 ? 4 : 10), 252);
          g.fill();
          line(g, x, 208, 126, 206, INK, 6);
        }
        tx(g, 'Music by the Marrow Five', 126, 274, 214, 19, F.ov, 800);
        tx(g, '(there are four)', 126, 294, 214, 15, F.ov, 600);
        tx(g, 'Bring a chair. Ours are packed.', 126, 318, 220, 17, F.mk, 400, '#a83a2c');
      });
      pin(300, 26, 0.025, 306, 128, '#efe9da', () => {
        tx(g, 'LAST TRUCK', 153, 38, 270, 36, F.ov, 800, INK);
        tx(g, 'Sunday night, a quarter to twelve.', 153, 70, 280, 19, F.ov, 600);
        tx(g, 'Give your name to the young man with the list.', 153, 92, 286, 15, F.ov, 600);
        tx(g, 'It will not wait.', 153, 113, 286, 17, F.ov, 800);
      });
      pin(306, 176, -0.03, 138, 96, '#f3d7c4', () =>
        hand(g, ['LOST', 'one red mitten', 'left hand', 'ask for Wren'], 12, 26, 116, 19, 20, '#8c2f28'),
      );
      pin(462, 172, 0.04, 148, 92, '#dfe6d6', () => hand(g, ['FREE', 'one barn', 'you carry it'], 14, 30, 122, 22, 24, '#2f4a34'));
      pin(312, 290, 0.03, 148, 76, '#f0e6cc', () => hand(g, ['Piano lessons', 'moved up the hill', 'so has the piano'], 10, 24, 130, 16, 18));
      pin(480, 284, -0.05, 128, 82, '#f6efdd', () => hand(g, ['Whoever has', 'my ladder,', 'KEEP IT.', 'A. Aho'], 10, 22, 108, 16, 17, '#2a1c14'));
    },
  ],
  dial: [
    640,
    288,
    384,
    384,
    (g, w) => {
      const c = w / 2;
      g.clearRect(0, 0, w, w);
      fill(g, w, w, '#d8cfb4');
      dot(g, c, c, 188, 188, '#3a2c1c');
      dot(g, c, c, 178, 178, '#f3ecd4');
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        line(
          g,
          c + Math.sin(a) * (i % 5 ? 164 : 156),
          c - Math.cos(a) * (i % 5 ? 164 : 156),
          c + Math.sin(a) * 172,
          c - Math.cos(a) * 172,
          INK,
          i % 5 ? 2 : 6,
        );
      }
      const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      R.forEach((t, i) => {
        const a = (i / 12) * TAU;
        g.save();
        g.translate(c + Math.sin(a) * 130, c - Math.cos(a) * 130);
        g.rotate(a);
        g.font = `800 40px Georgia, ${DAY}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = INK;
        g.fillText(t, 0, 2);
        g.restore();
      });
    },
  ],
  film1: [
    1024,
    288,
    256,
    384,
    poster(
      '#1f3f52',
      '#f2d9a0',
      ['The Tenant', 'of Pier Nine'],
      (g, w, h) => {
        // the last house on the pier, and the tide standing at its door like somebody with a question
        dot(g, w * 0.7, h * 0.17, 34, 34, '#e8b45a');
        g.fillStyle = '#14303f';
        for (let i = 0; i < 6; i++) g.fillRect(0, h * 0.42 + i * 13, w, 7);
        g.fillStyle = '#0c1c26';
        g.fillRect(0, h * 0.38, w * 0.74, 9);
        for (let i = 0; i < 5; i++) g.fillRect(12 + i * 42, h * 0.38, 7, 74);
        g.fillRect(w * 0.34, h * 0.24, 74, 54);
        g.beginPath();
        g.moveTo(w * 0.34 - 10, h * 0.24);
        g.lineTo(w * 0.34 + 37, h * 0.24 - 32);
        g.lineTo(w * 0.34 + 84, h * 0.24);
        g.fill();
        g.fillStyle = '#f7dc9a';
        g.fillRect(w * 0.34 + 12, h * 0.27, 18, 20);
        g.fillStyle = '#7a2a2c';
        g.fillRect(w * 0.34 + 44, h * 0.265, 18, 43);
        tx(g, '9', w * 0.34 + 53, h * 0.3, 16, 18, F.cap, 400, '#f7dc9a');
      },
      'he always paid the rent. in fish',
    ),
  ],
  film2: [
    1280,
    288,
    256,
    384,
    poster(
      '#c9502c',
      '#f7ecd0',
      ['Nine Miles', 'to Supper'],
      (g, w, h) => {
        g.fillStyle = '#e9a04a';
        g.fillRect(0, 0, w, h * 0.3);
        g.fillStyle = '#6a2416';
        g.beginPath();
        g.moveTo(w * 0.4, h * 0.3);
        g.lineTo(w * 0.6, h * 0.3);
        g.lineTo(w, h * 0.6);
        g.lineTo(0, h * 0.6);
        g.fill();
        dot(g, w * 0.5, h * 0.36, 9, 11, '#1c0f0a');
        g.fillStyle = '#1c0f0a';
        g.fillRect(w * 0.5 - 9, h * 0.39, 18, 38);
        g.fillRect(w * 0.5 - 22, h * 0.44, 12, 22);
      },
      'a picture with a dog in it',
    ),
  ],
  film3: [
    1536,
    288,
    256,
    384,
    poster(
      '#efe3c6',
      '#8c2f3a',
      ['Keep Mine Warm'],
      (g, w, h) => {
        dot(g, w * 0.5, h * 0.28, 60, 78, '#c98a5c');
        dot(g, w * 0.5, h * 0.17, 66, 40, '#4a1f1c');
        dot(g, w * 0.41, h * 0.27, 6, 7, '#2a1814');
        dot(g, w * 0.59, h * 0.27, 6, 7, '#2a1814');
        dot(g, w * 0.5, h * 0.37, 20, 7, '#a8322a');
        tx(g, 'laughs! tears! a canoe!', w / 2, h * 0.55, w * 0.86, 20, F.mk, 400, '#2f4a5a');
      },
      'back by popular demand (one letter)',
    ),
  ],
  pumpface: [
    1792,
    288,
    128,
    192,
    (g, w, h) => {
      fill(g, w, h, '#f0e8d2');
      dot(g, w / 2, 58, 46, 46, INK);
      dot(g, w / 2, 58, 41, 41, '#f7f0dc');
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        tx(g, '' + i, w / 2 + Math.sin(a) * 31, 59 - Math.cos(a) * 31, 14, 12, F.ov, 800, INK);
      }
      line(g, w / 2, 58, w / 2 - 22, 40, '#b8382a', 4);
      tx(g, 'Tamarack', w / 2, 126, w * 0.86, 27, F.cap, 400, '#2f5a4a');
      tx(g, '26¢', w / 2, 156, w * 0.8, 32, F.ov, 800, '#a83a2c');
      tx(g, 'a gallon, for now', w / 2, 179, w * 0.86, 13, F.ov, 600, INK);
    },
  ],
  globe: [
    1920,
    288,
    128,
    128,
    (g, w) => {
      fill(g, w, w, '#fff3d4');
      g.strokeStyle = '#2f5a4a';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(w / 2, w / 2, 54, 0, TAU);
      g.stroke();
      g.fillStyle = '#2f5a4a';
      for (const [y, k] of [
        [30, 13],
        [42, 20],
        [56, 27],
      ]) {
        g.beginPath();
        g.moveTo(w / 2, y - 14);
        g.lineTo(w / 2 + k, y + 14);
        g.lineTo(w / 2 - k, y + 14);
        g.fill();
      }
      g.fillRect(w / 2 - 3, 68, 6, 10);
      tx(g, 'Tamarack', w / 2, 92, 84, 19, F.cap, 400, '#a83a2c');
    },
  ],
  calendar: [
    1920,
    416,
    128,
    160,
    (g, w, h) => {
      paper(g, w, h, '#f1ead6', 5);
      g.fillStyle = '#2f5a4a';
      g.fillRect(0, 0, w, 34);
      tx(g, 'OCTOBER 1951', w / 2, 18, w * 0.9, 17, F.ov, 800, '#f1ead6');
      for (let d = 1; d <= 31; d++) {
        const i = d,
          x = 11 + (i % 7) * 17.5,
          y = 50 + Math.floor(i / 7) * 21;
        tx(g, '' + d, x, y, 14, 11, F.ov, 600, d === 28 ? '#b8382a' : INK);
        if (d < 23) line(g, x - 6, y + 5, x + 6, y - 5, 'rgba(60,60,120,.6)', 1.6);
        if (d === 23) {
          g.strokeStyle = '#b8382a';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(x, y, 9, 0, TAU);
          g.stroke();
        }
      }
      tx(g, 'we go', 64, 138, 80, 13, F.mk, 400, '#b8382a');
      tx(g, 'Holmquist’s  Feed & Seed', 64, 153, 112, 9, F.ov, 800, '#2f5a4a');
    },
  ],
  hymns: [
    1792,
    480,
    128,
    192,
    (g, w, h) => {
      fill(g, w, h, '#4a3524');
      tx(g, 'HYMNS', w / 2, 26, w * 0.8, 24, F.ov, 800, '#e8d8a8');
      ['1951', '36', '—', '1'].forEach((t, i) => {
        g.fillStyle = '#efe6cf';
        g.fillRect(20, 48 + i * 35, w - 40, 29);
        tx(g, t, w / 2, 64 + i * 35, w * 0.6, 24, F.ov, 800, INK);
      });
    },
  ],
  paneA: [0, 672, 192, 256, pane('#7a3f2c', '#8a5a34', 'lamp')],
  paneB: [192, 672, 192, 256, pane('#4a5a4a', '#8a6a3c', 'low')],
  paneC: [384, 672, 192, 256, pane('#a88a5a', '#8c4f30', 'two')],
  paneD: [576, 672, 192, 256, pane('#b8763c', '#5a2c14', 'drawn')],
  quiltA: [768, 672, 256, 256, quilt(['#8c3a30', '#2f5564', '#c08a3c', '#5a6a44', '#7a4a5a'], 4)],
  quiltB: [1024, 672, 256, 256, quilt(['#3f6a78', '#d0a050', '#a85a3c', '#6a7a54', '#4a4a6a'], 11)],
  runner: [
    1280,
    672,
    256,
    256,
    (g, w, h) => {
      fill(g, w, h, '#7a2f2c');
      g.fillStyle = '#c9a05a';
      for (const x of [12, w - 20]) g.fillRect(x, 0, 8, h);
      g.fillStyle = '#2f4a54';
      for (const x of [26, w - 38]) g.fillRect(x, 0, 12, h);
      for (let i = 0; i < 4; i++) {
        const y = 32 + i * 64;
        g.save();
        g.translate(w / 2, y);
        g.rotate(PI / 4);
        g.fillStyle = '#c9a05a';
        g.fillRect(-26, -26, 52, 52);
        g.fillStyle = '#7a2f2c';
        g.fillRect(-19, -19, 38, 38);
        g.fillStyle = '#2f4a54';
        g.fillRect(-10, -10, 20, 20);
        g.restore();
      }
      const r = rng(5);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
        g.fillRect(r() * w, r() * h, 2, 4);
      }
    },
  ],
  mirror: [
    1536,
    672,
    256,
    256,
    (g, w, h) => {
      // the same bathroom with the sun in it, and nobody
      const q = g.createLinearGradient(0, 0, w, 0);
      q.addColorStop(0, '#f1d9a4');
      q.addColorStop(1, '#c99a62');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e9e2cc';
      g.fillRect(0, h * 0.56, w, h * 0.44);
      line(g, 0, h * 0.56, w, h * 0.56, '#a8835a', 5);
      g.fillStyle = '#7a5434';
      g.fillRect(w * 0.6, h * 0.12, w * 0.3, h * 0.88);
      g.fillStyle = '#93683f';
      for (const y of [0.18, 0.55]) g.fillRect(w * 0.645, h * y, w * 0.21, h * 0.3);
      dot(g, w * 0.63, h * 0.6, 5, 5, '#e8c878');
      g.fillStyle = '#fff6d8';
      g.fillRect(w * 0.1, h * 0.13, w * 0.3, h * 0.33);
      line(g, w * 0.25, h * 0.13, w * 0.25, h * 0.46, '#c8b088', 5);
      line(g, w * 0.1, h * 0.29, w * 0.4, h * 0.29, '#c8b088', 5);
      g.fillStyle = 'rgba(255,246,206,.4)';
      g.beginPath();
      g.moveTo(w * 0.1, h * 0.46);
      g.lineTo(w * 0.4, h * 0.46);
      g.lineTo(w * 0.72, h);
      g.lineTo(w * 0.3, h);
      g.fill();
      g.fillStyle = '#b8483a';
      g.fillRect(w * 0.44, h * 0.42, w * 0.09, h * 0.27);
      g.fillStyle = '#e9e2cc';
      g.fillRect(w * 0.44, h * 0.62, w * 0.09, 5);
      const v = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(60,34,14,.55)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    },
  ],
  family: [
    1792,
    672,
    128,
    160,
    (g, w, h) => {
      fill(g, w, h, '#b8a57e');
      dot(g, 40, 58, 14, 17, '#3d2f20');
      g.fillStyle = '#3d2f20';
      g.fillRect(22, 74, 36, 90);
      dot(g, 88, 52, 13, 16, '#4a3a28');
      g.fillStyle = '#4a3a28';
      g.fillRect(70, 68, 38, 92);
      dot(g, 50, 106, 11, 13, '#5a4832');
      g.fillStyle = '#5a4832';
      g.fillRect(38, 118, 26, 44);
      dot(g, 82, 112, 10, 12, '#66533a');
      g.fillStyle = '#66533a';
      g.fillRect(70, 122, 25, 40);
      dot(g, 112, 142, 11, 9, '#3d2f20');
      dot(g, 119, 135, 6, 5, '#3d2f20');
    },
  ],
  sampler: [
    1920,
    672,
    128,
    160,
    (g, w, h) => {
      fill(g, w, h, '#e6dabb');
      g.strokeStyle = '#8c3a30';
      g.lineWidth = 3;
      g.setLineDash([4, 3]);
      g.strokeRect(8, 8, w - 16, h - 16);
      g.setLineDash([]);
      tx(g, 'Leave it', w / 2, 40, w * 0.8, 23, F.cap, 400, '#2f5564');
      tx(g, 'as you', w / 2, 64, w * 0.8, 23, F.cap, 400, '#2f5564');
      tx(g, 'found it', w / 2, 88, w * 0.8, 23, F.cap, 400, '#2f5564');
      g.fillStyle = '#8c3a30';
      g.fillRect(48, 114, 32, 24);
      g.beginPath();
      g.moveTo(42, 114);
      g.lineTo(64, 98);
      g.lineTo(86, 114);
      g.fill();
    },
  ],
  letterA: [0, 1184, 192, 128, envelope(['Miss Ada Virtanen', 'the new house', 'up the hill'], '#7a2f3a', '1951')],
  letterB: [192, 1184, 192, 128, envelope(['Ada Virtanen', 'Marrow, Mich.', 'on the dry side'], '#2f4a6a', '1958')],
  letterC: [384, 1184, 192, 128, envelope(['A. Virtanen', 'Up There'], '#3f5f3a', '1966')],
  letterD: [576, 1184, 192, 128, envelope(['ADA', 'please open this one'], '#8a5a2c', '1973')],
  dearAda: [
    768,
    1184,
    192,
    256,
    (g, w, h) => {
      paper(g, w, h, '#f0e6cc', 8);
      for (let i = 0; i < 9; i++) line(g, 12, 44 + i * 23, w - 12, 44 + i * 23, 'rgba(70,90,140,.25)', 1);
      hand(g, ['Dear Ada,', 'I am still not', 'sitting down.', 'How is school?', 'Did you get the', 'other letters?'], 16, 34, w * 0.84, 20, 23);
      hand(g, ['Your friend,', 'Wren'], 60, 196, w * 0.6, 20, 23);
    },
  ],
  drawA: [
    960,
    1184,
    192,
    128,
    (g, w, h) => {
      paper(g, w, h, '#efe8d4', 2);
      g.fillStyle = '#5a8aa0';
      g.fillRect(8, h * 0.45, w - 16, h * 0.46);
      g.fillStyle = '#a8483a';
      g.fillRect(60, 74, 50, 34);
      g.beginPath();
      g.moveTo(52, 74);
      g.lineTo(85, 52);
      g.lineTo(118, 74);
      g.fill();
      dot(g, 150, 88, 15, 7, '#e0a03c');
      dot(g, 150, 24, 13, 13, '#e8b83c');
      hand(g, ['our house, soon'], 14, 22, 120, 15, 14, '#2a2f52');
    },
  ],
  drawB: [
    1152,
    1184,
    192,
    128,
    (g, w, h) => {
      paper(g, w, h, '#efe8d4', 6);
      dot(g, 92, 72, 44, 24, '#7a5434');
      dot(g, 142, 56, 18, 16, '#7a5434');
      dot(g, 148, 52, 3, 3, INK);
      for (const x of [64, 82, 104, 122]) line(g, x, 88, x - 2, 112, '#7a5434', 7);
      line(g, 50, 66, 30, 44, '#7a5434', 7);
      hand(g, ['DOG'], 14, 24, 70, 22, 20, '#8c2f28');
    },
  ],
  book: [
    1344,
    1184,
    256,
    192,
    (g, w, h) => {
      paper(g, w, h, '#f1e9d3', 4);
      g.fillStyle = 'rgba(70,40,20,.18)';
      g.fillRect(w / 2 - 6, 0, 12, h);
      const r = rng(4);
      for (const x of [16, w / 2 + 14])
        for (let i = 0; i < 12; i++) {
          g.fillStyle = 'rgba(40,30,20,.55)';
          g.fillRect(x, 20 + i * 13, (i === 11 ? 0.4 : r.r(0.88, 1)) * (w / 2 - 34), 3);
        }
    },
  ],
  label: [
    1600,
    1184,
    192,
    128,
    (g, w, h) => {
      paper(g, w, h, '#e9dcb8', 7);
      tx(g, 'LINDQVIST', w / 2, 34, w * 0.86, 28, F.ov, 800, INK);
      tx(g, 'New Marrow', w / 2, 66, w * 0.86, 24, F.mk, 400, '#8c2f28');
      tx(g, 'this way up', w / 2, 100, w * 0.86, 20, F.ov, 800, INK);
    },
  ],
  chalk: [
    1792,
    832,
    256,
    96,
    (g, w, h) => {
      fill(g, w, h, '#2a3a34');
      tx(g, 'Back at a quarter past', w / 2, h * 0.36, w * 0.88, 24, F.mk, 400, '#e2e4d2');
      tx(g, 'gone to look at the lake', w / 2, h * 0.7, w * 0.88, 20, F.mk, 400, '#e2e4d2');
    },
  ],
  glass: [
    1792,
    1184,
    256,
    128,
    (g, w, h) => {
      fill(g, w, h, '#1c2c28');
      tx(g, 'POST OFFICE', w / 2, h * 0.28, w * 0.8, 28, F.ov, 800, '#d8b45a');
      tx(g, 'Old Marrow, Mich.', w / 2, h * 0.56, w * 0.88, 30, F.cap, 400, '#d8b45a');
      tx(g, 'inside, past the socks', w / 2, h * 0.82, w * 0.8, 17, F.ov, 600, '#d8b45a');
    },
  ],
  shelvesA: [0, 1440, 1024, 384, goods(21, 4, ['#a83a2c', '#2f5a5a', '#d9a03a', '#4a5a34', '#6a3a4a', '#c8702c', '#e0d2ac', '#2f4a6a'])],
  shelvesB: [
    1024,
    1440,
    512,
    384,
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#d9d6c4');
      q.addColorStop(1, '#8a9a94');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) line(g, 0, i * 48, w, i * 48, 'rgba(60,80,80,.25)', 2);
      for (let i = 0; i < 12; i++) line(g, i * 48, 0, i * 48, h, 'rgba(60,80,80,.25)', 2);
      for (let s = 0; s < 3; s++) {
        const y = 128 + s * 118;
        for (let i = 0; i < 13; i++) {
          const x = 18 + i * 37;
          g.fillStyle = '#f4f0e2';
          g.fillRect(x, y - 58, 24, 58);
          g.fillRect(x + 6, y - 78, 12, 24);
          g.fillStyle = i % 4 ? '#3f6a78' : '#b8382a';
          g.fillRect(x + 4, y - 82, 16, 7);
          g.fillStyle = 'rgba(40,60,60,.25)';
          g.fillRect(x + 18, y - 58, 6, 58);
        }
        g.fillStyle = '#5a6a64';
        g.fillRect(0, y, w, 9);
      }
    },
  ],
  shelvesC: [
    1536,
    1440,
    512,
    384,
    (g, w, h) => {
      fill(g, w, h, '#c8bc9c');
      g.fillStyle = '#7a4a34';
      g.fillRect(0, h * 0.72, w, h * 0.28);
      g.fillStyle = '#5a7680';
      g.fillRect(60, 60, 170, 190);
      g.fillRect(290, 60, 170, 190);
      g.strokeStyle = '#8a5a34';
      g.lineWidth = 12;
      g.strokeRect(60, 60, 170, 190);
      g.strokeRect(290, 60, 170, 190);
      for (let i = 0; i < 10; i++) {
        g.fillStyle = ['#8c2f28', '#2f5a5a', '#d9a03a', '#4a5a34'][i % 4];
        g.fillRect(70 + i * 40, 268 - (i % 3) * 8, 16, 34 + (i % 3) * 8);
      }
      tx(g, 'NEXT', w / 2, 38, 120, 26, F.ov, 800, '#8c2f28');
    },
  ],
  hop: [
    0,
    1824,
    512,
    128,
    (g, w, h) => {
      fill(g, w, h, '#8c948c');
      g.strokeStyle = '#eef0e4';
      g.lineWidth = 5;
      for (let i = 0; i < 8; i++) g.strokeRect(10 + i * 61, i % 3 === 1 ? 10 : 34, 56, i % 3 === 1 ? 108 : 60);
      for (let i = 0; i < 8; i++) tx(g, '' + (i + 1), 38 + i * 61, 66, 40, 36, F.mk, 400, '#eef0e4');
    },
  ],
  ticket: [
    512,
    1824,
    256,
    96,
    (g, w, h) => {
      fill(g, w, h, '#efe0b0');
      tx(g, 'TICKETS', w / 2, h * 0.32, w * 0.8, 32, F.ov, 800, '#8c2f28');
      tx(g, 'grown 40¢   growing 12¢', w / 2, h * 0.7, w * 0.86, 20, F.ov, 800, INK);
    },
  ],
  told: [
    0,
    1312,
    256,
    64,
    (g, w, h) => {
      fill(g, w, h, '#e6dcc0');
      tx(g, 'Told You', w / 2, h * 0.55, w * 0.8, 46, F.cap, 400, '#2f4a5a');
    },
  ],
  // the wool that has been growing since 1951: stripes of whatever was in the basket
  scarf: [
    0,
    1376,
    512,
    64,
    (g, w, h) => {
      const r = rng(36),
        c = ['#a83a2c', '#d8a03c', '#2f5a6a', '#e0d2ac', '#5a6a44', '#7a3a4a'];
      let x = 0,
        i = 0;
      while (x < w) {
        const k = r.r(14, 40);
        g.fillStyle = c[i++ % 6];
        g.fillRect(x, 0, k, h);
        x += k;
      }
      g.fillStyle = 'rgba(0,0,0,.16)';
      for (let j = 0; j < h; j += 4) g.fillRect(0, j, w, 1.5);
      for (let j = 0; j < w; j += 5) g.fillRect(j, 0, 1.5, h);
    },
  ],
  list: [
    512,
    1312,
    192,
    128,
    (g, w, h) => {
      paper(g, w, h, '#efe6cf', 12);
      hand(g, ['Mon  fold boats', 'Tue  fold boats', 'Wed  wash the dog', 'Thu  fold boats'], 14, 26, w * 0.84, 18, 25);
      line(g, 12, 77, 160, 75, '#8c2f28', 2.5);
    },
  ],
  mat: [
    768,
    1824,
    256,
    128,
    (g, w, h) => {
      fill(g, w, h, '#8a6a40');
      const r = rng(6);
      for (let i = 0; i < 4200; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(40,22,8,.25)' : 'rgba(255,220,160,.14)';
        g.fillRect(r() * w, r() * h, 2, 5);
      }
      tx(g, 'Wipe your feet', w / 2, h / 2, w * 0.84, 38, F.cap, 400, '#2f1c0e');
    },
  ],
  sheetmusic: [
    1024,
    1824,
    192,
    160,
    (g, w, h) => {
      paper(g, w, h, '#f1e8d0', 9);
      tx(g, 'The Marrow Waltz', w / 2, 20, w * 0.84, 18, F.cap, 400, INK);
      for (let s = 0; s < 4; s++) {
        for (let i = 0; i < 5; i++) line(g, 12, 42 + s * 28 + i * 4, w - 12, 42 + s * 28 + i * 4, 'rgba(30,20,10,.5)', 1);
        for (let i = 0; i < 9; i++) dot(g, 24 + i * 18, 44 + s * 28 + ((i * 7 + s * 3) % 5) * 3, 3.4, 2.6, INK);
      }
    },
  ],
};
/* price cards, name boards and small notes, laid out in rows */
const PRICES: [string, string, string][] = [
  ['oil', 'Lamp oil, qt', '12¢'],
  ['soap', 'Soap', '8¢'],
  ['socks', 'Wool socks', '59¢'],
  ['boots', 'Rubber boots', '$3.95'],
  ['axe', 'Axe handles', '45¢'],
  ['candy', 'Penny candy', '1¢'],
  ['rope', 'Good rope, ft', '4¢'],
  ['case', 'Suitcases', 'half price'],
  ['coat', 'Winter coat', '$24.95'],
  ['hat', 'Sunday hats', '$2.98'],
  ['coffee', 'Coffee, lb', '87¢'],
  ['nails', 'Nails, by weight', '9¢'],
  ['milk', 'Milk, qt', '21¢'],
  ['butter', 'Butter, lb', '79¢'],
  ['bait', 'Lake bait', 'free'],
  ['last', 'Everything', 'must go'],
];
PRICES.forEach(([k, a, b], i) => (CELLS['p_' + k] = [i * 128, 928, 128, 64, card(a, b)]));
const PLATES: [string, string][] = [
  ['lindqvist', 'Lindqvist'],
  ['virtanen', 'Virtanen'],
  ['aho', 'The Misses Aho'],
  ['koski', 'E. Koski'],
  ['calloway', 'E. Calloway, sexton'],
  ['saari', 'Saari'],
  ['arne', 'Arne'],
  ['inga', 'Inga'],
];
PLATES.forEach(([k, t], i) => (CELLS['n_' + k] = [i * 256, 992, 256, 64, plate(t)]));
/** the second sheet, clear where nothing is painted, so that pencil and chalk stand straight on the wall. `written.ts` fills it */
export const MORE: Record<string, Cell> = {};
/** the third sheet: what hangs, stands and lies in Halvorsen’s. Only painted where somebody can go in. `halvorsen.ts` fills it */
export const SHOP: Record<string, Cell> = {};
const lay = (g: G, cells: Record<string, Cell>) => {
  for (const k in cells) {
    const [x, y, w, h, f] = cells[k];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    f(g, w, h);
    g.restore();
  }
};
let sheet: THREE.Texture | null = null,
  sheet2: THREE.Texture | null = null,
  sheet3: THREE.Texture | null = null;
export const art = () =>
  (sheet ||= paint('oldmarrow', S, S, (g) => {
    g.fillStyle = '#8a7a5c';
    g.fillRect(0, 0, S, S);
    lay(g, CELLS);
  }));
export const art2 = () => (sheet2 ||= paint('oldmarrow2', S2, S2, (g) => lay(g, MORE)));
export const art3 = () =>
  (sheet3 ||= paint('oldmarrow3', S3, S3, (g) => {
    g.fillStyle = '#c8b88e';
    g.fillRect(0, 0, S3, S3);
    lay(g, SHOP);
  }));
/** where a picture sits on its sheet, a hair inside its edge so that neighbours do not bleed in */
export const uv = (k: string): [number, number, number, number] => {
  const c = CELLS[k] || MORE[k] || SHOP[k],
    s = CELLS[k] ? S : MORE[k] ? S2 : S3;
  if (!c) throw new Error('no picture ' + k);
  if (+!!CELLS[k] + +!!MORE[k] + +!!SHOP[k] > 1) throw new Error('two pictures are called ' + k);
  const e = 1.2;
  return [(c[0] + e) / s, 1 - (c[1] + c[3] - e) / s, (c[0] + c[2] - e) / s, 1 - (c[1] + e) / s];
};
export const artMat = (k?: string) =>
  k && MORE[k]
    ? mat(null, { map: art2(), rough: 0.7, key: 'oldart2' })
    : k && SHOP[k]
      ? mat(null, { map: art3(), rough: 0.8, key: 'oldart3' })
      : mat(null, { map: art(), rough: 0.78, key: 'oldart' });
export const artFlat = (k?: string) =>
  k && MORE[k]
    ? ink()
    : k && SHOP[k]
      ? mat(null, { map: art3(), rough: 0.92, decal: true, key: 'oldart3flat' })
      : mat(null, { map: art(), rough: 0.92, decal: true, key: 'oldartflat' });
/** pencil, chalk, stencil, wear: whatever is on a thing without being a thing. Only for pictures of the second sheet */
export const ink = () => mat(null, { map: art2(), rough: 0.95, transparent: true, decal: true, key: 'oldink' });
const lit: THREE.MeshBasicMaterial[] = [];
/** the same sheet, shining by itself: windows with a lamp in them. How bright comes from the vertex colour */
export const artGlow = (k?: string) => {
  const p = k && MORE[k] ? 1 : k && SHOP[k] ? 2 : 0;
  return (lit[p] ||= glow('#ffffff', 1, { map: [art, art2, art3][p](), vc: true }));
};
/** hang a picture facing +z, its middle at x,y */
export function pic(b: Builder, k: string, x: number, y: number, z: number, w: number, h: number, o: { tint?: any; glow?: number } = {}) {
  if (o.glow !== undefined) b.use(artGlow(k), new THREE.Color(o.tint || '#ffffff').multiplyScalar(o.glow));
  else b.use(artMat(k), o.tint);
  const u = uv(k);
  return b.pic(x, y, z, w, h, u[0], u[1], u[2], u[3]);
}
/** write on what is there: a wall, a crate, a door frame. Facing +z, its middle at x,y */
export function scrawl(b: Builder, k: string, x: number, y: number, z: number, w: number, h: number, tint?: any) {
  const u = uv(k);
  b.use(ink(), tint);
  return b.pic(x, y, z, w, h, u[0], u[1], u[2], u[3]);
}
/** lay a picture on the ground or a table, its top towards -z */
export function flat(b: Builder, k: string, x: number, y: number, z: number, w: number, d: number, yaw = 0, tint?: any) {
  const u = uv(k);
  b.push().t(x, y, z).ry(yaw);
  b.use(artFlat(k), tint);
  b.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]);
  b.pop();
}
/** a sign on a board with an edge, facing +z */
export function sign(b: Builder, k: string, x: number, y: number, z: number, w: number, h: number, frame = '#4a3524') {
  b.use(mat('wood', { rough: 0.8 }), frame);
  b.box(x, y - h / 2 - 0.03, z - 0.045, w + 0.06, h + 0.06, 0.04);
  pic(b, k, x, y, z, w, h);
}

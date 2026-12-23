// Everything written, painted or drawn at the drive-in. Wally letters his own signs, and he has not had all the letters since June.
import { age, F, fit, paint } from '../../kit/signs';
import { lerp, PI, rng, TAU } from '../../core/util';
type G = CanvasRenderingContext2D;
const poly = (g: G, p: number[][], c: string | CanvasGradient) => {
  g.fillStyle = c;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const line = (g: G, p: number[][], c: string, w: number) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const disc = (g: G, x: number, y: number, r: number, c: string, ry = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, TAU);
  g.fill();
};
/** the canvas of the screen: panels, rust from every nail, the shadow of thirty summers. The torn corner is not here, it is in the shape */
export const cloth = () =>
  paint('dicloth', 1024, 456, (g, W, H) => {
    const r = rng(1957);
    g.fillStyle = '#e9e8e0';
    g.fillRect(0, 0, W, H);
    /* eight sheets by three, no two of the same white */
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 8; x++) {
        const k = r.i(-7, 7);
        g.fillStyle = `rgb(${232 + k},${231 + k},${222 + k + r.i(-3, 3)})`;
        g.fillRect((x * W) / 8, (y * H) / 3, W / 8 + 1, H / 3 + 1);
      }
    g.strokeStyle = 'rgba(70,66,56,.34)';
    g.lineWidth = 1.6;
    for (let x = 1; x < 8; x++) line(g, [[(x * W) / 8, 0], [(x * W) / 8, H]], 'rgba(70,66,56,.3)', 1.6);
    for (let y = 1; y < 3; y++) line(g, [[0, (y * H) / 3], [W, (y * H) / 3]], 'rgba(70,66,56,.34)', 1.8);
    /* rust weeps out of the nails */
    for (let i = 0; i < 150; i++) {
      const x = ((r.i(0, 8) * W) / 8 + r.s() * 3) | 0,
        y = r() * H,
        l = r.r(8, 70) * r();
      const q = g.createLinearGradient(0, y, 0, y + l);
      q.addColorStop(0, `rgba(122,72,36,${r.r(0.12, 0.42)})`);
      q.addColorStop(1, 'rgba(122,72,36,0)');
      g.fillStyle = q;
      g.fillRect(x, y, r.r(1.4, 4), l);
    }
    /* grey where the wind comes from, green where the lake does */
    let q = g.createLinearGradient(0, H * 0.55, 0, H);
    q.addColorStop(0, 'rgba(96,108,84,0)');
    q.addColorStop(1, 'rgba(96,108,84,.3)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    q = g.createLinearGradient(0, 0, W * 0.2, 0);
    q.addColorStop(0, 'rgba(70,70,70,.2)');
    q.addColorStop(1, 'rgba(70,70,70,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    /* new white where he has painted over something. Twice it was a name */
    for (const [x, y, w, h] of [
      [150, 330, 150, 52],
      [690, 356, 96, 40],
      [470, 120, 60, 80],
    ]) {
      g.fillStyle = 'rgba(248,248,244,.5)';
      g.fillRect(x, y, w, h);
    }
    /* a baseball, 1971 */
    disc(g, 385, 262, 8, 'rgba(60,54,48,.55)');
    line(g, [[385, 262], [399, 251]], 'rgba(60,54,48,.4)', 1.4);
    line(g, [[385, 262], [378, 279]], 'rgba(60,54,48,.4)', 1.2);
  });
/** the other side, for boats */
export const backTex = () =>
  paint('diback', 1024, 300, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#e6dcc0';
    fit(g, "PELTO'S", W / 2, 96, W * 0.72, 190, F.ov, 800);
    fit(g, 'YOU ARE MISSING IT', W / 2, 236, W * 0.9, 92, F.ov, 800);
    /* thirty winters off the lake */
    const r = rng(6);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(0,0,0,${r.r(0.1, 0.7)})`;
      g.fillRect(r() * W, r() * H, r.r(2, 34), r.r(1, 3.4));
    }
    for (let y = 0; y < H; y += 33) g.fillRect(0, y, W, 2.5);
    g.globalCompositeOperation = 'source-over';
  });
/* ---------------------------------------------------------------- the sign by the road */
/** letters hung on rails. Some of them are other letters that he had left over */
export const boardTex = () =>
  paint('diboard', 768, 360, (g, W, H) => {
    g.fillStyle = '#ece4cc';
    g.fillRect(0, 0, W, H);
    for (let y = 60; y < H; y += 74) {
      g.fillStyle = 'rgba(60,54,44,.35)';
      g.fillRect(0, y, W, 3);
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.fillRect(0, y + 3, W, 2);
    }
    const r = rng(31);
    /* one character a hook: what it should be, and in the second row what he used. '~' is a hook with nothing on it; '^' in front means upside down */
    const row = (t: string, y: number, px: number, col: string) => {
      const q: [string, number][] = [];
      for (let i = 0; i < t.length; i++) {
        if (t[i] === '^') q.push([t[++i], PI]);
        else q.push([t[i], 0]);
      }
      g.font = `800 ${px}px ${F.ov}`;
      const w = q.map(([c]) => (c === ' ' ? px * 0.34 : c === '~' ? px * 0.56 : g.measureText(c).width + px * 0.09)),
        L = w.reduce((a, b) => a + b, 0);
      let x = (W - L) / 2;
      q.forEach(([c, a], i) => {
        if (c === '~') {
          g.fillStyle = 'rgba(60,54,44,.28)';
          g.fillRect(x + w[i] / 2 - 2, y - px * 0.42, 4, 5);
        } else if (c !== ' ') {
          g.save();
          g.translate(x + w[i] / 2, y);
          g.rotate(a + r.s() * 0.035);
          g.fillStyle = r() < 0.16 ? '#a83226' : col;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(c, 0, px * 0.05);
          g.restore();
        }
        x += w[i];
      });
    };
    row('CLO5ED. 5EE YOU', 42, 72, '#24211d');
    row('1N ^WAY', 116, 74, '#24211d');
    row('5T1LL B1G~ER', 204, 80, '#24211d');
    row('THAN A TV', 284, 80, '#24211d');
    age(g, W, H, 1.2, 4);
  });
/** what the arrow says */
export const nameTex = () =>
  paint('diname', 1024, 300, (g, W, H) => {
    g.fillStyle = '#8f2f26';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#f0d9a0';
    g.lineWidth = 8;
    g.strokeRect(18, 18, W - 36, H - 36);
    g.fillStyle = '#f6e6bc';
    fit(g, "Pelto's", W * 0.36, H * 0.44, W * 0.56, 190, F.cap);
    g.fillStyle = '#f0c860';
    fit(g, 'DRIVE-IN', W * 0.79, H * 0.34, W * 0.32, 74, F.ov, 800);
    g.fillStyle = '#f6e6bc';
    fit(g, 'one screen. one moon.', W * 0.79, H * 0.62, W * 0.31, 34, F.ov, 700);
    fit(g, 'since 1957', W * 0.36, H * 0.82, W * 0.3, 30, F.ov, 700);
    age(g, W, H, 1.6, 8);
  });
/** small signs, all on one sheet: x, y, w, h of each in pixels of 1024 */
type P = (g: G, w: number, h: number) => void;
const say =
  (bg: string, fg: string, ...rows: [string, number, string?][]): P =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = fg;
    const S = rows.reduce((a, q) => a + q[1], 0);
    let y = (h - S * 1.18) / 2;
    for (const [t, px, f] of rows) {
      fit(g, t, w / 2, y + px * 0.62, w * 0.86, px, f || F.ov, f ? 400 : 800);
      y += px * 1.18;
    }
  };
const kid = (seed: number, f: (g: G, r: ReturnType<typeof rng>, w: number, h: number) => void): P => (g, w, h) => {
  g.fillStyle = ['#efe8d4', '#e8e2c8', '#f2ead8'][seed % 3];
  g.fillRect(0, 0, w, h);
  f(g, rng(seed), w, h);
};
const crayon = (g: G, p: number[][], c: string, w = 5) => {
  line(g, p, c, w);
  g.globalAlpha = 0.4;
  line(g, p.map(([x, y]) => [x + 1.5, y - 1.2]), c, w * 0.6);
  g.globalAlpha = 1;
};
const SIGNS: Record<string, [number, number, P]> = {
  hut: [300, 210, say('#f0e4c4', '#7a2c24', ['$3 A CAR', 58], ['$1 IF YOU WALKED', 27], ['Trunks will be opened.', 27, F.mk], ['I was young once.', 25, F.mk])],
  closed: [250, 100, say('#a8322a', '#f4e6c4', ['CLOSED', 52, F.cap])],
  swings: [300, 170, say('#2f6a5e', '#f4e6c4', ['SWINGS STOP WHEN', 25], ['THE PICTURE STARTS', 25], ['Tina, that means you.', 27, F.mk])],
  fence: [300, 150, say('#d8a83a', '#2a221a', ['PLEASE DO NOT', 27], ['PARK IN THE LAKE', 27], ['(since 1963)', 22, F.mk])],
  walk: [420, 74, say('#b8402e', '#f6e8c8', ['for people who came on foot', 36, F.cap])],
  feet: [150, 76, say('#e8e2cc', '#2a4a7a', ['FEET 1', 40], ['MICHIGAN', 13])],
  door: [250, 190, say('#efe6cc', '#7a2c24', ["NO, YOU CAN'T SEE", 29], ['HOW IT WORKS', 29], ['All right, then.', 25, F.mk], ['Wipe your feet.', 25, F.mk])],
  night: [300, 120, say('#8f2f26', '#f6e6bc', ['GOOD NIGHT.', 40, F.cap], ['Lights on now. Yes, you.', 24, F.mk])],
  knot: [220, 96, say('#8f9a80', '#2a2e26', ['small people only', 26, F.mk], ['one at a time', 22, F.mk])],
  exit: [230, 100, say('#ece2c6', '#2a4a5a', ['OUT', 34], ['Hang up your speaker', 24, F.mk])],
  menu: [
    420,
    320,
    (g, w, h) => {
      g.fillStyle = '#1d2422';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#8a6a3c';
      g.lineWidth = 10;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.font = `400 27px ${F.mk}`;
      g.textBaseline = 'middle';
      const R: [string, string][] = [
        ['Hot dog', '.60'],
        ['Hot dog, end of night', '.25'],
        ['Popcorn', 'ask Tina'],
        ['Pasty', '1.10'],
        ['Coffee', '.30'],
        ['Coffee, second feature', 'free'],
        ['Mosquito stick', '.10'],
        ['Telling you the ending', '2.00'],
      ];
      R.forEach(([a, p], i) => {
        const y = 38 + i * 34;
        g.fillStyle = '#ece6d4';
        g.textAlign = 'left';
        g.fillText(a, 26, y);
        g.textAlign = 'right';
        g.fillStyle = '#e8c468';
        g.fillText(p, w - 26, y);
        if (a === 'Popcorn') line(g, [[22, y], [w - 22, y - 2]], 'rgba(236,230,212,.8)', 3);
      });
    },
  ],
  loan: [
    250,
    150,
    (g, w, h) => {
      g.fillStyle = '#efe4c0';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2622';
      fit(g, 'Popcorn machine is', w / 2, 34, w * 0.86, 27, F.mk);
      fit(g, 'ON LOAN.', w / 2, 72, w * 0.8, 38, F.ov, 800);
      fit(g, 'That is not the same as gone.', w / 2, 108, w * 0.9, 23, F.mk);
      fit(g, 'W.', w * 0.8, 133, 40, 22, F.mk);
    },
  ],
  fix: [
    300,
    400,
    (g, w, h) => {
      g.fillStyle = '#f0e8ce';
      g.fillRect(0, 0, w, h);
      for (let y = 40; y < h; y += 26) line(g, [[0, y], [w, y]], 'rgba(80,110,160,.28)', 1.2);
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      const L = [
        '1979  fix corner',
        '1980  fix corner',
        '1981  roof. corner',
        '1982  corner!!',
        '1983  fix corner',
        '1984  sit down for a minute',
        '1985  corner. T. says she',
        '         has a ladder',
        '1986  fix corner',
        '         call T.',
        '         fix corner',
        '         call T.',
      ];
      L.forEach((t, i) => {
        g.font = `400 21px ${F.mk}`;
        g.fillStyle = i === 5 ? '#7a2c24' : '#2a2a34';
        g.fillText(t, 16, 36 + i * 30 - (i % 3));
        if (t.includes('roof')) line(g, [[88, 90], [128, 88]], '#2a2a34', 2.4);
      });
    },
  ],
  sched: [
    420,
    250,
    (g, w, h) => {
      g.fillStyle = '#e8e4d4';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a4a5a';
      fit(g, 'WHO IS ON', w / 2, 26, w * 0.7, 30, F.ov, 800);
      const D = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
        R = ['Tickets', 'Counter', 'Picture', 'Swings'];
      for (let i = 0; i <= 7; i++) line(g, [[96 + i * 45, 48], [96 + i * 45, h - 12]], 'rgba(42,74,90,.6)', 1.6);
      for (let i = 0; i <= 5; i++) line(g, [[10, 48 + i * 38], [w - 9, 48 + i * 38]], 'rgba(42,74,90,.6)', 1.6);
      D.forEach((d, i) => fit(g, d, 118 + i * 45, 68, 36, 21, F.ov, 700));
      R.forEach((q, i) => {
        g.fillStyle = '#2a4a5a';
        fit(g, q, 52, 106 + i * 38, 80, 20, F.ov, 700);
        for (let k = 0; k < 7; k++) {
          const t = i === 2 || i === 0;
          g.fillStyle = '#3a3230';
          /* half of the names have been Tina. Now all of them are W, except on the swings */
          fit(g, i === 3 ? 'wind' : 'W', 118 + k * 45, 107 + i * 38, 38, i === 3 ? 18 : 22, F.mk);
          if (!t) {
            g.save();
            g.globalAlpha = 0.34;
            fit(g, 'Tina', 118 + k * 45 + 3, 101 + i * 38, 36, 18, F.mk);
            g.restore();
          }
        }
      });
    },
  ],
  /* what somebody drew in the booth, at the height of somebody who is six. All the pictures are seen from the wrong side, because that is where she sat */
  k1: [
    150,
    112,
    kid(1, (g, r, w, h) => {
      crayon(g, [[20, h - 20], [20, 34], [w - 20, 34], [w - 20, h - 20], [20, h - 20]], '#3a5a9a');
      crayon(g, [[52, 82], [58, 58], [70, 62], [72, 84]], '#c23b26');
      disc(g, 62, 50, 9, '#e8a878');
      crayon(g, [[96, 84], [98, 54]], '#3a7a4a', 9);
      disc(g, 98, 44, 9, '#e8a878');
      crayon(g, [[72, 62], [94, 60]], '#c23b26');
      void r;
    }),
  ],
  k2: [
    150,
    112,
    kid(2, (g, _r, w, h) => {
      /* the moon, and the other one, which is the lamp */
      g.fillStyle = '#3a4a7a';
      g.fillRect(6, 6, w - 12, h - 12);
      disc(g, 44, 38, 17, '#f4e8a0');
      disc(g, 106, 40, 17, '#f4e8a0');
      crayon(g, [[106, 58], [40, 98]], '#f4e8a0', 3);
      crayon(g, [[106, 58], [130, 98]], '#f4e8a0', 3);
    }),
  ],
  k3: [
    150,
    112,
    kid(3, (g, _r, w, h) => {
      /* daddy, very wide, with keys */
      crayon(g, [[60, 96], [54, 44], [100, 44], [94, 96]], '#7a5230', 12);
      g.fillStyle = '#7a5230';
      g.fillRect(56, 46, 44, 44);
      disc(g, 78, 28, 15, '#e8a878');
      crayon(g, [[62, 18], [94, 18]], '#5a3a20', 9);
      crayon(g, [[100, 62], [118, 74]], '#7a5230', 8);
      for (let i = 0; i < 5; i++) crayon(g, [[118, 74], [112 + i * 5, 90]], '#c8a24e', 3);
      void h;
      void w;
    }),
  ],
  k4: [
    150,
    112,
    kid(4, (g, r, w, h) => {
      /* cars from above: a great many ovals, all of them looking one way */
      for (let i = 0; i < 14; i++) {
        const x = 20 + (i % 5) * 27 + (i > 9 ? 13 : 0),
          y = 28 + Math.floor(i / 5) * 28;
        disc(g, x, y, 9, r.pick(['#c23b26', '#3a5a9a', '#3a7a4a', '#e0a83a']), 6);
      }
      g.fillStyle = '#d8d4c8';
      g.fillRect(24, 5, w - 48, 9);
      void h;
    }),
  ],
};
const where = new Map<string, [number, number, number, number]>();
{
  let x = 0,
    y = 0,
    h = 0;
  for (const [n, [w, hh]] of Object.entries(SIGNS).sort((a, b) => b[1][1] - a[1][1])) {
    if (x + w + 4 > 1024) {
      x = 0;
      y += h + 4;
      h = 0;
    }
    where.set(n, [x + 2, y + 2, w, hh]);
    x += w + 4;
    h = Math.max(h, hh);
  }
}
export const signsTex = () =>
  paint('disigns', 1024, 1024, (g) => {
    for (const [n, [x, y, w, h]] of where) {
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      SIGNS[n][2](g, w, h);
      if (!n.startsWith('k') && n !== 'menu') age(g, w, h, 0.7, n.length);
      g.restore();
    }
  });
/** where on that sheet, as u0, v0, u1, v1, and how much higher than wide */
export const signAt = (n: string) => {
  const [x, y, w, h] = where.get(n)!;
  return { uv: [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024] as [number, number, number, number], k: h / w };
};
/** forty number plates and six row letters */
export const platesTex = (ids: string[]) =>
  paint('diplates', 512, 512, (g) => {
    ids.forEach((id, i) => {
      const x = (i % 8) * 64,
        y = Math.floor(i / 8) * 64,
        big = id.length === 1 && id !== 'W';
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, 64, 64);
      g.clip();
      g.fillStyle = big ? '#d8a83a' : '#e4dcc2';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#26221e';
      g.strokeStyle = '#26221e';
      g.lineWidth = big ? 4 : 2.5;
      g.strokeRect(4, 4, 56, 56);
      fit(g, id, 32, 35, 48, big ? 50 : 34, F.ov, 800);
      age(g, 64, 64, 1.4, i);
      g.restore();
    });
  });
/** the frame of the booth's door: somebody has been measured here every first of June */
export const heightsTex = () =>
  paint('diheights', 128, 1024, (g, W, H) => {
    g.fillStyle = '#c8b48c';
    g.fillRect(0, 0, W, H);
    const r = rng(55);
    for (let i = 0; i < 60; i++) line(g, [[r() * W, r() * H], [r() * W, r() * H]].map(([x, y], k) => [x, k ? y : y]), 'rgba(110,80,40,.05)', 1);
    /* 2 metres of wood */
    const M: [number, string][] = [
      [0.95, 'T. 3'],
      [1.02, '4'],
      [1.1, '5'],
      [1.16, '6'],
      [1.22, '7'],
      [1.29, '8'],
      [1.35, '9'],
      [1.4, '10'],
      [1.47, '11'],
      [1.55, '12'],
      [1.6, '13'],
      [1.63, '14, slouching'],
      [1.66, '15'],
      [1.67, '16'],
      [1.67, "17. that's it"],
      [1.79, 'W. 1958'],
      [1.76, 'W. 1986'],
    ];
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    const seen: number[] = [];
    for (const [m, t] of M) {
      const y = lerp(H, 0, m / 2);
      line(g, [[0, y], [t.startsWith('W') ? 46 : 34, y + r.s()]], t.startsWith('W') ? '#7a2c24' : '#2a3a6a', 3);
      let ty = y + 5;
      while (seen.some((q) => Math.abs(q - ty) < 13)) ty += 13;
      seen.push(ty);
      g.fillStyle = t.startsWith('W') ? '#7a2c24' : '#2a3a6a';
      g.font = `400 17px ${F.mk}`;
      g.fillText(t, t.startsWith('W') ? 50 : 40, ty, 82);
    }
  });

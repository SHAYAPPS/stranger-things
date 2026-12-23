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
    for (let x = 1; x < 8; x++)
      line(
        g,
        [
          [(x * W) / 8, 0],
          [(x * W) / 8, H],
        ],
        'rgba(70,66,56,.3)',
        1.6,
      );
    for (let y = 1; y < 3; y++)
      line(
        g,
        [
          [0, (y * H) / 3],
          [W, (y * H) / 3],
        ],
        'rgba(70,66,56,.34)',
        1.8,
      );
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
    line(
      g,
      [
        [385, 262],
        [399, 251],
      ],
      'rgba(60,54,48,.4)',
      1.4,
    );
    line(
      g,
      [
        [385, 262],
        [378, 279],
      ],
      'rgba(60,54,48,.4)',
      1.2,
    );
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
const kid =
  (seed: number, f: (g: G, r: ReturnType<typeof rng>, w: number, h: number) => void): P =>
  (g, w, h) => {
    g.fillStyle = ['#efe8d4', '#e8e2c8', '#f2ead8'][seed % 3];
    g.fillRect(0, 0, w, h);
    f(g, rng(seed), w, h);
  };
const crayon = (g: G, p: number[][], c: string, w = 5) => {
  line(g, p, c, w);
  g.globalAlpha = 0.4;
  line(
    g,
    p.map(([x, y]) => [x + 1.5, y - 1.2]),
    c,
    w * 0.6,
  );
  g.globalAlpha = 1;
};
/** one letter off the big sign */
const letter = (g: G, w: number, h: number, t: string) => {
  g.fillStyle = '#ece4cc';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#26221e';
  fit(g, t, w / 2, h * 0.53, w * 0.9, 82, F.ov, 800);
};
/** a name in red thread on white cloth */
const apron = (g: G, w: number, h: number, t: string) => {
  g.fillStyle = '#e6e0d0';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#a8322a';
  fit(g, t, w / 2, h * 0.52, w * 0.86, 46, F.mk);
};
const SIGNS: Record<string, [number, number, P]> = {
  hut: [
    300,
    210,
    say('#f0e4c4', '#7a2c24', ['$3 A CAR', 58], ['$1 IF YOU WALKED', 27], ['Trunks will be opened.', 27, F.mk], ['I was young once.', 25, F.mk]),
  ],
  closed: [250, 100, say('#a8322a', '#f4e6c4', ['CLOSED', 52, F.cap])],
  swings: [300, 170, say('#2f6a5e', '#f4e6c4', ['SWINGS STOP WHEN', 25], ['THE PICTURE STARTS', 25], ['Tina, that means you.', 27, F.mk])],
  fence: [300, 150, say('#d8a83a', '#2a221a', ['PLEASE DO NOT', 27], ['PARK IN THE LAKE', 27], ['(since 1963)', 22, F.mk])],
  walk: [420, 74, say('#b8402e', '#f6e8c8', ['for people who came on foot', 36, F.cap])],
  feet: [150, 76, say('#e8e2cc', '#2a4a7a', ['FEET 1', 40], ['MICHIGAN', 13])],
  door: [
    250,
    190,
    say('#efe6cc', '#7a2c24', ["NO, YOU CAN'T SEE", 29], ['HOW IT WORKS', 29], ['All right, then.', 25, F.mk], ['Wipe your feet.', 25, F.mk]),
  ],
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
        if (a === 'Popcorn')
          line(
            g,
            [
              [22, y],
              [w - 22, y - 2],
            ],
            'rgba(236,230,212,.8)',
            3,
          );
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
      for (let y = 40; y < h; y += 26)
        line(
          g,
          [
            [0, y],
            [w, y],
          ],
          'rgba(80,110,160,.28)',
          1.2,
        );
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
        if (t.includes('roof'))
          line(
            g,
            [
              [88, 90],
              [128, 88],
            ],
            '#2a2a34',
            2.4,
          );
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
      for (let i = 0; i <= 7; i++)
        line(
          g,
          [
            [96 + i * 45, 48],
            [96 + i * 45, h - 12],
          ],
          'rgba(42,74,90,.6)',
          1.6,
        );
      for (let i = 0; i <= 5; i++)
        line(
          g,
          [
            [10, 48 + i * 38],
            [w - 9, 48 + i * 38],
          ],
          'rgba(42,74,90,.6)',
          1.6,
        );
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
  fall1: [60, 84, (g, w, h) => letter(g, w, h, 'G')],
  fall2: [60, 84, (g, w, h) => letter(g, w, h, 'S')],
  eat: [620, 96, say('#efe4c4', '#8f2f26', ['SOMETHING TO EAT', 62, F.cap])],
  bell: [170, 110, say('#f2e8cc', '#2a2622', ['RING FOR WALLY', 23], ['(he can hear it)', 21, F.mk], ['(he can NOT)  T.', 18, F.mk])],
  lost: [170, 80, say('#e8dcb8', '#2a4a5a', ['LOST', 30], ['ask me what it is', 18, F.mk])],
  summer: [380, 60, say('#7a2c24', '#f0e4c4', ['EMPLOYEE OF THE SUMMER', 28, F.cap])],
  ap1: [150, 70, (g, w, h) => apron(g, w, h, 'WALLY')],
  ap2: [150, 70, (g, w, h) => apron(g, w, h, 'TINA')],
  menu2: [300, 74, say('#efe4c4', '#2a2622', ['Closed. The coffee is from September.', 22, F.mk], ['It was not good in September.', 22, F.mk])],
  /* what somebody drew in the booth, at the height of somebody who is six. All the pictures are seen from the wrong side, because that is where she sat */
  k1: [
    150,
    112,
    kid(1, (g, r, w, h) => {
      crayon(
        g,
        [
          [20, h - 20],
          [20, 34],
          [w - 20, 34],
          [w - 20, h - 20],
          [20, h - 20],
        ],
        '#3a5a9a',
      );
      crayon(
        g,
        [
          [52, 82],
          [58, 58],
          [70, 62],
          [72, 84],
        ],
        '#c23b26',
      );
      disc(g, 62, 50, 9, '#e8a878');
      crayon(
        g,
        [
          [96, 84],
          [98, 54],
        ],
        '#3a7a4a',
        9,
      );
      disc(g, 98, 44, 9, '#e8a878');
      crayon(
        g,
        [
          [72, 62],
          [94, 60],
        ],
        '#c23b26',
      );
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
      crayon(
        g,
        [
          [106, 58],
          [40, 98],
        ],
        '#f4e8a0',
        3,
      );
      crayon(
        g,
        [
          [106, 58],
          [130, 98],
        ],
        '#f4e8a0',
        3,
      );
    }),
  ],
  k3: [
    150,
    112,
    kid(3, (g, _r, w, h) => {
      /* daddy, very wide, with keys */
      crayon(
        g,
        [
          [60, 96],
          [54, 44],
          [100, 44],
          [94, 96],
        ],
        '#7a5230',
        12,
      );
      g.fillStyle = '#7a5230';
      g.fillRect(56, 46, 44, 44);
      disc(g, 78, 28, 15, '#e8a878');
      crayon(
        g,
        [
          [62, 18],
          [94, 18],
        ],
        '#5a3a20',
        9,
      );
      crayon(
        g,
        [
          [100, 62],
          [118, 74],
        ],
        '#7a5230',
        8,
      );
      for (let i = 0; i < 5; i++)
        crayon(
          g,
          [
            [118, 74],
            [112 + i * 5, 90],
          ],
          '#c8a24e',
          3,
        );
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
/** how high that sheet has to be */
let SH = 64;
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
    SH = Math.ceil((y + h + 4) / 64) * 64;
  }
}
export const signsTex = () =>
  paint('disigns', 1024, SH, (g) => {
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
  return { uv: [x / 1024, 1 - (y + h) / SH, (x + w) / 1024, 1 - y / SH] as [number, number, number, number], k: h / w };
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
    for (let i = 0; i < 60; i++)
      line(
        g,
        [
          [r() * W, r() * H],
          [r() * W, r() * H],
        ].map(([x, y], k) => [x, k ? y : y]),
        'rgba(110,80,40,.05)',
        1,
      );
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
      line(
        g,
        [
          [0, y],
          [t.startsWith('W') ? 46 : 34, y + r.s()],
        ],
        t.startsWith('W') ? '#7a2c24' : '#2a3a6a',
        3,
      );
      let ty = y + 5;
      while (seen.some((q) => Math.abs(q - ty) < 13)) ty += 13;
      seen.push(ty);
      g.fillStyle = t.startsWith('W') ? '#7a2c24' : '#2a3a6a';
      g.font = `400 17px ${F.mk}`;
      g.fillText(t, t.startsWith('W') ? 50 : 40, ty, 82);
    }
  });
/* ---------------------------------------------------------------- employee of the summer, 1962 to 1985: twenty-four photographs of the same girl, and one mop */
type Hair = 'tails' | 'pony' | 'long' | 'wings' | 'curls' | 'short';
interface Shot {
  hair: Hair;
  mouth: 'gap' | 'grin' | 'smile' | 'line' | 'braces' | 'smirk' | 'tongue' | 'o';
  eyes?: 'shut' | 'up' | 'side' | 'glass';
  /** what is behind her */
  bg?: string;
  /** something in the picture besides her */
  also?: 'thumb' | 'mop' | 'dad' | 'hotdog' | 'back' | 'blur';
  tilt?: number;
}
const SHOTS: Shot[] = [
  { hair: 'tails', mouth: 'gap', bg: '#7fa6b8' },
  { hair: 'tails', mouth: 'gap', eyes: 'shut', bg: '#8fb0a0' },
  { hair: 'tails', mouth: 'grin', also: 'hotdog', bg: '#b8a878' },
  { hair: 'tails', mouth: 'tongue', bg: '#7fa6b8', tilt: 0.12 },
  { hair: 'pony', mouth: 'grin', bg: '#a88f78' },
  { hair: 'pony', mouth: 'braces', bg: '#7f98a8' },
  { hair: 'pony', mouth: 'line', eyes: 'side', bg: '#8f9f78' },
  { hair: 'long', mouth: 'line', eyes: 'up', bg: '#a8845c' },
  { hair: 'long', mouth: 'line', also: 'thumb', bg: '#8a7a98' },
  { hair: 'long', mouth: 'smirk', eyes: 'side', bg: '#c08a4c' },
  { hair: 'long', mouth: 'smile', bg: '#7f9a88' },
  { hair: 'long', mouth: 'o', also: 'blur', bg: '#b89a5a' },
  { hair: 'long', mouth: 'line', also: 'mop', bg: '#9a8f7a' },
  { hair: 'long', mouth: 'line', also: 'mop', bg: '#8a958a' },
  { hair: 'long', mouth: 'line', also: 'mop', bg: '#a08a70' },
  { hair: 'wings', mouth: 'smile', bg: '#8fa8b0' },
  { hair: 'wings', mouth: 'smirk', also: 'hotdog', bg: '#b88a5c' },
  { hair: 'wings', mouth: 'smile', eyes: 'glass', bg: '#7f98a8' },
  { hair: 'curls', mouth: 'grin', also: 'dad', bg: '#a89a78' },
  { hair: 'curls', mouth: 'smirk', eyes: 'up', bg: '#8a9f88' },
  { hair: 'curls', mouth: 'line', bg: '#988a80' },
  { hair: 'curls', mouth: 'line', also: 'back', bg: '#8c8478' },
  { hair: 'short', mouth: 'line', eyes: 'side', bg: '#7f8a90' },
  { hair: 'short', mouth: 'line', bg: '#78828a' },
];
export const FIRST_SUMMER = 1962;
const portrait = (g: G, W: number, H: number, s: Shot, i: number) => {
  const r = rng(900 + i),
    age_ = clamp01(i / 14),
    cx = W * (0.5 + 0.04 * r.s()),
    fr = lerp(27, 25, age_),
    cy = H * lerp(0.56, 0.42, age_),
    skin = '#dba985',
    hair = '#4a3020';
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, s.bg || '#8fa8b0');
  q.addColorStop(1, '#4c4a44');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  /* the shelf with the cups, always the same shelf */
  g.fillStyle = 'rgba(40,34,28,.4)';
  g.fillRect(0, H * 0.24, W, 4);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = ['#d8c8a0', '#b86a4a', '#e8e0cc'][k % 3];
    g.globalAlpha = 0.55;
    g.fillRect(6 + k * 21, H * 0.24 - 14, 13, 14);
    g.globalAlpha = 1;
  }
  if (s.also === 'mop') {
    /* she was at college. The mop did her best */
    line(
      g,
      [
        [cx + 4, H],
        [cx - 2, cy + 8],
      ],
      '#a88a5c',
      7,
    );
    for (let k = 0; k < 46; k++) {
      const a = lerp(-1.45, 1.45, k / 45) + r.s() * 0.08;
      line(
        g,
        [
          [cx - 2, cy - 6],
          [cx + Math.sin(a) * 17, cy + 4],
          [cx + Math.sin(a) * 28 + r.s() * 3, cy + 30 + 14 * Math.cos(a) + r() * 8],
        ],
        r.pick(['#d8d0bc', '#c4bba4', '#e8e2d2']),
        3.2,
      );
    }
    cap(g, cx - 2, cy - 12, 24, 0);
    if (i === 13) {
      disc(g, cx - 10, cy + 13, 3.2, '#2a2420');
      disc(g, cx + 8, cy + 13, 3.2, '#2a2420');
    }
    if (i === 14) {
      disc(g, cx - 10, cy + 13, 3.2, '#2a2420');
      disc(g, cx + 8, cy + 13, 3.2, '#2a2420');
      line(
        g,
        [
          [cx - 9, cy + 25],
          [cx - 1, cy + 29],
          [cx + 8, cy + 25],
        ],
        '#a8402e',
        3,
      );
    }
    return;
  }
  g.save();
  g.translate(cx, cy);
  g.rotate(s.tilt || 0);
  if (s.also === 'blur') g.filter = 'blur(3px)';
  /* shoulders, striped apron */
  const sh = lerp(27, 41, age_);
  g.fillStyle = ['#c8573a', '#4a7a94', '#d8c8a0', '#5c7a4c'][i % 4];
  g.beginPath();
  g.moveTo(-sh, H);
  g.quadraticCurveTo(-sh - 2, fr + 16, -12, fr + 8);
  g.lineTo(12, fr + 8);
  g.quadraticCurveTo(sh + 2, fr + 16, sh, H);
  g.fill();
  g.fillStyle = '#ece4d0';
  g.fillRect(-sh * 0.52, fr + 26, sh * 1.04, H);
  for (let k = -3; k <= 3; k++) {
    g.fillStyle = 'rgba(168,50,42,.55)';
    g.fillRect(k * sh * 0.15 - 1.5, fr + 26, 3, H);
  }
  const back = s.also === 'back';
  /* hair behind the head */
  g.fillStyle = hair;
  if (s.hair === 'tails')
    for (const k of [1, -1]) {
      disc(g, k * (fr + 7), 6, 8, hair, 15);
      disc(g, k * (fr + 2), -7, 4, '#c8402e');
    }
  if (s.hair === 'pony') disc(g, fr * 0.8, -4, 12, hair, 22);
  if (s.hair === 'long') {
    g.beginPath();
    g.moveTo(-fr - 3, -6);
    g.quadraticCurveTo(-fr - 7, fr + 20, -fr + 2, fr + 34);
    g.lineTo(fr - 2, fr + 34);
    g.quadraticCurveTo(fr + 7, fr + 20, fr + 3, -6);
    g.fill();
  }
  if (s.hair === 'wings')
    for (const k of [1, -1]) {
      g.beginPath();
      g.moveTo(k * 5, -fr - 3);
      g.quadraticCurveTo(k * (fr + 15), -fr + 2, k * (fr + 9), 11);
      g.quadraticCurveTo(k * (fr + 15), fr - 4, k * (fr + 3), fr + 13);
      g.quadraticCurveTo(k * (fr - 8), fr, k * (fr - 5), -4);
      g.fill();
    }
  if (s.hair === 'curls')
    for (let k = 0; k < 26; k++)
      disc(g, Math.cos(2.7 + (k / 25) * 4.1) * (fr + 5 + 3 * r()), Math.sin(2.7 + (k / 25) * 4.1) * (fr + 5) + 2, 8 + 3 * r(), hair);
  g.fillStyle = '#c08e6c';
  g.fillRect(-8, fr - 6, 16, 16);
  disc(g, 0, 0, fr * 0.92, back ? hair : skin, fr * 1.08);
  if (!back) {
    disc(g, -fr * 0.5, fr * 0.36, 7, 'rgba(214,110,84,.34)');
    disc(g, fr * 0.5, fr * 0.36, 7, 'rgba(214,110,84,.34)');
    /* hair in front */
    g.fillStyle = hair;
    g.beginPath();
    g.moveTo(-fr * 0.95, 2);
    if (s.hair === 'long') {
      g.quadraticCurveTo(-fr * 0.8, -fr, 0, -fr * 0.86);
      g.quadraticCurveTo(fr * 0.8, -fr, fr * 0.95, 2);
      g.quadraticCurveTo(fr * 1.15, -fr * 1.2, 0, -fr * 1.2);
      g.quadraticCurveTo(-fr * 1.15, -fr * 1.2, -fr * 0.95, 2);
    } else {
      g.quadraticCurveTo(-fr * 0.6, -fr * 0.42, 0, -fr * 0.46);
      g.quadraticCurveTo(fr * 0.6, -fr * 0.42, fr * 0.95, 2);
      g.quadraticCurveTo(fr * 1.1, -fr * 1.24, 0, -fr * 1.22);
      g.quadraticCurveTo(-fr * 1.1, -fr * 1.24, -fr * 0.95, 2);
    }
    g.fill();
    /* eyes, brows, a nose, seven freckles that stayed */
    const ex = fr * 0.38,
      ey = fr * 0.04,
      dx = s.eyes === 'side' ? 2.6 : 0,
      dy = s.eyes === 'up' ? -2.8 : 0;
    for (const k of [1, -1]) {
      if (s.eyes === 'shut')
        line(
          g,
          [
            [k * ex - 5, ey],
            [k * ex, ey + 2.4],
            [k * ex + 5, ey],
          ],
          '#3a2820',
          2,
        );
      else {
        disc(g, k * ex, ey, 5.2, '#f4efe4', 4.2 - (s.eyes === 'up' ? 0 : 0.4));
        disc(g, k * ex + dx, ey + dy, 2.7, '#4a3526');
        line(
          g,
          [
            [k * ex - 5.5, ey - 2.4],
            [k * ex, ey - 4.6],
            [k * ex + 5.5, ey - 2.4],
          ],
          '#3a2820',
          1.5,
        );
      }
      line(
        g,
        [
          [k * ex - 5, ey - 9.5 + (s.mouth === 'line' ? 1 : 0)],
          [k * ex + 5, ey - 9.5],
        ],
        hair,
        2.2,
      );
      if (s.eyes === 'glass') {
        g.strokeStyle = '#8a3a2a';
        g.lineWidth = 2.4;
        g.strokeRect(k * ex - 9, ey - 7, 18, 15);
      }
    }
    line(
      g,
      [
        [0, ey + 2],
        [2, fr * 0.36],
        [-1.5, fr * 0.39],
      ],
      'rgba(150,90,66,.8)',
      1.6,
    );
    for (let k = 0; k < 7; k++) disc(g, (k - 3) * 3.6, fr * 0.3 + 2.4 * Math.sin(k * 2.2), 0.9, 'rgba(150,84,52,.8)');
    const my = fr * 0.62;
    if (s.mouth === 'line')
      line(
        g,
        [
          [-7, my],
          [7, my + (i > 20 ? 0 : 0.8)],
        ],
        '#9c4a3c',
        2.4,
      );
    else if (s.mouth === 'smirk')
      line(
        g,
        [
          [-7, my + 1.4],
          [2, my + 1],
          [8, my - 3],
        ],
        '#9c4a3c',
        2.6,
      );
    else if (s.mouth === 'smile')
      line(
        g,
        [
          [-8, my - 1.4],
          [0, my + 3],
          [8, my - 1.4],
        ],
        '#9c4a3c',
        2.8,
      );
    else if (s.mouth === 'o') disc(g, 0, my + 2, 5, '#6a2c26', 6.5);
    else {
      g.fillStyle = '#7a2c26';
      g.beginPath();
      g.moveTo(-10, my - 3);
      g.quadraticCurveTo(0, my - 1, 10, my - 3);
      g.quadraticCurveTo(6, my + 9, 0, my + 9);
      g.quadraticCurveTo(-6, my + 9, -10, my - 3);
      g.fill();
      g.fillStyle = '#f6f0e4';
      g.fillRect(-8, my - 2.4, 16, 4);
      if (s.mouth === 'gap') {
        g.fillStyle = '#5a201c';
        g.fillRect(-1.6 + (i ? 3 : 0), my - 2.4, 4.4, 4.2);
      }
      if (s.mouth === 'braces')
        line(
          g,
          [
            [-8, my - 0.4],
            [8, my - 0.4],
          ],
          '#8a98a8',
          1.6,
        );
      if (s.mouth === 'tongue') disc(g, 2, my + 8, 4.6, '#d8706a', 6);
    }
  }
  cap(g, 0, -fr * 0.86, fr * 0.92, i);
  g.filter = 'none';
  g.restore();
  if (s.also === 'hotdog') {
    g.save();
    g.translate(cx + 30, cy + fr + 6);
    g.rotate(-0.5);
    disc(g, 0, 0, 21, '#d8a45c', 8);
    disc(g, 0, -3, 22, '#a8452e', 4.6);
    line(
      g,
      [
        [-15, -4],
        [-9, -7],
        [-3, -3],
        [3, -7],
        [9, -3],
        [15, -6],
      ],
      '#e8c040',
      2.2,
    );
    g.restore();
  }
  if (s.also === 'dad') {
    /* 1980: he got into one of them, from the side, as far as his cap */
    disc(g, W * 0.95, cy + 2, 21, '#c89272', 25);
    g.fillStyle = '#6a4a2c';
    g.fillRect(W * 0.95 - 24, cy - 24, 40, 14);
    disc(g, W * 0.95 - 13, cy - 1, 2.5, '#3a2820');
    line(
      g,
      [
        [W * 0.95 - 19, cy + 15],
        [W * 0.95 - 8, cy + 18],
      ],
      '#8a3a2c',
      2.4,
    );
  }
  if (s.also === 'thumb') {
    const t = g.createRadialGradient(W * 0.06, H * 0.98, 8, W * 0.06, H * 0.98, 64);
    t.addColorStop(0, '#d88a6a');
    t.addColorStop(0.7, 'rgba(206,120,90,.95)');
    t.addColorStop(1, 'rgba(206,120,90,0)');
    g.fillStyle = t;
    g.fillRect(0, H * 0.4, W * 0.62, H);
  }
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const cap = (g: G, x: number, y: number, w: number, i: number) => {
  poly(
    g,
    [
      [x - w, y + 3],
      [x + w, y + 3],
      [x + w * 0.62, y - 15],
      [x - w * 0.62, y - 15],
    ],
    '#f0ece0',
  );
  poly(
    g,
    [
      [x - w, y + 3],
      [x + w, y + 3],
      [x + w * 0.9, y - 2],
      [x - w * 0.9, y - 2],
    ],
    i % 2 ? '#a8322a' : '#3a6a8a',
  );
};
/** 5 rows of 5, year by year; the last place stays empty */
export const summersTex = () =>
  paint('disummers', 1024, 1024, (g, W, H) => {
    g.fillStyle = '#3c3a34';
    g.fillRect(0, 0, W, H);
    const cw = W / 5,
      ch = H / 5;
    for (let i = 0; i < 25; i++) {
      const x = (i % 5) * cw,
        y = Math.floor(i / 5) * ch;
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.rect(0, 0, cw, ch);
      g.clip();
      if (i < 24) {
        g.save();
        g.translate((cw - 136) / 2, 0);
        g.beginPath();
        g.rect(0, 0, 136, 170);
        g.clip();
        portrait(g, 136, 170, SHOTS[i], i);
        /* years of sun through a window */
        g.fillStyle = `rgba(226,190,130,${lerp(0.3, 0.06, i / 23)})`;
        g.fillRect(0, 0, 136, 170);
        g.restore();
      } else {
        g.fillStyle = '#b8a888';
        g.fillRect((cw - 136) / 2, 0, 136, 170);
      }
      g.fillStyle = '#ece2c6';
      g.fillRect((cw - 136) / 2, 172, 136, 30);
      g.fillStyle = '#3a2f26';
      fit(
        g,
        String(FIRST_SUMMER + i) + (SHOTS[i]?.also === 'mop' ? '  T. at college' : ''),
        cw / 2,
        188,
        126,
        SHOTS[i]?.also === 'mop' ? 15 : 21,
        F.mk,
      );
      g.restore();
    }
  });
/** where the picture of summer i is, as u0 v0 u1 v1 */
export const summerAt = (i: number): [number, number, number, number] => {
  const p = (1 - 136 / (1024 / 5)) / 2 / 5,
    x = (i % 5) / 5,
    y = Math.floor(i / 5) / 5;
  return [x + p, 1 - y - 202 / 1024, x + 0.2 - p, 1 - y];
};

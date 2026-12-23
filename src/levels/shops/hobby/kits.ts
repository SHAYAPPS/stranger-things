// Six ships that are at the bottom of Lake Marrow, as kits. Nobody drowned in any of them: Onni won't stock the others.
import { F, fit } from '../../../kit/signs';
import { PI, rng, TAU } from '../../../core/util';
import { wrapText } from '../leaf';
import type { G, Pt } from '../common-b';
export interface Kit {
  id: string;
  name: string;
  /** what kind of ship, launched and lost */
  what: string;
  years: string;
  parts: number;
  /** the back of the box */
  text: string;
  /** what Onni has written on it */
  note: string;
  sky: [string, string];
  sea: [string, string];
  hull: string;
}
export const KITS: Kit[] = [
  {
    id: 'hattie',
    name: 'Str. Hattie Lund',
    what: 'Ore steamer',
    years: '1898 to 1913',
    parts: 214,
    text: 'Went aground on the last night of the November gale, so close to the harbor light that the keeper lent them a ladder. All twenty-two had breakfast in the lighthouse. The cook saved the pie.',
    note: 'Tested. Floats. This one.',
    sky: ['#2b3440', '#8a8f86'],
    sea: ['#33525a', '#16282e'],
    hull: '#7a2a20',
  },
  {
    id: 'intent',
    name: 'Good Intent',
    what: 'Schooner',
    years: '1871 to 1889',
    parts: 168,
    text: 'Two masts, one cat, and a cargo of grindstones. It was a short way down. The crew rowed home and were late for supper. The cat was not.',
    note: 'Tested. Leave out the grindstones.',
    sky: ['#d98a4a', '#f2d9a0'],
    sea: ['#4a7a78', '#1f3f46'],
    hull: '#3a3024',
  },
  {
    id: 'ines',
    name: 'Little Ines',
    what: 'Harbor tug',
    years: '1904 to 1922',
    parts: 91,
    text: 'Pulled a steamer nine times her size off the sandbar at Muskie Point, and took its place. She was towed home, and went down on the way from embarrassment.',
    note: 'Tested. Good first ship. Good last ship.',
    sky: ['#7fa6b8', '#dfe8dc'],
    sea: ['#3f7a86', '#1d4450'],
    hull: '#1f4a3a',
  },
  {
    id: 'marjorie',
    name: 'Marjorie',
    what: 'Whaleback',
    years: '1893 to 1907',
    parts: 77,
    text: 'A whaleback was built low and round, so that the waves would go over it. They did. She looked like a whale and went where whales go.',
    note: 'Tested. Rolls. They all rolled.',
    sky: ['#4a5a6a', '#b8bfb8'],
    sea: ['#5a7a72', '#263c3a'],
    hull: '#4a4c50',
  },
  {
    id: 'sisters',
    name: 'Two Sisters',
    what: 'Car ferry',
    years: '1911 to 1934',
    parts: 193,
    text: 'Lost in fog, at the dock. She carried twelve people, who stepped off, and one automobile, which was new. Its owner had just waved to it.',
    note: 'Tested. The automobile is part 193. Everybody loses it.',
    sky: ['#b9bcb4', '#dcdcd2'],
    sea: ['#9aa6a2', '#5f716f'],
    hull: '#e4e0d2',
  },
  {
    id: 'barge',
    name: 'Barge No. 9',
    what: 'Barge',
    years: '1926 to 1951',
    parts: 12,
    text: 'Tied up at Old Marrow in October of 1951. When the water came up, nobody thought to untie it.',
    note: 'Not in the catalog. I made this one. 12 parts, one is the rope.',
    sky: ['#24304a', '#6a7890'],
    sea: ['#1d3448', '#0c1a26'],
    hull: '#5a4632',
  },
];
export const kit = (id: string) => KITS.find((k) => k.id === id)!;
/** the ship itself: `k` is the length of it, standing on the water at 0, 0, looking right */
function ship(g: G, id: string, k: number, hull: string) {
  const poly = (p: number[][], c: string) => {
    g.fillStyle = c;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x * k, -y * k) : g.moveTo(x * k, -y * k)));
    g.closePath();
    g.fill();
  };
  const smoke = (x: number, y: number, c = 'rgba(30,28,28,.5)') => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = c;
      g.beginPath();
      g.arc((x - i * 0.05) * k, -(y + i * 0.02 + Math.sin(i) * 0.008) * k, (0.012 + i * 0.006) * k, 0, TAU);
      g.fill();
    }
  };
  const line = (a: number, b: number, c: number, d: number, col = '#1c1814', w = 0.005) => {
    g.strokeStyle = col;
    g.lineWidth = Math.max(0.8, w * k);
    g.beginPath();
    g.moveTo(a * k, -b * k);
    g.lineTo(c * k, -d * k);
    g.stroke();
  };
  if (id === 'hattie') {
    smoke(-0.39, 0.2);
    // prettier-ignore
    poly([[-0.5, 0], [-0.49, 0.07], [0.5, 0.075], [0.47, 0]], hull);
    poly(
      [
        [-0.49, 0.05],
        [-0.49, 0.062],
        [0.5, 0.067],
        [0.495, 0.055],
      ],
      '#e0d6c0',
    );
    poly(
      [
        [0.34, 0.075],
        [0.34, 0.13],
        [0.46, 0.13],
        [0.46, 0.075],
      ],
      '#e4dcc8',
    );
    poly(
      [
        [0.37, 0.13],
        [0.37, 0.17],
        [0.44, 0.17],
        [0.44, 0.13],
      ],
      '#e4dcc8',
    );
    poly(
      [
        [-0.48, 0.07],
        [-0.48, 0.12],
        [-0.33, 0.12],
        [-0.33, 0.07],
      ],
      '#d8cfb8',
    );
    poly(
      [
        [-0.42, 0.12],
        [-0.415, 0.2],
        [-0.37, 0.2],
        [-0.37, 0.12],
      ],
      '#1c1814',
    );
    poly(
      [
        [-0.415, 0.17],
        [-0.415, 0.185],
        [-0.37, 0.185],
        [-0.37, 0.17],
      ],
      '#d8a23a',
    );
    for (let i = 0; i < 11; i++)
      poly(
        [
          [-0.3 + i * 0.055, 0.072],
          [-0.3 + i * 0.055, 0.084],
          [-0.27 + i * 0.055, 0.084],
          [-0.27 + i * 0.055, 0.072],
        ],
        '#5a4a3a',
      );
    line(0.3, 0.075, 0.3, 0.24);
    line(-0.28, 0.07, -0.28, 0.24);
    line(0.3, 0.24, -0.28, 0.24, 'rgba(20,16,14,.6)', 0.002);
  } else if (id === 'intent') {
    // prettier-ignore
    poly([[-0.4, 0], [-0.44, 0.075], [-0.3, 0.06], [0.32, 0.062], [0.46, 0.09], [0.36, 0]], hull);
    line(0.4, 0.075, 0.62, 0.13, '#5a3a22', 0.008);
    for (const [x, h] of [
      [0.12, 0.5],
      [-0.17, 0.46],
    ]) {
      line(x, 0.06, x, h, '#5a3a22', 0.01);
      // prettier-ignore
      poly([[x - 0.01, 0.1], [x - 0.25, 0.105], [x - 0.15, h - 0.11], [x - 0.01, h - 0.05]], '#ece0c0');
      poly(
        [
          [x - 0.015, h - 0.04],
          [x - 0.14, h - 0.105],
          [x - 0.012, h],
        ],
        '#e2d2aa',
      );
    }
    poly(
      [
        [0.14, 0.44],
        [0.14, 0.09],
        [0.36, 0.09],
      ],
      '#f0e6ca',
    );
    poly(
      [
        [0.2, 0.44],
        [0.4, 0.1],
        [0.58, 0.125],
      ],
      '#e6d8b4',
    );
    /* the cat */
    poly(
      [
        [-0.36, 0.068],
        [-0.355, 0.1],
        [-0.345, 0.092],
        [-0.335, 0.1],
        [-0.33, 0.066],
      ],
      '#1c1814',
    );
  } else if (id === 'ines') {
    smoke(-0.02, 0.36);
    // prettier-ignore
    poly([[-0.42, 0], [-0.45, 0.085], [-0.1, 0.08], [0.25, 0.1], [0.46, 0.17], [0.38, 0]], hull);
    poly(
      [
        [-0.44, 0.07],
        [-0.44, 0.09],
        [0.455, 0.175],
        [0.45, 0.15],
      ],
      '#c8a24a',
    );
    poly(
      [
        [-0.2, 0.08],
        [-0.2, 0.18],
        [0.24, 0.18],
        [0.24, 0.1],
      ],
      '#e8dfc8',
    );
    poly(
      [
        [0.08, 0.18],
        [0.08, 0.28],
        [0.24, 0.28],
        [0.24, 0.18],
      ],
      '#a8322a',
    );
    poly(
      [
        [0.1, 0.21],
        [0.1, 0.265],
        [0.225, 0.265],
        [0.225, 0.21],
      ],
      '#20303a',
    );
    poly(
      [
        [-0.08, 0.18],
        [-0.075, 0.37],
        [0.03, 0.37],
        [0.03, 0.18],
      ],
      '#1c1814',
    );
    poly(
      [
        [-0.077, 0.3],
        [-0.077, 0.33],
        [0.03, 0.33],
        [0.03, 0.3],
      ],
      '#e8dfc8',
    );
    for (let i = 0; i < 5; i++) {
      g.fillStyle = '#1c1814';
      g.beginPath();
      g.arc((-0.32 + i * 0.15) * k, -0.035 * k, 0.026 * k, 0, TAU);
      g.fill();
    }
  } else if (id === 'marjorie') {
    smoke(-0.33, 0.2);
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(-0.5 * k, 0);
    g.bezierCurveTo(-0.46 * k, -0.085 * k, -0.3 * k, -0.075 * k, 0, -0.075 * k);
    g.bezierCurveTo(0.3 * k, -0.075 * k, 0.44 * k, -0.08 * k, 0.52 * k, -0.02 * k);
    g.lineTo(0.5 * k, 0);
    g.fill();
    poly(
      [
        [-0.42, 0.06],
        [-0.42, 0.13],
        [-0.27, 0.13],
        [-0.27, 0.06],
      ],
      '#d8d0ba',
    );
    poly(
      [
        [-0.36, 0.13],
        [-0.355, 0.21],
        [-0.32, 0.21],
        [-0.32, 0.13],
      ],
      '#1c1814',
    );
    poly(
      [
        [0.33, 0.06],
        [0.33, 0.1],
        [0.4, 0.1],
        [0.4, 0.06],
      ],
      '#d8d0ba',
    );
    g.fillStyle = 'rgba(240,244,240,.75)';
    g.beginPath();
    g.ellipse(0.02 * k, -0.07 * k, 0.24 * k, 0.018 * k, 0, 0, TAU);
    g.fill();
  } else if (id === 'sisters') {
    smoke(-0.12, 0.33, 'rgba(120,120,116,.4)');
    // prettier-ignore
    poly([[-0.46, 0], [-0.48, 0.1], [0.48, 0.1], [0.46, 0]], hull);
    poly(
      [
        [-0.48, 0.03],
        [-0.48, 0.045],
        [0.47, 0.045],
        [0.47, 0.03],
      ],
      '#2a4a5a',
    );
    poly(
      [
        [-0.4, 0.1],
        [-0.4, 0.18],
        [0.36, 0.18],
        [0.36, 0.1],
      ],
      '#f2efe4',
    );
    poly(
      [
        [-0.24, 0.18],
        [-0.24, 0.24],
        [0.2, 0.24],
        [0.2, 0.18],
      ],
      '#e8e4d6',
    );
    for (let i = 0; i < 9; i++)
      poly(
        [
          [-0.36 + i * 0.08, 0.12],
          [-0.36 + i * 0.08, 0.16],
          [-0.31 + i * 0.08, 0.16],
          [-0.31 + i * 0.08, 0.12],
        ],
        '#4a5a60',
      );
    for (const x of [-0.14, 0.06])
      poly(
        [
          [x, 0.24],
          [x + 0.006, 0.34],
          [x + 0.06, 0.34],
          [x + 0.06, 0.24],
        ],
        '#8a3226',
      );
    /* part 193 */
    poly(
      [
        [0.38, 0.1],
        [0.38, 0.13],
        [0.4, 0.13],
        [0.41, 0.15],
        [0.44, 0.15],
        [0.45, 0.13],
        [0.47, 0.13],
        [0.47, 0.1],
      ],
      '#1c2a4a',
    );
  } else {
    poly(
      [
        [-0.42, 0],
        [-0.43, 0.09],
        [0.43, 0.09],
        [0.42, 0],
      ],
      hull,
    );
    poly(
      [
        [-0.43, 0.075],
        [-0.43, 0.095],
        [0.43, 0.095],
        [0.43, 0.075],
      ],
      '#3a2c20',
    );
    line(0.4, 0.09, 0.56, 0.12, '#c8b88a', 0.006);
    line(0.56, -0.1, 0.56, 0.24, '#2a221a', 0.018);
    /* the roofs of a town, far down on the left */
    for (let i = 0; i < 6; i++) {
      const x = -0.62 + i * 0.09;
      poly(
        [
          [x, 0.11],
          [x, 0.14 + (i % 3) * 0.012],
          [x + 0.035, 0.17 + (i % 3) * 0.012],
          [x + 0.07, 0.14 + (i % 3) * 0.012],
          [x + 0.07, 0.11],
        ],
        '#141c2a',
      );
    }
    g.fillStyle = '#ffd890';
    for (const [x, y] of [
      [-0.585, 0.128],
      [-0.32, 0.13],
    ])
      g.fillRect(x * k, -y * k, 0.014 * k, 0.014 * k);
  }
}
/** the top of the box */
export const lid =
  (q: Kit): Pt =>
  (g, w, h) => {
    const r = rng(q.parts),
      s = g.createLinearGradient(0, 0, 0, h * 0.66);
    s.addColorStop(0, q.sky[0]);
    s.addColorStop(1, q.sky[1]);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,250,235' : '30,30,40'},${r.r(0.03, 0.12)})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h * 0.5, w * r.r(0.08, 0.26), h * r.r(0.02, 0.06), -0.1, 0, TAU);
      g.fill();
    }
    const Y = h * 0.64,
      e = g.createLinearGradient(0, Y, 0, h);
    e.addColorStop(0, q.sea[0]);
    e.addColorStop(1, q.sea[1]);
    g.fillStyle = e;
    g.fillRect(0, Y - h * 0.02, w, h);
    g.save();
    g.translate(w * 0.5, Y + h * 0.015);
    g.rotate(q.id === 'hattie' ? -0.09 : q.id === 'marjorie' ? 0.05 : 0);
    ship(g, q.id, w * (q.id === 'ines' ? 0.62 : 0.8), q.hull);
    g.restore();
    for (let i = 0; i < 46; i++) {
      const y = Y + Math.pow(r(), 1.3) * (h - Y) - h * 0.01,
        k = (y - Y) / (h - Y);
      g.strokeStyle = r() < 0.55 ? `rgba(235,244,240,${0.14 + 0.3 * r()})` : 'rgba(8,20,24,.22)';
      g.lineWidth = h * (0.006 + 0.012 * k);
      const x = r() * w,
        l = w * (0.03 + 0.07 * k);
      g.beginPath();
      g.moveTo(x - l, y);
      g.quadraticCurveTo(x, y - h * (0.012 + 0.03 * k) * (q.id === 'sisters' || q.id === 'barge' ? 0.2 : 1), x + l, y);
      g.stroke();
    }
    if (q.id === 'hattie') {
      g.strokeStyle = 'rgba(230,236,240,.35)';
      g.lineWidth = Math.max(0.8, h / 160);
      for (let i = 0; i < 40; i++) {
        const x = r() * w,
          y = r() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - w * 0.02, y + h * 0.05);
        g.stroke();
      }
    }
    if (q.id === 'sisters') {
      g.fillStyle = 'rgba(224,224,214,.42)';
      g.fillRect(0, h * 0.3, w, h * 0.7);
    }
    /* the band with the name on it */
    g.fillStyle = '#f0e2bc';
    g.fillRect(0, h * 0.81, w, h * 0.19);
    g.fillStyle = '#a8322a';
    g.fillRect(0, h * 0.795, w, h * 0.02);
    g.fillStyle = '#1f2f3a';
    fit(g, q.name, w * 0.045, h * 0.905, w * 0.6, h * 0.14, F.cap, 400, 'left');
    g.fillStyle = '#7a2a20';
    fit(g, q.what, w * 0.955, h * 0.875, w * 0.27, h * 0.07, F.ov, 800, 'right');
    fit(g, q.parts + ' parts', w * 0.955, h * 0.95, w * 0.27, h * 0.06, F.ov, 600, 'right');
    g.fillStyle = '#a8322a';
    g.fillRect(0, 0, w * 0.34, h * 0.13);
    g.fillStyle = '#f6ecd0';
    fit(g, 'Marrow Kits', w * 0.17, h * 0.07, w * 0.3, h * 0.085, F.cap);
  };
/** the back of it, with what Onni thinks */
export const back =
  (q: Kit): Pt =>
  (g, w, h) => {
    g.fillStyle = '#e9ddc0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a8322a';
    g.fillRect(0, 0, w, h * 0.13);
    g.fillStyle = '#f6ecd0';
    fit(g, q.name, w * 0.045, h * 0.07, w * 0.6, h * 0.09, F.cap, 400, 'left');
    fit(g, `${q.what}, ${q.years}`, w * 0.955, h * 0.07, w * 0.34, h * 0.055, F.ov, 600, 'right');
    g.fillStyle = '#2a2a2a';
    g.font = `400 ${h * 0.063}px ${F.cp}`;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    const y = wrapText(g, q.text, w * 0.05, h * 0.25, w * 0.62, h * 0.078);
    /* the plan: a ship in pieces, with numbers */
    g.save();
    g.translate(w * 0.85, h * 0.32);
    g.strokeStyle = '#2a4a5a';
    g.lineWidth = Math.max(1, h / 260);
    const r = rng(q.parts);
    for (let i = 0; i < Math.min(11, q.parts); i++) {
      const a = (i / 11) * TAU,
        x = Math.cos(a) * w * 0.085 * (i % 2 ? 1 : 0.55),
        z = Math.sin(a) * h * 0.13 * (i % 2 ? 1 : 0.55);
      g.save();
      g.translate(x, z);
      g.rotate(r.r(-0.6, 0.6));
      if (i % 3 === 0) g.strokeRect(-w * 0.02, -h * 0.014, w * 0.04, h * 0.028);
      else if (i % 3 === 1) {
        g.beginPath();
        g.arc(0, 0, h * 0.018, 0, TAU);
        g.stroke();
      } else {
        g.beginPath();
        g.moveTo(-w * 0.02, h * 0.015);
        g.lineTo(0, -h * 0.02);
        g.lineTo(w * 0.02, h * 0.015);
        g.closePath();
        g.stroke();
      }
      g.restore();
      g.fillStyle = '#2a4a5a';
      g.font = `600 ${h * 0.03}px ${F.ov}`;
      g.fillText(String(1 + Math.floor((i / 11) * q.parts)).replace('11', '12'), x + w * 0.016, z - h * 0.02);
    }
    g.restore();
    g.fillStyle = 'rgba(60,40,24,.7)';
    g.font = `600 ${h * 0.036}px ${F.ov}`;
    g.fillText(`${q.parts} parts. Glue, thread and patience not included.`, w * 0.05, Math.max(y + h * 0.03, h * 0.72));
    /* his sticker */
    g.save();
    g.translate(w * 0.55, h * 0.875);
    g.rotate(-0.02);
    g.fillStyle = '#ffe27a';
    g.fillRect(-w * 0.41, -h * 0.075, w * 0.82, h * 0.15);
    g.fillStyle = '#24406a';
    fit(g, q.note, 0, h * 0.004, w * 0.77, h * 0.085, F.mk);
    g.restore();
    void PI;
  };

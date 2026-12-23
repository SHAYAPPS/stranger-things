// What is painted on Smelt Run: a river mouth in April, at night, with half the county standing in it.
import { F, fit } from '../../../kit/signs';
import { rng, TAU } from '../../../core/util';
import { at, box, cut, disc, fade, ink, man, ring, shine, wash, woman, type G } from '../reel/draw';
import { card, sheet, type Pt } from '../common-b';
import { BUCKET, LANES, LANTERNS, SLINGS, TARGETS } from './smelt';
/** pixels for a meter of table, and where a place on it is painted (460 x 960) */
export const PX = 878;
const X = (x: number) => (x + 0.262) * PX,
  Y = (y: number) => (1.07 - y) * PX;
const smelt = (g: G, x: number, y: number, s: number, a: number, c = '#d8e6ea') =>
  at(
    g,
    x,
    y,
    s,
    () => {
      cut(g, c, 'M-15,0 Q-6,-5.5 8,-2.4 L15,-5 L13,0 L15,5 L8,2.4 Q-6,5.5 -15,0Z');
      cut(g, 'rgba(60,90,104,.55)', 'M-15,0 Q-6,-5.5 8,-2.4 L8,-0.6 Q-4,-2 -15,0Z');
      disc(g, '#142028', -11, -0.8, 1);
    },
    a,
  );
/** somebody up to the knees in it, with a net on a long pole */
const dipper = (g: G, x: number, y: number, h: number, flip: boolean, coat: string, hat: string) =>
  at(
    g,
    x,
    y,
    h / 100,
    () => {
      ink(g, '#c8a468', 2.4, 'M-4,-52 L56,-30');
      ink(g, '#d8dcd8', 1.8, 'M56,-30 q14,-9 20,2 q-2,14 -16,10Z');
      for (let i = 0; i < 4; i++) ink(g, 'rgba(220,226,222,.6)', 0.7, `M${58 + i * 5},${-34 + i} l${-2 + i},${18 - i * 3}`);
      cut(g, '#4a4a34', 'M-12,0 L-11,-36 L11,-36 L12,0Z');
      cut(g, coat, 'M-14,-34 Q-16,-66 -6,-70 L7,-70 Q16,-64 13,-34Z');
      cut(g, coat, 'M4,-64 L30,-46 L27,-38 L0,-50Z');
      disc(g, '#e8bc98', 2, -80, 9, 10.5);
      cut(g, hat, 'M-9,-82 Q-9,-96 2,-96 Q13,-96 13,-82 L15,-80 L-10,-80Z');
      disc(g, '#241a14', 7, -80, 1.2);
      ink(g, '#8a3a2c', 1.4, 'M4,-73.6 Q7,-71 10,-74');
    },
    0,
    flip,
  );
const field: Pt = (g0, cw, ch) => {
  const g = g0;
  g.save();
  g.transform(0, -1, 1, 0, 0, ch);
  const w = ch,
    h = cw,
    r = rng(1964);
  wash(g, fade(g, ['#0d2230', '#12384a', '#0f2c3c', '#081824'], 0, 0, 0, h), 0, 0, w, h);
  /* the banks: old snow, mud, birches */
  for (const s of [0, 1]) {
    g.save();
    if (s) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    cut(g, '#2c2a20', `M0,0 L96,0 Q60,110 84,210 T58,430 Q92,520 52,640 L0,700Z`);
    cut(g, '#d8dede', `M0,0 L70,0 Q36,100 60,200 T34,410 Q60,500 30,600 L0,650Z`);
    cut(g, '#b8c4c8', `M0,40 Q30,110 34,210 T14,400 L0,420Z`);
    for (let i = 0; i < 5; i++) {
      const y = 96 + i * 112;
      box(g, '#efe9dc', 6 + (i % 2) * 14, y - 60, 7, 74, 2);
      for (let q = 0; q < 5; q++) box(g, '#2a2622', 6 + (i % 2) * 14, y - 52 + q * 14, 5, 2);
    }
    g.restore();
  }
  /* the river comes down in long strokes */
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = r.r(0.1, 0.4);
    const x = r.r(80, w - 80),
      y = r() * h;
    ink(g, r() < 0.7 ? '#4a93a4' : '#a8d4d8', r.r(1, 3), `M${x},${y} q${r.r(-12, 12)},24 ${r.r(-6, 6)},${r.r(40, 90)}`);
  }
  g.globalAlpha = 1;
  /* the moon, lying in it in pieces */
  for (let i = 0; i < 9; i++) disc(g, i % 2 ? '#ffe9b0' : '#fff6da', w * 0.455 + Math.sin(i * 2.1) * 9, 560 + i * 11, 52 - i * 4.6, 4.2);
  /* and the smelt go up */
  for (let i = 0; i < 80; i++) {
    const k = i / 80,
      y = 170 + k * 720,
      x = w * 0.455 + Math.sin(k * 9) * 60 + r.r(-64, 64);
    g.globalAlpha = r.r(0.5, 1);
    smelt(g, x, y, r.r(0.8, 1.35), Math.PI / 2 + Math.cos(k * 9) * 0.35 + r.r(-0.2, 0.2), r.pick(['#d8e6ea', '#b8ccd4', '#eef6f4']));
  }
  g.globalAlpha = 1;
  /* light under the lanterns */
  for (const p of LANTERNS) {
    shine(g, X(p[0]), Y(p[1]), 92, '#ffc05a', 0.95);
    ring(g, '#ffe2a0', 2.5, X(p[0]), Y(p[1]), 46);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      cut(
        g,
        i & 1 ? '#e8582e' : '#ffe2a0',
        `M${X(p[0]) + Math.cos(a) * 36},${Y(p[1]) + Math.sin(a) * 36} L${X(p[0]) + Math.cos(a + 0.2) * 44},${Y(p[1]) + Math.sin(a + 0.2) * 44} L${X(p[0]) + Math.cos(a - 0.2) * 44},${Y(p[1]) + Math.sin(a - 0.2) * 44}Z`,
      );
    }
  }
  dipper(g, X(-0.205), Y(0.36), 108, false, '#a8382a', '#e8b84a');
  dipper(g, X(0.158), Y(0.37), 108, true, '#3a5a8a', '#c8402e');
  /* what is printed for the player */
  const word = (t: string, x: number, y: number, ww: number, px: number, c: string, a = 0, sh = '#0a1820', font = F.cap) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = sh;
    fit(g, t, 2, 2.5, ww, px, font);
    g.fillStyle = c;
    fit(g, t, 0, 0, ww, px, font);
    g.restore();
  };
  [...'SMELT'].forEach((c, i) => {
    const t = TARGETS[i],
      x = X((t.a[0] + t.b[0]) / 2) + (i < 3 ? 34 : -34),
      y = Y((t.a[1] + t.b[1]) / 2);
    disc(g, '#c8402e', x, y, 14);
    ring(g, '#ffe2a0', 2, x, y, 14);
    word(c, x + (i < 3 ? 30 : -30), y, 26, 26, '#ffe2a0');
  });
  [...'NET'].forEach((c, i) => {
    const x = X(LANES[i][0]),
      y = Y(LANES[i][1]);
    disc(g, '#1f5a6a', x, y + 46, 13);
    ring(g, '#ffe2a0', 2, x, y + 46, 13);
    word(c, x, y - 26, 30, 28, '#ffe2a0');
  });
  word('Bucket', X(BUCKET[0]) + 4, Y(BUCKET[1]) - 44, 62, 19, '#ffe2a0', -0.12);
  ring(g, '#ffe2a0', 3, X(BUCKET[0]), Y(BUCKET[1]), 19);
  for (const [i, s] of SLINGS.entries()) {
    const c = s.reduce((q, p) => [q[0] + X(p[0]) / 3, q[1] + Y(p[1]) / 3], [0, 0]);
    disc(g, 'rgba(255,190,90,.3)', c[0] + (i ? -6 : 6), c[1], 26);
  }
  word('The smelt are running', w * 0.455, Y(0.43), 214, 24, '#fff6da');
  word('everything counts double', w * 0.455, Y(0.43) + 25, 170, 15, '#ffc05a', 0, '#0a1820', F.ov);
  word('Cold', X(-0.24), Y(0.2), 40, 16, '#bfe2ea', -1.35);
  word('Wet', X(0.186), Y(0.2), 40, 16, '#bfe2ea', 1.35);
  for (let i = 0; i < 6; i++)
    ink(g, 'rgba(190,226,234,.55)', 2.6, `M0,${h - 66 + i * 12} ${Array.from({ length: 12 }, () => 'q10,-9 20,0 t20,0').join(' ')}`);
  word('The Lake', w * 0.455, h - 44, 120, 26, '#bfe2ea');
  /* the lane */
  box(g, '#6a4a2c', X(0.212), 90, w - X(0.212), h);
  for (let i = 0; i < 9; i++) box(g, i & 1 ? '#7e5a36' : '#5a3e24', X(0.212), 200 + i * 80, w - X(0.212), 40);
  /* where 22 years of balls have been */
  for (let i = 0; i < 60; i++) {
    g.globalAlpha = r.r(0.04, 0.16);
    ink(g, '#04080c', r.r(1, 4), `M${r.r(90, w - 100)},${r.r(300, h - 100)} l${r.r(-20, 20)},${r.r(20, 90)}`);
  }
  g.globalAlpha = 1;
  g.restore();
};
const glass: Pt = (g, w, h) => {
  wash(g, fade(g, ['#0c1430', '#1c2f58', '#3a5a78', '#1c3a4a', '#0c1c28'], 0, 0, 0, h), 0, 0, w, h);
  const r = rng(22);
  for (let i = 0; i < 70; i++) disc(g, '#fff6da', r() * w, r() * h * 0.42, r.r(0.6, 1.8));
  shine(g, w * 0.8, h * 0.2, 130, '#ffe9b0', 0.8);
  disc(g, '#fff3cc', w * 0.8, h * 0.2, 40);
  disc(g, '#ecd8a0', w * 0.785, h * 0.18, 8);
  disc(g, '#ecd8a0', w * 0.825, h * 0.225, 5);
  cut(
    g,
    '#0e1c2c',
    `M0,${h * 0.52} ${Array.from({ length: 22 }, (_, i) => `L${i * 26},${h * (i & 1 ? 0.4 + r() * 0.03 : 0.5)}`).join(' ')} L${w},${h * 0.52} L${w},${h * 0.56} L0,${h * 0.56}Z`,
  );
  wash(g, fade(g, ['#2c6272', '#123648', '#0a2030'], 0, h * 0.53, 0, h), 0, h * 0.53, w, h * 0.47);
  for (let i = 0; i < 11; i++) disc(g, '#ffeeb8', w * 0.8 + Math.sin(i * 1.8) * 14, h * 0.56 + i * 12, 46 - i * 2, 3.6);
  for (let i = 0; i < 90; i++) smelt(g, w * (0.2 + 0.5 * r()) + 30, h * (0.6 + 0.36 * r()), r.r(0.8, 1.5), r.r(-0.5, 0.2) + Math.PI);
  /* the county */
  for (let i = 0; i < 9; i++) {
    const x = w * (0.04 + i * 0.115),
      y = h * (0.6 + (i % 2) * 0.03);
    shine(g, x + 12, y - 30, 26, '#ffc05a', 0.8);
    (i % 3 === 1 ? woman : man)(g, x, y, 62, ['#1c2834', '#241c28', '#18242a'][i % 3], { arm: 1 } as any);
    disc(g, '#ffe6a0', x + 12, y - 30, 3);
  }
  dipper(g, w * 0.17, h * 0.98, 172, false, '#b83a2a', '#e8b84a');
  dipper(g, w * 0.86, h * 0.99, 164, true, '#3a6a5a', '#8a2a5a');
  /* a man with the net on his own head, and the woman who did it */
  at(g, w * 0.6, h * 0.99, 1.5, () => {
    cut(g, '#c88a3a', 'M-16,-34 Q-18,-66 -7,-70 L7,-70 Q18,-66 15,-34Z');
    cut(g, '#4a4a34', 'M-14,0 L-13,-36 L13,-36 L14,0Z');
    disc(g, '#e8bc98', 0, -80, 10, 11);
    ink(g, '#241a14', 1.6, 'M-5,-82 l3,1 M3,-81 l3,-1 M-4,-74 q4,-3 8,0');
    ink(g, '#e8ecea', 2, 'M-17,-92 q17,-14 34,0 q4,20 -7,34 q-10,6 -20,0 q-11,-14 -7,-34Z');
    for (let i = 0; i < 5; i++) ink(g, 'rgba(232,236,234,.75)', 0.9, `M${-14 + i * 7},-97 q${3 - i},20 ${2 - i},40 M-17,${-92 + i * 8} q17,5 34,0`);
    smelt(g, 4, -100, 1, 2.4);
  });
  at(g, w * 0.44, h * 1.0, 1.6, () => {
    ink(g, '#c8a468', 2.6, 'M10,-50 L66,-92');
    cut(g, '#4a4a34', 'M-13,0 L-12,-36 L12,-36 L13,0Z');
    cut(g, '#d8584a', 'M-15,-34 Q-17,-66 -6,-70 L7,-70 Q17,-64 14,-34Z');
    cut(g, '#d8584a', 'M4,-64 L32,-58 L30,-50 L0,-52Z');
    cut(g, '#5a2c1a', 'M-14,-70 Q-18,-98 2,-98 Q18,-96 14,-76 L16,-62 L-16,-60Z');
    disc(g, '#f0c4a4', 2, -80, 9.5, 11);
    cut(g, '#ffffff', 'M-3,-76 Q3,-66 9,-77Z');
    ink(g, '#241a14', 1.6, 'M-4,-84 q2,-3 4,0 M5,-84 q2,-3 4,0');
    cut(g, '#e8b84a', 'M-15,-88 Q0,-106 16,-88 L20,-86 L-18,-85Z');
  });
  const big = (t: string, x: number, y: number, ww: number, px: number, a: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.lineJoin = 'round';
    g.font = `400 ${px}px ${F.cap}`;
    g.fillStyle = '#7a1c14';
    fit(g, t, 5, 7, ww, px, F.cap);
    g.fillStyle = fade(g, ['#fff6da', '#ffd05a', '#f08a3a'], 0, -px * 0.4, 0, px * 0.4);
    fit(g, t, 0, 0, ww, px, F.cap);
    g.restore();
  };
  big('Smelt', w * 0.27, h * 0.27, w * 0.48, 116, -0.06);
  big('Run', w * 0.55, h * 0.36, w * 0.3, 100, -0.06);
  /* windows for the reels and the small lamps */
  box(g, '#0a0a0c', w * 0.3, h * 0.03, w * 0.4, h * 0.1, 5);
  g.strokeStyle = '#e8b84a';
  g.lineWidth = 3;
  g.strokeRect(w * 0.3, h * 0.03, w * 0.4, h * 0.1);
  g.fillStyle = '#ffe2a0';
  fit(g, 'pounds', w * 0.76, h * 0.085, w * 0.1, h * 0.05, F.cap);
  box(g, 'rgba(8,14,20,.82)', 0, h * 0.945, w, h * 0.055);
  [
    ['Ball', 0.07],
    ['1', 0.135],
    ['2', 0.185],
    ['3', 0.235],
    ['Again', 0.36],
    ['Tilt', 0.55],
    ['Game over', 0.78],
  ].forEach(([t, x]) => {
    g.fillStyle = '#ffe2a0';
    fit(g, t as string, w * (x as number), h * 0.973, w * 0.16, h * 0.036, F.ov, 800);
  });
};
/** where the small lamps under the picture are: 1 2 3, again, tilt, over (0..1 across the glass) */
export const PILOTS = [0.135, 0.185, 0.235, 0.425, 0.6, 0.875];
const cab: Pt = (g, w, h) => {
  wash(g, '#e9dcc0', 0, 0, w, h);
  const r = rng(8);
  cut(g, '#b8362a', `M0,${h} L0,${h * 0.62} ${Array.from({ length: 9 }, () => 'q28,-46 56,0').join(' ')} L${w},${h}Z`);
  cut(g, '#1f4a5a', `M0,${h} L0,${h * 0.8} ${Array.from({ length: 9 }, () => 'q28,-40 56,0').join(' ')} L${w},${h}Z`);
  for (let i = 0; i < 6; i++) smelt(g, 60 + i * 76, h * (0.24 + (i % 2) * 0.16), 2.5, i % 2 ? 0.1 : -0.12, i % 2 ? '#1f4a5a' : '#b8362a');
  for (let i = 0; i < 80; i++) {
    g.globalAlpha = r.r(0.05, 0.3);
    box(g, r() < 0.6 ? '#3a2c1c' : '#fff6e0', r() * w, r() * h, r.r(2, 22), r.r(0.6, 2.2));
  }
  g.globalAlpha = 1;
};
export const smeltSheet = () =>
  sheet(
    'smelt',
    1024,
    1024,
    () => [
      ['field', 960, 460, field],
      ['glass', 520, 440, glass],
      ['cab', 460, 200, cab],
      [
        'card',
        230,
        96,
        card(['3 balls for a quarter', 'Light S M E L T: they run', '8,000 pounds: ball for free'], {
          bg: '#f4eeda',
          fg: '#26242c',
          font: F.ov,
          wt: 700,
          seed: 3,
        }),
      ],
      ['best', 220, 96, card(['Most ever:', '19,640 lb.', 'Hilda K., 1971'], { bg: '#f4eeda', fg: '#28407a', seed: 5 })],
      ['legion', 230, 96, card(['From the Veterans’ Hall.', 'They miss it.'], { bg: '#f4efe0', fg: '#26242c', seed: 4 })],
      ...[...'SMELT'].map((c, i): [string, number, number, Pt] => ['t' + i, 44, 40, card(c, { bg: '#ffe2a0', fg: '#a8281e', font: F.cap, k: 1 })]),
    ],
    0.5,
  );

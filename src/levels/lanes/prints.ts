// Everything at Marrow Lanes that is printed, lettered, engraved or taped to something. Dot Beaudry has run the place since 1953
// and has never seen a reason to buy a sign.
import { F, fit } from '../../kit/signs';
import { rng, TAU } from '../../core/util';
import { old, person } from '../whitlock/photos';
import { ground, letters, ring, scrawl, script, sheet, tape, type G, type Painter } from '../whitlock/sheet';
const INK = '#26201a',
  BLUE = '#2a3c66',
  RED = '#a82c1e';
/** the league: teams are called after what people do all day. c is the shirt, s what is stitched on it */
export const TEAMS: Record<string, { n: string; who: string; c: string; s: string; w: number; l: number }> = {
  night: { n: 'Night Shift', who: 'the dam', c: '#27405e', s: '#f2c24e', w: 23, l: 7 },
  press: { n: 'Permanent Press', who: 'Ideal Cleaners', c: '#9cc4ac', s: '#8a3426', w: 20, l: 10 },
  order: { n: 'Short Order', who: 'the Heron', c: '#a83a2a', s: '#f4e6c4', w: 18, l: 12 },
  bolts: { n: 'Nuts & Bolts', who: 'Kivela Hardware', c: '#d07a2a', s: '#3a2014', w: 16, l: 14 },
  shave: { n: 'Close Shaves', who: "Toivo's chair", c: '#ece4d0', s: '#a82c1e', w: 14, l: 16 },
  fees: { n: 'Late Fees', who: 'Second Reel', c: '#5a3f6e', s: '#f0a83c', w: 12, l: 18 },
  dead: { n: 'Dead Letters', who: 'the post office', c: '#7a8c98', s: '#26303c', w: 9, l: 21 },
  second: { n: 'Second Opinions', who: 'the clinic', c: '#2f7a74', s: '#f4e6c4', w: 8, l: 22 },
};
/** white letters pushed into black felt. There were never enough of some of them */
const felt = (g: G, w: number, h: number, rows: [string, string?][], o: { head?: string; px?: number; seed?: number } = {}) => {
  g.fillStyle = '#191614';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,240,220,.05)';
  for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1);
  const r = rng(o.seed ?? 5),
    px = o.px ?? h * 0.065;
  let y = h * 0.1;
  const put = (t: string, x: number, size: number, right = false, col = '#f2ead6', max = 1e9) => {
    g.font = `800 ${size}px ${F.ov}`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    let W = [...t].map((c) => g.measureText(c).width + size * 0.09),
      L = W.reduce((a, c) => a + c, 0),
      k = 1;
    /* a long line is pushed together */
    if (L > max) {
      k = max / L;
      W = W.map((q) => q * k);
      L = max;
    }
    let q = right ? x - L : x;
    [...t].forEach((c, i) => {
      g.save();
      g.translate(q + W[i] / 2, y + r.r(-0.5, 0.5));
      g.rotate(r.r(-0.03, 0.03));
      g.fillStyle = col;
      g.textAlign = 'center';
      g.scale(k, 1);
      g.fillText(c, 0, 0);
      g.restore();
      q += W[i];
    });
  };
  if (o.head) {
    g.font = `800 ${px * 1.4}px ${F.ov}`;
    put(o.head, w * 0.06, px * 1.4, false, '#e8a83c', w * 0.88);
    y += px * 2.1;
  }
  for (const [a, c] of rows) {
    put(a, w * 0.06, px, false, undefined, w * (c ? 0.89 : 0.6) - (c?.length ?? 0) * px * 0.62);
    if (c) put(c, w * 0.95, px, true);
    y += (h * 0.96 - (o.head ? px * 2.1 : 0) - h * 0.08) / rows.length;
  }
};
export const menu: Painter = (g, w, h) =>
  felt(
    g,
    w,
    h,
    [
      ['HOT DOG', '.75'],
      ['THE GOOD HOT DOG', '1.10'],
      ['PASTY', '1.25'],
      ['PASTY, TODAYS', '1.50'],
      ['FRIES', '.60'],
      ['POP C0RN', '.40'],
      ['L0ON POP', '.45'],
      ['C0FFEE', '.30'],
      ['EGG, PICKLED', '.25'],
      ['EGG, ON A DARE', '.50'],
    ],
    { head: 'SNACKS', seed: 3 },
  );
export const standings: Painter = (g, w, h) => {
  const T = Object.values(TEAMS).map((t) => [t.n.toUpperCase(), `${t.w} - ${t.l}`, t.w] as [string, string, number]);
  /* nobody has ever been able to explain how the empty lane got into the league */
  T.push(['BYE', '10 - 20', 10]);
  T.sort((a, b) => b[2] - a[2]);
  felt(
    g,
    w,
    h,
    T.map((t, i) => [`${i + 1}  ${t[0]}`, t[1]]),
    { head: 'SATURDAY LEAGUE', seed: 9 },
  );
};
const card =
  (bg: string, seed: number, ls: [string, number, number, string?][]): Painter =>
  (g, w, h) => {
    ground(g, w, h, bg, seed, 0.9);
    for (const [t, y, px, c] of ls) letters(g, t, w / 2, h * y, h * px, { align: 'center', max: w * 0.88, col: c || INK, wt: 700 });
  };
const rules: Painter = (g, w, h) => {
  ground(g, w, h, '#f0e6cc', 14);
  g.fillStyle = RED;
  fit(g, 'HOUSE RULES', w / 2, h * 0.09, w * 0.84, h * 0.1, F.cap);
  g.fillStyle = INK;
  g.font = `700 ${w * 0.058}px ${F.ov}`;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  [
    '1. Lane shoes on the lanes.',
    '2. Do not throw it. Roll it.',
    '3. One at a time.',
    '4. There is a boy back there.',
    '5. If your ball does not come',
    '    back, he is eating.',
    '6. The line is the line.',
    '7. Dot does the oil.',
    '    Nobody else does the oil.',
  ].forEach((t, i) => g.fillText(t, w * 0.07, h * (0.215 + i * 0.077)));
  scrawl(g, '8. No gravy. Wally.', w * 0.07, h * 0.945, w * 0.078, { col: BLUE, up: 0.01 });
};
/** the best anybody ever did, and how they felt that day */
const high: Painter = (g, w, h) => {
  ground(g, w, h, '#ece2c8', 15);
  g.fillStyle = INK;
  fit(g, 'HIGH GAMES', w / 2, h * 0.08, w * 0.8, h * 0.085, F.cap);
  const row = (y: number, a: string, n: string, b: string) => {
    letters(g, a, w * 0.07, h * y, h * 0.052, { wt: 800, max: w * 0.62 });
    letters(g, n, w * 0.93, h * y, h * 0.062, { wt: 800, align: 'right', col: RED });
    script(g, b, w * 0.07, h * (y + 0.056), h * 0.041, { up: 0, max: w * 0.84 });
  };
  row(0.21, 'ROSE TERVO', '257', '1971. Somebody had said something.');
  row(0.36, 'SWEDE MOEN', '238', '1959. He says 239.');
  row(0.51, 'DR. AALTO', '231', '1980. No gas.');
  row(0.66, 'ADMIRAL', '31', '1984. Off the ramp. He is a dog.');
  row(0.81, 'KYLE', '299', 'Tuesday, 2 a.m. Nobody saw it.');
  scrawl(g, 'I saw it.  D.', w * 0.52, h * 0.95, h * 0.05, { col: BLUE, up: 0.02 });
};
/** what the jukebox says it has: the song, how it is written on the strip, whose it is. Four of the ten are the same record */
export const RECORDS: [string, string, string][] = [
  ['harbor', 'LAST ONE ON THE PIER', 'Dale Harju and the Pelicans'],
  ['pie', 'PIE ALL DAY', 'The Gravel Shoulders'],
  ['smelt', 'SMELT RUN', 'The Ice Augers'],
  ['harbor', 'LAST ONE ON THE PIER (SLOW)', 'Dale Harju and the Pelicans'],
  ['corner', 'SAVE ME THE CORNER PIECE', 'The Sunday Hats'],
  ['loyly', "SHUT THE DOOR, YOU'RE LETTING THE", 'L\u00d6YLY OUT. The Steam Room Six'],
  ['harbor', 'LAST ONE ON THE PIER (POLKA)', 'The Steam Room Six'],
  ['blast', 'BLAST THURSDAY', 'Lean Ore'],
  ['', 'HAPPY BIRTHDAY, DOT', 'everybody'],
  ['harbor', 'LAST ONE ON THE PIER (KIDS)', "Mr. Ostrander's class"],
];
const strips: Painter = (g, w, h) => {
  g.fillStyle = '#f2e2b8';
  g.fillRect(0, 0, w, h);
  const T = RECORDS.map(([, a, b]) => [a, b]);
  const W = w / 2,
    H = h / 5;
  T.forEach(([a, b], i) => {
    const x = (i % 2) * W,
      y = Math.floor(i / 2) * H;
    g.fillStyle = '#fbf4dc';
    g.fillRect(x + 4, y + 3, W - 8, H - 6);
    g.fillStyle = RED;
    g.fillRect(x + 4, y + H / 2 - 1, W - 8, 2);
    g.fillRect(x + 4, y + 3, 16, H - 6);
    g.fillStyle = '#fbf4dc';
    g.font = `800 ${H * 0.3}px ${F.ov}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('ABCDE'[Math.floor(i / 2)], x + 12, y + H * 0.3);
    g.fillText(String((i % 2) + 1), x + 12, y + H * 0.7);
    g.fillStyle = INK;
    fit(g, a, x + W / 2 + 8, y + H * 0.29, W * 0.76, H * 0.26, F.ov, 800);
    fit(g, b, x + W / 2 + 8, y + H * 0.72, W * 0.7, H * 0.21, F.ov, 500);
  });
};
/** Joseph Beaudry, 1951. He could be quiet for longer than anybody in town */
const trapper: Painter = (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#d0d4d2');
  s.addColorStop(0.55, '#a8aca8');
  s.addColorStop(1, '#e4e4de');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a5e5a';
  const r = rng(58);
  for (let i = 0; i < 15; i++) {
    const x = (i / 14) * w,
      H = h * r.r(0.22, 0.42);
    g.beginPath();
    g.moveTo(x, h * 0.56 - H);
    g.lineTo(x + w * 0.055, h * 0.58);
    g.lineTo(x - w * 0.055, h * 0.58);
    g.fill();
  }
  /* a pair of snowshoes, a coat that knew him */
  g.strokeStyle = '#4a3a2a';
  g.lineWidth = 3;
  for (const k of [0, 1]) {
    g.beginPath();
    g.ellipse(w * (0.8 + k * 0.09), h * 0.55, w * 0.045, h * 0.19, 0.08 - k * 0.12, 0, TAU);
    g.stroke();
    g.lineWidth = 1;
    for (let q = -3; q < 4; q++) {
      g.beginPath();
      g.moveTo(w * (0.765 + k * 0.09), h * (0.55 + q * 0.045));
      g.lineTo(w * (0.835 + k * 0.09), h * (0.55 + q * 0.045));
      g.stroke();
    }
    g.lineWidth = 3;
  }
  person(g, w, h, {
    x: 0.42,
    y: 0.36,
    s: 0.125,
    skin: '#a87450',
    hair: '#1c1512',
    hs: 'crop',
    hat: 'flat',
    hc: '#4a3a2c',
    top: '#6a5a44',
    neck: 'collar',
    stache: '#2a201a',
    smile: 0.28,
  });
  old(g, w, h, 'bw', 58);
};
const teamPhoto =
  (k: string, seed: number, faces: [string, string, boolean][]): Painter =>
  (g, w, h) => {
    const T = TEAMS[k],
      s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#6a4a30');
    s.addColorStop(1, '#8a6a48');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,220,160,.2)';
    for (let i = 0; i < 6; i++) g.fillRect(w * (0.04 + i * 0.165), h * 0.05, w * 0.1, h * 0.1);
    faces.forEach(([skin, hair, fem], i) =>
      person(g, w, h, {
        x: 0.17 + i * 0.22,
        y: 0.38 + 0.03 * Math.sin(i * 2 + seed),
        s: 0.115,
        skin,
        hair,
        fem,
        hs: fem ? 'waves' : 'crop',
        top: T.c,
        neck: 'collar',
        nc: T.s,
        smile: 0.4 + 0.3 * Math.sin(i * 1.7 + seed),
        a: 0.05 * Math.sin(i * 2.3 + seed),
      }),
    );
    old(g, w, h, 'colour', seed);
  };
const number =
  (n: number): Painter =>
  (g, w, h) => {
    g.fillStyle = '#e9dcbc';
    g.fillRect(0, 0, w, h);
    g.fillStyle = n > 6 ? '#e2d4b2' : ['#c8602c', '#d8962c', '#7a4426'][(n - 1) % 3];
    g.beginPath();
    g.arc(w / 2, h / 2, h * 0.42, 0, TAU);
    g.fill();
    g.fillStyle = n > 6 ? '#d8c8a4' : '#fbf2da';
    g.font = `400 ${h * 0.62}px ${F.cap}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), w / 2, h * 0.54);
  };
/** ten doors. You can tell a good deal about a town from what it locks up */
const lockers: Painter = (g, w, h) => {
  const N = ['SWEDE', 'ROSE T.', 'LUND', 'D.D.S.', 'TOIVO', 'DELLA', 'KYLE', 'MAYOR', '9', '?'],
    W = w / 5,
    H = h / 2,
    r = rng(44);
  N.forEach((n, i) => {
    const x = (i % 5) * W,
      y = Math.floor(i / 5) * H;
    g.fillStyle = ['#c05a28', '#dc9a34', '#7a4426', '#dc9a34', '#c05a28', '#7a4426', '#c05a28', '#dc9a34', '#c05a28', '#7a4426'][i];
    g.fillRect(x, y, W, H);
    g.strokeStyle = 'rgba(30,14,4,.7)';
    g.lineWidth = 4;
    g.strokeRect(x + 3, y + 3, W - 6, H - 6);
    g.strokeStyle = 'rgba(255,235,200,.22)';
    g.lineWidth = 2;
    g.strokeRect(x + 7, y + 7, W - 14, H - 14);
    g.fillStyle = 'rgba(30,14,4,.55)';
    for (const q of [0.1, 0.13, 0.16, 0.82, 0.85, 0.88]) g.fillRect(x + W * 0.26, y + H * q, W * 0.48, 3.4);
    g.fillStyle = '#c8c0ac';
    g.fillRect(x + W * 0.8, y + H * 0.46, W * 0.08, H * 0.1);
    tape(g, x + W * 0.49, y + H * 0.272, W * 0.74, H * 0.1, r.r(-0.03, 0.03), '#efe4c4');
    letters(g, n, x + W * 0.49, y + H * 0.302, H * 0.078, { align: 'center', max: W * 0.62, wt: 800 });
  });
  const note = (i: number, t: string[], col = BLUE) => {
    const x = (i % 5) * W + W * 0.12,
      y = Math.floor(i / 5) * H + H * 0.4;
    g.save();
    g.translate(x, y);
    g.rotate(0.03 * (i % 3) - 0.03);
    g.fillStyle = '#f6efd8';
    g.fillRect(0, 0, W * 0.62, H * 0.075 * t.length + 14);
    t.forEach((q, k) => scrawl(g, q, 5, 18 + k * H * 0.078, H * 0.064, { col, up: 0, max: W * 0.55 }));
    g.restore();
  };
  note(6, ['See me. D.'], RED);
  note(7, ['has never', 'bowled']);
  note(3, ['floss']);
  /* rusted shut since before Dot */
  g.fillStyle = '#6a4a2a';
  g.beginPath();
  g.arc(4 * W + W * 0.84, H + H * 0.53, 13, 0, TAU);
  g.fill();
  g.fillStyle = '#4a3018';
  g.fillRect(4 * W + W * 0.74, H + H * 0.53, W * 0.2, H * 0.09);
};
const spray: Painter = (g, w, h) => {
  g.fillStyle = '#e8e0c8';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#2f7a74';
  g.fillRect(0, h * 0.16, w, h * 0.42);
  g.fillStyle = '#fbf2da';
  fit(g, 'FEET', w / 2, h * 0.3, w * 0.82, h * 0.22, F.cap);
  fit(g, 'YOU ARE WELCOME', w / 2, h * 0.49, w * 0.84, h * 0.08, F.ov, 800);
  g.fillStyle = INK;
  fit(g, 'one squirt per foot', w / 2, h * 0.72, w * 0.84, h * 0.09, F.ov, 600);
  fit(g, 'not for hair, Kyle', w / 2, h * 0.86, w * 0.84, h * 0.09, F.mk);
};
const oilCan: Painter = (g, w, h) => {
  g.fillStyle = '#c05a28';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4e6c4';
  g.fillRect(0, h * 0.2, w, h * 0.5);
  g.fillStyle = INK;
  fit(g, 'LANE OIL', w / 2, h * 0.36, w * 0.8, h * 0.17, F.cap);
  fit(g, '1 GAL.', w / 2, h * 0.55, w * 0.4, h * 0.1, F.ov, 800);
  tape(g, w * 0.5, h * 0.83, w * 0.8, h * 0.17, -0.03, '#efe4c4');
  scrawl(g, "DOT'S. HANDS OFF.", w * 0.16, h * 0.865, h * 0.095, { col: RED, max: w * 0.68, up: 0.01 });
};
const scoresheet: Painter = (g, w, h) => {
  ground(g, w, h, '#eef0e0', 41, 0.6);
  g.strokeStyle = 'rgba(40,80,70,.8)';
  g.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    g.beginPath();
    g.moveTo(w * 0.04, h * (0.16 + i * 0.1));
    g.lineTo(w * 0.96, h * (0.16 + i * 0.1));
    g.stroke();
  }
  for (let i = 0; i <= 11; i++) {
    const x = w * (0.2 + (i * 0.76) / 11);
    g.beginPath();
    g.moveTo(x, h * 0.16);
    g.lineTo(x, h * 0.96);
    g.stroke();
  }
  const r = rng(6);
  letters(g, 'LANES 3 + 4', w * 0.04, h * 0.11, h * 0.07);
  ['Swede', 'Dot', 'Rose', 'Aalto'].forEach((n, i) => {
    script(g, n, w * 0.05, h * (0.23 + i * 0.1), h * 0.062, { up: 0 });
    for (let k = 0; k < 8 - i; k++)
      script(g, r.pick(['X', '9', '/', '8', '-', '7', 'X']), w * (0.222 + (k * 0.76) / 11), h * (0.23 + i * 0.1), h * 0.06, { up: 0 });
  });
  ring(g, w * 0.86, h * 0.86, h * 0.1);
};
const glassBlocks: Painter = (g, w, h) => {
  const nx = 12,
    ny = 5,
    W = w / nx,
    H = h / ny,
    r = rng(12);
  g.fillStyle = '#3a4650';
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = i * W + 2,
        y = j * H + 2,
        /* the sign outside is orange, and it is dark behind it */
        d = Math.exp(-(((i - 7.5) / 3.2) ** 2) - ((j - 1.6) / 1.7) ** 2),
        q = g.createRadialGradient(x + W * 0.4, y + H * 0.36, 1, x + W / 2, y + H / 2, W * 0.75);
      const c = (a: number) => `rgb(${Math.round(40 + 215 * d * a)},${Math.round(58 + 90 * d * a)},${Math.round(84 - 20 * d * a)})`;
      q.addColorStop(0, c(1 + r.r(-0.1, 0.1)));
      q.addColorStop(0.7, c(0.6));
      q.addColorStop(1, c(0.25));
      g.fillStyle = q;
      g.fillRect(x, y, W - 4, H - 4);
      g.strokeStyle = `rgba(255,240,220,${0.1 + 0.25 * d})`;
      g.lineWidth = 1;
      g.strokeRect(x + 4, y + 4, W - 12, H - 12);
    }
};
export const prints = () =>
  sheet('lanes', 2048, 1536, (s) => {
    s.add('menu', 380, 420, menu);
    s.add('standings', 420, 400, standings);
    s.add('rules', 300, 380, rules);
    s.add('high', 300, 380, high);
    s.add('strips', 380, 250, strips);
    s.add('trapper', 170, 220, trapper);
    s.add(
      'team night',
      260,
      180,
      teamPhoto('night', 3, [
        ['#d9a784', '#6b4a2a', false],
        ['#e0b08c', '#8a5c30', false],
        ['#c98f68', '#1c1512', false],
        ['#e8b796', '#b8b4aa', false],
      ]),
    );
    s.add(
      'team press',
      260,
      180,
      teamPhoto('press', 8, [
        ['#e8b796', '#d8d4ca', true],
        ['#dcaa8a', '#8a5c30', true],
        ['#a8704a', '#1c1512', true],
        ['#e6c2ad', '#a8602c', true],
      ]),
    );
    s.add('score', 290, 200, scoresheet);
    s.add('lockers', 520, 560, lockers);
    s.add('juke', 460, 76, (g, w, h) => {
      g.fillStyle = '#ffe0a8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#7a1c14';
      fit(g, 'MEADOWLARK 100', w / 2, h * 0.56, w * 0.94, h * 0.74, F.cap);
    });
    s.add(
      'restroom',
      150,
      80,
      card('#f4ecd6', 34, [
        ['REST ROOM', 0.44, 0.3],
        ['JIGGLE IT.', 0.82, 0.24, RED],
      ]),
    );
    s.add('kyle', 150, 60, card('#e8a83c', 35, [['KYLE ONLY', 0.66, 0.5, '#3a2014']]));
    s.add('spray', 90, 120, spray);
    s.add('oil', 120, 130, oilCan);
    s.add(
      'gum',
      130,
      90,
      card('#f4ecd6', 36, [
        ['1\u00a2', 0.42, 0.4, RED],
        ['ASSORTED RED', 0.84, 0.2],
      ]),
    );
    for (let n = 1; n < 8; n++) s.add('n' + n, 110, 96, number(n));
    s.add('blocks', 420, 176, glassBlocks);
    s.add('shoes', 380, 90, card('#e8a83c', 20, [['SHOES 50¢.  WE KEEP YOURS.', 0.68, 0.44, '#3a2014']]));
    s.add('sizes', 420, 26, (g, w, h) => {
      g.fillStyle = '#5a3a22';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) letters(g, String(4 + i), w * ((i + 0.5) / 10), h * 0.8, h * 0.72, { align: 'center', col: '#f2e2b8', wt: 800 });
    });
    s.add(
      'halvorsen',
      150,
      70,
      card('#f4ecd6', 21, [
        ['HALVORSEN.', 0.42, 0.3],
        ['DO NOT SPRAY.', 0.82, 0.27, RED],
      ]),
    );
    s.add('boy', 420, 64, card('#e9dcbc', 22, [['PLEASE REMEMBER: THERE IS A BOY BACK THERE.', 0.68, 0.42, '#7a2c1c']]));
    s.add(
      'four',
      190,
      90,
      card('#f4ecd6', 23, [
        ['LANE 4 PULLS LEFT.', 0.42, 0.26],
        ['WE KNOW.', 0.82, 0.26],
      ]),
    );
    s.add(
      'balls',
      230,
      110,
      card('#f0e4c4', 24, [
        ['HOUSE BALLS 8 10 12 14 16', 0.38, 0.22],
        ['THE 15 IS IN THE LAKE.', 0.76, 0.22, BLUE],
      ]),
    );
    s.add(
      'plug',
      190,
      100,
      card('#f4e27a', 25, [
        ['DO NOT UNPLUG.', 0.36, 0.24, RED],
        ['IT SULKS.', 0.78, 0.24],
      ]),
    );
    s.add('trophy', 200, 74, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#e0c47a');
      q.addColorStop(0.5, '#b08a40');
      q.addColorStop(1, '#d8b86a');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a2014';
      fit(g, 'LEAGUE CHAMPIONS', w / 2, h * 0.34, w * 0.88, h * 0.28, F.ov, 800);
      fit(g, '1897', w / 2, h * 0.74, w * 0.5, h * 0.38, F.ov, 800);
    });
    s.add('off', 150, 84, (g, w, h) => {
      ground(g, w, h, '#f4ecd6', 26);
      scrawl(g, 'They took $4 off.', w * 0.06, h * 0.62, h * 0.3, { col: BLUE, up: 0.03, max: w * 0.88 });
    });
    s.add(
      'eggs',
      120,
      90,
      card('#f4ecd6', 27, [
        ['EGGS', 0.45, 0.34, RED],
        ['(1974)', 0.84, 0.24],
      ]),
    );
    s.add('jb', 70, 24, (g, w, h) => {
      tape(g, w / 2, h / 2, w, h, 0, '#e8dcb8');
      letters(g, 'J.B.', w / 2, h * 0.78, h * 0.66, { align: 'center' });
    });
    s.add(
      'nosale',
      160,
      74,
      card('#f4ecd6', 28, [
        ['NOT FOR SALE.', 0.44, 0.3],
        ['(It is fresh.)', 0.84, 0.24],
      ]),
    );
    s.add('lost', 210, 150, (g, w, h) => {
      ground(g, w, h, '#eee6d0', 29);
      letters(g, 'FOUND IN THE GUTTER', w / 2, h * 0.17, h * 0.105, { align: 'center', wt: 800, max: w * 0.88 });
      ['one ring (says "Ed")', 'one tooth, molar', 'one Ed, asleep'].forEach((t, i) =>
        script(g, t, w * 0.09, h * (0.4 + i * 0.17), h * 0.11, { up: 0, max: w * 0.84 }),
      );
      scrawl(g, 'ask Dot', w * 0.52, h * 0.93, h * 0.13, { col: BLUE, up: 0.03 });
    });
    s.add('league', 210, 270, (g, w, h) => {
      ground(g, w, h, '#e8a83c', 30);
      g.fillStyle = '#3a2014';
      fit(g, 'SATURDAY', w / 2, h * 0.12, w * 0.86, h * 0.12, F.cap);
      fit(g, 'LEAGUE', w / 2, h * 0.25, w * 0.66, h * 0.12, F.cap);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#fbf2da';
        g.beginPath();
        const x = w * (0.33 + i * 0.17),
          y = h * 0.52;
        g.moveTo(x - w * 0.025, y + h * 0.13);
        g.bezierCurveTo(x - w * 0.08, y + h * 0.02, x - w * 0.02, y - h * 0.03, x - w * 0.025, y - h * 0.09);
        g.bezierCurveTo(x - w * 0.04, y - h * 0.15, x + w * 0.04, y - h * 0.15, x + w * 0.025, y - h * 0.09);
        g.bezierCurveTo(x + w * 0.02, y - h * 0.03, x + w * 0.08, y + h * 0.02, x + w * 0.025, y + h * 0.13);
        g.fill();
        g.fillStyle = RED;
        g.fillRect(x - w * 0.026, y - h * 0.065, w * 0.052, h * 0.013);
        g.fillRect(x - w * 0.026, y - h * 0.04, w * 0.052, h * 0.013);
      }
      g.fillStyle = '#3a2014';
      fit(g, 'SIX SHARP', w / 2, h * 0.77, w * 0.7, h * 0.09, F.ov, 800);
      scrawl(g, 'sharp, Wally', w * 0.18, h * 0.93, h * 0.075, { col: BLUE, max: w * 0.7 });
    });
    s.add('wet', 180, 200, (g, w, h) => {
      ground(g, w, h, '#f4d878', 77, 0.5);
      fit(g, 'FRESH', w / 2, h * 0.2, w * 0.82, h * 0.2, F.cap);
      fit(g, 'OIL', w / 2, h * 0.42, w * 0.7, h * 0.24, F.cap);
      ['That means', 'you, Kyle.'].forEach((q, i) => scrawl(g, q, w * 0.12, h * (0.7 + i * 0.17), h * 0.14, { col: BLUE, max: w * 0.78, up: 0.03 }));
    });
    s.add('hours', 200, 200, (g, w, h) => {
      ground(g, w, h, '#f0e6cc', 31);
      letters(g, 'OPEN', w / 2, h * 0.17, h * 0.13, { align: 'center', wt: 800, col: RED });
      ['Noon till Dot is tired.', 'Closed for funerals', 'and the first day', 'of deer season.'].forEach((t, i) =>
        letters(g, t, w / 2, h * (0.36 + i * 0.145), h * 0.085, { align: 'center', max: w * 0.88 }),
      );
    });
    s.add('pencil', 150, 60, card('#f4ecd6', 33, [['PENCIL. RETURN IT.', 0.62, 0.34]]));
    for (const k in TEAMS)
      s.add('back ' + k, 230, 120, (g, w, h) => {
        g.fillStyle = TEAMS[k].c;
        g.fillRect(0, 0, w, h);
        backName(g, TEAMS[k], w / 2, h / 2, w * 0.92, h * 0.86);
      });
    s.add('white', 8, 8, (g, w, h) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
    });
  });
/** what is stitched on the back of a shirt: the team in an arch, and a pin under it */
export function backName(g: G, T: { n: string; c: string; s: string }, x: number, y: number, w: number, h: number) {
  const [a, b] = T.n.split(/ (?=[^ ]+$)/);
  g.save();
  g.translate(x, y);
  g.fillStyle = T.s;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [t, q] of [
    [a, -0.22],
    [b, 0.2],
  ] as [string, number][]) {
    let px = h * 0.42;
    g.font = `400 ${px}px ${F.cap}`;
    const m = g.measureText(t).width;
    if (m > w * 0.94) {
      px *= (w * 0.94) / m;
      g.font = `400 ${px}px ${F.cap}`;
    }
    g.save();
    g.rotate(-0.045);
    g.fillText(t, 0, h * q);
    /* chain stitch */
    g.globalCompositeOperation = 'source-atop';
    g.strokeStyle = 'rgba(0,0,0,.16)';
    g.lineWidth = Math.max(1, px * 0.02);
    for (let i = -20; i < 20; i++) {
      g.beginPath();
      g.moveTo((i / 20) * w * 0.5, h * (q - 0.24));
      g.lineTo((i / 20) * w * 0.5 + h * 0.1, h * (q + 0.24));
      g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = T.s;
  g.lineWidth = Math.max(1.5, h * 0.03);
  g.beginPath();
  g.moveTo(-w * 0.32, h * 0.47);
  g.quadraticCurveTo(0, h * 0.38, w * 0.34, h * 0.44);
  g.stroke();
  g.restore();
}

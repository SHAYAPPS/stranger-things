// Everything in Sound Barn that has words or a picture on it, on one sheet
import { PI, rng, TAU } from '../../../core/util';
import { atlas, card, corkboard, F, fit, grime, typed, wrap, type Day3, type G2, type Pt } from './parts';
import { cover, RECORDS } from './records';
/** the cards that stick up out of the bins, in her handwriting. The first eight are along the wall, then the two islands */
export const BINS = [
  ...[
    'A to F: good',
    'G to L: mixed',
    'M to R: loud',
    'S to Z: sad',
    'Filed under No',
    'Harmonica, regrettably',
    'One good song',
    'Bells & whistles',
  ],
  ...['New. Hands off. Fine, hands on.', 'Rock', 'Rock, but slower', 'Women who mean it', 'Men who mean well', 'Dads'],
  ...['Dance', 'Dance, sitting down', 'Rain', 'Songs about cars', 'Songs about leaving', 'Songs about coming back'],
];
/** three kinds of nothing: the prices June knows by heart */
export const BLANKS: { name: string; min: number; price: string; cents: number; note: string; c: [string, string] }[] = [
  { name: 'Wexler C-60', min: 60, price: '$1.79', cents: 179, note: 'Holds an hour. Hums a little.', c: ['#c8482c', '#f4e8cc'] },
  { name: 'Wexler C-90', min: 90, price: '$2.49', cents: 249, note: 'Longer. Hums longer.', c: ['#2f6a5a', '#f4e8cc'] },
  { name: 'Halcyon Chrome', min: 90, price: '$3', cents: 300, note: 'Not $2.99. I respect you.', c: ['#1c1c24', '#d8dce4'] },
];
/** bands that have never existed, on tour */
const poster =
  (o: { bg: string; fg: string; hi: string; by: string; line: string; foot: string; f: (g: G2, w: number, h: number) => void; font?: string }): Pt =>
  (g, w, h) => {
    g.fillStyle = o.bg;
    g.fillRect(0, 0, w, h);
    g.save();
    o.f(g, w, h);
    g.restore();
    g.fillStyle = o.hi;
    const l = o.by.split('\n');
    l.forEach((t, i) => fit(g, t, w / 2, h * (0.095 + i * 0.105), w * 0.9, h * 0.115, o.font || F.cap, 800));
    g.fillStyle = o.fg;
    fit(g, o.line, w / 2, h * 0.86, w * 0.86, h * 0.055, F.ov, 800);
    fit(g, o.foot, w / 2, h * 0.925, w * 0.86, h * 0.04, F.ov, 600);
    /* corners that have been taped, moved, and taped again */
    g.fillStyle = 'rgba(240,230,190,.55)';
    for (const [x, y] of [
      [0, 0],
      [w - w * 0.13, 0],
    ])
      g.fillRect(x, y, w * 0.13, h * 0.035);
    grime(g, w, h, 0.4, l[0].length);
  };
const disc = (g: G2, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
const POSTERS: Record<string, Pt> = {
  p0: poster({
    bg: '#12182c',
    fg: '#c8d8e8',
    hi: '#6ae0e8',
    by: 'NIGHT\nSIGNALS',
    line: 'Dial by Dark: the tour',
    foot: 'Marrow High gym. Bring a coat.',
    font: F.ov,
    f: (g, w, h) => {
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = `rgba(232,80,150,${0.9 - i * 0.09})`;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(w / 2, h * 0.76, w * (0.08 + i * 0.055), PI * 1.12, PI * 1.88);
        g.stroke();
      }
      g.fillStyle = '#f0f4f8';
      g.fillRect(w * 0.485, h * 0.6, w * 0.03, h * 0.2);
      disc(g, w / 2, h * 0.59, w * 0.035, '#ffd98a');
    },
  }),
  p1: poster({
    bg: '#c87a34',
    fg: '#3a1c0c',
    hi: '#f8ecc8',
    by: 'THE GRAVEL\nSHOULDERS',
    line: 'Pie All Day Tour, 1978',
    foot: 'Nine diners. No encore.',
    f: (g, w, h) => {
      g.fillStyle = '#5a2c14';
      g.beginPath();
      g.moveTo(w * 0.44, h * 0.4);
      g.lineTo(w * 0.56, h * 0.4);
      g.lineTo(w * 1.0, h * 0.8);
      g.lineTo(0, h * 0.8);
      g.fill();
      g.fillStyle = '#f0c860';
      for (let i = 0; i < 5; i++) g.fillRect(w * 0.49, h * (0.43 + i * 0.075), w * 0.02 * (1 + i * 0.35), h * 0.035);
      disc(g, w / 2, h * 0.39, w * 0.1, '#f8dc90');
    },
  }),
  p2: poster({
    bg: '#1a1614',
    fg: '#e8d8c0',
    hi: '#e85028',
    by: 'LEAN\nORE',
    line: 'BLAST THURSDAY',
    foot: 'Quarry Road pit. Ear plugs 10¢.',
    font: F.ov,
    f: (g, w, h) => {
      const r = rng(4);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        g.fillStyle = i % 2 ? '#e8782c' : '#8c2c14';
        g.beginPath();
        g.moveTo(w / 2, h * 0.56);
        g.lineTo(w / 2 + Math.cos(a) * w * r.r(0.25, 0.5), h * 0.56 + Math.sin(a) * w * r.r(0.25, 0.48));
        g.lineTo(w / 2 + Math.cos(a + 0.12) * w * 0.14, h * 0.56 + Math.sin(a + 0.12) * w * 0.14);
        g.fill();
      }
      disc(g, w / 2, h * 0.56, w * 0.13, '#1a1614');
    },
  }),
  p3: poster({
    bg: '#e8c0b8',
    fg: '#4a2434',
    hi: '#7a2c4a',
    by: 'The Larkspur\nSisters',
    line: '“Come In, Love, It’s Late”',
    foot: 'Tea dance. Gloves.',
    f: (g, w, h) => {
      for (const [x, c] of [
        [0.3, '#4a5a9a'],
        [0.5, '#5a6ab0'],
        [0.7, '#4a5a9a'],
      ] as [number, string][]) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(w * (x - 0.1), h * 0.8);
        g.quadraticCurveTo(w * x, h * 0.4, w * (x + 0.1), h * 0.8);
        g.fill();
        disc(g, w * x, h * 0.48, w * 0.062, '#f4dcc8');
        disc(g, w * x, h * 0.452, w * 0.066, '#5a3424');
        disc(g, w * x, h * 0.492, w * 0.05, '#f4dcc8');
      }
      g.fillStyle = '#c8c4c0';
      g.fillRect(w * 0.496, h * 0.56, w * 0.008, h * 0.25);
    },
  }),
  p4: poster({
    bg: '#2a6a80',
    fg: '#f0f4ec',
    hi: '#f4ec9a',
    by: 'THE ICE\nAUGERS',
    line: 'SMELT RUN! Surf’s froze',
    foot: 'Saturday, end of the pier',
    f: (g, w, h) => {
      g.fillStyle = '#d8eaee';
      g.beginPath();
      g.ellipse(w / 2, h * 0.72, w * 0.42, h * 0.075, 0, 0, TAU);
      g.fill();
      disc(g, w / 2, h * 0.72, w * 0.085, '#143a48');
      g.strokeStyle = '#e8b040';
      g.lineWidth = 9;
      g.beginPath();
      for (let i = 0; i < 60; i++) g.lineTo(w / 2 + Math.sin(i * 0.55) * w * 0.05, h * (0.36 + i * 0.006));
      g.stroke();
      g.fillStyle = '#8c2f24';
      g.fillRect(w * 0.36, h * 0.335, w * 0.28, h * 0.022);
    },
  }),
  p5: poster({
    bg: '#3a2a1c',
    fg: '#e8dcc0',
    hi: '#f0b860',
    by: 'THE STEAM\nROOM SIX',
    line: '“Shut the Door!”',
    foot: 'Five of them, as of August',
    f: (g, w, h) => {
      const r = rng(9);
      for (let i = 0; i < 26; i++) disc(g, w * r.r(0.1, 0.9), h * r.r(0.32, 0.6), w * r.r(0.05, 0.14), `rgba(240,232,216,${r.r(0.05, 0.16)})`);
      for (let i = 0; i < 5; i++) {
        disc(g, w * (0.18 + i * 0.16), h * 0.6, w * 0.058, '#e8b89a');
        g.fillStyle = '#f0e8d8';
        g.beginPath();
        g.roundRect(w * (0.11 + i * 0.16), h * 0.66, w * 0.14, h * 0.16, 8);
        g.fill();
        g.fillRect(w * (0.12 + i * 0.16), h * 0.545, w * 0.12, h * 0.024);
      }
    },
  }),
};
/** the backs of a hundred and twenty tapes, side by side */
const spines: Pt = (g, w, h) => {
  const r = rng(77),
    n = 40,
    cols = ['#e8e0cc', '#c8482c', '#2f6a78', '#1c1c20', '#e8b040', '#6a4a7a', '#4a6a3a', '#d8d8d4', '#a8583a'];
  g.fillStyle = '#17120e';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    if (r() < 0.07) continue;
    const x = (i * w) / n,
      c = r.pick(cols);
    g.fillStyle = c;
    g.fillRect(x + 1, 2, w / n - 2, h - 3);
    g.fillStyle = ['#e8e0cc', '#d8d8d4', '#e8b040'].includes(c) ? 'rgba(30,20,14,.8)' : 'rgba(250,244,228,.85)';
    for (let k = 0; k < 9; k++) if (r() < 0.8) g.fillRect(x + w / n / 2 - 2 + r.r(-1.5, 1), h * (0.14 + k * 0.08), r.r(2, 5), h * 0.05);
    g.fillStyle = r.pick(cols);
    g.fillRect(x + 1, h * 0.04, w / n - 2, h * 0.05);
  }
};
/** the tag on the guitar. It goes up every time somebody asks */
export const guitarTag =
  (n: number): Pt =>
  (g, w, h) => {
    const list = [1250, 1275, 1325, 1400, 1500, 1625, 1775, 1950];
    g.fillStyle = '#f4ecd4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a1c14';
    fit(g, 'Vesterby “Blue Hour”', w / 2, h * 0.16, w * 0.86, h * 0.17, F.mk);
    /* the old prices, each with a line through it */
    const k = Math.min(n, list.length - 1);
    for (let i = Math.max(0, k - 3); i < k; i++) {
      const y = h * (0.36 + (i - Math.max(0, k - 3)) * 0.115);
      g.fillStyle = 'rgba(42,28,20,.62)';
      fit(g, '$' + list[i].toLocaleString('en-US'), w / 2, y, w * 0.5, h * 0.11, F.mk);
      g.fillStyle = '#c8281c';
      g.fillRect(w * 0.24, y - 1.5, w * 0.52, 3);
    }
    g.fillStyle = '#c8281c';
    const y = h * (0.36 + Math.min(3, k) * 0.115 + (k ? 0.05 : 0.1));
    fit(g, '$' + list[k].toLocaleString('en-US'), w / 2, y, w * 0.84, h * (k ? 0.18 : 0.26), F.mk);
    g.fillStyle = '#2a1c14';
    fit(g, 'It goes up when you ask.', w / 2, h * 0.92, w * 0.88, h * 0.09, F.mk);
  };
/** what stands in the window beside the cow */
export const windowCard = (d: Day3): Pt =>
  d === 'mon'
    ? card(['#CONTEST', 'Sounds of', 'My Town', '-Forms on the counter.', '-I’m not the judge.', '-I judge anyway.'], {
        bg: '#f8e27a',
        fg: '#1c1410',
        wt: 400,
      })
    : d === 'wed'
      ? card(['#If you’ve', '#seen him,', 'come in and', 'say so.', '-Open till I can’t', '-keep my eyes open.'], { bg: '#f4ecd8', fg: '#8c1c14' })
      : card(['#He was on', '#the radio.', 'Two callers', 'cried.', '-One of them was me.'], { bg: '#f8e27a', fg: '#1c1410' });
const flyer: Pt = (g, w, h) => {
  g.fillStyle = '#f8a83c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#1c1410';
  fit(g, 'SOUNDS OF', w / 2, h * 0.1, w * 0.86, h * 0.12, F.ov, 800);
  fit(g, 'MY TOWN', w / 2, h * 0.215, w * 0.86, h * 0.14, F.ov, 800);
  /* a cassette with a pine in each hub */
  g.fillRect(w * 0.17, h * 0.32, w * 0.66, h * 0.25);
  g.fillStyle = '#f4ecd4';
  g.fillRect(w * 0.23, h * 0.35, w * 0.54, h * 0.12);
  for (const x of [0.36, 0.64]) disc(g, w * x, h * 0.42, w * 0.055, '#1c1410');
  for (const x of [0.36, 0.64]) {
    g.fillStyle = '#f8a83c';
    g.beginPath();
    g.moveTo(w * x, h * 0.395);
    g.lineTo(w * (x + 0.028), h * 0.437);
    g.lineTo(w * (x - 0.028), h * 0.437);
    g.fill();
  }
  g.fillStyle = '#1c1410';
  fit(g, 'STATE TAPE CONTEST', w / 2, h * 0.635, w * 0.84, h * 0.06, F.ov, 800);
  fit(g, 'One side of one tape. No bands.', w / 2, h * 0.705, w * 0.84, h * 0.05, F.cp, 700);
  fit(g, 'Entries by midnight, October 31', w / 2, h * 0.79, w * 0.88, h * 0.055, F.ov, 800);
  fit(g, 'Tell us what it sounds like there.', w / 2, h * 0.86, w * 0.84, h * 0.046, F.cp, 700);
  fit(g, 'First prize: a real microphone', w / 2, h * 0.93, w * 0.84, h * 0.046, F.cp, 700);
};
/** the label of a blank tape, seen from the front */
const blank =
  (i: number): Pt =>
  (g, w, h) => {
    const q = BLANKS[i];
    g.fillStyle = q.c[0];
    g.fillRect(0, 0, w, h);
    g.fillStyle = q.c[1];
    fit(g, q.name.split(' ')[0].toUpperCase(), w * 0.5, h * 0.24, w * 0.86, h * 0.26, F.ov, 800);
    fit(g, i < 2 ? 'C-' + q.min : 'CHROME 90', w * 0.5, h * 0.62, w * 0.8, h * (i < 2 ? 0.42 : 0.24), F.ov, 800);
    g.globalAlpha = 0.5;
    g.fillRect(0, h * 0.88, w, h * 0.05);
    g.globalAlpha = 1;
  };
/** a dial with a red end */
const meter: Pt = (g, w, h) => {
  g.fillStyle = '#f8e8b8';
  g.fillRect(0, 0, w, h);
  g.lineWidth = h * 0.035;
  g.strokeStyle = '#2a2018';
  g.beginPath();
  g.arc(w / 2, h * 1.12, h * 0.8, PI * 1.24, PI * 1.62);
  g.stroke();
  g.strokeStyle = '#c8281c';
  g.lineWidth = h * 0.07;
  g.beginPath();
  g.arc(w / 2, h * 1.12, h * 0.8, PI * 1.62, PI * 1.76);
  g.stroke();
  g.fillStyle = '#2a2018';
  fit(g, 'VU', w / 2, h * 0.72, w * 0.2, h * 0.18, F.ov, 800);
};
const face: Pt = (g, w, h) => {
  /* front of the amplifier: brushed, with everything named */
  const l = g.createLinearGradient(0, 0, 0, h);
  l.addColorStop(0, '#d8d4c8');
  l.addColorStop(1, '#a8a498');
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(40,36,30,.75)';
  ['BASS', 'MORE BASS', 'TREBLE', 'LOUD'].forEach((t, i) => fit(g, t, w * (0.14 + i * 0.24), h * 0.9, w * 0.2, h * 0.12, F.ov, 700));
  fit(g, 'Tamarack 40', w * 0.86, h * 0.12, w * 0.22, h * 0.14, F.cap);
};
/** the clipboard in the booth. Everybody signs in their own hand */
const cried: Pt = (g, w, h) => {
  g.fillStyle = '#f4ecd4';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(70,110,160,.28)';
  for (let y = h * 0.27; y < h * 0.97; y += h * 0.1) g.fillRect(0, y, w, 1.5);
  g.fillStyle = '#1c1410';
  fit(g, 'CRIED IN HERE', w / 2, h * 0.09, w * 0.86, h * 0.1, F.mk);
  fit(g, '(be honest)', w / 2, h * 0.185, w * 0.5, h * 0.06, F.mk);
  const rows: [string, string, string, number][] = [
    ['Kyle L.', 'allergies', '#1f3a7a', -0.02],
    ['Kyle L.', 'allergies', '#1f3a7a', 0.015],
    ['Lempi', 'polka', '#1c1410', 0],
    ['Helmi', 'her singing', '#1c1410', 0.01],
    ['the mailman', 'long day', '#7a2c1c', -0.03],
    ['C. G.', 'I work here', '#1f5c46', 0.02],
    ['Dolores', 'daily', '#1f5c46', -0.01],
  ];
  rows.forEach(([a, b, c, r], i) => {
    g.save();
    g.translate(w * 0.06, h * (0.32 + i * 0.1));
    g.rotate(r);
    g.fillStyle = c;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = `400 ${(h * 0.066).toFixed(1)}px ${F.mk}`;
    g.fillText(a, 0, 0, w * 0.46);
    g.textAlign = 'right';
    g.font = `400 ${(h * 0.052).toFixed(1)}px ${F.mk}`;
    g.fillText(b, w * 0.88, 0, w * 0.4);
    g.restore();
  });
  grime(g, w, h, 0.8, 11);
};
export const barnArt = () =>
  atlas('soundbarn', 2048, () => {
    const o: Record<string, [number, number, Pt]> = {};
    for (const [k, f] of Object.entries(POSTERS)) o[k] = [256, 372, f];
    /* thirty sleeves for the fronts of the bins */
    RECORDS.slice(0, 30).forEach((r, i) => (o['r' + i] = [128, 128, cover(r)]));
    BINS.forEach((t, i) => {
      o['bin' + i] = [
        220,
        66,
        (g, w, h) => {
          g.fillStyle = ['#f4ecd4', '#f8e27a', '#f0d8c8'][i % 3];
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#1c1410';
          g.font = `400 26px ${F.mk}`;
          const l = t.length > 17 ? wrap(g, t, w * 0.86).slice(0, 2) : [t];
          l.forEach((q, k) => fit(g, q, w / 2, h * (l.length > 1 ? 0.28 + k * 0.42 : 0.5), w * 0.9, h * (l.length > 1 ? 0.4 : 0.56), F.mk));
        },
      ];
    });
    o.spines = [1024, 72, spines];
    o.tag = [180, 210, guitarTag(0)];
    o.win = [300, 372, windowCard('mon')];
    o.winback = [200, 110, card(['This side’s', 'just cardboard.'], { bg: '#d8ccb0', fg: '#3a2c20' })];
    o.flyer = [230, 330, flyer];
    BLANKS.forEach((_, i) => (o['blank' + i] = [160, 100, blank(i)]));
    BLANKS.forEach(
      (q, i) => (o['bp' + i] = [180, 100, card(['#' + q.price, q.name, '-' + q.note], { bg: '#f4ecd4', fg: i === 2 ? '#8c1c14' : '#1c1410' })]),
    );
    o.meter = [128, 80, meter];
    o.face = [512, 110, face];
    o.rules = [
      330,
      230,
      card(
        [
          '#House rules_',
          'No whistling along.',
          'No “Do you have the one that goes...”',
          'Yes, I have the one that goes.',
          '-Returns: no. Regrets: see me.',
        ],
        { bg: '#f8e27a', fg: '#1c1410', tape: true },
      ),
    ];
    o.notkey = [150, 60, card(['#NOT THE KEY'], { bg: '#f4ecd4', fg: '#8c1c14' })];
    o.locked = [220, 92, card(['Tapes: ask.', '-If I’m not here, ask louder.'], { bg: '#f4ecd4' })];
    o.local = [230, 88, card(['#LOCAL', '-We know where they live'], { bg: '#f8a83c', fg: '#1c1410' })];
    o.polka = [230, 120, card(['#FREE', 'It’s only polka.', '-Take the crate too.'], { bg: '#f4ecd4', fg: '#8c1c14' })];
    /* by the door, where people without a band look for people without a drummer */
    o.gigs = [
      360,
      452,
      corkboard(5, [
        [22, 20, 204, 118, ['#Drummer wanted', 'Must have drums.', '-See other note.'], '#f4ecd4', -0.035],
        [
          132,
          152,
          212,
          150,
          ['LOST:', 'one brown van,', '“Gravel Shoulders”', 'on the side.', '-Keep the van. The drums were in it.'],
          '#f0d8a0',
          0.03,
        ],
        [16, 208, 104, 92, ['AMP', 'for sale.', 'Loud.', '-Ask any neighbor.'], '#d8e4e0', -0.05],
        [40, 324, 196, 104, ['GUITAR LESSONS', 'Three chords, $9.', '-The fourth one is extra.'], '#f2e2b8', 0.025, F.cp],
        [258, 330, 84, 84, ['SINGER.', 'Have', 'jacket.'], '#e8dcc8', -0.06],
      ]),
    ];
    o.shame = [260, 80, card(['#Accordion', '-(the shame)'], { bg: '#e8dcc0' })];
    o.booth = [280, 96, card(['Listening booth', '-One at a time. It’s small. So is the world.'], { bg: '#1c1410', fg: '#f8e8c0' })];
    o.cried = [220, 290, cried];
    o.cow = [260, 80, card(['#Dolores', '-Please do not unplug'], { bg: '#f4ecd4' })];
    o.stock = [240, 84, card(['Stock room', '-Not a secret. Just full.'], { bg: '#e8dcc0' })];
    o.demo = [220, 76, card(['Demo button’s broken.', '-I broke it.'], { bg: '#f4ecd4' })];
    o.fix = [230, 80, card(['Left speaker:', '-will fix. March ’79'], { bg: '#e8dcc0' })];
    o.eight = [230, 80, card(['8-tracks: 5 for $1', '-or a ride home'], { bg: '#f8e27a' })];
    o.slip = [180, 120, typed(['CORINNE’S', 'LIST', '- milk', '- fuses', '- call Dad (not now)'], '#f4eede')];
    o.window = [
      900,
      120,
      (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#f8dca0';
        fit(g, 'We buy records. We judge a little.', w / 2, h / 2, w * 0.97, h * 0.66, F.cap);
      },
    ];
    o.dial = [
      200,
      64,
      (g, w, h) => {
        g.fillStyle = '#1a2420';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#9ae8c0';
        for (let i = 0; i < 19; i++) g.fillRect(8 + i * 10, h * (i % 3 ? 0.62 : 0.5), 1.6, h * 0.24);
        fit(g, '540   700   900   1200   1600', w / 2, h * 0.28, w * 0.92, h * 0.26, F.ov, 600);
      },
    ];
    return o;
  });

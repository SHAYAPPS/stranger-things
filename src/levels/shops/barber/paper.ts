// Everything printed, painted, carved or written at Toivo's: one sheet.
import { F, fit } from '../../../kit/signs';
import { calendar as october, DAYS } from '../../../kit/current';
import { PI, rng, TAU } from '../../../core/util';
import { flag } from '../../../play/state';
import { card, sheet, type Cell, type Day, type G, type Pt } from '../common-b';
import { wrapText } from '../leaf';
export const DOOR: Record<Day, string[]> = {
  mon: ['Walk in. Sit down.', 'Mind the game.'],
  wed: ['Cold? Hot towels.', 'No charge.'],
  sat: ['Open till everybody', 'looks like themselves.'],
};
/** the fish, by T. Rautio. Every time somebody has asked, he sits down in the evening and puts it right */
export const FISH: { size: string; text: string }[] = [
  { size: '14 in.', text: 'Caught off the pier on May 9, 1961, by T. Rautio. It measured 14 inches. It took a minute.' },
  { size: '17 in.', text: 'Caught off the pier on May 9, 1961, by T. Rautio, in rain. It measured 17 inches. It took a while.' },
  {
    size: '20 in.',
    text: 'Caught from a boat on May 9, 1961, by T. Rautio, in rain and some wind. It measured 20 inches. It took an hour. My brother-in-law held my belt.',
  },
  {
    size: '24 in.',
    text: 'Caught from a borrowed boat, May 9, 1961, by T. Rautio, in a storm. It measured 24 inches. It took until dark. My brother-in-law can tell you.',
  },
  {
    size: '29 in.',
    text: 'Caught from what was left of a borrowed boat, May 9 and 10, 1961. It measured 29 inches. We had one sandwich. My brother-in-law says it was his sandwich.',
  },
  {
    size: '33 in.',
    text: 'Caught May 9 to 12, 1961. It measured 33 inches. It pulled us as far as Canada. They were very nice about it. They gave us another sandwich.',
  },
  { size: 'See below', text: 'I let it go. It looked at me, and I let it go. This is its little brother.' },
];
/** how often he has put it right so far: 0 to 6 */
export const TOLD = 'barber.fish';
export const told = () => Math.min(FISH.length - 1, (flag(TOLD) as number) || 0);
export const label =
  (n: number): Pt =>
  (g, w, h) => {
    card('', { bg: '#d8c088', seed: 3 })(g, w, h);
    g.fillStyle = '#3a2414';
    fit(g, 'Walleye. T. Rautio, 1961', w / 2, h * 0.24, w * 0.9, h * 0.3, F.cap);
    /* every size he has believed in, crossed out in order */
    const L = FISH.slice(0, n + 1).map((q) => q.size.replace(' in.', '″')),
      s = Math.min(w / (L.length + 0.6), w * 0.26);
    L.forEach((t, i) => {
      const x = w / 2 + (i - (L.length - 1) / 2) * s;
      g.fillStyle = i === L.length - 1 ? '#8c2f24' : 'rgba(58,36,20,.7)';
      fit(g, t, x, h * 0.68, s * 0.92, h * 0.4, F.mk);
      if (i < L.length - 1) {
        g.strokeStyle = '#8c2f24';
        g.lineWidth = Math.max(1.6, h * 0.05);
        g.beginPath();
        g.moveTo(x - s * 0.42, h * 0.72);
        g.lineTo(x + s * 0.42, h * 0.62);
        g.stroke();
      }
    });
  };
/** the page in the frame beside it: typed, crossed out, typed again */
export const story =
  (n: number): Pt =>
  (g, w, h) => {
    card('', { bg: '#f3ecd6', seed: 12 + n })(g, w, h);
    g.fillStyle = '#2a2420';
    fit(g, 'THE FISH', w / 2, h * 0.09, w * 0.6, h * 0.075, F.cp, 700);
    fit(g, 'by T. Rautio', w / 2, h * 0.155, w * 0.5, h * 0.042, F.cp, 400);
    const px = h * 0.047;
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.font = `400 ${px}px ${F.cp}`;
    let y = h * 0.25;
    /* what it said last time is still legible, and he would like you not to look */
    if (n) {
      const L: string[] = [];
      let line = '';
      for (const q of FISH[n - 1].text.split(' ')) {
        const t = line ? line + ' ' + q : q;
        if (line && g.measureText(t).width > w * 0.84) {
          L.push(line);
          line = q;
        } else line = t;
      }
      L.push(line);
      for (const t of L) {
        g.fillStyle = 'rgba(42,36,32,.5)';
        g.fillText(t, w * 0.08, y);
        g.strokeStyle = 'rgba(140,40,30,.75)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(w * 0.07, y - px * 0.28);
        g.lineTo(w * 0.09 + g.measureText(t).width, y - px * 0.34);
        g.stroke();
        y += px * 1.42;
      }
      y += px * 0.7;
    }
    g.fillStyle = '#1e1a18';
    y = wrapText(g, FISH[n].text, w * 0.08, y, w * 0.84, px * 1.42);
    g.fillStyle = '#24406a';
    fit(
      g,
      n >= FISH.length - 1
        ? 'That is the end. T. R.'
        : 'Corrected ' + ['', 'in July', 'in August', 'last week', 'Sunday', 'last night'][n] + '. T. R.',
      w * 0.92,
      h * 0.93,
      w * 0.7,
      h * 0.05,
      F.mk,
      400,
      'right',
    );
    if (!n) {
      g.fillStyle = '#f3ecd6';
      g.fillRect(w * 0.2, h * 0.89, w * 0.76, h * 0.09);
      g.fillStyle = '#24406a';
      fit(g, 'First version. T. R.', w * 0.92, h * 0.93, w * 0.7, h * 0.05, F.mk, 400, 'right');
    }
  };
const prices: Pt = (g, w, h) => {
  g.fillStyle = '#1f3f38';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d8b868';
  g.lineWidth = w * 0.012;
  g.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
  g.fillStyle = '#f0e0b4';
  fit(g, 'Toivo’s', w / 2, h * 0.115, w * 0.6, h * 0.12, F.cap);
  const L: [string, string][] = [
    ['Haircut', '4.00'],
    ['Haircut, quiet', '4.50'],
    ['Shave', '3.00'],
    ['Child', '3.00'],
    ['Child who sits still', '2.50'],
    ['Bangs cut at home', '5.00'],
    ['Opinions', 'included'],
  ];
  L.forEach(([a, b], i) => {
    const y = h * (0.265 + i * 0.079);
    g.fillStyle = '#f4ecd4';
    fit(g, a, w * 0.09, y, w * 0.58, h * 0.058, F.ov, 600, 'left');
    fit(g, b, w * 0.91, y, w * 0.27, h * 0.058, F.ov, 600, 'right');
  });
  g.fillStyle = '#d8b868';
  fit(g, 'If you don’t like it, it grows back.', w / 2, h * 0.865, w * 0.82, h * 0.052, F.ov, 600);
  fit(g, 'Same price.', w / 2, h * 0.925, w * 0.82, h * 0.046, F.ov, 600);
};
/** the feed store's calendar, like everybody's. He has written down who is coming on Wednesday */
export const calendar =
  (d: string): Pt =>
  (g, w, h) =>
    october(g, w, h, DAYS.includes(d as any) ? (d as (typeof DAYS)[number]) : 'mon', { 22: 'Toby, 3:30', 24: 'Lantern Night' });
/** a give-away from the coffin maker, who also paid for the clock: a meadow at six in the morning, in very good light a box, and how cold it is */
const thermo: Pt = (g, w, h) => {
  g.fillStyle = '#f6efdc';
  g.fillRect(0, 0, w, h);
  const H = h * 0.2,
    q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#8fb4c8');
  q.addColorStop(0.55, '#f4d09a');
  q.addColorStop(0.56, '#6a8a4a');
  q.addColorStop(1, '#4a6a34');
  g.fillStyle = q;
  g.fillRect(0, 0, w, H);
  g.fillStyle = '#fff2c8';
  g.beginPath();
  g.arc(w * 0.72, H * 0.55, H * 0.13, PI, TAU);
  g.fill();
  for (const [c, y] of [
    ['#a8702e', 0.92],
    ['#c8924a', 0.7],
  ] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(w * 0.16, H * 0.8);
    g.lineTo(w * 0.28, H * 0.7);
    g.lineTo(w * 0.64, H * 0.7);
    g.lineTo(w * 0.76, H * 0.8);
    g.lineTo(w * 0.64, H * y);
    g.lineTo(w * 0.28, H * y);
    g.fill();
  }
  g.fillStyle = '#2a2420';
  fit(g, 'Kangas & Sons', w / 2, h * 0.235, w * 0.88, h * 0.045, F.cap);
  g.fillStyle = '#8c2f24';
  fit(g, 'Coffins and cabinets', w / 2, h * 0.275, w * 0.9, h * 0.026, F.ov, 700);
  /* forty below to a hundred. It says forty-one, and it is right */
  const y = (f: number) => h * (0.86 - ((f + 40) / 140) * 0.53);
  g.fillStyle = '#2a2420';
  for (let f = -40; f <= 100; f += 5) g.fillRect(w * 0.56, y(f) - 0.5, w * (f % 20 ? 0.07 : 0.13), 1.2);
  for (let f = -40; f <= 100; f += 20) fit(g, String(f), w * 0.84, y(f), w * 0.24, h * 0.032, F.ov, 700);
  g.fillStyle = '#d8d0bc';
  g.fillRect(w * 0.43, h * 0.32, w * 0.08, h * 0.56);
  g.fillStyle = '#c8281e';
  g.fillRect(w * 0.45, y(41), w * 0.04, h * 0.89 - y(41));
  g.beginPath();
  g.arc(w * 0.47, h * 0.895, w * 0.075, 0, TAU);
  g.fill();
  g.fillStyle = '#24406a';
  fit(g, 'Good wood.', w * 0.21, h * 0.5, w * 0.36, h * 0.034, F.cap);
  fit(g, 'No hurry.', w * 0.21, h * 0.55, w * 0.36, h * 0.034, F.cap);
  g.strokeStyle = '#8c2f24';
  g.lineWidth = 2.4;
  g.strokeRect(1.5, 1.5, w - 3, h - 3);
};
/** the county final of 1958. Nine men, one ball, one catcher */
export const team: Pt = (g, w, h) => {
  g.fillStyle = '#efe8d4';
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w * 0.035, h * 0.045);
  const W = w * 0.93,
    H = h * 0.78;
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#b4b0a2');
  q.addColorStop(0.5, '#96917f');
  q.addColorStop(1, '#5a574c');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#6a665a';
  g.fillRect(0, H * 0.4, W, H * 0.05);
  for (let i = 0; i < 26; i++) g.fillRect((i / 26) * W, H * 0.36, W * 0.012, H * 0.1);
  const r = rng(58);
  const man = (x: number, y: number, k: number, o: { mitt?: boolean; big?: number }) => {
    const b = o.big ?? 1,
      skin = r.pick(['#c8bca4', '#b8ac94', '#d0c4ac']);
    g.fillStyle = '#e4dece';
    g.beginPath();
    g.moveTo(x - k * 0.19 * b, y);
    g.quadraticCurveTo(x - k * 0.23 * b, y - k * 0.44, x - k * 0.07, y - k * 0.5);
    g.lineTo(x + k * 0.07, y - k * 0.5);
    g.quadraticCurveTo(x + k * 0.23 * b, y - k * 0.44, x + k * 0.19 * b, y);
    g.fill();
    g.fillStyle = '#4a463c';
    fit(g, 'SMELTS', x, y - k * 0.31, k * 0.3, k * 0.09, F.ov, 800);
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(x, y - k * 0.62, k * 0.088 * b, k * 0.11, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#3a372e';
    g.beginPath();
    g.ellipse(x, y - k * 0.68, k * 0.1 * b, k * 0.075, 0, PI, TAU);
    g.fill();
    g.fillRect(x - k * 0.1, y - k * 0.69, k * 0.24 * (r() < 0.5 ? 1 : -1), k * 0.022);
    g.fillStyle = '#3a372e';
    for (const s of [1, -1]) g.fillRect(x + s * k * 0.036 - 1, y - k * 0.625, 2, 2);
    g.strokeStyle = '#4a4438';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x - k * 0.03, y - k * 0.56);
    g.lineTo(x + k * 0.03, y - k * (0.56 + r.r(-0.006, 0.006)));
    g.stroke();
    if (o.mitt) {
      g.fillStyle = '#4f4636';
      g.beginPath();
      g.arc(x + k * 0.17, y - k * 0.12, k * 0.11, 0, TAU);
      g.fill();
    }
  };
  for (let i = 0; i < 5; i++) man(W * (0.13 + i * 0.185), H * 0.78, H * 0.68, { big: r.r(0.85, 1.1) });
  for (let i = 0; i < 4; i++) man(W * (0.22 + i * 0.187), H * 1.04, H * 0.66, { mitt: i === 1, big: i === 1 ? 1.3 : r.r(0.85, 1.05) });
  g.restore();
  g.fillStyle = '#2a2420';
  fit(g, 'The Old Marrow Smelts, August 3, 1958', w / 2, h * 0.875, w * 0.9, h * 0.066, F.cp, 700);
  fit(g, 'Second in the county.', w / 2, h * 0.945, w * 0.9, h * 0.055, F.cp, 400);
};
export const TEAMBACK: Pt = (g, w, h) => {
  card('', { bg: '#cdbf9c', seed: 58 })(g, w, h);
  g.fillStyle = '#24406a';
  const L = [
    'Left to right: Moen, Aho, Lund, my brother-in-law,',
    'Aho again. Sitting: Maki, me, Peltier, Pascoe.',
    '',
    'There were three teams.',
    'One had the mumps.',
  ];
  L.forEach((t, i) => fit(g, t, w * 0.07, h * (0.2 + i * 0.13), w * 0.86, h * 0.075, F.mk, 400, 'left'));
};
/** the board that goes across the arms for somebody who is too small for the chair. Everybody has carved it */
export const plank =
  (d: Day): Pt =>
  (g, w, h) => {
    g.fillStyle = '#b8834c';
    g.fillRect(0, 0, w, h);
    const r = rng(77);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '70,36,12' : '236,190,130'},${r.r(0.05, 0.18)})`;
      const y = r() * h;
      g.fillRect(0, y, w, r.r(0.6, 2.6));
    }
    const cut = (t: string, x: number, y: number, px: number, a: number, fresh = false) => {
      g.save();
      g.translate(x * w, y * h);
      g.rotate(a);
      g.font = `400 ${px * h}px ${F.mk}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,226,170,.55)';
      g.fillText(t, 1.4, 1.6);
      g.fillStyle = fresh ? '#f0cf96' : '#4a260e';
      g.fillText(t, 0, 0);
      if (fresh) {
        g.lineWidth = 1;
        g.strokeStyle = '#6a3a18';
        g.strokeText(t, 0, 0);
      }
      g.restore();
    };
    cut('D. HALE 1931', 0.13, 0.2, 0.13, -0.05);
    cut('GIL', 0.09, 0.5, 0.17, 0.1);
    cut('KYLE 75', 0.12, 0.8, 0.13, -0.03);
    cut('LUND BOYS', 0.31, 0.16, 0.12, 0.04);
    cut('CURTIS WAS BRAVE', 0.33, 0.86, 0.11, 0.02);
    cut('MARISOL', 0.28, 0.5, 0.15, -0.09);
    cut('DEZ, AGE 6.4', 0.5, 0.2, 0.12, -0.03);
    cut('ARLO', 0.94, 0.82, 0.12, 0.08);
    cut('HELMI', 0.92, 0.15, 0.12, -0.05);
    cut('LEMPI', 0.93, 0.32, 0.12, 0.02);
    cut('JUNE 77 78 79 80', 0.52, 0.5, 0.15, 0.03);
    cut('T.M. 80 81 82 83 84 85', 0.735, 0.66, 0.15, -0.02);
    if (d === 'sat') cut('86', 0.905, 0.6, 0.17, -0.06, true);
    g.fillStyle = 'rgba(36,50,90,.8)';
    g.save();
    g.translate(w * 0.62, h * 0.88);
    g.rotate(-0.01);
    fit(g, d === 'sat' ? 'One more, he says.' : 'Says he is too big for it now.', 0, 0, w * 0.3, h * 0.1, F.mk);
    g.restore();
  };
/** three men in the window */
const portrait =
  (name: string, f: (g: G, x: number, y: number, k: number) => void): Pt =>
  (g, w, h) => {
    g.fillStyle = '#e4dac0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8c4b8';
    g.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.7);
    const x = w / 2,
      y = h * 0.42,
      k = w * 0.5;
    g.fillStyle = '#5a6a7a';
    g.beginPath();
    g.moveTo(w * 0.14, h * 0.76);
    g.quadraticCurveTo(w * 0.16, h * 0.62, w * 0.38, h * 0.59);
    g.lineTo(w * 0.62, h * 0.59);
    g.quadraticCurveTo(w * 0.84, h * 0.62, w * 0.86, h * 0.76);
    g.fill();
    g.fillStyle = '#e0ae88';
    g.fillRect(x - k * 0.15, y + k * 0.24, k * 0.3, k * 0.24);
    g.beginPath();
    g.ellipse(x, y, k * 0.3, k * 0.4, 0, 0, TAU);
    g.fill();
    for (const s of [1, -1]) {
      g.beginPath();
      g.ellipse(x + s * k * 0.3, y + k * 0.03, k * 0.055, k * 0.09, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#2a2420';
    for (const s of [1, -1]) {
      g.beginPath();
      g.arc(x + s * k * 0.11, y + k * 0.01, k * 0.022, 0, TAU);
      g.fill();
      g.fillRect(x + s * k * 0.11 - k * 0.05, y - k * 0.075, k * 0.1, k * 0.018);
    }
    g.strokeStyle = '#8a5a40';
    g.lineWidth = k * 0.018;
    g.beginPath();
    g.moveTo(x - k * 0.02, y + k * 0.03);
    g.lineTo(x + k * 0.03, y + k * 0.13);
    g.lineTo(x - k * 0.02, y + k * 0.14);
    g.moveTo(x - k * 0.08, y + k * 0.23);
    g.lineTo(x + k * 0.08, y + k * 0.23);
    g.stroke();
    f(g, x, y, k);
    g.fillStyle = '#2a2420';
    fit(g, name, w / 2, h * 0.88, w * 0.86, h * 0.09, F.cap);
  };
const cap =
  (c: string, top = 1, drip = false) =>
  (g: G, x: number, y: number, k: number) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - k * 0.31, y - k * 0.02);
    g.quadraticCurveTo(x - k * 0.36, y - k * 0.44 * top, x, y - k * 0.47 * top);
    g.quadraticCurveTo(x + k * 0.36, y - k * 0.44 * top, x + k * 0.31, y - k * 0.02);
    g.quadraticCurveTo(x + k * 0.27, y - k * 0.2, x + k * 0.1, y - k * 0.24);
    g.quadraticCurveTo(x - k * 0.2, y - k * 0.22, x - k * 0.31, y - k * 0.02);
    g.fill();
    g.strokeStyle = 'rgba(255,240,210,.35)';
    g.lineWidth = k * 0.02;
    g.beginPath();
    g.moveTo(x - k * 0.12, y - k * 0.25);
    g.quadraticCurveTo(x - k * 0.1, y - k * 0.4, x - k * 0.05, y - k * 0.45);
    g.stroke();
    if (drip) {
      g.fillStyle = '#7ab0d0';
      for (const [a, b] of [
        [-0.2, 0.05],
        [0.18, 0.16],
        [0.04, -0.12],
        [-0.28, 0.24],
      ]) {
        g.beginPath();
        g.arc(x + a * k, y + b * k, k * 0.024, 0, TAU);
        g.moveTo(x + a * k - k * 0.02, y + b * k);
        g.lineTo(x + a * k, y + b * k - k * 0.07);
        g.lineTo(x + a * k + k * 0.02, y + b * k);
        g.fill();
      }
    }
  };
export const clock =
  (d: Day): Pt =>
  (g, w) => {
    const [hr, mi] = d === 'mon' ? [3, 42] : d === 'wed' ? [2, 10] : [12, 8],
      R = w / 2;
    g.fillStyle = '#f4eedc';
    g.fillRect(0, 0, w, w);
    /* it runs the wrong way round, so that a man in the chair can read it in the glass */
    g.save();
    g.translate(R, R);
    g.scale(-1, 1);
    g.fillStyle = '#2a2420';
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * TAU;
      fit(g, String(i), Math.sin(a) * R * 0.76, -Math.cos(a) * R * 0.76, R * 0.3, R * 0.24, F.ov, 700);
    }
    g.strokeStyle = '#2a2420';
    g.lineCap = 'round';
    for (const [a, l, q] of [
      [((hr % 12) + mi / 60) / 12, 0.42, 0.07],
      [mi / 60, 0.62, 0.045],
    ]) {
      g.lineWidth = R * q;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.sin(a * TAU) * R * l, -Math.cos(a * TAU) * R * l);
      g.stroke();
    }
    g.fillStyle = '#8c2f24';
    fit(g, 'Kangas & Sons', 0, R * 0.36, R * 0.8, R * 0.13, F.cap);
    g.beginPath();
    g.arc(0, 0, R * 0.05, 0, TAU);
    g.fill();
    g.restore();
  };
const mag =
  (name: string, line: string, bg: string, fg: string, f: (g: G, w: number, h: number) => void): Pt =>
  (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    f(g, w, h);
    g.fillStyle = fg;
    fit(g, name, w / 2, h * 0.13, w * 0.9, h * 0.17, F.cap);
    fit(g, line, w / 2, h * 0.92, w * 0.92, h * 0.075, F.ov, 700);
    g.fillStyle = 'rgba(80,50,20,.2)';
    g.beginPath();
    g.arc(w * 0.68, h * 0.6, w * 0.2, 0, TAU);
    g.arc(w * 0.68, h * 0.6, w * 0.17, 0, TAU, true);
    g.fill();
  };
const board: Pt = (g, w, h) => {
  g.fillStyle = '#7a4c2a';
  g.fillRect(0, 0, w, h);
  const m = w * 0.06,
    s = (w - m * 2) / 8;
  for (let i = 0; i < 64; i++) {
    g.fillStyle = (i + ((i / 8) | 0)) % 2 ? '#8c2f24' : '#e8d8b0';
    g.fillRect(m + (i % 8) * s, m + ((i / 8) | 0) * s, s, s);
  }
};
const dial: Pt = (g, w, h) => {
  g.fillStyle = '#f8dc9a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a3414';
  for (let i = 0; i < 9; i++) {
    g.fillRect(w * (0.08 + i * 0.105), h * 0.46, 1.6, h * (i % 2 ? 0.16 : 0.26));
    if (i % 2 === 0) fit(g, String(55 + i * 13), w * (0.08 + i * 0.105), h * 0.24, w * 0.17, h * 0.24, F.ov, 700);
  }
  fit(g, 'W M R W', w * 0.5, h * 0.88, w * 0.4, h * 0.18, F.ov, 800);
  g.fillStyle = '#c8281e';
  g.fillRect(w * 0.685, 0, w * 0.02, h);
};
export const note = (d: Day): Pt =>
  card(d === 'sat' ? ['T. Rautio to move.', 'Well, well.'] : ['T. Koski to move.', 'He is thinking. Since August 9.'], {
    bg: '#f4ecd2',
    fg: '#24406a',
    head: '#8c2f24',
    k: 0.9,
  });
/** on the set: he knows how it ends */
export const wireless = (d: Day): Pt =>
  d === 'wed'
    ? card(['Leave it on.'], { bg: '#f4ecd2', fg: '#8c2f24', tape: true })
    : card(['Off before the ninth,', 'please. T. R.'], { bg: '#f4ecd2', fg: '#8c2f24', tape: true });
/** over the hooks: when it was left here, and by whom. From left to right as one reads it */
const hats: Pt = (g, w, h) => {
  g.fillStyle = '#e8dcb8';
  g.fillRect(0, 0, w, h);
  [
    '1952. Whose?',
    '1958. Saw a deer',
    '1961. In March!',
    '1967. Ore dock',
    '1969. Reino A.',
    '1970. Reino A.',
    '1974. The Navy',
    '1980. Reino has it',
  ].forEach((t, i) => {
    g.fillStyle = i === 7 ? '#8c2f24' : '#24406a';
    fit(g, t, (w * (i + 0.5)) / 8, h * 0.54, w * 0.115, h * 0.9, F.mk);
  });
};
/** the first one is free, and he keeps the first curl: who, when, what he wrote down, and the hair */
const FIRSTS: [name: string, year: string, note: string, hair: string][] = [
  ['Ray M.', '1949', 'Bit me.', '#4a2f1c'],
  ['Dale', '1949', 'Ran.', '#c89a4a'],
  ['Harold K.', '1950', 'Both ears. Sorry.', '#8a5a2c'],
  ['Betty Ann', '1951', 'In the moving truck.', '#d8b468'],
  ['Andy L.', '1953', 'For a photograph.', '#2a1c14'],
  ['Tina P.', '1957', 'Paid in popcorn.', '#6a3a1c'],
  ['Curtis B.', '1959', 'Fell asleep.', '#7a4a24'],
  ['Danny P.', '1961', 'Sat still.', '#c87a34'],
  ['Gil A.', '1961', 'Did not.', '#3a261a'],
  ['A dog', '1962', 'Long story.', '#b8854a'],
  ['Halvorsen', '1966', 'One of two.', '#e4c888'],
  ['Halvorsen', '1966', 'The other one.', '#e4c888'],
  ['Kyle', '1972', 'We both cried.', '#a8703a'],
  ['Vic S.', '1972', 'Wanted the scissors.', '#8a3a1c'],
  ['Mr. Lund', '1974', 'Not his, it turns out.', '#5a5048'],
  ['June M.', '1976', 'Had started without me.', '#5a3018'],
  ['Toby M.', '1980', 'Counted to nine, over and over.', '#b07a3c'],
  ['Arlo L.', '1981', 'Wanted it back.', '#d89a4a'],
  ['Aalto baby', '1985', 'Both of them.', '#f0dca0'],
  ['', '', 'Next.', ''],
];
export const firsts: Pt = (g, w, h) => {
  const r = rng(77);
  g.fillStyle = '#2f4d3e';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.06)';
    g.fillRect(r() * w, r() * h, w * 0.02, h * 0.003);
  }
  g.fillStyle = '#f0e0b4';
  fit(g, 'First Haircuts', w / 2, h * 0.066, w * 0.5, h * 0.085, F.cap);
  g.fillStyle = '#d8c890';
  fit(g, 'The first one is free. I keep the curl. T. R.', w / 2, h * 0.957, w * 0.7, h * 0.042, F.mk);
  FIRSTS.forEach(([n, y, t, c], i) => {
    const W = w * 0.176,
      H = h * 0.178;
    g.save();
    g.translate(w * (0.5 + ((i % 5) - 2) * 0.192), h * (0.222 + Math.floor(i / 5) * 0.208));
    g.rotate(r.r(-0.035, 0.035));
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(-W / 2 + W * 0.015, -H / 2 + W * 0.025, W, H);
    g.fillStyle = r.pick(['#f1e6ca', '#ece0c2', '#f4ead2']);
    g.fillRect(-W / 2, -H / 2, W, H);
    g.strokeStyle = 'rgba(120,90,50,.32)';
    g.lineWidth = Math.max(0.6, W * 0.006);
    g.beginPath();
    g.moveTo(-W / 2, -H / 2);
    g.lineTo(0, H * 0.02);
    g.lineTo(W / 2, -H / 2);
    g.stroke();
    if (!n) {
      g.fillStyle = '#24406a';
      fit(g, t, 0, 0, W * 0.8, H * 0.3, F.mk);
      g.restore();
      return;
    }
    /* the curl, under a strip of tape that has gone yellow */
    const cx = -W * 0.31,
      cy = -H * 0.13;
    g.strokeStyle = c;
    g.lineCap = 'round';
    g.lineWidth = Math.max(0.7, H * 0.035);
    if (i === 18)
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + s * H * 0.05, cy + H * 0.16);
        g.quadraticCurveTo(cx + s * H * 0.12, cy, cx + s * H * 0.03, cy - H * 0.16);
        g.stroke();
      }
    else if (i === 9 || i === 14)
      for (let k = 0; k < 9; k++) {
        g.beginPath();
        g.moveTo(cx + (k - 4) * H * 0.035, cy + H * 0.17);
        g.lineTo(cx + (k - 4) * H * 0.05 + r.r(-0.03, 0.03) * H, cy - H * r.r(0.08, 0.2));
        g.stroke();
      }
    else
      for (const k of [1, 0.78, 0.56]) {
        g.beginPath();
        const a0 = r() * TAU;
        for (let a = 0; a < TAU * 1.5; a += 0.3) {
          const q = H * 0.2 * k * (1 - a / (TAU * 2.4)),
            x = cx + Math.cos(a + a0) * q,
            yy = cy + Math.sin(a + a0) * q;
          a ? g.lineTo(x, yy) : g.moveTo(x, yy);
        }
        g.stroke();
      }
    g.fillStyle = 'rgba(216,190,120,.62)';
    g.fillRect(cx - H * 0.27, cy - H * 0.05, H * 0.54, H * 0.12);
    g.fillStyle = '#24406a';
    fit(g, n, W * 0.13, -H * 0.27, W * 0.64, H * 0.27, F.mk);
    g.fillStyle = '#4a4030';
    fit(g, y, W * 0.13, -H * 0.02, W * 0.4, H * 0.19, F.cp, 700);
    g.fillStyle = '#24406a';
    fit(g, t, 0, H * 0.31, W * 0.92, H * 0.23, F.mk);
    g.restore();
  });
};
/** the shaving mugs from his father's time, six in a row. The four on the right-hand end belong to people who did not come back */
export const MUGS = [
  ['D. Hale', 'A. Kivela', 'W. Pelto', 'U. Rinne', 'H. Lund', 'E. Calloway'],
  ['O. Brandt', 'R. Aho', 'S. Moen', 'Other Lund', 'T. Koski', 'W. Tunstall'],
  ['A. Peltier', 'Rev. Pascoe', 'W. Ormsby', 'Dr. Aalto', 'G. Kangas', 'E. Koski'],
  ['V. Laine', 'J. Rautio', 'Mr. Holmquist', 'Guest', 'Guest, chipped', 'J. Beaudry'],
];
const names =
  (row: number): Pt =>
  (g, w, h) => {
    g.fillStyle = '#3a2214';
    g.fillRect(0, 0, w, h);
    MUGS[row].forEach((n, i) => {
      g.fillStyle = i === 5 ? '#f2cf7a' : '#c79c4c';
      fit(g, n, (w * (i + 0.5)) / 6, h * 0.54, w * 0.15, h * 0.86, F.cap);
    });
  };
export const paper = () =>
  sheet('barber', 1024, 2048, () => {
    const L: Cell[] = [
      ['prices', 260, 320, prices],
      ['cal', 240, 330, calendar('mon')],
      ['thermo', 96, 340, thermo],
      ['team', 280, 210, team],
      ['firsts', 380, 290, firsts],
      ...MUGS.map((_, i): Cell => ['mugs' + i, 660, 21, names(i)]),
      ['rinse', 330, 54, card(['Rinse your own. I do the four on the end.', 'T. R.'], { bg: '#f4f1e6', fg: '#24406a', seed: 24 })],
      ['plank', 330, 96, plank('mon')],
      ['clock', 170, 170, clock('mon')],
      ['fish', 230, 76, label(0)],
      ['door', 230, 90, card(DOOR.mon, { bg: '#f4f1e6', fg: '#24406a', tape: true })],
      ['cut1', 132, 168, portrait('The Regular', cap('#4a3020'))],
      ['cut2', 132, 168, portrait('The Short Regular', cap('#4a3020', 0.93))],
      ['cut3', 132, 168, portrait('The Regular, wet', cap('#2a1c14', 0.96, true))],
      ['check', 128, 128, board],
      ['note', 220, 70, note('mon')],
      ['wireless', 180, 70, wireless('mon')],
      ['dial', 120, 60, dial],
      ['braid', 190, 76, card(['Left here June 4, 1952.', 'It’s still yours.'], { bg: '#f4ecd2', fg: '#5a2a3a' })],
      ['cat', 190, 70, card(['He is not for petting.', 'He decides.'], { bg: '#f4ecd2', fg: '#24406a' })],
      ['towels', 180, 60, card(['Hot towels. No charge.'], { bg: '#f4f1e6', fg: '#8c2f24', tape: true })],
      ['credit', 170, 66, card(['No credit.', 'Reino knows why.'], { bg: '#f4f1e6', fg: '#8c2f24' })],
      ['sheet', 90, 120, story(0)],
      ['hats', 1000, 26, hats],
      ['label0', 48, 40, card(['BAY RUM'], { bg: '#efe2c0', fg: '#7a2a1c', font: F.cap, rim: '#7a2a1c' })],
      ['label1', 48, 40, card(['TONIC', 'No. 2'], { bg: '#e8e8d8', fg: '#1f4a3a', font: F.ov, wt: 800, rim: '#1f4a3a' })],
      ['label2', 48, 40, card(['LILAC', '& PINE'], { bg: '#e8dcea', fg: '#4a2a5a', font: F.cap })],
      [
        'mag0',
        96,
        126,
        mag('Ice & Bait', 'You can wait better.', '#8ab4c8', '#1c2a3a', (g, w, h) => {
          g.fillStyle = '#f2f6f6';
          g.fillRect(0, h * 0.5, w, h * 0.5);
          g.fillStyle = '#1c2a3a';
          g.beginPath();
          g.ellipse(w * 0.5, h * 0.72, w * 0.16, h * 0.04, 0, 0, TAU);
          g.fill();
          g.fillStyle = '#b5261c';
          g.fillRect(w * 0.3, h * 0.42, w * 0.13, h * 0.26);
        }),
      ],
      [
        'mag1',
        96,
        126,
        mag('Modern Shed', 'Is yours big enough? July 1974', '#d8b04a', '#3a1c14', (g, w, h) => {
          g.fillStyle = '#8c3a24';
          g.fillRect(w * 0.24, h * 0.42, w * 0.52, h * 0.38);
          g.fillStyle = '#4a2418';
          g.beginPath();
          g.moveTo(w * 0.18, h * 0.42);
          g.lineTo(w * 0.5, h * 0.26);
          g.lineTo(w * 0.82, h * 0.42);
          g.fill();
        }),
      ],
      [
        'mag2',
        96,
        126,
        mag('Truck', 'More trucks inside', '#2f4a6a', '#f0e6c8', (g, w, h) => {
          g.fillStyle = '#c8a03a';
          g.fillRect(w * 0.16, h * 0.5, w * 0.7, h * 0.16);
          g.fillRect(w * 0.5, h * 0.36, w * 0.24, h * 0.16);
          g.fillStyle = '#141414';
          for (const x of [0.3, 0.7]) {
            g.beginPath();
            g.arc(w * x, h * 0.68, w * 0.09, 0, TAU);
            g.fill();
          }
        }),
      ],
      [
        'mag3',
        96,
        126,
        mag('The Accordion', 'Quarterly. Play softer.', '#e4dcc4', '#6a1f2a', (g, w, h) => {
          for (let i = 0; i < 9; i++) {
            g.fillStyle = i % 2 ? '#1c1a18' : '#b3261e';
            g.fillRect(w * (0.2 + i * 0.067), h * (0.36 + 0.02 * (i % 2)), w * 0.06, h * 0.36);
          }
        }),
      ],
    ];
    return L;
  });
/** what the street sees when nobody is near: a pale room, two dark chairs, and the room again */
export const view = (g: G, w: number, h: number, lit: boolean) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, lit ? '#f0dcae' : '#c8c0a4');
  q.addColorStop(0.62, lit ? '#d8c08a' : '#a8a084');
  q.addColorStop(0.63, lit ? '#8a7a5a' : '#6a6450');
  q.addColorStop(1, lit ? '#4a4030' : '#3a362c');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  /* the row of mirrors runs away on the right, as one sees it from the street */
  g.fillStyle = lit ? '#fff0c8' : '#dfe6dc';
  g.beginPath();
  g.moveTo(w * 0.72, h * 0.2);
  g.lineTo(w * 0.98, h * 0.06);
  g.lineTo(w * 0.98, h * 0.62);
  g.lineTo(w * 0.72, h * 0.5);
  g.fill();
  g.strokeStyle = 'rgba(60,40,20,.7)';
  g.lineWidth = 3;
  g.stroke();
  for (const [x, k] of [
    [0.66, 0.8],
    [0.82, 1.15],
  ]) {
    g.fillStyle = '#6a1f1a';
    g.beginPath();
    g.roundRect(w * x - 13 * k, h * 0.5 - 12 * k, 26 * k, 34 * k, 6);
    g.fill();
    g.fillStyle = '#e8e4d8';
    g.fillRect(w * x - 17 * k, h * 0.5 + 20 * k, 34 * k, 7 * k);
    g.fillStyle = '#9aa0a0';
    g.fillRect(w * x - 3 * k, h * 0.5 + 26 * k, 6 * k, 26 * k);
  }
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ['#7a3a2a', '#7a3a2a', '#3a5a4a', '#7a3a2a'][i];
    g.fillRect(w * (0.06 + i * 0.09), h * 0.56, w * 0.07, h * 0.12);
    g.fillRect(w * (0.06 + i * 0.09), h * 0.42, w * 0.07, h * 0.13);
  }
  g.fillStyle = '#6a3f22';
  g.fillRect(w * 0.4, h * 0.2, w * 0.15, h * 0.1);
};

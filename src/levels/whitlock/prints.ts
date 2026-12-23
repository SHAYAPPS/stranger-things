// Everything in the Whitlocks' house that can be read: box labels, the list of the forty, the calendar, the five places
// where Lorraine's birthday is written down, and the cloth she sews with.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, PI, rng, TAU } from '../../core/util';
import { FORTY } from './lanterns';
import { PHOTOS } from './photos';
import { ground, letters, pen, penBox, ring, scrawl, script, sheet, tape, type G, type Painter } from './sheet';
/** Lorraine Whitlock, born Prentiss. Forty years old two weeks ago on Thursday, and somebody forgot */
export const BIRTHDAY = { text: 'October 9, 1946', short: '10-9-46', code: [10, 9, 46] as [number, number, number], day: 'October 9' };
/** who says what: her drafting capitals, his block letters, the boy's marker */
const HER = (g: G, t: string, x: number, y: number, px: number, o: any = {}) => letters(g, t, x, y, px, { col: '#26303c', ...o }),
  HIM = (g: G, t: string, x: number, y: number, px: number, o: any = {}) =>
    letters(g, t, x, y, px, { font: '"Courier Prime"', wt: 700, lean: -0.02, wide: 0.95, col: '#1c3a5e', ...o }),
  BOY = (g: G, t: string, x: number, y: number, px: number, o: any = {}) => scrawl(g, t, x, y, px, { col: '#1f2420', ...o });
/** what is written on the boxes nobody has opened since May */
export const BOXES: [string, string, 'her' | 'him' | 'boy', string?][] = [
  ['b break', 'KITCHEN: BREAKABLE', 'her'],
  ['b broke', 'KITCHEN: BROKEN', 'her'],
  ['b win1', 'WINTER ??', 'her'],
  ['b win2', 'WINTER !!', 'her', '(from Mother Whitlock)'],
  ['b wire1', 'DEZ: WIRES', 'boy'],
  ['b wire2', 'DEZ: MORE WIRES', 'boy'],
  ['b wire3', 'DEZ: ? ? ?', 'boy'],
  ['b rec', 'RECORDS. NOTHING ON TOP. M.', 'him'],
  ['b china', 'GOOD CHINA.', 'her', 'When we own something.'],
  ['b draw', 'DRAWINGS. FLAT !', 'her'],
  ['b misc', 'MISC.', 'him'],
  ['b misc2', 'MISC. MISC.', 'her'],
  ['b mother', "MAMA'S. ASK FIRST.", 'her'],
  ['b xmas', 'CHRISTMAS (OPEN FIRST)', 'boy'],
];
const label =
  (t: string, who: string, sub?: string): Painter =>
  (g, w, h) => {
    ground(g, w, h, who === 'him' ? '#efe8d8' : who === 'boy' ? '#e0cc98' : '#f4efe2', t.length, 0.8);
    if (who === 'her') {
      g.strokeStyle = 'rgba(60,110,110,.6)';
      g.lineWidth = 3;
      g.strokeRect(5, 5, w - 10, h - 10);
    }
    const f = who === 'him' ? HIM : who === 'boy' ? BOY : HER,
      y = h * (sub ? 0.52 : 0.64);
    f(g, t, w / 2, y, h * 0.36, { align: 'center', max: w * 0.88 });
    if (sub) HER(g, sub, w / 2, h * 0.84, h * 0.2, { align: 'center', max: w * 0.86, col: '#6a5a4a' });
  };
/** what Lorraine wrote beside some of the houses */
export const NOTES: Record<string, string> = {
  Aho: 'TWO chairs. Both sisters wrote to me.',
  Cadotte: 'canoe. He showed me how long with his arms',
  Halvorsen: 'store. And post office. And store.',
  Koski: 'light in window, always',
  Laine: 'her roses came up through the ice, she says',
  Loonsfoot: 'boat bigger than house',
  Maki: "ship's wheel. He did NOT say where from",
  Peltier: 'clock in the gable, stopped',
  Rautio: 'sauna first, house after',
  Virtanen: 'gutter. The Chief says: draw it hanging',
};
const list: Painter = (g, w, h) => {
  ground(g, w, h, '#f2ecd8', 40, 1);
  g.strokeStyle = 'rgba(70,120,150,.28)';
  g.lineWidth = 1;
  for (let y = 46; y < h; y += 15.6) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  HER(g, 'THE FORTY', w / 2, 30, 25, { align: 'center', wt: 800, col: '#9a3a26' });
  FORTY.forEach((H, i) => {
    const c = i < 20 ? 0 : 1,
      x = 16 + c * (w / 2 - 6),
      y = 58 + (i % 20) * 15.6;
    penBox(g, x, y - 9, 9, 9, 1.2, '#4a5a68', i);
    HER(g, H.n, x + 15, y, 12, { max: 86, seed: i });
    if (H.x !== 'blank')
      pen(
        g,
        [
          [x + 1, y - 6],
          [x + 4, y - 1],
          [x + 12, y - 14],
        ],
        2.2,
        '#2f7a5a',
        i,
      );
    else {
      g.strokeStyle = '#b8402c';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x + 46, y - 4, 48, 9, -0.04, 0, TAU);
      g.stroke();
    }
    if (NOTES[H.n]) {
      g.fillStyle = 'rgba(60,70,84,.5)';
      for (let k = 0, q = x + 74; k < 3; k++, q += 13) g.fillRect(q, y - 5 + (k % 2), 10, 1.4);
    }
  });
  ring(g, w * 0.78, h * 0.9, 23);
};
const MON = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const calendar: Painter = (g, w, h) => {
  g.fillStyle = '#f4eedc';
  g.fillRect(0, 0, w, h);
  /* the picture above: the bank, looking as if it had never been robbed, which is the point */
  const p = h * 0.4,
    q = g.createLinearGradient(0, 0, 0, p);
  q.addColorStop(0, '#7aa0ac');
  q.addColorStop(0.7, '#e8c8a0');
  q.addColorStop(1, '#c8784a');
  g.fillStyle = q;
  g.fillRect(8, 8, w - 16, p - 8);
  g.fillStyle = '#3f5a4a';
  g.beginPath();
  g.moveTo(8, p * 0.72);
  for (let i = 0; i <= 12; i++) g.lineTo(8 + ((w - 16) * i) / 12, p * (0.62 - 0.08 * Math.sin(i * 1.3)));
  g.lineTo(w - 8, p);
  g.lineTo(8, p);
  g.fill();
  g.fillStyle = '#e4dac4';
  g.fillRect(w * 0.3, p * 0.42, w * 0.4, p * 0.46);
  g.fillStyle = '#b8a888';
  for (let i = 0; i < 5; i++) g.fillRect(w * (0.33 + i * 0.078), p * 0.5, w * 0.03, p * 0.38);
  g.beginPath();
  g.moveTo(w * 0.27, p * 0.42);
  g.lineTo(w * 0.5, p * 0.26);
  g.lineTo(w * 0.73, p * 0.42);
  g.fill();
  g.fillStyle = '#5a7a4a';
  g.fillRect(8, p * 0.86, w - 16, p * 0.14);
  letters(g, 'SUPERIOR SAVINGS', w / 2, p + 17, 13, { align: 'center', wt: 800, col: '#2c4a48', lean: 0 });
  letters(g, 'a calendar with every account', w / 2, p + 29, 9, { align: 'center', col: '#6a6252', lean: 0 });
  g.fillStyle = '#9a3a26';
  g.font = '400 25px Caprasimo';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText('October 1986', w / 2, p + 55);
  const x0 = 10,
    y0 = p + 76,
    cw = (w - 20) / 7,
    ch = (h - y0 - 8) / 5;
  g.font = '800 10px Overpass';
  MON.forEach((d, i) => g.fillText(d, x0 + cw * (i + 0.5), y0 - 5));
  g.strokeStyle = 'rgba(60,50,40,.45)';
  g.lineWidth = 1;
  for (let d = 1; d <= 31; d++) {
    const k = d + 2,
      cx = x0 + (k % 7) * cw,
      cy = y0 + Math.floor(k / 7) * ch;
    g.strokeRect(cx, cy, cw, ch);
    g.fillStyle = k % 7 === 0 ? '#9a3a26' : '#2a241c';
    g.font = '800 11px Overpass';
    g.textAlign = 'left';
    g.fillText(String(d), cx + 3, cy + 12);
    if (d < 23)
      pen(
        g,
        [
          [cx + cw - 4, cy + 15],
          [cx + 5, cy + ch - 4],
        ],
        1.3,
        'rgba(60,70,90,.42)',
        d,
      );
    g.textAlign = 'center';
  }
  const at = (d: number) => [x0 + ((d + 2) % 7) * cw, y0 + Math.floor((d + 2) / 7) * ch];
  const say = (d: number, t: string, f: any = HER, px = 9, dy = 0, o: any = {}) => {
    const [cx, cy] = at(d);
    f(g, t, cx + cw / 2, cy + ch * 0.62 + dy, px, { align: 'center', max: cw - 3, ...o });
  };
  {
    const [cx, cy] = at(9);
    g.strokeStyle = '#c8402c';
    g.lineWidth = 2.6;
    g.beginPath();
    g.ellipse(cx + cw / 2, cy + ch / 2, cw * 0.62, ch * 0.6, -0.1, 0.4, TAU + 0.8);
    g.stroke();
    say(9, '40', HER, 17, 3, { col: '#c8402c', wt: 800 });
  }
  say(3, 'nights', HIM, 9);
  say(6, 'nights', HIM, 9);
  say(14, 'D. dentist', HER, 8);
  say(18, '22 of 40', HER, 8, 0, { col: '#2f7a5a' });
  say(21, '37 of 40', HER, 8, 0, { col: '#2f7a5a' });
  say(23, 'LAST', HER, 10, -4, { col: '#2f7a5a', wt: 800 });
  say(23, 'ONE', HER, 10, 6, { col: '#2f7a5a', wt: 800 });
  say(24, 'LANTERNS', HER, 9, 0, { col: '#9a3a26', wt: 800 });
  say(25, 'sleep', HIM, 9);
  say(26, 'clocks', HER, 9);
};
/** the front of the birthday card. Every card at Lund's Drugs has a loon on it */
export const card: Painter = (g, w, h) => {
  ground(g, w, h, '#e8d3a2', 9, 0.6);
  g.fillStyle = '#4f8a88';
  g.fillRect(9, 9, w - 18, h * 0.7);
  g.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 9; i++) g.fillRect(16 + ((i * 47) % (w - 60)), h * 0.54 + i * 4, 30, 2);
  /* the loon, in a paper hat */
  g.fillStyle = '#1c2224';
  g.beginPath();
  g.ellipse(w * 0.52, h * 0.52, w * 0.27, h * 0.085, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#f4f0e4';
  for (let i = 0; i < 14; i++) g.fillRect(w * (0.34 + (i % 7) * 0.052), h * (0.485 + Math.floor(i / 7) * 0.03), 4, 4);
  g.fillStyle = '#1c2224';
  g.beginPath();
  g.ellipse(w * 0.27, h * 0.34, w * 0.085, h * 0.045, 0, 0, TAU);
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.22, h * 0.35);
  g.quadraticCurveTo(w * 0.22, h * 0.48, w * 0.34, h * 0.53);
  g.lineTo(w * 0.4, h * 0.46);
  g.quadraticCurveTo(w * 0.32, h * 0.43, w * 0.34, h * 0.35);
  g.fill();
  g.beginPath();
  g.moveTo(w * 0.21, h * 0.33);
  g.lineTo(w * 0.09, h * 0.35);
  g.lineTo(w * 0.21, h * 0.36);
  g.fill();
  g.fillStyle = '#c8402c';
  g.beginPath();
  g.arc(w * 0.26, h * 0.333, 3, 0, TAU);
  g.fill();
  g.fillStyle = '#e8a83a';
  g.beginPath();
  g.moveTo(w * 0.2, h * 0.305);
  g.lineTo(w * 0.29, h * 0.165);
  g.lineTo(w * 0.35, h * 0.315);
  g.fill();
  g.fillStyle = '#c8402c';
  g.beginPath();
  g.arc(w * 0.29, h * 0.165, 5, 0, TAU);
  g.fill();
  g.font = `400 ${w * 0.27}px Caprasimo`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#a83a24';
  g.fillText('Forty!', w / 2, h * 0.86);
};
/** and the inside of it. He pressed hard, because he meant it */
export const cardIn: Painter = (g, w, h) => {
  ground(g, w, h, '#f4ecd8', 10, 0.6);
  g.font = `400 ${w * 0.088}px Caprasimo`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#4f8a88';
  g.fillText('And still afloat.', w / 2, h * 0.16);
  HIM(g, 'October 9, 1986', w * 0.12, h * 0.31, w * 0.068);
  HIM(g, 'Forty years', w * 0.12, h * 0.44, w * 0.092);
  HIM(g, 'and no recalls.', w * 0.12, h * 0.53, w * 0.092);
  HIM(g, 'Love, Marcus', w * 0.2, h * 0.7, w * 0.092);
  HIM(g, 'and Desmond', w * 0.2, h * 0.79, w * 0.092);
  /* a very small wiring diagram of a heart */
  pen(
    g,
    [
      [w * 0.72, h * 0.9],
      [w * 0.65, h * 0.855],
      [w * 0.67, h * 0.825],
      [w * 0.72, h * 0.845],
      [w * 0.77, h * 0.825],
      [w * 0.79, h * 0.855],
      [w * 0.72, h * 0.9],
      [w * 0.72, h * 0.935],
    ],
    w * 0.009,
    '#1c3a5e',
    4,
    w * 0.003,
  );
};
/** the back of a photograph, in her mother's writing */
export const babyBack: Painter = (g, w, h) => {
  ground(g, w, h, '#d8c8a4', 46, 1.6);
  tape(g, w * 0.5, h * 0.035, w * 0.9, h * 0.06, 0.004, 'rgba(190,160,100,.75)');
  tape(g, w * 0.5, h * 0.965, w * 0.9, h * 0.06, -0.006, 'rgba(190,160,100,.75)');
  const px = w * 0.098,
    o = { col: '#3a3f6a', max: w * 0.84, up: 0.02 };
  script(g, 'Lorraine Ann Prentiss', w * 0.08, h * 0.25, px, { ...o, wt: 700 });
  script(g, 'b. October 9, 1946', w * 0.08, h * 0.4, px, { ...o, wt: 700 });
  script(g, '6 lbs. 2 oz.', w * 0.08, h * 0.55, px, o);
  script(g, 'Hollered all the way', w * 0.08, h * 0.7, px, o);
  script(g, 'home. Still going.', w * 0.08, h * 0.81, px, o);
};
/** her sixteenth birthday, on a brass plate under the arm of the machine */
export const plate: Painter = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, '#e0c070');
  q.addColorStop(0.5, '#f2dc98');
  q.addColorStop(1, '#a88440');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  letters(g, 'L.A.P.  OCT. 9, 1962', w / 2, h * 0.45, h * 0.3, { align: 'center', max: w * 0.88, col: '#3a2810', wt: 800, lean: 0 });
  letters(g, 'SIXTEEN. NOW MAKE YOUR OWN.', w / 2, h * 0.8, h * 0.2, { align: 'center', max: w * 0.88, col: '#3a2810', lean: 0 });
};
export const recipe: Painter = (g, w, h) => {
  ground(g, w, h, '#f4ecd2', 12, 1);
  g.strokeStyle = '#c8604a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 28);
  g.lineTo(w, 28);
  g.stroke();
  g.strokeStyle = 'rgba(70,110,150,.35)';
  g.lineWidth = 1;
  for (let y = 44; y < h; y += 15) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  script(g, "Lorraine's own cake", 10, 21, 17, { col: '#2c3a6a', wt: 700 });
  ['1 1/2 c. butter (yes)', '6 eggs, 3 c. sugar', 'lemon, the whole lemon', 'every Oct. 9th since 1946'].forEach((t, i) =>
    script(g, t, 12, 42 + i * 17, 14, { col: '#2c3a6a', up: 0, max: w - 22 }),
  );
  ring(g, w * 0.82, h * 0.7, 18, 'rgba(180,140,60,.4)');
};
const sleeper: Painter = (g, w, h) => {
  ground(g, w, h, '#f0dfae', 3, 1);
  penBox(g, 7, 7, w - 14, h - 14, 4, '#9a3a26', 2);
  HER(g, 'DAY SLEEPER', w / 2, h * 0.4, h * 0.22, { align: 'center', wt: 800, col: '#9a3a26', max: w * 0.84 });
  HER(g, 'THIS MEANS YOU,', w / 2, h * 0.64, h * 0.12, { align: 'center' });
  HER(g, 'DESMOND.', w / 2, h * 0.82, h * 0.15, { align: 'center', wt: 800 });
};
const pad: Painter = (g, w, h) => {
  ground(g, w, h, '#f4efda', 7, 0.7);
  HER(g, 'FOR US', w * 0.27, 26, 15, { align: 'center', wt: 800 });
  HER(g, 'FOR CAROL', w * 0.72, 26, 15, { align: 'center', wt: 800, max: w * 0.44 });
  pen(
    g,
    [
      [w * 0.48, 8],
      [w * 0.48, h - 10],
    ],
    1.6,
    '#4a5a68',
  );
  const tally = (n: number, x: number, y: number) => {
    for (let i = 0; i < n; i++) {
      const c = i % 5,
        q = Math.floor(i / 5);
      if (c === 4)
        pen(
          g,
          [
            [x - 2, y + q * 21 + 13],
            [x + 21, y + q * 21 + 1],
          ],
          1.8,
          '#2c3a5a',
          i,
        );
      else
        pen(
          g,
          [
            [x + c * 5, y + q * 21],
            [x + c * 5 + 1, y + q * 21 + 14],
          ],
          1.8,
          '#2c3a5a',
          i,
        );
    }
  };
  tally(9, w * 0.12, 38);
  tally(31, w * 0.56, 38);
};
/** the wallpaper that was here before, one square foot of it, framed. She could not throw all of it away */
const before: Painter = (g, w, h) => {
  ground(g, w, h, '#efe4c8', 11, 1);
  const r = rng(77);
  for (let i = 0; i < 26; i++) {
    const x = r() * w,
      y = r() * h,
      R = r.r(8, 17);
    g.fillStyle = 'rgba(110,130,80,.75)';
    for (const a of [0.4, 2.2, 4]) {
      g.beginPath();
      g.ellipse(x + Math.cos(a) * R, y + Math.sin(a) * R, R * 0.6, R * 0.26, a, 0, TAU);
      g.fill();
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      g.fillStyle = i % 3 ? 'rgba(196,120,70,.85)' : 'rgba(170,80,80,.8)';
      g.beginPath();
      g.arc(x + Math.cos(a) * R * 0.42, y + Math.sin(a) * R * 0.42, R * 0.34, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#e8c86a';
    g.beginPath();
    g.arc(x, y, R * 0.24, 0, TAU);
    g.fill();
  }
};
/** three squares of paint on the old paper, and an argument */
const patch =
  (c: string, t: string, who: 'her' | 'him', no: string): Painter =>
  (g, w, h) => {
    const r = rng(t.length);
    g.fillStyle = '#e0cc9c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = c;
    for (let i = 0; i < 26; i++) g.fillRect(4 + r.r(0, 7), 4 + (i * (h * 0.76)) / 26, w - 14 - r.r(0, 9), h * 0.05);
    HER(g, no, 14, 24, 15, { col: 'rgba(40,40,50,.6)' });
    (who === 'her' ? HER : HIM)(g, t, w / 2, h * 0.93, 15, { align: 'center', max: w * 0.92, col: '#4a4438' });
  };
/** pencil marks on the frame of the kitchen door. None of these children are theirs */
const heights: Painter = (g, w, h) => {
  g.fillStyle = '#efe6d2';
  g.fillRect(0, 0, w, h);
  const m: [number, string][] = [
    [0.9, 'Carol 2'],
    [0.78, 'Carol 4'],
    [0.72, 'Dale 5'],
    [0.61, 'Carol 7'],
    [0.5, 'Dale 9'],
    [0.42, 'Carol 10'],
    [0.31, 'the dog'],
    [0.2, 'Dale 13'],
    [0.1, 'DEZ. 1986'],
  ];
  m.forEach(([y, t], i) => {
    pen(
      g,
      [
        [2, y * h],
        [w - 4, y * h - 1],
      ],
      i === 8 ? 2.4 : 1.3,
      i === 8 ? '#b8402c' : '#5a5a60',
      i,
    );
    script(g, t, 4, y * h - 4, 11, { col: i === 8 ? '#b8402c' : '#5a5a60', max: w - 6, up: 0 });
  });
};
/** the circuit of the lanterns, by the boy */
const plan: Painter = (g, w, h) => {
  ground(g, w, h, '#e4ecdc', 13, 0.5);
  g.strokeStyle = 'rgba(80,140,110,.35)';
  g.lineWidth = 1;
  for (let i = 0; i < w; i += 10) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, h);
    g.moveTo(0, i);
    g.lineTo(w, i);
    g.stroke();
  }
  const I = '#2a3a6a';
  pen(
    g,
    [
      [16, 40],
      [w - 24, 40],
      [w - 24, h - 40],
      [16, h - 40],
    ],
    2.2,
    I,
  );
  for (let i = 0; i < 6; i++) {
    const x = 34 + i * 29;
    pen(
      g,
      [
        [x, 40],
        [x, h - 40],
      ],
      1.6,
      I,
      i,
    );
    g.fillStyle = '#f4e8b0';
    g.beginPath();
    g.arc(x, h / 2, 9, 0, TAU);
    g.fill();
    g.strokeStyle = I;
    g.lineWidth = 1.8;
    g.stroke();
    pen(
      g,
      [
        [x - 6, h / 2 - 6],
        [x + 6, h / 2 + 6],
      ],
      1.4,
      I,
    );
    pen(
      g,
      [
        [x + 6, h / 2 - 6],
        [x - 6, h / 2 + 6],
      ],
      1.4,
      I,
    );
  }
  BOY(g, 'PARALLEL!!', 20, 28, 17, { col: I });
  BOY(g, '(not series, DAD)', 116, 27, 11, { col: I, max: w - 126 });
  BOY(g, 'x 40', w - 52, h - 14, 17, { col: '#b8402c' });
};
const paper: Painter = (g, w, h) => {
  ground(g, w, h, '#e8e0ca', 23, 1.2);
  g.fillStyle = '#1f1b16';
  g.font = `400 ${w * 0.115}px Caprasimo`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText('Marrow Current', w / 2, h * 0.09);
  g.fillRect(w * 0.05, h * 0.108, w * 0.9, 1.5);
  letters(g, 'THURSDAY, OCTOBER 23, 1986', w / 2, h * 0.137, w * 0.04, { align: 'center', lean: 0 });
  g.fillRect(w * 0.05, h * 0.15, w * 0.9, 1.5);
  letters(g, 'FORTY LANTERNS,', w / 2, h * 0.215, w * 0.1, { align: 'center', wt: 800, max: w * 0.88, lean: 0 });
  letters(g, 'ONE NEWCOMER', w / 2, h * 0.275, w * 0.1, { align: 'center', wt: 800, max: w * 0.88, lean: 0 });
  g.fillStyle = '#8a8272';
  g.fillRect(w * 0.06, h * 0.31, w * 0.42, h * 0.25);
  g.fillStyle = '#4a4438';
  g.beginPath();
  g.ellipse(w * 0.27, h * 0.4, w * 0.05, h * 0.045, 0, 0, TAU);
  g.fill();
  g.fillRect(w * 0.18, h * 0.46, w * 0.18, h * 0.1);
  g.fillStyle = '#d8d0b8';
  for (let i = 0; i < 3; i++) g.fillRect(w * (0.09 + i * 0.14), h * 0.34, w * 0.07, h * 0.06);
  g.fillStyle = 'rgba(40,34,26,.55)';
  const r = rng(5);
  for (let c = 0; c < 2; c++)
    for (let i = 0; i < (c ? 40 : 24); i++) g.fillRect(w * (0.06 + c * 0.47), h * ((c ? 0.315 : 0.585) + i * 0.0168), w * (0.42 - r() * 0.05), 1.5);
};
const strip =
  (t: string, bg = '#e0cc98', f: any = HER, col = '#26303c'): Painter =>
  (g, w, h) => {
    ground(g, w, h, bg, t.length, 0.6);
    f(g, t, w / 2, h * 0.7, h * 0.56, { align: 'center', max: w * 0.92, col });
  };
const plantNote: Painter = (g, w, h) => {
  ground(g, w, h, '#f2ecd8', 17, 0.7);
  HER(g, 'DAY 171.', w / 2, h * 0.34, h * 0.22, { align: 'center', wt: 800 });
  HER(g, 'TWO LEAVES.', w / 2, h * 0.6, h * 0.18, { align: 'center' });
  HER(g, 'WE ARE TALKING.', w / 2, h * 0.84, h * 0.17, { align: 'center', max: w * 0.88 });
};
/** record covers. None of these bands exist, which is a pity in two cases */
const sleeve =
  (k: number): Painter =>
  (g, w) => {
    const r = rng(k + 3);
    if (k === 0) {
      g.fillStyle = '#1f3a4a';
      g.fillRect(0, 0, w, w);
      g.fillStyle = '#e8a83a';
      g.beginPath();
      g.arc(w * 0.62, w * 0.44, w * 0.26, 0, TAU);
      g.fill();
      g.fillStyle = '#1f3a4a';
      g.fillRect(w * 0.36, w * 0.4, w * 0.52, w * 0.07);
      letters(g, 'VERNETTA POOLE', w * 0.07, w * 0.86, w * 0.085, { col: '#f4e6c4', wt: 800, lean: 0 });
      letters(g, 'Kitchen Light', w * 0.07, w * 0.95, w * 0.07, { col: '#e8a83a', lean: 0 });
    } else if (k === 1) {
      g.fillStyle = '#c8502f';
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = ['#2a1c18', '#e8d3a2', '#2f6a64', '#2a1c18'][i];
        g.fillRect(w * (0.1 + i * 0.2), w * 0.24, w * 0.16, w * 0.5);
        g.beginPath();
        g.arc(w * (0.18 + i * 0.2), w * 0.24, w * 0.08, 0, TAU);
        g.fill();
      }
      letters(g, 'THE ALDER STREET FOUR', w / 2, w * 0.13, w * 0.075, { col: '#f4e6c4', align: 'center', wt: 800, max: w * 0.9, lean: 0 });
      letters(g, 'EVENINGS', w / 2, w * 0.92, w * 0.12, { col: '#f4e6c4', align: 'center', wt: 800, lean: 0 });
    } else if (k === 2) {
      g.fillStyle = '#e8dcc0';
      g.fillRect(0, 0, w, w);
      g.strokeStyle = '#2c4a5a';
      g.lineWidth = w * 0.03;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        for (let x = 0; x <= 10; x++) g.lineTo((x * w) / 10, w * (0.3 + i * 0.06) + Math.sin(x * 1.4 + i) * w * 0.014);
        g.stroke();
      }
      letters(g, 'LINWOOD PELL TRIO', w * 0.07, w * 0.14, w * 0.08, { col: '#2c2a26', wt: 800, max: w * 0.86, lean: 0 });
      letters(g, 'Low Water', w * 0.07, w * 0.23, w * 0.07, { col: '#a83a24', lean: 0 });
    } else {
      g.fillStyle = '#4a2f4a';
      g.fillRect(0, 0, w, w);
      for (let i = 0; i < 30; i++) {
        g.fillStyle = r.pick(['#d8843a', '#e8c84a', '#c8503a']);
        g.beginPath();
        g.arc(r() * w, w * r.r(0.24, 1), w * r.r(0.02, 0.07), 0, TAU);
        g.fill();
      }
      letters(g, 'NORTH END REUNION', w / 2, w * 0.15, w * 0.085, { col: '#f4e6c4', align: 'center', wt: 800, max: w * 0.9, lean: 0 });
    }
  };
/** what is on her drawing board: the old town from above, out of eleven evenings with the survey sheets. One lot has a question on it */
const plat: Painter = (g, w, h) => {
  ground(g, w, h, '#efe8d4', 50, 0.5);
  const I = '#33404c',
    lot = (x: number, y: number, a: number, i: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      penBox(g, -9, -13, 18, 26, 0.8, 'rgba(51,64,76,.5)', i);
      const H = FORTY[i];
      if (H.x === 'blank') {
        letters(g, '?', 0, 7, 20, { align: 'center', col: '#c8402c', wt: 800, lean: 0 });
        g.strokeStyle = '#c8402c';
        g.lineWidth = 1.6;
        g.beginPath();
        g.ellipse(0, 0, 15, 18, 0.2, 0, TAU);
        g.stroke();
      } else {
        g.fillStyle = 'rgba(47,106,102,.35)';
        g.fillRect(-5, -4, 10, 8);
        penBox(g, -5, -4, 10, 8, 1.1, I, i + 50);
        pen(
          g,
          [
            [-5, 0],
            [5, 0],
          ],
          0.7,
          I,
          i,
        );
      }
      letters(g, String(i + 1), 0, -7, 5.5, { align: 'center', col: I, lean: 0 });
      g.restore();
    };
  /* the shore, then the street along it, then the street up to the church */
  for (let k = 0; k < 4; k++)
    pen(
      g,
      Array.from({ length: 13 }, (_, i) => [(i * w) / 12, h * 0.86 + k * 7 + Math.sin(i * 0.9 + 1) * 9]),
      1.2 - k * 0.2,
      'rgba(60,120,140,.8)',
      k,
      1.5,
    );
  const road = (p: number[][]) => {
    pen(g, p, 13, 'rgba(180,160,120,.32)', 1, 0);
  };
  road([
    [14, h * 0.63],
    [w - 14, h * 0.63],
  ]);
  road([
    [w * 0.5, h * 0.63],
    [w * 0.5, h * 0.12],
  ]);
  let i = 0;
  for (let k = 0; k < 13; k++) lot(30 + k * ((w - 60) / 12), h * 0.555, 0, i++);
  for (let k = 0; k < 13; k++) lot(30 + k * ((w - 60) / 12), h * 0.705, PI, i++);
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) lot(w * 0.5 + s * 24, h * (0.45 - k * 0.055), s * (-PI / 2), i++);
  /* the church, which she drew properly, because it deserved it */
  penBox(g, w * 0.5 - 8, h * 0.045, 16, 22, 1.4, I, 9);
  pen(
    g,
    [
      [w * 0.5, h * 0.045 - 9],
      [w * 0.5, h * 0.045],
    ],
    1.4,
    I,
  );
  HER(g, 'MARROW, 1950', 14, 26, 21, { wt: 800, col: '#9a3a26' });
  HER(g, 'FORTY LOTS. FROM THE SURVEY SHEETS.', 14, 41, 9.5);
  HER(g, 'WHO LIVED ON LOT 9 ?', w - 14, 26, 13, { align: 'right', col: '#c8402c', wt: 800 });
  HER(g, 'ASKED FIVE PEOPLE.', w - 14, 40, 8.6, { align: 'right', col: '#c8402c' });
  HER(g, 'FIVE PEOPLE LOOKED AT THEIR SHOES.', w - 14, 53, 8.6, { align: 'right', col: '#c8402c', max: w * 0.36 });
  HER(g, 'L. WHITLOCK  9 / 86', w - 14, h - 10, 9, { align: 'right' });
  ring(g, w * 0.1, h * 0.3, 21);
};
/** the face of the kitchen clock, which has to be right, because he works by it */
export const dial: Painter = (g, w) => {
  const c = w / 2;
  g.fillStyle = '#f2ead4';
  g.fillRect(0, 0, w, w);
  g.fillStyle = g.strokeStyle = '#2a241c';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU,
      q = i % 5 ? 0.93 : 0.88;
    g.lineWidth = i % 5 ? 1 : 2.4;
    g.beginPath();
    g.moveTo(c + Math.sin(a) * c * q, c - Math.cos(a) * c * q);
    g.lineTo(c + Math.sin(a) * c * 0.97, c - Math.cos(a) * c * 0.97);
    g.stroke();
  }
  g.font = `800 ${w * 0.13}px Overpass`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * TAU;
    g.fillText(String(i), c + Math.sin(a) * c * 0.72, c - Math.cos(a) * c * 0.72 + w * 0.012);
  }
};
/** three casserole dishes from three neighbours, waiting to go home */
export const DISHES = ['MAKI', 'H. AHO', 'L. AHO (NO CARROTS)'];
export const print = () =>
  sheet('whitlock', 2048, 2048, (s) => {
    for (const [n, w, h, f] of PHOTOS) s.add(n, w, h, f);
    for (const [n, t, who, sub] of BOXES) s.add(n, 236, 88, label(t, who, sub));
    s.add('list', 300, 408, list);
    s.add('cal', 312, 440, calendar);
    s.add('card', 150, 204, card);
    s.add('plate', 230, 70, plate);
    s.add('recipe', 196, 122, recipe);
    s.add('sleeper', 260, 170, sleeper);
    s.add('pad', 130, 184, pad);
    s.add('before', 210, 250, before);
    s.add('patch1', 190, 190, patch('#e8c84a', 'TOO LEMON', 'her', 'NO. 1'));
    s.add('patch2', 190, 190, patch('#d8e0da', 'TOO HOSPITAL', 'her', 'NO. 2'));
    s.add('patch3', 190, 190, patch('#c8968a', "TOO MUCH LIKE YOUR MOTHER'S BATHROOM. M.", 'him', 'NO. 3'));
    s.add('heights', 74, 420, heights);
    s.add('plan', 220, 150, plan);
    s.add('paper', 220, 290, paper);
    s.add('plant', 150, 110, plantNote);
    s.add('knife', 190, 34, strip('NOT FOR WIRE, DESMOND', '#e8dcb8'));
    s.add('drawer', 170, 34, strip('MARCUS: THIS DRAWER', '#e8dcb8'));
    s.add('ok', 74, 44, strip('OK MW 5/86', '#f0ead8', HIM, '#2f6a4a'));
    DISHES.forEach((t, i) => s.add('dish' + i, 150, 30, strip(t, '#f0ead8')));
    for (let k = 0; k < 4; k++) s.add('rec' + k, 128, 128, sleeve(k));
    s.add('plat', 480, 340, plat);
    s.add('dial', 128, 128, dial);
    /* what is left of a painted sign, on the back wall of the bowling alley */
    s.add('lanes', 400, 80, (g, w, h) => {
      g.fillStyle = '#9a6a50';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(232,220,190,.8)';
      g.fillRect(6, 6, w - 12, h - 12);
      letters(g, 'MARROW LANES', w / 2, h * 0.6, h * 0.46, { align: 'center', wt: 800, col: '#7a3a2a', lean: 0, wide: 1.05 });
      letters(g, 'SIX OF THEM', w / 2, h * 0.86, h * 0.17, { align: 'center', wt: 800, col: '#7a3a2a', lean: 0, wide: 1.2 });
      const r = rng(6);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(146,100,76,${r.r(0.2, 0.75)})`;
        g.fillRect(r() * w, Math.floor((r() * h) / 7) * 7, r.r(2, 16), r() < 0.5 ? 1.2 : 5);
      }
    });
    s.add('white', 24, 24, (g, w, h) => {
      g.fillStyle = '#f4efe2';
      g.fillRect(0, 0, w, h);
    });
  });
// ---------- the cloth. She bought eleven yards at a closing sale on Woodward and has been making things of it since
let _cloth: THREE.CanvasTexture;
export function cloth() {
  if (_cloth) return _cloth;
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#e8b04a';
  g.fillRect(0, 0, 256, 256);
  /* sprigs, thrown down every which way, as somebody in 1961 thought ferns looked */
  const sprig = (x: number, y: number, a: number, col: string, dark: string, k: number, bend: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(k, k);
    g.strokeStyle = dark;
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 56);
    g.quadraticCurveTo(bend, 0, 0, -44);
    g.stroke();
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        px = 2 * t * (1 - t) * bend,
        py = 40 - 84 * t,
        L = i === 6 ? 24 : 30 - 11 * t;
      for (const s of i === 6 ? [0] : [1, -1]) {
        g.save();
        g.translate(px, py);
        g.rotate(s * (1.02 - 0.25 * t));
        g.fillStyle = s < 0 ? dark : col;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(L * 0.34, -L * 0.52, 0, -L);
        g.quadraticCurveTo(-L * 0.34, -L * 0.52, 0, 0);
        g.fill();
        g.restore();
      }
    }
    g.restore();
  };
  const all: [number, number, number, string, string, number, number][] = [
    [58, 66, 0.5, '#c8552c', '#a23c22', 0.98, 12],
    [186, 60, -0.75, '#3f8480', '#2c6462', 0.98, -14],
    [66, 196, -2.2, '#3f8480', '#2c6462', 0.92, 14],
    [196, 190, 2.5, '#c8552c', '#a23c22', 1, -10],
    [128, 124, 1.35, '#7a4a2c', '#5e3520', 0.62, 8],
    [2, 128, 0.1, '#f4e0b0', '#e6cc90', 0.55, 8],
    [128, 4, 1.9, '#f4e0b0', '#e6cc90', 0.55, -8],
  ];
  for (const dx of [0, 256, -256])
    for (const dy of [0, 256, -256]) for (const [x, y, a, col, d, k, bd] of all) sprig(x + dx, y + dy, a, col, d, k, bd);
  for (const [x, y] of [
    [120, 60],
    [22, 14],
    [236, 124],
    [118, 224],
    [30, 130],
    [150, 168],
  ]) {
    g.fillStyle = '#a23c22';
    g.beginPath();
    g.arc(x, y, 5, 0, TAU);
    g.arc(x + 11, y + 6, 4, 0, TAU);
    g.fill();
  }
  const r = rng(11);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,210,.09)' : 'rgba(60,30,10,.08)';
    g.fillRect(r() * 256, r() * 256, 1, r() < 0.5 ? 4 : 1);
  }
  _cloth = canvasTex(c, { repeat: true } as any);
  return _cloth;
}
export const clothMat = () => mat(null, { map: cloth(), rough: 1, side: THREE.DoubleSide, key: 'whitlock cloth' });
void tape;

// Everything in the Blue Heron that has words or a picture on it, on one sheet
import { rng } from '../../../core/util';
import { atlas, card, F, fit, grime, typed, wrap, type Day3, type G2, type Pt } from './parts';
/** the hooks by the hatch, from left to right, three rows of eight. Two of them asked to hang as far apart as possible */
export const MUGS = [
  ...['Helmi', 'Gil', 'Koski', 'Vic', 'Toivo', 'Rose', 'Otto', 'Lempi'],
  ...['Wally', 'Nora', 'Lund', 'Ray', 'Linnea', 'Mayor', 'Lou', 'Tina'],
  ...['Dr. A.', 'Mrs. K.', 'Peltier', 'Choir', 'Plow', 'Guest', 'Other guest', 'Not yours'],
];
export const LINNEA = 12;
const chalk = (g: G2, w: number, h: number) => {
  g.fillStyle = '#26302c';
  g.fillRect(0, 0, w, h);
  const r = rng(w + h);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(230,235,225,${r.r(0.01, 0.05)})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, r.r(10, w * 0.3), r.r(4, 18), r() * 3, 0, 7);
    g.fill();
  }
};
const PIES: Record<Day3, string[]> = { mon: ['Blueberry'], wed: ['Apple'], sat: ['All of them'] };
/** the board with the pie of the day */
export const pieBoard =
  (d: Day3): Pt =>
  (g, w, h) => {
    chalk(g, w, h);
    g.strokeStyle = '#e8e4d4';
    g.lineWidth = 2.5;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = '#f0ead6';
    fit(g, 'Today’s pie', w / 2, h * 0.2, w * 0.7, h * 0.15, F.mk);
    g.fillStyle = d === 'mon' ? '#a9b6e8' : d === 'wed' ? '#f0c878' : '#f4e2a0';
    fit(g, PIES[d][0], w / 2, h * 0.46, w * 0.84, h * 0.3, F.mk);
    g.fillStyle = '#d8d4c4';
    fit(
      g,
      d === 'mon' ? '“Whose berries?” Mine.' : d === 'wed' ? 'Because it’s that kind of week.' : 'He’s home. Have a slice.',
      w / 2,
      h * 0.82,
      w * 0.86,
      h * 0.12,
      F.mk,
    );
    /* a slice, in three lines of chalk */
    g.strokeStyle = '#f0ead6';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.4, h * 0.69);
    g.lineTo(w * 0.6, h * 0.65);
    g.lineTo(w * 0.58, h * 0.72);
    g.lineTo(w * 0.4, h * 0.69);
    g.stroke();
  };
/** the evening paper by the till */
export const paperFront =
  (d: Day3): Pt =>
  (g, w, h) => {
    g.fillStyle = '#e4dcc6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#231d16';
    fit(g, 'Marrow Current', w / 2, h * 0.075, w * 0.86, h * 0.085, F.cap);
    g.fillRect(w * 0.05, h * 0.128, w * 0.9, 2);
    g.font = `700 ${h * 0.022}px ${F.ov}`;
    g.textAlign = 'left';
    g.fillText({ mon: 'Monday, October 20, 1986', wed: 'Wednesday, October 22, 1986', sat: 'Saturday, October 25, 1986' }[d], w * 0.05, h * 0.148);
    g.textAlign = 'right';
    g.fillText('25 cents. Obituaries p. 4', w * 0.95, h * 0.148);
    g.fillRect(w * 0.05, h * 0.166, w * 0.9, 1);
    const [a, sub] = {
      mon: ['LAKE DOWN NINE FEET', 'Lowest since they built it. “It’ll come back,” says dam'],
      wed: ['STILL LOOKING', 'Meet at the school, seven o’clock. Bring a flashlight, and a friend'],
      sat: ['HOME', 'We had to set this one by hand; nobody could see the keys'],
    }[d];
    fit(g, a, w / 2, h * (d === 'sat' ? 0.27 : 0.235), w * 0.9, h * (d === 'sat' ? 0.19 : 0.1), F.ov, 800);
    fit(g, sub, w / 2, h * (d === 'sat' ? 0.375 : 0.305), w * 0.9, h * 0.034, F.ov, 600);
    /* a photograph, and columns nobody reads */
    const y0 = h * 0.41,
      q = g.createLinearGradient(0, y0, 0, y0 + h * 0.3);
    q.addColorStop(0, d === 'mon' ? '#b8b4a4' : '#6a665a');
    q.addColorStop(1, '#3a362e');
    g.fillStyle = q;
    g.fillRect(w * 0.05, y0, w * 0.52, h * 0.3);
    g.fillStyle = d === 'mon' ? '#5a564a' : '#8a8472';
    if (d === 'mon') g.fillRect(w * 0.05, y0 + h * 0.19, w * 0.52, h * 0.03);
    else for (let i = 0; i < 9; i++) (g.beginPath(), g.arc(w * (0.09 + i * 0.055), y0 + h * (0.17 + 0.015 * (i % 3)), 4, 0, 7), g.fill());
    const r = rng(77);
    g.fillStyle = 'rgba(35,29,22,.55)';
    for (const [x, y, n] of [
      [0.6, 0.41, 34],
      [0.79, 0.41, 34],
      [0.05, 0.73, 14],
      [0.24, 0.73, 14],
      [0.42, 0.73, 14],
    ])
      for (let i = 0; i < n; i++) g.fillRect(w * x, h * (y + i * 0.0165), w * (0.155 - (r() < 0.2 ? r.r(0.02, 0.09) : 0)), h * 0.006);
    grime(g, w, h, 0.6, 5);
  };
/** October, from the feed store. The days are crossed off as far as they have got */
export const calendar =
  (d: Day3): Pt =>
  (g, w, h) => {
    g.fillStyle = '#f0e8d4';
    g.fillRect(0, 0, w, h);
    const q = g.createLinearGradient(0, 0, 0, h * 0.4);
    q.addColorStop(0, '#b8c8cc');
    q.addColorStop(0.55, '#d8c8a0');
    q.addColorStop(0.56, '#8a7a3c');
    q.addColorStop(1, '#6a5c2a');
    g.fillStyle = q;
    g.fillRect(6, 6, w - 12, h * 0.4);
    /* the prize sow, in profile */
    g.fillStyle = '#e0a894';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.27, w * 0.2, h * 0.075, 0, 0, 7);
    g.ellipse(w * 0.71, h * 0.25, w * 0.07, h * 0.042, 0.2, 0, 7);
    g.fill();
    for (const x of [0.38, 0.44, 0.58, 0.63]) g.fillRect(w * x, h * 0.31, w * 0.03, h * 0.055);
    g.fillStyle = '#8c2f24';
    fit(g, 'Ahola Feed & Seed', w / 2, h * 0.455, w * 0.86, h * 0.055, F.cap);
    g.fillStyle = '#2a211a';
    fit(g, 'October 1986', w / 2, h * 0.51, w * 0.7, h * 0.036, F.ov, 800);
    const until = { mon: 20, wed: 22, sat: 25 }[d];
    for (let i = 0; i < 31; i++) {
      const k = i + 3,
        x = w * (0.1 + 0.133 * (k % 7)),
        y = h * (0.575 + 0.079 * Math.floor(k / 7));
      g.fillStyle = k % 7 === 0 ? '#a8281c' : '#2a211a';
      g.font = `700 ${h * 0.036}px ${F.ov}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(i + 1), x, y);
      if (i + 1 < until) {
        g.strokeStyle = 'rgba(168,40,28,.75)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x - w * 0.035, y - h * 0.018);
        g.lineTo(x + w * 0.035, y + h * 0.02);
        g.stroke();
      }
    }
    grime(g, w, h, 0.6, 8);
  };
/** the counter in Old Marrow, 1950. Eight stools, eight cups, seven people */
const photo: Pt = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, '#c4ac84');
  q.addColorStop(1, '#7a6244');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#5c4830';
  g.fillRect(0, h * 0.1, w, h * 0.36);
  /* shelves, a window with the lake road in it */
  for (let i = 0; i < 3; i++) {
    g.fillStyle = '#3c2e1e';
    g.fillRect(w * 0.04, h * (0.17 + i * 0.1), w * 0.4, 3);
    const r = rng(i + 3);
    for (let x = w * 0.05; x < w * 0.42;) {
      const a = r.r(6, 15),
        b = r.r(10, 27);
      g.fillStyle = r.pick(['#a08a64', '#d0ba90', '#7c6644', '#b89c70']);
      g.fillRect(x, h * (0.17 + i * 0.1) - b, a, b);
      x += a + r.r(2, 6);
    }
  }
  g.fillStyle = '#ecdcb8';
  g.fillRect(w * 0.7, h * 0.13, w * 0.24, h * 0.27);
  g.fillStyle = '#a8946c';
  g.fillRect(w * 0.7, h * 0.31, w * 0.24, h * 0.09);
  g.fillStyle = '#4a3826';
  g.fillRect(w * 0.815, h * 0.13, 4, h * 0.27);
  const head = (x: number, y: number, s: number, hair: string, turn = 0) => {
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(x, y - s * 0.1, s * 0.62, s * 0.72, 0, 0, 7);
    g.fill();
    if (turn) {
      g.fillStyle = '#dcc49c';
      g.beginPath();
      g.ellipse(x + turn * s * 0.28, y + s * 0.06, s * 0.4, s * 0.52, 0, 0, 7);
      g.fill();
    }
  };
  /* behind the counter: twenty-two, laughing at the one place where nobody is */
  const fx = w * 0.555;
  g.fillStyle = '#e4d2ac';
  g.beginPath();
  g.moveTo(fx - 32, h * 0.62);
  g.quadraticCurveTo(fx - 30, h * 0.4, fx, h * 0.39);
  g.quadraticCurveTo(fx + 32, h * 0.4, fx + 34, h * 0.62);
  g.fill();
  head(fx, h * 0.3, 27, '#4a3020');
  g.fillStyle = '#ead2a8';
  g.beginPath();
  g.ellipse(fx + 3, h * 0.31, 13, 17, 0.12, 0, 7);
  g.fill();
  g.fillStyle = '#3c2818';
  g.beginPath();
  g.ellipse(fx + 5, h * 0.335, 6.5, 5, 0.1, 0, Math.PI);
  g.fill();
  for (const o of [-3, 8]) (g.beginPath(), g.arc(fx + o, h * 0.298, 3.2, Math.PI, 0), (g.strokeStyle = '#3c2818'), (g.lineWidth = 1.6), g.stroke());
  /* the counter */
  g.fillStyle = '#d8c298';
  g.fillRect(0, h * 0.585, w, h * 0.035);
  g.fillStyle = '#6c5438';
  g.fillRect(0, h * 0.62, w, h * 0.3);
  for (let i = 0; i < 30; i++) ((g.fillStyle = i % 2 ? '#614a30' : '#745c3e'), g.fillRect((i * w) / 30, h * 0.625, w / 30, h * 0.29));
  const hair = ['#2a1e14', '#8a7050', '#3a2a1c', '#1e1610', '', '#c8b48c', '#4a3424', '#2e2016'],
    coat = ['#4a3a28', '#a08a64', '#3a2e20', '#5c4a34', '', '#6a563c', '#8c7650', '#2e2418'];
  for (let i = 0; i < 8; i++) {
    const x = w * (0.075 + i * 0.1215),
      y = h * 0.6;
    /* the cup */
    if (i !== 2) {
      g.fillStyle = '#f0e2c0';
      g.fillRect(x + 15, h * 0.555, 11, 13);
    }
    g.fillStyle = '#3a2c1c';
    g.fillRect(x - 3, h * 0.82, 6, h * 0.16);
    g.fillStyle = '#8a7048';
    g.beginPath();
    g.ellipse(x, h * 0.815, 23, 8, 0, 0, 7);
    g.fill();
    if (i === 4) {
      /* a smear, if you look for it */
      const s = g.createRadialGradient(x, y - 8, 4, x, y, 40);
      s.addColorStop(0, 'rgba(236,218,180,.3)');
      s.addColorStop(1, 'rgba(236,218,180,0)');
      g.fillStyle = s;
      g.fillRect(x - 40, y - 60, 80, 110);
      g.strokeStyle = 'rgba(250,240,214,.5)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x + 18, h * 0.54);
      g.bezierCurveTo(x + 26, h * 0.5, x + 12, h * 0.47, x + 20, h * 0.43);
      g.stroke();
      continue;
    }
    g.fillStyle = coat[i];
    g.beginPath();
    g.moveTo(x - 25, h * 0.82);
    g.quadraticCurveTo(x - 27, y - 16, x, y - 22);
    g.quadraticCurveTo(x + 27, y - 16, x + 25, h * 0.82);
    g.fill();
    head(x, y - 42, i === 6 ? 17 : 21, hair[i], [0, 1, -1, 1, 0, -1, 0, -1][i]);
    if (i === 0 || i === 3) {
      g.fillStyle = coat[i === 0 ? 3 : 0];
      g.beginPath();
      g.ellipse(x, y - 56, 24, 8, 0, 0, 7);
      g.ellipse(x, y - 62, 15, 12, 0, 0, 7);
      g.fill();
    }
  }
  /* age: a crease, thumbs, a corner gone */
  g.strokeStyle = 'rgba(245,232,204,.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(w * 0.32, 0);
  g.lineTo(w * 0.27, h);
  g.stroke();
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
  vg.addColorStop(0, 'rgba(40,24,8,0)');
  vg.addColorStop(1, 'rgba(40,24,8,.5)');
  g.fillStyle = vg;
  g.fillRect(0, 0, w, h);
};
const menu: Pt = (g, w, h) => {
  g.fillStyle = '#14202c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.025)';
  for (let y = 0; y < h; y += 7) g.fillRect(0, y, w, 3);
  g.fillStyle = '#f0e6cc';
  const T = (t: string, x: number, y: number, s: number, al: CanvasTextAlign = 'left', c = '#f0e6cc') => {
    g.fillStyle = c;
    g.font = `800 ${s}px ${F.ov}`;
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.fillText(t, x, y);
  };
  T('THE BLUE HERON', w / 2, 34, 33, 'center', '#f4c878');
  const L: [string, string][] = [
    ['PASTY, BEEF', '1.45'],
    ['WITH RUTABAGA', 'ALWAYS'],
    ['GRAVY', '.25 AND AN EXPLANATION'],
    ['KETCHUP', 'FREE'],
    ['WHITEFISH', '3.25'],
    ['WHEN THEY BITE', ''],
    ['CUDIGHI ON A ROLL', '2.10'],
    ['SOUP', 'YES'],
  ];
  const R: [string, string][] = [
    ['2 EGGS, TOAST', '1.35'],
    ['1 EGG, TOAST', '1.30'],
    ['PANCAKES, 3', '1.60'],
    ['PANCAKE, 1, HUGE', '1.60'],
    ['PIE, ALL DAY', '.95'],
    ['COFFEE', '.35'],
    ['SECOND CUP', 'WHO’S COUNTING'],
    ['ADVICE', 'WITH COFFEE'],
  ];
  const row = (q: [string, string][], x0: number, x1: number) =>
    q.forEach(([a, b], i) => {
      const y = 82 + i * ((h - 100) / 8);
      T(a, x0, y, 23);
      if (b) T(b, x1, y, b.length > 12 ? 17 : 23, 'right', '#cfe0e4');
    });
  row(L, w * 0.03, w * 0.485);
  row(R, w * 0.525, w * 0.97);
};
const cork: Pt = (g, w, h) => {
  g.fillStyle = '#b08a58';
  g.fillRect(0, 0, w, h);
  const r = rng(12);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = r.pick(['rgba(70,40,14,.25)', 'rgba(230,190,130,.3)', 'rgba(40,20,6,.2)']);
    g.fillRect(r() * w, r() * h, r.r(1, 4), r.r(1, 3));
  }
  const N = (x: number, y: number, cw: number, ch: number, t: string[], bg: string, a: number, f?: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = 'rgba(30,14,4,.35)';
    g.fillRect(3, 4, cw, ch);
    g.beginPath();
    g.rect(0, 0, cw, ch);
    g.clip();
    card(t, { bg, font: f, wt: f ? 700 : 400 })(g, cw, ch);
    g.restore();
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = r.pick(['#a8281c', '#2f5a5a', '#d9a032', '#e8e0cc']);
    g.beginPath();
    g.arc(cw / 2, 7, 5, 0, 7);
    g.fill();
    g.restore();
  };
  N(14, 16, 150, 92, ['#Free kittens', 'One bites. We will', 'tell you which.'], '#f2e6c4', -0.04);
  N(182, 12, 158, 84, ['4 SNOW TIRES', '3 are good', 'see Lou'], '#d8e4e0', 0.03);
  N(356, 20, 142, 116, ['LOST:', 'left mitten, red', 'FOUND:', 'right mitten, red', '-Talk to each other. F.'], '#f4ecd8', -0.02);
  N(20, 126, 138, 104, ['CHOIR', 'needs an alto.', '#Any alto.'], '#f0d8a0', 0.035);
  N(172, 112, 170, 128, ['DEER CAMP', 'needs a cook', 'No snorers', 'No advice', 'No Larry'], '#efe6d0', -0.03, F.cp);
  N(360, 152, 136, 86, ['Typing 50¢ a page', '60¢ if I have', 'to read it'], '#e8dcc8', 0.045, F.cp);
  N(16, 246, 160, 86, ['SAUNA FOR RENT', 'Saturdays', '-house attached'], '#f2e2b8', -0.02);
  N(190, 256, 152, 80, ['FISH FRY FRI.', 'VFW, five o’clock', '-bring your own chair'], '#dce4d0', 0.02);
  N(356, 254, 142, 82, ['Will trade', 'accordion', 'for quiet'], '#f4e8cc', -0.05);
};
const mat_: Pt = (g, w, h) => {
  g.fillStyle = '#efe8d6';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3c6a88';
  g.lineWidth = 4;
  for (let i = 0; i < w / 14; i++)
    (g.beginPath(), g.arc(7 + i * 14, 4, 7, 0, Math.PI), g.stroke(), g.beginPath(), g.arc(7 + i * 14, h - 4, 7, Math.PI, 0), g.stroke());
  g.fillStyle = '#23405e';
  fit(g, 'Welcome to Marrow', w / 2, h * 0.19, w * 0.8, h * 0.13, F.cap);
  g.fillStyle = '#9cc0cc';
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.53, w * 0.3, h * 0.19, -0.1, 0, 7);
  g.fill();
  g.fillStyle = '#6c9cb0';
  g.beginPath();
  g.ellipse(w * 0.53, h * 0.55, w * 0.17, h * 0.1, -0.1, 0, 7);
  g.fill();
  g.fillStyle = '#23405e';
  fit(g, 'The lake is deep. The coffee is deeper.', w / 2, h * 0.84, w * 0.86, h * 0.075, F.ov, 700);
  g.font = `700 ${h * 0.05}px ${F.ov}`;
  g.fillText('you are here', w * 0.66, h * 0.36);
  grime(g, w, h, 0.3, 9);
};
const plate: Pt = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w, h);
  q.addColorStop(0, '#c8a050');
  q.addColorStop(0.5, '#e4c880');
  q.addColorStop(1, '#a8803a');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#4a3210';
  fit(g, 'THE GOVERNOR', w / 2, h * 0.24, w * 0.8, h * 0.24, F.ov, 800);
  fit(g, 'September 3, 1962', w / 2, h * 0.5, w * 0.8, h * 0.19, F.ov, 700);
  fit(g, 'Put it down to shake a hand. Never came back for either.', w / 2, h * 0.76, w * 0.92, h * 0.17, F.ov, 600);
};
const burn: Pt = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const q = g.createLinearGradient(0, 0, w, 0);
  q.addColorStop(0, 'rgba(60,34,12,.95)');
  q.addColorStop(0.6, 'rgba(30,14,4,1)');
  q.addColorStop(1, 'rgba(12,6,2,1)');
  g.fillStyle = q;
  g.beginPath();
  g.ellipse(w * 0.5, h * 0.5, w * 0.44, h * 0.3, 0, 0, 7);
  g.fill();
};
const window_: Pt = (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.lineJoin = 'round';
  g.strokeStyle = '#1c2c3c';
  g.lineWidth = 7;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `400 ${h * 0.44}px ${F.cap}`;
  for (const [t, y, s] of [
    ['Pasties & pie', 0.32, 0.44],
    ['all day, and some nights', 0.76, 0.22],
  ] as [string, number, number][]) {
    g.font = `400 ${h * s}px ${F.cap}`;
    g.strokeText(t, w / 2, h * y, w * 0.96);
    g.fillStyle = '#f0c860';
    g.fillText(t, w / 2, h * y, w * 0.96);
  }
};
export const heronArt = () =>
  atlas('heron', 2048, () => {
    const it: Record<string, [number, number, Pt]> = {
      photo: [840, 520, photo],
      menu: [940, 420, menu],
      cork: [512, 348, cork],
      paper: [300, 400, paperFront('mon')],
      pie: [320, 210, pieBoard('mon')],
      cal: [250, 360, calendar('mon')],
      mat: [300, 210, mat_],
      window: [760, 180, window_],
      plate: [430, 110, plate],
      burn: [64, 24, burn],
      caption: [
        760,
        74,
        (g, w, h) => {
          g.fillStyle = '#efe4c8';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#2a211a';
          fit(g, 'The Blue Heron, Main Street, June 1950. From the left: A. Lund, H. and L. Aho,', w / 2, h * 0.3, w * 0.95, 21, F.cp, 700);
          fit(
            g,
            'E. Calloway, ______________, O. Brandt, Little Gil’s mother, W. Pelto. Behind the counter: me.',
            w / 2,
            h * 0.7,
            w * 0.95,
            21,
            F.cp,
            700,
          );
        },
      ],
      hurry: [420, 84, card(['If you are in a hurry,', 'so was the last fella.'], { bg: '#f0e6c8', edge: '#23405e' })],
      rest: [190, 90, card(['REST ROOM', '-jiggle it, then lift'], { bg: '#e8dcc0' })],
      staff: [170, 60, card(['STAFF', '-(Fern)'], { bg: '#e8dcc0' })],
      temp: [150, 62, card(['TEMPORARY', '4-2-79'], { bg: '#f2ead2', fg: '#8c2018', tape: true })],
      roof: [120, 54, card(['For the roof'], { bg: '#f4ecd4' })],
      checks: [260, 64, card(['Checks cashed for people', 'I went to school with'], { bg: '#f4ecd4' })],
      phone: [150, 120, card(['3 minutes.', 'Somebody’s mother', 'is waiting.'], { bg: '#f0e6c8' })],
      gum: [110, 70, card(['1¢', '-any color', '-you like'], { bg: '#a8281c', fg: '#f8ecd0' })],
      crib: [240, 130, card(['Nobody touch.', 'We finish Thursday.', '-(it has said Thursday since June)'], { bg: '#f4ecd4' })],
      wrong: [190, 60, card(['the good one', '-is at the upholsterer’s'], { bg: '#f4ecd4', tape: true })],
      urn: [230, 90, card(['Shore crew', '#drinks free', '-F.'], { bg: '#f2e2b0' })],
      toby: [230, 90, card(['Toby eats free', '-(within reason)'], { bg: '#f2e2b0' })],
      stall: [230, 90, card(['Back at the stall.', '-Help yourself, write it down.'], { bg: '#f2e2b0' })],
      brand: [
        330,
        74,
        (g, w, h) => (
          (g.fillStyle = '#8c1c18'),
          g.fillRect(0, 0, w, h),
          (g.fillStyle = '#f8dca0'),
          fit(g, 'Merganser 200', w / 2, h * 0.55, w * 0.9, h * 0.66, F.cap)
        ),
      ],
      strips: [
        320,
        190,
        (g, w, h) => {
          g.fillStyle = '#f0e8d0';
          g.fillRect(0, 0, w, h);
          const r = rng(4);
          for (let c = 0; c < 2; c++)
            for (let i = 0; i < 8; i++) {
              const x = 4 + (c * w) / 2,
                y = 4 + i * ((h - 4) / 8);
              g.fillStyle = '#faf4e2';
              g.fillRect(x, y, w / 2 - 8, h / 8 - 5);
              g.fillStyle = i % 3 ? '#a8281c' : '#23405e';
              g.fillRect(x, y + h / 16 - 3, w / 2 - 8, 2);
              g.fillStyle = '#2a211a';
              g.fillRect(x + 22, y + 3, r.r(70, 110), 3.4);
              g.fillRect(x + 30, y + h / 16 + 3, r.r(50, 90), 3);
              g.font = `800 9px ${F.ov}`;
              g.textAlign = 'left';
              g.textBaseline = 'middle';
              g.fillText('ABCD'[c * 2 + (i >> 2)] + ((i % 4) + 1), x + 3, y + h / 16 - 2);
            }
        },
      ],
      clock: [
        200,
        200,
        (g, w, h) => {
          g.fillStyle = '#f2ead6';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#23405e';
          for (let i = 0; i < 12; i++) {
            g.font = `800 ${i % 3 ? 17 : 25}px ${F.ov}`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(String(i || 12), w / 2 + Math.sin((i * Math.PI) / 6) * w * 0.38, h / 2 - Math.cos((i * Math.PI) / 6) * h * 0.38 + 2);
          }
          fit(g, 'Marrow Dairy', w / 2, h * 0.33, w * 0.42, 15, F.cap);
          g.fillStyle = '#a8281c';
          fit(g, 'drink it while it’s cold', w / 2, h * 0.68, w * 0.44, 9, F.ov, 700);
        },
      ],
      tickets: [
        300,
        110,
        (g, w, h) => {
          const r = rng(9);
          ['2 pasty, no\nketchup, he\nasked', '1 pie\n1 fork\n2 people', 'Toivo.\nThe usual.\nHe knows.', 'soup\n“which one”\nsoup'].forEach(
            (t, i) => {
              const x = i * (w / 4);
              g.fillStyle = i % 2 ? '#dfe8d8' : '#f0ecd8';
              g.fillRect(x + 2, 0, w / 4 - 5, h);
              g.fillStyle = 'rgba(60,90,70,.4)';
              for (let y = 14; y < h; y += 14) g.fillRect(x + 6, y, w / 4 - 13, 1);
              g.fillStyle = '#26303c';
              t.split('\n').forEach((q, k) => fit(g, q, x + w / 8, 24 + k * 21 + r.r(-1, 1), w / 4 - 12, 15, F.mk));
            },
          );
        },
      ],
      label: [160, 60, typed(['FERN’S', '-thimbleberry, 1986'], '#f4ecd8')],
      fish: [
        260,
        76,
        card(['LAKE TROUT, 31 LB, 1961', '-Caught by the cook. With the cook’s hands.'], { bg: '#c8a050', fg: '#3a2610', font: F.ov, wt: 700 }),
      ],
    };
    MUGS.forEach((n, i) => {
      it['mug' + i] = [
        124,
        50,
        (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.fillStyle = '#231a14';
          fit(g, n, w / 2, h * 0.54, w * 0.94, h * 0.86, F.mk);
        },
      ];
    });
    return it;
  });

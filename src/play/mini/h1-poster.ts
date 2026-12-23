// The poster itself: what June and Dez have made, what a week of October does to it, and how it hangs where the player has put it.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, lerp, rng, smooth, PI, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { blob, dot, FONT, layer, line, oval, spline, tape, word, type G, type P2 } from './h1-kit';
/** one strip of tape. `x`, `y` from the middle of the paper, in widths of the paper, along its own edges; `a` in degrees; `len` in widths */
export interface Strip {
  x: number;
  y: number;
  a: number;
  len: number;
  /** 0 = it holds nothing, 1 = it will be there next spring */
  holds: number;
}
/** a poster as somebody left it. Plain numbers, so that it can be saved: `setFlag('hung.heron', state)` */
export interface PosterState {
  /** the middle of the paper, as a fraction of the pane: 0, 0 is its upper left corner */
  x: number;
  y: number;
  /** degrees, clockwise */
  tilt: number;
  strips: Strip[];
  /** the corners that nothing holds: 0 upper left, 1 upper right, 2 lower right, 3 lower left */
  loose: number[];
  /** strips that came to nothing */
  wasted: number;
  /** within a degree and a half */
  straight: boolean;
  /** where the owner wanted it */
  asked: boolean;
  secs: number;
}
/** width divided by height */
export const ASPECT = 0.76;
/** half the height, in widths */
const HH = 0.5 / ASPECT;
/** how much wider and taller than the paper the texture is: tape sticks out */
const ROOM = 1.5;
const TONER = '#1d1a18',
  SHEET = '#ece6d4';

// ---- the photograph. Nobody has a better one: he moves
let shot: HTMLCanvasElement | null = null;
const SW = 584,
  SH = 480;
const grey = (v: number) => `rgb(${v},${v},${Math.round(v * 0.985)})`;
function scene(g: G) {
  /* a kitchen, crooked, by flash */
  g.save();
  g.translate(SW / 2, SH / 2);
  g.rotate(0.085);
  g.translate(-SW / 2, -SH / 2);
  g.fillStyle = grey(142);
  g.fillRect(-80, -80, SW + 160, SH + 160);
  g.fillStyle = grey(118);
  for (let x = -60; x < SW + 80; x += 46) g.fillRect(x, -80, 15, SH + 160);
  /* a door, and a calendar that has been on March for a while */
  g.fillStyle = grey(96);
  g.fillRect(430, -80, 220, SH + 160);
  g.fillStyle = grey(190);
  g.fillRect(418, -80, 14, SH + 160);
  g.fillStyle = grey(70);
  g.beginPath();
  g.arc(468, 300, 12, 0, TAU);
  g.fill();
  g.fillStyle = grey(228);
  g.fillRect(34, 56, 104, 132);
  g.fillStyle = grey(90);
  g.fillRect(34, 56, 104, 52);
  g.fillStyle = grey(110);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) g.fillRect(44 + j * 15, 120 + i * 13, 8, 5);
  g.restore();
  const q = g.createRadialGradient(270, 220, 60, 270, 220, 420);
  q.addColorStop(0, 'rgba(255,255,255,.3)');
  q.addColorStop(0.5, 'rgba(255,255,255,0)');
  q.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = q;
  g.fillRect(0, 0, SW, SH);
}
const HEAD: P2[] = [
  [-70, -50],
  [-75, 0],
  [-70, 44],
  [-44, 84],
  [-2, 100],
  [42, 92],
  [80, 66],
  [92, 34],
  [78, 2],
  [72, -50],
  [30, -78],
  [-30, -78],
];
const DOME: P2[] = [
  [-84, -44],
  [-94, -92],
  [-78, -134],
  [-30, -156],
  [28, -148],
  [70, -116],
  [86, -70],
  [84, -40],
];
const BRIM: P2[] = [
  [-92, -30],
  [-98, -56],
  [-50, -72],
  [10, -74],
  [66, -66],
  [96, -54],
  [94, -24],
  [40, -40],
  [-30, -44],
];
function boy(g: G) {
  const ink = TONER;
  const place = (f: () => void, dx = 0, dy = 0) => {
    g.save();
    g.translate(252 + dx, 236 + dy);
    g.rotate(-0.16);
    g.scale(1.28, 1.28);
    f();
    g.restore();
  };
  /* what the flash threw on the wall behind him */
  place(
    () => {
      g.fillStyle = 'rgba(20,18,17,.62)';
      blob(g, HEAD);
      g.fill();
      blob(g, DOME);
      g.fill();
    },
    34,
    18,
  );
  /* the sweater, and the crest that everybody in town knows */
  blob(g, [
    [18, SH + 40],
    [52, 430],
    [120, 392],
    [210, 366],
    [310, 362],
    [400, 384],
    [468, 420],
    [510, SH + 40],
  ]);
  g.fillStyle = grey(226);
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = grey(72);
  for (const [a, b] of [
    [60, 1],
    [452, -1],
  ])
    for (let i = 0; i < 2; i++) {
      g.save();
      g.translate(a, 420);
      g.rotate(b * 0.36);
      g.fillRect(-46 + i * 34 * b, -90, 18, 260);
      g.restore();
    }
  g.font = `400 128px ${FONT.cap}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = grey(48);
  g.fillText('M', 262, 470);
  g.restore();
  line(
    g,
    [
      [18, SH + 40],
      [52, 430],
      [120, 392],
      [210, 366],
      [310, 362],
      [400, 384],
      [468, 420],
      [510, SH + 40],
    ],
    6,
    ink,
  );
  blob(g, [
    [190, 330],
    [178, 384],
    [214, 408],
    [268, 412],
    [326, 398],
    [348, 376],
    [336, 326],
  ]);
  g.fillStyle = grey(70);
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = ink;
  g.stroke();
  place(() => {
    /* ears: one out in the open, one bent by the hat */
    // prettier-ignore
    for (const e of [[[-70, -26], [-96, -40], [-108, -14], [-96, 16], [-70, 20]], [[74, -34], [100, -34], [104, -10], [90, 6], [76, 4]]] as P2[][]) {
      blob(g, e);
      g.fillStyle = grey(206);
      g.fill();
      g.lineWidth = 4.4;
      g.strokeStyle = ink;
      g.stroke();
    }
    // prettier-ignore
    line(g, [[-88, -24], [-98, -8], [-88, 6]], 3, grey(90));
    /* the face. The flash has eaten most of it */
    blob(g, HEAD);
    g.fillStyle = grey(224);
    g.fill();
    g.save();
    g.clip();
    let q = g.createRadialGradient(-14, 6, 8, -8, 10, 112);
    q.addColorStop(0, 'rgba(255,255,255,.95)');
    q.addColorStop(0.5, 'rgba(255,255,255,.3)');
    q.addColorStop(1, 'rgba(40,36,34,.42)');
    g.fillStyle = q;
    g.fillRect(-130, -160, 260, 290);
    /* a cheek with a great deal of pasty in it */
    q = g.createRadialGradient(60, 40, 4, 58, 44, 38);
    q.addColorStop(0, 'rgba(255,255,255,.9)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(16, 0, 90, 90);
    g.restore();
    blob(g, HEAD);
    g.lineWidth = 5;
    g.strokeStyle = ink;
    g.stroke();
    // prettier-ignore
    line(g, [[38, 74], [58, 80], [78, 64]], 3, grey(110));
    // prettier-ignore
    line(g, [[33, 26], [38, 44], [33, 62]], 3.2, grey(96));
    /* freckles */
    const r = rng(14);
    for (let i = 0; i < 17; i++) {
      const s = i % 2 ? 1 : -1;
      dot(g, s * r.r(14, 52) + (s > 0 ? 8 : -4), r.r(16, 42), r.r(1.4, 2.5), grey(120));
    }
    /* one eye is shut. The other is on its way */
    // prettier-ignore
    line(g, [[-50, 0], [-36, 8], [-18, 3]], 6, ink);
    // prettier-ignore
    for (const [a, b, c, d] of [[-47, 5, -53, 12], [-37, 10, -39, 18], [-26, 8, -23, 15]]) line(g, [[a, b], [c, d]], 3, ink, false);
    // prettier-ignore
    line(g, [[-50, -9], [-36, -10], [-18, -8]], 2.6, grey(130));
    g.save();
    g.beginPath();
    g.ellipse(35, 0, 19, 13, -0.06, 0, TAU);
    g.fillStyle = '#fff';
    g.fill();
    g.clip();
    dot(g, 41, -9, 10, grey(60));
    g.fillStyle = grey(196);
    g.beginPath();
    g.ellipse(35, -12, 26, 14, 0.1, 0, TAU);
    g.fill();
    g.restore();
    // prettier-ignore
    line(g, [[15, 2], [28, 1], [44, 2], [55, 5]], 5.4, ink);
    // prettier-ignore
    line(g, [[17, 7], [34, 14], [53, 7]], 2.6, grey(90));
    // prettier-ignore
    line(g, [[17, -20], [36, -31], [58, -24]], 7.5, grey(80));
    /* a nose, and a mouth that was in the middle of a sentence */
    // prettier-ignore
    line(g, [[-4, 20], [-9, 31], [2, 36], [12, 31]], 3.6, grey(70));
    // prettier-ignore
    blob(g, [[-34, 56], [-14, 50], [12, 53], [34, 47], [38, 58], [18, 74], [-12, 77], [-32, 69]]);
    g.fillStyle = grey(34);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#fff';
    g.fillRect(-20, 45, 14, 17);
    g.fillRect(-3, 45, 14, 16);
    oval(g, 2, 80, 24, 12, grey(150));
    g.restore();
    // prettier-ignore
    blob(g, [[-34, 56], [-14, 50], [12, 53], [34, 47], [38, 58], [18, 74], [-12, 77], [-32, 69]]);
    g.lineWidth = 4;
    g.strokeStyle = ink;
    g.stroke();
    for (const [a, b, c] of [
      [40, 78, 2.6],
      [28, 88, 2],
      [-20, 90, 2.2],
    ])
      dot(g, a, b, c, ink);
    /* hair that has been slept on, under a hat that has not been put on by him */
    g.fillStyle = grey(74);
    g.strokeStyle = ink;
    g.lineWidth = 3.4;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-86, -50);
    // prettier-ignore
    for (const [a, b] of [[-90, -6], [-76, -26], [-72, 8], [-62, -24], [-50, -12], [-42, -30], [-24, -16], [-16, -34], [2, -20], [10, -38], [34, -30], [44, -46], [66, -30], [70, -46], [86, -14], [92, -52]]) g.lineTo(a, b);
    g.closePath();
    g.fill();
    g.stroke();
    blob(g, DOME);
    g.fillStyle = grey(66);
    g.fill();
    g.save();
    g.clip();
    for (const y of [0, 34]) {
      // prettier-ignore
      line(g, [[-104, -84 - y], [-50, -102 - y], [16, -106 - y], [96, -84 - y]], 13, grey(222));
    }
    for (let i = -6; i < 8; i++) {
      // prettier-ignore
      line(g, [[i * 15, -30], [i * 13 - 4, -170]], 1.8, 'rgba(0,0,0,.4)', false);
    }
    g.restore();
    blob(g, DOME);
    g.lineWidth = 5;
    g.strokeStyle = ink;
    g.stroke();
    blob(g, BRIM);
    g.fillStyle = grey(232);
    g.fill();
    g.save();
    g.clip();
    for (let i = -8; i < 9; i++) {
      // prettier-ignore
      line(g, [[i * 12, -84], [i * 12 + 3, -14]], 2.4, grey(150), false);
    }
    g.restore();
    blob(g, BRIM);
    g.stroke();
    /* one tuft has got out at the top */
    // prettier-ignore
    for (const [a, b] of [[-46, -186], [-34, -192], [-22, -184]]) line(g, [[-32, -152], [a, b]], 7, grey(70));
  });
}
/** somebody's thumb. It is the sharpest thing that is out of focus */
function thumb(g: G) {
  for (let i = 0; i < 9; i++) {
    const k = 1 - i * 0.034;
    g.save();
    g.translate(566, 26);
    g.rotate(0.62);
    g.scale(k, k);
    g.beginPath();
    spline(
      g,
      [
        [-190, 70],
        [-206, 10],
        [-180, -52],
        [-90, -92],
        [80, -96],
        [120, 0],
        [80, 128],
        [-90, 122],
      ],
      true,
    );
    g.fillStyle = `rgba(${176 + i * 5},${174 + i * 5},${170 + i * 5},${i < 8 ? 0.3 : 0.8})`;
    g.fill();
    g.restore();
  }
  g.save();
  g.translate(566, 26);
  g.rotate(0.62);
  for (let i = 0; i < 5; i++) oval(g, -146, 4, 46 - i * 4, 42 - i * 4, 'rgba(255,255,255,.16)');
  for (let i = 0; i < 3; i++) oval(g, -60 + i * 16, 14, 6, 62, 'rgba(60,56,54,.09)');
  g.restore();
}
/** the photograph after two machines have had a go at it: real dots, no grays */
function snapshot() {
  if (shot) return shot;
  const [cv, g] = canvas(SW, SH);
  scene(g);
  boy(g);
  thumb(g);
  const im = g.getImageData(0, 0, SW, SH),
    d = im.data,
    c = Math.cos(0.72),
    s = Math.sin(0.72),
    P = 6.2,
    T = [29, 26, 24],
    S = [238, 232, 216],
    r = rng(5);
  for (let y = 0; y < SH; y++)
    for (let x = 0; x < SW; x++) {
      const i = (y * SW + x) * 4,
        l = clamp((d[i] / 255 - 0.5) * 1.34 + 0.53),
        a = 0.5 + 0.25 * (Math.cos((TAU * (x * c + y * s)) / P) + Math.cos((TAU * (y * c - x * s)) / P)),
        /* mostly dots, and a little of what is underneath, or the small lines are lost */
        v = lerp(smooth(-0.13, 0.13, l - lerp(0.1, 0.93, a)), l, 0.34),
        n = r() < 0.004 ? r.r(-0.5, 0.5) : 0;
      for (let k = 0; k < 3; k++) d[i + k] = lerp(T[k], S[k], clamp(v + n));
    }
  g.putImageData(im, 0, 0);
  return (shot = cv);
}
/** the photograph alone, filling w by h: for the front page of Tuesday, `current(g, w, h, 'tue', tobyPhoto)` */
export function tobyPhoto(g: G, w: number, h: number) {
  const p = snapshot(),
    k = Math.max(w / SW, h / SH),
    a = w / k,
    b = h / k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(p, (SW - a) / 2, (SH - b) * 0.4, a, b, 0, 0, w, h);
}

// ---- the sheet
/** the poster as it comes out of the copying machine at the drugstore. Letters stay readable down to a width of about 150 */
export function posterArt(g: G, w: number, h: number) {
  const k = w / 380,
    r = rng(86);
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.scale(k, h / 500);
  g.fillStyle = SHEET;
  g.fillRect(0, 0, 380, 500);
  /* the lid of the copier was not quite closed */
  let q = g.createLinearGradient(0, 0, 26, 0);
  q.addColorStop(0, 'rgba(40,36,34,.42)');
  q.addColorStop(0.35, 'rgba(40,36,34,.12)');
  q.addColorStop(1, 'rgba(40,36,34,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 26, 500);
  q = g.createLinearGradient(0, 500, 0, 486);
  q.addColorStop(0, 'rgba(40,36,34,.3)');
  q.addColorStop(1, 'rgba(40,36,34,0)');
  g.fillStyle = q;
  g.fillRect(0, 486, 380, 14);
  /* June has run out of room. She did not start again */
  g.fillStyle = TONER;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `400 92px ${FONT.pen}`;
  const T = 'MISSING',
    K = [1.12, 1.1, 1.06, 1.0, 0.92, 0.8, 0.62],
    W = [...T].map((c, i) => g.measureText(c).width * K[i]),
    sum = W.reduce((a, b) => a + b, 0),
    f = 334 / sum;
  let x = 21;
  [...T].forEach((c, i) => {
    g.save();
    g.translate(x, 86 + [0, 2, -1, 1, 0, 2, 5][i]);
    g.rotate([-0.02, 0.01, 0.015, -0.02, 0, 0.02, 0.03][i]);
    g.scale(K[i] * f, 1);
    g.fillText(c, 0, 0);
    g.restore();
    x += W[i] * f;
  });
  // prettier-ignore
  line(g, [[24, 101], [150, 99.5], [282, 102], [358, 98]], 4.4, TONER);
  /* the photograph, pasted on. You can see the edge of it */
  g.save();
  g.translate(190, 221);
  g.rotate(-0.013);
  g.imageSmoothingQuality = 'high';
  g.drawImage(snapshot(), -140, -106, 280, 214);
  g.lineWidth = 1.6;
  g.strokeStyle = 'rgba(29,26,24,.75)';
  g.strokeRect(-140, -106, 280, 214);
  // prettier-ignore
  line(g, [[-138, 111], [40, 112], [141, 111], [143, 20]], 2.2, 'rgba(29,26,24,.3)', false);
  g.restore();
  g.fillStyle = TONER;
  g.save();
  g.translate(190, 357);
  g.rotate(-0.012);
  word(g, 'Toby Maki, 9', 0, 0, 330, 45, FONT.pen);
  g.restore();
  /* typed at the station, cut out, and glued on */
  const strip = (t: string, y: number, rot: number, px: number, font: string, wt: number) => {
    g.save();
    g.translate(190, y);
    g.rotate(rot);
    g.font = `${wt} ${px}px ${font}`;
    const L = Math.min(344, g.measureText(t).width);
    // prettier-ignore
    line(g, [[-L / 2 - 9, 13], [L / 2 + 8, 14], [L / 2 + 9, -9]], 1.3, 'rgba(29,26,24,.34)', false);
    word(g, t, 0, 0, 344, px, font, wt);
    g.restore();
  };
  strip('Hockey sweater, no. 14', 402, 0.008, 23.5, FONT.type, 700);
  g.save();
  g.translate(190, 432);
  g.rotate(-0.016);
  word(g, "Small for nine. Don't tell him.", 0, 0, 338, 22, FONT.pen);
  g.restore();
  strip('Call Marrow Police  555-0114', 466, -0.004, 24, FONT.ov, 800);
  /* the glass of the copier had a hair on it, and somebody's lunch */
  for (let i = 0; i < 170; i++) dot(g, r() * 380, r() * 500, r.r(0.3, 1.1), `rgba(29,26,24,${r.r(0.15, 0.7)})`);
  // prettier-ignore
  line(g, [[318, 0], [318.6, 160], [317.8, 330], [318.4, 500]], 0.7, 'rgba(29,26,24,.22)');
  // prettier-ignore
  line(g, [[52, 446], [60, 440], [74, 443], [80, 452]], 0.9, 'rgba(29,26,24,.5)');
  g.restore();
}
/** what October does to a sheet of paper behind nothing: 0 = new, 1 = a night, 2 = rain, 3 = rain, and sun after it */
function weather(g: G, w: number, h: number, day: number, seed = 1) {
  if (day <= 0) return;
  const r = rng(seed * 97 + 11),
    a = clamp(day / 3);
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  g.fillStyle = `rgba(214,176,104,${0.2 * a})`;
  g.fillRect(0, 0, w, h);
  /* wet paper dries in waves */
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5 + r.r(-0.25, 0.25)) / n) * w,
      b = w * r.r(0.05, 0.1),
      q = g.createLinearGradient(x - b, 0, x + b, 0),
      k = a * r.r(0.12, 0.26);
    q.addColorStop(0, 'rgba(60,44,24,0)');
    q.addColorStop(0.42, `rgba(60,44,24,${k})`);
    q.addColorStop(0.58, `rgba(255,252,240,${k * 1.3})`);
    q.addColorStop(1, 'rgba(255,252,240,0)');
    g.save();
    g.transform(1, r.r(-0.02, 0.02), r.r(-0.09, 0.09), 1, 0, 0);
    g.fillStyle = q;
    g.fillRect(x - b, -h * 0.1, b * 2, h * 1.2);
    g.restore();
  }
  if (day >= 2) {
    /* the edge that the water got to, and the marks of single drops */
    for (let j = 0; j < 2; j++) {
      const p: P2[] = [];
      for (let i = 0; i <= 8; i++) p.push([(i / 8) * w, h * (0.86 - j * 0.09 + 0.05 * Math.sin(i * 1.7 + j * 2 + seed)) + r.r(-5, 5)]);
      line(g, p, w * 0.007, `rgba(120,84,40,${0.34 * a})`);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.closePath();
      g.fillStyle = `rgba(150,110,60,${0.09 * a})`;
      g.fill();
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * w,
        y = r() * h,
        R = w * r.r(0.012, 0.03);
      oval(g, x, y, R, R * 1.1, `rgba(120,92,50,${0.12 * a})`);
      g.beginPath();
      g.arc(x, y, R, 0, TAU);
      g.lineWidth = w * 0.004;
      g.strokeStyle = `rgba(110,78,38,${0.3 * a})`;
      g.stroke();
    }
  }
  g.restore();
}
const sheets = new Map<string, HTMLCanvasElement>();
/** the sheet as a picture, ready to be drawn many times */
export function sheet(w: number, day = 0, seed = 1, art: (g: G, w: number, h: number) => void = posterArt) {
  const W = Math.round(w),
    H = Math.round(w / ASPECT),
    key = `${W} ${day} ${day ? seed : 0}`;
  let c = art === posterArt ? sheets.get(key) : undefined;
  if (!c) {
    c = layer(
      W,
      H,
      (g) => {
        art(g, W, H);
        weather(g, W, H, day, seed);
      },
      1.6,
    );
    if (art === posterArt) {
      if (sheets.size > 7) sheets.delete(sheets.keys().next().value!);
      sheets.set(key, c);
    }
  }
  return c;
}

// ---- the sheet on the glass
export interface HangO {
  /** how far each corner has come away: 0 = flat, 1 = folded over */
  curl?: number[];
  /** 0 to 3 */
  day?: number;
  seed?: number;
  /** another picture than ours */
  art?: (g: G, w: number, h: number) => void;
  /** the paper is not on the glass: its shadow falls further away */
  lift?: number;
  /** false: without its strips */
  tape?: boolean;
}
const CORNER: P2[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
/** how well each corner is held, 0 to 1 */
export const grip = (strips: Strip[]) =>
  CORNER.map(([a, b]) =>
    clamp(strips.reduce((s, t) => s + t.holds * smooth(0.46, 0.2, Math.hypot(t.x - a * 0.5 + a * 0.02, t.y - b * HH + b * 0.02)), 0)),
  );
/** a poster on a pane: `W` is the width of the paper in units of the canvas; the origin is its middle; it is not turned (you do that with `tilt`) */
export function drawPoster(g: G, st: Pick<PosterState, 'strips'>, W: number, o: HangO = {}) {
  const H = W / ASPECT,
    w = W / 2,
    h = H / 2,
    day = o.day ?? 0,
    k = grip(st.strips),
    c = CORNER.map((_, i) => clamp(o.curl?.[i] ?? (1 - k[i]) * (0.4 + 0.14 * day))),
    /* how much of each corner is folded, in both directions */
    f = c.map((q) => (q < 0.03 ? 0 : W * (0.06 + 0.3 * q)));
  const path = () => {
    g.beginPath();
    g.moveTo(-w + f[0], -h);
    g.lineTo(w - f[1], -h);
    g.lineTo(w, -h + f[1]);
    g.lineTo(w, h - f[2]);
    g.lineTo(w - f[2], h);
    g.lineTo(-w + f[3], h);
    g.lineTo(-w, h - f[3]);
    g.lineTo(-w, -h + f[0]);
    g.closePath();
  };
  g.save();
  const L = o.lift ?? 0;
  g.save();
  g.shadowColor = `rgba(10,14,18,${0.5 - 0.14 * L})`;
  g.shadowBlur = 7 + 24 * L;
  g.shadowOffsetX = 3 + 9 * L;
  g.shadowOffsetY = 5 + 16 * L;
  path();
  g.fillStyle = SHEET;
  g.fill();
  g.restore();
  g.save();
  path();
  g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet(W, day, o.seed, o.art), -w, -h, W, H);
  /* light on a sheet that is not quite flat */
  c.forEach((q, i) => {
    if (q < 0.03) return;
    const [a, b] = CORNER[i],
      x = a * w,
      y = b * h,
      s = g.createRadialGradient(x, y, f[i] * 0.7, x, y, f[i] * 2.3);
    s.addColorStop(0, `rgba(30,22,14,${0.42 * q})`);
    s.addColorStop(0.45, `rgba(30,22,14,${0.1 * q})`);
    s.addColorStop(0.7, `rgba(255,255,255,${0.14 * q})`);
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(-w, -h, W, H);
  });
  g.restore();
  /* the corners that have come over: their back is blank, with the picture showing through */
  c.forEach((q, i) => {
    if (q < 0.03) return;
    const [a, b] = CORNER[i],
      x = a * w,
      y = b * h,
      d = f[i],
      t = 0.62 + 0.46 * q,
      A: P2 = [x - a * d, y],
      B: P2 = [x, y - b * d],
      C: P2 = [x - a * d * t, y - b * d * t];
    g.save();
    g.shadowColor = 'rgba(16,12,8,.45)';
    g.shadowBlur = 5 + 7 * q;
    g.shadowOffsetX = -a * 2;
    g.shadowOffsetY = 3;
    g.beginPath();
    g.moveTo(...A);
    g.quadraticCurveTo(lerp(A[0], C[0], 0.55) - a * d * 0.04, lerp(A[1], C[1], 0.55), ...C);
    g.quadraticCurveTo(lerp(B[0], C[0], 0.55), lerp(B[1], C[1], 0.55) - b * d * 0.04, ...B);
    g.closePath();
    const s = g.createLinearGradient(x - (a * d) / 2, y - (b * d) / 2, ...C);
    s.addColorStop(0, '#a99f88');
    s.addColorStop(0.22, '#fbf7ea');
    s.addColorStop(0.6, '#ded6c1');
    s.addColorStop(1, '#cbc1a9');
    g.fillStyle = s;
    g.fill();
    g.restore();
    g.lineWidth = Math.max(1, W * 0.004);
    g.strokeStyle = 'rgba(70,58,40,.45)';
    g.beginPath();
    g.moveTo(...A);
    g.lineTo(...C);
    g.lineTo(...B);
    g.stroke();
  });
  path();
  g.lineWidth = Math.max(0.8, W * 0.003);
  g.strokeStyle = 'rgba(70,58,40,.35)';
  g.stroke();
  if (o.tape !== false) st.strips.forEach((t, i) => stick(g, t, W, i));
  g.restore();
}
/** one strip, in the frame of the paper */
export function stick(g: G, t: Strip, W: number, seed = 0) {
  tape(g, t.x * W, t.y * W, t.len * W, W * 0.088, (t.a * PI) / 180, seed + 3, { a: 0.5 });
}
/** what stays on the glass when somebody has taken it down: the strips, each with the corner that it would not give back */
export function remains(g: G, st: Pick<PosterState, 'strips'>, W: number, seed = 1) {
  const r = rng(seed * 31 + 3);
  st.strips.forEach((t, i) => {
    if (t.holds < 0.15) return;
    const [a, b] = CORNER.reduce((p, c) => (Math.hypot(t.x - c[0] * 0.5, t.y - c[1] * HH) < Math.hypot(t.x - p[0] * 0.5, t.y - p[1] * HH) ? c : p)),
      far = Math.hypot(t.x - a * 0.5, t.y - b * HH) > 0.2,
      /* the middle of the scrap: the corner itself, or the place at the edge where the strip was */
      x = (far ? clamp(t.x, -0.47, 0.47) : a * 0.5) * W,
      y = (far ? clamp(t.y, 0.03 - HH, HH - 0.03) : b * HH) * W,
      p: P2[] = [[x, y]],
      n = 5,
      u = W * r.r(0.09, 0.15),
      v = W * r.r(0.08, 0.13);
    for (let k = 0; k <= n; k++) {
      const q = k / n,
        z = k && k < n ? r.r(0.62, 1.05) : 1;
      p.push([x - a * u * (1 - q) * z, y - b * v * q * z]);
    }
    g.save();
    g.shadowColor = 'rgba(10,14,18,.4)';
    g.shadowBlur = 3;
    g.shadowOffsetY = 1.5;
    g.beginPath();
    p.forEach((c, k) => (k ? g.lineTo(...c) : g.moveTo(...c)));
    g.closePath();
    g.fillStyle = SHEET;
    g.fill();
    g.restore();
    /* where it tore, the paper is whiter */
    line(g, p.slice(1), Math.max(1, W * 0.007), '#fffdf4', false);
    stick(g, t, W, i);
  });
}
/** what is left of a poster after some days: one strip has let go, and the corners show it */
function later(st: PosterState, day: number): PosterState {
  if (day < 3 || st.strips.length < 3) return st;
  const w = st.strips.reduce((a, b) => (b.holds < a.holds ? b : a));
  return { ...st, strips: st.strips.map((t) => (t === w ? { ...t, a: t.a + 24, y: t.y + 0.03, holds: 0 } : t)) };
}
/** the poster with its tape, as it hangs there, on a transparent ground that is 1.5 times as wide and as high as the paper */
export function posterTex(st: PosterState, o: { day?: number; seed?: number; w?: number; gone?: boolean } = {}) {
  const W = o.w ?? 300,
    q = later(st, o.day ?? 0),
    [cv, g] = canvas(Math.round(W * ROOM), Math.round((W / ASPECT) * ROOM));
  g.translate(cv.width / 2, cv.height / 2);
  if (o.gone) remains(g, q, W, o.seed);
  else drawPoster(g, q, W, { day: o.day, seed: o.seed });
  return canvasTex(cv);
}
const paperMat = (t: THREE.Texture) => mat(null, { map: t, rough: 0.92, transparent: true, decal: true, vc: false, key: 'h1poster' + t.uuid });
/** a poster that hangs somewhere. `take()`: it comes down, and only the tape and the torn corners stay */
export type Hung = THREE.Group & { take(): void; gone: boolean };
/** a poster for a wall or a window: it looks along +z, and hangs as crooked as it was left. `w` = width of the paper in metres */
export function posterMesh(st: PosterState, o: { day?: number; seed?: number; w?: number; gone?: boolean } = {}) {
  const w = o.w ?? 0.28,
    tex = (gone?: boolean) => posterTex(st, { day: o.day, seed: o.seed, gone }),
    m = new THREE.Mesh(new THREE.PlaneGeometry(w * ROOM, (w / ASPECT) * ROOM), paperMat(tex(o.gone))),
    g = Object.assign(new THREE.Group(), {
      gone: !!o.gone,
      take() {
        if (g.gone) return;
        g.gone = true;
        m.material = paperMat(tex(true));
      },
    }) as Hung;
  m.rotation.z = (-st.tilt * PI) / 180;
  m.receiveShadow = true;
  g.add(m);
  return g;
}
/**
 * Hang it up. `at` is the middle of the pane, `yaw` the way the pane looks (as for marks), `pane` its width and height in metres:
 * the poster goes to the place in it where the player has put it. Without `pane` it hangs exactly at `at`.
 */
export function hangPoster(
  w: World,
  at: THREE.Vector3 | number[],
  yaw: number,
  st: PosterState,
  o: { day?: number; seed?: number; w?: number; pane?: [number, number]; out?: number; gone?: boolean } = {},
) {
  const p = at instanceof THREE.Vector3 ? at : V(at[0], at[1], at[2]),
    g = posterMesh(st, o),
    [a, b] = o.pane ?? [0, 0],
    x = (st.x - 0.5) * a,
    y = (0.5 - st.y) * b,
    d = o.out ?? 0.012;
  g.position.set(p.x + Math.cos(yaw) * x + Math.sin(yaw) * d, p.y + y, p.z - Math.sin(yaw) * x + Math.cos(yaw) * d);
  g.rotation.y = yaw;
  w.scene.add(g);
  return g;
}
/** a poster that somebody else has put up: for the windows that the player has not done himself */
export function somePoster(seed = 1): PosterState {
  const r = rng(seed * 53 + 5),
    tilt = r.r(-5, 5),
    strips = CORNER.map(([a, b]): Strip => {
      const len = r.r(0.24, 0.42);
      return { x: a * r.r(0.44, 0.49), y: b * (HH - r.r(0.015, 0.06)), a: (a * b > 0 ? -45 : 45) + r.r(-16, 16), len, holds: r.r(0.55, 1) };
    });
  return {
    x: 0.5 + r.r(-0.12, 0.12),
    y: 0.44 + r.r(-0.08, 0.08),
    tilt,
    strips,
    loose: [],
    wasted: 0,
    straight: Math.abs(tilt) < 1.5,
    asked: true,
    secs: 0,
  };
}

// Five people saw a light. The county map on the hood of a car, a pin for each of them, a string from where they stood, and a wind that would like to have the map.
import { Mini } from '../../story/mini';
import { E } from '../../core/engine';
import { clamp, damp, lerp, rng, smooth, PI, TAU } from '../../core/util';
import { A } from '../../core/audio';
import { flag } from '../state';
import { pinchHand, SLEEVE } from './h1-hands';
import {
  blob,
  box,
  dot,
  FONT,
  Hand,
  haze,
  helpFor,
  layer,
  line,
  lines,
  oval,
  paper,
  pen,
  play,
  room,
  SKIN,
  snd,
  spline,
  word,
  type G,
  type P2,
} from './h1-kit';
export interface Witness {
  who: string;
  /** where they stood, as she writes it down */
  at: string;
  /** what they said: this is where the pin goes, so it has to name something that is on the map */
  said: string;
  /** what she writes under it once the pin is in */
  then?: string;
  /** on the map, 900 by 620: where they stood, and where the light was */
  from: P2;
  to: P2;
  /** how far off a pin may be (46) */
  r?: number;
  /** what she sketches there: a porch, a lamp on a crooked hook, a back door, a ticket booth, a bare bulb, or a lamp with nothing under it */
  sketch?: 'porch' | 'hook' | 'door' | 'booth' | 'bulb' | 'none';
  /** for somebody who does not find it */
  hint?: string;
}
export interface PinsO {
  people?: Witness[];
  /** the wind comes when so many pins are in (2). -1 = it stays calm */
  wind?: number;
  /** what somebody once drew on the back of the map (a frog). false = nothing */
  back?: boolean;
  /** she begins to read about number i */
  onNote?: (i: number, w: Witness) => void;
  /** a pin is where they said; `first` = at the first try */
  onPin?: (i: number, w: Witness, first: boolean) => void;
  /** a pin that fell over again, and what it was near */
  onWrong?: (i: number, near: string, tries: number) => void;
  onWind?: () => void;
  /** the corner has turned over far enough to see the back */
  onBack?: () => void;
  onHeld?: () => void;
  /** all the strings are up */
  onLines?: () => void;
}
export interface PinsR {
  /** pins that were right at once, and tries that were not */
  right: number;
  wrong: number;
  /** seconds until something stood on the corner */
  held: number;
  secs: number;
}
/**
 * Everybody who told the Chief about a light on Tuesday, by the name the townsfolk have (`flag('saw.toivo')` and so on). They say it here as they said
 * it on the shore, and everything they saw is somewhere no light could be
 */
export const WITNESS: Record<string, Witness> = {
  toivo: {
    who: 'Toivo',
    at: 'the pier, on his way home',
    said: "My mother's light, over the back step. Just past the second buoy.",
    then: 'That step is under the lake.',
    from: [420, 300],
    to: [486, 398],
    sketch: 'porch',
    hint: 'The second buoy is off the end of the pier.',
  },
  lempi: {
    who: 'Lempi Aho',
    at: 'her kitchen window',
    said: 'The one at the old house, in Old Marrow. Helmi left it on.',
    then: 'Helmi says Lempi did.',
    from: [640, 236],
    to: [330, 500],
    r: 74,
    sketch: 'hook',
    hint: 'Old Marrow is the part of the lake that has streets in it.',
  },
  helmi: {
    who: 'Helmi Aho',
    at: 'her kitchen window',
    said: 'The one at the old house, in Old Marrow. Lempi left it on.',
    then: 'Lempi says Helmi did.',
    from: [640, 236],
    to: [330, 500],
    r: 74,
    sketch: 'hook',
    hint: 'Old Marrow is the part of the lake that has streets in it.',
  },
  fern: {
    who: 'Fern',
    at: 'the Blue Heron',
    said: 'Over my back door. I never leave that on.',
    then: 'She went to turn it off. It was off.',
    from: [508, 178],
    to: [508, 140],
    r: 50,
    sketch: 'door',
    hint: 'The Blue Heron is on Main Street. The back door is behind it.',
  },
  wally: {
    who: 'Wally Pelto',
    at: 'in his car, by the pier',
    said: 'My box office, out at the drive-in. Lit up.',
    then: 'He drove all the way out there. It was dark.',
    from: [470, 254],
    to: [820, 112],
    r: 58,
    sketch: 'booth',
    hint: 'The drive-in is where Main Street ends, on the right.',
  },
  otto: {
    who: 'Otto Brandt',
    at: 'his front gate',
    said: 'On the dam. Forty watts. Nobody pays for that one.',
    then: 'Called the dam. No such light.',
    from: [776, 244],
    to: [70, 404],
    r: 70,
    sketch: 'bulb',
    hint: 'The dam is the long wall on the left.',
  },
  posy: {
    who: 'Posy Dunn, 6',
    at: 'the swings',
    said: "The low one, where the old road goes in. It didn't have any moths.",
    from: [300, 236],
    to: [566, 300],
    r: 50,
    sketch: 'none',
    hint: 'Follow Old Road 9 down to the water.',
  },
};
/** the five for her map, Posy last. Of the two sisters it is the one who has told her */
export const witnesses = () => ['toivo', flag('saw.helmi') && !flag('saw.lempi') ? 'helmi' : 'lempi', 'fern', 'wally', 'posy'].map((k) => WITNESS[k]);
/** what there is on the map, for a pin that is somewhere else */
const PLACES: [string, number, number][] = [
  ['the dam', 60, 404],
  ['the pier', 420, 280],
  ['the first buoy', 446, 340],
  ['the second buoy', 474, 386],
  ['the third buoy', 512, 432],
  ['Old Marrow', 330, 500],
  ['the station', 196, 142],
  ['the town hall', 650, 142],
  ['the Heron', 508, 150],
  ['the drive-in', 820, 112],
  ['the swings', 300, 230],
  ['the old road', 562, 260],
  ['the open water', 740, 460],
];
const COLORS = ['#c8372a', '#e0a02c', '#3d7a5e', '#3f6fa8', '#f2ead6'],
  PENCIL = '#4a4642';
/** the county road map, 900 by 620, printed in four colours and folded too often. `L` = size of its lettering */
export function countyMap(g: G, L = 20) {
  const W = 900,
    H = 620,
    r = rng(14);
  paper(g, 0, 0, W, H, 9, '#f0e7cd');
  /* land: woods and a few hills */
  // prettier-ignore
  const shore: P2[] = [[-20, 306], [90, 292], [190, 268], [300, 276], [400, 264], [520, 276], [640, 264], [760, 286], [860, 296], [920, 306]];
  const lake = () => {
    g.beginPath();
    spline(g, shore);
    g.lineTo(W + 20, H + 20);
    g.lineTo(-20, H + 20);
    g.closePath();
  };
  g.fillStyle = '#dfe3b9';
  for (const [x, y, a, b] of [
    [90, 60, 150, 70],
    [420, 40, 170, 54],
    [760, 70, 190, 80],
    [860, 200, 90, 60],
    [40, 210, 80, 50],
  ]) {
    // prettier-ignore
    blob(g, Array.from({ length: 11 }, (_, i): P2 => [x + Math.cos((i / 11) * TAU) * a * r.r(0.75, 1.1), y + Math.sin((i / 11) * TAU) * b * r.r(0.75, 1.1)]));
    g.fill();
  }
  for (let i = 0; i < 90; i++) {
    const x = r() * W,
      y = r() * 232;
    if (Math.abs(y - 160) < 26 || Math.abs(y - 222) < 22 || (x > 520 && x < 610) || (x > 762 && y > 84 && y < 160)) continue;
    // prettier-ignore
    line(g, [[x, y], [x, y - 7]], 1.4, 'rgba(70,100,60,.5)', false);
    g.fillStyle = 'rgba(70,110,70,.45)';
    g.beginPath();
    g.moveTo(x - 5, y - 4);
    g.lineTo(x + 5, y - 4);
    g.lineTo(x, y - 15);
    g.fill();
  }
  for (const [x, y, n] of [
    [250, 60, 4],
    [690, 54, 5],
  ]) {
    for (let k = 1; k <= n; k++) {
      // prettier-ignore
      blob(g, Array.from({ length: 9 }, (_, i): P2 => [x + Math.cos((i / 9) * TAU) * k * 21 * (1 + 0.16 * Math.sin(i * 2.4)), y + Math.sin((i / 9) * TAU) * k * 11 * (1 + 0.13 * Math.cos(i * 1.7))]));
      g.lineWidth = 1.2;
      g.strokeStyle = 'rgba(160,100,50,.38)';
      g.stroke();
    }
  }
  /* the lake */
  lake();
  g.fillStyle = '#b5d2d1';
  g.fill();
  g.save();
  g.clip();
  for (let k = 5; k > 0; k--) {
    g.beginPath();
    spline(
      g,
      shore.map(([x, y]): P2 => [x, y + k * 7]),
    );
    g.lineWidth = 1.3;
    g.strokeStyle = `rgba(48,98,116,${0.5 - k * 0.075})`;
    g.stroke();
  }
  for (const [x, y, a, b] of [
    [330, 500, 190, 78],
    [330, 505, 130, 50],
    [690, 470, 150, 90],
    [690, 476, 90, 52],
  ]) {
    g.beginPath();
    g.ellipse(x, y, a, b, 0.06, 0, TAU);
    g.lineWidth = 1.2;
    g.strokeStyle = 'rgba(48,98,116,.28)';
    g.stroke();
  }
  /* the town that was: they left it on the map, in dashes */
  g.setLineDash([5, 5]);
  // prettier-ignore
  for (const [a, b] of [[[232, 474], [430, 482]], [[240, 512], [420, 520]], [[280, 452], [274, 548]], [[330, 454], [326, 552]], [[384, 458], [380, 546]]] as [P2, P2][]) line(g, [a, b], 1.8, 'rgba(38,60,84,.62)', false);
  // prettier-ignore
  for (const [x, y] of [[252, 460], [302, 462], [352, 466], [404, 468], [256, 498], [350, 502], [402, 504], [300, 536], [352, 538]]) g.strokeRect(x - 6, y - 5, 12, 10);
  g.setLineDash([]);
  g.restore();
  g.beginPath();
  spline(g, shore);
  g.lineWidth = 3;
  g.strokeStyle = '#2d5a70';
  g.stroke();
  /* roads: a dark one with a light one on top */
  const road = (p: P2[], w: number, c: string, d?: number[]) => {
    line(g, p, w + 3.4, '#3f3428');
    if (d) g.setLineDash(d);
    line(g, p, w, c);
    g.setLineDash([]);
  };
  // prettier-ignore
  road([[566, -10], [574, 90], [562, 200], [566, 276]], 5, '#f4ecd4');
  g.setLineDash([9, 9]);
  // prettier-ignore
  line(g, [[566, 276], [560, 336], [500, 440], [432, 480]], 4, 'rgba(63,52,40,.72)');
  g.setLineDash([]);
  // prettier-ignore
  road([[-10, 236], [200, 226], [430, 214], [640, 222], [910, 250]], 6, '#e9bd4e');
  // prettier-ignore
  road([[120, 160], [420, 162], [800, 170]], 7, '#d9583c');
  // prettier-ignore
  for (const x of [200, 330, 430, 650, 760]) road([[x, 164], [x + 4, 220]], 3, '#f4ecd4');
  // prettier-ignore
  road([[800, 170], [826, 160], [822, 124]], 3, '#f4ecd4');
  g.fillStyle = '#3f3428';
  for (let i = 0; i < 26; i++) {
    const x = 140 + i * 25.5;
    if (Math.abs(x - 566) < 18 || Math.abs(x - 508) < 20) continue;
    g.fillRect(x, i % 2 ? 143 : 172, 10, 8);
  }
  // prettier-ignore
  for (const [x, y] of [[240, 238], [272, 238], [636, 236], [690, 238], [772, 242], [820, 246]]) g.fillRect(x - 5, y - 4, 11, 9);
  /* the dam */
  // prettier-ignore
  line(g, [[58, 288], [54, 520]], 13, '#3f3428', false);
  // prettier-ignore
  line(g, [[58, 292], [54, 516]], 7, '#cfc4a4', false);
  // prettier-ignore
  for (let i = 0; i < 12; i++) line(g, [[50, 300 + i * 18], [36, 304 + i * 18]], 2.4, '#3f3428', false);
  /* pier, buoys, swings, a bird for the Heron */
  // prettier-ignore
  line(g, [[420, 222], [420, 304]], 7, '#3f3428', false);
  // prettier-ignore
  line(g, [[420, 226], [420, 301]], 2.6, '#f0e7cd', false);
  [
    [446, 340],
    [474, 386],
    [512, 432],
  ].forEach(([x, y], i) => {
    dot(g, x, y, 11, '#3f3428');
    dot(g, x, y, 8.4, '#e8e2cc');
    g.fillStyle = '#c23d28';
    g.beginPath();
    g.arc(x, y, 8.4, PI, TAU);
    g.fill();
    g.fillStyle = '#23405c';
    g.font = `800 ${L * 0.96}px ${FONT.ov}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(String(i + 1), x + 15, y + 1);
  });
  // prettier-ignore
  for (const x of [286, 312]) line(g, [[x - 7, 246], [x, 230], [x + 7, 246]], 2.4, '#3f3428', false);
  // prettier-ignore
  line(g, [[286, 230], [312, 230]], 2.4, '#3f3428', false);
  // prettier-ignore
  line(g, [[299, 231], [299, 241]], 1.6, '#3f3428', false);
  g.fillStyle = '#3f3428';
  g.fillRect(500, 142, 17, 13);
  g.fillRect(188, 134, 16, 13);
  // prettier-ignore
  line(g, [[196, 134], [196, 118], [208, 122], [196, 126]], 2, '#3f3428', false);
  g.fillRect(640, 132, 22, 15);
  g.beginPath();
  g.moveTo(638, 132);
  g.lineTo(651, 122);
  g.lineTo(664, 132);
  g.fill();
  /* the drive-in: a big white board on legs, and rows to park in */
  // prettier-ignore
  for (const x of [806, 834]) line(g, [[x, 104], [x, 118]], 2.6, '#3f3428', false);
  g.fillStyle = '#3f3428';
  g.fillRect(798, 86, 44, 22);
  g.fillStyle = '#fbf6e6';
  g.fillRect(801, 89, 38, 16);
  // prettier-ignore
  for (const y of [112, 118, 124]) line(g, [[804, y], [820, y + 3], [836, y]], 1.6, 'rgba(63,52,40,.7)', false);
  /* lettering */
  const t = (s: string, x: number, y: number, k = 1, c = '#3a2f24', rot = 0, f = `600 ${L * k}px ${FONT.ov}`, al: CanvasTextAlign = 'center') => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.font = f;
    g.textAlign = al;
    g.textBaseline = 'middle';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(240,231,205,.75)';
    if (c[1] !== '2') g.strokeText(s, 0, 0);
    g.fillStyle = c;
    g.fillText(s, 0, 0);
    g.restore();
  };
  const big = L > 26;
  t('Marrow', big ? 350 : 322, big ? 104 : 104, 1.7, '#3a2f24', 0, `400 ${L * 1.55}px ${FONT.cap}`);
  t('Police', big ? 170 : 172, 106, 1);
  t('Town hall', big ? 690 : 664, 104, 1);
  t('Drive-in', 820, big ? 146 : 142, 1);
  t('Blue Heron', big ? 470 : 494, big ? 68 : 122, 1, '#a8321e');
  // prettier-ignore
  if (big) line(g, [[502, 90], [507, 130]], 2, '#a8321e', false);
  t('Swings', big ? 226 : 252, big ? 256 : 254, 1);
  t('Pier', big ? 382 : 396, 290, 1);
  t(big ? 'Road 9' : 'Old Road 9', 596, big ? 104 : 78, 0.95, '#3a2f24', 1.53);
  if (!big) {
    t('Main Street', 262, 180, 0.8);
    t('Shoreline Road', 716, 212, 0.85, '#3a2f24', 0.06);
  }
  t('Dam', 100, 404, 1.15);
  t('Old Marrow', 330, 572, 1.12, '#23405c', 0, `italic 600 ${L * 1.12}px ${FONT.ov}`);
  if (!big) t('flooded 1951', 330, 594, 0.82, '#23405c', 0, `italic 400 ${L * 0.82}px ${FONT.ov}`);
  t('Lake Marrow', 716, 474, 1.5, '#23405c', -0.05, `400 ${L * 1.45}px ${FONT.cap}`);
  /* its corner: who printed it, how far a mile is, where north is */
  g.save();
  g.translate(66, 92);
  g.strokeStyle = g.fillStyle = '#3a2f24';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 25, 0, TAU);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * PI) / 2);
    g.beginPath();
    g.moveTo(0, i ? -30 : -43);
    g.lineTo(6, -6);
    g.lineTo(-6, -6);
    g.fill();
    g.restore();
  }
  g.restore();
  t('N', 66, 36, 1);
  if (!big) {
    /* on the left, because the right corner is where the wind takes hold, and where a mug will stand */
    t('COUNTY ROAD MAP', 140, 552, 0.95, '#3a2f24', 0, `800 ${L * 0.92}px ${FONT.ov}`);
    t('Sheet 14', 140, 575, 0.8);
  }
  g.fillStyle = '#3a2f24';
  for (let i = 0; i < 4; i++) {
    g.strokeStyle = '#3a2f24';
    g.lineWidth = 1.6;
    g.strokeRect(112 + i * 26, 596, 26, 6);
    if (i % 2) g.fillRect(112 + i * 26, 596, 26, 6);
  }
  if (!big) t('1 mile', 254, 599, 0.8);
  /* a frame, a grid, and the folds */
  g.strokeStyle = 'rgba(58,47,36,.8)';
  g.lineWidth = 2;
  g.strokeRect(12, 12, W - 24, H - 24);
  g.lineWidth = 0.8;
  g.strokeStyle = 'rgba(58,47,36,.2)';
  for (let i = 1; i < 6; i++) {
    g.beginPath();
    g.moveTo((W * i) / 6, 12);
    g.lineTo((W * i) / 6, H - 12);
    g.stroke();
  }
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(12, (H * i) / 4);
    g.lineTo(W - 12, (H * i) / 4);
    g.stroke();
  }
  creases(g, W, H);
}
function creases(g: G, W: number, H: number) {
  for (const x of [W / 3, (2 * W) / 3]) {
    const f = g.createLinearGradient(x - 12, 0, x + 12, 0);
    f.addColorStop(0, 'rgba(90,60,20,0)');
    f.addColorStop(0.48, 'rgba(90,60,20,.26)');
    f.addColorStop(0.52, 'rgba(255,255,245,.5)');
    f.addColorStop(1, 'rgba(255,255,245,0)');
    g.fillStyle = f;
    g.fillRect(x - 12, 0, 24, H);
  }
  const f = g.createLinearGradient(0, H / 2 - 12, 0, H / 2 + 12);
  f.addColorStop(0, 'rgba(90,60,20,0)');
  f.addColorStop(0.48, 'rgba(90,60,20,.22)');
  f.addColorStop(0.52, 'rgba(255,255,245,.45)');
  f.addColorStop(1, 'rgba(255,255,245,0)');
  g.fillStyle = f;
  g.fillRect(0, H / 2 - 12, W, 24);
}
/** a frog in wax crayon, with a hat on. He signed it */
export function crayonFrog(g: G, x: number, y: number, s: number, rot = 0, name = 'TOBY') {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  const r = rng(9);
  /* wax: many strokes, and the paper shows through */
  const wax = (path: () => void, c: string, dir = 0.7, step = 5, w = 5.4) => {
    g.save();
    path();
    g.clip();
    g.translate(0, 0);
    g.rotate(dir);
    // prettier-ignore
    for (let i = -190; i < 190; i += step) line(g, [[-190, i + r.r(-2, 2)], [0, i + r.r(-3, 3)], [190, i + r.r(-2, 2)]], w * r.r(0.7, 1.05), c);
    g.restore();
  };
  const ring = (path: () => void, c = '#1f5a34', w = 5) => {
    path();
    g.lineWidth = w;
    g.strokeStyle = c;
    g.lineCap = g.lineJoin = 'round';
    g.stroke();
  };
  // prettier-ignore
  const body = () => blob(g, [[-76, 40], [-92, 6], [-70, -34], [-44, -52], [0, -46], [44, -52], [70, -34], [92, 6], [76, 40], [40, 62], [0, 68], [-40, 62]]);
  // prettier-ignore
  const leg = (q: number) => () => blob(g, [[q * 56, 48], [q * 96, 34], [q * 116, 62], [q * 96, 82], [q * 126, 88], [q * 70, 92], [q * 44, 78]]);
  for (const q of [-1, 1]) {
    wax(leg(q), '#5fa84e', 0.4);
    ring(leg(q));
  }
  wax(body, '#6cb85a');
  ring(body);
  for (const q of [-1, 1]) {
    const eye = () => (g.beginPath(), g.ellipse(q * 34, -58, 20, 21, 0, 0, TAU));
    g.fillStyle = '#f5efdc';
    eye();
    g.fill();
    ring(eye);
    dot(g, q * 34 + 4, -56, 7.5, '#231d18');
  }
  // prettier-ignore
  line(g, [[-52, 4], [-26, 24], [0, 29], [28, 23], [54, 2]], 5, '#1f5a34');
  oval(g, -60, 18, 9, 6, 'rgba(226,96,96,.6)');
  oval(g, 62, 16, 9, 6, 'rgba(226,96,96,.6)');
  /* the hat is a lamp */
  const hat = () => (g.beginPath(), g.moveTo(-34, -82), g.lineTo(-22, -122), g.lineTo(24, -122), g.lineTo(36, -82), g.closePath());
  wax(hat, '#f0b63c', 1.3, 4.6);
  ring(hat, '#a8641c', 4.6);
  for (let i = 0; i < 7; i++) {
    const a = -PI * 0.92 + (i / 6) * PI * 0.84;
    // prettier-ignore
    line(g, [[Math.cos(a) * 52, -104 + Math.sin(a) * 40], [Math.cos(a) * 74, -104 + Math.sin(a) * 60]], 5, '#f0b63c');
  }
  if (name) {
    g.fillStyle = '#2c4fa0';
    g.font = `400 44px ${FONT.pen}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [...name].forEach((c, i) => {
      g.save();
      g.translate((i - (name.length - 1) / 2) * 38, 124 + (i % 2 ? 4 : -3));
      g.rotate(i % 2 ? 0.09 : -0.07);
      g.fillText(c, 0, 0);
      g.restore();
    });
  }
  g.restore();
}
interface Set {
  x: number;
  y: number;
  c: string;
  lean: number;
  /** seconds since it went in */
  t: number;
}
export class Pins extends Mini<PinsR> {
  private r: ReturnType<typeof room>;
  private hand: Hand;
  private ppl: Witness[];
  private i = 0;
  private st: 'page' | 'hold' | 'down' | 'rule' | 'wrong' | 'wind' | 'end' = 'page';
  private k = 0;
  private pins: Set[] = [];
  private tries = 0;
  private wrong = 0;
  private firsts = 0;
  private secs = 0;
  /** where the pin's point is, on the map */
  private ax = 450;
  private ay = 330;
  private lift = 1;
  /* the wind */
  private blow: 'no' | 'on' | 'held' = 'no';
  private fold = 0;
  private gust = 0;
  private windT = 0;
  private heldT = 0;
  private saw = false;
  private cup: { x: number; y: number; up: number; held: boolean; on: boolean };
  private home: P2;
  /** the first one is older than this search */
  private rings: P2[] = [[214, 66]];
  private fell: { x: number; y: number; t: number; c: string } | null = null;
  private pageT = 1;
  private bg!: HTMLCanvasElement;
  private front!: HTMLCanvasElement;
  private back!: HTMLCanvasElement;
  /** the map on the hood: its corner, size and turn */
  private m: { x: number; y: number; s: number; a: number };
  private pad: { x: number; y: number; w: number; h: number };
  private tin: P2;
  private L: number;
  private gull = -1;
  constructor(private o: PinsO = {}) {
    const r = room([1120, 690], [620, 960]);
    super(r.W, r.H);
    this.r = r;
    this.cls = 'dimmed';
    this.cv.style.cursor = 'none';
    this.ppl = o.people?.length ? o.people : witnesses();
    this.hand = new Hand(this, 620);
    this.m = r.up ? { x: 14, y: 78, s: 0.658, a: 0 } : { x: 34, y: 88, s: 0.832, a: -0.012 };
    this.pad = r.up ? { x: 22, y: 516, w: 390, h: 340 } : { x: 806, y: 60, w: 288, h: 372 };
    this.tin = r.up ? [512, 802] : [872, 560];
    this.home = r.up ? [510, 628] : [1020, 572];
    this.cup = { x: this.home[0], y: this.home[1], up: 0, held: false, on: false };
    this.L = r.up ? r.px(20) / this.m.s : 20;
    this.help = helpFor(
      [
        ['Mouse', 'Over the place'],
        ['use', 'Pin it'],
      ],
      [
        ['Stick', 'Over the place'],
        ['use', 'Pin it'],
      ],
      [
        ['Drag', 'Over the place'],
        ['Lift', 'Pin it'],
      ],
    );
  }
  start() {
    const { W, H } = this.r;
    this.bg = layer(W, H, (g) => this.hood(g), 1.4);
    this.front = layer(900, 620, (g) => countyMap(g, this.L), Math.max(1.2, this.m.s * 1.9));
    this.back = layer(900, 620, (g) => this.reverse(g), Math.max(1.2, this.m.s * 1.9));
    this.loop('wind', { v: 0.25 });
    this.page();
  }
  /** map to hood, and back */
  private to(x: number, y: number): P2 {
    const { m } = this,
      c = Math.cos(m.a) * m.s,
      s = Math.sin(m.a) * m.s;
    return [m.x + x * c - y * s, m.y + x * s + y * c];
  }
  private un(x: number, y: number): P2 {
    const { m } = this,
      a = (x - m.x) / m.s,
      b = (y - m.y) / m.s,
      c = Math.cos(m.a),
      s = Math.sin(m.a);
    return [a * c + b * s, b * c - a * s];
  }
  private page() {
    this.st = 'page';
    this.k = 0;
    this.pageT = 0;
    this.tries = 0;
    snd.turn(0.9);
    const w = this.ppl[this.i];
    this.o.onNote?.(this.i, w);
  }
  private near(x: number, y: number) {
    let n = '',
      d = 1e9;
    for (const [a, b, c] of PLACES) {
      const q = Math.hypot(b - x, c - y) * (a === 'the open water' ? 0.6 : 1);
      if (q < d) {
        d = q;
        n = a;
      }
    }
    return n;
  }
  step(dt: number) {
    const h = this.hand,
      touch = E.input.dev === 'touch' && !this.bot;
    this.k += dt;
    if (this.st !== 'end') this.secs += dt;
    if (this.bot) this.robot(dt);
    else h.step(dt);
    this.pageT = Math.min(1, this.pageT + dt * 2.6);
    for (const p of this.pins) p.t += dt;
    if (this.fell && (this.fell.t += dt) > 1.6) this.fell = null;
    this.air(dt);
    const w = this.ppl[this.i];
    if (this.st === 'page') {
      if (this.blow === 'no' && (this.o.wind ?? 2) === this.i && this.i < this.ppl.length) {
        this.blow = 'on';
        this.windT = 0;
        this.o.onWind?.();
        play(
          0.8,
          (d, t) => {
            A.nz(d, t, 2.4, 0.5, { k: 'pink', f: 420, to: 900, q: 0.6, a: 0.7 });
            A.nz(d, t + 0.4, 1.4, 0.16, { f: 1700, to: 2600, q: 0.9, a: 0.4 });
          },
          { rev: 0.2 },
        );
      }
      if (this.k > 0.45) {
        this.st = this.blow === 'on' ? 'wind' : 'hold';
        this.k = 0;
        if (this.st === 'hold') snd.tick(0.7);
      }
    } else if (this.st === 'wind') {
      const c = this.cup,
        near = Math.hypot(h.x - c.x, h.y - c.y) < (touch ? 92 : 74);
      if (!c.held) {
        if (h.hit && near) {
          c.held = true;
          snd.set(0.4);
        }
      } else {
        c.x = damp(c.x, h.x, 18, dt);
        c.y = damp(c.y, h.y - (touch ? 34 : 0), 18, dt);
        const drop = touch ? !h.down : (h.hit && c.up > 0.8) || (h.up && this.k > 0.35 && Math.hypot(h.x - this.home[0], h.y - this.home[1]) > 130);
        if (h.hit) this.k = 0;
        if (drop) {
          c.held = false;
          snd.set(0.9);
          const [a, b] = this.un(c.x, c.y + 26);
          if (a > 560 && b > 330 && a < 980 && b < 700) {
            c.on = true;
            this.blow = 'held';
            this.heldT = this.windT;
            this.o.onHeld?.();
            this.st = 'hold';
            this.k = -0.35;
          }
        }
      }
    } else if (this.st === 'hold') {
      /* the pin goes where the hand goes; under a thumb you would not see it */
      const [a, b] = this.un(h.x, h.y - (touch ? 74 : 0));
      if (!touch || h.down) {
        this.ax = damp(this.ax, a, 26, dt);
        this.ay = damp(this.ay, b, 26, dt);
      }
      this.lift = damp(this.lift, 1, 14, dt);
      const on = this.ax > 6 && this.ax < 894 && this.ay > 6 && this.ay < 614;
      if (this.k > 0.12 && on && (touch ? h.up : h.hit)) {
        this.st = 'down';
        this.k = 0;
      }
    } else if (this.st === 'down') {
      this.lift = clamp(1 - this.k / 0.1);
      if (this.k > 0.1) {
        const d = Math.hypot(this.ax - w.to[0], this.ay - w.to[1]),
          R = w.r ?? 46;
        /* through the paper, and through yesterday's paper */
        play(0.9, (g, t) => {
          A.nz(g, t, 0.02, 0.6, { f: 2300, q: 1.4 });
          A.osc(g, t + 0.004, 210, 0.05, 0.3, { w: 'triangle', to: 120 });
          A.nz(g, t + 0.03, 0.05, 0.1, { f: 900, q: 0.8 });
        });
        if (d < R + this.tries * 12) {
          const k = Math.min(1, (R * 0.42) / Math.max(1, d));
          this.pins.push({
            x: lerp(w.to[0], this.ax, k),
            y: lerp(w.to[1], this.ay, k),
            c: COLORS[this.i % COLORS.length],
            lean: (rng(this.i * 9 + 4)() - 0.5) * 0.5,
            t: 0,
          });
          if (!this.tries) this.firsts++;
          this.o.onPin?.(this.i, w, !this.tries);
          this.twang(Math.hypot(w.from[0] - w.to[0], w.from[1] - w.to[1]));
          this.st = 'rule';
        } else {
          this.tries++;
          this.wrong++;
          this.fell = { x: this.ax, y: this.ay, t: 0, c: COLORS[this.i % COLORS.length] };
          this.o.onWrong?.(this.i, this.near(this.ax, this.ay), this.tries);
          this.st = 'wrong';
        }
        this.k = 0;
      }
    } else if (this.st === 'wrong') {
      if (this.k > 0.55) {
        snd.tick(0.8);
        this.st = 'hold';
        this.k = 0;
        this.lift = 1.6;
      }
    } else if (this.st === 'rule') {
      const was = this.k - dt;
      if (was < 0.12 && this.k >= 0.12) snd.rub(1.2, 3200);
      if (was < 0.5 && this.k >= 0.5) snd.rub(0.8, 2400);
      if (this.k > (w.then ? 1.75 : 1.3)) {
        this.i++;
        if (this.i >= this.ppl.length) {
          this.i = this.ppl.length - 1;
          this.st = 'end';
          this.o.onLines?.();
          for (let j = 0; j < this.pins.length; j++) this.pins[j].t = -0.06 * j;
          this.chord();
          this.win({ right: this.firsts, wrong: this.wrong, held: Math.round(this.heldT * 10) / 10, secs: Math.round(this.secs) }, 3.1);
        } else this.page();
      }
    }
  }
  private twang(L: number) {
    play(0.7, (d, t) => {
      const f = 720 - clamp(L / 720) * 430;
      A.osc(d, t, f, 0.55, 0.2, { w: 'triangle', to: f * 0.985 });
      A.osc(d, t, f * 2.01, 0.22, 0.09, { w: 'triangle' });
      A.nz(d, t, 0.02, 0.2, { f: 2600, q: 1 });
    });
  }
  private chord() {
    this.pins.forEach((p, j) => {
      const w = this.ppl[j],
        f = 720 - clamp(Math.hypot(w.from[0] - w.to[0], w.from[1] - w.to[1]) / 720) * 430;
      play(0.5, (d, t) => A.osc(d, t + j * 0.09, f, 1.1, 0.14, { w: 'triangle', to: f * 0.98 }), { rev: 0.25 });
    });
  }
  private air(dt: number) {
    const s = Math.sin,
      t = this.t;
    if (this.blow === 'on') {
      this.windT += dt;
      const near = this.cup.held ? smooth(330, 60, Math.hypot(...this.off(this.cup.x, this.cup.y + 20))) : 0,
        open = smooth(0, 0.9, this.windT) * (0.92 + 0.08 * s(t * 3.1)) * (1 - near * 0.8);
      this.fold = damp(this.fold, open, 9, dt);
      this.gust = damp(this.gust, 1, 3, dt);
      if (!this.saw && this.fold > 0.7) {
        this.saw = true;
        this.o.onBack?.();
      }
      if (Math.random() < dt * 5) snd.slide(0.5 + Math.random() * 0.5);
    } else {
      this.fold = damp(this.fold, 0, 15, dt);
      this.gust = damp(this.gust, this.blow === 'held' ? 0.3 : 0.12, 1.5, dt);
    }
    const c = this.cup;
    if (this.st === 'end' && this.k > 0.95) {
      if (c.on) {
        /* she takes her coffee with her. What it leaves is a ring round nothing at all */
        this.rings.push(this.un(c.x, c.y + 37));
        c.on = false;
        c.held = true;
        snd.set(0.5);
      }
      if (c.held && c.up > 0.6) {
        const v = 200 + (this.k - 0.95) * 900;
        c.x += dt * v * (this.r.up ? 0.7 : 0.95);
        c.y += dt * v * (this.r.up ? 0.75 : 0.35);
      }
    }
    c.up = damp(c.up, c.held ? 1 : 0, 14, dt);
    if (this.gull < 0 && Math.random() < dt * 0.12) this.gull = 0;
    if (this.gull >= 0 && (this.gull += dt * 0.42) > 1) this.gull = -1;
  }
  /** a sentence for somebody who does not know what to do now */
  hint() {
    if (this.st === 'wind') return this.cup.held ? 'Put it down on the corner that lifts.' : 'The mug is heavy enough to hold the corner down.';
    return this.ppl[this.i].hint ?? 'Read what they said, then look for it on the map.';
  }
  /** the next right place, in units of the canvas: x, y and how big it is */
  spot(): [number, number, number] | null {
    if (this.st === 'wind') return this.cup.held ? [...this.to(800, 520), 60] : [this.cup.x, this.cup.y, 70];
    if (this.st !== 'hold') return null;
    const w = this.ppl[this.i];
    return [...this.to(w.to[0], w.to[1]), (w.r ?? 46) * this.m.s];
  }
  /** from the corner that lifts */
  private off(x: number, y: number): P2 {
    const [a, b] = this.to(850, 570);
    return [x - a, y - b];
  }
  /** the test player reads as well as anybody */
  private robot(dt: number) {
    const h = this.hand;
    h.hit = false;
    h.up = false;
    if (this.st === 'wind') {
      const c = this.cup;
      if (!c.held) {
        if (this.windT < 1.6 || !h.glide(c.x, c.y, 900, dt)) return;
        c.held = true;
        snd.set(0.4);
      } else {
        const [a, b] = this.to(800, 520);
        if (h.glide(a, b, 620, dt)) {
          c.x = a;
          c.y = b;
          c.up = 1;
          h.hit = true;
          h.down = false;
        }
      }
    } else if (this.st === 'hold') {
      const w = this.ppl[this.i],
        [a, b] = this.to(w.to[0], w.to[1]);
      /* first it reads what she wrote */
      if (this.k < 0.7 + w.said.length * 0.012) return;
      if (h.glide(a, b, 760, dt) && Math.hypot(this.ax - w.to[0], this.ay - w.to[1]) < 20) h.hit = true;
    }
  }

  // ---- drawing
  private hood(g: G) {
    const { W, H, up } = this.r,
      r = rng(21);
    let q = g.createLinearGradient(0, 0, W * 0.25, H);
    q.addColorStop(0, '#a9aeab');
    q.addColorStop(0.3, '#d8d6ca');
    q.addColorStop(0.75, '#c9c7bc');
    q.addColorStop(1, '#8f9290');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    /* pines and a white sky, upside down in the paint */
    haze(g, W, H, 7, (g) => {
      for (let i = 0; i < 34; i++) {
        const x = (i / 33) * W * 1.1 - 20 + r.r(-12, 12),
          h = r.r(50, 170);
        g.fillStyle = `rgba(46,62,58,${r.r(0.2, 0.42)})`;
        g.beginPath();
        g.moveTo(x - 26, 0);
        g.lineTo(x + 26, 0);
        g.lineTo(x + 5, h);
        g.lineTo(x - 5, h);
        g.fill();
      }
    });
    g.save();
    g.translate(W * 0.62, H * 0.8);
    g.rotate(-0.12);
    g.scale(W * 0.53, H * 0.13);
    q = g.createRadialGradient(0, 0, 0.45, 0, 0, 1);
    q.addColorStop(0, 'rgba(255,255,250,.5)');
    q.addColorStop(0.55, 'rgba(255,255,250,.25)');
    q.addColorStop(1, 'rgba(255,255,250,0)');
    g.fillStyle = q;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
    /* two creases in the metal, running towards the grille */
    for (const s of [0.17, 0.83]) {
      // prettier-ignore
      line(g, [[W * s, 40], [W * lerp(s, 0.5, -0.12), H + 10]], 5, 'rgba(60,64,60,.25)', false);
      // prettier-ignore
      line(g, [[W * s + 5, 40], [W * lerp(s, 0.5, -0.12) + 5, H + 10]], 3, 'rgba(255,255,250,.55)', false);
    }
    /* dew */
    for (let i = 0; i < 210; i++) {
      const x = r() * W,
        y = 60 + r() * (H - 60),
        R = r.r(1, 5) * r();
      oval(g, x + 0.8, y + 1.4, R + 0.8, R * 0.8 + 0.6, 'rgba(50,56,52,.3)');
      oval(g, x, y, R, R * 0.8, 'rgba(236,240,236,.7)');
      dot(g, x - R * 0.3, y - R * 0.3, R * 0.3, '#ffffff');
    }
    /* windshield and wiper: it holds the top of the map */
    q = g.createLinearGradient(0, 0, 0, 46);
    q.addColorStop(0, '#1c2526');
    q.addColorStop(1, '#3a4a4a');
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(W, 0);
    g.lineTo(W, 30);
    g.quadraticCurveTo(W / 2, 54, 0, 30);
    g.fill();
    // prettier-ignore
    line(g, [[-5, 34], [W / 2, 54], [W + 5, 34]], 7, '#23272a');
    /* yesterday's paper under it, so that the pins have something to stand in */
    const c = this.to(450, 310);
    g.save();
    g.translate(c[0], c[1]);
    g.rotate(up ? 0.03 : 0.035);
    const w = 900 * this.m.s * (up ? 1.0 : 1.03),
      h = 620 * this.m.s * 1.06;
    g.shadowColor = 'rgba(20,24,22,.5)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 6;
    g.fillStyle = '#d9d3bf';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.shadowColor = 'transparent';
    g.fillStyle = 'rgba(50,46,40,.42)';
    // prettier-ignore
    for (let k = 0; k < 7; k++) for (let i = 0; i < h / 9; i++) if (r() < 0.93) g.fillRect(-w / 2 + 14 + (k * (w - 20)) / 7, -h / 2 + 10 + i * 9, ((w - 20) / 7 - 12) * r.r(0.75, 1), 2.6);
    g.fillStyle = 'rgba(60,58,54,.5)';
    g.fillRect(w * 0.24, h * 0.2, w * 0.2, h * 0.22);
    g.restore();
  }
  private reverse(g: G) {
    paper(g, 0, 0, 900, 620, 22, '#eee6d2');
    creases(g, 900, 620);
    if (this.o.back === false) return;
    /* so that it stands upright once the corner has come over */
    const a = PI + 2 * Math.atan2(-this.q0, this.p0);
    g.save();
    g.translate(900, 0);
    g.scale(-1, 1);
    /* here x runs from the other side: the corner that lifts is at the left */
    crayonFrog(g, 150, 494, 0.78, -a);
    g.restore();
  }
  /** how far the corner comes up along the bottom and along the side */
  private readonly p0 = 400;
  private readonly q0 = 330;
  private onMap(g: G) {
    const { m } = this;
    g.translate(m.x, m.y);
    g.rotate(m.a);
    g.scale(m.s, m.s);
  }
  private sheet(g: G) {
    const f = this.fold,
      s = Math.sin,
      t = this.t,
      flut = f * 14,
      p = Math.max(0, this.p0 * f + flut * s(t * 13)),
      q = Math.max(0, this.q0 * f + flut * s(t * 11 + 1)),
      A0: P2 = [900 - p, 620],
      B0: P2 = [900, 620 - q];
    g.save();
    this.onMap(g);
    const clipped = () => {
      g.beginPath();
      g.moveTo(-60, -60);
      g.lineTo(960, -60);
      if (f > 0.004) {
        g.lineTo(960, B0[1] - 0.01);
        g.lineTo(B0[0], B0[1]);
        g.lineTo(A0[0], A0[1]);
        g.lineTo(A0[0], 680);
      } else g.lineTo(960, 680);
      g.lineTo(-60, 680);
      g.closePath();
    };
    g.save();
    g.shadowColor = 'rgba(20,20,14,.45)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    clipped();
    g.save();
    g.clip();
    g.shadowColor = 'transparent';
    g.drawImage(this.front, 0, 0, 900, 620);
    this.marks(g);
    /* light and shade run over the paper as the wind gets under it */
    if (this.gust > 0.02) {
      const w = ((t * 0.34) % 1.6) * 1100 - 200,
        z = g.createLinearGradient(w - 150, 0, w + 150, 90);
      z.addColorStop(0, 'rgba(255,255,245,0)');
      z.addColorStop(0.4, `rgba(255,255,245,${0.26 * this.gust})`);
      z.addColorStop(0.6, `rgba(70,50,20,${0.17 * this.gust})`);
      z.addColorStop(1, 'rgba(70,50,20,0)');
      g.fillStyle = z;
      g.fillRect(0, 0, 900, 620);
    }
    g.restore();
    g.restore();
    if (f > 0.004 && p > 2 && q > 2) {
      /* the corner, seen from behind: mirrored in the fold */
      const phi = Math.atan2(B0[1] - A0[1], B0[0] - A0[0]),
        c2 = Math.cos(2 * phi),
        s2 = Math.sin(2 * phi);
      const X = c2 * (900 - A0[0]) + s2 * (620 - A0[1]) + A0[0],
        Y = s2 * (900 - A0[0]) - c2 * (620 - A0[1]) + A0[1];
      const flap = (o = 0) => {
        g.beginPath();
        g.moveTo(A0[0], A0[1]);
        g.quadraticCurveTo((A0[0] + X) / 2 + 10 * f, (A0[1] + Y) / 2 + 9 * f, X + o, Y + o);
        g.quadraticCurveTo((B0[0] + X) / 2 + 8 * f, (B0[1] + Y) / 2 + 10 * f, B0[0], B0[1]);
        g.closePath();
      };
      g.save();
      g.shadowColor = 'rgba(20,16,8,.6)';
      g.shadowBlur = 26;
      g.shadowOffsetX = -8;
      g.shadowOffsetY = 10;
      flap();
      g.fillStyle = '#eee6d2';
      g.fill();
      g.shadowColor = 'transparent';
      g.clip();
      g.save();
      g.translate(A0[0], A0[1]);
      g.transform(c2, s2, s2, -c2, 0, 0);
      g.translate(-A0[0], -A0[1]);
      g.translate(900, 0);
      g.scale(-1, 1);
      g.translate(900, 0);
      g.scale(-1, 1);
      g.drawImage(this.back, 0, 0, 900, 620);
      g.restore();
      /* it is rolled, not creased */
      const nx = -Math.sin(phi),
        ny = Math.cos(phi),
        d = Math.min(p, q) * 0.62,
        z = g.createLinearGradient(A0[0], A0[1], A0[0] + nx * d * -1, A0[1] + ny * d * -1);
      z.addColorStop(0, 'rgba(60,44,20,.5)');
      z.addColorStop(0.16, 'rgba(255,255,248,.55)');
      z.addColorStop(0.42, 'rgba(120,96,56,.2)');
      z.addColorStop(1, 'rgba(120,96,56,0)');
      g.fillStyle = z;
      g.fillRect(0, 0, 960, 700);
      g.restore();
      flap();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(80,60,34,.55)';
      g.stroke();
    }
    g.restore();
  }
  /** what she has drawn on it so far */
  private marks(g: G) {
    const n = this.ppl.length;
    for (const [x, y] of this.rings) this.ring(g, x, y);
    for (let j = 0; j <= Math.min(this.i, n - 1); j++) {
      const w = this.ppl[j],
        done = j < this.pins.length,
        k = j < this.i || this.st === 'end' ? 9 : done ? this.k : 0;
      /* where they stood */
      g.globalAlpha = j === this.i ? smooth(0.1, 0.4, this.pageT) : 1;
      for (let a = 0; a < 2; a++) {
        g.beginPath();
        g.ellipse(w.from[0], w.from[1], 13 + a * 1.4, 12 - a, 0.4 + a, 0.2, TAU * 0.98 + a * 0.4);
        g.lineWidth = 2.6;
        g.strokeStyle = '#b32d20';
        g.stroke();
      }
      g.globalAlpha = 1;
      if (!done) continue;
      const p = this.pins[j],
        dx = p.x - w.from[0],
        dy = p.y - w.from[1],
        L = Math.hypot(dx, dy);
      /* the line goes on to the edge of the map */
      if (L > 70) {
        const e = this.edge(w.from, [p.x, p.y]),
          q = smooth(0.15, 0.6, k);
        g.setLineDash([12, 8]);
        if (q > 0) pen(g, [p.x, p.y], [lerp(p.x, e[0], q), lerp(p.y, e[1], q)], 2.6, 'rgba(74,70,66,.85)', j + 2, 0.7);
        g.setLineDash([]);
      }
      this.sketch(g, w.sketch || 'porch', p.x, p.y, smooth(0.45, 1.25, k));
    }
    /* where a wrong one stood: a small question */
    if (this.fell) {
      g.globalAlpha = smooth(1.6, 0.9, this.fell.t);
      g.fillStyle = PENCIL;
      g.font = `400 ${Math.max(40, this.L * 1.5)}px ${FONT.pen}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', this.fell.x + 4, this.fell.y - 6);
      g.globalAlpha = 1;
    }
    /* after two wrong ones her pencil helps */
    if (this.tries > 1 && (this.st === 'hold' || this.st === 'wrong')) {
      const w = this.ppl[this.i],
        R = (w.r ?? 46) + 8 + 5 * Math.sin(this.t * 5);
      g.beginPath();
      g.ellipse(w.to[0], w.to[1], R, R * 0.86, 0.3, 0.2, TAU + 0.3);
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(74,70,66,.8)';
      g.stroke();
    }
  }
  private edge(a: P2, b: P2): P2 {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    let k = 9e9;
    if (dx > 0) k = Math.min(k, (888 - b[0]) / dx);
    if (dx < 0) k = Math.min(k, (12 - b[0]) / dx);
    if (dy > 0) k = Math.min(k, (608 - b[1]) / dy);
    if (dy < 0) k = Math.min(k, (12 - b[1]) / dy);
    return [b[0] + dx * k, b[1] + dy * k];
  }
  /** five porches, and one lamp that belongs to nobody. Beside the pin, so that both can be seen */
  private sketch(g: G, s: string, x: number, y: number, k: number) {
    if (k <= 0) return;
    const right = x < 760,
      S = 1.12;
    g.save();
    g.translate(x + (right ? 52 : -56), y - (y < (right ? 200 : 60) ? -44 : 34));
    g.scale(S, S);
    /* a patch of paper to draw on: pencil does not show on a printed lake */
    g.globalAlpha = 0.5 * smooth(0, 0.3, k);
    oval(g, 0, 0, 40, 34, '#f4edd8');
    g.globalAlpha = 1;
    const L: [P2[], number][] = [],
      add = (p: P2[], w = 2.4) => L.push([p, w]);
    if (s === 'porch') {
      // prettier-ignore
      add([[-26, 24], [26, 24]]);
      // prettier-ignore
      add([[-22, 24], [-22, -4]]);
      // prettier-ignore
      add([[22, 24], [22, -4]]);
      // prettier-ignore
      add([[-30, -4], [0, -24], [30, -4], [-30, -4]]);
      // prettier-ignore
      add([[0, -10], [0, -2]]);
    } else if (s === 'hook') {
      // prettier-ignore
      add([[-18, 26], [-18, -26]]);
      // prettier-ignore
      add([[-18, -20], [2, -26], [10, -16], [4, -8]]);
      // prettier-ignore
      add([[-26, 26], [-10, 26]]);
    } else if (s === 'door') {
      // prettier-ignore
      add([[-14, 26], [-14, -10], [12, -10], [12, 26]]);
      // prettier-ignore
      add([[6, 8], [7, 10]], 4);
      // prettier-ignore
      add([[-26, 26], [26, 26]]);
      // prettier-ignore
      add([[0, -22], [0, -16]]);
    } else if (s === 'booth') {
      // prettier-ignore
      add([[-26, 26], [26, 26]]);
      // prettier-ignore
      add([[-16, 26], [-16, -12]]);
      // prettier-ignore
      add([[16, 26], [16, -12]]);
      // prettier-ignore
      add([[-22, -12], [22, -12], [16, -22], [-16, -22], [-22, -12]]);
      // prettier-ignore
      add([[-10, 12], [10, 12], [10, -5], [-10, -5], [-10, 12]], 2);
    } else if (s === 'bulb') {
      // prettier-ignore
      add([[-30, 24], [30, 24]]);
      // prettier-ignore
      add([[-30, 14], [30, 14]]);
      // prettier-ignore
      add([[0, 14], [0, -8]]);
    }
    const n = L.length;
    L.forEach(([p, w], i) => {
      const q = clamp(k * (n + 1) - i);
      if (q <= 0) return;
      const m = Math.max(2, Math.ceil(p.length * q));
      for (let j = 1; j < m; j++) pen(g, p[j - 1], p[j], w, PENCIL, i * 7 + j, 0.8);
    });
    /* the light itself is yellow pencil */
    const [lx, ly] =
        s === 'porch' ? [0, 4] : s === 'hook' ? [4, 2] : s === 'door' ? [0, -14] : s === 'bulb' ? [0, -16] : s === 'booth' ? [0, 3.5] : [0, 4],
      q = smooth(0.6, 1, k);
    if (q > 0) {
      dot(g, lx, ly, 6.5 * q, '#e9a92c');
      g.beginPath();
      g.arc(lx, ly, 6.5, 0, TAU * q);
      g.lineWidth = 1.8;
      g.strokeStyle = PENCIL;
      g.stroke();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.3;
        // prettier-ignore
        line(g, [[lx + Math.cos(a) * 10, ly + Math.sin(a) * 10], [lx + Math.cos(a) * (10 + 6 * q), ly + Math.sin(a) * (10 + 6 * q)]], 2, '#d9962a', false);
      }
    }
    g.restore();
  }
  private ring(g: G, x: number, y: number) {
    const r = rng(5);
    g.save();
    g.translate(x, y);
    g.scale(1, 0.62);
    oval(g, 0, 0, 46, 46, 'rgba(120,76,34,.07)');
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(r.r(-1, 1), r.r(-1, 1), 46.5 + i * 0.9, r() * 2, r() * 2 + 4.9);
      g.lineWidth = r.r(1.4, 4);
      g.strokeStyle = `rgba(92,52,18,${r.r(0.2, 0.42)})`;
      g.stroke();
    }
    /* and two drops, because it was full */
    for (const [a, d, q] of [
      [0.5, 61, 4.4],
      [0.72, 70, 2.6],
    ]) {
      oval(g, Math.cos(a) * d, Math.sin(a) * d, q, q * 1.3, 'rgba(92,52,18,.4)');
    }
    g.restore();
  }
  private twine(g: G, a: P2, b: P2, sag: number, shake = 0) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = Math.hypot(dx, dy) || 1,
      n = 14,
      P: P2[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n,
        o = Math.sin(k * PI) * (shake * Math.sin(this.t * 95) + shake * 0.4 * Math.sin(this.t * 143 + k * 9));
      P.push([a[0] + dx * k - (dy / L) * o, a[1] + dy * k + (dx / L) * o + Math.sin(k * PI) * sag]);
    }
    g.save();
    g.translate(3, 6);
    line(g, P, 4, 'rgba(30,20,8,.24)');
    g.restore();
    line(g, P, 5.4, '#6b4a34');
    line(g, P, 3.6, '#f6eed8');
    g.setLineDash([6, 6]);
    g.lineCap = 'butt';
    g.beginPath();
    spline(g, P);
    g.lineWidth = 3.6;
    g.strokeStyle = '#c23b2a';
    g.stroke();
    g.setLineDash([]);
  }
  /** a pin with a glass head: the point is at x, y */
  private pin(g: G, x: number, y: number, c: string, lean: number, up = 0, s = 1) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    /* its shadow falls away from the light */
    g.save();
    g.globalAlpha = 0.3;
    // prettier-ignore
    line(g, [[up * 22, up * 16], [up * 22 + 20, up * 16 + 10]], 3, '#1a1408', false);
    oval(g, up * 22 + 24, up * 16 + 12, 9, 6, '#1a1408', 0.4);
    g.restore();
    g.translate(0, -up * 20);
    g.rotate(lean);
    // prettier-ignore
    line(g, [[0, 0], [0, -25]], 3.4, '#3a3630', false);
    // prettier-ignore
    line(g, [[-0.5, -2], [-0.5, -25]], 1.4, '#d7dad6', false);
    dot(g, 0, -33, 11.4, '#2a1a12');
    dot(g, 0, -33, 9.4, c);
    g.save();
    g.beginPath();
    g.arc(0, -33, 9.4, 0, TAU);
    g.clip();
    oval(g, 3, -27, 10, 7, 'rgba(30,10,10,.26)');
    g.restore();
    oval(g, -3, -37, 3.2, 2.3, 'rgba(255,255,255,.88)', -0.5);
    g.restore();
  }
  draw(g: G) {
    const { W, H, up } = this.r,
      n = this.ppl.length;
    g.save();
    box(g, 0, 0, W, H, 14);
    g.clip();
    g.drawImage(this.bg, 0, 0, W, H);
    if (this.gull >= 0) {
      /* somebody flies over, and the paint sees it */
      const k = this.gull,
        x = lerp(-60, W + 60, k),
        y = H * (0.86 - 0.3 * k),
        f = Math.sin(this.t * 7) * 7;
      g.save();
      for (const w of [9, 6.5, 4])
        // prettier-ignore
        line(g, [[x - 26, y + f], [x - 9, y - 5], [x, y], [x + 9, y - 5], [x + 26, y + f]], w, 'rgba(255,255,255,.22)');
      g.restore();
    }
    this.sheet(g);
    /* the wiper lies over its upper edge */
    // prettier-ignore
    line(g, [[W * 0.05, 40], [W * 0.68, up ? 96 : 104]], 9, '#1d2022', false);
    // prettier-ignore
    line(g, [[W * 0.05, 38], [W * 0.68, up ? 94 : 102]], 2.4, '#5b6364', false);
    /* strings and pins, in the open */
    g.save();
    this.onMap(g);
    const s = clamp(0.9 / this.m.s, 1, 1.45);
    for (let j = 0; j < this.pins.length; j++) {
      const p = this.pins[j],
        w = this.ppl[j],
        q = p.t < 0 ? 0 : Math.exp(-p.t * 4.2) * 9 + this.gust * 1.2;
      this.twine(g, w.from, [p.x, p.y], 0, q);
    }
    const w = this.ppl[this.i],
      hold = this.st === 'hold' || this.st === 'down',
      sag = Math.max(0, 60 - Math.hypot(this.ax - w.from[0], this.ay - w.from[1]) * 0.1) + this.lift * 14;
    if (hold) this.twine(g, w.from, [this.ax, this.ay - 20 * this.lift * s], sag * smooth(0, 0.3, this.k + 0.4), this.gust * 2);
    for (let j = 0; j < Math.min(this.i + 1, n); j++) {
      /* a brass tack where they stood */
      if (j === this.i && !hold && j >= this.pins.length) continue;
      const [x, y] = this.ppl[j].from;
      dot(g, x + 1.5, y + 2.5, 7, 'rgba(30,20,8,.35)');
      dot(g, x, y, 6.6, '#5a3c12');
      dot(g, x, y, 5.2, '#d9a63c');
      dot(g, x - 1.6, y - 1.8, 1.7, '#fff3c8');
    }
    for (let j = 0; j < this.pins.length; j++) {
      const p = this.pins[j],
        q = p.t < 0 ? 0 : Math.exp(-p.t * 6) * 0.28 * Math.sin(p.t * 46);
      this.pin(g, p.x, p.y, p.c, p.lean + q + this.gust * 0.05 * Math.sin(this.t * 17 + j), 0, s);
    }
    if (this.fell) {
      const f = this.fell,
        k = smooth(0, 0.22, f.t);
      if (f.t < 0.5) this.pin(g, f.x + k * 6, f.y + k * 4, f.c, k * 1.75 + (k >= 1 ? 0.08 * Math.sin(f.t * 40) : 0), 0, s);
    }
    this.rule(g);
    g.restore();
    this.padDraw(g);
    this.tinDraw(g, up);
    if (this.cup.on || !this.cup.held) this.cupDraw(g);
    /* her hand */
    const sk = SKIN.ada,
      sl = SLEEVE.ada,
      at = (x: number, y: number, rot: number, z: number, f: () => void, open = 0) => {
        for (const l of ['behind', 'front'] as const) {
          g.save();
          g.translate(x, y);
          g.rotate(rot);
          g.scale(z, z);
          pinchHand(g, l, { s: sk, sleeve: sl, open, len: 1900 });
          g.restore();
          if (l === 'behind') f();
        }
      };
    if (hold) {
      const [x, y] = this.to(this.ax, this.ay - (33 + 20 * this.lift) * s);
      at(x, y, this.r.up ? 0.3 : 0.72, 0.62, () => {
        g.save();
        this.onMap(g);
        this.pin(g, this.ax, this.ay, COLORS[this.i % COLORS.length], 0, this.lift, s);
        g.restore();
      });
    } else if (this.cup.held) {
      const c = this.cup;
      at(c.x + 44, c.y - 14 - c.up * 12, 0.35, 0.8, () => this.cupDraw(g));
    } else if (this.st === 'wind') {
      at(this.hand.x + 8, this.hand.y - 4, 0.5, 0.66, () => 0, 0.55);
    }
    g.restore();
  }
  /** the steel rule along the string, and the pencil that runs on */
  private rule(g: G) {
    if (this.st !== 'rule') return;
    const w = this.ppl[this.i],
      p = this.pins[this.i],
      dx = p.x - w.from[0],
      dy = p.y - w.from[1],
      L = Math.hypot(dx, dy),
      k = this.k;
    if (L < 70) return;
    const a = smooth(0, 0.16, k) * smooth(1.0, 0.74, k);
    if (a <= 0) return;
    const e = this.edge(w.from, [p.x, p.y]),
      q = smooth(0.15, 0.6, k),
      x = lerp(p.x, e[0], q),
      y = lerp(p.y, e[1], q);
    g.save();
    g.globalAlpha = a;
    g.translate(w.from[0], w.from[1]);
    g.rotate(Math.atan2(dy, dx));
    g.translate(L * 0.72 - 260, 7 + (1 - a) * 60);
    g.shadowColor = 'rgba(20,16,8,.5)';
    g.shadowBlur = 9;
    g.shadowOffsetY = 5;
    const z = g.createLinearGradient(0, 0, 0, 44);
    z.addColorStop(0, '#f1f3f0');
    z.addColorStop(0.25, '#b9bfbd');
    z.addColorStop(0.6, '#dfe3e0');
    z.addColorStop(1, '#8f9694');
    g.fillStyle = z;
    g.fillRect(0, 0, 620, 44);
    g.shadowColor = 'transparent';
    g.fillStyle = '#23282a';
    for (let i = 1; i < 62; i++) g.fillRect(i * 10, 0, 1.5, i % 5 ? 8 : 15);
    dot(g, 604, 24, 7, '#3b4244');
    g.restore();
    /* pencil */
    g.save();
    g.globalAlpha = a;
    g.translate(x, y);
    g.rotate(-0.7);
    // prettier-ignore
    for (const [o, l, c] of [[0, 14, '#2f2b28'], [12, 18, '#e2c290'], [28, 150, '#d9a02c'], [172, 16, '#b9bfbd'], [186, 16, '#d4817c']] as [number, number, string][]) {
      g.fillStyle = c;
      g.beginPath();
      if (o < 28) {
        g.moveTo(o, -o * 0.3);
        g.lineTo(o + l, -(o + l) * 0.3);
        g.lineTo(o + l, (o + l) * 0.3);
        g.lineTo(o, o * 0.3);
      } else g.rect(o, -8.4, l, 16.8);
      g.fill();
    }
    g.fillStyle = 'rgba(80,40,0,.3)';
    g.fillRect(28, 3, 144, 5.4);
    g.restore();
  }
  private padDraw(g: G) {
    const { x, y, w, h } = this.pad,
      { up, px } = this.r,
      f = this.pageT,
      /* what she had written before you came */
      page = (g: G, j: number) => {
        paper(g, 0, 0, w, h, 40 + j, '#f6efd9', 0.7);
        g.fillStyle = 'rgba(70,110,140,.26)';
        for (let i = 1; i < 14; i++) if (62 + i * 30 < h) g.fillRect(0, 62 + i * 30, w, 1.4);
        const q = this.ppl[j];
        if (!q) return;
        g.fillStyle = '#b32d20';
        g.font = `400 ${px(up ? 30 : 25)}px ${FONT.pen}`;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.fillText(`${j + 1}.`, 16, 62);
        g.fillStyle = '#22304e';
        word(g, q.who, 50, 53, w - 64, px(up ? 34 : 29), FONT.pen, 400, 'left');
        g.fillStyle = PENCIL;
        word(g, q.at, 50, 87, w - 60, px(up ? 23 : 18), FONT.ov, 600, 'left');
        g.fillStyle = '#22304e';
        let s = px(up ? 29 : 25),
          L: string[] = [];
        for (; s > 14; s -= 1) {
          g.font = `400 ${s}px ${FONT.pen}`;
          L = lines(g, q.said, w - 38);
          if (L.length * s * 1.24 < h - 200) break;
        }
        let Y = 128;
        g.textBaseline = 'alphabetic';
        g.textAlign = 'left';
        for (const l of L) {
          g.fillText(l, 20, Y);
          Y += s * 1.24;
        }
      },
      sheet = (j: number) => {
        g.drawImage((this.pages[j] ??= layer(w + 8, h + 8, (g) => (g.translate(4, 4), page(g, j)))), -4, -4, w + 8, h + 8);
        const q = this.ppl[j];
        if (!q) return;
        g.textBaseline = 'alphabetic';
        g.textAlign = 'left';
        /* and then she writes what she knows */
        const now = j === this.i && this.st === 'rule' ? smooth(0.7, 1.35, this.k) : j < this.i || this.st === 'end' ? 1 : 0;
        if (q.then && now > 0) {
          const Q = px(up ? 26 : 22);
          g.font = `400 ${Q}px ${FONT.pen}`;
          g.fillStyle = '#b32d20';
          const T = lines(g, q.then, w - 38),
            all = T.join('').length;
          let left = Math.ceil(all * now),
            y1 = h - 22 - (T.length - 1) * Q * 1.15;
          for (const l of T) {
            g.fillText(l.slice(0, Math.max(0, left)), 20, y1);
            left -= l.length;
            y1 += Q * 1.15;
          }
        }
      };
    g.save();
    g.translate(x, y);
    g.rotate(up ? -0.012 : 0.03);
    g.shadowColor = 'rgba(16,20,18,.55)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 8;
    g.fillStyle = '#5b4a34';
    box(g, -5, -4, w + 10, h + 12, 6);
    g.fill();
    g.shadowColor = 'transparent';
    sheet(this.i);
    /* the page before goes up and over the wire */
    if (f < 1 && this.i > 0) {
      const k = smooth(0, 1, f);
      g.save();
      g.transform(1, 0, 0.12 * Math.sin(k * PI), 1 - k * 1.06, 0, 0);
      sheet(this.i - 1);
      g.fillStyle = `rgba(40,26,10,${0.4 * k})`;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
    g.drawImage((this.wire ??= layer(w + 8, 32, (g) => (g.translate(4, 12), wire(g, w)))), -4, -12, w + 8, 32);
    g.restore();
  }
  /** pins in the lid of a cough drop tin */
  private tinDraw(g: G, up: boolean) {
    const [x, y] = this.tin,
      left = this.ppl.length - this.pins.length - (this.st === 'hold' || this.st === 'down' ? 1 : 0),
      s = up ? 1 : 0.9;
    g.save();
    g.translate(x, y);
    g.rotate(-0.1);
    g.scale(s, s);
    g.shadowColor = 'rgba(16,20,18,.5)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 6;
    box(g, -70, -46, 140, 92, 14);
    g.fillStyle = '#9c2f25';
    g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 3;
    g.strokeStyle = '#3f120d';
    g.stroke();
    box(g, -61, -37, 122, 74, 9);
    const q = g.createLinearGradient(0, -37, 30, 37);
    q.addColorStop(0, '#a9aca2');
    q.addColorStop(0.5, '#e3e4d9');
    q.addColorStop(1, '#8c9088');
    g.fillStyle = q;
    g.fill();
    g.strokeStyle = 'rgba(40,40,34,.6)';
    g.lineWidth = 2;
    g.stroke();
    const r = rng(6);
    for (let i = 0; i < this.ppl.length; i++) {
      const a = r.r(-0.9, 0.9) + (i % 2 ? PI : 0),
        X = -38 + i * 19 + r.r(-4, 4),
        Y = r.r(-14, 14);
      if (i < this.ppl.length - left) continue;
      g.save();
      g.translate(X, Y);
      g.rotate(a);
      // prettier-ignore
      line(g, [[0, 0], [0, 27]], 2.6, '#5a5c56', false);
      dot(g, 0, 0, 10, '#2a1a12');
      dot(g, 0, 0, 8.2, COLORS[i % COLORS.length]);
      oval(g, -2.6, -3, 2.6, 1.9, 'rgba(255,255,255,.85)', -0.5);
      g.restore();
    }
    g.restore();
  }
  private cupDraw(g: G) {
    const c = this.cup,
      hint = this.st === 'wind' && !c.held && this.windT > 1.6 ? Math.max(0, Math.sin(this.windT * 5)) : 0;
    g.save();
    g.translate(c.x, c.y - c.up * 16 - hint * 4);
    g.rotate(hint * 0.03 * Math.sin(this.windT * 21));
    g.save();
    g.translate(12 + c.up * 16, 40 + c.up * 26);
    oval(g, 0, 0, 56, 21, `rgba(14,18,16,${0.42 - 0.14 * c.up})`);
    g.restore();
    g.drawImage((this.mug ??= layer(132, 112, (g) => (g.translate(78, 54), mug(g)))), -78, -54, 132, 112);
    /* it steams, and the wind takes it */
    g.globalAlpha = 0.34;
    for (let i = 0; i < 3; i++) {
      const p: P2[] = [];
      for (let j = 0; j < 6; j++) {
        const k = j / 5;
        p.push([-16 + i * 15 + Math.sin(this.t * 1.7 + k * 5 + i * 2) * 8 * k + this.gust * 120 * k * k, -36 - k * 62 * (1 - this.gust * 0.45)]);
      }
      line(g, p, 6, 'rgba(255,255,255,.6)');
    }
    g.restore();
  }
  private pages: HTMLCanvasElement[] = [];
  private wire?: HTMLCanvasElement;
  private mug?: HTMLCanvasElement;
}
/** the wire that holds a pad together */
function wire(g: G, w: number) {
  for (let i = 0; i < Math.floor(w / 21); i++) {
    const X = 14 + i * 21;
    dot(g, X, 12, 4, '#3b3226');
    g.beginPath();
    g.arc(X, 2, 10, PI * 0.62, PI * 2.3);
    g.lineWidth = 3;
    g.strokeStyle = '#6d7576';
    g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = '#dfe4e2';
    g.stroke();
  }
}
/** a mug of blue enamel. It has been dropped before */
function mug(g: G) {
  /* handle */
  // prettier-ignore
  line(g, [[-38, -14], [-66, -10], [-64, 20], [-36, 22]], 15, '#1c2a38');
  // prettier-ignore
  line(g, [[-38, -14], [-66, -10], [-64, 20], [-36, 22]], 9, '#33557a');
  const body = () => {
    g.beginPath();
    g.moveTo(-46, -30);
    g.lineTo(-42, 34);
    g.quadraticCurveTo(0, 56, 42, 34);
    g.lineTo(46, -30);
    g.closePath();
  };
  body();
  const q = g.createLinearGradient(-46, 0, 46, 0);
  q.addColorStop(0, '#26435f');
  q.addColorStop(0.3, '#4a739c');
  q.addColorStop(0.7, '#33557a');
  q.addColorStop(1, '#1d3349');
  g.fillStyle = q;
  g.fill();
  g.save();
  g.clip();
  const r = rng(2);
  for (let i = 0; i < 90; i++) dot(g, r.r(-46, 46), r.r(-28, 52), r.r(0.7, 2.4), 'rgba(236,242,240,.75)');
  g.restore();
  body();
  g.lineWidth = 3.4;
  g.strokeStyle = '#141d27';
  g.stroke();
  oval(g, 0, -30, 47, 17, '#141d27');
  oval(g, 0, -30, 44, 14.6, '#e9ebe4');
  oval(g, 0, -28, 39, 11.6, '#3a2112');
  oval(g, -10, -31, 18, 4, 'rgba(180,130,84,.5)', -0.1);
}

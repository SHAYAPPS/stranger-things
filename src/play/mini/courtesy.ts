// The courtesy slides of the Lyric, 1933 to 1951: hand-tinted glass, written by the manager, Mr. Ormsby, who had been hurt by each of these things personally.
// Data and drawings. The game that uses them is slides.ts; a scene can paint one anywhere with `slideArt` or `slidePicture`.
import { box, fibres, ink, lines, ring, rng, thing, words, CAP, CP, OV, PM, TAU, type G, type Pts } from './bench';
/** what an audience does when it reads this */
export type Does =
  | 'hats'
  | 'leave'
  | 'hush'
  | 'sit'
  | 'count'
  | 'chew'
  | 'cry'
  | 'drop'
  | 'lean'
  | 'feet'
  | 'part'
  | 'look'
  | 'saucer'
  | 'walk'
  | 'turn'
  | 'close'
  | 'left'
  | 'down'
  | 'sigh'
  | 'tip'
  | 'talk';
export interface Slide {
  id: string;
  /** the large words, '/' where a line ends */
  a: string;
  /** the small ones */
  b: string;
  does: Does;
  /** two tints, middle and edge */
  col: [string, string];
  /** written by the projectionist himself, in a hurry */
  hand?: boolean;
  pic: (g: G) => void;
}
const K = '#fbeccb',
  I = (g: G, p: Pts, w = 3, o: any = {}) => ink(g, p, { w, col: K, seed: p.length + p[0][0], ...o }),
  T = (g: G, p: Pts, f: string | null = null, o: any = {}) => thing(g, p, f, { w: 2.8, col: K, seed: p.length + p[0][1], ...o }),
  dot = (g: G, x: number, y: number, r: number, c = K) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  },
  /** somebody seen from behind */
  back = (g: G, x: number, y: number, s: number, f: string | null = null) => {
    T(
      g,
      [
        [x - 15 * s, y + 26 * s],
        [x - 12 * s, y + 10 * s],
        [x, y + 6 * s],
        [x + 12 * s, y + 10 * s],
        [x + 15 * s, y + 26 * s],
      ],
      f,
    );
    T(g, ring(x, y - 3 * s, 8.4 * s, 9.6 * s, 10), f);
  };
/** a boot, its toe to the right */
const boot = (x: number, y: number, s: number, a: number): Pts =>
  [
    [-17, -25],
    [1, -25],
    [1, 5],
    [19, 13],
    [19, 25],
    [-18, 25],
  ].map(([u, v]) => [x + s * (u * Math.cos(a) - v * Math.sin(a)), y + s * (u * Math.sin(a) + v * Math.cos(a))]);
// every small picture stands around 0, 0 and is about 110 wide and 64 high
export const SLIDES: Slide[] = [
  {
    id: 'hats',
    a: 'PLEASE REMOVE/YOUR HATS',
    b: 'The lady with the pheasant knows who she is.',
    does: 'hats',
    col: ['#7a2c34', '#34101a'],
    pic: (g) => {
      T(g, ring(0, 20, 50, 9, 16), 'rgba(251,236,203,.16)');
      T(
        g,
        [
          [-24, 16],
          [-20, -2],
          [0, -7],
          [20, -2],
          [24, 16],
        ],
        'rgba(251,236,203,.2)',
      );
      /* the pheasant, which is asleep */
      T(
        g,
        [
          [-16, -6],
          [-8, -18],
          [8, -17],
          [18, -9],
          [48, -26],
          [22, -2],
          [4, 0],
        ],
        '#a8582c',
      );
      T(g, ring(-15, -20, 6.5, 6.5, 9), '#2f6a52');
      I(
        g,
        [
          [-21, -19],
          [-28, -17],
        ],
        3,
      );
      I(
        g,
        [
          [-17, -21],
          [-13, -21],
        ],
        2,
      );
    },
  },
  {
    id: 'intermission',
    a: 'INTERMISSION/FIVE MINUTES',
    b: 'Last week it was nine. We have spoken to Reino.',
    does: 'leave',
    col: ['#1f4a6a', '#0c1c30'],
    pic: (g) => {
      T(g, ring(0, 0, 31, 31, 18), 'rgba(251,236,203,.12)');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        I(
          g,
          [
            [Math.sin(a) * 25, -Math.cos(a) * 25],
            [Math.sin(a) * 29, -Math.cos(a) * 29],
          ],
          i % 3 ? 2 : 4,
        );
      }
      I(
        g,
        [
          [0, 0],
          [0, -20],
        ],
        4,
      );
      I(
        g,
        [
          [0, 0],
          [10, -17],
        ],
        3,
        { col: '#ffb454' },
      );
      dot(g, 0, 0, 3.5);
    },
  },
  {
    id: 'quiet',
    a: 'KINDLY/DO NOT TALK',
    b: 'The picture cannot hear you. We can.',
    does: 'hush',
    col: ['#2f5a3c', '#10241a'],
    pic: (g) => {
      /* a loon, the loudest thing on the lake, with a clothespin on it */
      T(
        g,
        [
          [-54, 17],
          [-36, 8],
          [-14, 4],
          [8, 8],
          [21, 20],
          [14, 31],
          [-12, 33],
          [-40, 29],
        ],
        '#14161a',
      );
      for (let i = 0; i < 15; i++) dot(g, -37 + (i % 6) * 8.4 + ((i / 6) | 0) * 4, 13 + ((i / 6) | 0) * 6.5 - Math.abs((i % 6) - 2.5) * -0.7, 1.9);
      T(
        g,
        [
          [2, 13],
          [4, -6],
          [2, -20],
          [10, -30],
          [23, -29],
          [31, -21],
          [25, -13],
          [21, -8],
          [22, 6],
          [18, 18],
        ],
        '#14161a',
      );
      for (const x of [5.5, 10, 14.5, 19])
        I(
          g,
          [
            [x, 0],
            [x + 0.4, 7],
          ],
          2.2,
        );
      T(
        g,
        [
          [29, -26],
          [54, -19],
          [30, -16],
        ],
        '#5c6068',
      );
      T(g, box(37, -34, 8, 26), '#d79a4e', { w: 2, soft: false });
      I(
        g,
        [
          [41, -33],
          [41, -9],
        ],
        1.6,
        { col: '#3a2412' },
      );
      dot(g, 19, -22, 2.7, '#e0452e');
    },
  },
  {
    id: 'seats',
    a: 'KINDLY TAKE/YOUR SEATS',
    b: 'The same ones as before.',
    does: 'sit',
    col: ['#6a4a1c', '#2a1a08'],
    pic: (g) => {
      for (const d of [-34, 0, 34]) {
        T(
          g,
          [
            [d - 13, 0],
            [d - 12, -26],
            [d, -31],
            [d + 12, -26],
            [d + 13, 0],
          ],
          '#8c2f34',
        );
        T(g, box(d - 14, 2, 28, 9), '#8c2f34', { soft: false });
        for (const s of [-13, 13])
          I(
            g,
            [
              [d + s, 0],
              [d + s, 30],
            ],
            3,
          );
      }
    },
  },
  {
    id: 'children',
    a: 'PLEASE COUNT/YOUR CHILDREN',
    b: 'We have had one left over since Tuesday.',
    does: 'count',
    col: ['#5a3a72', '#20122e'],
    pic: (g) => {
      [1.05, 0.9, 0.78, 0.64].forEach((s, i) => back(g, -54 + i * 24, 34 - 26 * s, s, 'rgba(251,236,203,.16)'));
      back(g, 58, 16, 0.7, 'rgba(255,180,84,.5)');
    },
  },
  {
    id: 'popcorn',
    a: 'POPCORN IS EATEN/WITH THE/MOUTH CLOSED',
    b: 'Five cents the bag. The bag is not eaten.',
    does: 'chew',
    col: ['#8a3a1c', '#36120a'],
    pic: (g) => {
      T(
        g,
        [
          [-20, -6],
          [20, -6],
          [15, 33],
          [-15, 33],
        ],
        '#c8502f',
        { soft: false },
      );
      for (const d of [-9, 0, 9])
        I(
          g,
          [
            [d * 1.1, -4],
            [d * 0.8, 31],
          ],
          3.4,
        );
      const r = rng(4);
      for (let i = 0; i < 13; i++) T(g, ring(-19 + ((i * 13) % 40), -9 - (i % 3) * 7 - r() * 3, 5.6, 5, 7), '#fbeccb', { w: 1.4, col: '#7a4a1c' });
      T(g, ring(37, -20, 5.6, 5, 7), '#fbeccb', { w: 1.4, col: '#7a4a1c' });
    },
  },
  {
    id: 'crying',
    a: 'A CRYING CHILD/MAY BE TAKEN/TO THE LOBBY',
    b: 'So may a crying husband.',
    does: 'cry',
    col: ['#2a4a7a', '#0e1a34'],
    pic: (g) => {
      T(g, ring(0, 2, 23, 28, 14), 'rgba(251,236,203,.16)');
      I(
        g,
        [
          [-16, 13],
          [-7, 8],
          [0, 11],
          [7, 8],
          [16, 13],
        ],
        6,
      );
      for (const d of [-1, 1]) {
        I(
          g,
          [
            [d * 13, -9],
            [d * 8, -6],
            [d * 4, -8],
          ],
          2.6,
        );
        I(
          g,
          [
            [d * 15, -16],
            [d * 5, -19],
          ],
          2.6,
        );
        for (let i = 0; i < 3; i++)
          T(
            g,
            [
              [d * (13 + i * 8), -3 + i * 9],
              [d * (16 + i * 8), 5 + i * 9],
              [d * (11 + i * 8), 5 + i * 9],
            ],
            '#8fd0f0',
            { w: 1.2 },
          );
      }
    },
  },
  {
    id: 'villain',
    a: 'DO NOT/THROW THINGS/AT THE VILLAIN',
    b: 'He is a picture. The screen was ninety dollars.',
    does: 'drop',
    col: ['#3c3c44', '#121218'],
    pic: (g) => {
      /* the picture is still on, and there is a hole in it, in the shape of a boot, where his face was */
      T(g, box(-62, -33, 88, 65), 'rgba(251,236,203,.8)', { soft: false });
      T(
        g,
        [
          [-50, 31],
          [-44, 18],
          [-19, 12],
          [6, 18],
          [12, 31],
        ],
        '#3a3f58',
        { col: '#1c1a20', w: 2 },
      );
      T(
        g,
        [
          [-26, 14],
          [-19, 27],
          [-12, 14],
        ],
        '#fbeccb',
        { col: '#1c1a20', w: 1.6, soft: false },
      );
      T(g, ring(-19, -7, 17, 20, 14), '#b3a88f', { col: '#1c1a20', w: 2 });
      T(g, boot(-19, -7, 0.62, 0.1), '#0c0a0e', { col: '#1c1a20', w: 2.4, soft: false });
      for (const [x, y, u, v] of [
        [-26, -24, -32, -31],
        [-6, 2, 3, 0],
        [-26, 8, -34, 12],
      ])
        I(
          g,
          [
            [x, y],
            [u, v],
          ],
          1.8,
          { col: '#1c1a20' },
        );
      /* and here comes the other one */
      T(g, boot(52, -2, 0.68, 0.32), '#7a5434', { soft: false });
      for (const y of [-12, 2, 15])
        I(
          g,
          [
            [74, y],
            [88, y - 2],
          ],
          2,
        );
    },
  },
  {
    id: 'before',
    a: 'HAVE YOU/SEEN IT BEFORE?',
    b: 'Please do not warn the others.',
    does: 'lean',
    col: ['#6a2a4a', '#260e1c'],
    pic: (g) => {
      /* somebody behind a door */
      T(g, box(-24, -33, 48, 66), 'rgba(251,236,203,.1)', { soft: false });
      T(
        g,
        [
          [0, -20],
          [11, -12],
          [7, 0],
          [12, 20],
          [-12, 20],
          [-7, 0],
          [-11, -12],
        ],
        '#0c0608',
      );
      T(g, ring(0, -9, 6.6, 4.6, 9), '#fbeccb', { w: 1 });
      dot(g, 1.5, -9, 2.6, '#1a1014');
    },
  },
  {
    id: 'boots',
    a: 'LEAVE THE MINE/OUTSIDE',
    b: 'There is a scraper to the left of the door.',
    does: 'feet',
    col: ['#5a4030', '#22140c'],
    pic: (g) => {
      for (const d of [-24, 14])
        T(
          g,
          [
            [d - 10, -26],
            [d + 8, -26],
            [d + 8, 4],
            [d + 26, 12],
            [d + 26, 24],
            [d - 11, 24],
          ],
          '#3a2a20',
          { soft: false },
        );
      for (const d of [-24, 14])
        for (const y of [-14, -4])
          I(
            g,
            [
              [d - 6, y],
              [d + 6, y - 3],
            ],
            2.2,
          );
      const r = rng(2);
      for (let i = 0; i < 16; i++) dot(g, r.r(-46, 50), 28 + r.r(0, 6), r.r(1, 3.4), '#a8784a');
    },
  },
  {
    id: 'backrow',
    a: 'THE BACK ROW IS/PART OF/THE THEATER',
    b: 'You can be seen from the booth. Reino says hello.',
    does: 'part',
    col: ['#7a2c4c', '#2c0e1c'],
    pic: (g) => {
      back(g, -9, 2, 1.1, 'rgba(251,236,203,.16)');
      back(g, 11, 4, 1, 'rgba(255,180,84,.25)');
      T(
        g,
        [
          [2, -26],
          [-5, -34],
          [-1, -38],
          [2, -34],
          [5, -38],
          [9, -34],
        ],
        '#e0503a',
        { w: 1.6 },
      );
      I(
        g,
        [
          [-58, 33],
          [58, 33],
        ],
        4,
      );
    },
  },
  {
    id: 'glove',
    a: 'FOUND:/ONE GLOVE, LEFT',
    b: 'Lost: one glove, left. We feel there may be a way.',
    does: 'look',
    col: ['#2c5a5c', '#0e2224'],
    pic: (g) => {
      T(
        g,
        [
          [-14, 32],
          [-15, 6],
          [-30, -6],
          [-26, -13],
          [-13, -5],
          [-14, -26],
          [-7, -28],
          [-4, -9],
          [-3, -33],
          [4, -33],
          [5, -9],
          [9, -28],
          [16, -26],
          [15, 8],
          [14, 32],
        ],
        '#8c2f34',
        { soft: false },
      );
      for (const y of [18, 24])
        I(
          g,
          [
            [-13, y],
            [13, y],
          ],
          2,
        );
    },
  },
  {
    id: 'dishes',
    a: 'TUESDAY IS/DISH NIGHT',
    b: 'This week the saucer. Have patience for the cup.',
    does: 'saucer',
    col: ['#4a5a2c', '#1a220e'],
    pic: (g) => {
      T(g, ring(0, 20, 46, 11, 18), 'rgba(251,236,203,.3)');
      T(g, ring(0, 18, 20, 4.6, 14), null, { w: 2 });
      g.save();
      g.setLineDash([5, 6]);
      g.strokeStyle = K;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-20, -20);
      g.quadraticCurveTo(-18, 12, 0, 13);
      g.quadraticCurveTo(18, 12, 20, -20);
      g.closePath();
      g.moveTo(20, -12);
      g.bezierCurveTo(36, -14, 34, 6, 15, 4);
      g.stroke();
      g.restore();
    },
  },
  {
    id: 'fire',
    a: 'IN CASE OF FIRE,/WALK',
    b: 'In case of no fire, also walk.',
    does: 'walk',
    col: ['#8a3012', '#300c04'],
    pic: (g) => {
      T(
        g,
        [
          [0, -34],
          [9, -14],
          [20, -2],
          [18, 20],
          [0, 30],
          [-18, 20],
          [-19, 0],
          [-8, -8],
        ],
        '#e0762a',
      );
      T(
        g,
        [
          [2, -8],
          [9, 8],
          [6, 24],
          [-7, 24],
          [-9, 8],
        ],
        '#ffd07a',
        { w: 1.6 },
      );
      for (const d of [-1, 1])
        I(
          g,
          [
            [d * 34, 24],
            [d * 44, 24],
            [d * 44, 14],
          ],
          3.4,
          { soft: false },
        );
    },
  },
  {
    id: 'broken',
    a: 'ONE MOMENT,/PLEASE',
    b: 'The film has broken. So has Reino.',
    does: 'turn',
    col: ['#3a3a34', '#141410'],
    hand: true,
    pic: (g) => {
      for (const d of [-1, 1]) {
        g.save();
        g.translate(d * 36, d * 3);
        g.rotate(d * 0.14);
        T(
          g,
          d < 0
            ? [
                [-34, -15],
                [24, -15],
                [16, -5],
                [26, 3],
                [18, 15],
                [-34, 15],
              ]
            : [
                [-22, -15],
                [34, -15],
                [34, 15],
                [-26, 15],
                [-16, 4],
                [-27, -5],
              ],
          '#17141a',
          { soft: false },
        );
        for (let i = -2; i < 3; i++) for (const y of [-10.5, 7]) ((g.fillStyle = K), g.fillRect(i * 11 - 3, y, 5, 4));
        g.restore();
      }
    },
  },
  {
    id: 'heat',
    a: 'THIS THEATER/IS HEATED BY/ITS PATRONS',
    b: 'Kindly sit closer together.',
    does: 'close',
    col: ['#7a4418', '#2c1406'],
    pic: (g) => {
      for (const x of [-34, -17, 0, 17, 34]) back(g, x, 6, 0.95, 'rgba(251,236,203,.14)');
      /* one scarf for all of them */
      I(
        g,
        [
          [-52, 14],
          [-34, 11],
          [-17, 15],
          [0, 11],
          [17, 15],
          [34, 11],
          [54, 20],
        ],
        8,
        { col: '#c8402a' },
      );
      for (const x of [-24, 0, 24])
        I(
          g,
          [
            [x, -18],
            [x + 4, -24],
            [x - 3, -30],
            [x + 2, -36],
          ],
          2,
        );
    },
  },
  {
    id: 'organ',
    a: 'MRS. ORMSBY/WILL NOW PLAY/THE ORGAN',
    b: 'Please do not help.',
    does: 'left',
    col: ['#4a2c6a', '#180c28'],
    pic: (g) => {
      [22, 32, 42, 54, 42, 32, 22].forEach((h, i) => {
        const x = -39 + i * 13;
        T(
          g,
          [
            [x - 5, 28],
            [x - 5, 28 - h],
            [x, 23 - h],
            [x + 5, 28 - h],
            [x + 5, 28],
          ],
          '#b08d4a',
          { soft: false },
        );
        I(
          g,
          [
            [x - 2.5, 18],
            [x + 2.5, 18],
          ],
          3,
          { col: '#1a1014' },
        );
      });
      I(
        g,
        [
          [-52, 31],
          [52, 31],
        ],
        4,
      );
    },
  },
  {
    id: 'feet',
    a: 'FEET BELONG/ON THE FLOOR',
    b: 'Both of them, Mr. Laine.',
    does: 'down',
    col: ['#2c5a4a', '#0c221a'],
    pic: (g) => {
      for (const d of [-20, 20]) {
        T(
          g,
          [
            [d - 11, 28],
            [d - 13, -8],
            [d - 10, -28],
            [d, -34],
            [d + 10, -28],
            [d + 13, -8],
            [d + 11, 28],
            [d, 32],
          ],
          '#3a2a20',
        );
        I(
          g,
          [
            [d - 11, 8],
            [d + 11, 8],
          ],
          2.6,
        );
        /* a hole in one of them */
        if (d > 0) T(g, ring(d, -14, 6, 7, 9), '#c9a080', { w: 1.8 });
      }
    },
  },
  {
    id: 'newsreel',
    a: 'THE MANAGEMENT/REGRETS/THE NEWSREEL',
    b: 'It will be shown again on Friday.',
    does: 'sigh',
    col: ['#34485a', '#101a24'],
    pic: (g) => {
      /* a dam, with a ribbon on it, and a very small man with very large scissors */
      T(
        g,
        [
          [-52, -20],
          [30, -20],
          [38, 30],
          [-52, 30],
        ],
        'rgba(251,236,203,.2)',
        { soft: false },
      );
      for (let i = 0; i < 4; i++)
        I(
          g,
          [
            [-42 + i * 19, -20],
            [-40 + i * 20, 30],
          ],
          2,
        );
      I(
        g,
        [
          [-52, -8],
          [-20, -4],
          [8, -9],
          [34, -5],
        ],
        5,
        { col: '#c8402a' },
      );
      back(g, 50, 16, 0.62, '#17141a');
      I(
        g,
        [
          [44, 12],
          [30, 0],
        ],
        2.4,
      );
      I(
        g,
        [
          [44, 14],
          [28, 8],
        ],
        2.4,
      );
    },
  },
  {
    id: 'thanks',
    a: 'THANK YOU FOR/EIGHTEEN YEARS',
    b: 'The new house is up the hill. Bring everybody.',
    does: 'tip',
    col: ['#22324c', '#0a101c'],
    pic: (g) => {
      T(
        g,
        [
          [-34, 31],
          [-34, -14],
          [0, -31],
          [34, -14],
          [34, 31],
        ],
        'rgba(251,236,203,.1)',
        { soft: false },
      );
      T(g, box(-40, -4, 80, 12), '#8c2f34', { soft: false });
      words(g, 'LYRIC', 0, 6, { px: 11, font: OV, wt: 800, col: K, align: 'center' });
      T(g, box(-10, 12, 20, 19), '#ffc870', { soft: false });
      for (let i = 0; i < 5; i++) dot(g, -32 + i * 16, 11, 1.8, '#ffd07a');
    },
  },
];
export const slideOf = (id: string) => SLIDES.find((s) => s.id === id);
/** the part of the glass with a picture on it, on a slide of 400 by 300 */
export const INNER = [17, 17, 366, 266];
/**
 * A slide as it lies in the hand: 400 by 300, bound in black paper, a number on it, and a red dot in the corner that says which way round it goes.
 * `bare` paints only the picture, without the binding (that is what gets through to the screen).
 */
export function slideArt(g: G, s: Slide | null, o: { bare?: boolean; n?: number } = {}) {
  const [x, y, w, h] = INNER;
  g.save();
  if (!o.bare) {
    g.fillStyle = '#17130f';
    g.beginPath();
    g.roundRect(0, 0, 400, 300, 4);
    g.fill();
    fibres(g, 0, 0, 400, 300, 9, 0.6);
  }
  g.beginPath();
  g.roundRect(x, y, w, h, o.bare ? 0 : 9);
  g.save();
  g.clip();
  if (s) {
    const c = g.createRadialGradient(200, 130, 20, 200, 150, 250);
    c.addColorStop(0, s.col[0]);
    c.addColorStop(1, s.col[1]);
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    /* tint, laid on with a small brush by somebody with a cold */
    const r = rng(s.id.length * 31 + s.a.length);
    for (let i = 0; i < 46; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,240,210,${r.r(0.01, 0.045)})` : `rgba(0,0,0,${r.r(0.02, 0.07)})`;
      g.beginPath();
      g.ellipse(x + r() * w, y + r() * h, r.r(18, 80), r.r(6, 18), r.r(-0.3, 0.3), 0, TAU);
      g.fill();
    }
    if (s.hand) {
      words(g, s.a.replace('/', '\n'), 200, 154, { px: 47, font: PM, col: K, align: 'center', lh: 1.02, rot: -0.02 });
    } else {
      for (const [k, wd] of [
        [10, 2.4],
        [16, 1.2],
      ])
        ink(g, box(x + k, y + k, w - 2 * k, h - 2 * k), { w: wd, col: 'rgba(251,236,203,.75)', soft: false, close: true, wob: 0.5, seed: k });
      for (const [X, Y] of [
        [x + 16, y + 16],
        [x + w - 16, y + 16],
        [x + 16, y + h - 16],
        [x + w - 16, y + h - 16],
      ])
        thing(g, ring(X, Y, 6.5, 6.5, 8), s.col[1], { w: 1.8, col: K });
      const ls = s.a.split('/');
      let px = ls.length > 2 ? 31 : 38;
      g.font = `400 ${px}px ${CAP}`;
      const m = Math.max(...ls.map((l) => g.measureText(l).width));
      px = Math.min(px, (px * 312) / m);
      const top = 122 + (ls.length > 2 ? 9 : 22);
      ls.forEach((l, i) => words(g, l, 200, top + i * px * 1.08, { px, font: CAP, col: K, align: 'center' }));
    }
    g.save();
    g.translate(200, s.hand ? 68 : 76);
    s.pic(g);
    g.restore();
    g.font = `700 18px ${CP}`;
    const f = s.hand ? PM : CP,
      n = lines(g, s.b, 322).length;
    words(g, s.b, 200, n > 1 ? 232 : 243, {
      px: s.hand ? 20 : 18,
      font: f,
      wt: s.hand ? 400 : 700,
      col: '#ffd99a',
      align: 'center',
      max: 322,
      lh: 1.12,
    });
  } else {
    /* clear glass */
    const c = g.createLinearGradient(x, y, x + w, y + h);
    c.addColorStop(0, 'rgba(214,232,226,.4)');
    c.addColorStop(0.5, 'rgba(180,206,200,.2)');
    c.addColorStop(1, 'rgba(214,232,226,.34)');
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  g.restore();
  if (!o.bare) {
    ink(g, box(x, y, w, h), { w: 1.6, col: 'rgba(0,0,0,.7)', soft: false, close: true });
    /* the dot goes under the thumb */
    g.fillStyle = '#d8341f';
    g.beginPath();
    g.arc(17, 283, 10, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,.55)';
    g.lineWidth = 1.4;
    g.stroke();
    if (o.n) {
      g.fillStyle = PAPER_;
      g.fillRect(357, 3, 36, 20);
      words(g, String(o.n), 375, 18.5, { px: 16, font: CP, wt: 700, col: '#23345c', align: 'center' });
    }
  }
  g.restore();
}
const PAPER_ = '#e9dab4';
// ---- dirt: what thirty-five years in a cupboard do to a piece of glass
/** dust, a hair, and the thumb of somebody who had been eating. On a slide of 400 by 300 */
export function dirtArt(g: G, seed: number, k = 1) {
  const r = rng(seed * 17 + 3),
    [x, y, w, h] = INNER;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  for (let i = 0; i < 26; i++) {
    const X = x + r() * w,
      Y = y + r() * h,
      R = r.r(30, 105),
      c = g.createRadialGradient(X, Y, 0, X, Y, R);
    c.addColorStop(0, `rgba(176,160,128,${0.36 * k})`);
    c.addColorStop(1, 'rgba(176,160,128,0)');
    g.fillStyle = c;
    g.fillRect(X - R, Y - R, R * 2, R * 2);
  }
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${r() < 0.7 ? '206,192,158' : '30,24,18'},${r.r(0.2, 0.75) * k})`;
    g.beginPath();
    g.arc(x + r() * w, y + r() * h, r.r(0.4, 1.9), 0, TAU);
    g.fill();
  }
  /* the thumb */
  const tx = r.r(110, 290),
    ty = r.r(90, 210),
    a = r.r(-0.7, 0.7);
  g.translate(tx, ty);
  g.rotate(a);
  g.strokeStyle = `rgba(214,202,172,${0.62 * k})`;
  for (let i = 1; i < 11; i++) {
    g.lineWidth = 2.2;
    g.beginPath();
    for (let j = 0; j <= 30; j++) {
      const q = (j / 30) * TAU,
        R = i * 3.5 * (1 + 0.07 * Math.sin(q * 3 + i));
      if (Math.sin(q * 5 + i * 1.7) > 0.86) {
        g.stroke();
        g.beginPath();
        continue;
      }
      g.lineTo(Math.cos(q) * R * 0.78, Math.sin(q) * R * 1.06 - i);
    }
    g.stroke();
  }
  g.rotate(-a);
  /* a hair */
  g.strokeStyle = `rgba(20,14,10,${0.8 * k})`;
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(r.r(-110, -50), r.r(-50, 40));
  g.bezierCurveTo(-20, r.r(-70, 0), 40, r.r(0, 70), r.r(60, 110), r.r(-40, 40));
  g.stroke();
  g.restore();
}
/** a slide as it falls on the screen, for `cast()` or a wall: 512 by 384, dirt and all. `sx, sy` = -1 when it is in the wrong way round */
export function slidePicture(
  s: Slide | null,
  o: { sx?: number; sy?: number; dirt?: CanvasImageSource | null; over?: ((g: G) => void) | null; to?: HTMLCanvasElement } = {},
) {
  const c = o.to ?? document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d')!,
    [x, y, w, h] = INNER;
  g.fillStyle = '#f4f0e2';
  g.fillRect(0, 0, 512, 384);
  g.translate(256, 192);
  g.scale(((o.sx ?? 1) * 512) / w, ((o.sy ?? 1) * 384) / h);
  g.translate(-x - w / 2, -y - h / 2);
  slideArt(g, s, { bare: true });
  if (!s) {
    g.fillStyle = 'rgba(255,250,236,.9)';
    g.fillRect(x, y, w, h);
  }
  o.over?.(g);
  if (o.dirt) g.drawImage(o.dirt, 0, 0, 400, 300);
  return c;
}

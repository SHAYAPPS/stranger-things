// What each of them put down for a minute, small, in the hand it came from. The things to find are in src/play/finds; these are what you see in
// somebody's hand once theirs has been found. Until then the same hand is held out, open and empty.
import type { Builder } from '../../gfx/builder';
import { PI, TAU } from '../../core/util';
import { matt, shiny } from './common';
/** how an arm is held. Three numbers are a place for the hand: to their left, up and forward, in parts of their height */
export type Arm = 'down' | 'open' | 'lap' | 'hip' | 'point' | 'high' | 'ear' | 'mic' | 'load' | 'staff' | 'up' | [number, number, number];
export interface Left {
  hand: 'R' | 'L';
  /** the arm once the thing is in the hand, if it is not simply still held out */
  arm?: Arm;
  /**
   * `palm`: drawn as if it lay on a table in front of them: x to their left, y up, z away from them, 0 in the middle of the palm.
   * `hang`: from the closed hand straight down, `chest`: pinned on
   */
  how?: 'palm' | 'hang' | 'chest';
  /** `tag` paints a picture from the people's sheet, `h` is how high the hand is above the ground */
  draw: (q: Builder, tag: (t: any, x: number, y: number, z: number, w: number, h: number) => void, h: number) => void;
}
const PAPER = '#efe7d3',
  PEN = '#3a4a6a';
/** a sheet with lines on it, a little curled at the far end */
const sheet = (
  q: Builder,
  w: number,
  d: number,
  o: { c?: string; head?: string; n?: number; pen?: string; z?: number; last?: string; struck?: boolean } = {},
) => {
  const z = o.z ?? 0.03;
  q.use(matt(), o.c || PAPER);
  q.surf(1, 4, (u, v) => [(u - 0.5) * w, 0.006 + 0.03 * Math.pow(v, 3) * d * 4, z + (0.5 - v) * -d], {});
  q.surf(1, 4, (u, v) => [(u - 0.5) * w, 0.0045 + 0.03 * Math.pow(v, 3) * d * 4, z + (0.5 - v) * -d], { flip: true });
  const line = (k: number, len: number, c: string, t = 0.0035) => {
    q.use(matt(), c);
    const v = 1 - k,
      y = 0.0068 + 0.03 * Math.pow(v, 3) * d * 4;
    q.box(-w * 0.42 + (len * w) / 2, y, z + (0.5 - v) * -d, len * w, 0.0006, t);
  };
  if (o.head) line(0.09, 0.84, o.head, 0.012);
  const n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const k = 0.22 + (i / n) * 0.7,
      last = i === n - 1 && o.last;
    line(k, [0.7, 0.52, 0.8, 0.6, 0.44][i % 5], last ? o.last! : o.pen || PEN);
    if (o.struck && i < n - 1) line(k - 0.012, 0.8, '#b03028', 0.002);
  }
};
const book = (q: Builder, w: number, h: number, d: number, c: string) => {
  q.use(matt(), '#e8e0cc');
  q.box(0, 0.005, 0.03, w - 0.008, h - 0.004, d - 0.008);
  q.use(matt(), c);
  q.box(0, 0.003, 0.03, w, 0.003, d);
  q.box(0, h, 0.03, w, 0.003, d);
  q.box(w / 2 - 0.002, 0.003, 0.03, 0.004, h, d);
};
export const LEFT: Record<number, Left> = {
  // Walter: a folding rule, not quite folded
  1952: {
    hand: 'R',
    draw(q) {
      q.use(matt(), '#e2c04a');
      let x = -0.05,
        z = -0.04;
      for (let i = 0; i < 6; i++) {
        const nx = i % 2 ? -0.05 : 0.07,
          nz = z + 0.03;
        q.bar(x, 0.008 + i * 0.002, z, nx, 0.008 + i * 0.002, nz, 0.006, 4);
        x = nx;
        z = nz;
      }
      q.use(shiny(), '#c8a45a');
      q.sphere(-0.05, 0.014, -0.04, 0.007, 0.004, 0.007, 7, 4);
    },
  },
  // Eino: the burner of a lamp, and the matches
  1953: {
    hand: 'R',
    draw(q) {
      q.use(shiny(), '#c89a48');
      q.lathe(
        0,
        0.004,
        0.02,
        [
          [0.001, 0],
          [0.026, 0],
          [0.03, 0.01],
          [0.026, 0.022],
          [0.036, 0.034],
          [0.034, 0.046],
          [0.012, 0.056],
          [0.012, 0.062],
          [0.001, 0.062],
        ],
        14,
      );
      q.bar(0.024, 0.02, 0.02, 0.058, 0.02, 0.02, 0.003, 5);
      q.push()
        .t(0.06, 0.02, 0.02)
        .rz(PI / 2);
      q.cyl(0, 0, 0, 0.01, 0.01, 0.004, 10);
      q.pop();
      q.use(matt(), '#efe7d3');
      q.box(0, 0.064, 0.02, 0.014, 0.008, 0.003);
      q.use(matt(), '#8a3226');
      q.box(-0.05, 0.004, 0.03, 0.034, 0.012, 0.052);
      q.use(matt(), '#e8dcc0');
      q.box(-0.05, 0.016, 0.03, 0.028, 0.0008, 0.044);
    },
  },
  // Mabel: gravy, for 40
  1954: { hand: 'L', draw: (q) => sheet(q, 0.127, 0.076, { c: '#f4ecd8', head: '#b8483a', n: 4, pen: '#5a4a3a' }) },
  // Harold: the glass off a telephone pole
  1955: {
    hand: 'R',
    draw(q) {
      q.use(shiny(), '#3f9a78');
      q.lathe(
        0,
        0.004,
        0.02,
        [
          [0.034, 0],
          [0.037, 0.016],
          [0.03, 0.03],
          [0.034, 0.042],
          [0.033, 0.062],
          [0.024, 0.068],
          [0.027, 0.084],
          [0.018, 0.096],
          [0.001, 0.099],
        ],
        18,
      );
      q.col('#8ad8b4');
      q.sphere(0.012, 0.076, 0.036, 0.006, 0.012, 0.004, 6, 5);
    },
  },
  // Miss Aalto: the letter was finished long ago. Now it has its stamp
  1956: {
    hand: 'R',
    draw(q) {
      q.use(matt(), '#7a4a86');
      q.box(0.058, 0.0105, 0.052, 0.022, 0.001, 0.026);
      q.use(matt(), '#d8c8e0');
      q.box(0.058, 0.0116, 0.052, 0.013, 0.0006, 0.017);
    },
  },
  1957: { hand: 'R', draw: (q) => sheet(q, 0.11, 0.14, { c: '#e8d890', head: '#4a5a4a', n: 4 }) },
  // Joseph: a tin cup
  1958: {
    hand: 'R',
    draw(q) {
      q.use(shiny(), '#b8bcb4');
      q.lathe(
        0,
        0.004,
        0.02,
        [
          [0.034, 0],
          [0.041, 0.078],
          [0.043, 0.08],
          [0.039, 0.08],
          [0.032, 0.012],
          [0.001, 0.012],
        ],
        16,
      );
      q.tube(
        [
          [0.038, 0.07, 0.02],
          [0.066, 0.064, 0.02],
          [0.064, 0.034, 0.02],
          [0.036, 0.024, 0.02],
        ],
        0.0035,
        5,
      );
      q.use(matt(), '#4a2e1c');
      q.cyl(0, 0.017, 0.02, 0.034, 0.034, 0.001, 14);
    },
  },
  // George: twenty-five of them, still
  1959: {
    hand: 'R',
    draw(q) {
      q.use(matt(), '#c8502f');
      q.box(0, 0.004, 0.03, 0.105, 0.062, 0.1, { r: 0.003 });
      q.use(matt(), '#e8c85a');
      q.box(0, 0.026, 0.03, 0.1065, 0.024, 0.1015);
      q.use(matt(), '#2a2622');
      q.box(0, 0.034, 0.0805, 0.05, 0.006, 0.0012);
    },
  },
  // Betty: one flash bulb, never used
  1960: {
    hand: 'R',
    draw(q) {
      q.push()
        .t(0, 0.022, 0.0)
        .rx(PI / 2 - 0.2);
      q.use(shiny(), '#c8a45a');
      q.cyl(0, -0.012, 0, 0.0085, 0.0095, 0.024, 10);
      q.use(shiny(), '#dbe8ee');
      q.lathe(
        0,
        0.01,
        0,
        [
          [0.009, 0],
          [0.02, 0.018],
          [0.023, 0.034],
          [0.017, 0.05],
          [0.001, 0.057],
        ],
        14,
      );
      q.pop();
    },
  },
  // Arvo: a caulking mallet, the head bound with iron
  1961: {
    hand: 'R',
    arm: 'load',
    how: 'hang',
    draw(q) {
      q.use(matt(), '#b98a54');
      q.bar(0, 0.1, 0, 0, -0.2, 0.02, 0.012, 8);
      q.push()
        .t(0, -0.2, 0.02)
        .rx(PI / 2 + 0.1);
      q.use(matt(), '#7a5230');
      q.cyl(0, -0.13, 0, 0.026, 0.026, 0.26, 12);
      q.use(matt(), '#3a3834');
      for (const y of [-0.12, -0.06, 0.05, 0.11]) q.cyl(0, y, 0, 0.029, 0.029, 0.014, 12);
      q.pop();
    },
  },
  // Ruth Ann: one pie, two forks
  1962: {
    hand: 'L',
    draw(q) {
      sheet(q, 0.09, 0.15, { c: '#cfe0c4', head: '#3a6a4a', n: 3, pen: '#2a2a2a' });
      q.use(matt(), '#d8b83c');
      q.bar(0.05, 0.012, -0.03, 0.055, 0.012, 0.09, 0.0035, 6);
    },
  },
  1963: {
    hand: 'R',
    draw(q) {
      book(q, 0.1, 0.018, 0.15, '#2c3c5a');
      q.use(matt(), '#b03028');
      q.box(0.03, 0.0215, 0.03, 0.006, 0.001, 0.152);
    },
  },
  // Francis: a fork from the Blue Heron
  1964: {
    hand: 'R',
    draw(q) {
      q.use(shiny(), '#c8ccc8');
      q.bar(0, 0.01, -0.07, 0, 0.014, 0.05, 0.004, 5);
      q.box(0, 0.012, 0.066, 0.022, 0.003, 0.03);
      for (let i = 0; i < 4; i++) q.bar(-0.0093 + i * 0.0062, 0.0135, 0.08, -0.0093 + i * 0.0062, 0.02, 0.118, 0.0016, 4);
    },
  },
  // Peggy: the last thing in it is a loon
  1965: {
    hand: 'R',
    draw(q) {
      book(q, 0.1, 0.022, 0.16, '#4a6a3c');
      q.use(matt(), '#d8b83c');
      q.bar(-0.02, 0.028, -0.03, 0.03, 0.028, 0.08, 0.0035, 6);
    },
  },
  1966: { hand: 'R', draw: (q) => sheet(q, 0.14, 0.21, { n: 9, struck: true, last: '#1c1a18' }) },
  1967: {
    hand: 'R',
    draw(q) {
      q.use(matt(), '#d8c48a');
      q.box(0, 0.006, 0.04, 0.066, 0.0014, 0.15);
      q.use(matt(), '#3f6a4a');
      q.box(0, 0.0076, 0.098, 0.066, 0.0006, 0.026);
      q.use(matt(), '#4a3a2a');
      for (let i = 0; i < 3; i++) q.box(0, 0.0076, 0.0 + i * 0.022, 0.05, 0.0006, 0.004);
      q.use(matt(), '#8a7a4a');
      q.box(0, 0.0076, 0.074, 0.066, 0.0006, 0.0014);
    },
  },
  // Hazel: second place
  1968: {
    hand: 'R',
    draw(q) {
      q.use(matt(), '#b8262c');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        q.sphere(Math.cos(a) * 0.026, 0.012, 0.02 + Math.sin(a) * 0.026, 0.011, 0.007, 0.011, 7, 4);
      }
      q.use(matt(), '#f2e8c8');
      q.cyl(0, 0.012, 0.02, 0.019, 0.019, 0.008, 14);
      q.use(matt(), '#b8262c');
      for (const s of [1, -1]) {
        q.push()
          .t(s * 0.012, 0.008, 0.04)
          .ry(s * 0.22);
        q.surf(1, 5, (u, v) => [(u - 0.5) * 0.026, -0.11 * v * v, v * 0.07], {});
        q.surf(1, 5, (u, v) => [(u - 0.5) * 0.026, -0.11 * v * v, v * 0.07], { flip: true });
        q.pop();
      }
    },
  },
  1969: {
    hand: 'L',
    draw(q) {
      sheet(q, 0.07, 0.13, { c: '#d8b878', n: 4, pen: '#2a2a2a' });
      q.use(matt(), '#b03028');
      q.cyl(0, 0.011, 0.086, 0.008, 0.008, 0.001, 10);
      q.use(matt(), '#e8e0cc');
      q.tube(
        [
          [0, 0.012, 0.086],
          [0.02, 0.014, 0.12],
          [0.0, -0.03, 0.14],
          [-0.02, 0.01, 0.115],
          [0, 0.012, 0.088],
        ],
        0.0016,
        4,
      );
    },
  },
  // Janet: eleven notches, one a day
  1970: {
    hand: 'R',
    arm: 'staff',
    how: 'hang',
    draw(q, _, h) {
      q.use(matt(), '#a8875a');
      q.tube(
        [
          [0.01, 0.36, 0],
          [0.004, 0.1, 0.01],
          [0, -h * 0.5, 0],
          [0.012, 0.004 - h, 0.012],
        ],
        (t) => 0.017 - t * 0.005,
        8,
        true,
      );
      q.use(matt(), '#e2cfa0');
      for (let i = 0; i < 11; i++) q.cyl(0.0085, 0.31 - i * 0.014, 0.001, 0.0172, 0.0172, 0.004, 8);
      q.use(matt(), '#c8502f');
      q.cyl(0.0095, 0.33, 0, 0.0185, 0.0185, 0.016, 8);
    },
  },
  // Dorothy: six buttons on a case, and nobody has answered any of them
  1971: {
    hand: 'L',
    arm: 'load',
    how: 'hang',
    draw(q) {
      q.use(matt(), '#6a3a24');
      q.box(0, -0.38, 0.02, 0.13, 0.32, 0.42, { r: 0.014 });
      for (const s of [1, -1])
        for (let i = 0; i < 6; i++) {
          q.use(shiny(), '#d8b45c');
          q.push()
            .t(s * 0.068, -0.14 - Math.floor(i / 3) * 0.13, -0.1 + (i % 3) * 0.12)
            .rz((-s * PI) / 2);
          q.cyl(0, 0, 0, 0.036, 0.032, 0.01, 12);
          q.use(shiny(), ['#f4f0e4', '#c03a28', '#2a2622'][i % 3]);
          q.cyl(0, 0.01, 0, 0.014, 0.012, 0.01, 9);
          q.pop();
        }
      q.use(matt(), '#3a2014');
      q.tube(
        [
          [0, -0.06, -0.07],
          [0, -0.02, -0.04],
          [0, -0.02, 0.08],
          [0, -0.06, 0.11],
        ],
        0.012,
        5,
      );
    },
  },
  1972: { hand: 'R', draw: (q) => sheet(q, 0.15, 0.11, { c: '#e8b8b8', head: '#5a3a3a', n: 3 }) },
  1973: { hand: 'R', draw: (q) => sheet(q, 0.085, 0.21, { n: 11, last: '#1f7a72' }) },
  // Leonard: bring her back with gas in
  1974: {
    hand: 'L',
    draw(q) {
      q.use(shiny(), '#c8a45a');
      q.push()
        .t(-0.01, 0.008, -0.01)
        .rx(PI / 2);
      q.cyl(0, 0, 0, 0.014, 0.014, 0.003, 12);
      q.pop();
      q.push().t(-0.01, 0.006, -0.01);
      q.cyl(0, 0, 0, 0.014, 0.014, 0.003, 12);
      q.bar(0, 0.0015, 0.012, 0, 0.0015, 0.056, 0.0026, 4);
      for (const z of [0.04, 0.047, 0.054]) q.box(0.004, 0, z, 0.007, 0.003, 0.003);
      q.pop();
      q.use(matt(), '#d8b878');
      q.push().t(0.03, 0.006, 0.02).ry(0.35);
      q.box(0, 0, 0.02, 0.046, 0.0014, 0.09);
      q.use(matt(), '#2a2a2a');
      for (let i = 0; i < 3; i++) q.box(0, 0.0015, 0.0 + i * 0.016, 0.034, 0.0006, 0.004);
      q.pop();
    },
  },
  // Frances: numbered from one to twelve, and no seven
  1975: {
    hand: 'L',
    draw(q) {
      q.use(matt(), '#a8a49a');
      q.box(0, 0.004, 0.03, 0.29, 0.03, 0.1, { r: 0.008 });
      q.push().t(0, 0.034, -0.018).rx(-1.9);
      q.box(0, 0, 0.05, 0.29, 0.012, 0.1, { r: 0.006 });
      q.pop();
      const c = ['#8a5a4a', '#5a6a6a', '#b8a88a', '#3a3a3e', '#a87a6a', '#6a7a5a', '', '#8a8a94', '#c8b8a0', '#4a3a34', '#7a8a94', '#9a6a4a'];
      for (let i = 0; i < 12; i++) {
        const x = -0.1175 + (i % 6) * 0.047,
          z = 0.007 + Math.floor(i / 6) * 0.046;
        q.use(matt(), '#6a665e');
        q.cyl(x, 0.0335, z, 0.019, 0.019, 0.0012, 10);
        if (!c[i]) continue;
        q.use(matt(), c[i]);
        q.sphere(x, 0.038, z, 0.016 + (i % 3) * 0.002, 0.013, 0.015, 8, 6);
        q.use(matt(), '#f4f0e4');
        q.box(x, 0.0505, z, 0.008, 0.001, 0.006);
      }
    },
  },
  // Raymond: a number eight
  1976: {
    hand: 'R',
    arm: 'high',
    how: 'palm',
    draw(q) {
      q.use(matt(), '#c8502f');
      q.tube(
        [
          [0, 0.014, -0.12],
          [0, 0.014, 0.0],
          [0, 0.014, 0.1],
        ],
        (t) => 0.004 + 0.004 * Math.sin(t * PI),
        7,
        true,
      );
      q.use(shiny(), '#c8ccc8');
      q.box(0, 0.007, 0.122, 0.016, 0.012, 0.044);
      q.use(matt(), '#2a4a3a');
      q.box(0, 0.009, 0.16, 0.015, 0.008, 0.036);
    },
  },
  1977: {
    hand: 'L',
    draw(q) {
      q.use(matt(), '#b03a4c');
      q.box(0, 0.006, 0.03, 0.1, 0.001, 0.062);
      q.use(matt(), '#f6f0e2');
      q.box(0, 0.007, 0.03, 0.09, 0.0008, 0.052);
      q.use(matt(), '#2a2a2a');
      q.box(0, 0.0078, 0.02, 0.06, 0.0006, 0.007);
      q.box(0, 0.0078, 0.038, 0.074, 0.0006, 0.003);
      q.box(0, 0.0078, 0.046, 0.05, 0.0006, 0.003);
    },
  },
  1978: { hand: 'R', draw: (q) => sheet(q, 0.18, 0.24, { head: '#a83a3c', n: 9, pen: '#4a5a6a' }) },
  // Marguerite: a tag with a name on it, and it is not hers
  1979: {
    hand: 'L',
    draw(q) {
      q.use(shiny(), '#c8a45a');
      q.cyl(0, 0.006, 0.02, 0.021, 0.021, 0.003, 18);
      q.col('#8a6a30');
      for (let i = 0; i < 3; i++) q.box(0, 0.0092, 0.012 + i * 0.008, 0.022 - (i % 2) * 0.006, 0.0008, 0.0024);
      q.col('#d8d8d0');
      const p: number[][] = [];
      for (let i = 0; i <= 12; i++) p.push([Math.sin((i / 12) * TAU) * 0.009, 0.008, 0.047 + Math.cos((i / 12) * TAU) * 0.009]);
      q.tube(p, 0.0014, 4, false);
    },
  },
  1980: { hand: 'R', draw: (q) => sheet(q, 0.2, 0.26, { c: '#d8e4d0', head: '#3a5a4a', n: 8 }) },
  // Earl: eight letters, punched
  1981: {
    hand: 'L',
    draw(q) {
      q.use(shiny(), '#1f3a7a');
      q.surf(1, 8, (u, v) => [(u - 0.5) * 0.013, 0.007 + 0.03 * Math.sin(v * PI) * 0.5, -0.05 + v * 0.17], {});
      q.surf(1, 8, (u, v) => [(u - 0.5) * 0.013, 0.006 + 0.03 * Math.sin(v * PI) * 0.5, -0.05 + v * 0.17], { flip: true });
      q.use(matt(), '#f4f4ee');
      for (let i = 0; i < 8; i++) {
        const v = 0.12 + i * 0.105;
        q.box(0, 0.0072 + 0.015 * Math.sin(v * PI), -0.05 + v * 0.17, 0.0065, 0.0008, 0.009);
      }
    },
  },
  // Thomas: he has drawn one star too many
  1982: {
    hand: 'L',
    draw(q, tag) {
      q.push()
        .t(0, 0.012, 0.05)
        .rx(-PI / 2 + 0.12);
      tag('stars', 0, 0, 0.001, 0.3, 0.3);
      q.push().ry(PI);
      q.use(matt(), '#e8e0cc');
      q.pic(0, 0, 0.001, 0.3, 0.3, 0, 0, 1, 1);
      q.pop();
      q.pop();
    },
  },
  // Yvonne: the other silver shoe
  1983: {
    hand: 'R',
    arm: 'load',
    how: 'hang',
    draw(q) {
      q.push().t(0, -0.06, 0.02).rx(1.25);
      q.use(shiny(), '#ccd4dc');
      q.surf(
        10,
        12,
        (u, v) => {
          const a = u * TAU,
            w = 0.026 * (v < 0.3 ? 0.75 : 1) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.72) / 0.29), 2))),
            h = v < 0.5 ? 0.05 - v * 0.05 : 0.026 * (1 - v) + 0.012;
          return [Math.sin(a) * w, 0.05 * (1 - v) * (1 - v) + Math.max(0, Math.cos(a)) * h * (v > 0.28 && v < 0.62 ? 0.3 : 1), -0.1 + v * 0.23];
        },
        { closed: true, flip: true },
      );
      q.bar(0, 0.05, -0.085, 0, -0.028, -0.1, 0.006, 6);
      q.pop();
    },
  },
  // Linnea: a name, and a frog on the back of it
  1984: {
    hand: 'R',
    arm: 'down',
    how: 'chest',
    draw(q) {
      q.use(matt(), '#f6f2e6');
      q.box(0.085, -0.02, 0.176, 0.062, 0.026, 0.004, { r: 0.002 });
      q.use(matt(), '#3a6a8a');
      q.box(0.085, 0.0, 0.1785, 0.062, 0.005, 0.0024);
      q.use(matt(), '#2a2a2a');
      q.box(0.085, -0.011, 0.1785, 0.044, 0.005, 0.0024);
    },
  },
  // Danny: one sandwich. Nobody has touched it
  1985: {
    hand: 'R',
    draw(q) {
      q.use(shiny(), '#4a6a8a');
      q.box(0, 0.004, 0.03, 0.15, 0.046, 0.105, { r: 0.01 });
      q.use(shiny(), '#d8d4c4');
      q.box(0, 0.05, 0.03, 0.153, 0.012, 0.108, { r: 0.005 });
      q.use(shiny(), '#a8a498');
      q.box(0, 0.036, 0.084, 0.022, 0.024, 0.004);
    },
  },
};

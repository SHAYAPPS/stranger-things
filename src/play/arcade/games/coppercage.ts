// Copper Cage. The cage is the elevator in a copper mine. It runs and shows itself off, but the stick has come off, and Curtis keeps it in a drawer.
import type { Cart } from '../game';
import { clamp, dice } from '../game';
import type { Screen } from '../screen';
const W = 224,
  H = 288;
const INK = [
  '#000000',
  '#120d14',
  '#241a22',
  '#3a2a2c',
  '#574036',
  '#7a5a42',
  '#e8a050',
  '#fbf0d4',
  '#c8622e',
  '#2f7a66',
  '#58b894',
  '#8c8a88',
  '#f0d468',
  '#4a4650',
  '#983024',
  '#b87a4a',
];
let rock: { x: number; y: number; k: number; c: number }[] = [];
/** the ground under the town, going up past you */
function shaft(s: Screen, deep: number, t: number) {
  if (!rock.length) {
    const d = dice(1845);
    for (let i = 0; i < 190; i++) rock.push({ x: d.r(0, W), y: d.r(0, 700), k: d.r(1, 6), c: d.pick([2, 2, 4, 4, 5, 3]) });
  }
  s.rect(0, 0, W, H, 3);
  for (const r of rock) {
    const y = ((((r.y - deep) % 700) + 700) % 700) - 20;
    if (y < H + 8) s.disc(r.x, y, r.k, r.c, r.k * 0.6);
  }
  /* copper, green where it has seen water */
  for (let n = 0; n < 5; n++) {
    const y0 = ((((n * 137 - deep) % 685) + 685) % 685) - 60;
    if (y0 > H + 60) continue;
    for (let i = 0; i < 74; i++) {
      const left = n & 1,
        x = left ? i : W - i,
        y = y0 + i * 0.42 + Math.sin(i * 0.3 + n) * 4;
      s.rect(x, y, 2, 3 - (i > 50 ? 1 : 0), (i + n * 7) % 9 < 3 ? 10 : 9);
      if ((i + n) % 17 === 0) s.rect(x, y, 2, 2, 8);
    }
  }
  s.rect(76, 0, 72, H, 1);
  s.rect(74, 0, 2, H, 13);
  s.rect(148, 0, 2, H, 13);
  for (let y = 40 - (deep % 40); y < H; y += 40) {
    s.rect(68, y, 8, 5, 5);
    s.rect(148, y, 8, 5, 5);
    s.rect(76, y + 1, 72, 1, 2);
  }
  void t;
}
function cage(s: Screen, y: number, t: number, men = 2) {
  const x = 84 + Math.round(Math.sin(t * 0.11));
  s.line(111, 0, 111, y, 11);
  s.line(112, 0, 112, y, 13);
  /* a lamp in the hand is better than a lamp in the roof, they say. There are moths down here as well, somebody brought one along */
  s.disc(112, y + 32, 34, 2, 30);
  s.disc(112, y + 30, 22, 3, 20);
  s.poly([x + 2, y, 112, y - 14, x + 54, y], 13);
  s.rect(x, y, 56, 4, 11);
  s.rect(x, y + 50, 56, 5, 11);
  for (let i = 0; i < men; i++) {
    const a = x + 12 + i * 20,
      b = y + 24 + (i & 1);
    s.rect(a, b + 8, 10, 12, i ? 14 : 9);
    s.rect(a + 1, b + 20, 3, 7, 4);
    s.rect(a + 6, b + 20, 3, 7, 4);
    s.disc(a + 5, b + 3, 4, 15);
    s.rect(a, b - 2, 11, 3, i ? 12 : 6);
    s.disc(a + 9 - i * 8, b - 1, 1.6, 7);
  }
  s.rect(x + 24, y + 38, 6, 9, 6);
  s.rect(x + 25, y + 39, 4, 6, ((t >> 3) & 7) === 0 ? 12 : 7);
  s.dot(x + 27 + Math.sin(t * 0.13) * 8, y + 38 + Math.cos(t * 0.19) * 6, 7);
  for (let i = 0; i <= 6; i++) s.rect(x + i * 9, y + 4, 1, 46, i % 3 ? 13 : 11);
}
export const COPPERCAGE: Cart = {
  id: 'coppercage',
  name: 'Copper Cage',
  W,
  H,
  ink: INK,
  ui: [1, 7, 6, 15],
  sky: [1, 2, 3, 3],
  best: 'THE LOWEST',
  shut: 'stick',
  make: () => {
    throw new Error('there is no stick on it');
  },
  title: (s, t) => {
    const k = clamp(t / 90);
    shaft(s, t * 1.4, t);
    cage(s, 130 + Math.sin(t * 0.02) * 3 - (1 - k) * 190, t);
    for (const [w, y, c] of [
      ['COPPER', 44, 6],
      ['CAGE', 80, 10],
    ] as const) {
      s.text(w, W / 2 + 2, y + 3, 0, { mid: true, k: 4 });
      s.text(w, W / 2, y, c, { mid: true, k: 4 });
    }
  },
  how: (s, t) => {
    const up = t > 260,
      d = up ? 260 * 2.2 - (t - 260) * 0.5 : t * 2.2;
    shaft(s, d, t);
    cage(s, 120, t, up ? 1 : 2);
    s.strip(up ? 'UP COSTS A QUARTER' : 'DOWN IS FREE', W / 2, 52, up ? 8 : 7, 0);
    s.strip(Math.max(0, Math.round(d * 3.1)) + ' FEET', W / 2, 206, 12, 0);
    if (up && t > 330) s.strip('ONE OF YOU STAYED', W / 2, 228, 15, 0);
  },
  card: ['Down is free.', 'Up costs a quarter.', 'Count how many of you there are. Count again on the way up.'],
  stick: 'Down, up',
  button: 'Bell',
  page: [],
};

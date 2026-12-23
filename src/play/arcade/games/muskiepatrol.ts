// Muskie Patrol. It runs, it shows itself off, and nobody ever gets to play it: Deputy Gil's quarter is on the glass, and that means he is next.
// You are the warden. You measure the fish. The fish measures you.
import type { Cart } from '../game';
import { lerp } from '../game';
import { sprs, type Screen } from '../screen';
const W = 288,
  H = 224;
const INK = [
  '#000000',
  '#0c1424',
  '#16263e',
  '#1e4152',
  '#2b6468',
  '#5a9a8c',
  '#f0c070',
  '#f6efdc',
  '#d8703c',
  '#7a3a3a',
  '#3a2430',
  '#9cb4b0',
  '#4a7a3c',
  '#a8b84c',
  '#3a68b8',
  '#d0443a',
];
/** the lake at that time of the evening when you ought to be in already */
function dusk(s: Screen, t: number, line: number) {
  for (let y = 0; y < line; y++) for (let x = 0; x < W; x++) s.px[y * W + x] = 0;
  s.rect(0, 0, W, line, 10);
  s.mist(0, line * 0.25, W, line * 0.75, 9, 0.5);
  s.mist(0, line * 0.5, W, line * 0.5, 8, 0.5);
  s.mist(0, line * 0.78, W, line * 0.22, 6, 0.5);
  for (let x = 0; x < W; x += 2) s.rect(x, line - 5 - 3 * Math.abs(Math.sin(x * 0.31) + Math.sin(x * 0.083)), 2, 12, 1);
  s.rect(0, line, W, H - line, 2);
  s.mist(0, line, W, 14, 4, 0.5);
  s.mist(0, line + 14, W, 26, 3, 0.5);
  s.mist(0, H - 60, W, 60, 1, 0.6);
  for (let i = 0; i < 26; i++) {
    const y = line + 4 + ((i * 37) % (H - line)) * 0.4,
      x = (i * 61 + t * 0.14 * (1 + (i % 3))) % (W + 30);
    s.rect(x - 20, y, 6 + (i % 5) * 3, 1, i % 4 ? 4 : 6);
  }
}
const BOAT = sprs(`
.........77........
.........7e........
.....9...77........
....999..77........
....666.7777.......
...eeee.7bb7777....
...eee677bb7bbb7...
fffffffffffffffffff
.7777777777777777f.
..77777777777777f..
...bbbbbbbbbbbbb...`)[0];
function boat(s: Screen, x: number, y: number, t: number) {
  const b = Math.round(Math.sin(t * 0.05) * 1.4);
  if (((t / 14) | 0) & 1) s.disc(x + 10, y - 13 + b, 5, 14, 3);
  s.put(BOAT, x, y - 11 + b);
  for (let i = 0; i < 5; i++) s.rect(x - 8 - i * 9 + ((t >> 2) % 5), y + 1 + (i & 1), 6, 1, 7);
}
/** as long as he likes. He has all evening */
function muskie(s: Screen, x: number, y: number, L: number, t: number, c: number, c2: number, stripes = true) {
  const mid = (u: number) => y + Math.sin(u * 4 - t * 0.05) * L * 0.02 * u * 2,
    th = (u: number) => L * 0.075 * (u < 0.24 ? lerp(0.24, 1, Math.sin((u / 0.24) * 1.57)) : u < 0.66 ? 1 : lerp(1, 0.28, (u - 0.66) / 0.26)),
    fin = (u: number, d: number, q: number) => {
      const a = x + u * L,
        m = mid(u);
      s.poly([a, m + d * th(u) * 0.8, a + L * q, m + d * L * (0.075 + q), a + L * q * 1.5, m + d * L * 0.05], c);
    };
  fin(0.72, -1, 0.055);
  fin(0.73, 1, 0.05);
  fin(0.28, 1, 0.035);
  fin(0.5, 1, 0.035);
  for (let i = 0; i <= L; i++) {
    const u = i / L,
      m = mid(u),
      h = u > 0.92 ? L * 0.09 * (0.35 + ((u - 0.92) / 0.08) * 0.75) : th(u);
    s.rect(x + i, m - h, 1, h * 2, c);
    if (u < 0.9 && u > 0.05) s.rect(x + i, m + h * 0.45, 1, h * 0.5, c2);
    if (stripes && u > 0.26 && u < 0.88 && Math.sin(i * 0.62 + Math.sin(i * 0.2)) > 0.45) s.rect(x + i, m - h * 0.7, 1, h * 1.3, 1);
  }
  s.line(x + 2, mid(0.02) + 1, x + L * 0.115, mid(0.1) + L * 0.018, 1);
  s.disc(x + L * 0.135, mid(0.13) - L * 0.028, Math.max(1.4, L * 0.013), 6);
  s.dot(x + L * 0.135, mid(0.13) - L * 0.028, 0);
}
export const MUSKIEPATROL: Cart = {
  id: 'muskiepatrol',
  name: 'Muskie Patrol',
  W,
  H,
  ink: INK,
  ui: [1, 7, 6, 11],
  sky: [1, 2, 2, 3],
  best: 'NO SMALL ONES',
  shut: 'quarter',
  make: () => {
    throw new Error('it is always his turn');
  },
  title: (s, t) => {
    dusk(s, t, 58);
    boat(s, 40 + ((t * 0.25) % 260), 60, t);
    muskie(s, 22 + Math.sin(t * 0.012) * 6, 116, 246, t, 12, 13);
    for (const [w, x, y] of [
      ['MUSKIE', W / 2, 86],
      ['PATROL', W / 2, 128],
    ] as const) {
      s.text(w, x + 2, y + 3, 1, { mid: true, k: 4 });
      s.text(w, x, y, w === 'MUSKIE' ? 6 : 7, { mid: true, k: 4 });
    }
  },
  how: (s, t) => {
    dusk(s, t, 40);
    boat(s, 128, 42, t);
    const k = Math.min(1, t / 150),
      x = lerp(W + 10, 34, k * (2 - k));
    muskie(s, x, 104, 220, t, 3, 4, false);
    /* he is measured. It takes a while */
    if (t > 170) {
      const n = Math.min(44, Math.floor((t - 170) / 5));
      s.rect(34, 126, n * 5, 2, 7);
      for (let i = 0; i <= n; i++) s.rect(34 + i * 5, i % 4 ? 122 : 118, 1, i % 4 ? 4 : 8, 7);
      s.text(n + ' INCHES', 34 + n * 2.5, 132, n > 40 ? 15 : 6, { mid: true });
      if (n === 44) s.text('SO IS THE BOAT', W / 2, 152, 7, { mid: true });
    } else s.text('MEASURE EVERYTHING', W / 2, 140, 7, { mid: true });
    s.text('PUT BACK WHAT IS TOO SMALL', W / 2, 176, 11, { mid: true });
  },
  card: ['Measure every fish.', 'Too small: back in.', 'Too big: ask whose lake it is.'],
  stick: 'Steer',
  button: 'Lamp',
  page: [],
};

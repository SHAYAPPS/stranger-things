// Letters as the hand makes them: single strokes, in the order in which one writes them. For anything that is written while you watch.
import { rng } from '../../core/util';
/* each letter: how wide it is, then its strokes. A point is two digits, across and down, on a grid of 0..6 by 0..9 (9 is the line it stands on) */
const L: Record<string, string> = {
  A: '6 09 30 69|16 56',
  B: '5 00 09|00 30 52 34 04|34 56 48 29 09',
  C: '6 62 41 20 02 05 08 29 49 67',
  D: '6 00 09|00 30 62 66 39 09',
  E: '5 50 00 09 59|04 44',
  F: '5 50 00 09|04 44',
  G: '6 62 41 20 02 05 08 29 49 67 65 35',
  H: '6 00 09|60 69|04 65',
  I: '1 00 09',
  J: '5 50 57 39 19 07',
  K: '5 00 09|50 05|14 59',
  L: '5 00 09 59',
  M: '7 09 10 35 60 79',
  N: '6 09 00 69 60',
  O: '6 30 11 04 08 39 58 65 51 30',
  P: '5 09 00 30 52 35 05',
  Q: '6 30 11 04 08 39 58 65 51 30|46 69',
  R: '5 09 00 30 52 35 05|25 59',
  S: '5 51 30 11 03 24 45 57 39 19 07',
  T: '6 00 60|30 39',
  U: '6 00 06 19 39 57 60 69',
  V: '6 00 39 60',
  W: '8 00 29 43 69 80',
  X: '6 00 69|60 09',
  Y: '6 00 34 60|34 39',
  Z: '5 00 50 09 59',
  '0': '5 20 02 07 29 57 52 20',
  '1': '3 02 20 29',
  '2': '5 02 20 42 44 09 59',
  '3': '5 01 30 42 24 46 48 29 08',
  '4': '6 40 05 65|40 49',
  '5': '5 50 10 04 34 56 48 29 08',
  '6': '5 40 13 07 29 57 45 24 06',
  '7': '5 00 50 19',
  '8': '5 20 02 14 46 48 29 08 06 34 42 20',
  '9': '5 53 34 12 20 40 53 49',
  '.': '1 08 09',
  ',': '1 08 0a',
  '!': '1 00 06|08 09',
  '?': '5 02 20 42 24 26|28 29',
  "'": '1 00 02',
  '-': '4 05 45',
  '&': '6 69 12 20 32 05 08 29 66',
  '+': '5 05 55|22 28',
};
export interface Stroke {
  /** points in pixels */
  p: number[][];
  /** which letter of the text it belongs to */
  i: number;
}
/**
 * A text as strokes, one line for each part between '/'. `h` is how tall the letters are, `w` how wide the paper is: lines are centred on `x`.
 * No two letters come out the same, and the line climbs a little, as it does on a blackboard.
 */
export function strokes(t: string, x: number, y: number, h: number, o: { gap?: number; seed?: number; w?: number; lh?: number; wob?: number } = {}) {
  const r = rng(o.seed ?? 7),
    out: Stroke[] = [],
    rows = t.toUpperCase().split('/'),
    gap = o.gap ?? 2.2,
    wide = (s: string, u: number) => [...s].reduce((a, c) => a + (c === ' ' ? 4.5 : +(L[c] ?? L['?']).split(' ')[0] + gap) * u, -gap * u);
  let u = h / 9;
  if (o.w) u = Math.min(u, ...rows.map((s) => o.w! / wide(s.trim(), 1)));
  const H = u * 9,
    wb = o.wob ?? 0.5;
  let n = 0;
  rows.forEach((s, j) => {
    s = s.trim();
    let X = x - wide(s, u) / 2;
    const Y = y + j * H * (o.lh ?? 1.45);
    for (const c of s) {
      if (c === ' ') {
        X += 4.5 * u;
        n++;
        continue;
      }
      const [w, ...q] = (L[c] ?? L['?']).split(' '),
        a = r.r(-0.07, 0.05),
        dy = r.r(-0.35, 0.35) * u - ((X - x) / u) * 0.035 * u,
        k = r.r(0.93, 1.07);
      for (const st of q.join(' ').split('|'))
        out.push({
          i: n,
          p: st.split(' ').map((d) => {
            const px = +d[0] + r.r(-wb, wb) * 0.5,
              py = parseInt(d[1], 16) + r.r(-wb, wb) * 0.5;
            return [X + (px * Math.cos(a) - (py - 9) * Math.sin(a)) * u * k, Y + dy + (9 + (py - 9) * Math.cos(a) * k + px * Math.sin(a)) * u];
          }),
        });
      X += (+w + gap) * u;
      n++;
    }
  });
  return { list: out, h: H, lines: rows.length };
}

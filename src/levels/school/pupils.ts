// Who goes to this school: the fourth grade, the sixth grade, and what they put on this morning.
import type { Look, Painter } from '../../actors/character';
import { denim, jersey, jerseySl, knit, plaid, plain, shirt, stripes } from '../../actors/cast';
import { LOCALS, VOICE } from '../../actors/cast';
import { TAU } from '../../core/util';
export interface Pupil {
  /** for s.get and s.say */
  id: string;
  /** as it stands in the roll book */
  roll: string;
  first: string;
  look?: Look;
  /** what this one says when the roll is called. "Here." if there is nothing here */
  here?: string;
}
// ---------- what children wore
/** corduroy */
const cord =
  (c: string): Painter =>
  (g, w, h) => {
    plain(c)(g, w, h, null as any);
    g.fillStyle = 'rgba(0,0,0,.13)';
    for (let x = 0; x < w; x += 13) g.fillRect(x, 0, 5, h);
  };
/** the front of something whose sleeves look different */
const withSleeves = (front: Painter, sl: Painter): Painter => Object.assign(front, { sl });
/** a sweatshirt with something ironed on at the front */
const print = (c: string, f: (g: CanvasRenderingContext2D, r: number) => void): Painter =>
  withSleeves((g, w, h, r) => {
    plain(c)(g, w, h, r);
    g.save();
    g.translate(w / 2, h * 0.42);
    f(g, w * 0.075);
    g.restore();
    g.fillStyle = 'rgba(0,0,0,.16)';
    g.fillRect(0, h * 0.94, w, h * 0.06);
  }, plain(c));
/** last year's, from the table by the stairs: three dollars, two sizes */
const lantern = (g: CanvasRenderingContext2D, r: number) => {
  g.strokeStyle = g.fillStyle = '#f0e0b0';
  g.lineWidth = r * 0.1;
  g.strokeRect(-r * 0.36, -r * 0.5, r * 0.72, r * 0.86);
  g.beginPath();
  g.arc(0, -r * 0.56, r * 0.24, Math.PI, TAU);
  g.stroke();
  g.fillRect(-r * 0.48, r * 0.32, r * 0.96, r * 0.14);
  g.fillStyle = '#f0a83a';
  g.beginPath();
  g.ellipse(0, r * 0.02, r * 0.13, r * 0.26, 0, 0, TAU);
  g.fill();
  word(g, "LANTERN NIGHT '85", 0, r * 0.78, r * 0.26);
};
const word = (g: CanvasRenderingContext2D, t: string, x: number, y: number, h: number, c = '#f0e0b0') => {
  g.fillStyle = c;
  g.font = `900 ${h}px Overpass`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};
/** one, lost */
const mitten = (g: CanvasRenderingContext2D, r: number) => {
  g.fillStyle = '#efe6d0';
  g.beginPath();
  g.ellipse(0, -r * 0.12, r * 0.44, r * 0.66, 0, 0, TAU);
  g.ellipse(r * 0.5, r * 0.06, r * 0.17, r * 0.36, 0.6, 0, TAU);
  g.fill();
  g.fillStyle = '#3f6a8a';
  g.fillRect(-r * 0.4, r * 0.5, r * 0.8, r * 0.26);
  for (let i = -1; i < 2; i++) g.fillRect(i * r * 0.22 - r * 0.05, -r * 0.2, r * 0.1, r * 0.1);
};
const flake = (g: CanvasRenderingContext2D, r: number) => {
  g.strokeStyle = '#e8e4ec';
  g.lineWidth = r * 0.12;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.26,
      c = Math.cos(a),
      s = Math.sin(a);
    g.moveTo(0, 0);
    g.lineTo(c * r * 0.86, s * r * 0.86);
    for (const k of [1, -1]) {
      g.moveTo(c * r * 0.5, s * r * 0.5);
      g.lineTo(c * r * 0.72 - k * s * r * 0.2, s * r * 0.72 + k * c * r * 0.2);
    }
  }
  g.stroke();
};
const pine = (g: CanvasRenderingContext2D, r: number) => {
  g.fillStyle = '#a8c08a';
  for (let i = 0; i < 3; i++) {
    const y = -r * 0.95 + i * r * 0.42,
      q = r * (0.36 + i * 0.16);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(q, y + r * 0.66);
    g.lineTo(-q, y + r * 0.66);
    g.fill();
  }
  g.fillStyle = '#c89a5a';
  g.fillRect(-r * 0.09, r * 0.5, r * 0.18, r * 0.34);
};
const trout = (g: CanvasRenderingContext2D, r: number) => {
  g.fillStyle = '#e8e0cc';
  g.beginPath();
  g.ellipse(0, 0, r, r * 0.42, 0, 0, TAU);
  g.moveTo(r * 0.8, 0);
  g.lineTo(r * 1.4, -r * 0.45);
  g.lineTo(r * 1.4, r * 0.45);
  g.fill();
  g.fillStyle = '#b8503a';
  for (let i = 0; i < 7; i++) g.fillRect(-r * 0.6 + i * r * 0.2, (i % 3) * r * 0.1 - r * 0.15, r * 0.08, r * 0.08);
};
const snowmobile = (g: CanvasRenderingContext2D, r: number) => {
  word(g, 'FAST', 0, -r * 0.35, r * 0.8, '#e8e0cc');
  word(g, 'ENOUGH', 0, r * 0.45, r * 0.8, '#e8e0cc');
};
/** there is one in every pep band */
const triangle = (g: CanvasRenderingContext2D, r: number) => {
  word(g, 'PEP BAND', 0, -r * 0.3, r * 0.62);
  word(g, 'TRIANGLE', 0, r * 0.4, r * 0.5);
};
/** a vest that somebody's grandmother has knitted, with a pike on it, over something plain */
const PIKE = [
  '...................ff.......',
  '..................ffff....f.',
  '.....##############ff....ff.',
  '..#####o##o##o##o###....fff.',
  '###e##o##o##o##o######.fff..',
  '####################ffffff..',
  '..wwwwwwwwwwwwwwwwww...fff..',
  '......ff.......ff......fff..',
  '......f........f........ff..',
];
const pikeVest = (c: string, under: string): Painter =>
  withSleeves((g, w, h, r) => {
    plain(c, 0.12)(g, w, h, r);
    const n = 120,
      q = w / n,
      e = q * 0.92,
      ny = Math.ceil(h / e),
      put = (i: number, j: number, k: string) => {
        g.fillStyle = k;
        g.fillRect(i * q + 0.3, j * e, q - 0.6, e - 0.5);
      };
    for (let j = 0; j < ny; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) put(i, j, j % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)');
    const y0 = Math.round((h * 0.4) / e),
      ink: Record<string, string> = { '#': '#94a858', o: '#e4deb0', w: '#e8e0c0', f: '#c0683c', e: '#1c1814' };
    PIKE.forEach((l, j) => [...l].forEach((k, i) => ink[k] && put(n / 2 - 14 + i, y0 + j, ink[k])));
    /* two rows of waves for it to swim in */
    for (const [j, k] of [
      [y0 + 13, '#d8d0b0'],
      [y0 + 16, '#94a858'],
    ] as const)
      for (let i = 0; i < n; i++) put(i, j + (i % 6 < 3 ? i % 3 : 2 - (i % 3)), k);
    g.fillStyle = 'rgba(0,0,0,.2)';
    for (let i = 0; i < n; i += 2) g.fillRect(i * q, h * 0.93, q, h * 0.07);
  }, plain(under));
/** trousers that have been mended */
const patched =
  (p: Painter, c: string): Painter =>
  (g, w, h, r) => {
    p(g, w, h, r);
    g.save();
    g.translate(w * 0.51, h * 0.45);
    g.rotate(0.05);
    g.fillStyle = c;
    g.fillRect(-w * 0.1, -h * 0.05, w * 0.2, h * 0.1);
    g.strokeStyle = 'rgba(240,230,200,.8)';
    g.lineWidth = 3;
    g.setLineDash([7, 6]);
    g.strokeRect(-w * 0.088, -h * 0.044, w * 0.176, h * 0.088);
    g.restore();
  };
/** a quilted vest */
const quilt =
  (c: string): Painter =>
  (g, w, h, r) => {
    plain(c, 0.1)(g, w, h, r);
    for (let i = 1; i < 7; i++) {
      const y = (i * h) / 7,
        q = g.createLinearGradient(0, y - h * 0.05, 0, y + h * 0.05);
      q.addColorStop(0, 'rgba(0,0,0,0)');
      q.addColorStop(0.5, 'rgba(0,0,0,.4)');
      q.addColorStop(0.55, 'rgba(255,255,255,.14)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, y - h * 0.05, w, h * 0.1);
    }
  };
const rugby = (a: string, b: string) => stripes(a, b, 5, 0.5);
// ---------- faces
const SKIN = ['#ecbd9c', '#e8b796', '#dcaa8a', '#e6c2ad', '#c98f68', '#a8704a', '#d6a07c', '#efc6a8'];
const HAIR = { br: '#5a3d24', dk: '#2a1e18', bk: '#1d1512', au: '#7a3a20', bl: '#c79f5c', db: '#84684a', fl: '#d8bc84' };
type HC = keyof typeof HAIR;
/** where the summer is still in it */
const SUN: Partial<Record<HC, string>> = { dk: '#4a3626', db: '#a08460' };
interface Q {
  g?: 1;
  h: number;
  sk: number;
  /** style and colour of the hair: 'bob br' */
  hair: string;
  top: Painter;
  /** sleeves, when they are not like the front */
  sl?: Painter;
  col?: 'crew' | 'shirt' | 'roll' | 'none';
  cc?: string;
  vest?: string;
  pants?: Painter;
  gl?: string;
  fr?: 1;
  ribbon?: string;
  b?: number;
  fit?: number;
}
const JEAN = denim('#3f587c'),
  FADED = denim('#6a86a8');
/** how a child is put together: not too fine, because there are twenty of them */
const kid = (seed: number, age: number, q: Q): Look => {
  const [s, c] = q.hair.split(' ') as [string, HC],
    sp: Painter = q.sl || (q.top as any).sl || q.top;
  return {
    age,
    seed,
    lod: 0.3,
    h: q.h,
    skin: SKIN[q.sk],
    eye: ['#5a4632', '#5d7a5a', '#4f6d86', '#3a2416'][seed % 4],
    eyeR: 0.96 + ((seed * 7) % 10) / 90,
    nose: 0.86 + ((seed * 13) % 10) / 34,
    jaw: 0.94 + ((seed * 3) % 10) / 80,
    build: q.b ?? 0.92 + ((seed * 11) % 10) / 90,
    fem: q.g ? 0.2 : 0,
    freckles: !!q.fr,
    lips: '#b9705f',
    hair: { s, c: HAIR[c], c2: s === 'big' ? SUN[c] : undefined },
    glasses: q.gl ? { c: q.gl, round: seed % 2 === 0 } : undefined,
    ribbon: q.ribbon,
    top: { p: q.top, sp, fit: q.fit ?? 0.55, collar: q.col || 'crew', collarC: q.cc || '#e8e0cc', hem: -0.01 },
    jacket: q.vest ? { p: quilt(q.vest), sp, fit: 0.5, open: 0.36, collar: 'stand', collarC: q.vest, hem: 0.06 } : undefined,
    pants: { p: q.pants || JEAN, fit: 0.4 },
    shoes: { c: ['#e8e2d2', '#34506e', '#8a4a2c', '#b8412f', '#5a4a3a'][seed % 5], t: seed % 3 ? 'sneaker' : 'boot' },
  };
};
const P = (id: string, roll: string, look: Look | undefined, here?: string): Pupil => ({ id, roll, first: roll.split(', ')[1], look, here });
const F = (n: number, q: Q) => kid(400 + n * 7, 9, q),
  S = (n: number, q: Q) => kid(600 + n * 11, 12, q);
/* Hold each of them against one question before you change anything: this hair, this face and these clothes together, does a stranger say a name
   that is not ours? So no red hair with stripes, overalls or a home-made sweater, no orange or red quilted vest, no rainbow on a blonde girl, no braids, no
   black mop with glasses or with a striped polo shirt */
/** Mr. Ostrander's fourth grade, in the order of the roll book */
export const FOUR: Pupil[] = [
  P(
    'k-becky',
    'Anttila, Becky',
    F(1, { g: 1, h: 1.3, sk: 0, hair: 'pony db', top: print('#5f7f8c', lantern), cc: '#5f7f8c', pants: cord('#8a5040') }),
  ),
  P('k-paul', 'Beaudry, Paul', F(2, { h: 1.31, sk: 2, hair: 'short dk', top: cord('#8a6a40'), col: 'shirt', cc: '#7a5c36' })),
  P(
    'k-marie',
    'Cadotte, Marie',
    F(3, { g: 1, h: 1.28, sk: 4, hair: 'wave dk', top: knit('#8c2f3a', '#efe6d0', '#e0b04a'), col: 'roll', cc: '#8c2f3a' }),
  ),
  P(
    'k-gina',
    'DeLuca, Gina',
    F(4, { g: 1, h: 1.33, sk: 6, hair: 'bobr bk', top: stripes('#e8d8e0', '#a84a6a', 9), pants: cord('#5a4a6a') }),
    'Here!',
  ),
  P(
    'k-dale',
    'Ekola, Dale',
    F(5, { h: 1.27, sk: 1, hair: 'short bl', top: plaid('#8a2f24', '#241c18', '#d8c8a0', 9, 6), col: 'shirt', cc: '#8a2f24' }),
    'Yeah.',
  ),
  P(
    'k-rachel',
    'Fontaine, Rachel',
    F(6, {
      g: 1,
      h: 1.35,
      sk: 3,
      hair: 'bob bk',
      top: pikeVest('#2c4a5c', '#b4c8a4'),
      col: 'roll',
      cc: '#b4c8a4',
      pants: patched(cord('#b88a34'), '#7a4038'),
      gl: '#8a5a3a',
    }),
  ),
  P(
    'k-timmy',
    'Harju, Timmy',
    F(7, {
      h: 1.24,
      sk: 7,
      hair: 'side fl',
      top: jersey('#e9e3d2', '#28507a', '#c8402c', '3'),
      sl: jerseySl('#e9e3d2', '#28507a', '#c8402c'),
      cc: '#28507a',
      fit: 1.2,
    }),
    'Present.',
  ),
  P(
    'k-kristi',
    'Heikkinen, Kristi',
    F(8, { g: 1, h: 1.32, sk: 0, hair: 'bob bl', top: plain('#d8b0b8'), col: 'roll', cc: '#f0e4e0', vest: '#7a5a8a' }),
  ),
  P('k-brian', 'Jokela, Brian', F(9, { h: 1.36, sk: 2, hair: 'mop db', top: print('#4a5a3a', trout), cc: '#4a5a3a', b: 1.12 })),
  P(
    'k-missy',
    'Kangas, Missy',
    F(10, { g: 1, h: 1.29, sk: 1, hair: 'big db', top: stripes('#efe6d0', '#3f8a80', 6), pants: FADED }),
    "I'm here. I'm always here.",
  ),
  P(
    'k-jenny',
    'Lahti, Jenny',
    F(11, { g: 1, h: 1.26, sk: 7, hair: 'pony bl', top: knit('#3a5a7a', '#efe6d0', '#c8503a'), col: 'roll', cc: '#3a5a7a', fr: 1 }),
  ),
  P('toby', 'Maki, Toby', undefined),
  P(
    'k-robbie',
    'Nankervis, Robbie',
    F(12, { h: 1.3, sk: 3, hair: 'short db', top: rugby('#4a5a68', '#c4b48c'), col: 'shirt', cc: '#efe8d6', fr: 1, pants: cord('#6a5a40') }),
  ),
  P('k-dawn', 'Pascoe, Dawn', F(13, { g: 1, h: 1.34, sk: 1, hair: 'wave br', top: print('#6a4a72', flake), cc: '#6a4a72' })),
  P(
    'k-amy',
    'Pelkola, Amy',
    F(14, { g: 1, h: 1.25, sk: 0, hair: 'bobr br', top: plain('#c89a3a'), col: 'roll', cc: '#c89a3a', pants: cord('#4a5a48') }),
    'Here, Mr. Ostrander.',
  ),
  P(
    'k-joey',
    'Rossi, Joey',
    F(15, { h: 1.33, sk: 6, hair: 'short bk', top: plain('#b08c48'), cc: '#b08c48', vest: '#3f5a44', gl: '#3a3028' }),
    'Here, unfortunately.',
  ),
  P(
    'k-heidi',
    'Saari, Heidi',
    F(16, { g: 1, h: 1.31, sk: 7, hair: 'bob fl', top: plaid('#4a6a8a', '#28384a', '#e8e0cc', 8, 6), col: 'shirt', cc: '#4a6a8a' }),
  ),
  P('k-todd', 'Tregear, Todd', F(17, { h: 1.37, sk: 1, hair: 'side br', top: print('#23384a', snowmobile), cc: '#23384a', b: 1.05 })),
  P(
    'k-grace',
    'Villanueva, Grace',
    F(18, { g: 1, h: 1.27, sk: 5, hair: 'pony bk', top: stripes('#efe0c0', '#4a6a94', 10, 0.3), pants: cord('#8a5a3a'), ribbon: '#d8a83a' }),
  ),
  P(
    'k-eric',
    'Wuori, Eric',
    F(19, { h: 1.29, sk: 2, hair: 'short db', top: knit('#4a4a3a', '#d8d0b8', '#a8603a'), col: 'crew', cc: '#4a4a3a', gl: '#5a4a34' }),
  ),
];
/** Mr. Tervo's sixth grade. June and Dez are in it, and from the 27th of October somebody else */
export const SIX: Pupil[] = [
  P('k-luke', 'Bergeron, Luke', S(1, { h: 1.5, sk: 2, hair: 'side dk', top: print('#2f5a4a', triangle), cc: '#2f5a4a', pants: cord('#5a4a38') })),
  P('k-angela', 'Corsi, Angela', S(2, { g: 1, h: 1.52, sk: 6, hair: 'big dk', top: stripes('#e8dccc', '#7a4a7a', 7), pants: FADED })),
  P(
    'k-jill',
    'Hokkanen, Jill',
    S(3, { g: 1, h: 1.47, sk: 0, hair: 'bob bl', top: knit('#5a3a4a', '#e8dcc8', '#d89a4a'), col: 'roll', cc: '#5a3a4a' }),
  ),
  P(
    'k-mike',
    'Jarvi, Mike',
    S(4, { h: 1.55, sk: 1, hair: 'short br', top: plaid('#3a5a4a', '#1c2a24', '#c8b88a', 9, 6), col: 'shirt', cc: '#3a5a4a', b: 1.1 }),
    'Yep.',
  ),
  P('k-wendy', 'Kinnunen, Wendy', S(5, { g: 1, h: 1.44, sk: 7, hair: 'pony db', top: print('#a85a5a', mitten), cc: '#a85a5a', gl: '#7a5a3a' })),
  P(
    'k-shawn',
    'LaBelle, Shawn',
    S(6, {
      h: 1.42,
      sk: 4,
      hair: 'mop bk',
      top: jersey('#2a4a6a', '#e9e3d2', '#d8a03a', '22'),
      sl: jerseySl('#2a4a6a', '#e9e3d2', '#d8a03a'),
      cc: '#e9e3d2',
      fit: 1.1,
    }),
  ),
  P('june', 'Maki, June', undefined),
  P('k-carl', 'Niemi, Carl', S(7, { h: 1.46, sk: 3, hair: 'crop br', top: print('#4a5a6a', trout), cc: '#4a5a6a', gl: '#3a3028' }), 'Here, sir.'),
  P(
    'k-krista',
    'Perala, Krista',
    S(8, { g: 1, h: 1.51, sk: 0, hair: 'wave fl', top: plain('#d8cfc0'), col: 'roll', cc: '#d8cfc0', vest: '#3f7a80' }),
  ),
  P(
    'k-scott',
    'Polkinghorne, Scott',
    S(9, { h: 1.49, sk: 1, hair: 'mop db', top: knit('#2a3a4a', '#e8dcc8', '#c8a03a'), cc: '#2a3a4a', fr: 1 }),
    'Here. It rhymes with "born."',
  ),
  P(
    'k-stacy',
    'Rautio, Stacy',
    S(10, { g: 1, h: 1.45, sk: 2, hair: 'bobr au', top: cord('#4f6f7a'), col: 'shirt', cc: '#e8dcc8', pants: cord('#7a5a3a') }),
  ),
  P('k-marco', 'Santini, Marco', S(11, { h: 1.48, sk: 6, hair: 'short bk', top: plain('#8a3a2a'), cc: '#8a3a2a' })),
  P(
    'k-pete',
    'Stefanac, Pete',
    S(12, { h: 1.53, sk: 1, hair: 'side bl', top: plaid('#6a5a3a', '#2a2418', '#d8703a', 8, 5), col: 'shirt', cc: '#6a5a3a' }),
  ),
  P('k-tammy', 'Tolonen, Tammy', S(13, { g: 1, h: 1.43, sk: 7, hair: 'bobr bl', top: knit('#2f5a5a', '#e8e0cc', '#c8503a'), cc: '#2f5a5a' })),
  P('k-ruth', 'Uren, Ruth', S(14, { g: 1, h: 1.46, sk: 3, hair: 'wave dk', top: plain('#6a4a5a'), col: 'shirt', cc: '#efe8e0', gl: '#4a3a5a' })),
  P('k-paula', 'Vertin, Paula', S(15, { g: 1, h: 1.54, sk: 0, hair: 'pony br', top: print('#3a4a6a', pine), cc: '#3a4a6a', pants: FADED })),
  P('dez', 'Whitlock, Desmond', undefined),
  P('k-dean', 'Wiita, Dean', S(16, { h: 1.44, sk: 2, hair: 'crop bl', top: stripes('#c8c0b0', '#3a4a5a', 9), b: 1.08 })),
  P(
    'k-lori',
    'Zanetti, Lori',
    S(17, { g: 1, h: 1.48, sk: 6, hair: 'wave bk', top: plaid('#8a3a4a', '#3a1c24', '#e0c08a', 7, 6), col: 'shirt', cc: '#8a3a4a' }),
  ),
];
/** the new girl's line in the book, written in on Monday in different ink */
export const NEW: Pupil = P('wren', 'Calloway, Wren', undefined);
/** a pullover with somebody's idea of a chessboard on it */
const tervoTop: Painter = (g, w, h, r) => {
  plain('#7a6a52', 0.14)(g, w, h, r);
  const n = 24,
    q = w / n;
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < n; i++) {
      g.fillStyle = (i + j) % 2 ? '#d8ccb0' : '#4a5a5c';
      g.fillRect(i * q, h * 0.3 + j * q, q, q);
    }
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let i = 0; i < 90; i += 2) g.fillRect((i * w) / 90, h * 0.94, w / 90, h * 0.06);
};
/** a blouse with dots */
function dots(c: string, d: string): Painter {
  return (g, w, h, r) => {
    plain(c, 0.12)(g, w, h, r);
    g.fillStyle = d;
    const q = w / 26;
    for (let j = 0; j * q * 0.8 < h; j++)
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.arc((i + (j % 2) / 2 + 0.25) * q, (j + 0.5) * q * 0.8, q * 0.17, 0, TAU);
        g.fill();
      }
  };
}
/** the grown-ups who work here, for whoever writes them: looks to start from */
export const STAFF: Record<'ostrander' | 'tervo' | 'ollila' | 'uusitalo', { name: string; look: Look }> = {
  /** fourth grade. Six foot one, in a room where everything stops at his knee */
  ostrander: {
    name: 'Mr. Ostrander',
    look: {
      age: 44,
      seed: 4412,
      h: 1.86,
      lod: 0.7,
      fem: 0,
      build: 0.88,
      sh: 0.95,
      skin: '#e6bca0',
      blush: '#cc7c68',
      eye: '#5c5040',
      brow: '#5a4028',
      nose: 1.2,
      jaw: 0.96,
      lips: '#ab6656',
      hair: { s: 'side', c: '#5a4028', c2: '#7a6248' },
      glasses: { c: '#3a2a1c' },
      top: { p: shirt('#cfd6c4', '#8f9684', false), fit: 0.3, collar: 'shirt', collarC: '#cfd6c4' },
      tie: '#6a2f2a',
      jacket: { p: cord('#7a5836'), sp: cord('#7a5836'), fit: 0.55, open: 0.4, collar: 'flat', collarC: '#6a4a2c', hem: -0.05 },
      pants: { p: plain('#4a4a44'), fit: 0.45 },
      shoes: { c: '#5a3a22', t: 'shoe' },
    },
  },
  /** sixth grade, thirty years of it. His wife knits, and he has never said that it itches */
  tervo: {
    name: 'Mr. Tervo',
    look: {
      age: 57,
      seed: 823,
      h: 1.76,
      lod: 0.7,
      skin: '#dcaa8a',
      eye: '#4f6d86',
      brow: '#8a8478',
      nose: 1.12,
      build: 1.08,
      belly: 0.045,
      hair: { s: 'bald', c: '#a8a294' },
      beard: '#a8a294',
      top: { p: tervoTop, sp: plain('#7a6a52'), fit: 0.7, collar: 'shirt', collarC: '#d8dcd4', hem: -0.03 },
      pants: { p: cord('#5c6066'), fit: 0.45 },
      shoes: { c: '#5a3a24', t: 'boot' },
    },
  },
  /** the office: she knows where everybody is */
  ollila: {
    name: 'Mrs. Ollila',
    look: {
      age: 61,
      seed: 829,
      h: 1.6,
      lod: 0.7,
      skin: '#e6c2ad',
      eye: '#4f6d86',
      fem: 0.8,
      build: 1.12,
      belly: 0.02,
      lips: '#b34a4a',
      hair: { s: 'short', c: '#8f7f6c', c2: '#c8bca8' },
      glasses: { c: '#c8a04a' },
      top: { p: dots('#6f4a5c', '#eadfcc'), sp: dots('#6f4a5c', '#eadfcc'), fit: 0.6, collar: 'shirt', collarC: '#efe4cc', hem: -0.06 },
      pants: { p: plain('#54504a'), fit: 0.55 },
      shoes: { c: '#e8e0d0', t: 'shoe' },
    },
  },
  /** the floors */
  uusitalo: {
    name: 'Mr. Uusitalo',
    look: {
      age: 66,
      seed: 839,
      h: 1.72,
      lod: 0.7,
      skin: '#d6a07c',
      build: 1.02,
      hair: { s: 'bald', c: '#c8c0b0' },
      top: { p: plain('#6a7468'), sp: plain('#6a7468'), fit: 0.6, collar: 'shirt', collarC: '#5a6458', hem: 0.05 },
      pants: { p: plain('#5a6458'), fit: 0.6 },
      shoes: { c: '#2a1c14', t: 'boot' },
    },
  },
};

/* their voices, and the looks of the grown-ups, so that any scene can use s.say('k-missy', ...) and s.actor('tervo', ...) */
for (const [i, q] of [...FOUR, ...SIX].entries())
  if (q.look)
    VOICE[q.id] = {
      n: q.first,
      c: ['#e8c0a0', '#a8d0c0', '#d8c080', '#c0b8e0', '#e0a8a0', '#b0c8a0'][i % 6],
      p: (i < FOUR.length ? 1.56 : 1.3) + (((i * 7) % 5) - 2) * 0.05,
    };
for (const [k, q] of Object.entries(STAFF)) {
  /* whoever writes them (src/play/folk) has the last word on how they look and sound */
  LOCALS[k] ??= q.look;
  VOICE[k] ??= {
    n: q.name,
    c: ({ ostrander: '#c0c8a0', tervo: '#a8bcd0', ollila: '#d8b8d0', uusitalo: '#c0b490' } as any)[k],
    p: ({ ostrander: 0.76, tervo: 0.7, ollila: 0.98, uusitalo: 0.6 } as any)[k],
  };
}

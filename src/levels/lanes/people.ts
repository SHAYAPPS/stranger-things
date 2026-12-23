// Shirts with somebody's job on the back, and the two people without whom nothing here would stand up again.
import type { Look, Painter } from '../../actors/character';
import { denim, folk, LOCALS, plain, VOICE } from '../../actors/cast';
import { backName, TEAMS } from './prints';
import { F } from '../../kit/signs';
export type Team = keyof typeof TEAMS;
const dark = (c: string, k: number) => {
  const n = parseInt(c.slice(1), 16),
    q = (v: number) => Math.round(v * k);
  return `rgb(${q(n >> 16)},${q((n >> 8) & 255)},${q(n & 255)})`;
};
/** a bowling shirt: the team across the back, the first name over the pocket, in thread */
export const bowling =
  (team: Team, name = ''): Painter =>
  (g, w, h, r) => {
    const T = TEAMS[team];
    plain(T.c, 0.14)(g, w, h, r);
    /* a pale panel down each side of the front, the way they were cut in 1962 and still are */
    g.fillStyle = T.s;
    g.globalAlpha = 0.9;
    for (const x of [0.372, 0.622]) g.fillRect(w * x, 0, w * 0.006, h);
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.2)';
    g.fillRect(w * 0.488, 0, 2.5, h);
    g.fillRect(w * 0.511, 0, 2.5, h);
    g.fillStyle = T.s;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(w / 2, h * (0.1 + i * 0.15), 5, 0, 7);
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.26)';
    g.lineWidth = 2.5;
    g.strokeRect(w * 0.545, h * 0.3, w * 0.056, h * 0.13);
    if (name) {
      g.fillStyle = T.s;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `400 ${h * 0.062}px ${F.cap}`;
      g.save();
      g.translate(w * 0.572, h * 0.265);
      g.rotate(-0.05);
      g.fillText(name, 0, 0, w * 0.075);
      g.restore();
    }
    /* the back is where the two ends of the cloth meet */
    for (const x of [0, w]) backName(g, T, x, h * 0.3, w * 0.25, h * 0.2);
    g.fillStyle = 'rgba(0,0,0,.14)';
    g.fillRect(0, h * 0.95, w, h * 0.05);
  };
/** put somebody into the shirt of a team, and take their coat off: it is warm in here on a Saturday */
export function dressed(l: Look, team: Team, name = ''): Look {
  const T = TEAMS[team];
  return {
    ...l,
    top: { p: bowling(team, name), sp: plain(T.c, 0.14), fit: 0.55, sleeve: 0.42, collar: 'shirt', collarC: dark(T.c, 0.82), hem: -0.02 },
    jacket: undefined,
    scarf: undefined,
    hat: l.hat?.s === 'beanie' ? undefined : l.hat,
    shoes: { c: '#8a2f24', sole: '#e8dcc0', t: 'shoe' },
  } as Look;
}
/** anybody from town, dressed for Saturday. The same seed is always the same person */
export const bowler = (seed: number, team: Team, name = '', lod = 0.5): Look => {
  let q = folk(seed, 86, lod);
  /* a league night is for grown-ups */
  for (let i = 1; (q.age ?? 30) < 18; i++) q = folk(seed + i * 101, 86, lod);
  return dressed(q, team, name);
};
/** Dot Beaudry, 63. Has never sat down in front of a customer */
export const DOT: Look = {
  ...folk(5058),
  name: 'Dot',
  age: 63,
  h: 1.57,
  lod: 0.75,
  skin: '#b87c54',
  blush: '#b8684a',
  eye: '#2a1a10',
  brow: '#6a625a',
  lips: '#a0483c',
  build: 1.06,
  belly: 0.02,
  fem: 0.8,
  seed: 5058,
  hair: { s: 'bun', c: '#a8a49c' },
  beard: undefined,
  stache: undefined,
  hat: undefined,
  scarf: undefined,
  skirt: undefined,
  jacket: undefined,
  glasses: { c: '#7a3a2c', round: false },
  top: { p: bowling('second', 'Dot'), sp: plain(TEAMS.second.c, 0.14), fit: 0.6, sleeve: 0.42, collar: 'shirt', collarC: '#25605a' },
  pants: { p: plain('#3b342c'), fit: 0.4 },
  shoes: { c: '#8a2f24', sole: '#e8dcc0', t: 'shoe' },
} as Look;
/** Kyle, 17, on the rare occasions when there is more of him than legs */
export const KYLE: Look = {
  ...folk(5017),
  name: 'Kyle',
  age: 17,
  h: 1.78,
  lod: 0.75,
  skin: '#e3b592',
  build: 0.88,
  belly: 0,
  fem: 0,
  seed: 5017,
  freckles: true,
  hair: { s: 'mop', c: '#a86a34' },
  beard: undefined,
  stache: undefined,
  glasses: undefined,
  hat: undefined,
  scarf: undefined,
  skirt: undefined,
  top: { p: plain('#d8d0bc'), fit: 0.4, collar: 'crew', collarC: '#c0402c' },
  jacket: {
    p: (g: any, w: number, h: number, r: any) => {
      plain('#8a3a2c', 0.16)(g, w, h, r);
      g.fillStyle = 'rgba(30,50,36,.5)';
      for (let i = 0; i < 26; i++) g.fillRect((i / 26) * w, 0, w * 0.016, h);
      for (let i = 0; i < 9; i++) g.fillRect(0, (i / 9) * h, w, h * 0.05);
    },
    sp: plain('#8a3a2c', 0.16),
    fit: 0.6,
    open: 0.5,
    collar: 'flat',
    collarC: '#7a3226',
  },
  pants: { p: denim('#3a4a66'), fit: 0.5, len: 0.94 },
  socks: '#e8dfc8',
  shoes: { c: '#d8cdb4', sole: '#f2ead8', t: 'sneaker' },
} as Look;
/* Until the folk writer's Dot and Kyle are here, these two answer when they are called. Whoever comes later replaces them */
LOCALS.dot ??= DOT;
LOCALS.kyle ??= KYLE;
VOICE.dot ??= { n: 'Dot', c: '#e0a870', p: 0.9 };
VOICE.kyle ??= { n: 'Kyle', c: '#a8c8a0', p: 1.06 };

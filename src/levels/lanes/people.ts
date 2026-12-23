// Shirts with somebody's job on the back, and the two people without whom nothing here would stand up again.
import type { Look, Painter } from '../../actors/character';
import { denim, folk, LOCALS, plain, VOICE } from '../../actors/cast';
import { backName, TEAMS } from './prints';
import { F } from '../../kit/signs';
export type Team = keyof typeof TEAMS;
const dark = (c: string, k: number) => {
  const n = parseInt(c.slice(1), 16),
    q = (v: number) => Math.min(255, Math.round(v * k));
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
    /* big hair has a yellow streak in it unless it is told not to, and that streak is Vic's */
    hair: l.hair?.s === 'big' && !l.hair.c2 ? { ...l.hair, c2: dark(l.hair.c, 1.3) } : l.hair,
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
/** Dot Beaudry, 63. Has never sat down in front of a customer. The folk writer's Dot replaces this one as soon as she is loaded */
export const DOT: Look = {
  name: 'Dot',
  age: 63,
  h: 1.57,
  lod: 0.75,
  skin: '#b98a66',
  blush: '#a8684c',
  eye: '#3a2a1e',
  brow: '#4a4038',
  lips: '#a84a44',
  build: 1.14,
  belly: 0.02,
  fem: 0.8,
  seed: 6307,
  hair: { s: 'afro', c: '#8a827a', c2: '#c8c2b8' },
  top: { p: plain('#8a2f3a', 0.14), sp: plain('#8a2f3a', 0.14), fit: 0.8, sleeve: 0.46, collar: 'shirt', collarC: '#e0a83a', hem: -0.08 },
  pants: { p: denim('#3a4458'), fit: 0.45 },
  shoes: { c: '#8a2f3a', sole: '#e0a83a', t: 'shoe' },
} as Look;
/** Kyle, 17, on the rare occasions when there is more of him than legs. A stand-in too */
export const KYLE: Look = {
  name: 'Kyle',
  age: 17,
  h: 1.88,
  lod: 0.65,
  skin: '#ecc2a2',
  blush: '#e08a74',
  eye: '#6a8aa8',
  brow: '#a88448',
  build: 0.9,
  freckles: true,
  seed: 1731,
  hair: { s: 'mop', c: '#d8b468', c2: '#b8904a' },
  top: { p: plain('#e8e0cc'), fit: 0.4, collar: 'crew', collarC: '#3f6a8a' },
  jacket: { p: plain('#5a6a3c'), sp: plain('#5a6a3c'), fit: 0.8, open: 0.56, collar: 'hood', collarC: '#5a6a3c', sleeve: 0.86 },
  pants: { p: denim('#6a83a8'), fit: 0.4, len: 0.93 },
  shoes: { c: '#8a2f3a', sole: '#e0a83a', t: 'shoe' },
} as Look;
/* Until the folk writer's Dot and Kyle are here, these two answer when they are called. Whoever comes later replaces them */
LOCALS.dot ??= DOT;
LOCALS.kyle ??= KYLE;
VOICE.dot ??= { n: 'Dot', c: '#e0a870', p: 0.9 };
VOICE.kyle ??= { n: 'Kyle', c: '#a8c8a0', p: 1.06 };

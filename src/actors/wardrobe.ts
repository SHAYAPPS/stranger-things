// What people wear when. `CAST` says what somebody always wears; here are their other clothes, and on which day of the story they put them on.
// A scene gets the clothes of its day by itself (`Dir.actor`), and may say more: `s.dress('week')`, `s.dress('night')`, `s.dress({ june: 'coat', wren: 'blanket' })`.
// Outline first: hair, hat and height stay the same, so that everybody can still be told from behind.
import type { Look, Painter } from './character';
import { CAST, denim, front, jersey, jerseySl, knit, LOCALS, plaid, plain, shirt, stripes, workJacket } from './cast';
import type { Day } from '../kit/current';
import { TAU } from '../core/util';

export type Outfit = Partial<Look>;
// ---------- cloth
/** pajamas: thin stripes down, buttons, and an edge in the darker color */
const flannel = (c: string, l: string): Painter => {
  const cloth: Painter = (g, w, h, r) => {
    plain(c, 0.12)(g, w, h, r);
    g.fillStyle = l;
    for (let x = 0; x < w; x += w / 46) g.fillRect(x, 0, 2.5, h);
    g.fillRect(0, h * 0.965, w, h * 0.035);
  };
  return front((g, w, h, r) => {
    cloth(g, w, h, r);
    g.fillStyle = l;
    g.fillRect(w * 0.494, 0, w * 0.012, h);
    g.fillStyle = '#f0ead8';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(w * 0.5, h * (0.1 + i * 0.19), 6, 0, TAU);
      g.fill();
    }
    g.strokeStyle = l;
    g.lineWidth = 4;
    g.strokeRect(w * 0.545, h * 0.24, w * 0.055, h * 0.15);
  }, cloth);
};
/** wide ribs, soft in the light */
const cord = (c: string): Painter => {
  const cloth: Painter = (g, w, h, r) => {
    plain(c, 0.12)(g, w, h, r);
    for (let x = 0; x < w; x += 9) {
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.fillRect(x, 0, 3, h);
      g.fillStyle = 'rgba(255,240,210,.07)';
      g.fillRect(x + 4, 0, 3, h);
    }
  };
  return front((g, w, h, r) => {
    cloth(g, w, h, r);
    g.strokeStyle = 'rgba(0,0,0,.34)';
    g.lineWidth = 4;
    for (const x of [0.3, 0.6]) g.strokeRect(w * x, h * 0.62, w * 0.1, h * 0.2);
  }, cloth);
};
/** the shirt of the Saturday league: a yoke in the second color, and the name of the alley across the back */
const league = (c: string, c2: string): Painter =>
  front(
    (g, w, h, r) => {
      plain(c, 0.12)(g, w, h, r);
      g.fillStyle = c2;
      g.fillRect(0, 0, w, h * 0.17);
      g.fillRect(w * 0.488, 0, w * 0.024, h);
      g.fillStyle = '#f0ead8';
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(w / 2, h * (0.07 + i * 0.16), 5, 0, TAU);
        g.fill();
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const x of [0, w]) {
        g.font = `italic bold ${w * 0.052}px Georgia`;
        g.fillText('Marrow', x, h * 0.36);
        g.fillText('Lanes', x, h * 0.48);
        g.fillRect(x - w * 0.07, h * 0.545, w * 0.14, 4);
      }
      g.font = `italic ${w * 0.022}px Georgia`;
      g.fillText('Marrow Lanes', w * 0.575, h * 0.27);
    },
    (g, w, h, r) => {
      plain(c, 0.12)(g, w, h, r);
      g.fillStyle = c2;
      g.fillRect(0, h * 0.3, w, h * 0.05);
    },
  );
const LANE: Look['shoes'] = { c: '#8c2f2a', c2: '#e0d0a8', sole: '#a8794a', t: 'lane' },
  socks = (c: string): Look['shoes'] => ({ c, sole: c, t: 'sock' });
/** bare feet in socks, no hat, nothing round the neck */
const bed = (c: string, l: string, sock = '#d8d0bc'): Outfit => ({
  top: { p: flannel(c, l), fit: 0.7, collar: 'shirt', collarC: l, hem: -0.12, flare: 0.012 },
  jacket: undefined,
  skirt: undefined,
  scarf: undefined,
  hat: undefined,
  pack: undefined,
  phones: undefined,
  tie: undefined,
  badge: undefined,
  pants: { p: flannel(c, l), fit: 0.75 },
  shoes: socks(sock),
});

// ---------- whose they are
interface Closet {
  /** what they put on, on which day. Days that are missing: what they always wear */ days?: Partial<Record<Day, string>>;
  [outfit: string]: Outfit | Closet['days'];
}
export const WARDROBE: Record<string, Closet> = {
  june: {
    /* on Tuesday she has not been to bed */
    days: { wed: 'flannel', thu: 'rust', fri: 'lantern', sat: 'stripes', sun: 'coat', week: 'mustard' },
    flannel: {
      top: {
        p: plaid('#3f7a74', '#24464a', '#e2b65a', 8, 6),
        sp: plaid('#3f7a74', '#24464a', '#e2b65a', 5, 6),
        fit: 0.7,
        collar: 'shirt',
        collarC: '#2f5753',
        hem: -0.1,
      },
      pants: { p: cord('#6e4a2e'), fit: 0.4 },
    },
    rust: {
      top: {
        p: knit('#7d3b2a', '#ead9b8', '#3f7a74'),
        sp: knit('#7d3b2a', '#ead9b8', '#3f7a74', true),
        fit: 0.7,
        collar: 'roll',
        collarC: '#7d3b2a',
        hem: -0.02,
      },
    },
    mustard: {
      top: {
        p: knit('#b9842c', '#f0e6cf', '#7d3b2a'),
        sp: knit('#b9842c', '#f0e6cf', '#7d3b2a', true),
        fit: 0.7,
        collar: 'roll',
        collarC: '#b9842c',
        hem: -0.02,
      },
      jacket: { p: cord('#2f4a4f'), fit: 0.6, open: 0.6, collar: 'flat', collarC: '#e0d3b4', edge: '#26393d', hem: -0.05 },
    },
    stripes: {
      top: { p: stripes('#e4ddca', '#3f7a74', 9, 0.34), fit: 0.5, collar: 'crew', collarC: '#3f7a74', hem: -0.03 },
      jacket: { p: denim('#4a6a90'), fit: 0.5, open: 0.6, collar: 'flat', collarC: '#4e6d93', edge: '#3b5577', hem: 0.02 },
      pants: { p: cord('#6e4a2e'), fit: 0.4 },
    },
    coat: { jacket: { p: cord('#7a4a2c'), fit: 0.8, open: 0.42, collar: 'fur', collarC: '#dccba6', edge: '#5c351e', hem: -0.1 } },
    lantern: {
      top: {
        p: knit('#2f4a4f', '#e9dfc8', '#c8553d'),
        sp: knit('#2f4a4f', '#e9dfc8', '#c8553d', true),
        fit: 0.7,
        collar: 'roll',
        collarC: '#e9dfc8',
        hem: -0.02,
      },
      jacket: { p: cord('#7a4a2c'), fit: 0.8, open: 0.42, collar: 'fur', collarC: '#dccba6', edge: '#5c351e', hem: -0.1 },
      pants: { p: cord('#3a3550'), fit: 0.4 },
    },
    indoors: { phones: undefined, jacket: undefined, shoes: socks('#d9d2c0') },
    night: bed('#a9c0ba', '#4f7a76'),
  },
  toby: {
    /* from Monday to Friday he has other worries. On Saturday he wears a sweater that June has grown out of, and it is still too long */
    days: { sat: 'handmedown', sun: 'coat', week: 'week' },
    handmedown: {
      top: {
        p: knit('#7d3b2a', '#ead9b8', '#3f7a74'),
        sp: knit('#7d3b2a', '#ead9b8', '#3f7a74', true),
        fit: 1.5,
        hem: -0.34,
        flare: 0.018,
        collar: 'roll',
        collarC: '#7d3b2a',
      },
      pants: { p: denim('#4a6488'), fit: 0.5 },
    },
    coat: {
      top: {
        p: knit('#7d3b2a', '#ead9b8', '#3f7a74'),
        sp: knit('#7d3b2a', '#ead9b8', '#3f7a74', true),
        fit: 0.8,
        collar: 'roll',
        collarC: '#7d3b2a',
      },
      jacket: { p: workJacket('#3d5f7a', '#2a4255'), fit: 1.2, open: 0.34, collar: 'hood', collarC: '#34516a', edge: '#d8b04a', hem: -0.34 },
      pants: { p: denim('#4a6488'), fit: 0.5 },
    },
    week: {
      top: {
        p: jersey('#e9e3d2', '#1f5c46', '#d9a032', '14'),
        sp: jerseySl('#e9e3d2', '#1f5c46', '#d9a032'),
        fit: 1.5,
        hem: -0.42,
        flare: 0.02,
        collar: 'crew',
        collarC: '#1f5c46',
      },
      pants: { p: cord('#6e4a2e'), fit: 0.5 },
      shoes: { c: '#c0452f', sole: '#ece6d8' },
    },
    indoors: { hat: undefined, jacket: undefined, shoes: socks('#c9b89a') },
    night: { ...bed('#c4cfdc', '#48658c', '#c9b89a'), hat: undefined },
  },
  dez: {
    days: { tue: 'school', wed: 'green', fri: 'lantern', sat: 'vest', sun: 'watches', week: 'lantern' },
    school: { top: { p: shirt('#c8d2d4', '#7a8a90'), fit: 0.35, collar: 'shirt', collarC: '#dbe2e2', hem: 0.04 } },
    green: { top: { p: stripes('#dcd3b4', '#3f6b4a', 7, 0.4), fit: 0.3, collar: 'crew', collarC: '#3f6b4a' } },
    /* his mother has had a word with him */
    lantern: { top: { p: shirt('#ead9a8', '#a8823c'), fit: 0.35, collar: 'shirt', collarC: '#efe2b8', hem: 0.05 }, tie: '#7a2f2a' },
    vest: {
      top: { p: shirt('#e6dfcf', '#a89a80'), fit: 0.35, collar: 'shirt', collarC: '#efe9da', hem: 0.04 },
      jacket: {
        p: knit('#6b2f3a', '#e6d2a0', '#c08a3a'),
        sp: shirt('#e6dfcf', '#a89a80'),
        fit: 0.3,
        open: 0.3,
        collar: 'none',
        edge: '#54232d',
        hem: -0.02,
      },
    },
    /* from Peltier's window: four, because one of them must be right */
    watches: { watches: [3, 1] },
    indoors: { jacket: undefined, pack: undefined, shoes: socks('#8a9a6a') },
    night: bed('#d8c9a0', '#8a5a34', '#8a9a6a'),
  },
  wren: {
    days: { week: 'week' },
    /* June's, with the sleeves pushed up, over her own skirt */
    indoors: {
      top: {
        p: knit('#2f4a4f', '#e9dfc8', '#c8553d'),
        sp: knit('#2f4a4f', '#e9dfc8', '#c8553d', true),
        fit: 1.0,
        collar: 'shirt',
        collarC: '#e6dfcd',
        hem: -0.1,
        sleeve: 0.86,
      },
      skirt: { p: plain('#5a5a62'), len: 0.2, flare: 0.045 },
      shoes: socks('#c8553d'),
    },
    blanket: { blanket: ['#5d6f86', '#e2d8bf'] },
    week: {
      top: {
        p: knit('#e4dac2', '#9c2f2c', '#2f4a4f'),
        sp: knit('#e4dac2', '#9c2f2c', '#2f4a4f', true),
        fit: 0.6,
        collar: 'shirt',
        collarC: '#efe9da',
        hem: 0.0,
      },
      skirt: { p: cord('#7a3b2c'), len: 0.19, flare: 0.05 },
      pants: { p: plain('#3f4a52', 0.1), fit: 0 },
      shoes: { c: '#b8412f', sole: '#ece6d8' },
      whistle: false,
    },
    night: bed('#d9b9b4', '#9c4a48'),
  },
  ada: {
    days: { sun: 'coat' },
    coat: {
      jacket: { p: workJacket('#39434a', '#252d33'), fit: 1, open: 0.26, collar: 'fur', collarC: '#8c7350', edge: '#2a3238', hem: -0.16 },
      gloves: '#3a3028',
    },
    league: {
      top: { p: league('#3f6b66', '#1f3f3f'), fit: 0.55, collar: 'shirt', collarC: '#1f3f3f', hem: -0.06 },
      jacket: undefined,
      tie: undefined,
      badge: undefined,
      pants: { p: plain('#4a4338'), fit: 0.35 },
      shoes: LANE,
    },
  },
  vic: {
    days: { wed: 'red', fri: 'lantern', sat: 'knit' },
    red: { top: { p: plain('#8c2f3a'), fit: 0.2, collar: 'crew', collarC: '#6f2430' } },
    knit: {
      top: { p: stripes('#c08a2e', '#3a2a40', 5, 0.3), fit: 1.0, collar: 'roll', collarC: '#c08a2e', hem: -0.12, flare: 0.01 },
      jacket: undefined,
      phones: 'neck',
    },
    lantern: {
      jacket: { p: plain('#2f2c3a'), fit: 0.8, open: 0.5, collar: 'lapel', collarC: '#26232f', edge: '#221f2a', hem: -0.32 },
      scarf: '#a8375a',
    },
    league: { top: { p: league('#6b3a5e', '#e0b04a'), fit: 0.5, collar: 'shirt', collarC: '#e0b04a', hem: -0.04 }, jacket: undefined, shoes: LANE },
  },
  ray: {
    days: { wed: 'henley', sat: 'sweater', sun: 'coat', week: 'henley' },
    henley: { top: { p: shirt('#6f7f8c', '#d8d0bc', false), fit: 0.4, collar: 'crew', collarC: '#5c6a76' } },
    sweater: {
      top: { p: plain('#5c6a4c'), fit: 0.8, collar: 'roll', collarC: '#4f5c42', hem: -0.05 },
      jacket: { p: workJacket('#8a6a3e', '#5f4526'), fit: 0.7, open: 0.5, collar: 'flat', collarC: '#4a3420', edge: '#5f4526', hem: -0.04 },
    },
    coat: { top: { p: plain('#5c6a4c'), fit: 0.8, collar: 'roll', collarC: '#4f5c42', hem: -0.05 }, gloves: '#8a6a3e' },
    indoors: { hat: undefined, jacket: undefined, shoes: socks('#8a857a') },
    /* a robe that was a present, some years ago */
    night: {
      hat: undefined,
      top: { p: plain('#d8d2c2'), fit: 0.3, collar: 'crew', collarC: '#c9c2b0' },
      jacket: {
        p: plaid('#3a4a5c', '#8a6a4a', '#22303c', 8, 7),
        sp: plaid('#3a4a5c', '#8a6a4a', '#22303c', 5, 6),
        fit: 0.6,
        open: 0.34,
        collar: 'lapel',
        collarC: '#2a3848',
        edge: '#2a3848',
        hem: -0.42,
      },
      pants: { p: flannel('#9aa4ac', '#5a6874'), fit: 0.7 },
      shoes: socks('#8a857a'),
    },
    league: { top: { p: league('#7a3a2c', '#e6d8b4'), fit: 0.6, collar: 'shirt', collarC: '#e6d8b4', hem: -0.06 }, jacket: undefined, shoes: LANE },
  },
  gil: {
    league: {
      top: { p: league('#35506e', '#d8a83a'), fit: 0.55, collar: 'shirt', collarC: '#d8a83a', hem: -0.06 },
      hat: undefined,
      tie: undefined,
      badge: undefined,
      pants: { p: denim('#3c5478'), fit: 0.35 },
      shoes: LANE,
    },
  },
  fern: {
    league: { top: { p: league('#a8472e', '#f0e2c0'), fit: 0.5, collar: 'shirt', collarC: '#f0e2c0', hem: -0.04 }, scarf: undefined, shoes: LANE },
  },
};
/** what anybody can put on */
const ANY: Record<string, (L: Look) => Outfit> = {
  league: () => ({ shoes: LANE }),
  blanket: () => ({ blanket: ['#7a4a40', '#e2d8bf'], scarf: undefined, pack: undefined }),
  indoors: () => ({ hat: undefined, jacket: undefined, gloves: undefined, scarf: undefined, pack: undefined }),
};
const made = new Map<Look, Record<string, Look>>();
/** a look with something else on: always the same object for the same question, so that a body is only made once. Works for strangers as well: `inThe(folk(12), 'league')` */
export function inThe(L: Look, outfit: string, own?: Outfit): Look {
  const o = own || ANY[outfit]?.(L);
  if (!o) return L;
  let m = made.get(L);
  if (!m) made.set(L, (m = {}));
  return (m[outfit] ??= { ...L, ...o });
}
export const has = (id: string, outfit: string) => !!(WARDROBE[id]?.[outfit] || ANY[outfit]);
/** what they wear on a day of the story */
export const onDay = (id: string, d: Day) => WARDROBE[id]?.days?.[d] || '';
/** somebody in other clothes: `dressed('june', 'night')`, and for a coat over what they wear that day `dressed('june', 'flannel', 'coat')` */
export function dressed(id: string, ...on: (string | undefined)[]): Look {
  let L = CAST[id] || LOCALS[id];
  for (const o of on) if (L && o) L = inThe(L, o, WARDROBE[id]?.[o] as Outfit | undefined);
  return L;
}
export const EPISODE: Day[] = ['mon', 'mon', 'tue', 'wed', 'thu', 'thu', 'fri', 'sat', 'sun'];

// THE NIGHT CALLERS. Three people are awake when Vic is on the air: a baker, a night nurse, and somebody on a county plow who only gives the name
// Windrow. One call an episode, on any radio the player passes. Two of the three are people you know by day, and only an attentive ear finds out:
// the nurse is Mrs. Dunn next door (dunn.ts), at Linnea Maki's old desk, and Windrow is VERA NIEMI, 61, the crossing guard, who counts children.
// The baker is LOU, Luisa Zanetti, 52, floury to the elbows.
//
// callers.<episode>   true   that call has been heard
// pie.lou             true   Toby has eaten hers where she could watch
// recall.1981         true   Windrow has said on the air who Doorstep was (only if somebody has found his strip of tape)
// For scenes: nightCall(s, episode, { at, r }) puts the call of that episode on a radio. DESK is the beat for the-last-call.
import { E } from '../../core/engine';
import type { Dir } from '../../story/director';
import { flag, has, met, setFlag } from '../state';
import { neighbours, LIGHTS, type Ctx } from './who';
import { plain, stripes } from '../../actors/cast';
import type { Painter } from '../../actors/character';
import type { Line } from '../talk';
import { asker, oneLine, remembers, said, steps, type Lines, type Telling } from './telling';
import { beside, can, carryFlat, crate, doughnutBox, give, kerchief, lap, looks, OWN, paddle, pie, putOn, sash, takes, wear } from './carried';

type Call = [who: string, text: string, name?: string];
const NURSE = 'Night nurse',
  PLOW = 'Windrow';
/** what is said, by episode. `dunn` and `vera` are on the line under other names, in their own voices */
export const CALLS: Record<number, Call[]> = {
  1: [
    ['vic', "Dead Air. You're up late, or early."],
    ['lou', "Play me something slow, hon. The bread's ahead of me."],
  ],
  2: [
    ['vic', "Dead Air, you're on with Vic."],
    ['dunn', "It's only the clinic. Nobody's worse. I just like the company.", NURSE],
    ['vic', "Stay on. I'll put the phone by the record."],
  ],
  3: [
    ['vera', "Windrow. No snow yet. I'm just sitting in it.", PLOW],
    ['vic', 'Anybody out on the roads?'],
    ['vera', 'No. ...One short.', PLOW],
  ],
  4: [
    ['lou', "Tell the second floor I've got rolls."],
    ['dunn', "Tell the bakery I've got till six.", NURSE],
    ['vic', "You do know you're both on the *phone*."],
  ],
  5: [
    ['vera', "There's a lamp on the dam road that isn't on my map.", PLOW],
    ['vic', "Don't get out and look at it."],
    ['vera', "I never get out. That's the job.", PLOW],
  ],
  7: [['vic', "It's two o'clock and the phone isn't ringing. I don't like it."]],
};
/** once somebody has found the strip of tape with DOORSTEP on it: the end of the next call, whoever that was from */
const doorstep: Call[] = [
  ['vera', "Doorstep. You out there? ...He always signed off 'nearly home.'", PLOW],
  ['vic', 'You still try him?'],
  ['vera', 'Ten-four, kid. Look both ways.', PLOW],
];
const tape = () => has('keep-1981') && !flag('recall.1981');
/** Saturday afternoon, for the-last-call: Vic works out where the nurse is sitting */
export const DESK: Call[] = [
  ['vic', "You're calling from the desk by the window."],
  ['dunn', 'It hums.', NURSE],
  ['vic', 'I know. Somebody used to call me from it.'],
];
/**
 * Tonight's call, out of a radio: at once, or when the player comes within `r` meters of `at`. Heard once an episode. It waits for nobody
 * and nobody waits for it; it stops between two lines when a cut begins and goes on afterwards.
 */
export function nightCall(s: Dir, episode: number, o: { at?: number[]; r?: number; delay?: number } = {}) {
  const l = CALLS[episode],
    key = 'callers.' + episode;
  if (!l || flag(key)) return;
  s.bg(
    (async () => {
      if (o.at) {
        const [x, y, z] = o.at.length > 2 ? o.at : [o.at[0], 0, o.at[1]];
        void y;
        await s.until(() => !!E.player.a && Math.hypot(E.player.pos.x - x, E.player.pos.z - z) < (o.r ?? 5));
      }
      await s.wait(o.delay ?? 0.6);
      setFlag(key);
      const more = tape();
      for (const [who, text, name] of more ? [...l, ...doorstep] : l) {
        await s.until(() => !E.cine);
        await s.say(who, text, { radio: true, name });
        await s.wait(0.45);
      }
      if (more) setFlag('recall.1981');
    })(),
  );
}

// ---------- Vera
const VERA: Lines = {
  mon: ["!Thirty, thirty-one. That's all of you. Go home.", "Come January you'll hear me go by. Three, four in the morning.", '~Go home.'],
  wed: ["!Thirty. Don't say anything. I can count.", 'Take the inside of the sidewalk. Both of you.', '~The inside.'],
  fri: {
    wren: ["!Thirty-one. ...That can't be right.", "You're not one of mine. ...You cross like one of mine.", "~I'll count again."],
    any: ['You still never look left.', '~Left.'],
  },
  sat: ['!Thirty-one.', "Go on. I've got the road.", '~Go on.'],
  week: ['!Thirty-two, all week.', 'I count twice for the fun of it.', '~Thirty-two.'],
};
/** her orange over whatever the weather wants */
neighbours({
  id: 'vera',
  name: 'Vera Niemi',
  job: 'Crossing guard. Something else at night.',
  c: '#e8b86a',
  p: 0.84,
  who: 'the crossing guard',
  light: 'plow',
  look: looks({
    name: 'Vera Niemi',
    h: 1.64,
    age: 61,
    fem: 0.6,
    build: 1.16,
    sh: 1.06,
    hip: 1.04,
    belly: 0.03,
    skin: '#e6bda4',
    blush: '#cc7f6c',
    eye: '#5d7a8a',
    eyeR: 0.94,
    brow: '#8f8a80',
    browT: 1.2,
    nose: 1.05,
    jaw: 1.08,
    lips: '#b0705e',
    hair: { s: 'crop', c: '#c4c0b6', c2: '#aeaaa0' },
    hat: { s: 'beanie', c: '#d9682b', c2: '#e9e6da' },
    top: { p: plain('#b8b0a0'), fit: 0.5, collar: 'roll', collarC: '#b8b0a0' },
    jacket: {
      p: stripes('#2c3a52', '#26324a', 8, 0.5),
      sp: stripes('#2c3a52', '#26324a', 9, 0.5),
      fit: 1.15,
      open: 0.08,
      collar: 'stand',
      collarC: '#2c3a52',
      hem: -0.1,
    },
    pants: { p: plain('#4a4c50'), fit: 0.7 },
    shoes: { c: '#d8d4cc', sole: '#8a8a8a', t: 'boot' },
    gloves: '#8c2f3a',
    lod: 0.6,
    seed: 5061,
    /* fifty winters out of a side window */
    face: {
      jaw: 1.05,
      chin: 0.25,
      cheek: 0.8,
      bone: 0.15,
      ridge: 0.45,
      nose: 1.05,
      noseW: 1.1,
      noseL: 0,
      tip: 0.5,
      bridge: 0.25,
      bump: 0,
      tilt: -0.03,
      hood: 0.12,
      bag: 0.4,
      tired: 0.1,
      mouth: 1.14,
      upLip: 0.6,
      loLip: 0.8,
      ear: 1.1,
      earOut: 0.25,
      browT: 0.95,
      browA: -0.05,
      lines: 0.7,
      ruddy: 0.95,
      mole: null,
    },
    rest: { bi: -0.1, bo: 0.15, up: 0.18, low: 0.2 },
    manner: { hands: 0.8, head: 1, side: 'R', habit: ['warm', 'heels'], stance: 'hip' },
  }),
  days: {
    mon: { at: 'school.cross', or: [79, -12], yaw: -1.57, do: 'paddle' },
    wed: { at: 'school.cross', or: [79, -12], yaw: -1.57, do: 'paddle' },
    fri: { at: [48.6, -5.2], yaw: 2.6, do: 'watch' },
    sat: { at: 'school.cross', or: [79, -12], yaw: -1.57, do: 'paddle' },
    week: { at: [48.6, -5.2], yaw: 2.6, do: 'watch' },
  },
  dress: ({ a, day }) => {
    wear(a, 'chest', 'sash', sash(a.look.h));
    if (day !== 'fri' && day !== 'week' && !can('paddle')) give(a, 'R', paddle(), { up: 1.35, carry: 'lantern' });
  },
  talk: oneLine(VERA),
});
remembers('vera', 1974, ['vera', "Twelve years I've been starting her with a screwdriver.", { after: 0.7 }], ['vera', 'Look both ways.']);
LIGHTS.vera = {
  who: 'vera',
  light: 'plow',
  order: 60,
  known: () => met('vera') > 0 || !!flag('callers.3'),
  line: () => 'Windrow here. Roof lamp, headlamps, the lot.',
  call: () => [
    ['vera', 'Windrow here. Roof lamp, headlamps, the lot.', { name: PLOW }],
    ['vic', 'I know that voice. You used to stop traffic for me.'],
    ['vera', 'Look both ways.', { name: 'Vera' }],
    ...(tape() ? ([['vera', "And Doorstep. You're nearly home.", { name: 'Vera' }]] as Line[]) : []),
  ],
};

// ---------- Lou
const LOU: Lines = {
  mon: "I've been up since two. Say it slowly and pay in coins.",
  wed: ["He's going in every box I fold.", 'Under the donuts. So they find him last.'],
  fri: {
    wren: "Take one. It's hot, hon. ...It's *hot*. Nobody ever listens.",
    vic: [[['me', 'Lantern Night, Lou. In your own words.'], ['lou', 'Two hundred donuts. Ask me tomorrow.']], "You're shorter than your voice, hon.", '~Shorter.'], // prettier-ignore
    any: "Two hundred donuts. I've been up since two. ...Yesterday's two.",
  },
  sat: 'Go on home and lie down. No, on your side.',
  week: ['We tried breakfast, the three of us. We all fell asleep in the jam.', "~The jam's fine. We checked."],
};
const eat = async (t: Telling) => {
  await t.lines(['lou', 'Eat that here. I want to watch.']);
  takes(t, lattice);
  await t.lines(['me', 'All of it?'], ['lou', "I've been making it since Monday. I didn't know what else to do with it."]);
  setFlag('pie.lou');
};
const lattice = pie('lattice', '#d9a45c', '#6a2a3a');
const ROSE = '#a85f6c';
/** a white bib with straps over a rose-colored cardigan, and flour on both */
const apron: Painter = (g, w, h, r) => {
  plain(ROSE, 0.14)(g, w, h, r);
  g.fillStyle = 'rgba(40,14,20,.35)';
  g.fillRect(w * 0.29, h * 0.24, w * 0.42, h);
  g.fillStyle = '#efe9dc';
  g.fillRect(w * 0.3, h * 0.25, w * 0.4, h);
  for (const q of [-1, 1]) {
    g.beginPath();
    g.moveTo(w * (0.5 + q * 0.2), h * 0.27);
    g.lineTo(w * (0.5 + q * 0.165), h * 0.27);
    g.lineTo(w * (0.5 + q * 0.13), 0);
    g.lineTo(w * (0.5 + q * 0.165), 0);
    g.fill();
  }
  /* the strings go round her once and are tied in front */
  g.fillRect(0, h * 0.8, w, h * 0.035);
  g.fillStyle = 'rgba(110,96,80,.55)';
  g.fillRect(0, h * 0.835, w, 2);
  g.fillRect(w * 0.3, h * 0.79, w * 0.4, 2);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,253,246,${0.05 + r() * 0.16})`;
    g.beginPath();
    g.arc(w * (0.2 + r() * 0.6), h * (0.3 + r() * 0.7), 4 + r() * 22, 0, 7);
    g.fill();
  }
};
const flour: Painter = (g, w, h, r) => {
  plain(ROSE, 0.14)(g, w, h, r);
  const q = g.createLinearGradient(0, h * 0.35, 0, h);
  q.addColorStop(0, 'rgba(250,246,238,0)');
  q.addColorStop(0.5, 'rgba(250,246,238,.75)');
  q.addColorStop(1, 'rgba(250,246,238,.95)');
  g.fillStyle = q;
  g.fillRect(0, h * 0.35, w, h);
};
/** the apron goes on over a dark skirt */
const under: Painter = (g, w, h, r) => {
  plain('#5a3a44', 0.14)(g, w, h, r);
  g.fillStyle = 'rgba(20,8,12,.4)';
  g.fillRect(w * 0.285, 0, w * 0.43, h * 0.885);
  g.fillStyle = '#efe9dc';
  g.fillRect(w * 0.3, 0, w * 0.4, h * 0.87);
  g.fillStyle = 'rgba(110,96,80,.4)';
  g.fillRect(w * 0.42, h * 0.2, w * 0.16, 2);
};
neighbours({
  id: 'lou',
  name: 'Lou Zanetti',
  job: 'Bakes. Is always up.',
  c: '#eec6a4',
  p: 0.92,
  who: 'from the bakery',
  pace: 0.92,
  light: 'bakery',
  look: looks({
    name: 'Lou Zanetti',
    h: 1.59,
    age: 52,
    fem: 0.9,
    build: 1.24,
    sh: 1.08,
    hip: 1.1,
    belly: 0.045,
    skin: '#dcab88',
    blush: '#cf7a64',
    eye: '#3a2a1c',
    brow: '#3a2e28',
    browT: 1.2,
    nose: 1.18,
    jaw: 1.06,
    lips: '#b4584a',
    hair: { s: 'bun', c: '#4a3a34', c2: '#8f8580' },
    hat: OWN,
    top: { p: apron, sp: flour, fit: 0.55, collar: 'crew', collarC: ROSE, hem: -0.06, sleeve: 0.62 },
    skirt: { p: under, len: 0.24, flare: 0.05 },
    pants: { p: plain('#c9a98c', 0.06), fit: 0 },
    shoes: { c: '#efe9dc', sole: '#d8d0c0', t: 'shoe' },
    lod: 0.6,
    seed: 5252,
    /* round, warm from the oven, and up since two */
    face: {
      jaw: 1.03,
      chin: 0.05,
      cheek: 1,
      bone: 0,
      ridge: 0.3,
      nose: 1.08,
      noseW: 1.06,
      noseL: 0.1,
      tip: 0.15,
      bridge: 0.6,
      bump: 0,
      eyeR: 1.04,
      tilt: -0.02,
      hood: 0.18,
      bag: 0.7,
      tired: 0.75,
      mouth: 1.16,
      upLip: 1.1,
      loLip: 1.2,
      ear: 1,
      earOut: 0.1,
      browT: 0.92,
      browY: 0.006,
      browL: 1.05,
      lines: 0.4,
      ruddy: 0.7,
      mole: [-0.2, -0.2],
    },
    rest: { bi: 0.1, bo: 0.1, up: [0.25, 0.15], lid: 0.22, low: 0.2 },
    manner: { hands: 1, head: 1.1, side: 'both', habit: ['yawn', 'pat'], stance: 'hip' },
  }),
  days: {
    mon: { at: 'bakery.step', or: [22, -5.1], yaw: Math.PI, do: 'sit' },
    wed: { at: 'bakery.door', or: [24.2, -4.8], yaw: Math.PI, do: 'stand' },
    fri: { at: 'donuts.keep', or: [2, -8.2], yaw: Math.PI, do: 'pour' },
    sat: { at: [25.0, -5.3], yaw: Math.PI, do: 'stand' },
    week: { at: 'donuts.keep', or: [2, -8.2], yaw: Math.PI, do: 'pour' },
  },
  dress: ({ s, a, day }) => {
    putOn(a, kerchief('#eee7d8', ROSE), 0);
    if (day === 'mon') {
      /* she sits on whatever the bread came in; eyes shut */
      if (!s.w.marks['bakery.step']) beside(s.w, a, 0, -0.05, crate());
      a.an.seat = 0.44;
      a.expr('asleep');
      /* the apron lies over her knees */
      lap(s, a, [0], { top: 0.655, wide: 0.25, drop: 0.3, cloth: '#efe9dc' });
    }
    if (day === 'wed') carryFlat(s, a, doughnutBox());
    if (day === 'sat' && !flag('pie.lou')) carryFlat(s, a, lattice);
  },
  talk: (c: Ctx) =>
    c.day === 'sat' ? { ...said(LOU, c), talks: steps(c, ['lou pie', asker(c) === 'toby' && !flag('pie.lou'), eat]) } : said(LOU, c),
});
remembers(
  'lou',
  1983,
  ['lou', 'She bought a roll off me at two in the morning, in that dress.'],
  ['lou', "I said wait till six, I'll drive you. She said it was a warm night.", { after: 1.2 }],
);
LIGHTS.lou = {
  who: 'lou',
  light: 'bakery',
  order: 50,
  known: () => met('lou') > 0 || !!flag('callers.1'),
  line: () => "Bay Bakery. I'm always up, hon. You know that.",
};

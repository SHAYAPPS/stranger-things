// What there is to do in the Whitlocks' house when nobody has asked you to do anything, the five places where a birthday is
// written down, and the curtain.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { clamp, damp, V } from '../../core/util';
import { glide } from '../../story/kit';
import { lift } from './held';
import { NOTES, babyBack, card, cardIn, plate, recipe } from './prints';
import { pBaby } from './photos';
type Line = [who: string, text: string, o?: any];
/** a look at something where it stands, from in front of it: x is to its right */
async function look(s: Dir, p: THREE.Vector3, yaw: number, o: { d: number; x?: number; h?: number; fov?: number }, f: () => Promise<void>) {
  const c = Math.cos(yaw),
    n = Math.sin(yaw),
    at = (x: number, y: number, z: number) => V(p.x + x * c + z * n, p.y + y, p.z - x * n + z * c);
  await s.cut(async () => {
    s.shot({
      from: at(o.x ?? 0.12, o.h ?? 0.06, o.d),
      to: at((o.x ?? 0.12) * 0.4, (o.h ?? 0.06) * 0.6, o.d * 0.9),
      look: p,
      fov: o.fov ?? 34,
      dur: 9,
      hand: 0.4,
    });
    await f();
    await s.wait(0.2);
  });
}
const say = async (s: Dir, ls: Line[]) => {
  for (const [i, t, o] of ls) await s.say(i, t, o || {});
};
/** is somebody in the room to answer? */
const here = (s: Dir, id: string, r = 4.5) => {
  const a = s.get(id);
  return !!a && a.root.visible && a.pos.distanceTo(E.player.pos) < r;
};
const ME = () => E.player.a?.id || 'dez';
// ---------- the birthday
export type How = 'card' | 'recipe' | 'photo' | 'machine' | 'calendar';
/** The five places. Each one says the whole date by itself, in the thing and not in the talk */
export const DATES: Record<How, { at: (s: Dir) => THREE.Vector3; label: string; r: number; see: (s: Dir) => Promise<void> }> = {
  card: {
    at: (s) => s.w.obj.card,
    label: 'Read the card',
    r: 1.25,
    see: (s) =>
      lift(
        s,
        { w: 0.125, h: 0.17, px: [150, 204], front: card, in_: cardIn, edge: '#f4ecd8' },
        V(-1.08, 1.5515, -1.3),
        -Math.PI / 2 - 0.22,
        s.w.obj.cardCard,
        async ({ open }) => {
          await s.say('dez', "Mom's card. Lund's only sells the ones with loons on.");
          await open();
          await s.say('dez', "'And Desmond.' That's Dad's D.", { e: 'worried' });
          await s.say('dez', 'He signed it *for* me. Two weeks ago. And nobody said a word.', { e: 'sad' });
        },
      ),
  },
  recipe: {
    at: (s) => s.w.obj.tin,
    label: 'Look in the recipe tin',
    r: 1.2,
    see: (s) =>
      lift(s, { w: 0.15, h: 0.0934, px: [196, 122], front: recipe, edge: '#f4ecd2', d: 0.0008 }, V(-2.53, 1.0, -3.74), -0.18, null, async () => {
        await s.say('dez', "'Lorraine's own cake. Every October ninth.'");
        await s.say('dez', 'Two weeks ago there was *cake*.', { e: 'worried' });
        await s.say('dez', "I said, what's the occasion. I had *seconds*.", { e: 'sad' });
      }),
  },
  photo: {
    at: (s) => s.w.obj.baby,
    label: 'Take down the baby',
    r: 1.3,
    see: (s) =>
      lift(
        s,
        { w: 0.175, h: 0.219, px: [184, 230], front: pBaby, back: babyBack, edge: '#d8c8a4', d: 0.014, frame: { c: '#e8dcc4', w: 0.02 } },
        s.w.obj.babyFrame.position.clone(),
        -Math.PI / 2,
        s.w.obj.babyFrame,
        async ({ turn }) => {
          await s.say('dez', "That's Mom. Before she had opinions.");
          await turn();
          await s.say('dez', 'October ninth. Oh. Oh, *no*.', { e: 'scared' });
          await s.say('dez', 'She tells everybody she was a quiet baby.');
        },
      ),
  },
  machine: {
    at: (s) => s.w.obj.sewing,
    label: 'Read the brass plate',
    r: 1.25,
    see: (s) =>
      lift(s, { w: 0.13, h: 0.036, px: [230, 70], front: plate, edge: '#a88440', d: 0.002 }, V(-1.28, 0.965, -1.0), -Math.PI / 2, null, async () => {
        await s.say('dez', 'October ninth, 1962. Sixteen.', { e: 'worried' });
        await s.say('dez', "Sixty-two take away sixteen. Forty-six. Carry the... she's *forty*.");
        await s.say('dez', 'My mom is forty and I bought her nothing.', { e: 'sad' });
      }),
  },
  calendar: {
    at: (s) => s.w.obj.calendar,
    label: 'Look at the calendar',
    r: 1.35,
    see: (s) =>
      look(s, V(-4.9, 1.44, -1.47), Math.PI / 2, { d: 0.62, x: 0.1, h: 0.02, fov: 38 }, async () => {
        await s.say('dez', "The ninth's got a red ring on it. And a forty.");
        await s.say('dez', 'I thought that was *lanterns*.', { e: 'scared' });
      }),
  },
};
/**
 * The hunt: all five places are live, the moth knows the nearest, and it is over when one of them has been read. The other
 * four stay where they are for anybody who wants to feel worse. Gives back which one it was
 */
export async function findBirthday(s: Dir, o: { goal?: string } = {}): Promise<How> {
  s.goal(o.goal ?? "Find Mom's birthday. Don't ask");
  const all = Object.keys(DATES) as How[];
  const k = await s.p<How>((res) => {
    for (const h of all) {
      const D = DATES[h];
      s.w.use('date ' + h, D.at(s).clone(), D.label, () => res(h), { r: D.r });
    }
    const near = all.map((h) => ({ h, p: DATES[h].at(s) })).sort((a, b) => a.p.distanceTo(E.player.pos) - b.p.distanceTo(E.player.pos))[0];
    s.want = { k: 'use', p: near.p.clone(), r: DATES[near.h].r * 0.8, id: 'date ' + near.h };
    return () => {
      all.forEach((h) => s.w.unuse('date ' + h));
      s.want = null;
    };
  });
  E.player.a?.do('reach');
  await DATES[k].see(s);
  for (const h of all) if (h !== k) s.side(DATES[h].at(s), DATES[h].label, () => DATES[h].see(s), { r: DATES[h].r, id: 'date ' + h });
  return k;
}
// ---------- the curtain
/**
 * Dez draws the curtain, slowly: hold the button, and it moves as long as you do. Let go, and it stays where it is.
 * `on(k)` hears how far it is, for the music
 */
export async function drawCurtain(s: Dir, o: { goal?: string; secs?: number; on?: (k: number) => void } = {}) {
  const w = s.w,
    secs = o.secs ?? 3.4,
    set = w.obj.curtain as (q?: number) => number;
  let k = 0,
    was = 0,
    next = 0.06;
  const off = s.hook((dt) => {
    k = Math.max(k, clamp(s.hold / secs));
    const q = damp(set(), k, 7, dt);
    set(q);
    /* the rings, one at a time */
    if (q > next) {
      next = q + 0.07 + 0.05 * Math.random();
      const g = A.node({ p: w.obj.curtainAt, v: 0.5, rev: 0.25 });
      for (let i = 0; i < 3; i++)
        A.osc(g, A.c.currentTime + i * 0.031 + Math.random() * 0.01, 3100 + Math.random() * 1700, 0.05, 0.05, { w: 'sine' });
      A.nz(g, A.c.currentTime, 0.22, 0.1, { ty: 'bandpass', f: 1500, q: 0.7, a: 0.05 });
    }
    if (q !== was) o.on?.((was = q));
  });
  try {
    await s.use(w.obj.curtainAt, 'Draw the curtain', { goal: o.goal ?? 'Draw the curtain. Slowly', r: 1.9, hold: secs, g: '' });
    const from = set();
    k = 1;
    await glide(s, 0.7, (q) => (k = Math.max(from, q)));
  } finally {
    off();
  }
  set(1);
  o.on?.(1);
}
// ---------- the rest of the house
/** `dates` leaves out (false) or puts in (true) the five places with the birthday. `who` says the lines; only Dez has any */
export function whitlockLife(s: Dir, o: { dates?: boolean } = {}) {
  const w = s.w,
    O = w.obj,
    dez = () => ME() === 'dez',
    /** things that somebody other than Dez can look at too, but has nothing to say about */
    D = (at: any, label: string, f: () => Promise<void> | void, q: any = {}) => dez() && s.side(at, label, f, q);
  if (o.dates !== false && dez())
    for (const h of Object.keys(DATES) as How[])
      s.side(DATES[h].at(s), DATES[h].label, () => DATES[h].see(s), { r: DATES[h].r, id: 'date ' + h, again: true });
  // ---- things that work
  s.side(
    O.switch,
    'Lamp',
    () => {
      A.sfx('switch', { p: O.switch, v: 0.5 });
      O.lamps(!O.lampIsOn());
    },
    { r: 0.95, again: true, id: 'lamp' },
  );
  s.side(
    O.tester.p,
    'Press the tester',
    async () => {
      const l = O.tester.l;
      l.on = true;
      A.sfx('button', { p: O.tester.p, v: 0.4 });
      const h = A.loop('hum5', { p: O.tester.p, v: 0.0 } as any);
      A.sfx('bleep', { p: O.tester.p, v: 0.25, r: 0.5 });
      if (dez()) await s.say('dez', 'Good old Number Twelve. Dad built it out of a doorbell.');
      else await s.wait(0.7);
      h?.stop?.(0.05);
      l.on = false;
    },
    { r: 1.15, again: true, id: 'tester' },
  );
  s.side(
    O.pedal,
    'Try the pedal',
    async () => {
      const n = A.c.currentTime,
        g = A.node({ p: O.sewing, v: 0.6, rev: 0.15 });
      for (let i = 0; i < 16; i++) A.nz(g, n + i * 0.055 * (1 - i * 0.012), 0.03, 0.35, { ty: 'bandpass', f: 1900, q: 1.4 });
      A.osc(g, n, 84, 0.95, 0.12, { w: 'sawtooth', to: 120, a: 0.1 } as any);
      await s.wait(1);
      if (dez()) await s.say('dez', here(s, 'lorraine') ? "Wasn't me." : 'It still runs. It only behaves for *her*.');
      if (here(s, 'lorraine')) await s.say('lorraine', 'Foot. Off.', { name: 'Mom' });
    },
    { r: 0.95, id: 'pedal' },
  );
  radioKnob(s);
  // ---- to read
  s.side(
    [-3.24, 0.78, -1.74],
    'Read the list',
    async () => {
      await s.doc({
        kind: 'hand',
        title: 'The forty',
        date: 'L. W.',
        body: [
          ...['Aho', 'Virtanen', 'Halvorsen', 'Koski', 'Maki', 'Rautio'].map((n) => `**${n}** ${NOTES[n]}`),
          "**Calloway** I've asked five people what that house looked like. Five people looked at their shoes.",
        ],
      });
      if (dez()) await s.say('dez', 'Every one of these is a real house. Was.');
    },
    { r: 1.15, id: 'list', again: true },
  );
  D(O.plat, "Look at Mom's drawing", () =>
    look(s, V(-2.95, 0.92, 3.5), Math.PI, { d: 0.62, x: 0.08, h: 0.62, fov: 44 }, async () => {
      await say(s, [
        ['dez', 'The old town, off the survey sheets. It took her eleven evenings.'],
        ['dez', "Lot nine's got a question mark on it."],
        ['dez', "I know who lived on lot nine. I can't tell her how.", { e: 'sad', whisper: true }],
      ]);
    }),
  );
  D(
    O.pad,
    'Read the phone pad',
    async () => {
      await look(s, V(-0.8, 1.42, -1.32), Math.PI / 2, { d: 0.42, x: 0.05, fov: 34 }, () =>
        say(s, [
          ['dez', 'For us, nine calls. For Carol, thirty-one. Carol moved out in April.'],
          ['dez', 'Mom asks how they are now. There was a Mr. Lindberg who cried.'],
        ]),
      );
    },
    { r: 1.1 },
  );
  // ---- the people on the wall
  const four: [string, number, number, Line[]][] = [
    ['ph 1916', -3.93, 1.77, [['dez', 'Ezra and Viola Prentiss, 1916. Nobody told them they were allowed to smile.']]],
    ['ph 1941', -3.95, 1.38, [['dez', "Grandpa Otis, first day at the foundry. He's holding his lunch like it's a baby."]]],
    ['ph 1948', -3.56, 1.77, [['dez', "Grandma Ida's shop. That's Mom on the step, telling somebody off. She's two."]]],
    ['ph wed', -3.15, 1.75, [['dez', "City hall, 1970. Dad had a shift at four. He's smiling at Mom. Mom's smiling at the clock."]]],
    [
      'ph 1979',
      -3.47,
      2.16,
      [
        ['dez', 'The blur is Dad. The timer takes ten seconds.'],
        ['dez', 'It takes Dad eleven.'],
      ],
    ],
    ['ph dez', -3.12, 1.41, [['dez', "Me and Dad's good screwdriver. I'm told I had to be *traded* for it."]]],
    [
      'ph car',
      -3.55,
      1.08,
      [
        ['dez', 'The day we left Detroit. Everybody on the block is waving at us.'],
        ['dez', "Mom's waving at the house.", { e: 'sad' }],
      ],
    ],
  ];
  let turn = 0;
  D(
    V(-1.05, 1.75, -3.2),
    'Look at the photographs',
    async () => {
      const [, z, y, ls] = four[turn++ % four.length];
      await look(s, V(-1.0, y, z), -Math.PI / 2, { d: 0.62, x: -0.14, h: 0.03, fov: 34 }, () => say(s, ls));
    },
    { r: 1.15, again: true, id: 'photographs' },
  );
  D(O.hastings, 'Look at the street', () =>
    look(s, V(-4.2, 1.66, -0.1), 0, { d: 1.1, x: 0.3, h: 0, fov: 40 }, () =>
      say(s, [
        ['dez', 'Hastings Street. It was in Detroit. Now it is a freeway.'],
        ['dez', 'Mom drew it out of her head. Every sign. She *tests* me.'],
        ['dez', 'Third door, Mr. Tibbs, fixed radios. He let her hold the solder.'],
      ]),
    ),
  );
  D(
    O.school,
    'Look at the school pictures',
    () =>
      look(s, V(-0.8, 1.56, 0.52), Math.PI / 2, { d: 0.95, x: 0.2, h: 0.02, fov: 40 }, () =>
        say(s, [['dez', 'Kindergarten to fifth. The glasses are winning.']]),
      ),
    { r: 1.2 },
  );
  // ---- the kitchen, and who is allowed to touch what
  D(
    [-4.5, 1.12, -2.6],
    'Smell the chili',
    async () => {
      const ma = here(s, 'marcus'),
        lo = here(s, 'lorraine');
      if (ma && lo) {
        await say(s, [
          ['marcus', 'It could stand a little...', { name: 'Dad' }],
          ['lorraine', 'Marcus.', { name: 'Mom' }],
          ['marcus', "I was going to say 'company'.", { name: 'Dad' }],
        ]);
      } else
        await say(s, [
          ['dez', "It's been on since two. Dad isn't allowed to improve it."],
          ['dez', "He improved it once. We don't talk about the cinnamon."],
        ]);
    },
    { r: 1.05 },
  );
  D(
    [-4.72, 1.05, -2.95],
    'Look at the comb',
    () =>
      look(s, V(-4.74, 0.96, -2.95), Math.PI / 2, { d: 0.42, x: 0.1, h: 0.24, fov: 34 }, async () => {
        await say(s, [
          ['dez', "Mom's hot comb. I touched it one time. I was four."],
          ['dez', 'One time.'],
        ]);
        if (here(s, 'lorraine')) await s.say('lorraine', "And it's *still* hot.", { name: 'Mom' });
      }),
    { r: 0.95 },
  );
  D(
    [-3.95, 0.98, -3.72],
    'Look at the good knife',
    () =>
      look(s, V(-3.95, 0.93, -3.68), 0, { d: 0.46, x: 0.1, h: 0.2, fov: 34 }, () =>
        say(s, [
          ['dez', "Mom's good knife. It's older than me, and it gets more respect."],
          ['dez', 'It was *one* wire.'],
        ]),
      ),
    { r: 1.05 },
  );
  D(
    [-4.58, 1.0, -3.66],
    'Look at the clean dishes',
    () =>
      say(s, [
        ['dez', "Mrs. Maki's, Helmi Aho's and Lempi Aho's. They ask you which was best."],
        ['dez', "You say Mrs. Maki's. You say it *fast*."],
      ]),
    { r: 0.95 },
  );
  D([-4.6, 1.72, -0.72], 'Look at the lantern up there', () => say(s, [['dez', "That one's us. Nobody flooded it. She had paper left."]]), {
    r: 1.2,
  });
  D(
    [-4.7, 0.5, -1.46],
    'Read the boxes',
    () =>
      say(s, [
        ['dez', "'Kitchen: Breakable.' 'Kitchen: Broken.'"],
        ['dez', 'They were the same box when we left.'],
      ]),
    { r: 0.95 },
  );
  D(
    O.heights,
    'Look at the door frame',
    () =>
      look(s, V(-1.0, 1.36, -1.89), -Math.PI / 2, { d: 0.55, x: 0.1, h: 0.04, fov: 38 }, () =>
        say(s, [
          ['dez', 'Carol, Dale, a dog, and me. Mom measured me before the beds were up.'],
          ['dez', "I'm taller than the dog."],
        ]),
      ),
    { r: 0.9 },
  );
  // ---- front room and hall
  D(
    O.plant,
    'Say hello to the plant',
    () =>
      say(s, [
        ['dez', 'Day one seventy-one. Two leaves. Mom talks to it every morning.'],
        ['dez', 'I offered it a heat lamp. She says it has to *want* to live here.'],
      ]),
    { r: 1.2 },
  );
  D(
    O.hifi,
    "Look at Dad's records",
    async () => {
      if (here(s, 'marcus', 6)) {
        await s.say('marcus', 'Hands.', { name: 'Dad' });
        await s.say('dez', "They're *clean*.");
        await s.say('marcus', 'Both sides.', { name: 'Dad' });
      } else
        await say(s, [
          ['dez', "You can look. That's the rule. You can look from about *there*."],
          ['dez', 'The speaker wire has a staple every six inches. I measured.'],
        ]);
    },
    { r: 1.3 },
  );
  D(
    O.patches,
    'Look at the paint',
    () =>
      look(s, V(-0.99, 1.62, 0.62), -Math.PI / 2, { d: 1.15, x: 0.2, h: 0.02, fov: 42 }, () =>
        say(s, [
          ['dez', 'Too lemon. Too hospital.'],
          ['dez', 'Number three stays up until Grandma visits. Then *nobody* knows about number three.'],
        ]),
      ),
    { r: 1.2 },
  );
  D(
    [-1.32, 0.3, 1.0],
    'Open the good china',
    async () => {
      A.sfx('paper', { p: V(-1.32, 0.4, 1.0), v: 0.5, r: 0.7 });
      await say(s, [
        ['dez', "It's empty."],
        ['dez', "It's for when we own something. Mom likes to have the box ready."],
      ]);
    },
    { r: 1.05 },
  );
  D(
    O.winter,
    'Read the winter boxes',
    () =>
      say(s, [
        ['dez', "'Winter, question mark' is ours."],
        ['dez', "'Winter, exclamation mark' is from Grandma. She looked up the snow."],
      ]),
    { r: 1.0 },
  );
  D(
    O.shovel,
    'Look at the shovel',
    () =>
      say(s, [
        ['dez', 'The whole street gave us this. With a *bow* on it.'],
        ['dez', 'Everybody laughed. Nobody would say why.'],
      ]),
    { r: 1.2 },
  );
  D(
    O.sleeper,
    'Read the sign',
    () =>
      say(s, [
        ['dez', 'Dad sleeps days. The whole house whispers until three.'],
        ['dez', 'I can solder in complete silence. Ask anybody. They have no idea.'],
      ]),
    { r: 1.2 },
  );
  D(O.before, 'Look at the old wallpaper', () => say(s, [['dez', "Carol's wallpaper. Mom kept one square foot. For *manners*."]]), { r: 1.2 });
}
/** the knob of the small radio. Off, the polka hour, and after dark, if the sky is clear, home */
function radioKnob(s: Dir) {
  const w = s.w,
    R = w.obj.radio;
  let song: any = null,
    hiss: any = null;
  s.side(
    R.p,
    'Turn the knob',
    async () => {
      A.sfx('click', { p: R.p, v: 0.5 });
      if (song || hiss) {
        song?.stop?.(0.2);
        hiss?.stop(0.15);
        song = hiss = null;
        R.dial.color.setRGB(0.05, 0.04, 0.03);
        return;
      }
      R.dial.color.set('#ffc070').multiplyScalar(1.5);
      const dark = (w.obj.k ?? 0) > 0.62;
      hiss = A.loop('static', { p: R.p, v: dark ? 0.05 : 0.09 } as any);
      song = A.song?.('harbor', { p: R.p, v: 0.5, small: true, again: true } as any);
      if (ME() === 'dez')
        await say(
          s,
          dark
            ? [
                ['dez', 'There. You hear that? Under the hiss?'],
                ['dez', "That's Detroit. You only get it after dark."],
              ]
            : [['dez', 'Before dark all it gets is Marrow. Marrow has the *one* record.']],
        );
    },
    { r: 1.1, again: true, id: 'radio' },
  );
}

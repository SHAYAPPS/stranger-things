// Dial the year. "All 555. In town the last four will do", it says on every telephone in Marrow, and nobody thinks of dialing 1-9-5-5. Until the last
// night somebody picks up, and one hears the room they are in and nothing else. On the Friday after every one of them says one word.
// The telephone (src/play/phone.ts) lets the years through and asks here who is behind them. The clue is at 555-0151, from the third call on.
import { A, BELLS } from '../../core/audio';
import { VOICE } from '../../actors/cast';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import { flag, setFlag } from '../state';
import { everywhere } from './hide';
import { later } from './make';
import { downTheLine, ringing, type To } from './sounds';
import { called, lost, thirtySix, type Lost } from './thirtysix';

type D = To & any;
type Play = (d: D, t: number) => void;
const N = (d: D, t: number, dur: number, v: number, f: number, q = 1, a = 0.003) => A.nz(d, t, dur, v, { f, q, a });
const O = (d: D, t: number, f: number, dur: number, v: number, o: Parameters<typeof A.osc>[5] = {}) => A.osc(d, t, f, dur, v, o);
/** the same thing again and again: how often, how far apart, and by how much it is out */
const again =
  (n: number, gap: number, f: (d: D, t: number, i: number) => void, late = 0): Play =>
  (d, t) => {
    for (let i = 0; i < n; i++) f(d, t + i * gap + (late ? A.rand(0, late) : 0), i);
  };
const both =
  (...l: Play[]): Play =>
  (d, t) =>
    l.forEach((f) => f(d, t));
const after =
  (sec: number, f: Play): Play =>
  (d, t) =>
    f(d, t + sec);
const step = (d: D, t: number, v = 0.3, f = 700) => {
  N(d, t, 0.05, v, f, 1.2);
  N(d, t + 0.09, 0.05, v * 0.6, f * 1.6, 1.2);
};
const tin = (d: D, t: number, f: number, v = 0.1, dur = 0.5) => {
  O(d, t, f, dur, v);
  O(d, t, f * 2.76, dur * 0.5, v * 0.5);
};
const reed = (d: D, t: number, f: number, dur: number, v = 0.06) => {
  O(d, t, f, dur, v, { w: 'sawtooth', a: 0.05, hold: true });
  O(d, t, f * 2.003, dur * 0.95, v * 0.4, { w: 'square', a: 0.06, hold: true });
  N(d, t, dur, v * 0.5, 2300, 0.8, 0.05);
};
const pluck = (d: D, t: number, f: number, v = 0.12, dur = 1.6) => {
  O(d, t, f, dur, v, { w: 'triangle' });
  O(d, t, f * 2, dur * 0.6, v * 0.5, { w: 'sawtooth' });
  O(d, t, f * 3.01, dur * 0.3, v * 0.3);
};
const motor =
  (f: number, len: number, v = 0.16): Play =>
  (d, t) => {
    O(d, t, f, len, v, { w: 'sawtooth', a: 0.3, hold: true, vib: 25, vf: 7 });
    O(d, t, f * 4.02, len, v * 0.4, { w: 'square', a: 0.3, hold: true, vib: 30, vf: 7 });
    N(d, t, len, v * 0.35, 520, 0.5, 0.3);
  };

/** what one hears, and how somebody says it who is listening */
const ROOMS: Record<string, [heard: string, play: Play]> = {
  pipe: [
    "Somebody's giving an A. ...He's waiting for the rest of them to come in.",
    both(
      (d, t) => reed(d, t, 440, 1.7),
      after(2.7, (d, t) => reed(d, t, 440, 1.3)),
    ),
  ],
  rope: [
    "There's a second one. It's a rope. Somebody's breathing.",
    both(
      again(3, 1.3, (d, t) => N(d, t, 0.5, 0.2, 620, 4, 0.12)),
      again(3, 1.3, (d, t) => N(d, t + 0.55, 0.4, 0.05, 1400, 0.6, 0.15)),
    ),
  ],
  rule: [
    "It's a ruler. The folding kind. He's measuring it again.",
    both(
      again(6, 0.17, (d, t) => N(d, t, 0.018, 0.5, 2300, 2)),
      after(
        2.2,
        again(6, 0.17, (d, t) => N(d, t, 0.018, 0.5, 2000, 2)),
      ),
    ),
  ],
  match: [
    'Somebody struck a match. ...And another one.',
    again(3, 1.5, (d, t) => {
      N(d, t, 0.12, 0.4, 1900, 0.8);
      N(d, t + 0.1, 0.5, 0.14, 2600, 0.5, 0.05);
      N(d, t + 0.85, 0.1, 0.2, 900, 0.7);
    }),
  ],
  spoon: [
    "Somebody's stirring. It sounds like a *lot* of whatever it is.",
    both(
      again(6, 0.72, (d, t) => N(d, t, 0.6, 0.13, 1500, 2, 0.25)),
      again(6, 0.72, (d, t) => tin(d, t + 0.05, 620, 0.09, 0.6)),
      again(13, 0.33, (d, t) => O(d, t, 340, 0.07, 0.07, { to: 640 }), 0.2),
    ),
  ],
  wire: [
    "It's only wind. In a wire, a long way up.",
    (d, t) => {
      for (const [q, v] of [
        [3, 0.08],
        [4.49, 0.05],
        [6.02, 0.03],
      ])
        O(d, t, 118 * q, 4.6, v, { a: 1.2, hold: true, vib: 14, vf: 1.7 });
      N(d, t, 4.6, 0.1, 480, 0.5, 1);
    },
  ],
  chalk: [
    'Chalk. A whole line of it, and then the period.',
    (d, t) => {
      [0.16, 0.09, 0.21, 0.1, 0.1, 0.18, 0.08, 0.24].reduce((q, len, i) => (N(d, q, len, 0.2, 2500 + 90 * i, 5, 0.01), q + len + 0.13), t);
      N(d, t + 3, 0.02, 0.6, 2200, 2);
    },
  ],
  fire: [
    'A fire. Out of doors. Somebody put a cup down on a stone.',
    both(
      (d, t) => N(d, t, 4.6, 0.09, 460, 0.4, 0.3),
      again(17, 0.26, (d, t) => N(d, t, 0.012, A.rand(0.1, 0.5), A.rand(1100, 2600), 2), 0.22),
      after(3.1, (d, t) => tin(d, t, 940, 0.12, 0.3)),
    ),
  ],
  ducks: [
    "Ducks. A lot of ducks. ...He isn't doing anything about them.",
    again(
      9,
      0.44,
      (d, t, i) => {
        const f = 420 + (i % 3) * 70;
        O(d, t, f, 0.15, 0.12, { w: 'sawtooth', to: f * 0.72 });
        N(d, t, 0.13, 0.1, 1350, 4);
      },
      0.2,
    ),
  ],
  film: [
    'A click. And the film going round. ...She said something. “Closer,” I think.',
    again(2, 2, (d, t) => {
      N(d, t, 0.02, 0.6, 2100, 1.5);
      N(d, t + 0.06, 0.02, 0.45, 1300, 1.5);
      again(12, 0.052, (q, u) => N(q, u, 0.012, 0.22, 2600, 3))(d, t + 0.6);
    }),
  ],
  mallet: [
    "A mallet on wood. He's going along a seam.",
    again(6, 0.62, (d, t, i) => {
      O(d, t, 910 - i * 14, 0.16, 0.2, { to: 850 - i * 14 });
      N(d, t, 0.02, 0.4, 2100, 1.2);
    }),
  ],
  plates: [
    'Plates. Four, I think. All at once.',
    both(
      again(8, 0.42, (d, t) => step(d, t, 0.26)),
      again(4, 0.84, (d, t, i) => tin(d, t + 0.1, 1480 + i * 120, 0.08, 0.35)),
    ),
  ],
  guitar: [
    "Somebody's tuning a guitar. There's one string that won't.",
    (d, t) => {
      [196, 247, 330, 330, 330].forEach((f, i) => pluck(d, t + i * 0.78, f * (i > 1 ? 0.965 + i * 0.006 : 1)));
    },
  ],
  keys: [
    'Keys. On a ring. Somebody walking, not in a hurry.',
    both(
      again(7, 0.62, (d, t) => step(d, t, 0.3, 560)),
      again(7, 0.62, (d, t) => again(4, 0.035, (q, u) => tin(q, u, A.rand(1900, 2700), 0.045, 0.08), 0.02)(d, t + 0.04)),
    ),
  ],
  loon: [
    "That's a loon. ...It isn't ours. That's a real one.",
    again(2, 2.2, (d, t) => {
      O(d, t, 620, 1.5, 0.16, {
        a: 0.08,
        hold: true,
        path: [
          [0.35, 640],
          [0.6, 1010],
          [1.05, 980],
          [1.5, 660],
        ],
      });
    }),
  ],
  accordion: [
    "An accordion. He gets to the last bar, and doesn't play it.",
    (d, t) => {
      const B = 0.36;
      [
        [220, 277, 330],
        [196, 247, 330],
        [220, 277, 330],
      ].forEach((c, k) => {
        reed(d, t + k * 3 * B, c[0], B * 0.9, 0.07);
        for (const j of [1, 2]) for (const f of [c[1], c[2]]) reed(d, t + (k * 3 + j) * B, f * 2, B * 0.5, 0.03);
        reed(d, t + k * 3 * B, [659, 587, 554][k], B * 2.6, 0.05);
      });
    },
  ],
  bus: [
    "A bus. The doors opened. ...They're holding it for him.",
    both(motor(58, 4.6), (d, t) => {
      N(d, t + 0.7, 0.9, 0.3, 2300, 0.6, 0.02);
      O(d, t + 2.4, 1250, 0.8, 0.12);
    }),
  ],
  apple: [
    "She's eating an apple. She's really *enjoying* it.",
    again(3, 1.35, (d, t) => {
      again(5, 0.035, (q, u) => N(q, u, 0.04, 0.5, A.rand(1400, 2700), 1.4))(d, t);
      again(3, 0.24, (q, u) => N(q, u, 0.06, 0.12, 800, 1))(d, t + 0.4);
    }),
  ],
  tv: [
    "A television with nothing on. He's turning the knob.",
    both(
      (d, t) => N(d, t, 4.7, 0.13, 1900, 0.3, 0.05),
      again(4, 1.05, (d, t) => {
        N(d, t, 0.03, 0.7, 700, 1);
        N(d, t + 0.05, 0.12, 0.3, 2500, 0.6);
      }),
    ),
  ],
  knife: ["Somebody's cutting notches in a stick. Nine. ...Ten.", again(10, 0.42, (d, t) => N(d, t, 0.13, 0.3, 1800, 2.2, 0.03), 0.05)],
  doorbell: [
    "Doorbells. Four of them. She's got her finger on the fifth.",
    (d, t) => {
      BELLS.slice(0, 4).forEach((m, i) => {
        const f = 440 * Math.pow(2, (m - 69 + 12) / 12);
        O(d, t + i * 0.7, f, 1.3, 0.12);
        O(d, t + i * 0.7, f * 3, 0.4, 0.03);
        N(d, t + i * 0.7, 0.02, 0.2, 1800, 1);
      });
      N(d, t + 3.1, 0.02, 0.3, 1200, 1);
    },
  ],
  truck: [
    "A truck, idling. He's left his door open. It's dripping.",
    both(
      motor(47, 4.8, 0.2),
      again(4, 1.1, (d, t) => O(d, t, 1500, 0.05, 0.1, { to: 2100 })),
    ),
  ],
  paper: [
    'A rubber band. Then a thump, on somebody’s porch. ...A rubber band.',
    again(2, 2.2, (d, t) => {
      O(d, t, 240, 0.14, 0.2, { w: 'triangle', to: 330 });
      N(d, t + 0.3, 0.5, 0.05, 900, 0.5, 0.2);
      N(d, t + 0.95, 0.09, 0.8, 420, 0.8);
    }),
  ],
  plow: ['A plow, with the blade down. On a road with no snow on it.', both(motor(41, 4.8, 0.18), (d, t) => N(d, t, 4.6, 0.2, 1500, 1.6, 0.4))],
  hammer: [
    "She's knocking on a stone. ...She's listening. ...She's knocking on the next one.",
    again(3, 1.5, (d, t, i) => again(2, 0.2, (q, u) => tin(q, u, 1750 + i * 210, 0.13, 0.16))(d, t)),
  ],
  brush: [
    "A wet brush. Long ones. He's taking his time over a number.",
    again(5, 0.92, (d, t, i) => N(d, t, 0.7, 0.13, 1200 + (i % 2) * 260, 0.7, 0.2)),
  ],
  dance: [
    "A whole floor full of feet. And nobody's telling them where to go.",
    both(
      again(14, 0.34, (d, t, i) => (step(d, t, i % 2 ? 0.26 : 0.4, 480), step(d, t + 0.05, 0.2, 640))),
      again(7, 0.68, (d, t) => again(4, 0.012, (q, u) => N(q, u, 0.02, 0.3, 1700, 1))(d, t + 0.34)),
    ),
  ],
  run: [
    "Somebody's running. Not away from anything. Just running.",
    both(
      again(13, 0.34, (d, t) => N(d, t, 0.05, 0.4, 620, 1)),
      again(6, 0.68, (d, t) => N(d, t, 0.26, 0.09, 1500, 0.8, 0.08)),
    ),
  ],
  leash: [
    "She's whistling for somebody. ...She's waiting. ...She's whistling again.",
    again(2, 2.5, (d, t) => {
      O(d, t, 1250, 0.22, 0.12, { to: 1900 });
      O(d, t + 0.34, 1300, 0.42, 0.12, { to: 2050 });
      again(5, 0.05, (q, u) => tin(q, u, A.rand(2000, 2600), 0.03, 0.07), 0.02)(d, t + 1.3);
    }),
  ],
  clicker: [
    "Click. ...Click. She's counting. ...That one was *me*.",
    again(5, 0.95, (d, t) => (N(d, t, 0.015, 0.8, 1900, 1.4), N(d, t + 0.07, 0.015, 0.4, 1200, 1.4))),
  ],
  cb: [
    "Static. A click. Static. He's waiting for somebody to say “over.”",
    again(3, 1.6, (d, t) => {
      N(d, t, 0.02, 0.7, 1500, 1);
      N(d, t + 0.05, 1, 0.16, 1700, 0.4, 0.01);
      N(d, t + 1.06, 0.06, 0.4, 900, 0.8);
    }),
  ],
  tick: [
    "Something's ticking. It's following something, very slowly.",
    again(9, 0.52, (d, t, i) => (N(d, t, 0.01, 0.6, i % 2 ? 2100 : 1700, 3), O(d, t, 1650, 0.02, 0.06))),
  ],
  heel: [
    'Heel, foot. Heel, foot. She only has the one shoe on.',
    again(9, 0.5, (d, t, i) => (i % 2 ? N(d, t, 0.06, 0.16, 420, 0.8) : (N(d, t, 0.016, 0.8, 1900, 1.4), O(d, t, 880, 0.04, 0.12)))),
  ],
  blinker: [
    'A turn signal. And sleet.',
    both(
      again(7, 0.66, (d, t) => (N(d, t, 0.012, 0.6, 1500, 2), N(d, t + 0.33, 0.012, 0.45, 1050, 2))),
      again(46, 0.1, (d, t) => N(d, t, 0.008, A.rand(0.05, 0.22), A.rand(1900, 2800), 2), 0.09),
    ),
  ],
  zip: [
    'A zipper. A big one. ...A tent. And somebody laughing at something he said himself.',
    (d, t) => {
      N(d, t, 1.1, 0.24, 1100, 3, 0.05);
      again(40, 0.027, (q, u) => N(q, u, 0.01, 0.16, 2300, 2))(d, t);
      A.body?.('lost1985', 'laugh', { v: 0.25 } as any);
    },
  ],
  page: [
    'Pages. She turned to the last one first.',
    both(
      again(4, 1.05, (d, t) => {
        N(d, t, 0.22, 0.2, 2300, 0.7, 0.07);
        N(d, t + 0.24, 0.05, 0.3, 1300, 0.9);
      }),
      (d, t) => N(d, t + 0.4, 0.3, 0.05, 700, 1),
    ),
  ],
};

const id = (l: Lost) => (l.id === 'keep-wren' ? 'wren' : 'lost' + l.year);
const first = (l: Lost) => called(l).split(' ')[0];
/** what somebody says into the receiver who has their things in a box at home. Nobody calls her own mother by her name */
function nameFor(l: Lost, me: string) {
  if (!called(l)) return '';
  if (l.year === 1984) return ({ june: 'Mom?', toby: 'Mom?', ray: 'Lin?', dez: 'Mrs. Maki?' } as Record<string, string>)[me] ?? 'Linnea?';
  if (l.year === 1951) return me === 'wren' ? 'Da?' : 'Mr. Calloway?';
  return first(l) + '?';
}
for (const l of thirtySix) if (l.id !== 'keep-wren') VOICE[id(l)] ??= { n: '', c: '#a9bcc0', p: l.p };

/** how many of them have picked up so far */
export const yearsHeard = (): number[] => flag('years') || [];
const heard = (y: number) => !yearsHeard().includes(y) && setFlag('years', [...yearsHeard(), y]);
/** and how many have said that they are here */
export const yearsHere = (): number[] => flag('years.here') || [];

/** the room, and somebody listening to it. Then the name, if anybody knows it, and it stops */
async function room(c: any, l: Lost) {
  const [says, play] = ROOMS[l.room] ?? ROOMS.wire,
    known = yearsHeard().includes(l.year),
    stop = downTheLine(play, 9, 1.1);
  await c.wait(known ? 2.2 : 3.4);
  if (!known) await c.say(['me', says, { after: 0.5 }]);
  heard(l.year);
  const name = nameFor(l, c.me);
  if (name) {
    await c.say(['me', name, { after: 0 }]);
    stop();
    await c.wait(2.1);
  } else {
    await c.say(['me', known ? 'Hello?' : 'Hello? ...Who is this?', { after: 0.9 }]);
    stop(0.4);
  }
}
/** the Friday after: one word, in their own voice */
async function here(c: any, l: Lost) {
  const who = id(l);
  await c.wait(0.5);
  /* she laughs first. That is how one knows */
  if (l.year === 1984) {
    A.body?.('linnea', 'laugh', { v: 0.5 } as any);
    await c.wait(0.9);
  }
  await c.say([l.year === 1984 ? 'linnea' : who, 'Here.', { name: called(l) || String(l.year), after: 0.7 }]);
  const all = yearsHere();
  if (!all.includes(l.year)) setFlag('years.here', [...all, l.year]);
}
const caller = (s: Dir, c: any) => s.get(c.me) as Actor | undefined;
const seen = (s: Dir, who: string) => {
  const a = s.get(who) as Actor | undefined;
  return a?.root?.visible && s.w.actors.includes(a) ? a : null;
};
/* the telephone is only loaded when there is one */
let put = false;
everywhere(() => {
  if (put) return;
  put = true;
  void later('phone').then((P) => {
    const listed = P?.listed as ((n: string, f: (s: Dir, c: any) => Promise<void>, line?: (c: any) => any) => unknown) | undefined;
    if (!listed || listed.length < 2) return;
    /* on the last night they are all on their way, and nobody picks up */
    const line = (c: any) => (c.day === 'sun' ? 'none' : c.day === 'week' ? 1 : 2);
    for (const l of thirtySix) {
      if (l.id === 'keep-wren') continue;
      listed(
        String(l.year),
        async (s, c) => {
          const week = c.day === 'week';
          await (week ? here : room)(c, l);
          if (l.year === 1951) await second(s, c, week);
          else await c.click();
          if (week && yearsHere().length === thirtySix.length - 1 && !flag('years.all')) {
            setFlag('years.all');
            await c.wait(1.2);
            await c.say(['bev', "That's all of them, hon. Every year I've got.", { after: 0.8 }], ['bev', "I've been counting too.", { after: 0.4 }]);
          }
        },
        line,
      );
    }
    /* this year is busy. That is you. On the Friday after there are enough of them at home to pick up */
    listed(
      '1986',
      async (s, c) => {
        const t = seen(s, 'toby');
        if (t) return s.say('toby', "June. I'm *standing right here*.", { to: caller(s, c) });
        await c.say(
          ['toby', "Makis'. Everybody's home. Who's this?"],
          ['me', c.me === 'june' ? "It's June." : 'Me.'],
          ['toby', "Then it *isn't* everybody. Come home.", { after: 0.5 }],
        );
      },
      (c) => (c.day === 'week' ? 2 : 'busy'),
    );
  });
});
/** two people were lost in 1951. The other one is not at the bottom of a lake any more */
async function second(s: Dir, c: any, week: boolean) {
  const w = lost(1951, 'Wren')!;
  await c.wait(0.8);
  downTheLine((d, t) => ringing(d, t), 2.4, 0.9);
  await c.wait(2.6);
  if (c.day === 'mon') {
    /* she has been holding on to that rope since the last time anybody looked */
    const [says, play] = ROOMS[w.room],
      stop = downTheLine(play, 6);
    await c.wait(2);
    await c.say(['me', says, { after: 0.6 }]);
    stop();
    return c.click();
  }
  downTheLine((d, t) => ringing(d, t), 2.4, 0.9);
  await c.wait(2.5);
  if (!week) return void (await c.say(['me', "That's a second one. It's only ringing. Nobody's home.", { after: 0.5 }]));
  const she = seen(s, 'wren');
  if (she) return s.say('wren', "...I'm *here*, June.", { to: caller(s, c) });
  await c.say(
    ['wren', "Makis'. This is Wren. ...Why is it ringing in the *kitchen?*"],
    ['me', 'I dialed 1951.'],
    ['wren', "Oh. ...Yes. That's me.", { after: 0.6 }],
  );
}
/** for the sandbox: what is heard in one of them */
export const roomOf = (l: Lost) => ROOMS[l.room];

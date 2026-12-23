// What people can do in the Blue Heron. A scene in town calls heronLife(s, 'mon' | 'wed' | 'sat') after it has opened the level; nothing in here is ever needed.
// `{ skip: ['heron.pies'] }` leaves out what the scene wants to do itself.
// Lines for Fern are said only if she is in the room: `townsfolk` puts her there.
import type { Dir } from '../../../story/director';
import type { HeronObj } from '../heron';
import type { Shop } from '../shell';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { SONGS } from '../../../core/songs';
import { hands, here, nearest, overBar, peek, polite, remark, S_, sitDown, snd, telephone, tell, whileIn, type Day3, type Said } from './parts';
import { JukePages, type Strip } from './panels';

type Row = Strip & { id?: string; act?: 'quiet' | 'gone' | 'loons' };
/** what stands on the title strips, in order: a letter and a number each. A song that nobody has written yet is left out */
const ROWS: Row[] = [
  { id: 'pie', title: '', by: '' },
  { id: 'linnea', title: '', by: '' },
  { id: 'smelt', title: '', by: '' },
  { title: 'Three Minutes of Quiet', by: 'for Fern, who paid for it', act: 'quiet' },
  { id: 'loyly', title: '', by: '' },
  { id: 'harbor', title: '', by: '' },
  { title: 'Removed. You know why.', by: 'F.', note: true, act: 'gone' },
  { id: 'thirteen', title: '', by: '' },
  { id: 'blast', title: '', by: '' },
  { title: 'Loons of the Upper Lakes, Side 2', by: 'recorded by Dr. Aalto on her vacation', act: 'loons' },
];
export const jukeRows = () =>
  ROWS.filter((r) => !r.id || SONGS[r.id]).map((r) => (r.id ? { ...r, title: SONGS[r.id].title, by: SONGS[r.id].by } : r));

export function heronLife(s: Dir, when: Day3 = 'mon', opt: { skip?: string[] } = {}) {
  const S = s.w.obj.heron as Shop | undefined;
  if (!S?.room) return;
  const o = S.obj as HeronObj & Record<string, any>,
    has = (id: string) => here(s, id);
  o.dress(when);
  polite(s, S);
  /* the icebox behind the hatch */
  whileIn(s.w, S, () => {
    const l = A.loop('fridge', { p: S.at(-1.2, 1, -10.6), v: 0.16 });
    return () => l.stop(0.5);
  });

  // ---- somewhere to sit
  const free = (i: number) =>
    !s.w.actors.some((a) => a !== E.player.a && a.pos && Math.hypot(a.pos.x - o.seats[i].p.x, a.pos.z - o.seats[i].p.z) < 0.5);
  let sat = 0;
  nearest(
    s,
    S,
    o.seats.map((q) => q.p.clone().setY(q.p.y + 0.6)),
    (i) => (i < 8 ? 'Take a stool' : 'Sit down'),
    async (i) => {
      if (i < 8) S_.squeak(o.stools.at[i], [1, 1.12, 0.8, 1.05, 1.2, 0.9, 1.3, 0.96][i]);
      sat++;
      await sitDown(s, o.seats[i], {
        f:
          sat === 1 && i < 8
            ? () =>
                remark(s, {
                  june: has('toby')
                    ? [
                        ['toby', 'That one squeaks in G.'],
                        ['me', 'They all squeak in G.'],
                      ]
                    : [],
                  toby: [['toby', 'Fourteen times round and you see *everything* twice.']],
                  dez: [['dez', 'Eight stools. Seven match.']],
                })
            : undefined,
      });
    },
    { id: 'heron.sit', r: 1.05, ok: free },
  );

  // ---- the jukebox
  let credit = 2,
    quiet: (() => void) | null = null;
  s.side(
    o.juke.p,
    'Look through the jukebox',
    async () => {
      if (!credit) {
        o.juke.thump();
        credit = 2;
        await s.wait(0.5);
        await remark(s, {
          june: [['me', 'It takes quarters. It also takes a hip.']],
          toby: [['toby', 'June does it with her hip. I use my head.']],
          dez: [['dez', 'Lower left, one foot up. Works four times out of five.']],
        });
      }
      const rows = jukeRows(),
        k = await hands(s, new JukePages(rows));
      if (k < 0) return;
      credit--;
      quiet?.();
      quiet = null;
      const r = rows[k];
      if (r.id) {
        o.juke.play(r.id);
        return;
      }
      o.juke.stop();
      if (r.act === 'gone') {
        credit++;
        snd(o.juke.p, 0.6, (d, t) => {
          A.osc(d, t, 120, 0.15, 0.7, { to: 70 });
          for (let i = 0; i < 5; i++) A.osc(d, t + 0.3 + i * 0.07, 2700 - i * 160, 0.12, 0.12);
        });
        await s.wait(0.6);
        await remark(s, {
          june: [['me', 'It gave the quarter back.'], ...(has('fern') ? ([['fern', 'It knows better, too.']] as Said[]) : [])],
          toby: [
            ['toby', 'What was it?'],
            ['june', 'Nobody will say.'],
          ],
          '*': has('fern') ? [['fern', 'Not in my house.']] : [],
        });
      } else if (r.act === 'loons') {
        s.bg(
          (async () => {
            for (let i = 0; i < 4; i++) {
              A.sfx('loon', { p: o.juke.p, v: 0.7 });
              await s.wait(3.2 + i * 0.7);
            }
          })(),
        );
        await s.wait(2.4);
        await remark(s, {
          toby: [['toby', 'That one is a person.']],
          june: has('toby') ? [['toby', 'The third one is a person.']] : [],
          dez: [['dez', 'You can hear her husband say her name.']],
        });
      } else {
        /* the needle in an empty groove */
        const l = A.loop('static', { p: o.juke.p, v: 0.05 });
        quiet = () => l.stop(0.2);
        await s.wait(3);
        await remark(s, {
          june: [['me', 'You can hear the pies.']],
          toby: [['toby', 'I like this one.']],
          dez: [['dez', 'It is a good recording of it, too.']],
        });
        await s.wait(18);
        quiet?.();
        quiet = null;
      }
    },
    { again: true, r: 1.35, id: 'heron.juke' },
  );

  // ---- things to look at
  s.side(
    o.burn.clone(),
    'Read the little plate',
    () =>
      peek(s, { from: S.at(1.12, 1.34, -6.72), look: o.burn, fov: 30, range: 0.5, hold: 6 }, () =>
        remark(s, {
          june: has('toby')
            ? [
                ['toby', 'A *governor* did that?'],
                ['me', 'He put it down to shake a hand.'],
                ['toby', 'Whose?'],
                ['me', 'It doesn’t say. Fern’s, probably.'],
              ]
            : [['me', 'She polishes it. She polishes the *burn*.']],
          toby: [['toby', 'I would have come back for it.']],
          dez: [['dez', 'Twenty-four years. It has its own cloth.']],
        }),
      ),
    { again: true, r: 1.0, id: 'heron.burn' },
  );
  const it = (id: string) => s.w.inter.find((x) => x.id === id)!;
  overBar(s, S, it('heron.burn'), S.at(1.02, 0.98, -6.05), 0.55);
  s.side(
    o.mugs.p.clone().add(S.at(0, 0, 1.75).sub(S.at(0, 0, 0))),
    'Look at the mugs',
    () =>
      peek(
        s,
        {
          from: S.at(-0.05, 1.66, -7.75),
          to: S.at(-0.3, 1.56, -8.3),
          look: o.mugs.at[o.mugs.linnea].clone().add(S.at(-0.12, 0.02, 0).sub(S.at(0, 0, 0))),
          fov: 40,
          range: 1.2,
          hold: 6,
        },
        () =>
          remark(s, {
            june: has('toby')
              ? [
                  ['toby', 'They’re all brown inside. Mom’s isn’t.'],
                  ['me', 'Fern washes it.'],
                  ['toby', 'But nobody *used* it.'],
                  ['me', 'I know.'],
                ]
              : has('dez')
                ? [
                    ['dez', 'Twenty-four hooks. One out. Twenty-two rings.'],
                    ['me', 'Don’t do the math, Dez.'],
                  ]
                : [['me', 'Fern washes hers every Sunday. I’ve seen her do it.']],
            toby: [
              ['toby', 'Mom’s still has its hook.'],
              ['june', 'Of course it does.'],
            ],
            dez: [
              ['dez', 'Twenty-four hooks. One out. Twenty-two rings.'],
              ['june', 'Don’t do the math, Dez.'],
            ],
            wren: [['wren', 'I know nine of these. They were all younger.']],
          }),
      ),
    { again: true, r: 1.35, id: 'heron.mugs' },
  );
  overBar(s, S, it('heron.mugs'), S.at(-0.6, 1.5, -6.1), 0.6);
  s.side(
    o.photo.clone().add(S.at(1.2, -0.7, 0).sub(S.at(0, 0, 0))),
    'Look at the photograph',
    () =>
      peek(s, { from: S.at(-4.02, 1.8, -3.9), to: S.at(-4.3, 1.8, -3.95), look: o.photo, fov: 46, range: 1, hold: 6 }, () =>
        remark(s, {
          june: has('toby')
            ? [
                ['toby', 'There’s a cup, and nobody.'],
                ['me', 'Maybe he moved. Cameras were slow.'],
                ['toby', 'She’s laughing at him, though.'],
              ]
            : [['me', 'She left a line for the name. She just never wrote it in.']],
          toby: [['toby', 'Eight cups. Seven people. I counted *twice*.']],
          dez: [['dez', 'Eight cups, seven people. That’s not a mistake, that’s a decision.']],
          '*': has('fern') ? [['fern', 'He never could hold still. Not for two whole seconds.']] : [],
        }).then(() =>
          has('fern') && ['june', 'toby', 'dez'].includes(E.player.a?.id || '')
            ? tell(s, 'fern', 'He never could hold still. Not for two whole seconds.')
            : undefined,
        ),
      ),
    { again: true, r: 1.5, id: 'heron.photo' },
  );
  s.side(
    o.napkin,
    'Read the napkin',
    () =>
      peek(s, { from: S.at(-4.62, 1.55, -7.95), to: S.at(-4.7, 1.53, -7.95), look: o.napkin, fov: 40, range: 0.6, hold: 9 }, () =>
        remark(s, {
          june: has('toby')
            ? [
                ['toby', 'He forgot the eggs.'],
                ['me', 'He wrote a *song*, Toby.'],
                ['toby', 'But he forgot the eggs.'],
              ]
            : [
                ['me', 'It was a shopping list first.'],
                ['dez', 'So that’s a hit record and half a grocery list.'],
              ],
          toby: [
            ['me', 'He forgot the eggs.'],
            ['june', 'He wrote a *song*, Toby.'],
            ['me', 'But he forgot the eggs.'],
          ],
          dez: [['dez', 'That’s a hit record and half a grocery list.']],
        }),
      ),
    { again: true, r: 1.05, id: 'heron.napkin' },
  );
  s.side(
    o.cork,
    'Read the notices',
    () =>
      peek(s, { from: S.at(4.22, 1.62, -4.05), to: S.at(4.32, 1.6, -4.05), look: o.cork, fov: 46, range: 1, hold: 16 }, () =>
        remark(s, {
          june: has('toby')
            ? [
                ['toby', 'Who’s Larry?'],
                ['me', 'You’ll know him when he cooks.'],
              ]
            : [['me', 'Nobody ever takes one down. That kitten has kittens.']],
          toby: [['toby', 'I would take the one that bites.']],
          dez: [['dez', 'Three good tires out of four. You have to respect the honesty.']],
        }),
      ),
    { again: true, r: 1.15, id: 'heron.cork' },
  );
  s.side(
    o.pies.p,
    'Look at the pies',
    () =>
      peek(s, { from: S.at(3.95, 1.45, -4.95), to: S.at(4.05, 1.25, -5.1), look: S.at(4.86, 1.05, -5.2), fov: 48, range: 1.2, hold: 5 }, () =>
        remark(s, {
          june:
            when === 'mon'
              ? has('toby')
                ? [
                    ['toby', 'They go round so you can’t decide.'],
                    ['me', 'They go round so you see all sides of it.'],
                    ['toby', 'It’s *pie*. It has one side.'],
                  ]
                : [['me', 'Blueberry. So nobody’s sorry about anything today.']]
              : when === 'wed'
                ? [
                    ['me', 'All apple.'],
                    ['dez', 'Is that bad?'],
                    ['me', 'It’s what she bakes when she’s sorry.'],
                  ]
                : [['me', 'Five kinds. She didn’t sleep, either.']],
          toby:
            when === 'sat'
              ? [
                  ['toby', 'There’s *five kinds*.'],
                  ['june', 'She didn’t know which one you’d want.'],
                ]
              : [['toby', 'The third shelf is winning.']],
          dez:
            when === 'wed'
              ? [
                  ['dez', 'Every one of them is apple.'],
                  ['june', 'It’s what she bakes when she’s sorry.'],
                ]
              : [['dez', 'Two turns a minute. Slices leave clockwise.']],
        }),
      ),
    { again: true, r: 1.15, id: 'heron.pies' },
  );
  s.side(
    o.crib.clone().add(S.at(0.25, 0, 0).sub(S.at(0, 0, 0))),
    'Look at the card game',
    () =>
      peek(s, { from: S.at(-0.85, 1.42, -3.55), look: o.crib, fov: 40, range: 0.9, hold: 5 }, () =>
        remark(s, {
          june: [['me', 'Red is winning by one. Red has been winning by one since June.']],
          toby: [['toby', 'Doesn’t count till Thursday.']],
          dez: [['dez', 'If blue counts his crib right, he’s got it. Nobody has told him.']],
        }),
      ),
    { again: true, r: 1.1, id: 'heron.crib' },
  );

  // ---- things that work
  s.side(
    o.phone,
    'Pick up the telephone',
    () =>
      telephone(s, { kind: 'booth', own: '0192' }, async () => {
        S_.clunk(o.phone, 1.4);
        snd(o.phone, 0.1, (d, t) => (A.osc(d, t, 350, 2.4, 0.5, { a: 0.01 }), A.osc(d, t, 440, 2.4, 0.5, { a: 0.01 })));
        await s.wait(1.2);
        await remark(s, {
          june: [['me', 'It wants two dimes. I’m saving mine.']],
          toby: [['toby', 'It’s humming.']],
          dez: [['dez', 'F and A. Every phone in America.']],
        });
        S_.clunk(o.phone, 1.1);
      }),
    { again: true, r: 1.15, id: 'heron.phone' },
  );
  let green = 0;
  s.side(
    o.gum.p.clone().add(S.at(0, 0, -0.22).sub(S.at(0, 0, 0))),
    'Turn the handle',
    async () => {
      o.gum.turn();
      await s.wait(1.1);
      green++;
      const k = E.player.a?.id || '';
      if (green === 1) await tell(s, k, 'Green.');
      else if (green === 2) await tell(s, k, 'Green.', { e: 'sad' });
      else if (green === 3)
        await remark(s, {
          june: [['me', 'There is a red one *right there*.']],
          toby: [['toby', 'Green tastes like green.']],
          dez: [['dez', 'That’s not chance any more. That’s personal.']],
        });
      else if (green === 5)
        await remark(s, {
          june: [['me', 'I live here now.']],
          toby: [['toby', 'I’m saving them. For when there’s a red one.']],
          dez: [['dez', 'One in seven thousand seven hundred.']],
        });
    },
    { again: true, r: 1.1, id: 'heron.gum' },
  );
  const sw = S.at(5.18, 1.25, -0.3);
  let lit = true;
  s.side(
    S.at(4.86, 1.25, -0.24),
    'Flip the light switch',
    async () => {
      lit = !lit;
      A.sfx('switch', { p: sw });
      for (const k of ['bar', 'booths', 'tables'] as const) o.lamps[k].on = lit;
      if (!lit && has('fern')) await tell(s, 'fern', 'Honey. People are finding their mouths.');
    },
    { again: true, r: 0.95, id: 'heron.switch' },
  );

  // ---- behind the counter, for those who lift the flap
  const inside = (x: { on: boolean }) => {
    x.on = false;
    s.hook(() => {
      if (busy.has(x)) return;
      const p = E.player.pos,
        q = S.at(0, 0, -7.4);
      x.on = s.w.here?.n === 'heron' && (p.z - q.z) * (S.yaw(0) ? -1 : 1) < 0;
    });
  };
  const busy = new Set<object>();
  const back = (at: any, label: string, f: () => Promise<void> | void, id: string, r = 1.05) => {
    s.side(at, label, f, { again: true, r, id });
    inside(s.w.inter.find((x) => x.id === id)!);
  };
  s.side(
    o.flap.p,
    'Lift the flap',
    async () => {
      o.flap.set(!o.flap.up);
      const it = s.w.inter.find((x) => x.id === 'heron.flap');
      if (it) it.label = o.flap.up ? 'Let the flap down' : 'Lift the flap';
      if (o.flap.up && has('fern')) await tell(s, 'fern', 'Oh, you work here now?');
    },
    { again: true, r: 0.95, id: 'heron.flap' },
  );
  back(o.bell.p, 'Ring for an order', () => o.bell.ring(), 'heron.bell');
  back(o.wheel.p.clone().setY(o.wheel.p.y - 0.2), 'Spin the order wheel', () => o.wheel.spin(), 'heron.wheel', 0.95);
  back(
    o.tap.p.clone().add(S.at(0.35, 0, 0).sub(S.at(0, 0, 0))),
    'Turn on the tap',
    () => {
      o.tap.run(!o.tap.on);
      const it = s.w.inter.find((x) => x.id === 'heron.tap');
      if (it) it.label = o.tap.on ? 'Turn off the tap' : 'Turn on the tap';
    },
    'heron.tap',
    0.95,
  );
  let rung = 0;
  back(
    o.till.p,
    'Open the till',
    async () => {
      o.till.ring();
      if (rung++) return;
      await s.wait(0.9);
      if (has('fern')) return void (await tell(s, 'fern', 'It bites, that drawer. Ask my mother’s finger.'));
      await remark(s, {
        june: [['me', 'Nope. Shut. Nobody saw that.']],
        toby: [['toby', 'There’s a button in with the quarters.']],
        dez: [['dez', 'Eleven dollars and a Canadian dime.']],
      });
    },
    'heron.till',
  );
  for (const id of opt.skip || []) s.w.unuse(id);
}

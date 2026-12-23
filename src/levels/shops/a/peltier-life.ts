// What people can do at Peltier & Son. `peltierLife(s, 'mon' | 'wed' | 'sat', { skip: ['peltier.ladder'] })` leaves out what a scene wants to do itself.
// Lines for Armand (`peltier`) are said only if somebody has put him there. Two things a writer can use alone: `climb(s)`, the ladder and the clock
// that has stopped, and `theTime(s)`, somebody rings up to ask what time it is.
import * as THREE from 'three';
import type { Dir } from '../../../story/director';
import type { PeltierObj } from '../peltier';
import type { Shop } from '../shell';
import { E } from '../../../core/engine';
import { A } from '../../../core/audio';
import { clamp } from '../../../core/util';
import { ui } from '../../../ui/ui';
import { flag, setFlag } from '../../../play/state';
import { pick } from '../../../play/talk';
import {
  aside,
  blurt,
  hands,
  here,
  lull,
  nearest,
  peek,
  polite,
  remark,
  S_,
  sitDown,
  snd,
  telephone,
  tell,
  today,
  type Day3,
  type Said,
} from './parts';
import { BEEPS, DRAWER, LEDGER, movement, scratchedAt, spoken, SUNDAY } from './peltier-art';
import { Loupe, Pile } from './panels';

const shop = (s: Dir) => s.w.obj.peltier as Shop | undefined;
const clock = (o: PeltierObj): [number, number] => {
  const m = Math.floor(o.time / 60);
  return [Math.floor(m / 60) % 12 || 12, m % 60];
};

/**
 * The ladder, on his own two feet: W up, S down, and at the top there is something to push. Comes back when he is down again; true if the clock
 * is going because of him. `push` happens while he is still up there, right after it has started
 */
export async function climb(s: Dir, o2: { push?: () => Promise<void> } = {}): Promise<boolean> {
  const S = shop(s),
    P = E.player,
    a = P.a;
  if (!S?.room || !a || P.mode !== 'foot' || P.frozen) return false;
  const o = S.obj as PeltierObj,
    block = P.blockU,
    dist = P.dist,
    B = (a as any).B.bones as Record<string, THREE.Bone>;
  let k = 0.04,
    top = false,
    done = false,
    did = false,
    busy = false,
    free = 0,
    rung = 0,
    gait = 0,
    warm = 0;
  P.frozen = P.lookOnly = true;
  P.crouch = false;
  P.vel.set(0, 0, 0);
  a.speed = 0;
  P.pos.copy(o.top.at(k));
  P.yaw = a.yaw = o.top.yaw;
  P.cy = o.top.yaw + 0.35;
  P.dist = 1.7;
  P.blockU = () => {};
  const step = (n: number) => {
      /* the third one has been loose for as long as anybody can remember */
      const loud = n === 3;
      A.sfx('creak', { p: P.pos, v: loud ? 0.42 : 0.13, r: loud ? 0.78 : 1.15 + (n % 3) * 0.08 });
      snd(P.pos, 0.3, (d, t) => A.osc(d, t, 150, 0.06, 0.35, { to: 90 }));
    },
    /* hands on the rails, one foot above the other. The people know no ladder, so this comes after they have been moved */
    pose = () => {
      warm = Math.min(1, warm + 0.12);
      const f = Math.sin(gait * Math.PI),
        mix = (n: string, x: number, y = 0, z = 0) => {
          const b = B[n];
          if (b)
            b.rotation.set(
              b.rotation.x + (x - b.rotation.x) * warm,
              b.rotation.y + (y - b.rotation.y) * warm,
              b.rotation.z + (z - b.rotation.z) * warm,
            );
        },
        h = busy ? 0.35 : 1;
      mix('upL', -1.75 - 0.22 * f, -0.1, 0.06);
      mix('loL', -0.85 + 0.2 * f, -0.2, 0);
      mix('upR', (-1.75 + 0.22 * f) * h - (busy ? 1.75 : 0), 0.1, -0.06);
      mix('loR', (-0.85 - 0.2 * f) * h, 0.2, 0);
      mix('thL', -0.55 - 0.42 * f);
      mix('shL', 0.75 + 0.45 * f);
      mix('thR', -0.55 + 0.42 * f);
      mix('shR', 0.75 - 0.45 * f);
      mix('spine', 0.08);
    };
  s.w.ups.push(pose);
  step(1);
  const off = s.side(
    o.top.p,
    'Give it a push',
    async () => {
      busy = true;
      await s.wait(0.25);
      o.top.push();
      did = true;
      await s.wait(0.7);
      busy = false;
      await o2.push?.();
    },
    { id: 'peltier.push', r: 0.01 },
  );
  const it = s.w.inter.find((x) => x.id === 'peltier.push')!;
  ui.hint([['W S', 'Up and down']], 5);
  try {
    await s.p<void>((res) =>
      s.hook((dt) => {
        const i = E.input;
        if (E.cine || s.modal || E.paused || busy) return;
        if (s.w.here?.n !== S.id) return res();
        if (Math.abs(i.my) < 0.2) free += dt;
        /* the test player goes up, gives it a push and comes down */
        const my = s.fast ? (top ? -1 : 1) : i.my,
          go = free > 0.1 ? clamp(my, -1, 1) : 0;
        if (s.fast && k > 0.95 && !top) {
          top = true;
          if (!o.top.running) return it.cb();
        }
        k = clamp(k + go * dt * 0.42, 0, 1);
        gait += go * dt * 1.9;
        const n = Math.round(k * 5);
        if (n !== rung) step((rung = n));
        P.pos.copy(o.top.at(k));
        P.yaw = a.yaw = o.top.yaw;
        a.an.hipDrop = 0;
        /* up here, and only up here, it is at arm's length */
        if (it.on !== undefined) it.r = k > 0.9 && !o.top.running ? 1.6 : 0.01;
        if (k <= 0 && go < -0.3) done = true;
        if (done) res();
      }),
    );
  } finally {
    off();
    s.w.ups = s.w.ups.filter((f) => f !== pose);
    P.blockU = block;
    P.frozen = P.lookOnly = false;
    P.dist = dist;
    if (P.a === a && !s.dead) P.pos.copy(o.top.foot);
    ui.hint([]);
  }
  return did;
}

/** somebody rings. It is always the same question, and it can be answered by looking up */
export async function theTime(s: Dir) {
  const S = shop(s),
    a = E.player.a;
  if (!S?.room || !a) return;
  const o = S.obj as PeltierObj,
    me = a.id,
    him = here(s, 'peltier'),
    hear = (t: string) => tell(s, 'caller', t, { name: 'On the line', radio: true, after: 0.35 });
  o.phone.ring(false);
  o.phone.up(true);
  S_.clunk(o.phone.p, 1.4);
  a.hold('phone', 'R', 'phone');
  const now = () => spoken(...clock(o)),
    tone = async () => {
      await s.wait(0.25);
      o.phone.ting();
      await s.wait(1.1);
    };
  try {
    await aside(s, () =>
      s.cut(
        async () => {
          s.close(a, { ang: 0.5, d: 1.2, dur: 40, push: 0.1 });
          await s.wait(0.5);
          if (me === 'toby') {
            await tell(s, me, 'This is the time. *Toby* speaking.');
            await hear('Well, go ahead, Toby.');
          } else {
            await tell(s, me, me === 'june' ? 'Hello. This is... the time?' : 'This is the time.');
            await hear('You’re not him.');
            await tell(s, me, 'I’m looking at the same clocks.');
          }
          /* ninety-three of them say one thing */
          s.bg(s.shot({ from: S.at(-0.6, 1.62, -4.6), to: S.at(-0.3, 1.66, -4.4), look: S.at(3.6, 1.85, -3.4), fov: 58, dur: 30, hand: 0.4 }));
          const [h, m] = clock(o),
            right = spoken(h, m),
            cap = (t: string) => t[0].toUpperCase() + t.slice(1) + '.',
            list = ['right', 'sunday', 'which'];
          /* never twice in the same place */
          const order = [list[(m + 1) % 3], list[(m + 2) % 3], list[m % 3]],
            text: Record<string, string> = { right: cap(right), sunday: cap(spoken(h + 11, m)), which: 'There’s ninety-four of them. Which one?' };
          const got =
            order[
              await pick(
                s,
                order.map((q) => text[q]),
                { bot: order.indexOf('right') },
              )
            ];
          s.close(a, { ang: -0.45, d: 1.1, dur: 30, push: 0.12 });
          if (got === 'right') {
            await tell(s, me, `At the tone it’s ${now()}.`);
            await tone();
            await hear('Thank you, dear. He makes it sound worse.');
          } else if (got === 'sunday') {
            await tell(s, me, text.sunday);
            await hear('That’s *Sunday*, dear.');
            await tell(s, me, `Sorry. Wrong clock. It’s ${now()}.`);
            await tone();
            await hear('Now you have me worried about Sunday.');
          } else {
            await tell(s, me, text.which);
            await hear('Whatever most of them say. That’s all anybody does.');
            await tell(s, me, `Then it’s ${now()}.`);
            await tone();
            await hear('Thank you, dear.');
          }
          setFlag('peltier.time', got === 'right' ? 'right' : 'asked');
          await s.wait(0.3);
        },
        { bars: false },
      ),
    );
  } finally {
    a.drop('R');
    o.phone.up(false);
    S_.clunk(o.phone.p, 1.1);
  }
  if (him)
    await tell(s, 'peltier', flag('peltier.time') === 'right' ? 'You looked up. Luc used to look at his wrist.' : 'They always say thank you.', {
      to: a,
    });
}

export function peltierLife(s: Dir, when: Day3 = 'mon', opt: { skip?: string[] } = {}) {
  const S = shop(s);
  if (!S?.room) return;
  const o = S.obj as PeltierObj,
    has = (id: string) => here(s, id),
    quiet = lull(s),
    near = (x: number, y: number, z: number) => S.at(x, y, z),
    skip = new Set(opt.skip || []),
    said = new Set<string>(),
    first = (k: string) => !said.has(k) && !!said.add(k),
    into = () => s.w.here?.n === S.id,
    /* the Friday after: it has been done, and that one was right all along */
    after = today(s.w, when) === 'week';
  o.dress(when);
  polite(s, S);
  const label = (id: string, t: string) => {
    const it = s.w.inter.find((x) => x.id === id);
    if (it) it.label = t;
  };

  // ---- the drawer nobody came back to
  s.side(
    o.drawer.p,
    'Open the drawer',
    async () => {
      S_.drawer(o.drawer.p, true);
      o.drawer.out.go(1);
      await s.wait(0.35);
      await hands(
        s,
        new Pile(DRAWER(clock(o)), { w: 430, h: 430, leave: 'Close the drawer', sound: 'click', seen: (i) => i === BEEPS && o.drawer.beep() }),
      );
      o.drawer.out.go(0);
      S_.drawer(o.drawer.p, false);
      if (!first('drawer')) return;
      await s.wait(0.4);
      if (has('peltier') && when === 'wed') return void (await tell(s, 'peltier', 'Nineteen forty-two. He’ll be in.'));
      await remark(s, {
        june: has('toby')
          ? [
              ['toby', 'The *watch* cried?'],
              ['me', 'The boy cried, Toby.'],
              ['toby', 'They both got wet.'],
            ]
          : [
              ['dez', 'One of them’s from Luc.'],
              ['me', 'That’s the only one he put a tag on twice.'],
            ],
        toby: [['toby', 'He dried it out for free. And nobody *came*.']],
        dez: [['dez', 'Forty-four years, and it still says “wrote to ask.”']],
        wren: [['wren', 'I know Rautio. He owes my father a hat.']],
      });
    },
    { again: true, r: 0.85, id: 'peltier.drawer' },
  );

  // ---- what is written inside a watch
  s.side(
    o.glass,
    'Look through his glass',
    async () => {
      const seen = await hands(s, new Loupe(movement(), scratchedAt, { leave: 'Put the glass down' }));
      if (!seen.length || !first('glass')) return;
      await s.wait(0.2);
      await remark(s, {
        june: [
          ['me', '“Wet.” Nineteen fifty-one, and that’s all he wrote about it.'],
          ['toby', 'There’s *people* in there?'],
          ['me', 'Just their names.'],
        ],
        toby: [['toby', 'Everybody who fixed it had to sign it.']],
        dez: [['dez', 'Five beats a second. Since 1908. I can’t get a flashlight to last a week.']],
        wren: [['wren', 'J. P. was the one with the pipe.']],
      });
    },
    { again: true, r: 0.85, id: 'peltier.glass' },
  );

  // ---- the one that waits
  s.side(
    near(-3.18, 1.45, -8.74),
    after ? 'Look at the one that was wrong' : 'Look at the one that’s wrong',
    () =>
      peek(
        s,
        { from: near(-2.45, 1.5, -8.0), to: near(-2.62, 1.44, -8.17), look: near(-3.28, 1.36, -8.84), fov: 44, range: 1.1, hold: 5 },
        async () => {
          await s.wait(1.2);
          if (after)
            return void (await remark(s, {
              june: has('toby') ? [['toby', 'It waited, and it *worked*.']] : [['me', 'He never touched it. It just turned out right.']],
              toby: [['toby', 'It waited, and it *worked*.']],
              dez: [['dez', 'There’s hope for homeroom.']],
              wren: [['wren', 'See?']],
            }));
          await remark(s, {
            june: has('toby')
              ? [
                  ['toby', 'It says *wait*.'],
                  ['me', 'How long?'],
                  ['toby', 'It doesn’t say.'],
                ]
              : [['dez', 'That’s me. That’s me in homeroom.']],
            toby: [['toby', { mon: 'Six more days.', wed: 'Four more days.', sat: 'One more day.' }[when], { after: 0.4 }]],
            dez: [['dez', 'That’s me. That’s me in homeroom.']],
            wren: [['wren', 'I know how it feels.']],
          });
        },
      ),
    { again: true, r: 1.15, id: 'peltier.wait' },
  );

  // ---- up
  s.side(
    near(1.6, 1.0, -8.25),
    'Climb the ladder',
    async () => {
      if (first('ladder')) {
        if (has('peltier') && !o.top.running) await tell(s, 'peltier', 'That sign isn’t for you. It’s for me.', { after: 0.1 });
        else
          s.bg(
            remark(s, {
              june: has('dez') ? [['dez', 'If you fall, you were never here.']] : [],
              toby: [
                ['june', 'Both hands.'],
                ['me', 'I need one for the *clock*.'],
              ],
            }),
          );
      }
      await climb(s, {
        async push() {
          const him = s.get('peltier');
          if (him && into()) {
            /* nobody told him. He heard it */
            await s.cut(
              async () => {
                s.close(him, { ang: 0.4, d: 1.05, dur: 8, push: 0.14 });
                await s.wait(0.9);
                him.lookAt(o.top.p);
                await s.wait(2.4);
                him.lookAt(null);
              },
              { bars: false },
            );
            return;
          }
          await s.wait(1.4);
          await remark(s, {
            june: has('toby')
              ? [
                  ['toby', 'It sounds *fuller*.'],
                  ['me', 'It’s one clock, Toby.'],
                ]
              : [
                  ['dez', 'You *pushed* it? That’s all it was?'],
                  ['me', 'That’s all it was.'],
                ],
            toby: [['me', 'It was just stopped. It wasn’t broken.']],
            dez: [['me', 'Huh. Nothing wrong with it at all.']],
          });
        },
      });
    },
    { again: true, r: 0.95, id: 'peltier.ladder' },
  );

  // ---- the other bench
  s.side(
    o.stool,
    'Sit on the stool',
    async () => {
      if (has('peltier')) return void (await tell(s, 'peltier', 'That one’s taken.'));
      snd(o.stool, 0.25, (d, t) => A.nz(d, t, 0.12, 0.3, { f: 400, q: 0.8 }));
      await remark(s, {
        june: has('toby')
          ? [
              ['toby', 'Whose is it?'],
              ['me', 'Somebody taller than you.'],
            ]
          : [['dez', 'Don’t. I sat there once. He didn’t say *anything*. It was awful.']],
        toby: [['toby', 'It’s dusted. The one next to it isn’t.']],
        dez: [['dez', 'I sat there once. He didn’t say *anything*. It was awful.']],
      });
    },
    { again: true, r: 0.8, id: 'peltier.stool' },
  );
  s.side(
    near(3.2, 1.15, -8.64),
    'Turn on the lamp',
    async () => {
      const l = o.lamps.luc;
      l.on = !l.on;
      A.sfx('switch', { p: l.p });
      label('peltier.lamp', l.on ? 'Turn it off' : 'Turn on the lamp');
      if (!l.on || !has('peltier') || !first('lamp')) return;
      await s.wait(1.6);
      await tell(s, 'peltier', 'Leave it on a minute.');
    },
    { again: true, r: 0.8, id: 'peltier.lamp' },
  );
  s.side(
    o.forluc.clone().add(near(0, 0, 0.42).sub(near(0, 0, 0))),
    'Look at the shelf',
    () =>
      peek(s, { from: near(2.35, 1.5, -8.05), to: near(2.55, 1.46, -8.12), look: near(3.66, 1.32, -8.36), fov: 40, range: 1, hold: 8 }, async () => {
        await s.wait(1.8);
        await remark(s, {
          june: has('toby')
            ? [
                ['toby', 'Is it his birthday?'],
                ['me', 'Every couple of weeks, looks like.'],
              ]
            : [['dez', 'He’s saving him the *good* ones.']],
          toby: [['toby', '“No hurry.” That’s what you say when you’re in a hurry.']],
          dez: [['dez', 'He’s saving him the *good* ones.']],
        });
      }),
    { again: true, r: 1.15, id: 'peltier.forluc' },
  );
  s.side(
    o.apron.p,
    'Look at the apron',
    () =>
      peek(s, { from: near(1.75, 1.5, -7.7), to: near(1.95, 1.48, -7.95), look: near(2.75, 1.4, -9.3), fov: 40, range: 1.2, hold: 5 }, async () => {
        await s.wait(1.4);
        await remark(s, {
          june: has('toby')
            ? [
                ['toby', 'It’s got his name in it. Like for camp.'],
                ['me', 'It’s been ironed. This *week*.'],
              ]
            : [
                ['dez', 'He ironed the *strings*.'],
                ['me', 'I know. Come on.'],
              ],
          toby: [['toby', 'It’s got his name in it. Like for camp.']],
          dez: [['dez', 'He ironed the *strings*.']],
        });
      }),
    { again: true, r: 1.0, id: 'peltier.apron' },
  );

  // ---- the walls
  nearest(
    s,
    S,
    o.cuckoos.at.map((p) => p.clone().add(near(0.1, -0.35, 0).sub(near(0, 0, 0)))),
    'Pull the chain',
    async (i) => {
      snd(o.cuckoos.at[i], 0.3, (d, t) => {
        for (let q = 0; q < 9; q++) A.nz(d, t + q * 0.035, 0.012, 0.35, { f: 3100, q: 3 });
      });
      await s.wait(0.4);
      o.cuckoos.gossip(i);
      await s.wait(4.6);
      if (!first('cuckoo')) return;
      await remark(s, {
        june: has('toby')
          ? [
              ['toby', 'They *answered*.'],
              ['me', 'You woke up the whole street.'],
            ]
          : [['dez', 'You started an argument.']],
        toby: [['me', 'Sorry. Sorry. Sorry.']],
        dez: [['dez', 'It’s two whistles and a bellows. I keep telling myself.']],
      });
    },
    /* on Wednesdays there is a cat under four of them */
    { id: 'peltier.cuckoos', r: 1.25, ok: (i) => when !== 'wed' || Math.hypot(o.cuckoos.at[i].x - o.cat.p.x, o.cuckoos.at[i].z - o.cat.p.z) > 0.55 },
  );
  s.side(
    o.owl.p,
    'Look the owl in the eye',
    () =>
      peek(s, { from: near(2.92, 1.7, -1.35), to: near(3.12, 1.71, -1.34), look: near(3.72, 1.74, -1.32), fov: 30, range: 0.7 }, async () => {
        await s.wait(2.6);
        await remark(s, {
          june: has('toby')
            ? [
                ['toby', 'It’s looking at me.'],
                ['me', 'It’s looking at everybody.'],
                ['toby', 'That’s *worse*.'],
              ]
            : [['dez', 'I had a staring contest with that owl. Fourth grade. I don’t want to talk about it.']],
          toby: [['toby', 'You blinked. ...No. That was me.']],
          dez: [['dez', 'Fourth grade. Eleven minutes. I don’t want to talk about it.']],
        });
      }),
    { again: true, r: 0.95, id: 'peltier.owl' },
  );
  s.side(
    o.photo,
    'Look at the photograph',
    () =>
      peek(
        s,
        { from: near(2.75, 1.62, -4.95), to: near(2.95, 1.62, -5.05), look: near(3.71, 1.62, -5.28), fov: 36, range: 0.9, dof: 0, hold: 6 },
        async () => {
          await s.wait(1.6);
          await remark(s, {
            june: has('dez')
              ? [['dez', 'An hour’s pretty good. My first one caught fire.']]
              : [
                  ['toby', 'He’s got one eye shut.'],
                  ['me', 'So does his dad. Look.'],
                ],
            toby: [['toby', 'He’s my size. He’s on the *stool*.']],
            dez: [['dez', 'An hour’s pretty good. My first one caught fire.']],
          });
        },
      ),
    { again: true, r: 1.1, id: 'peltier.photo' },
  );
  s.side(
    o.works,
    'Look at the works',
    () =>
      peek(
        s,
        { from: near(-0.35, 1.42, -1.45), to: near(-0.55, 1.36, -1.6), look: near(-0.92, 0.78, -2.65), fov: 42, range: 1.3, hold: 7 },
        async () => {
          await s.wait(1.8);
          await remark(s, {
            june: has('dez')
              ? [
                  ['dez', 'You could run a town on that.'],
                  ['me', 'They did.'],
                ]
              : [
                  ['toby', 'Where are its hands?'],
                  ['me', 'They didn’t have time for the hands.'],
                ],
            toby: [['toby', 'It doesn’t have a face, so it doesn’t know it’s late.']],
            dez: [['dez', 'You could run a town on that.']],
            wren: [['wren', 'I used to miss the train by that one.']],
          });
        },
      ),
    { again: true, r: 1.05, id: 'peltier.works' },
  );

  // ---- the counter
  s.side(
    o.dont,
    'Read the rules',
    () =>
      peek(
        s,
        { from: near(2.75, 1.05, -2.9), to: near(2.85, 1.02, -2.88), look: near(3.71, 0.8, -2.85), fov: 34, range: 0.8, dof: 0, hold: 15 },
        async () => {
          await s.wait(2.6);
          await remark(s, {
            june: has('toby')
              ? [
                  ['toby', 'What’s a brother-in-law?'],
                  ['me', 'Somebody with a screwdriver.'],
                ]
              : [['dez', 'So, everything. He doesn’t repair *everything*.']],
            toby: [['toby', 'How do you break a sundial?']],
            dez: [['dez', 'I’m somebody’s brother-in-law. In spirit.']],
          });
        },
      ),
    { again: true, r: 1.0, id: 'peltier.dont' },
  );
  s.side(
    near(-0.6, 1.05, -5.3),
    'Read the ledger',
    async () => {
      /* somebody got the one on the top shelf going again. He has written that down, too */
      const top = flag('peltier.top') as string,
        day: Record<string, string> = { mon: 'Oct. 20', wed: 'Oct. 22', sat: 'Oct. 25' };
      await s.doc({
        kind: 'hand',
        title: 'Repairs',
        date: 'October',
        body: day[top] && top !== when ? [...LEDGER, `${day[top]}. Mine. Top shelf. Going. It was not me.`] : LEDGER,
      });
      if (first('ledger'))
        await remark(s, {
          june: [['me', 'He charges for the watch. He doesn’t charge for looking at it.']],
          toby: [['toby', 'You can’t *hear* that something stopped.', { after: 0.6 }]],
          dez: [['dez', 'Nine-forty. Nobody told him because it was the *right* wrong time.']],
        });
    },
    { again: true, r: 0.9, id: 'peltier.ledger' },
  );
  let sold = 0;
  s.side(
    o.till.p,
    'Turn the handle',
    async () => {
      snd(o.till.p, 0.4, (d, t) => {
        for (let i = 0; i < 7; i++) A.nz(d, t + i * 0.05, 0.016, 0.4, { f: 1900 + i * 60, q: 4 });
      });
      await s.wait(0.38);
      o.till.ring();
      if (sold++) return;
      await s.wait(0.9);
      await remark(s, {
        june: has('toby')
          ? [
              ['toby', 'It doesn’t *ding*.'],
              ['me', 'He’s got ninety-four things that ding.'],
            ]
          : [['dez', 'No ding. That’s class.']],
        toby: [['toby', 'Everything dings in here but *that*.']],
        dez: [['dez', 'No ding. That’s class.']],
      });
    },
    { again: true, r: 0.8, id: 'peltier.till' },
  );
  if (when !== 'mon' && !after)
    s.side(
      o.letter.p,
      'Look under the big glass',
      () =>
        peek(
          s,
          { from: near(0.44, 1.5, -5.12), to: near(0.44, 1.42, -5.2), look: near(0.44, 1.0, -5.4), fov: 28, range: 0.35, dof: 0, hold: 6 },
          async () => {
            await s.wait(1.8);
            /* the writers have their own scene for the letter; this is for whoever looks when nobody is talking */
            if (has('peltier')) return;
            await remark(
              s,
              when === 'sat' && flag('peltier.letter')
                ? { toby: [['toby', 'That’s a lot of parking.']], june: [['me', 'It’s a parking lot. With an arrow.']] }
                : {
                    june: [['me', 'It’s still shut.']],
                    dez: [['dez', 'He put it under a magnifying glass and didn’t *open* it.']],
                    toby: [['toby', 'He’s looking at the outside first.']],
                  },
            );
          },
        ),
      { again: true, r: 0.75, id: 'peltier.letter' },
    );
  if (when === 'sat' && !after) {
    s.side(
      o.four.p,
      'Listen to the four',
      () =>
        peek(s, { from: near(0.72, 1.42, -4.72), to: near(0.74, 1.36, -4.8), look: near(0.76, 1.0, -5.17), fov: 30, range: 0.4 }, async () => {
          /* four ticks, and no two of them the same length */
          snd(o.four.p, 0.6, (d, t) =>
            [0.4, 0.404, 0.391, 0.412].forEach((g, k) => {
              for (let i = 0; i < 9; i++) A.nz(d, t + 0.1 * k + i * g, 0.01, 0.3, { f: 2600 + k * 700, q: 5 });
            }),
          );
          await s.wait(3);
          await remark(s, { toby: [['toby', 'They’re *arguing*.']], june: [['me', 'Four watches, five opinions.']] });
        }),
      { again: true, r: 0.75, id: 'peltier.four' },
    );
    const it = s.w.inter.find((x) => x.id === 'peltier.four');
    s.hook(() => void (it && flag('peltier.four') && (it.r = 0.01)));
    s.side(
      o.list.p,
      'Read the list',
      async () => {
        await s.doc({ kind: 'hand', title: 'Sunday', body: SUNDAY });
        if (first('list'))
          await remark(s, { toby: [['toby', '“Stand back.” From the *cuckoos*.']], june: [['me', 'He wrote down when to have coffee.']] });
      },
      { again: true, r: 1.05, id: 'peltier.list' },
    );
  }

  // ---- the telephone
  s.side(
    o.phone.p,
    'Pick up the telephone',
    async () => {
      if (o.phone.ringing) {
        label('peltier.phone', 'Pick up the telephone');
        return theTime(s);
      }
      const [h, m] = clock(o);
      await telephone(s, { kind: 'desk', own: '0101', time: spoken(h, m) }, async () => {
        o.phone.up(true);
        S_.clunk(o.phone.p, 1.4);
        snd(o.phone.p, 0.1, (d, t) => (A.osc(d, t, 350, 2.6, 0.5, { a: 0.01 }), A.osc(d, t, 440, 2.6, 0.5, { a: 0.01 })));
        await s.wait(1.2);
        await remark(s, {
          june: has('toby')
            ? [
                ['toby', 'Who is it?'],
                ['me', 'Nobody yet.'],
              ]
            : [['dez', 'Only thing in here that doesn’t tick.']],
          toby: [['toby', 'Hello, hum.']],
          dez: [['dez', 'Only thing in here that doesn’t tick.']],
        });
        await s.wait(0.5);
        o.phone.up(false);
        S_.clunk(o.phone.p, 1.1);
      });
    },
    { again: true, r: 0.9, id: 'peltier.phone' },
  );
  if (!skip.has('peltier.phone')) {
    /* people want to know what time it is. They give up after a while */
    let wait = 42,
      left = 0,
      asked = false;
    s.hook((dt) => {
      if (E.cine || s.modal || E.paused) return;
      if (o.phone.ringing) {
        left -= dt;
        if (!asked && left < 19 && has('peltier') && quiet(0.8)) {
          asked = true;
          s.bark('peltier', 'Get that, would you? Look up first.', { pri: 0 });
        }
        if (left <= 0 || !into()) {
          o.phone.ring(false);
          label('peltier.phone', 'Pick up the telephone');
        }
      } else if (wait > 0 && into() && quiet(2) && (wait -= dt) <= 0) {
        left = 24;
        o.phone.ring(true);
        label('peltier.phone', 'Answer it');
      }
    });
  }

  // ---- the hour, and what comes after it
  const strike = o.strike;
  o.strike = (n, half) => {
    const t = strike(n, half);
    if (first('strike'))
      s.bg(
        (async () => {
          await s.wait(t + 0.7);
          if (into())
            blurt(s, quiet, () =>
              has('peltier')
                ? {
                    june: [
                      [has('toby') ? 'toby' : 'dez', 'Something beeped.'],
                      ['peltier', 'No.', { after: 0.5 }],
                    ],
                    toby: [
                      ['me', 'Something beeped.'],
                      ['peltier', 'No.', { after: 0.5 }],
                    ],
                  }
                : {
                    june: has('toby')
                      ? [
                          ['toby', 'Something beeped.'],
                          ['me', 'In *here*?'],
                        ]
                      : [['dez', 'That’s a quartz. There’s a quartz in this building.']],
                    toby: [['me', 'There’s one in the drawer. I heard it.']],
                  },
            );
        })(),
      );
    return t;
  };

  // ---- every twelve seconds. One has to stand still for it
  let still = 0,
    was = 0,
    times = 0;
  const p0 = new THREE.Vector3();
  s.hook((dt) => {
    const P = E.player.pos,
      b = o.beat();
    still = P.distanceTo(p0) < 0.02 && into() && !E.cine && !s.modal ? still + dt : 0;
    p0.copy(P);
    const hit = b < was && was > 6;
    was = b;
    if (!hit || still < 5 || !quiet(4)) return;
    times++;
    if (times === 1)
      s.bg(
        remark(s, {
          june: has('toby')
            ? [
                ['toby', 'There.'],
                ['me', 'There what?'],
                ['toby', 'They all did one at the *same time*.'],
              ]
            : [
                ['dez', 'They line up. Every twelve seconds.'],
                ['me', 'You counted?'],
                ['dez', 'I wasn’t doing anything.'],
              ],
        }),
      );
    else if (times === 2)
      s.bg(remark(s, { june: has('toby') ? [['toby', '*There*.']] : [], toby: [['me', '...Now.']], wren: [['me', '...There you all are.']] }));
  });

  // ---- the rest
  if (when === 'wed') {
    let n = 0;
    s.side(
      o.cat.p.clone().add(near(0.3, 0, 0).sub(near(0, 0, 0))),
      'Pet Herring',
      async () => {
        n++;
        if (!o.cat.stroke()) return void (n === 2 && (await remark(s, { june: [['me', 'One. I know. One.']], dez: [['dez', 'He keeps count.']] })));
        await s.wait(1.6);
        await remark(s, {
          june: [
            ['me', 'Aren’t you supposed to be on a scale?'],
            ['dez', 'Wednesdays he’s here. He has a *route*.'],
          ],
          dez: [['dez', 'Wednesdays he’s here. He has a route.']],
          toby: [['toby', 'He’s ticking. ...No, that’s the clocks.']],
        });
      },
      { again: true, r: 0.95, id: 'peltier.cat' },
    );
  }
  nearest(
    s,
    S,
    o.seats.slice(0, 2).map((q) => q.p.clone().setY(q.p.y + 0.75)),
    'Sit and wait',
    (i) => sitDown(s, o.seats[i]),
    { id: 'peltier.sit', r: 0.95 },
  );
  const sw = near(3.68, 1.24, -0.62);
  let on = true;
  s.side(
    sw,
    'Turn the switch',
    async () => {
      on = !on;
      A.sfx('switch', { p: sw });
      for (const k of ['front', 'back', 'long', 'show'] as const) o.lamps[k].on = on;
      if (!on && has('peltier') && first('dark')) await tell(s, 'peltier', 'That’s all right. I know where they are.');
    },
    { again: true, r: 0.9, id: 'peltier.switch' },
  );
  for (const id of skip) s.w.unuse(id);
}
export type { Said };

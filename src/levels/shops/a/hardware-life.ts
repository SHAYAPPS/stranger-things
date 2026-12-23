// What people can do in Kivela's Hardware. Lines for the owner (`arvo`) and his mother (`kivela`) are said only if somebody has put them there.
// `hardwareLife(s, 'mon' | 'wed' | 'sat', { skip: ['hardware.wire'] })` leaves out what the scene wants to do itself.
import * as THREE from 'three';
import type { Dir } from '../../../story/director';
import type { HardwareObj } from '../hardware';
import type { Shop } from '../shell';
import { E } from '../../../core/engine';
import { A, type Loop } from '../../../core/audio';
import { clamp, damp, rng, TAU } from '../../../core/util';
import { ui } from '../../../ui/ui';
import { bed, hands, here, nearest, peek, polite, remark, S_, sitDown, snd, tell, type Day3, type Said } from './parts';
import { DRAWERS, FORGOTTEN } from './hardware-art';
import { Pile } from './panels';

/** what somebody says about a drawer. `me` is whoever is played; anybody who is not there keeps quiet */
const SAY: Record<string, Record<string, Said[]>> = {
  springs: {
    june: [['me', 'It *said* slowly.']],
    toby: [
      ['toby', 'Do it again.'],
      ['june', 'We have to pick them up, Toby.'],
    ],
    dez: [['dez', 'Nine. There were ten on Monday.']],
  },
  smaller: {
    june: [
      ['toby', 'What’s in the smallest one?'],
      ['me', 'You’d need smaller hands.'],
    ],
    toby: [['toby', 'There’s one more. I can feel it.']],
    dez: [['dez', 'I got down to six once. With tweezers.']],
  },
  dez: {
    june: [
      ['dez', 'I’m *going* to. It’s holding my radio together.'],
      ['toby', 'What did Dez take?'],
    ],
    toby: [['toby', 'She’s in trouble in alphabetical order.']],
    dez: [['dez', 'I’m going to. Tell him I’m going to.']],
  },
  burner: {
    june: [['me', 'Ninety cents. It has dust on it from a different president.']],
    toby: [['toby', 'It’s like a tiny crown.']],
    dez: [['dez', 'Number two, brass collar. They stopped making those.']],
  },
  mouse: {
    june: [
      ['toby', 'Is it real?'],
      ['me', 'It’s looking at us, Toby.'],
      ['toby', 'Hi.'],
    ],
    toby: [['toby', 'Hi. We’re just looking.']],
    dez: [['dez', 'She was here before the traps. Arvo says that’s fair.']],
  },
  candy: {
    june: [
      ['toby', 'It says *one*.'],
      ['me', 'Then one.'],
      ['toby', 'I read it twice.'],
    ],
    toby: [['toby', 'I read every label. I started in June.']],
    dez: [['dez', 'Butterscotch. That’s how he taught me to read.']],
  },
  what: {
    june: [
      ['toby', 'I know what it is.'],
      ['me', 'What?'],
      ['toby', 'I’m not telling Arvo.'],
    ],
    toby: [['toby', 'It’s for *that*. Obviously.']],
    dez: [
      ['dez', 'I know what this is. It took me a year.'],
      ['dez', 'I’m not telling him.'],
    ],
  },
  bells: {
    june: [
      ['me', 'Shh.'],
      ['toby', '*I* didn’t say anything.'],
    ],
    toby: [['toby', 'Shh yourself.']],
    dez: [['dez', 'Shh.']],
  },
  empty: {
    june: [['me', 'Can’t say they didn’t tell us.']],
    toby: [['toby', 'But where do they keep the *empty*?']],
    dez: [['dez', 'He keeps one. You need one, he says.']],
  },
  pencils: {
    june: [['me', 'I still have one. Third grade.']],
    toby: [['toby', 'I brought mine back. It was short.']],
    dez: [['dez', 'I owe him eleven dollars in pencils.']],
  },
  hands: {
    june: [['me', 'Thirty-four hands and no face.']],
    toby: [['toby', 'Mr. Peltier has the faces.']],
    dez: [['dez', 'Those two haven’t talked since the parade clock.']],
  },
};

export function hardwareLife(s: Dir, when: Day3 = 'mon', opt: { skip?: string[] } = {}) {
  const S = s.w.obj.hardware as Shop | undefined;
  if (!S?.room) return;
  const o = S.obj as HardwareObj & Record<string, any>,
    has = (id: string) => here(s, id),
    near = (x: number, y: number, z: number) => S.at(x, y, z),
    pt = o.points as Record<string, THREE.Vector3>;
  o.dress(when);
  polite(s, S);

  // ---- 324 drawers
  const said = new Set<string>();
  async function look(i: number, id: string) {
    const q = i < 0 ? o.drawers.stuck : o.drawers.at[i],
      out = near(1, 0, 0).sub(near(0, 0, 0));
    o.drawers.open(i);
    try {
      await peek(
        s,
        {
          from: q
            .clone()
            .addScaledVector(out, 0.78)
            .add(new THREE.Vector3(0, 0.46, 0)),
          to: q
            .clone()
            .addScaledVector(out, 0.7)
            .add(new THREE.Vector3(0, 0.44, 0)),
          look: q
            .clone()
            .addScaledVector(out, 0.02)
            .add(new THREE.Vector3(0, -0.015, 0)),
          fov: 32,
          range: 0.4,
          dof: 0.8,
        },
        async () => {
          rattle(q, id);
          await s.wait(0.9);
          if (id === 'candy' && !o.taken.candy) o.taken.candy = true;
          const l = SAY[id];
          if (l && !said.has(id)) {
            said.add(id);
            await remark(s, l);
          } else await s.wait(1.5);
        },
      );
    } finally {
      o.drawers.shut();
    }
  }
  nearest(
    s,
    S,
    o.drawers.at,
    (i) => `Open “${DRAWERS[i].t}”`,
    (i) => look(i, String(DRAWERS[i].in)),
    { id: 'hardware.drawers', r: 1.15, high: true },
  );
  let free = false;
  s.side(
    o.drawers.stuck.clone().add(near(0.16, 0, 0).sub(near(0, 0, 0))),
    'Pull “Stuck. Will fix. ’79”',
    async () => {
      if (free) return look(-1, 'driver');
      const n = o.drawers.tug();
      E.shake = Math.max(E.shake, 0.12);
      await s.wait(0.7);
      if (n === 1)
        return void (await remark(s, {
          june: [['me', 'Yep. Stuck.']],
          toby: [['toby', 'It’s not stuck. It’s *thinking*.']],
          dez: [['dez', 'It’s not locked. It’s swollen. You go up and then out.']],
        }));
      if (n === 2)
        return void (await remark(s, {
          june: [['toby', 'The whole wall said no.']],
          toby: [['toby', 'All the other drawers are laughing.']],
          dez: [['dez', 'Up. *And* out.']],
        }));
      free = true;
      await look(-1, 'driver');
      if (has('arvo')) return void (await tell(s, 'arvo', 'Huh. I’ve been looking for that. To fix the drawer.'));
      await remark(s, {
        june: [['me', 'He put the screwdriver in there. To fix the drawer.']],
        toby: [['toby', 'Three hundred twenty-four!']],
        dez: [['dez', 'Seven years. It was in the *drawer*.']],
      });
    },
    { again: true, r: 0.95, id: 'hardware.stuck' },
  );

  // ---- the ladder. There is a time to beat, and it is from 1961
  let best = 2.9;
  s.side(o.ladder.p, 'Ride the ladder', () => ride(), { again: true, r: 1.05, id: 'hardware.ladder' });
  async function ride() {
    const P = E.player,
      a = P.a;
    if (!a || P.mode !== 'foot' || P.frozen) return;
    const block = P.blockU,
      dist = P.dist,
      back = P.pos.clone();
    let v = 0,
      kick = 0,
      was = 0,
      done = false,
      free2 = 0,
      from = 0,
      t = 0,
      t0 = -1,
      roll: Loop | null = null;
    P.frozen = P.lookOnly = true;
    P.crouch = false;
    P.vel.set(0, 0, 0);
    a.speed = 0;
    P.pos.copy(o.ladder.feet());
    P.yaw = a.yaw = o.ladder.yaw;
    P.cy = o.ladder.yaw + 0.5;
    P.blockU = () => {};
    S_.clunk(P.pos, 1.5);
    roll = bed('rail', 2, rail, { p: P.pos, v: 0, ref: 2 });
    const un = s.side(o.ladder.p, 'Climb down', () => void (done = true), { id: 'getdown', r: 1.6 });
    ui.hint(
      [
        ['A D', 'Kick off'],
        ['W S', 'Climb down'],
      ],
      5,
    );
    const [z0, z1] = o.ladder.lim,
      end = (z: number) => (Math.abs(z - z0) < 0.02 ? 1 : Math.abs(z - z1) < 0.02 ? -1 : 0);
    try {
      await s.p<void>((res) =>
        s.hook((dt) => {
          const i = E.input;
          if (E.cine || s.modal || E.paused) return;
          t += dt;
          if (Math.hypot(i.mx, i.my) < 0.2) free2 += dt;
          if (s.fast && t > 10) done = true;
          /* which way along the wall is right, seen from here? */
          const right = new THREE.Vector3(-Math.cos(P.cy), 0, Math.sin(P.cy)),
            along = near(0, 0, 1).sub(near(0, 0, 0)),
            /* the test player taps his way along, once there and once back */
            m = s.fast ? (t % 0.42 < 0.2 ? (t < 4 ? -1 : 1) : 0) : free2 > 0.1 ? i.mx * Math.sign(right.dot(along) || 1) : 0;
          kick -= dt;
          /* one push a stride. Tapping in time beats leaning on it */
          const fresh = Math.abs(m) > 0.4 && Math.abs(was) <= 0.4;
          if (Math.abs(m) > 0.4 && kick <= (fresh ? 0.14 : 0)) {
            const good = fresh && Math.abs(v) > 0.4,
              e = [z0, z1].findIndex((z) => Math.abs(o.ladder.z - z) < 0.12);
            /* the clock starts with the first push away from one end */
            if (e >= 0) {
              from = e ? -1 : 1;
              t0 = t;
            }
            v += Math.sign(m) * (good ? 1.35 : 0.7) * (1 - clamp(Math.abs(v) / 5.4)) * (Math.sign(v) === -Math.sign(m) ? 1.5 : 1);
            kick = 0.42;
            snd(P.pos, 0.35, (d, q) => (A.osc(d, q, 92, 0.12, 0.6, { to: 50 }), A.nz(d, q, 0.06, 0.3, { f: 500, q: 1 })));
          }
          was = m;
          v = damp(v, 0, 0.42, dt);
          if (Math.abs(v) < 0.02) v = 0;
          const z = o.ladder.z;
          o.ladder.put(z + v * dt);
          const q = end(o.ladder.z);
          if (q && Math.abs(v) > 0.1 && Math.sign(v) === q) {
            const hard = Math.abs(v);
            S_.clunk(P.pos, 1.1);
            E.shake = Math.max(E.shake, 0.07 * hard);
            if (from && q === -from && t0 >= 0) void arrive(t - t0);
            t0 = -1;
            from = q;
            v *= -0.12;
          }
          P.pos.copy(o.ladder.feet());
          P.yaw = a.yaw = o.ladder.yaw + clamp(v * 0.1, -0.35, 0.35);
          a.an.hipDrop = 0;
          roll?.vol(clamp(Math.abs(v) / 3) * 0.7, 0.05);
          roll?.rate(0.6 + Math.abs(v) * 0.22);
          if (done || (free2 > 0.1 && Math.abs(i.my) > 0.6)) res();
        }),
      );
    } finally {
      un();
      roll?.stop(0.1);
      P.blockU = block;
      P.frozen = P.lookOnly = false;
      P.dist = dist;
      if (P.a === a && !s.dead) {
        P.pos.copy(near(-2.85, 0.012, clamp(o.ladder.z, o.ladder.lim[1], o.ladder.lim[0])));
        if (!S.room.on) P.pos.copy(back);
      }
      ui.hint([]);
    }
  }
  let rides = 0;
  async function arrive(sec: number) {
    rides++;
    if (sec < best) {
      best = sec;
      const who = { june: 'J. M.', toby: 'T. M.', dez: 'D. T.' }[E.player.a?.id || ''] || 'Guest';
      o.chalk(who, sec);
      snd(o.ladder.p, 0.3, (d, t) => {
        for (let i = 0; i < 9; i++) A.nz(d, t + 0.2 + i * 0.11, 0.07, 0.4, { k: 'white', f: 3000 + (i % 3) * 500, q: 2 });
      });
      if (has('arvo')) await tell(s, 'arvo', `${sec.toFixed(1)}. That was my record. That was all I had.`);
      else
        await remark(s, {
          june: [['me', `${sec.toFixed(1)} seconds. Sorry, Arvo.`]],
          toby: [['toby', `${sec.toFixed(1)}! Write it down!`]],
          dez: [['dez', `${sec.toFixed(1)}. It’s all in the hips.`]],
        });
    } else if (rides === 1)
      await remark(s, {
        june: [['me', `${sec.toFixed(1)}. He did it in ${best.toFixed(1)}. In 1961.`]],
        toby: [['toby', `${sec.toFixed(1)}. Wait. Wait, I can do better.`]],
        dez: [['dez', `${sec.toFixed(1)}. You tap it. You don’t lean on it.`]],
      });
  }

  // ---- all of them
  s.side(
    pt.switch.clone().add(near(0, -0.35, 0.75).sub(near(0, 0, 0))),
    'Throw the switch',
    async () => {
      const on = !o.bulbs.on;
      o.bulbs.set(on);
      const it = s.w.inter.find((x) => x.id === 'hardware.bulbs');
      if (it) it.label = on ? 'Turn them all off' : 'Throw the switch';
      if (!on || said.has('bulbs')) return;
      said.add('bulbs');
      await s.wait(2.3);
      await remark(s, { june: [['me', 'Third row, fifth one. Dead.']], toby: [['toby', 'That one’s dead.']], dez: [['dez', 'Two dead. Top half.']] });
      await s.wait(1.6);
      await remark(s, {
        june: [['me', 'Never mind. It was thinking about it.']],
        toby: [['toby', 'No it’s not!']],
        dez: [['dez', 'One. One dead.']],
      });
    },
    { again: true, r: 1.2, id: 'hardware.bulbs' },
  );

  // ---- the counter
  let rung = 0;
  s.side(
    o.bell.p,
    'Ring the bell',
    async () => {
      o.bell.ring();
      rung++;
      await s.wait(0.8);
      if (has('arvo')) {
        const l = ['I’m right here.', 'Still here.', 'It says *once*.'];
        return void (await tell(s, 'arvo', l[Math.min(rung, l.length) - 1]));
      }
      if (rung === 2)
        await remark(s, {
          june: [['me', 'That was twice.']],
          toby: [
            ['toby', 'That one was an accident.'],
            ['june', 'It was not.'],
          ],
          dez: [['dez', 'You get one. Everybody knows you get one.']],
        });
      if (rung === 3 && has('toby') && E.player.a?.id !== 'toby') await tell(s, 'toby', 'Can I be the one who rings it next time?');
    },
    { again: true, r: 0.85, id: 'hardware.bell' },
  );
  s.side(
    o.till.p,
    'Ring up a sale',
    async () => {
      o.till.ring();
      await s.wait(0.75);
      await remark(s, {
        june: [['me', 'Ding.']],
        toby: [
          ['toby', '*Ding!*'],
          ['june', 'Inside ding, Toby.'],
        ],
        dez: [['dez', 'Ding. I put in for a new bell in March.']],
        wren: [['wren', '...Ding.']],
      });
    },
    { again: true, r: 0.85, id: 'hardware.till' },
  );
  s.side(
    o.keys.p,
    'Try the key machine',
    async () => {
      const n = o.keys.cut();
      await peek(s, { from: near(-1.75, 1.42, -8.0), look: o.keys.p.clone().add(new THREE.Vector3(0, -0.04, 0)), fov: 36, range: 0.6 }, async () => {
        await s.wait(2.1);
        if (n === 1)
          await remark(s, {
            june: [
              ['me', 'What’s it a key to?'],
              ['toby', 'We have to find the door now.'],
            ],
            toby: [['toby', 'It’s a key to something they haven’t built yet.']],
            dez: [['dez', 'Two thousandths off. It’ll open half a door.']],
          });
        else await s.wait(0.4);
      });
    },
    { again: true, r: 0.85, id: 'hardware.keys' },
  );
  s.side(
    o.tin,
    'Look in the coffee tin',
    async () => {
      A.sfx('pickup', { p: o.tin, v: 0.4, r: 1.4 });
      await hands(s, new Pile(FORGOTTEN, { w: 430, h: 430, leave: 'Put it back' }));
      await remark(s, {
        june: said.has('tin') ? [] : [['me', 'Four items on that list. He crossed out four.']],
        toby: [['toby', 'Teeth. *Teeth!*']],
        dez: [['dez', 'I left a clarinet in here once. It was gone in an hour. I miss him.']],
      });
      said.add('tin');
    },
    { again: true, r: 0.85, id: 'hardware.tin' },
  );
  let strokes = 0;
  if (when === 'mon')
    s.side(
      o.cat.p,
      'Pet Herring',
      async () => {
        strokes++;
        if (o.cat.stroke()) {
          await s.wait(1.6);
          await remark(s, {
            june: [['me', 'Fourteen pounds of not caring.']],
            toby: [
              ['toby', 'He’s running.'],
              ['june', 'He’s purring.'],
              ['toby', 'That’s what I said.'],
            ],
            dez: [['dez', 'One. That’s all you get. It’s on a card somewhere.']],
          });
        } else {
          S_.tick(o.cat.p, 0.6, 0.3);
          if (strokes === 2)
            await remark(s, { june: [['me', 'All right. One.']], toby: [['toby', 'He moved his ear at me.']], dez: [['dez', 'Told you.']] });
        }
      },
      { again: true, r: 0.9, id: 'hardware.cat' },
    );
  else
    s.side(
      near(-1.36, 1.2, -8.55),
      'Read the scales',
      async () => {
        await remark(
          s,
          when === 'wed'
            ? {
                june: [['me', 'He’s across at Peltier’s. This is just the hair.']],
                dez: [['dez', 'An ounce of cat. Without the cat.']],
                toby: [['toby', 'Where’s Herring?']],
              }
            : {
                toby: [['toby', 'He gained four ounces. Everybody gave everybody fish.']],
                june: [['me', 'He’s been celebrating.']],
                dez: [['dez', 'Fourteen six.']],
              },
        );
      },
      { r: 0.9, id: 'hardware.cat' },
    );

  // ---- Friday, and the paint behind it
  let lifted = 0;
  if (when !== 'sat')
    s.side(
      o.pumpkin.p,
      'Look under the blanket',
      async () => {
        if (has('kivela')) return void (await tell(s, 'kivela', lifted++ ? 'Friday.' : 'That isn’t for sale. That’s Friday.'));
        o.pumpkin.lift(true);
        await peek(
          s,
          {
            from: near(1.15, 1.32, -4.0),
            to: near(1.35, 1.2, -4.12),
            look: o.pumpkin.p.clone().add(near(-0.1, -0.12, 0.1).sub(near(0, 0, 0))),
            fov: 40,
            range: 0.9,
          },
          async () => {
            await s.wait(1.3);
            await remark(s, {
              june: [['me', 'She’s not even *here*.']],
              toby: [
                ['toby', 'It’s *huge*.'],
                ['toby', 'How did it see us?'],
              ],
              dez: [['dez', 'Two hundred pounds. She’s been turning it like a baby.']],
            });
          },
        );
        o.pumpkin.lift(false);
      },
      { again: true, r: 1.15, id: 'hardware.pumpkin' },
    );
  s.side(
    o.shaker.p,
    'Start the paint shaker',
    async () => {
      o.shaker.run(4.2);
      await s.wait(4.4);
      if (said.has('shaker')) return;
      said.add('shaker');
      await remark(s, {
        june: [['me', 'I can still feel my teeth.']],
        toby: [
          ['toby', 'I-i-i-i-t’s stopped.'],
          ['june', 'It stopped a while ago.'],
        ],
        dez: [['dez', 'Six hundred a minute. I timed it.']],
      });
    },
    { again: true, r: 1.05, id: 'hardware.shaker' },
  );
  s.side(
    o.chips,
    'Look at the paint chart',
    () =>
      peek(
        s,
        { from: near(3.1, 1.6, -2.42), to: near(3.25, 1.58, -2.42), look: near(4.23, 1.58, -2.42), fov: 46, range: 1.2, dof: 0, hold: 16 },
        async () => {
          await s.wait(1.6);
          await remark(s, {
            june: [['me', 'Mom and I got as far as “Older white.”']],
            toby: [
              ['toby', 'Which one’s ours?'],
              ['june', '“Kitchen, after.”'],
            ],
            dez: [
              ['dez', 'There’s a color called Aunt.'],
              ['dez', 'It’s her, though. It’s exactly her.'],
            ],
          });
        },
      ),
    { again: true, r: 1.1, id: 'hardware.chips' },
  );
  s.side(
    o.pail,
    'Lift the lid of the pail',
    async () => {
      if (has('kivela')) return void (await tell(s, 'kivela', 'Fish heads. Write that down.'));
      snd(o.pail, 0.4, (d, t) => (A.osc(d, t, 1300, 0.25, 0.2), A.osc(d, t, 2040, 0.16, 0.12)));
      await s.wait(0.6);
      await remark(s, { june: [['me', 'That is not fish heads.']], toby: [['toby', 'It smells like birthday cake.']], dez: [['dez', 'Chemistry.']] });
    },
    { r: 0.85, id: 'hardware.pail' },
  );

  // ---- the stove, and a game since April
  let mine = false;
  s.side(
    o.stove.board,
    'Make the move',
    async () => {
      mine = !mine;
      const p = o.stove.piece.position,
        to = mine ? o.stove.home.clone().add(near(0.05175, 0, -0.05175).sub(near(0, 0, 0))) : o.stove.home.clone(),
        a = p.clone();
      S_.tick(p, 0.8, 0.4);
      for (let k = 0; k < 1; k += 1 / 14) {
        await s.wait(1 / 40);
        p.lerpVectors(a, to, k);
        p.y += Math.sin(k * Math.PI) * 0.05;
      }
      p.copy(to);
      S_.tick(p, 0.6, 0.5);
      const it = s.w.inter.find((x) => x.id === 'hardware.board');
      if (it) it.label = mine ? 'Put it back' : 'Make the move';
      if (!mine || said.has('board')) return;
      said.add('board');
      await s.wait(0.5);
      if (has('arvo')) return void (await tell(s, 'arvo', 'I had a *plan* for that one.'));
      await remark(s, {
        june: [
          ['me', 'That’s all it needed.'],
          ['me', 'Six months.'],
        ],
        toby: [
          ['toby', 'King me.'],
          ['june', 'That’s not how it works.'],
        ],
        dez: [['dez', 'He’ll see it Thursday. He’ll think it was him.']],
      });
    },
    { again: true, r: 0.95, id: 'hardware.board' },
  );
  nearest(
    s,
    S,
    o.seats.slice(0, 3).map((q) => q.p.clone().setY(q.p.y + 0.75)),
    'Sit down',
    (i) => sitDown(s, o.seats[i]),
    { id: 'hardware.sit', r: 0.95 },
  );

  // ---- reading matter
  let read = 0;
  s.side(
    pt.order,
    'Read the order slip',
    () =>
      peek(s, { from: near(-0.3, 1.5, -8.18), look: pt.order, fov: 30, range: 0.6, dof: 0, hold: 7 }, async () => {
        await s.wait(1.4);
        if (!read++)
          await remark(s, {
            june: [['me', 'He wrote forty.']],
            toby: [['toby', 'That’s only one more zero.']],
            dez: [['dez', 'That’s not even a zero. That’s *coffee*.']],
          });
      }),
    { again: true, r: 0.8, id: 'hardware.order' },
  );
  s.side(
    pt.photo.clone().add(near(0, -0.4, 0.8).sub(near(0, 0, 0))),
    'Look at the photograph',
    () =>
      peek(s, { from: near(-3.15, 1.7, -10.1), look: near(-3.2, 1.78, -11.2), fov: 34, range: 0.8, dof: 0, hold: 7 }, async () => {
        await s.wait(1.4);
        await remark(s, {
          june: [['me', 'That’s the same drawers. They took them *full*.']],
          toby: [
            ['toby', 'That’s Arvo!'],
            ['june', 'That’s his dad. The one on the box is Arvo.'],
          ],
          dez: [['dez', 'Look how small he is. He’s standing on a box of nails.']],
        });
      }),
    { again: true, r: 1.1, id: 'hardware.photo' },
  );
  const sw = near(4.18, 1.2, -0.62);
  let on = true;
  s.side(
    sw,
    'Flip the light switch',
    () => {
      on = !on;
      A.sfx('switch', { p: sw });
      for (const k of ['drawers', 'paint', 'counter', 'back'] as const) o.lamps[k].on = on;
    },
    { again: true, r: 0.95, id: 'hardware.switch' },
  );
  for (const id of opt.skip || []) s.w.unuse(id);
}
/** what a drawer sounds like when it is full of these */
function rattle(p: THREE.Vector3, id: string) {
  if (['empty', 'dez', 'string', 'what', 'mouse', 'ball', 'springs'].includes(id)) {
    if (id === 'mouse') snd(p, 0.25, (d, t) => [0, 0.16, 0.24].forEach((q) => A.osc(d, t + 0.7 + q, 3600, 0.07, 0.3, { to: 4500, a: 0.01 })));
    return;
  }
  snd(p, 0.5, (d, t) => {
    const r = rng(id.length + 3),
      f = id === 'bells' ? 3100 : id === 'marbles' ? 1500 : id === 'pencils' || id === 'buttons' || id === 'candy' ? 900 : 2300;
    for (let i = 0; i < 16; i++) {
      const at = t + 0.12 + r() * 0.42;
      if (id === 'bells') A.bellAt(d, at, f * r.r(0.8, 1.4), 0.1, 0.9, false);
      else A.osc(d, at, f * r.r(0.8, 1.6), 0.03 + r() * 0.04, 0.08);
      A.nz(d, at, 0.02, 0.16, { f: f * r.r(0.9, 1.5), q: 3 });
    }
  });
}
/** two iron wheels on an iron rail, over the joints */
function rail(L: Float32Array, R: Float32Array, sr: number) {
  let a = 0,
    b = 0;
  const r = rng(61);
  for (let i = 0; i < L.length; i++) {
    const t = i / sr,
      j = (t % 0.25) * 60;
    a += ((r() * 2 - 1) * 0.9 - a) * 0.09;
    b += (a - b) * 0.3;
    const v =
      b * 1.6 +
      0.12 * Math.sin(t * 310 * TAU) * b +
      0.5 * Math.exp(-j) * Math.sin(t * 96 * TAU) +
      0.14 * Math.exp(-j * 0.7) * Math.sin(t * 1210 * TAU);
    L[i] = R[i] = v * 0.8;
  }
}

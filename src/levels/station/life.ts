// What you can touch at WMRW when nothing else is going on. Any scene may call `stationLife(s)` once the level is open.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { inspect } from '../../story/kit';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { flag, setFlag } from '../../play/state';
import { clamp, damp, PI, V } from '../../core/util';
import { doorUse, part, remarks, touch } from '../works/kit';
import * as Q from '../works/props';
import { DIVIDERS, type Board, type Mood } from './paper';
/** Somebody writes rule n (1 to 4) on the blackboard, in chalk, while they say it. Takes about as long as the sentence. */
export async function chalkRule(s: Dir, n: number, d = 2.6) {
  const b = s.w.obj.chalk as Board | undefined,
    p = s.w.obj.board as THREE.Vector3;
  if (!b || n < 1 || n > 4 || b.k[n - 1] >= 1) return;
  let k = s.skipping || s.fast ? 1 : 0,
    tick = 0;
  const put = (q: number) => {
      b.k[n - 1] = q;
      b.draw();
    },
    off = s.hook((dt) => {
      if (k >= 1) return;
      const q = Math.min(1, k + dt / d);
      if (Math.floor(q * 50) > Math.floor(k * 50)) put(q);
      k = q;
      if ((tick -= dt) > 0) return;
      tick = 0.09 + 0.12 * Math.abs(Math.sin(k * 37));
      A.sfx('chalk', { v: 0.35, p });
    });
  try {
    await s.until(() => k >= 1);
  } finally {
    off();
    put(1);
  }
}
const guests = (v: Mood) => [
  'The Ahlgrens, Escanaba. *So clean!*',
  'B. Ahlgren. It is NOT clean.',
  'The Lutheran Ladies. Nice mugs.',
  'Father Paul. Where is the washroom?',
  '**Outside, Father. B.**',
  'Toby Maki, 9. I pressed ONE button.',
  '**It was the wrong one. V.S.** (off the air Sept 14, 15 and 16)',
  ...(v === 'after' ? ['Toby Maki, 9. Can I press it again', 'W. Calloway, 12. It was no trouble.'] : []),
];
const SIGN: Record<string, string> = {
  june: 'June Maki. Here on business.',
  dez: 'Desmond Whitlock. Your clock is 40 seconds fast. You are welcome.',
  wren: 'W. Calloway. Thank you for having me. I liked the light.',
  vic: 'V. Sorensen. I live here.',
  toby: 'Toby Maki, 9. I did not press anything.',
  ada: 'A. Virtanen. This is a social call.',
  gil: 'Gil. I fixed the hinge. You are welcome.',
  fern: 'Fern. You have no pie.',
  ray: 'Ray Maki. Came for my daughter. Stayed for a record.',
};
/** Things to do here that never block a scene. Returns a function that puts them all away. doors false: leaves the doors alone. */
export function stationLife(s: Dir, o: { doors?: boolean } = {}) {
  const w = s.w,
    O = w.obj,
    v = O.v as Mood,
    { add, l: off, off: away } = touch(s),
    me = () => E.player.a?.id || 'june';
  // ---- the drinks machine. It has never once given anybody what they pressed
  {
    const want = ['grape', 'root beer', 'lime', 'orange'],
      cols = ['#c8602f', '#5a3a6a'],
      pop = cols.map((c) =>
        part(
          w,
          -3.26,
          0.17,
          1.36,
          (b) =>
            b
              .push()
              .rx(PI / 2)
              .t(0, -0.1, -0.03) && Q.bottles(b, 0, 0, 0, 1, [c]),
        ),
      ),
      talk = remarks(s, {
        june: ['Orange.', 'Orange *again*.', 'It only has orange.', 'Grape! ...Now it has grape.'],
        dez: [
          'Orange. Okay. Crossed wires.',
          'So root beer is orange.',
          'Everything is orange. That is a *system*.',
          "...Grape. I can't fix this one.",
        ],
        vic: ['Bert has the key. Bert says there is no key.', 'Orange. You get used to it.', "It's how I know I'm home."],
        wren: ['We had one at the store. That one *listened*.', "Orange is a color. What's the *flavor*?", 'I like that it decides.'],
        toby: ['Orange!', 'ORANGE!', "It's always orange. Dad says don't tell anybody.", 'GRAPE! IT CHANGED!'],
        '*': ['Orange.', 'And that one is orange too.', 'I see.'],
      });
    pop.forEach((g) => (g.visible = false));
    let n = 0;
    add(
      V(-3.25, 1.0, 1.55),
      () => 'Press ' + want[Math.min(n, 3)],
      async () => {
        A.sfx('button', { v: 0.6, p: V(-3.2, 0.9, 1.6) });
        pop.forEach((g) => (g.visible = false));
        await s.wait(0.7);
        A.sfx('thud', { v: 0.5, r: 1.6, p: V(-3.2, 0.3, 1.3) });
        A.sfx('glass', { v: 0.12, r: 1.4, p: V(-3.2, 0.3, 1.3) });
        pop[n >= 3 ? 1 : 0].visible = true;
        n = Math.min(3, n + 1);
        await s.wait(0.35);
        await talk();
      },
      { id: 'station vend', r: 1.2 },
    );
    if (v === 'final') off.pop()!();
  }
  // ---- the guest book
  {
    let read = false;
    const id = () => 'guestbook-' + me(),
      done = () => !!flag(id());
    add(
      O.guest,
      () => (read && !done() ? 'Sign the guest book' : 'Read the guest book'),
      async () => {
        if (read && !done()) {
          A.sfx('type', { v: 0.2 });
          setFlag(id());
          await s.doc({ kind: 'hand', title: 'Our guests', body: [...guests(v).slice(-2), SIGN[me()] || 'I was here.'] });
          return;
        }
        read = true;
        const signed = Object.keys(SIGN).filter((k) => flag('guestbook-' + k));
        await s.doc({ kind: 'hand', title: 'Our guests', body: [...guests(v), ...signed.map((k) => SIGN[k])] });
      },
      { id: 'station guests', r: 1.25 },
    );
  }
  // ---- postcards from people who should not be able to hear this station
  {
    const talk: Record<string, [string, string, any?][][]> = {
      june: [
        [
          ['june', "Tulsa. Somebody in Tulsa knows what Vic's voice sounds like."],
          ['june', "I've never been to *Green Bay*."],
        ],
        [['june', '"You are the only other light on." That is a *boat*.']],
      ],
      dez: [
        [
          ['dez', 'At night the signal goes up, hits the sky and comes down in Kansas.'],
          ['dez', 'It costs nothing. It just *does* that.'],
        ],
        [['dez', 'Norway. On a thousand watts. I need to sit down.']],
      ],
      wren: [
        [
          ['wren', 'They all wrote back.'],
          ['wren', 'You talk into the dark and somebody writes *back*.', { e: 'smile' }],
        ],
      ],
      vic: [
        [
          ['vic', "That one's from Norway. One song and one cough."],
          ['vic', 'It was a good cough.', { e: 'smirk' }],
        ],
        [['vic', 'Room 214 never signed. I still say good night to it.']],
      ],
    };
    let n = 0;
    add(
      O.cards,
      'Look at the postcards',
      async () => {
        const l = talk[me()];
        if (l) await inspect(s, O.cards, l[Math.min(n++, l.length - 1)], { d: 0.95, h: 0.06, ang: 0.1, fov: 38 });
        else
          await s.doc({
            kind: 'hand',
            title: 'Heard you',
            body: [
              'Thunder Bay, Ontario. Clear as a bell for nine minutes.',
              'Tulsa, Oklahoma. *Where is Marrow?*',
              'Trondheim, Norway. One song and one cough. Many thanks.',
            ],
          });
      },
      { id: 'station cards', r: 1.35 },
    );
  }
  // ---- the log, and what lies under the log
  if (v !== 'final') {
    let n = 0;
    const late = v === 'sat' || v === 'after';
    add(
      O.log,
      () => (n % 2 ? 'Look under the log' : 'Read the log'),
      async () => {
        if (!(n++ % 2))
          await s.doc({
            kind: 'typed',
            title: 'WMRW Program Log',
            date: 'midnight to six',
            body: [
              '12:00 On. V.S.',
              '12:31 Line 1. Lou. Bread.',
              '1:00 Weather. It is dark.',
              '1:12 Dead air, 20 seconds. *(on purpose)*',
              '1:40 CB. Windrow. Road dry.',
              '2:15 Line 2. The nurse. *We did not talk. It was nice.*',
              '2:40 Side B, all of it.',
            ],
          });
        else {
          await s.doc({
            kind: 'hand',
            title: 'Birch Harbor State College',
            date: 'Mail by November 1',
            body: late
              ? [
                  'What do you want to study? **Radio.** Work experience? **Nights.**',
                  '*Tell us about somebody who has made you who you are.*',
                  'There was a woman who called every Thursday. I never asked what for. I would now.',
                ]
              : [
                  'What do you want to study? **Radio.** Work experience? **Nights.**',
                  '*Tell us about somebody who has made you who you are.*',
                  '~~My~~ ~~Nobody has~~',
                ],
          });
          await remarks(s, {
            vic: ["It's a *coaster*."],
            june: [late ? "She's *finishing* it." : 'She started it twice.'],
            dez: ['"Work experience: nights." That is really good, actually.'],
            wren: ['There is so much room left on it.'],
          })();
        }
      },
      { id: 'station log', r: 1.2 },
    );
  }
  // ---- side A
  {
    const t = O.tt[1],
      p = t.position as THREE.Vector3;
    let song: any = null;
    const stop = () => {
      t.on = false;
      song?.stop(0.25);
      song = null;
    };
    w.disposables.push({ dispose: stop });
    off.push(stop);
    if (v !== 'final')
      add(
        p.clone().setY(1.0),
        () => (t.on ? 'Lift the needle' : 'Put the needle down'),
        async () => {
          if (t.on) {
            A.sfx('static', { v: 0.08, p });
            return stop();
          }
          t.on = true;
          A.sfx('switch', { v: 0.4, p });
          await s.wait(1.3);
          A.sfx('static', { v: 0.12, p });
          song = A.song('harbor', { p: V(-1.42, 1.2, 3.9), v: 0.6, small: true, end: stop });
          await remarks(s, {
            vic: ['Harju and the Pelicans. Side two, track one.', 'Bert says I wore out the first copy.'],
            june: ["Dad's got this one. Dad's got it on *eight-track*."],
            wren: ['He sings about the pier, but he means a *girl*.'],
          })();
        },
        { id: 'station needle', r: 1.2 },
      );
  }
  // ---- the transmitter, and a lamp that is not plugged in to anything
  {
    const talk = remarks(s, {
      june: ['It goes brighter when she talks.', "It's *beautiful*. Why is it in the back?"],
      dez: ['That is one enormous *tube*. My dad would cry.', 'All of her goes through that. And then it goes to Tulsa.'],
      wren: ["It's humming a note. It's *nearly* a nice note."],
      vic: ["Say hi. It's older than both of us.", "When it's quiet I come and sit with it. Don't tell Bert."],
      '*': ['Well, look at that.'],
    });
    const tube = O.spare,
      home = tube.position.clone() as THREE.Vector3;
    let who: any = null;
    const put = () => {
        if (!who) return;
        who.drop('R');
        who.an.carry = '';
        who = null;
        tube.held = false;
        tube.scale.setScalar(1);
        tube.rotation.set(0, 0, 0);
        tube.position.copy(home);
        w.scene.add(tube);
      },
      ask = () => O.gear.v > 0.5;
    off.push(put);
    add(
      O.valveAt.clone().add(V(0.15, -0.1, 1.15)),
      'Look at the big valve',
      async () => {
        if (!ask()) return s.say(me(), "It's stone cold.");
        A.sfx('hum5', { v: 0.1, p: O.valveAt });
        const l = V(0.24, 1.3, -3.7);
        await s.cut(async () => {
          s.shot({ from: [0.62, 1.5, -1.95], to: [0.5, 1.46, -2.25], look: l, fov: 34, dur: 8, dof: 0.9, range: 1.1 });
          await talk();
          await s.wait(0.3);
        });
      },
      { id: 'station valve', r: 1.25 },
    );
    add(
      V(1.3, 0.85, -3.95),
      () => (who ? 'Put the tube back' : 'Take the spare tube'),
      async () => {
        const a = E.player.a;
        if (who) {
          put();
          A.sfx('glass', { v: 0.12, r: 1.6 });
          return;
        }
        if (!a) return;
        who = a;
        a.drop('R');
        tube.held = true;
        a.B.bones.haR.add(tube);
        a.held.R = tube;
        a.an.carry = 'lantern';
        tube.position.set(0, -0.09, 0.03);
        tube.rotation.set(1.45, 0, 0);
        tube.translateY(-0.42);
        A.sfx('pickup', { v: 0.4 });
        A.sfx('lampon', { v: 0.3, p: O.valveAt });
        await s.wait(0.5);
        if (ask())
          await remarks(s, {
            june: ["It's not plugged in. It's not plugged in to *anything*."],
            dez: ["It's the field. The whole room is full of radio. The tube just *notices*."],
            wren: ["It wakes up when there's music about. I know the *feeling*."],
            vic: ['I read by that one when Bert forgets the electric bill.'],
            toby: ['*LASER.*'],
          })();
      },
      { id: 'station tube', r: 1.15 },
    );
    const l = w.light(0, 1, 0, '#cfc0ff', 3.2, 3.4, { tag: 'spare' }),
      q = new THREE.Vector3();
    l.on = false;
    s.hook((dt) => {
      l.on = !!who;
      if (!who) return;
      tube.getWorldPosition(q);
      l.p.set(q.x, q.y + 0.4, q.z);
      l.i = 3.2 * tube.k;
      const far = Math.hypot(q.x - 0.24, q.z + 3.7);
      tube.near = damp(tube.near ?? 1, clamp(1.25 - far / 6.5), 5, dt);
    });
  }
  // ---- behind the polka
  if (v !== 'final')
    add(
      O.bag,
      'Look behind the polka',
      () =>
        inspect(
          s,
          V(-6.12, 0.35, -3.7),
          ({
            vic: [
              ['vic', "That's storage."],
              ['vic', "...It's *warm* storage.", { e: 'smirk' }],
            ],
            june: [
              ['june', 'A pillow. An alarm clock. *Socks*.'],
              ['june', "She doesn't work here. She *lives* here."],
            ],
            dez: [
              ['dez', 'The alarm is set for ten to twelve.'],
              ['dez', '...At *night*.'],
            ],
            wren: [['wren', "It's a good place. You can hear the whole house from here."]],
            toby: [['toby', 'Can I have one of these? At home? Behind something?']],
          }[me()] as any) || [[me(), 'Somebody *sleeps* here.']],
          { d: 1.75, h: 1.0, ang: 0.05, fov: 44 },
        ),
      { id: 'station bag', r: 1.5 },
    );
  // ---- her system
  {
    const talk: Record<string, [string, string][]> = {
      june: [
        ['june', '"Driving." "Driving, snow."'],
        ['june', '"Mom" is six records. She put "No" right next to it.'],
      ],
      dez: [
        ['dez', "It's not by name. It's not by year. It's by..."],
        ['dez', "It's by what they're *for*."],
      ],
      wren: [
        ['wren', 'There is one that says "Thursdays."'],
        ['wren', "There's only one record in it."],
      ],
      vic: [
        ['vic', 'Alphabetical is for people who know what they want.'],
        ['vic', 'And nobody touches "Thursdays."'],
      ],
      '*': [],
    };
    add(
      O.shelf,
      "Read Vic's dividers",
      async () => {
        const l = talk[me()];
        if (!l) return s.doc({ kind: 'hand', title: 'V.S., four hundred records', body: [DIVIDERS.join('. ') + '.'] });
        await s.cut(async () => {
          s.shot({ from: [-3.42, 1.42, -3.3], to: [-2.75, 0.72, -3.42], look: [-3.1, 0.95, -4.3], fov: 38, dur: 8, dof: 0.6, range: 1.2 });
          for (const [i, t] of l) await s.say(i, t);
          await s.wait(0.3);
        });
      },
      { id: 'station dividers', r: 1.4 },
    );
  }
  // ---- the washroom
  add(
    O.wash,
    'Knock',
    async () => {
      A.sfx('knock', { v: 0.5, p: O.wash });
      await s.wait(1);
      if (v === 'final') return s.say(me(), 'Nobody. *Good.*');
      await remarks(s, { vic: ['The handle comes off. You learn to sing.'], '*': ['"If the handle comes off, sing. Somebody will come. Bert."'] })();
    },
    { id: 'station wash', r: 1.1 },
  );
  if (o.doors !== false)
    for (const k of ['studio', 'live', 'lib', 'rack'] as const)
      off.push(doorUse(s, O.doors[k], { id: 'station door ' + k, k: k === 'live' ? 2.97 : 1.52 }));
  return away;
}

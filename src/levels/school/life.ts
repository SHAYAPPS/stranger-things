// What you can do in the school and never have to. Any scene that plays here calls schoolLife(s) once.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { PI } from '../../core/util';
import type { Actor } from '../../actors/actor';
import type { Dir } from '../../story/director';
import type { Kids } from './kids';
import type { Strip } from './six';
type Who = 'dez' | 'june' | 'toby' | 'wren';
type Lines = Partial<Record<Who, (string | null)[]>>;
/** the names of everything here, for `not` */
export type SchoolThing =
  'fountain' | 'tall' | 'locker' | 'percy' | 'mittens' | 'globe' | 'moth' | 'gordon' | 'leaves' | 'mimeo' | 'microphone' | 'bell';
/** the grown-ups at their places. A scene that wants somebody elsewhere moves them, or leaves them out */
export function schoolStaff(s: Dir, o: { not?: string[] } = {}) {
  const mon = s.w.obj.day === 'mon',
    r: Record<string, Actor> = {},
    put = (id: string, mark: string, e?: any) => {
      if (o.not?.includes(id)) return;
      const a = (r[id] = s.actor(id, mark));
      if (e) a.expr(e);
      return a;
    };
  put('lund', mon ? 'four-front' : 'four-teacher', mon ? 'happy' : 'worried');
  put('tervo', mon ? 'six-teacher' : 'six-back');
  put('ollila', 'secretary')?.busy('write');
  put('uusitalo', 'janitor')?.busy('sweep');
  return r;
}
export function schoolLife(
  s: Dir,
  o: {
    /** leave these out, because the scene uses them itself */ not?: SchoolThing[];
    /** the button in the office rings the bell for the whole school */ bell?: boolean;
  } = {},
) {
  const w = s.w,
    q = w.obj,
    kids = q.kids as Kids,
    strip = q.strip as Strip | undefined,
    mon = q.day === 'mon',
    off: (() => void)[] = [],
    who = () => (E.player.a?.id || '') as Who,
    /** what the one who is played says the n-th time. After the last line: nothing */
    say = async (l: Lines, n = 0) => {
      const t = l[who()]?.[n];
      if (t) await s.say(who(), t);
    },
    child = (id: string, t: string) => (kids.get(id) ? s.say(id, t) : Promise.resolve()),
    add = (n: SchoolThing, at: number[], label: string, f: (k: number) => Promise<void> | void, times = 1, e: { r?: number; hold?: number } = {}) => {
      if (o.not?.includes(n)) return;
      let k = 0;
      const stop = s.side(
        at,
        label,
        async () => {
          await f(k++);
          if (k >= times) stop();
        },
        { again: times > 1, id: 'school.' + n, ...e },
      );
      off.push(stop);
    },
    turn = (yaw: number) => E.player.a?.face(yaw);
  // ---- the corridor
  add(
    'fountain',
    [-7.75, 0.95, -2.95],
    'Have a drink',
    async (n) => {
      turn(PI);
      A.sfx('switch', { v: 0.5 });
      A.sfx('bubble', { v: 0.5 });
      q.fountain.run(true, [0, 0, 0.62, 1][n]);
      await s.wait(1.5);
      await say(
        {
          dez: [
            'Eleven parts water, one part nickel.',
            'Less nickel than last week.',
            "...It's leaning.",
            'This whole school leans. Not usually *toward* something.',
          ],
          june: ['It tastes like a nickel. It always tastes like a nickel.', null, "...It's leaning.", null],
          toby: ['With a thumb on it you can reach Dale Ekola.', null, "That's not me doing that.", null],
          wren: ['It comes *up*? By itself?', 'Our pump never offered.', "...It's leaning.", null],
        },
        n,
      );
      q.fountain.run(false);
      await s.wait(0.4);
      if (n > 1) A.sfx('drip');
    },
    4,
  );
  add('tall', [0.3, 1.1, -3.3], 'Stand up straight', async () => {
    const a = E.player.a!;
    a.face(0);
    a.lookAt(new THREE.Vector3(a.pos.x, 2.4, a.pos.z + 2));
    await s.wait(1.2);
    a.lookAt(null);
    await say({
      dez: ['One inch. Every September it is one inch.'],
      june: ['I was tall enough in fourth grade. Then somebody moved the chain.'],
      toby: ["I'm not short. It's just very far up."],
      wren: ["What's up there? ...More sums, I expect."],
    });
  });
  add('locker', [-10.75, 0.95, -2.85], 'Try number 36', async () => {
    turn(PI);
    await s.wait(0.35);
    A.sfx('switch');
    q.lockers[36].open(1.9);
    A.sfx('creak', { v: 0.7 });
    await s.wait(1.5);
    await say({
      dez: ['Twenty-five years. And nobody pulled.'],
      june: ['My dad is class of 1961. He told me it was *welded*.'],
      toby: ["There's an apple. ...It's a very old apple."],
      wren: ['Somebody waited for somebody. That was kind.'],
    });
  });
  add(
    'percy',
    [-4, 1.15, -2.95],
    'Say good morning to Percy',
    async (n) => {
      turn(PI);
      await say({ dez: ['Good morning, Percy.'], june: ['Morning, Percy.'], toby: ['Hi, Percy.'], wren: ['Good morning. ...Is he ill?'] }, n);
      await s.wait(0.6);
      q.percy.quill();
      await s.wait(0.38);
      A.sfx('switch', { v: 0.35 });
      await s.wait(0.9);
      await say(
        {
          dez: ['...Sorry.', null, 'He started with thirty thousand. He can afford it.'],
          june: ["That wasn't me.", null, 'I only *looked* at him.'],
          toby: ['He does that when he likes you.', null, null],
          wren: ['There was one in our woodpile. He had more of them.', null, null],
        },
        n,
      );
    },
    6,
  );
  add(
    'mittens',
    [5.18, 0.45, -2.8],
    'Look for a pair',
    async (n) => {
      turn(PI);
      A.sfx('paper', { v: 0.6 });
      await s.wait(0.5);
      A.sfx('paper', { v: 0.4 });
      await s.wait(0.6);
      await say(
        {
          dez: ['Thirteen left hands.', "Fourteen. I don't know how that is possible."],
          june: ['This one is mine. From *kindergarten*.', null],
          toby: ['Found it! ...No.', 'Found it! ...No.'],
          wren: ["We'd have unpicked these and made a jersey.", null],
        },
        n,
      );
    },
    2,
    { r: 1.4 },
  );
  // ---- the sixth grade
  add(
    'globe',
    [q.globe.at.x, 0.98, 0.85],
    'Spin the globe',
    async (n) => {
      turn(PI);
      q.globe.spin(8 + n * 4);
      A.sfx('ring', { v: 0.12 });
      await say(
        {
          dez: ["Somebody has drawn Marrow on it. It's bigger than Ohio.", null, null],
          june: ['I did that in third grade. I stand by it.', null, null],
          toby: ['I put the stop light on.', null, null],
          wren: ["They've put us on. We were never on anything.", null, null],
        },
        n,
      );
      await s.until(() => !q.globe.turning);
      await say(
        {
          dez: [null, 'It stopped on Marrow again.', 'Three out of three. It is the ink. It has to be the ink.'],
          june: [null, 'Ha. Marrow.', 'Marrow *again*.'],
          toby: [null, 'It likes us best.', null],
          wren: [null, "It's a small world, then.", null],
        },
        n,
      );
    },
    3,
  );
  if (strip)
    add('moth', [-12.7, 1.2, 4.1], 'Put your hands in the light', async () => {
      const a = E.player.a!,
        six = kids.in('six').filter((k) => !k.out),
        x = Math.abs(-11.86 - a.pos.x) > 0.3 && a.pos.x < -12 ? -11.86 - a.pos.x : 0.84,
        /* two hands, wherever he stands beside the beam */ put = (t: number) => {
          a.an.reach.L = strip.inBeam(-0.16 + 0.1 * Math.sin(t * 7), 0.05 + 0.1 * Math.cos(t * 7), x);
          a.an.reach.R = strip.inBeam(0.16 - 0.1 * Math.sin(t * 7), 0.05 + 0.1 * Math.cos(t * 7), x);
        };
      if (!strip.lit) return;
      a.face(-PI / 2);
      let t = 0;
      const stop = s.hook((dt: number) => put((t += dt)));
      strip.moth.set('hands');
      a.lookAt(strip.at);
      await s.wait(0.9);
      for (const k of six) {
        k.a.lookAt(strip.at);
        k.a.expr('happy');
        k.t = 5;
      }
      await s.wait(2.6);
      stop();
      a.an.reach = {};
      strip.moth.set('alone');
      a.lookAt(null);
      A.sfx('moth', { v: 0.5 });
      await s.wait(1.2);
      for (const k of six) k.a.expr('neutral');
      a.lookAt(strip.at);
      await s.wait(1.9);
      a.lookAt(null);
      await child('k-jason', "How'd you do the last part?");
    });
  // ---- the fourth grade
  add('gordon', [1.72, 0.85, 0.5], 'Feed Gordon', async () => {
    turn(PI);
    A.sfx('paper', { v: 0.4 });
    q.gordon.do('eat');
    if (!mon) await child('k-missy', 'Nine. Toby gives him nine.');
    else await say({ toby: ['Nine. I counted.'] });
    await s.wait(1.4);
    if (!mon) {
      await child('k-missy', 'You have to write it down. He checks.');
      A.sfx('type', { v: 0.4 });
      q.fed();
      await s.wait(0.8);
    }
    q.gordon.do('look');
    await say({ dez: ["He's looking at me."], wren: ['Is it a very small dog?'] });
  });
  if (!mon)
    add('leaves', [0.7, 1.25, 7.7], 'Look out between the leaves', async () => {
      await s.cut(async () => {
        s.shot({
          from: [1.0, 1.22, 7.45],
          to: [0.85, 1.24, 7.62],
          look: [0.2, 1.05, 8.3],
          lookTo: [-3, -0.6, 40],
          fov: 40,
          fovTo: 21,
          dur: 6.5,
          dof: 0.5,
          range: 30,
        });
        await s.wait(4.6);
        await child('k-becky', "The leaves are so we don't look.");
        await s.wait(0.7);
        await child('k-becky', 'We look anyway.');
        await s.wait(0.5);
      });
    });
  // ---- the office
  add(
    'mimeo',
    [11.1, 1.0, -8.35],
    'Turn the crank',
    async (n) => {
      turn(PI / 2);
      A.sfx('crank', { v: 0.7 });
      q.office.mimeo.crank();
      await s.wait(1.3);
      if (n)
        return say(
          {
            dez: [null, 'It smells like a spelling test.'],
            june: [null, 'It smells like a pop quiz.'],
            wren: [null, 'It smells of violets. *Purple* ones.'],
          },
          n,
        );
      await s.doc({
        kind: 'typed',
        title: mon ? 'TO ALL PARENTS' : 'TO THE PARENTS OF GRADES 1 TO 6',
        date: mon ? 'Monday, October 27' : 'Tuesday, October 21',
        body: mon
          ? [
              'Thank you for the casseroles.',
              'The office now has eleven clean dishes and no idea whose they are. One has a blue rim. One says PELTO on the bottom in nail polish.',
              'Please come and get them. Mr. Ranta has started to use one for his mail.',
              'M. Ollila, office',
            ]
          : [
              'No child walks home alone this week.',
              'If your child has questions, say what you know. If your child has no questions, please ask what the question is that he does not have.',
              'Cookies are on Thursday, as planned.',
              'A. Ranta, Principal',
              '(Typed by M. Ollila, who thinks the cookies should be today.)',
            ],
      });
    },
    2,
  );
  add('microphone', [7.95, 0.95, -7.6], 'Press the red button', async () => {
    const a = E.player.a!,
      M = s.get('ollila');
    turn(-PI / 2);
    A.sfx('button');
    await s.wait(0.3);
    A.sfx('static', { v: 0.25 });
    await say({ dez: ['Testing.'], june: ['Um.'], toby: ['Attention. This is Toby. I am back.'], wren: ['Hello, everybody.'] });
    /* every speaker in the building says it again, a little later */
    await s.wait(0.25);
    for (const k of kids.all) if (!k.way) k.a.lookAt(new THREE.Vector3(k.a.pos.x, 2.6, k.a.pos.z - 1.5));
    await s.wait(0.5);
    if (M) {
      M.lookAt(a);
      const n = ({ dez: 'Desmond.', june: 'June.', toby: 'Yes, honey. We know.', wren: 'Hello, Wren.' } as Record<string, string>)[who()];
      if (n) await s.say('ollila', n);
      await say({ dez: ["Yes, ma'am."], june: ['Sorry.'] });
      M.lookAt(null);
    }
  });
  if (o.bell)
    add(
      'bell',
      [6.6, 1.3, -8.85],
      'Press the bell button',
      async () => {
        turn(PI);
        A.sfx('button');
        await s.wait(0.2);
        kids.bell();
        if (s.get('ollila')) await say({ dez: ['It is nine fourteen. The bell is at nine *fifteen*.'] });
        await s.wait(4);
      },
      99,
    );
  return () => off.splice(0).forEach((f) => f());
}

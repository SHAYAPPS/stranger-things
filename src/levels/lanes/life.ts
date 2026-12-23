// What there is to do at Marrow Lanes besides sitting down. Dot answers when she is there; Kyle always is, somewhere behind the pins.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { canvas, clamp, PI, rng, V } from '../../core/util';
import { SONGS } from '../../core/songs';
import { pick } from '../../play/talk';
import { flag, has, setFlag } from '../../play/state';
import { here, look, ME, say, snd, type Line } from '../whitlock/look';
import { tok } from './bowl';
import { HW } from './hall';
import { FOUL, PIT } from './oil';
import { RECORDS } from './prints';
import { rollSome } from './turn';
import { animal, LIGHT, type Beast } from './shadows';
import './people';
/** what each of them has to say about it. Whoever is not in the list does not get the offer */
type By = Partial<Record<string, Line[]>>;
const N = PI / 2;
/** the jukebox: `play`, `pull` the plug, `plug` it in again. A scene can use it without the rest of this file */
export function jukebox(s: Dir) {
  const J = s.w.obj.juke;
  if (J.play) return J as Juke;
  let now: ReturnType<typeof A.song> | null = null;
  const stop = (k: number) => {
    now?.stop(k);
    now = null;
  };
  J.play = (id = 'harbor', v = 0.5) => {
    stop(0.2);
    if (!J.l.on) return;
    A.sfx('switch', { p: J.p, v: 0.4 });
    /* the arm takes its time */
    s.bg(
      (async () => {
        await s.wait(0.9);
        if (J.l.on && A.c) now = A.song(SONGS[id] ? id : 'harbor', { p: J.p, v, medium: 'jukebox' } as any) as any;
      })(),
    );
  };
  J.pull = () => {
    if (!J.l.on) return 0;
    A.sfx('unplug', { p: J.plug, v: 0.8 });
    J.cord(false);
    /* a motor running down, and a song with it */
    const secs = now?.unplug(1.8) ?? 0;
    now = null;
    return secs;
  };
  J.plugIn = () => {
    A.sfx('plug', { p: J.plug, v: 0.6 });
    J.cord(true);
  };
  /** the song that is on, if there is one */
  J.now = () => now;
  return J as Juke;
}
/**
 * Somebody goes down on one knee beside the jukebox and pulls the plug (or puts it back). Resolves when it has happened, with the seconds the
 * song still takes to die; they stay down there, hand on the socket, until `up()` is called
 */
export async function plugBy(s: Dir, a: Actor, out = true) {
  const J = jukebox(s),
    m = s.w.at('plug'),
    T = J.plug.clone().add(V(0.01, 0.03, -0.085));
  if (Math.hypot(a.pos.x - m.x, a.pos.z - m.z) > 0.3) await s.walk(a, 'plug', 1.3);
  a.put(m.x, m.y, m.z, s.yawOf('plug'));
  a.an.mode = 'kneel';
  a.lookAt(J.plug);
  await s.wait(0.5);
  a.an.reach = { L: T };
  await s.wait(0.45);
  const secs = out ? J.pull() : (J.plugIn(), 0);
  if (out) T.add(V(0.06, -0.2, -0.05));
  return {
    secs,
    up: async () => {
      a.an.reach = {};
      a.lookAt(null);
      a.an.mode = 'loco';
      await s.wait(0.45);
    },
  };
}
interface Juke {
  p: THREE.Vector3;
  plug: THREE.Vector3;
  l: { on: boolean };
  play(id?: string, v?: number): void;
  /** how many seconds the song takes to die, 0 if there was none */
  pull(): number;
  plugIn(): void;
  now(): unknown;
}
export function lanesLife(s: Dir, o: { music?: boolean } = {}) {
  const w = s.w,
    O = w.obj,
    me = ME(),
    day = O.wall.on < 0.5,
    dot = () => here(s, 'dot', 14),
    J = jukebox(s),
    r = rng(1958);
  /** Dot says something, if she is there to say it */
  const D = async (t: string, h?: any) => {
    if (dot()) await s.say('dot', t, h || {});
  };
  const K = (t: string, h?: any) => s.say('kyle', t, h || {});
  /** lines for whoever is looking. Dot's are left out when she is not there */
  const run = (by: By) =>
    say(
      s,
      (by[me] || []).filter(([i]) => i !== 'dot' || dot()),
    );
  /** a close look at something that hangs or stands there */
  const see = (at: THREE.Vector3, label: string, yaw: number, d: number, by: By, h: { r?: number; fov?: number; x?: number; h?: number } = {}) => {
    if (!by[me]) return;
    s.side(at, label, () => look(s, at, yaw, { d, fov: h.fov, x: h.x, h: h.h }, () => run(by)), { r: h.r ?? 1.4 });
  };
  if (o.music) J.play('harbor', 0.4);
  // ---------------------------------------------------------------- the jukebox
  let wired = true,
    plays = 0;
  const said = new Set<string>();
  const box = () => {
    const off: (() => void)[] = [];
    if (wired) {
      off.push(
        s.side(
          O.juke.p,
          'Choose a song',
          async () => {
            /* three at a time, or one would stand here all night */
            const all = RECORDS.filter(([id], i) => id === 'harbor' || (id && SONGS[id]) || i === 8),
              three = Array.from({ length: Math.min(3, all.length) }, (_, i) => all[(plays * 3 + i) % all.length]);
            plays++;
            const i = await pick(
                s,
                three.map(([, a]) =>
                  a.startsWith('SHUT')
                    ? 'Shut the Door, You’re Letting the Löyly Out'
                    : a.replace(/\w[\w'’]*/g, (q) => q[0] + q.slice(1).toLowerCase()),
                ),
                { ask: 'Three for a quarter' },
              ),
              [id, name] = three[i];
            J.play(id || 'harbor');
            await s.wait(1.4);
            const k = !id ? 'birthday' : id === 'harbor' && name.includes('(') ? 'same' : id;
            if (said.has(k)) return;
            said.add(k);
            await D(
              {
                birthday: "That's not till March. Everybody presses it anyway.",
                same: "It's the same record, hon. He only ever sang it the one way.",
                harbor: "That's been in there since 1959. It's mostly wood by now.",
                pie: "That's my grandson's. I leave it in so he'll come by and hear it.",
                smelt: 'Watch the shoe counter. Swede dances to this one. He thinks I look away.',
                corner: "My mother's favorite. Six children. She never once got the corner piece.",
                loyly: "It's all about a door. There's a second verse. It's also about the door.",
                blast: 'My grandson again. I turn my hearing aid down. I turn it *up* for the end.',
              }[k] || '',
            );
          },
          { r: 1.5, again: true, id: 'juke song' },
        ),
        s.side(
          O.juke.plug,
          'Pull the plug',
          async () => {
            E.player.a?.do('low');
            const on = !!J.now();
            J.pull();
            wired = false;
            off.forEach((f) => f());
            await s.wait(1.5);
            box();
            if (on && !said.has('pull')) {
              said.add('pull');
              await D("That's an hour of sulking, that is.");
            }
          },
          { r: 1.15, id: 'juke plug' },
        ),
      );
    } else
      off.push(
        s.side(
          O.juke.plug,
          'Put the plug back',
          async () => {
            E.player.a?.do('low');
            J.plugIn();
            wired = true;
            await s.wait(0.4);
            off.forEach((f) => f());
            box();
          },
          { r: 1.15, id: 'juke plug' },
        ),
      );
  };
  box();
  // ---------------------------------------------------------------- the shoe counter
  let rings = 0;
  s.side(
    O.bell,
    'Ring the bell',
    async () => {
      E.player.a?.do('reach');
      snd(
        O.bell,
        (g, t) => [1760, 3650, 5480, 7900].forEach((f, i) => A.osc(g as any, t, f, 1.5 / (1 + i * 0.6), 0.2 / (1 + i * 1.4), { a: 0.001 })),
        { v: 0.7, rev: 0.35 },
      );
      await s.wait(0.5);
      await D(["I'm standing right here.", 'Still here.', "One ring's a question. Two's an opinion. That was three."][Math.min(rings++, 2)]);
      if (rings === 4) await K('Is that for *me*?');
    },
    { r: 1.4, again: true, id: 'lanes bell' },
  );
  s.side(
    O.spray,
    'One squirt',
    async () => {
      E.player.a?.do('reach');
      snd(O.spray, (g, t) => A.nz(g as any, t, 0.5, 0.4, { ty: 'highpass', f: 3200, a: 0.02 }), { v: 0.5 });
      await s.wait(0.6);
      await run({
        june: [['june', 'It smells like a pine tree that gave up.']],
        dez: [
          ['dez', "It says 'Fresh as Tuesday.'"],
          ['dot', "It's Tuesday in there. It's been Tuesday for years."],
        ],
        toby: [
          ['toby', 'I did my hair.'],
          ['dot', 'Well, now your hair can bowl.'],
        ],
        ada: [['ada', 'Assault with a deodorant. I could write that up.']],
        wren: [['wren', "It's *rain*. No. It's rain that's never been outside."]],
        vic: [['vic', "That's my perfume. Don't tell anybody."]],
        ray: [['ray', "Two years I've had that smell in my truck."]],
      });
    },
    { r: 1.4, id: 'lanes spray' },
  );
  see(O.halvorsen, 'Read the card in the pigeonhole', PI, 0.85, {
    june: [
      ['june', 'Somebody left without their shoes?'],
      ['dot', "He went home in mine. 1962. I've got his."],
      ['june', "And you're waiting for him to bring them back."],
      ['dot', "He's waiting for me to *ask*."],
    ],
    dez: [
      ['dez', 'Twenty-four years. At fifty cents a night...'],
      ['dot', "I don't want the money, hon. I want him to walk in here in those shoes."],
    ],
    toby: [
      ['toby', 'Is he still wearing them?'],
      ['dot', 'His wife says every day.'],
    ],
    ada: [
      ['dot', 'You could arrest him.'],
      ['ada', "He's in Florida."],
      ['dot', 'In my shoes, Ada. On a *beach*.'],
    ],
    wren: [['wren', 'Mr. Halvorsen has the post office. He puts everything in the wrong hole.']],
    vic: [['vic', "Twenty-four years over a pair of shoes. That's a marriage."]],
    ray: [['ray', "I'd have mailed them."]],
  });
  /* the telephone is somebody else's business (`w.obj.phone`). The sand glass next to it is Kyle's */
  see(O.timer, 'Look at the egg timer', N, 0.55, {
    june: [
      ['june', 'Is that for eggs, or for Kyle?'],
      ['dot', "He's got a girl in Birch Harbor. He's got three minutes."],
    ],
    dez: [
      ['dez', "This runs two minutes forty. I've been counting."],
      ['dot', "Don't you tell him."],
    ],
    toby: [
      ['toby', 'Is he *done* when it runs out?'],
      ['dot', 'Soft-boiled, hon.'],
    ],
    ada: [
      ['ada', 'And that works?'],
      ['dot', "He turns it over when he thinks I'm not looking. I'm always looking."],
    ],
    wren: [['wren', "We have one of those! It's for eggs. Da forgets to look."]],
    vic: [['vic', "Three minutes. That's one record, or one good fight."]],
    ray: [['ray', 'Linnea hung one by ours. For me, she said. It was never me.']],
  });
  see(O.trophy, 'Read the trophy', PI + 0.25, 0.6, {
    june: [
      ['june', 'Eighteen ninety-seven.'],
      ['dot', 'They took four dollars off for that.'],
    ],
    dez: [
      ['dez', "The building's from 1952."],
      ['dot', "And they've never been beaten."],
    ],
    toby: [['toby', 'They were *really* good in 1897.']],
    ada: [['ada', "I won that. I was on the team. I don't look eighty-nine."]],
    wren: [['wren', 'My grandpa was champion of something in 1897. It was hay.']],
    vic: [['vic', 'Good year. Nobody had invented me yet.']],
    ray: [['ray', "We've got one from '79. It's a bass."]],
  });
  see(O.rules, 'Read the rules', PI, 0.8, {
    june: [
      ['june', 'What did Wally do with the *gravy*?'],
      ['dot', 'Rolled a ball in it.'],
    ],
    dez: [['dez', 'Rule four is just a fact.']],
    toby: [['toby', '"If your ball does not come back, he is eating." ...The *ball*?']],
    ada: [['ada', 'Eight laws, and everybody keeps them. I have four hundred.']],
    wren: [['wren', '"There is a boy back there." Does he know?']],
    vic: [['vic', '"The line is the line." I want that on a shirt.']],
    ray: [['ray', "Rule eight's new."]],
  });
  see(O.lost, 'Read the little card', PI, 0.55, {
    june: [
      ['june', 'One Ed. Asleep.'],
      ['dot', 'He was cleaning it. He says.'],
    ],
    dez: [
      ['dez', "The ring says 'Ed' too."],
      ['dot', 'Same Ed. Married to the gutter, his wife says.'],
    ],
    toby: [
      ['toby', 'Can I see the *tooth*?'],
      ['dot', 'Dr. Aalto has it. She was very pleased.'],
    ],
    ada: [['ada', "I've got nine lawn chairs and a goose. She's got a tooth. She's ahead."]],
    wren: [['wren', 'Did anybody ask Ed?']],
    ray: [['ray', "I towed Ed's car that night. He was asleep in that, too."]],
  });
  s.side(
    O.oil,
    'Touch the oil can',
    async () => {
      if (dot()) await D('No.');
      else await K("I wouldn't. She can *hear* it.");
    },
    { r: 1.2, again: true, id: 'lanes oil' },
  );
  // ---------------------------------------------------------------- the snack counter
  s.side(
    O.eggs,
    'Consider the eggs',
    async () => {
      if (await pick(s, ['Eat one', 'Leave them to history'], { ask: 'Pickled. 1974', bot: 1 })) return;
      E.player.a?.do('reach');
      snd(O.eggs, (g, t) => {
        A.nz(g as any, t, 0.05, 0.4, { ty: 'bandpass', f: 1500, q: 3 });
        A.osc(g as any, t + 0.12, 320, 0.12, 0.3, { to: 180, a: 0.004 });
      });
      await s.wait(1.4);
      E.player.a?.expr('surprised');
      await run({
        june: [['june', "It's *fine*. That's what worries me."]],
        dez: [['dez', "It's mostly vinegar. The rest is 1974."]],
        toby: [
          ['toby', 'Can I have another one?'],
          ['dot', "I'd like to see how the first one goes."],
        ],
        ada: [['ada', "I've had worse at the mayor's."]],
        wren: [['wren', 'We had these at home.', { e: 'happy' }]],
        vic: [['vic', 'Tastes like a battery. ...*Good* battery.']],
        ray: [
          ['ray', 'I was here when she opened that jar.'],
          ['dot', 'You were here when we *closed* it.'],
        ],
      });
      E.player.a?.expr('neutral');
    },
    { r: 1.35, id: 'lanes eggs' },
  );
  see(
    O.dogs,
    'Look at the hot dogs',
    -N,
    0.75,
    {
      june: [['june', 'The third one and I started kindergarten together.']],
      dez: [['dez', "They're all the same kind. Which is the *good* kind?"]],
      toby: [['toby', "The one on the end never moves. He's the boss."]],
      ada: [['ada', 'I have an open file on those.']],
      wren: [['wren', 'Round and round. Where do they get off?']],
      vic: [['vic', "I've played that gig."]],
      ray: [['ray', 'Two, please. ...No. One.']],
    },
    { h: 0.32, r: 1.9 },
  );
  if (O.paper)
    see(
      O.paper,
      'Read the paper',
      0.09 - N,
      0.34,
      {
        june: [
          ['june', "Nobody's put a coffee ring on it."],
          ['dot', "Nobody's allowed."],
        ],
        dez: [
          ['dez', "There's a whole stack back there. She isn't selling them."],
          ['dot', "I'm not selling them. I'm *keeping* them."],
        ],
        toby: [
          ['toby', "That's me."],
          ['dot', "That's you, hon. There's a hot dog in it."],
        ],
        ada: [
          ['ada', 'Shortest front page they ever printed.'],
          ['dot', 'Took them long enough.'],
        ],
        wren: [['wren', 'You could read that from the *road*.']],
        vic: [['vic', "Four letters. And that's all I've got to say about it, too."]],
        ray: [
          ['ray', "I've got nine of those."],
          ['dot', "You've got nine of those *here*, Ray."],
        ],
      },
      { r: 1.35, h: 0.5, x: 0, fov: 40 },
    );
  {
    const by: By = {
      june: [['june', "It's *warm*."]],
      dez: [['dez', "There's a clean circle next to it. The size of a cup."]],
      toby: [
        ['toby', 'Who is it for?'],
        ['dot', "He'll know."],
      ],
      ada: [['ada', 'Every morning since 1958. I have never once seen her pour it.']],
      wren: [['wren', "That's Mr. Beaudry! He tips his hat to the *ducks*.", { e: 'happy' }]],
      vic: [['vic', "I'd drink that. I'd drink that *respectfully*."]],
      ray: [
        ['ray', 'Every morning?'],
        ['dot', 'Every morning.'],
        ['ray', '...Yeah.'],
      ],
    };
    /* his cup has come back */
    if (has('keep-1958'))
      by.toby =
        by.dez =
        by.june =
          [
            [me, 'It has its cup.'],
            ['dot', 'He never spilled a drop.'],
          ];
    see(O.thermos, 'Look at the shelf', -N, 0.95, by, { r: 1.7, x: 0.1, h: 0.02 });
  }
  let gum = 0;
  s.side(
    O.gum,
    'Turn the handle',
    async () => {
      E.player.a?.do('reach');
      A.sfx('coin', { p: O.gum, v: 0.4 });
      snd(
        O.gum,
        (g, t) => {
          for (let i = 0; i < 7; i++) A.nz(g as any, t + 0.25 + i * 0.05, 0.016, 0.4, { f: 1900 + i * 50, q: 3 });
          for (const q of [0.75, 0.83, 0.88]) A.osc(g as any, t + q, 1250 + q * 400, 0.05, 0.3, { w: 'triangle', a: 0.001 });
        },
        { v: 0.6 },
      );
      await s.wait(1.1);
      const L = ['Red.', 'Red.', '...Orange. No. Red.', 'Red.'];
      if (gum < 4) await s.say(me, L[gum]);
      else if (gum === 6) await s.say(me, '*Green!*', { e: 'happy' });
      else if (gum === 7) await D("Nineteen years. Nobody's ever got the green one.");
      gum++;
    },
    { r: 1.2, again: true, id: 'lanes gum' },
  );
  // ---------------------------------------------------------------- along the walls
  let jig = 0;
  s.side(
    O.restroom,
    'Jiggle it',
    async () => {
      A.sfx('knock', { p: O.restroom, v: 0.3 });
      snd(O.restroom, (g, t) => {
        for (let i = 0; i < 5; i++) A.nz(g as any, t + i * 0.09, 0.03, 0.5, { ty: 'bandpass', f: 1500 + (i % 2) * 500, q: 5 });
      });
      await s.wait(0.7);
      const L = ['Occupied.', '*Still* occupied.', day ? "Tell Dot I'm fine." : 'Is the league on yet?', 'Who is it?'];
      await s.say('ed', L[Math.min(jig, 3)], { name: jig < 2 ? 'Somebody' : 'Ed' });
      if (jig === 2) await D(day ? "He's been fine since Sunday." : "It's the seventh frame, Ed.");
      jig++;
    },
    { r: 1.2, again: true, id: 'lanes ed' },
  );
  see(O.standings, 'See who is winning', PI, 1.35, {
    june: [['june', 'The empty lane is in seventh place.']],
    dez: [
      ['dez', "'Bye' is the team that isn't there. It has ten wins."],
      ['dot', 'It never argues, either.'],
    ],
    toby: [
      ['toby', "Who's *Bye*?"],
      ['dot', 'Nobody, hon. They beat the clinic twice.'],
    ],
    ada: [['ada', 'The clinic is last. I find that restful.']],
    wren: [['wren', 'The post office lost twenty-one. They used to only lose *mail*.']],
    vic: [['vic', 'Permanent Press. Second place. Wrinkle-free.']],
    ray: [['ray', 'I used to be on that. Third from the top.']],
  });
  see(O.lockers, 'Read the lockers', N, 1.5, {
    june: [['june', "The mayor has a locker and has never bowled. That's all you need to know."]],
    dez: [
      ['dez', "Number nine's rusted shut."],
      ['dot', 'Since 1959. We lost the key, and then we lost the man.'],
    ],
    toby: [
      ['toby', "What if there's somebody *in* nine?"],
      ['dot', "Then he's very quiet and he owes me rent."],
    ],
    ada: [['ada', 'I was asked to look into number nine. I declined.']],
    wren: [['wren', 'Who puts a question mark on their *door*?']],
    vic: [['vic', 'The one with the question mark is mine. I like to keep my options open.']],
    ray: [['ray', 'Mine was the one with the question mark.']],
  });
  see(O.high, 'Read the high games', N, 0.95, {
    june: [
      ['june', 'Kyle got two ninety-nine?'],
      ['dot', 'I saw it. He asked me not to say.'],
    ],
    dez: [['dez', 'One pin. He was one pin away, at two in the morning, with nobody here.']],
    toby: [['toby', 'I want to meet *Admiral*.']],
    ada: [['ada', "I remember that night of Rose's. We all moved our cars."]],
    wren: [['wren', 'A *dog* got thirty-one?']],
    vic: [['vic', 'Two a.m. on a Tuesday. He called in. He said: just play something loud.']],
    ray: [['ray', "The dog's better than I was."]],
  });
  see(
    O.hours,
    'Read the hours',
    PI,
    1.3,
    {
      june: [
        ['june', '"Noon till Dot is tired." When is that?'],
        ['dot', "I'll let you know."],
      ],
      dez: [['dez', "That's not a time."]],
      toby: [
        ['toby', 'Are you tired?'],
        ['dot', 'Not yet, hon.'],
      ],
      ada: [['ada', "She was closed for my father. She was closed for everybody's father."]],
    },
    { r: 1.7, h: -0.3 },
  );
  s.side(
    O.switch,
    'Turn off the lamps',
    async () => {
      A.sfx('switch', { p: O.switch, v: 0.6 });
      O.house(0.12, 0.3);
      await s.wait(1.5);
      if (dot()) await D('Thank you. I was using those.');
      else await K('Very funny. ...Hello?');
      await s.wait(0.6);
      A.sfx('switch', { p: O.switch, v: 0.6 });
      O.house(1, 0.4);
    },
    { r: 1.1, id: 'lanes switch' },
  );
  // ---------------------------------------------------------------- the lanes
  const call: [string, Line[]][] = [
    ['Anybody back there?', [['kyle', "Throw it easy. I'm back here somewhere."]]],
    [
      'How do you get back there?',
      [
        ['kyle', "You're late for work. That's how."],
        ['dot', 'Twelve minutes. In June.'],
      ],
    ],
    ['Do you get hit?', [['kyle', 'Not *often*.']]],
    ['Can you see me from there?', [['kyle', 'Shoes. I know everybody by their shoes.']]],
  ];
  let c = 0;
  s.side(
    [0.93, FOUL + 0.5],
    'Call down the lane',
    async () => {
      const [q, a] = call[c++ % call.length];
      E.player.a?.do('yell');
      await s.say(me, q, { after: 0.4 });
      await say(
        s,
        a.filter(([i]) => i !== 'dot' || dot()),
      );
    },
    { r: 0.95, h: 0.9, again: true, id: 'lanes call' },
  );
  see(O.gate, 'Read the gate', 0, 0.8, {
    june: [
      ['june', 'KYLE ONLY.'],
      ['kyle', "I didn't make the sign. I'm just very *moved* by it."],
    ],
    dez: [
      ['dez', "What if you're named Kyle, but you're not the Kyle?"],
      ['kyle', "Then we'd have to talk."],
    ],
    toby: [
      ['toby', 'Can I be Kyle?'],
      ['kyle', 'You have to be able to reach the top shelf.'],
    ],
    ada: [['ada', 'I respect a clear sign.']],
    wren: [
      ['wren', 'What does a kyle look like?'],
      ['kyle', 'Tired.'],
    ],
    vic: [['vic', 'Good dressing room.']],
    ray: [['ray', "Kid's earned a gate."]],
  });
  if (day) {
    see(O.wet, 'Read the sign', 0, 0.8, {
      june: [
        ['june', '"That means you, Kyle."'],
        ['kyle', 'I went *down*, June. Like a tree.'],
      ],
      dez: [
        ['dez', 'She writes signs for one person.'],
        ['kyle', "It's nice, actually."],
      ],
      toby: [
        ['toby', 'Did Kyle fall over?'],
        ['kyle', 'I *slid*. All the way. It was ten pins.'],
      ],
      ada: [['ada', "I'd read that one out loud to a few people in town."]],
      wren: [
        ['wren', 'You could skate on it.'],
        ['dot', 'No.'],
      ],
      vic: [['vic', 'Two lanes oiled, by hand, for nobody. *That* is show business.']],
    });
    see(O.bag, 'Look at the school bag', 0.5, 0.75, {
      june: [['june', 'History. The chapter on the dam. He drew himself on it, falling off.']],
      dez: [['dez', "His trigonometry's all wrong. ...His angles are *right*, though."]],
      toby: [['toby', "There's a sandwich in there from another *year*."]],
      ada: [['ada', "Homework. Not touched. I'm off duty."]],
      vic: [['vic', '"Connie" with a heart. Crossed out. And written again. Twice.']],
    });
  }
  /* the line is the line */
  let over = false,
    fouls = 0;
  s.hook(() => {
    const p = E.player.pos,
      out = p.z < FOUL - 0.03 && Math.abs(p.x) < HW - 0.55 && !E.player.frozen;
    if (out && !over) {
      snd(
        V(p.x, 1.4, FOUL),
        (g, t) => {
          A.osc(g as any, t, 118, 0.55, 0.3, { w: 'sawtooth', a: 0.004, hold: true });
          A.osc(g as any, t, 121, 0.55, 0.3, { w: 'square', a: 0.004, hold: true });
        },
        { v: 0.5, rev: 0.4 },
      );
      const t = ['The line is the line.', 'Still the line.', "It's not going to move, hon."][fouls++];
      if (t && dot()) s.bark('dot', t);
    }
    over = out;
  });
  // ---- the seventh. One pin, sometimes, behind a wall that has nothing behind it
  let quiet = day ? 26 : 70,
    heard = 0;
  const seven = V(HW + 0.6, 0.3, PIT + 1.2);
  s.hook((dt) => {
    if (E.cine || E.player.frozen) return;
    quiet -= dt;
    if (quiet > 0) return;
    quiet = r.r(55, 95);
    tok(seven, 0.5, 0.92);
    s.bg(
      (async () => {
        await s.wait(0.12);
        tok(seven, 0.34, 0.8);
        snd(seven, (g, t) => {
          /* it rolls a little, the way they do */
          for (let i = 0; i < 9; i++) A.nz(g as any, t + 0.2 + i * (0.09 + i * 0.012), 0.05, 0.3 * (1 - i / 10), { ty: 'bandpass', f: 620, q: 2 });
        });
        if (heard++ || !dot()) return;
        await s.wait(2);
        if (E.cine || E.player.frozen) return;
        await run({
          june: [
            ['june', 'What was that?'],
            ['dot', 'Seven.'],
            ['june', "There's only six."],
            ['dot', "That's right, hon."],
          ],
          dez: [
            ['dez', 'That came from the wall.'],
            ['dot', 'That came from seven.'],
            ['dez', "There *isn't* a..."],
            ['dot', 'I know.'],
          ],
          toby: [
            ['toby', 'Somebody got one!'],
            ['dot', 'One. Every night.'],
            ['toby', 'Is that good?'],
            ['dot', "It's steady."],
          ],
          ada: [
            ['ada', 'Seven again?'],
            ['dot', 'Seven again.'],
            ['ada', "I'm not writing that down."],
          ],
          wren: [
            ['wren', "It's all right. They're only practicing."],
            ['dot', 'Who is, hon?'],
            ['wren', "I don't know. They're not very good yet."],
          ],
          vic: [
            ['vic', 'Did your wall just bowl?'],
            ['dot', 'Only the one pin.'],
          ],
          ray: [
            ['ray', 'You ever look behind there?'],
            ['dot', 'Once.'],
            ['ray', 'And?'],
            ['dot', 'One pin. Lying down.'],
          ],
        });
      })(),
    );
  });
  // ---- the projector, when nobody needs it
  if (day) {
    let first = true;
    const lamp = () => {
      const at = V(-0.22, 0.94, 3.1);
      s.side(
        at,
        'Switch it on',
        async () => {
          A.sfx('switch', { p: at, v: 0.6 });
          O.wall.show(blank(), { full: 0.9 });
          O.wall.on = 1;
          await s.wait(0.9);
          if (first) {
            first = false;
            await D('Bulbs cost money. ...Go on, then.');
          }
          hands();
        },
        { r: 1.2, id: 'lanes lamp' },
      );
    };
    const hands = () => {
      const off = [
        s.side(
          V(0.12, 1.12, 2.98),
          'Hold up a hand',
          async () => {
            const i = await pick(s, ['A dog', 'A loon', 'A moose'], { ask: 'As big as a door' });
            E.player.a?.do('reach');
            await beast(s, (['dog', 'loon', 'moose'] as const)[i]);
            const [a, b] = [
              ['Is that a *duck*?', "It's a dog!"],
              ['Nice boot.', "It's a loon!"],
              ['Hi, Swede.', "...It's a moose."],
            ][i];
            await K(a);
            await s.say(me, b);
          },
          { r: 1.3, again: true, id: 'lanes hands' },
        ),
        s.side(
          V(-0.22, 0.94, 3.1),
          'Switch it off',
          async () => {
            off.forEach((f) => f());
            A.sfx('switch', { p: O.pencil, v: 0.6 });
            O.wall.on = 0;
            await s.wait(0.5);
            lamp();
          },
          { r: 1.2, id: 'lanes lamp' },
        ),
      ];
    };
    lamp();
  }
  // ---------------------------------------------------------------- and a ball
  s.side(
    'rack',
    'Take a ball',
    async () => {
      const R = await rollSome(s);
      if (R.whole) setFlag('lanes.best', Math.max(+flag('lanes.best') || 0, R.total));
    },
    { r: 1.15, h: 0.7, again: true, id: 'lanes roll' },
  );
}
let _blank: HTMLCanvasElement;
/** a sheet with nothing on it at all */
const blank = () => {
  if (!_blank) {
    const [q, g] = canvas(64, 16);
    g.fillStyle = LIGHT;
    g.fillRect(0, 0, 64, 16);
    _blank = q;
  }
  return _blank;
};
/** three seconds of an animal, as large as the wall */
async function beast(s: Dir, who: Beast) {
  const O = s.w.obj,
    [q, g] = canvas(2048, 433);
  let t = 0,
    f = 0;
  await s.p<void>((res) =>
    s.hook((dt) => {
      t += dt;
      f -= dt;
      if (f <= 0) {
        f = 1 / 15;
        animal(g, who, t, clamp(t * 3) * clamp((3.2 - t) * 4));
        O.wall.show(q, { full: 0.8 });
      }
      if (t > 3.2) res();
    }),
  );
  O.wall.show(blank(), { full: 0.9 });
}

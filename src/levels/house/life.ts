// The house, touched. `houseLife(s)` hangs small things to look at and to do on the rooms; call it once, after s.level(() => house(...)) and s.play(...).
// Nobody ever has to touch one. What is said depends on who is being played and on which day it is: June looks for her brother on Monday, Toby counts
// casseroles on Saturday, and on Sunday morning Ray walks through his own house as if it were somebody else's.
//
//   houseLife(s);                              // everything that fits the day
//   houseLife(s, { skip: ['calendar'] });      // the scene has a calendar of its own
//   houseLife(s, { only: ['piano', 'tapes'] });
//
// They step back by themselves when the story wants something within reach, and they do not work through walls.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { PI, rng, V } from '../../core/util';
import type { Inter, World } from '../../core/world';
import type { Clock } from '../../kit/int';
import type { Radio, Steam } from '../../kit/home';
import { mothwings } from '../../kit/wear';
import type { Dir } from '../../story/director';
import { type Day, type Room, roomAt, U } from './plan';
import { playPiano } from './waltz';
type Line = [who: string, text: string, o?: any];
/** a string is said by whoever is being played. A function decides when somebody looks, not before */
type Talk = string | Line[] | ((s: Dir) => string | Line[]);
interface Look {
  /** the way the thing faces */
  yaw: number;
  /** how tall the thing is: the camera goes as far away as that needs */
  size?: number;
  /** or how far away; how far to its left, how far above it */
  d?: number;
  x?: number;
  h?: number;
  fov?: number;
  /** what to look at, when that is not the place of the prompt */
  at?: [number, number, number];
}
interface Bit {
  /** a key of `w.obj.at`, or a point */
  at: string | [number, number, number];
  label: string;
  r?: number;
  room?: Room;
  look?: Look;
  /** the first time, the second time, by the name of the one who looks. Without a line for somebody it is not there for them */
  say?: Partial<Record<string, (Talk | false | undefined)[]>>;
  /** something happens before the talking. Give back true and it can be done again */
  f?: (it: Inter, n: number) => Promise<boolean | void> | boolean | void;
  /** waits until this other one has nothing left to say */
  after?: string;
}
/** is somebody there to answer? */
const here = (s: Dir, id: string, r = 5) => {
  const a = s.get(id) as any;
  return !!a?.root?.visible && a !== E.player.a && a.pos.distanceTo(E.player.pos) < r;
};
/** a sound made on the spot, silent as long as the page has none */
function snd(p: THREE.Vector3, f: (g: AudioNode, t: number) => void, o: { v?: number; rev?: number; ref?: number } = {}) {
  if (A.c?.state !== 'running') return;
  f(A.node({ p, v: o.v ?? 0.6, rev: o.rev ?? 0.15, ref: o.ref } as any) as any, A.c.currentTime + 0.005);
}
/** a look at something small. Nobody stands in the way of their own eyes, and the thing sits in the upper part of the picture, above the words */
async function close(s: Dir, p: THREE.Vector3, k: Look, ls: Line[]) {
  const w = s.w,
    c = Math.cos(k.yaw),
    n = Math.sin(k.yaw),
    q = k.at ? V(...k.at) : p.clone(),
    fov = k.fov ?? 34,
    t = 2 * Math.tan((fov * PI) / 360),
    d = k.size ? k.size / (0.56 * t) : (k.d ?? 0.6),
    at = (x: number, y: number, z: number) => V(q.x + x * c + z * n, q.y + y, q.z - x * n + z * c),
    from = at(k.x ?? 0.1, k.h ?? 0.04, d),
    to = at((k.x ?? 0.1) * 0.3, (k.h ?? 0.04) * (k.h && Math.abs(k.h) > d ? 0.94 : 0.5), d * 0.9),
    look = q.clone();
  if (ls.length) {
    /* down in the picture, whichever way the camera looks */
    const f = q.clone().sub(to),
      far = f.length(),
      u = V(0, 1, 0).addScaledVector(f.normalize(), -f.y).normalize();
    look.addScaledVector(u, -0.12 * t * far);
  }
  const hidden = new Set<{ root: THREE.Object3D }>(),
    hide = () => {
      for (const a of w.actors as any[]) {
        const o = a.root as THREE.Object3D,
          m = o.position,
          e = q.clone().sub(from).setY(0),
          v = Math.min(1, Math.max(-0.4, ((m.x - from.x) * e.x + (m.z - from.z) * e.z) / (e.lengthSq() || 1)));
        if (a !== E.player.a && (Math.hypot(from.x + e.x * v - m.x, from.z + e.z * v - m.z) > 0.5 || Math.abs(m.y + 0.8 - q.y) > 1.6)) continue;
        if (o.visible) hidden.add(a);
        o.visible = false;
      }
    };
  /* the player is shown again in every frame of a cut, so they have to be hidden in every frame */
  w.ups.push(hide);
  try {
    await s.cut(async () => {
      hide();
      s.shot({ from, to, look, fov, dur: 9, hand: 0.35 });
      await s.wait(0.5);
      for (const [i, x, o] of ls) await s.say(i, x, o || {});
      await s.wait(ls.length ? 0.3 : 2);
    });
  } finally {
    const i = w.ups.indexOf(hide);
    if (i >= 0) w.ups.splice(i, 1);
    for (const a of hidden) a.root.visible = true;
  }
}
/** the ninth step creaks, and has since before June could walk */
export function creak(w: World) {
  let was = 0;
  const y = (9 * U) / 14;
  w.ups.push(() => {
    const p = E.player?.a && E.world === w ? E.player.pos : null,
      on = p && p.x > 0.95 && p.x < 1.95 && Math.abs(p.y - y) < 0.11 ? 1 : 0;
    if (on && !was) A.sfx('creak', { v: 0.55, r: 0.82, p: V(1.45, y, p!.z) });
    was = on;
  });
}
/** six cassettes. She stands next to them while they play and says what they are */
const TAPES: ((s: Dir, p: THREE.Vector3, d: Day) => Promise<void>)[] = [
  async (s, p) => {
    await s.say('june', 'Loons, one to thirty-one.', { after: 0.2 });
    A.sfx('loon', { p, v: 0.5, rev: 0.6 });
    await s.wait(2.6);
    A.sfx('loon', { p, v: 0.5, r: 1.08, rev: 0.6 });
    await s.wait(2.4);
    A.sfx('loon', { p, v: 0.55, r: 0.6, rev: 0.05 });
    await s.wait(1.5);
    await s.say('june', "That one's Dez.");
  },
  async (s, p) => {
    await s.say('june', 'Doors of Marrow.', { after: 0.2 });
    for (const [n, r, t] of [
      ['shut', 1.15, "Kivela's."],
      ['door', 0.8, 'The library.'],
      ['gate', 1, "Mr. Koski's gate. It counts."],
    ] as const) {
      A.sfx(n, { p, v: 0.55, r });
      await s.wait(0.7);
      await s.say('june', t, { after: 0.25 });
    }
    A.sfx('creak', { p, v: 0.4 });
    await s.wait(0.9);
    A.sfx('shut', { p, v: 0.5, r: 0.85 });
    await s.wait(0.5);
    await s.say('june', 'Ours.');
  },
  async (s, p) => {
    const h = s.loop('hum', { v: 0.12, p } as any);
    await s.wait(2.2);
    await s.say('june', 'Dez says that hum is the tape deck.', { after: 0.6 });
    h.stop();
    A.sfx('button', { p, v: 0.5 });
    await s.wait(1);
    await s.say('june', "It's the dam. The deck doesn't do it anywhere else.");
  },
  async (s, p) => {
    await s.say('june', 'Quiet, volume two. The gym, on a Sunday.', { after: 0.4 });
    for (let i = 0; i < 4; i++) {
      A.sfx('click', { p, v: 0.1, r: i % 2 ? 0.9 : 1 });
      await s.wait(1);
    }
    await s.say('june', "You can hear the clock not caring if anybody's there.");
  },
  async (s, p) => {
    const r = rng(7);
    await s.say('june', 'Rain, all kinds. This is a roof.', { after: 0 });
    snd(p, (g, t) => {
      A.nz(g, t, 7.5, 0.05, { f: 2400, q: 0.5, a: 0.8, hold: true });
      for (let i = 0; i < 90; i++) A.nz(g, t + r() * 7, 0.03, 0.05 + 0.08 * r(), { f: 900 + 2200 * r(), q: 6 });
    });
    await s.wait(3.4);
    await s.say('june', 'This is a tent.', { after: 1.8 });
    A.sfx('sniff', { p, v: 0.3 });
    await s.wait(0.5);
    A.sfx('bark', { p, v: 0.35, r: 1.2 });
    await s.wait(0.6);
    await s.say('june', "This is Moose. He's got opinions about rain.");
  },
  async (s, p, d) => {
    A.sfx('button', { p, v: 0.4 });
    await s.wait(d.toby ? 2.2 : 3.2);
    await s.say('toby', 'Is it on?', { radio: true, name: 'The tape', after: 0.5 });
    if (d.toby) {
      await s.say('june', 'Shh!', { radio: true, name: 'The tape', after: 0.5 });
      await s.say('toby', 'How long was *that?*', { radio: true, name: 'The tape', after: 0.3 });
      await s.say('june', "Nine seconds. It's the record.");
    } else {
      A.sfx('button', { p, v: 0.6 });
      E.player.a?.expr('sad');
      await s.wait(1.2);
    }
  },
];
let tape = 0;
/** what the kitchen radio happens to be saying when somebody turns it on */
const ON_AIR: Partial<Record<number, string>> = {
  726: 'Swap Shop. A man in Marrow has a snow blower that runs and would like one that *starts*.',
  727: "Fifty-one degrees at the pier. That's the water and the air. Take your pick.",
  728: "If you own a flashlight and a pair of boots, they're meeting behind the town hall.",
  731: "He's home, Marrow. You can all go and lie down.",
  737: 'Lantern Night is tonight, again. Same harbor, same lanterns. Bring the ones that got wet.',
};
/**
 * Friday, October 31st. Nobody is missing, and nothing in here means what it meant. These are said instead of the lines further down;
 * an empty list: that thing has nothing to say to them any more
 */
const FRIDAY: Record<string, Partial<Record<string, Talk[]>>> = {
  calendar: {
    june: [
      [
        ['june', "There's a dentist on it.", { after: 0.5 }],
        ['june', "It's just a calendar now."],
      ],
    ],
    toby: ["I wrote today's. It says *again*."],
    ray: ['I keep picking up the pencil.'],
    wren: ['He stopped. Now it says *dentist*.'],
    dez: ["He stopped on twelve times sixty-one. That's a good place to stop."],
  },
  schedule: { june: ['Days. She asked for days. Ritva never gave her locker away.'] },
  drawings: { june: ['He left room on the end. I asked who for. He said you just *do*.'], wren: ["That's me. He's given me very long arms."] },
  postcard: { toby: ['I told Duane everything. He took it pretty well.'] },
  jars: {
    june: ['There were four. It turned out they were just blueberries.'],
    toby: ["We don't vote on blueberries anymore. You just eat them."],
    wren: ['Nobody knew what to do with the jar. I said toothbrushes.'],
  },
  heights: {
    june: [
      (s) =>
        here(s, 'toby', 9)
          ? [
              ['june', 'Two lines. She *grew*.', { after: 0.4 }],
              ['toby', "That's just the pencil."],
              ['june', 'Toby.', { after: 0.2 }],
            ]
          : [
              ['june', 'Two lines. She *grew*.', { after: 0.4 }],
              ['june', "Toby says that's only the pencil. Nobody asked Toby."],
            ],
    ],
    toby: ['That second line is just the pencil.'],
    ray: ["I'm with Toby. That's the pencil."],
    wren: ["That's me on Sunday. That's me on *Friday*."],
    linnea: ["On my toes. I'd do it again."],
  },
  bottles: { june: ['He put those back. He said the crate looked lonely.'], toby: [] },
  dishes: {
    june: ["They've all got names on. They're going home one at a time."],
    toby: ["I'm the one who takes them back. You get a cookie at most houses."],
  },
  vcr: {
    june: ["It's right. I keep checking."],
    toby: ['Mom fixed it. Now I have to go to bed at the right time.'],
    dez: ["Mrs. Maki did that without the book. I've got questions."],
  },
  pegs: {
    june: ['Two sticks now. We all just stood there and watched her chew.'],
    toby: ['Five coats. I tried on all of them.'],
    linnea: ['Who counts *gum?*'],
    wren: [],
  },
  boots: { june: ['The gray ones are *muddy*.'] },
  stairs: {
    june: ["We did this year's over. There's no space in it."],
    toby: ["I blinked. We're not doing it over again."],
    ray: ['One picture. One was enough.'],
    wren: ['Four, four, four, four, four. Three. *Five*.'],
  },
  freezer: { june: ['Venison, venison, smelt, venison. No Popsicle.'], toby: ['I ate it. It was mostly frost.'] },
  rocker: { june: ['She read Wren the ore boats. The whole name, all the way past.'] },
  towels: {
    june: ["Five hooks. You can't even see them."],
    toby: ["I made the label. It's tape, but it's good tape."],
    wren: ['That says Wren. I went back and read it again.'],
  },
  brushes: { june: ["That's the blueberry jar. The glass got full."] },
  sauna: { toby: ["Tomorrow. If you're new, you sit on the bottom."] },
  map: { june: ["There's room for one more pin. I know which one."] },
  contest: { june: ["It has to be in the mail by eight. It's short one sound."] },
  guest: { june: ["Dad's building a bunk. So far it's a very good drawing."], wren: ['He drew me a bunk. It has a ladder in it.'] },
  lamps: { june: ['Ten. He goes out and checks. It keeps being ten.'], toby: ['Ten. I still look for the other one.'] },
  lookout: { june: ['He stopped on Saturday. In the middle of a page.'], toby: ["I don't have to look. She's *downstairs*."] },
  bed: {
    june: ["It isn't made. I'm not going to say anything."],
    toby: ["You're allowed to jump on it now. Mom went first."],
    ray: ['She still takes the middle.'],
    wren: ['Nobody made it. It looks much better.'],
  },
  wardrobe: {
    june: ["There's a scuff on the left one. Dad's thrilled."],
    ray: ["She scuffed one. I'm leaving it."],
    wren: ["They've been somewhere."],
    linnea: ["He did these every Sunday. I've ruined them in four days."],
  },
  ironing: { june: ["She says he irons better than she does. He's unbearable about it."] },
  wings: {
    june: ["She let them out. He's been a moth since four o'clock."],
    toby: ["I'm wearing them. I'm not supposed to sit down."],
    wren: ['He asked me what moths do. I said mostly they bump into things.'],
  },
};
export function houseLife(s: Dir, o: { skip?: string[]; only?: string[] } = {}) {
  const w = s.w,
    d = w.obj.day as Day,
    P = w.obj.at as Record<string, THREE.Vector3>,
    me = E.player.a?.id || 'june',
    /* the hours when everybody else is asleep, or should be. On Wednesday evening it is dark too, but the lamps are on */
    night = d.light === 'night' && !d.lamps.includes('lamps'),
    /* the Friday after: nobody is missing, and nothing in here means what it meant */
    week = d.date === 'week',
    dawn = !!d.mom && !week,
    /* Monday evening: he has been gone for an hour, and he might be anywhere in here */
    mon = d.n === 726 && !night,
    gone = !d.toby,
    all: { it: Inter; room: Room; live: boolean; after?: string; done: boolean; id: string }[] = [];
  let busy = false;
  const add = (id: string, b: Bit) => {
    if (o.skip?.includes(id) || (o.only && !o.only.includes(id))) return;
    const talks = ((week && FRIDAY[id]?.[me]) || b.say?.[me] || []).filter((x): x is Talk => !!x);
    if (!talks.length && !b.f && !(b.look && !b.say)) return;
    const p = (typeof b.at === 'string' ? P[b.at] : V(...b.at))?.clone();
    if (!p) return;
    let n = 0;
    const it = w.use('side ' + id, p, b.label, () => s.bg(run()), { r: b.r ?? 1.25 }),
      q = { it, room: b.room ?? roomAt(p.x, p.y >= U ? U : 0, p.z), live: true, after: b.after, done: false, id };
    it.on = false;
    all.push(q);
    const run = async () => {
      if (busy || E.cine) return;
      busy = true;
      q.live = it.on = false;
      const a = E.player.a;
      try {
        const again = b.f ? !!(await b.f(it, n)) : false,
          k = talks[n],
          t = typeof k === 'function' ? k(s) : k,
          ls: Line[] = (!t ? [] : typeof t === 'string' ? [[me, t] as Line] : t).map(([i, x, k]) => [
            i,
            x,
            night ? { whisper: true, ...k } : k || {},
          ]);
        if (b.look && (t || !b.say)) await close(s, p, b.look, ls);
        else if (ls.length) {
          a?.lookAt(p);
          for (const [i, x, k] of ls) {
            if (E.cine) break;
            await s.say(i, x, k);
          }
          a?.lookAt(null);
        }
        n++;
        q.live = again || n < talks.length;
        q.done = !talks.length || n >= talks.length;
        if (!q.live) w.unuse(it.id);
      } finally {
        busy = false;
      }
    };
  };
  /** a switch, or anything else that is either on or off */
  const onoff = (
    id: string,
    b: Omit<Bit, 'f' | 'label'>,
    on: () => boolean,
    set: (v: boolean) => void,
    l: [on: string, off: string] = ['Turn it on', 'Turn it off'],
  ) =>
    add(id, {
      ...b,
      label: on() ? l[1] : l[0],
      f: (it) => {
        const v = !on();
        A.sfx('switch', { p: it.p, v: 0.5 });
        E.player.a?.do('reach');
        set(v);
        it.label = v ? l[1] : l[0];
        return true;
      },
    });
  const lamp = (id: string, tag: string, key: string, at: string | [number, number, number], say?: Bit['say'], room?: Room) => {
    const L = w.obj[key];
    if (L)
      onoff(
        id,
        { at, say, room, r: 1 },
        () => !!L.on,
        (v) => s.lights(tag, v),
        ['Light on', 'Light off'],
      );
  };
  // ------------------------------------------------------------------ the kitchen
  add('calendar', {
    at: 'calendar',
    label: 'Look at the calendar',
    look: { yaw: 0, size: 0.21, x: 0.06, h: 0, at: [-2.16, P.today.y, -4.11] },
    say: {
      june: [
        d.n === 726
          ? [
              ['june', 'Seven hundred and twenty-six.', { after: 0.5 }],
              ['june', "He's already bought next year's."],
            ]
          : d.n === 728
            ? 'He still did it this morning. Then he went back out.'
            : d.n === 731
              ? "Tomorrow's square already has something printed in it."
              : 'He writes it before he puts the coffee on.',
      ],
      toby: [!gone && 'The last five are mine. The rest are Mom.'],
      wren: ["He's counting something. I'd stop at a hundred."],
      dez: ["He's never been off by one. I checked."],
      ray: [dawn && "That's the last one of those."],
    },
  });
  add('schedule', {
    at: 'rota',
    label: 'Read the clinic schedule',
    look: { yaw: PI / 2, size: 0.25, h: 0.02, at: [-4.265, 1.43, -0.85] },
    say: {
      june: [
        [
          ['june', "It wasn't even her Thursday. She traded, to take Toby to the dentist.", { after: 0.5 }],
          ['june', 'He can read *now*. I keep meaning to move it.'],
        ],
      ],
      ray: [dawn && "First thing she said in here. 'Who covered my Friday?'"],
    },
  });
  add('drawings', {
    at: 'drawings',
    label: 'Look at the drawings',
    after: 'schedule',
    look: { yaw: PI / 2, size: 0.44, h: 0.06, fov: 38, at: [-4.265, 0.87, -0.76] },
    say: {
      june: [
        gone
          ? here(s, 'wren', 9)
            ? [
                ['wren', 'What is the brown one?'],
                ['june', "That's Moose. He's a dog. He's actual size."],
              ]
            : "There's four people in it. There's always four."
          : 'He gave her the bell.',
      ],
      toby: ["That one's new. I left room on the end. You have to leave *room*."],
      dez: ['Thirteen moths. I counted. He counted right.'],
      ray: [dawn && "He's going to need bigger paper."],
    },
  });
  add('postcard', {
    at: 'florida',
    label: 'Read the postcard',
    after: 'drawings',
    look: { yaw: PI / 2, size: 0.14, h: 0.0, at: [-4.265, 1.36, -0.58] },
    say: {
      june: [!mon && "Duane's a loon. He's plastic. He's behaving."],
      toby: ['I check on Duane Wednesdays. This week I was *busy*.'],
      ray: [dawn && "If it snows, I'm supposed to bring in the loon."],
      dez: ['They write to a *plastic bird*. From Florida.'],
    },
  });
  add('jars', {
    at: dawn ? [-3.36, 0.85, -2.2] : 'jars',
    label: dawn ? 'Look at the open jar' : week ? 'Look at the jars' : 'Look at the last jar',
    r: 1.3,
    say: {
      june: [
        [
          ['june', 'Blueberry, eighty-four. Those are the last ones she put up.', { after: 0.3 }],
          ['june', 'We took a vote. Nobody opens it.'],
        ],
      ],
      toby: ['We voted on the blueberries. I voted yes.'],
      ray: [dawn && "'What were you saving them *for?*' she says."],
    },
  });
  add('heights', {
    at: 'heights',
    label: 'Look at the door frame',
    r: 1,
    look: { yaw: -PI / 2, size: d.mom ? 0.3 : 0.42, x: 0.12, h: 0.04, fov: 40, at: [-1.0, d.mom ? 1.45 : 1.39, -2.91] },
    say: {
      june: [
        mon ? "He measures himself every week. That's all one inch." : 'He measures himself every week.',
        "The top one's Mom. She was on her toes, so Dad made her do it over.",
      ],
      toby: [
        gone
          ? undefined
          : [
              ['toby', 'I was gone five days and I did not grow *at all*.', { after: 0.3 }],
              ['toby', "That's evidence."],
            ],
      ],
      wren: ['Somebody stood on her toes.'],
      ray: [dawn && 'Same line. Toes and all. I checked.', dawn && "And a W. He didn't even wait for breakfast."],
    },
  });
  add('bottles', {
    at: 'bottles',
    label: 'Look at the crate',
    r: 1,
    say: {
      june: [!mon && d.posters !== 'down' && 'Seven bottles. Seventy cents.'],
      toby: [d.posters === 'down' && 'There were seven bottles in here. Somebody owes me seventy cents.'],
    },
  });
  add('posters', {
    at: 'posters',
    label: 'Look at the posters',
    look: d.posters === 'down' ? { yaw: 0, d: 0.45, h: 0.62, fov: 38 } : { yaw: 0, d: 0.42, h: 0.5, fov: 38 },
    say: {
      june: [
        d.posters === 'up' ? 'Eighty. Lou gave us the tape. All of it.' : 'It took all night to put those up. It took ten minutes to get them down.',
      ],
      toby: [
        [
          ['toby', "That's the *second-grade* picture.", { after: 0.2 }],
          ['toby', 'I look like a potato.'],
        ],
      ],
      wren: ["It doesn't look like him. He was never that quiet."],
    },
  });
  if (d.dishes > 1)
    add('dishes', {
      at: [-4.5, 1.5, -0.6],
      label: 'Look at the casseroles',
      r: 1.3,
      after: 'postcard',
      say: {
        june: [
          d.pies > 6
            ? 'Nine pies. Nobody in this town can write a card.'
            : [
                ['june', 'The Aho sisters live in one house. They sent two.', { after: 0.3 }],
                ['june', "They're not speaking."],
              ],
        ],
        toby: ['Nine casseroles. I was only gone *five days*.'],
        dez: ['One an hour, on average. They must have a list.'],
      },
    });
  if (!d.mom && d.table !== 'plan' && d.table !== 'cleared' && !night)
    add('basket', {
      at: 'basket',
      label: 'Look at the fourth chair',
      r: 1.1,
      say: { june: ["That's the laundry's chair now."], wren: ['Whose chair is this? It has washing on it.'] },
    });
  if (week) {
    add('chairE', {
      at: 'chairE',
      label: 'Look at the fifth chair',
      r: 1.1,
      say: { june: ["That's his chair from the window. He doesn't need it up there."], toby: ["That's my chair. I'm *lending* it."] },
    });
    add('bag', {
      at: 'bag',
      label: 'Look in the bag',
      r: 1.2,
      after: 'dishes',
      say: { june: ['Fern packed five. She said her hands just did it.'], toby: ['Five. I counted them on the way home.'] },
    });
  }
  if (d.table === 'kept')
    add('kept', { at: [-3.58, 0.85, -2.26], label: 'Read the note', r: 1.4, look: { yaw: 0, d: 0.22, x: 0.02, h: 0.34, fov: 32 } });
  {
    const R = w.obj.radio as Radio;
    if (!night && !dawn)
      add('radio', {
        at: 'radio',
        label: R.on ? 'Turn it off' : 'Turn on the radio',
        r: 1,
        after: 'calendar',
        f: async (it, n) => {
          const v = !R.on;
          A.sfx('switch', { p: it.p, v: 0.5 });
          E.player.a?.do('reach');
          R.set(v);
          it.label = v ? 'Turn it off' : 'Turn on the radio';
          if (v) {
            A.sfx('radio', { p: it.p, v: 0.35 });
            await s.wait(0.9);
            const t = here(s, 'vic', 12) ? '' : ON_AIR[week ? 737 : d.n];
            if (!n && t && !E.cine) await s.say('radio', t, { radio: true, name: 'The kitchen radio' });
          }
          return true;
        },
      });
  }
  {
    const K = w.obj.kettle as { p: THREE.Vector3; on: boolean; t: number; steam: Steam; set(on: boolean): void };
    let song: { g: GainNode; end: number } | null = null;
    onoff(
      'kettle',
      { at: 'kettle', r: 1.05 },
      () => K.on,
      (v) => K.set(v),
      ['Put the kettle on', 'Take it off'],
    );
    /* it starts to sing when it is ready, and stops by itself when nobody is left to hear it */
    w.ups.push(() => {
      const c = A.c;
      if (!c || c.state !== 'running') return;
      const t = c.currentTime;
      if (song && t > song.end) song = null;
      if (!K.on || K.t < 13) {
        if (song) song.g.gain.setTargetAtTime(0, t, 0.05);
        return;
      }
      if (!song) {
        const g = A.node({ v: 0, p: K.steam.p, rev: 0.22, ref: 2.2 } as any) as GainNode;
        song = { g, end: t + 60 };
        for (const [f, v, k] of [
          [1480, 0.5, 0],
          [1987, 0.32, 0.4],
        ])
          A.osc(g, t + k, f * 0.72, 60, v, { to: f * 1.03, a: 2, hold: true, vib: 16, vf: 7.4 });
        A.nz(g, t, 60, 0.35, { f: 3100, q: 1.2, a: 1.5, hold: true });
      }
      const k = Math.min(1, (K.t - 13) / 5);
      song.g.gain.cancelScheduledValues(t);
      song.g.gain.setTargetAtTime(0.13 * k, t, 0.12);
      song.g.gain.setTargetAtTime(0, t + 0.4, 0.08);
    });
  }
  // ------------------------------------------------------------------ the living room
  add('vcr', {
    at: 'tv',
    label: 'Look at the video recorder',
    r: 1.5,
    look: { yaw: -PI * 0.72, d: 0.86, x: -0.05, h: 0.14, fov: 34, at: [-1.42, 0.72, 3.62] },
    say: {
      june: [
        !night && [
          ['june', "It's been twelve o'clock for two years. Mom was the one who could set it.", { after: 0.3 }],
          ['june', "Dez could do it in four seconds. I said don't."],
        ],
      ],
      dez: ['I could fix that in four seconds. June says no.'],
      toby: ["It's always noon in there."],
      ray: [dawn && 'Two years. Took her about a minute.'],
    },
  });
  {
    const T = w.obj.tv as { l: { on: boolean }; id: string | null; show(id: string | null): void };
    if (!dawn)
      onoff(
        'tv',
        {
          at: 'tv',
          r: 1.5,
          after: 'vcr',
          say: { june: [!night && !gone ? undefined : !night && 'Dad leaves it on. He says it sounds like people.'] },
        },
        () => !!T.l.on,
        (v) => {
          s.lights('tv', v);
          if (v) T.show(T.id || (night ? 'goodnight6' : 'six'));
        },
      );
  }
  if (week)
    add('couch', {
      at: 'couch',
      label: 'Look at the couch',
      say: { june: ['It went back to being a couch.'], toby: ['You can sit on the whole thing now.'] },
    });
  if (d.couch)
    add('couch', {
      at: 'couch',
      label: night ? 'Look at the blanket' : 'Look at the couch',
      say: {
        june: [
          night
            ? 'He lay down for ten minutes. With his boots on.'
            : here(s, 'wren', 9)
              ? [
                  ['wren', 'Who sleeps here?'],
                  ['june', 'Dad.'],
                  ['wren', 'Is his bed broken?', { after: 0.5 }],
                  ['june', '...No.'],
                ]
              : [
                  ['june', "He says it's better for his back.", { after: 0.6 }],
                  ['june', "It isn't."],
                ],
        ],
        toby: ["That's Dad's bed. It used to be a couch."],
        wren: ['He sleeps where he can see the door.'],
      },
    });
  add('lake', {
    at: 'lake',
    label: 'Look at the painting',
    look: { yaw: PI / 2, size: 0.64, h: 0.02, fov: 40, at: [-4.88, 1.62, 3.4] },
    r: 1.4,
    say: {
      june: [!mon && !night && "Mr. Halvorsen painted that. There's a whole town under there, and he did the *boat*."],
      wren: ['Our house is under that boat.'],
      ray: ['Halvorsen never could do water.'],
      toby: ["It's a boat. It's been *there* the whole time."],
    },
  });
  // ------------------------------------------------------------------ the hall and the stairs
  add('pegs', {
    at: 'pegs',
    label: 'Look at the coats',
    look: { yaw: PI / 2, size: 0.62, x: 0.1, h: 0.1, fov: 42, at: [-0.76, 1.3, 3.66] },
    say: {
      june: [
        !night && [
          ['june', "There's gum in Mom's pocket. Three sticks.", { after: 0.3 }],
          ['june', "We've all counted."],
        ],
      ],
      toby: ["Mom's still smells like the clinic. I check."],
      wren: ['One of them has dust on it.'],
      ray: [dawn && "She went through her pockets. 'Who's been counting my gum?'"],
    },
  });
  add('boots', {
    at: 'boots',
    label: 'Look at the boots',
    after: 'pegs',
    r: 1.1,
    say: { june: [!night && 'He sweeps *around* the gray ones.'], toby: ['Mine are the ones that fell over.'] },
  });
  if (week)
    add('hook5', {
      at: 'hook5',
      label: 'Look at the new hook',
      r: 1.1,
      look: { yaw: PI, size: 0.8, x: 0.12, h: 0.06, fov: 40, at: [1.6, 1.2, 4.08] },
      say: {
        june: ['Dad used screws. He only uses screws for things that are *staying*.'],
        toby: ['I held the screws.'],
        ray: ["Number eight screws. That's not coming out."],
        wren: ['He asked me how high I wanted it.'],
      },
    });
  add('bulbs', {
    at: 'bulbs',
    label: 'Look at the old bulbs',
    after: 'boots',
    look: { yaw: PI / 2, d: 0.74, x: 0, h: -0.02, fov: 44, at: [-0.62, 1.8, 3.69] },
    say: {
      june: [!night && 'Nine bulbs in two years. He writes the date on, like leftovers.'],
      dez: ["Nine bulbs. That's eighty-one days each. That's terrible."],
      toby: ['When one burns out he changes it before it gets cold.'],
      wren: ["He keeps the dead ones. I'd keep them too."],
    },
  });
  add('stairs', {
    at: week ? 'fam1986' : 'fam1985',
    label: week ? 'Look at the new picture' : 'Look at the school pictures',
    room: 'stairs',
    r: 0.9,
    look: week
      ? { yaw: -PI / 2, size: 0.32, x: 0.1, h: 0, fov: 48, at: [1.8, P.fam1986.y, P.fam1986.z] }
      : /* from the stairs, not through the railing */
        { yaw: -PI / 2, size: 0.55, x: 0.12, h: 0, fov: 69, at: [1.8, P.fam1985.y - 0.12, P.fam1985.z + 0.25] },
    say: {
      june: ['Every September, on the front steps. Nobody told us to leave a space.'],
      toby: ["That's Mom's spot. You don't stand in it."],
      wren: ['Four, four, four, four, four. Three.'],
      ray: [dawn && 'We could do this one over.'],
    },
  });
  add('freezer', {
    at: 'freezer',
    label: 'Look in the freezer',
    r: 1.15,
    say: {
      toby: [
        !gone && [
          ['toby', 'My Popsicle is still here. *Nobody* ate it.', { after: 0.3 }],
          ['toby', "They must've been really worried."],
        ],
      ],
      june: [!gone && !night && 'Venison, venison, smelt, venison. One Popsicle. Nobody touched it.'],
    },
  });
  // ------------------------------------------------------------------ her room downstairs
  add('piano', {
    at: 'piano',
    label: night || dawn ? 'Look at the piano' : week ? 'Play something' : 'Lift the lid',
    r: 1.25,
    say: night || dawn ? { june: ['Not now. It would wake the whole road.'], ray: ['Let them sleep.'] } : undefined,
    f:
      night || dawn
        ? undefined
        : async (_, n) => {
            const r = await playPiano(s, { left: here(s, 'linnea', 4) });
            const say = (t: string) => s.say(me, t);
            if (week && me === 'june') {
              if (!n) await say("Mom says slower. Dad's still counting.");
            } else if (r.middle) await say(me === 'june' ? "So *that's* how it goes." : "That's the whole thing.");
            else if (me === 'june') {
              if (r.tune) await say("That's all I've got. She did the left hand.");
              else if (!n) await say('She stuck the numbers on. I was six.');
            } else if (me === 'toby' && !n) await say('Number six was like that already.');
            else if (me === 'dez' && !n) await say("It's flat. I'm not saying anything. It's flat.");
            else if (me === 'wren' && !n) await say("I know this. Da plays this. It isn't *finished*.");
            return true;
          },
  });
  add('wedding', {
    at: 'wedding',
    label: 'Look at the wedding picture',
    r: 1.05,
    look: { yaw: -0.22, size: 0.22, h: 0.05, fov: 32, at: [3.88, 1.345, 0.68] },
    say: {
      june: [!night && "They got married in June. That's the whole story of my name."],
      toby: ["There's no story for Toby. I asked."],
      ray: ['They were painting the church. So we got the pier.'],
      wren: ['They look like people who are about to laugh.'],
    },
  });
  lamp('pianolamp', 'piano', 'pianoLamp', 'pianoLamp', { june: [!night && !d.mom && 'Nobody turns this one on.'] });
  add('rocker', {
    at: 'rocker',
    label: 'Look out of her window',
    r: 1.05,
    say: {
      june: [!night && 'She used to read us the ore boats. The whole name, all the way past.'],
      ray: ['You can see the light from here. I never knew that.'],
    },
  });
  // ------------------------------------------------------------------ the washroom and the sauna
  add('towels', {
    at: 'towels',
    label: 'Look at the hooks',
    r: 1.1,
    say: {
      june: [!mon && 'Four hooks, three towels. After a while you only see the hook.'],
      toby: ["Nobody's allowed to use hers. I'm not even allowed to borrow the hook."],
      ray: [dawn && "The fourth one's *wet*."],
    },
  });
  add('brushes', {
    at: 'brushes',
    label: 'Look at the toothbrushes',
    r: 1,
    say: {
      june: [d.n === 727 && 'I gave her the one from the dentist.', d.n === 731 && 'Dad put her name on it. He asked me how to spell it.'],
      ray: [dawn && 'Going to need a bigger glass.'],
      wren: ['This one has my name on it.'],
    },
  });
  lamp('washlight', 'wash', 'washLamp', 'washLamp');
  if (d.sauna) {
    let st: Steam | null = null;
    add('sauna', {
      at: 'bucket',
      label: 'Throw water on the stones',
      r: 1.3,
      say: {
        june: ["Nobody talks in here. It's the only rule."],
        toby: ['I did nine minutes once. Dez did *four*.'],
        dez: ['This is how you people *relax?*'],
      },
      f: async () => {
        const q = V(4.5, 0.86, -0.14);
        if (!st) {
          const N = await import('../../kit/home');
          st = N.steam(w, [q.x, q.y, q.z], { size: 0.5, up: 1.1, n: 6, a: 0.55 });
        }
        E.player.a?.do('low');
        await s.wait(0.45);
        snd(
          q,
          (g, t) => {
            A.nz(g, t, 0.25, 0.5, { f: 1500, q: 0.7 });
            A.nz(g, t + 0.05, 3.6, 0.5, { f: 6200, to: 2600, q: 0.5, a: 0.04 });
            for (let i = 0; i < 9; i++) A.nz(g, t + 0.2 + i * 0.13 * (1 + i * 0.12), 0.04, 0.22, { f: 700 + 330 * (i % 4), q: 5 });
          },
          { v: 0.5, rev: 0.1 },
        );
        st.puff(1);
        await s.wait(1.6);
        return true;
      },
    });
  } else
    add('sauna', {
      at: 'bucket',
      label: mon ? 'Look behind the stove' : 'Touch the stones',
      r: 1.4,
      say: {
        june: [mon ? "Cold. It's only ever Saturday in here." : !night && 'Cold. He lights it Saturdays at four.'],
        toby: ['It was supposed to be Saturday.'],
      },
    });
  // ------------------------------------------------------------------ the children's room
  add('tapes', {
    at: 'inlays',
    label: 'Play a tape',
    r: 1.5,
    say:
      me === 'june'
        ? undefined
        : { dez: ["I'm not touching those. She knows the order."], toby: ["That one's me being quiet. It's *nine seconds*."] },
    f:
      me !== 'june' || night
        ? undefined
        : async () => {
            const a = E.player.a,
              p = V(-1.3, U + 0.8, 2.8);
            a?.do('reach');
            A.sfx('button', { p, v: 0.6 });
            const h = s.loop('static', { v: 0.02, p } as any);
            await s.wait(0.6);
            /* the last one is the one she does not reach for first */
            await TAPES[tape++ % TAPES.length](s, p, d);
            h.stop();
            A.sfx('button', { p, v: 0.6, r: 0.9 });
            await s.wait(0.4);
            return true;
          },
  });
  add('map', {
    at: [-1.05, U + 1.55, 3.3],
    label: 'Look at the map',
    r: 1.4,
    look: { yaw: -PI / 2, size: 0.66, h: 0.02, fov: 44, at: [-0.985, U + 1.46, 2.98] },
    say: {
      june: [
        !night && (mon ? 'Every sound on the shore that stays where you put it.' : 'The one at the dam is the best one. Nobody else can hear it.'),
      ],
      dez: ['She asked me which way was north. Then she *checked*.'],
      toby: ["I'm the stairs."],
      wren: ["She's drawn the lake. She's drawn it so flat."],
    },
  });
  add('contest', {
    at: 'contest',
    label: 'Read the form',
    after: 'tapes',
    r: 1.3,
    look: { yaw: -PI / 2, size: 0.27, h: 0.0, at: [-0.985, P.contest.y + 0.055, P.contest.z] },
    say: { june: [d.n < 731 && !night && "It's due on Halloween. I've got ten minutes of it. I haven't got a title."] },
  });
  add('handles', {
    at: 'handles',
    label: 'Read the list',
    r: 1.2,
    look: { yaw: -PI / 2, size: 0.16, h: 0.0, at: [-0.985, P.handles.y, P.handles.z] },
    say: { toby: ["There's no Frogs One through Eight. I just like nine."], dez: ['I wanted Night Owl. It was a vote.'] },
  });
  if (mon) add('mybed', { at: [-4.1, U + 0.35, 2.7], label: 'Look under your bed', r: 1.5, say: { june: ["Not under mine. He'd owe me one."] } });
  if (d.guest)
    add('guest', {
      at: 'guest',
      label: 'Look at the bed on the floor',
      r: 1.3,
      say: {
        june: [gone ? 'She made it before I was up. With corners.' : "I haven't put it away."],
        toby: ["That's Wren's. Nobody's stepping on it. I made a rule."],
        wren: ["It's a very good floor."],
      },
    });
  add('frog', {
    at: 'jar',
    label: 'Look in the jar',
    r: 1.2,
    look: { yaw: PI / 2, size: 0.22, h: 0.06 },
    say: {
      june: [mon && "If he's found another frog, I'm going to be so *nice* about it."],
      toby: [
        [
          ['toby', "Biscuit's in the mud till May. He's not gone.", { after: 0.3 }],
          ['toby', "He's just paused."],
        ],
      ],
      wren: ['Is it an invisible one?'],
    },
  });
  add('lamps', {
    at: 'lamps',
    label: 'Read his list',
    after: 'frog',
    r: 1.2,
    look: { yaw: PI / 2, size: 0.27, h: 0.0 },
    say: {
      june: [
        mon
          ? [
              ['june', 'Ten, ten, ten, ten, ten. Ten and *one*.', { after: 0.4 }],
              ['june', 'I told him to count again.'],
            ]
          : gone && !night && 'He had it right. On Sunday. He *told* me.',
      ],
      toby: ['Ten *and one*. I said.'],
      dez: ["He's got better data than the county."],
    },
  });
  add('cards', { at: 'cards', label: 'Look at the cards', r: 1.1, say: { toby: ["My goalie's still on my bike. My bike's in 1951."] } });
  lamp('kidslight', 'uplamp', 'upLamp', [-0.99, U + 1.2, -0.42], undefined, 'kids');
  // ------------------------------------------------------------------ the landing
  add('lookout', {
    at: 'lookout',
    label: 'Read the notebook',
    r: 1.2,
    look: { yaw: PI, d: 0.15, x: 0.02, h: 0.37, at: [P.log.x, P.log.y, P.log.z] },
    say: {
      june: [!night && 'He writes down every car. Mostly he writes *nothing*.'],
      toby: ["Dad says it's for deer. There's never been a deer."],
      dez: ["It's a good log. It's got a new moth in it."],
      ray: [dawn && 'I can put this chair away.'],
    },
  });
  add('books', {
    at: 'books',
    label: 'Look at the encyclopedia',
    r: 1.1,
    say: {
      june: [
        night
          ? undefined
          : gone
            ? 'The store sold them one a month. We got as far as S.'
            : [
                ['june', 'I tried to look up *time*.', { after: 0.4 }],
                ['june', 'We only go to S.'],
              ],
      ],
      toby: ["It stops before T. So I'm not in it."],
      dez: ["Nineteen of twenty-two. That's eighty-six percent of everything."],
      wren: ["They've left off the end."],
    },
  });
  // ------------------------------------------------------------------ the room with the bed that is made
  add('bed', {
    at: 'bed',
    label: 'Look at the bed',
    r: 1.5,
    say: {
      june: [!night && 'He changes the sheets every Sunday. Nobody ever sleeps in it.'],
      toby: ["I jumped on it once. He didn't yell. He just fixed it."],
      wren: ['Somebody makes this bed for nobody.'],
      ray: [
        dawn && [
          ['ray', "Says she's not tired.", { after: 0.4 }],
          ['ray', "Says she's been sitting down for two years."],
        ],
      ],
    },
  });
  add('wardrobe', {
    at: 'shoes',
    label: dawn ? 'Look at the wardrobe' : mon ? 'Look in the wardrobe' : 'Look at the shoes',
    r: 1.3,
    look: { yaw: -PI / 2, d: 1.15, x: 0.12, h: 0.5, fov: 40, at: [4.3, U + 0.5, -2.86] },
    say: {
      june: [
        mon && "He wouldn't hide in there. None of us would.",
        !night && "He does her shoes when he does his boots. He never says so, so I don't either.",
      ],
      toby: ['He does hers first. Then his.'],
      wren: ["They're ready to go somewhere."],
      ray: [dawn && "She's got them on."],
    },
  });
  add('shirts', {
    at: 'shirts',
    label: 'Look at the shirts',
    r: 1.1,
    say: { june: [!night && "He keeps them on the chair, so he doesn't have to open the closet."] },
  });
  add('ironing', {
    at: 'ironing',
    label: 'Look at the ironing',
    r: 1.2,
    say: { june: [!night && !mon && 'He irons her uniform on Sundays. In case.'], ray: [dawn && "Well. It's ironed."] },
  });
  add('diploma', {
    at: 'diploma',
    label: 'Read the certificate',
    r: 1.15,
    look: { yaw: -PI / 2, size: 0.27, h: 0.0, at: [4.86, P.diploma.y, P.diploma.z] },
    say: {
      june: [!night && !mon && 'She used to read that out loud when Dad had a cold.'],
      toby: ["'The sick.' That's us."],
      dez: ["'Has seen, and says so.' I like that."],
    },
  });
  add('wings', {
    at: 'wings',
    label: 'Look at the sewing',
    r: 1.15,
    look: week ? undefined : { yaw: 0, d: 0.75, h: 0.42, fov: 40, at: [P.wings.x, P.wings.y - 0.08, P.wings.z] },
    say: {
      june: [!night && 'Toby was going to be a moth for Halloween. She got the wings done.'],
      toby: ["They don't fit. I tried."],
      ray: [dawn && "She'll have to let those out."],
      wren: ["She's got the spots right. People never get the spots."],
    },
  });
  add('book', {
    at: 'book',
    label: 'Look at her book',
    r: 1.05,
    look: P.book && { yaw: -PI / 2, d: 0.34, x: 0, h: 0.4, fov: 34, at: [4.66, P.book.y - 0.06, P.book.z] },
    say: {
      june: [!night && 'Due November 8, 1984. The library never said a word.'],
      ray: [dawn && 'She wants to go down there and pay the fine herself.'],
      toby: ["It's really late. Don't tell."],
    },
  });
  lamp('bedlamp', 'bedlamp', 'bedLamp', 'bedLamp');
  lamp('bedlight', 'bedroom', 'bedroomLamp', 'bedSwitch');
  // ------------------------------------------------------------------ and on Monday he could be anywhere
  if (mon) {
    add('search-couch', {
      at: [-4.55, 0.7, 3.2],
      label: 'Look behind the couch',
      r: 1.35,
      say: { june: ["One sock. That's not a clue. That's just Toby."] },
    });
    add('search-wash', {
      at: [3.2, 1, -3.3],
      label: 'Look in here',
      r: 1.5,
      say: { june: ["He's not in the washroom. He's *never* in the washroom."] },
    });
  }
  /* Halloween. His mother let the wings out, and he has had them on since four o'clock. `w.obj.moth.off()` takes them off again */
  if (week && !(o.skip || []).includes('moth'))
    s.hook(() => {
      const t = s.w === w && !w.obj.moth ? s.get('toby') : undefined;
      if (t?.B) w.obj.moth = mothwings(t);
    });
  // ------------------------------------------------------------------ a line of tape, and what it costs to cross it
  let side = 0,
    owed = 0,
    three = mon && me === 'june';
  const other = me === 'june' ? 'toby' : 'june',
    own = me === 'toby' ? -1 : 1,
    BILL = ['Quarter.', 'Fifty cents.', "Seventy-five. I'm writing it *down*.", 'A dollar. You could just stay over there.'];
  s.hook(() => {
    if (s.w !== w || !E.player.a) return;
    const p = E.player.pos,
      r = roomAt(p.x, p.y, p.z),
      reach = (i: Inter) => Math.hypot(i.p.x - p.x, i.p.z - p.z) < i.r && Math.abs(i.p.y - p.y - 0.9) < 1.9,
      story = w.inter.some((i) => i.on && !i.obj && !i.id.startsWith('side ') && !i.id.startsWith('door ') && reach(i));
    for (const q of all)
      q.it.on =
        q.live && !busy && !story && q.room === r && (!q.after || !all.some((k) => k.id === q.after && !k.done && !(o.skip || []).includes(k.id)));
    /* he only has three places, and he is in none of them */
    if (three && !busy && !E.cine && ['search-couch', 'sauna', 'mybed'].every((id) => all.some((k) => k.id === id && k.done))) {
      three = false;
      s.bark('june', "That's all three. So he isn't *hiding*.", { e: 'worried' });
    }
    if (r !== 'kids' || E.cine || (me !== 'june' && me !== 'toby')) return void (side = 0);
    const now = Math.abs(p.z) < 0.12 ? side : Math.sign(p.z);
    if (side && now !== side && now !== own && !night) {
      if (here(s, other, 6)) s.bark(other, BILL[Math.min(owed++, BILL.length - 1)], { to: E.player.a });
      else if (mon && me === 'june' && !owed++) s.bark('june', "I'm crossing the tape, Toby. That's a *quarter*.");
    }
    side = now;
  });
}
export type { Clock };

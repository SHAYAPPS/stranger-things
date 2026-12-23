// FERN, 58, the Blue Heron. She has packed four pasties for the Makis for two years, and on Monday somebody hands one back.
// What she will not say before Saturday: that Linnea paid for four that night, said she would be five minutes, and meant it.
//
// fav('fern')     1  Monday: four in the bag, one handed back, and it went in again (`fourPasties`)
//                 2  Wednesday: she began to say something about that night, and it was about napkins
//                 3  Saturday: she has told Toby about the five minutes
// fern.quarter    she has paid a quarter for a pie to be carried to Mr. Koski
// pie.mon         'taken' | 'given'. pie.slid: whoever carried it ran
// fern.napkins    'asked': June said "What about her?" 'let': June said they have napkins
// fern.wren       four went into Wren's bag, too
// poster.heron    she has said where he goes
// pie.fern        Toby has his pie from her (Saturday)
// saw.fern        she has told the Chief about her light
// The slip from the register is a find: `fern-slip`.
import type { Dir } from '../../story/director';
import { CAST, plain, shirt } from '../../actors/cast';
import { mat } from '../../gfx/materials';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { V } from '../../core/util';
import { F, fit } from '../../kit/signs';
import { advance, fav, flag, has, setFlag } from '../state';
import { define } from '../finds';
import { LIGHTS, neighbours, TOWN, type Ctx } from './who';
import type { Line, Talk } from '../talk';
import { asker, baked, carry, carrying, gain, gives, hang, hold, remembers, saw, scene, walkingOff, wear } from './kit-a';
import * as T from './things-a';

define({
  id: 'fern-slip',
  kind: 'note',
  ep: 7,
  name: 'A slip from the register',
  text: 'She never rang it up. If you ring it up, it is *over*.',
  hint: 'Somebody has kept something warm for two years.',
  ratio: 0.5,
  art: (g, w, h) => {
    g.fillStyle = '#efe9d8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(200,120,110,.35)';
    g.fillRect(w * 0.06, 0, 3, h);
    g.fillStyle = '#4a4a58';
    fit(g, 'THE BLUE HERON', w / 2, h * 0.08, w * 0.8, h * 0.05, F.cp, 700);
    fit(g, 'Main Street, Marrow', w / 2, h * 0.125, w * 0.7, h * 0.032, F.cp);
    fit(g, "THU  OCT 25 '84", w / 2, h * 0.2, w * 0.8, h * 0.038, F.cp);
    for (const y of [0.24, 0.62]) g.fillRect(w * 0.12, h * y, w * 0.76, 1.5);
    const row = (a: string, b: string, y: number, z = 0.045) => {
      fit(g, a, w * 0.13, h * y, w * 0.5, h * z, F.cp, 700, 'left');
      fit(g, b, w * 0.87, h * y, w * 0.3, h * z, F.cp, 700, 'right');
    };
    row('4 PASTIES', '5.80', 0.31);
    row('TAX', '.23', 0.375, 0.038);
    row('TOTAL', '6.03', 0.48);
    row('PAID', '6.03', 0.555);
    /* in ballpoint, in a hurry, in her own hand */
    g.save();
    g.translate(w * 0.5, h * 0.76);
    g.rotate(-0.09);
    g.fillStyle = '#26448a';
    fit(g, 'L. Maki, 5 min.', 0, 0, w * 0.78, h * 0.085, F.mk);
    g.restore();
    g.strokeStyle = 'rgba(150,110,60,.3)';
    g.lineWidth = w * 0.025;
    g.beginPath();
    g.arc(w * 0.78, h * 0.95, w * 0.2, 2.6, 6.1);
    g.stroke();
  },
});

// ---------- Monday
/** a pie for Mr. Koski, and a quarter for walking slowly */
const errand = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s } = c,
        kid = t.or('toby');
      await t.say(
        ['fern', 'Are those hands clean?'],
        ['me', "They're hands."],
        ['fern', 'Good enough. This goes to Mr. Koski. On the bench. With the box.'],
        ['me', 'Did he order it?'],
        ['fern', "He did not. He'll say he isn't hungry. Don't let him get away with it."],
      );
      takePie(s);
      await s.wait(0.5);
      await t.say(['fern', "Here's a quarter. That's for walking slowly.", { g: 'offer' }]);
      A.sfx('coin', { v: 0.45 });
      setFlag('fern.quarter');
      await t.say([kid, 'She paid first. That means we *have* to.']);
    },
    ['toby'],
  );
/** June has the pie in both hands. If she runs with it, it slides, and Mr. Koski sees that */
export function takePie(s: Dir) {
  const me = E.player.a!,
    P = E.player,
    pie = carry(s, me, 'pie', (b) => T.pie(b, 'blueberry'), { y: -0.03, z: 0.07 });
  setFlag('pie.mon', 'taken');
  setFlag('pie.slid', false);
  A.sfx('tap', { v: 0.4 });
  let run = 0,
    said = false;
  const off = s.hook((dt) => {
    if (carrying(s, 'pie') !== pie) return off();
    if (E.cine) return;
    run = P.vel.length() > 3.4 ? run + dt : Math.max(0, run - dt);
    if (run > 0.9 && !said) {
      said = true;
      setFlag('pie.slid');
      A.sfx('paper', { v: 0.2 });
      if (s.get('toby')) s.bark('toby', "It's *sliding*.", { pri: 1 });
    }
  });
  return pie;
}
/**
 * Supper for the Makis, as it has been packed for two years. For the errand in `three-dollars`: June stands in front of the counter, Fern behind it.
 * Four go on the paper, one is handed back, and only the camera sees it go in again. It takes about half a minute and can be skipped.
 */
export async function fourPasties(s: Dir) {
  const f = s.get('fern'),
    me = E.player.a!,
    toby = s.get('toby'),
    H = s.w.obj.heron?.obj,
    pack = H?.pack as { p: any; at: any[]; one: any[]; show(n: number): void; bag(k: 'none' | 'open' | 'shut'): void; bagAt: any } | undefined;
  if (!f) return;
  const old = { x: f.pos.x, y: f.pos.y, z: f.pos.z, yaw: f.yaw },
    dir = V(Math.sin(f.yaw), 0, Math.cos(f.yaw)),
    left = V(dir.z, 0, -dir.x),
    /* the place where she packs; without a shop round it, whatever is in front of her */
    p = pack
      ? pack.bagAt.clone().lerp(pack.p, 0.5)
      : f.pos
          .clone()
          .addScaledVector(dir, 0.6)
          .setY(f.pos.y + 1);
  await s.cut(async () => {
    if (s.w.marks['heron.pack']) {
      const m = s.w.at('heron.pack');
      f.put(m.x, m.y, m.z, s.w.marks['heron.pack'][3]);
      me.put(m.x + dir.x * 1.9 + left.x * 0.25, me.pos.y, m.z + dir.z * 1.9 + left.z * 0.25, f.yaw + Math.PI);
      E.player.pos = me.root.position;
      p.copy(pack ? pack.bagAt.clone().lerp(pack.p, 0.5) : m);
    }
    toby?.finish();
    toby?.put(me.pos.x - left.x * 0.8, me.pos.y, me.pos.z - left.z * 0.8, f.yaw + Math.PI);
    f.lookAt(p);
    me.lookAt(p);
    pack?.bag('open');
    pack?.show(0);
    /* straight down on the paper: the hands and nothing else of her */
    const over = p
      .clone()
      .addScaledVector(dir, 0.5)
      .addScaledVector(left, 0.22)
      .setY(p.y + 0.62);
    s.bg(s.shot({ from: over, to: over.clone().lerp(p, 0.12), look: p, fov: 40, dur: 7, dof: 1, range: 0.6 }));
    s.bark('fern', 'Same as always, hon.');
    for (let i = 1; i <= 4; i++) {
      await s.wait(i === 1 ? 0.5 : 0.62);
      f.do('reach');
      pack?.show(i);
      A.sfx('tap', { v: 0.28 });
    }
    await s.wait(0.5);
    s.over(f, me, { dur: 8, d: 0.75 });
    await s.say(me.id, "There's three of us, Fern.", { to: f });
    s.close(f, { ang: 0.35, d: 1.05, dur: 8, push: 0.16 });
    await s.wait(0.7);
    f.lookAt(p);
    pack?.show(3);
    A.sfx('tap', { v: 0.2 });
    await s.say('fern', "...Sorry, hon. My hands don't know.", { e: 'sad', after: 0.5 });
    if (toby) {
      /* from behind the two of them: she is between them, and she hears it */
      s.two(me, toby, { side: -1, tilt: -0.25, dur: 8, fov: 34, d: 1.7 });
      me.lookAt(toby);
      me.face(toby);
      toby.lookAt(me);
      toby.face(me);
      f.lookAt(toby);
      await s.say('toby', 'I could have had two.');
      await s.say(me.id, 'You leave half of one.', { to: toby });
    }
    /* the same paper from above. Nobody is looking, nobody says anything */
    s.bg(s.shot({ from: over.clone().lerp(p, 0.08), to: over.clone().lerp(p, 0.2), look: p, fov: 40, dur: 6, dof: 1, range: 0.6 }));
    f.expr('neutral');
    f.lookAt(p);
    f.do('reach');
    for (let i = 2; i >= 0; i--) {
      await s.wait(0.28);
      pack?.show(i);
      A.sfx('paper', { v: 0.14 });
    }
    await s.wait(1.1);
    pack?.show(1);
    A.sfx('tap', { v: 0.12 });
    f.do('reach');
    await s.wait(0.7);
    pack?.show(0);
    A.sfx('paper', { v: 0.2 });
    await s.wait(0.7);
    pack?.bag('shut');
    A.sfx('paper', { v: 0.3 });
    await s.wait(1.2);
  });
  pack?.bag('none');
  advance('fern', 1);
  me.lookAt(null);
  me.face(null);
  toby?.lookAt(null);
  toby?.face(null);
  f.lookAt(null);
  if (pack) f.put(old.x, old.y, old.z, old.yaw);
}

// ---------- Tuesday
/** at night, for `toast`, after "June, honey? It's only Fern. We're doing the cellars. I brought a casserole." Wally Pelto is with her, and nobody inside may answer */
export const CASSEROLE: Line[] = [
  ['wally', "We've done nine. You'd be surprised what people keep."],
  ['fern', 'He means jars.'],
  ['wally', 'I mean a canoe.'],
  ['fern', "Nobody's hungry, I know that. It'll keep. Eat it standing up."],
  ['fern', '...Is somebody sitting with you? I can hear a spoon.', { after: 0.5 }],
];

// ---------- Wednesday
const ding = async (s: Dir) => {
  for (let i = 0; i < 7; i++) {
    A.sfx('shopbell', { v: 0.16, r: 2.3 });
    await s.wait(0.09);
  }
};
const register = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c;
      setFlag('poster.heron');
      await t.say(['fern', 'Put him by the register. Everybody looks at the register.'], ['me', 'Thanks.']);
      await hang(s, 'heron', t);
      await t.hold('fern', 1, { push: 0.1 });
      await s.say('fern', 'June. That night, your mother...', { to: E.player.a!, dur: 2, after: 0 });
      s.bg(ding(s));
      a.do('low');
      await s.wait(0.9);
      await t.say(['fern', 'Have you got napkins? At the house?']);
      const k = await t.ask(['What about her?', "We've got napkins."]);
      setFlag('fern.napkins', k ? 'let' : 'asked');
      await t.hold('fern', k ? 0.5 : 1.3);
      hold(a, 'R', T.napkins, { rx: 1.1 });
      await t.say(
        k
          ? ['fern', "Nobody's got napkins. Take a stack.", { g: 'offer', after: 0.5 }]
          : ['fern', 'She never took any. Here. Take a stack.', { g: 'offer', after: 0.5 }],
      );
      a.drop('R');
      A.sfx('paper', { v: 0.35 });
      advance('fern', 2);
      walkingOff(s, a, 4.4, ['dez', 'What do we do with a hundred and forty napkins?'], ['me', 'Carry them.']);
    },
    ['dez'],
  );

// ---------- Lantern Night. She would know that face anywhere, and this is as near as she gets
const stall = (c: Ctx): Talk =>
  scene(c, async (t) => {
    const { s, a } = c;
    await t.say(['fern', 'How many, hon?'], ['me', "Two, please. There's only two of us."], ['fern', "It's a cold night."]);
    const p = a.pos.clone().add(V(Math.sin(a.yaw) * 0.55, 1.02, Math.cos(a.yaw) * 0.55));
    t.see(p, a.yaw + 0.5, { d: 0.95, h: 0.4, fov: 36 });
    for (let i = 1; i <= 4; i++) {
      A.sfx('paper', { v: 0.15 + 0.02 * i });
      a.do('reach');
      await s.wait(i === 2 ? 0.95 : 0.5);
    }
    hold(a, 'R', (b) => T.bag(b, 4), { rx: 1.35, y: -0.02 });
    await t.say(
      ['me', 'What do I owe you?'],
      ['fern', 'You look like a girl who owed my mother for a soda.', { g: 'offer' }],
      ['me', "...A nickel. I expect that's right."],
      ['fern', 'I was only being funny, hon.', { e: 'worried' }],
      ['me', "I wasn't.", { after: 0.7 }],
    );
    a.drop('R');
    setFlag('fern.wren');
  });

// ---------- Saturday
const OPEN: Record<string, string> = {
  asked: 'Your sister asked me straight out, Wednesday. I gave her napkins.',
  let: 'Your sister let me get away with it, Wednesday.',
};
const five = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s } = c;
      gives(c);
      await t.say(
        ['fern', OPEN[flag('fern.napkins')] || "I've been meaning to say something. For two years I've been meaning to."],
        ['fern', 'She ordered four, that night. There was a light she wanted to look at.'],
        ['fern', 'She paid me. She said, keep them warm, Fern. Five minutes.', { after: 0.5 }],
        ['me', 'How long did you keep them warm?'],
        ['fern', "Well. My hands don't know, hon.", { after: 0.8 }],
      );
      await t.hold('me', 1.2);
      await t.say(['me', 'So she was coming *back*.', { after: 0.3 }]);
      await t.hold('fern', 3, { e: 'sad', d: 1, push: 0.2 });
      await t.say(['fern', "...That's been in the register. I never could ring it up.", { g: 'offer' }]);
      advance('fern', 3);
      if (!has('fern-slip')) await gain(s, 'fern-slip');
    },
    ['june'],
  );
/** the late show at the Vista. Nobody has seen the end of it */
const ENDING = 'I can tell you how that picture ends. He goes home, and she\'s there.'; // prettier-ignore
neighbours({
  id: 'fern',
  name: 'Fern',
  who: 'from the diner',
  job: 'The Blue Heron, breakfast to supper. Her hands pack one more than you asked for.',
  look: {
    ...CAST.fern,
    name: 'Fern',
    top: { p: shirt('#8fb0a8', '#fff'), fit: 0.4, sleeve: 0.55, collar: 'shirt', collarC: '#f0ece0', hem: -0.045 },
    skirt: { p: plain('#ece4d2'), len: 0.24, flare: 0.05 },
  },
  c: '#b9d8c8',
  p: 0.95,
  light: 'heron',
  days: {
    mon: { at: 'heron.counter', or: [-33, -18], yaw: 0, do: 'pour' },
    tue: { at: [6.4, -12.6], yaw: -0.5, do: 'pour' },
    wed: { at: 'heron.counter', or: [-33, -18], yaw: 0, do: 'wipe' },
    fri: { at: 'pasties.keep', or: [-30, -8.2], yaw: Math.PI, do: 'warm' },
    sat: { at: [-32.8, -18.1], yaw: 0.5, do: 'stand' },
    satdusk: { at: 'lanes.seat2', do: 'sit' },
    week: { at: 'pasties.keep', or: [-30, -8.2], yaw: Math.PI, do: 'warm' },
  },
  /* an egg timer on a string. She cannot hear the one in the kitchen from the register */
  dress({ s, a }) {
    const y = a.B.J.chest.y + 0.02,
      z = 0.165 * a.look.h * 0.62;
    wear(s, a, 'chest', 'timer', (b) => {
      b.use(mat(null, { rough: 0.4 }), '#e8dcc0');
      b.tube(
        [
          [0.075, y + 0.2, 0.02],
          [0.06, y + 0.1, z - 0.012],
          [0, y - 0.045, z + 0.012],
          [-0.06, y + 0.1, z - 0.012],
          [-0.075, y + 0.2, 0.02],
        ],
        0.0028,
        5,
      );
      b.col('#d8483a')
        .push()
        .t(0, y - 0.075, z + 0.016)
        .rx(Math.PI / 2 - 0.08);
      b.cyl(0, -0.012, 0, 0.032, 0.032, 0.02, 18);
      b.col('#f4eee0').cyl(0, 0.008, 0, 0.026, 0.024, 0.008, 18);
      b.col('#2a2a2a').box(0, 0.0165, 0.004, 0.004, 0.003, 0.03);
      b.pop();
    });
  },
  here: (c) => baked(c, (b) => T.pie(b, 'blueberry')),
  talk(c) {
    const me = asker(c);
    switch (c.day) {
      case 'mon': {
        const k = flag('pie.mon');
        if (k !== 'given') return { talks: k ? [] : [errand(c)], after: "That's not getting any warmer, hon.", again: 'Go on, hon.' };
        return flag('pie.slid')
          ? { after: "Don't tell me. I saw you take the corner.", again: 'I saw you.' }
          : { after: 'Did he eat? Did he eat while you were *looking*?', again: 'But did he eat?' };
      }
      case 'tue':
        return {
          talks: saw(
            c,
            ['me', 'What did you see, Fern?'],
            ['fern', 'Over my back door. I thought, I never leave that on.'],
            ['me', 'What did you do?'],
            ['fern', 'I went to turn it off.', { after: 0.5 }],
            ['fern', 'It was off.', { after: 0.5 }],
          ),
          after: "There's coffee. Nobody has to pay for coffee today.",
          again: 'Coffee, hon.',
        };
      case 'wed':
        return {
          talks: fav('fern') < 2 ? [register(c)] : [],
          after: ['It was about the napkins, hon.', "I'll want those back sometime. There's no hurry."],
          again: 'Napkins.',
        };
      case 'fri':
        if (me === 'vic') return { after: "Was I on? I said 'pie' twice, didn't I.", again: 'Twice.' };
        if (me === 'wren')
          return {
            talks: flag('fern.wren') ? [] : [stall(c)],
            /* she did mind her, thirty-five years ago. She does not say it as if she knew */
            after: ["Go on, then. That's two each.", ENDING, 'I used to mind a girl on Thursdays. She ate the crust first, too.'],
            again: 'Eat, hon.',
          };
        return { after: ["There's plenty. There's always been plenty.", ENDING], again: 'Plenty.' };
      case 'sat':
        return {
          talks: fav('fern') < 3 ? [five(c)] : [],
          after: 'I always told it as the last time I saw her. You tell it better.',
          again: 'You tell it better.',
        };
      case 'satdusk':
        return { after: "I brought four dozen. Don't let me count them.", again: "Don't let me." };
      case 'week':
        return { after: "Four. And for once that's right.", again: 'Four.' };
    }
    return null;
  },
});
remembers('fern', 1954, ['me', 'Is this yours?'], ['fern', "That's *my* gravy. I always said it was my gravy.", { after: 0.8 }]);
remembers('fern', 1962, ['fern', 'I told her nobody can carry four plates.'], ['fern', 'She carried four.', { after: 0.6 }]);
/* the season knew her before she had a file of her own */
CAST.fern = TOWN.fern.look;
LIGHTS.fern = {
  order: 15,
  story: 'fern',
  full: 3,
  line: (n = fav('fern')) =>
    n >= 3 ? "The Heron's lit, sign and all. I've put four in." : "The diner's lit, sign and all. I'm putting coffee on. I don't know who for.",
};

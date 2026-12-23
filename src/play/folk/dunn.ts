// POSY, 6, AND HER MOTHER MARLENE DUNN, 34. They came two years ago, for Linnea Maki's job at the clinic, and rent the Halvorsens' house next door.
// Posy wants one grown-up to look where she points. Mrs. Dunn wants to give a bag back, and will not say that she has looked in it.
// What nobody says either: she is the night nurse who calls Vic (callers.ts), from the desk by the window. "I'm on at seven."
//
// fav('dunn')     1  Wednesday: the bag from the locker has been offered, and answered
//                 2  Saturday: the pie from all of nights
// dunn.bag        'open' | 'home' | 'keep' | 'given'   opened it there | took it home shut | "could you keep it one more day?" | kept, and handed over on Saturday
// posy.looked     true        somebody looked where she pointed
// posy.crack      true        Toby has told her what it is like past the crack
// pie.dunn        true        Toby has it
// dunn.hands      true        she has warmed Wren's hands
// The list from the bag is a find: `dunn-list`.
import { advance, fav, flag, has, keep, setFlag } from '../state';
import { neighbours, LIGHTS, type Ctx } from './who';
import { define, FINDS, ofKind, show } from '../finds';
import { LOCALS, plain, VOICE } from '../../actors/cast';
import type { Look, Painter } from '../../actors/character';
import { V } from '../../core/util';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { F, fit, paint } from '../../kit/signs';
import { asker, lookAt, overheard, steps, type Telling } from './telling';
import { beside, give, paperBag, pie, sandwich } from './carried';

export const DUNN = {
  /** Tuesday, on the shore, to Ada */
  tue: { posy: "It didn't have any moths.", dunn: "She was in bed by seven. She says she wasn't." },
  /** Friday, second hour, to Vic. She has the words from the radio and does not notice */
  vic: "I'm on at midnight. I just like the company.",
  posy: { light: "It's on! I did it. I got the stool.", moths: "It's on! I got the *stool*. Mine's the one with the moths." },
  light: { helped: 'Every window on the lake side. I asked the patients. They got up.', plain: "Second floor. It's only the desk lamp." },
};
define({
  id: 'dunn-list',
  kind: 'note',
  ep: 3,
  name: "Mom's list",
  text: 'Bread, stamps, bulb. She was going to come *home* and put the bulb in.',
  hint: 'Next door has had something of ours for two years.',
  ratio: 0.62,
  art: (g, w, h) => {
    g.fillStyle = '#efe6d2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(80,110,150,.25)';
    for (let i = 3; i < 17; i++) g.fillRect(0, (i * h) / 17, w, 1.6);
    g.fillStyle = '#4a7a6a';
    fit(g, 'MARROW CLINIC', w * 0.08, h * 0.07, w * 0.6, 20, F.ov, 800, 'left');
    g.fillStyle = 'rgba(60,50,40,.7)';
    fit(g, 'second floor', w * 0.08, h * 0.115, w * 0.5, 15, F.ov, 600, 'left');
    g.fillStyle = '#28376a';
    ['bread', 'stamps', 'bulb (60, clear)'].forEach((x, i) => {
      g.save();
      g.translate(w * 0.12, h * (0.265 + i * 0.118));
      g.rotate(-0.025 + i * 0.012);
      fit(g, x, 0, 0, w * 0.8, 40, F.mk, 400, 'left');
      g.restore();
    });
    /* folded in four, and once more */
    g.fillStyle = 'rgba(90,70,40,.16)';
    g.fillRect(w * 0.5, 0, 2.5, h);
    g.fillRect(0, h * 0.5, w, 2.5);
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fillRect(w * 0.5 + 3, 0, 2, h);
  },
});

const list = async (t: Telling) => {
  if (!has('dunn-list')) await show(t.s, FINDS.get('dunn-list')!, true);
};
// ---------- Posy
const crack = async (t: Telling) => {
  const kid = t.or('toby');
  await t.lines(
    ['posy', "I'm allowed up to this crack. This one. Not *that* one."],
    [kid, 'What happens at that one?'],
    ['posy', "I don't know. I'm not *allowed*.", { to: kid }],
    [kid, "I've been past it. It's more sidewalk."],
    ['posy', '...Is it good?', { to: kid }],
    [kid, "It's okay.", { after: 0.6 }],
  );
};
const houses = async (t: Telling) => {
  await t.lines(
    ['posy', "That's yours. It has the light."],
    ['me', "Which one's you?"],
    ['posy', "I can't draw ours. It's the Halvorsens'.", { after: 0.5 }],
  );
};
/** somewhere to look: the lamp that nobody put there, if the level has one, otherwise the nearest lamp that is not lit */
const low = (c: Telling) => {
  const w = c.s.w,
    x = w.obj.extraLamp,
    p = x?.top || x?.p || x?.position || (x?.isVector3 ? x : null);
  if (p) return V(p.x, p.y, p.z);
  const l = ((w.obj.main || []) as { p: { x: number; y: number; z: number } }[]).map((q) => V(q.p.x, q.p.y, q.p.z));
  return l.sort((a, b) => a.distanceTo(c.a.pos) - b.distanceTo(c.a.pos))[1] || V(c.a.pos.x + 9, 4, c.a.pos.z + 6);
};
const wave = async (t: Telling) => {
  const { s, a } = t;
  await t.lines(['posy', "Mom said don't wave at cars. It isn't a car."]);
  const k = await t.ask(['Look where she is pointing.', "There's nobody there, Posy."]);
  if (k === 1) return void (await t.lines(['posy', "That's what Mom said.", { after: 0.5 }]));
  setFlag('posy.looked');
  const L = low(t),
    d = L.clone().sub(a.pos).setY(0).normalize();
  a.do('point');
  a.lookAt(L);
  t.here('me')!.lookAt(L);
  lookAt(s, L, V(a.pos.x - d.x * 1.1 + d.z * 0.5, a.pos.y + 1.0, a.pos.z - d.z * 1.1 - d.x * 0.5), 34, 9);
  await s.say('posy', 'The *low* one.');
  await s.say(t.here('me')!.id, "It's a street lamp.");
  await s.say('posy', 'It was over there yesterday.', { after: 0.7 });
  a.lookAt(t.here('me')!);
  await t.lines(['dez', '...Can we do the other side of the street?', { to: 'me' }], ['posy', 'It *bends*, though.', { after: 0.6 }]);
  /* whoever looks gets the lamp of this episode, if somebody has hidden one */
  const f = ofKind('lamp').find((x) => x.ep === 3 && !has(x.id));
  if (f) await show(s, f, true);
};
const past = async (t: Telling) => {
  await t.lines(
    ['posy', 'You went past the crack.'],
    ['me', 'A bit.'],
    ['posy', 'Was it *good?*'],
    ['me', "...I wouldn't do it twice.", { after: 0.7 }],
  );
  setFlag('posy.crack');
};
const window_ = async (t: Telling) => {
  await t.lines(['posy', "I saw you in the window. I didn't tell."], ['me', 'Why ever not?'], ['posy', 'Nobody asked me.', { after: 0.5 }]);
};
// ---------- her mother
const next = async (t: Telling) => {
  await t.lines(
    ['dunn', "You're June. June Maki."],
    ['me', '...Yes?'],
    ['dunn', "I've been meaning to come by."],
    ['me', "We're next door."],
    ['dunn', 'I know you are.', { after: 0.9 }],
    ['dunn', "Posy. That's far enough.", { to: 'posy' }],
  );
};
const bag = async (t: Telling) => {
  const { a } = t,
    me = t.here('me')!;
  await t.lines(
    ['dunn', "I've had this two years. I never knew how to ring your bell."],
    ['me', 'You just push it.'],
    ['dunn', "...It was in her locker. I've got her locker.", { after: 0.8 }],
  );
  const k = await t.ask(['Can we open it here?', "I'll take it home.", 'Could you keep it one more day?']);
  setFlag('dunn.bag', ['open', 'home', 'keep'][k]);
  if (k === 0) {
    await t.lines(
      ['dunn', "They're her outside shoes. She'd have had the white ones on. Like mine.", { after: 0.6 }],
      ['me', 'Hand cream.', { after: 0.7 }],
      ['me', "...And there's a list."],
    );
    await list(t);
    await t.lines(['dez', "Clear. That's what your dad always...", { to: 'me' }], ['me', 'I know.', { to: 'dez', after: 0.6 }]);
    a.drop('R');
  }
  if (k === 1) {
    a.drop('R');
    give(me, 'L', paperBag({ name: 'L. MAKI' }), {});
    await t.lines(['dunn', "There's a list. On top.", { after: 0.9 }], ['dunn', "...I imagine it's on top."]);
    keep('dunn-list');
    t.s.bg(
      (async () => {
        await t.s.wait(40);
        me.drop('L');
      })(),
    );
  }
  if (k === 2) await t.lines(['dunn', "I can keep it as long as you like. I'm good at it.", { after: 0.7 }]);
  advance('dunn', 1);
};
const hands = async (t: Telling) => {
  await t.lines(
    ['dunn', 'Your hands are like ice. Give them here.', { g: 'offer' }],
    ['me', "They're always like that."],
    ['dunn', "I'm a nurse. Nobody's hands are *always* like that.", { after: 1.2 }],
    ['me', 'My mother does it that way. With the thumbs.'],
    ['dunn', "It's the only way there is.", { after: 0.8 }],
  );
  setFlag('dunn.hands');
};
const nights = async (t: Telling) => {
  await t.lines(
    ['dunn', "It's from all of nights."],
    ['me', 'What are nights?'],
    ['dunn', "The people who are up when you're not."],
    ['me', "There's a bandage on it."],
    [t.here('posy') ? 'posy' : 'dunn', t.here('posy') ? 'It was *hurt*.' : 'Somebody took that very seriously.', { to: 'me', after: 0.6 }],
  );
  advance('dunn', 2);
  setFlag('pie.dunn');
};
const kept = async (t: Telling) => {
  await t.lines(['dunn', 'You said one more day. That was Wednesday.', { to: 'june' }], ['june', "I'll take it now.", { after: 0.6 }]);
  await list(t);
  await t.lines(['june', 'She was going to the *store*.', { to: 'me', after: 0.8 }]);
  setFlag('dunn.bag', 'given');
};

/** what a nurse has on under her coat: white, with a watch pinned to it */
const uniform: Painter = (g, w, h, r) => {
  plain('#eeebe2', 0.1)(g, w, h, r);
  g.strokeStyle = 'rgba(120,130,140,.5)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(w * 0.5, 0);
  g.lineTo(w * 0.5, h);
  g.stroke();
  g.fillStyle = '#c8ccd0';
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(w * 0.507, h * (0.12 + i * 0.13), 4, 0, 7);
    g.fill();
  }
  g.fillStyle = '#b8924a';
  g.beginPath();
  g.arc(w * 0.585, h * 0.27, 9, 0, 7);
  g.fill();
  g.fillStyle = '#f6f2e6';
  g.beginPath();
  g.arc(w * 0.585, h * 0.27, 6.5, 0, 7);
  g.fill();
};
const mother: Look = {
  name: 'Mrs. Dunn',
  h: 1.66,
  age: 34,
  fem: 0.8,
  build: 0.98,
  skin: '#c98f68',
  blush: '#b06a50',
  eye: '#4a3424',
  brow: '#2a1e18',
  nose: 0.98,
  lips: '#a85a4c',
  hair: { s: 'pony', c: '#2a1e18' },
  top: { p: uniform, fit: 0.35, collar: 'shirt', collarC: '#eeebe2', hem: -0.1 },
  jacket: { p: plain('#5b6f7c'), sp: plain('#5b6f7c'), fit: 0.85, open: 0.42, collar: 'hood', collarC: '#c9b48c', hem: -0.3 },
  skirt: { p: uniform, len: 0.25, flare: 0.045 },
  pants: { p: plain('#efe9dd', 0.05), fit: 0 },
  shoes: { c: '#f2efe6', sole: '#e2dccb', t: 'shoe' },
  lod: 0.62,
  seed: 5011,
};
/** four houses on a sidewalk, one of them with a light */
const chalk = (b: Builder) => {
  b.use(CHALK(), '#ffffff');
  b.push().rx(-Math.PI / 2);
  b.pic(0, 0, 0.004, 1.5, 0.75);
  b.pop();
};
const CHALK = () =>
  mat(null, {
    map: paint('posyhouses', 512, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.lineCap = 'round';
      const C = ['#e8b0b8', '#a8c8d8', '#f0e8d8', '#b8d0a0'];
      const q = (x: number) => x + ((Math.sin(x * 12.9) * 43758) % 3);
      for (let i = 0; i < 4; i++) {
        const x = 26 + i * 122,
          y = 226 - (i % 2) * 8;
        g.strokeStyle = C[i];
        for (let k = 0; k < 2; k++) {
          g.lineWidth = 5 - k * 2;
          g.beginPath();
          g.moveTo(q(x), q(y));
          g.lineTo(q(x + 2), q(y - 82));
          g.lineTo(q(x + 44), q(y - 132 + k * 3));
          g.lineTo(q(x + 88), q(y - 80));
          g.lineTo(q(x + 86), q(y));
          g.closePath();
          g.stroke();
        }
        g.strokeRect(x + 34, y - 38, 18, 38);
        if (i === 1) {
          g.fillStyle = '#ffd84a';
          g.beginPath();
          g.arc(x + 70, y - 46, 13, 0, 7);
          g.fill();
          g.strokeStyle = '#ffd84a';
          for (let r = 0; r < 9; r++) {
            g.beginPath();
            g.moveTo(x + 70 + Math.cos(r * 0.7) * 18, y - 46 + Math.sin(r * 0.7) * 18);
            g.lineTo(x + 70 + Math.cos(r * 0.7) * 31, y - 46 + Math.sin(r * 0.7) * 31);
            g.stroke();
          }
        }
      }
    }),
    rough: 1,
    transparent: true,
    key: 'posychalk',
  } as any);

neighbours(
  {
    id: 'posy',
    name: VOICE.posy.n,
    job: 'Six. Lives next door. Waves at things.',
    c: VOICE.posy.c,
    p: VOICE.posy.p,
    light: 1,
    look: LOCALS.posy,
    days: {
      mon: { at: 'chalk', or: [-60, -17.6], yaw: 0.4, do: 'chalk' },
      tue: { at: [5.2, -8.8], yaw: 0, do: 'watch' },
      wed: { at: [-52.4, -16.9], yaw: 0.6, do: 'wave' },
      fri: { at: [15.4, -13.1], yaw: Math.PI, do: 'stand' },
      sat: { at: [-1.6, -17.1], yaw: 0.5, do: 'stand' },
      week: { at: [15.4, -13.1], yaw: 0.4, do: 'stand' },
    },
    dress: ({ s, a, day }) => {
      if (day === 'wed') give(a, 'L', sandwich(), { up: 0.7 });
      if (day !== 'mon') return;
      a.an.mode = 'kneel';
      beside(s.w, a, -0.1, 0.72, chalk, 0.1);
    },
    here: (c) => {
      if (c.day === 'wed') overheard(c, 'posy lake', [['posy', 'Mom, is he in the lake?'], ['dunn', '...Eat your sandwich.']], 7); // prettier-ignore
    },
    talk: (c: Ctx) => {
      switch (c.day) {
        case 'mon':
          return {
            talks: steps(c, ['posy crack', true, crack, ['toby']], ['posy houses', true, houses]),
            after: 'You can walk on it. Not on the *light*.',
          };
        case 'tue':
          return { talks: [], after: DUNN.tue.posy };
        case 'wed':
          return { talks: steps(c, ['posy wave', !flag('posy.looked'), wave, ['dez']]), after: "It doesn't wave back. It sort of leans." };
        case 'fri':
          if (asker(c) !== 'wren') return { talks: [], after: "I get to stay up till they're all *lit*." };
          return { talks: steps(c, ['posy window', true, window_]), after: "I'm not allowed past the lanterns. It's a new crack." };
        case 'sat':
          return { talks: steps(c, ['posy past', !flag('posy.crack'), past]), after: 'I waved at you on the poster. Every day.' };
        case 'week':
          return {
            talks: [],
            after: ["The low one's gone. I looked under everything.", ...(fav('dunn') ? ['I drew ours. It has a door now.'] : [])],
          };
      }
      return null;
    },
  },
  {
    id: 'dunn',
    name: VOICE.dunn.n,
    job: "Nurse. Posy's mother. Lives in what everybody still calls the Halvorsens' house.",
    c: VOICE.dunn.c,
    p: VOICE.dunn.p,
    light: 'clinic',
    look: mother,
    days: {
      mon: { at: [-61.3, -18.3], yaw: 0.7, do: 'watch' },
      tue: { at: [4.1, -9.6], yaw: 0.2, do: 'stand' },
      wed: { at: 'bench1.b', or: [-46.58, 0.14, -18.5], yaw: 0, do: 'sit' },
      fri: { at: [16.7, -13.1], yaw: Math.PI, do: 'stand' },
      sat: { at: [-2.7, -17.4], yaw: 0.4, do: 'stand' },
      week: { at: [16.7, -13.1], yaw: -0.3, do: 'stand' },
    },
    dress: ({ a, day }) => {
      if (day === 'wed') {
        const k = flag('dunn.bag');
        if (!k || k === 'keep') give(a, 'R', paperBag({ name: 'L. MAKI' }), {});
      }
      if (day === 'sat') give(a, 'R', pie('bandage'), { up: 2.0, at: [0.14, 0, 0.06], carry: 'loop' });
    },
    talk: (c: Ctx) => {
      const k = flag('dunn.bag');
      switch (c.day) {
        case 'mon':
          return { talks: steps(c, ['dunn next', true, next]), after: "Tell your dad... No. I'll come by." };
        case 'tue':
          return { talks: [], after: DUNN.tue.dunn };
        case 'wed':
          return {
            talks: steps(c, ['dunn bag', fav('dunn') < 1, bag, ['dez']]),
            after: "I'm on at seven. It's the desk by the window. If you ever can't sleep.",
          };
        case 'fri':
          if (asker(c) === 'vic') return { talks: [], after: DUNN.vic };
          return {
            talks: steps(c, ['dunn hands', asker(c) === 'wren' && !flag('dunn.hands'), hands]),
            after: 'Get something hot into you. I mean that.',
          };
        case 'sat':
          return {
            talks: steps(c, ['dunn nights', fav('dunn') < 2, nights], ['dunn kept', k === 'keep' && !!c.s.get('june'), kept]),
            after: "Don't eat the bandage.",
          };
        case 'week':
          return {
            talks: [],
            after: ['They put me on days. I keep waking up for it.', ...(k ? ['Your father rang *my* bell. He asked how you push it.'] : [])],
          };
      }
      return null;
    },
  },
);
LIGHTS.posy = { who: 'posy', light: 1, order: 0, known: () => true, line: () => (flag('posy.looked') ? DUNN.posy.moths : DUNN.posy.light) };
LIGHTS.dunn = {
  who: 'dunn',
  light: 'clinic',
  order: 30,
  known: () => fav('dunn') >= 1,
  line: () => (fav('dunn') >= 1 ? DUNN.light.helped : DUNN.light.plain),
};

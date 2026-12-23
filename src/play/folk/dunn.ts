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
// The list from the bag is a find: `dunn-list`. At the bottom of the bag is one of the thirty-six, if there are any: `keep-1984`, their mother's badge.
import { advance, fav, flag, has, keep, setFlag } from '../state';
import { neighbours, LIGHTS, type Ctx } from './who';
import type { Says } from '../talk';
import { define, FINDS, ofKind } from '../finds';
import { LAMP_STEPS } from '../finds/lamp';
import type { Dir } from '../../story/director';
import type { Actor } from '../../actors/actor';
import { LOCALS, plain, VOICE } from '../../actors/cast';
import type { Look, Painter } from '../../actors/character';
import { V } from '../../core/util';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { F, fit, paint } from '../../kit/signs';
import { asker, lookAt, overheard, recall, remembers, steps, type Telling } from './telling';
import { beside, carryFlat, give, lap, looks, paperBag, pie, sandwich, takes, together } from './carried';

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
/** the lamp that nobody put there (src/play/finds/lamp.ts): the glass of it */
const low = (c: Pick<Ctx, 's'>) => {
  const top = c.s.w.obj.extraLamp?.top as { x: number; y: number; z: number } | undefined,
    [x, z] = LAMP_STEPS.find((l) => l.day === 'wed')!.at;
  return top && Math.hypot(top.x - x, top.z - z) < 6 ? V(top.x, top.y, top.z) : V(x, 4.2, z - 0.7);
};
/** what a nurse carries home for two years: it stands on the bench beside her, and on Saturday at her feet */
const standBag = (s: Dir, a: Actor, x: number, z: number, y?: number) =>
  (s.w.obj.dunnBag = beside(s.w, a, x, z, (b) => (b.push().t(0, 0.24, 0), paperBag({ name: 'L. MAKI' })(b), b.pop()), 0.12, y));
/** June has it now, and it goes home with her */
const takeBag = (s: Dir, who?: Actor) => {
  s.w.obj.dunnBag?.removeFromParent();
  s.w.obj.dunnBag = null;
  if (!who) return;
  give(who, 'L', paperBag({ name: 'L. MAKI' }), { as: 'bucket' });
  s.bg(s.wait(45).then(() => who.drop('L')));
};
const wave = async (t: Telling) => {
  const { s, a } = t;
  await t.lines(['posy', "Mom said don't wave at cars. It isn't a car."]);
  const k = await t.ask(['Look where she is pointing.', "There's nobody there, Posy."]);
  if (k === 1) return void (await t.lines(['posy', "That's what Mom said.", { after: 0.5 }]));
  setFlag('posy.looked');
  const L = low(t),
    d = L.clone().sub(a.pos).setY(0).normalize(),
    m = t.here('me')!;
  /* over her shoulder, down the whole street; then as near as a long lens gets, with the honest ones behind it */
  a.face(L);
  a.do('point');
  a.lookAt(L);
  m.lookAt(L);
  lookAt(
    s,
    V(a.pos.x + d.x * 20, 2.6, a.pos.z + d.z * 20),
    V(a.pos.x - d.x * 1.5 + d.z * 0.55, a.pos.y + 1.15, a.pos.z - d.z * 1.5 - d.x * 0.55),
    34,
    9,
  );
  await s.say('posy', 'The *low* one.', { pri: 1 });
  await s.wait(0.5);
  lookAt(s, V(L.x, L.y - 1.3, L.z), V(L.x - d.x * 17 - d.z * 2.4, 1.5, L.z - d.z * 17 + d.x * 2.4), 20, 9);
  await s.say(m.id, "It's a street lamp.", { pri: 1 });
  await s.say('posy', 'It was over there yesterday.', { pri: 1, after: 0.9 });
  a.face(m);
  a.lookAt(m);
  await t.lines(['dez', '...Can we do the other side of the street?', { to: 'me' }], ['posy', 'It *bends*, though.', { after: 0.6 }]);
  /* whoever looks gets the lamp of this episode, if somebody has hidden one */
  const f = ofKind('lamp').find((x) => x.ep === 3 && !has(x.id));
  if (f) await t.find(f.id);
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
/** their loon travels (src/play/finds/loon.ts). It came with the house, like everything else they have */
const loon: [string, string][] = [['me', "Your loon isn't on your roof."], ['posy', 'He goes out.']]; // prettier-ignore
const met = () => ofKind('loon').some((f) => has(f.id));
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
  const { s, a } = t,
    me = t.here('me')!;
  await t.detail('dunn', [-0.45, 0.62, 0.06], [-0.05, 1.05, 1.15], 1.3, 30);
  await t.lines(
    ['dunn', "I've had this two years. I never knew how to ring your bell."],
    ['me', 'You just push it.'],
    ['dunn', "...It was in her locker. I've got her locker.", { after: 0.8 }],
  );
  const k = await t.ask(['Can we open it here?', "I'll take it home.", 'Could you keep it one more day?']);
  setFlag('dunn.bag', ['open', 'home', 'keep'][k]);
  if (k === 0) {
    await t.detail('dunn', [-0.45, 0.62, 0.06], [-0.2, 1.2, 0.75], 1, 30);
    await t.lines(
      ['dunn', "They're her outside shoes. She'd have had the white ones on. Like mine.", { after: 0.6 }],
      ['me', "Hand cream. ...And there's a list."],
    );
    await t.find('dunn-list');
    await t.lines(['dez', "Clear. That's what your dad always...", { to: 'me' }], ['me', 'I know.', { to: 'dez', after: 0.6 }]);
    if (FINDS.has('keep-1984')) {
      await t.find('keep-1984');
      if (!flag('recall.1984')) await recall(t, 1984, ...FROG);
    }
    takeBag(s, me);
  }
  if (k === 1) {
    takeBag(s, me);
    await t.lines(['dunn', "There's a list. On top.", { after: 0.9 }], ['dunn', "...I imagine it's on top."]);
    /* what lies at the very bottom she finds by herself (src/play/finds/remember.ts) */
    keep('dunn-list');
  }
  if (k === 2) await t.lines(['dunn', "I can keep it as long as you like. I'm good at it.", { after: 0.7 }]);
  advance('dunn', 1);
  a.lookAt(null);
};
const FROG: [string, string, { after: number }?][] = [
  ['dunn', "There's an old man on two who still asks for the nurse with the frog."],
  ['dunn', "I tell him it's her night off.", { after: 0.9 }],
];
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
  await t.lines(['dunn', "It's from all of nights."], ['me', 'What are nights?'], ['dunn', "The people who are up when you're not."]);
  takes(t, pie('bandage'));
  await t.lines(
    ['me', "There's a bandage on it."],
    [t.here('posy') ? 'posy' : 'dunn', t.here('posy') ? 'It was *hurt*.' : 'Somebody took that very seriously.', { to: 'me', after: 0.6 }],
  );
  advance('dunn', 2);
  setFlag('pie.dunn');
};
const kept = async (t: Telling) => {
  await t.lines(['dunn', 'You said one more day. That was Wednesday.', { to: 'june' }], ['june', "I'll take it now.", { after: 0.6 }]);
  takeBag(t.s, t.here('june'));
  await t.find('dunn-list');
  await t.lines(['june', 'She was going to the *store*.', { to: 'me', after: 0.8 }]);
  await t.find('keep-1984');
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
const mother: Look = looks({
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
  hair: { s: 'pony', c: '#2a1e18', c2: '#3e2c22' },
  top: { p: uniform, fit: 0.35, collar: 'shirt', collarC: '#eeebe2', hem: -0.1 },
  jacket: { p: plain('#5b6f7c'), sp: plain('#5b6f7c'), fit: 0.85, open: 0.42, collar: 'hood', collarC: '#c9b48c', hem: -0.3 },
  skirt: { p: uniform, len: 0.25, flare: 0.045 },
  pants: { p: plain('#efe9dd', 0.05), fit: 0 },
  shoes: { c: '#f2efe6', sole: '#e2dccb', t: 'shoe' },
  lod: 0.62,
  seed: 5011,
  /* two years of nights */
  face: { jaw: 0.92, chin: 0.1, cheek: 0.5, bone: 0.3, ridge: 0.2, nose: 0.94, noseW: 1.08, noseL: -0.1, tip: 0.3, bridge: 0.15, bump: 0, eyeR: 1.08, tilt: 0.05, hood: 0.08, bag: 0.45, tired: 0.7, mouth: 1.04, upLip: 1.15, loLip: 1.2, ear: 0.96, earOut: 0.1, browT: 0.75, browY: 0.006, browA: 0.08, lines: 0.12, ruddy: 0.1, mole: null }, // prettier-ignore
  rest: { bi: 0.28, bo: -0.05, up: [0.12, 0.05], lid: 0.16 },
  manner: { hands: 0.4, head: 0.8, side: 'R', habit: ['watch', 'yawn'], stance: 'folded' },
});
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
    who: 'from next door',
    light: 1,
    look: looks({
      ...LOCALS.posy,
      /* one front tooth is only halfway down, and she has shown it to everybody */
      face: { jaw: 1.02, chin: -0.5, cheek: 1.3, nose: 0.64, noseW: 1, noseL: -1, tip: 1, bridge: 0, eyeR: 1.12, tilt: 0.05, hood: -0.03, mouth: 1, upLip: 1, loLip: 1.05, ear: 1.02, earOut: 0.35, browT: 0.75, browY: 0.012, browA: 0.08, ruddy: 0.5, tired: 0, gap: [1, 0.45] }, // prettier-ignore
      rest: { bi: 0.15, bo: 0.25, up: 0.12, lid: -0.14 },
      manner: { hands: 0.9, head: 1.4, side: 'both', habit: ['bounce', 'scuff'], stance: 'fidget' },
    }),
    days: {
      mon: { at: 'chalk', or: [-60, -17.6], yaw: 0.4, do: 'chalk' },
      tue: { at: [5.2, -8.8], yaw: 0, do: 'watch' },
      /* beside the bench her mother sits on, and what she waves at is a hundred steps down the street */
      wed: { at: [-46.0, -17.8], yaw: 1.42, do: 'wave' },
      fri: { at: [15.4, -13.1], yaw: Math.PI, do: 'stand' },
      sat: { at: [-1.6, -17.1], yaw: 0.5, do: 'stand' },
      week: { at: [15.4, -13.1], yaw: 0.4, do: 'stand' },
    },
    dress: ({ s, a, day }) => {
      if (day === 'wed') give(a, 'L', sandwich(), { as: 'sandwich' });
      if (day === 'tue' || day === 'fri' || day === 'week') together(s, 'posy', 'dunn');
      if (day !== 'mon') return;
      a.an.mode = 'kneel';
      beside(s.w, a, -0.1, 0.72, chalk, 0.1);
    },
    here: (c) => {
      if (c.day === 'wed') overheard(c, 'posy lake', [['posy', 'Mom, is he in the lake?'], ['dunn', '...Eat your sandwich.']], 7); // prettier-ignore
    },
    talk: (c: Ctx): Says | null => {
      switch (c.day) {
        case 'mon':
          return {
            talks: [...steps(c, ['posy crack', true, crack, ['toby']], ['posy houses', true, houses]), ...(met() ? [loon] : [])],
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
            talks: met() ? [loon] : [],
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
    who: VOICE.dunn.who,
    light: 'clinic',
    look: mother,
    days: {
      mon: { at: [-61.3, -18.3], yaw: 0.7, do: 'watch' },
      tue: { at: [4.35, -9.0], yaw: 0.1, do: 'stand' },
      wed: { at: 'bench1.b', or: [-46.58, 0.14, -18.5], yaw: 0, do: 'sit' },
      fri: { at: [16.35, -13.1], yaw: Math.PI, do: 'stand' },
      sat: { at: [-2.7, -17.4], yaw: 0.4, do: 'stand' },
      week: { at: [16.35, -13.1], yaw: 0.2, do: 'stand' },
    },
    dress: ({ s, a, day }) => {
      const k = flag('dunn.bag');
      if (day === 'wed' && (!k || k === 'keep')) standBag(s, a, -0.45, 0.04, 0.45);
      /* straight from the night shift: her coat over her knees */
      if (day === 'wed') lap(s, a, [0], { wide: 0.31, drop: 0.36, cloth: '#6b3f45' });
      if (day === 'sat' && k === 'keep') standBag(s, a, 0.34, 0.12);
      if (day === 'sat' && !flag('pie.dunn')) carryFlat(s, a, pie('bandage'));
    },
    talk: (c: Ctx): Says | null => {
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
remembers('posy', 1965, ['me', '"Loon, one. On a roof?"'], ['posy', "That's *ours*!", { after: 0.7 }]);
remembers('dunn', 1984, ...FROG);
LIGHTS.posy = { who: 'posy', light: 1, order: 0, known: () => true, line: () => (flag('posy.looked') ? DUNN.posy.moths : DUNN.posy.light) };
LIGHTS.dunn = {
  who: 'dunn',
  light: 'clinic',
  order: 30,
  /* her story has two steps */
  full: 2,
  known: () => fav('dunn') >= 1,
  line: () => (fav('dunn') >= 1 ? DUNN.light.helped : DUNN.light.plain),
};

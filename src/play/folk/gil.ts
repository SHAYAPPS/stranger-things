// DEPUTY GIL ARSENAULT, 29. He makes two sandwiches every morning. He wants somebody to say that it was not his fault, and he will not ask.
// What he will not say: that he told his friend Danny Pruett about the good spot by the lake.
//
// fav('gil')      1  Monday: Toby got the second sandwich
//                 2  Wednesday: found asleep with half the posters still on his knees
//                 3  Saturday: at the ladder, he has said it
// gil.coat        'coat' | 'wake' | 'side'   what June did: put his coat over him | woke him | took the posters and did the other side of the street
// gil.poles       number      how many she put up on that side (nothing depends on all of them)
// gil.thanked     true        he has talked about it on Friday
// gil.said        'went' | 'spot' | 'ladder'   what Toby answered: I'd have gone anyway | was it a good spot? | you want me to hold the ladder?
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { advance, fav, flag, has, setFlag } from '../state';
import { neighbours, LIGHTS, type Ctx } from './who';
import { ofKind } from '../finds';
import { CAST, VOICE } from '../../actors/cast';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import { V } from '../../core/util';
import { asker, aside, steps, type Telling } from './telling';
import { beside, coat, coatOver, give, ladder, poster, posters, sandwich } from './carried';

export const GIL = {
  /** Tuesday, on the shore: he will not stand where the tent was */
  tue: "I'll take the other end, Chief. If it's the same to you.",
  mon: 'Stay off the dock, all right? ...I say that to everybody.',
  /** Friday, second hour, to Vic */
  vic: "I've got the barrier. It's a good barrier.",
  /** Saturday evening, when people stand up in the lanes; and afterwards, to Ada */
  league: 'Pruett. Daniel. I was going out there Sunday with the coffee. I had my boots on.',
  sat: 'Do I sit down now, Chief? Is that how it goes?',
  week: {
    coat: 'Nora says it was you with the coat. I would have guessed, but I was asleep.',
    side: "You folded the corners over so they wouldn't tear. I looked.",
    wake: 'They stopped, by the way. My hands. Thursday. I was tying my shoe.',
  } as Record<string, string>,
  light: {
    helped: "This one's for Danny Pruett. Twenty-six. He'd want it spelled *right*.",
    plain: 'Deputy Arsenault. I have got the light bar on. Do you want the siren?',
  },
};
/** the sandwich tin from below, whatever the finds call it */
const tin = () => ofKind('keep').find((f) => /sandwich|lunch/i.test(f.name + ' ' + f.id) && has(f.id));

const mon = async (t: Telling) => {
  const kid = t.or('toby');
  await t.lines(
    ['gil', 'I made two. I always make two.'],
    ['gil', "Which of you's hungrier?"],
    [kid, 'What kind is it?'],
    ['gil', 'Cheese and pickle.', { to: kid }],
    [kid, 'What *kind* of pickle?'],
    ['gil', '...The good kind.', { to: kid, g: 'offer' }],
  );
  const o = t.here(kid)!;
  t.a.drop('L');
  give(o, 'R', sandwich(), { up: 1.3 });
  A.sfx('paper', { v: 0.4 });
  t.s.bg(
    (async () => {
      await t.s.wait(45);
      o.drop('R');
    })(),
  );
  await t.lines(['me', "Who's it for when we're not here?"], ['gil', 'Somebody usually turns up.', { after: 0.7 }]);
  advance('gil', 1);
};

/** the lake side of Main Street: one lamp post after another, from the lanes down to the church */
const POLES = [52.2, 21, -10.2, -41.4];
function otherSide(s: Dir) {
  const w = s.w,
    main = ((w.obj.main || []) as { p: { x: number; z: number } }[]).filter((l) => l.p.z > -12).map((l) => l.p.x),
    xs = (main.length > 2 ? main : POLES).slice().sort((a, b) => b - a);
  let n = 0;
  xs.forEach((x, i) => {
    s.side(
      [x, 1.25, -7.2],
      'Tape one up',
      () => {
        w.scene.add(poleSheet(x));
        A.sfx('paper', { v: 0.5 });
        setFlag('gil.poles', ++n);
        if (n === 1) s.bg((async () => (await s.say('dez', 'Is it straight?'), await s.say('june', "It's straight. *He's* crooked.")))());
        if (n === xs.length) aside(s, 'dez', "He's going to think he did it asleep.");
      },
      { r: 1.7, h: 0, id: 'pole' + i },
    );
  });
}
const poleSheet = (x: number) => {
  const b = new Builder(),
    g = new THREE.Group();
  poster(0.27)(b);
  b.build(g);
  g.position.set(x, 1.5, -7.6 + 0.085);
  return g;
};

const wed = async (t: Telling) => {
  const { s, a } = t;
  await t.lines(['dez', "He's been up since Monday.", { whisper: true }], ['me', "He's still got half the stack.", { whisper: true }]);
  const k = await t.ask(['Put his coat over him.', 'Wake him up.', 'Take the posters. Do the other side.']);
  setFlag('gil.coat', ['coat', 'wake', 'side'][k]);
  if (k === 0) {
    lap(s, a, 'coat');
    await t.detail('gil', [0, 0.95, 0.3], [0.9, 1.35, 1.5], 1.6, 36);
    await t.lines(
      ['gil', 'Take the big tent.', { whisper: true, after: 1.2 }],
      ['dez', 'What tent?', { whisper: true, to: 'me' }],
      ['me', 'Come on.', { whisper: true, to: 'dez' }],
    );
  }
  if (k === 1) {
    await t.lines(['me', 'Gil.']);
    a.an.mode = 'sit';
    await t.lines(
      ['gil', "I'm *up*, Chief."],
      ['me', "It's June."],
      ['gil', "I've done this side. I'll do the other side when my hands stop."],
      ['me', 'Stop what?', { after: 0.9 }],
      ['gil', "They'll stop."],
    );
  }
  if (k === 2) {
    lap(s, a, 'none');
    await t.lines(['dez', "That's police property.", { whisper: true, to: 'me' }], ['me', "It's Toby.", { whisper: true, to: 'dez', after: 0.6 }]);
    otherSide(s);
  }
  advance('gil', 2);
};
const fri = async (t: Telling) => {
  await t.lines(
    ['gil', 'You with somebody?'],
    ['me', "I'm with the girl with the tape deck."],
    ['gil', 'Stick with her. She sticks.', { after: 0.6 }],
  );
};
const fri2 = async (t: Telling) => {
  const k = flag('gil.coat');
  if (k === 'coat')
    await t.lines(
      ['gil', "Somebody put my coat on me, Wednesday. I've been asking around."],
      ['me', "It wasn't me."],
      ['gil', 'No. It was somebody who does it a lot.', { after: 0.5 }],
    );
  else if (k === 'side')
    await t.lines(
      ['gil', "Somebody did the whole other side for me. I thought I'd done it asleep."],
      ['me', 'Had you?'],
      ['gil', "They were straight. It wasn't me.", { after: 0.5 }],
    );
  else
    await t.lines(
      ['gil', 'I put up forty of those. I know what he looks like better than my own face.'],
      ['me', 'What does he look like?'],
      ['gil', "Like he's about to ask you something.", { after: 0.5 }],
    );
  setFlag('gil.thanked');
};
const sat = async (t: Telling) => {
  if (tin())
    await t.lines(
      ['me', "There's still a sandwich in it."],
      ['gil', 'In what?'],
      ['me', 'The tin. From down there. Next to the lamp and the boots.'],
      ['gil', 'What kind?'],
      ['me', 'Cheese and pickle.', { after: 1 }],
      ['gil', "That's mine. He took *mine*.", { after: 1.2 }],
    );
  await t.lines(['gil', 'There was a fellow went out there last year. Big boots.'], ['gil', 'I told him it was a good spot.', { after: 0.8 }]);
  const k = await t.ask(["I'd have gone anyway.", 'Was it a good spot?', 'You want me to hold the ladder?']);
  setFlag('gil.said', ['went', 'spot', 'ladder'][k]);
  if (k === 0) {
    await t.lines(['me', 'I saw a light and I went. Nobody *sent* me.', { after: 0.6 }]);
    await t.hold('june', 1.4, 'sad');
    await t.lines(['gil', '...Hold the ladder, would you.'], ['me', "I'm holding it."]);
  }
  if (k === 1)
    await t.lines(
      ['gil', 'Best on the lake. You can see the whole town from there.'],
      ['me', 'Then you told him right.', { after: 1.2 }],
      ['gil', '...Hold the ladder, would you.'],
    );
  if (k === 2)
    await t.lines(
      ['gil', "I've been up ladders all week. Nobody's asked me that."],
      ['me', "Well, I've got it."],
      ['gil', "Yeah. ...Yeah, you've got it.", { after: 0.5 }],
    );
  advance('gil', 3);
};

/** what lies on his knees and over the arm of the bench on Wednesday */
function lap(s: Dir, a: any, k: 'asleep' | 'coat' | 'none') {
  const old = s.w.obj.gilLap as THREE.Object3D[] | undefined;
  old?.forEach((o) => o.removeFromParent());
  s.w.obj.gilLap =
    k === 'coat'
      ? [beside(s.w, a, 0, 0, coatOver(), 0, 0)]
      : k === 'none'
        ? [beside(s.w, a, -0.62, 0, coat('#4a4636', 0.42, 0.6), 0.1, 0.5)]
        : [beside(s.w, a, 0.02, 0.32, posters(16), 0.12, 0.72), beside(s.w, a, -0.62, 0, coat('#4a4636', 0.42, 0.6), 0.1, 0.5)];
}
neighbours({
  id: 'gil',
  name: VOICE.gil.n,
  job: "The other half of Marrow's police.",
  c: VOICE.gil.c,
  p: VOICE.gil.p,
  light: 'lightbar',
  look: CAST.gil,
  days: {
    mon: { at: [49.9, -16.55], yaw: 0.15, do: 'eat' },
    wed: { at: 'bench4.b', or: [51.42, 0.14, -18.5], yaw: 0, do: 'doze', sits: true },
    fri: { at: 'barrier', or: [-60.6, -14.6], yaw: 1.4, do: 'stand' },
    /* up a ladder at the lamp post by Pine Star, taking the lanterns down */
    sat: { at: [36.6, 1.12, -17.13], yaw: 0, do: 'ladder' },
    satdusk: { at: 'lanes.seat4', do: 'sit' },
    week: { at: [49.9, -16.55], yaw: 0.15, do: 'eat' },
  },
  dress: ({ s, a, day }) => {
    if (day === 'mon') {
      give(a, 'R', sandwich(), { up: 1.4, carry: 'lantern' });
      if (!fav('gil')) give(a, 'L', sandwich(), {});
    }
    if (day === 'week') give(a, 'R', sandwich(), { up: 1.4, carry: 'lantern' });
    if (day === 'wed') {
      a.an.mode = 'doze';
      a.an.lean = 0.7;
      const k = flag('gil.coat');
      lap(s, a, k === 'coat' ? 'coat' : k === 'side' ? 'none' : 'asleep');
    }
    if (day === 'sat') {
      a.ground = false;
      beside(s.w, a, 0, 0, ladder(3.1, 0.2), 0, -0.98);
      a.an.reach = { L: V(a.pos.x + 0.17, a.pos.y + 1.2, a.pos.z + 0.42), R: V(a.pos.x - 0.17, a.pos.y + 1.2, a.pos.z + 0.42) };
    }
  },
  talk: (c: Ctx) => {
    const n = fav('gil'),
      k = flag('gil.coat');
    switch (c.day) {
      case 'mon':
        return { talks: steps(c, ['mon', n < 1, mon, ['toby']]), after: GIL.mon };
      case 'wed':
        return {
          talks: steps(c, ['wed', n < 2 && !k, wed, ['dez']]),
          after: k === 'wake' ? 'Go on home when it gets dark. I mean it.' : '...Two. I always make two.',
        };
      case 'fri':
        if (asker(c) !== 'wren') return { talks: [], after: GIL.vic };
        return { talks: steps(c, ['fri', true, fri], ['fri2', !!k, fri2]), after: 'Nobody goes past the barrier. ...The *lake* side of it.' };
      case 'sat':
        return { talks: steps(c, ['sat', n < 3, sat]), after: "Don't let go of it. I'm not good at the last step." };
      case 'satdusk':
        return { talks: [], after: GIL.sat };
      case 'week':
        return { talks: [], after: ['Slept nine hours. The Chief says it shows.', ...(k ? [GIL.week[k]] : [])] };
    }
    return null;
  },
});
LIGHTS.gil = {
  who: 'gil',
  light: 'lightbar',
  order: 20,
  known: () => fav('gil') >= 3,
  line: () => (fav('gil') >= 3 ? GIL.light.helped : GIL.light.plain),
  call: () => (fav('gil') >= 3 ? [['gil', GIL.light.helped]] : [['gil', GIL.light.plain], ['vic', 'No siren, Gil.']]), // prettier-ignore
};

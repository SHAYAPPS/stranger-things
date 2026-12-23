// Things to touch at Pelto's. Any scene may switch them on after opening the level: `driveinLife(s)`. Nothing here is needed to go on.
// Most of it is Ray's, because he is the one who is here in the dark; the others are here on Sunday.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import type { Drive } from '../drivein';
import { touching, type By } from '../cinema/touch';
import { FIRST_SUMMER } from './art';
import { inBar, inBooth } from './houses';
import { at, FENCE_Z, HUT, post, WALL_Z } from './plan';
/**
 * `skip`: names of things that the scene wants for itself: door bardoor bell till sign letter knot listen car swing round corner loan hotdog summers aprons lost broken
 * fence seat fix tv heights nest lever phone sheet glasses. Gives back a function that takes all of it away
 */
export function driveinLife(s: Dir, o: { skip?: string[] } = {}) {
  const D = s.w.obj as unknown as Drive,
    { say, put, clear } = touching(s, 'di-', o.skip),
    V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
    /** through somebody's eyes for as long as they talk about it */
    peek = (from: THREE.Vector3, look: THREE.Vector3, fov: number, f: () => Promise<void>) =>
      s.cut(
        async () => {
          void s.shot({ from, look, fov, dur: 30, hand: 0.5 });
          await s.wait(1.5);
          await f();
        },
        { bars: false },
      );
  // ------------------------------------------------------------------ his two doors. On Wednesday they are locked, and Ray has the key
  let keys = false;
  for (const [id, d] of [
    ['door', D.houses.booth],
    ['bardoor', D.houses.bar],
  ] as const)
    put(
      id,
      d.p,
      'The door',
      async () => {
        A.sfx(d.t ? 'shut' : 'door', { p: d.p, v: 0.6 });
        d.t ? d.close() : d.open(1.45);
        if (keys || !d.t) return;
        keys = true;
        await s.wait(0.6);
        await say(KEYS);
      },
      { both: true },
    );
  // ------------------------------------------------------------------ the road and the gate
  let lit = D.tower.want > 0.5;
  put('bell', V(HUT.x - 1.03, D.houses.y.hut + 1.06, HUT.z - 0.76), 'Ring for Wally', async () => {
    const p = V(HUT.x - 1, D.houses.y.hut + 1.6, HUT.z);
    A.sfx('button', { p, v: 0.4 });
    A.sfx('tone', { p, v: 0.55, r: 0.94 });
    await s.wait(0.42);
    A.sfx('tone', { p, v: 0.55, r: 0.75 });
    /* whoever is standing out there on the lake cannot bear bells, not even this one */
    D.water.blink();
    await s.wait(1.5);
    await say(BELL);
  });
  put('till', V(HUT.x - 0.72, D.houses.y.hut + 1.05, HUT.z + 0.35), 'The cigar box', async () => {
    A.sfx('pickup', { v: 0.4 });
    await s.doc({
      kind: 'hand',
      title: 'In the cigar box',
      body: [
        'Three ticket stubs, a Canadian dime, and a list.',
        '*Let in free, 1986:* the Halvorsens (broke). The Halvorsens (not broke, but it rained). Doc Aalto (tooth). A dog. The same dog.',
      ],
    });
    await say(TILL);
  });
  put(
    'sign',
    at(4.6, -51.4, 1.5),
    'Read the sign',
    async () => {
      await say(SIGN);
    },
    { r: 2.2 },
  );
  put('letter', at(5.7, -52.1, 0.15), 'Something in the grass', async () => {
    A.sfx('pickup', { v: 0.4 });
    await say(LETTER);
  });
  put('knot', at(22.4, WALL_Z - 0.3, 1.3), 'Look through the hole', async () => {
    await peek(at(22.4, WALL_Z + 0.2, 1.46).setY(at(22.4, WALL_Z).y + 1.46), V(-2, 9, 40), 24, () => say(KNOT));
  });
  // ------------------------------------------------------------------ the field
  const c2 = post('C2');
  put('listen', D.field.speaker('C2'), 'Listen', async () => {
    A.sfx('click', { p: V(c2.p[0], c2.p[1] + 1, c2.p[2]), v: 0.4 });
    await s.wait(0.9);
    await say(LISTEN);
  });
  put('car', at(-0.6, 17.4, 0.9), 'Take the wheel', async () => {
    A.sfx('creak', { p: at(-1.5, 17, 0.5), v: 0.4 });
    await s.wait(0.5);
    await say(CAR);
  });
  let sw = 0;
  put('swing', at(6.35, 28.9, 0.8), 'Give it a push', async () => {
    D.play.swing(1, 1);
    A.sfx('swing', { p: at(6.35, 29.4, 2), v: 0.6 });
    await s.wait(1);
    if (sw++ % 2 === 0) await say(SWING);
  });
  put('round', at(0.4, 31.0, 0.8), 'Give it a push', async () => {
    D.play.spin(1);
    for (let i = 0; i < 4; i++) {
      A.sfx('creak', { p: at(0.4, 32.4, 0.6), v: 0.5 - i * 0.1, r: 1.5 });
      await s.wait(1.1 + i * 0.35);
    }
    await say(ROUND);
  });
  let looks = 0;
  put(
    'corner',
    at(-8.6, 38.2, 1.7),
    'Look up',
    async () => {
      const q = D.tower.owl.p;
      await peek(at(q.x + 2.2, 31, 1.6), V(q.x, q.y + 0.35, q.z), 15, async () => {
        if (D.tower.owl.gone) return say(GONE);
        await say(OWL);
        if (++looks > 1) D.tower.owl.away();
        if (looks > 1) await s.wait(2.4);
      });
    },
    { r: 2.4 },
  );
  put('fence', at(-13.4, FENCE_Z - 0.2, 1.0), 'Read the sign', async () => {
    await say(LAKE);
  });
  put('seat', V(-21.6, at(-21.6, 45.6).y + 0.6, 45.7), 'His place', async () => {
    await say(SEAT);
  });
  // ------------------------------------------------------------------ the booth
  put(
    'fix',
    inBooth(-2.05, 1.62, -0.1),
    'Read the list',
    async () => {
      await s.doc({
        kind: 'hand',
        title: 'To do',
        body: [
          '1979 fix corner',
          '1980 fix corner',
          '1981 roof. No. Corner.',
          '1982 corner!!',
          '1983 fix corner',
          '1984 *sit down for a minute*',
          '1985 corner. T. says she has a ladder',
          '1986 fix corner. call T. fix corner. call T.',
        ],
      });
      await say(FIX);
    },
    { r: 1.1 },
  );
  put(
    'tv',
    inBooth(-1.75, 1.05, -1.6),
    'Lift the dish towel',
    async () => {
      A.sfx('cloth', { p: inBooth(-1.8, 1, -1.6), v: 0.5 });
      await s.wait(0.5);
      await say(TV);
    },
    { r: 1.1 },
  );
  put(
    'heights',
    inBooth(2.1, 1.35, 0.99),
    'The marks on the door',
    async () => {
      await say(HEIGHTS);
    },
    { r: 1.1 },
  );
  put('nest', inBooth(-1.75, 0.45, -1.15), 'Look under the bench', async () => {
    await peek(inBooth(-0.72, 0.62, -1.0), inBooth(-1.95, 0.3, -1.12), 52, () => say(NEST));
  });
  put(
    'lever',
    inBooth(1.85, 1.5, -0.82),
    'Throw the big switch',
    async () => {
      const p = inBooth(2, 1.5, -0.82);
      A.sfx('breaker', { p, v: 0.9 });
      A.sfx('switch', { p, v: 0.9, r: 0.6 });
      if (s.w.env.sky?.stars === 1) {
        /* Wednesday: the power company does not come before May */
        D.houses.lever.k = 1;
        await s.wait(1.2);
        await say(DEAD);
        D.houses.lever.k = 0;
        A.sfx('switch', { p, v: 0.6, r: 0.6 });
        return;
      }
      lit = !lit;
      await D.power(lit);
      await say(lit ? ON : OFF);
    },
    { r: 1.2 },
  );
  put(
    'phone',
    inBooth(2.05, 1.4, -1.36),
    'Pick it up',
    async () => {
      A.sfx('receiver', { p: inBooth(2, 1.4, -1.36), v: 0.5 });
      A.sfx('click', { p: inBooth(2, 1.4, -1.36), v: 0.4 });
      await s.wait(1);
      await say(PHONE);
    },
    { r: 1 },
  );
  put('sheet', inBooth(-0.4, 1.5, 0.5), 'Lift the sheet', async () => {
    if (D.houses.turn) return;
    A.sfx('cloth', { p: inBooth(-0.5, 1.4, 1), v: 0.5 });
    await s.wait(0.5);
    await say(SHEET);
  });
  put('glasses', inBooth(0.62, 1.25, 2.0), 'Look through his binoculars', async () => {
    await peek(inBooth(0.38, 1.58, 2.5), at(-3.2, 9, 1.1), 13, () => say(GLASSES));
  });
  // ------------------------------------------------------------------ the snack bar
  put('loan', inBar(-1.1, 1.1, -1.4), 'Read the card', async () => {
    await say(LOAN);
  });
  put('hotdog', inBar(-3.4, 1.2, -1.3), 'The last hot dog', async () => {
    await say(HOTDOG);
  });
  put(
    'summers',
    inBar(-5.5, 1.5, -0.55),
    'The photographs',
    async () => {
      await s.doc({
        kind: 'typed',
        title: 'Employee of the Summer',
        body: [
          `${FIRST_SUMMER}. T. Pelto (7). *Napkins.*`,
          '1965. T. Pelto (10). *Counter. Stood on a crate.*',
          '1970. T. Pelto (15). *Everything. Under protest.*',
          '1974. The mop. *T. at college.*',
          '1975. The mop.',
          '1976. The mop. *Got a raise.*',
          '1977. T. Pelto. *Came back.*',
          '1985. T. Pelto. *Had a ladder.*',
          '1986.',
        ],
      });
      await say(SUMMERS);
    },
    { r: 1.7 },
  );
  put('aprons', inBar(2.65, 1.4, -3.0), 'Three aprons', async () => {
    await say(APRONS);
  });
  put('lost', inBar(5.0, 0.4, -0.2), 'Lost', async () => {
    await s.doc({
      kind: 'hand',
      title: 'LOST. Ask me what it is.',
      body: [
        'One hubcap. One roller skate. One shoe, left. One shoe, left, *not the same shoe*.',
        'Upper teeth. *Claimed twice.*',
        'A doll called Pauline, 1961. *She has been told.*',
        'A ring in an envelope: ROW C, JUNE 68. *He knows I have it. He is still thinking.*',
      ],
    });
    await say(LOST);
  });
  put('broken', inBar(5.0, 0.95, -2.35), 'A box of speakers', async () => {
    await s.doc({
      kind: 'hand',
      title: 'Tags',
      body: [
        '*Drove off with it. Brought it back.*',
        '*Drove off with it. Mailed it back, from Toledo.*',
        '*Drove off with it. Mailed it back from Toledo again. Nice card.*',
        '*Mine.*',
      ],
    });
    await say(BROKEN);
  });
  return clear;
}
// ---------------------------------------------------------------- what they say
const KEYS: By = { ray: ['Sixty keys on that ring. He owns *two* doors.'] };
const BELL: By = {
  ray: ['...That works. Whole place is dead, and the *doorbell* works.', 'Nobody home, Wally.'],
  june: ['He has a *doorbell*. For a *field*.', 'Ding. Dong.'],
  dez: ['Battery. It must have been the same battery since 1971. That is not possible. I would like to see that battery.'],
  toby: ["There's nobody home. It's *outside*."],
};
const TILL: By = {
  ray: ['Opened my trunk in sixty-seven. Linnea said good evening to him.'],
  june: ['The dog came *twice*.'],
  toby: ['I want to meet the dog.'],
  dez: ['He charged my father for two adults. I was four.'],
};
const SIGN: By = {
  ray: ['See you in May, Wally.'],
  june: ['He ran out of S.'],
  dez: ['He is using fives. It is *legible*. That is all he ever claimed.'],
  toby: ["The M is standing on its head. That's so it lasts till May."],
};
const LETTER: By = {
  ray: ['Found your G, Wally.', 'And an S. You could say *GUS* with this. Nearly.'],
  june: ["A G. It's been lying here looking at the sky since August."],
  toby: ["Can I keep it? ...I don't have any words with G."],
};
const KNOT: By = {
  ray: ['Nineteen fifty-seven to sixty-one, I saw everything he ever showed. Through that. I never saw the left third.'],
  june: ['Small people only. One at a time. He made them a *box to stand on*.'],
  toby: ['I can see the whole thing! ...Not that side.'],
  dez: ['He could have fixed the hole. He put a box under it.'],
};
const LISTEN: By = {
  ray: ['Nothing.', 'October.'],
  june: ["It's like a shell. You can hear the inside of it."],
  toby: ['Hello? One hot dog please.'],
};
const CAR: By = {
  ray: ['Toby drove this to Ohio last summer. He told me about the traffic.', 'He signals. He is five feet from the wheel and he *signals*.'],
  june: ['We used to fight about who drives. I always let him win the way back.'],
  toby: ['Everybody in? We are leaving in *one minute*.', 'You have to wait for the light.'],
  dez: ['Zero miles per gallon. Also zero gallons.'],
};
const SWING: By = {
  ray: ['...', 'It stops by itself. You just have to let it.'],
  june: ['I threw the third one over. That was *me*. I never told anyone that.'],
  toby: ['I can go so high you see Canada.'],
};
const ROUND: By = {
  ray: ["That's the sound of every summer I had."],
  toby: ['It says the same thing every time. It says *again*.'],
  june: ['I threw up on this. In front of Marisol Ruiz.'],
};
const OWL: By = {
  ray: ["So that's who lives here.", "Go on. I'm not looking for you."],
  june: ["Don't mind me.", 'Okay. Bye.'],
  toby: ['She turned her head all the way *around*.', 'Come back! ...She has to work.'],
  dez: ['*Strix varia*. Eight for dinner, and she will remember your face.', 'She has remembered it.'],
};
const GONE: By = { ray: ['Out hunting.'], any: ['Not home.'] };
const LAKE: By = {
  ray: ["Since 1963. That was my uncle. He'd seen the picture."],
  june: ["There's always a *reason* for a sign."],
  dez: ['Someone has parked in the lake. That is what that sign means. It means *someone has*.'],
};
const SEAT: By = {
  ray: ['Front seat out of a Sixty-One wagon. Worn through on the one side.', 'Only the one side.'],
  june: ['He sits here with his back to it. The whole movie. He *knows* the movies.'],
};
const FIX: By = {
  ray: ["'Call T.' Twice. There's a phone right behind him."],
  june: ["She's *on Main Street*, Wally. It's four minutes."],
  dez: ['In 1984 he sat down for a minute. That is the only thing on this list with nothing written after it.'],
};
const TV: By = {
  ray: ['Wally Pelto. You old fraud.', 'Nine inches. *Nine.*'],
  june: ['A *television*. Under a dish towel. Like a parrot.'],
  dez: ['That explains the antenna.'],
  toby: ["I won't tell."],
};
const HEIGHTS: By = {
  ray: ["Toby's is on the kitchen door. I do it the first of June. ...I didn't do it this year.", 'Seventeen, and that was it.'],
  june: ["'That's it.' She was *seventeen* and she said *that's it*. I love her."],
  toby: ["I'm bigger than Tina! ...When she was seven."],
};
const NEST: By = {
  ray: ['Toby?', "...No. That's from when she was six. He's kept the blanket."],
  june: ["He built her a bed in the *projector room*. So she'd fall asleep in the noise."],
  toby: ['This is the best room in the whole world.'],
  dez: ['There are nine cars, and they are all facing the screen.'],
};
const DEAD: By = { ray: ['No power till May. Worth a try.', 'Still October.'], any: ['Nothing.'] };
const ON: By = {
  ray: ['There she is.'],
  june: ['*Whoa.*'],
  toby: ['He turned on the MOON.'],
  dez: ['Somewhere a meter is spinning so fast it is getting *warm*.'],
};
const OFF: By = { ray: ['Good night, then.'], any: ['Good night.'] };
const PHONE: By = {
  ray: [
    "Dead. He's rubbed the paint off one of the buttons, though. And that one, and that one. Same seven, over and over.",
    'Never let it ring, she says.',
  ],
  june: ["It's one number. He's worn out *one number*."],
};
const SHEET: By = { ray: ['Put to bed. With flowers.'], june: ['Good night, machine.'], dez: ['A cotton-polyester dust cover. With violets.'] };
const GLASSES: By = {
  ray: ['You can see right into every car in row A. ...Huh.', '*Every* car.'],
  june: ['Oh, that is so *creepy*. ...Is that a raccoon?'],
  dez: ['He told my mother he was watching the *tires*.'],
};
const LOAN: By = {
  ray: ['Tina says it was a gift.'],
  june: ['I know where that machine is. *Everybody* knows where that machine is.'],
  toby: ["It isn't gone. It says."],
  dez: ['There is a clean square. He has been wiping around it.'],
};
const HOTDOG: By = {
  ray: ["That's not a hot dog anymore. That's an exhibit."],
  june: ['Happy birthday, hot dog.'],
  toby: ['I dare you.', 'I double dare you.'],
  dez: ['It has outlived the bun.'],
};
const SUMMERS: By = {
  ray: ["Twenty-four summers. He's got the frame up for this one."],
  june: ['He gave the mop a *raise*.'],
  dez: ['Three-time winner. The mop.'],
  toby: ['The mop looks happy.'],
};
const APRONS: By = {
  ray: ['June had one like that. Hers said BOSS.'],
  june: ['He kept the little one.'],
  toby: ["That one's my size. ...I'm just saying."],
};
const LOST: By = { ray: ["'Claimed twice.'"], june: ["*She has been told.* I'm not okay."], toby: ['Hi, Pauline.'] };
const BROKEN: By = {
  ray: ["The last one's his. He drove off with it himself."],
  dez: ['Toledo is five hundred and sixty miles. *Twice*.'],
  june: ['Nice card.'],
};

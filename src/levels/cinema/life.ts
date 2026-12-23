// Things to touch in the two picture houses. Any scene may switch them on after opening the level: `cinemaLife(s)`. Nothing here is needed to go
// on, and nothing here explains anything. Whoever is playing says what they would say; somebody without a line of their own says nothing at all.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import { FILMS, PROGRAMMES } from './posters';
import { RULES } from './paper';
import { FREE } from './crowd';
import { BOOTH, HALL, SEATS, slope } from './plan';
import { touching, type By } from './touch';
import type { Foyer } from './foyer';
import type { Hall } from './hall';
/** a song, if the music has it already; otherwise what a needle sounds like before it finds the groove */
export function playSong(id: string, p: THREE.Vector3, o: Record<string, unknown> = {}): { stop: (t?: number) => void } {
  const f = (A as unknown as { song?: (id: string, o: unknown) => unknown }).song;
  if (f) {
    try {
      const q = f.call(A, id, { p, ...o }) as { stop?: (t?: number) => void } | undefined;
      return { stop: (t) => q?.stop?.(t) };
    } catch {
      /* not that song */
    }
  }
  const l = A.loop('static', { p, v: 0.12 });
  return { stop: (t = 0.4) => l.stop(t) };
}
type Touch = ReturnType<typeof touching>;
const posters =
  (s: Dir, { put, say }: Touch) =>
  (F: Foyer, id: string, x: number, z: number, y = 1.4) => {
    const f = FILMS.find((q) => q.id === id)!;
    put('poster.' + id, F.at(x, y, z), 'Look at the poster', async () => {
      await s.doc({ kind: 'typed', title: f.title, date: String(f.y), body: ['*' + f.line + '*', f.say] });
      const l = POSTER[id];
      if (l) await say(l);
    });
  };
/** what can be touched in the foyer of the Vista: in the picture house itself, and on Main Street (`town`), where the corridor has a rope across it */
export function foyerLife(s: Dir, F: Foyer, T: Touch, town = false) {
  const { put, say, clear } = T,
    at = F.at,
    poster = posters(s, T);
  let bag = false;
  put('popcorn', F.popcorn.p.clone().setY(1.15), 'Start the popcorn', async () => {
    const done = F.popcorn.pop(5);
    await s.wait(1.6);
    await say(POP);
    await done;
    if (!bag) await say(BAG);
    bag = true;
  });
  put('homework', at(0.42, 1.05, -5.85), 'Read the homework', async () => {
    await s.doc({
      kind: 'hand',
      title: 'M. Ruiz. Algebra, p. 114',
      body: [
        "4. A train leaves Detroit at nine o'clock. x = when does it get here.",
        'x = 11',
        'x = 2.30',
        'x = there is no station',
        '*(It is late.)*',
        'Wednesday: 96 − 89 = 7. One asleep. He paid for the whole thing.',
        '7 × 2.50 = 17.50. Electricity = 19. So we need x more people, or one who is x hungry.',
      ],
    });
    await say(ALGEBRA);
  });
  put('till', at(-3.55, 1.25, -3.05), 'Press NO SALE', async () => {
    A.sfx('shopbell', { p: at(-3.6, 1.2, -3.05), v: 0.7, r: 1.3 });
    await s.wait(0.5);
    await s.doc({
      kind: 'hand',
      title: 'In the drawer',
      body: [
        '$17.50, one button, and three slips of paper.',
        'IOU one popcorn. *Marisol*',
        'IOU one popcorn. *Marisol*',
        'Paid. Both. Eat something green. *Mamá*',
      ],
    });
  });
  put('fountain', at(4.55, 0.9, -0.62), 'Press the button', async () => {
    A.sfx('button', { p: at(4.6, 0.9, -0.62), v: 0.5 });
    await s.wait(0.5);
    await say(COLD);
  });
  put('hill', at(4.7, 1.55, -3.26 + 0.0), 'Look at the photograph', async () => {
    await s.doc({
      kind: 'hand',
      title: '28 October 1951',
      body: [
        'Bring your own seat, said the notice. So they did, two and two, up the hill, on their heads.',
        'On the back, in pencil: *96 went up. I have counted them three times. Two of them nobody has come to sit in, and nobody will sell them to me either. R.N.*',
      ],
    });
    await say(HILL);
  });
  put('glove', at(3.18, 1.5, -0.3), 'Read the card', async () => {
    await s.doc({ kind: 'typed', title: 'FOUND: one glove, left', body: ['The Lyric, March 1936.', 'We are still holding it.'] });
    await say(GLOVE);
  });
  poster(F, 'tenant', 0, -0.35);
  poster(F, 'piano', -1.04, -0.35);
  poster(F, 'moon', 1.04, -0.35);
  poster(F, 'supper', 3.93, -0.35);
  poster(F, 'petunia', -3.93, -0.35);
  poster(F, 'step', -4.65, -0.86);
  poster(F, 'tea', 1.46, -6.0);
  poster(F, 'rain', -1.46, -6.0);
  /* five of the programmes. All of them say the same thing at the bottom */
  for (const [y, id] of [
    [1952, 'p52'],
    [1953, 'p53'],
    [1971, 'p71'],
    [1984, 'p84'],
    [1986, 'p86'],
  ] as const) {
    if (town && y > 1953) break;
    const k = y - 1952,
      st = Math.floor(k / 4),
      left = k % 4 < 2,
      p = PROGRAMMES[k];
    put(
      id,
      at(5.22 + st * 0.6, 1.55, left ? -5.9 : -4.8),
      String(y),
      async () => {
        await s.doc({
          kind: 'typed',
          title: p.t,
          date: 'Lantern Night, ' + y,
          body: [y === 1986 ? 'Friday, after the boats. One seat a person.' : `Sold: 96. *In: 95.*`, ...(PROG[id] ? [PROG[id]] : [])],
        });
        if (y === 1986) await say(P86);
        else if (y === 1984) await say(P84);
      },
      { r: 0.95 },
    );
  }
  if (!town)
    put('office', at(10.8, 1.2, -5.39), 'Try the door', async () => {
      A.sfx('knock', { p: at(10.9, 1.2, -5.39), v: 0.5 });
      await s.wait(0.6);
      await say(OFFICE);
    });
  return clear;
}
/** Everything that can be touched and belongs to no story. `in`: only one of the houses. `skip`: names that a scene wants for itself (they are the ids below). Gives back a function that takes all of it away */
export function cinemaLife(s: Dir, o: { in?: 'vista' | 'lyric'; skip?: string[] } = {}) {
  const w = s.w,
    ob = w.obj,
    T = touching(s, 'cin-', o.skip),
    { off, say, put, clear } = T,
    poster = posters(s, T);
  if (o.in !== 'lyric') {
    const F = ob.foyers.vista as Foyer,
      V = ob.vista as Hall,
      O = F.at(0, 0, 0);
    foyerLife(s, F, T);
    // ---------------------------------------------------------------- the hall
    const seatP = (i: number, h = 0.7) => new THREE.Vector3(O.x + SEATS[i].x, SEATS[i].y + h, SEATS[i].z + 0.3);
    put('kept', seatP(FREE.kept[0], 0.6), 'Read the card', async () => {
      await s.doc({ kind: 'typed', title: 'KEPT', body: ['Calloway, 2'] });
      await say(KEPT);
    });
    let k = 0;
    const org = w.at('vista.organ').clone();
    put('organ', org.clone().add(new THREE.Vector3(0, 0.35, 0.35)), 'Press a key', async () => {
      A.sfx('tone', { p: org, v: 0.5, r: [0.5, 0.56, 0.67, 0.75][k % 4] });
      await s.wait(0.7);
      /* somebody did not care for it */
      const i = [64, 40, 17, 78][k++ % 4];
      V.seats.fold(i, false);
      await s.wait(0.9);
      V.seats.fold(i, true);
      await s.wait(0.6);
      await say(ORGAN);
    });
    let work = true;
    put('work', new THREE.Vector3(O.x - 1.5, HALL.stageY + 1.2, 13.25), 'The work light', async () => {
      work = !work;
      A.sfx('switch', { p: new THREE.Vector3(O.x - 1.5, 1.4, 13.25), v: 0.6 });
      s.lights('vista.work', work);
      await s.wait(0.8);
      if (!work) await say(WORK);
    });
    put('way', new THREE.Vector3(O.x - 4.7, slope(HALL.exitZ) + 1.1, HALL.exitZ - 0.25), 'Push the bar', () => {
      V.door.t ? V.door.close() : V.door.open(1.4);
      A.sfx('door', { p: V.door.p, v: 0.6 });
    });
    // ---------------------------------------------------------------- the booth
    const by = (x: number, h: number, z: number) => new THREE.Vector3(O.x + x, BOOTH.y + h, z);
    put('names', by(BOOTH.x0 + 0.1, 1.35, -2.35), 'Read the wall', async () => {
      await s.doc({
        kind: 'hand',
        title: 'On the boards by the machine',
        body: [
          'Reino N. 1933 to 51. *Reino N. again, 1952. New town, same Reino.*',
          'E. Calloway did the thunder and the bells, 1946.',
          'W. Tunstall, Sept 1952. *Warmest room in the county.*',
          'I love Aune. *Aune is married. R.N.*',
          'T. Ruiz, 1952 to ',
          'Marisol R. HELPED (6)',
          'Tina P. (9). *Did not touch anything.*',
          'Fires: none. One stroke a year.',
        ],
      });
      await say(NAMES);
    });
    put('rules', by(1.95, 1.5, BOOTH.z1 - 0.1), 'Rules of the booth', async () => {
      await s.doc({ kind: 'typed', title: 'Rules of the booth', body: RULES.map(([n, t]) => n + ' ' + t) });
      await say(RULE);
    });
    /* HOUSE, AISLES, STARS and the one he has taped over */
    const SW = [
      { t: 'vista.stars', on: false, by: STARS },
      { t: 'vista.house', on: false, by: null },
      { t: 'vista.aisle', on: true, by: null },
      { t: '', on: false, by: NOTTHIS },
    ];
    let n = 0;
    put('switches', by(BOOTH.x1 - 0.1, 1.25, -2.86), 'Try a switch', async () => {
      const q = SW[n++ % 4];
      q.on = !q.on;
      A.sfx('switch', { p: by(BOOTH.x1, 1.2, -2.86), v: 0.6 });
      if (q.t) s.lights(q.t, q.on);
      else {
        /* it does not do anything up here */
        s.bg(F.popcorn.pop(4));
        await s.wait(2.4);
      }
      await s.wait(0.5);
      if (q.on && q.by) await say(q.by);
    });
    let rec: { stop: (t?: number) => void } | null = null;
    put('record', by(-1.4, 0.9, -0.6), 'Put the needle down', async () => {
      const p = by(-1.4, 0.9, -0.6);
      if (rec) {
        rec.stop(0.3);
        rec = null;
        A.sfx('click', { p, v: 0.4 });
        return;
      }
      A.sfx('click', { p, v: 0.4 });
      rec = playSong('hats', p, { v: 0.6, small: 0.6 });
      await s.wait(1.4);
      await say(RECORD);
    });
    off.push(() => rec?.stop(0.2));
    put('bulb', by(-1.2, 1.65, -4.0), 'The little carton', async () => {
      await s.doc({
        kind: 'hand',
        title: '1986',
        body: [
          'One bulb, small, clear. A slip of paper, gone brown:',
          '*One a year. The ladder is behind the screen. You will not need to ask, you will just know which night. R.N.*',
        ],
      });
      await say(BULB);
    });
    put('calendar', by(BOOTH.x1 - 0.1, 1.4, -1.2), 'Look at the calendar', async () => {
      await s.doc({
        kind: 'hand',
        title: 'October 1986',
        body: [
          'Two Stump Feed & Seed. A cow. Crossed off as far as the 22nd.',
          'Friday the 24th has a ring round it. *late show. bulbs. do not let the kid stay up here.*',
        ],
      });
    });
  }
  if (o.in !== 'vista') {
    const F = ob.foyers.lyric as Foyer,
      at = F.at;
    put('l.popcorn', F.popcorn.p.clone().setY(1.15), 'Press the button', async () => {
      const done = F.popcorn.pop(5);
      await s.wait(1.8);
      await say(UP);
      await done;
    });
    poster(F, 'fourteen', 0, -0.35);
    poster(F, 'moon', 1.04, -0.35);
    poster(F, 'sheriff', -1.04, -0.35);
    poster(F, 'hats', -4.65, -0.86);
    poster(F, 'geese', -3.93, -0.35);
    put(
      'l.hook',
      at(4.8 + 0.36 + 17 * 0.285, 1.62, -4.85),
      'The last number',
      async () => {
        A.sfx('pickup', { v: 0.5 });
        await s.wait(0.4);
        await say(HOOK);
      },
      { r: 1 },
    );
    put('l.glove', at(4.7, 1.55, -3.26), 'Read the card', async () => {
      await s.doc({ kind: 'typed', title: 'FOUND: one glove, left', body: ['The Lyric, March 1936.', 'We are still holding it.'] });
    });
    put('l.ticket', new THREE.Vector3(SEATS[FREE.yours].x, SEATS[FREE.yours].y + 0.6, SEATS[FREE.yours].z + 0.3), 'A ticket', async () => {
      await s.doc({ kind: 'typed', title: 'ADMIT ONE', date: 'No. 37', body: ['The Lyric, Marrow, Mich.', '*small*'] });
      await say(TICKET);
    });
    put('l.reel', new THREE.Vector3(-1.42, BOOTH.y + 1.0, -3.85), 'Read the tape', async () => {
      await s.doc({ kind: 'hand', title: 'On the tin', body: ['PIER NINE, 6 of 6', '*send back by Nov. 1*'] });
      await say(REEL);
    });
    put('l.cans', new THREE.Vector3(-1.5, BOOTH.y + 1.5, -4.0), 'Read the labels', async () => {
      await s.doc({
        kind: 'hand',
        title: 'On the shelf',
        body: [
          'Thirty-five cans, one strip of tape on each. 1951. 1952. 1953. It goes on like that, and not one of them has any dust on it.',
          'The thirty-sixth is open. It is empty, and it is labeled.',
        ],
      });
      await say(CANS);
    });
  }
  return clear;
}
// ---------------------------------------------------------------- what they say
const POP: By = {
  june: ['One. ...*Two.* It has to warm up, okay.', 'Loudest thing on Main Street.'],
  toby: ['It sounds like when people clap.', 'More clapping.'],
  dez: ['About nine hundred to a bag. I have been asked to stop counting.', 'Nine hundred and four.'],
  ray: ['Somebody ought to switch that off.', 'In a minute.'],
};
const BAG: By = {
  june: ["There's a jar. I put in a quarter. It's *Thursday*, that's double."],
  toby: ['I put a button in the jar. It was a good button.'],
  dez: ['Fifty cents. I left a receipt.'],
  ray: ['He put a dollar in the jar and did not take change.'],
};
const ALGEBRA: By = {
  june: ["She's right, though. There *isn't* a station."],
  toby: ['The train is good. She should get points for the train.'],
  dez: ["It gets to Escanaba at six. That's the answer. The answer is always Escanaba."],
};
const COLD: By = {
  june: ['Nope.', 'Still nope.'],
  toby: ['It made a *noise*.', 'It did it again!'],
  dez: ['It has been out of order for eleven percent of the century.', 'Eleven percent.'],
  ray: ['Dry since the Ford administration.'],
};
const HILL: By = {
  june: ['One of them is looking the wrong way.', 'He is not carrying a chair, either.'],
  toby: ["That kid's got the cushion. That's a good job. I'd do the cushion."],
  dez: ['A cast-iron pair weighs forty-one pounds. It is six hundred yards. Uphill.'],
  ray: ['My father carried two. He told it as four.'],
};
const GLOVE: By = { june: ["Somebody's other hand has been cold for fifty years."], toby: ["It's my size."], dez: ['Fifty years and seven months.'] };
const KEPT: By = {
  june: ["Thirty-five years. That's a long time to hold somebody's seat."],
  toby: ['Are they coming back?'],
  dez: ['Two of ninety-six. They could have sold them. They *never* sold them.'],
  ray: ['I took that rope down once, when I was nine. My mother walked me back in here to say sorry to a chair.'],
};
const ORGAN: By = {
  june: ['...Somebody just left.', 'Everybody is a critic.'],
  toby: ["I didn't do that. The *chair* did that.", 'Tough crowd.'],
  dez: ['Coincidence.', 'Two is still coincidence.', 'Three is a *pattern*.'],
  ray: ['Old springs.'],
};
const WORK: By = {
  june: ['Okay. No. On again.'],
  toby: ['Hello?'],
  dez: ['It is there so that nobody falls off the stage. Also so that the stage is not alone. I read that.'],
  ray: ['Leave it on. You always leave one on.'],
};
const NAMES: By = {
  june: ['A hundred people sat up here. And every one of them needed somebody to know.'],
  dez: ['One hundred and three. I am not writing mine. ...One hundred and four.'],
  toby: ['Marisol *helped*.'],
};
const RULE: By = {
  june: ['Number six. *Who* can hear me run?'],
  dez: ['Rules three and seven are about the same person.'],
  toby: ["I'm not Marisol. So that's two I already broke."],
};
const STARS: By = {
  june: ['Oh.', 'Thirty-six. I keep getting thirty-six.'],
  toby: ["They're *inside*.", 'That one is a kettle.'],
  dez: ['It is not a real constellation. I checked. ...I checked twice.'],
  ray: ['She used to lean her head all the way back.'],
};
const NOTTHIS: By = { june: ['Is that... did I just turn on the *popcorn*?'], toby: ['I smell popcorn!'], dez: ['The label was perfectly clear.'] };
const RECORD: By = {
  june: ['Mrs. Nyholm at the organ. She is not messing around.'],
  toby: ["It's a song about *hats*."],
  dez: ['Somebody has written LOUDER on the sleeve.'],
};
const BULB: By = { june: ['Which night. *Which* night.'], dez: ['I have a theory. I do not like it.'], ray: ['...'] };
const OFFICE: By = {
  june: ['Locked. Behind it somebody is doing sums, or crying. Same noise.'],
  toby: ["She said *just a minute*. That's a long minute."],
  dez: ['Occupied. By an adding machine.'],
};
const P84: By = { ray: ['...'], june: ['...'] };
const P86: By = { june: ['Tomorrow.'], dez: ['Ninety-six seats. We sold ninety-six. We should count the coats.'] };
const PROG: Record<string, string> = { p52: 'The first picture in the new house.', p53: 'Shown twice, because a tooth of the machine was broken.' };
const UP: By = { toby: ['It goes *up*.', "It's been going up for a really long time."], june: ['It rises. Great. It *rises*.'] };
const HOOK: By = { toby: ["It's thirty-six. That's the number on the *sign*. ...I'm putting it back."], june: ['Thirty-six. No. Absolutely not.'] };
const TICKET: By = {
  toby: ["Thirty-*seven*. ...No. There's thirty-six. I counted. ...Oh.", "I'm not sitting down."],
  june: ['That seat is not free. I do not care what it says.'],
};
const REEL: By = {
  toby: ["It's a movie. It's just a *movie*. It isn't anybody."],
  june: ["That's the end of the picture. It's been *down here*."],
  dez: ['Reel six of six. The Vista has five. I always assumed that was the ending.'],
};
const CANS: By = {
  toby: ["That one says *me*. Not my name. It says the year. But it's me."],
  june: ['Eighty-six. That is not a label, that is a *plan*.'],
};
const POSTER: Record<string, By> = {
  tenant: {
    june: ["I've seen it four times. I have never seen the *end*. Nobody has.", "I'd marry the landlady."],
    dez: ['He pays in fish. For nine years. That is over a ton of fish.'],
    toby: ['He has gills. It says so right on his *neck*.'],
  },
  supper: { june: ['Every single wife in this town has seen this movie.'], ray: ['My mother cried at the part with the casserole.'] },
  piano: { toby: ['It does *not* have until Thursday.'], dez: ['Ice that carries a piano is nine inches. That is not nine inches.'] },
  moon: { toby: ['I would send Harold.'], june: ['They always send Harold.'] },
  petunia: { toby: ["I'm on the goat's side."], dez: ['I would have locked up the maps.'] },
  step: { june: ["That's Fern in twenty years. That's Fern *now*."] },
  tea: { dez: ['It was the vicar.'], june: ["Don't tell me. It's the vicar."] },
  rain: {
    ray: ['Linnea liked that one. She said it was the only honest weatherman she ever saw.'],
    june: ["Mom's favorite. He's wrong the whole movie and she marries him anyway."],
  },
  fourteen: { toby: ["That's my sweater. ...That's my *sweater*."] },
  sheriff: { toby: ['Dad would not think this is funny.'] },
  hats: { toby: ["I don't have a hat."] },
  geese: { toby: ['There are thirty-nine. I counted.'] },
};

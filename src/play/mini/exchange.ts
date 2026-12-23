// Who picks up. Every telephone number in Marrow with somebody behind it, what they say on which day and to whom, and what happens to a number that
// nobody has written down anywhere. `phone(s)` in ../phone.ts does the ringing; a scene can put somebody else behind a number with `listed()`.
import type { Dir } from '../../story/director';
import { VOICE } from '../../actors/cast';
import { A, BELLS } from '../../core/audio';
import { PRINTS } from '../../core/sound/voice';
import { advance, fav, flag, has, setFlag } from '../state';
import type { PhoneKind } from './telephone';
import { hz, snd } from './workbench';
/** the day of the story. `week` is the Friday after */
export type When = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' | 'week';
/** who, what, how. 'me' is whoever holds the receiver; everybody else is heard through it */
export type Said = [who: string, text: string, how?: Parameters<Dir['say']>[2]];
export interface Call {
  /** who holds the receiver: 'june', 'toby'... */
  me: string;
  /** what that person says their name is */
  name: string;
  day: When;
  /** as somebody would say it: 'ten past four' */
  time: string;
  /** what kind of telephone it is, and its own last four: '0190' is the box on Main Street */
  kind: PhoneKind;
  own: string;
  /** how often this number has been talked to before, in the whole season */
  n: number;
  say(...l: Said[]): Promise<void>;
  /** a small choice. `bot` is what the test player answers */
  pick(opts: string[], bot?: number): Promise<number>;
  wait(s: number): Promise<void>;
  /** they hang up. Nothing after this is heard */
  click(): Promise<void>;
}
export type Answer = (s: Dir, c: Call) => Promise<void>;

// ---------- voices. Somebody who is in the street too sounds the way they do there (VOICE, src/play/folk/*.ts)
const MINE: Record<string, [name: string, colour: string, pitch: number]> = {
  bev: ['Operator', '#cfd8c0', 0.9],
  peltier: ['The time', '#c9b48a', 0.58],
  lund: ['The weather', '#9fb8c4', 0.68],
  helmi: ['Helmi Aho', '#a8c49a', 0.9],
  lempi: ['Lempi Aho', '#c4a0c0', 1],
  ollila: ['Marrow School', '#d8b8d0', 0.98],
  wally: ['Wally Pelto', '#c0a070', 0.7],
  tina: ['Tina Pelto', '#e0a0a8', 1.04],
  arvo: ['Arvo Kivela', '#b0a890', 0.66],
  lorraine: ['Lorraine', '#e8c878', 0.98],
  dot: ['Marrow Lanes', '#d8a890', 0.82],
  curtis: ['Quarter Moon', '#a0a8d0', 0.8],
  nora: ['The Current', '#c8c8b8', 1],
  ines: ['The Vista', '#e0a888', 1.06],
  brandt: ['Otto Brandt', '#a8a898', 0.62],
  lou: ['Bay Bakery', '#e8d0a8', 0.92],
  roofs: ['Roofs', '#b0b8c0', 0.72],
  urho: ['Urho Rinne', '#b8a898', 0.6],
  sailor: ['Not a telephone', '#9fb0c4', 0.75],
  tierney: ['On the phone', '#d8cfe0', 0.86],
  ojala: ['Mrs. Ojala', '#c4b8a4', 0.88],
  vale: ['Somebody polite', '#b4bcc4', 0.7],
  kivela: ['Dial-a-Story', '#d8b088', 0.84],
  line: ['Number, please', '#a9c4c8', 0.97],
  dear: ['Wrong number', '#d0c4b0', 0.9],
  lindgren: ['Wrong number', '#c8c0a8', 0.58],
  aunt: ['Wrong number', '#e0b0b8', 1.05],
  kid: ['Wrong number', '#f0d090', 1.66],
  rhyme: ['Wrong number', '#c8d0a0', 0.96],
  ladder: ['Wrong number', '#b0a8a0', 0.7],
  piano: ['Wrong number', '#b8c0d0', 0.94],
  one: ['Wrong number', '#c0b8a0', 0.8],
  two: ['Somebody behind her', '#a0b0b0', 0.64],
  asleep: ['Wrong number', '#a8a0b0', 0.62],
  order: ['Order desk', '#d0b090', 1.08],
};
/**
 * The id a line from the other end is said with. It is always a voice of its own, so that nobody in the room moves their mouth: Ray's machine can
 * talk while Ray stands beside it. Somebody who walks about in town sounds the same here (VOICE, PRINTS), and says where they are themselves
 */
export function voice(id: string) {
  const k = 'tel ' + id;
  if (!VOICE[k]) {
    const v = VOICE[id],
      m = MINE[id];
    VOICE[k] = { ...v, n: m?.[0] ?? v?.n ?? '', c: v?.c ?? m?.[1] ?? '#cfc8ba', p: v?.p ?? m?.[2] ?? 1, who: undefined };
    if (PRINTS[id]) PRINTS[k] ??= PRINTS[id];
  }
  return k;
}
/** what the page beside the telephone says: name and last four digits */
export const PAGE: [string, string][] = [
  ['Aho, H.', '0105'],
  ['Aho, L.', '0106'],
  ['Bay Bakery', '0183'],
  ['Blue Heron', '0152'],
  ['Brandt, O.', '0149'],
  ['Clinic', '0170'],
  ['Current, The', '0133'],
  ['Dial-a-Story', '0196'],
  ['Drive-in', '0118'],
  ['Hardware', '0125'],
  ['Koski, T.', '0147'],
  ['Lake Station', '0188'],
  ['Lanes', '0140'],
  ['Maki, R.', '0142'],
  ['Maki Towing', '0129'],
  ['Ojala, M.', '0180'],
  ['Police', '0114'],
  ['Quarter Moon', '0158'],
  ['Requests', '0162'],
  ['Rinne, U.', '0178'],
  ['Roofs', '0177'],
  ['School', '0108'],
  ['Second Reel', '0119'],
  ['The time', '0101'],
  ['Town hall', '0110'],
  ['Vista', '0121'],
  ['Weather', '0102'],
  ['Whitlock, M.', '0144'],
];

// ---------- small helpers
const by = <T>(c: Call, m: Partial<Record<string, T>>, d: T): T => m[c.me] ?? d;
/** Toby is gone, and everybody knows */
const lost = (c: Call) => c.day === 'tue' || c.day === 'wed' || c.day === 'thu' || c.day === 'fri';
const bells = (v = 0.1, gap = 0.62, low = -24) => snd((d, t) => BELLS.forEach((b, i) => A.bellAt(d, t + i * gap, hz(b + low), v, 3)), { rev: 0.9 });
/** a machine that takes messages */
const beep = () => snd((d, t) => A.osc(d, t, 1000, 0.42, 0.12), { rev: 0 });
/** a teaspoon on a cup */
const spoon = () =>
  snd((d, t) => {
    A.osc(d, t, 2630, 0.7, 0.13);
    A.osc(d, t, 4210, 0.3, 0.05);
  });
/** one of these after the other, and then the last one again */
const nth = <T>(c: Call, l: T[]) => l[Math.min(c.n, l.length - 1)];

// ---------- the exchange itself
/** 0 */
export const OPERATOR: Answer = async (_s, c) => {
  if (c.me === 'toby' && c.day === 'sat' && flag('tel.bev') !== 'sat')
    return (
      setFlag('tel.bev', 'sat'),
      c.say(
        ['bev', 'Operator.'],
        ['me', "Hi. It's Toby Maki. I'm testing the telephone."],
        ['bev', '...Say that again, hon. Slowly. I want to enjoy it.', { after: 0.4 }],
        ['me', "I'm *testing* the telephone."],
        ['bev', 'It works, Toby. It works fine.'],
      )
    );
  if (c.me === 'june' && lost(c)) {
    if (flag('tel.bev') === c.day) return c.say(['bev', 'Nothing yet, June. Your house is the first one I ring.']);
    setFlag('tel.bev', c.day);
    if (c.day === 'tue' || c.n === 0)
      return c.say(
        ['bev', 'Operator. ...June? I know your breathing, hon.'],
        ['bev', `I've kept three lines clear ${c.day === 'tue' ? 'all morning' : 'since Tuesday'}. If he rings, he'll get through.`],
        ['me', 'Thanks, Bev.', { sad: true, after: 0.6 }],
      );
    return c.say(
      ['bev', 'Operator. Still three lines, June. Still clear.'],
      ['me', 'Did you go home at all?'],
      ['bev', "I've got a chair here. It's a good chair."],
    );
  }
  if (c.n === 0) {
    await c.say(['bev', 'Operator. What did you want, hon?']);
    const k = await c.pick(["Who's this?", 'What time is it?', 'Nothing, really']);
    if (k === 0)
      return c.say(
        ['me', "Who's this?"],
        ['bev', 'Bev. Nights, days and Sundays. There used to be four of us.'],
        ['bev', "Now there's a machine, and there's me, in case of the machine."],
      );
    if (k === 1)
      return c.say(['me', 'What time is it?'], ['bev', "There's a number for that. One-oh-one. Nobody calls it."], ['bev', "He'd be so pleased."]);
    return c.say(['me', 'Nothing, really.'], ['bev', 'Good. Everybody else wants Detroit.']);
  }
  if (c.n === 1)
    return c.say(
      ['bev', "You again. Good. It's been slow."],
      ['bev', "I started on twelve lines, down the hill. You had to know who wasn't speaking."],
      ['me', 'Down the hill? In the lake?'],
      ['bev', "It wasn't a lake, hon. It was Third Street."],
    );
  if (c.n === 2)
    return c.say(
      ['bev', 'Line seven still lights up, some nights. I say, number please.'],
      ['me', 'And?'],
      ['bev', 'And then I say good night.', { after: 0.8 }],
    );
  return c.say([
    'bev',
    [
      "Operator. If you're bored, try the weather. He needs the practice.",
      'Operator. Still here. So are you.',
      'Operator. I was just talking about you. To myself.',
    ][c.n % 3],
  ]);
};
/** the receiver has been off the hook for half a minute */
export const LEFT_OFF: Answer = async (_s, c) => {
  await c.say(['bev', "This is the exchange. You've had that off the hook a good while."]);
  if ((await c.pick(['Sorry', 'I was listening'])) === 0)
    await c.say(['me', 'Sorry.'], ['bev', "Don't be. I've got one light on this whole board, and it was you."]);
  else await c.say(['me', 'I was just listening.'], ['bev', "It's a nice note, isn't it? I hum it in the car."]);
};
/** a number that begins with 1 */
export const FAR_AWAY: Answer = (_s, c) =>
  c.n
    ? c.say(['bev', "It's still long, hon. And it's still distance."])
    : c.say(['bev', 'Long distance? In this weather?'], ['me', 'How much is it?'], ['bev', "More than it's worth. Write a letter."]);
/** he hangs up, and it rings: the first wrong number of the season wants it back */
export const RING_BACK: Answer = async (_s, c) => {
  await c.say(
    ['bev', "It's Bev. I've got a gentleman here who wants his wrong number back."],
    ['lindgren', 'I never asked your name.'],
    ['me', c.name + '.'],
    ['lindgren', "That's a good one. I'll write it by the phone."],
  );
};

// ---------- the book
const T: [string, Answer][] = [
  [
    '0101',
    async (_s, c) => {
      const tone = async () => {
        spoon();
        await c.wait(0.9);
      };
      if (c.day === 'sun') {
        await c.say(['peltier', "At the tone it's one o'clock."]);
        await tone();
        await c.say(['peltier', "At the tone it's one o'clock."]);
        await tone();
        return c.say(['peltier', 'Yes. I know. Drink something warm.']);
      }
      await c.say([
        'peltier',
        nth(c, ['This is the time. Peltier and Son, Main Street.', "This is the time. It's later than when you called before.", 'This is the time.']),
      ]);
      await c.say(['peltier', `At the tone it's ${c.time}.`]);
      await tone();
      if (c.day === 'week' && fav('peltier') > 2) return c.say(['peltier', '...My son did the teaspoon.']);
      if (c.n === 0) return c.say(['me', 'Is this a recording?'], ['peltier', 'No. That was a teaspoon.']);
      if (c.n === 1) return c.say(['peltier', "In Green Bay it's an hour earlier. I don't hold it against them."]);
      return c.say(['peltier', 'You could buy a watch. I know a man.']);
    },
  ],
  [
    '0102',
    async (_s, c) => {
      const l: Record<When, string[]> = {
        mon: ['Forty-four. No wind to speak of.', "The lake's down nine feet. That isn't weather. That's people."],
        tue: ['Thirty-nine. Flat calm.', "It's never flat in October. I don't care for it."],
        wed: ['Thirty-eight. Fog after dark.', "If you've got a boat, leave it be. Walk the shore. Take a light."],
        thu: ['Thirty-six. Same as yesterday, only more of it.'],
        fri: ['Thirty-four and clear. A good night for lanterns.', 'Stay on the street side of them.'],
        sat: ['Forty-one and sun.', 'I stood out there a good hour. Nothing. It was wonderful.'],
        sun: ["I'm not at the dock tonight. Look out of your own window.", 'Then put a light in it.'],
        week: ["Forty. Waves. Plain old waves. I'd missed them."],
      };
      if (c.day !== 'sun') await c.say(['lund', "This is the weather, from the end of Lund's dock."]);
      await c.say(...l[c.day].map((x) => ['lund', x] as Said));
      if (c.n === 0 && c.day !== 'sun') {
        await c.say(['lund', "That's the weather. How do I stop this th...", { after: 0 }]);
        await c.click();
      }
    },
  ],
  [
    '0105',
    async (_s, c) => {
      const k = flag('tel.aho') || 0;
      if (c.day === 'week')
        return c.say(
          ['helmi', "Aho. ...No, I'll get it. I've *got* it, Lempi."],
          ['lempi', 'Who is it?'],
          ['helmi', "How would I know? You're talking."],
        );
      if (k >= 3) return c.say(['helmi', 'Aho. She had two bowls. She never said a word.']).then(() => c.click());
      if (k === 2) {
        await c.say(['me', "She's got the bowls."], ['helmi', '...How many?'], ['me', 'Two.']);
        await c.wait(1.3);
        setFlag('tel.aho', 3);
        setFlag('aho.plain', (flag('aho.plain') || 0) + 1);
        return c.say(['helmi', "Well. It's a big pot.", { after: 0.6 }]);
      }
      if (k === 1) return c.say(['helmi', 'Did you tell her?'], ['me', 'Not yet.'], ['helmi', "It's getting cold."]);
      await c.say(
        ['helmi', "Aho. If it's my sister you want, she's one-oh-six."],
        ['me', "Isn't that the same house?"],
        ['helmi', "It's the same kitchen."],
      );
      if ((await c.pick(['Should I tell her something?', 'Sorry, wrong number'])) === 0) {
        setFlag('tel.aho', 1);
        await c.say(['me', 'Should I tell her something?']);
        await c.wait(0.7);
        await c.say(['helmi', "...Tell her the soup's on."]);
      } else await c.say(['me', 'Sorry, wrong number.'], ['helmi', "That's what I always say."]);
    },
  ],
  [
    '0106',
    async (_s, c) => {
      const k = flag('tel.aho') || 0;
      if (c.day === 'week')
        return c.say(['lempi', "Aho. She's in the tub. She's *singing*."], ['me', 'Is she any good?'], ['lempi', "No. I'd forgotten."]);
      if (k >= 3) return c.say(['lempi', "Aho. It needed salt. Don't tell her."]).then(() => c.click());
      if (k === 2)
        return c.say(['lempi', 'Well? What did she say?'], ['me', "I haven't told her yet."], ['lempi', "I'm standing here with the bowls."]);
      if (k === 1) {
        await c.say(['me', "Your sister says the soup's on."], ['lempi', '*Does* she.'], ['me', 'Just now.']);
        await c.wait(0.8);
        setFlag('tel.aho', 2);
        return c.say(['lempi', "Thirty-five years, and it's soup. ...Tell her I've got the bowls."]);
      }
      return c.say(
        ['lempi', 'Aho. The other one.'],
        ['me', 'The other what?'],
        ['lempi', 'You want my sister. Everybody does. Take one off the number.'],
      );
    },
  ],
  [
    '0108',
    async (_s, c) => {
      if (lost(c))
        return c.say(
          ['ollila', 'Marrow School. Is there news?'],
          ['me', 'No.'],
          ['ollila', "No. ...We've left his hook. Nobody else gets it.", { sad: true, after: 0.5 }],
        );
      if (c.day === 'week')
        return c.say(
          ['ollila', 'Marrow School. Two hundred and thirteen. I counted twice.'],
          ['ollila', "I don't know where she came from. I've given her a hook."],
        );
      if (c.day === 'sat' && c.me === 'toby')
        return c.say(
          ['me', "It's Toby Maki. I'm going to be sick on Monday."],
          ['ollila', "You're not sick on Monday, Toby."],
          ['me', 'I might be.'],
          ['ollila', "I've had one empty hook out there since Tuesday. Don't you dare."],
        );
      if (c.day === 'sat')
        return c.say(
          ['ollila', "The school's closed. It's Saturday."],
          ['me', 'You picked up.'],
          ['ollila', "It's the only day I get anything done."],
        );
      if (c.me === 'june' && c.n > 0) return c.say(['ollila', 'June Maki, I can *hear* you slouching. Stand up straight.']);
      return c.say(['ollila', "Marrow School. He's in a meeting."], ['me', 'Who is?'], ['ollila', 'Whoever you want, hon. He always is.']);
    },
  ],
  [
    '0110',
    async (_s, c) => {
      if (c.day === 'fri') return c.say(['mayor', "If it's about the pasties, six hundred. If it's about the wind, I don't do the wind."]);
      if (lost(c))
        return c.say(
          ['mayor', "Dwight Hale. If you've got a flashlight, it's the gymnasium at seven."],
          ['mayor', "Bring somebody. Don't go alone. That's all I know today."],
        );
      if (c.day === 'sat')
        return c.say(['mayor', 'Mayor Hale. Officially, it was the wiring.'], ['me', 'And not officially?'], ['mayor', 'I ran like a deer.']);
      if (c.day === 'week') return c.say(['mayor', "It's the same speech as last week, only shorter. Everybody asked."]);
      return c.say(['mayor', 'This is the mayor. The mayor is not in.'], ['me', "You're the mayor."], ['mayor', "I'm not in, though."]);
    },
  ],
  [
    '0114',
    async (_s, c) => {
      if (c.me === 'ada')
        return c.say(['gil', 'Marrow Police.'], ['me', "It's me, Gil."], ['gil', '...Is this a test, Chief?'], ['me', "It's all a test, Gil."]);
      if (c.day === 'sat' && c.me === 'toby') {
        if (c.n) return c.say(['gil', 'Marrow Police.'], ['me', 'Still here.'], ['gil', 'Good. Call back every hour.']);
        await c.say(['gil', 'Marrow Police.'], ['me', "Hi. It's Toby Maki. I'd like to report me."]);
        await c.wait(0.8);
        return c.say(['gil', '...As what?'], ['me', 'Found.'], ['gil', 'Hold on. Chief? Chief, pick up. No, just... pick up.']);
      }
      if (lost(c))
        return c.me === 'june'
          ? c.say(
              ['gil', "Marrow Police. If it's about Toby, go slowly. I'm writing it down."],
              ['me', "It's June."],
              ['gil', "...Nothing yet, June. The Chief's on the shore. She hasn't sat down.", { after: 0.5 }],
            )
          : c.say(
              ['gil', "Marrow Police. If it's about Toby, go slowly. I'm writing it down."],
              ['me', 'I just wanted to know if there was anything.'],
              ['gil', 'Me too.', { after: 0.5 }],
            );
      if (c.day === 'sat' || c.day === 'sun') return c.say(['gil', "Marrow Police. He's home. He's *home*. What do you need?"]);
      if (c.day === 'week')
        return c.say(['gil', "Marrow Police. It's quiet. I finished a whole crossword."], ['me', 'All of it?'], ['gil', "There's one in pencil."]);
      if (c.n) return c.say(['gil', "Marrow Police. No, we haven't caught him. He's very fast."]);
      return c.say(['gil', 'Marrow Police. Is it the raccoon?'], ['me', 'What raccoon?'], ['gil', 'He got into the evidence. He took the evidence.']);
    },
  ],
  [
    '0118',
    async (_s, c) => {
      if (c.day === 'sun') return c.say(['wally', "Pelto's. I can't talk. I've got the big one to light."]);
      if (lost(c) && c.day !== 'fri')
        return c.say(['wally', "Pelto's. If it's about the boy, I've looked behind the screen twice. I'm going again."]);
      if (c.day === 'week') return c.say(['wally', "Pelto and Daughter. ...We're trying it out."]);
      if (c.n) return c.say(['wally', "Pelto's. Still closed. Still open to ideas."]);
      await c.say(['wally', "Pelto's Drive-In. We're closed. What would you want to see?"]);
      const k = await c.pick(['Something funny', 'Something scary', 'Something short']);
      await c.say(
        ['me', ['Something funny.', 'Something scary.', 'Something short.'][k]],
        [
          'wally',
          [
            "Good. That's what my wife always picked. Every week.",
            'Tina used to sit on the roof for those. My roof. In April.',
            'I had a short one. It was about a duck. People asked for it by name.',
          ][k],
        ],
        ['wally', "If you're on Main Street. My daughter's place. Is it busy?"],
      );
      const b = await c.pick(['Really busy', 'Not very']);
      setFlag('tel.pelto', 1);
      return b === 0
        ? c.say(['me', "It's really busy."], ['wally', '...Good. Good for her.'])
        : c.say(['me', 'Not very.'], ['wally', "Go in and rent something. Don't say I said."]);
    },
  ],
  [
    '0119',
    async (_s, c) => {
      if (lost(c))
        return c.say(
          ['tina', "Second Reel. He's in the window, on the counter and on the TV."],
          ['tina', "Tell me where else, and I'll put him there."],
        );
      if (c.day === 'sun') return c.say(['tina', "I'm not here. I'm at my dad's. Don't make a thing of it."]);
      if (flag('tel.pelto') === 1) {
        await c.say(['tina', "Second Reel. You're late."], ['me', "I haven't rented anything."], ['tina', "Then you're early. What do you want?"]);
        if ((await c.pick(['Your dad asked if you were busy', 'Something with a dog in it'])) === 0) {
          setFlag('tel.pelto', 2);
          await c.say(['me', 'Your dad asked if you were busy.'], ['tina', "He's parked across the street. He can *see* I'm not busy."]);
          await c.wait(0.9);
          return c.say(
            ['tina', '...Did he say anything else?'],
            ['me', 'He said not to say he said.'],
            ['tina', "Yeah. That's him.", { after: 0.5 }],
          );
        }
      } else if (c.n) return c.say(['tina', "Second Reel. It's two dollars a night. Three if you tell me how it ends."]);
      else await c.say(['tina', "Second Reel. You're late."], ['me', "I haven't rented anything."], ['tina', "Then you're early. What do you want?"]);
      return c.say(
        ['me', 'Something with a dog in it.'],
        ['tina', 'Does the dog have to make it?'],
        ['me', 'Yes!'],
        ['tina', "Then I've got nothing with a dog in it."],
      );
    },
  ],
  [
    '0121',
    async (_s, c) => {
      if (c.day === 'week') return c.say(['ines', 'The Vista. Standing room. I bought a new E. It was four dollars.']);
      if (lost(c)) return c.say(['ines', 'The Vista. Nobody came last night. I left the sign on for him.']);
      if (c.n) return c.say(['ines', 'The Vista. Somebody was asleep in row four. I let the picture run again.']);
      return c.say(
        ['ines', "The Vista. The Tenant of Pier Nine, at eight. I'm short an E."],
        ['me', 'So what does the sign say?'],
        ['ines', "It's a three. If you squint, it's an E. Squint."],
      );
    },
  ],
  [
    '0125',
    async (_s, c) => {
      if (lost(c))
        return c.say(['arvo', "Kivela's. Flashlights are on the counter. Batteries too."], ['me', 'How much are they?'], ['arvo', 'Just take them.']);
      if (c.day === 'week') return c.say(['arvo', "Kivela's. Three pumpkins left. You can't have them. I know them now."]);
      if (c.day === 'sat') return c.say(['arvo', "Kivela's. Come get a pumpkin. Get two. They're shy."]);
      if (c.n) return c.say(['arvo', "Kivela's. Have you thought about the pumpkin?"]);
      return c.say(
        ['arvo', "Kivela's. Do you need a pumpkin?"],
        ['me', 'No, thank you.'],
        ['arvo', 'Do you *know* anybody?'],
        ['me', 'How many do you have?'],
        ['arvo', "...Let's say enough."],
      );
    },
  ],
  [
    '0129',
    async (_s, c) => {
      if (c.day === 'sat' || c.day === 'sun') {
        if (c.me !== 'toby') return c.say(['ray', "Maki Towing. We're closed. My boy's home."]);
        if (c.n) return c.say(['ray', 'Maki Towing. ...Hi, Toby.'], ['me', 'How did you know?'], ['ray', 'I just say that now.']);
        await c.say(['ray', 'Maki Towing.'], ['me', "It's me. I'm just checking."], ['ray', 'Checking what?'], ['me', 'That you pick up.']);
        await c.wait(0.8);
        return c.say(['ray', 'I pick up.', { after: 0.7 }]);
      }
      if (c.day === 'week') return c.say(['ray', "Maki Towing. Leave it where it is, I'll come by. No charge this week."]);
      if (lost(c)) {
        await c.say(['ray', "Maki Towing. I'm out looking. If you've seen my boy, talk till it stops.", { after: 0.1 }]);
        beep();
        await c.wait(1);
        return c.me === 'june'
          ? c.say(['me', "It's just me, Dad.", { sad: true, after: 0.8 }])
          : c.say(['me', "I haven't. I'm looking too.", { after: 0.6 }]);
      }
      await c.say(['ray', "Maki Towing. If you're in a ditch, stay there.", { after: 0.1 }]);
      beep();
      await c.wait(0.6);
      return c.say(['me', by(c, { june: "Dad? It's June. I'm not in a ditch." }, "...I'm not in a ditch.")]);
    },
  ],
  [
    '0133',
    async (_s, c) => {
      if (lost(c)) return c.say(['nora', "The Current. Page one's his. So's page two."], ['nora', "If you've got a better photograph, run."]);
      if (c.day === 'sat' && !flag('tel.headline')) {
        /* today's is out, and says HOME (kit/current.ts). There is none on Sunday */
        await c.say(['nora', 'The Current. Today it just said HOME. I need one word for Monday. Go.']);
        const k = await c.pick(['Found', 'Supper', 'Pie'], 1);
        setFlag('tel.headline', ['Found', 'Supper', 'Pie'][k]);
        return c.say(
          ['me', ['Found.', 'Supper.', 'Pie.'][k]],
          [
            'nora',
            [
              "Found. It fits. I've got the big letters for it.",
              '...Supper. Yeah. Hold on, I have to blow my nose.',
              "Pie. ...You know what? That's the only thing anybody's told me all day.",
            ][k],
          ],
        );
      }
      if (c.day === 'week') return c.say(['nora', "The Current. Nothing happened today. I'm putting it on page one."]);
      if (c.n) return c.say(['nora', 'The Current. Still four pages. Still Monday, it feels like.']);
      return c.say(['nora', 'The Marrow Current. Is it news, or is it a cat?'], ['me', "It isn't a cat."], ['nora', "Too bad. I'm one cat short."]);
    },
  ],
  [
    /* the number in the notebook. Before Saturday it rings and rings: see `will` below */
    '0136',
    async (_s, c) => {
      const toby = c.me === 'toby';
      if (flag('tierney.name'))
        return c.say(['tierney', "Hello? ...Oh, it's you. I've got the map out."], ['tierney', "It doesn't look far. It never did, on a map."]);
      await c.say(
        ['tierney', 'Hello?'],
        ['me', `Hello. My name is ${c.name}. I found a notebook.`],
        ['tierney', 'Where?'],
        ['me', toby ? "In a lake. It's dry, though." : 'By a lake. Your number is in it.'],
      );
      await c.wait(0.8);
      await c.say(['tierney', 'Is there a strip of pictures in it? From a booth?'], ['me', 'She makes a different face in each one.']);
      await c.wait(1.6);
      await c.say(['tierney', "That's Roz. That's my sister.", { sad: true, after: 0.7 }]);
      if ((await c.pick(['Roz what?', 'What was she like?'])) === 0) await c.say(['me', 'Roz what?']);
      else await c.say(['me', 'What was she like?'], ['tierney', "Late. For everything. We'd keep her plate warm.", { after: 0.7 }]);
      await c.say(
        ['tierney', 'Rosalind Tierney. She was twenty. She wanted to see the ocean.'],
        ['me', toby ? 'She got as far as us.' : 'She got as far as Marrow.'],
      );
      await c.wait(0.9);
      await c.say(['tierney', '...Is it nice there?']);
      const k = await c.pick(["It's mostly a lake", "There's pie"]);
      await c.say(
        ['me', ["It's mostly a lake.", "There's pie."][k]],
        ['tierney', `She'd have stopped for ${['a lake', 'pie'][k]}. She stopped for everything.`, { after: 0.6 }],
        ['tierney', "Would you hold on to it for me? I'd like to come and get it."],
        ['me', toby ? "Okay. I'm home all the time now." : 'Okay. We will.'],
      );
      setFlag('tierney.name');
      advance('tierney', 2);
    },
  ],
  [
    '0140',
    async (_s, c) => {
      if (lost(c)) return c.say(['dot', "Marrow Lanes. We're closed. Everybody's out looking. I'm watching the phone."]);
      if (c.day === 'sat')
        return c.say(['dot', "Marrow Lanes. It's everybody tonight. What size shoe are you?"], ['me', 'Small.'], ['dot', 'Everybody says small.']);
      if (c.n)
        return c
          .say(['dot', "Lanes. Kyle can't come to the phone. He's behind the pins. Hear that?"])
          .then(() => (A.sfx('crash', { v: 0.12, r: 1.7 }), c.wait(0.6)));
      await c.say(['dot', 'Marrow Lanes. Hold on...', { after: 0.1 }]);
      A.sfx('crash', { v: 0.16, r: 1.7 });
      await c.wait(0.9);
      return c.say(['dot', 'That was lane seven.'], ['me', 'I thought there were six.'], ['dot', 'There are six.']);
    },
  ],
  [
    '0142',
    async (_s, c) => {
      const w = c.day === 'week';
      await c.say([
        'toby',
        w ? "You've reached the Makis. There's four of us now. Say which one." : "You've reached the Makis. This is Toby. Dad's under a truck.",
        { name: 'The machine', after: 0.1 },
      ]);
      beep();
      await c.wait(lost(c) ? 1.8 : 0.7);
      if (w) return c.say(['me', by(c, { wren: 'The new one, I expect.' }, '...All of them.')]);
      if (lost(c)) return c.me === 'june' ? c.say(['me', '...Hi, Toby.', { sad: true, after: 1 }]) : c.wait(0.6);
      if (c.me === 'toby') return c.say(['me', 'Hi, me. You can come in now.', { after: 0.6 }]);
      return c.say(['me', by(c, { june: "That's not what we agreed on, Toby." }, "...Never mind. I'll come by.")]);
    },
  ],
  [
    '0144',
    async (_s, c) => {
      if (c.me === 'dez')
        return c.say(
          ['lorraine', "Whitlocks'."],
          ['me', "It's me."],
          ['lorraine', "Baby, you're supposed to be here."],
          ['me', "I'm on my way."],
          ['lorraine', "You're on a *telephone*."],
        );
      if (lost(c) && c.me === 'june')
        return c.say(
          ['lorraine', 'June? Honey. Have you eaten?'],
          ['me', 'Yes.'],
          ['lorraine', 'What?'],
          ['me', '...Food.'],
          ['lorraine', "I'm sending Dez over with a plate."],
        );
      if (lost(c)) return c.say(['lorraine', "Whitlocks'. I'm making lanterns. I don't know what else to do with my hands."]);
      if (c.day === 'sat')
        return c.say(
          ['lorraine', "Whitlocks'. Somebody left four pies on my step, and I don't know one of the dishes."],
          ['lorraine', "I think that's a good sign. Is that a good sign?"],
          ['me', "It's the best one."],
        );
      if (c.day === 'week' || c.day === 'sun') return c.say(['lorraine', "This is Lorraine. ...No, that's all. I just like saying it."]);
      if (c.me === 'june') return c.say(['me', 'Is Dez there?'], ['lorraine', "He's counting something. He says he can't stop at four hundred."]);
      return c.say(
        ['lorraine', "Whitlocks'. If it's the dam, he's asleep. If it isn't, hello!"],
        ['me', 'Wrong number. Sorry.'],
        ['lorraine', "That's all right. You're the only one who's called."],
      );
    },
  ],
  [
    '0147',
    async (_s, c) =>
      c.day === 'week'
        ? c.say(['koski', '...Koski. What? No. I was asleep.'], ['me', 'Sorry!'], ['koski', "Don't be. Wake me tomorrow. I want to do it again."])
        : lost(c)
          ? c.say(['koski', "Koski. I've got my chair by the window. I'm watching the road."], ['koski', "I'd be up anyhow."])
          : c.say(['koski', "Koski. I'm awake."], ['me', "It's the middle of the day."], ['koski', "I know. I'm getting ahead."]),
  ],
  [
    '0149',
    async (_s, c) =>
      c.n
        ? c.say(['brandt', 'Brandt. Twelve cents.'], ['me', "I didn't ask yet."], ['brandt', 'You were going to.'])
        : c.say(
            ['brandt', 'Brandt. Read me the little numbers on your meter.'],
            ['me', c.kind === 'booth' ? "I'm in a phone booth." : "I'm not calling about the meter."],
            ['brandt', "Then what's a light cost you? ...Think about it."],
          ),
  ],
  [
    /* scratched on the box in the street. Halvorsen's, twelve lines */
    '0151',
    async (_s, c) => {
      if (c.day === 'week') {
        await c.say(['line', "The number you've dialed has been taken out of service.", { name: '' }]);
        await c.wait(1);
        await c.say(['line', 'Good night.', { name: '', after: 0.5 }]);
        return c.click();
      }
      if (c.n > 1) {
        /* there are four figures on a dial that nobody has thought of: 1955 */
        if (c.n === 2) await c.say(['line', 'Number, please.'], ['me', "I don't know anybody's number."]);
        await c.say([
          'line',
          c.n === 2 ? 'We never had numbers down here, hon. You ask for the *year*.' : 'You ask for the year, hon. Any year.',
          { after: 0.4 },
        ]);
        return c.click();
      }
      if (c.n) {
        await c.say(['line', "Number, please. ...You rang before. You didn't say if it was still October."]);
        return c.click();
      }
      await c.say(['line', 'Number, please.'], ['me', "...Who's this?"], ['line', "Halvorsen's. Twelve lines. Which one did you want?"]);
      if ((await c.pick(['Seven', "I don't know"])) === 0) {
        await c.say(['me', 'Seven.'], ['line', "That's the church. I'll ring them for you."]);
        bells(0.05, 0.9);
        await c.wait(3.6);
        await c.say(['line', 'No. Nobody. ...Is it still October?', { after: 0.2 }]);
      } else
        await c.say(['me', "I don't know."], ['line', "That's all right. Nobody has, for a good while. ...Is it still October?", { after: 0.2 }]);
      return c.click();
    },
  ],
  [
    '0152',
    async (s, c) => {
      /* from the pay telephone at the back of her own place */
      if (s.w?.name === 'town' && s.w.here?.n === 'heron') {
        if (flag('tel.heron'))
          return c.say(['fern', "Blue Heron. ...You're doing it again."], ['me', 'Yes.'], ['fern', 'Save your dimes, honey. Come sit down.']);
        setFlag('tel.heron');
        return c.say(
          ['fern', 'Blue Heron.'],
          ['me', "It's me."],
          ['fern', 'I know it is, honey. I can *see* you.', { after: 0.4 }],
          ['me', '...Hi.'],
          ['fern', 'That was twenty cents.'],
        );
      }
      if (c.day === 'sat' && c.me === 'toby')
        return c.say(
          ['fern', 'Blue Heron.'],
          ['me', 'Do you deliver?'],
          ['fern', c.own === '0190' ? "Toby Maki, you're forty steps from my door." : 'To you? On foot? In these shoes?'],
          ['me', 'So... yes?'],
          ['fern', 'Stay right there.'],
        );
      if (lost(c))
        return c.me === 'june'
          ? c.say(['fern', "Blue Heron. ...June. The back door's open. It's always open."], ['fern', "You don't have to be hungry."])
          : c.say(['fern', "Blue Heron. Coffee's free for anybody with a flashlight."]);
      if (c.day === 'sat') return c.say(['fern', "Blue Heron. We've been out of pie since ten. He's had most of it."]);
      if (c.day === 'sun') return c.say(['fern', "Blue Heron. I'm up, hon. We're all up."]);
      if (c.day === 'week') return c.say(['fern', "Blue Heron. There's four left, and they're spoken for."]);
      if (c.n) return c.say(['fern', "Blue Heron. Still four. I don't know how I do it."]);
      await c.say(['fern', "Blue Heron. There's four left."]);
      return (await c.pick(['What kind of pie is it?', 'Can you save me one?'])) === 0
        ? c.say(['me', 'What kind of pie is it today?'], ['fern', "Apple. It's always apple. I change the sign for the company."])
        : c.say(['me', `Can you save me one? It's ${c.name}.`], ['fern', "I know who it is. It's in the bag already."]);
    },
  ],
  [
    '0158',
    async (_s, c) => {
      const noise = () => {
        for (let i = 0; i < 3; i++) A.sfx('bleep', { v: 0.12, r: 0.7 + i * 0.35 });
      };
      noise();
      if (c.day === 'sat' && c.me === 'toby' && !c.n)
        return c.say(['curtis', 'Quarter Moon! Is that Toby? You owe Dez a quarter!'], ['me', "It's in the mail!"]);
      if (c.n) return c.say(['curtis', "Quarter Moon! Hello? ...It's nobody. It's always nobody."]);
      await c.say(['curtis', 'Quarter Moon!'], ['me', 'What time do you close?'], ['curtis', 'What?']);
      noise();
      await c.say(['me', 'What time do you close?'], ['curtis', 'Yes!']);
      return c.click();
    },
  ],
  [
    '0162',
    async (_s, c) => {
      if (c.day === 'sun') return c.say(['vic', 'WMRW. Not now, hon. Go turn a light on. Any light.']);
      if (lost(c) && c.me === 'june') {
        await c.say(['vic', 'WMRW. Have you seen Toby Maki?'], ['me', "It's June."], ['vic', "...Stay on a minute. You don't have to say anything."]);
        await c.wait(2.4);
        return c.say(['me', 'Okay. ...Thanks.', { after: 0.6 }]);
      }
      if (lost(c))
        return c.say(
          ['vic', "WMRW. I'm keeping this one open for Toby. You got anything?"],
          ['me', 'No.'],
          ['vic', 'Then turn your porch light on, would you? It helps me.'],
        );
      if (c.day === 'sat' && c.me === 'toby') {
        await c.say(['vic', 'WMRW.'], ['me', "Hi. It's Frog Nine."]);
        await c.wait(0.9);
        return c.say(
          ['vic', "...What'll it be, Frog Nine?"],
          ['me', 'The one about the frog.'],
          ['vic', 'You can have it all day, hon.', { after: 0.5 }],
        );
      }
      if (c.day === 'sat') return c.say(['vic', "WMRW. No requests. It's frogs all day. You know why."]);
      if (c.n)
        return c.say(
          ['vic', 'WMRW. You again. I like you. What was it, last time?'],
          ['me', 'I just like it when somebody picks up.'],
          ['vic', '...Yeah. Me too.'],
        );
      await c.say(['vic', "WMRW, you're on the air. ...You're not. I like to see who hangs up."]);
      const k = await c.pick(['Something fast', 'Something sad', 'The polka']);
      setFlag('tel.request', ['fast', 'sad', 'polka'][k]);
      return c.say(
        ['me', ['Play something fast.', 'Play something sad.', 'Could you play the polka?'][k]],
        [
          'vic',
          [
            "Fast it is. Somebody's got homework.",
            "I've got a whole shelf of sad. It's alphabetical.",
            "There's one man who calls for the polka. Every day. Is this him?",
          ][k],
        ],
      );
    },
  ],
  [
    /* the same digits the wrong way round */
    '0163',
    async (_s, c) =>
      c.n
        ? c.say(['dear', 'Three, six. Write it on your hand, dear.'])
        : c.say(
            ['dear', "You want one-three-six, dear. You've got it backwards."],
            ['me', 'How did you know?'],
            ['dear', "I get one every October. It's always such a bad line."],
          ),
  ],
  [
    '0170',
    async (_s, c) => {
      if (lost(c) && c.me === 'june') return c.say(['dunn', "Marrow Clinic. ...Is that June? I've been meaning to... No. It'll keep. I've kept it."]);
      if (c.day === 'week') return c.say(['dunn', "Marrow Clinic. They've put me on days. Everybody's so *loud*."]);
      if (c.n) return c.say(['dunn', 'Marrow Clinic. Still nobody bleeding. Knock on wood.']);
      await c.say(['dunn', 'Marrow Clinic. Is anybody bleeding?'], ['me', 'No.'], ['dunn', "Then I've got all the time in the world. What is it?"]);
      return (await c.pick(['Just checking the number', "I can't sleep"])) === 0
        ? c.say(['me', 'I was just checking the number.'], ['dunn', 'It works. Nobody ever checks. Thank you.'])
        : c.say(['me', "I can't sleep."], ['dunn', 'Nobody can. Leave a light on, and count something dull.']);
    },
  ],
  [
    '0177',
    async (_s, c) => {
      if (c.n === 0)
        await c.say(
          ['roofs', 'Roofs. Is this Urho?'],
          ['me', 'No.'],
          ['roofs', 'Would you say if it was?'],
          ['me', '...Yes?'],
          ['roofs', "That's just what he'd say.", { after: 0 }],
        );
      else if (c.n === 1)
        await c.say(['roofs', "Tell Urho it isn't about the ladder."], ['me', "What's it about?"], ['roofs', 'The *ladder*.', { after: 0 }]);
      else return c.say(['roofs', "Roofs. No snow yet. I'm just sitting up here."]);
      return c.click();
    },
  ],
  [
    '0178',
    async (_s, c) => {
      if (c.n === 0) {
        await c.say(['urho', "If it's about the roof, the roof is fine.", { after: 0.1 }]);
        A.sfx('thud', { v: 0.5, r: 0.8 });
        await c.wait(1);
        return c.say(['urho', '...Most of it.']);
      }
      await c.say(['urho', "Did he send you? You tell him I've got a ladder."], ['me', 'Whose?']);
      await c.wait(0.9);
      return c.click();
    },
  ],
  [
    /* her daughter counted people for a living, until 1980. The number is on the form that she left behind (src/play/finds) */
    '0180',
    async (_s, c) => {
      if (has('keep-1980')) {
        if (flag('recall.1980')) return c.say(['ojala', 'Ojala. Still one, dear. ...Call any time. I like it when somebody asks.']);
        await c.say(
          ['ojala', 'Ojala.'],
          ['me', 'I found a census form. It says to call you.'],
          ['ojala', '...How many has she got down?'],
          ['me', 'Thirty. Then she crossed it out and wrote thirty-one.'],
        );
        await c.wait(1.3);
        await c.say(
          ['ojala', 'So she put herself in. I always told her to.', { sad: true, after: 0.7 }],
          ['ojala', 'She counted me in 1970 and again in 1980.'],
          ['ojala', "I said, I'm still one, dear.", { after: 0.8 }],
        );
        return setFlag('recall.1980');
      }
      if (c.day === 'sun') return c.say(['ojala', "Ojala. One person, one light. It's on."]);
      if (lost(c))
        return c.say(['ojala', "Ojala. He isn't here, dear. I've looked in all three rooms."], ['ojala', "I'll look again. It's no trouble."]);
      if (c.n) return c.say(['ojala', 'Ojala. Still one.'], ['me', 'I was only checking.'], ['ojala', "That's what she used to say."]);
      return c.say(['ojala', 'Ojala. One person.'], ['me', 'Sorry?'], ['ojala', "It's how my daughter taught me to answer. She liked to know."]);
    },
  ],
  [
    '0183',
    async (_s, c) =>
      lost(c)
        ? c.say(['lou', "Bay Bakery. There's two dozen on the back step for the ones who are looking."], ['lou', "Don't knock. Just take them."])
        : c.n
          ? c.say(['lou', "Bay Bakery. I'm asleep, hon. This is me asleep."])
          : c.say(
              ['lou', "Bay Bakery. It's the middle of my night, so be quick or be sweet."],
              ['me', "What's good?"],
              ['lou', 'At two in the morning? All of it. Now? Go look.'],
            ),
  ],
  [
    '0188',
    async (_s, c) => {
      if (c.day === 'sat' || c.day === 'sun' || c.day === 'week')
        return c.say(
          ['sailor', "Lake Station. Washington says we don't exist. Do I sound all right to you?"],
          ['me', 'You sound fine.'],
          ['sailor', 'Thanks. We wondered.'],
        );
      if (c.n) await c.say(['sailor', "There's no Lake Station. We're not here."], ['me', "Who's we?"], ['sailor', 'Lyle, hang up.', { after: 0 }]);
      else await c.say(['sailor', 'This is not a telephone.'], ['me', 'You picked it up.'], ['sailor', '...I was told not to.', { after: 0 }]);
      return c.click();
    },
  ],
  [
    /* a desk in the dam. It isn't in the book. He counts, and from Friday noon he is out */
    '0195',
    async (_s, c) => {
      if (c.day === 'week')
        return c.say(['vale', "Yes? ...I'm only clearing out my desk."], ['me', 'Is there a lot?'], ['vale', "I don't know. I haven't *counted*."]);
      if (c.day === 'fri' || c.day === 'sat') {
        const how = { name: 'Not Dr. Vale' };
        return c.n
          ? c.say(['sailor', "Dr. Vale's office. It's still me.", how])
          : c.say(
              ['sailor', "Dr. Vale's office. He's out.", how],
              ['me', 'Is he coming back?'],
              ['sailor', 'He left his clipboard here. He *never* leaves his clipboard.', how],
            );
      }
      await c.say(['vale', 'Yes?']);
      if (c.n) {
        await c.wait(1.4);
        await c.say(['vale', 'One. Thank you. Good day.', { after: 0.2 }]);
        return c.click();
      }
      await c.say(['me', 'Sorry. Wrong number.'], ['vale', 'Not at all. How many are you, at home?']);
      await c.wait(0.6);
      await c.say(['me', '...Why?'], ['vale', "It's only for the total. Good day.", { after: 0.2 }]);
      return c.click();
    },
  ],
  [
    /* one sentence a call. Whoever hears all of it has rung ten times */
    '0196',
    async (_s, c) => {
      const k = flag('tel.story') || 0,
        hello = 'This is Dial-a-Story.';
      if (c.day === 'sun')
        return c.say(['kivela', 'No story tonight, dear. Put a light in your window.'], ['kivela', "That's all of it."]).then(() => c.click());
      if (k >= STORY.length) return c.say(['kivela', `${hello} I'm writing the next one. It's about a pumpkin. It's *long*.`]).then(() => c.click());
      if (c.day === 'sat' && c.me === 'toby' && !flag('tel.place')) {
        setFlag('tel.place');
        await c.say(['kivela', `${hello} ...Toby? I've kept your place.`]);
        if (!k) await c.say(['me', "I've forgotten it. Start again."]);
      } else if (!k && lost(c)) await c.say(['kivela', `${hello} I've left it on. Toby's in the middle of one.`]);
      else await c.say(['kivela', k ? hello : `${hello} One sentence a call. I've got a pumpkin to see to.`]);
      setFlag('tel.story', k + 1);
      await c.say(['kivela', STORY[k], { after: 0.5 }]);
      if (k === STORY.length - 1)
        await c.say(
          ['me', by(c, { toby: "I'd have stood next to her.", wren: 'What sort of boot?' }, "That's a good one.")],
          ['kivela', 'The end. ...You called ten times for that. Good for you.'],
        );
      return c.click();
    },
  ],
];
/** Mrs. Kivela's story, for people who are on their own with a telephone. Ten calls: she says so at the end */
const STORY = [
  'Once there was a moth who was afraid of the light.',
  'This made her evenings very long.',
  'So she took a job in a closet, looking after the coats.',
  'It was dark in there, and the coats were good company.',
  'One night the door opened, and it was a girl, looking for her other boot.',
  "“That's my sleeve you're in,” said the girl, and the moth said it was a very good sleeve.",
  "“There's a lamp on in the hall,” said the girl, “and I could stand next to you.”",
  'The moth thought about that until Thursday.',
  'Then the two of them went out and stood in the hall.',
  'It was only a lamp.',
];
/**
 * Four figures from 1951 to 1986 are a year and not a number. Nobody has told anybody. Until somebody is `listed('1955', ...)`, this is what one gets
 */
export const YEAR: Answer = (_s, c) =>
  c.n
    ? c.say(['bev', "That's still a year, hon."], ['me', 'Does it ring?'], ['bev', '...It does. I wish I could tell you where.', { after: 0.6 }])
    : c.say(
        ['bev', "That isn't a number, hon. That's a year."],
        ['me', 'Does anybody ever pick up?'],
        ['bev', "I've never let it ring long enough to find out.", { after: 0.5 }],
      );
export const PEOPLE: [string, Answer][] = T.map(([n, f]) => ['555' + n, f]);
/** how the line itself behaves with a number that is in the book: rings before somebody picks up, 'busy', or 'none' for nobody at home */
export function manners(last4: string, c: { me: string; day: When; own: string }): number | 'busy' | 'none' | null {
  if (last4 === c.own.slice(-4)) return 'busy';
  if (last4 === '0162' && c.me === 'vic') return 'busy';
  if (last4 === '0129' && c.me === 'ray') return 'busy';
  if (last4 === '0136') return c.day === 'sat' || c.day === 'sun' || c.day === 'week' ? 3 : 'none';
  if (c.day === 'sun' && ['0108', '0110', '0114', '0125', '0129', '0133', '0142', '0144', '0158', '0188', '0195'].includes(last4)) return 'none';
  return (
    (
      {
        '0101': 1,
        '0114': 1,
        '0118': 3,
        '0149': 5,
        '0151': 2,
        '0180': 4,
        '0183': 4,
        '0195': 1,
        '0196': 1,
        '0152': 1,
        '0105': 1,
        '0106': 1,
        '0162': 2,
        '0147': 0,
      } as Record<string, number>
    )[last4] ?? null
  );
}

// ---------- everybody else in the world, in the order in which you happen to reach them
const STRANGERS: Answer[] = [
  /* the first one is glad of the company, and rings back */
  async (_s, c) => {
    if (c.n > 1) return c.say(['lindgren', "I told Karl about you. He says who is it. I said, it's a wrong number."]);
    if (c.n)
      return c.say(
        ['lindgren', "It's my wrong number! Wait, I'll sit down."],
        ['lindgren', "...There. The bird's doing well. How's everybody at your house?"],
        ['me', 'Fine, thanks.'],
        ['lindgren', "That's what I like to hear."],
      );
    await c.say(
      ['lindgren', 'Hello? Is that Karl?'],
      ['me', 'No. Sorry. Wrong number.'],
      ['lindgren', "Oh, don't be sorry. It's only rung twice this month."],
    );
    if ((await c.pick(['How are you?', 'Okay. Bye'])) === 0)
      await c.say(
        ['me', 'How are you?'],
        ['lindgren', "Me? I've got a chair, a window and a bird. How are you?"],
        ['me', "I'm okay."],
        ['lindgren', "Okay's good. People are always after better."],
      );
    else await c.say(['me', 'Okay. Bye.'], ['lindgren', 'Goodbye, then. Thank you for calling.']);
    setFlag('tel.glad', 1);
  },
  async (_s, c) => {
    if (c.n > 1) return c.say(['aunt', "She's got the nose. Poor little thing. ...Who is this?"]);
    if (c.n) return c.say(['aunt', "It's a girl!"], ['me', "It's me again. Wrong number."], ['aunt', "It's a *girl!*"]);
    await c.say(
      ['aunt', 'Is it a boy or a girl?'],
      ['me', "It's... I've got the wrong number."],
      ['aunt', 'Then get off the line, dear! Get off the line!', { after: 0 }],
    );
    return c.click();
  },
  async (_s, c) => {
    if (c.n) return c.say(['kid', 'My mom says who is it.'], ['me', 'Nobody. Wrong number.'], ['kid', 'She says nobody can call back after supper.']);
    await c.say(
      ['kid', "Hello. I'm not allowed to answer the phone."],
      ['me', 'You answered it.'],
      ['kid', 'It was ringing.'],
      ['kid', 'Do you want to hear my dog?'],
    );
    A.sfx('bark', { v: 0.4, r: 0.8 });
    await c.wait(0.8);
    return c.say(['kid', "That's him. Bye."]).then(() => c.click());
  },
  async (_s, c) => {
    if (c.n) return c.say(['rhyme', "It's the harbor person! He cried. He's had it framed."]);
    await c.say(['rhyme', 'Quick. What rhymes with harbor?']);
    const k = await c.pick(['Arbor', 'Barber', 'Nothing does']);
    await c.say(
      ['me', ['Arbor?', 'Barber?', 'Nothing does.'][k]],
      [
        'rhyme',
        [
          "Arbor! It's got a tree in it. Bless you.",
          "Barber. He'll hate that. It's perfect.",
          "That's what I said! Forty minutes I've been saying that.",
        ][k],
      ],
      ['rhyme', "It's for a card. He's sixty. Goodbye!", { after: 0 }],
    );
    return c.click();
  },
  async (_s, c) => {
    if (c.n)
      return c.say(
        ['ladder', "I've moved the phone. Now I'm up the ladder with the phone. What is it?"],
        ['me', 'Wrong number.'],
        ['ladder', "Well, it's a nice view."],
      );
    await c.say(['ladder', "Can you hold on? I'm up a ladder.", { after: 0 }]);
    A.sfx('creak', { v: 0.4 });
    await c.wait(0.9);
    A.sfx('thud', { v: 0.7, r: 0.8 });
    await c.wait(1.1);
    return c.say(['ladder', "...I'm not up a ladder."], ['me', 'Are you okay?'], ['ladder', "I'm on the couch. It's a good couch."]);
  },
  async (_s, c) => {
    const play = async () => {
      snd(
        (d, t) =>
          BELLS.forEach((b, i) => (A.osc(d, t + i * 0.44, hz(b - 12), 0.9, 0.16, { w: 'triangle' }), A.osc(d, t + i * 0.44, hz(b), 0.4, 0.05))),
        { rev: 0.3 },
      );
      await c.wait(2.8);
    };
    if (c.n) {
      await play();
      return c.say(['piano', "I've started shutting the window first. It's better with the window shut."]);
    }
    await c.say(['piano', 'Shh. Listen to this.']);
    await play();
    await c.say(['piano', "I can't get it out of my head. Do you know it?"]);
    return (await c.pick(["I've never heard it", "It's a bell"])) === 0
      ? c.say(['me', "I've never heard it."], ['piano', "No. Nobody has. And I don't even play."])
      : c.say(['me', "It's a bell."], ['piano', '...It *is* a bell. Huh. We live nowhere near a bell.']);
  },
  async (_s, c) =>
    c.n
      ? c.say(
          ['one', "It's the wrong number again."],
          ['two', 'Ask them how they are!'],
          ['one', 'She says, how are you.'],
          ['me', 'Fine, thanks.'],
          ['one', 'Fine, thanks!'],
          ['two', "Well, that's nice."],
        )
      : c.say(
          ['one', "It's for you."],
          ['two', "It's not for me. Who'd call me?"],
          ['one', 'Hello? Who did you want?'],
          ['me', 'Wrong number. Sorry.'],
          ['two', 'Who is it?'],
          ['one', "I *told* you. It's for you."],
        ),
  async (_s, c) => {
    const night = c.day === 'tue' || c.day === 'fri' || c.day === 'sun';
    if (c.n)
      return c.say(
        ['asleep', 'I set the clock. I set two clocks. ...Is it you again?'],
        ['me', 'Yes.'],
        ['asleep', "You're better than the clocks."],
      );
    await c.say(
      ['asleep', '...Mm. What time is it?'],
      ['me', cap(c.time) + '.'],
      ['asleep', 'Day or night?'],
      ['me', night ? 'Night.' : 'Day.'],
      ['asleep', night ? 'Oh, good.' : 'Oh, no.', { after: 0 }],
    );
    return c.click();
  },
  async (_s, c) =>
    c.n
      ? c.say(['order', "Order desk. We've got it in beige now."], ['me', 'Got what?'], ['order', "Nobody's ever asked that."])
      : c.say(
          ['order', 'Order desk. Would you like it in brown?'],
          ['me', 'Would I like *what* in brown?'],
          ['order', 'It only comes in brown.'],
          ['me', '...No, thank you.'],
          ['order', 'No. Nobody does.'],
        ),
];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** a machine */
const NOBODY_YET: Answer = async (_s, c) => {
  await c.say(['bev', "We're sorry. That number isn't anybody yet.", { name: 'Recording' }]);
  await c.click();
};
/** what is behind a number that is in no book. The same number is always the same person; a new number is the next one in line */
export function stranger(n: string, dry = false): Answer | 'busy' | 'none' {
  const book: Record<string, number> = flag('tel.strangers') || {};
  let k = book[n];
  if (k === undefined) {
    k = Object.keys(book).length;
    if (!dry) setFlag('tel.strangers', { ...book, [n]: k });
  }
  /* people, and now and then nobody */
  const order: (number | 'busy' | 'none' | 'yet')[] = [0, 1, 2, 'yet', 3, 4, 'busy', 5, 6, 'none', 7, 8],
    w = order[k] ?? (['none', 'yet', 'busy'] as const)[k % 3];
  return w === 'yet' ? NOBODY_YET : typeof w === 'number' ? STRANGERS[w] : w;
}

// Life in town, tried out:
//   ?try=folk&day=mon                  the whole street on that day (&who= &at=x,z,yaw)
//   ?try=folk&id=vera&day=wed          one person, and what they say
//   ?try=smalltalk                     every way of talking, side by side
//   ?try=animals                       the cat, the dog, the porcupine and the gulls, close enough to touch
//   ?try=called                        the ride home past ten porches (&again=1: everybody is called in, one after the other, while you stand there)
//   ?try=evening                       Wednesday at dusk: everybody goes in (&at=-30,38,3.14: Shoreline Road, with somebody at the windows)
//   ?try=lantern&hour=2                Lantern Night (&then=turn: they look at the stage and go on; &then=run: the lights go out from the west)
//   ?try=lastnight&known=some          the porch lights (known: none, some, all)
//   ?try=census&day=mon                for tests/town.mjs
// Whoever has no file in src/play/folk/ yet is played by a stand-in with the place and the draft line of the review. Once everybody has one, the list below
// does nothing and can go.
import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { PI } from '../core/util';
import { CAST, folk, LOCALS, VOICE } from '../actors/cast';
import type { Look } from '../actors/character';
import { LEVELS } from '../levels/index';
import { LOTS } from '../levels/shops';
import { lights, neighbours, populate, shopAt, TOWN, type Day, type Spot } from '../play/folk';
import { talker } from '../play/talk';
import * as state from '../play/state';
import { everyName } from '../play/folk/calls';
import { lanternNight } from '../play/folk/lantern';
import { callers, leftOn, porchLights } from '../play/folk/porch';
import { hearing, PAIRS, person } from '../play/folk/overheard';
import { atWindows, goIn } from '../play/folk/evening';
import { admiral, herring, porcupine } from '../play/folk/pets';
const q = new URLSearchParams(location.search);
/** the street of a day. Saturday evening is a day of its own only for the people: for the street it is `town('dusk', 'sat')` */
const town = (v?: string, day?: string) =>
  (LEVELS.town as (v?: string, day?: string) => ReturnType<typeof LEVELS.town>)(v, day === 'satdusk' ? 'sat' : day);
const N = PI,
  S = 0,
  W = -PI / 2;
type Days = Partial<Record<Day, [at: string | number[], doing?: string, yaw?: number, line?: string, more?: Partial<Spot>]>>;
const some = (id: string, name: string, seed: number, look: Partial<Look>, c: string, p: number, pace: number, days: Days) => {
  if (TOWN[id]) return;
  const at: Partial<Record<Day, Spot>> = {},
    line: Partial<Record<Day, string>> = {};
  for (const [d, [a, k, yaw, l, more]] of Object.entries(days) as [Day, Days[Day]][]) {
    at[d] = { at: a, do: k as Spot['do'], ...(yaw === undefined ? 0 : { yaw }), ...more };
    line[d] = l;
  }
  neighbours({
    id,
    name,
    job: '',
    look: {
      ...folk(seed, 86, 0.45),
      hat: undefined,
      beard: undefined,
      stache: undefined,
      glasses: undefined,
      skirt: undefined,
      ...look,
      name,
      seed,
    } as Look,
    c,
    p,
    pace,
    days: at,
    talk: ({ day }) => (line[day] ? { after: line[day] } : null),
  });
};
const gray = '#c4c0b4',
  dark = '#2a1e18';
/** everybody the review names, with its places and its first drafts */
export function standIns() {
  const w = (p: number[][], line?: string, k = 'carry', speed = 1.05): Days['mon'] => [p[0], k, undefined, line, { path: p.slice(1), speed }];
  some(
    'koski',
    'Mr. Koski',
    5020,
    { age: 74, h: 1.7, fem: 0, hair: { s: 'side', c: '#d8d4ca' }, stache: '#d8d4ca', hat: { s: 'cap', c: '#4a4438', c2: '#3a342a' } },
    '#c8b89a',
    0.64,
    0.85,
    {
      mon: ['bench1.a', 'sit', S, "It isn't broken. It just doesn't work."],
      wed: ['barber.seat1', 'sit', undefined, "There isn't any always. There's only the sides."],
      sat: ['bench1.a', 'sit', S, 'You went all that way for a lamp.'],
      week: ['bench1.a', 'sit', S, 'I slept till ten. I missed the whole morning. Wonderful.'],
    },
  );
  some('fern', 'Fern', 40, { age: 58, h: 1.62, fem: 0.9, hair: { s: 'bun', c: gray } }, '#e8c9a0', 0.95, 1, {
    mon: ['heron.counter', 'pour', undefined, "Four in the bag. That's how many I make."],
    wed: ['heron.counter', 'wipe', undefined, 'Put him by the register. Everybody looks at the register.'],
    sat: ['heron.door', 'wipe', S, 'So she was coming *back*.'],
    week: ['heron.counter', 'pour', undefined, "Four. And for once that's right."],
  });
  some('tess', 'Tess Abad', 5102, { age: 36, h: 1.58, fem: 0.9, skin: '#b9835a', hair: { s: 'bob', c: '#1d1512' } }, '#a8c8c0', 1.1, 1, {
    mon: ['heron.seat1', 'drink', undefined, "I came for two years. That was nine years ago. It's the pie.", { sits: true }],
    wed: ['heron.seat3', 'drink', undefined, "Hold still, I tell people. They're very good at it here.", { sits: true }],
    sat: ['drugs.door', 'stand', S, 'Nothing broken. I looked twice. Once for your father.'],
  });
  some('arvo', 'Arvo', 5103, { age: 52, h: 1.8, fem: 0, belly: 0.03, hair: { s: 'short', c: '#7a6a52' } }, '#d0b48a', 0.66, 1, {
    mon: ['hardware.counter', 'write', undefined, 'Clear. Nobody else asks for clear. I keep them under here for him.'],
    wed: ['hardware.counter', 'write', undefined, "On the door. It sticks. They'll have time to look at him."],
    sat: ['hardware.door', 'lean', S, 'Your dad was in. He bought two bulbs. He never buys two.'],
    week: ['hardware.counter', 'write', undefined, "Three left. I've started to like them."],
  });
  some(
    'kivela',
    'Mrs. Kivela',
    5104,
    { age: 79, h: 1.48, fem: 0.8, hair: { s: 'bun', c: '#e0dcd0' }, glasses: { c: '#3a3028', round: true } },
    '#d8c0d0',
    0.86,
    0.85,
    {
      mon: ['hardware.a', 'watch', undefined, "That isn't for sale. That's Friday."],
      wed: ['hardware.a', 'watch', undefined, "It's put on four pounds since Monday. So have I."],
      sat: [[-43, -18.4], 'carry', S, "It's pumpkin. What else would it be?"],
      week: ['hardware.a', 'watch', undefined, 'Two hundred and thirty. The mayor came second.'],
    },
  );
  some(
    'peltier',
    'Peltier',
    5105,
    { age: 71, h: 1.72, fem: 0, hair: { s: 'bald', c: gray }, glasses: { c: '#8a7a5a', round: true } },
    '#b8b8c8',
    0.58,
    0.8,
    {
      mon: ['peltier.counter', 'tinker', undefined, 'Sunday I turn ninety-four of them back. By hand.'],
      wed: ['peltier.counter', 'tinker', undefined, "Under the one that's right. I'll find out which."],
      sat: ['peltier.door', 'stand', S, "Take four. They don't agree. They never have."],
      week: ['peltier.counter', 'tinker', undefined, 'Ninety-three. One of them was right already.'],
    },
  );
  some('corinne', 'Corinne', 5106, { age: 29, h: 1.68, fem: 0.9, hair: { s: 'crop', c: '#7a3a20' }, phones: 'neck' }, '#e08a9a', 1.12, 1.2, {
    mon: ['soundbarn.counter', 'read', undefined, "If there's an accordion on it, it's in the back. With the shame."],
    wed: ['soundbarn.counter', 'read', undefined, "In the window. Nobody's dying to... Sorry. In the window."],
    sat: ['soundbarn.door', 'lean', N, "There's a tape in the local bin with no name on it. It isn't mine."],
  });
  some('toivo', 'Toivo', 5107, { age: 61, h: 1.74, fem: 0, belly: 0.02, hair: { s: 'side', c: gray } }, '#a8c0d8', 0.74, 1, {
    mon: ['barber.work', 'sweep', undefined, "Sit. That isn't a haircut, that's weather."],
    wed: ['barber.work', 'fold', undefined, "On the mirror. Then there's two of him."],
    sat: ['barber.door', 'sweep', N, 'On the house. You went a long way round for it.'],
    week: ['barber.door', 'sweep', N, 'I dreamed about that step. It was dry.'],
  });
  some('tina', 'Tina Pelto', 5108, { age: 31, h: 1.67, fem: 0.9, hair: { s: 'big', c: '#8a5c30' } }, '#e8a05a', 1.04, 1.2, {
    mon: ['reel.counter', 'write', undefined, "Due back Thursday. My dad would let it slide. That's why he's broke."],
    wed: ['reel.work', 'carry', undefined, 'On top of the TV. They all stand there and stare at it anyhow.'],
    sat: ['reel.door', 'watch', N, 'He can hold the ladder. He may not talk.'],
  });
  some(
    'wally',
    'Wally Pelto',
    5109,
    { age: 61, h: 1.88, build: 1.2, fem: 0, belly: 0.05, hair: { s: 'short', c: gray }, hat: { s: 'cap', c: '#5a4a34', c2: '#3a2f22' } },
    '#c89a6a',
    0.7,
    0.95,
    {
      mon: [[6.9, -15.6], 'read', -0.3, "I'm not looking in her window. I'm parked."],
      sat: [[4.6, -5.4], 'watch', N, 'Tell her the left speaker in there hums. Say a customer said.'],
      week: [[5.2, -5.4], 'talk', N, 'Full house. Fourteen cars and a tractor.'],
    },
  );
  some(
    'onni',
    'Onni Salmela',
    5110,
    { age: 69, h: 1.7, fem: 0, hair: { s: 'bald', c: gray }, glasses: { c: '#3a3028', round: false } },
    '#b0a8d0',
    0.65,
    0.85,
    {
      mon: ['hobby.work', 'tinker', undefined, 'Three cards, one boy, no hurry. I close at five.'],
      wed: ['hobby.work', 'tinker', undefined, "By the train. That's where he stands."],
      sat: ['hobby.door', 'stand', N, "The train's been slow all week. Go see if it's better."],
    },
  );
  some('curtis', 'Curtis', 5111, { age: 20, h: 1.82, build: 0.92, fem: 0, hair: { s: 'mop', c: dark } }, '#9ad0a0', 0.8, 1, {
    mon: ['arcade.counter', 'lean', undefined, "Four to the dollar. Don't ask me about Star Pike."],
    wed: ['arcade.counter', 'lean', undefined, "By the scores. That's the only wall anybody reads."],
    sat: ['arcade.door', 'lean', S, 'You owe Statistics a quarter. He told me twice.'],
  });
  some(
    'dot',
    'Dot Beaudry',
    5112,
    { age: 63, h: 1.64, fem: 0.8, belly: 0.03, skin: '#b98a62', hair: { s: 'crop', c: '#8a857a' } },
    '#d8b070',
    0.82,
    1,
    {
      mon: ['lanes.door', 'wipe', N, 'Lane seven drops one pin a night, all by itself.'],
      wed: ['lanes.door', 'watch', N, 'At the shoe counter. They all stand there in their socks.'],
      sat: ['lanes.door', 'wipe', N, "What size are you? It's everybody tonight. Tell your dad."],
      week: ['lanes.door', 'wipe', N, "Lane seven's stopped. I stayed up for it and everything."],
    },
  );
  some('kyle', 'Kyle', 5113, { age: 17, h: 1.8, build: 0.9, fem: 0, hair: { s: 'mop', c: '#8a5c30' } }, '#c8a8a0', 0.79, 0.9, {
    wed: [[-26.8, -7.4], 'watch', 0.4, "He holds, I tape. It's not a conversation."],
    week: [[-12.4, -5.2], 'talk', -PI / 2, "Can't talk. We're talking."],
  });
  some('connie', 'Connie Lund', 5114, { age: 16, h: 1.63, fem: 0.8, hair: { s: 'pony', c: '#c79f5c' } }, '#f0b0c0', 1.2, 1, {
    wed: [[-26.2, -6.6], 'watch', PI - 0.4, "He holds, I tape. It's not a conversation."],
    week: [[-13.4, -5.2], 'talk', PI / 2, 'Is he looking? Then we are talking.'],
  });
  some('della', 'Della Savela', 5115, { age: 49, h: 1.66, fem: 0.9, hair: { s: 'bob', c: '#5a3d24' } }, '#a0c8d8', 1.02, 1, {
    mon: ['cleaners.door', 'fold', N, "Check your pockets. I've got a drawer full of other people's keys."],
    wed: ['cleaners.door', 'fold', N, 'Take a wire one. The wooden ones belong to dead people.'],
    sat: ['cleaners.door', 'fold', N, 'Paid in advance, October of sixty-three. No name on the ticket.'],
    week: ['cleaners.door', 'fold', N, "Her sister came for the coat. I'd kept it pressed."],
  });
  some(
    'otto',
    'Otto Brandt',
    5116,
    { age: 70, h: 1.76, build: 0.94, fem: 0, hair: { s: 'short', c: '#8a857a' }, hat: { s: 'cap', c: '#5a5e60', c2: '#3a3e40' } },
    '#a8a8a0',
    0.62,
    0.8,
    {
      mon: [
        [-20, -17.6],
        'write',
        undefined,
        "Meter's fine. Tell your father the meter's fine.",
        {
          path: [
            [-38, -17.6, N],
            [-49, -17.6, N],
          ],
        },
      ],
      wed: ['meter4', 'write', S, "I haven't got a window. Pin it on the bag."],
      sat: [[-49.4, -5], 'write', N, "It's my eyes."],
      week: [[-20, -17.6], 'watch', S, 'The new fellow read my meter. He had to sit down.'],
    },
  );
  some('helmi', 'Helmi Aho', 5117, { age: 71, h: 1.6, fem: 0.8, hair: { s: 'bun', c: '#e0dcd0' } }, '#9ac09a', 0.9, 0.85, {
    mon: ['bench3.a', 'sit', S, "Tell my sister it's going to rain. She's behind you."],
    wed: ['roses.door', 'watch', N, "Ask her if she's eaten."],
    sat: ['bench3.a', 'sit', S, "Mine's the apple."],
    week: ['bench3.a', 'sit', S, "She hasn't stopped talking since Sunday."],
  });
  some('lempi', 'Lempi Aho', 5117, { age: 69, h: 1.6, fem: 0.8, hair: { s: 'bun', c: '#d0ccc0' } }, '#c0a0c8', 1, 1, {
    mon: ['bench3.b', 'sit', S, 'Tell her I can see the sky from here too.'],
    wed: ['bakery.door', 'watch', N, "You're both right here. I'm not a telephone."],
    sat: ['bench3.b', 'sit', S, "Tell her mine's the apple."],
    week: ['bench3.b', 'sit', S, "I've got thirty-five years of it saved up."],
  });
  some(
    'gil',
    'Gil',
    5118,
    { age: 29, h: 1.82, fem: 0, hair: { s: 'short', c: '#5a3d24' }, hat: { s: 'patrol', c: '#3a3228', c2: '#2a231b' } },
    '#c8b070',
    0.72,
    1,
    {
      mon: [[50.2, -15.4], 'eat', 0.4, 'I made two. I always make two.'],
      wed: [[50.4, -16.6], 'sit', 0, "I've done this side. I'll do the other side when my hands stop."],
      sat: [[-16.4, -16.4], 'watch', 0.4, "That's mine. He took mine."],
      week: [[50.2, -15.4], 'eat', 0.4, 'Slept nine hours. The Chief says it shows.'],
    },
  );
  some('posy', 'Posy', 5003, { age: 6, h: 1.1, hat: { s: 'beanie', c: '#e8b43a', c2: '#c8502f' } }, '#ffb0a0', 1.72, 1.1, {
    mon: ['chalk', 'chalk', S, "I'm allowed up to this crack. This one. Not that one."],
    wed: [[-56.1, -17.5], 'wave', 2.2, "Mom said don't wave at cars. It isn't a car."],
    sat: ['chalk', 'chalk', S, 'Did you see the moths? There were *moths*.'],
    week: ['chalk', 'chalk', S, 'The low one is gone. I looked under everything.'],
  });
  some('dunn', 'Mrs. Dunn', 5011, { age: 34, h: 1.66, fem: 0.8, skin: '#c98f68', hair: { s: 'pony', c: dark } }, '#c9b8a0', 1.08, 1, {
    mon: [[-61.2, -17.9], 'stand', 0.8, 'Two years here, and I still walk the long way round the lake.'],
    wed: ['bench1.b', 'sit', S, "I've had this two years. I never knew how to ring your bell."],
    sat: [[-61.2, -17.9], 'carry', 0.8, "It's from all of nights. Somebody put a bandage on it."],
    week: [[-61.2, -17.9], 'stand', 0.8, 'They put me on days. I keep waking up for it.'],
  });
  some('lou', 'Lou Zanetti', 5119, { age: 52, h: 1.6, fem: 0.9, belly: 0.04, hair: { s: 'bun', c: '#3a2a20' } }, '#f0d0b0', 0.92, 1, {
    mon: ['bakery.step', 'sit', N, "I've been up since two. Say it slowly and pay in coins.", { sits: 0.3 }],
    wed: ['bakery.door', 'fold', N, "He's going in every box I fold."],
    sat: ['bakery.door', 'carry', N, 'Eat that here. I want to watch.'],
    week: ['bakery.door', 'eat', N, 'We tried breakfast, the three of us. We all fell asleep in the jam.'],
  });
  some('vera', 'Vera Niemi', 5120, { age: 61, h: 1.62, fem: 0.8, hair: { s: 'crop', c: '#b8b4aa' } }, '#e8b86a', 0.84, 1, {
    mon: ['school.cross', 'paddle', PI / 2, "Thirty, thirty-one. That's all of you. Go home."],
    wed: ['school.cross', 'paddle', PI / 2, "Thirty. Don't say anything. I can count."],
    sat: ['school.cross', 'paddle', PI / 2, 'Thirty-one.'],
    week: ['school.cross', 'paddle', PI / 2, 'Thirty-two, all week. I count twice for the fun of it.'],
  });
  some('lorraine', 'Lorraine Whitlock', 5121, { age: 37, h: 1.7, fem: 0.9, skin: '#7a4a2e', hair: { s: 'afro', c: '#1d1512' } }, '#f0c860', 0.98, 1, {
    mon: [[46.2, -19], 'talk', W, "Forty. One for every house. I said it out loud, so now it's mine."],
    wed: [[27.4, -18], 'carry', S, 'I put him up myself. Was that wrong?'],
    sat: [[10, -17.8], 'carry', S, 'I made forty. I still have forty.'],
    week: [[-3.4, -17.8], 'talk', S, 'Lorraine. They call me Lorraine now. It took forty lanterns.'],
  });
  some(
    'mayor',
    'Mayor Hale',
    5122,
    { age: 63, h: 1.76, fem: 0, belly: 0.045, hair: { s: 'side', c: gray }, glasses: { c: '#3a3028', round: false } },
    '#d0a0a0',
    0.7,
    1,
    {
      mon: ['hall.door', 'read', S, "Six hundred pasties. You can't un-order a pasty."],
      wed: w(
        [
          [52, -17.8],
          [10, -17.8],
        ],
        "There's a form for that board. Forget the form. Give it here.",
        'carry',
        1.7,
      ),
      sat: ['hall.door', 'talk', S, "I'm told I ran. I'd like it called leading."],
      week: ['hall.door', 'read', S, 'Same speech. Shorter. Everybody asked.'],
    },
  );
  some(
    'aalto',
    'Dr. Aalto',
    5123,
    { age: 55, h: 1.72, fem: 0.8, hair: { s: 'crop', c: '#b8b4aa' }, glasses: { c: '#5a6a7a', round: true } },
    '#b8d0d8',
    0.9,
    1,
    {
      mon: ['dentist.door', 'lean', N, 'I can hear that taffy from here.'],
      wed: ['dentist.door', 'talk', N, "Lower. The ones who'd know him are this tall."],
      sat: ['dentist.door', 'lean', N, "Everybody's giving you pie. Here's a toothbrush."],
      week: ['dentist.door', 'read', N, "I mailed a letter. It's three hundred and twelve steps. I counted."],
    },
  );
  some('nora', 'Nora Laine', 5124, { age: 33, h: 1.68, fem: 0.9, hair: { s: 'pony', c: '#5a3d24' } }, '#e0e0c0', 1, 1.2, {
    mon: ['current.door', 'write', S, "Four pages to fill and it's Monday. Do something, would you?"],
    wed: ['current.door', 'carry', S, 'Page one. Both sides of the fold.'],
    sat: ['current.door', 'write', S, "I need a quote. 'Fine' isn't one."],
    week: ['current.door', 'write', S, 'He asked. It took him four years and six words.'],
  });
  some('arlo', 'Arlo Laine', 5125, { age: 10, h: 1.4, fem: 0, hair: { s: 'mop', c: '#5a3d24' } }, '#a0e0c0', 1.42, 1.2, {
    mon: ['hobby.step', 'sit', N, 'Two goalies for one winger. Last offer, till you say no.', { sits: 0.3 }],
    wed: [[16.6, -17.8], 'carry', S, "He wasn't riding it. He was walking it. He was talking to somebody."],
    week: ['hobby.step', 'sit', N, "I'm not trading. I'm just showing you.", { sits: 0.3 }],
  });
  some('ines', 'Ines Ruiz', 5126, { age: 38, h: 1.64, fem: 0.9, skin: '#b9835a', hair: { s: 'bun', c: '#1d1512' } }, '#f0a080', 1.06, 1, {
    mon: ['marquee', 'pole', N, 'Seven people last night. One was asleep. I let him sleep.'],
    wed: ['marquee', 'pole', N, "Put him where the stars go. Nobody's using it."],
    sat: ['marquee', 'talk', 0.6, 'The projector ran by itself Thursday. I said thank you.'],
    week: ['marquee', 'talk', S, "Standing room. I've never gotten to say it before. Standing room!"],
  });
  some(
    'tomas',
    'Tomás Ruiz',
    5127,
    { age: 70, h: 1.66, fem: 0, skin: '#b9835a', hair: { s: 'side', c: '#d8d4ca' }, stache: '#d8d4ca' },
    '#c0a890',
    0.61,
    0.9,
    {
      sat: [[-5.8, -17], 'talk', -0.9, "It's old. So do I."],
      week: [[-8.6, -17.2], 'watch', S, 'Every seat. I counted from up there. *Every* seat.'],
    },
  );
  some('marisol', 'Marisol', 5128, { age: 16, h: 1.62, fem: 0.8, skin: '#b9835a', hair: { s: 'pony', c: '#1d1512' } }, '#ffc0b0', 1.18, 1, {
    mon: ['vista.door', 'write', S, 'If a train leaves Detroit at nine, how come it never gets here?'],
    wed: ['vista.door', 'write', S, 'Tape one to the popcorn machine. People read that while they wait.'],
    sat: ['vista.door', 'eat', S, "I passed algebra and you came back. My mother's crying about both."],
    week: ['vista.door', 'eat', S, "I did all the change in my head. Turns out that's algebra."],
  });
  some(
    'lund',
    'Captain Lund',
    5129,
    { age: 57, h: 1.78, fem: 0, beard: gray, hair: { s: 'short', c: gray }, hat: { s: 'cap', c: '#22314a', c2: '#1a2436' } },
    '#90b0c8',
    0.68,
    0.9,
    {
      mon: ['drugs.door', 'lean', S, 'Four rowboats. That makes me a captain.'],
      wed: ['drugs.door', 'lean', S, 'Ask me about anything but the dock.'],
      sat: [[-31, -6.4], 'watch', N, "You'd be the boy. Good. That's good."],
      week: ['drugs.door', 'lean', S, 'The Chief took a boat out. She never let go of the dock.'],
    },
  );
  some('ochoa', 'Pete Ochoa', 5130, { age: 20, h: 1.74, fem: 0, skin: '#a8704a', hair: { s: 'crop', c: '#1d1512' } }, '#d8d8e8', 0.78, 1, {
    mon: [[40.4, -5], 'talk', PI / 2],
    sat: [[40.4, -5], 'talk', PI / 2],
    week: [[40.4, -5], 'eat', PI / 2],
  });
  some('krug', 'Lyle Krug', 5131, { age: 19, h: 1.84, fem: 0, hair: { s: 'crop', c: '#c79f5c' } }, '#c8c8d8', 0.73, 1, {
    mon: [[41.6, -5.1], 'talk', -PI / 2],
    sat: [[41.6, -5.1], 'talk', -PI / 2],
    week: [[41.6, -5.1], 'eat', -PI / 2],
  });
  some(
    'swede',
    'Swede Moen',
    5132,
    { age: 64, h: 1.9, build: 1.18, fem: 0, belly: 0.04, beard: '#d8d4ca', hair: { s: 'bald', c: '#d8d4ca' } },
    '#b8a890',
    0.56,
    0.85,
    {
      mon: ['vfw.door', 'sweep', N, "I'm Norwegian. It's been forty years. You get tired."],
      wed: ['vfw.door', 'stand', N, 'Under the flag. People look up for the flag.'],
      sat: ['vfw.door', 'sweep', N, 'Let the dog smell you. He does that with the ones who come back.'],
      week: ['vfw.door', 'sweep', N, "Listen. That's the middle. She hummed it for me."],
    },
  );
  some(
    'ostrander',
    'Mr. Ostrander',
    5133,
    { age: 44, h: 1.8, build: 0.92, fem: 0, hair: { s: 'side', c: '#5a3d24' }, glasses: { c: '#3a3028', round: false } },
    '#c8c0a0',
    0.76,
    1,
    {
      mon: w(
        [
          [72, -6.2],
          [40, -6.6],
        ],
        'Toby Maki, that is still running.',
      ),
      wed: [[74, -18], 'carry', PI / 2, "I read his name out Tuesday. I'd said it before I thought."],
      sat: [[62, -17.8], 'carry', S, "You've got a spelling test to make up. Take your time."],
      week: w(
        [
          [72, -6.2],
          [40, -6.6],
        ],
        'Full roll. I read it twice.',
      ),
    },
  );
  some('rose', 'Rose Tervo', 5134, { age: 66, h: 1.6, fem: 0.9, belly: 0.02, hair: { s: 'bun', c: gray }, scarf: '#7a8b5a' }, '#d8a8b8', 0.88, 0.85, {
    mon: ['roses.door', 'carry', N, 'Mums last. Nobody asks them for more than that.'],
    wed: [[-45.2, -4.7], 'carry', N, 'By the door. Not with the wreaths. By the door.'],
    sat: ['roses.door', 'fold', N, "I'd started on something. I've made it into something else."],
    week: ['roses.door', 'carry', N, "There's one more to make. This one I'm not charging for."],
  });
  some('nettie', 'Nettie Pascoe', 5135, { age: 55, h: 1.65, fem: 0.9, belly: 0.03, hair: { s: 'bob', c: '#8a5c30' } }, '#e8d0a0', 0.94, 1.15, {
    mon: [[45.1, -19.1], 'talk', PI / 2, "I don't count bottles. Tell me what you're short."],
    wed: ['pinestar.door', 'wipe', S, 'On the pay phone. Then nobody can say they were on their way to one.'],
    sat: ['pinestar.door', 'carry', S, "The others are homemade. Mine's got a picture on the box."],
    week: ['pinestar.door', 'wipe', S, "She came in for thread. I got three needn'ts."],
  });
  some(
    'reino',
    'Reino Aho',
    5136,
    { age: 59, h: 1.77, fem: 0, hair: { s: 'short', c: '#8a857a' }, hat: { s: 'cap', c: '#3a4a6a', c2: '#2a3448' } },
    '#a8b8d0',
    0.67,
    1.1,
    {
      mon: w(
        [
          [-58, -6.2],
          [-14, -6.4],
          [22, -6.4],
          [30, -6.2],
        ],
        'Those two send each other postcards. Same house. Same box.',
      ),
      wed: w(
        [
          [30, -6.2],
          [-14, -6.4],
          [-58, -6.2],
        ],
        "One in every box. I'm not supposed to. I did the Navy's twice.",
      ),
      sat: [[23.6, -5.6], 'eat', N, "Thirty-five letters, no stamps. I can't see them. I'm at lunch."],
      week: w(
        [
          [-58, -6.2],
          [-14, -6.4],
          [22, -6.4],
        ],
        'No postcards all week. They just shout.',
      ),
    },
  );
}
/** the marks the street is going to have, until it has them */
export function standInMarks(s: Dir) {
  const w = s.w,
    put = (n: string, x: number, z: number, yaw: number, y?: number) => {
      if (!w.marks[n]) w.mark(n, x, z, yaw, y ?? w.phys.ground(x, z, w.phys.height(x, z) + 0.3));
    };
  for (const [id, x, side] of LOTS) {
    const z = side > 0 ? -19.4 : -4.6,
      yaw = side > 0 ? 0 : PI;
    put(id + '.door', x, z, yaw);
    /* a shop without an inside: whoever works there stands in front of it */
    ['counter', 'work', 'a', 'seat1', 'seat2', 'seat3'].forEach((k, i) => put(`${id}.${k}`, x - 1.6 + i * 1.1, z + side * (i % 2 ? 0.3 : 0), yaw));
  }
  [-47, -7, 29, 51].forEach((x, i) => {
    put(`bench${i + 1}.a`, x - 0.42, -18.6, 0);
    put(`bench${i + 1}.b`, x + 0.42, -18.6, 0);
  });
  put('school.cross', 79, -12, PI / 2);
  put('marquee', -7, -17.2, PI);
  put('bakery.step', 22, -4.7, PI);
  put('hobby.step', 14, -4.7, PI);
  put('chalk', -60, -17.6, 0);
  put('meter4', -49.4, -4.6, 0);
  put('bank.side', -59.6, -2, -PI / 2);
}
/** where somebody comes from on that day, and what the light is like */
export const DAYS: Record<Day, { v: string; who: string; at: number[] }> = {
  mon: { v: 'day', who: 'june', at: [74, -12, W] },
  tue: { v: 'day', who: 'june', at: [0, -12, W] },
  wed: { v: 'dusk', who: 'june', at: [74, -12, W] },
  fri: { v: 'fest', who: 'vic', at: [-60, -12, PI / 2] },
  sat: { v: 'day', who: 'toby', at: [-60, -12, PI / 2] },
  satdusk: { v: 'dusk', who: 'june', at: [0, -12, W] },
  week: { v: 'day', who: 'june', at: [74, -12, W] },
};
/** the street on one day. With &id= only that person, and you stand in front of them */
async function street(s: Dir) {
  const day = (q.get('day') || 'mon') as Day,
    D = DAYS[day],
    id = q.get('id');
  standIns();
  await s.level(() => town(q.get('v') || D.v, day));
  standInMarks(s);
  const at = (q.get('at') || D.at.join()).split(',').map(Number),
    you = s.actor(q.get('who') || D.who, [at[0], at[1]], at[2] ?? 0);
  s.play(you);
  const f = populate(s, day, id ? { only: [id] } : {});
  if (id) {
    const a = f.get(id);
    if (!a) throw new Error(`${id} is not out on ${day}`);
    const y = a.yaw,
      p = a.pos.clone();
    p.x += Math.sin(y) * 1.6;
    p.z += Math.cos(y) * 1.6;
    s.w.phys.resolve(p, 0.3, 1.2);
    you.put(p.x, s.w.phys.ground(p.x, p.z, p.y + 0.4), p.z, y + PI);
    E.player.is(you);
  }
  await s.fadeIn(0.3);
  if (s.fast) {
    /* the test player says hello to everybody it can see from here, and goes */
    await f.ready();
    await s.wait(1);
    return;
  }
  await s.until(() => false);
}
/** every way of talking, side by side in front of the drugstore: one line, three lines and a goodbye, somebody who speaks first, somebody on the move, a story */
async function smalltalk(s: Dir) {
  standIns();
  await s.level(() => town('day'));
  const june = s.actor('june', [-20, -12], W),
    dot = s.actor('dot', [-24, -13], 0.4),
    fern = s.actor('fern', [-28, -10.4], 1),
    toivo = s.actor('toivo', [-32, -13.4], 0.6),
    toby = s.actor('toby', [-36, -11], 0.8);
  dot.busy('wipe');
  toivo.busy('sweep');
  s.play(june);
  let n = 0;
  const on = () => n++;
  talker(
    s,
    dot,
    [
      [
        ['dot', 'Lane seven drops one pin a night, all by itself.'],
        ['me', 'Which one?'],
        ['dot', "The left one. I've got a chair back there now. I sit and wait for it."],
      ],
    ],
    { after: ["Last night I blinked. That's when it goes.", "I'm not scared of it. It's one pin."], on },
  );
  talker(s, fern, [], { on, ask: () => ({ hail: "You're early. Or I'm slow.", after: 'Four in the bag.', again: 'Four.' }) });
  populate(s, 'mon', { only: ['otto'] });
  talker(s, toivo, [], {
    ask: () => ({
      talks: [
        [
          ['toivo', 'Sit.'],
          ['me', "I'm only looking."],
          ['toivo', "That isn't a haircut, that's weather. Sit. It takes ten minutes."],
        ],
      ],
      bye: 'Ten minutes!',
    }),
    on,
  });
  talker(
    s,
    toby,
    [
      [
        ['toby', 'I counted the stairs in our house.'],
        ['me', 'And?'],
        ['toby', 'Thirteen up.'],
        ['toby', 'Twelve down.'],
        ['me', 'You jumped the last one.'],
      ],
    ],
    { on, after: "I don't jump. I land." },
  );
  await s.fadeIn(0.3);
  /* the automated player talks to one of each kind */
  for (const a of [dot, toivo, toby]) {
    const was = n;
    await s.until(() => n > was, { k: 'use', p: () => a.pos, r: 1.3 });
  }
  if (!s.fast) await s.until(() => false);
}
/** the ride home on Monday, or the Friday after */
async function called(s: Dir) {
  const again = !!q.get('again');
  standIns();
  await s.level(() => town(again ? 'fest' : 'dusk', again ? 'week' : 'mon'));
  const june = s.actor('june', again ? [-29, 36] : [150, 36.4], again ? 0 : W);
  s.play(june);
  const c = everyName(s, again ? { again, pace: 2.8 } : {});
  await s.fadeIn(0.3);
  if (again) await c.done();
  else {
    /* on foot it takes a minute and a half. Bring a bicycle in the real scene */
    await s.go('Ride home', [-31, 36], 4);
  }
  if (!s.fast) await s.until(() => false);
}
async function lantern(s: Dir) {
  const hour = q.get('hour') === '2' ? 2 : 1,
    at = (q.get('at') || (hour === 1 ? '-52,-12,1.57' : '-47.5,-12,1.57')).split(',').map(Number);
  standIns();
  await s.level(() => town('fest', 'fri'));
  standInMarks(s);
  s.play(s.actor(hour === 1 ? 'wren' : 'vic', [at[0], at[1]], at[2]));
  const f = lanternNight(s, { hour });
  await s.fadeIn(0.3);
  if (q.get('then') === 'turn' || s.fast) {
    await s.wait(6);
    await f.turn();
    await s.wait(8);
    f.back();
  }
  if (q.get('then') === 'run' || s.fast) {
    await s.wait(4);
    const t = s.t;
    await f.run({ dark: () => -58 + (s.t - t) * 3.95 }).done;
  }
  if (!s.fast) await s.until(() => false);
}
/** what the player has done since Monday, for the last night */
async function lastnight(s: Dir) {
  const k = q.get('known') || 'some',
    all = ['koski', 'fern', 'gil', 'pelto', 'dunn', 'whitlock', 'peltier', 'aho', 'tierney', 'brandt'];
  if (k !== 'none') for (const id of k === 'all' ? all : ['fern', 'pelto', 'aho']) state.advance(id, 3);
  if (k !== 'none') for (const id of ['toivo', 'lou', 'dot', 'arvo', 'rose']) state.meet(id);
  standIns();
  await s.level(() => town('final', 'sun'));
  standInMarks(s);
  await s.cut(async () => {
    s.bg(s.fadeIn(1.5));
    await porchLights(s);
  });
  if (!s.fast) await s.until(() => false);
}
/** Wednesday, when it gets dark: everybody goes in, and the lamps come on over nobody. Then Shoreline Road, with somebody at the windows */
async function evening(s: Dir) {
  standIns();
  await s.level(() => town(q.get('v') || 'dusk', 'wed'));
  standInMarks(s);
  const at = (q.get('at') || '-16,-12,-1.57').split(',').map(Number);
  s.play(s.actor('june', [at[0], at[1]], at[2]));
  const f = populate(s, 'wed');
  atWindows(s);
  await s.fadeIn(0.3);
  await f.ready();
  await s.wait(3);
  await goIn(s, f).done;
  if (!s.fast) await s.until(() => false);
}
/** the cat and the dog where one can walk round them */
async function animals(s: Dir) {
  await s.level(() => town('day', 'mon'));
  s.play(s.actor('toby', [-30.5, -12], N));
  herring(s, [-31.6, 0.02, -13.2], { yaw: 0.6 });
  admiral(s, [-29, 0.02, -13.4], { yaw: 0.3 });
  porcupine(s, [-33.6, 0.02, -13.6], 1.2);
  await s.fadeIn(0.3);
  if (s.fast) return void (await s.wait(1));
  await s.until(() => false);
}
/** for tests/town.mjs: everybody who is out on that day, a way from one end of the street to the other, and all that a test wants to look at */
async function census(s: Dir) {
  const day = (q.get('day') || 'mon') as Day,
    D = DAYS[day],
    empty = !Object.keys(TOWN).length;
  if (empty) standIns();
  /** the whole thing once more, as often as you like: does a visit leave anything behind? */
  const visit = async () => {
    await s.level(() => town(q.get('v') || D.v, day));
    if (empty) standInMarks(s);
    s.play(s.actor(D.who, [D.at[0], D.at[1]], D.at[2]));
    const f = populate(s, day);
    Object.assign(T, { f, w: s.w });
    await s.fadeIn(0.05);
    await f.ready();
  };
  const T: Record<string, unknown> = {
    s,
    day,
    E,
    TOWN,
    PAIRS,
    LIGHTS: lights(),
    CAST,
    LOCALS,
    VOICE,
    state,
    person,
    shopAt,
    callers,
    leftOn,
    empty,
    visit,
    step: 0,
  };
  (window as any).__town = T;
  await visit();
  T.step = 1;
  await s.until(() => T.walk);
  await s.go('To the other end of the street', [D.at[0] > 0 ? -60 : 74, -12], 4);
  T.step = 2;
  await s.until(() => T.over);
}
export const tries = { folk: street, smalltalk, animals, called, evening, lantern, lastnight, census };

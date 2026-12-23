// The things on the street that answer: what happens when somebody stops in front of the mailbox, the horse, the sock, the stone. Nothing in here is ever needed.
//
//     const town = townLife(s);                           // after the level is open: by day, at dusk, on Lantern Night
//     const town = townLife(s, { skip: ['telescope'] });  // what the scene wants to do itself
//     town.off('horse');  town.off();                     // one thing, or everything, goes away
//     town.times('horse');                                // how often somebody has
//
// To add something: one line in THINGS (where it is, what it is called, what it does) and what is said about it in WORDS.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, damp, PI, V } from '../../core/util';
import type { World } from '../../core/world';
import { DATE, front, type Day } from '../../kit/current';
import { phone } from '../../play/phone';
import type { Dir } from '../../story/director';
import { perch, still, type Perch } from './perch';
import { VIEW } from './plan';
import { lookThrough, mood, words } from './telescope';
/** who and what. 'me' is whoever is played; a line of somebody who is not there is left out, and so is your answer to it */
type Said = [who: string, text: string];
/**
 * What is said, by who is played: 'june' on any day, 'june.mon' on Monday, 'june.gone' while Toby is missing (Tuesday to Friday), 'june.back' from Saturday on,
 * 'june.wed' on one day only. The most exact one wins. '/2' behind it: the second time. No words for somebody: they look, and that is all.
 * June has Toby with her on Monday and Dez on Wednesday; Wren has both on Friday; Toby has June two steps behind him on Saturday.
 */
const WORDS: Record<string, Record<string, Said[]>> = {
  mail: {
    'june.mon': [
      ['me', 'Somebody mailed a pinecone. With a stamp on it.'],
      ['toby', 'I mailed a frog once. He was home before me.'],
    ],
    'june.gone': [['me', 'Reino looked in here. He told me. He looked in all of them.']],
    wren: [
      ['me', 'They used to be green.'],
      ['june', 'Did it help?'],
    ],
    'wren/2': [['me', 'Twenty-two cents? To go *where*?']],
    toby: [['me', 'I’m just checking. For frogs.']],
  },
  phonebook: {
    'june.mon': [
      ['me', 'There’s gum in the H’s. The mayor won’t like that.'],
      ['toby', 'We’re in it twice. Dad put the tow truck in.'],
    ],
    'june.gone': [
      ['me', 'Every number in town. He only knows ours.'],
      ['dez', 'He knows mine. He calls me up to ask what time it is.'],
    ],
    wren: [
      ['me', 'Caldwell. Callahan. Campbell.'],
      ['me', 'It goes right past us.'],
    ],
    'toby.back': [['me', 'I know five numbers now. I learned them on *purpose*.']],
  },
  horse: {
    'june.mon': [
      ['me', 'Ten cents. It hasn’t even got a motor.'],
      ['toby', 'He doesn’t need one. He’s *Clyde*.'],
    ],
    'june.gone': [['me', 'He always wants a dime for this. I always say next time.']],
    wren: [
      ['me', 'He’s got kind eyes. Whose is he?'],
      ['june', 'Anybody’s. For a dime.'],
    ],
    toby: [
      ['me', 'Hi, Clyde.'],
      ['june', 'Have you got a dime?'],
      ['me', 'He doesn’t *want* it.'],
    ],
    'toby/2': [['me', 'Faster. No, Clyde. *Slower*.']],
  },
  soda: {
    'june.mon': [
      ['me', 'Six buttons. All six are lime.'],
      ['toby', 'If you press them all at once, it burps.'],
    ],
    'june.mon/2': [['toby', 'See?']],
    'june.gone': [
      ['dez', 'You have to hit it by the reeds.'],
      ['me', 'That’s a nickel.'],
      ['dez', 'It’s how it says sorry.'],
    ],
    wren: [
      ['me', 'It hums B flat.'],
      ['dez', 'That’s the compressor.'],
      ['me', 'It thinks it’s an A.'],
    ],
    toby: [
      ['me', 'I’m allowed two. Everybody said.'],
      ['june', 'Nobody said.'],
    ],
  },
  newsbox: {
    'june.mon': [
      ['me', '“It’ll come back,” says dam. The *dam* said that?'],
      ['toby', 'What else did it say?'],
    ],
    'june.tue': [['me', 'They used the bad one. He’s halfway out of it.']],
    'june.wed': [
      ['me', 'He always wanted to be in the paper.'],
      ['dez', 'He wanted to be in it for the *frog*.'],
    ],
    wren: [
      ['me', 'Five to four. Who were the four?'],
      ['june', 'I’ve got a list.'],
    ],
    'toby.back': [
      ['me', 'It says I’m home.'],
      ['june', 'It’s the paper. It must be true.'],
    ],
  },
  noticeboard: {
    'june.mon': [
      ['toby', 'I didn’t feed the bear. I fed *a* bear.'],
      ['me', 'Toby.'],
    ],
    'june.wed': [
      ['me', 'They moved the kittens to make room for him.'],
      ['dez', 'The one that’s left bites. He’d have taken that one.'],
    ],
    wren: [
      ['me', '“Clocks go back one hour.” Back to *where*?'],
      ['dez', 'That’s... a really good question.'],
    ],
  },
  honestbox: {
    'june.mon': [
      ['me', 'It says *honest*. It’s bolted down.'],
      ['toby', 'I owe it a nickel. I told it.'],
    ],
    'june.gone': [['me', 'There’s a note in it. “For the boy. Any he wants.”']],
    wren: [
      ['me', 'They’re Wolf Rivers. We had those.'],
      ['june', 'One of those is a *pie*.'],
    ],
    'toby.back': [['me', 'That’s my nickel. We’re even.']],
  },
  plate: {
    'june.mon': [
      ['me', '“You.” It’s right, too.'],
      ['toby', 'How does it *know*?'],
    ],
    'june.gone': [
      ['me', 'It’s got the whole town on it. It hasn’t got him.'],
      ['dez', 'It says “more hill.” We haven’t done more hill.'],
    ],
    wren: [['me', '“Straight down.” That’s not how you get there.']],
    toby: [['me', '“You.” Yes. *Me*.']],
  },
  bottlebank: {
    'june.mon': [
      ['me', 'She’s asleep. She gets up at three.'],
      ['toby', 'Ten cents each. She counts them twice.'],
    ],
    wren: [
      ['me', 'Ring it again.'],
      ['june', 'What for?'],
      ['me', 'It’s a *bell*.'],
    ],
    'toby.back': [['me', 'I’m retired.']],
  },
  sock: {
    'june.mon': [
      ['me', 'Mrs. Kivela says he looked cold.'],
      ['toby', 'There’s nine minutes in there. He’s saving them.'],
    ],
    'june.gone': [['dez', 'It’s wool. It’s probably keeping perfect time.']],
    wren: [
      ['me', 'Is he ill?'],
      ['june', 'It’s the lake side. They feel the wind.'],
    ],
    toby: [['me', 'He’s still got nine.']],
  },
  gauge: {
    'june.mon': [
      ['me', 'Nine feet. They’ll have to paint more numbers.'],
      ['toby', 'It’s measuring *air*.'],
    ],
    'june.gone': [['me', 'Nine feet down, and it still won’t show me anything.']],
    wren: [['me', 'It’s getting shallow over us.']],
    'toby.back': [
      ['me', 'It’s still down.'],
      ['june', 'Come back from the edge, Toby.'],
    ],
  },
  stone51: {
    'june.mon': [
      ['me', '“One bell stayed.” They never say where.'],
      ['toby', 'That’s before *color*.'],
    ],
    'june.gone': [['dez', '“Came here on trucks.” Like it drove itself.']],
    wren: [['me', 'It was one truck. It came nineteen times.']],
    'toby.back': [['me', 'I know where the bell is.']],
  },
  memorial: {
    'june.mon': [
      ['me', 'Mr. Koski reads them out every May. He does his brother last.'],
      ['toby', 'They left *room*.'],
    ],
    'june.gone': [['me', 'I don’t want to read names today.']],
    wren: [['me', '“The lake went over the rest.” That’s us. We’re the *rest*.']],
  },
  nest: {
    'june.mon': [
      ['me', 'Wasps. They’re the only thing up here still on duty.'],
      ['toby', 'They don’t sting if you salute.'],
    ],
    wren: [['me', 'It’s paper. Somebody lives in the paper.']],
    'toby.back': [['me', 'At ease.']],
  },
  tire: {
    'june.mon': [
      ['me', 'You got stuck in this. Twice.'],
      ['toby', 'I wasn’t stuck. I was *in* it.'],
    ],
    'june.gone': [['me', 'It’s only the wind.']],
    wren: [
      ['me', 'We had one. Ours was off a tractor.'],
      ['june', 'Did it go faster?'],
      ['me', 'It went *rounder*.'],
    ],
    'toby.back': [
      ['me', 'I still fit.'],
      ['june', 'Don’t.'],
    ],
  },
  /* flat on your back in the middle of it */
  carousel: {
    'june.mon': [
      ['me', 'You lie in the middle, and the sky goes round.'],
      ['toby', 'If you do it long enough, the *clouds* stop.'],
    ],
    'june.gone': [['me', 'It takes forever to stop.']],
    wren: [['me', 'It doesn’t go anywhere. I like it.']],
    'toby.back': [
      ['me', 'They’re the same ones.'],
      ['june', 'The same what?'],
      ['me', 'Clouds.'],
    ],
  },
  /* said at the top */
  swing: {
    'june.mon': [
      ['me', 'You can see the pier from the top. Only from the top.'],
      ['toby', 'My turn. My turn. My turn.'],
    ],
    'june.gone': [['me', 'He says he can get it over the bar.']],
    wren: [['me', 'Don’t push. I’m doing it.']],
    'toby.back': [['me', 'I can see *home*.']],
  },
  slide: {
    'june.mon': [
      ['me', 'It used to be taller.'],
      ['toby', 'It’s *still* taller.'],
    ],
    wren: [['me', 'Is that all? Again.']],
    toby: [
      ['me', 'My pants squeak.'],
      ['june', 'Everybody’s do.'],
    ],
  },
  sturgeon: {
    'june.mon': [
      ['me', 'Eleven of us sat on this once. It’s the class picture.'],
      ['toby', 'He’s a hundred and fifty. He’s *very* patient.'],
    ],
    wren: [['me', 'Papa caught one with a nose like that.']],
  },
  sundial: {
    'june.mon': [
      ['me', 'It’s an hour slow. It’s always an hour slow.'],
      ['toby', 'It’s right at night, too. It just doesn’t *say* anything.'],
    ],
    'june.gone': [['dez', 'No battery. No parts. I hate how good that is.']],
    'june.week': [['me', 'It’s right. For once it’s right.']],
    wren: [['me', 'It’s right. It’s the rest of you who are early.']],
    'toby.sat': [['me', 'Tomorrow it’s right again.']],
  },
  belfry: {
    'june.mon': [
      ['me', 'They play a tape of a bell. I’ve heard the tape. It’s a *smaller* bell.'],
      ['toby', 'You could keep owls in there. Somebody should.'],
    ],
    'june.gone': [['dez', 'Two hundred and fourteen dollars since 1951. Bells must be a lot.']],
    wren: [
      ['me', 'There’s the hole. Where’s the bell?'],
      ['june', 'Nobody says.'],
      ['me', 'I know where. I *rang* it.'],
    ],
    'toby.back': [['me', 'It’s better where it is.']],
  },
  lostbox: {
    'june.mon': [
      ['me', 'Four gloves. All of them left.'],
      ['toby', 'That one’s mine. No. Mine had a *hole*.'],
    ],
    'june.gone': [['me', 'Four gloves. None of them his. I looked twice.']],
    wren: [['me', 'They’ve only kept the lonely ones.']],
    'toby.back': [
      ['me', 'I was going to be in here.'],
      ['june', 'No. You weren’t.'],
    ],
  },
  chalk: {
    'june.mon': [
      ['me', 'Six legs.'],
      ['toby', 'Posy says he’s *running*.'],
    ],
    'june.gone': [['me', 'She’s put a sun. She says it’s so he knows which way is *up*.']],
    wren: [
      ['me', 'Six legs. Is that what they have now?'],
      ['june', 'Only the fast ones.'],
    ],
    'toby.back': [['me', 'She put a sun where my moth was. That’s okay.']],
  },
  hopscotch: {
    'june.mon': [
      ['me', 'You don’t step on seven.'],
      ['toby', 'Why not?'],
      ['me', 'Nobody knows. You just don’t.'],
    ],
    'june.gone': [['me', '“Home.” It’s eight squares away.']],
    wren: [['me', 'Ours went to ten.']],
    'toby.back': [
      ['me', 'I stepped on seven. Nothing happened.'],
      ['june', 'When?'],
      ['me', '*Monday*.'],
    ],
  },
  fishtable: {
    'june.mon': [
      ['me', '“Advice free. It is not.”'],
      ['toby', 'I’m eleven whitefish. He measured.'],
    ],
    'june.gone': [['me', 'Captain Lund’s been out since five. He isn’t fishing.']],
    wren: [['me', 'Papa’s were bigger. They always are.']],
    'toby.back': [['me', 'I’m *still* eleven.']],
  },
  someday: {
    'june.mon': [
      ['me', '“Do not ask.”'],
      ['toby', 'I asked.'],
      ['me', 'What did he say?'],
      ['toby', 'He said *don’t*.'],
    ],
    'june.gone': [['dez', 'At this rate, by ’88 he pays *you*.']],
    wren: [
      ['me', 'Where does it go?'],
      ['june', 'Nowhere. Since 1974.'],
    ],
    'toby.back': [
      ['me', 'Can we?'],
      ['june', 'No.'],
    ],
  },
  bandstand: {
    'june.mon': [
      ['me', 'It comes back *shorter*.'],
      ['toby', 'Thank you! Thank you!'],
    ],
    'june.gone': [['dez', 'It only carries on a calm day.']],
    wren: [['me', 'You could sing in here. If you sang.']],
    'toby.back': [['me', 'Thank you! Thank you!']],
  },
  'overlook.bench': {
    'june.mon': [
      ['me', 'R and L. That’s Dad’s R.'],
      ['toby', 'L’s for *Mom*.'],
    ],
    'june.gone': [['me', '“Home before the lamps.”']],
    wren: [['me', '“Home before the lamps.” We had that, too.']],
    'toby.back': [
      ['me', 'I was home *after* the lamps.'],
      ['june', 'Once.'],
    ],
  },
  pump: {
    'june.mon': [
      ['me', 'Dad says it’s honest to within a gallon.'],
      ['toby', 'It goes click. That’s *all* it goes.'],
    ],
    'june.gone': [['dez', 'Dry since ’79. It still shows the last guy’s bill.']],
    wren: [['me', 'Ours had a crank. You could *see* the gas.']],
    'toby.back': [['me', 'Click.']],
  },
  doghouse: {
    'june.mon': [
      ['me', 'They haven’t got a dog. They’ve got a cushion.'],
      ['toby', 'I put that in. In *case*.'],
    ],
    'june.gone': [['me', 'I looked in here first. He’d have fit.']],
    'toby.back': [['me', 'Somebody’s *used* it.']],
  },
  busstop: {
    'june.mon': [
      ['me', '“Or when it gets here.”'],
      ['toby', 'That’s when *everything* comes.'],
    ],
    'june.gone': [['me', 'I asked the driver. He went round twice, to look.']],
    wren: [
      ['me', 'Where does it go?'],
      ['dez', 'Away. Weekdays.'],
    ],
    'toby.back': [
      ['june', 'Don’t even look at it.'],
      ['me', 'It’s Saturday. It’s not *coming*.'],
    ],
  },
  plow: {
    'june.mon': [
      ['me', 'She paints the name on again every fall.'],
      ['toby', 'When I’m ten, I can pull the horn. She *said*.'],
    ],
    'june.gone': [['dez', 'Twelve feet of blade. She does Shoreline in one breath.']],
    'toby.back': [['me', 'I’m nearly ten. I’m *very* nearly ten.']],
  },
  watertower: {
    'june.mon': [
      ['me', '“Still here.” Nobody’s ever said who wrote it.'],
      ['toby', 'I know who. I’m not *telling*.'],
    ],
    'june.gone': [['me', '“Still here.” He’d better be.']],
    wren: [['me', '“Still here.” So are we.']],
    'toby.back': [['me', '“Still here.” Me *too*.']],
  },
  sauna: {
    'june.mon': [
      ['me', 'Still warm. It’s always still warm.'],
      ['toby', 'They go in there to get away from each other. *Together*.'],
    ],
    wren: [['me', 'Papa built one. To be polite. He never once went in.']],
  },
  fountain: {
    'june.mon': [
      ['me', 'It works in summer.'],
      ['toby', 'If you put your ear on it, it’s *thinking* about it.'],
    ],
    'toby.back': [['me', 'Still thinking.']],
  },
  pierend: {
    'june.mon': [
      ['me', 'I’ve got four hours of this on tape. Nothing happens in all of them.'],
      ['toby', 'I sneezed in one.'],
    ],
    'june.gone': [['me', 'Four hours of it on tape. I listened to all of it again.']],
    wren: [['me', 'You can’t see it from here. You couldn’t see *this* from there, either.']],
    'toby.back': [['me', 'My feet don’t reach. They did in spring.']],
  },
  // ---- windows
  'drugs.window': {
    'june.mon': [
      ['me', '“Be brave. Bring the kids.” In that order.'],
      ['toby', 'If you’re really sick, you get the *big* bowl.'],
    ],
    wren: [['me', 'Ours had a red one. You could see it from the boat.']],
  },
  'current.window': {
    'june.mon': [
      ['me', 'Seven pegs. Nothing ever happens on a Sunday.'],
      ['toby', 'You can read the whole week walking *backwards*.'],
    ],
    'june.gone': [['me', 'They’ve pegged him up like laundry.']],
    'toby.back': [
      ['me', 'I’m on *five* of them.'],
      ['june', 'Don’t count.'],
    ],
  },
  'bank.window': {
    'june.mon': [
      ['me', 'You give them all your money, and you get *toast*.'],
      ['toby', 'How much is half a toaster?'],
    ],
  },
  'cleaners.window': {
    'june.mon': [
      ['me', 'Number 288. Since June of ’79.'],
      ['toby', 'Maybe she’s just late.'],
    ],
    wren: [['me', 'It’s a dancing dress. Somebody ought to take it out.']],
    'toby.back': [['me', 'She’s *still* late.']],
  },
  'dentist.window': {
    'june.mon': [
      ['me', '“It hurts less than you think.” I think about it a *lot*.'],
      ['toby', 'I’m in the club. I’m in it twice.'],
    ],
    wren: [
      ['me', 'Is that a whole one?'],
      ['dez', 'It’s a model.'],
      ['me', 'Of *whom*?'],
    ],
    'toby.back': [
      ['me', 'I haven’t brushed. For *days*.'],
      ['june', 'Don’t tell Dr. Aalto.'],
    ],
  },
  'loan.window': {
    'june.mon': [
      ['me', 'One ring. “Not for sale.” Then why’s it in the window?'],
      ['toby', 'So it can see *out*.'],
    ],
    'june.gone': [['dez', 'I’ve fixed three things in this window. For the window.']],
    wren: [['me', 'It’s all *somebody’s*.']],
  },
  'vets.window': {
    'june.mon': [
      ['me', '“Bingo Tuesday. No shouting.”'],
      ['toby', 'Then how do you *win*?'],
    ],
    'june.gone': [['me', 'That’s where they hand out the flashlights now.']],
    wren: [['me', 'They fold it so you can’t see how big it was.']],
  },
  'roses.window': {
    'june.mon': [
      ['me', '“The last ones.” She’s had that up since Labor Day.'],
      ['toby', 'They smell like *church*.'],
    ],
    'june.gone': [['me', 'She sent us flowers. I took them back. It isn’t *that*.']],
    wren: [['me', 'She’s wrapped them like they’re cold.']],
  },
  'lanes.window': {
    'june.mon': [
      ['me', '“Leave one of yours.”'],
      ['toby', 'I’m a size two. They’d need a smaller *ball*.'],
    ],
    wren: [['me', 'We had two lanes, and a boy to stand them all up again.']],
  },
  'bakery.window': {
    'june.mon': [
      ['me', '“Do not touch. Friday.”'],
      ['toby', 'I’m not touching. I’m looking *hard*.'],
    ],
    wren: [['me', 'Is that all just for *today*?']],
    'toby.back': [
      ['me', 'I’m just looking.'],
      ['june', 'You’ve got frosting on your ear.'],
    ],
  },
  'pinestar.window': {
    'june.mon': [
      ['me', '“One size fits one.”'],
      ['toby', 'I know where everything is in there. With my eyes shut.'],
    ],
    wren: [['me', 'Who are they all hiding from?']],
  },
};
interface Thing {
  /** what the hand would do */
  label: string;
  at: (w: World) => THREE.Vector3 | null | undefined;
  r?: number;
  /** what happens. `n`: how often it has happened before. `say` says the next words. Left out: only words, and then no more */
  act?: (x: Doing) => Promise<void> | void;
  /** not then */
  not?: (x: { day: Day; who: string; w: World }) => boolean;
}
interface Doing {
  s: Dir;
  w: World;
  n: number;
  day: Day;
  who: string;
  p: THREE.Vector3;
  say: () => Promise<void>;
  o: LifeO;
}
export interface LifeO {
  /** ids of THINGS that the scene does itself */
  skip?: string[];
  /** asked before anything takes money: false, and it stays in the pocket. Left out: there is always a dime */
  pay?: (cents: number, what: string) => boolean;
}
const kid = (w: string) => w === 'toby' || w === 'june' || w === 'wren' || w === 'dez',
  grief = (day: Day, who: string) => who === 'june' && mood(day) === 'gone',
  mark =
    (id: string, h = 1) =>
    (w: World) =>
      w.marks[id] ? w.at(id).add(V(0, h, 0)) : null;
/** sit down where there is something to sit on, and look at what is in front of you */
const bench =
  (id: string, h = 0.47, back = 0) =>
  ({ s, w, say }: Doing) => {
    const m = w.at(id),
      y = w.marks[id][3];
    s.bg(say());
    return perch(s, { on: still(V(m.x - Math.sin(y) * back, m.y, m.z - Math.cos(y) * back), y), h });
  };
const THINGS: Record<string, Thing> = {
  // ---- Main Street
  mail: {
    label: 'Open the mailbox',
    at: (w) => w.obj.postbox?.p,
    act: async ({ s, w, say, p }) => {
      const f = w.obj.postbox.flap as THREE.Object3D;
      A.sfx('metal', { p, v: 0.35, r: 1.3 });
      await sweep(s, 0.25, (k) => (f.rotation.x = 0.9 * k));
      await say();
      await s.wait(0.25);
      await sweep(s, 0.12, (k) => (f.rotation.x = 0.9 * (1 - k)));
      A.sfx('metal', { p, v: 0.5, r: 0.9 });
    },
  },
  phone: { label: 'Use the telephone', at: (w) => w.obj.phonemain, r: 1.3, act: ({ s }) => void phone(s).catch(() => 0) },
  phoneshore: { label: 'Use the telephone', at: (w) => w.obj.phoneshore, r: 1.3, act: ({ s }) => void phone(s).catch(() => 0) },
  phonebook: { label: 'Look in the book', at: (w) => w.obj.phonebook, r: 1.2 },
  horse: {
    label: 'Give it a push',
    at: (w) => w.obj.horse?.p,
    act: async ({ s, w, say, who, p }) => {
      const h = w.obj.horse;
      if (who !== 'toby') {
        h.push(2.4);
        A.sfx('creak', { p, v: 0.25, r: 1.7 });
        return say();
      }
      s.bg(say());
      let was = 0;
      await perch(s, {
        on: h.g,
        at: [0, -0.39, -0.02],
        h: 0.67,
        mode: 'bike',
        hands: [
          [0.17, 0.44, 0.3],
          [-0.17, 0.44, 0.3],
        ],
        keys: [['W S', 'Ride']],
        up: 'Get off',
        step: (dt, my, _mx, t) => {
          h.v += (my * 14 + (t < 0.8 ? Math.sin(t * 7) * 8 : 0)) * dt;
          h.v = clamp(h.v, -3.4, 3.4);
          if (h.v * was < 0 && Math.abs(h.a) > 0.1) A.sfx('creak', { p, v: clamp(Math.abs(h.a)) * 0.6, r: 1.5 + Math.random() * 0.3 });
          was = h.v;
        },
      });
    },
  },
  soda: {
    label: 'Press a button',
    at: (w) => w.obj.soda,
    act: async ({ s, n, say, day, who, p }) => {
      A.sfx('switch', { p, v: 0.4 });
      if (grief(day, who) && s.get('dez') && !n) {
        /* he says where, then it is hit there */
        const t = say();
        await s.wait(1.9);
        A.sfx('thud', { p, v: 0.5, r: 1.2 });
        await s.wait(0.35);
        A.sfx('coin', { p, v: 0.6 });
        return t;
      }
      await s.wait(0.35);
      if (n === 1) {
        for (let i = 0; i < 5; i++) A.sfx('switch', { p, v: 0.3, r: 1 + i * 0.03 });
        await s.wait(0.5);
        A.sfx('bubble', { p, v: 0.9, r: 0.5 });
        await s.wait(0.6);
      } else A.sfx('thud', { p, v: 0.18, r: 0.7 });
      await say();
    },
  },
  newsbox: {
    label: 'Read the front page',
    at: (w) => w.obj.newsbox,
    act: async ({ s, day, say }) => {
      const f = front(day);
      await s.doc({
        kind: 'news',
        title: f.head,
        date: DATE[day === 'sun' ? 'sat' : day].long,
        body: [f.sub + '.', ...f.small.map(([h, l]) => `*${h}.* ${l}.`)],
      });
      await say();
    },
  },
  noticeboard: {
    label: 'Read the notices',
    at: (w) => w.obj.noticeboard,
    act: async ({ s, w, say, day }) => {
      const up = w.obj.posters?.at?.('noticeboard')?.up;
      await s.doc({
        kind: 'typed',
        title: 'On the board',
        body: [
          ...(up
            ? ['*Missing.* Toby Maki, 9. In the middle, where the kittens were.']
            : w.obj.posters
              ? ['Four strips of tape with nothing between them.']
              : []),
          ...(day === 'week' ? [] : ['*Lantern Night.* Friday, October 24. Main Street, at dusk.']),
          '*Found:* one glove, left. It waves.',
          '*Sauna Saturday* at the Ahos’. Bring a towel. Bring wood.',
          '*To whoever feeds the bear* behind the bakery: STOP.',
          '*Choir* needs one bass. We have eleven altos.',
          '*Kittens.* Were 6, now 1. He bites.',
          ...(day === 'week' ? [] : ['*Sunday, 2 am:* clocks go back one hour. So do you?']),
        ],
      });
      await say();
    },
  },
  honestbox: {
    label: 'Look in the box',
    at: (w) => w.obj.honestbox,
    act: ({ who, day, n, say, p }) => {
      if (who === 'toby' && day !== 'mon' && !n) A.sfx('coin', { p, v: 0.6 });
      else A.sfx('wood', { p, v: 0.25, r: 1.4 });
      return say();
    },
  },
  sock: { label: 'Look at the sock', at: (w) => w.obj.sock, r: 1.4 },
  busstop: { label: 'Read the sign', at: mark('busstop', 1.4), r: 1.3 },
  someday: {
    label: 'Read the cards',
    at: mark('boatlot', 1.2),
    act: async ({ s, say }) => {
      await s.doc({
        kind: 'hand',
        title: 'For sale',
        body: ['1974: $900, crossed out', '1976: $750, crossed out', '1979: $400, crossed out', '1982: make offer, crossed out', '1985: do not ask'],
      });
      await say();
    },
  },
  bottlebank: {
    label: 'Ring the bell',
    at: (w) => w.obj.bottlebank,
    act: ({ say, p }) => {
      A.sfx('handbell', { p, v: 0.4, r: 1.25 });
      return say();
    },
  },
  chalk: { label: 'Look at the chalk', at: mark('chalk', 0.3), r: 1.9 },
  hopscotch: { label: 'Look at the squares', at: () => V(58.4, 0.5, -5.6), r: 1.6 },
  // ---- the park
  fountain: {
    label: 'Press the button',
    at: () => V(66.9, 0.95, -1.6),
    act: ({ say, p }) => {
      A.sfx('switch', { p, v: 0.3, r: 0.8 });
      A.sfx('drip', { p, v: 0.3 });
      return say();
    },
  },
  tire: {
    label: 'Push the tire',
    at: (w) => w.obj.tire?.p,
    r: 1.9,
    act: ({ w, say, p }) => {
      w.obj.tire.push(1.5);
      A.sfx('creak', { p, v: 0.2, r: 1.3 });
      return say();
    },
  },
  swing: {
    label: 'Swing',
    at: (w) => w.obj.swing?.p,
    r: 1.6,
    act: async ({ s, w, say, who, day, p }) => {
      const q = w.obj.swing;
      if (!kid(who) || grief(day, who)) {
        q.push(1.1);
        A.sfx('creak', { p, v: 0.2, r: 1.2 });
        return say();
      }
      let told = false,
        was = 0;
      await perch(s, {
        on: q.g,
        at: [0, -2.7, 0],
        h: 0.47,
        hands: [
          [0.24, -1.62, 0],
          [-0.24, -1.62, 0],
        ],
        keys: [['W S', 'Swing']],
        up: 'Get off',
        off: V(p.x, 0, p.z - 1.3),
        step: (dt, my, _mx, t) => {
          /* lean back on the way out, forward on the way back: a push the right way counts, the wrong way hardly slows you */
          if (t < 0.6) q.v += 0.9 * dt;
          if (Math.abs(my) > 0.3) q.v += (Math.sign(my) === Math.sign(q.v || my) ? 1.25 : 0.12) * my * dt;
          q.v = clamp(q.v, -2.3, 2.3);
          if (q.v * was < 0) {
            const k = Math.abs(q.a);
            if (k > 0.12) A.sfx('creak', { p, v: clamp(k) * 0.3, r: 1.1 + k * 0.4 });
            if (k > 0.35) A.sfx('whoosh', { p, v: k * 0.25, r: 0.7 });
            if (k > 0.62 && q.a > 0 && !told) {
              told = true;
              s.bg(say());
            }
          }
          was = q.v;
        },
      });
    },
  },
  slide: {
    label: 'Climb up',
    at: (w) => w.obj.slide?.p,
    r: 1.5,
    not: ({ day, who }) => !kid(who) || grief(day, who),
    act: async ({ s, w, say, p }) => {
      const S = w.obj.slide,
        on = still(S.foot, S.yaw);
      let u = 0,
        v = 0,
        step = 0,
        hit = 0;
      const o: Perch = {
        on,
        h: 0.1,
        keys: [],
        up: 'Climb down',
        off: (S.off as THREE.Vector3).clone(),
        step: (dt, _my, _mx, t) => {
          if (t < 1.5) {
            /* nine rungs */
            on.position.copy(S.rung(clamp(t / 1.5)));
            on.position.y -= 0.04;
            if (Math.floor(t * 6) > step) A.sfx('metal', { p, v: 0.18, r: 1.5 + (step++ % 2) * 0.15 });
          } else if (t > 2.1) {
            v = Math.min(1.5, v + (u < 0.72 ? 1.4 : -1.1) * dt);
            u = Math.min(1, u + Math.max(0.12, v) * dt);
            on.position.copy(S.at(u));
            on.rotation.x = damp(on.rotation.x, u > 0.12 && u < 0.62 ? 0.55 : 0, 9, dt);
            if (!hit++) A.sfx('whoosh', { p, v: 0.4, r: 0.8 });
          } else on.position.lerp(S.at(0), 0.2);
          on.updateMatrixWorld();
          return u >= 1;
        },
      };
      await perch(s, o);
      await say();
    },
  },
  carousel: {
    label: 'Get on',
    at: (w) => w.obj.carousel?.p,
    r: 2.1,
    act: async ({ s, w, say, who, day, p }) => {
      const q = w.obj.carousel;
      if (!kid(who) || grief(day, who)) {
        q.push(1.6);
        A.sfx('creak', { p, v: 0.25, r: 0.9 });
        return say();
      }
      let flat = false,
        told = false,
        t0 = 0,
        turn = 0;
      q.push(1.1);
      await perch(s, {
        on: q.g,
        at: [0, 0.34, 0.78],
        mode: 'curl',
        keys: [
          ['W', 'Push off'],
          ['crouch', 'Lie down'],
        ],
        up: 'Get off',
        sky: () => (flat ? [0.12, 0.62, 0.5] : null),
        step: (dt, my, _mx, t) => {
          if (my > 0.3) q.v = Math.min(flat ? 1.1 : 2.6, q.v + 1.6 * dt);
          /* on your back a little is a lot */
          if (flat && q.v > 1.1) q.v = damp(q.v, 1.1, 2, dt);
          if (E.input.hit.has('crouch')) {
            flat = !flat;
            t0 = t;
          }
          if (flat && !told && t > t0 + 2.5) {
            told = true;
            s.bg(say());
          }
          turn += Math.abs(q.v) * dt;
          if (turn > PI * 2) {
            turn = 0;
            A.sfx('creak', { p, v: 0.16, r: 0.8 });
          }
        },
      });
    },
  },
  sturgeon: {
    label: 'Climb on',
    at: (w) => w.obj.sturgeon,
    r: 2.2,
    not: ({ who }) => !kid(who),
    act: ({ s, say }) => {
      s.bg(say());
      return perch(s, { on: still(V(71.75, 0.32, 16.2), 0.9), h: 0.62, mode: 'bike', up: 'Climb down', off: V(70, 0, 13.9) });
    },
  },
  // ---- up the hill and round about
  memorial: {
    label: 'Read the names',
    at: (w) => w.obj.memorial,
    r: 2,
    act: async ({ s, day, who, say }) => {
      if (!grief(day, who))
        await s.doc({
          kind: 'typed',
          title: 'They went from Marrow',
          body: [
            '*1917*  E. Laine, T. Halvorsen, J. Pascoe',
            '*1942*  W. Niemi, A. Koski, R. Ruiz, H. Brandt',
            '*1967*  D. Kivela',
            'and the lake went over the rest',
          ],
        });
      await say();
    },
  },
  nest: { label: 'Listen', at: (w) => (w.obj.nest ? (w.obj.nest as THREE.Vector3).clone().add(V(0.9, -0.9, -0.9)) : null), r: 1.5 },
  watertower: { label: 'Look up', at: mark('watertower', 1.4), r: 2.2 },
  plow: { label: 'Look in the cab', at: mark('plow', 1.3), r: 2 },
  belfry: { label: 'Look up', at: mark('bellfund', 1.4), r: 1.9 },
  lostbox: { label: 'Look in the box', at: (w) => w.obj.lostbox, r: 1.6 },
  pump: {
    label: 'Squeeze the handle',
    at: (w) => w.obj.pump,
    r: 1.8,
    act: async ({ s, say, p }) => {
      A.sfx('switch', { p, v: 0.5, r: 0.6 });
      await s.wait(0.3);
      await say();
    },
  },
  telescope: {
    label: 'Put in a dime',
    at: (w) => (w.obj.telescope ? (w.obj.telescope.eye as THREE.Vector3).clone().setY(VIEW.y + 1.2) : null),
    r: 1.4,
    act: async ({ s, o }) => {
      if (o.pay && !o.pay(10, 'telescope')) return;
      await lookThrough(s);
    },
  },
  plate: { label: 'Read the plate', at: (w) => w.obj.plate, r: 1.4 },
  'overlook.bench': { label: 'Sit down', at: mark('overlook.bench', 0.5), r: 1.3, act: bench('overlook.bench', 0.45, 0.62) },
  // ---- the shore
  gauge: { label: 'Read the gauge', at: (w) => (w.obj.gauge ? V(10.9, 1.1, 58.5) : null), r: 1.5 },
  stone51: {
    label: 'Read the stone',
    at: (w) => w.obj.stone51,
    r: 1.9,
    act: async ({ s, say }) => {
      await s.doc({
        kind: 'typed',
        title: '1951',
        body: ['The town of Marrow stood two miles down the lake and came here on trucks.', 'One bell stayed.'],
      });
      await say();
    },
  },
  fishtable: { label: 'Read the sign', at: mark('fishtable', 1.1), r: 1.6 },
  bandstand: {
    label: 'Clap your hands',
    at: (w) => (w.obj.bandstand ? (w.obj.bandstand as THREE.Vector3).clone().add(V(0, 1.1, 0)) : null),
    r: 1.8,
    act: async ({ s, say, day, who }) => {
      const a = E.player.a;
      if (grief(day, who)) {
        /* she does not clap */
        await s.say(who, '*Toby!*', { pri: 1, shout: true, g: 'yell' });
        await s.wait(1.6);
        return say();
      }
      a?.do('offer');
      for (const [t, v, r] of [
        [0, 0.8, 1.5],
        [0.34, 0.34, 1.35],
        [0.3, 0.14, 1.2],
        [0.28, 0.05, 1.1],
      ]) {
        await s.wait(t);
        A.sfx('pop', { v, r });
      }
      await s.wait(0.4);
      await say();
    },
  },
  pierend: {
    label: 'Sit on the edge',
    at: mark('pierend', 0.7),
    r: 1.3,
    act: ({ s, say }) => {
      s.bg(say());
      return perch(s, { on: still(V(12, 0.12 - 0.42, 75.3), 0), h: 0.45, off: V(12, 0.12, 74.6) });
    },
  },
  // ---- behind the houses
  sundial: { label: 'Read the time', at: (w) => w.obj.sundial, r: 1.7 },
  sauna: { label: 'Feel the door', at: mark('sauna', 1.1), r: 1.5 },
  doghouse: { label: 'Look inside', at: () => V(-44, 0.8, 20.4), r: 1.9 },
};
/* benches that nobody has taken: a place to be for a while */
for (const id of ['bench2', 'bench4']) THINGS[id] = { label: 'Sit down', at: mark(id + '.a', 0.6), r: 1.2, act: bench(id + '.a', 0.47) };
for (const id of ['drugs', 'current', 'bank', 'cleaners', 'dentist', 'loan', 'vets', 'roses', 'lanes', 'bakery', 'pinestar'])
  THINGS[id + '.window'] = {
    label: 'Look in the window',
    at: (w) => {
      const f = (w.obj.fronts as any[])?.find((q) => q.id === id);
      return f ? V(f.x, 1.3, f.side > 0 ? -19.6 : -4.4) : null;
    },
    r: 1.5,
  };
/** move something from 0 to 1 in `sec` seconds */
const sweep = (s: Dir, sec: number, f: (k: number) => void) => {
  let t = 0;
  return s.p<void>((res) =>
    s.hook((dt) => {
      t += dt;
      f(clamp(t / sec));
      if (t >= sec || s.skipping) (f(1), res());
    }),
  );
};
/** every id there is, for `skip` and for the handbook */
export const TOUCH = Object.keys(THINGS);
export interface TownLife {
  /** take one thing away, or all of them */
  off: (id?: string) => void;
  /** how often somebody has used it */
  times: (id: string) => number;
  /** what can be touched at the moment */
  ids: () => string[];
}
export function townLife(s: Dir, o: LifeO = {}): TownLife {
  const w = E.world!,
    day = ((w.obj.day as Day) ?? 'mon') as Day,
    off: Record<string, () => void> = {},
    n: Record<string, number> = {},
    me = () => E.player.a?.id || '',
    speech = (id: string, k: number) => words(WORDS[id], me(), day, k ? '/' + (k + 1) : ''),
    near = (id: string) => {
      const a = s.get(id),
        P = E.player.pos;
      return a && a.root?.visible !== false && a.pos.distanceTo(P) < 9 ? a : null;
    };
  /** false: the story was talking and nothing has been said */
  const tell = async (L: Said[]) => {
    let gone = false,
      k = 0;
    for (const [q, text] of L) {
      const id = q === 'me' ? me() : q;
      if (q === 'me' ? gone : (gone = !near(id))) continue;
      if (k++ && s.line && s.line.pri >= 1) return true;
      let out = false;
      await s.say(id, text, { pri: 1, start: () => (out = true) });
      if (!out) return k > 1;
    }
    return true;
  };
  const add = (id: string) => {
    const T = THINGS[id],
      p = T.at(w);
    if (!p || o.skip?.includes(id) || T.not?.({ day, who: me(), w }) || (!T.act && !speech(id, 0))) return;
    const said = { k: 0 };
    n[id] = 0;
    const say = async () => {
      const L = speech(id, said.k);
      if (L && (await tell(L))) said.k++;
    };
    off[id] = s.side(
      p,
      T.label,
      async () => {
        const k = n[id]++;
        if (T.act) await T.act({ s, w, n: k, day, who: me(), p, say, o });
        else {
          E.player.a?.lookAt(p);
          await say();
          E.player.a?.lookAt(null);
          /* nothing left to say about it */
          if (!speech(id, said.k)) end(id);
        }
      },
      { id: 'town.' + id, r: T.r ?? 1.7, again: true },
    );
  };
  const end = (id?: string) => {
    for (const k of id ? [id] : Object.keys(off)) {
      off[k]?.();
      delete off[k];
    }
  };
  TOUCH.forEach(add);
  return { off: end, times: (id) => n[id] ?? 0, ids: () => Object.keys(off) };
}

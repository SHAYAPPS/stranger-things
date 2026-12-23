// Toby at your elbow. It is one quarter, so it is one try, so he helps. Most of it is true, and most of it is a second too late.
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import { clamp } from './game';
import type { Machine, Visit } from './machine';
/** what he says when something happens for the first, the second, the third time. After that he has said it.
 * `land 3`: only when the number that comes with it is 3. Whatever has a number in it is said like that, or it will be wrong one day */
const SAYS: Record<string, Record<string, string[]>> = {
  '*': {
    'page:play': ["It's one quarter, so it's one try. I won't say anything."],
    over: ["Doesn't count. You weren't ready."],
    place: ["You're on the table! Everybody has to read you now!"],
    none: ["Eight people are better than you. That's not that many people."],
  },
  mothrun: {
    tip: ['Okay. One, they like you. Two, that is the whole problem.'],
    'land 1': ["There's one on you. You're allowed four."],
    'land 3': ["That's three. I'm not looking."],
    'land 4': ["Four! That's all of the ones you're allowed!"],
    free: ["You let him out! He'll tell the others."],
    stuck: ["He's stuck in the web. He can see you. Go *back.*"],
    web: ["The spider got him. She's probably got kids."],
    bat: ['That was the bat. I was just going to say, bat.'],
    car: ["Cars don't stop for them. It isn't anybody's fault."],
    'home 1': ["That's one home."],
    home: ['', '', 'You go dark and they let go. Like at bedtime.'],
    zap: ["Not that one. That one's blue. Blue is the bad one."],
    moved: ['June. That lamp was over *there* before.'],
    wrong: ["There weren't any moths on it. You have to count them first."],
    smash: ['That was you. You were the bulb.'],
    few: ['Not enough came home. Now you have to tell their moms.'],
    'clear 0': ["That's one yard. Dez says there's nine. He says it a lot."],
    clear: ['That was enough of them. The rest are staying up.'],
    all: ["Every single one! You could just stop now. I'd stop now."],
  },
  loonlake: {
    tip: ['You have to hold your breath too. I can do nineteen.'],
    'fish 3': ["That's three. He's getting heavy."],
    fish: ["Got him. Loons don't chew. It just goes in."],
    scare: ['They heard you. You have to be *less.*'],
    late: ['Red! Red means you should have gone up already!'],
    feather: ['One second left. I counted. It was less than one.'],
    stare: ["Something's looking at us. Don't look back at it."],
    hook: ["That was somebody's hook. Now they think they caught a loon."],
    bank: ["Now he's breathing. I'm breathing too."],
    bell: ['Who put a *bell* down there?'],
    under: ["There's ice on top! Go back to the hole! Where's the hole?"],
    hungry: ["He's too skinny to fly. Same as Dez."],
    fly: ["He's going to Florida. The Halvorsens are in Florida."],
    lose_air: ['I got to twenty-two. Then I had to stop.'],
    lose_pike: ["That's just how he eats. He's not mad at you."],
  },
  nightmail: {
    tip: ["I'll do the left side and you do the right side. Who had the umbrella?"],
    post: ["That's right! That's who he is!", '', "You're like Mr. Aho. Only he whistles."],
    memory: ['In the *dark!* You did it in the dark!'],
    wrong: ["That's somebody else's letter. Now they know everything."],
    dog: ['He found your feet. The marks from your feet.'],
    rush: ['Run! No, walk! Get in the light!'],
    good: ["See, he's nice. He just can't be nice in the dark."],
    lost: ["You went on the ice. He can't read ice."],
    bite: ['He only wanted the pants.'],
    slide: ['Do that again. I want to see that again.'],
    match: ["That's a match. You're not supposed to have those."],
    moved: ["They *moved*. They can't do that. You just learned them."],
    lamp: ["That one's humming. Come away from that one."],
    late: ["It's morning. Now everybody just has bills."],
  },
  sawmill: {
    tip: ["You be the left one and I'll be the right one. Okay. You be both."],
    streak: ["It's going by itself now. Don't think about it.", "Don't think about it. Are you thinking about it?"],
    bind: ['Too long. You have to let go when the fat ring stops.'],
    knot: ["That's a knot. That's where it had an elbow."],
    nail: ['Nail! There was a nail. I saw the nail.'],
    push: ["You can't push a saw. I tried it on the table once."],
    owl: ["Don't saw that one. Somebody *lives* in there."],
    heart: ["There's a heart on it. Both hands, June. Let it go."],
    let: ['That was the nicest one so far.'],
    woken: ["Now he's awake. Say sorry."],
    cut: ["Now it's two halves. They can each have one."],
    clean: ["That's a really even one. That's a table."],
    full: ["There's too many. The river's going to be all wood."],
    snap: ['It broke. Was that a lot of money?'],
    jam: ['They all want to go at the same time. Like school.'],
  },
  rustbelt: {
    tip: ["The number is how many cars. More's better. More's also worse."],
    loose: ['Here comes one. Go slow. Let him catch you.'],
    'kiss 8': ["That's eight. You're going to need a longer hill."],
    kiss: ["He's on! Did you hear it? *Clink.*"],
    hard: ['You bumped him. He went home.'],
    away: ["He couldn't catch up. He was only little."],
    green: ["It's green. You can breathe out now."],
    deer: ['Honk again! She waved with her tail.'],
    moose: ["He doesn't care. I'm going to be like that."],
    passenger: ["Now she's *on* it. Does she have to pay?"],
    bridge: ['Too fast on the bridge. That was a whole car.'],
    false: ["That one's not on the map. Don't stop for that one."],
    'taken 2': ['It took two. I told you. I was *going* to tell you.'],
    dock: ["That's a boat. They all go to Ohio."],
    mark: ["Right on the line! Nobody parks like that. Dad doesn't."],
    ranred: ['That was red. Red is the easy one, June.'],
    moosed: ['The moose won. The moose always wins.'],
    late: ["The boat's gone. It had a schedule."],
    lake: ["That's what the lake is for, I guess."],
  },
};
/** things that cannot wait until he has finished his sentence */
const NOW = new Set(['late', 'under', 'rush', 'nail', 'over', 'place', 'smash', 'wrong', 'lamp', 'full', 'bat']);
/** whose elbow it is, and what the two of them have to say about it */
const ELBOW: [string, string][] = [
  ['Elbow.', "It's only resting."],
  ['Toby. *Elbow.*', "It's attached."],
  ["You're on the picture.", "I'm on the *edge* of the picture."],
  ['Elbow.', "You could've said please. You didn't, but you could've."],
];
/** lets him lean on a machine. Give the result to `insertCoin` as `on`; `stop` when it is over */
export function leaning(s: Dir, id: string) {
  const said = new Map<string, number>(),
    own = SAYS[id] ?? {};
  let until = 0,
    urgent = false,
    m: Machine | null = null,
    k = 0,
    wait = 7,
    n = 0,
    shove = 0,
    point = 0,
    tip = 0,
    playing = false;
  const say = (text: string, now = false) => {
    if (!text || (s.t < until && (urgent || !now))) return false;
    urgent = now;
    until = s.t + 1.9 + text.length * 0.052;
    s.bark('toby', text);
    return true;
  };
  const on: NonNullable<Visit['on']> = (e, v, M) => {
    m = M;
    if (e === 'page:play') {
      playing = true;
      tip = s.t + 5.2;
    }
    if (e === 'page:over') playing = false;
    if (e === 'page:after' && !said.has('place')) say(SAYS['*'][said.has('over') ? 'none' : 'over'][0], true);
    for (const q of [e + ' ' + v, e]) {
      const l = own[q] ?? SAYS['*'][q],
        i = said.get(q) ?? 0;
      if (!l || i >= l.length) continue;
      if (!l[i] || say(l[i], NOW.has(e))) {
        said.set(q, i + 1);
        if (l[i] && NOW.has(e)) point = 1.1;
      }
      return;
    }
  };
  const off = s.hook((dt) => {
    if (!m) return;
    if (tip && s.t > tip && s.t > until) {
      tip = 0;
      say((own.tip ?? [''])[0]);
    }
    /* it creeps. Nobody means anything by it */
    if (shove > 0) {
      shove -= dt;
      k = Math.max(0, k - dt * 2.6);
    } else if (playing && (wait -= dt) < 0) {
      k = Math.min(1, k + dt / 13);
      if (k >= 1 && s.t > until + 0.4 && n < ELBOW.length) {
        const [a, b] = ELBOW[n++];
        until = s.t + 3.6 + b.length * 0.05;
        urgent = false;
        shove = 1.2;
        wait = 5 + n * 3;
        const me = E.player.a?.id ?? 'june';
        s.bg(s.say(me === 'toby' ? 'june' : me, a, { dur: 1 }).then(() => s.say('toby', b)));
      } else if (k >= 1 && n >= ELBOW.length) ((shove = 0.8), (wait = 9));
    } else if (!playing) k = Math.max(0.12, k - dt * 0.5);
    point = Math.max(0, point - dt);
    m.lean = 0.02 + k * 0.98;
    m.point = clamp(point * 3);
  });
  return { on, stop: off };
}

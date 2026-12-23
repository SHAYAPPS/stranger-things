# Townsfolk: who is in the street, what they say, and what a whole street does

Everybody who is not one of the people you play. In a scene in town one line brings all of them:

```ts
const f = populate(s, 'wed'); // the neighbors of that day, the children, the animals, and what people say to each other
```

| File                                             | What it holds                                                                                                  |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `src/play/folk/<name>.ts`                        | one person (or a couple): look, voice, where they are on which day, what they say, what their porch light says |
| `src/play/folk.ts`                               | `populate`: how they get into the street. `spot seat rise shopAt indoors outdoors`                             |
| `src/play/talk.ts`                               | `talker`: walking up to somebody. `converse`, `pick`, `leaveBy`                                                |
| `src/play/folk/overheard.ts`                     | what two people say to each other when you pass: `PAIRS`; `aloud`, `voice`: words in the air                   |
| `src/play/folk/children.ts`                      | the children who play; `fidget hop balance held hockey` for any child                                          |
| `src/play/folk/pets.ts`, `src/actors/animals.ts` | Herring the cat, Admiral the dog, the porcupine, the gulls                                                     |
| `src/play/folk/calls.ts`                         | `everyName`: Monday's ride home past ten porches                                                               |
| `src/play/folk/evening.ts`                       | `goIn`: the street empties. `atWindows`: somebody at the windows                                               |
| `src/play/folk/lantern.ts`                       | `lanternNight`: the whole town in one street                                                                   |
| `src/play/folk/porch.ts`                         | `porchLights`: the last night                                                                                  |
| `src/tries/townlife.ts`, `tests/town.mjs`        | each of these by itself, and the test                                                                          |

Who somebody is, what they want and how they talk is in `folk/folk-a.md` and `folk/folk-b.md`.

## Filling the street: `populate(s, day, options)`

Days: `mon` after school, `tue` noon, `wed` dusk, `fri` Lantern Night, `sat` noon, `satdusk`, `week` (the Friday after). `satdusk` goes with `town('dusk', 'sat')`,
the others with the street of the same day. Whoever is near the player is there behind the fade, the others come one by one. Call it after
`s.level` and `s.play`, and do not wait for it.

| Option                                       |                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| `not: ['fern']`                              | the scene uses them itself                                             |
| `only: ['swede', 'dot']`                     | nobody else. Without children and animals, unless you add `life: true` |
| `at: { koski: { at: 'bench2', do: 'sit' } }` | somewhere else than their file says, in this scene                     |
| `from: 'heron.door'`                         | who is near this place comes first. Otherwise: who is near the player  |
| `label: (n) => 'Interview ' + n.name`        | what the prompt says                                                   |
| `more: [{ x, z, make }]`                     | your own people, in the same line                                      |

What you get: `f.get('fern')` (there the moment you ask, even if she was still on the way), `f.take('fern')` (out of the street and into the scene: no job, no prompt, no path), `f.off(id)` (sends them home), `f.ready()`
(until the last one has come), `f.kids`, `f.pets`, and `f.lost`: whoever has no place to stand. That is written to the console as well, with name and mark. Nobody is left out silently.

People in a shop belong to the shop: they are not drawn and not moved while its inside is off. People on a path stop when you stand in their way or talk to them, and go on.
A `Spot` is a place (`at`, a mark or `[x, z]`), what the hands do (`do`), and if they walk, `path`, `stop`, `speed`. `or` is where they stand while the level has no such mark. All of it: `src/play/folk/who.ts`.

## Somebody new

```ts
neighbours({
  id: 'swede',
  name: 'Swede Ahlgren',
  who: 'with the accordion',
  job: 'One line for the shoebox.',
  look: { ...folk(5204), name: 'Swede Ahlgren', age: 71, h: 1.78 },
  c: '#b8c4d0',
  p: 0.66,
  pace: 0.9,
  light: 'vets', // which lamp is his on the last night
  days: { mon: { at: 'vets.door', do: 'accordion' } },
  dress: ({ a }) => a.hold('mug', 'R'), // things that belong to him, once
  talk: ({ day }) => (day === 'mon' ? { hail: 'You again.', after: ['Two chords. That is the whole song.'] } : null),
});
```

`talk` is asked again whenever something has changed (a flag, how far a side story has got, how often you have met), so it only has to say what is true now. `null` is a nod.
`who` is three words at most, what June would whisper to a friend, never a secret. A crowd has none.

## Talking to somebody: one press, one line

Nobody stops you. The legs stay free, there are no black bars and no camera, and when you walk off they let you go.

They look up when you come near (two of them at a time, and they look away again), nod, follow you with their eyes, and go back to work. What they have to say, `Says`, in this order:

|         |                                                                                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `hail`  | they speak first, once, when you come near                                                                                                                               |
| `talks` | one for each time you talk to them. Up to three lines are said on the spot. Four and more, or a function, are a conversation with a camera: only for people with a story |
| `after` | then one line each time, in order. This is all that most people have                                                                                                     |
| `again` | the short form of the last thing, for whoever asks again half a minute later. In between there is no prompt                                                              |
| `bye`   | when you walk off in the middle of it                                                                                                                                    |

`small: true` keeps it on the spot, `false` always takes the camera. `talker(s, a, talks, { after, label, r })` does the same for anybody a scene has placed itself. `kept(a, s.t)`: is somebody being talked to?

## Whose turn it is: `pri`

One voice at a time. A smaller one never cuts off a bigger one; a bigger one lets the sentence finish, for three seconds at most.

| `pri`           | Who                                        | If it has to wait                                                        |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------------ |
| 3               | the scene, `s.say`: it waits for the line  | never dropped                                                            |
| 2               | a warning, a word about the goal: `s.bark` | speaks over 1 and 0 at once; dropped after 4 seconds                     |
| 1               | somebody the player has asked              | dropped after 7.5 seconds                                                |
| 1 and `patient` | friends who talk on the way: `chat`        | waits as long as it takes, and a line that was cut off early comes again |
| 0               | the street, the radio                      | dropped after 4 seconds, and quiet while a cut plays                     |

Only the line that is on the glass can take itself off. `start: () => …` in the options is called when a line is really said: put a gesture there, not before `s.say`.

## What you overhear

Two people talk, not to you. The words hang over their heads for whoever is near, once in a level, without a button, and they can be missed. Whoever stops and stares is noticed: they stop, somebody says your name, and they go on when you look away.
Children on a street hear what is not meant for them, so that is where the best lines go. Add a pair to `PAIRS` in `overheard.ts`:

```ts
'rose tierney': { days: ['wed'], r: 5, if: () => flag('…'), say: [['tierney', 'He asked for the same as last year.'], ['rose', "Then he'll get the same as last year."]] },
```

`overheard(c, key, words, r)` does it for one level. `aloud(a, 'Posy! Lamps!')` is a call: their voice, and the words over the head. `voice(at, text, { p })` the same from a window. `hearing(s).hush = true`: the street is quiet, because something is happening.
In a cut the air belongs to the scene: what `aloud` says there is seen, everything else is not.

## Children

Never still. `populate` brings those of the day: hockey against the wall of the bank and two who count at the school on Monday, nobody on Tuesday, on Wednesday two, each at a hand, and two crates with nobody between them, on Saturday
the game again with an empty goal, and everybody on the Friday after.

| Call                                                      |                                                                                                                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `hockey(s, { at, yaw, ids, goalie })`                     | a game that plays itself. Walk into the ball and you kick it, stand in the goal and you are in goal. `.shot(a)` lets somebody score, `.join(a)`, `.leave(a)` |
| `held(s, kid, big, { side, pull, see })`                  | by the hand: pulls towards whatever is more interesting, skips to keep up                                                                                    |
| `fidget(s, a)`, `hop(s, a, n)`, `balance(s, a, from, to)` | nobody of nine stands still; a jump; along a curb with the arms out                                                                                          |

All of them give back how to stop it. `f.kids.take('denny')` takes a child out of the game and into the scene.

## Animals

**Herring** sleeps wherever the sun is, or the fire, and allows one stroke. **Admiral** has three legs, lies at Swede's feet, walks ten metres with you, sits down, and goes home. **The porcupine** lives under the back step of the Heron and does not care who is
hiding there. **Gulls** mind their own business until somebody runs. A scene can have its own: `herring(s, at, { yaw, room, high })`, `admiral(s, at, { smell: 'toby' })`, `porcupine(s, at, yaw)`.

## Evenings

**Monday, the ride home.** `const c = everyName(s)` when the ride starts, in `beat-the-lamps`. On every porch of Shoreline Road somebody calls somebody in, about twenty metres ahead of the bicycles, and nobody says a word about it. At the Makis' nobody calls.
`everyName(s, { again: true, pace: 2.6 })` is the Friday after: everybody is called in, and the last of them by Ray. Whoever the scene uses itself goes into `not`; their call still comes, from inside the house. `await c.done()`, `c.off()`.

**Wednesday, when it gets late.** The street that was full on Monday empties: the far end first, the signs are turned, the shops go dark one after the other, and then the ten lamps come on over nobody.

```ts
const e = goIn(s, f, { stay: ['fern'] }); // 45 to 60 seconds; it goes on by itself while you walk
await e.done; // or do not wait. e.left() says how many are still out
atWindows(s); // Shoreline Road: at the windows of the houses with children somebody looks out, and steps back when they see who is coming
```

**Lantern Night.** The same function for both scenes; `hour` is what is different.

```ts
const n = lanternNight(s, { hour: 2, keep: [[52, -12, 3]] }); // 41 neighbors and up to 26 without a name; nobody stops where your camera stands
await n.turn(); // everybody looks at the stage, each a moment later than the last, and is quiet. Posy looks the other way
n.back();
const r = n.run({ dark: () => x }); // the lights go out from the west: everybody for the nearest door that somebody holds open. Mr. Brandt stays
await r.done; // about 35 seconds. r.left() counts
```

`n.folk` is what `populate` gives, `n.guests` the others, `n.asked` who has already spoken into the microphone. What people say to the microphone (Vic) and to somebody who sees a festival for the first time (Wren) is in their own file, under `fri`.
The lane in the middle, z -13.5 to -10.5, belongs to whoever walks.

**The last night.** Vic opens the lines, and the town puts its lamps on.

```ts
await s.level(() => town('final', 'sun'));
await s.cut(async () => {
  const p = A.porches();
  await porchLights(s, { lit: (c, at) => p.add(c.id, at), all: () => p.record() });
});
```

Posy is always first and Mr. Brandt always last. Who speaks in between is whoever the player has done something for, and at least Koski, Fern and Gil; everybody else puts a lamp on without a word, and the picture says whose it is. So it is as long as the player's
own week: 105 seconds for somebody who spoke to nobody, 147 for somebody who helped everybody. The key opens each line; whoever does not press hears it all the same, and it cannot go wrong. `before` and `words` put other lines around it.
What a neighbor says is `LIGHTS.<id>` in their file: `line(state)`, `call`, `then`, `known`, `order`. `callers()` is the list without the scene, `leftOn()` the names for the page "Left a light on" in the credits.

## How people are made

`src/actors/cast.ts` has `CAST` (the main people), `LOCALS` (everybody else with a name; `neighbours` puts them there), `VOICE`, and `folk(seed)`, who invents a person: the same number is always the same person. A look is data (`Look` in `character.ts`):
start with a stranger and say what is different. `h` and `age` make the body (under 14: a child's), `build belly fem sh hip` its shape; `hair hat top jacket skirt pants shoes glasses scarf pack badge tie` what is on it. Clothes are painted: a painter is
`(g, w, h, r) => void` on a canvas, and `plain stripes denim plaid knit shirt workJacket` are there. On a jacket the middle of the canvas is the spine, on a top the chest. Whatever the stranger had stays unless you say `hat: undefined`.

```ts
const a = s.actor('fern', [-30, -8.3], PI); // an id in CAST or LOCALS
const b = s.actor('st4', [x, z], 0, folk(604, 86, 0.5)); // or any id you like, with a look
await a.walk(
  [
    [x, z],
    [x2, z2],
  ],
  1.05,
); // 1.05 is a stroll, 1.4 the default, 4 a run
a.busy('sweep');
a.busy(null);
a.face(b).lookAt(b);
a.expr('worried');
a.do('wave');
a.remove();
```

`crowd(s, [[x, z, yaw, seed, gesture?], …])` puts people there who only stand. That is right for the drowned town and wrong for Main Street.

## Traps

- The same id twice is one body: the second `s.actor('fern', …)` moves the first. That is why a scene that uses Fern itself says `not: ['fern']`.
- `s.level()` throws everybody away, and a failed `s.attempt` usually builds the level again: call `populate` again there. A loop of your own must check `s.dead` and `a.root.parent`.
- A closed shop door is a wall for `phys.path`. People who go in walk to `<shop>.door` first.
- Somebody who runs into a crowd needs `a.ground = false` and a time limit, or they are still running when the scene is over.
- A line in `talk` may ask whether something has happened. It may never set it: `talk` is asked more often than it is heard. Set flags in a talk that is a function.
- Two people with nearly the same pitch (closer than 0.03) should not stand side by side: with murmured voices nobody can tell who speaks.
- Keep people two metres away from hiding places and from whatever the story needs.

## Looking at them, and testing

```bash
npx vite build && node tests/town.mjs            # every day: is everybody where they belong, reachable, and has something to say? In Node, no turn in the queue
node tests/town.mjs wed talk                     # one day, one part: places, walk, talk
node tests/town.mjs draw                         # what the people cost, in the browser, in one turn
node tests/shots.mjs OUT a "try=folk&day=mon&at=-30,-12,1.57"   # the street on a day
```

`?try=folk&day=wed` (`&who=&at=x,z,yaw&id=vera`), `smalltalk`, `animals`, `called` (`&again=1`), `evening`, `lantern&hour=2` (`&then=turn`, `&then=run`), `lastnight&known=none|some|all`.

The test fails when somebody has no place, stands in a wall, cannot be reached, does not answer, says a line of more than 90 characters or two stressed lines in a row. What it only wants you to "look at" may be meant.

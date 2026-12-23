# How it plays

Walking, looking, prompts, help, conversations, bicycles and the small things to do. What a scene has to say, and what happens by itself.
`hands-on.md` says scene by scene where to use it.

## What happens by itself

- **Pace.** Outdoors, with nobody after you, people jog (3.4 m/s). Indoors, crouching or with danger near (`s.stealth`) they walk. Shift runs; a tap keeps running until you stop.
  `s.stroll = true` for a scene in which nobody jogs: fog, a funeral, somebody by the hand. `E.player.slow = 0.6` for wading or carrying somebody.
- **The view** swings behind the walker after 1.4 seconds without a look movement (setting "The view follows me", `settings.follow`). After a cut it glides back into the player's hand.
- **Nobody falls off anything**, on foot, on four paws or on a bike: whoever walks over an edge of more than 1.3 m slides along it. `w.noAuto = true` switches that off for a level.
- **Doors** missed by a hand's breadth are walked through all the same, and people squeeze past chairs.
- **Trying again, cuts, papers and panels** give the mouse back by themselves. After a menu of your own call `E.input.relock()`.

## Keys

Two for every action, as data: `KEYS` in `src/core/input.ts`, changed ones in `settings.keys`. In a hint write the action, never the letter, and the right cap is shown for keyboard, pad and touch:
`ui.hint([['use', 'Take it'], ['run', 'Run']], 6)`. `W A S D`, `Mouse` and `← →` are words that are left out where they mean nothing.
E, Enter, Space or a click use. Arrows left and right turn the view, so everything has to work without a mouse. X or C crouches. T is the friend on the radio, Q the moth. Ctrl is nobody's key.
Never ask for turning while a key is held: on a trackpad nobody can do both.

## Prompts

One thing at a time has words, the thing the story waits for comes first, the others are small white lights. Nothing is offered through a wall, or while you sit on a bench.

```ts
await s.go('Find the pier', 'pier', 2);                                   // a goal line, a place, how near
await s.use('till', 'Pay', { goal: 'Pay for the bulb', hold: 0.8, hints: ['dez', 'Try the till.', '...', '...'] });
const off = s.side([x, z], 'Read the notice', async () => {...}, { r: 1.4, h: 1, again: true, hold: 0, hands: true });
```

`hold`: the word is "Hold" and a ring fills. `hands`: not offered to somebody who carries something in both hands (`s.full`). `again`: comes back. A goal line has fewer than seven words and is something a hand can do.

## Help

Every goal gets three lines: a nudge, the place, the hand ("It's the gray box. Hold E."). `s.hints('dez', 'nudge', 'place', 'hand')`, or `hints` in `s.go`, `s.use`, `s.all`. The first word is who says it: somebody near says it aloud, somebody
far away says it on the radio, `'me'` is a thought.

- Asked (T): the next of the three lines at once, then small talk. Asked for the moth (Q): it flies ahead and waits. There is always an answer.
- Not asked: a word after 45 seconds without getting any nearer, the moth after 75. A panel (`Mini`) offers to solve itself after 90.
- `s.help.off = true` when being lost is the point, `s.help.pause(20)` for a while, `s.help.easy = true` for people who may look round (four times slower; `afternoon` sets it).
- `channel(s, { who, hints, banter, dead })` in `src/play/walkie.ts` opens the radio. `dead: [[who, text], ...]`: nobody answers, and this is on the air instead, once.

## Talking while somebody walks

```ts
const talk = chat(
  s,
  [
    ['dez', "So what'd you get?"],
    ['june', 'A bell.'],
  ],
  0.5,
); // in the background, the player keeps the controls
await s.go('Ride up to Main Street', 'corner', 4);
await s.talkDone(20); // everybody has finished, or 20 seconds are over
```

- **One conversation at a time.** A second `chat` waits for the first one (for 20 seconds, then it takes over). The fourth argument `true` makes it _spare_: it waits for as long as it takes, fills the time if there is any, and nobody misses it.
- **A cut ends every chat** after the sentence that is on, and a line that never got its turn is dropped. If the rest matters: `await s.talkDone()` before the cut. `s.hush()` ends all of them when something has happened. `talk.left()` and `s.talkLeft` are seconds.
- **Ranks**: `pri: 2` the story (what you get), 1 something the player started, 0 the street and the radio. A higher one lets the lower one finish the sentence. Equal ones wait for each other, unless somebody shouts, something is near, or you say `now: true`.
- `s.bark(who, text, o)` is a line that nobody waits for.
- Count the words: about 2.5 seconds for a short line, 5.5 for one of 80 characters. The road has to be as long as the talk: 3.4 meters a second.

## Shots that show what they are about

`s.shot({ from, look, see: thing })` and `inspect(s, p, lines, { see: thing })` take an object or a person and see to it that it fills at least a quarter of the height and that nothing stands in front of it. `CAMS=1 node tests/playthrough.mjs 3` lists every shot in which it does not.

When the player should do the looking: `await lookFor(s, moon, { goal: 'Look up' })`. The feet stay, the eyes are free, and it goes on when they have found it; after `max` seconds (4) the view turns there by itself, and the answer is `false`.
On the move: `when(s, sees(moon), () => s.bark('toby', 'It has a *ring*.'))`.

## A free afternoon

```ts
const done = await afternoon(s, {
  goal: 'Get the bulb. The rest can wait',
  list: {
    bulb: { name: 'A bulb, sixty watts', at: 'kivela.till', label: 'Ask for a bulb', need: true, f: async () => {...}, after: () => {/* how the world looks afterwards */} },
    pie: { name: "Mr. Koski's pie", at: 'heron.till', f: async () => {...} },
  },
  leave: { at: 'maki', label: 'Go home', goal: 'Go home when you like', ask: 'Call it a day?', not: ['toby', 'Not without the bulb.'] },
});
```

Each errand is saved when it is done, crossed off on the slip, and left out when the scene starts again; the player stands where they stood. `s.errand(id, f, after)` is the same for one of them, `s.did(id)` asks.

## Bicycles: `src/play/bike.ts`

A bike keeps its speed, leans, slides when you brake hard (S), jumps kerbs, falls off when it hits something fast (a second and a half, a word, back on), and rings (R): people look up, and a friend on a bike rings back.

| Call                                                              | What it is                                                                                                                                              |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `new Road([[x, z], ...])`                                         | a road by its corners: `.len`, `.on(p)`, `.to(m)`, `.way` (for `E.player.guide`)                                                                        |
| `await cruise(s, road, { goal, r, rest })`                        | the easy ride: it rolls by itself as fast as the talk needs and holds the road while nobody steers. `rest`: seconds of talk that may be left at the end |
| `await raceLamps(s, { road, lamps, goal, margin, cries, calls })` | you against the street lamps. No failing: `{ won, by, falls }`, both endings are yours to write. Nobody wins it by holding W                            |
| `rideWith(s, bike, side, back)`                                   | a friend beside you who falls back, catches up and rings                                                                                                |
| `park(s, bike, at, yaw, { label })`                               | somebody's bike to take and leave anywhere: `{ ridden(), off() }`                                                                                       |
| `pillion(s, bike, actor, 'bars')`                                 | somebody on the handlebars or the back. Steering gets heavier. The answer puts them down                                                                |
| `plank(s, at, yaw, { on: (meters) => ... })`                      | a board on bricks                                                                                                                                       |
| `call(s, at, 'Posy! Lamps!', 'mrsdunn')`                          | words from a porch, in the air where somebody called them                                                                                               |
| `card(s, bike)`                                                   | a card in the spokes: from now on that bike goes trrrr, as fast as it rolls and from wherever it is, whoever rides it                                   |
| `ring(s, bike)`, `looksUp(s, p, r)`                               | the bell; whoever stands near a noise looks up                                                                                                          |

## Small things to do: `src/play/verbs.ts`

Each is one line in a scene, needs no goal, blocks nobody, knows who you are and says something in that person's voice once. All of them give back a function that takes them away.

| Call                                                                | What it is                                                                                                                        |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `stones(s, at, { n })`                                              | flat stones at the water: hold R, let go. Look along the water and they skip                                                      |
| `target(s, at, r, f)`, `lid(s, at)`, `pane(s, at, { flag, shout })` | what a stone can hit: anything, a bin lid that people hear, a window that breaks once, ever                                       |
| `can(s, at)`                                                        | a can that wants to be kicked                                                                                                     |
| `bottle(s, n)`, `bank(s)`, `pockets()`, `purse()`, `earn(cents)`    | returnable bottles (`n` is one of the 22 places in `w.obj.bottles`), ten cents each at `bottlebank`; money that shops may ask for |
| `bench(s, 'bench2', { look, guest: { id, from, lines }, then })`    | sit down: a wide, quiet picture, and after a while one thing happens. Any key gets up                                             |
| `swing(s, 'swings', yaw)`                                           | W on the way out, S on the way back, E jumps off                                                                                  |
| `pet(s, dog)`                                                       | stroke it, as often as you like                                                                                                   |
| `doorbell(s, 'house5', { who, there, nobody, light })`              | ring and run, or stay and need a reason                                                                                           |
| `glint(s, at)`                                                      | a small light on something that can be picked up                                                                                  |
| `seat(s, 'chair2', { look: dez })`                                  | sit with people who are talking: the eyes are free, and what lies within reach (`r: 2.2`) can be used. The answer gets you up     |
| `give(s, ada, 'folded', 'Give her the statement', { goal, wait })`  | one key, and it goes from your hand into theirs. `wait: 4`: a chance that goes by; `true` if it was taken                         |
| `carry(s, 'pie', { to, label, goal, put, care, minds })`            | both hands full, no running: `{ slips }` says how often the crust has moved. Kinds: pie, box, bag, crate, shoebox, tray, bucket   |
| `take(s, kind, at, label)`                                          | something that stands there and is taken along; then `carry`                                                                      |

`?try=useless` has most of them in one street. `yard` (prompts, doors, stairs, a chair to get past), `bike`, `race`, `verbs`, `stones`, `table` (`seat`, `give`, `lookFor`), `errands` and `lost` are the others (`src/tries/gameplay.ts`).

## Places

`'mark'`, a point, `[x, y, z]`, or `[x, z]`. In `s.actor` and `s.walk` `[x, z]` is the floor the others stand on, not the roof over it. When two people walk in during a cut, the scene waits for them (`await s.walk(...)`), or they are put there.

## Tests that need no browser and no turn in the queue

`tests/nodraw.mjs` runs the built game in Node: `const { g, E, tick, run } = await game('ep=1&sc=2&bot=1')`. Everything but the picture is real. A scene takes seconds.

| Command                                                         | What it says                                                                                                                                                                                                                                               |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node tests/players.mjs 3 person,still,straight,curious,clumsy` | five people who are not perfect. How long every scene takes, how much of it belongs to the hands, the first key, the longest time without one; whether help comes; how far "forward" alone gets you; what there is to touch; whether two left hands arrive |
| `node tests/lines.mjs 3`                                        | every line that is cut off, said from before a cut, or never heard, for somebody quick and somebody slow                                                                                                                                                   |
| `SC=1 ONE=1 node tests/players.mjs 3 person`                    | one scene only (by number)                                                                                                                                                                                                                                 |
| `node tests/hands.mjs keys` (`mouse`, `pad`, `thumbs`)          | the real thing, in a browser: every key, a refused mouse, a pad, two thumbs                                                                                                                                                                                |

In the address: `?bot=1&as=person` (or `still`, `straight`, `curious`, `clumsy`), `&see=all` also does every optional errand, `&fail=1` is caught once in every dangerous place. `window.__bot` holds what it noticed.

# What hunts, watches and catches

Fear in this game is made of waiting, of rules you have learned, and of somebody small whose hand you are holding. Never of being
punished. Somebody who never plays games gets through every one of these places. Everything here serves that sentence.

| File                      | What is in it                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `src/story/director.ts`   | `s.steps`, `s.attempt`, `s.fail`, `s.hunter`                                                         |
| `src/story/stealth.ts`    | `Watcher`, `patrol`, `rounds`, `sayWhen`, `tuck`, `hideMarks`, `lookout`, `regard`, `runs`, `threat` |
| `src/actors/creatures.ts` | what the Lamplighter senses, wants and how fast it goes (how it moves belongs to `people`)           |
| `src/play/noise.ts`       | `noise`, `listen`, `ring`, `tool`, `carry`, `handbell`, `aloud`                                      |
| `src/play/deck.ts`        | June's tape deck: `deck`, `CLIPS`, `taped`, `tapes`                                                  |
| `src/play/chase.ts`       | nine acts for a chase                                                                                |
| `src/play/traps.ts`       | `chairs` and `refuse`: two prompts that are the wrong thing to press                                 |
| `src/tries/danger.ts`     | each of them by itself, in a bare yard: see the end of this page                                     |
| `tests/danger.mjs`        | players who can be caught, and whether it is fair                                                    |

## The promises

1. **Being caught costs half a minute at most**, black for one second, and somebody says one short thing. Something in the place has moved.
2. After two failures in the same place a friend offers the easier way. After five they offer to go on with the story.
3. Whoever stands still for forty seconds is told in plain words what to do.
4. **The light on the ground is the truth.** What it shows is exactly what its owner sees; a wall that stops the light stops the eyes.
5. Every rule of the Lamplighter is met once where nothing can happen before it matters.
6. Nothing asks for a key to be held down all the time, and no act of a chase is won by running alone.
7. Story mode: everything can be seen, nothing catches you, nobody says a word about it.
8. The test player (`s.fast`) is never caught, and never waits for any of this.

## A dangerous place, in steps

```ts
await s.steps(
  (from, n, p) => {
    /* puts everybody where they are when a try begins at the step `from`. Runs before the first try and after every failed one; whatever it has
       added (people, lights, prompts, hooks, sounds) is taken away again before that. n: how often they have been caught in this step */
    const L = s.hunter({ at: n % 2 ? [8, 0] : [-8, 0], state: 'post' });
  },
  [
    {
      id: 'hedge',
      at: 'gate', // where they start again: a mark, [x, z], [x, y, z] (always three indoors), or a function
      yaw: 0,
      run: async (n) => {
        if (!n) await s.fadeIn(0.4);
        await s.go('Get to the washing', 'line', 2);
      },
      say: [['wren', 'It looks *behind* the shed, too.', { whisper: true }]], // after a failed try, in turn
      tip: [['wren', 'Wait for the light to go *past*.', { whisper: true }]], // for whoever stands there for forty seconds
    },
    { id: 'alley', at: [-30, 15], run: async () => {}, end: () => {} }, // `end`: only the last one, puts everybody where they are when it is done
  ],
  {
    friend: { who: 'dez', ask: 'Want me to yell when it turns round?', yes: 'Yell', no: "I've nearly got it", then: ['dez', 'Finally.'] },
    past: ['posy', 'I shut my eyes. You can shut yours, too.'],
  },
);
```

- A step is about half a minute. Finished steps stay finished. Talk and papers belong inside `if (!n)`.
- `s.easy` is true once somebody has accepted the easier way: make it easier there (a guard on the phone, a brighter lamp, `sayWhen`). The Lamplighter and
  the people with flashlights are slower by themselves.
- `s.attempt(f)` still does a whole stretch from the beginning. Only for something shorter than half a minute.
- `s.fail('lamp')` and `s.fail('seen')` are a fright. `s.fail('kind', async () => {})` is a neighbor who walks you home: you write what happens.
- `?fail=1` makes the test player be caught once in every step. `?step=alley` begins there.

## People with flashlights

```ts
const a = s.actor('arvo', [-12, 1], 0);
a.hold('torch', 'R', 'torch');
const W = new Watcher(s, a, {
  light: true,
  kind: true,
  range: 9,
  lines: { calm: ['*Toby!*'], look: ['Hey, buddy.'], back: ['...Just leaves.'], found: ['Go on home, honey.'] },
});
patrol(s, a, [s.pt([-12, 1]), s.pt([12, 1])], { v: 1.1, wait: [3, 5] });
```

- `mood`: `calm`, `curious` (stops, turns, says "Hello?"), `look` (walks to where it was and looks round), `come` (is sure, and quick), `back`. Lines for each, and
  `heard` (a noise brought them), `there`, `found`. **Nobody in town is an enemy**: use `kind: true`, and let `found` be a friendly sentence.
- They see to the end of their light at crouching height: a low wall is enough. Crouching makes them more than twice as slow to notice. They hear running from 8 m,
  walking from 3 m, crouching not at all.
- `W.nod('yawn')` shuts the eyes for 2.6 seconds, `W.asleep = true` for good, `W.steady = true` keeps the light still.
- `rounds(s, A, B, {...})`: two of them talk, one says his line (`end`, always the same words: that is your warning), they walk apart, yawn, come back.
- `sayWhen(s, 'dez', [W])`: somebody says "Now" and "Wait". For the easier way. `tuck(s, wren, [W])`: whoever follows you is never the one who is seen.
- `hideMarks(s)` puts a small mark on every hiding place within 5 m. `Watcher` does that already; in a chase there are no marks, because it sees you go in.
- `lookout(s)`: while you hide, the picture turns to whoever is about, as soon as there is a line to them, unless you are looking round yourself. `Watcher` and
  `hunter` do that already. `regard(s, () => place | null)` does the same for anything else that must be seen just now; it lets go when you give it null.
- The light of a flashlight does not come through a wall into the room you are in.
- Never a sign over anybody's head. What they do and say is enough.

## The Lamplighter

`const L = s.hunter({ at, yaw, state, patrol, rest, sight, walk, keen })`. States: `post` (a lamp, and nothing else), `lure` (a lamp that watches), `search`, `hunt`, `stun`, `script`.

What it does, always, and where a player meets it first, before it matters:

| Rule                                                                                                                                                 | What you hear or see                    | First met                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------- |
| **Real street lamps have moths, always.** The only lamp without them is this one                                                                     |                                         | 2.2, 3.3                    |
| Something that **rings** staggers it (3.6 s), if it is close. From further away the same bell calls it                                               | it sinks by a whole tone                | 2.3, behind glass           |
| It takes **steps**: something across the way at shin height brings it down, `L.trip(seconds)`                                                        | it falls on its hands                   | 3.3                         |
| It looks for what hides from it, and does not see somebody in a hiding place                                                                         | its light on the wall                   | 4.0, behind a wall          |
| It sees **what moves**: crouching counts half, standing still a tenth. Under 6 m nothing helps. 13 m at most, 60 in a chase, and never through walls | a flicker when it has noticed something | 4.2, from across the street |
| Somebody who **counts** makes it stop and wait for the end of the sum. Then it knows where they are                                                  | it taps along                           | 4.2, by accident            |
| After **three seconds** without seeing you it has lost you: it walks to where you were, counts to three, folds up                                    | three taps on glass, then the fold      | 4.2                         |
| It looks **into** a hiding place only if it saw you climb in                                                                                         | it bends down                           | 4.2                         |
| It comes to a **voice**, also to one on a tape                                                                                                       |                                         | 4.2                         |
| It does not step into the light of a **real lamp**, and sees nobody in there: `L.moths = [{ p, r, on }]`                                             | it stands at the rim and counts         | 6.1                         |

- Speed in a chase follows the distance: close behind somebody who runs well, on top of somebody who stops. `L.pace = () => metersPerSecond` for something else,
  `run: 3.9` for a fixed one. `L.keen = true`: never loses you, for a chase that ends at a door.
- With `patrol` and `rest` it walks from place to place and stands `rest` seconds as a lamp at each. `L.leave(p)`: it goes away. `L.lose()`, `L.fold()`, `L.hear(p, seconds)`, `L.ring(p, reach, seconds)`, `L.heed(p)`.
- For whoever moves and sounds it: `L.beat` (`notice lost count peer fold trip heed`), `L.beatT`, `L.onBeat`, `L.onState`, `L.onStep`.
- A chase begins when the player does: until they have moved it only walks, for five seconds at most (`L.grace`).
- While it is behind somebody who runs, the picture comes closer, so that it never stands between them and the glass.
- Between two tries, while it is dark, it keeps still (`L.still`) and nothing can catch anybody.

## Noise

```ts
noise(s, p, 12, 'thing');   // 'voice', 'bell', 'thing', 'count'. Draws the ring on the ground, tells everybody who has ears
listen(s, () => cat.pos, (p, kind, d) => { ... });
tool(s, { label: 'Whistle', hint: 'Whistle', tap: () => { ... } });   // the tool key: R, right mouse, X on a pad, a button on a phone
carry(s, 'bikebell');       // or 'bark', 'horn', or a `Sound` of your own
```

- One key, one sound: everything somebody carries is on the tool key, and there is one thing in the hand at a time.
- **The ring on the ground** runs out to where the sound ends. For people who play without sound it is the sound.
- `handbell(s, ada)`: a bell has a swing. One stroke carries 6 m, a second on the beat 9, a third 13. The ring comes home when it is time for the next.
- `aloud(s, toby)`: he counts from one to ten, seven seconds, while he walks. Running gives it up. `start()` lets a scene do it by accident the first time.
- **June's deck**: `const D = deck(s, ['bark', 'bell'])`. Tap: it plays in her hand for five seconds. Hold: she puts it down, it counts to three and plays there. Up, down or
  1 to 4 chooses the tape. New tapes: `CLIPS.kettle = { id, name, sfx, on: 'men' | 'lamp' | 'both' | 'nobody' }`; `taped('kettle')` when somebody has recorded it, `deck(s, tapes())` later.
  `await D.played(['bark'], { near: p, r: 6, goal: '...' })` for a lesson.
- The five lessons, in this order: `nobody-move-it` (it plays), `everything-beeps` (it records), `three-gardens` (put down, it calls somebody away), `key-card` (thrown where you are not),
  `on-the-rope` or 8.3 (a bell on tape works like a bell).

## Acts for a chase

All in `src/play/chase.ts`. A chase needs one, or it is a corridor with a key held down.

| Call                                                            | What you do                                                 | In       |
| --------------------------------------------------------------- | ----------------------------------------------------------- | -------- |
| `await tripCable(s, { L, a, b, lever, round })`                 | let the cable run, wait, pull as it steps across            | 3.3      |
| `const h = hand(s, june, wren)`, `await h.go('Run', 'door', 2)` | hold somebody small by the hand, never faster than they can | 5.2, 5.3 |
| `lowChain(s, a, b, { h })`                                      | duck at a run                                               | 5.3      |
| `oneAtATime(s, h, at, yaw)`                                     | let go, she goes first, and holds out her hand              | 5.3      |
| `await shove(s, { at, label, move: (k) => {} })`                | push something heavy; it stays where it is when you let go  | 4.2      |
| `await doorways(s, { L, list: [{ at, lamp }] })`                | from light to light with a child on your back (`onTheBack`) | 6.1      |
| `stepForStep(s, { L, ratio, gap })`                             | it walks only while you do                                  | 8.5      |
| `await realLamp(s, L, [{ p, real, on }])`                       | only the lamps with moths                                   | 8.5      |
| `whileDark(s, { light: (k) => {} })`                            | go while it is dark, stand while it is bright               | free     |

`chainProp` and `gateProp` make the things to go with them. Each act sets `s.cue`, which tells the players of `tests/danger.mjs` what it asks for: do the same in yours.

## Two prompts that are the wrong thing to press

```ts
const c = chairs(s, w.obj.chairs, { home: ['june', "Toby. Up. You're sitting on my *tapes*."], after: (n) => { ... } });
const no = refuse(s, { every: 9, slip: (k) => (rope = k), no: [['ray', 'No.']] });   // later: no.off()
```

- A chair says "Sit down" and nothing else. Sit, and the world goes quiet, slow and dark at the edges, and the room is kind to you. "Get up": ten presses, then fourteen, then eighteen, or hold the key.
  After twelve seconds a voice from home helps. Whoever does nothing is up again after half a minute. The chairs keep quiet while something is after you. `await sitDown(s, a, chair)` does it for a scene.
- "Let go" stands there for as long as you like. Pressing it opens the hand, `slip` runs from 0 to 1, he catches it, "No." It comes back with other words, and it can never lose the scene.

## Panels

`src/story/mini.ts` holds the base class `Mini` and the older panels (`Rec Bearing Chart Tuner Wires Winch Hum Film Toll Hold Crayon`). Every one of them can help, and yours can, too:

```ts
hints = ['Hold it down while the needle stands in the green.', 'When it pulls back, let go and wait.'];  // one for every press of "Help"
piece() { return [159, 112, 92]; }    // where the next right piece is: x, y and radius on the panel, or a place in the world. It glows for three seconds
hand(dt) { this.held = this.T < 0.6; } // what a calm hand would do now. Called every frame after "Shall I?", slowly enough to watch
```

The bar under the panel (`src/ui/bar.ts`) gets all of it from `run()`. `auto()` stays what it was: the quick way for the test player. `new Wires({ on: (load, lit) => {} })` tells
you what has just got its power or lost it. A panel never hands the sound engine a number that is not one: clamp what goes into `rate`.

## Is it fair?

```bash
node tests/danger.mjs                  # every place, ten runs each: long
node tests/danger.mjs 2.2,5.0 4        # these, four runs each
HOW=cares,stands node tests/danger.mjs 6.1
```

`runs` holds Run and must be caught. `cares` crouches, waits and does the act right: eight of ten tries. `person` is late and a little careless: three tries at most.
`novice` learns nothing and says yes to every offer: must reach the end, with at most five failures in one place. `stands` stops dead: must be told something within fifty seconds.
A new place goes into `PLACES`. It is the only test here that can lose; the test player of the other tests cannot.

## Try it

`?try=` `neighbors` (`&easy=1`, `&light=0`) `sailors` `deck` `lamplighter` (`&state=post`: the goal says what it is thinking) `handbell` `counting` `cable` `hand` `push` `doorways` `moths` `whiledark` (`&hide=1`) `chair` (`&n=2`) `letgo` (`&sec=20`) `noises` `winch` `signal` `panels` (all of them, doing themselves; `&one=wires`, `&me=1` to play).

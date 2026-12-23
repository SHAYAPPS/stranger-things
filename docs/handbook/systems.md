# Shared systems

What every area builds on. These are settled: use them as they are, and report it if something is missing.

## Trying one thing by itself: the sandbox

`?try=<name>` runs one small scene. Add yours in `src/tries/<your area>.ts`:

```ts
export const tries = { jukebox: async (s: Dir) => { await s.level(() => town('day')); /* ... */ } };
```

```bash
node tests/try.mjs jukebox                    # the test player finishes it; says ok or what went wrong
OUT=$SCRATCH node tests/try.mjs jukebox 1,3,6 # pictures at those seconds
```

Already there: `?try=roam&level=town:day&who=june&at=x,z,yaw` (walk about anywhere), `?try=shop&id=heron&v=day`, `?try=find&id=...`, `?try=talk`.
Release builds leave the sandbox, the lab and the character viewer out.

## What the season remembers: `src/play/state.ts`

`season` is saved in the browser. `keep(id)` / `has(id)` for things found, `meet(who)` / `met(who)` for how often you talked to somebody,
`advance(story, step)` / `fav(story)` for side stories (they only go forward), `setFlag` / `flag` for anything else, `addScore` / `scores` for arcade tables.

- Side stories and choices **colour** the main story. They never block it, and no line may assume the player did something optional: check first.
- Starting the story again clears people, side stories and flags. The shoebox and the high scores stay.

## Talking: `src/play/talk.ts`

```ts
// somebody you can walk up to. One talk each time, in order; then one line of `after` each time. Up to three lines are said on the spot, and the
// player keeps the legs; four and more, or a function, are a conversation with a camera
talker(s, fern, [
  [['fern', 'Sit, sit. Pie?', { e: 'happy' }], ['me', "It's eight in the morning."], ['fern', 'So *small* pie.']],
  async () => { /* anything: cameras, choices, giving something */ },
], { after: ["You're letting the heat out, honey."] });

await converse(s, fern, lines);                       // the same framing, right now
const k = await pick(s, ['Tell her', 'Say nothing']); // 2-4 short answers; k is 0, 1...
await leaveBy(s, 'maki', 'Go home', { goal: 'Go home when you like', ask: 'Call it a day?' }); // how a free afternoon ends
```

`'me'` in a line is whoever the player is. Cameras are chosen for you; write a function when a talk deserves its own.
Choices show character. The answers must be things that person would say, and all of them must lead somewhere worth reading.

**Whose turn it is.** `pri` 3 the scene (`s.say`), 2 a warning (`s.bark`), 1 somebody the player has asked and friends who talk on the way (`chat`), 0 the street and the radio. A smaller one never cuts off a bigger one. The table is in `townsfolk.md`.

**Who is that again?** `VOICE[id].who` is three words at most, the way June would remind you: `'from the diner'`, `'the deputy'`, `'next door'`. The subtitle adds it to the name on somebody's first two lines, in the first two scenes they speak in
("Fern, from the diner"), and never again. Everybody in town who has a name has a `who`; the seven people you play do not need one after their first scene. It is what a player needs, not a job title and never a secret: Dr. Vale is "from the dam".

## Optional things: `s.side`

```ts
s.side([x, z], 'Read the notice', async () => { await s.doc({ ... }); }, { again: true });
```

A prompt that nobody has to answer. The hint moth and the automated player leave it alone and the scene goes on without it. Everything the player *must* do goes through `s.go`, `s.use`, `s.all` or `s.mini`.

## The people of Marrow: `src/play/folk.ts`

`neighbours({...})` adds somebody to the town: look, voice, which days they are about and where, what their hands are doing, and what they say. `populate(s, 'wed')` puts everybody who is about that day
into the level that is open, makes them talkable, and gives you `folk.get('fern')` when a scene wants to use one of them itself. Each person lives in `src/play/folk/<name>.ts`.
`actor.busy('sweep')` gives anybody a long job for their hands (`sit`, `lean`, `read`, `wipe`, `tinker`, ...); it pauses while they walk or talk. `null` stops it.
With them come the children, the animals and what people say to each other. The big evenings are functions of their own: `everyName` (Monday's ride home), `goIn` and `atWindows` (Wednesday), `lanternNight`, `porchLights`. All of it: `townsfolk.md`.

## Pictures from the player's own game: `src/play/album.ts`

`s.snap('wren-at-the-door')` quietly keeps a small picture of this very moment. It comes back as "previously", in the credits and in the shoebox. Two to five a scene, at the moments somebody would want to remember, when the frame is
good: a second into a held shot, never during a fade. The camera in the pause menu uses the same album.

## Telephone, television, tape deck, arcade

- `src/play/phone.ts`: `listed('555-0136', async (s) => {...})` puts somebody behind a number; `await phone(s)` lets the player pick up any telephone and dial.
- `src/play/tv.ts`: `programme('id', { ch, name, draw, says })` is something to watch; `tube('id')` is a picture tube to put on the glass of a set.
- `src/play/deck.ts`: `deck(s, ['bark', 'bell'])` lends the player June's tape deck for the rest of the scene, with those recordings on it, to play or to throw as a distraction.
- `src/play/arcade/`: `cabinet('mothrun', {...})` is a game that can really be played; `await insertCoin(s, 'mothrun')` plays it.

## Songs: `src/core/songs.ts`

Songs that people in the story can hear: Vic's show, the jukebox, June's tapes. `song('id', { title, by, b, beats, f })` writes one, with the instruments from `score.ts`.
`A.song('id', { p, small: true, again: true })` plays it from a place in the world, through a small speaker, round and round. It returns a loop: `.vol()`, `.stop()`. The score itself is still `A.music('cue')`.

## Finds: `src/play/finds/`

```ts
define({ id: 'tape-harbor', kind: 'tape', ep: 2, name: 'Last One on the Pier, Side B', text: '...', song: 'harbor', art: (g, w, h) => {...}, ratio: 1.6 });
drop(s, 'tape-harbor', [x, y, z], { yaw: 0.4 });   // in the scene; nothing happens if the player has it already
```

Kinds: `tape`, `card`, `keep` (somebody's belonging), `loon`, `lamp`, `note`. Give a `model` (built with a `Builder`, real size, centred) or `art`
(a drawn front). `text` is in the finder's own voice. A find sits somewhere a curious person would look, never in the way, and is never needed for the story.

How finds work is in `src/play/finds/finds.ts`; what there is and where it lies is in the other files of that folder, by scene:

```ts
hidden('road-into-the-lake', (s) => {
  if (s.levels === 1) drop(s, 'loon-1', [9.2, s.w.phys.height(9.2, -30), -30]);
});
```

It runs every time that scene opens a level, so finds can be added, moved or taken out without touching the episode. `?try=roam&level=shore:gold&as=road-into-the-lake&at=8,-32,0` walks about in it.

## Walkie-talkie: `src/play/walkie.ts`

`channel(s, { who: 'dez', hints: [...], banter: [[...], ...] })` for the rest of the scene, `channel(s, null)` to switch it off. Hints go from a nudge to plain
directions, start again when the goal changes, and may be a function. When they run out, the two of them just talk. Keyboard T, pad up, a button on phones.
Every free-walking scene with a kid in it should have one.

## Rooms inside a level: zones

```ts
w.zone('kitchen', [x0, z0, x1, z1], { interior: true, amb: 'diner', surf: 'tile', exposure: 1.2 });
```

While the player is in it, the camera sits closer, the ambience changes, footsteps change and the exposure eases. `w.here` is the current zone, `w.onZone` hears about changes.
`w.room(x, z, r, (b) => {...})` builds static things that are only drawn while the camera is within `r` metres.

## Shops: `src/levels/shops/`

`index.ts` lists every lot on Main Street. A lot is `front({...})` (nothing behind it) or a function in its own file. Somewhere you can go into uses `shell`:

```ts
export function heron(w: World, l: Lot, v: When) {
  shell(w, l, { id: 'heron', name: 'Blue Heron', w: 11, d: 12, door: 3.6, lit, dark, open, amb: 'diner', surf: 'tile', floor: mat('tile'), ... }, (b, c) => {
    // you are on the doorstep looking out: +Z street, -Z back of the shop, X 0 = middle of the front, Y 0 = floor
    I.table(w, [-3, 0, -4, 0]);                       // the furniture kit works as usual in here
    c.light(0, 2.6, -4, '#ffd9a0', 30, 9);            // lights that belong to the shop
    c.mark('counter', 0, -6, 0);                      // a place to stand: 'heron.counter'
    c.obj.jukebox = c.at(-4.8, 1, -7);                // what a scene may want to find: w.obj.heron.obj.jukebox
  });
}
```

You get the glass front, the ringing door that opens by itself, walls, floor, ceiling, the zone, the marks `heron.door` (outside) and `heron.in`, and the inside switched off when
nobody is near.

**Marks every open shop must offer**, so that people can be put in it by somebody who has never seen it: `<id>.counter` (where whoever works there stands, facing the customer), `<id>.till` (the customer's side of it, facing the counter),
`<id>.a`, `<id>.b`, `<id>.c` (three places a customer stands about, facing something), `<id>.work` (a second job for whoever works there: the shelf, the bench, the floor to sweep) and, where there are chairs, `<id>.seat1`, `<id>.seat2`, ... (at seat height, facing the table).
Outside: `<id>.window` (looking into the window) and `<id>.bench` where there is one. `v` is when: `day`, `dusk`, `night`, `fest`, `late`, `final`. In `final` every light in town is out.
What people can *do* in a shop goes in the same file as `export function heronLife(s: Dir) {...}`, which any scene in town can call.

## Trying again

`s.attempt(async (n) => {...})` runs a dangerous stretch. Being caught fades out and calls it again with `n + 1`. Hooks and loops that a failed try has added are taken away for you, so set them up inside, every time.
At the start of every scene the player can run and crouch and has no torch. Say otherwise in the scene: `s.torch()`, `E.player.canRun = false`.

## Mini-games

`src/story/mini.ts` has the base class `Mini` (a canvas over the 3D view that works with mouse, keys, pad and touch). Each new one gets its own file.
It needs `help`, a way to win, an `auto()` that lets the test player win, and no way to lose for ever.

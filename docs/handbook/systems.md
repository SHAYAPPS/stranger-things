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
// somebody you can walk up to. One talk per conversation, in order; after the last one, a line without a camera change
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

## Finds: `src/play/finds.ts`

```ts
define({ id: 'tape-harbor', kind: 'tape', ep: 2, name: 'Harbor Lights, Side B', text: '...', song: 'harbor', art: (g, w, h) => {...}, ratio: 1.6 });
drop(s, 'tape-harbor', [x, y, z], { yaw: 0.4 });   // in the scene; nothing happens if the player has it already
```

Kinds: `tape`, `card`, `keep` (somebody's belonging), `loon`, `lamp`, `note`. Give a `model` (built with a `Builder`, real size, centred) or `art`
(a drawn front). `text` is in the finder's own voice. A find sits somewhere a curious person would look, never in the way, and is never needed for the story.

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
nobody is near. `v` is when: `day`, `dusk`, `night`, `fest`, `late`, `final`. In `final` every light in town is out.
What people can *do* in a shop goes in the same file as `export function heronLife(s: Dir) {...}`, which any scene in town can call.

## Mini-games

`src/story/mini.ts` has the base class `Mini` (a canvas over the 3D view that works with mouse, keys, pad and touch). Each new one gets its own file.
It needs `help`, a way to win, an `auto()` that lets the test player win, and no way to lose for ever.

# Hands-on games: lantern, ledger, ring toss, photo booth, pencil and tape, score sheet, tablecloth

Seven games for scenes. Each is one file in `src/play/mini/`. Try them with `?try=NAME`, and with `&watch=1&bot=1` the test player shows
them at a person's pace.

**The call.** All seven run in the scene and give back what the player did:

```ts
const r = await s.mini(new RingToss({ stand, onNear: () => s.bark('dez', '...') }));
if (r.goose) await s.say('dez', '...');
```

- Every option may be left out.
- A callback that is not marked _waited for_ must not take time: use `s.bark` in it, not `await s.say`. The hand never waits for somebody
  who is talking.
- `secs` (seconds it took) is always in the answer. Let somebody remark on the rest: doing it well should be noticed.
- Nothing can be lost for good. Whoever is stuck is helped by the things themselves: the thing in the hand turns to its right side, a moth sits
  down on the right line, a ring is drawn round a line of the card, a place on the cloth lights up. The test player finishes all of them.
- A game that is skipped in the middle leaves nothing behind.
- They work with mouse (locked or not), keys, gamepad and thumb, on a wide screen and on an upright phone.
- Six of them play in the 3D view, with the level behind them. `hide` takes people out of the lens who sit or stand where the player's eyes
  are (usually the player). The camera walks back by itself when the game is over.

| Game         | Scene                      | Try          | Usual length |
| ------------ | -------------------------- | ------------ | ------------ |
| `Lantern`    | `forty-lanterns`           | `lantern`    | 30 to 60 s   |
| `Ledger`     | `a-small-room`             | `ledger`     | 60 to 80 s   |
| `RingToss`   | `one-with-your-name-on-it` | `ringtoss`   | 30 to 45 s   |
| `PhotoBooth` | `one-with-your-name-on-it` | `photobooth` | 25 s         |
| `PencilTape` | `the-last-call`            | `penciltape` | 40 to 60 s   |
| `ScoreSheet` | `saturday-league`          | `scoresheet` | 60 to 80 s   |
| `Tablecloth` | `hour-nobody-counts`       | `tablecloth` | 40 to 60 s   |

## `Lantern` (`lantern.ts`)

_A paper lantern on a sheet of newspaper, four jam jars of paint, a brush. Somebody has pencilled the name on it. The brush runs dry, drips, and
once lets go of a drop that nobody wanted. Then a match, and what was paint is light; and a moth walks across the inside of the paper._

```ts
const p = await s.mini(new Lantern({ name: 'Calloway', sketch: 'bell', onMoth: () => s.bark('dez', '...') }));
keepLantern('thursday', p); // and on Friday, over Main Street:
swapLantern(w, k, keptLantern('thursday', { name: 'Calloway', sketch: 'bell' }), { side: Math.PI });
```

| Option                                                                              |                                                                                                                                  |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `name`, `sketch`                                                                    | pencilled on it, to be gone over. `sketch`: bell moth house boat star pine fish wave, or strokes. Without them the paper is bare |
| `pots`                                                                              | `[{ id, c }]`: other paints. Usually `ink red lake gold`                                                                         |
| `light` `true`                                                                      | `false`: nobody lights it                                                                                                        |
| `label`, `art`                                                                      | words beside the matches; a lantern that has something on it already                                                             |
| `onDip(pot, n)` `onBlot()` `onSaved()` `onNamed()` `onRound()` `onLit()` `onMoth()` | `onBlot`: the drop falls (once). `onSaved`: it has become part of something. `onRound`: turned right round                       |

Gives back `{ art, name, named, pots, full, round, blot, drips, secs }`. `named` 0 to 1: how much of the pencil was gone over. `blot`: `'left'`,
`'used'` or `null`. `round`: there is something on the back.

`art` is the paint alone on a canvas. What to do with it:

| Call                                                                     |                                                                                                    |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `hangLantern(w, [x, y, z], art, { side, size, lit, cord, light, sway })` | hangs it in the level that is open; it burns, flickers and sways. `side`: which way the name looks |
| `swapLantern(w, k, art, same)`                                           | takes number `k` of `w.obj.lanternPos` (Lantern Night) off its string and hangs this one there     |
| `keepLantern(id, p)`, `keptLantern(id, { name, sketch })`                | for another day; also over a reload. The second gives a neighbour's lantern when there is none     |
| `lanternNotes(id)`                                                       | everything about it but the drawing, or `null`                                                     |
| `lanternArt({ name, sketch, seed })`                                     | a lantern somebody else has painted: every seed is another hand                                    |
| `lanternTexture(art)`, `paperLantern(texture)`                           | for anything else                                                                                  |

## `Ledger` (`ledger.ts`, the things in `h3-things.ts`)

_A table, a lamp, five things and a book with one line for each year. You take a carpenter's rule in your hand and turn it, it opens with a click,
and there are initials in the brass. A tag writes itself. You hold it to its line, and an old man tells you what the weather was._

```ts
await s.mini(
  new Ledger({
    at: V(1.9, 0.75, -4.25),
    yaw: Math.PI / 2,
    things: ['rule', 'snare', 'map', 'boots'],
    push: true,
    onLay: (t, l) => s.say('vale', l.weather),
  }),
);
```

| Option                                                                                          |                                                                                                             |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `at`, `yaw`                                                                                     | the middle of the table top, and the way the player looks. Without `at` it brings a table and a lamp        |
| `things`                                                                                        | ids, or things of your own (`Thing`). Four or five are right, six still fit. An id nobody knows is left out |
| `lines`                                                                                         | `{ 1952: { what, sky, weather } }`: other words in the book. `what` 21 letters at most, `sky` 17            |
| `pencil`                                                                                        | a name in pencil under 1986, for whoever looks                                                              |
| `push`                                                                                          | at the end a pencil lies there, to be pushed across the table                                               |
| `hide`, `lamp`                                                                                  | people in the lens; more or less light                                                                      |
| `onPick(t)` `onTell(t)` `onLay(t, line, first)` _waited for by the next one_ `onWrong(t, line)` | `onTell`: it has been turned over and the tag is being written                                              |
| `onTry(t, what)` `onPencil(name)` `onAll()` _waited for_ `onPush()`                             | `onTry`: a part has moved: `open snap leaf stone ring note wet`...                                          |

Gives back `{ order, wrong, tried, pencil, secs }`.

The twelve: `rule` 1952, `snare` 1958, `map` 1963 (nobody knows whose), `boots` 1985, `pipe` and `mitten` 1951, `burner` 1953, `cup` 1958,
`card` 1963, `chime` 1971, `badge` 1984, `tin` 1985. Every one of them can do something: the rule folds out, the snare snaps, a leaf falls out of the
map, a stone out of the boot, the pipe has its note, the mitten is still wet. `THINGS[id].build().g` is the thing itself, for a shelf.

The years, the names on the tags and the trades in the book are those of `docs/PLAN.md` and of the list of the thirty-six
(`src/play/finds/thirtysix.ts`). The finds use the same objects.

## `RingToss` (`ringtoss.ts`)

_Milk bottles on three steps, a whistle, a knitted pike and a moth as big as a pillow, and a plaster goose that is not a prize. Six rings; one has
tape on it and goes to the right. One kisses the glass and changes its mind. One rolls all the way back to you._

```ts
const stand = ringStand(w); // before the scene: bottles and prizes belong to the stall on Lantern Night
const r = await s.mini(new RingToss({ stand, hide: [wren], onRing: (n, left, tape) => tape && s.bark('dot', '...') }));
```

| Option                                                                                                          |                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `stand`, or `at` and `yaw`                                                                                      | without them: the stall "Ring toss" on Lantern Night (`FEST`), with a stand that is gone afterwards               |
| `rings` 6, `ease` 1                                                                                             | `ease` 0 is hard, 2 is for somebody small                                                                         |
| `hand`                                                                                                          | `{ skin, sleeve }` colors, if they are not those of the player                                                    |
| `onRing(n, left, tape)` `onThrow(n)` `onHit(what, n)` `onNear(n)` `onMiss(n)` `onBias()` `onBack()` `onGoose()` | `onBias`: the taped ring has gone to the right for the first time. `onBack`: a ring has rolled back to the player |
| `onLast(house)` `onPrize(prize, won)`                                                                           | `house`: an extra ring, because all the others missed                                                             |

Gives back `{ thrown, on, prize, won, near, back, goose, tamed, secs }`. Nobody goes home with nothing: `won` is `false` when the prize (`'whistle'`)
was given. `tamed`: the taped ring was thrown and landed anyway. `prizeModel('moth')` is the prize itself, to be carried or left on a bed.

It is unfair in an honest way: the rings are only a little wider than the necks, the tape is there to be seen, and it always pulls to the same side.

## `PhotoBooth` (`photobooth.ts`)

_Three on one stool. A quarter, a lamp that counts down, and four flashes; each direction of your hand is a face. The third flash comes too early and
everybody is looking somewhere else. The strip falls out wet, and you shake it until you can see who you were._

```ts
const b = photoBooth(w, [x, y, z], yaw); // the booth itself, for a level
const r = await s.mini(new PhotoBooth({ who: [wren, { a: june, habit: 'copy' }, { a: dez, habit: 'late' }], booth: b }));
keepStrip('wren.booth', 6, r, 'Four for a quarter');
```

| Option                                                                           |                                                                                                                                     |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `who`                                                                            | two or three people, the player first. `habit`: `copy` makes your face too, `late` is one behind, `still`, `blink`, `own` (default) |
| `booth`, or `at` and `yaw`                                                       | what `photoBooth` gave back; otherwise the floor under the stool, and the way they look                                             |
| `up left right down`                                                             | which faces: `laugh wow tough duck asleep straight away`                                                                            |
| `coin` `true`, `every` 4                                                         | a quarter first; seconds between the pictures                                                                                       |
| `early` 2                                                                        | which one comes too early (0 to 3), or `null`                                                                                       |
| `paint(g, n, w, h)`                                                              | paint something into a picture before anybody sees it                                                                               |
| `onCoin()` `onFace(face)` `onFlash(n, faces)` `onEarly()` `onStrip(r)` `onDry()` |                                                                                                                                     |

Gives back `{ faces, all, same, smeared, dry, strip, card, shots, secs }`. The pictures are real ones, taken by the camera of the game. `strip` is
the paper as it comes out (272 x 1396), `card` the four side by side (768 x 432), `shots` each alone. `same`: in how many everybody made the same face.
`keepStrip` puts them into the album; `stripTexture(r.strip)` is for a mirror or a locker door.

## `PencilTape` (`penciltape.ts`)

_The machine has eaten the tape. You ease a brown loop off a rubber roller, a little, stop, a little; and when it drags across the head somebody is
there for a second, deep and slow. A pencil fits into the hub, exactly. A twist comes along and has to be rolled flat. Then you look for her: by the
counter, by the card in her handwriting, by the chatter while it winds._

```ts
await s.mini(new PencilTape({ onVoice: () => s.bark('ray', '...Go slow.'), onFound: () => s.bark('ray', '...') }));
```

| Option                                                                                                  |                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`, `card`                                                                                         | words on the cassette; `[['140', 'swap shop'], ...]` on the card. The counter was never set to zero: the card is only nearly right                                                        |
| `tape`                                                                                                  | what is on it: `[{ from, to, kind, pitch, say, here }]` from 0 to 400. `kind`: `talk song both hiss`. `here` is the place. Without a `here` any place where somebody can be heard will do |
| `song`                                                                                                  | a song of `src/core/songs.ts`                                                                                                                                                             |
| `twists` 1, `start` 52                                                                                  | 0 to 2 twists; where the counter stands when the tape is back in the machine                                                                                                              |
| `parts`                                                                                                 | only some of `['loop', 'wind', 'find']`                                                                                                                                                   |
| `words` `true`                                                                                          | `false`: what is heard is not shown, the scene does that itself in `onHear`                                                                                                               |
| `onVoice()` `onCrease(n)` `onLoop()` `onTwist()` `onSlip()` `onWound()` `onHear(bit, line)` `onFound()` | `onVoice` comes once                                                                                                                                                                      |

Gives back `{ creases, jams, slips, tries, heard, secs }`. `creases`: how often it was pulled too hard. They can be heard afterwards.

It goes on playing for two seconds after `onFound` and then the panel is gone, so the scene can say the next line over the song.

## `ScoreSheet` and `scoreWall` (`scoresheet.ts`)

_A score sheet on the overhead projector, and the whole wall is paper. You write a name, letter by letter, with the shadow of your hand as big as a
door, and in the dark somebody stands up. The grease pencil goes blunt; you pull the string and a curl of paper comes off. Nobody on this list ever got
to bowl: the ten boxes behind each name stay empty._

```ts
const wall = scoreWall(w, at, yaw, 3.4); // a lit wall in the level, before and after the game
await s.mini(
  new ScoreSheet({ names, wall, wide: { from, look, fov: 41 }, hide: [ada], onName: (i, n, hand) => (up(i), hand ? s.wait(1.6) : undefined) }),
);
await wall.write(36, { name: 'Toby Maki', year: '' }, { tool: 'pencil', secs: 2.4 }); // the thirty-seventh
```

| Option                                                                               |                                                                                                                                                                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `names`                                                                              | `[{ name, year, hand }]`, up to 36. `hand: true`: the player writes this one. Eight to ten are right; the others run on. Somebody without a name (`''`) gets a line |
| `wall`                                                                               | a wall of `scoreWall`, or `{ at, yaw, w }` for one that is gone afterwards                                                                                          |
| `wide`                                                                               | the look at the room, between the names, when `onName` returns a promise                                                                                            |
| `blunt` 3, `speed` 3.2                                                               | after how many names of her own the pencil is blunt (`null`: never); how many names a second write themselves                                                       |
| `onStart(i, n)` `onName(i, n, hand)` _waited for_ `onPeel()` `onFull()` _waited for_ |                                                                                                                                                                     |

Gives back `{ byHand, neat, secs, sheet }`. Any movement writes. `neat` 0 to 1 says how closely the hand followed the letters
(scribbling about .35, writing about .85, a key held down .75); somebody may remark on it.

`scoreWall(w, at, yaw, width, { title, sub, on })` also has `write(i, name, { tool, secs })` (somebody else writes, with the shadow of a hand), `rub(i)`,
`fill(i, name)` (at once), `on` 0 or 1 for the lamp, `spot(x, y)` for the camera (pixels of the sheet, 2048 x 1254), and `light`.

## `Tablecloth` (`tablecloth.ts`)

_The checked tablecloth is the lake. You pull it up into a hill, and somebody pushes a mug underneath so that it stays. A sugar bowl with thirty-six
lumps is the church, a fork is the mast, a pasty is the dam. Salt, pepper, a battery and a lipstick go where they must be at one o'clock; whoever does
not like it reaches across the table. The rope is poured in salt. And somebody eats the dam._

```ts
const r = await s.mini(
  new Tablecloth({
    at: V(-3.15, 0.757, -2),
    yaw: Math.PI,
    people: { june, ray, ada, dez, vic, vale },
    hide: [june],
    judge: (p, at, n) => (p.id === 'june' && at.id === 'church' && n === 1 ? { by: 'ray', to: 'home' } : judgeIt(p, at)),
    onObject: (p, at, v) => v.to && s.bark('ray', '...'),
  }),
);
```

The table has to be empty: 1.5 by 0.92 metres (or `size`). It brings its own cloth and leaves everything lying there when it is over.

| Option                                                                                              |                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plan`                                                                                              | who, where and what: `{ pieces, places, rope }`. Usually `ONE_OCLOCK`, which is the plan of Saturday night. `tag` of a place: how far behind the thing its name is written, in metres |
| `people`                                                                                            | the actors at the table, by id: hands come from where they are, in their own sleeves, and they look at what goes on                                                                   |
| `judge(piece, place, n)`                                                                            | nothing: they stay. `{ by, to }`: this hand takes them away again, to a place or back to the edge. Usually `judgeIt`                                                                  |
| `bite` `{ by: 'ray', after: 3 }`                                                                    | who eats the dam, and after how many people are in place. `null`: nobody                                                                                                              |
| `leave` `true`                                                                                      | `false`: the table is cleared afterwards                                                                                                                                              |
| `onHill(place, n)` `onPick(piece)` `onPut(piece, place, left)` `onObject(piece, place, verdict, n)` | `onPut`: where they stay. `onObject`: where they do not                                                                                                                               |
| `onBite(by)` `onAll()` `onRope()`                                                                   | `onAll`: everybody stands right, now comes the rope                                                                                                                                   |

Gives back `{ where, objected, rope, straight, bitten, table, secs }`. `objected`: `['june@church', ...]` in order. `table`: the group with everything on
it; `r.table.removeFromParent()` clears it away. `new Cloth()` and `pieceModel('salt')` are there for a table in another scene.

## The bench they are made on

`h3-bench.ts` holds what these games share, in case somebody builds an eighth: `Bench` for a panel that is drawn, `Stage` for one in the 3D view,
`snd` and `Rub` for sounds of the hand, `paper`, `metal`, `wood` and `slip` for surfaces, `foot` for the dusk behind the line of keys, `deep` for a
place from which one cannot see far. `h3-hand.ts` writes any words as strokes of a pen (`write`, `ink`). `h3-fingers.ts` has two hands in
somebody's sleeve: `Fingers` reaches into the 3D view, `PinchArt` is drawn and holds something between two fingers.

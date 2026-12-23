# Old Marrow and the shore

`src/levels/oldtown/` is the town at the bottom of the lake, `src/levels/shore/` the road that runs into the lake. Look at them with
`?try=evening`, `ringing`, `upstairs`, `adrift`, `store`, `everybody`, `lineup`, `keeps`, `searchers`, `lakeroad` (`src/tries/below.ts`; `&who=june`, `&v=hour`, `&found=1`), or bare: `?lab=oldtown:deep`.

Metres. In Old Marrow the street runs from the hill (−z) to the church (+z), the floors of all houses are 0.35 up. On the shore the lake is +z.

## Old Marrow: `oldtown(v)`

| Variant | What it is                                                                                                                                                     | Used by    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `bell`  | 28 October 1951, dry, the last hour of light: a town on carts. It gets dark by itself (`w.obj.evening(k)` takes over, 0 to 1; `w.obj.dusk` says how far it is) | 1.1        |
| `flood` | the same night, the water coming in: `w.obj.flood`                                                                                                             | 7          |
| `deep`  | thirty-five years later. Kept, not ruined: the floors are swept, and nobody can sweep a ceiling                                                                | 4, credits |
| `hour`  | the last hour: warm light, everything back in its place, supper on the table, the street lamps on                                                              | 8          |

**Three rules for whoever adds something.** No moths and no plants down here, and nothing broken: somebody sweeps. Everything that can float has gone up,
_except a chair that is meant for you_. Every bell in town has been tied up with red wool, only the church bell is left (the thing hates bells).

| File                                            | What it holds                                                                                                                                               |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.ts`                                      | puts the town together. `common.ts`: `Town` (`T`), shared materials, `pack()`, `Panes` (one lamp behind every window, one mesh)                             |
| `air.ts`                                        | the ceiling of water, shafts, fish, the rowing boat, silt, leaves, the evening of `bell`                                                                    |
| `land.ts` `lamps.ts` `carts.ts`                 | ground, green, far houses, valley; lamps on sills and in the street; trucks, wagons and `thing()`, everything a family puts on a cart                       |
| `lindqvist.ts` `home51.ts`                      | the one house you can go through, upstairs and down; furniture of 1951 (`settee range sink hutch lawyer radio cageStand kitchenTable place` …)              |
| `drowned.ts`                                    | what has gone up, what has settled, and one small live thing per room. `lift` (cloth that rises), `slope` (silt), `tide` (the line on the paper), `ripples` |
| `church.ts` `ringing.ts` `lantern.ts` `rays.ts` | nave, tower, bell, clock, churchyard; the ringers' room; the hurricane lantern; sun through windows                                                         |
| `school.ts` `street.ts` `mail.ts`               | the school; shops, the Lyric, five families, swings, pram, pump; the mailbox                                                                                |
| `people.ts` `thirtysix.ts` `left.ts` `wear.ts`  | who stands there, what they wear, what they left                                                                                                            |
| `halvorsen.ts` `exchange.ts`                    | the store and post office from the inside; the telephone exchange, in the room and as a game (`deep` and `hour` only)                                       |
| `marks.ts`                                      | the 43 places to put something down                                                                                                                         |
| `art.ts` `written.ts` `halvorsen.ts`            | three painted sheets (`ART`, `MORE`, `SHOP`). Everything with letters on it                                                                                 |
| `life.ts`                                       | what can be touched                                                                                                                                         |

### Places

| Mark                                                                                          | Where                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `north` `hill` `street` `mid` `south` `green`                                                 | down the middle of the street, z −72, −58, −36, −10, 14, 22                                                                                                                                                                                          |
| `mailbox` `notice` `lyric` `lyricin` `fakelamp`                                               | the corner mailbox, the noticeboard, in front of and inside the Lyric's lobby, the lamp by the shops                                                                                                                                                 |
| `lindgate` `lindporch` `lindhall` `phone` `parlour` `lindkit` `lindback` `lindout`            | the Lindqvists', x −17.5 to −8.5, z −30.5 to −21.5                                                                                                                                                                                                   |
| `stairfoot` `stairtop` `landing` `window` `kids` `kidswindow` `bath` `mirror` `locked`        | their upstairs, floor at 3.17 (`UP`)                                                                                                                                                                                                                 |
| `storefront` `store` `pigeonholes` `exchange` `counter`                                       | Halvorsen's, x −17.7 to −10.4, z 0.6 to 10.2, floor 0.16. The door stands open (`w.obj.storeD`)                                                                                                                                                      |
| `chair1` … `chair12`                                                                          | chairs that want you: landing, hall, children's room, bath stool, parlour, kitchen, porch rocker; in the store the operator's stool (8) and four round the stove (9 to 12). The mark is in front of the chair. Also `w.obj.chairs`: `{p, yaw, what}` |
| `schoolgate` `schoolin` `schoolmid` `board` `desk` `schoolback` `schoolrear` `heights`        | the school, x 8.5 to 18.5, z −6 to 2. `heights` is the door frame by Wren's desk: thirty-five lines at one height (`w.obj.heights`)                                                                                                                  |
| `sideL` `sideR` `yardL` `behindS`                                                             | ways round behind the houses                                                                                                                                                                                                                         |
| `churchdoor` `tower` `rope` `ropeside` `ropeback` `ringers` `nave` `pew` `altar` `churchwall` | the church, z 29 to 48. `ringers` is the crate with the lantern, `churchwall` the top of the churchyard wall                                                                                                                                         |
| `keep1` … `keep43`                                                                            | `deep` and `hour` only. Also `w.obj.keeps`: `{n, where, at, p}`, and `at` says in which part of town                                                                                                                                                 |

The y of a `keep` mark is the surface itself: `drop(s, id, 'keep18')`. By name as well: `mailbox.lid` (11), `halvorsen.bench` (18), `barber.bench` (20), `pump.island` (21), `notice.board` (23), `koski.sill`, `school.peg`, `lindqvist.stove`.

| keep     |                                                                                            | keep     |                                                                |
| -------- | ------------------------------------------------------------------------------------------ | -------- | -------------------------------------------------------------- |
| 1 to 6   | the Lindqvists' rail, top step, parlour table, kitchen table, sixth stair, dog's bowl      | 24 to 26 | the Lyric: ticket window, candy counter, usher's seat          |
| 7 to 10  | landing sill, night table (one bed is turned down), Inga's bed, bathroom                   | 27 to 32 | school step, three desks, Miss Aalto's desk, under the swings  |
| 11 to 17 | mailbox, town sign, Virtanens' porch, chest and crates on the curb, Aho porch, by the pram | 33 to 38 | trough, two benches, the Saaris', the Calloways', Koski's step |
| 18 to 23 | Halvorsen's bench, milk can, barber's bench, pump, mattress, noticeboard                   | 39 to 43 | church step, three pews, beside the book                       |

Zones: `downstairs` `upstairs` `school` `lyric` `store` `tower` `nave`. Light tags: `lind` (in 1.1 the light that should be off), `underdoor`, `lantern`, `lyric`, `film`, `store`, `old` (street lamps).

### Things that do something

```ts
w.obj.pop(214); // the number on the town sign. w.obj.signP is where it hangs
w.obj.bellV = 2.4; // the bell swings. Everybody hears it, so everybody sees it: a ring of light goes out over the ceiling (w.obj.toll())
w.obj.clock.set(3, 12); // the church clock. .rate 1 is a real clock, 0 stands, below 0 goes back; .onHour(h)
w.obj.boat.call(x, z); // a rowing boat passes over like a cloud and lets down a line; .lure, .pull(), .auto
w.obj.fish.scatter(); // the ones on the fence
w.obj.puff(x, y, z, k); // silt rises
(w.obj.lockedD, w.obj.back, w.obj.lyricD, w.obj.schoolD, w.obj.lindD); // doors: .open(), .snap(angle)
(w.obj.mail.take(n), w.obj.mail.left); // letters out of the corner mailbox
(w.obj.checkers.move(), w.obj.duckTug(), w.obj.boatsTurn(), w.obj.spool.tug(), w.obj.shopbell.shake(), w.obj.swings[0].userData.push());
```

### Halvorsen's twelve lines

A telephone can be made to ring in a house of your choice. The Lamplighter cannot bear a clean bell: when it is within 10 m it staggers, then leaves for the far end of its round; from further off it comes to look.
It is a tool, not a hiding place: whoever uses it stands with their back to an open door.

```ts
await operate(s, { first: 3, on: (i, hit) => {} }); // the board, in the player's hands. Gives back which lines were rung, [] for none
await w.obj.exchange.ring(3, s); // the same from a scene: three rings, 6.4 s, true if it hurt. Without `s` it only sounds
w.obj.exchange.near[3]; // 0 to 1: how much shutter 3 trembles. They tremble by themselves where the Lamplighter walks: a map of where it is
```

| i   | Line      | i   | Line   | i   | Line     | i   | Line                                                                    |
| --- | --------- | --- | ------ | --- | -------- | --- | ----------------------------------------------------------------------- |
| 0   | Lindqvist | 3   | School | 6   | Church   | 9   | E. Koski                                                                |
| 1   | Virtanen  | 4   | Lyric  | 7   | Saari    | 10  | `TAKEN`: no number, a year in pencil, 1955, and a plug is in it already |
| 2   | Aho       | 5   | Barber | 8   | Calloway | 11  | `HILL`: the new town. Nobody is at home                                 |

With `src/play/noise.ts` in the build (docs/handbook/danger.md) the bell runs through `noise(…, 'bell')`, and everybody with ears hears it.

`oldtownLife(s, { only?, not? })` switches on everything that can be touched and gives back a function that takes it all away. Whoever plays says their own lines. Names, for `only` and `not`:
`notice shopbell checkers pump pram gutter swing swing1 mail ticket ormsby candy tub duck mirror locked boats bowl book harmonium` · the ringers' room `ringers tally ladder stool satchel lantern` · the church
`hat mitten hymns churchwall` · the store `post forward exchange stove scale` · only `deep`: `spool ceiling oven cage class globe hats` · only `hour`: `supper heights`. A scene that does one of these itself should leave it out here.

`hurricane(w, [x, y, z, yaw], { on, tag, i, r, col, hang, moths })` puts a kerosene lantern anywhere and returns its light. The light's `p` is the flame.

### The people who stand there

`thirtySix` in `thirtysix.ts` is a list as data: year, name, age, what they were, **what tells you before you see a face**, clothes, where they stopped. Names and years come from
`src/play/finds/thirtysix.ts` when that file is there (`join()`), and what they left is in `left.ts`, drawn into their hand **only when the player has found it** (`has('keep-1961')`); until then the
hand is held out, open. `hands.all = true` shows everything, for a sandbox.

```ts
await standAll(w); // all of them, at their places. `standAll(w, (p) => p.year < 1960)` only some
const g = person(w, 1961, x, z, yaw, sit); // one, somewhere else, in another pose
gaze(w, 'me', { k: 1.6 }); // all heads turn to the player; or to a place, or null. `{ only: 1961 }`
otherWay(w); // and all of them the other way
const stop = restless(w, { every: 14 }); // now and then, by themselves, when nobody is looking
give(w, 1961); // the thing they left is in their hand now
find(w, 1961); // the group, or null. userData.who is the entry of the list
still(w, x, z, yaw, seed, 63); // nobody in particular, from any year (kit.ts `crowd` uses it)
```

They never jump at anybody. They frighten by all looking the same way, and then the other way.

## The shore: `shore(v)`

| Variant |                                                                                                            | Used by |
| ------- | ---------------------------------------------------------------------------------------------------------- | ------- |
| `gold`  | Monday evening                                                                                             | 1.3     |
| `fog`   | the road goes on under the water. It is its own place: a sign that counts, a mailbox, a porch, a dead lamp | 1.6, 8  |
| `grey`  | Tuesday, the searchers: twelve posts, coffee, a map on a hood, divers' things                              | 2.1     |
| `night` | the dam's lamps on the water                                                                               | 3, 6, 8 |
| `dawn`  | Saturday, the bench, the dock                                                                              | 6       |

Marks: `start end water sign mid town ramp flag dock hut`. In `grey` also `vol1` … `vol12` (a stake with an orange rag at each; `w.obj.posts` lists them), `volunteers`, `coffee`, `stand1` … `stand6`, `hood` `hood1` `hood2`, `divers`.
In `fog` also `lind porchstep oldsign mailbox prints`. `keep1` … `keep8` everywhere but in the fog (dock, bench, blue boat, tire, gate post, sign, counter of the hut, stump), `keep1` … `keep4` in it (gate post, the sign that counts, mailbox, dead lamp).

```ts
w.obj.ripple(x, z, strength); // a ring on the water. The stroke of a bell far below, a stone, a fish
w.obj.gate.set(true); // the gate nobody has seen for thirty years
w.obj.map.pin(u, v, colour); // a pin in the searchers' map, 0..1 from its lower left corner; map.at(u, v) is the place in the world
w.obj.pop(36); // fog: the number on the sign, or '—'
(w.obj.rod.tug(), w.obj.rod.reel(true), w.obj.rock(), w.obj.slap()); // gold and dawn: the rod; the skiff rocks; the flag's rope slaps the pole
```

`shoreLife(s, { only?, not? })`: `rod found rules notice gauge dates slow gate skiff coffee sheet slate prints mail`. The lake is nine feet down this October: that is why there are bare stones, a gate, and a row of posts with dates on them.

## How to add something

- **A picture with letters**: paint a cell in `art.ts`, `written.ts` or `halvorsen.ts` (each says at the top what is still free), then `pic(b, 'name', x, y, z, w, h)`, `flat` for the ground, `sign` with a board behind it, `scrawl` straight on a wall. A name may be on one sheet only; twice is an error at once.
- **A thing in a room**: build it inside `inside(T, x, z, r, (b) => …)`, then it is only drawn near by. Something that moves hangs on the group that `inside` returns, or it stays visible from the street.
- **Somebody who stands there**: one entry in `thirtysix.ts`, one in `left.ts`. `?try=lineup&year=1970` shows only that one.
- **Another small live thing**: one entry in `dwellers()`: where, how many, how big, and one function that says where number i is at time t.
- A lathe's profile goes up on the outside; the other way round it is inside out. Cloth with `sway` moves most where its v is 1.

**Cost.** One mesh per material and 20 m of street, lamps in windows are one mesh, all people together are one. Do not give a thing its own mesh unless it moves.

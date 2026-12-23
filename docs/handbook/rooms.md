# The school and the History Room

Two places you can walk into. Look at them in one step: `npm run dev`, then `?try=school` or `?try=museum`.

|                                         |                                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| `?try=school&day=tue&who=dez&at=start`  | walk about in it. `day=mon` is the Monday in the credits, `at` any mark             |
| `?try=schoolbell`                       | the bell, twice, from the middle of the corridor                                    |
| `?try=schooltoys`                       | every small thing, one after the other, by itself (`&who=wren`, `&day=mon`)         |
| `?try=museum&day=thu&who=wren&at=start` | the History Room with Mrs. Kivela at her desk. `day=after` is a morning in November |
| `?try=museumtoys`                       | every small thing and every card                                                    |
| `?try=museumglass`                      | Wren among the plaster children, Dr. Vale in front of the glass, the duster         |

## Marrow Consolidated School

`s.level(() => school('tue'))`: Tuesday 21 October 1986, five to nine, one boy missing. `school('mon')`: Monday the 27th, sun, no filmstrip, a new name in the roll book.
`'tue-empty'` and `'mon-empty'` are the same without a single child. The code is in `src/levels/school/`, one file per room; `plan.ts` has all measures.

The corridor runs along x: the gym door at the west end (−17.5), the front steps at the east end (12). The sixth grade is on its south side in the west, the fourth grade on its south side in the middle, the office on the north side in the east.
The way past Dr. Vale: he stands at the counter (`vale`), `office-door` is behind his back. The way round him: through the open flap (`flap`), past the desk, out of `side-door` into the yard, `along-the-wall` to the bikes.

### Marks

- **The sixth grade** (Mr. Tervo's; June's and Dez's class): `six-1` to `six-20` (chairs, front row first), `seat-june` `seat-dez` `seat-wren`, `six-door` `six-door-out` `six-teacher` `six-front` `six-desk` `six-back`, `projector` (behind it) `projector-side` (at the knob) `beam` (beside the light, for hands), `globe`.
- **The fourth grade** (Mr. Ostrander's; Toby's class): `four-1` to `four-20`, `seat-toby`, `four-door` `four-door-out` `four-teacher` `four-front` `four-edge` (he sits on the edge of his desk) `four-desk`, `toby-desk` (somebody stands beside it), `hamster` `drawings` `window` `back-of-four`.
- **Office**: `office-door` `office-door-out`, `counter` = `slips`, `tray-1` to `tray-5` (in front of each tray), `vale` `vale-by-door`, `secretary` `secretary-desk` `behind-counter` `flap`, `trouble` (the chair) `wait-1` `wait-2`, `mimeograph` `microphone`, `side-door` `side-door-out`.
- **Corridor**: `start` `janitor` `locker-dez` `locker-36` `fountain` `leaves` `trophies` `stairs` `hook-toby` `hooks` `bench` `bench-2` `gym-door` `porch` `front-door`.
- **Outside**: `steps` `walk` `bikes` `bike` (Dez's) `flagpole` `along-the-wall` `road`. The yard ends at a hedge towards either neighbor, at the road, and at a board fence round the boiler house (a gate in it, never open). Behind the fence nothing is built: keep cameras below two metres there.
- **For things that can be found**: `trophy` (the empty shelf in the trophy case that says "1987, reserved": a guest with a ribbon), `slip` (the bottom of the wrong tray, MILK MONEY).

All seats: `a.an.mode = 'sit'`, `a.an.seat = 0.475` in the sixth grade, `0.41` in the fourth (the height of the hips; a grown-up's chair is 0.5). `kids.sit(kid)` does it for the children.

### `w.obj`

```ts
const { kids, doors, strip, office, lockers, hamster } = w.obj;
doors.six.open(1); // six, four, office, side, frontN, frontS. They open by themselves for whoever comes near; `doors.six.auto = false` stops that
strip.frame(3); // 0 to 13, the frames of STRIP in src/play/mini/strip.ts; or any texture or canvas, 4:3. Only on `tue`
strip.on(false); // the lamp. `strip.moth.set('hands' | 'alone' | 'off')`: the shadow of a moth on the wall; `strip.inBeam(x, y)`: where a hand has to be
office.count(210); // the cards on the board behind the counter. There are 212 children in the building: 210 on `tue` ("and two out"), 213 on `mon`
office.mimeo.crank();
lockers[36].open(1.9); // 16, 20, 25, 29 and 36 have doors that move. `.close()`
w.obj.fountain.run(true, 0.6); // the water, and how far it leans towards the lake
hamster.do('run'); // 'sleep', 'eat', 'look'
w.obj.light(0.7); // turn the daylight in the room down and up again
w.obj.art.redo('today', painter); // any piece of paper on the walls can be painted again; the ids are in art.ts
```

### The children

They are ordinary actors in `w.actors`, drawn by the street like everybody else (`townsfolk.md`), so a class of nineteen costs about as much as two people in the foreground. They only move while their room is drawn. A level holds 64 different looks; the two classes use 36.

```ts
kids.get('k-missy'); // ids and names are in pupils.ts: FOUR (fourth grade), SIX (sixth grade), each with the answer to the roll call in `here`
s.get('k-missy'); // the Actor, as soon as she is there: walk, face, lookAt, expr, busy('write') as usual. s.say('k-missy', '...', { pri: 1 }) works, voices are set
kids.in('four'); // all of one class
kids.bell('break'); // the bell rings, they get up and go out into the corridor, each to a place of his own. bell('lesson') brings them back
kids.bell('break', { snap: true, quiet: true }); // they are simply there
kids.onSettled = (now) => {}; // the last one has arrived (after about 20 seconds)
kids.shy = false; // they stop looking at whoever is played
await kids.fill('six'); // resolves when the class is complete: one child is made per frame after the level opens
```

Grown-ups: `schoolStaff(s, { not: ['vale'] })` puts `tervo`, `ostrander`, `ollila` (she writes, behind the counter), `uusitalo` (he sweeps) and on `tue` `vale` (at the counter, with his clipboard) in their places and returns them. Looks and voices of the first four are in `STAFF` until `src/play/folk` brings its own, which then win.
`clipboard(vale)` (from `src/levels/school`) puts Dr. Vale's clipboard into anybody's left hand, anywhere in the game. With `vale.busy('write')` he writes on it, at a counter or in the middle of a room; with his arm down it hangs beside his leg.

### Things to touch

`schoolLife(s, { not: ['moth'], bell: true })`, once, after the level is open and somebody is being played. It returns a function that takes everything away again. Names for `not`:
`fountain` (it leans a little more every time) `tall` (the STAND UP STRAIGHT chain) `locker` (36, sealed by the class of 1961) `porcupine` (Herb, stuffed in 1961) `mittens` `globe` (stops on Marrow) `moth` (hands in the light of the projector; the shadow goes on without them) `hamster` (Lloyd) `leaves` (look out between them) `mimeo` (a letter to the parents) `microphone`.
`bell` is only there if you ask for it. Everybody of the four has lines of their own.

### Add to it

- **A child**: one `P(...)` in `FOUR` or `SIX` in `pupils.ts`, and its chair in `FOUR_PLAN` or `SIX_PLAN` in `plan.ts`. The hook in the corridor, the drawing and the name on the desk follow by themselves.
  Before you leave: would a stranger say a name when he sees this hair, this top and these trousers together? Then change two of the three. No red hair, no stripes under overalls, no braids; those have been somebody else's already, and looped braids are Wren's.
- **Something on a wall**: `s.add('id', width, height, painter)` in `art.ts`, then `art.hang(b, 'id', x, y, z, width in metres)` inside a `T.at(...)`. All paper of the building is one texture (2048 by 2560, about 85 % full), so keep it small.
- **Something that never moves**: into the builder `b` of its room, with the materials from `stuff.ts` (`T.wd()`, `T.pnt()`, `T.chr()`, `T.cloth()`...). A new colour costs nothing, a new material costs a draw call in the picture and one in the shadow.

## The History Room

`s.level(() => museum('thu'))`: Thursday 23 October 1986, late afternoon, low sun, upstairs in the town hall. `museum('after')`: a morning in November; the cards are right, the photograph has thirteen names, the house of the bell ringer stands on the model, the roof does not drip.
Code in `src/levels/museum/`; `plan.ts` has the measures, `cases.ts` every text.

You come up the stairs in the east (`start`). The first room (x 0 to 9) has the kitchen, the shop, the long case, the bell rope, the model of the valley and Mrs. Kivela's desk by the door. Through the passage in the west (x −7.6 to 0) stands the glass schoolroom, opposite it hangs the map, and in the corner is the door to the archive: twelve steps down to `archive-down`, where the scene can end.

### Marks

- **Coming in**: `start` `landing` `stairs` `stairs-low` `door` `door-out`.
- **Mrs. Kivela**: `kivela` (her chair, `seat` 0.5) `kivela-side` `kivela-door`, `desk-front` and `visitor` (who talks to her; the book lies at `visitor`), `typewriter`. Her round with the duster is `dust-1` to `dust-8`, from the desk to the glass.
- **Things**: `kitchen` `shop` `till` `rope` `bucket` `valley` `valley-back` `wheel` `photo` `pumpkin` `window` `passage` `cases` (in front of the long case), and `case-<id>` for each of the fifteen.
- **Second room**: `map` (Dr. Vale with his back to the room) `label` (where he reads the card on the glass door) `glass` `button` `notice` `pew` `pew-2` `coats` `mirror` `chair` `window-west` `archive-door` `archive-stairs` `archive-down`.
- **Behind the glass**: `case-door` (outside) `girl-in` `girl` (where she stands still, face to the glass) `seat-wren` (the empty desk) `teacher`. `dust-wren`: Mrs. Kivela beside her with the duster.
- **For the camera**: `cam-door` (the whole first room) `cam-room` (across to the glass) `cam-glass` `cam-label` (his face and hers) `cam-inside` (from behind the children, out through the glass).
- **For things that can be found**: `ribbon` (the wall behind the photograph of the pumpkin; `w.obj.pumpkin.want = 1` lifts it), `lamp` (the street lamp on the model that Onni never made, lit; `LAMP_STEPS[3]`).

### The cards

`CASES` (from `src/levels/museum`) is a list of `{ id, at, card, yaw, tilt, stand, wrong, right, swap, wren }`: the thing, its card, where a visitor stands, both texts, and what Wren says. `WALL` has the cards that cannot be mixed up, `FACES` who is where in the photograph of the last class: thirteen faces, twelve names (the one without is number `MOVED`: Wren, sneezing, in a light coat with a dark collar; the only looped braids in the picture), `BOOK` the visitors' book.

```ts
const { cards } = w.obj;
cards.get('churn'); // ['WASHING MACHINE.', 'Six shirts at a time.', ...]
cards.fix('egg'); // type the right one. fix() without a name: the four in the long case; fix('all')
cards.swap('churn', 'washer'); // two cards change places
cards.set('egg', ['EGG.', 'Do not ask.']);
cards.right; // how many are right, cards.ok('egg')
await readCard(s, 'egg'); // a close look, with Wren's line if it is Wren
museumCards(s, { not: ['churn', 'pot', 'washer', 'pail'], on: (k, n) => {} }); // a prompt at every case
```

The four in the long case (`churn` `pot` `washer` `pail`, each `swap`ped with another one of them) are the four of the game with the cards (`Labels` in `src/play/mini/labels.ts`): the same things in the same order with the same texts. After the game: `w.obj.cards.fix()`.

### Be a dummy

```ts
s.play(s.actor('wren', 'girl')); // or walk her: 'case-door', w.obj.school.door.open(1), 'girl-in', 'girl', door.close()
await s.mini(new HoldStill(s, { reader: vale, keeper: kivela, ...w.obj.hold }));
```

`w.obj.hold` has where he comes from (the map), where he reads, where he goes afterwards (home, past her and out of the door), where Mrs. Kivela stands with the duster, the glass door for her, the handbell, the three heads that are plaster, the distance to the glass and the text of the card.
A moth can sit on `w.obj.school.bell` or on her nose. The glass reflects whoever stands in front of it, the windows and the lamps; from inside you see out and hardly any reflection.

### `w.obj`

```ts
const { school, lake, rope, till, archive, photo, book, lamps } = w.obj;
school.press(30); // PRESS FOR SCHOOL: light, a whir, and Howard's hand goes up, because the board says 7 x 8 = 54. school.off()
school.howard(0); // his hand: 0 down, 1 up. school.solve(): the board says 56 and he is satisfied for good
school.door.open(1); // the glass door. It never opens by itself
lake.turn(true); // the lake comes down on its chains (7 s), windows light up under it, then one light where no house stands. lake.snap(true), lake.level, lake.odd
rope.pull(); // the first time a shoe falls out of the ceiling; rope.other() drops the second one
till.open(true);
archive.open();
photo.face(8); // where Wren sits in the picture, as a place in the room, for the camera
photo.name('W. Calloway');
book.sign('W. Calloway');
lamps.set(false); // the switch by the door
w.obj.light(0.8); // the daylight in the rooms
```

### People, and things to touch

`museumStaff(s)` puts Mrs. Kivela (`kivela`) at her desk. `museumRound(s, kivela)` sends her round with the duster; she dusts everything, and the children last (`from`, `to`, `say` by number of the mark). It returns `{ done, stop }`.
`museumLife(s, { not: [], shoe: true })`: `school` (press for school) `rope` (please do not) `lake` (turn to make the lake) `book` (sign it) `type` (type a card on the machine with the jumping e) `till` (an old debt) `photo` (thirteen faces, twelve names) `map` `ham` (it is plaster).
With `shoe: false` the second shoe waits until the scene drops it.

### Add to it

- **A case**: a function for the thing in `things.ts`, an entry in `CASES`, and `put` or `at` in `east.ts` or `west.ts`. Card, mark, prompt and typing follow from the entry.
- **A card**: its lines in `WALL`, its size in `sheetOf` in `art.ts`, then `art.hang(b, 'w:<id>', ...)`.

## Good to know

- **Walking**: `s.walk(who, 'six-6')` finds the way through every door that opens by itself, also while it is shut. The shared way-finder stops half a step before a mark (up to 0.85 m); for the exact spot give the last stretch as a list: `s.walk(who, [s.pt('office-door'), s.pt('vale')])`.
- **Doors that open by themselves** (`SelfDoor` in `src/levels/school/shell.ts`) are open to whoever comes within 1.25 m, and stay open behind the one being played until the camera is through. An open leaf is in the way of the camera and of nobody else. `door.auto = false` keeps one as it is; `open(k)` `close()` `snap(k)` as on every door.
- **Marks on furniture**: `s.actor` and `s.pt` keep the height of a mark. For a bare `[x, z]` indoors they take the highest thing there, which may be a cupboard: use a mark, or `[x, y, z]`.
- **Which rooms are drawn** is decided once a frame from where the camera is (`area(name, sees, build)`). If a shot shows a hole, the function `sees` of that area is too narrow.
- **One lamp casts shadows** (`w.key`): in the school the projector (`tue`), in the museum the sun does. Everything else is a pool of the nearest lamps, chosen by room, so that a lamp never shines through a wall.
- **The mirror in the glass** draws the first room a second time at half size, only while you are near it, and not at all below medium quality. `w.obj.glass.calls` says what it costs.
- **What casts a shadow** costs a draw call a second time. Small loose things, floors, glass and everything the sun never reaches cast none (`b.cast = false`).
- **Sounds** are called by the names in `sound.md`: `schoolbell`, `locker`, `rope`, `till`; loops `fountain`, `mimeo`, `whir`. The projector, the radiators, the clock and the hamster call `w.sound(...)` for themselves and are silent until the engine has it (`hums` in `src/levels/school/own.ts`).

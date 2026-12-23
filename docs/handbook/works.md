# The three workplaces: radio station, archive, dam

For whoever sets a scene in one of them, and at the end for whoever adds something. Where this page and `places-inside.md` disagree about these three, this one is newer.
Nothing that an older scene uses has moved: every mark, object and light tag of the first season is still there.

```ts
import { station, stationLife, chalkRule } from '../levels/station';
import { archive, archiveLife, fileStatement, bulbSings } from '../levels/archive';
import { dam, damLife, gusSpeaks, lampTest } from '../levels/dam';

await s.level(() => station('night'));
s.play(june);
const off = stationLife(s); // the small things one can touch. Optional; `off()` puts them all away again
```

**Look at it.** `?try=station&v=sat&who=ray&at=x,z,yaw`, `?try=archive&v=late`, `?try=dam&v=shaft&who=wren` walk about with everything switched on. `?try=rules`, `?try=bulb`, `?try=lamptest`
show the three things that need a scene. `?try=touchall&place=dam` touches all of it twice and says what was out of reach. A still: `lab=dam:inside&at=-3.2,1.5,-2.2&look=-6.6,1.2,-7&fov=62`.

**The rules of `…Life(s)`.** Call it after `s.play`. Everything in it is a `side` prompt: it never blocks, it steps back while the scene wants something, it is not offered through a wall, and it answers
**whoever is being played**. Scenes that are only a cutscene, or in which somebody is hunted, leave it away. `stationLife` and `damLife` take
`{ doors: false }`, which leaves out the prompts on the doors.

Metres, +Z is the front, yaw 0 looks to +Z. Marks bring the way to face: `s.actor('vic', 'boothL')`.

---

## 1. WMRW 1310

```
 x  -7                -3.4       -0.6   1.4                  5.2      7
z    ┌──────────────────────────┬──────────────────────────[back]─────┐ -4.6
     │ LIBRARY                  │ TRANSMITTER                         │
     │ bag    shelf · dividers  │ [cage]  spare tube  racks    bench  │
     │ alarm clock  listening   │ valve     breaker · phone · sink    │
     ├───────────────[lib]──────┴──────[rack]─────────────────────────┤ -1
     │ HALL                                            washroom: knock │
     ├──────[ arch ]──────┬───[studio]───────────┬───[live]───────────┤ 0.4
     │ LOBBY   Loon Pop   │ STUDIO  tapes by date│ LIVE ROOM  lamp    │
     │ couch   postcards  │ reels    turntables  ▯ table with the map │
     │         guest book │ log · DESK · eater   │ couch   blackboard │
     └─[front]──[window]──┴─────[ window ]───────┴─────[ window ]─────┘ 4.6
                 porch · van · two lamps · the road · the lake
```

| `station(v)` | When                              | What is different                                                                                                                                                                                    |
| ------------ | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `night`      | Tuesday, 11:58 pm                 | on the air: every meter alive, the desk lamp, the trouble light over the sleeping bag. On the blackboard only Vic's week                                                                             |
| `day`        | Wednesday, 4:10 pm                | gray light, strip lights and the desk lamp on, nobody on the air. The blackboard is wiped, blankets on the couch, four people slept here                                                             |
| `sat`        | Saturday, 4:10 pm                 | low sun. The van stands aside so that the window has its lake; two chairs at the desk; one box is missing from the shelf by date and lies on the desk; its tape hangs out of the machine             |
| `final`      | the hour that happens twice, 1:03 | lamps out, a red emergency lamp in the hall (`emerg`), the moon in every window (`moonin`). `s.lights('gear', false)` takes the current from every meter, the reels and the valve, `true` wakes them |
| `after`      | Friday, October 31, 7:40 pm       | on the air, clear sky. The poster is gone from the lobby, two more lines in the guest book, two pasties                                                                                              |

**What moves.** `w.obj`:

| Name                                        | What you can do with it                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `doors.studio live lib rack front back`     | `open(k)`, `close()`, `snap(k)`. They stand open. **Shut the studio and the lobby goes quiet**: every sound of a room goes through its door (`plan`)                                                                                                                                                                                                    |
| `onair`                                     | `s.lights('onair', true)` lights all the "On air" lamps. `onair.on` alone is only the box in the studio                                                                                                                                                                                                                                                 |
| `vuL`                                       | 0…1: how lively the needles are when nobody speaks. When somebody talks within 1.7 m of the microphone they follow the voice by themselves, and so does the valve                                                                                                                                                                                       |
| `chalk`                                     | the blackboard. `await chalkRule(s, n)` writes rule 1…4 with the sound of it, 2.6 seconds each; `chalk.k[0] = 1; chalk.draw()` puts the first one there at once; `chalk.wiped = true` leaves a smear; `chalk.notes = ['…']` something else. `night` has Vic's notes on it, `day` an empty, wiped board, and from Saturday on all four rules stand there |
| `spill(k)`                                  | Saturday: how much tape hangs out of the machine, 1 all of it, 0 none. Turn it down while Ray winds with the pencil                                                                                                                                                                                                                                     |
| `eater tapes`                               | points: the machine that eats tape, and the box that stands a little proud of the others on the shelf by date                                                                                                                                                                                                                                           |
| `reels.on`, `tt[0].on`, `tt[1].on`          | the big reels on the wall; the two turntables (the arm goes with it)                                                                                                                                                                                                                                                                                    |
| `phone phone2`                              | points: the request line on the desk; the wall phone by the breaker, which is the one that rings in the last episode                                                                                                                                                                                                                                    |
| `valve valveAt txlog`                       | the violet light (a `LightDef`), where the glass is, and the log on the cage. Its line for 3:12 every night belongs to the hidden things                                                                                                                                                                                                                |
| `spare`                                     | a strip light that is not plugged in and glows when you come near. `held = true` and it glows in your hand                                                                                                                                                                                                                                              |
| `lot moths van townL mapTex records recv …` | as before. `records` is how many there are                                                                                                                                                                                                                                                                                                              |

**Marks.** As before: `door lobby hallL hallR chair booth boothL window live table tableL tableR board parts couch lib rack breaker back backout lot van lamp3`.
New: `guest cards vend` (lobby) `seat tapes turntables log` (studio; `seat` is the second chair, `chair` the first) `shelf bag` (library) `valve spare bench sink` (transmitter) `porch`.

**Light tags**: `in desk gear onair lot porch bag`, in `final` also `emerg moonin`.

**Prompts** (ids for `s.w.unuse` or for a test): `station vend guests cards log needle valve tube bag dividers wash`, `station door studio|live|lib|rack`.

**Made for**

- `one-coat-hanger`: the board is empty. Dez or Wren writes: `await Promise.all([s.say('wren', 'One. It counts us.'), chalkRule(s, 1)])`.
- `the-last-call`: Vic on `chair` (seat .5), Ray on `seat` (.47). Shelf `tapes`, machine `eater`, `spill`. From [1.75, 1.5, 1.2] towards [.3, 1.15, 4.4] one has both chairs, the desk and the lake; from
  [−.5, 1.5, 4.2] towards [1.1, 1.15, 2.6] whoever sits on `seat`, with the shelf by date behind. The studio door stands open into the room at x −1.4: a camera left of it sees only the door.
- `if-you-can-hear-this`: turn on `gear`, `desk`, `in` and `onair` with `s.lights(tag, true)`, then `w.obj.vuL = .3`.

## 2. The archive

One room under the town hall, x ±7.2, z ±5.2, stairs and door at (5.5, 5.2). The model of old Marrow stands at (−3.6, 2.6), the map with its picture lamp on the left wall at z 1.6, the film reader at (.9, 1.6),
the evidence cage in the back right corner (x > 3.46, z < −2.35), and along the right wall, half behind filing cabinets, whatever the town cannot throw away: two voting booths, a plywood cow, four mayors,
a parking meter, the seal with the spelling mistake, a window full of shoes going by.

| `archive(v)` | When                        | What is different                                                                                                                                                  |
| ------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `four`       | Thursday, 4:10 pm (default) | the cage is locked, the bucket is a third full, one name fewer on the sign-in sheet                                                                                |
| `late`       | the same Thursday, 8:35 pm  | the cage is open, the statement lies out, the bucket is full and somebody has put a towel under it, the pasty has a bite out of it, outside the window it is night |
| `after`      | the week after, 11:20 am    | the shelf is empty: they have all come for their things                                                                                                            |

`setLights('cage', true)` in `four` slides the gate open. Said before anybody has seen the room (in the first third of a second) it makes the room `late` altogether, so both older scenes work as they are.

| `w.obj`                 | What you can do with it                                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gateDoor`              | `open()`, `close()`, `snap(k)`: the padlock hangs open beside it                                                                                                      |
| `boxes[1963]` …         | `open()`, `close()`, `p`. 1963, 1971 and 1976 open. They hold shoes, and what stood next to them. The other belongings are upstairs in people's hands, not in here    |
| `drawer`, `statement`   | `await fileStatement(s)` does all of it in three seconds: drawer out, paper in, drawer shut. By hand: `drawer.open()`, `drawer.file()`, `drawer.close()`              |
| `bulb`, `bulbP`         | the bare bulb over the way to the cage. `const stop = bulbSings(s, { answer: true, n: 1 })`: five notes, and it swells with each. `answer`: first the bells, far away |
| `bucket`                | `level` 0…1, `move()` puts it under another joint. The drip finds it again                                                                                            |
| `sheet`, `booth booth2` | `lift()`, `cover()`; curtains: `open(k)`, `close()`                                                                                                                   |
| `mapL`, `modelLamp`     | the picture lamp (tag `map`), and the top of the lamp by the church in the model                                                                                      |
| `late()`                | the same room some hours on, at once                                                                                                                                  |

**Marks.** As before: `start stairs reader readside model map phone aisle cage gate mid box`. New: `seat` (at the reader) `modelL modelR drawer shelfL shelfR bulb bucket sheet signin booth mayors`.
**Tags**: `reader bad cage aisle desk heater model map bulb stairs street`. **One hiding place**: the second voting booth.
**Prompts**: `archive town signin flat bucket sheet chain heater booth mayors meter seal window`, `archive box 1963|1971|1976|1984`.

## 3. The dam

### Inside: `dam('inside')`

```
   x -20.4  -18      -13    -11.2    -9     -4  -2.75  -2     .6    3      8.1  9.2 11.7  13    17.4 18.6  20.4  22
z -8.8                     ┌──────── cable way ───────┐                 ┌──── duct ────┐
  -7.4      ┌── CREW ROOM ─┴──┐   ┌─ CONTROL ─────┴──┐┌spill-┐┌─ DR. VALE ─┴┐    ┌─┴─ MESS ───┐ ┌closet┐
  -1.4  ────┴─────[d1]────────┴───┴─────[d2]─────────┴┘ way  └┴─[d3]────────┴────┴───[d4]─────┴─┴─[d5]─┴──┐
  [entry]   WEST: cream, linoleum │ MIDDLE: bare, wet, a window │ EAST: pipes, bulkhead lamps            LIFT
   1.4  ──┬─ stairs ─┬────────────┼──[ arch ]──[ window ]──[ arch ]──┬──────────────┬─ stairs ─┬─────────┘
          │  down    │            └──── VISITORS' GALLERY ──────────┘               │  down    │
   6      └──────────┴── TURBINE HALL, four metres lower, as far as z 27 ───────────┴──────────┘
```

The corridor changes in the middle: at x −.4…1.6 one climbs a **stile** over a pipe (it is .6 high: walk, nobody has to jump), next to the window on the spillway.

**Four ways through it.** The corridor. The hall: down the west stairs, past the turbines, up the east stairs. Behind the crew room and the control room: a **cable way** (in at −11.2, out into the control room at
−2.75). And from Vale's office through the plan on his wall (`hatch`) and a **duct** into the mess room at 11.7. The gallery lies along the corridor and has a door on each side of the stile, and its own way down at both ends.

| `w.obj`                                | What you can do with it                                                                                                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `d1 d2 d3 d4 d5 entry`                 | doors. `d3` (Dr. Vale) is locked until you call `open()`. The workplaces stand hooked open                                                                                                    |
| `locker marcus`                        | Marcus's locker: Dez's school photograph, the drawing, the lunchbox. `locker.open()`; it opens by itself as soon as a cutscene looks at it from less than 1.6 m                               |
| `ledger diary plan level pictureLamp`  | the office: ledger and this year's diary on the desk, the plan that is a door, the chart of the lake's level over thirty-five diaries                                                         |
| `photo photoAt`                        | the photograph he has turned to the wall: `photo.open()` turns it round                                                                                                                       |
| `hatch hatchAt`                        | `hatch.open()`: the plan swings away and there is the duct                                                                                                                                    |
| `reels`, `listening`, `phones`         | the machine that listens to the lake. `listening = 0` stops it                                                                                                                                |
| `panel boards log dialWall map`        | the breakers with the valley in small lamps. `await lampTest(s)`: all out, all on, and one in the lake stays on longer than the others                                                        |
| `speaker gus button model lakeLamp`    | "The Dam and You". `await gusSpeaks(s, n)`, n 0…3: his four tapes, the little valley wakes up while he talks                                                                                  |
| `crank glasses comments projector`     | what visitors may touch                                                                                                                                                                       |
| `hardhat hardhatAt`, `loonSeat`        | the yellow hat on the last peg in the gallery is a group of its own: `hardhat.visible = false` when somebody else has it on. `loonSeat` is the left chair in the control room, `.yaw` with it |
| `stile fall ripple drip lift liftGate` | the middle, the end. `liftGate.open()`. `depth.at` = 0 road, 1 here, 2 hall, 3 lake, 4 the one without a name: the hand over the lift goes there                                              |
| `eyes`                                 | the four lit portholes of Betty, Doris, Ruth and Gladys, at head height: what glows in the hall. `eyes.uniforms.uK.value[i]` 0…1                                                              |
| `loading`                              | the big door of the hall: `loading.open()`                                                                                                                                                    |
| `radio`                                | in the mess room. `damLife` switches it on; it is the one broadcast (`A.radio`, list `thursday`)                                                                                              |

**Marks.** As before: `entry locker lockerdoor breaker panel office officedoor ledger gallery galL galR stores lift`, patrol points `pA pB pC pD` (corridor) `gA gB` (gallery).
New: `clockin niche stile stairW stairE liftin loon hardhat`, and in the hall, on y −4, `hA hB hC hD`.

**Tags**: `cor stairs water lift crew cable ctl office mess mop gal crank eyes hall`. `rooms` still means all the workplaces at once.

**Where to hide.** Twenty places: four along the corridor, three in the gallery, five in the hall, the rest in the rooms; the cable way and the duct are out of sight anyway. They carry more than the game asks for today (`kind`, `eye`, `box`, see `kit/hide.ts`): in the empty locker of the crew room, in the cupboard of
the control room, in the broom closet, under Vale's cot, under the model of the valley, behind Gus, behind a laundry cart. Lamps are spaced so that you see a torch coming: the corridor is pools of light with dark between them.

**Prompts** (`damLife`): `dam` + `cards days shut phone gauge water board trough log map dials photo diaries window headphones off suitcase clocks hatch score hand coffee fridge radio darts crossword cord gus crank glasses comments
bench crew51 hats gladys wrenches governor runner loading`, `dam lift button`, `dam broken locker`, `dam empty locker`, `dam hall log`, `dam eye 0|1|2`, `dam door d1…d5`. Notes in the visitors' book set flags `dam-book-<id>`.

The people of the night shift are on its papers: Marcus Whitlock, Nurmi, Hakala, and the two sailors, Pete Ochoa and Lyle Krug (`play/folk/sailors.ts`).

### The shaft: `dam('shaft')`

Tunnel (z −22.6…−9.7), ring of iron round the water (radius 4.7…10), the bell in the middle, and at the console what thirty-five years leave behind: tuning forks with one missing, five plates for the times it answered and an empty
place, felt slippers in one size, a sum that ends in "and?".
Marks `door tunnel in console vale wren north east south west edge`. Objects `bell bellK` (0…1 swings and blurs it) `ram water console door hum forks plates answer slippers count buoy`. Tags `ring deep console tun`.
Prompts `shaft plates next slippers board forks count buoy bell`.

### The road on top: `dam('gate')`

As before, and on purpose with nothing to touch. Four boxes of sand for the winter stand where the four covers were. The lamps along the crest (tag `crest`) have moths, which leave when a lamp goes out. `gates gateCol`, marks `door start mid climb gate truckfar truckin truckstop`, four hiding places.

---

## 4. What it costs

Everything that stands still is merged and throws merged shadows (`finish(w)`; a large place cuts them into pieces with `finish(w, { part: (x, z) => 'room' })`, so that only those of the room are drawn); all indicator lamps of a place are one
mesh, all papers one texture, all needles one mesh. If you add furniture with `w.b`, it costs nothing extra; every `part(…)`, every new `mat(…)` and every `glow(…)` costs one to three calls.
Worst view at high, nobody in it: station 147 draw calls (`after`, from the car park) and 143 inside, archive 89, dam 157, shaft 61, crest road 93. Triangles: 191, 79, 217, 120 and 100 thousand. Each opens in under a second of processor time.

**Lamps.** The game has six lights for a whole place and one that throws shadows. `Plan` hands them out: `plan.room(name, x0, z0, x1, z1)`, `plan.link(a, b, { d: door })`, `plan.key(room, from, to, color, strength, angle, far, { l: lamp })`.
Lamps in rooms nobody can see leave the race, those of the room itself come first. So a room may have three lamps of its own, not more. A lamp close to paper burns it white: 2 to 4 is enough at arm's length, and nobody can read under 9.

**Surfaces** (`works/kit.ts`): `metalM` painted steel, `wornM` the same with the paint coming off (sparingly: from two steps away flakes look like bullet holes), `woodM paintM darkM chromeM aluM paneM`, `clothM` with a weave, `softM` without.
In the dam also `conM boardM` (concrete, cast and with the marks of the boards) and `raw('#8f958a')`: both are dark by nature, `raw` makes a tint light enough to be seen under a lamp.

**The air** (`w.env`): `...air({ cold, floors })` and `post.stock` (`'works'`, on the road `'night'`) are for the new picture (branch `wt/graphics`): breath in the cold, mist over the floor levels, the film. Without it they do nothing.

## 5. How to add something

`src/levels/works/kit.ts` is what the three share, `works/props.ts` is small things (mug, jacket, boots, thermos, radio, crate of records …). Each level is a folder: `index.ts` (the dam: `inside rooms hall shaft gate`) builds,
`paper.ts` is everything written or printed, `life.ts` is everything one can touch.

- **A paper**: a line in `sheets()` in `paper.ts`: `['name', w, h, (g, w, h) => {…}]`, then `P.pic(b, 'name', x, y, z, width)` on a wall or `P.flat(b, 'name', x, y, z, yaw, width)` on a table.
  The newspaper and the calendar are the ones everybody has (`kit/current.ts`).
- **A lamp that only blinks**: `leds.put(b, x, y, z, w, h, color, strength, { g })`; `leds.set(g, k)` switches the group. The groups of the dam: 0 control room, 2 streets on the valley map, 3 the lamp in the lake, 4 breakers, 5 hall, 6 and 7
  the model, 8 office, 9 mess, 10 lift, 11 cable way.
- **A dial**: `dials.vu(b, x, y, z, w, ch)` or `dials.round(…)`; `dials.set(ch, 0…1, wobble)`; `dials.time(h, m)` sets every clock in the building, and they run.
- **Something that opens**: `mover(w, (k) => …, { v, col })` gives `open(k) close() snap(k)`. **A door**: `leaf(w, x, y, z, yaw, { pane, steel, use })`, an ordinary `N.Door` with a real pane.
- **Something to touch**: in `life.ts`, `add(point, 'Label', f, { id, r })` with `remarks(s, { june: ['first time', 'second time'], '*': ['anybody else'] })`. At most 90 characters, only that person could say it, never the plot.
- **A sound that belongs to a room**: `plan.hear('rack', 'hum', 0.5, [x, y, z])`. It is heard through doors, less through shut ones.

## 6. What waits for others

- `N.Door` with `use: true` (`kit/door.ts`): our doors ask for it already. As soon as it is there they open by hand, by leaning and for people on their way, and `doorUse` in `works/kit.ts` keeps still.
- `kit/hide.ts`: the hiding places have the fields it reads; until then one crouches on the spot.
- The loon with the hat on is put there by the hidden things (`play/finds/loon.ts`).

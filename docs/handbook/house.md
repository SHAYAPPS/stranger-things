# The Makis' house, and the kit for all rooms

Two things on one page. The first half is for whoever sets a scene at 114 Shoreline Road. The second half is for whoever builds a room: doors, hiding places,
paper, photographs, and what people have at home. Where this page and `places-inside.md` disagree about the house, doors or hiding places, this one is newer.

```ts
import { house, houseLife, playPiano } from '../levels/house';
const w = await s.level(() => house('wed'));
s.play(june);
houseLife(s); // the small things that can be touched. Optional
```

Look at it: `?try=house&v=tue&who=june&at=hall&with=wren` walks about in it, `?try=kitroom` is every piece of the kit in one room, `lab=house:sat&at=…&look=…` is a still.
`?try=piano&v=sat`, `?try=plates`, `?try=hideout` (something with a lamp comes for you, and for every hiding place in turn). For tests there is `?try=touch`: all days in one page,
`await __touch.open('sat', 'ray', 'june,toby')`, `.ids`, `.stand(id)`, `.go(id)`, `.view([x, y, z], [x, y, z], fov)`, `.play()`.

---

## 1. The plan

Metres. **+Z is the front** (porch, road, lake), −Z the back yard, +X is on your right when you look at the back wall. Rooms are 2.62 high, the upper floor lies at
`w.obj.U` = 2.86 and is 2.40 high, the ground outside is at −0.55.

```
  x  -5            -3.45  -1.75  -0.9      1.0   1.9   2.55      5
z    ┌──────[ 3.1 ]──────[back]──┬───────────────┬──────[3.25]──────┐ -4.2
     │  sink · radio · calendar  │  freezer       ▯ -3.3  WASHROOM   │
     │ stove    KITCHEN       ▯ -2.4   ┌─────┐    │  basin · towels   │
  [-1.75]   A  B            │          │  ▲  │    ├───▯──────────────┤ -1.7
     │     table  · C D     │ phone    │  ▲  │    │  SAUNA           [-0.95]
     │ fridge     jars      │          │stairs│   │  benches · stove  │
     ├─────────    arch    ─┤   HALL   │  ▲  │    ├──────────────────┤ -0.2 left, 0.4 right
     │ shelf  Ray's chair   │ pictures │  ▲  │    │  piano            │
  [1.8] couch   rug        arch        └─────┘    │  PIANO ROOM      [2.3]
     │      LIVING ROOM    1.45…3.15     clock    ▯ 3.1   rocker      │
     │ painting         tv  │ pegs · boots        │                   │
     └──────[ -2.9 ]────────┴──────[front]───────┴──────[3.4]────────┘  4.2
                 porch, 2.3 deep: swing left of the door, steps at x 0.6
```

Upstairs the walls stand on the walls below: the **children's room** over living room and kitchen (June z > 0, Toby z < 0, a line of masking tape at z 0), the
**landing** over the hall with Ray's chair at the front window, and **Ray and Linnea's bedroom** over the three small rooms on the right.

**For `wt/homes`: where the walls are.** The Whitlocks live in the same plan, mirrored or not. Numbers are the middle of a wall 0.16 thick, openings are `at (width)`.

| Wall                          | From, to                             | Openings                                                                         |
| ----------------------------- | ------------------------------------ | -------------------------------------------------------------------------------- |
| front, z 4.2                  | x −5 … 5                             | window −2.9 (2.1), **front door 0.6 (0.94)**, window 3.4 (1.2)                   |
| back, z −4.2                  | x −5 … 5                             | window −3.1 (1.1), **back door −1.45 (0.86)**, high window 3.25 (0.76, from 1.3) |
| left, x −5                    | z −4.2 … 4.2                         | window −1.75 (1.1), window 1.8 (1.2)                                             |
| right, x 5                    | z −4.2 … 4.2                         | slot −0.95 (0.5, from 1.45), window 2.3 (1.15)                                   |
| kitchen / living room, z −0.2 | x −5 … −0.9                          | arch −2.6 (1.7, 2.16 high)                                                       |
| kitchen / hall, x −0.9        | z −4.2 … −0.2                        | doorway −2.4 (0.92), no door leaf                                                |
| living room / hall, x −0.9    | z −0.2 … 4.2                         | arch 2.3 (1.7, 2.16 high)                                                        |
| hall / right side, x 1.9      | z −4.2 … 4.2                         | door −3.3 (0.88) to the washroom, door 3.1 (0.88) to the piano                   |
| washroom / sauna, z −1.7      | x 1.9 … 5                            | door 2.55 (0.72)                                                                 |
| sauna / piano room, z 0.4     | x 1.9 … 5                            | none                                                                             |
| stairs                        | x 1.0 … 1.9, from z 2.0 up to z −2.3 | 14 steps; the ninth creaks                                                       |
| upstairs, x −0.9              | z −4.2 … 4.2                         | doorway 0.2 (0.9), no door leaf: they fought over who closes it                  |
| upstairs, x 1.9               | z −4.2 … 4.2                         | door −3.3 (0.88) to the bedroom                                                  |

Windows upstairs: front x −2.4 (1.5), 0.6 (0.9), 3.4 (1.2); left z 0 (1.1); back x −3 (1.2), 3.4 (1.1). The numbers are constants too: `H U UH GY X Z` in
`src/levels/house/plan.ts`. `roomAt(x, y, z)` there says which room you stand in.

The counter by the back window has a steel basin 0.54 × 0.31 and 0.17 deep since this version (`N.cabinet(…, { sink })`, for everybody): what you put into a sink stands at 0.73, not at 0.9.

## 2. Which day it is

`house(v)`. A variant is a row in `DAYS` (`plan.ts`): light, clock, lamps, table, dishes and so on. Add a row for a new day; nothing else has to change.

| `v`                   | When                            | What is different                                                                                                                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `evening` `eve` `mon` | Mon 6:31 pm, night 726          | table laid for three with Fern's bag beside the stove, Channel 6 is on, June's slicker is on its peg                                                                                                                                                                                                                                                        |
| `night`               | Mon 3:12 am                     | only June's desk lamp. Pillow and blanket on the couch. A plate kept warm for Toby with a note. The TV wishes good night                                                                                                                                                                                                                                    |
| `day` `tue`           | Tue 8:05 am, 727                | a pasty on a plate in front of chair A, Wren's wet coat in the sink with one sleeve over the edge (it drips), the weatherman on Channel 6, her bed on June's floor, a fourth toothbrush, the blanket folded                                                                                                                                                 |
| `wed`                 | Wed 9:40 pm, 728                | lamps on, three places laid, the posters are up next to the tape gun, four casseroles from the neighbors                                                                                                                                                                                                                                                    |
| `home`                | Sat 10:40 am, 731               | everybody at the table, the posters are back in a stack by the back door, the bottles are gone, Toby's new drawing                                                                                                                                                                                                                                          |
| `sundown`             | Sat 6:47 pm, 731                | supper for three again, and this time they are all there; eight pies, nine dishes; the sauna is hot                                                                                                                                                                                                                                                         |
| `sat`                 | Sat 10:02 pm, 731               | the blue tablecloth is the lake, pasties and salt shakers are people; nine pies; the sauna is hot                                                                                                                                                                                                                                                           |
| `midnight`            | Sat night, 12:30 am             | the same table when everybody has gone; desk lamp and hall lamp                                                                                                                                                                                                                                                                                             |
| `dawn` `sun`          | Sun 7:05 am, 732                | mugs in front of the couch, the recorder shows the right time, four towels, the blueberries are open, her coat and boots have no dust on them, her shoes are gone from under the wardrobe, the lamp at her side of the bed is on                                                                                                                            |
| `week`                | Fri, Oct 31, 5:52 pm, after 732 | Halloween, and nobody is missing: five suppers on the table and a folding chair for the fifth, a fifth hook, towel and toothbrush, two lines with a W on the door frame, this year's school picture done over, a rota from the clinic for November, an ordinary calendar. The bed upstairs has been slept in. Nobody looks out of the front window any more |
| `title`               | the title screen                | only the outside                                                                                                                                                                                                                                                                                                                                            |
| `kit`                 |                                 | the showroom                                                                                                                                                                                                                                                                                                                                                |

`w.obj.day` is the row. June's "He still did it this morning" and the like in `houseLife` follow from it.

**What moves inside a scene**

| `w.obj`                                           | What you can do with it                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plates`                                          | `lay(i, kind?)`, `lay(i, null)` takes it away, `clear()`, `left`, `at(i)`. Seats 0–3 are chairs A–D, 4 the end by the stove, 5 the end by the back door. Kinds: `plate supper half toast kept`. When the four plates are gone `lay` puts down the lid of the pasty tin, a pie tin, a saucer, the frying pan |
| `chairB`                                          | `pull(k)`: 0 at the table, 1 pulled out for somebody. Its box goes away as soon as it moves                                                                                                                                                                                                                 |
| `stoveClock`, `hallClock`, `time(h, m)`           | `set(h, m)`: Ray turns the one on the stove back. `w.obj.time(6, 47)` sets both                                                                                                                                                                                                                             |
| `vcr`                                             | `set('7:05')`, or `set('')` and it flashes 12:00                                                                                                                                                                                                                                                            |
| `night(n)`                                        | Ray writes the number: fills the calendar up to night n                                                                                                                                                                                                                                                     |
| `tv`                                              | `show(id)` another programme, `show(null)` snow. On and off is `s.lights('tv', on)`                                                                                                                                                                                                                         |
| `radio`                                           | `set(on)`: its dial lights up                                                                                                                                                                                                                                                                               |
| `kettle`                                          | `set(true)`: the ring glows, after nine seconds it steams. With `houseLife` it also sings                                                                                                                                                                                                                   |
| `moth`                                            | on `week` only, with `houseLife`: Toby's wings (`N.mothwings`). `moth.open = 1` spreads them, `moth.off()` takes them off. `skip: ['moth']` and he comes without                                                                                                                                            |
| `tel`                                             | `lift(true)` takes the receiver off. It does so by itself while somebody next to it has `hold('phone')`                                                                                                                                                                                                     |
| `piano`                                           | `lid(k)`, `press(i, down)`, `up`, `midi`. `await playPiano(s)` is the whole thing, see below                                                                                                                                                                                                                |
| `wardrobe`                                        | `open(k)`: the doors in the bedroom                                                                                                                                                                                                                                                                         |
| `front back`, `doors`                             | `doors.front back piano wash sauna bed`. The four inner ones open by hand (`use`), the front and the back one are opened by the scene                                                                                                                                                                       |
| `at`                                              | points on things, for prompts and close looks: `at.calendar at.rota at.pegs at.bulbs at.map at.jar …` (`Object.keys(w.obj.at)`)                                                                                                                                                                             |
| `extraLamp`                                       | the street lamp without moths, on Saturday and Sunday only: `light p top yaw by follow`, see below                                                                                                                                                                                                          |
| `table family phone bulb switchP dresser moths U` | as before                                                                                                                                                                                                                                                                                                   |

**Light tags** for `s.lights(tag, on)`: `lamps` (kitchen, living room, hall), `uplamp`, `desk`, `nl` (night light), `wash`, `piano`, `sauna`, `bedlamp`, `bedlamp2`,
`bedroom`, `tv`, `porch`, `porchspill` (what the porch light throws into the hall), `street`, `extra`. Shades go dark with their lamp.

**The lamp without moths** stands where `play/finds/lamp.ts` says. From this house that is only ever Saturday, across the road and a little to the right (lit after dark, dark by day), and
Sunday morning, straight across, bent, dark, with one moth asleep on the glass. You see it from the porch, the front door and every window in front. Mark `extralamp`. Whatever `street` does, it
does nine tenths of a second later; `w.obj.extraLamp.follow = false` stops that. All the other lamps get their moths from `kit/glows.ts`. The porch has sixteen more, `w.obj.moths`: word got round.

## 3. Marks

`s.actor('ray', 'stove')`, `s.go(goal, 'landing', 1.3)`. They bring the way to face. All of them can be reached from the hall.

| Room                | Marks                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| hall                | `frontin hall stairs phone pegs freezer`                                                                        |
| living room         | `living sofa sofaA sofaB sofaC raychair tv`                                                                     |
| kitchen             | `dining stove sink coat backdoor calendar fridge`, seats `chairA chairB chairC chairD`, on `week` also `chairE` |
| piano room          | `pianodoor piano pianostool` (seat .5) `rocker`                                                                 |
| washroom, sauna     | `washdoor wash saunadoor sauna`, seats `benchA` (.48) `benchB` (.94)                                            |
| children's room (U) | `kids kidsmid junebed tobybed desk dress window guest`                                                          |
| landing (U)         | `landing lookout`                                                                                               |
| bedroom (U)         | `bedroomdoor bedroom uniform bedside bedL bedR`                                                                 |
| outside             | `porch porchgirl swing walk gate street backyard`                                                               |

Somebody who sits needs `an.mode = 'sit'` and the seat height; chairs are .47. The couch takes three.

## 4. What can be touched: `houseLife(s)`

Call it after `s.play`. It hangs up to forty small things on the rooms, each with something to say to **whoever is being played** (June, Toby, Ray, Wren, Dez) **on the day it is**.
They are `side` prompts: the hint moth and the test player ignore them, they step back while the scene wants something within reach, and they do not work through walls.

```ts
houseLife(s, { skip: ['calendar', 'tv'] }); // the scene has its own
houseLife(s, { only: ['piano', 'tapes'] });
```

- kitchen `calendar schedule drawings postcard jars heights bottles posters dishes basket kept radio kettle`
- living room `vcr tv couch lake` · hall `pegs boots bulbs freezer` · stairs `stairs`
- piano room `piano wedding pianolamp rocker` · washroom `towels brushes washlight` · `sauna`
- children's room `tapes map contest handles mybed guest frog lamps cards kidslight` · landing `lookout books`
- bedroom `bed wardrobe shirts ironing diploma wings book bedlamp bedlight`
- only on Monday, while June looks for Toby: `search-couch search-wash` · only on `week`: `chairE bag hook5`

**The door frame** between kitchen and hall (`heights`) is where June and Toby have been measured since 1978. After 1984 nobody did it for them: June writes with a marker, Toby measures himself every week.
On `sun` there is a new line in his blue pencil with a W, at Wren's height; on `week` a second one a hair above it. On `week` June says "Two lines. She _grew_.", and when Toby is there he says that it is only the
pencil. A scene that wants those words for itself skips `heights`. A camera for it stands in the kitchen: from `[-1.72, 1.52, -2.85]`, looking at `[-1, 1.42, -2.91]`.

One more thing happens by itself: whoever crosses the tape owes the other one a quarter, and it adds up.

To add one, put an `add('id', { at, label, look, say: { june: [first time, second time] }, f })` into `life.ts`. A person without a line does not get the prompt. Lines: at most 90
characters, only that person could say it, and it never explains the plot. A line may be a function `(s) => …`, asked when somebody looks, for the times when it matters who stands next to you.
On `week` the table `FRIDAY` at the top of the file replaces what people say on all the other days, thing by thing and person by person; an empty list means nothing to say.

`look` is a camera for something small: `{ yaw, size }` with the way the thing faces and how tall it is. Whoever looks is not in the way, and the thing sits above the words. `at`, `x`, `h`, `fov` and `d` correct it.

On Monday June names the three places her brother hides in: behind the couch, behind the sauna stove, under a bed. When she has looked at all of them she says what that means.

**The piano** `const r = await playPiano(s, { left, on })`: eight keys (1–8, click, tap, or stick and button), Linnea's pencilled numbers above them. `r.tune`, `r.middle`, `r.notes`. On
`whole` days there is a second row in Wren's ink. `left: true` when somebody stands next to the stool and plays the left hand. It is the bell ringer's waltz (`elias` in `core/songs/marrow.ts`): the
keys are G, G sharp, A, B, C, D, E, G, the first row is the first eight bars, and Linnea's sheet stops where whoever hummed it to her always fell asleep. Wren's ink is the first eight bars of the
middle, the right one. Key six is flat. The notes: `TUNE` and `MIDDLE` in `papers.ts`.

**The cassettes** play in order: loons, doors, the dam, quiet, rain, and Toby being quiet for nine seconds.

## 5. Papers in this house

Everything on paper is one texture, `makiPapers()` in `papers.ts` (2048 × 1280). To add something: `S.add('name', w, h, (g, w, h) => {…})`, then `S.pic(b, 'name', x, y, z, width)` on a
wall or `S.lie(b, 'name', x, y, z, width, yaw)` on a table (its lower edge points to +Z at yaw 0). There is room left for about a dozen small ones; if it overflows, the console says so.
The photographs are taken of the real actors when the house has opened: `family()` in `index.ts`. The newspaper is not on this sheet: `Day.date` says whose lies there, and `N.newspaper` brings it.
The calendar is the one everybody has (`kit/current.ts`), except that Ray crosses nothing off: he writes the number of the night into every square.

Facts that other places should agree with: the count is 1 on Thu, Oct 25, 1984, so Mon, Oct 20, 1986 is 726 and Sun, Oct 26 is 732 · Ray writes it in the morning · phone numbers on the
list (from `play/mini/exchange.ts`): police 0114, Heron 0152, clinic 0170, Dez 0136, Koski 0147, the radio lady 0162 · nine burnt-out bulbs · channel 14, June is _Needle_, Dez _Statistics_, Toby
_Frog Nine_ · the waltz was hummed by the man in room 9 · the encyclopedia ends at S · the gum in her coat: three sticks · Toby's list of street lamps on the wall over his bed: ten on every day
from Tuesday to Saturday, and on Sunday "10+1", underlined twice · the neighbors' plastic loon is called Duane.

## 6. What it costs

Ground floor, upper floor, the pictures on the stairs, the three rooms on the right, the front yard with the road and the back yard are parts of their own (`w.obj.rooms`: `down up stairs piano bath bed front back`), drawn only while the
camera could see them; the lamps of a room drop out of the pool with it. From upstairs the ground floor is drawn while a piece of the stairwell is in the picture.
A scene that puts the camera somewhere unusual need not do anything: `w.obj.see(camera)` looks every frame. The shadow of the porch lamp is drawn again only while somebody walks out there, the front door moves or you stand outside.

---

# The kit

`import * as N from '../kit/int'`. Everything stands on its origin, looks towards +Z, and takes `[x, y, z, yaw]` (with `w`, brings its own collision box) or a builder and `x, y, z, yaw`
(small things on `b`). New since the first season: everything below. What was there before has kept its name and its behaviour.

## Walls

`N.wall(…)` as before. The molding under the ceiling runs in one piece over doors and windows now. A wall between two rooms has it only on its first side: `crown: 'both'` gives it to the second one too,
`crown: false` to none. Two surfaces in one plane flicker, so what lies on something stands two millimeters above it.

## Doors

```ts
const d = new N.Door(w, 1.9, 0, -3.3, -PI / 2, { use: true, kind: 'wood' });
```

`use: true` makes it everybody's: Open and Close as a prompt, or just walk against it; people on their way open it and shut it behind them; the way-finder counts on it. Without `use` it is the
old door that only a scene moves.

| Option       |                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------- |
| `kind`       | `wood heavy metal glass screen sauna`: what it looks like at the edges and how it sounds |
| `pane: true` | with `glass`: a pane you can see through                                                 |
| `spring`     | shuts by itself                                                                          |
| `locked`     | rattles. `d.locked = false` when the story allows it                                     |
| `hold`       | how many seconds the Lamplighter needs for it (2)                                        |
| `dir`        | which way it swings. Left out on a `use` door, it swings away from whoever opens it      |

`d.hand(from)` is a hand on it, `d.rattle()`, `d.held` how long it has been holding. `d.onSnd = (open) => …` replaces its sound, `N.doorSound(kind, 'open' | 'shut' | 'rattle' | 'thump' | 'burst', p)` makes one
without a door, and hands over to `A.door` as soon as the sound desk has it. A door in the way of the Lamplighter costs it `hold` seconds and you hear every one of them. That is long enough to get into a wardrobe.

## Hiding places

```ts
w.hide(x, z, yaw, true, { kind: 'behind' }); // ground floor
N.hideout(w, 'under', [x, y, z, yaw]); // anywhere
N.hideout(w, 'in', [4, U, -3, -PI / 2], { box: wardrobe }); // its doors are pulled to; N.wardrobe(…, { gap: 0.27 }) parts the clothes
```

`under` puts your eyes on the floor: you see feet and light go past. `in` looks through the slit between two doors. `behind` looks over a back or an edge. The place is where you stand when you
come out; `yaw` is the way you look. `eye turn shift fov slit on r` change the view. A hide without a `kind` works as it always did. The prompt only shows while something hunts (`s.stealth`).
In the house: under both beds, in the wardrobe, behind the couch. Try it: `?try=hideout`.

## Light

`N.daylight(w)` after `w.build()`: the sun comes in through the panes, floors and ceilings stop costing shadows, and everything that stands still throws one shadow together instead of one for every material (`N.oneShadow(root)` does only that). It takes a third off the draw calls of a furnished room. What is shown or hidden later must be a group of its own: a single mesh that is switched off would leave its shadow behind. `N.tie(w, lamp, key)`: the shadow light goes out together with its lamp.
Shades follow their lamp.

## Paper and photographs

`const S = N.sheet('barber', 1024, 512, (S) => { S.add('prices', 200, 140, (g, w, h) => {…}) })`: many papers, one texture, one draw call. `S.pic S.lie S.card S.ratio S.redraw`. To write on them:
`ground` (paper with folds and lines), `hand` (kinds `pen pencil marker caps child`), `typed`, `print`, `stroke`, `crayon`, `tape`, `pin`, `ring` (from a cup), `box`, `view` (lake, hills, sun or moon).
Ready-made, for any table: `N.papers()` with `letter note envelope bill form list recipe card bulletin receipt postcard news map crayon1–3 seed coupon` (`news` is Monday's front page).

**The newspaper and the calendar** of the day, from `kit/current.ts`: `N.newspaper(b, 'wed', x, y, z, yaw, { w, flat })` lies on a table, folded once with the headline on top, or `flat`;
`N.wallcalendar(b, 'wed', x, y, z, yaw, width)` hangs on a wall on its nail, with everything that is over crossed off. One texture for each day. To write into its squares: `dayBox(n)` in `current.ts` gives
`[x, y, w, h]` of a day in shares of the page.

`N.photo(w, S, 'name', [{ id: 'june', x: 0.2, k: 0.8 }], { year: 1984 })` takes a picture of the actors themselves and develops it onto the sheet; `N.developed(S, 'name')` gives it back to show it large.
One person is drawn in each frame that is really shown, so a house full of photographs needs half a second. A test that does not draw sees gray fog in the frames: let it draw some thirty frames first.

## Things

|                   |                                                                                                                                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kitchen           | `kettle percolator toaster casserole pie jar mug bowl saltpepper dishrack bottle steam`                                                                                                                                                            |
| Living            | `radio telephone vcr piano metronome rocker plant blanket pillow freezer`                                                                                                                                                                          |
| Hall and wardrobe | `pegs` (hooks closer than 0.36 make the coats hang one behind the other, `turn`) `coat boots dress wardrobe basket towel snowshoes broom mothwing`; `mothwings(actor)` puts them on somebody, with two feelers: they open wider the faster he runs |
| Bath and sauna    | `toilet basin brushes(…, jar) washer saunastove bench bucket whisk`                                                                                                                                                                                |
| Children          | `tapedeck cassettes headphones alarm eggs rodmike stick`                                                                                                                                                                                           |
| Elsewhere         | `hurricane` (a lantern with a moving flame; `hang: true` for a hook) `foldchair binoculars ironing volumes`                                                                                                                                        |
| Changed           | `lamp` (shade follows), `stove(…, { bare, clock })`, `fridge(…, { bare })`, `tvset(…, { tex })` with `tube()` from `play/tv.ts`, `bed(…, { under, slept, turn, W })`, `rug(…, 'rag')`, `shelf` kind `'empty'`                                      |

`telephone`, `radio`, `piano`, `vcr`, `wardrobe`, `clock`, `steam`, `hurricane` and `ironing` give back something you can use. Every option has a comment where it is defined: `src/kit/home.ts`, `wear.ts`, `rest.ts`,
`door.ts`, `hide.ts`, `paper.ts`, `photo.ts`. Helpers for modelling (`P wood lacquer pt gloss ch blk fab cloth linen tin clear at small shade lit ball dial put`) come from `src/kit/base.ts`.
Cloth: `cloth()` has folds woven into it and is for what hangs (coats, towels, curtains), `linen()` is for what lies (a tablecloth, a pillow, a bedspread), `fab()` for what is stuffed. Wood: `lacquer()` is polished.

## Sounds that are asked for by name

`lid` (the piano, wood on felt). Everything else is made on the spot or was there before. Points for things that hum by themselves are in `w.obj.at`: `freezer kettle radio tv`; the sauna stove is at `[4.5, 0.6, 0.06]`.

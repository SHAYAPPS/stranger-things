# The loft, and the garage under it

The kids' own place, over the garage of Maki Towing at the west end of Main Street. One world with two floors: the garage at y 0, the loft at y 3.1 (`F` in `src/levels/loft/plan.ts`).
Files: `src/levels/loft.ts` (marks, film spots, what is on `w.obj`) and one file per subject in `src/levels/loft/`.

```ts
import { climb, fall, loft, loftLife } from '../levels/loft';
const w = await s.level(() => loft('mon'));
s.play(s.actor('june', 'start'));
const life = loftLife(s, { dog: moose, skip: ['tapes'] }); // everything that can be touched, minus what the scene needs for itself
```

Orientation: +z is east, the round window and Main Street. -z is the yard with the hatch. Whoever looks out of the window has +x (June, Dez, the hill) on the left and -x (sofa, Toby, the lake) on the right.

## Days

| `loft(day)` | When                    | What is different                                                                                                                                                                                                                                                                                         |
| ----------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mon`       | Monday, four o'clock    | A shaft of light through the round window: Linnea's dresser mirror, up on the old gas pole, gives the sun back for nine minutes a day (4:03 to 4:12). Hatch open, stove lit, truck in, June's and Dez's lamps on. Last domino missing.                                                                    |
| `tue`       | Tuesday afternoon, gray | No truck, its door half open, garage lamps on, stove out, casseroles on the desk. Posters in a stack, crosses on Dez's map, a bed made up with a flashlight beside it. Hatch shut.                                                                                                                        |
| `sat`       | Saturday morning        | Real sun. Truck in, hatch open. Drawings on the rug, Toby's own poster corrected in crayon.                                                                                                                                                                                                               |
| `week`      | the Friday after, dusk  | Six paper lanterns, the headlight on. A new domino line (132 pieces, the last nine still missing), the rest in a crate. The dress hangs there without its bag, with one moth on it. KITCHEN (L.) has gone down: they ran out of plates on Sunday. In the garage Saturday's paper hangs on the wall: HOME. |
| `night`     | any night, nobody there | Thin moon, street lamps from below, hatch shut.                                                                                                                                                                                                                                                           |

## Marks

Up: `start` and `ladder` (top of the ladder), `window`, `hatch`, `sofa1` `sofa2` `sofa3`, `armchair` (seats), `june` (her table), `dez` (his), `toby` (his corner, the first domino), `last` (the last domino, the bell), `bed`, `post` (measuring board), `map`, `shelf`, `cards`, `drawer`, `dress`, `jars`, `table` (cable drum by the sofa), `spy` (hole in the floor), `basket` (for the dog).
Four places to talk where nobody stands in front of anybody: `talk1` to `talk4`. To reach what beeps: `beep.watch` `beep.phone` `beep.radio` `beep.toy` `beep.smoke`.

Down: `garage` (inside the middle door), `street` (outside it), `foot` (of the ladder), `truck`, `bench`, `desk` (seat), `counter` (beside the desk, standing), `stove`, `pit`, `cooler`, `den` (the other office, behind the workbench, only on hands and knees), `bay` (where the truck stands, so only on `tue` and `night`).
`walk1` to `walk8` is somebody looking behind things, about a minute in this order. `walk2` and `walk3` only without the truck.

- Two numbers `[x, z]` always mean the loft. For a place in the garage write three, `[x, 0, z]`, or a mark.
- `s.walk(a, mark)` goes round the dominoes and ends on the mark. (Elsewhere the path finder steps over anything thin and stops up to 0.7 m short; `ways.ts` mends that for this level.) Sent to a seat, they stop in front of it; `sit(s, a, 'sofa1')` does the rest.
- To film: `s.shot({ ...w.obj.cams.room, dur: 8 })`. Up: `room eye back window top line first sofa last ladder`. Down: `below` (the ladder) `garage desk`. `top` is the whole line from above.

## On `w.obj`

| Name           | What it is                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ladder`       | `climb(actor, up, {v, cam})` a promise, `finish()`, `on = false` (somebody is holding on to it), `onClimb`                                                                           |
| `creaks`       | three boards with a chalk cross: `p`, `onCreak(i, p)`, `v` how loud                                                                                                                  |
| `domino`       | the line, see below                                                                                                                                                                  |
| `beeps`        | `watch phone radio toy smoke`, see below                                                                                                                                             |
| `below`        | somebody with a flashlight in the garage, see below                                                                                                                                  |
| `daylight`     | `set(k, seconds)`: 0 takes away the sun, the patch on the floor and the light in the air. On Monday the nine minutes can end when the scene wants                                    |
| `shelf`        | where found things go, see below                                                                                                                                                     |
| `door` `hatch` | `door.open(1.5)` is the middle door of the garage; `hatch.open(k)`, `.shut()`, `.snap(k)` with k from 0 to 1                                                                         |
| `attic`        | `lamps {head bulb june dez bed}` (`.on`; `bed` only on `tue`), `lanterns` (six hooks), `drawer.open(k)`, `basket {p nap}` (see Moose), `hum` (the jar)                               |
| `garage`       | `lamps {bench desk pit}`, `p` (places of `phone radio can stove keys frog calendar bench cooler photo prices jobs`), `frog.hop()`, `basin.run(on)` (the tap), `den`, `truck` or null |
| `window`       | the town outside, see below                                                                                                                                                          |
| `things`       | `spy.open(k)`, `crystal.set(u)`, `setTime('4:05')` for everything with red numbers                                                                                                   |

| `spike` | where the receipts are on Ray's desk, for whoever hides something among them |

Lamp tags for `s.lights`: `loft` (all lamps upstairs), `bed`, `lanterns`, `garage`, `stove`, `daylight`. Each floor is only lit by its own lamps; that follows the camera and needs no help.

The zones are called `garage` and `loft`; that is how the sound knows which of the two rooms it is (`sound.md`). The music for up here is the cue `loft`.

## Out of the window

Main Street, the hill, the lake, the church beside the yard and everything else out there is built from `src/levels/town/plan.ts`, so when a house or a lamp moves in town it moves here too. (The shops are a list of their own in `outside.ts`: `ROW`.) `w.obj.window`:

```ts
O.lamps; // where the light of the ten is. O.on(true, 0.35) lights them one after the other, O.lit
O.extra(true); // the one too many, without moths, where `play/finds/lamp.ts` says for this day. O.extra(true, 0.3) is a third of the way nearer
O.one; // where it is, or null. O.oneLit
O.caught(); // somebody has stared at it: a lit one goes out and is gone, a dark one comes on for half a second
O.mirror; // the mirror on the gas pole
```

It stands there by itself on `mon` (dark) and on `tue` (lit, in the afternoon). The ten have moths when they are lit. Whoever looks out counts: "Ten." "And one."
The pole with the mirror is in `pole.ts`. `gasPole(b)` builds the same one for the street, inside the frame of the garage.

## Up, down, under

```ts
await climb(s, true); // a goal for the player: up. climb(s, false) is down. The test player can do it too
void w.obj.ladder.climb(ray, true); // somebody else
```

Whoever is under 1.56 m can crawl under the workbench: in on the right-hand side, then left, to the other office. The prompt is there by itself; they crouch as long as they are under it. The test player does not find that way by itself, so never make it part of a goal.

## The dominoes

`LINE` in `plan.ts` is the way of the line as data; `lay(LINE)` answers where each of the 371 pieces stands. `w.obj.domino`:

```ts
D.setLast(true); // Toby puts his down. false: the gap is back. setMissing(n) leaves out the last n
const rang = await D.run((i, n, p) => {}, { from: 0, speed: 1 }); // 19 s. true: the bell rang. false: it stopped at the gap
D.front; // follows the fall, for a camera
D.wobble(i, 1); // it shivers and stands. D.near(point).i is the piece next to a point
D.reset();
```

- Nobody can knock it over by walking. Whoever pushes against it makes it shiver, and `D.onTouch(i, p)` is called: a good moment for "Nobody move it."
- There are two ways across: the bridge in the middle and the crate that is a tunnel, east of the lamp.
- To see all of it fall: `const rang = await fall(s, { onStep })`. The camera rides along from the first piece to the bell, through this room and nobody's head, and whoever skips it gets all of it lying down. `D.ride()` is that camera by itself.
- With a finger that pushes: `dominoRun(s, w.obj.domino, { who: 'june' })` from the hands-on games. The line has everything that game asks for (`pts run tall lean wobble finish ride`).
- A line somewhere else: `new Domino(w, { line, missing: 0, y, ghost: true })`.

## What beeps

Each of `w.obj.beeps` has `name` (what somebody calls it who does not know the word), `p`, `stand` (a mark) and `blink(on)`, its little light. They make no sound themselves. `beeper(s, { at: w.obj.beeps.watch, sound: 'watch' })` and `hush(...)` from the hands-on games do the rest.
Every one is a small journey past the dominoes: watch on Dez's table, telephone on the post, clock radio on June's table, toy on the first board in Toby's corner, smoke alarm on the roof over the sofa.

## Somebody below

```ts
const gil = s.actor('gil', 'walk1');
w.obj.below.follow(gil); // a flashlight in his hand that wanders by itself. null takes it away
w.obj.below.aim = V(-0.36, 3.1, -2.6); // or he points it somewhere
```

There are real gaps between the boards, so the light comes through. `below.up` (0 to 1) is how much of it is on the ceiling just now: the moment to hold still. The hole at mark `spy` shows most of the garage.

## The shelf

`w.obj.shelf.putFinds(ids)` fills it, without a list from `season.found`; the level does that when it opens, a scene does it again after `keep(...)`. Until something is found its place holds the junk that was there before.
Places: 36 belongings on three boards on each side of the window, in the order of `FINDS`; 12 tapes in the rack on June's table; 24 cards pegged to the string beside Dez; one loon on the sill, and a chalk line for each; a little flashlight bulb pressed into Dez's map for each wrong lamp; notes on the slope below the dogs. `.at(id)` is where a thing stands, `.n` how many of each kind.

## Moose

Put him on the mark `basket`, sitting (`moose.sitT = 1`), and after five seconds he lies down and is asleep, all by himself: he breathes, and now and then his paws run somewhere. A path, `follow`, a bark or `sitT = 0` wakes him. `w.obj.attic.basket.nap`: `now()` is asleep at once (for a scene that opens on him), `wake()`, and `on = false` for a dog who has to sit up and listen.

## What can be touched

`loftLife(s, { skip, dog })` answers `{ toys, used, off(toy?), touch(toy) }`. `touch('drawer')` plays one from a scene. The prompts are called `loft.<toy>`. Who is being played changes what is said, and most things have a second line. None of it matters to the story.

Up: `rules` (there is room for a tenth) `board` `drawer` `can` `jar` `crystal` `tapes` `dominoes` `dress` `maps` `window` (binoculars, counting lamps) `spy` `lamp` `bulb` `armchair` `telephone` `moose` (only with a `dog`) `shelf` and `cards` (only when some have been found).
Down: `can2` `phone` `radio` `calendar` `keys` `photo` `basin` `cooler` `frog` `periscope`, and `stove` and `horn` on the days there are any.
The tapes: `playTape(s)` from `loft/toys.ts` asks which one, `playTape(s, n)` plays number n of `TAPE`. While Toby is away the blank one stays on: he is on it.
Flags: `loft.rule` 0, 1 or 2 (the tenth rule, chosen once, on the trapdoor ever after), `loft.pasty` (Wren ate half of Toby's emergency pasty on Tuesday; he finds it on Saturday).

## What is written up here

Do not contradict these. The mirror of the dresser is out: June and Dez put it into the ring of the old gas sign, Ray held the ladder and did not ask. The card between the empty arms says "Mirror is out. It comes in at 4." The line has 371 pieces, the last one included. June's rules: 3. No grown ups. 3a. Mom can. 5. Toby gets ONE vote. 8. NOBODY MOVE IT. The board: Toby 1.265, June 1.50, in Linnea's hand until September 1984, then in June's. The shoe box: White, 7 1/2.
June still needs for _Sounds of Home_ on Monday: Moose awake, the shore (3), Dez thinking, the lamps coming on, and a tenth she has not thought of. By `week` only the tenth is open (`WANTED` in `paper.ts`, `CROSSED` in `attic.ts`).
Nobody mentions the dress. In `week` one line may.
Linnea's hand is in more places than anybody points at: every label on the jars of screws ("Ray's mystery parts"), the note over the basin ("Hands, Ray. L."), the photograph ("She runs! May 77"), the board on the post ("If we ever move, this comes too."), the old calendar page. And one key tag says "L., house.": whoever is played stops there, each in their own words. Wren says nothing at the photograph and nothing at the calendar, on purpose.
The board with the day's jobs, in the garage: two boats and a ditch on Monday, and "Kids 5:30". On Tuesday it is wiped and says only "Toby". On Saturday there is a check mark behind it. In `week`: lanterns, pie, plates (more).

## To add something

- A thing: into the file of its corner, inside `b.push().t(0, F, 0)`. Things on the roof boards go through `onSlope(b, side, x, z, draw)`, which adds `F` itself, so call it outside that push.
- Something written: a new entry in `P` in `paper.ts` (size, a function that draws), then `stick(b, 'name', x, y, z, width, turn)`. `hand(g, 'june', text, x, y, size)` writes in the hand of `june toby dez ray mom wren`. Everything shares one picture.
- For one day only: `days.ts`.
- Something to touch: a `toy(...)` in `life.ts` and its name in `Toy`.
- Only big things throw shadows (`casters` in `loft.ts`).

## Try it

`?try=loft&day=sat&who=toby&at=garage` to walk about, `&finds=60` with a full shelf. For the machine: `loft-ways` (ladder, crawling, boards), `loft-line` (`&whole` for the fall alone), `loft-beeps`, `loft-shelf`, `loft-below`, `loft-tapes`, `loft-touch&day=&who=&only=`, `loft-check` (every mark and every prompt on every day).

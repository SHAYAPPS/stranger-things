# The Blue Heron, Sound Barn, Kivela's Hardware, Peltier & Son

Four shops on Main Street that you can walk into. Each has a file `src/levels/shops/<file>.ts` (the room) and one in `src/levels/shops/a/<file>-life.ts` (what people can do in it).

| Shop                  | `<id>`      | file           | who works there                             | lot (world x)     |
| --------------------- | ----------- | -------------- | ------------------------------------------- | ----------------- |
| The Blue Heron, diner | `heron`     | `heron.ts`     | Fern                                        | -34.4, north side |
| Sound Barn, records   | `soundbarn` | `soundbarn.ts` | Corinne                                     | -35.4, south side |
| Kivela's Hardware     | `hardware`  | `hardware.ts`  | Arvo and his mother, Mrs. Kivela (`kivela`) | -44.6, north side |
| Peltier & Son, clocks | `peltier`   | `peltier.ts`   | Armand Peltier                              | -24.2, north side |

## Using them in a scene

```ts
import { heronLife } from '../levels/shops/heron'; // soundbarnLife, hardwareLife, peltierLife
await s.level(() => town('day'));
heronLife(s, 'wed'); // 'mon' | 'wed' | 'sat': dresses the shop for that day and adds everything you can touch
heronLife(s, 'wed', { skip: ['heron.photo'] }); // the scene does this one itself
const heron = s.w.obj.heron as Shop,
  o = heron.obj as HeronObj; // HeronObj, BarnObj, HardwareObj, PeltierObj say what is in there
s.bg(s.shot({ from: o.shots.fern[0], look: o.shots.fern[1], fov: 46, dur: 8 }));
```

- `<id>Life` can be called for all four at the start of a town scene; call it once for each level. Without it the shop is there, but nothing in it answers.
- Before that, a shop is already dressed for the day of the town (`town('dusk', 'wed')`): Tuesday to Friday like Wednesday, Saturday, Sunday and the week after like Saturday. Newspaper and calendars show the exact day, the clocks on the walls the hour of the town. `o.dress('sat')` changes only the looks.
- **Lines in the shops never get in the way of the story.** They are said with rank 1 (`tell`), the ones nobody has asked for with rank 0.
- **People come before things.** While somebody at a counter has something new to say and you look at them, every prompt of the shop waits. Afterwards the tapes in front of them are only tapes again (`polite`).
- A thing with a prompt has the id `<shop>.<thing>`. `s.w.unuse('heron.juke')` takes it away later on.
- Coordinates: `heron.at(x, y, z)` turns shop coordinates into world coordinates. In the shop +Z is the street, x 0 the middle of the front, y 0 the floor.

Look at one alone. `at` is x, z, yaw in shop coordinates:

```
?try=heron | barn | hardware | clocks   &day=mon|wed|sat   &v=night   &who=dez   &solo=1   &alone=1   &at=-1,-5,3.1
```

`node tests/try.mjs clocks "" "day=sat"` lets the test player use every single thing in there, once each.

## The same in all four

- `o.dress(day)`. `o.lamps.<group>` are the lights; `s.w.setLights('<id>', false)` puts all of them out. `o.till.ring(say?)`, `o.till.shut()`.
- `o.posters.window` and `o.posters.inside`: `{ p, yaw }`, where a sheet of paper of 0.5 by 0.67 can hang. The first is read from the street, the second from inside.
- `o.seats[i]` belongs to the mark `<id>.seat<i + 1>`. **These marks are where the feet are**, at floor or foot rail height. Somebody who sits there: `s.actor('fern', 'heron.seat2')` and `an.mode = 'sit'`.
- `o.shots.<name>` is `[from, look]`: camera places that have been looked at, with people on the marks. Good with fov 40 to 58.
- Marks: `counter` (whoever works there), `till` (the customer), `a` `b` `c` (customers), `work` (the second job), `window` (outside), `door`, `in`.

## The Blue Heron

A counter with eight stools that turn, five booths, two round tables, a kitchen behind a hatch. Everybody in town has a mug on a hook.

**More marks**: `pack` (Fern packs pasties, behind the counter), `hatch`, `kitchen`, `stove`, `photo` (in front of the photograph). `seat1` to `seat8` stools from left to right, `seat9` to `seat28` booths, `seat29` to `seat36` round tables.
`a` is the pie case, `b` the jukebox, `c` the telephone, `work` the coffee machine. **Shots**: `counter fern pack booth room kitchen`.

| Prompt                                              | What it is                                                                                                        |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `heron.sit`                                         | any free seat. Look about, turn, reach what is in front of you; walking gets you up                               |
| `heron.juke`                                        | the jukebox: pages to turn, a letter and a number. Songs come from `SONGS`; the list is `ROWS` in `heron-life.ts` |
| `heron.mugs` `heron.photo`                          | Linnea's mug, unused for two years. The counter in Old Marrow, 1950, with a gap where somebody stood              |
| `heron.napkin`                                      | "Last One on the Pier" in its first version, by booth two                                                         |
| `heron.burn` `heron.cork` `heron.crib` `heron.pies` | the cigarette burn and its plate, the notices, a card game that never ends, the pie of the day                    |
| `heron.phone`                                       | the wall telephone, own number 555-0192. With numbers listed in `src/play/phone.ts` you can really call           |
| `heron.flap`                                        | lift it and you may go behind the counter; there are four more things there: `.bell .wheel .tap .till`            |
| `heron.gum` `heron.switch`                          | gumballs (always green), the lights                                                                               |

**For scenes**: `o.pack.show(n)` puts n pasties on the paper, `o.pack.bag('open' | 'shut' | 'none')`; `o.juke.play('pie')`, `.stop()`, `.thump()`; `o.pies.show(['apple'])`; `o.stools.spin(i)`; `o.bell.ring()`, `o.wheel.spin()`, `o.tap.run(true)`, `o.flap.set(true)`.
**Days**: Monday blueberry, Wednesday only apple, Saturday all five; the front page, the calendar, notes on the register, a hat or a scarf for the wooden heron at the door.

## Sound Barn

Twenty bins, tapes in a locked case, a listening booth, three kinds of blank tape on the counter, a guitar nobody can afford.

**More marks**: `booth` (at its door), `shame` (by the shelf under the cloth). `seat1` is in the booth, `seat2` and `seat3` the couch. **Shots**: `counter corinne bins booth outOfBooth room`.

| Prompt                                                                               | What it is                                                                                                                                                                                |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `soundbarn.booth`                                                                    | sit down, headphones on, door shut: the world is gone. `soundbarn.choose` in there plays anything in `SONGS`; the words appear while they are sung                                        |
| `soundbarn.bins`                                                                     | twenty different bins; the sleeves in them are `RECORDS` in `a/records.ts`                                                                                                                |
| `soundbarn.blanks`                                                                   | Wexler C-60 $1.79, Wexler C-90 $2.49, Halcyon Chrome $3. June knows it by heart                                                                                                           |
| `soundbarn.flyer` `soundbarn.local`                                                  | the contest; the box of local tapes (Toby's red one; one without a name)                                                                                                                  |
| `soundbarn.guitar` `.key` `.cow` `.deck` `.demo` `.shame` `.rules` `.till` `.switch` | the guitar gets dearer each time you ask; a key that is not the key; a cow with headphones; the needle at the end of a record; a keyboard; records Corinne keeps under a cloth; the rules |

**For scenes**: `o.booth.shut(true)`, `.play('dial')`, `.stop()`, `.line()`; `o.blanks.take(1)` gives you the C-90 as a mesh, `o.blanks.sold(0, true)`; `o.deck.lift(true)`; `o.vu.l`, `o.vu.r` needles from 0 to 1; `o.crate.take()`.
**Days**: another card in the window; on Wednesday all sixties are sold; on Saturday Toby's tape is, too.

## Kivela's Hardware

A wall of drawers with an example screwed to the front of each, a ladder on a rail, a wall of light bulbs, a stove with a checkerboard, a pumpkin under a blanket.

**More marks**: `paint` (the shaker), `bench` and `bench2` (outside, in front of the window). `seat1` is Mrs. Kivela's chair, `seat2` and `seat3` stand at the checkerboard. `a` is next to the pumpkin, `b` the drawers, `work` the key machine.
**Shots**: `counter arvo drawers pumpkin bulbs stove room`.

| Prompt                                                                                  | What it is                                                                                                                                                                             |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hardware.drawers`                                                                      | one prompt for the whole wall: it sits on the drawer in front of you. The contents are `DRAWERS` in `a/hardware-art.ts`                                                                |
| `hardware.stuck`                                                                        | "Stuck. Will fix. '79"                                                                                                                                                                 |
| `hardware.ladder`                                                                       | ride it along the wall (left and right). The record is 2.9 seconds, A. K., 1961                                                                                                        |
| `hardware.bulbs`                                                                        | every bulb in the shop, one after the other                                                                                                                                            |
| `hardware.pumpkin`                                                                      | what is under the blanket; not on Saturday                                                                                                                                             |
| `hardware.cat`                                                                          | Herring, the barber's cat, on the scales on Monday. Later in the week only what she weighed                                                                                            |
| `hardware.bell .keys .shaker .tin .chips .pail .board .order .photo .sit .till .switch` | the bell, the key machine, the paint shaker, things people forgot, twenty-one colors, the pail, a move in a game that Arvo plays against himself, an order slip, a photograph, a chair |

**For scenes**: `o.clear.take()` one of Ray's clear sixty-watt bulbs; `o.wire.take()`; `o.burner.p`, `o.drawers.at`, `o.drawers.open(i)`, `o.burner.take()` for the lamp burner; `o.pumpkin.lift(true)`, `.show(false)`, `.size(1.05)`; `o.pumpkins.show(n)` and `.one()`; `o.bulbs.set(true)`; `o.bell.ring()`.
**Days**: pumpkins sell (80, 58, 30), the number of days until deer season goes down, the big one grows and is gone on Saturday.

## Peltier & Son

Ninety-four clocks, all of them right but one. When you come in it is twenty seconds to the hour. They tick all together once in twelve seconds and strike one after the other; the one in the corner comes last, an hour behind. The son's stool is empty.

**More marks**: `ladder`, `luc` (at the son's bench). `seat1` and `seat2` chairs for customers, `seat3` Armand's stool. `a` is in front of the works of the depot clock, `b` the clock in the corner that is an hour slow, `c` the cuckoos, `work` the long clocks.
**Shots**: `counter armand long corner cuckoos benches apron room`.

| Prompt                                                                           | What it is                                                                                                                                   |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `peltier.ladder`                                                                 | climb up (W, S) and start the clock on the top shelf. `climb(s, { push })` does the same inside a scene and says whether it was done         |
| `peltier.phone`                                                                  | rings when it has been quiet for a while: people call for the time. `theTime(s)` is that moment by itself                                    |
| `peltier.drawer` `peltier.glass`                                                 | watches nobody came back for, each with a tag; his magnifying glass                                                                          |
| `peltier.apron` `.stool` `.forluc` `.lamp`                                       | the son's things                                                                                                                             |
| `peltier.letter`                                                                 | Wednesday and Saturday: an envelope with a green Wisconsin stamp under the big glass                                                         |
| `peltier.four` `peltier.list`                                                    | Saturday: four watches that don't agree, and his list for Sunday                                                                             |
| `peltier.cuckoos .owl .wait .works .photo .dont .ledger .till .cat .sit .switch` | a chain to pull, an owl whose eyes move, the clock that is wrong, the works, a photograph, the rules, the book, Herring (Wednesday), a chair |

**For scenes**: `o.set(12, 0)`, `o.strike(3)` (returns how many seconds it takes), `o.back(6)` (Sunday: every hand goes back an hour, only the wrong one stays), `o.time`, `o.beat()`; `o.top.run(true)`; `o.letter.show(false)`; `o.four.take()`; `o.home(true)` (the son is back: lamp on, apron gone, work on his bench).
`s.w.obj.greenBay = true` before `peltierLife` keeps the letter away.
**Flags** (`src/play/state.ts`): `peltier.top` the day on which somebody started the clock, `peltier.time` how the player answered the telephone, `peltier.letter` and `peltier.four` are set by his side story.
**Sound**: the shop makes its own ticking (`a/ticking.ts`). The zone asks for the place `booth`, a small dry room with nothing in it, on purpose: `clocks` (also under the name `peltier`) would tick, strike and cuckoo on its own on top of ninety-four that keep time.

## Adding something

The toolbox is `a/parts.ts`. In the room (`heron.ts` and so on), everything with the same paint becomes one mesh:

```ts
b.use(M.wood(), '#7a5230'); // M: paint gloss dull chrome brass vinyl wood cloth laminate glass
b.box(1.2, 0.98, -7.1, 0.2, 0.05, 0.1); // the box stands on y = 0.98
art.pic(b, 'burnplate', 0, 0, 0.01, 0.12); // a picture from the shop's atlas, 0.12 wide, facing +Z
const lid = part(S, 1.2, 1.03, -7.1); // something that moves: a group of its own. part() only after the shop has been built
```

Everything with words on it is a cell of one picture for the whole shop, in `a/<shop>-art.ts`: `name: [width, height, (g, w, h) => { ... }]`. `card(['#Big', 'line', '-small'])` paints a card written by hand. `art.again('pie', painter)` repaints one cell.
Names, prices and numbers come from `names.md`; front pages and calendars from `src/kit/current.ts`.

In the life file:

```ts
s.side(
  o.burn,
  'Read the little plate',
  async () => {
    await peek(s, { from: o.burn.clone().add(V(0, 0.5, 0.3)), look: o.burn }, () =>
      // the camera goes there; walking ends it
      remark(s, { june: [['june', '...']], toby: [['toby', '...']], '*': [] }),
    ); // whoever is playing says something, once
  },
  { again: true, r: 1, id: 'heron.burn' },
);
```

- `nearest(s, S, points, label, f, { id })` is one prompt for many things of a kind. `overBar` helps things that stand behind stools.
- `sitDown(s, seat)`, `telephone(s, {...}, instead)`, `blurt` (somebody says something when it is quiet), `whileIn(w, S, () => stop)` (a sound only while the player is in there), `bed(key, seconds, f)` (a loop worked out once, sample by sample).
- `corkboard(seed, notes)` paints a board with everything people have pinned to it. `rod(b, …)` is `b.cyl` with both ends, for things that lie or hang: `b.cyl` leaves out the end that stands on the floor.
- `photograph(w, S)` in `a/photo.ts` takes a picture of the finished room and puts it behind the shop window: that is what people see from across the street. Any shop made with `shell` can call it last.

## What it costs, and what can go wrong

- Inside, at most 90 draw calls and 120 thousand triangles for a shop. In the street a shop is its front and one card.
- A new picture belongs in the atlas, not in a `paint()` of its own: each one is another draw call and another texture.
- The atlas is painted once and kept while levels come and go. Whatever changes from day to day has to be painted again in `dress`.
- `vc: false` in `shell.ts` (door sign, window card) must stay: without it the materials share a program with a mesh that has no colors, and turn black.
- The way in has to stay free: somebody who stands on `till` leaves room for one person to pass.

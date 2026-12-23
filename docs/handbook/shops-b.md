# Second Reel, The Hobby Horse, Toivo's, the Quarter Moon

Four shops on Main Street that you can walk into: videos, toys, haircuts, a room full of machines. Each is a folder: `index.ts` is the room, `life.ts` what people can do in it.

| Shop                          | `<id>`   | folder                     | who works there                 | lot (world x)    |
| ----------------------------- | -------- | -------------------------- | ------------------------------- | ---------------- |
| Second Reel, video rental     | `reel`   | `src/levels/shops/reel/`   | Tina Pelto, 31, alone           | 3.4, south side  |
| The Hobby Horse, toys, models | `hobby`  | `src/levels/shops/hobby/`  | Onni, who tests everything      | 12.6, south side |
| Toivo's, barber               | `barber` | `src/levels/shops/barber/` | Toivo Rautio                    | -5.4, south side |
| The Quarter Moon, arcade      | `arcade` | `src/levels/shops/arcade/` | Curtis, in a booth with a glass | 34, north side   |

## Using them in a scene

```ts
import { reelLife } from '../levels/shops/reel'; // hobbyLife, barberLife, arcadeLife
await s.level(() => town('dusk', 'wed'));
reelLife(s, 'wed'); // any day of the town. Dresses the shop and adds everything you can touch
reelLife(s, 'wed', { skip: ['shelf.true', 'tape'] }); // the scene does these itself
const reel = s.w.obj.reel as Shop,
  X = reel.obj as unknown as ReelObj; // ReelObj, HobbyObj, BarberObj, ArcadeObj say what is in there
s.bg(s.shot({ from: X.shots.tina[0], look: X.shots.tina[1], fov: 40, dur: 8 }));
```

- `<id>Life` returns `{ off() }`, which takes everything away again. Without it the shop is there and looks right, but nothing in it answers. It never sets a goal and never holds up a scene.
- **Days**: Monday is `mon`; Tuesday to Friday look like `wed`; Saturday, Sunday and the week after look like `sat`. The town dresses every shop for its own day when it is built. `X.dress('sat')` changes only the looks.
- **Lines** are said with rank 1 and each of them once in a scene. June, Toby, Dez, Vic and Wren have their own, everybody else says the one under `any`.
- **People come before things**: while whoever works there has something new to say to you and you look at them, the prompts wait.
- A prompt has the id `<shop>.<name>`; `skip` takes the name without the shop. Which prompt you get depends on where you look.
- Coordinates: `reel.at(x, y, z)` turns shop coordinates into world coordinates, `reel.yaw(0)` looks out into the street. +Z is the street, x 0 the middle of the front, y 0 the floor.

Look at one alone, with whoever works there (somebody stands in until they have a file of their own):

```
?try=reel | hobby | barber | quartermoon   &day=mon|wed|sat   &v=night   &who=dez   &alone=1   &pelto=2   &at=x,z,yaw
```

`node tests/try.mjs shopsb "" "id=reel"` lets the test player use every single thing in there, twice, on all three days.

## The same in all four

- Marks: `counter` (whoever works there), `till` (the customer), `a` `b` `c` (customers looking at something), `work` (the second job), `door` (outside), `in`, `window` (outside, looking in). `seat1` and so on lie on the floor under the chair: `sit(s, actor, 'barber.seat1')` from `src/story/kit.ts` puts somebody on it.
- `X.shots.<name>` is `[from, look]`, good with fov 36 to 58. `X.poster` is the MISSING poster, hidden until a scene sets `X.poster.visible = true`; `X.posterAt` is where a hand puts it.
- `X.till.ring()`, `.shut()`. All light: `s.w.setLights('<id>', false)`.

## Second Reel

Sixty-three films, every one invented, with a painted box, a line, a year, a running time and two sentences on the back. Each stands once with its face to you, on ten shelves with a name each. Behind the bead curtain there are only the films in Finnish.

**More marks**: `popcorn`, `suomi` (behind the beads), `seat1` to `seat3` by the window, `ladder` and `out` in front of the shop. **Shots**: `room counter tina customer wall middle popcorn chairs window`.

| Prompt                      | What it is                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `reel.shelf.<shelf>`        | take boxes from the shelf, turn them over, put them back. Shelves: `kiss leave far bed space car loud true rain suomi` |
| `reel.snail`                | the rewinder is a snail. It eats a tape and hums                                                                       |
| `reel.popcorn`, `reel.tag`  | her father's machine, on loan; the tag nobody has filled in. Not on Wednesday (the machine)                            |
| `reel.cards` `reel.returns` | the box of members, the list by the slot. One film in the basket is due back in 1951                                   |
| `reel.photo`                | Monday turned to the wall, Wednesday gone, Saturday hung up                                                            |
| `reel.tape`                 | what runs on the set: her trailer reel, then the fish. Not on Wednesday                                                |
| `reel.foot`                 | it was a shoe shop until June. The thing that measures feet is still there                                             |

**Three things to find**: a box without a label on the shelf `true` ("26 Oct 84"; once found, the set offers to play it: a porch light at night, and no moths. Flag `reel.blank`); "Sauna palaa" behind the beads; the film from 1951 in the returns.
**For scenes**: `X.prop(true)` the film can (`X.can`, half of Old Marrow, 1951) holds the street door; `X.photo('wall' | 'away' | 'up')`; `X.ladder(true)`, `X.chair(true)`; `X.drop()` a tape falls through the slot; `X.tv.show('reel' | 'fish' | 'reel.blank' | null)`; `X.snail.go()`; `X.popcorn.pop()`.
**Days**: Monday two for one; Wednesday no late fees "till Toby Maki is home", only the fish on the set; Saturday the late fees are back. When she and her father have made up (`fav('pelto') >= 2`) the tag has a last line.

## The Hobby Horse

A train runs round the shop under the ceiling, through a hill. On the table stands Main Street, one to fifty-two, with ten lamps, each with its own moth on a wire, and one that is on.

**More marks**: `train` (at the lever), `bend` (in front of the model street), `throw`. (`hobby.step`, where Arlo sits, is the crate outside: it belongs to the street.) **Shots**: `room counter onni customer bench table wall ships window street`.

| Prompt                                                   | What it is                                                                                                      |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `hobby.lever`                                            | the train: off, slow, faster, as far as it goes (then the last car thinks otherwise)                            |
| `hobby.street`                                           | put your eye at the end of the model street. The lamp without a moth stands where `src/play/finds/lamp.ts` says |
| `hobby.ships` `hobby.book` `hobby.drawers`               | kits of ships that sank in the lake; his book of tests; twenty drawers                                          |
| `hobby.glider`                                           | throw one, once. It stays where it lands, for the rest of the season (flag `hobby.gliders`)                     |
| `hobby.goose` `hobby.frog` `hobby.marbles` `hobby.horse` | a box with a goose in it, a frog, eight jars, the old horse in the window                                       |
| `hobby.walkie`                                           | there were three. What you say comes out of the one on his bench                                                |
| `hobby.faces`                                            | masks for Halloween, tried on in a mirror. Not on Saturday                                                      |

**For scenes**: `X.cards[0..2]` where three hockey cards lie on the mat, turned by `X.cardsYaw`; `X.kits(n)` lantern kits left on their table; `X.train.set(0..3, true)`, `.whistle()`; `X.keep.visible` the note on the red step by the lever, where Toby always stands; `X.street.lamp`, `.boy`.
**Days**: Wednesday the train crawls, two lantern kits are left and a note keeps Toby's red step by the lever free; Saturday the lamps on the model street are lit, and a boy and a dog are on it.

## Toivo's

Two chairs that go up and down, and a mirror on each side: what you see in them is really drawn, three or four rooms deep, with you in it. Hair of three colors on the floor. The pole outside turns.

**More marks**: `work` and `work2` (behind the chairs), `chair1` `chair2` (in them), `seat1` to `seat4` along the wall, `fish`, `cat`. **Shots**: `room toivo chair mirror seats back desk window`.

| Prompt                                                                         | What it is                                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `barber.chair`                                                                 | sit down: pump, turn, look at how many of you there are                                                                                          |
| `barber.fish`                                                                  | the page about the fish. It grows each time you have read it, and so does the fish (flag `barber.fish`)                                          |
| `barber.radio`                                                                 | the county final of 1958, always the same game. On Wednesday it asks everybody to look in their sheds                                            |
| `barber.firsts`                                                                | the first curl of everybody he has cut, in envelopes. The last one says "Next."                                                                  |
| `barber.mugs`                                                                  | shaving mugs with names. Four of them are clean: they belong to people who did not come back                                                     |
| `barber.team` `barber.calendar` `barber.checkers` `barber.board` `barber.comb` | the nine of 1958, October, a game Koski has been thinking about since August, the board for small customers, a comb out of the blue water (once) |

**For scenes**: `X.chairs[0].pump()`, `.sink()`, `.to(yaw)`, `.top` (hang something on it); `X.plank(true)` the board lies across the second chair; `X.move(true)` Koski has moved; `X.hair('about' | 'heap' | null)`; `X.towels(true)`; `X.hanger` a wire hanger; `X.cat.window`, `X.cat.chair()` where Herring lies.
**Days**: Wednesday a heap of hair nobody has swept, towels and a thermos for those who have been out; Saturday Koski has moved, and the board has a new "86" on it.

**The mirrors** (`barber/glass.ts`) draw the room again, so they cost something: with a new thing in the shop that people should see in them, call `X.mirrors.show(object)`. Actors are found by themselves. Small things (under a quarter of a meter) are left out on purpose.

## The Quarter Moon

Eight machines, a carpet that was a mistake, Curtis behind glass. **`w.obj.arc` (`cabs`, `breaker`) and the marks `arcdoor arcin arcmid arcback` belong to episode six: do not move them**, and keep the middle (|x| under 1.6) free.

**More marks**: `cab1` to `cab8` in front of the machines, `pinball`, `moon`, `snack`, `rules`, `phone`, `seat1`. `counter` is in the booth, `work` behind the prizes, `c` at the claw. **Shots**: `room booth curtis prizes names moon snacks left right claw pinball back`.

| Prompt                                                          | What it is                                                                                                                                                                                                       |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `arcade.<machine>`                                              | "Play …" for everything that is in `CABINETS` (`src/play/arcade`): `mothrun loonlake nightmail sawmill rustbelt`; "Watch …" and "Try …" for the other three                                                      |
| `arcade.claw`                                                   | Helping Hand, which has never paid out and never will. Among the toys lies the key to the machine itself, and in the end the hand gets hold of it (flag `arcade.key`: 1 it hangs on the hook, 2 the hand has it) |
| `arcade.pinball`                                                | Smelt Run, a real table: two flippers, a nudge, tilt. The record is in `arcade.smelt`                                                                                                                            |
| `arcade.moon`                                                   | the door for children: a quarter for the Moon, with the sun in a coffee can                                                                                                                                      |
| `arcade.slush`                                                  | red, blue, both                                                                                                                                                                                                  |
| `arcade.names` `arcade.rules` `arcade.letter` `arcade.envelope` | the champions, the rules that grew, the carpet maker's letter, Toby's tickets under the green flashlight                                                                                                         |
| `arcade.gum` `arcade.phone` `arcade.bell`                       | a machine that always gives two, the telephone, the bell at the booth                                                                                                                                            |

**For scenes**: `X.wire` a coil of copper wire on a nail; `X.torch(false)` the green flashlight is gone; `X.canoe('up' | 'gone' | 'wet')`; `X.moon.door(true)`, `.sun(true)`; `X.champs`.
**The sign and the light**: tag `cab` for the machines, `arcade` for the room, `shop` for the sign and the crescent. In the last night everything is out until somebody switches the breaker.
**Days**: Monday it is quiet, Wednesday the canoe (first prize) is out looking and a list on the Moon's door says who has looked in there, Saturday the canoe is back and wet, and the green flashlight is gone from its hook.

## Adding something

The toolbox for all four is `src/levels/shops/common-b.ts`.

```ts
b.use(M.wood(), '#7a5230'); // M: paint dark chrome wood cloth matte shiny glass. What has the same paint becomes one mesh
b.box(1.2, 0.98, -7.1, 0.2, 0.05, 0.1); // stands on y = 0.98
P.pic(b, 'prices', 0, 1.8, -8.7, 0.6); // a cell of the shop's one picture, 0.6 wide, facing +Z
const lid = part(L, 1.2, 1.03, -7.1, (q) => { ... }); // something that moves or comes and goes: a group of its own
```

- Everything with words or pictures on it is a cell of one sheet per shop, listed at the end of `paper.ts`: `[name, width, height, painter]`. `P.again(name, painter)` repaints one cell. `card([...])` is a card written by hand. A sheet may be 2048 high at most.
- **A film**: an entry in `FILMS` (`reel/films.ts`) with a shelf (there are six per shelf, nine on `suomi`), and a painting of the same id in `ART` (`reel/covers.ts`). Look the title up first: no title that exists.
- **Something to do**: `L.side(name, where, label, async () => { ... }, { r: 1.4 })` in `life.ts`, `L.say({ june: '...', toby: '...', any: '...' })` for a remark, `leaf(s, [front, back], 640, 480)` for something to hold and turn over. Take the short way out with `if (quick(s)) return s.wait(0.05);`.
- Names, prices and numbers come from `names.md`, the calendar and the front page from `src/kit/current.ts`.
- **What it costs** (inside, without people): Second Reel 37 draw calls and 39 thousand triangles, Hobby Horse 57 and 55, Toivo's 47 and 33 (and the mirrors), Quarter Moon 80 and 86. The limit is 90 and 120.

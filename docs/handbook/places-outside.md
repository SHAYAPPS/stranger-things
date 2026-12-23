# Places outside: the town, the shore, and the outside kit

Metres. In town **+Z is the lake and −Z is the hill**. Yaw 0 faces +Z, `PI` faces −Z, `PI / 2` faces +X. Facing the hill, +X is on your right.

| File | What it holds |
|---|---|
| `src/levels/town/` | the town. `index.ts` lists the parts, `plan.ts` has every number (lots, houses, lamps, paths, height of the ground) |
| `src/levels/festival.ts` | Lantern Night, laid over Main Street |
| `src/levels/shops/` | one file for each front. `index.ts` holds `LOTS`, who stands where |
| `src/levels/shore.ts` | Old County Road 9 running into the lake |
| `src/kit/ext.ts` (`X`) | ground, roads, lamps, poles, houses, shop fronts, fences, docks, far hills |
| `src/kit/street.ts` | what stands about in 1986: meters, newspaper box, soda machine, mailbox, crates, bicycles, notices, chalk, flags |
| `src/kit/displays.ts` | what each trade puts in its window, and the front page of the day behind any glass |
| `src/kit/landmarks.ts`, `harbour.ts` | church, school, clinic, water tower, plow, telescope, ore dock; tug, bandstand, fish table |
| `src/kit/signs.ts` | lettering. `cut()` puts it on a shared sheet, so a hundred signs cost one draw call |
| `src/kit/glows.ts` | everything that shines, and the moths, in six draw calls for a whole level |

Try it: `?try=town&v=day-wed&at=clinic` (walk about, everything can be touched), `touch`, `telescope`, `lights`, `lamps`, `posters`; the first lines of `src/tries/street.ts` say how. `?lab=town:day-mon` is the free camera.

## Opening it

`town(hour, day?)`, or both in one word: `town('day-wed')`.

| Hour | | Without a day it is |
|---|---|---|
| `day` | sun low over the lake, long shadows, half past three in the afternoon | `mon` |
| `dusk` | the sun is gone, a few windows are lit, the street lamps are not yet | `mon` |
| `night` | street lamps, shops, neon, porches | `tue` |
| `fest` | Lantern Night, before the scene begins. `fest-week` is the second one, a week later | `fri` |
| `late` | a quarter to midnight and after; most windows are dark | `sat` |
| `final` | five past one: every lamp is dark, and each one can be switched on by name | `sun` |

The day changes more than the light. **mon** no posters, the ladder and one end of the banner, apples in front of the paper. **wed** overcast, wet, posters on the poles, shop windows still empty. **thu fri** posters everywhere.
**sat** rain gone, lanterns taken down, posters until somebody takes them away, then only tape. **week** the county's first lamp since 1979 far out where the old road goes under (its name is `road9`).
`w.obj.day` says which day was built. The front page in the newspaper box and in the window of the paper comes from `src/kit/current.ts`.

## Where things are

**From the hill to the lake** (z). Flat at 0 from z −34 to 50. Behind that the old ski hill rises to 27 m at the overlook, high enough to see the lamps of Main Street over the roofs. Ask `w.phys.height(x, z)` before you put anything on it: that is the ground as it is drawn, so nothing floats or sinks.

| z | |
|---|---|
| −93 to −36 | the hill: path of 115 steps (the sign counts them itself) from the arch at (25.3, −22) to the **overlook** (0, −88), water tower (44, −68), Windrow the plow (57, −62), what is left of the rope tow (−14, −36) |
| −33 to −20.2 | north shops, their fronts at −20.2, looking at the lake |
| −20.2 to −16.8 | hill-side sidewalk, y 0.14. People walk at z −17.6, doors are at −19.4 |
| −16.6 to −7.4 | **Main Street**, middle z −12, x −62 to 80 |
| −7.2 to −3.8 | lake-side sidewalk, y 0.14. People walk at z −6.2, doors are at −4.6. All **ten** street lamps stand here, x = −62 + 14.2 i, z −6.98 (`LAMPS`) |
| −3.8 to 5.9 | south shops, fronts at −3.8, looking at the hill |
| 4.5 to 9.5 | the alley; back doors, dumpsters, stairs. Board fence at z 10, gaps at x −49.5 and −32 |
| 11 to 32 | gardens, then the ten houses |
| 33.8 to 35.6 | sidewalk, y 0.1; mailboxes, ten more lamps |
| 36.5 to 43.5 | **Shoreline Road**, middle z 40, x −120 to 150 |
| 45.6 to 49.4 | promenade, y 0.1; railing at 49.8 |
| 49.6 to 75.6 | the **pier**, x 12, y 0.12. West of it Captain Lund's dock and the tug, east of it the bandstand (29.5, 53.5) and the beach |

**West end**, Third Street (x −66): Maki Towing exactly on the axis of Main Street, front at x −76; the church (−84, −27) with the hole in its tower; police (−56, −41); WMRW (−84, −48).
**East end**, School Street (x 84): school, front door at (93, −12); clinic (95, −47); town square with the stone (72.6, −27); lot with the boat (8.6, −25); park (59 to 80, −3 to 20); beyond the last houses the screen of the drive-in, closed for the season.
The player is kept inside x −104 to 134, z −93 to 76.5.

**Shops**, seen from the road. `*` can be entered (their own pages say how), `open` means somebody stands behind the counter on some day.

| North, left to right | x | door x | South, right to left | x | door x |
|---|---|---|---|---|---|
| `drugs` Lund's Drugs | −54 | −50.75 | `bank` Superior Savings | −54 | −57.25 |
| `hardware` Kivela's * | −44.6 | −41.35 | `roses` Rose's * | −44 | −41.75 |
| `heron` Blue Heron * | −34.4 | −30.15 | `soundbarn` Sound Barn * | −35.4 | −32.15 |
| `peltier` Peltier & Son * | −24.2 | −21.45 | `cleaners` Ideal Cleaners | −26 | −23.25 |
| `vista` the picture house * | −7 | −7.8 | `lanes` Marrow Lanes | −16 | −20.25 |
| `current` the newspaper | 18 | 21.25 | `barber` Toivo's * | −5.4 | −7.65 |
| `arcade` Quarter Moon * | 34 | 34 | `reel` Second Reel * | 3.4 | 6 |
| `pinestar` five and dime | 44.5 | 43.45 | `hobby` The Hobby Horse * | 12.6 | 15.65 |
| `hall` the town hall | 56 | 56 | `bakery` Bay Bakery | 22 | 18.95 |
| | | | `dentist` `loan` `vets` | 31.4 · 41 · 50.6 | 28.35 · 44.05 · 53.65 |

**Houses**, all at z 26, looking at the lake. `w.obj.houses[i]`, front step = mark `house<i>`.

| i | x | No. | | what you know them by |
|---|---|---|---|---|
| 0 | −84 | 102 | Helmi and Lempi Aho | two chairs that look away from each other, a sauna, wood for three winters |
| 1 | −48 | 108 | the Dunns (box: Halvorsen, taped over) | Duane, a paddling pool full of leaves |
| 2 | −30 | **114** | the Makis | a ramp made of a door, two pairs of waders on the step, the porch lamp that is always on |
| 3 | −12 | 120 | the Whitlocks | boxes from Detroit, an antenna no shop ever sold |
| 4 | 7 | 126 | the Peltiers | a sundial, gravel raked into a clock |
| 5 | 26 | 132 | Mr. Koski | four snow shovels in a row by size, in October |
| 6 | 45 | 138 | Mr. Brandt | a lamp for everything, none of them ever on: **dark in every version** until the last night, then 22 of them |
| 7 | 64 | 144 | Nora Laine and Arlo | a dish for listening to the sky, with socks on it |
| 8 | 102 | 150 | the Ruiz family | half of the house is yellow |
| 9 | 121 | 156 | Mayor Hale | the lawn, the flag, and the Senator in the drive |

## Marks

Every one is there in every hour unless it says otherwise. `(y)` = how high.

**Main Street** `marquee` · `bench1` −47, `bench2` −13, `bench3` 29 (bus), `bench4` 51, each with two seats `.a` `.b` (yaw 0: you sit with your back to the shops) · `busstop` · `meter1` to `meter4` · `chalk` (Posy's chalk horse) · `newsbox` · `postbox` · `phone` ·
`soda` · `horse` · `stand` (not at the festival) · `ladder` (only by day and at dusk) · `pole1` `pole2` `pole3` · `noticeboard` · `bank.side` · `bakery.step` · `hobby.step` · `<lot>.door` for all twenty-one, also `vista.door`, `hall.door`, `vfw.door` = `vets.door` · `hall` (56, −17) · `extralamp` (when there is one)
**West** `garage` `garage.ladder` `forecourt` `pump` · `church` `bellfund` · `police` · `station` `stationback`
**East** `school` `school.cross` `schoolsign` · `clinic` (1.2) · `memorial` · `boatlot` · `park` `playground` `swings` `carousel` `sturgeon`
**Hill** `overlook` `overlook.bench` `overlook.rail` (20.56) · `watertower` (12.9) · `plow` (9.4) · `tow`
**Houses and gardens** `house0` to `house9` · `maki` `makistep` `makiback` `makiroad` `ridestart` · `sauna` `duane` `antenna.yard` `sundial` `senator` · `yardA` `yardB` `gateW` `alley` `alleyW` · `bottlebank`
**Lake** `pierfoot` `pier` (12, 73) `pierend` (12, 74.6) · `lund` `fishtable` · `bandstand` (0.7) · `stone51`
**Arcade** `arcdoor` `arcin` `arcmid` `arcback`

**Things to find** lie on `spot1` to `spot32`, a mark each, on the ground, a table or a lid, and look along its yaw. All can be reached on foot by a child.

| | | | |
|---|---|---|---|
| 1 overlook, behind the carved bench | 9 Ray's yard, between two tarps | 17 bandstand | 25 paddling pool |
| 2 under the water tower | 10 floor of the booth on Main Street | 18 Captain Lund's table | 26 sundial |
| 3 behind the heap of sand by the plow | 11 floor of the booth by the lake | 19 end of the pier | 27 under the boat for sale |
| 4 hut of the rope tow | 12 on the newspaper box | 20 the stranded raft | 28 bicycle rack at the school |
| 5 foot of the path | 13 behind the horse on a spring | 21 beach, by the fire ring | 29 on the stone from 1951 |
| 6 church steps | 14 behind the stone on the square | 22 beside the bottle bank | 30 under the town sign |
| 7 back door of the station | 15 the mouth of the sturgeon | 23 lid of a dumpster | 31 west end of the promenade |
| 8 car seat at the garage | 16 merry-go-round | 24 the empty doghouse | 32 behind the town hall |

`w.obj.bottles` are 28 empty bottles, the same places every day: `{ p, at, left, take(), put() }`. `take()` makes one disappear; nobody counts them yet, that is for whoever writes the errand.

## Things to touch

```ts
import { townLife } from '../levels/town/touch';
const life = townLife(s, { skip: ['phonebook'], pay: (cents, what) => purse(cents) }); // once, when the player may walk about
life.off('horse');  life.off();  life.times('soda');  life.ids();
```

About fifty things answer, each with words for whoever is played, for the day, and for whoever is there with them (somebody who is absent never speaks). The second time is different, after that only the thing itself moves.
Their prompts are called `town.<id>`, so a scene can take one over with `skip` and an `s.side` of its own.
`mail phone phoneshore phonebook horse soda newsbox noticeboard honestbox sock busstop someday bottlebank chalk hopscotch fountain tire swing slide carousel sturgeon memorial nest watertower plow belfry lostbox pump telescope plate
overlook.bench gauge stone51 fishtable bandstand pierend sundial sauna doghouse bench2 bench4`, and `<lot>.window` for `drugs current bank cleaners dentist loan vets roses lanes bakery pinestar`.
While Toby is missing, June does not play: no slide, no ride. Duane is not in the list: he belongs to the hidden things.

- **Words** are in the table `WORDS`: `june`, `june.mon`, `june.gone` (Tuesday to Friday), `june.back`, one day `june.wed`; with `/2` for the second time. `['me', …]` is whoever is played.
- **Sitting down, riding**: `await perch(s, { on, at, h, yaw, mode, hands, keys, step })` from `town/perch.ts`; `still(p, yaw)` when the thing does not move.
- **The telescope**: `await lookThrough(s, { secs: 60, first: 'home' })` gives back what was in the lens: `pier oredock church garage home antenna tug bandstand school watertower drivein yellow station vista oldmarrow farshore`, `road9` a week later, and `extra`, the lamp without moths.
  Nobody says a word about that one. `w.obj.telescope.seen` remembers it.

## Lights by name

```ts
const L = w.obj.lights as Lights;                 // src/levels/town/lights.ts
L.on('maki', 2);  L.on('114');  L.off('drugs');   // a house comes on porch first, then window by window
await s.wait(L.wave('main', { from: june.pos })); // the nearest first; gives back the seconds it takes
L.ids('house');  L.where('lamp.3');  L.is('oven');  L.all('138');
```

| Kind | Ids |
|---|---|
| `house` | `102` to `156`, also `house0` to `house9` and the family: `aho dunn maki whitlock koski brandt laine ruiz hale` (`peltier` is the shop) |
| `porch` | `porch.aho` …, also `porch0` to `porch9`: the porch lamp alone |
| `shop` | every lot, and `garage` (also `maki.garage`, `loft`) |
| `main` `shore` `third` | `lamp.1` to `lamp.10` from west to east; `shore.1` to `shore.10`; `third.1` to `third.3`, `police`, `station` (also `wmrw`) |
| `place` | `church school clinic clinic.door screen` (also `pelto`, `drivein`) `dock` (`lund.dock`) `bandstand clock blinker soda watertower plow` (`windrow`), and on the last night `oven` (`bakery.oven`) `lightbar` (`gil`, `cruiser`) `muskeg` (the painted wall behind the picture house) |

In `final` everything is built and dark, and moths come to each lamp a few seconds after it goes on. The whole town can be seen from `overlook` and from `pierend`.
From the overlook the middle of the picture is the back wall of the Vista: a lemonade nobody makes any more, "Sold where the light is on", and four lamps that have been dark for thirty winters. `L.on('muskeg')` lights them one after the other. Keep it for late.
At dusk nothing is lit yet: `L.wave('main', { gap: 0.5 })` is the moment when the lamps come on along the street. `w.obj.lamps` (Shoreline Road and Third) and `w.obj.main` are still there for scenes that switch them all.

**Real street lamps have moths, always.** `X.streetLamp` brings them. For any other lamp, in any level: `honest(w, l)`, or `honest(w, l, bulb, { size, c })` with a halo, from `src/kit/glows.ts`. Far away the moths become one flickering dot.
**The lamp without moths** is `w.obj.extraLamp` (`{ light, p, top, yaw, by, follow, moth? }`), at the place that `src/play/finds/lamp.ts` gives for that hour and day, or null. It is never lit by day. In `final` it is bent and dark, with a moth asleep on the glass.

## Posters

`w.obj.posters.at('heron').put()` hangs Toby's face in that window with four strips of tape, `.take()` leaves only the tape. Ids: every lot, `pole1` to `pole3`, `noticeboard`. Each has `up`, `p`, `yaw` and `stand`, the place in front of it. On Monday there are none and the object is undefined.
On Saturday they hang until they are taken: a scene at noon starts with all of them up.

## What moves by itself

`w.obj.life`: three cars and the bus. `hush()` sends them away, `hush(false)` lets them come back, `bus()` calls the bus, `traffic = true` starts them where they do not drive by themselves (dusk). They stop for people, and never drive during a cut.
Animals, children and people come from `src/play/folk.ts`. `w.obj.steam`, `swing.push(k)`, `horse.push(k)`, `tire.push(k)`, `carousel`, `postbox.flap`, `gauge`, `clock`, `haleflag`, `schoolflag` are there for a scene that wants to use one.

## Lantern Night

250 lanterns with the names of forty drowned houses (`DROWNED`), over the street and in a row before the town hall; in that row one hook is empty, where Calloway's would hang (mark `calloway`, `w.obj.gap`). `w.obj.lanternsOf('Maki')` gives the numbers of all with that name.
The lane from z −13.5 to −10.5 stays free from one end to the other. Stage set by this file, people by `lanternNight()`.

| Stall | x, z | Marks |
|---|---|---|
| `cider` | −42, −14.9 | `.keep .line1 .line2`, `cider.bench` |
| `pasties` | −30, −9 | `.keep .line1 .line2` |
| `rings` | −14, −15 | `.keep .line1 .line2`, `rings.toss` |
| `donuts` | 2, −9 | `.keep .line1 .line2` |
| `lanterns` | 16, −15 | `.keep .line1 .line2` |
| `boats` | 30.5, −9 | `.keep .line1 .line2`, `boats.tub` (`w.obj.tub`) |
| photo booth | −25.7, −19.7 | `photobooth`, `photobooth.in` (`w.obj.photobooth`, `w.obj.photoslot`) |
| the film of 1951 on the wall of the town hall | 50.6, −20 | `projector.keep` `projector.plug` `film.chair1` to `4` (`w.obj.film.show(k)`, `.run`) |
| stage | 68, −12 | `stage` `stage.mic` `stage.stool` (0.8) `stage.steps` `bale1` `bale2` `scales` `scales.keep` |

Also `barrier` `westend` `darkend` (where the light stops) · `fire1` to `fire3` · `doorway1` to `4` (lit shop doors) · `remote` (Vic's table) · `row` (under the lanterns before the hall).

## What stands in each window

| | |
|---|---|
| drugs | three glass globes, a mortar as big as a bucket, "Flu shots Thursday / be brave" |
| current | a map with a pin in it, this week's front pages on a line, today's on an easel |
| bank | the vault, the rates, a toaster for every new account: "Limit one per family (yes, Urho)" |
| cleaners | shirts, and dress No. 288, waiting since June 1979 |
| dentist | the tooth, and a brush for it |
| loan | watches on a card, an accordion, an outboard motor, one ring that is not for sale |
| vets | the fish fry, a folded flag, bowling 1961, a cup for the longest speech |
| roses | buckets, ribbon, a bittersweet wreath, "Asters / the last ones" |
| bakery | pasties, donuts on a tree of pegs, the cake for Friday: pier, lake and one bell |
| lanes | pins, league nights, "Shoes 35¢ / leave one of yours" |
| pinestar | masks at 79¢, "one size fits one" |

The rest belong to the shops one can enter.

## Scenes hold these places

Moving things here breaks a scene; `grep -n "town(" src/story/*.ts` finds them. The road before the Makis' (x −32 to −22, z 33 to 43) · gardens and alley from x −66 to −28, z 5 to 24, with the ten hiding places in `w.hides` · Shoreline Road from end to end ·
the bend at (−66, −34) to (−72, −41) · the steps of the hall · the last six meters of the pier · Main Street at the festival, lane, table and stage · the floor of the arcade.

## The shore

The road is the line x 0, 6.4 wide; the town is towards −Z and the water starts near z 2.5. `gold` 1.1 · `grey` 2.0 · `night` 3.3, 6.2, 8 · `dawn` 6.3 · `fog` 1.4 and 8 (the road goes on under the lake to z 66).
Marks: `town` 0, −70 · `start` 0.9, −52 · `mid` 0, −26 · `end` 0, −5.6 · `sign` 4.1, −6.5 · `water` 0.4, 0.8 · `ramp` −9.5, −1.5 · `flag` −11, −9.6 · `hut` −20.4, −12 (Lund's Bait) · `dock` −14, 11;
in the fog `lind` −6.6, 38 · `porchstep` · `oldsign` 3.2, 20.5. The ground rises to about 2.5 m towards the town, so ask `w.phys.height(x, z)` before you place anything.

## How to build a level

```ts
export function shore(v: ShoreV): World {
  const w = new World(30),                              // 30 m map squares: what is behind the camera is skipped square by square
    b = w.b;
  w.name = 'shore';
  w.env = ENV[v];                                       // sky, fog, sun, hemi, post: see `Env` in core/world.ts
  w.phys.height = (x, z) => …;                          // 1. the ground. First, because everything below asks for it
  w.phys.bounds = [-44, -74, 44, 7.5];                  // 2. x0, z0, x1, z1 the player may use
  w.surf = (x, z) => (Math.abs(x) < 3.4 ? 'road' : 'leaves'); // 3. footsteps: road, tile, gravel, leaves, water, …
  X.terrain(w, [-58, -84, 58, 46], 2, (x, z) => mat('grass'), (x, z) => col); // 4. ground: area, step, material, tint
  X.strip(w, [[0, -84], [0, 46]], 6.4, { m: mat('asphalt', { bump: 0.45 }) }); // 5. roads and paths
  w.mark('start', 0.9, -52, 0);                         // 6. named places: x, z, yaw, y
  const fl = new Flora(w);  fl.maple(12, -20, { h: 8, seed: 3 });  fl.done(); // 7. plants; nothing shows without done()
  w.build();                                            // 8. merge. Shapes added to `w.b` after this are lost
  return w;
}
```

A scene opens it with `const w = await s.level(() => shore('gold'))`. After `w.build()`, add things with `thing(w, [x, y, z], (b) => {…}, yaw)`, `car(w, kind, color, x, z, yaw)` or `lampAt` from `story/kit.ts`.

**The builder** (`w.b`) keeps a position, a material and a colour. `b.push().t(x, y, z).ry(yaw)` … `b.pop()` moves it; `b.world(x, y, z)` gives the real position. `b.use(material, colour)`, then
`box(x, y, z, w, h, d, { r, solid, uv })` (middle in x and z, **bottom** at y) · `cyl(x, y, z, r0, r1, h, seg)` · `bar(x0, y0, z0, x1, y1, z1, r)` · `tube(points, r)` · `lathe(x, y, z, profile)` · `sphere` ·
`prism(points, z0, z1)` · `quad(a, b, c, d)` · `pic(x, y, z, w, h)` faces +z. Drawn things are not solid until you say so: `b.solid(x, y, z, w, h, d, { nocam: true })`. `nocam` lets the camera pass.

## The outside kit

```ts
X.strip(w, pts, width, { m, col, y, step, crown, off, edge });   X.dashes(w, pts, { w, len, gap, col, off, y });
X.soil(w, [x0, z0, x1, z1], step, layers, y0);          // several kinds of ground in one sheet: { m, f: (x, z) => above 0 where it lies, tint }
const l = X.streetLamp(w, x, z, yaw, { on, tag, h, i, y, fl, dead, col });   // the head hangs 0.71 m out along its own +z. Moths come by themselves
X.house(w, x, 26, 0, { w, d, fl, col, trim, roof, axis, porch, door, lit, seed, chim, num, tag, porchOn, shut, ruin, pumpkin, open, swing, asleep, rooms });
// returns { light, bulb, door, step, front, doorX, base, y }. asleep: has everything that shines, but starts dark. rooms: windows of one room share a lamp
X.shop(w, x, z, yaw, { name, sub, w, d, bg, fg, aw, brick, wall, fl, lit, neon, show, glass, card, asleep, day, side, open });
// everything in it hangs on out.light; `show` is a name from SHOWS in displays.ts; side 1 = the door is on its left
X.back(w, …);  X.booth(w, x, z, yaw, lit);  X.window_ X.door_ X.bench X.bin X.hydrant X.mailbox X.picket X.boards X.shed X.laundry X.leafpile X.pumpkin X.dock X.boat X.guardrail X.barricade X.pole X.wires X.hills
const c = cut('key', 400, 120, (g, w, h) => {…});  stick(b, c, x, y, z, w, h);  lay(b, c, x, y, z, w, d);   // letters on the shared sheet: on a wall, on the ground
glowsOf(w).panel(l, b, '#ffd28a', 1.6, (q) => q.pic(0, 1, 0, 1, 1.4), { off: 0.1, cut: c });               // something that shines with light l
frontPage(day);   frontPage(day, true);                                                                      // today's paper, whole or folded
const g = part(w, x, y, z, yaw, (b) => {…});                                                                 // a thing with a mesh of its own, because it moves
b.use(timber(), '#8a6a48');                                                                                  // posts, benches, crates: grain and no joints, one surface for the town. mat('plank') is a floor of boards
small(b, () => {…});                                                                                         // no shadows: for everything smaller than a bucket
shade(b, [[x, y, z, w, h, d], …], () => {…});                                                                // what is drawn throws none, these plain boxes throw one for it and are never seen
lath(b, x, y, z, w, h, d, 'flrt');                                                                           // a box with only the sides that can be seen: front, back (k), left, right, top, bottom
plate(b, '482 KTR', half);                                                                                   // a rear plate, from the middle of the bumper: `half` is how far behind the axis it hangs
T.cl.flag(point, yaw, length, height, cut);  T.cl.add([a, b, c, d], cut, { free, sag });                     // cloth that moves in the wind, inside the town (`Cloths` in kit/street.ts elsewhere)
```

**To add a window**: write a painter in `displays.ts` (floor y 0, glass z 0, back wall −z; `s.W s.H s.D` is the room), name it in `SHOWS`, use the name as `show`.
**To add a light with a name**: `L.add('id', 'place', [l], point)` where it is built. **A mark**: `w.mark(name, x, z, yaw, y)` with map coordinates.

## Speed: what we expect of each other

Budget from any point of the town with nobody in it: 350 draw calls, 400,000 triangles at high, open in under two seconds.

- **The town does**: everything small and painted is one material (`wpaint`), all lettering lies on shared sheets, all glass, lamps, halos, pools and moths are six meshes, a shadow comes from buildings, trees, poles, porches and benches themselves, and for meters, crates, fences, docks and cars from a few plain boxes nobody sees (`shade`), the hill is thinned where nobody can see it.
- **The town asks of `core/world.ts` and `gfx/builder.ts`**: one merged mesh for each map square that throws the shadows, whatever its materials (today each material throws its own); roughness as a number per vertex, so that painted things with different shine can share a material;
  a sun shadow that reaches further than 26 m by day, or fades out softly there.
- The hidden boxes are a material called `ghost`. Whoever merges what throws shadows can take their geometry and leave the material out: it writes no color and no depth, and is only there for the shadow pass.
- **The town asks of `flora.ts` and `cars.ts`**: `fl.maple(...)`, `parkedCar(...)` stay as they are, trees and parked cars become instances. A plate on the rear only, white on blue, MICHIGAN.
- **Nobody** gives a small thing a material, a `glow()` or a texture of its own.

## Traps

- **Every new material is at least one draw call per map square**, and one more if it throws a shadow. Reuse `mat('brick')` with another colour: colour is free, a new `key`, texture or `glow()` is not.
- A post is not a floor. `mat('plank')` on something tall and thin looks like bamboo: use `timber()`, with `{ rot: true }` on a tall box, so that the grain goes up.
- `glow()` makes a new material each time. Outdoors use `glowsOf(w).panel(l, …)`: it follows its light by itself, and costs nothing.
- Only 4 lights are real at any moment at low, 5 at medium, 6 at high (`LightPool` picks the ones that matter most). They shine through walls.
- `mat()`, `paint()` and `cut()` remember by key: the first caller's options win.
- `w.mark()` without a y takes the top of whatever is there, roofs included. Pass y under cover.
- `w.light`, `w.hide`, `b.solid`, `b.world` and every kit function that takes `b` first follow the builder's current position. Call the ones that take `w` first,
  and `w.mark` and `w.phys.box`, with map coordinates and outside any `push`.
- A `cut` can land on any sheet. Whoever builds a mesh of his own from several of them needs one for each `cut.page`.
- `b.merged()` empties the builder. Take what you need from `b.gs` before.
- `env.interior` is set for a whole level. `town` does not set it, so the arcade uses the outdoor camera.

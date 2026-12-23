# Places outside: the town, the shore, and the outside kit

| File | What it holds |
|---|---|
| `src/levels/town.ts` | `town(v)`: Main Street, Shoreline Road, yards, alley, pier, station hill, arcade, festival. Also `HOUSES` and `tower(w, x, z, H)` |
| `src/levels/shore.ts` | `shore(v)`: Old County Road 9 running into the lake, and the same road in the fog |
| `src/levels/index.ts` | `LEVELS`, the list the lab page (`?lab=town:dusk`) uses. A new level needs one line here |
| `src/kit/ext.ts` (`import * as X`) | ground, roads, lamps, poles, houses, shops, fences, dock, far hills |
| `src/kit/signs.ts`, `flora.ts`, `cars.ts` | anything with letters on it; trees, hedges, grass, leaves; parked cars |
| `src/gfx/builder.ts` | `Builder`: every shape goes through it, and it does the merging |

Metres. In town **+Z is the lake and −Z is the hill**. Yaw 0 faces +Z, `PI` faces −Z, `PI / 2` faces +X. Facing the hill, +X is on your right.

## The town

| Variant | Light | Used by |
|---|---|---|
| `dusk` | shops and street lamps off, some windows and the Makis' porch on | 1.2, 3.1 |
| `night` | shops, neon, street lamps and every second porch on | 2.2, 3.2 |
| `fest` | night, plus 210 lanterns, five stalls, a stage; three fewer parked cars | 6.0, 6.1 |
| `late` | like `night`, with a red horizon | no scene |
| `final` | every lamp and window off, a strong moon | no scene |

The colours are in `ENV` at the top of the file. The lake, the hills and the mist take theirs from `v === 'dusk' ? … : …` near the end of `town()`.

**From the hill to the lake** (z). The ground is flat at 0 from z −34 to 50. It rises 2.2 m by z −62 and falls 1.9 m between z 50 and 60.

| z | |
|---|---|
| −84 to −34 | hill: pines, birches, maples. Station (−84, −48), its door on the +X side, car park x −79 to −66, z −47 to −37, mast (−100, −58) |
| −33.2 to −20.2 | north shops, fronts at z −20.2 facing the lake. Town Hall's front is z −21 |
| −20.2 to −16.8 | north pavement, y 0.14. Benches z −18.6, bins z −17.4, both only at x −50, −10, 26, 48 |
| −16.6 to −7.4 | **Main Street**, centre z −12, x −66 to 84. Parked cars at z −15.2 and −9 |
| −7.2 to −3.8 | south pavement, y 0.14 |
| −3.8 to 5.9 | south shops, fronts at z −3.8 facing the hill |
| 4.5 to 9.5 | alley, gravel. Nine dumpsters at z 6.2, x = −52 + 13.4 i |
| 10 | board fence x −56 to 34. Gaps at x −49.5 (`gateW`) and −32. Open ground east of x 34 |
| 11 to 22 | back yards. Hedges at x −39 (gap z 14.4 to 17.2), −2.5, 16.5, 35.5, 54.5; boards at x −21; picket fence x −57.6 |
| 22 to 32 | houses, porches from z 30. Front step z 33.6, mailboxes z 33.4, poles z 32.8 every 34 m |
| 33.8 to 35.6 | pavement, y 0.1. Street lamps at z 36 |
| 36.5 to 43.5 | **Shoreline Road**, centre z 40, x −120 to 150 |
| 45.6 to 49.4 | promenade, y 0.1. Benches z 48.4, phone booth (60, 44.9), railing z 49.8 |
| 51 | invisible wall, except on the pier. Water starts about z 55.5, at y −1.15 |
| 49.6 to 75.6 | **pier**, x 10.7 to 13.3, y 0.12, with a bench at (11.2, 66) |

Two cross streets join them, z −84 to 40: **Third** at x −66 and **Church** at x 84, 6.6 wide. The names are only in the code (`third`, `church`). The player is kept
inside x −104 to 134, z −70 to 76.5. The town sign is at (126, 31.6).

**Main Street, north side.** Built by `S(x, 1, {…})`, which is `X.shop(w, x, -20.2, 0, …)`. Seen from the road, the list runs left to right.

| x from, to | What | Door x | x from, to | What | Door x |
|---|---|---|---|---|---|
| −58.5, −49.5 | Lund's Drugs | −50.8 | 13.5, 22.5 | Marrow Current (newspaper) | 21.3 dusk, 14.8 night |
| −49.1, −40.1 | Kivela's Hardware | −41.4 | 22.5, 28.2 | *open gap* | |
| −39.9, −28.9 | **Blue Heron**, one floor | −30.2 | 28.2, 39.8 | **Quarter Moon** arcade, 13 deep, you can walk in | 32.8 to 35.2 |
| −28.2, −20.2 | Peltier & Son, watches | −21.5 | 39.8, 43.1 | *open gap* | |
| −18, 4 | **The Vista**, 22 wide, marquee to z −18 | −9.4 to −4.6 | 43.1, 47.7 | Pine Star five & dime (overlaps the hall by 0.7) | 46.5 dusk, 44.4 night |
| 4, 13.5 | *open lot* | | 47, 65 | **Town Hall**, 18 wide, steps to z −19.2. *Open lot* from here to 80 | 56 |

**South side.** Built by `S(x, -1, {…})`, yaw `PI`. Seen from the road, the list runs right to left. The ways through to the alley are the gaps: 2 m at x −48.5, 1.6 m at −9.7, 1 m or less at the others.

| x from, to | What | Door x | x from, to | What | Door x |
|---|---|---|---|---|---|
| −58.5, −49.5 | Superior Savings | −57.3 | −0.9, 7.7 | North Star Realty | 0.4 |
| −47.5, −40.5 | Rose's, flowers | −41.8 | 8.3, 16.9 | The Hobby Horse | 15.7 |
| −39.9, −30.9 | Sound Barn | −32.2 | 17.7, 26.3 | Bay Bakery | 19 |
| −30, −22 | Ideal Cleaners | −23.3 dusk, −28.8 night | 27.1, 35.7 | Dr. Aalto, dentist | 28.4 |
| −21.5, −10.5 | Marrow Lanes, one floor | −20.3 | 36.7, 45.3 | Lake Loan | 44.1 |
| −8.9, −1.9 | Toivo's, barber | −7.7 dusk, −3.2 night | 46.3, 54.9 | Marrow Veterans’ Hall, one floor. *Open lot* from here to 80 | 53.7 |

**The houses** all stand at z 26 and face the lake: `HOUSES[i]`, marks `house0` to `house9` on their front steps, return values in `w.obj.houses[i]`.

| i | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|---|
| x | −84 | −48 | −30 | −12 | 7 | 26 | 45 | 64 | 102 | 121 |
| Name | Aho | Dunn | **Maki** | Whitlock | Peltier | Koski | Brandt | Laine | Ruiz | Hale |
| Number | 102 | 108 | 114 | 120 | 126 | 132 | 138 | 144 | 150 | 156 |

Houses 1, 5 and 9 have one floor and are 10 wide; the rest have two and are 9 wide. 0, 4, 6 and 8 have a drive with a car at x + 6.6.

**Marks** (x, z): `maki` −31.4, 34.6 · `makistep` −31.4, 33.6 · `makiroad` −29, 38 · `makiback` −30, 20.4 · `ridestart` 128, 41.5 · `yardA` −36, 15.8 · `yardB` −48, 16 ·
`gateW` −49.5, 9.6 · `alley` −49.5, 7 · `alleyW` −60, 7 · `hall` 56, −17 · `pierfoot` 12, 47 · `pier` 12, 73 · `station` −77, −46 · `stationback` −90.2, −44.4 ·
`arcdoor` 34, −18.2 · `arcin` 34, −22.4 · `arcmid` 34, −26.2 · `arcback` 34, −30. Festival only: `remote` −50, −12.6 · `stage` 60, −12 · `westend` −61, −12.

**Hiding places** (`w.hides`): laundry (−45.4, 18.9) (−43.7, 18.9) (2.1, 16.5) (4, 16.5) (6, 16.5); crouching (−51.4, 12) (−36.2, 18.8) (−50.3, 6.3) (−36.9, 6.3) (−55.8, 6.2).

**`w.obj`**: `houses`, `maki`, `lamps` (13: ten on Shoreline Road, three up Third), `main` (the 9 on Main Street, x = −57 + 15.6 i, north and south in turn), `moths`,
`arc.cabs[i]` `{ l, p, n }`, `arc.breaker`, and at the festival `lanterns`, `lanternPos`, `lanternL`. **Light tags** for `w.setLights(tag, on)`: `street`, `porch`, `win`, `shop`, `cab`, `tower`, `lantern`.

**Scenes hold these spots by number**, so moving things there breaks them: the road in front of the Makis' (x −32 to −22, z 34 to 42); yards and alley from x −66 to −28, z 5 to 24;
Shoreline Road end to end; Main Street during the festival, and the arcade floor; the hall steps; the pier's end. `grep -n "town(" src/story/*.ts` finds the scenes.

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
X.streetLamp(w, x, z, yaw, { on, tag, h, i, y, moths, fl, dead, col });   // the head hangs 0.71 m out along its own +z. moths: false is the wrong lamp
const p = X.pole(w, x, z, yaw, 8.4);   X.wires(w, pls[i], pls[i + 1], 1.1);
X.house(w, x, 26, 0, { w, d, fl, col, trim, roof, axis, porch, door, lit, seed, chim, num, tag, porchOn, shut, ruin, pumpkin, open, swing });
// returns { light, bulb, door, step, front, doorX, base, y }: h.light.on = true, h.step is where a caller stands
S(12.6, -1, { name: 'The Hobby Horse', sub: 'toys & models', w: 8.6, bg: '#8c2f24', aw: ['#e8b84a', '#8c2f24'] });
// X.shop options: w, d 9, name, sub, bg, fg, aw [stripe, stripe], brick, wall, fl, lit, neon [text, colour], goods 'box' | 'round' | 'pumpkin', seed, tag, font
// open: true builds only the front (piers, upper wall, sign, awning): no body, window, door or collider behind it
X.window_(b, w, x, y, z, W, H, { lit, trim, tag, shut });   X.door_(b, x, y, z, col, { glass, lit, w, h, trim });   // a picture of a door
X.boards(w, pts, 1.75, col);   X.picket(w, pts, { h });   X.guardrail(w, pts);   X.barricade(b, x, y, z, yaw, 'Road closed');
X.shed(w, x, z, yaw, { w, d, h, col });   X.laundry(w, x0, z0, x1, z1, seed);   X.leafpile(w, x, z, r);   X.booth(w, x, z, yaw, lit);
X.bench(b, x, y, z, yaw);   X.bin(b, x, y, z);   X.hydrant(b, x, y, z);   X.mailbox(b, x, y, z, yaw, 'Maki', flag);   X.pumpkin(b, x, y, z, r);
X.dock(w, x, z, yaw, length, width, y);   X.boat(b, x, y, z, yaw, col);   X.hills(w, 330, 30, '#5a4a6a', -1.5, 1.5, -2, 3);   // distance, height, colour, from and to angle, y, seed
board(b, x, y, z, w, h, 'Marrow', { sub, bg, fg, font: F.cap, frame: null, lit });   poster(b, x, y, z, w, h, missing());   neon('Tapes', '#58c8ff');
parkedCar(b, 'wagon', '#8a4a34', x, 0.03, z, yaw, { lit, tail });   // sedan wagon pickup wrecker cruiser van hatch. Faces +z
w.hide(x, z, yaw, true);                                           // somewhere to hide; true means crouching
const l = w.light(x, y, z, '#ffb868', 13, 6, { tag: 'lantern', fl: 'fire' });   // colour, strength, reach. fl: tube fire dying tv pulse
```

## Traps

- **Every new material is at least one draw call per map square**, and one more if it throws a shadow. Reuse `mat('brick')` with another colour: colour is free, a new `key`, texture or `glow()` is not.
- `glow()` makes a new material each time, so its light can dim it. A lit window with a `tag` is its own mesh; without one it is merged and can never be switched off.
- A lamp's bulb, halo, cone and ground pool are four separate objects, and they are drawn even while the lamp is off.
- Only 4 lights are real at any moment at low, 5 at medium, 6 at high (`LightPool` picks the ones that matter most). They cast no shadows and shine through walls.
- `mat()` and `paint()` remember by key: the first caller's options win. `board()`'s key is text, `sub`, colours and shape, not the font.
- `w.mark()` without a y takes the top of whatever is there, roofs included. Pass y under cover.
- `w.light`, `w.hide`, `b.solid`, `b.world` and every kit function that takes `b` first follow the builder's current position. Call the ones that take `w` first,
  and `w.mark` and `w.phys.box`, with map coordinates and outside any `push`.
- `X.shop` leaves 0.55 m between its front wall and its body; it shows from the side where a shop has no neighbour. Its `seed` picks the door's side after the lit windows,
  so `lit` can move the door: that is why four shops have two door positions above.
- Drawn but not solid: the Vista's front piers, the hall's steps and columns, and the last 0.65 m of every shop's back.
- `env.interior` is set for a whole level. It moves the camera closer in, and `town` does not set it, so the arcade uses the outdoor camera.

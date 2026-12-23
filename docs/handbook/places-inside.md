# Places inside: rooms, doors, lights, hiding places

The Makis' house, doors that everybody may use, hiding places, paper, photographs and about sixty new things for rooms have a page of their own, and it is newer than this one: `house.md`.

The interior kit is `src/kit/int.ts`, imported everywhere as `N`. It is used by `src/levels/house.ts`, `station.ts`, `archive.ts`, `dam.ts`, `oldtown.ts` and by the arcade in `town.ts`. A level is a function that returns a `World` (`house('night')`); scenes open one with `await s.level(() => house('night'))`.

Look at a room without playing to it. `at` and `look` are `x,y,z`; a player's eyes are 1.45 above the floor:

```
W=640 H=360 PAR=2 SHEET=all COL=2 node tests/shots.mjs OUT kit "lab=house:evening&at=-2.4,1.45,0.6&look=-3.4,1,-3&fov=54"
```

It also prints `LAB house:evening build 2546ms calls 194 tris 172k`. Lights and people that a scene adds are not in these stills; `node tests/sheet.mjs OUT name "4.0@30"` plays the scene.

## The kit

Metres, Y up, yaw 0 faces +Z. Furniture takes a place `[x, y, z, yaw]` with its origin on the floor in the middle, facing +Z, and brings its own collision box. Small things take the builder `w.b` instead of the world.

- **Walls** `N.wall(w, ax, az, bx, bz, h, {in_, out, ic, oc, ops, y, t, base, rail, trim, solid})`. `in_`/`ic` are the material and colour on your **right** as you walk from a to b (map with +X right and +Z down), `out`/`oc` on your left; the comment in the source says left. Going round a room clockwise on that map puts `in_` inside. `t` is 0.16; `base: null` leaves out the skirting; the cornice is only drawn when `h < 4`; `rail` adds a chair rail.
- **Openings** `ops: [{u, w, y0, y1, k, cur, sky, lit}]`: `u` is the distance from a to the middle of the hole. `k: 'win'` is 0.92 to 2.1 high, glazed and solid; `'door'` and `'arch'` are 0 to 2.06 and open. `cur` hangs curtains of that colour. `sky` (with `lit`) fills the pane with a flat glowing colour instead of glass.
- **Floors and ceilings** `N.floor(w, x0, z0, x1, z1, y, material, colour, solid = true)`, `N.ceil(w, x0, z0, x1, z1, y, material, colour)`. Both collide.
- **Furniture** `table(w, p, W, D, H, col)`, `chair(w, p, col, seat)`, `couch(w, p, W, col)`, `rug(w, p, W, D, c1, c2, c3, round)`, `cabinet(w, p, L, {sink, col, top, upper, H})`, `fridge(w, p, col)`, `stove(w, p)`, `bed(w, p, {W, c, c2, frame, tidy})` (head at -Z), `dresser(w, p, W, n, col, H)`, `shelf(w, p, W, H, {n, kind, col, seed, D, metal})` with kind `books|records|boxes|mixed|reels`, `files(w, p, n, H, col)` (n cabinets in a row towards +X), `stool(w, p, H)`, `swivel(w, p, col)`, `rack(w, p, H, {seed, W, col})`, `wallphone(w, p, col)`, `deskphone(w, p, col)`, `clock(w, p, hour, minute, R, col)`, `tvset(w, p, on)` (returns its light, tag `tv`, or null).
- **Pictures** `picture(w, p, W, H, key, (g, a, h) => {...}, frame)` paints a canvas of `a` by `h`. `key` names the texture: use a new one for every picture.
- **Runs** `pipe(w, points, r, col, flange)`, `railing(w, points, y, col, H)`.
- **Small, on `b`** `plate(b, x, y, z, col)`, `glass(b, x, y, z, col, milk)`, `books(b, x, y, z, n, seed)`, `paper(b, x, y, z, yaw, W, D, col)`, `crate(b, x, y, z, yaw, s, h)`, `curtains(b, x, y, z, W, H, col, open)`.

The front wall of the house, seen from inside, right to left (`win` is a local helper that returns an `Op`):

```ts
N.wall(w, 5, 4.2, -5, 4.2, H, {
  in_: stripe, ic: '#e0cc9c', out: sid, oc: '#a9b8a8',
  ops: [{ u: 4.4, w: 0.94, k: 'door', y1: 2.08 }, win(7.9, 2.1, undefined as any), { u: 1.6, w: 1.2, k: 'win', y0: 0.86, y1: 2.12 }],
});
w.obj.front = new N.Door(w, 0.6, 0, 4.2, 0, { w: 0.92, h: 2.05, col: '#2f5a5a', glass: false, dir: 1 });
```

A room for one shop or scene can also be built later into its own meshes: `thing(w, [x, y, z], (b) => {...}, yaw)` in `src/story/kit.ts` gives you a fresh builder and returns the group.

## Doors

`new N.Door(w, x, y, z, yaw, {w = 0.88, h = 2.03, col, glass, metal, window, dir = 1})`. x and z are the middle of the hole, the hinge is at the local -X edge, `dir: -1` swings the other way. `.open(angle = 1.6)`, `.close()`, `.snap(angle)` (open at once). Rules:

- Only scripts open doors. There is no prompt on a door unless the scene adds one: `await s.use('backdoor', 'Open the back door', {...}); w.obj.back.open(1.4);`
- A closed door blocks; the moment it opens its collider is off (`col.off`), and the leaf itself never collides.
- Doors are silent. Nobody sets `door.onSnd`; the scene plays `A.sfx('door')`, `'creak'` or `'slam'` itself.
- `glass: true` lays a pane over solid wood, it is not see-through. Each door is its own mesh and an entry in `w.ups`.
- A hole in a wall without a `Door` is just open. All inner doorways of the station and the house are like that, except the two closed doors at (1.9, 3.1) and upstairs at (1.9, -3.3), which are not in `w.obj` and never open.

## Lights

`N.lamp(w, p, kind, {i = 12, r = 8, c, on, tag, shade, pri, moths, drop, fl})`, kind `table|floor|desk|ceil|bare`; for `ceil` and `bare`, `p[1]` is the ceiling and `drop` the cord. `N.tube(w, x, y, z, yaw, {L, i, r, c, tag, fl, on})` is a strip light. `w.light(x, y, z, colour, i, r, {tag, ...})` is a light without a lamp. All return a `LightDef`.

- Scenes switch by tag: `s.lights('lamps', false)`. `fl` flickers: `tube|fire|dying|tv|pulse`.
- Only 4 to 8 lamps (by quality) are really lit at a time: those nearest the player, `pri` counting as closeness. The bulb and halo of the others still glow. They cast no shadow and shine through walls.
- The one lamp that casts shadows is `w.key = {p, t, c, i, ang, r}`, a spotlight from `p` to `t`. It is read once, when the level opens, and does not go off with the lamp it stands for.
- The cloth shade of `table` and `floor` lamps is made lit or unlit when it is built; switching later changes the bulb and halo, not the shade.
- `moths: true` on a light draws nothing by itself. `town.ts` follows every lit light with that flag; elsewhere moths are placed by hand with `new Moths(...)` (the house porch, the station car park) or `mothsAt(w, points, n, size)` from the story kit.
- `env.interior: true` sets fov 58 and a closer camera. The distance (1.95 instead of 2.65) is only chosen when a scene hands over a character with `s.play`.

## Hiding places and prompts

`w.hide(x, z, yaw, low, {r})` marks a spot (radius 1.3, height from the builder's current matrix). The "Hide" prompt only shows while `s.stealth` is true and the player is on foot and within 1.2 m of its height; the player is put exactly on the spot, facing `yaw`, crouching. `low` is stored but nothing reads it. If two spots overlap, the later one wins. In a scene: `await hideNow(s, 'Get out of sight of the windows')`, then `searchlight(...)`, or people with `new Watcher(s, actor, {range, ang, light})` and `patrol(s, actor, points)`.

`w.use` and `s.use` measure flat distance (1.7 by default) and allow 1.9 m of height: they do not check walls, so a prompt near a thin wall can be used from the next room.

## The levels

Marks are used by name in scenes (`s.actor('ray', 'stove')`, `s.go(goal, 'landing', 1.3)`); `yaw` is stored with them.

**House**, `house(v)`: `evening night day home dawn title`. Ground floor y 0, upstairs `w.obj.U` = 2.86, outside -0.55. Kitchen x -5..-0.9, z -4.2..-0.2; living room the same x, z -0.2..4.2; hall and stairs x -0.9..1.9; upstairs one children's room x -5..-0.9 (June z > 0, Toby z < 0, tape on the floor) and a landing. Behind the two closed doors x 1.9..5 is empty on both floors.
Marks: down `frontin hall phone dining stove sink backdoor living sofa stairs chairA..chairD`; up `landing kids kidsmid junebed tobybed desk dress window`; out `porch porchgirl walk gate street backyard`.
Objects: doors `front back`; points `table family phone bulb switchP`; `kitchenL porch` (lights), `dresser`, `moths`. Tags: `lamps uplamp desk nl porch porchspill tv`. The table is laid in `evening`, has breakfast on it in `day` and `home`, and is bare otherwise.

**Station**, `station(v)`: `night day final`. Lobby x -7..-2.4, booth -2.4..2.4, live room 2.4..7 (all z 0.4..4.6); corridor z -1..0.4; record library x -7..-0.6 and transmitter room -0.6..7 (z -4.6..-1); car park in front. Outside y -0.16.
Marks: `door lobby hallL hallR chair booth boothL window live table tableL tableR board parts couch lib rack breaker back backout lot van lamp3`.
Objects: doors `front back`; `recv mic table board parts breaker`; `vu vuL` (needles, 0..1), `onair` (light), `lot` (two lamps), `van`, `townL`, `mapTex`. Tags: `in desk gear onair lot`, and in `final` also `emerg moonin`.

**Archive**, `archive()`: one room x ±7.2, z ±5.2, door at (5.5, 5.2). Marks: `start stairs reader readside model map phone aisle cage gate mid box`. Objects: `door` (Door), `reader model map phone cage gate` (points; there is no gate mesh, the cage has a gap at x 4.3..5.2), `readerL`. Tags: `reader bad cage`.

**Dam**, `dam(v)`: three separate places.
`inside`: corridor x ±20.4, z ±1.4; rooms on its -Z side: lockers (door `d1`), breakers `d2`, Vale's office `d3` (closed), stores `d4`; control gallery on the +Z side above the turbine hall. Marks `entry locker lockerdoor breaker panel office officedoor ledger gallery galL galR stores lift`, patrol points `pA..pD gA gB`; objects `entry d1..d4` (doors), `marcus panel ledger plan lift`; tags `cor rooms office gal hall`; eleven hiding places.
`shaft`: ring walkway round the deep bell, tunnel at z -23..-9.7. Marks `door tunnel in console vale wren north east south west edge`; objects `bell bellK` (0..1 rings it) `ram water console door hum`; tags `deep console ring tun`.
`gate`: the road along the top. Marks `door start mid climb gate truckfar truckin truckstop`; objects `gates gateCol`; tags `flood crest`; four hiding places.

**Old Marrow**, `oldtown(v)`: `bell` (1951, the last evening), `flood` (1951, that night), `deep` (drowned), `hour` (drowned, the finale). One street along Z, church at +Z, floors of all buildings at y 0.35. You can enter:
- the Lindqvists', x -17.5..-8.5, z -30.5..-21.5: marks `lindgate lindporch lindhall phone parlour lindkit lindback lindout`; door `lindD`, `phone crank`, porch light `lind` (tag `lind`, off at the start);
- the school, x 8.5..18.5, z -6..2: marks `schoolgate schoolin schoolmid board desk schoolback schoolrear`; door `schoolD`, points `board desk`;
- the church: tower z 29..33.4, nave to z 48: marks `churchdoor tower rope ropeside ropeback nave pew`; `rope ropeP bell bellA bellV bellDrive`.

Street marks: `north hill street mid south green sign yardL sideL sideR behindS fakelamp`. Also `pop(n)` repaints the sign (`sign`, `signP` where it stands), `flood` is the water plane, `lamps` the five street lamps (tag `old`, made without the moth flag), `homes` the house fronts, `stills` an array for the people standing about. Ten hiding places, one more in `deep`. `wp(colour)` inside the level turns a paint colour into its drowned version. `still(w, x, z, yaw, seed, era)` (exported) stands one of the people there.

**Arcade**, `src/levels/shops/arcade.ts`, in `town(v)`: x 28.2..39.8, z -33.2..-20.2, open to the street. Marks `arcdoor arcin arcmid arcback`; `w.obj.arc` = `{cabs: [{l, p, n}], breaker}`; tag `cab`.

## Traps

- Outside buildings from `X.shop` and `X.house` are solid boxes. `X.shop(..., {open: true})` leaves out the box, the shop window and the door and builds only piers, sign and upper floors, so that an inside can go behind it; no level uses it so far. The arcade has its own front, in `src/levels/shops/arcade.ts`. Shops that can be entered are built with `src/levels/shops/shell.ts`: see `systems.md`.
- `phys.ground()` starts from `w.phys.height(x, z)`. A floor below ground needs `height` lowered over its area; an upstairs floor is a box.
- `N.shelf` with `kind: 'records'` makes one box per sleeve: the station's library is most of that level's triangles.
- The `key` of a material decides alone: two `mat(..., {key: 'x'})` calls with different options both give you the first one. The same goes for the key of `picture`, `paint` and `rug` (its key is made of `c1`, `c2` and `round`, not `c3`).
- World-shaping randomness goes through `rng(seed)`; `Math.random` would move the furniture every time.

# The picture: light, surfaces, air, water, sky, lens

A miniature on a table, lit by somebody who knows how, photographed on film. Most of it looks after itself: a level gives its numbers in
`w.env`, puts lamps, solid shapes and materials into the world, and the picture does the rest.

| File | What it does |
|---|---|
| `src/gfx/materials.ts` | `mat()`, `glow()`, `patch()`. `U`: the numbers every shader in the game shares |
| `src/gfx/textures.ts` | `RECIPES`: every painted surface, drawn once when the game starts |
| `src/gfx/light.ts` | `LightPool` (`E.pool`): sun, lamps, the lamp that throws a shadow, close-up light |
| `src/gfx/contact.ts` | soft dark patches under everything that stands |
| `src/gfx/bounce.ts`, `windows.ts` | rooms: light that comes back from the walls, daylight and shafts through the windows |
| `src/gfx/fx.ts`, `breath.ts` | what is in the air: leaves, dust, rain, silt, mist, halos, cones, moths, breath |
| `src/gfx/sky.ts` | sky, stars, moon, northern lights, the lake from above and from below |
| `src/gfx/mirror.ts` | what stands upside down in puddles and in the lake (high quality only) |
| `src/gfx/glass.ts` | windows with a room behind them, paper lanterns, rain on a pane |
| `src/gfx/film.ts`, `src/core/post.ts`, `src/gfx/lens.ts` | the film stocks, the last passes, where the lens focuses |

Try it: `?try=film`, `puddles`, `water`, `panes`, `moths`, `feet`, `surfaces`, `edges` (add `&stay` to walk about).

**A new level** needs `sky` or `bg`, `fog`, `hemi`, `post.stock`, and `cold` if people can stand outside in it. Rooms: put lamps where lamps hang, give the
windows a glass material, and leave the rest alone; `hemi` may be brighter than you think, because it is taken down where lamps do the work.
Then measure it: `node tests/light.mjs name:variant` tells how much of the picture is so dark that nothing can be seen in it.

## What a level says in `env`

| Field | Meaning |
|---|---|
| `post.stock` | the film: `plain slide night home works lake old` (see below) |
| `post.exposure`, `sat`, `contrast`, `shadow`, `high`, `lift`, `gain`, `vig`, `bloom`, `ca` | the grade. 1 is neutral, `#808080` is neutral for `shadow` and `high` |
| `post.shafts` | how far sun or moon reach through trees and mist when you look towards them, 0.5 |
| `sky.high` | thin cloud very high up, 0 to 1. `sky.cloud` is the lower kind |
| `sky.stars` | 0 to 1. Above 0.8 the pale band comes out |
| `sky.phase` | how much of the moon is lit, 0.24 |
| `sky.aurora` | northern lights, 0 to 1. A scene moves them with `E.sky.aurora(k)`. The season has them once |
| `wet` | 0 to 1. Above 0 there are puddles on everything flat; above 0.22 they mirror the street at high quality |
| `cold` | 0 to 1, or a function of the place: breath can be seen. `cold: (p) => (p.z > 4.2 ? 0.8 : 0)` is cold on the porch and warm inside |
| `wind` | how much leaves and grass move. Gusts come by themselves where leaves fly |
| `bounce` | rooms: how much light the walls send back, 1. The sky's even light (`hemi`) is taken down to 58 % where this works |
| `shafts` | rooms: how well the light from a window can be seen in the air, 1 |
| `floors` | rooms: how high the stories lie. Found by itself from the lamps, so only when it guesses wrong |

## Film stocks

One world, one film. `slide` October in the sun · `night` the street after dark · `home` anybody's rooms · `works` station, dam, archive, school, police ·
`lake` below the lake · `old` 1951, home movies, what somebody remembers · `plain` none. A stock is five numbers in `src/gfx/film.ts`: how the layers mix,
how much darker a strong color gets, how red light bleeds round a lamp, how strong and how large the grain is.

`E.tape = 1` makes the picture look as if it had been recorded off a television (lines, soft color, a slow band of trouble). For "previously" and
"next time"; put it back to 0. `settings.tape` leaves it on for good. `settings.shake` at 0 also holds the film still in the gate.

## Light

- **Lamps.** `w.light(x, y, z, color, strength, reach, {...})` as before. Right next to a lamp the light no longer grows without end: a bulb a hand
  from the wall makes a warm spot, not a white hole. `E.pool.steady` (the setting "Flashing lights") holds every unsteady lamp at 0.8.
- **Shadows.** The nearest lit lamp that hangs at least 1.9 m above you throws them, and hands over to the next one as you walk. It must be one
  that can be seen (`mesh`, `halo` or `moths`); `key: true` makes any light do it, `key: false` keeps one out of it. A level with its own `w.key` keeps that.
  That lamp is a point light and a spotlight in one place, and the shader (`twin`) sees to it that together they are exactly as bright as the lamp alone.
- **Patches.** Nothing to do. People, dogs, cars and everything with a solid shape get one. A solid that nobody can see should be `{ k: 2 }` or lower than 22 cm.
- **Rooms.** Nothing to do either, if lamps have walls round them and window panes use the material `iglass` (as `N.wall` does) or any name that
  starts with `iglass`, `shellglass` or `roomglass`. A sunny wall or a warm floor without a lamp: `w.light(x, y, z, c, i, r, { noPool: true })` exists only in the bounced light.
  When the lamps go out, the even light comes back up a little, as it does for an eye.
- **Faces** never burn out: people are held back by the material itself, whatever lamp stands next to them. `E.pool.face` is the soft light for close-ups.
- **`U.uExpo`** is the exposure right now, for a shader that has to know how bright it will look.

## Surfaces

`mat('asphalt')` and friends by name. What is flat (`asphalt concrete dirt pebbles sand`) can stand under water, and a road is mended and has tar in its
cracks without being asked. `fabric curtain carpet` have a nap. Cards that stand for leaves: `leaf: 'crown'` (every instance says which way is out of the
tree, attribute `aN`) or `leaf: 'flat'`, with `trans` for light from behind and `a2c: E.q.msaa > 0` for soft edges.

To paint a new surface add one entry to `RECIPES`: `tile` (meters that one picture covers), `bump` (relief) and `g`, the GLSL function `S surf(vec2 u)` that
gives color `c`, height `h`, roughness `r` and metal `m` for a place from 0 to 1. For chance use `h1` (one number), `vn` (soft noise), `fb` (layers of it), `wo` (cells),
`leaf`: they repeat at the edge of the picture, and `sin` tricks show lines. Look at it with `?try=surfaces&k=name`.

A surface is two pictures: the color, and one in which relief (red, alpha), roughness (green) and metal (blue) lie together. At high quality it costs 7 MB;
11 MB with `fine: true` (the relief at full size too, for stones and blades), under 3 MB with `half: true` (small tiles, nothing fine). At low a quarter of that.
All of them together stay under 170 MB, and under 45 MB at low. Use `half` unless you can see the difference.

Rounded edges (`r` in `b.box`) of painted metal and boards are worn: bare metal, or bare wood under the paint. Not where the material says `rough` 0.66 or
less: things that shine are looked after. `mat(kind, { worn: 0.4 })` for a little less of it, `worn: 0` for none.

## Air

```ts
const lf = motes(120, [26, 9, 26], { c: '#d98a3a', size: 0.09, vel: [0.7, -0.55, 0.25], swirl: 0.8, kind: 'leaf' });
w.scene.add(lf);
w.ups.push(() => lf.follow(E.cam));
```

`kind`: `leaf` (its own colors, and a gust now and then: `U.uGust` 0 to 1 for sound and anything else that should feel it), `rain` (with splashes, rings on
puddles and on the lake, drops on every `shopglass` and `glassdark` near the camera, `U.uRain`), `silt`, `dot`. Everything in the air is lit by the sky, the sun and the four nearest lamps.
In the town it rains on Wednesday (`town('day', 'wed')`): `w.obj.rain.on = false` ends it.

`new Moths(n, { size, glow, c })`, then `.centres(points, howManyEach)`: near they have wings with an eye spot, far off they are sparks that never get
smaller than the eye can hold. `path: [Vector3, ...]` lets them stream along a line.

## Water

`lake(w, d, { deep, sky, low, glit, chop, lamps })`, then `.fit(x, y, z, w.phys.height)` so that it knows where the shore is: it breathes at the edge and
wets the stones. `lake.ring(x, z, size)` for a drop, a stone, an oar. Fish make their own. Shore and pier are in the mirror at high quality;
`o.userData.noMirror = true` keeps a thing out of it, `userData.mirror = true` gets an instanced one in.

## Glass and paper

```ts
b.use(roomGlass({ shop: true, i: 1.6 })); // or { curtain: '#a8653a', c: '#ffcf8c' }; `own: 'name'` for a window with a switch
pane(b, x, y, z, w, h, 7); // room number 7 stands behind it
const m = paperLantern({ map, cells: [8, 5], sway: 0.1 }); // instances: color, `aCell`, `aOn` 0..1
```

Rain runs down shop windows and the dark windows of houses by itself. For any other pane: `b.use(wetPane())`, then the same quad again a little in front of it.

For a shader of your own there is `ROOM`: `vec3 roomAt(vec2 at, vec2 size, vec3 look, float n, float shop, vec3 lamp)` (needs `NOISE`).

## Low quality keeps

film, grade, grain, halation, patches (darker), bounced light, shafts through windows, puddles without a mirror, the sky, all of the air at 45 %.
It drops multisampling, corner shading, the roaming shadow, sun rays, the mirror and half the size of every surface and of every sheet of signs.

## Traps

- GLSL is not checked by the compiler. Take a picture after every change; an error in a shader is only a line in the console.
- Many pictures from one page: in the picture lab `window.__go('town:night', 'at=0,1.6,-12&look=...')` builds another level in the same page. Surfaces and
  shaders are there already, so the second level takes a fifth of the time.
- A copy of one of our materials (`m.clone()`) keeps the fog and everything else. A new `MeshStandardMaterial` has none of it.
- `mat(..., { key })`: the key alone decides. Two calls with one key and different options give you the first.
- The people's shaders replace pieces of ours by their exact text: `#define RIM`, `#define FUZZ` and the `#include <...>` lines must stay as they are.
- Do not judge light at full brightness of your screen only. `settings.bright` runs from 0.7 to 1.5.

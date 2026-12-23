# Performance: what things cost, what stays in memory, how to measure

`graphics.md` explains how a picture is made. This file is about its price: what one wall, one lamp or one person adds, what makes the game stop for
a moment, what is freed between levels, and how to find out. The limits are in the README, section 5. The numbers were measured at commit `ca3f95a`.

| File | What it decides |
|---|---|
| `src/core/engine.ts` | `E.q` quality, `E.dyn` automatic resolution, `E.tick` one frame, `E.setWorld` changing levels |
| `src/core/world.ts` | `World.dispose()`; `LightPool`, the fixed set of real lights |
| `src/gfx/builder.ts` | `Builder`: how static shapes join into draw calls |
| `src/gfx/materials.ts` | `mat()` is cached, `glow()` is not; `patch()` decides which shader a surface gets |
| `src/gfx/textures.ts`, `src/kit/signs.ts` | `tex(kind)`, `paint(key, …)`, `canvasTex(c)`: made the first time somebody asks |
| `src/actors/actor.ts`, `character.ts` | what a person costs and who is kept between scenes |
| `tests/perf.mjs` | the numbers for any moment of any scene |

## Where a frame goes

`E.tick(dt)` runs our own code (`E.step`), then draws the world into the shadow maps, draws it again into the picture, then does 12 (low) or 15 (high)
steps over the whole screen. The sun's shadow map takes everything with `castShadow` within 26 m; the torch and the level's `w.key` have a map each.

| Moment, high | Shadow draws | Picture draws | Triangles | Main thread | of it `E.step` |
|---|---|---|---|---|---|
| 1.2, town at dusk, 2 people | 264 | 368 | 485k | 12.4 ms | 0.7 |
| 2.2, town at night, 4 people | 252 | 241 | 536k | 11.2 ms | 1.0 |
| 6.0, Lantern Night, 11 people | 304 | 158 | 1,051k | 15.0 ms | 0.5 |
| 2.3, radio station, 4 people | 323 | 129 | 591k | 6.8 ms | 0.3 |
| 1.3, house, 2 people | 154 | 88 | 393k | 6.2 ms | 0.5 |
| 4.0, drowned town, 1 person | 117 | 56 | 162k | 4.3 ms | 0.2 |

At low the draws and triangles are within a tenth of this, and the main thread took 5.5 to 10 ms. Nearly all of that time is three.js walking through draw calls,
0.015 to 0.03 ms each.

## What one more thing costs

| Thing | Draws | Also |
|---|---|---|
| A shape pushed into `w.b`, in a material and map square already used there | 0 | its triangles, twice if it casts |
| A shape in a new material | 1 per map square, 1 more if it casts | see the next section |
| `X.streetLamp` | 4: bulb, halo, cone, patch of light | the post joins `w.b` |
| `X.window_` with `lit` | 1, and 1 shadow | each has a `glow()` of its own |
| `w.light(…)` | 0 | only a candidate for the pool's `E.q.pts` real lights; the town at night has 137 |
| A plant | 0 when its kind is already in that 30 m square | instances |
| `motes`, `mist`, `new Moths` | 1 for any `n` | `shafts(n, …)` is one draw for each shaft |
| A person, `s.actor(…)` | 6 to 10, again for every light that casts | `CAST` 31 to 45 thousand triangles, `folk(i, 86, 0.5)` 18 to 23 |
| `still(…)`, a baked person | 6 to 10, and again | 15 to 20 thousand triangles, no script |
| `lake(…)` | 1 | 51,200 triangles |

## How shapes join

`Builder` starts a new mesh for every new combination of material, `b.cast`, `b.recv` and map square. The square is the number in `new World(44)`: town 44 m,
shore 30, old town 26, everything indoors 0 (no squares). Colour is in the points, so a tint is free and an option is not:

```ts
b.use(mat('wood'), '#8a6a4a');                 // joins everything else in plain wood
b.use(mat('wood', { rough: 0.6 }), '#8a6a4a'); // another material: another mesh in every square
```

`mat()` gives the same material back for the same options. `glow()` makes a new one each time, so call it once and use it for all (`truck.ts`):

```ts
tl.use(glow('#ff3a22', 3.2));
for (const q of [-0.82, 0.82]) tl.box(q, 0.62, -2.72, 0.16, 0.1, 0.03);
```

What repeats but needs its own place, size or colour is an `InstancedMesh`. All 210 lanterns of Lantern Night are one draw (`festival` in `town.ts`):

```ts
const im = new THREE.InstancedMesh(lg, glow('#fff', 1.7, { map: lantern() }), n);
// for each: o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k, c.set('#ffd8a8'));
```

A `Builder` casts shadows from everything unless told not to. Thin, flat and glowing things go inside `const cs = b.cast; b.cast = false; … b.cast = cs;`, as in
`wires` (`ext.ts`).

## What makes a new shader

A shader is compiled the first time its surface is drawn, and the picture stands still meanwhile. A new one is needed when any of these differ:

- the options `sway`, `skin`, `nodeep` (on or off) and `wind`, `rim`, `trans`, `weave`, `fuzz` (each new *value* is a new shader);
- having a picture, normal map, emissive map or `alphaTest`; two sides; instanced or skinned; the surface itself or its shadow;
- **how many lights of each kind are in the scene.** `LightPool` never adds or hides one, it sets the strength to 0.

Colour, roughness, metal, bump and *which* picture make no difference. A scene has 19 to 46 shaders alive (`E.r.info.programs.length`). Compiled again every time:
three for the sky's soft light (`Sky.set` makes and drops a `PMREMGenerator` per level), and every surface in view when a `Truck` is added or removed, because
its headlamp (`lamp` in `truck.ts`) is a real light outside the pool.

## Textures and memory

| | Memory | Freed |
|---|---|---|
| `tex(kind)`: three pictures drawn by the graphics chip | 17 MB a kind at 1024, 4 MB at 512 (low) | never |
| `paint(key, w, h, f)`: once per key | `w × h × 4` in the page, a third more on the chip | never |
| `canvasTex(c)`: once per call | the same | by you |
| A person's clothes | 11 MB with `lod` 0.9 or more, 1.4 MB below, at every quality | see below |
| A person's shape | 0.7 to 1.9 MB | see below |

All textures together take 512 MB with the first level of the season and 627 MB with the last at high, 140 and 205 MB at low, clothes not counted.

**Changing levels.** `s.level(() => town('night'))` builds the new world, then `E.setWorld(w)` takes the lights, the sky and every actor out of the old one and calls its
`dispose()`. That frees the geometry still in the scene, except what is marked `geometry.userData.keep`, and calls `dispose()` on everything in `w.disposables`. So:

- `new Actor('june')` is built once and kept for the season (`builtCache`, `keep`), and so are things from `prop(name)`. `new Actor('guard2', look)` is built every time, and as it
  has left the scene by then, nothing frees it.
- What you remove or replace while the level is on, you free yourself: `m.geometry.dispose()`, as `cable` in `story/kit.ts` does with the tube it rebuilds 30 times a second.
- Materials and textures are not touched. `w.disposables.push(t)` is there for them; nothing uses it yet.
- `s.hook(f)` ends with the scene. Whatever you push into `E.hooks` or `E.late` yourself stays until you take it out.

Building takes this much script, in ms: town 210 to 320, shore 95 to 185, station 100 to 160, old town 65 to 165, house 35 to 45, archive and dam 15 to 25.
`E.setWorld` adds 20 to 100 and the first picture 15 to 100, not counting shaders.

## Slow things in the middle of play

| | On the test machine |
|---|---|
| Somebody from `CAST`, the first time they are needed | about 100 ms |
| Somebody with a `look`, every time | 50 ms at `lod` 0.7, 28 at 0.5 |
| `phys.path(a, b, r, lim)` along a street | about 1 ms |
| `phys.path` where the way round is long | 20 to 70 ms; `lim` is how many half-metre squares it may look at, 60,000 unless you say |
| `s.hunter(…)`, the first time in a level | 34 ms, then 6 shaders when it comes into view |
| The first use of a `tex(kind)` | a shader and three pictures |
| The first click or key (`A.unlock`) | 97 ms |

Make people, things and pictures straight after `s.level(…)`, before `s.fadeIn()`. Somebody who comes later can wait out of sight: `a.root.visible = false`.

## Quality

`E.init` reads it once: `?q=`, else the menu, else low on touch screens and high everywhere else. The table is in `graphics.md`. A new choice counts from the next load.

- Low changes resolution, textures, shadow size, lamps at once, corner shading and `dens`. It does not change draw calls, people, shadow distance or focus blur.
- For counts of your own use `E.q.dens`: `new Moths(Math.round(170 * Math.max(0.5, E.q.dens)), …)` in `town.ts`.
- The canvas is the window × `min(devicePixelRatio, E.q.px)` × `E.dyn`. A phone of 915 × 412 points gets exactly that many pixels at low, however fine its screen.
- On `auto`, `E.run` takes the middle of every 50 frames: under 38 a second `E.dyn` goes down 0.12 (to 0.55 at least), over 56 it goes up 0.06, and `Post` makes all its targets again. At the
  bottom and still under 30, corner shading goes off for good. A frame longer than 50 ms counts as 50, so below 20 a second the game runs in slow motion.

## Measuring

`Q=low node tests/perf.mjs "1.2@30" "6.0@100"` plays to that second and prints the next frame: `calls` and `triangles` for shadows, picture and screen steps together. `script` is
`E.step` alone; the light pool and all of three.js are not in it (1.2 says 0.27 ms). It fails only on page errors. `shots.mjs` with `lab=` prints calls for any view you name.

In a running game the console has `__g.E` (`E` on the lab page). What is in the level, by kind:

```js
n = {}; __g.E.world.scene.traverseVisible((o) => { if (o.isMesh || o.isSprite) { const k = o.isSkinnedMesh ? 'people' : o.isInstancedMesh ? 'plants' : o.isSprite ? 'halos'
  : o.material.isMeshBasicMaterial ? 'glow' : 'solid'; n[k] = (n[k] || 0) + 1; } }); n
```

For a script of your own, start from a copy of `perf.mjs`. `E.ff = 40; E.draw = false` runs ahead without drawing, and without the light pool: all lamps then look as they did at the
start. `settle(p)` from `lib.mjs` catches up and draws two good frames. Counts are exact. Main-thread times are those of a laptop from about 2020, and up to a third longer when
others use the machine. Graphics times mean nothing, because the tests draw in software.

`dist/index.html` is 1.45 MB (0.53 zipped): 1.25 MB of script, 0.19 MB of fonts, the rest is style.

## Traps

- A lamp that is off still costs its halo, cone and patch of light: the pool sets them to zero strength, not to invisible.
- People have `frustumCulled = false`. They are drawn behind your back too, in the picture and in every shadow map. Take away who is not needed: `a.remove()`.
- `w.ups` runs every function every frame, however far away the thing is. Check the distance yourself.
- `new THREE.Vector3()` in a per-frame function is what the browser stops to tidy up: 80 to 340 KB a frame, 700 with a `cable`. Keep one outside and `copy` into it.

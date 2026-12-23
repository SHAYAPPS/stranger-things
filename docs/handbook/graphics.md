# Graphics: how a frame is made, and how to add to it

| File | What it holds |
|---|---|
| `src/core/engine.ts` | `E`: renderer, quality levels, camera moves, the grade, the main loop |
| `src/core/world.ts` | `World`, `Env` (a level's light and weather), `LightDef`, `LightPool`, `applyEnv` |
| `src/core/post.ts` | `Post`: scene, corner shading, bloom, then one last pass for focus, colour and grain |
| `src/gfx/materials.ts` | `mat`, `glow`, `patch`, and `U`, the values every shader shares |
| `src/gfx/textures.ts` | `RECIPES`: each surface is a few lines of GLSL, drawn once into textures. `canvasTex` |
| `src/gfx/builder.ts` | `Builder`: all static shapes, merged per material |
| `src/gfx/fx.ts`, `sky.ts` | halos, cones, drifting specks, mist, moths; sky, lake, the lake seen from below |
| `src/kit/flora.ts` | trees, grass, fallen leaves |

## One frame

`E.tick(dt)` runs `E.step(dt)`: time, input, `E.hooks`, player, actors, `w.ups(dt, t)`, camera, `E.late`. Then it draws:

1. `pool.update(…)` hands the real lights to the lamps that matter most and moves the sun's shadow box.
2. The scene goes into a half-float target with a depth texture. No tone mapping: every material writes linear light, and 1 is not the limit.
3. Corner shading (`ao`): half size, 10 taps, radius 0.62 m, gone by 60 m. Then two blurs. It multiplies the whole picture, glows included.
4. Bloom: up to six halvings of what is bright. It fades in from 0.55 to 1.5 times `thresh`, judged by the strongest of red, green and blue.
5. The last pass: focus blur (or a small edge filter when there is no MSAA), corner shading, bloom, exposure, film curve (`aces`), saturation,
   split toning, contrast, gain and lift, vignette, gamma, grain.

`E.q`, chosen by `?q=`, the menu, or `auto` (low on touch screens, high on everything else):

| | px (cap on device pixels) | ao | msaa | pts (lamps at once) | sh (shadow map) | dens (plants, specks) | textures |
|---|---|---|---|---|---|---|---|
| low | 1 | no | 0 | 4 | 1024 | 0.45 | 512 |
| medium | 1.15 | yes | 0 | 5 | 2048 | 0.75 | 1024 |
| high | 1.6 | yes | 4 | 6 | 2048 | 1 | 1024 |
| ultra | 2 | yes | 4 | 8 | 4096 | 1.25 | 1024 |

On `auto` only the resolution moves afterwards (`E.dyn`, 0.55 to 1, checked every 50 frames), and corner shading is dropped at the very bottom.

## A level's light: `Env`

Every level sets `w.env` first thing. `E.setWorld(w)` applies it. This is dusk in town (`town.ts`):

```ts
dusk: {
  sky: { top: '#2c3a6a', mid: '#a86a84', low: '#ff9a5c', sun: [-0.96, 0.02, 0.28], sunCol: '#ffa060', sunSize: 0.5,
         cloud: 0.65, cloudCol: '#6a4a74', cloudLit: '#ff9a70', stars: 0.12 },
  fog: { c: '#7a5a78', sun: '#e88a5c', d: 0.0058, k: 0.045, y: 0, max: 0.88 },
  sun: { c: '#ff9860', i: 1.7, dir: [-0.92, 0.2, 0.34] },
  hemi: { s: '#7a80b8', g: '#54404a', i: 1.35 },
  env: 0.8, wind: 1, rim: '#54406a', amb: 'town',
  post: { exposure: 1.02, bloom: 0.58, sat: 1.1, contrast: 1.05, shadow: '#7c7898', high: '#96826e', vig: 0.44 },
},
```

- `sky` is drawn and also lights everything softly (`env` is how strongly). Without a `sky`, `bg` is the backdrop and the soft light comes from `hemi`.
- `fog`: `d` thickness per metre, `k` how fast it thins with height above `y`, `max` the most it may hide, `sun` its colour towards the sun.
- `sun.dir` points **at** the sun or moon. Its shadows cover 26 m each way around the player, or around what the shot looks at.
- `wet` 0 to 1 darkens and polishes everything, most of all what faces up. `rim` is the edge light on people. `deep` and `caus` are for under the lake.
  `interior` brings the play camera in. `face` sets the close-up light by hand.
- `post` is the grade. `E.grade(p)` fills the rest with defaults: exposure 1, bloom 0.42, thresh 1, sat 1.05, contrast 1.05, lift `#000`, gain `#fff`,
  shadow and high `#808080` (that grey means no tint), vig 0.42, grain 0.05, ca 0, ao 1, warp 0. It starts from the defaults every time, not from the last grade.

## Lamps

`w.light(x, y, z, colour, intensity, reach, opts)` adds a fixture and returns its `LightDef`. The end of `X.streetLamp`:

```ts
const l = w.light(0, 0, 0, o.col || AMBER, o.i ?? 78, 17, {
  mesh: bulb, halo: hl, cone: cn, decal: dc, tag: o.tag || 'street', moths: o.moths !== false, fl: o.fl,
});
l.p.set(bp.x, bp.y - 0.25, bp.z);
```

- A level can have hundreds. Only `E.q.pts` of them get a real light: the nearest to the player (in a shot, to what it looks at) or to the camera,
  less half their reach, divided by `pri`. All of them still show their `mesh`, `halo`, `cone` and `decal`, dimmed together. `noPool: true` never
  takes a real light.
- Switch with `w.setLights('street', false)` or `l.on = false`; it fades. `fl` flickers: `tube`, `fire`, `dying`, `tv`, `pulse`.
- **Only three lights cast shadows**: the sun, the torch, and one fixed spotlight per level, set before `E.setWorld`. From `house.ts`:
  `w.key = { p: V(-3.15, 1.86, -2.0), t: V(-3.15, 0, -2.0), c: C('#ffc684'), i: 4.5, ang: 1.12, r: 6 }`
- `E.pool.face` is the soft light off the lens. `s.close()`, `s.two()` and `s.shot({ glow })` place it; its strength comes from the level's `hemi` and `sun`.

Ready-made: `X.streetLamp`, `N.lamp(w, p, 'table' | 'floor' | 'ceil' | 'desk' | 'bare', o)`, `N.tube`.

## Materials and textures

`mat(kind, opts)` is the normal one: textured, fogged, tinted by the builder's colour, and shared by everything that asks for the same options.

```ts
const A = mat('asphalt', { bump: 0.45 });
b.use(mat(null, { rough: 0.7 }), '#1c1f1e');                    // no texture, just a colour
const sh = mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' });
```

Useful options: `rough metal color bump side emissive ei map normalMap alphaTest transparent opacity env decal` and, from `patch`, `wind` (foliage),
`sway` (hanging cloth), `trans` (sun through leaves), `rim`, `skin`, `fuzz`, `weave`, `nodeep` (no silt or ripples of light under the lake).
`glow(colour, strength, { map, transparent, add, side, opacity })` is unlit: bulbs, screens, neon. A strength above 1 blooms. Give your own
`MeshStandardMaterial` the fog and the rest with `patch(m, opts)`. A `ShaderMaterial` takes `uniforms: { ...U, … }`, includes `FOG_PARS` and ends with
`fogApply(colour, worldPosition)`.

A recipe is one entry in `RECIPES`. This is the whole of plaster:

```ts
plaster: { tile: 3, bump: 0.5, g: `float f=fb(u,46.,4),b=fb(u,3.,5);vec3 c=vec3(.84)*(.90+.12*f)*(.88+.18*b);return S(c,f*.6,.92,0.);` },
```

`u` runs 0 to 1 across `tile` metres and has to repeat. Return `S(colour, height, roughness, metal)`; the bumps are worked out from the height. Colour is linear, so
0.05 is dark tarmac and 0.84 white plaster. Helpers: `h1(p)` random, `fb(u, cells, octaves)` cloudy noise, `wo(u, vec2(cells))` cells (x nearest, y second, z a
number per cell), `ss` smoothstep. Whole numbers of cells keep it seamless. Lettering and pictures are painted instead: `paint(key, w, h, (g, w, h) => …)` in `signs.ts`.

## Shapes, plants, effects

- **Builder** (`w.b`): `use(mat, tint)`, then `box(x, y, z, w, h, d, { r, solid, uv })` (centred, bottom at y, `r` rounds the edges), `cyl`, `lathe`, `sphere`,
  `tube(points, r)`, `bar`, `quad`, `pic` (a picture facing +Z), `prism`, `surf(nu, nv, f)`. Place with `b.push().t(x, y, z).ry(yaw)` … `b.pop()`.
  Everything in one material and one map square (`new World(44)`: 44 m) becomes one draw call. `b.cast` and `b.recv` switch shadows.
- **Flora**: `const f = new Flora(w)`, then `f.maple(9.2, -14, { h: 9.5, seed: 3, pal: ['#d9651f', '#e8852a', '#c4481c'] })`, `birch`, `pine`, `bush`, `hedge`,
  `grass(area, n, skip)`, `litter(area, n, skip, near)`, and `f.done()` last. Areas are `[x0, z0, x1, z1]`. Counts are scaled by `dens`.
- **fx.ts**: `halo(c, size, o)`, `pool(c, size, o)` (a patch of light on the ground), `cone(c, r, h, i)`, `mist(n, area, y, size, c, op)`, `shafts(…)`,
  `motes(n, box, { c, size, vel, swirl, kind: 'dot' | 'leaf' | 'rain' | 'silt', op })`, and `new Moths(n, o)` with `.centres(points, perPoint)`.
- **Water**: `lake(w, d, { deep, sky, low, glit, lamps, chop })`, then `lk.fit(ox, oy, oz, w.phys.height)` for shallows and foam. It reflects the colours you give it, the
  sun, and up to 12 `lamps` (`[x, y, z, r, g, b]`); nothing else. `waterCeiling(y, size, colour)` is the surface seen from below.

## Camera and focus

`E.move({ from, to, look, lookTo, fov, dur, ease, hand, dof, range, track, ride })` is one camera move; scenes use `s.shot`, `s.close`, `s.two`, `s.over`.
Focus sits at the distance from the camera to `look`. `dof` is the strength (0.7 if you say nothing, 1 in `s.close`) and `range` how deep the sharp part is.
`E.shake`, `E.fovAdd` and `E.post.p.warp`, `.flash`, `.mono` are there for effects.

## Looking at it

`node tests/shots.mjs OUT a "lab=town:night&q=high&at=43,1.5,-13.5&look=33,1.9,-18.6&fov=58&cast=june,37.5,-15.2,-1.2"` prints draw calls, triangles and shader count
beside the picture. `&dof=1` adds focus blur. `?lab=…&live` in a browser keeps moving, with `window.E` to poke at. Also `sheet.mjs` and `perf.mjs`, see the README.

## Traps

- `glow()` makes a new material each time, so each one is a draw call. Keep it in a variable and reuse it, but a bulb that a `LightDef` dims needs its **own**.
- `mat()` finds a texture in the options by identity. With a freshly made one, pass a `key`; two different things must not share a key.
- `w.light(x, y, z)` goes through the builder's current `push/t/ry`. Halos and meshes you add to `w.scene` do not: use `b.world(x, y, z)`.
- `specks.follow(c)` copies a position. `E.cam.position` works. `E.cam` has no x, y, z of its own, and nothing is drawn, without an error: every level passes `E.cam` today.
- Trunks go into `w.b`, so plant before `w.build()`. Without `f.done()` there are no leaves and no grass. Anything built later needs its own `Builder` and
  `build(parent)`.
- The number of lights is compiled into every shader. Adding, removing or hiding a real `THREE.Light` recompiles all of them. Set its intensity to 0 instead.
- Contrast pivots at 0.18 in linear light, so above 1 it pulls everything nearly dark to pure black. Check night scenes with it.
- `THREE.DoubleSide` turns the normal round on the back of a face. Leaf and grass cards made to face up are lit from one side only.
- `X.strip` lifts a road above `phys.height` by `y` plus `crown` (0.05 unless you say). People stand on `phys.height`.
- Plain three.js materials know nothing of the fog, and the `fog` property of a scene is not used.
- Textures, recipes and `mat()` live for the whole session. Geometry in `w.scene` is thrown away with the level unless `geometry.userData.keep` is set.

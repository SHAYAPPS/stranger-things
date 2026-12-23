# People: bodies, faces, poses and hands

How a person is built from a description, moves, feels and holds things. Crowds and strangers: `townsfolk.md`. Cameras and `s.say`: `story.md`. Riding and hiding: `gameplay.md`.

| File | What it holds |
|---|---|
| `src/actors/character.ts` | `Look` (the description), `buildCharacter(look): Built`, hair, hats, extras |
| `src/actors/cast.ts` | `CAST`, `LOCALS`, `folk(seed, era, lod)`, `VOICE`, and the cloth painters |
| `src/actors/anim.ts` | class `Anim` (`a.an`): body modes, carrying, gestures, faces, eyes, hand IK |
| `src/actors/actor.ts` | class `Actor`, class `Bike`, and the things hands can hold (`P`, `prop`) |
| `src/actors/creatures.ts`, `truck.ts` | `Lamplighter`, `Dog`; `Truck` |

## Look: the fields

Only `h`, `skin`, `hair`, `top` and `pants` are required. Colours are CSS strings. H means a share of the height.

| Field | Meaning |
|---|---|
| `h`, `age`, `hk` | metres; under 14 builds a child: shorter legs, thin neck, eyes 18 % bigger and lower, small nose and mouth. `hk` is the head, H: 0.204 under 14, 0.178 under 20, else 0.17 |
| `build`, `sh`, `hip`, `belly`, `fem` | girth, shoulders, hips (all around 1); belly 0 to 0.05; 0 to 1 for waist, chest, narrower shoulders, thicker lashes |
| `eye`, `eyeR`, `nose`, `jaw` | iris colour; times the eye size; times how far the nose sticks out; times the width of the face at the chin |
| `skin`, `blush`, `lips`, `freckles` | `blush` tints cheeks, nose tip, ears and lids; `lips` is `#b5695c` unless given |
| `brow`, `browT`, `beard`, `stache` | brows take the hair colour unless given; `browT` is times their thickness; the other two are colours |
| `hair` | `{ s, c, c2, n }`. `s`: none wave bob bobr mop afro braids big short crop side bald bun pony. `c2`: second colour (the streaks of `big`). `n`: times the number of strands |
| `top` | `p` painter, `sp` sleeve painter, `fit` 0 to 1.5, `hem` (1 neck, 0 crotch, -0.42 knees), `sleeve` 0 to 1, `flare` H, `collar` crew shirt roll none (`v` and `lapel` draw nothing), `collarC`. A `hem` from 0.02 up is tucked in, with a belt, unless there is a skirt |
| `jacket` | `p sp fit hem sleeve collarC` as above; `open`, radians each side of the middle, narrower at the neck; `edge`, colour of a strip down both fronts; `collar`: fur flat hood stand none |
| `skirt`, `pants` | `{ p, len, flare }`, both H; `{ p, fit, len }`, `len` 1 reaches the ankle. With a skirt, `pants` are the stockings |
| `shoes`, `socks`, `gloves` | `{ c, sole, t }`, `t`: sneaker boot shoe; `socks` show only when `pants.len` is under 0.97 |
| `hat`, `glasses` | `{ s, c, c2 }`, `s`: beanie cap patrol (`patrol` is built exactly like `cap`, `sou` builds nothing); `{ c, tint, round }`, `tint` makes dark lenses |
| the rest | `phones: 'on' \| 'neck'`; colours `scarf pack tie ribbon`; switches `badge whistle`. `badge` also turns `bun` into a low bun with a fringe |
| `lod`, `seed` | 1 is full detail; below 0.9 the cloth is painted at 35 % and there are about half the strands. `seed` drives stray strands and painters |

**Painters** are `(g, w, h, r) => void` on a canvas, y 0 at the top: body and jacket 1024 × 512, sleeve 512 × 256, trouser leg 512 × 512, skirt 1024 × 256. The middle of the
canvas is the front, except on a jacket, where it is the **spine** and the front edges are left and right. `plain(c)` is all it takes:

```ts
export const plain = (c: string, a = 0.18): Painter => (g, w, h) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  shade(g, w, h, a);      // soft blotches, darker towards the hem
};
```

## How a body is made

`buildCharacter` makes 29 bones (`BN`) and one `SkinnedMesh` per material it needs: `cloth` (one painted sheet), `lining`, `skin`, `eye`, `hair`, `fuzz` (wool, rough hair), `trim`, `shoe`,
`gloss` (metal), `glass`. Skin, hair and trim take their colour from the vertices. Everybody gets materials and a cloth sheet of their own. Bone names end in L and R: `cl` collarbone, `up` upper
arm, `lo` forearm, `ha` hand, `th` thigh, `sh` shin, `ft` foot, `eye`, `lid`, `brow`; `mU mD mL mR` move the mouth. A hand is one stiff piece with four fingers and a thumb.

Three ways to add shape, all on `rig` inside `buildCharacter`, `hair` or `gear`:

- `rig.part(bone, material, (b) => …, colour)`: stiff things, modelled with a `Builder` whose origin is the joint. This is the whole belt buckle:
  `rig.part('hips', 'gloss', (b) => b.box(0, 0.042 * H, (bz + 0.001) * H, 0.024 * H, 0.016 * H, 0.004 * H, { r: 0.002 * H }), '#c9a24a');`
- `rig.loft(material, rings, segments, sheetPart)`: tubes that bend (torso, sleeves, legs). Each ring says which bones it follows.
- `rig.grid(material, nu, nv, (u, v) => ({ p, w, c }), flip)`: a free surface; `w` is `[['head', 1]]` or a mix of bones.

On the head, work in head units: y -0.5 is the chin, 0.5 the crown. `hs.p(angle, y, off)` is a point on the skull (`off` out from it; angle 0 is the nose, plus is their left), `hs.fz(x, y)` the face
in front of x; `hp(q)` turns head units into body metres. Hair is mostly `lock(a0, y0, a1, y1, width, { th, off, flick, c })`: one clump from here to there over a `cap(…)`.

## Actor

```ts
const june = s.actor('june', 'frontin');      // or new Actor('june').add(w).put(x, y, z, yaw)
june.hold('deck', 'L', 'deck');               // thing, hand, how the arms carry it
ray.face(june); ray.lookAt(june);             // the body turns; head and eyes follow. null lets go
ray.expr('sad'); ray.do('hug');               // face; one gesture
await s.walk(ray, 'walk', 1.9);               // or ray.walk(vec, speed = 1.4, nav = true)
```

| | |
|---|---|
| `put(x, y, z, yaw)`, `add(w)`, `remove()`, `finish()` | place at once; enter and leave a world; jump to the end of the walk |
| `walk(to, speed, nav): Promise<void>` | `to` is a point (finds a way) or a list of points (followed as given) |
| `follow = { a, d, off }` | keep `d` metres behind `a`, `off` to one side. `tag(a, b, d, off)` in `kit.ts` sets it, a `walk` ends it |
| `face(actor \| vec \| yaw \| null)`, `lookAt(actor \| vec \| null)` | a walk cancels `face`. `lookAt` lets go of anything more than 126° round, and lasts until the next one |
| `hold(name, hand, carry?)`, `drop(hand)`, `empty()` | `hold` returns the object; it is also in `held.L`, `held.R` |
| `headPos()`, `pos`, `yaw`, `speed`, `look`, `an`, `B` | `B.bones.haR` and the others are ordinary three.js bones you can hang things on |
| `parentAct`, `ground`, `root.visible` | with `parentAct` set the actor stops moving itself (a bike does this); `ground = false` ignores the floor |

## Anim: `a.an`

Every pose is worked out each frame as joint angles, then eased towards (`k`, 11; more is snappier). Set a field and leave it.

| `mode` | |
|---|---|
| `loco` | standing, walking and running by `speed`; `crouch` 0 to 1 on top |
| `sit`, `doze` | `seat` is the height of the hips over the floor (0.52, a chair). `doze` also takes `lean`, -1 to 1, the side they sag to |
| `kneel`, `curl`, `lie`, `still` | one knee down; knees to the chest; on the back; the slow sway of a Still |
| `bike`, `drive`, `float`, `crank` | `bike` is set by `Bike.mount`; no scene sets the other three |

| `carry` | Arms | Thing |
|---|---|---|
| `torch`, `lantern`, `bell` | right arm forward; `aim` 0 to 1 raises it | the thing of that name |
| `deck` | left holds the recorder, right the microphone; `aim` stretches that arm out | `deck` left, `micro` right |
| `phone` | hand to the ear by IK; the receiver itself hangs on the head | `hold('phone', 'R', 'phone')` |
| `mic`, `loop` | right hand under the chin; both hands on the aerial | `mic`, `loop` |

More: `hunch` 0 to 1 (arms drawn in if they carry nothing), `talk` 0 to 1 (mouth, small nods, restless arms), `tired`, `lookK` (how much `lookAt` counts).
Hands can be pinned to points in the world, as on the bell rope in ep1.ts: `wren.an.reach = { L: rp.clone().add(V(0.02, 0.2, 0)), R: rp.clone().add(V(-0.02, 0.05, 0)) }`.
Move the vectors if the thing moves; `wren.an.reach = {}` lets go.

**Gestures**, `a.do(name)`, with their seconds: nod 0.9, shake 1.1, shrug 1.3, point 2.2, wave 2, reach 1.1, low 1.4 (bend down), cover 3 (arms over the head), pull 1.6 (a rope), chin 3.4, flinch 1,
yell 1.8 (hands round the mouth), ring 0.9, offer 2.6 (both hands out). `hug cross hips hold type` stay until another gesture replaces them or `a.an.gesture = ''`. One at a time.
To add one, add a `case` in `gestures()`. `w(d)` eases in and out over `d` seconds, `a(bone, x, y, z)` adds to an angle, `this.mute(p, upper, lower, U, L)` takes an arm over:

```ts
case 'point':
  d = 2.2;
  k = w(d);
  this.mute(p, 'upR', 'loR', [-1.42 * k, -0.05, -0.12], [-0.12, 0, 0]);
  break;
```

Angles are radians round x, y, z. Arms and thighs swing forward with minus x; elbows bend with minus x, knees with plus x; spine, neck and head bow with plus x. Plus z lifts the left arm out,
minus z the right. `p.y` moves the hips up or down in metres.

**Faces**, `a.expr(name)`: neutral happy sad scared angry surprised worried smirk still asleep. A face is five numbers in the table `EX`: `bi` and `bo` raise the inner and outer end of the brows,
`lid` lowers the upper lids (minus opens them wide), `smile` lifts the corners of the mouth (minus drops them), `open` parts the lips. Both sides always do the same. A new one is a name in `Expr` and a row in `EX`.
Blinks (every 1.6 to 5.2 s; `still` every 9) and tiny eye movements happen by themselves. A look to the side is shared out: chest 0.14, neck 0.3, head 0.38, eyes 0.3 of the angle.

**Things to hold**: torch deck micro phone bell lantern loop mic key book fork mug. A new one is an entry in `P` in `actor.ts`, in metres, grip at the origin; `Actor.hold` is where it gets its angle in the hand:

```ts
mug: () => {
  const b = new Builder();
  b.use(mat(null, { rough: 0.3 }), '#b8412f');
  b.cyl(0, -0.05, 0.03, 0.036, 0.04, 0.09, 14);
  return b.build();
},
```

## Not people

- `new Bike('#3f7a72', { basket: true })`: add `b.g` to the scene, `b.put(x, y, z, yaw).mount(june)`. `sync(dt)` moves bike and rider (`E.player.ride`, `rideAlong` and `rideOff` call it); `lay()`, `dismount()`.
- `new Dog().add(w).put(x, y, z, yaw)`, id `moose`: `walk(to, v)`, `follow`, `sitT` 1 sits; `sniff`, `bark`, `wag`.
- `Lamplighter`, made by `s.hunter({ … })`: `openT` 0 a post, 1 unfolded; `hotT` 0 amber, 1 white; `go(to, v)`; `ring(p, R, t)` staggers it, `hear(p, loud)` calls it, `reachK` stretches for the catch.
- `new Truck().add(w).put(x, y, z, yaw)`: `lights(on)`, `beaconOn`, `hook` for a cable. Its windows are opaque and nobody is modelled inside.

## Looking at them, and what they cost

```bash
node tests/shots.mjs OUT a "view=cast&who=june,ray,f12&cy=1.3&cd=4&ry=0.4"                          # ry turns them; CAST ids and f<seed>, not LOCALS
node tests/shots.mjs OUT a "view=cast&who=ada&pose=mode:sit;expr:happy;carry:deck&cy=1.5&cd=1.4"   # any Anim field; the hands stay empty; a gesture is held at 0.7 s
node tests/shots.mjs OUT a "view=cast&beast=1&hot=0.5"                                             # the creature as a post and unfolded, June on a bike, two dogs
node tests/shots.mjs OUT a "lab=house:evening&at=-2,1.5,-1&look=-3,1.2,-3&cast=ray,-3,-3,0,sit"    # in a level: id,x,z,yaw,mode,y; CAST and LOCALS
```

A `CAST` body is 29 to 45 thousand triangles in 6 to 10 meshes, a `LOCALS` one 20 to 28 thousand in 7 to 9, and shadows draw most of it again: 15 people in view at high add about 210 draw calls and
960 thousand triangles. The quality setting does not change them. Moving one takes about 0.03 ms a frame; building one took 20 to 180 ms on the busy test machine.

## Traps

- One body per id. A second `new Actor('guard')` takes over the first one's. A look of your own (`twin('guard', 44)`) gives a new body, built from scratch each time.
- A reused body drops whatever hung on its hands, head and chest, and nothing else. Take off yourself what you hang on other bones.
- With a jacket, `top.sp` is never used: sleeves take `jacket.sp`, or else `jacket.p`, buttons and pockets included. Without one they take `top.sp`, or else `top.p`.
- `s.actor()` gives an existing body a fresh `Anim`: mode, face, carry, reach and everything else you set on the old `a.an` is gone.
- Nothing keeps people apart: the player and everybody else walk straight through every `Actor`. Only baked figures have a cylinder (`townsfolk.md`).
- A bone you turn by hand is turned back by the next `an.update`. Change `an`, or do it after the actors have moved, in `w.ups`.

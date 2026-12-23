# Speed

What the game may cost, how to see what it costs, and what to do when a place costs too much.
Nobody here can see a real graphics card. Everything in this page is _counted_: draw calls, triangles, megabytes, shaders, and the time a processor needs for our own code. Frame rates on real machines are not measured, and nobody should write one down.

## Before every commit that adds something to look at

```
node tests/count.mjs                        # every place, High and Low. Exit code 1 when a limit is broken
node tests/count.mjs --only=town:dusk       # one level
node tests/count.mjs --why=town:dusk/west   # what is drawn there, material by material
```

No browser, no build, no turn in the queue. The levels are built in plain Node and the game's own renderer draws them on a card that only keeps the books, so the numbers are the ones a browser would show.
One line stands for one place, seen in twelve directions: the worst picture of the twelve. What has changed since your last run is in brackets.

- **The town**: six places in the street where people really stand (`west`, `heron`, `square`, `east`, `shoreline road`, `alley`), and the middle of every shop that can be entered (`inside heron`).
- **Every other level**: ten of its marks, the worst for draw calls and the worst for triangles.
- **Lantern Night with everybody**, and what the people alone cost.

| Limit (one picture, with shadows and the lens) | High                        | Low      |
| ---------------------------------------------- | --------------------------- | -------- |
| draw calls                                     | 350                         | 350      |
| triangles                                      | 700,000                     | 250,000  |
| level code, first time                         | 2 s                         | 2 s      |
| different materials in one level               | 300                         | 300      |
| everybody on Lantern Night, on top             | 90 calls, 250,000 triangles | the same |
| lights that are not in the pool                | none                        | none     |
| canvases drawn onto themselves                 | none                        | none     |

`KNOWN` at the top of `tests/count.mjs` lists the places that were over when the limits were made, with the number they had: they may shrink, not grow. When yours is in it and is not over any more, take the line out.

## Nothing stands still while somebody is looking

A shader, a picture or a shape that the graphics chip sees for the first time costs a stop, from a hundredth of a second to several. So everything goes to the chip behind the black, and the black opens when it is there:

- `s.level(...)` holds the whole game (no time passes, nothing is drawn) until everything in the level is on the chip, also what is still hidden. That includes everybody whom the scene asks for later by name: `s.actor('ray', ...)` and `s.hunter()` are found in the scene's own text, and made ahead of time. Neighbors from `populate()` are made then as well, one body for each frame.
- `s.fadeIn()`, a cutscene that is skipped, `s.attempt()` and the title all open the black through `ui.fade`, which waits until the picture is steady: two seconds at most. Nobody misses the start of a scene: its clock stands still too.
- **What a scene cannot do without**: a thing that is made in the middle of it, with shapes or surfaces that are not in the level yet. Say so right after `s.level()`:

```
const w = await s.level(() => shore('grey'));
s.soon('truck');                      // Ray's truck comes later
s.soon(() => new Bike('#c8402c').g);  // or anything else that gives back a thing: it is made, sent to the chip, and hidden until the level closes
```

Test it (`npm run build` first; plain Node, no turn in the queue):

```
node tests/smooth.mjs        # all eight episodes with the automated player, about fifteen seconds of work each
node tests/smooth.mjs 2.0    # one scene, with the name of everything that came late
```

It fails when a picture brings a new shader, more than 1.5 MB of shapes or more than 3 MB of pictures while the black is open.

**Lamps.** The number of lamps in a level is part of every shader in it: one lamp more, and everything is made again. So no `new THREE.PointLight` anywhere. `w.light(...)` for lamps that stand somewhere; `w.beams.push({ o, i })` for headlights that shine forward from `o`, as the truck does. The engine complains in the console, and `count.mjs` fails, when a level has a lamp of its own.

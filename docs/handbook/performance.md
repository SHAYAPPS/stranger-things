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

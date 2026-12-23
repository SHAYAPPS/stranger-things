# Gameplay: controls, movement, puzzles, danger

What runs between two cuts, and its numbers. The verbs a scene uses (`s.go`, `s.use`, `s.mini`, `s.attempt`) are in `story.md`, people are in `townsfolk.md`.

| File | What it holds |
|---|---|
| `src/core/input.ts` | class `Input` (`E.input`): keys, mouse, gamepad and touch, all turned into actions, one stick and one look delta |
| `src/core/player.ts` | class `Player` (`E.player`): whoever you are now, on foot, bike, truck or four legs, and the camera behind them |
| `src/actors/actor.ts`, `truck.ts`, `creatures.ts` | `Bike`; `Truck`; `Dog` and `Lamplighter` |
| `src/story/director.ts`, `stealth.ts` | prompts, hiding, `hunter`, `attempt`, `fail`, the hint moth; `Watcher` and `patrol` |
| `src/story/kit.ts`, `mini.ts` | `bellTool`, `hideNow`, `searchlight`, `turners`, `rideAlong`, `scent`, `near`, `when`; `Mini` and the eleven puzzles |

One step, `E.step(dt)`: read the input; `E.hooks` (menus; the director with the scene's `s.hook`s, prompts and the creature's warning; a running puzzle); the player;
everybody else; `w.ups` (guards, the Lamplighter, moving parts); the camera; then `E.input.hit` is emptied.

## Controls

| `Act` | Keys and mouse | Gamepad | Touch |
|---|---|---|---|
| move: `mx`, `my` (forward is +) | W A S D, arrows | left stick | drag on the left half |
| look: `lx`, `ly` | mouse; with a button held if it is not locked | right stick | drag on the right half |
| `use` | E, Enter, left button while the mouse is locked | A | tap on the right half (lasts 0.06 s), or the Use button |
| `run` | Shift, held | RB, RT | push the left thumb past 1.5 times its ring |
| `crouch`, `light` | C or left Ctrl; F. On and off | B; Y | Duck; Light, there while `E.player.canLight` |
| `act`, the tool in your hand | R, right button | X, LT | Bell, there while `ui.hasBell` |
| `alt`, the hint moth | Q | LB | the moth |
| `pause`, `skip` | Esc or P; Space, held during a cut | Start; Select | II; Hold to skip |
| `up` `down` `left` `right` | arrows | d-pad | read by menus and `Wires` |

```ts
E.input.hit.has('act');      // pressed in this step
E.input.down.has('run');     // held
E.input.label('act');        // 'R', 'X' or 'Bell', for the device last used: E.input.dev is 'kb', 'pad' or 'touch'
ui.hint([['run', 'Run'], ['W A S D', 'Walk']], 5); // an Act turns into the right key. Other text is shown as written; touch translates it, a pad does not
```

A click on the picture asks for the mouse while `wantLock` is true. If the browser refuses, you drag to look and the left button is not `use`.

## The player

| `mode` | How it starts | Top speed, m/s: normal, `run` | Camera distance |
|---|---|---|---|
| `foot` | `s.play(june)` | under 1.56 m tall 2.35, 4.3; taller 2.2, 4.5; crouched 1.15 | 2.65, indoors 1.95 |
| `bike` | `E.player.ride(b)`, ends with `unride()` | 5.6, 8.4; backwards 1.2 | 3.6 |
| `truck` | `E.player.drive(tr)` | `tr.maxV` (13); backwards 3.2 | 7.4 |
| `dog` | `E.player.isDog(dog)` | 2.6, 5.2 | 1.55 |

In the drowned town (`env.deep`) feet are 14 % slower. On foot you climb steps of about 0.4 m and refuse drops over 2.2 m unless `w.noAuto`. Bikes and the
truck slide along what they hit and lose speed, without a sound. The camera swings back behind them 0.7 s after the last look. What scenes set:

| Field | Meaning | Put back by `s.play()` |
|---|---|---|
| `slow`, `maxV` | times the speed on foot (wading 0.62); a cap in m/s for foot and bike | yes |
| `frozen`, `lookOnly` | no moving and looking; with `frozen`, looking still works | yes |
| `crouch`, `light` | what they are doing now; `toggle(true)` puts the torch in the hand | yes |
| `canRun`, `canCrouch`, `canLight` | whether they may | **no**, not even in the next episode |
| `autoV`, `lead` | above 0: walks or pedals by itself; `{ p, r }`: cannot get further than `r` from `p`, a cable or a rope | no |
| `cy`, `cp` | where the camera looks. `E.player.cy = PI` turns it at once | yes, behind their back |
| `noise`, `hidden` (read) | 0 still, 0.12 crouched, 0.42 walking, 1 running; the hiding place they are in, or null | |

```ts
const b = new Bike('#3f7a72', { basket: true });   // ep1.ts
w.scene.add(b.g);
b.put(S.x, S.y, S.z, -PI / 2).mount(june);
s.play(june);                                      // first the person, then what they sit on
E.player.ride(b);
const stop = rideAlong(s, d, 1.5, 1.2);            // a friend's bike keeps up: 1.5 m to the left, 1.2 m back. stop() ends it
E.player.unride();                                 // when they are there
E.player.drive(new Truck().add(w).put(-28, 0.05, 41.4, PI / 2)); // as in ep3.ts. Nobody is drawn at the wheel; hide the driver's body
```

## Something to press

`w.inter` holds everything that can be used now. Each step the director picks one: closer than its `r` (1.7 m), between 1 m below and 2.8 m above the
player's feet, and of those the smallest `distance - 0.9 × (how straight ahead it is)`. `ui.prompt` shows it, `use` calls its `cb`.

- `s.use` and `s.all` add and remove their own. By hand: `w.use(id, p, label, cb, { r, hold, obj })`, `w.unuse(id)`. With `obj` the prompt follows a moving thing.
- `hold: 1.4`: the key stays down for 1.4 s; letting go runs it back twice as fast. The prompt looks like any other. On a touch screen only the Use button can be held.
- `s.want` is where the story wants you: `{ k: 'reach' | 'use' | 'mini' | 'free', p, r, id, auto }`. The verbs set it. The hint moth and the automated player go to `p`,
  a point or a function that returns one. Without a `p` the moth does not come. The `ride` option of `s.go` is stored and never read.

## Puzzles

A puzzle is a canvas over the picture. `await s.mini(new Toll({ need: 3 }))` freezes the player, runs it and gives back its result.

| Class | Played with | Options | In |
|---|---|---|---|
| `Rec` | look, hold `use` | `{ p, name, need: 3.2, dead, onRoll }` | 1.1 |
| `Bearing`, `Chart` | look, `use` when quietest, gives degrees; `use` folds the map up | `(p, name)`; `(n, from)` | 3.1 |
| `Tuner` | A D, or drag | `{ target, text, name, start, drift: 9, need: 6, others, onOther }` | 2.3 |
| `Wires` | pointer or stick, `use` turns a tile | `{ n: 5, seed, loads, source, title }` | 3.0 5.0 8.1 |
| `Winch` | hold `use`, let go before red | `{ len, hard: 1, at: [[0.35, fn]], rate: 0.05 }`: at 0.05 a second it takes 20 s | 3.3 |
| `Hum` | W S, or drag up and down | `{ need: 5, hard: 1 }` | 3.0 5.1 |
| `Film` | A D, `use` marks a page | `(pages, onFind)` | 4.1 |
| `Toll` | `use` on the downswing | `{ need, onPull, rate: 2.3, w, quiet }` | 1.0 8.4 |
| `Hold` | hold `use` for `need` seconds | `{ label, need, onK, meter }` | 2.3 8.2 |
| `Crayon` | rub with the pointer | `(spots, draw)` | 7.0 |

```ts
export class Hold extends Mini<void> {              // the type is what s.mini gives back
  k = 0;
  cls = 'low';                                      // '' middle, 'low' at the bottom, 'dimmed' over a darkened picture
  constructor(public o: { label: string; need: number; onK?: (k: number) => void; meter?: string }) {
    super(620, 176);                                // width and height in its own units, scaled to the window
    this.help = [['use', 'Hold']];                  // the line under it, same rules as ui.hint
  }
  step(dt: number) {
    this.on = (E.input.down.has('use') || this.held) && !this.ended;
    if (this.on) this.k = Math.min(1, this.k + dt / this.o.need);
    if (this.k >= 1) this.win(undefined, 0.8);      // result, and how long it stays up so people see that it worked
  }
  auto() {                                          // the automated player calls this until win()
    this.bot = 1;
    this.k = Math.min(1, this.k + 0.04);
  }
  draw(g: G) { /* 2D canvas, this.W by this.H, only while the picture is drawn */ }
}
```

`Mini` gives you `cx, cy` (pointer), `dx, dy` (dragged in this step), `click`, `held`, `t` (seconds) and `loop('hum', { v: 0 })`, a sound that ends with it. `cursor = true` draws an
arrow while the mouse is locked, `lookOnly = true` lets the camera turn. A press is `E.input.hit.has('use') || (this.click && !E.input.locked)`. A gamepad stick moves `cx, cy` only while
the mouse is locked: read `E.input.mx` and `my` too.

## Danger

**A person who looks**, `new Watcher(s, g1, { range: 9, ang: 0.6, eye: 1.6, light, onCaught })`, sees you within `range`, inside `ang` radians of where they face or within
1.5 m all round, with nothing solid between, unless hidden. `m` then fills by 1.15 × (1.5 - distance / range) a second, × 0.62 crouched, × 3 closer than 2 m. Walking or running
closer than 3.4 m adds 0.6, seen or not. Unseen it drains by 0.55. At 1 comes `onCaught()`, or else `s.fail('seen')`. The beam drawn by `light: true` reaches 0.62 × `ang` to each side.

**The Lamplighter**, `s.hunter({ at, yaw, state, run: 3.9, walk: 1.5, sight: 13, patrol })`, one per level. States, `L.set(…)`: `'post'` a street lamp, sees nothing, a sound wakes it; `'lure'`
leans over and sees, does not move; `'search'` walks its `patrol` or to what it last heard; `'hunt'` runs for you and catches at 1.15 m; `'stun'` staggers, then searches; `'script'` is yours:
`await L.go(p, 1.5)`, `L.openT` 0 lamp to 1 unfolded, `L.hotT` 0 amber to 1 white.

- It sees you within `sight` with nothing solid between (closer than 3.2 m always), unless hidden. Crouching makes no difference to it. `seeT` grows by 1 a second in front of
  it or within 4 m, × 2 within 6 m, × 0.25 behind it, and drops by 0.4 when it cannot see you. Above 0.8 it hunts, at 0 it searches. No upper limit: 5 s at 4.5 m, then 25 s more.
- `hunt` starts with `seeT` 0: further away than `sight`, or behind a wall, it is searching again one step later. 6.1 passes `sight: 60`.
- `L.hear(p, loud)` reaches 16 m × `loud`: running 12 m, a hand bell 29 m, walking nothing. `L.ring(p, R, t)` staggers it within `R`, and says whether it did.
- `L.target = null`: it takes no notice of you. `L.safe`: never catches, set in story mode and for the fast automated player.

**The rest of it**

- Hiding: `w.hide(x, z, yaw, low)` in a level file is a place 1.3 m around, offered as "Hide" while `s.stealth` is true (`s.hunter` sets it) and nothing else is in reach.
- Caught: `s.fail('lamp')` breaks every wait of the scene, `chat` too. Inside `s.attempt(async (n) => { … })` that means black for 1.5 s and the function again with `n + 1`. What is kept is
  what you keep outside it: 8.5 has `let step = 0;` before the `attempt` and `if (step < 1)` inside. `stealth`, `want` and `frozen` are put back; what the scene changed is not.
- `const off = bellTool(s, toby)`: `act` rings, 4.6 s apart; within 10 m it staggers the Lamplighter for 3.9 s, further off it calls it. `hideNow(s, goal)` waits until you are in
  any hiding place. `searchlight(s, L, from, to, look, 9.5, [0.24, 0.8])` sweeps the lamp past and catches whoever is not.

## Trying it

`dist/index.html?ep=5&sc=0` starts a scene. In the console: `__g.E.player`, `__g.dir()` (`.want`, `.fails`, `.lamp`), `__g.settings.story = true`, `__g.play(8, 5)`.
`?bot=1&watch=1&see&only=1&ep=5&sc=2` shows the automated player at a person's pace. Without `watch` nobody is ever caught, so a normal test run says nothing about danger.

## Traps

- A hunter, a `Watcher` or `s.fail` outside `s.attempt`: being caught ends the scene with "The tape jammed".
- `canRun = false` in one scene is still false in the next, whoever that is. Set the three `can…` switches after `s.play()` wherever running, crouching or a torch matters.
- `s.hook`, `when`, `patrol` and `bellTool` from a try that failed run on beside the new ones. `s.hook`, `when` and `bellTool` give back the function that stops them.
- A line that interrupts another is hidden at once: the end of the old one calls `ui.subOff()`. Look at barks that can overlap.
- `chat` during a ride is cut off by the arrival: lines still to come wait until the cut is over, and end with the scene.
- `ui.threat` keeps the last call of a frame, not the strongest: with two guards the glow shows one. `E.input.wheel`, `Player.stamina`, `pathLock`, `blockU`, `Watcher.asleep` do nothing.

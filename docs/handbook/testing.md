# Testing: the scripts, the automated player, and writing a test of your own

Every script drives the built game, `dist/index.html` of its own checkout, in headless Chromium without a graphics card. Nothing builds by itself: run
`npm run build` first. `npm test` is `node tests/playthrough.mjs`. Run them from the root of the checkout; `sound.mjs` reads `src/` from there.

| Script | What it does | Ends with an error when |
|---|---|---|
| `playthrough.mjs [1,2] [300]` | the automated player finishes these episodes, one page each, 300 s at most. `SC=2` first scene, `CAMS=1` lists shots with somebody in the way, `PAR=3` | a scene throws, the console shows an error, nothing changes for 45 s, or time is up |
| `sheet.mjs OUT name "3.1@*15" "3.1@20,45"` | pictures of real play at those seconds of the scene, joined into `OUT/name.jpg`. `W=640 Q=low COL=3 ROW=4 PAR=2 UI=0 MAX=24` | the page fails or the console shows an error |
| `shots.mjs OUT a "lab=…" b "view=cast&…"` | one still per query. `W=1280 H=720 PAR=2`, `SHEET=all COL=3` joins them | the same |
| `perf.mjs "6.0@60"` | draw calls, triangles, script time per step, geometries, textures, shaders at second 60. `Q=high PAR=2` | the console shows an error; the numbers are only printed |
| `menus.mjs OUT desk` (or `phone`, `end`) | title, how to play, settings, start, pause, episodes, title, a picture of each. `Q=low DPR=1` | a button is missing, covered or off screen; an error |
| `ending.mjs OUT` | 8.6 at a person's pace, credits, the shot after them, title | an error, or the save does not say `"done":true` |
| `sound.mjs [OUT]` | renders every sound without a picture and measures it; writes a WAV per cue into OUT. `PAR=4 SEC=…` | a sound is silent, distorted or throws |
| `plan-shots.mjs OUT [names]` | the pictures for `docs/plan`, from the list at its top (`'mini+3'`, `'play+11'`, `'say:words'`) | |

A note such as `moved past a snag at -52.0,0.0,10.6` in the output of `playthrough.mjs` is not a failure. It says where the automated player got stuck and was lifted on.

## tests/lib.mjs

```js
import { base, each, finish, open, settle, sheets, sleep } from './lib.mjs';
const p = await open('q=low&ep=1&sc=2', { view: { viewport: { width: 480, height: 270 } }, init: () => {}, arg: 0, log: 'name' });
p.errs;                  // strings: every uncaught error and every console.error so far
await p.close();         // closes the page and gives the slot back
await finish(1);         // closes the browser and the server and ends the process with this exit code
await each(jobs, 2, async (job, i) => {});   // two at a time
await settle(p);         // lights fade in, two good frames are drawn, then the game stands still: E.ff is 0 afterwards
sheets(files, out, 3, 4);                    // joins pictures of one size into out.jpg, out1.jpg …; needs python3 with Pillow
```

- `open` gives back a Playwright page (default 640 x 360) in a context of its own, so its `localStorage` is empty. `init` runs before the game does, with `arg`. `log` prints warnings and `LAB` lines.
- **Slots.** One open page is one slot, and there are as many slots as cores (2 to 5, or `SLOTS`) for the whole machine, all checkouts together. They are files in
  `node_modules/.cache/porchlight-slots` that hold the number of the process. `open` waits until one is free, without a limit and without a queue order. A slot whose process is gone is taken over.
- `BASE=http://…` tests a server that is already running instead of `dist/index.html`.

## What a page gives you

| In the page | |
|---|---|
| `__g` | `{ E, ui, A, V, play, title, progress, settings, EPISODES, dir() }`. `__g.play(4, 2)` starts scene 2 of episode 4, `__g.title()` leaves |
| `__g.dir()` | the running scene: `label` (`"4.2 Grade Six"`), `t`, `w` (its level), `want`, `goalText`, `fails`, `hooks`, `loops`, `lamp`; `null` on the title screen |
| `want` | what the player should do now: `{ k: 'reach' or 'use' or 'mini', p, r, id, auto }`. `p` is a point or a function that returns one |
| `__log` | one entry per finished scene, `{ e, i, n, ok, ms, t, fails }` or `{ ok: false, err }`; `{ done: true }` when the automated player has finished |
| `__bot` | `{ what, stuck, tele, dist, notes }`, only with `bot` |
| `__cams` | set it to `[]` before the page loads and the director notes every shot with somebody in the way (`CAMS=1`) |
| `__ready` | set by `?lab=` and `?view=cast` when the still is drawn |

| In the address | |
|---|---|
| `ep=5&sc=0` | start there, scenes count from 0. Without them the title screen comes up |
| `q=low` | `low`, `medium`, `high`, `ultra`. Without it: the setting, or `high` on a computer and `low` with touch |
| `bot=1` | the automated player. It goes on to the end of the season; `only=1` stops after the episode, `end=1` adds credits and title |
| `watch=1` | with `bot`: people talk, wait and get caught at a person's pace. Without it `s.fast` is on |
| `see`, `ff=4` | with `bot`: draw; steps per frame (30 without `see`, 1 with it) |
| `test` | keeps `auto` quality from changing the resolution |
| `lab=town:dusk&at=x,y,z&look=x,y,z&fov=46&cast=june,x,z,yaw` | one level, no story. Prints build time, draw calls, triangles |
| `view=cast&who=june,f12` | people on a turntable |

**Time.** One frame calls `E.step(dt)` `E.ff` times and then draws once if `E.draw`. With `ff` above 1 every step is 1/30 s; with 1 it is the real time since the last frame, at most 0.05 s.
`E.ff = 0` freezes the story and keeps drawing. `E.draw = false` is what makes a test quick: here a frame costs far more than thirty steps.

## The automated player (src/bot.ts)

It reads `want`, asks `phys.path` for the way over the real collision map, steers with `E.input.virt`, and presses `use`. For puzzles it calls `auto()`; papers it closes. It never skips a cut.
In `fast` mode (no `watch`) `fail()` does nothing, `s.doc()` is left out, `s.wait` lasts 0.12 s at most and a line 0.1 s, and the Lamplighter is `safe`. With `watch` it is caught like anybody else.
It does not wait for a guard to look away: in 5.0 it is seen three times and gets through, in 2.2 it is seen at the first gate every time and never does. Set `__g.settings.story = true` if you only want to get past them.
It uses `s.go`, `s.use`, `s.all` and `s.mini` by itself. A scene that waits with `s.until` has to say what to do: `s.until(() => !left.size, { k: 'use', p: () => nearest(), r: 1.2, id: 'cab' })`.

## A test of your own: real keys and a real mouse

```js
import { finish, open, settle, sleep } from './lib.mjs';
const p = await open('q=low&ep=1&sc=3', { view: { viewport: { width: 480, height: 270 } } });
const until = (f) => p.waitForFunction(f, null, { timeout: 180000, polling: 100 }),
  me = () => p.evaluate(() => ({ at: window.__g.E.player.pos.toArray(), cy: window.__g.E.player.cy })),
  look = (dx, dy = 0) => // a locked mouse only says how far it has moved; 100 to the right turns the view by about -0.23
    p.evaluate(([x, y]) => window.__g.E.input.el.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y, bubbles: true })), [dx, dy]);
await until(() => window.__g?.E.ready);
await p.evaluate(() => {
  window.__g.E.draw = false; // the story runs on, nothing is drawn
});
await until(() => window.__g.dir()?.w); // the level stands
await p.mouse.click(240, 135); // a real click: the sound starts and the mouse is locked
await p.keyboard.down('Space');
await until(() => !window.__g.E.cine && window.__g.E.player.mode !== 'none' && window.__g.dir().want);
await p.keyboard.up('Space');
const a = await me();
await look(100);
await p.keyboard.down('KeyW');
await sleep(2000);
await p.keyboard.up('KeyW');
const b = await me();
console.log('went', Math.hypot(b.at[0] - a.at[0], b.at[2] - a.at[2]).toFixed(1), 'm, turned', (b.cy - a.cy).toFixed(2));
await p.keyboard.press('Escape');
await until(() => window.__g.E.paused && window.__g.ui.menu);
await settle(p);
await p.screenshot({ path: `${process.argv[2]}/walk.png` });
if (p.errs.length) console.log('ERRORS ' + p.errs.join(' | '));
await finish(p.errs.length ? 1 : 0);
```

## Recipes

```js
await p.evaluate(() => window.__g.play(8, 4));                        // go there; the scene that was running ends with Cancel
await p.evaluate(() => window.__g.dir().fail('seen'));                // be caught: 'seen', 'light', or 'lamp' while there is a creature
await p.evaluate(([x, z]) => {                                        // stand somewhere
  const E = window.__g.E;
  E.player.pos.set(x, E.world.phys.ground(x, z, 40), z);
}, [2.6, 6.6]);
await p.evaluate(() => {                                              // from now on the running puzzle is window.__mini
  const o = Object.getPrototypeOf(window.__g.dir()),
    f = o.mini;
  o.mini = function (m) {
    return f.call(this, (window.__mini = m));
  };
});
await p.evaluate(() => {                                              // the tab is hidden, as far as the game can tell
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
});
await open('q=low', { init: () => localStorage.setItem('porchlight.progress', '{"ep":3,"sc":1,"seen":["1.0","3.1"],"done":false}') });
await open('q=low', { view: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } });    // a phone
const cdp = await p.context().newCDPSession(p);                       // memory: collect first, then read
await cdp.send('Performance.enable');
await cdp.send('HeapProfiler.collectGarbage');
const { metrics } = await cdp.send('Performance.getMetrics');         // JSHeapUsedSize, Nodes, JSEventListeners
```

- What is on the glass: every part of the interface is a child of `.ui`. These have the class `v` while they show: `.goal .sub .prompt .hint .note .mini .doc .ring .ept .save`. `.fade` is always there: `getComputedStyle(…).opacity` tells how black the picture is, and `ui.fadeV` where it is going. A menu is open while `ui.menu` is set.
- Sound: after a real click `__g.A.c.state` is `'running'`; `__g.A.bus.sfx.gain.value` (also `amb`, `voice`, `music`) is what the player hears of each group.
- Is something still running that should be over? Compare `E.hooks.length` and `dir().hooks.length` at the same point of the scene.

## Traps

- **A passing playthrough says nothing about danger, papers, timing, sound or keys.** In `fast` mode none of them happens, and without a click the page never has sound.
- **`setTimeout` keeps real time** while `E.ff` makes the story run faster. `play()` waits 0.42 s and `title()` 0.45 s, `fail()` and `attempt()` use it as well. Wait for a state, never for a number of seconds.
- `Dir.end()` sets `E.ff` back to 1 when a scene ends, unless it is `fast`. A script that wants to stay quick has to set it again and again, as `sheet.mjs` does.
- After `settle(p)` the game is frozen. Set `E.ff = 1` before you go on.
- After a click `p.mouse.move` left the view where it was (0.00). Use `look` from the example. If the browser refuses the lock (`E.input.locked` is false), the view turns while the button is held down.
- The build shortens the names of classes and functions, not of properties: `dir().hooks` works, `dir().constructor.name` does not, and an error reads `scene 5.2 The sum px`.
- An error inside a scene does not stop a person's page: it shows the menu "The tape jammed" and writes one `console.error`, which ends up in `p.errs`.
- Keep pictures small. The time goes into drawing: ask for `W=640` or less, and switch `E.draw` off between pictures.
- When the machine is full, the same test takes several times as long. If one fails with a time limit, run it alone again before believing it.
- `Target crashed` or `Target page, context or browser has been closed` in the middle of a test usually means that the system has killed the page because the memory was used up (`dmesg -T | grep -i killed`). The slots count pages, not memory. Run it again.

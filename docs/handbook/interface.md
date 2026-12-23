# Interface and controls

Everything that is written on the glass is plain HTML over the 3D picture, in one element `.ui` inside `#app`. Everything the player presses arrives as one of twelve words.
How scenes use goals, prompts and overlay games is in [story.md](story.md); this page is about the parts themselves.

| File | What it holds |
|---|---|
| `src/ui/ui.ts` | class `UI`, exported as `ui`: layers, prompts, documents, menus, settings, touch controls, credits. `h()` builds elements |
| `src/ui/style.css` | all of the look, with the fonts built in |
| `src/core/input.ts` | class `Input`, used as `E.input`: keyboard, mouse, pad and touch turned into actions |
| `src/main.ts` | title, pause, episode picker, how to play, "The tape jammed", `play(ep, sc)`, start-up |
| `src/core/engine.ts` | `settings`, `saveSettings()`, `store` (`localStorage` under `porchlight.*`; a blocked storage never throws) |
| `src/story/mini.ts` | `Mini`: overlay games drawn on a canvas |

## Layers

`ui.init()` makes one empty `div` for each of these. They are always there and get the class `v` while they show.

| z | Layer | Shown by |
|---|---|---|
| 1 | `edge` glow from where danger is | `ui.threat(v, hot, x, y)`, every frame; without a call it fades out |
| 3 | `touch` | made once, only on touch devices |
| 4 | `bar t`, `bar b` | `ui.bars(on)`, by `s.cut` |
| 5 | `goal` `hint` `prompt` `pov` | `ui.goal(text)` `ui.hint(rows, seconds)` `ui.prompt(point, label)` `ui.pov(name, colour, line)` |
| 6 | `sub` subtitles | `ui.sub(name, colour, text)`, `ui.subOff()` |
| 7 | `ring` skip bar, `save` moth | `ui.skipRing(0..1)`, `ui.saved()` |
| 12, 14, 15 | `ept` title card, `mini`, `doc` | `ui.ept(title, line)`, `ui.mini(canvas, help, cls)`, `ui.doc({...})` |
| 20 | `menu` | `ui.open(menu)`, `ui.back()`, `ui.close()` |
| 30, 31, 32 | `fade`, `note`, `cred` | `ui.fade(0..1, seconds, colour)`, `ui.note(text, small)`, `ui.credits(rows, seconds)` |
| 40 | `load` | `ui.load()` gives back `{ set(k, text), done() }` |

Three classes on `.ui` change several layers at once: `cine` (a cutscene: no goal, hint or prompt), `menued` (a menu is open: only bars, glow, save moth, paper, fade and credits stay) and `mining`
(an overlay game is open: subtitles move to the top, and the goal goes while somebody speaks). `ui.clear()` runs at the end of each scene and puts everything away except fade, menu and the save moth.

## Goals, hints, prompts

```ts
ui.hint([['W A S D', 'Walk'], ['Mouse', 'Look'], ['run', 'Run'], ['alt', 'Lost? Send a moth']], 12); // for 12 seconds
```

- The left word is an action (`use run crouch light act alt pause skip`: the key is worked out from the device in use), or a key written out. `'W A S D'`, `'W'`, `'A D'`, `'Mouse'` and so on become "Left thumb" and "Right thumb" on a phone; `'run+W'` makes two caps.
- Scenes set goals with `s.goal('…')`, which remembers the text and brings it back after a cutscene. `ui.goal` alone does not.
- **Prompts belong to the director.** Every frame `Dir.step()` looks at `w.inter` (filled by `s.use`, `s.all`, `w.use(id, p, label, fn, { r, hold, obj })`), takes the nearest one within `r` (1.7 m unless given)
  with a bonus for what the player faces, and calls `ui.prompt(point, label)`. Anything you put there yourself is gone a frame later. No prompt shows in a cutscene, in an overlay game or while a paper is up.
- `hold: 1.4` means `use` has to stay down for 1.4 seconds; letting go runs the time back at double speed.
- The key cap sits on the point and the label runs on to the right of it. The point is kept 90 px from the left, 200 px from the right, 70 px from the top and 130 px from the bottom edge, whatever the length of the label.

`ui.doc({ kind, title, date, body })` resolves when the paper is put down. Kinds: `typed`, `news` (with the masthead and the date), `hand`, `chalk`. In all running text `*word*` is stress.

## Menus

A menu is `{ el, back? }`. This is the pause menu, shortened:

```ts
ui.open({
  el: h('div', { class: 'panel' },
    h('div', { class: 'pause' },
      h('h2', {}, 'Paused'),
      h('div', { class: 'list' },
        ui.btn('Keep going', resume, { 'data-first': true }),
        ui.btn('Episodes', () => ui.open(tape())),
        ui.btn('Settings', () => ui.open(ui.settingsMenu()))))),
  back: resume,
});
```

- `open` stacks: `back()` returns to the menu underneath, and only the bottom one calls its own `back`. `open(m, true)` replaces. `close()` shuts them all.
- The keyboard starts on `data-first`, otherwise on the first button. Arrows, d-pad, Enter, E and A then work by themselves on every `button` and `input` in `el`. `ui.btn(label, f, { small: '…' })` also plays the sounds and wakes the audio.
- Opening a menu lets go of the mouse. `pause()` also sets `E.paused` and mutes; `resume` in `main.ts` undoes all three.
- `E.paused` stops the player, the actors, the director and overlay games. Hooks in `E.hooks`, the camera and the credits go on.
- `h(tag, attributes, ...children)`: `class`, `html`, `on…` functions, anything else as an attribute; `false`, `null` and missing children are left out.
- `.ui` lets every click through to the game. What should be clickable needs the class `on` or `pointer-events: auto`.

**A new setting** needs a default in `settings` (`engine.ts`; old saves are filled up from there), a row in `settingsMenu()`, and somebody who reads it. A row is
`range('shake', 'Camera shake', 0, 1, 0.1)` or `seg('subs', 'Subtitle size', [[1, 'Regular'], [1.25, 'Large'], [1.55, 'Huge']])`. Both save at once and call `ui.apply()`, which also runs at start-up
and hands values on: `subs` to the CSS variable `--sub`, `sens` and `invY` to `E.input`, volumes to `A.levels()`, `grain` to the picture.
`story` is read by `director.ts` and `stealth.ts`, `shake` by the engine, `unlock` by the episode picker, `quality` only when the game loads. `flash` is saved and read by nothing. `grain` has no row.

## Controls

`E.input.hit` has an action during the frame it went down (`hit.delete('use')` uses it up), `E.input.down` for as long as it is held.

| Action | Keys and mouse | Pad | Touch |
|---|---|---|---|
| `use` | E, Enter, left button while the mouse is locked | A | tap on the right half, Use |
| `run` | Shift | RB, RT | push the thumb past 78 px |
| `crouch` | C, left Ctrl | B | Duck |
| `light` / `act` / `alt` | F / R, right button / Q | Y / X, LT / LB | Light / Bell / the moth |
| `pause` / `skip` | Esc, P / Space | Start / Select | II / Hold to skip |
| `up` `down` `left` `right` | arrows | d-pad | |

Walking is `mx`, `my` (W A S D, arrows, left stick, left thumb), looking is `lx`, `ly` for this frame (mouse, right stick, right thumb). `dev` is the device used last: `'kb'`, `'pad'` or `'touch'`; `label(action)` names the key for it.

- **A new action** goes into the type `Act`, `KEYS`, the pad table in `poll()`, the three tables in `label()`, the list in `ui.keycap()`, a button in `ui.touch()` with a line in `touchState()`, and the key lists in `howto()` and `title()`.
- **Mouse lock.** `play()` and `resume` set `wantLock` and ask for it. `E.input.unlock()` drops both, so whoever calls it has to set `wantLock = true` and call `lock()` afterwards.
  Losing the lock while it is wanted (the browser's own Esc) counts as `pause`. Where a page may not lock the mouse, the player holds a button and drags to look, and a click asks again.
- **Touch.** The left half is a stick that starts where the thumb lands. On the right half dragging looks and a short tap is `use` for 60 ms. `touchState()` hides buttons that make no sense: Bell needs `ui.hasBell = true` (`bellTool` sets it), Light needs `E.player.canLight`.

## Overlay games

```ts
export class Hold extends Mini<void> {
  k = 0;
  cls = 'low';                         // at the bottom edge. 'dimmed' darkens the picture behind; '' does neither
  constructor(public o: { label: string; need: number }) {
    super(620, 176);                   // the canvas in its own units; it is scaled to the window
    this.help = [['use', 'Hold']];     // under the panel, same rules as hints
    if (E.input.dev === 'touch') this.help = [['Hold', 'Keep a finger on the panel']];
  }
  step(dt: number) {
    const on = (E.input.down.has('use') || this.held) && !this.ended;
    this.k = on ? Math.min(1, this.k + dt / this.o.need) : Math.max(0, this.k - dt * 0.04);
    if (this.k >= 1) this.win(undefined, 0.8); // the result, and how long the panel stays to show it
  }
  auto() { this.bot = 1; this.k = Math.min(1, this.k + 0.04); }
  draw(g: CanvasRenderingContext2D) { /* … */ }
}
```

- `cx`, `cy` is the pointer in canvas units and `dx`, `dy` how far it was dragged this frame, for a finger, a free mouse and a locked one. `cursor = true` draws an arrow while the mouse is locked;
  `lookOnly = true` leaves the camera to the player (`Rec`, `Bearing`). `this.loop(name)` is a sound that stops with the game.
- `held` is a finger or a free mouse on the panel; a locked mouse, keys and pads hold `use` instead, so ask for both, as above. A press of `use` counts as `click` only while the mouse is locked.
  For keys and pads without a lock do what `Wires` does: `if ((this.click && inn) || (i.hit.has('use') && !i.locked))`, and move a selection with `mx`, `my` and the arrows.
- Size on the glass: `min(W px, 94vw, 78vh * W / H)`. On an 844 x 390 phone a 940 x 640 panel is drawn at 0.48 of its size and a 620 px wide one with `cls = 'low'` at 0.65, so a 20 px letter ends up at 10 to 13 px.

## Title, episodes, saving

`play(ep, sc)` runs the season from one scene on. Before each scene it writes `progress` (`{ ep, sc, seen: ['1.0', …], done }`) and saves, also when an old scene is replayed; `Continue` starts at `ep`, `sc`.
The end of the season sets `done`, and from then on the title offers "Start episode one" and "Episodes". A scene that throws opens "The tape jammed" with restart and skip.
An error in a hook is outside of that: every frame stops at that hook, and nothing is said.
The name of the game is written in `index.html` (`<title>` and the description), `ui.load()`, `ui.credits()`, and four times in `main.ts` (cassette spine, logo, its `aria-label`, the page without WebGL). `.logo i::before` is the bulb over the i.

**Look.** Caprasimo for titles, Overpass 400/600/800 for everything you read, Courier Prime and Permanent Marker on paper. Colours: `--cream` text, `--dim` second text, `--lamp` what is active, `--ink` `--lake` `--teal` `--brick` `--paper`. `--edge` is the margin of the screen.
Small screens: rules for `max-width: 760px`, `max-height: 520px` (phones on their side) and `pointer: coarse`.

## Looking at it

```bash
node tests/menus.mjs OUT desk          # title, how to play, settings, play, pause, episodes. Or: phone
node tests/plan-shots.mjs OUT mini-deck mini-wires phone   # names from the list at the top of the file; 'mini+3' is 3 s into an overlay game
W=1280 node tests/sheet.mjs OUT a "2.2@6,20"               # real play with the interface; UI=0 leaves it out
```

In a page opened with `open()` from `tests/lib.mjs`, `window.__g` has `ui`, `E`, `play`, `settings` and `progress`: `__g.ui.doc({ kind: 'typed', body: ['…'] })` shows one thing by itself.

## Traps

- `fade`, `note` and `cred` lie above `menu`. A menu opened while the screen is black is there, and cannot be seen.
- While a menu is open, `ui.step()` empties `hit` every frame, so nobody else hears a press. The clocks of hint, name card and save moth go on.
- Hints and overlay help are written once. They do not change when the player picks up a pad; prompts do.
- Keys the game uses are taken from the browser, so Space does not press a focused button, and a held arrow counts once.
- `fmt` knows single stars only: `**1951**` leaves a star on the paper. `date` shows only on `news`.
- `isTouch()` is asked once, at the start, and is false on a laptop with a touch screen.
- On a phone the browser sends a `mousedown` after every short tap, and that sets `dev` to `'kb'` until the next finger lands. Do not decide anything lasting from `dev`; ask `isTouch()`.
- `rate(r)` of a sound loop needs `r` above 0. With the sound on, zero or less throws in every frame and the panel is never drawn. The automated player does not switch the sound on, so tests stay green.
- `ui.goal()` appears after 260 ms. Wait before taking a picture.
- `#app` swallows the right-click menu, over everything in `.ui` as well. Something new that can be left showing needs a line in `ui.clear()`.

# Story: how a scene is written

Everything that happens is TypeScript in `src/story/`. A scene is one `async` function that receives the director, always called `s`.
It builds a place, puts people in it, shows something, hands over the controls, waits for the player, and returns.

| File | What it holds |
|---|---|
| `ep1.ts` to `ep8.ts`, `index.ts` | one `Episode` each: `n`, `title`, `date`, `blurb`, `scenes`; and their order |
| `director.ts` | class `Dir`: the verbs below, prompts, the hint moth, getting caught; also `progress` and `save()` |
| `kit.ts`, `stealth.ts` | helpers shared by scenes; `Watcher` (somebody with a cone of attention) and `patrol` |
| `mini.ts` | the overlay games: a canvas over the 3D picture |
| `src/main.ts`, `src/bot.ts` | `play(ep, sc)` runs the scenes and saves; the automated player |

`play()` fades to black, makes a new `Dir`, awaits `run(s)`, ends it, saves, and goes straight on to the next scene, or to scene 0 of the next
episode. So a scene starts in the dark and fades itself in. `who` and `name` show in the pause menu and the episode picker. If `run` throws, the
player sees "The tape jammed" and can restart or skip.

## A whole scene (1.5, shortened)

```ts
{
  who: 'June',
  name: 'Twelve minutes past three',
  run: async (s) => {
    const w = await s.level(() => house('night'));             // the place
    const june = s.actor('june', [1.2, 0.02, 1.9], PI * 0.9);  // the people
    await s.cut(async () => {                                  // you watch
      s.shot({ from: [-0.35, 1.0, 0.2], to: [-0.15, 0.95, 0.45], look: [1.4, 0.75, 1.8], fov: 36, dur: 9 });
      await s.fadeIn(1.8);
      await s.say('june', 'Toby?', { whisper: true, after: 0.3 });
      june.put(1.0, 0, 1.3, 0.2);                              // where she stands when you take over
    });
    s.play(june);                                              // you play
    await s.use(V(0.6, 1.1, 4.1), 'Open the door', { goal: 'Somebody is at the door', r: 1.5 });
    w.obj.front.open(1.5);
    await s.fadeOut(1.2);
  },
},
```

**Places.** Wherever a position is asked for: a mark `'porch'`, `[x, z]` on the ground, `[x, y, z]`, or a `Vector3`. `s.pt(p)` turns any of them into a
`Vector3`; `s.up(x, z, h)` is `h` metres above the ground there. Yaw 0 looks along +z, `PI / 2` along +x. Marks are in the level files
(`grep -n "mark('" src/levels/house.ts`), and so is `w.obj`, the parts a scene may move: `w.obj.front.open(1.5)` / `.snap(1.5)` / `.close()`, `w.obj.pop(36)`.
Levels: `town` dusk night fest (late, final: unused), `house` evening night day home dawn title, `shore` gold fog grey night dawn,
`oldtown` bell flood deep hour, `station` night day final, `dam` inside shaft gate, `archive()`.

## The verbs

```ts
// people
const g2 = s.actor('guard2', 'alleyW', PI / 2, twin('guard', 44)); // id, place, yaw, look. id alone uses CAST or LOCALS in actors/cast.ts
s.get('posy');  a.remove();                              // find somebody; send somebody home
june.put(-2.05, 0, -1.65, PI);                           // x, y, z, yaw: at once, and stops any walk
june.face(wren).lookAt(w.obj.bulb);                      // body; head and eyes. lookAt(null) lets go
june.expr('smirk');  wren.do('point');                   // face; one gesture
june.hold('deck', 'L', 'deck');  june.empty();           // thing, hand, how the arm carries it
s.bg(s.walk(wren, 'walk', 0.8));                         // finds a way round things. 4th argument false: straight line. await it to wait
s.lights('lind', false);                                 // every light with that tag
const h = s.loop('static', { v: 0.02 });                 // a sound that ends with the scene. h.vol(v), h.stop(t)

// talk
await s.say('wren', 'They left on *Tuesday*.', { to: june, e: 'surprised', g: 'point', after: 0.7 }); // look at, face, gesture, pause
s.bark('ada', 'RUN!', { g: 'yell' });                    // say it and carry on. Also: radio, whisper, sad, name: 'The tape', dur
chat(s, [['toby', 'It sounds like a robot with a cold.'], ['june', 'It sounds like October.']]); // talk while the player walks

// watch
await s.cut(async () => { /* … */ });                    // bars, no controls; holding Space skips it. { skip: false } forbids that
s.shot({ from: [0.75, 1.5, 3.7], to: [0.72, 1.46, 4.3], look: [0.6, 1, 12], fov: 32, dur: 6, dof: 0.6, range: 5 }); // do not await it
s.close(wren, { ang: 0.25, d: 1.25, dur: 7 });           // one face. ang 0 is straight on, + is their left. push moves in
s.two(june, dez, { side: 1, dur: 6 });                   // both. side -1 is the other side of the line
s.over(wren, june, { dur: 7 });                          // past Wren's shoulder onto June
await s.fadeIn(1.4);  await s.fadeOut(1.2);
await s.note('Half past midnight', '', 1.8);             // card in the middle: line, small line, seconds
await s.title(EP1);                                      // the episode's title card, 4.8 s

// play
s.play(june);  s.pov('june', 'Twelve. Not waiting.');    // take over; the card that says who you are
await s.go('Down the alley', [-61.5, 7], 2.2);           // goal line (null keeps the last one), place, how near
await s.use('backdoor', 'Open the back door', { goal: 'Someone is at the back door', r: 1.6, h: 1 }); // hold: 1.4 = keep it pressed
await s.all([{ at: 'desk', label: "Take Wren's tape", r: 1.7, h: 0.85, f: () => june.hold('deck', 'L', 'deck') } /* … */], (n) => (n === 2 ? 'Get ready' : 'One more thing'));
await s.doc({ kind: 'typed', title: 'Annual reconciliation', date: 'C. Vale', body: ['**1958** Trapper. Assisted.'] }); // or news, hand, chalk
const bearing = await s.mini(new Bearing(T, 'Station')); // an overlay game; gives back its result
s.goal('Stay hidden');  await s.wait(0.8);
await s.until(() => !E.player.hidden, { k: 'free' });    // any condition, and what the automated player should do about it
const off = s.hook((dt) => { /* every frame */ });       // until off() or the end of the scene
when(s, () => E.player.pos.z > 29, () => chat(s, [['toby', "There's no bugs on it."]], 0.5)); // once, on the way
ui.hint([['run', 'Run'], ['W A S D', 'Walk']], 5);       // keys, for so many seconds
```

- Faces: neutral happy sad scared angry surprised worried smirk still asleep. Gestures: nod shake shrug point wave reach low cover pull hug cross hips
  chin hold flinch yell type ring offer. Bodies (`a.an.mode`): loco sit kneel lie curl doze still float crank. Things to hold: torch deck micro phone bell lantern
  loop mic key book fork mug. Arms: torch deck phone mic lantern bell loop, or `''`.
- `close`, `two` and `over` move aside when somebody stands in front of the lens; `CAMS=1 node tests/playthrough.mjs 3` lists the shots where they could not.
- `*word*` is the word the voice leans on. A line stays up 0.95 s plus 0.056 s a letter, between 1.5 and 7.2 s. Names, colours and pitch: `VOICE` in `cast.ts`.
- How people talk, so far. June: short, changes the subject ("*Ours.*"). Toby: numbered lists, polite to monsters ("One. I knocked. That was *polite*."). Dez: "Statistically".
  Wren: 1951 manners ("I expect", "I should think"), "keep up". Vic: radio patter over nerves. Ada: times and distances ("*Thirty yards*."). Ray: as few words as he can.
  Vale: courteous and exact ("*Doctor*."). Fern: "honey".
- Music: title town wonder sad hope final invest dread deep chase drive waltz credits; `A.music('hope', 3)`, `A.music(null, 2)`. Effects: `A.sfx('knock', { v: 0.7, p })`.
- Bikes, truck, dog: `new Bike('#3f7a72')`, `w.scene.add(b.g)`, `b.put(x, y, z, yaw).mount(june)`, `s.play(june)`, `E.player.ride(b)` … `E.player.unride()`;
  `E.player.drive(new Truck().add(w))`; `E.player.isDog(new Dog().add(w))`.

**From `kit.ts`:** `sit(s, a, 'chairA')`, `stand(a)`, `tag(toby, june, 1.5, 0.6)` follow (stop: `toby.follow = null`), `lampAt(w, p, colour, strength, reach, size)`,
`thing(w, p, (b) => …)` a small object, `inspect(s, p, lines)` a look at something, `glide(s, 1.6, (k) => …)` 0 to 1 over time, `near(p, r)`, `decal`, `car`,
`crowd(s, [[x, z, yaw, seed, gesture]])`, `rideAlong`, `rideOff`, `wave`, `mothsAt`, `oneMoth`, `scent`, `cable`, `letGo`, `turners`, `blackout`.

**Overlay games (`mini.ts`):** `Rec({ p, name })` aim and record, `Tuner({ target, text, name })` find a station, `Bearing(p, name)`, `Chart(n)` the map,
`Wires({ n, seed, loads, source, title })`, `Hum({ need, hard })`, `Winch({ hard, at: [[0.35, fn]] })`, `Toll({ need, onPull })` ring on the swing, `Film(pages, onFind)`,
`Hold({ label, need, onK })`, `Crayon(spots, draw)`. A new one extends `Mini<T>`: fill `help`, `step(dt)`, `draw(g)` and `auto()` (solve it), and call `this.win(value)`.

## Danger

```ts
await s.attempt(async (n) => {                           // n: how often they have been caught so far
  const w = await s.level(() => town('night'));          // build it all again, inside
  const g1 = s.actor('guard', 'yardB');
  /* the introduction: only if (!n), otherwise just fade in */
  new Watcher(s, g1, { range: 9, ang: 0.52, light: true });
  patrol(s, g1, [s.pt([-47.6, 19.8]), s.pt([-47.6, 12.2])], { v: 0.95, wait: 2.6 });
  s.stealth = true;                                      // hiding places now offer "Hide"
  await s.go('Cross the garden', 'yardA', 2.4);
});
```

`s.fail('seen')` (or `'lamp'`) ends the try: black, a second and a half, again from the top with `n + 1`. `s.hunter({ at, yaw, state: 'hunt', run: 3.7 })` brings the Lamplighter
(`L.set('post' | 'lure' | 'search' | 'hunt' | 'stun' | 'script')`, `L.ring(p, R, t)` staggers it, `L.hear(p)` calls it, `L.show(false)`); there is one per level.
`hideNow(s, goal)`, `searchlight(…)` and `bellTool(s, a)` (R rings) are in `kit.ts`. In story mode, and for the fast automated player, nobody is ever caught.

## Adding a scene, or a part of one

1. Add `{ who, name, run }` to `scenes`. Saves remember an episode number and a place in that list (`'3.1'`), so a scene put in the middle moves everybody's saved place.
2. Reuse a level, or add a mark or a variant to it. A part of a scene is just more lines: a second `await s.level(…)` in the same `run` changes the place.
3. Build. `index.html?ep=3&sc=1` starts there (scenes count from 0). Then `SC=1 node tests/playthrough.mjs 3`, and look: `node tests/sheet.mjs OUT name "3.1@*15"`.

## How the automated player gets through

It reads one thing, `s.want`, which the verbs set by themselves. `go` and `use` (`k: 'reach'`, `'use'`): it finds a path over the collision map, runs there, holds E. `all`: the
nearest one left. `mini`: it calls the game's `auto()`. `until(cond, want)`: whatever you pass, `{ k: 'reach', p: () => q, r: 1 }`; with `auto` it calls that too. **An
`until` without a want, or a place it cannot walk to, stops it.** Every third time it gets stuck it is moved past the snag, and the run prints a `note:`.
Normally `s.fast` is true: waits last 0.12 s at most, lines 0.1 s, papers are skipped. `watch=1` plays at a person's pace, and then it can be caught like a person: it walks
straight into the guards in 2.2 and 5.0, so set `window.__g.settings.story = true` from a script that uses it. `s.wait(s.fast ? 0.1 : 6)` keeps long pauses out of the tests.

## Traps

- **Skipping jumps over the shots, not the code.** After a cut people must be `put()` where play needs them; a walk still under way ends at its goal.
- `s.level()` empties the world: actors, lamps, `w.use()` prompts and the hunter from before are gone. Hooks and `s.loop()` sounds are not; stop them yourself, also inside `attempt`.
- The same id twice in one level is the same body. Give the second an id and a look of its own: `twin('guard', 44)`, `folk(12)`.
- One subtitle at a time: a new line cuts off the last one. In `all`, the other items wait until `f` is finished, but a `chat` started in `f` runs on and can be cut off by the next one.
- Every scene starts with a player who can run and crouch and has no torch. Say otherwise in the scene: `E.player.canRun = false`, `s.torch()`. `slow`, `frozen`, `lookOnly` and `light` are reset by `s.play()` too.
- In `use` and `all`, `h` (1 m unless given) is added only to marks and `[x, z]`. With `[x, y, z]` or a `Vector3`, y is the height of the thing itself. `g: ''` means no arm movement.
- `go` needs the player within 2.4 m of the right height, and never fires during a cut.
- No `setTimeout`: it ignores pause, skipping and the end of the scene. Use `s.bg(s.wait(0.5).then(…))`.
- Side business must not set `s.want`, or the hint moth and the automated player follow it. Use `w.use(id, p, label, fn)` and `w.unuse(id)`.

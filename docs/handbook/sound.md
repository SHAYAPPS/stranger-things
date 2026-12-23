# Sound and voices

Everything you hear is made in code while the game runs; there are no recordings. `A` (`src/core/audio.ts`) is the one object. The music has its own page, `music.md`.
**Nobody has listened to any of it yet.** It has been measured (loudness, length, spectrum, cost). `?try=sounds` puts everything on buttons, for a person with ears.

```ts
A.sfx('till', { p, v: 0.8, r: 1.1 }); // once. p where, v how loud (1 = as loud as that thing should be), r pitch or size: every effect listens to it
const l = s.loop('grill', { p, v: 0.6 }); // goes on until the scene ends. l.vol(v, sec) l.rate(r) l.at(p) l.dull(hertz) l.stop(sec)
w.sound('fridge', p, 'The refrigerator, thinking', { loop: 'fridge' }); // a thing that makes its own noise for as long as the level is open
w.sound('drip', p, 'The tap that Dad is going to fix', { every: [4, 11] }); // or now and then, never twice after the same time
```

**In a level, use `w.sound`.** It costs nothing while nobody can hear it, it is dull behind a wall, it runs down when the light with the same `tag` goes out, and June can record it:
the third argument is what she writes on the tape. More: `name` (the effect, if it is not called like the thing), `v`, `pitch`, `on: () => boolean`, `r` (how far it can be heard, usually worked out), `move(p, ear)` (it walks about).
Things of the kits bring theirs along: street lamps with their moths, fluorescent tubes, refrigerators, wall clocks, televisions, flagpoles, piers, laundry lines, telephone booths, the soda machine.
For a level that you do not want to touch there is a table, `src/core/sound/things.ts`: `[id, mark or '@name in w.obj', label, options, 'night rain' ...]`, with `if: (w) => boolean` for things that are not always there.
What the level itself has already under the same id, within fourteen meters, is left out of the table.

**What it costs.** Less than a quarter of a millisecond a picture. The desk has 39 nodes that are always there, a place 10 to 20 more, every thing that hums nearby about seven (six things at most, four on a phone). In a scene with music, steps and things nearby that makes 140 to 180, in the wildest seconds of the season 500. What takes longer is worked out before the first press, in little pieces, or on a clock beside the picture. Whatever a level started is gone with it.

**It cannot break the game.** Every call goes through one gate (`gate.ts`): a number that is none is left out, a place that is none is not played, an error is said once in the console. An unknown name is reported once and makes a small tick.

## Loudness

`v: 1` is right for the thing as it stands beside you; scenes make things softer, not louder. Measured in LUFS over the loudest 0.4 seconds, with the sliders where they are at first:
speech −18 (whisper, walkie-talkie at most 4 less), places −31 to −40, steps −34 (running −28), doors −26, hands and paper −28 to −36, bells and scares −15 to −20, everything together never above −12, buttons −30.
Whoever talks is always in front: places, effects and music step back by themselves. Do not turn anything down for a line.

## People

Voices are murmured, never words. `s.say('june', 'text', { e: 'sad' })` does everything. Directly: `A.say(1, text, seconds, { who: 'june', ... })`.

- **How**: `e` (a face from the scripts), `whisper`, `shout`, `aside`, `breathless`, `borrowed` (something else is using this voice: it never breathes in, it stresses nothing, it holds the last note).
- **Out of what**: `dev: 'radio' | 'phone' | 'pa' | 'tape' | 'tv' | 'car' | 'wall' | 'water' | 'can' | 'drivein'`; `radio: true` is the walkie-talkie. `far: 0..1` with it: how far away the other one is; from 0.5 words are lost.
- **Without talking**: `A.body('ray', 'sigh' | 'gasp' | 'laugh' | 'sob' | 'sneeze' | 'cough' | 'yawn' | 'hum' | 'swallow' | 'breathe' | 'effort' | 'yelp' | 'hey', { pos })`.
- **Mouths**: `A.mouth(id)` is how open a mouth is, 0 to 1; `A.lips(id)` adds its shape, −1 round to 1 wide. Both work without any sound. `A.hush(id)` ends a line.
- A new person gets a voice from their pitch and pace; a voice of their own is a line in `PRINTS` (`voice.ts`).
- **Somebody small who counts**, the only spoken words in the game: `const c = A.counting(4006, { p, v: 0.4 })`. `c.n`, `c.text` ("Four thousand and six."; '' is a crackle in the line), `c.amp` for a needle, `c.k` how far he is with it,
  `c.breakOff()` (stops in the middle of the next number), `c.stop()`, `c.from(n)`, `c.vol(v)`. Options: `dev` ('drivein' unless you say otherwise, 'water' through the deep bell, '' he is here), `loses: true` (wrong on purpose), `gap`, `next(n)`, `on(n, text)`.
  It counts on without any sound, so that a needle and a subtitle can show it. Where only the noise of it is wanted: `s.loop('counting', { from: 4006, p, v: 0.3 })`.

**What they have on their feet** comes from the cast. `A.shoes.toby = 'socks'` changes it until you delete it: `sneaker` `boot` `shoe` `heels` `socks` `bare` `wet` `paws` `cane`.

## Doors, telephones, glasses, the recorder

```ts
A.door('screen', 'shut', p); // wood heavy metal glass screen sauna shop car truck cupboard locker fridge gate hatch garage; open shut rattle thump burst
const f = A.phone(p, { each: (n) => ... }); // two seconds on, four off, until f.pick() (somebody answers) or f.stop() (they give up)
const g = A.glass({ p, on: () => ... }); // a drinking glass. g.sing(loud, semitones beside its note) every frame; g.k how far it swings, g.walked (cm); after a while it cracks
const e = A.headphones(true); // June listens: the world steps back, what she points at comes near. e.label e.focus (from 0.75 it is good) e.needle e.rough (hand noise)
const t = e.take(6); // what is on the tape now: a name and its settings, never the sound. A.playback(t, { p }) plays it from the deck
```

Anything can come off a cassette: `A.sfx('growl', { p, tape: true })`, `A.loop(..., { tape: true })`.

## The Lamplighter

Runs by itself wherever `w.obj.lamp` is one: it hums at 123 hertz (real street lamps: 120, and moths tap on them), everything that lives stops when it comes within twenty meters and begins again long after it has gone,
it sinks by a whole tone when a flash has hit it, and its glass sings higher the nearer it comes when it runs. While you hide you hear your own breath and heart, and the rest through a blanket.
`A.lamp.d` (meters), `A.lamp.hush` (0 to 1). A street lamp without moths (`l.moths` false) hums like it. Ask for the moments: `lampstep` `lampwake` `lamphunt` (in full only the first time in a level) `lampstun` `lamptap` `lamplose`.

## Bicycles

Tires (by the floor under them), the chain and the wind run by themselves for whatever the player rides. `A.loop('spokes')` is **the hockey card in Toby's spokes**, `rate(1)` = 24 spokes a second; one of the eighteen is bent, so it goes tr-r-r-tock, and nobody else's bicycle does that.
`A.sfx('flap')` is one single spoke, by hand. `bikebell` with `who` rings the note of its owner: June, Dez, Toby, Vic and Wren have one each (`OWN_NOTE`), and together they are the five notes (`BELLS`).

## Places and floors

`env.amb` and `w.zone(n, box, { amb })` say where you are; `town` and `shore` find out by themselves whether it is dawn, noon, dusk or night, and whether it rains (`env.rain`, or any rain in the picture). Rooms that only say `house` are looked up by level and zone in `places.ts`.
Each place has its beds, one small thing every 10 to 40 seconds, and its echo. A house keeps a little of what is in front of its door.

`silence` `shore` `shoregrey` `shoredawn` `shorenight` `fog` `dawn` `town` `noon` `dusk` `night` `rain` `old` `sundown` (the last evening of 1951) `fest` `drivein` `dead` `deep` `hour` `lyric` (full, and drowned) `flood` `dam` `shaft` `lift` `station` `diner` `hardware` `clocks` `video` `hobby` `barber` `records` `booth` `arcade` `lanes`
`classroom` `school` `schoolbreak` `office` `library` `gym` `police` `museum` `archive` `church` `cinema` `projection` `house` `whitlock` `attic` `cellar` `sauna` `loft` `loftrain` `garage`.

Floors (`env.surface`, `surf`): `wood` `planks` (hollow: pier, porch) `stairs` `tile` `lino` `concrete` `stone` `road` `gravel` `sand` `grass` `leaves` `mud` `wet` (road after rain) `water` `silt` `carpet` `metal`.

## For the one who starts the game, and for the settings

`await A.wake()` in the first press: the snap of a switch, a bulb, the night opening on the left and then on the right, and the theme whose first bell comes with the name (1.4 s). True if anything can be heard. `A.amb(...)` before it says where.
`settings.night`: quiet things louder, loud things softer, no deep notes. `settings.mono`: both ears get everything. After changing one: `A.levels()`. `A.sysVoice = true` reads lines aloud with the voices of the device.
**Words for sounds** (`settings.captions`): the table is `words.ts`; the interface sets `A.captions = (text, p) => ...` and shows them. They wait for the end of a sentence, never come twice within six seconds, and work without sound. `A.words.tell('the ice cracks', p, true)` for something special.

## Names

**Doors and lids.** `door` `shut` `slam` `gate` `creak` `knock` `latch` `rattle` (locked, tried) `screendoor` (June's: spring, slap, slap) `cardoor` `hood` `fridgedoor` `ovendoor` `cupboard` `drawer` `drawershut` `cabinet` (file drawer) `locker` `cell` `hatch` `garage` `lock` (a key turns) `bolt` `beads` (bead curtain) `curtain` `blind` `lid` `liftdoor`. Better: `A.door`.

**Switches and lamps.** `switch` `button` `click` `pop` (a bulb dies) `zap` `powerup` `powerdown` `pull` (chain) `breaker` `relay` `bulbin` (screwed in) `bulbping` `lampon` (relay, ping, gas) `lampoff` `tubeon` `neonon` `flash` (camera, and the whine after it) `keycard` `plug` `unplug`.

**Touched with a hand.** `metal` `wood` `pat` `rattle` `squeak`.

**Water and kitchen.** `splash` `plop` `drip` `bubble` `tap` `pour` `sip` `flush` `glass` (breaks) `glasscrack` `cup` `plate` `cutlery` `spoon` `salt` `crust` (a fork through it) `bottle` `bottles` (a crate) `cap` `ice` `clink` `toaster` `pan` `kettle` (Wren's five notes, a quarter tone flat).

**Shops.** `coin` `coins` `coinslot` `coinback` `shopbell` `till` `tillshut` `ding` `bag` `keys` `gumball` `scales` `stamp` `pricegun` `spin` (book rack) `snip`.

**Paper and writing.** `paper` `page` `crumple` `tear` `fold` `envelope` `mailbox` `letters` `pin` `staple` `tapestrip` `write` `rub` `marker` `crayon` `chalk` `chalktap` `wipe` `cards` `cardflip` `pack` `lick` `map` `sharpener` `type` `typebell` `carriage`.

**Tapes and records.** `tape` (goes in) `tapeout` `play` `stop` `rec` `case` `pencil` (winding a cassette) `tapeeaten` `needle` `needleup` `sleeve`.

**Hands, cloth, small jobs.** `pickup` `zip` `cloth` `snap` `bagdown` `match` `lighter` `puff` `lantern` `sweep` `rope` `knot` `chair` `sit` `springs` `crate` `ladder`.

**Tools and machines.** `winch` `crank` `hammer` `saw` `ratchet` `solder` `wire` `scrape` `hiss` `valve` `tumbler` `lever` `adding` `strain` (cable) `trip` (runs into it) `chain` `clank` `clunk` `buzz`.

**Clocks, and what beeped in 1986.** `tick` `strike` (one stroke) `cuckoo` `windup` `alarm` `watch` `smoke` `toy` `clockradio` `tone` `bleep` `beep` `vcr` `tvon` `tvoff` `channel`.

**Telephones, walkie-talkies.** `ring` (one ring: use `A.phone`) `receiver` (lifted) `hangup` `dial` `pulse` (`r` is the digit) `radio` (button pressed) `squelch` (let go) `static`.

**School and film.** `schoolbell` `filmbeep` `slidein` `carousel` `screenup` `filmflap` `arc` `splice`.

**Games.** `domino` `tumble` `marble` `marbles` `dice` `hoop` `pins` (all ten) `onepin` `gutter` `balldown` `bumper` `flip` `plunger` `tilt` `claw` `slush` `pops` `puck` `boing` `choo` `balloon` `throw` `catch` `whoop` `chatter`.

**Wheels.** `bikebell` `flap` `brake` `kickstand` `bikefall` `skid` `kerb` `horn` `start` `crash` `gasbell` `carpass` `ping` (engine cooling) `bus` `train` `foghorn` `noon` (siren).

**Animals and weather.** `bark` `whine` `sniff` `moose` (his opinion) `tag` `claws` `shake` `growl` `howl` `loon` `gull` `crow` `owl` `geese` `fish` `cat` `mouse` `moth` `fly` `thunder` `gust` `branch` `acorn` `whoosh`.

**Harbor and flags.** `swing` `flagrope` `signchain` `pier` `hulls` `rowlock` `anchor` `buoy` `awning`. **Under water.** `swish` `hull` (a boat goes over) `regulator`.

**People.** `breath` `heart` `cheer` `clap` `laughs` `ooh` `kids` `whistle` `hallsteps` (the nine steps of the town hall, and the loose one).

**Bells.** `bell` `deepbell` `handbell` `chime` `hum5` `reveal`. **Drama.** `boom` `thud` `rumble` `sting` `twang` `fail` `radiator`.

**Buttons.** `ui` `uiok` `uiback` `uino` `slide` `tab` `pause` `unpause` `saved` `check` `find` (the next of the five notes every time).

**Loops.** Weather `wind` `waves` `crickets` `leaves` `rain` `rainroof` `rainglass` `stream` `birds` `chorus` `traffic`; water `water` `drips` `fountain` `dockwater` `radiator` `deep`; what hums `hum` `tube` `streetlamp` `lamp` (the wrong one) `neon` `whir` `turbine` `furnace` `clock` `clocks` `fire`;
kitchen and shops `fridge` `soda` `slush` `grill` `coffee` `kettle` `laundry` `fan` `sewing` `clippers` `barber` `compressor` `keycut` `shaker` `printer` `arcade` `pinball` `lanes` `bowl`; radio and film `static` `carrier` `tapehiss` `groove` `rewind` `tv` `projector` `booth` `arc` `mimeo` `dialtone` `busy` `ringback` `alarm`;
people and animals `crowd` `murmur` `kids` `hum5` `purr` `hamster` `flies`; wheels `engine` `idle` `badcylinder` `carcool` `boat` `lift` `winch` `siren` `freewheel` `spokes` `chain` `tireroad` `tiregravel` `tireplanks` `tiregrass` `tirewet`; harbor `flag` `chainwind` `swingchain`; her note `glassring` `glasswalk`; hands `handling`.

## Adding one

- **An effect**: a line in one of the tables in `src/core/sound/fx/`: `name: [level, echo, (S, d, t, r, R) => {...}]`. `level` is LUFS (doors −26, hands −32), `S.knock(d, t, 'wood' | 'steel' | 'glass' ..., hertz, v)`, `S.nz` noise, `S.osc` a tone, `S.rub` something that sticks and slips, `S.spikes` crackle, `S.bub` a bubble. Multiply every pitch by `r`.
  Then `node tests/sound.mjs trim name` makes it as loud as its table says. Do not turn it up by hand.
- **A loop**: a recipe in `loops.ts` on the same workbench: `{ L: seconds, lv: level, f: (S) => ... }`. It is worked out once, away from the picture, and has no seam. Then `trim`. With hundreds of parts write `f: function* (S) { yield* S.many(420, (t) => ...) }`, or the picture stands still while they are put together.
- **An animal, a child**: `alive([[seconds, how high], ...], R)` (`fx/make.ts`) rounds the corners of a melody and lets it drift. Nothing that lives draws a straight line.
- **A place**: a line in `PLACES` (`air.ts`): beds with their level, small things with level, distance and pitch, the room that answers.
- **Words**: a line in `words.ts`, only if it tells a player something.

## Tests

`node tests/sound.mjs` measures everything against the plan. Parts: `fx` `loops` `places` `steps` `doors` `voices` `moments` `cost` `names`, one or several (`steps,doors`); a list of names after it: only those. `names` checks that every effect, loop and place that the code calls is there. `marks` builds every level and lists the noises whose mark is missing.
`node tests/sound.mjs season 3` plays a whole episode with the sound on, without a browser (it needs `tests/nodraw.mjs`): what is left running, what breaks, how many nodes, what it costs. No turn in the queue, two minutes an episode.
`tests/ear.mjs` is an ear for your own test: `await e.hear(4, "X.sfx('bell')")` says how loud, how long, how bright. `SOUND=1 node tests/playthrough.mjs` plays with the sound on; episode 2 always does.
Sandboxes: `?try=sounds` (the board), `?try=lamps` (find the lamp without moths with your eyes shut), `?try=ears` (headphones on, in June's house).

# Sound and voices

Everything you hear is made in code. `A` (`src/core/audio.ts`) is the one object. The music has its own page, `music.md`.

```ts
A.sfx('till', { p, v: 0.8, r: 1.1 }); // once. p where, v how loud (1 = as loud as that thing should be), r pitch or size (every effect listens to it)
const l = s.loop('grill', { p, v: 0.6 }); // goes on until the scene ends. l.vol(v), l.rate(r), l.at(p), l.stop(seconds)
w.sound('fridge', p, 'The fridge, thinking', { loop: 'fridge' }); // a thing that makes its own noise for as long as the level is open
```

In a level, prefer `w.sound`: it costs nothing while nobody can hear it, it goes quiet behind a wall, it stops when the light with the same tag goes out,
and June can record it: the third argument is what she writes on the tape. An unknown name is reported once in the console.

## Names

This list is a promise: you may call any of these today. The ones marked + are new and are being built in this order. Until one is there you hear a small tick.

**Doors and lids.** `door` `shut` `slam` `gate` `creak` `knock` + `latch` `rattle` (locked, tried) `screendoor` (June's: spring, slap, slap) `cardoor` `hood` `fridgedoor` `ovendoor`
`cupboard` `drawer` `drawershut` `cabinet` (file drawer on rollers) `locker` `cell` `hatch` `garage` (door on rollers) `lock` (a key turns) `bolt` `beads` (bead curtain) `curtain` `blind` (snaps up) `lid` `liftdoor`.
By material: `A.door('wood' | 'heavy' | 'metal' | 'glass' | 'screen' | 'sauna' | 'shop' | 'car' | 'cupboard' | 'locker' | 'fridge' | 'gate' | 'hatch', 'open' | 'shut' | 'rattle' | 'thump' | 'burst', p, v)`.

**Switches and lamps.** `switch` `button` `click` `pop` (a bulb dies) `zap` `powerup` `powerdown` + `pull` (chain) `breaker` `relay` `bulbin` (screwed in) `bulbping` `lampon` (a street lamp comes on: relay, ping, gas) `lampoff`
`tubeon` (fluorescent tube) `neonon` `flash` (camera, and the whine after it) `keycard` `plug` `unplug`.

**Water and kitchen.** `splash` `drip` `bubble` `glass` (breaks) + `plop` `tap` `pour` `sip` `cup` `plate` `cutlery` `spoon` (stirring) `salt` `crust` (a fork through it) `bottle` `bottles` (a crate) `cap` (crown cap, fizz) `ice` `toaster` `pan` `kettle` (five notes, a quarter tone flat) `flush` `clink`.

**Shops.** `coin` `shopbell` + `till` `tillshut` `coins` `coinslot` `coinback` (coin return) `ding` (bell on a counter) `bag` (paper bag) `keys` `gumball` `scales` `stamp` `pricegun` `spin` (order wheel, book rack) `snip`.

**Paper and writing.** `paper` `type` + `page` `crumple` `tear` `fold` `envelope` `mailbox` `letters` (a heap slides out) `pin` `staple` `tapestrip` `write` `rub` `marker` `crayon` `chalk` `chalktap` `wipe` `cards` `cardflip` `pack` (wax paper) `lick` `map` `sharpener`.

**Tapes and records.** `tape` (goes in) `tapeout` `play` `stop` `rec` `case` `pencil` (winding a cassette) `tapeeaten` `needle` `needleup` `sleeve`.

**Hands, cloth, small jobs.** `pickup` + `zip` `cloth` `snap` (press stud) `bagdown` `match` `lighter` `puff` (blown out) `lantern` `sweep` (one stroke) `rope` (under load) `knot` (pulled tight) `chair` (scraped) `sit` `springs` `crate` `ladder` `pat`.

**Tools and machines.** `winch` `crank` + `hammer` `saw` `ratchet` `solder` `wire` `scrape` (enamel) `hiss` (compressed air) `valve` `tumbler` (combination lock) `lever` `adding` `carriage` `typebell` `strain` (cable) `trip` (runs into a cable) `chain` `clank` `clunk` `buzz` `squeak`.

**Clocks, and what beeped in 1986.** `tone` `bleep` + `tick` `strike` (one stroke; `r` for a big or a small clock) `cuckoo` `windup` `alarm` `watch` `smoke` (alarm with a tired battery) `toy` `clockradio` `vcr` `tvon` `tvoff` `channel`.

**Telephones, walkie-talkies.** `ring` (one ring: use `A.phone(p)`, which rings two seconds on, four off, until you stop it) `dial` `radio` (button pressed) + `receiver` (lifted) `hangup` `pulse` (`r` is the digit, 1 to 10) `squelch` (button let go).

**School and film.** + `schoolbell` `filmbeep` `slidein` (glass slide) `carousel` `screenup` `filmflap` `arc` (carbon arc strikes) `splice`.

**Games.** + `domino` `tumble` (a run of them) `marble` `marbles` `dice` `hoop` (ring toss) `pins` `pin` `gutter` `balldown` `bumper` `flip` `plunger` `tilt` `claw` `slush` `pops` `puck` `boing` (horse on a spring) `choo` `balloon` `throw` `catch` `whoop` `chatter`.

**Wheels.** `horn` `start` `crash` + `bikebell` (`r`, or `who`: each of them has a note) `brake` `kickstand` `bikefall` `skid` `kerb` `gasbell` (hose at the pump) `carpass` `ping` (engine cooling) `bus` (brakes, door) `train` (far off) `foghorn` `noon` (siren).

**Animals and weather.** `bark` `whine` `sniff` `loon` `moth` + `moose` (his opinion) `tag` `claws` `shake` `growl` `howl` `gull` `crow` `owl` `geese` `fish` (jumps) `cat` `mouse` `fly` `thunder` `branch` `acorn` `gust`.

**Harbor and flags.** `swing` + `flagrope` `signchain` `pier` `hulls` `rowlock` `anchor` `buoy` `awning`.

**People.** `breath` `heart` `cheer` `clap` + `laughs` (a room) `ooh` (a crowd) `kids` (far away) `whistle` (somebody, five notes). With a person's own voice: `A.body('ray', 'sigh' | 'gasp' | 'laugh' | 'sob' | 'sneeze' | 'cough' | 'yawn' | 'hum' | 'swallow' | 'breathe', { p })`.

**Under water.** + `swish` `hull` (a boat goes over) `regulator` (a diver breathes).

**Bells.** `bell` `deepbell` `handbell` `chime` `hum5` `reveal`.

**The Lamplighter.** `lampstep` `lampwake` `lamphunt` `lampstun` + `lamptap` (it counts) `lamplose` (it has lost you).

**Drama.** `boom` `thud` `rumble` `whoosh` `sting` `twang` `static` `fail` + `radiator`.

**Interface.** `ui` `uiok` `check` `find` + `uiback` `uino` `slide` `tab` `pause` `unpause` `saved`.

### Loops: `A.loop`, `s.loop`, `w.sound(..., { loop })`

`wind` `waves` `crickets` `leaves` `fridge` `tube` `static` `carrier` `deep` `turbine` `engine` `crowd` `siren` `freewheel` `fire` `hum` `lamp` (the wrong one) `whir` `arcade`

- `water` (tap) `rain` `rainroof` (on tin) `rainglass` `drips` `stream` `fountain` `dockwater` `streetlamp` (with moths) `neon` `clock` `clocks` (forty) `grill` `coffee` `kettle` `fan` `soda` (vending machine) `slush` `tv` `laundry` `booth`
  `projector` `mimeo` `hamster` `sewing` `clippers` `barber` `compressor` `keycut` `shaker` (paint) `printer` `furnace` `radiator` `lift` `winch` `alarm` `arc` `rewind` `groove` (run-out) `tapehiss` `dialtone` `busy` `ringback`
  `bowl` (a ball rolls) `lanes` `pinball` `murmur` (a room talks) `kids` `badcylinder` `idle` `carcool` `boat` `spokes` `purr` `flies` `flag` `chainwind` `swingchain` `hum5` (somebody hums).

### Places: `env.amb`, `w.zone(n, box, { amb })`

`shore` `shorenight` `town` `night` `house` `station` `deep` `dam` `archive` `fest` `dead` `old`

- `dusk` `dawn` `noon` `fog` `rain` `sundown` (the last evening of 1951) `diner` `hardware` `clocks` `video` `hobby` `barber` `arcade` `records` `booth` `lanes` `classroom` `school` `office` `library` `gym` `loft` `loftrain` `garage` `cinema` `lyric` (full, and drowned)
  `projection` `drivein` `police` `whitlock` `museum` `church` `shaft` `lift` `sauna` `attic` `cellar` `flood` `hour`.

### Floors: `env.surface`, `surf`

`wood` `grass` `leaves` `gravel` `carpet` `metal` `water` `silt` `tile` `road` `concrete` + `planks` (hollow: pier, porch) `stairs` `lino` `stone` `wet` (road after rain) `sand` `mud`.
Shoes come from the person: `sneakers` `boots` `leather` `heels` `wet` `socks` `bare` `paws`. `A.shoes.toby = 'socks'` changes them.

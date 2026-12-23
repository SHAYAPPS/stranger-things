# Sound

Everything you hear is made in `src/core/audio.ts` by one global object, `A` (`class AudioSys`): effects, footsteps, loops, ambience,
murmured voices, the mixer and the score. There are no recordings. The score has its own page, `music.md`; this one is about the rest.

## What to call

| Call | What it does |
|---|---|
| `A.sfx(name, o?)` | Plays a one-shot now. Returns nothing and cannot be stopped. |
| `A.step(surface, run, p?, w = 1)` | One footfall. `run` goes from 0, walking, to 1. `w` is the weight. |
| `A.loop(name, o?)` | Starts an endless sound, returns its handle. In a scene use `s.loop(name, o?)`: the same, but it ends with the scene. |
| `A.amb(name)` | Changes the ambience, called a bed. `s.level()` does this from `env.amb`; nothing else in the game does. |
| `s.say(who, text, o?)` | Subtitle, moving mouth and murmured voice. Uses `A.say(...)`. |
| `A.music(name, fade?)`, `A.tension` | The score. See `music.md`. |
| `A.unlock()` | Creates or resumes the audio context. Only works inside a click, tap or key press. |
| `A.levels()`, `A.mute(on)` | Apply the volume settings; hush the world for the pause menu. |
| `A.frame(dt, cam, deep)` | `main.ts` calls it once a frame: ears to the camera, underwater filter, score clock, ambience timers. |

Options, all optional: `{ p, v, r, bus, rev, ref }`.

- `p`, a `Vector3`, puts the sound in the world. It is read once. Within `ref` metres (2.4) it is at full level, beyond that
  `ref / (ref + 1.15 * (d - ref))`: minus 7 dB at 5 m, 13 dB at 10 m, 20 dB at 20 m. Walls do not count and nothing is ever too far to play.
  Without `p` it sits in the middle of the head at full level. Only 33 of the 266 calls in the game give a `p`.
- `v` is the level (1). `TRIM` at the top of the file multiplies it again, to bring quiet effects up and loud ones down.
- `r` is the pitch, but only `click ui bell deepbell handbell chime breath bark bleep` listen to it. All others, and all loops, ignore it silently.
- `rev`, 0 to 1, is the send to the reverb. Every effect has its own default, from 0 (`ui`) to 1 (`deepbell`).
- `bus`: `'sfx'` (default), `'amb'`, `'music'`, `'voice'`: which fader it belongs to.

```ts
A.sfx('splash', { v: 0.8, p: sink });                // a tow hook goes into the lake over there
A.sfx('bell', { v: 0.9, r: 0.5, rev: 0.7 });         // the church bell: always r 0.5
const h = s.loop('static', { v: 0.02 });             // tape hiss
h.vol(0.05, 0.1);                                    // level, and how slowly to get there (time constant in seconds)
h.rate(1.2);                                         // speed and pitch
h.stop(0.4);                                         // fade out, then free it
```

## One-shots

| | |
|---|---|
| Interface and small things | `click ui uiok button switch pickup paper type check coin bleep` |
| House | `door shut slam gate knock creak ring crank dial glass pop drip` |
| Water, wind, weight | `splash bubble whoosh rumble boom thud` |
| Bells and notes | `bell deepbell handbell chime hum5 tone reveal` |
| Fear | `lampstep lampwake lamphunt lampstun sting fail heart breath` |
| Machines | `winch twang horn start crash powerdown powerup zap static` |
| Animals and people | `bark whine sniff moth loon cheer clap swing` |

No scene uses `shut heart whine static clap check swing`. An unknown name plays a short tick, without an error.

To add one, write a `case` in `sfx()`. `D(rev)` makes the output with this much reverb unless the caller says otherwise, `t` is now, `R()` a random number:

```ts
case 'thud': {
  const d = D(0.2);
  this.osc(d, t, 110, 0.2, 0.8, { to: 45 }); // where, when, hertz, seconds, level; slides to 45 Hz
  this.nz(d, t, 0.06, 0.3, { f: 400, q: 0.6 }); // where, when, seconds, level; noise through a band-pass at 400 Hz
  break;
}
```

`osc` options: `w` waveform, `a` attack (0.004), `to` end pitch, `det` cents, `hold` keeps the level up for 60 % of the time, `vib` depth in cents at `vf` Hz.
`nz` options: `k` `white|pink|brown`, `ty` filter type, `f` to `to`, `q`, `a`, `hold`. Both take the length before the level. Multiply pitches by `r` if callers may tune it.

## Footsteps

`w.surf = (x, z) => 'name'` tells a level's floor: `wood`, `grass` and `leaves` (the same), `gravel`, `carpet`, `metal`, `water`, `silt`, `tile`; anything
else sounds like a road. Without it `env.surface` counts. Scenes may replace it: `w.surf = () => 'water';` when the flood comes. It gets no height, so
upstairs sounds like the room below, and porches, docks and shop floors need their own rectangle.

```ts
w.surf = (_x, z) => (z > 4.6 ? 'road' : 'carpet'); // station.ts
```

The walk animation calls back at each footfall above 0.3 m/s. The director turns that into sound: the player at weight 0.8 (0.35 crouching) and in the
middle of the head, everybody else at 0.5 and at their feet. The dog has no footsteps.

## Loops

`wind waves crickets leaves fridge tube static carrier deep turbine engine crowd siren freewheel fire hum lamp whir arcade`. Any other name gives a soft rush.
`fire lamp whir` are not used. The handle is `{ vol(v, t), rate(r), stop(t), at(p), g, f }`; `f` is the filter of `static`, `engine` and `freewheel`.

- `at(p)` does nothing: a loop stays where it was started. The generator in episode 8 is the only loop with a place.
- `E.player` runs `engine` or `freewheel` by itself for what the player rides. Other people's bikes and trucks make no sound.
- Mini games use `this.loop(name, o)` (in `Mini`), which stops with the game.

## Ambience

| Bed | Made of | Now and then |
|---|---|---|
| `shore`, `shorenight` | waves, wind, leaves or crickets | a loon |
| `town` | wind, leaves, crickets | a far bark |
| `night` | wind, crickets, leaves | |
| `house` | fridge, wind | a clock tick each second, a creak |
| `station`, `archive` | `hum` or `fridge`, `tube` | a creak in the archive |
| `deep` | `deep` | creaks, bubbles, the bell |
| `dam` | `turbine`, `tube` | a drip |
| `fest` | crowd, wind | |
| `dead`, `old` | wind and hum; wind, leaves, a little water | |

To add one, write a `case` in `amb()`, give it a level in `BED`, and name it in the level's `env.amb`. This is `town`:

```ts
case 'town':
  L('wind', 0.13); // a loop and its level
  L('leaves', 1);
  L('crickets', 0.12);
  T.push(every(12, 30, () => this.sfx('bark', { v: 0.03, r: 0.7, bus: 'amb', rev: 0.8 }))); // every 12 to 30 seconds
  break;
```

Beds are one per level, have no place in the world, and do not change by themselves when you go indoors or when the power fails. Pass `bus: 'amb'` on anything a bed plays.

## Voices

`s.say()` looks the speaker up in `VOICE` (`src/actors/cast.ts`: name, colour, pitch `p`; the voice lies around 168 Hz × `p`) and shows the line for
`o.dur` or 0.95 s + 0.056 s a letter, at least 1.5 and at most 7.2. `A.say(p, text, dur, { radio, whisper, pos, sad })` then plays one buzz per group of
vowels, through two filters set for that vowel. Consonants are not heard; every buzz begins with the same soft tick. Stops and commas are pauses, a question mark
lifts the end, `sad` lowers the pitch a little, `whisper` uses noise, `radio` adds one band-pass at 1500 Hz. `*stress*`, `o.e` and `o.g` do not change the voice. The mouth moves on its own clock.

- In play a voice comes from the speaker's head, in a cutscene from the middle. Somebody who is not in `VOICE` gets pitch 1, grey and no name.
- "Read aloud" in the settings uses the device's own voices instead (`sysVoice`). These do not pass through the mixer.
- `A.hush()` stops only "Read aloud". The murmur of a skipped line plays to its end.

## The creature

`s.hunter()` in `director.ts` connects the Lamplighter: `onStep` plays `lampstep` (`ref` 5), `onState` plays `lamphunt`, `lampwake` or `lampstun` and sets `A.tension`.
It is silent between steps. What it hears has nothing to do with the mixer: `L.hear(point, loud)` reaches 16 m × `loud`, and the director calls it by itself only
while the player runs (12 m). `L.ring(point, radius, seconds)` stuns it. A sound that should draw it needs both: `A.sfx(...)` for the player, `L.hear(...)` for the creature.

## The mixer

```
sfx ───────────> low-pass (20 kHz, 1150 Hz when env.deep) ─┐
amb ─> dip ────> the same low-pass ────────────────────────┤
music ─> dip ──────────────────────────────────────────────┼─> out 0.9 > high-pass 30 Hz > compressor (-14 dB, 5:1) > speakers
voice ─────────────────────────────────────────────────────┤
every sound's rev ─> one reverb, 3.4 s, x 0.55 ────────────┘
```

Faders: music `settings.music * 0.8`, effects `settings.sfx`, ambience `settings.sfx * 0.85`, voices `settings.voice * 2.5`. `dip` halves music and ambience while
somebody talks. The reverb send leaves before the faders, so a fader at zero, the pause and the underwater filter do not reach it. Nothing holds back peaks above full scale.

## Measuring

`node tests/sound.mjs` renders every effect, floor, loop, bed and the voice without a picture, at the middle level the scenes use, and flags silence, distortion
and beds that would drown speech. New names are found by themselves (cues: see `music.md`). Loudest 0.4 s, in its decibels, to match new sounds against:

voice -27 · `bell` -17, `boom` -19, `lamphunt` -21, `deepbell` -22, `ring` -22 · `knock` -24, `slam` -24, `splash` -31, `door` -37, `switch` -40,
`creak` -47, `moth` -49 · steps -35 (wood) to -44 (carpet), `lampstep` -34 · beds -31 (`shore`) to -42 (`station`) · `ui` -51, `uiok` -32.
To hear one in the running game, type `__g.A.sfx('loon', { v: 0.5 })` in the browser console: `window.__g.A` is the live system.

## Traps

- Before the first click there is no sound. `amb` and `music` remember what was asked and start then; `sfx`, `step` and `say` are lost, and a `loop` asked for too early stays silent.
- The pause shuts the effects fader, and menu sounds use it. Changing any setting calls `A.levels()`, which opens the faders again even while paused.
- Chances per frame depend on the frame rate. For something every few seconds use a timer in `s.hook((dt) => ...)`.
- Bass is lost on laptops and phones. `lampstep`, `rumble`, `boom`, `thud`, `heart`, `fridge` and the bed `deep` have nearly all of their energy below 250 Hz.

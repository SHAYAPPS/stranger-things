# Music

The score lives in `src/core/score.ts` (`class Score`), on top of the sound system in `src/core/sound.ts`; the one global object is `A` (`src/core/audio.ts`). There are no recordings.
A cue is a function that is called once per beat and starts oscillators. Everything below is private to that class except
`A.music()`, `A.tension` and `BELLS`, so new cues and instruments are written inside it.

## The pieces

| Name | What it is |
|---|---|
| `BELLS` = `[69, 76, 74, 71, 72]` | Wren's five notes, A E D B C, as MIDI numbers. In 3/4 they fall on beats 0, 2, 3, 5, 6. |
| `CUES` | The table of cues: `name: { b, rev?, f(i, t, g, b) }`. |
| `CUE` | How loud each cue is. A cue missing here plays at 0.85. |
| `music(n, fade = 1.6)` | Changes the cue. `null` is silence. |
| `seq()` | The clock. `A.frame()` calls it on every drawn frame; it plays all beats that start in the next 0.22 s. |
| `tension` | A number from 0 to 1 that `dread` and `deep` read on every beat. |

## Playing a cue from a scene

```ts
A.music('sad', 2); // fades out whatever plays, starts "sad" from its first beat
A.music(null, 3); // fades to silence
```

- Asking for the cue that is already playing does nothing: it carries on.
- A cue outlives its scene. `Dir.end()` resets `A.tension` to 0 but does not stop the music. A scene that wants silence says so.
- `fade` is not a length but a slope. The new cue is at 95 % after about 0.9 × `fade` seconds, the old one at 5 % after about the same time.
- The first beat comes 0.15 s after the call, while the fader is still opening. At that moment it is 13 dB down with `fade` 2, 16 dB with 3,
  20 dB with 5 and 2 dB with 0.3.
- Before the first click or key press there is no audio. `music()` then only keeps the name in `A.want.music`, and `unlock()` starts it
  with the default fade.
- An unknown name fades the old cue out and starts nothing, without an error.
- `grep -n "A.music(" src/story/*.ts` lists every change in the season.

## The cues

| Cue | `b`, seconds a beat | Metre, key | Repeats exactly after |
|---|---|---|---|
| `title` | 0.78 | 3/4, A minor | 24 beats, 18.7 s |
| `town` | 0.5 | 3/4, C major, the five notes moved up a third | 48 beats, 24 s |
| `wonder` | 0.95 | 4/4, Am F Dm E, choir and celesta | 16 beats, 15.2 s |
| `sad` | 0.92 | 3/4, A minor, felt piano | 24 beats, 22.1 s |
| `hope` | 0.66 | 3/4, A major; grows for its first 48 beats | then 24 beats, 15.8 s |
| `final` | 0.6 | 3/4, A major, big bells, bow, choir, drum. No scene calls it. | 24 beats, 14.4 s |
| `invest` | 0.46 | groups of 6, E minor, ticking | 96 beats, 44.2 s |
| `dread` | 1.1 | drone on A, listens to `tension` | 48 beats, 52.8 s |
| `deep` | 1.25 | 4/4, slow chords A F G E, listens to `tension` | 80 beats, 100 s |
| `chase` | 0.19 | bars of 12, A | 96 beats, 18.2 s |
| `drive` | 0.85 | drone on A, the five notes low, each with four echoes | 16 beats, 13.6 s |
| `waltz` | 0.4 | 3/4, A minor, accordion | 24 beats, 9.6 s |
| `credits` | 0.7 | `hope`, started 24 beats in | 24 beats, 16.8 s |

`invest`, `dread` and `chase` do not use the five notes. In `hope`, `final` and `credits` the last of the five is C sharp.
Nothing in a cue is random, so every pass is the same as the one before (the celesta of `deep` alone shifts by up to 0.1 s).

## Instruments

Most take `(g, t, m, v, d)`: where to, when on the audio clock, MIDI note, level, length in seconds.

| Call | Sound | Cost of one note |
|---|---|---|
| `celesta(g, t, m, v, d = 2.2)` | struck glass | 4 oscillators, 1 noise |
| `felt(g, t, m, v, d = 2.6)` | soft piano | 5 oscillators, 1 noise |
| `reed(g, t, m, v, d)` | harmonium, accordion | 5 oscillators, 1 filter |
| `choir(g, t, m, v, d)` | voices without words, slow to speak (a third of `d`) | 6 oscillators, 3 filters |
| `bow(g, t, m, v, d, to?)` | dark strings; slides to the note `to` | 2 oscillators, 1 filter |
| `bassN(g, t, m, v, d)` | round bass | 2 oscillators |
| `drum(g, t, f, v)` | skin drum, falls to 0.45 of its pitch. `f` is in **hertz** | 1 oscillator, 1 noise |
| `bellAt(d, t, f, v, dur, big = true)` | church bell, or with `big = false` a hand bell. `f` is in **hertz** | 18 or 8 oscillators, 1 noise |

Underneath are `osc(d, t, f, dur, v, { w, a, to, det, hold, vib, vf })` and `nz(d, t, dur, v, { k, ty, f, to, q, a, hold })`. Both take hertz,
and both take the **length before the level**, the other way round from the instruments. `hz(m)` turns a MIDI number into hertz.

## Adding a cue

1. Write it in `CUES`. `i` counts beats from 0 and never wraps, so use `%`. `t` is the exact start of this beat: start notes at `t`, or a little
   after it, never at `currentTime`. Connect only to `g`, the cue's own fader. This is `waltz`, shortened:

```ts
waltz: {
  b: 0.4,
  f: (i, t, g, b) => {
    const bar = Math.floor(i / 3) % 8,
      q = i % 3,
      ch = [ /* eight bars of [bass, note, note] */ ][bar];
    if (!q) this.bassN(g, t, ch[0], 0.3, b * 1.5);
    else for (const m of ch.slice(1)) this.reed(g, t, m, 0.26, b * 0.6);
    const M = [69, 0, 76, 74, 0, 71, 72, 0, 0, 72, 71, 69, 69, 0, 77, 76, 0, 74, 71, 0, 68, 69, 0, 0];
    const n = M[i % 24]; // the tune: one MIDI number per beat, 0 is a rest
    if (n) this.reed(g, t, n, 0.5, b * 1.6);
  },
},
```

2. Give it a level in `CUE`. `rev` sets how much goes to the reverb (0.28 if left out).
3. Call it from a scene with `A.music('name', fade)`.
4. Measure it (below).

A cue may play another one: `credits: { b: 0.7, rev: 0.4, f: (i, t, g, b) => this.CUES.hope.f(i + 24, t, g, b) }`.
A cue that follows danger reads the number itself, as `dread` does: `if (this.tension > 0.3 && i % 2 === 0) this.drum(g, t, 46, 0.4 * this.tension);`

## Who sets `A.tension`

`s.hunter()` in `director.ts` (hunting 1, searching 0.5, stunned unchanged, any other state 0), `searchlight()` in `kit.ts` (0.45, then 0.95 while the
light is in the room) and two scenes by hand (`ep2.ts` at the station, `ep6.ts` in the arcade). Guards (`Watcher` in `stealth.ts`) do not.
`Dir.end()` puts it back to 0.

## Where the sound goes

```
notes > cue fader > 12 ms delay, wobbling 1.1 ms at 0.55 Hz (the tape) > bus.music > dip > out > 30 Hz high-pass > compressor
                                                                       > rev > reverb (3.4 s, x 0.55) > out
```

- `bus.music` is `settings.music * 0.8`. `dip` halves the music while somebody talks (`say()`). The send to the reverb leaves **before** both,
  so neither the slider nor speech turns the reverb of the score down.
- Music and voices skip the underwater low-pass that muffles effects and surroundings.
- `mute(true)`, the pause menu, silences effects, surroundings and voices. The score plays on.

## Tuned sounds outside the score

| `A.sfx(...)` | Pitch |
|---|---|
| `bell` | 196 Hz × `r`, G. The church scenes use `r: 0.5`; the episode title card uses it at full pitch, over whatever cue is playing |
| `deepbell` | 82 Hz × `r` with 41 Hz under it, E |
| `handbell`, `chime`, `tone` | 1180 Hz struck twice, 880 Hz (A), 1000 Hz for 1.6 s |
| `hum5`, `reveal` | the five notes hummed in rhythm (3.7 s); the five notes as small bells an octave up, 0.21 s apart |
| `uiok`, `check`, `coin` | A E, E A, B E, rising |

Loops (`A.loop(name, opts)`, or `s.loop(...)` in a scene): `hum` is a 60 Hz mains hum with 180 Hz above it, `carrier` a 1000 Hz tone, `arcade` three
beeping tones. `rate(r)` on the handle shifts all of them by the same ratio.

## Measuring, and hearing it without the game

- `node tests/sound.mjs OUT` measures every sound and writes a WAV per cue, `SEC=60` for longer ones. It finds cues by the text `name: { b:` on one
  line. Only `credits` is written that way at the moment, so only `credits` is measured.
- `window.__g.A` is the live system: `__g.A.music('deep')` in the console plays a cue, `__g.A.cue` shows its name `n` and beat `i`.
- To render a cue to a file, give a second system an offline clock, as `__rec` in `tests/sound.mjs` does: replace `window.AudioContext` with a function
  that returns an `OfflineAudioContext` whose `state` reads `'running'` and whose `currentTime` you move yourself, make
  `new window.__g.A.constructor()`, call `unlock()`, `music(n, 0.1)`, then `seq()` every 0.1 s, delete the fake `currentTime` and render.
  All notes exist from the start in such a recording, so it takes many times longer to compute than the same cue costs in the game.

## Traps

- MIDI numbers for `celesta felt reed choir bow bassN`, hertz for `drum bellAt osc nz`.
- The clock runs on drawn frames. If a frame blocks for longer than 0.22 s, notes start late. If the clock is more than 0.5 s behind, it starts
  again from now and the beat shifts.
- `v` in the type of `CUES` is never read. The level comes from `CUE`.
- Starting a cue also starts a small oscillator for the tape wobble. It is never stopped, not even when the cue has faded out.
- `A.sfx` needs a running context and is dropped without one; `A.music` and `A.amb` are remembered.

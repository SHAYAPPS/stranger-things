# Music

There are two kinds, and they never mix:

- **The score** is in nobody's ears but the player's. `A.music('sad')`.
- **Songs** are in the world. Somebody has put them on, they come from somewhere, and people talk over them. `A.song('pie', { p, medium: 'jukebox' })`, `A.radio(points)`.

Everything is made in code while the game runs; there are no recordings. Nobody has judged any of it by ear yet: it has been measured (`tests/music.mjs`), and `?try=listen` puts everything on buttons for a person with ears.

| File                                               | What is in it                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| `src/core/score.ts`                                | `A.…`: every call on this page                                                  |
| `src/core/music/cues.ts`, `places.ts`, `titles.ts` | the score: main cues, one cue for every place, titles, hits, closing card       |
| `src/core/songs.ts`, `src/core/songs/`             | the songs, as data: `SONGS[id]` with `title`, `by`, `year`, `note`; `words(id)` |
| `src/core/music/radio.ts`                          | the station: what is on, and what Vic says in between                           |
| `src/core/music/` (the rest)                       | the instruments, the singer, the band, the boxes a song comes out of            |

## Rules for scenes

1. **Where the player is asked to listen, there is no score.** Recording, the tape deck, the receiver, the bearings, a voice on the wire.
2. **No score in the street by daylight.** Main Street has radios, a jukebox and an arcade. One visit of `main` in a free afternoon is plenty.
3. **A cue is a visit.** It plays for about a minute, ends by itself, and stays away for a minute or so before it comes back. Do not start it again, do not keep it alive.
   If it has done its work, `A.finish()` gives it an ending; `A.music(null, 2)` just lets it die away.
4. In an episode of 25 minutes: about half with score, a sixth with music in the world, a third with nothing. After something frightening there is nothing for a while.
5. **The Lamplighter's signature** is Wren's five bells with a last note that is not right (`A.hit('wrong')`, and the top layer of danger). At most once an episode outside of danger.
6. **The phrase never comes home** (A E D B **A**) before episode eight. Only Linnea's record, `final` and `A.hit('home')` may do that.

## The score

```ts
A.music('sad'); // changes on the next bar line of whatever plays; the first note is at full level
A.music(null, 2); // dies away over two seconds, starting now
A.music('dread', { at: 'now' }); // does not wait. Also 'beat', or a number of seconds from now
A.music('hope', { once: true }); // one visit, and it does not come back. `loop: true`: never rests. `from: 8`: starts eight bars in
const s = A.finish(); // the cue's own ending from the next bar line; returns the seconds until its last chord
A.load('chase'); // optional: record its instruments now, so that it starts at once later (a promise)
A.playing; // the name of the running cue, '' if none
```

`A.music(name, 2)` in older scenes still works: the number is how long the old cue takes to die away, and 0.6 or less means "now", 1.5 or less "on the next beat". Asking for the cue that is already playing changes nothing.

**Cut to the music.** `await s.beat()` waits for the next bar line (2.5 seconds at most, no time at all when the scene is being skipped). Put a cut, a lamp, a bell, a slammed door behind it:

```ts
await s.beat();
lamp.on();
```

**Hits** are played in the key of the running cue. They return the seconds until they are heard.

| `A.hit(…)`          | when               | for                                                                                                                    |
| ------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `'fright'`          | at once            | it was right behind you. The score holds its breath for a moment                                                       |
| `'caught'`          | at once            | the light has you                                                                                                      |
| `'found'`           | next beat          | something found, something fits, a lamp comes on. `A.hit('found', 0.5)` is half as loud                                |
| `'safe'`            | next beat          | out of the light; everybody breathes out                                                                               |
| `'wrong'`           | next beat          | the five bells, small and far away, and the last one is wrong. For a lamp without moths                                |
| `'home'`            | next beat          | the phrase comes home. Episode eight only                                                                              |
| `'ask'`, `'answer'` | next beat, at once | the same phrase in two halves: it stops before the last note, and the player's hand on the last switch plays that note |

**Danger** is one number, 0 to 1, and the music has layers for it: from 0.1 a heartbeat, from 0.35 wings and dry ticks, from 0.6 the wrong bells with drums. It rises in half a second and sinks in four.

```ts
A.tension = 0.7; // the lamplighter: how near, how angry. director.hunter() does this for you
A.guard(m); // a person who might see you, 0..1, every frame. It never gets as bad as the lamplighter
```

`dread`, `deep`, `drowned`, `chase` and `sneak` listen to it; the others do not. While a cue of these rests, its danger can still be heard.

### The cues

| Cue                | Key, metre                         | Lasts, then rests      | For                                                                                                                                     |
| ------------------ | ---------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `title`            | A minor, 3/4                       | goes round             | the theme, on the porch. Title screen                                                                                                   |
| `town`             | C, 3/4                             | 60 s, 45 to 85 s       | evening, bicycles, supper, everybody at home                                                                                            |
| `sad`              | D minor, 3/4, slow                 | 88 s, 40 to 80 s       | felt piano. A bar is 2.76 s: `bell({ rate: 2.76 })` rings on it                                                                         |
| `hope`             | D, 3/4                             | 63 s, 40 to 75 s       | it might still turn out well                                                                                                            |
| `wonder`           | F lydian, 4/4, slow                | 61 s, 30 to 60 s       | something is beautiful and should not be there                                                                                          |
| `invest`           | E minor, 4/4                       | 83 s, 45 to 90 s       | two and two together: maps, wires, ledgers                                                                                              |
| `drive`            | B minor, 4/4                       | 55 s, 35 to 70 s       | a truck, a road, somebody who does not want to talk                                                                                     |
| `dread`            | A, 4/4                             | goes round             | it is near. How near, `A.tension` says                                                                                                  |
| `deep`             | D minor, 4/4, very slow            | 50 s, 25 to 50 s       | under the lake; danger works in it                                                                                                      |
| `chase`            | A minor, bars of 3.1 s             | goes round             | run. The church bell of episode eight rings every 3.1 s: the first beat of every bar                                                    |
| `final`            | A **major**, 3/4                   | 58 s, 30 to 60 s       | the only cue that comes home. Episode eight                                                                                             |
| `main`             | D, 6/8                             | 52 s, 90 to 160 s      | Main Street by day: a guitar on a step, somebody whistles                                                                               |
| `loft`             | F, 4/4                             | 66 s, 60 to 110 s      | the kids' own place: electric piano, bottles, a spanner                                                                                 |
| `school`           | B flat, 4/4                        | 63 s, 80 to 140 s      | two children with recorders, third period                                                                                               |
| `drivein`          | G, 4/4                             | 60 s, 60 to 120 s      | a guitar too far from its amplifier, wind in the fence                                                                                  |
| `museum`           | A flat, 4/4                        | 90 s, 50 to 100 s      | a music box under glass. It runs down, and is wound up again                                                                            |
| `drowned`          | the organist's tune, much too slow | goes round, with holes | the picture house below; danger works in it                                                                                             |
| `lanes`            | E flat, swing                      | 62 s, 70 to 130 s      | Marrow Lanes on league night                                                                                                            |
| `supper`           | D flat, 4/4                        | 95 s, 30 to 60 s       | a kitchen where everybody is a normal amount of nice. In the middle the five bells are laid like a table, and the last one is not right |
| `sneak`            | C minor, 4/4                       | goes round             | hiding from people who only want to help. Feed it with `A.guard`: when a head turns, the tune holds its breath                          |
| `dock`             | E minor, 5/4                       | 80 s, 50 to 90 s       | iron, before it is light                                                                                                                |
| `next`             | A                                  | 10 s                   | "next time"                                                                                                                             |
| `card`             | C, 3/4                             | goes round             | the bed under the closing card                                                                                                          |
| `waltz`, `credits` |                                    |                        | songs, really: Elias's waltz with the wrong middle, and Linnea's whole record without its first verse                                   |

## Songs in the world

```ts
const j = A.song('pie', { p: jukebox, medium: 'jukebox', v: 0.7 });
j.stop(0.3);
j.vol(0.3);
j.at(p); // like every loop. Put it into `s.loops` and it stops with the scene
j.line(); // the words that are being sung now, '' if none: for a caption
j.until('love, it’s late', -1); // seconds until the last syllable of that line. (0: over). Without a number: until the line begins
j.unplug(); // somebody pulls the plug: it sinks and dies. Returns how long that takes
j.rate(0.7); // a tape that slows down. speed(1.2) is the same for a record; a machine in the arcade gets faster, not higher
j.bar(); // seconds to its next bar line. `s.beat()` uses it when there is no score
```

Options: `p` where it comes from (without it, it is in your ears), `v` (0.8 is level with a voice), `medium`, `again: true` round and round, `from: 'C'` or `from: 12` (a part, or a beat), `to: 'C'`, `form: 'V C'` other parts than usual,
`by: 'accordion'` somebody else plays it, `rate`, `late` seconds until it starts, `sync` a clock time to keep to, `fade`, `ref` metres at which it has its full level (2.4), `rev` how much of the room, `end` a function. `small: true` is an old word for `medium: 'speaker'`.

**The score steps back by itself** while a song is near, and comes back when you walk away. `A.load('pie')` presses a record ahead of time; otherwise it starts a moment after you ask for it.

Media: `am` a kitchen radio, `tape` a cassette deck, `jukebox`, `speaker` a loudspeaker on a pole or a small one in a box, `drivein` a speaker on a car window, `hall`, `gym`, `cabinet`, `phone`, `drowned`, and `air`: no box at all, somebody is playing.

| id         | Title                                       | By                                            | Usually on | Parts, seconds                                                 |
| ---------- | ------------------------------------------- | --------------------------------------------- | ---------- | -------------------------------------------------------------- |
| `linnea`   | Come In, Love, It's Late                    | The Larkspur Sisters, 1962                    | am         | I 7.5, V 30, C 30, V2 30, T 15. Whole: 143                     |
| `pie`      | Pie All Day                                 | The Gravel Shoulders, 1978                    | jukebox    | 90                                                             |
| `dial`     | Dial by Dark                                | Night Signals, 1985                           | tape       | 106. June has the poster                                       |
| `blast`    | Blast Thursday                              | Lean Ore, 1984                                | speaker    | 76. Garage rock, for the arcade and the lanes                  |
| `smelt`    | Smelt Run                                   | The Ice Augers, 1963                          | drivein    | 83, nobody sings                                               |
| `harbor`   | Last One on the Pier                        | Dale Harju and the Pelicans, 1959             | jukebox    | 127, slow dance                                                |
| `corner`   | Save Me the Corner Piece                    | The Sunday Hats, 1967                         | speaker    | 79. Lorraine Whitlock's record                                 |
| `loyly`    | Shut the Door, You're Letting the Löyly Out | The Steam Room Six, 1971                      | am         | 97. Polka                                                      |
| `hats`     | Kindly Remove Your Hats                     | Mrs. Hedvig Nyholm at the Vista organ         | hall       | 77                                                             |
| `quills`   | Quills Up                                   | Marrow Consolidated Pep Band, 1985            | gym        | 72. The fight song of the Porcupines                           |
| `frog`     | Song About a Frog                           | Toby Maki, 1986                               | tape       | 47                                                             |
| `thirteen` | Thirteen-Ten                                | The Vic Sorensen Trio (all of them Vic), 1985 | am         | 80. The theme of Dead Air. `ident` is the short one, 8 s       |
| `elias`    | The Bell Ringer's Waltz                     | Elias Calloway, 1949                          | air        | `'A W A E'` has the middle wrong, `'A B A E'` has it right. 71 |
| `dam`      | The Dam and You                             | a filmstrip with its cassette, 1952           | speaker    | 51, with a beep where the next picture is due                  |

**One radio station for the whole town.** Give `A.radio` every radio that is on; it plays one broadcast, and the three nearest are heard, so a song goes on from porch to porch while you walk. It keeps its place between scenes.

```ts
const r = A.radio([kitchen, porch3, garage], { list: 'day', v: 0.6, onTalk: (who, text) => ui.sub('Vic', '#f08a9a', text) });
s.loops.push(r);
r.now(); // { song, line, who }: what is on, what is being sung or said
r.next(); // the next thing on the list
A.radio(points, {
  list: [
    {
      talk: [
        ['vic', 'Lou the baker is on the line.'],
        ['lou', "It's four. It's bread.", 0.7],
      ],
    },
    { song: 'harbor' },
  ],
}); // a list of your own, for one of Vic's insomniacs
```

Lists: `day` (Vic, on tape), `night` (Dead Air, midnight to six), `thursday` (polka hour). They are in `radio.ts`. Linnea's record is in none of them: it belongs to the story.

### Linnea's record

The refrain is the theme of the score: its first line is Wren's five bells, its second the tune of the town, and its last line is the only place where the phrase comes home. The words are ours:

> There's a plate in the oven, the dog's at the door, / and the mud that you left is still there on the floor. /
> Now the street's gone to sleep with its shoes by the bed, / but I never did listen to what the street said.
>
> _Come in, love, it's late. / I've kept the light awake. / There's frost to come, there's supper on, / and I don't mind the wait._
>
> Now the kettle's gone cold and I've put it back on, / and I've counted the cars till the last one was gone. /
> You don't have to explain, love, it's all understood: / you'd come over the hill like a shot, if you could.
>
> _(refrain)_ / No, I don't mind the wait.

| Where                                                                             | How                                                                                                                                                                                    |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ep 1 `three-plates`, a few bars in the kitchen, nobody says what it is            | `A.song('linnea', { p: radio, form: 'V', v: 0.35 })`; gone before he sits down                                                                                                         |
| ep 3 `shoreline-road`, "Don't play that." He turns it off in the middle of "late" | `const r = A.song('linnea', { p: dash, form: 'I C' }); await s.wait(r.until("it's late", -1) + 0.6); r.stop(0.03);` That is 11.9 s after it starts. No music for the rest of the drive |
| ep 6 `one-with-your-name-on-it`, the accordion slips into it once                 | `A.song('linnea', { p, by: 'squeeze', form: 'C' })`                                                                                                                                    |
| ep 7 `the-last-call`, she talks all the way through it                            | `A.song('linnea', { p: deck, medium: 'tape', v: 0.35, form: 'V C' })`, `rate(0.3)` and back while the tape is wound                                                                    |
| ep 7 `by-the-door`, June, under her breath                                        | `A.song('linnea', { p: june, by: 'hum', form: 'C', v: 0.4 })`                                                                                                                          |
| ep 8 `if-you-can-hear-this`, two bars, and she lifts the needle                   | `const r = A.song('linnea', { p, form: 'C' }); await s.wait(2.6); r.unplug(0.3);`                                                                                                      |
| ep 8 `if-you-can-hear-this`, the town answers                                     | `A.porches()`, below                                                                                                                                                                   |
| ep 8 `everybodys-home`, the switch                                                | `A.hit('ask')` when the prompt appears, `A.hit('answer')` when it is pressed. The light goes out on that note                                                                          |
| credits                                                                           | `A.music('credits')`: refrain, second verse, refrain, ending, 105 s                                                                                                                    |

Other people who can play it (`by`): `squeeze` or `accordion`, `piano`, `glock`, `brass`, `guitar`, `chip` (a computer), `snare`, `hallelujah` (an organ), `hum`, `whistle`, `street` (a crowd without words).

**The porches** of episode eight:

```ts
const p = A.porches();                          // a clock starts; nobody plays yet
await s.wait(p.add('posy', porchOfTheDunns));   // her light goes on: she falls in on the next beat. Returns the seconds until she does
p.add('koski', …); p.add('fern', …);            // posy, koski, fern, gil, dez, ray, june, toby, nyholm, school, street
p.record(radios, where);                        // the needle goes down: everybody listens, and the record itself comes from every porch, the far ones a little late
p.line(); p.bar(); p.vol(0.5); p.stop(2);       // the refrain is 30 s long and goes round
```

## The arcade

`A.song('mothrun', { p })` plays the machine: `mothrun` Moth Run, `loonlake` Loon Dive, `nightmail` Rural Route, `sawmill` Saw Mill, `rustbelt` Rust Belt, `muskie` Muskie Patrol, `deepshaft` Copper Cage, `starpike` Star Pike. They go round until stopped.
`t.speed(1.3)` is a faster game, not a higher one. `t.lose(1.2)`: the tune falls over its own feet and begins again after 1.2 s; `t.lose()` and it stays down. Each is in a key of its own, on purpose:

```ts
const e = A.eight(cabinets); // eight places. Silent
e.wake();
e.wake(3); // the next one, or that one: it falls in on the next bar. e.n are awake
const t = e.punch(); // they stop dead, and ring the five bells together. t seconds until the last bell: that is when the glass goes
```

## The frame of an episode

```ts
const o = A.opening(); // 36 s; A.opening(true) is 12 s
o.hits; // [{ t, what, n }]: cut the pictures to these. Also exported as OPENING and OPENING_SHORT from src/core/score.ts
o.t(); // seconds since the first bell. Draw by this, not by your own clock. Negative while the instruments are still being fetched
o.skip(); // a key was pressed: straight to the last two bells. o.t() jumps to 'fourth'; returns the seconds until the name
o.done;
```

| `what`          | 36 s                         | 12 s                    |                                              |
| --------------- | ---------------------------- | ----------------------- | -------------------------------------------- |
| `bell`          | 0                            | 0                       | one church bell. Dark                        |
| `pedal`         | 0.6                          | 0.6                     | something under it                           |
| `lamp` 0 to 4   | 3.6, 4.8, 5.4, 6.6, 7.2      |                         | Wren's five bells: five lamps                |
| `theme`         | 10.8                         |                         | strings; the moth sets off                   |
| `second`        | 18.0                         |                         | higher, more of the town                     |
| `roll`          | 24.3                         | 0.9                     |                                              |
| `all`           | 25.2                         | 1.8                     | everybody. The widest picture                |
| `answer` 0 to 4 | 27.0, 28.2, 28.8, 30.0, 30.6 | 3.6, 4.8, 5.4, 6.6, 7.2 | the church answers, a bar behind             |
| `black`         | 32.4                         | 9.0                     | everything stops                             |
| `fourth`        | 33.6                         | 10.2                    | one bell in the dark                         |
| `name`          | 34.2                         | 10.8                    | the last bell: the porch light, and the name |
| `end`           | 37.8                         | 13.5                    |                                              |

- **Closing card.** `A.five([tapes, cards, belongings, loon, lamp])`, five booleans. One after the other, 0.6 s apart: what was found rings, what was not is only the knock of a key. If all five ring, strings answer. Then the bed `card` by itself, until you call `A.music`. Returns the seconds until the fifth.
- **Next time.** `A.music('next', { at: 'now' })`: 10 s; its bells fall at 0, 2, 3, 5 and 6 s, and the last one is wrong.
- **Previously.** `A.previously('sad')`: that cue on a felt piano alone, on an old tape. Without a name it is the last tune that was played.

## Scene by scene

"World" is music that people in the scene can hear. "Nothing" is as important as the rest, and says where the last note has to be gone. Scenes with a star are new. Words in quotation marks are lines of the scene.

Before every episode: `A.previously()` under "previously", then the opening, 36 s before episode 1 and 12 s before the others (36 again before 8, if somebody wants it). After it: `A.five([...])`, then `A.music('next', { at: 'now' })`.

### 1 Home by Dark

| Scene                | Score                                                                                                                                                                                            | World                                                                                                                                                           | Nothing                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `last-goodnight`     | `sad` with `loop: true`; the toll at `rate: 2.76` rings on its bar lines. Out with `A.music(null, 3)` after the third stroke. The long opening begins on the stroke that turns the picture black |                                                                                                                                                                 | The walk to the light, down to "Oh. There you are."                              |
| `three-dollars` *    | `main`, once, from the first free step. No more score after that                                                                                                                                 | `A.radio` from Kivela's and the diner's kitchen, list `day`; `pie` in the jukebox; `mothrun` and `loonlake` through the arcade's door; `dial` in the video shop | When the fourth pasty goes back into the bag, the jukebox is between two records |
| `nobody-move-it` *   | `loft`, once, while they build                                                                                                                                                                   | Toby sings: `A.song('frog', { p: toby, form: 'V', v: 0.5 })`. Episode 3 needs us to know that song                                                              | Recording the dog. "Nobody move it."                                             |
| `road-into-the-lake` | None. Wind, water, two children                                                                                                                                                                  |                                                                                                                                                                 | The bell under the water is the first note of the scene, and it has no company   |
| `beat-the-lamps`     | `town` from the first push on the pedals; `A.finish()` when the last lamp comes on, so that "Lamps beat us." falls into the quiet                                                                | Porch radios along the road, `day`, under the calls to supper                                                                                                   | From "Tell him yourself. He's..."                                                |
| `three-plates`       | `invest`, once, from "Check upstairs." to the last thing she tries                                                                                                                               | The kitchen radio, `linnea`, a few bars, while she lays the plates; Ray turns it off when he comes in                                                           | "How long, June?" and all of the tape                                            |
| `a-shortcut`         | `wonder` from "See whose light it is". It goes out together with the light, in the middle of a bar: `A.music(null, 0.3)`. `A.hit('wrong')` when 35 becomes 36                                    |                                                                                                                                                                 | From "My sister's going to be so..."                                             |
| `twelve-past-three`  | None                                                                                                                                                                                             |                                                                                                                                                                 | All of it. Knocking, moths, a drip                                               |

### 2 The Bicycle

| Scene                | Score                                                                                                                                                     | World                                                                                                                                                                                                      | Nothing                                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `fourteen-hours`     | `sad`, once, over the first pictures. `invest`, once, when the pins go on the map; `A.finish()` for "Five people. Five porches. _No porch._"              |                                                                                                                                                                                                            | The witnesses. The bicycle. "They say it's _on_."                                                                   |
| `here` *             | `school`, once, in the corridor between the two rooms                                                                                                     | `A.song('dam', { p: projector })`: it beeps at 16.6, 33.7 and 50.9 s, and that is when the knob has to be turned. For the frame that is wrong: `rate(0.6)`, a bell on top; `rate(1)` when he turns it back | The roll: "Maki, Toby." "Here." The office                                                                          |
| `toast`              | `town`, once, from "Who's the fourth one for?"                                                                                                            | The kitchen radio at the start: a list of one talk, Vic being sorry about the weather                                                                                                                      | From the knock on                                                                                                   |
| `everything-beeps` * | `sneak` from the moment Gil is in the garage, `A.guard()` from how loud it is up there; `A.hit('safe')` when he runs after the bark                       | The clock radio goes off with `loyly`, loud, until she finds the button: `stop(0.02)`                                                                                                                      | June's tapes: the bell, and Wren's own voice. The end: "Nobody laughs for long"                                     |
| `three-gardens`      | `sneak` with `A.guard()` from the two neighbors. `dread` from "There are moths on all the _others_."                                                      | No porch radio is on tonight                                                                                                                                                                               | Each time they call his name: `A.guard(0.5)` for two seconds makes the tune hold its breath. "It hasn't any moths." |
| `midnight-to-six`    | None until "..._Three_.": then `dread`, `at: 'now'`, with the danger that is there already; gone with the test tone. `A.hit('safe')` on the second "Two." | On the desk monitor: `ident` when the red light goes on, then the record the player puts on (`harbor`), under the talk about the weather. The waltz belongs to episode 6                                   | The other receiver, and the caller: "That isn't _me_ talking."                                                      |
| Tag                  | `A.hit('wrong')` when the lamp bends down                                                                                                                 |                                                                                                                                                                                                            | The rest                                                                                                            |

### 3 Dead Air

| Scene                 | Score                                                                                                                                                                                                     | World                                                                                                                                                                                                              | Nothing                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `have-you-seen-him` * | None. It is a street with posters                                                                                                                                                                         | Radios, `day`; `corner` in one shop. The arcade is not playing: ask the machines to be quiet with `vol(0.2)`                                                                                                       | `j.vol(0.15)` when somebody has something to say: Mrs. Dunn and the bag, Fern                        |
| `one-coat-hanger`     | `invest`, once, while the loop is built. `A.hit('found')` when the needle moves, and `A.finish()`                                                                                                         | `thirteen`, low, on the monitor at the start                                                                                                                                                                       | From "It's listening." to the glass: the note that Wren and the player hold is the only one          |
| `three-bearings`      | `invest`, once, between the places. `A.hit('found')` where the three lines cross. `dread` from "That's the middle of the lake." with no danger in it                                                      |                                                                                                                                                                                                                    | While the loop is up                                                                                 |
| `shoreline-road`      | `drive` until the wagon in the ditch, then `A.finish()`                                                                                                                                                   | The truck radio: the end of `harbor`, then `linnea`, and he turns it off in the middle of "late" (see above)                                                                                                       | All that comes after that. Only the engine                                                           |
| `row-f` *             | `drivein`, once, from the gate to the first row                                                                                                                                                           | One post sings, and it is one song that moves: `t = A.song('frog', { p: post[0], medium: 'drivein', ref: 1.3, v: 0.25, again: true })`, then `t.at(post[1])`, `t.vol(0.35)`. The needle can show `t.near(x, y, z)` | From the first post on. When the last one is found, `t.unplug(2)` and the light on the water         |
| `on-the-line`         | `dock`, once, at the winch; out when the sign comes up. `A.hit('wrong')` after "You left the light on." `sad`, once, for "Go to her"; `chase`, `at: 'now'`, when it hunts; `A.hit('safe')` after the horn |                                                                                                                                                                                                                    | "Ray?" "...Lin?" And from "Two years I've been changing that bulb." to "Where are the _moths_, Lin?" |
| `third-plate`         | `hope`, once, from the hug, over the porch light and into the end                                                                                                                                         |                                                                                                                                                                                                                    | Everything before the hug. "Is my wife?"                                                             |
| Tag                   | None                                                                                                                                                                                                      |                                                                                                                                                                                                                    | A small voice in the dark                                                                            |

### 4 Pop. 36

| Scene                   | Score                                                                                                                                                                                    | World                                                                                                                                            | Nothing                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `somebody-elses-house`  | `deep`; `A.tension` 0.35 while he sits, so that there is a heartbeat to get up by. `dread` at "Hide."                                                                                    |                                                                                                                                                  | The letters, out at the back                                                                    |
| `thirty-five-octobers`  | `invest`, once, over the folders. `sad` from "I was cold. I was _cold_"; out with the door                                                                                               |                                                                                                                                                  | Her own statement, while it is read. "We're closed."                                            |
| `grade-six`             | `deep` in the yard, danger from the distance. `wonder`, once, in the classroom. `chase`, `at: 'now'`. Then `A.previously('town')` from "Mom?": the tune of the house at home, remembered |                                                                                                                                                  | "They're all just... facing the church." to "Those are clinic shoes." "Hide, baby."             |
| `same-projector` *      | Below: `drowned`, danger from the usher; it is the organist's tune, much too slow                                                                                                        | Above: the same tune as it should be, `A.song('hats', { p: organ })`, Mrs. Nyholm practicing for Friday. Cut from one to the other on `s.beat()` | When the hand is on the screen. From KEEP TALKING to the end: no more organ, only the projector |
| `please-do-not-touch` * | `museum`, once, as soon as she is alone with her own childhood                                                                                                                           |                                                                                                                                                  | Dr. Vale comes in: `A.music(null, 0.2)`, she holds still and so does everything. "I counted."   |
| `you-got-old`           | `hope`, once, from "You got _old_."                                                                                                                                                      |                                                                                                                                                  | Until then. "Ada?"                                                                              |
| Tag                     | `A.hit('wrong')` on "_answering_ somebody"                                                                                                                                               | The bulb                                                                                                                                         |                                                                                                 |

### 5 Deep Bell

| Scene                    | Score                                                                                                                                                  | World                                                                                                                 | Nothing                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `forty-lanterns` *       | `supper`, from the first lantern. Its wrong bell comes by itself                                                                                       | Lorraine's own record at the start, `A.song('corner', { p: radio, medium: 'am', v: 0.4 })`; she turns it down herself | `A.music(null, 0.3)` on "They've put in a new street lamp." The curtain                                        |
| `key-card`               | `sneak` with `A.guard()` from the sailors                                                                                                              | A small radio in the guard room: `A.radio([post], { list: 'thursday' })`. Two bored men and a polka                   | "Happy birthday, Mom."                                                                                         |
| `man-with-the-clipboard` | `deep`, no danger in it, while Vale talks                                                                                                              |                                                                                                                       | From the edge of the ring on: the note is hers                                                                 |
| `the-sum`                | `dread` without danger under his arithmetic. `hope` on "No."; out with the switch. `chase`, `at: 'now'`, on "_RUN!_"                                   |                                                                                                                       | Between the switch and "_RUN!_": siren, ram, bell. The bell is the loudest thing in the season, leave it alone |
| `seventy-yards`          | `chase` simply goes on (asking for it again changes nothing); out when the gate breaks. `sad`, once, after "You might at least have _said_ something." |                                                                                                                       | "Thirty-five years I've paid you."                                                                             |

### 6 Lantern Night

| Scene                        | Score                                                                                                                                                                                  | World                                                                                                                                                                                         | Nothing                                                            |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `a-small-room` *             | `A.previously('sad')` from "Start with the trapper."                                                                                                                                   |                                                                                                                                                                                               | All of it, until then. Things on a table, and what the weather was |
| `one-with-your-name-on-it` * | None. The square has its own                                                                                                                                                           | `A.song('elias', { p: accordion, again: true })` with the wrong middle; once he slips into Linnea's refrain (see above). `quills` far away on the steps of the hall. `A.radio` is off tonight | "You're Elias's girl." The names along the lanterns: `vol(0.2)`    |
| `live-for-once`              | None until "The low one.": `A.hit('wrong')`, then `dread`, danger from the distance. `chase`, `at: 'now'`, when it comes                                                               | The loudspeakers: `corner`, `quills`. They go with the lights, `unplug()`, one after the other                                                                                                | "Posy. Where's the low one?" The lantern without moths             |
| `quarter-moon`               | `chase` from doorway to doorway; out when the arcade's door is shut                                                                                                                    | `A.eight(cabinets)`: every machine she wakes falls in; `punch()`, and the glass goes on its last bell                                                                                         | After the glass. "It's _running_." and the tape                    |
| `tidy`                       | `sad`, once, from her first step into the water; `A.finish()` when it closes over her                                                                                                  |                                                                                                                                                                                               | While she makes the bed and writes the note                        |
| `very-small-dog`             | `wonder` for the first trail, `hope` for the second. `A.music(null, 0.4)` when he is there and does not move; `hope`, once, when he sneezes. Nothing sad at the end: they are laughing |                                                                                                                                                                                               | "Cold. _Cold_. Wake up."                                           |
| Tag                          | None                                                                                                                                                                                   |                                                                                                                                                                                               | One stroke under the water. "That's Wren."                         |

### 7 The Boy Who Came Back

The Lamplighter has what it came for. No `wrong`, no `dread` in this episode.

| Scene                   | Score                                                                                                                                       | World                                                                                       | Nothing                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `normal-amount-of-nice` | `supper` again: we know that kitchen by now. Out, `A.music(null, 0.2)`, when they all smile. `loft`, once, after the last domino has fallen |                                                                                             | "Why's everybody _smiling?_" The dominoes. "And that one's Mom." The porch, the two of them and the bulb                       |
| `twenty-two-cents` *    | `main`, once, at the first pie. It is the lightest minute of the season                                                                     | Everything: radios, `pie`, `mothrun` and `muskie` through the door, `loyly` at the bakery   | Fern and the five minutes. The telephone. "Dear Ada."                                                                          |
| `the-last-call` *       | None                                                                                                                                        | `linnea` on the tape, under her voice, `vol(0.15)` while she talks; `rate()` for the pencil | After she has laughed. "Play it again."                                                                                        |
| `saturday-league` *     | `lanes`, once, before the Chief comes in                                                                                                    | `pie` or `harbor` in the jukebox. She pulls the plug: `j.unplug()`, a second and a half     | From the plug to the end                                                                                                       |
| `under-the-blanket`     | `sad` from the truck; out with the Lindqvists' light. `chase` back to the road                                                              |                                                                                             | The man with the clipboard, "...Yes.", "She's under the _blanket_." Not one note before the truck drives off; then `sad`, once |
| `hour-nobody-counts`    | `hope`, once, from "an hour missing from my readings". `invest`, once, while the salt shakers move                                          |                                                                                             | "One o'clock happens _twice_." "Then it doesn't _count_."                                                                      |
| `by-the-door` *         | `A.previously('title')` from "You're lying down." The theme, on the piano upstairs, alone                                                   | Before that June hums two lines (`by: 'hum'`) over her tapes                                | Ray and the bulb: "It stays on till everybody's home."                                                                         |

### 8 The Hour That Happens Twice

| Scene                   | Score                                                                                                                                                                                                                                | World                                                                                                                                                                                                     | Nothing                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `thirty-yards`          | `dock`, from the knots; out on "One.", `A.music(null, 0.2)`. `wonder` on the way down; `deep` behind the last lamp, danger from the distance                                                                                         |                                                                                                                                                                                                           | The minute after two o'clock. "Thirty-six."                                                        |
| `somebody-wrote-sorry`  | `invest`; `hope`, once, when the lights come on                                                                                                                                                                                      |                                                                                                                                                                                                           | The breaker with the note on it                                                                    |
| `if-you-can-hear-this`  | None. The town does it                                                                                                                                                                                                               | The needle goes down, two bars, she lifts it. Then the porches, one voice for each light in order (`A.porches()`); then `record()`, everybody at once. The refrain is 30 s, the microphone is held for 33 | "The thing I should have _said_." The last house. Then all lights, and it plays to its end         |
| `facing-the-front`      | `wonder` on the hill, `sad`, once, at Linnea, `deep` in the church; `hope` from "...I _do_ sound like that."                                                                                                                         |                                                                                                                                                                                                           | The tape with her own voice                                                                        |
| `goodnight-again`       | `sad`, `loop: true`, with the toll at `rate: 2.76`; `hope`, once, after the last stroke                                                                                                                                              | The bell                                                                                                                                                                                                  | "The light's on, Mom." "Okay. Come _on_, then."                                                    |
| `real-ones-have-moths`  | `chase`: the church bell every 3.1 s is the first beat of its bars; let the first stroke and `A.music('chase', { at: 'now' })` begin together. When the bell stops, everything does: `A.music(null, 0.1)`. `chase` again on "_RUN!_" | The bell                                                                                                                                                                                                  | "The bell stopped." Two and a half seconds of nothing                                              |
| `on-the-rope` *         | `dock` with the winch, once. `A.hit('wrong')` after "Let go, honey." `A.hit('home')` when they are out and there are stars, then `final`                                                                                             |                                                                                                                                                                                                           | While "Let go" stands on the screen: the winch, and her voice. "She walked me to the _door_, Dad." |
| `everybodys-home`       | None in the house. `A.hit('ask')` when "Everybody's home" appears, `A.hit('answer')` on the switch. Black, two seconds. `A.music('credits')`                                                                                         |                                                                                                                                                                                                           | Breakfast. "You can come in, you know."                                                            |
| `lantern-night-again` * | `town`, once, with its ending: this time every name has been called                                                                                                                                                                  | `A.song('elias', { p: accordion, form: 'A B A E' })`: somebody has shown him how the middle goes. `quills`, `harbor`                                                                                      | "Hi. First-time caller."                                                                           |

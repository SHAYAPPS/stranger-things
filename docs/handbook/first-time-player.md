# The first-time player: what they see, do, hear and know, scene by scene

For writers. How a scene is written is in `story.md`; this file says what arrives at the other end. Measured on commit `ca3f95a` with the automated player at the
game's own pace (`watch=1`). It runs everywhere, presses E at once and solves every overlay game after 2.5 seconds, so **all times are lower bounds**. Scenes are
counted from 0. The word in code type is the scene's permanent id in the longer season.

## Before the first scene

- Title: the Makis' porch at night, "Be home before the lights come on.", the buttons **Start episode one**, **How to play**, **Settings**, and one row of keys: W A S D, Mouse, E, Shift, C, Q.
  From the second visit on: **Continue** (with the episode's name), **Episodes** and **Start over**.
- Start captures the mouse (`E.input.lock()` in `main.ts`) and goes straight into 1.0: black with a card for 4 seconds, then a fade. No choice of character, nothing to read first.
- `play()` in `main.ts` runs the season to the credits without a stop. An episode's title lies over its first picture (episode 1: over 1.1, after the opening in 1951); between two scenes there is only a small moth, "saved", for 2.2 seconds.
- The place is saved at the **start** of each scene, also when an old scene is replayed from **Episodes**: from then on Continue means that one. Somebody who closes the page starts the scene again. A hidden tab pauses by itself.

## What the screen says, and for how long

| What | Call | Stays |
|---|---|---|
| Subtitle | `s.say` | 0.95 s + 0.056 s a letter, at least 1.5, at most 7.2 (from 112 letters on). 30 letters: 2.6 s. 60: 4.3. 90: 6.0 |
| Goal, top left | `s.goal`, `s.go`, `s.use` | until the next one; gone during a cut, back after it |
| Who you are: name and one line | `s.pov` | 4.6 s, while the player can already move |
| Place and time, on black | `s.note` | 3.2 s unless given, + 0.8 |
| Episode title | `s.title` | 4 s, + 0.8 |
| Keys, top right | `ui.hint` | what the call says, 4 to 12 s, and it does not come back. Walking and looking are explained once, in 1.0; hiding in 2.2, 4.0, 4.2, 5.0; the moth in 1.0, 1.1, 8.5 |
| Prompt at a thing | `s.use`, `s.all` | while the player is within reach, 1.7 m unless given |
| A paper | `s.doc` | until the player puts it down |

**Only in How to play:** that *holding* Space skips a cut (a ring appears once Space is down), and that Esc pauses. **Nowhere:** that E, Enter, a click or Space ends the line being spoken in a cut, once it has been up for a quarter of a second; that the arrow keys walk;
that Settings, Difficulty, Story keeps the Lamplighter from catching anybody (after being caught, the stretch simply starts again).

**On foot the view does not turn with the walker** while the mouse is captured: every turn is made with the mouse. On the bike, in the truck and as the dog it follows by itself. The moth that knows the way comes only when Q is pressed.

## How much talk fits into a walk

A child walks 2.35 m a second and runs 4.3, a grown-up 2.2 and 4.5, anybody crouched 1.15, the dog 2.6 and 5.2, a bike 5.6 (8.4 standing up), the truck up to 13. **One line of 60 letters lasts as long as a child needs for ten metres.**
A `chat` needs the time of all its lines, plus 0.16 s and the gap after each. What happens when the way is shorter:

- The line being spoken is cut off by the first line of the cut. That first line then disappears as well: `say()` ends the old line (`lineDone`), shows the new one, and the old one's last act is `ui.subOff()` and `A.hush()`. (Repaired in commit `7779368`: there the new line stays. The next point is the same in every version.)
- The rest of the `chat` waits `until(() => !E.cine)` and is spoken **after** the cut, wherever that is.

| Where | Talk | Way | What the player gets |
|---|---|---|---|
| 1.1, if the sign is recorded last | 20 s about Mom's car | 7.6 s until the bell | "Wait. *Shh.*" falls into "Parked *nice*" and is not seen |
| 1.2, the ride | 56 s, 13 lines | 152 m, 27 s | the talk ends at about "Statistically, it's the dam." Nobody hears what the lanterns are for |
| 3.2, the radio | 30 s, 6 lines | 145 m, 14 s | the talk ends in "She used to ask for it every Thursday." Ray's "Don't." and "...Don't play that." are not spoken |
| 5.2, "Walk her to the edge" | 10 s, 3 lines | 0.4 m | "And toast." is spoken during the chase, after "RUN!" |
| 7.0, the stairs | 11 s, whispered downstairs | 7 s at a walk | "Shh. Shh! He's up." is spoken after breakfast, over the crayons |
| 8.6, if the children are tucked in last | 6 s, 3 lines | 5 m, 2 s | "Sunday, bud." "...*oh good*..." come after "Seven hundred and thirty-two." |

## The season

*Sec*: length. *Seen*: share of it that is watched. *Key*: the second in which the player can first do something.

| Scene | Sec | Seen | Key | What the player does | What they know afterwards |
|---|---|---|---|---|---|
| **1 Home by Dark** | 8.5 min | 70% |  |  |  |
| 1.0 `last-goodnight` | 84 | 71% | 34 | Wren, 1951. Rings the bell three times, walks through the empty village to the one lit house | Everybody has moved away. The lit house has been empty since Tuesday. A street lamp bends down: "Oh. There you are." |
| 1.1 `road-into-the-lake` | 124 | 66% | 28 | June. Records water, flagpole and sign in any order, then a bell that moves no needle | Toby never stops talking. Mom's car was found here. June sends him home alone, "before the lights come on" |
| 1.2 `beat-the-lamps` | 57 | 48% | 6 | June. Rides home beside Dez. The street lamps go on as she passes them; there is no winning or losing | The dam hums. Toby owes Dez a quarter. The Makis' porch light is always on |
| 1.3 `three-plates` | 122 | 70% | 26 | June. Bed, back door, telephone, in any order. Plays the tape back | Toby is gone. On the tape he answers from somewhere else: "I found a shortcut. There's a light on." |
| 1.4 `a-shortcut` | 63 | 70% | 22 | Toby, an hour earlier. Walks down the dry lake bed and knocks | The road goes on under the lake. No bugs on that light. The sign turns from 35 to 36. He is gone 7 minutes 15 after Start |
| 1.5 `twelve-past-three` | 59 | 93% | 15 | June. Opens the front door | A soaked girl followed the only light with moths: "Did they finish the dam?" |
| **2 The Bicycle** | 8.3 min | 84% |  |  |  |
| 2.0 `fourteen-hours` | 128 | 95% | 23 | Ada. Reads three signs on the shore, goes to the boat ramp | The bike has rusted for 35 years and has this season's hockey card in its spokes. Dr. Vale knows too much: "What time did he go in?" |
| 2.1 `toast` | 134 | 76% | 29 | June. Coat, calendar, television; then the back door | Wren is from 1951. It took Toby because she got out: "It counts us." The Navy goes from door to door |
| 2.2 `three-gardens` | 76 | 59% | 18 | June. Crouches and hides past two guards. The first place to be caught | A street lamp without moths stands in the alley, and bends |
| 2.3 `midnight-to-six` | 159 | 93% | 36 | Vic. Record, booth, microphone, receiver, window, telephone, window, test tone | Toby's voice comes from under the lake. Two lamps outside, then three. The Lamplighter hates a clear note |
| **3 Dead Air** | 6.4 min | 71% |  |  |  |
| 3.0 `one-coat-hanger` | 102 | 88% | 33 | Dez. Fetches three parts, wires a loop antenna, holds a note with Wren | The four rules: it counts us; warm lights lie; it hates bells; don't sit down |
| 3.1 `three-bearings` | 100 | 42% | 14 | Vic. At three places turns until Toby is quietest, then draws the lines on the map | He is in the middle of the lake, above the old church. Mom used to ring Vic's show and saw a light out there |
| 3.2 `shoreline-road` | 36 | 59% | 10 | Ray. Drives the truck to the end of the road | He has left a light on for two years. Somebody is standing on the water |
| 3.3 `on-the-line` | 93 | 72% | 9 | Ray. Hook, dock, winch; walks out to her; runs back and leans on the horn | The sign says pop. 36. It had Linnea's voice, and no moths |
| 3.4 `third-plate` | 53 | 97% | 0 | Ray. Goes in | Toby is alive. That voice "is how it got her, too" |
| **4 Pop. 36** | 5.2 min | 78% |  |  |  |
| 4.0 `somebody-elses-house` | 90 | 70% | 28 | Toby. Looks around, cranks the telephone, hides, leaves by the back | The lake is over the town. He hears the radio, and has not sat down |
| 4.1 `thirty-five-octobers` | 79 | 81% | 14 | Ada. Model, map, seven newspaper pages, the box from 1951 | One person every October, two the first year. At twelve Ada lied: she never saw Wren get on the truck |
| 4.2 `grade-six` | 88 | 68% | 1 | Toby. Sneaks to the school, takes the hand bell, rings it, runs for the church | The rules on the blackboard are Wren's. People stand and face the church. His mother moves: "Hide, baby." |
| 4.3 `you-got-old` | 58 | 100% | none | Watches | Ada tells Wren that she got on the truck |
| **5 Deep Bell** | 6.2 min | 78% |  |  |  |
| 5.0 `key-card` | 121 | 51% | 35 | Dez. Locker, breaker panel, Vale's office, past the guards | Vale "assisted": he led a stranger to the lake each year. In 1984 he found nobody in time, and it chose Linnea |
| 5.1 `man-with-the-clipboard` | 111 | 95% | 13 | Wren. Walks onto the ring, hums to the bell | The Navy's bell has the note of Wren's school bell. Toby sings to it. Vale's sum: one a year |
| 5.2 `the-sum` | 78 | 92% | 30 | June. Holds one key, "Don't let go"; runs out of the shaft | June will not give Wren back. Vale rings, and it comes |
| 5.3 `seventy-yards` | 65 | 82% | 6 | June. Runs for the gate | Ray's truck breaks the gate. Ada takes Vale away |
| **6 Lantern Night** | 8.9 min | 74% |  |  |  |
| 6.0 `live-for-once` | 225 | 85% | 65 | Vic. Three interviews, finds the lantern without moths, holds the microphone to the speaker | It hides in a party and calls Posy in her mother's voice |
| 6.1 `quarter-moon` | 102 | 76% | 0 | Vic. Runs Posy to the arcade, switches on eight machines | Wren has left. Her message on June's tape: "I'm being *tidy*." |
| 6.2 `tidy` | 100 | 64% | 8 | Wren. Walks to the end of the road, takes off her shoes, walks in | She goes back so that Toby can come up |
| 6.3 `very-small-dog` | 105 | 59% | 14 | Moose. Follows three smells, licks a face, barks three times | Toby is on the shore. "I didn't sit down, June." |
| **7 The Boy Who Came Back** | 9.1 min | 87% |  |  |  |
| 7.0 `normal-amount-of-nice` | 168 | 90% | 16 | Toby. Down the stairs, rubs a crayon over paper, reaches for the porch switch and leaves it on | Mom is down there and told him to hide. Moths are fussy: a light with moths is Ray's |
| 7.1 `under-the-blanket` | 157 | 82% | 39 | Ada at twelve, 1951. Goes for Wren, calls, runs, holds "Say yes" | She saw it take Wren and said "in the back, under the blanket". Wren's father went back to look: the thirty-sixth, whom nobody counted |
| 7.2 `hour-nobody-counts` | 219 | 89% | 134 | June. Takes the tape, says goodnight, meets Dad at the door | One hour happens twice and is not counted. Everybody has a job in the plan |
| **8 The Hour That Happens Twice** | 15.6 min | 69% |  |  |  |
| 8.0 `thirty-yards` | 137 | 74% | 81 | Ada. Follows the white line into the lake, past two voices | It copies voices and gets the words wrong. The sign has lost count |
| 8.1 `somebody-wrote-sorry` | 91 | 87% | 22 | Dez. Generator, breaker panel, switch | The street lamps of Old Marrow burn, and are real |
| 8.2 `if-you-can-hear-this` | 104 | 56% | 40 | Vic. Holds one key for 33 seconds | The whole shore turns on its porch lights, seen from the studio |
| 8.3 `facing-the-front` | 150 | 65% | 22 | June. Walks past the thing to the church, finds Wren, plays her the tape | Mom is there. Wren did not sit down |
| 8.4 `goodnight-again` | 160 | 88% | 33 | Wren. Rings five times, with Vale on the rope | The lost wake and leave as moths. Vale stays to ring |
| 8.5 `real-ones-have-moths` | 153 | 63% | 1 | June. Three times: which light has the moths? Then runs uphill | The stars are porch lights. One moth comes with her. Toby has the blanket |
| 8.6 `everybodys-home` | 138 | 54% | 21 | Ray. Sees to the children and Ada, steps outside, turns off the porch light | 732 nights. After the credits: pop. 1, a lamp, a moth |

The whole season: 68 minutes, 76% watched, 12 minutes of free movement, 1 minute of overlay games, 791 lines, 5,900 words, 76 things to use. Every one of the 76 is needed to go on.

## Threads the later scenes count on

- **Moths mean a real light:** 1.4 "There's no bugs on it.", 1.5, 2.2, 3.1, 3.3, 6.0, 7.0, 7.2, 8.0, 8.3, 8.5. **The count:** the sign in 1.4, 3.3, 8.0 and 8.6; 2.1, 4.1, 5.0, 5.2, 7.2. **One clear note:** 1.0, 1.1, 2.3, 3.0, 4.2, 5.1, 5.3, 6.0, 6.1, 8.4.
  **Don't sit down:** 2.3, 3.0, 3.4, 4.0, 6.2, 6.3, 7.0, 7.2, 8.3, 8.4, 8.5.
- **"Then you can't miss it":** 1.1, 1.3, 7.2. **The truck, "in the back", "under the blanket":** 1.0, 4.1, 4.3, 5.1, 5.2, 6.1, 7.1, 8.4, 8.5. **The light that is always on:** 1.1, 1.2, 1.3, 3.2, 3.3, 7.0, 7.2, 8.5, 8.6. **June's tapes:** 1.1, 1.3, 3.1, 6.1, 7.2, 8.3.
- **Mom rang the show:** 3.1, 3.2 (mostly not heard, see above), 8.2. **Toast:** 2.1, 3.4, 5.2, 6.1, 6.3, 7.0, 8.3. **The Lindqvists:** 1.0, 4.1, 6.2, 7.0, 8.4, 8.5. **Dez's quarter:** 1.2, 1.3, 7.0. **The song about a frog:** 5.1, 8.3.
- Said, but not to be seen in the picture: the flashlight in 2.0 (a brown rod with a red end), the hockey card in 2.0 (the close-up shows crank and pedals), the coat and its label in 2.1 (`inspect` at the coat's place shows the sink).

## Measuring a scene again

`playthrough.mjs` runs too fast for this and skips papers. A script of your own opens the game with `watch=1`, sets story mode (or the automated player is caught in 2.2 and 5.0) and listens in (`node your-script.mjs` from the root of the checkout):

```js
const p = await open('bot=1&watch=1&only=1&q=low&ep=3&sc=1');                 // open, finish: tests/lib.mjs
await p.waitForFunction(() => window.__g?.dir()?.w, null, { timeout: 120000 }); // a busy machine needs more than the usual 30 s
await p.evaluate(() => {
  const { E, ui, dir, settings } = window.__g, M = (window.__m = {});
  settings.story = true; E.draw = false; E.ff = 10;                           // ten steps a frame, no picture
  E.hooks.push((dt) => {
    const d = dir(); if (!d?.label || d.dead) return;
    const m = (M[d.label] ??= { total: 0, seen: 0, small: 0, free: 0 });      // small: overlay games and papers
    m.total += dt; m[E.cine ? 'seen' : d.modal ? 'small' : 'free'] += dt;
  });
  const sub = ui.sub.bind(ui), off = ui.subOff.bind(ui), lost = (M.lost = []); // lost: lines that were on the screen for 0.0 s
  let at = 0, line = '';
  ui.sub = (n, c, t) => { at = E.t; line = t; sub(n, c, t); };
  ui.subOff = () => { if (line && E.t - at < 0.1) lost.push(line); line = ''; off(); };
});
await p.waitForFunction(() => window.__log.some((l) => l.done), null, { timeout: 600000 });
console.log(await p.evaluate(() => window.__m)); await finish();
```

The panels of overlay games are drawn only while `E.draw` is on (`Mini.tick`), so they are blank in pictures from `sheet.mjs`; draw two frames before the picture.

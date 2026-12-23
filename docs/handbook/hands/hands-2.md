# Hands-on games: antenna, speaker posts, arc lamp, slides, labels, holding still

Six games for scenes. Each is one file in `src/play/mini/`. Try them with `?try=NAME`; the names stand with each game.

**The call.** Five of them run in the scene and give back what the player did:

```ts
const r = await s.mini(new Labels({ onRight: (id, n) => s.bark('wren', '...') }));
```

- Every option may be left out, unless it says _needed_.
- A callback that is not marked _waited for_ must not take time: use `s.bark` or `s.bg` in it, not `await s.say`.
- `secs` (seconds it took) is always in the answer. Let somebody remark on the rest.
- Nothing can be lost for good. The test player finishes all of them by itself.
- They work with mouse (locked or not), keys, gamepad and thumb. Upright phones get a picture of their own (460 x 720).
- They follow the player's settings: one press instead of holding a key or a finger down (`press`), no flashes from the arc (`flash`), a camera that
  stands still (`sway`).

| Game         | Scene                 | Try                                 | Usual length                                               |
| ------------ | --------------------- | ----------------------------------- | ---------------------------------------------------------- |
| `Aerial`     | `one-coat-hanger`     | `aerial`                            | 40 s                                                       |
| `whisperers` | `row-f`               | `speakerpost`                       | 25 s for each that counts                                  |
| `ArcLamp`    | `same-projector`      | `arclamp`, `arcout`                 | 35 s, 8 s                                                  |
| `Slides`     | `same-projector`      | `slides`, `slidelast`, `slideseats` | 25 s a slide                                               |
| `Labels`     | `please-do-not-touch` | `labels`, `labels2`, `labels3`      | 35 s                                                       |
| `HoldStill`  | `please-do-not-touch` | `holdstill`, `holdstill2`           | 75 s with everything that is said, 60 s without the keeper |

## `Aerial` (`aerial.ts`)

_A crate from the record shop turns on a broomstick; copper wire runs onto it, one tick for each corner. A knife takes the enamel off, and every
wire you cross has a note. Then nobody touches it, and it plays the notes back, from the other end. A coat hanger slides from wire to wire,
past a polka and the price of whitefish, until one turn glows and sings._

```ts
await s.mini(new Aerial({ turns: 40, sing: 35, onTurn: (n) => n === 10 && s.bark('toby', '...') }));
```

| Option                                                                          |                                                                                     |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `turns` 40, `sing` 35                                                           | how many turns, and which one sings (from the left)                                 |
| `crate`, `hanger`, `title`                                                      | words on the crate, on the hanger's paper, on the plan                              |
| `stations`                                                                      | `[[turn, 'what they say'], ...]`: other people on the air                           |
| `echo` `true`                                                                   | the wires play by themselves, once                                                  |
| `onTurn(n)` `onSlip(times)` `onBare()` `onEcho()` `onHear(said)` `onSing(turn)` | `onTurn` comes once for each number: good for talk while winding (about 17 seconds) |

Gives back `{ turn, neat, slips, secs, heard }`. `neat` 0 to 1: how evenly it was wound. `slips`: how often it was wound too fast and sprang off.

## `whisperers` (`speaker.ts`)

_Forty dead loudspeakers on posts in the moonlight. One of them is counting, in a small voice, and he has got as far as four thousand and six. You
put your ear to the wrong one, and it tells you that you left your grandmother._

A helper for the field itself, not a panel. The player walks, listens, and takes a speaker off its post with `use`.

```ts
const q = whisperers(s, POSTS, [4, 28, 40], {
  goal: 'Find the one that counts',
  onFind: async (k) => {
    await s.say('ray', '...');
  },
});
const r = await q.done;
```

In our own drive-in (`src/levels/drivein.ts`), from the gate to the fence:

```ts
const way = TRAIL.map((id) => POSTS.findIndex((p) => p.id === id));
const q = whisperers(s, POSTS, way.slice(0, 3), { hide: w.obj.field.hide });
```

`posts`: places on the ground, as `[x, z]`, `[x, y, z]`, a `Vector3`, or `{ p, yaw, row: 'F', n: 7 }` (`yaw` is where the speaker looks).
`real`: the index of the one that counts, or several, one after the other. When one is found he says one number to the end, `onFind` runs, and he
breaks off in the middle of a word; a moment later he goes on with the same number at the next post. Somebody who only follows his ears needs 15 to
60 seconds for each, so two or three are enough.

| Option                                       |                                                                                                                              |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `from` 4006                                  | the number he begins with                                                                                                    |
| `say(n)`                                     | what is said for a number, `''` for a crackle in the line. As it is: `spell(n)`, and one number in 23 is a crackle           |
| `voice` `'toby'`, `v` 0.75, `ref` 3          | whose small voice (an id from the cast), how loud, how far it carries (`ref` 6 is heard all over a field)                    |
| `talk`                                       | what the wrong ones say: `'...'` or `{ t: '...', row: 'F' }`. `OLD_TALK` is there already                                    |
| `who` `'radio'`, `name(row, n)`              | the voice and the name in the subtitle                                                                                       |
| `label` `'Listen'`, `goal`                   |                                                                                                                              |
| `build`, `h` 1.08, `out` 0.16                | `build: true` puts up posts and speakers as well. `h`, `out`: height of the speaker, and how far it stands out from the post |
| `hide(i, gone)`                              | for a place with speakers of its own: take this one off its post while he holds it, and put it back                          |
| `onFind(k, i)` _waited for_                  | the k-th one is found (from 0). He counts on meanwhile, more softly                                                          |
| `onWrong(i, n)` _waited for_, `onLost(secs)` | after a wrong one; after 30, 60 and 90 seconds without finding it                                                            |

The handle: `done` (gives `{ found, wrong, said, secs }`), `level` 0 to 1, `real`, `number`, `holding`, `off()`. Without sound: the nearest speaker
has a small lit dial, whose needle shows how near he is and nods with every word; and from nine metres on the words stand in the air over the right
one, the end of them first ("...six."), all of them close by. After 30 seconds he gets louder, and the speaker begins to glow green. Do not send
the hint moth to the target: that would give it away.

`spell(4006)` is `'four thousand and six'`. For the number that never appears (`names.md`) it gives `''`.

## `ArcLamp` and `Arc` (`arclamp.ts`)

_Two sticks of carbon behind dark glass, in a lamphouse somebody mended with tape in 1952. They touch, spit, and you draw them apart: a small sun.
It burns itself away, so your hand never leaves the knob. Then a moth sits down on the glass, right where you have to look._

```ts
const arc = new Arc(1);
await s.mini(new ArcLamp({ arc, moths: 5, onMoth: (n) => ... }));     // strike it, open the shutter, keep it alive
await s.mini(new Slides({ need: 'hats', arc }));                      // the same lamp burns down meanwhile
await s.mini(new ArcLamp({ mode: 'out', arc, usher: true }));         // pull the rods apart until it breaks
```

| Option                                                                                   |                                                                                                      |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `mode` `'strike'`                                                                        | `'strike'` from cold; `'keep'` it burns already; `'out'` pull it apart, with the moths leaving first |
| `moths` 5                                                                                | how many have to come before it is over                                                              |
| `burn` 1, `arc`                                                                          | how fast the rods burn; a lamp of the scene, which goes on burning                                   |
| `plate`, `plaster`, `note`                                                               | words cast into the metal, on the tape over it, under the glass                                      |
| `usher`                                                                                  | with `'out'`: somebody very tall stands before the screen down there, and turns round                |
| `onSwitch()` `onStrike(n)` `onOut(n)` `onBeam()` `onMoth(n)` `onShadow()` `onStretch(k)` | `onShadow`: a moth in the beam, as big as a house on the screen. `onStretch` 0 to 1, every step      |

Gives back `{ tries, outs, sticks, steady, moths, flicked, secs }`. `steady` 0 to 1: how well it was kept. `sticks`: how often the rods welded together.

`Arc` alone can light a scene: call `arc.step(dt, turn)` in a hook, and read `lit`, `light` (0 to 1), `gap` (1 is right).

## `Slides` (`slides.ts`, the slides in `courtesy.ts`, the audience in `house.ts`)

_A box of glass slides, thirty-five years dirty. You breathe on one, a word appears that somebody wrote with a finger, you wipe it with your sleeve.
It goes in upside down and backwards. It says LADIES, KINDLY REMOVE YOUR HATS, and in the dark a hundred hats come off._

```ts
await s.mini(new Slides({ need: 'hats', start: 'quiet', onShow: (id, right, picture) => screen(picture) }));
await s.mini(new Slides({ need: 'blank', blank: 'KEEP/TALKING', boy: true }));
```

| Option                                             |                                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `need`                                             | id, or several: it goes on until one of them was shown. Without it, any slide is enough                 |
| `only`, `start`                                    | which slides are in the box; which one stands up first                                                  |
| `blank` `'KEEP/TALKING'`                           | what is written on the clean glass, `/` for a new line. `''`: the player draws. `false`: no clean glass |
| `house` `'full'`                                   | `'full'`: the Lyric in 1951, and they do as they are told. `'seats'`: the empty Vista, whose seats obey |
| `boy`                                              | somebody small in the second row, who waves when the words are written by hand                          |
| `clean`                                            | a `Set` that remembers which slides are clean already. Keep it for the next time                        |
| `arc`                                              | a lamp that burns down meanwhile                                                                        |
| `ghost`                                            | what a finger wrote on it long ago. `false`: nothing                                                    |
| `look` 5.4                                         | seconds with the audience                                                                               |
| `onShow(id, right, picture)` _waited for_          | it is on the screen. `picture` is a canvas, 512 x 384, for the screen of the scene                      |
| `onPick(id)` `onGhost()` `onHand()` `onDoes(what)` | `onHand`: her hand crosses the light                                                                    |

Gives back `{ id, text, clean, upside, mirrored, tries, shown, secs }`. The clean glass has the id `blank`.

The twenty: `hats intermission quiet seats children popcorn crying villain before boots backrow glove dishes fire broken heat organ feet newsreel
thanks`. For any other screen: `slidePicture(slideOf('hats'), { sx: -1, sy: -1, dirt: 0.5 })` gives the same canvas (`-1` mirrored, on its head).
The projectionist is Reino N., the manager Mr. Ormsby, the organist his wife.

The real audience and the real machine (`src/levels/cinema.ts`) understand the same words: `onShow: (id, right, picture) =>
w.obj.machine.slide(picture)` and `onDoes: (what) => void w.obj.aud.obey(what)`.

## `Labels` (`labels.ts`, the things in `things.ts`)

_A glass case. Under a butter churn it says WASHING MACHINE, "Held one shirt". Slide the glass open and carry the card to the washing machine: it
shakes off the dust, turns once, and shows its true colors. A thing that is called by its name says thank you._

```ts
await s.mini(new Labels({ onRight: (id, n) => ..., onMitten: () => ... }));
```

| Option                                                                                            |                                                                                                                             |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `things` `['churn', 'pot', 'washer', 'pail']`                                                     | two to four, from left to right. Always both twins of a pair                                                                |
| `cards`                                                                                           | other words: `{ churn: { t: 'TITLE', b: 'Small print' } }`                                                                  |
| `sign`, `plate`                                                                                   | the sign on its chain, the brass strip below                                                                                |
| `mitten` `'lone'`                                                                                 | what hangs at the back: `'lone'` one child's mitten, October 1951. `'pair'` she has the other one with her. `false` nothing |
| `mittenCard`                                                                                      | its card `{ t, b }`                                                                                                         |
| `onOpen()` `onRead(id, under)` `onWrong(card, under)` `onRight(id, n)` `onAll()` `onMitten(pair)` |                                                                                                                             |

Gives back `{ moves, wrong, first, read, mitten, secs }`. `first`: the first one that was right. Afterwards `w.obj.cards.fix()` puts the same four
cards right in the History Room (`src/levels/museum.ts`).

The twins, each under the other's card: `churn washer`, `pail pot`, `snowshoe beater`, `tongs curler`, `banjo warmer`, `jack trap`, `trumpet funnel`,
`tureen spittoon`. For cases in 3D: `THINGS[id].draw(g, 0)` paints a thing on a 200 x 200 canvas, standing on y = 196; `.t` and `.b` are its card.

## `HoldStill` (`holdstill.ts`)

_She stands among plaster children with the school bell in her raised hand. He reads the label aloud. The clapper swings a little. Her breath shows on
the glass. A moth comes down out of the lamp, and walks up her nose._

In the 3D view, with its own cameras. The clapper is the meter for the hand, the glass is the meter for the breath, and his head says when it
matters: down, he reads; up, he looks at her.

```ts
await s.mini(new HoldStill(s, { reader: vale, at: 'glass', from: 'door', keeper: kivela, others: [[x, y, z], ...] }));
```

| Option                                                                              |                                                                                                                                    |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `reader` _needed_                                                                   | the actor who comes, looks and reads                                                                                               |
| `who`                                                                               | who holds still, looking at the glass. Whoever is being played                                                                     |
| `at`, `from`, `to`                                                                  | where he stands (1.6 m in front of her), where he comes in, where he goes. Without `from` he is there already, and stays           |
| `keeper`, `keeperName`, `dustAt`                                                    | the one with the feather duster. She explains away what he hears, and dusts everybody in the end. Without her, the radiators do it |
| `door`                                                                              | `{ open(), close() }`: a glass door, which she opens to get at the girl, and shuts again                                           |
| `others`                                                                            | the heads of the figures that really are plaster. He counts them, and then looks at her, and does not say it                       |
| `glass` 0.6                                                                         | how far the glass is in front of her nose. `false`: none                                                                           |
| `bell` `true`                                                                       | `false`: her raised hand is empty. A thing of the room: it is gone from there while she holds hers                                 |
| `label`, `count`, `quiet`, `cover`, `words`                                         | what is said. `count`: he counts after this line of the label (from 0), -1 never. `quiet: []` leaves the quiet part out            |
| `moth` `true`, `hard` 1                                                             |                                                                                                                                    |
| `onLook(n)` `onRing(n)` `onCover(n)` `onMoth()` `onSneeze()` `onQuiet()` `onDust()` |                                                                                                                                    |

Gives back `{ rang, breaths, sneezed, covers, perfect, secs }`. `perfect`: a better dummy than the dummies. It gets easier each time he notices something.

In the History Room, with the girl on the mark `girl`:

```ts
await s.mini(new HoldStill(s, { reader: vale, keeper: museumStaff(s).kivela, ...w.obj.hold, to: 'door' }));
```

What any other room needs: a mark for her that faces the glass, half a metre behind it. On the other side a metre and a half of floor for him, and one
more behind his back, with nothing tall there (the camera looks over his shoulder). Half a metre free at her left, for the keeper. Colliders of the glass with
`nocam`. Marks under a ceiling with a `y` of their own, or people stand on the roof. The keeper may sit and be busy: she gets up for this, and goes back to it. He walks out by himself
while the scene goes on.

## For whoever writes another one

`bench.ts` is the workbench these games share. `class X extends Bench<Answer>` has `play(dt)` for what happens and `paint(g)` for the picture. The test
player never calls `paint`, so nothing may happen there. The hand is read already: `press`, `down` (also true after one press, for people who cannot
hold a key), `move` (stick or keys), `cx, cy`, `byKeys`.
`steer(dt, speed)` lets stick and keys push the pointer; if the class `Mini` ever does that by itself, take it out here.
`keys(keyboard, touch, pad, say)` sets the line under the picture, and `say` holds the sentences for the button "Help", one for each press. After the last
one comes "Look for what glows": then `glows` is above 0 for three seconds, and `paint` puts `glow(g, x, y, r, this.glows)` where a hand should go next.
`tall` says that it is an upright phone. Paint: `ink thing box sheet tape wood brushed words lines hatch shadow lamplit arrow check moth`, and `bake` for
whatever does not change. Noises: `snd.tick knock clunk scrape pluck squeak slide huff glint thump spring crackle pencil`. `bump(ms, k)` is a small knock in the hand, on phones and pads. `tell('the bell in her hand', p)` puts a noise into words for
people who cannot hear it. An effect of `A.sfx` has words of its own: use it only where they are true ("glass breaks").

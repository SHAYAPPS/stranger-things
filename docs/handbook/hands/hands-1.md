# Hands-on games: hockey cards, dominoes, pins, filmstrip, things that beep, poster

Six games for scenes, in `src/play/mini/`. Try them with `?try=NAME`; `?try=cards` shows all the cards on one sheet, `?try=spokes` the one in the
spokes of a bicycle.

**The call.** Four of them are panels: they run in the scene and give back what the player did.

```ts
const r = await s.mini(new HockeyCard({ onPull: () => s.bark('toby', "That one's not for *trade*.") }));
await s.say('toby', r.card.toby);
```

- Every option may be left out.
- A callback must not take time: use `s.bark` or `s.bg` in it, not `await s.say`.
- `secs` (seconds it took) is always in the answer. Let somebody remark on the rest.
- Nothing can be lost for good. The test player finishes all of them by itself.
- They work with mouse (locked or not), keys, gamepad and thumb. Upright phones get a picture of their own, with all text at least 13 px high.

| Game                         | Scene                                       | Try          | Usual length                |
| ---------------------------- | ------------------------------------------- | ------------ | --------------------------- |
| `HockeyCard`                 | `three-dollars`                             | `hockeycard` | 20 to 45 s                  |
| `Domino`, `dominoRun`        | `nobody-move-it`, `normal-amount-of-nice`   | `domino`     | 40 to 70 s, then 20 to 25 s |
| `Pins`                       | `fourteen-hours`                            | `pins`       | 40 to 60 s                  |
| `Filmstrip`                  | `here`                                      | `filmstrip`  | 80 s, less with `from`      |
| `beeper`, `hush`, `listener` | `everything-beeps`                          | `beeps`      | 12 to 15 s for each thing   |
| `Poster`, `hangPoster`       | `have-you-seen-him`, and wherever one hangs | `poster`     | 25 to 45 s                  |

## `HockeyCard` (`hockeycard.ts`, the cards in `cards.ts`)

_Three cards fanned in a small dirty hand over a shop counter. One comes up to be looked at, is turned over, says where a man was born and how
many minutes he sat in the box. A slab of gum is stuck to the first back. When you pull one out, the small hand holds on for a moment._

```ts
const r = await s.mini(new HockeyCard({ cards: [12, 25, 20], onGum: () => s.bark('toby', '...') }));
setFlag('card', r.n); // src/play/state.ts. On Tuesday it comes out of the lake: cardModel(flag('card'), { wet: 1 })
```

| Option                                                          |                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `cards` `[12, 25, 20]`                                          | two to five of them, by the number on the back: 1 to 10 and 12 to 31                  |
| `on` `'counter'`                                                | what is behind the hand: a shop counter with three dollars on it, or `'dark'`         |
| `note` `'BULB'`                                                 | what he wrote on his hand so as not to forget it                                      |
| `gum` `true`                                                    | `false`: no gum                                                                       |
| `onLook(n, side, card)` `onGum()` `onPull(n)` `onPick(n, card)` | `side` is `'front'` or `'back'`. `onPull`: he is holding on; a good moment for a line |

Gives back `{ n, card, looked, read, flips, gum, secs }`. `looked` and `read`: numbers of the cards that were held up, and turned over. `card.toby`
is what Toby says about that card; there is one for each of the thirty.

**The cards as data.** `CARDS` (30), `CLUBS` (12), `LEAGUE`. All players, clubs and towns are ours and never existed: keep it that way.

| Call                             |                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `cardArt(g, w, h, n, { wet })`   | draws the front of card `n` in any size. 5 : 7. `wet` 0 to 1: a night in the lake                   |
| `cardBack(g, w, h, n, { wet })`  | the back                                                                                            |
| `cardTex(n, 'front', wet)`       | the same as a texture                                                                               |
| `cardModel(n, { wet, bend, k })` | a card to lie or stand in the world, life size, standing on its lower edge, face to +z. `k`: bigger |
| `cardOf(n)`, `clubOf(card)`      | the data. `crest(g, x, y, r, club)` draws a club's badge                                            |

A new card is one more entry in `CARDS`: a mug (head, hair, eyes, brow, nose, mouth, `also`), a background, numbers, one fact, one line for Toby.

**The card in the spokes** (`spokes.ts`). _A clothespin holds it to the frame, and it stands in the way of eighteen spokes: tick, tick, trrrr._

```ts
const c = spokeCard(s.w, bike, flag('card') ?? 25, { on: false }); // nothing there yet
await c.clip(); // `three-dollars`: the pin goes on, with a snap. 0.7 s
const c = spokeCard(s.w, rusted, flag('card') ?? 25, { wet: 1 });
await c.flap(); // `fourteen-hours`: a hand turns the wheel a little; it creaks, and one spoke lets go of the card. One flap. 1.7 s
```

It follows the back wheel by itself, whoever turns it, and makes its own noise from where it is, so it goes up the road with Toby. It keeps quiet while the
player rides that bicycle, because the bicycle makes that noise then. `c.p` is where it is, `c.rate` how many spokes a second (0: the wheel stands),
`s.shot({ ...c.view(), dur })` looks at it. `side: -1` puts it on the other side; `1` is the one that is up after `bike.lay()`. The plain card that every wheel
is built with is hidden by it.

## `Domino` and `dominoRun` (`domino.ts`, `domino-line.ts`)

_A strip of masking tape with twelve pencil marks on the floor, the end of the row on the left, a box of dominoes, a dog's rump under a blanket.
You carry a piece down, it rocks, you hold still, you let go. Too fast and three fall over, never more: an eraser stands after every third one,
because somebody has done this for three weeks. The seventh is home-made, and it is a seven. Once the dog dreams and his tail thumps the floor._

```ts
const r = await s.mini(new Domino({ n: 12, onFall: (k) => s.bark('toby', '...'), onThump: () => s.bark('dez', '...') }));
```

| Option                                                                         |                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `n` 12                                                                         | how many to stand                                                                     |
| `last` `false`                                                                 | the place marked MINE stays empty (Monday). `true`: it gets its domino too (Saturday) |
| `who` `'june'`                                                                 | whose hand: june, toby, dez, wren                                                     |
| `hard` 1                                                                       | 0 forgives nearly everything, 1.5 is a wobbly floor                                   |
| `seven` `true`, `thump` `true`                                                 | the home-made one; the dog                                                            |
| `onPlace(k, left)` `onTouch()` `onFall(k)` `onNudge()` `onSeven()` `onThump()` | `onTouch`: two of them touched and nothing fell. `onNudge`: a small finger helps      |

Gives back `{ placed, fell, touched, nudged, secs, steady }`. `steady`: nothing fell and hardly anything touched.

**The push.** A finger, one push, the camera goes along with the row. Holding `use` tips the first piece; letting go too early rocks it back.

```ts
const r = await dominoRun(s, w.obj.domino, { who: 'june', cuts: [[60, w.obj.cams.sofa]], onPart: (k) => k === 0.5 && s.bark('toby', '...') });
```

| Option                                                         |                                                                                                                                                                                                                |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `who` `'june'`, `push` `true`, `stay` 1.2                      | whose finger; `push: false` lets it go by itself; seconds the camera stays afterwards (4 with a `ride`)                                                                                                        |
| `cuts`                                                         | `[[from piece number, how], ...]`. How: `'above' 'chase' 'ahead' 'side' 'right'`, a camera `{ from, look, fov }` (without `look` it turns after the falling piece), or `null`: as it would have done by itself |
| `onTry(n)` `onPush()` `onStep(i, n, p)` `onPart(k)` `onLast()` | `onPart`: 0.25, 0.5, 0.75 of the way. `onLast`: the last one is down                                                                                                                                           |

Gives back `{ n, tries, secs, whole }`. `whole: false`: it stopped short, because the last piece is missing.

It works with **any row** that has `pts` (where the pieces stand, in the order they fall) and `run(onStep)`: the loft's `w.obj.domino` is one.
`tall`, `lean(k)`, `wobble(i, k)`, `finish()` and `ride()` are used if it has them. `ride()` is a camera that knows the room (the loft has one): then
`cuts` are only needed where you want something else. Without one the run looks for a view with nothing in front of it.

The first picture stands half a step behind the finger, to its right, or to its left if something is in front of the lens there. Keep one of the two
sides free of furniture, and put nobody there.

**A row of your own**, for a floor, a table, a school corridor:

```ts
const line = new DominoLine(s.w, {
  at: [2, 0, 1],
  yaw: 0.5,
  legs: [
    {
      way: [
        [0, 0, 0],
        [1.4, 0, 0],
        [1.8, 0, 0.6],
      ],
      view: 'chase',
    },
  ],
});
await dominoRun(s, line);
```

- `way` points are `[x, height, z]`. A new height is a step up (a pile of books: `book(...)` builds one); a fourth value `1` makes it a slope.
- `then` in a leg is what its last piece sets off before the next leg begins: `board({...})` a skateboard on a ramp, `tail({...})` the tail of a
  sleeping dog (`new Sleeper()` from `h1-dog.ts`, or a dog of yours with `root` and `tail`), `bell({...})` a spool that runs up a string and rings.
- `COURSE({ at, yaw, dog, onWait, onThump, onRing })` is a whole one, 4.6 by 2.4 m, with books, board, dog and bell; `props(line)` puts the books, the
  ramp and the post around it. `onWait`: one of the dog's eyes is open and nobody knows how this will go on.
- `line.last(false)` takes the last piece away, `line.finish()` lets everything lie there, `line.reset()` stands it up again.

## `Pins` (`pins.ts`)

_The county map on the hood of the Chief's car: a coffee ring, a bitten pencil, five pins, string. Ada has written down what each of five people said
they saw. You put the pin where they said it was, and a string runs to it from where they stood. After the second pin the wind lifts a corner, and
on the back of the map there is a frog in crayon, signed TOBY. You put the mug on it. Five lines, and they do not meet anywhere._

```ts
const r = await s.mini(new Pins({ onPin: (i, w, first) => s.bark('ada', w.then || '...'), onBack: () => s.bark('ray', '...') }));
```

| Option                                                                                                     |                                                                                             |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `people` `witnesses()`                                                                                     | who has seen something: `{ who, at, said, then, from, to, r, sketch, hint }`, see `Witness` |
| `wind` 2                                                                                                   | after how many pins the wind comes. -1: a calm evening                                      |
| `back` `true`                                                                                              | the frog                                                                                    |
| `onNote(i, w)` `onPin(i, w, first)` `onWrong(i, near, tries)` `onWind()` `onBack()` `onHeld()` `onLines()` | `near`: what the pin was next to instead ("the sawmill"). `onLines`: all the strings are up |

Gives back `{ right, wrong, held, secs }`. `right`: pins that were right at once. `held`: seconds until something stood on the corner.

`WITNESS` has seven people under the names the townsfolk have: `toivo lempi helmi fern wally otto posy`. They say on the pad what they say on the shore.
`witnesses()` is the usual five: Toivo, one of the Aho sisters (the one who has told her: `flag('saw.helmi')`), Fern, Wally, and Posy last. Others:
`people: ['toivo', 'otto', 'posy'].map((k) => WITNESS[k])`.

`from` and `to` are places on the map, 900 by 620. `said` has to name something that can be found on it. `countyMap(g)` draws the map alone, for a wall.

## `Filmstrip` (`filmstrip.ts`, the frames in `strip.ts`)

_A dark classroom, the heads of the sixth grade, a projector with a knob, a cassette that beeps when it wants the next picture. "The Dam and You",
1952: fourteen painted frames, friendly, reasonable and slightly too sure of themselves. After ten of them the tape begins to run down. In the
twelfth there is somebody tall where there was only a street lamp. Turn on, turn back: there is only the lamp._

```ts
const r = await s.mini(new Filmstrip({ onTall: () => s.bark('dez', '...'), onGone: (back) => s.bark('dez', back ? '...' : '...') }));
```

| Option                                                                                                       |                                                                                              |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `from` 0, `to` 13                                                                                            | the first and the last frame. The whole of it is 80 s; `from: 6` is 45                       |
| `tall` `true`                                                                                                | `false`: an ordinary lesson. The tape never slows, and the lamp is a lamp                    |
| `pace` 1                                                                                                     | 1.3 for a slower reader                                                                      |
| `words` `true`                                                                                               | `false`: no words under the picture; the scene says them itself from `onLine`                |
| `list`                                                                                                       | another strip: `{ say, secs, art(g, { tall, gone }) }`, drawn at 800 by 600                  |
| `who` `'dez'`                                                                                                | whose hand is on the knob                                                                    |
| `onLine(i, text)` `onBeep(i)` `onFrame(i, how)` `onBehind(i)` `onSlow()` `onTall()` `onGone(back)` `onEnd()` | `how`: right, early, late, back, again. `onBehind`: the tape has gone on without the picture |

Gives back `{ right, early, late, saw, back, looked, secs }`. `saw`: he stood there and they saw him. `back`: they turned back to look again.
`looked`: for how many seconds he was on the screen.

`slideTex(i)` is a frame as a texture for a screen in a room, `slideArt(g, w, h, i, { tall, gone })` the drawing. `TALL` is the number of that frame (11).

## Things that beep (`beeps.ts`)

_Everything in 1986 beeps. A watch in a coat, a clock radio that has been wrong since the last power cut, a fire engine that drives in circles, a telephone,
a smoke alarm that would like a new battery and has said so since spring. Each has its rhythm, its light and one way of its own to be made to stop.
Every cry writes its word in the air, and a ring runs over the floor until it reaches somebody's ears._

Not a panel: the player walks about. It can be played without sound: word, light, ring, and an arrow at the edge of the picture for whatever is not in it.

```ts
const B = s.w.obj.beeps; // the loft has five of them
const ears = listener(s, { who: gil, through: 0.4, onStage: (n) => n === 2 && s.bark('gil', '...') });
const r = await hush(
  s,
  [
    beeper(s, { at: B.watch, after: false }),
    beeper(s, { at: B.radio, after: false, onQuiet: () => s.bark('dez', '...', { radio: true }) }),
    beeper(s, { at: B.toy, pillow: ['sofa1', 'bed'], after: false }),
    beeper(s, {
      at: B.phone,
      after: false,
      onAnswer: async () => {
        await s.say('...', '...');
      },
    }),
    beeper(s, { at: B.smoke, after: false }),
  ],
  { ears, onSilence: () => s.bark('me', '...') },
);
if (r.heard > 0.9) {
  /* he had his foot on the ladder */
}
```

**`beeper(s, o)`** makes one thing beep.

| Option                           |                                                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `at`                             | a mark, `[x, z]`, `[x, y, z]`, or a thing of the level's own: `{ id, name, p, stand, blink(on) }`                       |
| `sound` `'watch'`                | `watch` `toy` `radio` `phone` `smoke`, or a voice of yours: `{ word, c, every, stop, reach, flash, cry }`, see `VOICES` |
| `every`, `reach`                 | seconds from cry to cry; metres it can be heard                                                                         |
| `stop`                           | `hold` its button, take its `battery` out, put a `pillow` on it, `unplug` it, `answer` it. Each voice has its own       |
| `model`                          | without it you get ours, which belongs to the sound. `false`: the level already has one. Or an object of yours          |
| `after` 0                        | seconds until it begins. `false`: not until `hush` says so                                                              |
| `plug`, `cord`, `wrong`          | for `unplug`: where the socket is, corners for the cord, other plugs next to it: `[{ at, f }]`                          |
| `pillow`                         | for `pillow`: one place or several where pillows lie                                                                    |
| `drive`                          | `{ at, r }`: it drives round that circle until you have caught it                                                       |
| `onAnswer`                       | for `answer`: who is on the line. May take its time: the receiver is put down when it is over                           |
| `stand`, `yaw`, `name`, `labels` | where to stand for something that is hard to reach; other words for the prompts                                         |
| `onCry(b)` `onQuiet(b)`          |                                                                                                                         |

**`hush(s, list, { ears, order, goal, onStart, onQuiet, onSilence })`** waits until all of them are quiet and leads the moth from one to the next. In the
order `'worse'` one begins, then two, then another, and the last one waits until everybody has breathed out (`onSilence`). `'all'`: at once.
Gives back `{ secs, heard, cries, order }`. `heard` 0 to 1: how sure he was at the worst moment.

**`listener(s, { who, through, calm, onHear, onStage })`** is somebody in the next room (or a place). An ear drawn over his head
grows with everything he hears, with one, two or three waves at it; the stages are 0 nothing, 1 he lifts his head, 2 he stands and listens, 3 he is coming to look. `through` 0.5: how much gets through the wall. `ears.cover(6)`: for six seconds he hears
nothing, because somebody has dropped a wrench or is asking him about his mother. `ears.ease()`: he forgets half of it. `ears.stop()` when the scene is over.

`soundMark(s, p, 'thump', { reach: 5 })` shows any other sound the same way. `b.start()`, `b.quiet()`, `b.remove()`, `b.state` for a thing by itself.

## `Poster` (`poster.ts`, the sheet in `h1-poster.ts`, the windows in `h1-windows.ts`)

_A shop window, the owner's knuckle against the glass from inside: there. June holds the sheet flat, Dez has the roll. Pull a strip, bite it off, stick
it over a corner. Too long and it sticks to itself. A gust turns the paper before the second strip. Behind the glass something goes on: a cat, a train,
a man who is being shaved. Then you step back and see how crooked it is._

```ts
const st = await s.mini(new Poster({ at: 'heron', onThing: () => s.bark('dez', '...') }));
setFlag('hung.heron', st); // plain numbers
hangPoster(w, [x, 1.5, z], yaw, st, { pane: [1.8, 1.4], day: 0 }); // and in every scene of the next three days, with day 1, 2, 3
hangPoster(w, [x, 1.5, z], yaw, flag('hung.heron') ?? somePoster(1), { day: 3 }).take(); // `twenty-two-cents`: only tape and torn corners stay
```

| Option                                                                                                     |                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `at` `'heron'`                                                                                             | whose window: `heron soundbarn hardware peltier reel hobby barber bakery arcade lanes cleaners`; anything else is a shop with nobody in it |
| `sign` `line`                                                                                              | other gold letters on the glass: `{ at: 'out', sign: 'Drugstore', line: 'since 1909' }`                                                    |
| `strips` 4, `torn` 0                                                                                       | how many it takes; how many are torn off already and wait on the friend's hand (for the fourth and fifth window)                           |
| `wind` 1                                                                                                   | 0 still air, 2 it wants to be a kite                                                                                                       |
| `who` `'june'`, `mate` `'dez'`                                                                             | whose hands; who has the roll                                                                                                              |
| `where`                                                                                                    | another place than the owner's own, in fractions of the pane. `false`: nobody minds                                                        |
| `thing` `true`                                                                                             | `false`: nothing happens behind the glass                                                                                                  |
| `art`                                                                                                      | another sheet than ours: `(g, w, h) => void`, width : height = 0.76                                                                        |
| `onPlace(near, tilt)` `onTape(k, holds)` `onWaste(why)` `onGust(tilt)` `onSlip()` `onThing()` `onDone(st)` | `why`: `long` it stuck to itself, `short` only a crumb, `glass` or `paper` it holds one of the two                                         |

Gives back the poster as it hangs, a `PosterState`: `{ x, y, tilt, strips, loose, wasted, straight, asked, secs }`. `tilt` in degrees, clockwise. `loose`:
corners that nothing holds. `asked`: it is where the owner wanted it. Plain numbers, so it can be saved.

| Call                                                            |                                                                                                                                                                                                    |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hangPoster(w, at, yaw, st, { pane, day, seed, w, out, gone })` | hangs it up. `at`: the middle of the pane; `yaw`: which way the pane looks. `day` 0 to 3: rain, sun, one strip lets go. `.take()`: it comes down, the tape stays; `gone: true`: it is down already |
| `posterMesh(st, { day, seed, w })`                              | the same without a place, looking along +z                                                                                                                                                         |
| `somePoster(seed)`                                              | one that somebody else has put up, for the windows the player has not done                                                                                                                         |
| `posterArt(g, w, h)`                                            | the sheet alone: for a copying machine, a pile, a bag                                                                                                                                              |
| `tobyPhoto(g, w, h)`                                            | his photograph alone, for the front page: `current(g, w, h, 'tue', tobyPhoto)`                                                                                                                     |

A new window is one more entry in `SHOPS`: a sign, a line, whose finger, where, `paint(g)` once, `live(g, mood)` every frame, in a space of 1000 by 700.

## For whoever builds the next one

- `h1-kit.ts` has what all six share: `room(wide, tall)` picks the picture for a wide screen or an upright phone (`px(n)`: never smaller than 13 px there), `Hand` makes one
  pointer out of mouse, thumb, keys and stick, `layer` keeps a drawing, `line spline blob paper tape halftone finger flesh` draw with ink, `snd` and `play` are the small sounds.
- `haze(g, w, h, 3, (g) => ...)` draws something out of focus. Do not use `g.filter`: Safari does not know it, and what you wanted soft has hard edges there.
- `h1-hands.ts`: `fanHand`, `pinchHand`, `palmHand` are drawn hands with sleeves (`SKIN` and `SLEEVE` by name). `len` is how long the arm is: it has to leave the picture.
- Every panel has `hint()`, one sentence for somebody who is stuck, and `spot()`, `[x, y, radius]` on the canvas of the next right thing, or `null`. The help bar can use both. `auto()`
  does the rest at a person's pace.

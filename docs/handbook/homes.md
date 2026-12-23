# The Whitlocks' kitchen, the police station, Marrow Lanes

Three places indoors. Each one is a level (`src/levels/whitlock.ts`, `police.ts`, `lanes.ts`) with a folder of the same name for its parts,
a list of marks, a list of camera places that work (`CAM`), and one call that puts in everything there is to touch.

```ts
const o = (await s.level(() => lanes('league'))).obj; // or s.w.obj afterwards
lanesLife(s); // whitlockLife(s), policeLife(s): optional things, never in the way
s.shot({ ...(LANES.in as any), dur: 8 }); // import { CAM as LANES } from '../levels/lanes'
```

Look at them without an episode:

|                               |                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `?try=whitlock&when=thu`      | walk about in the house, with Lorraine at the stove. `when=dark`: two hours later, all lanterns lit           |
| `?try=birthday`               | find the date, the evening falls, the curtain                                                                 |
| `?try=police&day=fri`         | the front, and three people in the small room. `day=sat`: the letters                                         |
| `?try=lanes&day=open`         | from the door to the door on a weekday, with a game to play. `day=league`: Saturday                           |
| `?try=bowl&frames=10`         | straight to lane four                                                                                         |
| `?try=thirtysix`              | plug, lamps, thirty-six names, people standing up                                                             |
| `?try=homes&level=lanes:open` | the test player touches every single thing once, as seven different people. Run it after changing a `...Life` |

All of them take `&who=`. What people say about a thing depends on who is looking: every `By` table has a list per person, and somebody who
is not in the list does not get the offer. To add something to touch: one `see(...)` or `s.side(...)` in that place's `life.ts`.

**Lines of people the town does not have yet** work anyway: `s.say('dot', ...)`, `s.say('kyle', ...)`, `s.say('ed', ...)` have a voice from
`lanes/people.ts` until the folk writer's own comes along and replaces it. The faces of Marcus and Lorraine are taken from the folk writer's too.

---

## The Whitlocks: `whitlock('thu' | 'dark')`

The same plan as the Makis' (`house.ts`): stove, sink, back door, arch and stairs are where June's are. Everything else is somebody else's.
Thursday, five in the afternoon. `o.dusk(k, secs)` lets the evening fall: 0 five o'clock, .45 the last sun on the shelf, 1 night. `o.evening(k)` does it at once.

**People.** `o.looks`: `marcus`, `marcusOut` (tie, jacket, boots: on his way), `lorraine`, `dez` (at home, without jacket and backpack). Use them:
`s.actor('marcus', 'marcus', undefined, o.looks.marcus)`, then `sit(s, a, 'marcus', s.yawOf('marcus'))`. `SAYS` has the names for `s.say` until the town knows them.

**Marks.** `dez` and `marcus` (chairs at the table), `lorraine` (at the stove, looking at them), `chairA chairB chairC stove sink sinkL counter table tableE sew card
photos backdoor arch door hall phone frontin frontout coats stairs living board hifi sofa plant`.
**Cameras.** `table window hands card photos sink wide arch`.

**The date.** October 9, 1946: `BIRTHDAY` (`.text .short .code = [10, 9, 46]`) in `whitlock/prints.ts`. It is in five places, each honest, each with its own way of being found:
the card on the shelf over the sewing machine, the recipe tin, the back of a photograph, the plate under the machine, the calendar.

```ts
const how = await findBirthday(s); // goal, five prompts, a close look, what Dez thinks. 'card' | 'recipe' | 'photo' | 'machine' | 'calendar'
whitlockLife(s); // after it: the other four can still be looked at
await drawCurtain(s, { secs: 3.4, on: (k) => {} }); // hold the button and he does it slowly. Let go and it stays where it is
```

**The street lamp that should not be there.** `o.extraLamp.show(true)` puts it behind the window over the sink, where `LAMP_STEPS` in `play/finds/lamp.ts` says it stands that evening. It comes on
a moment after the honest ones, and it has no moths; they have. `.show(true, true)` lights it at once, `.light .p .top .yaw` are as in the town. Cameras `sink` (the window with
half a curtain on each side) and `lamp` (only the window) hold two lights: on the left the bulb over the back door of the Lanes, which has always been there, with its moths; on the right the new lamp, without any.
Nobody has to point. With the curtain drawn there is still a pale spot on the cloth.

**The lanterns.** Forty houses, each a different one, drawn from the plat map and lettered: `FORTY` in `whitlock/lanterns.ts` is the list, with who lived there.
Thirty-nine hang and stand about (`o.forty`, one mesh; `.all(on, now)`), the fortieth is `o.blank`, on the table, without a name.
Three of them keep one dark window, whatever Lorraine does: Aalto, Calloway and Koski. She drew them all lit. Nobody mentions it.

```ts
o.blank.bell('CALLOWAY');       // letters it and draws the bell. Or o.blank.paint(canvas) with somebody's own painting (front, 2:1)
o.blank.lit(true);              // its bulb
o.wave(3);                      // all forty, one after the other, through the house
line(...), rope(...), barrel(...) // the same houses for a festival
```

**Things.** `o.lamps(on)`, `o.curtain(q)` (0 open, 1 drawn; without a number it tells), `o.radio.p`, `o.hifi`, `o.paper` (Thursday's, on the coffee table), `o.sewing`, `o.tester.l`. Before dark the small radio gets
Marrow, which on a Thursday is polka; after dark it gets Detroit, and "Save Me the Corner Piece" is Lorraine's song. Her copy of it lies on the hi-fi. `lift(s, thing, ...)` in `held.ts` takes something off a shelf, turns it over in
front of the camera and puts it back; the recipe tin and the photograph do it.

---

## The police station: `police('fri' | 'sat')`

Friday noon, rain; Saturday, after it. The street side is +Z. The front office, one cell full of lost property, the small room behind it.

**Marks.** Small room: `ada` and `vale` (chairs, facing each other), `third` (the empty chair), `gil` (in the doorway), `smallin window mirror corner behindvale`.
Front: `door doorout counter counterin gate gatein pew1 pew2 pew3 board gildesk adadesk` (both are chairs) `desk deskL deskR radio coffee cell smalldoor glass shelf bare meter streetwin wrapped`.
**Cameras.** `both rain vale ada gil things` in the small room; `front desk letters shelf bare cell bernice` outside it.

**The table** (Friday): `o.things.rule snare map boots ledger pencil`, each `{ g, p }`: `g` is a group that may be picked up, turned over and moved, `p` where it is. The boots (`police/boots.ts`) are unlaced, worn pale at the toe,
and have a sole. `o.table` is the place and height of the table. The lamp over it is low on purpose: with more light nobody can read the paper.
**The mirror** shows the room; whoever stands behind it, in the front office, is left out of it, and mark `glass` is where they would stand. **The lantern** (`o.lantern.g`, Friday) is on the shelf in the front, half finished, its name turned to the wall. She makes the same one every year; on Saturday there is only a ring in the dust, because by then it hangs in the street. The pale patches on the wall and their nails (`o.bare`) are where other chiefs had their pictures.
**The letters** (Saturday): `o.letters.g`, thirty-five in a string, `o.letters.string` is the string; `o.coins` twenty-two cents, waiting.
**The cell**: `o.cell.try()` rattles, `o.cell.shut()`. **Light**: `o.front(on)`, `o.smallSwitch`; tags for `s.lights`: `front small cell day radio street over`.
`o.small` is the door of the small room (`.open() .close() .snap(k)`), `o.streetAt` and `o.smallAt` where to press. `o.paper` is the paper of the day, on the counter; `o.calendar` the only picture in the room. It is a cow, so it does not count.
On Friday `env.rain` is set: the rain is outside, for the ear.

---

## Marrow Lanes: `lanes('league' | 'open')`

`league` is Saturday evening, thirty people's coats. `open` is a weekday after school: daylight, two lanes lit, Dot, Kyle, nobody else.
Lanes run to −Z, the door is at +Z. Six lanes; lane four is the player's.

**Marks**, all of them also as `lanes.<mark>`, for the town's own people:

|                                                                                            |                                                                  |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `seat1`...`seat24`                                                                         | two rows, facing the lanes. 1 to 12 in front, 13 to 24 a step up |
| `stand1`...`stand24`                                                                       | in front of each seat                                            |
| `ada`, `adawrites`, `projector`                                                            | beside the desk with the projector; at it, pencil in hand        |
| `vale`, `railL railM railR`                                                                | behind the rail, at the back                                     |
| `plug`, `juke`                                                                             | on one knee beside the wall socket; in front of the jukebox      |
| `dot`, `shoes`                                                                             | behind the shoe counter, in front of it                          |
| `snack stool1`...`stool4 door doorout high teams lockers standings gum thermos coats rack` |                                                                  |
| `line1`...`line6`, `lane1`...`lane6`                                                       | where one stands to roll; on the boards, past the line           |
| `aisleL aisleR gate kyle pit`                                                              | `kyle`: all of him, behind his gate                              |

**Cameras.** `in wall oil ada adawall people left right vale plug hand dot desk thermos pit`. `pit` is what Kyle sees: ten pins from behind, and a long way for a ball to come.

**Sitting and standing up.** The seats are solid. `await rise(s, actor)` and `await sits(s, actor)` (`lanes/league.ts`) do it properly, from whatever seat they are on.

**The wall.** A projector throws a sheet of plastic on it, as wide as the hall.

```ts
const W = o.wall as Wall;
W.scores(); // tonight's league, in Dot's hand. scores({ name, row }) adds the player
W.blank(); // an empty sheet
W.write(i, 'Walter Tunstall', k, 1952); // i 0 to 35, six rows of six; k 0 to 1 while the pencil is moving; the year is small, above it
W.spot(i); // where that name is, in the world: for a camera
W.show(canvas, { neg, full }); // anything else. Dark on a light canvas is a shadow; with neg, light is light
W.on = 0; // the lamp of the projector
```

`o.house(k, secs)` is every lamp in the place: 1 as usual, .12 for the speech. From then on the wall lights the room (`w.key`): with every name the faces in front of it get
clearer and their shadows on the wall behind them get darker. So `people`, `left` and `right` are better cameras at name thirty than at name three.

**The jukebox.** `const J = jukebox(s)`: `J.play('harbor')`, `J.pull()` (a motor running down, and the song with it: it returns how many seconds that takes), `J.plugIn()`. `lanesLife` uses the same one.
When somebody is seen doing it: `const p = await plugBy(s, ada)` walks her to `plug`, puts her on one knee, and she pulls it (`plugBy(s, a, false)` puts it back). `p.secs` is how long the song dies, `await p.up()` gets her up again. Camera `plug`.
**The telephone** is on the wall behind the shoe counter, `o.phone`; next to it Kyle's egg timer.
**Silence.** `o.hush(true)` stops the talk, the pins and the laughing for as long as somebody has something to say; the room keeps its echo. `o.hush(false)` gives them back.

**Rolling a ball.**

```ts
await rollSome(s, { lane: 4, frames: 3 }); // the player, with everything: Kyle's opinions, Dot's pencil. → { frames, total, whole }
const stop = game(s, o.alley(2), [{ a: gil, seat: 'seat4' }]); // somebody else, in the background, one ball after another
await rolls(s, o.alley(2), gil, { x, aim, k }); // one ball. → how many fell
await lanesVisit(s, { who: 'june' }); // the whole visit, for a free afternoon. Nothing in it has to be done
```

The pins are real: ten bodies that push each other. `o.alley(1...6)` is a lane (`.phase .pins .up .hit`); it is built when it is first asked for.
`o.kyle` is a pair of legs behind the pins. When somebody rolls, he works. If the scene has all of Kyle standing at his gate, he goes to the back first.
A finished game leaves `flag('lanes.best')`, the score.

**Hand shadows.** `animal(g, 'dog' | 'loon' | 'moose', t, k)` draws one on a canvas for `W.show`.

---

## Shared bits worth stealing (`src/levels/whitlock/`)

- `sheet.ts`: one painted picture for a whole place. `sheet(key, W, H, (s) => s.add(name, w, h, painter))`, then `s.pic(b, name, x, y, z, w, h)` on a wall, `s.lie(...)` on a table, `s.card(...)` with a thickness. Sixty signs, one draw call. Pens: `letters` (printed), `scrawl` and `script` (by hand), `tape`, `ring`. `frontPage(day)` is the paper of the day, small enough for a table and still readable.
- `look.ts`: `look(s, p, yaw, { d, fov }, async () => {...})` a close look at something and back; `say(s, lines)`; `here(s, id, r)` is that person near; `snd(p, (g, t) => ...)` a home-made sound that is silent when there is no audio yet.
- `door.ts`: `glassDoor(...)`, a front door one can look through, and `letLightIn(w)` after `w.build()`: panes stop throwing shadows.

## Rules of these three places

- Nothing on a wall may contradict the town: who lives where is in `names.md`. The thermos on the shelf at the lanes has no cup until the cup has been found (`has('keep-1958')`).
- Lanterns and wall never speak and never blink a message. They are made of paper and light, and somebody made them.
- Every real street lamp has moths. The `extra` one does not. Nobody in these places mentions it unless the script does.

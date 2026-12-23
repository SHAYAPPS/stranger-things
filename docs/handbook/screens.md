# The two picture houses and the drive-in

When they moved the town in 1951 they moved the projector. So there are two picture houses that are one: the **Vista** on Main Street (1952, Ines Ruiz and her father Tomás) and the **Lyric** in Old Marrow (1933, Mr. Ormsby, twelve fathoms down). Same seats, same proscenium, same clock, one lamp. Whatever is in the machine up there falls on both screens. The third place is **Pelto's**, the drive-in above the lake: Wally Pelto, thirty-nine speakers on posts, one more at the fence, closed since Labor Day.

| Place                                    | Level                              | Files                                          | Life                  |
| ---------------------------------------- | ---------------------------------- | ---------------------------------------------- | --------------------- |
| both picture houses                      | `cinema('both')`                   | `src/levels/cinema.ts`, `src/levels/cinema/`   | `cinemaLife(s, {in})` |
| the Vista from the street, and its foyer | in `town(v)`                       | `src/levels/shops/vista.ts`                    | `vistaLife(s)`        |
| the drive-in                             | `drivein('wed' \| 'sun' \| 'day')` | `src/levels/drivein.ts`, `src/levels/drivein/` | `driveinLife(s)`      |
| a lit screen over the lake               | any level                          | `bigScreen` from `src/levels/drivein`          |                       |

A `...Life` function hangs up everything that can be touched, for whoever is being played, and returns a function that takes it away again. Call it once after `s.level(...)`; leave single things out with `{ skip: ['lever'] }`.

## Try it

`?try=screens&in=vista|lyric|drivein|street` walks about with everything switched on (`&v=` variant, `&who=`, `&at=<mark>`). `screens-touch` touches everything once with four people. `screens-film` shows every picture (`&id=feet&y=1962` one of them), `screens-slides` every slide and what it makes them do, `screens-usher` the tall one in the aisles (`&up=1` while everybody stands), `screens-last` the last reel, `screens-sunday` Wally's lever, `screens-lake` the big screen from the pier.
**`screens-projector` and `screens-rowf` are the two scenes `same-projector` and `row-f` as sketches without words**, from end to end, playable, about a hundred lines each. Start from them: `src/tries/screens.ts`.

## `cinema('both')`: one world, two houses

The Lyric stands at x 0, the Vista at x 160. The people look towards +Z: door side z 0, first step of the stage z 12.7, screen z 14.5. On their left is +x. Nothing has to load between the two: put the camera or the player over there and air, sound, light and floor follow in the same frame. `const o = s.w.obj as unknown as Cinema` gives you:

|                                 |                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `o.show`                        | the film, for both screens                                                                                |
| `o.machine`                     | the machine in the booth of the Vista                                                                     |
| `o.aud`                         | the people who sit in the Lyric                                                                           |
| `o.lyric`, `o.vista`            | the halls: `.door` (the way out beside the stage), `.seats.fold(i, up)`, `.clock(h, m)`, `.house` (lamps) |
| `o.foyers.lyric` / `.vista`     | the foyers: `.popcorn` and their doors                                                                    |
| `o.reel`, `o.ticket`, `o.duane` | the tin with the last reel, ADMIT ONE No. 37, the loon. `visible = false` when a scene has taken it       |
| `o.cams`                        | places for a camera, by name                                                                              |

**Air.** Each house has its own air in the hall, the foyer, the stairs and the booth (`o.airs`, chosen by where the _camera_ is). A camera that jumps changes it at once, somebody walking takes 0.9 s. You do nothing.

### The film: `o.show`

```ts
show.film('feet', { y: 1962 }); // one drawn picture, from its beginning
await show.run([
  { id: 'car', d: 17 },
  { id: 'porch', d: 6 },
]); // one after another; { loop: true } never ends
show.run(reelOf([1953, 1958, 1964]), { loop: true }); // for each year: their feet (dark), a light (bright)
show.cast(canvas); // any picture into both beams; null = the bare lamp
show.lamp(0); // the lamp behind it, 0..1, fades
show.jump();
show.over.moths = 1;
show.over.hand = 1; // the picture jumps; moths, and June's hand, as big as a house
```

Pictures: `dark white feet light car porch leader count home tenant`. `y` is the year of one of the thirty-six; it chooses shoes, ground and lamp. `count` takes `n` and `each`; `car` is the woman who parks very neatly (17 s), `NEATLY` is the car, her feet and the porch; `home` is the kitchen the audience would like to see.
`show.over` has `moths hand pat heads hats`, each 0..1 and eased; `pat` lowers the big hand until it lies on the head of whoever is standing small in the middle of the stage, and strokes it. `show.lum` (0..1) is how bright the picture is, `show.bright` is yes or no, `show.left` the seconds until the present one ends, `show.onShot` is called when a new one begins. **The picture lights the room**, its colour included.

**One shadow in two houses.** Whoever stands on the stage of the Lyric (`lyric.stage`; up by the steps on the right) stands in the light, and his shadow is on both screens. `lyric.shadow` and `vista.shadow` are the same picture in the two houses: with the first he is there, cut to the second and there is an empty stage with his shadow over it, waving. Then `show.over.hand = 1`, `show.over.pat = 1`. It is in `screens-projector`.

**The rule of the scene:** while feet are walking on the screen the room is dark: go. When they reach the light it is bright: stand still.

### Slides, and the machine

```ts
machine.slide(slide('PLEASE REMOVE\nYOUR HATS', 'Thank you')); // in the holder, in the beam, on both walls
machine.slide(slide('KEEP\nTALKING', '', { hand: true })); // clear glass, grease pencil
machine.slide(null); // nothing in it: the bare lamp
machine.run = 1;
machine.arc = 1; // the reels turn; the arc burns (light, glow, sound)
machine.come = 1; // the moths come to it. 0: they leave
```

`machine.arc` is only the lamp you see in the booth. The screens hang on `show.lamp(k)`: pull the rods apart with both. The machine itself hums; stop it with `run = 0`.

### The people: `o.aud`

Thirty-four seats have somebody in them, one for each of the lost from 1951 to 1985. Linnea's (1984) is empty, and Wren is not here. The seats between them are kept with coats and hats: nobody else may sit there, because the town counts its people. They are one skinned mesh, one draw call, 47 000 triangles (38 000 at Low).

- `await aud.obey('hats')` does what a slide says. `hats` hats off and into the lap; `leave` / `walk` all of them get up and fill both aisles; `sit` back to their seats; `turn` they look up at the booth; `left` they look at the organ; `count` they count the seats and look at yours; `hush look chew cry drop lean feet part saucer close down sigh tip talk` are small things. `null` ends it.
- `aud.rise()` and `aud.sit()` are the same without a slide. They stand in two files in each aisle with a gap down the middle, and make room for the player.
- `aud.mind({ who: () => E.player.pos, on: (k) => ui.threat(k, 1), seen: () => s.fail('seen'), secs: 1.7 })`: in the light they notice who moves. Nothing happens in the dark or to somebody who stands still. `aud.mind(null)` ends it.
- `aud.look(point | null, { r, only })`, `aud.hats(off)`.
- `aud.of(1962)` is one of them (`.p` where, `.seat`, `.who`). `aud.clear(1962)` takes that one out of the crowd so that you can put a real actor there; `aud.back(1962)`. Do not add anybody: with Linnea and Wren these are all thirty-six.
- `aud.onDo = (what, at) => ...` for a sound: `rise sit hat turn`.

**The usher** is the Lamplighter. His round: `s.hunter({ at: 'lyric.u5', patrol: ['lyric.u6', ... 'lyric.u12', 'lyric.u1', ...], run: 2.6, walk: 0.9, sight: 6 })`, twelve marks, down one aisle, along the front, up the other. Twenty-two places to crouch between the rows and behind the low wall at the back; they are only offered while `s.stealth` is on, which `s.hunter` does.

### Joining the games from `src/play/mini`

`Slides` and `Arc` draw and count; these two lines put them on the walls and into the seats:

```ts
new Slides({ onShow: (id, right, pic) => machine.slide(pic), onDoes: (what) => aud.obey(what) });
machine.arc = arc.light;
show.lamp(arc.light); // every frame, from the arc lamp game
```

### Marks

Every one exists as `lyric.…` and `vista.…` unless it says otherwise.

- Hall: `in1` `in2` (inside the two doors), `back` `front` `stage` `exit` (the door beside the screen, on their right) `yard` (behind it), `A1`…`H2` (row A is in front; 1 is the aisle at +x, 2 the other), `organ`.
- Seats, each a place to stand and `….seat` to sit on: `yours` (row E, the only cushion that is down), `kept` (two seats Tomás keeps free), `loon` (Duane's). `lyric.1984`, `lyric.14`, `lyric.15`: Linnea's, and the two who sit side by side with one bag; these three are between other people's knees, use them while everybody stands.
- Lyric only: `lyric.u1`…`lyric.u12` (the usher's round), `lyric.screen` (at the foot of the picture), `reel` = `lyric.booth.reel`.
- Foyer: `door` `door2` `foyer` `counter` (behind it) `till` `popcorn` (in front) `ticket` (behind the box office glass) `tickets` (in front) `sofa1` `sofa2` `hall1` `hall2` `programmes` `corridor` `turn` `landing`.
- Booth: `booth.door` `booth` `booth.machine` `booth.lens` `booth.slides` (the box) `booth.splicer` `booth.window` `booth.window2` `booth.stool` `booth.names` `booth.switches` `booth.record`.

Cameras (`o.cams['lyric.wide']` → `{from, look, fov}`): hall `wide hall aisle low shadow faces facesClose fromScreen beam above`, foyer `foyer counter tickets corridor stairs`, booth `booth machine lens boothWindow atWindow names slides`.
Lights by tag: `….aisle` `….house` `vista.stars` `vista.work` (the one lamp that burns on a Thursday) `….foyer` `….tickets` `….popcorn` `….street` `….corridor` `….stairs` `arc` `booth`.

### What can be touched

`cinemaLife(s, { in: 'vista' })` or `'lyric'`, ids with `cin-` in front. Vista: `popcorn homework till fountain hill glove poster.<film> p52 p53 p71 p84 p86 office kept organ work way names rules switches record bulb calendar`. Lyric: `l.popcorn l.hook l.glove l.ticket l.reel l.cans`. The hook has forty pencils on forty strings; the ticket is No. 37.

## The Vista on Main Street

In dusk, night, fest and late the right-hand pair of doors opens for whoever walks up to it, and you can go in; by day and in `final` they are shut (she opens at four). The left-hand pair has been stuck since the frost of '79. The corridor has a rope across it: the hall itself is only in `cinema('both')`.
`w.obj.vista` has `open`, `light` (the sign), `chase.on` (the running bulbs), `doors.open(k)` / `doors.close()`, `foyer`, and `star` = `{p, yaw, w, h}`: the frame TONIGHT IN PERSON, empty since 1961, made for one sheet of paper 0.33 by 0.44 m. Lights: `shop vista.chase .neon .port .tickets .foyer .popcorn`.
Marks: `vista.entry` in front of the doors that open, `vista.in` behind them, `vista.queue` at the ticket window, `vista.window` behind the glass (Marisol does her algebra there), `vista.usher` under the plywood usher's hand (four feet eight: child's price), `vista.star`, `vista.letters`, `vista.bulb`, and the foyer marks from above. `vista.door` and `marquee` belong to the street.
`vistaLife(s)` goes next to `townLife(s)`; ids `vis-usher vis-letters vis-star vis-bulb`, and inside `vis-popcorn` and so on.

## The drive-in: `drivein(v)`

`wed`: just after dark, no power, nobody. `sun`: the same at night with the power on. `day`: grey, gulls, a little silly. North is the road, the field slopes down to the screen, behind it are the fence and the lake. `const D = s.w.obj as unknown as Drive`:

- `await D.power(true)`: hut, booth, snack bar, sign, the posts row by row, and then the screen (8 s). `D.power(true, true)` at once. The screen lights the field and throws shadows.
- `D.show` is the picture on it (see above); without one it is only light. `D.tower.want` 0..1 is the screen by itself.
- `D.water.want = 1` a light stands on the water; `D.water.blink()` puts it out for a moment. It is off until a scene wants it. It is not a street lamp and has no moths, and nobody says so.
- `D.field.speaker('F6')` where a speaker hangs, `.hide(i, true)` takes it down, `.lamps('F', true)`. `D.trail` is the way the small voice takes: `F6 F3 E5 D3 C4 B2 A5 W`, 15 to 26 m from one to the next, and `W` hangs at the gap in the fence.
- `D.play.swing(0)`, `.spin()`, `D.gate.set(k)`, `D.houses.booth.open()`, `D.houses.bar.open()` (both open on `sun` and `day`, shut on `wed`), `D.houses.lever.k`, `D.houses.sheet(false)`, `D.houses.turn` (reels), `D.houses.lens`.

**Posts as data**: `POSTS` from `src/levels/drivein`: `{id, row, n, p, yaw}`, rows A 5, B 6, C 6, D 8, E 7 (with a hole), F 8, and `W`, Wally's own. The search from `src/play/mini/speaker.ts` fits on them as it is: `whisperers(s, POSTS, WAY, { ...HANG, hide: D.field.hide })`; `WAY` is the trail as places in `POSTS`. The real one **counts**, it does not sing.

Marks: road and gate `start truck sign gate knot hut hut.bell`; rows `row.A`…`row.F` (also `row.A1`, `row.A2`: their ends); `post.A1`…`post.F8`, `post.W`; `theirs` (between F3 and F4, where Ray and Linnea parked: the picture _and_ the lake), `loon`, `notebook`; booth `booth.door booth .machine .port .stool.seat .bench .nest .lever .phone .heights .stove .chair .chair.seat`; snack bar `bar.door bar .counter .till .behind .wall .wall2 .aprons .lost .speakers .window .chair .chair.seat .case .case.at .bench .bench.seat`; playground `swings swing1 swing2 slide roundabout car car.seat car.back`; screen `screen corner screen.door screen.back ladder`; down to the lake `fence last gap bank water light`; `wally.seat wally.seat.seat`.
Cameras `D.cams`: `sign gate field rows screen corner play car last water back lake booth nest bench port atPort lever bar counter summers barDoor`.
`driveinLife(s)`, ids `di-`: `door bardoor bell till sign letter knot listen car swing round corner fence seat fix tv heights nest lever phone sheet glasses loan hotdog summers aprons lost broken`. The bell on the ticket hut works without power, and the light on the water does not like it.

### A lit screen over the lake

`const big = bigScreen(w, x, y, z, { yaw, s, show, lit, path, moths })`, foot in the middle; then `big.want = 1`. It lights nothing but itself and its path on the water: four draw calls or so. The town has its own small drive-in screen (`driveScreen` in `town/east.ts`); `bigScreen(w, 135.4, w.phys.height(135.4, -6), -6, { yaw: -Math.PI / 2 })` stands in front of it and hides it. `screens-lake` shows both the numbers and the look.

## To add something

- **A picture for the film**: a function `(g, t, o) => void` on 512 by 384 in `cinema/film.ts`, and its name in `PICTURES`. Brightness and colour of the room come by themselves.
- **A film that never was**: an entry in `FILMS` (`cinema/posters.ts`: id, year, title, line, a painter, what it says when read) and, if people have an opinion, in `POSTER` (`cinema/life.ts`). `filmCut(id)` is its poster for anybody's wall: `stick(b, filmCut('tea'), x, y, z, 0.8, 1.2)`.
- **A programme for the corridor**: `T` in the same file, one line for each year from 1952 to 1986.
- **A slide**: `slide(text, small, { bg, fg, art })`, any `\n` you like.
- **Something to touch**: `put(id, point, label, f)` in the `life.ts` of the place. Prompts there only reach people in the same room.

## Decided, please leave it so

- Thirty-four people and fifty-odd kept seats, not a full house: the story counts to thirty-six, and somebody will count.
- Linnea's seat is simply empty. No scarf, no flower.
- No moon over the drive-in: it is a thin one, and it is not up before midnight.
- Water, lamps and beam in the Lyric are bright enough to walk by. No plants, no ash: somebody still sweeps.
- The usher sawn out of plywood on Main Street wears a mustard coat, a moustache and boots. No red jacket, no round cap: everybody has seen that one.
- What it costs, nobody else in it, High and Low: Lyric 111 draw calls and 294 000 triangles, 106 and 246 000 (the people); booths 130 to 165 calls, below 200 000; foyers below 100 and 100 000; drive-in up to 208 calls and 340 000 with the power on, 204 and 258 000 at Low.

## Traps

- The shoes in `film.ts` are the shoes in `src/play/finds/thirtysix.ts`. Change them there.
- `w.key` is only read when a level opens; the lit screen writes to `E.pool.key` instead, and so should you.
- Only somebody you put there yourself (an actor) throws a shadow into the beam and onto both screens. What came with the house is left out of it (`under` in `cinema/beam.ts`): it never reaches up that far, and it cost a third of the picture.
- A room throws its other shadows only while the camera is in it (`Airs.sort`). Something you add to the scene later is not sorted and always does.
- `s.shot` with `dof` blurs the back rows; the cameras above are meant with `dof: 0`.

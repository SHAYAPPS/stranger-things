# Written and drawn: signs, posters, papers, numbers, moths

Everything you can read in Marrow is painted on a canvas by code, in three places: on the world (signs, posters, screens), on the glass (papers, notes, subtitles) and on the panels of the hands-on games.

| Where | What |
|---|---|
| `src/kit/signs.ts` | The sign shop: `paint`, `board`, `neon`, `road`, `poster`, `missing`, `fit`, `age`, and the fonts in `F`. |
| `src/kit/ext.ts` (`X`) | Shop fronts, house numbers, mailboxes, phone booth, barricades. They call the sign shop themselves. |
| `src/kit/int.ts` (`N`) | Things in rooms: `picture`, `clock`, `shelf`, `books`, `paper`, `tvset`. |
| `src/ui/ui.ts` | `ui.doc` (a paper held up to the eyes), `ui.note` (a line across the screen). Scenes call them as `s.doc`, `s.note`. |
| `src/story/mini.ts` | Panels with words on them: newspapers, radio dial, map, cassette label, blackout board, crayon rubbing. |
| `src/story/kit.ts` | `thing` (build something small into its own mesh), `decal` (paint on the ground), `inspect` (go close and talk), `mothsAt`, `oneMoth`. |

## Making a sign

`paint(key, w, h, (g, w, h) => {...})` gives a texture. The painter runs **once for each key, for as long as the page is open**; every later call returns the first picture. `fit(g, text, x, y, maxWidth, px, font, weight = 400, align = 'center')` writes one line, smaller if it must (never under 8 px), with `y` as its middle. `age(g, w, h, k = 1, seed = 3)` puts dirt over the finished picture.
Fonts: `F.cap` Caprasimo (painted signs), `F.ov` Overpass (print, road signs; 400, 600 and 800 are loaded), `F.mk` Permanent Marker (handwriting), `F.cp` Courier Prime (typewriter; 400 and 700).

All signs face +Z. Turn them with the builder. The poster in the lobby of the station (`station.ts:582`):

```ts
b.push()
  .t(-6.9, 1.55, 3.6)
  .ry(PI / 2);
poster(b, 0, 0, 0, 0.5, 0.66, missing());
b.pop();
```

- `board(b, x, y, z, w, h, text, {bg, fg, sub, font, wt, lit, frame, age, art, seed})`: a painted board, `x y z` is its middle. `sub` is a second, smaller line in Overpass, `frame: null` leaves out the wooden frame, `lit` makes it glow, `art` paints between background and text. Returns the texture.
- `road(b, x, y, z, w, h, ['Old County', 'Road 9'], bg, fg)`: a road sign on a metal plate, green unless you say otherwise.
- `neon(text, colour, font)`: returns a glowing material for a `pic`. `X.shop(..., {neon: ['Open', '#ff7a5c']})` hangs one in a window.
- `poster(b, x, y, z, w, h, texture)`: a flat sheet. `missing()` is the only ready-made one.
- `X.mailbox(b, x, y, z, yaw, name, flag)`, `X.barricade(b, x, y, z, yaw, text)`, `X.booth(w, x, z, yaw, lit)`, `X.house(w, x, z, yaw, {num: '114', ...})` and `X.shop(w, x, z, yaw, {name, sub, bg, fg, neon, goods, ...})` letter themselves; their options are in `places-outside.md`.

```ts
// the town sign of Old Marrow, repainted for every number (oldtown.ts:172)
board(bb, 0, 0, 0, 2.5, 1.2, 'Old Marrow', { sub: 'pop. ' + n, bg: '#e8dcbc', fg: '#2a3a34', frame: '#5a4c3a', age: deep ? 3 : 1 });
// two lines on a road sign (shore.ts:187)
road(b, 0, 1.95, 0, 1.9, 1.05, ['Old County', 'Road 9']);
```

**In a room**: `N.picture(w, [x, y, z, yaw], W, H, key, (g, a, h) => {...}, frameColour)`, `N.clock(w, p, hour, minute, R, colour)`, `N.paper(b, x, y, z, yaw, W, D, colour)` (ruled and blank), `N.shelf(..., {kind: 'books' | 'records' | 'boxes' | 'mixed' | 'reels'})` (spines without titles), `N.tvset(w, p, on)` (static only).
**A blackboard**: `chalk(g, w, h, colour)` from `src/levels/station.ts` paints the slate; then write on it in `F.mk` (`station.ts:505`, `oldtown.ts:801`).
**On the ground**: `decal(w, [x, z], [width, depth], yaw, (g, W, H) => {...}, {op, y})`. Not cached, so it can differ every time.
**Something to pick up or turn**: `thing(w, [x, y, z], (b) => {...}, yaw)` returns a group you can move or remove. Anything added to `w.b` after `w.build()` is never drawn.

## Papers somebody reads

```ts
await s.doc({
  kind: 'hand',
  title: 'Statement of Ada Virtanen, age twelve',
  date: '29 October 1951',
  body: ['Wren is my best friend. We were the last ones ...', 'The Navy man asked me if everybody was on. I said yes.'],
});
await s.note('Old Marrow, Michigan', 'The last Sunday of October, 1951', 3.2);
```

- `s.doc` waits until the paper is put down (the automated player does not open it). `kind` is `hand` (Ada's statement, `ep4.ts:329`), `typed` (Vale's ledger, `ep5.ts:84`), `chalk` (the rules, `ep4.ts:431`) or `news`, which prints the head of the Marrow Current with `date`; no scene uses `news`. Each entry of `body` is a paragraph.
- Text in papers, notes, name cards and subtitles goes through `fmt` (`ui.ts:23`). It knows one mark, `*word*`. `**word**` leaves stars on the page.
- `new Film(PAGES, (page, n) => {...})` is the newspaper reader. A `Page` is `{date, head, sub?, body, hot?, pic?: 'dam' | 'face' | 'house'}`; `hot` pages have to be marked. The twelve pages, 1951 to 1985, are at the top of `ep4.ts`.
- `new Tuner({target, start, text, name, drift, need, others: [[820, 'A ball game, a long way off'], ...], onOther})` is the radio dial, 540 to 1610, with WMRW printed at 1310. `others` are stations you pass; their text appears once each.
- `new Rec({p, name})` writes `name` on the cassette. `new Chart(n)` is the kids' map with `n` bearings on it. `new Wires({n, seed, title, source, loads})` names the switches. `new Crayon(spots, (g, W, H) => {...})` is a picture that comes out from under a crayon. All of them run with `await s.mini(...)`.
- `await inspect(s, point, [['june', '...']], {d, h, ang, fov})` puts the camera on something small while somebody talks about it.
- A prompt the player may ignore: `w.use('id', V(x, y, z), 'Read the notice', () => {...}, {r: 1.5})`, taken away with `w.unuse('id')`. Unlike `s.use` it does not set `s.want`, so the hint moth and the automated player pass it by. The only one in the episodes is the row of cabinets (`ep6.ts:516`).

## What is written in the world today

- **Main Street, hill side** (`town.ts:342`): Lund’s Drugs (neon Rx), Kivela’s Hardware, Blue Heron "diner. pie all day" (Open), Peltier & Son "watches. clocks. repairs", the Vista (marquee "Lantern Night / late show: The Tenant of Pier Nine"), Marrow Current "your daily since 1889", Quarter Moon "arcade. snacks. no running", Pine Star "five & dime", Marrow Town Hall.
- **Main Street, lake side** (`town.ts:447`): Superior Savings, Rose’s "flowers & gifts", Sound Barn "records. tapes. hi-fi" (Tapes), Ideal Cleaners, Marrow Lanes "bowling" (Bowl), Toivo’s "barber", North Star Realty, The Hobby Horse "toys & models", Bay Bakery, Dr. Aalto "dentist", Lake Loan (Cash), VFW Post 1913.
- **Arcade cabinets** (`town.ts:764`): Moth Run, Sub Hunt, Dig Deep, Night Mail, Loon Lake, Saw Mill, Rust Belt, Star Pike. The names also make the prompts in 6.1 (`'Start ' + n`). Screens are random blocks of one colour.
- **Shoreline Road**: a number on every house and a name on every mailbox (`town.ts:191`), the town sign "Marrow pop. 2,913", the phone booth "Telephone", the station on its hill "WMRW 1310 on your dial".
- **Lantern Night** (`town.ts:916`): Hot cider, Pasties, Ring toss, Donuts, Paper lanterns; the stage "35 Years of Marrow"; the radio table "WMRW 1310 AM. live, for once" (`ep6.ts:31`).
- **Shore**: "Road closed", "Old County Road 9", "Road ends in water. 1951", Lund’s Bait "boats minnows coffee", a missing poster (all variants but `gold`), and in `fog` the sign "Old Marrow pop. ..." that changes.
- **The Makis’**: 114 beside the door; upstairs June’s band poster "Night Signals" and Toby’s "Marrow Muskies"; in the living room a painting of the lake; in the hall the family, and Linnea as a nurse. The notes on the refrigerator, the tapes, the box on the table and the hockey cards on the floor are plain coloured shapes.
- **Station**: poster "Dead Air with Vic Sorensen midnight to six on 1310", "On air", a map of town on the table, "Loon Pop ice cold 35c", a missing poster, the blackboard: programme notes, and the four rules in the variant `day`.
- **Archive**: microfilm reader "Marrow Current", the model "Old Marrow, 1951", the map "Marrow Valley, land to be flooded, U.S. Navy, 1950", the cage "Evacuation 1951". Labels on the shelves are white.
- **Dam**: door plates Lockers, Breakers, Dr. C. Vale, Stores; the drawing "Deep Bell, 41 tons. 11.3 cycles. Sept. 1951"; "Shaft. Authorised only"; outside "Marrow Dam, U.S. Naval Acoustic Station".
- **Old Marrow**: the sign (`w.obj.pop(n)` repaints it with a number or `'—'`), Halvorsen’s "dry goods and post office", Marrow Creamery, Marrow School. Its blackboard: Wren’s four rules and 35 strokes in `deep`, "Goodbye, school. Goodbye, bell. Monday: new school, up the hill" in every other variant, `hour` included. The church has no lettering.

- **The papers**: the Marrow Current of 29 and 31 October 1951, 1952 (surveyor), 1957 (Mrs. Kivela’s pumpkin), 1958 (trapper), 1961 (Porcupines), 1963 (hitchhiker), 1968 (Lantern Night seventeen), 1971 (a car left running), 1976 (Ada joins the police), 1984 (Linnea), 1985 (camper); Vale’s ledger with 1951, 1952, 1958, 1963, 1971, 1984, 1985 and 1986; Ada’s statement; Wren’s rules.

Nothing else is lettered: cars have no plates, shops no opening hours or prices.

## Names, numbers and dates already in use

- Houses on Shoreline Road, west to east: Aho 102, Dunn 108, Maki 114, Whitlock 120, Peltier 126, Koski 132, Brandt 138, Laine 144, Ruiz 150, Hale 156.
- Telephone 555-0114 is the Marrow police (on the poster). Radio 1310; Toby’s signal comes through at 1301.
- 214 people lived in Old Marrow in 1951. Its sign says 214 on that evening, 35 when Toby walks in, 36 once he has, a dash in the hour that happens twice, and 1 in the last shot. Marrow has 2,913.
- The bell is five notes. Toby’s sweater is number 14. The night clock in the house says 3.12.
- 28 October 1951 was a Sunday, 20 October 1986 a Monday, 26 October 1986 the Sunday the clocks went back.
- Films, bands, teams, shows and brands that exist here: The Tenant of Pier Nine, Night Signals, Marrow Muskies (hockey), Porcupines (Marrow High), Dead Air, Loon Hour, Loon Pop, Marrow Current.

## Which lamps have moths

`moths: true` on a light is only a flag. Somebody has to draw them.

- **Town** (`town.ts:500`): one swarm of up to 170, shared out among the nine nearest lights that are flagged and lit: street lamps, house porches, the back door of the station. In 6.0 the scene flags the lanterns as well.
- **House**: 26 round the porch bulb, not in `day` and `home`. The two street lamps outside (`house.ts:704`) are flagged and lit at night and have none drawn.
- **Station**: 40 on the two lamps of the parking lot at night. **Dam**: none; the four lamps along the top (`dam.ts:906`) are flagged and lit.
- **Old Marrow**: the five street lamps are built with `moths: false`; 8.3 and 8.4 add real ones with `mothsAt(w, points, n, size)`.
- `X.streetLamp(w, x, z, yaw, {on, y, tag, moths: false})` is the wrong kind of lamp. The post stands at `x, z`; the light hangs 0.71 m in front of it.
- `oneMoth(w, point, size)` is a single one close up, with `.go(points, seconds)` and `.off()`.

## Traps

- The key of a `board` is made of text, `sub`, `bg`, `fg` and shape. Two boards that differ only in `font`, `wt`, `art`, `age` or `seed` come out as the first one. `neon` forgets the font in the same way, `road` the text colour.
- Different pictures need different keys, also between variants of a level: see `'rulesB'` and `'blankB'`, or `'oldbd' + v`.
- Never use a level’s own `rng` inside a painter. It runs only the first time, so everything placed after it moves on the second visit. `X.shop` does this in its windows (`ext.ts:784`).
- `b.pic` has one side. Seen from behind there is nothing. Its picture stands upright only on a wall: for a paper lying on a table turn the builder with `.rx(-PI / 2)`.
- `board`, `road` and `poster` make a material for every texture: one more draw call each, two with shadows.
- `N.picture` keys are shared by the whole game, `paint` keys too: put the place into the name.
- A family or weight that is not loaded before the first painting falls back to another face, and that picture is kept. The game loads all of `F` (`boot` in `main.ts`); the still-picture page does not load Overpass 400 and Courier Prime 700 (`lab.ts:9`), so those two look wrong in stills only.

## Looking at it

```bash
W=640 H=360 node tests/shots.mjs OUT board "lab=oldtown:deep&at=14,1.8,-2&look=18.3,2.1,-2"
```

Signs added by a scene are not in these stills: use `node tests/sheet.mjs OUT name "6.0@20"`.

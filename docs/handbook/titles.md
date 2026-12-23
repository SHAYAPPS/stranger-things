# How an episode begins, and how it leaves you

What people remember of a series is how it begins and how it leaves them. Five pieces stand round the episodes, and one line of code in front of a scene and
one after an episode is all that `src/main.ts` has to know about them.

| Piece          | When                                                                 | How long                | File                       |
| -------------- | -------------------------------------------------------------------- | ----------------------- | -------------------------- |
| Previously     | before a scene, for somebody who was away for more than six hours    | 4 lines of 3.5 s        | `src/ui/season/before.ts`  |
| Opening titles | after the cold open of episode one, at the beginning of all the rest | 36 s, then 12 s         | `src/ui/season/opening.ts` |
| Closing card   | after the last scene of an episode                                   | until it is turned over | `src/ui/season/card.ts`    |
| Next time      | on the back of the card: three pictures, three lines, and the choice | 3 pictures of 3 s       | `src/ui/season/next.ts`    |
| Credits        | after the last scene of the season                                   | 105 s, then a switch    | `src/ui/season/credits.ts` |

What they **say** is data, in `src/story/frame.ts`. What they **show** is 3D: `src/levels/title.ts` (the film of one moth) and the places in `src/levels/title/`.
What they **sound** like is in `src/core/music/titles.ts` (`A.opening`, `A.five`, `A.previously`) and the cues `next` and `credits`.

## For `src/main.ts`

```ts
import { seasonFrame } from './ui/season';
// just before a scene runs
await seasonFrame.before(d, e, i); // e from 1, i from 0. Ends on black
await S.run(d);
// after the last scene of an episode, with a director of its own
const go = await seasonFrame.after(d, e); // 'on' or 'break'. The place in the next episode has been saved before anything is shown
```

Both return at once when there is nothing to show and in fast playthroughs, and nothing that breaks in here keeps anybody from the story: an error is logged and
the story goes on. `after(d, 8)` always says `'break'`: there is nothing after it.

The titles belong to the way through the story. Somebody who starts a scene again, or picks one from the middle, does not get them.

## The film

One moth: out of the black lake at dusk, along Shoreline Road, past everybody's light, down to the town under the water, up again, to the picture house, and home.
It is a pure function of time: `film.seek(20.4)` puts everything where it is after 20.4 seconds. So it can be scrubbed, skipped, held and tested.

- `HIT` holds the seconds on which the music has a bell, a drum or a chord, and every cut lies on one of them. Move a cut in `HIT`, never in a camera table.
- `SHORT` is the twelve-second version: the last half of the same film with a flight of its own in front of it.
- Every shot is a `Cut`: a place, a `Track` for the camera (`[t, x, y, z, lookX, lookY, lookZ, fov, roll]`), a `Track` for the moth, and `each(t)` for whatever else moves.
  The camera dawdles, drops, and is drawn by light. It never flies like a drone.
- A cut **opens out of the glare of the next lamp** (`from`), and is hard where a name has to stay readable.
- `still` lists the moments that somebody with less motion sees: one still for each hit. Lamps and moths go on.
- The places are small, and real ones from the kits. Each is built once and stays in memory until the film is over; only the one that is on is drawn.

The names in it are the names of the people of Marrow, on things that belong to them. **Nobody who made the game is named in the titles**, and no maker is invented.
All lamps have moths. One house on the road is dark, and nobody says so.

| Mark or object                                                          | What it is                                                                                                             |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `title(kind)`                                                           | the level: `'full'`, `'short'`, `'lake'` (the evening for "previously"), `'later'` (the credits), `'home'` (the porch) |
| `w.obj.film`                                                            | the `TitleFilm`: `seek(t)`, `evening(t, lamps)`, `power`, `company`, `beside`, `still`, `dot`, `cuts`                  |
| `lakeside, basket, bench, booth, roadEnd, drowned, vista, porch, table` | the places. `(w, later?)`: the same place a week after the story                                                       |
| `Letters`                                                               | the name on two lines. `place()` measures where the dot of the i belongs, and the film hangs the bulb there            |

## The closing card

June's inlay for the tape of the episode, on the kitchen table. Side A is what happened: the names of the scenes. Side B is what she found, one row for each of the
five kinds, on five bells 0.6 seconds apart, and whom she helped.

- A row that has nothing in it **says where to look**, in the words of the find's own `hint`. It never says how many are missing, and it has no zero, no bar and no per cent.
  A day on which nothing of a kind was hidden rings its bell too.
- `You helped Fern.` comes from `season.fav`: whoever has got further since the episode began. The names are in `HELPED` (`frame.ts`): **somebody who writes a side story adds a line there.**
  If nobody was helped it says whom you talked to, and if you talked to nobody it says nothing.
- The first press shows everything at once. Only then does a press turn it over.

## Next time

`FRAME[e].next`: three entries, each a line and a picture. The picture is taken in the real level while the card lies on the table: nothing is recorded, nothing is loaded.

```ts
{
  who: 'wren',
  text: "Who's the fourth one for?",          // 90 characters at most, and it must not give away a turn of the story
  scene: 'toast',                              // where it comes from
  level: () => house('day'),
  cast: [['wren', 'chairA'], ['june', [-3.75, 0, -2.6], 0.3]], // who, where (a mark or metres), which way
  cam: [[0.9, 1.55, 5.0], [0.1, 1.25, 2.6], 40],               // from, look, width of view. Or leave it out and place it in `set`
  set: (s, w, a) => a.wren.lookAt(a.june),     // faces, props, seats
  wait: 1.3,                                   // seconds of life before the button is pressed
}
```

`?try=nexts` puts all of them on one sheet, `?try=nexts&ep=3` those of one episode. If an `Episode` has a `next` of its own, its words win and the pictures stay.

## Previously

`FRAME[e].said`: four lines that were really said, with the id of their scene. Only what this player has played is told. The pictures come from their own album
(`src/play/album.ts`): the one kept under the name `pic`, otherwise one from the same scene, otherwise one from the same episode. Without a single picture it is
evening on the lake, and a porch lamp comes on with every line. `Episode.before` wins over `said` when the episode is at its beginning.

## Credits, and the last light

```ts
import { credits, lastLight } from '../ui/season';
await credits(s); // everybody by name, then the porch. The player turns off the lamp. Ends on black
await credits(s, { light: false }); // the same without the switch: the porch stays dark behind the last lines
await lastLight(s); // only the porch, its moths, the name and the switch
```

Call them on black. Anybody can press for the next page.

- `TOWNSPEOPLE` in `frame.ts` has everybody in Marrow in four groups, one for each place, with one thing about them a week later. If the player has helped them, they are
  not in their group but on the second page, with the other line: `season.fav[id] >= 3` is a story that was finished. **Somebody who puts a new person in the street adds a line there.**
- The thirty-six come from `src/play/finds/thirtysix.ts`: with the name if it was found, with the year if not. Each of them has a lantern on the water.
- The picture beside the first two pages is a pile of prints from the player's own album. Without any, the lake.

**The order in episode eight** is up to its writer. Either the story has its switch, the credits run without one, and `lastLight(s)` is the very last thing after the
epilogue (a week later it is an ordinary porch light again, and somebody has to turn it off); or `credits(s)` does both. There must not be two switches in a row.

## Looking at it

```
?try=titles            36 seconds. &short: 12
?try=film&t=12.4       the film, held at one moment (&kind=short, lake, later or home; &run: it goes on; &still: for less motion). In the console: __film.t = 20
?try=card&ep=3         the card, "next time" and the choice (&found=none, some, all; &helped=fern,koski)
?try=next&ep=3         only the three pictures (&one=2: only the second)
?try=nexts             all twenty-four on one sheet
?try=before&ep=3       "previously" (&pics: with an album made up on the spot)
?try=credits           the credits and the last light (&last: only the light)
```

## Rules

- **It is ours.** No letters that glow, slide together or light up one by one, no red on black, no synthesizer. If somebody says "that is like…", it has failed.
- Never "Press any key", never a bar, never per cent. Nothing on the card counts against anybody.
- Everything is short: "previously", the short titles and nothing else stay under 30 seconds before somebody plays.
- Everything on the glass is a CSS animation with a delay (`--d`), so that it keeps running while a level is being built.
- Upright phones, sideways phones, 1280 and 1920. Text at least 14 px.

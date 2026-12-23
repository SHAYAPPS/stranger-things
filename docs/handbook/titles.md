# How an episode begins, and how it leaves you

What people remember of a series is how it begins and how it leaves them. Five pieces stand round the episodes, and two calls are all that `src/main.ts` has to know
about them.

| Piece          | When                                                                 | How long                | File                       |
| -------------- | -------------------------------------------------------------------- | ----------------------- | -------------------------- |
| Previously     | before a scene, for somebody who was away for more than six hours    | 4 lines of 3.5 s        | `src/ui/season/before.ts`  |
| Opening titles | after the cold open of episode one, at the beginning of all the rest | 36 s, then 12 s         | `src/ui/season/opening.ts` |
| Closing card   | after the last scene of an episode                                   | until it is turned over | `src/ui/season/card.ts`    |
| Next time      | on the back of the card: three pictures, three lines, and the choice | 3 pictures of 3 s       | `src/ui/season/next.ts`    |
| Credits        | in episode eight, after the switch in the hall                       | 105 s                   | `src/ui/season/credits.ts` |
| The last light | the very last thing                                                  | until it is turned off  | `src/ui/season/credits.ts` |

What they **say** is data, in `src/story/frame.ts`. What they **show** is 3D: `src/levels/title.ts` (the film of one moth) and the places in `src/levels/title/`.
What they **sound** like is in `src/core/music/titles.ts` (`A.opening`, `A.five`, `A.previously`, `A.hit('ask')`) and the cues `next` and `credits`.

## For `src/main.ts`

```ts
await seasonFrame.before(d, e, i, sat); // just before scene i (from 0) of episode e (from 1). `sat`: somebody has just sat down. Ends on black
await S.run(d);
const go = await seasonFrame.after(d, e); // when the episode is over and the place is safe: 'on' or 'break'
```

Both return at once when there is nothing to show and in fast playthroughs, and nothing that breaks in here keeps anybody from the story: an error is logged and
the story goes on. `after(d, 8)` always says `'break'`: there is nothing after it.

The titles belong to the way through the story. Somebody who starts a scene again, or picks one from the middle, does not get them. The long ones come once more for
somebody who closed the page while they were running. "Previously" needs `sat`, and six hours in which nobody has touched anything: a page that stood open on the porch
all night counts as being away.

What the frame has to remember (when somebody was last here, whom they had helped when the episode began) lies in `season.flags.frame` and is saved with the tape. So it is
right for each of the three tapes, and for a tape that somebody has carried to another computer.

## The film

One moth: out of the black lake at dusk, along Shoreline Road, past everybody's light, down to the town under the water, up again, and to the picture house. Then
everything stops, and there is only the town at night from the other side of the lake, going to bed: one light after another goes out, and with the last of them the name
is there. **Goodnight, Marrow** is not put on top of the titles, it is their last word. The lamp that is still on is the Makis', and it is the dot of the i; the stem
of the letter is where its reflection falls.

It is a pure function of time: `film.seek(20.4)` puts everything where it is after 20.4 seconds. So it can be scrubbed, skipped, held and tested.

- `HIT` holds the seconds on which the music has a bell, a drum or a chord, and every cut lies on one of them (`OPENING` in `src/core/music/titles.ts` is the same
  table). `HIT.off` are the six moments at which the houses go dark, `HIT.name` is the name. Move a cut in `HIT`, never in a camera table.
- `SHORT` is the twelve-second version: the last third of the same film with a look across the water in front of it. `LATER` has the places of the credits, a week after the story,
  and `LAST` the last light, in seconds after `LATER.end`.
- Every shot is a `Cut`: a place, a `Track` for the camera (`[t, x, y, z, lookX, lookY, lookZ, fov, roll]`), a `Track` for the moth, and `each(t)` for whatever else moves.
  The camera dawdles, drops, and is drawn by light. It never flies like a drone. A cut may place the camera by itself instead (`stand`): the last picture does, because the
  lamp has to hang where the letters want it, in every window.
- A cut **opens out of the glare of the next lamp** (`from`), and is hard where a name has to stay readable.
- `still` lists the moments that somebody with less motion sees: one still for each hit. Lamps and moths go on.
- The places are small, and real ones from the kits. Each is built once and stays in memory until the film is over; only the one that is on is drawn.

The names in it are the names of the people of Marrow, on things that belong to them. **Nobody who made the game is named in the titles**, and no maker is invented.
All lamps have moths. One house on the road is dark, and nobody says so; in the last picture it is dark as well, and a week later it is the last one to go to bed.

| Mark or object                                                                  | What it is                                                                                                                                     |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `title(kind)`                                                                   | the level: `'full'`, `'short'`, `'lake'` (the evening for "previously"), `'later'` (the credits and the last light), `'last'` (only the light) |
| `w.obj.film`                                                                    | the `TitleFilm`: `seek(t)`, `evening(t, lamps)`, `power`, `company`, `beside`, `still`, `dot`, `cuts`                                          |
| `lakeside, basket, bench, booth, roadEnd, drowned, vista, porch, marrow, table` | the places. `(w, later?)`: the same place a week after the story                                                                               |
| `Letters`                                                                       | the name on two lines, on one in a low window. `place()` measures where the dot of the i belongs, and the film hangs the lamp there            |

`marrow` (`src/levels/title/night.ts`) reads the town plan (`src/levels/town/plan.ts`): when a house on Shoreline Road moves, it moves here too.

## The closing card

June's inlay for the tape of the episode, on the kitchen table. Side A is what happened: the names of the scenes, with a tick for each one that was played. Side B is what
she found, one row for each of the five kinds, on five bells 0.6 seconds apart, and whom she helped.

- A row that has nothing in it **says where to look**, in the words of the find's own `hint`. It never says how many are missing, and it has no zero, no bar and no per cent.
  A day on which nothing of a kind was hidden rings its bell too.
- `You helped Fern.` comes from `season.fav`: whoever has got further since the episode began. The names are in `HELPED` (`frame.ts`): **somebody who writes a side story adds a line there.**
  If nobody was helped it says whom you talked to, and if you talked to nobody it says nothing.
- **How long it takes is what people decide with.** The minutes on side A, the kind of tape on the spine and "Next: The Bicycle, about 25 minutes. It remembers where you are."
  all come from `Episode.minutes`. Fill it in from the pace test; until then every episode says 20.
- **The last line is a question for whoever sent the link**: `FRAME[e].ask`, the first that fits. It can only be answered by somebody who has played it, and it tells nothing to
  anybody else. `{ q: 'Did you give him the scarf?', if: () => flag('scarf') }`, `{ q: 'Which card did you pick?', sc: 'three-dollars' }`; the last in the list has no condition.
  One button copies it with the address of the page: the one in `<link rel="canonical">` if index.html has one, otherwise its own. Inside a frame nobody can know the address,
  so without that link the question goes alone. Where copying is not allowed the text stands there, marked.
- The first press shows everything at once. Only then does a press turn it over.
- June writes smaller when a line is long: `--em` is how long it is, `--room` how much space there is, so nothing wraps and nothing is cut off. Three shapes: `960 x 600`, `low`
  (a phone on its side) and `tall` (A above B; if it is longer than the window it moves up by itself, and a finger can push it).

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

What no camera in the game can see is painted: `paint: (w, h) => canvas` instead of `level`, in the shape of the window (`src/ui/season/painted.ts`: the courtesy slide in the drowned picture
house, and `pole()`, a telephone pole with the poster of Toby on it). If the words are on the picture, they are not written under it a second time.

An upright phone only sees the middle third of such a picture. Whoever speaks stands there. `s.two` looks after that by itself.

**Nobody waits for a picture that does not come.** A line is shown without one after `PATIENCE` seconds; if the picture is there later, it slips in behind the words. Somebody
the town does not know yet is left out of the picture, with a warning in the console, so a line may be written before its person is built.

`?try=nexts` puts all of them on one sheet, `?try=nexts&ep=3` those of one episode. If an `Episode` has a `next` of its own, its words win and the pictures stay.

## Previously

`FRAME[e].said`: four lines that were really said, with the id of their scene. Only what this player has played is told. The pictures come from their own album
(`src/play/album.ts`): the one kept under the name `pic`, otherwise one from the same scene, otherwise one from the same episode. Without a single picture it is
evening on the lake, and a porch lamp comes on with every line. `Episode.before` wins over `said` when the episode is at its beginning.

## The end of the season

```ts
import { credits, lastLight, inlayOnly } from '../ui/season';
await credits(s, { light: false }); // everybody by name, a week later. For the scene that has its own switch
await credits(s); // the same, and then the last light
await lastLight(s); // the town goes to bed, one lamp is left, the name, and the switch
await inlayOnly(s, 8); // the closing card by itself
```

Call them on black, with nothing playing; all of them end on black. Anybody can press for the next page.

**Whatever the story has not shown itself comes by itself** after the last scene of episode eight: the card, "any time" (three pictures, and the button says "Goodnight"), and the last light.
Nothing ever comes after the light. So the writer of episode eight needs one line, `credits(s, { light: false })` after the switch in the hall. If the last scene ends with `lastLight(s)`,
the frame stays silent; then the card has to be put somewhere before it, or it is not seen. There must not be two switches in a row.

- `TOWNSPEOPLE` in `frame.ts` has everybody in Marrow in four groups, one for each place, with one thing about them a week later. Whoever the player has helped stands on the
  second page, by name, before the rest of the town. If their story was finished (`season.fav[id] >= 3`), they have the other line in their group. **Somebody who puts a new person in the street
  adds a line there.** A page holds seven people on every screen; a longer group is split (`credits.ts`).
- The thirty-six come from `src/play/finds/thirtysix.ts`: with the name if it was found, with the year if not. Each of them has a lantern on the water.
- The picture beside the first two pages is a pile of prints from the player's own album. Without any, the lake.

## Looking at it

```
?try=titles            36 seconds. &short: 12
?try=film&t=12.4       the film, held at one moment (&kind=short, lake, later or last; &run: it goes on; &still: for less motion). In the console: __film.t = 20
?try=card&ep=3         the card, "next time" and the choice (&found=none, some, all; &helped=fern,koski; &flags=scarf)
?try=next&ep=3         only the three pictures (&one=2: only the second)
?try=nexts             all twenty-four on one sheet
?try=before&ep=3       "previously" (&pics: with an album made up on the spot)
?try=credits           the credits and the last light (&last: only the light)
```

Leave out `bot=1` for pictures of the card, "next time" and the last light: the automatic player sees their buttons and presses them. The film, on the other hand, needs `bot=1`
to stand still.

## Rules

- **It is ours.** No letters that glow, slide together or light up one by one, no red on black, no synthesizer. If somebody says "that is like…", it has failed.
- Never "Press any key", never a bar, never per cent. Nothing on the card counts against anybody.
- Everything is short: "previously", the short titles and nothing else stay under 30 seconds before somebody plays.
- Everything on the glass is a CSS animation with a delay (`--d`), so that it keeps running while a level is being built.
- Upright phones, sideways phones, 1280 and 1920. Text at least 14 px in a window of 1280 by 720.

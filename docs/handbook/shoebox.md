# The shoebox, the album, the camera

Where what you found is kept, looked at and shown to somebody.

| Try it                                    | What you get                                                                                                                                                                                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `?try=shoebox&n=12`                       | The box with so many things in it: 0, 3, 12, 100. What the game has comes first, the rest is made up, and only here. `&at=<find>` is taken out first; `&pics=4 &who=6` pictures and people; `&fresh=1` nothing looked at yet; `&town=1` real pictures of the town (slow) |
| `__box(100, { pics: 24 })` in the console | Another number of things, in the same page                                                                                                                                                                                                                               |
| `?try=camera`                             | The viewfinder, downstairs in Wren's house, with Ray. `&level=town:dusk &at=x,z,yaw &who=june,toby` for somewhere else                                                                                                                                                   |
| `?try=print`                              | A print that develops in your hand                                                                                                                                                                                                                                       |

| File                       | What it is                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/ui/shoebox.ts`        | June's shoebox. `openShoebox({ at? })`                                                            |
| `src/ui/over.ts`           | A sheet over everything, with the keys to itself. The box and the camera are two of them          |
| `src/ui/desk.ts`, `map.ts` | What it is made of: wood, board, cloth, tin, cassettes, pencil; the place mat with the town on it |
| `src/ui/hold.ts`           | One small thing under a lamp, drawn by the game's own renderer: `thumb`, `bust`, `Hand`           |
| `src/ui/known.ts`          | "People I know": who has a page, and what is on it                                                |
| `src/ui/print.ts`          | A photograph as paper: drawing, developing, saving                                                |
| `src/play/album.ts`        | The pictures themselves: taking, keeping, forgetting                                              |
| `src/play/camera.ts`       | June's camera. `openCamera()`, or V                                                               |
| `src/play/places.ts`       | The town as a map: houses, who lives there, where you have been                                   |

## The box

```ts
import { openShoebox } from '../ui/shoebox';
await openShoebox(); // from the title, the pause menu, a closing card or the middle of a walk
await openShoebox({ at: 'keep-1954' }); // with that thing in the lid already
```

It reads `season.found`, `season.fresh`, `album`, the people you have talked to and the places you have been. Nobody has to tell it anything.
**A new thing needs no work here**: define a `Find` (`src/play/finds/finds.ts`), and it has its place. Tapes stand on edge, cards are in the tin,
`keep` lies on the cloth by year, `loon` stands on the rim, `note` and `lamp` are papers. These fields make it better, and all can be left out:

| Field                       | What the box does with it                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `who, year, age, job`       | "1954. Aune Lehto, 41, baker." and the order on the cloth                                                           |
| `where`                     | "Found under the pier." Written so that it fits behind "Found"                                                      |
| `hint`                      | What stands on the card while the thing is only an outline                                                          |
| `tie: [who, line]`          | The line stands beside the thing, and on that person's page, once you have talked to them                           |
| `back`                      | The back of a card. Without one there is a plain one                                                                |
| `art`                       | The front of something flat, any size. On a tape: the whole front, 1 to 0.637, as `cassette` in `desk.ts` paints it |
| `grip`, `hear`              | How it is turned when it is taken out, and the sound it makes in the hand                                           |
| `song`                      | The tape plays it (`SONGS`), and its words run along the inlay                                                      |
| `rec: { len, words, play }` | A tape with a voice on it: `play` starts the sound and gives back something with `stop()`                           |
| `at: [x, z]`                | A lamp without moths: where it goes on the map. Otherwise `LAMP_STEPS` says it                                      |

`*A stressed word*` is stressed in every text, as in the subtitles. A long name on a tape is taken apart at its first full stop, comma or bracket
("Dial by Dark. Vic talks over the start"): the name is written large, the remark small behind it. The hole in a cassette is cut by the box, so that the
reels can turn behind it.

Outlines of missing things are only drawn when there are three of that kind, and never for a later episode. Totals only when half is found.
Every model is drawn **once**, 160 pixels wide; only the thing in the lid is drawn again, and the game behind it not at all. A model may cost
what it likes: a hundred of them cost, afterwards, what three do.

## Places

`src/play/places.ts` is the map as data. `visit('reel')` puts a house on it; the box does that by itself when somebody walks up to a door or
stands in a shop. `been('reel')`, `homeOf('fern')`, and `whereAmI(sceneId, sceneName)` for a caption ("The pier, Monday").
A new house: one line in `PLACES`, with the middle of its front in metres of the town.

## The album

It takes pictures by itself: one to three a scene, in cutscenes, when the shot is calm, sharp and has a face in it. **24 at 640 x 480.** When it is
full, the ones it took by itself go first, then the oldest a scene has asked for (`take`). The player's own only go for another one of the player's own.

```ts
import { take, from, named, own, expose } from '../play/album';
take('ep3-window', 3, 'The window, Wednesday'); // keep the next picture that is drawn. The same id again replaces it
from(3); // pictures of episode three that are not the player's own, in order: for "previously" and the closing card
await own(canvas, 'Photo booth'); // one of the player's own, from any canvas
await expose(1152, 864, { cam }); // the world as it stands, any size, any eye. Call it right after a picture was drawn
```

Several tapes, one shelf: `openAlbum(1)` shows the pictures of the second tape and puts new ones there, `emptyAlbum(1)` throws them out. The first
tape is 0. Do not keep a copy of `album` anywhere else: every picture lies in the storage by itself (`porchlight.album.<id>`, on the other tapes
`porchlight.album.<tape>@<id>`), and the list `porchlight.album` only names them. A sandbox calls `playAlbum([...])`: then nothing is read, written
or thrown away, and the box shows exactly those pictures.

It never fills the storage: 160 000 letters always stay free for the saved game, and when somebody else needs the room (`store.room`) pictures go.
A picture that cannot be stored is `loose`: it is there until the game is closed, and says so.

## Prints

`drawPrint(img, { cap, date, seed, w })` gives a canvas: cream paper, a wavy cut edge, a strip of tape with June's marker, the name of the game on the
edge. Not a white square with a broad lower edge: that one is somebody's trademark. `new Print(img, { w, cap, edit, develop })` is one on the glass;
its `<img class="real">` is the finished file, 1248 x 960, so pressing it for a while or a right click saves it.

**Saving** (`savePrint`) goes three ways, in this order: `claude.use('downloads')` in the published page, a link with `download` everywhere else, and always
the real picture. _Whoever publishes the page has to declare the capability_ (`capabilities: { downloads: true }`), or the first way is not there.
Call it straight from the click. `declined` is an answer, not an error: it is never asked again by itself.

## The camera

`openCamera()` stops the world where it is. Four metres from whoever you are, never through a wall, never lower than 0.2 m. What stands in the frame is
drawn again at 1152 x 864 when the button is pressed, whatever the size of the window. It puts back everything it has changed: lens, light, effects, faces.
It works in cutscenes too. Not while the screen is dark, in a mini-game or when `ui.blockPause` is set.

## Rules

- Keys: arrows inside a place, Q and T between places, E does the thing, Esc puts it back and then closes. Pad: cross, shoulder buttons, A, B.
  Everything can be done with a thumb, and nothing smaller than 44 pixels.
- `over(cls, label, step)` is for things like these two, that lie over everything. An ordinary menu page belongs in `ui.ts`.
- It looks like paper, tape and cardboard. If it could be on a web page, it is wrong.
- Nothing in here may write into the saved game except: what was looked at (`fresh`), places (`been`), and the pictures.

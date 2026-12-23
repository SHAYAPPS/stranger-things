# The machines in the Quarter Moon

Eight machines, by one small company, KORPELA & DAUGHTER. Five can be played, two only show themselves off, one is out of order. Everything is in `src/play/arcade/`; the room around them is `src/levels/shops/arcade` and belongs to the shops.
A game knows nothing about the browser, the story or the sound system: it is rules and a picture of 224 x 288 or 288 x 224 squares in 16 colors. That is why it can be played ten thousand times without a window.

| `id` (never changes) | On the sign   | What it is                                                                                                                                                                   |
| -------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mothrun`            | Moth Run      | You are the light. Moths fly to whatever looks brightest from where they are: lead them to the porch, then go dark. Four on the glass is fine, five is the end of you        |
| `loonlake`           | Loon Dive     | You are a loon, and a full bird floats. To go down you breathe out, and what you have let go of you do not get back until you are up again. Fish hear you swim, not sink     |
| `nightmail`          | Rural Route   | Letters, at night, on foot. No names and no numbers, only the shadow that somebody throws on the snow when the light is on. The dog is a good dog while somebody can see him |
| `sawmill`            | Saw Mill      | A saw with two handles, and both are you: left, right, left. Every log is a tune, the rings are how long each note is, and the second half comes backwards. Never push a saw |
| `rustbelt`           | Rust Belt     | An ore train down to the lake. Loose cars roll after you: let them touch softly and they are yours, and a longer train does not stop. Built in 1985, the others in 1982      |
| `muskiepatrol`       | Muskie Patrol | Shows itself off. Deputy Gil's quarter lies on the glass, so he is next. He is always next                                                                                   |
| `coppercage`         | Copper Cage   | Shows itself off. The stick came off, Curtis has it in a drawer                                                                                                              |
| `starpike`           | Star Pike     | Out of order. Takes a quarter anyway. See below                                                                                                                              |

## In a scene

```ts
import { insertCoin } from '../play/arcade';
const points = await insertCoin(s, 'mothrun');                   // walks up, plays, enters initials, steps back
await insertCoin(s, 'mothrun', { short: true });                 // three-dollars: one quarter, one life, Toby's elbow and his advice
await insertCoin(s, 'sawmill', { on: (n, k) => n === 'over' && ... }); // hears everything that happens
```

- It finds the machine through `w.obj.arc.cabs` (by `id`, or by the name on its sign), sends the player to the mark `arcade.cab1` ... `arcade.cab8` (or to the point `p` of the cabinet), and moves the camera to the glass. In a level without an arcade the machine just appears.
- **It never blocks.** One key leaves at any time: C, pad B, "Step back" on a phone. The test player plays one quick game by itself and leaves. Nothing in a machine is ever needed for the story.
- People can go on talking while somebody plays (`s.bark`, `s.say`): it is no cut.
- `Coin` options: `short`, `who` (whose initials are there already; without it, whoever is being played), `on(name, number, machine)`, `late` and `waves` (it knows both by itself, see below), `skill` (0 to 1: a pretend player plays, for looking at it).
- Names that `on` hears on every machine: `page:play`, `page:over`, `page:sign` and so on for every page that comes up, `over` (points), `place` (only if it was good enough; 0 is the top). Each game has its own as well: `grep -n "this.ev(" src/play/arcade/games/mothrun.ts`.
- `short` brings Toby (`toby.ts`): his elbow creeps into the picture until June says something, he points, and he has close to ninety lines, each tied to something that has just happened. He is only there if he is not the one who plays.
- What somebody says during a game never covers it: `lay()` in `machine.ts` puts the subtitles over the sign, and on a phone that lies on its side beside the tube, in smaller letters (on top of the tube only where the column beside it is too narrow).

**In the room.** `attract(id)` gives the picture for a cabinet that nobody stands at:

```ts
import { attract, sign, champions } from '../../play/arcade';
const a = attract('mothrun'); // { tex, W, H, tick(dt), dispose() }: title, rules, a demonstration, the table
w.ups.push((dt) => near && a.tick(dt)); // ten pictures a second, a few hundredths of a millisecond each; does nothing in between
sign('mothrun', g, 1280, 256); // paints the lit sign on any canvas, about five times as wide as high
champions('mothrun'); // [{ n: 'DEZ', s: 88450, d: '9/86' }, ...] for the wall
CARTS.mothrun.card; // the rules, word for word as they stand beside the glass, four or five short lines
```

Give each cabinet in `w.obj.arc.cabs` its `id`, its sign `n`, the point `p` in front of it, its light `l`, and `glass: { p, n }`: the middle of the picture and the way it looks. The camera stops 72 cm in front of that.

## The tables of champions

`champions.ts`. Eight names each, all of them people one can meet in town, and read side by side they tell something nobody says:

- **LIN** (Linnea) stops in October 1984. **RAY** is always right behind her, a few points short, always later. He could go past her. He does not.
- **Rust Belt was delivered in the spring of 1985.** It is the only machine she never saw. She is not on it, he is not on it, and nobody says so. On the Friday after everything (`lantern-night-again`, or `late: true`) there is a ninth line at the very bottom of that table and of no other: RAY 130, 10/86. Asked about it: "I had a quarter."
- **TOB** is ten points behind **DEZ** on Moth Run. **BOT** is the same boy, when it does not count. **KYL** and **CON** are never more than a row apart. **CUR** did all of his in one January. **POS** is last, and proud of it.

No name appears by itself and nobody unknown is on top. Keep it that way. Scores that the player adds (`addScore` in `src/play/state.ts`) stay when the story is started again.

## Star Pike

It eats the quarter and nothing happens. **The first quarter of a season** is different: after a few seconds the picture comes on, for ten seconds, and shows the room it stands in, from above, with everybody where they really are, and YOU over the little one at the last machine. The stick turns it, the button makes it look up and wave, and Toby, Dez or whoever stands near waves as well. At the end it turns back to its own small machine, and that one goes dark too.
**On Saturday** (episode 7, or `waves: true`) the little one turns round and waves first.
`room.ts` reads the room from the level: `w.obj.arc.cabs`, whatever is solid between 0.35 and 3 meters, and everybody in `w.actors`. So it stays true when the furniture changes. If the room ever gets other walls, set `w.obj.arc.box = [x0, z0, x1, z1]`. Somebody new is recognized by hair, hat and height; what he wears goes into `WEAR`.
The flag `starpike` says that it has happened (`flag('starpike')`); `insertCoin` lets people say something about it.

## The last pages

Each of the five has an end that very few people see, and on it one sentence. June copies it down: a find (`last-pages`), one sheet for all five, which fills up. It belongs to no episode, so nobody misses it.
Nobody gets there by staying long. Moth Run asks for every yard. Loon Dive has a bell, a long way down, and it has to be rung in a year in which you still get away. Rural Route wants six nights without a wrong door, Rust Belt five shifts and four stops exactly on the mark, Saw Mill eight logs without a splinter.
Out of twenty games, the pretend player at skill 1 gets there 6 times in Loon Dive, 7 in Moth Run, 14 in Rural Route, 16 in Rust Belt and always in Saw Mill. At skill 0 it is one single time, in Moth Run.

## Adding or changing a game

1. `src/play/arcade/games/<id>.ts`: `class X extends Game` with `tick(p)`, `draw()` and `think(k)`, and a `Cart` that says everything else (title, page of rules, card, table heading, colors). `game.ts` has the parts every game uses, `screen.ts` draws: `rect disc line poly mist hole text tiny strip put`, pictures from letters with `spr` and `sprs`.
2. Sixty ticks a second, always. Chance only from the game's own dice (`this.r`), never `Math.random`, so that a game can be repeated from its seed.
3. Every sound is one line in `noises.ts`. The tune is the one in `src/core/songs/cabinets.ts` with the same id: it speeds up with `pace` and falls over its own feet when the game is lost.
4. `think(k)` is a player who sees only what is on the screen: 0 is somebody's first quarter, 1 is good. It plays the demonstration, and it plays the test. If the good one does no better than the beginner, there is nothing to learn in the game yet, or he has not learned it.
5. `cabinet(...)` in `index.ts`, eight names in `champions.ts`, sign and side art in `front.ts` (`COATS`).

```bash
node tests/arcade.mjs                      # every machine, 20 games each at three levels of skill, no browser, half a minute
node tests/arcade.mjs loonlake 60 0,0.5,1  # one of them, thoroughly
node tests/try.mjs arcade 6,14 "id=mothrun&skill=.8"   # pictures. Also &short=1, &sat=1, &late=1, &who=toby, &v=night
node tests/try.mjs arcade 10,40,70 "id=all&secs=12&skill=.8"   # all eight, twelve seconds each, from one page
```

What the test holds against a game: it does not end, it is usually over in less than a minute or goes on for more than five, a beginner waits more than ten seconds for the first points, or it asks for a sound that nobody has written.
A quarter should last between one and four minutes, and the first life should go within the first minute or so. Make a game harder at the far end, not at the start: whoever is good should meet something new, not the same page once more.

**Ours from the first pixel.** If a rule, a picture or a sound makes you think of a real machine, change it until it does not. Rural Route in particular has no bicycle, no slanted street, no newspapers, and nothing is ever thrown at a house.

# The neighbors, first half

Sixteen people of Marrow with their stories, their lines, their clothes and what they carry, and one who is not here: the girl who walked down
Old County Road 9 in 1963. The system that puts them in the street is described in `docs/handbook/townsfolk.md` (`src/play/folk.ts`, `talk.ts`,
`folk/who.ts`), the other half of the town in `folk-b.md` beside this page.

One file per person or family in `src/play/folk/`. The comment at the top of each says who somebody is, **what they will not say**, and what every
step and flag of their story means. A new file is found by itself; add it to `index.ts` too, so there is one list of everybody. Two branches may
both add to that list: `.gitattributes` beside it says that git keeps the lines of both.

## Who lives here

| id               | file                   | who                                                                                | where on which day                                                                                                                | story                       |
| ---------------- | ---------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `koski`          | `koski.ts`             | Mr. Koski, 74, drove the last train out; a shoebox                                 | mon `bench1`; tue shore; wed `barber.chair1`; fri, week `cider.bench`; sat at the curb across the road from his box; satdusk      | `fav('koski')` 1 to 3       |
| `fern`           | `fern.ts`              | Fern, 58, the Blue Heron                                                           | `heron.counter`; tue shore; fri, week `pasties.keep`; sat at her door; satdusk                                                    | `fav('fern')` 1 to 3        |
| `wally`, `tina`  | `pelto.ts`             | the drive-in, 61, and Second Reel, 31; father and daughter, by way of other people | mon: he behind his wagon, she `reel.counter`; tue; wed `reel.work`; fri `projector.keep`, `.plug`; sat: her ladder; satdusk; week | `fav('pelto')` 1 to 3       |
| `peltier`, `luc` | `peltier.ts`           | Mr. Peltier, 71, watches; his son, 28, sells the kind that beep                    | `peltier.counter`; fri under the clock of the town hall; sat, week at his door; `luc` only on week, and only at 3                 | `fav('peltier')` 1 to 3     |
| `della`          | `tierney.ts`           | Mrs. Savela, 49, Ideal Cleaners; a red coat since 1963                             | at her door; fri, week by the photo booth; satdusk                                                                                | `fav('tierney')` 1 to 2     |
| `toivo`          | `toivo.ts`             | Mr. Rautio, 61, the barber                                                         | `barber.work`; tue; fri, week in the crowd; satdusk                                                                               | a line a day                |
| `kivela`, `arvo` | `kivela.ts`, `arvo.ts` | Mrs. Kivela, 79, the History Room and a pumpkin; her son, 52, the hardware store   | `hardware.seat1`, `hardware.counter`; fri, week by the scales; satdusk                                                            | a line a day                |
| `corinne`        | `corinne.ts`           | Corinne Gagnon, 29, Sound Barn                                                     | `soundbarn.counter`; fri, week by the band                                                                                        | a line a day                |
| `onni`           | `onni.ts`              | Mr. Salmela, 69, the Hobby Horse; the model of the valley                          | `hobby.counter`; fri, week `boats.keep`; satdusk                                                                                  | a line a day, and one house |
| `curtis`         | `curtis.ts`            | Curtis Beaudry, 20, the change booth                                               | `arcade.counter`; fri, week `doorway4`; sat `arcade.door`                                                                         | a line a day                |
| `dot`            | `dot.ts`               | Dot Beaudry, 63, Marrow Lanes                                                      | `lanes.door`; fri, week `rings.keep`; satdusk `lanes.dot`                                                                         | a line a day                |
| `kyle`, `connie` | `kyle.ts`              | he sets the pins, she is the druggist's girl; not talking                          | wed: at a lamp post with a poster; fri: the ring toss; satdusk `lanes.kyle`, `lanes.railR`                                        | half a line each            |

On Saturday evening twelve of them are at the Lanes (`lanes.seat1 2 3 5 9 10 14 15 16 18`, and the marks above). Every place that is a mark has an
`or:` with coordinates that also work where the level has no such mark, so everybody is in town whether or not their shop can be entered.

## What scenes can use

All of it is optional for the player, so ask a flag before you count on it. Every function also works without the shop, the sheet or the stall that
belongs to it.

```ts
import { takePie, fourPasties, CASSEROLE } from '../play/folk/fern';
takePie(s); // three-dollars: June has Fern's pie for Mr. Koski in both hands. Running makes it slide. Fern gives it herself, too, if she is asked
await fourPasties(s); // the errand "supper": June stands in front of the counter. Four go on the paper, one is handed back, one goes in again. 30 s, can be skipped
for (const [who, text, how] of CASSEROLE) await s.say(who, text, how); // toast: through the front door, after "I brought a casserole."

import { BULB } from '../play/folk/arvo'; // three-dollars, the errands: Line[] each, played with s.say or `converse`
import { TAPE } from '../play/folk/corinne';
import { CARDS } from '../play/folk/onni';

import { boxOnBench, box, bench } from '../play/folk/koski';
boxOnBench(s); // quarter-moon and the morning after: the shoebox alone on his bench. box(s): wherever it stands in this level

import { DITCH, ditch, bothHalves, splice, movie } from '../play/folk/pelto';
for (const [who, text, how] of DITCH) await s.say(who, text, how); // shoreline-road, while the wagon is still in the ditch
await ditch(s); // once it is out: his key, and his half of the film if June has hers
if (bothHalves()) await splice(s); // same-projector, in the booth: two halves of a man waving, and one frame left over (a find)
const M = movie(s); // lantern-night: Old Marrow, 1951, on the wall. M.t is where it is, M.way 1 runs and -3 runs back; WAVE, GIRL, END in seconds

import { THURSDAY } from '../play/folk/kivela'; // please-do-not-touch: what she says while she dusts a girl who stands very still
import { fourOn } from '../play/folk/peltier'; // Sunday: fourOn(s, s.get('dez')) if flag('peltier.four')
import { LEAGUE as KOSKI } from '../play/folk/koski'; // saturday-league: { who, text }, one line each when they stand up
import { LEAGUE as DOT } from '../play/folk/dot';
import { strip, notes, NUMBER } from '../play/folk/tierney'; // painters (g, w, h): the photo strip and the page of the notebook
```

**What is remembered:**

|                                                  |                                                                                                                                              |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `flag('pie.mon')`                                | `'taken'`, `'given'`; `flag('pie.slid')`: whoever carried it ran, and both of them saw                                                       |
| `flag('koski.part')`, `flag('koski.burner')`     | Arvo has let go of the burner; `'in'`: Dez put it in for him, `'hand'`: he was given it, and has not done it                                 |
| `flag('koski.wren')`, `flag('koski.eino')`       | Wren has sat down beside him; Toby has brought him what his father went back for                                                             |
| `flag('fern.napkins')`                           | `'asked'` or `'let'`: whether June let her get away with it                                                                                  |
| `flag('pelto.can')`, `flag('pelto.half')`        | June has Tina's half; Ray has taken Wally's along                                                                                            |
| `flag('pelto.said')`                             | `'customer'` or `'dad'`: what Toby told Tina about the man under her ladder                                                                  |
| `flag('peltier.letter')`                         | `'open'` or `'read'`; `flag('peltier.four')`: four watches for Dez; `flag('peltier.called')`: `'toby'` or `'self'`, and `flag('luc.talked')` |
| `flag('tierney.name')`, `flag('tierney.ticket')` | somebody has dialled the number in the notebook, and she has a name; Della has written it down                                               |
| `flag('onni.wren')`                              | he knows which way the sexton's door goes, and puts the house on his model                                                                   |
| `flag('poster.<shop>')`                          | `reel peltier cleaners barber hardware soundbarn hobby arcade lanes heron`: she or he has said where Toby goes, and he is up                 |
| `flag('saw.<id>')`                               | `fern wally toivo`: has told the Chief what light it was                                                                                     |
| `flag('pie.<id>')`                               | who has given Toby a pie on Saturday: `fern kivela della`                                                                                    |
| `flag('recall.<year>')`                          | somebody has said what they remember of one of the thirty-six (below)                                                                        |

**Finds** (kind `note`): `pelto-frame` (Thursday), `fern-slip` and `tierney-notebook` (Saturday; Della has it if nobody has found it before).

**The thirty-six.** Each of these remembers one of them, once, to whoever brings the belonging `keep-<year>`: `koski` 1953 (his own father, on Saturday),
`fern` 1954 and 1962, `wally` 1971, `peltier` 1976, `toivo` 1967, `kivela` 1968, `arvo` 1961, `corinne` 1979, `onni` 1952, `dot` 1958.

**Porch lights** (`LIGHTS`): `koski` 10, `fern` 15, `wally` 24, `tina` 25, `peltier` 37, `tierney` 44 (Vic reads it), `della` 45, `toivo` 64, `kivela` 66,
`arvo` 67, `corinne` 70, `onni` 74, `curtis` 78, `dot` 82, `kyle` 86, `connie` 87. Otto Brandt is 99. What they say depends on how far it has got.

**Telephone.** `555-0136` is Miss Tierney's sister; `555-0164` is Luc at Quartz Corner, Green Bay. Both work from any telephone.

## How a person is written here

`toivo.ts` is the shortest one worth copying. What the files share is in `kit-a.ts` (a talk) and `things-a.ts`, `cloth-a.ts` (things and cloth):

- **A line a day**: `const X: Lines = { mon: 'one', wed: ['first press', 'second press', '~whoever asks again soon'], fri: { wren: [...], any: [...] } }` and
  `talk: says(X)`. A string that begins with `!` is said when you come near; an array of `[who, text]` pairs is a few words back and forth: up to three
  on the spot, four and more with a camera, and then one time only.
- **A talk in which things happen**: `scene(c, async (t) => { ... }, ['toby'])`, those named at the end are put next to the player. `once(c, 'name', f)`
  is had one time only. In it: `t.say(...)`, `t.ask([...])`, `t.hold(id, seconds, { e, d, on })` stays on a face (`on`: for the next so many lines, too),
  `t.see(point, yaw)` looks at a thing, `t.held(draw)` holds something flat up to the player, `t.or('toby')` is Toby, or the player if he is not here.
- **The camera of a `scene`** needs no help in most places: whoever speaks turns to whoever they mean before it is chosen, whoever is asked puts down what
  they were mending, and nothing thin (a parking meter, a lamp post) stands in front of a face. It does not know about ladders, lanterns and other
  things without a collider. There, choose it yourself: `t.see(...)` or `t.hold(id, 0, { on: 1 })` before the line.
- **Something to do** instead of something to say: `offer(s, a, 'Give Mr. Koski the pie', talk, { on: () => ... })`. The ordinary prompt steps back.
- **Things that change hands**: `const p = carry(s, a, 'pie', draw)`, later `p.to(b)`, `p.put(at)` or `p.off()`; `carrying(s, 'pie')` finds it again.
  `hold(a, 'R', draw)` is for one hand, `wear(s, a, 'chest', 'timer', draw)` for what somebody always has on them. `headOf(a)` and `cloth(a)` say where
  ears and cloth are.
- `walkingOff(s, a, 5, ['dez', '...'])`: said between those who came along, once they are five metres away. `follow(s, f)`: after the talk (a telephone).
- `task(a, 'eat')`: another job in the middle of a scene; whoever sits stays on the chair. `poster(c, 'barber', ...)`: the lines, and the poster goes up.

Things in `things-a.ts`, all at real size: `pie pieBox pasty napkins`, `lamp shoebox burner burner1953`, `filmCan bag rack balls shoes`, `watch watches letter`,
`redCoat hanger ticket notebook`, `chair phoneOnStool`, `pumpkin pumpkins blanketed`, `poster towel`.

**House rules for lines**: at most 90 characters; stress in one line of five, never two in a row; four to nine lines, and something is different at the
end. Nobody says what they feel. No line may count on something the player may have missed. Two people who can be heard at the same time are at least
0.03 apart in pitch (`folk-a-check` says so).

## Trying it

`npm run build`, then `node tests/try.mjs <name> "<seconds,...>" "<query>"`, or open `?try=<name>&...`:

|                                                 |                                                                                                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `folk-a&id=koski&day=wed`                       | one person on one day, and everything they say. `&walk`: you do the talking. `&turn=0.8`: from the side                                  |
| `folk-a-day&day=mon`                            | the street with everybody in it, to walk about in. `&at=x,z,yaw`                                                                         |
| `folk-a-story&id=koski`                         | one story through all its days. `&id=all&pick=all`: all of them, with every answer; every line goes to the console                       |
| `folk-a-look&ids=koski,fern`                    | side by side on flat ground, dressed for `&day=`. `&face`, `&back`, `&yaw=0.8`                                                           |
| `folk-a-places&day=fri`                         | everybody where they stand, three seconds each. `&side=0.7&d=4`                                                                          |
| `folk-a-check`                                  | every day once: who stands in a wall, on top of somebody, where nobody can get at them; hands that do not know the job; voices too alike |
| `folk-a-lights`, `folk-a-props`, `folk-a-notes` | the porch lights, the things, the finds                                                                                                  |

All of them take `&flags=fav.koski:2,koski.burner:in` for what has happened so far, `&found=keep-1953`, `&pick=1` for the answers and `&v=dusk`
(or `empty`) for the town. On `satdusk` they open the Lanes.

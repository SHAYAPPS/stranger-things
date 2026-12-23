# The neighbors, second half

Twenty-six people of Marrow with their stories, their lines, their clothes and what they carry. The system that puts them in the street and
lets you talk to them is described in `docs/handbook/townsfolk.md` (`src/play/folk.ts`, `talk.ts`, `folk/who.ts`). This page is about the people,
and about the few things that made writing them quick.

One file per person or family in `src/play/folk/`. The comment at the top of each file says who somebody is, what they will not say, and what
every step and flag of their story means. A new file is found by itself; add it to `index.ts` too, so there is one list of everybody.
The first line of that list stays the first: `import '../folk'`. Whoever is read before the system asks for things that are not there yet, and the page stays black.

## Who lives here

| id | file | who, and how June would remind you | where on which day | story |
| --- | --- | --- | --- | --- |
| `brandt` | `brandt.ts` | Mr. Brandt, 70, *the meter man* | mon, week: up and down the hill side; wed `meter4`; fri `darkend`; sat `meter3` | `fav('brandt')` 1 to 3 |
| `helmi`, `lempi` | `aho.ts` | the Aho sisters, 71 and 69, *the older sister*, *the younger sister*, not speaking since 1951 | mon, week: one bench; tue: shore; wed: a street apart; fri: one lantern; sat: two pies | `fav('aho')` 1 to 3 |
| `gil` | `gil.ts` | Deputy Arsenault, 29, *the deputy* | mon: behind the parked cruiser with two sandwiches; week: the same place; wed: asleep on `bench4.b`; fri `barrier`; sat: up the street's ladder (`ladder`); satdusk: the lanes | `fav('gil')` 1 to 3 |
| `posy`, `dunn` | `dunn.ts` | Posy, 6, and her mother Marlene, 34, night nurse, *from next door* | mon `chalk`; tue: shore; wed: waving, and `bench1.b`; fri, week: by the lanterns; sat | `fav('dunn')` 1 to 2 |
| `vera`, `lou` | `callers.ts` | *the crossing guard* and Luisa Zanetti *from the bakery*; on the radio "Windrow" and Lou | `school.cross`; `bakery.step`, `bakery.door`, `donuts.keep` | the night callers |
| `lorraine`, `marcus` | `whitlock.ts` | Dez's parents, 37 and 41 | mon: Pine Star; wed; fri, week `lanterns.keep`; sat | `fav('whitlock')` 1 to 3 |
| `mayor` | `hale.ts` | Dwight Hale, 63, mayor *since 1974* | mon, sat: the hall; wed: in a hurry; fri, week `stage.mic` | a line a day |
| `aalto` | `aalto.ts` | Dr. Saimi Aalto, 55, *the dentist* | `dentist.door`; fri: in the crowd; satdusk: the lanes | a toothbrush |
| `nora`, `arlo` | `laine.ts` | Nora Laine, 33, *from the paper*; Arlo, 10, *the paper boy* | `current.door`, `hobby.step`; fri: the barrier; week: beside Gil | a line a day |
| `ines`, `marisol`, `tomas` | `ruiz.ts` | the Ruiz family of the Vista, 38, 16 and 70, *from the theater*, *with the popcorn*, *the projectionist* | `marquee`, `vista.window`; fri: by the film | a line a day |
| `lund` | `lund.ts` | Captain Lund, 57, *with the rowboats* | mon, wed: Lund's Drugs; tue: his hut; fri, week `cider.keep`; sat: across the road; satdusk | a line a day |
| `ochoa`, `krug` | `sailors.ts` | *half the Navy*, 20, and *the other half*, 19 | mon, sat: the lake sidewalk; fri, week: eating | only overheard |
| `swede` | `swede.ts` | Swede Moen, 64, *from Veterans' Hall*, is Norwegian | `vets.door`; fri, week `stage.stool` with the accordion; satdusk | the middle of a waltz |
| `ostrander` | `ostrander.ts` | Mr. Ostrander, 44, *Toby's teacher* | the lake sidewalk; fri: in the crowd | a list |
| `rose` | `rose.ts` | Rose Tervo, 66, *the flower lady* | `roses.door`, `doorway3` | a buttonhole |
| `nettie` | `nettie.ts` | Nettie Pascoe, 55, *from Pine Star* | `pinestar.door`; fri: an extension cord | a boxed pie |
| `reino` | `reino.ts` | Reino Aho, 59, *the mailman*, in shorts | up and down the lake side | a line a day |
| `tess` | `tess.ts` | Tess Abad, 36, X-rays, *from the clinic*, from Manila | `heron.seat1`, `heron.seat3`; fri; sat | a line a day |

Every place that is a mark has an `or:` with coordinates that also work where the mark does not exist.
The words in *italics* are the field `who` of a person: the subtitles add them the first two times ("Mr. Brandt, the meter man").

## What scenes can use

```ts
import { nightCall, CALLS, DESK } from '../play/folk/callers';
nightCall(s, 3, { at: [-20, 1, -8], r: 5 }); // tonight's call of Vic's insomniacs, out of a radio at `at`, when the player is that close. Once an episode
for (const [who, text, name] of DESK) await s.say(who, text, { radio: who !== 'vic', name }); // the-last-call: where the nurse is sitting

import { LEAGUE } from '../play/folk/league'; // saturday-league: { who, text }[] for Gil, Lund, Swede and Dr. Aalto
import { AHO } from '../play/folk/aho'; // AHO.night: at two windows, asked what that noise was. AHO.tue: two witnesses and the same lamp
import { HEDGE } from '../play/folk/ostrander'; // three-gardens: the teacher behind the hedge
import { pin } from '../play/folk/rose'; // pin(actor, color): a flower through a coat
import { LORRAINE } from '../play/folk/whitlock'; // LORRAINE.count: "I made forty. I just counted forty-one."
```

`LIGHTS` (from `src/play/folk.ts`) has `posy` 0, `gil` 20, `dunn` 30, `whitlock` 35, `aho` 40, `lou` 50, `vera` 60 and `brandt` 99, which should be the last
of all. `known()`: has the player met them. `line()`: what they say on the air ("" for nobody). `call()`: the same as a short exchange with Vic, where it is one.

**What is remembered** (all of it optional, ask before you use it):

| | |
| --- | --- |
| `flag('brandt.lamp')` 0, 1, 2 | what June told the meter man their porch light is for. It is written on the page he gives Toby |
| `flag('brandt.toby')` 0, 1, 2 | what Toby read out of it |
| `flag('brandt.wren')` | he has a blank less in his book: the lamp by the church had no meter |
| `flag('aho.how')`, `manner()` | how messages between the sisters were carried: `'plain'`, `'kind'`, `'bad'` or `'none'` |
| `flag('gil.coat')` | `'coat'`, `'wake'` or `'side'`: what June did when she found him asleep |
| `flag('gil.said')` | `'went'`, `'spot'` or `'ladder'`: what Toby answered him |
| `flag('dunn.bag')` | `'open'`, `'home'`, `'keep'`, later `'given'`: Linnea's bag from the clinic |
| `flag('posy.looked')` | somebody looked where she pointed on Wednesday, and has seen the lamp without moths |
| `flag('whitlock.name')` | `'lorraine'`, `'mrs'` or `'dez'`: what June calls Dez's mother |
| `flag('swede.middle')` | Wren has told him how the waltz goes on: from then on he can play it right |
| `flag('ostrander.list')` | he has offered to put her on his list |
| `flag('rose.flower')`, `flag('rose.toby')` | a flower through Wren's coat, and one through Toby's |
| `flag('aalto.brush')` | Toby has his toothbrush |
| `flag('pie.<id>')` | who has given Toby a pie: `helmi lempi dunn lou nettie lorraine` |
| `flag('poster.<id>')` | Wednesday: his face hangs where they said: `roses vets dentist vista`, and `phone` (over the dial in the booth) |
| `flag('saw.helmi')`, `flag('saw.lempi')` | Tuesday: what they saw at half past five has been told, for the pins on the Chief's map |
| `flag('recall.<year>')` | they have been shown what one of the thirty-six left, and have said who that was |
| `flag('callers.<n>')` | that night's call was heard |

Finds (kind `note`): `brandt-page` (episode 7), `aho-card` (8), `dunn-list` (3).

## How a person is written

The smallest file is `tess.ts`: a table of lines, a look, where she is. Everything longer uses `telling.ts`:

- **A line a day**: `const X: Lines = { mon: 'one line', wed: ['first press', 'second press', '~short form'], fri: { wren: [...], any: [...] } }` and
  `talk: oneLine(X)`. In a list, `"!..."` is said first when you come near, `"~..."` is for whoever asks again soon, and an array of `[who, text]`
  pairs is a few words back and forth on the spot, with no camera (`'me'` is whoever is playing). By person: `june toby dez wren ada vic any`.
- **A story**: `talk: (c) => ({ talks: steps(c, ['name', when, async (t) => { ... }, ['toby']], ...), after: '...' })`. Each step can be had once per visit,
  in order; `when` is asked again after every talk; the list at the end says who is put next to the player and has a line in it. Two people may have the same
  step (the sisters): it is told once.
- **Inside a talk** (`t`): `t.lines(['brandt', 'What size?', { to: 'toby', after: 0.5, g: 'offer', whisper: true }], ...)` changes the camera by itself;
  `await t.ask(['...', '...'])` gives a choice and returns its number; `t.or('toby')` is Toby, or the player if he is not there; `t.here(id)`;
  `t.hold(id, seconds, 'sad')` stays on a face; `t.detail(id, at, from)` on a thing; `t.both(a, b)` starts again with two people;
  `t.find('brandt-page')` hands over a find: it is kept, and looked at.
- **Said between two people**, to nobody: `here: (c) => overheard(c, 'key', [['ochoa', '...'], ['krug', '...']], 5)`, or `{ r: 6, far: 10 }` when they talk across the
  street. Once per visit, with no button and no camera. Where the town has ears (`folk/overheard.ts`) this is theirs.
- **One of the thirty-six**: `remembers('tess', 1978, ['tess', 'He ran for my machine.'], ...)` after `neighbours(...)`. It is there on any day, once, for whoever has
  `keep-1978` in the shoebox: the player holds the thing up, a face, two lines, the face again. `recall(t, year, ...lines)` is the same inside a longer talk.
- **Wednesday's posters**: `goesUp(c, 'roses', [['rose', 'By the door.']])` is a talk after which Toby hangs in that window (`w.obj.posters`, by its lot), with one look at
  him. `{ y: 1.02 }` hangs him lower, `{ at: (w) => ({ p, yaw }), look: false }` somewhere else and without the look. `hangs(t, ...)` does it inside a talk.
- `asker(c)` is who walks up; `told(c, 'name')` whether a talk was had today.

**Things** are in `carried.ts`, drawn with a `Builder` at real size and invisible from far away. There are three ways into somebody's hands:

- `give(a, 'R', bucket(), { as: 'bucket' })` puts it in a hand the way that kind of thing is held (any name of `GRIP` in `src/actors/props.ts`), so the fingers close
  round it; without `as`, `{ up, at, carry }` place it. `a.drop('R')` takes it away. Somebody holding something stands with `do: 'stand:loose'`, or the hand goes into a pocket.
- `instead(s, a, 'book', sheets(4, 'speech'))`: a job of the hands (`read:book`, `carry:pie`, `write`, `eat`, `pole`) fetches a plain thing of its own; this makes it look like ours.
- `carryFlat(s, a, pie('leaf'))`: a pie on both hands. In a talk, `takes(t, pie('leaf'))` moves it into the player's (or `takes(t, ..., june)`), who holds it until they
  have finished talking; `putDown(a)` empties the hands.

`wear(a, 'chest', 'bag', satchel(a, {...}))` hangs something on a body (`shed` takes it off); wear things only on `chest` and `head`: a new body only clears those
and the hands. Whatever runs across a chest (`satchel lightOnCord sash ribbon camera tag`) takes the person, not a size: it asks their body how far the clothes come out
(`a.B.dim.wide/front/back`) and lies on them, front and back, whoever builds the bodies next.
`putOn(a, whiteHat(0.16))` puts a hat on a head, over short hair. Hats are drawn in heads, not in metres, because heads here are bigger than ours.
`onHead(a, headscarf(c, edge))` is the baker's: her bun looks out behind it.
`lap(s, a, [0, 0.62], { wide, drop, cloth })` lays one blanket (or, with a `cloth` color, a coat or an apron) over the knees of everybody who sits in that row, if they do sit.
`beside(w, a, x, z, ladder(2.6))` stands something on the ground. `together(s, 'posy', 'dunn')` makes two people hold hands for as long as they stand side by side.
There are: `poster posters pinUp paperBag newspaper(day) openPaper(day) sheets openBook pad pencil letters postcard`, `pie(kind) boxedPie sandwich doughnutBox toothbrush`,
`paddle hookPole bucket buttonhole wire deadLantern ladder crate bundle`, `satchel lightOnCord sash ribbon tag camera hairPencil skipper whiteHat headscarf`, `coat coatOver blanket`.
The front page is always that day's (`src/kit/current.ts`).

**A face.** `look: looks({ ..., face, rest, manner })`: `face` is what somebody is born with (`src/actors/head.ts`), `rest` what their face does when it does nothing
(a row of `src/actors/face.ts`), `manner` what their hands do (`src/actors/anim.ts`). Say in a comment what a stranger would remember them by, then change two or three
numbers a lot and leave the rest alone. The two sisters share one `FACE` and differ in what fifty years without a word have done with it. Dark hair needs its second color
(`c2`), or the bodies mix one that is far too light into it. Dez's parents have the hair they have at home (`src/levels/whitlock/people.ts`): change both.

**House rules for lines.** At most 90 characters. Stress in at most one line in five, never two in a row. Four to nine lines to a talk, and something is
different at the end of it. Nobody says what they feel, nobody says what the player has just seen. An answer to pick is something that kid would really
say; there is no right one, and somebody remembers it. Each of them has one thing they will not say. Write that down first.

## Trying it

`npm run build`, then `node tests/try.mjs <name> "<seconds,...>" "<query>"`, or open `?try=<name>&...`:

| | |
| --- | --- |
| `folk-b&id=vera&day=wed` | one person on one day, and everything they say. `&walk=1`: you do the talking. `&me=toby` |
| `folk-b-day&day=mon` | the street with everybody in it, to walk about in. `&at=x,z,yaw` |
| `folk-b-story&id=gil,nora&pick=1` | one story through all its days. `&id=all&pick=all`: all of them with every answer; every line goes to the console, with `~` what is overheard |
| `folk-b-look&ids=lou,vera&day=mon` | side by side, dressed for the day. `&face`, `&back`, `&yaw=0.8`, `&v=empty`: in a bare room |
| `folk-b-places&day=fri` | everybody where they stand, three seconds each. `&ids=`, `&side=`, `&d=` |
| `folk-b-check` | every day once: who stands in a wall, on top of somebody, or where there is no such mark. `&all`: the others too, `&map`: a plan of the street |
| `folk-b-lights`, `folk-b-calls` | the porch lights and the night callers |

All of them take `&flags=fav.gil:2,gil.coat:side` for what has happened so far, `&found=keep-1955,brandt-page` for what is in the shoebox, `&pick=1` for the answers,
and `&v=dusk` (or `empty`) for the town.

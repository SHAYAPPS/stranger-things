# The interface

Everything on the glass: the first screen, prompts, goals, lessons, thumbs, talk, menus, settings, and where somebody's place is kept.
Look: a porch at night, a tape deck, marker on masking tape, paper. Never a panel that looks like a web page. Never "Press any key", never a bar or a per cent.

| File | What is in it |
|---|---|
| `src/main.ts` | starts the game, runs the season scene by scene, the pause menu, what happens when something breaks |
| `src/ui/front.ts`, `words.ts` | the first screen, and the words that do something there |
| `src/ui/comfort.ts`, `settings.ts` | faders and piano keys, the four rows of the first visit, the settings |
| `src/ui/ui.ts` | the one object everybody calls (`ui`), menus and how the light walks through them |
| `src/ui/prompt.ts`, `teach.ts`, `touch.ts`, `talk.ts`, `bar.ts` | words beside things, lessons, thumbs, everything that is said, the bar under a panel |
| `src/ui/picker.ts`, `src/play/tapes.ts` | the season as a tape, three tapes for three people, questions before something is lost |

Try it: `?try=glass` (`&only=slip,answers`), `?try=bar`, `?try=jam`. The first screen is what the page opens with; `?clock=2026-10-26T01:26` for another hour.

## For scene writers

You rarely need `ui` itself: `s.goal`, `s.use`, `s.side`, `s.say`, `pick`, `talker`, `channel` and `s.mini` do the right thing.

```ts
s.goal('Find a ladder');                                  // one line, six words at most, and it names the thing
s.goal('Dad’s list', [{ t: 'A bulb', done: true }, { t: 'Windows', n: 1, of: 5 }]); // a slip of paper: call it again with the same title when something changed
s.mark('second-floor');                                   // in scenes of more than four minutes: a restart and "Continue" begin here, and `s.from` says so
await s.use(p, 'Turn the valve', { hold: 1.2 });          // the cap says "Hold E", a ring fills, a short press fills a fifth and falls back
ui.teach('duck');                                         // look walk use run moth duck hide bell light radio: waits until it was done once, never comes back on this device
ui.teach('', [['act', 'Ring the bell']], () => rung);     // a lesson of your own: at most two rows. A name instead of '' makes it come only once
ui.hint([['A', 'Left'], ['D', 'Right']]);                 // keys for something of your own: stays until they have been used
ui.stay('Let go', 'crouch'); ui.stay(null);               // a second key that stays on the glass
ui.heard('Evening, June.', () => p);                      // words in the air, where they were said. Never anything the player needs
ui.caption('a bell', p);                                  // a sound that matters, for whoever cannot hear: [a bell, behind you]
ui.news();                                                // whoever is on the radio has something new: it lights up and crackles
```

- **Look, walk, use, run and the moth are taught by themselves**, in that order, the first time somebody needs them. Do not write them down again. In a cut any key shows "Hold Space to skip".
- After 25 seconds without getting anywhere the goal breathes once. Words and the moth come later (`src/story/help.ts`).
- Somebody to talk to has a bubble beside their head: with a rim of light while they have something new, an outline when it has all been said.
- A line over 88 letters is shown in two parts. The last sixty lines are in the pause menu, "What did they say?". No answer has a clock, and the mouse is never let go for it.
- Answers never cover a face, and nothing covers a subtitle: a prompt moves up above it.
- `ui.tooHard(n)`: caught again and again. One key, "Make it only scare me", until the scene is over. `attempt` calls it.

**A panel** gets its bar from the fourth argument of `ui.mini`: `{ name, hints, show, auto, away }`. "Help" says the hints one after the other, then calls `show` (the next right piece glows for three seconds), then asks
"Shall I do it for you?" and calls `auto`. Panels that go through `s.mini` have the last step already. "Step away" stands there as soon as there is an `away`.

## The first screen

`porch(host)` in `front.ts`. The lamp is always at 68 % / 36 % of the glass (upright 50 % / 26 %), the left 45 % is free for the name and the lines. The first press wakes the sound, asks a phone for the whole screen, tries the storage.
Then: 0 s the switch, 0.15 the bulb, 0.5 the moths, 0.9 the theme, 1.4 the name, 1.9 the menu. A second press jumps to the end.
On the first visit the menu is four rows (loudness, brightness, words, the scary parts) and one button. Every row has a good value, so one press starts the game.
There are as many moths as belongings have been found, and twelve more. Night is from 20 to 6 where the player is, dusk from 16, then a grey morning.

**A word that does something**, typed there or knocked for (three taps on the door): one function in `WORDS` in `words.ts`, or in a file of your own, `src/play/finds/porch.ts`:

```ts
import type { Stage, Word } from '../../ui/words';
export const words: Record<string, Word> = { SPOON: async (s) => { s.say('toby', 'It was *bent* when I got here.'); await s.until(2); } };
export function visit(s: Stage) {}                        // once, every time the porch comes up
```

`Stage` has `w`, `until(sec, f?)`, `say(who, text)`, `pop(text, x, y)`, `light(on)`, `lit()`, `dark(sec)`, `bright(k)`, `follow(sec)`, `spread(k)` and `at.lamp box door step rail road`. Harmless, under ten seconds, each a different thing.

## Where somebody's place is

`progress` has two places: `at` (where they are) and `far` (how far the story is). The story moves both, the episode picker only `at`. Afterwards it asks: back to the story, or on from here.
`src/play/tapes.ts`: `reach` (a scene begins), `finish`, `over` (from the beginning; the shoebox stays), `ahead` (the story is further on than you are), `swap(i)` (another tape), `rename`, `erase`. Whoever keeps something that belongs to a player adds a function to `changed`: it runs when another tape is put in.
Nothing is lost without a question, and the safe answer has the light. `ask({ title, text, yes, no, then })` in `picker.ts` is that question.
A scene that throws opens "The tape jammed": start again (at the last mark), or skip. A full storage throws away old quiet pictures, never the place; no storage at all is said on the first screen.
When a new version is published while somebody plays, `window.claude.hot` brings them back to the same scene.

## Round the scenes

`src/ui/season.ts` may export `seasonFrame: { before(s, ep, sc, sat), after(s, ep): 'on' | 'break' }`. `before` runs in front of every scene (`sat`: somebody has just sat down), `after` when an episode is over and the place is safe, also after the last one.
`openShoebox` from `src/ui/shoebox.ts` and `openCamera` from `src/play/camera.ts` are picked up the same way. As long as a file is missing a small stand-in does its job.

## Menus

```ts
ui.open({ el, back, turn });   // on top of what is open. back: Esc and B on the last page. turn: the shoulder buttons of a pad
ui.back(); ui.close();
ui.btn('Go on', f, { 'data-first': true, small: 'a second line' });
```

Every button and slider in `el` can be reached with arrows, a stick or Tab; E, Enter, Space and A press; what is held repeats. `data-first` has the light when the page opens, `data-scroll` marks a box that arrows scroll. Coming back, the light is on the line you left.
A row for the settings: `fader(key, label, min, max, step)` or `keys(key, label, [[value, 'word'], ...])` in `comfort.ts`; add it to a page in `settings.ts`.

| Setting | Who reads it |
|---|---|
| `loud music sfx voice spoken captions` | sound; `captions` also `ui.caption` |
| `bright grain quality fov` | engine, player's camera |
| `subs plate stay` | everything that is said, and how long it stays |
| `flash` | `ui.fade` (never white, never under 0.6 s), lamps that flicker (`E.pool.steady`) |
| `shake sway` | `E.shake`, every shot |
| `story` | whether anything can catch you |
| `pattern` | the edge of the picture when danger is close |
| `press run keys buzz follow` | input and prompts (gameplay) |
| `two` | `ui.pov`: every change of the person you play waits for "I have it" |

## Measures

- Text on the picture: 4.5 : 1 at least, always on a plate (`var(--plate)`). A stressed word is heavier, never paler. Prompts 17 px, subtitles 22 px and more, two lines of 42 letters.
- Things to press: 44 px high at least wherever there are fingers; the main button for the thumb is 76 px. Nothing within 130 x 76 px of the top right corner on a phone except pause and the moth.
- Keep `var(--el) var(--er) var(--et) var(--eb)` from the edges: they know about notches and home bars.
- Layers: danger 1, thumbs 3, dots 4, prompts and goals 5, lessons and subtitles 6, answers 13, panels 14, papers and finds 15, black 30, titles 31, credits 32, menus 35.
- Interface words are for somebody who has never held a game before: what it does, not what it is called.

## Check it

`node tests/menus.mjs OUT desk phone upright small` takes pictures of every menu at 1280 x 720, 844 x 390, 390 x 844 and 360 x 640 and says what sticks out, lies under something or is too small for a finger.
`node tests/menus.mjs OUT keys pad thumb` starts the game, walks, pauses and changes settings with nothing but that. `node tests/ending.mjs OUT`: the last scene, the credits, the porch in the dark.

**Whoever publishes the page** declares that it brings its own interface (capability `ui: { claims: "all" }`) and may offer files (`downloads`): without the first the viewer's own buttons lie on ours on a phone.

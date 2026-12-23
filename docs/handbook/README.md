# Handbook

Read this first. It is the same for everybody who works on the game, whatever their area.

## 1. What we are making

**Goodnight, Marrow** is an original eight-episode 3D mystery that plays in a browser. Marrow, Michigan, October 1986.
`docs/PLAN.md` holds the story, the world rules and the cast. It is the authority: do not contradict it.
`docs/handbook/names.md` holds every name, date, price and number that more than one person needs. Look there before you invent one.

The game already plays from start to finish. The job now is to make it something you would send to a friend:

- **They get it in a minute.** Open the link, press one button, and something good has happened before the first minute is up.
- **They stay for hours.** Episodes grow from about ten minutes to twenty or thirty, because there is more worth doing, not because anything is padded.
- **The town is alive.** Main Street has people in it with names, opinions and troubles. Shops have doors that open.
- **It feels like 1986.** Bikes dropped on lawns, walkie-talkies, tapes wound with a pencil, arcade light on wet tarmac, a pie case, the TV signing off for the night.
- **It rewards the curious.** Something to find in every scene, and a joke or a shiver behind it.
- **It is about something.** People who were left behind, and people who left a light on.

## 2. It is original, and stays original

People will say it reminds them of the great 1980s small-town mysteries. That has to come from the era, the mood and the
storytelling, never from borrowed material. This is a hard rule. It covers easter eggs, background jokes, file names and comments too.

**Never use**, renamed, "with a twist", or as a wink:

- characters, creatures, places, logos, lettering, props, costumes, quotes, scenes, music or plot turns from any film, TV series,
  game, comic, book, toy line or song. That includes every famous show in this genre, and any nod to one.
- real brands, bands, songs, lyrics, films, games, celebrities or teams. Invent them. ("Detroit" is fine. A real ball club is not.)

**Keep well away from** the images other people's stories already own: talking through strings of fairy lights or letters painted
on a wall; a shaven-headed or numbered child with powers, nosebleeds, moving things by mind; frozen waffles; a monster whose head
opens like a flower; the town again but covered in vines and drifting ash; a tank to float in; a stick fort in the woods;
naming the monster after something in a fantasy board game; a trap built round a junkyard bus; a shopping mall with a secret under it;
clocks that mark victims; glowing red outlined serif titles that slide together; a pulsing synthesiser arpeggio as the main theme.

**Use instead** what belongs to nobody, and to us: the drowned town, the bell, the count, the moths, the hour that happens twice; and the
real texture of Michigan's Upper Peninsula in 1986: pasties, saunas, Finnish surnames, an iron-ore dock, deer season, smelt runs, the Veterans' Hall fish
fry, polka hour, school closings read out on the radio, CB handles, the swap shop phone-in, paper rounds, latchkeys, moon boots, corduroy,
mixtapes, test cards, tracking lines, coupons, hand-drawn maps, a cassette inlay in your best handwriting.

If somebody could point at a thing and name the film it came from, take it out.

## 3. How to work here

**Your copy.** You work in your own checkout (a git worktree) on your own branch. Never touch another checkout, never push, never change
branches, never rewrite history. Commit as you go, with short plain messages that say what changed. End each commit message with these two lines:

```
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_017xsnYfoEKMLHDo4VtKPLRt
```

**Your files.** Each brief lists the files you own. Change other files only where the brief says so, and then with the smallest edit that
works: somebody else is changing them too. Prefer a new file to a bigger old one. If you need something from another area, build against the
agreed interface, or report it. Do not quietly do another person's job.

**Before you say it is done**

```bash
npx prettier --write <the files you changed>
npm run build                          # type-check and build; takes a few seconds
node tests/playthrough.mjs 1,2         # the episodes you touched; all eight if you touched anything shared
```

Then look at it with your own eyes: take pictures, open them, and judge them the way a stranger would. "It runs" is not "it is good".

**Looking at things.** Every script serves `dist/index.html` from its own checkout, so build first. Put pictures in your scratch folder, never in the repository.

|                                                                        |                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node tests/playthrough.mjs 2,3`                                       | The automated player finishes those episodes. `SC=2` starts at a scene, `CAMS=1` lists blocked camera shots.                                                                                                           |
| `node tests/sheet.mjs OUT name "3.1@*15"`                              | Contact sheet of real play, one picture every 15 seconds. `"3.1@20,45"` for exact moments. `Q=high` for full quality, `W=960` for bigger.                                                                              |
| `node tests/shots.mjs OUT a "lab=town:dusk&at=20,2,-12&look=60,3,-12"` | A still of any level from any spot. `&cast=june,x,z,yaw` adds people. `SHEET=all` joins several. **More pictures of the same level are nearly free: leave out `lab=`** (`b "at=...&look=..."`). Always do it that way. |
| `node tests/shots.mjs OUT a "view=cast&who=june,f12&cy=1.3&cd=4"`      | People up close. `f12` is townsperson 12. `&beast=1` shows the creatures.                                                                                                                                              |
| `node tests/perf.mjs "6.0@60"`                                         | Draw calls, triangles, script time.                                                                                                                                                                                    |
| `node tests/sound.mjs`                                                 | Every sound, measured: silent, distorted, too loud?                                                                                                                                                                    |
| `node tests/menus.mjs OUT desk` / `phone`                              | Menus as a person would use them. `node tests/glass.mjs`: the same and more in minutes, without a browser and without a turn.                                                                                          |
| `node tests/ending.mjs OUT`                                            | Finale, credits, back to the title.                                                                                                                                                                                    |

**Share the machine.** Four cores draw everything in software, for everybody. The scripts queue for one of a few slots by themselves; let them.
Take the pictures you need, small (`W=640`), a handful at a time. Never start your own browser outside `tests/lib.mjs`, never leave a server
running, never use `pkill`: stop only what you started. A test that fails only because the machine was busy gets run again before you believe it.

**Nothing from outside.** No downloaded assets, no network requests in the game, no new packages. Everything is made in code. The whole game is one HTML file.

## 4. Conventions

- Metres. Y is up. At yaw 0 a character faces **+Z** and their left is **+X**. In town the lake is towards +Z and the hill towards −Z.
- Colours are CSS strings. `mat(kind, opts)` caches by options: give custom ones a `key`.
- Randomness that shapes the world goes through `rng(seed)`, so a level is the same every time.
- Everything timed goes through the director (`s.wait`, `s.hook`, `s.until`), never `setTimeout`, so scenes can be paused, skipped, failed and restarted.
- The automated player must be able to finish whatever you add: go through `s.go`, `s.use`, `s.all`, `s.mini`, or set `s.want` yourself.
  Optional things must never block it.
- Saved data lives under `porchlight.*` in `localStorage`. Old saves must keep working.
- Never let the player get stuck, lose progress, or need something they walked past.

## 5. Budgets

|              |                                                                                 |
| ------------ | ------------------------------------------------------------------------------- |
| Frame        | 60 a second on a five-year-old laptop at medium, 30 on a mid-range phone at low |
| Draw calls   | under 350 in the busiest view at high, shadows included                         |
| Triangles    | under 700 thousand at high, under 250 thousand at low                           |
| Script       | under 4 ms a frame                                                              |
| Level change | under two seconds on an ordinary laptop, behind a fade                          |
| File         | under 4 MB in total                                                             |

Merge what never moves. Instance what repeats. Give anything indoors its own group so it can be switched off when nobody is near.

## 6. How it should read

- People talk like people: short, funny, evasive, kind. Children are never cute on purpose. Adults are never stupid.
- Say the thing sideways. Let a pause do it. No speeches, no explaining the theme, no quips after something sad.
- `*word*` marks stress. No line over about 90 characters. Nobody says anything the player has just read or seen.
- Interface words are plain and short, in sentence case. A goal says what to do next, in under seven words.
- Everybody in Marrow has a job, a worry and something they will not say.

## 7. How it should look and sound

- Handmade-miniature realism: puppet proportions, honest materials, filmic light, one clear thing to look at in every frame.
- Two palettes. Above: amber, violet, sodium. Below: teal, silt, and one warm light that wants you.
- Dark is for shape, never for hiding. The player must always see where they can walk and what matters.
- The score is built from Wren's five bell notes. Tape wobble and felt above, choir pads and sub below. Synthesisers colour it; they never carry it.
- Warm light without moths is a lie. Do not put moths on the wrong lamp, or forget them on a real one.

## 8. More

One file per area in this folder explains how that part of the game works and how to add to it.

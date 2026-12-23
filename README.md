# Goodnight, Marrow

**An original eight-episode 3D mystery for the browser.** Marrow, Michigan, October 1986. A boy follows a porch light down
a road that runs into the lake, and the same night a girl in a soaked 1951 coat knocks at his family's front door.

You don't choose who to be. The story hands you whoever is standing in the worst place at the worst time: seven people,
eight episodes, thirty-seven scenes, and one very small dog.

This is an original game. The town, the people, the creature, the story, the music and every model and texture were made
for it. It uses no characters, footage, logos or music from any film or television series.

## Play it

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints. To make the single-file version (`dist/index.html`, no server or internet needed):

```bash
npm run build
```

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move, look | WASD, mouse | Sticks | Left thumb, right thumb |
| Use, hold | E or click | A | Tap |
| Run | Shift | Right bumper or trigger | Push further |
| Crouch | C | B | Duck |
| Torch | F | Y | Light |
| Ring the bell | R | X | Bell |
| Lost? Send a moth | Q | Left bumper | Moth |

Settings has a story mode in which the creature can't catch you, larger subtitles, reduced flashing, camera shake off, and
every episode unlocked.

## How it's laid out

| | |
|---|---|
| `docs/PLAN.md` | The season: world rules, cast, every episode, systems, look and sound, roadmap |
| `docs/plan/index.html` | The same plan as an illustrated page with screen mock-ups. Open it in a browser. Full spoilers |
| `src/story/` | The eight episodes, the director that stages them, and the hands-on moments (radio, wiring, winch, bell...) |
| `src/actors/` | Who everybody is (`cast.ts`), how they are built and move, the Lamplighter, the dog, the truck |
| `src/levels/` | The shore, both towns, the house, the radio station, the archive, the dam |
| `src/core/` | Engine: rendering, lighting, collision, camera, input, sound and score |
| `src/gfx/`, `src/kit/` | Materials, water, sky, plants, buildings, furniture, cars |
| `src/ui/` | Subtitles, menus, notes, title cards |

There are no asset files. Everything is generated in code when the game starts.

## Checks

Each of these drives the real game in a headless browser.

| | |
|---|---|
| `npm test` | An automated player finishes all eight episodes |
| `node tests/menus.mjs out desk` | Title, settings, pause, episode select (also `phone`) |
| `node tests/ending.mjs out` | The last scene, credits, the shot after them, back to the title |
| `node tests/sound.mjs` | Measures every sound for silence, distortion and balance |
| `node tests/sheet.mjs out name "8.5@30,60"` | A contact sheet of any scene at given seconds |
| `node tests/plan-shots.mjs out` | Retakes the pictures on the illustrated plan page |

All but `npm test` need `npm run dev` running.

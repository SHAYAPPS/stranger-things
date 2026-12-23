# Parts of the bigger version

On 23 December 2026 the work on a bigger version of Goodnight, Marrow was stopped part of the way through. What had been built by then is kept here, one branch per part. None of it is in the playable game yet.

All branch names start with `claude/parts/`.

| Branch                 | What is in it                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `shared-base`          | What every part starts from: the shared systems, the handbook, and `docs/SEASON.md`, the plan of the longer season        |
| `joined-so-far`        | Graphics, people, sound, music, gameplay and danger, merged into one. It type-checks and builds. Nobody has played it yet |
| `graphics`             | Light, weather, materials, the look of film                                                                               |
| `people`               | Bodies, faces, hair and clothes                                                                                           |
| `sound`                | Effects, voices, and how loud everything is                                                                               |
| `music`                | The score and the tapes                                                                                                   |
| `gameplay`             | Controls, bicycles, conversations that take turns, small things to do                                                     |
| `danger`               | Hiding and chases in short steps, with a way out for whoever is caught often                                              |
| `interface`            | Menus, prompts, lessons, settings, touch                                                                                  |
| `titles`               | Opening titles, episode cards, "Next time", credits                                                                       |
| `shoebox`              | June's shoebox: tapes, camera, what she has collected                                                                     |
| `street`               | The town outside, and Lantern Night                                                                                       |
| `house`                | The Makis' house                                                                                                          |
| `works`                | The station, the archive and the dam                                                                                      |
| `loft`                 | The friends' loft                                                                                                         |
| `rooms`                | The school and the History Room                                                                                           |
| `homes`                | Other people's homes, and the bowling lanes                                                                               |
| `screens`              | The cinema and the drive-in                                                                                               |
| `shops-a`, `shops-b`   | The shops on Main Street                                                                                                  |
| `arcade`               | The machines in the arcade, and their games                                                                               |
| `below`                | The drowned town and the shore                                                                                            |
| `townlife`             | What people in town do all day                                                                                            |
| `folk-a`, `folk-b`     | The neighbors and their stories                                                                                           |
| `secrets`              | Things to find                                                                                                            |
| `hands-1` to `hands-4` | Hands-on games                                                                                                            |
| `performance`          | Speed: the number of lights, steps of quality, what is built when                                                         |

## State

- 27 of the 29 parts type-check. `titles` and `performance` have one error each, both in their last commit.
- Eleven parts end with a commit called "Unfinished: ...". It holds what lay open at the moment of the stop. The commit before it is the last one its builder made.
- No part has been tried by anybody but its builder, and many are not connected to the eight episodes yet.

## Putting them together

Start from `joined-so-far` and go on in this order: interface, titles, shoebox, street, house, works, loft, rooms, homes, screens, shops-a, shops-b, arcade, below, townlife, folk-a, folk-b, secrets, hands-1 to hands-4, performance. Merge the six joined parts once more first: some have a commit that came later.

A rehearsal showed conflicts in about two dozen files, most of them in `src/story/director.ts`, `src/actors/street.ts`, `src/story/kit.ts`, `src/ui/ui.ts` and `src/gfx/materials.ts`. In `src/ui/ui.ts` and `src/ui/style.css` the version of `interface` is mostly the one to keep.

Then connect the new places, people and games to the episodes, play the whole season, and look once more through every visible text for the rules in `docs/handbook/README.md`.

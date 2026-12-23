# Townsfolk: who is in the street and how they get there

Everybody who is not one of the nine you play: neighbours, a crowd, somebody walking by, a guard. How they are made, dressed, moved and made to talk.
The director's verbs are in `story.md`; this file is about the people.
**Neighbours with a name, a place and something to say** go through `src/play/folk.ts` (`neighbours`, `populate`, `talker`), one file per person in `src/play/folk/`: see `systems.md`. What follows is what lies underneath.

| File | What it holds |
|---|---|
| `src/actors/cast.ts` | `CAST` (13 main people), `LOCALS` (Posy, Mrs. Dunn, Mr. Koski), `folk(seed)` (anybody else), `VOICE` (name, colour, pitch), cloth painters |
| `src/actors/character.ts` | `Look`, every field a person can have, and `buildCharacter(look)`: one skeleton, 6 to 10 skinned meshes |
| `src/actors/actor.ts` | class `Actor`: place, walk, follow, face, look, hold; the things hands can hold |
| `src/actors/anim.ts` | class `Anim` (`a.an`): poses, arms, gestures, faces, all worked out in code and blended |
| `src/story/kit.ts`, `stealth.ts` | `crowd`, `chat`, `tag`, `sit`, `stand`, `twin`, `near`, `when`; `patrol`, `Watcher` |
| `src/levels/oldtown.ts` | `still(…)`: one baked person. `crowd` is built on it |
| `src/levels/town.ts` | the street: marks, shops, benches, stalls. It places no people; the scenes in `src/story/` do |

## Two kinds of people

| | Live | Baked |
|---|---|---|
| Made by | `s.actor(id, at, yaw?, look?)` | `crowd(s, [[x, z, yaw, seed, gesture?], …])` or `still(w, x, z, yaw, seed, era, look?, pose?)` |
| Can | walk, talk, look, gesture, hold things | nothing: the pose is frozen into plain meshes. `crowd` turns and rocks each whole body a little |
| In your way | no: the player walks straight through | yes: a 0.26 m cylinder. The camera ignores it |
| Meshes, triangles | 6 to 10; `folk(i, 86, 0.5)` 18 to 23 thousand, `LOCALS` 20 to 31, `CAST` 35 to 45 | 6 to 10; 15 to 20 thousand (detail 0.42) |
| Script | 0.01 to 0.03 ms a frame each | none each; one small loop for the crowd |

Shadows draw most of those meshes a second time. Building one takes about 20 ms on the test machine. Lantern Night (6.0) has 11 live and 16 baked people: seen along the street at
high they are 386 of 1,219 draw calls and 1.12 of 1.62 million triangles.

## Dressing somebody

`folk(seed, era = 86, lod = 0.62): Look` invents a person: the same seed is always the same person. In 86 one in six is a child of 7 to 13. Eras below 80 and
below 65 have their own colours, and before 65 every woman wears a skirt; the drowned town uses them. `twin('guard', 44)` is a second one in the same clothes with another face (`CAST` ids only).

Somebody with a name starts as a stranger and says what is different. Put the look in `LOCALS` and the voice in `VOICE`:

```ts
dunn: {
  ...folk(5011),
  name: 'Mrs. Dunn', age: 34, h: 1.66, lod: 0.7, skin: '#c98f68', fem: 0.8, belly: 0, build: 1, seed: 5011,
  hair: { s: 'pony', c: '#2a1e18' },
  beard: undefined, stache: undefined, glasses: undefined, hat: undefined, // whatever the stranger had stays unless you say so
} as any,
// VOICE: subtitle name, subtitle colour, pitch (0.6 is Ray, 1 is Mom, 1.72 is Posy), and who that is, for the first two times
dunn: { n: 'Mrs. Dunn', c: '#c9b8a0', p: 1.08, who: 'from next door' },
```

| Field | Meaning |
|---|---|
| `h`, `age`, `hk` | metres. Under 14: a child's legs, neck and head size. `hk` overrides the head (share of the height) |
| `build`, `belly`, `fem`, `sh`, `hip` | width 0.9 to 1.22; 0 to 0.05; 0 to 1; shoulders and hips around 1 |
| `hair.s` | wave bob bobr mop afro braids big short crop side bald bun pony none; `c`, `c2` colours, `n` how much |
| `hat.s` | beanie cap patrol. (`sou` is in the type, nothing is built for it) |
| `top`, `jacket` | `p` painter for the body, `sp` for sleeves, `fit` 0 tight to 1 loose, `hem` where it ends: 1 is the neck, 0 the crotch, -0.42 the knees. `jacket.open` in radians each side |
| `top.collar`, `jacket.collar` | crew shirt roll none; fur flat hood stand none. (`v` and `lapel` are in the type, nothing is built for them) |
| `skirt`, `pants`, `shoes` | `skirt.len` share of the height. With a skirt, `pants` are the stockings. `shoes.t` sneaker shoe boot |
| extras | `glasses scarf pack badge tie whistle gloves ribbon phones` |
| `lod` | 1 is full detail. Below 0.9 the clothes are painted at 358 × 717 instead of 1024 × 2048. 0.12 is still 11,000 triangles: only cloth, skin and hair get simpler |

A painter is `(g, w, h, r) => void` on a 2D canvas: body 1024 × 512, sleeve 512 × 256, leg 512 × 512. Ready ones: `plain stripes denim plaid knit jersey jerseySl shirt workJacket`.
On a top the middle of the canvas is the chest. On a jacket it is the **spine**, and the front edges are left and right.

## Putting them in the street and moving them

```ts
const fern = s.actor('fern', [-30, -8.3], PI);                              // an id in CAST or LOCALS
const a = s.actor('st' + i, [x, z], PI / 2, folk(i, 86, 0.5));              // or any id you like, with a look
crowd(s, [[-41, -13.0, PI, 11, 'point'], [-43.3, -13.1, PI - 0.3, 12]]);    // baked; the gesture is held for good

s.bg((async () => {                                                         // up and down all evening (strollers, ep6.ts)
  let k: number = d;
  for (;;) {
    await a.walk(V(x + k * 16, 0.03, z + (i % 3) - 1), 1.05);
    if (s.dead || !a.root.parent) return;
    await s.wait(1.5 + (i % 4));
    k = k === d ? 0 : d;
  }
})());
patrol(s, g1, [s.pt([-47.6, 19.8]), s.pt([-47.6, 12.2])], { v: 0.95, wait: 2.6 }); // to and fro between points
tag(wren, june, 1.2, 0.5);        // follow at 1.2 m, a little to one side. wren.follow = null stops it
sit(s, ada, 'chairC');  stand(ada);
a.face(vic).lookAt(vic);          // body; head and eyes. lookAt(null) lets go
a.expr('scared');  a.do('wave');  a.remove();
```

`walk(to, speed, nav)` finds a way over the collision map to one point, or follows a list of points as given. 1.05 is a stroll, 1.4 the default, 4 a run. The promise
resolves on arrival, and also when another `walk`, a `put` or `remove` replaces it. Somebody blocked for 1.2 s jumps to the next corner of their path.
Standing still they shift their weight, breathe and blink. That is all they do by themselves: there are no poses for sweeping, reading, eating or leaning.

## Making them talk

`s.say(id, text, opts)` looks the voice up by `id` and moves the arms and mouth of the actor with that id, if there is one. During a cut the voice has no place; otherwise
it comes from the speaker's head. Nobody has to be there at all: `{ radio: true, name: 'Mr. Koski, on line two' }`.

A conversation is a cut that the player starts. This is all of it (ep6.ts):

```ts
const talk = async (a: Actor, f: () => Promise<void>) =>
  s.cut(async () => {
    a.face(vic); vic.face(a); vic.lookAt(a); a.lookAt(vic);
    await s.wait(0.25);
    await f();
    a.lookAt(null); vic.lookAt(null);
  });
await s.all([
  { at: [-41.2, -13.9], label: 'Interview Mr. Koski', r: 2, h: 1.1, f: () =>
      talk(kos, async () => {
        s.close(kos, { ang: 0.35, d: 1.1, dur: 22, push: 0.3 });
        await Vi("Mr. Koski. You're on the air. What's Lantern Night about?", { to: kos });
        await s.say('koski', 'I was born down there, you know. Second house past the church.', { e: 'neutral' });
      }) },
], (n) => (n === 2 ? 'Ask Main Street about its lights' : 'Ask somebody else'));
```

Everything in `s.all` and `s.use` has to be done before the scene goes on. For something the player may ignore, use the world directly: `w.use('id', V(x, 1.4, z), 'Label', () => { … }, { r: 1.75 })`,
and `w.unuse('id')` when it is over. The function is not waited for: start anything longer with `s.bg(…)`. Give it `obj: a.B.bones.head` and the prompt stays with a person who moves.
Lines while the player walks: `chat(s, [['toby', 'It sounds like a robot with a cold.'], ['june', 'It sounds like October.']])`.

Whom the player has met and helped is saved: `met`, `fav`, `advance` in `src/play/state.ts` (see `systems.md`). `store` in `core/engine.ts` keeps things under `porchlight.<key>`.

## Who is where today

| Scene | People you never play |
|---|---|
| 1.2, 3.1, 3.2 town | nobody |
| 2.0 shore | Gil; Vale |
| 2.2 town, 5.0 dam | `guard` and `guard2`, on `patrol` with a `Watcher` |
| 4.2, 8.3, 8.4 Old Marrow | Stills: `still`, eras 51 to 80 (`town35` in ep8.ts); Linnea |
| 5.1 to 5.3, 7.2, 8.0, 8.3, 8.4 | Vale |
| 6.0 Lantern Night | Fern at the pasties, Koski by the hardware store, the Dunns at the lanterns, three strollers (`folk` 51 53 57), 16 baked. The mayor is a voice |
| 6.1 | Posy; four who run past and are removed (`folk` 60 61 63 64) |
| 7.1 (1951) | two on the truck (`folk(71, 51, 0.5)` and 72), `navy` in the look `YOUNG`, Elias in the look `ELIAS` (both in ep7.ts) |
| 8.2 | Posy, Koski, Fern and Gil ring in: `LINES` in ep8.ts. Nobody is built for them |

Main Street runs along x at z = -12, from -66 to 84. Pavements, 0.14 m up: z -20.2 to -16.8 (hill side) and -7.2 to -3.8 (lake side). The shop fronts are at z = -20.2 and -3.8; `S(x, side, { name })` in
`town.ts` gives each its x. Benches at x -47, -7, 29, 51, z = -18.6. Lantern Night stalls: cider -42, pasties -30, ring toss -14, donuts 2, paper lanterns 16; `stage` 60.

## Traps

- The same `CAST` or `LOCALS` id twice is one body: the second `s.actor('fern', …)` moves the first. With a look of your own you get a new body, built from scratch every time.
- `VOICE` has no entry: the line shows without a name. `LOCALS` or `CAST` has none and you gave no look: the scene stops with "no cast member".
- A line cuts off the one before it, whoever is speaking, also from `chat` and `bark`.
- `crowd` and `still` give back groups. To take one away: `g.visible = false; g.userData.col.off = true`, or the cylinder stays and people walk into nothing.
- `s.level()` throws everybody away, and a failed `s.attempt` usually builds the level again. A loop of your own must check `s.dead` and `a.root.parent`, as above.
- Bodies made with a look of your own, and the clothes of baked people, are not freed when the level goes: each new visit to 6.0 leaves 25 more geometries and 17 more textures behind.
  `CAST` and `LOCALS` ids are built once and used again.
- After a cut, `put()` people where play needs them: a skipped cut skips the time, not the code.
- A prompt nearer than a story prompt takes the key press, and any prompt in reach hides "Hide". Keep people you can talk to a few metres from both.
- The detail of a person does not follow the quality setting. Live people are drawn even when off screen (`frustumCulled = false`) and updated every frame however far away.

## Looking at them

```bash
node tests/shots.mjs OUT a "view=cast&who=f11,f12,fern&cy=1.3&cd=4"                      # f12 is folk(12). LOCALS do not work here
node tests/shots.mjs OUT a "view=cast&who=f12&pose=gesture:wave;expr:happy"              # any field of Anim
node tests/shots.mjs OUT a "lab=town:dusk&at=-40,1.7,-9&look=-41,1.2,-14&cast=koski,-41.2,-15.9,0"   # id,x,z,yaw,mode,y; CAST and LOCALS
node tests/sheet.mjs OUT fest "6.0@30,60,105,130"                                        # in play
node tests/perf.mjs "6.0@128"                                                            # what they cost
```

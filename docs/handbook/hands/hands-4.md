# Things to do with the hands, 8 to 13

Seven games, each a thing that hands really did: `StoveClock`, `Knot`, `Tug`, `LongWinch`, `Telephone`, `NameTag`, `Scales`. All in `src/play/mini/`.
They lie over the 3D view, which goes on behind them. A scene opens one and gets back what the player did:

```ts
const r = await s.mini(new Knot({ who: 'ada', onSpill: () => s.bg(s.say('ada', 'Again. Slower.')) }));
await s.say('ada', r.spills ? "It'll hold. Second one always does." : "Who taught you that? Me? Good for me.");
```

- Every option may be left out. Without any you get the scene that the season asks for.
- `onX` options are called while the game goes on. Say lines with `s.bg(s.say(...))`: nothing waits for them, except `onLetter` in `Scales`.
- Nobody can lose. Doing it badly takes longer, and the answer says so. Let somebody remark on it when it was done well.
- Mouse (free or locked), keys, gamepad and a thumb all work. There is a second layout for an upright phone, and the phone may be turned in the middle of it. You need not do anything for that.
- Two settings count in here too, and you need not do anything for them either: "one press instead of holding" (`settings.press`: a press on the rope, the knob or the dial lasts until the next one) and
  small knocks in the hand (`settings.buzz`).
- The test player finishes every one of them, in a few seconds.
- `who` is whose hands: a name (`ray ada gil june toby dez vic wren vale marcus fern`) or a look of your own (`HandLook` in `workbench.ts`).

Try them: `?try=stoveclock`, `knot`, `tug`, `longwinch`, `telephone`, `nametag`, `scales`. `&pace=1` makes the test player as slow as a person.
`longwinch`: `&secs=60`, `&quiet=1` (nobody speaks). `tug`: `&place=below`. `telephone`: `&kind=booth|desk|wall`, `&n=0136` (what the test player dials), `&day=sat`, `&who=toby`,
`&ring=1`, `&dimes=3`, `&flap=1`, `&note=1`, `&kind=booth&place=main` (the box on Main Street; without it the one on the promenade), or `&shop=heron`: whatever hangs in that shop, as soon as the shop has an inside (a mark `heron.a`, `heron.till` or `heron.in`).

## The stove clock: `stoveclock.ts`, for `hour-nobody-counts`

`await s.mini(new StoveClock())`. About ten seconds.

The enamel back of a stove, close up. A round electric clock with a red second hand, a strip of tape in Linnea's writing ("5 min fast. On purpose."), a scrap of Saturday's Marrow Current, and a
hand on the knob. Push it in and turn: the minute hand drags the hour hand back, the light in the kitchen goes with it, and at the end nothing in the room moves for a moment. Then it ticks.

| Option | |
|---|---|
| `from: [22, 9]`, `by: -60` | what it says, and how many minutes to turn it |
| `who` | default: Ray's bare hand |
| `note`, `news: [head, line, text]` | the tape and the newspaper. Left out, it is the notice about the clocks from `front('sat')` in `kit/current.ts` |
| `still: 1.7` | how long the world stands still, in seconds |
| `onPush()`, `onTurn(k)` | the knob goes in; every step of the way, 0 to 1 |
| `onForward()` | it is going the wrong way (once) |
| `onStill()`, `onTick()` | nothing moves; it goes on |

Gives back `{ way, secs, past }`. `way` is `'back'`, or `'round'` for somebody who went forward, the long way round, which comes to the same. `past` is how many minutes too far.

## The knot: `knot.ts`, for `thirty-yards`

`await s.mini(new Knot())`. Fifteen to thirty seconds.

A canvas coat, a belt with a steel ring, and a rope that hangs down over it. Beside it, five little drawings on lined paper: a hole in the ice, up comes a fish, round the shanty, back down, pull.
The end of the rope with the red tape follows the finger through the same five things. Pull too early (R, or E while you steer with the keys) and it falls apart. When it is tight, somebody thirty yards away pulls back once.

`words` (five), `pulls: 3`, `answer: true`, `coat` (a colour), `onStep(i)` (0 the hole, 1 through the ring, 2 up, 3 round, 4 down), `onSpill(n)`, `onPull(i)`, `onTight()`.
Gives back `{ secs, spills, neat }`; `neat` is 0 to 1.

## The signals: `tug.ts`, for `thirty-yards` and below

`await s.mini(new Tug({ rounds: [{ send: 1 }, { feel: 3 }, { any: true }] }))`. About five seconds a round.

Two hands on a rope that goes off into the dark, and a page from Ada's notebook: 1 stop, 2 more rope, 3 home. A tap is a pull; a short pause ends the message. What comes back is felt first and seen
second: the hands jerk, the picture shakes, a phone buzzes. Four has never meant anything. Send four or more and a fish gets drawn beside it.

| Option | |
|---|---|
| `rounds` | `{ send: n }`, `{ feel: n }` (they pull, give the same back) or `{ any: true }` (whatever you like, or nothing). `start()` in a round is the moment to explain it |
| `place` | `'shore'`, or `'below'`: slow, green and quiet |
| `code` | what is written beside 1, 2 and 3 |
| `fish: true` | the fish is on the page already |
| `onRound(i)`, `onSent(n, right)`, `onWrong(n, want)`, `onFeel(n)`, `onFish()` | |

Gives back `{ secs, sent, wrong, fish }`; `sent` is everything that went out, in order.

## The long winch: `longwinch.ts`, for `on-the-rope`

`await longWinch(s, { on: {...} })` is the whole scene with lines for everything that happens. Each `on` you give takes the place of one of them; `quiet: true` leaves them all out.
`await s.mini(new LongWinch({...}))` is the winch alone. Three minutes; `secs` changes that.

The back of Ray's truck, a boom, a yellow drum, six hundred feet of rope with marks in chalk, two gloves. Hold to wind while the rope is slack or walks. When it goes hard, let it: wind against it and a
tooth jumps. One pull is stop, two is "Give rope", three is home. Something that does not know the code pulls four. Just before halfway it goes quiet, and when he takes the slack out it is Linnea on the rope.
From then on the prompt says "Let go", large and friendly, until the end. He does let go when he is asked to: the drum runs, ten feet, twenty, and he catches it. The third time his hands will not open. Near the end
other hands come onto the rope. When everybody is out of the water the same prompt is still there, and now it is right.

| Option | |
|---|---|
| `len: 600`, `secs: 175`, `hard: 1` | feet of rope, how long for somebody who does it well, 0.6 gentle to 1.4 a fight. In story mode it is gentle unless you say otherwise |
| `give`, `letGo`, `code` | the words on the prompts and on the tape |
| `helpers: ['gil', 'vic', 'dez', 'toby']` | who comes, in order |
| `voiceAt: 0.5`, `handsAt: 0.79` | how far in the voice starts, and the others come |
| `release: false` | ends when the rope is in, without the last "Let go" |
| `at: [[0.3, f]]` | anything else, at a point of the way |

`on`: `tug(n, it)` (`it`: this was not them), `snag`, `free`, `gave`, `hush`, `voice(i)`, `haul(i)`, `let(i)`, `caught(i)`, `slip(i)`, `mark(feet)`, `hands(i)`, `home`, `end(how)`.
Gives back `{ secs, lets, slips, end }`; `end` is `'opened'`, or `'held'` if his hands had to come open by themselves.

## The locker: `nametag.ts`, for Marcus's locker in `forty-lanterns` or `key-card`

`await s.mini(new NameTag())`. Twenty to forty seconds for somebody who knows the date.

A green steel door with M. WHITLOCK on it, a black dial, a dent, and a scrap of paper: "Mom's birthday", and three blanks for month, day and year. Turn the dial, right, left, right, and each number is written into its blank.
Nothing says what the date is. It was on the wall at home (10-9-46, `MOMS_DAY`); somebody who has not seen it can go and look. Lift the handle: wrong, and the row is crossed out; right, and it sticks. Thump it,
the way his father did. Inside: a hard hat, a drawing, a thermos, the card, and a present with a tag that says "Marcus and", and a gap.

| Option | |
|---|---|
| `code: [10, 9, 46]` | three numbers from 0 to 59 |
| `name`, `beside: [a, b]`, `note` | the doors and the paper; `note: ''` for none |
| `gift: { to, from, name }` | the present, and what gets written on it. `null` for none |
| `card: [a, b]` | the first lines on the card |
| `onNumber(i, right)`, `onWrong(n)`, `onJam()`, `onThump(i)`, `onOpen()`, `onSign()`, `onCard()` | `onThump`: it can be heard all over the building |

Gives back `{ tries, secs, signed }`. `tries` counts the wrong ones. `signed` is whether he put his name in the gap.

## The scales: `scales.ts`, for `twenty-two-cents`

`await s.mini(new Scales())`. Thirty-five letters in about a minute; it gets faster by itself.

A desk: a brass letter scale, a roll of twenty-two-cent stamps, a heap of letters from 1951 on, and a dog's chin on the edge. Tear one off, lick it, thump it on. How straight it goes is up to you.
After a while the tongue is dry; then the dog helps. One letter is so thick that it wants two stamps. The chief pays for each one, runs out of change, and goes on paying with whatever is in her pockets.

| Option | |
|---|---|
| `count: 35`, `from: 1951`, `to: ['Ada', 'the new house']` | |
| `who`, `payer` | Toby's hand, Ada's hand |
| `dog: false` | there is no dog; somebody puts a wet sponge on the desk |
| `heavy: 9` | which one is thick, counted from 0. -1 for none |
| `onLetter(i, year)` | she takes it. **Give back a promise and the next letter waits for it**: this is where she opens one and reads |
| `onHeavy(i, year)`, `onDry()`, `onDog()`, `onPay(i, thing)`, `onShort()`, `onLast()` | `onShort`: she is out of change |

Gives back `{ secs, straight, crooked, dog, things }`; `dog` is how many he licked, `things` is what she paid with after the money.

## The telephone: `src/play/phone.ts`

```ts
const last = await phone(s);                        // whatever hangs in this level: pick up, dial, talk, hang up, dial again. Resolves when the player goes
await phone(s, { until: NOTEBOOK, stay: true });    // the call that matters: comes back when it is over
await phone(s, { ring: async (s, c) => c.say(['gil', 'Ray? You had better come down.'], ['me', 'Where?']), stay: true });   // it is ringing
```

A black one with a dial that has to come back round, a push-button one on a kitchen wall, and the box in the street that wants two dimes. Beside it a page of the town's book and a pad where the numbers you have tried are crossed out.
Seven numbers, or the last four; a one in front does no harm. Or a year, 1951 to 1986 (below). When somebody answers, the picture goes to whoever holds the receiver.

It knows which telephone it is from where the player stands: `PLACES` by level (`town shore house whitlock station archive school police dam lanes loft`), `SHOPS` by the zone of a shop on Main Street
(`heron peltier reel hall bakery hardware lanes vista`; any other gets one on the wall), `w.obj.phonemain` and `w.obj.phoneshore` in town (the nearer box), and `w.obj.phone` anywhere else: at the height
of a table it has a dial. Say `kind` when you know better.

| Option | |
|---|---|
| `bot` | the number the test player dials. Left out, it hangs up and goes |
| `until`, `stay` | come back after this call; nobody leaves before it |
| `ring` | it is ringing, and this is who it is |
| `here: { '0114': 'busy', '0152': async (s, c) => {...} }` | somebody else behind a number, `'busy'` or `'none'`, for this visit only |
| `note: { text, number }` | a slip of paper with a number on it, beside the telephone |
| `kind`, `own`, `col`, `tag` | `'desk'`, `'wall'` or `'booth'` (wants dimes), its own number, its colour, label tape on the one on the wall |
| `page`, `pencil: { '0129': 'Dad' }` | the page of the book and what is pencilled in. `page: []` for none |
| `dimes`, `flap: true` | dimes in the pocket (left out: enough), a dime left in the coin return |
| `day`, `time` | from the episode, unless you say otherwise |
| `onDial(n)`, `onCoins(left)`, `onFlap()` | |

It gives back the last number that was dialled: `'555-0136'`, `'1955'` for a year, `'0'` for the operator, `'1'` for long distance, `''` for none. `rang('0152')` is how often a number has been talked to.

### Putting somebody behind a number

```ts
import { listed } from '../play/phone';
listed('555-0152', async (s, c) => {
  if (c.n) return c.say(['fern', "You again. There's three left."]);     // c.n: how often this number has been talked to before
  await c.say(['fern', "Blue Heron. There's four left."], ['me', 'Four what?'], ['fern', "Honey. What do you think?"]);
  if ((await c.pick(['Save me one', 'Never mind'])) === 0) keep('pie-saved');
  await c.click();                                                       // she hangs up first. Leave it out and the player does
});
```

That is for good, and takes the place of whoever was there. `c` has `me` ('june'), `name` ('June Maki'), `day` ('mon' to 'sun', then 'week' for the Friday after), `time` ('ten past four'), `kind`,
`own` ('0190': which telephone he is standing at), `n`, `say`, `pick`, `wait` and `click`. Lines from the far end go through the receiver by themselves, and never move the mouth of somebody in the room. A new voice: a line in `MINE` in `exchange.ts`, or a person in `folk/`.
Then put the number on the page (`PAGE`), unless it is one that has to be found. Only 555-01 and two more. A third argument says how the line behaves, day by day:
`listed('1986', f, (c) => (c.day === 'week' ? 4 : 'busy'))`: rings before somebody picks up, `'busy'`, `'none'` for nobody at home, or `null` for the usual.

**Taken**: 0101 the time, 0102 the weather, 0105 Helmi Aho, 0106 Lempi Aho (each about the other), 0108 school, 0110 the mayor, 0114 and 911 the police, 0118 the drive-in, 0119 Second Reel, 0121 the Vista,
0125 the hardware store, 0129 Maki Towing (Ray's machine, in his own voice), 0133 The Marrow Current, **0136 the notebook**, 0140 the bowling alley, 0142 the Makis (their machine: Toby), 0144 the Whitlocks, 0147 Mr. Koski, 0149 Otto Brandt,
0151 the old exchange (scratched on the box in the street), 0152 Blue Heron, 0158 the Quarter Moon, 0162 requests at the station, 0163 the lady who gets calls for 0136, 0170 the clinic, 0177 roofs,
0178 Urho Rinne, 0180 Mrs. Ojala (Nancy's mother), 0183 the bakery, 0188 the dam, 0195 Dr. Vale's office (not on the page: a number to be found), 0196 Dial-a-Story. `0` and `411` are Bev, the operator; `1` and
nothing after it is long distance. 0190, 0191 and 0192 are the boxes themselves (Main Street, the shore, the back of the Blue Heron). 0164 is Mr. Peltier's son in Green Bay (`folk/peltier.ts`).

- 0136 (`NOTEBOOK`) rings and rings until Saturday; then it is Rosalind Tierney's sister. `until` lets it be answered on any day.
- On Sunday night (episode 8) many of them, the police and the dam too, only ring.
- Fern answers at the pay telephone in her own diner. She can see you.
- **A year is a number too**: 1951 to 1986, in every telephone. `listed('1955', async (s, c) => {...})` puts somebody there, and `here` and `rang('1955')` work as with any other. Until somebody is there it is Bev:
  "That isn't a number, hon. That's a year." 1986 is busy. That is you. The old exchange (0151) says to ask for the year from the third call on.
- Mrs. Ojala counts one person. Whoever has found her daughter's census form (`has('keep-1980')`) can tell her about it; that sets `recall.1980`.
- Dial-a-Story is ten sentences, one a call, and goes on where it stopped (`tel.story`, 0 to 10).
- **Any other number** gets somebody too: a man who is waiting for Karl, a small child with a dog, somebody up a ladder. They come in a fixed order, and a number stays the same person for the season.
  The first of them rings back once.

Flags it leaves (`flag('...')`): `tel.n` (talks per number), `tel.strangers`, `tel.glad` (1 he was glad of the company, 2 he has rung back), `tel.aho` (0 to 3: how far the two sisters have got through you), `aho.plain`,
`tel.pelto`, `tel.headline` ('Found', 'Supper', 'Pie': the word for Monday's paper), `tel.request` ('fast', 'sad', 'polka'), `tel.bev`, `tel.heron`, `tel.story`, `tel.place`, `recall.1980`, `tierney.name` and
`fav('tierney')` 2 (you know her sister's name).

`mini/telephone.ts` is the thing itself, without people: `new Telephone({ kind, line: (n) => 3 })`, where `line` says after how many rings somebody answers, or `'busy'`, or `'none'`.

## Making another one: `workbench.ts`

`Bench` is `Mini` with everything a pair of hands needs. Start from `stoveclock.ts`, the shortest.

```ts
export class Bellows extends Bench<{ secs: number }> {
  cls = 'dimmed';                                    // the room behind it goes dark. 'low': it stands on the bottom edge, see bleed()
  constructor() { super([1100, 620], [480, 720]); }  // the canvas on a wide screen, and on an upright phone (this.tall)
  begin() { this.back = this.paint(); this.air = this.drone([{ n: 'pink', f: 500, v: 0.3 }]); }   // what stays the same is painted once, with bake()
  play(dt: number) { if (this.tap) this.puff(); }    // the rules
  robot(dt: number) { this.tap = this.t % 0.5 < dt; }// the test player presses what a good player would press
  laid() { this.back = this.paint(); }               // the phone was turned: this.tall is the other way round now. Take the other layout, paint again
  draw(g: G) { put(g, this.back, 0, 0); }
}
```

- **Input**, the same for every device: `tap` (pressed now), `hold`, `other` (R or Q), `ax ay` (stick or arrows), `nx ny` (one step at a time, for choosing), `ptr` (this press was aimed at something: ask `on(x, y, w, h)` or `near(x, y, r)`),
  `cx cy`, `spin(x, y)` and `twirl()` (how far the pointer or the stick went round), `keys` (no pointer at the moment: show what is chosen), `woke` (this press only brought the keys back, do nothing dangerous).
  Is something held for longer than a moment? `this.long = true` in the constructor, and with "one press instead of holding" a press lasts until the next one. `this.latch = false` lets go for him.
- **Sound**: `snd((d, t) => A.osc(...))` for one touch, `clink`, `rustle`, `drone([...]).set(volume, pitch)` for what goes on. `buzz(ms)` shakes a phone or a gamepad.
- **Things**: `sheet` (paper, torn, ruled), `tape`, `brushed`, `boards`, `grain`, `screwHead`, `ropeAlong`, `ropeOver` (a rope that lies over itself), `Cord` (one that swings), `notch` (a stroke for a pull; they lean, so that two of them are not a number), `moth`, `Drops`, `Spring`.
- **Hands**: `grip` (round a rope or a handle), `pinch` (finger and thumb), `poke` (one finger), `fist`.
- **Words**: `cue(g, x, y, 'use', 'Pick up', size)` draws a prompt with the right key on it, none on a phone. Take letter sizes from `this.fs(16)`, which never gets below 13 real pixels.
  `wrap(g, words, x, y, width, line)` breaks lines and gives back where the last one stands; with `true` at the end it only measures, so that a paper can be as long as its text. `tape(..., { pad: 14 })` leaves room beside the words.
- Names that are taken in a game class: `out run tick help fin res fn loops px py pd` and `u fs spin twirl on near at scale rep was stick ox oy drones rnd tap ptr hold other ax ay nx ny keys woke warp long latch tall wide high fit flip laid`.

A picture of a game needs a page that is being drawn: a `Mini` paints in its own step, so a still taken with the clock stopped shows the room without it.

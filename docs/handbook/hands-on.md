# Hands on

A patient player needs 72 minutes for the season as it is today. For 46 of them they watch. This page says, scene by scene, what moves out of a cut and into
somebody's hands, and with what: 21 minutes in all. Not a word of the talk is lost by it. It is said while something is being done.

The numbers come from `node tests/players.mjs 1,2,3 person` on December 23: how long the scene takes, how much of it is watched, when the first key comes.
Run it again when a scene is finished (`SC=1 ONE=1 node tests/players.mjs 3 person` for one scene). The limits: first key within 15 seconds in episodes 1 and 2,
within 25 later; never more than 30 without one, outside the set pieces; half of every scene in the player's hands. "Next" is not a key.

## Eight ways to get a talk out of a cut

1. **One press, one line.** Things done one after the other, and each brings its sentence. Best for lists, and for people who do not say what they mean.
   `await s.all([{ at: [2, 0.8, 1], label: 'Lay a plate', f: () => s.say('ray', '...') }, ...], (n) => 'Lay the table')`. In a panel the same thing is a callback: `new Toll({ need: 3, onPull: (n) => s.bark('wren', L[n]) })`.
2. **Walk it.** `const t = chat(s, [...]); await s.go('Follow the prints', 'shore', 3); await s.talkDone(20)`. Seconds of talk times meters a second is the length of the way: 3.4 outdoors, 2.3 indoors and
   with `s.stroll`, 1.1 crouching. Thirty seconds of talk are a hundred meters of street or two rooms and a staircase. Whoever talks walks along (`tag(dez, june)`), or is on the radio, or calls from a porch (`call`).
3. **Sit down with them.** `const up = seat(s, 'chair2', { look: dez })`: the feet stay, the eyes are free, and `s.use`, `s.side` and `s.all` work from the chair with `r: 2.2`. The talk is a `chat`. A dozen of today's cuts are people at a table.
4. **Carry it.** `await carry(s, 'box', { to: 'table', label: 'Put it down', care: true })`: both hands are full, so walking and listening is all there is to do. `take` picks it up first.
5. **Hand it over.** `await give(s, ada, 'folded', 'Give her the statement')`. What passes between two people passes through the player. With `wait: 4` it is a chance that goes by, and the answer says whether it was taken.
6. **Hold it.** `hold: 1.5` and more for what is heavy, tender or hard: a hand on a rope, a door, an answer. Once in a scene.
7. **Sort it.** One thing in the hand at a time, and people object: `Tablecloth`, `Ledger`, `Labels`, `Pins`, `ScoreSheet`, `Poster`. Their pages are in `docs/handbook/hands/`.
8. **Look for it.** `await lookFor(s, moon, { goal: 'Look up' })`: the feet stay, the eyes are free, and the line comes when they have found it. Whoever does not look has the view turned there after four seconds. On the move: `when(s, sees(moon), () => s.bark(...))`.

Panels are in `src/play/mini/`, everything that hunts and flees in `src/play/chase.ts`, `traps.ts` and `noise.ts`, bicycles and small things in `bike.ts` and `verbs.ts`, `chat`, `inspect`, `afternoon`, `when`, `sees`, `lookFor` and `tag` in `src/story/kit.ts`.

What stays a cut: the first time we see somebody or something; a face that hears something; the set pieces. Such a cut is short: one look, three lines, out. Before it `await s.talkDone()`.
Cut on what the player has just done: they lay down the fourth plate, and the cut is the face that has seen it. And when hands and words get into each other's way, the hands win: nobody has to stop to be told something.

## Episode 1

**`last-goodnight`** 98 s, 50 watched, first key 29 s. _Move 25._

- Fade in on the rope, and it can be taken after three seconds: `Toll` with `onPull`. Ada calls from the street (`call`), Wren answers between the pulls. "The town can hear it" is the first stroke.
- "That's the Lindqvists'." is said when the player has found the light: the tower is dark, the eyes are free, one window is lit (`lookFor`).
- Stays: "Hello?", "Oh. There you are.", the last light.

**`three-dollars`** new. _First key at once_: the bulb is needed, the rest is a pleasure (`afternoon`). `bottle` and `bank`, `carry` for the pie, `HockeyCard`, `card(s, bike)` with the clothespin, `pet`, `bench`, `doorbell`.

**`nobody-move-it`** new. `Domino`, then the bark on tape: hold the microphone out (`Rec`). June says "quietly" to somebody who is trying very hard.

**`road-into-the-lake`** 176 s, 71 watched, first key 25 s. _Move 45._

- "Is it on?" belongs to three things that have to be laid out on the road: microphone, headphones, tape (`s.all`, two lines each). Six seconds of picture before it, not twenty-five.
- The quarrel, word for word: `chat`, while the player winds up the cable, shuts the lid and holds his bicycle (`s.all`). Only from "_Toby!_ You were on it!" to "_Ours._" is a cut, fifteen seconds.
  "Then you can't miss it." is said to the recorder. Whoever turns round sees him ride away; whoever does not turn round hears the card in the spokes go up the road. It is the last time, and nobody says so.
- `give(s, toby, 'scarf', 'Give him your scarf', { wait: 4 })`.
- "Is this where they found Mom's car?" on the walk between two recordings, when nothing else makes a noise.
- What has been recorded can be played back, one key on the deck.

**`beat-the-lamps`** 95 s, 25 watched, first key 3 s. _Move 12._ The race stays as it is. Afterwards the player wheels the bike to the shed (`s.go`), and "He must have put his bike in the back" is said at the empty place beside it.

**`three-plates`** 128 s, 73 watched, first key 22 s. _Move 31._

- "Wash your hands" over the plates: three to lay, one line each. The prompt comes back a fourth time. She takes the plate, looks at it, and puts it back.
- Ray calls from the yard while she comes down the stairs. The cut begins with "How long, June?" and is twelve seconds long. The last word is a key: "Look at the porch light". It is on.
- Stays: the telephone, the tape.

**`a-shortcut`** 79 s, 37 watched, first key 18 s. _Move 15._ He is walking when we meet him, pushing the bike up the road and talking to June, who is not there (`chat`). "That's not our light." comes when it comes into sight (`when(s, near(...))`). Nothing optional. The knock is a key.

**`twelve-past-three`** Leave it.

## Episode 2

**`fourteen-hours`** 120 s, 107 watched, first key 19 s. _Move 70._

- The prints are walked: five places beside the road, each with one look and one line ("Heel down, toe down."). Whoever goes in the wrong direction is told so by Gil, who is standing on one.
- `Pins` on the hood: five people, five porches. The volunteers are posted by pointing.
- The winch is turned by hand (`Winch`), and Ray asks "Is that it?" while it is still coming up. Then one key: turn the wheel. One flap.
- Stays: Vale at the police line, twenty seconds.

**`here`** new. `Filmstrip` (the knob is the first key), attendance slips one by one, and "Here."

**`toast`** 135 s, 100 watched, first key 26 s. _Move 75._

- `seat` at the kitchen table. The first key is the fourth pasty: put it on a plate, for whom it may be. "Who's the fourth one for?" is the answer to that. Then crust, milk, the coat over the chair, in any order (`s.all`), and the breakfast talk is a `chat` that nobody waits for.
- The label is read in June's hand: `inspect(s, 'coat', [...], { see: label })`.
- Fern's knock ends the sitting. No cut: "Down. Get _down_." and the player leads Wren past the window and out the back, whispering. Fern goes on through the door, kindly.

**`everything-beeps`** new. `hush(s, [beeper(s, {...}), ...])`: find it, hold it still, crouching, between the dominoes.

**`three-gardens`** 71 s, 40 watched, first key 16 s. _Move 27._ "We used to play this." is whispered along the first hedge. At the end of the alley Wren stops walking, and the player notices by themselves; "It hasn't any moths." is said when they turn round. Going right is the way out, and it is run.

**`midnight-to-six`** 175 s, 130 watched, first key 33 s. _Move 61._

- `seat` at the desk. Vic's hands first: needle down, level up, microphone open. "This is Dead Air" is what one hears when the player has opened it. The kids come in behind her back, and "No." is said without turning round.
- Three cards on the desk: the weather, the lanterns, Toby. One press, one card. Whoever reads Toby's last has it in their ear when the telephone rings.
- Two lines blink. One of them only wants to know whether somebody is there.
- Stays: "I can see your lights." to "...Three."

## Episode 3

**`have-you-seen-him`** new. `Poster` in eight windows, five will do (`afternoon`). The owners talk while the tape is being bitten off.

**`one-coat-hanger`** 127 s, 79 watched, first key 28 s. _Move 43._ `Aerial`: seventeen seconds of winding are exactly Dez's explanation (`onTurn`). The four rules are told while the player solders (`Wires`), one rule a tile, and only "Don't sit down." stops the hands. Everybody tries the note once, and the player holds Wren's (`Hum`).

**`three-bearings`** 170 s, 37 watched. Leave it. It is what the others should be like.

**`shoreline-road`** 52 s, 18 watched. _Move 7._ Wally's station wagon out of the ditch: `Winch`. "What the hell is that?" is said at the wheel: the player sees it first and brakes.

**`row-f`** new. `whisperers`: walk, listen, take the speaker off its post.

**`on-the-line`** 107 s, 58 watched. _Move 17._ He has the line in his hand when he calls. The sign is wiped by hand, letter by letter (hold, two seconds). His own act is the cable: `tripCable`. Linnea stays as she is, every second.

**`third-plate`** 49 s, 46 watched, 0 s. _Move 18._ Three plates are laid. The player pulls out the third chair for a girl Ray has never seen, sits down (`seat`), and passes the bread. At "Is my boy alive?" his hands stop, and the rest is faces.

## Episode 4

**`somebody-elses-house`** 106 s, 56 watched, 24 s. _Move 35._

- "Things I know" is a list, so it is walked: door, window, stairs, and the fourth thing is said beside a chair ("I've been standing up for about a hundred years"), whose only prompt is "Sit down": `chairs(s, w.obj.chairs)`.
- The radio: he turns the knob himself (`Tuner`), and he may shout into it, one press a shout, as often as he likes. Nobody answers one of them.

**`thirty-five-octobers`** 100 s, 56 watched. _Move 34._ The first 34 seconds are said on the way along the model with a flashlight in the hand, and this year's pin is put in by the player. "They all point the same way" is what one sees when it is in. After the film the scene is hers.

**`grade-six`** 96 s, 52 watched. _Move 30._ The rules are read by walking along the blackboard. `handbell` for the one thing it hates. He goes to the woman in clinic shoes by himself, slowly, between people who stand: `s.stroll`. "Those are clinic shoes." at four meters. "Look up" is a key. Then the cut, and it is fifteen seconds long.

**`same-projector`** new. `whileDark` below, `ArcLamp` and `Slides` above.

**`please-do-not-touch`** new. `Labels`, then `HoldStill`.

**`you-got-old`** 51 s, 51 watched, nothing in the hand. _Move 15._ Ada crosses her own archive with somebody standing at the end of it: slow, thirteen steps. "Kneel down" is held. Afterwards she puts the statement back in the drawer. Between those two not one key.

## Episode 5

**`forty-lanterns`** new. `Wires` with somebody kind beside you, `Lantern` for the name, `NameTag` for the locker (here or in `key-card`).

**`key-card`** 128 s, 54 watched, 31 s. _Move 32._ He is already walking when June and he talk about the door: `channel` and `chat`. The cards in the drawer are turned over one by one, three of them, and the third is Linnea's: "...That year he was late." is said with the card in the hand.

**`man-with-the-clipboard`** 112 s, 92 watched, 58 s without a key. _Move 45._ Wren walks and Vale walks beside her (`tag(vale, wren, 0.9, 0.7)`), once round the ring: forty-five meters, half a minute with `E.player.slow = 0.7`. At three things he stops and says two lines: the plate with the depth, the row of Octobers, the rail over the bell.
"You were _under the blanket_." and "I did the _sum_." are faces, and they are cuts of six seconds.

**`the-sum`** 83 s. Not a word changes. June starts as far back on the ring as there is room, ten meters for three lines, and is already walking when Vale says "Put her back": first key within 25 seconds.

**`seventy-yards`** 60 s, 48 watched. _Move 12._ `hand(s, june, wren)`: take it, and never outrun her. `lowChain`, `oneAtATime`. "It's locked" is the player's own hand on the gate.

## Episode 6

**`a-small-room`** new. `Ledger`. **`one-with-your-name-on-it`** new. `afternoon` at night: `RingToss`, `PhotoBooth`, her own lantern.

**`live-for-once`** 219 s, 169 watched, first key 58 s. _Move 90._

- The microphone is in the hand after five seconds and switched on by the player; that is the opening line.
- Hold it out to anybody: `talker` on six people, three will do, and what they say is the scene. Vic's own remarks are a `chat` on the way from one to the next.
- For Posy the microphone goes down to her height (one key). "The low one." is said into it.

**`quarter-moon`** 101 s, 69 watched. _Move 30._ `onTheBack` and `doorways` with Posy. Then the deck is running and nobody has pressed Stop: Wren talks for thirty seconds while the player looks for her between the machines. The coat hook is empty, the back door stands open, the wet prints go one way. "No. No, no, _no_." is said at the door.

**`tidy`** 100 s, 56 watched. _Move 14._ Left shoe, right shoe, side by side: two keys, two lines. The last two lines are said while she wades, each step slower than the last.

**`very-small-dog`** 102 s, 55 watched. Leave it. Moose may lick more than one face.

## Episode 7

**`normal-amount-of-nice`** 183 s, 135 watched. _Move 59._ The last domino first. Then he walks about in a kitchen in which nobody behaves normally: go and look at each of them, and each says one thing too much (three of four). `Crayon`, and the last figure is the cut.
At the porch the switch is really his: he may turn it off, it is dark for two seconds, and he turns it on again himself. It is the button that ends the season.

**`twenty-two-cents`** new. `Scales`, his own posters off the windows, `phone`. **`the-last-call`** new. `PencilTape`. **`saturday-league`** new. `ScoreSheet`.

**`under-the-blanket`** 141 s, 112 watched, first key 34 s. _Move 34._ She runs from the first word on, and the old woman's voice runs with her. In front of the clipboard there is a line of three people; the player steps up twice. "Say yes" stays exactly as it is.

**`hour-nobody-counts`** 203 s, 174 watched, first key 122 s. _Move 105, with `by-the-door`._

- `Tablecloth` after twenty seconds: the plan is what they say when somebody is put in the wrong place (`onObject`). `StoveClock` in the middle of it, and Toby says the sentence that solves it from under the table.
- `by-the-door`: tuck him in, take the bell out of the sweater, hold the chair while Ray reaches up, `give(s, ray, 'bulb', ...)`. Word for word.

## Episode 8

**`thirty-yards`** 141 s, 88 watched, first key 72 s. _Move 55._ `Knot`, then `Tug` with Ray's three signals: he says each of them when it has been pulled. Ada walks the thirty yards while she says how she measured them: it is the way from the truck to the water, twelve seconds. Vic counts down over everybody.

**`somebody-wrote-sorry`** 95 s, 69 watched. _Move 30._ Marcus counts from ten, and every number is a breaker that Dez throws, walking along the board (`s.all`). "Did you check your grounds?" is asked with a hand already on the next one. He cannot be late: his father waits with the number.

**`if-you-can-hear-this`** 106 s, 53 watched, 37 s. _Move 42._ `seat` at the desk, one press after five seconds, and the microphone stays open: everything she says, she says because the player opened it. After that each press answers a line. The window is behind the board, and one may look out of it all the time.

**`facing-the-front`** 153 s, 87 watched. _Move 34._ `give` each belonging back to the hands it came from. The recording that wakes her is played by the player, one press a take: a frog, hot water, midnight to six, and the fourth is Wren herself. "Hi, Mom." stays.

**`goodnight-again`** 156 s, 126 watched, 98 s without a key. _Move 53._ "You don't pull it. You ask it" is said while the player does it, and Vale tries it after them. Between the two rounds there is one cut, Elias, and the second round is rung by the player, too (`Toll`). At the end the rope goes from her hands into Vale's: `give`.

**`real-ones-have-moths`** 138 s, 86 watched. _Move 37._ `realLamp`, `stepForStep`. On the rope the eyes are free: "Those aren't stars." when the player looks up. On the beach June walks everybody to the truck: a blanket to hand over, a door to hold, and the talk goes along (`s.stroll`).

**`on-the-rope`** new. `longWinch`, and "Let go" is refused.

**`everybodys-home`** 140 s, 67 watched. _Move 28._ He lays the table and runs out of plates (`s.all`), and Vic, Ada and the pencil are what is on in the kitchen meanwhile. All chats are over before the last button (`s.hush()`), and the last button is the switch.

**`lantern-night-again`** new. `populate(s, 'week')`, and nobody has to be anywhere.

## While you are at it

- **Two or three things in every scene that ask for nothing** (`s.side`, the verbs in `gameplay.md`). Today a curious player finds eight in the whole season, all of them in the arcade.
- **Three ways to give a hint**, for every goal: a nudge, the place, the hand. `s.hints('dez', '...', '...', '...')`.
- **Doing it well is noticed** by somebody, once: every panel says in its answer how it went.
- When a scene is done: `node tests/lines.mjs N` (nothing cut off, nothing said from before a cut), `node tests/players.mjs N person,still,straight,curious,clumsy`, then watch it once with `CAMS=1`.

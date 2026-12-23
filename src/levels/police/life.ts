// What there is to do at the police station while nobody is being asked anything. Everybody who comes in sees something else.
import * as THREE from 'three';
import type { Dir } from '../../story/director';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { PI, V } from '../../core/util';
import { here, look, ME, say, snd, type Line } from '../whitlock/look';
import { LOG, LOG_SAT } from './prints';
/** what each of them has to say about it. Whoever is not in the list does not get the offer */
type By = Partial<Record<string, Line[] | ((s: Dir) => Line[])>>;
export function policeLife(s: Dir) {
  const w = s.w,
    O = w.obj,
    sat = O.letters.g.visible as boolean,
    gil = () => here(s, 'gil', 7),
    ada = () => here(s, 'ada', 7),
    me = ME();
  /** somewhere to look, a camera for it, and lines for whoever is looking */
  const see = (
    at: any,
    label: string,
    by: By,
    o: { cam?: [THREE.Vector3, number, any]; r?: number; first?: () => void; after?: (n: number) => Promise<void> | void; again?: boolean } = {},
  ) => {
    const mine = by[me];
    if (!mine) return;
    let n = 0;
    const talk = async () => {
      const l = typeof mine === 'function' ? mine(s) : mine;
      await say(s, l);
    };
    s.side(
      at,
      label,
      async () => {
        o.first?.();
        if (o.cam) await look(s, o.cam[0], o.cam[1], o.cam[2], talk);
        else await talk();
        await o.after?.(n++);
      },
      { r: o.r ?? 1.3, again: o.again },
    );
  };
  const N = PI / 2;
  // ---------------------------------------------------------------- things that work
  let rings = 0;
  s.side(
    O.bell,
    'Ring the bell',
    async () => {
      E.player.a?.do('reach');
      snd(
        O.bell,
        (g, t) => [2093, 4210, 6480, 8900].forEach((f, i) => A.osc(g as any, t, f, 1.6 / (1 + i * 0.6), 0.2 / (1 + i * 1.4), { a: 0.001 })),
        { v: 0.7, rev: 0.3 },
      );
      rings++;
      await s.wait(0.5);
      if (rings === 1 && gil()) await s.say('gil', 'Yes. Hello. I am four feet away.');
      else if (rings === 1 && ada()) await s.say('ada', "There's a second line on that sign.");
      else if (rings === 2 && me === 'toby') await s.say('toby', "It's a *really* good bell.");
      else if (rings === 3 && gil()) await s.say('gil', 'Chief, can I arrest a bell?');
      else if (rings === 3 && ada()) await s.say('ada', 'That was three. I know a cell with a goose in it.');
    },
    { r: 1.35, again: true, id: 'bell' },
  );
  s.side(
    O.meter.p,
    'Put a penny in',
    async () => {
      E.player.a?.do('reach');
      A.sfx('coin', { p: O.meter.p, v: 0.5 });
      await s.wait(0.25);
      snd(O.meter.p, (g, t) => {
        for (let i = 0; i < 9; i++) A.nz(g as any, t + i * 0.045, 0.016, 0.4, { f: 2600 + i * 60, q: 3 });
        A.osc(g as any, t + 0.42, 1180, 0.3, 0.12, { a: 0.001 });
      });
      O.meter.pay();
      await say(
        s,
        (
          {
            ada: [['ada', 'A dollar ten in four years. We thanked it and brought it inside.']],
            toby: [['toby', 'I own this spot now. For a *minute*.']],
            june: [['june', 'I just paid to stand indoors.']],
            dez: [['dez', 'Original spring. Nobody ever used it enough to wear it out.']],
            wren: [['wren', 'What did it do?', { e: 'happy' }]],
          } as Record<string, Line[]>
        )[me] || [],
      );
    },
    { r: 1.05, again: true, id: 'meter' },
  );
  s.side(
    O.cell.p,
    'Try the cell door',
    async () => {
      A.sfx('gate', { p: O.cell.p, v: 0.5, r: 0.8 });
      O.cell.try();
      await s.wait(0.32);
      snd(
        O.cell.p,
        (g, t) => {
          for (const [q, f, v] of [
            [0, 640, 0.3],
            [0.02, 1470, 0.2],
            [0.16, 590, 0.12],
            [0.25, 1390, 0.06],
          ])
            A.osc(g as any, t + q, f, 0.35, v, { w: 'triangle', a: 0.001 });
          A.nz(g as any, t, 0.08, 0.5, { f: 1800, q: 1 });
        },
        { v: 0.6, rev: 0.35 },
      );
      await s.wait(0.6);
      await say(
        s,
        (
          {
            ada: [['ada', 'Nine lawn chairs, one goose, no prisoners. It works for us.']],
            toby: [['toby', 'The goose is looking at me.']],
            june: gil()
              ? [
                  ['june', 'So where do you put the *criminals*?'],
                  ['gil', 'We ask them to come back Monday.'],
                ]
              : [['june', "I'd confess just to get a chair."]],
            dez: [['dez', "It's not even locked. It's just... *full*."]],
            wren: [['wren', 'What did the chairs do?']],
          } as Record<string, Line[]>
        )[me] || [],
      );
      O.cell.shut();
    },
    { r: 1.2, again: true, id: 'cell' },
  );
  let blown = 0;
  s.side(
    O.tags.tuba,
    'Reach through and blow',
    async () => {
      E.player.a?.do('reach');
      const p = O.tags.tuba,
        low = blown % 3 === 2;
      snd(
        p,
        (g, t) => {
          const f = low ? 43.6 : 58.3;
          for (const [k, v] of [
            [1, 0.34],
            [2, 0.24],
            [3, 0.12],
            [4, 0.05],
          ])
            A.osc(g as any, t, f * k * 0.94, low ? 1.9 : 1.1, v, {
              w: k === 1 ? 'triangle' : 'sine',
              to: f * k,
              a: 0.09,
              hold: true,
              vib: 14,
              vf: 6,
            });
          A.nz(g as any, t, 0.5, 0.05, { f: 240, q: 0.7, a: 0.05 });
        },
        { v: 1, rev: 0.4 },
      );
      await s.wait(low ? 1.9 : 1.2);
      const L: Record<string, Line[][]> = {
        toby: [[['toby', 'Sorry.']], [['toby', 'Not sorry.']], [['toby', 'That one came out of my *shoes*.']]],
        june: [[['june', "I've made worse sounds on purpose."]], [], [['june', "Okay. That's a *band*."]]],
        ada: [
          [['ada', "Nine years. You'd think somebody would miss a tuba."]],
          [],
          [['ada', "B-flat. More or less. I'm told I played it in school."]],
        ],
        dez: [[['dez', 'I think I just called a ship.']], [], []],
        wren: [[['wren', "It's a cow!", { e: 'happy' }]], [], []],
      };
      const l = L[me]?.[blown % 3] || [];
      if (blown === 0 && gil() && me !== 'gil') await s.say('gil', 'Please do not wake the evidence.');
      else await say(s, l);
      blown++;
    },
    { r: 1.05, again: true, id: 'tuba' },
  );
  let bars = 0;
  s.side(
    O.radio.p,
    'Lean on the bar',
    async () => {
      E.player.a?.do('reach');
      A.sfx('radio', { p: O.radio.p, v: 0.6 });
      O.radio.kick(1);
      await s.wait(0.35);
      const G = (t: string, o: any = {}) => [gil() ? 'gil' : 'gil', t, gil() ? o : { ...o, radio: true }] as Line;
      const first: Record<string, Line[]> = {
        ada: [['ada', 'Marrow base. Gil, where are you?'], gil() ? G("I'm behind you, Chief.") : G('Third booth from the door, Chief.')],
        toby: [
          ['toby', 'Marrow base to everybody. This is Toby Maki. Over.'],
          gil() ? G('Off the radio, everybody.') : G("Everybody knows, Toby. It's good to hear. Off the radio."),
        ],
        june: [['june', 'This is the police. Turn it *up*.'], G(gil() ? 'June.' : 'June. I know it is you.')],
        dez: [['dez', "Marrow base, radio check. You've got a hum at sixty cycles."], G('That is the coffee machine, Dez.')],
        wren: [['wren', 'Hello? Is it the box that talks?'], G('...Hello, miss.', { e: 'surprised' })],
      };
      if (!bars++) await say(s, first[me] || []);
      else await s.wait(0.5);
      O.radio.kick(0.7);
      A.sfx('radio', { p: O.radio.p, v: 0.4, r: 0.8 });
    },
    { r: 1.1, again: true, id: 'base' },
  );
  let on = O.frontOn() as boolean;
  s.side(
    O.frontSwitch,
    'Lights',
    async () => {
      A.sfx('switch', { p: O.frontSwitch, v: 0.5 });
      O.front((on = !on));
    },
    { r: 1, again: true, id: 'frontlights' },
  );
  s.side(
    O.smallSwitch,
    'Lamp',
    async () => {
      A.sfx('switch', { p: O.smallSwitch, v: 0.5 });
      w.setLights('small', !O.smallLamp.on);
    },
    { r: 1, again: true, id: 'smalllamp' },
  );
  let bis = 0;
  s.side(
    O.biscuits,
    'Take a biscuit',
    async () => {
      E.player.a?.do('reach');
      A.sfx('glass', { p: O.biscuits, v: 0.25, r: 1.4 });
      const dog = s.get('moose'),
        by = dog && dog.pos.distanceTo(E.player.pos) < 5 ? dog : null;
      await s.wait(0.4);
      if (by && !bis) {
        if (me === 'toby') await s.say('toby', 'One. Moose. *One*.');
        snd(by.pos.clone(), (g, t) => {
          for (let i = 0; i < 5; i++) A.nz(g as any, t + i * 0.17, 0.07, 0.5, { f: 900 + 300 * (i % 2), q: 0.9 });
        });
        await s.wait(1);
        if (gil()) await s.say('gil', "They're not bad, actually.");
        else if (ada()) await s.say('ada', 'He can have two. He found a person this week.');
      } else if (!bis && gil()) await s.say('gil', "They're not bad, actually.");
      else if (!bis)
        await say(
          s,
          (
            {
              ada: [['ada', 'Nine left. There were twenty this morning. *Gil*.']],
              toby: [['toby', "For Moose. ...One for Moose. This one's research."]],
              june: [['june', "It says 'not Gil.' There is a *story* there."]],
              dez: [['dez', 'Bacon flavor. Says who?']],
              wren: [['wren', "It's only a hard bread."]],
            } as Record<string, Line[]>
          )[me] || [],
        );
      bis++;
    },
    { r: 1.15, again: true, id: 'biscuits' },
  );
  // ---------------------------------------------------------------- the wall by the bench
  const wall = (x: number, y: number, z: number) => V(-3.55, y, z);
  see(
    O.bernice,
    'Read the poster',
    {
      ada: [['ada', 'Twelve inches tall. Six years she has been ahead of this department.']],
      toby: [['toby', 'She has a *file*. It has a "continued."']],
      june: [['june', "'Breaking, entering, and leaving again.' Honestly? Respect."]],
      dez: [['dez', 'Front *and* side. How did they get her to turn?']],
      wren: [
        ['wren', 'What did she do?'],
        ['wren', 'A *whole* pie?', { e: 'happy' }],
      ],
    },
    { cam: [wall(0, 1.68, 1.88), N, { d: 1.05, x: 0.12, h: 0, fov: 40 }], r: 1.4 },
  );
  see(
    [-3.4, 1.75, 2.3],
    'Read the ordinance',
    {
      ada: [['ada', "Rhubarb is a vegetable. I'll go to court on that."]],
      toby: [['toby', 'Bail is one pie. Nine chairs. That is nine *pies*.']],
      june: [['june', "So that's who's in the cell. It's *porches*."]],
      dez: [['dez', "They do arrest them. I've seen Gil read a chair its rights."]],
    },
    { cam: [wall(0, 1.8, 2.32), N, { d: 0.72, x: 0.04, h: 0, fov: 34 }], r: 1.1 },
  );
  see(
    [-3.4, 1.55, 1.05],
    'Read the other notes',
    {
      toby: sat
        ? [
            ['toby', "That's me. That's my *school picture*."],
            ['toby', "I look like I'm about to sneeze."],
          ]
        : [['toby', "'Must like Gil.' I like Gil. I'd need boots."]],
      june: sat
        ? [['june', "She wrote 'home' right over his face. Good."]]
        : [['june', "I've seen that one on every pole in town. I still read it.", { e: 'sad' }]],
      ada: sat
        ? [['ada', "I'll take it down Monday. I like it with the word on."]]
        : [['ada', 'Second deputy. Three years on that wall. One reply, and he wanted the hat.']],
      dez: [['dez', 'Vic lost a right ski. Somebody found a left ski. So close.']],
      wren: [
        ['wren', 'What does it say over the boy?'],
        ['wren', 'Oh. Good.', { e: 'happy' }],
      ],
    },
    { cam: [wall(0, 1.62, 1.1), N, { d: 0.95, x: -0.04, h: 0, fov: 38 }], r: 1.15 },
  );
  see(
    O.pew,
    'Look at the bench',
    {
      ada: [['ada', 'Out of the old church. Row nine was ours.']],
      june: [['june', "It's a *church* bench. No wonder people confess."]],
      toby: [['toby', 'There is gum under here from before *radio*.']],
      wren: [
        ['wren', 'You have to sit still on this one.', { e: 'happy' }],
        ['wren', 'I know this one.', { whisper: true }],
      ],
    },
    { r: 1.1 },
  );
  see(
    O.mittens,
    'Look in the mittens',
    {
      ada: [['ada', "Seventeen lefts, one right. Twelve winters, and I can't explain it."]],
      toby: [['toby', 'That blue one is *mine*. That is from second grade.']],
      june: [['june', 'Sixteen people in this town with one cold hand.']],
      dez: [['dez', "It's always the right one that gets away. There has to be a law."]],
      wren: [['wren', 'I only have the one, too.']],
    },
    { cam: [O.mittens, 0, { d: 0.55, x: 0.15, h: 0.3, fov: 40 }], r: 1.2 },
  );
  // ---------------------------------------------------------------- Gil
  see(
    O.crossword,
    'Look at the crossword',
    {
      ada: [
        ['ada', "'It comes back every year.' Seven letters. He's put *raccoon*."],
        ['ada', "It's October, Gil."],
      ],
      june: [
        ['june', "'It comes back every year,' seven letters. He's got *raccoon*."],
        ['june', "It's... it's 'October.'", { e: 'worried' }],
      ],
      dez: [
        ['dez', "'It comes back every year.' Seven letters."],
        ['dez', "Raccoon fits. It just isn't *it*.", { e: 'worried' }],
      ],
      toby: [['toby', "'Kitchen blank.' Five letters. *Table!* Somebody get Gil."]],
    },
    { cam: [O.crossword, PI, { d: 0.3, x: 0, h: 0.42, fov: 38 }], r: 1.25 },
  );
  see(
    O.bait,
    'Look at the catalog',
    {
      ada: [
        ['ada', "He's marked the first one. 'It looks like home to them.'"],
        ['ada', "'They cannot help it.'", { e: 'worried' }],
      ],
      june: [
        ['june', "'The Little Liar. It looks like home to them. They cannot help it.'"],
        ['june', 'For *fish*. It is for fish.', { e: 'worried' }],
      ],
      dez: [
        ['dez', "'Glows in deep water. It looks like home to them.'"],
        ['dez', 'Two forty-nine. That is all it costs?', { e: 'worried' }],
      ],
      toby: [
        ['toby', "'It looks like home to them. They cannot help it.'"],
        ['toby', "I don't like that one. I like Aunt Petunia.", { e: 'sad' }],
      ],
    },
    { cam: [O.bait, PI + 0.22, { d: 0.3, x: 0, h: 0.42, fov: 38 }], r: 1.25 },
  );
  see(
    O.boat,
    'Look at the boat',
    {
      ada: [
        ['ada', 'He and Danny started that last September. Danny did the hull.'],
        ['ada', "He hasn't touched the rigging.", { e: 'sad' }],
      ],
      june: [['june', "Two sets of initials on the lid. Only one of them's been working on it.", { e: 'sad' }]],
      toby: [['toby', "It just needs string. I'm good at string. I could ask him."]],
      dez: [['dez', "The hull's perfect. Whoever did the hull had *hands*."]],
    },
    { cam: [O.boat, PI + 0.16, { d: 0.42, x: 0.14, h: 0.24, fov: 36 }], r: 1.25 },
  );
  see(
    O.twoMen,
    'Look at the photo',
    {
      ada: [['ada', 'Four inches. They had it *weighed*.']],
      june: [['june', "I've never seen Gil laugh. I didn't know he had the teeth for it."]],
      toby: [['toby', "That's the smallest fish anybody was ever happy about."]],
      dez: [['dez', 'Four inches of fish, two grown men, one camera. I get it.']],
    },
    { cam: [V(-1.34, 0.86, -0.735), PI - 0.75, { d: 0.4, x: 0.05, h: 0.06, fov: 34 }], r: 1.2 },
  );
  see(
    O.blotter,
    'Read the blotter',
    {
      ada: [['ada', 'Four years he has been writing that letter. He has got as far as the comma.']],
      june: [
        ['june', "'Nora, I was wondering.' 'Nora, I was just thinking.' 'Nora, hi.'"],
        ['june', 'Oh, *Gil*.', { e: 'happy' }],
      ],
      toby: gil()
        ? [
            ['toby', "Who's Nora?"],
            ['gil', 'Nobody. A friend. Is that Moose outside?'],
          ]
        : [['toby', 'Somebody named Nora is about to get a *lot* of mail.']],
    },
    { cam: [O.blotter, PI, { d: 0.32, x: 0.03, h: 0.44, fov: 40 }], r: 1.2 },
  );
  // ---------------------------------------------------------------- paper
  see(
    O.calendar,
    'Look at the calendar',
    {
      ada: gil()
        ? [
            ['ada', 'I said no pictures, Gil.'],
            ['gil', "That's not a picture, Chief. That's a cow."],
            ['gil', "She's *October*."],
          ]
        : [['ada', "I said no pictures. He said it wasn't a picture. He said it was a *cow*."]],
      june: [['june', "It's the same cow as in our kitchen. It's the same cow as in *everybody's* kitchen."]],
      dez: [['dez', "We got that cow with the house. I thought it was *Carol's*."]],
      toby: sat
        ? [
            ['toby', "'Chief: sleep.' That's today."],
            ['toby', "She's not doing it."],
          ]
        : [['toby', 'Bernice went out *seven* times. In one month!']],
      wren: [['wren', 'Whoever drew that never met one.']],
    },
    { cam: [O.calendar, PI, { d: 0.62, x: 0.04, h: 0, fov: 40 }], r: 1.2 },
  );
  see(
    O.paper,
    'Read the paper',
    sat
      ? {
          ada: [['ada', 'Somebody set that one by candle. Letter by letter, and every one of them backward.']],
          june: [['june', 'One word. They got it right.', { e: 'happy' }]],
          toby: [['toby', "It doesn't say *who*. ...I guess everybody knows who."]],
          dez: [['dez', 'Mom bought four. One is for the wall.']],
          wren: [
            ['wren', "It's Toby they mean."],
            ['wren', "It's a good word, though.", { e: 'sad' }],
          ],
        }
      : {
          ada: gil()
            ? [
                ['ada', 'Five to four. I had four. I thought I had *five*.'],
                ['gil', "I voted with you, Chief. I don't have a vote. I voted anyway."],
              ]
            : [['ada', 'Five to four. I had four. I thought I had *five*.', { e: 'worried' }]],
          june: [['june', "'He can see them from wherever he is.' They mean Toby.", { e: 'sad' }]],
          dez: [['dez', 'Nine people voted, and nobody asked June.', { e: 'worried' }]],
        },
    { cam: [O.paper, -0.14, { d: 0.36, x: 0, h: 0.5, fov: 40 }], r: 1.25 },
  );
  s.side(
    O.log,
    'Read the log',
    async () => {
      await s.doc({ kind: 'hand', title: 'Station log', date: 'October 1986', body: sat ? LOG_SAT : LOG });
      if (me === 'toby')
        await s.say('toby', sat ? "The last one's just 'Home.' She underlined it." : "Nobody called about a raccoon. That's *news*.");
      if (me === 'june' && sat) await s.say('june', "'I am not going to write down why.' Chief. Same.");
    },
    { r: 1.05, id: 'log', again: true },
  );
  see(
    O.map,
    'Look at the map',
    {
      ada: sat
        ? [['ada', 'I wrote that one very slowly.']]
        : [
            ['ada', 'Fifty squares. We walked them all, and some of them twice.'],
            ['ada', "You can't walk a lake.", { e: 'sad' }],
          ],
      june: [['june', 'Fifty squares. Somebody *walked* every one of those.']],
      toby: sat
        ? [['toby', 'They crossed off the *dump*. Somebody looked for me in the dump.']]
        : [['toby', 'Everything is crossed off except the blue.']],
      dez: [['dez', 'Everything is crossed off but the lake.', { e: 'worried' }]],
    },
    { cam: [V(-3.55, 1.74, -1.02), N, { d: 1.15, x: 0.06, h: 0, fov: 42 }], r: 1.45 },
  );
  see(
    [-3.3, 1.75, -1.72],
    'Read the radio codes',
    {
      toby: [['toby', "Ten thirty-three is 'Ask Ada.' That's not a code. That's a *plan*."]],
      june: [['june', 'Bernice has her own number. I live here and *I* do not have a number.']],
      dez: [['dez', "'10-4: Yes.' They have four codes, and one of them is a raccoon."]],
      ada: [['ada', 'There were ninety-nine of those. We only ever needed four.']],
    },
    { cam: [V(-3.55, 1.7, -1.66), N, { d: 0.5, x: 0, h: 0, fov: 34 }], r: 1.0 },
  );
  see(
    O.coffee,
    'Smell the coffee',
    {
      ada: [['ada', "Tuesday's. I've never said which Tuesday."]],
      toby: [['toby', 'It *moved*.']],
      june: [['june', 'There is a note from a *dentist*.']],
      dez: [['dez', "'It's resting.' I've had batteries like that."]],
      wren: [['wren', 'Is it paint?']],
    },
    { cam: [O.coffee, 0, { d: 0.85, x: 0.2, h: 0.22, fov: 40 }], r: 1.15, first: () => A.sfx('bubble', { p: O.coffee, v: 0.6, r: 0.6 }) },
  );
  see(
    O.files,
    'Read the drawers',
    {
      toby: [['toby', 'Raccoon. Raccoon, continued. *Mr. Halvorsen*.']],
      june: [['june', 'Mr. Halvorsen has a whole drawer. The raccoon only has two.']],
      dez: [['dez', "'Parking, one.' One. I love it here."]],
      ada: [['ada', "Halvorsen's drawer is complaints. By him. About the chairs."]],
    },
    { cam: [V(-0.5, 0.86, -1.95), 0, { d: 1.0, x: 0.1, h: 0.2, fov: 44 }], r: 1.0 },
  );
  see(
    O.duty,
    'Read the board',
    {
      toby: [['toby', 'Bernice is on the *duty board*. She *works* here.']],
      june: [['june', "Three people on the board. One's a raccoon, and she's the only one out."]],
      ada: [['ada', 'Gil made that. I left it. It is accurate.']],
    },
    { cam: [V(-0.51, 2.26, -2.5), 0, { d: 0.9, x: 0.1, h: -0.3, fov: 38 }], r: 1.25 },
  );
  // ---------------------------------------------------------------- the chief
  see(
    O.plate,
    'Look at the name plate',
    {
      ada: [['ada', 'Nankervis left it in the drawer. It had a perfectly good back.']],
      toby: [['toby', "There's somebody *else* on the back."]],
      june: [['june', "She's using the back of the last guy. That's the most Ada thing in here."]],
    },
    { cam: [O.plate, 0, { d: 0.42, x: 0.05, h: 0.06, fov: 36 }], r: 1.05 },
  );
  see(
    O.bare,
    'Look at the wall',
    {
      ada: [['ada', "I'm still deciding what goes there."]],
      toby: [['toby', "There's the ghost of a *fish*."]],
      june: [['june', 'She has five nails up. And nothing on any of them.']],
      dez: [['dez', "You can see where the last guy's pictures were. She never put up *one*."]],
      wren: [['wren', 'I could draw her something. For the big one.', { e: 'happy' }]],
    },
    { cam: [V(3.5, 1.78, 0.4), -N, { d: 1.7, x: 0.3, h: 0, fov: 44 }], r: 1.3 },
  );
  see(
    O.wrapped,
    'Look at the parcel',
    {
      ada: [
        ['ada', "'Congratulations, Chief. June 1974.'"],
        ['ada', "I know what it is. It's the lake.", { e: 'sad' }],
      ],
      june: [['june', "It's from 1974. The tape's never been cut.", { e: 'worried' }]],
      toby: [['toby', "It's a *present*. And she never opened it."]],
    },
    { cam: [V(3.4, 0.36, 1.18), -N, { d: 0.95, x: 0.2, h: 0.35, fov: 40 }], r: 1.1 },
  );
  if (O.lantern.g.visible)
    see(
      O.lantern.p,
      'Look at the lantern',
      {
        ada: [['ada', 'Every year I run out of room for the *N*.']],
        june: [
          ['june', "It's turned round. The name's on the other side."],
          ['june', "I'm not going to look."],
        ],
        dez: [['dez', "She's got the hoops dead even. That's hard. I've tried it."]],
      },
      { cam: [O.lantern.p, -N, { d: 0.75, x: 0.2, h: 0.08, fov: 38 }], r: 1.2 },
    );
  see(
    O.coat,
    'Look at the hat',
    { ada: [['ada', 'I wore the hat once. Gil saluted.']], toby: [['toby', "Can I... no. I wasn't *going* to."]] },
    { r: 1.05 },
  );
  // ---------------------------------------------------------------- the cell
  const tag = (k: string, at: THREE.Vector3, to: THREE.Vector3, yaw: number, label: string, by: By, r = 1.0) =>
    see(at, label, by, { cam: [to, yaw, { d: 1.0, x: 0.1, h: 0.05, fov: 34 }], r });
  tag('goose', O.tags.goose, V(-3.05, 0.92, -3.2), 0.3, 'Read the goose', {
    ada: [['ada', "Facing traffic, in the rain, in somebody else's coat. I've had worse deputies."]],
    toby: [['toby', "If the raincoat isn't hers, whose *is* it?"]],
    june: [['june', "She's better dressed than I am."]],
    wren: [['wren', 'Good morning, miss.', { e: 'happy' }]],
    dez: [['dez', 'They logged the raincoat *separately*.']],
  });
  tag('dress', O.tags.dress, V(-2.06, 1.7, -4.6), 0.1, 'Read the dress', {
    ada: [['ada', "She came in and said, yes, that's mine. And she went home without it."]],
    june: [
      ['june', "'Claimed. Not collected.'"],
      ['june', '...Good for her.'],
    ],
  });
  tag('ski', O.tags.ski, V(-3.41, 1.02, -2.72), 0.1, 'Read the ski', {
    toby: [['toby', "'If found: other ski.' They *arrested* half a pair."]],
    june: [['june', 'Vic had better not see this. She will cry, and it is not even hers.']],
    ada: [['ada', 'It has been one ski short of a pair since the day I got here.']],
  });
  // ---------------------------------------------------------------- the small room
  let made = 0;
  s.side(
    [2.35, 1.42, -2.72],
    'Look in the mirror',
    async () => {
      const lit = O.frontOn() as boolean;
      if (me === 'toby') E.player.a!.expr('surprised');
      if (made++ === 0) {
        await say(
          s,
          (
            {
              ada: [['ada', lit ? "That light's on. You could sell tickets." : 'Everybody knows it is a window. They comb their hair in it anyway.']],
              toby: [['toby', lit ? 'I can see the *coffee* in there.' : 'Blaaah.']],
              june: [['june', lit ? "It's a window. I can see a goose." : "It's a window. Everybody knows it's a window."]],
              dez: [['dez', "One-way glass. It only works if that side's the dark side."]],
              wren: [['wren', "There's a girl in there with my coat."]],
            } as Record<string, Line[]>
          )[me] || [],
        );
        if (gil() && !lit) {
          await s.wait(0.4);
          A.sfx('knock', { p: V(2.35, 1.4, -2.55), v: 0.5 });
        }
      } else {
        A.sfx('knock', { p: V(2.35, 1.4, -2.65), v: 0.4 });
        await s.wait(0.7);
        if (here(s, 'gil', 7)) {
          A.sfx('knock', { p: V(2.35, 1.4, -2.5), v: 0.4, r: 0.9 });
          await s.wait(0.5);
          await s.say('gil', "...There's nobody in here.");
        }
      }
      E.player.a!.expr('neutral');
    },
    { r: 1.0, again: true, id: 'mirror' },
  );
  see(
    O.carve,
    'Read the table',
    {
      ada: [
        ['ada', "'G.A. was here 1968.' He was ten. He had taken a canoe."],
        ['ada', "'And 1969.' He had taken it *again*."],
      ],
      june: [['june', "'G.A. was here.' Gil *Arsenault*? In *this* chair?"]],
      toby: [['toby', "G.A. ...That's *Gil*! Gil did a crime!"]],
      dez: [['dez', "'G.A.' That's Gil. They gave him a badge so he'd stop."]],
    },
    { cam: [O.carve, 0, { d: 0.26, x: 0.02, h: 0.34, fov: 38 }], r: 1.15 },
  );
  see(
    O.window,
    sat ? 'Look at the window' : 'Listen to the rain',
    {
      ada: [['ada', 'Back of the bakery. On Fridays it smells of cardamom in here. It ruins the mood.']],
      toby: [['toby', 'It smells like *buns*. That is not fair to anybody.']],
      june: [['june', "You can't see out. You can only see that there *is* an out."]],
    },
    { r: 1.9 },
  );
}

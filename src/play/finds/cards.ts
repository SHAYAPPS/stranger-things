// Toby's hockey cards. Thirty came with the gum last winter (src/play/mini/cards.ts has the players, the pictures and what Toby says about each of them). He has
// three in his pocket on Monday. He is a boy whose pockets have holes, so the rest are wherever he has been; some are the paper boy's; four are still in
// their wax paper; and three show the way back from a place that has no way back.
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { V } from '../../core/util';
import type { Actor } from '../../actors/actor';
import { TOWN, type Ctx } from '../folk/who';
import type { Line, Talk } from '../talk';
import { flag, has, keep, setFlag } from '../state';
import { define, drop, FINDS, gain, object, type Find } from './finds';
import { calm, everywhere, hidden, place, soon, under, type Place } from './hide';
import { if_, lies } from './placed';
import { other } from './make';
import { surely } from './remember';

interface Card {
  n: number;
  name: string;
  pos: string;
  toby: string;
  born: string;
}
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, n: number, o?: { wet?: number }) => void;
const CARDS = other<Card[]>('cards', 'CARDS') ?? [],
  front = other<Draw>('cards', 'cardArt'),
  back = other<Draw>('cards', 'cardBack');
/** number, episode, where it turned up, and a nudge */
const WHERE: [n: number, ep: number, where: string, hint: string, wet?: number][] = [
  [12, 1, "in Toby's pocket", 'Toby has three in his pocket. He will show you, if somebody asks what goes in the spokes.'],
  [25, 1, "in Toby's pocket", 'Toby has three in his pocket.'],
  [20, 1, "in Toby's pocket", 'Toby has three in his pocket.'],
  [22, 1, 'between the cushions of the sofa', 'Monday evening at the Makis’. Things fall out of a boy who sits upside down.'],
  [2, 1, 'on the bench by the bus stop', 'Monday at dusk. Somebody sat down to wait for a bus that had gone.'],
  [6, 2, 'on the lake road, the dry side up', 'The lake road on Tuesday morning. The Chief is looking at the ground.'],
  [9, 2, 'under the sofa in the loft', 'The loft, on Tuesday. Under something soft.'],
  [14, 2, 'on a sundial, at night', 'Tuesday night. One of the gardens has a clock that has stopped for the day.', 0.35],
  [1, 3, 'a present from Arlo, who has the paper route', 'Arlo carries the paper. On Wednesday he feels bad about something.'],
  [16, 3, 'a present from Arlo, who has the paper route', 'Arlo carries the paper. On Wednesday he feels bad about something.'],
  [26, 3, 'pinned to the town noticeboard, under FOUND', 'Wednesday at dusk. Somebody has handed something in, and nobody has read it.'],
  [3, 3, 'under the third plate', 'The Makis’ table on Wednesday night. Three plates.'],
  [15, 4, 'in a book that Ada has had out since 1974', 'The archive, on Thursday. The Chief reads, and she has to mark the page with something.'],
  [8, 4, 'on the cart in the cage', 'The archive again, later. Something has been filed under the wrong year.'],
  [5, 5, "on Vale's console, along the edge of a sheet", 'Under the dam. A man who needs a straight line uses what he finds.'],
  [7, 6, 'for one marble, on Lantern Night', 'Lantern Night. Arlo will take a marble for it.'],
  [21, 6, 'for one marble, on Lantern Night', 'Lantern Night. Arlo will take a marble for it.'],
  [23, 6, 'on the dock, under a rope', 'Friday night on the dock. It has been there since Monday.', 0.7],
  [11, 6, 'in the sand. Moose had it first', 'A very small dog finds everything.', 0.8],
  [10, 7, 'from Arlo, who was out of goalies', 'Arlo, on Saturday. He is out of goalies.'],
  [18, 7, 'in a pack that June had not opened', 'Toby’s bed, on the day he can sleep in it.'],
  [13, 7, 'in a pack that June had not opened', 'Toby’s bed, on the day he can sleep in it.'],
  [17, 7, 'in a pack that June had not opened', 'Toby’s bed, on the day he can sleep in it.'],
  [29, 7, 'in a pack that June had not opened', 'Toby’s bed, on the day he can sleep in it.'],
  [24, 7, 'on a chair at lane one', 'Marrow Lanes on Saturday evening. Sit where he sat.'],
  [27, 7, "under Vic's pencil", 'The station on Saturday. You need a pencil anyway.'],
  [30, 8, 'at the gate of the yellow house, the right way up', 'Below. He left something at the corners.', 1],
  [4, 8, 'in the middle of the road, the right way up', 'Below. He left something at the corners.', 1],
  [19, 8, 'at the school gate, the right way up', 'Below. He left something at the corners.', 1],
  [28, 8, 'in a bush, says Arlo', 'Arlo, on the Friday after. He is not trading. He is only showing you.'],
];
define(...WHERE.flatMap(([n, ep, where, hint, wet]): Find[] => {
  const k = CARDS.find((c) => c.n === n);
  if (!k || !front) return [];
  return [
    {
      id: 'card-' + n,
      kind: 'card',
      ep,
      name: `No. ${n}, ${k.name}`,
      text: `“${k.toby}” That's Toby.`,
      where,
      hint,
      art: (g, w, h) => front(g, w, h, n, { wet: wet ?? 0 }),
      back: back && ((g, w, h) => back(g, w, h, n, { wet: wet ?? 0 })),
      ratio: 5 / 7,
      hear: () => A.sfx('cardflip', { v: 0.6 }),
    },
  ];
}));
export const card = (n: number) => 'card-' + n;

// ---------------------------------------------------------------- the ones that lie about
const flat = { tilt: -Math.PI / 2 + 0.02, rest: true, scale: 1 };
lies(
  card(22),
  if_('sofaB', () => [-4.2, 0.75, 1.98, 1.1]),
  { ...flat, label: 'Look between the cushions' },
  'three-plates',
);
lies(
  card(2),
  if_('bench3.b', (s) => [s.w.marks['bench3.b'][0] + 0.18, 1, s.w.marks['bench3.b'][2] - 0.08, 0.7]),
  flat,
  'beat-the-lamps',
);
lies(
  card(6),
  if_('mid', (s) => [s.w.marks.mid[0] + 1.6, 4, s.w.marks.mid[2] + 7.4, 0.5]),
  { ...flat, rest: 6 },
  'fourteen-hours',
);
lies(
  card(9),
  /* from under the seat down, or it lies on the underside of the sofa */
  if_('sofa2', (s) => [-2.98, s.w.marks.sofa2[1] + 0.06, -0.34, 0.9]),
  { ...flat, label: 'Look under the sofa' },
  'everything-beeps',
);
lies(
  card(14),
  if_('sundial', (s) => (s.w.obj.sundial ? [s.w.obj.sundial.x + 0.05, 1.7, s.w.obj.sundial.z + 0.06, 1] : null)),
  { ...flat, rest: 1.6 },
  'three-gardens',
);
/* somebody honest has pinned it up */
lies(
  card(26),
  if_('noticeboard', (s) => (s.w.obj.noticeboard ? [s.w.obj.noticeboard.x + 0.34, 1.34, s.w.obj.noticeboard.z - 0.035, 0] : null)),
  { tilt: 0, label: 'Somebody has found something' },
  'three-bearings',
);
lies(
  card(3),
  if_('chairD', () => [-2.52, 1.2, -2.34, 0.35]),
  { ...flat, label: 'What is under the plate?' },
  'third-plate',
);
lies(
  card(15),
  if_('reader', () => [0.2, 1.2, 1.75, 1.9]),
  { ...flat, label: "Look at Ada's bookmark" },
  'thirty-five-octobers',
);
lies(
  card(8),
  if_('cage', () => [4.72, 1.3, -4.05, 0.3]),
  flat,
  'you-got-old',
);
lies(
  card(5),
  if_('console', (s) => [s.w.marks.console[0] - 0.62, 1.5, 0.56, 1.75]),
  { ...flat, r: 1.7, label: 'Look at the ruler' },
  'man-with-the-clipboard',
);
lies(
  card(23),
  if_('dock', (s) => [s.w.marks.dock[0] - 0.5, s.w.marks.dock[1] + 0.8, s.w.marks.dock[2] + 1.7, 0.5]),
  { ...flat, rest: 1.2 },
  'tidy',
);
lies(
  card(11),
  if_('end', (s) => [2.1, 2.4, -3.9, 0.9]),
  { ...flat, rest: 3 },
  'very-small-dog',
);
lies(
  card(24),
  if_('seat3', (s) => [s.w.marks.seat3[0], 0.8, s.w.marks.seat3[2] + 0.02, 0.4]),
  flat,
  'saturday-league',
);
lies(
  card(27),
  if_('log', () => [-1.42, 1.1, 3.36, 0.5]),
  flat,
  'the-last-call',
);

// ---------------------------------------------------------------- his own three
hidden(['nobody-move-it', 'road-into-the-lake', 'beat-the-lamps', 'three-plates'], () => {
  for (const n of [12, 25, 20]) if (FINDS.has(card(n))) keep(card(n));
});
/* he turns them over in the shop, in front of the wheel: from then on they are in the box */
hidden('three-dollars', (s) => {
  const off = s.hook(() => {
    if (flag('card') === undefined) return;
    off();
    for (const n of [12, 25, 20]) if (FINDS.has(card(n))) keep(card(n));
  });
});

// ---------------------------------------------------------------- the paper boy
/** some lines, and then something changes hands */
const swap =
  (c: Ctx, key: string, lines: Line[], ids: number[], then: Line[] = []): Talk =>
  async () => {
    const { s, a } = c,
      m = E.player.a!;
    s.close(a, { ang: 0.35, d: 1.05, dur: 14, push: 0.14 });
    a.lookAt(m);
    m.lookAt(a);
    for (const [who, text] of lines) await surely(s, who === 'me' ? m.id : who, text, { to: who === 'me' ? a : m, after: 0.35 });
    a.do('offer');
    A.sfx('cards', { v: 0.6 });
    await s.wait(0.5);
    for (const n of ids) await gain(s, card(n));
    setFlag('cards.' + key);
    for (const [who, text] of then) await surely(s, who === 'me' ? m.id : who, text, { to: who === 'me' ? a : m, after: 0.35 });
  };
let met = false;
everywhere(() => {
  if (met || !CARDS.length) return;
  met = true;
  const arlo = TOWN.arlo;
  if (!arlo) return;
  const was = arlo.talk;
  arlo.talk = (c) => {
    const q = was?.(c) ?? null,
      more = (key: string, lines: Line[], ids: number[], then?: Line[]) =>
        flag('cards.' + key) ? q : { ...q, talks: [...(q?.talks || []), swap(c, key, lines, ids, then)] };
    if (c.day === 'wed' && c.me === 'june')
      return more(
        'wed',
        [
          ['arlo', 'Does he still want the goalies?'],
          ['me', 'He always wants the goalies.'],
          ['arlo', 'Here. He can keep his winger.'],
        ],
        [1, 16],
        [
          ['arlo', 'And the gum.'],
          ['me', "There's half a gum."],
          ['arlo', 'I was *worried*.'],
        ],
      );
    if (c.day === 'fri' && c.me === 'wren')
      return more(
        'fri',
        [
          ['arlo', "It's a good marble."],
          ['me', "It's been in a lake."],
          ['arlo', "...That's *better*."],
        ],
        [7, 21],
        [
          ['me', "They're both goalies. Who shoots?"],
          ['arlo', 'Nobody. That’s why it’s a good trade.'],
        ],
      );
    if (c.day === 'sat' && c.me === 'toby')
      return more(
        'sat',
        [
          ['me', 'Have you got the goalies?'],
          ['arlo', "I'm out of goalies. I gave them to your sister. And to a girl with a marble."],
          ['me', 'So what have you *got?*'],
          ['arlo', 'The other twin.'],
        ],
        [10],
        [['me', "It's the *ears*."]],
      );
    if (c.day === 'week' && c.me === 'june')
      return more(
        'week',
        [
          ['me', 'It says Marrow. On the back. He learned to skate in *Marrow*.'],
          ['arlo', 'Toby would give me a goalie for it. He would give me his *bike*.'],
          ['me', 'So trade.'],
          ['arlo', 'No. You take it. Say it was in a bush.'],
        ],
        [28],
        [
          ['me', "He'll know it wasn't."],
          ['arlo', 'It was *going* to be in a bush.'],
        ],
      );
    return q;
  };
});

// ---------------------------------------------------------------- a pack that nobody has opened
hidden('normal-amount-of-nice', (s) => {
  const f = [18, 13, 17, 29].map(card).filter((id) => FINDS.has(id) && !has(id));
  if (!f.length || !s.w.marks.tobybed) return;
  const [x, , z] = s.w.marks.tobybed,
    w = s.w;
  w.use(
    'cards pack',
    V(x - 0.35, s.w.marks.tobybed[1] + 0.62, z + 0.3),
    'Open the pack',
    () => {
      w.unuse('cards pack');
      s.bg(
        (async () => {
          const m = E.player.a!;
          m.do('fiddle');
          s.bark(m.id, "She didn't open it. She didn't even *squeeze* it.");
          await s.wait(1.6);
          A.sfx('pack', { v: 0.8 });
          await s.wait(0.6);
          for (const id of f) await gain(s, id);
          s.bark(m.id, "The gum's gone hard. That's how you know it's good.");
        })(),
      );
    },
    { r: 1.5 },
  );
});

// ---------------------------------------------------------------- the way back
/** where he leaves them below, on the way from the yellow house to the school. In the last hour they are still there */
const CORNERS: [n: number, mark: string, dx: number, dz: number, line: string][] = [
  [30, 'lindgate', 0.5, 0.5, "You stay here, Merle. You're *facing* the way back."],
  [4, 'mid', 0.6, 0.4, "Don't let anybody turn you over."],
  [19, 'schoolgate', -0.5, 0.4, "It's only till I'm done."],
];
const lying = (n: number): Place | null => {
  const c = CORNERS.find((k) => k[0] === n);
  return c ? [c[2], 0, c[3]] : null;
};
hidden(['grade-six', 'somebody-elses-house'], (s) => {
  if (!CARDS.length) return;
  const w = s.w;
  for (const [n, mark, dx, dz, line] of CORNERS) {
    const p = w.marks[mark];
    if (!p || flag('trail.' + n) || has(card(n))) continue;
    const at = V(p[0] + dx, w.phys.height(p[0] + dx, p[2] + dz) + 0.1, p[2] + dz),
      id = 'cards leave ' + n;
    let on = false;
    /* he only thinks of it once he is alone down there */
    s.hook(() => {
      if (s.w !== w || flag('trail.' + n)) return;
      const want = E.player.a?.id === 'toby' && calm(s) && Math.hypot(E.player.pos.x - at.x, E.player.pos.z - at.z) < 2.2;
      if (want === on) return;
      on = want;
      if (!on) return w.unuse(id);
      w.use(
        id,
        at,
        'Leave a card here',
        () => {
          w.unuse(id);
          setFlag('trail.' + n);
          const m = E.player.a!;
          m.do('low');
          A.sfx('cards', { v: 0.6 });
          s.bg(
            s.wait(0.55).then(() => {
              lay(n, at.x, at.z);
              s.bark(m.id, line);
            }),
          );
        },
        { r: 1.6 },
      );
    });
  }
  /** it stays where he put it, for the rest of the evening */
  function lay(n: number, x: number, z: number) {
    const g = make(n);
    if (!g) return;
    g.position.set(x, w.phys.height(x, z) + 0.012, z);
    w.scene.add(g);
  }
  for (const [n, mark, dx, dz] of CORNERS) if (flag('trail.' + n) && w.marks[mark]) lay(n, w.marks[mark][0] + dx, w.marks[mark][2] + dz);
});
function make(n: number) {
  const f = FINDS.get(card(n));
  if (!f) return null;
  const g = object(f);
  g.rotation.set(-Math.PI / 2, 0, 0.4 + n);
  return g;
}
hidden('facing-the-front', (s) => {
  const w = s.w;
  let k = 0;
  for (const [n, mark] of CORNERS) {
    if (!FINDS.has(card(n))) continue;
    const m = w.marks[flag('trail.' + n) ? mark : 'schoolgate'],
      o = lying(n)!;
    if (!m) continue;
    /* the ones he did not leave at a corner fell out of his pocket at the gate */
    const x = m[0] + (flag('trail.' + n) ? o[0] : -0.9 - 0.25 * k++),
      z = m[2] + (flag('trail.' + n) ? o[2] : 0.7 + 0.2 * k);
    drop(s, card(n), [x, under(w, x, z, w.phys.height(x, z) + 0.7, 1) ?? w.phys.height(x, z), z], {
      yaw: 0.4 + n,
      tilt: -Math.PI / 2,
      then() {
        const left = CORNERS.filter((c) => !has(card(c[0]))).length;
        if (!flag('trail.' + n)) return;
        const a = E.player.a as Actor;
        s.bark(a.id, left === 2 ? 'Face up. On a corner.' : left === 1 ? "He's left a *trail*." : 'They all point the same way. They point home.');
      },
    });
  }
});
/* and when everybody sits at one table */
hidden('everybodys-home', (s) => {
  if (!CORNERS.every((c) => has(card(c[0])) && flag('trail.' + c[0])) || flag('trail.told')) return;
  soon(
    s,
    () => {
      const toby = s.get('toby') as Actor | undefined;
      if (!toby?.root.visible) return;
      setFlag('trail.told');
      s.bg(
        (async () => {
          await surely(s, 'toby', "You've got Merle. Where did you get Merle?", { to: E.player.a!, after: 0.4 });
          const june = s.get('june') as Actor | undefined;
          if (june?.root.visible) await surely(s, 'june', 'On the corner. Facing home.', { to: toby, after: 0.6 });
          await surely(s, 'toby', 'You *followed* them.', { to: june ?? E.player.a!, after: 0.2 });
        })(),
      );
    },
    { still: 3, when: () => !!(s.get('toby') as Actor | undefined)?.root.visible },
  );
});

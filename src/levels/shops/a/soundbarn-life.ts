// What people can do in Sound Barn. Lines for the owner (`corinne`) are said only if somebody has put her there.
// `soundbarnLife(s, 'mon' | 'wed' | 'sat', { skip: ['soundbarn.blanks'] })` leaves out what the scene wants to do itself.
import type { Dir } from '../../../story/director';
import type { BarnObj } from '../soundbarn';
import type { Shop } from '../shell';
import { E } from '../../../core/engine';
import { A, type Loop } from '../../../core/audio';
import { SONGS } from '../../../core/songs';
import { rng, TAU } from '../../../core/util';
import { ui } from '../../../ui/ui';
import { bed, F, fit, grime, hands, headset, here, hush, nearest, peek, polite, remark, sitDown, snd, tell, type Day3, type Pt } from './parts';
import { Pile, type Card } from './panels';
import { cover, RECORDS, type Rec } from './records';

/** a cassette in its case, as somebody has labelled it. '#1f5c46' the paper, then the lines on it */
const tape =
  (bg: string, fg: string, by: string, title: string, small = ''): Pt =>
  (g, w, h) => {
    g.fillStyle = '#d8dcdc';
    g.beginPath();
    g.roundRect(0, 0, w, h, 14);
    g.fill();
    g.fillStyle = bg;
    g.fillRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
    grime(g, w, h, 0.6, by.length + title.length);
    /* the window with the two hubs */
    g.fillStyle = 'rgba(20,16,14,.88)';
    g.beginPath();
    g.roundRect(w * 0.24, h * 0.62, w * 0.52, h * 0.2, 8);
    g.fill();
    for (const x of [0.36, 0.64]) {
      g.fillStyle = '#e8e4dc';
      g.beginPath();
      g.arc(w * x, h * 0.72, h * 0.062, 0, TAU);
      g.fill();
      g.fillStyle = '#1c1816';
      for (let i = 0; i < 6; i++) g.fillRect(w * x + Math.cos((i * TAU) / 6) * h * 0.05 - 2, h * 0.72 + Math.sin((i * TAU) / 6) * h * 0.05 - 2, 4, 4);
    }
    g.fillStyle = fg;
    fit(g, by, w / 2, h * 0.17, w * 0.8, h * 0.13, F.mk);
    fit(g, title, w / 2, h * 0.36, w * 0.8, h * 0.17, F.mk);
    if (small) fit(g, small, w / 2, h * 0.51, w * 0.78, h * 0.08, F.mk);
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.beginPath();
    g.moveTo(w * 0.05, h * 0.05);
    g.lineTo(w * 0.4, h * 0.05);
    g.lineTo(w * 0.16, h * 0.95);
    g.lineTo(w * 0.05, h * 0.95);
    g.fill();
  };
/** the shoebox on the counter */
const LOCAL = (when: Day3): Card[] => [
  { art: tape('#1f5c46', '#e8d8a0', 'Consolidated Pep Band', 'Quills Up', 'live, gym, 3 windows'), under: 'Brass. So much brass.' },
  { art: tape('#2c4a6c', '#f8ecd0', 'Kyle L.', 'Songs From My Truck', 'Vol. 1'), under: 'There is no Vol. 2. We talked.' },
  { art: tape('#e8e0cc', '#2a3a6a', 'Helmi Aho', 'Reads the Weather', '1979'), under: '' },
  { art: tape('#e8e0cc', '#6a2a3a', 'Lempi Aho', 'Reads the Weather', '1979'), under: 'A different 1979.' },
  when === 'mon'
    ? { art: tape('#c8382c', '#fdf3dc', 'T. Maki', 'Song About a Frog', 'other side: (Again)'), under: '40¢. He asked for fifty.' }
    : when === 'wed'
      ? { art: tape('#c8382c', '#fdf3dc', 'T. Maki', 'Song About a Frog', 'other side: (Again)'), under: 'Not for sale.' }
      : { art: tape('#c8382c', '#fdf3dc', 'T. Maki', 'Song About a Frog', 'SOLD OUT. He’s making more.'), under: '75¢. It’s called demand.' },
  {
    art: tape('#d8b050', '#3a1c10', 'Mrs. H. Nyholm', 'Kindly Remove Your Hats', 'at the Vista organ'),
    under: 'Taped during a matinee. You can hear the popcorn.',
  },
  { art: tape('#a8b8c8', '#1c2430', 'Capt. Lund', 'Every Boat I Ever Owned', 'side A of 6'), under: 'He gets sad around the fourth one.' },
  { art: tape('#f0e8d8', '#3a2c4a', 'First Lutheran Choir', 'Still Needs an Alto', ''), under: 'You can hear exactly where.' },
  {
    art: tape('#e8e4dc', '#8a8478', '', '', ''),
    under: when === 'sat' ? 'No name. It has moved to the front since Monday.' : 'No name. No price either.',
  },
];
const sleeve = (r: Rec): Card => ({ art: cover(r), under: r.says });
/** the songs of this game, as sleeves for the booth */
const COLOURS: Rec['c'][] = [
  ['#2f5a6a', '#e8dcc0', '#1c3a44'],
  ['#c8482c', '#f4e0b0', '#5a1c14'],
  ['#e8b85a', '#7a3a1c', '#4a2410'],
  ['#1c2030', '#e870a0', '#48c0d0'],
  ['#4a6a3a', '#f0e4c0', '#24341c'],
  ['#7a4a6a', '#f0d0c0', '#3a2034'],
];
const ARTS: Rec['art'][] = ['boat', 'people', 'sun', 'lines', 'pines', 'face', 'waves', 'fish', 'road', 'house'];
const booked = () =>
  Object.entries(SONGS as Record<string, any>)
    /* the tunes of the machines in the arcade have no record */
    .filter(([, x]) => x.style !== 'cabinet')
    .map(([id, x], i) => ({
      id,
      rec: {
        by: x.by,
        title: x.title,
        year: x.year ?? 1970,
        art: ARTS[i % ARTS.length],
        c: COLOURS[i % COLOURS.length],
        price: '',
        says: x.note || '',
      } as Rec,
    }));

export function soundbarnLife(s: Dir, when: Day3 = 'mon', opt: { skip?: string[] } = {}) {
  const S = s.w.obj.soundbarn as Shop | undefined;
  if (!S?.room) return;
  const o = S.obj as BarnObj & Record<string, any>,
    has = (id: string) => here(s, id),
    near = (x: number, y: number, z: number) => S.at(x, y, z);
  o.dress(when);
  polite(s, S);

  // ---- the bins
  let flips = 0;
  nearest(
    s,
    S,
    o.bins.map((q) => q.p),
    (i) => `Flip through “${o.bins[i].name}”`,
    async (i) => {
      const n = 7 + (i % 3),
        from = (i * 5) % RECORDS.length,
        l = Array.from({ length: n }, (_, k) => RECORDS[(from + k * (1 + (i % 3))) % RECORDS.length]);
      let last = 0;
      await hands(s, new Pile(l.map(sleeve), { w: 404, h: 404, leave: 'Leave it', seen: (k) => (last = k) }));
      flips++;
      if (flips === 1)
        await remark(s, {
          june: has('toby')
            ? [
                ['toby', 'Is that one good?'],
                ['me', 'It’s Corinne’s bin. She thinks that one’s good.'],
              ]
            : [['me', 'I could live in here. I’d need a hot plate.']],
          toby: [['toby', `“${l[last].title}.” That’s a good name for a dog.`]],
          dez: [['dez', 'She files by feeling. You can’t look anything up. I hate it. I love it.']],
        });
    },
    { id: 'soundbarn.bins', r: 1.05 },
  );

  // ---- the record that ended a while ago
  let lifted = false;
  s.side(
    o.deck.p,
    'Lift the needle',
    async () => {
      o.deck.lift(!o.deck.up);
      const it = s.w.inter.find((x) => x.id === 'soundbarn.deck');
      if (it) it.label = o.deck.up ? 'Put the needle back' : 'Lift the needle';
      if (lifted || !o.deck.up) return;
      lifted = true;
      await s.wait(0.9);
      if (has('corinne')) return void (await tell(s, 'corinne', 'Huh. I thought that was my head.'));
      await remark(s, {
        june: [['me', 'That’s been going since lunch.']],
        toby: [['toby', 'Now I can hear my ears.']],
        dez: [['dez', 'Thirty-three and a third clicks a minute. You get used to it.']],
      });
    },
    { again: true, r: 1.05, id: 'soundbarn.deck' },
  );

  // ---- the booth
  async function choose() {
    const l = booked(),
      now = Math.max(
        0,
        l.findIndex((x) => x.id === o.booth.now),
      ),
      k = await hands(
        s,
        new Pile(
          l.map((x) => ({ art: cover(x.rec, false), under: x.rec.says })),
          { w: 404, h: 404, take: 'Play it', leave: 'Not now', start: now },
        ),
      );
    if (k >= 0) o.booth.play(l[k].id);
  }
  s.side(
    o.booth.p,
    'Try the listening booth',
    async () => {
      const a = E.player.a;
      let off = () => {},
        loud = () => {},
        un = () => {},
        sung = '';
      /* what is being sung in your ears, for as long as nobody talks to you */
      const words = s.hook(() => {
        const l = s.line || s.modal ? '' : o.booth.line();
        if (l === sung) return;
        sung = l;
        if (l) ui.sub('', '', `*${l}*`);
        else if (!s.line) ui.subOff();
      });
      try {
        await sitDown(s, o.booth.seat, {
          up: 'Take them off',
          f: async () => {
            off = headset(a);
            await s.wait(0.35);
            o.booth.shut(true);
            await s.wait(0.55);
            loud = hush();
            un = s.side(o.booth.panel, 'Choose a record', choose, { again: true, r: 1.3, id: 'soundbarn.choose' });
            await choose();
          },
        });
      } finally {
        words();
        if (sung && !s.line) ui.subOff();
        un();
        off();
        loud();
        o.booth.stop();
        o.booth.shut(false);
      }
    },
    { again: true, r: 1.15, id: 'soundbarn.booth' },
  );

  // ---- on the counter
  s.side(
    o.blanks.p,
    'Look at the blank tapes',
    () =>
      peek(s, { from: near(2.42, 1.52, -5.72), look: o.blanks.p, fov: 36, range: 0.7, hold: 8 }, () =>
        remark(s, {
          june: [
            ['me', when === 'wed' ? 'She’s out of sixties.' : 'Dollar seventy-nine. Two forty-nine. Three dollars. Three-twelve with the tax.'],
            [
              'me',
              when === 'wed'
                ? 'Half the school wants that microphone.'
                : 'The chrome one is so quiet you can hear yourself think you can’t afford it.',
            ],
          ],
          toby: [
            ['toby', 'They’re *empty* and they cost money?'],
            ['june', 'That’s the part you pay for.'],
          ],
          dez: [['dez', 'Chrome’s two dollars of tape and a dollar of box.']],
        }),
      ),
    { again: true, r: 0.95, id: 'soundbarn.blanks' },
  );
  s.side(
    o.flyer,
    'Read the flyer',
    () =>
      s.doc({
        kind: 'typed',
        title: 'Sounds of My Town',
        body: [
          'State tape contest.',
          'One side of one tape. No bands. No covers. Tell us what it sounds like there.',
          'Entries by midnight, October 31.',
          'First prize: a real microphone.',
        ],
      }),
    { again: true, r: 0.8, id: 'soundbarn.flyer' },
  );
  s.side(
    o.local,
    'Look through the local tapes',
    async () => {
      await hands(s, new Pile(LOCAL(when), { w: 470, h: 310, leave: 'Leave it' }));
      await remark(s, {
        june:
          when === 'wed'
            ? [['me', 'She put a card on his. “Not for sale.”']]
            : has('toby') && when === 'sat'
              ? [
                  ['toby', 'Mine’s *sold out*.'],
                  ['me', 'There was one, Toby.'],
                  ['toby', 'Sold out is sold out.'],
                ]
              : has('toby')
                ? [
                    ['toby', 'Did anybody buy mine?'],
                    ['me', 'Not yet.'],
                    ['toby', 'Did anybody *look* at it?'],
                  ]
                : [['me', 'Mr. Peltier says the weather ones are both right.']],
        toby:
          when === 'sat'
            ? [
                ['toby', 'Mine’s *sold out*.'],
                ['june', 'There was one, Toby.'],
                ['toby', 'Sold out is sold out.'],
              ]
            : [['toby', 'Mine’s right behind the weather.']],
        dez: when === 'wed' ? [['dez', 'She’s had offers. She told me.']] : [['dez', 'I have the truck one. The muffler comes in on side B.']],
      });
    },
    { again: true, r: 0.8, id: 'soundbarn.local' },
  );

  // ---- a guitar nobody can afford
  s.side(
    near(2.62, 1.3, -6.65),
    'Ask what the guitar costs',
    async () => {
      const n = o.guitar.ask();
      A.sfx('paper', { p: o.guitar.p, v: 0.5 });
      await peek(s, { from: near(2.55, 1.55, -7.45), to: near(2.68, 1.42, -7.85), look: near(2.78, 1.28, -8.6), fov: 38, range: 0.9 }, () =>
        has('corinne')
          ? tell(
              s,
              'corinne',
              n === 1
                ? 'It was eleven-fifty. Then you asked.'
                : n === 2
                  ? 'You’re doing this to yourself.'
                  : n === 3
                    ? 'I’m going to retire on you.'
                    : 'I could do this all day. I have a pen.',
            )
          : remark(s, {
              june: [['me', n === 1 ? 'It said eleven-fifty when we came in.' : 'I have to stop looking at it.']],
              toby: [['toby', n === 1 ? 'It heard you.' : 'It’s doing it on purpose.']],
              dez: [['dez', n === 1 ? 'That’s inflation. In front of my eyes.' : 'At this rate the moon is cheaper by Christmas.']],
            }),
      );
    },
    { again: true, r: 1.0, id: 'soundbarn.guitar' },
  );

  // ---- Dolores
  let heard = 0;
  s.side(
    o.cow.p.clone().add(near(0, -0.1, -0.35).sub(near(0, 0, 0))),
    'Listen to what the cow is listening to',
    async () => {
      const loud = hush(0.12, 0.3),
        l = meadow();
      try {
        await peek(s, { from: near(1.95, 1.32, -1.55), to: near(1.8, 1.26, -1.35), look: near(1.2, 1.02, -0.72), fov: 40, range: 1 }, async () => {
          await s.wait(3.4);
          if (heard++) return void (await s.wait(2));
          await remark(s, {
            june: has('toby')
              ? [
                  ['toby', 'What is it?'],
                  ['me', 'It’s a field.'],
                  ['toby', 'Is it a *good* field?'],
                  ['me', '...Yeah. It is, kind of.'],
                ]
              : [
                  ['me', 'It’s a field.'],
                  ['me', 'Forty-five minutes of a field.'],
                ],
            toby: [
              ['toby', 'There’s another cow in it.'],
              ['june', 'Let me hear.'],
            ],
            dez: [
              ['dez', 'It’s just a field.'],
              ['dez', 'She flips the tape for her. I’ve seen it.'],
            ],
          });
        });
      } finally {
        l.stop(0.5);
        loud();
      }
    },
    { again: true, r: 1.1, id: 'soundbarn.cow' },
  );

  // ---- small stuff
  s.side(
    o.notKey,
    'Take the key',
    async () => {
      A.sfx('pickup', { p: o.notKey, v: 0.6, r: 1.5 });
      await s.wait(0.5);
      snd(o.tapes, 0.5, (d, t) => {
        for (let i = 0; i < 6; i++) A.nz(d, t + i * 0.13, 0.03, 0.4, { f: 2600 + (i % 2) * 700, q: 4 });
      });
      await s.wait(1.1);
      await remark(s, {
        june: [['me', 'It isn’t the key.']],
        toby: [
          ['toby', 'It isn’t the key.'],
          ['june', 'It’s *written* on it.'],
          ['toby', 'I thought that was a trick.'],
        ],
        dez: [['dez', 'It’s not the key. I respect that.']],
      });
    },
    { r: 0.95, id: 'soundbarn.key' },
  );
  s.side(
    o.demo.clone().add(near(0, 0.1, 1.2).sub(near(0, 0, 0))),
    'Press the demo button',
    async () => {
      /* five cheerful notes on a machine with a dying transformer */
      snd(o.demo, 0.5, (d, t) => {
        [72, 76, 79, 84, 79].forEach((m, i) => {
          const f = 440 * Math.pow(2, (m - 69) / 12),
            q = 1 - i * i * 0.022;
          for (const k of [1, 2.01])
            A.osc(d, t + i * 0.17 * (1 + i * 0.07), f * q * k, i === 4 ? 1.4 : 0.2, 0.2 / k, {
              w: 'square',
              to: i === 4 ? f * q * k * 0.5 : undefined,
            });
        });
        A.nz(d, t + 2.2, 0.05, 0.5, { f: 700 });
      });
      await s.wait(2.5);
      await remark(s, {
        june: [['me', 'She wasn’t kidding.']],
        toby: [['toby', 'It’s tired.']],
        dez: [['dez', 'It’s the transformer. It’s also the shoe she hit it with.']],
      });
    },
    { again: true, r: 1.0, id: 'soundbarn.demo' },
  );
  s.side(
    o.shame,
    'Lift the cloth',
    async () => {
      A.sfx('paper', { p: o.shame, v: 0.6, r: 0.6 });
      snd(o.shame, 0.4, (d, t) => {
        /* it breathes out */
        for (const f of [220, 277, 330, 415]) A.osc(d, t + 0.25, f, 1.5, 0.09, { w: 'sawtooth', a: 0.4, to: f * 0.94 });
      });
      await s.wait(1.7);
      if (has('corinne')) return void (await tell(s, 'corinne', 'Put it back. Slowly. Don’t make eye contact.'));
      await remark(s, {
        june: [['me', 'There are more of them.']],
        toby: [['toby', 'It said *hi*.']],
        dez: [['dez', 'Forty-one accordions a year, she gets. For guitars.']],
      });
    },
    { r: 1.1, id: 'soundbarn.shame' },
  );
  s.side(
    o.rules.clone().add(near(0.62, 0, 0).sub(near(0, 0, 0))),
    'Read the house rules',
    () =>
      s.doc({
        kind: 'hand',
        title: 'House rules',
        body: [
          '1. No whistling along.',
          '2. No “Do you have the one that goes...”',
          '3. Yes, I have the one that goes.',
          '4. If you cry in the booth, that’s what the tissues are for.',
          '5. Returns: no. Regrets: see me.',
          'C. G.',
        ],
      }),
    { again: true, r: 1.0, id: 'soundbarn.rules' },
  );
  let bell = 0;
  s.side(
    o.till.p,
    'Press a button on the register',
    async () => {
      if (bell++ % 2) o.till.shut();
      else {
        o.till.ring();
        await s.wait(0.8);
        if (has('corinne')) await tell(s, 'corinne', bell < 2 ? 'That’s a no sale. Story of my October.' : 'You’re paying for the ribbon.');
      }
    },
    { again: true, r: 0.8, id: 'soundbarn.till' },
  );
  const sw = near(4.18, 1.2, -0.62);
  let on = true;
  s.side(
    sw,
    'Flip the light switch',
    () => {
      on = !on;
      A.sfx('switch', { p: sw });
      for (const k of ['bins', 'counter', 'door'] as const) o.lamps[k].on = on;
    },
    { again: true, r: 0.95, id: 'soundbarn.switch' },
  );
  for (const id of opt.skip || []) s.w.unuse(id);
}
/** forty-five minutes of a field */
function meadow(): Loop {
  return bed(
    'meadow',
    11,
    (L, R, sr) => {
      const r = rng(45);
      let a = 0,
        b = 0;
      for (let i = 0; i < L.length; i++) {
        /* wind that comes and goes, always the same distance away */
        const t = i / sr,
          k = 0.5 + 0.3 * Math.sin((t / 11) * TAU) + 0.2 * Math.sin((t / 11) * TAU * 3 + 1);
        a += ((r() * 2 - 1) * 0.6 - a) * 0.05;
        b += ((r() * 2 - 1) * 0.6 - b) * 0.05;
        L[i] = a * k * 0.5;
        R[i] = b * k * 0.5;
      }
      const put = (t0: number, d: number, pan: number, f: (t: number) => number) => {
        const n0 = Math.floor(t0 * sr);
        for (let i = 0; i < d * sr; i++) {
          const v = f(i / sr),
            k = (n0 + i) % L.length;
          L[k] += v * (1 - pan);
          R[k] += v * pan;
        }
      };
      /* two bells that graze, one low, one a bit further off */
      const bell = (t: number, f: number, v: number, pan: number) =>
        put(
          t,
          0.5,
          pan,
          (q) =>
            v *
            (Math.sin(q * f * TAU) * Math.exp(-q * 11) +
              0.6 * Math.sin(q * f * 1.47 * TAU) * Math.exp(-q * 16) +
              0.4 * Math.sin(q * f * 2.31 * TAU) * Math.exp(-q * 24)),
        );
      for (const [t, v] of [
        [0.4, 0.2],
        [0.72, 0.12],
        [2.1, 0.22],
        [2.38, 0.16],
        [2.9, 0.1],
        [5.2, 0.2],
        [7.9, 0.16],
        [8.15, 0.2],
        [9.7, 0.1],
      ])
        bell(t, 612, v, 0.3);
      for (const [t, v] of [
        [1.4, 0.07],
        [3.9, 0.09],
        [4.15, 0.06],
        [6.6, 0.08],
        [10.2, 0.07],
      ])
        bell(t, 846, v, 0.76);
      /* somebody else, over by the fence */
      put(5.9, 1.7, 0.62, (q) => {
        const e = Math.min(1, q * 5) * Math.min(1, (1.7 - q) * 2.4),
          f = 152 - 34 * Math.max(0, q - 0.35);
        let v = 0;
        for (let k = 1; k < 9; k++) v += (Math.sin(q * f * k * TAU + Math.sin(q * 26) * 0.12 * k) / k) * Math.exp(-Math.pow((f * k - 420) / 330, 2));
        return v * e * 0.13;
      });
    },
    { v: 0.9, bus: 'music' },
  );
}

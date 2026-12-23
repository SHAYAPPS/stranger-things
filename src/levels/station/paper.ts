// Everything at WMRW that is written on something: schedules, postcards, forms, labels, posters.
import { fit, F, missing } from '../../kit/signs';
import { rng, TAU } from '../../core/util';
import { pin, rule, sheet, write, type Sheet } from '../works/kit';
type G = CanvasRenderingContext2D;
const INK = '#2a221a',
  BLUE = '#2a3f7a',
  RED = '#a8301c';
/** Vic's own shelf: four hundred records, sorted by what they are for */
export const DIVIDERS = [
  'Rain',
  'Rain, fast',
  'Kitchen',
  'Driving',
  'Driving, snow',
  'About cars',
  'Not really about cars',
  'Not before 2 a.m.',
  'Too short',
  'Too long',
  'Good side B',
  'Mom',
  'No',
  'Thursdays',
];
/** and the station's own, sorted by Bert */
export const TAGS = ['Polka A-F', 'Polka G-N', 'Polka O-Z', 'More polka', 'Hymns', 'Marches', 'Christmas', 'Sound effects'];
/** postcards from people who heard them at night, when an AM signal bounces off the sky */
export const CARDS: [from: string, text: string[], col: string][] = [
  ['Thunder Bay, Ontario', ['2:10 a.m. Clear as a bell', 'for eleven minutes.', 'Then a preacher.'], '#4a7a8a'],
  ['Tulsa, Oklahoma', ['You said good night, Marrow.', 'Where is Marrow?'], '#c8602f'],
  ['Ore boat, off Whitefish Point', ['You are the only other', 'light on.', '2nd Mate'], '#2f4a6a'],
  ['Trondheim, Norway', ['We have heard one song', 'and one cough.', 'Many thanks.'], '#7a8a5a'],
  ['Marquette, room 214', ["Can't sleep here.", 'Keep talking.'], '#8a5a6a'],
  ['Salina, Kansas', ['Do you take requests?', 'I only get you when', 'it storms.'], '#b8923a'],
];
export const NIGHTS = ['Thu 25 Oct 84', 'request line'];
const card = (g: G, w: number, h: number, i: number) => {
  const [from, l, c] = CARDS[i],
    r = rng(i + 4);
  sheet(g, w, h, '#ece2c8', i + 2);
  rule(g, w * 0.62, 16, 0.1);
  g.strokeStyle = 'rgba(40,30,20,.4)';
  g.beginPath();
  g.moveTo(w * 0.63, 12);
  g.lineTo(w * 0.63, h - 12);
  g.stroke();
  g.fillStyle = c;
  g.fillRect(w - 40, 10, 29, 35);
  g.fillStyle = 'rgba(255,250,230,.75)';
  g.beginPath();
  if (i % 2) g.arc(w - 25.5, 27, 9, 0, 7);
  else {
    g.moveTo(w - 36, 38);
    g.lineTo(w - 26, 18);
    g.lineTo(w - 15, 38);
  }
  g.fill();
  g.strokeStyle = 'rgba(30,30,40,.6)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(w - 50, 34, 16, 0, 7);
  g.stroke();
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    for (let x = 0; x < 30; x++) g.lineTo(w - 34 + x, 25 + k * 6 + 2 * Math.sin(x * 0.5));
    g.stroke();
  }
  write(g, l, 12, 34, 25, 20, w * 0.58, { f: F.mk, c: r() < 0.5 ? BLUE : INK, tilt: 0.02 });
  write(g, [from], 12, h - 18, 0, 13, w * 0.56, { f: F.cp, c: '#5a4a3a' });
  write(g, ['WMRW', 'Marrow', 'Michigan'], w * 0.66, 72, 19, 15, w * 0.32, { f: F.mk, c: INK });
};
const slip =
  (l: string[], c: string, seed: number, px = 21) =>
  (g: G, w: number, h: number) => {
    sheet(g, w, h, c, seed);
    write(g, l, w / 2, h / 2 - ((l.length - 1) * (px + 4)) / 2 + 4, px + 4, px, w - 18, { f: F.mk, c: INK, al: 'center', tilt: 0.02 });
    pin(g, w / 2, 9);
  };
const tab = (t: string, i: number) => (g: G, w: number, h: number) => {
  g.fillStyle = ['#ece0c0', '#e4d4ac', '#f0e6cc'][i % 3];
  g.fillRect(0, 0, w, h);
  g.fillStyle = t === 'Thursdays' ? BLUE : t === 'No' ? RED : INK;
  fit(g, t, w / 2, h / 2 + 2, w - 12, 27, F.mk);
};
const typed = (t: string) => (g: G, w: number, h: number) => {
  g.fillStyle = '#e8e0cc';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = RED;
  g.lineWidth = 3;
  g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = INK;
  fit(g, t, w / 2, h / 2 + 2, w - 14, 21, F.cp, 700);
};
const gig =
  (top: string, big: string[], sub: string[], bg: string, fg: string, art: (g: G, w: number, h: number) => void) => (g: G, w: number, h: number) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    art(g, w, h);
    g.fillStyle = fg;
    fit(g, top, w / 2, h * 0.07, w * 0.86, 19, F.ov, 800);
    big.forEach((t, i) => fit(g, t, w / 2, h * 0.17 + i * h * 0.12, w * 0.9, 44, F.cap));
    sub.forEach((t, i) => fit(g, t, w / 2, h * 0.83 + i * h * 0.06, w * 0.86, 18, F.ov, 700));
    sheetWear(g, w, h);
  };
const sheetWear = (g: G, w: number, h: number) => {
  g.strokeStyle = 'rgba(255,255,255,.14)';
  g.lineWidth = 1;
  for (const y of [h * 0.5]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(w / 2, 0);
  g.lineTo(w / 2, h);
  g.stroke();
};
export type Mood = 'night' | 'day' | 'sat' | 'final' | 'after';
/** what changes from one day to the next is only a different drawing on the same sheet */
export const sheets = (v: Mood): Sheet[] => {
  const late = v === 'sat' || v === 'final' || v === 'after';
  return [
    [
      'sched',
      330,
      430,
      (g, w, h) => {
        g.fillStyle = '#1f3b38';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffb454';
        fit(g, 'WMRW 1310', w / 2, 40, w * 0.8, 46, F.cap);
        g.fillStyle = '#efe6cf';
        fit(g, 'what is on', w / 2, 74, w * 0.6, 20, F.ov, 700);
        (
          [
            ['6', 'Bert in the Morning'],
            ['10', 'Swap Shop'],
            ['12', 'Noon News, and Who Died'],
            ['1', 'Polka Hour (it is two)'],
            ['3', 'Farm, Fish and Frost'],
            ['4', 'After School'],
            ['7', 'Hockey, if there is any'],
            ['9', 'Loon Hour'],
            ['10', 'Quiet Music'],
            ['12', 'Dead Air, with Vic'],
          ] as const
        ).forEach(([a, b], i) => {
          const y = 112 + i * 31;
          g.fillStyle = '#ffb454';
          fit(g, a, 44, y, 40, 22, F.ov, 800, 'right');
          g.fillStyle = i === 9 ? '#ffb454' : '#efe6cf';
          fit(g, b, 60, y, w - 76, 21, F.ov, 700, 'left');
        });
      },
    ],
    [
      'guest',
      560,
      360,
      (g, w, h) => {
        sheet(g, w, h, '#f0e8d4', 5);
        const q = g.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
        q.addColorStop(0, 'rgba(60,40,20,0)');
        q.addColorStop(0.5, 'rgba(60,40,20,.5)');
        q.addColorStop(1, 'rgba(60,40,20,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 11; i++) {
          rule(g, 18, 50 + i * 28, w / 2 - 40, 'rgba(60,80,140,.3)', 1);
          rule(g, w / 2 + 22, 50 + i * 28, w / 2 - 40, 'rgba(60,80,140,.3)', 1);
        }
        g.fillStyle = INK;
        fit(g, 'Our guests', w / 4, 24, 200, 24, F.cap);
        write(g, ['The Ahlgrens, Escanaba. So clean!'], 20, 66, 0, 17, 230, { f: F.mk, c: BLUE });
        write(g, ['B. Ahlgren. It is NOT clean'], 20, 94, 0, 15, 230, { f: F.mk, c: '#7a3a8a' });
        write(g, ['The Lutheran Ladies. Nice mugs.'], 20, 150, 0, 16, 230, { f: F.mk, c: INK });
        write(g, ['Father Paul. Where is the washroom?'], 20, 206, 0, 15, 230, { f: F.mk, c: BLUE });
        write(g, ['Outside, Father. B.'], 20, 234, 0, 16, 200, { f: F.mk, c: RED });
        write(g, ['Toby Maki, 9. I pressed ONE button'], w / 2 + 24, 66, 0, 16, 230, { f: F.mk, c: '#3a6a4a' });
        write(g, ['It was the wrong one. V.S.'], w / 2 + 24, 94, 0, 15, 220, { f: F.mk, c: INK });
        write(g, ['(off the air Sept 14, 15 and 16)'], w / 2 + 24, 122, 0, 14, 220, { f: F.mk, c: RED });
        if (v === 'after')
          write(g, ['Toby Maki, 9. Can I press it again', 'W. Calloway, 11. It was no trouble.'], w / 2 + 24, 178, 28, 16, 230, {
            f: F.mk,
            c: '#3a6a4a',
          });
      },
    ],
    ...CARDS.map((_, i) => ['card' + i, 214, 138, (g, w, h) => card(g, w, h, i)] as Sheet),
    [
      'reach',
      440,
      300,
      (g, w, h) => {
        sheet(g, w, h, '#e4dcc0', 9);
        const P = [w * 0.44, h * 0.4];
        g.fillStyle = 'rgba(110,160,170,.65)';
        g.beginPath();
        g.moveTo(w * 0.3, h * 0.36);
        g.bezierCurveTo(w * 0.36, h * 0.24, w * 0.5, h * 0.22, w * 0.6, h * 0.36);
        g.bezierCurveTo(w * 0.54, h * 0.36, w * 0.5, h * 0.34, w * 0.44, h * 0.38);
        g.bezierCurveTo(w * 0.4, h * 0.36, w * 0.36, h * 0.38, w * 0.3, h * 0.36);
        g.fill();
        g.strokeStyle = 'rgba(168,48,28,.4)';
        for (const R of [40, 80, 130]) {
          g.beginPath();
          g.arc(P[0], P[1], R, 0, 7);
          g.stroke();
        }
        const T: [number, number, string][] = [
          [0.4, 0.17, 'Thunder Bay'],
          [0.3, 0.86, 'Tulsa'],
          [0.17, 0.7, 'Salina'],
          [0.72, 0.33, 'a boat'],
          [0.95, 0.12, 'Norway!'],
          [0.62, 0.72, 'somebody in a truck'],
        ];
        T.forEach(([x, y, t], i) => {
          g.strokeStyle = '#a8301c';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(P[0], P[1]);
          g.lineTo(x * w, y * h);
          g.stroke();
          pin(g, x * w, y * h, ['#b8301c', '#2f5a8a', '#3f7a50'][i % 3], 5);
          write(g, [t], x * w + (x > 0.8 ? -10 : 9), y * h + 2, 0, 16, 150, { f: F.mk, c: INK, al: x > 0.8 ? 'right' : 'left' });
        });
        pin(g, P[0], P[1], '#ffb454', 7);
        g.fillStyle = INK;
        fit(g, 'How far we get at night', w * 0.5, h - 16, w * 0.8, 22, F.mk);
      },
    ],
    ['swap0', 176, 124, slip(['TRADE', 'snow tires for', 'an accordion.', 'Or the other way.'], '#f2e6a8', 3, 19)],
    ['swap1', 176, 124, slip(['FREE ORGAN', 'You move it.', 'You keep it.'], '#d8e4d0', 4, 22)],
    ['swap2', 176, 124, slip(['LOST: loon.', 'Plastic. Answers', 'to Gerald.', 'Halvorsen'], '#ecc8b0', 5, 19)],
    [
      'log',
      300,
      400,
      (g, w, h) => {
        sheet(g, w, h, '#ece6d2', 6);
        g.fillStyle = INK;
        fit(g, 'WMRW Program Log', w / 2, 26, w * 0.8, 21, F.cp, 700);
        for (let i = 0; i < 13; i++) rule(g, 16, 62 + i * 25, w - 32, 'rgba(40,60,50,.3)', 1);
        rule(g, 16, 44, w - 32);
        write(
          g,
          [
            '12:00  On. V.S.',
            '12:04  Side A, all of it',
            '12:31  Line 1. Lou. Bread.',
            ' 1:00  Weather. It is dark.',
            ' 1:12  Dead air, 20 sec.',
            '       (on purpose)',
            ' 1:40  CB. Windrow. Road dry.',
            ' 2:15  Line 2. The nurse.',
            ' 2:40  Side B',
          ],
          18,
          58,
          25,
          16,
          w - 36,
          { f: F.cp, c: BLUE, wt: 700 },
        );
        g.strokeStyle = 'rgba(110,66,30,.4)';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(w * 0.74, h * 0.82, 38, 0.4, 6);
        g.stroke();
      },
    ],
    [
      'form',
      320,
      420,
      (g, w, h) => {
        sheet(g, w, h, '#f2eee2', 7, 0.08);
        g.fillStyle = '#23406a';
        g.fillRect(0, 0, w, 44);
        g.fillStyle = '#f2eee2';
        fit(g, 'Northern Lakes College', w / 2, 23, w * 0.84, 22, F.cap);
        const q = (t: string, y: number, a: string, c = BLUE) => {
          write(g, [t], 16, y, 0, 12, w - 32, { f: F.ov, wt: 700, c: '#4a5464' });
          rule(g, 16, y + 30, w - 32, 'rgba(40,60,90,.4)', 1);
          write(g, [a], 20, y + 20, 0, 18, w - 40, { f: F.mk, c });
        };
        q('Name', 62, 'Vic Sorensen');
        q('What do you want to study?', 104, 'Radio');
        q('Work experience', 146, 'Nights');
        write(g, ['Tell us about somebody who has made', 'you who you are, and how. (300 words)'], 16, 196, 15, 12, w - 32, {
          f: F.ov,
          wt: 700,
          c: '#4a5464',
        });
        for (let i = 0; i < 6; i++) rule(g, 16, 246 + i * 24, w - 32, 'rgba(40,60,90,.35)', 1);
        if (late)
          write(g, ['There was a woman who called', 'every Thursday. I never asked', 'what for. I would now.'], 20, 237, 24, 17, w - 40, {
            f: F.mk,
            c: BLUE,
          });
        else {
          write(g, ['My'], 20, 237, 0, 18, 80, { f: F.mk, c: BLUE });
          rule(g, 18, 236, 34, BLUE, 3);
          write(g, ['Nobody has'], 20, 261, 0, 18, 200, { f: F.mk, c: BLUE });
          rule(g, 18, 260, 110, BLUE, 3);
        }
        write(g, ['Mail by November 1'], w / 2, h - 16, 0, 14, w * 0.7, { f: F.ov, wt: 800, c: RED, al: 'center' });
      },
    ],
    [
      'calls',
      220,
      284,
      (g, w, h) => {
        sheet(g, w, h, '#f2e6a8', 8);
        g.fillStyle = INK;
        fit(g, 'Who calls', w / 2, 24, w * 0.8, 25, F.mk);
        write(
          g,
          ['1   Lou, bakery.', '    Ask about his knee.', '2   The nurse.', "    Don't ask her name.", 'CB  Windrow, plow.', '    Talks in weather.'],
          14,
          56,
          25,
          17,
          w - 26,
          { f: F.mk, c: BLUE },
        );
        rule(g, 14, 212, w - 28, RED, 2);
        write(g, ['Thursdays'], 14, 232, 0, 20, w - 26, { f: F.mk, c: RED });
        write(g, [v === 'after' ? 'Linnea. Any day.' : ''], 14, 260, 0, 18, w - 26, { f: F.mk, c: BLUE });
      },
    ],
    [
      'smile',
      160,
      120,
      (g, w, h) => {
        sheet(g, w, h, '#ecc8b0', 9);
        write(g, ['SMILE.', 'They can hear it.', 'Bert'], w / 2, 26, 24, 20, w - 14, { f: F.mk, c: INK, al: 'center' });
        write(g, ["they can't. V."], w / 2, 100, 0, 15, w - 20, { f: F.mk, c: BLUE, al: 'center' });
      },
    ],
    [
      'dead',
      260,
      356,
      (g, w, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#141c34');
        q.addColorStop(1, '#5a2f4a');
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#ffb454';
        for (let i = 0; i < 6; i++) {
          g.lineWidth = 5;
          g.beginPath();
          g.arc(w / 2, h * 0.52, 14 + i * 16, -2.6, -0.54);
          g.stroke();
        }
        g.fillStyle = '#e8dcc0';
        g.fillRect(w / 2 - 3, h * 0.5, 6, h * 0.22);
        fit(g, 'Dead Air', w / 2, h * 0.14, w * 0.86, 48, F.cap);
        fit(g, 'with Vic Sorensen', w / 2, h * 0.79, w * 0.86, 24, F.ov, 700);
        fit(g, 'midnight to six on 1310', w / 2, h * 0.88, w * 0.8, 18, F.ov, 600);
      },
    ],
    [
      'gig0',
      260,
      356,
      gig(
        'One night only (again)',
        ['Dale Harju', 'and the Pelicans'],
        ['VFW Hall, Saturday the 18th', 'Fish at five. Loud at eight.'],
        '#d9a441',
        '#23180e',
        (g, w, h) => {
          g.fillStyle = '#2f5a5a';
          g.beginPath();
          g.arc(w / 2, h * 0.58, 74, 0, 7);
          g.fill();
          g.fillStyle = '#f0e6cc';
          g.beginPath();
          g.ellipse(w * 0.45, h * 0.6, 34, 24, 0.2, 0, 7);
          g.fill();
          g.beginPath();
          g.arc(w * 0.56, h * 0.5, 15, 0, 7);
          g.fill();
          g.fillStyle = '#c8502f';
          g.beginPath();
          g.moveTo(w * 0.6, h * 0.48);
          g.lineTo(w * 0.86, h * 0.56);
          g.quadraticCurveTo(w * 0.68, h * 0.64, w * 0.59, h * 0.53);
          g.fill();
          g.fillStyle = '#23180e';
          g.beginPath();
          g.arc(w * 0.575, h * 0.49, 3, 0, 7);
          g.fill();
        },
      ),
    ],
    [
      'gig1',
      260,
      356,
      gig('Dance', ['The Copper', 'Range Four'], ['Town Hall, November 8', 'There are five of them.'], '#7a2f2a', '#f0dcb0', (g, w, h) => {
        for (let i = 0; i < 5; i++) {
          const x = w * (0.16 + i * 0.17);
          g.fillStyle = ['#e8b84a', '#d8e0cc', '#e8b84a', '#d8e0cc', '#c8602f'][i];
          g.fillRect(x - 13, h * 0.53, 26, h * 0.2);
          g.beginPath();
          g.arc(x, h * 0.485, 13, 0, 7);
          g.fill();
          g.fillStyle = '#23180e';
          g.fillRect(x - 14, h * 0.44, 28, 6);
          for (let k = 0; k < 5; k++) g.fillRect(x - 11, h * 0.57 + k * 8, 22, 3);
        }
      }),
    ],
    [
      'danger',
      300,
      200,
      (g, w, h) => {
        g.fillStyle = '#efe6cf';
        g.fillRect(0, 0, w, h);
        g.fillStyle = RED;
        g.fillRect(0, 0, w, 62);
        g.fillStyle = '#efe6cf';
        fit(g, 'DANGER', w / 2, 34, w * 0.8, 46, F.ov, 800);
        g.fillStyle = INK;
        fit(g, '4,000 volts', w / 2, 92, w * 0.84, 42, F.ov, 800);
        fit(g, 'Turn it off. Then wait.', w / 2, 134, w * 0.86, 22, F.ov, 700);
        fit(g, 'Then wait some more.', w / 2, 164, w * 0.86, 22, F.ov, 700);
      },
    ],
    [
      'txlog',
      270,
      350,
      (g, w, h) => {
        sheet(g, w, h, '#dce4d4', 10);
        g.fillStyle = INK;
        fit(g, 'Transmitter log, October', w / 2, 24, w * 0.86, 18, F.cp, 700);
        for (let i = 0; i < 12; i++) rule(g, 12, 60 + i * 25, w - 24, 'rgba(40,60,50,.35)', 1);
        write(
          g,
          [
            '11 p.m.  4.0 kV   ok',
            '12       4.0      ok',
            ' 1       4.0      ok',
            ' 2       4.0      ok',
            ' 3:12    dipped. Came back.',
            ' 4       4.0      ok',
            ' 3:12    dipped. Not me.',
            ' 3:12    again',
            ' 3:12    again. V.S.',
          ],
          14,
          54,
          25,
          15,
          w - 26,
          { f: F.cp, c: BLUE, wt: 700 },
        );
        write(g, ['Ghosts are not', 'a fault code. Bert'], w - 14, h - 54, 24, 17, 170, { f: F.mk, c: RED, al: 'right' });
      },
    ],
    [
      'bert0',
      180,
      150,
      slip(
        v === 'night'
          ? ['VIC.', 'Who ate', 'my pasty.', 'Bert']
          : v === 'day'
            ? ['VIC.', 'I am not', 'finished about', 'the pasty. Bert']
            : ['VIC.', 'I brought', 'two today.', 'Bert'],
        '#f0e2b0',
        11,
        22,
      ),
    ],
    ['bert1', 180, 110, slip(['Back door sticks.', 'Be nice to it.'], '#f0e2b0', 12, 20)],
    ['wash', 180, 110, slip(['WASHROOM', 'Pull twice. Wait.', 'Pull once.'], '#f0e2b0', 13, 19)],
    ...DIVIDERS.map((t, i) => ['div' + i, 196, 42, tab(t, i)] as Sheet),
    ...TAGS.map((t, i) => ['tag' + i, 164, 38, typed(t)] as Sheet),
    [
      'sleep',
      130,
      196,
      (g, w, h) => {
        g.fillStyle = '#2a3a5a';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#e8d49a';
        g.beginPath();
        g.arc(w * 0.5, h * 0.6, 34, 0, 7);
        g.fill();
        g.fillStyle = '#2a3a5a';
        g.beginPath();
        g.arc(w * 0.62, h * 0.55, 30, 0, 7);
        g.fill();
        g.fillStyle = '#efe6cf';
        fit(g, 'Sleep', w / 2, 28, w * 0.8, 36, F.cap);
        fit(g, 'in Ten Easy Nights', w / 2, 58, w * 0.86, 15, F.ov, 700);
        fit(g, 'Dr. H. Lund', w / 2, h - 18, w * 0.7, 14, F.ov, 700);
      },
    ],
    [
      'founder',
      320,
      236,
      (g, w, h) => {
        g.fillStyle = '#e8dcc0';
        g.fillRect(0, 0, w, h);
        const q = g.createLinearGradient(0, 14, 0, h - 44);
        q.addColorStop(0, '#c8b088');
        q.addColorStop(1, '#a88a60');
        g.fillStyle = q;
        g.fillRect(14, 14, w - 28, h - 58);
        g.fillStyle = '#5a4428';
        g.fillRect(14, h - 74, w - 28, 30);
        g.fillStyle = '#6a5234';
        g.fillRect(40, h - 120, 130, 50);
        g.fillStyle = '#c8b088';
        for (let i = 0; i < 3; i++) g.fillRect(54 + i * 38, h - 108, 22, 18);
        g.strokeStyle = '#5a4428';
        g.lineWidth = 2;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(240 + s * 14, h - 72);
          g.lineTo(240, 22);
          g.stroke();
        }
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.moveTo(240 - 13 + i * 1.4, h - 74 - i * 15);
          g.lineTo(240 + 13 - i * 1.5, h - 84 - i * 15);
          g.stroke();
        }
        for (const x of [188, 200, 211]) {
          g.fillStyle = '#4a3620';
          g.fillRect(x - 4, h - 92, 8, 22);
          g.beginPath();
          g.arc(x, h - 97, 4.5, 0, 7);
          g.fill();
        }
        g.fillStyle = INK;
        fit(g, 'First day on the air. It rained.', w / 2, h - 22, w * 0.84, 17, F.cp, 700);
      },
    ],
    [
      'missing',
      270,
      360,
      (g, w, h) => {
        g.drawImage((missing() as any).image, 0, 0, w, h);
      },
    ],
    ...(['84', '85', '86'] as const).map(
      (y, i) =>
        [
          'yr' + i,
          96,
          42,
          (g, w, h) => {
            g.fillStyle = '#b8301c';
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#f4ead4';
            fit(g, "'" + y, w / 2, h / 2 + 2, w * 0.8, 30, F.ov, 800);
          },
        ] as Sheet,
    ),
    [
      'thu',
      190,
      120,
      (g, w, h) => {
        sheet(g, w, h, '#f0e6cc', 14);
        g.fillStyle = BLUE;
        g.fillRect(0, 0, w, 20);
        write(g, NIGHTS, w / 2, 48, 28, 25, w - 16, { f: F.mk, c: INK, al: 'center' });
        rule(g, 14, 98, w - 28);
      },
    ],
    [
      'eats',
      200,
      74,
      (g, w, h) => {
        g.fillStyle = '#f2e6a8';
        g.fillRect(0, 0, w, h);
        write(g, ['EATS TAPE.', 'Keep a pencil.'], w / 2, 24, 28, 25, w - 14, { f: F.mk, c: RED, al: 'center' });
      },
    ],
    [
      'patch',
      256,
      150,
      (g, w, h) => {
        g.fillStyle = '#1f3b4a';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffb454';
        fit(g, 'WMRW', w / 2, h * 0.42, w * 0.9, 84, F.cap);
        g.fillStyle = '#efe6cf';
        fit(g, 'thirteen-ten', w / 2, h * 0.82, w * 0.7, 26, F.mk);
      },
    ],
    [
      'news',
      290,
      380,
      (g, w, h) => {
        sheet(g, w, h, '#ddd6c4', 15);
        g.fillStyle = INK;
        fit(g, 'Marrow Current', w / 2, 28, w * 0.9, 36, F.cap);
        rule(g, 12, 50, w - 24, INK, 2);
        const l =
          v === 'night'
            ? ['BOY, 9,', 'MISSING']
            : v === 'day'
              ? ['TOWN LOOKS', 'FOR TOBY']
              : v === 'sat'
                ? ['LIGHTS OUT', 'ON LANTERN NIGHT']
                : v === 'final'
                  ? ['CLOCKS GO', 'BACK TONIGHT']
                  : ['EVERYBODY', 'IS HOME'];
        l.forEach((t, i) => fit(g, t, w / 2, 80 + i * 36, w * 0.88, 38, F.ov, 800));
        g.fillStyle = '#8a8272';
        g.fillRect(14, 142, w * 0.52, 100);
        const r = rng(4);
        g.fillStyle = 'rgba(40,34,26,.55)';
        for (let i = 0; i < 34; i++)
          g.fillRect(
            i < 14 ? w * 0.6 : i % 2 ? w * 0.52 : 14,
            i < 14 ? 146 + i * 7 : 254 + Math.floor((i - 14) / 2) * 7,
            (i < 14 ? w * 0.36 : w * 0.44) * r.r(0.8, 1),
            3,
          );
        g.fillStyle = INK;
        fit(g, 'Lake down nine feet', w * 0.27, h - 42, w * 0.44, 15, F.ov, 800);
      },
    ],
    [
      'hours',
      220,
      130,
      (g, w, h) => {
        g.fillStyle = '#efe6cf';
        g.fillRect(0, 0, w, h);
        write(g, ['OPEN', 'also when it', 'looks closed'], w / 2, 34, 32, 34, w - 16, { f: F.ov, wt: 800, c: RED, al: 'center' });
      },
    ],
    [
      'wires',
      340,
      250,
      (g, w, h) => {
        sheet(g, w, h, '#e8eee4', 16);
        g.strokeStyle = BLUE;
        g.lineWidth = 2.4;
        for (let i = 0; i < 12; i++) rule(g, 0, i * 22, w, 'rgba(60,120,160,.18)', 1);
        const box = (x: number, y: number, t: string, c = BLUE) => {
          g.strokeStyle = c;
          g.strokeRect(x, y, 78, 32);
          write(g, [t], x + 39, y + 17, 0, 15, 72, { f: F.mk, c, al: 'center' });
        };
        box(16, 28, 'generator');
        box(130, 28, 'old panel');
        box(130, 112, 'dam?', RED);
        for (const [i, t] of ['Main St', 'church', 'tower'].entries()) {
          box(248, 14 + i * 56, t);
          g.beginPath();
          g.moveTo(208, 44);
          g.bezierCurveTo(232, 44, 226, 30 + i * 56, 248, 30 + i * 56);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(94, 44);
        g.lineTo(130, 44);
        g.moveTo(169, 112);
        g.lineTo(169, 60);
        g.stroke();
        write(g, ['who wrote "sorry"???', 'check grounds TWICE'], 16, 198, 26, 20, 240, { f: F.mk, c: RED });
      },
    ],
    [
      'onair',
      256,
      88,
      (g, w, h) => {
        g.fillStyle = '#5a0c06';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffe4d0';
        fit(g, 'On air', w / 2, h / 2 + 4, w * 0.84, 62, F.cap);
      },
    ],
    [
      'vend',
      256,
      470,
      (g, w, h) => {
        g.fillStyle = '#efe2c4';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#a83a2c';
        g.fillRect(0, h * 0.42, w, h * 0.26);
        g.fillStyle = '#1f3b4a';
        g.beginPath();
        g.ellipse(w * 0.46, h * 0.25, 62, 26, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.62, h * 0.24);
        g.quadraticCurveTo(w * 0.72, h * 0.2, w * 0.7, h * 0.13);
        g.lineTo(w * 0.78, h * 0.12);
        g.quadraticCurveTo(w * 0.82, h * 0.22, w * 0.68, h * 0.28);
        g.fill();
        g.beginPath();
        g.moveTo(w * 0.77, h * 0.115);
        g.lineTo(w * 0.93, h * 0.135);
        g.lineTo(w * 0.77, h * 0.145);
        g.fill();
        g.fillStyle = '#efe2c4';
        for (let i = 0; i < 12; i++) g.fillRect(w * 0.28 + (i % 6) * 17, h * 0.235 + Math.floor(i / 6) * 12, 5, 5);
        g.fillStyle = '#c8301c';
        g.beginPath();
        g.arc(w * 0.74, h * 0.125, 4, 0, 7);
        g.fill();
        g.fillStyle = '#efe2c4';
        fit(g, 'Loon Pop', w / 2, h * 0.55, w * 0.88, 74, F.cap);
        g.fillStyle = '#a83a2c';
        fit(g, 'ice cold  35c', w / 2, h * 0.76, w * 0.8, 34, F.ov, 800);
        g.fillStyle = 'rgba(90,40,20,.8)';
        fit(g, 'orange  grape  birch  lime', w / 2, h * 0.88, w * 0.86, 20, F.ov, 700);
      },
    ],
    [
      'dialface',
      512,
      128,
      (g, a, h) => {
        const q = g.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#ffdc94');
        q.addColorStop(1, '#f0a850');
        g.fillStyle = q;
        g.fillRect(0, 0, a, h);
        g.fillStyle = '#3a2008';
        for (let i = 0; i <= 10; i++) {
          const x = 26 + i * 46;
          g.fillRect(x - 1.5, 62, 3, 26);
          if (i % 2 === 0) fit(g, String(530 + i * 107), x, 38, 60, 24, F.ov, 800);
          for (let k = 1; k < 5; k++) g.fillRect(x + k * 9.2, 72, 1.5, 14);
        }
        fit(g, 'kilocycles', a / 2, 106, 200, 18, F.ov, 700);
        g.fillStyle = '#c8301c';
        g.fillRect(26 + ((1310 - 530) / 1070) * 460 - 2, 54, 4, 42);
      },
    ],
  ];
};
/** the blackboard in the live room. Drawn new whenever something is written on it */
export const RULES = ['It counts us.', 'Warm lights lie.', 'It hates bells.', "Don't sit down."];
export class Board {
  c = document.createElement('canvas');
  /** how much of each rule stands there, 0..1 */
  k = [0, 0, 0, 0];
  notes: string[] = [];
  wiped = false;
  onDraw: () => void = () => 0;
  constructor() {
    this.c.width = 768;
    this.c.height = 512;
  }
  draw() {
    const g = this.c.getContext('2d')!,
      w = 768,
      h = 512;
    chalk(g, w, h);
    const r = rng(9);
    if (this.wiped)
      for (let i = 0; i < 16; i++) {
        g.strokeStyle = `rgba(226,232,224,${0.03 + 0.03 * r()})`;
        g.lineWidth = 44;
        g.beginPath();
        const y = 40 + i * 30;
        g.moveTo(20 + r() * 60, y);
        g.quadraticCurveTo(w / 2, y + 50 * (r() - 0.5), w - 30 - r() * 80, y + 16);
        g.stroke();
      }
    g.fillStyle = 'rgba(232,228,216,.78)';
    this.notes.forEach((t, i) => fit(g, t, 46, 92 + i * 66, w - 90, 40, F.mk, 400, 'left'));
    RULES.forEach((t, i) => {
      const k = this.k[i];
      if (k <= 0) return;
      const y = 92 + i * 110;
      g.save();
      g.beginPath();
      g.rect(0, y - 60, 40 + (w - 60) * k, 116);
      g.clip();
      g.fillStyle = '#ece8da';
      fit(g, String(i + 1), 62, y, 60, 62, F.mk, 400, 'center');
      const s = fit(g, t, 122, y, w - 160, 54, F.mk, 400, 'left');
      void s;
      /* chalk skips over the grain */
      g.fillStyle = '#2c3f38';
      for (let q = 0; q < 240; q++) g.fillRect(40 + r() * (w - 80), y - 34 + r() * 66, r.r(1, 3), 1);
      g.restore();
    });
    this.onDraw();
  }
}
export function chalk(g: CanvasRenderingContext2D, a: number, h: number, c = '#2c3f38') {
  g.fillStyle = c;
  g.fillRect(0, 0, a, h);
  const r = rng(5);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(220,230,222,${0.012 + r() * 0.03})`;
    g.lineWidth = 12 + r() * 34;
    g.beginPath();
    const x = r() * a,
      y = r() * h;
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 260, y + (r() - 0.5) * 60);
    g.stroke();
  }
}
void TAU;

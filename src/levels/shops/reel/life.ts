// What there is to do in Second Reel, and what is different on Monday, Wednesday and Saturday.
// Everything here is optional: it never sets a goal, and it works whether or not Tina is standing at the counter.
import type { Dir } from '../../../story/director';
import { E } from '../../../core/engine';
import { fav } from '../../../play/state';
import { F, fit } from '../../../kit/signs';
import { A } from '../../../core/audio';
import { card, quick, snd, type Day, type Pt } from '../common-b';
import { leaf, wrapText } from '../leaf';
import type { Shop } from '../shell';
import { BoxShelf } from './browse';
import { cover } from './covers';
import { SHELVES } from './films';
import type { ReelObj } from './index';
import { loanTag, paper, PICK, TODAY } from './paper';
/** a membership card, written by whoever it belongs to, with a remark by Tina in red */
const member =
  (no: number, name: string, film: string, why: string, note: string): Pt =>
  (g, w, h) => {
    card('', { ruled: true, bg: '#f4ecd2', seed: no })(g, w, h);
    g.fillStyle = '#8c2f24';
    fit(g, 'SECOND REEL', w * 0.07, h * 0.1, w * 0.45, h * 0.085, F.ov, 800, 'left');
    fit(g, 'No. ' + no, w * 0.93, h * 0.1, w * 0.3, h * 0.085, F.ov, 800, 'right');
    const row = (l: string, t: string, y: number, px: number, f = F.mk) => {
      g.fillStyle = 'rgba(60,40,30,.75)';
      g.font = `600 ${h * 0.042}px ${F.ov}`;
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillText(l, w * 0.07, y - h * 0.075);
      g.fillStyle = '#24304a';
      fit(g, t, w * 0.07, y - h * 0.02, w * 0.86, px, f, 400, 'left');
    };
    row('Name', name, h * 0.33, h * 0.11);
    row('Favorite film', film, h * 0.52, h * 0.092);
    row('Why', why, h * 0.7, h * 0.076);
    g.save();
    g.translate(w * 0.5, h * 0.87);
    g.rotate(-0.025);
    g.fillStyle = '#b3261e';
    fit(g, note, 0, 0, w * 0.86, h * 0.088, F.mk);
    g.restore();
  };
const CARDS: Pt[] = [
  member(1, 'W. Pelto', '', '', 'Made out June 2. Never picked up.'),
  member(3, 'Ray Maki. And June. And TOBY', 'The Moose Took the Ferry', 'I have not seen it yet', 'It’s always out! I’m sorry! T.'),
  member(4, 'Fern', 'The Wrong Umbrella', 'He gives it back.', 'Eleven times. So has she.'),
  member(7, 'Desmond', 'Not enough data', 'Ask me at fifty.', 'He counts them. He’s at 31.'),
  member(9, 'Otto Brandt', 'Know Your Gulls', 'It is accurate.', 'Says my sign costs 4 cents a night.'),
  member(12, 'Armand Peltier', 'How to Hang a Door', 'It ends when it says.', 'Took one back. It ran a minute over.'),
  member(16, 'Helmi Aho', 'Miss Ellery Learns to Skate', 'Ask my sister. No, don’t.', 'Mondays.'),
  member(17, 'Lempi Aho', 'Miss Ellery Learns to Skate', 'She has seen it, I expect.', 'Tuesdays. I don’t say a word.'),
  member(21, 'Dwight Hale, Mayor', 'The Mayor Is a Goose', 'Balanced.', 'Asked me to take it out of the window.'),
  member(24, 'T. Rautio', 'Any with a haircut in it', 'They never get it right.', 'Brings the popcorn bag back. Ironed.'),
  member(30, 'Gil', 'The Helicopter Was His Brother’s', 'For training.', 'Cried. Said it was the popcorn.'),
];
/** what has come through the slot since June */
const RETURNS: Pt = (g, w, h) => {
  card('', { ruled: true, bg: '#f1e8cc', seed: 9 })(g, w, h);
  g.fillStyle = '#8c2f24';
  fit(g, 'Things returned here since June', w / 2, h * 0.09, w * 0.84, h * 0.062, F.mk);
  const L: [string, string][] = [
    ['Tapes', '1,204'],
    ['Tapes that are ours', '1,198'],
    ['Left mitten, red', '1'],
    ['Sandwich, tuna, labeled “tuna”', '1'],
    ['Library book. Walked it over.', '1'],
    ['Library book. Same one.', '1'],
    ['Five dollars. “For last time.”', '1'],
    ['Key. Say what it opens.', '1'],
    ['Shoe. Finally.', '1'],
    ['Somebody’s birthday. No name.', '1 tape'],
  ];
  L.forEach(([a, b], i) => {
    const y = h * (0.21 + i * 0.066);
    g.fillStyle = '#2a2a3a';
    fit(g, a, w * 0.08, y, w * 0.68, h * 0.05, F.mk, 400, 'left');
    fit(g, b, w * 0.93, y, w * 0.2, h * 0.05, F.mk, 400, 'right');
  });
  g.fillStyle = '#b3261e';
  g.font = `400 ${h * 0.04}px ${F.mk}`;
  g.textAlign = 'center';
  wrapText(
    g,
    'The birthday one is on the shelf behind me. There’s cake and nobody I know. Please come and get it.',
    w / 2,
    h * 0.905,
    w * 0.88,
    h * 0.046,
  );
};
const PHOTO: Pt = (g, w, h) => {
  g.fillStyle = '#efe8d4';
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w * 0.05, h * 0.06);
  const W = w * 0.9,
    H = h * 0.88;
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#2f2d2a');
  q.addColorStop(0.55, '#7a756a');
  q.addColorStop(1, '#4a463e');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  /* the screen, and the hill behind it */
  g.fillStyle = '#26241f';
  g.beginPath();
  g.moveTo(0, H * 0.6);
  g.quadraticCurveTo(W * 0.3, H * 0.44, W * 0.6, H * 0.54);
  g.quadraticCurveTo(W * 0.8, H * 0.58, W, H * 0.5);
  g.lineTo(W, H * 0.7);
  g.lineTo(0, H * 0.7);
  g.fill();
  g.fillStyle = '#17150f';
  g.fillRect(W * 0.2, H * 0.44, W * 0.02, H * 0.2);
  g.fillRect(W * 0.78, H * 0.44, W * 0.02, H * 0.2);
  g.fillStyle = '#e9e5d8';
  g.fillRect(W * 0.17, H * 0.1, W * 0.66, H * 0.37);
  g.fillStyle = 'rgba(60,56,48,.55)';
  g.beginPath();
  g.ellipse(W * 0.46, H * 0.3, W * 0.05, H * 0.09, 0, 0, 7);
  g.ellipse(W * 0.58, H * 0.29, W * 0.045, H * 0.085, 0, 0, 7);
  g.fill();
  g.fillStyle = '#57534a';
  g.fillRect(0, H * 0.64, W, H * 0.36);
  /* posts with a loudspeaker each */
  for (const x of [0.07, 0.93]) {
    g.fillStyle = '#1c1a16';
    g.fillRect(W * x, H * 0.52, W * 0.012, H * 0.32);
    g.fillRect(W * (x - 0.018), H * 0.53, W * 0.048, H * 0.06);
  }
  /* the car, the number on its door, and who sits on it */
  g.fillStyle = '#cfcabb';
  g.beginPath();
  g.roundRect(W * 0.17, H * 0.71, W * 0.66, H * 0.16, H * 0.05);
  g.fill();
  g.beginPath();
  g.roundRect(W * 0.4, H * 0.6, W * 0.33, H * 0.14, H * 0.05);
  g.fill();
  g.fillStyle = '#3a3730';
  g.beginPath();
  g.roundRect(W * 0.43, H * 0.625, W * 0.125, H * 0.09, H * 0.02);
  g.roundRect(W * 0.575, H * 0.625, W * 0.125, H * 0.09, H * 0.02);
  g.fill();
  g.beginPath();
  g.arc(W * 0.29, H * 0.88, H * 0.062, 0, 7);
  g.arc(W * 0.71, H * 0.88, H * 0.062, 0, 7);
  g.fill();
  g.fillStyle = '#24211c';
  fit(g, '14', W * 0.55, H * 0.8, W * 0.1, H * 0.1, F.ov, 800);
  const x = W * 0.27,
    y = H * 0.71;
  g.fillStyle = '#e8e2d2';
  g.beginPath();
  g.moveTo(x - W * 0.026, y);
  g.lineTo(x - W * 0.018, y - H * 0.13);
  g.lineTo(x + W * 0.018, y - H * 0.13);
  g.lineTo(x + W * 0.03, y);
  g.fill();
  g.fillRect(x - W * 0.012, y - H * 0.02, W * 0.012, H * 0.1);
  g.fillRect(x + W * 0.008, y - H * 0.02, W * 0.012, H * 0.09);
  g.fillStyle = '#d2b296';
  g.beginPath();
  g.arc(x, y - H * 0.172, H * 0.042, 0, 7);
  g.fill();
  g.fillStyle = '#26221c';
  g.beginPath();
  g.arc(x, y - H * 0.186, H * 0.045, Math.PI * 0.95, Math.PI * 2.05);
  g.arc(x + W * 0.03, y - H * 0.16, H * 0.02, 0, 7);
  g.arc(x - W * 0.03, y - H * 0.16, H * 0.02, 0, 7);
  g.fill();
  g.restore();
  g.fillStyle = 'rgba(120,90,40,.12)';
  g.fillRect(0, 0, w, h);
};
const PHOTOBACK: Pt = (g, w, h) => {
  card(['', '1961. Tina, 6.', 'Car fourteen.', 'She has seen it nineteen times.', ''], { bg: '#a8855a', fg: '#3f2b1a', k: 0.6, rim: '#8a6a44' })(
    g,
    w,
    h,
  );
};
const who = () => E.player.a?.id ?? '';
/** the voice of whoever is playing; `any` for everybody else */
const line = (l: Record<string, string>): string => l[who()] ?? l.any;
export interface ReelLife {
  /** take everything away again (not needed at the end of a scene) */
  off(): void;
}
/**
 * Fill the shop for one afternoon. `wally`: has her father written on the tag? Left out, it is asked of the story of the Peltos.
 * The poster, the ladder, the chair and the can that the story carries about are only put where they start; scenes move them.
 */
export function reelLife(s: Dir, when: Day, o: { wally?: boolean } = {}): ReelLife {
  const w = s.w,
    S = w.obj.reel as Shop | undefined;
  if (!S) return { off() {} };
  const X = S.obj as unknown as ReelObj,
    P = paper(),
    wally = o.wally ?? fav('pelto') >= 2,
    offs: (() => void)[] = [],
    side = (...a: Parameters<Dir['side']>) => offs.push(s.side(...a));
  /* ---- what is different today */
  P.again('today', card(TODAY[when], { bg: when === 'wed' ? '#f4ead0' : '#ffe27a', fg: '#8c2f24', tape: true }));
  P.again('tina', cover(PICK[when]));
  P.again('tag', loanTag(when === 'sat' && wally));
  X.prop(when === 'mon');
  X.photo(when === 'mon' ? 'wall' : when === 'wed' ? 'away' : 'up');
  X.popcorn.on(when !== 'wed');
  X.tv.show(when === 'wed' ? 'fish' : 'reel');
  X.poster.visible = false;
  X.ladder(false);
  X.chair(false);
  /* ---- the shelves */
  for (const q of X.shelves)
    side(
      q.p,
      `Look through “${SHELVES[q.id]}”`,
      async () => {
        const seen = await s.mini(new BoxShelf(q.id, when));
        if (when === 'sat' && q.id === 'car' && seen.includes('moose') && !quick(s) && who())
          await s.say(who(), line({ toby: 'It’s in. It’s *in*.', june: 'She kept it for him.', any: 'It says his name.' }), { after: 0.2 });
      },
      { r: 1.5, h: 0, again: true, id: 'reel shelf ' + q.id },
    );
  /* ---- the snail */
  side(
    X.snail.p,
    'Feed the snail',
    async () => {
      const t = X.snail.go();
      if (!quick(s)) await s.wait(t + 0.6);
    },
    { r: 1.6, again: true, id: 'reel snail' },
  );
  /* ---- popcorn */
  if (when !== 'wed')
    side(
      X.popcorn.p,
      'Make popcorn',
      async () => {
        X.popcorn.pop();
        if (!quick(s)) await s.wait(9);
      },
      { r: 1.6, again: true, id: 'reel popcorn' },
    );
  side(X.loan, 'Read the tag', () => leaf(s, [loanTag(when === 'sat' && wally)], 300, 420), { r: 1.2, again: true, id: 'reel tag' });
  /* ---- the box of cards */
  side(X.cards, 'Look through the cards', () => leaf(s, CARDS, 640, 400), { r: 1.35, again: true, id: 'reel cards' });
  side(
    X.returns,
    'Read the list',
    async () => {
      await leaf(s, [RETURNS], 460, 600);
    },
    { r: 1.3, again: true, id: 'reel returns' },
  );
  /* ---- the photograph */
  if (when !== 'wed')
    side(
      X.photoAt,
      when === 'mon' ? 'Look behind the picture' : 'Look at the picture',
      () => leaf(s, when === 'mon' ? [PHOTOBACK, PHOTO] : [PHOTO, PHOTOBACK], 620, 420),
      { r: 1.5, again: true, id: 'reel photo' },
    );
  /* ---- the set */
  const tapes = when === 'wed' ? ['fish'] : ['reel', 'fish'];
  let last = tapes[0];
  if (tapes.length > 1)
    side(
      X.tv.p,
      'Change the tape',
      () => {
        snd('tapeout', X.tv.p, 0.6);
        X.tv.show(null);
        s.bg(
          (async () => {
            await s.wait(0.9);
            snd('tape', X.tv.p, 0.6);
            await s.wait(0.5);
            last = tapes[(tapes.indexOf(last) + 1) % 2];
            X.tv.show(last);
          })(),
        );
      },
      { r: 1.5, again: true, id: 'reel tape' },
    );
  /* ---- the fitting stool */
  side(
    [S.at(2.7, 0.5, -1.72).x, S.at(0, 0.5, 0).y, S.at(2.7, 0.5, -1.72).z],
    'Measure your foot',
    async () => {
      snd('squeak', S.at(2.7, 0.2, -1.72), 0.5);
      if (quick(s) || !who()) return;
      await s.wait(0.5);
      await s.say(
        who(),
        line({
          june: 'Six and a half. Same as in June.',
          toby: 'Two and a half! I was a *two*!',
          dez: 'Eight. The left one is eight and a quarter.',
          any: 'Still the same feet.',
        }),
      );
    },
    { r: 1.3, id: 'reel foot' },
  );
  /* ---- on its own: a tape through the slot, a loudspeaker that hums, posters that are looked at */
  const hum = s.loop('hum', { p: X.hum, v: 0 }),
    loud = when === 'sat' && wally ? 0 : 0.35;
  let next = 14 + Math.random() * 16,
    here = false;
  offs.push(
    s.hook((dt) => {
      const q = w.here === S.zone;
      if (q !== here) hum.vol((here = q) ? loud : 0, 0.5);
      if (!here || (next -= dt) > 0) return;
      next = 60 + Math.random() * 60;
      X.drop();
      A.sfx('door', { p: X.returns, v: 0.16, r: 1.7 });
      s.bg(s.wait(0.5).then(() => snd('tape', X.returns, 0.55)));
    }),
  );
  return {
    off() {
      offs.forEach((f) => f());
      hum.vol(0, 0.2);
    },
  };
}

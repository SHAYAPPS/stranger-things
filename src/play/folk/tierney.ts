// ROSALIND TIERNEY, 20, who was walking down Old County Road 9 in October of 1963 and never told anybody what she was called. She has no body in town.
// There are only her things, and somebody who has kept one of them ready: DELLA SAVELA, 49, Ideal Cleaners. In 1963 it was her first week.
// What Della will not say: that it was only a button, that she could have sewn it on while the girl waited, and that she told her Saturday.
//
// fav('tierney')  1  Wednesday: June has asked whose the red coat is, and has seen the ticket. Or Saturday, when Toby asks
//                 2  Saturday: Toby has dialled the number in the notebook, and her sister answered. The call itself is in src/play/phone.ts
// tierney.toby    Della has told Toby about the coat, and there is a telephone in the door of the cleaner's
// tierney.name    set by the call: she has a name, also in the credits
// tierney.ticket  Della has written it on the ticket
// pie.della       Toby has his box from her
// della.wren      Wren was in the booth
// Things to find: `tierney-notebook`, a page with a number and no name beside it, a strip from the photo booth and half a ticket, No. 413.
// Whoever has not found it by Saturday gets it from Della. The painters `strip` and `notes` can be used for anything else of hers.
import type { Dir } from '../../story/director';
import { FINDS, define, show } from '../finds';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { PI, rng, TAU, V } from '../../core/util';
import { thing } from '../../story/kit';
import { F, fit } from '../../kit/signs';
import { plain } from '../../actors/cast';
import { advance, fav, flag, has, keep, season, setFlag } from '../state';
import { phone } from '../phone';
import { converse, type Talk } from '../talk';
import { LIGHTS, neighbours, type Ctx } from './who';
import { asker, baked, follow, gives, hold, once, scene, walkingOff, wear } from './kit-a';
import { smock } from './cloth-a';
import * as T from './things-a';
type G = CanvasRenderingContext2D;
/** the number, with no name beside it */
export const NUMBER = '555-0136';

// ---------- four pictures for a quarter
const MOODS = ['proud', 'cross', 'tongue', 'laugh'] as const;
/** one picture out of the booth: she fills it from the shoulders up */
function booth(g: G, x: number, y: number, s: number, mood: (typeof MOODS)[number]) {
  const e = (cx: number, cy: number, rx: number, ry: number, c: string, r = 0) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, r, 0, TAU);
      g.fill();
    },
    l = (w: number, c: string, ...p: number[][]) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      p.forEach((q, i) => (q.length > 2 ? g.quadraticCurveTo(q[0], q[1], q[2], q[3]) : i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.stroke();
    };
  g.save();
  g.beginPath();
  g.rect(x, y, s, s);
  g.clip();
  g.translate(x, y);
  g.scale(s / 100, s / 100);
  /* the curtain */
  g.fillStyle = '#77776f';
  g.fillRect(0, 0, 100, 100);
  for (let i = 0; i < 9; i++) {
    const q = g.createLinearGradient(i * 11.4, 0, i * 11.4 + 11.4, 0);
    q.addColorStop(0, 'rgba(20,20,18,.55)');
    q.addColorStop(0.5, 'rgba(210,210,200,.22)');
    q.addColorStop(1, 'rgba(20,20,18,.5)');
    g.fillStyle = q;
    g.fillRect(i * 11.4, 0, 11.5, 100);
  }
  const lean = { proud: 0, cross: -0.05, tongue: 0.16, laugh: -0.2 }[mood],
    dx = { proud: 0, cross: 1, tongue: 5, laugh: -9 }[mood],
    dy = { proud: 0, cross: 3, tongue: 2, laugh: -2 }[mood];
  g.translate(50 + dx * 0.4, 100);
  g.rotate(lean * 0.25);
  g.translate(-50, -100);
  /* the ponytail, wherever it has got to */
  if (mood === 'laugh') l(13, '#24221f', [58, 34], [92, 30, 90, 62], [88, 76, 95, 82]);
  else l(12, '#24221f', [58, 36], [79, 44, 73, 74]);
  /* fleece collar, roll neck, shoulders */
  g.fillStyle = '#6e6a62';
  g.beginPath();
  g.moveTo(2, 100);
  g.quadraticCurveTo(12, 78, 36, 75);
  g.lineTo(64, 75);
  g.quadraticCurveTo(88, 78, 98, 100);
  g.fill();
  for (let i = 0; i < 26; i++) {
    const a = (i / 25) * PI;
    e(50 - Math.cos(a) * 25, 79 + Math.sin(a) * 15 + (i % 2) * 2, 4.6, 4.2, i % 3 ? '#d6d2c6' : '#c4c0b2');
  }
  g.fillStyle = '#a6a294';
  g.beginPath();
  g.moveTo(33, 100);
  g.lineTo(39, 66);
  g.quadraticCurveTo(50, 71, 61, 66);
  g.lineTo(67, 100);
  g.fill();
  l(1, 'rgba(40,38,32,.4)', [39, 71], [50, 76, 61, 71]);
  g.translate(50 + dx * 0.6, 50 + dy);
  g.rotate(lean);
  g.translate(-50, -50);
  /* head, ears, hair */
  e(33.4, 47, 3.4, 5.4, '#b9b5a9');
  e(66.6, 47, 3.4, 5.4, '#b9b5a9');
  e(50, 38, 19.6, 20.6, '#24221f');
  const q = g.createRadialGradient(45, 40, 3, 50, 47, 27);
  q.addColorStop(0, '#ece8dc');
  q.addColorStop(0.75, '#cfcabd');
  q.addColorStop(1, '#a29d90');
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(34, 40);
  g.bezierCurveTo(33, 58, 40, 70.5, 50, 70.5);
  g.bezierCurveTo(60, 70.5, 67, 58, 66, 40);
  g.bezierCurveTo(63, 24, 37, 24, 34, 40);
  g.fill();
  g.fillStyle = '#24221f';
  g.beginPath();
  g.moveTo(33, 42);
  g.bezierCurveTo(33, 20, 67, 19, 67, 42);
  g.bezierCurveTo(65, 33, 60, 31, 57, 30);
  g.bezierCurveTo(50, 36, 42, 36, 37, 33);
  g.bezierCurveTo(35, 36, 34, 39, 33, 42);
  g.fill();
  l(0.8, 'rgba(220,215,200,.35)', [41, 25], [50, 21, 60, 27]);
  /* freckles */
  const r = rng(63);
  for (let i = 0; i < 26; i++) {
    const a = r() < 0.5 ? -1 : 1;
    e(50 + a * (3 + r() * 11), 51 + r() * 7 - 2, 0.55, 0.5, 'rgba(90,82,70,.55)');
  }
  l(1, 'rgba(80,74,64,.6)', [50.5, 47], [52.4, 53, 51, 54.6], [49, 55]);
  /* what she did with the quarter */
  const brow = (k: number, a: number, b: number, c: number) => l(1.7, '#2a2723', [50 + k * 12.5, a], [50 + k * 8, b, 50 + k * 3.6, c]);
  const eye = (k: number, px: number, open = 1) => {
    if (!open) return l(1.5, '#2a2723', [50 + k * 11.4, 46.4], [50 + k * 7.6, 42.6, 50 + k * 3.8, 46.2]);
    e(50 + k * 7.6, 45.4, 4.3, 2.9 * open, '#f4f1e8');
    e(50 + k * 7.6 + px, 45.4, 2.2, 2.3 * Math.min(1, open), '#4a453c');
    e(50 + k * 7.6 + px, 45.4, 1.05, 1.1, '#16140f');
    e(50 + k * 7.6 + px + 0.8, 44.6, 0.6, 0.6, '#fff');
    l(1.2, '#2a2723', [50 + k * 11.8, 45], [50 + k * 7.6, 40.8 + (1 - open) * 3, 50 + k * 3.4, 45]);
  };
  if (mood === 'proud') {
    brow(-1, 39.6, 36.6, 39);
    brow(1, 39.6, 36.6, 39);
    eye(-1, 0);
    eye(1, 0);
    l(1.6, '#5a4640', [45.2, 61.6], [50, 62.6, 54.8, 61.4]);
  } else if (mood === 'cross') {
    brow(-1, 36.6, 34, 37.4);
    brow(1, 36.6, 34, 37.4);
    eye(-1, 2.3, 1.15);
    eye(1, -2.3, 1.15);
    /* cheeks full of air */
    e(37.4, 57, 5.6, 6.2, 'rgba(232,228,216,.9)');
    e(62.6, 57, 5.6, 6.2, 'rgba(214,209,196,.95)');
    e(50, 61.6, 2.4, 1.9, '#5a4640');
  } else if (mood === 'tongue') {
    brow(-1, 40.8, 38.6, 40.6);
    brow(1, 37.4, 33.8, 37);
    eye(-1, 0, 0);
    eye(1, 0.4, 1.1);
    g.fillStyle = '#3a2824';
    g.beginPath();
    g.ellipse(50, 60.4, 6.2, 3.2, 0, 0, PI);
    g.fill();
    g.fillStyle = '#a8928a';
    g.beginPath();
    g.moveTo(46.6, 61);
    g.bezierCurveTo(46.4, 72, 54.6, 72, 54, 61);
    g.fill();
    l(0.8, 'rgba(70,50,46,.6)', [50.4, 62], [50.6, 67]);
    l(1.4, '#5a4640', [43, 59.8], [50, 61.4, 57, 59.8]);
  } else {
    brow(-1, 37.6, 34.4, 37.6);
    brow(1, 37.6, 34.4, 37.6);
    eye(-1, 0, 0);
    eye(1, 0, 0);
    g.fillStyle = '#3a2824';
    g.beginPath();
    g.moveTo(41.4, 57);
    g.quadraticCurveTo(50, 59.4, 58.6, 57);
    g.quadraticCurveTo(57, 68, 50, 68);
    g.quadraticCurveTo(43, 68, 41.4, 57);
    g.fill();
    g.fillStyle = '#f2eee2';
    g.beginPath();
    g.moveTo(42.6, 57.6);
    g.quadraticCurveTo(50, 59.8, 57.4, 57.6);
    g.lineTo(56.4, 60.8);
    g.quadraticCurveTo(50, 62.6, 43.6, 60.8);
    g.fill();
  }
  g.restore();
  /* the flash, and the edges the flash did not get to */
  g.save();
  const v = g.createRadialGradient(x + s * 0.48, y + s * 0.4, s * 0.12, x + s * 0.5, y + s * 0.5, s * 0.76);
  v.addColorStop(0, 'rgba(255,252,240,.2)');
  v.addColorStop(0.55, 'rgba(60,54,44,0)');
  v.addColorStop(1, 'rgba(20,18,14,.62)');
  g.fillStyle = v;
  g.fillRect(x, y, s, s);
  g.restore();
}
/** Lantern Night 1963: a different face in each one. About four times as high as it is wide */
export function strip(g: G, w: number, h: number) {
  g.fillStyle = '#e9e4d4';
  g.fillRect(0, 0, w, h);
  const s = Math.min(w * 0.86, (h - w * 0.07) / 4 - w * 0.07);
  MOODS.forEach((m, i) => booth(g, (w - s) / 2, w * 0.07 + i * (s + w * 0.07), s, m));
}
/** two pages of her notebook, open: the strip and half a ticket on the left, and a number on the right */
export function notes(g: G, w: number, h: number) {
  const r = rng(1963);
  g.fillStyle = '#e6dcc0';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(120,84,40,${r.r(0.01, 0.05)})`;
    g.beginPath();
    g.arc(r() * w, r() * h, r.r(2, 26), 0, 7);
    g.fill();
  }
  g.fillStyle = 'rgba(70,110,150,.3)';
  for (let y = h * 0.14; y < h * 0.96; y += h * 0.062) g.fillRect(0, y, w, 1.6);
  g.fillStyle = 'rgba(180,70,60,.35)';
  g.fillRect(w * 0.575, 0, 1.6, h);
  const q = g.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  q.addColorStop(0, 'rgba(60,40,20,0)');
  q.addColorStop(0.5, 'rgba(60,40,20,.5)');
  q.addColorStop(1, 'rgba(60,40,20,0)');
  g.fillStyle = q;
  g.fillRect(w * 0.44, 0, w * 0.12, h);
  /* what she stuck in */
  g.save();
  g.translate(w * 0.135, h * 0.5);
  g.rotate(-0.045);
  g.shadowColor = 'rgba(40,24,10,.5)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  g.fillStyle = '#e9e4d4';
  g.fillRect(-w * 0.082, -h * 0.45, w * 0.164, h * 0.9);
  g.shadowColor = 'transparent';
  g.translate(-w * 0.082, -h * 0.45);
  strip(g, w * 0.164, h * 0.9);
  g.restore();
  g.save();
  g.translate(w * 0.355, h * 0.72);
  g.rotate(0.1);
  g.shadowColor = 'rgba(40,24,10,.45)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 3;
  g.fillStyle = '#ecc9b4';
  g.fillRect(-w * 0.1, -h * 0.13, w * 0.2, h * 0.26);
  g.shadowColor = 'transparent';
  g.fillStyle = '#7a2a24';
  fit(g, 'IDEAL CLEANERS', 0, -h * 0.085, w * 0.17, h * 0.045, F.ov, 800);
  fit(g, 'No. 413', 0, 0, w * 0.17, h * 0.1, F.ov, 800);
  fit(g, 'KEEP THIS HALF', 0, h * 0.09, w * 0.16, h * 0.036, F.ov, 700);
  g.restore();
  /* in pencil, on the way */
  g.fillStyle = 'rgba(58,54,62,.86)';
  const p = (t: string, x: number, y: number, s: number, m = 0.4) => fit(g, t, w * x, h * y, w * m, h * s, F.mk, 400, 'left');
  p('egg man', 0.29, 0.13, 0.05, 0.18);
  p('Mrs. Burke + dog', 0.29, 0.2, 0.05, 0.18);
  p('2 nuns!!', 0.29, 0.27, 0.05, 0.18);
  p('the milk truck', 0.29, 0.34, 0.05, 0.18);
  p('coat, SAT.', 0.29, 0.47, 0.05, 0.18);
  p('ocean:', 0.61, 0.13, 0.055);
  p("how far?? ask somebody who's been", 0.61, 0.195, 0.05, 0.36);
  p('when it gets bad call', 0.61, 0.42, 0.055, 0.36);
  p(NUMBER, 0.61, 0.53, 0.115, 0.36);
  g.fillStyle = 'rgba(58,54,62,.7)';
  p('she will say come home.', 0.61, 0.66, 0.046, 0.34);
  p('call anyway', 0.61, 0.725, 0.046, 0.34);
}
define({
  id: 'tierney-notebook',
  kind: 'note',
  ep: 7,
  name: 'A notebook, 1963',
  text: 'There is a number in it, and no name beside it. She makes a different face in each picture.',
  hint: 'A red coat has been ready since 1963.',
  ratio: 1.42,
  art: notes,
});
/** has anybody found something of hers with the number in it? The keepsake of 1963 counts too */
const found = () =>
  has('tierney-notebook') ||
  season.found.some((id) => /tierney|1963/i.test(id + (FINDS.get(id)?.name || '')) && /notebook/i.test(id + (FINDS.get(id)?.name || '')));

// ---------- Della
const ticketCard =
  (name = '') =>
  (b: import('../../gfx/builder').Builder) => {
    b.use(T.M.paper(), '#ecc9b4').box(0, -0.062, -0.0012, 0.078, 0.124, 0.0012);
    T.label(b, 'stub413' + name, 0, 0, 0, 0.078, 0.124, (g, w, h) => T.ticket(g, w, h, name));
  };
const whose = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c;
      if (c.day === 'wed') {
        setFlag('poster.cleaners');
        hold(a, 'R', T.hanger, { rx: 0, y: -0.03 });
        await t.say(['della', 'Take a wire one. The wooden ones belong to dead people.', { g: 'offer' }]);
        a.drop('R');
        setFlag('della.hanger');
      }
      await t.say(['me', 'Whose is the red one?'], ['della', 'I wrote the ticket. It was my first week.', { after: 0.3 }]);
      const off = t.held(ticketCard(), { on: 2 });
      await t.say(['me', 'This says 1963.'], [t.or('dez'), "There's no name on it."]);
      off();
      await t.say(
        ['della', "I was new. I didn't like to ask.", { after: 0.6 }],
        ['me', 'Is she coming back for it?'],
        ['della', "It's paid for. It can hang.", { after: 0.4 }],
      );
      advance('tierney', 1);
      if (c.day === 'wed')
        walkingOff(s, a, 4.4, ['dez', 'Twenty-three years. She *dusts* it.'], ['me', "It's only a coat."], ['dez', 'Then why is it in front?']);
    },
    ['dez', 'toby'],
  );
/** Lantern Night: the same booth as in 1963. It goes to every fair in the county, and this year it is standing next to her */
const collar = (c: Ctx) =>
  once(c, 'della.wren', async (t) => {
    await t.say(
      ['della', 'Fix your collar first. You\'ll have it a long time.'], // prettier-ignore
      ['me', 'The collar?'],
      ['della', 'The picture. Four for a quarter. Nobody ever likes the first one.'],
      ['me', "What's wrong with it?"],
      ['della', "They're trying to look nice.", { after: 0.6 }],
    );
  });
const saturday = (c: Ctx): Talk =>
  scene(
    c,
    async (t) => {
      const { s, a } = c;
      if (!flag('pie.della')) {
        await t.say(['della', "Ready Saturday. That's what the ticket says.", { g: 'offer' }], ['me', 'It smells like pie.'], ['della', 'It would.']);
        gives(c);
      }
      if (found())
        await t.say(
          ['me', "I've got a ticket too. It's number four hundred and thirteen."],
          ['della', '...Where did you get that?', { after: 0.2 }],
          ['me', "It was in a notebook. In the lake. It's dry."],
        );
      else {
        await t.say(
          ['me', 'Whose is the red one?'],
          ['della', "Nobody's come for it. Not since 1963."],
          ['me', 'Did you look in the pockets?'],
          ['della', "I always look in the pockets. It's the first thing you learn.", { after: 0.8 }],
          ['della', '...There was this.', { g: 'offer' }],
        );
        await show(s, FINDS.get('tierney-notebook')!, keep('tierney-notebook'));
      }
      await t.hold('della', 1.6, { d: 0.95 });
      await t.say(
        ['della', 'It was a button. I could have done it while she waited.'],
        ['della', 'I said Saturday.', { after: 1 }],
        ['me', "She wasn't waiting. She was at the fair. She went in the booth."],
        ['me', 'You make faces like that when you *aren\'t* waiting.', { after: 0.7 }], // prettier-ignore
        ['me', "There's a phone number."],
        ['della', 'I saw it. I never knew what to say.', { after: 0.4 }],
        ['me', 'I usually say hello.'],
      );
      setFlag('tierney.toby');
      advance('tierney', 1);
      cord(c);
      await t.say(['della', "...You dial. I'll hold the coat."]);
      follow(s, () => dial(c));
    },
    ['june'],
  );
/** the shop's telephone, on a stool by the door, on the longest cord in Marrow. If he puts the receiver back too early, he can come again */
function cord(c: Ctx) {
  const { s, a } = c;
  if (s.w.obj.dellaPhone) return;
  const x = a.pos.x + 0.35,
    z = a.pos.z + 0.75;
  s.w.obj.dellaPhone = thing(s.w, [x, a.pos.y, z], T.phoneOnStool, PI);
  s.w.phys.cyl(x, z, 0.2, 0, 0.9);
  const it = s.w.use('della phone', V(x, a.pos.y + 0.8, z), 'Dial the number', () => void s.bg(dial(c)), { r: 1.7 }),
    off = s.hook(() => {
      it.on = !flag('tierney.name') && !E.cine && !s.modal;
      if (flag('tierney.name')) (off(), s.w.unuse('della phone'));
    });
}
let ringing = false;
async function dial(c: Ctx) {
  if (ringing || flag('tierney.name')) return;
  ringing = true;
  try {
    await phone(c.s, { until: NUMBER, kind: 'desk', note: { text: '', number: NUMBER } } as any);
  } finally {
    ringing = false;
  }
  await converse(c.s, c.a, flag('tierney.name') ? roz(c) : [['della', "It's kept since 1963. It'll keep a minute."]]);
}
const roz = (c: Ctx) =>
  scene(
    c,
    async (t) => {
      advance('tierney', 2);
      await t.say(['me', 'She was called Rosalind. Roz.'], ['della', 'Roz.', { after: 1.1 }]);
      const off = t.held(ticketCard('Rosalind Tierney'), { on: 1 });
      A.sfx('paper', { v: 0.2 });
      await c.s.wait(1.6);
      await t.say(['della', 'There. Now somebody can pick it up.', { after: 1.2 }]);
      off();
      setFlag('tierney.ticket');
    },
    ['june'],
  );

neighbours({
  id: 'della',
  name: 'Della Savela',
  who: 'from the cleaners',
  job: 'Ideal Cleaners. Has a drawer of other people\'s keys and one red coat.', // prettier-ignore
  look: {
    name: 'Della Savela',
    age: 49,
    h: 1.71,
    lod: 0.9,
    skin: '#e8bd9e',
    blush: '#cf8070',
    eye: '#5f7f8a',
    brow: '#4a3a30',
    lips: '#b85a50',
    build: 0.95,
    fem: 0.85,
    nose: 1.1,
    jaw: 1.02,
    seed: 4911,
    hair: { s: 'bobr', c: '#3c2c24', c2: '#94897c' },
    glasses: undefined,
    top: { p: smock('#a9cdbd', '#5f8a7a'), fit: 0.5, collar: 'shirt', collarC: '#dfeae2', hem: -0.24, sleeve: 0.6 },
    pants: { p: plain('#3c4a52'), fit: 0.3 },
    shoes: { c: '#e4ded0', sole: '#b8b0a0', t: 'shoe' },
  },
  c: '#a8d8c4',
  p: 1.0,
  pace: 1.1,
  light: 'cleaners',
  days: {
    mon: { at: [-27.2, -5.5], yaw: PI - 0.35, do: 'fold' },
    wed: { at: [-27.2, -5.5], yaw: PI - 0.35, do: 'fold' },
    fri: { at: [-23.6, -17.7], yaw: 0.35, do: 'watch' },
    sat: { at: [-27.2, -5.5], yaw: PI - 0.35, do: 'stand' },
    satdusk: { at: 'lanes.seat14', do: 'sit' },
    week: { at: [-23.6, -17.7], yaw: 0.35, do: 'watch' },
  },
  /* a tape measure round her neck, and a pincushion on the wrist that is always in the way */
  dress({ s, a, day }) {
    const H = a.look.h,
      J = a.B.J;
    wear(s, a, 'chest', 'tape', (b) => {
      b.use(T.M.paper(), '#f0d060');
      const y = J.chest.y,
        z = 0.108 * H * 0.62;
      for (const k of [1, -1])
        b.tube(
          [
            [k * 0.05, y + 0.145 * (H / 1.7), -0.03],
            [k * 0.074, y + 0.14 * (H / 1.7), 0.02],
            [k * 0.082, y + 0.07, z + 0.022],
            [k * 0.076, y - 0.06, z + 0.034],
            [k * 0.074, y - 0.2 - 0.05 * k, z + 0.03],
          ],
          0.0052,
          4,
        );
    });
  },
  here(c) {
    const { s, day } = c;
    baked(c, T.pieBox);
    if (day === 'mon' || day === 'wed' || day === 'sat') {
      s.w.obj.dellaRack = thing(s.w, [-24.3, 0.14, -5.0], (b) => T.rack(b, { red: true }), PI);
      s.w.phys.box(-24.3, -5.0, 1.62, 0.5, 0, 1.6);
    }
    if (day === 'sat' && flag('tierney.toby')) cord(c);
  },
  talk(c) {
    const n = fav('tierney'),
      me = asker(c);
    switch (c.day) {
      case 'mon':
        return {
          after: ["Check your pockets. I've got a drawer full of other people's keys.", "The red one? Somebody's. That's the trouble with coats."],
          again: 'Check your pockets.',
        };
      case 'wed':
        return {
          talks: n < 1 || !flag('della.hanger') ? [whose(c)] : [],
          after: 'It wants to hang. If you fold it, it remembers.',
          again: 'It can hang.',
        };
      case 'fri':
        return me === 'wren'
          ? { talks: collar(c), after: 'Four for a quarter. Fix your collar.', again: 'Fix your collar.' }
          : { after: "Same booth since '59. I've got six of me in the shop. I look worse every time.", again: 'Four for a quarter.' };
      case 'sat':
        return {
          talks: n < 2 && !flag('tierney.toby') ? [saturday(c)] : [],
          after: n >= 2 ? 'Ready Saturday. I *said* so.' : "It's kept since 1963. It'll keep.",
          again: 'Ready Saturday.',
        };
      case 'satdusk':
        return { after: "That's gravy on your cuff, Chief. Bring it Monday.", again: 'Monday.' };
      case 'week':
        return n >= 2
          ? { after: "Her sister came for the coat. I'd kept it pressed.", again: 'It fit her.' }
          : { after: "Nobody's come for it. I did the button again, though.", again: 'It can hang.' };
    }
    return null;
  },
});
/* the one light on the last night that nobody can see */
LIGHTS.tierney = {
  order: 44,
  who: 'vic',
  story: 'tierney',
  full: 2,
  light: '',
  line: (n = fav('tierney')) => (n >= 2 ? "I've got long distance. A lady in Ironwood. She says hers is on too." : ''),
};
LIGHTS.della = {
  order: 45,
  line: () =>
    fav('tierney') >= 2 ? "Ideal Cleaners. There's a red coat in the window. You can't miss it." : "Ideal Cleaners. The steam's off. The light's on.",
};

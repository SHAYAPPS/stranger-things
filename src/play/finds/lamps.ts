// The lamp without moths, as something to find. Where it stands is in `lamp.ts`; the street, the loft, the Whitlocks, the police and the museum put it up.
// Nobody in the scene says a word about it. Whoever stands still and looks at it for three seconds, in peace, sees it look back: by day it comes on for half
// a second, by night it goes out for half a second, like an eye. Then there is one more page in the counting book Toby began on Monday.
import * as THREE from 'three';
import type { LightDef, World } from '../../core/world';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { PI, smooth, TAU, V } from '../../core/util';
import { has, keep } from '../state';
import { define, FINDS, LIE_IN, ofKind, show, type Find } from './finds';
import { calm, epOf, everywhere, hidden } from './hide';
import { LAMP_NEAR, LAMP_RIDE_HOME, LAMP_STEPS } from './lamp';
import { paper, ringed, ruled, scrawl, sheet, stroke, trim, type G } from './make';

// ---------------------------------------------------------------- the counting book: eight pages
const PENCIL = '#4a4a4c',
  MARK = '#22314e';
/** Toby's hand, June's, Wren's, Dez's and their father's */
const HAND = {
  toby: { col: PENCIL, tool: 'pencil', seed: 9, wild: 0.95, slant: -0.05 },
  june: { col: MARK, seed: 12, wild: 0.45, slant: 0.08 },
  wren: { col: '#3b3f52', seed: 51, wild: 0.12, slant: 0.16 },
  dez: { col: '#1d5a4a', seed: 18, wild: 0.05, slant: 0 },
  ray: { col: '#2a2a2c', tool: 'pencil', seed: 39, wild: 0.7, slant: 0.1 },
} as const;
/** a street lamp, the way one draws it when there are ten to do. And one */
function post(
  g: G,
  x: number,
  y: number,
  h: number,
  c: string,
  o: { lit?: boolean; bent?: boolean; flip?: boolean; w?: number; seed?: number } = {},
) {
  const s = o.flip ? -1 : 1,
    k = o.w ?? 3,
    q = o.seed ?? 1,
    ax = x + s * h * 0.2;
  if (o.bent) {
    stroke(g, x, y, x - s * 1, y - h * 0.52, c, k, q);
    stroke(g, x - s, y - h * 0.52, x + s * h * 0.16, y - h * 0.68, c, k, q + 1);
    stroke(g, x + s * h * 0.16, y - h * 0.68, x + s * h * 0.36, y - h * 0.5, c, k, q + 2);
    g.lineWidth = k;
    g.beginPath();
    g.arc(x + s * h * 0.36, y - h * 0.46, h * 0.07, 0.4, 0.4 + PI);
    g.stroke();
    return [x + s * h * 0.36, y - h * 0.42];
  }
  stroke(g, x, y, x, y - h, c, k, q);
  stroke(g, x, y - h, ax, y - h * 1.03, c, k, q + 1);
  stroke(g, ax - h * 0.08, y - h * 0.95, ax + h * 0.08, y - h * 0.95, c, k, q + 2);
  stroke(g, ax - h * 0.08, y - h * 0.95, ax, y - h * 1.03, c, k, q + 3);
  stroke(g, ax + h * 0.08, y - h * 0.95, ax, y - h * 1.03, c, k, q + 4);
  if (o.lit) for (const a of [0.5, 1.2, 1.9, 2.6]) stroke(g, ax + Math.cos(a) * h * 0.08, y - h * 0.92 + Math.sin(a) * h * 0.06, ax + Math.cos(a) * h * 0.18, y - h * 0.92 + Math.sin(a) * h * 0.16, c, k * 0.7, q + a * 9); // prettier-ignore
  return [ax, y - h * 0.9];
}
/** moths, counted in fives */
function tally(g: G, n: number, x: number, y: number, h: number, c: string, w = 2.4) {
  for (let i = 0; i < Math.min(n, 4); i++) stroke(g, x + i * h * 0.3, y, x + i * h * 0.3 - 1, y - h, c, w, i + n);
  if (n > 4) stroke(g, x - h * 0.2, y - h * 0.2, x + h * 1.1, y - h * 0.8, c, w, n);
}
/** a moth, five strokes */
export function mothy(g: G, x: number, y: number, s: number, c: string, w = 2, a = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  for (const k of [1, -1]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, -s * 0.2);
    g.quadraticCurveTo(k * s * 0.9, -s * 0.9, k * s, -s * 0.1);
    g.quadraticCurveTo(k * s * 0.6, s * 0.2, 0, s * 0.25);
    g.stroke();
    stroke(g, 0, -s * 0.3, k * s * 0.25, -s * 0.75, c, w * 0.7, 3);
  }
  stroke(g, 0, -s * 0.35, 0, s * 0.45, c, w * 1.5, 4);
  g.restore();
}
const W = 420,
  H = 590;
/** the book itself: spiral along the top, wide lines, and the day in the corner */
const page = (n: number, day: string, who: keyof typeof HAND, f: (g: G) => void) =>
  paper('lamps' + n, W, H, 0.142, (g) => {
    sheet(g, W, H, '#f1ead6', { seed: 200 + n, age: 0.25, ...(n === 1 ? { spots: 2 } : {}) });
    ruled(g, W, H, 96, 38, 'rgba(86,120,168,.32)');
    scrawl(g, day, W - 26, 74, 26, { ...HAND[who], align: 'right', max: 180 });
    if (n === 1) scrawl(g, 'LAMPS', 30, 78, 40, HAND.toby);
    f(g);
    trim(g, W, H, { holes: Array.from({ length: 13 }, (_, i) => [26 + i * 30.7, 20, 7] as [number, number, number]) });
  });
const PAGES = [
  /* Monday. He is right, and nobody else is going to be for a while */
  page(1, 'Monday', 'toby', (g) => {
    [6, 5, 7, 4, 5, 8, 5, 6, 5, 4].forEach((k, i) => {
      const x = 46 + (i % 5) * 74,
        y = 206 + Math.floor(i / 5) * 112;
      post(g, x, y, 68, PENCIL, { seed: i * 3 + 1, w: 3 });
      tally(g, k, x + 20, y - 4, 17, PENCIL);
    });
    /* and one, by itself */
    post(g, 316, 452, 82, PENCIL, { seed: 40, w: 3.4 });
    ringed(g, 322, 408, 36, 64, '#b0402c', 3.6, 5);
    scrawl(g, '10', 44, 400, 46, { ...HAND.toby, w: 5 });
    scrawl(g, 'and ONE', 128, 434, 33, { ...HAND.toby, w: 4, max: 150 });
    scrawl(g, "there's ten", 36, 510, 25, HAND.june);
    scrawl(g, 'count AGAIN', 188, 548, 27, { ...HAND.toby, max: 200 });
  }),
  page(2, 'Tuesday', 'june', (g) => {
    /* a round window, and a street in it */
    ringed(g, W / 2, 268, 150, 150, MARK, 5, 2);
    stroke(g, W / 2 - 40, 412, W / 2 - 12, 214, MARK, 2.6, 3);
    stroke(g, W / 2 + 74, 398, W / 2 + 12, 214, MARK, 2.6, 4);
    for (let i = 0; i < 5; i++)
      for (const s of [1, -1]) {
        const k = 1 - i * 0.18,
          x = W / 2 + 8 + s * (24 + 84 * k * k),
          [lx, ly] = post(g, x, 232 + 150 * k * k, 94 * k, MARK, { flip: s > 0, w: 1.4 + 1.8 * k, seed: i * 5 + s });
        for (let j = 0; j < 3; j++) mothy(g, lx + (j - 1) * 9 * k, ly + 12 * k + (j % 2) * 5, 4.6 * k, MARK, 1.2, j);
      }
    const [x, y] = post(g, 158, 372, 118, '#b0402c', { lit: true, w: 3.4, seed: 77 });
    ringed(g, x - 6, y + 30, 40, 78, '#b0402c', 2.6, 8);
    scrawl(g, 'ten yards nearer', 34, 472, 27, HAND.june);
    scrawl(g, 'moths: 0', 34, 510, 27, HAND.june);
    scrawl(g, 'Toby would have SAID.', 34, 548, 25, { ...HAND.june, max: 340 });
  }),
  page(3, 'Wednesday', 'june', (g) => {
    for (const [i, x] of [54, 146, 330].entries()) {
      const [lx, ly] = post(g, x, 300, 120, MARK, { seed: i * 7 + 2, w: 3 });
      for (let j = 0; j < 4; j++) mothy(g, lx + (j - 1.5) * 13, ly + 16 + (j % 2) * 12, 7, MARK, 1.6, j * 0.6);
    }
    post(g, 236, 300, 124, '#b0402c', { seed: 40, w: 3.4 });
    /* somebody of six, waving at it */
    const c = MARK;
    ringed(g, 246, 372, 15, 16, c, 3, 3);
    stroke(g, 246, 388, 246, 428, c, 3, 5);
    stroke(g, 246, 400, 276, 366, c, 3, 6);
    stroke(g, 246, 400, 224, 416, c, 3, 7);
    stroke(g, 246, 428, 234, 456, c, 3, 8);
    stroke(g, 246, 428, 260, 456, c, 3, 9);
    scrawl(g, 'Posy says it waved first.', 34, 510, 26, { ...HAND.june, max: 350 });
    scrawl(g, 'moths: 0', 34, 548, 27, HAND.june);
  }),
  page(4, 'Thursday', 'wren', (g) => {
    /* as high as a thumbnail, with the thumb */
    const c = HAND.wren.col;
    g.strokeStyle = c;
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(236, 430);
    g.bezierCurveTo(222, 330, 230, 214, 284, 196);
    g.bezierCurveTo(344, 180, 372, 250, 366, 430);
    g.stroke();
    g.beginPath();
    g.moveTo(258, 268);
    g.bezierCurveTo(256, 206, 340, 200, 342, 262);
    g.bezierCurveTo(338, 292, 264, 296, 258, 268);
    g.stroke();
    for (const y of [330, 342]) stroke(g, 262, y, 338, y - 3, c, 2, y);
    const [x, y] = post(g, 128, 292, 92, c, { lit: true, w: 3, seed: 5 });
    stroke(g, x + 26, y - 14, x + 26, y - 14, c, 1);
    for (const q of [200, 292]) stroke(g, 186, q, 214, q, c, 2, q);
    stroke(g, 200, 204, 200, 288, c, 2, 9);
    scrawl(g, 'In the model, under the glass.', 34, 472, 25, { ...HAND.wren, max: 352 });
    scrawl(g, 'He says he never made it.', 34, 510, 25, { ...HAND.wren, max: 352 });
    scrawl(g, 'Moths, none.', 34, 548, 25, HAND.wren);
  }),
  page(5, 'Thursday, 5:40 p.m.', 'dez', (g) => {
    const c = HAND.dez.col;
    /* two halves of a curtain, and what is between them */
    for (const s of [1, -1])
      for (let i = 0; i < 6; i++) stroke(g, W / 2 + s * (26 + i * 26), 128, W / 2 + s * (22 + i * 27), 398, c, i ? 2.2 : 4, i + 9 * s);
    stroke(g, 30, 124, W - 30, 122, c, 5, 3);
    post(g, W / 2 - 8, 372, 190, '#b0402c', { lit: true, w: 3.6, seed: 9 });
    scrawl(g, 'Distance: 37 m (approx.)', 34, 434, 23, { ...HAND.dez, max: 350 });
    scrawl(g, 'Moths: 0.  Looks: 3.', 34, 472, 23, { ...HAND.dez, max: 350 });
    scrawl(g, 'It is also looking.', 34, 510, 23, { ...HAND.dez, max: 350 });
    scrawl(g, 'n = 1, so NOT statistics.', 34, 548, 23, { ...HAND.dez, max: 350 });
  }),
  page(6, 'Lantern Night', 'wren', (g) => {
    const c = HAND.wren.col;
    /* two shops and the gap between them */
    for (const [x0, x1] of [
      [26, 178],
      [240, 394],
    ]) {
      stroke(g, x0, 420, x0, 170, c, 3, x0);
      stroke(g, x1, 420, x1, 170, c, 3, x1);
      stroke(g, x0, 170, x1, 170, c, 3, x0 + 5);
      stroke(g, x0 + 18, 300, x1 - 18, 300, c, 2.4, x0 + 6);
      stroke(g, x0 + 18, 398, x1 - 18, 398, c, 2.4, x0 + 7);
      stroke(g, x0 + 18, 300, x0 + 18, 398, c, 2.4, x0 + 8);
      stroke(g, x1 - 18, 300, x1 - 18, 398, c, 2.4, x0 + 9);
    }
    scrawl(g, "Rose's", 102, 270, 25, { ...HAND.wren, align: 'center' });
    scrawl(g, 'Sound Barn', 317, 270, 25, { ...HAND.wren, align: 'center', max: 130 });
    post(g, 204, 420, 176, '#b0402c', { lit: true, w: 3.4, seed: 3 });
    scrawl(g, 'There is no room for a lamp', 34, 472, 25, { ...HAND.wren, max: 352 });
    scrawl(g, 'there. I put my arm in.', 34, 510, 25, { ...HAND.wren, max: 352 });
    scrawl(g, 'Moths, none.', 34, 548, 25, HAND.wren);
  }),
  page(7, 'Saturday', 'june', (g) => {
    /* the window by the bed, with somebody small asleep under it */
    for (const [a, b, c, d] of [
      [70, 120, 350, 120],
      [350, 120, 350, 372],
      [350, 372, 70, 372],
      [70, 372, 70, 120],
      [210, 122, 210, 370],
      [72, 246, 348, 246],
    ])
      stroke(g, a, b, c, d, MARK, 4, a + b);
    post(g, 262, 356, 172, '#b0402c', { lit: true, w: 3.6, seed: 6 });
    stroke(g, 84, 344, 340, 340, MARK, 2, 4);
    scrawl(g, '18 steps. I paced it.', 34, 434, 27, { ...HAND.june, max: 350 });
    scrawl(g, 'moths: 0', 34, 472, 27, HAND.june);
    scrawl(g, "Toby says they're all", 34, 510, 27, { ...HAND.june, max: 350 });
    scrawl(g, 'the same ONE.', 34, 548, 27, HAND.june);
  }),
  page(8, 'Sunday', 'ray', (g) => {
    const [x, y] = post(g, 150, 400, 250, HAND.ray.col, { bent: true, w: 4.4, seed: 8 });
    mothy(g, x + 2, y + 3, 15, HAND.ray.col, 2.6, 0.3);
    stroke(g, x + 26, y + 20, x + 88, y + 62, HAND.ray.col, 2, 2);
    scrawl(g, 'one', x + 94, y + 86, 30, HAND.ray);
    scrawl(g, 'moths: 1', 34, 472, 28, HAND.ray);
    scrawl(g, "So that's all right.", 34, 510, 28, { ...HAND.ray, max: 350 });
  }),
];
const SAID: [name: string, text: string, hint: string][] = [
  ["Monday's lamp", 'It was off. Then it saw me *looking*.', 'Toby counts one street lamp too many.'],
  ["Tuesday's lamp", "It's ten yards nearer than yesterday. Lamps don't do that.", 'Look out of the round window, and count.'],
  ["Wednesday's lamp", 'Posy waved at it. She says it waved *first*.', 'Look where Posy is pointing.'],
  ["The lamp on Onni's table", 'No higher than my thumbnail. Mr. Salmela says he never made it.', 'There are street lamps in the model, too.'],
  ["Thursday's lamp", 'Mom likes it. I closed the curtain. Then I looked through the gap. For science.', 'Lorraine likes the new street lamp.'],
  [
    "Friday's lamp",
    "Between the flower shop and the record shop, where there's no room for a lamp.",
    "Something stands between Rose's and Sound Barn.",
  ],
  ["Saturday's lamp", "Right across the road from our gate. It isn't even *pretending* anymore.", 'Look across the road before you go to bed.'],
  ["Sunday's lamp", "Bent, and dark. One moth, asleep on the glass. So that's all right.", 'It is still there in the morning.'],
];
define(...LAMP_STEPS.map((l, i): Find => ({
  id: 'lamp-' + l.ep,
  kind: 'lamp',
  ep: l.ep,
  name: SAID[i][0],
  text: SAID[i][1],
  hint: SAID[i][2],
  at: [l.at[0], l.at[1]],
  where: l.inside === 'model' ? 'in the History Room, under glass' : undefined,
  ...PAGES[i],
})));
/** how many of the eight have been looked at */
export const lampsSeen = () => ofKind('lamp').filter((f) => has(f.id)).length;
export const allLamps = () => lampsSeen() >= ofKind('lamp').length;

// ---------------------------------------------------------------- being looked at
export interface Seen {
  /** its bulb, and the foot of its post if it has one worth looking at */
  top: THREE.Vector3;
  foot?: THREE.Vector3;
  /** the light that winks */
  light?: LightDef | null;
  /** or anything else that can: on or off */
  set?: (on: boolean) => void;
  lit?: boolean;
}
interface WatchO {
  /** seconds of looking (3) */
  secs?: number;
  /** from how far away it counts (60 metres) */
  near?: number;
  /** half the width of what counts as looking at it, in degrees */
  wide?: number;
  /** through a window: the walls count every pane as wall, so this one asks the picture itself */
  glass?: boolean;
  then?: () => void;
}
const D = V(),
  Q = V(),
  ray = new THREE.Raycaster();
/** is there anything in the picture between the camera and this place that one cannot see through? Dear, so it is asked once a second at most */
function inSight(w: World, from: THREE.Vector3, to: THREE.Vector3) {
  const d = to.clone().sub(from),
    L = d.length();
  ray.set(from, d.divideScalar(L));
  ray.near = 0.05;
  ray.far = L - 0.7;
  const all: THREE.Object3D[] = [],
    look = (o: THREE.Object3D) => {
      if (!o.visible) return;
      const m = o as THREE.Mesh,
        q = m.material as THREE.Material | undefined;
      if (m.isMesh && !(o as any).isSkinnedMesh && q && !Array.isArray(q) && !q.transparent) all.push(o);
      for (const c of o.children) look(c);
    };
  look(w.scene);
  return !ray.intersectObjects(all, false).length;
}
/** wink, five bells with the last one wrong, and the page. Used by whoever finds the lamp some other way, too */
export async function lampFound(s: Dir, ep: number, q: Seen | null, then?: () => void) {
  const f = FINDS.get('lamp-' + ep);
  if (!f || !keep(f.id)) return;
  const l = q?.light,
    set = q?.set ?? ((on: boolean) => l && (l.on = on)),
    lit = q?.lit ?? !!l?.on,
    ex = s.w.obj.extraLamp,
    follow = ex?.follow;
  if (ex) ex.follow = false;
  if (!then) {
    set(!lit);
    if (q) A.sfx(lit ? 'lampoff' : 'lampon', { p: q.top, v: 0.35, r: 0.7 });
    await s.wait(0.5);
    set(lit);
  }
  if (ex && ex === s.w.obj.extraLamp) ex.follow = follow;
  then?.();
  A.hit('wrong', 0.9);
  const dog = s.w.actors.find((a: any) => a.id === 'moose') as any;
  if (dog && q && dog.root?.visible && dog.pos.distanceTo(E.player.pos) < 14) {
    A.sfx('growl', { p: dog.pos, v: 0.6 });
    dog.lookAt?.(q.top);
  }
  await s.wait(1.5);
  /* not in the middle of something that has begun since */
  await s.until(() => calm(s) || s.dead);
  if (!s.dead) await show(s, f);
}
/**
 * Has the player been looking at it? Standing still, with his own camera, nobody speaking, nothing in the way. The picture leans in a little while he does,
 * so that one feels that something is going on.
 */
export function watch(s: Dir, ep: number, at: () => Seen | null | undefined, o: WatchO = {}) {
  const f = FINDS.get('lamp-' + ep);
  if (!f || has(f.id)) return;
  const w = s.w,
    secs = o.secs ?? 3;
  let t = 0,
    clear = 0,
    sees = false,
    leaning = false;
  const tick = (dt: number) => {
    if (has(f.id) || s.w !== w) return stop();
    let on = false;
    const q = calm(s) && !E.shot && (E.player.a!.speed ?? 0) < 0.3 ? at() : null;
    if (q) {
      const c = E.cam,
        d = q.top.distanceTo(c.position);
      if (d < (o.near ?? LAMP_NEAR)) {
        c.getWorldDirection(D);
        const yaw = Math.atan2(D.x, D.z),
          el = Math.asin(THREE.MathUtils.clamp(D.y, -1, 1)),
          h = Math.hypot(q.top.x - c.position.x, q.top.z - c.position.z),
          side = Math.abs(Math.atan2(Math.sin(Math.atan2(q.top.x - c.position.x, q.top.z - c.position.z) - yaw), Math.cos(Math.atan2(q.top.x - c.position.x, q.top.z - c.position.z) - yaw))), // prettier-ignore
          hi = Math.atan2(q.top.y - c.position.y, h),
          lo = Math.atan2((q.foot?.y ?? q.top.y) - c.position.y, h),
          k = PI / 180,
          wide = (o.wide ?? 3.4) * k + Math.atan(0.5 / d);
        if (side < wide && el < hi + 6 * k && el > lo - 6 * k) {
          if ((clear -= dt) <= 0) {
            clear = o.glass ? 1 : 0.2;
            sees = o.glass ? t < 0.4 || inSight(w, c.position, q.top) : w.phys.sees(c.position, Q.copy(q.top).lerp(c.position, 0.6 / Math.max(d, 1)));
          }
          on = sees;
        }
      }
    }
    t = on ? t + dt : Math.max(0, t - dt * 2.5);
    const lean = smooth(0.7, secs, t);
    if (lean > 0 || leaning) {
      E.fovAdd = -7 * lean;
      leaning = lean > 0;
    }
    if (t < secs) return;
    stop();
    s.bg(lampFound(s, ep, q!, o.then));
  };
  const stop = () => {
    w.ups = w.ups.filter((u) => u !== tick);
    if (leaning) E.fovAdd = 0;
  };
  w.ups.push(tick);
}

// ---------------------------------------------------------------- where it stands
for (const [i, at] of [
  ['three-dollars', 'beat-the-lamps'],
  ['everything-beeps'],
  ['have-you-seen-him', 'three-bearings'],
  ['please-do-not-touch'],
  ['forty-lanterns'],
  ['one-with-your-name-on-it', 'live-for-once'],
  ['by-the-door', 'hour-nobody-counts'],
  ['everybodys-home'],
].entries())
  // prettier-ignore
  LIE_IN.set('lamp-' + (i + 1), at);
/* in the street it is whatever `w.obj.extraLamp` is, and the place says which of the eight: the same one all day long, in every scene that opens the town */
everywhere((s) => {
  const e = s.w.obj.extraLamp as { top?: THREE.Vector3; p?: THREE.Vector3; light?: LightDef; moth?: THREE.Object3D } | null | undefined;
  if (!e?.top || !e.p) return;
  const near = ([x, z]: readonly number[]) => Math.hypot(e.p!.x - x, e.p!.z - z) < 3,
    l = near(LAMP_RIDE_HOME) ? LAMP_STEPS[0] : LAMP_STEPS.find((q) => !q.inside && near(q.at)),
    now = epOf(s.id);
  /* one an episode: while a town still has Monday's lamp up on another day, it counts for the day on which it is looked at. The bent one does not wink any more */
  if (l) watch(s, l.ep === 1 && now > 1 && now < 7 ? now : l.ep, () => ({ top: e.top!, foot: e.p, light: e.moth ? null : e.light }));
});
/* the round window: it cannot bear to be looked at from there. It is found the moment it goes out */
hidden('everything-beeps', (s) => {
  const O = s.w.obj.window as { one: THREE.Vector3 | null; extra(on: boolean, k?: number): void } | undefined;
  if (!O?.extra || has('lamp-2')) return;
  O.extra(true, 0.22);
  const w = s.w;
  let was = O.one;
  const off = s.hook(() => {
    if (s.w !== w || has('lamp-2')) return off();
    if (was && !O.one) {
      off();
      s.bg(lampFound(s, 2, { top: was }, () => {}));
    }
    was = O.one;
  });
  watch(s, 2, () => (O.one ? { top: O.one, lit: true, set: (on) => O.extra(on, 0.22) } : null), { near: 110, secs: 1.6, wide: 5 });
});
/* Onni's model: one leans over the glass for it */
hidden('please-do-not-touch', (s) => {
  const at = (s.w.obj.valley?.lamp ?? (s.w.marks.lamp && s.w.at('lamp'))) as THREE.Vector3 | undefined;
  if (!at || has('lamp-4')) return;
  s.side(
    at,
    'Look closer',
    async () => {
      const c = E.cam.position,
        n = V(c.x - at.x, 0, c.z - at.z).normalize(),
        from = V(at.x + n.x * 0.34 + n.z * 0.1, at.y + 0.17, at.z + n.z * 0.34 - n.x * 0.1);
      await s.cut(
        async () => {
          s.shot({ from: from.clone().addScaledVector(n, 0.24).setY(from.y + 0.1), to: from, look: V(at.x, at.y - 0.004, at.z), fov: 24, dur: 5.4, ease: 'out', dof: 0.9, range: 0.12 } as any); // prettier-ignore
          await s.wait(4.6);
        },
        { bars: false },
      );
      await lampFound(s, 4, { top: at }, () => {});
    },
    { r: 1.35, id: 'secret lamp-4' },
  );
});
/* the Whitlocks: the only one that anybody mentions. She likes it. Afterwards there is the gap in the curtain */
hidden('forty-lanterns', (s) => {
  const o = s.w.obj,
    w = s.w;
  if (!o.extra?.at || has('lamp-5')) return;
  watch(s, 5, () => (o.extra.l?.on ? { top: o.extra.at, light: o.extra.l } : null), { secs: 2.4, wide: 6 });
  if (!o.curtain || !o.curtainAt) return;
  let there = false;
  const off = s.hook(() => {
    if (s.w !== w || has('lamp-5')) return off();
    const now = o.extra.l?.on && o.curtain() > 0.97 && calm(s);
    if (now === there) return;
    there = now;
    if (!now) return w.unuse('secret lamp-5');
    w.use(
      'secret lamp-5',
      o.curtainAt,
      'Look through the gap',
      () => {
        w.unuse('secret lamp-5');
        s.bg(gap(s));
      },
      { r: 1.5 },
    );
  });
});
async function gap(s: Dir) {
  const o = s.w.obj,
    p = o.curtainAt as THREE.Vector3,
    q = o.extra.at as THREE.Vector3,
    d = V(p.x - q.x, 0, p.z - q.z).normalize(),
    from = V(p.x + d.x * 0.42, p.y + 0.02, p.z + d.z * 0.42);
  await s.cut(
    async () => {
      o.curtain(0.9);
      s.shot({ from, to: from.clone().addScaledVector(d, -0.12), look: V(q.x, q.y - 1, q.z), fov: 30, dur: 5 } as any);
      await s.wait(3);
      o.extra.l.on = false;
      await s.wait(0.5);
      o.extra.l.on = true;
      await s.wait(0.7);
      o.curtain(1);
    },
    { bars: false },
  );
  await lampFound(s, 5, { top: q }, () => {});
}
// ---------------------------------------------------------------- across the road from the Makis
/** the gate in the plan of the town, and the gate of the house: the two levels lie the same way round */
const GATE = [-28.4, 34],
  HOUSE = [0.6, 12.6];
const across = (step: number) => {
  const [x, z, yaw] = LAMP_STEPS[step].at;
  return [x - GATE[0] + HOUSE[0], z - GATE[1] + HOUSE[1], yaw] as const;
};
/** something more on the street, after the level has been built */
function add<T>(w: World, f: (b: Builder) => T): T {
  const was = w.b,
    b = (w.b = new Builder());
  try {
    return f(b);
  } finally {
    w.b = was;
    b.build(w.scene);
  }
}
/* the last evening, and one o'clock at night, out of the window */
hidden(['hour-nobody-counts', 'by-the-door'], (s) => {
  const w = s.w;
  if (w.name !== 'house' || w.obj.extraLamp) return;
  const [x, z, yaw] = across(6),
    y = w.phys.height(x, z),
    light = add(w, () => X.streetLamp(w, x, z, yaw, { on: true, tag: 'extra', moths: false, y }));
  watch(s, 7, () => ({ top: light.p, foot: V(x, y, z), light }), { wide: 5, glass: true });
});
/** what is left of it on Sunday: bent, dark, and one moth asleep on the glass. `stir` opens its wings, and they close again */
export function crooked(w: World, x: number, z: number, yaw: number, y = w.phys.height(x, z)) {
  const wings: THREE.Mesh[] = [],
    g = new THREE.Group();
  const top = add(w, (b) => {
    b.push().t(x, y, z).ry(yaw);
    b.use(mat(null, { rough: 0.6, metal: 0.35, key: 'crooked iron' }), '#2b3532');
    b.cyl(0, 0, 0, 0.1, 0.075, 0.5, 8);
    b.cyl(0, 0.48, 0, 0.085, 0.085, 0.05, 8);
    b.tube(
      [
        [0, 0.5, 0],
        [0.01, 1.3, -0.02],
        [0.02, 1.95, 0.03],
        [0.02, 2.2, 0.22],
        [0.01, 2.14, 0.52],
        [0, 1.9, 0.78],
        [0, 1.7, 0.9],
      ],
      0.045,
      8,
      false,
    );
    b.push().t(0, 1.52, 0.93).rx(-0.7);
    b.col('#2c3b38').lathe(0, 0, 0, [[0.235, -0.02], [0.225, 0], [0.15, 0.075], [0.075, 0.125], [0.05, 0.17], [0.001, 0.18]], 16); // prettier-ignore
    b.use(mat(null, { rough: 0.2, env: 1.4, key: 'crooked bulb' }), '#a9aca4').sphere(0, -0.045, 0, 0.075, 0.09, 0.075, 12, 8);
    const c = b.world(0, -0.045, 0),
      m = b.world(0.012, -0.075, 0.066);
    b.pop();
    b.pop();
    g.position.copy(m);
    return c;
  });
  const m = new THREE.MeshStandardMaterial({ color: '#cbbf9f', roughness: 0.95, side: THREE.DoubleSide });
  for (const k of [1, -1]) {
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.014, 0, k * 0.027, -0.012, 0, k * 0.012, -0.026, 0, 0, -0.012, 0], 3));
    q.setIndex(k > 0 ? [0, 3, 1, 1, 3, 2] : [0, 1, 3, 1, 2, 3]);
    q.computeVertexNormals();
    const o = new THREE.Mesh(q, m);
    o.position.z = 0.004;
    wings.push(o);
    g.add(o);
  }
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#6e6250', roughness: 1 }));
  body.scale.set(0.0045, 0.016, 0.0045);
  g.add(body);
  g.rotation.set(-0.5, yaw, 0.4, 'YXZ');
  w.scene.add(g);
  const pose = (k: number) => wings.forEach((o, i) => (o.rotation.y = (i ? 1 : -1) * (0.75 - 0.6 * k)));
  pose(0);
  let t = -1;
  w.ups.push((dt) => {
    if (t < 0) return;
    t += dt;
    pose(t < 2.2 ? Math.max(0, Math.sin((t / 2.2) * TAU * 1.5 - PI / 2) * 0.5 + 0.5) * (1 - t / 2.2) : 0);
    if (t > 2.2) t = -1;
  });
  return { top, foot: V(x, y, z), moth: g.position, stir: () => (t = 0) };
}
hidden('everybodys-home', (s) => {
  const w = s.w;
  if (w.name !== 'house' || w.obj.extraLamp) return;
  const [x, z, yaw] = across(7),
    e = crooked(w, x, z, yaw);
  /* it does not come on again. The moth opens its wings, and closes them */
  watch(s, 8, () => ({ top: e.top, foot: e.foot, lit: false, set: () => e.stir() }), { wide: 5, glass: true });
});

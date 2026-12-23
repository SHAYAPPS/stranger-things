// The things people in this folder carry, wear on a strap or have standing beside them. Everything is drawn with a Builder at its real size.
// Hands: the origin is where the fingers close. With the arm down, y is up; `up` turns the thing upright for a bent forearm.
// Three ways to get something into somebody's hands: `give` (it is in the hand and stays there), `instead` (a job of src/actors/work.ts holds it, and it
// looks like ours) and `carryFlat` (a pie on both hands, which is `instead` with the right job).
import * as THREE from 'three';
import type { Actor } from '../../actors/actor';
import type { BoneName, Look } from '../../actors/character';
import { CAST } from '../../actors/cast';
import { fit as grasp, GRIP } from '../../actors/props';
import { WORK } from '../../actors/work';
import type { World } from '../../core/world';
import type { Dir } from '../../story/director';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { V } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { lerp, PI, rng, smooth, TAU } from '../../core/util';
import { F, fit, missing, paint } from '../../kit/signs';
import { current } from '../../kit/current';
import type { Day } from './who';

type Draw = (b: Builder) => void;
/** everything here shares one plain material and gets its colour from the vertices, so a bag with a book in it is one draw call */
const plain = () => mat(null, { rough: 0.82 });
const flat = (t: THREE.Texture) => mat(null, { map: t, rough: 0.9, key: 'carried' + t.uuid, side: THREE.DoubleSide } as any);
/** nobody sees a pencil from the other end of the street: small things are not drawn beyond `far` metres */
const near = (g: THREE.Object3D, far: number) => {
  const l = new THREE.LOD();
  l.addLevel(g, 0);
  l.addLevel(new THREE.Object3D(), far);
  return l;
};
/** what the bodies have besides what they show: the things a job has fetched, and how the fingers close */
type Hands = { tools: Record<string, THREE.Object3D>; hush?(key: string): void; grip?(): void };
/** is there such a job for the hands yet? */
export const can = (job: string) => job.split(':')[0] in WORK;
/**
 * Put something in somebody's hand, in the same place as `a.hold`: what was there is gone, and `a.drop(hand)` takes this away again.
 * `as`: it is held the way people hold a pad, a lantern, a bucket, a pole (any name of GRIP in src/actors/props.ts), so the fingers close round it and what
 * hangs hangs straight. Without it `up` says how far the thing is turned about x, for a forearm that is held out (1.4) or both hands before the chest (1.9).
 */
export function give(
  a: Actor,
  hand: 'L' | 'R',
  draw: Draw,
  o: { as?: string; at?: number[]; up?: number; ry?: number; rz?: number; carry?: Actor['an']['carry']; far?: number } = {},
) {
  a.drop(hand);
  const b = new Builder();
  draw(b);
  const g = near(b.build(), o.far ?? 24),
    H = a.look.h,
    [x, y, z] = o.at || [0, 0, 0];
  if (o.as && GRIP[o.as]) {
    g.name = 'our ' + o.as;
    GRIP[g.name] = GRIP[o.as];
    grasp(g, g.name, hand === 'L' ? 1 : -1, a.B.dim.hand);
  } else {
    g.position.set(x, -0.052 * H + y, 0.012 * H + z);
    g.rotation.set(o.up || 0, o.ry || 0, o.rz || 0);
  }
  a.B.bones[hand === 'R' ? 'haR' : 'haL'].add(g);
  a.held[hand] = g;
  if (o.carry !== undefined) a.an.carry = o.carry;
  /* somebody who stands about puts his hands in his pockets, and whatever is in them would go too */
  if (!a.an.carry && a.an.busy === 'stand') a.busy('stand:loose');
  (a as unknown as Hands).grip?.();
  return g;
}
/**
 * Jobs fetch their own things: a plain pie for 'carry:pie', a blank newspaper for 'read'. This puts ours in the same place, for as long as they are in the level.
 * `key`: what the job calls it (`things` in src/actors/work.ts): load, paper, pad, pole, plate, food.
 */
export function instead(s: Dir, a: Actor, key: string, draw: Draw) {
  const w = s.w,
    b = new Builder(),
    body = a as unknown as Hands,
    had = OURS.get(a),
    ours = had?.w === w ? had.o : {};
  draw(b);
  ours[key] = near(b.build(), 40);
  if (had?.o === ours) return;
  OURS.set(a, { w, o: ours });
  const off = s.hook(() => {
    if (s.w !== w) return off();
    for (const k in ours) {
      const o = body.tools[k];
      if (!o || ours[k].parent === o) continue;
      body.hush?.(k);
      if (o.name !== 'our ' + k) GRIP['our ' + k] = GRIP[o.name] || {};
      o.name = 'our ' + k;
      for (const c of o.children) c.visible = false;
      o.add(ours[k]);
    }
  });
}
const OURS = new WeakMap<Actor, { w: World; o: Record<string, THREE.Object3D> }>();
/** something flat on both hands in front of the chest: a pie in its tin, a box. It is drawn standing on y = 0. `putDown` ends it */
export function carryFlat(s: Dir, a: Actor, draw: Draw) {
  if (!can('carry')) return void give(a, 'R', draw, { up: 2, at: [0.13, 0, 0.06], carry: 'loop' });
  a.empty();
  a.busy('carry:pie');
  instead(s, a, 'load', draw);
}
/** empty hands, and somebody who just stands there */
export function putDown(a: Actor) {
  a.empty();
  a.busy('stand');
}
/**
 * In a talk on Saturday: the pie goes out of the hands of whoever has it into Toby's (or `to`), who holds it until they have finished. Where he puts nine of
 * them is his business.
 */
export function takes({ s, a }: { s: Dir; a: Actor }, draw: Draw, to = E.player.a!) {
  const was = to.an.busy || null;
  putDown(a);
  carryFlat(s, to, draw);
  A.sfx('tap', { v: 0.25 });
  s.bg(
    s
      .until(() => !E.cine)
      .then(() => {
        to.empty();
        to.busy(was);
      }),
  );
}
/** hang something on somebody: drawn in metres from between their feet, as if they stood there with their arms down, and it moves with that bone */
export function wear(a: Actor, bone: BoneName, key: string, draw: Draw) {
  const B = a.B.bones[bone];
  for (const c of [...B.children]) if (c.userData.worn === key) B.remove(c);
  const b = new Builder();
  draw(b);
  const g = near(b.build(), 42);
  g.userData.worn = key;
  g.position.copy(a.B.J[bone]).multiplyScalar(-1);
  B.add(g);
  return g;
}
/** take off what `wear` hung on */
export function shed(a: Actor, bone: BoneName, key: string) {
  const B = a.B.bones[bone];
  for (const c of [...B.children]) if (c.userData.worn === key) B.remove(c);
}
/** stand something on the ground, `x` to somebody's left and `z` in front of them; with `y` that much above their feet instead */
export function beside(w: World, a: Actor, x: number, z: number, draw: Draw, yaw = 0, y?: number) {
  const b = new Builder();
  draw(b);
  const g = b.build(w.scene),
    c = Math.cos(a.yaw),
    s = Math.sin(a.yaw),
    X = a.pos.x + x * c + z * s,
    Z = a.pos.z - x * s + z * c;
  g.position.set(X, y === undefined ? w.phys.ground(X, Z, a.pos.y + 0.4) : a.pos.y + y, Z);
  g.rotation.y = a.yaw + yaw;
  return g;
}
/**
 * Two people hand in hand, by id, for as long as they stand or sit side by side: whoever turns to somebody else, or walks, lets go.
 * `y`: how high their hands meet, in metres above the ground. Say it once, in `here`; the other one may come later.
 */
export function together(s: Dir, one: string, two: string, y = 0.62) {
  const w = s.w,
    side = (a: Actor, b: Actor) => ((b.pos.x - a.pos.x) * Math.cos(a.yaw) - (b.pos.z - a.pos.z) * Math.sin(a.yaw)) / (a.pos.distanceTo(b.pos) || 1),
    P = V();
  let on: [Actor, 'L' | 'R'][] = [];
  const off = s.hook(() => {
    if (s.w !== w) return off();
    const a = s.get(one) as Actor | undefined,
      b = s.get(two) as Actor | undefined,
      p = a && b ? side(a, b) : 0,
      q = a && b ? side(b, a) : 0,
      still = (x: Actor) => !x.path.length && !x.follow && x !== E.player.a;
    const hold = !!a && !!b && still(a) && still(b) && a.pos.distanceTo(b.pos) < 1.15 && Math.abs(p) > 0.55 && Math.abs(q) > 0.55;
    if (hold && !on.length) {
      on = [[a, p > 0 ? 'L' : 'R'], [b, q > 0 ? 'L' : 'R']]; // prettier-ignore
      P.lerpVectors(a.pos, b.pos, 0.5);
      P.y = Math.min(a.pos.y, b.pos.y) + y;
      for (const [x, h] of on) x.an.reach[h] = P;
    } else if (!hold && on.length) {
      for (const [x, h] of on) if (x.an.reach[h] === P) delete x.an.reach[h];
      on = [];
    }
  });
}

// ---------- paper
/** the poster everybody in town has by Wednesday, held or hung. Facing +z, centre at the origin */
export const poster =
  (w = 0.21): Draw =>
  (b) => {
    b.use(flat(missing()));
    b.pic(0, 0, 0, w, (w * 4) / 3);
  };
/** the same, taped to something at a place of its own */
export function pinUp(w: World, at: THREE.Vector3, yaw: number, wide = 0.33) {
  const b = new Builder(),
    h = (wide * 4) / 3;
  poster(wide)(b);
  b.use(plain(), '#ded6b4');
  for (const [x, y, a] of [
    [-1, 1, 0.9],
    [1, 1, -0.7],
    [-1, -1, -0.8],
    [1, -1, 0.72],
  ])
    // prettier-ignore
    b.push()
      .t((x * wide) / 2, (y * h) / 2, 0.001)
      .rz(a)
      .box(0, -0.011, 0, 0.075, 0.022, 0.0012)
      .pop();
  const g = b.build(w.scene);
  g.position.copy(at);
  g.rotation.y = yaw;
  return g;
}
export const posters =
  (n = 12): Draw =>
  (b) => {
    b.use(plain(), '#e9e0c8').box(0, -0.0015 - n * 0.0006, 0, 0.21, n * 0.0012, 0.28);
    b.push()
      .rx(-PI / 2)
      .t(0, 0, 0.001);
    b.use(flat(missing())).pic(0, 0, 0, 0.21, 0.28);
    b.pop();
  };
/** a grocer's paper bag, rolled shut. Hangs from the hand by the roll */
export const paperBag =
  (o: { h?: number; name?: string; stain?: boolean } = {}): Draw =>
  (b) => {
    const h = o.h ?? 0.24;
    b.use(plain(), '#b48e60').box(0, -h, 0, 0.17, h - 0.03, 0.1, { r: 0.012 });
    b.col('#a27c50').box(0, -0.045, 0, 0.165, 0.045, 0.03, { r: 0.01 });
    b.col('#94703f').box(0, -0.03, 0.016, 0.166, 0.004, 0.004);
    if (o.name)
      b.use(
        flat(
          paint('bag' + o.name, 256, 128, (g, w, H) => {
            g.fillStyle = '#b48e60';
            g.fillRect(0, 0, w, H);
            g.fillStyle = '#2a2a3a';
            fit(g, o.name!, w / 2, H / 2, w * 0.8, 58, F.mk);
          }),
        ),
      ).pic(0, -h * 0.6, 0.051, 0.13, 0.065);
  };
/** the front page of the day, as everywhere else in town */
const front = (day: Day, w = 300) => paint(`our front ${day} ${w}`, w, (w * 4) / 3, (g, W, H) => current(g, W, H, day === 'satdusk' ? 'sat' : day));
/** a page nobody reads: columns and a picture */
const inside = (seed: number) =>
  paint('inside page' + seed, 240, 320, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#e2dac4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6d675c';
    g.fillRect(w * 0.37, h * 0.1, w * 0.56, h * 0.24);
    g.fillStyle = '#2a2622';
    g.fillRect(w * 0.06, h * 0.045, w * r.r(0.4, 0.8), 8);
    g.fillStyle = 'rgba(42,38,34,.5)';
    for (let y = h * 0.1; y < h - 14; y += 7)
      for (const x of y < h * 0.37 ? [0.06] : [0.06, 0.37, 0.68]) g.fillRect(w * x, y, w * 0.25 * r.r(0.72, 1), 2.4);
  });
/** a newspaper folded once, in the hand or under the arm. Hangs from its upper edge */
export const newspaper =
  (day: Day): Draw =>
  (b) => {
    b.use(plain(), '#d9d3c4').box(0, -0.245, 0, 0.2, 0.267, 0.014, { r: 0.004 });
    b.use(flat(front(day))).pic(0, -0.1115, 0.0082, 0.2, 0.267);
    b.push().ry(PI);
    b.use(flat(inside(2))).pic(0, -0.1115, 0.0082, 0.2, 0.267);
    b.pop();
  };
/** a newspaper held open in front of somebody who reads it ('read'): from the outside you see page one. x runs from the right hand to the left */
export const openPaper =
  (day: Day): Draw =>
  (b) => {
    const page = (x0: number, z0: number, x1: number, z1: number, t: THREE.Texture, off: number) => {
      const n = 4,
        at = (u: number) => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u + 0.014 * Math.sin(u * PI) + off];
      b.use(mat(null, { map: t, rough: 0.92, key: 'paper' + t.uuid } as any));
      for (let i = 0; i < n; i++) {
        const [[ax, az], [bx, bz]] = [at(i / n), at((i + 1) / n)];
        b.quad([ax, -0.27, az], [bx, -0.27, bz], [bx, 0.13, bz], [ax, 0.13, az], [i / n, 0, (i + 1) / n, 0, (i + 1) / n, 1, i / n, 1]);
      }
    };
    page(0.29, 0.1, 0.58, 0, front(day, 480), 0.0008);
    page(0, 0, 0.29, 0.1, inside(5), 0.0008);
    page(0.58, 0, 0.29, 0.1, inside(3), -0.0008);
    page(0.29, 0.1, 0, 0, inside(4), -0.0008);
  };
/** loose sheets with writing on them: a speech, spelling tests, a list. Lying flat, top edge at -z */
export const sheets =
  (n = 3, key = 'speech', w = 0.21, c = '#efe9da'): Draw =>
  (b) => {
    b.use(plain(), c);
    for (let i = 0; i < n; i++)
      b.push()
        .ry(((i * 37) % 7) * 0.012 - 0.03)
        .box(0, -0.002 * (n - i) - 0.001, 0, w, 0.0018, w * 1.3)
        .pop();
    b.push()
      .rx(-PI / 2)
      .t(0, 0, 0.0012);
    b.use(
      flat(
        paint('sheet' + key, 210, 273, (g, W, H) => {
          const r = rng(key.length * 31);
          g.fillStyle = c;
          g.fillRect(0, 0, W, H);
          g.fillStyle = '#3b4668';
          for (let y = 26; y < H - 16; y += 15) g.fillRect(18, y, (W - 40) * r.r(0.5, 1), 2.4);
          if (key === 'tests') {
            g.fillStyle = '#b8392c';
            fit(g, 'B+', W - 34, 26, 50, 30, F.mk);
          }
        }),
      ),
    ).pic(0, 0, 0, w, w * 1.3);
    b.pop();
  };
/** an open book held flat: meter book, reporter's notebook, ticket stubs */
export const openBook =
  (cover = '#2a2622', w = 0.13, h = 0.19, page = '#e9e2cc'): Draw =>
  (b) => {
    for (const q of [-1, 1]) {
      b.push().rz(q * 0.1);
      b.use(plain(), cover).box((q * w) / 2, -0.012, 0, w, 0.004, h);
      b.col(page).box((q * w) / 2, -0.008, 0, w - 0.008, 0.008, h - 0.01);
      b.col('#8d8f9a');
      for (let i = 0; i < 8; i++) b.box((q * w) / 2, 0.0001, -h / 2 + 0.024 + i * 0.02, w - 0.03, 0.0006, 0.0014);
      b.pop();
    }
  };
/** a reporter's pad, bound at the top */
export const pad = (): Draw => (b) => {
  b.use(plain(), '#e9e2cc').box(0, -0.01, 0, 0.09, 0.01, 0.15);
  b.col('#6a5a44').box(0, -0.013, 0, 0.092, 0.003, 0.152);
  b.col('#4a4f55');
  for (let i = 0; i < 7; i++) b.box(-0.036 + i * 0.012, -0.004, -0.077, 0.004, 0.012, 0.006);
  b.col('#8d8f9a');
  for (let i = 0; i < 7; i++) b.box(0, 0.0001, -0.05 + i * 0.016, 0.066, 0.0006, 0.0014);
};
export const pencil =
  (c = '#d9a032'): Draw =>
  (b) => {
    b.push().t(0, 0.01, 0.03).rx(-0.7);
    b.use(plain(), c).cyl(0, -0.06, 0, 0.0036, 0.0036, 0.15, 6);
    b.col('#2a2622').cyl(0, -0.075, 0, 0.0006, 0.0036, 0.015, 6);
    b.col('#c98a86').cyl(0, 0.09, 0, 0.0036, 0.0036, 0.012, 6);
    b.pop();
  };
export const letters =
  (n = 9): Draw =>
  (b) => {
    const r = rng(n);
    for (let i = 0; i < n; i++)
      b.use(plain(), r.pick(['#efe9da', '#e2d4b4', '#dfe3e6', '#d9c6a0'])).box(
        r.r(-0.004, 0.004),
        -0.05 + r.r(-0.004, 0.004),
        i * 0.0035,
        0.19,
        0.105,
        0.003,
      );
    b.col('#a8764a').box(0, -0.002, n * 0.00175, 0.2, 0.004, n * 0.0036 + 0.002);
  };
export const postcard = (): Draw => (b) => {
  b.use(plain(), '#d9c6a0').box(0, -0.07, 0, 0.14, 0.09, 0.001);
  b.col('#5e8ba0').box(0, -0.066, 0.0008, 0.128, 0.078, 0.0008);
};

// ---------- food
export type Crust = 'leaf' | 'bandage' | 'lattice' | 'holes' | 'dome';
/** a pie in its tin, standing on y = 0 */
export const pie =
  (kind: Crust = 'holes', crust = '#cf9450', fill = '#8a4a24'): Draw =>
  (b) => {
    b.use(mat(null, { rough: 0.4, metal: 0.6 }), '#b4b8ba');
    b.lathe(0, 0, 0, [[0.001, 0], [0.088, 0], [0.12, 0.034], [0.132, 0.036], [0.132, 0.04], [0.12, 0.04], [0.088, 0.006]], 22); // prettier-ignore
    const top = kind === 'dome' ? 0.03 : 0.016;
    b.use(plain(), kind === 'lattice' ? fill : crust);
    b.lathe(0, 0.036, 0, [[0.116, 0], [0.1, top * 0.6], [0.05, top], [0.001, top * 1.05]], 22); // prettier-ignore
    b.col('#b87a3a');
    for (let i = 0; i < 22; i++) {
      const a = (i * TAU) / 22;
      b.sphere(Math.cos(a) * 0.12, 0.042, Math.sin(a) * 0.12, 0.0135, 0.009, 0.0135, 7, 5);
    }
    if (kind === 'lattice') {
      b.col(crust);
      for (let i = -2; i <= 2; i++) {
        const l = Math.sqrt(0.0125 - i * i * 0.0019) * 2;
        b.box(i * 0.043, 0.05 + 0.004 * (2 - Math.abs(i)), 0, 0.017, 0.004, l);
        b.box(0, 0.053 + 0.004 * (2 - Math.abs(i)), i * 0.043, l, 0.004, 0.017);
      }
    }
    if (kind === 'holes') {
      b.col('#7a3c1c');
      for (let i = 0; i < 5; i++)
        b.push()
          .ry((i * TAU) / 5)
          .box(0, 0.0475, 0.05, 0.006, 0.004, 0.034)
          .pop();
    }
    if (kind === 'leaf') {
      /* a birch leaf cut from the same dough, with its veins */
      b.col('#e0b06a');
      b.push()
        .t(0, 0.0515, 0.004)
        .rx(-PI / 2);
      b.prism([[0, -0.056], [0.03, -0.03], [0.036, 0], [0.022, 0.03], [0, 0.06], [-0.022, 0.03], [-0.036, 0], [-0.03, -0.03]], 0, 0.004); // prettier-ignore
      b.col('#9c6430').box(0, -0.05, 0.0045, 0.003, 0.104, 0.001);
      for (const q of [-1, 1])
        for (const y of [-0.03, -0.008, 0.014])
          b.push()
            .t(0, y, 0.0045)
            .rz(q * 1)
            .box(0, 0, 0, 0.0026, 0.026, 0.001)
            .pop();
      b.pop();
    }
    if (kind === 'bandage') {
      b.col('#7a3c1c').push().t(-0.01, 0.0505, 0).ry(0.6).box(0, 0, 0, 0.005, 0.003, 0.1).pop();
      b.push().t(0.0, 0.053, 0.0).ry(0.6);
      b.col('#e6b48c').box(0, 0, 0.0, 0.09, 0.0025, 0.026, { r: 0.001 });
      b.col('#f0dcc4').box(0, 0.002, 0.0, 0.028, 0.0018, 0.024);
      b.pop();
    }
  };
/** a bought pie in a box with a window and a picture of itself */
export const boxedPie = (): Draw => (b) => {
  const t = paint('piebox', 256, 256, (g, w, h) => {
    g.fillStyle = '#f0e6cf';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#b8412f';
    g.fillRect(0, 0, w, 58);
    g.fillStyle = '#f0e6cf';
    fit(g, 'CHERRY', w / 2, 32, w * 0.8, 44, F.cap);
    g.fillStyle = '#c98a48';
    g.beginPath();
    g.arc(w / 2, 156, 78, 0, 7);
    g.fill();
    g.fillStyle = '#9c2a2a';
    g.beginPath();
    g.arc(w / 2, 156, 60, 0, 7);
    g.fill();
    g.strokeStyle = '#d9a05a';
    g.lineWidth = 13;
    for (const q of [-34, 0, 34]) {
      g.beginPath();
      g.moveTo(w / 2 + q, 92);
      g.lineTo(w / 2 + q, 220);
      g.moveTo(w / 2 - 62, 156 + q);
      g.lineTo(w / 2 + 62, 156 + q);
      g.stroke();
    }
    g.fillStyle = '#5a4a3a';
    fit(g, 'picture shown larger than pie', w / 2, 244, w * 0.86, 14, F.ov, 600);
  });
  b.use(plain(), '#f0e6cf').box(0, 0, 0, 0.26, 0.062, 0.26, { r: 0.004 });
  b.push()
    .t(0, 0.0632, 0)
    .rx(-PI / 2);
  b.use(flat(t)).pic(0, 0, 0, 0.255, 0.255);
  b.pop();
};
/** half a sandwich in waxed paper */
export const sandwich = (): Draw => (b) => {
  b.push().t(0, -0.02, 0.03);
  b.use(plain(), '#d9b98a').box(0, 0, 0, 0.1, 0.014, 0.085, { r: 0.005 });
  b.col('#e8a83a').box(0, 0.014, 0, 0.104, 0.006, 0.088);
  b.col('#6f8a3a').box(0.02, 0.02, 0.01, 0.05, 0.003, 0.05);
  b.col('#d9b98a').box(0, 0.022, 0, 0.1, 0.014, 0.085, { r: 0.005 });
  b.col('#ece6d6').box(-0.028, -0.002, 0, 0.056, 0.041, 0.092, { r: 0.004 });
  b.pop();
};
export const doughnutBox = (): Draw => (b) => {
  b.use(plain(), '#e7ded0').box(0, 0, 0, 0.24, 0.07, 0.17);
  b.col('#c46a7a').box(0, 0.045, 0, 0.242, 0.008, 0.172);
  b.push().t(0, 0.07, -0.085).rx(-1.0);
  b.col('#e7ded0').box(0, 0, 0.085, 0.24, 0.003, 0.17);
  b.pop();
};
export const toothbrush = (): Draw => (b) => {
  b.push().t(0, 0.03, 0.02).rx(0.3);
  b.use(plain(), '#4f9a8c').box(0, -0.06, 0, 0.01, 0.16, 0.005, { r: 0.002 });
  b.col('#f4f0e6').box(0, 0.076, 0.008, 0.01, 0.024, 0.01);
  b.pop();
};

// ---------- tools of a trade
/** the crossing guard's paddle, held by its handle */
export const paddle = (): Draw => (b) => {
  const t = paint('paddle', 256, 256, (g, w, h) => {
    g.fillStyle = '#c8321f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4ede0';
    fit(g, 'STOP', w / 2, h / 2 + 4, w * 0.8, 104, F.ov, 800);
  });
  b.use(plain(), '#c9b088').cyl(0, -0.1, 0, 0.013, 0.013, 0.42, 9);
  const o: number[][] = [];
  for (let i = 0; i < 8; i++) o.push([Math.cos((i + 0.5) * (TAU / 8)) * 0.19, Math.sin((i + 0.5) * (TAU / 8)) * 0.19]);
  b.push().t(0, 0.47, 0);
  b.col('#f4ede0').prism(o, -0.004, 0.004);
  b.use(flat(t));
  for (const q of [1, -1]) {
    b.push().ry(q > 0 ? 0 : PI);
    const v = o.map(([x, y]) => [x * 0.93, y * 0.93]);
    for (let i = 1; i < 7; i += 2)
      b.quad(
        [v[0][0], v[0][1], 0.0052],
        [v[i][0], v[i][1], 0.0052],
        [v[i + 1][0], v[i + 1][1], 0.0052],
        [v[(i + 2) % 8][0], v[(i + 2) % 8][1], 0.0052],
        [v[0], v[i], v[i + 1], v[(i + 2) % 8]].flatMap(([x, y]) => [x / 0.38 + 0.5, y / 0.38 + 0.5]),
      );
    b.pop();
  }
  b.pop();
};
/** a long pole with a hook and a letter on it, for the signboard of the Vista. Standing on the ground beside the hand */
export const hookPole =
  (letter = 'R'): Draw =>
  (b) => {
    b.use(plain(), '#a98a5c').cyl(0, -0.72, 0, 0.012, 0.012, 2.6, 8);
    b.col('#8f948f').tube([[0, 1.88, 0], [0, 1.95, 0], [0.03, 1.99, 0], [0.06, 1.96, 0], [0.055, 1.92, 0]], 0.005, 5); // prettier-ignore
    b.use(
      flat(
        paint('marq' + letter, 96, 128, (g, w, h) => {
          g.fillStyle = '#efe8d6';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#1c1712';
          fit(g, letter, w / 2, h / 2 + 6, w * 0.8, 112, F.ov, 800);
        }),
      ),
    ).pic(0.05, 1.82, 0.008, 0.15, 0.2);
  };
/** a zinc bucket of flowers. Hangs from its handle */
export const bucket =
  (c: string[] = ['#c8702c', '#d9a032', '#8c2f3a'], seed = 3, stand = false): Draw =>
  (b) => {
    const r = rng(seed);
    b.push().t(0, stand ? 0 : -0.4, 0);
    b.use(mat(null, { rough: 0.45, metal: 0.55 }), '#9aa0a0');
    b.lathe(0, 0, 0, [[0.001, 0.002], [0.09, 0.002], [0.125, 0.22], [0.13, 0.225], [0.118, 0.222]], 18); // prettier-ignore
    b.tube([[-0.125, 0.21, 0], [-0.1, 0.36, 0], [0, 0.4, 0], [0.1, 0.36, 0], [0.125, 0.21, 0]], 0.003, 5); // prettier-ignore
    b.use(plain(), '#3f5a34').cyl(0, 0.17, 0, 0.112, 0.12, 0.05, 14);
    for (let i = 0; i < 20; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.13,
        y = 0.25 + r() * 0.08 + (0.13 - q) * 0.4;
      b.col('#4f6a3c').bar(Math.cos(a) * q * 0.5, 0.18, Math.sin(a) * q * 0.5, Math.cos(a) * q, y, Math.sin(a) * q, 0.0035, 4);
      b.col(r.pick(c)).sphere(Math.cos(a) * q, y, Math.sin(a) * q, 0.03, 0.02, 0.03, 8, 5);
    }
    b.pop();
  };
/** one flower with a pin through it */
export const buttonhole =
  (c = '#e8dfc8'): Draw =>
  (b) => {
    b.use(plain(), '#4f6a3c').cyl(0, -0.045, 0, 0.003, 0.003, 0.05, 5);
    b.sphere(0.012, -0.01, 0, 0.014, 0.003, 0.007, 6, 4);
    b.col(c);
    for (let i = 0; i < 8; i++)
      b.sphere(Math.cos((i * TAU) / 8) * 0.013, 0.008 + (i % 2) * 0.004, Math.sin((i * TAU) / 8) * 0.013, 0.0105, 0.006, 0.0105, 6, 4);
    b.col('#d9a032').sphere(0, 0.013, 0, 0.007, 0.005, 0.007, 6, 4);
  };
/** a coil of lamp wire */
export const wire = (): Draw => (b) => {
  b.use(plain(), '#8a5a34');
  for (let i = 0; i < 5; i++) {
    const p: number[][] = [];
    for (let k = 0; k <= 20; k++)
      p.push([Math.cos((k * TAU) / 20) * (0.085 + i * 0.004), -0.1 + Math.sin((k * TAU) / 20) * (0.085 + ((i * 3) % 5) * 0.003), i * 0.007 - 0.014]);
    b.tube(p, 0.0036, 5, false);
  }
  b.col('#e0d6c0').box(0, -0.02, 0, 0.022, 0.03, 0.045);
};
/** a paper lantern with nothing alight in it. Hangs from its wire */
export const deadLantern =
  (c = '#a5693a'): Draw =>
  (b) => {
    b.use(plain(), '#4a4034').tube([[-0.05, -0.1, 0], [0, 0, 0], [0.05, -0.1, 0]], 0.0025, 5); // prettier-ignore
    b.col(c);
    b.lathe(0, -0.34, 0, [[0.045, 0], [0.075, 0.03], [0.098, 0.08], [0.105, 0.12], [0.098, 0.16], [0.075, 0.21], [0.045, 0.24]], 18); // prettier-ignore
    b.col('#5a3a20');
    for (const [y, r] of [[-0.31, 0.076], [-0.27, 0.095], [-0.22, 0.106], [-0.17, 0.095], [-0.13, 0.076]]) b.lathe(0, y, 0, [[r, -0.002], [r + 0.0025, 0], [r, 0.002]], 18); // prettier-ignore
    b.col('#3a2a1c').cyl(0, -0.345, 0, 0.046, 0.046, 0.008, 14);
  };

// ---------- on a strap
/** half their width and how far they come out in front and at the back, `y` metres above the ground, clothes and all */
const round = (a: Actor, y: number) => {
  const h = a.look.h,
    d = a.B.dim,
    top = a.B.J.neck.y,
    low = a.B.J.thL.y - 0.03 * h,
    /* the bodies say how thick the cloth is lower down. Towards the neck it lies close */
    k = smooth(0.86, 0.975, (y - low) / (top - low));
  return [d.wide(y) - k * Math.max(0, d.wide(top) - 0.048 * h), ...[d.front, d.back].map((f) => f(y) - k * Math.max(0, f(top) - 0.044 * h))];
};
/** a place on their clothes, in front (1) or on the back (-1): `x` and `y` in metres from between the feet, `off` above the cloth */
const cloth = (a: Actor, x: number, y: number, s: number, off = 0) => {
  const [W, F, K] = round(a, y).map((q) => q + off);
  /* bodies are rounder than a box and squarer than a barrel */
  const e = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / W), 2.35)), 1 / 2.35);
  return new THREE.Vector3(x, y, (F - K) / 2 + ((s * (F + K)) / 2) * e);
};
/**
 * Over the right shoulder, beside the collar, and down to the left hip (`low` of their height), over the chest (1) or the back (-1). Both begin at the same
 * place on top of the shoulder
 */
const across = (a: Actor, s: number, off: number, low = 0.5) => {
  const h = a.look.h,
    x0 = 0.78 * a.B.J.upL.x;
  let top = a.B.J.neck.y;
  while (top > 0.7 * h && round(a, top)[0] + off < x0) top -= 0.001 * h;
  const x1 = round(a, low * h)[0] + off;
  return Array.from({ length: 25 }, (_, i) => {
    const t = Math.pow(i / 24, 1.5);
    return cloth(a, lerp(-x0, x1, t), lerp(top, low * h, t), s, off);
  });
};
const xyz = (l: THREE.Vector3[]) => l.map((q) => [q.x, q.y, q.z]);
/** a strap over the right shoulder down to the left hip */
const strap = (b: Builder, a: Actor, c: string, w = 0.012, low = 0.5) =>
  b.use(plain(), c).tube([...xyz(across(a, -1, w * 0.55, low)).reverse(), ...xyz(across(a, 1, w * 0.55, low)).slice(1)], w, 6, false);
/** a bag at the left hip. `sign`: hang the missing poster on it */
export const satchel =
  (
    a: Actor,
    o: { c?: string; w?: number; hh?: number; d?: number; y?: number; flap?: string; sign?: boolean; words?: string; fill?: string } = {},
  ): Draw =>
  (b) => {
    const c = o.c || '#5a3d24',
      w = o.w ?? 0.28,
      hh = o.hh ?? 0.24,
      d = o.d ?? 0.09,
      h = a.look.h,
      y = (o.y ?? 0.5) * h - hh,
      x = Math.max(a.B.dim.wide(y + hh), a.B.dim.wide(y + hh * 0.4)) + 0.008 + d / 2;
    strap(b, a, o.flap || c, 0.012, (o.y ?? 0.5) - 0.005);
    b.push()
      .t(x, y, 0.01)
      .ry(PI / 2);
    b.use(plain(), c).box(0, 0, 0, w, hh, d, { r: 0.02 });
    b.col(o.flap || '#4a301c').box(0, hh * 0.45, d / 2 + 0.004, w + 0.006, hh * 0.56, 0.008, { r: 0.004 });
    if (o.fill)
      for (let i = 0; i < 5; i++)
        b.col(i % 2 ? o.fill : '#cfc8b8').box(-0.01 + i * 0.004, hh - 0.02, -d * 0.3 + i * d * 0.15, w * 0.84, 0.07 + (i % 3) * 0.015, 0.012);
    else b.col('#b8924a').box(0, hh * 0.44, d / 2 + 0.01, 0.026, 0.03, 0.006);
    if (o.words) {
      const t = paint('sat' + o.words, 256, 160, (g, W, H) => {
        g.fillStyle = o.flap || c;
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#e8dfc8';
        const l = o.words!.split('/');
        l.forEach((q, i) => fit(g, q, W / 2, (H * (i + 0.5)) / l.length, W * 0.86, 64, F.cap));
      });
      b.use(flat(t)).pic(0, hh * 0.5, d / 2 + 0.0095, w * 0.72, w * 0.45);
    }
    if (o.sign) {
      b.use(flat(missing())).pic(0.004, hh * 0.46, d / 2 + 0.0105, 0.17, 0.227);
      b.use(plain(), '#c8402c').sphere(0.004, hh * 0.46 + 0.1, d / 2 + 0.014, 0.006, 0.006, 0.004, 6, 4);
    }
    b.pop();
  };
/** round the neck and down to the middle of the chest, to `y` of their height: the two halves of a cord, `x` of their height apart where they end */
const cord = (b: Builder, a: Actor, w: number, y: number, x: number) => {
  const h = a.look.h;
  for (const k of [-1, 1])
    b.tube(xyz(Array.from({ length: 9 }, (_, i) => cloth(a, k * h * lerp(0.046, x, i / 8), h * lerp(0.838, y, i / 8), 1, w + 0.002))), w, 5, false);
};
/** a flashlight on a cord round the neck */
export const lightOnCord =
  (a: Actor): Draw =>
  (b) => {
    const y = 0.7 * a.look.h,
      z = cloth(a, 0, y - 0.06, 1, 0.018).z;
    b.use(plain(), '#3a3028');
    cord(b, a, 0.0035, 0.7, 0.004);
    b.col('#8f948f').cyl(0, y - 0.12, z, 0.014, 0.014, 0.11, 10);
    b.col('#6a7074').cyl(0, y - 0.155, z, 0.023, 0.015, 0.036, 12);
  };
/** a flat band from the right shoulder to the left hip, front and back, lying on whatever they wear */
const band = (b: Builder, a: Actor, w: number, front: THREE.Material, back = front) => {
  for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3(across(a, s, 0.009)),
      T = new THREE.Vector3(),
      N = new THREE.Vector3();
    b.use(s > 0 ? front : back, '#ffffff');
    b.surf(
      32,
      4,
      (u, v) => {
        const p = c.getPoint(u),
          /* on top of the shoulder it lies flat and runs straight to the back */
          k = smooth(0.2, 0, u),
          [W, F, K] = round(a, p.y),
          D = (F + K) / 2;
        T.copy(c.getTangent(u)).lerp(new THREE.Vector3(0, 0, s), k);
        N.set(p.x / (W * W), 0, (p.z - (F - K) / 2) / (D * D) || 0.001 * s)
          .normalize()
          .lerp(new THREE.Vector3(0, 1, 0), k);
        const q = T.cross(N)
            .normalize()
            .multiplyScalar((0.5 - v) * w)
            .add(p),
          x = Math.min(Math.abs(q.x), W) * Math.sign(q.x),
          /* a wide one bends with the chest, too */
          on = cloth(a, x, q.y, s, 0.009);
        /* and there the sleeve comes up under it */
        return [q.x, q.y + 0.02 * smooth(0.4, 0, u), lerp(s > 0 ? Math.max(q.z, on.z) : Math.min(q.z, on.z), q.z, k)];
      },
      { us: 1, vs: 1 },
    );
  }
};
/** the crossing guard's orange, with a strip on it that catches headlights */
export const sash =
  (a: Actor, c = '#e8742c'): Draw =>
  (b) => {
    const m = flat(
      paint('sash' + c, 256, 32, (g, w, H) => {
        g.fillStyle = c;
        g.fillRect(0, 0, w, H);
        g.fillStyle = '#e9e6da';
        g.fillRect(0, H * 0.36, w, H * 0.28);
      }),
    );
    band(b, a, 0.058, m);
  };
/** a ribbon with words on it, for somebody who is in charge of something */
export const ribbon =
  (a: Actor, words: string, c = '#8c2f2a', gold = '#e0bd6a'): Draw =>
  (b) => {
    const t = (key: string, s: string) =>
      flat(
        paint(key + s, 768, 80, (g, w, H) => {
          g.fillStyle = c;
          g.fillRect(0, 0, w, H);
          g.fillStyle = gold;
          g.fillRect(0, 5, w, 4);
          g.fillRect(0, H - 9, w, 4);
          if (s) fit(g, s, w * 0.5, H / 2 + 3, w * 0.62, 46, F.cap);
        }),
      );
    band(b, a, 0.088, t('ribbon', words), t('ribbon', ''));
  };
/** a card on the left side of the chest: a name tag, or a pass with a photograph on it */
export const tag =
  (a: Actor, name: string, o: { c?: string; photo?: boolean } = {}): Draw =>
  (b) => {
    const c = o.c || '#efe9da',
      h = a.look.h,
      x = 0.056 * h,
      y = 0.715 * h,
      [l, r, up] = [cloth(a, x + 0.02, y, 1), cloth(a, x - 0.02, y, 1), cloth(a, x, y + 0.04, 1)],
      p = cloth(a, x, y, 1, 0.003);
    b.push()
      .t(x, y, p.z)
      .ry(Math.atan2(r.z - l.z, 0.04))
      .rx(Math.atan2(up.z - p.z, 0.04));
    b.use(plain(), c).box(0, 0, 0, o.photo ? 0.05 : 0.062, o.photo ? 0.068 : 0.024, 0.003);
    b.use(
      flat(
        paint('tag' + name + c, 160, o.photo ? 218 : 62, (g, w, H) => {
          g.fillStyle = c;
          g.fillRect(0, 0, w, H);
          g.fillStyle = '#26314e';
          if (o.photo) {
            fit(g, 'MARROW DAM', w / 2, 22, w * 0.86, 22, F.ov, 800);
            g.fillStyle = '#9fb0b4';
            g.fillRect(w * 0.2, 44, w * 0.6, 108);
            g.fillStyle = '#4a3226';
            g.beginPath();
            g.arc(w / 2, 88, 24, 0, 7);
            g.fill();
            g.fillRect(w * 0.28, 118, w * 0.44, 34);
            g.fillStyle = '#26314e';
          }
          fit(g, name, w / 2, o.photo ? H - 34 : H / 2 + 2, w * 0.84, o.photo ? 24 : 36, o.photo ? F.cp : F.mk, 700);
        }),
      ),
    ).pic(0, o.photo ? 0.034 : 0.012, 0.0022, o.photo ? 0.05 : 0.062, o.photo ? 0.068 : 0.024);
    b.pop();
  };
/** a newspaper camera on its strap, in front of the chest */
export const camera =
  (a: Actor): Draw =>
  (b) => {
    const h = a.look.h;
    b.use(plain(), '#2a1e18');
    cord(b, a, 0.005, 0.645, 0.034);
    b.push().t(0, 0.6 * h, Math.max(cloth(a, 0, 0.6 * h, 1).z, cloth(a, 0, 0.6 * h + 0.07, 1).z) + 0.02);
    b.use(plain(), '#1d1b19').box(0, 0, 0, 0.135, 0.076, 0.036, { r: 0.006 });
    b.use(mat(null, { rough: 0.35, metal: 0.7 }), '#b4b0a6').box(0, 0.058, 0, 0.137, 0.02, 0.037, { r: 0.004 });
    b.box(0, 0.076, 0, 0.05, 0.016, 0.034, { r: 0.004 });
    b.cyl(-0.045, 0.078, 0, 0.009, 0.009, 0.009, 10);
    b.push()
      .t(0, 0.036, 0.018)
      .rx(PI / 2);
    b.use(plain(), '#23211f').cyl(0, 0, 0, 0.028, 0.027, 0.036, 16);
    b.use(mat(null, { rough: 0.08, metal: 0.2 }), '#3a4654').cyl(0, 0.0362, 0, 0.02, 0.02, 0.001, 16);
    b.pop();
    b.pop();
  };
/** a pencil through a bun, or behind an ear */
export const hairPencil =
  (h: number): Draw =>
  (b) => {
    b.push()
      .t(0.0, 0.945 * h, -0.075 * h)
      .rz(1.1)
      .rx(0.3);
    b.use(plain(), '#d9a032').cyl(0, -0.085, 0, 0.0038, 0.0038, 0.16, 6);
    b.col('#c98a86').cyl(0, 0.075, 0, 0.0038, 0.0038, 0.012, 6);
    b.pop();
  };
/**
 * Something on a head, measured in heads: 0 is the middle of the skull, its top is 0.5 up, the front is +z. Hats go over the hair as it is, so that whoever
 * is put into a scene without `dress` only has no hat on. Short hair ('crop') is 0.06 thick, a head 0.38 wide each way
 */
export const onHead =
  (a: Actor, draw: Draw): Draw =>
  (b) => {
    const hh = a.B.hh;
    b.push()
      .t(0, a.look.h - hh / 2, 0.012 * a.look.h)
      .s(hh);
    draw(b);
    b.pop();
  };
/** the cap of somebody who owns four rowboats: 0 is where it sits on the forehead */
export const skipper: Draw = (b) => {
  b.push().s(1, 1, 1.1);
  b.use(plain(), '#1c2434');
  b.lathe(0, 0, 0, [[0.396, -0.05], [0.41, 0], [0.412, 0.085]], 24); // prettier-ignore
  b.col('#e6e0d0').lathe(0, 0, 0, [[0.41, 0.08], [0.462, 0.135], [0.486, 0.19], [0.45, 0.238], [0.26, 0.262], [0.001, 0.266]], 24); // prettier-ignore
  b.col('#c8a24a').tube([[-0.37, 0.012, 0.19], [-0.2, 0, 0.37], [0, -0.006, 0.422], [0.2, 0, 0.37], [0.37, 0.012, 0.19]], 0.011, 5); // prettier-ignore
  b.sphere(0, 0.075, 0.42, 0.042, 0.05, 0.02, 8, 6);
  /* the peak, from above and from below */
  b.col('#15120f');
  for (const flip of [false, true])
    b.surf(
      14,
      3,
      (u, v) => {
        const a = (u - 0.5) * 2.1,
          r = 0.405 + v * 0.17 * Math.cos(a * 0.8);
        return [Math.sin(a) * r, -0.03 - v * 0.085 - (flip ? 0.008 : 0), Math.cos(a) * r];
      },
      { flip: !flip },
    );
  b.pop();
};
/** a sailor's white hat. `tip` forward, `roll` to one side */
export const whiteHat =
  (tip = 0.1, roll = 0): Draw =>
  (b) => {
    b.push().rx(tip).rz(roll).s(1, 1, 1.1);
    b.use(mat('fabric'), '#f2efe6');
    b.lathe(0, 0, 0, [[0.4, 0], [0.402, 0.1], [0.39, 0.205], [0.32, 0.3], [0.17, 0.346], [0.001, 0.354]], 24); // prettier-ignore
    /* the brim, turned up all the way round */
    b.lathe(0, 0, 0, [[0.4, -0.02], [0.438, 0], [0.468, 0.15], [0.458, 0.17], [0.428, 0.158], [0.402, 0.03]], 24); // prettier-ignore
    b.pop();
  };
/** a hat, put on: 0.2 of a head above the middle of the skull, a little further back than forward, and over short hair */
export const putOn = (a: Actor, hat: Draw, y = 0.2) =>
  wear(
    a,
    'head',
    'hat',
    onHead(a, (b) => {
      b.push().t(0, y, -0.02).s(1.1);
      hat(b);
      b.pop();
    }),
  );
/**
 * A look with a face of its own (`face`: Partial<Face> in src/actors/head.ts), a face when nothing happens (`rest`: a row of face.ts) and a manner: what the
 * hands say, what somebody does while they wait, how they stand (anim.ts). Bodies that know nothing of these pass over them
 */
export const looks = (l: Look & { face?: object; rest?: object; manner?: object }): Look => l;
/** do the heads know about faces? Then they know a close cut ('fade') and pressed hair, too */
export const finer = () => 'face' in CAST.june;
/** a baker's headscarf: over the top of the head, behind the ears, tied at the nape. The bun looks out behind it */
export const headscarf =
  (c: string, edge: string): Draw =>
  (b) => {
    const path = new THREE.CatmullRomCurve3(
        [[0, -0.42, -0.9], [0.62, -0.34, -0.66], [0.98, 0.1, -0.3], [0.66, 0.72, 0.06], [0, 1, 0.16], [-0.66, 0.72, 0.06], [-0.98, 0.1, -0.3], [-0.62, -0.34, -0.66], [0, -0.42, -0.9]].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize()), // prettier-ignore
      ),
      /* a head with its hair on */
      on = (d: THREE.Vector3, off = 0) => d.multiplyScalar(1 / Math.hypot(d.x / (0.495 + off), d.y / (0.635 + off), d.z / (0.545 + off))),
      at = (u: number, v: number, off = 0) => {
        const d = path.getPointAt(Math.min(1, Math.max(0, u))).normalize(),
          side = path
            .getTangentAt(Math.min(1, Math.max(0, u)))
            .cross(d)
            .normalize(),
          top = smooth(0.24, 0.5, 0.5 - Math.abs(u - 0.5)),
          half = lerp(0.07, 0.36, top);
        /* folds run along it, and close up where it is tied */
        return on(d.addScaledVector(side, (0.5 - v) * 2 * half), off + 0.008 * Math.sin(v * 19 + u * 6) * (1.2 - top)).toArray();
      };
    b.use(mat(null, { rough: 0.9, key: 'lap', side: THREE.DoubleSide } as any), c);
    b.surf(52, 10, (u, v) => at(u, v));
    b.col(edge);
    for (const v of [0.02, 0.98])
      b.tube(
        Array.from({ length: 41 }, (_, i) => at(i / 40, v, 0.004)),
        0.01,
        5,
      );
    const [x, y, z] = at(0, 0.5, 0.02);
    b.col(c).sphere(x, y, z, 0.05, 0.042, 0.036, 8, 6);
    for (const k of [-1, 1])
      b.surf(3, 6, (u, v) => [
        x + k * (0.02 + 0.09 * v) + (u - 0.5) * (0.05 + 0.05 * v),
        y - 0.15 * v,
        z - 0.01 - 0.05 * Math.sin(v * 2.4) + 0.012 * u,
      ]);
  };

// ---------- cloth
/** a uniform coat lying over somebody's knees and chest, or over the arm of a bench */
export const coat =
  (c = '#4a4636', w = 0.5, l = 0.62): Draw =>
  (b) => {
    b.use(mat('fabric'), c);
    b.surf(10, 10, (u, v) => {
      const x = (u - 0.5) * w,
        z = (v - 0.5) * l;
      return [
        x,
        0.03 +
          0.016 * Math.sin(u * 9 + v * 3) +
          0.012 * Math.sin(v * 13) -
          1.1 * x * x -
          (Math.abs(z) > l * 0.36 ? (Math.abs(z) - l * 0.36) * 0.8 : 0),
        z,
      ];
    });
  };
/** the same coat over somebody who sleeps sitting up: from the collar bones down over the knees. Drawn from between the feet, z forward */
export const coatOver =
  (c = '#4a4636'): Draw =>
  (b) => {
    const p = [[1.1, 0.17], [0.98, 0.2], [0.84, 0.21], [0.76, 0.28], [0.74, 0.42], [0.7, 0.52], [0.56, 0.56], [0.42, 0.55]]; // prettier-ignore
    b.use(mat('fabric'), c);
    b.surf(14, 21, (u, v) => {
      const f = v * (p.length - 1),
        i = Math.min(p.length - 2, Math.floor(f)),
        k = f - i,
        x = u - 0.5,
        w = 0.56 + 0.08 * v,
        drop = Math.pow(Math.abs(x) * 2, 4);
      return [
        x * w,
        p[i][0] + (p[i + 1][0] - p[i][0]) * k - drop * (v > 0.35 ? 0.09 : 0.02) + 0.008 * Math.sin(u * 17 + v * 9),
        p[i][1] + (p[i + 1][1] - p[i][1]) * k - drop * (v < 0.4 ? 0.1 : 0) + 0.01 * Math.sin(u * 11 - v * 6),
      ];
    });
    b.use(plain(), '#3a3628').box(0, 1.09, 0.165, 0.26, 0.05, 0.035, { r: 0.012 });
    b.col('#c8a84a').box(0.12, 0.93, 0.215, 0.05, 0.06, 0.006);
  };
/** a wooden ladder leaning away from whoever climbs it, foot at the origin, top towards +z */
export const ladder =
  (h = 2.6, lean = 0.24): Draw =>
  (b) => {
    b.use(mat('wood'), '#c09a62');
    b.push().rx(lean);
    for (const q of [-1, 1]) b.box(q * 0.2, 0, 0, 0.034, h, 0.06);
    for (let y = 0.26; y < h - 0.1; y += 0.28) b.box(0, y, 0, 0.4, 0.03, 0.04);
    b.pop();
  };
const wool = () =>
  paint('lap blanket', 512, 512, (g, w, h) => {
    const r = rng(1951);
    g.fillStyle = '#8f8068';
    g.fillRect(0, 0, w, h);
    /* two threads of every color, never quite even */
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,48,36,.16)' : 'rgba(236,222,190,.14)';
      g.fillRect(r() * w, r() * h, r() < 0.5 ? 16 : 3, r() < 0.5 ? 3 : 14);
    }
    g.fillStyle = 'rgba(58,40,30,.55)';
    for (let i = 0; i < 9; i++) g.fillRect(((i + 0.3) / 9) * w, 0, 9, h);
    for (let i = 0; i < 5; i++) g.fillRect(0, ((i + 0.4) / 5) * h, w, 13);
    g.fillStyle = 'rgba(200,170,110,.5)';
    for (let i = 0; i < 9; i++) g.fillRect(((i + 0.3) / 9) * w + 15, 0, 3, h);
    for (let i = 0; i < 5; i++) g.fillRect(0, ((i + 0.4) / 5) * h + 21, w, 4);
    g.fillStyle = '#5c4636';
    g.fillRect(0, h - 12, w, 12);
  });
/**
 * One blanket over the knees of everybody who sits in a row: `xs` is where they sit, `top` how high their knees are above their feet, wool and all.
 * `cloth` makes something else of it (a coat, an apron), `wide` is half of what lies on one lap, `drop` how far it hangs down in front
 */
export const blanket =
  (xs: number[], { top = 0.7, wide = 0.36, drop = 0.44, cloth = '' } = {}): Draw =>
  (b) => {
    const x0 = Math.min(...xs) - wide,
      x1 = Math.max(...xs) + wide,
      over = (x: number) => Math.max(...xs.map((c) => smooth(wide + 0.01, wide * 0.53, Math.abs(x - c)))),
      R = 0.06;
    if (cloth) b.use(mat(null, { rough: 0.9, key: 'lap', side: THREE.DoubleSide } as any), cloth);
    else b.use(flat(wool()));
    b.surf(56, 22, (u, v) => {
      const x = lerp(x0, x1, u),
        /* between two people it hangs down to the seat */
        k = over(x),
        y = top - 0.2 * (1 - k),
        edge = 0.46 - 0.05 * (1 - k),
        s = v * (0.4 + drop) - 0.4;
      if (s < 0) return [x, y + 0.04 * smooth(-0.22, -0.4, s), lerp(edge, 0.05, -s / 0.4)];
      const a = Math.min(PI / 2, s / R),
        down = Math.max(0, s - (R * PI) / 2),
        fold = (Math.sin(x * 23 + 1) * 0.014 + Math.sin(x * 41) * 0.007) * smooth(0, 0.22, down);
      return [x, y - R * (1 - Math.cos(a)) - down, edge + R * Math.sin(a) + fold - down * 0.1];
    });
  };
/** the same on somebody who is sitting now (whoever stands has nothing on their knees). It stays where they sit */
export const lap = (s: Dir, a: Actor, xs = [0], o?: Parameters<typeof blanket>[1]) => {
  if (a.an.mode === 'sit') beside(s.w, a, 0, 0, blanket(xs, o), 0, 0);
};
/** a crate to sit on */
export const crate =
  (c = '#a8824e', w = 0.5, h = 0.36, d = 0.36): Draw =>
  (b) => {
    b.use(mat('plank'), c);
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) b.box(0, 0.02 + (i * h) / 3, (q * d) / 2, w, h / 3 - 0.025, 0.014);
    for (const q of [-1, 1]) {
      b.box((q * (w - 0.03)) / 2, 0, 0, 0.03, h, d - 0.02);
      for (let i = 0; i < 3; i++) b.box((q * w) / 2, 0.02 + (i * h) / 3, 0, 0.012, h / 3 - 0.025, d);
    }
    b.box(0, h, 0, w + 0.01, 0.016, d + 0.01);
  };
/** a bundle of newspapers tied with string, low enough for a boy */
export const bundle =
  (h = 0.34): Draw =>
  (b) => {
    const r = rng(11);
    for (let i = 0; i < 11; i++)
      b.use(plain(), i % 2 ? '#d9d3c4' : '#c9c2b0').box(r.r(-0.006, 0.006), (i * h) / 11, r.r(-0.006, 0.006), 0.4, h / 11, 0.3);
    b.col('#7a5a34')
      .box(0, 0, 0, 0.408, h + 0.004, 0.006)
      .box(0, 0, 0, 0.006, h + 0.004, 0.308);
  };

// The Quarter Moon: eight machines, a claw, a pinball table, slush, a wall of names, and in the corner the thing it is called after.
// Open to the street, with a curtain for a door. By day somebody can visit it. On the worst night of the year it is where they make a stand:
// `w.obj.arc` (the eight cabinets and the breaker) and the marks `arcin arcback arcdoor arcmid` belong to that scene. Do not move them.
import * as THREE from 'three';
import type { LightDef, World } from '../../../core/world';
import type { Builder } from '../../../gfx/builder';
import { mat } from '../../../gfx/materials';
import { glowsOf } from '../../../kit/glows';
import { board } from '../../../kit/signs';
import { PI, V } from '../../../core/util';
import { FRONT as STREET, lit as after, type Lot, type Shop, type When } from '../shell';
import { kind, M, view, woken, shots, type Shots } from '../common-b';
import { machines, type Cab } from './cabs';
import { claw, type Claw } from './claw';
import { booth, canoe, champs, envelope, ground, paper, rules, view as fromOutside } from './paper';
import { pinball, Reels, type Pinball } from './pinball';
import { BACK, FRONT, H, room, type RoomObj } from './room';
export { arcadeLife } from './life';
/** everything a scene can get hold of, in `w.obj.arcade.obj` */
export interface ArcadeObj extends RoomObj {
  /** camera places that have been looked at with people on the marks: `[from, look]`, good with fov 36 to 58 */
  shots: Shots;
  /** how it looks on a day of the week. The street has done this for its own day */
  dress(day: string): void;
  /** the same eight as in `w.obj.arc.cabs`, four on the left from the door on, four on the right */
  cabs: Cab[];
  breaker: THREE.Vector3;
  claw: Claw;
  pinball: Pinball;
  live: THREE.Group;
}
const W = 11.6,
  D = 13,
  Y = 0.14;
export function arcade(w: World, l: Lot, v: When, day: string = w.obj.day) {
  const z = STREET[l.side],
    dark = after(v),
    lit = v !== 'final',
    P = paper(),
    X = {} as ArcadeObj,
    out = w.b,
    n0 = w.lights.length;
  out.push().t(l.x, Y, z);
  /* ---- what is always there: brick, glass, the sign, something to stand on */
  out.use(mat('brick'), '#b8a0b0');
  for (const s of [1, -1]) {
    out.box(s * (W / 2 - 0.15), -0.3, -D / 2, 0.3, H + 3.4, D);
    out.solid(s * (W / 2 - 0.15), -1, -D / 2, 0.3, 8, D);
  }
  out.box(0, -0.3, -D + 0.15, W, H + 3.4, 0.3);
  out.solid(0, -1, -D + 0.15, W, 8, 0.3);
  out.box(0, H - 0.6, -0.3, W, 3.7, 0.6);
  for (const s of [1, -1]) {
    const m = s * (W / 4 + 0.6),
      pw = W / 2 - 1.2;
    out.box(m, -0.3, -0.3, pw, 1.0, 0.6);
    out.solid(m, -0.3, -0.3, pw, 3.4, 0.6, { nocam: true });
    out.box(s * 1.32, 0.7, -0.3, 0.24, 2.2, 0.6);
    out.use(M.dark(), '#6a2a3a');
    out.box(m, 0.7, -0.04, pw, 0.07, 0.1);
    out.box(m, 2.82, -0.04, pw, 0.08, 0.1);
    for (const q of [-0.5, 0, 0.5]) out.box(s * 3.62 + q * 4.3, 0.7, -0.04, 0.07, 2.16, 0.09);
    out.use(mat('brick'), '#b8a0b0');
  }
  const cast = out.cast;
  out.cast = false;
  out.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.07, env: 1.4, key: 'arcglass' }), '#bcd0d0');
  for (const s of [1, -1]) out.pic(s * (W / 4 + 0.72), 1.8, -0.02, W / 2 - 1.44, 2.1);
  out.cast = cast;
  out.use(mat('concrete'), '#8a8480');
  out.box(0, -0.2, -0.3, W - 0.6, 0.208, 0.6);
  out.solid(0, -1, -D / 2, W, 1.015, D);
  out.use(M.matte(), '#1b1f45');
  out.box(0, H, -D / 2, W, 0.15, D);
  out.solid(0, H, -D / 2, W, 0.3, D);
  /* the sign and the crescent over it: enamel by day, and lit from inside once it gets dark */
  const sign = w.light(0, 4.0, 1.2, '#ffd07a', 12, 7, { tag: 'shop', noPool: true });
  sign.on = dark;
  const name = board(out, 0, 4.0, 0.06, W * 0.9, 1.2, 'Quarter Moon', { bg: '#1c1838', fg: '#ffd05a', sub: 'arcade. snacks. no running' });
  const crescent = (b: Builder, r: number) =>
    b.tube(
      Array.from({ length: 15 }, (_, i) => {
        const a = 0.9 + (i / 14) * 4.5;
        return [-W * 0.36 + Math.cos(a) * 0.8, 5.8 + Math.sin(a) * 0.8, 0.1];
      }),
      (t) => r + 0.11 * Math.sin(t * PI),
      7,
    );
  out.use(M.dark(), '#d8a840');
  crescent(out, 0.018);
  if (dark || w.obj.asleep) {
    const G = glowsOf(w);
    G.panel(sign, out, '#ffffff', 1.5, (b) => b.pic(0, 4.0, 0.072, W * 0.9, 1.2), { cut: name });
    G.panel(sign, out, '#ffd05a', 4, (b) => crescent(b, 0.021));
  }
  /* what the street knows about every front: how wide, how deep, how high, and which light it is */
  const at = out.world(0, 0, 1.6);
  (w.obj.fronts ||= []).push({ front: at, y: Y, light: sign, neon: null, doorX: 0, W, D, H: H + 3.1, door: out.world(0, 0, 0.8) });
  /* ---- the inside, in the same words as every other shop */
  const p0 = out.world(0, 0, 0),
    L = new THREE.Group(),
    /* lamps that somebody has to switch on */
    still = new Set<LightDef>();
  L.position.copy(p0);
  L.updateMatrixWorld();
  const S = {
    id: 'arcade',
    W,
    D,
    H,
    open: true,
    lit,
    obj: { live: L },
    at: (x: number, y: number, zz: number) => V(p0.x + x, p0.y + y, p0.z + zz),
    yaw: (k: number) => k,
    mark(n: string, x: number, zz: number, k = 0) {
      w.mark('arcade.' + n, p0.x + x, p0.z + zz, k, p0.y + 0.017);
    },
    light(x: number, y: number, zz: number, c: string, i: number, r: number, o: any = {}) {
      const g = w.light(0, 0, 0, c, i, r, { tag: 'arcade', ...o });
      g.p.copy(S.at(x, y, zz));
      g.on = o.on ?? lit;
      if (o.on === false) still.add(g);
      return g;
    },
    lock() {},
  } as unknown as Shop;
  w.obj.arcade = S;
  S.room = w.room(0, -D / 2, dark ? 20 : 17, (b) => {
    const keep = w.b;
    w.b = b;
    b.push();
    try {
      room(w, b, S, L, X, v);
      const G = new THREE.Group();
      L.add(G);
      X.cabs = machines(w, b, P, G, { W, lit, world: S.at, on: () => S.room.on });
      /* the table that nudges, and the hand that means well */
      const reels = new Reels(w),
        g1 = new THREE.Group(),
        g2 = new THREE.Group();
      g1.position.set(3.1, 0.017, -1.28);
      g1.rotation.y = -PI / 2;
      g2.position.set(-2.95, 0.017, -1.2);
      g2.rotation.y = PI / 2;
      L.add(g1, g2);
      L.updateMatrixWorld(true);
      const l1: THREE.Object3D[] = [],
        l2: THREE.Object3D[] = [];
      b.push()
        .t(3.1, 0.017, -1.28)
        .ry(-PI / 2);
      X.pinball = pinball(w, S, b, g1, reels, l1);
      b.pop();
      b.push()
        .t(-2.95, 0.017, -1.2)
        .ry(PI / 2);
      X.claw = claw(b, g2, reels, -1, l2);
      b.pop();
      S.light(3.3, 1.9, -1.28, '#ffd08a', 4, 2.4, { pri: 0.8, mesh: l1 as any });
      S.light(-2.85, 1.62, -1.2, '#fff0d8', 5, 2.4, { pri: 0.9, mesh: l2 as any });
    } finally {
      w.b = keep;
    }
    b.pop();
  });
  S.room.g.add(L);
  /* from across the street the inside is one painted card */
  const alt = new THREE.Group(),
    c = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.6, 2.9), M.matte());
  c.position.copy(S.at(0, 1.45, -0.62));
  alt.add(c);
  w.scene.add(alt);
  alt.visible = false;
  S.room.alt = alt;
  view(w, S, 'arcade', fromOutside, -0.62);
  /* the last night: all of it waits for the sign */
  const mine = w.lights.slice(n0).filter((q) => q !== sign && !still.has(q));
  woken(w, (on) => {
    S.lit = on;
    for (const q of mine) q.on = on;
  });
  X.breaker = S.at(3.9, 1.4, BACK + 0.3);
  X.live = L;
  X.dress = (d) => {
    const k = kind(d);
    P.again('rules', rules(k));
    P.again('booth', booth(k));
    P.again('canoe', canoe(k));
    P.again('envelope', envelope(k === 'sat'));
    P.again('ground', ground(k));
    P.again('champs', champs);
    X.canoe(k === 'mon' ? 'up' : k === 'wed' ? 'gone' : 'wet');
    X.torch(k !== 'sat');
    X.moon.card(k === 'wed');
    X.claw.day(k === 'mon' ? 0 : k === 'wed' ? 1 : 2);
  };
  X.shots = shots(S, {
    room: [
      [0.4, 1.5, -0.5],
      [-0.3, 1.35, -8],
    ],
    booth: [
      [-0.9, 1.5, -8.0],
      [-3.0, 1.45, -12],
    ],
    curtis: [
      [-3.05, 1.5, -10.1],
      [-4.5, 1.42, -11.7],
    ],
    prizes: [
      [0.4, 1.5, -9.6],
      [0.3, 1.3, -12.7],
    ],
    names: [
      [-1.3, 1.5, -10.0],
      [-2.1, 1.6, -12.7],
    ],
    moon: [
      [1.9, 1.45, -9.4],
      [4.6, 1.0, -11.7],
    ],
    snacks: [
      [2.7, 1.45, -5.0],
      [5.4, 1.15, -6.3],
    ],
    left: [
      [-1.2, 1.5, -2.2],
      [-5.4, 1.3, -4.6],
    ],
    right: [
      [1.2, 1.5, -2.2],
      [5.4, 1.3, -4.6],
    ],
    claw: [
      [-1.4, 1.45, -1.0],
      [-3.0, 1.25, -1.2],
    ],
    pinball: [
      [1.75, 1.6, -1.6],
      [3.3, 0.95, -1.25],
    ],
    back: [
      [0, 1.6, -11.0],
      [0.2, 1.3, 0],
    ],
  });
  X.dress(day);
  Object.assign(S.obj, X);
  /* the names the night of the lanterns knows them by */
  w.obj.arc = { cabs: X.cabs, breaker: X.breaker };
  w.mark('arcin', l.x, z - 2.2, PI, Y)
    .mark('arcback', l.x, z - 9.8, PI, Y)
    .mark('arcdoor', l.x, z + 2, PI, Y)
    .mark('arcmid', l.x, z - 6, 0, Y);
  X.cabs.forEach((_, i) => S.mark('cab' + (i + 1), i < 4 ? -4 : 4, -2.4 - (i % 4) * 2.5, i < 4 ? -PI / 2 : PI / 2));
  S.mark('c', -1.95, -1.2, -PI / 2);
  S.mark('pinball', 1.92, -1.28, PI / 2);
  S.mark('in', 0, -1.6, PI);
  S.mark('door', 1.9, 0.5, 0);
  S.mark('window', 3.6, 1.1, PI);
  /* on that night nobody comes in from outside to indoors: the camera, the air and the footsteps stay as they are in the street */
  if (v !== 'fest' && v !== 'final')
    S.zone = w.zone('arcade', [l.x - W / 2, z - D, l.x + W / 2, z + FRONT + 0.1], { interior: true, amb: 'arcade', surf: 'carpet', exposure: 1.06 });
  P.wake(w, S.at(0, 1.5, 0));
  out.pop();
  return S;
}

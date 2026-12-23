// Toivo's. Two chairs, two mirrors that look at each other, a fish that has not finished growing, and a ball game from 1958.
import * as THREE from 'three';
import type { World } from '../../../core/world';
import { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import { missing } from '../../../kit/signs';
import { PI, rng, TAU, V } from '../../../core/util';
import { lit as after, type Lot, type Shop, type When } from '../shell';
import { card, checks, glaze, hoop, kind, M, part, path, shop, till, view, woken, type Till, shots, type Shots } from '../common-b';
import { mirrors, type Mirrors } from './glass';
import { calendar, clock, DOOR, label, note, paper, plank, story, told, view as fromOutside, wireless as wish } from './paper';
import { bottles, chair, combs, fish, hair, pole, wireless, type Chair } from './parts';
export { barberLife } from './life';
/** everything a scene can get hold of, in `w.obj.barber.obj` */
export interface BarberObj {
  /** camera places that have been looked at with people on the marks: `[from, look]`, good with fov 36 to 58 */
  shots: Shots;
  /** how it looks on a day of the week. The street has done this for its own day */
  dress(day: string): void;
  chairs: [Chair, Chair];
  fish: ReturnType<typeof fish>;
  mirrors: Mirrors;
  till: Till;
  /** the wireless: where the voice comes from */
  radio: THREE.Vector3;
  /** the board for small customers: lies across the arms of the second chair, or leans on the wall */
  plank(across: boolean): void;
  plankAt: THREE.Vector3;
  checkers: THREE.Vector3;
  /** play the move that Koski has been thinking about since August */
  move(done: boolean): void;
  team: THREE.Vector3;
  /** the rack with the shaving mugs, four of them washed */
  mugs: THREE.Vector3;
  /** the frame with everybody's first curl */
  firsts: THREE.Vector3;
  page: THREE.Vector3;
  /** the calendar, with a ring round the day that Toby is coming */
  cal: THREE.Vector3;
  comb: THREE.Vector3;
  /** the pole outside */
  pole: ReturnType<typeof pole>;
  /** what lies on the floor: 'about', 'heap' or nothing */
  hair(k: 'about' | 'heap' | null): void;
  /** a wire hanger on the third hook, for whoever needs to build an antenna */
  hanger: THREE.Object3D;
  /** towels and a thermos for whoever has been out looking */
  towels(on: boolean): void;
  /** the MISSING poster on the mirror: hidden until a scene shows it. `posterAt` is where it goes */
  poster: THREE.Object3D;
  posterAt: THREE.Vector3;
  /** the cushion in the window and the seat of the second chair: where a cat would lie. `y` is what it lies on */
  cat: { window: THREE.Vector3; chair(): THREE.Vector3 };
}
const HW = 3.25,
  BZ = -8.75,
  OX = '#6a1f1a',
  GREEN = '#a9bfa6',
  C1 = -2.75,
  C2 = -4.95,
  CX = -1.62;
export function barber(w: World, l: Lot, v: When, day?: string) {
  const P = paper(),
    lit = v !== 'final',
    X = {} as BarberObj;
  const S = shop(
    w,
    l,
    {
      id: 'barber',
      name: 'Toivo’s',
      sub: 'barber',
      w: 7,
      bg: '#efe2c4',
      fg: '#8c2f24',
      seed: 8.4,
      lit,
      dark: after(v),
      open: lit,
      floor: mat('tile'),
      floorCol: '#d8d0b8',
      surf: 'tile',
      amb: 'barber',
      wallCol: GREEN,
      ceilCol: '#eee8d8',
      door: 1.9,
      exposure: 1.08,
      see: 10,
    },
    (b, s, L) => inside(w, b, s, L, X),
  );
  glaze(S, '#8c2f24');
  view(w, S, 'barber', fromOutside);
  X.mirrors = mirrors(
    w,
    S,
    { x: -HW + 0.05, z0: -1.62, z1: -6.2, y0: 1.08, y1: 2.12, n: 1 },
    { x: HW - 0.05, z0: -2.5, z1: -6.2, y0: 1.08, y1: 2.12, n: -1 },
  );
  outside(w, S, X, v);
  X.dress = (d) => {
    const k = kind(d),
      n = told();
    P.again('door', card(DOOR[k], { bg: '#f4f1e6', fg: '#24406a', tape: true }));
    P.again('cal', calendar(d));
    P.again('clock', clock(k));
    P.again('note', note(k));
    P.again('plank', plank(k));
    P.again('wireless', wish(k));
    P.again('fish', label(n));
    P.again('sheet', story(n));
    X.fish.len(n);
    X.hair(k === 'wed' ? 'heap' : 'about');
    X.towels(k === 'wed');
    X.move(k === 'sat');
    X.plank(k !== 'sat');
  };
  X.shots = shots(S, {
    room: [
      [1.9, 1.5, -0.9],
      [-0.9, 1.2, -6],
    ],
    toivo: [
      [-0.5, 1.5, -1.95],
      [-2.42, 1.4, -2.87],
    ],
    chair: [
      [0.25, 1.35, -2.2],
      [-1.62, 1.1, -2.75],
    ],
    mirror: [
      [0.3, 1.5, -3.9],
      [-3.2, 1.5, -4.0],
    ],
    seats: [
      [0.4, 1.4, -4.4],
      [3.1, 0.8, -4.4],
    ],
    back: [
      [0.1, 1.5, -5.4],
      [0, 1.6, -8.7],
    ],
    desk: [
      [-0.9, 1.5, -6.1],
      [-1.7, 1.2, -8.6],
    ],
    window: [
      [-0.9, 1.4, 1.7],
      [-1.0, 0.95, -0.4],
    ],
  });
  X.dress(day ?? w.obj.day);
  woken(w, (on) => X.pole.on(on));
  Object.assign(S.obj, X);
  P.wake(w, S.at(0, 1.5, 0));
  return S;
}
function inside(w: World, b: Builder, S: Shop, L: THREE.Group, X: BarberObj) {
  b.cast = false;
  /* small tiles, cream and green, walked on in rings round two chairs */
  const ring = (x: number, z: number, cz: number) => {
    const d = Math.hypot(x - CX, z - cz);
    return Math.max(0, 1 - Math.abs(d - 0.72) / 0.34);
  };
  const c0 = new THREE.Color(),
    worn0 = new THREE.Color('#b9b29c');
  checks(b, S, 0.31, (i, j, x, z, edge) => {
    const k = Math.max(ring(x, z, C1), ring(x, z, C2)),
      p = path(x, z, [1.9, -0.2], [0.5, -7.2], 0.62);
    /* the one by the door is from a kitchen in Skandia. It was only until Friday */
    if (i === 17 && j === 3) return c0.set('#9a4a34');
    c0.set(edge ? '#2f5244' : (i + j) % 2 ? '#3f6656' : '#ddd3b8');
    return c0.lerp(worn0, 0.62 * k + 0.3 * p).multiplyScalar(1 - 0.12 * p);
  });
  /* white tiles to the elbow, a green line, then paint */
  b.use(mat('tile'), '#eee9da');
  for (const s of [1, -1]) b.box(s * (HW - 0.008), 0, -4.4, 0.016, 1.02, 8.6);
  b.box(0, 0, BZ + 0.008, HW * 2, 1.02, 0.016);
  b.use(M.shiny(), '#2f5a4a');
  for (const s of [1, -1]) b.box(s * (HW - 0.012), 1.02, -4.4, 0.026, 0.035, 8.6);
  b.box(0, 1.02, BZ + 0.012, HW * 2, 0.035, 0.026);
  const bulb = (S.obj.bulb = glow('#fff0d2', 1.25));
  backbar(b, S, L, X, bulb);
  X.chairs = [chair(w, S, b, L, CX, C1, PI / 2 - 0.2, OX), chair(w, S, b, L, CX, C2, PI / 2 - 0.06, OX)];
  waiting(w, b, S, L, X);
  backWall(w, b, S, L, X);
  /* two white globes and the tube over the glass */
  for (const z of [-2.9, -6.2]) {
    b.use(M.chrome(), '#c8a85a');
    b.cyl(0.35, 2.78, z, 0.012, 0.012, S.H - 2.78, 8);
    b.cyl(0.35, S.H - 0.03, z, 0.06, 0.09, 0.03, 16);
    b.cyl(0.35, 2.7, z, 0.075, 0.05, 0.08, 16);
    b.use(bulb);
    b.sphere(0.35, 2.57, z, 0.165, 0.15, 0.165, 20, 14);
  }
  S.light(0.35, 2.5, -2.9, '#ffe4b8', 15, 7, { pri: 1.5, mesh: { material: bulb } as any });
  S.light(0.35, 2.5, -6.2, '#ffe0b0', 14, 7, { pri: 1.4 });
  S.light(-2.7, 2.25, -3.9, '#fff0d8', 5, 4.4, { fl: 'tube', pri: 1.1 });
  X.hair = ((): BarberObj['hair'] => {
    const cols = ['#5a3620', '#c8a05a', '#9a9a98'],
      a = hair(
        L,
        [
          [CX, C1],
          [CX, C2],
        ],
        3,
        null,
        cols,
      ),
      h = hair(L, [], 4, [-0.62, -7.35], cols);
    return (k) => {
      a.visible = k === 'about';
      h.visible = k === 'heap';
    };
  })();
  X.hair('about');
  /* the broom that made the heap */
  b.push().t(-1.66, 0, -8.6).rx(-0.05).rz(-0.05);
  b.use(M.wood(), '#c89a5a');
  b.cyl(0, 0.1, 0, 0.012, 0.012, 1.25, 8);
  b.box(0, 0.06, 0, 0.3, 0.05, 0.05);
  b.use(M.cloth(), '#2a2018');
  b.box(0, 0, 0, 0.3, 0.07, 0.06);
  b.pop();
  S.mark('counter', -2.15, -7.95, 0);
  S.mark('till', -1.9, -6.55, PI);
  S.mark('work', -2.42, C1 - 0.12, PI / 2);
  S.mark('work2', -2.42, C2, PI / 2);
  S.mark('a', 0.85, -3.7, -PI / 2);
  S.mark('b', 0.2, -7.6, PI);
  S.mark('c', 1.2, -6.9, -2.2);
  S.mark('fish', 0.35, -7.45, PI);
  for (const [i, z] of [C1, C2].entries()) {
    const p = S.at(CX + 0.06, 0.58 + 0.06 - 0.46, z);
    w.mark(`barber.chair${i + 1}`, p.x, p.z, S.yaw(PI / 2 - (i ? 0.06 : 0.2)), p.y);
  }
  {
    const p = S.at(CX, 0.65, C2);
    w.mark('barber.cat', p.x, p.z, S.yaw(PI / 2), p.y);
  }
  X.cat = { window: S.at(-2.45, 0.6, -0.27), chair: () => X.chairs[1].p.clone() };
  /* Herring asks the shop itself, as he does at the hardware store and at Peltier's (play/folk/pets.ts) */
  (S as { cat?: BarberObj['cat'] }).cat = X.cat;
}
// ---- the left side: glass, basins, everything blue, green and brown that smells
function backbar(b: Builder, S: Shop, L: THREE.Group, X: BarberObj, bulb: THREE.Material) {
  const P = paper(),
    z0 = -1.5,
    z1 = -6.32,
    len = z0 - z1,
    zm = (z0 + z1) / 2,
    Y = 0.88;
  b.push()
    .t(-HW + 0.02, 0, zm)
    .ry(PI / 2);
  /* here x runs from the back of the shop to the window, and z into the room */
  b.use(M.wood(), '#6a3f22');
  for (const s of [-1, 0, 1]) b.box(s * (len / 2 - 0.34), 0.08, 0.19, 0.68, Y - 0.12, 0.36);
  b.use(M.dark(), '#1c1210');
  for (const s of [-1, 0, 1]) b.box(s * (len / 2 - 0.34), 0, 0.17, 0.64, 0.09, 0.3);
  b.use(M.wood(), '#8a5630');
  for (const s of [-1, 0, 1])
    for (const q of [1, -1]) {
      b.box(s * (len / 2 - 0.34) + q * 0.165, 0.14, 0.374, 0.29, 0.5, 0.014, { r: 0.004 });
      b.box(s * (len / 2 - 0.34) + q * 0.165, 0.67, 0.374, 0.29, 0.1, 0.014, { r: 0.004 });
    }
  b.use(M.chrome(), '#d8dcdc');
  for (const s of [-1, 0, 1])
    for (const q of [1, -1]) {
      b.sphere(s * (len / 2 - 0.34) + q * 0.165, 0.72, 0.388, 0.012, 0.012, 0.012, 8, 6);
      b.sphere(s * (len / 2 - 0.34) + q * 0.05, 0.4, 0.388, 0.012, 0.012, 0.012, 8, 6);
    }
  b.use(M.shiny(), '#e8e2d2');
  b.box(0, Y - 0.04, 0.2, len, 0.04, 0.42, { r: 0.012 });
  b.solid(0, 0, 0.2, len, Y, 0.42, { nocam: true });
  /* two basins between the cupboards */
  const white = mat(null, { rough: 0.35, key: 'enamel', side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const X0 = s * (len / 4 + 0.02);
    b.push().t(X0, Y + 0.004, 0.23);
    b.use(white, '#f6f2e6');
    b.lathe(
      0,
      0,
      0,
      [
        [0.21, 0.0],
        [0.215, 0.022],
        [0.19, 0.02],
        [0.15, -0.09],
        [0.0, -0.11],
      ],
      26,
    );
    b.lathe(
      0,
      0,
      0,
      [
        [0.06, -0.2],
        [0.16, -0.14],
        [0.205, -0.03],
      ],
      20,
    );
    b.use(M.chrome(), '#d4d8d8');
    b.cyl(0, 0, -0.18, 0.018, 0.015, 0.1, 10);
    b.tube(
      [
        [0, 0.1, -0.18],
        [0, 0.145, -0.16],
        [0, 0.14, -0.1],
        [0, 0.115, -0.075],
      ],
      0.011,
      8,
    );
    for (const q of [1, -1]) {
      b.cyl(q * 0.085, 0, -0.18, 0.015, 0.012, 0.05, 10);
      b.box(q * 0.085, 0.05, -0.18, 0.05, 0.01, 0.01);
      b.box(q * 0.085, 0.05, -0.18, 0.01, 0.01, 0.05);
    }
    b.tube(
      [
        [0, -0.18, 0],
        [0, -0.4, 0],
        [0, -0.44, -0.06],
        [0, -0.44, -0.22],
      ],
      0.018,
      8,
    );
    b.pop();
  }
  /* what stands in front of the glass */
  bottles(b, P, -2.32, -1.62, Y, 0.09, 4);
  bottles(b, P, -0.42, 0.34, Y, 0.09, 9);
  bottles(b, P, 1.66, 2.2, Y, 0.09, 15);
  combs(b, 0.52, Y, 0.16);
  combs(b, -1.5, Y, 0.17);
  X.comb = S.at(-HW + 0.3, Y + 0.2, zm - 0.52);
  /* powder brushes, a mug of lather, clippers on their hook */
  b.push().t(0.72, Y, 0.17);
  b.use(M.shiny(), '#e8e2d2');
  b.cyl(0, 0, 0, 0.036, 0.042, 0.075, 16);
  b.use(M.cloth(), '#fbfaf4');
  b.sphere(0, 0.082, 0, 0.034, 0.018, 0.034, 12, 7);
  b.use(M.wood(), '#6a3a1c');
  b.push().t(0.01, 0.08, 0).rz(-0.4);
  b.cyl(0, 0, 0, 0.012, 0.016, 0.08, 10);
  b.pop();
  b.pop();
  for (const [x, c] of [
    [-0.62, '#1c1c1e'],
    [1.4, '#c8ccca'],
  ] as [number, string][]) {
    b.push()
      .t(x, Y, 0.2)
      .ry(0.5)
      .rz(PI / 2);
    b.use(M.shiny(), c);
    b.box(0.024, -0.07, 0, 0.044, 0.13, 0.05, { r: 0.016 });
    b.use(M.chrome());
    b.box(0.024, 0.06, 0, 0.03, 0.02, 0.046);
    b.pop();
    b.use(M.dark(), '#141414');
    b.tube(
      [
        [x + 0.07, Y + 0.02, 0.24],
        [x + 0.2, Y + 0.006, 0.3],
        [x + 0.18, Y + 0.006, 0.12],
        [x + 0.1, Y + 0.02, 0.012],
      ],
      0.0035,
      4,
    );
  }
  /* neck paper, and scissors in a row by size: he has a pair for each kind of ear */
  b.use(M.cloth(), '#f4f0e4');
  b.push()
    .t(-0.86, Y + 0.05, 0.14)
    .rz(PI / 2);
  b.cyl(0, -0.05, 0, 0.045, 0.045, 0.1, 16);
  b.pop();
  b.use(M.cloth(), '#2f4a3a');
  b.box(0.98, Y, 0.24, 0.34, 0.006, 0.17);
  for (let i = 0; i < 4; i++) {
    b.push()
      .t(0.86 + i * 0.08, Y + 0.009, 0.24)
      .s(1 - i * 0.13);
    b.use(M.chrome(), '#d4d8d8');
    for (const s of [1, -1]) {
      b.push().ry(s * 0.09);
      b.box(0, 0, -0.035, 0.008, 0.003, 0.09);
      b.push().t(s * 0.012, 0.0015, 0.045);
      hoop(b, 0, 0, 0, 0.0135, 0.003, 12, 4);
      b.pop();
      b.pop();
    }
    b.pop();
  }
  /* the frame of the big glass, in three fields */
  b.use(M.wood(), '#5a3018');
  b.box(0, 1.03, 0.028, len - 0.1, 0.05, 0.05);
  b.box(0, 2.12, 0.028, len - 0.1, 0.06, 0.05);
  for (const s of [-1, 1]) b.box(s * (len / 2 - 0.085), 1.05, 0.028, 0.07, 1.1, 0.05);
  for (const s of [-1, 1]) b.box(s * (len / 6), 1.05, 0.04, 0.045, 1.1, 0.03);
  /* tubes over it */
  b.use(M.paint(), '#e8e2d0');
  b.box(0, 2.24, 0.05, 2.6, 0.05, 0.08);
  b.use(bulb);
  for (const s of [-1, 1]) {
    b.push()
      .t(s * 0.65 - 0.6, 2.235, 0.07)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.018, 0.018, 1.2, 8);
    b.pop();
  }
  /* on the glass: what somebody has sent him from Florida, and what he thinks of credit */
  P.pic(b, 'credit', -0.52, 1.2, 0.034, 0.2);
  b.pop();
  /* the poster goes in the middle field, where a person in the chair would look */
  const y = 1.62;
  X.posterAt = S.at(-HW + 0.1, y, zm + 0.42);
  const po = part(
    L,
    -HW + 0.062,
    y,
    zm + 0.42,
    (q) => {
      q.use(mat(null, { map: missing(), rough: 0.9, key: 'missing' }));
      q.pic(0, 0, 0, 0.3, 0.4);
    },
    PI / 2,
  );
  po.visible = false;
  X.poster = po;
}
// ---- the right side: four chairs and the other glass
function waiting(w: World, b: Builder, S: Shop, L: THREE.Group, X: BarberObj) {
  const P = paper();
  b.push()
    .t(HW - 0.02, 0, -4.35)
    .ry(-PI / 2);
  /* here x runs towards the window, and z into the room */
  const len = 3.74;
  b.use(M.wood(), '#5a3018');
  b.box(0, 1.03, 0.028, len + 0.1, 0.05, 0.05);
  b.box(0, 2.12, 0.028, len + 0.1, 0.06, 0.05);
  for (const s of [-1, 0, 1]) b.box(s * (len / 2 + 0.02), 1.05, s ? 0.028 : 0.04, s ? 0.07 : 0.045, 1.1, s ? 0.05 : 0.03);
  const seats = [-1.44, -0.8, 0.72, 1.36];
  seats.forEach((x, i) => {
    b.push().t(x, 0, 0.36);
    b.use(M.chrome(), '#c4c8c8');
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.24, 0.72, -0.2],
          [s * 0.24, 0.66, 0.12],
          [s * 0.24, 0.6, 0.24],
          [s * 0.24, 0.1, 0.22],
          [s * 0.24, 0.016, 0.16],
          [s * 0.24, 0.016, -0.24],
        ],
        0.013,
        7,
      );
    b.bar(-0.24, 0.4, 0.2, 0.24, 0.4, 0.2, 0.011, 6);
    b.bar(-0.24, 0.016, -0.2, 0.24, 0.016, -0.2, 0.011, 6);
    b.use(M.shiny(), i === 2 ? '#4a6a52' : OX);
    b.box(0, 0.4, 0.02, 0.44, 0.075, 0.42, { r: 0.03 });
    b.push().t(0, 0.52, -0.2).rx(-0.14);
    b.box(0, 0, 0, 0.44, 0.34, 0.055, { r: 0.024 });
    b.pop();
    b.use(M.wood(), '#8a5630');
    for (const s of [1, -1]) b.box(s * 0.24, 0.68, 0.0, 0.045, 0.022, 0.26, { r: 0.008 });
    /* tape on the one that everybody takes */
    if (i === 1) {
      b.use(M.cloth(), '#8a8e90');
      b.push().t(0.05, 0.4765, 0.05).ry(0.5);
      b.box(0, 0, 0, 0.17, 0.0015, 0.045);
      b.pop();
    }
    /* a hand higher than it looks: people who sit on it must not be lifted on top of it (`phys.ground` takes a step of 0.45) */
    b.solid(0, 0, 0, 0.5, 0.52, 0.5, { nocam: true });
    b.pop();
    const p = S.at(HW - 0.02 - 0.34, 0.012, -4.35 + x);
    w.mark(`barber.seat${i + 1}`, p.x, p.z, S.yaw(-PI / 2), p.y);
  });
  /* between them a small table with a game that has stood still since August */
  b.push().t(-0.04, 0, 0.36);
  b.use(M.wood(), '#7a4c2a');
  b.box(0, 0.56, 0, 0.56, 0.026, 0.5, { r: 0.006 });
  b.box(0, 0.16, 0, 0.5, 0.02, 0.44);
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.25, 0, q * 0.22, 0.036, 0.56, 0.036);
  b.solid(0, 0, 0, 0.56, 0.58, 0.5, { nocam: true });
  P.lay(b, 'check', 0, 0.5875, 0.04, 0.33);
  /* magazines below, and one face down on the arm of a chair */
  const r = rng(74);
  for (let i = 0; i < 7; i++) {
    b.use(M.paint(), r.pick(['#8ab4c8', '#d8b04a', '#2f4a6a', '#e4dcc4']));
    b.push()
      .t(-0.1 + r.r(-0.02, 0.02), 0.18 + i * 0.008, r.r(-0.03, 0.03))
      .ry(r.r(-0.2, 0.2));
    b.box(0, 0, 0, 0.21, 0.007, 0.28);
    b.pop();
  }
  P.lay(b, 'mag1', -0.1, 0.2375, 0, 0.21, 0.12);
  P.lay(b, 'mag3', 0.14, 0.1825, 0.03, 0.2, -0.3);
  P.lay(b, 'mag0', 0.66 + 0.02, 0.4775, 0.02, 0.2, 0.4);
  P.pic(b, 'note', 0, 0.63, -0.16, 0.24);
  b.use(M.wood(), '#6a3f22');
  b.box(0, 0.586, -0.166, 0.14, 0.018, 0.02);
  b.pop();
  b.pop();
  /* the men: red against white. One red man has been held in the air so often that he is lighter than the rest */
  const men = part(
    L,
    HW - 0.02 - 0.36 - 0.04,
    0.5885,
    -4.35 - 0.04,
    (q) => {
      const s = (0.33 * 0.88) / 8,
        at = (i: number, j: number): [number, number] => [(i - 3.5) * s, (j - 3.5) * s];
      const R: [number, number][] = [
          [0, 0],
          [2, 0],
          [4, 0],
          [6, 0],
          [1, 1],
          [5, 1],
          [7, 1],
          [2, 2],
          [3, 3],
        ],
        B: [number, number][] = [
          [1, 7],
          [3, 7],
          [5, 7],
          [7, 7],
          [0, 6],
          [4, 6],
          [6, 6],
          [5, 5],
        ];
      for (const [L2, c] of [
        [R, '#a3261c'],
        [B, '#1c1a1a'],
      ] as [[number, number][], string][])
        for (const [i, j] of L2) {
          const [x, z] = at(i, j);
          q.use(M.shiny(), c);
          q.cyl(x, 0, z, 0.0135, 0.0135, 0.007, 14);
          q.cyl(x, 0.007, z, 0.0095, 0.0095, 0.0012, 12);
        }
    },
    -PI / 2,
  );
  const s8 = (0.33 * 0.88) / 8,
    one = part(men, 0, 0, 0, (q) => {
      q.use(M.shiny(), '#c8584a');
      q.cyl(0, 0, 0, 0.0135, 0.0135, 0.007, 14);
      q.cyl(0, 0.007, 0, 0.0095, 0.0095, 0.0012, 12);
    });
  one.traverse((o) => (o.matrixAutoUpdate = true));
  X.move = (d) => one.position.set((d ? 5 : 6) * s8 - 3.5 * s8, 0, (d ? 3 : 2) * s8 - 3.5 * s8);
  X.move(false);
  X.checkers = S.at(HW - 0.55, 0.75, -4.39);
  hats(b);
  /* one hat that is his, and a coat nobody has come back for */
  b.push()
    .t(HW - 0.03, 1.62, -6.95)
    .ry(-PI / 2);
  b.use(M.wood(), '#6a3f22');
  b.box(0, 0, 0.012, 0.9, 0.1, 0.024, { r: 0.006 });
  b.use(M.chrome(), '#c8a85a');
  for (let i = 0; i < 4; i++) {
    b.bar(-0.33 + i * 0.22, 0.05, 0.02, -0.33 + i * 0.22, 0.03, 0.09, 0.006, 6);
    b.sphere(-0.33 + i * 0.22, 0.032, 0.094, 0.011, 0.011, 0.011, 8, 6);
  }
  b.use(M.cloth(), '#3a4a3c');
  b.surf(
    18,
    10,
    (u, v) => {
      const a = u * TAU,
        k = 0.1 + 0.13 * Math.pow(v, 0.45) + 0.016 * Math.sin(a * 5) * v;
      return [-0.33 + Math.cos(a) * k, 0.02 - v * 0.92, 0.09 + Math.sin(a) * k * 0.42];
    },
    { closed: true, flip: true },
  );
  X.hanger = part(
    L,
    HW - 0.13,
    1.615,
    -7.06,
    (q) => {
      q.use(M.chrome(), '#b8bcb8');
      q.tube(
        [
          [0.004, 0.018, 0],
          [-0.014, 0.03, 0],
          [-0.02, 0.012, 0],
          [0, -0.004, 0],
          [0, -0.03, 0],
          [-0.2, -0.13, 0],
          [0.2, -0.13, 0],
          [0, -0.03, 0],
        ],
        0.0018,
        4,
      );
    },
    0.3,
  );
  b.use(M.cloth(), '#6a4a2a');
  b.push().t(0.33, 0.0, 0.11).rx(1.25);
  b.lathe(
    0,
    0,
    0,
    [
      [0.17, 0],
      [0.15, 0.006],
      [0.095, 0.01],
      [0.088, 0.09],
      [0.05, 0.11],
      [0, 0.095],
    ],
    20,
  );
  b.use(M.cloth(), '#2a1c10');
  b.cyl(0, 0.012, 0, 0.0965, 0.095, 0.025, 20, { cap: false });
  b.pop();
  b.pop();
}
/** thirty-four years of people who walked out feeling lighter */
function hats(b: Builder) {
  const P = paper(),
    n = 8,
    gap = 0.31;
  b.push()
    .t(HW - 0.018, 2.4, -5.62)
    .ry(-PI / 2);
  b.use(M.wood(), '#6a3f22');
  b.box(0, 0, 0.012, n * gap + 0.1, 0.13, 0.024, { r: 0.006 });
  P.pic(b, 'hats', 0, 0.033, 0.0255, n * gap);
  const dome = (R: number, H: number, c: string, seg = 16) => {
    b.use(M.cloth(), c);
    b.lathe(
      0,
      0,
      0,
      [
        [R, 0],
        [R * 0.99, H * 0.36],
        [R * 0.84, H * 0.72],
        [R * 0.5, H * 0.94],
        [0, H],
      ],
      seg,
    );
  };
  /** half a disc, sticking out in front */
  const peak = (R: number, c: string, len = 0.075) => {
    b.use(M.cloth(), c);
    b.surf(
      10,
      1,
      (u, v) => {
        const a = PI * (0.12 + 0.76 * u);
        return [Math.cos(a) * R * (1 + v * 0.06), 0.012 - v * 0.018, Math.sin(a) * R + v * Math.sin(PI * u) * len];
      },
      { flip: true },
    );
    b.surf(10, 1, (u, v) => {
      const a = PI * (0.12 + 0.76 * u);
      return [Math.cos(a) * R * (1 + v * 0.06), 0.006 - v * 0.018, Math.sin(a) * R + v * Math.sin(PI * u) * len];
    });
  };
  const felt = (c: string, band: string, brim: number) => {
    b.use(M.cloth(), c);
    b.lathe(
      0,
      0,
      0,
      [
        [brim, 0.004],
        [brim * 0.8, 0.0],
        [0.098, 0.006],
        [0.092, 0.07],
        [0.07, 0.112],
        [0.03, 0.098],
        [0, 0.092],
      ],
      20,
    );
    b.lathe(
      0,
      0,
      0,
      [
        [0, 0.002],
        [0.09, -0.002],
        [brim * 0.8, -0.006],
        [brim, 0.002],
      ],
      20,
    );
    b.use(M.cloth(), band);
    b.cyl(0, 0.008, 0, 0.0995, 0.0965, 0.026, 20, { cap: false });
  };
  const knit = (c: string, c2: string, pom: string) => {
    dome(0.096, 0.17, c);
    b.use(M.cloth(), c2);
    b.cyl(0, 0, 0, 0.103, 0.101, 0.05, 16, { cap: false });
    b.use(M.cloth(), pom);
    b.sphere(0, 0.185, 0, 0.034, 0.034, 0.034, 9, 7);
  };
  const row: (() => void)[] = [
    () => felt('#4a4640', '#1c1a18', 0.155),
    () => (
      dome(0.1, 0.115, '#a8342a'),
      peak(0.1, '#a8342a'),
      b.use(M.cloth(), '#c8b89a'),
      [1, -1].forEach((q) => b.box(q * 0.101, -0.055, -0.01, 0.012, 0.085, 0.09, { r: 0.005 }))
    ),
    () => felt('#e2cf9a', '#24406a', 0.175),
    () => (
      dome(0.1, 0.12, '#d8d4c4'),
      peak(0.1, '#2f4a7a', 0.06),
      b.use(M.cloth(), '#2f4a7a'),
      b.cyl(0, 0.004, 0, 0.1035, 0.1025, 0.03, 16, { cap: false })
    ),
    () => knit('#d8842a', '#f0e4c8', '#f0e4c8'),
    () => knit('#d8842a', '#f0e4c8', '#f0e4c8'),
    () => (
      b.use(M.cloth(), '#f2f0e8'),
      b.lathe(
        0,
        0.03,
        0,
        [
          [0.1, 0],
          [0.128, 0.03],
          [0.125, 0.05],
          [0, 0.062],
        ],
        20,
      ),
      b.use(M.dark(), '#1c2230'),
      b.cyl(0, 0, 0, 0.101, 0.101, 0.036, 20, { cap: false }),
      peak(0.1, '#14161c', 0.05)
    ),
  ];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * gap;
    b.use(M.chrome(), '#c8a85a');
    b.bar(x, 0.0, 0.02, x, -0.012, 0.075, 0.005, 6);
    b.sphere(x, -0.01, 0.078, 0.009, 0.009, 0.009, 7, 5);
    if (!row[i]) continue;
    b.push()
      .t(x, -0.075, 0.075)
      .rz((i % 3) * 0.05 - 0.05)
      .rx(0.95);
    row[i]();
    b.pop();
  }
  b.pop();
}
// ---- the back: the fish, the radio, what the year is for
function backWall(w: World, b: Builder, S: Shop, L: THREE.Group, X: BarberObj) {
  const P = paper(),
    z = BZ + 0.02;
  X.fish = fish(L, P, 0.32, 1.98, z);
  /* the page about it, in a frame */
  b.push().t(-0.52, 1.42, z);
  b.use(M.wood(), '#5a3018');
  b.box(0, -0.17, 0.012, 0.27, 0.35, 0.024);
  P.pic(b, 'sheet', 0, 0.005, 0.0255, 0.235, 0.313);
  b.pop();
  X.page = S.at(-0.5, 1.4, BZ + 0.2);
  /* the calendar, the right way of looking at things */
  P.pic(b, 'cal', 1.32, 1.52, z + 0.008, 0.35);
  b.use(M.chrome(), '#8a8e8c');
  b.sphere(1.32, 1.755, z + 0.01, 0.008, 0.008, 0.008, 8, 6);
  X.cal = S.at(1.32, 1.5, BZ + 0.25);
  b.use(M.paint(), '#8c2f24');
  b.box(1.7, 1.29, z + 0.008, 0.146, 0.496, 0.012, { r: 0.006 });
  P.pic(b, 'thermo', 1.7, 1.538, z + 0.0152, 0.134);
  /* a clock that is only right in the mirror hangs across from the chairs, above the glass */
  b.push()
    .t(HW - 0.03, 2.52, -3.85)
    .ry(-PI / 2);
  b.use(M.wood(), '#6a3f22');
  b.push().rx(PI / 2);
  b.cyl(0, 0, 0, 0.2, 0.19, 0.05, 28);
  b.pop();
  b.use(P.m);
  {
    const [u0, v0, u1, v1] = P.uv('clock'),
      N = 24;
    for (let i = 0; i < N; i++) {
      const p = (k: number): [number, number, number, number, number] => {
        const a = (k / N) * TAU,
          x = Math.cos(a),
          y = Math.sin(a);
        return [x * 0.165, y * 0.165, 0.0515, u0 + (u1 - u0) * (0.5 + x / 2), v0 + (v1 - v0) * (0.5 + y / 2)];
      };
      const A = p(i),
        B = p(i + 1),
        m = [(u0 + u1) / 2, (v0 + v1) / 2];
      b.quad([0, 0, 0.0515], [A[0], A[1], A[2]], [B[0], B[1], B[2]], [B[0], B[1], B[2]], [m[0], m[1], A[3], A[4], B[3], B[4], B[3], B[4]]);
    }
  }
  b.pop();
  /* the way up to his rooms: a curtain, and behind it the smell of coffee */
  const cx = 2.35;
  b.use(M.wood(), '#6a3f22');
  for (const s of [1, -1]) b.box(cx + s * 0.44, 0, z + 0.03, 0.08, 2.1, 0.06);
  b.box(cx, 2.1, z + 0.03, 0.96, 0.09, 0.06);
  b.use(M.dark(), '#0c0a08');
  b.pic(cx, 1.05, z + 0.01, 0.82, 2.1);
  b.use(mat('stripes'), '#c8b48a');
  b.surf(60, 1, (u, v) => [cx - 0.4 + u * 0.8, 2.05 - v * 2.0, z + 0.05 + 0.022 * Math.sin(u * 44) + 0.012 * Math.sin(u * 17)], {
    flip: true,
    us: 1.2,
    vs: 2,
  });
  /* a small desk with the till on it, and the shelf with the set */
  const dx = -2.2,
    dz = -7.3;
  b.use(M.wood(), '#6a3f22');
  b.box(dx, 0.06, dz, 1.3, 0.88, 0.5);
  b.use(M.wood(), '#8a5630');
  b.box(dx, 0.94, dz, 1.38, 0.035, 0.58, { r: 0.01 });
  for (const s of [-1, 0, 1]) b.box(dx + s * 0.42, 0.16, dz + 0.254, 0.36, 0.68, 0.014, { r: 0.005 });
  b.use(M.dark(), '#1c1210');
  b.box(dx, 0, dz, 1.24, 0.07, 0.44);
  b.solid(dx, 0, dz, 1.38, 0.97, 0.58, { nocam: true });
  X.till = till(w, S, b, L, dx + 0.32, 0.975, dz, PI, '#3a4a3c');
  P.pic(b, 'prices', dx - 0.05, 1.86, z + 0.012, 0.6);
  b.use(M.wood(), '#6a3f22');
  const rx = -1.02;
  b.box(rx, 1.18, z + 0.13, 0.62, 0.03, 0.26);
  for (const s of [1, -1]) {
    b.push()
      .t(rx + s * 0.24, 1.18, z)
      .ry(-PI / 2);
    b.prism(
      [
        [0, -0.16],
        [0.2, 0],
        [0, 0],
      ],
      -0.01,
      0.01,
    );
    b.pop();
  }
  const dial = wireless(b, P, rx, 1.21, z + 0.13, 0.08);
  S.light(rx + 0.04, 1.39, z + 0.26, '#ffdf9a', 1, 1, { noPool: true, mesh: { material: dial } as any });
  X.radio = S.at(rx, 1.4, z + 0.3);
  P.pic(b, 'wireless', rx, 1.14, z + 0.263, 0.19);
  /* the nine of 1958, on the wall beside the way up */
  b.push()
    .t(HW - 0.02, 1.86, -7.75)
    .ry(-PI / 2);
  b.use(M.wood(), '#2a1c14');
  b.box(0, -0.2, 0.012, 0.5, 0.39, 0.024);
  P.pic(b, 'team', 0, -0.005, 0.0255, 0.46);
  b.pop();
  X.team = S.at(HW - 0.32, 1.62, -7.75);
  /* everybody he has ever cut for the first time */
  b.push().t(0.42, 1.68, z);
  b.use(M.wood(), '#5a3018');
  b.box(0, -0.5, 0.012, 0.68, 0.53, 0.024);
  P.pic(b, 'firsts', 0, -0.235, 0.0255, 0.635);
  b.pop();
  X.firsts = S.at(0.42, 1.42, BZ + 0.25);
  /* everybody had a mug of his own here once */
  X.mugs = S.at(-1.02, 2.12, BZ + 0.1);
  {
    const MW = 1.08,
      cw = MW / 6,
      ch = 0.166,
      D = 0.12;
    b.push().t(-1.02, 1.79, z);
    b.use(M.wood(), '#4a2c18');
    b.box(0, -0.01, 0.006, MW + 0.03, ch * 4 + 0.05, 0.012);
    for (let i = 0; i <= 6; i++) b.box(-MW / 2 + i * cw, 0, D / 2, 0.012, ch * 4, D);
    for (let j = 0; j <= 4; j++) b.box(0, j * ch - 0.008, D / 2 + 0.004, MW + 0.03, 0.014, D + 0.012);
    for (let j = 0; j < 4; j++) {
      b.use(M.wood(), '#3a2214');
      b.box(0, j * ch - 0.026, D + 0.006, MW + 0.03, 0.036, 0.012);
      P.pic(b, 'mugs' + (3 - j), 0, j * ch - 0.008, D + 0.0128, MW + 0.01);
    }
    b.use(M.wood(), '#5a3820');
    b.box(0, ch * 4 + 0.006, D / 2 + 0.01, MW + 0.09, 0.03, D + 0.05, { r: 0.006 });
    const r = rng(1949);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const own = i === 5,
          x = -MW / 2 + (i + 0.5) * cw + (own ? -0.008 : r.r(-0.016, 0.004)),
          y = j * ch - 0.001,
          c = own ? '#fbf8ee' : r.pick(['#c9bd9c', '#bfb394', '#d2c4a0', '#b8b09a', '#c4a98a']);
        b.use(M.shiny(), c);
        b.cyl(x, y, 0.066, 0.04, 0.043, 0.088, 16);
        hoop(b, x + 0.047, y + 0.045, 0.066, 0.022, 0.006, 12, 5);
        b.use(M.dark(), own ? '#8a8474' : '#4a4234');
        b.push().t(x, y + 0.0885, 0.066);
        b.cyl(0, 0, 0, 0.036, 0.036, 0.0008, 14);
        b.pop();
        if (own || r() < 0.3) {
          /* a gold line round it: these he still washes */
          b.use(M.shiny(), own ? '#e0b04a' : '#a88a4a');
          b.cyl(x, y + 0.07, 0.066, 0.0436, 0.0438, 0.006, 16);
        }
        if (own && j < 3) {
          /* and the brush is dry */
          b.use(M.wood(), '#8a5a30');
          b.push()
            .t(x - 0.012, y + 0.06, 0.062)
            .rz(0.34);
          b.cyl(0, 0, 0, 0.007, 0.009, 0.062, 8);
          b.pop();
        }
      }
    P.pic(b, 'rinse', 0, -0.062, 0.012, 0.44);
    b.pop();
  }
  /* towels in a steamer. On the bad day they stand on the desk, with a thermos */
  b.push().t(dx - 0.42, 0.975, dz - 0.02);
  b.use(M.chrome(), '#d4d8d8');
  b.cyl(0, 0, 0, 0.105, 0.105, 0.2, 20);
  b.sphere(0, 0.2, 0, 0.105, 0.05, 0.105, 20, 8);
  b.use(M.dark(), '#1a1a1a');
  b.sphere(0, 0.258, 0, 0.014, 0.014, 0.014, 8, 6);
  b.pop();
  const tw = part(L, dx - 0.06, 0.975, dz + 0.02, (q) => {
    q.use(M.cloth(), '#f4f0e4');
    for (let i = 0; i < 4; i++) q.box(0, i * 0.034, 0, 0.24 - i * 0.004, 0.032, 0.17, { r: 0.012 });
    q.col('#b5463a');
    for (let i = 0; i < 4; i++) q.box(0, i * 0.034 + 0.014, 0.0862, 0.24, 0.006, 0.0016);
    q.use(M.paint(), '#7a2a24');
    q.cyl(0.0, 0.136, 0.0, 0.045, 0.045, 0.2, 16);
    q.use(M.chrome());
    q.cyl(0.0, 0.336, 0.0, 0.034, 0.038, 0.05, 16);
    P.pic(q, 'towels', 0, 0.075, 0.09, 0.2);
  });
  X.towels = (on) => (tw.visible = on);
  X.towels(false);
  /* the board for small people */
  const pl = part(L, 0, 0, 0, (q) => {
    q.use(M.wood(), '#b8834c');
    q.box(0, 0, 0, 0.78, 0.03, 0.225, { r: 0.006 });
    P.lay(q, 'plank', 0, 0.0308, 0, 0.76);
  });
  pl.traverse((o) => (o.matrixAutoUpdate = true));
  X.plankAt = V();
  X.plank = (on) => {
    (on ? X.chairs[1].top : L).add(pl);
    if (on) {
      pl.position.set(0, 0.737, 0.03);
      pl.rotation.set(0, 0, 0);
      X.plankAt.copy(S.at(CX + 0.2, 0.95, C2));
    } else {
      /* on its end beside the curtain, the lettering to the room, the top against the wall */
      const a = 0.16;
      pl.position.set(1.62, 0.014 + 0.39 * Math.cos(a), BZ + 0.03 + 0.39 * Math.sin(a));
      pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, Math.cos(a), -Math.sin(a)), V(0, Math.sin(a), Math.cos(a)), V(1, 0, 0)));
      X.plankAt.copy(S.at(1.62, 0.6, BZ + 0.3));
    }
  };
}
// ---- the street side
function outside(w: World, S: Shop, X: BarberObj, v: When) {
  const P = paper(),
    b = w.b,
    o = S.at(0, 0, 0),
    cast = b.cast;
  b.push().t(o.x, o.y, o.z).ry(S.yaw(0));
  b.cast = false;
  /* one low shelf behind the glass: three gentlemen, a braid, a warm place */
  b.use(M.wood(), '#8a5630');
  b.box(-0.83, 0.51, -0.24, 4.46, 0.04, 0.42);
  ['cut1', 'cut2', 'cut3'].forEach((n, i) => {
    b.push()
      .t(-1.5 + i * 0.47, 0.55, -0.24)
      .ry(0.06 - i * 0.05)
      .rx(-0.13);
    b.use(M.wood(), '#6a3f22');
    b.box(0, 0, -0.008, 0.38, 0.475, 0.014);
    P.pic(b, n, 0, 0.2375, 0.0005, 0.345);
    b.pop();
  });
  /* a braid under a glass bell: a red one, so that nobody thinks of a girl from 1951 */
  b.push().t(0.35, 0.55, -0.24);
  b.use(M.wood(), '#3a2014');
  b.cyl(0, 0, 0, 0.135, 0.125, 0.03, 22);
  b.use(M.cloth(), '#e4dcc8');
  b.cyl(0, 0.03, 0, 0.1, 0.095, 0.014, 20);
  b.use(M.cloth(), '#8f4020');
  for (const k of [0, 1, 2])
    b.tube(
      Array.from({ length: 34 }, (_, i) => {
        const q = i / 33,
          a = q * TAU * 5.5 + (k / 3) * TAU;
        return [Math.sin(a) * 0.017 * (1 - q * 0.3) + 0.02 * Math.sin(q * 3), 0.34 - q * 0.28, Math.sin(a * 2) * 0.009 * (1 - q * 0.3)];
      }),
      (t) => 0.0125 * (1 - t * 0.35),
      7,
    );
  b.use(M.cloth(), '#3f6a4a');
  b.cyl(0.004, 0.33, 0, 0.02, 0.02, 0.016, 10);
  b.cyl(0.004, 0.068, 0, 0.014, 0.014, 0.014, 10);
  for (const s of [1, -1]) {
    b.push()
      .t(0.004 + s * 0.026, 0.34, 0.014)
      .rz(s * 0.5);
    b.sphere(0, 0, 0, 0.024, 0.013, 0.007, 10, 6);
    b.pop();
  }
  b.use(M.glass(), '#e4f0f0');
  b.lathe(
    0,
    0.03,
    0,
    [
      [0.112, 0],
      [0.112, 0.27],
      [0.09, 0.345],
      [0.045, 0.385],
      [0, 0.395],
    ],
    20,
  );
  b.pop();
  P.pic(b, 'braid', 0.35, 0.515, -0.029, 0.22);
  /* the cushion. Whoever lies here is out at the moment */
  b.push().t(-2.45, 0.55, -0.25);
  b.use(M.cloth(), '#7a2a24');
  b.surf(
    24,
    9,
    (u, vv) => {
      const a = u * TAU,
        k = vv < 0.5 ? vv * 2 : 1,
        t = Math.max(0, vv - 0.5) * 2,
        R = 0.2 * Math.pow(k, 0.5) * (1 - t * 0.98);
      return [Math.cos(a) * R * 1.35, 0.062 * Math.pow(k, 0.7) - 0.03 * smoothTop(t), Math.sin(a) * R * 0.82];
    },
    { closed: true, flip: true },
  );
  b.use(mat(null, { rough: 0.9, side: THREE.DoubleSide, key: 'curls' }), '#9a9ca0');
  const r = rng(5);
  for (let i = 0; i < 30; i++) {
    const a = r() * TAU,
      d = r() * 0.12,
      x = Math.cos(a) * d * 1.3,
      q = Math.sin(a) * d * 0.8,
      n = r() * TAU,
      l = r.r(0.012, 0.026);
    b.quad(
      [x, 0.045, q],
      [x + 0.0012, 0.045, q],
      [x + Math.cos(n) * l, 0.047, q + Math.sin(n) * l],
      [x + Math.cos(n) * l, 0.047, q + Math.sin(n) * l],
    );
  }
  b.pop();
  P.pic(b, 'cat', -2.45, 0.9, -0.05, 0.3);
  P.pic(b, 'door', 0.78, 1.18, -0.05, 0.42);
  /* geraniums: the only thing here that is cut in the spring */
  b.push().t(0.98, 0.55, -0.24);
  b.use(M.matte(), '#b8643a');
  b.cyl(0, 0, 0, 0.09, 0.065, 0.14, 16);
  b.cyl(0, 0.13, 0, 0.1, 0.1, 0.026, 16);
  b.use(mat(null, { rough: 0.8, side: THREE.DoubleSide, key: 'leafy' }), '#3f6a34');
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      d = 0.03 + (i % 7) * 0.017,
      y = 0.19 + (((i * 5) % 11) / 11) * 0.19;
    b.col(['#3f6a34', '#4f7a3a', '#335a2e'][i % 3]);
    b.push()
      .t(Math.cos(a) * d, y, Math.sin(a) * d)
      .ry(a)
      .rx(0.5 + (i % 3) * 0.2);
    b.cyl(0, 0, 0, 0.034, 0.026, 0.002, 8);
    b.pop();
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7,
      x = Math.cos(a) * 0.06,
      q = Math.sin(a) * 0.05;
    b.col('#4f7a3a');
    b.bar(x * 0.4, 0.15, q * 0.4, x, 0.4 + i * 0.022, q, 0.003, 4);
    b.col('#c8302a');
    for (let k = 0; k < 7; k++)
      b.sphere(x + Math.cos(k * 2.1) * 0.02, 0.41 + i * 0.022 + (k % 3) * 0.01, q + Math.sin(k * 2.1) * 0.02, 0.013, 0.011, 0.013, 6, 5);
  }
  b.pop();
  /* a step worn hollow */
  b.use(mat('stone'), '#b8b0a0');
  b.box(1.9, -0.06, 0.22, 1.3, 0.072, 0.34, { r: 0.012 });
  b.pop();
  b.cast = cast;
  const G = new THREE.Group();
  w.scene.add(G);
  G.position.copy(o);
  G.rotation.y = S.yaw(0);
  G.updateMatrixWorld();
  X.pole = pole(w, G, 2.92, 1.42, 0.24, v !== 'day', !S.lit);
  S.mark('window', -0.6, 1.3, PI);
  /* what the mirrors see of the front, which is not theirs to see: a bright window, a door, and the other side of the street */
  const q = new Builder(null);
  q.cast = false;
  const H = S.H;
  q.use(M.matte(), GREEN);
  q.box(0, 0, 0.02, HW * 2, 0.55, 0.04);
  q.box(0, 2.7, 0.02, HW * 2, H - 2.7, 0.04);
  q.box(-HW + 0.1, 0, 0.02, 0.2, H, 0.04);
  q.box(HW - 0.1, 0, 0.02, 0.2, H, 0.04);
  q.use(mat(null, { rough: 0.62, key: 'wpaint' }), '#8c2f24');
  for (const s of [1, -1]) q.box(1.9 + s * 0.45, 0, 0.0, 0.11, 2.15, 0.05);
  q.box(1.9, 0, 0, 0.8, 0.3, 0.05);
  q.box(1.9, 0.98, 0, 0.8, 0.07, 0.05);
  q.box(1.9, 2.1, 0, 1.2, 0.08, 0.05);
  q.col('#efe2c4');
  for (const x of [-3.0, -1.2, 0.6, 1.3, 2.5]) q.box(x, 0.55, 0.0, 0.07, 2.15, 0.06);
  const pale = glow('#ffffff', v === 'day' ? 1.5 : v === 'dusk' ? 0.75 : 0.16, { vc: true });
  S.light(0, 1.6, 1.4, '#ffffff', 1, 1, { noPool: true, mesh: { material: pale } as any });
  q.use(pale);
  q.surf(8, 10, (u, vv) => [-4.4 + u * 8.8, 0.1 + vv * 3.4, 1.4], {
    shade: (u, vv) => (vv > 0.62 ? 1.1 : vv > 0.2 ? 0.55 + 0.2 * Math.sin(u * 23) : 0.4),
  });
  const m = q.build(G);
  m.traverse((k) => ((k as THREE.Mesh).castShadow = false));
  X.mirrors.only(m);
}
const smoothTop = (t: number) => t * t * (3 - 2 * t);

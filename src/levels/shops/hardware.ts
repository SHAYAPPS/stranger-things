// Kivela's Hardware: everything on earth in 324 small drawers, an example of it screwed to the front of each. Arvo Kivela keeps it, and his mother keeps an eye on him.
// What people can do in here is in a/hardware-life.ts, everything with words on it in a/hardware-art.ts.
import * as THREE from 'three';
import type { LightDef, World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { Moths } from '../../gfx/fx';
import { E } from '../../core/engine';
import { A, type Loop } from '../../core/audio';
import { clamp, damp, PI, rng, TAU } from '../../core/util';
import { shell, type Lot, type Shop, type When } from './shell';
import {
  alive,
  Builder as B2,
  card,
  dressed,
  Ease,
  lights,
  lum,
  M,
  many,
  meshOf,
  mug,
  paint,
  part,
  rod,
  S_,
  shade,
  snd,
  till,
  today,
  whileIn,
  type Day3,
  type Seat,
  type Till,
} from './a/parts';
import { cal, COLS, daysLeft, DRAWERS, hardwareArt, pumpkinCard, record, ROWS, slate, STUCK } from './a/hardware-art';
import { herring, type Cat } from './a/cat';
import { photograph } from './a/photo';
export { hardwareLife } from './a/hardware-life';
type Rng = ReturnType<typeof rng>;
/** what w.obj.hardware.obj holds. Points are in world coordinates */
export interface HardwareObj {
  /** the wall of drawers. `open(i)` pulls out number i of DRAWERS (hardware-art.ts), `shut()` pushes it back; -1 is the one that is stuck */
  drawers: { at: THREE.Vector3[]; out: Ease; open(i: number): void; shut(): void; now: number; stuck: THREE.Vector3; tug(): number };
  /** the ladder on its rail. `z` runs along the wall in shop coordinates; `feet()` is where somebody stands on the second rung */
  ladder: { p: THREE.Vector3; lim: [number, number]; z: number; feet(): THREE.Vector3; yaw: number; put(z: number): void };
  /** the wall of light bulbs. `set(true)`: they come on one after the other */
  bulbs: { p: THREE.Vector3; on: boolean; set(on: boolean): void };
  bell: { p: THREE.Vector3; ring(): void };
  keys: { p: THREE.Vector3; cut(): number };
  shaker: { p: THREE.Vector3; run(sec: number): void };
  /** the barber's cat: on the scales on Monday */
  cat: Cat;
  /** the big one under the blanket. `lift(true)` turns back a corner, `gone()` on Friday */
  pumpkin: { p: THREE.Vector3; lift(up: boolean): void; show(on: boolean): void; size(k: number): void };
  /** the other four hundred */
  pumpkins: { inside: THREE.InstancedMesh; outside: THREE.InstancedMesh; show(n: number): void; one(): THREE.Object3D };
  /** a box with four clear sixty-watt bulbs, under the counter, for Ray. `take()` gives you one of them */
  clear: { p: THREE.Vector3; take(): THREE.Object3D };
  /** the roll of wire that Arvo is not measuring today. `take()` lifts it off its spindle */
  wire: { p: THREE.Vector3; o: THREE.Object3D; take(): THREE.Object3D };
  /** ninety cents since they opened; `take()` gives you the lamp burner */
  burner: { p: THREE.Vector3; take(): THREE.Object3D };
  tin: THREE.Vector3;
  chips: THREE.Vector3;
  pail: THREE.Vector3;
  stove: { p: THREE.Vector3; board: THREE.Vector3; piece: THREE.Object3D; home: THREE.Vector3 };
  till: Till;
  lamps: { drawers: LightDef; paint: LightDef; counter: LightDef; back: LightDef; stove: LightDef; bulbs: LightDef };
  posters: { window: { p: THREE.Vector3; yaw: number }; inside: { p: THREE.Vector3; yaw: number } };
  seats: Seat[];
  shots: Record<string, [THREE.Vector3, THREE.Vector3]>;
  dress(d: Day3): void;
}
const OAK = '#b8813f',
  DARK = '#5e3d22',
  GREEN = '#33503f',
  CREAM = '#ded2b0';
/* the wall of drawers: a cell is CW wide and CH high, the first column begins at Z0 */
const CW = 0.27,
  CH = 0.168,
  Z0 = -2.55,
  Y0 = 0.47,
  FX = -3.905;
/* counter, bulbs */
const TOP = 1.0,
  CZ = -8.72,
  BACK = -11.235,
  BX = 0.35;
const cell = (c: number, r: number): [number, number] => [Y0 + (r + 0.5) * CH, Z0 - (c + 0.5) * CW];
/** a ring of points */
const ring = (n: number, f: (a: number) => number[]) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * TAU));

// ---------- the examples. Each is about six centimeters, stands on y = 0 and looks at +z
const steel = '#a8aaa6',
  brass = '#c89a48';
export const THINGS: ((b: Builder, r: Rng) => void)[] = [
  /* 0 screw */ (b) => (b.use(M.chrome(), steel), b.cyl(0, -0.034, 0.012, 0.002, 0.0055, 0.05, 6), b.cyl(0, 0.016, 0.012, 0.0055, 0.012, 0.008, 8)),
  /* 1 hook */ (b, r) => (
    b.use(r() < 0.5 ? M.brass() : M.chrome(), r() < 0.5 ? brass : steel),
    b.tube(
      [
        [0, 0.03, 0.004],
        [0, 0.028, 0.03],
        [0, 0.008, 0.042],
        [0, -0.016, 0.034],
        [0, -0.02, 0.016],
      ],
      0.004,
      5,
    )
  ),
  /* 2 hinge */ (b) => (
    b.use(M.brass(), brass),
    b.box(-0.016, -0.028, 0.005, 0.026, 0.056, 0.004),
    b.box(0.016, -0.028, 0.005, 0.026, 0.056, 0.004),
    b.cyl(0, -0.03, 0.009, 0.005, 0.005, 0.06, 6)
  ),
  /* 3 knob */ (b, r) => {
    b.use(r() < 0.4 ? M.brass() : M.gloss(), r.pick(['#f0ece0', '#2c2420', brass, '#8c2f24']));
    b.push().rx(PI / 2);
    b.lathe(
      0,
      0,
      0,
      [
        [0.012, 0],
        [0.009, 0.014],
        [0.021, 0.024],
        [0.022, 0.034],
        [0.001, 0.042],
      ],
      9,
    );
    b.pop();
  },
  /* 4 bracket */ (b) => (
    b.use(M.dull(), '#2c2c2c'),
    b.box(0, -0.032, 0.004, 0.012, 0.064, 0.004),
    b.box(0, 0.026, 0.024, 0.012, 0.005, 0.045),
    b.bar(0, -0.02, 0.006, 0, 0.026, 0.042, 0.003, 4)
  ),
  /* 5 washer */ (b) => (
    b.use(M.chrome(), steel),
    b.tube(
      ring(10, (a) => [Math.sin(a) * 0.017, Math.cos(a) * 0.017, 0.006]),
      0.007,
      4,
      false,
    )
  ),
  /* 6 spring */ (b) => (
    b.use(M.chrome(), steel),
    b.tube(
      Array.from({ length: 27 }, (_, i) => [Math.sin(i * 1.05) * 0.01, -0.032 + i * 0.0025, 0.014 + Math.cos(i * 1.05) * 0.01]),
      0.0022,
      3,
    )
  ),
  /* 7 key */ (b) => (
    b.use(M.brass(), brass),
    b.tube(
      ring(8, (a) => [Math.sin(a) * 0.012, 0.022 + Math.cos(a) * 0.012, 0.006]),
      0.0035,
      4,
      false,
    ),
    b.bar(0, 0.01, 0.006, 0, -0.034, 0.006, 0.0032, 4),
    b.box(0.006, -0.032, 0.006, 0.01, 0.006, 0.003),
    b.box(0.005, -0.02, 0.006, 0.008, 0.005, 0.003)
  ),
  /* 8 chain */ (b) => {
    b.use(M.chrome(), steel);
    for (let k = 0; k < 3; k++)
      b.tube(
        ring(8, (a) => [k % 2 ? 0 : Math.sin(a) * 0.009, 0.022 - k * 0.021 + Math.cos(a) * 0.014, 0.012 + (k % 2 ? Math.sin(a) * 0.009 : 0)]),
        0.003,
        4,
        false,
      );
  },
  /* 9 nail */ (b) => (
    b.use(M.dull(), '#8a8780'),
    b.bar(-0.014, 0.034, 0.008, 0.012, -0.034, 0.008, 0.0028, 4),
    b.bar(0.02, 0.034, 0.008, 0.002, -0.034, 0.008, 0.0028, 4)
  ),
  /* 10 bolt and nut */ (b) => (
    b.use(M.chrome(), steel),
    b.cyl(0, -0.032, 0.014, 0.0065, 0.0065, 0.055, 6),
    b.cyl(0, 0.022, 0.014, 0.014, 0.014, 0.01, 6),
    b.cyl(0, -0.022, 0.014, 0.014, 0.014, 0.01, 6)
  ),
  /* 11 screw eye */ (b) => (
    b.use(M.brass(), brass),
    b.tube(
      ring(8, (a) => [Math.sin(a) * 0.013, 0.018 + Math.cos(a) * 0.013, 0.01]),
      0.0035,
      4,
      false,
    ),
    b.cyl(0, -0.034, 0.01, 0.0015, 0.0035, 0.04, 5)
  ),
  /* 12 coat hook */ (b, r) => (
    b.use(r() < 0.5 ? M.dull() : M.brass(), r() < 0.5 ? '#2c2c2c' : brass),
    b.box(0, -0.03, 0.003, 0.016, 0.06, 0.005),
    b.tube(
      [
        [0, 0.012, 0.005],
        [0, 0.01, 0.028],
        [0, 0.03, 0.044],
      ],
      0.0045,
      5,
    ),
    b.sphere(0, 0.034, 0.046, 0.008, 0.008, 0.008, 7, 5),
    b.tube(
      [
        [0, -0.012, 0.005],
        [0, -0.02, 0.022],
        [0, -0.008, 0.032],
      ],
      0.004,
      5,
    )
  ),
  /* 13 wing nut */ (b) => (
    b.use(M.brass(), brass),
    b.cyl(0, -0.012, 0.012, 0.011, 0.008, 0.018, 7),
    b.push().t(0.017, 0.006, 0.012).rz(-0.6),
    b.box(0, -0.008, 0, 0.022, 0.022, 0.004),
    b.pop(),
    b.push().t(-0.017, 0.006, 0.012).rz(0.6),
    b.box(0, -0.008, 0, 0.022, 0.022, 0.004),
    b.pop()
  ),
  /* 14 caster */ (b) => (
    b.use(M.dull(), '#1c1c1c'),
    b
      .push()
      .t(0, -0.016, 0.02)
      .rz(PI / 2),
    b.cyl(0, -0.007, 0, 0.018, 0.018, 0.014, 10),
    b.pop(),
    b.use(M.chrome(), steel),
    b.box(0, 0.006, 0.02, 0.022, 0.004, 0.024),
    b.cyl(0, 0.01, 0.02, 0.004, 0.004, 0.024, 6)
  ),
  /* 15 tap handle */ (b, r) => {
    b.use(M.paint(), r.pick(['#a82c20', '#2c5a8a', '#3a7a4a']));
    for (let i = 0; i < 4; i++)
      b.push()
        .rz((i * PI) / 2 + 0.4)
        .box(0, 0.004, 0.018, 0.011, 0.022, 0.008)
        .pop();
    b.use(M.chrome(), steel);
    b.push()
      .rx(PI / 2)
      .cyl(0, 0, 0, 0.008, 0.008, 0.026, 7)
      .pop();
  },
  /* 16 cleat */ (b) => (b.use(M.chrome(), steel), b.bar(-0.034, 0, 0.022, 0.034, 0, 0.022, 0.005, 5), b.box(0, -0.007, 0.01, 0.022, 0.014, 0.02)),
  /* 17 drawer pull */ (b) => (
    b.use(M.brass(), brass),
    b.tube(
      [
        [-0.03, 0.004, 0.003],
        [-0.024, -0.01, 0.022],
        [0, -0.016, 0.028],
        [0.024, -0.01, 0.022],
        [0.03, 0.004, 0.003],
      ],
      0.0045,
      5,
    )
  ),
  /* 18 spool */ (b, r) => (
    b.use(M.wood(), '#c8a070'),
    b.cyl(0, -0.026, 0.02, 0.016, 0.016, 0.006, 10),
    b.cyl(0, 0.02, 0.02, 0.016, 0.016, 0.006, 10),
    b.use(M.dull(), r.pick(['#c8482c', '#2f5a8a', '#e8e0cc', '#3a5a3a'])),
    b.cyl(0, -0.02, 0.02, 0.0125, 0.0125, 0.04, 9)
  ),
  /* 19 corner */ (b) => (b.use(M.brass(), brass), b.box(-0.02, -0.03, 0.004, 0.014, 0.058, 0.003), b.box(0.004, -0.03, 0.004, 0.05, 0.014, 0.003)),
  /* 20 latch */ (b) => (
    b.use(M.dull(), '#2c2c2c'),
    b.box(-0.01, -0.016, 0.004, 0.034, 0.032, 0.004),
    b.bar(-0.028, 0, 0.012, 0.034, 0, 0.012, 0.0045, 5),
    b.box(0.03, -0.014, 0.008, 0.008, 0.028, 0.014)
  ),
  /* 21 thimble */ (b) => (
    b.use(M.chrome(), steel),
    b.lathe(
      0,
      -0.018,
      0.014,
      [
        [0.013, 0],
        [0.011, 0.02],
        [0.007, 0.028],
        [0.001, 0.03],
      ],
      9,
    )
  ),
  /* 22 small bell */ (b) => (
    b.use(M.brass(), brass),
    b.lathe(
      0,
      -0.018,
      0.018,
      [
        [0.018, 0],
        [0.013, 0.008],
        [0.011, 0.022],
        [0.004, 0.03],
        [0.004, 0.036],
        [0.001, 0.038],
      ],
      10,
    )
  ),
];

/** a pumpkin of about 26 cm: orange on the outside, a stem on top */
const pumpkin = (b: Builder, k = 1, n = 18, m = 6) => {
  b.col('#ffffff');
  b.surf(
    n,
    m,
    (u, v) => {
      const a = u * TAU,
        t = v * PI - PI / 2,
        rib = 1 - 0.1 * Math.pow(Math.abs(Math.sin(a * 4.5)), 0.6),
        dent = 1 - 0.18 * Math.pow(Math.abs(Math.sin(t)), 6);
      return [Math.sin(a) * Math.cos(t) * 0.14 * rib * k, (0.095 + Math.sin(t) * 0.1 * dent) * k, Math.cos(a) * Math.cos(t) * 0.14 * rib * k];
    },
    { closed: true, shade: (u, v) => 0.72 + 0.28 * (1 - Math.pow(Math.abs(Math.sin(u * TAU * 4.5)), 0.5)) + 0.12 * v },
  );
  b.col('#6a7a4a');
  b.push()
    .t(0, 0.178 * k, 0)
    .rz(0.25);
  b.cyl(0, 0, 0, 0.017 * k, 0.011 * k, 0.045 * k, 6);
  b.pop();
};

const again = (t: THREE.Texture) => ((t.wrapS = t.wrapT = THREE.RepeatWrapping), t);
/** a ceiling of pressed tin, painted over nine times */
const tin = () => {
  const m = mat(null, {
    key: 'tinceil',
    rough: 0.6,
    map: again(
      paint('tinceil', 256, 256, (g, w, h) => {
        g.fillStyle = '#e4dcc4';
        g.fillRect(0, 0, w, h);
        const q = (x: number, y: number, s: number, up: boolean) => {
          g.lineWidth = 5;
          g.strokeStyle = up ? 'rgba(255,252,238,.8)' : 'rgba(90,76,50,.42)';
          g.beginPath();
          g.moveTo(x, y + s);
          g.lineTo(x, y);
          g.lineTo(x + s, y);
          g.stroke();
          g.strokeStyle = up ? 'rgba(90,76,50,.42)' : 'rgba(255,252,238,.8)';
          g.beginPath();
          g.moveTo(x + s, y);
          g.lineTo(x + s, y + s);
          g.lineTo(x, y + s);
          g.stroke();
        };
        q(4, 4, w - 8, true);
        q(26, 26, w - 52, false);
        q(38, 38, w - 76, true);
        /* a flower somebody designed in 1910 and nobody has looked at since */
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          g.fillStyle = i % 2 ? 'rgba(90,76,50,.26)' : 'rgba(255,252,238,.6)';
          g.beginPath();
          g.ellipse(w / 2 + Math.cos(a) * 34, h / 2 + Math.sin(a) * 34, 26, 12, a, 0, TAU);
          g.fill();
        }
        g.fillStyle = 'rgba(90,76,50,.3)';
        g.beginPath();
        g.arc(w / 2, h / 2, 11, 0, TAU);
        g.fill();
        /* where the roof came in, once */
        g.fillStyle = 'rgba(140,96,40,.06)';
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.ellipse(w * (0.3 + 0.1 * i), h * 0.7, 60 - i * 8, 40 - i * 5, 0.5, 0, TAU);
          g.fill();
        }
      }),
    ),
  } as any);
  (m as any).tile = 0.61;
  return m;
};

export function hardware(w: World, l: Lot, v: When) {
  const lit = v !== 'final',
    dark = v !== 'day' && v !== 'dusk',
    art = hardwareArt(),
    G = () => glow('#fff', 1, { vc: true }),
    L = { drawers: G(), paint: G(), counter: G(), back: G(), stove: G(), bulbs: G() },
    lamps = {} as HardwareObj['lamps'],
    at = {} as Record<string, THREE.Vector3>,
    seats: Seat[] = [];
  const S = shell(
    w,
    l,
    {
      id: 'hardware',
      name: 'Kivela’s Hardware',
      w: 9,
      d: 11.5,
      bg: '#8c2f24',
      brick: '#e8c8b0',
      aw: null,
      door: 3.0,
      lit,
      dark,
      open: lit,
      amb: 'hardware',
      surf: 'wood',
      floor: mat('plank'),
      floorCol: '#8c6a48',
      wallCol: CREAM,
      ceil: tin(),
      ceilCol: '#d8ccac',
      exposure: 1.1,
      see: 13,
    },
    (b, c) => {
      b.cast = false;
      room(b, c);
      wall(b, c);
      nails(b, c);
      gondola(b, c);
      paints(b, c);
      counter(b, c);
      behind(b, c);
      front(b, c);
      lamps.drawers = c.light(-2.7, 2.35, -5.1, '#ffd49a', 20, 7.5, { pri: 1.4 });
      lamps.paint = c.light(2.4, 2.35, -4.4, '#ffd8a4', 17, 7, { pri: 1.3 });
      lamps.counter = c.light(0.7, 2.3, -8.1, '#ffcb90', 17, 7, { pri: 1.4 });
      lamps.back = c.light(-2.3, 2.3, -9.7, '#ffcb90', 9, 5, { pri: 1 });
      lamps.stove = c.light(-3.0, 0.75, -1.4, '#ff8a3c', 4.5, 3.4, { pri: 1.1, fl: 'fire' as any });
      lamps.bulbs = c.light(BX, 1.95, -10.0, '#ffcf80', 0, 8.5, { pri: 1.5 });
      c.mark('counter', 0.35, -9.55, 0);
      c.mark('till', 0.35, -7.85, PI);
      c.mark('a', 1.72, -4.35, 0.5);
      c.mark('b', -3.05, -5.6, -PI / 2);
      c.mark('c', 1.55, -2.35, -PI / 2);
      c.mark('work', -2.15, -9.55, 0);
      c.mark('paint', 3.25, -6.4, PI / 2);
      c.mark('window', -0.8, 1.0, PI);
      seats.forEach((q, i) => w.mark('hardware.seat' + (i + 1), q.p.x, q.p.z, q.yaw, q.p.y));
      /* the bench on the sidewalk in front of the window, two places on it */
      const q = c.at(-2.75, 0.022, 1.62),
        u = c.at(-2.05, 0.022, 1.62);
      w.mark('hardware.bench', q.x, q.z, c.yaw(0), q.y);
      w.mark('hardware.bench2', u.x, u.z, c.yaw(0), u.y);
    },
  );
  function seat(c: Shop, x: number, z: number, yaw: number, y: number, ox: number, oz: number) {
    seats.push({ p: c.at(x, 0.012 + y, z), yaw: c.yaw(yaw), off: c.at(ox, 0.012, oz) });
  }

  // ---------- floor, walls, what hangs from the ceiling
  function lamp(b: Builder, x: number, z: number, g: THREE.Material, H: number, y = 2.42) {
    b.use(M.dull(), '#1c1a18');
    b.bar(x, y + 0.16, z, x, H, z, 0.006, 4);
    b.use(M.paint(), GREEN);
    b.lathe(
      x,
      y,
      z,
      [
        [0.228, 0.005],
        [0.24, 0],
        [0.235, 0.014],
        [0.09, 0.07],
        [0.055, 0.1],
        [0.05, 0.17],
        [0.001, 0.19],
      ],
      20,
    );
    lum(b, g, '#fff0d8', 1.35);
    b.surf(20, 2, (u, q) => [x + Math.sin(u * TAU) * (0.23 - 0.15 * q), y + 0.004 + 0.06 * q, z + Math.cos(u * TAU) * (0.23 - 0.15 * q)], {
      flip: true,
      shade: (_, q) => 0.55 + 0.5 * q,
    });
    lum(b, g, '#fff2dc', 3);
    b.sphere(x, y + 0.035, z, 0.036, 0.042, 0.036, 10, 7);
  }
  function room(b: Builder, c: Shop) {
    /* green boards to the hip, cream above, a rail between */
    const bo = mat('board', { rough: 0.8, bump: 0.6 });
    b.use(bo, '#5c7a62');
    b.box(4.235, 0, -7.2, 0.03, 1.1, 8.0);
    b.box(0, 0, BACK, 8.5, 1.1, 0.03);
    b.box(-4.235, 0, -1.4, 0.03, 1.1, 2.3);
    b.use(M.wood(), DARK);
    b.box(4.22, 1.1, -7.2, 0.05, 0.06, 8.0);
    b.box(0, 1.1, BACK + 0.01, 8.5, 0.06, 0.05);
    b.box(-4.22, 1.1, -1.4, 0.05, 0.06, 2.3);
    for (const [x, z, k] of [
      [-2.95, -4.0, 'drawers'],
      [-2.95, -6.7, 'drawers'],
      [-0.68, -4.0, 'drawers'],
      [-0.68, -6.7, 'counter'],
      [2.95, -3.4, 'paint'],
      [2.95, -6.4, 'paint'],
      [0.35, -8.72, 'counter'],
      [2.6, -8.72, 'counter'],
      [-2.4, -9.0, 'back'],
    ] as [number, number, keyof typeof L][])
      lamp(b, x, z, L[k], c.H);
    /* where people have walked since 1952: in, along the drawers, to the counter */
    const worn = (x: number, z: number, W: number, D: number) => shade(b, x, z, W, D, { c: '#d8b888', k: 0.22, edge: 0.35, y: 0.0145 });
    worn(2.9, -1.6, 0.8, 1.8);
    worn(-3.0, -5.8, 0.7, 6.2);
    worn(-0.68, -5.2, 0.4, 4.6);
    worn(0.4, -7.75, 5.4, 0.5);
    worn(0.35, -9.5, 4.6, 0.4);
    b.use(M.dull(), '#3a3430');
    b.box(3.0, 0.012, -0.72, 1.05, 0.012, 0.68, { r: 0.004 });
    /* the canoe. It is paid for */
    b.push().t(1.42, 2.64, -5.1).ry(0.05);
    b.use(M.paint(), '#3a5a44');
    /* closer together towards the ends, where it turns */
    const hull = (o: number) => (u: number, q: number) => {
      const t = Math.sin((q - 0.5) * PI),
        W = 0.41 * Math.pow(Math.max(0, 1 - t * t), 0.82) - o,
        a = (u - 0.5) * PI,
        up = 0.09 * Math.pow(Math.abs(t), 5) + 0.17 * Math.pow(Math.abs(t), 18) * Math.pow(Math.cos(a), 0.6);
      return [Math.sin(a) * Math.max(0.001, W), 0.32 - Math.pow(Math.cos(a), 0.6) * (0.31 - o) + up, t * (2.18 - o)] as [number, number, number];
    };
    b.surf(12, 20, hull(0), {});
    b.use(M.wood(), '#b88a58');
    b.surf(12, 20, hull(0.012), { flip: true, shade: (u) => 0.7 + 0.3 * Math.abs(Math.sin(u * 40)) });
    for (const s of [1, -1])
      b.tube(
        Array.from({ length: 13 }, (_, i) => {
          const p = hull(0)(s > 0 ? 1 : 0, i / 12);
          return [p[0], p[1] + 0.005, p[2]];
        }),
        0.012,
        5,
      );
    for (const z of [-1.1, 0.1, 1.2]) b.box(0, 0.26, z, 0.7 * (z === 0.1 ? 1.05 : 0.86), 0.018, 0.13);
    b.use(M.dull(), '#8a7a5a');
    /* two ropes under it, up to a hook on each side */
    for (const z of [-1.25, 1.25]) {
      const t = z / 2.18,
        W = 0.41 * Math.pow(1 - t * t, 0.82) + 0.008;
      b.tube(
        [
          [-0.2, c.H - 2.64, z],
          ...Array.from({ length: 9 }, (_, i) => {
            const a = ((i / 8) * 2 - 1) * (PI / 2);
            return [Math.sin(a) * W, 0.335 - Math.pow(Math.max(0, Math.cos(a)), 0.6) * 0.33, z] as [number, number, number];
          }),
          [0.2, c.H - 2.64, z],
        ],
        0.007,
        4,
      );
    }
    b.pop();
    b.push().t(1.42, 2.44, -3.4);
    b.use(M.dull(), '#8a7a5a');
    b.bar(0.0, 0.1, 0.35, 0, 0.32, 0.3, 0.002, 3);
    art.pic(b, 'canoe', 0, 0.02, 0.36, 0.3);
    b.push().t(0, 0, 0.36).ry(PI);
    art.pic(b, 'canoe', 0, 0.02, 0.002, 0.3);
    b.pop();
    b.pop();
    /* more things than there is ceiling: sleds, tubs, a snowshoe each */
    b.use(M.chrome(), '#9aa0a0');
    for (const [x, z, k] of [
      [-1.6, -3.1, 1],
      [-1.78, -3.62, 0.8],
      [-1.55, -4.0, 0.62],
    ]) {
      b.push()
        .t(x, 2.72, z)
        .rz(0.12 * k)
        .s(k);
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0.0],
          [0.2, 0.0],
          [0.27, 0.24],
          [0.28, 0.25],
          [0.265, 0.25],
          [0.19, 0.012],
          [0.001, 0.012],
        ],
        18,
      );
      b.pop();
      /* by its two ears, from one hook */
      for (const q of [1, -1]) b.bar(x + q * 0.272 * k, 2.72 + 0.24 * k, z, x, c.H, z, 0.0035, 4);
    }
    for (const [x, z] of [
      [-1.62, -5.5],
      [-1.62, -5.95],
    ]) {
      b.push()
        .t(x, 2.6, z)
        .ry(PI / 2)
        .rz(0.08);
      b.use(M.wood(), '#c89a5c');
      b.tube(
        ring(20, (a) => [Math.sin(a) * 0.15 * (1 + 0.25 * Math.cos(a)), Math.cos(a) * 0.36 + (Math.cos(a) < -0.9 ? -0.12 : 0), 0]),
        0.012,
        5,
        false,
      );
      b.use(M.dull(), '#d8c8a0');
      for (let i = -4; i <= 4; i++) {
        const h = 0.17 * Math.cos(i * 0.33);
        b.bar(-h, i * 0.066, 0, h, i * 0.066 + 0.05, 0, 0.0025, 3);
        b.bar(-h, i * 0.066 + 0.05, 0, h, i * 0.066, 0, 0.0025, 3);
      }
      b.pop();
    }
    /* next to the door, where everybody hits their shoulder */
    b.push()
      .t(4.236, 1.66, -0.95)
      .ry(-PI / 2);
    art.pic(b, 'door', 0, 0, 0, 0.36);
    b.pop();
    b.use(M.gloss(), '#e8e0cc');
    b.box(4.232, 1.2, -0.62, 0.012, 0.115, 0.07, { r: 0.004 });
    b.box(4.22, 1.245, -0.62, 0.02, 0.024, 0.01);
  }

  // ---------- 324 drawers
  function wall(b: Builder, c: Shop) {
    const D = CW * COLS,
      mz = Z0 - D / 2,
      H = CH * ROWS;
    b.use(M.wood(), '#7a5028');
    b.box(-4.08, 0, mz, 0.33, Y0 - 0.02, D + 0.1);
    b.box(-4.09, Y0 - 0.02, mz, 0.3, 0.03, D + 0.1);
    b.use(M.dull(), '#1a100a');
    b.box(-4.085, Y0, mz, 0.33, H, D);
    b.use(M.wood(), '#6a4424');
    for (const z of [Z0 + 0.035, Z0 - D - 0.035]) b.box(-4.07, 0, z, 0.36, Y0 + H + 0.05, 0.07);
    b.box(-4.07, Y0 + H + 0.005, mz, 0.4, 0.07, D + 0.2, { r: 0.01 });
    b.solid(-4.07, 0, mz, 0.36, 2.6, D + 0.14);
    shade(b, -4.05, mz, 0.36, D, { k: 0.5 });
    /* the bins below: too heavy to be drawers */
    for (let i = 0; i < 9; i++) {
      const z = Z0 - (i + 0.5) * (D / 9);
      b.use(M.wood(), OAK);
      b.box(-3.912, 0.07, z, 0.03, 0.33, D / 9 - 0.03, { r: 0.006 });
      b.use(M.brass(), '#a8843c');
      b.push()
        .t(-3.893, 0.3, z)
        .ry(PI / 2);
      b.tube(
        [
          [-0.05, 0, 0],
          [-0.045, -0.02, 0.02],
          [0.045, -0.02, 0.02],
          [0.05, 0, 0],
        ],
        0.006,
        5,
      );
      art.pic(b, 'l' + ((i * 5) % 12), 0, -0.1, 0.0035, 0.13);
      b.pop();
    }
    /* and 324 fronts, no two of the same day */
    const r = rng(324),
      named = new Map(DRAWERS.map((d) => [d.c + '.' + d.r, d]));
    for (let cc = 0; cc < COLS; cc++)
      for (let rr = 0; rr < ROWS; rr++) {
        const [y, z] = cell(cc, rr),
          stuck = cc === STUCK.c && rr === STUCK.r,
          d = named.get(cc + '.' + rr),
          k = r.r(0.84, 1.12),
          out = stuck ? 0.012 : r() < 0.05 ? r.r(0.006, 0.03) : 0;
        b.push()
          .t(FX + out, y, z)
          .ry(PI / 2);
        b.use(M.wood(), OAK);
        b.tint.multiplyScalar(k);
        b.box(0, -CH / 2 + 0.006, -0.012, CW - 0.014, CH - 0.013, 0.024);
        if (stuck) {
          b.push().t(0, 0.012, 0.0015).rz(-0.05);
          art.pic(b, 'stuck', 0, 0, 0, 0.2);
          b.pop();
        } else {
          art.pic(b, 'l' + r.i(0, 11), 0, -0.052, 0.0008, 0.084);
          b.push().t(0, 0.022, 0);
          const n = d ? (typeof d.in === 'number' ? d.in : { springs: 6, bells: 22, keys: 7 }[d.in]) : r.i(0, THINGS.length - 1);
          if (n !== undefined) THINGS[n](b, r);
          else (b.use(M.brass(), brass), b.sphere(0, 0, 0.01, 0.012, 0.012, 0.012, 9, 6));
          b.pop();
        }
        b.pop();
      }
    at.stuck = c.at(FX + 0.05, cell(STUCK.c, STUCK.r)[0], cell(STUCK.c, STUCK.r)[1]);
    b.push()
      .t(-3.868, Y0 + H + 0.04, mz + 1.2)
      .ry(PI / 2);
    art.pic(b, 'plate', 0, 0, 0, 0.5);
    b.pop();
    /* the rail, and what lives on top */
    b.use(M.dull(), '#26241f');
    b.bar(-3.79, Y0 + H + 0.115, Z0 + 0.05, -3.79, Y0 + H + 0.115, Z0 - D - 0.05, 0.013, 8);
    for (let i = 0; i < 6; i++) b.box(-3.84, Y0 + H + 0.075, Z0 - 0.1 - (i * (D - 0.2)) / 5, 0.12, 0.022, 0.02);
    for (let i = 0; i < 19; i++) {
      const z = Z0 - 0.5 - i * 0.36 + r.r(-0.06, 0.06),
        q = r();
      if (q < 0.42) {
        b.use(M.dull(), r.pick(['#b89a68', '#a8885a', '#c8a878']));
        b.box(-4.08, Y0 + H + 0.075, z, 0.24, r.r(0.1, 0.24), r.r(0.18, 0.3), { rot: 0 } as any);
      } else if (q < 0.72) art.wrap(b, 'tin' + r.i(0, 3), -4.05, Y0 + H + 0.075, z, 0.06, 0.12, 5.4, 12);
    }
  }

  // ---------- nails by the pound
  function nails(b: Builder, c: Shop) {
    const X = -1.72,
      z0 = -3.05,
      z1 = -6.95,
      mz = (z0 + z1) / 2,
      D = z0 - z1,
      W = 1.12;
    b.use(M.wood(), '#7a5230');
    b.box(X, 0.06, mz, W - 0.1, 0.5, D - 0.1);
    b.use(M.dull(), '#1c1612');
    b.box(X, 0.0, mz, W - 0.18, 0.07, D - 0.18);
    b.use(M.wood(), '#9a6c3c');
    b.box(X, 0.54, mz, W, 0.04, D);
    for (const x of [-W / 2, 0, W / 2]) b.box(X + x, 0.58, mz, 0.03, 0.2, D);
    for (let i = 0; i <= 5; i++) b.box(X, 0.58, z0 - (i * D) / 5, W, 0.2, 0.03);
    b.solid(X, 0, mz, W + 0.03, 0.8, D + 0.03, { nocam: true });
    shade(b, X, mz, W, D, { k: 0.5 });
    const r = rng(61);
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1]) {
        const x = X + (s * W) / 4,
          z = z0 - ((i + 0.5) * D) / 5,
          hw = W / 4 - 0.015,
          hd = D / 10 - 0.015,
          L = [0.05, 0.065, 0.09][i % 3],
          col = r.pick(['#8a8780', '#77736a', '#9a968c', '#8a6a50']);
        const top = (u: number, v: number) => 0.66 + 0.075 * Math.cos(u * 1.4) * Math.cos(v * 1.3) + 0.008 * Math.sin(u * 9 + v * 13 + i);
        b.use(M.dull(), col);
        b.surf(8, 8, (u, q) => [x + (u * 2 - 1) * hw, top(u * 2 - 1, q * 2 - 1), z - (q * 2 - 1) * hd], {
          shade: (u, q) => 0.42 + 0.3 * Math.abs(Math.sin(u * 47 + q * 31)),
        });
        b.use(M.chrome(), col);
        for (let k = 0; k < 26; k++) {
          const u = r.r(-0.92, 0.92),
            q = r.r(-0.92, 0.92),
            a = r() * TAU,
            y = top(u, q) + 0.004,
            dx = Math.cos(a) * L * 0.5,
            dz = Math.sin(a) * L * 0.5,
            t = r.r(-0.012, 0.02);
          b.bar(x + u * hw * 0.88 - dx, y - t, z + q * hd * 0.9 - dz, x + u * hw * 0.88 + dx, y + t, z + q * hd * 0.9 + dz, 0.0022, 3);
        }
        if (i % 2 === (s > 0 ? 0 : 1)) {
          /* a scoop, dug in */
          b.use(M.chrome(), '#a8a49a');
          b.push()
            .t(x, 0.735, z)
            .ry(s * 0.9 + i)
            .rz(0.35);
          b.surf(
            8,
            6,
            (u, q) => {
              const a2 = (u - 0.5) * PI * 1.1;
              return [q * 0.14 - 0.04, -Math.cos(a2) * 0.042, Math.sin(a2) * 0.046];
            },
            { flip: true },
          );
          b.surf(
            8,
            6,
            (u, q) => {
              const a2 = (u - 0.5) * PI * 1.1;
              return [q * 0.14 - 0.04, -Math.cos(a2) * 0.04, Math.sin(a2) * 0.044];
            },
            {},
          );
          b.use(M.wood(), '#8c2f24');
          b.bar(-0.04, 0, 0, -0.14, 0.012, 0, 0.012, 8);
          b.pop();
        }
        b.push()
          .t(X + s * (W / 2 + 0.017), 0.68, z)
          .ry((s * PI) / 2);
        art.pic(b, ['n6', 'n8', 'n16', 'nup', 'n8'][i], 0, 0, 0, 0.13);
        b.pop();
      }
    /* a tall board at the end that looks at the door: how long until everybody is gone */
    b.use(M.wood(), '#7a5230');
    b.box(X, 0.0, z0 + 0.06, 1.16, 1.86, 0.035);
    b.solid(X, 0, z0 + 0.05, 1.16, 1.86, 0.06, { nocam: true });
    b.push().t(X, 1.5, z0 + 0.079);
    art.pic(b, 'deer', 0, 0, 0, 0.62);
    b.pop();
    for (const s of [1, -1]) {
      /* two orange vests on hooks */
      b.push().t(X + s * 0.27, 0.66, z0 + 0.1);
      b.use(M.cloth(), '#f07020');
      b.surf(
        10,
        6,
        (u, q) => {
          const a2 = u * TAU;
          return [
            Math.sin(a2) * (0.17 + 0.03 * (1 - q)) * (q > 0.99 ? 0.08 : q > 0.8 ? 0.84 : 1),
            q * 0.44,
            0.012 + 0.03 * Math.cos(a2) * (1.2 - q * 0.5) + 0.02,
          ];
        },
        { closed: true, shade: (u, q) => 0.86 + 0.14 * Math.sin(u * 19 + q * 3) },
      );
      b.use(M.dull(), '#2a2018');
      b.bar(0, 0.06, 0.066, 0, 0.36, 0.054, 0.003, 4);
      b.pop();
    }
    b.push()
      .t(X + 0.02, 0.44, z0 + 0.081)
      .rz(0.03);
    art.pic(b, 'vest', 0, 0, 0, 0.3);
    b.pop();
    at.deer = c.at(X, 1.45, z0 + 0.1);
    /* scales over the other end */
    const zz = z1 + 0.42;
    b.use(M.dull(), '#26241f');
    b.bar(X, 1.95, zz, X, c.H, zz, 0.006, 4);
    b.use(M.paint(), '#e8e0cc');
    b.push()
      .t(X, 1.82, zz)
      .rx(PI / 2);
    rod(b, 0, -0.03, 0, 0.13, 0.13, 0.06, 24);
    b.use(M.dull(), '#1c1814');
    for (let i = 0; i < 12; i++)
      b.push()
        .ry((i / 12) * TAU)
        .box(0, 0.0305, 0.105, 0.005, 0.001, 0.025)
        .pop();
    b.use(M.paint(), '#a8281c');
    b.push().ry(0.0).box(0, 0.032, 0.04, 0.006, 0.002, 0.11).pop();
    b.pop();
    b.use(M.chrome(), '#a8a49a');
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      b.bar(X, 1.68, zz, X + Math.sin(a) * 0.17, 1.36, zz + Math.cos(a) * 0.17, 0.0025, 3);
    }
    b.lathe(
      X,
      1.3,
      zz,
      [
        [0.001, 0],
        [0.1, 0.008],
        [0.18, 0.055],
        [0.183, 0.06],
        [0.175, 0.056],
        [0.1, 0.014],
        [0.001, 0.008],
      ],
      20,
    );
    at.scales = c.at(X, 1.4, zz);
  }

  // ---------- buckets, rope, lanterns: things you did not come in for
  function bucket(b: Builder, x: number, y: number, z: number, k = 1, n = 1) {
    b.use(M.chrome(), '#a4aaa8');
    for (let i = 0; i < n; i++) {
      b.push()
        .t(x, y + i * 0.05 * k, z)
        .ry(i)
        .s(k);
      b.lathe(
        0,
        0,
        0,
        [
          [0.001, 0.0],
          [0.098, 0.0],
          [0.138, 0.25],
          [0.144, 0.254],
          [0.134, 0.25],
          [0.094, 0.01],
          [0.001, 0.01],
        ],
        16,
      );
      if (i === n - 1)
        b.tube(
          [
            [-0.14, 0.24, 0],
            [-0.13, 0.31, 0.02],
            [0, 0.36, 0.03],
            [0.13, 0.31, 0.02],
            [0.14, 0.24, 0],
          ],
          0.0035,
          4,
        );
      b.pop();
    }
  }
  function coil(b: Builder, x: number, y: number, z: number, col: string, R = 0.13, r0 = 0.012) {
    b.use(M.dull(), col);
    b.tube(
      Array.from({ length: 78 }, (_, i) => {
        const a = i * 0.42,
          k = Math.floor(a / TAU);
        return [x + Math.sin(a) * (R - (k % 2) * r0 * 0.9), y + r0 + (i / 78) * r0 * 8.4, z + Math.cos(a) * (R - (k % 2) * r0 * 0.9)];
      }),
      r0,
      4,
    );
  }
  function lantern(b: Builder, x: number, y: number, z: number, col: string) {
    b.push().t(x, y, z);
    b.use(M.paint(), col);
    b.lathe(
      0,
      0,
      0,
      [
        [0.07, 0],
        [0.075, 0.01],
        [0.075, 0.045],
        [0.04, 0.062],
        [0.032, 0.075],
        [0.001, 0.076],
      ],
      14,
    );
    b.lathe(
      0,
      0.2,
      0,
      [
        [0.045, 0],
        [0.05, 0.012],
        [0.03, 0.04],
        [0.026, 0.07],
        [0.034, 0.075],
        [0.001, 0.085],
      ],
      12,
    );
    for (const s of [1, -1])
      b.tube(
        [
          [s * 0.07, 0.03, 0],
          [s * 0.088, 0.08, 0],
          [s * 0.084, 0.2, 0],
          [s * 0.04, 0.26, 0],
        ],
        0.006,
        5,
      );
    b.use(M.glass(), '#f0f4f0');
    b.lathe(
      0,
      0.074,
      0,
      [
        [0.034, 0],
        [0.054, 0.045],
        [0.052, 0.08],
        [0.036, 0.13],
      ],
      14,
    );
    b.use(M.chrome(), '#a8a49a');
    b.tube(
      [
        [-0.08, 0.19, 0],
        [-0.07, 0.27, 0.03],
        [0, 0.31, 0.045],
        [0.07, 0.27, 0.03],
        [0.08, 0.19, 0],
      ],
      0.0025,
      4,
    );
    b.pop();
  }
  function gondola(b: Builder, c: Shop) {
    const X = 0.35,
      z0 = -3.05,
      z1 = -6.95,
      mz = (z0 + z1) / 2,
      D = z0 - z1;
    b.use(M.wood(), '#7a5230');
    b.box(X, 0, mz, 1.0, 0.1, D);
    b.box(X, 0.1, mz, 0.03, 0.84, D);
    for (const z of [z0, mz, z1]) b.box(X, 0.1, z, 1.04, 0.84, 0.035);
    b.use(M.wood(), '#a8784a');
    b.box(X, 0.48, mz, 1.02, 0.025, D);
    b.box(X, 0.94, mz, 1.1, 0.035, D + 0.06, { r: 0.008 });
    b.solid(X, 0, mz, 1.08, 0.98, D + 0.04, { nocam: true });
    shade(b, X, mz, 1.04, D, { k: 0.55 });
    const r = rng(77),
      Y = 0.975;
    bucket(b, X - 0.25, Y, -3.35, 1, 5);
    bucket(b, X + 0.2, Y, -3.42, 0.8, 3);
    for (let i = 0; i < 5; i++)
      lantern(
        b,
        X - 0.3 + (i % 3) * 0.28,
        Y,
        -3.92 - Math.floor(i / 3) * 0.26 - (i % 2) * 0.04,
        r.pick(['#8c2f24', '#2f4a5a', '#8c2f24', '#3a5a40']),
      );
    coil(b, X - 0.27, Y, -4.62, '#c8b080');
    coil(b, X + 0.1, Y, -4.68, '#d8d0b8', 0.11, 0.009);
    coil(b, X + 0.37, Y, -4.56, '#a83a2c', 0.09, 0.008);
    b.push().t(X, Y, -4.86);
    art.pic(b, 'rope', 0, 0.08, 0, 0.24);
    b.push().ry(PI);
    art.pic(b, 'rope', 0, 0.08, 0.002, 0.24);
    b.pop();
    b.pop();
    /* brushes in jars, standing on their heads */
    for (let k = 0; k < 3; k++) {
      const x = X - 0.3 + k * 0.27,
        z = -5.2 - (k % 2) * 0.08;
      b.use(M.glass(), '#e8f0ee');
      b.lathe(
        x,
        Y,
        z,
        [
          [0.055, 0],
          [0.058, 0.01],
          [0.058, 0.11],
          [0.05, 0.125],
        ],
        12,
      );
      for (let i = 0; i < 5; i++) {
        const a = i * 1.25 + k,
          t = 0.16;
        b.push()
          .t(x + Math.sin(a) * 0.022, Y + 0.01, z + Math.cos(a) * 0.022)
          .ry(a)
          .rx(t);
        b.use(M.gloss(), r.pick(['#c8482c', '#d8a030', '#2f5a6a', '#c89a60']));
        b.box(0, 0, 0, 0.018, 0.15, 0.008);
        b.use(M.chrome(), '#c0b8a0');
        b.box(0, 0.15, 0, 0.036 + 0.01 * (i % 3), 0.03, 0.012);
        b.use(M.dull(), '#2a221c');
        b.box(0, 0.18, 0, 0.034 + 0.01 * (i % 3), 0.055, 0.01);
        b.pop();
      }
    }
    /* thermos flasks, mousetraps, stovepipe elbows, a tower of tins */
    for (let i = 0; i < 6; i++) {
      const x = X - 0.38 + i * 0.15;
      b.use(M.cloth(), ['#a82c20', '#2c5a3a', '#2c4a7a'][i % 3]);
      b.cyl(x, Y, -5.75, 0.046, 0.046, 0.2, 12);
      b.use(M.gloss(), '#e8e0cc');
      b.lathe(
        x,
        Y + 0.2,
        -5.75,
        [
          [0.046, 0],
          [0.03, 0.02],
          [0.034, 0.024],
          [0.03, 0.08],
          [0.001, 0.082],
        ],
        12,
      );
    }
    for (let i = 0; i < 10; i++) {
      const k = i < 5 ? 0 : i < 8 ? 1 : 2,
        x = X - 0.28 + (i - [0, 5, 8][k]) * 0.14 + k * 0.07;
      art.wrap(b, 'tin' + (i % 2 ? 0 : 3), x, Y + k * 0.11, -6.12, 0.056, 0.108, 6.1, 14);
    }
    for (const [x, z, a] of [
      [X - 0.22, -6.62, 0.4],
      [X + 0.24, -6.58, 2.2],
    ]) {
      b.push().t(x, Y, z).ry(a);
      b.use(M.dull(), '#23262a');
      b.tube(
        [
          [0, 0, 0],
          [0, 0.13, 0],
          [0.025, 0.2, 0],
          [0.09, 0.245, 0],
          [0.22, 0.25, 0],
        ],
        0.075,
        14,
      );
      b.pop();
    }
    /* below: boots, more buckets, doormats, boxes and boxes */
    for (const s of [1, -1])
      for (let i = 0; i < 9; i++) {
        const z = z0 - 0.3 - i * 0.41,
          x = X + s * 0.28,
          q = r();
        if (q < 0.3) {
          b.use(M.dull(), r.pick(['#2c3a2c', '#1c1c1e', '#6a3a20']));
          for (const f of [-0.06, 0.06])
            (b.box(x + s * 0.03, 0.1, z + f, 0.26, 0.07, 0.09, { r: 0.03 }), b.box(x - s * 0.045, 0.14, z + f, 0.1, 0.22, 0.088, { r: 0.03 }));
        } else if (q < 0.55) bucket(b, x, 0.505, z, 0.72, 4);
        else {
          b.use(M.dull(), r.pick(['#a88a5c', '#98784c', '#b0905e', '#7c8a7c']));
          const h1 = r.r(0.12, 0.3),
            h2 = r.r(0.15, 0.32);
          b.box(x, 0.505, z, 0.34, h1, 0.3, { r: 0.004 });
          b.box(x, 0.1, z, 0.36, h2, 0.32, { r: 0.004 });
          /* what is in them, more or less */
          for (const [y, h, d] of [
            [0.505, h1, 0.17],
            [0.1, h2, 0.18],
          ]) {
            b.push()
              .t(x + s * (d + 0.001), y + h / 2, z)
              .ry((s * PI) / 2);
            art.pic(b, 'box' + ((i * 3 + (s > 0 ? 0 : 5) + (y < 0.3 ? 1 : 0)) % 8), 0, 0, 0, Math.min(0.29, (h - 0.012) * 1.68));
            b.pop();
          }
        }
      }
    /* snow shovels in a barrel. You will */
    const sx = X,
      sz = -2.5;
    b.use(mat('plank'), '#8a5c34');
    b.lathe(
      sx,
      0.012,
      sz,
      [
        [0.2, 0],
        [0.245, 0.2],
        [0.25, 0.35],
        [0.21, 0.62],
        [0.195, 0.62],
        [0.19, 0.56],
        [0.001, 0.56],
      ],
      16,
    );
    b.use(M.dull(), '#26241f');
    for (const [y, q] of [
      [0.1, 0.228],
      [0.5, 0.233],
    ])
      b.lathe(
        sx,
        y,
        sz,
        [
          [q, 0],
          [q + 0.004, 0.004],
          [q, 0.03],
        ],
        16,
      );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      b.push()
        .t(sx + Math.sin(a) * 0.09, 0.3, sz + Math.cos(a) * 0.09)
        .ry(a)
        .rx(0.15);
      b.use(M.wood(), '#c89a60');
      b.bar(0, 0, 0, 0, 0.86, 0, 0.014, 6);
      b.use(M.paint(), ['#a82c20', '#2c4a7a', '#8a8c8e'][i % 3]);
      b.surf(6, 4, (u, q) => [(u - 0.5) * 0.36, 0.84 + q * 0.36, -0.05 * Math.pow((u - 0.5) * 2, 2) + 0.03 * q * q], {});
      b.surf(6, 4, (u, q) => [(u - 0.5) * 0.36, 0.84 + q * 0.36, -0.05 * Math.pow((u - 0.5) * 2, 2) + 0.03 * q * q - 0.004], { flip: true });
      b.pop();
    }
    b.push()
      .t(sx, 0.4, sz + 0.262)
      .rx(-0.03);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, -0.085, -0.004, 0.31, 0.19, 0.004);
    art.pic(b, 'shovel', 0, 0.01, 0, 0.3);
    b.pop();
    const p = c.at(sx, 0, sz);
    b.phys!.cyl(p.x, p.z, 0.26, p.y, p.y + 1.2, { nocam: true });
    shade(b, sx, sz, 0.24, 0.24, { k: 0.5 });
    at.shovels = c.at(sx, 1.0, sz);
  }

  // ---------- paint, and what stands in front of it
  function paints(b: Builder, c: Shop) {
    const X = 4.23,
      z0 = -3.1,
      z1 = -6.75,
      mz = (z0 + z1) / 2,
      D = z0 - z1,
      r = rng(12);
    b.push()
      .t(X, 0, mz)
      .ry(-PI / 2);
    b.use(M.wood(), '#7a5230');
    for (const x of [-D / 2, 0, D / 2]) b.box(x, 0, 0.2, 0.035, 2.12, 0.4);
    b.use(M.wood(), '#9a6c3c');
    for (let k = 0; k < 5; k++) b.box(0, 0.1 + k * 0.42, 0.2, D, 0.03, 0.4);
    b.box(0, 2.12, 0.2, D + 0.06, 0.04, 0.44);
    b.use(M.wood(), '#5a3a20');
    b.box(0, 0, 0.008, D, 2.1, 0.012);
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 17; i++) {
        const x = -D / 2 + 0.13 + i * 0.211;
        if (Math.abs(x) < 0.1 || r() < 0.08) continue;
        const kind = k === 3 ? 3 : (i + k * 2) % 7 < 3 ? k % 3 : (i + k) % 3,
          big = k < 2,
          R = big ? 0.092 : 0.082,
          h = big ? 0.2 : 0.16,
          y = 0.13 + k * 0.42,
          z = 0.27 + r.r(-0.03, 0.03);
        art.wrap(b, 'can' + kind, x, y, z, R, h, 3.0, 10);
        b.use(M.chrome(), '#b4b2a8');
        b.lathe(
          x,
          y + h,
          z,
          [
            [R + 0.002, -0.006],
            [R + 0.003, 0.005],
            [R - 0.01, 0],
            [0.001, 0],
          ],
          10,
        );
        /* the lid says what is really in it */
        b.use(M.paint(), r.pick(['#f0ece0', '#ece4d0', '#8c2f24', '#2f4a3a', '#d8b868', '#4a86a0', '#c89858']));
        b.cyl(x + 0.02, y + h + 0.0005, z + 0.02, 0.02, 0.018, 0.0012, 8);
      }
    /* the top shelf: what paint needs afterwards */
    for (let i = 0; i < 24; i++) {
      const x = -D / 2 + 0.14 + i * 0.145,
        q = r();
      if (Math.abs(x) < 0.08) continue;
      if (q < 0.45) art.wrap(b, 'tin' + (q < 0.22 ? 3 : 1), x, 1.81, 0.25, 0.05, 0.13, 3.0, 8);
      else if (q < 0.8) {
        /* rollers, in the color of nothing yet */
        b.use(M.cloth(), r.pick(['#e8e0cc', '#d8c8a0', '#e8e0cc']));
        b.cyl(x, 1.81, 0.24, 0.036, 0.036, 0.2, 9);
        b.use(M.gloss(), '#a82c20');
        b.cyl(x, 2.01, 0.24, 0.014, 0.014, 0.03, 6);
      } else {
        b.use(M.dull(), r.pick(['#c8a878', '#a8885a']));
        b.box(x, 1.81, 0.24, 0.12, 0.16, 0.2);
      }
    }
    b.pop();
    b.solid(X - 0.21, 0, mz, 0.44, 2.14, D + 0.05);
    shade(b, X - 0.2, mz, 0.4, D, { k: 0.55 });
    /* the chart: whites, mostly */
    b.push()
      .t(4.234, 1.58, -2.42)
      .ry(-PI / 2);
    b.use(M.wood(), '#5a3a20');
    b.box(0, -0.47, 0.004, 0.8, 0.94, 0.014);
    art.pic(b, 'chips', 0, 0, 0.0125, 0.76);
    b.pop();
    at.chips = c.at(4.1, 1.5, -2.42);
    /* the machine that shakes. It stands on two bricks and a doormat */
    const sx = 3.88,
      sz = -7.38;
    b.use(M.dull(), '#7a3a28');
    b.box(sx, 0.012, sz, 0.62, 0.05, 0.62);
    b.use(M.paint(), '#4a6a7a');
    b.box(sx, 0.062, sz, 0.5, 0.66, 0.46, { r: 0.03 });
    b.box(sx + 0.17, 0.7, sz, 0.12, 0.72, 0.4, { r: 0.03 });
    b.use(M.chrome(), '#a8a49a');
    for (const s of [1, -1]) b.bar(sx - 0.06, 0.72, sz + s * 0.17, sx - 0.06, 1.3, sz + s * 0.17, 0.012, 8);
    b.use(M.gloss(), '#a82c20');
    b.push()
      .t(sx - 0.255, 0.55, sz + 0.1)
      .rz(PI / 2)
      .cyl(0, 0, 0, 0.028, 0.024, 0.02, 14)
      .pop();
    b.solid(sx, 0, sz, 0.56, 1.35, 0.56, { nocam: true });
    shade(b, sx, sz, 0.56, 0.56, { k: 0.5 });
    b.push()
      .t(4.234, 1.72, sz)
      .ry(-PI / 2);
    art.pic(b, 'shaker', 0, 0, 0, 0.36);
    b.pop();
    at.shaker = c.at(sx - 0.3, 0.95, sz);
    at.can = c.at(sx - 0.06, 0.78, sz);
    /* Friday, on a coaster wagon */
    const px = 2.5,
      pz = -4.95;
    b.use(M.paint(), '#a82c20');
    b.box(px, 0.17, pz, 0.92, 0.09, 1.16, { r: 0.03 });
    b.use(M.dull(), '#1c1a18');
    for (const sx2 of [1, -1])
      for (const sz2 of [1, -1]) {
        b.push()
          .t(px + sx2 * 0.42, 0.11, pz + sz2 * 0.4)
          .rz(PI / 2);
        rod(b, 0, -0.03, 0, 0.1, 0.1, 0.06, 16);
        b.pop();
      }
    b.tube(
      [
        [px, 0.2, pz + 0.56],
        [px + 0.02, 0.26, pz + 0.72],
        [px + 0.1, 0.5, pz + 0.92],
      ],
      0.014,
      6,
    );
    b.box(px + 0.1, 0.49, pz + 0.92, 0.2, 0.025, 0.025);
    b.use(M.dull(), '#c8a858');
    const q = rng(5);
    for (let i = 0; i < 70; i++) {
      const a = q() * TAU,
        R = q.r(0.28, 0.62);
      b.bar(
        px + Math.sin(a) * R * 0.72,
        0.262 + q() * 0.02,
        pz + Math.cos(a) * R,
        px + Math.sin(a + 0.4) * R * 0.76,
        0.265 + q() * 0.03,
        pz + Math.cos(a + 0.4) * R,
        0.003,
        3,
      );
    }
    b.solid(px, 0, pz, 0.98, 1.0, 1.2, { nocam: true });
    shade(b, px, pz, 0.92, 1.16, { k: 0.6 });
    b.push()
      .t(px - 0.475, 0.215, pz)
      .ry(-PI / 2);
    b.pop();
    at.big = c.at(px, 0.26, pz);
    /* her chair, a cushion, and the pail nobody may lift the lid of */
    chair(b, 1.62, -5.55, 0.35, '#7a8a5a');
    seat(c, 1.62, -5.53, 0.35, 0, 1.5, -4.75);
    b.push().t(1.5, 0.012, -6.25);
    b.use(M.gloss(), '#e8e4d8');
    b.lathe(
      0,
      0,
      0,
      [
        [0.1, 0],
        [0.13, 0.2],
        [0.135, 0.205],
        [0.135, 0.215],
        [0.07, 0.24],
        [0.02, 0.25],
        [0.02, 0.27],
        [0.001, 0.272],
      ],
      16,
    );
    b.use(M.dull(), '#26408a');
    b.lathe(
      0,
      0.196,
      0,
      [
        [0.1315, 0],
        [0.1365, 0.006],
      ],
      16,
    );
    b.pop();
    at.pail = c.at(1.5, 0.35, -6.25);
  }
  function chair(b: Builder, x: number, z: number, yaw: number, cushion = '') {
    b.push().t(x, 0, z).ry(yaw);
    b.use(M.wood(), '#6a4222');
    for (const sx of [1, -1]) {
      b.bar(sx * 0.18, 0.012, 0.18, sx * 0.165, 0.44, 0.16, 0.016, 6);
      b.bar(sx * 0.18, 0.012, -0.2, sx * 0.17, 0.92, -0.19, 0.016, 6);
      b.bar(sx * 0.17, 0.2, 0.17, sx * 0.175, 0.2, -0.19, 0.009, 5);
    }
    b.box(0, 0.44, 0, 0.42, 0.03, 0.41, { r: 0.012 });
    for (const y of [0.6, 0.72, 0.85]) b.box(0, y, -0.19, 0.35, 0.05, 0.016, { r: 0.006 });
    if (cushion) (b.use(M.cloth(), cushion), b.box(0, 0.468, 0, 0.37, 0.035, 0.36, { r: 0.018 }));
    b.solid(0, 0, 0, 0.42, 0.52, 0.42, { nocam: true });
    b.pop();
  }

  // ---------- where he stands
  function counter(b: Builder, c: Shop) {
    const x0 = -2.72,
      x1 = 4.24,
      m = (x0 + x1) / 2,
      W = x1 - x0;
    b.use(mat('board', { rough: 0.8, bump: 0.6 }), '#8c4a38');
    b.box(m, 0.09, CZ, W, TOP - 0.13, 0.56);
    b.use(M.dull(), '#1c1612');
    b.box(m, 0, CZ - 0.02, W - 0.04, 0.09, 0.5);
    b.use(M.wood(), '#9a6a38');
    b.box(m, TOP - 0.045, CZ, W + 0.06, 0.045, 0.7, { r: 0.014 });
    b.solid(m, 0, CZ, W, TOP, 0.66, { nocam: true });
    shade(b, m, CZ + 0.3, W, 0.16, { k: 0.5 });
    /* brass tacks along the edge: one yard, more or less */
    b.use(M.brass(), brass);
    for (let i = 0; i < 5; i++)
      b.push()
        .t(-1.0 + i * 0.2286, TOP - 0.022, CZ + 0.352)
        .rx(PI / 2)
        .cyl(0, 0, 0, 0.009, 0.006, 0.004, 8)
        .pop();
    b.push().t(-0.54, TOP - 0.085, CZ + 0.2815);
    art.pic(b, 'yard', 0, 0, 0, 0.34);
    b.pop();
    /* thirty years of elbows */
    shade(b, 0.35, CZ + 0.08, 0.9, 0.3, { c: '#e0b880', k: 0.3, y: TOP + 0.0008, edge: 0.2 });
    /* the key machine */
    const kx = -2.2;
    b.use(M.paint(), '#5a6a4a');
    b.box(kx, TOP, CZ - 0.02, 0.46, 0.1, 0.3, { r: 0.02 });
    b.box(kx - 0.13, TOP + 0.1, CZ - 0.08, 0.16, 0.15, 0.16, { r: 0.03 });
    b.use(M.chrome(), '#b0aca0');
    b.bar(kx - 0.05, TOP + 0.175, CZ - 0.08, kx + 0.16, TOP + 0.175, CZ - 0.08, 0.009, 8);
    b.box(kx + 0.05, TOP + 0.1, CZ + 0.055, 0.26, 0.03, 0.05, { r: 0.006 });
    for (const s of [-0.06, 0.08]) b.box(kx + 0.05 + s, TOP + 0.13, CZ + 0.05, 0.035, 0.04, 0.035, { r: 0.005 });
    b.use(M.brass(), brass);
    for (const s of [-0.06, 0.08]) b.box(kx + 0.05 + s, TOP + 0.152, CZ + 0.01, 0.007, 0.003, 0.05);
    at.wheel = c.at(kx + 0.13, TOP + 0.175, CZ - 0.08);
    at.keys = c.at(kx, TOP + 0.2, CZ + 0.1);
    /* blanks on a board, and what he thinks of questions */
    b.use(M.wood(), '#8a5c34');
    b.box(kx - 0.02, TOP + 0.3, CZ - 0.24, 0.5, 0.5, 0.02);
    b.bar(kx - 0.24, TOP, CZ - 0.24, kx - 0.24, TOP + 0.8, CZ - 0.24, 0.012, 6);
    b.bar(kx + 0.2, TOP, CZ - 0.24, kx + 0.2, TOP + 0.8, CZ - 0.24, 0.012, 6);
    art.pic(b, 'keys', kx - 0.02, TOP + 0.72, CZ - 0.2285, 0.26);
    const r = rng(35);
    for (let i = 0; i < 24; i++) {
      b.push()
        .t(kx - 0.215 + (i % 8) * 0.056, TOP + 0.585 - Math.floor(i / 8) * 0.105, CZ - 0.229)
        .s(0.72);
      THINGS[7](b, r);
      b.pop();
    }
    /* the scales */
    const sx = -1.36;
    b.use(M.paint(), '#e8e0cc');
    b.box(sx, TOP, CZ, 0.3, 0.1, 0.26, { r: 0.025 });
    b.box(sx, TOP + 0.09, CZ - 0.12, 0.26, 0.2, 0.05, { r: 0.03 });
    b.use(M.chrome(), '#c0bcb0');
    b.cyl(sx, TOP + 0.1, CZ + 0.02, 0.02, 0.02, 0.035, 10);
    b.box(sx, TOP + 0.133, CZ + 0.02, 0.46, 0.012, 0.32, { r: 0.006 });
    b.push()
      .t(sx + 0.42, TOP, CZ + 0.02)
      .ry(-0.14)
      .rx(-0.16);
    b.use(M.wood(), '#6a4222');
    b.box(0, 0, -0.012, 0.29, 0.21, 0.014, { r: 0.004 });
    art.pic(b, 'slate', 0, 0.105, -0.004, 0.264);
    b.pop();
    at.cat = c.at(sx, TOP + 0.146, CZ + 0.02);
    /* the order that explains everything, on a spike */
    b.use(M.dull(), '#26241f');
    b.cyl(-0.5, TOP, CZ - 0.12, 0.05, 0.05, 0.012, 14);
    b.bar(-0.5, TOP + 0.01, CZ - 0.12, -0.5, TOP + 0.18, CZ - 0.12, 0.002, 4);
    for (let i = 0; i < 7; i++)
      (b.use(M.dull(), i % 2 ? '#e8dfc8' : '#f0e8d4'),
        b
          .push()
          .t(-0.5, TOP + 0.02 + i * 0.012, CZ - 0.12)
          .ry(i * 0.7)
          .box(0.02, 0, 0, 0.11, 0.0012, 0.15)
          .pop());
    art.flat(b, 'order', -0.32, TOP + 0.0012, CZ + 0.1, 0.15, 0.2);
    at.order = c.at(-0.32, TOP + 0.05, CZ + 0.1);
    /* the bell and its rules */
    b.use(M.wood(), '#4a2c18');
    b.cyl(0.98, TOP, CZ + 0.12, 0.052, 0.052, 0.012, 16);
    b.use(M.brass(), '#d8b050');
    b.lathe(
      0.98,
      TOP + 0.012,
      CZ + 0.12,
      [
        [0.046, 0],
        [0.044, 0.014],
        [0.03, 0.034],
        [0.01, 0.042],
        [0.006, 0.05],
        [0.001, 0.052],
      ],
      18,
    );
    b.push()
      .t(1.14, TOP, CZ + 0.08)
      .ry(-0.1)
      .rx(-0.22);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, 0, -0.004, 0.19, 0.125, 0.004);
    art.pic(b, 'bell', 0, 0.062, 0, 0.182);
    b.pop();
    at.bell = c.at(0.98, TOP + 0.06, CZ + 0.12);
    /* the register, older than the counter. It has lost its bell */
    const tx = 1.62;
    b.use(M.wood(), '#5c3a20');
    b.box(tx, TOP, CZ - 0.03, 0.46, 0.13, 0.42, { r: 0.012 });
    b.use(M.brass(), '#a88440');
    b.box(tx, TOP + 0.13, CZ - 0.0, 0.42, 0.14, 0.32, { r: 0.04 });
    b.box(tx, TOP + 0.26, CZ + 0.09, 0.4, 0.17, 0.12, { r: 0.03 });
    b.use(M.dull(), '#17130f');
    b.box(tx, TOP + 0.31, CZ + 0.151, 0.3, 0.07, 0.003);
    b.use(M.gloss(), '#f0e8d0');
    for (const t of [-0.09, 0, 0.09]) b.box(tx + t, TOP + 0.325, CZ + 0.1535, 0.065, 0.042, 0.001);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7; i++) {
        b.push()
          .t(tx - 0.15 + i * 0.05, TOP + 0.2 + j * 0.022, CZ - 0.17 + j * 0.028)
          .rx(-0.7);
        b.use(M.chrome(), '#b8b4a8');
        b.cyl(0, 0, 0, 0.004, 0.004, 0.02, 5);
        b.use(M.gloss(), j === 3 ? '#a82c20' : '#f0e8d0');
        b.cyl(0, 0.02, 0, 0.016, 0.016, 0.006, 10);
        b.pop();
      }
    b.push()
      .t(tx, TOP + 0.43, CZ + 0.1)
      .rx(-0.1);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, 0.002, -0.004, 0.24, 0.106, 0.004);
    art.pic(b, 'ding', 0, 0.055, 0, 0.24);
    b.pop();
    at.till = c.at(tx, TOP, CZ - 0.24);
    /* the coffee tin */
    art.wrap(b, 'tin1', 2.12, TOP, CZ + 0.1, 0.075, 0.17, 6.2, 18);
    b.use(M.chrome(), '#b4b2a8');
    b.lathe(
      2.12,
      TOP + 0.165,
      CZ + 0.1,
      [
        [0.078, 0],
        [0.08, 0.006],
        [0.07, 0.004],
        [0.068, -0.03],
        [0.001, -0.03],
      ],
      18,
    );
    b.push()
      .t(2.12, TOP + 0.09, CZ + 0.1766)
      .rz(0.05);
    art.pic(b, 'forgot', 0, 0, 0, 0.15);
    b.pop();
    for (const [x, z, h, col] of [
      [0.03, 0, 0.09, '#a83a2c'],
      [-0.025, 0.02, 0.05, '#c89838'],
      [0.0, -0.03, 0.07, '#e8dcc0'],
    ] as [number, number, number, string][])
      (b.use(M.dull(), col), b.box(2.12 + x, TOP + 0.13, CZ + 0.1 + z, 0.03, h, 0.018, { r: 0.004 }));
    at.tin = c.at(2.12, TOP + 0.2, CZ + 0.12);
    /* wire and chain on spindles, for people who know how much they want */
    b.use(M.wood(), '#7a5230');
    for (const x of [2.72, 4.08]) b.box(x, TOP, CZ - 0.08, 0.035, 0.42, 0.24, { r: 0.008 });
    b.use(M.dull(), '#26241f');
    b.bar(2.7, TOP + 0.24, CZ - 0.08, 4.1, TOP + 0.24, CZ - 0.08, 0.012, 8);
    for (const [x, W2, col] of [
      [3.32, 0.24, '#b86a3a'],
      [3.62, 0.22, '#2c2c30'],
      [3.9, 0.2, '#a8aaa6'],
    ] as [number, number, string][])
      reel(b, x, TOP + 0.24, CZ - 0.08, W2, col);
    b.push()
      .t(3.5, TOP - 0.17, CZ + 0.2815)
      .rz(-0.02);
    art.pic(b, 'wire', 0, 0, 0, 0.3);
    b.pop();
    at.wire = c.at(2.98, TOP + 0.24, CZ - 0.08);
    /* behind the edge: a box with somebody's name on it, though it does not say so */
    b.use(M.dull(), '#c8a878');
    b.box(0.72, 0.52, CZ - 0.2, 0.3, 0.012, 0.22);
    for (const s of [1, -1]) (b.box(0.72 + s * 0.146, 0.52, CZ - 0.2, 0.008, 0.1, 0.22), b.box(0.72, 0.52, CZ - 0.2 + s * 0.106, 0.3, 0.1, 0.008));
    at.clear = c.at(0.72, 0.58, CZ - 0.3);
    mug(b, -0.05, TOP, CZ - 0.2, 0.8, '#8c2f24', { coffee: true });
  }
  function reel(b: Builder, x: number, y: number, z: number, W: number, col: string) {
    b.push()
      .t(x, y, z)
      .rz(PI / 2);
    b.use(M.wood(), '#b88a58');
    for (const s of [1, -1]) b.cyl(0, (s * W) / 2 - 0.008, 0, 0.155, 0.155, 0.016, 20);
    b.use(M.dull(), col);
    b.lathe(
      0,
      -W / 2 + 0.008,
      0,
      Array.from({ length: 13 }, (_, i) => [0.105 + (i % 2) * 0.006, (i / 12) * (W - 0.016)]),
      18,
    );
    b.pop();
  }

  // ---------- behind him: light bulbs, a calendar that still works, a door
  function behind(b: Builder, c: Shop) {
    const Z = BACK + 0.02;
    b.use(M.wood(), '#6a4424');
    b.box(BX, 1.22, Z + 0.02, 3.1, 1.56, 0.04, { r: 0.01 });
    b.use(M.paint(), '#26463a');
    b.box(BX, 1.28, Z + 0.035, 2.98, 1.44, 0.03);
    b.push()
      .t(BX, 2.86, Z + 0.03)
      .rx(0.06);
    art.pic(b, 'bulbs', 0, 0, 0, 0.98);
    b.pop();
    b.use(M.dull(), '#141210');
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 9; i++) {
        const [x, y] = bulbAt(i, j);
        b.push()
          .t(x, y, Z + 0.05)
          .rx(PI / 2);
        b.cyl(0, 0, 0, 0.034, 0.026, 0.03, 10);
        b.pop();
      }
    b.use(M.brass(), brass);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 9; i++) {
        const [x, y] = bulbAt(i, j);
        b.push()
          .t(x, y, Z + 0.08)
          .rx(PI / 2);
        b.cyl(0, 0, 0, 0.016, 0.018, 0.024, 8);
        b.pop();
      }
    /* the switch: a proper one, with a handle */
    b.use(M.dull(), '#1c1a18');
    b.box(BX + 1.78, 1.5, Z + 0.02, 0.2, 0.34, 0.03, { r: 0.006 });
    b.use(M.brass(), '#c88a48');
    for (const s of [1, -1]) for (const y of [1.56, 1.72]) b.box(BX + 1.78 + s * 0.05, y, Z + 0.05, 0.018, 0.05, 0.035);
    art.pic(b, 'all', BX + 1.78, 1.97, Z + 0.006, 0.26);
    at.switch = c.at(BX + 1.78, 1.6, Z + 0.08);
    /* the shelf below: boxes with a hundred watts of nothing in them */
    b.use(M.wood(), '#7a5230');
    b.box(BX, 0, Z + 0.2, 3.1, 0.86, 0.4);
    b.use(M.wood(), '#9a6c3c');
    b.box(BX, 0.86, Z + 0.21, 3.16, 0.035, 0.44, { r: 0.008 });
    b.solid(BX, 0, Z + 0.21, 3.16, 0.9, 0.42, { nocam: true });
    const r = rng(60);
    for (let i = 0; i < 26; i++) {
      const x = BX - 1.46 + (i % 13) * 0.115 + (i > 12 ? 0.02 : 0);
      b.use(M.dull(), r.pick(['#f0c040', '#e8e0cc', '#c8482c', '#e8e0cc']));
      b.box(x, 0.895 + (i > 12 ? 0.115 : 0), Z + 0.17, 0.062, 0.112, 0.062, { r: 0.003 });
      b.box(x + 0.035, 0.895, Z + 0.25, 0.062, 0.112, 0.062, { r: 0.003 });
    }
    b.push()
      .t(BX + 0.28, 0.9, Z + 0.33)
      .rx(-0.2);
    art.pic(b, 'bulbp', 0, 0.06, 0, 0.27);
    b.pop();
    /* one empty socket on a cord: try yours */
    b.use(M.wood(), '#4a2c18');
    b.box(BX + 0.95, 0.895, Z + 0.25, 0.16, 0.05, 0.14, { r: 0.008 });
    b.use(M.brass(), brass);
    b.cyl(BX + 0.95, 0.945, Z + 0.25, 0.018, 0.02, 0.03, 12);
    b.push()
      .t(BX + 1.25, 0.9, Z + 0.33)
      .rx(-0.2);
    art.pic(b, 'test', 0, 0.055, 0, 0.27);
    b.pop();
    at.test = c.at(BX + 0.95, 1.0, Z + 0.25);
    /* left of it: a desk that is also a shelf, the calendar, the same ears */
    art.pic(b, 'cal', -2.32, 1.75, Z + 0.001, 0.42);
    b.use(M.wood(), '#3a2414');
    b.box(-3.2, 1.55, Z + 0.004, 0.68, 0.5, 0.014, { r: 0.004 });
    art.pic(b, 'photo', -3.2, 1.8, Z + 0.0122, 0.62);
    at.photo = c.at(-3.2, 1.75, Z + 0.1);
    at.cal = c.at(-2.32, 1.7, Z + 0.1);
    b.use(M.wood(), '#7a5230');
    b.box(-2.75, 0.78, Z + 0.24, 1.6, 0.035, 0.48, { r: 0.008 });
    for (const x of [-3.45, -2.05]) b.box(x, 0, Z + 0.24, 0.05, 0.78, 0.44);
    b.solid(-2.75, 0, Z + 0.24, 1.6, 0.8, 0.46, { nocam: true });
    b.use(M.paint(), '#4a5a4a');
    b.box(-3.1, 0.815, Z + 0.24, 0.3, 0.12, 0.34, { r: 0.02 });
    for (let i = 0; i < 24; i++)
      (b.use(M.gloss(), '#f0e8d0'), b.box(-3.2 + (i % 6) * 0.04, 0.935, Z + 0.14 + Math.floor(i / 6) * 0.05, 0.026, 0.012, 0.026));
    for (let i = 0; i < 5; i++)
      (b.use(M.dull(), ['#2f4a3a', '#8c2f24', '#26303c'][i % 3]), b.box(-2.6 + i * 0.045, 0.815, Z + 0.16, 0.038, 0.28, 0.2));
    b.use(M.dull(), '#e8dfc8');
    for (let i = 0; i < 6; i++)
      b.push()
        .t(-2.2, 0.815 + i * 0.006, Z + 0.28)
        .ry(r.r(-0.4, 0.4))
        .box(0, 0, 0, 0.21, 0.004, 0.28)
        .pop();
    /* the way to the lumber */
    b.push().t(3.35, 0, Z);
    b.use(mat('board', { rough: 0.8, bump: 0.6 }), '#7a8a70');
    b.box(0, 0.012, 0.02, 0.86, 2.05, 0.04);
    b.use(M.wood(), DARK);
    for (const s of [1, -1]) b.box(s * 0.47, 0, 0.03, 0.09, 2.14, 0.07);
    b.box(0, 2.07, 0.03, 1.03, 0.09, 0.07);
    b.use(M.dull(), '#26241f');
    b.push()
      .t(-0.33, 1.02, 0.045)
      .rx(PI / 2)
      .cyl(0, 0, 0, 0.026, 0.022, 0.04, 12)
      .pop();
    art.pic(b, 'back', 0.02, 1.55, 0.0415, 0.44);
    b.pop();
  }
  function bulbAt(i: number, j: number): [number, number] {
    return [BX + (i - 4) * 0.325, 1.41 + j * 0.236];
  }

  // ---------- the window: a stove, two chairs, a game since April, and pumpkins
  function front(b: Builder, c: Shop) {
    const sx = -3.5,
      sz = -1.3;
    b.use(M.chrome(), '#7a7468');
    b.box(sx, 0.012, sz, 1.0, 0.012, 1.0);
    b.use(M.dull(), '#1c1a19');
    b.lathe(
      sx,
      0.02,
      sz,
      [
        [0.2, 0.12],
        [0.27, 0.16],
        [0.24, 0.24],
        [0.29, 0.44],
        [0.285, 0.6],
        [0.22, 0.76],
        [0.24, 0.8],
        [0.12, 0.86],
        [0.08, 0.9],
        [0.001, 0.9],
      ],
      20,
    );
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4;
      b.tube(
        [
          [sx + Math.sin(a) * 0.17, 0.17, sz + Math.cos(a) * 0.17],
          [sx + Math.sin(a) * 0.27, 0.1, sz + Math.cos(a) * 0.27],
          [sx + Math.sin(a) * 0.29, 0.015, sz + Math.cos(a) * 0.29],
        ],
        0.022,
        6,
      );
    }
    b.cyl(sx, 0.9, sz, 0.075, 0.075, c.H - 0.9, 14);
    b.lathe(
      sx,
      c.H - 0.04,
      sz,
      [
        [0.16, 0.03],
        [0.15, 0.0],
        [0.08, 0.0],
      ],
      16,
    );
    /* the little door, with a window of mica */
    b.push().t(sx, 0.5, sz).ry(0.95);
    b.box(0, -0.1, 0.27, 0.22, 0.2, 0.03, { r: 0.012 });
    b.use(M.brass(), '#a8843c');
    b.sphere(0.12, 0, 0.3, 0.014, 0.014, 0.014, 8, 6);
    lum(b, L.stove, '#ff8a34', 2.1);
    for (let i = 0; i < 3; i++) b.box(0, -0.066 + i * 0.05, 0.2845, 0.15, 0.03, 0.004);
    b.pop();
    /* a kettle that has never been empty */
    b.use(M.gloss(), '#5a86a0');
    b.push()
      .t(sx + 0.15, 0.835, sz + 0.13)
      .ry(0.7);
    b.lathe(
      0,
      0,
      0,
      [
        [0.001, 0],
        [0.085, 0],
        [0.1, 0.03],
        [0.092, 0.085],
        [0.05, 0.12],
        [0.02, 0.126],
        [0.012, 0.14],
        [0.001, 0.146],
      ],
      16,
    );
    b.tube(
      [
        [0.08, 0.05, 0],
        [0.125, 0.075, 0],
        [0.145, 0.115, 0],
      ],
      0.012,
      6,
    );
    b.use(M.dull(), '#1c1a18');
    b.tube(
      [
        [-0.06, 0.1, 0],
        [-0.05, 0.19, 0],
        [0.05, 0.19, 0],
        [0.06, 0.1, 0],
      ],
      0.007,
      5,
    );
    b.pop();
    b.phys!.cyl(c.at(sx, 0, sz).x, c.at(sx, 0, sz).z, 0.34, c.at(0, 0, 0).y, c.at(0, 0, 0).y + 1.6, { nocam: true });
    shade(b, sx, sz, 0.5, 0.5, { k: 0.4 });
    /* wood in a box, boots on yesterday's paper */
    b.use(mat('plank'), '#8a6a48');
    b.box(-3.92, 0.012, -2.02, 0.5, 0.3, 0.42);
    b.use(M.wood(), '#c8a070');
    for (let i = 0; i < 7; i++) {
      b.push()
        .t(-4.06 + (i % 4) * 0.09, 0.32 + Math.floor(i / 4) * 0.07, -2.02)
        .rx(PI / 2);
      rod(b, 0, -0.2, 0, 0.042, 0.042, 0.4, 7);
      b.pop();
    }
    b.use(M.dull(), '#dcd4bc');
    b.box(-3.02, 0.013, -0.62, 0.42, 0.003, 0.3);
    b.use(M.dull(), '#3a2c20');
    for (const s of [-0.07, 0.07])
      (b.box(-3.02 + s, 0.017, -0.6, 0.09, 0.075, 0.25, { r: 0.03 }), b.box(-3.02 + s, 0.06, -0.69, 0.088, 0.2, 0.1, { r: 0.03 }));
    /* a keg, a board, and a move somebody has been thinking about */
    const kx = -2.32,
      kz = -1.42;
    b.use(mat('plank'), '#9a6c3c');
    b.lathe(
      kx,
      0.012,
      kz,
      [
        [0.17, 0],
        [0.215, 0.18],
        [0.215, 0.32],
        [0.17, 0.5],
        [0.001, 0.5],
      ],
      16,
    );
    b.use(M.dull(), '#26241f');
    for (const [y, q] of [
      [0.09, 0.2],
      [0.42, 0.193],
    ])
      b.lathe(
        kx,
        y,
        kz,
        [
          [q, 0],
          [q + 0.004, 0.004],
          [q, 0.03],
        ],
        16,
      );
    b.use(M.wood(), '#4a2c18');
    b.box(kx, 0.512, kz, 0.5, 0.02, 0.5, { r: 0.006 });
    art.flat(b, 'board', kx, 0.5328, kz, 0.46, 0);
    b.phys!.cyl(c.at(kx, 0, kz).x, c.at(kx, 0, kz).z, 0.25, c.at(0, 0, 0).y, c.at(0, 0, 0).y + 0.6, { nocam: true });
    shade(b, kx, kz, 0.2, 0.2, { k: 0.5 });
    const sq = (i: number, j: number): [number, number] => [kx + (i - 3.5) * 0.05175, kz + (j - 3.5) * 0.05175];
    for (const [i, j, col] of [
      [1, 0, 0],
      [3, 0, 0],
      [5, 0, 0],
      [4, 1, 0],
      [6, 3, 0],
      [1, 2, 0],
      [0, 7, 1],
      [2, 7, 1],
      [6, 7, 1],
      [3, 6, 1],
      [5, 6, 1],
      [4, 5, 1],
    ]) {
      const [x, z] = sq(i, j);
      b.use(M.gloss(), col ? '#c83a2c' : '#1c1814');
      b.lathe(
        x,
        0.533,
        z,
        [
          [0.0185, 0],
          [0.0195, 0.002],
          [0.0195, 0.007],
          [0.017, 0.009],
          [0.001, 0.0075],
        ],
        14,
      );
    }
    at.piece = c.at(...([sq(2, 4)[0], 0.533, sq(2, 4)[1]] as [number, number, number]));
    b.push().t(kx, 0.33, kz + 0.217);
    art.pic(b, 'move', 0, 0, 0, 0.24);
    b.pop();
    at.board = c.at(kx, 0.6, kz);
    chair(b, kx, kz + 0.66, PI, '#8c2f24');
    chair(b, kx, kz - 0.66, 0, '#33503f');
    seat(c, kx, kz + 0.65, PI, 0, kx + 0.62, kz + 0.5);
    seat(c, kx, kz - 0.65, 0, 0, kx + 0.62, kz - 0.5);
    /* bales for the pumpkins to sit on, and the card. He has given up on the arithmetic */
    b.use(mat('kraft', { rough: 1 }), '#d8b058');
    b.box(-0.25, 0.012, -0.62, 1.0, 0.36, 0.5, { r: 0.03 });
    b.box(1.0, 0.012, -0.62, 1.0, 0.36, 0.5, { r: 0.03 });
    b.box(0.4, 0.37, -0.5, 1.0, 0.34, 0.42, { r: 0.03 });
    b.solid(0.38, 0, -0.62, 2.4, 0.9, 0.56, { nocam: true });
    shade(b, 0.38, -0.62, 2.3, 0.5, { k: 0.5 });
    const q = rng(8);
    b.use(M.dull(), '#c8a048');
    for (let i = 0; i < 60; i++) {
      const x = q.r(-0.8, 1.6),
        z = q.r(-1.15, -0.36),
        a = q() * TAU,
        y = z < -0.88 ? 0.016 : 0.38;
      b.bar(x, y, z, x + Math.cos(a) * 0.09, y + q() * 0.03, z + Math.sin(a) * 0.09, 0.002, 3);
    }
    b.push().t(-1.35, 0.6, -0.16);
    art.pic(b, 'pump', 0, 0.2, 0.0, 0.5);
    b.push().ry(PI);
    b.use(M.dull(), '#e0d4b4');
    b.pic(0, 0.2, 0.002, 0.5, 0.333);
    b.pop();
    b.pop();
  }

  // ---------- whatever moves
  for (const k of Object.keys(L) as (keyof typeof L)[]) lights(lamps[k], meshOf(S, L[k]));
  const make = (f: (b: Builder) => void) => {
    const b = new B2();
    b.cast = false;
    f(b);
    const o = b.build() as THREE.Object3D;
    o.traverse((m: any) => (m.matrixAutoUpdate = true));
    return o;
  };
  const drop = (o: THREE.Object3D) => {
    o.removeFromParent();
    o.traverse((m: any) => m.geometry?.dispose());
  };

  // ---- one drawer that is every drawer
  const box = part(S, 0, 0, 0),
    slide = new THREE.Group();
  box.visible = false;
  const hole = make((b) => (b.use(M.dull(), '#0e0906'), b.pic(0, 0, 0.0035, CW - 0.01, CH - 0.01)));
  box.add(hole, slide);
  const chest = make((b) => {
    const W = CW - 0.03,
      H = CH - 0.05,
      D = 0.33;
    b.use(M.wood(), '#c89a5c');
    b.box(0, -CH / 2 + 0.012, -D / 2, W, 0.008, D);
    for (const s of [1, -1]) b.box((s * W) / 2, -CH / 2 + 0.012, -D / 2, 0.009, H, D);
    b.box(0, -CH / 2 + 0.012, -D, W, H, 0.009);
    b.use(M.wood(), OAK);
    b.box(0, -CH / 2 + 0.006, -0.007, CW - 0.014, CH - 0.013, 0.026);
  });
  slide.add(chest);
  let inside: THREE.Object3D | null = null;
  const heap = (b: Builder, r: Rng, f: (b: Builder, r: Rng) => void, n: number, k: number) => {
      for (let i = 0; i < n; i++) {
        b.push()
          .t(r.r(-0.08, 0.08), -0.052 + 0.034 * Math.pow(r(), 1.4), r.r(-0.26, -0.06))
          .ry(r() * TAU)
          .rx(PI / 2 + r.r(-0.5, 0.5))
          .rz(r() * TAU)
          .s(k);
        f(b, r);
        b.pop();
      }
    },
    burner = (b: Builder) => {
      b.use(M.brass(), '#d8a850');
      b.lathe(
        0,
        0,
        0,
        [
          [0.026, 0],
          [0.028, 0.012],
          [0.04, 0.018],
          [0.041, 0.024],
          [0.028, 0.03],
          [0.022, 0.05],
          [0.014, 0.062],
          [0.001, 0.063],
        ],
        18,
      );
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        b.push()
          .t(Math.sin(a) * 0.036, 0.024, Math.cos(a) * 0.036)
          .ry(a)
          .box(0, 0, 0, 0.012, 0.035, 0.002)
          .pop();
      }
      b.bar(0.02, 0.012, 0, 0.056, 0.012, 0, 0.002, 5);
      b.push()
        .t(0.056, 0.012, 0)
        .rz(PI / 2)
        .cyl(0, 0, 0, 0.009, 0.009, 0.003, 12)
        .pop();
      b.use(M.dull(), '#f0e8d0');
      b.box(0, 0.05, 0, 0.014, 0.018, 0.003);
    };
  const SPECIAL: Record<string, (b: Builder, r: Rng) => void> = {
    empty() {},
    springs: (b, r) => heap(b, r, THINGS[6], 5, 1),
    smaller(b) {
      for (const [k, z] of [
        [0.62, -0.13],
        [0.36, -0.1],
        [0.2, -0.085],
      ]) {
        b.push()
          .t(0, -0.066 + 0.008 * (1 - k) + 0.03 * (k < 0.5 ? 1 : 0), z)
          .s(k);
        const W = CW - 0.03,
          H = CH - 0.05,
          D = 0.3;
        b.use(M.wood(), '#c89a5c');
        b.box(0, 0, -D / 2, W, 0.008, D);
        for (const s of [1, -1]) b.box((s * W) / 2, 0, -D / 2, 0.012, H, D);
        b.box(0, 0, -D, W, H, 0.012);
        b.use(M.wood(), OAK);
        b.box(0, -0.004, 0, CW - 0.014, CH - 0.02, 0.026);
        b.use(M.brass(), brass);
        b.sphere(0, 0.075, 0.028, 0.014, 0.014, 0.014, 9, 6);
        b.pop();
      }
    },
    dez(b) {
      /* four holes in the dust, the size of a soldering iron and three clips */
      b.use(M.dull(), '#8a6a44');
      b.box(0, -0.0635, -0.17, 0.14, 0.0012, 0.02);
      for (const x of [-0.07, 0, 0.07]) b.box(x, -0.0635, -0.24, 0.02, 0.0012, 0.03);
    },
    string(b, r) {
      for (let i = 0; i < 30; i++) {
        const x = r.r(-0.09, 0.09),
          z = r.r(-0.27, -0.05),
          a = r() * TAU,
          y = -0.058 + r() * 0.03;
        b.use(M.dull(), r.pick(['#e8dcc0', '#c8b080', '#a83a2c', '#e8dcc0']));
        b.tube(
          [
            [x, y, z],
            [x + Math.cos(a) * 0.015, y + 0.006, z + Math.sin(a) * 0.012],
            [x + Math.cos(a + 0.7) * 0.03, y, z + Math.sin(a + 0.7) * 0.03],
          ],
          0.0015,
          3,
        );
      }
    },
    burner(b) {
      b.use(M.dull(), '#d8ccb0');
      b.box(0, -0.064, -0.16, 0.17, 0.001, 0.2);
      if (!taken.burner) (b.push().t(0.02, -0.06, -0.15).ry(0.6), burner(b), b.pop());
    },
    marbles: (b, r) => {
      for (let i = 0; i < 30; i++)
        (b.use(M.gloss(), r.pick(['#2f6aa0', '#c83a2c', '#3a8a4a', '#e8b030', '#f0ece0', '#6a3a8a'])),
          b.sphere(r.r(-0.09, 0.09), -0.052 + (i > 20 ? 0.016 : 0), r.r(-0.27, -0.05), 0.0095, 0.0095, 0.0095, 9, 7));
    },
    mouse(b, r) {
      for (let i = 0; i < 60; i++) {
        const a = r() * TAU,
          k = r.r(0.04, 0.075),
          y = -0.06 + r() * 0.05;
        b.use(M.dull(), r.pick(['#d8ccb0', '#a8b0b0', '#c8a878', '#c88a80']));
        b.tube(
          [
            [Math.sin(a) * k, y, -0.16 + Math.cos(a) * k],
            [Math.sin(a + 0.5) * k * 1.05, y + 0.008, -0.16 + Math.cos(a + 0.5) * k * 1.05],
            [Math.sin(a + 1) * k, y, -0.16 + Math.cos(a + 1) * k],
          ],
          0.0028,
          3,
        );
      }
      b.use(M.dull(), '#8a7a68');
      b.sphere(0, -0.03, -0.16, 0.034, 0.026, 0.036, 12, 8);
      b.sphere(0, -0.012, -0.125, 0.019, 0.017, 0.022, 10, 8);
      b.col('#c89a90');
      for (const s of [1, -1])
        b.push()
          .t(s * 0.014, 0.004, -0.132)
          .rx(-0.3)
          .sphere(0, 0, 0, 0.0095, 0.0095, 0.002, 9, 6)
          .pop();
      b.sphere(0, -0.014, -0.102, 0.003, 0.003, 0.003, 6, 4);
      b.use(M.gloss(), '#100c0a');
      for (const s of [1, -1]) b.sphere(s * 0.0095, -0.006, -0.11, 0.0034, 0.0034, 0.0034, 7, 5);
    },
    hands(b, r) {
      b.use(M.dull(), '#141414');
      for (let i = 0; i < 34; i++)
        b.push()
          .t(r.r(-0.08, 0.08), -0.062 + r() * 0.02, r.r(-0.26, -0.07))
          .ry(r() * TAU)
          .rz(r.r(-0.15, 0.15))
          .box(0, 0, 0, r.r(0.05, 0.1), 0.0012, 0.006)
          .pop();
    },
    ball(b, r) {
      b.use(M.dull(), '#8a5a3a');
      b.sphere(0, 0.012, -0.15, 0.076, 0.076, 0.076, 16, 12);
      for (let i = 0; i < 22; i++) {
        b.use(M.dull(), r.pick(['#c89a60', '#a83a2c', '#c89a60', '#2f5a8a', '#d8b888', '#3a7a4a']));
        b.push()
          .t(0, 0.012, -0.15)
          .ry(r() * TAU)
          .rx(r() * TAU);
        b.tube(
          ring(20, (a) => [Math.sin(a) * 0.077, Math.cos(a) * 0.077, 0]),
          0.0022,
          3,
          false,
        );
        b.pop();
      }
    },
    fuses(b, r) {
      for (let i = 0; i < 16; i++) {
        b.push()
          .t(r.r(-0.08, 0.08), -0.052 + r() * 0.012, r.r(-0.26, -0.07))
          .ry(r() * TAU)
          .rz(PI / 2);
        b.use(M.gloss(), '#2a2622');
        b.cyl(0, -0.02, 0, 0.0075, 0.0075, 0.04, 8);
        b.use(M.chrome(), steel);
        for (const s of [1, -1]) b.cyl(0, s * 0.02 - 0.005, 0, 0.0085, 0.0085, 0.01, 8);
        b.pop();
      }
    },
    buttons(b, r) {
      for (let i = 0; i < 60; i++) {
        const R = r.r(0.006, 0.013);
        b.use(M.gloss(), r.pick(['#f0ece0', '#2a2622', '#8c2f24', '#2f4a7a', '#c89a48', '#5a7a5a']));
        b.push()
          .t(r.r(-0.095, 0.095), -0.062 + r() * 0.022, r.r(-0.28, -0.04))
          .rx(r.r(-0.4, 0.4))
          .rz(r.r(-0.4, 0.4))
          .cyl(0, 0, 0, R, R, 0.0032, 10)
          .pop();
      }
    },
    what(b) {
      /* a crank, a cork, a bell that is not a bell */
      b.push().t(0, -0.06, -0.16).ry(0.5);
      b.use(M.brass(), brass);
      b.cyl(0, 0, 0, 0.034, 0.028, 0.03, 14);
      b.lathe(
        0,
        0.03,
        0,
        [
          [0.02, 0],
          [0.026, 0.02],
          [0.012, 0.045],
          [0.012, 0.06],
          [0.02, 0.066],
          [0.001, 0.07],
        ],
        14,
      );
      b.tube(
        [
          [0.03, 0.015, 0],
          [0.07, 0.015, 0],
          [0.075, 0.045, 0],
          [0.095, 0.045, 0],
        ],
        0.0045,
        6,
      );
      b.use(M.gloss(), '#f0ece0');
      b.sphere(0.1, 0.045, 0, 0.012, 0.012, 0.012, 10, 7);
      b.use(M.wood(), '#c89a60');
      b.push()
        .t(-0.032, 0.02, 0)
        .rz(PI / 2)
        .cyl(0, 0, 0, 0.012, 0.016, 0.03, 10)
        .pop();
      b.use(M.chrome(), steel);
      for (const s of [1, -1])
        b.tube(
          [
            [0, 0.05, s * 0.012],
            [0, 0.07, s * 0.034],
            [0.01, 0.05, s * 0.048],
          ],
          0.003,
          5,
        );
      b.pop();
    },
    teeth(b, r) {
      heap(
        b,
        r,
        (q) => (
          q.use(M.paint(), '#3a5a44'),
          q.tube(
            [
              [0, 0.03, 0],
              [0, -0.01, 0.002],
              [0, -0.03, 0.014],
            ],
            0.0035,
            5,
          )
        ),
        34,
        1,
      );
    },
    candy(b, r) {
      const n = taken.candy ? 13 : 14;
      for (let i = 0; i < n; i++) {
        const col = r.pick(['#c83a2c', '#e8b030', '#3a8a4a', '#e87a90', '#f0ece0']);
        b.push()
          .t(r.r(-0.08, 0.08), -0.052 + (i > 9 ? 0.02 : 0), r.r(-0.26, -0.07))
          .ry(r() * TAU);
        b.use(M.gloss(), col);
        b.box(0, -0.007, 0, 0.026, 0.015, 0.016, { r: 0.005 });
        for (const s of [1, -1])
          b.push()
            .t(s * 0.013, 0, 0)
            .rz((-s * PI) / 2)
            .cyl(0, 0, 0, 0.002, 0.009, 0.012, 6)
            .pop();
        b.pop();
      }
    },
    bells: (b, r) => heap(b, r, THINGS[22], 15, 0.85),
    pencils(b, r) {
      for (let i = 0; i < 16; i++) {
        b.push()
          .t(r.r(-0.05, 0.05), -0.058 + (i > 10 ? 0.009 : 0), -0.16 + r.r(-0.02, 0.02))
          .ry(PI / 2 + r.r(-0.35, 0.35))
          .rz(PI / 2);
        b.use(M.gloss(), r.pick(['#d8a030', '#d8a030', '#8c2f24']));
        b.cyl(0, -0.08, 0, 0.0038, 0.0038, r.r(0.1, 0.16), 6);
        b.pop();
      }
    },
    /* the one that was stuck. What was in it is what he would have needed to open it */
    driver(b) {
      b.push()
        .t(0, -0.05, -0.16)
        .ry(0.4)
        .rz(PI / 2);
      b.use(M.gloss(), '#c8482c');
      b.lathe(
        0,
        0.02,
        0,
        [
          [0.006, 0],
          [0.013, 0.012],
          [0.0135, 0.06],
          [0.009, 0.074],
          [0.001, 0.078],
        ],
        10,
      );
      b.use(M.chrome(), steel);
      b.cyl(0, -0.085, 0, 0.0035, 0.0035, 0.107, 6);
      b.pop();
    },
  };
  const taken = { burner: false, candy: false };
  const leave = (o: THREE.Object3D | null) => o && drop(o);
  const D: HardwareObj['drawers'] = {
    at: DRAWERS.map((d) => S.at(FX + 0.06, cell(d.c, d.r)[0], cell(d.c, d.r)[1])),
    out: new Ease((k) => {
      slide.position.z = k * 0.27;
      slide.rotation.x = 0.045 * k;
      if (!k && box.visible && D.now === -2) {
        box.visible = false;
        leave(inside);
        inside = null;
      }
    }, 7),
    now: -2,
    stuck: at.stuck,
    open(i) {
      const d = i < 0 ? null : DRAWERS[i],
        [y, z] = d ? cell(d.c, d.r) : cell(STUCK.c, STUCK.r),
        f = d ? (typeof d.in === 'number' ? d.in : -1) : -1,
        name = d ? (typeof d.in === 'string' ? d.in : '') : 'driver';
      leave(inside);
      art.again('label', d ? card([d.t], {}) : card(['STUCK', '-Will fix. ’79'], { bg: '#f0e4c0', fg: '#a8281c' }));
      const lines = d ? d.card || [d.t] : ['So that’s where', 'it went.'];
      art.again('inside', card(lines, { bg: '#f4ecd4' }));
      inside = make((b) => {
        const r = rng(i * 7 + 11);
        art.pic(b, 'label', 0, -0.05, 0.0072, 0.17);
        b.push().t(0, 0.012, 0.006);
        const n = d ? (typeof d.in === 'number' ? d.in : { springs: 6, bells: 22 }[d.in]) : undefined;
        if (n !== undefined) THINGS[n](b, r);
        else (b.use(M.brass(), brass), b.sphere(0, 0, 0.01, 0.012, 0.012, 0.012, 9, 6));
        b.pop();
        if (f >= 0) heap(b, r, THINGS[f], 24, 0.72);
        else SPECIAL[name]?.(b, r);
        b.push().t(0, -0.056, -0.316).rx(-0.22);
        art.pic(b, 'inside', 0, 0.066, 0, 0.215);
        b.pop();
      });
      slide.add(inside);
      box.position.copy(S.at(FX, y, z));
      box.rotation.y = S.yaw(PI / 2);
      box.visible = true;
      D.now = i;
      D.out.go(1);
      S_.drawer(D.at[Math.max(0, i)], true);
      if (name === 'springs') boing(S.at(FX + 0.2, y - 0.02, z));
    },
    shut() {
      if (D.now === -2) return;
      S_.drawer(box.position, false);
      D.now = -2;
      D.out.go(0);
    },
    tug() {
      tugs++;
      const p = at.stuck;
      shiver = 0.5;
      snd(p, 0.7, (d, t) => {
        for (let i = 0; i < 3; i++) {
          A.osc(d, t + i * 0.09, 105 - i * 8, 0.1, 0.6, { to: 60 });
          A.nz(d, t + i * 0.09, 0.05, 0.5, { f: 620, q: 1 });
        }
        for (let i = 0; i < 26; i++)
          A.nz(d, t + 0.05 + i * 0.022 + (i % 3) * 0.006, 0.014, 0.16 * (1 - i / 30), { f: 2400 + ((i * 577) % 2600), q: 5 });
      });
      return tugs;
    },
  };
  let tugs = 0,
    shiver = 0;
  /* the springs that were in there */
  const spring = many(
    w,
    S,
    M.chrome(),
    9,
    (b) => {
      b.col('#ffffff');
      b.tube(
        Array.from({ length: 30 }, (_, i) => [Math.sin(i * 1.05) * 0.013, -0.036 + i * 0.0025, Math.cos(i * 1.05) * 0.013]),
        0.0024,
        4,
      );
    },
    'springs',
  );
  spring.setColorAt(0, new THREE.Color(steel));
  for (let i = 0; i < 9; i++) spring.setColorAt(i, new THREE.Color(steel));
  const fly = Array.from({ length: 9 }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), a: 0, s: 0 })),
    m4 = new THREE.Matrix4(),
    q4 = new THREE.Quaternion(),
    e3 = new THREE.Euler(),
    one = new THREE.Vector3(1, 1, 1);
  let flying = 0;
  const lay = () => {
    fly.forEach((f, i) => spring.setMatrixAt(i, m4.compose(f.p, q4.setFromEuler(e3.set(f.a, f.s, PI / 2)), one)));
    spring.instanceMatrix.needsUpdate = true;
  };
  lay();
  spring.visible = false;
  function boing(p: THREE.Vector3) {
    const r = rng(tk | 0);
    flying = 4;
    spring.visible = true;
    const out = S.at(1, 0, 0).sub(S.at(0, 0, 0));
    for (const f of fly) {
      f.p.copy(p);
      f.v.copy(out).multiplyScalar(r.r(0.5, 2.1));
      f.v.y = r.r(1.6, 3.4);
      f.v.z += r.r(-1.1, 1.1);
      f.s = r() * TAU;
    }
    snd(p, 0.6, (d, t) => {
      for (let i = 0; i < 7; i++) A.osc(d, t + i * 0.05, 260 + i * 60, 0.5, 0.14, { w: 'triangle', to: 900 + i * 70, vib: 260, vf: 22 });
    });
  }

  // ---- the ladder
  const lad = part(S, 0, 0, 0),
    LEN = Y0 + CH * ROWS + 0.115;
  lad.add(
    make((b) => {
      /* origin at the floor under the rail; the wall is at -x, it leans out toward +x */
      b.use(M.wood(), '#a8743c');
      const foot = 0.52;
      for (const s of [1, -1]) {
        b.push();
        b.bar(foot, 0.06, s * 0.21, 0.035, LEN + 0.02, s * 0.19, 0.021, 7);
        b.pop();
      }
      for (let i = 0; i < 8; i++) {
        const t = (i + 0.9) / 8.6;
        b.box(foot + (0.035 - foot) * t, 0.06 + (LEN - 0.04) * t - 0.012, 0, 0.1, 0.022, 0.4, { r: 0.006 });
      }
      b.use(M.dull(), '#26241f');
      for (const s of [1, -1]) {
        b.push()
          .t(foot, 0.045, s * 0.21)
          .rx(PI / 2);
        rod(b, 0, -0.014, 0, 0.045, 0.045, 0.028, 14);
        b.pop();
        b.push()
          .t(0.0, LEN, s * 0.19)
          .rz(PI / 2);
        rod(b, 0, -0.02, 0, 0.03, 0.03, 0.04, 12);
        b.pop();
        b.tube(
          [
            [0.05, LEN - 0.05, s * 0.19],
            [0.055, LEN + 0.03, s * 0.19],
            [0.0, LEN + 0.045, s * 0.19],
            [-0.03, LEN + 0.01, s * 0.19],
          ],
          0.007,
          5,
        );
      }
    }),
  );
  const lim: [number, number] = [Z0 - 0.35, Z0 - CW * COLS + 0.35],
    lp = S.at(-3.5, 0, 0),
    ladCol = w.phys.box(lp.x, lp.z, 0.5, 0.46, lp.y, lp.y + 1.9, 0, { nocam: true });
  const ladder: HardwareObj['ladder'] = {
    p: new THREE.Vector3(),
    lim,
    z: 0,
    yaw: S.yaw(-PI / 2),
    feet: () => S.at(-3.2, 0.332, ladder.z),
    put(z) {
      ladder.z = clamp(z, lim[1], lim[0]);
      lad.position.copy(S.at(-3.79, 0, ladder.z));
      lad.rotation.y = S.yaw(0);
      ladder.p.copy(S.at(-3.3, 1.1, ladder.z));
      const c = S.at(-3.5, 0, ladder.z);
      ladCol.x = c.x;
      ladCol.z = c.z;
    },
  };
  ladder.put(-8.2);

  // ---- the wall of bulbs
  const KIND = ['clear', 'frost', 'yellow', 'clear', 'red', 'blue', 'green', 'pink', 'frost'],
    COL: Record<string, [string, string, number]> = {
      clear: ['#8a8474', '#ffc878', 3.1],
      frost: ['#c8c4b8', '#ffe6bc', 2.3],
      yellow: ['#b89030', '#ffc030', 2.2],
      red: ['#7a1c14', '#ff3018', 2.4],
      blue: ['#1c3a6a', '#3a80ff', 2.4],
      green: ['#1c5a30', '#38e868', 2.0],
      pink: ['#a86a78', '#ff88a0', 2.2],
    };
  const bulbs = many(
      w,
      S,
      glow('#ffffff', 1, {}),
      54,
      (b) => {
        b.push().rx(PI / 2);
        b.lathe(
          0,
          0,
          0,
          [
            [0.014, 0],
            [0.018, 0.022],
            [0.032, 0.054],
            [0.032, 0.078],
            [0.016, 0.099],
            [0.001, 0.104],
          ],
          10,
        );
        b.pop();
      },
      'bulbs',
    ),
    look = Array.from({ length: 54 }, (_, n) => KIND[(n * 5 + Math.floor(n / 9) * 2) % 9]),
    /* two that have had enough; one of them only pretends */
    DEAD = 40,
    LATE = 13,
    heat = new Float32Array(54),
    c3 = new THREE.Color(),
    c4 = new THREE.Color(),
    sc = new THREE.Vector3();
  for (let n = 0; n < 54; n++) {
    const [x, y] = bulbAt(n % 9, Math.floor(n / 9)),
      k = [1, 1.15, 0.86, 1.3, 1, 0.94][(n * 7) % 6],
      L2 = (n * 11) % 9 === 0 ? 1.9 : 1;
    bulbs.setMatrixAt(
      n,
      m4.compose(
        S.at(x, y, BACK + 0.122),
        q4.setFromEuler(e3.set(0, S.yaw(0), 0)),
        sc.set(k * (L2 > 1 ? 0.62 : 1), k * (L2 > 1 ? 0.62 : 1), k * (L2 > 1 ? 1.35 : 1)),
      ),
    );
    bulbs.setColorAt(n, c3.set(COL[look[n]][0]).multiplyScalar(0.5));
  }
  const knife = part(S, BX + 1.78, 1.6, BACK + 0.09);
  knife.add(
    make((b) => {
      b.use(M.brass(), '#c88a48');
      for (const s of [1, -1]) b.box(s * 0.05, 0, 0, 0.012, 0.15, 0.022);
      b.use(M.dull(), '#1c1a18');
      b.box(0, 0.135, 0, 0.13, 0.018, 0.02);
      b.use(M.gloss(), '#1c1a18');
      b.push()
        .t(0, 0.145, 0)
        .rx(PI / 2)
        .lathe(
          0,
          0,
          0,
          [
            [0.01, 0],
            [0.016, 0.03],
            [0.012, 0.07],
            [0.001, 0.075],
          ],
          10,
        )
        .pop();
    }),
  );
  const lever = new Ease((k) => (knife.rotation.x = 1.5 * (1 - k)), 14);
  lever.f(0);
  let onAt = -1,
    lateAt = 0;
  const moths = new Moths(7, { size: 0.034, glow: 0.7, c: '#ffe2b0' } as any);
  moths.centres([S.at(BX - 0.4, 2.0, -10.75), S.at(BX + 0.5, 1.9, -10.7)], 4);
  moths.on = 0;
  S.room.g.add(moths.mesh);
  moths.mesh.visible = false;
  let hum: Loop | null = null;
  const wallOf: HardwareObj['bulbs'] = {
    p: at.switch,
    on: false,
    set(on) {
      if (wallOf.on === on) return;
      wallOf.on = on;
      lever.go(on ? 1 : 0);
      onAt = 0;
      lateAt = 3.4;
      S_.clunk(at.switch, 1.3);
      if (!on) snd(at.switch, 0.4, (d, t) => A.nz(d, t + 0.02, 0.05, 0.5, { k: 'white', ty: 'highpass', f: 4000 }));
      hum?.stop(0.3);
      hum = on ? A.loop('hum', { p: S.at(BX, 1.9, -11), v: 0.5 }) : null;
    },
  };
  w.disposables.push({ dispose: () => hum?.stop(0.1) });

  // ---- bell, keys, paint
  const bell: HardwareObj['bell'] = { p: at.bell, ring: () => S_.ding(at.bell, 1.12) };
  const wheel = part(S, 0, 0, 0);
  wheel.position.copy(at.wheel);
  wheel.add(
    make((b) => {
      b.push().rz(PI / 2);
      b.use(M.chrome(), '#d0ccc0');
      rod(b, 0, -0.006, 0, 0.034, 0.034, 0.012, 14);
      for (let i = 0; i < 14; i++)
        b.push()
          .ry((i / 14) * TAU)
          .box(0, -0.006, 0.034, 0.006, 0.012, 0.006)
          .pop();
      b.use(M.dull(), '#8a6a3c');
      b.cyl(0, 0.05, 0, 0.036, 0.036, 0.02, 14);
      b.pop();
    }),
  );
  const spark = many(w, S, glow('#ffb050', 3, {}), 22, (b) => b.box(0, 0, 0, 0.004, 0.004, 0.016), 'sparks'),
    sp = Array.from({ length: 22 }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), t: 0 }));
  spark.visible = false;
  let cutting = 0,
    cuts = 0,
    nextSpark = 0;
  const can = part(S, 0, 0, 0);
  can.position.copy(at.can);
  can.add(
    make((b) => {
      art.wrap(b, 'can0', 0, 0.045, 0, 0.085, 0.19, 6.2, 18);
      b.use(M.chrome(), '#b4b2a8');
      b.lathe(
        0,
        0.235,
        0,
        [
          [0.088, -0.006],
          [0.09, 0.004],
          [0.08, 0.006],
          [0.074, 0],
          [0.001, 0],
        ],
        18,
      );
      b.use(M.paint(), '#3a5868');
      b.box(0, 0.0, 0, 0.26, 0.045, 0.4, { r: 0.012 });
      b.box(0, 0.243, 0, 0.26, 0.04, 0.4, { r: 0.012 });
      b.use(M.chrome(), '#a8a49a');
      b.cyl(0, 0.28, 0, 0.014, 0.014, 0.12, 10);
      b.bar(-0.07, 0.4, 0, 0.07, 0.4, 0, 0.009, 6);
      b.use(M.gloss(), '#1c1a18');
      for (const s of [1, -1]) b.sphere(s * 0.075, 0.4, 0, 0.016, 0.016, 0.016, 9, 7);
    }),
  );
  const canAt = can.position.clone();
  let shaking = 0;
  /* a row of cans on the top shelf that does not like it */
  const row = part(S, 3.98, 2.165, -6.3);
  row.add(
    make((b) => {
      for (let i = 0; i < 4; i++) {
        art.wrap(b, 'can' + (i % 4), 0, 0, i * 0.205, 0.085, 0.18, 6.2, 12);
        b.use(M.chrome(), '#b4b2a8');
        b.lathe(
          0,
          0.18,
          i * 0.205,
          [
            [0.088, -0.006],
            [0.09, 0.004],
            [0.08, 0.006],
            [0.001, 0],
          ],
          12,
        );
      }
    }),
  );
  const rowAt = row.position.clone();

  // ---- Friday
  const big = part(S, 0, 0, 0);
  big.position.copy(at.big);
  const skin = mat(null, { rough: 0.55, key: 'apumpkin' }),
    blob =
      (k: number) =>
      (u: number, q: number): [number, number, number] => {
        const a = u * TAU,
          t = q * PI - PI / 2,
          rib = 1 - 0.07 * Math.pow(Math.abs(Math.sin(a * 6)), 0.6);
        return [
          Math.sin(a) * Math.cos(t) * 0.4 * rib * k,
          (0.31 + Math.sin(t) * 0.32 * (1 - 0.1 * Math.pow(Math.abs(Math.sin(t)), 6))) * k,
          Math.cos(a) * Math.cos(t) * 0.46 * rib * k,
        ];
      };
  big.add(
    make((b) => {
      b.use(skin, '#e8741c');
      b.surf(36, 12, blob(1), { closed: true, shade: (u, q) => 0.7 + 0.3 * (1 - Math.pow(Math.abs(Math.sin(u * TAU * 6)), 0.5)) + 0.1 * q });
      b.col('#7a8a54');
      b.push().t(0, 0.58, 0).rz(0.3).cyl(0, 0, 0, 0.05, 0.03, 0.09, 8).pop();
      b.push().t(-0.34, 0.34, 0.22).ry(-1.0).rx(-0.16);
      art.pic(b, 'under', 0, 0, 0.012, 0.22);
      b.pop();
    }),
  );
  /* the blanket, down and with one side folded back over the top */
  const wool = mat(null, {
    rough: 1,
    key: 'ablanket',
    side: THREE.DoubleSide,
    map: again(
      paint('ablanket', 128, 128, (g, w2, h) => {
        g.fillStyle = '#a42e26';
        g.fillRect(0, 0, w2, h);
        for (const [p, q, c] of [
          [0, 0.34, 'rgba(24,14,14,.5)'],
          [0.5, 0.05, 'rgba(232,216,170,.5)'],
          [0.68, 0.16, 'rgba(24,14,14,.34)'],
        ] as [number, number, string][]) {
          g.fillStyle = c;
          g.fillRect(w2 * p, 0, w2 * q, h);
          g.fillRect(0, h * p, w2, h * q);
        }
        const r2 = rng(9);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = r2() < 0.5 ? 'rgba(255,220,190,.07)' : 'rgba(20,6,6,.09)';
          g.fillRect(r2() * w2, r2() * h, 1.5, 5);
        }
      }),
    ),
  } as any);
  const cloth = (lift: boolean) =>
    make((b) => {
      b.use(wool, '#ffffff');
      b.surf(
        48,
        15,
        (u, q) => {
          const a = u * TAU,
            /* it lies on top, then hangs in folds */
            fold = q > 0.45 ? (q - 0.45) / 0.55 : 0,
            k = 1.06 + 0.055 * fold * Math.sin(a * 11) + 0.03 * fold * Math.sin(a * 5 + 1),
            t = Math.min(1, q / 0.6);
          let r = Math.sin(t * PI * 0.5) * k,
            y = q > 0.6 ? 0.3 - ((q - 0.6) / 0.4) * (0.42 + 0.03 * Math.sin(a * 4)) : 0.31 + 0.36 * Math.cos(t * PI * 0.5);
          let x = Math.sin(a) * (0.44 * r + fold * 0.03),
            z = Math.cos(a) * (0.5 * r + fold * 0.03);
          if (lift) {
            const near = Math.max(0, 1 - Math.abs(((a - 5.25 + PI * 3) % TAU) - PI) / 1.25),
              g = Math.min(1, near * 2.2),
              e = g * g * (3 - 2 * g),
              s2 = Math.max(0, (q - 0.3) / 0.7);
            if (s2 > 0) {
              /* out to the shoulder of the pumpkin, then back over the top */
              r = 0.62 + 0.1 * Math.sin(Math.min(1, s2 * 2.5) * PI) - s2 * 0.95;
              const y2 = 0.62 - 0.1 * Math.abs(r) + 0.05 * Math.sin(Math.min(1, s2 * 1.4) * PI) + 0.045 * s2 + 0.012 * Math.sin(a * 9 + s2 * 5);
              x += (Math.sin(a) * 0.44 * r - x) * e;
              z += (Math.cos(a) * 0.5 * r - z) * e;
              y += (y2 - y) * e;
            }
          }
          return [x, y, z];
        },
        { closed: true, us: 9, vs: 3, shade: (_, q) => 1.05 - 0.3 * q },
      );
    });
  const down = cloth(false),
    turned = cloth(true);
  turned.visible = false;
  big.add(down, turned);
  const sign = make((b) => {
    b.push()
      .t(-0.505, 0.23, 0.02)
      .ry(-PI / 2)
      .rx(-0.04);
    b.use(M.dull(), '#d8ccb0');
    b.box(0, -0.07, -0.004, 0.27, 0.14, 0.004);
    art.pic(b, 'keep', 0, 0, 0, 0.26);
    b.pop();
  });
  big.add(sign);
  const friday: HardwareObj['pumpkin'] = {
    p: at.big.clone().add(new THREE.Vector3(0, 0.5, 0)),
    lift(up) {
      turned.visible = up;
      down.visible = !up;
      sign.visible = !up;
      snd(friday.p, 0.5, (d, t) => A.nz(d, t, 0.5, 0.4, { k: 'pink', f: 700, to: up ? 1200 : 420, q: 0.7, a: 0.1 }));
    },
    show(on) {
      big.visible = on;
    },
    size: (k) => big.scale.setScalar(k),
  };

  // ---- the other four hundred
  const orange = ['#e8781c', '#d8640f', '#f08a28', '#c8580c', '#e88830'],
    P: [number, number, number, number, number][] = [],
    rp = rng(400);
  {
    /* on the bales, in front of the bales, and wherever somebody put one down */
    const put = (x: number, y: number, z: number, k = 1) => P.push([x, y, z, k * rp.r(0.86, 1.1), rp() * TAU]);
    for (let i = 0; i < 8; i++) put(-0.62 + i * 0.29, 0.372, -0.8 + (i % 2) * 0.04, 0.95);
    for (let i = 0; i < 4; i++) put(0.05 + i * 0.27, 0.71, -0.5, 1);
    for (let i = 0; i < 9; i++) put(-0.72 + i * 0.29, 0.012, -1.06 - (i % 2) * 0.07, 1);
    for (let i = 0; i < 6; i++) put(-0.45 + i * 0.32, 0.012, -1.4 - (i % 3) * 0.05, 1.12);
    for (const [x, y, z, k] of [
      [-4.05, 2.565, -4.2, 0.9],
      [-4.05, 2.565, -4.52, 0.8],
      [-4.05, 2.565, -7.8, 1],
      [1.38, 2.72, -4.62, 0.8],
      [1.45, 2.72, -5.5, 0.85],
      [2.36, 1.0, -8.56, 0.72],
      [-2.95, 0.012, -0.98, 0.7],
      [0.92, 0.012, -7.25, 1.2],
      [0.6, 0.012, -7.42, 0.9],
      [-1.1, 0.012, -7.2, 1.1],
      [-1.45, 0.012, -7.28, 0.9],
      [3.9, 0.012, -2.72, 1.1],
      [3.92, 0.012, -2.35, 0.9],
      [3.6, 0.012, -2.62, 0.8],
      [-2.5, 0.815, -10.98, 0.7],
      [1.9, 0.895, -11.0, 0.62],
      [3.75, 0.012, -10.7, 1.2],
      [3.45, 0.012, -10.5, 1],
      [2.75, 0.012, -10.8, 1.1],
      [4.0, 0.012, -9.6, 1.2],
      [3.98, 0.012, -9.95, 0.95],
      [-0.1, 0.012, -2.2, 0.9],
    ])
      put(x, y, z, k);
  }
  const lots = (n: number, mat2: THREE.Material, at2: [number, number, number, number, number][], parent: THREE.Object3D, name: string) => {
    const m = many(w, S, mat2, n, (b) => pumpkin(b), name);
    parent.add(m);
    at2.forEach(([x, y, z, k, a], i) => {
      m.setMatrixAt(i, m4.compose(S.at(x, y, z), q4.setFromEuler(e3.set(0, a, 0)), sc.setScalar(k)));
      m.setColorAt(i, c3.set(orange[i % 5]));
    });
    return m;
  };
  const insideP = lots(P.length, skin, P, S.room.g, 'pumpkins'),
    OUT: [number, number, number, number, number][] = [];
  /* outside: a row under the window, and on both sides of the door */
  for (let i = 0; i < 8; i++) OUT.push([-0.95 + i * 0.36, 0, 0.3 + (i % 2) * 0.06, rp.r(0.95, 1.25), rp() * TAU]);
  for (let i = 0; i < 6; i++) OUT.push([-0.75 + i * 0.37, 0, 0.62 + (i % 2) * 0.08, rp.r(0.8, 1.05), rp() * TAU]);
  for (const [x, z, k] of [
    [3.95, 0.34, 1.3],
    [4.2, 0.62, 0.95],
    [3.86, 0.7, 0.8],
    [0.2, 0.92, 0.9],
    [-4.1, 0.34, 1.2],
    [-3.8, 0.42, 0.9],
  ])
    OUT.push([x, 0, z, k, rp() * TAU]);
  const outsideP = lots(OUT.length, skin, OUT, w.scene, 'pumpkins outside');
  outsideP.castShadow = true;
  outsideP.frustumCulled = true;
  outsideP.computeBoundingSphere();
  const pumpkins: HardwareObj['pumpkins'] = {
    inside: insideP,
    outside: outsideP,
    show(n) {
      insideP.count = Math.min(P.length, Math.round(n * 0.72));
      outsideP.count = Math.min(OUT.length, Math.round(n * 0.28));
    },
    one: () => {
      const o = make((b) => (b.use(skin, '#e8781c'), pumpkin(b)));
      o.traverse((m: any) => m.isMesh && ((m.material = m.material.clone()), m.material.color.set('#e8781c')));
      return o;
    },
  };

  // ---- things to take away
  const bulb = (b: Builder) => {
    b.use(M.brass(), brass);
    b.cyl(0, 0, 0, 0.0125, 0.0135, 0.026, 12);
    b.use(M.glass(), '#f4f0e0');
    b.lathe(
      0,
      0.024,
      0,
      [
        [0.013, 0],
        [0.016, 0.016],
        [0.028, 0.042],
        [0.0315, 0.062],
        [0.026, 0.084],
        [0.013, 0.094],
        [0.001, 0.0965],
      ],
      16,
    );
    b.use(M.dull(), '#2a221c');
    b.tube(
      [
        [-0.009, 0.03, 0],
        [-0.012, 0.068, 0],
        [-0.005, 0.074, 0],
        [0.005, 0.068, 0],
        [0.012, 0.074, 0],
        [0.009, 0.03, 0],
      ],
      0.0009,
      3,
    );
  };
  /* four of them in cotton wool. One mesh for what is left */
  const four = part(S, 0, 0, 0);
  four.position.copy(at.clear);
  let left = 4,
    lying: THREE.Object3D | null = null;
  const refill = () => {
    if (lying) drop(lying);
    four.add(
      (lying = make((b) => {
        b.use(M.dull(), '#f0ece0');
        b.box(0, -0.052, 0.1, 0.28, 0.02, 0.2, { r: 0.008 });
        for (let i = 0; i < left; i++)
          (b
            .push()
            .t((i - 1.5) * 0.07, -0.04, 0.1)
            .rx(0.25),
            bulb(b),
            b.pop());
      })),
    );
  };
  refill();
  const roll = part(S, 0, 0, 0);
  roll.position.copy(at.wire);
  roll.add(make((b) => reel(b, 0, 0, 0, 0.26, '#c87a48')));
  const hold = (o: THREE.Object3D) => {
    o.removeFromParent();
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.visible = true;
    return o;
  };
  const move = part(S, 0, 0, 0);
  move.position.copy(at.piece);
  move.add(
    make(
      (b) => (
        b.use(M.gloss(), '#c83a2c'),
        b.lathe(
          0,
          0,
          0,
          [
            [0.0185, 0],
            [0.0195, 0.002],
            [0.0195, 0.007],
            [0.017, 0.009],
            [0.001, 0.0075],
          ],
          14,
        )
      ),
    ),
  );

  const reg = till(w, S, 1.62, TOP + 0.002, CZ - 0.245, { bell: false, W: 0.44, D: 0.34, H: 0.115, col: '#5c3a20' });
  const cat = herring(w, S, -1.36, TOP + 0.146, CZ + 0.02, 0.12);

  let tk = 0,
    fire: Loop | null = null;
  whileIn(w, S, () => {
    if (lit) fire = A.loop('fire', { p: S.at(-3.5, 0.5, -1.3), v: 0.45, ref: 1.3 } as any);
    return () => {
      fire?.stop(0.3);
      fire = null;
    };
  });
  const bulbLight = lamps.bulbs;
  alive(w, S, (dt, t) => {
    tk = t * 10;
    D.out.tick(dt);
    lever.tick(dt);
    /* the whole wall answers when somebody pulls at the wrong one */
    if (shiver > 0) shiver = Math.max(0, shiver - dt);
    if (flying > 0) {
      flying -= dt;
      const y0 = S.at(0, 0.026, 0).y;
      for (const f of fly) {
        f.v.y -= 9.8 * dt;
        f.p.addScaledVector(f.v, dt);
        f.a += f.v.length() * dt * 6;
        if (f.p.y < y0) {
          f.p.y = y0;
          if (f.v.y < -0.6 && flying > 0.5) S_.tick(f.p, 1.6, 0.12);
          f.v.y *= -0.52;
          f.v.x *= 0.62;
          f.v.z *= 0.62;
        }
      }
      lay();
    }
    /* bulbs, from the switch outward, each with a will of its own */
    if (onAt >= 0) {
      onAt += dt;
      let sum = 0,
        busy = false;
      for (let n = 0; n < 54; n++) {
        const i = n % 9,
          j = Math.floor(n / 9),
          at2 = n === LATE ? lateAt : 0.12 + (8 - i) * 0.055 + (5 - j) * 0.03 + ((n * 37) % 11) * 0.012,
          to = wallOf.on && n !== DEAD && onAt > at2 ? 1 : 0;
        const was = heat[n];
        heat[n] = damp(heat[n], to, to ? 11 : 6, dt);
        if (Math.abs(heat[n] - to) > 0.004) busy = true;
        else heat[n] = to;
        if (was !== heat[n] || busy) {
          const [a, b2, k] = COL[look[n]];
          let h = heat[n];
          if (n === LATE && to && onAt < lateAt + 0.7) h *= Math.sin(onAt * 70) > 0 ? 1 : 0.2;
          c3.set(a).multiplyScalar(0.5);
          c4.set(b2).multiplyScalar(k);
          bulbs.setColorAt(n, c3.lerp(c4, h));
        }
        sum += heat[n];
      }
      bulbs.instanceColor!.needsUpdate = true;
      bulbLight.i = 0.62 * sum;
      if (!busy && onAt > lateAt + 1) onAt = -1;
    }
    moths.on = damp(moths.on, wallOf.on ? 1 : 0, wallOf.on ? 0.35 : 2.5, dt);
    moths.mesh.visible = moths.on > 0.02;
    moths.m.uniforms.uOn.value = moths.on;
    /* a key */
    if (cutting > 0) {
      cutting -= dt;
      wheel.rotation.x += dt * 60;
      nextSpark -= dt;
      const biting = Math.sin(t * 21) > -0.2;
      if (biting && nextSpark <= 0) {
        nextSpark = 0.018;
        const s = sp.reduce((a, b) => (a.t < b.t ? a : b));
        s.p.copy(at.wheel).add(new THREE.Vector3(0, -0.026, 0.02));
        s.v.set((Math.random() - 0.5) * 0.7, Math.random() * 0.8 + 0.2, 0.8 + Math.random() * 1.1);
        s.t = 0.4;
      }
    }
    spark.visible = cutting > -0.5;
    if (spark.visible) {
      if (cutting <= 0) cutting -= dt;
      sp.forEach((s, i) => {
        s.t -= dt;
        s.v.y -= 6 * dt;
        s.p.addScaledVector(s.v, dt);
        spark.setMatrixAt(
          i,
          m4.compose(s.p, q4.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c5.copy(s.v).normalize()), sc.setScalar(s.t > 0 ? s.t * 2.5 : 0)),
        );
      });
      spark.instanceMatrix.needsUpdate = true;
    }
    /* four seconds that empty the shop */
    shaking = Math.max(0, shaking - dt);
    const q = clamp(shaking * 2) * clamp((4.2 - shaking) * 2),
      wob = Math.sin(t * 88);
    can.position.set(canAt.x + 0.014 * wob * q, canAt.y + 0.012 * Math.sin(t * 101) * q, canAt.z + 0.03 * Math.sin(t * 88 + 1) * q);
    can.rotation.z = 0.05 * wob * q;
    row.position.set(rowAt.x - 0.006 * Math.abs(wob) * q, rowAt.y + 0.006 * Math.abs(Math.sin(t * 60)) * q, rowAt.z);
    row.rotation.x = 0.012 * Math.sin(t * 77) * q;
    if (q > 0.1) E.shake = Math.max(E.shake, 0.06 * q);
  });
  const c5 = new THREE.Vector3();

  const o = S.obj as HardwareObj & Record<string, any>;
  Object.assign(o, {
    drawers: D,
    ladder,
    bulbs: wallOf,
    bell,
    keys: {
      p: at.keys,
      cut() {
        cutting = 1.9;
        snd(at.keys, 0.4, (d, t) => {
          A.osc(d, t, 118, 2.0, 0.3, { w: 'sawtooth', a: 0.2, hold: true });
          A.nz(d, t + 0.1, 1.8, 0.16, { k: 'white', f: 3100, q: 3, a: 0.1, hold: true });
          for (let i = 0; i < 7; i++) A.nz(d, t + 0.25 + i * 0.22, 0.16, 0.5, { f: 4200 + i * 160, q: 4, a: 0.02 });
        });
        return ++cuts;
      },
    },
    shaker: {
      p: at.shaker,
      run(sec: number) {
        shaking = sec;
        snd(at.shaker, 0.8, (d, t) => {
          for (let i = 0; i < sec * 14; i++) {
            const k = Math.min(1, i / 8) * Math.min(1, (sec * 14 - i) / 8);
            A.osc(d, t + i / 14, 74, 0.05, 0.5 * k, { to: 46 });
            A.nz(d, t + i / 14 + 0.018, 0.03, 0.34 * k, { f: 900 + (i % 3) * 420, q: 1.4 });
            if (i % 2) A.nz(d, t + i / 14 + 0.03, 0.02, 0.14 * k, { f: 3600 + (i % 5) * 300, q: 6 });
          }
        });
      },
    },
    cat,
    pumpkin: friday,
    pumpkins,
    clear: {
      p: at.clear,
      take() {
        left = Math.max(0, left - 1);
        refill();
        return make(bulb);
      },
    },
    wire: { p: at.wire, o: roll, take: () => (S_.clunk(at.wire, 1.4), hold(roll)) },
    burner: {
      get p() {
        return D.at[DRAWERS.findIndex((d) => d.in === 'burner')];
      },
      take() {
        taken.burner = true;
        return make(burner);
      },
    },
    tin: at.tin,
    chips: at.chips,
    pail: at.pail,
    stove: { p: S.at(-3.3, 0.6, -1.15), board: at.board, piece: move, home: at.piece },
    till: reg,
    lamps,
    seats,
    taken,
    posters: { window: { p: S.at(1.9, 1.72, 0.03), yaw: S.yaw(0) }, inside: { p: S.at(3.0, 1.62, -0.3), yaw: S.yaw(PI) } },
    points: at,
    chalk: (who: string, sec: number) => art.again('record', record(who, sec, 1986)),
    shots: {
      counter: [S.at(-0.75, 1.62, -6.75), S.at(0.3, 1.32, -9.4)],
      arvo: [S.at(0.0, 1.55, -8.1), S.at(0.35, 1.55, -9.55)],
      drawers: [S.at(-2.2, 1.6, -3.0), S.at(-3.9, 1.3, -6.2)],
      pumpkin: [S.at(1.0, 1.5, -3.3), S.at(2.5, 0.65, -4.95)],
      bulbs: [S.at(0.35, 1.6, -8.0), S.at(BX, 1.95, -11.2)],
      stove: [S.at(-1.2, 1.35, -2.4), S.at(-2.7, 0.7, -1.3)],
      room: [S.at(3.4, 2.1, -0.7), S.at(-0.6, 0.9, -6.4)],
    },
    dress(d: Day3) {
      const D = today(w, d);
      art.again('days', daysLeft(D));
      art.again('cal', cal(D));
      art.again('pump', pumpkinCard(d));
      art.again('slate', slate(d));
      cat.show(d === 'mon');
      friday.show(d !== 'sat');
      /* four pounds since Monday */
      friday.size(d === 'wed' ? 1.045 : 1);
      pumpkins.show(d === 'mon' ? 80 : d === 'wed' ? 58 : 30);
    },
  } satisfies Partial<HardwareObj> & Record<string, any>);
  o.dress(dressed(w.obj.day));
  if (v === 'fest' || v === 'late' || v === 'final') friday.show(false);
  /* the number hangs on two nails and is changed every morning before the lights */
  {
    const n = part(S, -1.72, 1.49, -2.968);
    n.add(make((b) => art.pic(b, 'days', 0, 0, 0, 0.31)));
    const rc = part(S, -3.868, Y0 + CH * ROWS + 0.04, Z0 - 0.55, PI / 2);
    rc.add(make((b) => art.pic(b, 'record', 0, 0, 0, 0.4)));
  }
  photograph(w, S);
  return S;
}

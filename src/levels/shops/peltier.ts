// Peltier & Son: ninety-four clocks. All of them right but one, which has a card on it; and one that has stopped, on the top shelf,
// where Armand is not allowed to climb any more. Two benches, one of them ready for somebody.
// Every hand and every pendulum in here really runs. How to use it: docs/handbook/shops-a.md. What people can do: a/peltier-life.ts
import * as THREE from 'three';
import type { LightDef, World } from '../../core/world';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { clamp, lerp } from '../../core/util';
import { flag, setFlag } from '../../play/state';
import { shell, type Lot, type Shop, type When } from './shell';
import {
  alive,
  bed,
  Builder,
  dressed,
  Ease,
  glow,
  lights,
  lum,
  M,
  many,
  mat,
  meshOf,
  paint,
  part,
  PI,
  rng,
  rod,
  S_,
  shade,
  snd,
  TAU,
  till,
  today,
  whileIn,
  type Day3,
  type Seat,
  type Till,
} from './a/parts';
import { goldLeaf, inWindow, peltierArt } from './a/peltier-art';
import { photograph } from './a/photo';
import { chime, slow, think, type Bell } from './a/ticking';
import { herring, type Cat } from './a/cat';
export { climb, peltierLife, theTime } from './a/peltier-life';

/** when they strike next. The clock on the town hall is four minutes slow, so in here it is always a little later */
const NEXT: Record<When, number> = { day: 16, dusk: 18, night: 21.5, fest: 19, late: 24, final: 1.5 };
export interface PeltierObj {
  /** how many there are. It has to be ninety-four */
  count: number;
  /** the time in the shop, in seconds since midnight; `set(h, m, s)` puts them all right */
  time: number;
  set(h: number, m: number, s?: number): void;
  /** strike now, as on the hour (or once, on the half). Tells you how many seconds it takes until the last one has had its say */
  strike(n: number, half?: boolean): number;
  /** every hand in the shop goes back an hour; the one in the corner lets them */
  back(sec?: number): void;
  /** seconds since they all last ticked together: that happens once in twelve seconds */
  beat(): number;
  /** the clock in the corner, an hour slow, and its card */
  wrong: { p: THREE.Vector3; card: THREE.Vector3; off: number };
  /** the clock on the top shelf that has stopped, and the ladder. `at(k)` is where somebody stands on it, 0 the floor, 1 the top */
  top: { p: THREE.Vector3; foot: THREE.Vector3; yaw: number; at(k: number): THREE.Vector3; running: boolean; push(): void; run(on: boolean): void };
  /** fourteen cuckoos. `call(i)` brings one out, `gossip(i)` makes the neighbors answer */
  cuckoos: { at: THREE.Vector3[]; call(i: number): void; gossip(i: number): void };
  owl: { p: THREE.Vector3; look: number };
  /** the works of the old depot clock, in the middle of the floor */
  works: THREE.Vector3;
  /** the drawer of watches nobody came back for */
  drawer: { p: THREE.Vector3; out: Ease; beep(): void };
  glass: THREE.Vector3;
  letter: { p: THREE.Vector3; show(on: boolean): void };
  /** Saturday, if somebody made him open it: the photograph that was inside */
  lot: { p: THREE.Vector3; show(on: boolean): void };
  /** the four watches that don't agree, laid out on Saturday. `take()` hands them over */
  four: { p: THREE.Vector3; show(on: boolean): void; take(): THREE.Object3D };
  /** the time of the whole town comes out of this telephone: it rings, he looks up, says it, and taps a glass with a teaspoon (`ting`) */
  phone: { p: THREE.Vector3; ringing: boolean; up(on: boolean): void; ring(on: boolean): void; ting(): void };
  ledger: THREE.Vector3;
  list: { p: THREE.Vector3; show(on: boolean): void };
  apron: { p: THREE.Vector3; show(on: boolean): void };
  /** the empty stool, and what waits on the shelf over it */
  stool: THREE.Vector3;
  forluc: THREE.Vector3;
  photo: THREE.Vector3;
  dont: THREE.Vector3;
  /** Sunday, or the week after: the lamp is on, the apron is gone from its hook, there is work on the second bench */
  home(on: boolean): void;
  cat: Cat;
  till: Till;
  lamps: { front: LightDef; back: LightDef; long: LightDef; bench: LightDef; luc: LightDef; show: LightDef; window: LightDef };
  posters: { window: { p: THREE.Vector3; yaw: number }; inside: { p: THREE.Vector3; yaw: number } };
  seats: Seat[];
  shots: Record<string, [THREE.Vector3, THREE.Vector3]>;
  dress(d: Day3): void;
}
interface Face {
  /** the middle of the dial; one unit is its radius */
  m: THREE.Matrix4;
  off: number;
  sec: boolean;
  ink: string;
  dir: number;
}
interface Swing {
  m: THREE.Matrix4;
  /** how often it goes across in twelve seconds */
  n: number;
  amp: number;
  on: number;
}
interface Voice {
  p: THREE.Vector3;
  kind: Bell;
  r: number;
  v: number;
  off: number;
  gap: number;
  /** strikes the half hour too */
  half: boolean;
  bird?: number;
}
const WALNUT = '#8a5836',
  OAK = '#b07a42',
  RED = '#7c4028',
  EBONY = '#3c2a20',
  GOLD = '#d8a850',
  GREEN = '#2c4034',
  TOP = 1.0,
  CZ = -5.39,
  BACK = -9.35,
  SHELF = 2.4,
  LX = 1.6;

/** gold letters on the glass */
const leaf = () =>
  mat(null, { map: paint('pgold', 512, 84, goldLeaf), rough: 0.35, metal: 0.3, alphaTest: 0.3, side: THREE.DoubleSide, key: 'pgold' });

export function peltier(w: World, l: Lot, v: When) {
  const lit = v !== 'final',
    dark = v !== 'day' && v !== 'dusk',
    art = peltierArt(),
    G = () => glow('#fff', 1, { vc: true }),
    L = { front: G(), back: G(), long: G(), bench: G(), luc: G(), show: G() },
    lamps = {} as PeltierObj['lamps'],
    at = {} as Record<string, THREE.Vector3>,
    faces: Face[] = [],
    swings: Swing[] = [],
    voices: Voice[] = [],
    birds: { m: THREE.Matrix4; k: number; t: number; p: THREE.Vector3; r: number }[] = [],
    seats: Seat[] = [],
    R = rng(94),
    T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  let stopped = -1,
    stoppedSwing = -1,
    corner = -1,
    twin = -1,
    depot: THREE.Matrix4 | null = null;

  const S = shell(
    w,
    l,
    {
      id: 'peltier',
      name: 'Peltier & Son',
      sub: 'watches. clocks. repairs',
      w: 8,
      d: 9.6,
      h: 3.28,
      door: 2.5,
      bg: '#26382e',
      fg: '#e8c470',
      brick: '#d8b090',
      open: lit,
      lit,
      dark,
      /* a small dry room with nothing in it. The ticking is worked out in a/ticking.ts and keeps time with the pendulums;
         the sound system's place `clocks` (also under the name `peltier`) would be forty more, and strikes and cuckoos whenever it likes */
      amb: 'booth',
      surf: 'wood',
      exposure: 1.1,
      floor: mat('parquet'),
      floorCol: '#d8ae80',
      wallIn: mat('stripes'),
      wallCol: '#a8a27c',
      ceilCol: '#e4dcc4',
      card: '#c89a54',
    },
    (b, S) => {
      b.cast = false;

      // ---------- what every clock is made of
      /** hands on a dial. The frame of the builder looks at you */
      const reg = (x: number, y: number, z: number, r: number, o: { ink?: string; sec?: boolean; off?: number; back?: boolean } = {}) =>
        faces.push({
          m: b.M.clone()
            .multiply(T(x, y, z))
            .scale(new THREE.Vector3(r, r, r)),
          off: o.off ?? R.r(-9, 9),
          sec: !!o.sec,
          ink: o.ink || '#17120e',
          dir: o.back ? -1 : 1,
        }) - 1;
      const dial = (n: string, x: number, y: number, z: number, r: number, o: Parameters<typeof reg>[4] & { seg?: number } = {}) => {
        const u = art.cells[n].u,
          s = o.seg ?? (r > 0.1 ? 22 : 14),
          U = (k: number) => (u[0] + u[2]) / 2 + ((u[2] - u[0]) / 2) * k * 0.98,
          Q = (k: number) => (u[1] + u[3]) / 2 + ((u[3] - u[1]) / 2) * k * 0.98;
        b.use(art.mat);
        const m = b.v(x, y, z, 0, 0, 1, U(0), Q(0));
        let p = -1;
        for (let i = 0; i <= s; i++) {
          const a = (i / s) * TAU,
            j = b.v(x - Math.sin(a) * r, y + Math.cos(a) * r, z, 0, 0, 1, U(-Math.sin(a)), Q(Math.cos(a)));
          if (p >= 0) b.tri(m, p, j);
          p = j;
        }
        return reg(x, y, z + 0.004, r * 0.94, o);
      };
      const swing = (x: number, y: number, z: number, len: number, n: number, amp: number) =>
        swings.push({
          m: b.M.clone()
            .multiply(T(x, y, z))
            .scale(new THREE.Vector3(len, len, len)),
          n,
          amp,
          on: 1,
        }) - 1;
      const voice = (kind: Voice['kind'], r: number, vol: number, o: Partial<Voice> = {}) =>
        voices.push({
          p: b.world(0, 0.2, 0.1),
          kind,
          r,
          v: vol,
          off: o.off ?? 0.6 + R() * R() * 3.4,
          gap: (kind === 'gong' ? 1.75 : kind === 'cuckoo' ? 1.28 : kind === 'ting' ? 0.95 : 1.42) * R.r(0.93, 1.08),
          half: kind !== 'gong',
          ...o,
        });
      /** something round that lies on its back until you hang it up */
      const drum = (x: number, y: number, z: number, r: number, d: number, seg = 18) => {
        b.push()
          .t(x, y, z)
          .rx(PI / 2);
        /* what is thick enough to be a case has a back, too */
        d > 0.012 ? rod(b, 0, 0, 0, r, r, d, seg) : b.cyl(0, 0, 0, r, r, d, seg);
        b.pop();
      };
      const rim = (x: number, y: number, z: number, r: number, t: number, d: number, seg = 22) =>
        b
          .push()
          .t(x, y, z)
          .rx(PI / 2)
          .lathe(
            0,
            0,
            0,
            [
              [r + t, 0],
              [r + t, d * 0.6],
              [r + t * 0.55, d],
              [r, d * 0.72],
              [r, d * 0.45],
            ],
            seg,
          )
          .pop();
      /* dark glass: it shines, and leaves what is behind it alone */
      const glassy = (x: number, y: number, z: number, W: number, h: number, c = '#34322c') => (b.use(M.glass(), c), b.pic(x, y, z, W, h));

      // ---------- the kinds
      /** a house on a wall, a door under the roof, two fir cones that want to go down */
      const cuckoo = (i: number) => {
        const s = R.r(0.94, 1.22),
          c = [WALNUT, EBONY, RED, OAK][i % 4],
          big = i % 3 === 0;
        b.push().s(s);
        b.use(M.wood(), c);
        b.box(0, -0.1, 0.055, 0.17, 0.2, 0.11);
        b.prism(
          [
            [-0.085, 0.1],
            [0.085, 0.1],
            [0, 0.18],
          ],
          0,
          0.11,
        );
        b.col(i % 4 === 3 ? RED : EBONY);
        for (const q of [1, -1]) {
          b.push()
            .t(q * 0.058, 0.143, 0.07)
            .rz(-q * 0.755);
          b.box(0, 0, 0, 0.165, 0.013, 0.17);
          b.pop();
        }
        /* leaves, and a bird on the roof that never comes in */
        b.col(i % 2 ? c : '#5a6a34');
        const leaf = (x: number, y: number, a: number, k = 1) => {
          b.push().t(x, y, 0.112).rz(a);
          b.prism(
            [
              [0, -0.008 * k],
              [0.03 * k, -0.022 * k],
              [0.07 * k, 0],
              [0.03 * k, 0.022 * k],
              [0, 0.008 * k],
            ],
            0,
            0.012,
          );
          b.pop();
        };
        for (const q of [0, 1]) {
          const f = q ? (a: number) => PI - a : (a: number) => a;
          leaf(q ? -0.06 : 0.06, -0.09, f(-0.5));
          leaf(q ? -0.075 : 0.075, 0.0, f(0.5), 0.9);
          if (big) leaf(q ? -0.03 : 0.03, 0.19, f(0.6), 1.1);
        }
        leaf(0, -0.1, -PI / 2, 0.8);
        if (big) {
          b.col(c);
          b.sphere(0, 0.215, 0.09, 0.022, 0.026, 0.036, 8, 6);
          b.sphere(0, 0.245, 0.115, 0.014, 0.014, 0.016, 7, 5);
        }
        b.use(M.dull(), '#0e0805');
        b.box(0, 0.062, 0.1105, 0.042, 0.046, 0.002);
        dial('wood', 0, -0.012, 0.1135, 0.056, { ink: '#f0e6cc', seg: 14 });
        /* chains */
        b.use(M.brass(), '#a88444');
        const h1 = R.r(0.16, 0.42),
          h2 = R.r(0.16, 0.42);
        b.box(-0.036, -0.1 - h1, 0.05, 0.0035, h1, 0.0035);
        b.box(0.036, -0.1 - h2, 0.05, 0.0035, h2, 0.0035);
        b.use(M.wood(), '#5a3a22');
        for (const [x, h] of [
          [-0.036, h1],
          [0.036, h2],
        ])
          b.lathe(
            x,
            -0.18 - h,
            0.05,
            [
              [0.002, 0],
              [0.014, 0.012],
              [0.019, 0.034],
              [0.012, 0.066],
              [0.003, 0.082],
            ],
            7,
          );
        swing(0, -0.08, 0.03, 0.17, [23, 25, 26, 22, 27, 21, 24][i % 7], 0.24);
        birds.push({ m: b.M.clone().multiply(T(0, 0.085, 0.07)), k: 0, t: 0, p: b.world(0, 0.08, 0.15), r: R.r(0.84, 1.2) });
        voice('cuckoo', birds[i].r, 0.34, { bird: i, off: 0.2 + R() * 4.6 });
        b.pop();
      };
      /** the kind that hangs in a parlor: a dial, and a long door with the pendulum behind it */
      const parlor = (i: number) => {
        const c = [WALNUT, RED, OAK][i % 3],
          h = 0.62;
        b.use(M.wood(), c);
        b.box(0, -h / 2, 0.05, 0.25, h, 0.1);
        b.box(0, h / 2, 0.055, 0.3, 0.03, 0.13, { r: 0.008 });
        b.box(0, -h / 2 - 0.03, 0.055, 0.28, 0.03, 0.12, { r: 0.008 });
        b.prism(
          i % 2
            ? [
                [-0.12, h / 2 + 0.03],
                [0.12, h / 2 + 0.03],
                [0.05, h / 2 + 0.09],
                [0, h / 2 + 0.12],
                [-0.05, h / 2 + 0.09],
              ]
            : [
                [-0.13, h / 2 + 0.03],
                [0.13, h / 2 + 0.03],
                [0, h / 2 + 0.11],
              ],
          0.05,
          0.1,
        );
        b.col(EBONY);
        for (const q of [1, -1]) b.cyl(q * 0.105, -h / 2, 0.105, 0.009, 0.009, h, 8);
        b.use(M.dull(), '#1a100a');
        b.box(0, -0.26, 0.1005, 0.18, 0.3, 0.001);
        b.use(M.brass(), GOLD);
        rim(0, 0.16, 0.1, 0.088, 0.012, 0.014, 18);
        dial(i % 2 ? 'cream' : 'enamel', 0, 0.16, 0.105, 0.09, { seg: 18 });
        swing(0, 0.05, 0.108, 0.26, [18, 17, 19, 16, 20, 15][i % 6], 0.19);
        glassy(0, -0.11, 0.125, 0.18, 0.3);
        voice('coil', R.r(0.86, 1.2), 0.3);
      };
      const round = (n: string, r: number, o: { c?: string; m?: THREE.Material; sec?: boolean; ink?: string; back?: boolean; off?: number } = {}) => {
        b.use(o.m || M.paint(), o.c || '#2c2a28');
        drum(0, 0, 0, r + 0.012, 0.035, 20);
        rim(0, 0, 0.02, r - 0.004, 0.026, 0.032, 22);
        dial(n, 0, 0, 0.036, r, { sec: o.sec, ink: o.ink, back: o.back, off: o.off });
      };
      const shelfClock = {
        /** a black temple out of somebody's front room */
        temple(i: number) {
          b.use(M.gloss(), i % 2 ? '#26262a' : '#2e2420');
          b.box(0, 0, 0.09, 0.36, 0.035, 0.17, { r: 0.004 });
          b.box(0, 0.035, 0.085, 0.27, 0.17, 0.13);
          b.box(0, 0.205, 0.09, 0.34, 0.028, 0.17, { r: 0.004 });
          b.prism(
            [
              [-0.14, 0.233],
              [0.14, 0.233],
              [0, 0.29],
            ],
            0.02,
            0.15,
          );
          b.use(M.brass(), GOLD);
          for (const q of [-0.152, -0.118, 0.118, 0.152]) b.cyl(q, 0.035, 0.155, 0.0095, 0.0085, 0.17, 8);
          rim(0, 0.12, 0.15, 0.066, 0.009, 0.01, 18);
          dial('slate', 0, 0.12, 0.153, 0.068, { ink: '#e8c878', seg: 16 });
          voice('rod', R.r(0.8, 1.05), 0.26);
        },
        /** the one with shoulders */
        hump(i: number) {
          const c = [RED, WALNUT, OAK][i % 3];
          b.use(M.wood(), c);
          b.box(0, 0, 0.065, 0.44, 0.022, 0.13, { r: 0.005 });
          const p: number[][] = [
            [-0.205, 0.022],
            [0.205, 0.022],
          ];
          for (let k = 0; k <= 14; k++) {
            const x = 0.2 - (k / 14) * 0.4;
            p.push([x, 0.045 + 0.155 * Math.exp(-Math.pow(Math.abs(x) / 0.098, 2.6))]);
          }
          b.prism(p, 0.015, 0.11);
          b.use(M.brass(), GOLD);
          rim(0, 0.11, 0.11, 0.066, 0.008, 0.012, 18);
          dial(i % 2 ? 'cream' : 'gilt', 0, 0.11, 0.115, 0.067, { seg: 16 });
          voice('rod', R.r(1, 1.35), 0.26);
        },
        /** an arch, a handle, brass feet: it has moved house a few times */
        arch(i: number) {
          b.use(M.wood(), [EBONY, WALNUT, RED][i % 3]);
          const p: number[][] = [
            [-0.105, 0.02],
            [0.105, 0.02],
          ];
          for (let k = 0; k <= 10; k++) p.push([Math.cos((k / 10) * PI) * 0.105, 0.17 + Math.sin((k / 10) * PI) * 0.095]);
          b.prism(p, 0.015, 0.12);
          b.box(0, 0.008, 0.07, 0.25, 0.022, 0.145, { r: 0.005 });
          b.use(M.brass(), GOLD);
          for (const q of [1, -1]) b.sphere(q * 0.1, 0.006, 0.12, 0.012, 0.01, 0.012, 7, 5);
          b.tube(
            [
              [-0.03, 0.262, 0.07],
              [-0.026, 0.292, 0.07],
              [0, 0.302, 0.07],
              [0.026, 0.292, 0.07],
              [0.03, 0.262, 0.07],
            ],
            0.004,
            5,
          );
          rim(0, 0.155, 0.12, 0.07, 0.009, 0.012, 18);
          dial(['enamel', 'gilt', 'cream'][i % 3], 0, 0.155, 0.125, 0.071, { seg: 16 });
          voice('bell', R.r(0.7, 1), 0.2);
        },
        /** brass and glass, with a handle, for a train that does not go any more */
        carriage() {
          b.use(M.brass(), GOLD);
          b.box(0, 0, 0.05, 0.12, 0.018, 0.1, { r: 0.004 });
          b.box(0, 0.15, 0.05, 0.12, 0.016, 0.1, { r: 0.004 });
          for (const x of [1, -1]) for (const z of [0.012, 0.088]) b.box(x * 0.049, 0.018, z, 0.011, 0.132, 0.011);
          b.tube(
            [
              [-0.04, 0.166, 0.05],
              [-0.036, 0.19, 0.05],
              [0.036, 0.19, 0.05],
              [0.04, 0.166, 0.05],
            ],
            0.0042,
            5,
          );
          b.box(0, 0.02, 0.05, 0.05, 0.035, 0.05);
          dial('enamel', 0, 0.092, 0.08, 0.041, { seg: 14 });
          glassy(0, 0.084, 0.096, 0.09, 0.13);
          voice('ting', R.r(0.9, 1.3), 0.2);
        },
        /** a church without a town: two spires, and the pendulum behind the little door */
        steeple(i: number, o: { off?: number } = {}) {
          b.use(M.wood(), [WALNUT, RED, OAK][i % 3]);
          b.box(0, 0, 0.055, 0.27, 0.03, 0.12, { r: 0.005 });
          b.prism(
            [
              [-0.1, 0.03],
              [0.1, 0.03],
              [0.1, 0.27],
              [0, 0.43],
              [-0.1, 0.27],
            ],
            0.01,
            0.085,
          );
          for (const q of [1, -1]) {
            b.box(q * 0.115, 0.03, 0.055, 0.03, 0.22, 0.07);
            b.cyl(q * 0.115, 0.25, 0.055, 0.021, 0.001, 0.12, 6);
          }
          b.use(M.dull(), '#1a100a');
          b.box(0, 0.045, 0.0855, 0.15, 0.13, 0.001);
          b.use(M.brass(), GOLD);
          rim(0, 0.25, 0.084, 0.066, 0.008, 0.01, 18);
          const f = dial('cream', 0, 0.25, 0.088, 0.067, { seg: 16, off: o.off }),
            s = swing(0, 0.2, 0.094, 0.15, [28, 29, 31][i % 3], 0.3);
          glassy(0, 0.11, 0.108, 0.15, 0.13);
          return [f, s];
        },
        /** two bells and a hammer. It has woken up a mine */
        alarm(i: number) {
          const c = ['#a83224', '#7aa08a', '#e4d8b8', '#2f5878', GOLD, '#2a2826', '#c8782c'][i % 7],
            m = i % 7 === 4 ? M.brass() : M.gloss();
          b.use(m, c);
          drum(0, 0.068, 0.012, 0.05, 0.045, 16);
          for (const q of [1, -1]) b.bar(q * 0.03, 0.03, 0.03, q * 0.044, 0.002, 0.034, 0.0045, 5);
          b.use(M.chrome(), '#c8c4b8');
          for (const q of [1, -1])
            b.push()
              .t(q * 0.028, 0.121, 0.032)
              .rz(-q * 0.5)
              .lathe(
                0,
                0,
                0,
                [
                  [0.022, 0],
                  [0.02, 0.01],
                  [0.012, 0.017],
                  [0.001, 0.02],
                ],
                9,
              )
              .pop();
          b.bar(0, 0.11, 0.03, 0, 0.142, 0.03, 0.002, 4);
          b.box(0, 0.136, 0.03, 0.012, 0.009, 0.009);
          b.tube(
            [
              [-0.028, 0.142, 0.032],
              [-0.02, 0.164, 0.032],
              [0.02, 0.164, 0.032],
              [0.028, 0.142, 0.032],
            ],
            0.0024,
            4,
            false,
          );
          rim(0, 0.068, 0.054, 0.044, 0.006, 0.008, 16);
          dial(i % 7 === 5 ? 'black' : 'alarm', 0, 0.068, 0.0585, 0.0445, { seg: 14, ink: i % 7 === 5 ? '#cfe8b0' : undefined });
        },
      };
      /** the long ones: taller than he is, and they remember his grandfather */
      const long = (i: number, n: number, o: { off?: number; quiet?: boolean } = {}) => {
        const c = [WALNUT, RED, OAK, EBONY, WALNUT, RED][i % 6];
        b.use(M.wood(), c);
        b.box(0, 0, 0.15, 0.52, 0.07, 0.31, { r: 0.006 });
        b.box(0, 0.07, 0.145, 0.47, 0.36, 0.27);
        b.box(0, 0.43, 0.145, 0.43, 0.045, 0.27, { r: 0.012 });
        for (const q of [1, -1]) b.box(q * 0.17, 0.475, 0.13, 0.035, 1.0, 0.21);
        for (const q of [1, -1]) b.box(q * 0.137, 0.475, 0.222, 0.035, 1.0, 0.026);
        b.box(0, 0.475, 0.222, 0.25, 0.075, 0.026);
        b.box(0, 1.4, 0.222, 0.25, 0.075, 0.026);
        b.box(0, 1.475, 0.14, 0.47, 0.045, 0.28, { r: 0.012 });
        b.box(0, 1.52, 0.115, 0.44, 0.5, 0.21);
        b.col(EBONY);
        b.box(0, 0.12, 0.2815, 0.33, 0.26, 0.006, { r: 0.003 });
        for (const q of [1, -1]) b.cyl(q * 0.215, 1.52, 0.235, 0.014, 0.014, 0.48, 8);
        b.col(c);
        b.box(0, 2.0, 0.14, 0.5, 0.035, 0.27, { r: 0.008 });
        if (i % 3 === 0) {
          /* two swans that don't speak */
          for (const q of [1, -1])
            b.tube(
              [
                [q * 0.225, 2.04, 0.24],
                [q * 0.15, 2.09, 0.24],
                [q * 0.08, 2.15, 0.24],
                [q * 0.05, 2.175, 0.24],
                [q * 0.032, 2.15, 0.24],
                [q * 0.05, 2.135, 0.24],
              ],
              0.0145,
              6,
            );
          b.box(0, 2.03, 0.2, 0.42, 0.035, 0.1);
        } else if (i % 3 === 1)
          b.prism(
            [
              [-0.24, 2.035],
              [0.24, 2.035],
              [0, 2.17],
            ],
            0.02,
            0.26,
          );
        else {
          const p: number[][] = [
            [-0.23, 2.035],
            [0.23, 2.035],
          ];
          for (let k = 0; k <= 10; k++) p.push([Math.cos((k / 10) * PI) * 0.2, 2.045 + Math.sin((k / 10) * PI) * 0.12]);
          b.prism(p, 0.03, 0.25);
        }
        b.use(M.brass(), GOLD);
        for (const q of i % 3 === 1 ? [0] : [-1, 0, 1]) {
          b.sphere(q * 0.215, i % 3 === 0 && !q ? 2.11 : q ? 2.06 : 2.19, 0.2, 0.017, 0.02, 0.017, 8, 6);
          b.cyl(q * 0.215, i % 3 === 0 && !q ? 2.125 : q ? 2.075 : 2.205, 0.2, 0.007, 0.001, 0.035, 6);
        }
        b.use(M.dull(), '#20140c');
        b.box(0, 0.475, 0.03, 0.31, 1.0, 0.012);
        b.box(0, 0.476, 0.12, 0.3, 0.004, 0.18);
        b.use(M.brass(), '#c8984a');
        for (const [x, y] of [
          [-0.066, R.r(0.72, 1.12)],
          [0.066, R.r(0.72, 1.12)],
        ]) {
          b.cyl(x, y, 0.08, 0.026, 0.026, 0.17, 10);
          b.cyl(x, y + 0.17, 0.08, 0.0022, 0.0022, 1.44 - y - 0.17, 4, { cap: false });
        }
        art.pic(b, 'tall', 0, 1.765, 0.2225, 0.35);
        reg(0, 1.703, 0.228, 0.151, { off: o.off, sec: false });
        b.use(M.brass(), GOLD);
        for (const q of [1, -1]) b.box(q * 0.182, 1.53, 0.2235, 0.012, 0.47, 0.008);
        swing(0, 1.43, 0.15, 0.86, n, 0.085);
        glassy(0, 0.975, 0.234, 0.24, 0.85);
        b.solid(0, 0, 0.15, 0.52, 2.2, 0.31);
        if (!o.quiet) voice('gong', [1, 0.89, 1.12, 0.75, 0.84, 1.26][i % 6], 0.42, { off: 0.3 + R() * 1.6 });
      };
      const here = (x: number, y: number, z: number, yaw: number, f: () => void) => {
        b.push().t(x, y, z).ry(yaw);
        f();
        b.pop();
      };

      room();
      cuckoos();
      longOnes();
      shelves();
      wall();
      counter();
      benches();
      works();
      front();

      // ---------- the room
      function room() {
        /* dark boards up to the hip, a rail, and paper that was green in 1952 */
        b.use(mat('panel'), '#e0c4a8');
        b.box(-3.735, 0, -4.7, 0.02, 1.08, 9.2);
        b.box(3.735, 0, -4.7, 0.02, 1.08, 9.2);
        b.box(0, 0, BACK + 0.012, 7.5, 1.08, 0.02);
        b.use(M.wood(), '#5a3a26');
        for (const s of [1, -1]) {
          b.box(s * 3.72, 1.08, -4.7, 0.05, 0.05, 9.25, { r: 0.012 });
          b.box(s * 3.725, 0, -4.7, 0.04, 0.12, 9.25);
          b.box(s * 3.71, 2.98, -4.7, 0.07, 0.06, 9.25, { r: 0.012 });
        }
        b.box(0, 1.08, BACK + 0.025, 7.5, 0.05, 0.05, { r: 0.012 });
        b.box(0, 0, BACK + 0.02, 7.5, 0.12, 0.04);
        b.box(0, 2.98, BACK + 0.035, 7.5, 0.06, 0.07, { r: 0.012 });
        /* where feet have gone since they moved the town */
        shade(b, 1.35, -2.9, 1.0, 3.4, { edge: 0.5, k: 0.28, c: '#1c0e06', turn: 0.62 });
        shade(b, -0.3, -4.55, 3.2, 0.5, { edge: 0.3, k: 0.28, c: '#1c0e06' });
        shade(b, -2.35, -7.0, 1.0, 3.0, { edge: 0.5, k: 0.28, c: '#1c0e06' });
        /* two school lamps on brass pipes */
        for (const [x, z, k] of [
          [0.7, -3.0, 'front'],
          [-0.9, -7.2, 'back'],
        ] as [number, number, 'front' | 'back'][]) {
          b.use(M.brass(), '#a8803c');
          b.cyl(x, 2.78, z, 0.008, 0.008, 0.5, 6);
          b.cyl(x, 3.24, z, 0.06, 0.045, 0.035, 14);
          b.cyl(x, 2.71, z, 0.062, 0.05, 0.075, 14);
          lum(b, L[k], '#ffe2b0', 1.25);
          b.lathe(
            x,
            2.44,
            z,
            [
              [0.002, 0],
              [0.075, 0.012],
              [0.13, 0.07],
              [0.142, 0.14],
              [0.11, 0.215],
              [0.058, 0.262],
              [0.056, 0.275],
            ],
            18,
          );
          lamps[k] = S.light(x, 2.42, z, '#ffd9a0', k === 'front' ? 5.4 : 5.0, 8.5);
        }
        /* a mat, and a runner that knows the way to the counter */
        b.use(M.cloth(), '#5c2a22');
        b.box(2.5, 0.012, -0.72, 1.0, 0.012, 0.62);
        b.box(-0.25, 0.012, -4.42, 2.7, 0.008, 0.86);
        b.col('#c0a068');
        for (const q of [1, -1]) {
          b.box(-0.25, 0.0205, -4.42 + q * 0.37, 2.6, 0.001, 0.02);
          b.box(-0.25 + q * 1.28, 0.0205, -4.42, 0.02, 0.001, 0.74);
        }
        for (let i = -4; i <= 4; i++) {
          b.push()
            .t(-0.25 + i * 0.27, 0.0205, -4.42)
            .ry(PI / 4);
          b.col(i % 2 ? '#c0a068' : '#35543f');
          b.box(0, 0, 0, 0.13, 0.001, 0.13);
          b.pop();
        }
        /* the door to the stairs. On its hook, ironed: an apron (that one comes later) */
        b.use(M.wood(), '#5a3a26');
        for (const q of [1, -1]) b.box(2.75 + q * 0.45, 0, BACK + 0.045, 0.09, 2.12, 0.07, { r: 0.008 });
        b.box(2.75, 2.09, BACK + 0.045, 0.99, 0.09, 0.075, { r: 0.008 });
        b.col('#7a5236');
        b.box(2.75, 0.01, BACK + 0.03, 0.82, 2.08, 0.035);
        b.col('#8a5e3e');
        for (const [y, h] of [
          [0.14, 0.72],
          [1.02, 0.92],
        ])
          for (const q of [1, -1]) b.box(2.75 + q * 0.19, y, BACK + 0.0485, 0.27, h, 0.006, { r: 0.004 });
        b.use(M.brass(), GOLD);
        b.sphere(2.42, 0.99, BACK + 0.1, 0.027, 0.027, 0.027, 10, 8);
        b.cyl(2.75, 1.86, BACK + 0.055, 0.006, 0.006, 0.02, 6);
        b.tube(
          [
            [2.75, 1.87, BACK + 0.05],
            [2.75, 1.862, BACK + 0.1],
            [2.75, 1.89, BACK + 0.115],
          ],
          0.006,
          6,
        );
        /* a switch by the door, brown, round, with a proper click */
        b.use(M.gloss(), '#2c1a10');
        b.push()
          .t(3.72, 1.24, -0.62)
          .rz(PI / 2)
          .cyl(0, 0, 0, 0.034, 0.03, 0.022, 14)
          .pop();
        b.use(M.brass(), GOLD);
        b.box(3.692, 1.235, -0.62, 0.02, 0.026, 0.008);
      }

      // ---------- the left wall: fourteen cuckoos over nine that chime, and a place for a cat
      function cuckoos() {
        for (let i = 0; i < 14; i++) {
          const r = i % 2,
            z = -1.95 - Math.floor(i / 2) * 0.62 - r * 0.29;
          here(-3.725, (r ? 2.52 : 1.86) + ((i * 7) % 5) * 0.022, z, PI / 2, () => cuckoo(i));
        }
        /* a low cupboard with twelve doors */
        b.use(M.wood(), '#5e3c28');
        b.box(-3.52, 0, -3.95, 0.4, 0.08, 4.5);
        b.box(-3.52, 0.08, -3.95, 0.44, 0.74, 4.54);
        b.col('#7a4e32');
        b.box(-3.51, 0.82, -3.95, 0.5, 0.035, 4.62, { r: 0.008 });
        for (let i = 0; i < 8; i++) {
          b.col('#6e462e');
          b.box(-3.296, 0.13, -1.95 - i * 0.572, 0.014, 0.64, 0.53, { r: 0.004 });
          b.use(M.brass(), GOLD);
          b.sphere(-3.28, 0.5, -1.95 - i * 0.572 + (i % 2 ? 0.2 : -0.2), 0.011, 0.011, 0.011, 7, 5);
          b.use(M.wood(), '#6e462e');
        }
        b.solid(-3.52, 0, -3.95, 0.5, 0.86, 4.62);
        shade(b, -3.4, -3.95, 0.7, 4.7, { edge: 0.16 });
        const K = shelfClock,
          y = 0.855;
        const row: [number, () => void][] = [
          [-1.95, () => K.temple(0)],
          [-2.42, () => K.arch(1)],
          [-2.86, () => K.hump(0)],
          [-3.28, () => K.carriage()],
          [-4.42, () => K.temple(1)],
          [-4.86, () => K.arch(0)],
          [-5.3, () => K.hump(1)],
          [-5.7, () => K.carriage()],
          [-6.0, () => K.arch(2)],
        ];
        row.forEach(([z, f], i) => here(-3.66 + (i % 3) * 0.02, y, z, PI / 2 + R.r(-0.09, 0.09), f));
        /* the gap has a cushion in it, and hair on the cushion */
        b.use(M.cloth(), '#7a3a30');
        b.box(-3.5, y, -3.86, 0.34, 0.035, 0.5, { r: 0.016 });
        b.use(M.dull(), '#8c8880');
        for (let i = 0; i < 16; i++) {
          const x = -3.5 + R.r(-0.13, 0.13),
            z = -3.86 + R.r(-0.2, 0.2),
            a = R() * TAU;
          b.bar(x, y + 0.036, z, x + Math.sin(a) * 0.03, y + 0.037, z + Math.cos(a) * 0.03, 0.0006, 3);
        }
        /* and behind the counter, six for the parlor */
        for (let i = 0; i < 6; i++) here(-3.725, 1.86 + (i % 2) * 0.1, -6.5 - i * 0.37, PI / 2, () => parlor(i));
      }

      // ---------- the back wall: the long ones, in a row. Watch them for twelve seconds
      function longOnes() {
        for (let i = 0; i < 6; i++) here(-2.52 + i * 0.585, 0.012, BACK + 0.03, 0, () => long(i, 9 + i));
        shade(b, -1.06, BACK + 0.2, 3.6, 0.4, { edge: 0.16 });
        /* the one in the corner */
        here(-3.42, 0.012, BACK + 0.36, PI / 4, () => {
          long(4, 12, { off: -3600, quiet: true });
          corner = faces.length - 1;
          b.push().t(0, 1.2, 0.243).rz(0.05);
          art.pic(b, 'wait', 0, 0, 0, 0.15);
          b.pop();
          at.wait = b.world(0, 1.2, 0.25);
          at.corner = b.world(0, 1.65, 0.2);
        });
        shade(b, -3.3, BACK + 0.45, 0.45, 0.45, { edge: 0.14, turn: PI / 4 });
        /* a lamp for them under the top shelf */
        b.use(M.brass(), GOLD);
        for (const x of [-2.0, -1.06, -0.1]) b.bar(x, SHELF - 0.02, BACK + 0.3, x, SHELF - 0.05, BACK + 0.62, 0.006, 5);
        b.use(M.paint(), GREEN);
        b.push()
          .t(-1.06, SHELF - 0.075, BACK + 0.66)
          .rz(PI / 2);
        rod(b, 0, -1.15, 0, 0.034, 0.034, 2.3, 10);
        b.pop();
        lum(b, L.long, '#ffdca0', 1.6);
        b.box(-1.06, SHELF - 0.106, BACK + 0.66, 2.24, 0.004, 0.036);
        lamps.long = S.light(-1.06, SHELF - 0.2, BACK + 0.95, '#ffd498', 3.6, 4.2);
      }

      // ---------- shelves on the right of them, and the top one along the whole wall
      function shelves() {
        const K = shelfClock;
        b.use(M.wood(), '#5e3c28');
        b.box(0, SHELF - 0.03, BACK + 0.17, 7.46, 0.03, 0.32, { r: 0.006 });
        b.box(0, SHELF - 0.075, BACK + 0.05, 7.46, 0.045, 0.05);
        for (let i = 0; i < 9; i++) b.box(-3.6 + i * 0.9, SHELF - 0.15, BACK + 0.12, 0.028, 0.12, 0.2);
        /* a cupboard, two shelves, ten clocks */
        b.box(1.6, 0, BACK + 0.22, 1.42, 0.9, 0.4);
        b.col('#7a4e32');
        b.box(1.6, 0.9, BACK + 0.23, 1.48, 0.03, 0.46, { r: 0.008 });
        b.col('#6e462e');
        for (const q of [1, -1]) b.box(1.6 + q * 0.35, 0.1, BACK + 0.426, 0.64, 0.74, 0.014, { r: 0.004 });
        for (const y of [1.42, 1.9]) {
          b.col('#5e3c28');
          b.box(1.6, y - 0.028, BACK + 0.13, 1.44, 0.028, 0.24, { r: 0.004 });
          for (const q of [1, -1]) b.box(1.6 + q * 0.62, y - 0.14, BACK + 0.09, 0.024, 0.115, 0.15);
        }
        b.solid(1.6, 0, BACK + 0.22, 1.48, 0.95, 0.44);
        const put = (x: number, y: number, f: () => void) => here(x, y, BACK + 0.05, R.r(-0.08, 0.08), f);
        /* The ladder stands in front of some of them */
        put(1.06, 0.93, () => K.arch(4));
        put(1.42, 0.93, () => K.hump(2));
        put(1.86, 0.93, () => K.temple(3));
        put(2.18, 0.93, () => K.carriage());
        put(1.08, 1.42, () => K.temple(2));
        put(1.5, 1.42, () => K.arch(3));
        put(1.92, 1.42, () => K.hump(3));
        put(1.06, 1.9, () => K.hump(4));
        put(1.52, 1.9, () => K.carriage());
        put(1.95, 1.9, () => K.arch(5));
        /* the top. He used to do it on Fridays, then somebody else did */
        const top: [number, () => void][] = [
          [-3.2, () => K.temple(4)],
          [-2.45, () => void K.steeple(1)],
          [-1.7, () => K.hump(5)],
          [-0.95, () => K.arch(6)],
          [-0.2, () => void K.steeple(2)],
          [0.62, () => K.temple(5)],
          [
            LX,
            () => {
              const [f, s] = K.steeple(0, { off: 0 });
              stopped = f;
              stoppedSwing = s;
              at.top = b.world(0, 0.2, 0.1);
            },
          ],
          [2.5, () => K.arch(8)],
          [3.3, () => K.hump(7)],
        ];
        for (const [x, f] of top) here(x, SHELF, BACK + 0.06, x === LX ? 0 : R.r(-0.1, 0.1), f);
        /* dust. Somebody wiped as far as he could reach from the ladder, and then went to Green Bay */
        b.use(M.dull(), '#94897a');
        b.box((-3.72 + LX - 0.42) / 2, SHELF, BACK + 0.17, LX - 0.42 + 3.72, 0.0012, 0.3);
        b.box((3.72 + LX + 0.55) / 2, SHELF, BACK + 0.17, 3.72 - LX - 0.55, 0.0012, 0.3);
        /* the ladder, and what somebody has hung on it */
        b.use(M.wood(), '#c09a62');
        for (const q of [1, -1])
          b.tube(
            [
              [LX + q * 0.2, 0.012, BACK + 1.02],
              [LX + q * 0.17, SHELF + 0.18, BACK + 0.36],
            ],
            0.019,
            7,
          );
        for (let i = 0; i < 8; i++) {
          const k = (i + 0.75) / 8.3;
          b.push()
            .t(LX, 0.012 + k * (SHELF + 0.17), BACK + 1.02 - k * 0.66)
            .rx(-0.2);
          b.box(0, -0.012, 0, 0.38, 0.022, 0.05, { r: 0.004 });
          b.pop();
        }
        b.push()
          .t(LX, 1.16, BACK + 0.76)
          .rx(-0.25);
        art.pic(b, 'noarmand', 0, 0, 0, 0.16);
        b.pop();
        b.use(M.dull(), '#d8ccaa');
        for (const q of [1, -1]) b.bar(LX + q * 0.07, 1.21, BACK + 0.745, LX + q * 0.02, 1.36, BACK + 0.72, 0.0014, 4);
        b.solid(LX, 0, BACK + 0.8, 0.46, 1.3, 0.5, { nocam: true });
        shade(b, LX, BACK + 1.0, 0.5, 0.2, { edge: 0.1 });
        at.noarmand = b.world(LX, 1.16, BACK + 0.78);
      }

      // ---------- the right wall: everything round, everything flat, and the owl
      function wall() {
        const on: { z: number; y: number; r: number }[] = [
          /* the owl, the photograph, the sign have their places already */
          { z: -1.32, y: 1.72, r: 0.2 },
          { z: -5.28, y: 1.62, r: 0.23 },
        ];
        const find = (r: number, z0: number, z1: number, y0: number, y1: number) => {
          let best: [number, number] = [0, 0],
            k = -9;
          for (let i = 0; i < 260; i++) {
            const z = R.r(z1 + r, z0 - r),
              y = R.r(y0 + r, y1 - r);
            let d = 9;
            for (const q of on) d = Math.min(d, Math.hypot(q.z - z, q.y - y) - q.r - r);
            if (d > k) {
              k = d;
              best = [z, y];
            }
            if (d > 0.035 && d < 0.06) break;
          }
          on.push({ z: best[0], y: best[1], r });
          return best;
        };
        const kinds: [number, () => void][] = [
          /* odd ones first: they are big */
          [
            0.33,
            () => {
              b.use(M.brass(), GOLD);
              for (let i = 0; i < 20; i++) {
                b.push().rz((i / 20) * TAU);
                if (i % 2) b.box(0, 0.09, 0.02, 0.008, 0.22, 0.006);
                else {
                  b.use(M.wood(), WALNUT);
                  b.prism(
                    [
                      [-0.004, 0.09],
                      [0.004, 0.09],
                      [0.016, 0.25],
                      [0, 0.29],
                      [-0.016, 0.25],
                    ],
                    0.012,
                    0.024,
                  );
                  b.use(M.brass(), GOLD);
                }
                b.pop();
              }
              round('sun', 0.1, { m: M.brass(), c: GOLD, ink: '#f4dca0' });
            },
          ],
          [
            0.26,
            () => {
              /* a slice of cedar under a dozen coats of varnish */
              b.use(M.wood(), '#c07a3a');
              const p: number[][] = [];
              for (let i = 0; i < 18; i++) {
                const a = (i / 18) * TAU,
                  r = 0.215 + 0.035 * Math.sin(a * 2 + 0.4) + 0.016 * Math.sin(a * 5) + 0.012 * Math.sin(a * 9 + 2);
                p.push([Math.cos(a) * r * 1.08, Math.sin(a) * r * 0.92]);
              }
              b.col('#5c3418');
              b.prism(
                p.map(([x, y]) => [x * 1.05, y * 1.05]),
                0,
                0.026,
              );
              b.use(M.gloss(), '#c88844');
              b.prism(p, 0.02, 0.032);
              dial('gold', 0, 0, 0.034, 0.105, { ink: '#2c1808' });
            },
          ],
          [
            0.2,
            () => {
              b.use(M.gloss(), '#c85a20');
              b.box(0, -0.155, 0.03, 0.31, 0.31, 0.05, { r: 0.024 });
              dial('orange', 0, 0, 0.0565, 0.125, { ink: '#fff4e0' });
            },
          ],
          [
            0.21,
            () => {
              /* a skillet from the Aho place. It still smells of onions */
              b.use(M.dull(), '#26262a');
              drum(0, 0, 0, 0.15, 0.03, 20);
              rim(0, 0, 0.02, 0.13, 0.02, 0.022, 20);
              b.box(0, -0.31, 0.02, 0.034, 0.18, 0.016, { r: 0.007 });
              dial('alarm', 0, 0, 0.034, 0.118);
            },
          ],
          [
            0.21,
            () => {
              /* a teapot */
              b.use(M.gloss(), '#c4d8c0');
              b.push().s(1, 0.86, 1);
              drum(0, 0, 0, 0.135, 0.045, 20);
              b.pop();
              b.box(0, 0.112, 0.022, 0.1, 0.018, 0.04, { r: 0.006 });
              b.sphere(0, 0.14, 0.022, 0.014, 0.014, 0.014, 8, 6);
              b.tube(
                [
                  [-0.12, -0.03, 0.022],
                  [-0.17, 0.0, 0.022],
                  [-0.2, 0.075, 0.022],
                ],
                (t) => 0.024 - t * 0.012,
                7,
              );
              b.tube(
                [
                  [0.122, 0.055, 0.022],
                  [0.185, 0.05, 0.022],
                  [0.185, -0.035, 0.022],
                  [0.12, -0.055, 0.022],
                ],
                0.01,
                6,
              );
              dial('mint', 0, 0, 0.047, 0.094, { ink: '#2c4a40' });
            },
          ],
          [
            0.19,
            () => {
              b.use(M.gloss(), '#e8e4d8');
              rim(0, 0, 0, 0.1, 0.075, 0.03, 24);
              b.col('#3a5a8a');
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * TAU;
                b.sphere(Math.sin(a) * 0.142, Math.cos(a) * 0.142, 0.026, 0.013, 0.013, 0.004, 6, 4);
              }
              dial('enamel', 0, 0, 0.024, 0.1);
            },
          ],
          [0.19, () => (b.use(M.gloss(), '#5a8a8c'), b.box(0, -0.145, 0.03, 0.29, 0.29, 0.055, { r: 0.05 }), dial('mint', 0, 0, 0.0595, 0.12))],
          [0.17, () => round('orange', 0.13, { c: '#f0e4c8', m: M.gloss(), ink: '#fff4e0' })],
          /* railroad, school, mine office, laundromat */
          ...(
            [
              ['station', 0.2, '#2c2a28', 1],
              ['school', 0.19, WALNUT, 0],
              ['mirror', 0.17, '#7a2c22', 1],
              ['station', 0.17, '#4a5a50', 1],
              ['school', 0.16, '#2c2a28', 1],
              ['enamel', 0.16, OAK, 0],
              ['station', 0.15, '#8a8a84', 1],
              ['school', 0.17, OAK, 0],
              ['black', 0.13, '#2a2a2a', 1],
              ['station', 0.13, '#a83224', 1],
              ['cream', 0.14, WALNUT, 0],
              ['school', 0.13, '#5a6a5c', 1],
              ['station', 0.19, '#3a2c20', 1],
              ['school', 0.14, RED, 0],
              ['enamel', 0.12, '#2c2a28', 0],
              ['station', 0.16, '#5a4a3a', 1],
              ['school', 0.15, '#8a8a84', 1],
              ['cream', 0.12, OAK, 0],
            ] as [string, number, string, number][]
          ).map(
            ([n, r, c, s]) =>
              [
                r + 0.03,
                () =>
                  round(n, r, {
                    c,
                    m: [WALNUT, OAK, RED].includes(c) ? M.wood() : undefined,
                    sec: !!s,
                    ink: n === 'black' ? '#cfe8b0' : undefined,
                    back: n === 'mirror',
                  }),
              ] as [number, () => void],
          ),
          [
            0.25,
            () => {
              /* a brook trout of basswood, and in its side the hour somebody swears he caught it */
              b.use(M.wood(), RED);
              b.push().s(1, 0.56, 1);
              drum(0, 0, 0, 0.25, 0.02, 26);
              b.pop();
              const up: number[][] = [],
                lo: number[][] = [];
              for (let k = 0; k <= 9; k++) {
                const u = k / 9,
                  y = 0.07 * Math.pow(Math.sin(PI * Math.min(1, 0.04 + u * 0.88)), 0.75);
                up.push([-0.2 + u * 0.33, y]);
                lo.push([-0.2 + u * 0.33, -y * 0.94]);
              }
              b.use(M.gloss(), '#7a8a5a');
              b.prism([...lo, [0.2, -0.066], [0.182, 0], [0.2, 0.066], ...up.reverse()], 0.02, 0.046);
              b.col('#c8683a');
              b.prism([[-0.02, -0.1], [0.0, -0.062], [-0.07, -0.058]], 0.024, 0.036); // prettier-ignore
              b.prism([[-0.03, 0.06], [-0.01, 0.1], [-0.08, 0.064]], 0.024, 0.036); // prettier-ignore
              b.col('#f0dca0');
              for (let k = 0; k < 16; k++) {
                const x = 0.05 + ((k * 37) % 23) * 0.0036;
                b.sphere(k % 5 ? x : -0.135 + (k % 3) * 0.012, ((k * 17) % 11) * 0.0075 - 0.036, 0.0462, 0.0042, 0.0042, 0.0014, 5, 3);
              }
              b.col('#141210');
              b.sphere(-0.165, 0.014, 0.046, 0.0085, 0.0085, 0.004, 8, 5);
              dial('enamel', -0.045, 0, 0.0475, 0.06, { seg: 16 });
            },
          ],
        ];
        kinds.forEach(([r, f], i) => {
          /* the first ones over the chairs, the rest over the benches */
          const [z, y] = i < 20 ? find(r, -1.1, -5.95, 1.2, 2.94) : find(r, -6.1, -9.05, 1.98, 2.94);
          here(3.725, y, z, -PI / 2, f);
        });
        /* the owl by the door. Its eyes go with it */
        here(3.725, 1.72, -1.32, -PI / 2, () => {
          b.use(M.wood(), '#6a4424');
          b.prism(
            [
              [-0.09, -0.16],
              [0.09, -0.16],
              [0.115, -0.05],
              [0.11, 0.1],
              [0.125, 0.18],
              [0.05, 0.145],
              [-0.05, 0.145],
              [-0.125, 0.18],
              [-0.11, 0.1],
              [-0.115, -0.05],
            ],
            0,
            0.04,
          );
          art.pic(b, 'owl', 0, 0.005, 0.0415, 0.2, 0.29);
          dial('alarm', 0, -0.075, 0.044, 0.055, { seg: 14 });
          b.use(M.gloss(), '#f0ead8');
          for (const q of [1, -1])
            b.push()
              .t(q * 0.042, 0.086, 0.043)
              .rx(PI / 2)
              .cyl(0, 0, 0, 0.031, 0.029, 0.005, 14)
              .pop();
          at.owl = b.world(0, 0.05, 0.06);
        });
        /* from the ceiling, for both sides of the counter: one clock, two faces, and he says they are twins */
        b.use(M.dull(), '#26302c');
        b.cyl(-1.75, 2.72, -4.3, 0.012, 0.012, 0.56, 8);
        for (const q of [0, 1]) {
          b.push()
            .t(-1.75, 2.52, -4.3)
            .ry(q * PI);
          b.use(M.dull(), '#26302c');
          drum(0, 0, 0, 0.21, 0.05, 22);
          rim(0, 0, 0.035, 0.185, 0.026, 0.03, 22);
          if (q) twin = dial('station', 0, 0, 0.052, 0.186, { sec: true, off: 0 });
          else dial('station', 0, 0, 0.052, 0.186, { sec: true, off: 0 });
          b.pop();
        }
        /* a photograph, and what he does not repair */
        b.use(M.wood(), EBONY);
        b.box(3.725, 1.45, -5.28, 0.02, 0.36, 0.45, { r: 0.006 });
        b.push()
          .t(3.713, 1.63, -5.28)
          .ry(-PI / 2);
        art.pic(b, 'photo', 0, 0, 0, 0.41);
        b.pop();
        at.photo = b.world(3.7, 1.63, -5.28);
        /* two chairs, for repairs while you wait. People have grown old in them */
        const chair = (x: number, z: number, yaw: number) => {
          here(x, 0.012, z, yaw, () => {
            b.use(M.wood(), '#7a4a2c');
            for (const s of [1, -1]) {
              b.bar(s * 0.17, 0, 0.18, s * 0.165, 0.44, 0.17, 0.014, 6);
              b.tube(
                [
                  [s * 0.17, 0, -0.2],
                  [s * 0.165, 0.45, -0.18],
                  [s * 0.15, 0.72, -0.22],
                  [s * 0.1, 0.87, -0.25],
                  [0, 0.915, -0.26],
                ],
                0.013,
                6,
              );
            }
            b.tube(
              [
                [-0.1, 0.46, -0.175],
                [-0.085, 0.68, -0.21],
                [0, 0.765, -0.225],
                [0.085, 0.68, -0.21],
                [0.1, 0.46, -0.175],
              ],
              0.01,
              6,
            );
            b.cyl(0, 0.43, 0, 0.215, 0.215, 0.025, 18);
            b.use(M.cloth(), '#4a5a3c');
            b.cyl(0, 0.455, 0, 0.19, 0.18, 0.022, 16);
            b.solid(0, 0, 0, 0.42, 0.55, 0.42, { nocam: true });
          });
          shade(b, x, z, 0.4, 0.4, { edge: 0.12 });
          seats.push({ p: S.at(x, 0.012 + 0.477 - 0.46, z), yaw: S.yaw(yaw), off: S.at(x - 0.55, 0.012, z) });
        };
        chair(3.36, -2.2, -PI / 2);
        chair(3.36, -3.5, -PI / 2);
        b.use(M.wood(), '#6a4430');
        b.cyl(3.36, 0.5, -2.85, 0.24, 0.24, 0.025, 20);
        b.cyl(3.36, 0.012, -2.85, 0.03, 0.022, 0.49, 8);
        b.cyl(3.36, 0.012, -2.85, 0.15, 0.04, 0.03, 14);
        b.solid(3.36, 0, -2.85, 0.4, 0.55, 0.4, { nocam: true });
        /* what you should have read before you sat down */
        b.push()
          .t(3.722, 0.82, -2.85)
          .ry(-PI / 2)
          .rz(0.012);
        art.pic(b, 'dont', 0, 0, 0, 0.42);
        b.pop();
        at.dont = b.world(3.55, 0.85, -2.85);
        /* magazines about places with other clocks */
        for (let i = 0; i < 4; i++) {
          b.use(M.paint(), ['#3a5a7a', '#c8a03c', '#8a3a2c', '#5a7a5a'][i]);
          b.push()
            .t(3.34, 0.526 + i * 0.006, -2.83)
            .ry(0.3 + i * 0.35);
          b.box(0, 0, 0, 0.2, 0.0055, 0.27);
          b.pop();
        }
      }
      // ---------- the counter: wood on the left, glass on the right
      function counter() {
        b.use(M.wood(), '#5e3c28');
        b.box(1.17, 0, CZ + 0.28, 5.1, 0.09, 0.03);
        b.box(-0.2, 0.09, CZ, 2.35, TOP - 0.13, 0.66);
        b.box(3.62, 0.09, CZ, 0.26, TOP - 0.13, 0.66);
        b.col('#7a4e32');
        for (let i = 0; i < 4; i++) b.box(-1.09 + i * 0.59, 0.17, CZ + 0.334, 0.5, 0.66, 0.012, { r: 0.005 });
        b.col('#8a5838');
        b.box(-0.2, TOP - 0.04, CZ, 2.45, 0.04, 0.76, { r: 0.01 });
        b.box(3.62, TOP - 0.04, CZ, 0.3, 0.04, 0.76, { r: 0.01 });
        b.solid(1.17, 0, CZ, 5.14, TOP, 0.72);
        shade(b, 1.17, CZ + 0.32, 5.1, 0.2, { edge: 0.12 });
        /* the case */
        b.col('#5e3c28');
        b.box(2.23, 0.09, CZ, 2.52, 0.3, 0.66);
        b.col('#8a5838');
        b.box(2.23, 0.38, CZ, 2.52, 0.025, 0.68, { r: 0.006 });
        b.use(M.brass(), GOLD);
        for (const z of [0.355, -0.355]) b.box(2.23, TOP - 0.018, CZ + z, 2.52, 0.018, 0.018);
        for (const x of [0.98, 2.23, 3.48]) b.box(x, 0.4, CZ + 0.355, 0.016, 0.59, 0.016);
        b.use(M.dull(), '#3c241a');
        b.box(2.23, 0.4, CZ - 0.335, 2.5, 0.58, 0.012);
        glassy(2.23, 0.69, CZ + 0.352, 2.5, 0.58, '#586058');
        b.push()
          .t(2.23, TOP - 0.003, CZ)
          .rx(-PI / 2);
        b.pic(0, 0, 0, 2.5, 0.7);
        b.pop();
        lum(b, L.show, '#fff0cc', 1.5);
        b.box(2.23, TOP - 0.04, CZ + 0.32, 2.3, 0.012, 0.016);
        lamps.show = S.light(2.23, 0.9, CZ + 0.1, '#ffe8bc', 1.5, 1.7);
        /* green velvet steps, watches on them */
        b.use(M.cloth(), '#2c5040');
        for (let k = 0; k < 3; k++) b.box(2.23, 0.405, CZ + 0.2 - k * 0.2, 2.46, 0.03 + k * 0.1, 0.2);
        for (let i = 0; i < 22; i++) {
          const k = i % 3,
            x = 1.12 + i * 0.106;
          here(x, 0.435 + k * 0.1, CZ + 0.2 - k * 0.2, R.r(-0.2, 0.2), () => {
            b.push().rx(-0.62);
            const wr = i % 4 !== 1;
            b.use(wr ? (i % 3 ? M.brass() : M.chrome()) : M.brass(), wr ? (i % 3 ? GOLD : '#c0bcb0') : GOLD);
            b.push().t(0, 0.055, 0.012);
            drum(0, 0, 0, wr ? 0.019 : 0.027, 0.008, 12);
            b.use(M.gloss(), ['#f0ead8', '#26282c', '#e8dcb8', '#f0ead8'][i % 4]);
            drum(0, 0, 0.0005, wr ? 0.0155 : 0.0225, 0.0082, 12);
            b.use(M.dull(), '#1c1814');
            b.box(0.003, -0.001, 0.0092, 0.0014, 0.012, 0.0005);
            b.box(-0.004, -0.001, 0.0092, 0.009, 0.0014, 0.0005);
            if (wr) {
              b.use(M.vinyl(), ['#4a2c1a', '#1c1a18', '#7a4a28'][i % 3]);
              b.box(0, 0.016, 0.001, 0.014, 0.04, 0.003);
              b.box(0, -0.056, 0.001, 0.014, 0.04, 0.003);
            }
            b.pop();
            b.pop();
          });
        }
        for (const [n, x, k] of [
          ['tag3', 1.4, 0],
          ['tag4', 2.03, 1],
          ['tag3', 2.72, 0],
          ['tag5', 3.2, 2],
        ] as [string, number, number][]) {
          b.push()
            .t(x + 0.05, 0.45 + k * 0.1, CZ + 0.28 - k * 0.2)
            .rx(-0.5);
          art.pic(b, n, 0, 0.012, 0, 0.066);
          b.pop();
        }

        /* his cloth: a square of green baize, and somebody's Tuesday in pieces on it */
        b.use(M.cloth(), '#3c6a4c');
        b.box(-0.15, TOP, CZ - 0.02, 0.62, 0.007, 0.46, { r: 0.003 });
        const y = TOP + 0.008;
        /* a pocket watch, open at the back */
        b.push()
          .t(-0.2, y, CZ + 0.02)
          .ry(0.2);
        b.use(M.brass(), GOLD);
        b.lathe(
          0,
          0,
          0,
          [
            [0.024, 0],
            [0.029, 0.004],
            [0.029, 0.009],
            [0.026, 0.011],
            [0.025, 0.006],
          ],
          20,
        );
        b.col('#c8a868');
        b.cyl(0, 0.002, 0, 0.0245, 0.0245, 0.005, 18);
        b.col('#e8c880');
        b.cyl(0.008, 0.007, -0.006, 0.009, 0.009, 0.0016, 14);
        b.cyl(-0.009, 0.007, 0.004, 0.0072, 0.0072, 0.0016, 12);
        b.use(M.chrome(), '#d0d0c8');
        b.cyl(0.004, 0.0072, 0.012, 0.0065, 0.0065, 0.0012, 12);
        b.cyl(-0.006, 0.0072, -0.013, 0.005, 0.005, 0.0012, 10);
        /* its lid */
        b.use(M.brass(), GOLD);
        b.push().t(0.062, 0, 0.01);
        b.lathe(
          0,
          0,
          0,
          [
            [0.018, 0.001],
            [0.027, 0.002],
            [0.029, 0.007],
            [0.026, 0.004],
            [0.001, 0.0025],
          ],
          20,
        );
        b.pop();
        at.glass = b.world(0, 0.05, 0);
        b.pop();
        /* a tray with screws you would lose, tweezers, five little screwdrivers, a glass for the eye */
        b.use(M.wood(), '#c09a62');
        b.box(0.07, y, CZ + 0.04, 0.12, 0.014, 0.15, { r: 0.003 });
        b.use(M.dull(), '#e8e0cc');
        for (let i = 0; i < 6; i++) b.cyl(0.04 + (i % 2) * 0.056, y + 0.011, CZ - 0.01 + Math.floor(i / 2) * 0.048, 0.021, 0.021, 0.004, 12);
        b.use(M.brass(), GOLD);
        for (let i = 0; i < 26; i++)
          b.cyl(0.04 + (i % 2) * 0.056 + R.r(-0.012, 0.012), y + 0.015, CZ - 0.01 + (i % 3) * 0.048 + R.r(-0.012, 0.012), 0.0022, 0.0022, 0.0018, 6);
        for (let i = 0; i < 5; i++) {
          b.use(M.brass(), GOLD);
          const z = CZ - 0.2 + i * 0.022;
          b.bar(-0.42, y + 0.004, z, -0.345, y + 0.004, z, 0.0034, 6);
          b.use(M.chrome(), '#c4c4bc');
          b.bar(-0.345, y + 0.004, z, -0.31, y + 0.004, z, 0.0014, 5);
          b.use(M.paint(), ['#c8281c', '#3a6a9a', '#e8c040', '#4a8a5a', '#e8e4d8'][i]);
          b.bar(-0.425, y + 0.004, z, -0.418, y + 0.004, z, 0.0042, 6);
        }
        b.use(M.chrome(), '#c4c4bc');
        b.bar(-0.24, y + 0.004, CZ + 0.13, -0.12, y + 0.003, CZ + 0.15, 0.0022, 4);
        b.bar(-0.24, y + 0.004, CZ + 0.13, -0.12, y + 0.003, CZ + 0.158, 0.0022, 4);
        b.use(M.dull(), '#1c1c1c');
        b.lathe(
          -0.02,
          y,
          CZ - 0.16,
          [
            [0.019, 0],
            [0.015, 0.02],
            [0.011, 0.03],
            [0.009, 0.029],
          ],
          14,
        );
        /* the big glass on its arm. This week there is something under it that is not a watch */
        b.use(M.brass(), GOLD);
        const gx = 0.44;
        b.lathe(
          gx + 0.14,
          TOP,
          CZ - 0.12,
          [
            [0.055, 0],
            [0.055, 0.01],
            [0.02, 0.022],
            [0.008, 0.03],
          ],
          18,
        );
        b.tube(
          [
            [gx + 0.14, TOP + 0.02, CZ - 0.12],
            [gx + 0.14, TOP + 0.2, CZ - 0.12],
            [gx + 0.11, TOP + 0.235, CZ - 0.1],
            [gx + 0.06, TOP + 0.24, CZ - 0.06],
          ],
          0.006,
          7,
        );
        b.push()
          .t(gx, TOP + 0.235, CZ - 0.02)
          .rx(0.16);
        b.tube(
          Array.from({ length: 21 }, (_, i) => [Math.sin((i / 20) * TAU) * 0.07, 0, Math.cos((i / 20) * TAU) * 0.07]),
          0.006,
          6,
          false,
        );
        b.use(M.glass(), '#ffffff');
        b.lathe(
          0,
          0,
          0,
          [
            [0.066, 0],
            [0.04, 0.008],
            [0.001, 0.011],
          ],
          18,
        );
        b.pop();
        at.lens = b.world(gx, TOP + 0.02, CZ);
        /* the ledger */
        b.push()
          .t(-0.72, TOP, CZ + 0.02)
          .ry(0.1);
        b.use(M.dull(), '#4a2c24');
        b.box(0, 0, 0, 0.36, 0.008, 0.25, { r: 0.003 });
        b.use(M.dull(), '#e8dec4');
        for (const q of [1, -1]) b.box(q * 0.086, 0.008, 0, 0.165, 0.008, 0.232, { r: 0.004 });
        art.flat(b, 'ledger', 0, 0.0168, 0, 0.34);
        b.use(M.gloss(), '#1c2c4a');
        b.push().t(0.09, 0.021, 0.02).ry(0.5);
        b.bar(-0.06, 0, 0, 0.06, 0, 0, 0.0045, 7);
        b.pop();
        at.ledger = b.world(0, 0.05, 0);
        b.pop();
        /* the register is a wooden box with a window: you write in it and turn the handle. His father's */
        b.use(M.wood(), '#6a4028');
        b.box(-1.15, TOP + 0.092, CZ - 0.06, 0.42, 0.11, 0.42, { r: 0.008 });
        for (const q of [1, -1]) b.box(-1.15 + q * 0.203, TOP, CZ - 0.06, 0.014, 0.094, 0.42);
        b.box(-1.15, TOP, CZ + 0.143, 0.42, 0.094, 0.014);
        b.use(M.brass(), GOLD);
        b.box(-1.15, TOP + 0.2, CZ - 0.1, 0.17, 0.006, 0.2, { r: 0.002 });
        b.use(M.dull(), '#f0ead4');
        b.box(-1.15, TOP + 0.204, CZ - 0.1, 0.14, 0.003, 0.17);
        b.use(M.brass(), GOLD);
        b.bar(-0.94, TOP + 0.15, CZ - 0.12, -0.9, TOP + 0.15, CZ - 0.12, 0.006, 6);
        b.bar(-0.905, TOP + 0.15, CZ - 0.12, -0.905, TOP + 0.21, CZ - 0.15, 0.005, 6);
        b.use(M.wood(), EBONY);
        b.bar(-0.9, TOP + 0.21, CZ - 0.15, -0.86, TOP + 0.21, CZ - 0.15, 0.008, 7);

        /* on the glass: the telephone and its two cards, and a year under a bell */
        const px = 1.45;
        b.push()
          .t(px, TOP, CZ - 0.06)
          .ry(-0.16);
        b.use(M.gloss(), '#1a1a1c');
        b.prism(
          [
            [-0.11, 0],
            [0.11, 0],
            [0.09, 0.05],
            [0.055, 0.1],
            [-0.055, 0.1],
            [-0.09, 0.05],
          ],
          -0.09,
          0.02,
        );
        b.surf(6, 3, (u, q) => {
          const x = (u - 0.5) * (0.22 - q * 0.08);
          return [x, 0.004 + (1 - q) * 0.02 + q * 0.08, 0.11 - q * 0.09];
        });
        b.push().t(0, 0.052, 0.062).rx(-0.78);
        b.use(M.gloss(), '#e4ddc8');
        b.push()
          .rx(PI / 2)
          .cyl(0, 0, 0, 0.05, 0.05, 0.004, 18)
          .pop();
        b.use(M.chrome(), '#b8b4a8');
        rim(0, 0, 0.003, 0.038, 0.01, 0.004, 18);
        b.use(M.dull(), '#1c1a18');
        for (let i = 0; i < 10; i++) {
          const a = 0.6 + (i / 10) * TAU * 0.86;
          b.push()
            .t(Math.sin(a) * 0.0385, Math.cos(a) * 0.0385, 0.0075)
            .rx(PI / 2)
            .cyl(0, 0, 0, 0.0064, 0.0064, 0.001, 8)
            .pop();
        }
        b.pop();
        b.use(M.gloss(), '#1a1a1c');
        for (const q of [1, -1]) b.box(q * 0.048, 0.1, -0.035, 0.016, 0.022, 0.05, { r: 0.004 });
        b.pop();
        at.phone = b.world(px, TOP + 0.12, CZ - 0.06);
        for (const [n, x, z, W] of [
          ['time', px + 0.27, CZ + 0.02, 0.15],
          ['number', px - 0.24, CZ + 0.08, 0.13],
        ] as [string, number, number, number][]) {
          b.push().t(x, TOP, z).rx(-0.35);
          const h = (W * art.cells[n].h) / art.cells[n].w;
          b.use(M.dull(), '#d8ccb0');
          b.box(0, 0, -0.004, W, h, 0.005);
          art.pic(b, n, 0, h / 2, 0, W);
          b.pop();
        }
        /* a glass and a teaspoon. "At the tone it is" */
        b.use(M.glass(), '#ffffff');
        b.lathe(
          px + 0.2,
          TOP + 0.001,
          CZ - 0.17,
          [
            [0.001, 0.004],
            [0.027, 0.004],
            [0.034, 0.1],
            [0.0335, 0.1],
            [0.027, 0.008],
          ],
          16,
        );
        b.use(M.chrome(), '#d0ccc0');
        b.bar(px + 0.12, TOP + 0.003, CZ - 0.13, px + 0.215, TOP + 0.003, CZ - 0.1, 0.0022, 5);
        b.sphere(px + 0.107, TOP + 0.004, CZ - 0.134, 0.0155, 0.0035, 0.0105, 9, 5);
        at.spoon = b.world(px + 0.2, TOP + 0.08, CZ - 0.17);
        const dx = 2.35;
        b.push().t(dx, TOP, CZ - 0.04);
        b.use(M.brass(), GOLD);
        b.lathe(
          0,
          0,
          0,
          [
            [0.09, 0],
            [0.088, 0.016],
            [0.07, 0.026],
            [0.001, 0.028],
          ],
          22,
        );
        for (const q of [1, -1]) b.cyl(q * 0.032, 0.028, 0, 0.0045, 0.0045, 0.15, 7);
        b.box(0, 0.172, 0, 0.084, 0.008, 0.03);
        drum(0, 0.215, -0.014, 0.043, 0.026, 18);
        dial('enamel', 0, 0.215, 0.0135, 0.039, { seg: 16 });
        b.use(M.glass(), '#ffffff');
        b.lathe(
          0,
          0.018,
          0,
          [
            [0.08, 0],
            [0.08, 0.2],
            [0.07, 0.255],
            [0.042, 0.292],
            [0.001, 0.305],
          ],
          20,
        );
        at.year = b.world(0, 0.09, 0);
        voice('ting', 1.5, 0.16);
        b.pop();
        /* straps */
        b.push()
          .t(3.62, TOP, CZ + 0.05)
          .ry(-0.35);
        b.use(M.wood(), EBONY);
        b.box(0, 0, 0, 0.2, 0.015, 0.1);
        b.push().rx(-0.12);
        b.box(0, 0.012, 0.0065, 0.21, 0.27, 0.009);
        art.pic(b, 'strap', 0, 0.14, 0.012, 0.2);
        b.pop();
        b.pop();
      }

      // ---------- two benches, the same length, the same drawers, the same lamp
      function benches() {
        [-6.92, -8.2].forEach((z, i) => {
          const his = !i;
          here(3.46, 0.012, z, -PI / 2, () => {
            b.use(M.wood(), '#6a4430');
            for (const q of [1, -1]) {
              b.box(q * 0.45, 0, 0, 0.26, 0.86, 0.46);
              b.col('#80543a');
              for (let k = 0; k < 4; k++) b.box(q * 0.45, 0.07 + k * 0.2, 0.232, 0.22, 0.17, 0.012, { r: 0.004 });
              b.use(M.brass(), GOLD);
              for (let k = 0; k < 4; k++) b.sphere(q * 0.45, 0.155 + k * 0.2, 0.247, 0.01, 0.01, 0.01, 7, 5);
              b.use(M.wood(), '#6a4430');
            }
            b.col('#90603e');
            b.box(0, 0.86, 0.0, 1.2, 0.035, 0.54, { r: 0.008 });
            b.col('#6a4430');
            for (const q of [1, -1]) b.box(q * 0.59, 0.89, -0.02, 0.018, 0.06, 0.48);
            b.box(0, 0.89, -0.255, 1.2, 0.09, 0.018);
            b.solid(0, 0, 0, 1.2, 0.95, 0.54);
            /* a name on brass */
            b.push().t(0, 0.8, 0.0);
            b.box(0, -0.02, 0.2, 0.62, 0.075, 0.03);
            art.pic(b, his ? 'ap' : 'lp', 0, 0.018, 0.2155, 0.085);
            b.pop();
            /* the rack over it */
            b.use(M.wood(), '#6a4430');
            b.box(0, 1.24, -0.235, 1.16, 0.02, 0.13);
            b.box(0, 1.52, -0.235, 1.16, 0.02, 0.13);
            for (let k = 0; k <= 4; k++) b.box(-0.57 + k * 0.285, 1.24, -0.235, 0.018, 0.3, 0.13);
            /* the lamp */
            b.use(M.dull(), '#26463a');
            b.cyl(-0.42, 0.895, -0.16, 0.06, 0.05, 0.022, 14);
            b.tube(
              [
                [-0.42, 0.91, -0.16],
                [-0.43, 1.12, -0.17],
                [-0.36, 1.24, -0.08],
                [-0.24, 1.25, -0.01],
              ],
              0.0065,
              6,
            );
            b.push().t(-0.2, 1.215, 0.015).rz(-0.35).rx(0.12);
            b.lathe(
              0,
              0,
              0,
              [
                [0.075, -0.03],
                [0.066, 0.0],
                [0.034, 0.036],
                [0.018, 0.042],
              ],
              14,
            );
            b.lathe(
              0,
              0,
              0,
              [
                [0.018, 0.04],
                [0.032, 0.034],
                [0.064, -0.002],
                [0.073, -0.031],
              ],
              14,
            );
            lum(b, his ? L.bench : L.luc, '#ffe6b4', 1.7);
            b.sphere(0, -0.006, 0, 0.026, 0.03, 0.026, 10, 8);
            b.pop();
            const p = b.world(-0.17, 1.16, 0.03),
              q = S.light(0, 0, 0, '#ffd69a', 2.6, 2.6, his ? {} : { on: false });
            q.p.copy(p);
            lamps[his ? 'bench' : 'luc'] = q;
            const y = 0.896;
            if (his) {
              /* he can find everything. Nobody else can */
              b.use(M.cloth(), '#3c6a4c');
              b.box(0.06, y, 0.06, 0.5, 0.005, 0.34);
              b.use(M.brass(), GOLD);
              for (let k = 0; k < 22; k++) {
                const r = R.r(0.006, 0.024);
                b.cyl(0.06 + R.r(-0.22, 0.22), y + 0.005 + R() * 0.004, 0.06 + R.r(-0.14, 0.14), r, r, 0.002, 10);
              }
              b.use(M.wood(), '#8a5a38');
              b.box(0.42, y, 0.08, 0.17, 0.03, 0.22, { r: 0.004 });
              b.use(M.chrome(), '#b8b8b0');
              for (let k = 0; k < 7; k++) b.bar(0.36 + k * 0.02, y + 0.028, -0.0, 0.36 + k * 0.02 + 0.004, y + 0.03, 0.15, 0.0028, 4);
              /* a jar over something that must not hear him sneeze */
              b.use(M.brass(), GOLD);
              b.cyl(-0.24, y, 0.12, 0.05, 0.05, 0.008, 16);
              b.cyl(-0.24, y + 0.008, 0.12, 0.026, 0.026, 0.014, 14);
              b.use(M.glass(), '#ffffff');
              b.lathe(
                -0.24,
                y + 0.006,
                0.12,
                [
                  [0.044, 0],
                  [0.044, 0.05],
                  [0.03, 0.078],
                  [0.001, 0.088],
                ],
                16,
              );
              b.use(M.gloss(), '#7a3a2c');
              b.cyl(0.5, y, -0.12, 0.036, 0.036, 0.085, 14);
              b.use(M.dull(), '#4a3a28');
              for (let k = 0; k < 6; k++)
                b.bar(
                  0.5 + R.r(-0.02, 0.02),
                  y + 0.02,
                  -0.12 + R.r(-0.02, 0.02),
                  0.5 + R.r(-0.045, 0.045),
                  y + 0.15,
                  -0.12 + R.r(-0.045, 0.045),
                  0.0032,
                  4,
                );
              /* oil, springs, tins, all with writing only he can read */
              for (let k = 0; k < 15; k++) {
                const x = -0.52 + k * 0.076,
                  c = R.pick(['#a83224', '#3a5a7a', '#c8a03c', '#e0d4b4', '#4a6a50', '#8a5a30']);
                b.use(M.paint(), c);
                if (k % 3) b.cyl(x, 1.26, -0.22, 0.026, 0.026, R.r(0.05, 0.12), 10);
                else b.box(x, 1.26, -0.22, 0.05, R.r(0.05, 0.16), 0.07);
              }
              for (let k = 0; k < 9; k++)
                (b.use(M.paint(), R.pick(['#5a3a28', '#3a4a3c', '#6a2c24', '#2c3a4a'])),
                  b.box(-0.5 + k * 0.042, 1.54, -0.225, 0.036, R.r(0.17, 0.23), 0.1));
              b.use(M.wood(), WALNUT);
              b.box(0.25, 1.54, -0.22, 0.2, 0.14, 0.1, { r: 0.006 });
            } else {
              /* wiped. The cloth is folded, the screwdrivers lie in the order of the rainbow */
              b.use(M.cloth(), '#3c6a4c');
              b.box(0.34, y, 0.05, 0.2, 0.02, 0.16, { r: 0.007 });
              b.use(M.wood(), '#c09a62');
              b.box(-0.05, y, -0.1, 0.24, 0.014, 0.09, { r: 0.003 });
              for (let k = 0; k < 7; k++) {
                b.use(M.brass(), GOLD);
                b.bar(-0.14 + k * 0.03, y + 0.018, -0.135, -0.14 + k * 0.03, y + 0.018, -0.07, 0.0036, 6);
                b.use(M.paint(), ['#c8281c', '#e07828', '#e8c040', '#4a8a5a', '#3a6a9a', '#4a3a7a', '#e8e4d8'][k]);
                b.bar(-0.14 + k * 0.03, y + 0.018, -0.145, -0.14 + k * 0.03, y + 0.018, -0.135, 0.0046, 6);
              }
              b.use(M.gloss(), '#c4b890');
              b.cyl(0.5, y, -0.14, 0.033, 0.033, 0.08, 14);
              for (let k = 0; k < 5; k++)
                (b.use(M.paint(), '#d8a030'), b.bar(0.488 + k * 0.006, y + 0.02, -0.14, 0.478 + k * 0.012, y + 0.17, -0.145, 0.0034, 6));
              /* what he keeps for him: a row of the good ones */
              for (const [k, n] of [
                [0, 'forluc'],
                [1, 'forluc2'],
                [2, 'forluc3'],
              ] as [number, string][]) {
                const x = -0.42 + k * 0.29;
                b.use(k === 1 ? M.brass() : M.wood(), k === 1 ? GOLD : [WALNUT, '', EBONY][k]);
                if (k === 1) {
                  b.cyl(x, 1.26, -0.22, 0.055, 0.05, 0.02, 14);
                  b.sphere(x, 1.36, -0.22, 0.06, 0.07, 0.055, 12, 8);
                } else b.box(x, 1.26, -0.23, 0.17, k ? 0.2 : 0.15, 0.09, { r: 0.008 });
                b.push()
                  .t(x + 0.02, 1.3, -0.158)
                  .rz(0.06 - k * 0.07);
                art.pic(b, n, 0, 0, 0, 0.105);
                b.pop();
              }
              at.forluc = b.world(-0.13, 1.32, -0.1);
            }
          });
          shade(b, 3.4, z, 0.6, 1.2, { edge: 0.14 });
          /* a stool */
          const sx = his ? 2.92 : 3.0,
            sz = his ? z + 0.02 : z;
          b.use(M.wood(), '#7a4e32');
          b.cyl(sx, 0.61, sz, 0.17, 0.17, 0.035, 18);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * TAU + 0.78;
            b.bar(sx + Math.sin(a) * 0.19, 0.012, sz + Math.cos(a) * 0.19, sx + Math.sin(a) * 0.12, 0.62, sz + Math.cos(a) * 0.12, 0.014, 6);
          }
          b.tube(
            Array.from({ length: 13 }, (_, k) => [sx + Math.sin((k / 12) * TAU) * 0.168, 0.2, sz + Math.cos((k / 12) * TAU) * 0.168]),
            0.009,
            5,
            false,
          );
          if (his) {
            b.use(M.cloth(), '#6a2c26');
            b.cyl(sx, 0.645, sz, 0.165, 0.15, 0.03, 16);
          }
          b.solid(sx, 0, sz, 0.36, 0.64, 0.36, { nocam: true });
          shade(b, sx, sz, 0.3, 0.3, { edge: 0.12 });
          if (his) seats.push({ p: S.at(sx, 0.675 - 0.46, sz), yaw: S.yaw(PI / 2), off: S.at(sx - 0.5, 0.012, sz) });
          else at.stool = S.at(sx, 0.66, sz);
        });
        /* and the paper that says he may */
        b.use(M.wood(), EBONY);
        b.box(3.725, 1.9, -7.56, 0.02, 0.2, 0.27, { r: 0.005 });
        b.push()
          .t(3.713, 2.0, -7.56)
          .ry(-PI / 2);
        art.pic(b, 'cert', 0, 0, 0, 0.245);
        b.pop();
      }

      // ---------- the works of the depot clock. The first thing they carried out of Old Marrow, and it has not stopped since
      function works() {
        const x = -0.95,
          z = -2.65;
        b.use(M.gloss(), '#26463a');
        for (const s of [1, -1]) {
          for (const q of [1, -1]) {
            b.bar(x + s * 0.4, 0.012, z + q * 0.24, x + s * 0.36, 0.95, z + q * 0.16, 0.022, 7);
            b.box(x + s * 0.4, 0.012, z + q * 0.24, 0.1, 0.03, 0.08, { r: 0.008 });
          }
          b.box(x + s * 0.36, 0.52, z, 0.03, 0.03, 0.36);
          b.box(x + s * 0.36, 0.94, z, 0.036, 0.04, 0.4, { r: 0.006 });
        }
        for (const q of [1, -1]) {
          b.box(x, 0.94, z + q * 0.16, 0.76, 0.04, 0.03, { r: 0.006 });
          b.box(x, 0.52, z + q * 0.18, 0.74, 0.03, 0.026);
        }
        b.use(M.brass(), GOLD);
        for (const s of [1, -1]) for (const q of [1, -1]) b.sphere(x + s * 0.36, 0.995, z + q * 0.16, 0.022, 0.022, 0.022, 9, 7);
        b.bar(x - 0.1, 0.94, z + 0.176, x + 0.1, 0.94, z + 0.176, 0.002, 4);
        b.solid(x, 0, z, 0.86, 1.05, 0.56, { nocam: true });
        shade(b, x, z, 0.7, 0.4, { edge: 0.2 });
        at.works = b.world(x, 0.86, z);
        depot = b.M.clone()
          .multiply(T(x + 0.2, 0.96, z - 0.05))
          .scale(new THREE.Vector3(0.86, 0.86, 0.86));
        /* on a card: where it is from */
        b.push()
          .t(x + 0.06, 0.6, z + 0.198)
          .rx(-0.1);
        const h = (0.25 * art.cells.depot.h) / art.cells.depot.w;
        b.use(M.dull(), '#c8b890');
        b.box(0, -h / 2, -0.003, 0.25, h, 0.004);
        art.pic(b, 'depot', 0, 0, 0, 0.25);
        b.pop();
      }

      // ---------- the window: eight, and a sentence for Sunday
      function front() {
        const K = shelfClock,
          y = 0.55;
        b.use(M.wood(), '#5e3c28');
        b.box(-0.84, y - 0.03, -0.46, 5.4, 0.03, 0.68, { r: 0.006 });
        b.box(-0.84, 0, -0.78, 5.4, y - 0.03, 0.03);
        b.use(M.cloth(), '#6a2a28');
        b.box(-0.84, y, -0.46, 5.36, 0.006, 0.64);
        b.solid(-0.84, 0, -0.46, 5.4, y, 0.68);
        /* steps with the same cloth over them */
        b.box(-2.3, y, -0.5, 1.5, 0.1, 0.3, { r: 0.01 });
        b.box(0.5, y, -0.5, 1.5, 0.1, 0.3, { r: 0.01 });
        const put = (x: number, h: number, z: number, f: () => void, k = 1) => {
          b.push()
            .t(x, y + h, z)
            .ry(R.r(-0.12, 0.12))
            .s(k);
          f();
          b.pop();
        };
        put(-0.9, 0.006, -0.62, () => K.temple(1), 1.45);
        put(-2.75, 0.1, -0.56, () => K.alarm(0), 1.25);
        put(-2.3, 0.1, -0.56, () => K.alarm(4), 1.35);
        put(-1.85, 0.1, -0.56, () => K.alarm(1), 1.25);
        put(0.05, 0.1, -0.56, () => K.alarm(5), 1.25);
        put(0.5, 0.1, -0.56, () => K.alarm(6), 1.35);
        put(0.95, 0.1, -0.56, () => K.alarm(3), 1.25);
        put(1.5, 0.006, -0.6, () => K.hump(0));
        /* watches on cones, seconds from the pavement */
        for (let i = 0; i < 9; i++) {
          const x = -2.95 + i * 0.52;
          if (Math.abs(x + 0.35) < 0.35) continue;
          b.use(M.cloth(), '#e4d8bc');
          b.cyl(x, y, -0.27, 0.05, 0.028, 0.1, 12);
          b.use(M.vinyl(), i % 2 ? '#4a2c1a' : '#1c1a18');
          b.cyl(x, y + 0.055, -0.27, 0.0405, 0.037, 0.018, 12, { cap: false });
          b.use(i % 2 ? M.brass() : M.chrome(), i % 2 ? GOLD : '#c4c0b4');
          b.push()
            .t(x, y + 0.064, -0.234)
            .rx(PI / 2 - 0.2)
            .cyl(0, 0, 0, 0.018, 0.018, 0.007, 12)
            .pop();
          b.use(M.gloss(), '#f0ead8');
          b.push()
            .t(x, y + 0.065, -0.2275)
            .rx(PI / 2 - 0.2)
            .cyl(0, 0, 0, 0.0145, 0.0145, 0.002, 12)
            .pop();
        }
        /* for Sunday */
        b.push()
          .t(-0.42, y + 0.15, -0.24)
          .rx(-0.14);
        art.pic(b, 'window', 0, 0, 0, 0.44);
        b.use(M.dull(), '#c8b890');
        b.pic(0, 0, -0.004, 0.44, 0.275);
        b.push().ry(PI);
        b.pic(0, 0, 0.005, 0.44, 0.275);
        b.pop();
        b.pop();
        lamps.window = S.light(-0.85, 2.45, -0.75, '#ffd9a0', dark || v === 'dusk' ? 3.4 : 1.4, 3.6, { on: lit });
        /* gold on the glass */
        b.push().t(-0.83, 2.42, -0.012);
        b.use(leaf());
        b.pic(0, 0, 0, 2.6, 0.42);
        b.pop();
        /* when to come */
        b.push().t(1.72, 1.36, -0.016);
        art.pic(b, 'hours', 0, 0, 0, 0.24);
        b.pop();
        /* the first of them all, over the place where a poster would go */
        here(-3.725, 2.28, -1.18, PI / 2, () => round('station', 0.24, { c: '#2c2a28', sec: true, off: 0 }));
        /* an umbrella stand: two umbrellas that were left while somebody waited */
        b.use(M.brass(), '#a8803c');
        b.lathe(
          3.45,
          0.012,
          -4.35,
          [
            [0.1, 0],
            [0.115, 0.42],
            [0.11, 0.42],
            [0.095, 0.01],
            [0.001, 0.01],
          ],
          16,
        );
        for (const [q, c] of [
          [1, '#1c1c20'],
          [-1, '#5a2a30'],
        ] as [number, string][]) {
          b.use(M.cloth(), c);
          b.tube(
            [
              [3.45 + q * 0.03, 0.04, -4.35],
              [3.45 + q * 0.07, 0.72, -4.35 - q * 0.03],
            ],
            (t) => 0.012 + 0.018 * Math.sin(t * 2.6),
            7,
          );
          b.use(M.wood(), '#8a5a34');
          b.tube(
            [
              [3.45 + q * 0.07, 0.72, -4.35 - q * 0.03],
              [3.45 + q * 0.075, 0.82, -4.35 - q * 0.035],
              [3.45 + q * 0.1, 0.86, -4.35 - q * 0.035],
              [3.45 + q * 0.125, 0.83, -4.35 - q * 0.035],
            ],
            0.009,
            6,
          );
        }
        b.solid(3.45, 0, -4.35, 0.24, 0.6, 0.24, { nocam: true });
      }
    },
  );
  const o = S.obj as PeltierObj;
  lights(lamps.front, meshOf(S, L.front));
  lights(lamps.back, meshOf(S, L.back));
  lights(lamps.long, meshOf(S, L.long));
  lights(lamps.bench, meshOf(S, L.bench));
  lights(lamps.luc, meshOf(S, L.luc));
  lights(lamps.show, meshOf(S, L.show));

  // ---------- everything that runs
  const make = (f: (b: Builder) => void, x = 0, y = 0, z = 0, yaw = 0) => {
    const b = new Builder();
    b.cast = false;
    f(b);
    const g = b.build() as THREE.Object3D;
    g.traverse((m: any) => ((m.matrixAutoUpdate = true), (m.castShadow = false)));
    return part(S, x, y, z, yaw, g);
  };
  const n = faces.length;
  o.count = n - (twin >= 0 ? 1 : 0);
  const enamel = mat(null, { rough: 0.4, key: 'ahand' }),
    hour = many(
      w,
      S,
      enamel,
      n,
      (b) => {
        b.prism(
          [
            [-0.035, -0.12],
            [0.035, -0.12],
            [0.028, 0.3],
            [0.075, 0.36],
            [0, 0.52],
            [-0.075, 0.36],
            [-0.028, 0.3],
          ],
          0.012,
          0.03,
        );
      },
      'hours',
    ),
    minute = many(
      w,
      S,
      enamel,
      n,
      (b) => {
        b.prism(
          [
            [-0.026, -0.17],
            [0.026, -0.17],
            [0.02, 0.5],
            [0.036, 0.56],
            [0, 0.8],
            [-0.036, 0.56],
            [-0.02, 0.5],
          ],
          0.034,
          0.05,
        );
      },
      'minutes',
    ),
    ticking = faces.map((f, i) => (f.sec ? i : -1)).filter((i) => i >= 0),
    second = many(
      w,
      S,
      enamel,
      ticking.length,
      (b) => {
        b.col('#c8301c');
        b.box(0, -0.2, 0.058, 0.02, 1.05, 0.008);
        b.push()
          .t(0, 0, 0.055)
          .rx(PI / 2)
          .cyl(0, 0, 0, 0.05, 0.05, 0.014, 10)
          .pop();
      },
      'seconds',
    );
  const col = new THREE.Color();
  faces.forEach((f, i) => {
    hour.setColorAt(i, col.set(f.ink));
    minute.setColorAt(i, col.set(f.ink));
  });
  if (depot) swings.push({ m: depot, n: 11, amp: 0.1, on: 1 });
  const pend = many(
      w,
      S,
      M.brass(),
      swings.length,
      (b) => {
        b.col('#a88040');
        b.box(0, -0.9, 0, 0.016, 0.9, 0.006);
        b.col('#e8b858');
        b.push()
          .t(0, -0.9, -0.014)
          .rx(PI / 2);
        rod(b, 0, 0, 0, 0.125, 0.125, 0.026, 18);
        b.pop();
        b.col('#f4d080');
        b.push()
          .t(0, -0.9, 0.011)
          .rx(PI / 2)
          .cyl(0, 0, 0, 0.07, 0.06, 0.006, 14)
          .pop();
      },
      'pendulums',
    ),
    bird = many(
      w,
      S,
      M.paint(),
      birds.length,
      (b) => {
        b.col('#e8d8b0');
        b.sphere(0, 0, 0, 0.0115, 0.0125, 0.022, 8, 6);
        b.sphere(0, 0.013, 0.014, 0.0095, 0.0095, 0.0095, 8, 6);
        b.col('#c8482c');
        b.cyl(0, 0.0, -0.05, 0.004, 0.004, 0.001, 4);
        b.push()
          .t(0, 0.0125, 0.0225)
          .rx(PI / 2)
          .cyl(0, 0, 0, 0.0035, 0.0002, 0.011, 5)
          .pop();
        b.col('#5a6a7a');
        for (const q of [1, -1]) b.box(q * 0.0115, -0.004, -0.004, 0.003, 0.012, 0.024);
      },
      'birds',
    ),
    door = many(w, S, M.wood(), birds.length, (b) => (b.col('#b08050'), b.box(0.021, -0.023, 0, 0.042, 0.046, 0.004)), 'doors');
  const X = new THREE.Matrix4(),
    Y = new THREE.Matrix4(),
    Z = new THREE.Matrix4();
  /** how far back everything has been turned (one hour, on Sunday) */
  let back = 0;
  const turnBack = new Ease((k) => (back = -3600 * k), 1.1);
  /** the hands of the one that has stopped: ten past two, since April */
  const STOP = 2 * 3600 + 600,
    wind = new Ease(() => {}, 1.5);
  const of = (i: number) => {
    const f = faces[i];
    if (i === corner) return time + o.wrong.off;
    if (i === stopped) return wind.k >= 1 ? time + back : lerp(STOP, STOP + ((((time + back - STOP) % 43200) + 43200) % 43200), wind.k);
    return time + f.off + back;
  };
  const hands = () => {
    for (let i = 0; i < n; i++) {
      const f = faces[i],
        s = of(i);
      hour.setMatrixAt(i, X.multiplyMatrices(f.m, Y.makeRotationZ((-f.dir * s * TAU) / 43200)));
      minute.setMatrixAt(i, X.multiplyMatrices(f.m, Y.makeRotationZ((-f.dir * s * TAU) / 3600)));
    }
    hour.instanceMatrix.needsUpdate = minute.instanceMatrix.needsUpdate = true;
  };

  // ---------- the time in here
  let time = 0,
    run = 0,
    goal = 0,
    wears: Day3 = 'mon',
    fresh = true,
    last = -1,
    phase = 0,
    t0 = -1;
  o.wrong = { p: at.corner, card: at.wait, off: -3600 };
  Object.defineProperty(o, 'time', { get: () => time, set: (x: number) => void ((time = x), (last = -1)), configurable: true });
  o.set = (h, m, s = 0) => {
    run = time = h * 3600 + m * 60 + s;
    fresh = false;
    last = -1;
  };
  o.back = (sec = 6) => {
    turnBack.rate = 6 / sec;
    turnBack.go(1);
  };
  o.beat = () => ((phase % 12) + 12) % 12;

  // ---------- striking
  let todo: { t: number; f: () => void }[] = [],
    since = 0;
  const beep = () =>
    snd(at.drawer, 0.16, (d, t) => {
      for (const q of [0, 0.16]) A.osc(d, t + q, 2048, 0.07, 0.5, { ty: 'square', a: 0.002 } as any);
    });
  const one = (q: Voice) => {
    if (q.bird !== undefined) call(q.bird, 0.8);
    else chime(q.kind, q.p, q.v, q.r);
  };
  function call(i: number, vol = 1) {
    const k = birds[i];
    k.t = 0.86;
    snd(k.p, 0.42 * vol, (d, t) => A.nz(d, t, 0.03, 0.4, { f: 2200, q: 1.4 }));
    chime('cuckoo', k.p, 0.5 * vol, k.r, 0.09);
  }
  o.strike = (k, half) => {
    since = 0;
    todo = [];
    let end = 0;
    for (const q of voices) {
      let t = q.off;
      const m = half ? (q.half ? 1 : 0) : k;
      for (let i = 0; i < m; i++, t += q.gap) todo.push({ t, f: () => one(q) });
      end = Math.max(end, t);
    }
    /* and when everybody has finished: the corner, an hour behind and in no hurry */
    let t = end + 1.6;
    if (o.wrong.off) {
      const m = half ? 1 : ((k + 10) % 12) + 1;
      for (let i = 0; i < m; i++, t += 2.1) todo.push({ t, f: () => chime('gong', at.corner, 0.6, 0.67) });
    }
    /* and the one in the drawer, which has never been wrong */
    t += 0.4;
    todo.push({ t, f: beep });
    todo.sort((a, b) => a.t - b.t);
    return t;
  };

  // ---------- small parts that move by themselves
  const eyes = make((b) => {
    b.use(M.gloss(), '#14110e');
    for (const q of [1, -1])
      b.push()
        .t(q * 0.042, 0.086, 0.0485)
        .rx(PI / 2)
        .cyl(0, 0, 0, 0.0155, 0.0155, 0.002, 12)
        .pop();
  });
  const eye0 = S.at(3.725, 1.72, -1.32);
  eyes.position.copy(eye0);
  eyes.rotation.y = S.yaw(-PI / 2);
  const spin = make((b) => {
    b.use(M.brass(), '#e8b858');
    b.cyl(0, 0.0, 0, 0.0022, 0.0022, 0.1, 5);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      b.sphere(Math.sin(a) * 0.036, 0, Math.cos(a) * 0.036, 0.0135, 0.0135, 0.0135, 9, 7);
      b.bar(0, 0, 0, Math.sin(a) * 0.036, 0, Math.cos(a) * 0.036, 0.0022, 4);
    }
  });
  spin.position.copy(at.year).add(new THREE.Vector3(0, -0.035, 0));
  /* wheels: [x, y, z, radius, teeth, turns in twelve seconds] */
  const wheel = (r: number, t: number, z: number) => (b: Builder) => {
    b.use(M.brass(), GOLD);
    b.push()
      .t(0, 0, z)
      .rx(PI / 2);
    b.lathe(
      0,
      0,
      0,
      [
        [r * 0.8, 0],
        [r * 0.97, 0],
        [r * 0.97, 0.016],
        [r * 0.8, 0.016],
        [r * 0.8, 0],
      ],
      28,
    );
    rod(b, 0, -0.012, 0, r * 0.16, r * 0.16, 0.04, 12);
    b.pop();
    for (let i = 0; i < 5; i++)
      b.push()
        .rz((i / 5) * TAU)
        .box(0, r * 0.12, z + 0.008, r * 0.09, r * 0.72, 0.01)
        .pop();
    for (let i = 0; i < t; i++)
      b.push()
        .rz((i / t) * TAU)
        .box(0, r * 0.95, z + 0.008, r * 0.055, r * 0.09, 0.015)
        .pop();
    b.use(M.chrome(), '#a8a8a0');
    b.push()
      .t(0, 0, -0.13)
      .rx(PI / 2);
    rod(b, 0, 0, 0, 0.008, 0.008, 0.27, 7);
    b.pop();
  };
  const WX = -0.95,
    WZ = -2.65,
    train: [THREE.Object3D, number][] = [
      [make(wheel(0.25, 36, 0.07), WX - 0.12, 0.74, WZ), 1 / 12],
      [make(wheel(0.13, 20, 0.07), WX + 0.255, 0.79, WZ), -36 / 20 / 12],
      [make(wheel(0.16, 24, -0.06), WX + 0.02, 0.97, WZ), -1 / 5],
      [make(wheel(0.1, 30, 0.02), WX + 0.2, 1.0, WZ), 11 / 24],
    ];
  /* the clock on the counter's year is a slow one: once round and back in eight seconds */

  // ---------- things that come and go
  const drawerBox = make((b) => {
    b.use(M.wood(), '#6e4630');
    b.box(0, 0, 0.011, 0.5, 0.11, 0.022, { r: 0.005 });
    b.box(0, 0.012, -0.17, 0.47, 0.008, 0.34);
    for (const q of [1, -1]) b.box(q * 0.235, 0.012, -0.17, 0.01, 0.075, 0.34);
    b.box(0, 0.012, -0.335, 0.47, 0.075, 0.01);
    b.use(M.cloth(), '#2f4a38');
    b.box(0, 0.02, -0.17, 0.46, 0.006, 0.32);
    b.use(M.brass(), GOLD);
    b.tube(
      [
        [-0.04, 0.055, 0.02],
        [-0.034, 0.05, 0.04],
        [0.034, 0.05, 0.04],
        [0.04, 0.055, 0.02],
      ],
      0.0045,
      6,
    );
    const r = rng(7);
    for (let i = 0; i < 7; i++) {
      const x = -0.18 + (i % 4) * 0.12,
        z = -0.09 - Math.floor(i / 4) * 0.14;
      b.use(i % 3 === 1 ? M.chrome() : M.brass(), i % 3 === 1 ? '#c0bcb0' : GOLD);
      b.cyl(x, 0.026, z, 0.025, 0.024, 0.009, 14);
      b.use(M.gloss(), '#f0ead8');
      b.cyl(x, 0.0352, z, 0.0205, 0.0205, 0.0008, 14);
      art.flat(b, i % 2 ? 'tag' : 'tag2', x + 0.02, 0.029, z + 0.05, 0.062, r.r(-0.5, 0.5));
    }
  });
  const DX = -1.09,
    DY = 0.86;
  drawerBox.position.copy(S.at(DX, DY - 0.05, CZ + 0.335));
  at.drawer = S.at(DX, DY, CZ + 0.4);
  const out = S.at(0, 0, 1).sub(S.at(0, 0, 0)),
    home0 = drawerBox.position.clone(),
    drawer = new Ease((k) => drawerBox.position.copy(home0).addScaledVector(out, k * 0.27), 8);
  const letter = make((b) => {
    b.use(M.dull(), '#e8dfc8');
    b.box(0, 0, 0, 0.168, 0.0035, 0.096, { r: 0.0012 });
    art.flat(b, 'letter', 0, 0.0039, 0, 0.166);
  });
  letter.position.copy(at.lens).setY(S.at(0, TOP + 0.001, 0).y);
  letter.rotation.y += 0.06;
  const lotPic = make((b) => {
    b.use(M.dull(), '#f0ece0');
    b.box(0, 0, 0, 0.128, 0.0012, 0.094);
    art.flat(b, 'lot', 0, 0.0016, 0, 0.127);
  });
  lotPic.position.copy(letter.position);
  lotPic.rotation.y -= 0.05;
  const list = make((b) => {
    b.use(M.dull(), '#e8dcc0');
    b.box(0, -0.24, 0.002, 0.36, 0.46, 0.003);
    art.pic(b, 'list', 0, -0.01, 0.0045, 0.355);
    b.use(M.brass(), GOLD);
    b.sphere(0, 0.205, 0.006, 0.006, 0.006, 0.004, 7, 5);
  });
  list.position.copy(S.at(-0.24, 1.72, BACK + 0.29));
  const four = make((b) => {
    b.use(M.cloth(), '#7a2a28');
    b.box(0, 0, 0, 0.34, 0.006, 0.15, { r: 0.0025 });
    for (let i = 0; i < 4; i++) {
      const x = -0.12 + i * 0.08;
      b.use(M.vinyl(), ['#4a2c1a', '#1c1a18', '#7a4a28', '#5a2a24'][i]);
      b.box(x, 0.006, 0, 0.017, 0.003, 0.125);
      b.use(i % 2 ? M.chrome() : M.brass(), i % 2 ? '#c4c0b4' : GOLD);
      b.cyl(x, 0.007, 0, 0.019, 0.018, 0.008, 14);
      b.use(M.gloss(), ['#f0ead8', '#26282c', '#e8dcb8', '#e0e8dc'][i]);
      b.cyl(x, 0.0152, 0, 0.0155, 0.0155, 0.0008, 14);
      b.use(M.dull(), i === 1 ? '#e8dcb8' : '#1c1814');
      b.push().t(x, 0.0166, 0).ry([0.3, 1.5, -0.9, 2.6][i]);
      b.box(0, 0, 0.004, 0.0014, 0.0005, 0.0105);
      b.box(0.003, 0, 0, 0.0075, 0.0005, 0.0014);
      b.pop();
    }
  });
  four.position.copy(S.at(0.76, TOP + 0.001, CZ + 0.22));
  const apron = make((b) => {
    /* flat, square, a crease down the middle and two across: nobody has worn it since it was ironed */
    b.use(M.cloth(), '#f4f0e4');
    b.surf(
      8,
      10,
      (u, q) => {
        const x = (u - 0.5) * 2,
          top2 = q > 0.72,
          W = top2 ? 0.15 : 0.15 + 0.13 * Math.min(1, (0.72 - q) / 0.06),
          fold =
            0.004 * Math.exp(-Math.pow(x / 0.06, 2)) +
            0.0035 * (Math.exp(-Math.pow((q - 0.36) / 0.02, 2)) + Math.exp(-Math.pow((q - 0.7) / 0.02, 2)));
        return [x * W, -0.98 + q * 0.98, 0.012 + fold + 0.006 * Math.cos(x * 3) * (1 - q)];
      },
      { shade: (u, q) => 1 - 0.06 * Math.exp(-Math.pow((u - 0.5) / 0.03, 2)) - 0.05 * Math.exp(-Math.pow((q - 0.36) / 0.02, 2)) },
    );
    b.col('#e4ddc8');
    b.box(0, -0.52, 0.02, 0.3, 0.2, 0.004);
    b.tube(
      [
        [-0.13, -0.004, 0.012],
        [-0.05, 0.055, 0.014],
        [0, 0.068, 0.016],
        [0.05, 0.055, 0.014],
        [0.13, -0.004, 0.012],
      ],
      0.005,
      5,
      false,
    );
    for (const q of [1, -1]) b.box(q * 0.262, -0.66, 0.012, 0.018, 0.37, 0.003);
    art.pic(b, 'luc', 0, -0.13, 0.0185, 0.11);
  });
  apron.position.copy(S.at(2.75, 1.82, BACK + 0.05));
  /* what lies on the second bench when somebody sits there again */
  const busy = make((b) => {
    const r = rng(28);
    b.use(M.cloth(), '#3c6a4c');
    b.box(0.02, 0, 0.1, 0.46, 0.005, 0.3);
    b.use(M.brass(), GOLD);
    for (let k = 0; k < 16; k++) {
      const q = r.r(0.006, 0.026);
      b.cyl(0.02 + r.r(-0.19, 0.19), 0.005 + r() * 0.004, 0.1 + r.r(-0.12, 0.12), q, q, 0.002, 10);
    }
    b.use(M.gloss(), '#e8e0cc');
    b.cyl(-0.33, 0, 0.12, 0.04, 0.036, 0.09, 14);
    b.use(M.gloss(), '#26262a');
    b.box(0.3, 0, 0.17, 0.06, 0.012, 0.2, { r: 0.004 });
  });
  busy.position.copy(S.at(3.46, 0.012 + 0.896, -8.2));
  busy.rotation.y = S.yaw(-PI / 2);
  busy.visible = false;
  const receiver = make((b) => {
    b.use(M.gloss(), '#1a1a1c');
    b.tube(
      [
        [-0.095, 0.028, 0],
        [-0.05, 0.042, 0],
        [0.05, 0.042, 0],
        [0.095, 0.028, 0],
      ],
      0.0125,
      8,
    );
    for (const q of [1, -1]) b.cyl(q * 0.092, -0.004, 0, 0.026, 0.021, 0.032, 12);
  });
  const rest = S.at(1.45, TOP + 0.122, CZ - 0.06).add(S.at(0.006, 0, -0.035).sub(S.at(0, 0, 0)));
  receiver.position.copy(rest);
  receiver.rotation.y = S.yaw(-0.16);
  const cat = herring(w, S, -3.5, 0.89, -3.86, 0);
  const reg = till(w, S, -1.15, TOP + 0.002, CZ - 0.255, { W: 0.385, D: 0.36, H: 0.086, col: '#5a3622', bell: false });

  // ---------- once a frame
  let gossip: { t: number; i: number }[] = [],
    still = 0,
    ringing = false,
    ringT = 0;
  const was = new THREE.Vector3();
  let inside: { all: ReturnType<typeof bed>; corner: ReturnType<typeof bed> } | null = null;
  alive(w, S, (dt) => {
    const c = A.c,
      into = w.here?.n === S.id;
    /* when somebody comes in, it is twenty seconds to */
    if (into && fresh) {
      fresh = false;
      time = goal - 20;
      run = time;
    }
    run += dt;
    const before = time;
    if (into || time > goal - 19) time += dt;
    phase = inside && c && t0 >= 0 ? c.currentTime - t0 : phase + dt;
    /* the hour, the half */
    const e = Math.floor(time / 1800);
    if (into && e !== Math.floor(before / 1800) && time - before < 5) o.strike(Math.floor((time / 3600 + 11.99) % 12) + 1 || 12, e % 2 === 1);
    since += dt;
    while (todo.length && todo[0].t <= since) {
      const f = todo.shift()!.f;
      if (into) f();
    }
    turnBack.tick(dt);
    wind.tick(dt);
    drawer.tick(dt);
    const moving = turnBack.k !== turnBack.to || wind.k !== wind.to;
    if (moving || Math.floor(time) !== last) {
      last = Math.floor(time);
      hands();
    }
    ticking.forEach((i, k) => {
      const f = faces[i],
        t = (i === corner ? run : run + f.off) + 60,
        /* once a second, and it arrives at once */
        s = Math.floor(t) + Math.min(1, (t % 1) * 14);
      second.setMatrixAt(k, X.multiplyMatrices(f.m, Y.makeRotationZ((-f.dir * s * TAU) / 60)));
    });
    second.instanceMatrix.needsUpdate = true;
    swings.forEach((q, i) => {
      if (i === stoppedSwing) q.on = lerp(q.on, o.top.running ? 1 : 0, 1 - Math.exp(-dt * 0.8));
      pend.setMatrixAt(i, X.multiplyMatrices(q.m, Y.makeRotationZ(q.amp * q.on * Math.sin((phase * PI * q.n) / 12))));
    });
    pend.instanceMatrix.needsUpdate = true;
    let flew = false;
    birds.forEach((q, i) => {
      const to = q.t > 0 ? 1 : 0;
      if (q.t > 0) q.t -= dt;
      if (q.k === to && last >= 0 && !flew && to === 0) return;
      flew = true;
      q.k += clamp(to - q.k, -dt * 7, dt * 9);
      /* out it comes, bows twice */
      const bow = to ? 0.28 * Math.max(0, Math.sin((0.86 - q.t) * 14)) : 0;
      bird.setMatrixAt(i, X.multiplyMatrices(q.m, Y.makeTranslation(0, 0, -0.035 + q.k * 0.085)).multiply(Z.makeRotationX(bow)));
      door.setMatrixAt(i, X.multiplyMatrices(q.m, Y.makeTranslation(-0.021, 0, 0.043)).multiply(Z.makeRotationY(-q.k * 2)));
      bird.instanceMatrix.needsUpdate = door.instanceMatrix.needsUpdate = true;
    });
    for (const q of [...gossip])
      if ((q.t -= dt) <= 0) {
        gossip.splice(gossip.indexOf(q), 1);
        call(q.i, 0.8);
      }
    /* the owl: left, right, left, and once in a while it looks at you */
    const eye = Math.sign(Math.sin((phase * PI * 20) / 12)),
      P = E.player.pos;
    o.owl.look = lerp(o.owl.look, eye, 1 - Math.exp(-dt * 26));
    eyes.position.copy(eye0).add(S.at(0, 0, o.owl.look * 0.0105).sub(S.at(0, 0, 0)));
    spin.rotation.y = Math.sin((phase * TAU) / 8) * 3.6;
    for (const [g, k] of train)
      g.rotation.z = k * (Math.floor((phase * 11) / 12) + Math.min(1, (((((phase * 11) / 12) % 1) + 1) % 1) * 5)) * (12 / 11) * 0.52;
    /* stand still, and the shop starts to think aloud */
    const v2 = Math.hypot(P.x - was.x, P.z - was.z) / Math.max(dt, 1e-3);
    was.copy(P);
    still = v2 < 0.15 ? still + dt : Math.max(0, still - dt * 4);
    if (still > 3) still = 3;
    const k = clamp((still - 0.7) / 1.8);
    inside?.all.vol(0.34 + 0.66 * k, 0.3);
    inside?.corner.vol(0.35 + 0.65 * k, 0.3);
    if (ringing && (ringT -= dt) <= 0) {
      ringT = 4;
      snd(at.phone, 0.4, (d, t) => {
        for (let i = 0; i < 26; i++) A.bellAt(d, t + i * 0.052, 1180 + (i % 2) * 260, 0.09, 0.16, false);
      });
    }
  });
  whileIn(w, S, () => {
    t0 = A.c!.currentTime;
    inside = {
      all: bed('clocks', 12, think, { v: 0.3, from: 0, bus: 'amb' }),
      corner: bed('corner', 12, slow, { v: 0.4, from: 0, p: at.corner, ref: 1.5, bus: 'amb' }),
    };
    return () => {
      inside?.all.stop(0.2);
      inside?.corner.stop(0.2);
      inside = null;
      t0 = -1;
      todo = [];
    };
  });

  // ---------- marks
  S.mark('counter', -0.15, -6.24, 0);
  S.mark('till', -0.15, -4.55, PI);
  S.mark('a', -0.95, -3.45, 0);
  S.mark('b', -2.6, -8.1, -PI * 0.78);
  S.mark('c', -2.7, -3.9, -PI / 2);
  S.mark('work', -1.06, -8.42, PI);
  S.mark('ladder', LX, BACK + 1.45, PI);
  S.mark('luc', 2.5, -8.2, PI / 2);
  S.mark('window', -0.83, 1.0, PI);
  seats.forEach((q, i) => {
    const p = q.p;
    w.mark(`peltier.seat${i + 1}`, p.x, p.z, q.yaw, p.y);
  });

  Object.assign(o, {
    top: {
      p: at.top,
      foot: S.at(LX, 0.012, BACK + 1.45),
      yaw: S.yaw(PI),
      at: (k: number) => S.at(LX, 0.012 + k * 1.3, lerp(BACK + 1.4, BACK + 0.93, k)),
      running: false,
      push() {
        if (o.top.running) return;
        o.top.run(true);
        setFlag('peltier.top', wears);
        chime('rod', at.top, 0.3, 1.5);
      },
      run(on: boolean) {
        o.top.running = on;
        wind.go(on ? 1 : 0);
        if (!on) wind.k = 0;
      },
    },
    cuckoos: {
      at: birds.map((q) => q.p),
      call: (i: number) => call(i),
      gossip(i: number) {
        call(i);
        const p = birds[i].p;
        gossip = birds
          .map((q, k) => ({ d: q.p.distanceTo(p), i: k }))
          .filter((q) => q.i !== i)
          .sort((a, c) => a.d - c.d)
          .slice(0, 5)
          .map((q, k) => ({ t: 1.1 + k * 0.62 + (k > 2 ? 0.7 : 0), i: q.i }));
      },
    },
    owl: { p: at.owl, look: 1 },
    works: at.works,
    drawer: { p: at.drawer, out: drawer, beep },
    glass: at.glass,
    letter: { p: at.lens, show: (on: boolean) => (letter.visible = on) },
    lot: { p: at.lens, show: (on: boolean) => (lotPic.visible = on) },
    four: { p: four.position.clone(), show: (on: boolean) => (four.visible = on), take: () => ((four.visible = false), four.clone()) },
    phone: {
      p: at.phone,
      get ringing() {
        return ringing;
      },
      up: (on: boolean) => (receiver.visible = !on),
      ring: (on: boolean) => ((ringing = on), (ringT = 0)),
      ting: () => snd(at.spoon, 0.5, (d, t) => [1, 2.76, 5.4].forEach((k, i) => A.osc(d, t, 1480 * k, 1.3 / (i + 1), 0.4 / (i + 1), { a: 0.001 }))),
    },
    ledger: at.ledger,
    list: { p: S.at(-0.24, 1.72, BACK + 0.35), show: (on: boolean) => (list.visible = on) },
    apron: { p: S.at(2.75, 1.45, BACK + 0.15), show: (on: boolean) => (apron.visible = on) },
    stool: at.stool,
    forluc: at.forluc,
    photo: at.photo,
    dont: at.dont,
    home(on: boolean) {
      lamps.luc.on = on;
      apron.visible = !on;
      busy.visible = on;
      o.top.run(on || !!flag('peltier.top'));
      wind.k = wind.to;
      o.wrong.off = on ? 0 : -3600;
      last = -1;
    },
    cat,
    till: reg,
    lamps,
    posters: { window: { p: S.at(1.18, 1.62, -0.012), yaw: S.yaw(0) }, inside: { p: S.at(-3.715, 1.62, -1.18), yaw: S.yaw(PI / 2) } },
    seats,
    shots: {
      counter: [S.at(0.7, 1.5, -3.9), S.at(-0.2, 1.35, -6.2)],
      armand: [S.at(0.35, 1.45, -5.0), S.at(-0.15, 1.52, -6.24)],
      long: [S.at(-0.6, 1.35, -6.3), S.at(-1.1, 1.25, BACK)],
      corner: [S.at(-2.2, 1.45, -7.6), S.at(-3.4, 1.45, BACK + 0.4)],
      cuckoos: [S.at(-1.4, 1.5, -2.2), S.at(-3.7, 1.7, -4.4)],
      benches: [S.at(1.3, 1.6, -6.5), S.at(3.3, 1.15, -8.0)],
      apron: [S.at(1.5, 1.5, -7.4), S.at(2.75, 1.35, BACK)],
      room: [S.at(2.6, 1.65, -1.0), S.at(-1.4, 1.2, -6.6)],
    },
    dress(d: Day3) {
      const D = today(w, d);
      wears = d;
      /* on Saturday at one o'clock they all strike once, and then the one in the corner strikes twelve */
      goal = 3600 * (v === 'day' && d === 'sat' ? 13 : NEXT[v]);
      time = goal - 20;
      fresh = true;
      last = -1;
      /* the writers may already have laid Wednesday's letter in front of him */
      letter.visible = d !== 'mon' && D !== 'week' && !w.obj.greenBay && !(d === 'sat' && flag('peltier.letter'));
      lotPic.visible = d === 'sat' && !!flag('peltier.letter');
      list.visible = d === 'sat' && D !== 'week';
      four.visible = d === 'sat' && D !== 'week' && !flag('peltier.four');
      art.again('window', inWindow(D === 'week'));
      /* after Sunday it was right all along */
      o.wrong.off = D === 'week' ? 0 : -3600;
      cat.show(d === 'wed');
      o.top.run(!!flag('peltier.top'));
      wind.k = wind.to;
      if (stoppedSwing >= 0) swings[stoppedSwing].on = o.top.running ? 1 : 0;
    },
  });
  o.dress(dressed(w.obj.day));
  photograph(w, S);
  return S;
}

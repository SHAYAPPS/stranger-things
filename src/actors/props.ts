// Things people hold, and how a hand closes round each of them.
// Shapes: the origin is the middle of the grip; a handle runs along y and comes out of the fist on the thumb's side. `GRIP` says where a shape differs from that.
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { PI, TAU, lerp, rng } from '../core/util';
import { bodyMaterial, geometry, lump, pack, whiteTex, type Pack } from './body';
export interface Grip {
  /** the middle of the grip in the thing's own space */ at?: number[];
  /** how it is turned in the fist (radians, x y z) */ rot?: number[];
  /** how thick it is where the hand closes, in metres. The fingers close as far as that lets them */ r?: number;
  /** a shape of the hand instead (see SHAPES in limbs.ts) */ hand?: string;
  /** lies on the open hand: its y away from the palm, its z towards the fingertips */ flat?: boolean;
  /** held between thumb and finger, its y away from the paper */ pen?: boolean;
  /** hangs straight down whatever the hand does: a lantern, a bucket */ hang?: boolean;
}
export const GRIP: Record<string, Grip> = {
  torch: { at: [0, 0, -0.035], rot: [-PI / 2, 0, 0], r: 0.018 },
  micro: { at: [0, 0, -0.005], rot: [-PI / 2, 0, 0], r: 0.013 },
  deck: { at: [0.012, -0.112, 0.02], rot: [0, PI / 2, 0], flat: true, hand: 'tray' },
  phone: { r: 0.016 },
  mic: { at: [0, -0.035, 0], r: 0.015 },
  bell: { at: [0, -0.045, 0], r: 0.013 },
  lantern: { at: [0, -0.01, 0], r: 0.008, hang: true },
  loop: { at: [0, -0.02, 0], r: 0.017 },
  key: { at: [0, -0.005, 0.02], pen: true, hand: 'pinch' },
  book: { at: [0.09, -0.12, 0.03], rot: [-PI / 2, 0, 0], hand: 'clasp' },
  fork: { at: [0, -0.035, 0], hand: 'pinch' },
  mug: { at: [0, -0.008, 0.03], r: 0.037 },
  broom: { r: 0.013 },
  paper: { hand: 'pinch' },
  folded: { r: 0.02 },
  paddle: { r: 0.014 },
  pad: { flat: true, at: [0, 0, -0.01], hand: 'tray' },
  pencil: { pen: true, hand: 'pinch' },
  chalk: { pen: true, hand: 'pinch' },
  brush: { r: 0.011 },
  rag: { flat: true, hand: 'claw' },
  glass: { r: 0.034 },
  cup: { r: 0.034 },
  thermos: { r: 0.038 },
  sandwich: { at: [0, -0.02, 0.03], rot: [0, PI / 2, 0], hand: 'claw' },
  pasty: { at: [0, -0.05, 0], r: 0.026 },
  spoon: { at: [0, -0.035, 0], hand: 'pinch' },
  pot: { r: 0.014 },
  pole: { r: 0.015 },
  bucket: { r: 0.009, hang: true },
  needles: { hand: 'pinch', rot: [0, PI / 2, 0] },
  needle: { hand: 'pinch' },
  gadget: { at: [0, -0.02, -0.01], r: 0.028 },
  driver: { r: 0.014 },
  stapler: { r: 0.018 },
  cane: { at: [0, 0.075, 0.035], r: 0.013 },
  umbrella: { r: 0.013 },
  novel: { flat: true, hand: 'tray', rot: [0, -PI / 2, 0] },
  tablefork: { at: [0, -0.035, 0], hand: 'pinch' },
  rake: { r: 0.013 },
  rod: { r: 0.012 },
  bulb: { hand: 'claw', at: [0, 0.0, 0] },
  tray: { flat: true, hand: 'flat' },
};
const e_ = new THREE.Euler(),
  q_ = new THREE.Quaternion(),
  m_ = new THREE.Matrix4(),
  v_ = new THREE.Vector3(),
  v2_ = new THREE.Vector3(),
  v3_ = new THREE.Vector3();
/** put a thing into a hand: k is 1 for the left hand and -1 for the right, hs the size of the hand */
export function fit(o: THREE.Object3D, name: string, k: number, hs: number) {
  const g = GRIP[name] || {},
    r = g.r ?? 0.012;
  if (g.flat) {
    o.position.set(-k * 0.0125 * hs, -0.036 * hs, 0);
    o.quaternion.setFromRotationMatrix(m_.makeBasis(v_.set(0, 0, k), v2_.set(-k, 0, 0), v3_.set(0, -1, 0)));
  } else if (g.pen) {
    o.position.set(-k * 0.018 * hs, -0.066 * hs, 0.016 * hs);
    v2_.set(k * 0.3, 0.62, 0.72).normalize();
    v_.set(1, 0, 0).addScaledVector(v2_, -v2_.x).normalize();
    o.quaternion.setFromRotationMatrix(m_.makeBasis(v_, v2_, v3_.crossVectors(v_, v2_)));
  } else {
    o.position.set(-k * (0.0105 * hs + r), -0.046 * hs, 0.002 * hs);
    o.quaternion.setFromAxisAngle(v_.set(1, 0, 0), PI / 2);
  }
  if (g.rot) o.quaternion.multiply(q_.setFromEuler(e_.set(g.rot[0], g.rot[1], g.rot[2])));
  if (g.at) o.position.sub(v_.fromArray(g.at).applyQuaternion(o.quaternion));
}
const P: Record<string, () => THREE.Object3D> = {
  torch: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.35, metal: 0.7 }), '#b8b4ac');
    b.rx((PI / 2) * 1);
    b.cyl(0, -0.09, 0, 0.017, 0.017, 0.15, 12);
    b.col('#c8402c');
    b.cyl(0, 0.055, 0, 0.017, 0.032, 0.05, 14);
    b.use(glow('#fff2cc', 6));
    b.cyl(0, 0.103, 0, 0.027, 0.027, 0.004, 14);
    return b.build();
  },
  deck: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.42, metal: 0.1 }), '#d9682b');
    b.box(0, -0.11, 0.02, 0.24, 0.16, 0.055, { r: 0.012 });
    b.col('#1d1b19');
    b.box(0, -0.085, 0.049, 0.15, 0.075, 0.008, { r: 0.003 });
    b.col('#e8e0cc');
    b.box(0, -0.075, 0.0535, 0.1, 0.045, 0.004);
    b.col('#2a2826');
    for (const s of [-1, 1]) {
      b.push()
        .t(s * 0.026, -0.052, 0.058)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.014, 0.014, 0.004, 12);
      b.pop();
    }
    b.col('#cfc9bb');
    for (let i = 0; i < 5; i++) b.box(-0.05 + i * 0.026, 0.05, 0.03, 0.02, 0.008, 0.022, { r: 0.002 });
    b.use(glow('#ff4433', 2.5));
    b.box(0.095, 0.02, 0.05, 0.012, 0.012, 0.004);
    b.use(mat(null, { rough: 0.6 }), '#1d1b19');
    b.tube(
      [
        [-0.1, 0.04, 0.02],
        [-0.09, 0.1, 0.02],
        [0.09, 0.1, 0.02],
        [0.1, 0.04, 0.02],
      ],
      0.007,
      6,
    );
    return b.build();
  },
  micro: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.4, metal: 0.5 }), '#2a2826');
    b.rx(PI / 2);
    b.cyl(0, -0.05, 0, 0.012, 0.014, 0.12, 10);
    b.use(mat(null, { rough: 0.9 }), '#d9682b');
    b.sphere(0, 0.095, 0, 0.026, 0.032, 0.026, 12, 8);
    return b.build();
  },
  phone: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.35 }), '#c9b98a');
    b.tube(
      [
        [0, -0.09, 0.03],
        [0, -0.075, 0],
        [0, 0.075, 0],
        [0, 0.09, 0.03],
      ],
      0.015,
      8,
    );
    b.push()
      .t(0, 0.09, 0.03)
      .rx(PI / 2);
    b.cyl(0, -0.012, 0, 0.026, 0.03, 0.024, 14);
    b.pop();
    b.push()
      .t(0, -0.09, 0.03)
      .rx(PI / 2);
    b.cyl(0, -0.012, 0, 0.026, 0.03, 0.024, 14);
    b.pop();
    return b.build();
  },
  bell: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.85 }), '#c89a42');
    b.lathe(
      0,
      -0.2,
      0,
      [
        [0.058, 0],
        [0.055, 0.01],
        [0.042, 0.035],
        [0.034, 0.075],
        [0.02, 0.1],
        [0.001, 0.105],
      ],
      18,
    );
    b.use(mat('wood'), '#6b3f22');
    b.lathe(
      0,
      -0.1,
      0,
      [
        [0.008, 0],
        [0.013, 0.03],
        [0.011, 0.08],
        [0.015, 0.115],
        [0.001, 0.125],
      ],
      10,
    );
    b.use(mat(null, { rough: 0.4, metal: 0.7 }), '#4a3a24');
    b.sphere(0, -0.195, 0, 0.012);
    return b.build();
  },
  lantern: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.5, metal: 0.6 }), '#4a4034');
    b.tube(
      [
        [-0.06, -0.12, 0],
        [-0.055, -0.01, 0],
        [0.055, -0.01, 0],
        [0.06, -0.12, 0],
      ],
      0.004,
      5,
    );
    b.cyl(0, -0.15, 0, 0.055, 0.03, 0.035, 14);
    b.cyl(0, -0.32, 0, 0.065, 0.065, 0.03, 14);
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.6;
      b.bar(Math.sin(a) * 0.055, -0.29, Math.cos(a) * 0.055, Math.sin(a) * 0.05, -0.15, Math.cos(a) * 0.05, 0.003, 4);
    }
    b.use(glow('#ffb454', 5));
    b.sphere(0, -0.225, 0, 0.026, 0.042, 0.026);
    return b.build();
  },
  loop: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#b8b0a0');
    const c: number[][] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU;
      c.push([Math.sin(a) * 0.24, 0.33 + Math.cos(a) * 0.24, 0]);
    }
    b.tube(c, 0.006, 6, false);
    const d = c.map((p) => [p[0] * 0.95, 0.33 + (p[1] - 0.33) * 0.95, 0.012]);
    b.use(mat(null, { rough: 0.5 }), '#c8553d');
    b.tube(d, 0.0035, 5, false);
    b.use(mat('wood'), '#8a6a44');
    b.box(0, -0.1, 0, 0.035, 0.68, 0.022, { r: 0.004 });
    b.box(0, -0.02, 0.03, 0.12, 0.09, 0.045, { r: 0.006 });
    b.use(glow('#f3b562', 2));
    b.box(0, 0.02, 0.054, 0.07, 0.024, 0.002);
    return b.build();
  },
  mic: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#a8a49a');
    b.cyl(0, -0.09, 0, 0.012, 0.016, 0.13, 12);
    b.sphere(0, 0.055, 0, 0.026, 0.028, 0.026, 12, 9);
    return b.build();
  },
  key: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.5 }), '#e6e2d4');
    b.box(0, -0.05, 0.02, 0.055, 0.085, 0.003, { r: 0.001 });
    b.col('#22314a');
    b.box(0, 0.015, 0.0225, 0.055, 0.016, 0.001);
    return b.build();
  },
  book: () => {
    const b = new Builder();
    b.use(mat('kraft'), '#5a2f28');
    b.box(0, -0.12, 0.03, 0.2, 0.27, 0.035, { r: 0.004 });
    b.col('#efe6cc');
    b.box(0.004, -0.115, 0.03, 0.19, 0.26, 0.026);
    return b.build();
  },
  fork: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.22, metal: 0.9 }), '#c4c8c8');
    b.tube(
      [
        [0, -0.07, 0],
        [0, 0.03, 0],
      ],
      0.0055,
      8,
    );
    for (const q of [1, -1])
      b.tube(
        [
          [0, 0.03, 0],
          [q * 0.012, 0.042, 0],
          [q * 0.014, 0.06, 0],
          [q * 0.014, 0.17, 0],
        ],
        0.0042,
        6,
      );
    return b.build();
  },
  mug: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3 }), '#b8412f');
    b.cyl(0, -0.05, 0.03, 0.036, 0.04, 0.09, 16);
    b.tube(
      [
        [0.036, 0.026, 0.03],
        [0.062, 0.02, 0.03],
        [0.066, -0.012, 0.03],
        [0.038, -0.03, 0.03],
      ],
      0.006,
      6,
    );
    b.use(mat(null, { rough: 0.2 }), '#2a1710');
    b.cyl(0, 0.0385, 0.03, 0.034, 0.034, 0.002, 16);
    return b.build();
  },
  // ---------- for the long jobs
  broom: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.6 }), '#c9a46a');
    b.cyl(0, -0.92, 0, 0.0125, 0.0125, 1.06, 8);
    b.col('#b03a2e');
    b.cyl(0, 0.1, 0, 0.0135, 0.0135, 0.045, 8);
    b.cyl(0, -0.94, 0, 0.028, 0.02, 0.07, 10);
    const r = rng(5);
    for (let i = 0; i < 30; i++) {
      const u = (i / 29) * 2 - 1,
        z = r.r(-1, 1) * 0.012;
      b.col(r.pick(['#d8b660', '#cda64c', '#e2c477']));
      b.tube(
        [
          [u * 0.018, -0.93, z * 0.6],
          [u * 0.085, -1.06, z * 1.4],
          [u * 0.125, -1.2 + Math.abs(u) * 0.012 + r.r(0, 0.012), z * 1.7],
        ],
        (t) => 0.0062 + t * 0.0035,
        4,
      );
    }
    b.col('#8a2a22');
    for (const y of [-1.0, -1.045]) b.box(0, y, 0, 0.12 + (y < -1.02 ? 0.045 : 0), 0.006, 0.034, { r: 0.002 });
    return b.build();
  },
  /** a newspaper, open. The right hand has the right edge */
  paper: () => {
    const b = new Builder(),
      page = (x0: number, x1: number, z0: number, z1: number, back: boolean) => {
        const n = 6;
        b.use(mat(null, { rough: 0.95, side: THREE.DoubleSide }), '#ddd6c4');
        b.surf(n, 1, (u, v) => [x0 + (x1 - x0) * u, -0.27 + 0.4 * v, z0 + (z1 - z0) * u + 0.012 * Math.sin(u * PI)], {});
        /* columns of type, a headline and a picture, on both sides */
        for (const f of [1, -1]) {
          const o = f * 0.0015,
            at = (u: number, y: number, w: number, h: number, c: string) => {
              b.col(c);
              const X0 = x0 + (x1 - x0) * (u - w / 2),
                X1 = x0 + (x1 - x0) * (u + w / 2),
                Z = (q: number) => z0 + (z1 - z0) * q + 0.012 * Math.sin(q * PI) + o,
                p = [
                  [X0, y - h / 2, Z(u - w / 2)],
                  [X1, y - h / 2, Z(u + w / 2)],
                  [X1, y + h / 2, Z(u + w / 2)],
                  [X0, y + h / 2, Z(u - w / 2)],
                ];
              f * (x1 - x0) > 0 ? b.quad(p[0], p[1], p[2], p[3]) : b.quad(p[1], p[0], p[3], p[2]);
            };
          b.use(mat(null, { rough: 0.95 }), '#3a3732');
          if (back) at(0.5, 0.095, 0.8, 0.032, '#2a2826');
          for (let c = 0; c < 3; c++)
            for (let l = 0; l < 9; l++) {
              if (back && c === 1 && l < 4) continue;
              at(0.2 + c * 0.3, 0.05 - l * 0.034, 0.24, 0.013, '#a29b8a');
            }
          if (back) at(0.5, 0.0, 0.25, 0.11, '#6d675c');
        }
      };
    page(0, 0.29, 0, 0.1, true);
    page(0.29, 0.58, 0.1, 0, false);
    return b.build();
  },
  folded: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.95 }), '#d8d0bc');
    b.rx(PI / 2);
    b.cyl(0, -0.17, 0, 0.021, 0.021, 0.34, 10);
    b.col('#8f8878');
    for (let i = -3; i < 4; i++) b.cyl(0, i * 0.045, 0, 0.0216, 0.0216, 0.012, 10);
    return b.build();
  },
  /** the crossing guard's */
  paddle: () => {
    const b = new Builder();
    b.use(mat('wood'), '#b98a54');
    b.cyl(0, -0.13, 0, 0.0135, 0.0135, 0.42, 8);
    const oct = (R: number) => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * (PI / 4)) * R, 0.46 + Math.sin((i + 0.5) * (PI / 4)) * R]);
    b.use(mat(null, { rough: 0.5 }), '#f2ede0');
    b.prism(oct(0.2), -0.006, 0.006);
    b.col('#c22f2a');
    b.prism(oct(0.182), -0.008, 0.008);
    b.col('#f2ede0');
    const L: Record<string, number[][]> = {
      S: [
        [0, 2, 3, 0.8],
        [-1.1, 1.05, 0.8, 1.6],
        [0, 0, 3, 0.8],
        [1.1, -1.05, 0.8, 1.6],
        [0, -2, 3, 0.8],
      ],
      T: [
        [0, 2, 3, 0.8],
        [0, -0.4, 0.8, 4],
      ],
      O: [
        [0, 2, 3, 0.8],
        [0, -2, 3, 0.8],
        [-1.1, 0, 0.8, 4],
        [1.1, 0, 0.8, 4],
      ],
      P: [
        [-1.1, 0, 0.8, 4.8],
        [0.2, 2, 2.6, 0.8],
        [0.2, 0, 2.6, 0.8],
        [1.1, 1, 0.8, 2],
      ],
    };
    for (const f of [1, -1])
      'STOP'.split('').forEach((c, i) => {
        for (const [x, y, w, h] of L[c])
          b.box(f * ((i - 1.5) * 0.074 + x * 0.0165), 0.46 + (y - h / 2) * 0.0175, f * 0.0085, w * 0.0165, h * 0.0175, 0.002);
      });
    return b.build();
  },
  /** a small order book; it lies on the left hand */
  pad: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.8 }), '#3b5a4a');
    b.box(0, 0, 0.02, 0.095, 0.012, 0.15, { r: 0.002 });
    b.col('#efe8d2');
    b.box(0, 0.012, 0.02, 0.09, 0.006, 0.145);
    b.col('#8fa3b8');
    for (let i = 0; i < 7; i++) b.box(0, 0.0182, -0.03 + i * 0.017, 0.07, 0.0006, 0.0016);
    b.use(mat(null, { rough: 0.3, metal: 0.7 }), '#b8b4ac');
    b.box(0, 0.017, 0.088, 0.05, 0.006, 0.014, { r: 0.002 });
    return b.build();
  },
  pencil: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.5 }), '#e0a83a');
    b.cyl(0, -0.035, 0, 0.004, 0.004, 0.13, 6);
    b.col('#d8b98a');
    b.cyl(0, -0.05, 0, 0.001, 0.004, 0.015, 6);
    b.col('#d2706a');
    b.cyl(0, 0.095, 0, 0.0042, 0.0042, 0.012, 6);
    return b.build();
  },
  chalk: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 1 }), '#f0ece0');
    b.cyl(0, -0.03, 0, 0.0055, 0.0055, 0.06, 8);
    return b.build();
  },
  brush: () => {
    const b = new Builder();
    b.use(mat('wood'), '#a8794a');
    b.cyl(0, -0.03, 0, 0.007, 0.01, 0.15, 8);
    b.use(mat(null, { rough: 0.35, metal: 0.8 }), '#b8b4ac');
    b.box(0, 0.12, 0, 0.034, 0.03, 0.014, { r: 0.003 });
    b.use(mat(null, { rough: 0.9 }), '#5a4632');
    b.box(0, 0.15, 0, 0.034, 0.04, 0.012, { r: 0.004 });
    return b.build();
  },
  rag: () => {
    const b = new Builder(),
      r = rng(9);
    b.use(mat(null, { rough: 1, side: THREE.DoubleSide }), '#dfe4e2');
    const h = Array.from({ length: 64 }, () => r.r(-1, 1));
    b.surf(
      7,
      7,
      (u, v) => {
        const i = Math.round(v * 7) * 8 + Math.round(u * 7),
          x = (u - 0.5) * 0.17,
          z = (v - 0.5) * 0.15;
        return [x + h[(i + 9) % 64] * 0.008, 0.012 - 0.03 * (x * x + z * z) * 14 + h[i % 64] * 0.005, z + h[(i + 23) % 64] * 0.008];
      },
      {},
    );
    b.col('#5f8fa8');
    b.box(0, 0.0125, 0.045, 0.14, 0.002, 0.012);
    return b.build();
  },
  glass: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.15 }), '#a9bcc0');
    b.lathe(
      0,
      -0.055,
      0,
      [
        [0.001, 0],
        [0.027, 0],
        [0.033, 0.11],
        [0.03, 0.11],
        [0.025, 0.012],
      ],
      14,
    );
    return b.build();
  },
  cup: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.7 }), '#e8dfc8');
    b.lathe(
      0,
      -0.05,
      0,
      [
        [0.001, 0],
        [0.027, 0],
        [0.036, 0.1],
        [0.033, 0.1],
        [0.032, 0.088],
        [0.001, 0.087],
      ],
      16,
    );
    b.col('#c8553d');
    b.cyl(0, -0.012, 0, 0.0318, 0.0348, 0.026, 16);
    b.col('#7a4422');
    b.cyl(0, 0.038, 0, 0.0325, 0.0325, 0.001, 14);
    return b.build();
  },
  thermos: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.4, metal: 0.4 }), '#3c6b58');
    b.cyl(0, -0.12, 0, 0.04, 0.04, 0.2, 16);
    b.use(mat(null, { rough: 0.35 }), '#d8d2c0');
    b.cyl(0, 0.08, 0, 0.036, 0.032, 0.055, 16);
    return b.build();
  },
  /** a carton that has been used before; both arms go under it */
  box: () => {
    const b = new Builder();
    b.use(mat('kraft'), '#b98d5c');
    b.box(0, 0, 0, 0.38, 0.26, 0.28, { r: 0.004 });
    b.col('#a57a4a');
    b.box(-0.1, 0.262, 0.07, 0.19, 0.004, 0.14, {});
    b.box(0.1, 0.262, -0.07, 0.19, 0.004, 0.14, {});
    b.use(mat(null, { rough: 0.4 }), '#d8c08a');
    b.box(0, 0.263, 0, 0.05, 0.003, 0.282);
    b.box(0, 0.16, 0.1405, 0.05, 0.105, 0.002);
    b.use(mat(null, { rough: 0.9 }), '#4a3a2a');
    b.box(0.1, 0.07, 0.141, 0.1, 0.012, 0.001);
    b.box(0.085, 0.048, 0.141, 0.07, 0.01, 0.001);
    return b.build();
  },
  shoebox: () => {
    const b = new Builder();
    b.use(mat('kraft'), '#8a5a3a');
    b.box(0, 0, 0, 0.32, 0.1, 0.19, { r: 0.003 });
    b.col('#c9b48a');
    b.box(0, 0.092, 0, 0.33, 0.03, 0.2, { r: 0.003 });
    b.use(mat(null, { rough: 0.9 }), '#efe6cc');
    b.box(0, 0.03, 0.0955, 0.12, 0.045, 0.002);
    return b.build();
  },
  /** groceries */
  bag: () => {
    const b = new Builder();
    b.use(mat('kraft'), '#c09462');
    b.box(0, 0, 0, 0.27, 0.36, 0.17, { r: 0.006 });
    b.col('#8a6238');
    b.box(0, 0.355, 0, 0.255, 0.008, 0.155);
    b.use(mat(null, { rough: 0.7 }), '#7fae4c');
    for (let i = 0; i < 6; i++)
      b.bar(-0.07 + (i % 3) * 0.018, 0.3, 0.02 - Math.floor(i / 3) * 0.02, -0.1 + i * 0.02, 0.5 + (i % 2) * 0.03, 0.03, 0.008, 6);
    b.col('#d9a55c');
    b.push().t(0.06, 0.28, 0).rz(-0.2);
    b.cyl(0, 0, 0, 0.035, 0.03, 0.22, 10);
    b.pop();
    b.col('#b8352c');
    b.sphere(0.02, 0.37, -0.03, 0.036);
    b.sphere(-0.01, 0.375, 0.045, 0.034);
    return b.build();
  },
  bucket: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.4, metal: 0.6 }), '#8f9a9c');
    b.lathe(
      0,
      -0.4,
      0,
      [
        [0.001, 0],
        [0.095, 0],
        [0.13, 0.22],
        [0.134, 0.222],
        [0.124, 0.215],
        [0.09, 0.01],
      ],
      18,
    );
    b.tube(
      Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * PI;
        return [0, -0.185 + Math.sin(a) * 0.185, Math.cos(a) * 0.13];
      }),
      0.004,
      5,
    );
    b.use(mat('wood'), '#a8794a');
    b.push().rx(PI / 2);
    b.cyl(0, -0.045, 0, 0.0095, 0.0095, 0.09, 8);
    b.pop();
    b.use(mat(null, { rough: 0.1 }), '#4c6470');
    b.cyl(0, -0.235, 0, 0.118, 0.118, 0.002, 18);
    return b.build();
  },
  /** a pie in its dish, a cloth under it */
  pie: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.95 }), '#c8d4d8');
    b.box(0, -0.004, 0, 0.3, 0.008, 0.26, { r: 0.004 });
    b.use(mat(null, { rough: 0.35 }), '#8fa9b0');
    b.cyl(0, 0.004, 0, 0.1, 0.125, 0.035, 20);
    b.use(mat(null, { rough: 0.8 }), '#c98f45');
    b.sphere(0, 0.036, 0, 0.122, 0.03, 0.122, 20, 6);
    b.col('#a86f2f');
    for (let i = -2; i <= 2; i++) {
      b.box(i * 0.042, 0.058 - Math.abs(i) * 0.005, 0, 0.012, 0.008, 0.2 - Math.abs(i) * 0.03, { r: 0.002 });
      b.box(0, 0.06 - Math.abs(i) * 0.005, i * 0.042, 0.2 - Math.abs(i) * 0.03, 0.008, 0.012, { r: 0.002 });
    }
    return b.build();
  },
  sandwich: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.95 }), '#e2c894');
    b.box(0, -0.055, 0.012, 0.1, 0.105, 0.017, { r: 0.004 });
    b.box(0, -0.055, -0.022, 0.1, 0.105, 0.017, { r: 0.004 });
    b.col('#e8b83c');
    b.box(0, -0.058, -0.004, 0.106, 0.11, 0.006);
    b.col('#7fae4c');
    b.box(0.003, -0.052, -0.01, 0.108, 0.108, 0.005);
    return b.build();
  },
  /** what the whole town eats: meat, potato and a crust you can hold */
  pasty: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.8 }), '#c98a42');
    b.sphere(0, 0, 0, 0.035, 0.085, 0.024, 14, 10);
    b.col('#a8682c');
    for (let i = 0; i < 9; i++) {
      const a = -1.1 + (i / 8) * 2.2;
      b.sphere(-0.03 * Math.cos(a) - 0.004, Math.sin(a) * 0.075, 0, 0.011, 0.01, 0.014, 6, 5);
    }
    b.use(mat(null, { rough: 0.95 }), '#e8e2d2');
    b.cyl(0, -0.088, 0, 0.034, 0.04, 0.07, 10);
    return b.build();
  },
  plate: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3 }), '#eee8da');
    b.cyl(0, 0, 0, 0.06, 0.115, 0.016, 20);
    b.col('#5f8fa8');
    b.cyl(0, 0.0162, 0, 0.108, 0.108, 0.001, 20);
    b.col('#eee8da');
    b.cyl(0, 0.0168, 0, 0.1, 0.1, 0.001, 20);
    b.use(mat(null, { rough: 0.8 }), '#c98a42');
    b.sphere(0.01, 0.03, 0, 0.055, 0.02, 0.032, 12, 6);
    return b.build();
  },
  spoon: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.2, metal: 0.9 }), '#c4c8c8');
    b.cyl(0, -0.06, 0, 0.0035, 0.0028, 0.13, 6);
    b.sphere(0, 0.085, 0, 0.014, 0.022, 0.005, 10, 6);
    return b.build();
  },
  /** a coffee pot: the spout points away from the hand */
  pot: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.25, metal: 0.75 }), '#b9bcb8');
    b.lathe(
      0,
      -0.1,
      0.095,
      [
        [0.001, 0],
        [0.07, 0],
        [0.072, 0.01],
        [0.05, 0.17],
        [0.052, 0.18],
        [0.001, 0.195],
      ],
      18,
    );
    b.tube(
      [
        [0, -0.02, 0.155],
        [0, 0.03, 0.185],
        [0, 0.075, 0.2],
      ],
      (t) => 0.014 - t * 0.006,
      8,
    );
    b.use(mat(null, { rough: 0.5 }), '#1c1a18');
    b.sphere(0, 0.1, 0.095, 0.013);
    b.tube(
      [
        [0, 0.065, 0.05],
        [0, 0.062, 0.004],
        [0, 0.03, -0.004],
        [0, -0.045, 0],
        [0, -0.062, 0.03],
      ],
      0.0125,
      8,
    );
    return b.build();
  },
  /** for the letters of the marquee: a rubber cup on a long stick */
  pole: () => {
    const b = new Builder();
    b.use(mat('wood'), '#c2965c');
    b.cyl(0, -0.75, 0, 0.0155, 0.0145, 3.1, 8);
    b.use(mat(null, { rough: 0.7 }), '#2a2523');
    b.cyl(0, 2.35, 0, 0.016, 0.055, 0.07, 14);
    return b.build();
  },
  /** one letter of a cinema sign */
  letter: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.4 }), '#efe9da');
    b.box(0, -0.02, 0, 0.17, 0.24, 0.006, { r: 0.002 });
    b.col('#b8231f');
    b.box(-0.04, 0.0, 0.004, 0.03, 0.19, 0.004);
    b.box(0.005, 0.16, 0.004, 0.11, 0.03, 0.004);
    b.box(0, 0.085, 0.004, 0.09, 0.028, 0.004);
    b.box(0.005, 0.0, 0.004, 0.11, 0.03, 0.004);
    return b.build();
  },
  /** stands by itself: the feet are at y 0, the top at 2.3, one climbs it on the side that faces -z */
  ladder: () => {
    const b = new Builder();
    b.use(mat('wood'), '#b88a52');
    for (const q of [1, -1]) {
      b.bar(q * 0.24, 0, -0.42, q * 0.17, 2.3, -0.03, 0.02, 6);
      b.bar(q * 0.24, 0, 0.42, q * 0.17, 2.28, 0.03, 0.017, 6);
    }
    for (let i = 1; i <= 8; i++) {
      const t = (i * 0.26) / 2.3,
        w = 0.24 - 0.07 * t;
      b.box(0, i * 0.26 - 0.012, -0.42 + 0.39 * t, w * 2, 0.024, 0.085, { r: 0.004 });
    }
    for (const y of [0.7, 1.5])
      b.bar(-0.24 + 0.07 * (y / 2.3), y, 0.42 - 0.39 * (y / 2.3), 0.24 - 0.07 * (y / 2.3), y, 0.42 - 0.39 * (y / 2.3), 0.012, 6);
    b.col('#8c6638');
    b.box(0, 2.27, 0, 0.38, 0.03, 0.2, { r: 0.005 });
    b.use(mat(null, { rough: 0.4, metal: 0.7 }), '#8f9290');
    for (const q of [1, -1]) b.bar(q * 0.215, 1.1, -0.235, q * 0.215, 1.02, 0.24, 0.005, 5);
    return b.build();
  },
  /** a paperback, open in the middle. Its back lies in the hand, the pages look up */
  novel: () => {
    const b = new Builder();
    for (const q of [1, -1]) {
      b.use(mat(null, { rough: 0.75 }), '#2f6f73');
      b.push().rz(q * 0.32);
      b.box(q * 0.054, 0, 0, 0.108, 0.003, 0.175);
      b.pop();
      b.use(mat(null, { rough: 0.95 }), '#ece2c8');
      const N = 6,
        up = (u: number) => 0.004 + 0.016 * Math.sin(Math.min(1, u * 1.5) * PI * 0.5) + u * 0.028;
      for (let i = 0; i < N; i++) {
        const u0 = i / N,
          u1 = (i + 1) / N,
          x0 = q * u0 * 0.099,
          x1 = q * u1 * 0.099,
          l = q > 0 ? [x0, x1] : [x1, x0],
          h = q > 0 ? [up(u0), up(u1)] : [up(u1), up(u0)];
        b.surf(1, 1, (u, v) => [l[u ? 1 : 0], h[u ? 1 : 0], (0.5 - v) * 0.165], {});
      }
      b.col('#9a927c');
      for (let i = 0; i < 9; i++) {
        const u = 0.55,
          w = i === 8 ? 0.03 : 0.066;
        b.push()
          .t(q * u * 0.099, up(u) + 0.0012, -0.062 + i * 0.0155)
          .rz(q * 0.27);
        b.box(0, 0, 0, w, 0.0008, 0.0035);
        b.pop();
      }
    }
    return b.build();
  },
  tablefork: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#c4c4bf');
    b.bar(0, -0.06, 0, 0, 0.055, 0, 0.0032, 6);
    b.box(0, 0.05, 0, 0.02, 0.02, 0.0035, { r: 0.001 });
    for (let i = 0; i < 4; i++) b.bar(-0.0084 + i * 0.0056, 0.068, 0, -0.0084 + i * 0.0056, 0.102, 0.004, 0.0013, 4);
    return b.build();
  },
  rake: () => {
    const b = new Builder();
    b.use(mat('wood'), '#b88a52');
    b.cyl(0, -1.2, 0, 0.0125, 0.0125, 1.32, 8);
    b.use(mat(null, { rough: 0.5, metal: 0.5 }), '#4f7a4a');
    b.cyl(0, -1.26, 0, 0.017, 0.017, 0.12, 8);
    for (let i = 0; i < 13; i++) {
      const u = (i - 6) / 6;
      b.tube(
        [
          [u * 0.02, -1.24, 0],
          [u * 0.13, -1.4, 0.004],
          [u * 0.235, -1.555 + 0.035 * u * u, 0.012],
          [u * 0.238, -1.575 + 0.035 * u * u, 0.045],
        ],
        0.0032,
        4,
      );
    }
    b.bar(-0.115, -1.38, 0.006, 0.115, -1.38, 0.006, 0.0035, 4);
    return b.build();
  },
  /** a fishing rod with a line that hangs from its tip */
  rod: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.9 }), '#a47a4c');
    b.cyl(0, -0.17, 0, 0.012, 0.012, 0.3, 8);
    b.use(mat(null, { rough: 0.35 }), '#7a2f2a');
    const l: number[][] = [];
    for (let i = 0; i <= 8; i++) l.push([0, 0.12 + (i / 8) * 1.75, 0.2 * Math.pow(i / 8, 3)]);
    b.tube(l, (t: number) => lerp(0.006, 0.0018, t), 5);
    b.use(mat(null, { rough: 0.35, metal: 0.7 }), '#8f9290');
    b.push()
      .t(0, 0.06, 0.035)
      .rz(PI / 2);
    b.cyl(0, -0.014, 0, 0.024, 0.024, 0.028, 12);
    b.pop();
    b.bar(0.014, 0.06, 0.035, 0.034, 0.075, 0.05, 0.003, 5);
    b.use(mat(null, { rough: 0.6 }), '#d8d4c8');
    b.bar(0, 1.868, 0.198, 0, 0.55, 1.75, 0.0009, 3);
    b.col('#d8432c');
    b.sphere(0, 0.55, 1.75, 0.02, 0.026, 0.02, 10, 6);
    return b.build();
  },
  bulb: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3 }), '#f2ead2');
    b.sphere(0, 0.035, 0, 0.03, 0.034, 0.03, 12, 9);
    b.use(mat(null, { rough: 0.35, metal: 0.7 }), '#b8a878');
    b.cyl(0, -0.022, 0, 0.0125, 0.014, 0.03, 10);
    return b.build();
  },
  /** two mugs and a slice on a round tray */
  tray: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.45, metal: 0.4 }), '#6f7a78');
    b.cyl(0, 0, 0, 0.17, 0.175, 0.012, 24);
    b.use(mat(null, { rough: 0.35 }), '#e8dcc0');
    for (const [x, z] of [
      [0.07, 0.03],
      [-0.03, 0.085],
    ]) {
      b.cyl(x, 0.012, z, 0.031, 0.034, 0.07, 14);
      b.col('#4a2f20');
      b.cyl(x, 0.0785, z, 0.029, 0.029, 0.004, 14);
      b.col('#e8dcc0');
    }
    b.cyl(-0.05, 0.012, -0.055, 0.06, 0.07, 0.01, 18);
    b.col('#b8463a');
    b.box(-0.05, 0.022, -0.055, 0.075, 0.03, 0.05, { r: 0.008 });
    return b.build();
  },
  /** an accordion in three pieces: the half with the keys, the half with the buttons, and the bellows, one metre wide until somebody plays */
  keys: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.28 }), '#8c2430');
    b.box(-0.05, -0.17, 0, 0.1, 0.34, 0.17, { r: 0.018 });
    b.use(mat(null, { rough: 0.35, metal: 0.6 }), '#c9b98a');
    for (let i = 0; i < 5; i++) b.box(-0.05, -0.11 + i * 0.05, 0.0865, 0.062, 0.022, 0.003, { r: 0.001 });
    b.use(mat(null, { rough: 0.4 }), '#e8e2d0');
    b.box(-0.118, -0.16, -0.022, 0.05, 0.32, 0.02, { r: 0.003 });
    b.col('#1d1b19');
    for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) b.box(-0.108, -0.145 + i * 0.0215, -0.0, 0.028, 0.011, 0.012);
    return b.build();
  },
  buttons: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.28 }), '#8c2430');
    b.box(0.04, -0.165, 0, 0.08, 0.33, 0.165, { r: 0.018 });
    b.use(mat(null, { rough: 0.4 }), '#e8e2d0');
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 4; j++) b.cyl(0.081 + 0.0, -0.12 + i * 0.03 + j * 0.006, -0.045 + j * 0.03, 0.006, 0.006, 0.006, 6);
    b.use(mat(null, { rough: 0.9 }), '#2a2826');
    b.tube(
      [
        [0.082, -0.15, 0.0],
        [0.115, -0.06, 0.0],
        [0.115, 0.06, 0.0],
        [0.082, 0.15, 0.0],
      ],
      0.012,
      5,
    );
    return b.build();
  },
  bellows: () => {
    const b = new Builder(),
      n = 11;
    b.use(mat(null, { rough: 0.85 }), '#efe2b8');
    for (let i = 0; i < n; i++) {
      const x0 = i / n,
        x1 = (i + 1) / n;
      for (const [a, c] of [
        [x0, (x0 + x1) / 2],
        [(x0 + x1) / 2, x1],
      ]) {
        const o = a === x0 ? [0, 1] : [1, 0];
        b.col(o[0] ? '#d8c390' : '#efe2b8');
        const at = (q: number, e: number) => {
          const w = 0.074 + 0.012 * e,
            h = 0.148 + 0.012 * e;
          return [
            [h, w],
            [h, -w],
            [-h, -w],
            [-h, w],
            [h, w],
          ][Math.round(q * 4)];
        };
        b.surf(4, 1, (u, v) => {
          const p = at(u, v > 0.5 ? o[1] : o[0]);
          return [v > 0.5 ? c : a, p[0], p[1]];
        });
      }
    }
    return b.build();
  },
  crate: () => {
    const b = new Builder();
    b.use(mat('wood'), '#b08a58');
    for (const q of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        b.box(0, 0.012 + i * 0.075, q * 0.135, 0.4, 0.056, 0.012);
        b.box(q * 0.194, 0.012 + i * 0.075, 0, 0.012, 0.056, 0.26);
      }
      for (const z of [1, -1]) b.box(q * 0.182, 0, z * 0.122, 0.022, 0.225, 0.022);
    }
    b.box(0, 0, 0, 0.38, 0.012, 0.26);
    b.use(mat(null, { rough: 0.55 }), '#b8463a');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      b.col(['#b8463a', '#c8602f', '#a8b04a'][i % 3]);
      b.sphere(Math.cos(a) * (0.05 + 0.014 * i), 0.17 + 0.03 * Math.sin(i * 1.7), Math.sin(a) * (0.03 + 0.008 * i), 0.042, 0.039, 0.042, 10, 8);
    }
    return b.build();
  },
  /** what has been knitted so far hangs from the left needle */
  needles: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.6 }), '#c9b98a');
    b.cyl(0, -0.1, 0, 0.0035, 0.0035, 0.26, 6);
    b.sphere(0, -0.1, 0, 0.007);
    b.use(mat(null, { rough: 1, side: THREE.DoubleSide }), '#b8463a');
    b.surf(8, 12, (u, v) => [0.012 * Math.sin(v * 9 + u * 3) * v, 0.0 + u * 0.13, -0.004 - v * 0.24 - 0.012 * Math.sin(u * PI)], {});
    b.col('#e8dcc0');
    b.surf(
      8,
      1,
      (u, v) => [0.005 + 0.012 * Math.sin((0.55 + v * 0.1) * 9 + u * 3) * 0.6, u * 0.13, -0.004 - (0.55 + v * 0.1) * 0.24 - 0.012 * Math.sin(u * PI)],
      {},
    );
    b.surf(
      8,
      1,
      (u, v) => [
        -0.003 + 0.012 * Math.sin((0.55 + v * 0.1) * 9 + u * 3) * 0.6,
        u * 0.13,
        -0.004 - (0.55 + v * 0.1) * 0.24 - 0.012 * Math.sin(u * PI),
      ],
      {},
    );
    return b.build();
  },
  needle: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.3, metal: 0.6 }), '#c9b98a');
    b.cyl(0, -0.1, 0, 0.0035, 0.0035, 0.26, 6);
    b.sphere(0, -0.1, 0, 0.007);
    return b.build();
  },
  yarn: () => {
    const b = new Builder(),
      r = rng(3);
    b.use(mat(null, { rough: 1 }), '#b8463a');
    b.sphere(0, 0, 0, 0.042, 0.042, 0.042, 12, 8);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        e = r.r(-1, 1);
      b.tube(
        Array.from({ length: 9 }, (_, k) => {
          const q = (k / 8) * PI * 1.3,
            x = Math.cos(q) * 0.0435,
            y = Math.sin(q) * 0.0435;
          return [x * Math.cos(a) - y * e * Math.sin(a), y * Math.sqrt(1 - e * e), x * Math.sin(a) + y * e * Math.cos(a)];
        }),
        0.0035,
        4,
      );
    }
    return b.build();
  },
  /** something with its back off: a radio, a clock, whatever is on the bench */
  gadget: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.45 }), '#6b4a34');
    b.box(0, -0.06, 0, 0.11, 0.12, 0.05, { r: 0.006 });
    b.use(mat(null, { rough: 0.5 }), '#2f5a48');
    b.box(0, -0.048, 0.024, 0.09, 0.096, 0.006);
    b.use(mat(null, { rough: 0.3, metal: 0.8 }), '#c8a24a');
    b.cyl(0.022, -0.02, 0.034, 0.012, 0.012, 0.01, 10);
    b.box(-0.02, 0.01, 0.034, 0.03, 0.022, 0.012, { r: 0.002 });
    b.col('#b8b4ac');
    for (let i = 0; i < 4; i++) b.box(-0.03 + i * 0.016, -0.035, 0.032, 0.006, 0.014, 0.006);
    b.tube(
      [
        [0.03, 0.05, 0.02],
        [0.05, 0.09, 0.03],
        [0.03, 0.12, 0.035],
      ],
      0.002,
      4,
    );
    return b.build();
  },
  driver: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.35 }), '#d9a032');
    b.cyl(0, -0.05, 0, 0.012, 0.014, 0.09, 8);
    b.use(mat(null, { rough: 0.25, metal: 0.9 }), '#b8bcbc');
    b.cyl(0, 0.04, 0, 0.0035, 0.0035, 0.1, 6);
    return b.build();
  },
  /** something out of the laundry basket */
  shirt: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 1, side: THREE.DoubleSide }), '#8fb0c4');
    b.surf(8, 8, (u, v) => [(u - 0.5) * 0.36, 0.02 - v * 0.42, 0.02 * Math.sin(u * 9 + v * 2) * v + 0.01 * Math.sin(v * 7)], {});
    b.col('#e6eef0');
    b.surf(6, 2, (u, v) => [(u - 0.5) * 0.15, 0.03 - v * 0.05, 0.012 + 0.008 * Math.sin(u * PI)], {});
    b.col('#7d9fb4');
    for (const q of [1, -1]) b.surf(3, 5, (u, v) => [q * (0.18 + u * 0.07 + v * 0.05), 0.02 - v * 0.24, 0.015 * Math.sin(v * 5 + u)], {});
    return b.build();
  },
  /** a boy's face, a telephone number */
  poster: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.95, side: THREE.DoubleSide }), '#efe9d8');
    b.surf(1, 6, (u, v) => [(u - 0.5) * 0.23, 0.02 - v * 0.31, 0.012 * Math.sin(v * PI)], {});
    b.use(mat(null, { rough: 0.95 }), '#2a2826');
    b.box(0, -0.035, 0.008, 0.18, 0.03, 0.002);
    b.col('#8d877a');
    b.box(0, -0.17, 0.0145, 0.12, 0.12, 0.002);
    b.col('#d8c0a2');
    b.sphere(0, -0.115, 0.016, 0.034, 0.038, 0.003, 12, 6);
    b.col('#4a4640');
    b.box(0, -0.215, 0.012, 0.17, 0.014, 0.002);
    b.box(0, -0.25, 0.009, 0.13, 0.018, 0.002);
    return b.build();
  },
  stapler: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.4, metal: 0.5 }), '#8a8f94');
    b.box(0, -0.06, 0.012, 0.024, 0.15, 0.026, { r: 0.005 });
    b.col('#2a2826');
    b.box(0, -0.05, -0.018, 0.02, 0.11, 0.012, { r: 0.004 });
    return b.build();
  },
  cane: () => {
    const b = new Builder();
    b.use(mat('wood'), '#5a3a22');
    b.tube(
      [
        [0, -0.72, 0],
        [0, 0, 0],
        [0, 0.05, 0.004],
        [0, 0.085, 0.03],
        [0, 0.09, 0.07],
        [0, 0.07, 0.1],
      ],
      0.0115,
      8,
    );
    b.use(mat(null, { rough: 0.8 }), '#1c1a18');
    b.cyl(0, -0.74, 0, 0.015, 0.014, 0.03, 8);
    return b.build();
  },
  umbrella: () => {
    const b = new Builder();
    b.use(mat(null, { rough: 0.35, metal: 0.6 }), '#8a8a88');
    b.cyl(0, -0.12, 0, 0.005, 0.005, 0.94, 6);
    b.use(mat('wood'), '#4a2c1c');
    b.cyl(0, -0.13, 0, 0.012, 0.012, 0.16, 8);
    b.use(mat(null, { rough: 0.7, side: THREE.DoubleSide }), '#2c3a50');
    b.surf(
      16,
      6,
      (u, v) => {
        const a = u * TAU,
          rr = 0.5 * Math.sin(v * 1.35),
          sc = 1 - 0.09 * v * v * (0.5 + 0.5 * Math.cos(a * 8));
        return [Math.sin(a) * rr * sc, 0.82 - 0.24 * (1 - Math.cos(v * 1.35)) * 1.2, Math.cos(a) * rr * sc];
      },
      {},
    );
    return b.build();
  },
};
export const known = (n: string) => n in P;
const pc = new Map<string, Pack>();
let pm: THREE.Material | null = null;
/** the shape of a thing, as one piece */
export function thing(n: string): Pack {
  let p = pc.get(n);
  if (!p) {
    const f = P[n];
    if (!f) throw new Error('nothing called ' + n + ' to hold');
    pc.set(n, (p = pack(lump(f()), true)));
  }
  return p;
}
const gc = new Map<string, THREE.BufferGeometry>();
/** a thing to put in a hand or on a table: a group with one mesh in it */
export const prop = (n: string) => {
  const o = new THREE.Group();
  let g = gc.get(n);
  if (!g) {
    gc.set(n, (g = geometry(thing(n))));
    g.userData.keep = true;
  }
  const m = new THREE.Mesh(g, (pm ??= bodyMaterial(whiteTex(), 0)));
  m.castShadow = m.receiveShadow = true;
  o.name = n;
  o.add(m);
  return o;
};

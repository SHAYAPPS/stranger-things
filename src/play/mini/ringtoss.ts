// Ring toss: twelve bottles, six rings, three prizes. Look through the ring at a bottle, wait until your hand is quiet, and let go: what
// you see through it is where it flies. One ring pulls to the right. It has red tape on it, so that nobody can say they were not told.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat, patch } from '../../gfx/materials';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { canvas, clamp, damp, lerp, noise2, rng, smooth, PI, TAU, V } from '../../core/util';
import { Stage, mid, snd, slip, io, back, upright, CAP, type G } from './h3-bench';

export type Prize = 'whistle' | 'pike' | 'moth';
export const PRIZES: Record<Prize, { name: string; ribbon: string }> = {
  whistle: { name: 'A slide whistle', ribbon: '#e0a92e' },
  pike: { name: 'A knitted pike', ribbon: '#2f7f86' },
  moth: { name: 'The moth', ribbon: '#b0341f' },
};
const RI = 0.036,
  RT = 0.0056;
/** the outline of a bottle, 25 cm high */
const GLASS: number[][] = [
  [0.0, 0.0],
  [0.034, 0.0],
  [0.0385, 0.004],
  [0.0405, 0.012],
  [0.0405, 0.118],
  [0.0385, 0.134],
  [0.031, 0.152],
  [0.022, 0.168],
  [0.0158, 0.186],
  [0.0142, 0.205],
  [0.0142, 0.232],
  [0.0168, 0.234],
  [0.0168, 0.243],
  [0.0135, 0.246],
  [0.0, 0.246],
];
const NECK = 0.246,
  SHOULDER = 0.147;
const TIER = [
  { y: 0.95, z: 0.02, n: 5, dx: 0.205, p: 'whistle' as Prize },
  { y: 1.07, z: -0.2, n: 4, dx: 0.215, p: 'pike' as Prize },
  { y: 1.19, z: -0.42, n: 3, dx: 0.27, p: 'moth' as Prize },
];
interface Bottle {
  g: THREE.Group;
  prize: Prize | 'goose';
  /** the top of the neck and the way it points, in the space of the stall */
  neck: THREE.Vector3;
  up: THREE.Vector3;
  /** how far down a ring slides */
  drop: number;
  wob: number;
  a: number;
  rings: number;
}

// ---------------------------------------------------------------- what can be won
const felt = () => mat('fabric', { rough: 0.95 });
/** one of the three prizes, about 40 cm (the whistle 24), its middle at 0. For a hand, a shelf or a bicycle */
export function prizeModel(p: Prize): THREE.Group {
  const g = new THREE.Group(),
    b = mid();
  if (p === 'moth') {
    b.use(felt(), '#e6d3a8');
    b.sphere(0, 0, 0, 0.052, 0.098, 0.05, 18, 14);
    b.sphere(0, 0.108, 0.004, 0.047, 0.043, 0.045, 16, 12);
    b.col('#b98a4c');
    for (let i = 0; i < 4; i++) {
      const y = 0.045 - i * 0.036,
        r = 0.0535 * Math.sqrt(1 - Math.pow(y / 0.1, 2));
      b.tube(
        Array.from({ length: 19 }, (_, j) => [Math.sin((j / 18) * TAU) * r, y, Math.cos((j / 18) * TAU) * r * 0.96]),
        0.0068,
        6,
        false,
      );
    }
    /* a collar, as if it were cold up there */
    b.col('#f6ecd2');
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * TAU;
      b.sphere(Math.sin(a) * 0.045, 0.072 + 0.006 * Math.sin(i * 2.1), Math.cos(a) * 0.043, 0.019, 0.016, 0.018, 8, 6);
    }
    for (const s of [-1, 1]) {
      const wing = (pts: number[][], z: number, c: string, spot: number[]) => {
        const l = pts.map(([x, y]) => [s * x, y]);
        b.use(felt(), c)
          .push()
          .ry(s * 0.2)
          .t(0, 0, z);
        b.prism(s > 0 ? l : l.reverse(), -0.008, 0.008);
        b.col('#6e4a2c')
          .push()
          .t(s * spot[0], spot[1], 0.009)
          .s(1, 1, 0.18)
          .sphere(0, 0, 0, spot[2], spot[2], spot[2], 14, 8)
          .pop();
        b.col('#e8a23c')
          .push()
          .t(s * spot[0], spot[1], 0.0105)
          .s(1, 1, 0.18)
          .sphere(0, 0, 0, spot[2] * 0.55, spot[2] * 0.55, spot[2] * 0.55, 12, 8)
          .pop();
        b.pop();
      };
      wing(
        [
          [0.02, 0.0],
          [0.12, -0.005],
          [0.185, 0.035],
          [0.212, 0.1],
          [0.2, 0.142],
          [0.15, 0.146],
          [0.075, 0.11],
          [0.02, 0.065],
        ],
        -0.014,
        '#cfa86a',
        [0.145, 0.082, 0.026],
      );
      wing(
        [
          [0.02, 0.015],
          [0.03, -0.075],
          [0.07, -0.128],
          [0.115, -0.13],
          [0.146, -0.09],
          [0.138, -0.03],
          [0.1, 0.01],
        ],
        -0.024,
        '#dcbd84',
        [0.098, -0.066, 0.021],
      );
      b.use(felt(), '#8a6236');
      b.tube(
        [
          [s * 0.016, 0.14, 0.012],
          [s * 0.03, 0.172, 0.014],
          [s * 0.058, 0.19, 0.012],
          [s * 0.082, 0.182, 0.008],
        ],
        (t) => 0.0062 - 0.002 * t,
        7,
      );
      for (let i = 0; i < 4; i++) b.bar(s * (0.034 + i * 0.013), 0.177 + 0.004 * Math.sin(i), 0.013, s * (0.04 + i * 0.014), 0.163, 0.013, 0.0024, 5);
      b.use(mat(null, { rough: 0.18, key: 'h3button' }), '#1c1513')
        .push()
        .t(s * 0.019, 0.113, 0.046)
        .s(1, 1, 0.5)
        .sphere(0, 0, 0, 0.0125, 0.0125, 0.0125, 14, 10)
        .pop();
    }
    b.use(felt(), '#8a4a3a').tube(
      Array.from({ length: 9 }, (_, i) => [lerp(-0.013, 0.013, i / 8), 0.093 - 0.005 * Math.sin((i / 8) * PI), 0.048]),
      0.0018,
      5,
    );
  } else if (p === 'pike') {
    const W = (t: number) => 0.004 + 0.042 * Math.pow(Math.max(0, Math.sin(PI * Math.pow(t, 0.72))), 0.8);
    const knit = mat('fabric', { rough: 0.95 });
    b.use(knit, '#5d7d3e');
    const n = 26,
      at = (t: number) => [lerp(-0.2, 0.15, t), 0.012 * Math.sin(t * 5.2), 0.01 * Math.sin(t * 7)];
    for (let i = 0; i < n; i++) {
      /* rows of knitting, two greens, and not very even */
      const t0 = i / n,
        t1 = (i + 1.05) / n;
      b.col(i % 4 < 2 ? '#5f8040' : '#87a052');
      b.tube([at(t0), at((t0 + t1) / 2), at(t1)], (t) => W(lerp(t0, t1, t)) * (1 + 0.035 * Math.sin(t * PI)), 16, i === 0 || i === n - 1);
    }
    b.col('#d8d2a4').push().t(-0.02, -0.03, 0).s(1, 0.35, 0.62).sphere(0, 0, 0, 0.12, 0.032, 0.05, 14, 8).pop();
    b.col('#b0563a');
    for (const [q, z] of [
      [
        [
          [0.13, 0.005],
          [0.2, 0.062],
          [0.19, 0.0],
          [0.2, -0.05],
        ],
        0,
      ],
      [
        [
          [0.045, 0.03],
          [0.085, 0.082],
          [0.112, 0.074],
          [0.105, 0.022],
        ],
        0,
      ],
      [
        [
          [0.03, -0.03],
          [0.085, -0.068],
          [0.1, -0.022],
        ],
        0.008,
      ],
      [
        [
          [-0.075, -0.034],
          [-0.03, -0.076],
          [-0.025, -0.03],
        ],
        0.012,
      ],
    ] as [number[][], number][]) {
      const area = q.reduce((a, p0, i) => a + p0[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * p0[1], 0);
      b.prism(area > 0 ? q : [...q].reverse(), z - 0.006, z + 0.006);
    }
    /* a mouth with teeth of white wool. It means well */
    b.col('#efe6d0');
    for (let i = 0; i < 6; i++)
      b.push()
        .t(-0.19 + i * 0.013, -0.002 - i * 0.0012, 0.019 + i * 0.0042)
        .rx(0.3)
        .cyl(0, 0, 0, 0.0032, 0.0002, 0.009, 6)
        .pop();
    b.col('#3a2a1c').tube(
      Array.from({ length: 9 }, (_, i) => [-0.2 + i * 0.0105, -0.003 - i * 0.001, 0.016 + 0.034 * Math.sqrt(i / 9)]),
      0.0016,
      5,
    );
    b.use(mat(null, { rough: 0.2, key: 'h3button' }), '#efe6d0')
      .push()
      .t(-0.118, 0.02, 0.0415)
      .s(1, 1, 0.4)
      .sphere(0, 0, 0, 0.0135, 0.0135, 0.0135, 14, 8)
      .pop();
    b.col('#1c1513').push().t(-0.119, 0.02, 0.046).s(1, 1, 0.4).sphere(0, 0, 0, 0.0065, 0.0065, 0.0065, 12, 8).pop();
  } else {
    b.push().rz(-0.5);
    b.use(mat(null, { rough: 0.3, metal: 0.85, key: 'h3tin' }), '#c9a94e');
    b.push().rz(PI / 2);
    b.cyl(0, -0.06, 0, 0.0125, 0.0125, 0.15, 22);
    b.col('#8c2f24').cyl(0, 0.06, 0, 0.0132, 0.0132, 0.008, 22).cyl(0, -0.052, 0, 0.0132, 0.0132, 0.006, 22);
    b.col('#d8d2c2').cyl(0, -0.128, 0, 0.0026, 0.0026, 0.08, 8);
    b.use(mat('wood', { rough: 0.5 }), '#b0341f').sphere(0, -0.132, 0, 0.0125, 0.0115, 0.0125, 14, 10);
    b.pop();
    b.use(mat(null, { rough: 0.3, metal: 0.85, key: 'h3tin' }), '#c9a94e').box(-0.106, 0.001, 0, 0.034, 0.016, 0.02, { r: 0.005 });
    b.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#17120e').box(-0.066, 0.0118, 0, 0.012, 0.004, 0.014);
    b.pop();
  }
  /* the bow has the colour of its bottles */
  const c = PRIZES[p].ribbon,
    [x, y, z, k] = p === 'moth' ? [0, 0.062, 0.058, 1] : p === 'pike' ? [0.118, -0.004, 0.034, 0.9] : [-0.03, 0.016, 0.018, 0.7];
  b.use(mat(null, { rough: 0.5, key: 'h3ribbon', side: THREE.DoubleSide }), c)
    .push()
    .t(x, y, z)
    .s(k);
  for (const s of [-1, 1]) {
    b.tube(
      Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * PI;
        return [s * 0.032 * Math.sin(a) * (0.6 + 0.4 * Math.sin(a)), 0.014 * Math.cos(a) * Math.sin(a) * 1.6, 0.006 * Math.sin(a)];
      }),
      0.0052,
      6,
    );
    b.tube(
      [
        [0, 0, 0],
        [s * 0.012, -0.022, 0.004],
        [s * 0.021, -0.046, 0.001],
      ],
      0.0042,
      5,
    );
  }
  b.sphere(0, 0, 0.003, 0.0085, 0.0085, 0.0075, 10, 8);
  b.pop();
  b.build(g);
  return g;
}

// ---------------------------------------------------------------- the stand
export class RingStand {
  g = new THREE.Group();
  bottles: Bottle[] = [];
  prizes = {} as Record<Prize, THREE.Group>;
  private junk: { dispose(): void }[] = [];
  constructor() {
    const g = this.g,
      b = new Builder();
    // ---- three steps under a striped cloth, and a painted cloth behind them
    const cl = this.tex(512, 128, (q) => {
        for (let i = 0; i < 16; i++) {
          q.fillStyle = i % 2 ? '#8c2f24' : '#e9dcbc';
          q.fillRect(i * 32, 0, 32, 128);
        }
        const s = q.createLinearGradient(0, 0, 0, 128);
        s.addColorStop(0, 'rgba(20,10,8,0)');
        s.addColorStop(1, 'rgba(20,10,8,.45)');
        q.fillStyle = s;
        q.fillRect(0, 0, 512, 128);
      }),
      cm = this.face(cl, 0.95);
    TIER.forEach((t) => {
      b.use(mat('plank', { rough: 0.7 }), '#a07a4a').box(0, t.y - 0.022, t.z, 1.24, 0.022, 0.21, { r: 0.003 });
      b.use(mat('wood', { rough: 0.8 }), '#4a3020').box(0, 0, t.z - 0.02, 1.2, t.y - 0.022, 0.16);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.11), cm);
      q.position.set(0, t.y - 0.077, t.z + 0.1065);
      q.receiveShadow = true;
      g.add(q);
    });
    const sky = this.tex(1024, 640, (q, w, h) => {
        const s = q.createLinearGradient(0, 0, 0, h);
        s.addColorStop(0, '#0d1c4a');
        s.addColorStop(1, '#1f4a86');
        q.fillStyle = s;
        q.fillRect(0, 0, w, h);
        const r = rng(35);
        q.fillStyle = '#c99a3e';
        for (let i = 0; i < 46; i++) {
          const x = r() * w,
            y = r() * h * 0.8,
            z = r.r(3, 9);
          q.beginPath();
          for (let j = 0; j < 10; j++) {
            const a = (j / 10) * TAU - PI / 2,
              d = j % 2 ? z * 0.42 : z;
            q.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
          }
          q.fill();
        }
        /* on both sides of the great moth, near enough for a narrow window */
        q.fillStyle = '#d3bd8c';
        q.textAlign = 'center';
        q.font = `62px ${CAP}`;
        q.fillText('Ring', w / 2 - 176, 118);
        q.fillText('it,', w / 2 - 176, 178);
        q.fillText('it’s', w / 2 + 176, 118);
        q.fillText('yours', w / 2 + 176, 178);
        /* brush marks: somebody painted this in a garage */
        for (let i = 0; i < 160; i++) {
          q.fillStyle = `rgba(${r() < 0.5 ? '255,244,214' : '6,10,20'},${r.r(0.02, 0.06)})`;
          q.fillRect(r() * w, r() * h, r.r(40, 220), r.r(2, 7));
        }
      }),
      bk = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.32, 20, 1), this.face(sky, 0.95, 0.34)),
      bp = bk.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bp.count; i++) bp.setZ(i, 0.016 * Math.sin(bp.getX(i) * 8.3) + 0.01 * Math.sin(bp.getX(i) * 19));
    bk.geometry.computeVertexNormals();
    bk.position.set(0, 1.42, -0.69);
    bk.receiveShadow = true;
    g.add(bk);
    b.build(g);
    // ---- bottles
    const glass = mat(null, { rough: 0.1, env: 1.5, key: 'h3glass' }),
      tone = ['#1f4a30', '#5a2c14', '#28543a', '#6a7d78', '#4a2412'];
    TIER.forEach((t, row) => {
      for (let i = 0; i < t.n; i++) {
        const x = (i - (t.n - 1) / 2) * t.dx,
          m = new THREE.Group(),
          q = mid(),
          /* honest work: this one stands on a knot in the wood */
          lean = row === 1 && i === 2 ? -0.17 : 0;
        q.use(glass, tone[(row * 2 + i * 3) % tone.length]).lathe(0, 0, 0, GLASS, 22);
        q.use(mat(null, { rough: 0.5, key: 'h3ribbon', side: THREE.DoubleSide }), PRIZES[t.p].ribbon);
        q.tube(
          Array.from({ length: 17 }, (_, j) => [Math.sin((j / 16) * TAU) * 0.0162, 0.194, Math.cos((j / 16) * TAU) * 0.0162]),
          0.0046,
          6,
          false,
        );
        for (const s of [-1, 1])
          q.tube(
            [
              [0, 0.194, 0.018],
              [s * 0.012, 0.181, 0.026],
              [s * 0.016, 0.163, 0.034],
            ],
            0.0034,
            5,
          );
        q.build(m);
        m.position.set(x, t.y, t.z);
        m.rotation.z = lean;
        g.add(m);
        const up = V(0, 1, 0).applyEuler(m.rotation);
        this.bottles.push({
          g: m,
          prize: t.p,
          up,
          neck: V().copy(m.position).addScaledVector(up, NECK),
          drop: NECK - SHOULDER,
          wob: 0,
          a: lean,
          rings: 0,
        });
      }
    });
    // ---- the three prizes, and a goose that is not for sale
    (['moth', 'pike', 'whistle'] as Prize[]).forEach((p) => {
      const m = (this.prizes[p] = prizeModel(p));
      m.position.set(p === 'moth' ? 0 : p === 'pike' ? -0.33 : 0.33, p === 'moth' ? 1.72 : 1.56, p === 'moth' ? -0.56 : -0.59);
      if (p === 'pike') m.rotation.set(0, 0.15, 0.32);
      m.userData.home = [m.position.clone(), m.quaternion.clone()];
      g.add(m);
    });
    const gg = new THREE.Group(),
      q = mid();
    q.use(mat(null, { rough: 0.6, key: 'h3plaster' }), '#efe9da');
    q.push().rz(0.12).s(1, 0.82, 0.72).sphere(0.012, 0.094, 0, 0.088, 0.088, 0.088, 18, 14).pop();
    q.tube(
      [
        [-0.05, 0.12, 0],
        [-0.064, 0.18, 0],
        [-0.056, 0.24, 0],
        [-0.05, 0.3, 0],
        [-0.056, 0.336, 0],
      ],
      (t) => lerp(0.032, 0.0165, smooth(0, 0.45, t)),
      14,
    );
    q.sphere(-0.064, 0.342, 0, 0.026, 0.021, 0.0205, 14, 10);
    q.prism(
      [
        [0.07, 0.1],
        [0.13, 0.15],
        [0.08, 0.075],
      ].reverse(),
      -0.02,
      0.02,
    );
    q.col('#d98a2e')
      .push()
      .t(-0.084, 0.339, 0)
      .rz(PI / 2)
      .cyl(0, 0, 0, 0.0092, 0.003, 0.03, 10)
      .pop();
    q.use(mat(null, { rough: 0.2, key: 'h3button' }), '#1a1412');
    for (const s of [-1, 1]) q.sphere(-0.07, 0.349, s * 0.0185, 0.0035, 0.0035, 0.0025, 8, 6);
    q.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#7a6a50').cyl(0, 0, 0, 0.055, 0.05, 0.03, 18);
    q.build(gg);
    gg.position.set(0.52, 1.19, -0.43);
    gg.rotation.y = 0.35;
    g.add(gg);
    const nk = V(-0.052, 0.375, 0).applyEuler(gg.rotation).add(gg.position);
    this.bottles.push({ g: gg, prize: 'goose', neck: nk, up: V(0, 1, 0), drop: 0.205, wob: 0, a: 0, rings: 0 });
    g.traverse((m: any) => m.isMesh && (m.castShadow = m !== bk));
  }
  private tex(w: number, h: number, f: (g: G, w: number, h: number) => void) {
    const [c, g] = canvas(w, h);
    f(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this.junk.push(t);
    return t;
  }
  /** `own`: how much of its colour is left when the light is as yellow as it is at a fair */
  private face(t: THREE.Texture, rough: number, own = 0) {
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: rough, side: THREE.DoubleSide });
    if (own) {
      m.emissive.set('#5a78ff').multiplyScalar(own);
      m.emissiveMap = t;
    }
    patch(m, {});
    this.junk.push(m);
    return m;
  }
  dispose() {
    this.g.removeFromParent();
    this.g.traverse((m: any) => m.geometry?.dispose());
    this.junk.forEach((j) => j.dispose());
  }
}
/** put the bottles, the cloth and the prizes into a stall for good, so that they are there before and after the game: hand it to RingToss */
export function ringStand(w: World, at: THREE.Vector3 | number[] = FEST.at, yaw = FEST.yaw) {
  const s = new RingStand();
  s.g.position.copy(Array.isArray(at) ? V(at[0], at[1], at[2]) : at);
  s.g.rotation.y = yaw;
  w.scene.add(s.g);
  w.disposables.push(s);
  return s;
}
/** the stall called "Ring toss" on Lantern Night */
export const FEST = { at: V(-14, 0.03, -15), yaw: 0 };

// ---------------------------------------------------------------- the game
export interface Tossed {
  /** how many rings left the hand */
  thrown: number;
  /** what the bottles that were ringed belong to, in order ('goose' for the goose) */
  on: (Prize | 'goose')[];
  /** what the player goes home with */
  prize: Prize;
  /** false: it was given, not won */
  won: boolean;
  /** rings that kissed the glass */
  near: number;
  /** a ring came back across the counter */
  back: boolean;
  goose: boolean;
  /** the ring with the tape was thrown, and landed anyway */
  tamed: boolean;
  secs: number;
}
export interface RingOpts {
  /** the ground under the middle of the stall, and the way its front looks. Without it: the stall on Lantern Night */
  at?: THREE.Vector3;
  yaw?: number;
  /** a stand that is in the level already (see ringStand) */
  stand?: RingStand;
  rings?: number;
  /** 0 hard, 1 as it is, 2 for somebody small */
  ease?: number;
  /** people who stand where the lens is */
  hide?: Actor[];
  /** the hand that holds the ring: skin and sleeve. Usually those of whoever is being played */
  hand?: { skin: string; sleeve: string };
  /** a ring has been picked up: which one, how many are left after it, and whether it is the one with the tape */
  onRing?: (n: number, left: number, tape: boolean) => void;
  onThrow?: (n: number) => void;
  onHit?: (what: Prize | 'goose', n: number) => void;
  /** it kissed the glass and went the other way */
  onNear?: (n: number) => void;
  /** nothing at all: how many of these there have been */
  onMiss?: (n: number) => void;
  /** the taped ring has gone to the right for the first time */
  onBias?: () => void;
  /** a ring has rolled all the way back to the player */
  onBack?: () => void;
  onGoose?: () => void;
  /** this is the last one. `house`: it is an extra one, because the others all missed */
  onLast?: (house: boolean) => void;
  onPrize?: (p: Prize, won: boolean) => void;
}
interface Ring {
  g: THREE.Group;
  tape: boolean;
  st: 'peg' | 'hand' | 'fly' | 'on' | 'fall' | 'spin' | 'roll' | 'rest';
  p: THREE.Vector3;
  v: THREE.Vector3;
  /** the way through the middle of it */
  n: THREE.Vector3;
  t: number;
  T: number;
  p0: THREE.Vector3;
  ax: number;
  to: Bottle | null;
  how: 'on' | 'near' | 'miss';
  turn: number;
  tilt: number;
  ph: number;
  y0: number;
  /** the step it was over a moment ago, while it rolls home */
  over: number;
  hits: number;
  slot: number;
}
const Z = V(0, 0, 1),
  UP = V(0, 1, 0),
  GR = 9.8;
export class RingToss extends Stage<Tossed> {
  private stand: RingStand;
  private own = false;
  private rings: Ring[] = [];
  private inHand: Ring | null = null;
  private wait = 0.9;
  private held0 = 0;
  private sway = { x: 0, y: 0 };
  private handG = new THREE.Group();
  private peg = new THREE.Group();
  private thrown = 0;
  private misses = 0;
  private nears = 0;
  private got: Tossed['on'] = [];
  private came = false;
  private biased = false;
  private tamed = false;
  private house = false;
  private lastSaid = false;
  private phase: 'throw' | 'pick' | 'take' = 'throw';
  private pt = 0;
  private offer: Prize[] = [];
  private pick = 0;
  private secs = 0;
  private seen = 0;
  private bot0 = 0;
  constructor(public o: RingOpts = {}) {
    super();
    this.stand = o.stand ?? new RingStand();
    this.own = !o.stand;
    const touch = E.input.dev === 'touch';
    this.help = touch
      ? [
          ['Hold', 'Look through the ring'],
          ['Let go', 'Throw'],
        ]
      : [['use', 'Hold, wait for a quiet hand, let go']];
    this.cv.style.cursor = 'none';
    this.soft = 0.75;
    this.deep = 14;
    this.glide = 9;
  }
  protected build() {
    const o = this.o,
      root = this.root,
      s = this.stand;
    root.position.copy(o.at ?? (o.stand ? o.stand.g.position : FEST.at));
    root.rotation.y = o.yaw ?? (o.stand ? o.stand.g.rotation.y : FEST.yaw);
    root.updateMatrixWorld(true);
    if (this.own) {
      s.g.position.copy(root.position);
      s.g.rotation.y = root.rotation.y;
      E.world!.scene.add(s.g);
    }
    s.g.updateMatrixWorld(true);
    this.gone = o.hide ?? [];
    const b = mid();
    b.use(mat('wood', { rough: 0.5 }), '#8a5a30').cyl(0, 0, 0, 0.052, 0.05, 0.014, 26);
    b.cyl(0, 0.014, 0, 0.0095, 0.008, 0.115, 12).sphere(0, 0.132, 0, 0.013, 0.013, 0.013, 12, 8);
    b.build(this.peg);
    root.add(this.peg);
    const n = o.rings ?? 6;
    for (let i = 0; i < n; i++) this.make(i % 3 === 1, n - 1 - i);
    // ---- a hand: thumb, two fingers and a sleeve, seen from behind the ring
    const h = mid(),
      sk = mat(null, { rough: 0.62, key: 'h3skin' }),
      a = E.player.a as any,
      skin = o.hand?.skin ?? a?.look?.skin ?? '#d9a883',
      sl = o.hand?.sleeve ?? '#2c4a5c';
    h.use(sk, '#' + new THREE.Color(skin).multiplyScalar(0.72).getHexString());
    h.tube(
      [
        [0.066, -0.066, 0.012],
        [0.05, -0.052, 0.014],
        [0.036, -0.032, 0.0125],
        [0.0275, -0.0215, 0.0085],
      ],
      (t) => lerp(0.0112, 0.0074, t),
      10,
    );
    h.sphere(0.0268, -0.0206, 0.0082, 0.0076, 0.0076, 0.0072, 10, 8);
    for (const [q, w] of [
      [0, 0],
      [0.013, 0.006],
    ]) {
      h.tube(
        [
          [0.074 + q * 0.4, -0.058 + q * 0.4, -0.006],
          [0.058 + q, -0.03 + q * 0.8, -0.017],
          [0.042 + q, -0.0145 + q * 0.7, -0.0165],
          [0.0302 + q * 0.6, -0.0115 + q * 0.6 + w * 0.2, -0.0085],
        ],
        (t) => lerp(0.0102, 0.007, t),
        10,
      );
      h.sphere(0.0298 + q * 0.6, -0.0112 + q * 0.6 + w * 0.2, -0.0082, 0.0072, 0.0072, 0.0068, 10, 8);
    }
    h.tube(
      [
        [0.056, -0.042, -0.003],
        [0.074, -0.064, 0],
        [0.094, -0.09, 0.002],
        [0.112, -0.11, 0.004],
      ],
      (t) => 0.0125 + 0.0095 * Math.sin(PI * Math.min(1, 0.12 + t * 0.62)) - 0.005 * t,
      14,
    );
    h.use(mat('fabric', { rough: 0.9 }), sl);
    h.tube(
      [
        [0.101, -0.098, 0.003],
        [0.14, -0.142, 0.012],
        [0.23, -0.24, 0.03],
        /* long enough that nobody ever sees where it ends */
        [0.4, -0.43, 0.06],
        [0.57, -0.62, 0.085],
      ],
      (t) => 0.021 + 0.05 * t - 0.02 * t * t,
      14,
    );
    /* a cuff that has been let down once, because arms grow */
    h.tube(
      [
        [0.099, -0.096, 0.003],
        [0.112, -0.1105, 0.0055],
      ],
      0.0245,
      16,
    );
    h.build(this.handG);
    this.handG.visible = false;
    root.add(this.handG);
    this.light(root.localToWorld(V(0.1, 1.85, 0.62)), '#ffcf8c', 3.4, 3.6, 7);
  }
  private make(tape: boolean, slot: number) {
    const g = new THREE.Group(),
      b = mid(),
      N = 40,
      r = RI + RT,
      seg = (a0: number, a1: number, c: string, t: number) => {
        b.col(c);
        const n = Math.max(3, Math.round(((a1 - a0) / TAU) * N));
        b.tube(
          Array.from({ length: n + 1 }, (_, i) => {
            const a = lerp(a0, a1, i / n);
            return [Math.cos(a) * r, Math.sin(a) * r, 0];
          }),
          t,
          9,
          a1 - a0 < TAU - 0.01,
        );
      };
    b.use(mat('wood', { rough: 0.45 }), '#d8b27a');
    seg(0, TAU, '#d8b27a', RT);
    if (tape) {
      b.use(mat(null, { rough: 0.4, key: 'h3ribbon', side: THREE.DoubleSide }), '#b8281c');
      seg(1.1, 2.0, '#b8281c', RT * 1.16);
    }
    b.build(g);
    g.traverse((m: any) => m.isMesh && (m.castShadow = true));
    this.root.add(g);
    const q: Ring = {
      g,
      tape,
      st: 'peg',
      p: V(),
      v: V(),
      n: V(0, 1, 0),
      t: 0,
      T: 1,
      p0: V(),
      ax: 0,
      to: null,
      how: 'miss',
      turn: slot * 1.3,
      tilt: 0,
      ph: 0,
      y0: 0,
      over: 0,
      hits: 0,
      slot,
    };
    this.rings.push(q);
    return q;
  }
  protected sweep() {
    if (this.own) this.stand.dispose();
    else
      for (const p of Object.values(this.stand.prizes)) {
        p.position.copy(p.userData.home[0]);
        p.quaternion.copy(p.userData.home[1]);
        p.scale.setScalar(1);
        p.visible = true;
      }
  }
  protected layout() {
    const tall = upright(),
      d = tall ? this.fit(1.18, 0.9) : Math.max(this.fit(1.5, 0.93), 1.85);
    this.eye = V(0, tall ? 1.52 : 1.47, -0.2 + d);
    this.look = V(0, tall ? 1.33 : 1.3, -0.3);
    this.focus = d * 0.94;
    this.range = 1.5;
    this.peg.position.set(tall ? -0.26 : -0.55, 0.93, tall ? 0.42 : 0.46);
    this.root.updateMatrixWorld(true);
    this.root.localToWorld(this.eye);
    this.root.localToWorld(this.look);
  }
  // ---- sounds
  private clink(v = 0.2, f = 1) {
    snd({ rev: 0.2, v: 0.42 }, (d, t) => {
      const q = f * (1750 + Math.random() * 260);
      for (const [k, a, l] of [
        [1, 1, 0.34],
        [2.32, 0.5, 0.2],
        [3.9, 0.28, 0.12],
      ])
        A.osc(d, t, q * k, l, v * a);
      A.nz(d, t, 0.008, v, { f: 5200, q: 0.9 });
    });
  }
  private tok(v = 0.3, f = 1) {
    snd({}, (d, t) => {
      A.osc(d, t, 520 * f, 0.05, v, { to: 330 * f, w: 'triangle' });
      A.nz(d, t, 0.02, v * 0.9, { f: 1700 * f, q: 1.3 });
    });
  }
  private whish(v = 0.2) {
    snd({ v: 1.7 }, (d, t) => A.nz(d, t, 0.36, v, { k: 'pink', f: 520, to: 1500, q: 1.1, a: 0.12 }));
  }
  // ---- playing
  play(dt: number) {
    this.secs += dt;
    this.pt += dt;
    if (this.phase === 'throw') this.toss(dt);
    else if (!this.ended) this.prize(dt);
    for (const r of this.rings) this.move(r, dt);
    for (const b of this.stand.bottles) {
      b.wob = Math.max(0, b.wob - dt * 1.4);
      if (b.prize !== 'goose') b.g.rotation.z = b.a + 0.09 * b.wob * b.wob * Math.sin(this.t * 27);
      else b.g.rotation.z = 0.05 * b.wob * Math.sin(this.t * 19);
    }
  }
  private left() {
    return this.rings.filter((r) => r.st === 'peg');
  }
  private take() {
    const l = this.left().sort((a, b) => b.slot - a.slot)[0];
    if (!l) return;
    l.st = 'hand';
    l.t = 0;
    this.inHand = l;
    this.held0 = 0;
    this.tok(0.16, 1.5);
    const n = this.left().length;
    this.o.onRing?.(this.thrown + 1, n, l.tape);
    if (!n && !this.lastSaid) {
      this.lastSaid = true;
      this.o.onLast?.(this.house);
    }
  }
  private toss(dt: number) {
    const r = this.inHand,
      i = E.input;
    if (!r) {
      this.wait -= dt;
      const busy = this.rings.some((q) => q.st === 'fly' || q.st === 'roll' || (q.st === 'on' && q.t < 0.7) || (q.st === 'fall' && q.t < 0.5));
      if (this.wait > 0 || busy) return;
      if (this.left().length) {
        /* somebody who tests this does not need to see all six */
        if (!(this.quick && this.got.length)) return this.take();
      }
      const won = this.got.filter((q) => q !== 'goose');
      if (!this.quick && !won.length && !this.house) {
        /* nobody leaves with nothing */
        this.house = true;
        this.lastSaid = false;
        this.make(false, 0);
        this.wait = 0.7;
        return;
      }
      if (this.rings.some((q) => q.st === 'fall' || q.st === 'spin')) return;
      this.toPrize();
      return;
    }
    r.t += dt;
    const V0 = Math.min(this.W, this.H) * 0.62;
    this.steer(dt, V0 * (this.on ? 0.42 : 1));
    if (this.bot) this.robot(dt);
    else if (this.keys) {
      /* a stick is not a hand: the nearest bottle pulls a little */
      const b = this.aimed();
      if (b && !i.mx && !i.my) {
        const [x, y] = this.onSheet(this.toW(b.b.neck));
        this.cx = damp(this.cx, x, 1.1, dt);
        this.cy = damp(this.cy, y, 1.1, dt);
      }
    }
    if (this.on && r.t > 0.25) this.held0 += dt;
    const h = this.held0,
      wild = this.on ? lerp(1, 0.13, smooth(0.05, 0.85, h)) + Math.max(0, h - 1.7) * 0.34 : 0.5,
      A0 = this.H * 0.052 * Math.min(wild, 1.5);
    this.sway.x = damp(this.sway.x, (noise2(this.t * 0.9, 3) - 0.5) * 2 * A0 + Math.sin(this.t * 2.3) * A0 * 0.4, 14, dt);
    this.sway.y = damp(this.sway.y, (noise2(this.t * 0.8, 17) - 0.5) * 2 * A0 + Math.cos(this.t * 1.7) * A0 * 0.4, 14, dt);
    if (this.off && r.t > 0.25) {
      if (h > 0.12) this.fling(r);
      this.held0 = 0;
    }
  }
  private toW(p: THREE.Vector3) {
    return this.stand.g.localToWorld(V().copy(p));
  }
  private aimXY(): [number, number] {
    const up = E.input.dev === 'touch' && !this.keys ? 76 : 0;
    return [clamp(this.cx + this.sway.x, 0, this.W), clamp(this.cy - up + this.sway.y, 0, this.H)];
  }
  /** the bottle one sees through the ring */
  private aimed() {
    const [x, y] = this.aimXY();
    let best = 1e9,
      b: Bottle | null = null;
    for (const q of this.stand.bottles) {
      const [a, c] = this.onSheet(this.toW(q.neck)),
        d = Math.hypot(a - x, c - y);
      if (d < best) {
        best = d;
        b = q;
      }
    }
    return b && best < this.H * 0.16 ? { b, d: best } : null;
  }
  private fling(r: Ring) {
    const [x, y] = this.aimXY(),
      ray = this.ray(x, y).ray,
      inv = this.root.worldToLocal.bind(this.root),
      o0 = inv(V().copy(ray.origin)),
      d = inv(V().copy(ray.origin).add(ray.direction)).sub(o0).normalize(),
      a = this.aimed();
    this.thrown++;
    this.inHand = null;
    const at = (z: number) =>
        V()
          .copy(o0)
          .addScaledVector(d, (z - o0.z) / d.z),
      L = V();
    r.to = null;
    r.how = 'miss';
    r.ax = 0;
    if (a) {
      /* too high is too far, too low is too short */
      const p = at(a.b.neck.z),
        ex = p.x - a.b.neck.x + (r.tape ? 0.066 : 0),
        ez = (p.y - a.b.neck.y) * 1.05,
        e = Math.hypot(ex, ez),
        ease = this.o.ease ?? 1,
        cap = (this.house ? 0.15 : 0.024 + 0.014 * ease + 0.0075 * this.misses * ease) + (a.b.prize === 'goose' ? 0.008 : 0);
      L.set(a.b.neck.x + ex, a.b.neck.y, a.b.neck.z - ez);
      r.to = a.b;
      r.how = e < cap ? 'on' : e < cap + 0.052 ? 'near' : 'miss';
      if (r.how === 'on') L.copy(a.b.neck).add(V(ex * 0.25, 0.004, -ez * 0.25));
      if (r.tape) {
        r.ax = 1;
        if (r.how === 'on') this.tamed = true;
      }
    } else {
      const p = at(-0.3);
      L.set(p.x, Math.max(1.0, Math.min(p.y, 1.7)), -0.3);
      if (r.tape) L.x += 0.07;
    }
    r.st = 'fly';
    r.t = 0;
    r.T = 0.46 + 0.07 * r.p.distanceTo(L);
    r.p0.copy(r.p);
    r.v
      .copy(L)
      .sub(r.p)
      .divideScalar(r.T)
      .add(V(0, 0.5 * GR * 0.62 * r.T, 0));
    this.whish(0.24);
    this.wait = 0.5;
    this.o.onThrow?.(this.thrown);
  }
  /** what is under a ring: the steps, the counter, or the ground */
  private floor(p: THREE.Vector3) {
    if (p.z > 0.3 && p.z < 0.93 && Math.abs(p.x) < 1.35) return 0.93;
    if (Math.abs(p.x) > 0.63) return 0;
    for (const t of TIER) if (Math.abs(p.z - t.z) < 0.11) return t.y;
    return p.z > 0.1 && p.z <= 0.3 ? 0.86 : 0;
  }
  private move(r: Ring, dt: number) {
    r.t += r.st === 'hand' ? 0 : dt;
    if (r.st === 'peg') {
      r.p.copy(this.peg.position).add(V(0, 0.016 + RT + r.slot * RT * 2.05, 0));
      r.n.set(0.02 * Math.sin(r.slot * 2.3), 1, 0.03 * Math.cos(r.slot * 1.7));
    } else if (r.st === 'fly') {
      const t = Math.min(r.t, r.T);
      r.p.copy(r.p0).addScaledVector(r.v, t);
      r.p.y -= 0.5 * GR * 0.62 * t * t;
      /* the tape: it starts out straight and thinks better of it */
      if (r.ax) r.p.x += -0.05 * Math.sin((t / r.T) * PI) * r.ax;
      const k = smooth(0.05, 0.75, t / r.T);
      r.n.copy(Z).lerp(UP, k).normalize();
      r.n.x += 0.1 * Math.sin(r.t * 21) * (1 - k * 0.6);
      r.n.normalize();
      r.turn += dt * 11;
      if (r.t >= r.T) this.arrive(r);
    } else if (r.st === 'on') {
      const b = r.to!,
        q = clamp(r.t / 0.34),
        w = Math.exp(-r.t * 5.2),
        y = lerp(0, b.drop - r.y0, q * q);
      r.p.copy(b.neck).addScaledVector(b.up, -y);
      r.ph += dt * (13 + 34 * (1 - w));
      r.tilt = 0.55 * w;
      r.n
        .copy(b.up)
        .add(V(Math.sin(r.ph) * r.tilt, 0, Math.cos(r.ph) * r.tilt))
        .normalize();
      r.p.x += Math.sin(r.ph) * 0.01 * w;
      r.p.z += Math.cos(r.ph) * 0.01 * w;
      const n = [0, 0.13, 0.225, 0.3, 0.355, 0.4, 0.435, 0.465, 0.49];
      while (r.hits < n.length && r.t >= n[r.hits]) {
        this.clink(0.26 * Math.pow(0.8, r.hits), 1 + 0.02 * r.hits);
        r.hits++;
      }
    } else if (r.st === 'fall') {
      r.v.y -= GR * dt;
      r.p.addScaledVector(r.v, dt);
      r.turn += dt * 6;
      r.ph += dt * 9;
      r.n.set(Math.sin(r.ph) * 0.5, 1, Math.cos(r.ph * 0.7) * 0.5).normalize();
      const f = this.floor(r.p) + RT;
      if (r.p.y < f && r.v.y < 0) {
        r.p.y = f;
        const v = Math.abs(r.v.y);
        if (f > 0.5) this.tok(clamp(v * 0.13, 0.05, 0.4), 0.9 + Math.random() * 0.3);
        else if (v > 0.6) snd({ v: 2.6 }, (d, t) => A.nz(d, t, 0.09, 0.2, { k: 'brown', ty: 'lowpass', f: 500 }));
        r.v.set(r.v.x * 0.55, v * 0.3, r.v.z * 0.55);
        r.hits++;
        /* the first one that misses for good changes its mind and comes home */
        if (!this.came && f > 0.5 && r.how === 'miss' && !this.house && !this.quick) {
          this.came = true;
          r.st = 'roll';
          r.t = 0;
          r.over = 0;
          r.p0.copy(r.p);
          return;
        }
        if (v < 0.9) {
          r.st = 'spin';
          r.t = 0;
          r.tilt = 0.4;
          r.y0 = f;
        }
      }
      if (r.t > 4) r.st = 'rest';
    } else if (r.st === 'spin') {
      r.tilt *= Math.exp(-2.4 * dt);
      const was = r.ph,
        sp = Math.min(60, 7 / Math.sqrt(Math.max(r.tilt, 0.01)));
      r.ph += dt * sp;
      if (Math.floor(was / PI) !== Math.floor(r.ph / PI)) this.tok(0.16 * Math.sqrt(r.tilt), 1.5);
      r.p.y = r.y0 + Math.sin(r.tilt) * (RI + RT) * 0.5;
      r.n.set(Math.sin(r.ph) * Math.sin(r.tilt), Math.cos(r.tilt), Math.cos(r.ph) * Math.sin(r.tilt));
      if (r.tilt < 0.02) {
        r.st = 'rest';
        r.n.set(0, 1, 0);
        r.t = 0;
      }
    } else if (r.st === 'roll') {
      const T = 1.7,
        q = clamp(r.t / T),
        e = 1 - Math.pow(1 - q, 1.8),
        lane = upright() ? 0.1 : 0.16,
        z0 = r.p.z,
        y0 = r.y0;
      r.p.z = lerp(r.p0.z, upright() ? 0.5 : 0.54, e);
      r.p.x = lerp(r.p0.x, lane, smooth(0, 0.8, e)) + 0.012 * Math.sin(q * 14);
      const f = this.floor(r.p) + RI + RT * 2;
      /* down the steps, one after the other, with one knock for each */
      if (r.over && f < r.over - 0.01) this.tok(0.34, 0.8 + Math.random() * 0.2);
      r.over = f;
      r.y0 = damp(y0 || r.p.y, f, 13, dt);
      if (Math.abs(r.y0 - f) < 0.004) r.y0 = f;
      r.p.y = r.y0;
      const a = Math.atan2(r.p.x - r.p0.x, r.p.z - r.p0.z + 0.001);
      r.n.set(Math.cos(a), 0.1 * Math.sin(q * 11) * (0.4 + q), -Math.sin(a)).normalize();
      r.turn -= ((r.p.z - z0) / (RI + RT)) * 1;
      if (q >= 1) {
        r.st = 'spin';
        r.t = 0;
        r.tilt = 1.1;
        r.y0 = 0.93 + RT;
        r.how = 'near';
        this.o.onBack?.();
      }
    } else if (
      r.st === 'rest' &&
      this.came &&
      r.p.z > 0.4 &&
      r.p.z < 0.7 &&
      r.t > 0.35 &&
      this.phase === 'throw' &&
      r.how === 'near' &&
      !r.to?.rings &&
      this.rolled !== r
    ) {
      /* and is picked up again */
      this.rolled = r;
      r.slot = this.left().length;
      r.st = 'peg';
      this.tok(0.2, 1.4);
      this.lastSaid = false;
    }
  }
  private rolled: Ring | null = null;
  private arrive(r: Ring) {
    const b = r.to;
    r.t = 0;
    r.hits = 0;
    if (b && r.how === 'on') {
      r.st = 'on';
      r.y0 = b.rings * RT * 2.05;
      b.rings++;
      b.wob = 1;
      this.got.push(b.prize);
      if (b.prize === 'goose') this.o.onGoose?.();
      else {
        this.o.onHit?.(b.prize, this.got.length);
        A.sfx('check', { v: 0.6 });
      }
      return;
    }
    r.st = 'fall';
    const vz = r.v.z * 0.32;
    r.v.set(r.v.x * 0.25 + (r.ax ? 0.12 : 0), -1.2, vz);
    if (b && r.how === 'near') {
      this.nears++;
      b.wob = 1;
      this.clink(0.4);
      const dx = r.p.x - b.neck.x,
        dz = r.p.z - b.neck.z,
        l = Math.hypot(dx, dz) || 1;
      r.v.set((dx / l) * 0.8, 1.25, (dz / l) * 0.5 + 0.15);
      this.o.onNear?.(this.nears);
    } else {
      this.misses++;
      this.o.onMiss?.(this.misses);
    }
    if (r.ax && !this.biased) {
      this.biased = true;
      this.o.onBias?.();
    }
  }
  // ---- the end: something to carry home
  private toPrize() {
    const w = this.got.filter((q): q is Prize => q !== 'goose');
    this.offer = (['moth', 'pike', 'whistle'] as Prize[]).filter((p) => w.includes(p));
    const won = this.offer.length > 0;
    if (!won) this.offer = ['whistle'];
    this.pick = 0;
    this.pt = 0;
    this.phase = this.offer.length > 1 ? 'pick' : 'take';
    A.sfx('shopbell', { v: 0.3 });
    this.tell(this.phase === 'take' ? [] : E.input.dev === 'touch' ? [['Tap', 'Take it']] : [['use', 'Take it']]);
    if (this.phase === 'take') this.choose(0);
  }
  private choose(i: number) {
    this.pick = i;
    this.phase = 'take';
    this.pt = 0;
    this.tell([]);
    const won = this.got.some((q) => q !== 'goose');
    this.o.onPrize?.(this.offer[i], won);
    snd({ v: 2.2 }, (d, t) => {
      A.nz(d, t, 0.12, 0.2, { k: 'pink', f: 500, q: 0.7, a: 0.04 });
      if (this.offer[i] === 'whistle') A.osc(d, t + 0.35, 620, 0.5, 0.03, { to: 1500, w: 'triangle', a: 0.05, hold: true });
    });
  }
  private prize(dt: number) {
    if (this.phase === 'pick') {
      this.steer(dt, this.W * 0.7);
      if (E.input.hit.has('left')) this.cx = this.W * 0.2;
      if (E.input.hit.has('right')) this.cx = this.W * 0.8;
      const n = this.offer.length;
      if (upright()) this.pick = clamp(Math.floor(((this.cy - this.H * 0.2) / (this.H * 0.6)) * n), 0, n - 1);
      else this.pick = clamp(Math.floor(((this.cx - this.W * 0.14) / (this.W * 0.72)) * n), 0, n - 1);
      if (this.pt > 0.8 && (this.hit || (this.bot && this.pt > 1.6))) this.choose(this.bot ? 0 : this.pick);
      return;
    }
    if (this.quick || (this.pt > 0.9 && this.hit) || this.pt > (this.bot ? 2 : 4.2)) {
      const won = this.got.some((q) => q !== 'goose');
      this.win(
        {
          thrown: this.thrown,
          on: this.got,
          prize: this.offer[this.pick],
          won,
          near: this.nears,
          back: this.came,
          goose: this.got.includes('goose'),
          tamed: this.tamed,
          secs: this.secs,
        },
        0.3,
      );
    }
  }
  /** a player who likes the moth, and is not very good */
  private robot(dt: number) {
    const r = this.inHand!,
      row = this.quick ? 0 : [2, 0, 1, 2, 1, 0][(this.thrown + 1) % 6],
      c = this.stand.bottles.filter((b) => b.prize === TIER[row].p),
      b = c[this.thrown % c.length],
      p = V().copy(b.neck);
    if (r.tape && this.biased) p.x -= 0.066;
    if (this.thrown === 0 && !this.quick) p.x += 0.13;
    const [x, y] = this.onSheet(this.toW(p)),
      up = E.input.dev === 'touch' ? 76 : 0,
      f = this.quick ? 60 : 5;
    this.cx = damp(this.cx, x, f, dt);
    this.cy = damp(this.cy, y + up, f, dt);
    this.bot0 += dt;
    if (this.bot0 < (this.quick ? 0.05 : 0.9)) return;
    this.on = true;
    this.held0 += dt;
    if (this.held0 > (this.quick ? 0.2 : 0.95)) {
      if (this.quick) this.sway.x = this.sway.y = 0;
      this.bot0 = 0;
      this.on = false;
      this.fling(r);
      this.held0 = 0;
    }
  }
  protected pose(dt: number) {
    const c = E.cam,
      tall = upright(),
      r = this.inHand;
    this.seen += dt;
    if (r) {
      const [x, y] = this.aimXY(),
        ray = this.ray(x, y).ray,
        D = tall ? 0.72 : 0.62,
        k = io(r.t / 0.35),
        pull = this.on ? 0.05 * smooth(0, 0.5, this.held0) : 0,
        w = V()
          .copy(ray.origin)
          .addScaledVector(ray.direction, D - pull),
        l = this.root.worldToLocal(w),
        from = V()
          .copy(this.peg.position)
          .add(V(0, 0.09, 0));
      r.p.lerpVectors(from, l, k);
      r.p.y += Math.sin(k * PI) * 0.03;
      const back0 = this.root.worldToLocal(V().copy(c.position)).sub(r.p).normalize();
      r.n.copy(UP).lerp(back0, k).normalize();
      r.n.x += 0.0016 * this.sway.x;
      r.n.normalize();
      r.turn = 0;
      this.handG.visible = true;
      this.handG.position.copy(r.p);
      this.handG.quaternion.setFromUnitVectors(Z, r.n);
      this.handG.scale.setScalar(k);
    } else this.handG.visible = false;
    for (const q of this.rings) {
      q.g.position.copy(q.p);
      Q.setFromUnitVectors(Z, q.n);
      q.g.quaternion.copy(Q);
      q.g.rotateZ(q.turn);
    }
    if (this.phase !== 'throw') {
      const n = this.offer.length,
        k = back(clamp(this.pt / 0.7), 1.1),
        D = 0.95,
        h = 2 * D * Math.tan((this.fov * PI) / 360),
        w = h * (this.W / this.H);
      this.offer.forEach((p, i) => {
        const m = this.stand.prizes[p],
          home = m.userData.home as [THREE.Vector3, THREE.Quaternion],
          t = i - (n - 1) / 2,
          mine = this.phase === 'take' && i === this.pick,
          to =
            this.phase === 'pick' || mine
              ? this.phase === 'pick'
                ? tall
                  ? V(0, -t * h * 0.24, -D)
                  : V((t * w * 0.72) / n, 0, -D)
                : V(0, 0.01, -D * 0.82)
              : null;
        if (!to) {
          m.position.lerp(home[0], 1 - Math.exp(-6 * dt));
          m.quaternion.slerp(home[1], 1 - Math.exp(-6 * dt));
          return;
        }
        const s = this.stand.g,
          l = s.worldToLocal(to.applyMatrix4(c.matrixWorld)),
          q = new THREE.Quaternion().copy(s.quaternion).invert().multiply(c.quaternion),
          a = this.phase === 'pick' ? Math.max(0, k) : 1 - Math.exp(-7 * dt);
        q.multiply(Q.setFromAxisAngle(UP, 0.35 * Math.sin(this.t * 1.5 + i))).multiply(Q2.setFromAxisAngle(Z, this.offer[i] === 'pike' ? 0.15 : 0));
        if (this.phase === 'pick') {
          m.position.lerpVectors(home[0], l, a);
          m.quaternion.slerpQuaternions(home[1], q, clamp(a));
        } else {
          m.position.lerp(l, a);
          m.quaternion.slerp(q, a);
        }
        const big = Math.min(1, (w * 0.8) / 0.42 / (tall ? 1 : n)) * (this.phase === 'pick' ? (i === this.pick ? 1.1 : 0.9) : 1.12);
        m.scale.setScalar(damp(m.scale.x, big, 9, dt));
      });
      this.focus = damp(this.focus, D * 0.85, 5, dt);
      this.range = 0.4;
      const F = E.pool.face;
      c.localToWorld(F.p.set(-0.4, 0.35, -0.2));
      F.i = 0.7 * E.pool.faceK * smooth(0, 0.5, this.pt);
      F.r = 2.4;
    }
  }
  draw(g: G) {
    const r = this.inHand;
    this.foot(g, 0.72);
    if (r && r.t > 0.35 && !this.bot) {
      /* how quiet the hand is: a thin line round the ring that closes, and trembles when it gets tired */
      const [x, y] = this.aimXY(),
        k = smooth(0.05, 0.85, this.held0),
        tired = clamp((this.held0 - 1.7) * 0.8),
        R0 = (((RI + RT * 2) / (upright() ? 0.72 : 0.62)) * this.H) / (2 * Math.tan((this.fov * PI) / 360)) + 9;
      if (this.held0 > 0.02) {
        g.save();
        g.lineCap = 'round';
        g.lineWidth = 3;
        g.strokeStyle = `rgba(${Math.round(lerp(247, 224, tired))},${Math.round(lerp(236, 92, tired))},${Math.round(lerp(214, 60, tired))},${0.35 + 0.5 * k})`;
        g.beginPath();
        g.arc(x, y, R0 + (1 - k) * 26 + tired * 5 * Math.sin(this.t * 40), 0, TAU);
        g.stroke();
        g.restore();
      }
    }
    if (this.phase === 'pick' && this.pt > 0.5) {
      const p = this.offer[this.pick],
        m = this.stand.prizes[p].getWorldPosition(V()),
        [x, y] = this.onSheet(m);
      slip(g, PRIZES[p].name, clamp(x, 100, this.W - 100), Math.min(this.H - 70, y + this.H * (upright() ? 0.1 : 0.25)), {
        size: 19,
        a: smooth(0.5, 0.8, this.pt),
      });
      slip(g, 'Which one?', this.W / 2, upright() ? 96 : 44, { size: 18, rot: -0.03, tape: false, a: smooth(0.5, 0.8, this.pt) });
    }
    if (this.phase === 'take' && this.pt > 0.5) {
      const p = this.offer[this.pick];
      slip(g, PRIZES[p].name, this.W / 2, this.H * (upright() ? 0.72 : 0.86), { size: 21, a: smooth(0.5, 0.9, this.pt) });
    }
  }
}
const Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion();

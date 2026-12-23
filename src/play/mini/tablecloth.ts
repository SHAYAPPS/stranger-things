// The checked tablecloth is the lake. One lifts it into hills, and somebody pushes a mug underneath so that they stay. A sugar bowl is
// the church, a fork is the mast, a pasty is the dam, and salt, pepper, a battery and a lipstick are people. Everybody has to be where
// they must be at one o'clock; whoever does not like it reaches across the table and says so with a hand. The rope is poured in salt.
import * as THREE from 'three';
import { A, BELLS } from '../../core/audio';
import { hz } from '../../core/sound';
import { E } from '../../core/engine';
import type { Actor } from '../../actors/actor';
import { canvas, clamp, damp, lerp, rng, smooth, PI, TAU, V } from '../../core/util';
import { glow, mat, patch } from '../../gfx/materials';
import { Stage, Rub, mid, here, slip, snd, io, out, upright, OV, PM, type G } from './h3-bench';
import { Fingers } from './h3-fingers';

// ---------------------------------------------------------------- the plan
export type PieceKind = 'salt' | 'pepper' | 'cap' | 'battery' | 'lipstick' | 'pencil' | 'button' | 'biscuit';
export type PlaceKind = 'sugar' | 'opener' | 'spoon' | 'butter' | 'fork' | 'candle' | 'pasty' | 'ring' | 'none';
export interface Piece {
  id: string;
  /** on the slip of paper beside it */
  name: string;
  thing: PieceKind;
  /** the place where it belongs */
  to: string;
}
export interface Place {
  id: string;
  /** no name: it is only there, and nobody can be put beside it */
  name?: string;
  thing: PlaceKind;
  /** metres from the middle of the table: to the right, and towards the player. `tall` for an upright window */
  at: [number, number];
  tall: [number, number];
  yaw?: number;
  /** where people stand, beside the thing. Without it: right there */
  spots?: [number, number][];
  /** it stands on a hill, which has to be lifted first: how high, and how wide */
  hill?: [number, number];
  /** its name is written so many metres behind it, so that the thing itself can still be seen */
  tag?: number;
}
export interface Plan {
  pieces: Piece[];
  places: Place[];
  /** who pours it, from which place, to which */
  rope?: { with: string; from: string; to: string } | null;
}
/** Who is where at one o'clock on Sunday morning, the first time */
export const ONE_OCLOCK: Plan = {
  pieces: [
    { id: 'ada', name: 'Ada', thing: 'pepper', to: 'down' },
    { id: 'dez', name: 'Dez', thing: 'battery', to: 'power' },
    { id: 'june', name: 'June', thing: 'cap', to: 'church' },
    { id: 'ray', name: 'Ray', thing: 'salt', to: 'landing' },
    { id: 'vic', name: 'Vic', thing: 'lipstick', to: 'radio' },
    { id: 'vale', name: 'Vale', thing: 'pencil', to: 'church' },
  ],
  places: [
    { id: 'radio', name: 'Radio', thing: 'fork', at: [0.47, -0.2], tall: [0.215, -0.3], hill: [0.115, 0.17], spots: [[-0.06, 0.055]] },
    { id: 'home', name: 'Home', thing: 'candle', at: [-0.5, -0.19], tall: [-0.235, -0.29], hill: [0.085, 0.15], spots: [[0.055, 0.06]] },
    {
      id: 'church',
      name: 'Church',
      thing: 'sugar',
      at: [-0.07, -0.18],
      tall: [-0.02, -0.15],
      spots: [
        [-0.108, 0.022],
        [-0.028, 0.104],
      ],
    },
    { id: 'down', name: 'Old Marrow', thing: 'ring', at: [0.11, -0.1], tall: [0.115, -0.07], tag: 0.075 },
    { id: 'landing', name: 'Landing', thing: 'opener', at: [0.43, 0.15], tall: [0.25, 0.16], yaw: 0.5, tag: 0.085, spots: [[-0.085, -0.02]] },
    { id: 'pier', thing: 'spoon', at: [0.265, 0.055], tall: [0.16, 0.07], yaw: 0.55 },
    { id: 'power', name: 'Generator', thing: 'butter', at: [-0.47, 0.15], tall: [-0.245, 0.09], yaw: 0.18, tag: 0.045, spots: [[0.13, 0.005]] },
    { id: 'dam', thing: 'pasty', at: [-0.2, 0.16], tall: [-0.1, 0.19], yaw: -0.35 },
  ],
  rope: { with: 'ray', from: 'landing', to: 'down' },
};

// ---------------------------------------------------------------- the cloth
const CW = 1.62,
  CD = 1.04,
  NX = 116,
  NZ = 74;
interface Hill {
  x: number;
  z: number;
  h: number;
  r: number;
  k: number;
  /** 0 to 1: something stands underneath now */
  mug: number;
  a: number;
  n: number;
}
function clothArt() {
  const S = 632,
    [c, g] = canvas(CW * S, CD * S),
    r = rng(12),
    W = c.width,
    H = c.height,
    q = S * 0.0216;
  g.fillStyle = '#e6e2d2';
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(44,98,140,.56)';
  for (let x = 0; x < W / q; x += 2) g.fillRect(x * q, 0, q, H);
  for (let y = 0; y < H / q; y += 2) g.fillRect(0, y * q, W, q);
  /* deeper in the middle, as lakes are */
  const d = g.createRadialGradient(W * 0.48, H * 0.44, S * 0.06, W * 0.5, H * 0.5, S * 0.74);
  d.addColorStop(0, 'rgba(8,40,70,.34)');
  d.addColorStop(0.55, 'rgba(8,40,70,.16)');
  d.addColorStop(1, 'rgba(8,40,70,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, W, H);
  /* the border: a strip of land with a printed forest. Two sides of it hang down */
  const e = S * 0.055,
    b = S * 0.05;
  g.fillStyle = '#e9e0c2';
  g.fillRect(0, 0, W, e + b);
  g.fillRect(0, H - e - b, W, e + b);
  g.fillRect(0, 0, e + b, H);
  g.fillRect(W - e - b, 0, e + b, H);
  g.strokeStyle = '#2c5a50';
  g.lineWidth = 3;
  g.strokeRect(e + b, e + b, W - 2 * (e + b), H - 2 * (e + b));
  g.lineWidth = 1.4;
  g.strokeRect(e + b - 6, e + b - 6, W - 2 * (e + b) + 12, H - 2 * (e + b) + 12);
  const pine = (x: number, y: number, a: number, s: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = '#2f6a54';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(0, -s + i * s * 0.36);
      g.lineTo(s * (0.2 + i * 0.09), -s * 0.4 + i * s * 0.33);
      g.lineTo(-s * (0.2 + i * 0.09), -s * 0.4 + i * s * 0.33);
      g.fill();
    }
    g.fillStyle = '#8a5a34';
    g.fillRect(-s * 0.04, s * 0.26, s * 0.08, s * 0.16);
    g.restore();
  };
  const step = S * 0.036;
  for (let x = e + b; x < W - e - b + 2; x += step) {
    pine(x, e + b * 0.52 + r.r(-1, 1), PI, S * 0.028 * r.r(0.85, 1.1));
    pine(x, H - e - b * 0.52 + r.r(-1, 1), 0, S * 0.028 * r.r(0.85, 1.1));
  }
  for (let y = e + b + step; y < H - e - b; y += step) {
    pine(e + b * 0.5, y, PI / 2, S * 0.028 * r.r(0.85, 1.1));
    pine(W - e - b * 0.5, y, -PI / 2, S * 0.028 * r.r(0.85, 1.1));
  }
  /* it has been washed two hundred times, and once somebody spilled something red */
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,252,240' : '30,40,50'},${r.r(0.02, 0.07)})`;
    r() < 0.5 ? g.fillRect(r() * W, r() * H, r.r(4, 26), 1) : g.fillRect(r() * W, r() * H, 1, r.r(4, 26));
  }
  const st = g.createRadialGradient(W * 0.705, H * 0.66, 2, W * 0.705, H * 0.66, 21);
  st.addColorStop(0, 'rgba(150,50,40,.1)');
  st.addColorStop(0.8, 'rgba(150,50,40,.17)');
  st.addColorStop(1, 'rgba(150,50,40,0)');
  g.fillStyle = st;
  g.fillRect(W * 0.6, H * 0.5, W * 0.2, H * 0.3);
  return c;
}
/** A cloth over a table of 1.5 by 0.92 metres, with hills in it. Its own origin is the middle of the table top */
export class Cloth {
  g = new THREE.Group();
  hills: Hill[] = [];
  private geo = new THREE.PlaneGeometry(1, 1, NX, NZ);
  private rest: Float32Array;
  private tex: THREE.CanvasTexture;
  private m: THREE.MeshStandardMaterial;
  /** a quiver that runs through it when something falls on the table */
  private bump = { x: 0, z: 0, t: 9, v: 0 };
  constructor(
    readonly w = 1.5,
    readonly d = 0.92,
  ) {
    this.tex = new THREE.CanvasTexture(clothArt());
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.m = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.94, side: THREE.DoubleSide });
    patch(this.m, {});
    const p = this.geo.attributes.position as THREE.BufferAttribute,
      ov = 0.055;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (w + 2 * ov), 0, -p.getY(i) * (d + 2 * ov));
    this.rest = (p.array as Float32Array).slice();
    const q = new THREE.Mesh(this.geo, this.m);
    q.castShadow = q.receiveShadow = true;
    q.frustumCulled = false;
    this.g.add(q);
    this.shape();
  }
  /** how high the cloth is here */
  y(x: number, z: number) {
    let y = 0;
    for (const h of this.hills) {
      if (h.k < 0.002) continue;
      const dx = x - h.x,
        dz = z - h.z,
        t = Math.hypot(dx, dz) / h.r;
      if (t > 3) continue;
      const tent = Math.exp(-1.75 * Math.pow(t, 1.12)),
        /* with a mug underneath it has shoulders */
        full = 1 - smooth(0.2, 1.18, t),
        f = lerp(tent, 0.55 * tent + 0.45 * full, h.mug),
        fold = 0.085 * Math.sin(Math.atan2(dz, dx) * h.n + h.a) * smooth(0.12, 0.55, t) * Math.exp(-1.3 * t);
      y += h.h * h.k * Math.max(0, f + fold);
    }
    return y;
  }
  /** something heavy was put down here */
  thump(x: number, z: number, v = 1) {
    this.bump = { x, z, t: 0, v };
  }
  tick(dt: number) {
    if (this.bump.t < 0.5) {
      this.bump.t += dt;
      this.shape();
    }
  }
  shape() {
    const p = this.geo.attributes.position as THREE.BufferAttribute,
      a = p.array as Float32Array,
      R = this.rest,
      w = this.w / 2 - 0.004,
      d = this.d / 2 - 0.004,
      b = this.bump;
    for (let i = 0; i < R.length; i += 3) {
      let x = R[i],
        z = R[i + 2];
      const ex = Math.max(0, Math.abs(x) - w),
        ez = Math.max(0, Math.abs(z) - d),
        e = ex + ez;
      if (e > 0) {
        /* over the edge */
        const s = 0.5 + 0.5 * Math.sin(x * 27 + z * 21);
        a[i] = Math.sign(x) * (Math.min(Math.abs(x), w) + (ex ? 0.013 + 0.008 * s : 0));
        a[i + 1] = -Math.max(0, e - 0.006);
        a[i + 2] = Math.sign(z) * (Math.min(Math.abs(z), d) + (ez ? 0.013 + 0.008 * s : 0));
        continue;
      }
      /* the checks are pulled in towards the hills */
      for (const h of this.hills) {
        const q = 0.3 * h.k * (h.h / 0.115) * Math.exp(-Math.pow(Math.hypot(x - h.x, z - h.z) / (h.r * 1.5), 2)),
          m = Math.min(1, (w - Math.abs(x)) * 14, (d - Math.abs(z)) * 14);
        x += (h.x - x) * q * m;
        z += (h.z - z) * q * m;
      }
      a[i] = x;
      a[i + 1] = this.y(x, z) * Math.min(1, (w - Math.abs(R[i])) * 30, (d - Math.abs(R[i + 2])) * 30);
      if (b.t < 0.5) {
        const q = Math.hypot(x - b.x, z - b.z);
        a[i + 1] += 0.004 * b.v * Math.exp(-q * 9) * Math.exp(-b.t * 9) * Math.sin(b.t * 60 - q * 50);
      }
      a[i + 2] = z;
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
  dispose() {
    this.g.removeFromParent();
    this.geo.dispose();
    this.tex.dispose();
    this.m.dispose();
  }
}

// ---------------------------------------------------------------- what stands on a table
const chrome = () => mat(null, { rough: 0.2, metal: 0.9, env: 1.3, key: 'h3chrome' }),
  steel = () => mat(null, { rough: 0.42, metal: 0.85, key: 'h3steel' }),
  china = () => mat(null, { rough: 0.24, key: 'h3china' }),
  dull = () => mat(null, { rough: 0.72, key: 'h3dull' }),
  crust = () => mat('fabric', { rough: 0.85 });
interface Stand {
  g: THREE.Group;
  /** how high a hand takes hold of it */
  top: number;
  r: number;
  /** a part that turns, lifts or burns */
  part?: THREE.Object3D;
}
export function pieceModel(k: PieceKind): Stand {
  const g = new THREE.Group(),
    b = mid();
  let top = 0.07,
    r = 0.02;
  if (k === 'salt' || k === 'pepper') {
    b.use(dull(), k === 'salt' ? '#f2ede0' : '#33261c').lathe(
      0,
      0,
      0,
      [
        [0.001, 0.003],
        [0.0165, 0.003],
        [0.0172, 0.008],
        [0.0162, k === 'salt' ? 0.036 : 0.04],
        [0.001, k === 'salt' ? 0.038 : 0.041],
      ],
      14,
    );
    b.use(mat(null, { rough: 0.06, transparent: true, opacity: 0.3, env: 1.8, key: 'h3shaker' }), '#cfe0dc').lathe(
      0,
      0,
      0,
      [
        [0.018, 0],
        [0.0202, 0.003],
        [0.0192, 0.032],
        [0.0168, 0.05],
        [0.0162, 0.056],
      ],
      10,
    );
    b.use(chrome(), k === 'salt' ? '#d6d6d0' : '#b9b6ac').lathe(
      0,
      0,
      0,
      [
        [0.0172, 0.053],
        [0.0178, 0.056],
        [0.0172, 0.067],
        [0.0135, 0.0745],
        [0.006, 0.078],
        [0.001, 0.0785],
      ],
      18,
    );
    b.use(dull(), '#15110d');
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * TAU,
        q = i === 5 ? 0 : 0.0062;
      b.sphere(Math.cos(a) * q, 0.0776, Math.sin(a) * q, 0.0012, 0.0007, 0.0012, 6, 4);
    }
    top = 0.068;
  } else if (k === 'cap') {
    /* the cap of an orange soda, half as large again as they were */
    b.use(mat(null, { rough: 0.55, metal: 0.05, key: 'h3cap' }), '#c4571a').cyl(0, 0.0005, 0, 0.0232, 0.0196, 0.0092, 26);
    for (let i = 0; i < 21; i++) {
      const a = (i / 21) * TAU;
      b.sphere(Math.cos(a) * 0.0226, 0.0026, Math.sin(a) * 0.0226, 0.0034, 0.0034, 0.0034, 6, 5);
    }
    b.col('#dccba4').cyl(0, 0.0095, 0, 0.0125, 0.0122, 0.0009, 22);
    b.col('#2f7f5a');
    for (const s of [-1, 1])
      b.push()
        .t(s * 0.0045, 0.0106, -0.001)
        .ry(s * 0.9)
        .s(1, 0.12, 0.45)
        .sphere(0, 0, 0, 0.0062, 0.0062, 0.0062, 10, 6)
        .pop();
    b.col('#d8641c').sphere(0, 0.0105, 0.0035, 0.0046, 0.0012, 0.0046, 12, 6);
    top = 0.011;
    r = 0.024;
  } else if (k === 'battery') {
    b.use(mat(null, { rough: 0.5, key: 'h3hide' }), '#26231f').cyl(0, 0.001, 0, 0.0172, 0.0172, 0.036, 22);
    b.col('#b8301f').cyl(0, 0.037, 0, 0.0172, 0.0172, 0.019, 22);
    b.col('#e8d9ae').cyl(0, 0.0352, 0, 0.0174, 0.0174, 0.0022, 22).cyl(0, 0.0555, 0, 0.0174, 0.0166, 0.0016, 22);
    b.col('#3a3028').cyl(0, 0.0568, 0, 0.0136, 0.0132, 0.001, 20);
    b.use(mat(null, { rough: 0.5, metal: 0.4, key: 'h3nub' }), '#c4b48c').cyl(0, 0.0575, 0, 0.0056, 0.005, 0.0046, 14);
    /* a bolt of lightning, because it is that sort of battery */
    b.use(dull(), '#f0c23c').push().t(0, 0.018, 0.0172);
    b.prism(
      [
        [-0.001, -0.012],
        [0.0062, 0.003],
        [0.0014, 0.0022],
        [0.0044, 0.0125],
        [-0.0056, -0.0016],
        [-0.0004, -0.001],
      ],
      0,
      0.0006,
    );
    b.pop();
    top = 0.055;
  } else if (k === 'lipstick') {
    b.use(mat(null, { rough: 0.25, key: 'h3button' }), '#17141a').cyl(0, 0, 0, 0.0122, 0.0122, 0.026, 20);
    b.use(mat(null, { rough: 0.3, metal: 0.85, key: 'h3tin' }), '#d8b45a').cyl(0, 0.026, 0, 0.0106, 0.0106, 0.015, 20);
    b.col('#b8963e').cyl(0, 0.024, 0, 0.0126, 0.0126, 0.003, 20);
    b.use(mat(null, { rough: 0.34, key: 'h3button' }), '#c01c34').cyl(0, 0.04, 0, 0.0086, 0.0082, 0.014, 18);
    b.push().t(0, 0.054, 0).rz(-0.6).s(1, 0.72, 0.9).sphere(0, 0, 0, 0.0088, 0.0088, 0.0088, 14, 8).pop();
    top = 0.04;
    r = 0.015;
  } else if (k === 'pencil') {
    /* stood on its end, very straight */
    b.use(mat(null, { rough: 0.45, key: 'h3hide', side: THREE.DoubleSide }), '#d9a21f').cyl(0, 0, 0, 0.0062, 0.0062, 0.082, 6);
    b.use(dull(), '#e6c79a').cyl(0, 0.082, 0, 0.0062, 0.0016, 0.02, 6);
    b.col('#24211f').cyl(0, 0.0995, 0, 0.0021, 0.0004, 0.0065, 8);
    b.col('#7a4a16');
    for (let i = 0; i < 3; i++) b.box(0.0002, 0.026 + i * 0.012, 0.0055, 0.0022, 0.005, 0.0004);
    top = 0.062;
    r = 0.012;
  } else if (k === 'button') {
    b.use(mat(null, { rough: 0.3, key: 'h3button' }), '#a8322a').lathe(
      0,
      0,
      0,
      [
        [0.001, 0],
        [0.017, 0.0005],
        [0.0195, 0.003],
        [0.0185, 0.006],
        [0.014, 0.0052],
        [0.001, 0.0045],
      ],
      24,
    );
    b.use(dull(), '#1c1210');
    for (let i = 0; i < 4; i++)
      b.cyl(Math.cos((i + 0.5) * (PI / 2)) * 0.005, 0.0042, Math.sin((i + 0.5) * (PI / 2)) * 0.005, 0.0017, 0.0017, 0.0012, 8);
    top = 0.006;
    r = 0.02;
  } else {
    b.use(crust(), '#b87a3e');
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.sphere(s * 0.018, 0.0065, z * 0.0062, 0.0085, 0.0062, 0.0085, 12, 8);
    b.box(0, 0.006, 0, 0.036, 0.0098, 0.0125, { r: 0.004 });
    top = 0.011;
    r = 0.024;
  }
  b.build(g);
  g.traverse((q: any) => q.isMesh && (q.castShadow = true));
  return { g, top, r };
}
/** a pasty, whole or with a bite out of one end */
function pasty(b: ReturnType<typeof mid>, bite: boolean) {
  const L = 0.094,
    W = 0.052,
    f = (u: number, v: number) => {
      const q = bite ? 0.27 + 0.73 * u : u,
        e = Math.pow(Math.max(0, Math.sin(Math.max(0.0001, q) * PI)), 0.52),
        a = v * PI,
        x = (q - 0.5) * 2 * L,
        /* a crescent: it bends round whatever it holds back */
        bend = 0.9 * x * x * 4,
        nib = bite && u === 0 ? 0.006 * Math.sin(v * PI * 3) : 0;
      return [x + nib, Math.sin(a) * 0.041 * e, Math.cos(a) * W * e + bend + 0.004];
    };
  b.use(crust(), '#c08040').surf(26, 12, f, {
    us: 0.3,
    vs: 0.2,
    shade: (u: number, v: number) => 0.8 + 0.34 * Math.sin(v * PI) * (0.8 + 0.2 * Math.sin(u * 21)),
  } as any);
  b.use(crust(), '#96591f');
  for (let i = 0; i < 13; i++) {
    const q = (i + 0.7) / 13.4;
    if (bite && q < 0.3) continue;
    const e = Math.pow(Math.sin(q * PI), 0.52),
      x = (q - 0.5) * 2 * L;
    b.push()
      .t(x, 0.0085, W * e + 0.9 * x * x * 4 + 0.007)
      .ry(-0.5)
      .sphere(0, 0, 0, 0.0092, 0.0078, 0.0068, 8, 6)
      .pop();
  }
  /* two cuts for the steam */
  b.use(dull(), '#5a3012');
  for (const x of [0.012, 0.034])
    b.push()
      .t(x, 0.0402 - x * x * 7, 0.004 + 3.6 * x * x)
      .ry(0.5)
      .box(0, 0, 0, 0.0028, 0.0022, 0.02)
      .pop();
  if (!bite) return;
  const x = (0.27 - 0.5) * 2 * L,
    z = 0.9 * x * x * 4 + 0.004;
  b.use(dull(), '#d8b276')
    .push()
    .t(x + 0.0015, 0.017, z)
    .s(0.18, 1, 1.2)
    .sphere(0, 0, 0, 0.018, 0.018, 0.031, 12, 8)
    .pop();
  const r = rng(4);
  for (let i = 0; i < 12; i++)
    b.col(['#c8642f', '#e6d08a', '#7a4a2a'][i % 3]).box(
      x - 0.002 + r.r(-0.001, 0.002),
      0.008 + r() * 0.019,
      z + r.r(-0.026, 0.026),
      0.006,
      0.007,
      0.007,
      { r: 0.0015 },
    );
}
function placeModel(k: PlaceKind): Stand {
  const g = new THREE.Group(),
    b = mid();
  let part: THREE.Object3D | undefined,
    top = 0.05,
    r = 0.05;
  if (k === 'sugar') {
    b.use(china(), '#efe9da').lathe(
      0,
      0,
      0,
      [
        [0.001, 0.002],
        [0.029, 0],
        [0.031, 0.006],
        [0.046, 0.018],
        [0.053, 0.036],
        [0.05, 0.054],
        [0.043, 0.064],
        [0.0405, 0.064],
      ],
      30,
    );
    b.use(china(), '#2c5a7a').lathe(
      0,
      0,
      0,
      [
        [0.0437, 0.0625],
        [0.0444, 0.0655],
        [0.041, 0.0662],
      ],
      30,
    );
    b.use(china(), '#efe9da');
    for (const s of [-1, 1])
      b.tube(
        [
          [s * 0.05, 0.05, 0],
          [s * 0.068, 0.05, 0],
          [s * 0.069, 0.032, 0],
          [s * 0.052, 0.026, 0],
        ],
        0.0042,
        8,
      );
    const l = mid(),
      q = new THREE.Group();
    l.use(china(), '#efe9da').lathe(
      0,
      0,
      0,
      [
        [0.0412, 0.001],
        [0.041, 0.005],
        [0.031, 0.015],
        [0.012, 0.022],
        [0.005, 0.0245],
        [0.0052, 0.029],
      ],
      30,
    );
    l.use(china(), '#2c5a7a').sphere(0, 0.034, 0, 0.0088, 0.0088, 0.0088, 16, 10);
    l.build(q);
    q.position.y = 0.0655;
    g.add(q);
    part = q;
    top = 0.11;
    r = 0.07;
  } else if (k === 'opener') {
    b.use(mat(null, { rough: 0.4, key: 'h3button' }), '#a82c20');
    b.box(0.072, 0.012, 0.014, 0.11, 0.013, 0.017, { r: 0.005 }).box(0.072, 0.012, -0.014, 0.11, 0.013, 0.017, { r: 0.005 });
    b.use(steel(), '#a8a59a');
    b.box(0.002, 0.011, 0, 0.044, 0.005, 0.04, { r: 0.002 })
      .cyl(-0.008, 0.004, 0.006, 0.0125, 0.0125, 0.003, 18)
      .cyl(-0.006, 0.012, 0, 0.0036, 0.0036, 0.016, 10);
    const l = mid(),
      q = new THREE.Group();
    l.use(chrome(), '#d6d4cc').cyl(0, -0.002, 0, 0.0048, 0.0048, 0.007, 12);
    for (const s of [-1, 1])
      l.push()
        .t(s * 0.0165, 0.003, 0)
        .s(1.5, 0.24, 0.82)
        .sphere(0, 0, 0, 0.0115, 0.0115, 0.0115, 14, 8)
        .pop();
    l.build(q);
    q.position.set(-0.006, 0.029, 0);
    g.add(q);
    part = q;
    top = 0.032;
    r = 0.07;
  } else if (k === 'spoon') {
    const tin = mat(null, { rough: 0.34, metal: 0.45, env: 1.2, key: 'h3spoon' });
    b.use(tin, '#d6d2c6');
    b.push().t(-0.082, 0.0062, 0).s(1.5, 0.26, 1).sphere(0, 0, 0, 0.0185, 0.0185, 0.0185, 18, 10).pop();
    b.use(tin, '#a5a196').push().t(-0.082, 0.0094, 0).s(1.38, 0.1, 0.86).sphere(0, 0, 0, 0.0185, 0.0185, 0.0185, 18, 8).pop();
    b.use(tin, '#d6d2c6').tube(
      [
        [-0.056, 0.0058, 0],
        [-0.02, 0.01, 0],
        [0.04, 0.006, 0],
        [0.088, 0.0042, 0],
      ],
      (t) => 0.0034 + 0.002 * t,
      8,
    );
    b.push().t(0.09, 0.0042, 0).s(1.6, 0.4, 1).sphere(0, 0, 0, 0.0072, 0.0072, 0.0072, 12, 8).pop();
    top = 0.01;
  } else if (k === 'butter') {
    b.use(chrome(), '#c6c3b8').box(0, 0.006, 0, 0.178, 0.0075, 0.094, { r: 0.0034 });
    b.box(0, 0.0275, 0, 0.142, 0.037, 0.062, { r: 0.014 });
    b.use(steel(), '#8a877d').box(0, 0.0108, 0, 0.15, 0.003, 0.07, { r: 0.0014 });
    b.use(mat(null, { rough: 0.4, key: 'h3button' }), '#1d1a18').box(0, 0.05, 0, 0.03, 0.009, 0.012, { r: 0.004 });
    top = 0.055;
    r = 0.09;
  } else if (k === 'fork') {
    b.use(chrome(), '#d2d0c8');
    b.tube(
      [
        [0, -0.02, 0],
        [0, 0.03, 0.001],
        [0, 0.08, 0],
        [0, 0.108, -0.002],
      ],
      (t) => 0.0052 - 0.0022 * t,
      8,
    );
    b.box(0, 0.117, -0.002, 0.023, 0.018, 0.0024, { r: 0.001 });
    for (let i = 0; i < 4; i++) b.bar(-0.0096 + i * 0.0064, 0.124, -0.002, -0.0096 + i * 0.0064, 0.168, 0.002, 0.0016, 6);
    top = 0.17;
    r = 0.02;
  } else if (k === 'candle') {
    b.use(china(), '#c9b26a').lathe(
      0,
      0,
      0,
      [
        [0.001, 0],
        [0.0195, 0],
        [0.0165, 0.004],
        [0.0062, 0.012],
        [0.0075, 0.017],
        [0.0205, 0.026],
        [0.0225, 0.04],
        [0.0212, 0.04],
        [0.019, 0.028],
        [0.001, 0.024],
      ],
      24,
    );
    b.use(dull(), '#efe6cc').cyl(0, 0.024, 0, 0.0068, 0.0064, 0.046, 14);
    b.col('#201a14').cyl(0, 0.07, 0, 0.0008, 0.0006, 0.006, 5);
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 10, 12), glow('#ffcf7a', 3));
    q.scale.set(0.78, 2.1, 0.78);
    q.position.y = 0.0845;
    q.visible = false;
    g.add(q);
    part = q;
    top = 0.08;
    r = 0.03;
  } else if (k === 'ring') {
    /* a wet glass has stood here */
    const [c, q] = canvas(256, 256),
      n = rng(51);
    for (const [x, y, R, o] of [
      [128, 128, 92, 0.6],
      [139, 121, 92, 0.3],
    ])
      for (let i = 0; i < 90; i++) {
        q.strokeStyle = `rgba(14,44,72,${o * n.r(0.1, 0.34)})`;
        q.lineWidth = n.r(2, 11);
        const a = n() * TAU;
        q.beginPath();
        q.arc(x, y, R + n.r(-3, 3), a, a + n.r(0.4, 2.2));
        q.stroke();
      }
    const t = new THREE.CanvasTexture(c),
      m = new THREE.MeshStandardMaterial({
        map: t,
        transparent: true,
        roughness: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      q3 = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.108).rotateX(-PI / 2), m);
    t.colorSpace = THREE.SRGBColorSpace;
    patch(m, {});
    q3.position.y = 0.0014;
    q3.userData.flat = true;
    g.add(q3);
    top = 0.012;
  } else if (k === 'pasty') {
    pasty(b, false);
    const l = mid(),
      q = new THREE.Group();
    pasty(l, true);
    l.build(q);
    q.visible = false;
    g.add(q);
    part = q;
    top = 0.036;
    r = 0.1;
  }
  b.build(g);
  g.traverse((q: any) => q.isMesh && ((q.castShadow = !q.userData.flat), (q.receiveShadow = true)));
  if (k === 'candle' && part) part.castShadow = false;
  return { g, top, r, part };
}

// ---------------------------------------------------------------- the game
export interface Planned {
  /** who stands where */
  where: Record<string, string>;
  /** put where they would not stay: 'dez@radio', in order. What `judge` has sent away is in it too */
  objected: string[];
  /** the way the salt went: metres, and 0 to 1 how direct it was */
  rope: number;
  straight: number;
  /** somebody has bitten into the dam */
  bitten: boolean;
  /** everything as it was left, still on the table. Take it away with `table.removeFromParent()` */
  table: THREE.Group | null;
  secs: number;
}
export interface Verdict {
  /** whose hand comes */
  by: string;
  /** a place, or back to the edge of the table */
  to?: string;
}
export interface ClothOpts {
  plan?: Plan;
  /** the middle of the table top, 1.5 by 0.92 metres. Without it the game brings a table */
  at?: THREE.Vector3;
  /** the way the player looks */
  yaw?: number;
  /** size of the table top, if it is another one */
  size?: [number, number];
  /** who is at the table: their hands come from where they are, in their own sleeves, and they look at what is going on */
  people?: Record<string, Actor>;
  hide?: Actor[];
  /** Somebody has been put somewhere. Nothing: they stay, if it is their place. Otherwise a hand takes them away again.
   *  `n` counts how often this one was put there. The usual answer is `judgeIt` */
  judge?: (p: Piece, at: Place, n: number) => Verdict | null;
  /** who eats the dam, and after how many people are in place. null: nobody is hungry */
  bite?: { by: string; after: number } | null;
  /** false: the table is cleared when the game is over */
  leave?: boolean;
  onHill?: (at: Place, n: number) => void;
  onPick?: (p: Piece) => void;
  /** where they stay */
  onPut?: (p: Piece, at: Place, left: number) => void;
  /** where they do not */
  onObject?: (p: Piece, at: Place, v: Verdict, n: number) => void;
  onBite?: (by: string) => void;
  /** all of them stand where they must, and now somebody pours */
  onAll?: () => void;
  /** the salt has reached the other end */
  onRope?: () => void;
}
/** they stay where they belong. Whoever is put somewhere else takes himself away */
export const judgeIt = (p: Piece, at: Place): Verdict | null => (p.to === at.id ? null : { by: p.id });
interface Man {
  p: Piece;
  s: Stand;
  /** on the table, in root space */
  at: THREE.Vector3;
  yaw: number;
  tilt: number;
  lift: number;
  st: 'free' | 'hand' | 'set' | 'taken';
  place: string;
  n: Record<string, number>;
  bad: number;
  seat: number;
}
interface Spot {
  p: Place;
  s: Stand;
  at: THREE.Vector3;
  hill: Hill | null;
  up: number;
}
interface Job {
  by: string;
  from: () => THREE.Vector3;
  to: () => THREE.Vector3;
  t: number;
  grip?: () => void;
  drop?: () => void;
  /** seconds at the other end before it lets go: for eating */
  wait: number;
  out?: boolean;
  carry: (p: THREE.Vector3) => void;
}
const PACE = 0.62;
export class Tablecloth extends Stage<Planned> {
  private st: 'lift' | 'people' | 'rope' | 'end' = 'lift';
  private cloth!: Cloth;
  private men: Man[] = [];
  private spots: Spot[] = [];
  private hill = 0;
  private hand!: Fingers;
  private handP = V(0.2, 0.1, 0.3);
  private got: Man | null = null;
  private near: Man | null = null;
  private lifting = false;
  private sticky = false;
  private press = 0;
  private moved = 0;
  private showK = 0;
  private arms = new Map<string, { f: Fingers; yaw: number; home: THREE.Vector3; p: THREE.Vector3; job: Job | null; q: Job[] }>();
  private cubes!: THREE.InstancedMesh;
  private cubeAt: { p: THREE.Vector3; a: number; k: number }[] = [];
  private hops = -1;
  private grains!: THREE.Points;
  private gn = 0;
  private way: THREE.Vector3[] = [];
  private fall: { p: THREE.Vector3; v: number }[] = [];
  private drops!: THREE.Points;
  private rope = 0;
  private roped = false;
  private objected: string[] = [];
  private bitten = false;
  private set_ = 0;
  private secs = 0;
  private pt = 0;
  private at = V();
  private eyes = V();
  private flame: ReturnType<Stage['light']> | null = null;
  private plan: Plan;
  private botT = 0;
  private lampK = 0;
  private cloth_ = new Rub((d, t, v) => A.nz(d, t, 0.09, 0.08 + 0.2 * v, { k: 'pink', f: 700 + 900 * v, q: 0.7, a: 0.03 }), 0.06);
  private pour = new Rub((d, t) => A.nz(d, t, 0.06, 0.28, { f: 5200 + Math.random() * 1500, q: 0.8, a: 0.01 }), 0.034);
  constructor(public o: ClothOpts = {}) {
    super();
    this.plan = o.plan ?? ONE_OCLOCK;
    this.cursor = false;
    this.glide = 6;
    this.soft = 0.55;
    this.deep = 4.5;
    this.help = this.keys_();
  }
  private keys_(): [string, string][] {
    const touch = E.input.dev === 'touch';
    if (this.st === 'lift') return touch ? [['Drag up', 'Lift the cloth']] : [['use', 'Hold, and lift the cloth']];
    if (this.st === 'people') return touch ? [['Drag', 'Put everybody in their place']] : [['use', 'Take, and put down']];
    if (this.st === 'rope') return touch ? [['Drag', 'Pour the rope']] : [['use', 'Hold, and pour the rope']];
    return [];
  }
  private go(s: Tablecloth['st']) {
    this.st = s;
    this.pt = 0;
    this.lifting = false;
    this.tell(this.keys_());
  }
  // ---- making it
  protected build() {
    const o = this.o,
      root = this.root,
      [TW, TD] = o.size ?? [1.5, 0.92];
    if (o.at) root.position.copy(o.at);
    else {
      const f = E.player.pos,
        a = E.player.yaw;
      root.position.set(f.x + Math.sin(a) * 0.72, f.y + 0.75, f.z + Math.cos(a) * 0.72);
      o.yaw ??= a;
    }
    /* a cloth has a thickness */
    root.position.y += 0.004;
    root.rotation.y = (o.yaw ?? 0) + PI;
    root.updateMatrixWorld(true);
    this.gone = o.hide ?? [];
    if (!o.at) {
      const b = mid();
      b.use(mat('wood', { rough: 0.6 }), '#7a5432').box(0, -0.0215, 0, TW, 0.04, TD, { r: 0.006 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * (TW / 2 - 0.08), -0.4, z * (TD / 2 - 0.08), 0.06, 0.72, 0.06);
      b.build(root);
    }
    this.cloth = new Cloth(TW, TD);
    root.add(this.cloth.g);
    for (const p of this.plan.places) {
      const s = placeModel(p.thing);
      root.add(s.g);
      const h: Hill | null = p.hill
        ? { x: 0, z: 0, h: p.hill[0], r: p.hill[1], k: 0.1, mug: 0, a: this.spots.length * 1.9, n: 7 + (this.spots.length % 2) * 2 }
        : null;
      if (h) this.cloth.hills.push(h);
      this.spots.push({ p, s, at: V(), hill: h, up: h ? 0 : 1 });
    }
    this.plan.pieces.forEach((p, i) => {
      const s = pieceModel(p.thing);
      root.add(s.g);
      this.men.push({ p, s, at: V(), yaw: 0.5 * Math.sin(i * 4.1), tilt: 0, lift: 0, st: 'free', place: '', n: {}, bad: 0, seat: i });
    });
    if (!this.cloth.hills.length) this.st = 'people';
    // ---- thirty-six lumps of sugar round the church, and one of them a little apart
    const lump = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 });
    patch(lump, {});
    this.cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0125, 0.0105, 0.0125), lump, 36);
    this.cubes.castShadow = this.cubes.receiveShadow = true;
    this.cubes.frustumCulled = false;
    root.add(this.cubes);
    // ---- salt: what lies there, and what is still falling
    const pts = (n: number, s: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setDrawRange(0, 0);
      const q = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff4dc', size: s, sizeAttenuation: true }));
      q.frustumCulled = false;
      root.add(q);
      return q;
    };
    this.grains = pts(5200, 0.0021);
    this.drops = pts(90, 0.0024);
    this.hand = new Fingers(E.player.a?.look, {});
    root.add(this.hand.g);
    this.setOut();
    this.cloth.shape();
  }
  /** everything where it belongs in a window of this shape */
  private setOut() {
    const tall = upright(),
      n = this.men.length,
      z = this.cloth.d / 2 - 0.075;
    for (const s of this.spots) {
      const [x, y] = tall ? s.p.tall : s.p.at;
      s.at.set(x, 0, y);
      if (s.hill) {
        s.hill.x = x;
        s.hill.z = y;
        if (tall) ((s.hill.r = s.p.hill![1] * 0.78), (s.hill.h = s.p.hill![0] * 0.86));
        else [s.hill.h, s.hill.r] = s.p.hill!;
      }
    }
    for (const m of this.men) {
      if (m.st === 'set' || (m.st === 'free' && m.place)) {
        const s = this.spots.find((q) => q.p.id === m.place);
        if (s) m.at.copy(this.spotAt(s, Math.max(0, m.n.spot ?? 0)));
      } else if (m.st === 'free') m.at.set((m.seat - (n - 1) / 2) * (tall ? 0.112 : 0.125), 0, tall ? z - 0.012 : z);
    }
    const c = this.spots.find((s) => s.p.thing === 'sugar'),
      d = this.spots.find((s) => s.p.id === this.plan.rope?.to),
      r = rng(36);
    this.cubeAt = Array.from({ length: 36 }, (_, i) => {
      const k = i < 11 ? 0 : i < 23 ? 1 : 2,
        m = [11, 12, 12][k],
        j = i - [0, 11, 23][k],
        a = lerp(-3.75, 0.42, (j + 0.5) / m) + r.r(-0.03, 0.03),
        q = (0.093 + k * 0.024) * (tall ? 0.92 : 1);
      if (i === 35) return { p: V((d ?? c)?.at.x ?? 0, 0, ((d ?? c)?.at.z ?? 0) - 0.03).add(V(0.034, 0, -0.012)), a: 0.5, k: 1.15 };
      return { p: V((c?.at.x ?? 0) + Math.cos(a) * q, 0, (c?.at.z ?? 0) + Math.sin(a) * q), a: r() * TAU, k: 0.8 + 0.4 * r() };
    });
    this.cubes.visible = !!c;
  }
  private spotAt(s: Spot, i: number) {
    const o = s.p.spots?.[i % (s.p.spots.length || 1)] ?? [0, 0],
      k = upright() ? 0.86 : 1;
    return V(s.at.x + o[0] * k, 0, s.at.z + o[1] * k);
  }
  protected layout(first: boolean) {
    if (!first && this.spots.length) {
      /* the window was turned: the salt would lie in the wrong place */
      if (this.st === 'rope') this.unpour();
      this.setOut();
      this.cloth.shape();
    }
    if (first) {
      this.cx = this.W * 0.56;
      this.cy = this.H * 0.62;
    }
  }
  private unpour() {
    this.gn = 0;
    this.rope = 0;
    this.way = [];
    this.grains.geometry.setDrawRange(0, 0);
    const m = this.men.find((q) => q.p.id === this.plan.rope?.with);
    if (m) m.st = 'set';
  }
  stop() {
    for (const a of Object.values(this.o.people ?? {})) if (a.lookTgt === this.eyes) a.lookAt(null);
    this.hand.g.visible = false;
    if (this.stays && E.world) {
      /* the table stays as it was left */
      const w = E.world,
        t = this.left;
      t.position.copy(this.root.position);
      t.quaternion.copy(this.root.quaternion);
      this.hand.g.removeFromParent();
      this.arms.forEach((a) => a.f.g.removeFromParent());
      for (const c of [...this.root.children]) t.add(c);
      w.scene.add(t);
      w.disposables.push({
        dispose: () => {
          t.removeFromParent();
          t.traverse((q: any) => q.geometry?.dispose());
          this.cloth.dispose();
        },
      } as any);
    }
    super.stop();
  }
  private left = new THREE.Group();
  /** a game that somebody has skipped leaves nothing half done on the table */
  private get stays() {
    return this.ended && this.o.leave !== false;
  }
  protected sweep() {
    this.hand.dispose();
    this.arms.forEach((a) => a.f.dispose());
    if (!this.stays) this.cloth.dispose();
  }
  // ---- where the hand is
  private table(y = 0.02): THREE.Vector3 | null {
    const q = this.plane(this.root.localToWorld(V(0, y, 0)), V(0, 1, 0));
    if (!q) return null;
    this.root.worldToLocal(q);
    q.x = clamp(q.x, -this.cloth.w / 2 + 0.03, this.cloth.w / 2 - 0.03);
    q.z = clamp(q.z, -this.cloth.d / 2 + 0.03, this.cloth.d / 2 - 0.03);
    return q;
  }
  private sheet(p: THREE.Vector3): [number, number] {
    return this.onSheet(this.root.localToWorld(V().copy(p)));
  }
  play(dt: number) {
    this.secs += dt;
    this.pt += dt;
    if (this.bot) this.robot(dt);
    else this.steer(dt, Math.min(this.W, this.H) * 0.85);
    const p = this.table();
    if (p) this.at.copy(p);
    this.showK = damp(this.showK, this.got ? 1 : 0, 9, dt);
    this.cloth.tick(dt);
    if (this.st === 'lift') this.lift(dt);
    else if (this.st === 'people') this.people(dt);
    else if (this.st === 'rope') this.salt(dt);
    else this.finish(dt);
    this.reach(dt);
    this.drip(dt);
  }
  // ---- one: hills
  private lift(dt: number) {
    const list = this.spots.filter((s) => s.hill),
      s = list[this.hill];
    /* the ones that are up settle on whatever was pushed underneath */
    let moving = false;
    for (const q of list) {
      if (q.up >= 1 && q.hill!.mug < 1) {
        q.hill!.mug = Math.min(1, q.hill!.mug + dt / 0.22);
        moving = true;
      }
    }
    if (!s) {
      if (moving) this.cloth.shape();
      if (!moving && this.pt > (this.quick ? 0 : 0.2)) this.go('people');
      return;
    }
    const h = s.hill!,
      top = V(h.x, this.cloth.y(h.x, h.z), h.z),
      [x, y] = this.sheet(top);
    if (!this.bot && this.hit && (this.keys || E.input.locked || Math.hypot(this.cx - x, this.cy - y) < 96)) {
      this.lifting = true;
      if (this.keys || E.input.locked) [this.cx, this.cy] = [x, y];
      snd({}, (d, t) => A.nz(d, t, 0.05, 0.26, { k: 'pink', f: 1400, q: 0.8, a: 0.01 }));
    }
    if (this.bot) this.lifting = true;
    else if (!this.on) this.lifting = false;
    const was = h.k;
    if (this.lifting) {
      const px = Math.abs(this.sheet(V(h.x, 0.1, h.z))[1] - this.sheet(V(h.x, 0, h.z))[1]) / 0.1,
        up = this.keys ? Math.max(0, E.input.my) * 0.7 * dt + 0.32 * dt : Math.max(0, -this.dy) / Math.max(200, px) / h.h + 0.22 * dt;
      h.k = Math.min(1, h.k + (this.bot ? dt * (this.quick ? 40 : 0.75) : up * 0.86));
    } else h.k = Math.max(0.1, h.k - dt * 0.55);
    if (h.k !== was) {
      const v = clamp(Math.abs(h.k - was) / Math.max(dt, 1e-3) / 1.6);
      if (h.k > was) this.cloth_.tick(dt, 0.25 + 0.75 * v);
      this.cloth.shape();
    }
    s.up = h.k >= 1 ? 1 : smooth(0.35, 1, h.k) * 0.96;
    if (h.k >= 1) {
      /* and somebody has already pushed a mug under it */
      this.hill++;
      this.lifting = false;
      this.pt = 0;
      snd({ rev: 0.05 }, (d, t) => {
        A.osc(d, t, 210, 0.09, 0.3, { to: 120, w: 'triangle' });
        A.nz(d, t, 0.07, 0.24, { k: 'brown', ty: 'lowpass', f: 900 });
        A.osc(d, t + 0.02, 1150, 0.12, 0.05, { to: 1100 });
      });
      this.o.onHill?.(s.p, this.hill);
    }
  }
  // ---- two: people
  private people(dt: number) {
    const m = this.got;
    if (m) this.long += dt;
    if (this.on) {
      this.press += dt;
      this.moved += Math.hypot(this.dx, this.dy);
    }
    if (this.bot) return this.settle(dt);
    if (m) {
      if (this.hit && this.sticky) this.drop();
      else if (this.off) {
        if (this.press < 0.3 && this.moved < 16) this.sticky = true;
        else this.drop();
      }
    } else {
      this.near = null;
      let best = E.input.dev === 'touch' ? 62 : 74;
      for (const q of this.men) {
        if (q.st !== 'free') continue;
        const [x, y] = this.sheet(V(q.at.x, this.cloth.y(q.at.x, q.at.z) + q.s.top * 0.6, q.at.z)),
          d = Math.hypot(x - this.cx, y - this.cy);
        if (d < best) {
          best = d;
          this.near = q;
        }
      }
      if (this.hit && this.near) this.take(this.near);
    }
    this.settle(dt);
  }
  /** seconds in the hand: whoever carries somebody about for a while is shown where they go */
  private long = 0;
  private take(m: Man) {
    this.got = m;
    this.long = 0;
    m.st = 'hand';
    m.place = '';
    this.sticky = false;
    this.press = this.moved = 0;
    this.clink(m, 0.16);
    this.o.onPick?.(m.p);
  }
  private clink(m: Man, v: number) {
    const f = { salt: 2300, pepper: 2050, battery: 900, lipstick: 1300, cap: 3400, pencil: 1700, button: 1500, biscuit: 500 }[m.p.thing];
    snd({ rev: 0.04 }, (d, t) => {
      A.nz(d, t, 0.02, v * 1.3, { f: f * 0.6, q: 1.4 });
      A.osc(d, t, f, 0.045, v * 0.5, { to: f * 0.94, w: 'triangle' });
      A.osc(d, t, 180, 0.05, v, { to: 110 });
    });
  }
  /** the nearest place where somebody can stand, from here */
  private place(p: THREE.Vector3): [Spot, THREE.Vector3, number] | null {
    let best = upright() ? 0.082 : 0.1,
      hit: [Spot, THREE.Vector3, number] | null = null;
    for (const s of this.spots) {
      if (!s.p.name) continue;
      const n = s.p.spots?.length || 1,
        used = this.men.filter((q) => q.place === s.p.id).map((q) => q.n.spot);
      for (let i = 0; i < n; i++) {
        if (used.includes(i)) continue;
        const a = this.spotAt(s, i),
          d = Math.min(Math.hypot(a.x - p.x, a.z - p.z), Math.hypot(s.at.x - p.x, s.at.z - p.z) + 0.03);
        if (d < best) {
          best = d;
          hit = [s, a, i];
        }
      }
    }
    return hit;
  }
  private drop() {
    const m = this.got!,
      h = this.place(this.at);
    this.got = null;
    this.sticky = false;
    this.clink(m, 0.26);
    if (!h) {
      m.st = 'free';
      m.at.set(this.at.x, 0, this.at.z);
      return;
    }
    this.stand(m, h);
  }
  private stand(m: Man, [s, a, i]: [Spot, THREE.Vector3, number]) {
    m.at.copy(a);
    m.place = s.p.id;
    m.n.spot = i;
    const n = (m.n[s.p.id] = (m.n[s.p.id] ?? 0) + 1),
      v = (this.o.judge ?? judgeIt)(m.p, s.p, n);
    if (!v && m.p.to === s.p.id) {
      m.st = 'set';
      this.set_++;
      this.cloth.thump(a.x, a.z, 1);
      snd({ rev: 0.1 }, (d, t) => A.osc(d, t + 0.02, hz(BELLS[this.set_ % 5]) / 2, 0.28, 0.11, { w: 'triangle' }));
      const left = this.men.filter((q) => q.st !== 'set').length;
      this.o.onPut?.(m.p, s.p, left);
      const b = this.o.bite === undefined ? { by: 'ray', after: 3 } : this.o.bite;
      if (b && !this.bitten && this.set_ >= b.after && this.spots.some((q) => q.p.thing === 'pasty')) this.eat(b.by);
      return;
    }
    if (!v) {
      /* somewhere else, and nobody minds */
      m.st = 'free';
      return;
    }
    m.bad++;
    m.st = 'taken';
    this.objected.push(m.p.id + '@' + s.p.id);
    this.o.onObject?.(m.p, s.p, v, n);
    const to = v.to ? this.spots.find((q) => q.p.id === v.to) : null;
    this.send({
      by: v.by,
      from: () => V(m.at.x, this.cloth.y(m.at.x, m.at.z) + m.s.top, m.at.z),
      to: () => {
        const p = to ? this.spotAt(to, 0) : V((m.seat - (this.men.length - 1) / 2) * (upright() ? 0.112 : 0.125), 0, this.cloth.d / 2 - 0.075);
        return p.setY(this.cloth.y(p.x, p.z) + m.s.top);
      },
      t: 0,
      wait: 0,
      grip: () => {
        m.place = '';
        this.clink(m, 0.18);
      },
      carry: (p) => m.at.set(p.x, p.y - m.s.top, p.z),
      drop: () => {
        m.at.y = 0;
        m.st = 'free';
        if (to) {
          m.place = to.p.id;
          m.n.spot = 0;
        }
        this.clink(m, 0.22);
      },
    });
  }
  private settle(_dt: number) {
    if (this.st === 'people' && this.men.every((q) => q.st === 'set') && ![...this.arms.values()].some((a) => a.job)) {
      this.o.onAll?.();
      this.go(this.men.some((q) => q.p.id === this.plan.rope?.with) ? 'rope' : 'end');
    }
  }
  /** somebody has not eaten since Sunday, and the dam is still warm */
  private eat(by: string) {
    this.bitten = true;
    const s = this.spots.find((q) => q.p.thing === 'pasty')!,
      keep = V().copy(s.at),
      me = this.arm(by),
      body = s.s.g;
    let bit = false;
    this.send({
      by,
      from: () => V(keep.x, s.s.top, keep.z),
      to: () => V().copy(me.home).multiplyScalar(0.96).setY(0.3),
      t: 0,
      wait: 1.15,
      grip: () => snd({}, (d, t) => A.nz(d, t, 0.05, 0.2, { f: 1300, q: 0.8 })),
      carry: (p) => {
        body.position.set(p.x, p.y - s.s.top, p.z);
        body.userData.held = true;
        /* out of the picture: this is when it happens */
        if (!bit && p.y > 0.28) {
          bit = true;
          for (const c of body.children) c.visible = c === s.s.part;
          snd({}, (d, t) => {
            for (let i = 0; i < 6; i++) A.nz(d, t + 0.1 + i * 0.045 + Math.random() * 0.02, 0.03, 0.26 - i * 0.03, { f: 1500 - i * 130, q: 0.9 });
            for (let i = 0; i < 3; i++) A.nz(d, t + 0.62 + i * 0.24, 0.06, 0.1, { k: 'pink', f: 620, q: 1.1, a: 0.02 });
          });
          this.o.onBite?.(by);
        }
      },
      drop: () => {
        s.at.copy(keep);
        body.userData.held = false;
        snd({}, (d, t) => {
          A.osc(d, t, 150, 0.08, 0.24, { to: 90 });
          A.nz(d, t, 0.05, 0.16, { k: 'pink', f: 700 });
        });
        this.cloth.thump(keep.x, keep.z, 1.2);
      },
      out: true,
    });
  }
  // ---- the others: hands that come from where they sit or stand
  private arm(id: string) {
    let a = this.arms.get(id);
    if (a) return a;
    const who = this.o.people?.[id],
      R = Math.hypot(this.cloth.w, this.cloth.d) / 2 + 0.28;
    let yaw = 0;
    if (who) {
      const p = this.root.worldToLocal(V().copy(who.root.position));
      yaw = Math.atan2(p.x, p.z);
    } else yaw = [1.25, -1.2, 2.4, -2.3, 0.9][this.arms.size % 5];
    a = { f: new Fingers(who?.look, {}), yaw, home: V(Math.sin(yaw) * R, 0.16, Math.cos(yaw) * R), p: V(), job: null, q: [] };
    a.p.copy(a.home);
    a.f.g.visible = false;
    this.root.add(a.f.g);
    this.arms.set(id, a);
    return a;
  }
  private send(j: Job) {
    const a = this.arm(j.by);
    if (a.job) a.q.push(j);
    else a.job = j;
  }
  /** there, take, away with it, put down, home */
  private reach(dt: number) {
    if (this.quick) dt *= 14;
    this.arms.forEach((a) => {
      const j = a.job;
      if (!j) {
        a.f.g.visible = false;
        return;
      }
      a.f.g.visible = true;
      const was = j.t;
      j.t += dt;
      const t1 = PACE,
        t2 = t1 + 0.12,
        t3 = t2 + PACE * (j.out ? 0.8 : 1.1),
        t4 = t3 + j.wait,
        t5 = j.out ? t4 + PACE * 0.8 : t4,
        t6 = t5 + 0.1,
        t7 = t6 + PACE * 0.9,
        A0 = j.from(),
        B = j.to(),
        hop = (k: number, h: number) => h * Math.sin(k * PI);
      let open = 1;
      if (was < t2 && j.t >= t2) j.grip?.();
      if (j.t < t1) a.p.lerpVectors(a.home, A0, io(j.t / t1)).setY(lerp(a.home.y, A0.y, io(j.t / t1)) + hop(io(j.t / t1), 0.05));
      else if (j.t < t2) {
        a.p.copy(A0);
        open = 0.25;
      } else if (j.t < t3) {
        const k = io((j.t - t2) / (t3 - t2)),
          s = (a as any).s ?? V().copy(A0);
        (a as any).s = s;
        a.p.lerpVectors(s, B, k);
        a.p.y += hop(k, j.out ? 0.02 : 0.07);
        open = 0.12;
        j.carry(a.p);
      } else if (j.t < t4) {
        a.p.copy(B);
        open = 0.12;
        j.carry(a.p);
      } else if (j.t < t5) {
        /* and back to where it came from */
        const k = io((j.t - t4) / (t5 - t4));
        a.p.lerpVectors(B, A0, k);
        open = 0.12;
        j.carry(a.p);
      } else {
        const end = j.out ? A0 : B;
        if (was < t5) {
          a.p.copy(end);
          j.carry(a.p);
          j.drop?.();
        }
        if (j.t < t6) a.p.copy(end);
        else {
          const k = io((j.t - t6) / (t7 - t6));
          a.p.lerpVectors(end, a.home, k);
          a.p.y += hop(k, 0.04);
        }
        if (j.t >= t7) {
          (a as any).s = undefined;
          a.job = a.q.shift() ?? null;
        }
      }
      /* the arm turns a little towards what it reaches for */
      const side = Math.atan2(a.home.x - a.p.x, a.home.z - a.p.z);
      a.f.put(a.p, Number.isFinite(side) && a.p.distanceTo(a.home) > 0.05 ? side : a.yaw, open, dt);
    });
  }
  // ---- three: a rope of salt
  private salt(dt: number) {
    const R = this.plan.rope!,
      m = this.men.find((q) => q.p.id === R.with)!,
      end = this.spots.find((s) => s.p.id === R.to)!,
      goal = this.spotAt(end, 0);
    if (!this.way.length) this.way.push(V(m.at.x, 0, m.at.z));
    const last = this.way[this.way.length - 1];
    if (this.roped) return;
    if (!this.bot) {
      if (this.hit) {
        const [x, y] = this.sheet(V(m.at.x, 0.04, m.at.z));
        if (this.keys || E.input.locked) {
          [this.cx, this.cy] = [x, y];
          this.got = m;
        } else if (Math.hypot(this.cx - x, this.cy - y) < 84) this.got = m;
        if (this.got) {
          m.st = 'hand';
          this.clink(m, 0.14);
        }
      }
      if (!this.on && this.got) {
        this.got = null;
        m.st = 'set';
        m.at.set(last.x, 0, last.z);
        this.clink(m, 0.18);
      }
    } else if (this.pt > (this.quick ? 0 : 0.5)) {
      this.got = m;
      m.st = 'hand';
    }
    if (this.got) {
      const to = V(this.at.x, 0, this.at.z),
        far = Math.hypot(to.x - last.x, to.z - last.z),
        step = Math.min(far, (this.quick ? 20 : 0.62) * dt);
      if (far > 0.004) {
        const dx = (to.x - last.x) / far,
          dz = (to.z - last.z) / far,
          n = Math.max(1, Math.round(step * 1500));
        for (let i = 0; i < n; i++) this.grain(last.x + dx * step * (i / n), last.z + dz * step * (i / n));
        this.rope += step;
        this.way.push(V(last.x + dx * step, 0, last.z + dz * step));
        this.pour.tick(dt, 1);
        if (this.fall.length < 80)
          for (let i = 0; i < 3; i++)
            this.fall.push({
              p: V(
                last.x + (Math.random() - 0.5) * 0.008,
                0.052 + Math.random() * 0.012 + this.cloth.y(last.x, last.z),
                last.z + (Math.random() - 0.5) * 0.008,
              ),
              v: 0.1,
            });
        const w = this.spots.find((s) => s.p.id === R.from)?.s.part;
        if (w) w.rotation.y += step * 34;
      }
      const e = this.way[this.way.length - 1];
      m.at.set(e.x, 0, e.z);
      if (Math.hypot(e.x - goal.x, e.z - goal.z) < 0.046) {
        this.roped = true;
        this.got = null;
        /* he goes back to his winch by himself */
        const s = this.spots.find((q) => q.p.id === R.from)!;
        m.st = 'set';
        this.back = { m, a: V(e.x, 0, e.z), b: this.spotAt(s, 0), t: 0 };
        this.o.onRope?.();
        this.go('end');
      }
    }
  }
  private back: { m: Man; a: THREE.Vector3; b: THREE.Vector3; t: number } | null = null;
  private grain(x: number, z: number) {
    const g = this.grains.geometry,
      p = g.attributes.position as THREE.BufferAttribute;
    if (this.gn >= p.count) return;
    const a = Math.random() * TAU,
      r = Math.pow(Math.random(), 1.6) * (Math.random() < 0.06 ? 0.013 : 0.0044);
    const X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r;
    p.setXYZ(this.gn, X, this.cloth.y(X, Z) + 0.0009 + 0.0016 * Math.random() * (1 - r / 0.0045), Z);
    p.addUpdateRange(this.gn * 3, 3);
    p.needsUpdate = true;
    this.gn++;
    g.setDrawRange(0, this.gn);
  }
  private drip(dt: number) {
    const p = this.drops.geometry.attributes.position as THREE.BufferAttribute;
    this.fall = this.fall.filter((f) => {
      f.v += 9.8 * dt;
      f.p.y -= f.v * dt;
      return f.p.y > this.cloth.y(f.p.x, f.p.z);
    });
    this.fall.slice(0, p.count).forEach((f, i) => p.setXYZ(i, f.p.x, f.p.y, f.p.z));
    this.drops.geometry.setDrawRange(0, Math.min(p.count, this.fall.length));
    p.needsUpdate = true;
  }
  // ---- and then the bell
  private finish(dt: number) {
    const b = this.back;
    if (b) {
      b.t += this.quick ? 9 : dt / 0.6;
      const k = io(b.t);
      b.m.at.lerpVectors(b.a, b.b, k);
      b.m.lift = 0.06 * Math.sin(k * PI);
      if (b.t >= 1) {
        b.m.lift = 0;
        this.clink(b.m, 0.24);
        this.back = null;
        this.pt = 0;
      }
      return;
    }
    if (this.hops < 0 && this.pt > (this.quick ? 0 : 0.25)) {
      this.hops = 0;
      const bell = this.spots.find((s) => s.p.thing === 'sugar');
      if (bell)
        snd({ rev: 0.5, v: 0.5 }, (d, t) => {
          for (const [i, at] of [
            [0, 0],
            [0, 0.62],
          ])
            for (const [k, v] of [
              [1, 0.16],
              [2.76, 0.07],
              [5.4, 0.03],
            ])
              A.osc(d, t + at, hz(BELLS[i] + 12) * k, 1.5 / k, v);
        });
    }
    if (this.hops >= 0) {
      const was = this.hops;
      this.hops += dt;
      for (let i = 0; i < 36; i += 3)
        if (was < 0.12 + i * 0.022 && this.hops >= 0.12 + i * 0.022)
          snd({}, (d, t) => A.nz(d, t + Math.random() * 0.02, 0.012, 0.26, { f: 2600 + Math.random() * 900, q: 2 }));
      if (this.hops > (this.quick ? 0 : 1.9))
        this.win(
          {
            where: Object.fromEntries(this.men.map((m) => [m.p.id, m.place || m.p.to])),
            objected: this.objected,
            rope: this.rope,
            straight: this.way.length > 1 ? clamp(this.way[0].distanceTo(this.way[this.way.length - 1]) / Math.max(0.01, this.rope)) : 0,
            bitten: this.bitten,
            table: this.o.leave === false ? null : this.left,
            secs: this.secs,
          },
          0.3,
        );
    }
  }
  // ---- the test player
  private robot(dt: number) {
    this.botT += dt * (this.quick ? 12 : 1);
    if (this.st === 'people') {
      if (this.got) {
        const s = this.spots.find((q) => q.p.id === this.got!.p.to)!,
          bad = this.spots.find((q) => q.p.name && q.p.id !== this.got!.p.to && !this.got!.bad),
          n = this.men.filter((q) => q.st === 'set' && q.place === s.p.id).length,
          /* the second one first goes somewhere silly, to see what they say */
          to = this.got.seat === 1 && bad && !this.quick ? this.spotAt(bad, 0) : this.spotAt(s, n);
        const [x, y] = this.sheet(V(to.x, 0.02, to.z));
        this.cx = this.quick ? x : damp(this.cx, x, 5, dt);
        this.cy = this.quick ? y : damp(this.cy, y, 5, dt);
        if (this.quick) this.at.copy(to);
        if (this.botT > 1.1) {
          this.drop();
          this.botT = 0;
        }
      } else if (this.botT > 0.45) {
        const m = this.men.find((q) => q.st === 'free');
        if (m) {
          this.take(m);
          this.botT = 0;
        }
      }
    } else if (this.st === 'rope') {
      const g = this.spotAt(
          this.spots.find((s) => s.p.id === this.plan.rope!.to)!,
          0,
        ),
        [x, y] = this.sheet(V(g.x, 0.02, g.z));
      this.cx = x;
      this.cy = y;
    }
  }
  // ================================================================ what is seen
  protected pose(dt: number) {
    const tall = upright(),
      root = this.root,
      Wo = (x: number, y: number, z: number) => root.localToWorld(V(x, y, z));
    this.fov = tall ? 55 : 40;
    const d = tall ? this.fit(0.76, 0.98) : this.fit(1.46, 1),
      end = this.st === 'end' ? smooth(0, 1.6, this.hops) : 0;
    this.eye = Wo(0, d * (0.8 + 0.05 * end), 0.06 + d * (0.59 - 0.03 * end));
    this.look = Wo(0, 0, tall ? 0.012 : 0.05);
    this.focus = d;
    this.range = 1.1;
    // ---- places
    for (const s of this.spots) {
      const g = s.s.g;
      if (g.userData.held) continue;
      const y = this.cloth.y(s.at.x, s.at.z);
      g.position.set(s.at.x, y, s.at.z);
      g.rotation.set(0, s.p.yaw ?? 0, 0);
      g.scale.setScalar(tall ? 0.88 : 1);
      if (s.p.thing === 'fork') {
        /* it lies there until it has a hill to stand on */
        const k = io(s.up);
        g.rotation.set(lerp(1.5, 0.06, k), 0.4, lerp(0.5, 0.05, k));
        g.position.y = y + lerp(0.004, -0.004, k);
      } else if (s.p.thing === 'candle') {
        const k = io(s.up);
        g.rotation.set(0, 0, lerp(1.45, 0, k));
        g.position.y = y + lerp(0.02, -0.003, k);
      }
      if (s.p.thing === 'sugar' && s.s.part) {
        const h = this.hops,
          ring = (t0: number) => (h > t0 && h < t0 + 0.5 ? Math.exp(-(h - t0) * 9) * Math.abs(Math.sin((h - t0) * 26)) : 0);
        s.s.part.position.y = 0.0655 + 0.012 * (ring(0) + ring(0.62));
        s.s.part.rotation.z = 0.1 * (ring(0) - ring(0.62));
      }
      if (s.p.thing === 'candle' && s.s.part) {
        const on = this.st === 'end' && this.hops > 0.7;
        s.s.part.visible = on;
        if (on) {
          const l = (this.flame ??= this.light(Wo(s.at.x, y + 0.11, s.at.z), '#ffb45a', 0, 0.9, 7));
          l.i = damp(l.i, 0.5 + 0.06 * Math.sin(this.t * 13) + 0.05 * Math.sin(this.t * 31), 8, dt);
          s.s.part.scale.y = 2.1 + 0.22 * Math.sin(this.t * 17);
        }
      }
    }
    // ---- people
    for (const m of this.men) {
      const g = m.s.g,
        held = m === this.got,
        pour = held && this.st === 'rope',
        y = this.cloth.y(m.at.x, m.at.z);
      if (held && !pour) m.at.set(this.at.x, 0, this.at.z);
      m.lift =
        m.st === 'taken' || this.back?.m === m
          ? m.lift
          : damp(m.lift, pour ? 0.058 : held ? 0.045 : m === this.near && m.st === 'free' && !this.got ? 0.007 : 0, 14, dt);
      m.tilt = damp(m.tilt, pour ? 2.2 : 0, 11, dt);
      g.position.set(m.at.x, (m.st === 'taken' ? m.at.y : y) + m.lift, m.at.z);
      if (m.st === 'taken' && m.at.y === 0) g.position.y = y;
      g.rotation.set(0, m.yaw, 0);
      if (m.tilt > 0.01) {
        /* turned over its own cap, so that the holes stay over the rope */
        g.rotation.set(0, 0, m.tilt);
        g.position.x += Math.sin(m.tilt) * 0.06;
        g.position.y += 0.02 * Math.sin(m.tilt);
      }
      g.scale.setScalar(tall ? 1.18 : 1.12);
    }
    // ---- sugar
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      c = this.spots.find((s) => s.p.thing === 'sugar');
    this.cubeAt.forEach((q, i) => {
      const far = c ? Math.hypot(q.p.x - c.at.x, q.p.z - c.at.z) : 0,
        t = this.hops - 0.1 - far * 4,
        h = t > 0 && this.hops >= 0 ? 0.03 * q.k * Math.abs(Math.sin(Math.min(t, 0.9) * 10.5)) * Math.exp(-t * 3) : 0;
      Q.setFromAxisAngle(UP, q.a + (t > 0 ? 0.5 * Math.min(1, t * 2) : 0));
      M.compose(V(q.p.x, this.cloth.y(q.p.x, q.p.z) + 0.0056 + h, q.p.z), Q, V(q.k, q.k, q.k));
      this.cubes.setMatrixAt(i, M);
      this.cubes.setColorAt(i, C.set(i === 35 ? '#fffaf0' : '#e9e2d0'));
    });
    this.cubes.instanceMatrix.needsUpdate = true;
    if (this.cubes.instanceColor) this.cubes.instanceColor.needsUpdate = true;
    // ---- the hand of whoever plays
    const h = this.hand,
      list = this.spots.filter((s) => s.hill),
      s = list[this.hill];
    let to = V(this.at.x, this.cloth.y(this.at.x, this.at.z) + 0.06, this.at.z),
      open = 0.9,
      show = this.st !== 'end' && (E.input.dev !== 'touch' || !!this.got || this.lifting) && !this.bot;
    if (this.bot) show = this.st !== 'end';
    if (this.st === 'lift' && s) {
      if (this.lifting) {
        to = V(s.hill!.x, this.cloth.y(s.hill!.x, s.hill!.z) + 0.003, s.hill!.z);
        open = 0.05;
      }
    } else if (this.got) {
      const m = this.got,
        k = tall ? 1.18 : 1.12;
      if (this.st === 'rope') to = V(m.at.x + Math.sin(m.tilt) * 0.03, this.cloth.y(m.at.x, m.at.z) + m.lift + 0.055, m.at.z);
      else to = V(m.at.x, this.cloth.y(m.at.x, m.at.z) + m.lift + m.s.top * k, m.at.z);
      open = 0.14 + 6 * (m.s.r - 0.012);
    } else if (this.near) open = 0.6;
    this.handP.lerp(to, 1 - Math.exp(-(this.got || this.lifting ? 40 : 18) * dt));
    h.g.visible = show;
    h.put(this.handP, 0.2 - 0.17 * clamp(this.handP.x / 0.55, -1, 1), open, dt);
    // ---- everybody looks at it
    this.eyes.copy(root.localToWorld(V().copy(this.handP)));
    for (const a of Object.values(this.o.people ?? {})) if (!a.lookTgt || a.lookTgt === this.eyes) a.lookTgt = this.eyes;
    // ---- one lamp over the table
    this.lampK = damp(this.lampK, 1, 5, dt);
    const K = this.key(Wo(-0.34, 1.15, -0.3), Wo(0.03, 0, 0.02), '#ffd8a6', 4.3 * this.lampK, 0.8, 3.6);
    K.shadow.radius = 3;
  }
  draw(g: G) {
    const tall = upright(),
      fs = tall ? 14 : clamp(this.H * 0.022, 14, 19);
    this.foot(g);
    // ---- take it here, and lift
    if (this.st === 'lift' && !this.bot) {
      const s = this.spots.filter((q) => q.hill)[this.hill];
      if (s && !this.lifting) {
        const [x, y] = this.sheet(V(s.hill!.x, this.cloth.y(s.hill!.x, s.hill!.z), s.hill!.z));
        here(g, x, y, this.t, 32);
        g.strokeStyle = 'rgba(255,240,210,.9)';
        g.lineWidth = 3;
        g.lineCap = 'round';
        const q = (this.t * 0.8) % 1,
          y1 = y - 44 - 26 * q;
        g.globalAlpha = Math.sin(q * PI);
        g.beginPath();
        g.moveTo(x, y - 40);
        g.lineTo(x, y1);
        g.moveTo(x - 9, y1 + 10);
        g.lineTo(x, y1);
        g.lineTo(x + 9, y1 + 10);
        g.stroke();
        g.globalAlpha = 1;
      }
      return;
    }
    // ---- places have their names while somebody is in the hand
    if (this.showK > 0.02 && this.st === 'people') {
      const m = this.got ?? this.near;
      g.globalAlpha = this.showK;
      for (const s of this.spots) {
        if (!s.p.name) continue;
        const n = s.p.spots?.length || 1,
          used = this.men.filter((q) => q.place === s.p.id && q !== m).map((q) => q.n.spot),
          help = !!m && (m.bad >= 2 || (m === this.got && this.long > 8)) && m.p.to === s.p.id;
        for (let i = 0; i < n; i++) if (!used.includes(i)) this.circle(g, this.spotAt(s, i), 0.028, help ? 1 : 0.55, help);
        const [x, y] = this.sheet(V(s.at.x, this.cloth.y(s.at.x, s.at.z) + s.s.top * 0.9 + 0.012, s.at.z - (s.p.tag ?? 0.01)));
        slip(g, s.p.name, clamp(x, 48, this.W - 48), y - fs * 0.5, { size: fs, rot: 0.03 * Math.sin(s.at.x * 30), font: PM, tape: false });
      }
      g.globalAlpha = 1;
    }
    // ---- and people always
    for (const m of this.men) {
      if (this.st === 'end' && this.hops > 0.4) break;
      const [x, y] = this.sheet(V(m.s.g.position.x, m.s.g.position.y, m.s.g.position.z + (m.tilt > 0.5 ? 0.05 : 0.036)));
      g.font = `700 ${fs}px ${OV}`;
      const w = g.measureText(m.p.name).width + fs * 0.8;
      g.save();
      g.translate(clamp(x, w / 2 + 2, this.W - w / 2 - 2), y + fs * 0.55);
      g.rotate(0.04 * Math.sin(m.seat * 2.3));
      g.fillStyle = m === this.got ? '#ffe9b8' : m.st === 'set' ? 'rgba(239,226,196,.82)' : '#efe2c4';
      g.shadowColor = 'rgba(0,0,0,.45)';
      g.shadowBlur = 5;
      g.shadowOffsetY = 2;
      g.fillRect(-w / 2, -fs * 0.72, w, fs * 1.44);
      g.shadowColor = 'transparent';
      g.fillStyle = '#2c2317';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(m.p.name, 0, 1);
      g.restore();
    }
    if (this.st === 'rope' && !this.got && !this.bot) {
      const m = this.men.find((q) => q.p.id === this.plan.rope!.with)!,
        [x, y] = this.sheet(V(m.at.x, 0.045, m.at.z)),
        to = this.spots.find((s) => s.p.id === this.plan.rope!.to)!;
      here(g, x, y, this.t, 32);
      this.circle(g, this.spotAt(to, 0), 0.034, 0.9, true);
    }
  }
  /** a ring that lies on the cloth */
  private circle(g: G, p: THREE.Vector3, r: number, a: number, strong = false) {
    const k = strong ? 1 + 0.12 * Math.sin(this.t * 6) : 1;
    g.strokeStyle = strong ? `rgba(255,214,140,${a})` : `rgba(255,248,230,${a})`;
    g.lineWidth = strong ? 3.5 : 2.2;
    g.setLineDash(strong ? [] : [6, 5]);
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const q = (i / 24) * TAU,
        x = p.x + Math.cos(q) * r * k,
        z = p.z + Math.sin(q) * r * k,
        [sx, sy] = this.sheet(V(x, this.cloth.y(x, z) + 0.002, z));
      i ? g.lineTo(sx, sy) : g.moveTo(sx, sy);
    }
    g.stroke();
    g.setLineDash([]);
  }
}
const UP = V(0, 1, 0),
  C = new THREE.Color();
void out;

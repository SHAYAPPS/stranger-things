// The hall. It is built twice from the same plan: the Vista (dry, closed on Thursdays, one work light) and the Lyric (the same room under eleven
// fathoms, and full). What the years did to one of them and the water to the other is all the difference there is.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat, glow } from '../../gfx/materials';
import { pool, poolTex } from '../../gfx/fx';
import { board, fit, F, paint } from '../../kit/signs';
import * as N from '../../kit/int';
import { fbm, lerp, noise2, PI, rng, smooth, TAU } from '../../core/util';
import type { World } from '../../core/world';
import type { Show } from './film';
import { HALL as H, LENS, PER_ROW, PICTURE, SEATS, seatName, slope, type House } from './plan';
import { beam, drift, screen, type Lit } from './beam';
import { carpetTex, crestTex, muralTex } from './paper';
import * as K from './things';
import { FREE } from './crowd';
import type { Door } from '../../kit/int';
import type { LightDef, Room } from '../../core/world';
/* one material for everything painted, one for everything cast or turned, one for everything sewn: colour comes from the vertices */
const paintM = () => mat(null, { rough: 0.6, key: 'cinpaint' }),
  iron = () => mat(null, { rough: 0.42, metal: 0.35, key: 'ciniron' }),
  brass = () => mat(null, { rough: 0.3, metal: 0.85, key: 'cinbrass' }),
  wood = () => mat('wood', { rough: 0.55, bump: 0.5 }),
  plush = () => mat('fabric', { rough: 0.95, bump: 0.7 });
/** colours of a house: the same tins, thirty-five years or eleven fathoms later */
export const TINT = {
  vista: { dado: '#5d3a24', wall: '#8fa391', trim: '#d9c59a', seat: '#7e2f2a', drape: '#b98a34', ceil: '#1c2a44', floor: '#5c4a3c', iron: '#2b2a2c' },
  lyric: { dado: '#54392a', wall: '#8b9d92', trim: '#cdbb98', seat: '#8c3a34', drape: '#a98440', ceil: '#1d2b40', floor: '#5a4c40', iron: '#2c2e30' },
};
export interface HallKit {
  w: World;
  h: House;
  show: Show;
  lit: Lit;
}
/** one seat, facing +z, standing on the floor. Frame and cushion are two geometries, the part that folds is the third */
function seatGeo(tint: (typeof TINT)['vista']) {
  const f = new Builder(),
    c = new Builder(),
    p = new Builder();
  f.use(iron(), tint.iron);
  for (const s of [1, -1]) {
    f.push()
      .t(s * 0.268, 0, 0)
      .ry(-PI / 2);
    /* side on: x is forward now */
    f.prism(
      [
        [-0.06, 0],
        [0.3, 0],
        [0.3, 0.03],
        [0.16, 0.07],
        [0.13, 0.36],
        [0.34, 0.56],
        [0.34, 0.61],
        [0.02, 0.61],
        [-0.07, 0.9],
        [-0.12, 0.9],
        [-0.05, 0.5],
        [0.0, 0.3],
        [0.02, 0.06],
        [-0.06, 0.03],
      ],
      -0.014,
      0.014,
    );
    f.pop();
  }
  f.use(wood(), '#6e4426');
  for (const s of [1, -1]) f.box(s * 0.268, 0.61, 0.17, 0.056, 0.028, 0.37, { r: 0.01 });
  /* the shell: pressed plywood, and it is the shell the row behind looks at */
  f.surf(
    8,
    4,
    (u, v) => {
      const x = (u - 0.5) * 0.51,
        q = 1 - Math.pow(Math.abs(u - 0.5) * 2, 3) * 0.075;
      return [x, 0.34 + v * 0.61 * q, -0.012 - v * 0.115 - 0.03 * Math.cos(u * TAU) * 0.4];
    },
    { flip: true, us: 0.3, vs: 0.4 },
  );
  f.use(brass(), '#c8a24e');
  f.box(0, 0.865, -0.137, 0.052, 0.026, 0.006);
  c.use(plush(), tint.seat);
  c.surf(
    8,
    5,
    (u, v) => {
      const e = Math.pow(Math.abs(u - 0.5) * 2, 3),
        q = 1 - e * 0.075,
        bulge = Math.sin(Math.min(1, v * 1.15) * PI) * 0.055 * (1 - e * 0.8);
      return [(u - 0.5) * 0.5, 0.36 + v * 0.6 * q, 0.012 - v * 0.115 + bulge];
    },
    { us: 0.6, vs: 0.7 },
  );
  /* top edge, so that light coming over the row has something to catch */
  c.surf(
    8,
    2,
    (u, v) => {
      const e = Math.pow(Math.abs(u - 0.5) * 2, 3),
        q = 1 - e * 0.075;
      return [(u - 0.5) * 0.505, 0.35 + 0.61 * q + 0.016 * Math.sin(v * PI), -0.1 - v * 0.038];
    },
    { us: 0.6, vs: 0.05 },
  );
  p.use(plush(), tint.seat);
  p.box(0, -0.055, 0.2, 0.475, 0.09, 0.4, { r: 0.035 });
  return [f, c, p].map((b) => b.merged());
}
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E3 = new THREE.Euler();
/** 96 seats, and which of them are folded up */
export class Seats {
  up = new Float32Array(SEATS.length);
  want = new Float32Array(SEATS.length);
  pans: THREE.InstancedMesh;
  /** somebody lets go of a seat: number 0..95, and it bangs */
  onBang: ((i: number) => void) | null = null;
  g = new THREE.Group();
  constructor(
    public h: House,
    tint: (typeof TINT)['vista'],
  ) {
    const [f, c, p] = seatGeo(tint),
      r = rng(52),
      n = SEATS.length,
      col = new THREE.Color();
    const fr = new THREE.InstancedMesh(f, paintM(), n),
      cu = new THREE.InstancedMesh(c, plush(), n);
    this.pans = new THREE.InstancedMesh(p, plush(), n);
    SEATS.forEach((s, i) => {
      M4.makeTranslation(h.o.x + s.x, h.o.y + s.y, h.o.z + s.z);
      fr.setMatrixAt(i, M4);
      cu.setMatrixAt(i, M4);
      const k = 0.82 + 0.3 * r();
      col.setRGB(k, k, k);
      cu.setColorAt(i, col);
      this.pans.setColorAt(i, col);
      this.up[i] = this.want[i] = r() < 0.86 ? 1 : 0;
      this.pan(i);
    });
    for (const m of [fr, cu, this.pans]) {
      m.castShadow = m.receiveShadow = true;
      m.computeBoundingSphere();
      this.g.add(m);
    }
  }
  private pan(i: number) {
    const s = SEATS[i],
      o = this.h.o,
      a = -this.up[i] * 1.36;
    M4.compose(new THREE.Vector3(o.x + s.x, o.y + s.y + 0.44, o.z + s.z + 0.03), Q.setFromEuler(E3.set(a, 0, 0)), new THREE.Vector3(1, 1, 1));
    this.pans.setMatrixAt(i, M4);
    this.pans.instanceMatrix.needsUpdate = true;
  }
  /** fold seat i up (true) or let it down */
  fold(i: number, up: boolean, now = false) {
    this.want[i] = up ? 1 : 0;
    if (now) {
      this.up[i] = this.want[i];
      this.pan(i);
    }
  }
  tick(dt: number) {
    for (let i = 0; i < this.up.length; i++) {
      const d = this.want[i] - this.up[i];
      if (!d) continue;
      const v = dt * (d > 0 ? 3.6 : 2.2);
      this.up[i] = Math.abs(d) <= v ? this.want[i] : this.up[i] + Math.sign(d) * v;
      this.pan(i);
      if (this.up[i] === 1 && d > 0) this.onBang?.(i);
    }
  }
}
export interface Hall {
  seats: Seats;
  screen: THREE.Mesh;
  beam: THREE.Mesh;
  g: THREE.Group;
  room: Room;
  /** the way out beside the stage */
  door: Door;
  /** put the hands somewhere else */
  clock: (h: number, m: number) => void;
  /** the lamps in the shells. Whatever they do, the room does too */
  house: LightDef[];
}
const signOf = (t: string, bg: string, fg: string) =>
  paint('cin' + t + bg, 256, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = 4;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = fg;
    fit(g, t, w / 2, h * 0.55, w * 0.8, h * 0.6, F.ov, 800);
  });
const letterOf = (s: string) =>
  paint('row' + s, 96, 96, (g, w, h) => {
    g.fillStyle = '#4a2c1c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e6cf98';
    g.beginPath();
    g.arc(w / 2, h / 2, 40, 0, 7);
    g.fill();
    g.fillStyle = '#4a2c1c';
    fit(g, s, w / 2, h * 0.55, 60, 62, F.cap);
  });
export function hall({ w, h, show, lit }: HallKit): Hall {
  const T = TINT[h.id],
    o = h.o,
    X = H.X,
    deep = h.deep,
    r = rng(deep ? 51 : 86),
    id = h.id;
  const seats = new Seats(h, T),
    things = new THREE.Group(),
    house: LightDef[] = [];
  let door!: Door;
  const room = w.room(o.x, o.z + 7, 40, (b) => {
    const keep = w.b;
    w.b = b;
    b.push().t(o.x, o.y, o.z);
    /* the light of the picture comes from the front and must not be stopped by the room it falls into: only what stands in the hall throws a shadow */
    b.cast = false;
    /* ---- floor: carpet down the aisles and across the back, boards under the seats */
    const lie = (
      m: THREE.Material,
      tint: string,
      x0: number,
      x1: number,
      z0: number,
      z1: number,
      up: number,
      nx: number,
      nz: number,
      tile: number,
    ) => {
      b.use(m, tint);
      b.surf(
        nx,
        nz,
        (u, v) => {
          const x = lerp(x0, x1, u),
            z = lerp(z1, z0, v),
            silt = deep ? 0.05 * fbm(x * 0.9 + 3, z * 0.9, 3) + 0.05 * smooth(3.4, 4.8, Math.abs(x)) : 0;
          return [x, slope(z) + up + silt, z];
        },
        { us: (x1 - x0) / tile, vs: (z1 - z0) / tile },
      );
    };
    const cp = mat(null, { map: carpetTex(), rough: 1, key: 'cincarpet' }),
      fl = mat('plank', { rough: 0.8 });
    lie(cp, deep ? '#8f9a90' : '#ffffff', -X, X, 0, 2.05, 0.004, 10, 4, 1.4);
    for (const s of [1, -1]) lie(cp, deep ? '#8f9a90' : '#ffffff', s * H.aisle - 0.64, s * H.aisle + 0.64, 2.05, 11.1, 0.004, 3, 18, 1.4);
    lie(cp, deep ? '#8f9a90' : '#ffffff', -X, X, 11.1, H.stageZ, 0.004, 10, 4, 1.4);
    lie(fl, T.floor, -1.68, 1.68, 2.05, 11.1, 0, 4, 18, 2);
    for (const s of [1, -1]) lie(fl, T.floor, s * 3.87 - 0.94, s * 3.87 + 0.94, 2.05, 11.1, 0, 3, 18, 2);
    /* ---- side walls */
    for (const s of [1, -1]) {
      const wall = (y0: number, y1: number, z0: number, z1: number, m: THREE.Material, c: string, tile = 2.4, t = 0) => {
        b.use(m, c);
        const x = s * (X - t),
          q = (z: number, y: number) => [x, y, z],
          U0 = z0 / tile,
          U1 = z1 / tile;
        const nz = Math.max(1, Math.round((z1 - z0) / 1.2)),
          ny = Math.max(1, Math.round((y1 - y0) / 1.2));
        b.surf(nz, ny, (u, v) => q(s > 0 ? lerp(z0, z1, u) : lerp(z1, z0, u), lerp(y0, y1, v)), {
          us: U1 - U0,
          vs: (y1 - y0) / tile,
          shade: deep ? (u, v) => 0.62 + 0.5 * noise2(u * 9 + s, v * 5) : undefined,
        });
      };
      const dz = H.exitZ - 0.25,
        d0 = dz - 0.47,
        d1 = dz + 0.47,
        dy = slope(H.exitZ) + 2.08,
        lo = mat('board', { rough: 0.7, bump: 0.5 }),
        hi = mat('plaster', { rough: 0.95 });
      for (const [z0, z1] of s < 0
        ? [
            [0, d0],
            [d1, H.backZ],
          ]
        : [[0, H.backZ]]) {
        wall(-1, 1.02, z0, z1, lo, T.dado, 1.6);
        wall(1.02, H.H, z0, z1, hi, T.wall);
        w.phys.box(o.x + s * (X + 0.15), o.z + (z0 + z1) / 2, 0.3, z1 - z0 + (z0 ? 0.6 : 0.3), o.y - 2, o.y + H.H);
        b.use(paintM(), T.trim);
        const zz = Math.min(z1, H.stageZ);
        if (zz > z0) b.box(s * (X - 0.03), 1.0, (z0 + zz) / 2, 0.06, 0.09, zz - z0, { r: 0.012 });
      }
      if (s < 0) {
        wall(dy, H.H, d0, d1, hi, T.wall);
        w.phys.box(o.x + s * (X + 0.15), o.z + dz, 0.3, d1 - d0, o.y + dy, o.y + H.H);
      }
      /* pilasters, three steps each, and a plaster shell on top that hides a lamp */
      for (const z of [0.5, 2.86, 10.24, 12.3]) {
        b.use(paintM(), T.trim);
        const y0 = slope(z);
        b.box(s * (X - 0.05), y0, z, 0.1, H.H - y0 - 0.4, 0.5);
        b.box(s * (X - 0.09), y0, z, 0.08, H.H - y0 - 0.62, 0.34);
        b.box(s * (X - 0.13), y0, z, 0.08, H.H - y0 - 0.9, 0.18);
        b.box(s * (X - 0.09), y0, z, 0.18, 0.24, 0.58);
        /* half a shell, open at the top */
        b.push()
          .t(s * (X - 0.1), 2.42, z)
          .ry(s > 0 ? -PI / 2 : PI / 2);
        b.use(mat(null, { rough: 0.5, side: THREE.DoubleSide, key: 'cinshell' }), '#e9dcb8');
        b.surf(
          16,
          4,
          (u, v) => {
            const a = (u - 0.5) * PI,
              R = 0.05 + 0.2 * Math.pow(v, 0.8);
            return [Math.sin(a) * R * (1 + 0.05 * Math.cos(u * 60)), 0.34 * v, 0.03 + Math.cos(a) * R * 0.75];
          },
          { shade: (u) => 0.82 + 0.18 * Math.cos(u * 100) },
        );
        b.pop();
      }
      /* the painting: the valley before, all the way round. In the Vista somebody was paid to paint a lake on it */
      b.push()
        .t(s * (X - 0.035), 3.62, 6.55)
        .ry(s > 0 ? -PI / 2 : PI / 2);
      b.use(mat(null, { map: muralTex(s > 0 ? 0 : 1, deep), rough: 0.9, key: 'cinmural' + (s > 0) + deep }), deep ? '#c9d2c8' : '#ffffff');
      b.pic(0, 0, 0, 6.7, 2.95);
      b.use(paintM(), T.trim);
      for (const q of [1, -1]) {
        b.box(0, q * 1.5 - 0.05, 0.02, 6.94, 0.1, 0.07, { r: 0.01 });
        b.box(q * 3.42, -1.55, 0.02, 0.1, 3.1, 0.07, { r: 0.01 });
      }
      b.pop();
    }
    /* ---- the back wall, with two double doors under two small windows and the hole the pictures come out of */
    b.cast = true;
    const doors = [-H.aisle, H.aisle],
      DW = 1.44,
      DH = 2.14;
    const back = (x0: number, x1: number, y0: number, y1: number) => {
      const c = (x0 + x1) / 2;
      if (y0 < 1.02) {
        b.use(mat('board', { rough: 0.7, bump: 0.5 }), T.dado);
        b.box(c, y0, -0.06, x1 - x0, Math.min(1.02, y1) - y0, 0.12);
      }
      if (y1 > 1.02) {
        b.use(mat('plaster', { rough: 0.95 }), T.wall);
        b.box(c, Math.max(1.02, y0), -0.06, x1 - x0, y1 - Math.max(1.02, y0), 0.12);
      }
      b.solid(c, y0, -0.12, x1 - x0, y1 - y0, 0.24);
    };
    back(-X, doors[0] - DW / 2, 0, H.H);
    back(doors[0] + DW / 2, doors[1] - DW / 2, 0, 3.9);
    back(doors[1] + DW / 2, X, 0, H.H);
    for (const d of doors) back(d - DW / 2, d + DW / 2, DH, 3.9);
    /* above: around the three openings of the booth */
    const HOLES: [number, number, number, number][] = [
      [-1.05, 4.52, 0.5, 0.34],
      [0, 4.42, 0.26, 0.26],
      [1.05, 4.52, 0.5, 0.34],
    ];
    const xs = [doors[0] - DW / 2, ...HOLES.flatMap((q) => [q[0] - q[2] / 2, q[0] + q[2] / 2]), doors[1] + DW / 2];
    back(xs[0], xs[7], 4.72, H.H);
    back(xs[0], xs[7], 3.9, 4.25);
    for (let i = 0; i < 8; i += 2) back(xs[i], xs[i + 1], 4.25, 4.72);
    for (const [x, y, ww, hh] of HOLES) {
      back(x - ww / 2, x + ww / 2, y + hh / 2, 4.72);
      back(x - ww / 2, x + ww / 2, 4.25, y - hh / 2);
      b.use(paintM(), T.trim);
      for (const q of [1, -1]) {
        b.box(x, y + (q * hh) / 2 - 0.02 + q * 0.02, 0.015, ww + 0.12, 0.04, 0.03);
        b.box(x + (q * ww) / 2 + q * 0.02, y - hh / 2, 0.015, 0.04, hh, 0.03);
      }
    }
    b.use(paintM(), T.trim);
    b.box(0, 3.0, 0.015, 2 * (H.aisle - DW / 2) + 0.2, 0.1, 0.03);
    /* a clock nobody can see from a seat without turning round, which is the point */
    for (const d of doors) {
      b.use(paintM(), T.trim);
      for (const q of [1, -1]) b.box(d + q * (DW / 2 + 0.05), 0, 0.02, 0.1, DH, 0.05, { r: 0.01 });
      b.box(d, DH, 0.02, DW + 0.2, 0.12, 0.06, { r: 0.01 });
      b.use(glow('#ffffff', deep ? 0.5 : 0.9, { map: signOf('WAY OUT', '#5a1410', '#ffd9a0') }));
      b.pic(d, DH + 0.26, 0.05, 0.62, 0.22);
      b.use(iron(), T.iron);
      b.box(d, DH + 0.13, 0.01, 0.68, 0.26, 0.07);
    }
    /* ---- the low wall behind the last row: something to lean on, and to hide behind */
    b.use(mat('board', { rough: 0.7, bump: 0.5 }), T.dado);
    for (const [x, ww] of [
      [0, 3.3],
      [3.86, 1.85],
      [-3.86, 1.85],
    ]) {
      b.box(x, -0.02, 2.13, ww, 1.02, 0.07, { solid: { nocam: true } });
      b.use(wood(), '#7a4e2c');
      b.box(x, 1.0, 2.13, ww + 0.04, 0.05, 0.15, { r: 0.015 });
      b.use(mat('board', { rough: 0.7, bump: 0.5 }), T.dado);
    }
    /* ---- ends of the rows: a wooden cheek, a letter, and at the foot of every other one a little lamp for people who come late */
    const lampPos: THREE.Vector3[] = [];
    for (let q = 0; q < H.rows; q++) {
      const s0 = SEATS[q * PER_ROW],
        z = s0.z,
        y = s0.y;
      for (const s of [1, -1])
        for (const e of [1.68, 2.925]) {
          const x = s * e,
            face = e < 2 ? s : -s;
          b.use(wood(), '#6a4126');
          b.box(x + face * 0.012, y, z + 0.08, 0.05, 0.93, 0.36, { r: 0.018 });
          b.use(mat(null, { map: letterOf('ABCDEFGH'[q]), rough: 0.5, key: 'row' + q }));
          b.push()
            .t(x + face * 0.0385, y + 0.72, z + 0.08)
            .ry(face > 0 ? PI / 2 : -PI / 2);
          b.pic(0, 0, 0, 0.13, 0.13);
          b.pop();
          if (q % 2 === (e < 2 ? 0 : 1)) {
            b.use(brass(), '#b8944c');
            b.box(x + face * 0.045, y + 0.17, z + 0.08, 0.03, 0.09, 0.16, { r: 0.008 });
            lampPos.push(new THREE.Vector3(x + face * 0.062, y + 0.2, z + 0.08));
          }
        }
      /* what you walk into */
      for (const [x, ww] of [
        [0, 3.4],
        [3.79, 1.72],
        [-3.79, 1.72],
      ])
        b.solid(x, y, z + 0.1, ww, 0.93, 0.34, { nocam: true });
    }
    b.cast = false;
    /* the glass of those lamps, and the light they throw on the carpet */
    const lampM = glow('#ffb765', deep ? 1.5 : 2.4);
    b.use(lampM);
    for (const p of lampPos) b.box(p.x, p.y - 0.018, p.z, 0.016, 0.036, 0.11);
    for (const s of [1, -1])
      for (const z of [3.4, 6.4, 9.4]) w.light(s * H.aisle, slope(z) + 0.42, z, '#ffae5c', deep ? 1.5 : 1.1, 3.4, { tag: id + '.aisle' });
    /* ---- the stage */
    const sz = H.stageZ,
      sy = H.stageY,
      op = 3.78;
    b.use(mat('board', { rough: 0.7, bump: 0.5 }), T.dado);
    b.box(0, -1, sz + 0.06, 2 * X, 1 + sy - 0.05, 0.12);
    b.use(mat('plank', { rough: 0.75 }), deep ? '#7d7264' : '#8a6c4c');
    b.box(0, sy - 0.05, (sz + H.backZ) / 2 - 0.04, 2 * X, 0.05, H.backZ - sz + 0.1);
    w.phys.box(o.x, o.z + (sz + H.backZ) / 2, 2 * X, H.backZ - sz, o.y - 1.2, o.y + sy);
    w.phys.box(o.x, o.z + H.backZ + 0.15, 2 * X, 0.3, o.y - 1.2, o.y + H.H);
    /* steps up to it, on the right of somebody who is watching */
    for (let i = 0; i < 4; i++) {
      const y1 = lerp(-0.86, sy, (i + 1) / 5);
      b.use(mat('plank', { rough: 0.75 }), deep ? '#7d7264' : '#8a6c4c');
      b.box(-3.9, -1, sz - 0.14 - (3 - i) * 0.28, 1.3, 1 + y1, 0.28);
      w.phys.box(o.x - 3.9, o.z + sz - 0.14 - (3 - i) * 0.28, 1.3, 0.28, o.y - 1.2, o.y + y1);
    }
    /* footlights: nine little scallops */
    for (let i = 0; i < 9; i++) {
      b.push().t(-3.0 + i * 0.75, sy, sz + 0.2);
      b.use(mat(null, { rough: 0.5, side: THREE.DoubleSide, key: 'cinshell' }), '#e9dcb8');
      b.surf(10, 2, (u, v) => [Math.sin((u - 0.5) * PI) * 0.12 * (0.6 + 0.4 * v), 0.16 * v, -Math.cos((u - 0.5) * PI) * 0.07 * v], {
        shade: (u) => 0.8 + 0.2 * Math.cos(u * 60),
      });
      b.pop();
    }
    /* ---- the wall the stage looks out of, three steps deep, and the bird on top */
    const arch = (x: number, y: number, z: number, t: number, c: string, dz: number) => {
      b.use(paintM(), c);
      for (const s of [1, -1]) b.box(s * (x + t / 2), sy - 1, z, t, y + 1 - sy + t, dz);
      b.box(0, y, z, 2 * x, t, dz);
    };
    b.use(mat('plaster', { rough: 0.95 }), T.wall);
    for (const s of [1, -1]) b.box(s * ((X + op) / 2 + 0.2), sy - 1, sz + 0.1, X - op - 0.1, H.H + 1 - sy, 0.2);
    b.box(0, 6.0, sz + 0.1, 2 * op + 0.6, H.H - 6.0, 0.2);
    for (const s of [1, -1]) b.solid(s * ((X + op) / 2 + 0.06), sy - 1, sz + 0.14, X - op + 0.12, H.H, 0.3);
    arch(op, 5.92, sz + 0.04, 0.3, T.trim, 0.22);
    arch(op + 0.05, 5.97, sz - 0.02, 0.17, deep ? '#8f6d3a' : '#a9803c', 0.26);
    arch(op + 0.28, 6.2, sz + 0.06, 0.07, '#6f2f28', 0.26);
    b.use(mat(null, { map: crestTex(), rough: 0.6, alphaTest: 0.5, key: 'cincrest' }));
    b.pic(0, 5.9, sz - 0.19, 1.5, 1.5);
    /* black cloth around the picture, and the house behind it */
    b.use(mat(null, { rough: 1, key: 'cinblack' }), '#0c0c0e');
    const P = PICTURE,
      zb = H.screenZ + 0.05;
    b.box(0, sy, H.backZ, 2 * X, H.H, 0.05);
    for (const s of [1, -1]) {
      b.box(s * (P.w / 2 + 0.35), sy, zb - 0.02, 0.68, 6.2, 0.05);
      b.quad(
        [s * op, sy, s > 0 ? sz : H.backZ],
        [s * op, sy, s > 0 ? H.backZ : sz],
        [s * op, 6, s > 0 ? H.backZ : sz],
        [s * op, 6, s > 0 ? sz : H.backZ],
      );
    }
    b.box(0, P.y + P.h, zb - 0.02, P.w + 1.2, 1.1, 0.05);
    b.box(0, sy, zb - 0.02, P.w + 1.2, P.y - sy, 0.05);
    /* ---- the curtain, pulled back */
    b.use(mat('curtain', { rough: 0.95, side: THREE.DoubleSide }), T.drape);
    for (const s of [1, -1])
      b.surf(
        46,
        8,
        (u, v) => {
          const y = lerp(5.95, sy + 0.02, v),
            tie = smooth(0.35, 0.68, v) * (1 - smooth(0.68, 1, v) * 0.75),
            wide = lerp(0.6, 0.34, tie),
            f = Math.sin(u * TAU * 7 + Math.sin(v * 3) * 0.4);
          return [s * (op + 0.12 - u * wide), y, sz + 0.42 + 0.075 * f * (1 - tie * 0.5) + (deep ? 0.05 * Math.sin(v * 5 + u * 3) : 0)];
        },
        { us: 0.8, vs: 1.6 },
      );
    /* the short one along the top, scalloped, with a fringe */
    b.surf(
      60,
      3,
      (u, v) => {
        const x = lerp(-op - 0.1, op + 0.1, u),
          q = Math.abs(((u * 9) % 1) - 0.5) * 2;
        return [x, 6.0 - v * (0.62 - 0.2 * q * q), sz + 0.24 + 0.035 * Math.sin(u * TAU * 54) * v];
      },
      { us: 5, vs: 0.4 },
    );
    b.use(paintM(), deep ? '#8f7440' : '#d8b45c');
    for (let i = 0; i < 108; i++) {
      const u = (i + 0.5) / 108,
        q = Math.abs(((u * 9) % 1) - 0.5) * 2;
      b.box(lerp(-op, op, u), 6.0 - (0.62 - 0.2 * q * q) - 0.075, sz + 0.24, 0.028, 0.085, 0.02);
    }
    /* ---- ceiling: steps up to a night sky with one star more every October */
    b.use(mat('plaster', { rough: 0.95 }), T.wall);
    for (const s of [1, -1]) b.box(s * (X - 0.35), H.H - 0.42, sz / 2, 0.7, 0.14, sz);
    b.use(paintM(), T.trim);
    for (const s of [1, -1]) b.box(s * (X - 0.72), H.H - 0.46, sz / 2, 0.06, 0.22, sz, { r: 0.01 });
    b.use(mat('plaster', { rough: 1 }), T.ceil);
    b.quad([-X, H.H, 0], [X, H.H, 0], [X, H.H, H.backZ], [-X, H.H, H.backZ]);
    w.phys.box(o.x, o.z + 7.6, 2 * X, 15.6, o.y + H.H, o.y + H.H + 0.3);
    /* ---- the way out beside the stage */
    b.push()
      .t(-X + 0.05, slope(H.exitZ), H.exitZ - 0.25)
      .ry(PI / 2);
    b.use(paintM(), T.trim);
    for (const q of [1, -1]) b.box(q * 0.52, 0, -0.01, 0.1, 2.08, 0.12);
    b.box(0, 2.08, -0.01, 1.14, 0.1, 0.12);
    b.use(iron(), T.iron);
    b.box(0, 2.24, 0.0, 0.68, 0.26, 0.09);
    b.use(glow('#ffffff', deep ? 0.55 : 1.1, { map: signOf('WAY OUT', '#5a1410', '#ffd9a0') }));
    b.pic(0, 2.37, 0.052, 0.62, 0.22);
    b.pop();
    door = K.exit(w, b, h);
    /* ---- and what stands about */
    b.cast = true;
    K.organ(w, b, h, things);
    K.clockRim(b);
    K.starSockets(b);
    if (deep) K.popcornSky(h, things);
    else {
      K.workLight(w, b, h, things);
      K.kept(b, FREE.kept);
    }
    /* the shells on the wall, if somebody turns the house lights up */
    const shells: THREE.Mesh[] = [];
    for (const s of [1, -1]) {
      const sm = new THREE.Mesh(
        new THREE.PlaneGeometry(0.3, 0.26),
        glow('#ffd9a0', deep ? 0.7 : 2.6, { map: poolTex(), add: true, side: THREE.DoubleSide }),
      );
      const im = new THREE.InstancedMesh(sm.geometry, sm.material, 4);
      [0.5, 2.86, 10.24, 12.3].forEach((z, i) =>
        im.setMatrixAt(i, new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(o.x + s * (X - 0.24), o.y + 2.8, o.z + z)),
      );
      im.computeBoundingSphere();
      things.add(im);
      shells.push(im as unknown as THREE.Mesh);
    }
    [2.86, 10.24].forEach((z, i) => {
      for (const s of [1, -1])
        house.push(
          w.light(s * (X - 0.5), 3.05, z, '#ffcf98', deep ? 6 : 9, 8.5, {
            tag: id + '.house',
            on: false,
            mesh: i ? undefined : shells[s > 0 ? 0 : 1],
          }),
        );
    });
    b.pop();
    w.b = keep;
  });
  room.g.add(seats.g, things);
  const clock = K.clock(w, h, things),
    stars = deep ? null : K.stars(w, h, things);
  void stars;
  /* ---- the picture and the light on its way to it */
  const sc = screen(lit, { w: PICTURE.w, h: PICTURE.h, off: deep ? undefined : new THREE.Vector3().sub(o), gain: deep ? 1.9 : 1.6 });
  sc.position.set(o.x + PICTURE.x, o.y + PICTURE.y + PICTURE.h / 2, o.z + H.screenZ);
  sc.rotation.y = PI;
  room.g.add(sc);
  const bm = beam(lit, {
    lens: LENS,
    ...PICTURE,
    z: H.screenZ,
    off: deep ? undefined : new THREE.Vector3().sub(o),
    k: deep ? 0.42 : 0.34,
    steps: 12,
  });
  bm.position.copy(o);
  room.g.add(bm);
  const dust = drift(lit, deep ? 900 : 420, {
    lens: LENS,
    ...PICTURE,
    z: H.screenZ,
    box: [-4.6, -0.6, 0.3, 4.6, 5.8, 14.2],
    size: deep ? 0.028 : 0.014,
    c: deep ? '#a8d4c8' : '#ffe9c8',
    kind: 'dust',
    amb: deep ? 0.045 : 0.01,
    fall: deep ? 0.03 : 0.012,
  });
  dust.position.copy(o);
  room.g.add(dust);
  if (deep) {
    const st = drift(lit, 46, {
      lens: LENS,
      ...PICTURE,
      z: H.screenZ,
      box: [-4.5, -0.3, 0.5, 4.5, 4.6, 13.4],
      size: 0.075,
      c: '#d8b48a',
      kind: 'stub',
      amb: 0.1,
      fall: 0.016,
      seed: 36,
    });
    st.position.copy(o);
    room.g.add(st);
  }
  w.ups.push((dt) => seats.tick(dt));
  void [board, pool, N, seatName, r, show];
  return { seats, screen: sc, beam: bm, g: room.g as THREE.Group, room, door, clock, house };
}

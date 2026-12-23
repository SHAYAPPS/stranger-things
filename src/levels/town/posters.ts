// His face, on every pole and in every shop window from Tuesday on, and the four strips of tape that stay when it comes down.
//
//     const P = w.obj.posters as Posters;
//     P.at('heron').put();                       // up it goes, with its tape: `have-you-seen-him`
//     P.at('pole2').take();                      // only the tape is left: `twenty-two-cents`
//     P.all.filter((q) => q.up)                  // every one that hangs; `q.p` is where, `q.yaw` which way it looks, `q.stand` where to stand
//     P.ids                                      // 'pole1'..., 'noticeboard', and the shops by their lot
//
// On Wednesday afternoon the poles have theirs and the windows are still empty. From that evening until Friday they hang everywhere. On Saturday at noon
// they hang until somebody takes them down; after that, and for the rest of the season, there is only tape.
import * as THREE from 'three';
import { cutOf, missing, sheetMat } from '../../kit/signs';
import { mat } from '../../gfx/materials';
import { FRONT } from '../shops/shell';
import type { Front } from '../shops/index';
import type { Town } from './plan';
import { PI, rng, V } from '../../core/util';
const W = 0.33,
  H = 0.44;
export interface Poster {
  id: string;
  /** its middle */
  p: THREE.Vector3;
  yaw: number;
  /** half a step in front of it, on the ground */
  stand: THREE.Vector3;
  up: boolean;
  put(): void;
  take(): void;
}
export class Posters {
  all: Poster[] = [];
  private paper!: THREE.InstancedMesh;
  private tape!: THREE.InstancedMesh;
  constructor(private T: Town) {}
  get ids() {
    return this.all.map((q) => q.id);
  }
  at(id: string) {
    const q = this.all.find((k) => k.id === id);
    if (!q) console.warn(`town: no poster at "${id}"`);
    return q;
  }
  /** a place for one: the middle, the way it looks, how crooked it hangs */
  place(id: string, x: number, y: number, z: number, yaw: number, tilt = 0) {
    const i = this.all.length,
      m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, tilt, 'YXZ')), V(1, 1, 1)),
      off = new THREE.Matrix4().makeScale(0, 0, 0),
      show = (a: THREE.InstancedMesh, on: boolean) => {
        a.setMatrixAt(i, on ? m : off);
        a.instanceMatrix.needsUpdate = true;
      },
      q: Poster = {
        id,
        p: V(x, y, z),
        yaw,
        stand: V(x + Math.sin(yaw) * 0.75, 0, z + Math.cos(yaw) * 0.75),
        up: false,
        put: () => {
          q.up = true;
          show(this.paper, true);
          show(this.tape, true);
        },
        take: () => {
          q.up = false;
          show(this.paper, false);
          show(this.tape, true);
        },
      };
    q.stand.y = this.T.w.phys.ground(q.stand.x, q.stand.z, 1.2);
    this.all.push(q);
    return q;
  }
  build() {
    const { w } = this.T,
      c = cutOf(missing()),
      n = this.all.length,
      paper = new THREE.PlaneGeometry(W, H),
      uv = paper.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, c.u0 + (c.u1 - c.u0) * uv.getX(i), c.v0 + (c.v1 - c.v0) * uv.getY(i));
    paper.setAttribute('color', new THREE.Float32BufferAttribute(new Array(uv.count * 3).fill(1), 3));
    const pos: number[] = [],
      nor: number[] = [],
      ix: number[] = [];
    /* four strips across the corners, none of them straight */
    for (const [sx, sy, a] of [
      [-1, 1, 0.9],
      [1, 1, -0.7],
      [-1, -1, -0.8],
      [1, -1, 0.72],
    ]) {
      const k = pos.length / 3,
        cx = sx * (W / 2 - 0.008),
        cy = sy * (H / 2 - 0.01),
        ux = Math.cos(a) * 0.042,
        uy = Math.sin(a) * 0.042,
        vx = -Math.sin(a) * 0.011,
        vy = Math.cos(a) * 0.011;
      for (const [p, q] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pos.push(cx + ux * p + vx * q, cy + uy * p + vy * q, 0.003);
        nor.push(0, 0, 1);
      }
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const strips = new THREE.BufferGeometry();
    strips.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    strips.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    strips.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    strips.setIndex(ix);
    this.paper = new THREE.InstancedMesh(paper, sheetMat(c.page), n);
    this.tape = new THREE.InstancedMesh(strips, mat(null, { rough: 0.35, color: '#cfc394', vc: false, key: 'tape' }), n);
    for (const m of [this.paper, this.tape]) {
      m.frustumCulled = false;
      m.receiveShadow = true;
      for (let i = 0; i < n; i++) m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      w.scene.add(m);
    }
    this.paper.name = 'posters';
    this.tape.name = 'tape';
  }
}
/** shops where a poster would hang on something else than the glass beside the door: x, height, z, and which way it looks */
const OTHER: Record<string, [number, number, number, number]> = {
  vista: [-2.2, 1.5, -20.184, 0],
  arcade: [36.4, 1.5, -20.18, 0],
  hall: [57.9, 1.75, -20.985, 0],
};
export function posters(T: Town, fronts: Front[], poles: [number, number, number][]) {
  const { w, v, day, sun } = T;
  if (day === 'mon') return;
  const P = new Posters(T),
    r = rng(1986);
  w.obj.posters = P;
  poles.forEach(([x, z, yaw], i) => P.place('pole' + (i + 1), x + Math.sin(yaw) * 0.16, 1.74, z + Math.cos(yaw) * 0.16, yaw, r.r(-0.07, 0.07)));
  P.place('noticeboard', 66.12, 1.53, -19.342, 0, 0.05);
  for (const f of fronts) {
    const o = OTHER[f.id],
      d = w.marks[f.id + '.door'];
    if (o) P.place(f.id, ...o, r.r(-0.05, 0.05));
    else if (d) P.place(f.id, d[0] - Math.sign(d[0] - f.x) * 1.13, 1.5, FRONT[f.side] + f.side * 0.036, f.side > 0 ? 0 : PI, r.r(-0.05, 0.05));
  }
  P.build();
  const gone = day === 'sun' || day === 'week' || (day === 'sat' && !sun);
  for (const q of P.all) {
    if (gone) q.take();
    else if (day !== 'wed' || !sun || !fronts.some((f) => f.id === q.id)) q.put();
  }
}

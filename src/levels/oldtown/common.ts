// What every part of Old Marrow shares: the colours, the joining of small pieces into few draws, the lamps in the windows.
import * as THREE from 'three';
import type { World } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { mat, glow } from '../../gfx/materials';
import { poolTex } from '../../gfx/fx';
import { artGlow, uv } from './art';
import { clamp, damp } from '../../core/util';
/** bell: 1951, the last evening, dry. flood: the same night, the water coming. deep: the town as the lake keeps it. hour: the last hour of it */
export type OldV = 'bell' | 'flood' | 'deep' | 'hour';
export interface Town {
  w: World;
  b: Builder;
  v: OldV;
  /** under water */
  deep: boolean;
  /** floor height of every house on the street, and the height of a downstairs room */
  y: number;
  H: number;
  /** a colour as it looks in this variant */
  wp: (c: string) => string;
  trim: string;
  stone: string;
  roof: string;
  panes: Panes;
}
export const paint_ = () => mat(null, { rough: 0.62, key: 'wpaint' });
export const wood = () => mat('wood', { rough: 0.8 });
export const iron = () => mat('metal', { rough: 0.7 });
export const brass = () => mat(null, { rough: 0.3, metal: 0.9 });
export const cloth = () => mat('fabric');
/** one matt material for every small coloured thing in the town, so that a hundred of them are one draw */
export const matt = () => mat(null, { rough: 0.85, key: 'oldmatt' });
/** the same, with a shine: enamel, china, tin, glass that need not be seen through */
export const shiny = () => mat(null, { rough: 0.28, metal: 0.05, env: 1.1, key: 'oldshiny' });
/** Join the map cells of one material where they are light. A cell saves triangles, a draw costs time: below `lim` triangles it is not worth it. */
export function pack(b: Builder, lim = 11000) {
  type Gr = { mat: THREE.Material; p: number[]; n: number[]; u: number[]; c: number[]; i: number[]; tile: number; cast: boolean; recv: boolean };
  const by = new Map<string, Gr[]>();
  for (const g of b.gs.values() as Iterable<Gr>) {
    if (!g.i.length) continue;
    const k = g.mat.uuid + (g.cast ? 'c' : '') + (g.recv ? 'r' : '');
    const q = by.get(k);
    q ? q.push(g) : by.set(k, [g]);
  }
  b.gs.clear();
  let n = 0;
  for (const [k, gs] of by) {
    // north to south, so that what is joined also stands together
    gs.sort((a, c) => a.p[2] - c.p[2]);
    let o: Gr | null = null;
    for (const g of gs) {
      if (!o || (o.i.length + g.i.length) / 3 > lim) {
        o = { mat: g.mat, p: [], n: [], u: [], c: [], i: [], tile: g.tile, cast: g.cast, recv: g.recv };
        b.gs.set(k + '#' + n++, o as any);
      }
      const s = o.p.length / 3;
      for (const x of g.p) o.p.push(x);
      for (const x of g.n) o.n.push(x);
      for (const x of g.u) o.u.push(x);
      for (const x of g.c) o.c.push(x);
      for (const x of g.i) o.i.push(x + s);
    }
  }
}
/** A lamp behind every window: one mesh for the whole town. They have no moths, and that is the point of them. */
export class Panes {
  p: THREE.Vector3[] = [];
  k: number[] = [];
  want: number[] = [];
  gain: number[] = [];
  private P: number[] = [];
  private U: number[] = [];
  private I: number[] = [];
  private sp: number[] = [];
  private mesh: THREE.Mesh | null = null;
  private spill: THREE.Mesh | null = null;
  private dirty = true;
  /** a picture of a lamp in a window of w by h, at the builder's present place, facing its +z. `fall` lays light on the ground that far below */
  add(b: Builder, pic: string, x: number, y: number, z: number, w: number, h: number, gain = 1.25, fall = 0) {
    const u = uv(pic),
      n = this.P.length / 3;
    for (const [a, c] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      const q = b.world(x + a * w, y + c * h, z);
      this.P.push(q.x, q.y, q.z);
      this.U.push(a < 0 ? u[0] : u[2], c < 0 ? u[1] : u[3]);
    }
    this.I.push(n, n + 1, n + 2, n, n + 2, n + 3);
    this.p.push(b.world(x, y, z + 0.2));
    this.k.push(1);
    this.want.push(1);
    this.gain.push(gain);
    for (const [a, c] of [
      [-1.5, 0.1],
      [1.5, 0.1],
      [1.5, 3.2],
      [-1.5, 3.2],
    ]) {
      const q = b.world(x + a * w, y - (fall || 99), z + c);
      this.sp.push(q.x, q.y, q.z);
    }
    return this.p.length - 1;
  }
  get n() {
    return this.p.length;
  }
  /** how bright the lamp in window i is, 0 to 1; it gets there by itself */
  set(i: number, k: number, now = false) {
    this.want[i] = k;
    if (now) this.k[i] = k;
    this.dirty = true;
  }
  all(k: number, now = false) {
    for (let i = 0; i < this.n; i++) this.set(i, k, now);
  }
  /** the window nearest to a place */
  near(x: number, y: number, z: number) {
    let d = 1e9,
      j = -1;
    this.p.forEach((q, i) => {
      const e = Math.hypot(q.x - x, q.y - y, q.z - z);
      if (e < d) ((d = e), (j = i));
    });
    return j;
  }
  build(w: World) {
    if (!this.n) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(this.n * 12).fill(1), 3));
    g.setIndex(this.I);
    this.mesh = new THREE.Mesh(g, artGlow());
    const s = new THREE.BufferGeometry(),
      T: number[] = [];
    for (let i = 0; i < this.n; i++) T.push(0, 0.5, 1, 0.5, 1, 1, 0, 1);
    s.setAttribute('position', new THREE.Float32BufferAttribute(this.sp, 3));
    s.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    s.setAttribute('color', new THREE.Float32BufferAttribute(new Array(this.n * 12).fill(1), 3));
    s.setIndex(this.I.flatMap((_, i) => (i % 3 ? [] : [this.I[i], this.I[i + 2], this.I[i + 1]])));
    this.spill = new THREE.Mesh(s, (spillMat ||= glow('#ff9a48', 0.34, { map: poolTex(), add: true, vc: true, side: THREE.DoubleSide })));
    this.spill.renderOrder = 1;
    for (const m of [this.mesh, this.spill]) m.matrixAutoUpdate = false;
    w.scene.add(this.mesh, this.spill);
    this.dirty = true;
    this.paint();
    w.ups.push((dt) => {
      let ch = this.dirty;
      for (let i = 0; i < this.n; i++)
        if (Math.abs(this.want[i] - this.k[i]) > 0.004) {
          this.k[i] = damp(this.k[i], this.want[i], 3.2, dt);
          ch = true;
        }
      if (ch) this.paint();
    });
  }
  private paint() {
    this.dirty = false;
    const c = this.mesh!.geometry.getAttribute('color') as THREE.BufferAttribute,
      s = this.spill!.geometry.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < this.n; i++) {
      const k = clamp(this.k[i], 0, 2),
        a = (0.035 + 0.965 * k) * this.gain[i];
      for (let j = 0; j < 4; j++) {
        c.setXYZ(i * 4 + j, a, a * (0.9 + 0.1 * k), a * (0.82 + 0.18 * k));
        s.setXYZ(i * 4 + j, k, k, k);
      }
    }
    c.needsUpdate = s.needsUpdate = true;
  }
}
let spillMat: THREE.MeshBasicMaterial | null = null;
/** a lit bulb and its halo are two draws; far lamps share one picture instead. Used for headlights and lanterns nobody walks up to */
export function sparks(w: World, ps: [x: number, y: number, z: number, size: number][], col: string, i = 2.2) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(ps.flat()), 4));
  g.instanceCount = ps.length;
  const m = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(col).multiplyScalar(i) }, uK: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader:
      'attribute vec4 aP;varying vec2 vU;void main(){vU=uv-.5;vec4 w=viewMatrix*vec4(aP.xyz,1.);w.xy+=position.xy*aP.w;w.z+=.25;gl_Position=projectionMatrix*w;}',
    fragmentShader:
      'varying vec2 vU;uniform vec3 uC;uniform float uK;void main(){float d=length(vU)*2.;float a=max(0.,1.-d);a=a*a*.35+pow(a,9.)*2.;gl_FragColor=vec4(uC*a*uK,1.);}',
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 5;
  w.scene.add(me);
  return m.uniforms.uK as { value: number };
}

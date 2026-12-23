import * as THREE from 'three';
import { Phys } from './phys';
import { Builder } from '../gfx/builder';
import { U } from '../gfx/materials';
import type { SkyDef } from '../gfx/sky';
import type { Noise, NoiseO } from './sound/emit';
import { clamp, damp, rng } from './util';
export interface LightDef {
  p: THREE.Vector3;
  c: THREE.Color;
  i: number;
  r: number;
  on: boolean;
  fl?: 'tube' | 'fire' | 'dying' | 'tv' | 'pulse';
  k: number;
  pri?: number;
  mesh?: THREE.Mesh | THREE.Mesh[];
  halo?: THREE.Sprite;
  cone?: THREE.Mesh;
  v: number;
  tag?: string;
  moths?: boolean;
  ph: number;
  decal?: THREE.Mesh;
  noPool?: boolean;
  /** may it throw a shadow when you stand under it? Lamps that can be seen do; say `false` for one that should not, `true` for a light without a lamp */
  key?: boolean;
  /** how much of it the walls send back into the room, 1 is usual. A light with `noPool: true` is nothing but this: a warm floor, a sunny wall */
  bounce?: number;
}
export interface Inter {
  id: string;
  p: THREE.Vector3;
  r: number;
  label: string;
  on: boolean;
  cb: () => void;
  hold?: number;
  face?: boolean;
  mark?: boolean;
  obj?: THREE.Object3D;
  /** no dot from afar: it is only noticed by somebody who stands in front of it */
  quiet?: boolean;
  key?: string;
  /** the scene is waiting for this one: it comes before everything that may be done and need not (`s.use` and `s.all` set it) */
  must?: boolean;
  /** it takes both hands: not offered to somebody who is carrying a pie */
  hands?: boolean;
}
export interface Env {
  /** strength of the soft close-up light, when the level needs to set it by hand */ face?: number;
  sky?: SkyDef;
  bg?: any;
  fog: { c: any; sun?: any; d: number; k?: number; y?: number; max?: number };
  sun?: { c: any; i: number; dir: number[] };
  hemi: { s: any; g: any; i: number };
  env?: number;
  deep?: boolean;
  caus?: any;
  wet?: number;
  wind?: number;
  rim?: any;
  post?: any;
  amb?: string;
  interior?: boolean;
  surface?: string;
  exposure?: number;
  /** how cold it is, 0 to 1: above 0 everybody's breath can be seen */
  cold?: number | ((p: THREE.Vector3) => number);
  /** rooms: how well the light that falls in through the windows can be seen in the air (gfx/windows.ts). 1 is usual */
  shafts?: number;
  /** rooms: how much light the walls pass on (gfx/bounce.ts). 1 is usual, 0 switches it off */
  bounce?: number;
  /** rooms: how high each story lies, if there is more than one */
  floors?: number[];
}
/** part of a level with its own air: a shop you can walk into, a porch, a cellar */
export interface Zone {
  n: string;
  box: [x0: number, z0: number, x1: number, z1: number];
  y0: number;
  y1: number;
  /** camera sits closer and wider, as in an indoor level */
  interior: boolean;
  /** ambience while you are in it */
  amb?: string;
  /** what footsteps sound like */
  surf?: string;
  /** times the level's own exposure while you are inside: above 1 lifts a room that is darker than the street */
  exposure?: number;
}
/** something that is only worth drawing when somebody is near: the inside of a shop */
export interface Room {
  g: THREE.Object3D;
  /** shown in its place while it is switched off */
  alt?: THREE.Object3D;
  p: THREE.Vector3;
  r: number;
  on: boolean;
}
export class World {
  scene = new THREE.Scene();
  phys = new Phys();
  b: Builder;
  ups: ((dt: number, t: number) => void)[] = [];
  lights: LightDef[] = [];
  inter: Inter[] = [];
  marks: Record<string, [number, number, number, number]> = {};
  obj: Record<string, any> = {};
  env!: Env;
  actors: any[] = [];
  r = rng(1986);
  disposables: { dispose(): void }[] = [];
  hides: { p: THREE.Vector3; r: number; yaw: number; low?: boolean; in?: THREE.Vector3 }[] = [];
  surf: (x: number, z: number) => string = () => this.env?.surface || 'road';
  sounds: Noise[] = [];
  key: { p: THREE.Vector3; t: THREE.Vector3; c: THREE.ColorRepresentation; i: number; ang: number; r: number } | null = null;
  camDist = 1;
  name = '';
  update: ((dt: number) => void)[] = [];
  noAuto = false;
  zones: Zone[] = [];
  rooms: Room[] = [];
  /** the zone the player is in, kept up to date by the engine */
  here: Zone | null = null;
  onZone: ((z: Zone | null) => void) | null = null;
  constructor(chunk = 0) {
    this.b = new Builder(this.phys, chunk);
  }
  mark(n: string, x: number, z: number, yaw = 0, y?: number) {
    this.marks[n] = [x, y ?? this.phys.ground(x, z, 999), z, yaw];
    return this;
  }
  at(n: string) {
    const m = this.marks[n];
    if (!m) throw new Error(`no mark "${n}" in ${this.name}`);
    return new THREE.Vector3(m[0], m[1], m[2]);
  }
  light(x: number, y: number, z: number, c: any, i: number, r: number, o: Partial<LightDef> = {}): LightDef {
    const p = this.b.world(x, y, z);
    const l: LightDef = { p, c: new THREE.Color(c), i, r, on: true, k: 0, v: 1, ph: this.r() * 9, ...o };
    this.lights.push(l);
    return l;
  }
  use(id: string, p: THREE.Vector3 | number[], label: string, cb: () => void, o: Partial<Inter> = {}) {
    const q = Array.isArray(p) ? new THREE.Vector3(p[0], p[1], p[2]) : p;
    const i: Inter = { id, p: q, r: 1.7, label, on: true, cb, ...o };
    this.inter = this.inter.filter((x) => x.id !== id);
    this.inter.push(i);
    return i;
  }
  unuse(id: string) {
    this.inter = this.inter.filter((x) => x.id !== id);
  }
  hide(x: number, z: number, yaw: number, low = false, o: any = {}) {
    const p = this.b.world(x, 0, z);
    this.hides.push({ p, r: 1.3, yaw, low, ...o });
  }
  /** mark out a zone in world coordinates. Later zones win where they overlap */
  zone(n: string, box: Zone['box'], o: Partial<Zone> = {}) {
    const z: Zone = { n, box, y0: -5, y1: 50, interior: true, ...o };
    this.zones.unshift(z);
    return z;
  }
  zoneAt(p: THREE.Vector3) {
    for (const z of this.zones) if (p.x > z.box[0] && p.x < z.box[2] && p.z > z.box[1] && p.z < z.box[3] && p.y > z.y0 && p.y < z.y1) return z;
    return null;
  }
  /** what is underfoot at p, zones first */
  foot(p: THREE.Vector3) {
    return this.zoneAt(p)?.surf || this.surf(p.x, p.z);
  }
  /** build something with its own builder and draw it only when the camera is within r metres of its middle */
  room(x: number, z: number, r: number, f: (b: Builder) => void) {
    const b = new Builder(this.phys);
    b.M.copy(this.b.M);
    f(b);
    const g = b.build(this.scene) as THREE.Object3D,
      R: Room = { g, p: this.b.world(x, 1.5, z), r, on: true };
    this.rooms.push(R);
    return R;
  }
  build() {
    this.b.build(this.scene);
    return this;
  }
  /** something that makes its own noise for as long as the level is open: see docs/handbook/sound.md. `label` is what June writes on the tape */
  sound(id: string, p: THREE.Vector3, label = '', o: NoiseO = {}): Noise {
    const n = { r: 0, ...o, id, p, label };
    this.sounds.push(n);
    return n;
  }
  setLights(tag: string, on: boolean) {
    for (const l of this.lights) if (l.tag === tag) l.on = on;
  }
  dispose() {
    this.scene.traverse((o: any) => {
      if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    });
    for (const d of this.disposables) d.dispose();
    this.ups.length = 0;
  }
}
export { LightPool } from '../gfx/light';
export function applyEnv(w: World) {
  const e = w.env,
    f = e.fog;
  U.uFogA.value.set(f.d, f.k ?? 0.06, f.y ?? 0, f.max ?? 1);
  U.uFogCol.value.set(f.c);
  U.uFogSun.value.set(f.sun ?? f.c);
  if (e.sun) U.uSunDir.value.fromArray(e.sun.dir).normalize();
  else U.uSunDir.value.set(0, 1, 0);
  U.uDeep.value = e.deep ? 1 : 0;
  U.uCaus.value.set(e.caus ?? 0);
  U.uWet.value = e.wet ?? 0;
  U.uWind.value = e.wind ?? 1;
  U.uRim.value.set(e.rim ?? '#1a2030');
}

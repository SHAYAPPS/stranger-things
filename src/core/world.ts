import * as THREE from 'three';
import { Phys } from './phys';
import { Builder } from '../gfx/builder';
import { U } from '../gfx/materials';
import type { SkyDef } from '../gfx/sky';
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
  sounds: { id: string; p: THREE.Vector3; label: string; r: number }[] = [];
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
/** Fixed-size pool of real lights handed to whichever fixtures matter most this frame, so shaders never recompile. */
export class LightPool {
  pts: THREE.PointLight[] = [];
  own: (LightDef | null)[] = [];
  sun = new THREE.DirectionalLight(0xffffff, 0);
  hemi = new THREE.HemisphereLight(0xffffff, 0, 0);
  torch = new THREE.SpotLight(0xffffff, 0, 26, 0.42, 0.65, 1.6);
  key = new THREE.SpotLight(0xffffff, 0, 14, 1.2, 0.8, 1.6);
  g = new THREE.Group();
  torchOn = 0;
  /** nothing flickers: every unsteady lamp holds 0.8 (the setting "Flashing lights") */
  steady = false;
  /** soft light carried with the camera for close-ups */ face: LightDef = {
    p: new THREE.Vector3(),
    c: new THREE.Color('#ffe6d2'),
    i: 0,
    r: 3.2,
    on: true,
    k: 1,
    v: 1,
    ph: 0,
  } as any;
  faceK = 1;
  constructor(n: number, sh: number) {
    for (let i = 0; i < n; i++) {
      const p = new THREE.PointLight(0xffffff, 0, 10, 1.8);
      this.pts.push(p);
      this.own.push(null);
      this.g.add(p);
    }
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(sh, sh);
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.bias = -0.0002;
    const c = this.sun.shadow.camera;
    c.near = 1;
    c.far = 120;
    c.left = c.bottom = -26;
    c.right = c.top = 26;
    for (const s of [this.torch, this.key]) {
      s.castShadow = true;
      s.shadow.mapSize.set(sh / 2, sh / 2);
      s.shadow.normalBias = 0.02;
      s.shadow.bias = -0.0006;
      s.shadow.camera.near = 0.15;
      this.g.add(s, s.target);
    }
    this.torch.color.set('#ffe9c4');
    this.g.add(this.sun, this.sun.target, this.hemi);
  }
  apply(w: World) {
    w.scene.add(this.g);
    const e = w.env;
    this.face.i = 0;
    {
      const lum = (c: any) => {
        const q = new THREE.Color(c);
        return 0.3 * q.r + 0.6 * q.g + 0.1 * q.b;
      };
      const L = (e.hemi.i * lum(e.hemi.s) + (e.sun ? e.sun.i * lum(e.sun.c) * 0.25 : 0)) * ((e.post as any)?.exposure ?? 1);
      this.faceK = clamp(1.6 - L * 2.2, 0.14, 1.45);
      this.face.c.set('#ffe6d2').lerp(new THREE.Color(e.hemi.s), 0.3);
      if (e.deep) {
        this.faceK = 2.5;
        this.face.c.set('#ffb880');
      } else if (e.face) {
        this.faceK = e.face;
        this.face.c.set('#ffdcc0');
      }
    }
    this.hemi.color.set(e.hemi.s);
    this.hemi.groundColor.set(e.hemi.g);
    this.hemi.intensity = e.hemi.i;
    if (e.sun) {
      this.sun.color.set(e.sun.c);
      this.sun.intensity = e.sun.i;
    } else this.sun.intensity = 0;
    this.sun.shadow.autoUpdate = !!e.sun;
    this.own.fill(null);
    if (w.key) {
      this.key.color.set(w.key.c as any);
      this.key.intensity = w.key.i;
      this.key.position.copy(w.key.p);
      this.key.target.position.copy(w.key.t);
      this.key.angle = w.key.ang;
      this.key.distance = w.key.r;
    } else this.key.intensity = 0;
    this.key.shadow.autoUpdate = !!w.key;
  }
  update(w: World, cam: THREE.Vector3, foc: THREE.Vector3, dt: number, t: number) {
    const e = w.env;
    if (e.sun) {
      const d = new THREE.Vector3().fromArray(e.sun.dir).normalize();
      const s = 52 / 2048,
        fx = Math.round(foc.x / s) * s,
        fz = Math.round(foc.z / s) * s;
      this.sun.target.position.set(fx, foc.y, fz);
      this.sun.position.copy(this.sun.target.position).addScaledVector(d, 55);
    }
    for (const l of w.lights) {
      let v = 1;
      const q = t * 1 + l.ph;
      if (l.fl === 'tube') v = Math.sin(q * 43) * Math.sin(q * 17.3) > 0.93 ? 0.35 : 1;
      else if (l.fl === 'fire') v = 0.82 + 0.12 * Math.sin(q * 11) + 0.08 * Math.sin(q * 23.7);
      else if (l.fl === 'dying') v = Math.sin(q * 3.1) + Math.sin(q * 7.7) + Math.sin(q * 31) * 0.6 > 0.6 ? 0.12 : 0.9;
      else if (l.fl === 'tv') v = 0.6 + 0.4 * Math.abs(Math.sin(q * 7.1) * Math.sin(q * 3.3));
      else if (l.fl === 'pulse') v = 0.6 + 0.4 * Math.sin(q * 2.2);
      if (l.fl && this.steady) v = 0.8;
      l.k = damp(l.k, l.on ? 1 : 0, l.on ? 10 : 16, dt);
      l.v = v * l.k;
      if (l.mesh)
        for (const m of Array.isArray(l.mesh) ? l.mesh : [l.mesh]) {
          const mm = m.material as any;
          const b = mm.userData.b ?? (mm.userData.b = mm.color.clone());
          mm.color.copy(b).multiplyScalar(0.03 + 0.97 * l.v);
        }
      if (l.halo) {
        l.halo.material.opacity = l.v * (l.halo.userData.o ?? 1);
      }
      if (l.cone) (l.cone.material as any).uniforms.uI.value = l.v * l.cone.userData.i;
      if (l.decal) (l.decal.material as any).opacity = l.v * l.decal.userData.o;
    }
    const sc = w.lights
      .filter((l) => l.v > 0.01 && !l.noPool)
      .map((l) => ({ l, s: (Math.min(l.p.distanceTo(foc), l.p.distanceTo(cam) + 2) - l.r * 0.5) / (l.pri ?? 1) }))
      .sort((a, b) => a.s - b.s)
      .slice(0, this.pts.length)
      .map((x) => x.l);
    if (this.face.i > 0) {
      sc.unshift(this.face);
      sc.length = Math.min(sc.length, this.pts.length);
    }
    for (let i = 0; i < this.pts.length; i++) {
      const o = this.own[i];
      if (o && !sc.includes(o)) {
        this.pts[i].intensity = damp(this.pts[i].intensity, 0, 14, dt);
        if (this.pts[i].intensity < 0.02) this.own[i] = null;
      }
    }
    for (const l of sc)
      if (!this.own.includes(l)) {
        const i = this.own.indexOf(null);
        if (i >= 0) {
          this.own[i] = l;
          this.pts[i].intensity = 0;
        }
      }
    this.own.forEach((l, i) => {
      const p = this.pts[i];
      if (!l) {
        p.intensity = 0;
        return;
      }
      p.position.copy(l.p);
      p.color.copy(l.c);
      p.distance = l.r;
      if (sc.includes(l)) p.intensity = damp(p.intensity, l.i * l.v, 12, dt);
    });
    this.torch.intensity = damp(this.torch.intensity, this.torchOn, 18, dt);
    this.torch.shadow.autoUpdate = this.torch.intensity > 0.5;
  }
}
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

// The tools of the title film: places that are shown one at a time, tracks through time, and a true mirror for still water.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { World, Env, LightDef, applyEnv } from '../../core/world';
import { Sky } from '../../gfx/sky';
import { clamp, lerp } from '../../core/util';

/** One place in the film, with its own air, its own lamps and its own things. Only one is there at a time. */
export interface Place {
  n: string;
  g: THREE.Group;
  env: Env;
  lights: LightDef[];
  key: World['key'];
  ups: World['ups'];
  obj: Record<string, any>;
  tex: THREE.Texture | null;
  sky: Sky | null;
  mirror: Mirror | null;
}

/** Values over time: [seconds, a, b, c, ...] in rows, joined by a smooth curve that never stops at a key unless two keys are the same. */
export class Track {
  constructor(public k: number[][]) {}
  at(t: number, out: number[] = []): number[] {
    const k = this.k,
      n = k.length;
    if (n === 1 || t <= k[0][0]) return copy(k[0], out);
    if (t >= k[n - 1][0]) return copy(k[n - 1], out);
    let i = 0;
    while (i < n - 2 && t > k[i + 1][0]) i++;
    const p1 = k[i],
      p2 = k[i + 1],
      p0 = k[i - 1],
      p3 = k[i + 2],
      d = p2[0] - p1[0] || 1e-6,
      u = (t - p1[0]) / d,
      u2 = u * u,
      u3 = u2 * u;
    for (let c = 1; c < p1.length; c++) {
      const s = (p2[c] - p1[c]) / d,
        m1 = p0 ? slope(p0, p1, p2, c) : s,
        m2 = p3 ? slope(p1, p2, p3, c) : s;
      out[c - 1] = (2 * u3 - 3 * u2 + 1) * p1[c] + (u3 - 2 * u2 + u) * d * m1 + (-2 * u3 + 3 * u2) * p2[c] + (u3 - u2) * d * m2;
    }
    out.length = p1.length - 1;
    return out;
  }
  get end() {
    return this.k[this.k.length - 1][0];
  }
}
const copy = (a: number[], out: number[]) => {
  for (let i = 1; i < a.length; i++) out[i - 1] = a[i];
  out.length = a.length - 1;
  return out;
};
/** the slope at b: of the two sides, the nearer in time counts more */
const slope = (a: number[], b: number[], c: number[], i: number) => {
  const d0 = b[0] - a[0] || 1e-6,
    d1 = c[0] - b[0] || 1e-6;
  return (((b[i] - a[i]) / d0) * d1 + ((c[i] - b[i]) / d1) * d0) / (d0 + d1);
};

/** What still water shows: the place once more, from below, drawn just before the picture itself. */
export class Mirror {
  rt: THREE.WebGLRenderTarget;
  cam = new THREE.PerspectiveCamera();
  /** world to picture */
  M = { value: new THREE.Matrix4() };
  T: { value: THREE.Texture };
  /** half the height of the picture in radians, and its shape: what a slope of the water has to be multiplied by */
  F = { value: new THREE.Vector2(1, 1) };
  /** things the water does not show: itself, mostly */
  not: THREE.Object3D[] = [];
  on = true;
  constructor(
    public y: number,
    public k = 0.5,
  ) {
    this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
    this.T = { value: this.rt.texture };
  }
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const W = Math.max(8, Math.round(E.post.w * this.k)),
      H = Math.max(8, Math.round(E.post.h * this.k)),
      c = this.cam,
      y = this.y;
    if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    if (cam.position.y <= y + 0.002) return;
    const p = cam.position,
      d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).add(p);
    c.position.set(p.x, 2 * y - p.y, p.z);
    c.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    c.up.y *= -1;
    c.lookAt(d.x, 2 * y - d.y, d.z);
    c.near = cam.near;
    c.far = cam.far;
    c.updateMatrixWorld();
    c.projectionMatrix.copy(cam.projectionMatrix);
    c.projectionMatrix.elements[8] *= -1;
    this.M.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const th = 1 / cam.projectionMatrix.elements[5];
    this.F.value.set(1 / (2 * th * cam.aspect), 1 / (2 * th));
    /* nothing from under the water: the near plane of this camera is the water itself */
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - 0.01)).applyMatrix4(c.matrixWorldInverse),
      v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant),
      P = c.projectionMatrix.elements,
      q = new THREE.Vector4((Math.sign(v.x) + P[8]) / P[0], (Math.sign(v.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    v.multiplyScalar(2 / v.dot(q));
    P[2] = v.x;
    P[6] = v.y;
    P[10] = v.z + 1;
    P[14] = v.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const was = r.getRenderTarget(),
      sh = r.shadowMap.autoUpdate,
      vis = this.not.map((o) => o.visible);
    for (const o of this.not) o.visible = false;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, c);
    r.setRenderTarget(was);
    r.shadowMap.autoUpdate = sh;
    this.not.forEach((o, i) => (o.visible = vis[i]));
  }
}

/** All the places of the film in one level, and the way from one to the next. */
export class Film {
  w = new World();
  at = new Map<string, Place>();
  now: Place | null = null;
  constructor(name: string) {
    this.w.name = name;
    this.w.env = { fog: { c: '#000', d: 0 }, hemi: { s: '#000', g: '#000', i: 0 }, amb: 'none' };
    this.w.ups.push((dt, t) => {
      for (const u of this.now?.ups || []) u(dt, t);
    });
    let inside = false;
    this.w.scene.onBeforeRender = (r: any, sc: any, cam: any) => {
      const m = this.now?.mirror;
      if (inside || !m?.on) return;
      inside = true;
      m.draw(r, sc, cam);
      inside = false;
    };
    this.w.disposables.push({
      dispose: () => {
        for (const p of this.at.values()) {
          p.sky?.envRT?.dispose();
          p.mirror?.rt.dispose();
        }
      },
    });
  }
  /** build a place with the ordinary kits. `f` gets a level of its own to put things into */
  add(n: string, env: Env, f: (w: World) => void): Place {
    const w = new World();
    w.name = n;
    w.env = env;
    f(w);
    w.build();
    const g = new THREE.Group();
    g.add(...w.scene.children);
    g.visible = false;
    this.w.scene.add(g);
    this.w.disposables.push(...w.disposables);
    const p: Place = { n, g, env, lights: w.lights, key: w.key, ups: w.ups, obj: w.obj, tex: null, sky: null, mirror: w.obj.mirror || null };
    this.at.set(n, p);
    return p;
  }
  /** what the engine can only do once it runs: the skies, and the light that comes from them */
  ready() {
    for (const p of this.at.values()) {
      const e = p.env;
      p.sky = new Sky(E.r);
      p.tex = p.sky.set(e.sky || { top: e.hemi.s, mid: e.hemi.s, low: e.hemi.g });
      if (e.sky) p.g.add(p.sky.mesh);
    }
  }
  /** cut to a place: air, lamps, grade, all at once and without a fade */
  show(n: string) {
    const p = this.at.get(n);
    if (!p) throw new Error('the title film has no place called ' + n);
    if (this.now === p) return p;
    for (const q of this.at.values()) q.g.visible = q === p;
    this.now = p;
    const w = this.w;
    w.env = p.env;
    w.lights = p.lights;
    w.key = p.key;
    applyEnv(w);
    E.pool.apply(w);
    E.grade(p.env.post || {});
    w.scene.environment = p.tex;
    w.scene.environmentIntensity = p.env.env ?? 0.5;
    w.scene.background = p.env.bg !== undefined ? new THREE.Color(p.env.bg) : null;
    return p;
  }
  /** lamps are as bright as they are meant to be, this very moment */
  settle() {
    E.pool.update(this.w, E.cam.position, E.aim, 3, E.t);
  }
  /** draw every place once, very small and unseen, so that no cut has to wait for a shader or a picture */
  warm() {
    const was = this.now,
      rt = new THREE.WebGLRenderTarget(32, 18, { type: THREE.HalfFloatType });
    for (const n of this.at.keys()) {
      const p = this.show(n),
        c = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 600),
        l = p.obj.look || [0, 2, 8, 0, 1, 0];
      c.position.set(l[0], l[1], l[2]);
      c.lookAt(l[3], l[4], l[5]);
      c.updateMatrixWorld();
      E.pool.update(this.w, c.position, c.position, 3, E.t);
      p.g.traverse((o) => {
        if (o.frustumCulled) {
          o.userData.fc = 1;
          o.frustumCulled = false;
        }
      });
      E.r.setRenderTarget(rt);
      E.r.render(this.w.scene, c);
      E.r.setRenderTarget(null);
      p.g.traverse((o) => {
        if (o.userData.fc) o.frustumCulled = true;
      });
    }
    rt.dispose();
    if (was) this.show(was.n);
  }
}

/** a light that was off is on: how far along, with the short overshoot of a filament that has just caught */
export const caught = (t: number, d = 0.22) => (t <= 0 ? 0 : t >= d * 3 ? 1 : clamp(t / d) * (1 + 0.35 * Math.sin(clamp(t / d / 3) * Math.PI)));
export const mix3 = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

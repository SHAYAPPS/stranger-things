// The lamps of a level, the sun, the sky's own light and the flashlight.
import * as THREE from 'three';
import type { Beam, LightDef, World } from '../core/world';
import { E } from '../core/engine';
import { clamp, damp } from '../core/util';
import { Contact } from './contact';
import { Bounce } from './bounce';
import { Breath } from './breath';
import { Shafts, windows } from './windows';
import { mirror } from './mirror';
import { U } from './materials';
const tmp = { c: new THREE.Color(), d: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), f: new THREE.Vector3() };
/** Fixed-size pool of real lights handed to whichever fixtures matter most this frame, so shaders never recompile. */
export class LightPool {
  pts: THREE.PointLight[] = [];
  own: (LightDef | null)[] = [];
  sun = new THREE.DirectionalLight(0xffffff, 0);
  hemi = new THREE.HemisphereLight(0xffffff, 0, 0);
  torch = new THREE.SpotLight(0xffffff, 0, 26, 0.42, 0.65, 1.6);
  key = new THREE.SpotLight(0xffffff, 0, 14, 1.2, 0.8, 1.6);
  /** headlights (`w.beams`): always here, mostly dark. A lamp that comes or goes would have every shader in the level made again */
  beam = new THREE.SpotLight('#ffe2b0', 0, 48, 0.55, 0.7, 1.4);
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
  /** soft dark patches under everything that stands */ feet = new Contact();
  /** what the walls make of the lamps */ walls = new Bounce();
  /** what people breathe out in the cold */ breath = new Breath();
  /** what falls in through the windows */ shafts = new Shafts();
  /** the lamp that throws the shadow now, and how far it has been handed over */
  private by: LightDef | null = null;
  private byV = 0;
  private tick = 0;
  private hid = 0;
  /** what stands in the light of that lamp, when it hangs over a street: people, cars, posts, boxes. Not the ground and not the houses */
  private cast = new THREE.Group();
  private castDue = 0;
  private hooked = false;
  constructor(n: number, sh: number) {
    mirror.may = n >= 6;
    for (let i = 0; i < n; i++) {
      const p = new THREE.PointLight(0xffffff, 0, 10, 1.8);
      this.pts.push(p);
      this.own.push(null);
      this.g.add(p);
    }
    this.sun.castShadow = true;
    this.sun.shadow.radius = 2.2;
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
    this.key.shadow.radius = 2.4;
    /* its shadow is only wanted near the lamp. Without this every house down the street would be drawn into it */
    const ks = this.key.shadow as any,
      was = ks.updateMatrices;
    ks.updateMatrices = (l: THREE.SpotLight) => {
      const r = l.distance;
      if (this.by) l.distance = Math.min(r, 8);
      was.call(ks, l);
      l.distance = r;
    };
    this.g.add(this.beam, this.beam.target, this.sun, this.sun.target, this.hemi, this.feet.g, this.breath.mesh, this.shafts.mesh);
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
    const panes = windows(w);
    this.shafts.apply(w, panes);
    this.walls.apply(w, panes);
    this.hemi.intensity = e.hemi.i * this.walls.even;
    if (e.sun) {
      this.sun.color.set(e.sun.c);
      this.sun.intensity = e.sun.i;
    } else this.sun.intensity = 0;
    this.sun.shadow.autoUpdate = !!e.sun;
    U.uAmb.value
      .copy(this.hemi.color)
      .multiplyScalar(0.55 * e.hemi.i)
      .add(tmp.c.copy(this.hemi.groundColor).multiplyScalar(0.35 * e.hemi.i));
    U.uSunC.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);
    U.uGust.value = U.uRain.value = 0;
    this.own.fill(null);
    this.by = null;
    this.byV = 0;
    this.hook();
    this.feet.apply(w, this.pts.length <= 4);
    this.breath.apply(w);
    mirror.apply(w);
    if (w.key) {
      this.key.color.set(w.key.c as any);
      this.key.intensity = w.key.i;
      this.key.position.copy(w.key.p);
      this.key.target.position.copy(w.key.t);
      this.key.angle = w.key.ang;
      this.key.distance = w.key.r;
      this.key.penumbra = 0.8;
      this.key.decay = 1.6;
    } else this.key.intensity = 0;
    this.key.shadow.autoUpdate = !!w.key;
  }
  /**
   * One lamp at a time throws real shadows: the nearest one that hangs over you. When another comes nearer, the shadow fades out,
   * moves over and fades in. Levels with a `w.key` of their own keep it. At low quality there is none, and the patches do the work.
   */
  private roam(w: World, foc: THREE.Vector3, dt: number) {
    if (w.key || this.pts.length <= 4) return;
    const y = E.player && E.player.mode !== 'none' && !E.cine ? E.player.pos.y : w.phys.ground(foc.x, foc.z, foc.y);
    let to: LightDef | null = null,
      m = 1e9;
    /* a lamp behind a wall lights somebody else */
    const seen = (l: LightDef) => {
      const o = tmp.x.set(foc.x, y + 1.5, foc.z),
        D = tmp.y.subVectors(l.p, o),
        n = D.length();
      return n < 0.6 || w.phys.ray(o, D.divideScalar(n), n - 0.35) > n - 0.4;
    };
    this.hid = this.by && !seen(this.by) ? this.hid + dt : 0;
    for (const l of w.lights) {
      if (l.v < 0.3 || l.noPool || l.key === false || l.p.y - y < 1.9 || l.p.y - y > l.r * 0.8) continue;
      if (!l.key && !l.mesh && !l.halo && !l.moths) continue;
      const d = Math.hypot(l.p.x - foc.x, l.p.z - foc.z) - (l === this.by ? 1.6 : 0);
      if (d < l.r * 0.62 && d < m && (l === this.by ? this.hid < 0.8 : seen(l))) {
        m = d;
        to = l;
      }
    }
    if (to !== this.by) {
      this.byV = this.by ? Math.max(0, this.byV - dt * 3.2) : 0;
      if (this.byV <= 0) {
        this.by = to;
        if (to) {
          const k = this.key;
          k.color.copy(to.c);
          k.position.copy(to.p);
          k.position.y -= 0.12;
          k.target.position.set(to.p.x, y, to.p.z + 0.001);
          k.target.updateMatrixWorld();
          k.distance = to.r;
          k.angle = 1.17;
          k.penumbra = 0.75;
          k.decay = 1.8;
          k.shadow.needsUpdate = true;
          this.castDue = 0;
        }
      }
    } else if (to) this.byV = Math.min(1, this.byV + dt * 3.2);
    const l = this.by;
    this.key.intensity = l ? l.i * l.v * this.byV * (1 - this.spill(w)) : 0;
    /* thirty shadows a second are plenty */
    if (l && ++this.tick % 2 === 0) this.key.shadow.needsUpdate = true;
    if (l && this.tick > this.castDue) {
      this.castDue = this.tick + 60;
      if (w.env.interior) this.cast.children = [];
      else this.short(w, l, w.zoneAt(l.p)?.interior ? 12 : 4);
    }
  }
  /** a street has a hundred things in it that would all be drawn once more. A shadow under a lamp needs ten of them */
  private short(w: World, l: LightDef, walls: number) {
    const big =
        /^(asphalt|concrete|leaves|grass|dirt|pebbles|sand|silt|line|brick|siding|shingle|stone|carpet|ceiling|plaster|damp|parquet|lino|tile|floral|stripes|panel|lens|wpaint|sign|bark|birch|leaf|curtain|shopglass|glassdark)/,
      c: THREE.Object3D[] = [],
      s = new THREE.Sphere(),
      who = new Set(w.actors.map((a) => a.root as THREE.Object3D));
    const go = (o: THREE.Object3D) => {
      if (!o.visible) return;
      if (who.has(o)) {
        if (o.position.distanceTo(l.p) < 11) c.push(o);
        return;
      }
      const m = o as THREE.Mesh;
      if (m.isMesh && m.castShadow && !(m as any).isInstancedMesh) {
        const g = m.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        s.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
        if (s.center.distanceTo(l.p) < s.radius + 7.5 && (s.radius < walls || !big.test((m.material as any)?.name || '')))
          c.push(m.children.length ? Object.assign(Object.create(m), { children: [] }) : m);
      }
      for (const k of o.children) go(k);
    };
    go(w.scene);
    this.cast.children = c;
  }
  private hook() {
    if (this.hooked || !E.r) return;
    this.hooked = true;
    const m = E.r.shadowMap as any,
      draw = m.render;
    m.render = (lights: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) => {
      const k = this.key;
      if (!this.by || !this.cast.children.length || !lights.includes(k)) return draw.call(m, lights, scene, cam);
      draw.call(m, lights.filter((l) => l !== k), scene, cam); // prettier-ignore
      draw.call(m, [k], this.cast, cam);
    };
  }
  private head(w: World, cam: THREE.Vector3) {
    let by: Beam | null = null,
      m = 1e9;
    for (const b of w.beams) {
      const d = b.i > 0 && b.o.visible ? b.o.position.distanceToSquared(cam) : 1e9;
      if (d < m) {
        m = d;
        by = b;
      }
    }
    this.beam.intensity = by ? by.i : 0;
    if (!by) return;
    by.o.updateWorldMatrix(true, false);
    this.beam.position.set(0, 0.95, 2.5).applyMatrix4(by.o.matrixWorld);
    this.beam.target.position.set(0, 0.1, 16).applyMatrix4(by.o.matrixWorld);
  }
  /** how much of the lamp that throws the shadow still arrives behind things */
  private spill(w: World) {
    return w.env.sky ? 0.2 : 0.42;
  }
  update(w: World, cam: THREE.Vector3, foc: THREE.Vector3, dt: number, t: number) {
    const e = w.env;
    if (e.sun) {
      /* the square of ground that gets sun shadows lies in front of the camera, not all round it, and moves in whole dots of the shadow
         picture as the sun sees them, so that edges stand still while you walk */
      const d = tmp.d.fromArray(e.sun.dir).normalize(),
        x = tmp.x.set(0, 1, 0).cross(d).normalize(),
        y = tmp.y.copy(d).cross(x),
        s = 52 / this.sun.shadow.mapSize.x,
        q = tmp.f.subVectors(foc, cam);
      q.y = 0;
      q.multiplyScalar(17 / Math.max(q.length(), 0.01)).add(cam);
      q.y = foc.y;
      const u = q.dot(x),
        v = q.dot(y);
      q.addScaledVector(x, Math.round(u / s) * s - u).addScaledVector(y, Math.round(v / s) * s - v);
      this.sun.target.position.copy(q);
      this.sun.position.copy(q).addScaledVector(d, 55);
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
    this.walls.update(t);
    this.hemi.intensity = damp(this.hemi.intensity, e.hemi.i * this.walls.even, 5, dt);
    this.roam(w, foc, dt);
    this.feet.update(w, cam);
    this.breath.update(w, cam, dt);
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
    /* and for whatever floats in the air */
    let n = 0;
    for (let i = 0; i < this.pts.length && n < 4; i++) {
      const p = this.pts[i];
      if (!this.own[i] || this.own[i] === this.face || p.intensity < 0.01) continue;
      U.uLP.value[n].set(p.position.x, p.position.y, p.position.z, p.distance);
      U.uLC.value[n++].copy(p.color).multiplyScalar(p.intensity);
    }
    for (; n < 4; n++) U.uLC.value[n].setScalar(0);
    this.head(w, cam);
    this.torch.intensity = damp(this.torch.intensity, this.torchOn, 18, dt);
    this.torch.shadow.autoUpdate = this.torch.intensity > 0.5;
  }
}

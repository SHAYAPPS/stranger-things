// What stands upside down in a puddle and in the lake. One small extra picture (half size, at most `MAX` things, no new shadows, every other frame), only
// at high quality and only in levels that are wet or have a lake. `pick` chooses the things: what is large, near and cheap, never the ground itself.
import * as THREE from 'three';
import type { World } from '../core/world';
import { U } from './materials';
import { E } from '../core/engine';
const MAX = 48,
  /** nothing with more triangles than this: trim and railings are not missed down there. Lit windows always are */ HEAVY = 6000,
  /** things on this layer are seen in the mirror */ LAYER = 5;
const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
  p = new THREE.Vector3(),
  d = new THREE.Vector3(),
  up = new THREE.Vector3(),
  n = new THREE.Vector3(),
  s = new THREE.Sphere();
class Mirror {
  /** may there be one at all? The engine says so by quality */
  may = false;
  /** how high the lake stands, if there is one. A street has its water at the feet of whoever is looked at */
  y: number | null = null;
  private w: World | null = null;
  private rt: THREE.WebGLRenderTarget | null = null;
  private cam = new THREE.PerspectiveCamera();
  private all: { o: THREE.Object3D; r: number; p: THREE.Vector3; still: boolean }[] = [];
  private due = 0;
  private scan = 0;
  private yE = 0;
  /** frames since the last picture, and from where it was taken */
  private old = 9;
  private at = new THREE.Vector3();
  private dir = new THREE.Vector3();
  private of: THREE.Camera | null = null;
  constructor() {
    this.cam.layers.set(LAYER);
    this.cam.matrixAutoUpdate = false;
    this.cam.matrixWorldAutoUpdate = false;
  }
  /** once for every level */
  apply(w: World) {
    this.w = w;
    this.y = null;
    let fit = false;
    w.scene.traverse((o) => {
      if (!o.userData.lake) return;
      this.y = o.position.y;
      fit = !!o.userData.fit;
    });
    /* stones and sand are dark a hand's breadth above the water */
    U.uTide.value.set(this.y ?? 0, fit ? 0.24 : 0);
    this.due = this.scan = 0;
    this.old = 9;
    for (const a of this.all) a.o.layers.disable(LAYER);
    this.all = [];
    U.uMk.value = 0;
  }
  get wanted() {
    const e = this.w?.env;
    return this.may && !!e && !e.deep && (this.y !== null || (e.wet ?? 0) > 0.22);
  }
  /** is it the lake that is looked at, or the street? One picture can only have one water. Far off, the sky in the water is enough */
  private lake(w: World, cam: THREE.PerspectiveCamera) {
    if (this.y === null) return false;
    cam.getWorldPosition(p);
    cam.getWorldDirection(d);
    const a = Math.atan2(d.x, d.z),
      h = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect),
      wet = (w.env.wet ?? 0) > 0.22;
    for (const q of [0, -0.45, 0.45, -0.9, 0.9])
      for (const k of wet ? [3, 8, 15, 24] : [4, 9, 16, 26, 40, 60])
        if (w.phys.height(p.x + Math.sin(a + q * h) * k, p.z + Math.cos(a + q * h) * k) < this.y - 0.15) return true;
    return false;
  }
  private look(w: World) {
    for (const a of this.all) a.o.layers.disable(LAYER);
    this.all = [];
    const skip = /^(leaf|grass|leaves|dirt|pebbles|sand|silt|asphalt|concrete|shingle|line)/;
    const go = (o: THREE.Object3D) => {
      if (!o.visible || o.userData.noMirror) return;
      const m = o as THREE.Mesh;
      if ((m.isMesh || (o as any).isSprite) && m.renderOrder !== 2) {
        const name = ((Array.isArray(m.material) ? m.material[0] : m.material) as any)?.name || '';
        if (m.renderOrder === -10) this.all.push({ o, r: 1e9, p: new THREE.Vector3(), still: false });
        else if (!skip.test(name) && !(m as any).isInstancedMesh && !(m.geometry as any)?.isInstancedBufferGeometry) {
          if ((o as any).isSprite) s.set(o.getWorldPosition(new THREE.Vector3()), o.scale.x * 0.5);
          else {
            const g = m.geometry;
            if (!g.boundingSphere) g.computeBoundingSphere();
            s.copy(g.boundingSphere!).applyMatrix4(o.matrixWorld);
          }
          const g = m.geometry,
            tris = Math.min(g?.index?.count ?? g?.attributes.position?.count ?? 0, g?.drawRange.count ?? 0) / 3;
          if (s.radius > 0.12 && Number.isFinite(s.radius) && (tris < HEAVY || name.startsWith('panels')))
            this.all.push({ o, r: s.radius, p: s.center.clone(), still: !(m as any).isSkinnedMesh });
        } else if (o.userData.mirror) this.all.push({ o, r: 1e8, p: new THREE.Vector3(), still: false });
      }
      for (const c of o.children) go(c);
    };
    go(w.scene);
    w.scene.traverse((o) => (o as any).isLight && o.layers.enable(LAYER));
  }
  private pick(cam: THREE.Camera) {
    cam.getWorldPosition(p);
    for (const a of this.all) {
      a.o.layers.disable(LAYER);
      if (!a.still && a.r < 1e8) a.o.getWorldPosition(a.p);
    }
    this.all
      .map((a) => ({ a, k: a.r > 1e7 ? 1e9 : a.r / (4 + Math.max(0, a.p.distanceTo(p) - a.r)) }))
      .filter((q) => q.k > 0.02)
      .sort((x, y) => y.k - x.k)
      .slice(0, MAX)
      .forEach((q) => q.a.o.layers.enable(LAYER));
  }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, W: number, H: number) {
    const w = this.w;
    if (!w || scene !== w.scene || !this.wanted) {
      U.uMk.value = 0;
      return;
    }
    const lake = this.lake(w, cam);
    if (!lake && (w.env.wet ?? 0) <= 0.22) {
      U.uMk.value = 0;
      return;
    }
    /* in turn with the shadow of the lamp. A picture that is one frame old still lies in the right place, because it brings its own matrix */
    cam.getWorldPosition(p);
    cam.getWorldDirection(d);
    const calm = this.of === cam && this.at.distanceToSquared(p) < 0.1 && this.dir.dot(d) > 0.997 && this.rt?.width === W >> 1;
    if (calm && (this.old < 1 || (this.old < 2 && E.pool.key.shadow.needsUpdate))) {
      this.old++;
      return;
    }
    this.old = 0;
    this.of = cam;
    this.at.copy(p);
    this.dir.copy(d);
    const now = U.uTime.value;
    if (now < this.due - 5) this.due = this.scan = 0;
    if (now >= this.scan) {
      this.scan = now + 3;
      this.look(w);
      this.due = 0;
    }
    if (now >= this.due) {
      this.due = now + 0.4;
      this.pick(cam);
    }
    if (!this.rt || this.rt.width !== W >> 1 || this.rt.height !== H >> 1) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(Math.max(2, W >> 1), Math.max(2, H >> 1), {
        type: THREE.HalfFloatType,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
      });
    }
    const want = lake
        ? this.y!
        : (E.player && E.player.mode !== 'none' && !E.cine ? E.player.pos.y : w.phys.ground(E.aim.x, E.aim.z, E.aim.y)) + 0.02,
      eye = cam.getWorldPosition(p),
      h = (this.yE = Math.abs(want - this.yE) > 1.5 ? want : this.yE + (want - this.yE) * 0.15);
    if (eye.y < h + 0.05) {
      U.uMk.value = 0;
      return;
    }
    const m = this.cam;
    cam.getWorldDirection(d);
    up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    m.position.set(p.x, 2 * h - p.y, p.z);
    m.up.set(up.x, -up.y, up.z);
    m.lookAt(p.x + d.x, 2 * h - p.y - d.y, p.z + d.z);
    m.updateMatrix();
    m.matrixWorld.copy(m.matrix);
    m.matrixWorldInverse.copy(m.matrixWorld).invert();
    m.near = cam.near;
    m.far = cam.far;
    m.projectionMatrix.copy(cam.projectionMatrix);
    U.uMir.value.copy(bias).multiply(cam.projectionMatrix).multiply(m.matrixWorldInverse);
    /* nothing from below the water may be seen in it: the near side of the picture lies on the water itself */
    n.set(0, 1, 0).transformDirection(m.matrixWorldInverse);
    p.set(0, h, 0).applyMatrix4(m.matrixWorldInverse);
    const e = m.projectionMatrix.elements,
      cx = n.x,
      cy = n.y,
      cz = n.z,
      cw = -n.dot(p),
      k = 2 / (cx * ((Math.sign(cx) + e[8]) / e[0]) + cy * ((Math.sign(cy) + e[9]) / e[5]) - cz + (cw * (1 + e[10])) / e[14]);
    e[2] = cx * k;
    e[6] = cy * k;
    e[10] = cz * k + 1 - 0.003;
    e[14] = cw * k;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const sh = r.shadowMap.autoUpdate,
      auto = scene.matrixWorldAutoUpdate;
    r.shadowMap.autoUpdate = false;
    scene.matrixWorldAutoUpdate = false;
    U.uMk.value = 0;
    U.tMir.value = null;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, m);
    r.shadowMap.autoUpdate = sh;
    scene.matrixWorldAutoUpdate = auto;
    U.tMir.value = this.rt.texture;
    U.uMk.value = 1;
    U.uMy.value = h;
  }
}
/** the one mirror there is. `env.mirror` gives the height of a lake; wet streets need nothing */
export const mirror = new Mirror();

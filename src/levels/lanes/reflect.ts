// A flat thing that really mirrors: an oiled floor, a pane of dark glass. The level is drawn a second time as seen from behind it,
// small, and only in the frames in which somebody can see it. At the lowest quality nothing is drawn and `on` stays 0.
import * as THREE from 'three';
import { E } from '../../core/engine';
export interface MirrorO {
  /** a point of the plane, and which way it looks */
  p: THREE.Vector3;
  n: THREE.Vector3;
  /** size of its picture as a share of the screen (.5) */
  k?: number;
  /** softer copies for blurry reflections */
  mips?: boolean;
  /** what is left out of it: things behind the plane, things nobody would miss */
  hide?: () => THREE.Object3D[];
  /** share of the screen at medium quality (k * .7) */
  kMed?: number;
}
const A3 = new THREE.Vector3(),
  B3 = new THREE.Vector3(),
  C3 = new THREE.Vector3(),
  M4 = new THREE.Matrix4(),
  Q4 = new THREE.Vector4(),
  CL = new THREE.Vector4(),
  PL = new THREE.Plane(),
  SZ = new THREE.Vector2();
let busy = false;
export class Mirror {
  rt: THREE.WebGLRenderTarget | null = null;
  cam = new THREE.PerspectiveCamera();
  /** put these into the material that shows it: the picture, where in it a point of the world is, and whether there is one */
  u = { tMir: { value: null as THREE.Texture | null }, uMir: { value: new THREE.Matrix4() }, uMirOn: { value: 0 } };
  /** the scene may switch it off */
  want = true;
  private last = -1;
  private k: number;
  constructor(private o: MirrorO) {
    const d = E.q.dens;
    this.k = d < 0.5 ? 0 : d < 0.9 ? (o.kMed ?? (o.k ?? 0.5) * 0.7) : (o.k ?? 0.5) * (d > 1.1 ? 1.4 : 1);
    if (this.k > 0) {
      this.rt = new THREE.WebGLRenderTarget(8, 8, {
        type: THREE.HalfFloatType,
        samples: 0,
        generateMipmaps: !!o.mips,
        minFilter: o.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
      });
      this.u.tMir.value = this.rt.texture;
    }
  }
  /** give this to the mesh that shows it: `mesh.onBeforeRender = mirror.draw` */
  draw = (r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) => {
    if (busy || !this.rt) return;
    if (!this.want) {
      this.u.uMirOn.value = 0;
      return;
    }
    if (E.frame === this.last) return;
    this.last = E.frame;
    const { p, n } = this.o,
      c = cam as THREE.PerspectiveCamera,
      v = this.cam;
    A3.setFromMatrixPosition(c.matrixWorld);
    B3.subVectors(p, A3);
    /* seen from behind */
    if (B3.dot(n) > -0.002) {
      this.u.uMirOn.value = 0;
      return;
    }
    v.position.copy(B3.reflect(n).negate().add(p));
    M4.extractRotation(c.matrixWorld);
    C3.set(0, 0, -1).applyMatrix4(M4).add(A3);
    v.up.set(0, 1, 0).applyMatrix4(M4).reflect(n);
    v.lookAt(B3.subVectors(p, C3).reflect(n).negate().add(p));
    v.near = c.near;
    v.far = c.far;
    v.updateMatrixWorld(true);
    v.projectionMatrix.copy(c.projectionMatrix);
    this.u.uMir.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    /* nothing behind the plane may get into the picture: the near plane is laid onto it */
    PL.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(v.matrixWorldInverse);
    CL.set(PL.normal.x, PL.normal.y, PL.normal.z, PL.constant);
    const P = v.projectionMatrix.elements;
    Q4.set((Math.sign(CL.x) + P[8]) / P[0], (Math.sign(CL.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    CL.multiplyScalar(2 / CL.dot(Q4));
    P[2] = CL.x;
    P[6] = CL.y;
    P[10] = CL.z + 1 - 0.002;
    P[14] = CL.w;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    r.getDrawingBufferSize(SZ);
    const W = Math.max(64, Math.round(E.post.w * this.k)),
      H = Math.max(36, Math.round(E.post.h * this.k));
    if (this.rt.width !== W || this.rt.height !== H) this.rt.setSize(W, H);
    const off = (this.o.hide?.() || []).filter((q) => q.visible),
      to = r.getRenderTarget(),
      sh = r.shadowMap.autoUpdate,
      ac = r.autoClear;
    for (const q of off) q.visible = false;
    busy = true;
    r.shadowMap.autoUpdate = false;
    r.autoClear = true;
    r.setRenderTarget(this.rt);
    r.state.buffers.depth.setMask(true);
    r.render(scene, v);
    r.setRenderTarget(to);
    r.autoClear = ac;
    r.shadowMap.autoUpdate = sh;
    busy = false;
    for (const q of off) q.visible = true;
    this.u.uMirOn.value = 1;
  };
  dispose() {
    this.rt?.dispose();
  }
}
/** true while a mirror is being drawn: for shaders and meshes that must not draw themselves into their own picture */
export const mirroring = () => busy;

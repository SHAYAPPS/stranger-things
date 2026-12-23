// Getting a picture ready before anybody sees it. Behind the black, shaders, pictures and shapes go to the graphics chip a little per frame, so that the
// music plays on and the first step into a new place is as smooth as the tenth. The engine does this by itself (`E.prepare`, and whenever the black
// wants to open); a scene only says what will be wanted later: `s.soon('truck')`.
import * as THREE from 'three';
import type { Post } from './post';
import type { World } from './world';
/** whatever is on this layer gets drawn once, seen from high above. The lamps are always on it: a shader counts its lamps */
export const ONCE = 30,
  /** seen by the sun only: `specks` */ SPECK = 29;
/** milliseconds of work in one frame */
const SLICE = 10,
  /** seconds to wait for the driver at most; what is not done then gets done when it is needed */ LONG = 9;
type Part = 'look' | 'shaders' | 'driver' | 'pictures' | 'shapes';
/** every picture a material looks at */
function images(m: any, add: (t: THREE.Texture) => void) {
  const one = (v: any) => {
    /* pictures that the chip has painted itself are there already, and a drawing that is not finished has nothing to show */
    if (v?.isTexture && !v.isRenderTargetTexture && v.version > 0 && v.image && v.image.complete !== false) add(v);
  };
  for (const k in m) one(m[k]);
  for (const k in m.uniforms) {
    const v = m.uniforms[k]?.value;
    if (Array.isArray(v)) v.forEach(one);
    else one(v);
  }
}
function specks() {
  const g = new THREE.Group(),
    box = new THREE.BoxGeometry(0.001, 0.001, 0.001),
    n = box.attributes.position.count,
    bone = new THREE.Bone();
  box.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4));
  box.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).fill(0.25), 4));
  /* in this order every one of them is another kind than the one before it, or its shader would be taken for the same */
  for (const side of [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide]) {
    const m = new THREE.MeshBasicMaterial({ side }),
      skin = new THREE.SkinnedMesh(box, m),
      many = new THREE.InstancedMesh(box, m, 1),
      dyed = new THREE.InstancedMesh(box, m, 1);
    skin.bind(new THREE.Skeleton([bone]));
    dyed.setColorAt(0, new THREE.Color());
    g.add(new THREE.Mesh(box, m), skin, many, dyed);
  }
  g.add(new THREE.Mesh(box, new THREE.MeshBasicMaterial()), bone);
  g.traverse((o) => {
    o.castShadow = true;
    o.frustumCulled = false;
    o.layers.set(SPECK);
  });
  return g;
}
export class Warmer {
  /** things to be made before the picture may be seen: bodies, a truck, the neighbours. Each is called once a frame until it says true */
  jobs: (() => boolean | void)[] = [];
  /** what has been drawn already, and with which shape and surface */
  private seen = new WeakMap<THREE.Object3D, [shape: unknown, surface: unknown]>();
  private list: THREE.Object3D[] = [];
  private pics: THREE.Texture[] = [];
  private part: Part = 'look';
  private i = 0;
  private t0 = 0;
  private lens = false;
  private rt: THREE.WebGLRenderTarget | null = null;
  private eye = new THREE.OrthographicCamera(-900, 900, 900, -900, -3000, 3000);
  /** one speck for every kind of thing that throws a shadow: three.js makes another shader for each, when the first of its kind comes along */
  private specks = specks();
  constructor(
    private r: THREE.WebGLRenderer,
    private post: Post,
    private sun: THREE.DirectionalLight,
    private spots: THREE.SpotLight[],
  ) {
    this.eye.rotation.x = -Math.PI / 2;
    this.eye.layers.set(ONCE);
    this.eye.updateMatrixWorld();
  }
  /** a new level: what was wanted in the old one is not wanted any more */
  reset() {
    this.jobs = [];
    this.list = [];
    this.pics = [];
    this.part = 'look';
  }
  /** is there anything that has not been on the chip yet? */
  due(w: World) {
    return this.jobs.length > 0 || this.part !== 'look' || this.fresh(w.scene, true).length > 0;
  }
  private fresh(scene: THREE.Object3D, one = false) {
    const l: THREE.Object3D[] = [];
    scene.traverse((o: any) => {
      if ((one && l.length) || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
      const s = this.seen.get(o);
      if (!s || s[0] !== o.geometry || s[1] !== o.material) l.push(o);
    });
    return l;
  }
  /** one frame's worth of getting ready. True: there is nothing left to do */
  work(w: World, cam: THREE.Camera): boolean {
    const t = performance.now(),
      { r, post } = this,
      spare = () => performance.now() - t < SLICE;
    while (this.jobs.length) {
      const f = this.jobs[0];
      let done: boolean | void = true;
      try {
        done = f();
      } catch (e) {
        console.error(e);
      }
      if (done !== false) this.jobs = this.jobs.filter((x) => x !== f);
      if (!spare()) return false;
    }
    if (this.part === 'look') {
      this.list = this.fresh(w.scene);
      this.i = 0;
      if (!this.list.length) return true;
      this.part = 'shaders';
      w.scene.updateMatrixWorld();
    }
    if (this.part === 'shaders') {
      /* three.js bakes the kind of target into the shader: compiled for the wrong one, everything would be compiled twice */
      const was = r.getRenderTarget();
      r.setRenderTarget(post.rt);
      while (this.i < this.list.length && spare()) {
        const some = this.list.slice(this.i, (this.i += 24));
        r.compile({ traverse: (f: any) => some.forEach(f), traverseVisible: () => 0 } as any, cam, w.scene);
      }
      r.setRenderTarget(was);
      if (this.i < this.list.length) return false;
      if (!this.lens) this.lenses();
      this.part = 'driver';
      this.t0 = t;
      if (!spare()) return false;
    }
    if (this.part === 'driver') {
      if (t - this.t0 < LONG * 1000 && (r.info.programs as any[]).some((p) => !p.isReady())) return false;
      const all = new Set<THREE.Texture>();
      for (const o of this.list as any[]) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) images(m, (x) => all.add(x));
      this.pics = [...all];
      this.part = 'pictures';
    }
    if (this.part === 'pictures') {
      while (this.pics.length && spare()) r.initTexture(this.pics.pop()!);
      if (this.pics.length || !spare()) return false;
      this.part = 'shapes';
    }
    this.once(w);
    for (const o of this.list as any[]) this.seen.set(o, [o.geometry, o.material]);
    this.list = [];
    this.part = 'look';
    /* and once more: something may have come in the meantime */
    return !this.jobs.length;
  }
  /** the passes of the lens and the film have shaders as well */
  private lenses() {
    this.lens = true;
    const { r, post } = this,
      was = r.getRenderTarget(),
      m = post.q.material;
    for (const k of ['mAO', 'mBlur', 'mDown', 'mUp', 'mDof', 'mRay', 'mFin'] as const) {
      if (!post[k]) continue;
      r.setRenderTarget(k === 'mFin' ? null : post.rt);
      post.q.material = post[k];
      r.compile(post.sc, post.cam);
    }
    post.q.material = m;
    r.setRenderTarget(was);
  }
  /** everything new, drawn once into a picture nobody sees: shapes are sent to the chip when they are first drawn, and shadows have shaders of their own */
  private once(w: World) {
    const { r, post, sun } = this,
      was = r.getRenderTarget(),
      hidden = new Set<THREE.Object3D>(),
      c = sun.shadow.camera,
      mask = c.layers.mask,
      box = [c.left, c.right, c.top, c.bottom, c.near, c.far];
    if (this.rt?.samples !== post.msaa) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(16, 16, {
        type: THREE.HalfFloatType,
        samples: post.msaa,
        depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType),
      });
    }
    for (const o of this.list) {
      o.layers.enable(ONCE);
      for (let p: THREE.Object3D | null = o; p; p = p.parent)
        if (!p.visible) {
          p.visible = true;
          hidden.add(p);
        }
    }
    w.scene.add(this.specks);
    [c.left, c.right, c.top, c.bottom, c.near, c.far] = [-900, 900, 900, -900, -3000, 3000];
    c.updateProjectionMatrix();
    c.layers.set(ONCE);
    c.layers.enable(SPECK);
    sun.shadow.needsUpdate = true;
    /* the other two get their shadow pictures now, not when somebody switches the flashlight on */
    for (const l of this.spots) if (!l.shadow.map) l.shadow.needsUpdate = true;
    r.setRenderTarget(this.rt);
    r.clear();
    try {
      r.render(w.scene, this.eye);
    } finally {
      [c.left, c.right, c.top, c.bottom, c.near, c.far] = box;
      c.updateProjectionMatrix();
      c.layers.mask = mask;
      sun.shadow.needsUpdate = true;
      for (const o of this.list) o.layers.disable(ONCE);
      for (const o of hidden) o.visible = false;
      this.specks.removeFromParent();
      r.setRenderTarget(was);
    }
  }
}

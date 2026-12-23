// One small thing under a desk lamp, drawn by the same machine that draws the town, but on a sheet of its own:
//   thumb(key, make)      a small picture of it, drawn once and kept. A hundred things cost what one costs
//   new Hand(size)        the one thing you hold: it turns when you turn it, and it is the only thing that is drawn again
// The world behind is never touched: it stays where it is, with its light, its fog and its weather.
import * as THREE from 'three';
import { E } from '../core/engine';
import { U } from '../gfx/materials';
import { Actor } from '../actors/actor';
import type { Look } from '../actors/character';
import type { Expr } from '../actors/anim';
import { clamp, damp } from '../core/util';
/* its own weather: none */
const still: [{ value: any }, any][] = [
  [U.uFogA, new THREE.Vector4(0, 0.1, 0, 0)],
  [U.uFogCol, new THREE.Color(0, 0, 0)],
  [U.uFogSun, new THREE.Color(0, 0, 0)],
  [U.uSunDir, new THREE.Vector3(0.4, 0.8, 0.3)],
  [U.uDeep, 0],
  [U.uCaus, new THREE.Color(0, 0, 0)],
  [U.uWet, 0],
  [U.uWind, 0],
  [U.uRim, new THREE.Color(0.2, 0.17, 0.13)],
];
interface Bench {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  key: THREE.SpotLight;
  hold: THREE.Group;
  hdr: THREE.WebGLRenderTarget;
  ldr: THREE.WebGLRenderTarget;
  dev: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  flat: THREE.OrthographicCamera;
  env: THREE.WebGLRenderTarget;
}
let bench: Bench | null = null;
/** what shiny things mirror: a dark room, a warm lamp, a window with a little evening left in it */
function room() {
  const s = new THREE.Scene(),
    put = (c: string, i: number, w: number, h: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.background = new THREE.Color('#2e2119').multiplyScalar(0.55);
  put('#ffd08c', 17, 2.4, 2.4, 2.6, 4.6, 1.2);
  put('#ffdcb0', 1.5, 7, 3, -4, 5, -3);
  put('#7f98b8', 1.1, 2.6, 3.4, -5, 1.8, 3);
  put('#a06a3c', 0.7, 14, 14, 0, -4, 0);
  const g = new THREE.PMREMGenerator(E.r),
    t = g.fromScene(s, 0.03);
  g.dispose();
  s.traverse((o: any) => (o.geometry?.dispose(), o.material?.dispose()));
  return t;
}
function open(): Bench {
  if (bench) return bench;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(24, 1, 0.05, 30),
    key = new THREE.SpotLight('#ffdba4', 62, 0, 0.5, 0.55, 2),
    fill = new THREE.DirectionalLight('#8fa6c8', 0.42),
    hold = new THREE.Group();
  key.position.set(1.9, 4.2, 1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 8;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  fill.position.set(-3, 1.4, 2.4);
  scene.add(key, key.target, fill, hold);
  const env = room();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.85;
  const hdr = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
    ldr = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }),
    dev = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: hdr.texture } },
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        /* light that has no body of its own (a glow) becomes one, so that it can lie on paper */
        fragmentShader: `uniform sampler2D t;varying vec2 v;
void main(){vec4 c=texture2D(t,v);c.rgb=max(c.rgb,0.);float a=clamp(max(c.a,min(1.,max(c.r,max(c.g,c.b)))),0.,1.);vec3 x=c.rgb/max(a,.004);
x*=1.08;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));gl_FragColor=vec4(x,a);}`,
        depthTest: false,
        depthWrite: false,
        blending: THREE.NoBlending,
      }),
    );
  dev.frustumCulled = false;
  return (bench = { scene, cam, key, hold, hdr, ldr, dev, flat: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), env });
}
/** give the graphics memory back. The small pictures stay */
export function clearBench() {
  if (!bench) return;
  const b = bench;
  bench = null;
  b.hdr.dispose();
  b.ldr.dispose();
  b.env.dispose();
  b.key.shadow.map?.dispose();
  b.dev.geometry.dispose();
  b.dev.material.dispose();
}
/** draw what lies on the bench, and hand it over as pixels */
async function shoot(px: number): Promise<ImageData> {
  const b = open(),
    R = E.r,
    was = still.map(([u]) => u.value),
    c0 = R.getClearColor(new THREE.Color()),
    a0 = R.getClearAlpha(),
    t0 = R.getRenderTarget(),
    ac = R.autoClear,
    au = R.shadowMap.autoUpdate;
  b.hdr.setSize(px, px);
  b.ldr.setSize(px, px);
  try {
    still.forEach(([u, v]) => (u.value = v));
    R.autoClear = true;
    R.shadowMap.autoUpdate = true;
    R.setClearColor(0, 0);
    R.setRenderTarget(b.hdr);
    R.clear();
    R.render(b.scene, b.cam);
    R.setRenderTarget(b.ldr);
    R.render(b.dev, b.flat);
  } finally {
    still.forEach(([u], i) => (u.value = was[i]));
    R.setRenderTarget(t0);
    R.setClearColor(c0, a0);
    R.autoClear = ac;
    R.shadowMap.autoUpdate = au;
  }
  const buf = new Uint8Array(px * px * 4);
  await R.readRenderTargetPixelsAsync(b.ldr, 0, 0, px, px, buf);
  const d = new ImageData(px, px);
  for (let y = 0; y < px; y++) d.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4);
  return d;
}
/** throw away what `make` has made. Shared materials (from `mat`) stay */
const drop = (o: THREE.Object3D) => {
  o.removeFromParent();
  o.traverse((m: any) => {
    if (!m.geometry || m.geometry.userData.keep) return;
    m.geometry.dispose();
    m.skeleton?.dispose();
  });
};
/** put it in the middle, as big as fits */
function lay(o: THREE.Object3D, k = 1) {
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o),
    mid = box.getCenter(new THREE.Vector3()),
    size = box.getSize(new THREE.Vector3()),
    /* the round it takes when it turns, and its height */
    r = Math.max(Math.hypot(size.x, size.z), size.y * 1.08, 0.001),
    g = new THREE.Group(),
    /* a walking stick lies across: it is half as long again that way */
    long = size.y > 2.6 * Math.hypot(size.x, size.z),
    s = (1.5 * k) / (long ? r * 0.72 : r);
  o.position.sub(mid);
  g.add(o);
  g.scale.setScalar(s);
  for (const m of [o])
    m.traverse((q: any) => {
      if (q.isMesh) q.frustumCulled = false;
    });
  const top = new THREE.Group();
  if (long) top.rotation.z = -0.72;
  top.add(g);
  return { top, g, long, flat: size.y < 0.4 * Math.max(size.x, size.z), size, s };
}
const aim = (pitch: number, dist = 4.15) => {
  const c = open().cam;
  c.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
};
/* one at a time, whoever asks */
let line: Promise<unknown> = Promise.resolve();
const queue = <T>(f: () => Promise<T>): Promise<T> => {
  const p = line.then(f, f);
  line = p.catch(() => 0);
  return p;
};
const thumbs = new Map<string, Promise<HTMLCanvasElement>>();
/** a small picture of a thing as it lies in the box. `make` is called once. `px` in pixels of the canvas */
export function thumb(
  key: string,
  make: () => THREE.Object3D,
  o: { px?: number; pitch?: number; yaw?: number; k?: number } = {},
): Promise<HTMLCanvasElement> {
  const id = key + (o.px ?? 160);
  let p = thumbs.get(id);
  if (!p)
    thumbs.set(
      id,
      (p = queue(async () => {
        const px = o.px ?? 160,
          b = open(),
          t = make(),
          l = lay(t, o.k ?? 1.06);
        l.g.rotation.y = o.yaw ?? -0.5;
        b.hold.clear();
        b.hold.add(l.top);
        aim(l.long ? 0.2 : (o.pitch ?? 0.98));
        let d: ImageData;
        try {
          d = await shoot(px);
        } finally {
          drop(l.top);
        }
        const c = document.createElement('canvas');
        c.width = c.height = px;
        c.getContext('2d')!.putImageData(d, 0, 0);
        return c;
      })),
    );
  p.catch(() => thumbs.delete(id));
  return p;
}
/** somebody's head and shoulders, the way a photo booth sees them. Clear around the edges */
export function bust(id: string, look: Look, expr: Expr = 'neutral', px = 360): Promise<HTMLCanvasElement> {
  const key = 'who ' + id + expr + px;
  let p = thumbs.get(key);
  if (!p)
    thumbs.set(
      key,
      (p = queue(async () => {
        /* a body of its own: the one in the street stays in the street */
        const a = new Actor(id, look),
          b = open(),
          g = new THREE.Group();
        a.expr(expr);
        a.put(0, 0, 0, 0);
        for (let i = 0; i < 24 || (a.an.blink > 0 && i < 60); i++) a.an.update(0.06, a.root);
        a.root.updateMatrixWorld(true);
        const at = a.headPos(new THREE.Vector3()),
          s = 1.764 / (a.B.hh * 2.75);
        a.root.position.sub(at);
        g.add(a.root);
        g.scale.setScalar(s);
        g.rotation.y = 0.3;
        g.position.y = 0.2;
        g.traverse((q) => (q.frustumCulled = false));
        b.hold.clear();
        b.hold.add(g);
        aim(0.05);
        let d: ImageData;
        try {
          d = await shoot(px);
        } finally {
          drop(g);
        }
        const c = document.createElement('canvas');
        c.width = c.height = px;
        c.getContext('2d')!.putImageData(d, 0, 0);
        return c;
      })),
    );
  p.catch(() => thumbs.delete(key));
  return p;
}
/** a thing in your hand. Append `el`, call `step` once a frame, and `turn` it */
export class Hand {
  el = document.createElement('canvas');
  /** it turns by itself, slowly, until somebody takes over */
  idle = true;
  private g: THREE.Group | null = null;
  /** `g` turns; `top` is how it lies */
  private top: THREE.Group;
  private yaw = 0;
  private pitch = 0.42;
  private vy = 0;
  private to = 0;
  private busy = false;
  private stale = true;
  private dead = false;
  private px: number;
  private work = document.createElement('canvas');
  private low = document.createElement('canvas');
  /** first picture is there */
  ready: Promise<void>;
  private ok!: () => void;
  constructor(
    /** width and height on the glass */
    public size: number,
    make: () => THREE.Object3D,
    private o: {
      pitch?: number;
      yaw?: number;
      k?: number;
      look?: (cam: THREE.PerspectiveCamera, g: THREE.Group) => void;
      tick?: (dt: number) => void;
    } = {},
  ) {
    this.px = Math.min(640, Math.round((size * Math.min(2, devicePixelRatio || 1)) / 4) * 4);
    for (const c of [this.el, this.work]) c.width = c.height = this.px;
    this.low.width = this.low.height = 40;
    this.el.style.width = this.el.style.height = size + 'px';
    this.el.className = 'live';
    const l = lay(make(), o.k ?? 1);
    this.g = l.g;
    this.top = l.top;
    this.pitch = o.pitch ?? (l.flat ? 0.86 : l.long ? 0.14 : 0.4);
    this.yaw = this.to = o.yaw ?? -0.6;
    this.ready = new Promise((r) => (this.ok = r));
  }
  /** by a drag or a stick, in radians */
  turn(dy: number, dp = 0) {
    if (Math.abs(dy) + Math.abs(dp) < 1e-5) return;
    this.idle = false;
    this.vy = dy;
    this.yaw += dy;
    this.to = this.yaw;
    this.pitch = clamp(this.pitch + dp, -0.5, 1.45);
    this.stale = true;
  }
  /** a whole turn, for a key */
  spin() {
    this.to = Math.max(this.to, this.yaw) + Math.PI * 2;
    this.idle = false;
    this.vy = 0;
    this.stale = true;
  }
  step(dt: number, calm = false) {
    if (this.dead || !this.g) return;
    if (this.to - this.yaw > 0.002) {
      this.yaw = damp(this.yaw, this.to, 3.2, dt);
      this.stale = true;
    } else if (Math.abs(this.vy) > 0.0004) {
      this.vy *= Math.exp(-4 * dt);
      this.yaw += this.vy;
      this.to = this.yaw;
      this.stale = true;
    } else if (this.idle && !calm) {
      this.yaw += dt * 0.32;
      this.to = this.yaw;
      this.stale = true;
    }
    if (this.o.tick) {
      this.o.tick(dt);
      this.stale = true;
    }
    if (this.stale && !this.busy) void this.draw();
  }
  private async draw() {
    this.busy = true;
    this.stale = false;
    try {
      const d = await queue(async () => {
        if (this.dead) return null;
        const b = open();
        b.hold.clear();
        b.hold.add(this.top);
        this.g!.rotation.y = this.yaw;
        aim(this.pitch);
        this.o.look?.(b.cam, this.g!);
        return shoot(this.px);
      });
      if (!d || this.dead) return;
      const g = this.el.getContext('2d')!,
        w = this.work.getContext('2d')!,
        l = this.low.getContext('2d')!,
        n = this.px;
      w.putImageData(d, 0, 0);
      /* its shadow: the same picture, very small, black, and large again */
      l.clearRect(0, 0, 40, 40);
      l.globalCompositeOperation = 'source-over';
      l.drawImage(this.work, 3, 3, 34, 34);
      l.globalCompositeOperation = 'source-in';
      l.fillStyle = 'rgba(30,14,2,.62)';
      l.fillRect(0, 0, 40, 40);
      g.clearRect(0, 0, n, n);
      g.imageSmoothingQuality = 'high';
      g.drawImage(this.low, -0.045 * n, 0.03 * n, n * 1.02, n * 1.02);
      g.drawImage(this.work, 0, 0);
      this.ok();
    } catch (e) {
      console.warn('it cannot be drawn', e);
      this.dead = true;
      this.ok();
    } finally {
      this.busy = false;
    }
  }
  /** put it down */
  close() {
    if (this.dead && !this.g) return;
    this.dead = true;
    const g = this.g;
    this.g = null;
    if (g) void queue(async () => drop(this.top));
  }
}

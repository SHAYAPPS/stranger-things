// The big screen. `tower` is the real one, with a torn corner, a ladder, a room behind it and somebody living in the timbers. `bigScreen` is the same
// thing seen from the other side of the bay: four draw calls, for any level that has a lake to put it behind.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { FOG_PARS, glow, mat, patch, U } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, damp, lerp, PI, rng, smooth, TAU, V, wrapA } from '../../core/util';
import type { World } from '../../core/world';
import type { Show } from '../cinema/film';
import { backTex, cloth } from './art';
import { SCREEN as S } from './plan';
const timber = () => mat('plank', { rough: 0.95, bump: 0.6 }),
  steel = () => mat(null, { rough: 0.5, metal: 0.6, key: 'disteel' }),
  paintM = () => mat(null, { rough: 0.7, key: 'dipaint' });
/** the edge of the sheet, going round from the lower left corner, for somebody who is watching. In the upper right hand corner a storm got under it in 1979 */
const TEAR: [number, number][] = [
  [1, 0.655],
  [0.985, 0.665],
  [0.972, 0.648],
  [0.955, 0.7],
  [0.94, 0.69],
  [0.925, 0.752],
  [0.9, 0.77],
  [0.893, 0.83],
  [0.872, 0.835],
  [0.86, 0.905],
  [0.845, 0.92],
  [0.838, 1],
];
/** a flat sheet with that corner missing, facing -z, x to the watcher's right. Two triangles a panel would do, but the edge wants a few more */
function sheet() {
  const P: [number, number][] = [[0, 0], [0.5, 0], [1, 0], ...TEAR, [0.5, 1], [0, 1]],
    pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  const c: [number, number] = [0.45, 0.45];
  for (const [u, v] of [c, ...P]) {
    pos.push((0.5 - u) * S.w, v * S.h, 0);
    uv.push(u, v);
  }
  for (let i = 1; i <= P.length; i++) ix.push(0, i, (i % P.length) + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  /* seen from -z the watcher's right is -x: this order faces him */
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** Film is four by three, and this sheet is wider than two of anything. So: black at both sides of a picture, and nothing but light when there is only the lamp */
export function wide(show: Show) {
  const [c, g] = canvas(512, 228),
    tex = canvasTex(c);
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  let v = -1;
  return {
    tex,
    up() {
      if (show.tex.version === v) return;
      v = show.tex.version;
      g.fillStyle = '#000000';
      g.fillRect(0, 0, 512, 228);
      if (show.id === 'white') g.drawImage(show.c, 0, 0, 512, 228);
      else g.drawImage(show.c, 104, 0, 304, 228);
      tex.needsUpdate = true;
    },
  };
}
/** moths in the light in front of a screen: everything with wings for three miles. Origin at its foot, the light on the side of `z` */
function flurry(uK: { value: number }, z: number, n = 220) {
  const P = new Float32Array(n * 3),
    R = new Float32Array(n),
    r = rng(26);
  for (let i = 0; i < n; i++) {
    P[i * 3] = r.s() * S.w * 0.55;
    P[i * 3 + 1] = S.up + r.r(-1, S.h + 1.5);
    P[i * 3 + 2] = z * r.r(0.3, 5);
    R[i] = r();
  }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.BufferAttribute(P, 3));
  q.setAttribute('aR', new THREE.BufferAttribute(R, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uK } as never,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aR;uniform float uTime,uK;varying float vA;void main(){vec3 p=position;float t=uTime*(.5+aR)+aR*60.;
      p+=vec3(sin(t*1.3)+.6*sin(t*2.9+aR*9.),.7*sin(t*1.7+aR*5.),.8*cos(t*1.1));vA=uK*(.35+.65*abs(sin(t*7.)));vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(170./-q.z,1.,5.);}`,
    fragmentShader:
      'varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(1.,.97,.88)*vA*(1.-d*1.6),1.);}',
  });
  const s = new THREE.Points(q, m);
  s.frustumCulled = false;
  return s;
}
export interface Tower {
  /** 0 dark, 1 the lamp is on it. Moves there by itself */
  want: number;
  k: number;
  sheet: THREE.Mesh;
  owl: Owl;
  up(dt: number, t: number): void;
}
/** `y`: the ground under it */
export function tower(w: World, y: number, show: Show | null, g: THREE.Object3D): Tower {
  const b = w.b,
    y0 = y + S.up,
    X = S.w / 2,
    W = '#8a7c66';
  b.push().t(S.x, 0, S.z);
  /* ---- nine posts, and behind each a leg that leans against the wind */
  for (let i = 0; i <= 8; i++) {
    const x = -X + (i / 8) * S.w,
      hi = i === 0 ? y0 + S.h * 0.86 : y0 + S.h + 0.3;
    b.use(timber(), W);
    b.box(x, y - 0.6, 0.24, 0.26, hi - y + 0.6, 0.26, {});
    b.bar(x, y - 0.4, 4.6, x, y0 + S.h * 0.72, 0.34, 0.12, 5);
    b.bar(x, y0 + 0.2, 0.36, x, y0 - 1.6, 2.6, 0.07, 5);
    b.solid(x, y - 0.5, 0.24, 0.3, 4, 0.3, { nocam: true });
    b.solid(x, y - 0.5, 4.3, 0.36, 2, 0.5, { nocam: true });
  }
  b.use(timber(), '#7d705c');
  for (let i = 0; i <= 6; i++) {
    const v = i / 6,
      cut = v > 0.66 ? lerp(0, 0.15, (v - 0.66) / 0.34) : 0;
    b.box((-X + cut * S.w + X) / 2 + 0.0, y0 + v * S.h - 0.07, 0.1, S.w * (1 - cut), 0.14, 0.1);
  }
  /* crosses between the posts, every other field */
  for (let i = 0; i < 8; i += 2)
    for (const s of [0, 1]) {
      const x0 = -X + (i / 8) * S.w,
        x1 = x0 + S.w / 8;
      b.bar(s ? x1 : x0, y0 + 0.3, 0.42, s ? x0 : x1, y0 + S.h * 0.48, 0.42, 0.05, 4);
      b.bar(s ? x1 : x0, y0 + S.h * 0.5, 0.42, s ? x0 : x1, y0 + S.h * (i ? 0.97 : 0.8), 0.42, 0.05, 4);
    }
  /* ---- a skirt of boards under the picture, with a door in it */
  const skirt = (x0: number, x1: number, lo = 0) => {
    const n = Math.max(1, Math.round((x1 - x0) / 0.32)),
      r = rng(Math.round(x0 * 7) + 90);
    for (let i = 0; i < n; i++) {
      const ww = (x1 - x0) / n,
        k = r.r(0.8, 1.1);
      b.use(timber(), new THREE.Color('#6f7a6c').multiplyScalar(k).getStyle());
      b.box(x0 + (i + 0.5) * ww, y - 0.5 + lo, 0.05 + r.r(0, 0.02), ww * 0.95, S.up + 0.5 - lo - r.r(0, 0.05), 0.03);
    }
    b.solid((x0 + x1) / 2, y - 1, 0.05, x1 - x0, S.up, 0.2);
  };
  skirt(-X, 5.2);
  skirt(6.2, X);
  skirt(5.2, 6.2, 2.5);
  b.use(paintM(), '#4c574c');
  b.box(5.7, y, 0.09, 0.96, 2.0, 0.05, { r: 0.01, solid: true });
  b.use(steel(), '#a0a29a');
  b.box(5.36, y + 1.0, 0.045, 0.07, 0.09, 0.07, { r: 0.01 });
  /* ---- white wood round the sheet, black round that */
  b.use(paintM(), '#22241f');
  b.box(0, y0 - 0.3, -0.03, S.w + 0.7, 0.3, 0.12);
  b.box(X + 0.18, y0 - 0.3, -0.03, 0.34, S.h + 0.6, 0.12);
  b.box(-X - 0.18, y0 - 0.3, -0.03, 0.34, S.h * 0.655 + 0.3, 0.12);
  b.box(1.95, y0 + S.h, -0.03, S.w - 3.55, 0.3, 0.12);
  /* what is left of the frame up there */
  b.push()
    .t(-X + 3.55, y0 + S.h + 0.12, 0.02)
    .rz(-0.28);
  b.box(-1.1, -0.1, 0, 2.2, 0.26, 0.1);
  b.pop();
  /* ---- a catwalk behind, a ladder up to it, and a bucket of white that has been standing there since 1979 */
  b.use(timber(), '#84765f');
  for (let i = 0; i < 24; i++) b.box(-X + 0.5 + i * (S.w / 24), y0 - 0.34, 0.95, S.w / 24 - 0.05, 0.05, 0.9);
  b.use(steel(), '#7d7a70');
  b.tube(
    [
      [-X, y0 + 0.7, 1.4],
      [X, y0 + 0.7, 1.4],
    ],
    0.022,
    5,
  );
  for (let i = 0; i <= 8; i++) b.bar(-X + (i / 8) * S.w, y0 - 0.3, 1.4, -X + (i / 8) * S.w, y0 + 0.7, 1.4, 0.02, 5);
  for (const s of [1, -1]) b.bar(8.4 + s * 0.24, y - 0.1, 1.75, 8.4 + s * 0.24, y0 + 0.75, 1.5, 0.028, 6);
  for (let i = 0; i < 15; i++) b.bar(8.4 - 0.24, y + 0.3 + i * 0.29, 1.735 - i * 0.015, 8.4 + 0.24, y + 0.3 + i * 0.29, 1.735 - i * 0.015, 0.014, 5);
  b.use(steel(), '#b8b4a4');
  b.cyl(-X + 1.3, y0 - 0.29, 1.0, 0.13, 0.145, 0.26, 14);
  b.use(paintM(), '#ecebe2');
  b.cyl(-X + 1.3, y0 - 0.04, 1.0, 0.13, 0.13, 0.01, 14);
  /* the other side, for boats */
  b.push()
    .t(0, y0 + S.h * 0.5, 0.52)
    .use(mat(null, { map: backTex(), rough: 1, alphaTest: 0.4, key: 'diback' }), '#ffffff');
  b.pic(0, 0, 0, S.w * 0.92, S.w * 0.92 * 0.293);
  b.pop();
  /* and the back of the sheet itself */
  b.use(timber(), '#5a5144');
  const top = [
    [-X, y0],
    [X, y0],
    [X, y0 + S.h],
    [-X + S.w * 0.162, y0 + S.h],
    [-X + S.w * 0.1, y0 + S.h * 0.77],
    [-X, y0 + S.h * 0.655],
  ];
  const cx = 0,
    cy = y0 + S.h * 0.45;
  top.forEach((p, i) => {
    const q = top[(i + 1) % top.length];
    b.quad([cx, cy, 0.03], [p[0], p[1], 0.03], [q[0], q[1], 0.03], [q[0], q[1], 0.03]);
  });
  w.phys.box(S.x, S.z + 0.1, S.w, 0.3, y0 - 0.3, y0 + S.h);
  b.pop();
  /* ---- the sheet, which can be a lamp */
  const sm = new THREE.MeshStandardMaterial({
    map: cloth(),
    roughness: 0.92,
    metalness: 0,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0,
  });
  const pic = show && wide(show);
  sm.emissiveMap = pic ? pic.tex : white();
  patch(sm, { nodeep: true });
  const m = new THREE.Mesh(sheet(), sm);
  m.position.set(S.x, y0, S.z - 0.02);
  m.receiveShadow = true;
  g.add(m);
  /* ---- the corner that came off, still hanging by its last nails */
  const fg = new THREE.PlaneGeometry(2.3, 3.5, 5, 9),
    fp = fg.attributes.position,
    rest = Float32Array.from(fp.array as Float32Array);
  const fm = new THREE.MeshStandardMaterial({ map: cloth(), roughness: 0.95, side: THREE.DoubleSide });
  patch(fm, { nodeep: true });
  const flap = new THREE.Mesh(fg, fm);
  flap.position.set(S.x - X + 1.0, y0 + S.h * 0.655 - 1.45, S.z - 0.2);
  flap.castShadow = true;
  g.add(flap);
  const owl = new Owl(V(S.x - X + 2.05, y0 + S.h * 0.86 + 0.12, S.z + 0.34), g);
  nest(b, S.x - X + 2.05, y0 + S.h * 0.86, S.z + 0.5);
  const uK = { value: 0 },
    sw = flurry(uK, -1);
  sw.position.set(S.x, y, S.z);
  sw.visible = false;
  g.add(sw);
  const T: Tower = {
    want: 0,
    k: 0,
    sheet: m,
    owl,
    up(dt, t) {
      T.k = damp(T.k, T.want, T.want > T.k ? 3.4 : 6, dt);
      /* a picture is as bright as it is; the bare lamp is as bright as it gets */
      sm.emissiveIntensity = T.k * (show && show.id !== 'white' ? 1.3 : 1.6);
      uK.value = T.k * (show ? 0.15 + show.lum : 1);
      sw.visible = T.k > 0.03;
      if (T.k > 0.01) pic?.up();
      /* the loose piece knocks against the boards when the wind leans on it */
      const wd = U.uWind.value as number;
      for (let i = 0; i < fp.count; i++) {
        const x = rest[i * 3],
          yy = rest[i * 3 + 1],
          d = (1.75 - yy) / 3.5;
        fp.setXYZ(
          i,
          x + 0.1 * d * Math.sin(t * 0.9 + yy),
          yy,
          (0.05 + 0.32 * wd * d * d * (1 + Math.sin(t * 1.7 - yy * 1.3) * 0.8 + Math.sin(t * 4.1 + x * 2) * 0.24)) * -1,
        );
      }
      fp.needsUpdate = true;
      owl.up(dt, t);
    },
  };
  return T;
}
/** sticks, and one of Wally's gloves */
function nest(b: Builder, x: number, y: number, z: number) {
  const r = rng(12);
  b.use(mat('bark', { rough: 1 }), '#5f5142');
  for (let i = 0; i < 54; i++) {
    const a = r() * TAU,
      q = r.r(0.34, 0.56),
      h = r.r(-0.06, 0.24),
      L = r.r(0.22, 0.46);
    b.bar(
      x + Math.cos(a) * q - Math.sin(a) * L,
      y + h,
      z + Math.sin(a) * q + Math.cos(a) * L,
      x + Math.cos(a) * q + Math.sin(a) * L,
      y + h + r.r(-0.07, 0.07),
      z + Math.sin(a) * q - Math.cos(a) * L,
      0.012,
      4,
    );
  }
  b.use(mat(null, { rough: 0.95, key: 'dipaint' }), '#c2882c');
  b.tube(
    [
      [x - 0.4, y + 0.22, z - 0.4],
      [x - 0.46, y + 0.1, z - 0.52],
      [x - 0.44, y - 0.04, z - 0.54],
    ],
    0.035,
    6,
  );
}
/** Somebody large lives behind the torn corner. It turns its head after you, all the way, and if you put a light on it, it looks back */
export class Owl {
  root = new THREE.Group();
  private head = new THREE.Group();
  private wings: THREE.Mesh[] = [];
  private eyes: THREE.MeshBasicMaterial;
  private yaw = PI;
  private fly = -1;
  private blink = 3;
  gone = false;
  /** what it looks at. Give it somebody's position */
  at: (() => THREE.Vector3) | null = null;
  /** 0..1: how much light is in its eyes */
  shine = 0;
  constructor(
    public p: THREE.Vector3,
    g: THREE.Object3D,
  ) {
    const f = mat('fabric', { rough: 1, bump: 0.4 }),
      b = new Builder(),
      h = new Builder();
    /* a barrel of feathers */
    b.use(f, '#6e5f4c');
    b.lathe(
      0,
      0,
      0,
      [
        [0.03, 0],
        [0.13, 0.03],
        [0.175, 0.16],
        [0.17, 0.3],
        [0.13, 0.42],
        [0.08, 0.47],
        [0, 0.48],
      ],
      14,
    );
    b.use(f, '#a8977a');
    for (let i = 0; i < 16; i++) {
      const v = 0.08 + Math.floor(i / 4) * 0.085,
        a = PI + ((i % 4) - 1.5) * 0.34 + (Math.floor(i / 4) % 2) * 0.17;
      b.box(Math.sin(a) * 0.168, v, Math.cos(a) * 0.168, 0.05, 0.035, 0.02, { r: 0.008 });
    }
    b.use(mat(null, { rough: 0.8, key: 'dipaint' }), '#c8a24e');
    for (const s of [1, -1]) b.box(s * 0.06, -0.02, -0.08, 0.05, 0.03, 0.1, { r: 0.01 });
    h.use(f, '#7d6c56');
    h.sphere(0, 0.1, 0, 0.145, 0.135, 0.135, 14, 10);
    for (const s of [1, -1]) {
      h.push()
        .t(s * 0.09, 0.2, 0.0)
        .rz(-s * 0.4);
      h.cyl(0, 0, 0, 0.032, 0.001, 0.09, 6);
      h.pop();
      h.use(f, '#b8a688');
      h.push()
        .t(s * 0.058, 0.105, 0.098)
        .rx(PI / 2)
        .rz(-s * 0.2);
      h.cyl(0, 0, 0, 0.064, 0.056, 0.03, 14);
      h.pop();
      h.use(f, '#7d6c56');
    }
    h.use(mat(null, { rough: 0.4, key: 'dipaint' }), '#2a2622');
    h.push().t(0, 0.075, 0.125).rx(2.2);
    h.cyl(0, 0, 0, 0.018, 0.002, 0.045, 6);
    h.pop();
    b.build(this.root);
    h.build(this.head);
    this.eyes = glow('#ffb63a', 0.5);
    for (const s of [1, -1]) {
      const e = new THREE.Mesh(new THREE.CircleGeometry(0.031, 16), this.eyes),
        q = new THREE.Mesh(new THREE.CircleGeometry(0.014, 12), mat(null, { rough: 0.1, color: '#050505' }));
      e.position.set(s * 0.058, 0.107, 0.132);
      q.position.set(s * 0.058, 0.107, 0.1335);
      this.head.add(e, q);
    }
    this.head.position.y = 0.42;
    this.root.add(this.head);
    for (const s of [1, -1]) {
      const wg = new THREE.PlaneGeometry(0.62, 0.3, 6, 1);
      wg.translate(0.31, 0, 0);
      const P = wg.attributes.position;
      for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) P.setY(i, -0.15 + 0.12 * Math.pow(P.getX(i) / 0.62, 2));
      const q = new THREE.Mesh(wg, mat(null, { rough: 1, color: '#5f5140', side: THREE.DoubleSide, key: 'diwing' }));
      q.scale.x = s;
      q.rotation.x = -PI / 2;
      q.position.set(s * 0.08, 0.33, 0);
      q.visible = false;
      this.wings.push(q);
      this.root.add(q);
    }
    this.root.position.copy(p);
    g.add(this.root);
  }
  /** off it goes, without a sound, over the field and over the road */
  away() {
    if (this.fly < 0) this.fly = 0;
  }
  up(dt: number, t: number) {
    if (this.gone) return;
    const q = this.at?.();
    if (this.fly >= 0) {
      this.fly += dt;
      const f = this.fly,
        k = clamp(f / 9);
      this.wings.forEach((m, i) => {
        m.visible = true;
        m.rotation.y = (i ? 1 : -1) * (0.15 + 0.75 * Math.sin(f * (f < 1.5 ? 9 : 4.4)) * (f % 3 > 2 ? 0.2 : 1));
      });
      this.root.position.set(
        this.p.x + k * k * 34,
        this.p.y - 5.2 * Math.sin(Math.min(1, k * 1.7) * PI * 0.5) * (1 - k) + k * 9,
        this.p.z - 1 - k * 96,
      );
      this.root.rotation.set(0.9 * smooth(0, 0.6, f), PI - 0.3 * k, 0);
      if (k >= 1) ((this.gone = true), (this.root.visible = false));
      return;
    }
    if (q) {
      const d = Math.atan2(q.x - this.root.position.x, q.z - this.root.position.z),
        /* it looks forward along -z, at the cars, and can turn further than anybody likes */
        w_ = clamp(wrapA(d - PI), -2.6, 2.6);
      this.yaw = damp(this.yaw, PI + w_, 1.6, dt);
    }
    this.root.rotation.y = 0;
    this.head.rotation.set(
      q ? clamp(Math.atan2(this.root.position.y - q.y, Math.hypot(q.x - this.root.position.x, q.z - this.root.position.z)), 0, 0.7) : 0,
      this.yaw,
      0.1 * Math.sin(t * 0.3),
    );
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 2.4 + 3 * Math.abs(Math.sin(t * 7));
    this.eyes.color.set('#ffb63a').multiplyScalar(this.blink < 0 ? 0.02 : 0.34 + 3.2 * this.shine);
  }
}
// ---------------------------------------------------------------- from far away
/** white light with a soft edge, for the water */
let _path: THREE.Texture | null = null;
const pathTex = () => {
  if (_path) return _path;
  const [c, g] = canvas(64, 256);
  const q = g.createLinearGradient(0, 0, 0, 256);
  q.addColorStop(0, 'rgba(255,255,255,.9)');
  q.addColorStop(0.3, 'rgba(255,255,255,.42)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const e = g.createLinearGradient(0, 0, 64, 0);
  e.addColorStop(0, 'rgba(0,0,0,0)');
  e.addColorStop(0.3, 'rgba(0,0,0,1)');
  e.addColorStop(0.7, 'rgba(0,0,0,1)');
  e.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = e;
  g.fillRect(0, 0, 64, 256);
  return (_path = canvasTex(c));
};
export interface BigScreen {
  g: THREE.Group;
  /** 0 a grey thing behind the trees, 1 the brightest light in the county. Fades there by itself */
  want: number;
  k: number;
  /** what is on it: pictures from cinema/film.ts. Without one it is only light */
  show: Show | null;
  /** middle of the picture */
  p: THREE.Vector3;
}
/**
 * The screen of the drive-in for other levels: standing on the ground at x, y, z, its picture facing local +z turned by `yaw`.
 * `lake`: height of the water in front of it, and it gets a path of light on that. `lit`: burning from the start. About four draw calls, nothing solid.
 */
export function bigScreen(
  w: World,
  x: number,
  y: number,
  z: number,
  o: { yaw?: number; s?: number; show?: Show; lit?: boolean; lake?: number; path?: number; moths?: boolean } = {},
): BigScreen {
  const s = o.s ?? 1,
    g = new THREE.Group(),
    b = new Builder(),
    X = S.w / 2;
  /* ---- the timbers, in one piece and one color: it is always seen against the light or in the dark */
  b.use(mat(null, { rough: 1, key: 'difar' }), '#15181a');
  for (let i = 0; i <= 8; i++) {
    const q = -X + (i / 8) * S.w;
    b.box(q, 0, -0.3, 0.3, S.up + S.h + 0.2, 0.3);
    b.bar(q, 0, -4.6, q, S.up + S.h * 0.7, -0.4, 0.14, 4);
  }
  b.box(0, S.up - 0.35, -0.1, S.w + 0.8, 0.35, 0.16);
  b.box(0, S.up + S.h, -0.1, S.w + 0.8, 0.3, 0.16);
  for (const q of [1, -1]) b.box(q * (X + 0.2), S.up - 0.3, -0.1, 0.4, S.h + 0.5, 0.16);
  b.box(0, 0, -0.1, S.w, S.up - 0.3, 0.06);
  b.box(0, S.up, -0.16, S.w, S.h, 0.05);
  b.build(g);
  g.position.set(x, y, z);
  g.rotation.y = o.yaw ?? 0;
  g.scale.setScalar(s);
  w.scene.add(g);
  g.updateMatrixWorld(true);
  let pic = o.show ? wide(o.show) : null;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, tF: { value: pic?.tex || white() }, uK: { value: 0 } } as never,
    vertexShader:
      'varying vec3 vWP;varying vec2 vU;void main(){vU=uv;vec4 q=modelMatrix*vec4(position,1.);vWP=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 vWP;varying vec2 vU;uniform sampler2D tF;uniform float uK;${FOG_PARS}
     void main(){vec2 e=abs(vU-.5)*2.;float v=1.-.2*dot(e,e);vec3 c=texture2D(tF,vU).rgb;
      /* the corner that nobody has mended */
      if(vU.x>.838&&vU.y>.655+(1.-vU.x)/.162*.345)discard;
      vec3 d=vec3(.052,.06,.07);gl_FragColor=vec4(mix(fogApply(d,vWP),mix(fogApply(c*2.3*v,vWP),c*1.9*v,.55),uK),1.);}`,
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), m);
  p.position.set(0, S.up + S.h / 2, 0);
  g.add(p);
  /* ---- the light in the air round it */
  const hl = halo('#eaf0ff', S.w * 2.1 * s, 0.34);
  hl.position.copy(g.localToWorld(V(0, S.up + S.h / 2, 0.6)));
  hl.material.opacity = 0;
  w.scene.add(hl);
  /* ---- and on the water */
  let path: THREE.Mesh | null = null;
  if (o.lake !== undefined) {
    const L = o.path ?? 90;
    path = new THREE.Mesh(
      new THREE.PlaneGeometry(S.w * 1.25 * s, L),
      new THREE.MeshBasicMaterial({
        map: pathTex(),
        color: '#dfe8f4',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0,
        fog: false,
      }),
    );
    path.rotation.set(-PI / 2, 0, o.yaw ?? 0, 'YXZ');
    path.rotation.set(-PI / 2, 0, 0);
    const q = new THREE.Group();
    q.rotation.y = o.yaw ?? 0;
    q.position.set(x, o.lake + 0.06, z);
    path.rotation.z = PI;
    path.rotation.x = -PI / 2;
    path.position.set(0, 0, L / 2 + 3);
    path.renderOrder = 3;
    q.add(path);
    w.scene.add(q);
  }
  /* ---- snow in October */
  const sw = o.moths === false ? null : flurry(m.uniforms.uK as never, 1);
  if (sw) g.add(sw);
  const out: BigScreen = { g, want: o.lit ? 1 : 0, k: o.lit ? 1 : 0, show: o.show || null, p: g.localToWorld(V(0, S.up + S.h / 2, 0)) };
  let of = out.show;
  w.ups.push((dt, t) => {
    out.k = damp(out.k, out.want, 2.4, dt);
    m.uniforms.uK.value = out.k;
    if (out.show !== of) {
      pic = (of = out.show) ? wide(of) : null;
      m.uniforms.tF.value = pic?.tex || white();
    }
    if (out.k > 0.01) pic?.up();
    hl.material.opacity = 0.34 * out.k * (out.show ? 0.25 + 1.1 * out.show.lum * out.show.on : 1);
    if (path) (path.material as THREE.MeshBasicMaterial).opacity = 0.5 * out.k * (0.94 + 0.06 * Math.sin(t * 1.3));
    if (sw) sw.visible = out.k > 0.03;
  });
  return out;
}
let _white: THREE.Texture | null = null;
const white = () => {
  if (_white) return _white;
  const [c, g] = canvas(4, 4);
  g.fillStyle = '#fbf6ea';
  g.fillRect(0, 0, 4, 4);
  return (_white = canvasTex(c));
};

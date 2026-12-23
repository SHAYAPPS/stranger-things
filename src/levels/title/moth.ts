// The one moth the title film is about: wings that let the light through, a coat of fur, two feathers for feeling its way.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';

/** outline of a wing in its own square, 0..1 both ways, root at the left */
const FORE = [
  [0.02, 0.5],
  [0.2, 0.3],
  [0.5, 0.17],
  [0.8, 0.1],
  [0.955, 0.13],
  [0.965, 0.2],
  [0.93, 0.33],
  [0.9, 0.46],
  [0.84, 0.6],
  [0.76, 0.7],
  [0.6, 0.735],
  [0.34, 0.68],
  [0.12, 0.6],
];
const HIND = [
  [0.03, 0.34],
  [0.3, 0.2],
  [0.6, 0.18],
  [0.83, 0.26],
  [0.92, 0.42],
  [0.88, 0.6],
  [0.76, 0.75],
  [0.58, 0.85],
  [0.4, 0.88],
  [0.24, 0.76],
  [0.12, 0.55],
];
const N = 512;
const path = (g: CanvasRenderingContext2D, P: number[][], k = 1, cx = 0.45, cy = 0.45, wave = 0) => {
  const q = P.map(([x, y]) => [(cx + (x - cx) * k) * N, (cy + (y - cy) * k) * N]),
    n = q.length;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = q[i],
      b = q[(i + 1) % n],
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!i) g.moveTo((q[n - 1][0] + a[0]) / 2, (q[n - 1][1] + a[1]) / 2);
    g.quadraticCurveTo(a[0] + wave * Math.sin(i * 2.3), a[1] + wave * Math.cos(i * 1.7), m[0], m[1]);
  }
  g.closePath();
};
function wing(P: number[][], fore: boolean) {
  const [c, g] = canvas(N, N),
    r = rng(fore ? 61 : 62);
  path(g, P);
  g.save();
  g.clip();
  const q = g.createRadialGradient(0, N * 0.5, 10, 0, N * 0.5, N);
  q.addColorStop(0, '#b79a72');
  q.addColorStop(0.24, '#d9c7a4');
  q.addColorStop(0.62, '#efe4ca');
  q.addColorStop(0.86, '#cdb48c');
  q.addColorStop(1, '#8a6c4a');
  g.fillStyle = q;
  g.fillRect(0, 0, N, N);
  /* bands that follow the edge, like the rings of a tree */
  const cx = fore ? 0.34 : 0.4,
    cy = fore ? 0.44 : 0.5;
  for (const [k, w, col] of [
    [0.965, 16, 'rgba(92,66,42,.75)'],
    [0.9, 5, 'rgba(246,236,212,.8)'],
    [0.86, 9, 'rgba(120,86,54,.62)'],
    [0.6, 5, 'rgba(120,84,52,.5)'],
    [0.56, 12, 'rgba(150,112,72,.28)'],
    [0.3, 7, 'rgba(110,78,50,.45)'],
  ] as [number, number, string][]) {
    path(g, P, k, cx, cy, 7);
    g.lineWidth = w;
    g.strokeStyle = col;
    g.stroke();
  }
  /* veins */
  g.strokeStyle = 'rgba(96,70,46,.24)';
  g.lineWidth = 2;
  for (const p of P.slice(1)) {
    g.beginPath();
    g.moveTo(P[0][0] * N, P[0][1] * N);
    g.quadraticCurveTo(N * 0.4, N * (0.44 + 0.2 * (p[1] - 0.45)), p[0] * N, p[1] * N);
    g.stroke();
  }
  /* one round spot, pale in the middle: a lamp with a dark street around it */
  const [ex, ey, er] = fore ? [0.6, 0.4, 0.075] : [0.6, 0.5, 0.06];
  for (const [k, col] of [
    [1.55, 'rgba(84,58,36,.35)'],
    [1.2, '#4c3322'],
    [0.92, '#c98f45'],
    [0.66, '#5a3c26'],
    [0.42, '#fff3d6'],
  ] as [number, string][]) {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(ex * N, ey * N, er * k * N, er * k * N * 0.92, 0.2, 0, TAU);
    g.fill();
  }
  /* scales: a fine powder, lying outwards */
  for (let i = 0; i < 5200; i++) {
    const x = r() * N,
      y = r() * N,
      a = Math.atan2(y - N * 0.5, x) + r.r(-0.2, 0.2),
      L = r.r(3, 9);
    g.strokeStyle = r() < 0.5 ? `rgba(70,48,30,${r.r(0.04, 0.16)})` : `rgba(255,248,228,${r.r(0.05, 0.2)})`;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
    g.stroke();
  }
  /* the coat reaches a little way onto the wing */
  for (let i = 0; i < 260; i++) {
    const a = r.r(-0.8, 0.8),
      L = r.r(18, 66) * (fore ? 1 : 1.3);
    g.strokeStyle = `rgba(${r() < 0.5 ? '232,214,180' : '176,142,100'},.5)`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(4, (fore ? 0.5 : 0.42) * N + r.r(-34, 34));
    g.lineTo(4 + Math.cos(a) * L, (fore ? 0.5 : 0.42) * N + Math.sin(a) * L + r.r(-10, 10));
    g.stroke();
  }
  g.restore();
  /* a fringe of hair along the edge */
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length];
    if (a[0] < 0.3 || (fore && a[1] < 0.18 && a[0] < 0.9)) continue;
    for (let k = 0; k < 46; k++) {
      const u = r(),
        x = a[0] + (b[0] - a[0]) * u,
        y = a[1] + (b[1] - a[1]) * u,
        d = Math.atan2(y - cy, x - cx) + r.r(-0.2, 0.2),
        x0 = (cx + (x - cx) * 0.95) * N,
        y0 = (cy + (y - cy) * 0.95) * N;
      g.strokeStyle = k % 3 ? '#c9b48e' : '#6e5236';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + Math.cos(d) * r.r(10, 22), y0 + Math.sin(d) * r.r(10, 22));
      g.stroke();
    }
  }
  const t = canvasTex(c);
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}
function feather() {
  const [c, g] = canvas(128, 256);
  g.strokeStyle = '#a98a5e';
  g.lineCap = 'round';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(64, 256);
  g.lineTo(64, 14);
  g.stroke();
  for (let i = 0; i < 40; i++) {
    const y = 240 - i * 5.6,
      L = 46 * Math.sin((clamp(i / 39) * 0.86 + 0.1) * PI);
    g.lineWidth = 2.6;
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(64, y);
      g.quadraticCurveTo(64 + s * L * 0.6, y - 8, 64 + s * L, y - 20);
      g.stroke();
    }
  }
  const t = canvasTex(c);
  t.generateMipmaps = true;
  return t;
}
function furTex() {
  const [c, g] = canvas(256, 256),
    r = rng(77);
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = r.r(0.55, 1);
    g.fillStyle = `rgba(${255 * v},${244 * v},${222 * v},1)`;
    g.fillRect(r() * 256, r() * 256, 1.7, 1.7);
  }
  const t = canvasTex(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** light that comes through: lamps behind the wing show on this side of it */
function through(m: THREE.MeshStandardMaterial, k: number) {
  const b = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    b(s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{ vec3 bl=vec3(0.);IncidentLight il;
#if NUM_POINT_LIGHTS > 0
 PointLight plT;
 #pragma unroll_loop_start
 for(int i=0;i<NUM_POINT_LIGHTS;i++){plT=pointLights[i];getPointLightInfo(plT,geometryPosition,il);bl+=il.color*saturate(dot(-normal,il.direction)*.85+.15);}
 #pragma unroll_loop_end
#endif
#if NUM_DIR_LIGHTS > 0
 bl+=directionalLights[0].color*saturate(dot(-normal,directionalLights[0].direction)*.85+.15);
#endif
 outgoingLight+=diffuseColor.rgb*diffuseColor.rgb*bl*${k.toFixed(3)}; }
#include <opaque_fragment>`,
    );
  };
  const c = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => c() + 'through' + k;
  return m;
}
let M: Record<string, THREE.MeshStandardMaterial> | null = null;
const mats = () =>
  (M ??= {
    fore: through(
      mat(null, { map: wing(FORE, true), alphaTest: 0.42, side: THREE.DoubleSide, rough: 0.92, vc: false, rim: 1.6, key: 'mothfore' }) as any,
      0.42,
    ),
    hind: through(
      mat(null, { map: wing(HIND, false), alphaTest: 0.42, side: THREE.DoubleSide, rough: 0.92, vc: false, rim: 1.6, key: 'mothhind' }) as any,
      0.42,
    ),
    feel: mat(null, { map: feather(), alphaTest: 0.35, side: THREE.DoubleSide, rough: 0.9, vc: false, rim: 1.2, key: 'mothfeel' }),
    skin: mat(null, { rough: 0.95, rim: 1.4, key: 'mothskin' }),
    fur: mat(null, { map: furTex(), alphaTest: 0.5, rough: 1, rim: 2, key: 'mothfur' }),
    eye: mat(null, { rough: 0.12, env: 1.4, key: 'motheye' }),
  });
/** a wing is one bent sheet, so that it catches light in more than one place */
function sheet(w: number, h: number, y0: number, bend: number) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = 0.5 - p.getY(i);
    p.setXYZ(i, u * w, bend * Math.sin(u * PI * 0.9) * (0.6 + 0.4 * v) - 0.05 * u * u, (y0 - v) * h);
  }
  g.computeVertexNormals();
  return g;
}
function egg(rx: number, ry: number, rz: number, z: number, y: number, su: number, sv: number, tone: (v: number, a: number) => THREE.Color, k = 1) {
  const g = new THREE.SphereGeometry(1, su, sv);
  g.rotateX(PI / 2);
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      yy = p.getY(i),
      zz = p.getZ(i),
      t = tone((zz + 1) / 2, Math.atan2(yy, x));
    p.setXYZ(i, x * rx * k, y + yy * ry * k, z + zz * rz * k);
    c.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

/** Looks along +z. Its wings are about one unit long each: `size` is the length of a forewing in metres. */
export class Hero {
  g = new THREE.Group();
  private in = new THREE.Group();
  private f: THREE.Group[] = [];
  private h: THREE.Group[] = [];
  private feel: THREE.Object3D[] = [];
  private tail = new THREE.Group();
  /** 1 in the air, 0 sitting with its wings spread */
  fly = 1;
  /** beats a second */
  rate = 8.5;
  /** where in the beat it is, 0..1 */
  ph = 0;
  constructor(public size = 0.04) {
    const m = mats(),
      add = (geo: THREE.BufferGeometry, mm: THREE.Material, to: THREE.Object3D) => {
        const q = new THREE.Mesh(geo, mm);
        q.castShadow = true;
        q.receiveShadow = false;
        to.add(q);
        return q;
      };
    const F = sheet(1.12, 1.02, 0.5, 0.05),
      H = sheet(0.82, 0.86, 0.36, 0.04);
    for (const s of [1, -1]) {
      const a = new THREE.Group(),
        b = new THREE.Group();
      a.position.set(s * 0.05, 0.035, 0.1);
      b.position.set(s * 0.045, 0.015, -0.03);
      add(F, m.fore, a);
      add(H, m.hind, b);
      a.scale.x = b.scale.x = s;
      this.f.push(a);
      this.h.push(b);
      this.in.add(a, b);
    }
    const tan = new THREE.Color('#c8ab7c'),
      pale = new THREE.Color('#efe2c4'),
      dark = new THREE.Color('#6b5036'),
      q = new THREE.Color();
    const coat = (v: number) => q.copy(pale).lerp(tan, smooth(0.2, 0.9, v)),
      rings = (v: number) => q.copy(tan).lerp(dark, 0.55 * smooth(0.3, 0.9, 0.5 + 0.5 * Math.sin(v * 34)) + 0.12);
    add(
      egg(0.105, 0.1, 0.19, 0.03, 0.02, 14, 10, (v) => q.copy(coat(v)).multiplyScalar(0.55)),
      m.skin,
      this.in,
    );
    for (let i = 1; i <= 9; i++) {
      const u = i / 9,
        sh = egg(0.105, 0.1, 0.19, 0.03, 0.02, 16, 12, (v) => q.copy(coat(v)).multiplyScalar(0.62 + 0.55 * u), 1 + 0.055 * i);
      const uv = sh.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 1.4 + u * 0.01, uv.getY(k) * 0.8);
      const f = add(sh, m.fur, this.in);
      f.castShadow = i === 5;
      f.position.z = -0.006 * i * u;
    }
    this.tail.position.set(0, 0.005, -0.12);
    add(egg(0.072, 0.068, 0.25, -0.2, 0, 12, 14, rings), m.skin, this.tail);
    for (let i = 1; i <= 4; i++) {
      const sh = egg(0.072, 0.068, 0.25, -0.2, 0, 12, 12, (v) => q.copy(rings(v)).multiplyScalar(0.8 + 0.1 * i), 1 + 0.05 * i),
        uv = sh.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 1.1 + i * 0.013, uv.getY(k));
      add(sh, m.fur, this.tail).castShadow = false;
    }
    this.in.add(this.tail);
    add(
      egg(0.058, 0.055, 0.055, 0.225, 0.025, 12, 9, () => q.copy(tan).multiplyScalar(0.9)),
      m.skin,
      this.in,
    );
    for (const s of [1, -1]) {
      const e = add(new THREE.SphereGeometry(0.03, 10, 8), m.eye, this.in);
      const c = new Float32Array(e.geometry.attributes.position.count * 3).fill(0.025);
      e.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
      e.position.set(s * 0.045, 0.028, 0.245);
      const a = new THREE.PlaneGeometry(0.14, 0.36, 2, 6),
        p = a.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) / 0.36 + 0.5;
        p.setXYZ(i, p.getX(i) * (0.6 + 0.4 * v) + s * 0.1 * v * v, 0.05 * Math.sin(v * PI), v * 0.36);
      }
      a.computeVertexNormals();
      const f = add(a, m.feel, this.in);
      f.position.set(s * 0.028, 0.05, 0.25);
      f.rotation.set(-0.42, s * 0.55, s * -0.35);
      this.feel.push(f);
    }
    this.in.traverse((o) => (o.frustumCulled = false));
    this.g.add(this.in);
    this.g.scale.setScalar(size);
  }
  /** wings for this moment. `t` in seconds */
  beat(t: number) {
    const k = this.fly,
      a = (this.ph + t * this.rate) * TAU,
      /* down is quicker than up */
      w = Math.sin(a + 0.35 * Math.sin(a)),
      up = 0.28 + 1.02 * w,
      rest = 0.06 + 0.05 * Math.sin(t * 1.3);
    for (const [i, s] of [1, -1].entries()) {
      const f = this.f[i],
        h = this.h[i],
        lag = 0.28 + 0.92 * Math.sin(a + 0.35 * Math.sin(a) - 0.55);
      f.rotation.order = h.rotation.order = 'YZX';
      f.rotation.z = s * (up * k + rest * (1 - k));
      h.rotation.z = s * (lag * 0.92 * k + (rest - 0.05) * (1 - k));
      f.rotation.y = s * (-0.2 * k + 0.26 * (1 - k) + 0.16 * k * Math.cos(a));
      h.rotation.y = s * (0.1 * k + 0.24 * (1 - k));
      f.rotation.x = -0.32 * k * Math.cos(a);
    }
    this.tail.rotation.x = 0.16 * k * Math.sin(a - 0.8) + 0.12 * k;
    this.in.position.y = -0.11 * k * Math.sin(a - 0.5);
    for (const [i, f] of this.feel.entries()) f.rotation.x = -0.42 + 0.06 * Math.sin(t * 5.3 + i) + 0.12 * k * Math.sin(a);
  }
  /** put it somewhere, looking along `d`; `nose` lifts its head, `bank` leans it over */
  put(p: THREE.Vector3, d: THREE.Vector3, nose = 0, bank = 0) {
    this.g.position.copy(p);
    this.g.rotation.set(0, 0, 0);
    this.g.rotation.order = 'YXZ';
    if (Math.hypot(d.x, d.z) > 1e-4) this.g.rotation.y = Math.atan2(d.x, d.z);
    this.g.rotation.x = -nose;
    this.g.rotation.z = bank;
  }
}

/** A few of them round one lamp, seen from so far away that they are as large as the letters beside them want them to be, not as large as moths are */
export class Few {
  g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private p: number[][] = [];
  constructor(
    public n: number,
    seed = 5,
  ) {
    const r = rng(seed),
      at: number[] = [],
      col: number[] = [],
      /* half a moth, from the same outlines: a forewing, a hindwing, half a body. The hem is darker */
      half = (P: number[][], w: number, h: number, y0: number, dim: number) => {
        const q = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x * w, (y0 - y) * h)))),
          a = q.attributes.position,
          ix = q.index!;
        for (let i = 0; i < ix.count; i++) {
          const k = ix.getX(i),
            x = a.getX(k);
          at.push(x, a.getY(k), 0);
          const c = dim * lerp(1.05, 0.62, x / w);
          col.push(c, c * 0.94, c * 0.82);
        }
      };
    half(HIND, 0.82, 0.86, 0.36, 0.8);
    half(FORE, 1.12, 1.02, 0.5, 1);
    for (const [x, y] of [[0, 0.34], [0, -0.42], [0.1, -0.1], [0, 0.34], [0.1, -0.1], [0.09, 0.2]]) { at.push(x, y, 0.02); col.push(0.62, 0.5, 0.36); } // prettier-ignore
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.m = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, fog: false }),
      n * 2,
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 84;
    this.g.add(this.m);
    for (let i = 0; i < n; i++)
      this.p.push([
        /* how far out, how flat, how fast (some the other way), where it starts */
        lerp(0.95, 2.5, i / Math.max(1, n - 1)) * r.r(0.9, 1.1),
        r.r(0.55, 0.95),
        r.r(0.9, 1.7) * (i % 2 ? 1 : -1),
        r() * TAU,
        /* size of a wing, beats, two numbers for the wobble */
        r.r(0.27, 0.42),
        r.r(7.5, 10),
        r() * TAU,
        r.r(1.7, 2.9),
      ]);
  }
  /** at `t` seconds, round a lamp `d` metres across that shines with `lit`; `k` of them are here. The others are on their way, or have given up */
  at(t: number, d: number, k: number, lit = 1) {
    const m = new THREE.Matrix4(),
      c = new THREE.Color(),
      A = V(),
      B = V();
    this.p.forEach(([R, fl, sp, ph, sz, beat, w, wf], i) => {
      const here = clamp(k * (this.n + 1) - i),
        far = 1 + 2.6 * (1 - here) * (1 - here),
        at = (t: number, o: THREE.Vector3) => {
          const a = ph + t * sp + 0.5 * Math.sin(t * 0.7 + w),
            q = d * R * far * (1 + 0.22 * Math.sin(t * wf + w));
          return o.set(Math.cos(a) * q, Math.sin(a) * q * fl + 0.12 * d * Math.sin(t * 3.1 + w), 0);
        };
      at(t, A);
      at(t + 0.04, B)
        .sub(A)
        .normalize();
      const s = here > 0.02 ? d * sz * (0.6 + 0.4 * here) : 0,
        f = Math.sin(t * beat * TAU + ph),
        up = 0.35 + 0.95 * f,
        /* the nearer to the lamp, the brighter */
        l = lit * here * Math.min(1.5, 1.35 / Math.max(0.8, A.length() / d));
      for (const e of [1, -1]) {
        const cs = Math.cos(up) * s,
          sn = Math.sin(up) * s;
        m.set(e * B.y * cs, B.x * s, 0, A.x, -e * B.x * cs, B.y * s, 0, A.y, sn, 0, s, 0.02 * i, 0, 0, 0, 1);
        this.m.setMatrixAt(i * 2 + (e > 0 ? 0 : 1), m);
        this.m.setColorAt(i * 2 + (e > 0 ? 0 : 1), c.setRGB(l, l * 0.86, l * 0.62));
      }
    });
    this.m.instanceMatrix.needsUpdate = true;
    if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
    this.g.visible = k > 0.01;
  }
}

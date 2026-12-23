// The front half of Marrow Lanes: six lanes, their gutters, the rails the balls come home on, the wall over the pins, and what
// you can see of the boy behind it. Everything in here is also drawn in the oil, so it is kept light.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { canvas, clamp, lerp, PI, rng, V } from '../../core/util';
import type { World } from '../../core/world';
import type { Sheet } from '../whitlock/sheet';
import { FOUL, HEAD, LANE, LX, oiled, PIT, planks, PX } from './oil';
import type { Mirror } from './reflect';
import { WALL } from './wall';
export const wood = () => mat('wood', { rough: 0.6 }),
  paint = () => mat(null, { rough: 0.55, key: 'ipaint' }),
  black = () => mat(null, { rough: 0.45, key: 'iblack' }),
  chrome = () => mat(null, { rough: 0.2, metal: 0.95 }),
  china = () => mat(null, { rough: 0.25, key: 'china' }),
  gloss = () => mat(null, { rough: 0.3, key: 'fridge' }),
  fabric = () => mat('fabric', { rough: 1 }),
  vinyl = () => mat(null, { rough: 0.5, key: 'vinyl' });
export const HW = 5.8,
  TOP = 3.5,
  /** the balls everybody uses: colour, pounds */
  BALLS: [string, number][] = [
    ['#1c1a1e', 16],
    ['#7a2230', 14],
    ['#23405e', 14],
    ['#c8602c', 10],
    ['#2f6a4a', 12],
    ['#4a2f5e', 12],
    ['#d8a23a', 8],
    ['#8a4a2a', 16],
  ],
  R = 0.108;
/** seventies all over the wall: three stripes that walk down to the pins and turn up */
function mural() {
  const [c, g] = canvas(1024, 256),
    r = rng(76);
  g.fillStyle = '#e6d6b0';
  g.fillRect(0, 0, 1024, 256);
  const band = (y: number, w: number, col: string, x: number, R0: number) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(-20, y);
    g.lineTo(x - R0, y);
    g.arcTo(x, y, x, y - R0, R0);
    g.lineTo(x, -20);
    g.stroke();
  };
  band(196, 26, '#6a3a20', 960, 150);
  band(168, 26, '#c05a28', 932, 122);
  band(140, 26, '#dc9a34', 904, 94);
  band(196, 26, '#6a3a20', 560, 150);
  band(168, 26, '#c05a28', 532, 122);
  band(140, 26, '#dc9a34', 504, 94);
  g.fillStyle = '#5a3822';
  g.fillRect(0, 222, 1024, 34);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,250,230,.05)' : 'rgba(60,30,10,.05)';
    g.fillRect(r() * 1024, r() * 256, r.r(2, 40), 1);
  }
  return canvasTex(c);
}
let _mural: THREE.Texture;
/** a tenpin: 38 cm of maple in a plastic coat */
export function pinGeo() {
  const b = new Builder(),
    m = gloss(),
    P: [number, number][] = [
      [0.0258, 0],
      [0.0286, 0.018],
      [0.0395, 0.055],
      [0.052, 0.09],
      [0.0602, 0.118],
      [0.0588, 0.15],
      [0.048, 0.187],
      [0.034, 0.222],
      [0.0262, 0.242],
      [0.0236, 0.256],
      [0.0231, 0.266],
      [0.024, 0.28],
      [0.0272, 0.302],
      [0.0316, 0.326],
      [0.0318, 0.344],
      [0.0262, 0.366],
      [0.013, 0.379],
      [0.0008, 0.381],
    ];
  const cut = (i: number, j: number, c: string) => {
    b.use(m, c);
    b.lathe(0, 0, 0, P.slice(i, j + 1), 12);
  };
  cut(0, 8, '#f2ecdc');
  cut(8, 9, '#b0261c');
  cut(9, 10, '#f2ecdc');
  cut(10, 11, '#b0261c');
  cut(11, 17, '#f2ecdc');
  return b.merged() as THREE.BufferGeometry;
}
/** where the ten of them stand, head pin first */
export const SPOTS: [number, number][] = [];
for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) SPOTS.push([(i - r / 2) * 0.3048, -r * 0.264]);
/** pins of all six lanes, in one draw call. The two middle lanes can be knocked about: bowl.ts moves them */
export class Pins {
  mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  constructor(w: World) {
    const g = pinGeo();
    this.mesh = new THREE.InstancedMesh(g, mat(null, { rough: 0.3, key: 'lanes pin', emissive: '#fff2d8', ei: 0.12 }), 60);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let l = 0; l < 6; l++) this.rack(l);
    /* it is Saturday: somebody is always in the middle of a frame */
    for (const [l, i] of [
      [0, 3],
      [0, 6],
      [0, 7],
      [5, 0],
      [5, 1],
      [5, 2],
      [5, 4],
      [5, 5],
      [5, 8],
    ])
      this.hide(l, i);
    w.scene.add(this.mesh);
    w.disposables.push({ dispose: () => (g.dispose(), this.mesh.dispose()) });
  }
  set(l: number, i: number, p: THREE.Vector3, q: THREE.Quaternion) {
    this.mesh.setMatrixAt(l * 10 + i, this.m.compose(p, q, ONE));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  hide(l: number, i: number) {
    this.mesh.setMatrixAt(l * 10 + i, this.m.makeScale(0, 0, 0));
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  rack(l: number) {
    SPOTS.forEach(([x, z], i) => this.set(l, i, V(LX[l] + x, 0, HEAD + z), Q0));
  }
}
const ONE = new THREE.Vector3(1, 1, 1),
  Q0 = new THREE.Quaternion();
/** the rail on which a ball comes back, from the pit to the rack, as a line of points */
export const railPath = (x: number) => [
  V(x, 0.62, PIT + 0.35),
  V(x, 0.56, -11),
  V(x, 0.47, -6),
  V(x, 0.4, -1.5),
  V(x, 0.37, -0.2),
  V(x, 0.42, 0.35),
  V(x, 0.62, 0.72),
  V(x, 0.66, 0.95),
];
/** where no lamp of the hall reaches, but the light of the pins does */
const bright = (c: string) => new THREE.Color(c).multiplyScalar(2.1);
/** `pairs`: how much light lanes 1+2, 3+4 and 5+6 get */
export function hall(w: World, S: Sheet, M: Mirror, pairs: [number, number, number] = [1, 1, 1]) {
  const keep = w.b,
    b = (w.b = new Builder());
  // ---- the floor
  const u = { uLane: { value: 1 }, uDeck: { value: 1 }, uWall: { value: 0 }, uKey: { value: 0 }, uPair: { value: new THREE.Vector3(...pairs) } },
    fl = oiled(M, u),
    ps: Parameters<typeof planks>[0] = [];
  for (const x of LX) {
    ps.push({ x, w: LANE, z0: FOUL, z1: HEAD + 0.9, oil: 1, light: [1, 0.86], v: undefined });
    ps.push({ x, w: LANE, z0: HEAD + 0.9, z1: PIT, oil: 0.8, light: [1.15, 1.45] });
  }
  /* the run-up is the same wood, waxed and not oiled */
  ps.push({ x: 0, w: HW * 2, z0: 2.75, z1: FOUL, oil: 0.55, light: [1, 1], v: [0.72, 0.99] });
  const floor = planks(ps, fl);
  w.scene.add(floor);
  floor.onBeforeRender = (r, s, c) => M.draw(r, s, c);
  w.phys.box(0, (FOUL + PIT) / 2 - 0.2, HW * 2, -FOUL - PIT, -0.5, 0, 0, {} as any);
  // ---- gutters, and the strips between
  const L = FOUL - PIT,
    mz = (FOUL + PIT) / 2;
  for (const x of LX)
    for (const s of [1, -1]) {
      b.use(black(), '#3c3630');
      const gx = x + s * (LANE / 2 + 0.115);
      b.surf(
        6,
        1,
        (u, v) => {
          const a = PI + u * PI;
          return [gx + Math.cos(a) * 0.115, Math.sin(a) * 0.085, lerp(FOUL, PIT, v)];
        },
        { flip: true },
      );
    }
  b.use(wood(), '#7a4a28');
  for (const x of PX) {
    b.box(x, -0.09, mz, 0.35, 0.115, L);
    /* the rail: two rods on little iron feet, and a ball could not miss it if it tried */
    b.use(mat(null, { rough: 0.5, metal: 0.8, key: 'lanes rail' }), '#8f8a80');
    const P = railPath(x);
    for (const s of [1, -1])
      b.tube(
        P.slice(0, 7).map((p) => [p.x + s * 0.055, p.y, p.z]),
        0.0095,
        6,
      );
    b.use(black(), '#4a4238');
    for (let i = 0; i < 9; i++) {
      const z = PIT + 0.8 + i * 1.62,
        y = railY(z);
      b.box(x, 0.02, z, 0.13, y - 0.03, 0.022);
      b.box(x, 0.02, z, 0.18, 0.014, 0.08);
    }
    b.use(wood(), '#7a4a28');
  }
  for (const x of [-1.8, 1.8]) b.box(x, -0.09, mz, 0.2, 0.115, L);
  for (const s of [1, -1]) b.box(s * (HW - 0.255), -0.09, mz, 0.51, 0.115, L);
  b.use(black(), '#1a1712');
  b.box(0, -0.4, mz, HW * 2, 0.28, L);
  /* and the front of the step they start from: seen from the pins, there must not be a slot under the floor */
  b.box(0, -0.3, FOUL + 0.03, HW * 2, 0.299, 0.05);
  /* the line is the line */
  b.use(black(), '#15110d');
  for (const x of LX) b.box(x, 0.0005, FOUL + 0.02, LANE + 0.46, 0.0012, 0.05);
  // ---- the pit: a dark hole with a leather curtain
  b.use(black(), '#0f0d0b');
  b.box(0, -0.35, PIT - 1.0, HW * 2, 0.1, 2);
  b.use(fabric(), '#2a221c');
  for (const x of LX) {
    b.surf(14, 2, (u, v) => [x + (u - 0.5) * 1.4, 1.02 - v * 1.05, PIT - 0.72 + 0.03 * Math.sin(u * 26) * v], { flip: true });
  }
  /* it is a room, a narrow one, with a lid: Kyle has to be able to look out of it, and nobody else may look through it */
  b.use(black(), '#0f0d0b');
  b.box(0, -0.35, PIT - 1.2, HW * 2, 3.1, 0.06);
  b.box(0, 2.7, (WALL.z + PIT - 1.33) / 2, HW * 2, 0.05, WALL.z - PIT + 1.17);
  b.use(wood(), '#4a2f1c');
  for (const x of [...PX, -1.8, 1.8, -HW + 0.25, HW - 0.25]) b.box(x, -0.05, PIT - 0.45, x % 3.6 ? 0.2 : 0.32, 1.1, 1.0);
  /* a plank over the pits, for sitting on */
  b.box(0, 0.86, PIT - 0.55, HW * 2, 0.05, 0.3);
  // ---- the wall over the pins
  const { w: ww, y0, y1, z } = WALL;
  b.use(paint(), '#2c2620');
  b.box(0, y0 - 0.02, z - 0.06, ww + 0.1, y1 - y0 + 0.04, 0.1);
  b.use(paint(), '#d2c6a8');
  b.box(0, y0, z - 0.008, ww, y1 - y0, 0.012);
  b.use(paint(), bright('#e9dcbc'));
  b.box(0, 0.76, z - 0.02, HW * 2, 0.27, 0.09);
  b.use(gloss(), '#c05a28');
  b.box(0, 0.745, z + 0.012, HW * 2, 0.03, 0.04);
  b.box(0, 1.03, z + 0.012, HW * 2, 0.022, 0.04);
  b.use(wood(), '#5a3822');
  b.box(0, y1 + 0.02, z - 0.02, HW * 2, TOP - y1 - 0.02, 0.1);
  /* posts, from the edge of the wall to the side of the house, and boards beside the pits: no daylight gets in back here, and nobody can see out */
  const post = HW - ww / 2;
  for (const s of [1, -1]) {
    b.box(s * (HW - post / 2 + 0.01), 1.05, z - 0.02, post + 0.02, TOP - 1.05, 0.1);
    b.box(s * (HW + 0.03), -0.4, (z + PIT - 1.25) / 2, 0.1, 3.1, z - PIT + 1.25);
  }
  LX.forEach((x, i) => S.pic(b, 'n' + (i + 1), x, 0.9, z + 0.027, 0.27, 0.235, bright('#ffffff')));
  /* there was going to be a seventh. The paint has never quite covered it */
  S.pic(b, 'n7', HW - 0.22, 0.9, z + 0.027, 0.22, 0.19, bright('#ffffff'));
  S.pic(b, 'boy', 0, 0.9, z + 0.027, 1.2, 0.183, bright('#ffffff'));
  w.phys.box(0, z - 0.5, HW * 2, 0.2, 0, 4, 0, {} as any);
  // ---- side walls and the ceiling with its hidden lamps
  _mural = _mural || mural();
  const mu = mat(null, { map: _mural, rough: 0.8, key: 'lanes mural' });
  b.use(mu, '#ffffff');
  const Z0 = 2.75,
    Z1 = z;
  b.quad([-HW, 0, Z0], [-HW, 0, Z1], [-HW, TOP, Z1], [-HW, TOP, Z0], [0, 0, 1, 0, 1, 1, 0, 1]);
  b.quad([HW, 0, Z1], [HW, 0, Z0], [HW, TOP, Z0], [HW, TOP, Z1], [1, 0, 0, 0, 0, 1, 1, 1]);
  w.phys.box(-HW - 0.1, -5, 0.2, 18, 0, 4);
  w.phys.box(HW + 0.1, -5, 0.2, 18, 0, 4);
  b.use(mat('ceiling'), '#b09a78');
  b.quad([-HW, TOP, Z1], [HW, TOP, Z1], [HW, TOP, Z0], [-HW, TOP, Z0], [0, 0, 6, 0, 6, 9, 0, 9]);
  /* flat paint: anything that shines up here looks like a lamp when the wall is bright */
  for (const q of SOFFITS) {
    b.use(fabric(), '#d8c49a');
    b.box(0, TOP - 0.25, q, HW * 2, 0.25, 0.1);
    b.use(fabric(), '#7a4a28');
    b.box(0, TOP - 0.262, q + 0.02, HW * 2, 0.024, 0.16);
  }
  const g = b.build(w.scene);
  w.b = keep;
  /* what hides behind each step in the ceiling, and what lights the pins */
  const whole = pairs[0] > 0.5,
    tube = (y: number, zz: number, c: string, i: number, W = HW * 2 - 0.5, h = 0.05) => {
      const m = glow(c, i),
        q = new THREE.Mesh(new THREE.BoxGeometry(whole ? W : 3.4, h, 0.05), m);
      q.position.set(0, y, zz);
      w.scene.add(q);
      return { q, m, c: new THREE.Color(c), i };
    };
  const over = SOFFITS.map((q) => tube(TOP - 0.16, q - 0.1, '#ffdca0', 2.6)),
    deck = tube(0.735, WALL.z - 0.06, '#fff0d0', 3.2, HW * 2 - 0.4, 0.03);
  /* light that lies on the ceiling behind each step, as if thrown by it: cheaper than eight lamps and always there */
  const wash = new THREE.Mesh(
    washGeo(whole ? HW : 2.1),
    new THREE.MeshBasicMaterial({
      color: '#ffcf8a',
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    }),
  );
  w.scene.add(wash);
  /** bring the lamps over the lanes up or down: 0..1 */
  let k = -1;
  const lanes = (q: number) => {
    if (q === k) return;
    k = u.uLane.value = q;
    for (const t of over) t.m.color.copy(t.c).multiplyScalar(0.03 + t.i * q);
    (wash.material as THREE.MeshBasicMaterial).color.set('#ffcf8a').multiplyScalar(0.02 + 0.34 * q);
  };
  const pinsLit = (q: number) => {
    u.uDeck.value = q;
    deck.m.color.copy(deck.c).multiplyScalar(0.04 + deck.i * q);
  };
  lanes(1);
  pinsLit(1);
  return { g, floor, u, lanes, pinsLit, wash, deck: deck.q };
}
export const SOFFITS = [-2.4, -5.6, -8.8, -11.8];
export const railY = (z: number) => {
  const P = railPath(0);
  for (let i = 1; i < P.length; i++)
    if (z <= P[i].z) {
      const t = clamp((z - P[i - 1].z) / (P[i].z - P[i - 1].z));
      return lerp(P[i - 1].y, P[i].y, t);
    }
  return P[P.length - 1].y;
};
function washGeo(half: number) {
  const p: number[] = [],
    c: number[] = [],
    ix: number[] = [],
    all = half === HW,
    X = all ? [-HW, HW] : [-half - 1.3, -half, half, half + 1.3],
    B = all ? [1, 1] : [0, 1, 1, 0],
    m = X.length;
  for (const z of SOFFITS) {
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        k = Math.exp(-t * 3.4);
      X.forEach((x, j) => {
        p.push(x, TOP - 0.004, z - 0.06 - t * 2.4);
        c.push(k * B[j], k * B[j], k * B[j]);
      });
      if (i)
        for (let j = 0; j < m - 1; j++) {
          const b = p.length / 3 - 2 * m + j;
          ix.push(b, b + m, b + m + 1, b, b + m + 1, b + 1);
        }
    }
    if (!all) continue;
    /* and what comes down on the walls */
    for (const s of [-1, 1]) {
      const b0 = p.length / 3;
      for (let i = 0; i <= 5; i++)
        for (let j = 0; j <= 4; j++) {
          const u = i / 5,
            v = j / 4,
            d = Math.hypot(u * 2.6, v * 2.2);
          const q = Math.exp(-d * 1.5) * 0.75;
          p.push(s * (HW - 0.004), TOP - 0.02 - v * 2.2, z - 0.1 - u * 2.6);
          c.push(q, q, q);
        }
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const a = b0 + i * 5 + j;
          if (s < 0) ix.push(a, a + 1, a + 6, a, a + 6, a + 5);
          else ix.push(a, a + 6, a + 1, a, a + 5, a + 6);
        }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
}

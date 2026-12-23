// THE LAMPLIGHTER, its body: what it looks like and how it moves. What it senses and wants is in creatures.ts.
//
// Folded up it is not like a street lamp, it is one: iron, enamel, bulb, halo and the light on the ground come from `X.streetLamp` itself, so nobody can
// tell it from a real one, whatever anybody does to the real ones. Only the moths are missing.
// Unfolded it is a gentleman of ten feet in a wet oilskin coat: the post parts down the middle into two stilts, the neck is the neck of the lamp, the shade is
// a hat, and under the hat, in a cage like two hands holding a match, there is the light. White gloves. It has very good manners.
//
// It unfolds in a fixed order as `open` goes from 0 to 1: the neck loosens, the shade tips back and the cage comes down, the coat runs down the post, the legs
// part, one arm, the other arm. Every part is placed by hand each frame, in the space of `root` (y up, the way it looks is +z).
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { cone } from '../gfx/fx';
import { FOG_PARS, patch, U } from '../gfx/materials';
import { streetLamp } from '../kit/ext';
import { glowsOf } from '../kit/glows';
import { E } from '../core/engine';
import type { LightDef, World } from '../core/world';
import { clamp, damp, dampA, lerp, noise2, PI, rng, smooth, TAU, wrapA } from '../core/util';

const V3 = THREE.Vector3;
type V = THREE.Vector3;
type Q = THREE.Quaternion;
/** what the body wants to know about whoever lives in it */
export interface Mind {
  w: World;
  root: THREE.Group;
  yaw: number;
  state: string;
  open: number;
  hot: number;
  speed: number;
  look: V;
  reachK: number;
  bright: number;
  stun: number;
  target?: THREE.Object3D | null;
  /** what it is in the middle of, and for how long: see creatures.ts */ beat?: string;
  beatT?: number;
  nod?: number;
  onStep: ((p: V) => void) | null;
}
/** things it does with its hands when a scene asks for them: `L.do('tip')` */
export type Act = '' | 'tip' | 'bow' | 'offer' | 'wait' | 'peek' | 'sit' | 'letgo';
/** how long they take by themselves; the others last until something else is asked for */
const LONG: Partial<Record<Act, number>> = { tip: 3.4, bow: 3.2, letgo: 5 };

/** the plain lamp for the background: like all the others, and without moths. `y` is the ground (0.14 on the sidewalks of Main Street) */
export const decoy = (w: World, x: number, z: number, yaw = 0, o: { y?: number; on?: boolean } = {}) =>
  streetLamp(w, x, z, yaw, { ...o, moths: false, tag: 'decoy' });

// ---------- the parts
const HIP = 2.06,
  KNEE = 1.04,
  THIGH = HIP - KNEE,
  /** from the hips to the shoulders */ TRUNK = 0.74,
  UP = 0.86,
  LO = 0.93,
  /** joints of the neck */ NN = 15;
type Vtx = number[]; // x y z, nx ny nz, u v, r g b
/** cut triangles along a level line, so that something can bend there */
const cut = (T: Vtx[][], y: number, only: (t: Vtx[]) => boolean) => {
  const o: Vtx[][] = [];
  for (const t of T) {
    const s = t.map((v) => (Math.abs(v[1] - y) < 1e-5 ? 0 : Math.sign(v[1] - y)));
    if (!only(t) || Math.min(...s) >= 0 || Math.max(...s) <= 0) {
      o.push(t);
      continue;
    }
    for (const side of [1, -1]) {
      const p: Vtx[] = [];
      for (let i = 0; i < 3; i++) {
        const a = t[i],
          b = t[(i + 1) % 3],
          sa = s[i] * side,
          sb = s[(i + 1) % 3] * side;
        if (sa >= 0) p.push(a);
        if (sa * sb < 0) {
          const k = (y - a[1]) / (b[1] - a[1]);
          p.push(a.map((q, j) => q + (b[j] - q) * k));
        }
      }
      for (let i = 2; i < p.length; i++) o.push([p[0], p[i - 1], p[i]]);
    }
  }
  return o;
};
/** the shade: the same line as in `streetLamp`, only rounder, because this one comes near */
const SHADE = [
  [0.235, -0.02],
  [0.225, 0],
  [0.15, 0.075],
  [0.075, 0.125],
  [0.05, 0.17],
  [0.001, 0.18],
];
/** a street lamp of its own, drawn by the same function as all the others into a world that is none */
const borrow = (w: World) => {
  const b = new Builder(),
    g = new THREE.Group(),
    ups: ((dt: number) => void)[] = [];
  const none: any = {
    b,
    scene: g,
    ups,
    lights: [],
    disposables: w.disposables,
    phys: { height: () => 0, ground: () => 0 },
    light: (x: number, y: number, z: number, c: any, i: number, r: number, o: any) =>
      w.light(x, y, z, c, i, r, { ...o, tag: undefined, moths: false, pri: 1.6 }),
  };
  const l = streetLamp(none, 0, 0, 0, { moths: false }),
    G = glowsOf(none) as any;
  G.flush();
  G.moths.mesh.removeFromParent();
  const iron = [...((b as any).gs as Map<string, any>).values()][0],
    lit = G.meshes.p0 as THREE.Mesh,
    old = lit.geometry.attributes,
    q = new Builder(),
    flat = new THREE.MeshBasicMaterial();
  q.use(flat);
  q.surf(
    36,
    3,
    (u, v) => {
      const k = SHADE[Math.round(v * 3)],
        a = u * TAU;
      return [Math.sin(a) * k[0] * 0.97, 3.628 + k[1], 0.71 + Math.cos(a) * k[0] * 0.97];
    },
    { closed: true, flip: true },
  );
  const n0 = q.g.p.length / 3;
  q.sphere(0, 3.59, 0.71, 0.075, 0.09, 0.075, 16, 11);
  flat.dispose();
  const n1 = q.g.p.length / 3,
    e = (old.position as any).count - 1,
    geo = new THREE.BufferGeometry(),
    fill = (n: string, k: number) => {
      const a = old[n].array,
        o: number[] = [];
      for (let i = 0; i < n1; i++) for (let j = 0; j < k; j++) o.push(a[(i < n0 ? 0 : e) * k + j]);
      geo.setAttribute(n, new THREE.Float32BufferAttribute(o, k));
    };
  geo.setAttribute('position', new THREE.Float32BufferAttribute(q.g.p, 3));
  fill('uv', 2);
  fill('aC', 3);
  fill('aL', 2);
  geo.setIndex(q.g.i);
  lit.geometry.dispose();
  lit.geometry = geo;
  w.disposables.push(geo);
  return { l, g, tick: (dt: number) => ups.forEach((f) => f(dt)), iron, lit, quads: G.meshes.q as THREE.Mesh, cone: G.meshes.c as THREE.Mesh };
};
/** the way up the post and along the arm: points, and how far along each one is */
const PATH = (() => {
  const p: V[] = [];
  for (let i = 0; i <= 14; i++) p.push(new V3(0, lerp(HIP, 3.77, i / 14), 0));
  for (let i = 1; i <= 24; i++) {
    const a = PI - (i / 24) * PI * 0.94;
    p.push(new V3(0, 3.77 + Math.sin(a) * 0.34, 0.36 + Math.cos(a) * 0.36));
  }
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1]));
  return { p, s, len: s[s.length - 1] };
})();
/** a point on a line of points, `k` of the way along (0..1), and the way it goes there */
const along = (p: V[], s: number[], k: number, o: V, dir?: V) => {
  const q = clamp(k) * s[s.length - 1];
  let i = 1;
  while (i < s.length - 1 && s[i] < q) i++;
  o.lerpVectors(p[i - 1], p[i], (q - s[i - 1]) / (s[i] - s[i - 1] || 1));
  if (dir) dir.subVectors(p[i], p[i - 1]).normalize();
  return o;
};
/** bones without a family: each one is put where it belongs */
class Bones {
  list: THREE.Bone[] = [];
  rest: V[] = [];
  add(p: V) {
    this.list.push(new THREE.Bone());
    this.list[this.list.length - 1].position.copy(p);
    this.rest.push(p);
    return this.list.length - 1;
  }
}
type Wt = [number, number][];
class Soft {
  p: number[] = [];
  n: number[] = [];
  u: number[] = [];
  c: number[] = [];
  i: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  /** draw something, and say which bones carry it */
  part(f: (b: Builder) => void, w: (p: V) => Wt) {
    const b = new Builder(),
      m = new THREE.MeshBasicMaterial(),
      v = new V3();
    b.use(m);
    f(b);
    for (const g of (b as any).gs.values()) {
      const o = this.p.length / 3;
      this.p.push(...g.p);
      this.n.push(...g.n);
      this.u.push(...g.u);
      this.c.push(...g.c);
      for (const k of g.i) this.i.push(k + o);
      for (let j = 0; j < g.p.length; j += 3) this.skin(w(v.fromArray(g.p, j)));
    }
    m.dispose();
  }
  skin(w: Wt) {
    for (let k = 0; k < 4; k++) {
      this.si.push(w[k]?.[0] ?? 0);
      this.sw.push(w[k]?.[1] ?? 0);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      f = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3);
    f('normal', this.n, 3);
    f('uv', this.u, 2);
    f('color', this.c, 3);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    f('skinWeight', this.sw, 4);
    if (this.i.length) g.setIndex(this.i);
    return g;
  }
}
/** fingers: where they begin, how long the three pieces are, how thick. The first is next to the thumb */
const FINGER: [number, number, number, number, number][] = [
  [0.031, 0.112, 0.086, 0.06, 0.0112],
  [0.0105, 0.124, 0.095, 0.066, 0.0116],
  [-0.0105, 0.117, 0.088, 0.061, 0.0111],
  [-0.03, 0.093, 0.069, 0.052, 0.01],
];
const PALM = 0.135,
  THUMB: [number, number] = [0.078, 0.066];
interface HandBones {
  h: number;
  f: number[][];
  t: number[];
}
/** a white glove, wet, with a button at the wrist. Fingers point down, the palm looks forward; `k` is 1 for the left hand */
const glove = (S: Soft, B: Bones, k: number): HandBones => {
  const o = new V3(k * 9, 0, 0), // far away from everything else while it is made
    h = B.add(o.clone()),
    c = new THREE.Color('#cfc7b4'),
    dirty = new THREE.Color('#7f7664'),
    f: number[][] = [];
  const at = (x: number, y: number, z: number) => [o.x + x, o.y + y, o.z + z];
  S.part(
    (b) => {
      b.col(c);
      /* palm */
      b.surf(
        14,
        9,
        (u, v) => {
          const a = u * TAU,
            y = lerp(0.055, -PALM - 0.006, v),
            wx = lerp(0.026, 0.0445, smooth(0.1, 0.62, v)) * (1 - 0.12 * smooth(0.86, 1, v)),
            wz = lerp(0.0215, 0.0155, v) * (v > 0.97 ? 0.6 : 1),
            e = 0.8;
          return at(
            Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e) * wx,
            y,
            Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e) * wz,
          ) as [number, number, number];
        },
        { closed: true, flip: true },
      );
      /* the rolled edge, and a small dark button inside the wrist */
      const ring = [];
      for (let i = 0; i <= 14; i++) ring.push(at(Math.sin((i / 14) * TAU) * 0.029, 0.052, Math.cos((i / 14) * TAU) * 0.0245));
      b.tube(ring, 0.0052, 5, false);
      b.col('#3a3228');
      const q = at(0, 0.028, 0.0235);
      b.sphere(q[0], q[1], q[2], 0.0055, 0.0055, 0.003, 8, 5);
    },
    () => [[h, 1]],
  );
  FINGER.forEach(([x, a, m, e, r]) => {
    const y0 = -PALM,
      L = [a, m, e],
      ids = [0, 1, 2].map((j) => B.add(new V3(...(at(k * x, y0 - (j > 0 ? a : 0) - (j > 1 ? m : 0), 0) as [number, number, number])))),
      len = a + m + e;
    f.push(ids);
    S.part(
      (b) => {
        const p = [];
        for (let i = 0; i <= 12; i++) p.push(at(k * x, y0 + 0.012 - ((len + 0.012) * i) / 12, 0));
        b.col(c);
        b.tube(
          p,
          (t) => {
            const d = t * (len + 0.012) - 0.012;
            let q = lerp(r, r * 0.56, t);
            for (const j of [0, a, a + m]) q += 0.0026 * Math.exp(-(((d - j) / 0.013) ** 2));
            return t > 0.985 ? q * 0.4 : q;
          },
          7,
        );
      },
      (p) => {
        const d = o.y + y0 - p.y,
          s1 = smooth(-0.012, 0.012, d),
          s2 = smooth(L[0] - 0.013, L[0] + 0.013, d),
          s3 = smooth(L[0] + L[1] - 0.012, L[0] + L[1] + 0.012, d);
        return [
          [h, 1 - s1],
          [ids[0], s1 * (1 - s2)],
          [ids[1], s2 * (1 - s3)],
          [ids[2], s3],
        ];
      },
    );
    /* the tips have touched everything on Main Street */
    for (let i = S.p.length / 3 - 13 * 8; i < S.p.length / 3; i++) {
      const d = clamp((o.y + y0 - S.p[i * 3 + 1] - len * 0.72) / (len * 0.28));
      for (let j = 0; j < 3; j++) S.c[i * 3 + j] = lerp(c.toArray()[j], dirty.toArray()[j], d * 0.85);
    }
  });
  const tx = k * 0.034,
    ty = -0.035,
    t = [
      B.add(new V3(...(at(tx, ty, 0.006) as [number, number, number]))),
      B.add(new V3(...(at(tx, ty - THUMB[0], 0.006) as [number, number, number]))),
    ];
  S.part(
    (b) => {
      const p = [];
      for (let i = 0; i <= 8; i++) p.push(at(tx, ty + 0.01 - ((THUMB[0] + THUMB[1] + 0.01) * i) / 8, 0.006));
      b.col(c);
      b.tube(p, (q) => lerp(0.0145, 0.0082, q) * (q > 0.98 ? 0.45 : 1) + 0.002 * Math.exp(-(((q - 0.53) / 0.09) ** 2)), 7);
    },
    (p) => {
      const d = o.y + ty - p.y,
        s1 = smooth(-0.01, 0.014, d),
        s2 = smooth(THUMB[0] - 0.013, THUMB[0] + 0.013, d);
      return [
        [h, 1 - s1],
        [t[0], s1 * (1 - s2)],
        [t[1], s2],
      ];
    },
  );
  return { h, f, t };
};
/** how the fingers lie: how far each joint is bent, how far they are spread, the thumb. Four fingers, from the one next to the thumb */
interface Grip {
  c: [number, number, number][];
  s: number;
  t: [number, number, number];
}
const all = (a: number, b: number, c: number): [number, number, number][] => [0, 1, 2, 3].map((i) => [a + i * 0.03, b + i * 0.04, c]);
const GRIPS: Record<string, Grip> = {
  relax: { c: all(0.22, 0.34, 0.2), s: 0.05, t: [0.35, 0.25, 0.2] },
  feel: { c: all(-0.12, 0.3, 0.26), s: 0.17, t: [0.75, 0.1, 0.1] },
  flat: { c: all(0.04, 0.1, 0.06), s: 0.05, t: [0.6, 0, 0.05] },
  cup: { c: all(0.24, 0.5, 0.4), s: 0.1, t: [0.5, 0.5, 0.3] },
  tap: {
    c: [
      [0.3, 0.35, 0.2],
      [0.95, 1.1, 0.7],
      [1.1, 1.2, 0.8],
      [1.15, 1.2, 0.8],
    ],
    s: 0.02,
    t: [0.25, 0.9, 0.5],
  },
  pinch: {
    c: [
      [0.85, 0.75, 0.25],
      [0.8, 0.8, 0.3],
      [0.5, 0.6, 0.4],
      [0.3, 0.5, 0.35],
    ],
    s: 0.06,
    t: [0.1, 0.95, 0.35],
  },
  fold: { c: all(0.35, 0.5, 0.3), s: 0.02, t: [0.2, 0.35, 0.2] },
};

// ---------- what it is made of
/**
 * Its lamp hangs half a meter above its own shoulders. Without this a wet black coat would look like brass: whatever is very bright on it is held back,
 * `d` for the cloth and `g` for the gleam (1 / how bright it can get). `cage`: vertices marked with `aSelf` are the bars round the light. They are lit from
 * inside, so they are dark from outside, with a warm edge.
 */
const held = (
  d: number,
  g: number,
  o: { rough: number; rim: number; side?: THREE.Side },
  cage?: { uCore: { value: V }; uLit: { value: THREE.Color } },
) => {
  const m = patch(new THREE.MeshStandardMaterial({ roughness: o.rough, metalness: 0, vertexColors: true, side: o.side ?? THREE.FrontSide }), {
      rim: o.rim,
    }) as THREE.MeshStandardMaterial,
    f = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
 {vec3 a=reflectedLight.directDiffuse,b=reflectedLight.directSpecular;reflectedLight.directDiffuse=a/(1.+${d.toFixed(2)}*max(a.r,max(a.g,a.b)));reflectedLight.directSpecular=b/(1.+${g.toFixed(2)}*max(b.r,max(b.g,b.b)));}`,
    );
    if (!cage) return;
    Object.assign(s.uniforms, cage);
    s.vertexShader =
      'attribute float aSelf;varying float vSelf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSelf=aSelf;');
    s.fragmentShader =
      'varying float vSelf;uniform vec3 uCore,uLit;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `if(vSelf>.5){vec3 q=uCore-vWP;float a=max(dot(inverseTransformDirection(normal,viewMatrix),normalize(q)),0.),e=1.-saturate(dot(normal,normalize(vViewPosition)));
  outgoingLight=diffuseColor.rgb*(uLit*(a*1.5+.42*e*e*e)+reflectedLight.indirectDiffuse*.25);}
#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => key + [d, g, !!cage].join();
  m.userData.held = { d, g, cage };
  return m;
};

// ---------- the coat
interface Strip {
  a: number;
  len: number;
  wide: number;
  cape: boolean;
  p: V[];
  q: V[];
  c: THREE.Color;
  tear: number;
}
/** how wide and how deep the coat hangs, `d` meters below the shoulders */
const FALL = (d: number) => [
  0.3 - 0.05 * smooth(0.2, 0.75, d) + 0.17 * smooth(0.9, 1.9, d),
  0.19 - 0.01 * smooth(0.2, 0.75, d) + 0.16 * smooth(0.9, 1.9, d),
];
const FREE = 3;

const a_ = new V3(),
  b_ = new V3(),
  c_ = new V3(),
  d_ = new V3(),
  e_ = new V3(),
  X = new V3(1, 0, 0),
  Y = new V3(0, 1, 0),
  Z = new V3(0, 0, 1),
  q_ = new THREE.Quaternion(),
  r_ = new THREE.Quaternion(),
  m_ = new THREE.Matrix4();
/** the turn that takes "down" to `down` and "forward" as near as possible to `front` */
const frame = (down: V, front: V, o: Q) => {
  a_.copy(down).normalize().negate();
  b_.copy(front).addScaledVector(a_, -front.dot(a_));
  if (b_.lengthSq() < 1e-6) b_.set(0, 0, 1).addScaledVector(a_, -a_.z);
  b_.normalize();
  c_.crossVectors(a_, b_);
  return o.setFromRotationMatrix(m_.makeBasis(c_, a_, b_));
};
/** the joint in the middle: from a to b with two pieces, bent toward `pole` */
const joint = (a: V, b: V, l0: number, l1: number, pole: V, o: V) => {
  d_.subVectors(b, a);
  const d = clamp(d_.length(), Math.abs(l0 - l1) + 0.01, l0 + l1 - 1e-4);
  d_.normalize();
  e_.copy(pole).addScaledVector(d_, -pole.dot(d_));
  if (e_.lengthSq() < 1e-6) e_.set(0, 0, 1);
  e_.normalize();
  const x = (l0 * l0 - l1 * l1 + d * d) / (2 * d);
  return o
    .copy(a)
    .addScaledVector(d_, x)
    .addScaledVector(e_, Math.sqrt(Math.max(0, l0 * l0 - x * x)));
};
interface Foot {
  /** where it stands, in the world */ p: V;
  from: V;
  to: V;
  /** -1: it stands. 0..1: on its way */ s: number;
  T: number;
  yaw: number;
}
interface Arm {
  /** wrist, the way the fingers point, the way the palm looks: in the space of `root` */ p: V;
  f: V;
  n: V;
  el: V;
  grip: Grip;
  now: Grip;
}
const still = (): Grip => ({ c: all(0.2, 0.3, 0.2), s: 0.05, t: [0.4, 0.2, 0.2] });

export class LampBody {
  /** the light itself, in the space of `root` */ head = new THREE.Group();
  act: Act = '';
  actT = 0;
  /** what the act is about: the face at the window, the hand it lets go of */ at: V | null = null;
  light: LightDef;
  /** everything that shines. It stands in the world, not under `root` */ glow: THREE.Group;
  private lamp: ReturnType<typeof borrow>;
  private bones = new Bones();
  private neck: number[] = [];
  private leg: { th: number; sh: number; pin: number }[] = [];
  private hat: number;
  private cage: number;
  private mote: number[];
  private hand: HandBones[] = [];
  private self = { uCore: { value: new V3() }, uLit: { value: new THREE.Color() } };
  private litRest: Float32Array;
  private litC: Float32Array;
  private quadC: Float32Array;
  private quadS: Float32Array;
  private coneC: Float32Array;
  private coneS: Float32Array;
  private baseI: number;
  // the coat
  private strips: Strip[] = [];
  private cloth: THREE.Mesh;
  private cp: Float32Array;
  private cn: Float32Array;
  private coatAt: number[] = [];
  private coatK = 0;
  // moods and springs
  private t = Math.random() * 50;
  private was = new V3(1e9, 0, 0);
  private vel = new V3();
  private feet: Foot[];
  private gait = 0.98;
  private rested = 0;
  private dip = 0;
  private dipV = 0;
  private hipY = HIP;
  private st = 0;
  private hunts = 0;
  private phi = 0;
  private theta = 0.5;
  private aimed = { phi: 0, theta: 0.5, wait: 0 };
  private arms: Arm[];
  private lift = 0;
  private wake = 9;
  private wasT = 0;
  private roof = 99;
  private roofT = 0;
  private tap = 0;
  private pk = 0;
  private seat = 0;
  private seatY = 0.45;
  private head3 = new V3(0, 3.8336, 0.7136);
  private C = Array.from({ length: NN }, () => new V3());
  private U: V[] = Array.from({ length: 20 }, () => new V3());
  private us: number[] = new Array(20).fill(0);
  private prints: Prints;
  constructor(
    public w: World,
    public root: THREE.Group,
  ) {
    const L = (this.lamp = borrow(w)),
      B = this.bones;
    this.light = L.l;
    this.baseI = L.l.i;
    this.glow = L.g;
    w.scene.add(L.g);
    // ---- the iron: the post of the lamp, cut at the hips and the knees and down the middle
    for (const _ of [0, 1]) this.leg.push({ th: B.add(new V3(0, HIP, 0)), sh: B.add(new V3(0, KNEE, 0)), pin: B.add(new V3(0, KNEE, 0)) });
    this.hat = B.add(new V3(0, 3.63, 0.71));
    this.cage = B.add(new V3(0, 3.63, 0.71));
    this.mote = [B.add(new V3(0, 0, 0)), B.add(new V3(0, 0, 0))];
    for (let i = 0; i < NN; i++) this.neck.push(B.add(along(PATH.p, PATH.s, i / (NN - 1), new V3())));
    const S = new Soft(),
      g = L.iron;
    let T: Vtx[][] = [];
    const vt = (i: number): Vtx => [
      ...g.p.slice(i * 3, i * 3 + 3),
      ...g.n.slice(i * 3, i * 3 + 3),
      ...g.u.slice(i * 2, i * 2 + 2),
      ...g.c.slice(i * 3, i * 3 + 3),
    ];
    for (let i = 0; i < g.i.length; i += 3) T.push([vt(g.i[i]), vt(g.i[i + 1]), vt(g.i[i + 2])]);
    const post = (t: Vtx[]) => t.every((v) => Math.hypot(v[0], v[2]) < 0.13);
    for (let y = HIP + 0.1; y < 3.75; y += 0.122) T = cut(T, y, post);
    T = cut(cut(T, HIP, post), KNEE, post);
    const near = (v: Vtx): Wt => {
      let k = 0;
      if (v[1] < 3.765 && v[2] < 0.1) k = (v[1] - HIP) / PATH.len;
      else {
        let best = 9;
        PATH.p.forEach((q, i) => {
          const d = (q.y - v[1]) ** 2 + (q.z - v[2]) ** 2;
          if (d < best) {
            best = d;
            k = PATH.s[i] / PATH.len;
          }
        });
      }
      const f = clamp(k) * (NN - 1),
        i = Math.min(NN - 2, Math.floor(f));
      return [
        [this.neck[i], 1 - (f - i)],
        [this.neck[i + 1], f - i],
      ];
    };
    const put = (v: Vtx, w: Wt) => {
      S.p.push(v[0], v[1], v[2]);
      S.n.push(v[3], v[4], v[5]);
      S.u.push(v[6], v[7]);
      S.c.push(v[8], v[9], v[10]);
      S.skin(w);
    };
    const hb = new Builder();
    hb.use(g.mat, '#2c3b38');
    hb.lathe(0, 3.63, 0.71, SHADE, 36);
    for (const i of hb.g.i) {
      const G = hb.g;
      put(
        [...G.p.slice(i * 3, i * 3 + 3), ...G.n.slice(i * 3, i * 3 + 3), ...G.u.slice(i * 2, i * 2 + 2), ...G.c.slice(i * 3, i * 3 + 3)],
        [[this.hat, 1]],
      );
    }
    for (const t of T) {
      /* (the shade has been drawn already) */
      if (t[0][2] > 0.4 && Math.max(t[0][1], t[1][1], t[2][1]) < 3.815) continue;
      const x = (t[0][0] + t[1][0] + t[2][0]) / 3,
        y = (t[0][1] + t[1][1] + t[2][1]) / 3,
        z = (t[0][2] + t[1][2] + t[2][2]) / 3;
      const one: Wt | null = y < HIP && z < 0.2 ? [[this.leg[x > 0 ? 0 : 1][y < KNEE ? 'sh' : 'th'], 1]] : null;
      for (const v of t) put(v, one || near(v));
    }
    /* the flat insides of the two halves, which nobody has ever seen, and their ends */
    const col = new THREE.Color('#141a1c'),
      rad = (y: number) => (y < 0.5 ? lerp(0.1, 0.075, y / 0.5) : lerp(0.055, 0.045, (y - 0.5) / (4.05 - 0.75)));
    for (const s of [1, -1]) {
      const L = this.leg[s > 0 ? 0 : 1],
        tri = (a: number[], b: number[], c: number[], n: number[], bone: number) => {
          for (const q of s > 0 ? [a, b, c] : [a, c, b]) put([...q, ...n, 0, 0, col.r, col.g, col.b], [[bone, 1]]);
        },
        quad = (y0: number, r0: number, y1: number, r1: number, bone: number) => {
          const n = [-s, 0, 0];
          tri([0, y0, -r0], [0, y0, r0], [0, y1, r1], n, bone);
          tri([0, y0, -r0], [0, y1, r1], [0, y1, -r1], n, bone);
        },
        half = (y: number, r: number, up: number, bone: number) => {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * PI,
              c = ((i + 1) / 4) * PI,
              p = [s * Math.sin(a) * r, y, Math.cos(a) * r],
              q = [s * Math.sin(c) * r, y, Math.cos(c) * r];
            up > 0 ? tri([0, y, 0], p, q, [0, 1, 0], bone) : tri([0, y, 0], q, p, [0, -1, 0], bone);
          }
        };
      quad(0, 0.1, 0.5, 0.075, L.sh);
      quad(0.48, 0.085, 0.53, 0.085, L.sh);
      quad(0.5, 0.055, KNEE, rad(KNEE), L.sh);
      quad(KNEE, rad(KNEE), HIP, rad(HIP), L.th);
      half(0, 0.1, -1, L.sh);
      half(KNEE, rad(KNEE), 1, L.sh);
      half(KNEE, rad(KNEE), -1, L.th);
      half(HIP, rad(HIP), 1, L.th);
      /* the hinge */
      const N = 10;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU,
          c = ((i + 1) / N) * TAU,
          r = 0.047,
          h = 0.034,
          p = (x: number, e: number) => [x, KNEE + Math.sin(e) * r, Math.cos(e) * r];
        const n = (e: number) => [0, Math.sin(e), Math.cos(e)],
          two = (A: number[], B: number[], C: number[], na: number[], nb: number[], nc: number[]) =>
            [
              [A, na],
              [B, nb],
              [C, nc],
            ].forEach(([q, m]) => put([...q, ...m, 0, 0, 0.034, 0.044, 0.042], [[L.pin, 1]]));
        two(p(h, a), p(h, c), p(-h, c), n(a), n(c), n(c));
        two(p(h, a), p(-h, c), p(-h, a), n(a), n(c), n(a));
        two([h, KNEE, 0], p(h, c), p(h, a), [1, 0, 0], [1, 0, 0], [1, 0, 0]);
        two([-h, KNEE, 0], p(-h, a), p(-h, c), [-1, 0, 0], [-1, 0, 0], [-1, 0, 0]);
      }
    }
    // ---- gloves, the cage and what lives in it
    const F = new Soft();
    this.hand = [glove(F, B, 1), glove(F, B, -1)];
    const r = rng(13),
      H = B.rest[this.cage];
    F.part(
      (b) => {
        b.col('#b9ad8d');
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + 0.2 + r.r(-0.06, 0.06),
            q = r.r(0.93, 1.06),
            end = r.r(0.9, 1.08),
            line = new THREE.CatmullRomCurve3(
              [
                [0.088, 0.062],
                [0.128, 0.03],
                [0.158 * q, -0.028],
                [0.171 * q, -0.092],
                [0.158 * q, -0.158],
                [0.118, -0.222],
                [0.062, -0.272 * end],
                [0.024, -0.288 * end],
              ].map(([R, y]) => new V3(H.x + Math.sin(a) * R, H.y + y, H.z + Math.cos(a) * R)),
            );
          /* finger bones: thicker where two of them meet */
          b.tube(
            line.getSpacedPoints(16).map((p) => p.toArray()),
            (t) => lerp(0.0092, 0.003, t) + 0.0046 * Math.exp(-(((t - 0.36) / 0.05) ** 2)) + 0.0036 * Math.exp(-(((t - 0.7) / 0.045) ** 2)),
            7,
          );
        }
        b.col('#17120c');
        b.lathe(
          H.x,
          H.y,
          H.z,
          [
            [0.001, 0.112],
            [0.06, 0.111],
            [0.09, 0.1],
            [0.094, 0.06],
          ].reverse(),
          22,
        );
        b.lathe(
          H.x,
          H.y,
          H.z,
          [
            [0.094, 0.06],
            [0.088, 0.096],
            [0.06, 0.104],
            [0.001, 0.106],
          ].reverse(),
          22,
        );
        b.cyl(H.x, H.y + 0.1, H.z, 0.036, 0.03, 0.11, 10);
      },
      () => [[this.cage, 1]],
    );
    this.mote.forEach((m, i) =>
      F.part(
        (b) => {
          b.col('#120c06');
          const s = i ? -1 : 1;
          b.quad([0, 0, -0.012], [s * 0.021, 0, -0.016], [s * 0.017, 0, 0.012], [0, 0, 0.012]);
          b.quad([0, -0.0005, 0.012], [s * 0.017, -0.0005, 0.012], [s * 0.021, -0.0005, -0.016], [0, -0.0005, -0.012]);
        },
        () => [[m, 1]],
      ),
    );
    const sk = new THREE.Skeleton(
      B.list,
      B.rest.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)),
    );
    for (const b of B.list) root.add(b);
    const mesh = (s: Soft, m: THREE.Material) => {
      const q = new THREE.SkinnedMesh(s.geo(), m);
      q.bind(sk, new THREE.Matrix4());
      q.frustumCulled = false;
      q.castShadow = q.receiveShadow = true;
      root.add(q);
      w.disposables.push(q.geometry);
      return q;
    };
    mesh(S, g.mat);
    const cotton = held(0.9, 1.5, { rough: 0.62, rim: 1.3 }, this.self),
      bars = mesh(F, cotton),
      own = [this.cage, ...this.mote];
    bars.receiveShadow = false;
    bars.geometry.setAttribute(
      'aSelf',
      new THREE.Float32BufferAttribute(
        F.si.filter((_, i) => i % 4 === 0).map((b) => +own.includes(b)),
        1,
      ),
    );
    // ---- what shines
    const At = (m: THREE.Mesh, n: string) => (m.geometry.getAttribute(n) as THREE.BufferAttribute).array as Float32Array;
    this.litRest = At(L.lit, 'position').slice();
    this.litC = At(L.lit, 'aC').slice();
    this.quadC = At(L.quads, 'aC').slice();
    this.quadS = At(L.quads, 'aS').slice();
    this.coneC = At(L.cone, 'aC').slice();
    this.coneS = At(L.cone, 'aS').slice();
    this.beam = cone('#ffb868', 1.5, 3.2, 0.2, 0.17);
    root.add(this.beam, this.head);
    // ---- the coat
    for (const cape of [false, true]) {
      const N = cape ? 11 : 13;
      for (let i = 0; i < N; i++) {
        const n = cape ? 6 : 10;
        this.strips.push({
          a: ((i + (cape ? 0.5 : 0)) / N) * TAU,
          len: cape ? r.r(0.62, 0.78) : r.r(1.75, 2.2),
          wide: (cape ? 1.3 : 1.42) / N,
          cape,
          p: Array.from({ length: n }, () => new V3()),
          q: Array.from({ length: n }, () => new V3()),
          c: new THREE.Color(r.pick(['#171d20', '#1a2021', '#141a1d', '#1c2020'])).multiplyScalar(r.r(0.75, 1.2)),
          tear: r.r(0, 50),
        });
      }
    }
    const cg = new THREE.BufferGeometry(),
      ix: number[] = [],
      cc: number[] = [];
    let at = 0;
    const sheet = (nu: number, nv: number, c: (u: number, v: number) => THREE.Color) => {
      this.coatAt.push(at);
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const q = c(i / nu, j / nv);
          cc.push(q.r, q.g, q.b);
          if (i < nu && j < nv) {
            const k = at + j * (nu + 1) + i;
            ix.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2);
          }
        }
      at += (nu + 1) * (nv + 1);
    };
    const tint = new THREE.Color();
    for (const s of this.strips)
      sheet(US, s.cape ? VC : VS, (u, v) =>
        tint.copy(s.c).multiplyScalar((Math.abs(u - 0.5) > 0.49 ? 1.55 : 1) * (0.82 + 0.3 * noise2(u * 5 + s.tear, v * 9)) * (v > 0.97 ? 1.35 : 1)),
      );
    for (let i = 0; i < 2; i++)
      sheet(SU, SV, (u, v) => tint.set('#171c1f').multiplyScalar((0.85 + 0.25 * noise2(u * 6 + i * 9, v * 12)) * (v > 0.96 ? 1.5 : 1)));
    sheet(20, 4, (u, v) => tint.set('#1b2123').multiplyScalar(v > 0.8 ? 1.4 : 1));
    sheet(10, 5, () => tint.set('#0d1012'));
    this.cp = new Float32Array(at * 3);
    this.cn = new Float32Array(at * 3);
    cg.setAttribute('position', new THREE.BufferAttribute(this.cp, 3).setUsage(THREE.DynamicDrawUsage));
    cg.setAttribute('normal', new THREE.BufferAttribute(this.cn, 3).setUsage(THREE.DynamicDrawUsage));
    cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at * 2), 2));
    cg.setIndex(ix);
    const oil = held(10, 1.4, { rough: 0.25, rim: 2.2, side: THREE.DoubleSide });
    w.disposables.push(oil, cotton);
    this.cloth = new THREE.Mesh(cg, oil);
    this.cloth.frustumCulled = false;
    this.cloth.castShadow = true;
    root.add(this.cloth);
    w.disposables.push(cg);
    this.feet = [0, 1].map(() => ({ p: new V3(), from: new V3(), to: new V3(), s: -1, T: 1, yaw: 0 }));
    this.arms = [0, 1].map(() => ({ p: new V3(), f: new V3(0, -1, 0), n: new V3(0, 0, 1), el: new V3(0, 0, -1), grip: GRIPS.relax, now: still() }));
    this.prints = new Prints(w);
  }
  private beam: THREE.Mesh;
  /** see `Act`. `at`: a place in the world that it is about */
  do(a: Act, at: V | null = null) {
    this.act = a;
    this.actT = 0;
    this.at = at;
    if (a === 'sit') this.seatY = at ? at.y - this.root.position.y : 0.45;
  }
  show(v: boolean) {
    this.glow.visible = v;
  }
  /** it has been put somewhere else: nothing is left of the way it stood */
  private settle(L: Mind) {
    this.was.copy(L.root.position);
    this.vel.set(0, 0, 0);
    this.coatK = 0;
    this.rested = 0;
    this.gait = 0.98;
    this.feet.forEach((f, i) => {
      this.home(i, L, f.p);
      f.s = -1;
      f.yaw = L.yaw;
    });
    this.pins = false;
  }
  private pins = false;
  /** where a foot stands when nothing is the matter */
  private home(i: number, L: Mind, o: V) {
    const s = i ? -1 : 1,
      k = this.legsK,
      x = s * (0.17 + 0.07 * this.hunts) * k,
      z = (i ? -0.05 : 0.06) * k + (this.seat ? 0.62 * this.seat : 0),
      c = Math.cos(L.yaw),
      q = Math.sin(L.yaw),
      p = L.root.position;
    o.set(p.x + x * c + z * q, p.y, p.z - x * q + z * c);
    const y = this.w.phys.ground(o.x, o.z, p.y + 0.3);
    if (Math.abs(y - p.y) < 0.45) o.y = y;
    return o;
  }
  private legsK = 0;
  step(dt: number, L: Mind) {
    dt = Math.min(dt, 0.1);
    const t = (this.t += dt),
      o = L.open,
      w = (a: number, b: number) => smooth(a, b, o),
      R = L.root,
      P = R.position;
    this.glow.visible = R.visible;
    if (!R.visible) return;
    const far = this.was.distanceToSquared(P) > 2.2;
    this.legsK = w(0.32, 0.8);
    if (far) this.settle(L);
    /* how fast it goes: what really happens to it, not what anybody says. A scene may push it about */
    a_.subVectors(P, this.was).setY(0).divideScalar(Math.max(dt, 1e-3));
    this.vel.lerp(a_, 1 - Math.exp(-9 * dt));
    this.was.copy(P);
    const v = this.vel.length(),
      run = smooth(2, 4, v),
      walk = clamp(v / 1.1),
      hunting = L.state === 'hunt' || (L.state === 'script' && L.hot > 0.6 && v > 1.2);
    this.st = damp(this.st, L.state === 'stun' ? 1 : 0, L.state === 'stun' ? 9 : 3, dt);
    this.hunts = damp(this.hunts, hunting ? 1 : 0, 3, dt);
    const st = this.st,
      hu = this.hunts,
      neckK = w(0.06, 0.5),
      lid = w(0.18, 0.5),
      coat = w(0.24, 0.68),
      legs = this.legsK,
      armK = [w(0.6, 1), w(0.48, 0.88)];
    /* the light goes down when it wakes, and comes up again under the hat */
    if (o > this.wasT + 0.0005 && o > 0.13 && this.wasT <= 0.13) this.wake = 0;
    this.wasT = o;
    this.wake += dt;
    // ---- acts
    this.actT += dt;
    if (LONG[this.act] && this.actT > LONG[this.act]!) this.act = '';
    const act = this.act,
      at = this.actT,
      beat = L.beat || '',
      bt = L.beatT || 0;
    this.seat = damp(this.seat, act === 'sit' ? 1 : 0, 2.2, dt);
    this.pk = damp(this.pk, act === 'peek' || beat === 'peer' ? 1 : 0, 1.9, dt);
    const tip = act === 'tip' ? smooth(0.75, 1.15, at) * smooth(2.7, 2.2, at) : 0,
      bow = act === 'bow' ? smooth(0.1, 0.9, at) * smooth(3.1, 2.2, at) : act === 'letgo' ? 0.4 * smooth(3.2, 3.8, at) * smooth(5, 4.4, at) : 0;
    // ---- how high the roof is: it is too tall for almost everything people build
    this.roofT -= dt;
    if (this.roofT <= 0) {
      this.roofT = 0.35;
      a_.set(P.x, P.y + 1.1, P.z);
      const h = this.w.phys.ray(a_, Y, 5);
      a_.x += Math.sin(L.yaw) * 0.8;
      a_.z += Math.cos(L.yaw) * 0.8;
      this.roofAt = Math.min(h, this.w.phys.ray(a_, Y, 5)) + 1.1;
    }
    this.roof = damp(this.roof, Math.min(this.roofAt, 6), 4, dt);
    const stoop = o < 0.1 ? 0 : clamp((3.42 - this.roof) / 1.2) * legs;
    // ---- where it looks
    this.gaze(dt, L, v);
    // ---- feet
    this.walk(dt, L, v, run);
    const inv = m_.copy(R.matrixWorld.compose(P, R.quaternion, R.scale)).invert();
    const F = this.feet.map((f) => new V3().copy(f.p).applyMatrix4(inv));
    /* folded up, the two halves are one post again, whatever the feet were doing */
    const shut = 1 - smooth(0.0, 0.22, legs);
    F.forEach((f) => f.multiplyScalar(1 - shut));
    // ---- the trunk
    this.dipV += (-170 * this.dip - 17 * this.dipV) * dt;
    this.dip += this.dipV * dt;
    const breath = Math.sin(t * 0.9) * coat;
    let hip =
      lerp(HIP, 2.02 - 0.27 * hu - 0.12 * run - 0.5 * st - 0.66 * stoop - 0.16 * bow - 0.3 * this.pk, legs) + 0.006 * breath - this.dip * legs;
    if (this.seat > 0.01) hip = lerp(hip, this.seatY + 0.1, this.seat);
    const lean = (i: number) => (this.feet[i].s < 0 ? 1 : 0.25 + 0.75 * Math.abs(this.feet[i].s * 2 - 1)),
      wl = lean(0),
      wr = lean(1),
      hx = legs * 0.5 * ((F[0].x * wl + F[1].x * wr) / (wl + wr)) * 0.9;
    this.hx = damp(this.hx, hx, 6, dt);
    const hz = legs * (0.1 * (F[0].z + F[1].z) - 0.05 * hu - 0.06 * bow - 0.1 * this.pk) - this.seat * 0.12;
    /* no leg is longer than it is */
    for (const f of F) {
      const d = Math.hypot(f.x - this.hx, f.z - hz);
      hip = Math.min(hip, f.y + Math.sqrt(Math.max(0.2, (HIP - 0.012 * legs) ** 2 - d * d)));
    }
    this.hipY = legs < 0.02 ? HIP : damp(this.hipY, hip, 16, dt);
    if (legs < 0.02) this.hx = 0;
    const O = new V3(this.hx, this.hipY, legs < 0.02 ? 0 : hz),
      p1 = legs * (0.04 + 0.2 * hu + 0.24 * run + 0.2 * stoop) + 0.3 * st + 0.5 * bow + 0.24 * this.pk - 0.1 * this.seat,
      p2 = coat * (0.14 + 0.2 * hu + 0.12 * run + 0.4 * stoop) + 0.55 * st + 0.38 * bow + 0.3 * this.pk + 0.2 * this.seat + 0.02 * breath,
      sway = -0.05 * (this.hx / 0.1) * walk * 0.5 + 0.03 * Math.sin(t * 0.37) * coat,
      twist = 0.16 * Math.sin((this.gait + 0.25) * TAU) * walk + clamp(this.phi, -0.7, 0.7) * 0.35 * coat,
      qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(p1 + p2, twist, sway, 'YXZ')),
      B = O.clone()
        .add(c_.set(sway * 0.4, Math.cos(p1), Math.sin(p1)).multiplyScalar(TRUNK * 0.48))
        .add(c_.set(sway * 0.6, Math.cos(p1 + p2 * 0.55), Math.sin(p1 + p2 * 0.55)).multiplyScalar(TRUNK * 0.52));
    // ---- the neck and the head
    const ph = this.phi,
      th = this.theta,
      up = new V3(),
      qh = new THREE.Quaternion(),
      qf = new THREE.Quaternion(),
      face = lid * (0.6 + 0.3 * hu + 0.25 * this.pk) * (1 - 0.6 * st) * (1 - 0.3 * tip),
      tilt = Math.max(0.05 * neckK, (PI / 2 - th) * face),
      roll = (beat === 'heed' || beat === 'count' ? 0.34 * smooth(0, 0.6, bt) : 0) + 0.05 * Math.sin(t * 0.63) * lid;
    qh.setFromEuler(new THREE.Euler(-tilt, ph, roll, 'YZX'));
    /* folded: the whole arm turns on the post, and bows a little */
    const pf = L.state === 'post' ? 0 : clamp(ph, -2.4, 2.4) * (1 - neckK),
      bend = L.state === 'post' ? 0 : 0.06 * smooth(0.03, 0.12, o) * (1 - neckK);
    this.swing = L.state === 'post' && o < 0.02 ? 0 : damp(this.swing, pf, 3, dt);
    qf.setFromEuler(new THREE.Euler(-bend, this.swing, 0, 'YZX'));
    qh.slerpQuaternions(qf, qh.clone(), lid);
    up.set(0, 1, 0).applyQuaternion(qh);
    const reach = lerp(0.74 + 0.5 * hu + 0.16 * run + 0.08 * smooth(0.3, 1.2, th), 1.5, stoop),
      T = B.clone().add(
        c_.set(Math.sin(ph) * reach, lerp(0.36 - 0.42 * hu - 0.1 * run - 0.08 * smooth(0.4, 1.3, th), -0.5, stoop), Math.cos(ph) * reach),
      );
    T.x += 0.05 * Math.sin(t * 0.71) * (1 - hu);
    T.y += 0.025 * Math.sin(t * 1.1);
    if (st > 0.01) T.lerp(c_.copy(B).add(d_.set(0.03 * Math.sin(t * 9), -0.12, 0.5)), st);
    if (this.pk > 0.01 && (this.at || beat === 'peer')) {
      /* it goes down to whatever it wants to look into, and stops an arm's length before it */
      d_.copy(act === 'peek' && this.at ? this.at : L.look).applyMatrix4(inv);
      c_.copy(d_).sub(B).setY(0).normalize();
      d_.addScaledVector(c_, -0.62).y += 0.22;
      d_.sub(B).clampLength(0, 1.75).add(B);
      T.lerp(d_, this.pk);
    }
    if (this.seat > 0.01) T.y -= 0.12 * this.seat;
    if (this.seat < 0.5 && stoop > 0.01) T.y = Math.min(T.y, this.roof - 0.52);
    this.head3.lerpVectors(this.head3, T, far ? 1 : 1 - Math.exp(-(6 + 6 * hu) * dt));
    const neck = PATH.len - TRUNK;
    if (this.head3.distanceTo(B) > neck * 0.97)
      this.head3
        .sub(B)
        .setLength(neck * 0.97)
        .add(B);
    // the neck from the hips through the collar to the hat
    const U = this.U;
    U[0].copy(O);
    U[1].lerpVectors(O, B, 0.5).addScaledVector(Z, -0.05 * p2);
    U[2].copy(B);
    /* It is iron: it bends, it does not get longer. A straight piece out of the collar, a round bow like that of the lamp, a straight piece into the hat; when the
       head reaches out there is nothing left for the straight pieces, and the bow gets flat */
    const H3 = this.head3;
    e_.set(0, 1, -0.2 + 0.5 * stoop)
      .normalize()
      .applyQuaternion(qb);
    const bow3 = (q: number) => {
      const a = q > 1 ? (q - 1) * neck * 0.6 : 0;
      a_.copy(B).addScaledVector(e_, a);
      b_.copy(H3).addScaledVector(up, a * 0.8);
      const h = 0.667 * Math.min(q, 1) * a_.distanceTo(b_);
      for (let i = 3; i < 20; i++) {
        const m = i - 2;
        if (m < 4) U[i].copy(B).lerp(a_, m / 4);
        else if (m > 14) U[i].copy(b_).lerp(H3, (m - 14) / 3);
        else {
          const k = (m - 4) / 10,
            j = 1 - k,
            x = j * j * j + 3 * j * j * k,
            y = 3 * j * k * k + k * k * k;
          U[i]
            .set(a_.x * x + b_.x * y, a_.y * x + b_.y * y, a_.z * x + b_.z * y)
            .addScaledVector(e_, 3 * j * j * k * h)
            .addScaledVector(up, 3 * j * k * k * h);
        }
      }
      let l = 0;
      for (let i = 3; i < 20; i++) l += U[i].distanceTo(U[i - 1]);
      return l;
    };
    let h0 = 0,
      h1 = 2;
    for (let n = 0; n < 12; n++) {
      const h = (h0 + h1) / 2;
      if (bow3(h) > neck) h1 = h;
      else h0 = h;
    }
    for (let i = 1; i < 20; i++) this.us[i] = this.us[i - 1] + U[i].distanceTo(U[i - 1]);
    const top = PATH.s[14] / PATH.len;
    for (let i = 0; i < NN; i++) {
      const k = i / (NN - 1),
        c = along(PATH.p, PATH.s, k, this.C[i]);
      /* above the post the arm turns; the iron goes round gently */
      if (this.swing || bend) c.applyAxisAngle(Y, this.swing * smooth(top - 0.1, top + 0.16, k)).y -= bend * 0.7 * Math.max(0, k - top);
      if (neckK > 0) c.lerp(along(U, this.us, k, c_), neckK);
    }
    for (let i = 0; i < NN; i++) {
      const b = this.bones.list[this.neck[i]],
        A = this.C[Math.max(0, i - 1)],
        D = this.C[Math.min(NN - 1, i + 1)],
        ra = this.bones.rest[this.neck[Math.max(0, i - 1)]],
        rd = this.bones.rest[this.neck[Math.min(NN - 1, i + 1)]];
      b.position.copy(this.C[i]);
      a_.subVectors(rd, ra).normalize();
      b_.subVectors(D, A).normalize();
      b.quaternion.setFromUnitVectors(a_, b_);
    }
    const sock = this.C[NN - 1],
      hang = new V3(0, -0.2036, -0.0036).applyQuaternion(qh).add(sock);
    // ---- hat, cage, light
    this.lift = damp(this.lift, tip, 9, dt);
    const hat = this.bones.list[this.hat],
      cg = this.bones.list[this.cage],
      k = lid;
    hat.position.copy(hang).addScaledVector(up, 0.15 * this.lift);
    hat.quaternion.copy(qh);
    if (this.lift > 0.001) hat.quaternion.multiply(q_.setFromAxisAngle(X, 0.3 * this.lift)).multiply(q_.setFromAxisAngle(Z, 0.16 * this.lift));
    cg.position.copy(hang).addScaledVector(up, -0.03 * k);
    cg.quaternion.copy(qh);
    cg.scale.set(lerp(0.4, 1, k), lerp(0.12, 1, k), lerp(0.4, 1, k));
    const core = new V3(0, lerp(-0.04, -0.115, k), 0).applyQuaternion(qh).add(hang);
    this.head.position.copy(core);
    this.head.quaternion.copy(qh);
    this.mote.forEach((m, i) => {
      const b = this.bones.list[m],
        e = t * 3.1 + 1.6 * Math.sin(t * 0.83);
      b.scale.setScalar(k > 0.9 ? 1 : 0.001);
      b.position
        .set(Math.sin(e) * 0.112, -0.115 + 0.055 * Math.sin(t * 2.3), Math.cos(e) * 0.112)
        .applyQuaternion(qh)
        .add(hang);
      b.quaternion
        .copy(qh)
        .multiply(q_.setFromAxisAngle(Y, e + PI / 2))
        .multiply(q_.setFromAxisAngle(Z, (i ? 1 : -1) * (0.3 + 0.9 * Math.abs(Math.sin(t * 23)))));
    });
    // ---- legs
    const pole = new V3(),
      kn = new V3(),
      df = new V3();
    this.leg.forEach((l, i) => {
      const s = i ? -1 : 1,
        a = new V3(s * 0.075 * legs, 0, 0).add(O),
        f = F[i];
      /* a stilt has no ankle: it rocks on the edge of its iron foot */
      const out = Math.hypot(f.x - a.x, f.z - a.z);
      f.y += 0.075 * Math.min(1, out / 1.9) * legs;
      pole.set(s * (0.3 + 0.9 * this.seat), 0.1, 1);
      joint(a, f, THIGH, KNEE, pole, kn);
      const T1 = this.bones.list[l.th],
        S1 = this.bones.list[l.sh],
        N1 = this.bones.list[l.pin];
      T1.position.copy(a);
      frame(df.subVectors(kn, a), Z, T1.quaternion);
      S1.position.copy(kn);
      frame(df.subVectors(f, kn), Z, S1.quaternion);
      N1.position.copy(kn).addScaledVector(X, s * 0.02);
      N1.quaternion.slerpQuaternions(T1.quaternion, S1.quaternion, 0.5);
      N1.scale.setScalar(lerp(0.001, 1, smooth(0.05, 0.4, legs)));
    });
    // ---- arms
    this.reachOut(dt, L, { B, qb, O, up, qh, hang, inv, armK, walk, run, st, hu, at, beat, bt, tip });
    // ---- the coat
    this.wear(dt, B, qb, O, coat, armK, F);
    // ---- light
    this.shine(dt, L, { core, hang, qh, up, lid, o, st });
    this.prints.step(dt);
  }
  private roofAt = 99;
  private hx = 0;
  private swing = 0;
  /** where it looks: nothing about it is quick, except when it has made up its mind */
  private gaze(dt: number, L: Mind, v: number) {
    const A = this.aimed,
      h = this.head3,
      free = L.state === 'search' && L.beat !== 'notice' && L.beat !== 'peer' && L.beat !== 'heed';
    let p = 0.34 * Math.sin(this.t * 0.8) + 0.3 * Math.sin(this.t * 0.31),
      q = 0.72 + 0.14 * Math.sin(this.t * 0.53),
      now = false;
    /* a place in the world: what the scene says, or whoever it is after */
    const to =
      this.act && this.at
        ? this.at
        : L.state === 'hunt' || L.state === 'lure'
          ? L.state === 'hunt' || !L.look.lengthSq()
            ? L.target
              ? a_.copy(L.target.position).setY(L.target.position.y + 1.1)
              : null
            : L.look
          : !free && L.look.lengthSq()
            ? L.look
            : null;
    if (L.state === 'post') p = q = 0;
    else if (to) {
      const P = L.root.position,
        s = this.root.scale.x;
      p = clamp(wrapA(Math.atan2(to.x - P.x, to.z - P.z) - L.yaw), -1.9, 1.9);
      q = clamp(Math.atan2(P.y + h.y * s - to.y, Math.max(0.6, Math.hypot(to.x - P.x, to.z - P.z) - 0.5)), -0.4, 1.45);
      now = true;
    } else if (L.beat === 'lost') {
      p = 1.2 * Math.sin((L.beatT || 0) * 2.6);
      q = 0.3;
      now = true;
    }
    if (v > 0.4 && !to) p *= 0.6;
    const quick = L.state === 'hunt' || L.beat === 'lost' || L.beat === 'peer';
    /* it lets a second pass before it turns its head after you: you are meant to think that you were wrong */
    if (Math.abs(wrapA(p - A.phi)) + Math.abs(q - A.theta) > 0.13 || A.wait > 0) {
      A.wait += dt;
      if (quick || !now || A.wait > (L.state === 'lure' ? 1.05 : 0.45)) {
        A.phi = p;
        A.theta = q;
        if (A.wait > (L.state === 'lure' ? 1.9 : 1.1)) A.wait = 0;
      }
    } else if (!now) {
      A.phi = p;
      A.theta = q;
    }
    const k = quick ? 7 : L.state === 'lure' ? 1.7 : 2.6;
    this.phi = dampA(this.phi, A.phi, k, dt);
    this.theta = damp(this.theta, A.theta, k, dt);
  }
  /** feet that stand where they were put. The iron goes up, over, waits a hand's breadth above the ground, and then it is set down very carefully */
  private walk(dt: number, L: Mind, v: number, run: number) {
    const k = this.legsK,
      P = L.root.position,
      /* one whole step, left and right, in meters */ cyc = 2.45 + 1.45 * run,
      was = this.gait;
    this.rested += dt;
    if (k < 0.02) {
      this.feet.forEach((f, i) => {
        this.home(i, L, f.p);
        f.s = -1;
      });
      return;
    }
    if (v > 0.16) this.gait += (v * dt) / cyc;
    else this.gait = Math.floor(this.gait) + 0.98;
    const go = (f: Foot, T: number) => {
      f.s = 0;
      f.T = T;
      f.from.copy(f.p);
      this.rested = 0;
    };
    const h = new V3();
    this.feet.forEach((f, i) => {
      const c = this.gait + i * 0.5,
        o = this.feet[1 - i];
      this.home(i, L, h);
      if (f.s < 0) {
        const off = Math.hypot(f.p.x - h.x, f.p.z - h.z);
        if (v > 0.16) {
          if (Math.floor(c) !== Math.floor(was + i * 0.5) || off > 1.35) go(f, clamp((0.45 * cyc) / v, 0.24, 1.35));
        } else if (
          o.s < 0 &&
          this.rested > 0.12 &&
          off > (k < 0.9 ? 0.09 : 0.24) &&
          off >= Math.hypot(o.p.x - this.home(1 - i, L, d_).x, o.p.z - d_.z) - 0.01
        )
          go(f, 0.62);
      }
      if (f.s < 0) return;
      f.s += dt / f.T;
      const left = Math.max(0, 1 - f.s) * f.T;
      /* it will be put down half a step ahead of where the body is by then */
      f.to.copy(h).addScaledVector(this.vel, left);
      if (v > 0.16) f.to.addScaledVector(this.vel, (0.275 * cyc) / v);
      const y = this.w.phys.ground(f.to.x, f.to.z, P.y + 0.3);
      f.to.y = Math.abs(y - P.y) < 0.45 ? y : P.y;
      const s = clamp(f.s),
        x = lerp(smooth(0.06, 0.78, s), smooth(0, 1, s), run),
        up = lerp(0.15, 0.36, clamp(v / 1.1)) + 0.12 * run,
        wait = 0.3 * (1 - run);
      f.p.lerpVectors(f.from, f.to, x);
      f.p.y += up * (smooth(0, 0.3, s) - (1 - wait) * smooth(0.5, 0.76, s) - wait * smooth(0.87, 1, s));
      f.yaw = dampA(f.yaw, L.yaw, 9, dt);
      if (f.s >= 1) {
        f.s = -1;
        f.p.copy(f.to);
        f.yaw = L.yaw;
        this.dipV += 0.55 + 0.5 * run;
        L.onStep?.(f.p);
        this.prints.add(f.p, L.yaw, i ? -1 : 1);
      }
    });
  }
  /** where the hands go */
  private reachOut(
    dt: number,
    L: Mind,
    s: {
      B: V;
      qb: Q;
      O: V;
      up: V;
      qh: Q;
      hang: V;
      inv: THREE.Matrix4;
      armK: number[];
      walk: number;
      run: number;
      st: number;
      hu: number;
      at: number;
      beat: string;
      bt: number;
      tip: number;
    },
  ) {
    const { B, qb, O, armK, walk, run, hu, at, beat, bt } = s,
      t = this.t,
      act = this.act,
      look = new V3(Math.sin(this.phi), 0, Math.cos(this.phi)),
      cage = new V3(0, -0.13, 0).applyQuaternion(s.qh).add(s.hang);
    /* one knock for every number, on the bars of its own cage */
    if (L.nod && L.nod > 0.9) this.tap = 1;
    if (beat === 'count') {
      const n = (bt - 0.5) / 0.9,
        f = n - Math.floor(n);
      if (n >= 0 && n < 3 && f < dt / 0.9 + 1e-3) this.tap = 1;
    }
    this.tap = Math.max(0, this.tap - dt * 5);
    this.arms.forEach((A, i) => {
      const k = i ? -1 : 1,
        S = new V3(k * 0.2, -0.11, 0.0).applyQuaternion(qb).add(B),
        p = new V3(),
        f = new V3(0, -1, 0.12),
        n = new V3(-k, 0, 0.1),
        el = new V3(k * 0.45, 0, -1);
      let g = GRIPS.relax,
        q = 6;
      const swing = Math.sin((this.gait + (i ? 0.5 : 0) + 0.25) * TAU) * walk * (1 - run);
      p.copy(S).add(c_.set(k * 0.11, -1.62, 0.16 + 0.26 * swing));
      if (L.state === 'search' && !beat && !i) p.x -= k * 0.02;
      else if ((L.state === 'search' || beat === 'lost') && i) {
        /* the right hand goes ahead, low, as if there were a dog */
        p.copy(B).add(c_.set(k * 0.3 + look.x * 0.4, -1.05 + 0.05 * Math.sin(t * 1.7), 0.72 + 0.12 * Math.sin(t * 1.1)));
        f.set(look.x * 0.5, -0.25, 1);
        n.set(0, -1, -0.2);
        el.set(k, -0.4, -0.4);
        g = GRIPS.feel;
      }
      if (hu > 0.02) {
        const e = Math.sin((this.gait + (i ? 0.5 : 0)) * TAU);
        c_.copy(B).add(d_.set(k * 0.36 + look.x * 0.3, -0.5 + 0.1 * e, 1.02 + 0.3 * e * clamp(this.vel.length() / 2)));
        p.lerp(c_, hu);
        f.lerp(d_.set(look.x * 0.4 - k * 0.12, -0.12, 1), hu);
        n.lerp(d_.set(-k * 0.25, -1, 0.1), hu);
        el.lerp(d_.set(k, -0.35, -0.2), hu);
        if (hu > 0.5) g = GRIPS.feel;
        q = 9;
      }
      if (beat === 'count' || beat === 'heed') {
        if (i) {
          p.copy(cage)
            .add(c_.set(-0.3, -0.36, 0.14))
            .addScaledVector(c_.set(0.6, 0.5, -0.1), 0.05 * this.tap);
          f.set(0.42, 0.85, -0.1);
          n.set(0.75, -0.4, -0.35);
          el.set(-1, -0.7, 0);
          g = GRIPS.tap;
          q = 11;
        } else {
          p.copy(B).add(c_.set(-0.06, -0.92, 0.42));
          f.set(-1, -0.1, 0.1);
          n.set(0, 0.3, -1);
          el.set(1, -0.5, -0.2);
          g = GRIPS.fold;
        }
      }
      if (act === 'wait') {
        /* one hand over the other, like somebody who holds a door for a living */
        p.copy(B).add(c_.set(k * 0.09, -1.16 + (i ? 0.03 : 0), 0.4 + (i ? 0.045 : 0)));
        f.set(-k * 0.75, -0.7, 0.1);
        n.set(-k * 0.15, 0.1, -1);
        el.set(k, -0.2, -0.3);
        g = GRIPS.fold;
      } else if (act === 'tip' && i) {
        const e = smooth(0, 0.7, at) * smooth(3.3, 2.6, at);
        d_.set(-0.17, 0.0, 0.17)
          .applyQuaternion(s.qh)
          .add(s.hang)
          .addScaledVector(s.up, 0.15 * s.tip);
        c_.set(-0.17, -0.32, 0.13).add(d_);
        p.lerp(c_, e);
        f.lerp(d_.set(0.35, 0.9, -0.1), e);
        n.lerp(d_.set(0.4, -0.05, -0.9), e);
        el.lerp(d_.set(-1, -0.7, 0.1), e);
        if (e > 0.5) g = GRIPS.pinch;
        q = 10;
      } else if (act === 'bow') {
        const e = smooth(0, 0.7, at) * smooth(3.1, 2.4, at);
        c_.copy(O).add(i ? d_.set(0.12, 0.34, 0.3) : d_.set(0.86, 0.42, 0.05));
        p.lerp(c_, e);
        f.lerp(i ? d_.set(1, -0.1, 0.2) : d_.set(1, -0.25, 0.3), e);
        n.lerp(i ? d_.set(0.1, 0.1, -1) : d_.set(0, 0.7, 0.8), e);
        el.lerp(d_.set(k, -0.5, -0.4), e);
        g = GRIPS.flat;
      } else if (act === 'sit') {
        const kn = this.bones.list[this.leg[i].sh].position;
        p.copy(kn).add(c_.set(k * 0.02, 0.14, -0.14));
        f.set(-k * 0.15, -0.45, 1);
        n.set(0, -1, -0.35);
        el.set(k, 0, -0.5);
      } else if (this.pk > 0.05 && i) {
        /* one hand on the frame, so as not to lean on the glass */
        c_.copy(this.head3).add(d_.set(-0.46, 0.24, 0.42));
        p.lerp(c_, this.pk);
        f.lerp(d_.set(0.1, 1, 0.25), this.pk);
        n.lerp(d_.set(0, 0, 1), this.pk);
        el.lerp(d_.set(-1, -0.6, 0), this.pk);
        g = GRIPS.feel;
      }
      const give = act === 'offer' || act === 'letgo' ? 1 : L.hot < 0.4 ? smooth(0, 0.4, L.reachK) : 0;
      if (give && i) {
        /* the hand it holds out: low, open, and in no hurry at all. One finger says: come */
        const e = act === 'offer' ? smooth(0, 1.2, at) : act === 'letgo' ? smooth(3.6, 2.4, at) : give;
        c_.copy(B).add(d_.set(-0.1 + look.x * 0.95, -1.28, 0.2 + 0.95 * look.z));
        p.lerp(c_, e);
        f.lerp(d_.set(look.x, -0.22, look.z), e);
        n.lerp(d_.set(0.1, 1, 0.12), e);
        el.lerp(d_.set(-0.6, -0.8, -0.5), e);
        g = act === 'letgo' && at > 0.6 ? GRIPS.flat : GRIPS.relax;
      } else if (give) {
        c_.copy(O).add(d_.set(0.04, 0.12, -0.3));
        p.lerp(c_, give);
        f.lerp(d_.set(-0.7, -0.7, 0), give);
        n.lerp(d_.set(0.2, 0, -1), give);
        el.lerp(d_.set(1, 0, -0.6), give);
      } else if (L.reachK > 0 && L.hot >= 0.4) {
        /* and this is how it takes */
        d_.copy(L.look.lengthSq() ? L.look : c_.set(0, 0, 1.6).applyMatrix4(this.root.matrixWorld))
          .applyMatrix4(s.inv)
          .sub(S)
          .clampLength(0, 1.72);
        p.lerp(
          c_
            .copy(S)
            .add(d_)
            .addScaledVector(X, k * 0.16),
          L.reachK,
        );
        f.lerp(d_.normalize(), L.reachK);
        n.lerp(c_.set(-k, -0.5, 0), L.reachK);
        g = GRIPS.feel;
        q = 14;
      }
      if (s.st > 0.02) {
        /* a bell: both hands round its light, as if it could blow out */
        c_.set(k * 0.165, -0.42, 0.07)
          .applyQuaternion(s.qh)
          .add(s.hang);
        c_.x += 0.012 * Math.sin(t * 31 + i * 2);
        p.lerp(c_, s.st);
        f.lerp(d_.copy(s.up).addScaledVector(X, -k * 0.22), s.st);
        n.lerp(d_.set(-k, 0.05, -0.32), s.st);
        el.lerp(d_.set(k, -0.9, 0.2), s.st);
        g = GRIPS.cup;
        q = 13;
      }
      A.grip = g;
      /* they come out of the coat last */
      const e = armK[i];
      if (e < 0.995) {
        c_.copy(B).add(d_.set(0, -1.25, 0.06));
        p.lerp(c_, 1 - smooth(0.1, 1, e));
      }
      const m = 1 - Math.exp(-q * dt);
      if (e < 0.03) {
        A.p.copy(p);
        A.f.copy(f).normalize();
        A.n.copy(n).normalize();
        A.el.copy(el);
      } else {
        A.p.lerp(p, m);
        A.f.lerp(f.normalize(), m).normalize();
        A.n.lerp(n.normalize(), m).normalize();
        A.el.lerp(el, m);
      }
      const now = A.now,
        mg = 1 - Math.exp(-9 * dt);
      now.s = lerp(now.s, g.s, mg);
      for (let a = 0; a < 3; a++) {
        now.t[a] = lerp(now.t[a], g.t[a], mg);
        for (let b = 0; b < 4; b++) now.c[b][a] = lerp(now.c[b][a], g.c[b][a], mg);
      }
      this.fingers(i, A, e, S, give && i ? 1 : 0);
    });
  }
  private el = [new V3(), new V3()];
  private sh = [new V3(), new V3()];
  private wr = [new V3(), new V3()];
  private fingers(i: number, A: Arm, e: number, S: V, come: number) {
    const H = this.hand[i],
      bn = this.bones.list,
      k = i ? -1 : 1,
      t = this.t,
      z = e < 0.03 ? 0.001 : lerp(0.5, 1, e);
    /* no arm is longer than it is either */
    const p = this.wr[i].copy(A.p);
    c_.subVectors(p, S);
    if (c_.length() > UP + LO - 0.02) p.copy(S).add(c_.setLength(UP + LO - 0.02));
    this.sh[i].copy(S);
    joint(S, p, UP, LO, A.el, this.el[i]);
    const q = frame(A.f, A.n, r_).clone();
    bn[H.h].position.copy(p);
    bn[H.h].quaternion.copy(q);
    bn[H.h].scale.setScalar(z);
    const v = new V3();
    H.f.forEach((ids, j) => {
      const [x, a, m] = FINGER[j],
        c = A.now.c[j],
        idle = 0.05 * Math.sin(t * (0.8 + j * 0.13) + i * 2 + j * 1.3),
        call = come && !j ? 0.7 * Math.pow(Math.max(0, Math.sin(t * 1.5)), 3) : 0,
        qa = q
          .clone()
          .multiply(q_.setFromAxisAngle(Z, k * A.now.s * (1.5 - j)))
          .multiply(q_.setFromAxisAngle(X, -c[0] - idle - call * 0.5));
      const b0 = bn[ids[0]],
        b1 = bn[ids[1]],
        b2 = bn[ids[2]];
      b0.position
        .copy(
          v
            .set(k * x, -PALM, 0)
            .multiplyScalar(z)
            .applyQuaternion(q),
        )
        .add(p);
      b0.quaternion.copy(qa);
      b1.position.copy(v.set(0, -a * z, 0).applyQuaternion(qa)).add(b0.position);
      qa.multiply(q_.setFromAxisAngle(X, -c[1] - idle - call));
      b1.quaternion.copy(qa);
      b2.position.copy(v.set(0, -m * z, 0).applyQuaternion(qa)).add(b1.position);
      qa.multiply(q_.setFromAxisAngle(X, -c[2] - call * 0.6));
      b2.quaternion.copy(qa);
      for (const b of [b0, b1, b2]) b.scale.setScalar(z);
    });
    const T = A.now.t,
      qt = q
        .clone()
        .multiply(q_.setFromAxisAngle(Z, k * T[0]))
        .multiply(q_.setFromAxisAngle(X, -T[1])),
      [t0, t1] = H.t.map((j) => bn[j]);
    t0.position
      .copy(
        v
          .set(k * 0.034, -0.035, 0.006)
          .multiplyScalar(z)
          .applyQuaternion(q),
      )
      .add(p);
    t0.quaternion.copy(qt);
    t1.position.copy(v.set(0, -THUMB[0] * z, 0).applyQuaternion(qt)).add(t0.position);
    t1.quaternion.copy(qt.multiply(q_.setFromAxisAngle(X, -T[2])).multiply(q_.setFromAxisAngle(Z, -k * T[2] * 0.6)));
    t0.scale.setScalar(z);
    t1.scale.setScalar(z);
  }
  /** seventeen strips of oilskin and a cape, hung on the shoulders; the rest is gravity, and what the legs do to it */
  private wear(dt: number, B: V, qb: Q, O: V, k: number, armK: number[], F: V[]) {
    const on = k > 0.004;
    this.cloth.visible = on;
    if (!on) {
      this.pins = false;
      return;
    }
    const W = this.root.matrixWorld,
      env = this.w.env as any,
      deep = !!env.deep,
      wind = env.interior ? 0.1 : (env.wind ?? 1),
      floor = this.root.position.y + 0.03,
      first = !this.pins,
      grow = Math.max(0.05, k),
      t = this.t,
      knees = this.leg.map((l) => this.bones.list[l.sh].position);
    this.pins = true;
    const n = first ? 40 : clamp(Math.ceil(dt / 0.021), 1, 4),
      h = first ? 0.02 : dt / n,
      g = (deep ? 0.8 : 9.5) * h * h,
      drag = Math.exp(-(deep ? 3.4 : 2.6) * h),
      v = new V3(),
      r = new V3(),
      ax = new V3(),
      far = E.cam ? E.cam.position.distanceToSquared(this.root.position) > 1600 : false;
    // the three points on the collar and the shoulders go with the body
    const pin = (s: Strip) => {
      const up = s.cape ? 0.028 : 0;
      for (let j = 0; j < FREE; j++) {
        const rx = [0.095, 0.21, 0.3][j] + up,
          rz = [0.09, 0.14, 0.185][j] + up;
        v.set(Math.sin(s.a) * rx * grow, [0.045, -0.035, -0.15][j] + up * 0.6, Math.cos(s.a) * rz * grow)
          .applyQuaternion(qb)
          .add(B)
          .applyMatrix4(W);
        s.p[j].copy(v);
        s.q[j].copy(v);
      }
    };
    const yaw = q_.setFromAxisAngle(Y, this.root.rotation.y).clone();
    for (let m = 0; m < (far && !first ? 1 : n); m++)
      for (const s of this.strips) {
        pin(s);
        const N = s.p.length,
          seg = ((s.len - 0.36) / (N - FREE)) * lerp(0.12, 1, k);
        for (let j = FREE; j < N; j++) {
          const p = s.p[j],
            q = s.q[j],
            d = 0.15 + (j - FREE + 1) * seg;
          if (first) {
            p.copy(s.p[j - 1]).y -= seg;
            q.copy(p);
          }
          v.subVectors(p, q)
            .multiplyScalar(drag)
            .clampLength(0, 6 * h);
          q.copy(p);
          p.add(v);
          p.y -= g;
          const f = j / N;
          p.x += wind * h * h * f * (2.4 * Math.sin(t * 1.3 + s.a * 2) + 1.4 * Math.sin(t * 3.1 + s.a * 5));
          p.z += wind * h * h * f * (2.1 * Math.sin(t * 1.1 + s.a * 3 + 1) + 1.3 * Math.sin(t * 2.7 + s.a * 4));
          if (deep) p.y += 0.5 * h * h * Math.sin(t * 0.8 + s.a * 2 + j);
          /* the cut of the coat: it wants to hang round the body, wide at the hem */
          const [fx, fz] = FALL(d + (s.cape ? -0.1 : 0)),
            more = s.cape ? 0.05 : 0;
          r.set(Math.sin(s.a) * (fx + more) * grow, 0, Math.cos(s.a) * (fz + more) * grow);
          ax.lerpVectors(B, O, clamp(d / 0.9));
          if (d > 0.9) ax.set(O.x, 0, O.z);
          r.add(ax).setY(0).applyMatrix4(W);
          p.x += (r.x - p.x) * (s.cape ? 0.07 : 0.045);
          p.z += (r.z - p.z) * (s.cape ? 0.07 : 0.045);
        }
        for (let it = 0; it < 2; it++)
          for (let j = FREE; j < N; j++) {
            const a = s.p[j - 1],
              b = s.p[j];
            v.subVectors(b, a);
            const l = v.length() || 1e-4,
              e = (l - seg) / l;
            if (j === FREE) b.addScaledVector(v, -e);
            else {
              a.addScaledVector(v, e * 0.4);
              b.addScaledVector(v, -e * 0.6);
            }
          }
        /* the stilts push it aside */
        if (!s.cape)
          for (let j = FREE + 1; j < N; j++) {
            const p = s.p[j];
            for (let i = 0; i < 2; i++)
              for (const up of [true, false]) {
                const a = up ? O : knees[i],
                  b = up ? knees[i] : F[i];
                c_.copy(a).applyMatrix4(W);
                d_.copy(b).applyMatrix4(W).sub(c_);
                const u = clamp(e_.subVectors(p, c_).dot(d_) / (d_.lengthSq() || 1));
                e_.addScaledVector(d_, -u);
                const l = e_.length();
                if (l < 0.1 && l > 1e-4) p.addScaledVector(e_, (0.1 - l) / l);
              }
            if (p.y < floor) p.y = floor;
          }
      }
    // ---- and now as cloth
    const inv = m_.copy(W).invert(),
      cp = this.cp,
      qi = q_.copy(yaw).invert().clone();
    let id = 0;
    const T = new V3(),
      out = new V3();
    for (const s of this.strips) {
      const N = s.p.length,
        nv = s.cape ? VC : VS;
      let q = this.coatAt[id++] * 3;
      for (let j = 0; j <= nv; j++) {
        const y = j / nv,
          f = y * (N - 1),
          a = Math.min(N - 2, Math.floor(f)),
          e = f - a;
        v.lerpVectors(s.p[a], s.p[a + 1], e);
        /* a curve through the points instead of corners */
        if (a > 0 && a < N - 2) {
          v.addScaledVector(
            r
              .copy(s.p[a])
              .multiplyScalar(2)
              .sub(s.p[a - 1])
              .sub(s.p[a + 1]),
            0.5 * e * (1 - e) * (1 - e),
          );
          v.addScaledVector(
            r
              .copy(s.p[a + 1])
              .multiplyScalar(2)
              .sub(s.p[a])
              .sub(s.p[a + 2]),
            0.5 * e * e * (1 - e),
          );
        }
        v.applyMatrix4(inv);
        out.set(Math.sin(s.a), 0, Math.cos(s.a));
        if (f < FREE) out.applyQuaternion(qb);
        T.set(out.z, 0, -out.x);
        const d = y * s.len,
          [fx, fz] = FALL(d),
          round = (f < 1 ? 0.095 : f < 2 ? lerp(0.095, 0.24, f - 1) : (fx + fz) / 2 + 0.03) * TAU,
          wide = round * s.wide * grow * (1 - (s.cape ? 0.1 : 0.22) * y);
        for (let i = 0; i <= US; i++) {
          const u = i / US - 0.5,
            rag = y > 0.8 ? 0.13 * (noise2(u * 6 + s.tear, 3) - 0.35) * smooth(0.8, 1, y) : 0,
            fold = 0.014 * Math.sin(u * 8 + s.tear + y * 3) * smooth(0.1, 0.5, y) - 0.09 * u * u * (0.5 + y);
          cp[q++] = v.x + T.x * u * wide + out.x * fold;
          cp[q++] = v.y + rag * s.len * 0.6 + T.y * u * wide;
          cp[q++] = v.z + T.z * u * wide + out.z * fold;
        }
      }
    }
    void qi;
    // the sleeves
    for (let i = 0; i < 2; i++) {
      let q = this.coatAt[id++] * 3;
      const e = armK[i],
        S = this.sh[i],
        El = this.el[i],
        Wr = this.wr[i],
        z = e < 0.03 ? 0.001 : lerp(0.35, 1, e);
      d_.subVectors(Wr, El).normalize();
      for (let j = 0; j <= SV; j++) {
        const y = (j / SV) * 0.955;
        /* round the elbow in a curve */
        const f = y * (UP + LO);
        if (f < UP) v.lerpVectors(S, El, f / UP);
        else v.lerpVectors(El, Wr, (f - UP) / LO);
        const near = 1 - Math.min(1, Math.abs(f - UP) / 0.16);
        if (near > 0) v.lerp(r.lerpVectors(S, Wr, 0.5), 0.1 * near * near);
        (f < UP ? c_.subVectors(El, S) : c_.subVectors(Wr, El)).normalize();
        if (near > 0) c_.lerp(r.subVectors(Wr, S).normalize(), 0.5 * near).normalize();
        T.crossVectors(c_, Math.abs(c_.y) > 0.95 ? Z : Y).normalize();
        out.crossVectors(T, c_).normalize();
        const R =
          z *
          (0.082 - 0.03 * smooth(0, 0.35, y) + 0.012 * Math.exp(-(((f - UP) / 0.11) ** 2)) + 0.012 * smooth(0.8, 0.955, y)) *
          (1 + 0.07 * Math.sin(y * 60) * (0.3 + near + smooth(0.75, 0.9, y)));
        for (let a = 0; a <= SU; a++) {
          const b = (a / SU) * TAU,
            m = R * (1 + 0.05 * Math.sin(b * 3 + y * 9));
          cp[q++] = v.x + (T.x * Math.cos(b) + out.x * Math.sin(b)) * m;
          cp[q++] = v.y + (T.y * Math.cos(b) + out.y * Math.sin(b)) * m;
          cp[q++] = v.z + (T.z * Math.cos(b) + out.z * Math.sin(b)) * m;
        }
      }
    }
    // the collar stands up, open in front
    let q = this.coatAt[id++] * 3;
    for (let j = 0; j <= 4; j++)
      for (let i = 0; i <= 20; i++) {
        const a = lerp(0.42, TAU - 0.42, i / 20),
          y = j / 4,
          R = (0.092 + 0.075 * y - 0.02 * y * y) * grow;
        v.set(Math.sin(a) * R * 1.1, 0.02 + 0.2 * y * grow * (1 - 0.3 * Math.max(0, Math.cos(a))), Math.cos(a) * R - 0.012 * y)
          .applyQuaternion(qb)
          .add(B);
        cp[q++] = v.x;
        cp[q++] = v.y;
        cp[q++] = v.z;
      }
    // and it is dark inside
    q = this.coatAt[id++] * 3;
    for (let j = 0; j <= 5; j++) {
      const y = j / 5;
      ax.lerpVectors(B, O, y);
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * TAU,
          R = lerp(0.085, 0.15, smooth(0, 0.4, y)) * (1 - 0.25 * smooth(0.7, 1, y)) * grow;
        v.set(Math.sin(a) * R * 1.25, 0, Math.cos(a) * R * 0.85)
          .applyQuaternion(qb)
          .add(ax);
        cp[q++] = v.x;
        cp[q++] = v.y;
        cp[q++] = v.z;
      }
    }
    this.normals();
    (this.cloth.geometry.attributes.position as any).needsUpdate = true;
    (this.cloth.geometry.attributes.normal as any).needsUpdate = true;
  }
  private normals() {
    const p = this.cp,
      n = this.cn,
      ix = this.cloth.geometry.index!.array;
    n.fill(0);
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3,
        b = ix[i + 1] * 3,
        c = ix[i + 2] * 3,
        ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2],
        vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const k of [a, b, c]) {
        n[k] += x;
        n[k + 1] += y;
        n[k + 2] += z;
      }
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l;
      n[i + 1] /= l;
      n[i + 2] /= l;
    }
  }
  /** the light, everything round it, and what it does to the ground */
  private shine(dt: number, L: Mind, s: { core: V; hang: V; qh: Q; up: V; lid: number; o: number; st: number }) {
    const l = this.light,
      { lid, o } = s,
      W = this.root.matrixWorld,
      t = this.t,
      calm = !!(E as any).pool?.steady,
      open = smooth(0.1, 0.6, o),
      /* it goes down to a glow while it wakes, flutters once, and is there again. Never quicker than three times a second */
      wk = this.wake,
      dim =
        wk < 1.7
          ? 1 - 0.74 * smooth(0, 0.22, wk) * smooth(1.7, 1.0, wk) - (calm ? 0 : 0.2 * Math.max(0, Math.sin(wk * 15)) * smooth(0.9, 0.3, wk))
          : 1,
      hurt = calm ? 0.55 : 0.5 + 0.32 * Math.sin(t * 12) * Math.sin(t * 4.1),
      fl = lerp(1, 0.97 + 0.03 * Math.sin(t * 13) * Math.sin(t * 7), open) * lerp(1, hurt, s.st) * dim * (1 + 0.4 * (L.nod || 0)),
      hot = L.hot * open,
      k = fl * L.bright;
    this.lamp.tick(dt);
    const am = new THREE.Color(),
      white = new THREE.Color('#dfeeff');
    // the enamel goes with the hat, the bulb with the cage
    const lit = this.lamp.lit.geometry,
      A = lit.getAttribute('position') as THREE.BufferAttribute,
      C = lit.getAttribute('aC') as THREE.BufferAttribute,
      hat = this.bones.list[this.hat],
      near = E.cam ? E.cam.position.distanceTo(a_.copy(s.core).applyMatrix4(W)) : 9,
      /* seen from close by it is a light in a cage, not a white hole */
      cap = lerp(1, lerp(0.2, 0.5, smooth(2, 9, near)), lid);
    for (let i = 0; i < A.count; i++) {
      const x = this.litRest[i * 3],
        y = this.litRest[i * 3 + 1],
        z = this.litRest[i * 3 + 2],
        bulb = Math.hypot(x, y - 3.59, z - 0.71) < 0.096;
      if (bulb)
        c_.set(x, y - 3.59, z - 0.71)
          .multiplyScalar(lerp(1, 0.86, lid))
          .applyQuaternion(s.qh)
          .add(s.core);
      else
        c_.set(x, y - 3.63, z - 0.71)
          .applyQuaternion(hat.quaternion)
          .add(hat.position);
      c_.applyMatrix4(W);
      A.setXYZ(i, c_.x, c_.y, c_.z);
      const m = k * (bulb ? cap : lerp(1, lerp(0.24, 0.6, smooth(1.5, 9, near)) * (1.75 - 4.6 * Math.hypot(x, z - 0.71)), lid)),
        w = hot * 0.85,
        r = this.litC[i * 3],
        g = this.litC[i * 3 + 1],
        b = this.litC[i * 3 + 2],
        e = Math.max(r, g, b);
      C.setXYZ(i, lerp(r, e * white.r, w) * m, lerp(g, e * white.g, w) * m, lerp(b, e * white.b, w) * m);
    }
    A.needsUpdate = C.needsUpdate = true;
    // halo, and the pool of light where the lamp points
    const core = new V3().copy(s.core).applyMatrix4(W),
      down = new V3(0, -1, 0).applyQuaternion(s.qh).transformDirection(W),
      q = this.lamp.quads.geometry,
      qp = q.getAttribute('aP') as THREE.BufferAttribute,
      qs = q.getAttribute('aS') as THREE.BufferAttribute,
      qc = q.getAttribute('aC') as THREE.BufferAttribute,
      qt = q.getAttribute('aT') as THREE.BufferAttribute,
      ph = this.w.phys,
      py = this.root.position.y;
    for (let i = 0; i < qp.count; i++) {
      const pool = this.quadS[i * 4 + 1] > 0.6,
        r = this.quadC[i * 3],
        g = this.quadC[i * 3 + 1],
        b = this.quadC[i * 3 + 2],
        e = Math.max(r, g, b);
      am.setRGB(lerp(r, e * white.r, hot), lerp(g, e * white.g, hot), lerp(b, e * white.b, hot));
      qc.setXYZ(i, am.r, am.g, am.b);
      if (!pool) {
        qp.setXYZ(i, core.x, core.y, core.z);
        qs.setX(i, this.quadS[i * 4] * (1 + 0.5 * hot));
        qs.setZ(i, this.quadS[i * 4 + 2] * k * lerp(1, lerp(0.3, 1, smooth(1.4, 7, near)), lid));
      } else {
        const drop = Math.max(0.4, core.y - py),
          far = Math.min(4.5, (drop * Math.hypot(down.x, down.z)) / Math.max(0.12, -down.y)),
          hl = Math.hypot(down.x, down.z) || 1,
          x = core.x + (down.x / hl) * far,
          z = core.z + (down.z / hl) * far,
          y = ph.ground(x, z, py + 0.4);
        qp.setXYZ(i, x, (Math.abs(y - py) < 1.2 ? y : py) + 0.03, z);
        const h = ph.height,
          c = 0.8;
        qt.setXY(i, clamp((h(x + c, z) - h(x - c, z)) / (2 * c), -0.6, 0.6), clamp((h(x, z + c) - h(x, z - c)) / (2 * c), -0.6, 0.6));
        qs.setZ(i, this.quadS[i * 4 + 2] * k * lerp(1, 0.75, smooth(1, 4, far)));
      }
    }
    qp.needsUpdate = qs.needsUpdate = qc.needsUpdate = qt.needsUpdate = true;
    // a lamp's light falls straight down, this one goes where it looks
    const cg = this.lamp.cone.geometry,
      cs = cg.getAttribute('aS') as THREE.BufferAttribute,
      cq = cg.getAttribute('aP') as THREE.BufferAttribute;
    cq.setXYZ(0, core.x, core.y, core.z);
    cs.setW(0, this.coneS[3] * k * (1 - lid));
    cq.needsUpdate = cs.needsUpdate = true;
    this.beam.visible = lid > 0.01;
    this.beam.position.copy(s.core);
    this.beam.quaternion.copy(s.qh);
    const u = (this.beam.material as any).uniforms;
    u.uC.value.setRGB(this.coneC[0], this.coneC[1], this.coneC[2]).lerp(white, hot * 0.9);
    u.uI.value = 0.17 * k * lid * lerp(0.4, 1, smooth(1.5, 6, near));
    // and the real one
    l.i = lerp(this.baseI, 40 + 26 * hot, open) * k;
    l.c.setStyle('#ffae5a').lerp(white, hot);
    l.p.copy(core).addScaledVector(down, lerp(0.25, 0.55, open));
    this.self.uCore.value.copy(core);
    this.self.uLit.value.copy(l.c).multiplyScalar(1.5 * k * lid);
  }
}
const US = 4,
  VS = 14,
  VC = 7,
  SU = 11,
  SV = 18;

/** half moons of lake water: what is left of it on a sidewalk. Two of them, side by side, make the ring where a lamp stood */
class Prints {
  m: THREE.Mesh;
  private a = new Float32Array(24 * 4);
  private b = new Float32Array(24 * 2);
  private i = 0;
  private n = 0;
  constructor(private w: World) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(this.a, 4));
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(this.b, 2));
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      uniforms: { ...U } as any,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      vertexShader: `attribute vec4 aI;attribute vec2 aA;varying vec2 vQ;varying float vA;varying vec3 vWP;
       void main(){vQ=vec2(position.x*aA.y,position.z);vA=aA.x;float c=cos(aI.w),s=sin(aI.w);vec2 q=position.xz*.135;
        vWP=aI.xyz+vec3(q.x*c+q.y*s,.012,q.y*c-q.x*s);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
      fragmentShader: `varying vec2 vQ;varying float vA;varying vec3 vWP;${FOG_PARS}
       void main(){float d=length(vQ*vec2(1.,1.)),e=.06*sin(vQ.y*9.+vWP.x*7.)+.05*sin(vQ.x*13.+vWP.z*5.);
        float a=smoothstep(.86,.72,d+e)*smoothstep(-.03,.03,vQ.x)*(.72+.28*smoothstep(.45,.7,d))*vA;if(a<.01)discard;gl_FragColor=vec4(fogApply(vec3(.006,.008,.01),vWP),a*.62);}`,
    });
    this.m = new THREE.Mesh(g, m);
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
    this.m.visible = false;
    w.scene.add(this.m);
    w.disposables.push(g, m);
  }
  add(p: V, yaw: number, side: number) {
    if ((this.w.env as any).deep) return;
    const k = this.i++ % 24;
    this.a.set([p.x, p.y, p.z, yaw], k * 4);
    this.b.set([1, side], k * 2);
    this.n = Math.min(24, this.i);
    const g = this.m.geometry as THREE.InstancedBufferGeometry;
    g.instanceCount = this.n;
    (g.attributes.aI as any).needsUpdate = (g.attributes.aA as any).needsUpdate = true;
    this.m.visible = true;
  }
  step(dt: number) {
    if (!this.n) return;
    let any = false;
    for (let k = 0; k < this.n; k++) {
      const a = (this.b[k * 2] = Math.max(0, this.b[k * 2] - dt / 26));
      if (a > 0) any = true;
    }
    (this.m.geometry.attributes.aA as any).needsUpdate = true;
    if (!any) {
      this.m.visible = false;
      this.n = this.i = 0;
    }
  }
}

// Everything in 1986 beeps. Turns things in a room into things that make a noise, each with a rhythm, a light, a word that can be read, a ring that
// runs over the floor until it reaches somebody's ears, and one way of its own to be made to stop.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { canvasTex } from '../../gfx/textures';
import { E } from '../../core/engine';
import { A } from '../../core/audio';
import { canvas, clamp, damp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import { ui } from '../../ui/ui';
import type { Dir, Want } from '../../story/director';
import type { World } from '../../core/world';
import { Actor } from '../../actors/actor';
import { FONT, play, spline, type P2 } from './h1-kit';
/** a mark, [x, z], [x, y, z] or a vector, as everywhere */
export type P3 = THREE.Vector3 | number[] | string;
/** hold its button, take its battery out, put a pillow on it, pull its plug, pick it up and listen */
export type Stop = 'hold' | 'battery' | 'pillow' | 'unplug' | 'answer';
export interface Voice {
  /** what it says, for whoever reads it instead of hearing it */
  word: string;
  /** its light, its ring and its word */
  c: string;
  /** seconds from one cry to the next */
  every: number;
  stop: Stop;
  /** how far it carries, in metres */
  reach: number;
  /** when its light is on, in seconds from the beginning of a cry */
  flash: [number, number][];
  /** `k`: 1 = as it is, 0.3 = from under a pillow */
  cry: (d: GainNode, t: number, k: number) => void;
}
const seq = (n: number, gap: number, on: number): [number, number][] => Array.from({ length: n }, (_, i) => [i * gap, i * gap + on]);
export const VOICES: Record<string, Voice> = {
  watch: {
    word: 'bip bip',
    c: '#a4f0c4',
    every: 1.15,
    stop: 'hold',
    reach: 3.6,
    flash: seq(2, 0.15, 0.08),
    cry(d, t, k) {
      for (const q of [0, 0.15]) {
        A.osc(d, t + q, 2093, 0.07, 0.13 * k, { w: k < 0.6 ? 'sine' : 'square', a: 0.002, hold: true });
        A.osc(d, t + q, 4186, 0.07, 0.05 * k * k, { a: 0.002, hold: true });
      }
    },
  },
  toy: {
    word: 'nee naw nee naw',
    c: '#6fb4ff',
    every: 2.3,
    stop: 'pillow',
    reach: 5,
    flash: seq(4, 0.24, 0.13),
    cry(d, t, k) {
      for (let i = 0; i < 4; i++)
        A.osc(d, t + i * 0.24, i % 2 ? 622 : 830, 0.22, 0.17 * k, { w: k < 0.6 ? 'triangle' : 'square', a: 0.008, hold: true });
      if (k > 0.6) A.nz(d, t, 0.95, 0.02, { f: 1400, q: 2, hold: true, a: 0.05 });
    },
  },
  radio: {
    word: 'enh! enh! enh!',
    c: '#ff5236',
    every: 1.65,
    stop: 'unplug',
    reach: 7,
    flash: seq(3, 0.3, 0.19),
    cry(d, t, k) {
      for (let i = 0; i < 3; i++) {
        A.osc(d, t + i * 0.3, 392, 0.2, 0.15 * k, { w: k < 0.6 ? 'triangle' : 'sawtooth', a: 0.004, hold: true });
        A.osc(d, t + i * 0.3, 397, 0.2, 0.1 * k, { w: k < 0.6 ? 'triangle' : 'square', a: 0.004, hold: true });
      }
    },
  },
  phone: {
    word: 'brrrrring',
    c: '#ffe2ab',
    every: 4.2,
    stop: 'answer',
    reach: 9,
    flash: seq(14, 0.11, 0.06),
    cry(d, t, k) {
      for (let i = 0; i < 27; i++) {
        const f = i % 2 ? 1340 : 1080;
        A.osc(d, t + i * 0.057, f, 0.11, 0.2 * k, { a: 0.002 });
        A.osc(d, t + i * 0.057, f * 2.76, 0.06, 0.07 * k * k, { a: 0.002 });
      }
    },
  },
  smoke: {
    word: 'chirp',
    c: '#ff8a5c',
    every: 5.5,
    stop: 'battery',
    reach: 6.5,
    flash: [[0, 0.16]],
    cry(d, t, k) {
      A.osc(d, t, 3120, 0.075, 0.26 * k, { w: 'triangle', a: 0.002, hold: true, to: 3300 });
      A.osc(d, t, 6240, 0.05, 0.06 * k * k, { a: 0.002, hold: true });
    },
  },
};
/** something of the level's own that can beep: a place, a name and a light. The loft has five of them in `w.obj.beeps` */
export interface Gadget {
  id?: string;
  name: string;
  p: THREE.Vector3;
  /** a mark to stand on: whoever has built the room knows best from where one gets at it */
  stand?: string;
  blink?: (on: boolean) => void;
}
export interface BeepO {
  /** where it is: a mark, [x, z], [x, y, z], or a thing of the level's own */
  at: P3 | Gadget;
  yaw?: number;
  /** 'the clock radio' */
  name?: string;
  /** one of VOICES, or a voice of your own */
  sound?: string | Voice;
  every?: number;
  stop?: Stop;
  reach?: number;
  /** false: the level already has the thing, only make it beep. The default is one of ours, for a `sound` that has one */
  model?: boolean | THREE.Object3D;
  /** seconds until it begins. `false`: not until `hush` or `start()` says so */
  after?: number | false;
  /** where to stand, if the thing is hard to reach (behind a table, over something, next to a low wall) */
  stand?: P3;
  /** for 'unplug': where the plug is, and the corners the cord goes round on its way there */
  plug?: P3;
  cord?: P3[];
  /** for 'unplug': other plugs in the same wall, and what goes off with them */
  wrong?: { at: P3; f?: () => void }[];
  /** for 'pillow': where pillows lie. Without one there is one on the nearest seat, so give it */
  pillow?: P3 | P3[];
  /** for 'pillow': the toy drives round this circle until you have caught it */
  drive?: { at: P3; r: number };
  /** for 'answer': what happens while the receiver is off. It is put down when this is over */
  onAnswer?: () => Promise<void> | void;
  /** other words for the prompts, in the order in which they come up */
  labels?: string[];
  onCry?: (b: Beeper) => void;
  onQuiet?: (b: Beeper) => void;
}
type Step = { p: THREE.Vector3; label: string; r?: number; hold?: number; f: () => void };
const LABEL: Record<Stop, string[]> = {
  hold: ['Hold the button'],
  battery: ['Open it', 'Take the battery out'],
  pillow: ['Take the pillow', 'Put the pillow on it'],
  unplug: ['Pull the plug'],
  answer: ['Pick it up'],
};
// ---- what can be seen of a sound
interface Shown {
  m: THREE.Sprite;
  p: THREE.Vector3;
  t: number;
  dur: number;
  k: number;
  ph: number;
  edge: THREE.Sprite;
}
interface Ring {
  m: THREE.Mesh;
  ghost: THREE.Mesh;
  t: number;
  dur: number;
  r: number;
  ph: number;
  p: THREE.Vector3;
  heard?: (d: number) => void;
}
const words = new Map<string, THREE.Texture>();
/** a word written with a marker, with a few strokes round it so that it can be seen to be loud */
function wordTex(t: string, c: string, soft = false) {
  const k = t + c + soft;
  let q = words.get(k);
  if (!q) {
    const [cv, g] = canvas(640, 160),
      r = rng(t.length * 7 + 3);
    g.font = `400 ${soft ? 62 : 84}px ${FONT.pen}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = g.lineCap = 'round';
    const w = Math.min(500, g.measureText(t).width);
    g.translate(320, 80);
    g.rotate(soft ? 0.02 : -0.045);
    g.lineWidth = 17;
    g.strokeStyle = 'rgba(10,19,21,.92)';
    g.strokeText(t, 0, 0, 500);
    g.fillStyle = c;
    g.fillText(t, 0, 0, 500);
    if (!soft)
      for (const s of [-1, 1])
        for (let i = -1; i < 2; i++) {
          const x = s * (w / 2 + 20),
            L = 24 + r() * 12,
            a = i * 0.5;
          for (const [lw, col] of [
            [15, 'rgba(10,19,21,.92)'],
            [7, c],
          ] as [number, string][]) {
            g.lineWidth = lw;
            g.strokeStyle = col;
            g.beginPath();
            g.moveTo(x, i * 20);
            g.lineTo(x + s * Math.cos(a) * L, i * 20 + Math.sin(a) * L);
            g.stroke();
          }
        }
    q = canvasTex(cv);
    q.userData.keep = true;
    words.set(k, q);
  }
  return q;
}
/** a hand-drawn arrowhead that points outwards: it is over there */
function arrowTex() {
  let q = words.get('>');
  if (!q) {
    const [cv, g] = canvas(96, 96);
    g.lineJoin = g.lineCap = 'round';
    for (const [lw, col] of [
      [26, 'rgba(10,19,21,.92)'],
      [13, '#fff'],
    ] as [number, string][]) {
      g.lineWidth = lw;
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(32, 20);
      g.lineTo(66, 47);
      g.lineTo(31, 77);
      g.stroke();
    }
    words.set('>', (q = canvasTex(cv)));
    q.userData.keep = true;
  }
  return q;
}
const SEG = 72;
/** everything drawn about the sounds of one level: the rings on the floor and the words in the air. One per world */
class Overlay {
  shown: Shown[] = [];
  rings: Ring[] = [];
  g = new THREE.Group();
  private free: Shown[] = [];
  private spare: Ring[] = [];
  private late: (dt: number) => void;
  constructor(private w: World) {
    w.scene.add(this.g);
    this.late = (dt) => {
      if (E.world !== this.w) {
        E.late = E.late.filter((f) => f !== this.late);
        return;
      }
      if (!E.paused) this.tick(dt);
    };
    E.late.push(this.late);
  }
  /** a word over a thing. `p` is followed */
  word(p: THREE.Vector3, t: string, c: string, o: { soft?: boolean; dur?: number } = {}) {
    const mk = () => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      m.renderOrder = 40;
      m.frustumCulled = false;
      this.g.add(m);
      return m;
    };
    /* one word for one thing: a new cry takes the place of the last one */
    let q = this.shown.find((x) => x.p === p);
    if (!q) {
      q = this.free.pop() || { m: mk(), edge: mk(), p, t: 0, dur: 1, k: 1, ph: 0 };
      this.shown.push(q);
    }
    Object.assign(q, { p, t: 0, dur: o.dur ?? 1.1, k: o.soft ? 0.72 : 1, ph: Math.random() * 9 });
    q.m.material.map = wordTex(t, c, o.soft);
    q.m.material.needsUpdate = true;
    q.edge.material.map = arrowTex();
    q.edge.material.color.set(c);
  }
  /** a ring that runs over the floor. `heard(d)` is asked in every frame how far it has come */
  ring(p: THREE.Vector3, floor: number, r: number, c: string, heard?: (d: number) => void) {
    let q = this.spare.pop();
    if (!q) {
      const geo = new THREE.BufferGeometry(),
        ix: number[] = [];
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
      for (let i = 0; i < SEG; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geo.setIndex(ix);
      const mk = (through: boolean) => {
        const m = new THREE.Mesh(
          geo,
          new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            depthTest: !through,
            side: THREE.DoubleSide,
            fog: false,
            toneMapped: false,
          }),
        );
        m.frustumCulled = false;
        m.renderOrder = through ? 39 : 6;
        this.g.add(m);
        return m;
      };
      q = { m: mk(false), ghost: mk(true), t: 0, dur: 1, r, ph: 0, p: V() };
    }
    q.t = 0;
    q.r = r;
    q.dur = 0.35 + r * 0.13;
    q.ph = Math.random() * 9;
    q.p.set(p.x, floor + 0.02, p.z);
    q.heard = heard;
    for (const m of [q.m, q.ghost]) {
      (m.material as THREE.MeshBasicMaterial).color.set(c);
      m.position.copy(q.p);
      m.visible = true;
    }
    this.rings.push(q);
  }
  clear() {
    for (const q of this.shown) ((q.m.visible = q.edge.visible = false), this.free.push(q));
    for (const q of this.rings) ((q.m.visible = q.ghost.visible = false), this.spare.push(q));
    this.shown = [];
    this.rings = [];
  }
  private tick(dt: number) {
    const s = Math.sin;
    for (const q of [...this.rings]) {
      q.t += dt;
      const u = clamp(q.t / q.dur),
        R = q.r * (1 - (1 - u) ** 1.7) + 0.06;
      q.heard?.(R);
      if (u >= 1) {
        this.rings = this.rings.filter((x) => x !== q);
        q.m.visible = q.ghost.visible = false;
        this.spare.push(q);
        continue;
      }
      const a = q.m.geometry.getAttribute('position') as THREE.BufferAttribute,
        w = 0.014 + 0.028 * (1 - u);
      for (let i = 0; i <= SEG; i++) {
        const c = (i / SEG) * TAU,
          e = 1 + 0.012 * s(c * 3 + q.ph) + 0.008 * s(c * 7 - q.ph * 2),
          b = w * (0.75 + 0.5 * s(c * 5 + q.ph * 3) * 0.5 + 0.25),
          X = Math.cos(c),
          Z = Math.sin(c);
        a.setXYZ(i * 2, X * (R * e - b), 0, Z * (R * e - b));
        a.setXYZ(i * 2 + 1, X * (R * e + b), 0, Z * (R * e + b));
      }
      a.needsUpdate = true;
      const o = (1 - u) ** 0.8;
      (q.m.material as THREE.MeshBasicMaterial).opacity = 0.85 * o;
      (q.ghost.material as THREE.MeshBasicMaterial).opacity = 0.16 * o;
    }
    const cam = E.cam,
      tan = Math.tan((cam.fov * PI) / 360),
      D = 2,
      px = (2 * D * tan) / innerHeight;
    const v = V(),
      d = V();
    for (const q of [...this.shown]) {
      q.t += dt;
      const u = q.t / q.dur;
      if (u >= 1) {
        this.shown = this.shown.filter((x) => x !== q);
        q.m.visible = q.edge.visible = false;
        this.free.push(q);
        continue;
      }
      v.copy(q.p);
      v.y += 0.16;
      d.copy(v).sub(cam.position);
      const behind = d.dot(cam.getWorldDirection(V())) < 0.05;
      v.project(cam);
      let x = v.x,
        y = v.y;
      if (behind) {
        x = -x;
        y = -Math.abs(y);
      }
      /* out of the picture: at its edge, with an arrow */
      const tall = innerHeight > innerWidth,
        ax = tall ? 0.72 : 0.86,
        ay = tall ? 0.6 : 0.68,
        far = Math.max(Math.abs(x) / ax, Math.abs(y) / ay),
        out = behind || far > 1;
      if (out) {
        const f = Math.max(far, 1e-3);
        x /= f;
        y /= f;
      }
      const pop = u < 0.12 ? lerp(0.6, 1.14, u / 0.12) : u < 0.22 ? lerp(1.14, 1, (u - 0.12) / 0.1) : 1,
        near = clamp(4 / Math.max(1.2, Math.hypot(d.x, d.y, d.z)), 0.72, 1.25),
        H = (tall ? 58 : 66) * q.k * (out ? 0.8 : near) * pop,
        o = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
      const put = (m: THREE.Sprite, X: number, Y: number, h: number, asp: number) => {
        d.set(X, Y, 0.5).unproject(cam).sub(cam.position).normalize();
        const z = d.dot(cam.getWorldDirection(V()));
        m.position.copy(cam.position).addScaledVector(d, D / z);
        m.scale.set(h * px * asp, h * px, 1);
        m.material.opacity = o;
        m.visible = true;
      };
      put(q.m, x, y + (out ? 0 : (u * 26) / innerHeight), H, 4);
      q.m.material.rotation = 0.05 * s(q.ph) + 0.03 * s(q.t * 30) * Math.max(0, 1 - u * 2.5);
      if (out) {
        const a = Math.atan2(y * innerHeight, x * innerWidth),
          push = Math.abs(Math.cos(a)) > 0.75 ? 0 : (H * 1.15) / innerHeight;
        /* the arrow stands beside the word at the sides of the picture, over or under it at the top and the bottom */
        if (push) put(q.edge, x, y + Math.sign(y) * push, 30, 1);
        else put(q.edge, clamp(x + (Math.sign(x) * H * 1.5) / innerWidth, -0.965, 0.965), y, 30, 1);
        q.edge.material.rotation = a;
      } else q.edge.visible = false;
    }
  }
}
const overlays = new WeakMap<World, Overlay>();
const overlay = (w: World) => {
  let o = overlays.get(w);
  if (!o) overlays.set(w, (o = new Overlay(w)));
  return o;
};
/** show any sound the way the beeping things show theirs: a word over a place, and a ring that runs `reach` metres */
export function soundMark(s: Dir, p: THREE.Vector3, word: string, o: { c?: string; reach?: number; soft?: boolean; floor?: number } = {}) {
  const v = overlay(s.w),
    c = o.c ?? '#ffb454';
  v.word(p, word, c, { soft: o.soft });
  if (o.reach) v.ring(p, o.floor ?? floorAt(s.w, p), o.reach, c);
}
/** a thing on a table or under a ceiling: its ring belongs on the floor, where you can see it run */
const floorAt = (w: World, p: THREE.Vector3) => {
  const u = E.player.pos.y;
  if (p.y > u - 0.4 && p.y - u < 3) return u;
  const y = w.phys.ground(p.x, p.z, p.y - 0.3);
  return Number.isFinite(y) && p.y - y < 3.2 ? y : p.y;
};
/**
 * a place on the floor from which one can get at a thing. The way-finder looks for the spot that is nearest on the map; for something behind a table
 * that can be a spot in the room above it, and then the moth and the test player climb the stairs
 */
function stand(w: World, p: THREE.Vector3, r: number) {
  const u = E.player.pos,
    to = V();
  let best: THREE.Vector3 | null = null,
    bd = 1e9;
  for (const R of [0, 0.5, 0.75, 0.95, 1.15, 1.35]) {
    if (R > r) break;
    for (let i = 0; i < (R ? 16 : 1); i++) {
      const a = (i / 16) * TAU,
        q = V(p.x + Math.sin(a) * R, 0, p.z + Math.cos(a) * R);
      q.y = w.phys.ground(q.x, q.z, p.y - 0.4);
      if (p.y - q.y > 2.9) continue;
      w.phys.resolve(to.copy(q), 0.3, 1.2);
      if (Math.hypot(to.x - q.x, to.z - q.z) > 0.08) continue;
      /* not through a wall. Over a table is all right */
      const h = Math.min(Math.max(p.y, q.y + 0.95), q.y + 1.4),
        d = R * 1.4 + 0.2 * Math.hypot(q.x - u.x, q.z - u.z) + 4 * Math.abs(q.y - u.y);
      if (d >= bd || (R && !w.phys.sees(V(q.x, h, q.z), V(lerp(p.x, q.x, 0.12), h, lerp(p.z, q.z, 0.12))))) continue;
      bd = d;
      best = q;
    }
  }
  return best;
}
// ---- the things themselves
interface Model {
  root: THREE.Group;
  light: (on: boolean) => void;
  /** every frame: seconds since the last cry (big = quiet) */
  live?: (dt: number, since: number, on: boolean) => void;
  act?: (n: number) => void;
  top: number;
  extra?: Record<string, THREE.Object3D>;
}
const plastic = () => mat(null, { rough: 0.38, key: 'h1plastic' }),
  dull = () => mat(null, { rough: 0.7, key: 'h1dull' }),
  chrome = () => mat(null, { rough: 0.28, metal: 0.85, key: 'h1chrome' });
const loose = (g: THREE.Object3D) => (g.traverse((m) => (m.matrixAutoUpdate = true)), g);
const part = (f: (b: Builder) => void) => {
  const b = new Builder(),
    g = new THREE.Group();
  f(b);
  b.build(g);
  return loose(g) as THREE.Group;
};
/** a bead of light and the air round it */
function bead(c: string, r: number, size: number) {
  const g = new THREE.Group(),
    m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), glow(c, 6)),
    h = halo(c, size, 0.85);
  g.add(m, h);
  return g;
}
const MODEL: Record<string, () => Model> = {
  /** the size of a coin, and heard in every room */
  watch() {
    const root = part((b) => {
      b.use(dull(), '#1d1c1b');
      b.box(0, 0.003, 0, 0.036, 0.011, 0.038, { r: 0.005 });
      b.tube([[0, 0.006, 0.018], [0, 0.016, 0.045], [0.003, 0.01, 0.082]], 0.0085, 6); // prettier-ignore
      b.tube([[0, 0.006, -0.018], [0, 0.014, -0.046], [-0.006, 0.008, -0.09]], 0.0085, 6); // prettier-ignore
      b.use(chrome(), '#b8b8b0');
      b.box(0, 0.0125, 0, 0.029, 0.003, 0.026, { r: 0.001 });
      b.cyl(0.019, 0.006, 0.008, 0.002, 0.002, 0.004, 6);
      b.use(dull(), '#93a58a');
      b.box(0, 0.0148, 0.001, 0.023, 0.0008, 0.016);
    });
    const l = bead('#a4f0c4', 0.006, 0.34);
    l.position.y = 0.02;
    root.add(l);
    return {
      root,
      light: (on) => void (l.visible = on),
      top: 0.02,
      live: (_, q) => void (root.rotation.z = q < 0.25 ? 0.03 * Math.sin(q * 190) : 0),
    };
  },
  /** Engine No. 3. It turns round by itself when it meets a wall, which is what the box says about it */
  toy() {
    const root = new THREE.Group(),
      car = part((b) => {
        b.use(plastic(), '#c33a28');
        b.box(0, 0.026, -0.015, 0.088, 0.05, 0.19, { r: 0.01 });
        b.box(0, 0.026, 0.092, 0.088, 0.078, 0.062, { r: 0.012 });
        b.use(plastic(), '#f1e3bd');
        b.box(0, 0.03, 0.1236, 0.078, 0.014, 0.004, { r: 0.001 });
        for (const x of [-0.022, 0.022]) b.bar(x, 0.088, -0.108, x, 0.112, 0.082, 0.0035, 5);
        for (let i = 0; i < 7; i++) b.bar(-0.022, 0.09 + i * 0.0032, -0.09 + i * 0.026, 0.022, 0.09 + i * 0.0032, -0.09 + i * 0.026, 0.0028, 5);
        b.use(dull(), '#22282c');
        b.box(0, 0.064, 0.1205, 0.07, 0.03, 0.006, { r: 0.002 });
        for (const x of [-0.0445, 0.0445]) b.box(x, 0.066, 0.094, 0.002, 0.026, 0.036);
        b.use(chrome(), '#cfcbbb');
        b.box(0, 0.016, 0.127, 0.094, 0.012, 0.012, { r: 0.004 });
        for (const x of [-0.029, 0.029]) b.sphere(x, 0.046, 0.123, 0.007, 0.007, 0.004, 8, 6);
      }),
      wheels = part((b) => {
        for (const z of [-0.066, 0.075])
          for (const x of [-0.043, 0.043]) {
            b.push()
              .t(x, 0.022, z)
              .rz(PI / 2);
            b.use(dull(), '#201d1b');
            b.cyl(0, -0.009, 0, 0.022, 0.022, 0.018, 16);
            b.use(plastic(), '#e2b33c');
            b.cyl(0, -0.0105, 0, 0.012, 0.012, 0.021, 10);
            b.pop();
          }
      }),
      lamp = part((b) => {
        b.use(glow('#4a90ff', 1.1), '#ffffff');
        b.cyl(0, 0, 0, 0.013, 0.011, 0.02, 12);
      }),
      l = bead('#6fb4ff', 0.012, 0.75);
    lamp.position.set(0, 0.104, 0.092);
    l.position.set(0, 0.116, 0.092);
    car.add(lamp, l);
    root.add(car, wheels);
    return {
      root,
      light: (on) => void (l.visible = on),
      top: 0.125,
      live: (_, q, on) => {
        car.position.y = on ? 0.0016 * Math.abs(Math.sin(q * 38)) : 0;
        car.rotation.z = on ? 0.014 * Math.sin(q * 26) : 0;
      },
    };
  },
  /** wood that is not wood, and red numbers that have been wrong since the last power cut */
  radio() {
    const [cv, g] = canvas(256, 96),
      tex = canvasTex(cv),
      draw = (t: string, a = 1) => {
        g.clearRect(0, 0, 256, 96);
        g.fillStyle = '#170706';
        g.fillRect(0, 0, 256, 96);
        g.save();
        g.transform(1, 0, -0.09, 1, 0, 0);
        const W = 40,
          H = 72,
          k = 9;
        let x = 28;
        for (const c of t) {
          if (c === ':') {
            g.globalAlpha = a;
            g.fillStyle = '#ff4a2c';
            g.fillRect(x + 4, 34, k, k);
            g.fillRect(x + 1, 60, k, k);
            x += 24;
            continue;
          }
          const on = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', ' ': '' }[c] ?? ''; // prettier-ignore
          const S: Record<string, number[]> = {
            a: [x + k, 12, W - 2 * k, k],
            g: [x + k, 12 + H / 2 - k / 2, W - 2 * k, k],
            d: [x + k, 12 + H - k, W - 2 * k, k],
            f: [x, 12 + k, k, H / 2 - 1.5 * k],
            e: [x, 12 + H / 2 + k / 2, k, H / 2 - 1.5 * k],
            b: [x + W - k, 12 + k, k, H / 2 - 1.5 * k],
            c: [x + W - k, 12 + H / 2 + k / 2, k, H / 2 - 1.5 * k],
          };
          for (const q in S) {
            g.globalAlpha = on.includes(q) ? a : 0.06;
            g.fillStyle = '#ff4a2c';
            g.fillRect(...(S[q] as [number, number, number, number]));
          }
          x += W + 13;
        }
        g.restore();
        tex.needsUpdate = true;
      };
    draw(' 3:18');
    const root = part((b) => {
        b.use(mat('wood', { rough: 0.5 }), '#8a5630');
        b.box(0, 0.004, 0, 0.28, 0.082, 0.15, { r: 0.008 });
        b.use(dull(), '#15110f');
        b.box(-0.036, 0.013, 0.074, 0.186, 0.064, 0.004, { r: 0.002 });
        b.use(chrome(), '#c2bba6');
        b.push()
          .t(0.1, 0.05, 0.075)
          .rx(PI / 2);
        b.cyl(0, 0, 0, 0.019, 0.017, 0.013, 16);
        b.pop();
        for (let i = 0; i < 4; i++) b.box(0.082 + i * 0.012, 0.018, 0.0755, 0.007, 0.01, 0.004);
        b.use(plastic(), '#d8cba8');
        b.box(-0.01, 0.086, 0.03, 0.15, 0.011, 0.034, { r: 0.004 });
        b.use(dull(), '#2a211b');
        for (let i = 0; i < 8; i++) b.box(-0.09 + i * 0.026, 0.0862, -0.032, 0.012, 0.001, 0.05);
      }),
      hot = glow('#ffffff', 2.7, { map: tex }),
      cold = glow('#ffffff', 1.0, { map: tex }),
      m = new THREE.Mesh(new THREE.PlaneGeometry(0.166, 0.054), cold),
      h = halo('#ff4a2c', 0.8, 0.75);
    m.position.set(-0.036, 0.045, 0.0768);
    h.position.set(-0.036, 0.045, 0.1);
    root.add(m, h);
    let off = 0;
    return {
      root,
      light: (on) => {
        m.material = on ? hot : cold;
        h.visible = on;
      },
      act: () => (off = 1),
      top: 0.1,
      live: (dt) => {
        if (off <= 0 || off > 8) return;
        /* the numbers go out slowly, and for a moment they are eights */
        off += dt;
        const u = (off - 1) / 0.9;
        draw(u < 0.25 ? '88:88' : ' 3:18', Math.max(0, 1 - u));
        if (u >= 1) {
          off = 9;
          m.visible = false;
        }
      },
    };
  },
  /** it was here before anybody, and it will be answered */
  phone() {
    const root = part((b) => {
        b.use(plastic(), '#c9b48a');
        b.push().rx(0.16);
        b.box(0, 0.006, 0.004, 0.2, 0.07, 0.2, { r: 0.026 });
        b.pop();
        b.box(0, 0.052, -0.052, 0.17, 0.034, 0.075, { r: 0.014 });
        for (const x of [-0.068, 0.068]) for (const z of [-0.082, -0.028]) b.box(x, 0.084, z, 0.02, 0.016, 0.012, { r: 0.004 });
        b.push().t(0, 0.079, 0.05).rx(0.36);
        b.use(chrome(), '#cbc6b6');
        b.cyl(0, 0, 0, 0.05, 0.05, 0.006, 26);
        b.use(plastic(), '#ece2c6');
        b.cyl(0, 0.006, 0, 0.022, 0.022, 0.003, 18);
        b.use(dull(), '#1f1b17');
        for (let i = 0; i < 10; i++) {
          const a = 0.5 + (i / 12) * TAU;
          b.cyl(Math.cos(a) * 0.036, 0.0052, Math.sin(a) * 0.036, 0.0068, 0.0068, 0.0014, 10);
        }
        b.pop();
        const c: number[][] = [];
        for (let i = 0; i <= 60; i++) {
          const t = i / 60,
            a = i * 1.5;
          c.push([-0.105 - 0.03 * Math.sin(t * PI) + 0.008 * Math.cos(a), 0.02 + 0.03 * t + 0.008 * Math.sin(a), -0.05 + 0.1 * Math.sin(t * PI)]);
        }
        b.tube(c, 0.0026, 4);
      }),
      ear = part((b) => {
        b.use(plastic(), '#c9b48a');
        b.tube([[-0.082, 0.004, 0], [-0.05, 0.02, 0], [0, 0.025, 0], [0.05, 0.02, 0], [0.082, 0.004, 0]], 0.0145, 10); // prettier-ignore
        for (const x of [-0.088, 0.088]) {
          b.cyl(x, -0.022, 0, 0.028, 0.024, 0.026, 18);
          b.use(dull(), '#2a251f');
          b.cyl(x, -0.0232, 0, 0.02, 0.02, 0.002, 14);
          b.use(plastic(), '#c9b48a');
        }
      }),
      l = bead('#ffe2ab', 0.005, 0.5);
    ear.position.set(0, 0.112, -0.054);
    l.position.set(0.08, 0.07, 0.082);
    root.add(ear, l);
    let off = 0;
    return {
      root,
      light: (on) => void (l.visible = on),
      extra: { ear },
      top: 0.14,
      act: (n) => (off = n),
      live: (_, q, on) => {
        const k = on && !off && q < 1.55 ? 1 : 0;
        ear.position.y = 0.112 + k * 0.003 * Math.abs(Math.sin(q * 70));
        ear.rotation.z = k * 0.02 * Math.sin(q * 90);
        ear.visible = off !== 1;
        if (off === 2) {
          ear.position.set(0.17, 0.034, 0.03);
          ear.rotation.set(0, 1.1, 0);
        }
      },
    };
  },
  /** on a ceiling or high on a wall. It says that it would like a new battery, and has said so since spring */
  smoke() {
    const root = new THREE.Group(),
      base = part((b) => {
        b.use(plastic(), '#d9cfb2');
        b.lathe(0, 0, 0, [[0.001, -0.016], [0.05, -0.016], [0.072, -0.012], [0.07, 0], [0.001, 0]], 26); // prettier-ignore
        b.use(dull(), '#7a3a22');
        b.box(-0.02, -0.024, 0.01, 0.05, 0.008, 0.034, { r: 0.002 });
      }),
      lid = part((b) => {
        b.use(plastic(), '#ebe1c6');
        /* its hinge is at 0, 0, 0 */
        b.push().t(0.071, 0, 0);
        b.lathe(0, 0, 0, [[0.001, -0.036], [0.03, -0.036], [0.06, -0.031], [0.072, -0.02], [0.073, 0]], 26); // prettier-ignore
        /* and its inside, once it hangs open */
        b.lathe(0, 0, 0, [[0.071, 0], [0.07, -0.019], [0.058, -0.029], [0.03, -0.034], [0.001, -0.034]], 26); // prettier-ignore
        b.use(dull(), '#4b463b');
        for (let i = 0; i < 12; i++) {
          b.push().ry((i / 12) * TAU);
          b.box(0, -0.0364, 0.046, 0.013, 0.006, 0.004);
          b.pop();
        }
        b.pop();
      }),
      cell = part((b) => {
        b.use(dull(), '#25211e');
        b.box(0, -0.0085, 0, 0.026, 0.017, 0.046, { r: 0.002 });
        b.use(dull(), '#c27a3a');
        b.box(0, -0.0088, 0.012, 0.0266, 0.0176, 0.014);
        b.use(chrome(), '#d0ccc0');
        for (const x of [-0.006, 0.006]) {
          b.push()
            .t(x, 0, -0.023)
            .rx(-PI / 2);
          b.cyl(0, 0, 0, 0.0036, 0.003, 0.003, 8);
          b.pop();
        }
      }),
      l = bead('#ff5a34', 0.006, 0.42);
    lid.position.set(-0.071, 0, 0);
    cell.position.set(0.018, -0.026, 0);
    l.position.set(0.03, -0.034, 0.03);
    root.add(base, lid, cell, l);
    let n = 0,
      a = 0;
    return {
      root,
      light: (on) => void (l.visible = on),
      extra: { cell },
      top: 0.02,
      act: (k) => {
        n = k;
        if (k >= 2) cell.visible = false;
      },
      live: (dt) => {
        a = damp(a, n ? 1.9 + 0.12 * Math.sin(E.t * 3) : 0, 6, dt);
        lid.rotation.z = -a;
      },
    };
  },
};
/** a pillow of the kind that was somebody's grandmother's */
export function pillowModel(c = '#d8c9a4', stripe = '#8d4a3a') {
  return part((b) => {
    const f = (sgn: number) => (u: number, v: number) => {
      const x = u * 2 - 1,
        z = v * 2 - 1,
        e = (1 - x ** 4) * (1 - z ** 4),
        pull = 1 - 0.09 * (1 - Math.abs(x)) * Math.abs(z) ** 3 - 0.09 * (1 - Math.abs(z)) * Math.abs(x) ** 3;
      return [x * 0.27 * pull, sgn * 0.085 * Math.sqrt(Math.max(0, e)) * (1 - 0.14 * Math.exp(-((x * 2.1) ** 2 + (z * 2.4) ** 2))), z * 0.2 * pull];
    };
    const t = new THREE.CanvasTexture(
      (() => {
        const [cv, g] = canvas(128, 128);
        g.fillStyle = c;
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = stripe;
        for (let i = 0; i < 6; i++) {
          g.globalAlpha = 0.75;
          g.fillRect(i * 21.33 + 4, 0, 5, 128);
          g.globalAlpha = 0.4;
          g.fillRect(i * 21.33 + 12, 0, 1.6, 128);
        }
        return cv;
      })(),
    );
    t.colorSpace = THREE.SRGBColorSpace;
    b.use(mat(null, { rough: 0.95, map: t, key: 'h1pillow' + c + stripe }), '#ffffff');
    b.surf(14, 12, f(1) as any, { flip: true });
    b.surf(14, 12, f(-1) as any);
  });
}
// ---- one thing that beeps
const made = new WeakMap<World, Map<string, Beeper>>();
let serial = 0;
export class Beeper {
  id: string;
  name: string;
  voice: Voice;
  every: number;
  stop: Stop;
  reach: number;
  /** where the sound comes from. It may move */
  p: THREE.Vector3;
  /** 'off' = not yet, 'on' = beeping, 'soft' = under a pillow and not giving up, 'done' */
  state: 'off' | 'on' | 'soft' | 'done' = 'off';
  /** how often it has cried so far */
  cries = 0;
  /** who else wants to know when it has cried, and when it has been heard to stop */
  heard: ((b: Beeper, d: number) => void)[] = [];
  quieted: ((b: Beeper) => void)[] = [];
  /** the thing itself, if it is one of ours */
  root: THREE.Object3D | null = null;
  private blink: (on: boolean) => void = () => 0;
  private model: Model | null = null;
  private t = 0;
  private since = 9;
  private wait = 0;
  private k = 0;
  private lit = false;
  private step = -1;
  private steps: Step[] = [];
  private stand: THREE.Vector3 | null = null;
  private off: () => void;
  private pillows: { m: THREE.Object3D; p: THREE.Vector3; home: THREE.Vector3; yaw: number }[] = [];
  private arm: THREE.Object3D | null = null;
  private plug: { m: THREE.Object3D; p: THREE.Vector3; v: number; y: number; t: number } | null = null;
  private jobs: ((dt: number) => boolean)[] = [];
  private roam: { c: THREE.Vector3; r: number; a: number } | null = null;
  private junk: THREE.Object3D[] = [];
  constructor(
    public s: Dir,
    public o: BeepO,
  ) {
    const w = s.w,
      own = (o.at as Gadget).p ? (o.at as Gadget) : null,
      kind = typeof o.sound === 'string' ? o.sound : own?.id && VOICES[own.id] ? own.id : o.sound ? '' : 'watch';
    this.voice = typeof o.sound === 'object' ? o.sound : VOICES[kind] || VOICES.watch;
    this.name = o.name ?? own?.name ?? { watch: 'the watch', toy: 'the fire engine', radio: 'the clock radio', phone: 'the telephone', smoke: 'the smoke alarm' }[kind] ?? 'it'; // prettier-ignore
    this.every = o.every ?? this.voice.every;
    this.stop = o.stop ?? this.voice.stop;
    this.reach = o.reach ?? this.voice.reach;
    this.id = `beep${++serial} ${this.name}`;
    /* a second try builds everything again: the old one goes */
    let m = made.get(w);
    if (!m) made.set(w, (m = new Map()));
    m.get(this.name)?.remove();
    m.set(this.name, this);
    if (own) {
      this.p = own.p;
      this.blink = own.blink ? (on) => own.blink!(on) : () => 0;
      if (own.stand) this.stand = w.at(own.stand);
    } else {
      const at = s.pt(o.at as P3).clone();
      this.p = at.clone();
      if (o.model instanceof THREE.Object3D) this.root = o.model;
      else if (o.model !== false && MODEL[kind]) {
        const q = (this.model = MODEL[kind]());
        this.root = q.root;
        q.root.position.copy(at);
        q.root.rotation.y = o.yaw ?? (typeof o.at === 'string' ? w.marks[o.at][3] : 0);
        q.root.traverse((x: any) => x.isMesh && (x.castShadow = x.receiveShadow = true));
        w.scene.add(q.root);
        this.junk.push(q.root);
        this.p.y += q.top * 0.6;
        this.blink = q.light;
      }
    }
    if (o.stand) this.stand = s.pt(o.stand);
    this.blink(false);
    if (o.drive) {
      const c = s.pt(o.drive.at);
      this.roam = { c, r: o.drive.r, a: Math.atan2(this.p.x - c.x, this.p.z - c.z) };
    }
    this.prepare();
    this.off = s.hook((dt) => this.tick(dt));
    if (o.after !== false) this.start(o.after ?? 0);
  }
  /** begin, `after` seconds from now */
  start(after = 0) {
    if (this.state === 'done') return this;
    this.wait = after + 1e-3;
    return this;
  }
  /** make it stop, no questions asked */
  quiet() {
    if (this.state === 'done') return;
    this.state = 'done';
    this.lamp(false);
    this.prompt(-1);
    this.o.onQuiet?.(this);
    for (const f of [...this.quieted]) f(this);
  }
  /** what has to be done next about it, where, and from how near. null: nothing */
  next(): { p: THREE.Vector3; id: string; r: number; label: string; mark: boolean } | null {
    const q = this.steps[this.step];
    if (!q || this.state !== 'on') return null;
    const mark = !!this.stand && q.p === this.p;
    return { p: mark ? this.stand! : q.p, id: this.id, r: mark ? 0.55 : (q.r ?? 1.5), label: q.label, mark };
  }
  /** take it out of the room, and everything that belongs to it */
  remove() {
    this.off();
    this.prompt(-1);
    this.lamp(false);
    this.state = 'done';
    for (const m of this.junk) m.removeFromParent();
    this.arm?.removeFromParent();
    const m = made.get(this.s.w);
    if (m?.get(this.name) === this) m.delete(this.name);
  }
  // ----
  private lamp(on: boolean) {
    if (on === this.lit) return;
    this.lit = on;
    this.blink(on);
  }
  private hand(low?: boolean) {
    const a = E.player.a;
    if (a) a.do(low || this.p.y - E.player.pos.y < 0.5 ? 'low' : 'reach');
  }
  private prompt(n: number) {
    this.s.w.unuse(this.id);
    this.step = n;
    const q = this.steps[n];
    if (!q) return;
    this.s.w.use(this.id, q.p, this.o.labels?.[n] ?? q.label, () => q.f(), { r: q.r ?? 1.5, hold: q.hold });
  }
  private cry(k = 1) {
    const v = this.voice,
      o = overlay(this.s.w),
      soft = k < 0.6;
    this.since = 0;
    this.cries++;
    play(0.9, (d, t) => v.cry(d, t, k), { p: this.p, rev: soft ? 0.02 : 0.14, ref: soft ? 1 : 2.2 });
    const L = v.flash[v.flash.length - 1][1];
    o.word(this.p, soft ? `(${v.word.split(/[ !]/)[0]})` : v.word, v.c, { soft, dur: Math.min(this.every * 0.86, L + 0.75) });
    let told = false;
    o.ring(this.p, floorAt(this.s.w, this.p), soft ? 0.5 : this.reach, v.c, (d) => {
      if (told || soft) return;
      for (const f of this.heard) if (d >= 0) f(this, d);
      if (d >= this.reach) told = true;
    });
    this.o.onCry?.(this);
  }
  private tick(dt: number) {
    this.since += dt;
    this.model?.live?.(dt, this.since, this.state === 'on' || this.state === 'soft');
    for (const j of [...this.jobs]) if (j(dt)) this.jobs = this.jobs.filter((x) => x !== j);
    if (this.wait > 0 && (this.wait -= dt) <= 0) {
      this.state = 'on';
      this.t = this.every;
      this.prompt(0);
    }
    if (this.state === 'on') {
      if ((this.t += dt) >= this.every) {
        this.t = 0;
        this.cry();
      }
      if (this.roam && this.root) {
        /* round and round, and a little further than is sensible */
        const q = this.roam,
          h = this.p.y - this.root.position.y;
        q.a += (dt * 0.62) / q.r;
        this.root.position.set(q.c.x + Math.sin(q.a) * q.r, this.root.position.y, q.c.z + Math.cos(q.a) * q.r);
        this.root.rotation.y = q.a + PI / 2;
        this.p.set(this.root.position.x, this.root.position.y + h, this.root.position.z);
      }
      /* the prompt for a pillow is at the nearest one */
      if (this.stop === 'pillow' && this.step === 0 && this.pillows.length > 1) {
        const u = E.player.pos,
          b = [...this.pillows].sort((x, y) => x.p.distanceToSquared(u) - y.p.distanceToSquared(u))[0];
        this.steps[0].p.copy(b.p);
      }
    }
    if (this.state === 'on' || this.state === 'soft') {
      const f = this.voice.flash.some(([a, b]) => this.since >= a && this.since < b);
      this.lamp(f);
    }
  }
  private prepare() {
    const o = this.o,
      s = this.s,
      w = s.w,
      L = LABEL[this.stop],
      p = this.p;
    if (this.stop === 'hold') {
      this.steps = [
        {
          p,
          label: L[0],
          hold: 1.15,
          f: () => {
            this.quiet();
            this.hand();
            /* it always has to say that it has understood */
            this.jobs.push(
              this.later(0.3, () => {
                play(0.6, (d, t) => {
                  A.osc(d, t, 2637, 0.05, 0.12, { w: 'square', hold: true });
                  A.osc(d, t + 0.09, 3520, 0.09, 0.12, { w: 'square', hold: true });
                }, { p }); // prettier-ignore
                overlay(w).word(p, 'bip!', this.voice.c, { soft: true, dur: 0.9 });
                this.lamp(true);
                this.jobs.push(this.later(0.12, () => this.lamp(false)));
              }),
            );
          },
        },
      ];
    } else if (this.stop === 'battery') {
      this.steps = [
        {
          p,
          label: L[0],
          f: () => {
            this.hand();
            this.model?.act?.(1);
            play(0.6, (d, t) => (A.nz(d, t, 0.02, 0.5, { f: 2200, q: 1.5 }), A.osc(d, t, 340, 0.05, 0.25, { w: 'triangle', to: 180 })), { p });
            this.prompt(1);
          },
        },
        { p, label: L[1], f: () => this.battery() },
      ];
    } else if (this.stop === 'pillow') {
      const list = !o.pillow
        ? [[p.x + 1.2, p.y, p.z] as P3]
        : Array.isArray(o.pillow) && Array.isArray(o.pillow[0])
          ? (o.pillow as P3[])
          : [o.pillow as P3];
      list.forEach((q, i) => {
        const at = s.pt(q).clone(),
          m = pillowModel(...([[], ['#b8c4b0', '#3f6a5c'], ['#e4d6b0', '#c77f34']] as [string?, string?][])[i % 3]),
          yaw = 0.4 + i * 1.3;
        at.y += 0.075;
        m.position.copy(at);
        m.rotation.y = yaw;
        m.traverse((x: any) => x.isMesh && (x.castShadow = x.receiveShadow = true));
        w.scene.add(m);
        this.junk.push(m);
        this.pillows.push({ m, p: at, home: at.clone(), yaw });
      });
      this.steps = [
        { p: this.pillows[0].p.clone(), label: L[0], r: 1.4, f: () => this.take() },
        { p, label: L[1], r: 1.35, f: () => this.smother() },
      ];
    } else if (this.stop === 'unplug') {
      const at = o.plug ? s.pt(o.plug).clone() : p;
      if (o.plug) this.cable(at);
      this.steps = [{ p: at, label: L[0], r: 1.25, f: () => this.pull(at) }];
      o.wrong?.forEach((q, i) => {
        const z = s.pt(q.at).clone(),
          id = `${this.id} wrong ${i}`,
          m = this.plugMesh(z);
        w.use(
          id,
          z,
          'Pull this one',
          () => {
            w.unuse(id);
            this.hand(true);
            this.pop(m, z);
            q.f?.();
          },
          { r: 1.25 },
        );
        this.quieted.push(() => w.unuse(id));
      });
    } else
      this.steps = [
        {
          p,
          label: L[0],
          f: () => {
            this.quiet();
            s.bg(this.answer());
          },
        },
      ];
  }
  private later(t: number, f: () => void) {
    return (dt: number) => {
      if ((t -= dt) > 0) return false;
      f();
      return true;
    };
  }
  // ---- a battery that has one more in it
  private battery() {
    const p = this.p,
      w = this.s.w,
      a = E.player.a;
    this.quiet();
    this.hand();
    this.model?.act?.(2);
    play(0.7, (d, t) => {
      for (const q of [0, 0.045]) A.nz(d, t + q, 0.012, 0.6, { f: 3400, q: 2 });
      A.osc(d, t + 0.02, 260, 0.05, 0.25, { w: 'triangle', to: 150 });
    }, { p }); // prettier-ignore
    const m = MODEL.smoke().extra!.cell,
      at = p.clone();
    m.visible = true;
    m.position.set(0, -0.06, 0.02);
    m.rotation.set(0.4, 0.5, 0);
    if (a) a.B.bones.haR.add(m);
    else ((m.position.copy(p).y -= 0.2), w.scene.add(m));
    this.junk.push(m);
    this.jobs.push(
      this.later(1.5, () => {
        m.getWorldPosition(at);
        play(0.5, (d, t) => {
          A.osc(d, t, 3000, 0.07, 0.16, { w: 'triangle', a: 0.003, to: 2100 });
          A.osc(d, t + 0.1, 1900, 0.16, 0.08, { w: 'triangle', a: 0.01, to: 700 });
        }, { p: at }); // prettier-ignore
        overlay(w).word(at, 'chi... rp', this.voice.c, { soft: true, dur: 1.5 });
        a?.lookAt(at);
      }),
      this.later(3, () => {
        /* it is let go of the way one lets go of a beetle */
        a?.lookAt(null);
        const q = m.getWorldPosition(V());
        m.removeFromParent();
        w.scene.add(m);
        m.position.copy(q);
        const y = w.phys.ground(q.x, q.z, q.y) + 0.018;
        let v = 0,
          n = 0;
        this.jobs.push((dt) => {
          v -= 9.8 * dt;
          m.position.y += v * dt;
          m.rotation.x += v * dt * 3;
          if (m.position.y < y) {
            m.position.y = y;
            v *= -0.35;
            play(0.4, (d, t) => A.nz(d, t, 0.03, 0.5, { f: 1500, q: 1.4 }), { p: m.position });
            if (++n > 2) {
              m.rotation.set(0, 0.7, 0);
              return true;
            }
          }
          return false;
        });
      }),
    );
  }
  // ---- a pillow
  private take() {
    const a = E.player.a,
      u = E.player.pos,
      q = [...this.pillows].sort((x, y) => x.p.distanceToSquared(u) - y.p.distanceToSquared(u))[0];
    if (!q) return;
    a?.do(q.p.y - u.y < 0.5 ? 'low' : 'reach');
    play(0.5, (d, t) => A.nz(d, t, 0.2, 0.3, { k: 'pink', f: 900, to: 1700, q: 0.6, a: 0.05 }), { p: q.p });
    this.arm = q.m;
    q.m.removeFromParent();
    if (a) {
      const k = clamp(a.look.h / 1.5, 0.75, 1.1);
      q.m.position.set(0, -0.02, 0.27 * k);
      q.m.rotation.set(1.25, 0, 0);
      q.m.scale.setScalar(0.86);
      a.B.bones.chest.add(q.m);
      a.an.carry = 'loop';
    } else this.s.w.scene.add(q.m);
    this.prompt(1);
  }
  private smother() {
    const a = E.player.a,
      m = this.arm!,
      w = this.s.w,
      at = V(),
      q = new THREE.Quaternion();
    this.hand();
    if (a && a.an.carry === 'loop') a.an.carry = '';
    m.getWorldPosition(at);
    m.getWorldQuaternion(q);
    m.removeFromParent();
    m.position.copy(at);
    m.quaternion.copy(q);
    m.scale.setScalar(1);
    w.scene.add(m);
    this.arm = null;
    this.state = 'soft';
    this.prompt(-1);
    const own = !!this.model,
      top = (this.root && own ? this.root.position.y + this.model!.top : this.p.y) + (own ? 0.045 : 0.09),
      to = V(this.p.x, top, this.p.z),
      yaw = (this.root?.rotation.y ?? 0) + PI / 2,
      flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, yaw, -0.04));
    let t = 0,
      n = 0,
      hit = false,
      next = 0.9,
      far = 0;
    const dir = V(Math.sin(this.root?.rotation.y ?? 0), 0, Math.cos(this.root?.rotation.y ?? 0));
    this.jobs.push((dt) => {
      t += dt;
      const u = clamp(t / 0.34);
      if (u < 1) {
        m.position.lerpVectors(at, to, u * u * (3 - 2 * u)).y += 0.12 * Math.sin(u * PI);
        m.quaternion.slerpQuaternions(q, flat, u);
        return false;
      }
      if (!hit) {
        hit = true;
        play(0.9, (d, z) => {
          A.nz(d, z, 0.22, 0.5, { k: 'pink', f: 420, to: 200, q: 0.5, a: 0.012 });
          A.osc(d, z, 90, 0.12, 0.35, { to: 55 });
        }, { p: this.p }); // prettier-ignore
        this.o.onQuiet?.(this);
        for (const f of [...this.quieted]) f(this);
      }
      /* it has not finished. The pillow goes for a walk */
      const going = n < 4;
      if (going && t > next) {
        n++;
        next = t + this.every * 0.72;
        this.cry(Math.max(0.12, 0.34 - n * 0.06));
      }
      if (going && this.root && own && this.stop === 'pillow') {
        const v = 0.13 * (n ? 1 : 0) * (0.6 + 0.4 * Math.sin(t * 9)) * dt,
          x = this.root.position.x + dir.x * v,
          z = this.root.position.z + dir.z * v;
        if (far < 0.75 && !this.blocked(x, z, dir)) {
          far += v;
          this.root.position.x = m.position.x = this.p.x = x;
          this.root.position.z = m.position.z = this.p.z = z;
        }
      }
      const live = going ? 1 : 0;
      m.position.y = top + live * 0.006 * Math.abs(Math.sin(t * 17));
      m.rotation.z = -0.04 + live * 0.03 * Math.sin(t * 11);
      const sq = 1 - 0.1 * Math.exp(-(t - 0.34) * 9) * Math.cos((t - 0.34) * 30);
      m.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      if (going || t < next) return false;
      this.state = 'done';
      this.lamp(false);
      return true;
    });
  }
  private blocked(x: number, z: number, d: THREE.Vector3) {
    const e = V(x, this.p.y, z);
    return !this.s.w.phys.sees(e, V(x + d.x * 0.32, this.p.y, z + d.z * 0.32));
  }
  // ---- a plug
  private plugMesh(p: THREE.Vector3) {
    const m = part((b) => {
      b.use(plastic(), '#e6dcc0');
      b.box(0, -0.058, -0.011, 0.074, 0.116, 0.008, { r: 0.004 });
      b.use(dull(), '#5b2f1e');
      b.box(0, -0.014, 0.012, 0.03, 0.028, 0.034, { r: 0.007 });
    });
    const u = E.player.pos,
      d = this.wall(p);
    m.position.copy(p);
    m.rotation.y = d ?? Math.atan2(u.x - p.x, u.z - p.z);
    this.s.w.scene.add(m);
    this.junk.push(m);
    return m;
  }
  /** the way a socket faces: away from the nearest wall */
  private wall(p: THREE.Vector3) {
    let best: number | null = null,
      d = 9;
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      for (const r of [0.05, 0.12, 0.2, 0.32]) {
        if (r >= d) break;
        const q = V(p.x + Math.sin(a) * 0.03, p.y, p.z + Math.cos(a) * 0.03);
        if (!this.s.w.phys.sees(q, V(p.x - Math.sin(a) * r, p.y, p.z - Math.cos(a) * r))) {
          d = r;
          best = a;
          break;
        }
      }
    }
    return best;
  }
  private cable(at: THREE.Vector3) {
    const w = this.s.w,
      m = this.plugMesh(at),
      f = m.rotation.y,
      out = V(at.x + Math.sin(f) * 0.045, at.y, at.z + Math.cos(f) * 0.045),
      from = this.root ? V(this.root.position.x, this.root.position.y + 0.03, this.root.position.z) : this.p.clone(),
      fl = floorAt(w, this.p) + 0.006,
      back = this.root?.rotation.y ?? f,
      b0 = V(from.x - Math.sin(back) * 0.1, from.y, from.z - Math.cos(back) * 0.1),
      mid = (this.o.cord || []).map((q) => this.s.pt(q)),
      /* down behind the table, along the floor and up to the wall */
      a = V(b0.x - Math.sin(back) * 0.16, fl, b0.z - Math.cos(back) * 0.16);
    const pts = [from, b0, V(a.x, lerp(b0.y, fl, 0.5), a.z), a, ...mid.map((q) => V(q.x, Math.max(q.y, fl), q.z)), V(out.x + Math.sin(f) * 0.05, fl, out.z + Math.cos(f) * 0.05), out], // prettier-ignore
      c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35),
      mesh = part((b) => {
        b.use(dull(), '#4a2a1c');
        b.tube(c.getPoints(pts.length * 9).map((q) => [q.x, q.y, q.z]), 0.0042, 5); // prettier-ignore
      });
    w.scene.add(mesh);
    this.junk.push(mesh);
    this.plug = { m, p: at, v: 0, y: at.y, t: 0 };
  }
  private pop(m: THREE.Object3D, p: THREE.Vector3) {
    const plug = m.children,
      y = this.s.w.phys.ground(p.x, p.z, p.y) + 0.02 - p.y;
    play(0.9, (d, t) => {
      A.nz(d, t, 0.018, 0.8, { f: 1900, q: 1 });
      A.osc(d, t, 240, 0.06, 0.4, { w: 'triangle', to: 90 });
      A.nz(d, t + 0.34, 0.03, 0.4, { f: 1200, q: 1.2 });
    }, { p }); // prettier-ignore
    /* only the brown half of it falls; the plate stays on the wall */
    const q = plug[plug.length - 1];
    let t = 0;
    if (q && plug.length > 1)
      this.jobs.push((dt) => {
        t += dt;
        const u = clamp(t / 0.36);
        q.position.set(Math.sin(t * 9) * 0.01, y * u * u, 0.09 * Math.sqrt(u));
        q.rotation.x = 1.5 * u;
        return u >= 1;
      });
  }
  private pull(at: THREE.Vector3) {
    this.quiet();
    this.hand(at.y - E.player.pos.y < 0.5);
    if (this.plug) this.pop(this.plug.m, at);
    this.model?.act?.(1);
    /* it does not go without a word */
    play(0.8, (d, t) => {
      A.osc(d, t, 392, 0.6, 0.12, { w: 'sawtooth', to: 70, hold: true });
      A.osc(d, t, 397, 0.6, 0.08, { w: 'square', to: 66, hold: true });
    }, { p: this.p }); // prettier-ignore
    overlay(this.s.w).word(this.p, 'eeuhh', this.voice.c, { soft: true, dur: 1 });
  }
  // ---- somebody is on the line
  private async answer() {
    const s = this.s,
      a = E.player.a,
      p = this.p;
    this.hand();
    this.model?.act?.(1);
    play(0.7, (d, t) => (A.nz(d, t, 0.02, 0.6, { f: 1800, q: 1.4 }), A.osc(d, t, 420, 0.4, 0.05, { a: 0.02 })), { p });
    if (a) a.hold('phone', 'R', 'phone');
    try {
      if (this.o.onAnswer) await this.o.onAnswer();
      else {
        /* somebody who has a great deal to say about carpets */
        await s.wait(0.5);
        for (const [t, d] of [
          ['hello hello good afternoon', 0.9],
          ['is this the lady of the house', 1.3],
        ] as [string, number][]) {
          if (!s.fast) A.say(0.95, t, d, { radio: true, pos: p });
          overlay(s.w).word(p, '(blah blah)', this.voice.c, { soft: true, dur: d + 0.2 });
          await s.wait(d + 0.25);
        }
      }
    } finally {
      if (a && a.an.carry === 'phone') {
        a.drop('R');
        a.an.carry = '';
      }
    }
    /* off the hook, so that it stays that way */
    this.model?.act?.(2);
    play(0.6, (d, t) => (A.osc(d, t, 210, 0.05, 0.4, { w: 'triangle', to: 120 }), A.nz(d, t, 0.02, 0.4, { f: 1300, q: 1 })), { p });
  }
}
/** turn something in the room into something that beeps */
export const beeper = (s: Dir, o: BeepO) => new Beeper(s, o);
// ---- somebody in the next room
export interface EarsO {
  /** whose ears: somebody, or a place */
  who: Actor | P3;
  /** how much of it gets through the wall or the floor. 0.5 */
  through?: number;
  /** how much he forgets in a second. 0.045 */
  calm?: number;
  /** what he hears, and how sure he is by now (0 to 1) */
  onHear?: (b: Beeper | null, m: number) => void;
  /** 1 = he has lifted his head, 2 = he stands still and listens, 3 = he is coming to look, 0 = he has gone back to what he was doing */
  onStage?: (n: 0 | 1 | 2 | 3, b: Beeper | null) => void;
}
export class Ears {
  /** how sure he is that there is something: 0 to 1 */
  m = 0;
  /** the most it has been */
  most = 0;
  stage: 0 | 1 | 2 | 3 = 0;
  p = V();
  private deaf = 0;
  private turn = 0;
  private mark: THREE.Sprite;
  private off: () => void;
  private last: Beeper | null = null;
  private pop = 0;
  constructor(
    public s: Dir,
    public o: EarsO,
  ) {
    this.mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    this.mark.renderOrder = 41;
    this.mark.visible = false;
    s.w.scene.add(this.mark);
    this.off = s.hook((dt) => this.tick(dt));
  }
  /** for so many seconds he hears nothing: somebody has dropped a wrench, or is telling him about her aunt */
  cover(sec: number) {
    this.deaf = Math.max(this.deaf, sec);
    return this;
  }
  /** he forgets half of it */
  ease(k = 0.5) {
    this.m *= k;
    return this;
  }
  /** a noise at `p` that carries `reach` metres. What `hush` calls for every ring that arrives */
  hear(p: THREE.Vector3, reach: number, b: Beeper | null = null) {
    if (this.deaf > 0 || E.cine) return;
    const d = Math.hypot(p.x - this.p.x, (p.y - this.p.y) * 0.6, p.z - this.p.z),
      k = (1.25 - d / reach) * (this.o.through ?? 0.5) * (0.12 + reach * 0.022);
    if (k <= 0) return;
    this.m = clamp(this.m + k);
    this.most = Math.max(this.most, this.m);
    this.last = b;
    this.pop = 1;
    const a = this.o.who;
    if (a instanceof Actor && this.m > 0.12) {
      a.lookAt(p);
      this.turn = 1.3;
    }
    this.o.onHear?.(b, this.m);
  }
  listen(b: Beeper) {
    b.heard.push((q, d) => {
      const e = Math.hypot(q.p.x - this.p.x, (q.p.y - this.p.y) * 0.6, q.p.z - this.p.z);
      if (!(q as any)._e) (q as any)._e = new Map<Ears, number>();
      const m = (q as any)._e as Map<Ears, number>;
      /* once for every cry, at the moment the ring gets there */
      if (d >= e && m.get(this) !== q.cries) {
        m.set(this, q.cries);
        this.hear(q.p, q.reach, q);
      }
    });
    return this;
  }
  stop() {
    this.off();
    this.mark.removeFromParent();
    if (this.o.who instanceof Actor) this.o.who.lookAt(null);
  }
  private tick(dt: number) {
    const a = this.o.who;
    if (a instanceof Actor) a.headPos(this.p);
    else this.p.copy(this.s.pt(a)).y += 1.6;
    this.deaf = Math.max(0, this.deaf - dt);
    if (!E.cine) this.m = Math.max(0, this.m - dt * (this.o.calm ?? 0.045));
    if (this.turn > 0 && (this.turn -= dt) <= 0 && a instanceof Actor) a.lookAt(null);
    const g = this.stage,
      n = (this.m >= 0.97 ? 3 : this.m > (g >= 2 ? 0.52 : 0.62) ? 2 : this.m > (g >= 1 ? 0.16 : 0.28) ? 1 : 0) as 0 | 1 | 2 | 3;
    if (n !== g && !(g === 3 && this.m > 0.8)) {
      this.stage = n;
      this.o.onStage?.(n, this.last);
    }
    this.pop = Math.max(0, this.pop - dt * 3);
    const on = this.m > 0.1 && !E.cine;
    this.mark.visible = on;
    if (on) {
      const k = 1 + 0.35 * this.pop,
        q = earTex(Math.max(1, this.stage));
      if (this.mark.material.map !== q) {
        this.mark.material.map = q;
        this.mark.material.needsUpdate = true;
      }
      this.mark.position.set(this.p.x, this.p.y + 0.34 + 0.02 * Math.sin(E.t * 3), this.p.z);
      this.mark.scale.setScalar((0.22 + 0.24 * this.m) * k);
      this.mark.material.rotation = 0.09 * Math.sin(E.t * 2.3);
      this.mark.material.opacity = smooth(0.1, 0.22, this.m);
      if (!E.draw) return;
      const v = V().copy(this.p).project(E.cam);
      ui.threat(this.m * 0.75, this.stage >= 3 ? 1 : 0, v.z > 1 ? 1 - clamp(v.x * 0.5 + 0.5) : clamp(v.x * 0.5 + 0.5), 0.86);
    }
  }
}
/** an ear, drawn with a marker, and one, two or three waves that get to it */
function earTex(n: number) {
  let q = words.get('ear' + n);
  if (!q) {
    const [cv, g] = canvas(192, 192),
      c = n > 2 ? '#ff6a48' : n > 1 ? '#ffb454' : '#f7ecd6',
      dark = 'rgba(10,19,21,.92)',
      ink = (w: number, col: string) => {
        g.lineWidth = w;
        g.strokeStyle = col;
        g.stroke();
      };
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    // prettier-ignore
    spline(g, [[70, 168], [50, 158], [46, 136], [32, 108], [26, 74], [42, 40], [76, 26], [108, 40], [120, 74], [108, 104], [92, 122], [90, 146], [84, 162]], true);
    ink(17, dark);
    g.fillStyle = c;
    g.fill();
    // prettier-ignore
    for (const l of [[[50, 96], [48, 72], [62, 52], [82, 52], [94, 70], [88, 90], [76, 104]], [[74, 74], [64, 92], [72, 112], [66, 130]]] as P2[][]) {
      g.beginPath();
      spline(g, l);
      ink(9, dark);
    }
    for (const [w, col] of [
      [20, dark],
      [9, c],
    ] as [number, string][])
      for (let i = 0; i < n; i++) {
        g.beginPath();
        g.arc(70, 82, 66 + i * 22, -0.5 + i * 0.05, 0.42 - i * 0.05);
        ink(w, col);
      }
    words.set('ear' + n, (q = canvasTex(cv)));
    q.userData.keep = true;
  }
  return q;
}
export const listener = (s: Dir, o: EarsO) => new Ears(s, o);
// ---- all of them
export interface HushO {
  /** the words at the top while something beeps */
  goal?: string | ((beeping: Beeper[]) => string);
  /** who begins when. `'worse'` (the default): one, then two more, then the next, and the last one waits until everything is quiet. `'all'`: at once */
  order?: 'worse' | 'all';
  ears?: Ears | Ears[];
  onStart?: (b: Beeper) => void;
  onQuiet?: (b: Beeper, left: number) => void;
  /** everything is quiet, and one more has not begun yet */
  onSilence?: () => void;
}
export interface HushR {
  secs: number;
  /** how sure he was at the worst moment: 0 = he never lifted his head, 1 = he had his foot on the ladder */
  heard: number;
  /** how often they have cried between them */
  cries: number;
  /** their names, in the order in which they were made to stop */
  order: string[];
}
/** wait until all of them have been made to stop */
export async function hush(s: Dir, list: Beeper[], o: HushO = {}): Promise<HushR> {
  const ears = o.ears ? (Array.isArray(o.ears) ? o.ears : [o.ears]) : [],
    order: string[] = [],
    begun = new Set<Beeper>(),
    quiet = new Set<Beeper>();
  let secs = 0,
    calm = 0,
    told = false,
    goal = '',
    mine: Want | null = null,
    near = { key: '', p: V() };
  const go = (b: Beeper | undefined, after = 0) => {
    if (!b || begun.has(b)) return;
    begun.add(b);
    if (b.state === 'off') b.start(after);
    o.onStart?.(b);
  };
  for (const b of list) {
    for (const e of ears) e.listen(b);
    if (b.state !== 'off') begun.add(b);
    b.quieted.push(() => {
      quiet.add(b);
      order.push(b.name);
      calm = 0;
      o.onQuiet?.(b, list.length - quiet.size);
    });
  }
  if (o.order === 'all') list.forEach((b, i) => go(b, i * 0.37));
  else go(list[0], 0.3);
  const n = list.length;
  const say = () => {
    const on = list.filter((b) => b.state === 'on'),
      t = typeof o.goal === 'string' ? o.goal : o.goal ? o.goal(on) : on.length > 1 ? 'Make them stop' : 'Make it stop';
    if (on.length && t !== goal) s.goal((goal = t));
  };
  await s.until(() => {
    const dt = E.dt || 1 / 60;
    secs += dt;
    calm += dt;
    if (o.order !== 'all') {
      /* it gets worse, and then it gets quiet, and then there is one more */
      if (n > 1 && (quiet.size >= 1 ? calm > 0.7 : secs > 13)) go(list[1]);
      if (n > 3 && begun.has(list[1]) && (calm > 2.2 || quiet.size >= 2)) go(list[2]);
      if (n > 4 && quiet.size >= 2 && calm > 0.9) go(list[3]);
      if (quiet.size === n - 1 && !begun.has(list[n - 1])) {
        if (!told) {
          told = true;
          s.goal((goal = ''));
          o.onSilence?.();
        }
        if (calm > 3.1) go(list[n - 1]);
      }
    }
    say();
    /* the moth and the test player go to the nearest one that is loud */
    let best: ReturnType<Beeper['next']> = null,
      bd = 1e9;
    for (const b of list) {
      const q = b.next(),
        d = q ? q.p.distanceTo(E.player.pos) : 1e9;
      if (d < bd) ((bd = d), (best = q));
    }
    if (best) {
      if (!s.want || s.want === mine) {
        const u = E.player.pos,
          here = Math.hypot(best.p.x - u.x, best.p.z - u.z) < best.r * 0.9 && Math.abs(best.p.y - u.y - 0.9) < 1.9,
          key = best.id + best.label + here;
        if (mine && s.want === mine && key === near.key && (here || near.p.distanceTo(best.p) < 0.35)) return false;
        near = { key, p: best.p.clone() };
        const q = here || best.mark ? null : stand(s.w, best.p, best.r - 0.05);
        s.want = mine = q ? { k: 'use', p: q, r: 0.3, id: best.id } : { k: 'use', p: best.p, r: best.r * 0.95, id: best.id };
      }
    } else if (mine && s.want === mine) s.want = mine = null;
    return quiet.size === n;
  });
  if (mine && s.want === mine) s.want = null;
  if (goal) s.goal('');
  /* the last word of the last one */
  await s.wait(1.9);
  return { secs: Math.round(secs * 10) / 10, heard: Math.max(0, ...ears.map((e) => e.most)), cries: list.reduce((a, b) => a + b.cries, 0), order };
}

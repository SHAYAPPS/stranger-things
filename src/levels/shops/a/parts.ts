// What the Blue Heron, Sound Barn, Kivela's Hardware and Peltier & Son have in common: a handful of paints, one picture per shop with everything on it
// that has words, things that slide and turn, one prompt for many things of the same kind, and the small sounds of a shop.
import * as THREE from 'three';
import type { Inter, LightDef, World } from '../../../core/world';
import type { Dir } from '../../../story/director';
import type { Mini } from '../../../story/mini';
import type { Shop, When } from '../shell';
import { Builder } from '../../../gfx/builder';
import { glow, mat } from '../../../gfx/materials';
import { canvasTex } from '../../../gfx/textures';
import { F, fit, paint } from '../../../kit/signs';
import type { Day } from '../../../kit/current';
import { clock } from '../../town/plan';
import { A, type Loop } from '../../../core/audio';
import { E } from '../../../core/engine';
import { ui } from '../../../ui/ui';
import { NUMBERS, phone } from '../../../play/phone';
import { minds } from '../../../play/talk';
import { canvas, clamp, damp, PI, rng, TAU, V } from '../../../core/util';
export type G2 = CanvasRenderingContext2D;
export type Pt = (g: G2, w: number, h: number) => void;
/** which free afternoon it is */
export type Day3 = 'mon' | 'wed' | 'sat';
/** three ways to dress a shop: from Monday night on it is Wednesday in here, and from Saturday on it is Saturday */
export const dressed = (day?: string): Day3 => (!day || day === 'mon' ? 'mon' : ['sat', 'sun', 'week'].includes(day) ? 'sat' : 'wed');
/** the exact day, for everything with a date on it. The town knows it; if that does not go with what the scene asks for, the scene is right */
export const today = (w: World, d: Day3): Day => (w.obj.day && dressed(w.obj.day) === d ? w.obj.day : d);
/** what a clock on the wall says: the time of the town, and the minutes that this one is off */
export const hour = (v: When, d: Day, off = 0): [h: number, m: number] => {
  const t = Math.round(clock(v, d) * 60 + off);
  return [Math.floor(t / 60) % 24, t % 60];
};

// ---------- paints: the same few everywhere, coloured by vertex, so that a whole shop is a few draw calls
export const M = {
  paint: () => mat(null, { rough: 0.55, key: 'ipaint' }),
  gloss: () => mat(null, { rough: 0.25, key: 'china' }),
  dull: () => mat(null, { rough: 0.92, key: 'adull' }),
  /* the sky in the reflections is turned down: indoors it made every tap blue */
  chrome: () => mat(null, { rough: 0.24, metal: 0.85, env: 0.55, key: 'achrome' }),
  brass: () => mat(null, { rough: 0.34, metal: 0.85, key: 'abrass' }),
  vinyl: () => mat(null, { rough: 0.45, key: 'vinyl' }),
  wood: () => mat('wood', { rough: 0.6 }),
  cloth: () => mat('fabric', { rough: 1 }),
  /** what counters and tables are covered with: flecks and little boomerangs */
  laminate: () => {
    const m = mat(null, { map: flecks(), rough: 0.34, key: 'alam' });
    (m as any).tile = 0.42;
    return m;
  },
  glass: () => mat(null, { rough: 0.05, metal: 0.1, transparent: true, opacity: 0.16, env: 2.2, key: 'aglass' }),
};
let fleck: THREE.Texture | null = null;
const flecks = () => {
  if (fleck) return fleck;
  const [c, g] = canvas(256, 256),
    r = rng(58),
    cols = ['rgba(150,110,60,.55)', 'rgba(255,252,240,.8)', 'rgba(70,120,124,.5)', 'rgba(200,140,44,.55)'];
  g.fillStyle = '#e6dcc4';
  g.fillRect(0, 0, 256, 256);
  /* everything is drawn nine times, so that it goes on at the edges */
  const nine = (x: number, y: number, f: () => void) => {
    for (const a of [-256, 0, 256])
      for (const b of [-256, 0, 256]) {
        g.save();
        g.translate(x + a, y + b);
        f();
        g.restore();
      }
  };
  for (let i = 0; i < 260; i++) {
    const w = r.r(0.6, 2.2),
      a = r() * TAU,
      k = r.pick(cols);
    nine(r() * 256, r() * 256, () => {
      g.rotate(a);
      g.fillStyle = k;
      g.fillRect(-w, -0.6, w * 2, 1.2);
    });
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      k = cols[[0, 2, 3][i % 3]];
    nine(r() * 256, r() * 256, () => {
      g.rotate(a);
      g.strokeStyle = k;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-13, 7);
      g.quadraticCurveTo(-2, -9, 13, 5);
      g.quadraticCurveTo(0, 0, -13, 7);
      g.stroke();
    });
  }
  return (fleck = canvasTex(c, { repeat: true }));
};
/** colour a glowing thing: `k` above 1 makes it bloom */
export const lum = (b: Builder, m: THREE.Material, c: string, k = 1) => {
  b.use(m, c);
  b.tint.multiplyScalar(k);
  return b;
};
/** the mesh in a room that is made of this material, once the shop has been built */
export const meshOf = (S: Shop, m: THREE.Material) => S.room.g.children.filter((x: any) => x.material === m) as THREE.Mesh[];

// ---------- one big picture for everything with words on it
export interface Cell {
  /** left, bottom, right, top in the texture */
  u: [number, number, number, number];
  w: number;
  h: number;
}
const atlases = new Map<string, Atlas>();
export class Atlas {
  cells: Record<string, Cell> = {};
  tex: THREE.Texture;
  g: G2;
  W: number;
  H: number;
  /** lit by the room, like paper */
  mat: THREE.MeshStandardMaterial;
  constructor(key: string, W: number, items: Record<string, [w: number, h: number, f: Pt]>, rough = 0.78) {
    const at: Record<string, [number, number]> = {};
    let x = 3,
      y = 3,
      row = 0;
    for (const [n, [w, h]] of Object.entries(items).sort((a, b) => b[1][1] - a[1][1])) {
      if (x + w + 3 > W) {
        x = 3;
        y += row + 6;
        row = 0;
      }
      at[n] = [x, y];
      x += w + 6;
      row = Math.max(row, h);
    }
    const H = Math.ceil((y + row + 3) / 16) * 16,
      [c, g] = canvas(W, H);
    this.W = W;
    this.H = H;
    this.g = g;
    for (const [n, [w, h, f]] of Object.entries(items)) {
      const [a, b] = at[n];
      this.cells[n] = { u: [a / W, 1 - (b + h) / H, (a + w) / W, 1 - b / H], w, h };
      g.save();
      g.beginPath();
      g.rect(a, b, w, h);
      g.clip();
      g.translate(a, b);
      f(g, w, h);
      g.restore();
    }
    this.tex = canvasTex(c);
    this.mat = mat(null, { map: this.tex, rough, alphaTest: 0.4, key: 'atlas' + key });
  }
  /** paint one of them again: a new pie of the day, a different poster */
  again(n: string, f: Pt) {
    const c = this.cells[n],
      g = this.g;
    g.save();
    g.beginPath();
    g.translate(Math.round(c.u[0] * this.W), Math.round((1 - c.u[3]) * this.H));
    g.rect(0, 0, c.w, c.h);
    g.clip();
    g.clearRect(0, 0, c.w, c.h);
    f(g, c.w, c.h);
    g.restore();
    this.tex.needsUpdate = true;
  }
  /** hang it up, facing +z in the builder's present frame, centred on x, y. Without `h` it keeps its shape */
  pic(
    b: Builder,
    n: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = (w * this.cells[n].h) / this.cells[n].w,
    m: THREE.Material = this.mat,
    tint?: any,
  ) {
    const u = this.cells[n].u;
    b.use(m, tint);
    b.pic(x, y, z, w, h, u[0], u[1], u[2], u[3]);
  }
  /** lay it flat, readable from +z, turned by `yaw` */
  flat(b: Builder, n: string, x: number, y: number, z: number, w: number, yaw = 0, tint?: any) {
    b.push()
      .t(x, y, z)
      .ry(yaw)
      .rx(-PI / 2);
    this.pic(b, n, 0, 0, 0, w, undefined, this.mat, tint);
    b.pop();
  }
  /** wrap it round something with a radius: a mug, a can. `arc` is how much of the way round */
  wrap(b: Builder, n: string, x: number, y0: number, z: number, r: number, h: number, arc = 1.8, seg = 6, tint?: any) {
    const u = this.cells[n].u;
    b.use(this.mat, tint);
    let p = -1;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg - 0.5) * arc,
        s = Math.sin(a),
        c = Math.cos(a),
        U = u[0] + ((u[2] - u[0]) * i) / seg,
        q = b.v(x + s * r, y0, z + c * r, s, 0, c, U, u[1]);
      b.v(x + s * r, y0 + h, z + c * r, s, 0, c, U, u[3]);
      if (p >= 0) {
        b.tri(p, q, q + 1);
        b.tri(p, q + 1, p + 1);
      }
      p = q;
    }
  }
}
/** made once and kept: the levels come and go, the paint stays */
export const atlas = (key: string, W: number, items: () => Record<string, [w: number, h: number, f: Pt]>, rough?: number) => {
  let a = atlases.get(key);
  if (!a) atlases.set(key, (a = new Atlas(key, W, items(), rough)));
  return a;
};

// ---------- lettering
const INK = '#2a211a';
/** a card somebody has written by hand. A line that starts with '-' is small, one with '#' is big; '_' at the end underlines it */
export const card =
  (
    lines: string[],
    o: { bg?: string; fg?: string; font?: string; tape?: boolean; edge?: string; pad?: number; tilt?: number; wt?: number } = {},
  ): Pt =>
  (g, w, h) => {
    g.fillStyle = o.bg || '#f1e8cf';
    g.fillRect(0, 0, w, h);
    if (o.edge) {
      g.strokeStyle = o.edge;
      g.lineWidth = Math.max(2, h * 0.03);
      g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
    }
    const k = (l: string) => (l[0] === '#' ? 1.5 : l[0] === '-' ? 0.68 : 1),
      sum = lines.reduce((a, l) => a + k(l), 0),
      p = o.pad ?? 0.1,
      u = (h * (1 - p * 1.6)) / sum;
    let y = h * p * 0.8;
    g.fillStyle = o.fg || INK;
    if (o.tilt) {
      g.translate(w / 2, h / 2);
      g.rotate(o.tilt);
      g.translate(-w / 2, -h / 2);
    }
    for (const l of lines) {
      const s = u * k(l),
        under = l.endsWith('_'),
        t = l.replace(/^[#-]/, '').replace(/_$/, '');
      if (t) {
        fit(g, t, w / 2, y + s * 0.54, w * (1 - p), s * 0.92, o.font || F.mk, o.wt ?? 400);
        if (under) {
          const m = Math.min(g.measureText(t).width, w * 0.9);
          g.fillRect(w / 2 - m / 2, y + s * 0.95, m, Math.max(1.5, s * 0.06));
        }
      }
      y += s;
    }
    if (o.tape) {
      g.fillStyle = 'rgba(236,222,168,.75)';
      g.fillRect(w * 0.36, -2, w * 0.28, h * 0.12);
    }
    grime(g, w, h, 0.5, lines[0].length);
  };
/** a typewritten slip */
export const typed = (lines: string[], bg = '#efe7d2', fg = '#26201a'): Pt => card(lines, { bg, fg, font: F.cp, wt: 700 });
/** thumbs, years, coffee */
/** a cylinder with both ends. The builder leaves out the end that stands on the floor, which is wrong for a thing that lies or hangs */
export const rod = (b: Builder, x: number, y: number, z: number, r0: number, r1: number, h: number, seg = 12) => {
  b.push().t(0, y - 0.001, 0);
  b.cyl(x, 0.001, z, r0, r1, h, seg);
  b.pop();
};
export type Note = [x: number, y: number, w: number, h: number, lines: string[], paper: string, turn: number, font?: string];
/** a cork board and what people have pinned to it */
export const corkboard =
  (seed: number, notes: Note[]): Pt =>
  (g, w, h) => {
    g.fillStyle = '#b08a58';
    g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = r.pick(['rgba(70,40,14,.25)', 'rgba(230,190,130,.3)', 'rgba(40,20,6,.2)']);
      g.fillRect(r() * w, r() * h, r.r(1, 4), r.r(1, 3));
    }
    for (const [x, y, cw, ch, t, bg, a, f] of notes) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = 'rgba(30,14,4,.35)';
      g.fillRect(3, 4, cw, ch);
      g.save();
      g.beginPath();
      g.rect(0, 0, cw, ch);
      g.clip();
      card(t, { bg, font: f, wt: f ? 700 : 400 })(g, cw, ch);
      g.restore();
      g.fillStyle = r.pick(['#a8281c', '#2f5a5a', '#d9a032', '#e8e0cc']);
      g.beginPath();
      g.arc(cw / 2, 7, 5, 0, 7);
      g.fill();
      g.restore();
    }
  };
export const grime = (g: G2, w: number, h: number, k = 1, seed = 3) => {
  const r = rng(seed * 13 + 5);
  for (let i = 0; i < 24 * k; i++) {
    g.fillStyle = r() < 0.6 ? `rgba(70,40,14,${r.r(0.015, 0.06)})` : `rgba(255,250,235,${r.r(0.02, 0.07)})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, r.r(2, w * 0.18), r.r(1, h * 0.09), r() * 3, 0, 7);
    g.fill();
  }
};
/** break a text into lines that fit */
export function wrap(g: G2, t: string, w: number): string[] {
  const out: string[] = [];
  for (const p of t.split('\n')) {
    let l = '';
    for (const q of p.split(' ')) {
      const n = l ? l + ' ' + q : q;
      if (l && g.measureText(n).width > w) {
        out.push(l);
        l = q;
      } else l = n;
    }
    out.push(l);
  }
  return out;
}

// ---------- the soft dark places under and behind things, and the paths that feet have worn. One draw call for all of them
const soft = () =>
  paint('asoft', 64, 64, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const f = (q: number, n: number) => {
          const k = clamp(Math.min(q + 0.5, n - q - 0.5) / (n * 0.25));
          return k * k * (3 - 2 * k);
        };
        d.data.set([255, 255, 255, Math.round(255 * f(x, w) * f(y, h))], (y * w + x) * 4);
      }
    g.putImageData(d, 0, 0);
  });
/** a soft patch on the floor. `edge` is how wide it fades out, `turn` its yaw */
export function shade(
  b: Builder,
  x: number,
  z: number,
  w: number,
  d: number,
  o: { edge?: number; c?: string; y?: number; turn?: number; k?: number } = {},
) {
  const e = Math.min(o.edge ?? 0.14, w / 2, d / 2),
    y = o.y ?? 0.0165;
  b.use(
    mat(null, { map: soft(), transparent: true, opacity: o.k ?? 0.5, rough: 1, env: 0, decal: true, key: 'asoft' + (o.k ?? 0.5) }),
    o.c || '#050302',
  );
  b.push().t(x, y, z);
  if (o.turn) b.ry(o.turn);
  const X = [-w / 2 - e, -w / 2 + e, w / 2 - e, w / 2 + e],
    Z = [d / 2 + e, d / 2 - e, -d / 2 + e, -d / 2 - e],
    U = [0, 0.25, 0.75, 1];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      b.quad(
        [X[i], 0, Z[j]],
        [X[i + 1], 0, Z[j]],
        [X[i + 1], 0, Z[j + 1]],
        [X[i], 0, Z[j + 1]],
        [U[i], U[j], U[i + 1], U[j], U[i + 1], U[j + 1], U[i], U[j + 1]],
      );
  b.pop();
}

// ---------- things that move
/** a number on its way to another number. `f` hears about it only while it changes */
export class Ease {
  k: number;
  to: number;
  constructor(
    public f: (k: number) => void,
    public rate = 7,
    k = 0,
  ) {
    this.k = this.to = k;
    f(k);
  }
  go(to: number) {
    this.to = to;
    return this;
  }
  tick(dt: number) {
    if (this.k === this.to) return;
    this.k = Math.abs(this.k - this.to) < 0.0015 ? this.to : damp(this.k, this.to, this.rate, dt);
    this.f(this.k);
  }
}
/** do something every frame while the inside of the shop can be seen */
export const alive = (w: World, S: Shop, f: (dt: number, t: number) => void) =>
  w.ups.push((dt, t) => {
    if (!S.room || S.room.on) f(dt, t);
  });
/** something that is there while the player is inside (a hum, a song) and gone when they leave, or when the level closes */
export function whileIn(w: World, S: Shop, start: () => () => void) {
  let off: (() => void) | null = null;
  w.ups.push(() => {
    const n = w.here?.n || '',
      inside = n === S.id || n.startsWith(S.id + '.');
    if (inside && !off && A.c?.state === 'running') off = start();
    else if (!inside && off) {
      off();
      off = null;
    }
  });
  w.disposables.push({
    dispose() {
      off?.();
      off = null;
    },
  });
}
/** a group that stands in the shop at x, y, z, turned by yaw, and is switched off with it. Call it when the shop has been built */
export function part(S: Shop, x: number, y: number, z: number, yaw = 0, o: THREE.Object3D = new THREE.Group()) {
  o.position.copy(S.at(x, y, z));
  o.rotation.y = S.yaw(yaw);
  S.room.g.add(o);
  return o;
}
/** let a light go through a list of meshes, so that they dim with it */
export const lights = (l: LightDef, ...m: (THREE.Mesh | THREE.Mesh[])[]) => (l.mesh = m.flat());

// ---------- sounds that only a shop makes
/** build a sound on the spot. Nothing happens while the audio is still locked */
export function snd(
  p: THREE.Vector3 | undefined,
  v: number,
  f: (d: AudioNode, t: number) => void,
  rev = 0.12,
  ref?: number,
  bus?: 'amb' | 'sfx' | 'music',
) {
  const c = A.c;
  if (!c || c.state !== 'running') return;
  f(A.node({ p, v, rev, ref, bus }), c.currentTime + 0.005);
}
export const S_ = {
  /** the bell on a counter */
  ding: (p: THREE.Vector3, r = 1) => snd(p, 0.5, (d, t) => A.bellAt(d, t, 2093 * r, 0.42, 2.4, false), 0.3),
  /** wood on wood, and the stop at the end */
  drawer: (p: THREE.Vector3, out = true) =>
    snd(p, 0.6, (d, t) => {
      A.nz(d, t, 0.24, 0.3, { k: 'pink', f: out ? 420 : 760, to: out ? 820 : 380, q: 1.1, a: 0.03 });
      A.osc(d, t + 0.2, 150, 0.08, 0.5, { to: 80 });
      A.nz(d, t + 0.2, 0.05, 0.35, { f: 900, q: 1 });
    }),
  /** an old register: three keys go down, the bell, the drawer */
  till: (p: THREE.Vector3, bell = true) =>
    snd(
      p,
      0.55,
      (d, t) => {
        for (let i = 0; i < 3; i++) {
          A.nz(d, t + i * 0.13, 0.03, 0.6, { f: 1500 + i * 180, q: 1.3 });
          A.osc(d, t + i * 0.13, 210, 0.05, 0.4, { to: 110 });
        }
        if (bell) A.bellAt(d, t + 0.46, 1760, 0.5, 1.5, false);
        A.nz(d, t + 0.46, 0.2, 0.5, { k: 'pink', f: 500, to: 1100, q: 0.8, a: 0.02 });
        for (let i = 0; i < 5; i++) A.osc(d, t + 0.6 + i * 0.021, 2600 + ((i * 733) % 1900), 0.09, 0.05);
        A.osc(d, t + 0.64, 120, 0.12, 0.6, { to: 60 });
      },
      0.18,
    ),
  /** a seat on a dry bearing: three squeaks, each one lower */
  squeak: (p: THREE.Vector3, r = 1) =>
    snd(p, 0.3, (d, t) => {
      for (let i = 0; i < 4; i++)
        A.osc(d, t + i * (0.16 + i * 0.05), (940 - i * 90) * r, 0.1, 0.12, { w: 'triangle', to: (1120 - i * 100) * r, a: 0.03 });
      A.nz(d, t, 0.9, 0.12, { k: 'pink', f: 500, to: 160, q: 1.2, a: 0.05 });
    }),
  /** crockery, a spoon */
  clink: (p: THREE.Vector3, r = 1) =>
    snd(p, 0.3, (d, t) => {
      A.osc(d, t, 2900 * r, 0.16, 0.2);
      A.osc(d, t, 4410 * r, 0.1, 0.12);
      A.osc(d, t + 0.07, 3170 * r, 0.12, 0.1);
    }),
  tick: (p: THREE.Vector3, r = 1, v = 0.2) =>
    snd(p, v, (d, t) => {
      A.nz(d, t, 0.012, 0.8, { f: 2600 * r, q: 3 });
      A.osc(d, t, 640 * r, 0.02, 0.3, { to: 300 });
    }),
  /** a knob, a latch, something small and metal falling into place */
  clunk: (p: THREE.Vector3, r = 1) =>
    snd(p, 0.6, (d, t) => {
      A.osc(d, t, 130 * r, 0.12, 0.7, { to: 60 });
      A.nz(d, t, 0.04, 0.6, { f: 1200 * r, q: 1 });
      A.osc(d, t + 0.02, 730 * r, 0.1, 0.1);
    }),
};
const beds = new Map<string, AudioBuffer>();
/**
 * A sound that goes round and round and is worked out once, sample by sample: forty clocks, a cat. One player instead of forty.
 * `f(L, R, rate)` fills the two sides. `lp` is a filter you can turn; `from` starts it at that second instead of anywhere
 */
export function bed(
  key: string,
  sec: number,
  f: (l: Float32Array, r: Float32Array, sr: number) => void,
  o: { p?: THREE.Vector3; v?: number; ref?: number; rev?: number; lp?: number; bus?: 'amb' | 'sfx' | 'music'; from?: number } = {},
): Loop {
  const c = A.c;
  if (!c) return A.loop('');
  let B = beds.get(key);
  if (!B || B.sampleRate !== c.sampleRate) {
    B = c.createBuffer(2, Math.round(c.sampleRate * sec), c.sampleRate);
    f(B.getChannelData(0), B.getChannelData(1), c.sampleRate);
    beds.set(key, B);
  }
  const d = A.node({ p: o.p, v: 0, ref: o.ref, rev: o.rev, bus: o.bus || 'amb' }) as GainNode,
    s = c.createBufferSource(),
    fl = c.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = o.lp ?? 20000;
  s.buffer = B;
  s.loop = true;
  s.connect(fl);
  fl.connect(d);
  s.start(c.currentTime, o.from ?? Math.random() * sec);
  d.gain.setTargetAtTime(o.v ?? 1, c.currentTime, 0.4);
  let dead = false;
  const L: Loop = {
    g: d,
    f: fl,
    vol: (v, k = 0.25) => {
      if (!dead) d.gain.setTargetAtTime(v, c.currentTime, k);
      return L;
    },
    rate: (r) => {
      if (!dead) s.playbackRate.setTargetAtTime(r, c.currentTime, 0.1);
      return L;
    },
    at: () => L,
    stop: (k = 0.4) => {
      if (dead) return;
      dead = true;
      d.gain.setTargetAtTime(0, c.currentTime, k);
      s.stop(c.currentTime + k * 6);
      setTimeout(() => d.disconnect(), k * 7000);
    },
  };
  return L;
}

/** water from a tap into a steel sink, for `bed('tap', 2, stream, …)` */
export function stream(l: Float32Array, r: Float32Array, sr: number) {
  const n = l.length,
    k = Math.floor(sr * 0.15);
  [l, r].forEach((d, side) => {
    const R = rng(41 + side),
      x = new Float32Array(n + k);
    let a = 0,
      b = 0;
    for (let i = 0; i < n + k; i++) {
      a += (R() * 2 - 1 - a) * 0.45;
      b += (a - b) * 0.08;
      x[i] = (a - b) * 0.3;
    }
    for (let i = 0; i < n; i++) d[i] = i < k ? x[i] * Math.sqrt(i / k) + x[n + i] * Math.sqrt(1 - i / k) : x[i];
    /* the bubbles in it: each one a very short whistle that goes up */
    for (let j = 0; j < 30; j++) {
      const at = Math.floor(R() * n),
        f = 480 + R() * 1300,
        len = sr * (0.025 + R() * 0.04),
        v = 0.04 + R() * 0.09;
      let ph = 0;
      for (let i = 0; i < len; i++) {
        ph += (TAU * f * (1 + (0.35 * i) / len)) / sr;
        d[(at + i) % n] += Math.sin(ph) * v * Math.min(1, i / 60) * (1 - i / len) ** 2;
      }
    }
  });
}

/**
 * A door that shuts out the world: everything that is not music gets quiet. Returns what opens it again.
 * (The master levels are put back by `A.levels()`, so the sliders in the menu keep their word)
 */
export function hush(k = 0.06, s = 0.16) {
  const c = A.c;
  if (!c) return () => {};
  for (const n of ['sfx', 'amb']) {
    const g = A.bus[n]?.gain;
    g?.setTargetAtTime(g.value * k, c.currentTime, s);
  }
  return () => {
    for (const n of ['sfx', 'amb']) A.bus[n]?.gain.cancelScheduledValues(c.currentTime);
    A.levels();
  };
}
/** put headphones on somebody. Returns how to take them off */
export function headset(a: any): () => void {
  const e = a?.B?.dim?.ear as [number, number, number] | undefined,
    h = a?.B?.bones?.head as THREE.Object3D | undefined;
  if (!e || !h) return () => {};
  const b = new Builder(),
    x = Math.abs(e[0]) + 0.016,
    up = x * 1.22;
  b.use(M.dull(), '#1c1a1c');
  b.tube(
    Array.from({ length: 11 }, (_, i) => {
      const t = (i / 10) * PI;
      return [Math.cos(t) * (x + 0.006), e[1] + Math.sin(t) * up, e[2] - 0.004];
    }),
    0.0075,
    6,
  );
  for (const s of [1, -1]) {
    b.push()
      .t(s * x, e[1], e[2])
      .rz((-s * PI) / 2);
    b.lathe(
      0,
      0,
      0,
      [
        [0.036, -0.014],
        [0.044, 0],
        [0.041, 0.014],
        [0.02, 0.02],
        [0.001, 0.021],
      ],
      16,
    );
    b.use(M.chrome(), '#c8c4b8');
    b.cyl(0, 0.021, 0, 0.018, 0.018, 0.002, 12);
    b.use(M.dull(), '#1c1a1c');
    b.pop();
  }
  const o = b.build() as THREE.Object3D;
  o.traverse((m) => (m.matrixAutoUpdate = true));
  h.add(o);
  return () => {
    o.removeFromParent();
    o.traverse((m: any) => m.geometry?.dispose());
  };
}

// ---------- things people may do
/** run something with its own panel without touching what the scene wants from the player */
export async function hands<T>(s: Dir, m: Mini<T>): Promise<T> {
  const P = E.player,
    fz = P.frozen;
  s.modal++;
  P.frozen = true;
  P.vel.set(0, 0, 0);
  /* the test player looks at it for a moment, or not at all */
  if (E.input.virt) s.bg(s.wait(s.fast ? 0 : 3).then(() => void (m.bot = 1)));
  try {
    return await s.p<T>((res) => {
      m.run().then(res);
    });
  } finally {
    m.stop();
    s.modal--;
    P.frozen = fz;
  }
}
/** `pick` and `cut` borrow the scene's goal; give it back afterwards */
export async function aside<T>(s: Dir, f: () => Promise<T>): Promise<T> {
  const want = s.want,
    goal = s.goalText;
  try {
    return await f();
  } finally {
    if (!s.want) s.want = want;
    if (goal && s.goalText !== goal && !s.dead) s.goal(goal);
  }
}
/**
 * A telephone somebody can really call from. As long as nobody is listed in src/play/phone.ts there is nothing to dial, and `instead` happens:
 * a dial tone and whatever is said about it
 */
export async function telephone(
  s: Dir,
  o: { kind: 'wall' | 'desk' | 'booth'; own: string; col?: string; tag?: string; time?: string },
  instead: () => Promise<void>,
) {
  if (Object.keys(NUMBERS).length) await aside(s, () => phone(s, o as any));
  else await instead();
}
/**
 * Something on or behind a bar with stools in front of it. Whoever stands between two stools gets this one, whoever has sat down gets it too;
 * otherwise a stool would always be nearer
 */
export function overBar(s: Dir, S: Shop, it: { p: THREE.Vector3; r: number }, stand: THREE.Vector3, r = 0.8) {
  const p = it.p.clone(),
    r0 = it.r;
  s.hook(() => {
    if (s.w.here?.n !== S.id) return;
    /* behind the bar it is where it is */
    const o = S.at(0, 0, 0),
      z = S.at(0, 0, 1).sub(o),
      deep = (q: THREE.Vector3) => q.clone().sub(o).dot(z),
      front = deep(E.player.pos) > deep(p) + 0.3 && !E.player.frozen;
    it.p.copy(front ? stand : p);
    it.r = front ? r : r0;
  });
}
/**
 * One prompt for many things of the same kind (eight stools, three hundred drawers): it sits on the one in front of you.
 * `pts` in world coordinates; `label` may depend on which one it is; `ok` leaves some of them out
 */
export function nearest(
  s: Dir,
  S: Shop,
  pts: THREE.Vector3[],
  label: string | ((i: number) => string),
  f: (i: number) => Promise<void> | void,
  o: { id: string; r?: number; ok?: (i: number) => boolean; high?: boolean },
) {
  let at = 0;
  const name = (i: number) => (typeof label === 'string' ? label : label(i)),
    off = s.side(pts[0].clone(), name(0), () => f(at), { id: o.id, again: true, r: o.r ?? 1.25 }),
    it = s.w.inter.find((x) => x.id === o.id)!,
    un = s.hook(() => {
      if (s.w.here?.n !== S.id || !it.on) return;
      const P = E.player.pos,
        fx = Math.sin(E.player.cy),
        fz = Math.cos(E.player.cy);
      /* where the eye rests: a little in front, higher when the camera looks up */
      const eye = 1.25 - clamp(E.player.cp, -0.6, 0.6) * 1.9;
      let best = 1e9,
        b = -1;
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i],
          dx = q.x - P.x,
          dz = q.z - P.z;
        if (Math.abs(dx) > 2 || Math.abs(dz) > 2 || (o.ok && !o.ok(i))) continue;
        const ahead = dx * fx + dz * fz,
          side = Math.abs(dx * fz - dz * fx),
          k = Math.hypot(dx, dz) + side * 1.4 - ahead * 0.5 + (o.high ? Math.abs(q.y - P.y - eye) * 1.2 : 0);
        if (k < best) {
          best = k;
          b = i;
        }
      }
      if (b >= 0 && b !== at) {
        at = b;
        it.p.copy(pts[b]);
        it.label = name(b);
      } else if (b >= 0) it.label = name(b);
    });
  return () => {
    un();
    off();
  };
}
/** could you reach it from here, and are you looking at it? `k` is how nearly straight ahead it has to be */
function ahead(n: Inter, k = 0.35) {
  const P = E.player,
    p = n.obj ? n.obj.getWorldPosition(new THREE.Vector3()) : n.p,
    dx = p.x - P.pos.x,
    dz = p.z - P.pos.z,
    d = Math.hypot(dx, dz) || 1;
  return d <= n.r && Math.abs(p.y - P.pos.y - 0.9) <= 1.9 && (dx * Math.sin(P.cy) + dz * Math.cos(P.cy)) / d > k;
}
/**
 * People come before things. While somebody in here has something new to tell you and you are looking at them, everything of the shop's waits;
 * once they have said it, the tapes in front of them are only tapes again
 */
export function polite(s: Dir, S: Shop) {
  const w = s.w,
    off = new Set<Inter>();
  s.hook(() => {
    if (s.w !== w) return;
    const wait =
      s.w.here?.n === S.id &&
      minds(s).all.some((m) => m.it.on && (m.n < (m.says.talks?.length ?? 0) || m.b < [m.says.after ?? []].flat().length) && ahead(m.it, 0.9));
    if (wait) {
      for (const n of w.inter)
        if (n.on && n.id.startsWith(S.id + '.')) {
          n.on = false;
          off.add(n);
        }
    } else if (off.size) {
      for (const n of off) n.on = true;
      off.clear();
    }
  });
}
export type Said = [who: string, text: string, how?: Parameters<Dir['say']>[2]];
/** somebody is in the room with you. Whoever waits outside has nothing to say about what you find in here */
export function here(s: Dir, id: string) {
  const a = s.get(id);
  return !!a && (a.root.visible || aloof.has(a)) && s.w.zoneAt(a.pos) === s.w.zoneAt(E.player.pos);
}
/** people a close look goes through: they are not drawn for as long as it lasts, but they are there */
const aloof = new WeakSet<object>();
/** what has been said about things in this scene. Nobody makes the same remark twice */
const heard = new WeakMap<Dir, Set<string>>();
/** a line in a shop: part of what the player has started. It waits while the story is speaking, and never cuts it off */
export const tell = (s: Dir, id: string, text: string, how: Said[2] = {}) => s.say(id, text, { pri: 1, ...how });
/**
 * What people say about something, by who is being played: `{ june: [['me', '...'], ['toby', '...']], dez: [...] }`. 'me' is the player.
 * A line of somebody who is not in the room is left out, and so is your answer to it. It is said once a scene, and whoever starts something new ends it.
 * `pri` as in `s.say`: 1 for what the player has asked for by touching something, 0 for what they say of their own accord
 */
export async function remark(s: Dir, by: Record<string, Said[]>, pri = 1) {
  const me = E.player.a?.id || 'june',
    said = heard.get(s) || new Set<string>(),
    lines = by[me] || by['*'] || [],
    key = lines.map((l) => l[1]).join();
  if (said.has(key)) return;
  heard.set(s, said.add(key));
  let gone = false,
    n = 0;
  for (const [w, t, h] of lines) {
    const id = w === 'me' ? me : w;
    if (id === me ? gone : (gone = !here(s, id))) continue;
    if (n++ && s.line) return;
    let out = false;
    await tell(s, id, t, { pri, ...h, start: () => (out = true) });
    if (out) continue;
    /* the story has been talking all the while. If nothing has been said yet, it keeps for another time */
    if (n === 1) said.delete(key);
    return;
  }
}
/** has it been quiet for a moment? Nobody talking, nobody bent over something. For everything that people say or do of their own accord */
export function lull(s: Dir) {
  let t = 0;
  s.hook((dt) => (t = s.line || E.cine || s.modal || ui.docOpen ? 0 : t + dt));
  return (sec = 1.2) => t >= sec;
}
/** `remark` as soon as it is quiet, or not at all if that takes longer than `lim` seconds */
export function blurt(s: Dir, quiet: (sec?: number) => boolean, by: () => Record<string, Said[]>, lim = 6) {
  const at = s.w.here,
    end = s.t + lim;
  s.bg(s.until(() => quiet() || s.t > end).then(() => (s.t > end || s.w.here !== at ? undefined : remark(s, by(), 0))));
}
/**
 * A look at something small: the camera goes there, `f` says something about it, and you have the controls back. It lasts at least `hold` seconds,
 * longer for whatever there is to read; walking ends it at any time, and people finish their sentences while you go
 */
export async function peek(
  s: Dir,
  o: { from: THREE.Vector3; to?: THREE.Vector3; look: THREE.Vector3; fov?: number; dof?: number; range?: number; glow?: number; hold?: number },
  f: () => Promise<void>,
) {
  const hold = s.fast ? 0 : (o.hold ?? 3.5);
  let job = Promise.resolve();
  await aside(s, () =>
    s.cut(
      async () => {
        /* nobody stands between you and what you are looking at, not even you */
        const line = new THREE.Line3(o.from.clone().setY(0), o.look.clone().setY(0)),
          q = new THREE.Vector3(),
          inWay = s.w.actors.filter(
            (a) => a.root.visible && line.closestPointToPoint(q.copy(a.pos).setY(0), true, new THREE.Vector3()).distanceTo(q) < 0.5,
          );
        for (const a of inWay) ((a.root.visible = false), aloof.add(a));
        s.bg(
          s.shot({
            from: o.from,
            to: o.to || o.from.clone().lerp(o.look, 0.08),
            look: o.look,
            fov: o.fov ?? 34,
            dur: 14,
            dof: o.dof ?? 0.7,
            range: o.range ?? 1.4,
            hand: 0.35,
            glow: o.glow,
          }),
        );
        let t = 0,
          free = 0,
          over = false,
          gone = false;
        const un = s.hook((dt) => {
          const i = E.input,
            m = Math.hypot(i.mx, i.my);
          t += dt;
          if (m < 0.2) free += dt;
          if (t > 0.5 && ((m > 0.6 && free > 0.1) || i.hit.has('crouch') || (over && (i.hit.has('use') || i.hit.has('skip'))))) gone = true;
        });
        job = s
          .wait(0.5)
          .then(f)
          .then(() => void (over = true));
        job.catch(() => {});
        if (hold > 7) ui.hint([['W S', 'Step back']], 4);
        try {
          await s.until(() => gone || (over && t > hold));
        } finally {
          un();
          for (const a of inWay) ((a.root.visible = true), aloof.delete(a));
        }
        if (hold > 7) ui.hint([]);
        if (!gone) await s.wait(0.25);
      },
      { bars: false },
    ),
  );
  await job;
}

export interface Seat {
  /** where the body goes. That is the spot the feet belong to, not the height of the seat: the floor for a chair, the foot rail for a stool */
  p: THREE.Vector3;
  yaw: number;
  /** where you are when you have got up */
  off: THREE.Vector3;
  /** a seat that turns hears by how much */
  turn?: (a: number) => void;
}
/** sit down like a customer: look about, touch what is in reach, turn if the seat turns. Walk, and you are up again */
export async function sitDown(s: Dir, t: Seat, o: { f?: () => Promise<void>; up?: string } = {}) {
  const P = E.player,
    a = P.a;
  if (!a || P.mode !== 'foot' || P.frozen) return;
  const block = P.blockU;
  let up = false,
    moved = false,
    v = 0,
    free = 0,
    sat = 0;
  P.frozen = P.lookOnly = true;
  P.crouch = false;
  P.vel.set(0, 0, 0);
  P.pos.copy(t.p);
  P.yaw = P.cy = a.yaw = t.yaw;
  a.speed = 0;
  a.an.mode = 'sit';
  /* nothing pushes you off your own seat */
  P.blockU = (p) => {
    p.x = t.p.x;
    p.z = t.p.z;
  };
  const un = s.side(t.p.clone().setY(t.p.y + 0.8), o.up || 'Get up', () => void (up = true), { id: 'getup', r: 0.9 }),
    it = s.w.inter.find((n) => n.id === 'getup');
  ui.hint(
    t.turn
      ? [
          ['A D', 'Turn'],
          ['W S', o.up || 'Get up'],
        ]
      : [['W S', o.up || 'Get up']],
    4,
  );
  try {
    if (o.f) s.bg(o.f());
    await s.p<void>((res) =>
      s.hook((dt) => {
        const i = E.input;
        /* a scene has put you somewhere else: then you are not sitting any more */
        if (Math.hypot(P.pos.x - t.p.x, P.pos.z - t.p.z) > 0.3) {
          moved = true;
          return res();
        }
        if (E.cine || s.modal || E.paused) return;
        /* somebody to talk to, or something in reach, comes before getting up. Your legs know how to do that anyway */
        if (it) it.r = s.w.inter.some((n) => n !== it && n.on && ahead(n)) ? -1 : 0.9;
        /* whoever arrives with a key held down lets go of it first */
        if (Math.hypot(i.mx, i.my) < 0.2) free += dt;
        /* the test player turns once and gets up again */
        if (s.fast && (sat += dt) > 1.2) up = true;
        if (free > 0.15 && t.turn) {
          v = clamp(v - (s.fast ? 1 : i.mx) * dt * 16, -9, 9) * Math.exp(-dt * 0.9);
          if (Math.abs(v) > 0.03) {
            P.yaw += v * dt;
            t.turn(v * dt);
          }
        }
        if (up || (free > 0.15 && (Math.abs(i.my) > 0.6 || (!t.turn && Math.abs(i.mx) > 0.6)))) res();
      }),
    );
  } finally {
    un();
    P.blockU = block;
    P.frozen = P.lookOnly = false;
    a.an.mode = 'loco';
    a.an.hipDrop = 0;
    if (P.a === a && !s.dead && !moved) P.pos.copy(t.off);
    ui.hint([]);
  }
}

// ---------- things on counters
/** a sugar pourer, ketchup, napkins, salt and pepper: what stands on every table */
export function condiments(b: Builder, x: number, y: number, z: number, yaw = 0) {
  b.push().t(x, y, z).ry(yaw);
  b.use(M.chrome(), '#c4c2ba');
  b.box(0, 0, 0, 0.085, 0.125, 0.1, { r: 0.012 });
  b.cyl(0.12, 0.085, 0.02, 0.032, 0.02, 0.04, 10);
  for (const s of [0, 1]) b.cyl(-0.1 - s * 0.052, 0.062, 0.03, 0.018, 0.013, 0.018, 8);
  b.use(M.gloss(), '#e8e4d8');
  b.cyl(0.12, 0, 0.02, 0.034, 0.034, 0.085, 10);
  b.cyl(-0.1, 0, 0.03, 0.018, 0.018, 0.062, 8);
  b.col('#4a4038');
  b.cyl(-0.152, 0, 0.03, 0.018, 0.018, 0.062, 8);
  b.col('#a8281c');
  b.lathe(
    0.03,
    0,
    -0.09,
    [
      [0.03, 0],
      [0.032, 0.1],
      [0.014, 0.15],
      [0.012, 0.19],
    ],
    10,
  );
  b.col('#f2ede0');
  b.cyl(0.03, 0.185, -0.09, 0.014, 0.011, 0.022, 8);
  b.pop();
}
/** a mug with a handle, standing on y. `ring` leaves a brown line inside, as every mug here has, but one */
export function mug(
  b: Builder,
  x: number,
  y: number,
  z: number,
  yaw: number,
  col: string,
  o: { h?: number; r?: number; ring?: boolean; coffee?: boolean } = {},
) {
  const h = o.h ?? 0.092,
    r = o.r ?? 0.039;
  b.push().t(x, y, z).ry(yaw);
  b.use(M.gloss(), col);
  b.lathe(
    0,
    0,
    0,
    [
      [r * 0.8, 0],
      [r * 0.98, 0.01],
      [r, h * 0.5],
      [r, h],
      [r * 0.88, h],
      [r * 0.86, 0.012],
      [0.001, 0.01],
    ],
    14,
  );
  b.tube(
    [
      [r * 0.95, h * 0.8, 0],
      [r + 0.02, h * 0.82, 0],
      [r + 0.028, h * 0.5, 0],
      [r + 0.018, h * 0.22, 0],
      [r * 0.95, h * 0.24, 0],
    ],
    0.0055,
    6,
    false,
  );
  if (o.coffee) {
    b.col('#2a150a');
    b.cyl(0, h * 0.78, 0, r * 0.87, r * 0.87, 0.001, 14);
  } else if (o.ring !== false) {
    b.col('#7a4a24');
    b.cyl(0, 0.013, 0, r * 0.8, r * 0.8, 0.001, 12);
  }
  b.pop();
}
export interface Till {
  g: THREE.Object3D;
  /** the drawer: 0 shut, 1 out */
  drawer: Ease;
  /** ring something up: keys, bell, drawer; it shuts by itself */
  ring(say?: string): void;
  shut(): void;
  p: THREE.Vector3;
}
/**
 * The cash register. `body` builds everything that stands still (origin at the counter, keys towards -z, the customer on +z).
 * The drawer comes out on the keys' side
 */
export function till(
  w: World,
  S: Shop,
  x: number,
  y: number,
  z: number,
  o: { bell?: boolean; col?: string; W?: number; D?: number; H?: number; yaw?: number; flag?: (t: string) => void },
): Till {
  const q = new Builder(),
    W = o.W ?? 0.38,
    D = o.D ?? 0.36,
    H = o.H ?? 0.09;
  q.use(M.wood(), o.col || '#6a4a30');
  q.box(0, 0, 0.012, W, H, 0.024, { r: 0.006 });
  q.box(0, 0.008, D / 2, W - 0.03, 0.01, D);
  for (const s of [1, -1]) q.box(s * (W / 2 - 0.02), 0.008, D / 2, 0.012, H - 0.02, D);
  for (let i = 1; i < 5; i++) q.box(-W / 2 + (W * i) / 5, 0.012, D / 2, 0.006, H * 0.55, D - 0.04);
  q.use(M.brass(), '#b08a4a');
  q.box(0, H * 0.4, -0.006, 0.09, 0.016, 0.014, { r: 0.004 });
  /* what is in it */
  const r = rng(Math.abs(x) * 31 + 7);
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 7; k++) {
      q.use(M.chrome(), i < 2 ? '#a8643a' : '#b8b8b0');
      q.cyl(-W / 2 + (W * (i + 0.5)) / 5 + r.r(-0.018, 0.018), 0.02 + r() * 0.006, r.r(0.05, 0.13), 0.0095, 0.0095, 0.002, 8);
    }
  q.use(M.paint(), '#8a9a78');
  for (let i = 0; i < 4; i++) q.box(-W / 2 + (W * (i + 0.5)) / 5, 0.02, D * 0.68, 0.058, 0.004 + r() * 0.012, 0.13);
  const g = q.build() as THREE.Object3D;
  g.traverse((m: any) => {
    m.castShadow = false;
    m.matrixAutoUpdate = true;
  });
  const hold = part(S, x, y, z, (o.yaw ?? 0) + PI);
  hold.add(g);
  /* the front of the drawer looks at the keys' side: turned half round, so +z in here is into the counter */
  g.rotation.y = PI;
  const p = S.at(x, y + 0.2, z);
  let t = 0;
  const drawer = new Ease((k) => (g.position.z = k * D * 0.72), 9);
  alive(w, S, (dt) => {
    drawer.tick(dt);
    if (t > 0 && (t -= dt) <= 0 && drawer.to) {
      drawer.go(0);
      S_.drawer(p, false);
    }
  });
  return {
    g: hold,
    drawer,
    p,
    ring(say) {
      if (say !== undefined) o.flag?.(say);
      S_.till(p, o.bell !== false);
      drawer.go(1);
      t = 3.2;
    },
    shut() {
      t = 0.01;
    },
  };
}
/** a merged geometry in one paint, for things there are many of */
export function many(w: World, S: Shop, m: THREE.Material, n: number, f: (b: Builder) => void, name = ''): THREE.InstancedMesh {
  const q = new Builder();
  q.use(m);
  f(q);
  const g = new THREE.InstancedMesh(q.merged(), m, n);
  g.name = name;
  g.castShadow = false;
  g.receiveShadow = true;
  g.frustumCulled = false;
  S.room.g.add(g);
  w.disposables.push({ dispose: () => g.dispose() });
  return g;
}
/** a small label for prices: "1.29" */
export const price = (t: string, bg = '#f4ecd4', fg = '#a8281c'): Pt => card([t], { bg, fg, pad: 0.12 });
export { Builder, glow, mat, paint, fit, F, V, TAU, PI, rng };

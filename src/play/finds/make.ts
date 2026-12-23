// The workbench for things to find: old paper, other people's handwriting, and a way to put a finished object from somewhere else into a Builder.
// What another area has already built is looked up here by name. If its file is not in this checkout the find still works, it only looks plainer.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { rng, TAU } from '../../core/util';
import { F, fit } from '../../kit/signs';
import type { Find } from './finds';
export type G = CanvasRenderingContext2D;
export type Art = (g: G, w: number, h: number) => void;
const files = import.meta.glob<Record<string, any>>(
  ['../mini/h3-things.ts', '../mini/h3-hand.ts', '../mini/cards.ts', '../mini/exchange.ts', '../../kit/landmarks.ts', '../../ui/desk.ts'],
  { eager: true },
);
const file = (n: string) => Object.entries(files).find(([k]) => k.endsWith('/' + n + '.ts'))?.[1];
/** something exported by one of the files above, or undefined: `other('cards', 'cardArt')` */
export const other = <T = any>(n: string, what: string) => file(n)?.[what] as T | undefined;
const lazy = import.meta.glob<Record<string, any>>(['../mini/lantern.ts', '../mini/photobooth.ts', '../mini/telephone.ts', '../deck.ts']);
/** the same for something bigger that is only needed when it comes to it: a whole file, or undefined where it does not exist yet */
export const later = async (n: string) => Object.entries(lazy).find(([k]) => k.endsWith('/' + n + '.ts'))?.[1]();
// ---------- writing
export interface Pen {
  col?: string;
  tool?: 'pencil' | 'pen' | 'grease' | 'brush';
  /** how thick, in pixels */
  w?: number;
  slant?: number;
  /** 0 a school-book hand, 1 somebody in a hurry */
  wild?: number;
  /** whose hand it is: the same number always writes the same way */
  seed?: number;
  /** left is x, or the middle, or the right */
  align?: 'left' | 'center' | 'right';
  /** no wider than this: it is written smaller if it has to be */
  max?: number;
  gap?: number;
  alpha?: number;
}
/** write a line by hand. `y` is the line it stands on, `px` the height of a capital. Returns how wide it became */
export function scrawl(g: G, t: string, x: number, y: number, px: number, o: Pen = {}): number {
  const write = other('h3-hand', 'write'),
    ink = other('h3-hand', 'ink'),
    k = o.align === 'center' ? 0.5 : o.align === 'right' ? 1 : 0;
  if (write && ink) {
    const q = { slant: o.slant, wild: o.wild, seed: o.seed, gap: o.gap };
    let l = write(t, { size: px, ...q });
    if (o.max && l.w > o.max) {
      px *= o.max / l.w;
      l = write(t, { size: px, ...q });
    }
    ink(g, l.strokes, x - l.w * k, y, { w: o.w ?? Math.max(1.4, px * 0.085), col: o.col ?? '#22314e', tool: o.tool, seed: o.seed, alpha: o.alpha });
    return l.w;
  }
  g.save();
  g.globalAlpha = o.alpha ?? 1;
  g.fillStyle = o.col ?? '#22314e';
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.font = `400 ${px * 1.2}px "Permanent Marker"`;
  const w = g.measureText(t).width,
    s = o.max && w > o.max ? o.max / w : 1;
  g.translate(x - w * s * k, y);
  g.transform(s, 0, -(o.slant ?? 0.06), s, 0, 0);
  g.fillText(t, 0, 0);
  g.restore();
  return w * s;
}
/** a line by hand, drawn the way hands draw lines */
export function stroke(g: G, x0: number, y0: number, x1: number, y1: number, col: string, w = 2, seed = 1, wob = 1) {
  const r = rng(seed * 97 + 5),
    n = 8,
    L = Math.hypot(x1 - x0, y1 - y0) || 1,
    nx = -(y1 - y0) / L,
    ny = (x1 - x0) / L;
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      d = i && i < n ? (r() - 0.5) * wob * w * 1.3 : 0,
      x = x0 + (x1 - x0) * t + nx * d,
      y = y0 + (y1 - y0) * t + ny * d;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
}
/** a ring round something, not quite closed */
export function ringed(g: G, x: number, y: number, rx: number, ry: number, col: string, w = 2, seed = 1) {
  const r = rng(seed * 31 + 3);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  const a0 = r.r(-0.6, 0.4);
  for (let i = 0; i <= 40; i++) {
    const a = a0 + (i / 40) * (TAU + 0.35),
      k = 1 + 0.05 * Math.sin(a * 2 + seed) + (i / 40) * 0.05;
    const X = x + Math.cos(a) * rx * k,
      Y = y + Math.sin(a) * ry * k;
    i ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.stroke();
}
// ---------- paper
export interface Old {
  seed?: number;
  /** 0 new, 1 has been through something */
  age?: number;
  /** dog-eared, folded: lines at these heights and widths, 0 to 1 */
  folds?: number[];
  foldsX?: number[];
  /** it has been wet */
  wet?: number;
  /** a ring from a cup: x, y, radius, 0 to 1 of the width */
  cup?: [number, number, number];
  /** spots of fat or oil: how many */
  spots?: number;
}
/** a sheet of old paper: fibres, soft dirt at the edges, folds and what has been spilled on it */
export function sheet(g: G, w: number, h: number, c = '#efe6cf', o: Old = {}) {
  const r = rng((o.seed ?? 1) * 911 + 3),
    k = o.age ?? 0.5,
    m = Math.min(w, h);
  g.save();
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = r() * w,
      y = r() * h,
      a = r() * TAU,
      l = r.r(0.006, 0.03) * m;
    g.strokeStyle = r() < 0.5 ? `rgba(90,66,36,${r.r(0.02, 0.09)})` : `rgba(255,252,240,${r.r(0.04, 0.16)})`;
    g.lineWidth = r.r(0.4, 1.3);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  /* yellower towards the edges */
  for (const [x0, y0, x1, y1] of [
    [0, 0, w * 0.16, 0],
    [w, 0, w * 0.84, 0],
    [0, 0, 0, h * 0.14],
    [0, h, 0, h * 0.84],
  ]) {
    const q = g.createLinearGradient(x0, y0, x1, y1);
    q.addColorStop(0, `rgba(120,78,34,${0.26 * k})`);
    q.addColorStop(1, 'rgba(120,78,34,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 9 * k; i++) {
    const x = r() * w,
      y = r() * h,
      R = r.r(0.03, 0.2) * m,
      q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, `rgba(110,74,34,${r.r(0.03, 0.09)})`);
    q.addColorStop(1, 'rgba(110,74,34,0)');
    g.fillStyle = q;
    g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  if (o.wet) {
    const n = 3 + Math.round(o.wet * 3);
    for (let i = 0; i < n; i++) {
      const x = r() < 0.5 ? r.r(-0.1, 0.2) * w : r.r(0.8, 1.1) * w,
        y = r() * h,
        R = r.r(0.16, 0.36) * m;
      g.fillStyle = `rgba(120,96,56,${0.07 * o.wet})`;
      g.strokeStyle = `rgba(96,66,30,${0.3 * o.wet})`;
      g.lineWidth = m * 0.004;
      g.beginPath();
      for (let j = 0; j <= 36; j++) {
        const a = (j / 36) * TAU,
          q = R * (1 + 0.1 * Math.sin(a * 3 + i) + 0.06 * Math.sin(a * 7 + i * 2));
        j ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + q, y);
      }
      g.fill();
      g.stroke();
    }
  }
  for (let i = 0; i < (o.spots ?? 0); i++) {
    const x = r.r(0.05, 0.95) * w,
      y = r.r(0.05, 0.95) * h,
      R = r.r(0.012, 0.05) * m,
      q = g.createRadialGradient(x, y, R * 0.3, x, y, R);
    q.addColorStop(0, 'rgba(110,70,20,.22)');
    q.addColorStop(0.85, 'rgba(110,70,20,.26)');
    q.addColorStop(1, 'rgba(110,70,20,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(x, y, R, 0, TAU);
    g.fill();
  }
  if (o.cup) {
    const [x, y, R] = o.cup;
    for (const [d, a, l] of [
      [0, 0.32, 0.016],
      [0.012, 0.16, 0.03],
    ]) {
      g.strokeStyle = `rgba(92,54,20,${a})`;
      g.lineWidth = l * w;
      g.beginPath();
      g.arc(x * w, y * h, (R + d) * w, 0.5, TAU - 0.35);
      g.stroke();
    }
  }
  const fold = (x0: number, y0: number, x1: number, y1: number) => {
    const v = x0 === x1,
      d = m * 0.006;
    g.lineWidth = m * 0.005;
    g.strokeStyle = 'rgba(70,46,20,.28)';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    g.strokeStyle = 'rgba(255,252,242,.5)';
    g.beginPath();
    g.moveTo(x0 + (v ? d : 0), y0 + (v ? 0 : d));
    g.lineTo(x1 + (v ? d : 0), y1 + (v ? 0 : d));
    g.stroke();
  };
  for (const y of o.folds ?? []) fold(0, y * h, w, y * h);
  for (const x of o.foldsX ?? []) fold(x * w, 0, x * w, h);
  g.restore();
}
/** cut something out of the sheet that has just been drawn: round corners, holes, a torn edge */
export function trim(
  g: G,
  w: number,
  h: number,
  o: { r?: number; holes?: [number, number, number][]; torn?: ('t' | 'b' | 'l' | 'r')[]; seed?: number; bite?: number },
) {
  const R = rng((o.seed ?? 1) * 57 + 11);
  g.save();
  if (o.r) {
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = '#000';
    g.beginPath();
    g.roundRect(0, 0, w, h, o.r);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  for (const [x, y, r] of o.holes ?? []) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  const d = (o.bite ?? 0.018) * Math.min(w, h);
  for (const e of o.torn ?? []) {
    const v = e === 'l' || e === 'r',
      L = v ? h : w,
      n = Math.round(L / 9);
    g.beginPath();
    const p = (a: number, b: number) => (v ? [e === 'l' ? b : w - b, a] : [a, e === 't' ? b : h - b]) as [number, number];
    g.moveTo(...p(-2, -9));
    let q = d;
    for (let i = 0; i <= n; i++) {
      q = Math.max(1, Math.min(d * 2, q + (R() - 0.5) * d * 0.9));
      g.lineTo(...p((i / n) * L, q));
    }
    g.lineTo(...p(L + 2, -9));
    g.closePath();
    g.fill();
  }
  g.restore();
}
export const ruled = (g: G, w: number, h: number, y0: number, step: number, col = 'rgba(70,110,150,.34)', lw = 1.6, x0 = 0) => {
  g.strokeStyle = col;
  g.lineWidth = lw;
  for (let y = y0; y < h - step * 0.35; y += step) {
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(w, y);
    g.stroke();
  }
};
export { fit };
// ---------- things
/** a drawn thing for a shelf: it leans on something and is not quite flat. `h` is how tall it really is */
export function leaf(
  b: Builder,
  key: string,
  art: Art,
  h: number,
  ratio: number,
  o: { px?: number; lean?: number; bend?: number; cut?: boolean } = {},
) {
  const W = h * ratio,
    k = (o.px ?? 512) / Math.max(1, ratio),
    n = 'leaf ' + key,
    t = texOf(n, Math.round(k * ratio), Math.round(k), art),
    m = mat(null, { map: t, rough: 0.86, side: THREE.DoubleSide, alphaTest: o.cut ? 0.5 : undefined, key: n }),
    bend = o.bend ?? 0.04;
  b.push().rx(-(o.lean ?? 0.2));
  b.use(m);
  b.surf(8, 5, (u, v) => {
    const x = u - 0.5;
    return [x * W, v * h, -bend * W * (1 - 4 * x * x) * (0.4 + 0.6 * v)];
  });
  b.pop();
}
const texs = new Map<string, THREE.Texture>();
/** a canvas as a texture, drawn once and kept */
export function texOf(key: string, w: number, h: number, art: Art) {
  let t = texs.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = Math.max(4, w);
    c.height = Math.max(4, h);
    art(c.getContext('2d')!, c.width, c.height);
    texs.set(key, (t = canvasTex(c)));
  }
  return t;
}
/** a picture as a material, for one side of something solid */
export const label = (key: string, w: number, h: number, art: Art, o: { rough?: number; metal?: number; cut?: boolean; decal?: boolean } = {}) =>
  mat(null, {
    map: texOf(key, w, h, art),
    rough: o.rough ?? 0.7,
    metal: o.metal,
    alphaTest: o.cut ? 0.4 : undefined,
    decal: o.decal,
    key: 'lb ' + key,
  });
const p = new THREE.Vector3(),
  n = new THREE.Vector3(),
  N = new THREE.Matrix3();
/** put a finished object into a Builder, with its own materials */
export function graft(b: Builder, o: THREE.Object3D) {
  const tint = b.tint.clone();
  o.updateMatrixWorld(true);
  o.traverse((q) => {
    const m = q as THREE.Mesh;
    if (!m.isMesh || !m.visible || Array.isArray(m.material)) return;
    const g = m.geometry,
      P = g.getAttribute('position'),
      Q = g.getAttribute('normal'),
      U = g.getAttribute('uv'),
      C = g.getAttribute('color');
    b.use(m.material);
    N.getNormalMatrix(m.matrixWorld);
    const base = P.count ? b.g.p.length / 3 : 0;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(Q, i).applyMatrix3(N).normalize();
      if (C) b.tint.setRGB(C.getX(i), C.getY(i), C.getZ(i));
      b.v(p.x, p.y, p.z, n.x, n.y, n.z, U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    const I = g.index;
    for (let i = 0; i < (I ? I.count : P.count); i += 3)
      I ? b.tri(base + I.getX(i), base + I.getX(i + 1), base + I.getX(i + 2)) : b.tri(base + i, base + i + 1, base + i + 2);
  });
  b.tint.copy(tint);
}
const built = new Map<string, THREE.Object3D>();
/**
 * One of the finished things of src/play/mini/h3-things.ts; false if nobody has built it in this checkout. It lies the way it lies on a table
 * (`lie`), or stands so that the side `n` looks at you and `up` is up: that is the side with the name on it. `act` works its moving part first
 */
export function made(b: Builder, id: string, o: { lie?: boolean; n?: number[]; up?: number[]; act?: boolean } = {}) {
  const key = id + JSON.stringify(o);
  let g = built.get(key);
  if (!g) {
    const T = other('h3-things', 'THINGS')?.[id];
    if (!T) return false;
    const m = T.build(),
      q = m.g as THREE.Object3D;
    if (o.act) {
      m.act();
      for (let i = 0; i < 40; i++) m.tick(0.05);
    }
    g = new THREE.Group();
    g.add(q);
    if (o.lie) {
      q.rotation.copy(m.lie);
      q.position.y = m.y;
    } else {
      const [z, y] = [o.n ?? T.n, o.up ?? T.up].map(([a, c, d]) => new THREE.Vector3(a, c, d).normalize()),
        x = new THREE.Vector3().crossVectors(y, z).normalize();
      y.crossVectors(z, x);
      q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z).transpose());
      q.updateMatrixWorld(true);
      q.position.y = -new THREE.Box3().setFromObject(q).min.y;
    }
    built.set(key, g);
  }
  graft(b, g);
  return true;
}
// ---------- a find that is a piece of paper
export type Looks = Pick<Find, 'model' | 'art' | 'ratio' | 'h' | 'grip' | 'hear'>;
/** draw in the units of the sheet, whatever size it is wanted in */
export const on =
  (W: number, H: number, f: (g: G, w: number, h: number) => void): Art =>
  (g, w, h) => {
    g.save();
    g.scale(w / W, h / H);
    f(g, W, H);
    g.restore();
  };
/** a piece of paper: how big it is (metres), and what is on it */
export const paper = (
  key: string,
  W: number,
  H: number,
  tall: number,
  f: (g: G, w: number, h: number) => void,
  o: { cut?: boolean; lean?: number } = {},
): Looks => {
  const art = on(W, H, f),
    ratio = W / H;
  return { art, ratio, h: tall, model: (b) => leaf(b, key, art, tall, ratio, { cut: true, ...o }) };
};
/** typed */
export const type = (g: G, t: string, x: number, y: number, px: number, c = '#2a2620', al: CanvasTextAlign = 'left', wt = 400) => {
  g.fillStyle = c;
  g.font = `${wt} ${px}px ${F.cp}`;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(t, x, y);
};
/** printed */
export const print = (g: G, t: string, x: number, y: number, px: number, c = '#2a2620', al: CanvasTextAlign = 'left', wt = 700, font = F.ov) => {
  g.fillStyle = c;
  g.font = `${wt} ${px}px ${font}`;
  g.textAlign = al;
  g.textBaseline = 'alphabetic';
  g.fillText(t, x, y);
};
export const rule = (g: G, x0: number, y0: number, x1: number, y1: number, c = '#2a2620', w = 2) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
};

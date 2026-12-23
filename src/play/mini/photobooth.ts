// A booth that has been to every fair since 1959: a stool, a curtain, a slot for quarters, and four pictures, four seconds apart. You choose
// what face to make; the others see it a moment later and do what they do. The third flash comes too early. It always has.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat, patch } from '../../gfx/materials';
import { halo } from '../../gfx/fx';
import { board, F } from '../../kit/signs';
import { A } from '../../core/audio';
import { E, settings, store } from '../../core/engine';
import type { World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { canvas, clamp, damp, lerp, rng, smooth, PI, TAU, V } from '../../core/util';
import { album, type Picture } from '../album';
import { Stage, metal, snd, stick, slip, io, back, paper, wood, upright, CAP, OV, type G } from './h3-bench';

// ---------------------------------------------------------------- faces
export type FaceId = 'laugh' | 'wow' | 'tough' | 'duck' | 'asleep' | 'straight' | 'away';
interface Mug {
  /** inner and outer end of the brows, eyelids, corners of the mouth, jaw */
  f: [number, number, number, number, number];
  /** what a mouth does that nobody does while talking: wider, corners up, corners forward, jaw down (in heads) */
  m?: [number, number, number, number];
  /** where the head goes, in metres: to the outside, up, towards the glass */
  p: [number, number, number];
  /** tilted towards the others, and back */
  roll: number;
  pitch: number;
  arms?: 'cross' | 'up';
  eyes?: 'lens' | 'out';
}
const MUGS: Record<FaceId, Mug> = {
  straight: { f: [0, 0, 0, 0, 0], p: [0, 0, 0], roll: 0, pitch: 0 },
  laugh: { f: [0.3, 0.5, 1.75, 0, 1.1], m: [0.06, 0.03, -0.005, 0.03], p: [-0.02, 0.015, 0.02], roll: 0.24, pitch: -0.16 },
  wow: { f: [1.1, 1.25, -0.55, -0.1, 1.1], m: [-0.012, 0.004, 0.004, 0.035], p: [0.01, 0.035, 0.05], roll: -0.05, pitch: -0.06, arms: 'up' },
  tough: { f: [-1.4, 0.35, 0.5, -1.1, 0], m: [-0.012, -0.006, 0, 0], p: [0.012, 0.012, -0.03], roll: -0.12, pitch: -0.13, arms: 'cross' },
  duck: { f: [0.5, 0.6, -0.3, 0, 0], p: [0, -0.245, 0.02], roll: 0.03, pitch: -0.05 },
  asleep: { f: [0.12, -0.1, 2.1, 0, 0.55], m: [-0.01, -0.012, 0, 0.012], p: [-0.025, -0.03, 0], roll: 0.5, pitch: 0.05 },
  away: { f: [0.1, 0.35, 0, 0.25, 0], p: [0.02, 0.01, 0], roll: 0, pitch: 0, eyes: 'out' },
};
/** the little drawing of a face, as it is painted on the machine */
export function drawFace(g: G, id: FaceId, x: number, y: number, r: number, col = '#231a12') {
  g.save();
  g.translate(x, y);
  g.scale(r / 100, r / 100);
  g.strokeStyle = g.fillStyle = col;
  g.lineWidth = 8;
  g.lineCap = g.lineJoin = 'round';
  const arc = (x: number, y: number, rx: number, ry: number, a0: number, a1: number) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, a0, a1);
      g.stroke();
    },
    dot = (x: number, y: number, q: number) => {
      g.beginPath();
      g.arc(x, y, q, 0, 7);
      g.fill();
    },
    line = (...p: number[]) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.stroke();
    };
  if (id === 'duck') {
    /* only half of it is there */
    g.save();
    g.beginPath();
    g.rect(-120, -120, 240, 142);
    g.clip();
    arc(0, 18, 72, 80, 0, 7);
    g.restore();
    line(-98, 24, 98, 24);
    dot(-26, 2, 9);
    dot(26, 2, 9);
    arc(-26, -22, 15, 9, PI * 1.1, PI * 1.9);
    arc(26, -22, 15, 9, PI * 1.1, PI * 1.9);
    for (const q of [-30, 0, 30]) line(q * 0.8, -60, q, -86);
    g.restore();
    return;
  }
  if (id === 'asleep') g.rotate(0.38);
  arc(0, 0, 72, 80, 0, 7);
  for (const q of [-30, 0, 30]) line(q * 0.8, -78, q, -100);
  if (id === 'laugh') {
    arc(-28, -14, 15, 14, PI * 1.05, PI * 1.95);
    arc(28, -14, 15, 14, PI * 1.05, PI * 1.95);
    g.beginPath();
    g.moveTo(-40, 14);
    g.quadraticCurveTo(0, 26, 40, 14);
    g.quadraticCurveTo(32, 62, 0, 62);
    g.quadraticCurveTo(-32, 62, -40, 14);
    g.fill();
  } else if (id === 'wow') {
    arc(-28, -14, 15, 19, 0, 7);
    arc(28, -14, 15, 19, 0, 7);
    dot(-28, -13, 6);
    dot(28, -13, 6);
    arc(-30, -44, 17, 9, PI * 1.1, PI * 1.9);
    arc(30, -44, 17, 9, PI * 1.1, PI * 1.9);
    g.beginPath();
    g.ellipse(0, 40, 14, 20, 0, 0, 7);
    g.fill();
  } else if (id === 'tough') {
    line(-46, -34, -13, -20);
    line(46, -34, 13, -20);
    dot(-27, -9, 8);
    dot(27, -9, 8);
    line(-26, 42, 0, 36, 28, 40);
  } else if (id === 'asleep') {
    arc(-28, -12, 14, 9, 0.1, PI - 0.1);
    arc(28, -12, 14, 9, 0.1, PI - 0.1);
    arc(0, 40, 9, 9, 0, 7);
  } else {
    const o = id === 'away' ? 11 : 0;
    dot(-28 + o, -12, 9);
    dot(28 + o, -12, 9);
    line(-22, 40, 22, 40);
  }
  g.restore();
}

// ---------------------------------------------------------------- pictures
const PWD = 240,
  PHT = 320;
/** black and white, a little hard, as it comes out of a machine that is older than you */
function develop(c: HTMLCanvasElement, i: number) {
  const g = c.getContext('2d', { willReadFrequently: true })!,
    d = g.getImageData(0, 0, c.width, c.height),
    p = d.data,
    r = rng(90 + i),
    n = p.length / 4;
  /* what is dark and what is light decides the machine for itself, in every picture anew */
  const h = new Uint32Array(256);
  for (let k = 0; k < n; k += 3) h[(p[k * 4] * 0.34 + p[k * 4 + 1] * 0.52 + p[k * 4 + 2] * 0.14) | 0]++;
  const at = (q: number) => {
      let s = 0;
      const to = (n / 3) * q;
      for (let k = 0; k < 256; k++) if ((s += h[k]) >= to) return k;
      return 255;
    },
    lo = at(0.02),
    hi = Math.max(lo + 40, at(0.985));
  for (let k = 0; k < n; k++) {
    const x = (k % c.width) / c.width - 0.5,
      y = Math.floor(k / c.width) / c.height - 0.5;
    let l = (p[k * 4] * 0.34 + p[k * 4 + 1] * 0.52 + p[k * 4 + 2] * 0.14 - lo) / (hi - lo);
    l = clamp(l);
    l = Math.pow(l, 0.82);
    l = l * l * (3 - 2 * l) * 0.62 + l * 0.38;
    l *= 1 - 0.5 * (x * x + y * y);
    l += (r() - 0.5) * 0.06;
    l = 0.07 + 0.89 * clamp(l);
    p[k * 4] = 255 * Math.min(1, l * 1.0 + 0.012);
    p[k * 4 + 1] = 255 * l * 0.985;
    p[k * 4 + 2] = 255 * l * 0.945;
    p[k * 4 + 3] = 255;
  }
  g.putImageData(d, 0, 0);
}
/** when nothing is drawn (the test player in a hurry): four little drawings, so that there is always a strip */
function sketch(c: HTMLCanvasElement, faces: FaceId[]) {
  const g = c.getContext('2d')!,
    n = faces.length;
  g.fillStyle = '#8d877c';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(30,26,22,${i % 2 ? 0.16 : 0})`;
    g.fillRect((i * c.width) / 14, 0, c.width / 14, c.height);
  }
  faces.forEach((f, i) => {
    const r = n > 2 ? 44 : 56,
      x = (c.width * (i + 0.5)) / n,
      y = c.height * (f === 'duck' ? 0.86 : 0.45 + 0.05 * (i % 2));
    g.fillStyle = '#e6dfd0';
    g.beginPath();
    g.ellipse(x, y, r * 0.72, r * 0.8, 0, 0, 7);
    g.fill();
    drawFace(g, f, x, y, r);
  });
}
/** the strip as it falls out of the machine: 272 by 1396, four pictures one above the other */
export function stripArt(shots: HTMLCanvasElement[]): HTMLCanvasElement {
  const m = 16,
    [c, g] = canvas(PWD + m * 2, shots.length * (PHT + m) + m + 36);
  g.drawImage(paper('#efece2', 272, 512, { seed: 59, old: 0.35, fibre: 0.4 }), 0, 0, c.width, c.height);
  shots.forEach((s, i) => {
    g.save();
    g.beginPath();
    g.roundRect(m, m + i * (PHT + m), PWD, PHT, 5);
    g.clip();
    g.drawImage(s, m, m + i * (PHT + m), PWD, PHT);
    g.restore();
  });
  /* the bath is changed twice a year */
  const q = g.createRadialGradient(c.width * 0.9, c.height * 0.985, 4, c.width * 0.9, c.height * 0.985, 90);
  q.addColorStop(0, 'rgba(120,92,48,.34)');
  q.addColorStop(1, 'rgba(120,92,48,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
/** the same four in a row on a page of an album, 768 by 432: for the credits, the shoebox, a wall */
export function stripCard(shots: HTMLCanvasElement[]): HTMLCanvasElement {
  const [c, g] = canvas(768, 432);
  g.drawImage(paper('#4a3b2c', 512, 288, { seed: 8, old: 1.4, fibre: 2 }), 0, 0, 768, 432);
  const w = 162,
    h = 216;
  shots.forEach((s, i) => {
    const x = 384 + (i - (shots.length - 1) / 2) * 182,
      y = 214 + [5, -7, 9, -4][i % 4];
    g.save();
    g.translate(x, y);
    g.rotate([-0.03, 0.022, 0.05, -0.024][i % 4]);
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 5;
    g.fillStyle = '#efece2';
    g.fillRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
    g.shadowColor = 'transparent';
    g.drawImage(s, -w / 2, -h / 2, w, h);
    g.fillStyle = '#231a12';
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      g.beginPath();
      g.moveTo(a * (w / 2 + 11), b * (h / 2 + 11));
      g.lineTo(a * (w / 2 - 14), b * (h / 2 + 11));
      g.lineTo(a * (w / 2 + 11), b * (h / 2 - 14));
      g.fill();
    }
    g.restore();
  });
  return c;
}
/** put the four into the player's album (credits, "previously", shoebox). The same id again replaces them */
export function keepStrip(id: string, ep: number, s: Snapped, cap?: string): Picture {
  const [c, g] = canvas(384, 216);
  g.imageSmoothingQuality = 'high';
  g.drawImage(s.card, 0, 0, 384, 216);
  const p: Picture = { id, ep, src: c.toDataURL('image/jpeg', 0.78), cap },
    i = album.findIndex((q) => q.id === id);
  if (i < 0) album.push(p);
  else album[i] = p;
  store.set('album', { p: album });
  return p;
}
/** for a wall, a mirror frame, the inside of a locker: the strip as a texture (it is 1 wide and 5.13 high) */
export function stripTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------- the booth from outside
export interface Booth {
  g: THREE.Group;
  light: ReturnType<World['light']>;
  /** in front of the curtain, and the way somebody looks who stands there and is about to go in */
  front: THREE.Vector3;
  into: number;
  /** the floor under the stool, and the way they look who sit on it: sideways, at the machine */
  inside: THREE.Vector3;
  yaw: number;
}
/** The booth itself, for a level: 1.7 wide, 0.86 deep, 2.2 high, its long side with the curtain looks along `yaw`. Hand it to PhotoBooth */
export function photoBooth(w: World, at: THREE.Vector3 | number[], yaw = 0): Booth {
  const p = Array.isArray(at) ? V(at[0], at[1], at[2]) : at,
    g = new THREE.Group(),
    b = new Builder(),
    lac = mat(null, { rough: 0.32, key: 'h3enamel' }),
    chr = mat(null, { rough: 0.22, metal: 0.9, key: 'h3chrome' });
  b.use(lac, '#d9cba6');
  b.box(-0.54, 0.06, 0, 0.62, 1.98, 0.86, { r: 0.05 });
  b.box(0.1, 0.06, -0.4, 0.68, 1.98, 0.05).box(0.79, 0.06, 0, 0.07, 1.98, 0.86, { r: 0.025 }).box(0.1, 1.86, 0, 1.4, 0.18, 0.86, { r: 0.04 });
  b.col('#8c2f24').box(-0.54, 0.06, 0.001, 0.63, 0.3, 0.87, { r: 0.04 }).box(0.79, 0.06, 0, 0.078, 0.3, 0.87, { r: 0.02 });
  b.use(chr, '#cfccc4');
  for (const y of [0.37, 1.83]) b.box(-0.54, y, 0.004, 0.636, 0.022, 0.872, { r: 0.008 });
  b.box(0.27, 1.82, 0.4, 1.0, 0.02, 0.02);
  for (const [x, z] of [
    [-0.78, 0.36],
    [-0.78, -0.36],
    [0.76, 0.36],
    [0.76, -0.36],
  ])
    b.cyl(x, 0, z, 0.03, 0.026, 0.07, 10);
  b.use(mat('plank'), '#5a3a22').box(0.1, 0.05, 0, 1.4, 0.03, 0.82);
  /* a stool that screws up and down */
  b.use(chr, '#b8b4aa').cyl(0.42, 0.08, 0, 0.028, 0.028, 0.44, 12).cyl(0.42, 0.08, 0, 0.13, 0.11, 0.03, 18);
  b.use(mat(null, { rough: 0.6, key: 'h3seat' }), '#6e2a20').cyl(0.42, 0.5, 0, 0.17, 0.165, 0.055, 22);
  /* the slot, the coin plate, and the little door the strip falls behind */
  b.use(chr, '#cfccc4').box(-0.33, 1.02, 0.43, 0.11, 0.15, 0.014, { r: 0.01 }).box(-0.72, 0.86, 0.432, 0.07, 0.24, 0.02, { r: 0.01 });
  b.use(mat(null, { rough: 0.72, key: 'h3dull' }), '#15100c')
    .box(-0.33, 1.09, 0.4375, 0.006, 0.036, 0.004)
    .box(-0.72, 0.875, 0.443, 0.046, 0.2, 0.004);
  /* half a curtain, on rings. Feet can be seen under it, which is half the fun */
  const cur = (x0: number, x1: number, z: number, y0: number, y1: number, c: string, n: number) => {
    b.use(mat('curtain', { side: THREE.DoubleSide }), c);
    b.surf(n * 6, 3, (u, v) => [lerp(x0, x1, u), lerp(y1, y0, v), z + 0.024 * Math.sin(u * n * TAU) * (0.6 + 0.4 * v)], {});
  };
  cur(0.26, 0.74, 0.4, 0.62, 1.82, '#b98a3a', 7);
  cur(-0.2, 0.74, -0.36, 0.5, 1.82, '#5c4068', 9);
  board(b, -0.54, 1.62, 0.434, 0.5, 0.17, 'Photographs', { bg: '#8c2f24', fg: '#efe2c4', font: F.cap, frame: null });
  board(b, 0.1, 2.14, 0.12, 1.36, 0.2, '4 pictures  25¢', { bg: '#f3e6c0', fg: '#8c2f24', font: F.cap, frame: null, lit: 1.5 });
  b.use(lac, '#d9cba6').box(0.1, 2.03, 0.05, 1.42, 0.22, 0.12, { r: 0.02 });
  b.build(g);
  /* four strips of strangers behind glass. Somebody has laughed in this thing in every town around the lake */
  const [c, q] = canvas(256, 192),
    r = rng(1959);
  q.fillStyle = '#2a211a';
  q.fillRect(0, 0, 256, 192);
  const all: FaceId[] = ['laugh', 'wow', 'tough', 'straight', 'asleep', 'duck'];
  for (let i = 0; i < 4; i++) {
    q.save();
    q.translate(36 + i * 61, 96);
    q.rotate(r.r(-0.04, 0.04));
    q.fillStyle = '#e8e2d2';
    q.fillRect(-22, -88, 44, 176);
    for (let k = 0; k < 4; k++) {
      q.fillStyle = ['#8d877c', '#77726a', '#9a9488'][(i + k) % 3];
      q.fillRect(-18, -84 + k * 43, 36, 39);
      q.fillStyle = '#d8d0c0';
      const n = 1 + ((i + 1) % 2);
      for (let j = 0; j < n; j++) {
        const x = n > 1 ? -8 + j * 16 : 0;
        q.beginPath();
        q.ellipse(x, -62 + k * 43, 7.4, 9, 0, 0, 7);
        q.fill();
        drawFace(q, all[(i * 5 + k * 3 + j) % 6], x, -62 + k * 43, 9);
      }
    }
    q.restore();
  }
  const tex = stripTexture(c),
    fr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.315), patch2(tex));
  fr.position.set(-0.54, 1.36, 0.4335);
  g.add(fr);
  g.position.copy(p);
  g.rotation.y = yaw;
  g.traverse((m: any) => m.isMesh && m !== fr && (m.castShadow = m.receiveShadow = true));
  w.scene.add(g);
  g.updateMatrixWorld(true);
  const W = (x: number, y: number, z: number) => g.localToWorld(V(x, y, z)),
    l = w.light(W(0.1, 1.72, 0.1).x, W(0.1, 1.72, 0.1).y, W(0.1, 1.72, 0.1).z, '#ffe2a8', 5, 3.4, { tag: 'lantern', pri: 1.3 }),
    h = halo('#ffd9a0', 1.5, 0.35);
  h.position.copy(W(0.1, 2.14, 0.2));
  w.scene.add(h);
  l.halo = h as any;
  w.phys.box(p.x, p.z, 1.7, 0.86, p.y, p.y + 2.2, yaw);
  w.disposables.push(tex, fr.material as THREE.Material);
  return { g, light: l, front: W(0.45, 0, 1.0), into: yaw + PI, inside: W(0.42, 0, 0), yaw: yaw - PI / 2 };
}
const patch2 = (t: THREE.Texture) => {
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 });
  patch(m, {});
  return m;
};

// ---------------------------------------------------------------- the game
export interface Sitter {
  a: Actor;
  /** `copy` sees your face and makes it too; `late` is one behind; `still` holds still, as one had to in 1951; `blink` shuts the eyes when it
   *  flashes; `own` thinks of something else. The first one is whoever is being played */
  habit?: 'copy' | 'late' | 'still' | 'blink' | 'own';
}
export interface Snapped {
  /** the player's face in each of the four */
  faces: FaceId[];
  /** everybody's: `all[2][1]` is the second person in the third picture */
  all: FaceId[][];
  /** pictures in which everybody made the same face */
  same: number;
  /** pictures that are smeared because somebody could not wait */
  smeared: number;
  /** shaken until it was dry */
  dry: boolean;
  /** one above the other, as the machine gives it out (272 x 1396) */
  strip: HTMLCanvasElement;
  /** side by side on a page of an album (768 x 432) */
  card: HTMLCanvasElement;
  /** each by itself (240 x 320) */
  shots: HTMLCanvasElement[];
  secs: number;
}
export interface BoothOpts {
  /** two or three; the first one is the player */
  who: (Actor | Sitter)[];
  /** the booth in the level (see photoBooth). It is not in the way while they sit in it */
  booth?: Booth;
  /** or the floor under the stool, and the way they look. Without any of it: somewhere nobody can see */
  at?: THREE.Vector3;
  yaw?: number;
  /** what the four directions do */
  up?: FaceId;
  left?: FaceId;
  right?: FaceId;
  down?: FaceId;
  /** false: the quarter is in the machine already */
  coin?: boolean;
  /** seconds between the pictures */
  every?: number;
  /** which picture comes too early (0 to 3), or null for a machine that works */
  early?: number | null;
  /** paint something into a picture before it is developed: a moth on the glass, a hand on the curtain */
  paint?: (g: G, n: number, w: number, h: number) => void;
  onCoin?: () => void;
  /** somebody made a face */
  onFace?: (f: FaceId) => void;
  onFlash?: (n: number, faces: FaceId[]) => void;
  /** that was too early */
  onEarly?: () => void;
  /** it has fallen into the slot, and is wet */
  onStrip?: (r: Snapped) => void;
  onDry?: () => void;
}
interface Seat {
  a: Actor;
  habit: NonNullable<Sitter['habit']>;
  home: THREE.Vector3;
  side: number;
  now: FaceId;
  next: FaceId | null;
  at: number;
  /** since the face changed */
  since: number;
  f: number[];
  m: number[];
  p: THREE.Vector3;
  v: THREE.Vector3;
  roll: number;
  rv: number;
  pitch: number;
  was: { p: THREE.Vector3; r: THREE.Euler; yaw: number; an: any; vis: boolean; look: any; ground: boolean; held: THREE.Object3D[]; by: any };
}
const EYE = 1.2,
  /** how much of the height one sees through the glass, in metres */
  SEE = (n: number) => (n > 2 ? 0.8 : n > 1 ? 0.7 : 0.62),
  KEYS = (): [string, string][] => [[stick('W A S D'), 'Make a face']];
export class PhotoBooth extends Stage<Snapped> {
  private seats: Seat[] = [];
  private state: 'coin' | 'run' | 'out' | 'strip' = 'coin';
  private pt = 0;
  private clock = 0;
  private n = 0;
  private times: number[] = [];
  private fl = 0;
  private wait: { left: number; n: number } | null = null;
  private shots: HTMLCanvasElement[] = [];
  private faces: FaceId[] = [];
  private every: FaceId[][] = [];
  private smear = 0;
  private pick: FaceId | null = null;
  private box = { x: 0, y: 0, w: 0, h: 0 };
  private dial = { x: 0, y: 0, r: 0 };
  private lamps: number[][] = [];
  private slot = { x: 0, y: 0, s: 1 };
  private mouth = { x: 0, y: 0, w: 0, h: 0 };
  private plate: HTMLCanvasElement | null = null;
  private coinY = -1;
  private wet = 1;
  private sx = 0;
  private sr = 0;
  private flap = 0;
  private secs = 0;
  private res0: Snapped | null = null;
  private lastTick = -1;
  private pyaw = 0;
  private bt = 0;
  private hum: ReturnType<typeof A.loop> | null = null;
  constructor(public o: BoothOpts) {
    super();
    this.help = E.input.dev === 'touch' ? [] : o.coin === false ? KEYS() : [['use', 'Quarter']];
    const T = o.every ?? 4,
      e = o.early === undefined ? 2 : o.early;
    let t = 0;
    for (let i = 0; i < 4; i++) this.times.push((t += i === e ? T * 0.6 : T));
    if (o.coin === false) this.state = 'run';
    this.soft = 0.7;
    this.travel = 0.45;
    this.deep = 3.4;
    this.cursor = false;
  }
  private mug(d: 'up' | 'left' | 'right' | 'down'): FaceId {
    return this.o[d] ?? ({ up: 'wow', left: 'laugh', right: 'tough', down: 'duck' } as const)[d];
  }
  protected build() {
    const root = this.root,
      o = this.o,
      at = o.at ?? o.booth?.inside ?? V(E.cam.position.x, E.cam.position.y - 60, E.cam.position.z);
    root.position.copy(at);
    root.rotation.y = o.yaw ?? o.booth?.yaw ?? 0;
    if (o.booth) o.booth.g.visible = false;
    root.updateMatrixWorld(true);
    const b = new Builder(),
      cl = mat('curtain', { side: THREE.DoubleSide });
    /* the curtain behind them hangs in deep folds */
    b.use(cl, '#5c4068').surf(120, 6, (u, v) => {
      const x = lerp(-0.7, 0.7, u),
        k = 0.7 + 0.3 * v;
      return [x + 0.012 * Math.sin(u * 13 * TAU + 1) * k, lerp(2.1, 0.2, v), -0.46 + (0.034 * Math.sin(u * 13 * TAU) + 0.012 * Math.sin(u * 31)) * k];
    });
    b.use(mat('panel', { rough: 0.5 }), '#8a5a34');
    for (const s of [-1, 1]) b.box(s * 0.7, 0, 0.3, 0.04, 2.2, 1.6);
    b.use(mat('plaster'), '#c8b88c').box(0, 2.1, 0.3, 1.5, 0.04, 1.6);
    b.use(mat('plank'), '#4a2f1c').box(0, -0.02, 0.3, 1.5, 0.02, 1.6);
    b.build(root);
    root.traverse((m: any) => m.isMesh && (m.receiveShadow = true));
    // ---- everybody in, and closer together
    const n = this.o.who.length;
    this.o.who.forEach((w, i) => {
      const s: Sitter = 'a' in w && (w as Sitter).a ? (w as Sitter) : { a: w as Actor },
        a = s.a,
        x = n === 1 ? 0 : n === 2 ? (i ? 0.128 : -0.128) : [0, -0.155, 0.155][i],
        /* three on one stool: the player sits in front, on two pairs of knees, and the others look over her shoulders */
        home = n === 3 ? V(x, EYE + [-0.14, 0.09, 0.106][i], i ? -0.07 : 0.1) : V(x, EYE + 0.014 * i, i ? -0.03 : 0.05),
        an = a.an;
      this.seats.push({
        a,
        habit: s.habit ?? (i ? (['copy', 'late'] as const)[(i - 1) % 2] : 'copy'),
        home,
        side: Math.sign(x) || 1,
        now: 'straight',
        next: null,
        at: 0,
        since: 9,
        f: [0, 0, 0, 0, 0],
        m: [0, 0, 0, 0],
        p: V(),
        v: V(),
        roll: 0,
        rv: 0,
        pitch: 0,
        was: {
          p: a.root.position.clone(),
          r: a.root.rotation.clone(),
          yaw: a.yaw,
          an: { mode: an.mode, carry: an.carry, expr: an.expr, gesture: an.gesture, seat: an.seat, busy: an.busy, crouch: an.crouch },
          vis: a.root.visible,
          look: a.lookTgt,
          ground: a.ground,
          by: a.parentAct,
          held: Object.values(a.held).filter((h) => h.visible),
        },
      });
      a.path = [];
      a.follow = null;
      a.faceT = null;
      a.ground = false;
      /* from here on the booth moves them and nothing else does: no floor, no walls, no steps */
      a.parentAct = this;
      a.speed = an.speed = an.yawRate = 0;
      an.mode = 'sit';
      an.busy = null;
      an.crouch = 0;
      an.carry = '';
      an.gesture = '';
      an.expr = 'neutral';
      a.yaw = root.rotation.y;
      a.root.rotation.set(0, a.yaw, 0);
      a.root.position.copy(root.localToWorld(V(home.x, 0, home.z)));
      for (const h of Object.values(a.held)) h.visible = false;
    });
    this.pyaw = E.player.yaw;
    /* two frosted panels beside the glass */
    this.light(root.localToWorld(V(-0.5, 1.45, 0.9)), '#ffdfb4', 0.5, 3, 8);
    this.light(root.localToWorld(V(0.52, 1.3, 0.92)), '#ffd9a8', 0.34, 3, 8);
    this.hum = A.loop('hum', { v: 0 });
  }
  protected sweep() {
    this.hum?.stop(0.2);
    E.cam.clearViewOffset();
    if (this.o.booth) this.o.booth.g.visible = true;
    for (const s of this.seats) {
      const a = s.a,
        w = s.was;
      Object.assign(a.an, w.an);
      a.an.reach = {};
      a.ground = w.ground;
      a.parentAct = w.by;
      a.root.position.copy(w.p);
      a.root.rotation.copy(w.r);
      a.yaw = w.yaw;
      a.root.visible = w.vis;
      a.lookTgt = w.look;
      w.held.forEach((h) => (h.visible = true));
    }
    E.player.yaw = this.pyaw;
  }
  // ---- the machine
  protected layout() {
    const W = this.W,
      H = this.H,
      tall = upright(),
      h = tall ? Math.min(W * 0.98, H * 0.46) : Math.min(H * 0.68, W * 0.5),
      w = h * 0.75,
      cx = tall ? W * 0.5 : W * 0.385;
    /* a wooden hood over all of it: what people say is written there */
    this.hood = tall ? 58 : clamp(H * 0.13, 54, 110);
    const cy = tall ? Math.max(this.hood + 21 + h / 2, H * 0.335) : Math.max(this.hood + 25 + h / 2, (this.hood + H - 48) / 2);
    this.box = { x: cx - w / 2, y: cy - h / 2, w, h };
    const r = tall ? Math.min(W * 0.265, H * 0.135) : Math.min(H * 0.235, W * 0.13);
    this.dial = tall ? { x: W * 0.62, y: H - r - 84, r } : { x: W * 0.735, y: H * 0.56, r };
    this.cx = this.dial.x;
    this.cy = this.dial.y;
    const ly = tall ? this.box.y + h + 30 : Math.max(this.hood + 26, H * 0.56 - r - 38);
    this.lamps = [0, 1, 2, 3].map((i) => (tall ? [W * 0.5 + (i - 1.5) * 38, ly] : [this.dial.x + (i - 1.5) * r * 0.44, ly]));
    this.slot = tall ? { x: W * 0.155, y: H - r * 1.55 - 84, s: 1 } : { x: W * 0.93, y: H * 0.42, s: 1.05 };
    this.mouth = tall ? { x: W * 0.155 - 26, y: H - r - 70, w: 52, h: 92 } : { x: W * 0.93 - 30, y: H * 0.56, w: 60, h: 116 };
    this.plate = null;
    this.fov = 40;
    /* three need more room than two */
    const see = (SEE(this.o.who.length) * H) / h;
    this.fov = (2 * Math.atan(see / 2 / 1.04) * 180) / PI;
    this.eye = this.root.localToWorld(V(0, EYE - 0.045, 1.04));
    this.look = this.root.localToWorld(V(0, EYE - 0.045, 0));
    this.focus = 1.0;
    this.range = 0.5;
  }
  private hood = 58;
  private makePlate() {
    const W = Math.round(this.W),
      H = Math.round(this.H),
      d = clamp(devicePixelRatio || 1, 1, 2),
      [c, g] = canvas(W * d, H * d),
      b = this.box,
      D = this.dial,
      tall = upright();
    g.scale(d, d);
    g.drawImage(metal(1024, 640, { seed: 59 }), 0, 0, W, H);
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, 'rgba(255,240,205,.16)');
    q.addColorStop(0.5, 'rgba(0,0,0,0)');
    q.addColorStop(1, 'rgba(30,16,6,.5)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    /* everything on it is screwed on */
    const screw = (x: number, y: number, a: number, r = 6) => {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        const s = g.createLinearGradient(0, -r, 0, r);
        s.addColorStop(0, '#efeae0');
        s.addColorStop(1, '#6d675e');
        g.fillStyle = 'rgba(0,0,0,.4)';
        g.beginPath();
        g.arc(0.5, 1.6, r + 0.8, 0, 7);
        g.fill();
        g.fillStyle = s;
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.fill();
        g.strokeStyle = 'rgba(25,18,10,.85)';
        g.lineWidth = 1.7;
        g.beginPath();
        g.moveTo(-r * 0.72, 0);
        g.lineTo(r * 0.72, 0);
        g.stroke();
        g.restore();
      },
      well = (x: number, y: number, w: number, h: number, r: number, col = '#15100c') => {
        g.save();
        g.shadowColor = 'rgba(0,0,0,.6)';
        g.shadowBlur = 8;
        g.shadowOffsetY = 2;
        g.fillStyle = '#8f8a80';
        g.beginPath();
        g.roundRect(x - 4, y - 4, w + 8, h + 8, r + 4);
        g.fill();
        g.restore();
        const s = g.createLinearGradient(x, y - 4, x, y + h + 4);
        s.addColorStop(0, '#5a554d');
        s.addColorStop(1, '#e9e4d9');
        g.fillStyle = s;
        g.beginPath();
        g.roundRect(x - 3, y - 3, w + 6, h + 6, r + 3);
        g.fill();
        g.fillStyle = col;
        g.beginPath();
        g.roundRect(x, y, w, h, r);
        g.fill();
      },
      /** enamel; with `tip` it is an arrow that points to the glass */
      sign = (t: string, x: number, y: number, s: number, bg: string, fg: string, tip = false) => {
        g.font = `${s}px ${CAP}`;
        const w = g.measureText(t).width + s * 1.5,
          h = s * 1.75,
          form = (e: number) => {
            g.beginPath();
            if (tip) {
              const l = x - w / 2 + e,
                m = x + w / 2 - e * 0.4,
                k = h / 2 - e;
              g.moveTo(l, y - k);
              g.lineTo(m, y - k);
              g.lineTo(m + k * 0.86, y);
              g.lineTo(m, y + k);
              g.lineTo(l, y + k);
              g.closePath();
            } else g.roundRect(x - w / 2 + e, y - h / 2 + e, w - 2 * e, h - 2 * e, h * (e ? 0.18 : 0.24));
          };
        g.save();
        g.shadowColor = 'rgba(0,0,0,.45)';
        g.shadowBlur = 5;
        g.shadowOffsetY = 2;
        g.fillStyle = bg;
        form(0);
        g.fill();
        g.restore();
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.lineWidth = 1.2;
        form(2.5);
        g.stroke();
        g.fillStyle = fg;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(t, x, y + s * 0.06);
      };
    for (const [x, y, a] of [
      [16, this.hood + 20, 0.4],
      [W - 16, this.hood + 20, 1.2],
      [16, H - 16, 2.1],
      [W - 16, H - 16, 0.1],
    ])
      screw(x, y, a);
    // ---- the glass, in a frame of black rubber
    g.save();
    g.shadowColor = 'rgba(0,0,0,.7)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 3;
    g.fillStyle = '#1a1512';
    g.beginPath();
    g.roundRect(b.x - 15, b.y - 15, b.w + 30, b.h + 30, 22);
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(255,240,215,.2)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(b.x - 12, b.y - 12, b.w + 24, b.h + 24, 19);
    g.stroke();
    // ---- a round enamel plate with four faces
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.fillStyle = '#c9c3b6';
    g.beginPath();
    g.arc(D.x, D.y, D.r + 7, 0, 7);
    g.fill();
    g.restore();
    const e = g.createRadialGradient(D.x - D.r * 0.3, D.y - D.r * 0.4, D.r * 0.1, D.x, D.y, D.r);
    e.addColorStop(0, '#f8efd8');
    e.addColorStop(1, '#dccba2');
    g.fillStyle = e;
    g.beginPath();
    g.arc(D.x, D.y, D.r, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(140,47,36,.85)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(D.x, D.y, D.r - 6, 0, 7);
    g.stroke();
    /* rust has come up where the enamel is chipped */
    const r = rng(14);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        k = D.r * r.r(0.93, 1);
      g.fillStyle = `rgba(110,60,30,${r.r(0.3, 0.7)})`;
      g.beginPath();
      g.ellipse(D.x + Math.cos(a) * k, D.y + Math.sin(a) * k, r.r(1.5, 5), r.r(1, 3), a, 0, 7);
      g.fill();
    }
    // ---- quarters go here, pictures come there
    const s = this.slot,
      m = this.mouth;
    well(s.x - 23, s.y - 30, 46, 60, 8, '#a8a297');
    g.fillStyle = '#100c09';
    g.beginPath();
    g.roundRect(s.x - 2.6, s.y - 19, 5.2, 38, 2.6);
    g.fill();
    screw(s.x - 14, s.y - 21, 0.7, 3.4);
    screw(s.x + 14, s.y + 21, 1.9, 3.4);
    well(m.x, m.y, m.w, m.h, 6);
    const sz = tall ? 14.5 : clamp(H * 0.03, 14, 22);
    sign('25¢', s.x, s.y - 50, sz * 1.25, '#8c2f24', '#f3e6c0');
    if (!tall) {
      /* as large as there is room for beside the glass */
      const room = b.x - 15 - 26,
        z = Math.min(sz * 1.15, room / 8.6),
        x = 14 + room * 0.47,
        y = b.y + b.h * 0.3;
      sign('Four pictures', x, y, z, '#23403f', '#f3e6c0');
      sign('Hold still', x, y + z * 2.6, z, '#8c2f24', '#f3e6c0', true);
    }
    // ---- the hood
    g.save();
    g.beginPath();
    g.rect(0, 0, W, this.hood);
    g.clip();
    g.drawImage(wood(1024, 200, { seed: 23, col: '#4a2d1a', boards: 1 }), 0, 0, W, this.hood);
    const u = g.createLinearGradient(0, 0, 0, this.hood);
    u.addColorStop(0, 'rgba(8,4,2,.62)');
    u.addColorStop(0.75, 'rgba(8,4,2,.42)');
    u.addColorStop(1, 'rgba(8,4,2,.2)');
    g.fillStyle = u;
    g.fillRect(0, 0, W, this.hood);
    g.restore();
    const v = g.createLinearGradient(0, this.hood, 0, this.hood + 16);
    v.addColorStop(0, 'rgba(10,5,2,.6)');
    v.addColorStop(1, 'rgba(10,5,2,0)');
    g.fillStyle = v;
    g.fillRect(0, this.hood, W, 16);
    const l = g.createLinearGradient(0, this.hood - 4, 0, this.hood + 1);
    l.addColorStop(0, '#e2c07a');
    l.addColorStop(1, '#6e5022');
    g.fillStyle = l;
    g.fillRect(0, this.hood - 4, W, 5);
    // ---- sockets for four bulbs
    for (const [x, y] of this.lamps) {
      g.fillStyle = '#5f5a52';
      g.beginPath();
      g.arc(x, y + 1, 14, 0, 7);
      g.fill();
      g.fillStyle = '#26201a';
      g.beginPath();
      g.arc(x, y, 11.5, 0, 7);
      g.fill();
    }
    /* and the glass is cut out of all that */
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.roundRect(b.x, b.y, b.w, b.h, 9);
    g.fill();
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  // ---- sounds
  private clack(v = 0.4, f = 1) {
    snd({ rev: 0.12 }, (d, t) => {
      A.nz(d, t, 0.025, v, { f: 1900 * f, q: 1.2 });
      A.osc(d, t, 210 * f, 0.06, v * 0.8, { to: 120 * f, w: 'square' });
      A.nz(d, t + 0.045, 0.05, v * 0.4, { f: 900 * f, q: 0.9 });
    });
  }
  private pop() {
    snd({ rev: 0.3 }, (d, t) => {
      A.nz(d, t, 0.05, 0.75, { ty: 'highpass', f: 1800 });
      A.osc(d, t, 120, 0.12, 0.5, { to: 46 });
      A.osc(d, t + 0.03, 9000, 1.5, 0.012, { to: 14500, a: 0.2 });
    });
  }
  // ---- playing
  play(dt: number) {
    this.secs += dt;
    this.pt += dt;
    this.fl = Math.max(0, this.fl - dt * (settings.flash ? 5.5 : 1.6));
    this.wait && this.shutter();
    this.keysOrDial();
    if (this.state === 'coin') this.quarter(dt);
    else if (this.state === 'run') this.run4(dt);
    else if (this.state === 'out') this.comeOut();
    else this.shake(dt);
    for (const s of this.seats) this.sitter(s, dt);
    this.hum?.vol(this.state === 'run' || this.state === 'out' ? 0.1 : 0.02, 0.2);
  }
  private keysOrDial() {
    const i = E.input,
      D = this.dial;
    if (this.state === 'strip' || this.bot) return;
    let d: 'up' | 'left' | 'right' | 'down' | null = null;
    for (const k of ['up', 'left', 'right', 'down'] as const) if (i.hit.has(k)) d = k;
    if (d) this.keys = true;
    const x = i.mx + (i.dev === 'pad' && !i.locked ? clamp(i.lx * 20, -1, 1) : 0),
      y = -i.my + (i.dev === 'pad' && !i.locked ? clamp(i.ly * 20, -1, 1) : 0);
    if (!d && Math.hypot(x, y) > 0.6) d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    if (!d && !this.keys) {
      let a = this.cx - D.x,
        b = this.cy - D.y;
      const l = Math.hypot(a, b);
      if (i.locked && l > D.r * 0.9) {
        /* a caught mouse is a stick */
        a *= (D.r * 0.9) / l;
        b *= (D.r * 0.9) / l;
        this.cx = D.x + a;
        this.cy = D.y + b;
      }
      const near = l > D.r * 0.3 && l < D.r * 1.25;
      if (near && (this.on || i.locked || i.dev !== 'touch') && (this.trail.length || this.hit))
        d = Math.abs(a) > Math.abs(b) ? (a > 0 ? 'right' : 'left') : b > 0 ? 'down' : 'up';
      /* or a flick with the thumb, anywhere on the glass */
      if (!d && this.on && l >= D.r * 1.25) {
        this.fx += this.dx;
        this.fy += this.dy;
        if (Math.hypot(this.fx, this.fy) > 34) {
          d = Math.abs(this.fx) > Math.abs(this.fy) ? (this.fx > 0 ? 'right' : 'left') : this.fy > 0 ? 'down' : 'up';
          this.fx = this.fy = 0;
        }
      } else this.fx = this.fy = 0;
    }
    if (d) this.choose(this.mug(d));
  }
  private fx = 0;
  private fy = 0;
  private choose(f: FaceId) {
    if (this.pick === f) return;
    this.pick = f;
    this.clack(0.12, 2.2);
    this.o.onFace?.(f);
    this.seats.forEach((s, i) => {
      if (!i) {
        this.make(s, f);
        return;
      }
      if (s.habit === 'still') return;
      s.next = s.habit === 'own' ? (['away', 'laugh', 'asleep', 'tough', 'wow'] as FaceId[])[(this.n * 2 + i) % 5] : f;
      s.at = this.t + (s.habit === 'late' ? 1.05 : 0.3 + 0.16 * i);
    });
  }
  private make(s: Seat, f: FaceId) {
    if (s.now === f) return;
    s.now = f;
    s.next = null;
    s.since = 0;
    const m = MUGS[f];
    s.a.an.gesture = '';
    s.a.an.gt = 0;
    /* wood and cloth: three people on one stool */
    snd({ v: 0.6 }, (d, t) => {
      A.nz(d, t, 0.12, 0.13, { k: 'pink', f: 700, q: 0.7, a: 0.03 });
      if (Math.random() < 0.4) A.osc(d, t + 0.05, 240 + Math.random() * 60, 0.13, 0.03, { to: 180, w: 'sawtooth' });
    });
  }
  private sitter(s: Seat, dt: number) {
    s.since += dt;
    if (s.next && this.t >= s.at) this.make(s, s.next);
    const m = MUGS[s.now],
      e = Math.exp(-15 * dt),
      soon = this.state === 'run' && this.n < 4 ? this.times[this.n] - this.clock : 9,
      early = this.n === (this.o.early === undefined ? 2 : this.o.early),
      shut = s.habit === 'blink' && !early && soon < 0.16;
    m.f.forEach((q, i) => (s.f[i] = i === 2 && shut ? 2.2 : q + (s.f[i] - q) * e));
    s.m = s.m.map((q, i) => (m.m?.[i] ?? 0) + (q - (m.m?.[i] ?? 0)) * e);
    /* a spring for the head, so that it arrives with weight */
    const to = V(m.p[0] * s.side, m.p[1], m.p[2]),
      low = 0.007 * Math.sin(s.home.x * 40),
      sway = 0.004 * Math.sin(this.t * 1.3 + s.home.x * 20);
    /* whoever ducks stops when the eyes are just over the edge */
    if (s.now === 'duck') to.y = EYE - 0.045 - (SEE(this.seats.length) / 2 - 0.1 - low) * (1 - s.home.z / 1.04) - s.home.y;
    s.v.addScaledVector(to.sub(s.p), 170 * dt).multiplyScalar(Math.exp(-15 * dt));
    s.p.addScaledVector(s.v, dt);
    s.rv = (s.rv + (m.roll * s.side + sway * 3 - s.roll) * 150 * dt) * Math.exp(-14 * dt);
    s.roll += s.rv * dt;
    s.pitch = damp(s.pitch, m.pitch, 9, dt);
    const a = s.a,
      an = a.an,
      /* every face is let go of a little after the light: then they look at each other */
      other = this.seats[(this.seats.indexOf(s) + 1) % this.seats.length],
      lens = this.root.localToWorld(V(0, EYE - 0.02, 1.05)),
      peek =
        m.eyes === 'out'
          ? this.root.localToWorld(V(s.side * 0.9, EYE + 0.06, 0.4))
          : s.now === 'straight' && this.seats.length > 1 && Math.sin(this.t * 0.9 + s.home.x * 31) > 0.86 && soon > 0.9
            ? other.a.headPos(V())
            : lens;
    a.lookTgt = (a.lookTgt instanceof THREE.Vector3 ? a.lookTgt : lens.clone()).lerp(peek, 1 - Math.exp(-9 * dt));
    an.lookK = 1;
    /* the face comes towards what `expr` says at 9 a second: aim past it by as much */
    const k = Math.exp(9 * dt);
    an.expr = 'neutral';
    [an.face.bi, an.face.bo, an.face.lid, an.face.smile, an.face.open] = s.f.map((q) => q * k);
    if (s.f[2] < 1) an.blinkT = Math.max(an.blinkT, soon < 0.5 ? 0.6 : 0);
    if (m.arms === 'up') {
      const y = s.home.y + s.p.y;
      an.reach.L = this.root.localToWorld(V(s.home.x + s.p.x + 0.105, y - 0.235, s.home.z + 0.14));
      an.reach.R = this.root.localToWorld(V(s.home.x + s.p.x - 0.105, y - 0.225, s.home.z + 0.14));
    } else if (m.arms === 'cross') {
      /* folded: each hand on the other arm */
      const y = s.home.y + s.p.y;
      an.reach.L = this.root.localToWorld(V(s.home.x + s.p.x - 0.1, y - 0.34, s.home.z + 0.16));
      an.reach.R = this.root.localToWorld(V(s.home.x + s.p.x + 0.1, y - 0.375, s.home.z + 0.19));
    } else (delete an.reach.L, delete an.reach.R);
    if (a === E.player.a) E.player.yaw = this.root.rotation.y;
  }
  protected pose(_dt: number) {
    const c = E.cam,
      b = this.box,
      k = io(this.k);
    c.setViewOffset(this.W, this.H, (this.W / 2 - (b.x + b.w / 2)) * k, (this.H / 2 - (b.y + b.h / 2)) * k, this.W, this.H);
    c.updateProjectionMatrix();
    for (const s of this.seats) {
      const a = s.a,
        r = a.root;
      r.visible = true;
      r.rotation.set(s.pitch, this.root.rotation.y, -s.roll);
      r.updateMatrixWorld(true);
      /* not the body is put in its place but the head */
      const h = a.headPos(V()),
        to = this.root.localToWorld(V().copy(s.home).add(s.p));
      r.position.add(to.sub(h));
      /* the figures set their mouths anew in every step, and this comes after it */
      if (!E.paused) {
        const j = a.B.bones,
          q = s.m.map((v) => v * a.B.hh);
        j.mL.position.add(V(q[0], q[1], q[2]));
        j.mR.position.add(V(-q[0], q[1], q[2]));
        j.mD.position.y -= q[3];
      }
      r.updateMatrixWorld(true);
    }
    const W = (x: number, y: number, z: number) => this.root.localToWorld(V(x, y, z)),
      K = this.key(
        W(0.16, EYE + 0.24, 1.12),
        W(0, EYE - 0.05, 0),
        this.fl > 0.02 ? '#fff6e6' : '#ffe4c0',
        0.85 + 17 * this.fl * this.fl * (settings.flash ? 1 : 0.55),
        0.62,
        4,
      );
    K.shadow.radius = 4;
  }
  private quarter(dt: number) {
    if (this.coinY >= 0) {
      const was = this.coinY;
      this.coinY += dt;
      for (const [t, v] of [
        [0.05, 1.5],
        [0.24, 1.25],
        [0.37, 1.05],
        [0.52, 0.85],
      ])
        if (was < t && this.coinY >= t)
          snd({ rev: 0.15 }, (d, q) => {
            for (const f of [2900, 4300, 6100]) A.osc(d, q, f * (0.94 + v * 0.05), 0.12, 0.1);
            A.nz(d, q, 0.012, 0.2, { f: 4200, q: 1.2 });
          });
      if (was < 0.74 && this.coinY >= 0.74) this.clack(0.6, 0.6);
      if (this.coinY > 1.05) {
        this.state = 'run';
        this.pt = this.clock = 0;
        this.tell(E.input.dev === 'touch' ? [] : KEYS());
        this.o.onCoin?.();
      }
      return;
    }
    if ((this.hit && this.pt > 0.35) || (this.bot && this.pt > (this.quick ? 0 : 0.8))) {
      this.coinY = 0;
      this.pt = 0;
    }
  }
  private run4(dt: number) {
    const f = this.bot && this.quick ? 12 : 1;
    this.clock += dt * f;
    if (this.bot) this.robot(dt);
    if (this.n > 3) {
      if (this.pt > (this.quick ? 0.1 : 1.1)) {
        this.state = 'out';
        this.pt = 0;
        this.tell([]);
      }
      return;
    }
    const last = this.n ? this.times[this.n - 1] : 0,
      since = Math.floor(this.clock - last);
    if (since !== this.lastTick) {
      this.lastTick = since;
      if (since > 0 && since < 4) snd({}, (d, t) => A.nz(d, t, 0.014, 0.22, { f: 2600 + since * 200, q: 3 }));
    }
    if (this.clock >= this.times[this.n]) this.flash();
  }
  private flash() {
    const n = this.n++,
      e = this.o.early === undefined ? 2 : this.o.early;
    this.fl = 1;
    this.pt = 0;
    this.lastTick = -1;
    this.pop();
    /* whoever was still moving is smeared */
    const all = this.seats.map((s) => s.now);
    if (this.seats[0].since < 0.24) this.smear++;
    this.faces.push(all[0]);
    this.every.push(all);
    const [c] = canvas(PWD, PHT);
    this.shots[n] = c;
    this.take(c, n, all);
    this.o.onFlash?.(n, all);
    if (n === e) this.o.onEarly?.();
    this.pick = null;
    const go = this.t + 0.7;
    this.seats.forEach((s, i) => {
      s.next = s.habit === 'late' && s.next ? s.next : n === e && !this.quick ? 'laugh' : 'straight';
      s.at = go + 0.2 * i;
      if (n === e) {
        s.next = i % 2 ? 'laugh' : 'wow';
        s.at = this.t + 0.25 + 0.2 * i;
      }
    });
  }
  private take(c: HTMLCanvasElement, n: number, all: FaceId[]) {
    const g = c.getContext('2d', { willReadFrequently: true })!,
      b = { ...this.box },
      W = this.W,
      moving = this.seats.map((s) => s.v.length()).reduce((a, q) => Math.max(a, q), 0);
    this.wait = { left: 14, n };
    const f = (from: HTMLCanvasElement) => {
      if (this.wait?.n === n) this.wait = null;
      const k = from.width / W;
      g.imageSmoothingQuality = 'high';
      g.drawImage(from, b.x * k, b.y * k, b.w * k, b.h * k, 0, 0, PWD, PHT);
      if (moving > 0.12)
        for (const q of [6, -6, 12, -12]) {
          g.globalAlpha = 0.3;
          g.drawImage(from, b.x * k, b.y * k, b.w * k, b.h * k, q, Math.abs(q) * 0.4, PWD, PHT);
          g.globalAlpha = 1;
        }
      this.o.paint?.(g, n, PWD, PHT);
      develop(c, n);
    };
    this.snapF = f;
    sketch(c, all);
    develop(c, n);
    /* the light needs a frame to get there */
    E.shots.push(f);
  }
  private snapF: ((c: HTMLCanvasElement) => void) | null = null;
  /** nothing is being drawn: the drawing has to do */
  private shutter() {
    const w = this.wait!;
    if (--w.left > 0 && !this.quick) return;
    E.shots = E.shots.filter((q) => q !== this.snapF);
    this.wait = null;
  }
  private comeOut() {
    const T = this.quick ? 0.05 : 2.3,
      q = Math.floor(this.pt / 0.16);
    if (q !== this.lastTick && this.pt < T - 0.4) {
      this.lastTick = q;
      snd({}, (d, t) => A.nz(d, t, 0.05, 0.12, { f: q % 2 ? 640 : 820, q: 2.4, a: 0.01 }));
    }
    if (this.pt < T) return;
    this.clack(0.35, 1.5);
    this.state = 'strip';
    this.pt = 0;
    this.cx = this.W / 2;
    this.res0 = {
      faces: this.faces,
      all: this.every,
      same: this.every.filter((a) => a.every((f) => f === a[0])).length,
      smeared: this.smear,
      dry: false,
      strip: stripArt(this.shots),
      card: stripCard(this.shots),
      shots: this.shots,
      secs: 0,
    };
    this.tell(
      E.input.dev === 'touch'
        ? [
            ['Drag', 'Shake it dry'],
            ['Tap', 'Keep it'],
          ]
        : [
            [stick(), 'Shake it dry'],
            ['use', 'Keep it'],
          ],
    );
    this.o.onStrip?.(this.res0);
  }
  private tapT = 9;
  private tapD = 0;
  /** it is wet. One holds it by the edges and waves it about */
  private shake(dt: number) {
    const i = E.input;
    let x = 0;
    if (this.pt > 0.6) {
      if (this.on && !this.keys && !i.locked) x = this.dx;
      else if (i.locked) x = i.lx * -900;
      if (Math.abs(i.mx) > 0.2) x = i.mx * 620 * dt * 2;
    }
    if (this.bot) x = 26 * Math.sin(this.t * 9);
    const v = clamp(x / Math.max(dt, 0.008) / 900, -1.4, 1.4);
    this.sr = damp(this.sr, v * 0.34, 12, dt);
    this.sx = damp(this.sx, v * 46, 12, dt);
    this.flap += Math.abs(v) * dt;
    this.wet = Math.max(0, this.wet - dt * (0.07 + 0.55 * Math.min(1, Math.abs(v))));
    if (this.flap > 0.16) {
      this.flap = 0;
      snd({}, (d, t) => A.nz(d, t, 0.07, 0.2, { k: 'pink', f: 900 + Math.random() * 500, q: 0.8, a: 0.015 }));
    }
    if (this.wet <= 0 && this.res0 && !this.res0.dry) {
      this.res0.dry = true;
      this.o.onDry?.();
    }
    /* whoever shakes it with the button down or with a thumb lets go now and then: only a tap is a yes */
    if (this.hit) this.tapT = this.tapD = 0;
    this.tapT += dt;
    this.tapD += Math.hypot(this.dx, this.dy);
    const yes = this.keys || i.locked ? this.hit : this.off && this.tapT < 0.35 && this.tapD < 12,
      go =
        this.quick ||
        (this.bot
          ? this.pt > 4.5
          : (yes && this.pt > 1.2 && (this.wet <= 0 || this.pt > 2.4)) || i.hit.has('act') || (this.wet <= 0 && this.pt > 14));
    if (go && this.res0 && !this.ended) {
      this.res0.secs = this.secs;
      A.sfx('paper', { v: 0.4 });
      this.win(this.res0, 0.35);
    }
  }
  private robot(dt: number) {
    this.bt += dt;
    const d = (['left', 'up', 'right', 'down'] as const)[this.n % 4],
      soon = this.n < 4 ? this.times[this.n] - this.clock : 9,
      last = this.n ? this.times[this.n - 1] : 0;
    if (this.n < 4 && this.clock - last > 1.2 && soon > 0.05) this.choose(this.mug(d));
  }
  // ---- drawing
  draw(g: G) {
    const W = this.W,
      H = this.H,
      b = this.box,
      D = this.dial,
      a = smooth(0.12, 0.55, this.k),
      tall = upright();
    if (a <= 0.01) return;
    this.plate ??= this.makePlate();
    g.save();
    g.globalAlpha = a;
    // ---- the glass: a little reflection, and the light when it goes
    if (this.fl > 0.01) {
      g.fillStyle = `rgba(255,250,236,${(settings.flash ? 0.9 : 0.28) * Math.pow(this.fl, settings.flash ? 0.8 : 1.4)})`;
      g.fillRect(b.x, b.y, b.w, b.h);
    }
    const s = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    s.addColorStop(0, 'rgba(255,255,255,.1)');
    s.addColorStop(0.3, 'rgba(255,255,255,.02)');
    s.addColorStop(0.31, 'rgba(255,255,255,.06)');
    s.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(b.x, b.y, b.w, b.h);
    g.drawImage(this.plate, 0, 0, W, H);
    // ---- four faces
    const F4 = [
      ['up', 0, -1],
      ['left', -1, 0],
      ['right', 1, 0],
      ['down', 0, 1],
    ] as const;
    for (const [d, x, y] of F4) {
      const f = this.mug(d),
        on = this.pick === f && this.state === 'run' ? 1 : 0,
        fx = D.x + x * D.r * 0.58,
        fy = D.y + y * D.r * 0.58,
        r = D.r * (0.29 + 0.035 * on);
      if (on) {
        const q = g.createRadialGradient(fx, fy, 2, fx, fy, r * 1.5);
        q.addColorStop(0, 'rgba(255,170,60,.95)');
        q.addColorStop(1, 'rgba(255,170,60,0)');
        g.fillStyle = q;
        g.beginPath();
        g.arc(fx, fy, r * 1.5, 0, 7);
        g.fill();
      }
      drawFace(g, f, fx, fy, r * 0.92, on ? '#1a0f06' : '#3a2a1a');
    }
    /* a red button in the middle that has never done anything */
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.arc(D.x, D.y + 2, D.r * 0.13, 0, 7);
    g.fill();
    const q = g.createRadialGradient(D.x - 3, D.y - 4, 1, D.x, D.y, D.r * 0.13);
    q.addColorStop(0, '#f07a5a');
    q.addColorStop(1, '#8c2f24');
    g.fillStyle = q;
    g.beginPath();
    g.arc(D.x, D.y, D.r * 0.12, 0, 7);
    g.fill();
    // ---- bulbs: they count the seconds
    const last = this.n ? this.times[this.n - 1] : 0,
      lit = this.state === 'run' && this.n < 4 ? this.clock - last : this.state === 'coin' ? -1 : 0;
    this.lamps.forEach(([x, y], i) => {
      const k = clamp((lit - i * ((this.o.every ?? 4) / 4)) * 7),
        idle = this.state === 'coin' ? 0.25 + 0.2 * Math.sin(this.t * 4 - i * 0.9) : 0,
        v = Math.max(k, idle);
      if (v > 0.02) {
        const h = g.createRadialGradient(x, y, 2, x, y, 32);
        h.addColorStop(0, `rgba(255,190,90,${0.75 * v})`);
        h.addColorStop(1, 'rgba(255,190,90,0)');
        g.fillStyle = h;
        g.fillRect(x - 32, y - 32, 64, 64);
      }
      const z = g.createRadialGradient(x - 3, y - 4, 1, x, y, 10);
      z.addColorStop(0, v > 0.1 ? `rgba(255,${Math.round(lerp(190, 246, v))},${Math.round(lerp(130, 214, v))},1)` : '#8a7a60');
      z.addColorStop(1, v > 0.1 ? `rgb(${Math.round(lerp(120, 255, v))},${Math.round(lerp(80, 170, v))},${Math.round(lerp(40, 60, v))})` : '#4a3c2a');
      g.fillStyle = z;
      g.beginPath();
      g.arc(x, y, 9.5, 0, 7);
      g.fill();
    });
    // ---- the quarter
    if (this.state === 'coin') {
      const c = this.slot,
        t = this.coinY,
        up = 1 - io(this.pt / 0.4),
        x = c.x - (t < 0 ? 34 + 5 * Math.sin(this.t * 3) + up * 40 : 34 * (1 - io(t / 0.09))),
        sq = t < 0 ? 1 : 1 - io(t / 0.12);
      if (sq > 0.05) this.coin(g, x, c.y, 17 * (t < 0 ? 1.12 : 1), t < 0 ? 0.92 : 0.92 * sq);
    }
    // ---- the strip
    const m = this.mouth;
    if (this.state === 'out' || (this.state === 'strip' && this.pt < 0.3)) {
      const k = this.state === 'out' ? smooth(1.7, 2.25, this.pt) : 1;
      g.save();
      g.beginPath();
      g.rect(m.x, m.y, m.w, m.h);
      g.clip();
      g.fillStyle = '#e8e4d8';
      g.fillRect(m.x + m.w * 0.24, m.y - m.h * (1 - k) + 5, m.w * 0.52, m.h * 1.4);
      g.fillStyle = '#57524a';
      for (let i = 0; i < 4; i++) g.fillRect(m.x + m.w * 0.29, m.y - m.h * (1 - k) + 9 + i * 34, m.w * 0.42, 29);
      g.restore();
    }
    g.restore();
    if (this.state === 'strip' && this.res0) this.drawStrip(g, tall);
    /* a mouse that is caught shows where it pushes */
    if (this.state !== 'strip' && !this.keys && !this.bot && E.input.dev !== 'touch') {
      g.save();
      g.fillStyle = '#f7ecd6';
      g.strokeStyle = 'rgba(20,14,8,.8)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(this.cx, this.cy, 6.5, 0, 7);
      g.fill();
      g.stroke();
      g.restore();
    }
  }
  private coin(g: G, x: number, y: number, r: number, k: number) {
    g.save();
    g.translate(x, y);
    g.scale(k, 1);
    g.shadowColor = 'rgba(0,0,0,.5)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 3;
    const q = g.createLinearGradient(-r, -r, r, r);
    q.addColorStop(0, '#f2efe6');
    q.addColorStop(0.5, '#a9a59b');
    q.addColorStop(1, '#d6d2c6');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(70,64,54,.8)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, 0, r - 2.6, 0, 7);
    g.stroke();
    g.fillStyle = 'rgba(70,64,54,.9)';
    g.font = `800 ${r * 0.9}px ${OV}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('25', 0, r * 0.06);
    g.restore();
  }
  private drawStrip(g: G, tall: boolean) {
    const s = this.res0!,
      c = s.strip,
      H = this.H,
      W = this.W,
      k = back(clamp(this.pt / 0.55), 1),
      /* two hands' breadth is not enough for four faces: on a wide screen it lies in two halves, the second beside the first */
      half = !tall;
    g.fillStyle = `rgba(10,6,4,${0.72 * io(this.pt / 0.5)})`;
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(W / 2 + this.sx, H * (tall ? 0.47 : 0.5) + (1 - k) * H);
    g.rotate(this.sr * 0.5 - 0.02);
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 10;
    const gloss = (x: number, y: number, w: number, h: number) => {
      if (this.wet <= 0.01) return;
      const q = g.createLinearGradient(x, y, x + w, y + h),
        z = 0.5 + 0.5 * Math.sin(this.t * 1.7 + this.sr * 5);
      q.addColorStop(clamp(z - 0.2), 'rgba(255,255,255,0)');
      q.addColorStop(clamp(z), `rgba(255,255,255,${0.42 * this.wet})`);
      q.addColorStop(clamp(z + 0.2), 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(x, y, w, h);
    };
    if (half) {
      /* side by side: each large enough to laugh about */
      const w = Math.min(H * 0.5, W * 0.215),
        h = w * (4 / 3);
      g.fillStyle = '#efece2';
      g.fillRect(-w * 2 - 32, -h / 2 - 14, w * 4 + 64, h + 28);
      g.shadowColor = 'transparent';
      g.drawImage(paper('#efece2', 272, 512, { seed: 59, old: 0.35, fibre: 0.4 }), -w * 2 - 32, -h / 2 - 14, w * 4 + 64, h + 28);
      s.shots.forEach((q, i) => {
        const x = -w * 2 - 18 + i * (w + 12);
        g.drawImage(q, x, -h / 2, w, h);
        gloss(x, -h / 2, w, h);
      });
    } else {
      const h = Math.min(H * 0.84, (W * 0.62 * c.height) / c.width),
        w = (h * c.width) / c.height;
      g.fillStyle = '#efece2';
      g.fillRect(-w / 2, -h / 2, w, h);
      g.shadowColor = 'transparent';
      g.drawImage(c, -w / 2, -h / 2, w, h);
      gloss(-w / 2, -h / 2, w, h);
    }
    g.restore();
    if (this.wet <= 0 && this.pt > 1 && !this.bot)
      slip(g, 'Keep it', tall ? W * 0.8 : W / 2, H * (tall ? 0.9 : 0.915), { size: 19, a: smooth(1, 1.4, this.pt) });
  }
}

// A hand that reaches into the picture from the edge: thumb and fingers that can open and close, a wrist, and a sleeve painted with the
// same painter as the sleeve of whoever it belongs to. Its origin is the place between thumb and finger; the arm goes to +z and up.
import * as THREE from 'three';
import { mat, patch } from '../../gfx/materials';
import type { Look } from '../../actors/character';
import { canvas, clamp, damp, lerp, rng, PI } from '../../core/util';
import { mid } from './h3-bench';

/** the cloth of somebody's arm: what they wear over everything else */
export function sleeveArt(L: Look | null | undefined, col = '#2c4a5c') {
  const [c, g] = canvas(256, 256),
    p = L?.jacket ? (L.jacket.sp ?? L.jacket.p) : (L?.top.sp ?? L?.top.p);
  if (p) p(g, 256, 256, rng(L!.seed ?? 3));
  else {
    g.fillStyle = col;
    g.fillRect(0, 0, 256, 256);
  }
  return c;
}
export function sleeveTexture(L: Look | null | undefined, col = '#2c4a5c') {
  const t = new THREE.CanvasTexture(sleeveArt(L, col));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** near a lamp skin is brighter than it is on a street */
export const skinOf = (L: Look | null | undefined, k = 0.8) => '#' + new THREE.Color(L?.skin ?? '#d9a883').multiplyScalar(k).getHexString();

type G = CanvasRenderingContext2D;
type P3 = [number, number, number];
/** more points between the points: x, y and half the width */
function curve(p: P3[], n = 16) {
  const q: P3[] = [];
  for (let i = 0; i < p.length - 1; i++)
    for (let u = 0; u < n; u++) {
      const t = u / n,
        [a, b, c, d] = [-1, 0, 1, 2].map((k) => p[clamp(i + k, 0, p.length - 1)]);
      q.push(
        [0, 1, 2].map(
          (k) =>
            0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
        ) as P3,
      );
    }
  return [...q, p[p.length - 1]];
}
/** The same hand for the drawn games, seen from above: thumb and finger meet at (0, 0) and the arm goes to +x. What they hold passes between `under` and `over` */
export class PinchArt {
  under: HTMLCanvasElement;
  over: HTMLCanvasElement;
  constructor(skin: string, sleeve: HTMLCanvasElement) {
    const K = 1.5,
      C = new THREE.Color(skin),
      tone = (m: number, w = 0) => '#' + C.clone().multiplyScalar(m).lerp(new THREE.Color('#ffe6c4'), w).getHexString(),
      line = tone(0.34),
      base = tone(0.7),
      [u, g] = canvas(700 * K, 330 * K),
      [o, h] = canvas(700 * K, 330 * K);
    this.under = u;
    this.over = o;
    for (const c of [g, h]) {
      c.scale(K, K);
      c.translate(30, 170);
      c.lineCap = 'round';
    }
    const path = (q: P3[], k = 1, grow = 0, dx = 0, dy = 0) => {
        const p = new Path2D();
        for (const [x, y, w] of q) {
          const r = Math.max(0.5, w * k + grow);
          p.moveTo(x + dx * w + r, y + dy * w);
          p.arc(x + dx * w, y + dy * w, r, 0, 7);
        }
        return p;
      },
      /* light falls from the upper left and rolls over what is round */
      round = (c: G, q: P3[], v = 1) => {
        for (let i = 0; i < 11; i++) {
          const t = i / 10;
          c.fillStyle = tone(1.02, 0.03 + 0.2 * t * t);
          c.globalAlpha = 0.15 * v;
          c.fill(path(q, 0.94 - 0.72 * t, 0, -0.1 - 0.24 * t, -0.14 - 0.3 * t));
        }
        c.globalAlpha = 1;
      },
      /* and what lies on top darkens what is below */
      dark = (c: G, on: Path2D, q: P3[], v = 0.05) => {
        c.save();
        c.clip(on);
        c.fillStyle = tone(0.26);
        for (let i = 0; i < 7; i++) {
          c.globalAlpha = v;
          c.fill(path(q, 1, 2 + i * 2.4, 0.06, 0.16));
        }
        c.restore();
      },
      finger = (c: G, q: P3[], v = 1) => {
        c.fillStyle = line;
        c.fill(path(q, 1, 1.7));
        c.fillStyle = base;
        c.fill(path(q));
        round(c, q, v);
      },
      stroke = (c: G, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, w: number, a: number, col = line) => {
        c.globalAlpha = a;
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x0, y0);
        c.quadraticCurveTo(x1, y1, x2, y2);
        c.stroke();
        c.globalAlpha = 1;
      },
      nail = (c: G, x: number, y: number, r: number, l: number, w: number) => {
        c.save();
        c.translate(x, y);
        c.rotate(r);
        c.fillStyle = tone(0.98, 0.42);
        c.strokeStyle = tone(0.5);
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(l, -w * 0.72);
        c.quadraticCurveTo(l * 1.22, 0, l, w * 0.72);
        c.quadraticCurveTo(0, w * 1.16, -l * 0.9, w * 0.72);
        c.quadraticCurveTo(-l * 1.35, 0, -l * 0.9, -w * 0.72);
        c.quadraticCurveTo(0, -w * 1.16, l, -w * 0.72);
        c.fill();
        c.stroke();
        c.globalAlpha = 0.75;
        c.fillStyle = tone(1, 0.75);
        c.beginPath();
        c.ellipse(-l * 0.1, -w * 0.42, l * 0.66, w * 0.17, 0, 0, 7);
        c.fill();
        c.restore();
      };
    const little = curve([
        [196, -58, 15],
        [170, -100, 12],
        [136, -110, 11],
        [108, -96, 9.5],
      ]),
      ring = curve([
        [180, -62, 17],
        [146, -101, 14.5],
        [106, -104, 13],
        [74, -84, 11],
      ]),
      middle = curve([
        [164, -56, 18],
        [126, -89, 15.5],
        [84, -88, 14],
        [50, -62, 11.5],
      ]),
      back = curve([
        [300, 10, 39],
        [256, 6, 40],
        [214, -2, 47],
        [176, -14, 49],
        [150, -24, 40],
      ]),
      thumb = curve([
        [214, 22, 27],
        [160, 40, 21],
        [104, 47, 16.5],
        [58, 36, 15.8],
        [26, 20, 13.2],
        [10, 10, 10.5],
      ]),
      index = curve([
        [172, -34, 20],
        [122, -57, 16.5],
        [76, -58, 14.8],
        [36, -35, 13],
        [8, -9, 10.2],
      ]);
    for (const [q, v] of [
      [little, 0.72],
      [ring, 0.82],
      [middle, 0.92],
    ] as [P3[], number][]) {
      finger(g, q, v);
    }
    const hand = new Path2D();
    for (const q of [back, thumb]) hand.addPath(path(q));
    for (const q of [little, ring, middle]) dark(g, path(q), back, 0.045);
    for (const q of [back, thumb]) {
      g.fillStyle = line;
      g.fill(path(q, 1, 1.7));
    }
    g.fillStyle = base;
    g.fill(hand);
    round(g, back, 0.62);
    round(g, thumb, 0.95);
    /* the web between thumb and finger, tendons, and skin where it bends */
    stroke(g, 116, 26, 142, 12, 152, -16, 7, 0.12);
    stroke(g, 114, 27, 140, 13, 150, -14, 2, 0.4);
    stroke(g, 176, -44, 214, -30, 246, -20, 5, 0.07);
    stroke(g, 172, -20, 210, -12, 240, -6, 5, 0.06);
    stroke(g, 58, 21, 66, 30, 62, 41, 1.3, 0.38);
    stroke(g, 64, 21, 73, 31, 69, 43, 1.3, 0.3);
    nail(g, 25, 15.5, 0.62, 9, 7.6);
    dark(g, hand, index, 0.05);
    const f = path(index);
    h.fillStyle = line;
    h.fill(path(index, 1, 1.7));
    h.fillStyle = base;
    h.fill(f);
    round(h, index, 1);
    stroke(h, 74, -71, 81, -60, 77, -48, 1.3, 0.36);
    stroke(h, 81, -72, 89, -60, 84, -47, 1.3, 0.3);
    stroke(h, 67, -69, 73, -60, 70, -50, 1.2, 0.22);
    stroke(h, 34, -45, 41, -36, 41, -25, 1.2, 0.3);
    nail(h, 14, -18, -0.78, 8.2, 6.2);
    /* where the finger grows out of the hand there is no edge */
    h.globalCompositeOperation = 'destination-out';
    const fade = h.createLinearGradient(134, -40, 172, -24);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    h.fillStyle = fade;
    h.fillRect(120, -120, 200, 200);
    h.globalCompositeOperation = 'source-over';
    // ---- cloth
    const arm = new Path2D();
    arm.moveTo(246, -54);
    arm.quadraticCurveTo(234, -2, 248, 60);
    arm.bezierCurveTo(330, 60, 380, 78, 460, 78);
    arm.bezierCurveTo(540, 78, 600, 92, 670, 92);
    arm.lineTo(670, -94);
    arm.bezierCurveTo(590, -92, 520, -78, 450, -78);
    arm.bezierCurveTo(370, -78, 330, -56, 246, -54);
    arm.closePath();
    g.save();
    g.clip(hand);
    g.fillStyle = tone(0.2);
    for (let i = 0; i < 6; i++) {
      g.globalAlpha = 0.12;
      g.fillRect(238 - i * 3, -80, 60, 160);
    }
    g.restore();
    g.fillStyle = '#120d0a';
    g.fill(arm);
    g.save();
    g.clip(arm);
    g.save();
    g.scale(0.62, 0.62);
    g.fillStyle = g.createPattern(sleeve, 'repeat')!;
    g.fillRect(350, -180, 760, 360);
    g.restore();
    const s = g.createLinearGradient(0, -86, 0, 86);
    s.addColorStop(0, 'rgba(10,6,4,.5)');
    s.addColorStop(0.2, 'rgba(10,6,4,.05)');
    s.addColorStop(0.34, 'rgba(255,238,208,.2)');
    s.addColorStop(0.55, 'rgba(10,6,4,.12)');
    s.addColorStop(1, 'rgba(10,6,4,.74)');
    g.fillStyle = s;
    g.fillRect(200, -110, 520, 220);
    /* folds, and the hem with its row of stitches */
    for (const [x, y, a, q, w] of [
      [330, -60, 26, 66, 9],
      [352, -20, 30, 72, 7],
      [420, -76, 40, 90, 10],
      [470, 10, 36, 60, 9],
      [540, -84, 44, 100, 11],
      [580, 20, 40, 60, 10],
    ]) {
      for (let i = 0; i < 4; i++) stroke(g, x, y, x + a * 0.2, y + q * 0.5, x + a, y + q, w - i * 2, 0.045, '#0a0604');
      stroke(g, x - 7, y, x + a * 0.2 - 7, y + q * 0.5, x + a - 7, y + q, 3, 0.055, '#ffe9c8');
    }
    stroke(g, 262, -60, 250, -2, 264, 66, 5, 0.2, '#0a0604');
    stroke(g, 262, -60, 250, -2, 264, 66, 1.4, 0.5, '#0a0604');
    g.setLineDash([5, 4]);
    stroke(g, 257, -60, 245, -2, 259, 66, 1.2, 0.35, '#ffe9c8');
    g.setLineDash([]);
    g.restore();
    g.globalAlpha = 0.8;
    g.strokeStyle = '#120d0a';
    g.lineWidth = 1.7;
    g.stroke(arm);
    g.globalAlpha = 1;
  }
  private put(g: G, c: HTMLCanvasElement) {
    g.drawImage(c, -30, -170, 700, 330);
  }
  /** first this, then what it holds, then `top` */
  below(g: G) {
    this.put(g, this.under);
  }
  top(g: G) {
    this.put(g, this.over);
  }
}

export class Fingers {
  g = new THREE.Group();
  /** 0 closed round something, 1 open */
  open = 1;
  private hinge: [THREE.Group, number][] = [];
  private junk: { dispose(): void }[] = [];
  constructor(L?: Look | null, o: { skin?: string; col?: string; size?: number } = {}) {
    const g = this.g,
      sk = mat(null, { rough: 0.62, key: 'h3skin' }),
      skin = o.skin ?? skinOf(L),
      finger = (at: number[], pts: number[][], r0: number, r1: number, turn: number) => {
        const h = new THREE.Group(),
          b = mid();
        h.position.set(at[0], at[1], at[2]);
        b.use(sk, skin);
        const p = [at, ...pts].map((q) => [q[0] - at[0], q[1] - at[1], q[2] - at[2]]),
          e = p[p.length - 1];
        b.tube(p, (t) => lerp(r0, r1, t) * (1 + 0.07 * Math.sin(t * 9)), 12);
        b.sphere(e[0], e[1], e[2], r1 * 1.02, r1 * 1.02, r1 * 1.02, 12, 8);
        b.sphere(0, 0, 0, r0, r0, r0, 12, 8);
        b.build(h);
        g.add(h);
        this.hinge.push([h, turn]);
      };
    finger(
      [0.004, 0.066, 0.06],
      [
        [0.011, 0.062, 0.028],
        [0.012, 0.04, 0.002],
        [0.006, 0.014, -0.006],
        [0.003, 0.004, -0.004],
      ],
      0.0102,
      0.0074,
      -0.42,
    );
    finger(
      [0.022, 0.064, 0.06],
      [
        [0.03, 0.057, 0.026],
        [0.029, 0.034, 0.004],
        [0.019, 0.01, -0.001],
      ],
      0.0102,
      0.0076,
      -0.36,
    );
    finger(
      [0.038, 0.057, 0.066],
      [
        [0.046, 0.047, 0.035],
        [0.045, 0.026, 0.018],
        [0.035, 0.012, 0.018],
      ],
      0.0095,
      0.0072,
      -0.26,
    );
    finger(
      [0.05, 0.048, 0.076],
      [
        [0.058, 0.037, 0.05],
        [0.055, 0.022, 0.037],
        [0.047, 0.013, 0.037],
      ],
      0.0084,
      0.0064,
      -0.2,
    );
    finger(
      [-0.02, 0.05, 0.072],
      [
        [-0.027, 0.034, 0.044],
        [-0.015, 0.014, 0.019],
        [-0.0055, 0.004, 0.006],
      ],
      0.0122,
      0.0084,
      0.34,
    );
    // ---- the back of it, and the wrist
    const b = mid();
    b.use(sk, skin);
    b.push().t(0.013, 0.056, 0.09).rx(-0.12).s(1.24, 0.66, 1.5).sphere(0, 0, 0, 0.032, 0.032, 0.032, 16, 12).pop();
    b.push().t(0.013, 0, 0).s(1.15, 1, 1);
    b.tube(
      [
        [0, 0.056, 0.104],
        [0, 0.06, 0.13],
        [0, 0.068, 0.17],
      ],
      (t) => 0.0215 - 0.003 * t,
      14,
    );
    b.pop().build(g);
    // ---- cloth
    const tex = sleeveTexture(L, o.col),
      m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
    patch(m, {});
    this.junk.push(tex, m);
    const c = mid(),
      dark = new THREE.Group();
    c.use(m, '#ffffff');
    c.tube(
      [
        [0.013, 0.062, 0.143],
        [0.014, 0.078, 0.24],
        [0.018, 0.124, 0.5],
        [0.024, 0.2, 0.95],
        [0.03, 0.3, 1.6],
      ],
      (t) => 0.0262 + 0.0125 * Math.min(1, t * 2.4),
      18,
    );
    c.tube(
      [
        [0.013, 0.0605, 0.137],
        [0.013, 0.0645, 0.158],
      ],
      0.0288,
      18,
    );
    c.build(dark);
    g.add(dark);
    g.traverse((q: any) => q.isMesh && (q.castShadow = q.receiveShadow = true));
    g.scale.setScalar(o.size ?? 1);
  }
  /** `yaw` is where the arm comes from: 0 from +z, PI / 2 from +x */
  put(p: THREE.Vector3, yaw: number, open: number, dt: number) {
    this.g.position.copy(p);
    this.g.rotation.y = yaw;
    this.open = dt < 0 ? open : damp(this.open, clamp(open), 16, dt);
    for (const [h, k] of this.hinge) h.rotation.x = k * this.open;
  }
  dispose() {
    this.g.removeFromParent();
    this.g.traverse((q: any) => q.geometry?.dispose());
    this.junk.forEach((j) => j.dispose());
  }
}
void PI;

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

/** The same hand for the drawn games: thumb and finger meet at (0, 0), and the arm goes to +x. `k` 0 to 1: how firmly they hold */
export function pinch(g: CanvasRenderingContext2D, skin: string, sleeve: HTMLCanvasElement, k = 1) {
  const C = new THREE.Color(skin),
    at = (m: number, w = 0) => '#' + C.clone().multiplyScalar(m).lerp(new THREE.Color('#ffe9d0'), w).getHexString(),
    limb = (p: number[], w0: number, w1: number, tone = 1) => {
      /* a tube along a bent line: an edge, the skin, and the light on one side of it */
      const q: number[][] = [];
      for (let i = 0; i + 5 < p.length + 2; i += 2) {
        const n = p.length / 2,
          a = i / 2,
          P = (j: number) => {
            const m = clamp(j, 0, n - 1);
            return [p[m * 2], p[m * 2 + 1]];
          },
          [x0, y0] = P(a - 1),
          [x1, y1] = P(a),
          [x2, y2] = P(a + 1),
          [x3, y3] = P(a + 2);
        for (let u = 0; u < 12; u++) {
          const t = u / 12,
            h = (a0: number, a1: number, a2: number, a3: number) =>
              0.5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (3 * a1 - a0 - 3 * a2 + a3) * t * t * t);
          q.push([h(x0, x1, x2, x3), h(y0, y1, y2, y3)]);
        }
      }
      const run = (d: number, r: number, c: string) => {
        g.fillStyle = c;
        g.beginPath();
        q.forEach(([x, y], i) => {
          const w = (lerp(w0, w1, i / (q.length - 1)) / 2) * r;
          g.moveTo(x + w, y + d * w);
          g.arc(x, y + d * w, w, 0, 7);
        });
        g.fill();
      };
      run(0, 1.13, at(0.5 * tone));
      run(0, 1, at(0.86 * tone));
      run(-0.16, 0.76, at(1 * tone));
      run(-0.42, 0.34, at(1.05 * tone, 0.24));
    };
  g.save();
  /* the ones that have nothing to do */
  limb([62, -92, 92, -100, 128, -86, 158, -58], 20, 27, 0.86);
  limb([40, -72, 74, -86, 120, -76, 158, -44], 22, 29, 0.92);
  limb([24, -46, 60, -66, 112, -60, 158, -30], 23, 30, 0.96);
  /* wrist and back of the hand */
  limb([150, -26, 200, -16, 262, -6], 104, 74);
  limb([132, -34, 168, -22], 74, 98, 1);
  /* thumb and first finger */
  const o = lerp(9, 0, k);
  limb([1, 11 + o, 38, 28 + o, 84, 36, 140, 20], 24, 38);
  limb([-3, -9 - o, 32, -28 - o, 82, -40, 144, -34], 23, 34);
  for (const [x, y, a] of [
    [3, -13 - o, -0.5],
    [6, 14 + o, 0.42],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = at(1.02, 0.55);
    g.strokeStyle = at(0.62);
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(-8, -5.5, 15, 11, 5);
    g.fill();
    g.stroke();
    g.restore();
  }
  /* cloth */
  const arm = () => {
    g.beginPath();
    g.moveTo(232, -56);
    g.quadraticCurveTo(222, -8, 234, 42);
    g.lineTo(640, 74);
    g.lineTo(640, -92);
    g.closePath();
  };
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = 12;
  g.shadowOffsetX = -5;
  arm();
  g.fillStyle = '#1a1512';
  g.fill();
  g.restore();
  g.save();
  arm();
  g.clip();
  g.fillStyle = g.createPattern(sleeve, 'repeat')!;
  g.fillRect(200, -100, 460, 200);
  const s = g.createLinearGradient(0, -86, 0, 72);
  s.addColorStop(0, 'rgba(0,0,0,.42)');
  s.addColorStop(0.3, 'rgba(255,236,206,.12)');
  s.addColorStop(1, 'rgba(0,0,0,.6)');
  g.fillStyle = s;
  g.fillRect(200, -100, 460, 200);
  g.strokeStyle = 'rgba(0,0,0,.45)';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(256, -60);
  g.quadraticCurveTo(246, -8, 258, 46);
  g.stroke();
  g.restore();
  g.restore();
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
      ],
      (t) => 0.0262 + 0.0125 * Math.min(1, t * 1.8),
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

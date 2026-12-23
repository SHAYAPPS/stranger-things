// A hand that reaches into the picture from the edge: thumb and fingers that can open and close, a wrist, and a sleeve painted with the
// same painter as the sleeve of whoever it belongs to. Its origin is the place between thumb and finger; the arm goes to +z and up.
import * as THREE from 'three';
import { mat, patch } from '../../gfx/materials';
import type { Look } from '../../actors/character';
import { canvas, clamp, damp, lerp, rng, PI } from '../../core/util';
import { mid } from './h3-bench';

/** the cloth of somebody's arm: what they wear over everything else */
export function sleeveTexture(L: Look | null | undefined, col = '#2c4a5c') {
  const [c, g] = canvas(256, 256),
    p = L?.jacket ? (L.jacket.sp ?? L.jacket.p) : (L?.top.sp ?? L?.top.p);
  if (p) p(g, 256, 256, rng(L!.seed ?? 3));
  else {
    g.fillStyle = col;
    g.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** near a lamp skin is brighter than it is on a street */
export const skinOf = (L: Look | null | undefined, k = 0.8) => '#' + new THREE.Color(L?.skin ?? '#d9a883').multiplyScalar(k).getHexString();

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
        [0.014, 0.084, 0.24],
        [0.02, 0.15, 0.5],
        [0.03, 0.26, 0.95],
      ],
      (t) => 0.0275 + 0.026 * Math.min(1, t * 1.6),
      18,
    );
    c.tube(
      [
        [0.013, 0.0605, 0.137],
        [0.013, 0.0645, 0.158],
      ],
      0.0302,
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

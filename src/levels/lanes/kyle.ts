// Kyle sets the pins. Everybody knows what he looks like from the knees down.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { damp, lerp, PI, V } from '../../core/util';
import type { World } from '../../core/world';
import { E } from '../../core/engine';
import { paint } from './hall';
import { PIT } from './oil';
/** `sit`: on the plank, legs swinging. `up`: a ball is coming. `down`: standing in the pit, at work */
export type KyleDo = 'sit' | 'up' | 'down';
export class Kyle {
  g = new THREE.Group();
  mode: KyleDo = 'sit';
  /** where he is, and where he is going */
  x = 0.22;
  to = 0.22;
  /** where his hand is needed (null: nowhere) */
  hand: THREE.Vector3 | null = null;
  /** the lane he is busy with: there are six, and one of him */
  who: unknown = null;
  /** a ball is coming: if all of him was standing about at the gate, he goes to the back now */
  work() {
    const a = this.whole();
    if (!a) return;
    a.root.visible = false;
    E.world?.unuse('talk kyle');
  }
  /** Kyle with a face, if somebody has asked for him. As long as he is out here his legs are not back there */
  private whole() {
    return this.w.actors.find((a: any) => a.id === 'kyle' && a.root?.visible) as any;
  }
  /** back on the plank, over the middle, where he can see who is coming in */
  rest() {
    this.who = this.hand = null;
    this.mode = 'sit';
    this.to = 0.22;
  }
  private legs: { hip: THREE.Group; knee: THREE.Group; s: number }[] = [];
  private arm = new THREE.Group();
  private hy = 0.95;
  private hz = PIT - 0.5;
  private th = 1.5;
  private sh = -1.5;
  private t = 0;
  private a = V(0, 1.2, PIT - 0.3);
  constructor(private w: World) {
    const part = (f: (b: Builder) => void) => {
      const b = new Builder();
      b.cast = false;
      b.use(paint());
      f(b);
      const g = b.build();
      g.traverse((o) => (o.matrixAutoUpdate = true));
      return g;
    };
    for (const s of [1, -1]) {
      const hip = new THREE.Group(),
        knee = new THREE.Group();
      hip.position.x = s * 0.1;
      hip.add(
        part((b) => {
          b.col('#6a83a8');
          b.tube(
            [
              [0, 0, 0],
              [0, -0.2, 0.01],
              [0, -0.42, 0],
            ],
            (k: number) => lerp(0.075, 0.055, k),
            10,
          );
        }),
      );
      knee.position.y = -0.42;
      knee.add(
        part((b) => {
          b.col('#6a83a8');
          b.tube(
            [
              [0, 0.01, 0],
              [0, -0.16, -0.012],
              [0, -0.31, 0],
            ],
            (k: number) => lerp(0.058, 0.05, k),
            10,
          );
          /* turned up twice. His mother buys them to grow into */
          b.col('#a8bace');
          b.lathe(
            0,
            -0.335,
            0,
            [
              [0.05, 0],
              [0.056, 0.004],
              [0.056, 0.045],
              [0.05, 0.047],
            ],
            12,
          );
          /* one sock is from another pair */
          const [c0, c1] = s > 0 ? ['#e8dfc8', '#b8382c'] : ['#3f7a5a', '#3f7a5a'];
          b.col(c0);
          b.cyl(0, -0.42, 0, 0.036, 0.04, 0.1, 10);
          b.col(c1);
          b.cyl(0, -0.365, 0, 0.041, 0.0415, 0.016, 10);
          b.cyl(0, -0.395, 0, 0.04, 0.0405, 0.014, 10);
          /* the house's own shoes. He has not paid for a pair since he was fifteen */
          b.col('#8a2f3a');
          b.box(0, -0.475, 0.055, 0.088, 0.07, 0.25, { r: 0.03 });
          b.col('#e0a83a');
          b.box(0, -0.488, 0.057, 0.094, 0.026, 0.262, { r: 0.01 });
          b.col('#e0a83a');
          for (const [y, z] of [
            [-0.45, 0.1],
            [-0.435, 0.0],
          ])
            b.box(s * 0.0445, y, z, 0.002, 0.012, 0.05);
          b.col('#f2ead8');
          for (let i = 0; i < 3; i++) b.box(0, -0.408 - i * 0.008, 0.075 + i * 0.028, 0.05, 0.006, 0.008);
        }),
      );
      hip.add(knee);
      this.g.add(hip);
      this.legs.push({ hip, knee, s });
    }
    this.arm.add(
      part((b) => {
        /* a sleeve pushed up, and a hand that has been hit by a pin before */
        b.col('#5a6a3c');
        b.tube(
          [
            [0, 0, 0.16],
            [0, 0, 0.4],
            [0, 0.0, 0.62],
          ],
          (k: number) => lerp(0.036, 0.052, k),
          9,
        );
        b.col('#4c5a32');
        for (const z of [0.18, 0.2, 0.42]) {
          b.push()
            .t(0, 0, z)
            .rx(PI / 2);
          b.cyl(0, 0, 0, 0.0415 + (z - 0.22) * 0.04, 0.0425 + (z - 0.22) * 0.04, 0.02, 9);
          b.pop();
        }
        b.col('#d8a582');
        b.sphere(0, 0, 0.05, 0.036, 0.022, 0.05, 10, 7);
        b.tube(
          [
            [0, 0, 0.08],
            [0, 0, 0.17],
          ],
          0.024,
          8,
        );
        for (let i = 0; i < 4; i++)
          b.tube(
            [
              [-0.024 + i * 0.016, 0.002, 0.02],
              [-0.022 + i * 0.0145, 0.0, -0.022],
              [-0.016 + i * 0.011, -0.022, -0.036],
            ],
            0.0078,
            6,
          );
        b.tube(
          [
            [0.032, -0.004, 0.05],
            [0.034, -0.02, 0.015],
            [0.018, -0.032, -0.004],
          ],
          0.0085,
          6,
        );
        b.col('#f0e6cc');
        b.box(-0.008, -0.004, -0.012, 0.018, 0.009, 0.014, { r: 0.002 });
      }),
    );
    w.scene.add(this.g, this.arm);
    this.pose(1);
    w.ups.push((dt) => {
      this.t += dt;
      const d = this.to - this.x,
        v = Math.sign(d) * Math.min(Math.abs(d), dt * 2.4);
      this.x += v;
      this.g.visible = !this.whole();
      this.pose(dt, dt > 0 ? v / dt : 0);
    });
  }
  private pose(dt: number, v = 0) {
    const m = this.mode,
      k = dt >= 1 ? 1 : 0,
      go = (a: number, b: number, r: number) => (k ? b : damp(a, b, r, dt));
    this.hy = go(this.hy, m === 'down' ? 0.66 : m === 'up' ? 1.24 : 0.95, m === 'up' ? 16 : 9);
    this.hz = go(this.hz, m === 'down' ? PIT - 0.2 : PIT - 0.52, 9);
    this.th = go(this.th, m === 'down' ? 0 : m === 'up' ? 1.75 : 1.45, 10);
    this.sh = go(this.sh, m === 'down' ? 0 : m === 'up' ? -0.5 : -1.5, 10);
    this.g.position.set(this.x, this.hy, this.hz);
    this.g.rotation.y = m === 'down' ? damp(this.g.rotation.y, Math.sign(v) * -0.9 * Math.min(1, Math.abs(v)), 8, dt) : go(this.g.rotation.y, 0, 8);
    for (const l of this.legs) {
      const w = Math.sin(this.t * 9 + (l.s > 0 ? 0 : PI)) * Math.min(1, Math.abs(v) * 0.6),
        sw = m === 'sit' ? 0.24 * Math.sin(this.t * 2.1 + (l.s > 0 ? 0 : 2.4)) * (0.6 + 0.4 * Math.sin(this.t * 0.31)) : 0;
      l.hip.rotation.x = -(this.th + w * 0.4);
      l.knee.rotation.x = -(this.sh + sw) + Math.max(0, -w) * 0.7;
    }
    const h = this.hand;
    this.arm.visible = !!h || this.a.y < 1.15;
    if (h) this.a.copy(h);
    else this.a.lerp(V(this.x, 1.3, PIT - 0.35), k || 1 - Math.exp(-14 * dt));
    this.arm.position.copy(this.a);
    this.arm.lookAt(this.x + 0.16, 1.15, PIT - 0.62);
  }
}

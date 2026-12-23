// Moose in his basket. When nothing has happened for a while he lies down and sleeps, by himself; anything that is about him wakes him up.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { clamp, damp, lerp, PI, smooth, V } from '../../core/util';
import type { World } from '../../core/world';
import type { Dog } from '../../actors/creatures';
import { Builder } from '../../gfx/builder';
import { patch } from '../../gfx/materials';
export class Nap {
  /** 0: awake. 1: fast asleep */
  k = 0;
  /** seconds he has to sit there before he lies down */
  after = 5;
  /** false: he stays awake */
  on = true;
  private still = 0;
  private up = 0;
  private t = 0;
  private q = 0;
  private lids: THREE.Object3D | null = null;
  constructor(
    private w: World,
    private p: THREE.Vector3,
    private yaw: number,
  ) {
    w.ups.push((dt) => this.step(dt));
  }
  get dog(): Dog | undefined {
    return this.w.actors.find((a: any) => a.id === 'moose') as any;
  }
  /** asleep at once: for the beginning of a scene */
  now() {
    const d = this.dog;
    if (d) {
      d.put(this.p.x, this.p.y, this.p.z, this.yaw);
      d.sitT = 1;
      this.still = 1e3;
      this.k = 1;
    }
    return this;
  }
  /** he lifts his head, and does not lie down again for so many seconds */
  wake(sec = 12) {
    this.up = Math.max(this.up, sec);
    this.still = 0;
    return this;
  }
  private step(dt: number) {
    const d = this.dog;
    if (!d) return;
    this.t += dt;
    this.up = Math.max(0, this.up - dt);
    const busy = !!d.path.length || !!d.follow || d.bark > 0.02 || d.sniff > 0.02 || !d.sitT || d.speed > 0.15,
      here = Math.hypot(d.pos.x - this.p.x, d.pos.z - this.p.z) < 0.24 && Math.abs(d.pos.y - this.p.y) < 0.3;
    if (busy || !here || !this.on) this.still = 0;
    else if (!this.up) this.still += dt;
    const to = this.still > this.after ? 1 : 0;
    this.k = damp(this.k, to, to ? 1.6 : 11, dt);
    if (this.k < 0.004) {
      this.k = 0;
      if (this.lids) this.lids.visible = false;
      return;
    }
    this.pose(d);
  }
  private pose(d: Dog) {
    const k = smooth(0, 1, this.k),
      t = this.t,
      breath = Math.sin(t * 1.7),
      /* every quarter of a minute he runs somewhere, lying down */
      q = t % 17,
      dream = k * smooth(12, 12.4, q) * (1 - smooth(14, 14.6, q)),
      run = (i: number) => dream * 0.16 * Math.sin(t * 17 + i * 1.7),
      mix = (o: THREE.Object3D, p: number[], r: number[]) => {
        o.position.set(lerp(o.position.x, p[0], k), lerp(o.position.y, p[1], k), lerp(o.position.z, p[2], k));
        o.rotation.set(lerp(o.rotation.x, r[0], k), lerp(o.rotation.y, r[1], k), lerp(o.rotation.z, r[2], k));
      };
    /* in a ring: his nose comes round to his tail */
    d.root.rotation.y = lerp(d.root.rotation.y, this.yaw, k);
    mix(d.body, [0, 0.082 + 0.0035 * breath, 0], [0.04, 0, 0.34]);
    d.body.scale.setScalar(1 + 0.022 * k * breath);
    mix(d.head, [0.075, 0.07 + 0.002 * breath, 0.135], [0.16 + run(5) * 0.4, 0.95, 0.24]);
    mix(d.tail, [0.03, 0.085, -0.135], [-1.42, 0.35, 0.95 + run(2) * 0.6]);
    d.legs.forEach(([a, b], i) => {
      const side = i % 2 ? -1 : 1;
      if (i < 2) {
        mix(a, [side * 0.046 + 0.03, 0.05, 0.085], [-1.4 + run(i), 0.55, side * 0.12]);
        b.rotation.x = lerp(b.rotation.x, 0.75 + run(i + 3), k);
      } else {
        mix(a, [side * 0.05 + 0.02, 0.062, -0.09], [-1.25 + run(i), 0.35, side * 0.2]);
        b.rotation.x = lerp(b.rotation.x, 1.9 + run(i + 3), k);
      }
    });
    d.ears.forEach((e, i) => (e.rotation.x = lerp(e.rotation.x, i ? 0.5 : 0.62, k)));
    if (!this.lids) this.shut(d);
    this.lids!.visible = k > 0.6;
    if (this.k > 0.9 && q >= 12.4 && this.q < 12.4) A.sfx('bark', { p: d.headPos(V()), v: 0.05, r: 1.35 });
    this.q = q;
  }
  /** his eyelids. They only exist while they are needed */
  private shut(d: Dog) {
    const b = new Builder();
    b.use(patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), { rim: 1.2, fuzz: 1 }), '#b98a54');
    for (const s of [1, -1]) {
      b.col('#b98a54');
      b.sphere(s * 0.026, 0.0472, 0.0804, 0.0118, 0.0126, 0.0094, 10, 8);
      b.col('#2e2016');
      b.sphere(s * 0.0268, 0.0436, 0.0858, 0.0088, 0.0016, 0.0042, 8, 5);
    }
    this.lids = b.build(d.head);
  }
}

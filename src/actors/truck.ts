import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { halo, cone } from '../gfx/fx';
import { carBody } from '../kit/cars';
import { clamp, damp, lerp, smooth, PI } from '../core/util';
import type { Beam, World } from '../core/world';
const made = new Map<string, THREE.Object3D>();
/** what a truck is made of is built once and then copied: the shapes stay on the graphics chip, and the next truck costs nothing */
function part(k: string, f: () => THREE.Object3D) {
  let o = made.get(k);
  if (!o) {
    made.set(k, (o = f()));
    o.traverse((m: any) => m.geometry && (m.geometry.userData.keep = true));
  }
  return o.clone();
}
/** Ray's tow truck: a '77 wrecker with a hand-painted door */
export class Truck {
  root = new THREE.Group();
  yaw = 0;
  v = 0;
  steer = 0;
  wheels: THREE.Object3D[] = [];
  front: THREE.Object3D[] = [];
  beacon: THREE.Object3D;
  beams: THREE.Object3D[] = [];
  spin = 0;
  on = true;
  hook = new THREE.Object3D();
  beaconOn = false;
  roll = 0;
  /** the headlights, for `w.beams`: the lamps themselves belong to the pool */
  lamp: Beam = { o: this.root, i: 0 };
  maxV = 13;
  pitch = 0;
  constructor() {
    let k: ReturnType<typeof carBody>;
    const body = part('body', () => {
      const b = new Builder();
      k = carBody(b, 'wrecker', '#2f5a4a');
      const g = b.build();
      g.userData.wheels = k.wheels;
      return g;
    });
    this.root.add(body);
    for (const w of body.userData.wheels as number[][]) {
      const g = part('wheel', () => {
        const q = new Builder();
        k.wheel(q);
        return q.build();
      });
      g.position.set(w[0], w[1], w[2]);
      if (w[0] < 0) g.rotation.y = PI;
      const h = new THREE.Group();
      h.position.copy(g.position);
      g.position.set(0, 0, 0);
      h.add(g);
      this.root.add(h);
      this.wheels.push(g);
      if (w[2] > 0) this.front.push(h);
    }
    this.hook.position.set(0, 1.5, -2.9);
    this.root.add(this.hook);
    this.root.add(
      part('tail', () => {
        const tl = new Builder();
        tl.use(glow('#ff3a22', 3.2));
        for (const q of [-0.82, 0.82]) tl.box(q, 0.62, -2.72, 0.16, 0.1, 0.03);
        return tl.build();
      }),
    );
    this.beacon = part('beacon', () => {
      const bb = new Builder();
      bb.use(glow('#ff9a2e', 5));
      bb.cyl(0, 0, 0, 0.1, 0.085, 0.14, 14);
      return bb.build();
    });
    this.beacon.position.set(0, 2.06, 0.32);
    this.root.add(this.beacon);
    for (const s of [1, -1]) {
      const h = halo('#ffe9c0', 1.5, 0.8);
      h.position.set(s * 0.68, 0.82, 2.5);
      this.root.add(h);
      const c = cone('#ffe4b4', 2.6, 13, 0.13, 0.12);
      c.position.set(s * 0.68, 0.82, 2.5);
      c.rotation.x = -PI / 2 - 0.0;
      this.root.add(c);
      this.beams.push(h, c);
    }
    this.root.traverse((m: any) => {
      if (m.isMesh && !m.material.isShaderMaterial) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  }
  lights(on: boolean) {
    this.on = on;
    for (const b of this.beams) b.visible = on;
    this.lamp.i = on ? 260 : 0;
    return this;
  }
  add(w: World) {
    w.scene.add(this.root);
    w.beams.push(this.lamp);
    this.lights(this.on);
    w.ups.push((dt, t) => {
      this.beacon.visible = this.beaconOn && Math.sin(t * 7) > -0.2;
    });
    return this;
  }
  put(x: number, y: number, z: number, yaw: number) {
    this.root.position.set(x, y, z);
    this.yaw = yaw;
    this.root.rotation.set(0, yaw, 0);
    this.v = 0;
    return this;
  }
  drive(dt: number, th: number, st: number, w: World) {
    const p = this.root.position;
    const a = th > 0 ? th * 4.2 : th < 0 ? (this.v > 0.4 ? -9 : -2.6) : -Math.sign(this.v) * 1.3;
    this.v = clamp(this.v + a * dt, -3.2, this.maxV);
    if (!th && Math.abs(this.v) < 0.08) this.v = 0;
    this.steer = damp(this.steer, -st * lerp(0.6, 0.2, smooth(0, 14, Math.abs(this.v))), 5, dt);
    const dy = (this.v * Math.tan(this.steer)) / 3.2;
    this.yaw += dy * dt;
    const n = Math.max(1, Math.ceil((Math.abs(this.v) * dt) / 0.25)),
      x0 = p.x,
      z0 = p.z,
      c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    for (let i = 0; i < n; i++) {
      p.x += (s * this.v * dt) / n;
      p.z += (c * this.v * dt) / n;
      for (const o of [1.7, -1.5, 0]) {
        const q = new THREE.Vector3(p.x + s * o, p.y, p.z + c * o),
          qx = q.x,
          qz = q.z;
        if (w.phys.resolve(q, 1.05, 1.8, 0.5)) {
          p.x += q.x - qx;
          p.z += q.z - qz;
          this.v *= 0.93;
        }
      }
    }
    const g = w.phys.ground(p.x, p.z, p.y + 0.3),
      gf = w.phys.ground(p.x + s * 1.6, p.z + c * 1.6, p.y + 0.6),
      gb = w.phys.ground(p.x - s * 1.6, p.z - c * 1.6, p.y + 0.6);
    p.y = damp(p.y, (gf + gb) / 2, 9, dt);
    this.pitch = damp(this.pitch, -Math.atan2(gf - gb, 3.2) - a * 0.004, 7, dt);
    this.roll = damp(this.roll, clamp(dy * this.v * 0.01, -0.06, 0.06), 5, dt);
    this.sync(dt);
    return Math.hypot(p.x - x0, p.z - z0);
  }
  sync(dt: number) {
    this.root.rotation.order = 'YXZ';
    this.root.rotation.set(this.pitch, this.yaw, this.roll);
    this.spin += (this.v * dt) / 0.4;
    this.wheels.forEach((w) => (w.rotation.x = (w.rotation.y ? -1 : 1) * this.spin));
    this.front.forEach((f) => (f.rotation.y = this.steer));
  }
}

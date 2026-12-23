// A bicycle, and how somebody sits on it.
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { PI, TAU, lerp } from '../core/util';
import type { Actor } from './actor';
/** a BMX. 20-inch wheels, one hockey card in the spokes */
export class Bike {
  g = new THREE.Group();
  f = new THREE.Group();
  wf: THREE.Object3D;
  wr: THREE.Object3D;
  crank: THREE.Object3D;
  yaw = 0;
  v = 0;
  ph = 0;
  lean = 0;
  steer = 0;
  lamp: THREE.Object3D;
  rider: Actor | null = null;
  seat = new THREE.Vector3(0, 0.74, -0.2);
  constructor(c = '#c8402c', o: { rust?: boolean; basket?: boolean } = {}) {
    const M = o.rust ? mat('rust') : mat(null, { rough: 0.3, metal: 0.55 }),
      cc = o.rust ? '#c0a890' : c,
      chr = o.rust ? '#8a7360' : '#c8c4ba',
      b = new Builder();
    b.use(M, cc);
    const BB = [0, 0.29, -0.06],
      HT = [0, 0.66, 0.31],
      HB = [0, 0.56, 0.345],
      ST = [0, 0.6, -0.17],
      RA = [0, 0.255, -0.43];
    b.bar(BB[0], BB[1], BB[2], HB[0], HB[1], HB[2], 0.018, 8);
    b.bar(ST[0], ST[1], ST[2], HT[0], HT[1], HT[2], 0.016, 8);
    b.bar(BB[0], BB[1], BB[2], ST[0], ST[1] + 0.02, ST[2] - 0.008, 0.016, 8);
    b.bar(HB[0], HB[1] - 0.03, HB[2] + 0.01, HT[0], HT[1] + 0.03, HT[2] - 0.01, 0.022, 10);
    for (const s of [1, -1]) {
      b.bar(s * 0.045, RA[1], RA[2], s * 0.015, BB[1], BB[2], 0.009);
      b.bar(s * 0.045, RA[1], RA[2], s * 0.014, ST[1], ST[2], 0.008);
    }
    b.use(M, chr);
    b.bar(0, 0.6, -0.17, 0, 0.71, -0.2, 0.012, 8);
    b.use(mat(null, { rough: 0.7 }), o.rust ? '#3a3a2c' : '#1c1b1a');
    b.surf(
      12,
      8,
      (u, v) => {
        const a = u * TAU,
          z = lerp(-0.13, 0.13, v),
          w = lerp(0.065, 0.022, Math.pow(v, 0.8)) * Math.sin(Math.min(1, 0.3 + v * 3) * PI * 0.5) * (v > 0.97 ? 0.5 : 1);
        return [Math.sin(a) * w, 0.735 + Math.cos(a) * 0.022 + 0.02 * (v - 0.4) ** 2 * 3, -0.2 + z];
      },
      { closed: true, flip: true },
    );
    b.build(this.g);
    const wheel = () => {
      const g = new THREE.Group(),
        q = new Builder();
      q.use(mat(null, { rough: 0.9 }), o.rust ? '#4a4436' : '#171615');
      const t: number[][] = [];
      for (let i = 0; i <= 30; i++) {
        const a = (i / 30) * TAU;
        t.push([0, Math.cos(a) * 0.235, Math.sin(a) * 0.235]);
      }
      q.tube(t, 0.021, 8, false);
      q.use(M, chr);
      q.tube(
        t.map((p) => [0, p[1] * 0.905, p[2] * 0.905]),
        0.009,
        5,
        false,
      );
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU,
          s = i % 2 ? 0.02 : -0.02;
        q.bar(s, 0, 0, 0, Math.cos(a) * 0.212, Math.sin(a) * 0.212, 0.0014, 3);
      }
      q.push().rz(PI / 2);
      q.cyl(0, -0.035, 0, 0.016, 0.016, 0.07, 8);
      q.pop();
      q.use(mat(null, { rough: 0.6 }), o.rust ? '#9a8f70' : '#efe6cc');
      q.box(0.006, 0.07, 0.03, 0.002, 0.09, 0.062);
      q.build(g);
      return g;
    };
    this.wr = wheel();
    this.wr.position.set(0, 0.255, -0.43);
    this.g.add(this.wr);
    this.f.position.set(0, 0.61, 0.33);
    this.g.add(this.f);
    const h = new Builder();
    h.use(M, chr);
    h.t(0, -0.61, -0.33);
    for (const s of [1, -1])
      h.tube(
        [
          [s * 0.045, 0.255, 0.47],
          [s * 0.045, 0.52, 0.375],
          [s * 0.012, 0.56, 0.35],
        ],
        0.011,
        6,
      );
    h.tube(
      [
        [0, 0.66, 0.32],
        [0, 0.72, 0.34],
      ],
      0.013,
      8,
    );
    h.tube(
      [
        [-0.31, 0.9, 0.24],
        [-0.2, 0.92, 0.29],
        [-0.11, 0.73, 0.345],
        [0.11, 0.73, 0.345],
        [0.2, 0.92, 0.29],
        [0.31, 0.9, 0.24],
      ],
      0.0105,
      7,
    );
    h.bar(-0.155, 0.83, 0.32, 0.155, 0.83, 0.32, 0.008);
    h.use(mat(null, { rough: 0.7 }), o.rust ? '#4a4a38' : '#efe2b8');
    h.bar(-0.31, 0.9, 0.24, -0.215, 0.918, 0.283, 0.016, 8);
    h.bar(0.31, 0.9, 0.24, 0.215, 0.918, 0.283, 0.016, 8);
    h.col(o.rust ? '#5a5a44' : c);
    h.box(0, 0.81, 0.32, 0.17, 0.045, 0.04, { r: 0.015 });
    if (o.basket) {
      h.use(mat('wood'), '#a8814e');
      for (let i = 0; i < 4; i++) h.box(0, 0.68 + i * 0.05, 0.5, 0.32, 0.03, 0.22);
    }
    h.use(mat(null, { rough: 0.3, metal: 0.6 }), '#1c1b1a');
    h.push()
      .t(0, 0.76, 0.385)
      .rx(PI / 2);
    h.cyl(0, -0.03, 0, 0.022, 0.036, 0.06, 12);
    h.pop();
    h.build(this.f);
    const lb = new Builder();
    lb.use(glow('#fff0c8', 5));
    lb.push()
      .t(0, 0.15, 0.087)
      .rx(PI / 2);
    lb.cyl(0, 0, 0, 0.031, 0.031, 0.004, 14);
    lb.pop();
    this.lamp = lb.build(this.f);
    this.lamp.visible = false;
    this.wf = wheel();
    this.wf.position.set(0, -0.355, 0.14);
    this.f.add(this.wf);
    const k = new Builder();
    k.use(M, chr);
    k.push().rz(PI / 2);
    k.cyl(0, -0.05, 0, 0.012, 0.012, 0.1, 8);
    k.cyl(0, -0.033, 0, 0.062, 0.062, 0.004, 18);
    k.pop();
    k.bar(0.05, 0, 0, 0.05, 0.13, 0, 0.007);
    k.bar(-0.05, 0, 0, -0.05, -0.13, 0, 0.007);
    k.use(mat(null, { rough: 0.7 }), '#26241f');
    k.box(0.09, 0.122, 0, 0.075, 0.018, 0.075);
    k.box(-0.09, -0.14, 0, 0.075, 0.018, 0.075);
    this.crank = k.build();
    this.crank.position.set(0, 0.29, -0.06);
    this.g.add(this.crank);
    this.g.traverse((m: any) => {
      if (m.isMesh) m.castShadow = true;
    });
  }
  put(x: number, y: number, z: number, yaw: number) {
    this.g.position.set(x, y, z);
    this.yaw = yaw;
    this.g.rotation.set(0, yaw, 0);
    this.v = 0;
    return this;
  }
  lay(side = 1) {
    this.g.rotation.order = 'YXZ';
    this.g.rotation.z = side * 1.36;
    this.g.position.y += 0.06;
    return this;
  }
  mount(a: Actor) {
    this.rider = a;
    a.parentAct = this;
    a.an.mode = 'bike';
    a.an.k = 30;
    a.an.hipDrop = a.B.J.hips.y - (this.seat.y + 0.075);
    return this;
  }
  dismount() {
    const a = this.rider;
    if (!a) return;
    this.rider = null;
    a.parentAct = null;
    a.an.mode = 'loco';
    a.an.k = 11;
    a.an.reach = {};
    a.an.hipDrop = 0;
    a.root.rotation.set(0, a.yaw, 0);
    return a;
  }
  sync(dt: number) {
    const r = 0.255;
    this.wf.rotation.x += (this.v * dt) / r;
    this.wr.rotation.x += (this.v * dt) / r;
    this.ph += this.v * dt * 1.55;
    this.crank.rotation.x = this.ph;
    this.f.rotation.y = this.steer;
    this.g.rotation.order = 'YXZ';
    this.g.rotation.y = this.yaw;
    this.g.rotation.z = this.lean;
    const a = this.rider;
    if (a) {
      this.g.updateMatrixWorld(true);
      const s = this.g.localToWorld(new THREE.Vector3(0, 0, this.seat.z - 0.02));
      a.root.position.copy(s);
      a.yaw = this.yaw;
      a.root.rotation.order = 'YXZ';
      a.root.rotation.set(this.g.rotation.x, this.yaw, this.lean);
      a.an.pedal = this.ph + PI / 2;
      a.an.reach.L = this.f.localToWorld(new THREE.Vector3(0.265, 0.3, -0.07));
      a.an.reach.R = this.f.localToWorld(new THREE.Vector3(-0.265, 0.3, -0.07));
    }
  }
}

// The mailbox at the corner. Somebody has been writing to a friend for thirty-five years, and nobody collects.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { PI, rng } from '../../core/util';
import { matt, shiny } from './common';
import { artMat, pic } from './art';
export interface Mail {
  /** where the slot is */
  p: THREE.Vector3;
  /** how many bundles are left: 3 is all of it, 0 is an empty box that can be closed */
  left: number;
  /** take some letters away: the heap at its foot first, then what sticks out of the slot */
  take(n?: number): void;
  /** put it all back, or empty it */
  set(n: number): void;
}
const KINDS = ['letterA', 'letterB', 'letterC', 'letterD'];
/** olive green, 1951, the kind with a round lid. `full` 0..3: how much is in it. Stands on y, its front towards yaw */
export function mailbox(w: World, b: Builder, x: number, y: number, z: number, yaw: number, full: number, col = '#4e6040'): Mail {
  const W = 0.52,
    D = 0.46,
    Y0 = 0.3,
    Y1 = 1.02;
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('metal', { rough: 0.62, env: 1.1, key: 'oldpaint' }), col);
  b.box(0, Y0, 0, W, Y1 - Y0, D, { r: 0.015 });
  b.surf(1, 12, (u, v) => [(u - 0.5) * W, Y1 + Math.sin(v * PI) * D * 0.5, -Math.cos(v * PI) * D * 0.5], { flip: true });
  // the round ends
  for (const s of [1, -1]) {
    b.push()
      .t((s * W) / 2, 0, 0)
      .ry((s * PI) / 2);
    b.prism(Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * PI) * D * 0.5, Y1 + Math.sin((i / 12) * PI) * D * 0.5]) as any, -0.012, 0.006);
    b.pop();
  }
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * (W / 2 - 0.04), 0, sz * (D / 2 - 0.04), 0.055, Y0 + 0.02, 0.055);
  b.box(0, 0, 0, W + 0.06, 0.05, D + 0.06);
  b.box(0, Y0 - 0.02, 0, W + 0.03, 0.04, D + 0.03);
  // the flap: open, because it does not close any more
  b.use(matt(), '#1a1c14');
  b.box(0, Y1 + 0.03, D * 0.5 - 0.035, W * 0.78, 0.13, 0.05);
  b.use(mat('metal', { rough: 0.62, env: 1.1, key: 'oldpaint' }), col);
  b.push()
    .t(0, Y1 + 0.025, D * 0.5 - 0.004)
    .rx(full >= 2 ? 1.1 : 0.12);
  b.box(0, 0, 0, W * 0.8, 0.16, 0.014);
  b.use(shiny(), '#c8c4ac');
  b.box(0, 0.11, 0.016, 0.16, 0.022, 0.03, { r: 0.008 });
  b.pop();
  pic(b, 'mail', 0, 0.83, D / 2 + 0.004, 0.4, 0.15);
  pic(b, 'times', 0, 0.56, D / 2 + 0.004, 0.24, 0.3);
  b.solid(0, 0, 0, W, 1.25, D, { nocam: true });
  const p = b.world(0, Y1 + 0.12, D / 2 + 0.06),
    at = b.M.clone();
  b.pop();
  const g = new THREE.Group();
  g.applyMatrix4(at);
  w.scene.add(g);
  const r = rng(35),
    lot = (f: (q: Builder) => void) => {
      const q = new Builder();
      f(q);
      const m = q.build(g);
      m.traverse((o: any) => (o.castShadow = o.receiveShadow = true));
      return m;
    },
    letter = (q: Builder, i: number, W = 0.23) => {
      q.use(artMat(), ['#ffffff', '#f4ead8', '#e8e0d4', '#fff4e0'][i % 4]);
      pic(q, KINDS[i % 4], 0, 0, 0.0025, W, W * 0.62, { tint: ['#ffffff', '#f4ead8', '#e8e0d4', '#fff4e0'][i % 4] });
      q.push().ry(PI);
      q.use(matt(), '#dccfae');
      q.pic(0, 0, 0.0025, W, W * 0.62, 0, 0, 1, 1);
      q.pop();
    };
  const slot = [
      // a fan of them in the slot, and some lying across the flap
      lot((q) => {
        for (let i = 0; i < 16; i++) {
          q.push()
            .t(r.r(-0.15, 0.15), Y1 + 0.08 + r.r(-0.02, 0.05), D * 0.5 + 0.02 + (i % 5) * 0.012)
            .rx(-1.0 + r.r(-0.35, 0.3))
            .rz(r.r(-0.5, 0.5))
            .ry(r.r(-0.3, 0.3));
          letter(q, i);
          q.pop();
        }
      }),
      lot((q) => {
        for (let i = 0; i < 12; i++) {
          q.push()
            .t(r.r(-0.17, 0.17), Y1 + 0.03 + r.r(0, 0.03), D * 0.5 + 0.1 + r.r(-0.02, 0.05))
            .rx(-0.55 + r.r(-0.4, 0.2))
            .rz(r.r(-0.9, 0.9));
          letter(q, i + 1);
          q.pop();
        }
      }),
    ],
    heap = lot((q) => {
      // two bundles somebody has tied with red wool, squared up against the leg, and the ones that slid
      for (const [bx, bz, n, a] of [
        [0.36, 0.3, 22, 0.3],
        [0.08, 0.42, 15, -0.25],
      ]) {
        q.push().t(bx, 0, bz).ry(a);
        for (let i = 0; i < n; i++) {
          q.push()
            .t(r.r(-0.008, 0.008), 0.006 + i * 0.0085, r.r(-0.008, 0.008))
            .ry(r.r(-0.05, 0.05))
            .rx(-PI / 2);
          q.use(matt(), i % 3 ? '#e4d8ba' : '#d4c6a4');
          q.box(0, -0.071, -0.004, 0.23, 0.142, 0.007);
          if (i === n - 1) pic(q, KINDS[n % 4], 0, 0, 0.0036, 0.23, 0.142);
          q.pop();
        }
        q.use(matt(), '#a8322a');
        const h = 0.006 + n * 0.0085;
        q.box(0, 0, 0, 0.012, h + 0.004, 0.15);
        q.box(0, 0, 0, 0.238, h + 0.004, 0.01);
        q.sphere(0.02, h + 0.01, 0.008, 0.022, 0.008, 0.012, 6, 4);
        q.sphere(-0.02, h + 0.01, -0.006, 0.022, 0.008, 0.012, 6, 4);
        q.pop();
      }
      for (let i = 0; i < 11; i++) {
        const a = r.r(-1.1, 1.1),
          d = r.r(0.34, 0.8);
        q.push()
          .t(Math.sin(a) * d, 0.006 + i * 0.0016, Math.cos(a) * d)
          .ry(r() * 6)
          .rx(-PI / 2);
        letter(q, i + 2);
        q.pop();
      }
    }),
    M: Mail = {
      p,
      left: full,
      take(n = 1) {
        M.set(M.left - n);
      },
      set(n) {
        M.left = Math.max(0, Math.min(3, n));
        heap.visible = M.left > 2;
        slot[1].visible = M.left > 1;
        slot[0].visible = M.left > 0;
      },
    };
  M.set(full);
  return M;
}

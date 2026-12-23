// The wall of the garage on the hill side: what there is to do today, belts for everything with an engine, and a place to wash. The note by the mirror is
// two years old. He still does what it says.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { type LoftV, X } from './plan';
import { M } from './mats';
import { stick } from './paper';
/** how far along the wall (z) each of them is */
const JOBS = -3.22,
  BELTS = -2.06,
  TAP = -0.9;
export interface Basin {
  p: THREE.Vector3;
  /** the board with the jobs */
  jobs: THREE.Vector3;
  /** water on or off */
  run(on: boolean): void;
}
export function hillWall(w: World, v: LoftV): Basin {
  const b = w.b,
    r = rng(61);
  /* +z looks into the room, +x goes towards the street */
  const wall = (z: number, f: () => void) => {
    b.push()
      .t(X - 0.012, 0, z)
      .ry(-PI / 2);
    f();
    b.pop();
  };
  // ---------- today
  wall(JOBS, () => {
    b.use(M.wood(), '#7a5a3a');
    for (const s of [1, -1]) {
      b.box(0, 1.66 + s * 0.345 - 0.02, 0, 0.98, 0.04, 0.03, { r: 0.004 });
      b.box(s * 0.47, 1.335, 0, 0.04, 0.65, 0.03, { r: 0.004 });
    }
    b.box(0, 1.285, 0.03, 0.9, 0.014, 0.06, { r: 0.003 });
    stick(b, 'job_' + v, 0, 1.66, 0.006, 0.9);
    b.use(M.paint(), '#efeade');
    for (const [x, l] of [[-0.2, 0.05], [-0.1, 0.03], [0.26, 0.04]]) b.bar(x, 1.304, 0.035, x + l, 1.304, 0.04, 0.0055, 6); // prettier-ignore
    b.use(M.cloth(), '#6a6a5c');
    b.box(0.38, 1.299, 0.03, 0.1, 0.03, 0.045, { r: 0.008 });
  });
  // ---------- belts, on nails, longest first until somebody needed one
  wall(BELTS, () => {
    b.use(M.wood(), '#8a6844');
    b.box(0, 1.98, 0, 1.16, 0.09, 0.02, { r: 0.004 });
    for (let i = 0; i < 9; i++) {
      const x = -0.5 + i * 0.125,
        W = 0.052 + 0.02 * r(),
        H = [0.62, 0.55, 0.57, 0.46, 0.4, 0.5, 0.3, 0.26, 0.34][i];
      b.use(M.chrome(), '#a8a498');
      b.bar(x, 2.025, 0.015, x, 2.03, 0.075, 0.003, 5);
      if (i === 6) continue;
      b.use(M.rubber(), i === 3 ? '#4a2a22' : '#23211f');
      b.tube(
        Array.from({ length: 21 }, (_, j) => {
          const a = (j / 20) * TAU,
            y = 2.034 - (H / 2) * (1 - Math.cos(a));
          /* it hangs from one nail, so it is a drop and not a ring */
          return [x + Math.sin(a) * W * (0.55 + 0.45 * Math.sin(a / 2) ** 2), y, 0.038 + 0.012 * Math.sin(a * 2 + i)];
        }),
        0.0068,
        5,
        false,
      );
    }
  });
  // ---------- the basin
  const run = new Builder();
  wall(TAP, () => {
    const enamel = mat(null, { rough: 0.22, key: 'china' });
    b.use(enamel, '#dcd8cc');
    b.box(0, 0.86, 0, 0.56, 0.26, 0.022, { r: 0.008 });
    b.push().t(0, 0.86, 0.225).s(1.28, 1, 1); // prettier-ignore
    b.lathe(0, 0, 0, [[0.001, -0.17], [0.09, -0.165], [0.16, -0.1], [0.192, -0.01], [0.208, 0], [0.208, 0.012], [0.186, 0.012], [0.15, -0.075], [0.085, -0.125], [0.001, -0.13]], 26); // prettier-ignore
    b.use(M.dark(), '#2a2622');
    b.cyl(0, -0.1295, 0, 0.018, 0.018, 0.002, 12);
    b.pop();
    /* what thirty years of one drip do */
    b.use(mat(null, { rough: 0.6, transparent: true, opacity: 0.55, decal: true, key: 'rustrun' }), '#8a4a22');
    b.quad([-0.012, 0.88, 0.024], [0.02, 0.88, 0.024], [0.012, 1.0, 0.024], [0, 1.0, 0.024]);
    b.use(M.chrome(), '#b0aca0');
    b.tube([[0, 1.03, 0.02], [0, 1.045, 0.08], [0, 1.03, 0.135], [0, 0.995, 0.145]], 0.011, 8); // prettier-ignore
    for (const s of [1, -1]) {
      b.bar(s * 0.12, 1.03, 0.02, s * 0.12, 1.03, 0.062, 0.01, 8);
      for (const a of [0.4, 0.4 + PI / 2]) b.bar(s * 0.12 - Math.cos(a) * 0.03, 1.03 - Math.sin(a) * 0.03, 0.066, s * 0.12 + Math.cos(a) * 0.03, 1.03 + Math.sin(a) * 0.03, 0.066, 0.0055, 6); // prettier-ignore
    }
    b.tube([[0, 0.7, 0.225], [0, 0.56, 0.225], [0, 0.52, 0.17], [0, 0.56, 0.1], [0, 0.56, 0.0]], 0.019, 8); // prettier-ignore
    /* soap with gravel in it */
    b.use(M.steel(), '#c8902c');
    b.cyl(0.225, 1.12, 0.05, 0.045, 0.045, 0.075, 16);
    stick(b, 'soap', 0.225, 1.158, 0.0962, 0.078);
    b.use(M.wood(), '#a07c52');
    b.box(0, 1.105, 0, 0.6, 0.016, 0.11, { r: 0.004 });
    b.use(M.paint(), '#c8b49a');
    b.box(-0.21, 1.121, 0.055, 0.09, 0.024, 0.055, { r: 0.011 });
    /* a mirror that has seen enough of everybody */
    b.use(M.wood(), '#5a4632');
    b.box(0, 1.3, -0.014, 0.42, 0.52, 0.048, { r: 0.005 });
    b.use(mat(null, { rough: 0.12, metal: 1, env: 0.9, key: 'mirror' }), '#8e9896');
    b.box(0, 1.33, 0.012, 0.36, 0.46, 0.0095);
    b.push().t(0.115, 1.4, 0.0225).rz(-0.06); // prettier-ignore
    stick(b, 'hands', 0, 0, 0, 0.135);
    b.pop();
    /* a towel on a roller: it goes round until it has been everywhere */
    b.use(M.wood(), '#b08a5a');
    for (const s of [1, -1]) b.box(0.56 + s * 0.17, 1.5, 0, 0.022, 0.09, 0.09, { r: 0.004 });
    b.bar(0.4, 1.545, 0.055, 0.72, 1.545, 0.055, 0.018, 10);
    b.use(M.drape(), '#c4beb0');
    b.surf(10, 14, (u, k) => {
      const a = k * TAU,
        y = 1.255 + 0.305 * Math.cos(a);
      return [0.56 + (0.5 - u) * 0.27 + 0.004 * Math.sin(k * 9), y, 0.055 + 0.022 * Math.sin(a) + 0.006 * Math.sin(u * 17 + k * 5) * (1.56 - y)];
    }, { us: 0.7, vs: 1.6 }); // prettier-ignore
    /* and what the pipe does not manage */
    b.use(M.steel(), '#8a9290');
    b.lathe(0.02, 0, 0.23, [[0.001, 0.004], [0.1, 0.004], [0.13, 0.25], [0.137, 0.255], [0.137, 0.262], [0.126, 0.258], [0.098, 0.012], [0.001, 0.012]], 18); // prettier-ignore
    b.bar(-0.115, 0.252, 0.23, 0.02, 0.2, 0.37, 0.0028, 5);
    b.bar(0.155, 0.252, 0.23, 0.02, 0.2, 0.37, 0.0028, 5);
  });
  w.phys.box(X - 0.24, TAP, 0.46, 0.56, 0, 0.95, 0, { nocam: true });
  run.use(M.glass(), '#e8f4f4');
  run.cyl(X - 0.157, 0.735, TAP, 0.0045, 0.0062, 0.262, 8);
  const g = run.build(w.scene);
  g.visible = false;
  return { p: V(X - 0.22, 0.98, TAP), jobs: V(X - 0.05, 1.66, JOBS), run: (on) => void (g.visible = on) };
}

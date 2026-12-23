// Herring, the barber's cat. He sleeps wherever the sun is, and is let in everywhere
import * as THREE from 'three';
import type { World } from '../../../core/world';
import type { Shop } from '../shell';
import type { Loop } from '../../../core/audio';
import { mat } from '../../../gfx/materials';
import { clamp, damp, PI, TAU } from '../../../core/util';
import { flag, setFlag } from '../../../play/state';
import { alive, bed, Builder, M, part } from './parts';
export interface Cat {
  /** where to put a hand */
  p: THREE.Vector3;
  o: THREE.Object3D;
  show(on: boolean): void;
  /** he allows one. Returns false when he has had enough */
  stroke(): boolean;
}
const FUR = ['#8a8c8e', '#54565c', '#e8e6e0'];
/** curled up on `y`, head toward local +x, facing +z. About 38 cm of him */
export function herring(w: World, S: Shop, x: number, y: number, z: number, yaw = 0): Cat {
  const o = part(S, x, y, z, yaw),
    fur = mat(null, { rough: 0.95, key: 'acat' }),
    done = (b: Builder) => {
      const g = b.build() as THREE.Object3D;
      g.traverse((m: any) => ((m.matrixAutoUpdate = true), (m.castShadow = false)));
      return g;
    },
    /* a herring's back, a herring's belly */
    stripe = (u: number, v: number) => 1 - 0.34 * clamp((v - 0.36) * 5) * Math.pow(0.5 + 0.5 * Math.sin(u * TAU * 7 + Math.sin(v * 7) * 0.6), 2);
  const b = new Builder();
  b.use(fur, FUR[0]);
  /* the loaf */
  b.surf(
    42,
    12,
    (u, v) => {
      const a = v * PI - PI / 2,
        k = u * TAU,
        up = Math.max(0, Math.sin(a) * 0.5 + 0.5),
        out = Math.pow(Math.max(0, Math.cos(a)), 0.82),
        x = -Math.cos(k) * out * 0.172;
      /* the back is highest over the hips and falls toward the shoulders */
      return [
        x,
        0.003 + (0.142 - 0.17 * (x + 0.05) - 1.1 * (x + 0.05) * (x + 0.05)) * Math.pow(up, 0.92),
        Math.sin(k) * out * (0.106 - 0.05 * x) + 0.01,
      ];
    },
    { closed: true, shade: (u, v) => stripe(u, v) * (0.78 + 0.22 * v) },
  );
  /* the tail, round the front, because it is his */
  b.col(FUR[1]);
  b.tube(
    [
      [-0.15, 0.035, -0.04],
      [-0.2, 0.024, 0.02],
      [-0.17, 0.02, 0.09],
      [-0.08, 0.02, 0.122],
      [0.02, 0.02, 0.128],
      [0.07, 0.022, 0.12],
    ],
    (t) => 0.021 - 0.007 * t,
    8,
  );
  /* paws under the chin */
  b.col(FUR[2]);
  b.sphere(0.13, 0.018, 0.075, 0.04, 0.018, 0.022, 10, 6);
  b.sphere(0.165, 0.018, 0.04, 0.036, 0.018, 0.022, 10, 6);
  const body = done(b);
  o.add(body);
  const h = new Builder();
  h.use(fur, FUR[0]);
  h.sphere(0, 0, 0, 0.06, 0.052, 0.055, 16, 12);
  h.col(FUR[2]);
  h.sphere(0.012, -0.018, 0.036, 0.03, 0.022, 0.026, 12, 8);
  h.col(FUR[0]);
  for (const s of [1, -1]) {
    /* ears, eyes shut, whiskers */
    h.push()
      .t(s * 0.034, 0.036, -0.004)
      .rz(-s * 0.3);
    h.lathe(
      0,
      0,
      0,
      [
        [0.022, 0],
        [0.017, 0.018],
        [0.002, 0.042],
      ],
      7,
    );
    h.pop();
    h.col('#26262a');
    h.tube(
      [
        [s * 0.014, 0.008, 0.052],
        [s * 0.024, 0.002, 0.0505],
        [s * 0.035, 0.007, 0.044],
      ],
      0.0018,
      4,
    );
    h.col('#e8e6e0');
    for (const k of [-1, 0, 1]) h.bar(s * 0.02 + 0.01, -0.018, 0.052, s * 0.075 + 0.01, -0.018 + k * 0.012, 0.048, 0.0005, 3);
    h.col(FUR[0]);
  }
  h.col('#c88a84');
  h.sphere(0.012, -0.008, 0.061, 0.006, 0.0045, 0.004, 8, 5);
  const head = done(h);
  head.position.set(0.155, 0.088, 0.045);
  head.rotation.set(0.22, 0.5, -0.12);
  o.add(head);
  let on = true,
    up = 0,
    k = 0,
    had = 0,
    purr: Loop | null = null;
  const p = S.at(x, y + 0.14, z);
  alive(w, S, (dt, t) => {
    if (!on) return;
    const br = Math.sin(t * 1.9);
    body.scale.set(1 + 0.006 * br, 1 + 0.028 * br, 1 + 0.012 * br);
    up = Math.max(0, up - dt);
    k = damp(k, up > 0 ? 1 : 0, 4, dt);
    head.position.y = 0.088 + 0.0025 * br + 0.03 * k;
    head.rotation.x = 0.22 - 0.34 * k + 0.03 * Math.sin(t * 8) * k;
    head.rotation.z = -0.12 + 0.3 * k;
    /* one ear hears you */
    head.rotation.y = 0.5 + (Math.sin(t * 0.37) > 0.985 ? 0.05 * Math.sin(t * 40) : 0);
    purr?.vol(0.5 * clamp(up / 1.2), 0.2);
    if (purr && up <= 0) {
      purr.stop(0.4);
      purr = null;
    }
  });
  w.disposables.push({ dispose: () => purr?.stop(0.1) });
  const cat: Cat = {
    p,
    o,
    show(v) {
      on = v;
      o.visible = v;
      had = 0;
    },
    stroke() {
      if (had++) return false;
      /* he remembers, all over town (play/folk/pets.ts) */
      setFlag('herring', (flag('herring') || 0) + 1);
      up = 7;
      purr = bed(
        'purr',
        1.6,
        (L, R, sr) => {
          let a = 0,
            q = 0;
          for (let i = 0; i < L.length; i++) {
            /* in, and out a little lower */
            const t = i / sr,
              out = t > 0.82,
              f = out ? 23.75 : 26.25,
              e = Math.pow(Math.sin(PI * clamp(out ? (t - 0.82) / 0.78 : t / 0.82)), 0.5);
            a += (Math.random() * 2 - 1 - a) * 0.06;
            q += (a - q) * 0.4;
            const v = Math.pow(0.5 + 0.5 * Math.sin(t * f * TAU), 3) * q * e * (out ? 1.7 : 2.2);
            L[i] = v;
            R[i] = v;
          }
        },
        { p, v: 0, ref: 1.1 },
      );
      return true;
    },
  };
  /* the town has a cat of its own on other days, and looks here first, so that he is not in two places */
  (S as { cat?: Cat }).cat = cat;
  return cat;
}

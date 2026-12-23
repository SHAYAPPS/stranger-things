// What lies in the kitchen sink on the morning after: a girl's coat from 1951, oatmeal tweed with a wine-red collar and wooden buttons, wet through. It drips.
// The name tape in its collar is the first thing anybody learns about her. `w.obj.at.coat` is where to look, the mark is `coat`.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { lerp, PI, V } from '../../core/util';
import { mat } from '../../gfx/materials';
import { ball, ch, clear, dial, linen, small, wood } from '../../kit/base';
import type { Ctx } from './plan';
/** x and z: the middle of the basin. The counter is 0.9 high, its front edge 0.295 in front of that */
export function wetCoat({ w, S }: Ctx, x: number, z: number) {
  const b = w.b,
    at = w.obj.at as Record<string, THREE.Vector3>,
    /* what the coat in actors/cast.ts looks like when it is wet */
    tweed = '#8a7657',
    wine = '#5c2029',
    wooden = '#4a2e1a';
  /* a heap: cloth lies in round folds with sharp valleys between them */
  const fold = (u: number, v: number) => [
      Math.abs(Math.sin(PI * (1.7 * u + 1.2 * v + 0.2 * Math.sin(3 * v + 1)))),
      Math.abs(Math.sin(PI * (-1.1 * u + 2.1 * v + 0.28 * Math.sin(4 * u)))),
    ],
    heap = (u: number, v: number) => {
      const p = u * 2 - 1,
        q = v * 2 - 1,
        e = Math.sqrt(Math.max(0, (1 - p ** 4) * (1 - q ** 4))),
        [f, g] = fold(u, v);
      return [x + p * 0.272, 0.79 + e * (0.13 + 0.03 * (1 - v) + 0.045 * f + 0.026 * g), z + q * 0.166];
    },
    /** down over the edge of the counter; s from 0 (in the heap) to 1 (the hem) */
    path = [
      [0.915, 0.02],
      [0.955, 0.09],
      [0.935, 0.2],
      [0.915, 0.285],
      [0.868, 0.321],
      [0.76, 0.326],
      [0.62, 0.324],
    ],
    over = (s: number) => {
      const k = s * (path.length - 1),
        i = Math.min(path.length - 2, Math.floor(k)),
        t = k - i,
        P = (j: number) => path[Math.max(0, Math.min(path.length - 1, j))],
        cr = (n: number) => {
          const [a, c, d, e] = [P(i - 1)[n], P(i)[n], P(i + 1)[n], P(i + 2)[n]];
          return 0.5 * (2 * c + (d - a) * t + (2 * a - 5 * c + 4 * d - e) * t * t + (3 * c - a - 3 * d + e) * t * t * t);
        };
      return [cr(0), cr(1)];
    };
  small(b, () => {
    b.use(linen(), tweed);
    b.surf(22, 16, heap, {
      flip: true,
      us: 1.2,
      vs: 0.8,
      shade: (u, v) => {
        const [f, g] = fold(u, v);
        return 0.55 + 0.42 * f + 0.2 * g;
      },
    });
    /* the front of it, with the buttons, hangs out over the cupboard */
    const front = (u: number, v: number, up = 0) => {
      const [y, d] = over(v),
        f = Math.abs(Math.sin(PI * (2.4 * u + 0.35 + 0.25 * v)));
      return [
        x - 0.1 + (u - 0.5) * lerp(0.26, 0.33, v) - 0.03 * v,
        y + (0.02 * f + up) * (1 - v * 0.9),
        z + d + (0.026 * f + up) * v + 0.004 + 0.02 * v * Math.sin(u * 5),
      ];
    };
    b.surf(16, 14, (u, v) => front(u, v), {
      flip: true,
      us: 0.7,
      vs: 0.8,
      shade: (u, v) => 0.62 + 0.5 * Math.abs(Math.sin(PI * (2.4 * u + 0.35 + 0.25 * v))),
    });
    b.col(wine);
    b.surf(2, 14, (u, v) => front(0.93 + 0.075 * u, v, 0.004), { flip: true, us: 0.1, vs: 0.8 });
    for (const v of [0.57, 0.73, 0.89]) {
      const [p, q, r] = front(0.76, v, 0.004);
      b.use(wood(), wooden);
      dial(b, p, q, r, 0.0175, 0.007, 12);
      b.use(ch(), '#d9c49c');
      for (const e of [1, -1]) dial(b, p + e * 0.004, q, r + 0.007, 0.0017, 0.0008, 5);
    }
    /* and one sleeve, a hand shorter than June's */
    b.use(linen(), tweed);
    const arm = [
      [x + 0.1, 0.915, z - 0.02],
      [x + 0.15, 0.965, z + 0.09],
      [x + 0.175, 0.955, z + 0.2],
      [x + 0.19, 0.925, z + 0.29],
      [x + 0.197, 0.86, z + 0.345],
      [x + 0.2, 0.76, z + 0.352],
      [x + 0.196, 0.66, z + 0.348],
      [x + 0.19, 0.575, z + 0.346],
    ];
    b.tube(arm, (t) => 0.041 + 0.006 * Math.abs(Math.sin(t * 17)) - 0.004 * t, 9, false);
    b.col('#9a8564');
    b.tube(
      [
        [x + 0.191, 0.612, z + 0.347],
        [x + 0.19, 0.566, z + 0.346],
      ],
      0.047,
      10,
    );
    b.use(wood(), wooden);
    ball(b, x + 0.212, 0.59, z + 0.39, 0.0095, 8);
    /* the collar lies open on top, and in it is a name tape. Somebody's mother sewed that on */
    const lie = (u: number, v: number, up: number) => {
      const q = heap(0.56 + (u - 0.5) * 0.44, 0.36 + (v - 0.5) * 0.46);
      return [q[0], lerp(q[1], 0.985, 0.72) + up + 0.012 * Math.sin(PI * u) * Math.sin(PI * v), q[2]];
    };
    b.use(linen(), '#6a5a4c');
    b.surf(8, 6, (u, v) => lie(u, v, 0.006), { flip: true, us: 0.3, vs: 0.2 });
    b.col(wine);
    b.surf(
      18,
      3,
      (u, v) => {
        const a = -0.5 + u * 4.14,
          k = lerp(0.94, 1.36, v) + 0.1 * Math.abs(u * 2 - 1) ** 6 * v;
        return lie(0.5 + 0.56 * k * Math.cos(a), 0.5 - 0.62 * k * Math.sin(a), 0.01 + 0.016 * Math.sin(PI * v) - 0.012 * v);
      },
      { us: 0.8, vs: 0.1, shade: (_u, v) => 0.75 + 0.4 * Math.sin(PI * v) },
    );
    const [u0, v0, u1, v1] = S.uv('nametape'),
      N = 5,
      q = (i: number, j: number) => lie(0.17 + (0.66 * i) / N, 0.88 - (0.56 * j) / 3, 0.0085);
    b.use(S.m, '#ffffff');
    for (let i = 0; i < N; i++)
      for (let j = 0; j < 3; j++) {
        const [a, c, d, e] = [lerp(u0, u1, i / N), lerp(u0, u1, (i + 1) / N), lerp(v0, v1, j / 3), lerp(v0, v1, (j + 1) / 3)];
        b.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), [a, d, c, d, c, e, a, e]);
      }
    at.coat = V(...(lie(0.5, 0.6, 0.0085) as [number, number, number]));
    b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.35, env: 1.6, key: 'puddle' }), '#8aa0a8');
    b.cyl(x + 0.17, 0.002, z + 0.41, 0.2, 0.19, 0.002, 18);
  });
  /* one drop every two seconds, from the cuff to the floor */
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 5), clear()),
    p = V(x + 0.19, 0, z + 0.35);
  w.scene.add(m);
  let t = 0;
  w.ups.push((dt) => {
    const was = t;
    t = (t + dt) % 2.1;
    const f = 0.55 - 4.9 * t * t;
    m.position.set(p.x, Math.max(0.004, f), p.z);
    m.scale.y = 1 + Math.min(1.6, t * 5);
    m.visible = f > 0;
    if (f <= 0 && 0.55 - 4.9 * was * was > 0 && E.player.pos.distanceTo(p) < 5) A.sfx('drip', { p, v: 0.22 });
  });
}

// A hurricane lantern: kerosene, a chimney of glass, a wire to carry it by. The flame moves, and it has moths.
import * as THREE from 'three';
import { mat, glow } from '../../gfx/materials';
import type { Builder } from '../../gfx/builder';
import { halo } from '../../gfx/fx';
import type { LightDef, World } from '../../core/world';
import { glowsOf } from '../../kit/glows';
import { brass, iron, shiny } from './common';
type P = [x: number, y: number, z: number, yaw?: number];
/** only the thing itself, standing on y = 0, 0.37 high */
export function lanternBody(b: Builder, col = '#33443c') {
  b.use(shiny(), col);
  // the tank, the tubes that bring it cold air, the cap
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.068, 0],
      [0.074, 0.012],
      [0.072, 0.044],
      [0.052, 0.058],
      [0.026, 0.066],
      [0.024, 0.078],
    ],
    18,
  );
  b.lathe(
    0,
    0.228,
    0,
    [
      [0.034, 0],
      [0.043, 0.006],
      [0.043, 0.02],
      [0.024, 0.034],
      [0.026, 0.056],
      [0.018, 0.066],
      [0.001, 0.068],
    ],
    14,
  );
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.058, 0.046, 0],
        [s * 0.076, 0.078, 0],
        [s * 0.08, 0.15, 0],
        [s * 0.074, 0.236, 0],
        [s * 0.04, 0.268, 0],
        [s * 0.018, 0.27, 0],
      ],
      0.0072,
      7,
      false,
    );
  b.use(brass(), '#c8a45a');
  b.lathe(
    0,
    0.074,
    0,
    [
      [0.03, 0],
      [0.034, 0.012],
      [0.02, 0.022],
      [0.012, 0.024],
    ],
    12,
  );
  b.cyl(0.05, 0.05, 0.03, 0.011, 0.011, 0.012, 8);
  b.use(iron(), '#77776e');
  // the wires that keep the glass where it is
  for (const s of [1, -1])
    b.tube(
      [
        [0, 0.092, s * 0.034],
        [0, 0.13, s * 0.055],
        [0, 0.17, s * 0.055],
        [0, 0.226, s * 0.036],
      ],
      0.0016,
      4,
      false,
    );
  b.tube(
    [
      [-0.08, 0.15, 0],
      [0, 0.15, 0.058],
      [0.08, 0.15, 0],
      [0, 0.15, -0.058],
      [-0.08, 0.15, 0],
    ],
    0.0016,
    4,
    false,
  );
  // and the one you carry it by, fallen to one side
  b.tube(
    [
      [-0.079, 0.2, 0],
      [-0.082, 0.26, 0.018],
      [-0.052, 0.335, 0.04],
      [0, 0.362, 0.048],
      [0.052, 0.335, 0.04],
      [0.082, 0.26, 0.018],
      [0.079, 0.2, 0],
    ],
    0.0026,
    5,
    false,
  );
  b.use(mat(null, { rough: 0.05, metal: 0, transparent: true, opacity: 0.2, env: 1.7, side: THREE.DoubleSide, key: 'oldclear' }), '#f4ead2');
  b.lathe(
    0,
    0.094,
    0,
    [
      [0.03, 0],
      [0.05, 0.04],
      [0.05, 0.072],
      [0.035, 0.134],
    ],
    16,
  );
}
/** stand one somewhere, or hang it (`hang`: p is the hook). What comes back is its light: `on`, `i`, and `p`, where the flame is */
export function hurricane(
  w: World,
  p: P,
  o: { on?: boolean; tag?: string; i?: number; r?: number; col?: string; hang?: boolean; pri?: number; moths?: boolean } = {},
): LightDef {
  const b = w.b;
  b.push()
    .t(p[0], p[1] - (o.hang ? 0.364 : 0), p[2])
    .ry(p[3] || 0);
  lanternBody(b, o.col);
  const f0 = b.world(0, 0.122, 0),
    l0 = b.world(0, 0.2, 0);
  b.pop();
  const f = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 7), glow('#ffc46c', 7)),
    h = halo('#ffb258', 0.62, 0.55);
  f.position.copy(f0);
  h.position.copy(f0);
  w.scene.add(f, h);
  const l = w.light(0, 0, 0, '#ffb062', o.i ?? 7, o.r ?? 6, { mesh: f, halo: h, tag: o.tag, fl: 'fire', pri: o.pri, moths: o.moths });
  l.p.copy(l0);
  l.on = o.on !== false;
  // a real one has moths, always
  if (o.moths) glowsOf(w).bulbs.set(l, f0.clone().add(new THREE.Vector3(0, 0.05, 0)));
  w.ups.push((_, t) => {
    f.visible = h.visible = l.v > 0.012;
    if (!f.visible) return;
    const k = 1 + 0.16 * Math.sin(t * 9 + l.ph) + 0.1 * Math.sin(t * 23);
    f.scale.set(0.0085, 0.022 * k, 0.0085);
    f.position.set(f0.x + 0.0016 * Math.sin(t * 13 + l.ph), f0.y + 0.012 * k, f0.z);
  });
  return l;
}

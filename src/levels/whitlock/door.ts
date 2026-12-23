// A door with a real pane in it: you see who is behind it, and the sun comes through.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { PI } from '../../core/util';
import type { World } from '../../core/world';
export function glassDoor(
  w: World,
  x: number,
  z: number,
  yaw: number,
  o: { w?: number; h?: number; col?: string; dark?: string; dir?: number; cross?: boolean; low?: number; y?: number } = {},
) {
  const W = o.w ?? 0.84,
    T = o.h ?? 2.03,
    L = o.low ?? 1.0,
    c = o.col || '#3a6e6c',
    d = new N.Door(w, x, o.y ?? 0, z, yaw, { w: W, h: T, glass: true, dir: o.dir ?? 1 }),
    b = new Builder();
  b.use(mat(null, { rough: 0.55, key: 'ipaint' }), c);
  b.box(W / 2, 0, 0, W, L, 0.04);
  b.box(W / 2, T - 0.17, 0, W, 0.17, 0.04);
  for (const s of [0.06, W - 0.06]) b.box(s, L, 0, 0.12, T - 0.17 - L, 0.04);
  if (o.cross !== false) {
    b.box(W / 2, L + (T - 0.17 - L) / 2 - 0.011, 0, W - 0.24, 0.022, 0.03);
    b.box(W / 2, L, 0, 0.022, T - 0.17 - L, 0.03);
  }
  b.col(o.dark || new THREE.Color(c).multiplyScalar(0.72));
  for (const s of [1, -1]) for (const u of [0.29, 0.71]) b.box(u * W, 0.16, s * 0.02, W * 0.32, L - 0.32, 0.008);
  b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' }), '#9ab4c0');
  for (const s of [1, -1]) {
    b.push()
      .t(W / 2, L + (T - 0.17 - L) / 2, 0)
      .ry(s > 0 ? 0 : PI);
    b.pic(0, 0, 0.004, W - 0.22, T - 0.16 - L);
    b.pop();
  }
  b.use(mat(null, { rough: 0.2, metal: 0.95 }), '#c9a85a');
  for (const s of [1, -1]) b.sphere(W * 0.92, 0.96, s * 0.055, 0.028, 0.028, 0.028, 10, 7);
  d.h.clear();
  const g = b.build();
  g.traverse((q: any) => {
    if (q.isMesh) q.matrixAutoUpdate = true;
  });
  d.h.add(g);
  return d;
}
/** Window glass lets light through. Call it after `w.build()`: nothing transparent throws a shadow, and with `clear` the panes stop mirroring the lamps */
export function letLightIn(w: World, clear = true) {
  const glass = mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' }),
    m = new THREE.MeshBasicMaterial({ color: '#8fa8b4', transparent: true, opacity: 0.07, depthWrite: false });
  w.scene.traverse((q: any) => {
    if (!q.isMesh) return;
    if (q.material?.transparent) q.castShadow = false;
    if (clear && q.material === glass) q.material = m;
  });
  w.disposables.push(m);
}

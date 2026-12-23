// The street lamps: ten along Main Street in one even row, fourteen on Shoreline Road, three on Third Street, every one of them with moths. And the one
// without, which stands where `play/finds/lamp.ts` says and nowhere else.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import * as X from '../../kit/ext';
import { part } from '../../kit/street';
import { lampFor } from '../../play/finds/lamp';
import { KERB, LAMPS, type Town } from './plan';
import type { LightDef } from '../../core/world';
import { PI, TAU, V } from '../../core/util';
/** the lamp nobody put up. `w.obj.extraLamp`, or nothing on the days when there is none */
export interface Extra {
  light: LightDef;
  /** its foot, and its bulb */
  p: THREE.Vector3;
  top: THREE.Vector3;
  yaw: number;
  /** the honest lamp next to it: it does what that one does, a moment later. `follow = false` stops that */
  by: LightDef;
  follow: boolean;
  /** on the last morning it is bent and dark, and a moth is asleep on the glass */
  moth?: THREE.Group;
}
export function lamps(T: Town) {
  const { w, b, G, L, v, day, on, sun, fin } = T,
    out: LightDef[] = [],
    main: LightDef[] = [];
  w.obj.lamps = out;
  w.obj.main = main;
  let n = 1;
  for (let x = 126; x > -116; x -= 22)
    if (Math.abs(x + 66) > 5 && Math.abs(x - 84) > 5) {
      const l = X.streetLamp(w, x, 36, 0, { on, tag: 'street', y: 0 });
      out.push(l);
      L.add('shore.' + n++, 'shore', [l]);
      G.dome(l, V(x, 6, 36), 26, '#ff9a48', 0.13);
    }
  LAMPS.forEach((x, i) => {
    const l = X.streetLamp(w, x, KERB[-1], PI, { on, tag: 'street', y: 0.14 });
    main.push(l);
    L.add('lamp.' + (i + 1), 'main', [l]);
    G.dome(l, V(x, 7, KERB[-1]), 34, '#ff9a48', 0.2);
  });
  n = 1;
  for (const [x, z, y] of [
    [-70.4, 12, PI / 2],
    [-61.6, -30, -PI / 2],
    [-70.4, -46, PI / 2],
  ]) {
    const l = X.streetLamp(w, x, z, y, { on, tag: 'street' });
    out.push(l);
    L.add('third.' + n++, 'third', [l]);
  }
  /* the one nobody put up: none on some nights, none after the last one */
  w.obj.extraLamp = null;
  if (day === 'week') {
    /* The county's first lamp since 1979: where the old road goes into the lake, so that people see the water. Seen from here it is one point of light with a moth */
    const p = V(196, 3.6, 121),
      l = w.light(0, 0, 0, '#ffc98a', 30, 12, { tag: 'street', noPool: true });
    l.p.copy(p);
    l.on = on || T.fest;
    b.use(mat(null, { rough: 0.8, key: 'wpaint' }), '#20262a').cyl(p.x, -1.2, p.z, 0.09, 0.06, 4.8, 6, { cap: false });
    G.honest(l, p, { size: 2.6, c: '#ffb868', o: 0.9 });
    L.add('road9', 'place', [l], p);
    return;
  }
  const s = lampFor(v, day);
  if (!s) return;
  const [x, z, yaw] = s.at,
    all = [...out, ...main].sort((a, c) => Math.hypot(a.p.x - x, a.p.z - z) - Math.hypot(c.p.x - x, c.p.z - z)),
    by = all[0],
    e: Extra = fin ? bent(T, x, s.y, z, yaw, by) : { ...lamp(T, x, s.y, z, yaw), by, follow: !sun };
  w.obj.extraLamp = e;
  /* under its light, which is often on the road and not on the sidewalk */
  const [mx, mz] = [x + Math.sin(yaw) * 1.6, z + Math.cos(yaw) * 1.6];
  w.mark('extralamp', mx, mz, yaw + PI, w.phys.ground(mx, mz, s.y + 0.2));
  let t = 0;
  w.ups.push((dt) => {
    if (!e.follow || e.light.on === by.on) return void (t = 0);
    if ((t += dt) > 0.9) e.light.on = by.on;
  });
  T.keep.push([x - 2, z - 2, x + 2, z + 2]);
}
/** it looks like all the others. By day it is only a lamp that was not there yesterday */
function lamp(T: Town, x: number, y: number, z: number, yaw: number) {
  const light = X.streetLamp(T.w, x, z, yaw, { on: T.on, tag: 'extra', y, moths: false });
  return { light, p: V(x, y, z), top: light.p.clone(), yaw };
}
function bent(T: Town, x: number, y: number, z: number, yaw: number, by: LightDef): Extra {
  const { w, b } = T;
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('metal', { rough: 0.7 }), '#2b3532');
  b.cyl(0, 0, 0, 0.1, 0.075, 0.5, 8);
  b.cyl(0, 0.48, 0, 0.085, 0.085, 0.05, 8);
  b.tube([[0, 0.5, 0], [0, 1.5, -0.03], [0, 2.1, -0.02], [0, 2.42, 0.1], [0, 2.47, 0.32], [0, 2.3, 0.66], [0, 2.02, 0.94], [0, 1.86, 1.02]], 0.047, 8, false); // prettier-ignore
  b.solid(0, 0, 0, 0.24, 2.4, 0.24, { nocam: true });
  /* the shade hangs with its open side to the road, low enough to look into */
  b.push().t(0, 1.7, 1.03).rx(-0.75);
  const shade = [
    [0.235, -0.02],
    [0.225, 0],
    [0.15, 0.075],
    [0.075, 0.125],
    [0.05, 0.17],
    [0.001, 0.18],
  ];
  b.col('#2c3b38').lathe(0, 0, 0, shade, 14);
  b.use(mat(null, { rough: 0.62, key: 'wpaint' }), '#8d9088');
  b.surf(
    14,
    3,
    (u, k) => {
      const q = shade[Math.round(k * 3)];
      return [Math.sin(u * TAU) * q[0] * 0.97, q[1] - 0.002, Math.cos(u * TAU) * q[0] * 0.97];
    },
    { closed: true, flip: true },
  );
  b.use(mat(null, { rough: 0.14, metal: 0.1, env: 1.6, key: 'deadbulb' }), '#a9aca4').sphere(0, -0.045, 0, 0.075, 0.09, 0.075, 12, 8);
  const c = b.world(0, -0.045, 0),
    at = b.world(0.014, -0.1, 0.062);
  b.pop();
  b.pop();
  /* asleep, wings folded like a tent */
  const moth = part(w, at.x, at.y, at.z, yaw, (q) => {
    q.push().rx(-0.55).rz(0.4);
    q.use(mat(null, { rough: 0.9, side: THREE.DoubleSide, key: 'sleeper' }), '#6e6250').sphere(0, 0, 0.006, 0.0065, 0.017, 0.0065, 6, 5);
    for (const k of [1, -1]) {
      q.col('#d6cbb0').quad([0, 0.013, 0.013], [k * 0.021, -0.014, 0.005], [k * 0.014, -0.026, 0.006], [0, -0.012, 0.014]);
      q.col('#a8977a').quad([0, -0.008, 0.0145], [k * 0.013, -0.012, 0.0075], [k * 0.0125, -0.016, 0.0072], [0, -0.012, 0.0145]);
      q.col('#6e6250').bar(0, 0.017, 0.008, k * 0.009, 0.031, 0.011, 0.0007, 3);
    }
    q.pop();
  });
  const light = w.light(0, 0, 0, '#ffb068', 60, 14, { tag: 'extra', noPool: true });
  light.p.copy(c);
  light.on = false;
  return { light, p: V(x, y, z), top: c, yaw, by, follow: false, moth };
}

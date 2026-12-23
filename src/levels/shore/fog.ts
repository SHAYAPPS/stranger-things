// The same road, in the fog, and it does not stop. Somebody small has just come up it.
import * as THREE from 'three';
import type { World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { mist } from '../../gfx/fx';
import * as X from '../../kit/ext';
import { board } from '../../kit/signs';
import { PI, rng, smooth } from '../../core/util';
import { mailbox } from '../oldtown/mail';
import { uv, wetPrint } from './art';
import { roadY } from './ground';
/** the steps: from the mailbox up the road and away to the left at the top. Small shoes, and they were not running */
function prints(w: World) {
  const u = uv('prints'),
    c = (u[0] + u[2]) / 2,
    b = new Builder(),
    r = rng(1951);
  b.use(wetPrint(), '#141a1e');
  let z = 30.5,
    s = 0;
  const X_ = (q: number) => -1.9 + 1.5 * smooth(30, 22, q) + 0.9 * smooth(16, -4, q) - 3.1 * smooth(-12, -26, q) + 0.16 * Math.sin(q * 0.6);
  while (z > -25) {
    const x = X_(z),
      a = Math.atan2(X_(z - 0.4) - X_(z + 0.4), -0.8),
      k = s % 2 ? 1 : -1,
      px = x + Math.cos(a) * 0.075 * k,
      pz = z - Math.sin(a) * 0.075 * k,
      y = w.phys.height(px, pz) + 0.062 + (Math.abs(px) < 3.2 ? 0.07 * (1 - Math.pow(Math.abs(px) / 3.2, 2)) : 0),
      // they are drying at the top
      dry = 1 - 0.55 * smooth(4, -22, z);
    b.push()
      .t(px, y, pz)
      .ry(a + PI + r.s() * 0.08);
    const L = 0.115 * (0.9 + 0.1 * dry),
      W = 0.06 * (0.85 + 0.15 * dry),
      l = k > 0 ? c : u[0],
      q = k > 0 ? u[2] : c;
    b.quad([-W, 0, L], [W, 0, L], [W, 0, -L], [-W, 0, -L], [l, u[1], q, u[1], q, u[3], l, u[3]]);
    b.pop();
    // once she stopped, both feet side by side, and turned round to look at something
    if (Math.abs(z - 8.2) < 0.25) z -= 0.05;
    else z -= 0.44 + 0.05 * r.s();
    s++;
  }
  const g = b.build(w.scene);
  g.traverse((o: any) => o.isMesh && ((o.castShadow = false), (o.renderOrder = 2)));
  w.obj.prints = { group: g, at: (z: number) => new THREE.Vector3(X_(z), roadY(z, true) + 0.05, z) };
  w.mark('prints', X_(6) + 0.7, 6, -PI / 2);
}
export function lakeRoad(w: World) {
  const b = w.b,
    h = w.phys.height;
  X.streetLamp(w, -5, 14, PI / 2, { on: false, dead: true });
  const o = X.house(w, -12.5, 38, PI / 2, {
    seed: 4,
    col: '#b8b49e',
    porch: 'full',
    fl: 2,
    lit: 0,
    ruin: true,
    porchOn: true,
    axis: 'z',
    porchTag: 'lind',
    door: '#5a3a2c',
    swing: true,
    pumpkin: false,
    shut: '#3c4a40',
  });
  w.obj.lind = o;
  w.mark('lind', -6.6, 38, -PI / 2).mark('porchstep', o.step.x, o.step.z, -PI / 2, o.y);
  // the sign that counts
  const sy = h(5.2, 22);
  b.push()
    .t(5.2, sy, 22)
    .ry(PI - 0.3);
  b.use(mat('wood'), '#6a6052');
  for (const s of [0.9, -0.9]) b.box(s, -0.3, -0.06, 0.12, 2.6, 0.12);
  b.pop();
  const sgs = [35, 36, '—'].map((n) => {
    const q = new Builder();
    q.t(5.2, sy, 22).ry(PI - 0.3);
    board(q, 0, 1.85, 0.02, 2.3, 1.05, 'Old Marrow', { sub: 'pop. ' + n, bg: '#e8dcbc', fg: '#2a3a34', frame: '#5a4c3a', age: 3 });
    const g = q.build(w.scene);
    g.visible = n === 35;
    return g;
  });
  w.obj.pop = (n: number | string) => {
    [35, 36, '—'].forEach((q, i) => (sgs[i].visible = q === n));
  };
  w.obj.oldsignP = new THREE.Vector3(5.2, sy + 1.85, 22);
  w.mark('oldsign', 3.2, 20.5, 0.8);
  // the mailbox at the corner. It has been full for a long time, and somebody goes on writing
  w.obj.mail = mailbox(w, b, -4.75, h(-4.75, 31.6), 31.6, PI / 2 - 0.25, 3);
  w.mark('mailbox', -3.6, 31.4, -PI / 2);
  prints(w);
  X.house(w, 14, 50, -PI / 2, { seed: 9, col: '#a8aa9c', ruin: true, lit: 0, fl: 1, porch: 'half' });
  w.scene.add(mist(26, [-26, -40, 26, 60], 0.9, 15, '#8aa0a8', 0.2, 3));
}

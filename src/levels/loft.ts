// The loft over Maki Towing: the kids' own place, and the garage under it. Everything that scenes need is on `w.obj` and in the marks at the end;
// what can be touched when nobody is in a hurry is in `loftLife` (src/levels/loft/life.ts). The handbook page is docs/handbook/loft.md.
import type * as THREE from 'three';
import { World } from '../core/world';
import { PI, V } from '../core/util';
import { attic } from './loft/attic';
import { days } from './loft/days';
import { Domino } from './loft/domino';
import { envOf } from './loft/env';
import { garage } from './loft/garage';
import { crawl, creaks, Ladder, wayUp } from './loft/ladder';
import { light } from './loft/light';
import { outside } from './loft/outside';
import { F, LINE, LoftV, X, Z } from './loft/plan';
import { shelf } from './loft/shelf';
import { shell } from './loft/shell';
import { things } from './loft/things';
import { ways } from './loft/ways';
export { fall } from './loft/fall';
export { climb } from './loft/ladder';
export { loftLife } from './loft/life';
/** `mon` Monday, four o'clock. `tue` grey, somebody hides here. `sat` everybody is home. `week` the Friday after. `night` nobody */
export function loft(day: string = 'mon'): World {
  const v = (['mon', 'tue', 'sat', 'week', 'night'].includes(day) ? day : 'mon') as LoftV,
    w = new World(0);
  w.name = 'loft';
  w.env = envOf(v);
  const S = shell(w, v),
    T = attic(w, v),
    G = garage(w, v),
    O = outside(w, v),
    Q = things(w, v);
  wayUp(w, v);
  w.obj.day = v;
  w.obj.ladder = new Ladder(w);
  w.obj.creaks = creaks(w);
  crawl(w, G.den);
  if (v === 'week') {
    /* a new one, a week old: along the floor, up the books, and as far as the sofa. It still wants its last piece */
    new Domino(w, { line: LINE.slice(0, 3), missing: 9 });
  } else
    new Domino(w, {
      /* the bridge, and the crate that is a tunnel */
      open: [
        [-0.45, 0.2, 0.45, 1.2],
        [1.4, 2.12, 2.0, 2.88],
      ],
    });
  days(w, v);
  w.obj.shelf = shelf(w, v);
  w.obj.beeps = Q.beeps;
  w.obj.things = Q;
  w.obj.hatch = S.hatch;
  w.obj.door = S.door;
  w.obj.window = O;
  w.obj.garage = G;
  w.obj.attic = T;
  const L = light(w, v, { head: T.lamps.head, stove: G.p.stove && v !== 'tue' && v !== 'night' ? G.p.stove : null, beam: S.beam });
  w.obj.below = L.below;
  w.obj.daylight = L.day;
  w.zone('garage', [-X, -Z, X, 9], { y0: -3, y1: 2.6, surf: 'tile', amb: 'house' });
  w.zone('loft', [-X, -Z, X, 9], { y0: 2.6, y1: 9, surf: 'wood', amb: 'house' });
  S.hatch.snap(v === 'mon' || v === 'sat' ? 1 : 0);
  marks(w);
  ways(w);
  w.build();
  casters(w);
  return w;
}
/** every shadow is drawn a second time. So only what is big, or stands in the light, throws one: no jars, no hub caps, no screws */
function casters(w: World) {
  const big = /^(wood|board|plank|plaster|concrete|metal|kraft|fabric|floral|curtain|ipaint|iblack|rubber|afghan|carpaint|domino|enamel|stripes)/;
  w.scene.updateMatrixWorld(true);
  w.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.castShadow || (m as THREE.InstancedMesh).isInstancedMesh) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const n = (m.material as THREE.Material).name || '';
    if (!big.test(n) || m.geometry.boundingSphere!.radius < 0.16) m.castShadow = false;
  });
}
function marks(w: World) {
  // ---------- up
  const m = (n: string, x: number, z: number, yaw: number, up = 0) => w.mark(n, x, z, yaw, F + up);
  m('start', 0.6, -1.4, 0).mark('ladder', 0.6, -1.4, 0, F);
  m('window', 0, 3.74, 0);
  m('hatch', 0.6, -3.82, PI);
  m('sofa1', -2.74, 0.6, PI / 2);
  m('sofa2', -2.74, -0.02, PI / 2);
  m('sofa3', -2.74, -0.6, PI / 2);
  m('armchair', -1.42, 2.52, 1.15);
  m('june', 3.12, 2.9, PI / 2);
  m('dez', 2.78, -2.2, PI / 2);
  m('stool', 2.94, -2.74, PI / 2);
  m('toby', -1.2, 3.34, 0);
  m('last', 0.62, 3.66, 0.62);
  m('bed', -3.16, -2.9, PI / 2);
  m('post', 1.3, -0.98, PI);
  m('basket', 0.98, 0.18, -0.5, 0.06);
  m('map', 1.95, -2.86, PI / 2);
  m('shelf', -1.5, 3.42, 0);
  m('cards', 2.1, 0.05, PI / 2);
  m('drawer', 2.2, -3.5, PI);
  m('dress', -1.52, -3.42, PI);
  m('jars', -2.6, 3.3, 0);
  m('table', -1.4, 1.6, -PI / 2);
  m('spy', -0.36, -2.3, PI);
  m('beep.watch', 2.8, -2.0, PI / 2);
  m('beep.phone', 1.75, -1.5, -PI / 2);
  m('beep.radio', 3.3, 3.72, PI / 2);
  m('beep.toy', -1.6, 3.36, -1.95);
  m('beep.smoke', -2.2, 0.35, -PI / 2);
  /* where a talk can happen without anybody standing in front of anybody */
  m('talk1', -0.55, 1.5, PI / 2);
  m('talk2', 0.75, 1.75, -PI / 2);
  m('talk3', 1.9, -0.6, PI);
  m('talk4', 2.2, -1.5, -0.4);
  // ---------- down
  const g = (n: string, x: number, z: number, yaw: number) => w.mark(n, x, z, yaw, 0);
  g('garage', -0.15, 3.3, PI);
  g('street', -0.15, 6.4, PI);
  g('foot', 0.6, -3.56, 0);
  g('truck', -1.22, 2.0, -PI / 2);
  g('bay', -2.6, 2.4, 0);
  g('bench', -2.7, -3.3, PI);
  /* a little behind the middle of the chair, so that whoever gets up is let out at the back */
  g('desk', 3.2, -3.15, PI);
  g('counter', 2.35, -3.25, PI);
  g('stove', -0.5, -3.05, PI);
  g('pit', 1.72, 1.7, PI / 2);
  g('cooler', 0.72, 3.4, 0);
  g('den', -4.28, -3.62, 0);
  /* somebody walks about down there, looking behind things. In this order it takes about a minute */
  g('walk1', -0.15, 2.9, PI);
  g('walk2', -2.7, 1.9, -PI / 2);
  g('walk3', -2.9, -0.9, PI);
  g('walk4', -1.9, -2.9, PI);
  g('walk5', 0.05, -2.2, 0);
  g('walk6', 1.7, -1.6, 0.6);
  g('walk7', 3.7, -0.9, 0);
  g('walk8', 1.55, 2.6, PI / 2);
  /**
   * Places to film from: `s.shot({ ...w.obj.cams.room })`. `top` is the whole line from above, `eye` is a child's first look at it
   */
  const c = (from: number[], look: number[], fov: number) => ({
    from: V(from[0], F + from[1], from[2]),
    look: V(look[0], F + look[1], look[2]),
    fov,
  });
  w.obj.cams = {
    room: c([2.95, 1.46, -1.3], [-1.6, 0.72, 1.35], 56),
    eye: c([0.6, 1.25, -1.5], [-0.35, 0.72, 2.9], 58),
    back: c([0.5, 1.35, 3.95], [-0.4, 0.7, -3], 56),
    window: c([0.05, 1.62, 3.55], [-0.4, 1.35, 9], 46),
    top: c([0.3, 2.28, 1.55], [-0.6, 0, 1.0], 78),
    line: c([-0.35, 0.16, 0.95], [2.2, 0.1, 0.72], 40),
    last: c([1.62, 0.72, 3.68], [0.86, 0.5, 4.16], 34),
    first: c([-0.72, 0.17, 3.42], [-1.9, 0.09, 3.76], 38),
    sofa: c([-0.95, 0.95, 0.9], [-2.9, 0.62, 0.1], 44),
    ladder: c([-0.72, 1.42, -0.62], [0.62, 0.45, -2.3], 50),
    below: { from: V(-0.62, 1.5, -1.05), look: V(0.6, 1.5, -2.8), fov: 54 },
    garage: { from: V(1.35, 1.75, 3.7), look: V(-1.4, 0.95, -2.6), fov: 56 },
    desk: { from: V(1.75, 1.5, -2.35), look: V(3.3, 1.0, -4.0), fov: 44 },
  };
}

// Marrow police: two small rooms on Third Street, one chief, one deputy, one cell, and nothing on the walls.
// The front room is where people come in to say that it is probably nothing. In the small room there are three chairs.
import * as THREE from 'three';
import { World, type Env } from '../core/world';
import { mat } from '../gfx/materials';
import { Builder } from '../gfx/builder';
import * as N from '../kit/int';
import { canvas, PI, V } from '../core/util';
import { canvasTex } from '../gfx/textures';
import { F } from '../kit/signs';
import { wallClock } from './whitlock/kitchen';
import { glassDoor, letLightIn } from './whitlock/door';
import { prints } from './police/prints';
import { ada, black, china, coffee, counter, dado, gil, radioCorner, shopWindow, waiting } from './police/front';
import { cell, smallRoom, TABLE } from './police/back';
import { street } from './police/street';
export { policeLife } from './police/life';
export { LOG, LOG_SAT, TAGS } from './police/prints';
/** `fri`: Friday noon, rain, the things on the table. `sat`: Saturday noon, sun, the letters on her desk */
export type PoliceV = 'fri' | 'sat';
const H = 2.9;
const env = (v: PoliceV): Env =>
  v === 'fri'
    ? {
        interior: true,
        sky: {
          top: '#7a8894',
          mid: '#a2adb4',
          low: '#bcc2c2',
          cloud: 0.95,
          cloudCol: '#8e999f',
          cloudLit: '#c4cccc',
          sun: [0.2, 0.8, 0.5],
          sunCol: '#000000',
          sunSize: 0,
        },
        fog: { c: '#a4aeb2', d: 0.02, max: 0.9 },
        hemi: { s: '#b4bec4', g: '#6e6456', i: 0.62 },
        env: 0.34,
        rim: '#4a5660',
        /* the rain is on the glass and on the car, not in here: for the ear only */
        ...({ rain: 1 } as object),
        amb: 'police',
        post: { exposure: 1.06, bloom: 0.42, sat: 0.96, shadow: '#767f86', high: '#8c8674', vig: 0.44 },
      }
    : {
        interior: true,
        sky: {
          top: '#4a80b8',
          mid: '#a8c4d0',
          low: '#e8d8b4',
          cloud: 0.35,
          cloudCol: '#c4ccd0',
          cloudLit: '#fff4dc',
          sun: [-0.25, 0.5, 0.83],
          sunCol: '#ffe8c0',
          sunSize: 1,
        },
        fog: { c: '#d0d0c0', d: 0.004, max: 0.8 },
        sun: { c: '#ffe0ae', i: 5.2, dir: [-0.25, 0.5, 0.83] },
        hemi: { s: '#c4ccd0', g: '#a08660', i: 0.86 },
        env: 0.42,
        rim: '#4a4640',
        amb: 'police',
        post: { exposure: 1.02, bloom: 0.42, sat: 1.04, shadow: '#7e8088', high: '#948a70', vig: 0.4 },
      };
export function police(v: PoliceV = 'fri'): World {
  const w = new World(0),
    b = w.b,
    S = prints(v),
    fri = v === 'fri',
    /* the small room is drawn on its own, so that its mirror need not draw anything else. Shadows: of the lamp on Friday, of the sun on Saturday */
    G = new Builder(w.phys),
    small = (f: () => void) => {
      const k = w.b;
      w.b = G;
      f();
      w.b = k;
    };
  b.cast = !fri;
  G.cast = false;
  w.name = 'police';
  w.env = env(v);
  w.phys.height = (x, z) => (Math.abs(x) < 3.8 && z > -6 && z < 2.7 ? -0.3 : -0.14);
  w.phys.bounds = [-3.5, -5.7, 3.5, 2.48];
  w.surf = () => 'tile';
  // ---- the shell
  const pl = mat('plaster', { bump: 0.35 }),
    br = mat('brick'),
    UP = '#dcd3b4',
    UP2 = '#c9c6ae',
    LO = '#6f8c7e',
    LINE = '#3c5148',
    trim = '#e2d8bc',
    bk = '#a8644e';
  N.floor(w, -3.65, -5.0, 0, -2.6, 0, mat('concrete', { bump: 0.5 }), '#8e948c');
  N.floor(w, -3.65, -2.6, 3.65, 2.6, 0, mat('lino'), '#b9b196');
  small(() => N.floor(w, 0, -5.8, 3.65, -2.6, 0, mat('concrete', { bump: 0.5 }), '#87897c'));
  const C = mat('ceiling');
  N.ceil(w, -3.65, -2.6, 3.65, 2.6, H, C, '#e6dfca');
  N.ceil(w, -3.65, -5.0, 0, -2.6, H, C, '#c8c4b0');
  small(() => N.ceil(w, 0, -5.8, 3.65, -2.6, H, C, '#d8d2bc'));
  const o1 = { in_: pl, ic: UP, out: br, oc: bk, trim };
  /* the street: a door, and a pane that was meant for a shoe shop */
  N.wall(w, 3.65, 2.6, -3.65, 2.6, H, {
    ...o1,
    ops: [
      { u: 1.05, w: 0.98, k: 'door', y1: 2.08 },
      { u: 4.3, w: 3.3, k: 'arch', y0: 0.82, y1: 2.32 },
    ],
  });
  w.phys.box(-0.65, 2.6, 3.3, 0.16, 0.8, 2.4);
  N.wall(w, -3.65, 2.6, -3.65, -2.6, H, o1);
  N.wall(w, 3.65, -2.6, 3.65, 2.6, H, o1);
  /* between the front and the back: bars, a door, a mirror */
  N.wall(w, -3.65, -2.6, 0, -2.6, H, { in_: pl, ic: UP, out: pl, oc: UP2, trim, ops: [{ u: 1.335, w: 2.51, k: 'arch', y1: 2.5 }] });
  N.wall(w, 0, -2.6, 3.65, -2.6, H, {
    in_: pl,
    ic: UP,
    out: pl,
    oc: UP2,
    trim,
    ops: [
      { u: 0.72, w: 0.9, k: 'door', y1: 2.06 },
      { u: 2.35, w: 1.5, k: 'arch', y0: 0.99, y1: 1.85 },
    ],
  });
  N.wall(w, -3.65, -2.6, -3.65, -5.0, H, { in_: pl, ic: UP2, out: br, oc: bk, trim });
  N.wall(w, -3.65, -5.0, 0, -5.0, H, {
    in_: pl,
    ic: UP2,
    out: br,
    oc: bk,
    trim,
    ops: [{ u: 1.5, w: 0.8, k: 'win', y0: 1.95, y1: 2.4, sky: v === 'fri' ? '#9aa8b0' : '#e8dcb8', lit: 0.9 }],
  });
  small(() => {
    N.wall(w, 0, -5.8, 0, -2.6, H, { in_: pl, ic: UP2, out: pl, oc: UP2, trim });
    N.wall(w, 0, -5.8, 3.65, -5.8, H, { in_: pl, ic: UP2, out: br, oc: bk, trim, ops: [{ u: 2.35, w: 1.16, k: 'arch', y0: 1.7, y1: 2.26 }] });
    N.wall(w, 3.65, -5.8, 3.65, -2.6, H, { in_: pl, ic: UP2, out: br, oc: bk, trim });
  });
  /* bars in the little window at the back of the cell */
  b.use(mat(null, { rough: 0.3, key: 'fridge' }), '#5c6a66');
  for (let i = 0; i < 6; i++) b.cyl(-2.5 + i * 0.14, 1.95, -4.9, 0.01, 0.01, 0.45, 6);
  /* green up to the chest. It was meant to calm people */
  dado(
    b,
    [
      [3.65, 2.6, 3.19, 2.6],
      [2.01, 2.6, 1.1, 2.6],
      [-2.4, 2.6, -3.65, 2.6],
      [-3.65, 2.6, -3.65, -2.6],
      [3.65, -2.6, 3.65, 2.6],
      [-1.0, -2.6, 0.17, -2.6],
      [1.27, -2.6, 1.5, -2.6],
      [3.2, -2.6, 3.65, -2.6],
    ],
    1.18,
    LO,
    LINE,
  );
  dado(b, [[1.0, 2.6, -2.3, 2.6]], 0.7, LO, LINE);
  dado(b, [[1.5, -2.6, 3.2, -2.6]], 0.85, LO, LINE);
  dado(
    G,
    [
      [3.65, -2.6, 3.2, -2.6],
      [1.5, -2.6, 1.27, -2.6],
      [0.17, -2.6, 0, -2.6],
      [0, -2.6, 0, -5.8],
      [0, -5.8, 3.65, -5.8],
      [3.65, -5.8, 3.65, -2.6],
    ],
    1.18,
    '#647a72',
    LINE,
  );
  // ---- doors
  w.obj.street = glassDoor(w, 2.6, 2.6, 0, { w: 0.96, h: 2.05, col: '#4a5e54', dir: -1, cross: false, low: 0.86 });
  w.obj.small = new N.Door(w, 0.72, 0, -2.6, 0, { w: 0.88, h: 2.03, col: '#8a6440', dir: 1 });
  w.obj.streetAt = V(2.6, 1.05, 2.5);
  w.obj.smallAt = V(0.72, 1.05, -2.6);
  // ---- the front
  shopWindow(w, -0.65, 2.6, 3.3, 0.82, 2.32, v);
  counter(w, S, v);
  waiting(w, S);
  gil(w, S);
  radioCorner(w, S);
  coffee(w, S);
  ada(w, S, v);
  /* the only picture in the front room, between the window and the street door. Gil hung it; it is a cow, so it does not count */
  b.push().t(1.5, 1.66, 2.512).ry(PI);
  S.card(b, 'cal', 0, -0.22, 0, 0.33, 0.44, 0.006, mat(null, { rough: 0.55, key: 'ipaint' }), '#e8e0cc');
  b.use(mat(null, { rough: 0.45, key: 'iblack' }), '#2a2620');
  b.cyl(0, 0.232, 0, 0.006, 0.006, 0.014, 8);
  b.pop();
  w.obj.calendar = V(1.5, 1.66, 2.5);
  /* who is in */
  b.push().t(-0.06, 2.42, -2.512);
  S.card(b, 'duty', -0.45, -0.16, 0, 0.5, 0.316, 0.016, mat('wood', { rough: 0.6 }), '#5e4028');
  b.pop();
  w.obj.duty = V(-0.5, 2.3, -2.5);
  const clock = wallClock(w, [0.72, 2.5, -2.52, 0], 0.15, '#3a3a34', (q) => dial(q));
  const [h0, m0] = v === 'fri' ? [12, 4] : [12, 40];
  let min = h0 * 60 + m0;
  clock(h0, m0);
  w.ups.push((dt) => {
    min += dt / 60;
    clock(Math.floor(min / 60), min % 60);
  });
  cell(w, S);
  G.cast = fri;
  small(() => smallRoom(w, S, v));
  // ---- light
  const tubes = [
    N.tube(w, -1.95, H, -0.75, 0, { i: v === 'fri' ? 13 : 7, r: 7.5, c: '#e4efe0', tag: 'front', fl: 'tube' }),
    N.tube(w, 1.95, H, -0.9, 0, { i: v === 'fri' ? 13 : 7, r: 7.5, c: '#e9efdc', tag: 'front' }),
    N.tube(w, -0.4, H, 1.6, 0, { i: v === 'fri' ? 9 : 4, r: 7, c: '#e4efe0', tag: 'front' }),
  ];
  w.light(-0.65, 1.7, 1.9, v === 'fri' ? '#c4d4de' : '#ffe6c0', v === 'fri' ? 8 : 9, 6, { tag: 'day' });
  street(w, v);
  /* the switches: by the street door for the front, by the small door for the back */
  b.use(china(), '#f0e8d4');
  b.box(1.92, 1.2, 2.51, 0.075, 0.115, 0.012, { r: 0.003 });
  b.use(black(), '#2a2620');
  b.box(1.92, 1.245, 2.5, 0.01, 0.026, 0.014);
  w.obj.frontSwitch = V(1.92, 1.26, 2.46);
  /** the light in the front room. When it is off, the mirror in the small room is a mirror */
  w.obj.front = (on: boolean) => w.setLights('front', on);
  w.obj.frontOn = () => tubes[0].on;
  w.obj.table = V(TABLE.x, TABLE.H, TABLE.z);
  // ---- marks
  const m = (n: string, x: number, z: number, a: number) => w.mark(n, x, z, a, 0);
  /* the small room */
  m('ada', TABLE.x - 0.98, TABLE.z, PI / 2);
  m('vale', TABLE.x + 0.98, TABLE.z, -PI / 2);
  m('third', TABLE.x - 0.05, TABLE.z + 0.84, PI + 0.18);
  m('gil', 0.72, -2.95, PI - 0.55);
  m('smallin', 0.72, -3.1, PI);
  m('window', 2.0, -5.1, 0.1);
  m('mirror', 2.35, -3.0, 0);
  m('corner', 3.2, -5.0, -PI / 2 - 0.6);
  m('behindvale', 3.35, -3.4, -PI / 2 - 0.4);
  /* the front room */
  m('door', 2.6, 2.0, PI);
  m('doorout', 2.6, 2.25, 0);
  m('counter', 0.4, 1.3, PI);
  m('counterin', 0.4, -0.1, 0);
  m('gate', 1.68, 1.25, PI);
  m('gatein', 1.68, -0.1, PI);
  m('pew1', -3.3, 2.2, PI / 2);
  m('pew2', -3.3, 1.72, PI / 2);
  m('pew3', -3.3, 1.24, PI / 2);
  m('board', -2.75, 1.6, -PI / 2);
  m('gildesk', -1.95, -1.62, 0);
  m('adadesk', 2.35, -1.84, 0);
  m('desk', 2.35, -0.32, PI);
  m('deskL', 1.75, -0.4, PI - 0.6);
  m('deskR', 3.05, -0.35, PI + 0.5);
  m('radio', -2.7, -0.95, -PI / 2);
  m('coffee', -0.6, -1.65, PI);
  m('cell', -1.6, -2.05, PI);
  m('smalldoor', 0.72, -2.05, PI);
  m('glass', 1.5, -2.15, PI - 0.5);
  m('shelf', 2.98, -1.62, PI / 2);
  m('bare', 2.75, 0.05, PI / 2);
  m('meter', 1.35, 1.75, 0.5);
  m('streetwin', -0.65, 1.9, 0);
  m('wrapped', 2.9, 1.3, PI / 2);
  w.zones.push({ n: 'small', box: [0.08, -5.8, 3.57, -2.62], y0: -1, y1: 4, interior: true, surf: 'concrete', exposure: 1.06 });
  w.obj.cam = CAM;
  w.build();
  const room = G.build(w.scene);
  letLightIn(w);
  // ---- what the mirror may leave out, and what need not throw a shadow
  const B = new THREE.Box3(),
    P = new THREE.Vector3(),
    inside = (o: THREE.Object3D) => {
      B.setFromObject(o);
      if (B.isEmpty()) P.copy(o.position);
      else B.getCenter(P);
      return P.x > 0 && P.z < -2.72;
    },
    far = w.scene.children.filter((o) => o !== room && !inside(o));
  for (const o of w.scene.children) {
    if (o === room) continue;
    const keep = fri ? !far.includes(o) : far.includes(o);
    if (!keep) o.traverse((q) => (q.castShadow = false));
  }
  w.obj.mirror.far.push(...far);
  w.obj.mirror.who = () => w.actors.filter((a: any) => a.root.position.z > -2.66 || a.root.position.x < 0).map((a: any) => a.root);
  return w;
}
/** camera places that work: from, look, fov */
export const CAM = {
  /** from under the window: his profile and hers, the mirror between them, and anybody who sits down in the third chair */
  both: { from: [2.0, 1.36, -5.55], look: [1.86, 1.1, -3.6], fov: 58 },
  /** from the mirror: the same two against the rain */
  rain: { from: [1.86, 1.42, -2.86], look: [1.95, 1.12, -4.6], fov: 58 },
  /** over her shoulder at him */
  vale: { from: [0.62, 1.42, -3.86], look: [2.75, 1.08, -4.27], fov: 34 },
  /** over his shoulder at her; the door is behind her */
  ada: { from: [3.26, 1.42, -4.66], look: [1.05, 1.12, -4.2], fov: 34 },
  /** the doorway, for somebody who does not know whether to come in */
  gil: { from: [1.55, 1.4, -4.9], look: [0.72, 1.42, -2.9], fov: 34 },
  /** straight down through the lamplight, at hands and things */
  things: { from: [1.72, 1.66, -3.72], look: [1.84, 0.76, -4.32], fov: 40 },
  /** what you see when you come in out of the weather */
  front: { from: [3.1, 1.66, 2.3], look: [-1.0, 0.95, -1.5], fov: 62 },
  /** the chief at her desk, and whoever stands before it */
  desk: { from: [1.35, 1.32, 0.05], look: [2.4, 0.98, -1.6], fov: 42 },
  /** across her desk at the pile of letters */
  letters: { from: [2.75, 1.28, -1.75], look: [2.15, 0.8, -0.9], fov: 40 },
  /** her shelf */
  shelf: { from: [2.55, 1.62, -1.25], look: [3.45, 1.5, -1.5], fov: 38 },
  /** twelve years of not hanging up a picture */
  bare: { from: [1.7, 1.55, 0.9], look: [3.6, 1.6, 0.35], fov: 46 },
  /** the one cell */
  cell: { from: [-1.1, 1.5, -1.1], look: [-2.3, 0.9, -3.6], fov: 52 },
  /** she is not tall */
  bernice: { from: [-2.5, 1.62, 1.8], look: [-3.6, 1.66, 1.7], fov: 44 },
} as Record<string, { from: number[]; look: number[]; fov: number }>;
let _dial: THREE.CanvasTexture;
function dial(b: Builder) {
  if (!_dial) {
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#efe8d2';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#231c14';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * PI * 2,
        r0 = i % 5 ? 113 : 106;
      g.save();
      g.translate(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0);
      g.rotate(a);
      g.fillRect(-(i % 5 ? 1 : 2.4), -6, i % 5 ? 2 : 4.8, i % 5 ? 7 : 12);
      g.restore();
      if (i % 5 === 0) {
        g.font = `800 30px ${F.ov}`;
        g.fillText(String(i / 5 || 12), 128 + Math.sin(a) * 82, 131 - Math.cos(a) * 82);
      }
    }
    g.font = `600 11px ${F.ov}`;
    g.fillText('VILLAGE OF MARROW', 128, 172);
    _dial = canvasTex(c);
  }
  b.use(mat(null, { map: _dial, rough: 0.4, key: 'police dial' }));
  b.pic(0, 0, 0, 0.985, 0.985);
}

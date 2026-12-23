// Marrow Consolidated School: built in 1952, all grades in one building.
// 'tue': Tuesday the 21st of October 1986, nine in the morning, one boy missing. 'mon': the Monday after, nobody missing, one more.
import * as THREE from 'three';
import { World } from '../core/world';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { damp, PI } from '../core/util';
import { E } from '../core/engine';
import { art as makeArt, type Day } from './school/art';
import { polish } from './school/polish';
import { type Hole, Shell } from './school/shell';
import { beam } from './school/beam';
import { type AreaName, type Ctx, E0, FOUR_SEATS, H, N0, OUT, SIX_SEATS, W0 } from './school/plan';
import { CORR, corridor } from './school/corridor';
import { SIXW, sixth } from './school/six';
import { FOURW, fourth, WIN4 } from './school/four';
import { COUNTER, OFFW, office, TRAY_X } from './school/office';
import { facade, gym, porch, PORCH, yard } from './school/yard';
import * as T from './school/stuff';
import { Kids } from './school/kids';
import { hums } from './school/own';
export { FOUR, SIX, NEW, STAFF } from './school/pupils';
export { FOUR_SEATS, SIX_SEATS } from './school/plan';
export { TRAYS } from './school/art';
export { schoolLife, schoolStaff } from './school/life';
export { clipboard } from './school/clipboard';
/** 'tue', 'mon'; 'tue-empty' and 'mon-empty' are the same without a single child in the building */
export function school(v = 'tue') {
  const day: Day = v.startsWith('mon') ? 'mon' : 'tue',
    mon = day === 'mon',
    w = new World(0);
  w.name = 'school';
  const dir = mon ? [0.74, 0.3, 0.6] : [0.8, 0.16, 0.56];
  w.env = {
    interior: true,
    sky: mon
      ? {
          top: '#5a86ac',
          mid: '#a4c4d4',
          low: '#e8dcc4',
          cloud: 0.35,
          cloudCol: '#c0c8cc',
          cloudLit: '#fff4e0',
          sun: dir,
          sunCol: '#fff0d0',
          sunSize: 0.03,
        }
      : {
          top: '#8c9ca4',
          mid: '#c0c4c0',
          low: '#e8d4b0',
          cloud: 1,
          cloudCol: '#a4aaaa',
          cloudLit: '#f0dcb8',
          sun: dir,
          sunCol: '#ffe0a8',
          sunSize: 0.05,
        },
    fog: mon ? { c: '#b8ccd4', sun: '#f4e4c0', d: 0.0028, max: 0.85 } : { c: '#bcbfb8', sun: '#f4d8a4', d: 0.0062, max: 0.93 },
    sun: { c: mon ? '#ffe2b4' : '#ffce90', i: mon ? 4.4 : 4.6, dir },
    hemi: { s: '#c6ced0', g: '#a08c70', i: 0.8 },
    env: 0.5,
    rim: '#3a3830',
    amb: 'school',
    surface: 'tile',
    wind: 0.5,
    post: { exposure: 1.06, bloom: 0.45, sat: 1.02, shadow: '#76827e', high: '#94866e', vig: 0.42 },
  } as any;
  w.phys.height = () => OUT;
  w.phys.bounds = [W0 + 0.1, -13, 26.6, 7.9];
  const sh = new Shell(w, H),
    art = makeArt(w, day),
    b = w.b,
    brick = { c: '#d8b8a0', m: mat('brick'), base: null };
  const c: Ctx = {
    w,
    sh,
    art,
    day,
    mon,
    areas: {},
    doors: {},
    area(n, see, f) {
      const keep = w.b,
        q = new Builder(w.phys),
        n0 = w.scene.children.length;
      w.b = q;
      try {
        f(q);
      } finally {
        w.b = keep;
      }
      const own = w.scene.children.slice(n0),
        g = q.build(w.scene);
      /* trees and the like go straight into the scene: they belong to this part, too. The far ones throw no shadow that anybody sees */
      for (const o of own) {
        const p = (o as THREE.InstancedMesh).boundingSphere?.center;
        if (p && (p.x > 30 || Math.abs(p.z) > 20)) o.castShadow = false;
        g.add(o);
      }
      (c.areas[n] ??= []).push({ g, see });
    },
  };
  // ---- floors
  const wax = polish('school-' + day, 'lino', { ceil: H - 0.09, half: [0.62, 0.1], gate: [PORCH, -3.1, -0.1, 0.05, 2.6], rough: 0.8 });
  wax.lamp.set('#dcefe0').multiplyScalar(1.5);
  wax.door.set(mon ? '#fff0d4' : '#ffe2b4').multiplyScalar(mon ? 1.5 : 1.35);
  [-15.6, -11.2, -6.8, -2.4, 2, 6.4, 10.6].forEach((x, i) => wax.lamps[i].set(x, -1.6, 1));
  sh.floor(W0, N0, E0 + 0.15, 0, wax.m, '#f4ead4', 0, false);
  sh.floor(-1, -8, 1.6, N0, mat('lino', { rough: 0.8, key: 'school-lino' }), '#f4ead4', 0, false);
  sh.floor(5.08, -9, 11.85, N0 - 0.16, mat('lino', { rough: 0.8, key: 'school-lino' }), '#d8c0a0', 0, false);
  sh.floor(-17.6, 0.16, -8.8, 8, mat('parquet', { rough: 0.95, key: 'school-parquet' }), '#ecd4b0', 0, false);
  sh.floor(-4.6, 0.16, 4.4, 8, mat('lino', { rough: 0.8, key: 'school-lino' }), '#f0c890', 0, false);
  /* thresholds */
  b.use(T.wd(), '#a8794a');
  for (const [x, z, W, d] of [
    [-9.8, 0.08, 0.95, 0.16],
    [3.3, 0.08, 0.95, 0.16],
    [6.1, N0 - 0.08, 0.95, 0.16],
  ])
    b.box(x, -0.002, z, W, 0.008, d);
  b.box(12, -0.002, -7.6, 0.3, 0.008, 0.92);
  w.phys.box((W0 + E0) / 2 - 0.05, -0.5, E0 - W0 + 0.5, 17.5, -0.6, 0);
  // ---- ceilings
  const tiles = mat('ceiling');
  b.cast = false;
  sh.ceil(W0, N0 - 0.2, E0 + 0.15, 0.16, tiles, '#e8e4d4');
  sh.ceil(-17.7, 0, -8.7, 8.3, tiles, '#e8e4d4');
  sh.ceil(-4.7, 0, 4.5, 8.3, tiles, '#f0e8d4');
  sh.ceil(5, -9.1, 12, N0 - 0.1, tiles, '#e4e4d0');
  b.cast = true;
  // ---- walls of the corridor
  const door = (at: number): Hole => ({ at, w: 0.95, k: 'door', y1: 2.1 });
  sh.ew(0.08, W0 - 0.16, -17.6, CORR, null)
    .ew(0.08, -17.6, -8.8, CORR, SIXW, [door(-9.8)])
    .ew(0.08, -8.8, -4.6, CORR, null)
    .ew(0.08, -4.6, 4.4, CORR, FOURW, [door(3.3)])
    .ew(0.08, 4.4, E0, CORR, null)
    .ew(N0 - 0.08, W0 - 0.16, 1.6, null, CORR, [
      { at: -4, w: 4, k: 'gap', y0: 0.72, y1: 2.3 },
      { at: 0.3, w: 2.6, k: 'gap', y1: 2.74 },
    ])
    .ew(N0 - 0.08, 1.6, 5, null, CORR)
    .ew(N0 - 0.08, 5, E0 - 0.15, OFFW, CORR, [
      door(6.1),
      { at: 9, w: 3.3, k: 'win', y0: 1.02, y1: 2.24, grid: [3, 1], bars: '#a87a48', trim: '#a87a48' },
    ])
    .ns(W0 - 0.08, N0, 0, null, CORR, [{ at: -1.6, w: 1.92, k: 'door', y1: 2.12, shut: true }]);
  // ---- the rooms
  sh.ns(-17.68, 0.16, 8, null, SIXW).ns(-8.72, 0.16, 8, SIXW, null).ns(-4.68, 0.16, 8, null, FOURW).ns(4.48, 0.16, 8, FOURW, null);
  const win = (at: number, y0: number, W = 2.5): Hole => ({
    at,
    w: W,
    k: 'win',
    y0,
    y1: 2.5,
    grid: [4, 3],
    trim: '#d8ceb4',
    bars: '#8f978e',
    sill: [0.08, 0.2],
  });
  sh.ew(8.15, W0 - 0.3, -17.6, null, brick, [], { t: 0.3 })
    .ew(8.15, -17.6, -8.8, SIXW, brick, [win(-15.9, 0.85), win(-13, 0.85), win(-10.1, 0.85)], { t: 0.3 })
    .ew(8.15, -8.8, -4.6, null, brick, [], { t: 0.3 })
    .ew(
      8.15,
      -4.6,
      4.4,
      FOURW,
      brick,
      WIN4.map((x) => win(x, 0.74)),
      { t: 0.3 },
    )
    .ew(8.15, 4.4, E0 + 0.15, null, brick, [], { t: 0.3 });
  sh.ns(5, -9, N0 - 0.16, null, OFFW)
    .ew(-9.08, 5, E0, null, OFFW)
    .ns(
      E0,
      -9.15,
      N0 - 0.16,
      OFFW,
      brick,
      [
        { at: -7.6, w: 0.92, k: 'door', y1: 2.1 },
        { at: -4.9, w: 1.9, k: 'win', y0: 1.06, y1: 2.4, grid: [2, 2], sill: [0.12, 0.08] },
      ],
      { t: 0.3 },
    )
    .ns(E0, N0 - 0.16, 0.16, CORR, null, [{ at: -1.6, w: 3.2, k: 'gap', y1: 2.66 }], { t: 0.3 })
    .ns(E0, 0.16, 8.15, null, brick, [], { t: 0.3 });
  stairs(c);
  porch(c);
  facade(c);
  // ---- what is in it
  const hall = corridor(c),
    six = sixth(c),
    four = fourth(c),
    off = office(c);
  gym(c);
  yard(c);
  // ---- the sun in the air
  const D = new THREE.Vector3(-dir[0], -dir[1], -dir[2]).normalize(),
    V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
    sunC = mon ? '#ffe0b0' : '#ffc880',
    three = (a: number, W: number, G: number, w0: number) =>
      `float s=0.;for(int k=0;k<3;k++){float u=(q.x-${a.toFixed(2)}-float(k)*${G.toFixed(2)})/${W.toFixed(2)};if(u>0.&&u<1.)s=bar(u,4.,.012)*smoothstep(0.,.02,u)*smoothstep(1.,.98,u);}s*=bar(p.y,3.,.018);${w0 > 0 ? `s*=smoothstep(${w0.toFixed(3)},${(w0 + 0.05).toFixed(3)},p.y+.07*sin(q.x*9.)*sin(q.x*23.));` : ''}return s;`,
    beams: Partial<Record<AreaName, THREE.Mesh[]>> = {};
  beams.four = [
    beam(w, {
      o: V(-4.4, 0.76, 8),
      a: V(8.6, 0, 0),
      b: V(0, 1.72, 0),
      d: D.clone().multiplyScalar(8.5),
      c: sunC,
      i: mon ? 0.3 : 0.42,
      mask: three(0.05, 2.5, 3, mon ? 0 : 0.34),
      room: [-4.6, 0, 0.16, 4.4, H, 8],
    }),
  ];
  beams.six = [
    beam(w, {
      o: mon ? V(-17.2, 0.87, 8) : V(-10.19, 0.9, 7.9),
      a: V(mon ? 8.4 : 0.18, 0, 0),
      b: V(0, mon ? 1.6 : 1.55, 0),
      d: D.clone().multiplyScalar(mon ? 8.5 : 9.5),
      c: sunC,
      i: mon ? 0.3 : 0.5,
      mask: mon ? three(0.05, 2.5, 2.9, 0) : 'return smoothstep(0.,.35,p.x)*smoothstep(1.,.65,p.x);',
      room: [-17.6, 0, 0.16, -8.8, H, 8],
    }),
  ];
  beams.corridor = [
    beam(w, {
      o: V(E0 + 0.15, 0.45, 0),
      a: V(PORCH - E0 - 0.2, 0, 0),
      b: V(0, 2.1, 0),
      d: D.clone().multiplyScalar(5.8),
      c: sunC,
      i: 0.34,
      mask: 'return bar(p.x,2.,.03)*smoothstep(0.,.03,p.y)*smoothstep(1.,.97,p.y);',
      room: [6, 0, N0, PORCH, 2.66, 0],
    }),
  ];
  // ---- marks. Children first
  const m = (n: string, x: number, z: number, yaw = 0, y = 0) => w.mark(n, x, z, yaw, y),
    eastw = PI / 2,
    west = -PI / 2,
    south = 0,
    north = PI;
  SIX_SEATS.forEach(([x, z], i) => m('six-' + (i + 1), x, z, west));
  FOUR_SEATS.forEach(([x, z], i) => m('four-' + (i + 1), x, z, eastw));
  /* the chairs that belong to somebody we know */
  m('seat-june', ...SIX_SEATS[10], west)
    .mark('seat-dez', ...SIX_SEATS[11], west, 0)
    .mark('seat-wren', ...SIX_SEATS[19], west, 0)
    .mark('seat-toby', ...FOUR_SEATS[7], eastw, 0);
  m('start', -10.4, -1.6, eastw)
    .mark('six-door', -9.8, 0.75, west, 0)
    .mark('six-door-out', -9.8, -0.8, eastw, 0)
    .mark('six-teacher', -16.35, 1.05, 1.25, 0)
    .mark('six-front', -16.2, 2.9, eastw, 0)
    .mark('six-desk', -16.85, 7.05, eastw, 0)
    .mark('six-back', -9.35, 5.6, west, 0)
    .mark('projector', -10.95, 4.1, west, 0)
    .mark('projector-side', -11.5, 3.45, south, 0)
    .mark('beam', -12.7, 3.72, west, 0)
    .mark('globe', -11.35, 0.98, north, 0)
    .mark('four-door', 3.3, 0.75, south, 0)
    .mark('four-door-out', 3.3, -0.8, north, 0)
    .mark('four-teacher', 3.35, 4.1, west, 0)
    .mark('four-desk', 3.92, 6.85, west, 0)
    .mark('four-edge', 2.72, 6.6, west, 0)
    .mark('four-front', 2.75, 2.6, west, 0)
    .mark('hamster', 1.72, 1.0, north, 0)
    .mark('drawings', -2.32, 1.3, north, 0)
    .mark('toby-desk', 0.05, 6.55, 2.6, 0)
    .mark('window', 0.7, 7.45, south, 0)
    .mark('back-of-four', -4.0, 4.1, eastw, 0);
  m('office-door', 6.1, -4.0, north)
    .mark('office-door-out', 6.1, -2.4, north, 0)
    .mark('vale', 7.0, -4.85, north, 0)
    .mark('vale-by-door', 6.9, -4.15, eastw, 0)
    .mark('slips', 8.35, -4.85, north, 0)
    .mark('counter', 8.35, -4.85, north, 0)
    .mark('secretary', 7.35, -6.25, south, 0)
    .mark('secretary-desk', 7.35, -8.02, south, 0)
    .mark('behind-counter', 9.0, -6.4, west, 0)
    .mark('flap', 10.12, -5.5, north, 0)
    .mark('trouble', 5.44, -4.25, eastw, 0)
    .mark('wait-1', 8.2, -3.66, north, 0)
    .mark('wait-2', 8.75, -3.66, north, 0)
    .mark('mimeograph', 10.65, -8.35, eastw, 0)
    .mark('microphone', 7.95, -7.95, south, 0)
    .mark('side-door', 11.2, -7.6, eastw, 0)
    .mark('side-door-out', 13.1, -7.6, eastw, OUT);
  m('gym-door', -17.2, -1.6, west)
    .mark('locker-dez', -11.05, -2.35, north, 0)
    .mark('locker-36', -10.75, -2.35, north, 0)
    .mark('janitor', -9.35, -2.5, south, 0)
    .mark('fountain', -7.75, -2.45, north, 0)
    .mark('leaves', -6.15, -0.75, south, 0)
    .mark('trophies', -4, -2.35, north, 0)
    .mark('trophy', -2.62, N0 - 0.31, -0.95, 1.772)
    .mark('stairs', 0.3, -2.7, north, 0)
    .mark('hook-toby', -1.21, -0.85, south, 0)
    .mark('hooks', -1.2, -1.3, south, 0)
    .mark('bench', 8.85, -0.3, north, 0)
    .mark('bench-2', 9.5, -0.3, north, 0)
    .mark('porch', 13.2, -1.6, eastw, 0)
    .mark('front-door', PORCH - 0.8, -1.6, eastw, 0)
    .mark('steps', PORCH + 0.7, -1.6, eastw, 0)
    .mark('walk', 18.2, -1.6, eastw, OUT)
    .mark('bikes', 19.3, 2.3, south, OUT)
    .mark('bike', 19.3, 3.62, north, OUT)
    .mark('road', 24.2, -1.6, eastw, OUT + 0.02)
    .mark('flagpole', 18.9, 1.7, west, OUT)
    .mark('along-the-wall', 13.6, -5.4, south, OUT);
  TRAY_X.forEach((x, i) => m('tray-' + (i + 1), x, -4.86, north));
  /* the bottom of the last one, where nobody looks: a thing that can be found lies here */
  m('slip', TRAY_X[4], -5.5, 0, COUNTER.h + 0.018);
  // ---- air, steps, sound
  const zone = (n: string, box: [number, number, number, number], o: any = {}) => w.zone(n, box, { surf: 'tile', ...o });
  zone('yard', [E0 + 0.1, -14, 40, 12], { interior: false, amb: 'town', surf: 'grass' });
  zone('walk', [PORCH + 0.9, -3, 40, -0.2], { interior: false, amb: 'town', surf: 'road' });
  zone('porch', [E0 + 0.1, -3.4, PORCH + 0.9, 0.2], { amb: 'school' });
  zone('corridor', [W0 - 0.5, -8.2, E0 + 0.1, 0.1], { amb: 'school' });
  zone('office', [5, -9.1, 11.9, -3.3], { amb: 'office' });
  zone('six', [-17.7, 0.1, -8.7, 8.2], { amb: 'classroom', surf: 'wood' });
  zone('four', [-4.7, 0.1, 4.5, 8.2], { amb: 'classroom' });
  // ---- which part is drawn, and how bright the air in it is
  const AIR: Record<string, [number, string, string]> = {
    six: mon ? [1.0, '#dcd8c8', '#b89868'] : [0.2, '#8a98a8', '#6a5a50'],
    four: [mon ? 1.15 : 1.0, '#dcd4c0', '#c09a60'],
    office: [0.86, '#d0d4c8', '#a08c70'],
    corridor: [0.74, '#c6d2cc', '#8c9484'],
    porch: [1.0, '#d4d0c4', '#a89474'],
    yard: [mon ? 1.35 : 1.25, '#c0ccd4', '#8c7c58'],
    gym: [0.7, '#c0ccc8', '#a08860'],
  };
  const where = (p: THREE.Vector3) => {
    if (p.x < W0 - 0.1) return 'gym';
    if (p.x > E0 + 0.15) return p.x < PORCH && p.z < 0.1 && p.z > N0 - 0.1 ? 'porch' : 'yard';
    if (p.z > 8.1 || p.z < -9.2) return 'yard';
    if (p.z > 0.1) return p.x < -8.7 ? 'six' : p.x > -4.8 && p.x < 4.6 ? 'four' : 'corridor';
    return p.z < N0 - 0.1 && p.x > 4.9 ? 'office' : 'corridor';
  };
  const last = new THREE.Vector3(1e3, 0, 0),
    hs = new THREE.Color(),
    hg = new THREE.Color();
  let air = '',
    boost = 1;
  let kids: Kids;
  const late = (dt: number) => {
    const p = E.cam.position,
      jump = p.distanceTo(last) > 2.5;
    last.copy(p);
    air = where(p);
    for (const k in c.areas) for (const a of c.areas[k as AreaName]!) a.g.visible = a.see(p);
    for (const k in beams) for (const q of beams[k as AreaName]!) q.visible = c.areas[k as AreaName]![0].g.visible && (k !== 'corridor' || p.z < 0.2);
    kids.see();
    /* the shadows of the projector are only drawn again while somebody can see them */
    if (E.pool && w.key) E.pool.key.shadow.autoUpdate = c.areas.six![0].g.visible;
    /* a lamp in the next room does not shine through the wall */
    const near = air === 'porch' ? 'corridor' : air;
    for (const l of w.lights) {
      const t = l.tag;
      if (!t) continue;
      const q = c.areas[t as AreaName];
      l.noPool = !(
        t === near ||
        (q && q[0].g.visible && (t === 'corridor' || near === 'corridor') && Math.abs(l.p.x - p.x) < 7 && l.p.distanceTo(p) < 7.5)
      );
    }
    const h = E.pool?.hemi;
    if (!h) return;
    const [i, s, g] = AIR[air],
      f = (a: number, d: number) => (jump ? d : damp(a, d, 5, dt));
    h.intensity = f(h.intensity, i * boost);
    hs.set(s);
    hg.set(g);
    for (const k of ['r', 'g', 'b'] as const) {
      h.color[k] = f(h.color[k], hs[k]);
      h.groundColor[k] = f(h.groundColor[k], hg[k]);
    }
  };
  E.late.push(late);
  w.disposables.push({ dispose: () => void (E.late = E.late.filter((q) => q !== late)) });
  // ---- what makes a noise by itself, and what June would write on the tape
  if (six.strip) hums(w, 'projector', six.strip.lens, 'Projector, room six. It wants its beep');
  hums(w, 'radiator', V(-13, 0.4, 7.85), 'Radiator with mittens on. It knocks. Nobody answers');
  hums(w, 'radiator', V(WIN4[1], 0.35, 7.85), 'Radiator, fourth grade. Higher');
  hums(w, 'clock', V(4.98, 2.5, N0), 'The clock by the office. It is right twice a day and proud of it');
  if (four.hamster) hums(w, 'hamster', four.hamster.at, 'Lloyd. He is not going anywhere. He knows');
  w.build();
  kids = new Kids(c, { six: mon ? V(-16.2, 1.45, 2.6) : (six.strip?.at.clone() ?? V(-17.4, 1.6, 4.1)), four: V(4.1, 1.45, 4.4) });
  if (!v.includes('empty')) {
    kids.fill('six');
    kids.fill('four');
  }
  Object.assign(w.obj, {
    day,
    kids,
    doors: c.doors,
    strip: six.strip,
    hamster: four.hamster,
    office: off,
    ...hall,
    floor: wax,
    /** 1 is normal: turn the daylight in the room down and up again */
    light: (k: number) => (boost = k),
    /** somebody has fed the hamster, and written it down */
    fed: () => art.redo('log', art.logFed),
    /** the pieces of paper: redo('today', ...) changes one */
    art,
    ctx: c,
  });
  return w;
}
/** up there is high school. A landing, a tall window, and a chain with a sign on it */
function stairs(c: Ctx) {
  const { w, sh } = c,
    b = w.b,
    h = 5.2;
  sh.ns(-1.08, -8, N0 - 0.16, null, CORR, [], { h })
    .ns(1.68, -8, N0 - 0.16, CORR, null, [], { h })
    .ew(-8.08, -1, 1.6, null, CORR, [{ at: 0.3, w: 1.7, k: 'win', y0: 2.5, y1: 4.5, grid: [2, 4] }], { h });
  sh.ceil(-1.1, -8.1, 1.7, N0 - 0.1, mat('plaster', { bump: 0.4, key: 'school-wall' }), '#d8d4c4', h);
  b.use(mat('plaster', { bump: 0.4, key: 'school-wall' }), '#d8d0b8');
  b.quad([-1.1, 2.74, N0 - 0.17], [-1.1, h, N0 - 0.17], [1.7, h, N0 - 0.17], [1.7, 2.74, N0 - 0.17]);
  const n = 12,
    y1 = 1.75,
    z0 = -4,
    z1 = -6.75;
  for (let i = 0; i < n; i++) {
    const y = ((i + 1) * y1) / n,
      z = z0 + ((z1 - z0) * (i + 0.5)) / n;
    b.use(mat('concrete', { key: 'porchfloor' }), '#c8c0b0');
    b.box(-0.38, 0, z, 1.24, y - 0.02, (z0 - z1) / n + 0.002);
    b.use(T.pnt(), '#5a3a30');
    b.box(-0.38, y - 0.02, z + 0.012, 1.24, 0.02, (z0 - z1) / n + 0.024);
    /* and back over our heads */
    const Y = y1 + ((i + 1) * 1.55) / n;
    b.use(mat('concrete', { key: 'porchfloor' }), '#c8c0b0');
    b.box(1.0, Y - 0.24, z1 + ((z0 - z1) * (i + 0.5)) / n, 1.2, 0.24, (z0 - z1) / n + 0.002);
  }
  b.use(mat('concrete', { key: 'porchfloor' }), '#c8c0b0');
  b.box(0.3, y1 - 0.2, (z1 - 8) / 2, 2.6, 0.2, 8 + z1);
  b.use(T.pnt(), '#4a5a54');
  for (let i = 0; i <= n; i += 2) {
    const y = (i * y1) / n,
      z = z0 + ((z1 - z0) * i) / n;
    b.bar(0.27, y, z, 0.27, y + 0.86, z, 0.012, 5);
  }
  b.use(T.wd(), '#8a5a30');
  b.bar(0.27, 0.86, z0, 0.27, y1 + 0.86, z1, 0.028, 7);
  w.phys.box(0.3, N0 - 0.4, 2.6, 0.24, 0, 1.2, 0, { nocam: true });
  w.light(0.3, 3.4, -7.1, '#c8dae0', 7, 7, { tag: 'corridor', pri: 0.9 });
}

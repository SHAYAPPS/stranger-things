// The History Room: two rooms upstairs in the town hall, kept by Mrs. Kivela. Old Marrow, the way people who were not there remember it.
// 'thu': Thursday the 23rd of October 1986, late in the afternoon. 'after': a morning in November, when everything has been put right.
import * as THREE from 'three';
import { World } from '../core/world';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { motes } from '../gfx/fx';
import { damp, PI } from '../core/util';
import { A as sound } from '../core/audio';
import { E } from '../core/engine';
import { art as makeArt, book as bookPage, card, photoNamed } from './museum/art';
import { schoolroom } from './museum/class';
import { type Case, CASES, FACES } from './museum/cases';
import { BUCKET, DESK, east, PHOTO, ROPE } from './museum/east';
import { Glass, type Win } from './museum/glass';
import { A0, A1, type AreaName, B0, B1, CLASS, type Ctx, type Day, DEEP, DESKS, DOOR, FRONT, GAP, H, LONG, N0, S0, VALLEY, WIN } from './museum/plan';
import { LAND, outside, stairs } from './museum/stairs';
import { valley } from './museum/valley';
import { MAP, PEW, west } from './museum/west';
import { beam } from './school/beam';
import { hums } from './school/own';
import { type Hole, Shell, type Skin } from './school/shell';
import * as T from './school/stuff';
export { CASES, FACES, MOVED, WALL } from './museum/cases';
export type { Case } from './museum/cases';
export { museumCards, museumLife, museumRound, museumStaff, readCard } from './museum/life';
export function museum(v = 'thu') {
  const day: Day = v.startsWith('after') ? 'after' : 'thu',
    after = day === 'after',
    w = new World(0);
  w.name = 'museum';
  const dir = after ? [0.4, 0.4, 0.82] : [-0.82, 0.27, 0.5];
  w.env = {
    interior: true,
    sky: after
      ? {
          top: '#6a90b4',
          mid: '#b4ccd6',
          low: '#e8e2d0',
          cloud: 0.5,
          cloudCol: '#b8c4cc',
          cloudLit: '#fff6e4',
          sun: dir,
          sunCol: '#fff4dc',
          sunSize: 0.03,
        }
      : {
          top: '#5c7890',
          mid: '#c8a890',
          low: '#ffbe78',
          cloud: 0.55,
          cloudCol: '#9a8a90',
          cloudLit: '#ffd0a0',
          sun: dir,
          sunCol: '#ffc070',
          sunSize: 0.055,
        },
    fog: after ? { c: '#c4d0d4', sun: '#f4ecd8', d: 0.0035, max: 0.85 } : { c: '#d0a888', sun: '#ffcf94', d: 0.0045, max: 0.9 },
    sun: { c: after ? '#ffeccc' : '#ffcb92', i: after ? 4.4 : 5.2, dir },
    hemi: { s: '#d4c8b0', g: '#8a6c4c', i: 0.7 },
    env: 0.5,
    rim: '#3a3228',
    amb: 'museum',
    surface: 'planks',
    wind: 0.4,
    post: { exposure: 1.06, bloom: 0.5, sat: 1.03, shadow: '#7a7a78', high: '#a08a64', vig: 0.45 },
  } as any;
  w.phys.height = () => -3.2;
  w.phys.bounds = [-12.1, N0 + 0.05, LAND.x3 - 0.05, S0 - 0.05];
  const sh = new Shell(w, H, 0.2),
    art = makeArt(w, day),
    b = w.b,
    wins: Win[] = [
      ...WIN.a.map((x) => ({ k: 'z' as const, pos: S0, a: x - WIN.aw / 2, b: x + WIN.aw / 2, y0: WIN.y0, y1: WIN.y1, room: 0 as const })),
      ...WIN.b.map((x, i) => ({ k: 'z' as const, pos: S0, a: x - WIN.bw[i] / 2, b: x + WIN.bw[i] / 2, y0: WIN.y0, y1: WIN.y1, room: 1 as const })),
      { k: 'x', pos: B0, a: WIN.west - WIN.ww / 2, b: WIN.west + WIN.ww / 2, y0: WIN.y0, y1: WIN.y1, room: 1 },
    ],
    glass = new Glass(w, { z: CLASS.z, x0: CLASS.x0, y0: CLASS.y, x1: CLASS.x1, y1: CLASS.h }, wins);
  if (after) glass.sky('#f4ecd8', 3.4, '#c8d8e4', 2.8);
  const c: Ctx = {
    w,
    sh,
    art,
    day,
    glass,
    areas: {},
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
      for (const o of own) g.add(o);
      (c.areas[n] ??= []).push({ g, see });
    },
  };
  // ---- floor: wide boards, and a runner from the door to the other door
  const boards = mat('plank', { rough: 0.9, key: 'museum-floor' });
  sh.floor(B0 - 0.2, N0, A1 + 0.2, S0, boards, '#c4ac90', 0, false);
  w.phys.box((B0 + A1) / 2, 0, A1 - B0 + 0.4, S0 - N0 + 0.2, -0.3, 0);
  const run = mat('carpet', { rough: 1, key: 'museum-runner' });
  b.cast = false;
  for (const [x0, x1, z0, z1] of [
    [B0 + 0.35, A1 - 0.05, 1.86, 2.62],
    [A1 - 1.35, A1 - 0.05, 0.95, 1.86],
  ]) {
    b.use(run, '#8a3a34');
    b.quad([x0, 0.005, z1], [x1, 0.005, z1], [x1, 0.005, z0], [x0, 0.005, z0]);
  }
  b.use(run, '#c8a45c');
  for (const [x0, x1, z] of [
    [B0 + 0.35, A1 - 0.05, 2.555],
    [B0 + 0.35, A1 - 1.35, 1.9],
  ])
    b.quad([x0, 0.0065, z + 0.025], [x1, 0.0065, z + 0.025], [x1, 0.0065, z], [x0, 0.0065, z]);
  b.cast = true;
  sh.ceil(B0 - 0.1, N0 - 0.1, A1 + 0.1, S0 + 0.1, mat('plaster', { bump: 0.4, key: 'school-wall' }), '#d8ccb0');
  // ---- walls: panelling from 1964 below, sackcloth from the same week above
  const sack = mat('fabric', { rough: 1, bump: 1.4, key: 'museum-sack' }),
    panel = mat('panel', { rough: 0.75, key: 'museum-panel' }),
    skin = (col: string): Skin => ({ c: col, m: sack, low: '#e0b88c', lm: panel, lh: 1.0, cap: '#54381f', base: '#3a2416' }),
    A = skin('#d6b880'),
    B = skin('#a2b4a4'),
    hall: Skin = { c: '#d8ccb0', m: mat('plaster', { bump: 0.4, key: 'school-wall' }), low: '#6a7a5c', lh: 1.1, cap: '#4a3a28', base: '#3a2416' },
    brick: Skin = { c: '#c8a890', m: mat('brick'), base: null },
    win = (x: number, W: number): Hole => ({
      at: x,
      w: W,
      k: 'win',
      y0: WIN.y0,
      y1: WIN.y1,
      grid: [2, 3],
      trim: '#5c3a20',
      bars: '#c8bc9c',
      sill: [0.06, 0.13],
    }),
    winS = (x: number, W: number): Hole => ({ ...win(x, W), sill: [0.06, 0.13] });
  sh.ew(N0 - 0.1, B0 - 0.2, B1, null, B)
    .ew(N0 - 0.1, B1, A1 + 0.2, null, A)
    .ew(
      S0 + 0.1,
      B0 - 0.2,
      B1,
      B,
      brick,
      WIN.b.map((x, i) => winS(x, WIN.bw[i])),
    )
    .ew(
      S0 + 0.1,
      B1,
      A1 + 0.2,
      A,
      brick,
      WIN.a.map((x) => winS(x, WIN.aw)),
    )
    .ns(B0 - 0.1, N0, S0, brick, B, [win(WIN.west, WIN.ww), { at: DEEP.z, w: DEEP.w, k: 'door', y1: DEEP.h, trim: '#5c3a20' }])
    .ns(A0 - 0.1, N0, S0, B, A, [{ at: GAP.z, w: GAP.w, k: 'gap', y1: GAP.h, trim: '#5c3a20' }])
    .ns(A1 + 0.1, N0, S0, A, hall, [{ at: DOOR.z, w: DOOR.w, k: 'door', y1: DOOR.h, trim: '#5c3a20' }]);
  /* the frame of the passage */
  b.use(T.wd(), '#5c3a20');
  for (const s of [1, -1]) {
    for (const z of [GAP.z - GAP.w / 2 - 0.05, GAP.z + GAP.w / 2 + 0.05]) b.box(A0 - 0.1 + s * 0.112, 0, z, 0.024, GAP.h, 0.1);
    b.box(A0 - 0.1 + s * 0.112, GAP.h, GAP.z, 0.024, 0.12, GAP.w + 0.24);
  }
  // ---- the stairwell
  const { x0: lx0, x3: lx3, z0: lz0, z1: lz1 } = LAND,
    deep = 3.1 + H;
  sh.ew(lz0 - 0.1, lx0, lx3 + 0.2, null, hall, [], { y: -3.1, h: deep })
    .ew(lz1 + 0.1, lx0, lx3 + 0.2, hall, brick, [], { y: -3.1, h: deep })
    .ns(
      lx3 + 0.1,
      lz0,
      lz1,
      hall,
      brick,
      [{ at: 1.55, w: 1.7, k: 'win', y0: 2.5, y1: 5.6, grid: [2, 4], trim: '#5c3a20', bars: '#c8bc9c', sill: [0.12, 0.1] }],
      { y: -3.1, h: deep },
    )
    .ceil(lx0 - 0.1, lz0 - 0.1, lx3 + 0.2, lz1 + 0.1, mat('plaster', { bump: 0.4, key: 'school-wall' }), '#d8ccb0', H);
  b.use(mat('plaster', { bump: 0.4, key: 'school-wall' }), '#5a5040');
  b.quad([lx0, -3.1, lz1], [lx0, -3.1, lz0], [lx0, -0.3, lz0], [lx0, -0.3, lz1]);
  stairs(c);
  outside(c);
  // ---- blinds, pulled down as far as they go
  b.use(T.cloth(), '#e4d4a4');
  const blind = (W: number, L: number, f: () => void) => {
    f();
    b.box(0, WIN.y1 - 0.05, 0, W - 0.04, 0.045, 0.045, { r: 0.02 });
    b.box(0, WIN.y1 - L, -0.012, W - 0.07, L - 0.03, 0.004);
    b.box(0, WIN.y1 - L - 0.014, -0.012, W - 0.07, 0.02, 0.014, { r: 0.006 });
    b.bar(0.05, WIN.y1 - L - 0.01, -0.01, 0.05, WIN.y1 - L - 0.13, -0.01, 0.0016, 4);
    b.pop();
  };
  WIN.a.forEach((x, i) =>
    blind(WIN.aw, [0.3, 0.42][i], () =>
      b
        .push()
        .t(x, 0, S0 + 0.05)
        .ry(PI),
    ),
  );
  WIN.b.forEach((x, i) =>
    blind(WIN.bw[i], [0.36, 0.28][i], () =>
      b
        .push()
        .t(x, 0, S0 + 0.05)
        .ry(PI),
    ),
  );
  blind(WIN.ww, 0.24, () =>
    b
      .push()
      .t(B0 - 0.05, 0, WIN.west)
      .ry(PI / 2),
  );
  // ---- what is in it
  const model = valley(c),
    e = east(c),
    q = west(c, e.lens, e.strip),
    cls = schoolroom(c);
  /* the sun never gets to the back of the first room, and to the valley only in November: what stands there throws no shadow */
  for (const a of [...c.areas.north!, ...(after ? [] : [c.areas.a![0]])]) a.g.traverse((o) => void (o.castShadow = false));
  // ---- light you can see
  const D = new THREE.Vector3(-dir[0], -dir[1], -dir[2]).normalize(),
    V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
    sunC = after ? '#ffe8c4' : '#ffc284',
    pane = (list: [number, number, number][]) =>
      `float s=0.,u;${list.map(([a, W, top]) => `u=(q.x-${a.toFixed(3)})/${W.toFixed(3)};if(u>0.&&u<1.)s=max(s,bar(u,2.,.016)*smoothstep(0.,.03,u)*smoothstep(1.,.97,u)*step(q.y,${top.toFixed(3)}));`).join('')}return s*bar(p.y,3.,.018);`,
    hW = WIN.y1 - WIN.y0,
    beams: [AreaName, THREE.Mesh][] = [
      [
        'a',
        beam(w, {
          o: V(WIN.a[0] - WIN.aw / 2, WIN.y0, S0),
          a: V(WIN.a[1] - WIN.a[0] + WIN.aw, 0, 0),
          b: V(0, hW, 0),
          d: D.clone().multiplyScalar(8),
          c: sunC,
          i: after ? 0.24 : 0.34,
          mask: pane([
            [0, WIN.aw, hW - 0.3],
            [WIN.a[1] - WIN.a[0], WIN.aw, hW - 0.42],
          ]),
          room: [A0, 0, N0, A1, H, S0],
        }),
      ],
      [
        'b',
        beam(w, {
          o: V(WIN.b[0] - WIN.bw[0] / 2, WIN.y0, S0),
          a: V(WIN.b[1] - WIN.b[0] + (WIN.bw[0] + WIN.bw[1]) / 2, 0, 0),
          b: V(0, hW, 0),
          d: D.clone().multiplyScalar(7),
          c: sunC,
          i: after ? 0.24 : 0.3,
          mask: pane([
            [0, WIN.bw[0], hW - 0.36],
            [WIN.b[1] - WIN.b[0] + (WIN.bw[0] - WIN.bw[1]) / 2, WIN.bw[1], hW - 0.28],
          ]),
          room: [B0, 0, CLASS.z, B1, H, S0],
        }),
      ],
    ];
  if (!after)
    beams.push([
      'b',
      beam(w, {
        o: V(B0, WIN.y0, WIN.west + WIN.ww / 2),
        a: V(0, 0, -WIN.ww),
        b: V(0, hW, 0),
        d: D.clone().multiplyScalar(6.5),
        c: sunC,
        i: 0.42,
        mask: pane([[0, WIN.ww, hW - 0.24]]),
        room: [B0, 0, CLASS.z, B1, H, S0],
      }),
    ]);
  const dust = motes(Math.round(150 * Math.min(1, E.q.dens)), [7, 3, 6], {
    c: after ? '#fff4dc' : '#ffd8a0',
    size: 0.014,
    vel: [0.01, -0.008, 0.012],
    swirl: 0.35,
    add: true,
    op: 0.5,
  });
  w.scene.add(dust);
  // ---- marks
  const m = (n: string, x: number, z: number, yaw = 0, y = 0) => w.mark(n, x, z, yaw, y),
    eastw = PI / 2,
    westw = -PI / 2,
    south = 0,
    north = PI;
  m('start', 10.0, 1.62, westw)
    .mark('landing', 9.95, 1.35, westw, 0)
    .mark('stairs', 11.95, 2.4, westw, -0.78)
    .mark('stairs-low', 13.95, 2.0, westw, LAND.mid)
    .mark('door', 8.45, 1.35, westw, 0)
    .mark('door-out', 9.7, 1.35, eastw, 0);
  for (const k of CASES) m('case-' + k.id, k.stand[0], k.stand[1], Math.atan2(k.at[0] - k.stand[0], k.at[2] - k.stand[1]));
  m('cases', LONG.x, -2.05, north)
    .mark('kitchen', 1.75, -1.42, north, 0)
    .mark('shop', 7.9, -1.6, north, 0)
    .mark('till', 8.38, -1.72, north, 0)
    .mark('rope', ROPE.x, ROPE.z + 0.52, north, 0)
    .mark('bucket', BUCKET.x, BUCKET.z + 0.7, north, 0)
    .mark('valley', VALLEY.x, 1.5, north, 0)
    .mark('valley-back', VALLEY.x - 0.3, -0.92, south, 0)
    .mark('wheel', 5.0, VALLEY.z, westw, 0)
    .mark('photo', 1.12, PHOTO.z, westw, 0)
    .mark('visitor', DESK.x - 0.36, 2.28, south, 0)
    .mark('desk-front', DESK.x + 0.25, 2.2, south, 0)
    .mark('kivela', DESK.x + 0.05, 3.45, north, 0)
    .mark('kivela-side', 8.72, 2.72, westw, 0)
    .mark('kivela-door', 8.55, 2.1, -2.2, 0)
    .mark('typewriter', DESK.x + 0.17, 2.28, south, 0)
    .mark('pumpkin', DESK.x - 0.1, 2.2, south, 0)
    .mark('ribbon', DESK.x - 0.1, S0 - 0.008, north, e.pumpkin.behind.y)
    .mark('window', 2.6, 3.2, south, 0)
    .mark('lamp', model.lamp.x, model.lamp.z, 0, model.lamp.y)
    .mark('passage', -0.1, 2.05, westw, 0);
  m('map', MAP.x, 2.86, south)
    .mark('label', FRONT.x, -0.26, north, 0)
    .mark('glass', -3.0, -0.72, north, 0)
    .mark('girl', FRONT.x, -1.85, south, CLASS.y)
    .mark('girl-in', FRONT.x, -1.55, north, CLASS.y)
    .mark('case-door', FRONT.x, -0.75, north, 0)
    .mark('seat-wren', DESKS[1][0], DESKS[1][1], south, CLASS.y)
    .mark('teacher', FRONT.x, -3.1, south, CLASS.y)
    .mark('button', FRONT.x + FRONT.w / 2 + 0.05, -0.62, north, 0)
    .mark('dust-wren', -3.86, -1.0, 3.72, 0)
    .mark('pew', PEW.x - 0.02, PEW.z + 0.38, westw, 0)
    .mark('pew-2', PEW.x - 0.02, PEW.z - 0.36, westw, 0)
    .mark('coats', -1.1, -2.65, north, 0)
    .mark('mirror', -0.95, -2.6, eastw, 0)
    .mark('notice', -0.8, 2.95, south, 0)
    .mark('chair', -6.65, 2.95, -0.75, 0)
    .mark('window-west', -6.95, 0.75, westw, 0)
    .mark('archive-door', -6.95, DEEP.z, westw, 0)
    .mark('archive-stairs', -8.9, DEEP.z, westw, -0.95)
    .mark('archive-down', q.archive.x1 - 0.6, DEEP.z, westw, q.archive.low);
  /* the way she goes with the duster: from the desk past everything to the children */
  (
    [
      [6.9, 2.24, -1.7],
      [6.15, 2.2, north],
      [5.05, 2.4, south],
      [3.6, 1.4, north],
      [1.55, 0.95, -2.2],
      [-1.15, 0.6, 2.4],
      [-3.1, -0.62, north],
      [-5.9, -0.62, north],
    ] as [number, number, number][]
  ).forEach(([x, z, y], i) => m('dust-' + (i + 1), x, z, y));
  m('cam-door', 8.6, 0.2, -2.0, 1.7)
    .mark('cam-room', 0.6, 3.3, 1.9, 1.75)
    .mark('cam-glass', -1.4, 2.6, -2.3, 1.6)
    .mark('cam-label', -5.6, 0.5, 2.6, 1.35)
    .mark('cam-inside', -5.0, -3.0, 0.35, 1.5);
  // ---- air, steps, sound
  w.zone('stairs', [9.1, -0.3, 15, 3.4], { amb: 'museum', surf: 'stairs' });
  w.zone('a', [-0.1, N0 - 0.2, 9.1, S0 + 0.2], { amb: 'museum', surf: 'planks' });
  w.zone('b', [B0 - 0.1, N0 - 0.2, -0.1, S0 + 0.2], { amb: 'museum', surf: 'planks' });
  w.zone('runner', [B0 + 0.35, 1.86, A1, 2.62], { amb: 'museum', surf: 'carpet' });
  w.zone('deep', [-12.5, 1.9, B0 - 0.1, 3.2], { amb: 'archive', surf: 'stone' });
  const AIR: Record<string, [number, string, string]> = after
      ? { a: [1.0, '#dcd8cc', '#a88860'], b: [0.92, '#d4d8d0', '#988468'], stairs: [1.0, '#d4dce0', '#9a8c74'], deep: [0.3, '#a8a08c', '#5a4a38'] }
      : {
          a: [0.95, '#dcd0b8', '#94805f'],
          b: [0.82, '#ccc8ba', '#84755e'],
          stairs: [0.92, '#c4d0d8', '#8c8070'],
          deep: [0.28, '#a8a08c', '#5a4a38'],
        },
    where = (p: THREE.Vector3) => (p.x < B0 - 0.1 ? 'deep' : p.x > A1 + 0.1 ? 'stairs' : p.x > -0.1 ? 'a' : 'b'),
    last = V(1e3, 0, 0),
    hs = new THREE.Color(),
    hg = new THREE.Color();
  let air = 'a',
    boost = 1;
  const late = (dt: number) => {
    const p = E.cam.position,
      jump = p.distanceTo(last) > 2.5;
    last.copy(p);
    air = where(p);
    for (const k in c.areas) for (const a of c.areas[k as AreaName]!) a.g.visible = a.see(p);
    for (const [k, o] of beams) o.visible = k === 'a' ? p.x > -3 && p.x < 9.4 : p.x < 4 && p.x > B0 - 0.2;
    dust.visible = air === 'a' || air === 'b';
    /* a lamp in the next room does not shine through the wall */
    const gap = p.z > 0.2 && p.x > -4.5 && p.x < 4.5;
    for (const l of w.lights) {
      const t = l.tag;
      if (!t) continue;
      l.noPool = !(
        t === air ||
        (t === 'case' && air !== 'stairs' && (air === 'b' || gap)) ||
        ((t === 'a' || t === 'b') && (air === 'a' || air === 'b') && gap) ||
        (t === 'a' && air === 'stairs' && p.x < 11 && l.p.x > 5) ||
        (t === 'stairs' && air === 'a' && p.x > 6.5) ||
        (t === 'deep' && p.x < -5 && p.z > 0.5)
      );
    }
    const h = E.pool?.hemi;
    if (h) {
      const [i, s, g] = AIR[air],
        f = (a: number, d: number) => (jump ? d : damp(a, d, 5, dt));
      h.intensity = f(h.intensity, i * boost);
      hs.set(s);
      hg.set(g);
      for (const k of ['r', 'g', 'b'] as const) {
        h.color[k] = f(h.color[k], hs[k]);
        h.groundColor[k] = f(h.groundColor[k], hg[k]);
      }
    }
    if (air === 'b' || (air === 'a' && p.x < 3)) glass.update();
  };
  E.late.push(late);
  w.disposables.push({ dispose: () => void (E.late = E.late.filter((k) => k !== late)) });
  // ---- what makes a noise by itself, and what June would write on the tape
  hums(w, 'radiator', V(WIN.a[0], 0.4, S0 - 0.14), 'Town hall radiator. Older than Mrs. Kivela');
  hums(w, 'radiator', V(B0 + 0.14, 0.4, WIN.west), 'The other one. They take turns');
  if (e.drip.on) e.drip.cb = () => sound.sfx('drip', { p: e.drip.at, v: 0.5 });
  w.build();
  glass.skip = [
    ...(c.areas.case || []).slice(1).map((a) => a.g),
    ...(c.areas.north || []).map((a) => a.g),
    ...(c.areas.stairs || []).map((a) => a.g),
    cls.bell,
    cls.seat,
  ];
  // ---- the cards: what each of them says now
  const says = new Map<string, string[]>(CASES.map((k) => [k.id, after ? k.right : k.wrong])),
    ink = (id: string) => art.redo('c:' + id, card(says.get(id)!, { px: 25, seed: CASES.findIndex((k) => k.id === id) + 2 })),
    good = (k: Case) => says.get(k.id)!.join() === k.right.join();
  const cards = {
    /** what the card at a case says */
    get: (id: string) => says.get(id)!,
    /** type a new one */
    set(id: string, lines: string[]) {
      says.set(id, lines);
      ink(id);
    },
    /** two cards change places */
    swap(a: string, d: string) {
      const t = says.get(a)!;
      says.set(a, says.get(d)!);
      says.set(d, t);
      ink(a);
      ink(d);
    },
    /** put it right: one, or the four in the long case, or 'all' */
    fix(...ids: string[]) {
      const l = ids.includes('all') ? CASES.map((k) => k.id) : ids.length ? ids : CASES.filter((k) => k.swap).map((k) => k.id);
      for (const id of l) {
        const k = CASES.find((z) => z.id === id)!;
        if (good(k)) continue;
        says.set(id, k.right);
        ink(id);
      }
    },
    /** how many cards are right */
    get right() {
      return CASES.filter(good).length;
    },
    ok: (id: string) => good(CASES.find((k) => k.id === id)!),
  };
  const pW = PHOTO.w,
    pH = pW / art.ratio('class');
  Object.assign(w.obj, {
    day,
    cases: CASES,
    cards,
    school: cls,
    lake: model,
    rope: e.rope,
    till: e.till,
    type: e.type,
    drip: e.drip,
    duster: e.duster,
    /** `want = 1` lifts the photograph of the pumpkin off the wall; what hangs behind it hangs at the mark `ribbon` */
    pumpkin: e.pumpkin,
    /** the middle of the map, and the place on it that says Calloway */
    mapAt: V(MAP.x, MAP.y, S0 - 0.012),
    mapHome: V(MAP.x - 0.17 * MAP.w, MAP.y - 0.095 * (MAP.w / art.ratio('map')), S0 - 0.012),
    archive: q.archive,
    photo: {
      /** where a face hangs on the wall: 0 to 12, from left to right, back row first. Number `MOVED` has no name */
      face: (i: number) => V(0.03, PHOTO.y + (0.5 - FACES[i].v) * pH, PHOTO.z - (FACES[i].u - 0.5) * pW),
      at: V(0.03, PHOTO.y, PHOTO.z),
      card: V(0.03, PHOTO.y - pH / 2 - 0.16, PHOTO.z),
      /** write the thirteenth name into the caption */
      name: (n: string) => art.redo('w:photo', card(photoNamed(n), { px: 22, left: true, seed: 5 })),
    },
    book: {
      at: V(DESK.x - 0.36, 0.79, DESK.z - 0.12),
      /** the last line in the visitors' book */
      sign: (n: string | null) => art.redo('book', bookPage(n)),
    },
    /**
     * for `HoldStill`: put the girl on the mark `girl`, then `new HoldStill(s, { reader, keeper, ...w.obj.hold })`. He comes from the map,
     * reads the card on the door, and goes home
     */
    hold: {
      at: 'label',
      from: 'map',
      to: 'door-out',
      dustAt: 'dust-wren',
      door: cls.door,
      /** the one on the teacher's stool: it is gone from there as long as she holds one */
      bell: cls.bell,
      others: cls.heads,
      /** from her nose to the glass */
      glass: 0.51,
      label: [
        '"A schoolroom in Old Marrow, the spring of 1951."',
        '"The bell is real. The children are plaster."',
        '"Three pupils, waiting for their teacher."',
      ],
    },
    lamps: {
      /** both rooms; the left switch works */
      set(on: boolean) {
        for (const l of [...e.lamps, q.lamp]) l.on = on;
        e.lens.color.set('#ffe2b8').multiplyScalar(on ? 1.35 : 0.16);
        [...e.lamps, q.lamp].forEach((l, i) => glass.lamp(i, l.p.x, 2.5, l.p.z, on ? 1 : 0));
      },
    },
    /** 1 is normal: turn the daylight in the rooms down and up again */
    light: (k: number) => (boost = k),
    glass,
    art,
    ctx: c,
  });
  return w;
}

// WMRW 1310, thirteen-ten on your dial. One long brick building at the edge of the bluff: lobby, studio, live room, records, transmitter.
// Bert Rautio has the days. Vic has the nights, and by now most of her life is in here.
import * as THREE from 'three';
import { World, Env } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { motes, mist, halo } from '../../gfx/fx';
import { lake } from '../../gfx/sky';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import * as N from '../../kit/int';
import { board, F, fit, paint } from '../../kit/signs';
import { glowsOf } from '../../kit/glows';
import { carBody, parkedCar } from '../../kit/cars';
import { Builder } from '../../gfx/builder';
import { tower } from '../town';
import { E } from '../../core/engine';
import { C, clamp, damp, noise2, PI, rng, TAU, V, smooth } from '../../core/util';
import {
  air,
  aluM,
  chromeM,
  clothLamp,
  clothM,
  darkM,
  Dials,
  farLamps,
  finish,
  leaf,
  Leds,
  metalM,
  pack,
  paintM,
  paneM,
  Paper,
  part,
  Plan,
  row,
  shelving,
  tubes,
  voiceAt,
  wire,
  woodM,
} from '../works/kit';
import * as Q from '../works/props';
import { Board, DIVIDERS, sheets, type Mood } from './paper';
export { chalk } from './paper';
export { chalkRule, stationLife } from './life';
/** night: Tuesday. day: Wednesday. sat: Saturday afternoon, two years to the day. final: the hour that happens twice. after: the Friday when everybody is home */
export type StationV = Mood;
const nightSky = {
  top: '#0a1226',
  mid: '#1a2844',
  low: '#33405c',
  stars: 0.6,
  cloud: 0.5,
  cloudCol: '#141c2e',
  cloudLit: '#343c58',
  moon: [0.5, 0.4, 0.75],
  moonI: 0.9,
};
/** cold outside, not in */
const out = (cold: number) => air({ cold: (p) => (Math.abs(p.x) > 7 || Math.abs(p.z) > 4.6 ? cold : 0), floors: [0] });
const NIGHT: Env = {
  ...out(0.8),
  interior: true,
  sky: nightSky,
  fog: { c: '#1a2438', sun: '#2c3a54', d: 0.006, max: 0.93 },
  sun: { c: '#8fb0e8', i: 1.3, dir: [0.45, 0.55, 0.7] },
  hemi: { s: '#5c6488', g: '#4a3a30', i: 0.95 },
  env: 0.5,
  wind: 0.7,
  rim: '#3a4060',
  amb: 'station',
  post: { stock: 'works', exposure: 1.2, bloom: 0.55, sat: 1.04, shadow: '#6e7890', high: '#928270', vig: 0.5 },
};
const ENV: Record<StationV, Env> = {
  night: NIGHT,
  after: { ...NIGHT, sky: { ...nightSky, stars: 1, cloud: 0.15 }, wind: 0.4 },
  final: {
    ...out(1),
    interior: true,
    sky: nightSky,
    fog: { c: '#141c2e', sun: '#2c3a54', d: 0.007, max: 0.95 },
    sun: { c: '#9cbcf0', i: 2.0, dir: [0.45, 0.55, 0.7] },
    hemi: { s: '#4c5c84', g: '#2c2a30', i: 1.35 },
    env: 0.6,
    wind: 1.3,
    rim: '#3a4c70',
    amb: 'station',
    post: { stock: 'works', exposure: 1.25, bloom: 0.55, sat: 1.0, shadow: '#6a7694', high: '#908270', vig: 0.52 },
  },
  day: {
    ...out(0),
    interior: true,
    sky: { top: '#7a8c9a', mid: '#b4bcbc', low: '#dcd0b8', cloud: 1, cloudCol: '#8c9698', cloudLit: '#e0dccc' },
    fog: { c: '#a8b0ae', d: 0.005, max: 0.9 },
    sun: { c: '#ffe8c8', i: 2.6, dir: [-0.5, 0.55, 0.72] },
    hemi: { s: '#b8c4cc', g: '#8a7458', i: 1.1 },
    env: 0.55,
    wind: 0.9,
    rim: '#3a3830',
    amb: 'station',
    post: { stock: 'works', exposure: 0.95, bloom: 0.42, sat: 1.0, shadow: '#7a8288', high: '#908470', vig: 0.42 },
  },
  sat: {
    ...out(0),
    interior: true,
    sky: { top: '#5a7c9c', mid: '#b8c0b4', low: '#f2cf98', cloud: 0.55, cloudCol: '#a89c90', cloudLit: '#ffe4b8' },
    fog: { c: '#c0b8a0', sun: '#ffd8a0', d: 0.0045, max: 0.88 },
    sun: { c: '#ffcf96', i: 4.2, dir: [-0.36, 0.33, 0.86] },
    hemi: { s: '#a8b4c0', g: '#9a7a54', i: 0.86 },
    env: 0.5,
    wind: 0.6,
    rim: '#4a3c28',
    amb: 'station',
    post: { stock: 'works', exposure: 0.95, bloom: 0.5, sat: 1.06, shadow: '#77808c', high: '#988262', vig: 0.44 },
  },
};
/** The booth window looks out (+z) at the car park, its two lamps, and the lake behind them. */
export function station(v: StationV): World {
  const w = new World(0),
    b = w.b,
    r = rng(1310),
    H = 2.75;
  w.name = 'station';
  w.env = ENV[v];
  const nt = v === 'night' || v === 'final' || v === 'after',
    on = v === 'night' || v === 'after';
  const gy = -0.16;
  w.phys.height = (x, z) =>
    Math.abs(x) < 7.2 && Math.abs(z) < 4.7
      ? -0.6
      : gy +
        smooth(24, 60, z) * -5 +
        smooth(86, 100, z) * -2.4 +
        smooth(-8, -30, z) * 2 +
        (Math.abs(x) > 22 ? (Math.abs(x) - 22) * 0.12 * smooth(110, 60, z) : 0);
  w.phys.bounds = [-19, -11, 19, 24];
  w.surf = (x, z) => (z > 4.6 ? 'road' : z < -4.6 ? 'gravel' : x > -0.6 && z < -1 ? 'tile' : x < -2.4 && z > 0.4 ? 'tile' : 'carpet');
  const L = new Leds(),
    D = new Dials(w),
    P = new Paper('station-' + v, 1024, sheets(v)),
    plan = new Plan(w);
  Object.assign(w.obj, { leds: L, dials: D, paper: P, plan, v });
  plan
    .room('lobby', -7, 0.4, -2.4, 4.6)
    .room('studio', -2.4, 0.4, 2.4, 4.6)
    .room('live', 2.4, 0.4, 7, 4.6)
    .room('hall', -7, -1, 7, 0.4)
    .room('lib', -7, -4.6, -0.6, -1)
    .room('rack', -0.6, -4.6, 7, -1);
  // ------------------------------------------------------------ the building
  const pan = mat('panel', { rough: 0.8, bump: 0.5 }),
    pl = mat('plaster', { bump: 0.22 }),
    brk = mat('brick'),
    acou = mat(null, {
      rough: 1,
      key: 'acou',
      map: paint('acou', 256, 256, (g, a) => {
        g.fillStyle = '#c0a884';
        g.fillRect(0, 0, a, a);
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 16; j++) {
            g.fillStyle = 'rgba(60,42,24,.55)';
            g.beginPath();
            g.arc(8 + i * 16, 8 + j * 16, 2.6, 0, 7);
            g.fill();
          }
        g.strokeStyle = 'rgba(60,42,24,.5)';
        g.lineWidth = 3;
        g.strokeRect(0, 0, a, a);
      }),
    });
  (acou as any).map.wrapS = (acou as any).map.wrapT = THREE.RepeatWrapping;
  (acou as any).map.repeat.set(1.6, 1.6);
  const tr = '#d8ccb0',
    BR = '#e0c8b0',
    PN = '#c89a6a',
    PH = '#d8b088',
    LB = '#e0d4b8';
  N.floor(w, -7, 0.4, -2.4, 4.6, 0, mat('lino'), '#b8a888');
  N.floor(w, -2.4, 0.4, 2.4, 4.6, 0, mat('carpet'), '#7a4a3a');
  N.floor(w, 2.4, 0.4, 7, 4.6, 0, mat('carpet'), '#5a6a5a');
  N.floor(w, -7, -1, 7, 0.4, 0, mat('lino'), '#a89878');
  N.floor(w, -7, -4.6, -0.6, -1, 0, mat('carpet'), '#6a5a4a');
  N.floor(w, -0.6, -4.6, 7, -1, 0, mat('concrete', { bump: 0.5 }), '#c8c0b0');
  N.ceil(w, -7, -4.6, 7, 4.6, H, mat('ceiling', { bump: 0.35 }), nt ? '#c8c0b0' : '#e8e0d0');
  /* the roof itself, a hand above the ceiling: without it a line of sun or moon runs along the top of every wall */
  N.ceil(w, -7.1, -4.7, 7.1, 4.7, H + 0.22, paintM(), '#14120f');
  N.wall(w, 7, 4.6, 2.4, 4.6, H, { in_: pan, ic: PN, out: brk, oc: BR, trim: tr, ops: [{ u: 2.3, w: 2.1, k: 'win', y0: 0.95, y1: 2.1 }] });
  N.wall(w, 2.4, 4.6, -2.4, 4.6, H, { in_: acou, ic: '#ffffff', out: brk, oc: BR, trim: tr, ops: [{ u: 2.4, w: 3.7, k: 'win', y0: 1.02, y1: 2.2 }] });
  N.wall(w, -2.4, 4.6, -7, 4.6, H, {
    in_: pl,
    ic: LB,
    out: brk,
    oc: BR,
    trim: tr,
    ops: [
      { u: 1.3, w: 1.2, k: 'win', cur: '#c8602f' },
      { u: 3.2, w: 0.96, k: 'door' },
    ],
  });
  N.wall(w, -7, 4.6, -7, -4.6, H, { in_: pl, ic: LB, out: brk, oc: BR, ops: [{ u: 2.2, w: 1.3, k: 'win' }] });
  N.wall(w, 7, -4.6, 7, 4.6, H, { in_: pan, ic: PN, out: brk, oc: BR, ops: [{ u: 6.6, w: 1.4, k: 'win' }] });
  N.wall(w, -7, -4.6, 7, -4.6, H, { in_: pl, ic: '#c8c4b0', out: brk, oc: BR, ops: [{ u: 12.2, w: 0.94, k: 'door' }] });
  N.wall(w, -7, 0.4, -2.4, 0.4, H, { in_: pl, ic: LB, out: pan, oc: PH, ops: [{ u: 2.6, w: 1.5, k: 'arch', y1: 2.15 }] });
  N.wall(w, -2.4, 0.4, 2.4, 0.4, H, { in_: acou, out: pan, oc: PH, ops: [{ u: 1.0, w: 0.94, k: 'door' }] });
  N.wall(w, 2.4, 0.4, 7, 0.4, H, { in_: pan, ic: PN, out: pan, oc: PH, ops: [{ u: 1.2, w: 0.94, k: 'door' }] });
  N.wall(w, -7, -1, -0.6, -1, H, { in_: pan, ic: PH, out: pl, oc: '#d0c8b0', ops: [{ u: 3.6, w: 0.94, k: 'door' }] });
  N.wall(w, -0.6, -1, 7, -1, H, { in_: pan, ic: PH, out: pl, oc: '#b8bcae', ops: [{ u: 2.0, w: 0.94, k: 'door' }] });
  N.wall(w, -2.4, 4.6, -2.4, 0.4, H, { in_: acou, out: pl, oc: LB });
  N.wall(w, 2.4, 4.6, 2.4, 0.4, H, { in_: pan, ic: PN, out: acou, oc: '#ffffff', ops: [{ u: 1.75, w: 1.9, k: 'win', y0: 1.05, y1: 2.0 }] });
  N.wall(w, -0.6, -1, -0.6, -4.6, H, { in_: pl, ic: '#b8bcae', out: pl, oc: '#d0c8b0' });
  // ------------------------------------------------------------ doors. All of them swing, all of them stand open until somebody shuts one
  const dr = {
    front: leaf(w, -5.6, 0, 4.6, 0, { col: '#8c2f24', dir: 1, more: (q) => P.pic(q, 'hours', 0.44, 1.5, 0.012, 0.24) }),
    back: leaf(w, 5.2, 0, -4.6, 0, { steel: true, col: '#5a6a5e', dir: 1, pane: null }),
    studio: leaf(w, -1.4, 0, 0.4, 0, { col: '#a8743e', dir: -1, pane: [1.02, 1.84, 0.12] }),
    live: leaf(w, 3.6, 0, 0.4, PI, { col: '#a8743e', dir: 1, pane: [1.02, 1.84, 0.12] }),
    lib: leaf(w, -3.4, 0, -1, PI, { col: '#8a6038', dir: -1, pane: null }),
    rack: leaf(w, 1.4, 0, -1, PI, { steel: true, col: '#6a746a', dir: -1, pane: [1.2, 1.8, 0.24] }),
  };
  Object.assign(w.obj, { doors: dr, front: dr.front, back: dr.back });
  for (const d of [dr.studio, dr.lib, dr.rack]) d.snap(1.52);
  /* this one folds back against the wall, so it is never in anybody's way */
  dr.live.snap(2.97);
  plan
    .link('lobby', 'hall', { k: 0.9 })
    .link('studio', 'hall', { d: dr.studio, k: 0.82, pane: true })
    .link('live', 'hall', { d: dr.live, k: 0.82, pane: true })
    .link('lib', 'hall', { d: dr.lib, k: 0.8 })
    .link('rack', 'hall', { d: dr.rack, k: 0.8, pane: true })
    .link('studio', 'live', { k: 0.12 })
    .link('studio', 'out', { k: 0.1 })
    .link('live', 'out', { k: 0.1 })
    .link('lobby', 'out', { d: dr.front, k: 0.7, pane: true })
    .link('lobby', 'out', { k: 0.1 })
    .link('rack', 'out', { d: dr.back, k: 0.7 });
  for (const [x, y, z, a] of [
    [-6.45, 1.18, 0.485, 0],
    [-0.62, 1.18, 0.485, 0],
    [2.94, 1.18, 0.485, 0],
    [-2.6, 1.18, -1.085, PI],
    [0.6, 1.18, -1.085, PI],
  ])
    b.at(x, y, z, a, () => Q.wallSwitch(b, 0, 0, 0, on));
  studio(w, v, P, L, D, nt, on);
  live(w, v, P);
  lobby(w, v, P, L, nt);
  records(w, v, P, D);
  const valve = transmitter(w, v, P, L, D);
  outside(w, v, r, gy, nt);
  // ------------------------------------------------------------ lamps
  const day = v === 'day',
    cl = N.lamp(w, [0, H, 2.2, 0], 'ceil', { on, i: 7, r: 5.5, drop: 0.25, shade: '#8c2f24', tag: 'in' }),
    tl = N.lamp(w, [4.3, H, 3.3, 0], 'ceil', { on, i: 1.9, r: 6, drop: 0.55, shade: '#2f5a4a', tag: 'in' }),
    lb = N.lamp(w, [-2.9, H, -2.7, 0], 'bare', { on: on || v === 'sat', i: 9, r: 6.5, drop: 0.4, tag: 'in' });
  N.lamp(w, [1.12, 0.75, 3.72, PI * 0.82], 'desk', { on: on || day, i: 2.2, r: 3, tag: 'desk' });
  clothLamp(w, [6.6, 0, 0.74, 0], 'floor', { on, i: 8.5, r: 7, shade: '#d8a860', tag: 'in' });
  const [t1] = tubes(w, [[-4.7, H, 2.6, 0]], { on: on || day, tag: 'in', fl: 'tube', i: 14 }),
    [t3] = tubes(w, [[5.9, H, -2.7, PI / 2]], { on: on || day, tag: 'in', i: 15, r: 7 });
  tubes(
    w,
    [
      [-4.3, H, -0.3, 0],
      [2.5, H, -0.3, 0],
    ],
    { on: on || day, tag: 'in', i: 8.5, r: 7.5 },
  );
  if (v === 'final') {
    w.light(-1.6, 2.35, 0.1, '#ff6a3a', 5, 5, { tag: 'emerg' });
    b.use(darkM(), '#8c2f24');
    b.box(-0.4, 2.3, 0.28, 0.26, 0.14, 0.08);
    L.put(b, -0.4, 2.35, 0.236, 0.2, 0.05, '#ff5a2a', 3, { g: 4, d: -0.001 });
    /* the moon in every window, so that nobody walks into a black room */
    for (const [x, i] of [
      [0, 5],
      [4.6, 7],
      [-4.7, 6],
    ])
      w.light(x, 1.6, 3.7, '#7a9cd8', i, 6, { tag: 'moonin' });
  }
  if (!nt) {
    /* the sky itself, coming in at the windows */
    const k = v === 'sat' ? 0.7 : 1;
    w.light(0, 1.7, 3.9, '#fff0d8', 7 * k, 6);
    w.light(4.7, 1.8, 3.6, '#fff0d8', 9 * k, 6.5);
    w.light(-4.6, 1.8, 3.5, '#fff0d8', 8 * k, 6);
  }
  plan
    .key('studio', [0, 2.4, 2.2], [0.1, 0, 2.9], '#ffc68a', 20, 1.12, 6, { l: cl })
    .key('live', [4.3, 2.07, 3.3], [4.4, 0, 3.1], '#ffcf96', 2.6, 1.2, 6, { l: tl })
    .key('lobby', [-4.7, 2.62, 2.6], [-4.7, 0, 2.7], '#dcefe2', 11, 1.24, 6.5, { l: t1 })
    .key('lib', [-2.9, 2.24, -2.7], [-3.0, 0, -2.8], '#ffc88a', 14, 1.26, 6, { l: lb })
    .key('rack', [0.24, 1.5, -3.66], [2.6, 0.35, -1.9], '#8a68ff', 17, 1.05, 10, { l: valve, f: () => 0.7 + 0.5 * w.obj.voice })
    .hear('rack', 'hum', 0.5, [0.24, 1.2, -3.7], { f: () => valve.v })
    .hear('lobby', 'fridge', 0.42, [-2.86, 0.8, 1.3], { f: () => w.obj.vend.v })
    .hear('lobby', 'tube', 0.2, [-4.7, 2.6, 2.6], { f: () => t1.v })
    .hear('rack', 'tube', 0.16, [5.9, 2.6, -2.7], { f: () => t3.v })
    .hear('studio', 'static', 0.1, [-1.42, 1, 4], { f: () => w.obj.gear.v * (w.obj.monitor ?? 1) })
    .hear('studio', 'whir', 0.1, [-2.2, 1.6, 1.7], { f: () => (w.obj.reels.on ? w.obj.gear.v : 0) });
  // ------------------------------------------------------------ what moves by itself
  const gear = w.light(0, -40, 0, '#000000', 0, 1, { tag: 'gear', noPool: true });
  w.obj.gear = gear;
  w.obj.voice = 0;
  w.obj.vuL = 0.3;
  L.set(4, 1);
  if (v === 'final') D.time(1, 3);
  else if (nt) D.time(v === 'after' ? 19 : 23, v === 'after' ? 40 : 58, 4);
  else D.time(16, 10);
  w.ups.push((dt, t) => {
    const p = gear.v,
      s = Math.max(voiceAt(w, w.obj.mic, 1.7, t), w.obj.vuL * clamp(0.55 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3)));
    w.obj.voice = damp(w.obj.voice, p * s, 16, dt);
    const k = w.obj.voice;
    for (let i = 0; i < 4; i++) D.set(i, p * clamp(k * (1.05 - 0.12 * i) + 0.02), 0.05 * p);
    D.set(4, p * 0.74, 0.004);
    D.set(5, p * (0.34 + 0.5 * k), 0.01);
    D.set(6, p * k, 0.04 * p);
    D.set(7, p * 0.52, 0.006);
    D.set(8, p * 0.63, 0.003);
    D.set(9, p * (0.42 + 0.4 * k), 0.01);
    for (let i = 10; i < 17; i++) D.set(i, p * (i % 2 ? 0.55 : 0.15 + 0.7 * k), 0.02 * p);
    D.pow.value = p;
    L.k[0] = L.k[1] = p;
  });
  marks(w, gy);
  finish(w);
  return w;
}
// ================================================================ the studio
function studio(w: World, v: StationV, P: Paper, L: Leds, D: Dials, nt: boolean, on: boolean) {
  const b = w.b,
    r = rng(12);
  b.push().t(0, 0, 3.95);
  b.use(woodM(), '#8a5a34');
  b.box(0, 0.7, 0, 4.2, 0.05, 0.86, { r: 0.012 });
  for (const s of [-1.98, -0.8, 0.8, 1.98]) b.box(s, 0, 0.05, 0.05, 0.7, 0.7);
  b.box(0, 0.35, 0.36, 4.0, 0.35, 0.03);
  b.solid(0, 0, 0, 4.3, 0.78, 0.86, { nocam: true });
  b.pop();
  /* the console: twelve sliders, four meters */
  b.push().t(0.1, 0.755, 3.92).ry(PI).rx(0.22);
  b.use(woodM(), '#6a3f24');
  for (const s of [1, -1]) b.box(s * 0.87, 0.02, 0, 0.035, 0.11, 0.66, { r: 0.006 });
  b.use(aluM(), '#b8b4a4');
  b.box(0, 0.05, 0, 1.7, 0.05, 0.62, { r: 0.012 });
  b.use(paintM(), '#e8e0cc');
  b.box(0, 0.1, 0.275, 1.62, 0.002, 0.04);
  for (let i = 0; i < 12; i++) {
    const x = 0.74 - i * 0.122;
    b.use(darkM(), '#1c1a18');
    b.box(x, 0.1, 0.13, 0.014, 0.003, 0.22);
    b.use(darkM(), i === 3 || i === 4 ? '#c8402c' : '#e8e0cc');
    b.box(x, 0.102, 0.2 - 0.16 * r(), 0.032, 0.02, 0.05, { r: 0.005 });
    for (let k = 0; k < 3; k++) {
      b.use(darkM(), ['#2f5a5a', '#8c2f24', '#2a2826'][k]);
      b.cyl(x, 0.1, -0.06 - k * 0.065, 0.016, 0.013, 0.022, 10);
    }
    b.push()
      .t(x, 0.101, -0.265)
      .rx(-PI / 2);
    L.put(b, 0, 0, 0, 0.016, 0.012, i === 3 ? '#ff4a2a' : '#5aff9a', nt ? 3 : 1.6);
    b.pop();
  }
  b.pop();
  b.push().t(0.1, 0.98, 4.24).ry(PI).rx(0.12);
  b.use(aluM(), '#a8a494');
  b.box(0, -0.06, -0.06, 1.7, 0.24, 0.1, { r: 0.01 });
  for (let i = 0; i < 4; i++) D.vu(b, 0.55 - i * 0.37, 0.064, -0.0085, 0.22, i);
  b.use(darkM(), '#23211f');
  for (const s of [-0.74, 0.74]) {
    b.push()
      .t(s, 0.06, -0.01)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.034, 0.03, 0.03, 16);
    b.pop();
  }
  b.pop();
  w.obj.vu = [];
  /* the big receiver that hears things */
  {
    b.push()
      .t(-1.42, 0.75, 4.02)
      .ry(PI + 0.38);
    b.use(woodM(), '#7a4a2a');
    b.box(0, 0, 0, 0.86, 0.36, 0.34, { r: 0.016 });
    b.use(aluM(), '#c8c0a8');
    b.box(0, 0.02, 0.172, 0.8, 0.32, 0.012, { r: 0.006 });
    const q = new Builder(),
      { u } = P.at.dialface;
    q.M.copy(b.M);
    q.use(glow('#ffffff', nt ? 1.35 : 0.8, { map: P.t }));
    q.pic(0, 0.245, 0.182, 0.7, 0.13, u[0], u[1], u[2], u[3]);
    const g = q.build(w.scene);
    b.use(darkM(), '#2a2420');
    for (const [x, R] of [
      [-0.26, 0.045],
      [-0.1, 0.028],
      [0.0, 0.028],
      [0.1, 0.028],
      [0.27, 0.06],
    ]) {
      b.push()
        .t(x, 0.1, 0.178)
        .rx(PI / 2);
      b.cyl(0, 0, 0, R, R * 0.92, 0.035, 20);
      b.pop();
    }
    b.pop();
    w.obj.recv = V(-1.42, 1.0, 3.9);
    w.light(-1.35, 1.12, 3.62, '#ffb45a', nt ? 3 : 0.6, 2.4, { tag: 'gear', mesh: g.children as any });
  }
  /* the cart machine, and under it the tape machine that eats tape */
  {
    b.push()
      .t(1.52, 0.752, 4.05)
      .ry(PI - 0.3);
    b.use(darkM(), '#3a3630');
    b.box(0, 0, 0, 0.5, 0.15, 0.32, { r: 0.008 });
    b.use(aluM(), '#c8c0a8');
    b.box(0, 0.012, 0.162, 0.47, 0.126, 0.008, { r: 0.003 });
    b.use(darkM(), '#141210');
    b.box(-0.1, 0.05, 0.168, 0.16, 0.076, 0.006, { r: 0.004 });
    for (let i = 0; i < 6; i++) {
      b.use(darkM(), i === 0 ? '#c8402c' : '#e0d8c4');
      b.box(-0.16 + i * 0.026, 0.02, 0.17, 0.022, 0.02, 0.014, { r: 0.003 });
    }
    D.vu(b, 0.075, 0.09, 0.1672, 0.1, 10);
    D.vu(b, 0.18, 0.09, 0.1672, 0.1, 11);
    L.put(b, 0.05, 0.03, 0.167, 0.012, 0.012, '#ff4a2a', 2.6, { r: 0 });
    P.pic(b, 'eats', 0.155, 0.032, 0.1685, 0.12, { rz: -0.03 });
    w.obj.eater = V(0, 0, 0).copy(b.world(-0.1, 0.09, 0.2));
    const inv = b.M.clone();
    b.use(darkM(), '#2c2a28');
    b.box(0, 0.152, -0.01, 0.5, 0.24, 0.3, { r: 0.01 });
    for (let i = 0; i < 3; i++) {
      b.use(aluM(), '#c8c0a8');
      b.box(-0.15 + i * 0.15, 0.17, 0.142, 0.13, 0.2, 0.01);
      b.use(darkM(), '#141210');
      b.box(-0.15 + i * 0.15, 0.24, 0.148, 0.1, 0.03, 0.006);
      L.put(b, -0.15 + i * 0.15, 0.2, 0.148, 0.05, 0.02, ['#5aff8a', '#ffb03a', '#ff4a2a'][i], nt ? 2.5 : 1.4);
    }
    /* a pencil on a string, because it is always hungry */
    b.use(paintM(), '#e8b84a');
    b.push()
      .t(0.3, 0.008, 0.2)
      .ry(0.5)
      .rz(-PI / 2);
    b.cyl(0, -0.08, 0, 0.0036, 0.0036, 0.15, 6);
    b.col('#d88a8a');
    b.cyl(0, 0.07, 0, 0.0036, 0.0036, 0.012, 6);
    b.pop();
    Q.sag(b, [0.24, 0.1, 0.165], [0.24, 0.012, 0.22], 0.02, 0.0012, '#e8e0cc', 6);
    b.pop();
    /* what it spits out: a ribbon that gets shorter as it is wound back */
    const s = new Builder(),
      n = 130;
    s.M.copy(inv);
    s.use(mat(null, { rough: 0.25, metal: 0.3, side: THREE.DoubleSide, key: 'w-ribbon' }), '#4a2a18');
    const pt = (t: number) => {
      const q = 1 - t;
      return [
        -0.1 + 0.02 * Math.sin(q * 9) + q * (0.11 * Math.sin(q * 21) + 0.09 * Math.sin(q * 8.3 + 1)),
        0.052 + 0.07 * q * Math.abs(Math.sin(q * 17)) * (1 - q * 0.72) - Math.min(q * 0.5, 0.05),
        0.176 + 0.09 * smooth(0, 0.1, q) + 0.055 * Math.sin(q * 25) * smooth(0, 0.2, q),
      ];
    };
    s.surf(n, 1, (u, q) => {
      const a = pt(u);
      return [a[0], a[1] + (q - 0.5) * 0.005 * Math.cos(u * 40), a[2] + (q - 0.5) * 0.005];
    });
    const m = s.build(w.scene).children[0] as THREE.Mesh;
    m.castShadow = false;
    m.visible = v === 'sat';
    /** how much tape hangs out: 1 all of it, 0 none */
    w.obj.spill = (k: number) => {
      m.visible = k > 0.01;
      m.geometry.setDrawRange(Math.floor((1 - k) * n) * 6, Infinity);
    };
  }
  /* microphone on its arm */
  b.use(chromeM(), '#c0bcae');
  b.tube(
    [
      [0.98, 0.75, 4.24],
      [0.98, 1.3, 4.2],
      [0.55, 1.5, 3.95],
      [0.12, 1.22, 3.62],
    ],
    0.011,
    7,
    false,
  );
  b.cyl(0.98, 0.75, 4.24, 0.05, 0.045, 0.02, 14);
  b.push()
    .t(0.12, 1.21, 3.6)
    .rx(PI / 2 - 0.2);
  b.use(aluM(), '#a8a49a');
  b.cyl(0, -0.08, 0, 0.032, 0.036, 0.13, 16);
  b.use(darkM(), '#23211f');
  b.sphere(0, 0.075, 0, 0.044, 0.05, 0.044, 14, 10);
  b.pop();
  w.obj.mic = V(0.12, 1.21, 3.58);
  /* two turntables under the window to the live room, a slow hand away from the desk */
  b.push()
    .t(1.98, 0, 2.5)
    .ry(-PI / 2);
  b.use(woodM(), '#8a5a34');
  b.box(0, 0, 0, 1.7, 0.74, 0.62, { solid: { nocam: true } });
  b.use(woodM(), '#6a4226');
  for (let i = 0; i < 4; i++) b.box(-0.63 + i * 0.42, 0.06, 0.312, 0.4, 0.62, 0.012);
  b.use(chromeM(), '#b89a5a');
  for (let i = 0; i < 4; i++) b.sphere(-0.63 + i * 0.42 + (i % 2 ? -0.15 : 0.15), 0.4, 0.325, 0.012, 0.012, 0.012, 8, 6);
  for (const s of [-0.42, 0.42]) {
    b.use(aluM(), '#c0baa8');
    b.box(s, 0.74, 0, 0.5, 0.05, 0.44, { r: 0.012 });
    b.use(chromeM(), '#c8c4b8');
    b.cyl(s - 0.04, 0.79, 0, 0.172, 0.17, 0.008, 30);
    b.cyl(s + 0.19, 0.79, -0.14, 0.022, 0.022, 0.05, 10);
    L.put(b, s + 0.19, 0.765, 0.2205, 0.014, 0.01, '#ffb03a', 2.4);
  }
  const tm = b.M.clone();
  b.pop();
  w.obj.tt = [-0.42, 0.42].map((s, i) => {
    const p = V(s - 0.04, 0.798, 0).applyMatrix4(tm),
      g = part(w, p.x, p.y, p.z, (q) => {
        q.use(darkM(), '#151311');
        q.cyl(0, 0, 0, 0.15, 0.15, 0.004, 34);
        q.col('#2a2622');
        for (const R of [0.075, 0.105, 0.132]) q.cyl(0, 0.0041, 0, R, R, 0.0002, 30);
        q.col(i ? '#7fb8ae' : '#d9782a');
        q.cyl(0, 0.0046, 0, 0.05, 0.05, 0.0006, 20);
        q.col('#efe6cf');
        q.box(0.024, 0.0052, 0, 0.026, 0.0004, 0.018);
      }) as any,
      arm = V(s + 0.19, 0.838, -0.14).applyMatrix4(tm),
      a = part(w, arm.x, arm.y, arm.z, (q) => {
        q.use(chromeM(), '#c8c4b8');
        q.bar(0, 0, 0, -0.012, -0.014, 0.23, 0.005, 6);
        q.use(darkM(), '#23211f');
        q.box(-0.013, -0.026, 0.235, 0.018, 0.016, 0.036);
      });
    g.arm = a;
    g.on = false;
    a.rotation.y = -PI / 2;
    w.ups.push((dt) => {
      g.k = damp(g.k || 0, g.on && w.obj.gear.v > 0.5 ? 1 : 0, 1.6, dt);
      g.rotation.y -= g.k * dt * 3.49;
      a.rotation.y = damp(a.rotation.y, -PI / 2 - (g.on ? 0.42 : 0), 3, dt);
    });
    return g;
  });
  /* the wall machine: two big reels that keep the night on tape */
  b.push()
    .t(-2.27, 1.42, 1.72)
    .ry(PI / 2);
  b.use(aluM(), '#a8a494');
  b.box(0, 0, 0, 0.62, 0.56, 0.12, { r: 0.012 });
  b.use(darkM(), '#2a2826');
  b.box(0, 0.05, 0.061, 0.24, 0.09, 0.03, { r: 0.006 });
  for (const s of [-0.24, 0.24]) b.cyl(s, 0.08, 0.06, 0.01, 0.01, 0.03, 8);
  L.put(b, 0.2, 0.05, 0.0605, 0.014, 0.014, '#ff4a2a', 2.8, { r: 0 });
  D.vu(b, -0.2, 0.09, 0.0612, 0.11, 12);
  const rm = b.M.clone();
  b.pop();
  const reels = [1, -1].map((s) => {
    const p = V(s * 0.155, 0.37, 0.066).applyMatrix4(rm),
      g = part(w, p.x, p.y, p.z, (q) => Q.reel(q, 0, 0, 0, 0.13, s > 0 ? 0.85 : 0.25)),
      o = new THREE.Group();
    g.removeFromParent();
    o.add(g);
    o.position.copy(p);
    o.rotation.y = PI / 2;
    g.position.set(0, 0, 0);
    w.scene.add(o);
    return g;
  }) as any;
  reels.on = nt;
  w.obj.reels = reels;
  w.ups.push((dt) => {
    reels.k = damp(reels.k || 0, reels.on && w.obj.gear.v > 0.5 ? 1 : 0, 2, dt);
    reels[0].rotation.z += reels.k * dt * 1.1;
    reels[1].rotation.z += reels.k * dt * 2.3;
  });
  /* Thursday nights: the request line by date */
  b.push()
    .t(2.14, 0, 0.95)
    .ry(-PI / 2);
  const y = shelving(b, 0.92, 2.0, 5, 0.3, '#8a6038');
  y.forEach((q, i) => {
    if (i === 3) {
      row(b, -0.42, -0.12, q, 0.13, 'tapes', 51);
      row(b, 0.0, 0.42, q, 0.13, 'tapes', 52);
      P.pic(b, 'yr0', -0.33, q - 0.012, 0.152, 0.075);
      P.pic(b, 'yr1', 0.16, q - 0.012, 0.152, 0.075);
      if (v !== 'sat') {
        /* one box stands a little proud of the others */
        b.use(mat('kraft'), '#efe0ba');
        b.box(-0.064, q, 0.02, 0.03, 0.27, 0.27);
        b.push()
          .t(-0.064, q + 0.15, 0.1565)
          .rz(PI / 2);
        P.pic(b, 'thu', 0, 0, 0, 0.13, { h: 0.027 });
        b.pop();
      }
    } else {
      row(b, -0.42, 0.42 - 0.12 * r(), q, 0.13, 'tapes', 40 + i);
      if (i === 2) P.pic(b, 'yr2', -0.3, q - 0.012, 0.152, 0.075);
    }
  });
  w.obj.tapes = b.world(-0.064, y[3] + 0.14, 0.2);
  b.pop();
  if (v === 'sat') {
    b.at(1.02, 0.752, 3.68, 0.35, () => {
      b.use(mat('kraft'), '#efe0ba');
      b.box(0, 0, 0, 0.19, 0.022, 0.13, { r: 0.003 });
      P.flat(b, 'thu', 0, 0.0235, 0, 0, 0.17);
    });
    N.chair(w, [1.28, 0, 3.02, 0.12], '#a8784a');
  }
  N.swivel(w, [0.05, 0, 3.05, 0], '#6a2f24');
  b.at(2.31, 2.42, 3.0, -PI / 2, () => D.clock(b, 0, 0, 0, 0.18));
  /* On air: one lamp here, one over each door outside in the hall */
  {
    const q = new Builder(),
      { u } = P.at.onair,
      box = (x: number, y: number, z: number, a: number, W: number) => {
        b.push().t(x, y, z).ry(a);
        b.use(darkM(), '#1c1a18');
        b.box(0, 0, 0, W + 0.06, W * 0.35, 0.09, { r: 0.012 });
        q.M.copy(b.M);
        q.pic(0, W * 0.175, 0.047, W, W * 0.32, u[0], u[1], u[2], u[3]);
        b.pop();
      };
    q.use(glow('#ff9a80', 1.9, { map: P.t }));
    box(2.3, 2.28, 2.2, -PI / 2, 0.56);
    box(-1.4, 2.2, 0.27, PI, 0.4);
    box(3.6, 2.2, 0.27, PI, 0.4);
    const g = q.build(w.scene),
      l = w.light(1.95, 2.3, 2.2, '#ff4a34', 4, 3.4, { mesh: g.children as any, tag: 'onair' }),
      l2 = w.light(-1.4, 2.15, -0.1, '#ff4a34', 1.8, 2.4, { tag: 'onair' });
    l.on = l2.on = on;
    w.obj.onair = l;
  }
  /* walls */
  b.at(-2.312, 0, 0, PI / 2, () => {
    P.pic(b, 'dead', -3.35, 1.7, 0.002, 0.5);
    P.pic(b, 'calls', -3.9, 1.5, 0.002, 0.2, { rz: 0.03 });
    P.pic(b, 'smile', -2.32, 1.34, 0.002, 0.15, { rz: -0.06, curl: 0.02 });
    b.use(darkM(), '#23211f');
    b.box(-2.32, 1.62, 0.02, 0.05, 0.02, 0.05);
    b.push().t(-2.32, 1.52, 0.05).rz(0);
    Q.headphones(b, 0, 0.03, 0, 0);
    b.pop();
  });
  /* what lies on the desk */
  P.flat(b, 'form', -1.08, 0.7515, 3.655, 0.16, 0.2);
  P.flat(b, 'log', -1.13, 0.7535, 3.66, -0.05, 0.2);
  w.obj.log = V(-1.12, 0.78, 3.66);
  b.use(paintM(), '#2f4a8a');
  b.push()
    .t(-0.98, 0.758, 3.66)
    .ry(0.4)
    .rz(PI / 2);
  b.cyl(0, -0.07, 0, 0.004, 0.004, 0.14, 6);
  b.pop();
  N.deskphone(w, [-1.92, 0.751, 3.68, PI - 0.4], '#2a2826');
  for (const [i, c] of ['#ff8a3a', '#ff8a3a'].entries())
    L.put(b, -1.97 + i * 0.05, 0.86, 3.585, 0.02, 0.012, c, i ? 0.1 : 2.6, { r: i ? 0 : 1.6, d: 0.004, g: 2 });
  L.set(2, v === 'night' || v === 'after' ? 1 : 0);
  w.obj.phone = V(-1.92, 0.88, 3.68);
  if (v === 'night') Q.pasty(b, 1.93, 0.752, 3.68, 0.5, true);
  else if (v === 'after') {
    Q.pasty(b, 1.93, 0.752, 3.68, 0.5);
    Q.pasty(b, 1.9, 0.79, 3.72, 1.7);
  } else Q.mug(b, 1.9, 0.752, 3.7, '#3f5a6a');
  Q.wasteBin(b, -0.6, 0, 3.75, '#5a4a3a', 4);
  Q.headphones(b, 0.72, 0.752, 3.6, 2.4);
  /* the sill: three coffee mugs and one with a toothbrush in it */
  b.at(2.29, 1.052, 0, 0, () => {
    Q.mug(b, 0, 0, 2.05, '#c8602f');
    Q.mug(b, 0.01, 0, 2.2, '#efe8d6', { full: false });
    Q.mug(b, 0, 0, 2.36, '#7fb8ae', { brush: true });
    b.use(paintM(), '#e8f0ec');
    b.push()
      .t(0.0, 0.012, 2.47)
      .ry(0.5)
      .rz(PI / 2);
    b.cyl(0, -0.05, 0, 0.012, 0.004, 0.11, 8);
    b.pop();
    Q.plant(b, 0, 0, 3.55, 0.85, '#a8553a', 3, v === 'day');
  });
  w.obj.brush = V(2.26, 1.12, 2.36);
}
// ================================================================ the live room
function live(w: World, v: StationV, P: Paper) {
  const b = w.b;
  N.couch(w, [6.2, 0, 1.9, -PI / 2], 2, '#5a6a7a');
  N.rug(w, [4.6, 0, 2.4, 0], 2.6, 2.2, '#7a3a2c', '#d8b070', '#2f4a52');
  N.table(w, [4.4, 0, 3.35, 0], 1.9, 0.95, 0.74, '#a8784a');
  w.obj.table = V(4.4, 0.75, 3.35);
  for (const [x, z, a] of [
    [4.0, 2.5, 0.1],
    [4.95, 2.55, -0.2],
    [3.44, 3.4, PI / 2],
  ])
    N.chair(w, [x, 0, z, a], '#a8784a');
  {
    const t = paint('map', 720, 512, (g, a, h) => {
      g.fillStyle = '#e8dcb8';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#9ac0c4';
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, h * 0.52);
      for (let i = 0; i <= 30; i++) g.lineTo((i * a) / 30, h * 0.5 + 22 * Math.sin(i * 0.5) + 14 * noise2(i * 0.6, 2));
      g.lineTo(a, h);
      g.fill();
      g.strokeStyle = '#8a5a34';
      g.lineWidth = 5;
      for (const l of [
        [
          [0, 0.42],
          [1, 0.42],
        ],
        [
          [0.1, 0.22],
          [0.86, 0.22],
        ],
        [
          [0.16, 0],
          [0.16, 0.42],
        ],
        [
          [0.8, 0],
          [0.8, 0.42],
        ],
        [
          [0.92, 0.42],
          [0.62, 0.95],
        ],
      ]) {
        g.beginPath();
        l.forEach(([x, y], i) => (i ? g.lineTo(x * a, y * h) : g.moveTo(x * a, y * h)));
        g.stroke();
      }
      g.strokeStyle = 'rgba(90,60,30,.35)';
      g.lineWidth = 1.4;
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        for (let i = 0; i <= 40; i++) {
          const x = (i * a) / 40,
            y = h * 0.62 + k * 24 + 24 * Math.sin(i * 0.22 + k * 0.3);
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
      g.fillStyle = '#3a2c1c';
      fit(g, 'Marrow', a * 0.48, h * 0.12, 260, 40, F.cap);
      fit(g, 'Lake Marrow', a * 0.4, h * 0.82, 260, 32, F.cap);
      g.fillStyle = '#a8301c';
      for (const [x, y] of [
        [0.12, 0.09],
        [0.8, 0.22],
        [0.34, 0.45],
      ]) {
        g.beginPath();
        g.arc(x * a, y * h, 8, 0, 7);
        g.fill();
      }
    });
    b.use(mat(null, { map: t, rough: 0.9, decal: true, key: 'map' }));
    b.quad([3.62, 0.752, 3.75], [4.92, 0.752, 3.72], [4.9, 0.752, 2.95], [3.6, 0.752, 2.98], [0, 0, 1, 0, 1, 1, 0, 1]);
    w.obj.mapTex = t;
  }
  /* the blackboard. Before Wednesday it only knows about polka */
  {
    b.push()
      .t(6.905, 1.5, 3.7)
      .ry(-PI / 2);
    b.use(woodM(), '#8a5a34');
    b.box(0, -0.52, -0.02, 1.5, 1.04, 0.03);
    b.box(0, -0.545, 0.02, 1.44, 0.02, 0.07);
    const bd = new Board();
    if (v === 'night') bd.notes = ['Tue: Loon Hour, 9 to 10', 'Thu: polka (sorry)', 'Sat: request line'];
    else if (v === 'day') bd.wiped = true;
    else bd.k = [1, 1, 1, 1];
    const t = new THREE.CanvasTexture(bd.c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    bd.draw();
    bd.onDraw = () => (t.needsUpdate = true);
    w.disposables.push(t);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.94), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
    m.applyMatrix4(b.M);
    m.receiveShadow = true;
    w.scene.add(m);
    w.obj.chalk = bd;
    b.use(paintM(), '#f0ece0');
    for (const [x, l] of [
      [-0.3, 0.05],
      [-0.2, 0.03],
      [0.34, 0.06],
    ])
      b.box(x, -0.525, 0.035, l, 0.01, 0.01);
    b.use(clothM(), '#8a8a92');
    b.box(0.5, -0.525, 0.035, 0.12, 0.035, 0.05, { r: 0.008 });
    b.pop();
    w.obj.board = V(6.7, 1.4, 3.7);
  }
  /* what Dez found in the back: three boxes of dead radios */
  b.use(mat('kraft'));
  N.crate(b, 2.84, 0, 1.0, 0.2);
  N.crate(b, 2.8, 0.34, 1.02, -0.1);
  if (v !== 'day') N.crate(b, 2.78, 0, 1.52, 0.08, 0.42, 0.3);
  w.obj.parts = V(3.0, 0.8, 1.1);
  b.at(2.8, 0.68, 1.0, 0.35, () => {
    b.use(woodM(), '#7a4a2a');
    b.box(0, 0, 0, 0.3, 0.17, 0.16, { r: 0.01 });
    b.use(aluM(), '#8a8272');
    b.box(0, 0.17, 0, 0.26, 0.006, 0.13);
    for (const [x, z, h] of [
      [-0.08, 0.02, 0.07],
      [0.0, -0.02, 0.09],
      [0.08, 0.02, 0.06],
    ]) {
      b.use(paneM(), '#c8d8d0');
      b.cyl(x, 0.176, z, 0.014, 0.012, h, 10);
      b.use(aluM(), '#6a6a62');
      b.cyl(x, 0.176, z, 0.006, 0.006, h * 0.7, 6);
    }
  });
  b.use(clothM(), '#a83a2c');
  if (v === 'day') {
    /* four people slept here. One of them folds */
    b.box(6.28, 0.5, 2.55, 0.62, 0.1, 0.42, { r: 0.03 });
    b.col('#5a7a5a');
    b.box(6.28, 0.6, 2.54, 0.6, 0.07, 0.4, { r: 0.03 });
    b.col('#c8a04a');
    b.box(6.25, 0.52, 1.3, 0.66, 0.09, 0.8, { r: 0.04 });
  } else b.box(6.3, 0.52, 1.25, 0.7, 0.08, 0.5, { r: 0.03 });
  /* on the table */
  b.use(aluM(), '#4a5a5a');
  b.box(4.95, 0.755, 3.62, 0.09, 0.2, 0.05, { r: 0.008 });
  b.bar(4.97, 0.95, 3.62, 4.97, 1.3, 3.62, 0.003, 4);
  N.paper(b, 5.12, 0.752, 3.15, 0.3);
  N.paper(b, 4.98, 0.754, 3.2, -0.2);
  Q.mug(b, 3.58, 0.742, 3.05, '#a8302a');
  Q.mug(b, 5.24, 0.742, 3.6, '#efe8d6', { full: false });
  if (v !== 'night') Q.coil(b, 3.7, 0.745, 3.62, 0.08, '#b8743a', 5, 0.003);
  /* the guest microphone */
  b.use(chromeM(), '#c0bcae');
  b.cyl(2.86, 0, 2.3, 0.14, 0.13, 0.03, 16);
  b.cyl(2.86, 0, 2.3, 0.012, 0.012, 1.35, 8);
  b.push().t(2.86, 1.35, 2.3).rx(-0.5);
  b.use(darkM(), '#23211f');
  b.sphere(0, 0.06, 0, 0.035, 0.045, 0.035, 12, 8);
  b.pop();
  N.shelf(w, [5.48, 0, 0.64, 0], 0.95, 1.36, { n: 4, kind: 'books', seed: 8, D: 0.28 });
  Q.radio(b, 5.33, 1.36, 0.64, 0.1, w.obj.leds, 0);
  Q.speaker(b, 2.62, 2.1, 4.28, PI * 0.72, 0.36);
  b.at(2.49, 0, 0, PI / 2, () => P.pic(b, 'gig1', -1.12, 1.62, 0.002, 0.4, { rz: -0.012 }));
  b.at(0, 0, 0.485, 0, () => P.pic(b, 'gig0', 6.05, 1.72, 0.002, 0.42));
  if (v === 'final') b.at(6.912, 0, 0, -PI / 2, () => P.pic(b, 'wires', 0.98, 1.5, 0.004, 0.32, { rz: 0.03 }));
  Q.wasteBin(b, 6.7, 0, 4.3, '#6a4a34', 3);
}
// ================================================================ the lobby
function lobby(w: World, v: StationV, P: Paper, L: Leds, nt: boolean) {
  const b = w.b;
  N.couch(w, [-6.35, 0, 1.6, PI / 2], 1.9, '#8a5a3a');
  N.table(w, [-5.2, 0, 1.6, PI / 2], 1.0, 0.5, 0.38, '#8a5a34');
  N.books(b, -5.2, 0.38, 1.32, 3, 7);
  P.flat(b, 'news', -5.18, 0.3825, 1.78, PI / 2 + 0.2, 0.27);
  b.use(paneM(), '#c8a060');
  b.cyl(-5.05, 0.38, 1.5, 0.05, 0.06, 0.025, 14);
  /* the drinks machine: four kinds, but you get orange */
  {
    b.push()
      .t(-2.86, 0, 1.3)
      .ry(-PI / 2);
    b.use(darkM(), '#a83a2c');
    b.box(0, 0, 0, 0.8, 1.7, 0.66, { r: 0.03, solid: { nocam: true } });
    b.use(chromeM(), '#c8c4b8');
    b.box(0, 0.36, 0.331, 0.7, 0.014, 0.008);
    b.use(darkM(), '#1a1612');
    b.box(0, 0.14, 0.331, 0.42, 0.17, 0.004, { r: 0.004 });
    b.use(aluM(), '#b8b4a8');
    b.box(0.31, 0.72, 0.333, 0.1, 0.2, 0.012, { r: 0.004 });
    for (let i = 0; i < 4; i++)
      L.put(b, 0.31, 0.74 + i * 0.045, 0.3455, 0.05, 0.026, ['#ff9a4a', '#a86aff', '#c8884a', '#8aff6a'][i], i ? 0.5 : 1.7, { g: 3 });
    const { u } = P.at.vend,
      q = new Builder();
    q.M.copy(b.M);
    q.use(glow('#fff4e0', nt ? 1.1 : 0.7, { map: P.t }));
    q.pic(-0.05, 1.02, 0.3365, 0.56, 1.2 * 0.86, u[0], u[1], u[2], u[3]);
    const g = q.build(w.scene);
    b.pop();
    const l = w.light(-3.4, 1.1, 1.3, '#ffd8b8', 6, 4, { mesh: g.children as any, tag: 'gear' });
    l.on = v !== 'final';
    w.obj.vend = l;
    w.ups.push(() => L.set(3, l.v));
  }
  /* the counter with the guest book, and all the far-away people on the wall behind it */
  b.push()
    .t(-2.72, 0, 2.82)
    .ry(-PI / 2);
  b.use(woodM(), '#9a6a3e');
  b.box(0, 0, 0, 1.3, 0.98, 0.44);
  b.use(woodM(), '#7a4e2a');
  for (let i = 0; i < 4; i++) b.box(-0.48 + i * 0.32, 0.08, 0.222, 0.28, 0.82, 0.012, { r: 0.004 });
  b.use(woodM(), '#5a3a22');
  b.box(0, 0.98, 0.02, 1.36, 0.035, 0.52, { r: 0.012 });
  b.solid(0, 0, 0, 1.3, 1.0, 0.46, { nocam: true });
  P.flat(b, 'guest', -0.18, 1.0185, 0.05, 0.02, 0.4);
  b.use(darkM(), '#4a2a1c');
  b.box(-0.18, 1.015, 0.05, 0.42, 0.003, 0.275);
  b.use(paintM(), '#23406a');
  b.push()
    .t(0.09, 1.02, 0.1)
    .ry(0.3)
    .rz(PI / 2);
  b.cyl(0, -0.07, 0, 0.004, 0.004, 0.14, 6);
  b.pop();
  Q.sag(b, [0.16, 1.02, 0.1], [0.3, 1.02, -0.1], -0.02, 0.0015, '#c8c0b0', 6);
  b.use(chromeM(), '#c9a85a');
  b.sphere(0.34, 1.018, 0.08, 0.042, 0.036, 0.042, 14, 8);
  b.cyl(0.34, 1.05, 0.08, 0.006, 0.006, 0.014, 6);
  Q.plant(b, 0.53, 1.016, -0.04, 1.1, '#5a7a8a', 6, v !== 'after');
  w.obj.guest = b.world(-0.18, 1.02, 0.05);
  b.use(mat('kraft'), '#c8985a');
  b.box(0, 1.24, -0.215, 1.5, 0.96, 0.02);
  b.use(woodM(), '#5a3a22');
  for (const s of [1, -1]) {
    b.box(s * 0.76, 1.22, -0.205, 0.035, 1.0, 0.035);
    b.box(0, 1.72 + s * 0.485 - 0.018, -0.205, 1.55, 0.035, 0.035);
  }
  P.pic(b, 'reach', -0.36, 1.86, -0.202, 0.68, { rz: 0.008 });
  for (const [i, x, y, a] of [
    [0, 0.2, 2.02, 0.05],
    [1, 0.53, 1.99, -0.04],
    [2, 0.24, 1.78, -0.06],
    [3, 0.55, 1.75, 0.07],
    [4, 0.19, 1.47, 0.03],
    [5, 0.53, 1.5, -0.03],
  ])
    P.pic(b, 'card' + i, x, y, -0.2 + i * 0.0006, 0.27, { rz: a, curl: 0.012 });
  P.pic(b, 'swap0', -0.6, 1.4, -0.2, 0.18, { rz: 0.05, curl: 0.015 });
  P.pic(b, 'swap1', -0.38, 1.44, -0.199, 0.18, { rz: -0.07, curl: 0.02 });
  P.pic(b, 'swap2', -0.14, 1.38, -0.2, 0.18, { rz: 0.04, curl: 0.012 });
  w.obj.cards = b.world(0.36, 1.78, -0.19);
  b.pop();
  /* what is on, who started it, who is missing */
  b.at(-6.05, 0, 0.485, 0, () => {
    b.use(woodM(), '#4a3524');
    b.box(0, 1.14, 0.0, 0.68, 0.88, 0.024);
    P.pic(b, 'sched', 0, 1.58, 0.0135, 0.62);
  });
  b.at(-3.24, 1.72, 0.485, 0, () => {
    b.use(woodM(), '#3a2a1c');
    b.box(0, -0.185, 0, 0.5, 0.37, 0.022);
    P.pic(b, 'founder', 0, 0, 0.013, 0.44);
  });
  b.at(-6.915, 0, 0, PI / 2, () => {
    if (v !== 'after') P.pic(b, 'missing', -3.6, 1.55, 0.003, 0.48, { curl: 0.01 });
  });
  /* coats. The satin one cost forty dollars */
  b.push().t(-4.64, 0, 4.16).ry(0.5);
  b.use(woodM(), '#5a3a22');
  b.cyl(0, 0, 0, 0.02, 0.018, 1.78, 9);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    b.bar(0, 0.16, 0, Math.sin(a) * 0.26, 0.012, Math.cos(a) * 0.26, 0.014, 6);
    b.tube(
      [
        [0, 1.6, 0],
        [Math.sin(a) * 0.1, 1.64, Math.cos(a) * 0.1],
        [Math.sin(a) * 0.15, 1.72, Math.cos(a) * 0.15],
      ],
      0.011,
      6,
    );
  }
  b.solid(0, 0, 0, 0.3, 1.7, 0.3, { nocam: true });
  const hang = (a: number, f: () => void) => {
    b.push().ry(a).t(0, 1.7, 0.15);
    f();
    b.pop();
  };
  hang(PI, () => Q.jacket(b, '#23405a', { trim: '#ffb454', L: 0.52, thin: 0.75, patch: (q) => P.pic(q, 'patch', 0, -0.28, 0.0, 0.24) }));
  hang(PI * 1.5, () => Q.jacket(b, '#a8902a', { trim: '#8a7420', L: 0.78, thin: 0.75 }));
  if (v !== 'day')
    hang(PI * 0.5, () => {
      b.use(chromeM(), '#b8b4a8');
      b.tube(
        [
          [0, 0.02, 0],
          [0, -0.05, 0],
          [0.2, -0.13, 0],
          [-0.2, -0.13, 0],
          [0, -0.05, 0],
        ],
        0.003,
        4,
      );
    });
  b.pop();
  b.use(clothM(), '#3a332a');
  b.box(-5.6, 0, 4.05, 0.9, 0.014, 0.55);
  N.wallphone(w, [-6.9, 1.42, -0.35, PI / 2], '#2a2826');
  // ---- the hall
  b.at(0, 0, 0.315, PI, () => {
    P.pic(b, 'gig0', -0.75, 1.62, 0.002, 0.4, { rz: 0.012 });
    b.use(chromeM(), '#8a8a82');
    b.box(-1.6, 0.52, 0.03, 0.04, 0.4, 0.04);
    Q.extinguisher(b, -1.6, 0.42, 0.11, 0.3);
    P.pic(b, 'dead', 5.2, 1.62, 0.002, 0.36);
  });
  /* the washroom. It is a door like any other, and you may knock */
  b.at(6.9, 0, -0.32, -PI / 2, () => {
    b.use(woodM(), '#8a6038');
    b.box(0, 0, 0.0, 0.78, 2.04, 0.05);
    b.use(paintM(), '#d8ccb0');
    for (const s of [1, -1]) b.box(s * 0.44, 0, 0.012, 0.09, 2.1, 0.04);
    b.box(0, 2.04, 0.012, 0.97, 0.09, 0.04);
    b.use(chromeM(), '#c9a85a');
    b.sphere(-0.3, 1.0, 0.06, 0.028, 0.028, 0.028, 10, 7);
    P.pic(b, 'wash', 0, 1.6, 0.027, 0.24, { rz: -0.02 });
  });
  w.obj.wash = V(6.8, 1.2, -0.32);
}
// ================================================================ records, and where Vic sleeps
function records(w: World, v: StationV, P: Paper, D: Dials) {
  const b = w.b,
    shelf = (x: number, z: number, yaw: number, W: number, H: number, n: number, kind: 'records' | 'tapes', seed: number, tags: number[] = []) =>
      b.at(x, 0, z, yaw, () => {
        shelving(b, W, H, n, 0.33, '#7a5230').forEach((y, i) => {
          row(b, -W / 2 + 0.04, W / 2 - 0.05 - (i % 3) * 0.16, y, 0.14, kind, seed + i);
          if (tags[i] !== undefined) P.pic(b, 'tag' + tags[i], -W / 2 + 0.3 + (i % 2) * 0.5, y - 0.012, 0.1665, 0.17, { h: 0.036 });
        });
      });
  shelf(-6.8, -2.76, PI / 2, 3.2, 2.2, 6, 'records', 200, [3, 2, 3, 1, 0, 0]);
  shelf(-5.44, -3.4, -PI / 2, 2.2, 2.2, 6, 'records', 220, [4, 5, 6]);
  shelf(-5.1, -3.4, PI / 2, 2.2, 2.2, 6, 'records', 240, [7, 6, 5, 4, 2, 3]);
  shelf(-0.79, -2.8, -PI / 2, 2.6, 2.1, 6, 'tapes', 260);
  /* four hundred records with a system */
  {
    const r = rng(400),
      cs = ['#7a2f2a', '#2f4a5a', '#c9a24a', '#e0d4b4', '#3f5a40', '#6a3f5a', '#c8602f', '#23282c', '#8a7a5a', '#a8b0a4', '#d8788a', '#4a8a8a'];
    b.push().t(-3.05, 0, -4.4);
    const y = shelving(b, 1.42, 1.52, 4, 0.34, '#a8743e', { back: true }),
      M = mat(null, { rough: 0.5, key: 'ipaint' });
    let s = 0,
      n = 0;
    for (let i = 3; i >= 0; i--) {
      let x = -0.67;
      const per = i > 1 ? 4 : 3;
      for (let k = 0; k < per && s < DIVIDERS.length; k++, s++) {
        const c = s === 11 ? 6 : s === 12 ? 3 : s === 13 ? 1 : 28 + r.i(0, 12),
          x0 = x;
        b.cast = false;
        for (let q = 0; q < c && x < 0.655; q++, n++) {
          const d = r.r(0.0062, 0.0086),
            h = r.r(0.306, 0.316),
            z = 0.145 + r.r(-0.006, 0.004);
          b.use(M, r.pick(cs));
          b.quad([x, y[i], z], [x + d - 0.0009, y[i], z], [x + d - 0.0009, y[i] + h, z], [x, y[i] + h, z]);
          b.tint.multiplyScalar(0.55);
          b.quad([x, y[i] + h, z], [x + d - 0.0009, y[i] + h, z], [x + d - 0.0009, y[i] + h, z - 0.29], [x, y[i] + h, z - 0.29]);
          x += d;
        }
        b.cast = true;
        P.pic(b, 'div' + s, Math.min(0.58, x0 + 0.1), y[i] - 0.014, 0.1725, 0.19, { h: 0.041, rz: r.r(-0.02, 0.02) });
        x = Math.max(x + 0.02, x0 + 0.21);
      }
    }
    w.obj.records = n;
    /* on top: a lamp that is off, a moon atlas, last night's glass */
    Q.speaker(b, -0.5, 1.52, 0, 0.12, 0.34);
    N.books(b, -0.12, 1.52, 0.02, 4, 31);
    Q.plant(b, 0.24, 1.52, 0, 1, '#3f5a6a', 9);
    Q.bottles(b, 0.42, 1.52, 0.02, 3);
    b.pop();
    w.obj.shelf = V(-3.05, 1.05, -4.2);
  }
  /* where you listen */
  N.table(w, [-1.62, 0, -4.28, 0], 0.86, 0.46, 0.66, '#8a5a34');
  b.at(-1.7, 0.66, -4.28, 0.06, () => {
    b.use(darkM(), '#5a7a7a');
    b.box(0, 0, 0, 0.38, 0.1, 0.32, { r: 0.012 });
    b.use(darkM(), '#1a1816');
    b.cyl(-0.03, 0.1, 0.01, 0.13, 0.13, 0.008, 26);
    b.use(paintM(), '#c8602f');
    b.cyl(-0.03, 0.108, 0.01, 0.045, 0.045, 0.002, 16);
    b.use(chromeM(), '#c8c4b8');
    b.bar(0.15, 0.125, -0.1, 0.09, 0.115, 0.07, 0.004, 5);
  });
  Q.headphones(b, -1.34, 0.665, -4.2, 0.6);
  N.stool(w, [-1.62, 0, -3.72, 0], 0.5);
  /* behind the polka, where nobody goes */
  b.push().t(-6.12, 0, -3.2);
  Q.sleepingBag(b, '#3f5a6a', '#c8602f', v === 'day' || v === 'sat');
  if (v === 'day' || v === 'sat') Q.pillow(b, 0, 0.27, 0, 0.1, '#e0d0b4', 0.46);
  else Q.pillow(b, 0.02, 0.02, -0.78, 0.12, '#e0d0b4', 0.5);
  b.pop();
  b.at(-6.12, 0, -4.2, 0, () => {
    b.use(woodM(), '#9a7a4a');
    b.box(-0.16, 0, -0.12, 0.42, 0.3, 0.3);
    b.use(woodM(), '#6a4a2a');
    b.box(-0.16, 0.02, 0.031, 0.38, 0.26, 0.008);
    P.flat(b, 'sleep', -0.26, 0.303, -0.1, 0.3, 0.11);
    b.use(paintM(), '#e8e0cc');
    b.box(-0.26, 0.3, -0.1, 0.105, 0.002, 0.16);
    b.use(darkM(), '#8c2f24');
    b.cyl(-0.06, 0.3, -0.12, 0.02, 0.012, 0.012, 8);
    b.push().t(-0.06, 0.352, -0.13);
    b.push().rx(PI / 2);
    b.cyl(0, -0.015, 0, 0.052, 0.052, 0.035, 18);
    b.pop();
    b.use(chromeM(), '#c8c4b8');
    for (const s of [1, -1]) b.sphere(s * 0.032, 0.05, 0, 0.018, 0.014, 0.018, 8, 6);
    D.clock(b, 0, 0, -0.028, 0.046);
    b.pop();
    b.use(metalM(), '#c8b030');
    b.push()
      .t(0.22, 0.02, 0.02)
      .ry(0.9)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.017, 0.017, 0.15, 10);
    b.cyl(0, 0.15, 0, 0.018, 0.028, 0.04, 10);
    b.pop();
    Q.boots(b, 0.36, 0, 0.46, 0.4, '#5a3a2a', '#e8b84a');
  });
  w.obj.bag = V(-6.12, 0.35, -3.3);
  /* a trouble light from the garage hangs over it, and stays on so that she finds her way back at six */
  {
    const q = new Builder();
    b.push().t(-6.34, 1.42, -4.47);
    b.use(chromeM(), '#b8b4a8');
    b.box(0, 0, 0, 0.012, 0.012, 0.05);
    b.tube(
      [
        [0, 0.008, 0.012],
        [0, -0.05, 0.03],
        [0, -0.07, 0.035],
      ],
      0.004,
      5,
    );
    b.push().t(0, 0, 0.035);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      b.tube(
        [
          [0, -0.07, 0],
          [Math.sin(a) * 0.045, -0.1, Math.cos(a) * 0.045],
          [Math.sin(a) * 0.05, -0.19, Math.cos(a) * 0.05],
          [Math.sin(a) * 0.026, -0.24, Math.cos(a) * 0.026],
        ],
        0.0024,
        4,
        false,
      );
    }
    b.use(darkM(), '#c8702a');
    b.cyl(0, -0.4, 0, 0.018, 0.026, 0.16, 12);
    Q.sag(b, [0, -0.4, 0], [0.5, -1.36, -0.02], 0.1, 0.006, '#c8702a', 10);
    q.M.copy(b.M);
    q.use(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(4) }));
    q.sphere(0, -0.155, 0, 0.026, 0.036, 0.026, 10, 8);
    b.pop();
    b.pop();
    const l = w.light(-6.3, 1.2, -4.2, '#ffca88', 4.2, 3.2, { mesh: q.build(w.scene).children as any, tag: 'bag' });
    l.on = v === 'night' || v === 'after';
  }
  /* socks on a string between Polka and Hymns */
  Q.sag(b, [-6.63, 1.92, -3.9], [-5.6, 1.92, -3.86], 0.07, 0.0025, '#d8cfb8', 8);
  for (const [x, c] of [
    [-6.35, '#c8a04a'],
    [-6.22, '#c8a04a'],
    [-5.95, '#7a3a4a'],
  ] as const) {
    b.use(clothM(), c);
    b.box(x, 1.66, -3.88, 0.08, 0.2, 0.02, { r: 0.009 });
    b.box(x, 1.63, -3.85, 0.08, 0.06, 0.08, { r: 0.02 });
  }
  Q.stepStool(b, -4.35, 0, -4.2, 0.2);
  if (v === 'night') {
    b.use(clothM(), '#a83a2c');
    for (const [i, c] of ['#a83a2c', '#c8a04a', '#5a7a5a', '#4a5a7a'].entries()) {
      b.col(c);
      b.box(-4.36, 0.425 + i * 0.062, -4.27, 0.4, 0.06, 0.28, { r: 0.025 });
    }
  }
  b.at(0, 0, -1.09, PI, () => {
    P.pic(b, 'bert0', 2.2, 1.5, 0.002, 0.2, { rz: 0.04, curl: 0.02 });
    b.use(chromeM(), '#8a8a82');
    b.box(5.2, 1.6, 0.02, 0.5, 0.03, 0.03);
    b.push().t(5.2, 1.6, 0.06);
    Q.jacket(b, '#6a7a5a', { trim: '#3a4a34', L: 0.6, hanger: false, thin: 0.9 });
    b.pop();
  });
}
// ================================================================ the transmitter
function transmitter(w: World, v: StationV, P: Paper, L: Leds, D: Dials) {
  const b = w.b,
    X0 = -0.5,
    X1 = 1.06,
    Z0 = -4.5,
    Z1 = -2.7,
    cx = 0.24,
    cz = -3.72;
  /* a cage of wire, because of what is in it */
  wire(b, X0, Z1, 0.02, Z1);
  wire(b, 0.86, Z1, X1, Z1);
  b.box(0.44, 2.12, Z1, 0.84, 0.04, 0.04);
  wire(b, X1, Z1, X1, Z0);
  w.phys.box((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, 0, 2.3, 0, { nocam: true });
  /* its gate: `w.obj.cage` turns. Nobody opens it while the valve is lit */
  const gate = part(
    w,
    0.03,
    0,
    Z1,
    (q) => {
      q.use(metalM(), '#6a7468');
      for (let i = 0; i <= 9; i++) q.box(0.02 + i * 0.087, 0.05, 0, 0.007, 2.03, 0.007);
      for (let i = 0; i <= 8; i++) q.box(0.41, 0.05 + i * 0.25, 0.003, 0.8, 0.008, 0.007);
      for (const x of [0.01, 0.81]) q.box(x, 0.04, 0, 0.03, 2.05, 0.03);
      for (const y of [0.04, 2.06]) q.box(0.41, y, 0, 0.8, 0.03, 0.03);
      q.use(chromeM(), '#c8a85a');
      q.box(0.79, 1.02, 0.03, 0.05, 0.06, 0.025, { r: 0.005 });
      q.tube(
        [
          [0.775, 1.08, 0.03],
          [0.775, 1.115, 0.03],
          [0.805, 1.115, 0.03],
          [0.805, 1.08, 0.03],
        ],
        0.005,
        5,
      );
      P.pic(q, 'danger', 0.4, 1.86, 0.012, 0.36);
    },
    true,
  );
  w.obj.cage = gate;
  /* the set itself: a grey desk with six gauges, and the valve on top like something in a church */
  b.push().t(cx, 0, cz);
  b.use(metalM(), '#4a5a5a');
  b.box(0, 0, 0, 1.24, 0.88, 0.72, { r: 0.02 });
  b.use(metalM(), '#3a4646');
  b.box(0, 0.2, 0.361, 1.12, 0.62, 0.012, { r: 0.004 });
  b.use(aluM(), '#c8c0a8');
  b.box(0, 0.88, 0, 1.28, 0.025, 0.76, { r: 0.008 });
  for (let i = 0; i < 6; i++) D.round(b, -0.45 + i * 0.18, 0.66, 0.372, 0.074, 4 + i, i === 1 || i === 5 ? { red: 0.8 } : {});
  for (const [x, R] of [
    [-0.42, 0.05],
    [-0.2, 0.035],
    [0.02, 0.05],
  ]) {
    b.use(darkM(), '#1a1816');
    b.push()
      .t(x, 0.42, 0.37)
      .rx(PI / 2);
    b.cyl(0, 0, 0, R, R * 0.86, 0.04, 18);
    b.pop();
    b.use(paintM(), '#e8e0cc');
    b.box(x, 0.42 + R * 0.4, 0.411, 0.004, R * 0.5, 0.001);
  }
  for (const [i, c] of ['#5aff8a', '#5aff8a', '#ff4a2a', '#ffb03a'].entries())
    L.put(b, 0.22 + i * 0.09, 0.42, 0.372, 0.028, 0.028, c, i === 2 ? 0.2 : 2.6, { g: 1 });
  b.use(darkM(), '#a8281c');
  b.box(0.4, 0.26, 0.37, 0.2, 0.05, 0.05, { r: 0.01 });
  /* porcelain, copper, and three lamps nobody ever reads by */
  b.use(mat(null, { rough: 0.25, key: 'china' }), '#efe8d6');
  b.lathe(
    0,
    0.905,
    0.02,
    [
      [0.16, 0],
      [0.165, 0.03],
      [0.12, 0.05],
      [0.13, 0.08],
      [0.1, 0.1],
      [0.11, 0.13],
      [0.001, 0.135],
    ],
    20,
  );
  for (const s of [1, -1]) b.cyl(s * 0.36, 0.905, 0.12, 0.07, 0.06, 0.05, 14);
  b.use(chromeM(), '#c8703a');
  const c: number[][] = [];
  for (let i = 0; i <= 84; i++) c.push([0.38 + Math.cos((i / 14) * TAU) * 0.115, 1.0 + i * 0.0052, -0.16 + Math.sin((i / 14) * TAU) * 0.115]);
  b.tube(c, 0.011, 6);
  b.tube(
    [
      [0.38 + 0.115, 1.43, -0.16],
      [0.3, 1.68, -0.1],
      [0.05, 1.72, 0.0],
      [0, 1.66, 0.02],
    ],
    0.008,
    6,
  );
  b.tube(
    [
      [-0.36, 1.32, 0.12],
      [-0.3, 1.52, 0.05],
      [-0.1, 1.56, 0.02],
      [0, 1.64, 0.02],
    ],
    0.007,
    6,
  );
  /* what stands inside the glass */
  b.use(metalM(), '#3a3c40');
  b.cyl(0, 1.16, 0.02, 0.062, 0.062, 0.26, 16);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.push().t(0, 0, 0.02).ry(a);
    b.box(0, 1.17, 0.078, 0.004, 0.24, 0.036);
    b.pop();
  }
  b.use(aluM(), '#b8b4a8');
  b.cyl(0, 1.04, 0.02, 0.012, 0.012, 0.12, 6);
  b.cyl(0, 1.42, 0.02, 0.02, 0.012, 0.2, 8);
  b.use(paneM(), '#d0d8ff');
  const env = [
    [0.075, 0],
    [0.11, 0.04],
    [0.145, 0.14],
    [0.15, 0.26],
    [0.135, 0.38],
    [0.085, 0.48],
    [0.03, 0.55],
    [0.022, 0.6],
    [0.001, 0.61],
  ];
  b.lathe(0, 1.035, 0.02, env, 22);
  for (const s of [1, -1])
    b.lathe(
      s * 0.36,
      0.95,
      0.12,
      [
        [0.03, 0],
        [0.055, 0.05],
        [0.058, 0.2],
        [0.03, 0.29],
        [0.012, 0.36],
        [0.001, 0.365],
      ],
      14,
    );
  b.pop();
  const gl = new THREE.MeshBasicMaterial({ color: '#7a4cff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    q = new Builder();
  gl.color.multiplyScalar(0.7);
  q.use(gl);
  q.t(cx, 0, cz);
  q.lathe(
    0,
    1.06,
    0.02,
    [
      [0.06, 0],
      [0.1, 0.06],
      [0.12, 0.2],
      [0.105, 0.34],
      [0.05, 0.46],
      [0.001, 0.5],
    ],
    18,
  );
  q.lathe(
    0,
    1.08,
    0.02,
    [
      [0.03, 0],
      [0.075, 0.06],
      [0.085, 0.18],
      [0.07, 0.3],
      [0.001, 0.4],
    ],
    14,
  );
  for (const s of [1, -1])
    q.lathe(
      s * 0.36,
      0.97,
      0.12,
      [
        [0.02, 0],
        [0.044, 0.05],
        [0.044, 0.17],
        [0.012, 0.25],
        [0.001, 0.26],
      ],
      12,
    );
  const fil = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a4a').multiplyScalar(4) }),
    q2 = new Builder();
  q2.t(cx, 0, cz);
  q2.use(fil);
  q2.cyl(0, 1.12, 0.02, 0.05, 0.05, 0.014, 14);
  for (const s of [1, -1]) q2.cyl(s * 0.36, 0.99, 0.12, 0.014, 0.014, 0.05, 8);
  const h = halo('#7a55ff', 1.5, 0.4);
  h.position.set(cx, 1.32, cz + 0.06);
  w.scene.add(h);
  const l = w.light(cx + 0.1, 1.34, cz + 0.3, '#7f5cff', 6.5, 6.5, {
    mesh: [...q.build(w.scene).children, ...q2.build(w.scene).children] as THREE.Mesh[],
    halo: h,
    tag: 'gear',
    pri: 1.4,
  });
  const base = gl.color.clone();
  gl.userData.b = base.clone();
  w.ups.push((_d, t) => {
    const k = 0.72 + 0.62 * (w.obj.voice || 0) + 0.03 * Math.sin(t * 2.1);
    gl.userData.b.copy(base).multiplyScalar(k);
    l.i = 6.5 * k;
    h.userData.o = 0.34 * k;
  });
  w.obj.valve = l;
  w.obj.valveAt = V(cx, 1.32, cz + 0.02);
  /* the duct that carries the heat away. Everybody dries their mittens on it */
  b.use(metalM(), '#8a928c');
  b.cyl(cx - 0.42, 0.9, cz - 0.22, 0.085, 0.085, 1.85, 14);
  for (const y of [1.3, 1.9, 2.5]) b.cyl(cx - 0.42, y, cz - 0.22, 0.092, 0.092, 0.03, 14, { cap: false });
  /* log book on the wire, hot tea underneath */
  b.at(X1 + 0.012, 0, 0, PI / 2, () => {
    b.use(woodM(), '#6a4a2a');
    b.box(3.05, 1.12, 0.006, 0.28, 0.38, 0.01);
    P.pic(b, 'txlog', 3.05, 1.3, 0.0125, 0.25);
    b.use(chromeM(), '#b8b4a8');
    b.box(3.05, 1.47, 0.014, 0.1, 0.03, 0.012);
  });
  w.obj.txlog = V(X1 + 0.1, 1.3, -3.05);
  /* a spare strip light leaning on the cage. It is not plugged in */
  {
    const f = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8ccff').multiplyScalar(2.6) }),
      g = part(w, 1.16, 0, -4.18, (q) => {
        q.push().rx(-0.14);
        q.use(f);
        q.cyl(0, 0.03, 0, 0.019, 0.019, 1.14, 10);
        q.use(aluM(), '#c8c4b8');
        for (const y of [0.012, 1.17]) q.cyl(0, y, 0, 0.0195, 0.0195, 0.022, 10);
        q.pop();
      }) as any;
    g.k = 0;
    const c0 = f.color.clone();
    w.obj.spare = g;
    w.ups.push((dt, t) => {
      const a = E.player.a ? Math.hypot(E.player.pos.x - 1.2, E.player.pos.z + 3.6) : 9,
        n = (g.held ? 1 : smooth(1.5, 0.75, a) * 0.6) * l.v;
      g.k = damp(g.k, n * (0.9 + 0.1 * Math.sin(t * 31) * Math.sin(t * 13)), 7, dt);
      f.color.copy(c0).multiplyScalar(0.07 + 0.93 * g.k);
    });
  }
  /* records nobody has filed yet */
  N.table(w, [2.28, 0, -4.18, 0], 1.24, 0.5, 0.62, '#7a5a3a');
  Q.lpCrate(b, 1.88, 0.62, -4.16, 0.04, 1, 24, '#a8402c');
  Q.lpCrate(b, 2.3, 0.62, -4.17, -0.03, 2, 20, '#2f5a7a');
  if (v !== 'day') Q.lpCrate(b, 2.71, 0.62, -4.16, 0.05, 3, 26, '#c8a03a');
  Q.lpCrate(b, 2.05, 0, -4.2, 0.1, 4, 18, '#3f6a4a');
  Q.lpCrate(b, 2.5, 0, -4.18, -0.08, 5, 28, '#a8402c');
  Q.gearRack(b, 3.35, -4.27, 0, { seed: 3, leds: L, dials: D, ch: 13 });
  Q.gearRack(b, 3.95, -4.27, 0, { seed: 6, leds: L, dials: D, ch: 15, col: '#5a5f50' });
  Q.gearRack(b, 6.66, -4.2, -PI / 2, { seed: 9, leds: L, dials: D, ch: 17, H: 1.8, col: '#3f4a52' });
  /* Bert's bench, where the radios of Marrow come to die */
  N.table(w, [6.5, 0, -2.6, -PI / 2], 1.7, 0.66, 0.86, '#8a7050');
  N.crate(b, 6.5, 0.86, -3.2, 0.3, 0.36, 0.24);
  b.at(6.5, 0.862, -2.5, -PI / 2, () => {
    b.use(clothM(), '#4a6a4a');
    b.box(0, 0, 0.02, 0.8, 0.006, 0.44);
    b.use(aluM(), '#9a9688');
    b.box(-0.05, 0.006, 0, 0.34, 0.07, 0.24, { r: 0.004 });
    for (const [x, z, k] of [
      [-0.16, 0.05, 0.08],
      [-0.07, -0.05, 0.1],
      [0.03, 0.04, 0.07],
      [0.08, -0.06, 0.09],
    ]) {
      b.use(paneM(), '#c8d8d0');
      b.cyl(x, 0.076, z, 0.016, 0.013, k, 10);
      b.use(darkM(), '#3a3a38');
      b.cyl(x, 0.076, z, 0.007, 0.007, k * 0.7, 6);
    }
    b.use(chromeM(), '#b8b4a8');
    b.bar(0.22, 0.01, 0.12, 0.42, 0.012, 0.02, 0.005, 5);
    b.use(darkM(), '#c8602f');
    b.bar(0.36, 0.014, 0.05, 0.5, 0.016, -0.02, 0.012, 6);
    Q.mug(b, -0.5, 0, 0.12, '#5a7a4a');
  });
  b.at(6.905, 0, -2.6, -PI / 2, () => {
    b.use(woodM(), '#b89a6a');
    b.box(0, 1.2, 0.004, 1.6, 0.72, 0.014);
    const r = rng(8);
    for (let i = 0; i < 9; i++) {
      const x = -0.68 + i * 0.17,
        k = i % 4;
      b.use(chromeM(), '#8a8a82');
      if (k === 0) b.box(x, 1.36, 0.03, 0.016, 0.3, 0.012, { r: 0.004 });
      else if (k === 1) {
        b.box(x, 1.44, 0.03, 0.012, 0.18, 0.01);
        b.use(darkM(), r.pick(['#c8402c', '#e8b84a', '#2f5a8a']));
        b.box(x, 1.6, 0.03, 0.026, 0.12, 0.024, { r: 0.008 });
      } else if (k === 2) {
        b.use(darkM(), '#2a2826');
        b.cyl(x, 1.4, 0.03, 0.05, 0.05, 0.02, 14);
      } else {
        b.use(woodM(), '#8a5a34');
        b.box(x, 1.32, 0.03, 0.026, 0.3, 0.02);
        b.use(metalM(), '#5a5c58');
        b.box(x, 1.61, 0.03, 0.11, 0.045, 0.035, { r: 0.006 });
      }
    }
  });
  /* the panel nobody has opened since 1951 */
  b.push().t(3.0, 1.0, -1.1).ry(PI);
  b.use(metalM(), '#6a746a');
  b.box(0, 0, 0.07, 0.6, 0.9, 0.14, { r: 0.012 });
  b.use(metalM(), '#7c867c');
  b.box(0, 0.04, 0.145, 0.52, 0.82, 0.012, { r: 0.006 });
  b.use(chromeM(), '#b8b4a8');
  b.box(0.2, 0.42, 0.16, 0.03, 0.09, 0.02);
  for (const s of [0.18, 0.7]) b.cyl(-0.27, s, 0.15, 0.01, 0.01, 0.07, 6);
  b.use(metalM(), '#5a645c');
  b.cyl(0, 0.9, 0.05, 0.026, 0.026, 0.86, 10);
  b.cyl(0.14, 0.9, 0.05, 0.018, 0.018, 0.86, 10);
  b.pop();
  w.obj.breaker = V(3.0, 1.35, -1.4);
  /* the one the dam rings on */
  N.wallphone(w, [3.66, 1.42, -1.09, PI], '#5a6a5e');
  w.obj.phone2 = V(3.66, 1.4, -1.25);
  /* somewhere to wash a mug */
  b.at(4.7, 0, -1.09, PI, () => {
    b.use(mat(null, { rough: 0.25, key: 'china' }), '#d8d4c8');
    b.box(0, 0.62, 0.24, 0.56, 0.26, 0.44, { r: 0.03 });
    b.use(darkM(), '#8a8a80');
    b.box(0, 0.872, 0.24, 0.46, 0.012, 0.34, { r: 0.004 });
    b.use(chromeM(), '#c8c4b8');
    b.tube(
      [
        [0, 1.06, 0.0],
        [0, 1.1, 0.1],
        [0, 1.08, 0.2],
        [0, 1.03, 0.21],
      ],
      0.012,
      7,
    );
    for (const s of [1, -1]) b.sphere(s * 0.09, 1.07, 0.04, 0.02, 0.02, 0.02, 8, 6);
    b.use(metalM(), '#8a8a84');
    b.cyl(0, 0, 0.16, 0.022, 0.022, 0.62, 8);
    b.use(clothM(), '#c8c0b0');
    b.box(0.42, 0.92, 0.03, 0.2, 0.42, 0.02, { r: 0.008 });
    b.solid(0, 0, 0.22, 0.56, 0.88, 0.44, { nocam: true });
  });
  Q.broom(b, 5.42, 0, -1.2, PI, 0.1);
  Q.bucket(b, 4.7, 0, -1.55, '#7a8a8a');
  b.at(0, 0, -4.512, 0, () => {
    P.pic(b, 'bert1', 4.42, 1.45, 0.002, 0.2, { rz: -0.05, curl: 0.02 });
    b.use(darkM(), '#1c1a18');
  });
  Q.coil(b, 5.95, 0, -4.1, 0.2, '#c8602f', 4, 0.012);
  if (v === 'final') {
    /* Saturday night: every extension cord they own */
    b.use(darkM(), '#d8782a');
    b.tube(
      [
        [3.0, 1.0, -1.22],
        [2.9, 0.4, -1.3],
        [2.6, 0.02, -1.4],
        [1.7, 0.014, -1.5],
        [1.45, 0.014, -0.9],
        [0.6, 0.014, -0.4],
        [-1.0, 0.014, -0.5],
        [-1.45, 0.014, 0.2],
        [-1.3, 0.014, 1.4],
        [-0.7, 0.014, 2.6],
        [-0.62, 0.014, 3.6],
        [-0.6, 0.3, 4.2],
      ],
      0.011,
      6,
    );
    b.use(darkM(), '#1c1a18');
    b.tube(
      [
        [3.15, 1.0, -1.22],
        [3.2, 0.3, -1.5],
        [3.6, 0.016, -2.0],
        [4.6, 0.016, -2.8],
        [5.2, 0.016, -4.0],
        [5.3, 0.016, -4.9],
        [5.5, 0.0, -5.6],
        [5.75, 0.2, -6.3],
      ],
      0.016,
      6,
    );
    P.pic(b, 'wires', 0, -50, 0, 0.01);
  }
  return l;
}
// ================================================================ outside
function outside(w: World, v: StationV, r: ReturnType<typeof rng>, gy: number, nt: boolean) {
  const b = w.b,
    H = 2.75,
    A = mat('asphalt', { bump: 0.45 }),
    g = mat('grass'),
    calm = nt && v !== 'final';
  b.cast = false;
  X.terrain(
    w,
    [-64, -40, 64, 108],
    4,
    (x, z) => (z > 5 && z < 23 && Math.abs(x) < 17 ? A : g),
    (x, z) => C('#fff').multiplyScalar(0.85 + 0.3 * noise2(x * 0.3, z * 0.3)),
    -0.02,
  );
  X.strip(
    w,
    [
      [-19, 14],
      [19, 14],
    ],
    17,
    { m: A, y: 0.03, crown: 0 },
  );
  X.strip(
    w,
    [
      [10, 22],
      [16, 46],
      [30, 74],
    ],
    6,
    { m: A, y: 0.05 },
  );
  b.use(mat(null, { rough: 0.8, decal: true, key: 'line' }), '#d8d2bc');
  for (let i = 0; i < 9; i++) b.box(-12 + i * 3, gy + 0.045, 9.2, 0.1, 0.006, 4.6);
  b.cast = true;
  N.floor(w, -7.6, 4.6, 7.6, 6.2, -0.03, mat('concrete', { bump: 0.5 }), '#d8d2c4');
  b.use(mat('concrete', { bump: 0.5 }), '#c8c2b4');
  b.box(0, -0.4, 5.42, 15.2, 0.36, 1.62);
  b.box(0, H, 0, 14.6, 0.3, 9.8);
  b.use(mat('brick'), '#c8a890');
  b.box(0, H + 0.3, 4.75, 14.6, 0.55, 0.16);
  board(b, 0, H + 1.35, 4.8, 5, 1.2, 'WMRW', { sub: '1310 on your dial', bg: '#1c2f3c', fg: '#ffb454', lit: v === 'final' ? 0.1 : nt ? 1.4 : 0.7 });
  b.use(woodM(), '#7a5230');
  b.box(-3.7, 0.36, 5.05, 1.5, 0.05, 0.36);
  for (const s of [-0.6, 0.6]) b.box(-3.7 + s, -0.04, 5.05, 0.06, 0.4, 0.3);
  /* a lamp over the door. Moths, naturally */
  b.push().t(-5.6, 2.42, 4.7);
  b.use(mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' }), '#2f5a4a');
  b.tube(
    [
      [0, 0.02, 0],
      [0, 0.12, 0.1],
      [0, 0.1, 0.22],
    ],
    0.012,
    6,
  );
  b.lathe(
    0,
    0,
    0.22,
    [
      [0.13, 0],
      [0.1, 0.05],
      [0.03, 0.1],
      [0.001, 0.11],
    ],
    16,
  );
  b.pop();
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 9), glow('#ffbe78', 7)),
    hp = halo('#ffbe78', 1.1, 0.6);
  bulb.position.set(-5.6, 2.4, 4.92);
  hp.position.copy(bulb.position);
  w.scene.add(bulb, hp);
  const porch = w.light(-5.6, 2.3, 5.0, '#ffbe78', 11, 7, { mesh: bulb, halo: hp, tag: 'porch', moths: true });
  porch.on = calm;
  w.obj.porch = porch;
  const l1 = X.streetLamp(w, -7.6, 12.6, 0, { on: calm, y: gy, tag: 'lot' }),
    l2 = X.streetLamp(w, 8.2, 13.4, 0, { on: calm, y: gy, tag: 'lot' });
  w.obj.lot = [l1, l2];
  w.obj.moths = glowsOf(w).moths;
  {
    /* on Saturday afternoon she leaves the window its lake */
    const vb = new Builder(w.phys),
      [vx, vz] = v === 'sat' ? [-10.2, 9.4] : [-3.2, 10.4];
    vb.push()
      .t(vx, gy + 0.03, vz)
      .ry(PI);
    carBody(vb, 'van', '#efe2c4', {});
    vb.pop();
    w.obj.van = pack(vb, w.scene);
    w.phys.box(vx, vz, 2, 4.9, -1, 2.2);
  }
  if (v !== 'final') parkedCar(b, 'hatch', '#c8842c', 5.6, gy + 0.03, 9.4, 0.04);
  /* round the back: the generator that starts on the third pull */
  b.push().t(5.95, gy, -6.35);
  b.use(mat('concrete', { bump: 0.5 }), '#b0aa9c');
  b.box(0, 0, 0, 1.6, 0.08, 1.2);
  b.use(metalM(), '#8a3a2a');
  b.box(0, 0.22, 0, 1.1, 0.5, 0.6, { r: 0.02, solid: true });
  b.use(metalM(), '#3a4240');
  b.box(0, 0.08, 0, 1.2, 0.14, 0.5);
  b.cyl(-0.32, 0.72, 0, 0.14, 0.14, 0.3, 14);
  b.cyl(0.4, 0.72, -0.12, 0.028, 0.028, 0.7, 8);
  b.use(aluM(), '#b8b4a8');
  b.box(0.2, 0.34, 0.305, 0.4, 0.26, 0.01, { r: 0.004 });
  b.use(darkM(), '#1a1816');
  b.push()
    .t(-0.58, 0.46, 0)
    .rz(PI / 2);
  b.cyl(0, 0, 0, 0.13, 0.13, 0.05, 16);
  b.pop();
  b.use(woodM(), '#7a6a50');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.92, 0, q * 0.7, 0.08, 2.0 + q * 0.1, 0.08, { solid: true });
  b.push().t(0, 2.02, 0).rx(0.07);
  b.use(metalM(), '#7a847c');
  b.box(0, 0, 0, 2.2, 0.03, 1.8);
  b.pop();
  b.pop();
  tower(w, -15.4, 17.4, 32);
  X.pole(w, 15.6, 6, 0.4);
  const f = new Flora(w),
    gap = (x: number, z: number) => z > 22 && Math.abs(x + 1) < 5 + (z - 4) * 0.4;
  f.cell = 400;
  for (let i = 0; i < 52; i++) {
    const a = r() * TAU,
      R = r.r(25, 48),
      x = Math.cos(a) * R,
      z = 12 + Math.sin(a) * R;
    if ((z > 22 && Math.abs(x - 14) < 9) || gap(x, z)) continue;
    if (r() < 0.6) f.pine(x, z, { h: r.r(9, 16), seed: i });
    else f.maple(x, z, { h: r.r(7, 10), seed: i });
  }
  for (const [x, z, h] of [
    [-17.5, 34, 13],
    [-20, 39, 15],
    [21.5, 44, 12],
  ])
    f.pine(x, z, { h, seed: x });
  f.hedge(-11, 5.4, -8, 5.4, 0.9);
  f.grass([-22, -11, 22, -5], 420, () => false);
  f.litter([-17, 5, 17, 23], 420, () => false);
  const n0 = w.scene.children.length;
  f.done();
  for (const o of w.scene.children.slice(n0)) o.traverse((m) => (m.castShadow = false));
  /* the lake, and Marrow on the other side of the bay */
  const far = nt ? ['#0c1424', '#101a2c', '#141f34'] : v === 'sat' ? ['#a86a34', '#7a6a3e', '#8f9a96'] : ['#8a6a48', '#6a7058', '#98a2a2'];
  X.hills(w, 172, 8, far[0], -1.15, 1.15, -7, 5);
  X.hills(w, 188, 17, far[1], -1.2, 1.2, -7, 11);
  X.hills(w, 214, 27, far[2], -1.3, 3.4, -8, 7);
  const lights: { p: number[]; s: number; c: any; o: number }[] = [];
  if (nt)
    for (let i = 0; i < 40; i++) {
      const z = r.r(158, 176),
        x = r.r(-0.6, 0.6) * z;
      lights.push({
        p: [x, -4.4 + Math.pow(r(), 1.7) * 9, z],
        s: r.r(1.4, 3.2),
        c: r.pick(['#ffc070', '#ffd8a0', '#a8c8ff', '#ffb860']),
        o: v === 'final' ? 0 : 0.75,
      });
    }
  else
    for (let i = 0; i < 46; i++) {
      /* houses you can count when the sun is on them */
      const a = (i / 46 - 0.5) * 1.25 + r.r(-0.01, 0.01),
        R = r.r(165, 171);
      b.use(paintM(), r.pick(['#f0e8d4', '#e4dcc8', '#c8d0c4', '#d8b48a', '#b85a3a']));
      b.push()
        .t(Math.sin(a) * R, -6.2 + r() * 1.6, Math.cos(a) * R)
        .ry(a);
      b.cast = false;
      b.box(0, 0, 0, r.r(3, 5), r.r(2, 3), 3);
      b.col('#5a4a40');
      b.box(0, 2.6, 0, 3.6, 0.9, 2.6);
      b.pop();
      b.cast = true;
    }
  const fl = farLamps(lights.length ? lights : [{ p: [0, -99, 0], s: 1, c: '#000', o: 0 }]);
  w.scene.add(fl.mesh);
  w.obj.townL = fl.list;
  const lk = lake(20, 20, {
    deep: nt ? '#060d18' : '#24444c',
    sky: nt ? '#1a2a48' : v === 'sat' ? '#8aa4b0' : '#9ab0b4',
    low: nt ? '#2c3c56' : v === 'sat' ? '#f0cf9c' : '#ccd0c4',
    glit: nt ? '#a8c0f0' : v === 'sat' ? '#ffe0a8' : '#fff0d8',
    chop: 0.8,
    lamps: lights.slice(0, 12).map((l) => {
      const c = new THREE.Color(l.c).multiplyScalar(v === 'final' ? 0 : 1.4);
      return [l.p[0], l.p[1] + 4, l.p[2], c.r, c.g, c.b];
    }),
  });
  {
    const q = new THREE.PlaneGeometry(420, 130);
    q.rotateX(-PI / 2);
    q.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(9), 1));
    lk.geometry.dispose();
    lk.geometry = q;
    lk.position.set(0, -5.7, 151);
    w.scene.add(lk);
  }
  w.scene.add(mist(10, [-30, 26, 30, 84], -2, 16, nt ? '#50648a' : '#d0d4cc', v === 'sat' ? 0.04 : 0.08, 5));
  {
    const d = motes(v === 'sat' ? 110 : 60, [6, 2.4, 5], {
      c: '#ffe0b0',
      size: 0.01,
      vel: [0.02, 0.01, 0.02],
      swirl: 0.2,
      add: true,
      kind: 'dot',
      op: v === 'sat' ? 0.5 : 0.22,
    } as any) as any;
    w.scene.add(d);
    w.ups.push(() => d.follow?.(E.cam));
  }
}
function marks(w: World, gy: number) {
  w.mark('door', -5.6, 5.4, PI, -0.03)
    .mark('lobby', -4.9, 3.2, PI, 0)
    .mark('hallL', -4.4, -0.3, PI / 2, 0)
    .mark('hallR', 3.6, -0.3, -PI / 2, 0)
    .mark('chair', 0.05, 3.02, 0, 0)
    .mark('booth', -0.9, 1.4, 0, 0)
    .mark('boothL', -1.1, 3.0, 0, 0)
    .mark('window', 0.9, 3.0, 0, 0)
    .mark('live', 4.4, 1.5, 0, 0)
    .mark('table', 4.4, 2.6, 0, 0)
    .mark('tableL', 3.2, 3.0, PI / 2, 0)
    .mark('tableR', 5.5, 2.9, -PI / 2, 0)
    .mark('board', 6.1, 3.7, PI / 2, 0)
    .mark('parts', 3.3, 1.35, -PI / 2, 0)
    .mark('couch', 6.0, 2.2, -PI / 2, 0)
    .mark('lib', -3.2, -2.2, PI, 0)
    .mark('rack', 2.2, -3.3, PI, 0)
    .mark('breaker', 3.0, -1.8, 0, 0)
    .mark('back', 5.2, -3.8, PI, 0)
    .mark('backout', 5.12, -5.97, 0, gy)
    .mark('lot', 0, 8.6, PI, gy)
    .mark('van', -4.8, 10.8, PI / 2, gy)
    .mark('lamp3', 1.4, 18.6, PI, gy)
    /* new ones */
    .mark('guest', -3.4, 3.0, PI / 2, 0)
    .mark('cards', -3.4, 2.45, PI / 2, 0)
    .mark('vend', -3.7, 1.35, PI / 2, 0)
    .mark('seat', 1.28, 3.02, 0, 0)
    .mark('tapes', 1.35, 0.95, PI / 2, 0)
    .mark('turntables', 1.3, 2.4, PI / 2, 0)
    .mark('log', -1.15, 3.05, 0, 0)
    .mark('valve', 0.45, -2.05, PI, 0)
    .mark('spare', 1.6, -3.5, -2.4, 0)
    .mark('shelf', -3.05, -3.5, PI, 0)
    .mark('bag', -6.1, -1.7, PI, 0)
    .mark('bench', 5.85, -2.5, PI / 2, 0)
    .mark('sink', 4.7, -1.95, 0, 0)
    .mark('porch', -4.3, 5.7, PI, -0.03);
}

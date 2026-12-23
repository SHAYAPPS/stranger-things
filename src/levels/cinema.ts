// Two picture houses that are one. When they moved the town in 1951 they moved the projector with it, so what is thrown on the wall of the Vista
// falls on the wall of the Lyric as well, twelve fathoms down. Both stand in this level, far apart, and a scene can cut between them in a frame.
import * as THREE from 'three';
import { E } from '../core/engine';
import { type Env, World } from '../core/world';
import { lerp, PI } from '../core/util';
import { Builder } from '../gfx/builder';
import { mat } from '../gfx/materials';
import { loon } from '../kit/landmarks';
import { Airs, type Air } from './cinema/air';
import { lamp, under } from './cinema/beam';
import { booth, type BoothKit, type Machine } from './cinema/booth';
import { Crowd, FREE, TWO } from './cinema/crowd';
import { foyer, type Foyer } from './cinema/foyer';
import { ticketTex } from './cinema/paper';
import { Show } from './cinema/film';
import { hall, type Hall } from './cinema/hall';
import { BOOTH, HALL, LENS, PER_ROW, PICTURE, rowZ, SEATS, slope, type House } from './cinema/plan';
export type CinemaWhen = 'both';
/** what a scene finds in `s.w.obj`: `const o = s.w.obj as unknown as Cinema` */
export interface Cinema {
  /** the film, for both houses at once */
  show: Show;
  /** the two halls: seats, screen, the way out (`door`) */
  lyric: Hall;
  vista: Hall;
  foyers: { lyric: Foyer; vista: Foyer };
  /** everybody who sits down there */
  aud: Crowd;
  /** the real one, in the booth of the Vista */
  machine: Machine;
  booths: [BoothKit, BoothKit];
  airs: Airs;
  /** the tin with the last reel of the Tenant, in the booth of the Lyric: visible = false when somebody has taken it */
  reel: THREE.Object3D;
  /** ADMIT ONE, No. 37, on the seat that has its cushion down */
  ticket: THREE.Object3D;
  /** he has paid */
  duane: THREE.Object3D;
  /** good places for a camera, by name: `lyric.wide`, `vista.machine` .. */
  cams: Record<string, Cam>;
}
const DEEP: Env = {
  bg: '#071a1e',
  fog: { c: '#0e2f35', sun: '#2f6f69', d: 0.034, k: 0.02, y: 0, max: 0.97 },
  sun: { c: '#e8f0dc', i: 0, dir: [0, 0.2, 1] },
  hemi: { s: '#5fa0a2', g: '#22342f', i: 1.15 },
  env: 0.24,
  deep: true,
  caus: '#1d4a45',
  wind: 1.3,
  rim: '#2f7a78',
  amb: 'lyric',
  interior: true,
  surface: 'silt',
  post: { exposure: 1.25, bloom: 0.7, thresh: 1, sat: 1, contrast: 1.05, shadow: '#5f8486', high: '#8e8468', vig: 0.55, ca: 0.0018 },
};
const DRY: Env = {
  bg: '#0b0907',
  fog: { c: '#1b1511', d: 0.008, k: 0.02, max: 0.9 },
  sun: { c: '#fff0d8', i: 0, dir: [0, 0.2, 1] },
  hemi: { s: '#8a745c', g: '#241a14', i: 0.42 },
  env: 0.22,
  wind: 0.12,
  rim: '#3a2c20',
  amb: 'cinema',
  interior: true,
  surface: 'carpet',
  post: { exposure: 1.25, bloom: 0.55, thresh: 1, sat: 1.02, contrast: 1.05, shadow: '#7a7c84', high: '#8a8070', vig: 0.5 },
};
/** upstairs, where it is warm: one lamp on a bent neck, and what comes in through the roof */
const BOOTHS: Record<string, Partial<Env>> = {
  vista: {
    amb: 'projection',
    fog: { c: '#241a12', d: 0.004, k: 0, max: 0.5 },
    hemi: { s: '#a88a68', g: '#3a2a20', i: 0.62 },
    post: { exposure: 1.22, bloom: 0.55, thresh: 1, sat: 1.04, contrast: 1.04, shadow: '#7a7880', high: '#8c8068', vig: 0.42 },
  },
  lyric: { hemi: { s: '#5fa0a2', g: '#22342f', i: 0.8 }, amb: 'projection' },
};
/** downstairs on a Thursday: the street comes in through the glass, and somebody has left the machine on */
const FOYERS: Record<string, Partial<Env>> = {
  vista: {
    fog: { c: '#2a2018', d: 0.006, k: 0, max: 0.5 },
    hemi: { s: '#a89a88', g: '#3a2a22', i: 0.7 },
    post: { exposure: 1.25, bloom: 0.5, thresh: 1, sat: 1.05, contrast: 1.04, shadow: '#7a7c86', high: '#8c8068', vig: 0.42 },
  },
  lyric: { hemi: { s: '#5fa0a2', g: '#22342f', i: 0.95 } },
};
export function cinema(_v: CinemaWhen = 'both') {
  const w = new World();
  w.name = 'cinema';
  const show = new Show(),
    lit = lamp(show);
  w.disposables.push(show);
  const lyric: House = { id: 'lyric', o: new THREE.Vector3(0, 0, 0), deep: true },
    vista: House = { id: 'vista', o: new THREE.Vector3(160, 0, 0), deep: false };
  w.phys.height = (x, z) => {
    const q = x > 80 ? x - 160 : x;
    /* the passage behind the way out lies as deep as the door */
    if (q < -HALL.X && q > -HALL.X - 1.8 && Math.abs(z - HALL.exitZ + 0.25) < 0.8) return slope(HALL.exitZ);
    /* the ground goes on under the stage: a stage is climbed by its steps */
    return Math.abs(q) < HALL.X + 0.3 && z > 0 ? slope(z) : 0;
  };
  const L = hall({ w, h: lyric, lit }),
    V = hall({ w, h: vista, lit });
  /* the light of the picture on the room it is shown in */
  const glowL = w.light(0, 3.1, HALL.screenZ - 1.2, '#ffffff', 0, 17, { pri: 4 }),
    glowV = w.light(160, 3.1, HALL.screenZ - 1.2, '#ffffff', 0, 17, { pri: 4 });
  const c = new THREE.Color();
  const picture = (e: Env, l: typeof glowL, s: number, p: number, h: number) => (k: number) => {
    const P = E.pool,
      b = show.lum * show.on;
    c.copy(show.col).lerp(new THREE.Color(1, 1, 1), 0.25);
    P.sun.color.lerp(c, k);
    P.sun.intensity = lerp(P.sun.intensity, b * s, k);
    P.hemi.intensity = lerp(P.hemi.intensity, e.hemi.i + b * h, k);
    l.c.copy(c);
    l.i = b * p;
  };
  const box = (h: House, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => [h.o.x + x0, y0, z0, h.o.x + x1, y1, z1];
  const airs: Air[] = [];
  for (const h of [lyric, vista]) {
    const e = h.deep ? DEEP : DRY;
    airs.push({
      n: h.id + '.booth',
      box: box(h, BOOTH.x0 - 0.1, BOOTH.y - 0.1, BOOTH.z0 - 0.2, BOOTH.x1 + 0.1, 5.8, -0.12),
      env: { ...e, ...BOOTHS[h.id] },
    });
    airs.push({ n: h.id + '.foyer', box: box(h, -4.95, -1, -8, 11.2, 3, -0.12), env: { ...e, ...FOYERS[h.id] } });
    airs.push({ n: h.id + '.stairs', box: box(h, 3.4, -1, -8, 11.2, 5.9, -0.12), env: { ...e, ...FOYERS[h.id] } });
    airs.push({
      n: h.id,
      box: box(h, -HALL.X - 0.5, -3, -0.12, HALL.X + 0.5, HALL.H + 3, HALL.backZ + 2),
      env: e,
      each: h.deep ? picture(e, glowL, 6.5, 95, 1.1) : picture(e, glowV, 5.5, 85, 0.9),
    });
  }
  w.obj.airs = new Airs(w, airs);
  w.key = { p: LENS.clone(), t: new THREE.Vector3(0, PICTURE.y + PICTURE.h / 2, HALL.screenZ), c: '#ffffff', i: 0, ang: 0.31, r: 30 };
  lit.uniforms.uShOn.value = 1;
  w.ups.push((dt) => {
    show.up(dt);
    lit.up();
  });
  for (const h of [lyric, vista]) {
    const x = h.o.x;
    w.zone(h.id + '.foyer', [x - 4.9, -6.2, x + 11, -0.05], { surf: h.deep ? 'silt' : 'carpet', y1: 3 });
    w.zone(h.id + '.stairs', [x + 3.45, -4.7, x + 11, -3.2], { surf: 'wood' });
    w.zone(h.id + '.booth', [x + BOOTH.x0, BOOTH.z0, x + BOOTH.x1, BOOTH.z1], { surf: 'tile', y0: 2.9 });
  }
  w.zone('lyric', [-HALL.X - 0.3, 0, HALL.X + 0.3, HALL.backZ + 0.5], { surf: 'silt' });
  w.zone('vista', [160 - HALL.X - 0.3, 0, 160 + HALL.X + 0.3, HALL.backZ + 0.5], { surf: 'carpet' });
  /* the way in, and the way up */
  const F: Record<string, Foyer> = {},
    fg: Record<string, THREE.Group> = {};
  for (const h of [lyric, vista]) {
    const g = (fg[h.id] = new THREE.Group());
    const R = w.room(h.o.x + 3, h.o.z - 3.2, 12, (b) => {
      const keep = w.b;
      w.b = b;
      b.push().t(h.o.x, h.o.y, h.o.z);
      F[h.id] = foyer(w, b, { id: h.id, deep: h.deep, g, lit: h.deep });
      b.pop();
      w.b = keep;
    });
    R.g.add(g);
  }
  const LB = booth(w, lyric, show, L.g),
    VB = booth(w, vista, show, V.g),
    machine = VB.machine!;
  w.ups.push((dt) => machine.tick(dt, true));
  /* they stand in the scene by themselves, not in the hall: the hall is not drawn while somebody is upstairs in the Vista, but the shadows of whoever
     crosses the light down there have to arrive on the screen up here all the same */
  const aud = new Crowd(w, lyric, show, [1984]);
  w.scene.add(aud.g);
  aud.fold = (i, up) => L.seats.fold(i, up);
  for (let i = 0; i < SEATS.length; i++) L.seats.fold(i, FREE.none.includes(i) || i === FREE.yours || i === FREE.loon, true);
  for (const o of aud.souls) if (o.gone) L.seats.fold(o.seat, true, true);
  /* a place that somebody small would fit into, and it is the only one with its cushion down */
  L.seats.fold(FREE.yours, false, true);
  for (const i of FREE.kept) V.seats.fold(i, false, true);
  const ticket = new THREE.Group(),
    duane = new THREE.Group();
  {
    const q = SEATS[FREE.yours],
      b = new Builder();
    b.use(mat(null, { map: ticketTex(), rough: 0.9, key: 'cinticket' }));
    b.rx(-PI / 2);
    b.pic(0, 0, 0, 0.12, 0.06);
    b.build(ticket);
    ticket.position.set(q.x + 0.03, q.y + 0.436, q.z + 0.26);
    ticket.rotation.y = 0.35;
    L.g.add(ticket);
  }
  {
    /* Duane has come for the picture. He has paid, and he is wearing a hat */
    const q = SEATS[FREE.loon],
      b = new Builder();
    loon(b, 0, 0, 0, 0, 0.95);
    b.build(duane);
    duane.position.set(q.x, q.y + 0.43, q.z + 0.2);
    L.g.add(duane);
    L.seats.fold(FREE.loon, false, true);
  }
  w.ups.push((dt, t) => aud.tick(dt, t, true));
  aud.shy.push(() => (E.player.pos.x < 80 ? E.player.pos : null));
  show.film('light', { y: 1963, d: 5 });
  const cams: Record<string, Cam> = {};
  for (const h of [lyric, vista]) places(w, h, cams, aud);
  Object.assign(w.obj, { foyers: F, show, lit, lyric: L, vista: V, aud, machine, booths: [LB, VB], reel: LB.reel, ticket, duane, cams });
  w.build();
  w.obj.airs.sort(under);
  return w;
}
export interface Cam {
  from: [number, number, number];
  look: [number, number, number];
  fov: number;
}
/** every place somebody can stand, sit, hide or look from. Names are the same in both houses, with `lyric.` or `vista.` in front */
function places(w: World, h: House, cams: Record<string, Cam>, aud: Crowd) {
  const n = h.id,
    o = h.o,
    A = HALL.aisle,
    m = (k: string, x: number, z: number, yaw: number, y?: number) => w.mark(k ? n + '.' + k : n, o.x + x, o.z + z, yaw, o.y + (y ?? slope(z))),
    cam = (k: string, from: number[], look: number[], fov: number) =>
      (cams[n + '.' + k] = { from: [o.x + from[0], o.y + from[1], o.z + from[2]], look: [o.x + look[0], o.y + look[1], o.z + look[2]], fov });
  /* ---- the hall */
  m('', A, 1.2, 0);
  m('in1', A, 0.6, 0);
  m('in2', -A, 0.6, 0);
  m('back', 0, 1.2, 0);
  m('front', 0, 11.9, PI);
  m('stage', 0, 13.4, PI, HALL.stageY);
  m('exit', -4.05, HALL.exitZ - 0.25, -PI / 2);
  m('yard', -5.9, HALL.exitZ - 0.25, -PI / 2);
  for (let r = 0; r < HALL.rows; r++)
    for (const s of [1, -1]) {
      /* row letter and side: A is the front row; 1 is the aisle on the left of somebody who is watching */
      const z = rowZ(r) + 0.62;
      m('ABCDEFGH'[r] + (s > 0 ? 1 : 2), s * A, z, 0);
    }
  const seat = (k: string, i: number) => {
    const q = SEATS[i];
    m(k, q.x, q.z + 0.6, 0);
    m(k + '.seat', q.x, q.z + 0.16, 0, q.y + 0.47);
  };
  seat('yours', FREE.yours);
  seat('kept', FREE.kept[0]);
  seat('loon', FREE.loon);
  /* ---- up in the booth */
  const Y = BOOTH.y;
  m('booth.door', 3.0, -3.68, -PI / 2, Y);
  m('booth', 1.7, -2.6, -PI / 2, Y);
  m('booth.machine', 0.78, -2.1, -PI / 2, Y);
  m('booth.lens', 0.62, -1.2, -PI / 2, Y);
  m('booth.slides', -0.86, -3.35, PI, Y);
  m('booth.splicer', -1.5, -3.3, PI, Y);
  m('booth.window', 1.0, -0.62, 0.05, Y);
  m('booth.window2', -0.66, -0.6, -0.5, Y);
  m('booth.stool', 1.46, -0.86, -0.35, Y + 0.71);
  m('booth.names', -1.75, -2.35, -PI / 2, Y);
  m('booth.switches', 2.85, -2.86, PI / 2, Y);
  m('booth.record', -1.5, -1.15, 0, Y);
  if (h.deep) {
    /* a tin that should have gone back in 1951 */
    m('booth.reel', -1.42, -3.35, PI, Y);
    w.mark('reel', o.x - 1.42, o.z - 3.35, PI, o.y + Y);
    /* what three of them left behind: on seats 14 and 15, in the second row, and down in front, where the band would be */
    seat('14', TWO[0]);
    seat('15', TWO[1]);
    m('screen', -1.3, HALL.stageZ + 0.55, PI, HALL.stageY);
    /* Linnea parked very neatly, walked in, and went away again. Her year is empty */
    seat('1984', aud.of(1984).seat);
    /* ---- an usher's round: down one aisle, along the front, up the other, along the back. A light bends over every other row */
    const R: [number, number, number][] = [
      [-A, 1.3, 0],
      [-A, rowZ(6) + 0.6, PI / 2],
      [-A, rowZ(4) + 0.6, PI / 2],
      [-A, rowZ(2) + 0.6, PI / 2],
      [-A, rowZ(0) + 0.75, PI / 2],
      [0, 11.7, PI],
      [A, rowZ(0) + 0.75, -PI / 2],
      [A, rowZ(2) + 0.6, -PI / 2],
      [A, rowZ(4) + 0.6, -PI / 2],
      [A, rowZ(6) + 0.6, -PI / 2],
      [A, 1.3, PI],
      [0, 1.1, 0],
    ];
    R.forEach(([x, z, yaw], i) => m('u' + (i + 1), x, z, yaw));
    /* ---- where a boy fits: in front of a coat. Nobody asks a coat for its ticket */
    const used = new Set(aud.souls.map((s) => s.seat));
    for (let r = 0; r < HALL.rows; r++)
      for (const [k, yaw] of [
        [3, PI / 2],
        [8, -PI / 2],
        [2, -PI / 2],
        [9, PI / 2],
      ]) {
        const i = r * PER_ROW + k,
          q = SEATS[i];
        if (used.has(i) || i === FREE.yours || FREE.kept.includes(i)) continue;
        const p = new THREE.Vector3(o.x + q.x, o.y + q.y, o.z + q.z + 0.55);
        w.hides.push({ p, r: 0.95, yaw, low: true });
      }
    /* behind the low wall, and inside the folds of the curtain */
    for (const s of [1, -1]) w.hides.push({ p: new THREE.Vector3(o.x + s * 3.9, o.y, o.z + 1.72), r: 0.9, yaw: 0, low: true });
  }
  /* ---- where a camera likes to stand */
  cam('wide', [0.9, 4.35, -0.02], [0, 1.6, 12.5], 50);
  cam('hall', [3.6, 1.9, 1.1], [-0.6, 2.1, 12], 54);
  cam('aisle', [A, 1.25, 1.4], [1.2, 2.3, 12], 52);
  cam('low', [A, -0.3, 8.6], [-0.2, 3, 14], 58);
  /* the stage and the picture from the middle of the house. In the Lyric somebody stands there; cut to the Vista, and only his shadow does */
  cam('shadow', [0.5, 1.55, 7.4], [0, 2.35, 14.4], 46);
  cam('faces', [0.5, 1.3, 13.1], [-0.4, 0.4, 5], 46);
  cam('facesClose', [1.9, 0.35, 11.2], [-0.6, 0.35, 8.4], 34);
  cam('fromScreen', [0, 3.1, 14.2], [0, 2.2, 2], 50);
  cam('beam', [-2.5, 1.7, 5.4], [0.3, 4.2, 1.2], 50);
  cam('above', [0, 6.2, 7.5], [0, -0.5, 8.6], 60);
  cam('foyer', [3.1, 1.6, -5.6], [-2.6, 1.2, -1.6], 60);
  cam('counter', [-2.0, 1.5, -1.3], [-4.2, 1.25, -3.3], 48);
  cam('tickets', [0.7, 1.6, -3.4], [0.05, 1.25, -6], 44);
  cam('corridor', [5.0, 1.55, -5.35], [10.9, 1.4, -5.2], 58);
  cam('stairs', [10.4, 1.7, -4.2], [5, 3.7, -3.95], 58);
  cam('booth', [3.1, 4.95, -3.9], [-0.7, 4.3, -1.6], 60);
  cam('machine', [1.7, 4.75, -1.15], [-0.05, 4.4, -1.95], 44);
  cam('lens', [0.62, 4.52, -0.52], [-0.02, 4.42, -1.3], 40);
  cam('boothWindow', [1.35, 4.62, -1.35], [1.0, 3.9, 3], 46);
  cam('atWindow', [1.05, 4.5, 0.55], [1.05, 4.5, -0.6], 34);
  cam('names', [-0.9, 4.75, -2.9], [-2.7, 4.5, -2.3], 50);
  cam('slides', [-0.35, 4.98, -3.2], [-0.95, 4.8, -4.2], 38);
}

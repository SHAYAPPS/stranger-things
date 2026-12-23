// Two picture houses that are one. When they moved the town in 1951 they moved the projector with it, so what is thrown on the wall of the Vista
// falls on the wall of the Lyric as well, eleven fathoms down. Both stand in this level, far apart, and a scene can cut between them in a frame.
import * as THREE from 'three';
import { E } from '../core/engine';
import { type Env, World } from '../core/world';
import { lerp } from '../core/util';
import { Airs, type Air } from './cinema/air';
import { lamp } from './cinema/beam';
import { Show } from './cinema/film';
import { hall } from './cinema/hall';
import { BOOTH, FOYER, HALL, LENS, PICTURE, slope, type House } from './cinema/plan';
export type CinemaWhen = 'both';
const DEEP: Env = {
  bg: '#071a1e',
  fog: { c: '#0e2f35', sun: '#2f6f69', d: 0.034, k: 0.02, y: 0, max: 0.97 },
  sun: { c: '#e8f0dc', i: 0, dir: [0, 0.34, 1] },
  hemi: { s: '#5fa0a2', g: '#1a2826', i: 0.62 },
  env: 0.24,
  deep: true,
  caus: '#1d4a45',
  wind: 1.3,
  rim: '#2f7a78',
  amb: 'deep',
  interior: true,
  surface: 'silt',
  post: { exposure: 1.25, bloom: 0.7, thresh: 1, sat: 1, contrast: 1.05, shadow: '#5f8486', high: '#8e8468', vig: 0.55, ca: 0.0018 },
};
const DRY: Env = {
  bg: '#0b0907',
  fog: { c: '#1b1511', d: 0.008, k: 0.02, max: 0.9 },
  sun: { c: '#fff0d8', i: 0, dir: [0, 0.34, 1] },
  hemi: { s: '#8a745c', g: '#241a14', i: 0.42 },
  env: 0.22,
  wind: 0.12,
  rim: '#3a2c20',
  amb: 'archive',
  interior: true,
  surface: 'carpet',
  post: { exposure: 1.25, bloom: 0.55, thresh: 1, sat: 1.02, contrast: 1.05, shadow: '#7a7c84', high: '#8a8070', vig: 0.5 },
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
    return Math.abs(q) < HALL.X + 0.3 && z > 0 && z < HALL.stageZ ? slope(z) : 0;
  };
  const L = hall({ w, h: lyric, show, lit }),
    V = hall({ w, h: vista, show, lit });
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
  const box = (h: House, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => [
    h.o.x + x0,
    y0,
    z0,
    h.o.x + x1,
    y1,
    z1,
  ];
  const airs: Air[] = [];
  for (const h of [lyric, vista]) {
    const e = h.deep ? DEEP : DRY;
    airs.push({ n: h.id, box: box(h, -HALL.X - 0.5, -3, -0.12, HALL.X + 0.5, HALL.H + 3, HALL.backZ + 2), env: e, each: h.deep ? picture(e, glowL, 6.5, 95, 1.1) : picture(e, glowV, 5.5, 85, 0.9) });
  }
  w.obj.airs = new Airs(w, airs);
  w.key = { p: LENS.clone(), t: new THREE.Vector3(0, PICTURE.y + PICTURE.h / 2, HALL.screenZ), c: '#ffffff', i: 0, ang: 0.31, r: 30 };
  lit.uniforms.uShOn.value = 1;
  w.ups.push((dt) => {
    show.up(dt);
    lit.up();
  });
  w.zone('lyric', [-HALL.X - 0.3, 0, HALL.X + 0.3, HALL.backZ + 0.5], { surf: 'silt' });
  w.zone('vista', [160 - HALL.X - 0.3, 0, 160 + HALL.X + 0.3, HALL.backZ + 0.5], { surf: 'carpet' });
  for (const h of [lyric, vista]) {
    const n = h.id,
      x = h.o.x;
    w.mark(n, x + HALL.aisle, 1.2, 0);
    w.mark(n + '.stage', x, 13.4, Math.PI);
  }
  show.film('light', { y: 1963, d: 5 });
  Object.assign(w.obj, { show, lit, lyric: L, vista: V });
  void [BOOTH, FOYER];
  w.build();
  return w;
}

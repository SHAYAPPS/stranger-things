// What you see from the round window and the hatch: Main Street running away to the school, the hill on the left, the lake on the right, the yard behind.
// The garage closes the west end of the street, so from up here you can count the lamps. It is a model: painted light, no shadows, two draw calls.
// Where things stand comes from the plan of the town and from the table of the lamp without moths, so that this window and the street tell the same story.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { halo, Moths } from '../../gfx/fx';
import { glow } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { C, canvas, fbm, lerp, noise2, rng, smooth, V } from '../../core/util';
import type { World } from '../../core/world';
import { LAMP_STEPS } from '../../play/finds/lamp';
import { height, HOUSES, KERB, LAMPS, run as slope, TOWER } from '../town/plan';
import type { LoftV } from './plan';
import { M } from './mats';
import { glass, POLE, RING, ROPES } from './pole';
/** from the plan of the town (x along Main Street, z towards the lake) to here */
const here = (x: number, z: number) => [-(z + 12), x + 80.6] as const;
/** the light out there: where it comes from, how strong, and what the sky gives back. In the afternoon the sun is behind the house */
const LIGHT: Record<LoftV, { d: number[]; c: string; k: number; up: string; side: string; far: string; win: number }> = {
  mon: { d: [-0.6, 0.36, -0.72], c: '#ffc27a', k: 1.55, up: '#8fa6c0', side: '#7488a4', far: '#c4cdd0', win: 0 },
  tue: { d: [0, 1, 0], c: '#c8d0d0', k: 0.35, up: '#a4aeb2', side: '#86908f', far: '#aeb8b8', win: 0.25 },
  sat: { d: [-0.5, 0.3, 0.81], c: '#ffe0aa', k: 1.2, up: '#94aac4', side: '#8292ac', far: '#d4dcdc', win: 0 },
  week: { d: [0.1, 0.24, -0.96], c: '#d0705a', k: 0.34, up: '#40406a', side: '#38365c', far: '#54486c', win: 1 },
  night: { d: [-0.34, 0.5, 0.8], c: '#86a4d8', k: 0.2, up: '#1b2640', side: '#141d32', far: '#1a2440', win: 0.45 },
};
/** Main Street, lot by lot, as in the town: where along the street, which side (1 = north, under the hill), how wide, how high, walls, awning */
const ROW: [x: number, side: number, w: number, h: number, wall: string, awn: string][] = [
  [-54, 1, 9, 7.9, '#8a4a3a', '#2f5a4a'],
  [-44.6, 1, 9, 7.9, '#c8b48c', '#8a3a2c'],
  [-34.4, 1, 11, 4.7, '#7a5a48', '#2f4a6a'],
  [-24.2, 1, 8, 7.9, '#a8755a', '#3a3a34'],
  [-7, 1, 16, 9.4, '#c4a07c', '#7a2f28'],
  [18, 1, 9, 7.9, '#c8b49c', '#33383c'],
  [34, 1, 10, 5.2, '#7a6a80', '#3a5a7a'],
  [44.5, 1, 4.6, 7.9, '#8a5a44', '#3f5a3c'],
  [56, 1, 12, 8.4, '#a89a84', '#5a4a3a'],
  [-54, -1, 9, 7.9, '#cfc6b2', '#3c4a54'],
  [-44, -1, 7, 7.9, '#a8664e', '#b87a8a'],
  [-35.4, -1, 9, 7.9, '#8a6a50', '#c89a3c'],
  [-26, -1, 8, 7.9, '#b8c0b4', '#4a7a7a'],
  [-16, -1, 11, 4.7, '#94785e', '#a83a2c'],
  [-5.4, -1, 7, 7.9, '#a85a44', '#3f5a7a'],
  [3.4, -1, 8.6, 7.9, '#8a7a90', '#5a3a6a'],
  [12.6, -1, 8.6, 7.9, '#c0a884', '#3f6a4a'],
  [22, -1, 8.6, 7.9, '#d0b894', '#b8602f'],
  [31.4, -1, 8.6, 7.9, '#8c7060', '#5a6a5c'],
  [41, -1, 8.6, 7.9, '#a08a70', '#4a3a2c'],
  [50.6, -1, 8.6, 4.7, '#9a9a90', '#23405a'],
];
export interface Outside {
  /** the ten lamps of Main Street, nearest first: where their light is */
  lamps: THREE.Vector3[];
  /** the one too many, without moths. It stands where `play/finds/lamp.ts` says for the day: on Monday it is there and dark, on Tuesday it is lit. `k` brings it
   * nearer, for a scene: 0 is its place, 1 is just across the forecourt */
  extra(on: boolean, k?: number): void;
  /** where that one is, while it is there */
  one: THREE.Vector3 | null;
  /** is it lit? */
  oneLit: boolean;
  /** it does not like to be looked at. A lit one goes out and is gone; a dark one comes on for half a second, like an eye */
  caught(): void;
  /** the mirror on the old gas pole, which throws the sun in here on Mondays */
  mirror: THREE.Vector3;
  /** the lamps come on or go out, one after the other */
  on(v: boolean, gap?: number): void;
  lit: boolean;
}
export function outside(w: World, v: LoftV): Outside {
  const b = w.b,
    L = LIGHT[v],
    d = V(...(L.d as [number, number, number])).normalize(),
    sun = C(L.c),
    up = C(L.up),
    side = C(L.side),
    far = C(L.far),
    r = rng(1986),
    t = new THREE.Color();
  b.cast = false;
  /** the colour of something that looks that way, that far off */
  const tone = (c: string | THREE.Color, x: number, y: number, z: number, dist = 0, sh = 1) => {
    const base = C(c as any),
      k = Math.max(0, x * d.x + y * d.y + z * d.z) * L.k * sh;
    t.copy(side)
      .lerp(up, y * 0.5 + 0.5)
      .multiplyScalar(y < -0.5 ? 0.5 : 0.92);
    t.r = base.r * (t.r + sun.r * k);
    t.g = base.g * (t.g + sun.g * k);
    t.b = base.b * (t.b + sun.b * k);
    return t.lerp(far, 1 - Math.exp(-dist * (v === 'tue' ? 0.0085 : 0.0042))).clone();
  };
  const quad = (p: number[][], c: string | THREE.Color, n: number[], sh = 1) => {
    b.col(tone(c, n[0], n[1], n[2], Math.max(0, p[0][2] - 4), sh));
    b.quad(p[0], p[1], p[2], p[3]);
  };
  /** a box without a bottom */
  const box = (x: number, y: number, z: number, W: number, H: number, D: number, c: string | THREE.Color, sh = 1, top?: string) => {
    const x0 = x - W / 2,
      x1 = x + W / 2,
      z0 = z - D / 2,
      z1 = z + D / 2,
      y1 = y + H;
    quad([[x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]], c, [0, 0, -1], sh); // prettier-ignore
    if (z < 3) quad([[x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]], c, [0, 0, 1], sh); // prettier-ignore
    quad([[x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]], c, [1, 0, 0], sh); // prettier-ignore
    quad([[x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]], c, [-1, 0, 0], sh); // prettier-ignore
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], top ?? c, [0, 1, 0], sh); // prettier-ignore
  };
  b.use(M.shine());
  // ---------- the ground: gravel, grass, the street, wet in the middle
  const flat = (x0: number, z0: number, x1: number, z1: number, y: number, c: string, n = 1, sh = 1) => {
    for (let i = 0; i < n; i++) {
      const a = lerp(z0, z1, i / n),
        e = lerp(z0, z1, (i + 1) / n);
      quad([[x0, y, e], [x1, y, e], [x1, y, a], [x0, y, a]], c, [0, 1, 0], sh); // prettier-ignore
    }
  };
  const shade = v === 'mon' ? 0.16 : v === 'sat' ? 0.35 : 1;
  flat(-64, 4.6, 90, 260, -0.12, '#6e6a40', 12, 0.55);
  flat(-9, 4.6, 9, 11.2, -0.08, '#9a8f7c', 2, shade);
  /* Third Street across, Main Street away, School Street across at the far end */
  flat(-62, 11.3, 60, 17.9, -0.07, '#5a5854', 1, shade);
  flat(-62, 161.3, 60, 167.9, -0.05, '#5a5854');
  flat(-4.6, 17.9, 4.6, 161.3, -0.05, '#565450', 14, shade);
  for (const s of [1, -1]) flat(s > 0 ? 4.6 : -8.2, 19, s > 0 ? 8.2 : -4.6, 160, -0.03, '#a49a88', 14, s > 0 ? 0.9 : 0.12);
  for (let z = 22; z < 158; z += 6) flat(-0.09, z, 0.09, z + 2.6, -0.03, '#d8c890', 1, 0.6);
  /* the lake: the far edge of everything */
  for (let i = 0; i < 14; i++) {
    const a = -64 - i * i * 3.2 - i * 6,
      e = -64 - (i + 1) * (i + 1) * 3.2 - (i + 1) * 6,
      q = i / 13,
      c = C(v === 'mon' ? '#5a7f96' : v === 'sat' ? '#9ab4c0' : v === 'tue' ? '#76868a' : v === 'week' ? '#4a4468' : '#141e34').lerp(far, q * 0.7);
    b.col(c);
    b.quad([e, -0.6, 700], [a, -0.6, 700], [a, -0.6, -300], [e, -0.6, -300]);
  }
  // ---------- the shops
  const winC = C(v === 'week' || v === 'night' ? '#ffc070' : '#2a343a');
  for (const [x, s, W, H, wall, awn] of ROW) {
    const z = here(x, 0)[1],
      X0 = s * 8.2,
      D = 9,
      dist = z - 4,
      far2 = z > 96;
    box(s * (8.2 + D / 2), 0, z, D, H, W, wall, 1, '#4a4844');
    /* a chimney each, and now and then an aerial */
    box(s * (8.2 + r.r(3, 7)), H, z + r.s() * (W / 2 - 0.9), 0.6, 1.2, 0.7, '#8a5a48');
    /* the cornice, one row of bricks prouder than the rest */
    box(X0 - s * 0.1, H - 0.45, z, 0.5, 0.5, W + 0.1, C(wall).multiplyScalar(1.15));
    if (far2) continue;
    /* shop window, door, awning, and the floor above where somebody lives */
    const f = (y0: number, y1: number, z0: number, z1: number, c: THREE.Color, out = 0.03) => {
      const xx = X0 - s * out;
      b.col(c.clone().lerp(far, 1 - Math.exp(-dist * 0.004)));
      if (s > 0) b.quad([xx, y0, z0], [xx, y0, z1], [xx, y1, z1], [xx, y1, z0]);
      else b.quad([xx, y0, z1], [xx, y0, z0], [xx, y1, z0], [xx, y1, z1]);
    };
    const lit1 = v === 'week' ? 1.5 : v === 'night' ? (r() < 0.14 ? 0.7 : 0.05) : v === 'tue' ? 0.9 : 0.5;
    f(0.5, 2.5, z - W * 0.42, z + W * 0.2, winC.clone().multiplyScalar(v === 'mon' && s > 0 ? 1.9 : lit1));
    f(0, 2.4, z + W * 0.26, z + W * 0.4, tone('#4a3a2c', -s, 0, 0, 0));
    const n = Math.max(2, Math.round(W / 2.6));
    if (H > 5.5)
      for (let i = 0; i < n; i++) {
        const c = z - W / 2 + ((i + 0.5) * W) / n,
          on = (v === 'week' && r() < 0.6) || (v === 'night' && r() < 0.1);
        f(
          3.7,
          5.1,
          c - 0.5,
          c + 0.5,
          on ? C('#ffb45c').multiplyScalar(1.3) : v === 'mon' && s > 0 ? C('#ffdf9c').multiplyScalar(0.95) : tone('#39444a', -s, 0, 0),
        );
      }
    /* the awning */
    const a0 = X0 - s * 1.5,
      z0 = z - W * 0.46,
      z1 = z + W * 0.46;
    b.col(tone(awn, -s * 0.6, 0.8, 0, dist, s > 0 ? 1 : 0.2));
    if (s > 0) b.quad([a0, 2.5, z0], [a0, 2.5, z1], [X0, 3.2, z1], [X0, 3.2, z0]);
    else b.quad([a0, 2.5, z1], [a0, 2.5, z0], [X0, 3.2, z0], [X0, 3.2, z1]);
    b.col(tone(awn, 0, 0, -1, dist));
    b.quad([s > 0 ? X0 : a0, 2.5, z0], [s > 0 ? a0 : X0, 2.5, z0], [X0, 3.2, z0], [X0, 3.2, z0]);
  }
  /* the picture house has a roof over its doors, with bulbs in it */
  {
    const z = here(-7, 0)[1];
    box(6.6, 3.5, z, 3.2, 1.1, 9, '#e0d4b8', 0.8);
    if (v === 'week' || v === 'night') {
      b.col(C('#ffcf8a').multiplyScalar(v === 'week' ? 1.6 : 0.5));
      b.quad([8.2, 3.6, z - 4.52], [5.0, 3.6, z - 4.52], [5.0, 4.5, z - 4.52], [8.2, 4.5, z - 4.52]);
    }
  }
  /* the ten houses on Shoreline Road, over the roofs of the shops */
  HOUSES.forEach((X, i) => {
    const [x, z] = here(X, 26),
      W = 8,
      H = 5.4;
    box(x, 0, z, W, H, 9, ['#c8b48c', '#d8d0bc', '#a8b4b0', '#b8c4c8', '#c8b48c', '#9a5a48', '#d8d0bc', '#8a9a84', '#c89a78', '#e0dcd0'][i]);
    /* gable roof, ridge along x */
    b.col(tone('#5a4a44', 0, 0.7, -0.7, z));
    b.quad([x + W / 2 + 0.3, H, z - 4.9], [x - W / 2 - 0.3, H, z - 4.9], [x - W / 2 - 0.3, H + 2.8, z], [x + W / 2 + 0.3, H + 2.8, z]);
    if (v === 'week' || (v === 'night' && r() < 0.25)) {
      b.col(C('#ffb45c').multiplyScalar(1.1));
      const wx = x + r.r(-1.6, 1.6);
      b.quad([wx + 0.5, 1.6, z - 4.55], [wx - 0.5, 1.6, z - 4.55], [wx - 0.5, 2.9, z - 4.55], [wx + 0.5, 2.9, z - 4.55]);
    }
  });
  /* the school shuts the far end of the street, as wide as it can */
  {
    const [, z] = here(97, 0),
      pane =
        v === 'week' || v === 'night' ? tone('#1c2430', 0, 0, -1, z) : v === 'mon' ? C('#ffdca0').multiplyScalar(0.9) : tone('#3a444a', 0, 0, -1, z);
    box(0, 0, z + 7, 38, 8.5, 14, '#a8684e');
    box(0, 8.4, z + 7, 38.4, 0.4, 14.4, '#d0c8b4');
    box(0, 0, z, 8.4, 10.5, 1.4, '#b0705a');
    box(0, 10.4, z, 8.8, 0.35, 1.8, '#d0c8b4');
    b.col(pane);
    for (const y of [1.6, 5]) for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) b.quad([i * 2.8 + 0.9, y, z - 0.05], [i * 2.8 - 0.9, y, z - 0.05], [i * 2.8 - 0.9, y + 2.1, z - 0.05], [i * 2.8 + 0.9, y + 2.1, z - 0.05]); // prettier-ignore
    b.col(v === 'week' || v === 'night' ? C('#fff0c8').multiplyScalar(1.1) : tone('#efe8d6', 0, 0, -1, 60));
    b.push().t(0, 8.7, z - 0.76);
    b.surf(14, 1, (u, k) => [-Math.sin(u * 6.2832) * 0.95 * k, Math.cos(u * 6.2832) * 0.95 * k, 0]);
    b.pop();
  }
  /* trees on the square and round the playground */
  for (let i = 0; i < 18; i++) {
    const s = i % 2 ? 1 : -1,
      [, z] = here(r.r(64, 79), 0),
      x = s * r.r(9, 26),
      H = r.r(5, 8),
      W = r.r(1.6, 2.6),
      c = r.pick(['#c8912f', '#b8742c', '#a85a28', '#8a7a34']);
    b.col(tone('#5a4a3a', 0, 0, -1, z));
    b.quad([x + 0.12, 0, z], [x - 0.12, 0, z], [x - 0.12, H * 0.5, z], [x + 0.12, H * 0.5, z]);
    for (let q = 0; q < 3; q++) {
      const y0 = H * (0.3 + q * 0.2),
        w1 = W * [0.8, 1, 0.6][q];
      b.col(tone(C(c).multiplyScalar(0.8 + q * 0.14), -0.2, 0.6, -0.5, z));
      b.quad(
        [x + w1 * 0.7, y0, z - q * 0.02],
        [x - w1 * 0.7, y0, z - q * 0.02],
        [x - w1, y0 + H * 0.28, z - q * 0.02],
        [x + w1, y0 + H * 0.28, z - q * 0.02],
      );
    }
  }
  /* the old ski hill behind the shops: the run is still open, the woods stand round it, and the water tower looks over all of it */
  {
    const X = (i: number) => -70 + i * 9,
      D = (j: number) => -32 - j * 7,
      p = (i: number, j: number) => {
        const [x, z] = here(X(i), D(j));
        return [x, height(X(i), D(j)) - 0.1, z];
      };
    for (let i = 0; i < 19; i++)
      for (let j = 0; j < 11; j++) {
        const open = slope(X(i) + 4.5, D(j) - 3.5),
          q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)],
          n = V().subVectors(V(...(q[1] as [number, number, number])), V(...(q[0] as [number, number, number]))).cross(V().subVectors(V(...(q[3] as [number, number, number])), V(...(q[0] as [number, number, number])))).normalize(); // prettier-ignore
        if (n.y < 0) n.negate();
        b.col(
          tone(
            C('#6a6238')
              .lerp(C('#9a9450'), open)
              .multiplyScalar(0.94 + 0.12 * r()),
            n.x,
            n.y,
            n.z,
            Math.hypot(q[0][0], q[0][2]) * 0.8,
          ),
        );
        b.quad(q[0], q[3], q[2], q[1]);
        /* a tree or three where it is not open */
        for (let k = 0; k < 3 - Math.round(open * 3); k++) {
          const a = X(i) + r.r(0, 9),
            e = D(j) - r.r(0, 7),
            [x, z] = here(a, e),
            y = height(a, e),
            fir = r() < 0.35,
            H = fir ? r.r(8, 12) : r.r(6, 9),
            W = fir ? 1.7 : r.r(2, 3);
          b.col(
            tone(
              r.pick(fir ? ['#34432f', '#2c3a2c'] : ['#c08a34', '#a8622c', '#8a4a2c', '#b8742c', '#6a6a3c']),
              -0.6,
              0.5,
              -0.3,
              Math.hypot(x, z) * 0.8,
            ),
          );
          if (fir) {
            b.quad([x + W, y + H * 0.08, z], [x - W, y + H * 0.08, z], [x - W * 0.3, y + H * 0.55, z], [x + W * 0.3, y + H * 0.55, z]);
            b.quad(
              [x + W * 0.62, y + H * 0.45, z - 0.05],
              [x - W * 0.62, y + H * 0.45, z - 0.05],
              [x - 0.05, y + H, z - 0.05],
              [x + 0.05, y + H, z - 0.05],
            );
          } else {
            b.quad([x + W * 0.7, y + H * 0.2, z], [x - W * 0.7, y + H * 0.2, z], [x - W, y + H * 0.6, z], [x + W, y + H * 0.6, z]);
            b.quad([x + W, y + H * 0.6, z], [x - W, y + H * 0.6, z], [x - W * 0.5, y + H, z], [x + W * 0.5, y + H, z]);
          }
        }
      }
  }
  {
    const [x, z] = here(TOWER.x, TOWER.z),
      y = height(TOWER.x, TOWER.z);
    for (const [a, c] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ])
      box(x + a, y, z + c, 0.4, 21, 0.4, '#8a9692');
    box(x, y, z, 0.9, 21, 0.9, '#8a9692');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        e = ((i + 1) / 12) * 6.283,
        p = (q: number, R: number, yy: number) => [x + Math.sin(q) * R, yy, z + Math.cos(q) * R];
      quad([p(a, 1.6, y + 20.8), p(e, 1.6, y + 20.8), p(e, 4.4, y + 22.9), p(a, 4.4, y + 22.9)], '#c9d4ce', [Math.sin(a), -0.5, Math.cos(a)]);
      quad([p(a, 4.4, y + 22.9), p(e, 4.4, y + 22.9), p(e, 4.4, y + 27.2), p(a, 4.4, y + 27.2)], '#c9d4ce', [Math.sin(a), 0, Math.cos(a)]);
      quad([p(a, 4.5, y + 27.2), p(e, 4.5, y + 27.2), p(e, 0.1, y + 29), p(a, 0.1, y + 29)], '#7a3a30', [Math.sin(a) * 0.5, 0.8, Math.cos(a) * 0.5]);
    }
  }
  /* the church is next door, on the hill side: from the hatch one sees its long wall. There is nothing in the belfry, and never was */
  {
    const [x, zt] = here(-84, -27),
      c = '#e8e4d8',
      z0 = zt - 16.9,
      z1 = zt - 1.5;
    box(x, 0, (z0 + z1) / 2, 9, 5.9, z1 - z0, c);
    b.col(tone('#4c4a44', -0.7, 0.7, 0, 16));
    b.quad([x - 4.9, 5.6, z0 - 0.3], [x - 4.9, 5.6, z1], [x, 10.8, z1], [x, 10.8, z0 - 0.3]);
    b.col(tone('#4c4a44', 0.7, 0.7, 0, 16));
    b.quad([x + 4.9, 5.6, z1], [x + 4.9, 5.6, z0 - 0.3], [x, 10.8, z0 - 0.3], [x, 10.8, z1]);
    b.col(tone(c, 0, 0, -1, 16));
    b.quad([x + 4.5, 5.9, z0], [x - 4.5, 5.9, z0], [x, 10.7, z0], [x, 10.7, z0]);
    box(x, 0, zt + 0.2, 4.2, 11.5, 4.2, c);
    for (const a of [1, -1]) for (const q of [1, -1]) box(x + a * 1.75, 11.5, zt + 0.2 + q * 1.75, 0.34, 3.1, 0.34, c);
    box(x, 14.5, zt + 0.2, 4.7, 0.3, 4.7, c);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.283 + 0.785,
        e = a + 1.571,
        p = (q: number) => [x + Math.sin(q) * 3.1, 14.8, zt + 0.2 + Math.cos(q) * 3.1];
      quad([p(a), p(e), [x, 22.2, zt + 0.2], [x, 22.2, zt + 0.2]], '#4c5a54', [Math.sin(a + 0.785) * 0.9, 0.35, Math.cos(a + 0.785) * 0.9]);
    }
    /* three pointed windows */
    b.col(v === 'week' || v === 'night' ? C('#e8a050').multiplyScalar(v === 'week' ? 1.2 : 0.16) : tone('#4a5a5c', -1, 0, 0, 16));
    for (let i = 0; i < 3; i++) {
      const z = zt - 4.4 - i * 4.6,
        q = x - 4.54;
      b.quad([q, 1.7, z - 0.58], [q, 1.7, z + 0.58], [q, 3.8, z + 0.58], [q, 3.8, z - 0.58]);
      b.quad([q, 3.8, z - 0.58], [q, 3.8, z + 0.58], [q, 4.6, z], [q, 4.6, z]);
    }
  }
  /* the mirror on the old pole (pole.ts), which throws the sun in here for nine minutes a day */
  const mirror = POLE.clone();
  {
    const q = mirror,
      flat = (k: number, at: number) =>
        b.surf(28, 1, (u, n) => {
          const [X, Y] = glass(u, k);
          return [X * n * -1, Y * n, at];
        });
    box(q.x, 0, q.z + 0.12, 0.13, q.y - RING, 0.13, '#8a4a3a', shade);
    b.push().t(q.x, q.y, q.z);
    b.col(tone('#8a4a3a', 0, 0, -1, 5, shade));
    b.surf(28, 1, (u, k) => [-Math.sin(u * 6.2832) * (RING - 0.04 + 0.08 * k), Math.cos(u * 6.2832) * (RING - 0.04 + 0.08 * k), 0.02]);
    b.col(tone('#d8c8a0', 0, 0, -1, 5, 1));
    for (const [x0, y0, x1, y1] of ROPES) b.bar(x0, y0, 0, x1, y1, 0, 0.014, 4);
    /* the frame: walnut, with a thing on top that somebody carved */
    b.col(tone('#6a4028', 0, 0.3, -0.8, 5, shade));
    flat(1.16, 0);
    b.surf(12, 1, (u, k) => [-Math.sin(u * 6.2832) * 0.13 * k, 0.6 + Math.cos(u * 6.2832) * 0.05 * k, 0.002]);
    const sky =
      v === 'mon'
        ? C('#ffe0a0').multiplyScalar(9)
        : v === 'week'
          ? C('#8a5a5a')
          : v === 'night'
            ? C('#16203a')
            : C(L.far).multiplyScalar(v === 'sat' ? 0.9 : 0.75);
    b.col(sky);
    flat(1, -0.012);
    if (v !== 'mon') {
      /* two strokes, the way one draws glass */
      b.col(sky.clone().multiplyScalar(1.35));
      for (const [x, W] of [
        [0.12, 0.09],
        [-0.04, 0.035],
      ])
        b.quad([x + W - 0.16, -0.26, -0.016], [x - 0.16, -0.26, -0.016], [x + 0.16, 0.26, -0.016], [x + W + 0.16, 0.26, -0.016]);
    }
    b.pop();
    if (v === 'mon') {
      const h = halo('#ffd890', 2.6, 0.5);
      h.position.set(q.x, q.y, q.z - 0.2);
      w.scene.add(h);
    }
  }
  // ---------- behind it: two more ridges of October, thinning out to the east
  const ridge = (x0: number, H: number, cs: string[], seed: number, z0 = -160, z1 = 420) => {
    const n = 120;
    for (let i = 0; i < n; i++) {
      const a = lerp(z0, z1, i / n),
        e = lerp(z0, z1, (i + 1) / n),
        h = (z: number) => H * (0.5 + 0.75 * fbm(z * 0.011 + seed, seed, 3)) * smooth(z1, z1 - 160, z) + 2.2 * noise2(z * 0.4, seed),
        x = (z: number) => x0 + 14 * noise2(z * 0.013, seed + 5),
        c = tone(r.pick(cs), -0.8, 0.5, -0.25, Math.hypot(x0, a) * 0.9);
      b.col(c);
      b.quad([x(a), -1, a], [x(e), -1, e], [x(e) + 6, h(e), e], [x(a) + 6, h(a), a]);
    }
  };
  ridge(190, 62, ['#6a6a50', '#7a5f42', '#5f6650'], 3);
  ridge(120, 40, ['#8a5a34', '#6e6a3c', '#a06a34', '#4f5c3a'], 7);
  // ---------- the forecourt and the yard
  box(3.6, 0, 9, 0.56, 1.7, 0.46, '#b83a2c', shade);
  box(3.6, 1.72, 9, 0.5, 0.5, 0.18, '#d8d0b8', shade);
  yard(b, box, tone, r, v);
  // ---------- the lamps of Main Street: ten. Nearest first
  const lamps: THREE.Vector3[] = [],
    lampOn = v === 'week' || v === 'night';
  for (const [X, s] of LAMPS) {
    const [x, z] = here(X, KERB[s]);
    box(x, 0, z, 0.13, 3.9, 0.13, '#3a4440', 0.6);
    box(x - s * 0.34, 3.84, z, 0.72, 0.08, 0.1, '#3a4440', 0.6);
    box(x - s * 0.71, 3.56, z, 0.44, 0.24, 0.44, '#4a5450', 0.6);
    lamps.push(V(x - s * 0.71, 3.48, z));
  }
  b.cast = true;
  /* the light of all of them is one mesh: a quad that faces the window for each lamp, and one on the street under it */
  const [cv, g] = canvas(64, 64),
    gr = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.09, 'rgba(255,255,255,.85)');
  gr.addColorStop(0.22, 'rgba(255,255,255,.28)');
  gr.addColorStop(0.55, 'rgba(255,255,255,.07)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const n = 11,
    pos = new Float32Array(n * 8 * 3),
    uvs = new Float32Array(n * 8 * 2),
    col = new Float32Array(n * 8 * 3),
    ix: number[] = [],
    geo = new THREE.BufferGeometry();
  const place = (i: number, p: THREE.Vector3) => {
    const R = 1.5,
      G = 3.4;
    [
      [1, -1],
      [-1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([a, q], j) => {
      pos.set([p.x + a * R, p.y + q * R, p.z - 0.2], (i * 8 + j) * 3);
      pos.set([p.x + a * G * 0.8, 0.02, p.z - q * G], (i * 8 + 4 + j) * 3);
      uvs.set([a * 0.5 + 0.5, q * 0.5 + 0.5], (i * 8 + j) * 2);
      uvs.set([a * 0.5 + 0.5, q * 0.5 + 0.5], (i * 8 + 4 + j) * 2);
    });
  };
  const bright = (i: number, k: number) => {
    const c = C('#ffc27a');
    for (let j = 0; j < 8; j++) {
      const q = k * (j < 4 ? 1.5 : 0.34);
      col.set([c.r * q, c.g * q, c.b * q], (i * 8 + j) * 3);
    }
  };
  for (let i = 0; i < n; i++) {
    for (const o of [0, 4]) ix.push(i * 8 + o, i * 8 + o + 1, i * 8 + o + 2, i * 8 + o, i * 8 + o + 2, i * 8 + o + 3);
    place(i, lamps[i] ?? V(0, -50, 0));
    bright(i, i < 10 && lampOn ? 1 : 0);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(ix);
  const m = new THREE.Mesh(geo, glow('#ffffff', 1, { map: canvasTex(cv), add: true, vc: true, side: THREE.DoubleSide }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  w.scene.add(m);
  /* the pole of the one too many. It stands outside the world while it is not wanted */
  const ep = new THREE.Group(),
    dark = glow('#ffffff', 1),
    c0 = tone('#3a4440', 0, 0, -1, 60, 0.6);
  dark.color.copy(c0);
  const part = (x: number, y: number, W: number, H: number, D: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), dark);
    m.position.set(x, y, 0);
    ep.add(m);
  };
  part(0, 1.95, 0.13, 3.9, 0.13);
  part(0.34, 3.88, 0.72, 0.08, 0.1);
  part(0.71, 3.68, 0.44, 0.24, 0.44);
  ep.position.set(0, -60, 0);
  ep.visible = false;
  w.scene.add(ep);
  /* the real ones have moths */
  const mo = new Moths(60, { size: 0.06, glow: 0.7, c: '#ffe2b0' }),
    mothy = () => mo.centres(o.lit ? lamps : [], 6);
  w.scene.add(mo.mesh);
  let run: { t: number; to: number; gap: number; i: number } | null = null,
    wink = 0;
  const shine1 = (k: number) => {
    bright(10, k);
    geo.attributes.color.needsUpdate = true;
  };
  const o: Outside = {
    lamps,
    lit: lampOn,
    one: null,
    oneLit: false,
    mirror,
    extra(on, k = 0) {
      const at = (LAMP_STEPS.find((l) => l.day === v) ?? LAMP_STEPS[1]).at,
        [x, z] = here(at[0], at[1]),
        p = V(lerp(x + 0.71, -3.4, k), 3.48, lerp(z, 9.4, k));
      o.one = on ? p : null;
      o.oneLit = on && v !== 'mon';
      ep.visible = on;
      ep.position.set(p.x - 0.71, 0, p.z);
      place(10, on ? p : V(0, -50, 0));
      geo.attributes.position.needsUpdate = true;
      wink = 0;
      shine1(o.oneLit ? 1.5 : 0);
    },
    caught() {
      if (!o.one) return;
      if (o.oneLit) return o.extra(false);
      wink = 0.5;
      shine1(1.5);
    },
    on(v1, gap = 0.35) {
      run = { t: 0, to: v1 ? 1 : 0, gap, i: 0 };
      o.lit = v1;
      mothy();
    },
  };
  mothy();
  /* on Monday nobody but Toby has noticed. On Tuesday it is lit, in the middle of the afternoon */
  if (v === 'mon' || v === 'tue') o.extra(true);
  w.ups.push((dt) => {
    if (wink > 0 && (wink -= dt) <= 0) shine1(0);
    if (!run) return;
    run.t += dt;
    while (run && run.i < 10 && run.t >= run.i * run.gap) {
      bright(run.i, run.to);
      geo.attributes.color.needsUpdate = true;
      if (++run.i >= 10) run = null;
    }
  });
  return o;
}
/** a small box that turns with the builder */
function box0(
  b: Builder,
  tone: (c: string, x: number, y: number, z: number, d?: number) => THREE.Color,
  x: number,
  y: number,
  z: number,
  W: number,
  H: number,
  D: number,
  c: string,
) {
  b.col(tone(c, 0, 0.4, 0.6, 8));
  b.box(x, y, z, W, H, D);
}
/** behind the house: a fence, two cars asleep under tarps, a boat nobody has come for, and the woods */
function yard(
  b: Builder,
  box: (x: number, y: number, z: number, W: number, H: number, D: number, c: string | THREE.Color, sh?: number, top?: string) => void,
  tone: (c: string | THREE.Color, x: number, y: number, z: number, dist?: number, sh?: number) => THREE.Color,
  r: ReturnType<typeof rng>,
  v: LoftV,
) {
  const ground = ['#7a6e4a', '#6e6844', '#82704a'];
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 8; j++) {
      const x0 = -27 + i * 6,
        z0 = -4.7 - (j + 1) * 5;
      b.col(tone(ground[(i * 3 + j) % 3], 0, 1, 0, j * 3));
      b.quad([x0, -0.1, z0 + 5], [x0 + 6, -0.1, z0 + 5], [x0 + 6, -0.1, z0], [x0, -0.1, z0]);
    }
  const tarp = (x: number, z: number, yaw: number, c: string, L: number, H: number) => {
    const S = Math.sin(yaw),
      K = Math.cos(yaw),
      nx = 10,
      nz = 16,
      P = (u: number, q: number) => {
        const a = (u - 0.5) * 2,
          e = (q - 0.5) * 2,
          rim = Math.max(Math.abs(a), Math.abs(e)),
          cab = smooth(0.62, 0.3, Math.abs(e + 0.08)) * smooth(1, 0.55, Math.abs(a)),
          y = rim > 0.98 ? 0.12 : (0.82 + cab * (H - 0.82)) * smooth(1.02, 0.86, rim) + 0.05 * noise2(u * 9, q * 13 + x),
          lx = a * 0.98,
          lz = (e * L) / 2;
        return V(x + lx * K + lz * S, Math.max(0.05, y), z - lx * S + lz * K);
      };
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const p = [P(i / nx, (j + 1) / nz), P((i + 1) / nx, (j + 1) / nz), P((i + 1) / nx, j / nz), P(i / nx, j / nz)],
          n = V().subVectors(p[1], p[0]).cross(V().subVectors(p[3], p[0])).normalize();
        b.col(tone(c, n.x, n.y, n.z, 6));
        b.quad(...(p.map((q) => [q.x, q.y, q.z]) as [number[], number[], number[], number[]]));
      }
  };
  tarp(-3.4, -10.4, 0.1, '#5a6a5a', 4.9, 1.42);
  tarp(1.4, -10.8, -0.12, '#6a6458', 4.9, 1.5);
  /* the boat, upside down on trestles */
  b.push().t(0, 0, -16.9).ry(0.3);
  for (const k of [1, -1]) box0(b, tone, 0, 0, k * 1.0, 1.2, 0.55, 0.09, '#7a6a54');
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      e = (i + 1) / 12,
      H = (q: number) => 1.5 * Math.pow(Math.sin(Math.PI * Math.min(1, q * 1.04)), 0.6),
      at = (q: number) => 1.9 - q * 3.8;
    for (const s of [1, -1]) {
      const p = [
        [s * H(a) * 0.52, 0.55, at(a)],
        [s * H(e) * 0.52, 0.55, at(e)],
        [0, 0.55 + H(e) * 0.46, at(e)],
        [0, 0.55 + H(a) * 0.46, at(a)],
      ];
      b.col(tone('#a83a2c', s * 0.75, 0.66, 0, 8));
      if (s > 0) b.quad(p[0], p[1], p[2], p[3]);
      else b.quad(p[1], p[0], p[3], p[2]);
    }
  }
  b.pop();
  /* wood for the stove, against the wall */
  box(-3.2, 0, -4.95, 2.6, 1.1, 0.5, '#8a6a4a');
  /* the fence leans a little further every spring */
  for (let i = 0; i < 26; i++) {
    const x = -7.6 + i * 0.5,
      h = 1.7 + r.r(-0.1, 0.1),
      l = 0.12 * noise2(i * 0.3, 2);
    b.col(tone(r.pick(['#8a7a64', '#7a6c5a', '#988870']), 0, 0, 1, 14));
    b.quad([x + 0.02, 0, -19.9], [x + 0.46, 0, -19.9], [x + 0.46 + l, h, -19.9], [x + 0.02 + l, h, -19.9]);
  }
  /* the mast of the radio station, over the roof of the church. Vic says it is the only thing in town that is up all night besides him */
  {
    const [mx, mz] = here(-100, -58);
    b.col(tone('#a83a2c', 0, 0, 1, 40));
    for (const [y0, y1, W] of [
      [0, 12, 0.5],
      [12, 24, 0.36],
      [24, 34, 0.22],
    ]) {
      b.quad([mx - W, y0, mz], [mx - W + 0.12, y0, mz], [mx - W * 0.7 + 0.12, y1, mz], [mx - W * 0.7, y1, mz]);
      b.quad([mx + W - 0.12, y0, mz], [mx + W, y0, mz], [mx + W * 0.7, y1, mz], [mx + W * 0.7 - 0.12, y1, mz]);
      for (let y = y0; y < y1; y += 2) b.quad([mx - W, y, mz], [mx + W, y + 1.9, mz], [mx + W, y + 2, mz], [mx - W, y + 0.1, mz]);
    }
    if (v === 'week' || v === 'night') {
      b.col(C('#ff4a30').multiplyScalar(2.4));
      b.quad([mx - 0.3, 33.8, mz + 0.1], [mx + 0.3, 33.8, mz + 0.1], [mx + 0.3, 34.4, mz + 0.1], [mx - 0.3, 34.4, mz + 0.1]);
    }
  }
  /* the woods: birch in front, gold, and spruce behind that, which never joined in */
  for (let k = 0; k < 3; k++) {
    const n = 64,
      zz = -25 - k * 9;
    for (let i = 0; i < n; i++) {
      const x = -50 + (i * 104) / n + r.r(-0.7, 0.7),
        W = r.r(1.5, 2.8) * (1 + k * 0.3),
        H = (k === 2 ? r.r(13, 19) : r.r(7, 12)) + k * 2,
        c = k === 2 ? r.pick(['#2c3a2c', '#34432f', '#26342a']) : r.pick(['#c8912f', '#b8742c', '#d0a640', '#8a7a34', '#a85a28']),
        z = zz - r.r(0, 5);
      if (k < 2) {
        b.col(tone('#d8d4c4', 0, 0, 1, 18));
        b.quad([x - 0.09, 0, z + 0.02], [x + 0.09, 0, z + 0.02], [x + 0.05, H * 0.8, z + 0.02], [x - 0.05, H * 0.8, z + 0.02]);
      }
      /* a crown out of four lumps, each a little lighter than the one below */
      for (let q = 0; q < 4; q++) {
        const y0 = H * (k === 2 ? 0.05 + q * 0.2 : 0.26 + q * 0.16),
          w1 = W * (k === 2 ? 1 - q * 0.2 : [0.75, 1, 0.9, 0.55][q]),
          h1 = H * (k === 2 ? 0.34 : 0.27);
        b.col(tone(C(c).multiplyScalar(0.72 + q * 0.14), -0.3, 0.6, k === 2 ? 0.2 : -0.6, 14 + k * 12));
        const xx = x + (k === 2 ? 0 : r.r(-0.5, 0.5));
        if (k === 2) b.quad([xx - w1, y0, z], [xx + w1, y0, z], [xx + 0.05, y0 + h1, z], [xx - 0.05, y0 + h1, z]);
        else {
          b.quad(
            [xx - w1 * 0.7, y0, z + q * 0.03],
            [xx + w1 * 0.7, y0, z + q * 0.03],
            [xx + w1, y0 + h1 * 0.5, z + q * 0.03],
            [xx - w1, y0 + h1 * 0.5, z + q * 0.03],
          );
          b.quad(
            [xx - w1, y0 + h1 * 0.5, z + q * 0.03],
            [xx + w1, y0 + h1 * 0.5, z + q * 0.03],
            [xx + w1 * 0.55, y0 + h1, z + q * 0.03],
            [xx - w1 * 0.55, y0 + h1, z + q * 0.03],
          );
        }
      }
    }
  }
}

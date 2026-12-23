// What you see from the round window and the hatch: Main Street running away to the east, the hill on the left, the lake on the right, the yard behind.
// The garage closes the west end of the street, so from up here you can count the lamps. It is a model: painted light, no shadows, two draw calls.
import * as THREE from 'three';
import type { Builder } from '../../gfx/builder';
import { E } from '../../core/engine';
import { halo, Moths } from '../../gfx/fx';
import { glow } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { C, canvas, fbm, lerp, noise2, rng, smooth, V } from '../../core/util';
import type { World } from '../../core/world';
import { F, HATCH, LoftV, ROUND, Z } from './plan';
import { M } from './mats';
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
  [-54, 1, 9, 6.6, '#8a4a3a', '#2f5a4a'],
  [-44.6, 1, 9, 5.4, '#c8b48c', '#8a3a2c'],
  [-34.4, 1, 9.6, 6.2, '#7a5a48', '#2f4a6a'],
  [-24.2, 1, 9, 7.2, '#a8755a', '#3a3a34'],
  [-7, 1, 16, 9.4, '#c4a07c', '#7a2f28'],
  [18, 1, 10, 7, '#c8b49c', '#33383c'],
  [34, 1, 10, 5.6, '#7a6a80', '#3a5a7a'],
  [44.5, 1, 9, 6.4, '#8a5a44', '#3f5a3c'],
  [56, 1, 12, 8, '#a89a84', '#5a4a3a'],
  [-54, -1, 9, 7.4, '#cfc6b2', '#3c4a54'],
  [-44, -1, 8.6, 5.2, '#a8664e', '#b87a8a'],
  [-35.4, -1, 8.4, 6, '#8a6a50', '#c89a3c'],
  [-26, -1, 8, 5.4, '#b8c0b4', '#4a7a7a'],
  [-16, -1, 10, 5, '#94785e', '#a83a2c'],
  [-5.4, -1, 8, 6.6, '#a85a44', '#3f5a7a'],
  [3.4, -1, 8.6, 5.4, '#8a7a90', '#5a3a6a'],
  [12.6, -1, 8.6, 6, '#c0a884', '#3f6a4a'],
  [22, -1, 8.6, 5.6, '#d0b894', '#b8602f'],
  [31.4, -1, 8.6, 6.6, '#8c7060', '#5a6a5c'],
  [41, -1, 8.6, 5.4, '#a08a70', '#4a3a2c'],
  [50.6, -1, 8.6, 6.2, '#9a9a90', '#23405a'],
];
export interface Outside {
  /** the ten lamps of Main Street, nearest first: where their light is */
  lamps: THREE.Vector3[];
  /** one more than there should be. `k` 0 far away, 1 just across the forecourt. It never has moths */
  extra(on: boolean, k?: number): void;
  /** where that one is, while it is there */
  one: THREE.Vector3 | null;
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
  flat(-60, 4.6, 90, 260, -0.12, '#6e6a40', 12, 0.55);
  flat(-9, 4.6, 9, 11, -0.08, '#9a8f7c', 2, shade);
  flat(-60, 11, 60, 18, -0.07, '#5a5854', 1, shade);
  flat(-4.7, 17, 4.7, 160, -0.05, '#565450', 14, shade);
  for (const s of [1, -1]) flat(s > 0 ? 4.7 : -7.6, 18, s > 0 ? 7.6 : -4.7, 160, -0.03, '#a49a88', 14, s > 0 ? 0.9 : 0.12);
  for (let z = 20; z < 150; z += 6) flat(-0.09, z, 0.09, z + 2.6, -0.03, '#d8c890', 1, 0.6);
  /* the lake: the far edge of everything */
  for (let i = 0; i < 14; i++) {
    const a = -56 - i * i * 3.2 - i * 6,
      e = -56 - (i + 1) * (i + 1) * 3.2 - (i + 1) * 6,
      q = i / 13,
      c = C(v === 'mon' ? '#5a7f96' : v === 'sat' ? '#9ab4c0' : v === 'tue' ? '#76868a' : v === 'week' ? '#4a4468' : '#141e34').lerp(far, q * 0.7);
    b.col(c);
    b.quad([e, -0.6, 700], [a, -0.6, 700], [a, -0.6, -300], [e, -0.6, -300]);
  }
  // ---------- the shops
  const winC = C(v === 'week' || v === 'night' ? '#ffc070' : '#2a343a');
  for (const [x, s, W, H, wall, awn] of ROW) {
    const z = x + 76.4,
      X0 = s * 7.7,
      D = 11,
      dist = z - 4,
      far2 = z > 90;
    box(s * (7.7 + D / 2), 0, z, D, H, W, wall, 1, '#4a4844');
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
  /* houses behind, a water tower, a roof or two between the trees */
  for (let i = 0; i < 26; i++) {
    const s = i % 3 ? 1 : -1,
      z = 14 + i * 5.2 + r.r(-2, 2),
      x = s * (s > 0 ? r.r(27, 62) : r.r(24, 40)),
      y = s > 0 ? Math.max(0, (x - 24) * 0.16) : 0,
      W = r.r(6, 9),
      H = r.r(4, 6.4),
      c = r.pick(['#d8d0bc', '#a8b4b0', '#c8b48c', '#9a5a48', '#b8c4c8', '#8a9a84']);
    box(x, y, z, W, H, 8, c);
    /* gable roof, ridge along x */
    const q = '#5a4a44';
    b.col(tone(q, 0, 0.7, -0.7, z));
    b.quad(
      [x + W / 2 + 0.3, y + H, z - 4.4],
      [x - W / 2 - 0.3, y + H, z - 4.4],
      [x - W / 2 - 0.3, y + H + 2.6, z],
      [x + W / 2 + 0.3, y + H + 2.6, z],
    );
    if (v === 'week' || (v === 'night' && r() < 0.25)) {
      b.col(C('#ffb45c').multiplyScalar(1.1));
      const wx = x + r.r(-1.6, 1.6);
      b.quad([wx + 0.5, y + 1.6, z - 4.05], [wx - 0.5, y + 1.6, z - 4.05], [wx - 0.5, y + 2.9, z - 4.05], [wx + 0.5, y + 2.9, z - 4.05]);
    }
  }
  {
    const x = 34,
      z = 128,
      y = 7;
    for (const [a, c] of [
      [-2, -2],
      [2, -2],
      [-2, 2],
      [2, 2],
    ])
      box(x + a, y, z + c, 0.4, 15, 0.4, '#7a8a90');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        e = ((i + 1) / 12) * 6.283,
        p = (q: number, R: number, yy: number) => [x + Math.sin(q) * R, yy, z + Math.cos(q) * R];
      quad([p(a, 4, y + 15), p(e, 4, y + 15), p(e, 4, y + 20), p(a, 4, y + 20)], '#b8c8c8', [Math.sin(a), 0, Math.cos(a)]);
      quad([p(a, 4, y + 20), p(e, 4, y + 20), p(e, 0.1, y + 22.4), p(a, 0.1, y + 22.4)], '#a85a44', [Math.sin(a) * 0.5, 0.8, Math.cos(a) * 0.5]);
    }
  }
  /* the church, whose bell is somewhere else; its west window catches the sun, and hands it back to us */
  {
    const x = -15.2,
      z = 28,
      c = '#e4ded0';
    box(x - 3, 0, z + 9, 9, 7, 18, c);
    b.col(tone('#4a4644', -0.6, 0.8, 0, 20));
    b.quad([x - 7.6, 7, z], [x - 7.6, 7, z + 18], [x - 3, 12, z + 18], [x - 3, 12, z]);
    b.col(tone('#4a4644', 0.6, 0.8, 0, 20));
    b.quad([x + 1.6, 7, z + 18], [x + 1.6, 7, z], [x - 3, 12, z], [x - 3, 12, z + 18]);
    box(x, 0, z, 3.6, 14.6, 3.6, c);
    /* the belfry: four posts and the sky between them */
    for (const [a, q] of [
      [-1.5, -1.5],
      [1.5, -1.5],
      [-1.5, 1.5],
      [1.5, 1.5],
    ])
      box(x + a, 14.6, z + q, 0.5, 3, 0.5, c);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.283 + 0.785,
        e = a + 1.571,
        p = (q: number) => [x + Math.sin(q) * 2.7, 17.6, z + Math.cos(q) * 2.7];
      quad([p(a), p(e), [x, 25, z], [x, 25, z]], '#5a5652', [Math.sin(a + 0.785) * 0.9, 0.35, Math.cos(a + 0.785) * 0.9]);
    }
    const blaze =
      v === 'mon'
        ? C('#ffd890').multiplyScalar(9)
        : v === 'week'
          ? C('#ff9a5a').multiplyScalar(0.8)
          : v === 'night'
            ? C('#1a2438')
            : tone('#5a6a70', 0, 0, -1, 20);
    b.col(blaze);
    b.push().t(x, 12.9, z - 1.85);
    b.surf(18, 1, (u, k) => [-Math.sin(u * 6.2832) * 0.86 * k, Math.cos(u * 6.2832) * 0.86 * k, 0]);
    b.pop();
    if (v === 'mon') {
      const h = halo('#ffd890', 7, 0.55);
      h.position.set(x, 12.9, z - 2.1);
      w.scene.add(h);
    }
  }
  // ---------- hills: three ridges of October on the left, thinning out to the east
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
  ridge(74, 22, ['#a8622c', '#c08a34', '#55643a', '#8a4a2c', '#3f5034'], 11);
  // ---------- the forecourt and the yard
  box(3.4, 0, 9.2, 0.7, 1.75, 0.5, '#8a3a2c', shade);
  box(3.4, 1.75, 9.2, 0.5, 0.5, 0.4, '#d8cdb0', shade);
  box(-4.6, 0, 9.9, 0.16, 4.2, 0.16, '#6a5a48', shade);
  box(-4.6, 3.0, 9.9, 1.9, 0.9, 0.08, '#2f5a4a', shade);
  yard(b, box, tone, r, v);
  // ---------- the lamps of Main Street: ten. Nearest first
  const lamps: THREE.Vector3[] = [],
    gm: number[] = [],
    lampOn = v === 'week' || v === 'night';
  for (let i = 0; i < 10; i++) {
    const s = i % 2 ? -1 : 1,
      z = 13 + i * 15.6,
      x = s * 5.3;
    box(x, 0, z, 0.13, 4.6, 0.13, '#3a4440', 0.6);
    box(x - s * 0.55, 4.55, z, 1.2, 0.08, 0.1, '#3a4440', 0.6);
    box(x - s * 1.05, 4.36, z, 0.5, 0.2, 0.34, '#4a5450', 0.6);
    lamps.push(V(x - s * 1.05, 4.32, z));
    gm.push(i);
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
  /* one more pole, for whoever needs it. It stands outside the world until then */
  const ep = new THREE.Group(),
    pole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 4.6, 0.13), glow('#0c1014', 1));
  pole.position.y = 2.3;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.12), pole.material);
  arm.position.set(0.5, 4.58, 0);
  ep.add(pole, arm);
  ep.position.set(0, -60, 0);
  ep.visible = false;
  w.scene.add(ep);
  /* the real ones have moths */
  const mo = new Moths(Math.round(46 * Math.max(0.5, E.q.dens)), { path: 0.5, size: 0.06, glow: 0.7, c: '#ffe2b0' } as any) as any,
    mothy = () => mo.centres(o.lit ? lamps.slice(0, 4) : [], 12);
  w.scene.add(mo.mesh);
  let run: { t: number; to: number; gap: number; i: number } | null = null;
  const o: Outside = {
    lamps,
    lit: lampOn,
    one: null,
    extra(on, k = 0) {
      const p = V(lerp(-13, -3.4, k), 4.32, lerp(96, 9.4, k));
      o.one = on ? p : null;
      ep.visible = on;
      ep.position.set(p.x - 1.05, 0, p.z);
      place(10, on ? p : V(0, -50, 0));
      bright(10, on ? 1.5 : 0);
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
    on(v1, gap = 0.35) {
      run = { t: 0, to: v1 ? 1 : 0, gap, i: 0 };
      o.lit = v1;
      mothy();
    },
  };
  mothy();
  w.ups.push((dt) => {
    if (!run) return;
    run.t += dt;
    while (run && run.i < 10 && run.t >= run.i * run.gap) {
      bright(run.i, run.to);
      geo.attributes.color.needsUpdate = true;
      if (++run.i >= 10) run = null;
    }
  });
  void gm;
  void ROUND;
  void Z;
  void HATCH;
  void F;
  return o;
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
  tarp(-2.6, -11.5, 0.3, '#5a7a94', 4.6, 1.42);
  tarp(1.9, -14.2, -0.24, '#8a7a5a', 4.9, 1.5);
  /* the boat, upside down on trestles */
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      e = (i + 1) / 12,
      H = (q: number) => 1.5 * Math.pow(Math.sin(Math.PI * Math.min(1, q * 1.04)), 0.6);
    for (const s of [1, -1]) {
      const p = [
        [7 + s * H(a) * 0.62, 0.6, -10 - a * 5],
        [7 + s * H(e) * 0.62, 0.6, -10 - e * 5],
        [7, 0.6 + H(e) * 0.5, -10 - e * 5],
        [7, 0.6 + H(a) * 0.5, -10 - a * 5],
      ];
      b.col(tone('#b8b0a0', s * 0.75, 0.66, 0, 5));
      if (s > 0) b.quad(p[0], p[1], p[2], p[3]);
      else b.quad(p[1], p[0], p[3], p[2]);
    }
  }
  box(-7.5, 0, -8.6, 2.2, 0.7, 1.2, '#6a4a34');
  for (let i = 0; i < 5; i++) box(-8 + i * 0.3, 0.7, -8.6 + (i % 2) * 0.2, 0.26, 0.24, 1, '#8a6a4a');
  /* the fence leans a little further every spring */
  for (let i = 0; i < 46; i++) {
    const x = -22 + i,
      h = 1.7 + r.r(-0.1, 0.1),
      l = 0.12 * noise2(i * 0.3, 2);
    b.col(tone(r.pick(['#8a7a64', '#7a6c5a', '#988870']), 0, 0, 1, 14));
    b.quad([x + 0.02, 0, -21], [x + 0.94, 0, -21], [x + 0.94 + l, h, -21], [x + 0.02 + l, h, -21]);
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
  void v;
}

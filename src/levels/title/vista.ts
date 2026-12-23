// Main Street after rain: the marquee of the Vista, once in a puddle and once the right way up, and every moth in town.
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { Builder } from '../../gfx/builder';
import { mat, glow } from '../../gfx/materials';
import { halo, Moths, mist, pool } from '../../gfx/fx';
import * as X from '../../kit/ext';
import { neon, paint, F } from '../../kit/signs';
import { PI, rng, V } from '../../core/util';
import { E } from '../../core/engine';
import { wetRoad } from './water';

export const RAIN: Env = {
  sky: { top: '#070d20', mid: '#111b36', low: '#2c2a44', stars: 0.35, cloud: 0.7, cloudCol: '#0e1428', cloudLit: '#2a2238', ground: '#05070d' },
  fog: { c: '#171a2c', d: 0.011, k: 0.03, y: 0, max: 0.9 },
  hemi: { s: '#40528c', g: '#241c1c', i: 0.5 },
  env: 0.55,
  wet: 0.75,
  rim: '#3a3450',
  amb: 'none',
  post: { exposure: 1.02, bloom: 0.62, sat: 1.1, contrast: 1.07, shadow: '#747494', high: '#9a8868', vig: 0.52 },
};
/** black letters that somebody put up from a ladder. The box had no M left, so the first one is a W upside down */
const letters = (later: boolean) =>
  paint('title-moths' + later, 2048, 300, (g, W, H) => {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#fff0cc');
    q.addColorStop(0.5, '#fff8e6');
    q.addColorStop(1, '#f7dfae');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    /* tubes behind the glass, and the joints between the panes */
    for (let i = 0; i < 6; i++) {
      const c = ((i + 0.5) * W) / 6,
        k = g.createRadialGradient(c, H / 2, 10, c, H / 2, 210);
      k.addColorStop(0, 'rgba(255,255,255,.75)');
      k.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = k;
      g.fillRect(0, 0, W, H);
    }
    g.fillStyle = 'rgba(120,84,50,.35)';
    for (let i = 1; i < 6; i++) g.fillRect((i * W) / 6 - 2, 0, 4, H);
    g.fillStyle = 'rgba(90,60,40,.5)';
    g.fillRect(0, 34, W, 5);
    g.fillRect(0, H - 40, W, 5);
    const r = rng(3);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(96,60,30,${r.r(0.03, 0.12)})`;
      g.beginPath();
      g.ellipse(r() * W, H - 26 - r() * 20, r.r(3, 9), r.r(2, 5), 0, 0, 7);
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const px = later ? 212 : 262,
      base = later ? 228 : 246,
      gap = later ? 20 : 44,
      words = later ? 'WOTHS WELCOWE' : 'WOTHS';
    g.font = `800 ${px}px ${F.ov}`;
    const wide = (c: string) => (c === ' ' ? px * 0.42 : g.measureText(c).width + gap);
    let x = (W - [...words].reduce((q, c) => q + wide(c), 0)) / 2;
    [...words].forEach((c, i) => {
      const w = wide(c),
        k = (i * 5) % 7;
      g.save();
      g.translate(x + w / 2, base + [0, 2, -1, 0, 4, 1, -2][k]);
      g.rotate([0.006, 0, -0.012, 0.004, 0.034, -0.008, 0.01][k]);
      if (c === 'W' && (i === 0 || i > 9)) {
        /* the letter is turned about its own middle: capitals are .7 of the type high */
        g.translate(0, -px * 0.35);
        g.rotate(PI);
        g.translate(0, px * 0.35);
      }
      g.fillStyle = '#17120e';
      g.fillText(c, 0, 0);
      g.restore();
      x += w;
    });
  });
/** `later`: a week after the story the box of letters is complete, nearly */
export function vista(w: World, later = false) {
  const b = w.b,
    r = rng(36);
  w.env = RAIN;
  w.phys.height = () => 0;
  /* the street. The picture house stands at z 0 and looks at +z */
  X.strip(
    w,
    [
      [-60, 10.4],
      [60, 10.4],
    ],
    9.2,
    { m: mat('asphalt', { bump: 0.5 }), y: 0.0 },
  );
  b.use(mat('concrete'), '#cfc9ba');
  b.box(0, -0.2, 3.0, 120, 0.34, 5.6);
  b.box(0, -0.2, 17.4, 120, 0.34, 4.8);
  X.dashes(
    w,
    [
      [-60, 10.4],
      [60, 10.4],
    ],
    { len: 2.4, gap: 3 },
  );
  b.push().t(0, 0.14, 0);
  b.use(mat('brick'), '#c89a82');
  for (const s of [1, -1]) b.box(s * 7.6, -0.3, -0.5, 6.8, 10, 1);
  b.box(0, 4.2, -0.5, 9, 5.8, 1);
  /* pilasters and a little cornice, as picture houses had */
  for (const s of [1, -1])
    for (const x of [4.6, 7.7, 10.8]) {
      b.use(mat('brick'), '#a87a66');
      b.box(s * x, -0.3, 0.06, 0.6, 10, 0.18);
      b.use(mat('stone'), '#c9bfa8');
      b.box(s * x, 9.1, 0.1, 0.76, 0.34, 0.28);
    }
  b.use(mat('stone'), '#c9bfa8');
  b.box(0, 9.7, -0.4, 22.4, 0.4, 1.4);
  b.box(0, 10.1, -0.3, 11, 0.7, 1.2, { r: 0.04 });
  /* poster frames beside the doors */
  for (const s of [1, -1])
    for (const [i, x] of [5.9, 7.3, 8.7].entries()) {
      const t = paint('title-still' + i, 160, 220, (g, W, H) => {
        const P = [
          ['#23333c', '#c98a4a', '#e8d8b0'],
          ['#4a2420', '#e0a050', '#f0e0c0'],
          ['#2c3c30', '#c0b070', '#e8e0c8'],
        ][i];
        g.fillStyle = P[0];
        g.fillRect(0, 0, W, H);
        g.fillStyle = P[1];
        g.beginPath();
        if (i === 0) g.arc(W * 0.5, H * 0.42, 38, 0, 7);
        else if (i === 1) (g.moveTo(20, H * 0.7), g.lineTo(W * 0.5, 40), g.lineTo(W - 20, H * 0.7));
        else g.rect(W * 0.42, 34, 26, H * 0.52);
        g.fill();
        g.fillStyle = P[2];
        g.fillRect(24, H * 0.8, W - 48, 10);
        g.fillRect(42, H * 0.88, W - 84, 5);
      });
      b.use(mat(null, { rough: 0.35, metal: 0.7, key: 'title-frame' }), '#b8924c');
      b.box(s * x, 0.95, 0.14, 1.08, 1.5, 0.05, { r: 0.01 });
      b.use(glow('#ffe6bc', 0.5, { map: t }));
      b.pic(s * x, 1.7, 0.168, 0.92, 1.32);
    }
  /* the marquee */
  const red = mat(null, { rough: 0.42, env: 1.2, key: 'title-marquee' });
  b.use(red, '#7a271c');
  b.box(0, 3.1, 1.0, 9.6, 1.62, 2.4, { r: 0.05 });
  b.use(mat(null, { rough: 0.3, metal: 0.75, key: 'title-frame' }), '#c89c50');
  for (const y of [3.14, 4.66]) b.box(0, y, 2.2, 9.7, 0.055, 0.06, { r: 0.015 });
  for (const s of [1, -1]) b.box(s * 4.81, 3.1, 2.2, 0.06, 1.62, 0.06, { r: 0.015 });
  const board = new Builder();
  board.M.copy(b.M);
  board.use(glow('#ffffff', 1.42, { map: letters(later) }));
  board.pic(0, 3.92, 2.225, 9.4, 1.377);
  const face = board.build(w.scene).children[0] as THREE.Mesh;
  /* warm glass at the ends of it */
  for (const s of [1, -1]) {
    b.use(glow('#ffdca0', 1.0));
    b.push()
      .t(s * 4.812, 3.92, 1.0)
      .ry((s * PI) / 2);
    b.pic(0, 0, 0, 2.1, 1.3);
    b.pop();
  }
  b.use(mat(null, { rough: 0.6, key: 'title-soffit' }), '#d8c49a');
  b.box(0, 3.075, 1.05, 9.3, 0.03, 2.2);
  const bulbs = new Builder();
  bulbs.M.copy(b.M);
  bulbs.use(glow('#ffd28a', 6));
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 23; i++) {
      if ((i * 7 + k * 5) % 41 === 0) continue;
      bulbs.sphere(-4.4 + i * 0.4, 3.05, 0.3 + k * 0.62, 0.042, 0.042, 0.042, 7, 5);
    }
  for (let i = 0; i < 24; i++) if (i !== 17) bulbs.sphere(-4.6 + i * 0.4, 4.755, 2.2, 0.04, 0.04, 0.04, 7, 5);
  const lit = bulbs.build(w.scene).children[0] as THREE.Mesh;
  /* the blade over it */
  b.use(red, '#8c2f24');
  b.box(0, 4.76, 0.3, 1.5, 7, 0.7, { r: 0.08 });
  const nm = neon('V  I  S  T  A', '#ff9a4a', F.cap),
    q = new Builder();
  q.M.copy(b.M);
  q.use(nm);
  q.push()
    .t(0, 8.2, 0.67)
    .rz(-PI / 2);
  q.pic(0, 0, 0, 6.2, 1.4);
  q.pop();
  for (const s of [1, -1]) {
    q.push()
      .t(s * 0.77, 8.2, 0.3)
      .ry((s * PI) / 2)
      .rz(-PI / 2);
    q.pic(0, 0, 0, 6, 0.8);
    q.pop();
  }
  const blade = q.build(w.scene).children[0] as THREE.Mesh;
  /* doors, floor, the box office */
  b.use(mat('tile'), '#c8b89a');
  b.box(0, 0, -0.9, 9, 0.02, 2);
  b.use(mat('panel', { rough: 0.5 }), '#6a3a24');
  b.box(0, 0, -1.9, 9, 3.2, 0.1);
  for (let i = 0; i < 4; i++) X.door_(b, -3.1 + i * 2.07, 0, -1.0, '#5a2a1c', { glass: true, lit: true, w: 1.2, h: 2.3 });
  b.use(glow('#ffc880', 0.8));
  b.pic(0, 2.75, -1.84, 8.6, 0.5);
  b.pop();
  /* neighbours, closed, one window lit upstairs */
  const nb: [number, number, string, number][] = [
    [-18, 13.4, '#8a6a5c', 7.4],
    [-31, 12, '#7c7a70', 6.2],
    [17.6, 12.8, '#7a6256', 6.8],
    [30.4, 12.4, '#86705c', 8.2],
  ];
  nb.forEach(([x, wd, c, h], i) => {
    b.use(mat('brick'), c);
    b.box(x, -0.2, -3.2, wd, h, 6.4);
    b.use(mat('stone'), '#a89e8a');
    b.box(x, h - 0.2, -0.05, wd + 0.2, 0.3, 0.5);
    b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#0d1418');
    b.box(x, 0.8, 0.02, wd * 0.76, 2, 0.02);
    b.use(mat(null, { rough: 0.7 }), ['#2f4a44', '#5a3a2a', '#3a4454', '#4a3a2c'][i]);
    b.box(x, 2.95, 0.08, wd * 0.84, 0.7, 0.12);
    for (const s of [-1, 0, 1]) {
      const on = i === 2 && s === 1;
      b.use(on ? glow('#ffb45e', 1.1) : mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), on ? '#fff' : '#0d1418');
      b.pic(x + s * wd * 0.28, h * 0.5 + 1.5, 0.03, 1.1, 1.5);
    }
  });
  /* one lamp down the street, honest */
  X.streetLamp(w, 21, 6.4, PI, { on: true, tag: 'far' });
  X.streetLamp(w, -24, 6.4, PI, { on: true, tag: 'far' });
  X.hills(w, 160, 24, '#0c1222', 1.6, 4.7, -2, 4);
  /* light */
  const l1 = w.light(0, 4.2, 4.6, '#ffd9a0', 40, 15, { tag: 'vista', mesh: [face, lit, blade] });
  w.light(-2.6, 2.7, 2.2, '#ffc880', 24, 9, { tag: 'vista' });
  w.light(2.6, 2.7, 2.2, '#ffc880', 24, 9, { tag: 'vista' });
  w.light(0, 8.6, 2.4, '#ff8a48', 13, 9, { tag: 'vista' });
  for (const [x, y, z, s, o] of [
    [0, 4.05, 3, 9.5, 0.3],
    [-3.6, 3.1, 2.5, 5, 0.3],
    [3.6, 3.1, 2.5, 5, 0.3],
  ]) {
    const h = halo('#ffb45e', s, o);
    h.position.set(x, y, z);
    w.scene.add(h);
    w.lights.push({ ...l1, p: V(x, y, z), i: 0, r: 0.01, noPool: true, mesh: undefined, halo: h, ph: 0, k: 0, v: 0, on: true, tag: 'vista' } as any);
  }
  const pl = pool('#ffb45e', 15, 0.12);
  pl.position.set(0, 0.16, 4.2);
  w.scene.add(pl);
  /* rain on the ground */
  const wr = wetRoad(0.075, [70, 9.2], { at: [0, 10.4], hero: [-0.5, 8.2, 2.6] });
  w.scene.add(wr.mesh);
  w.obj.water = wr;
  w.obj.mirror = wr.mirror;
  const mi = mist(8, [-20, 4, 20, 16], 0.2, 9, '#4a4a68', 0.12, 9);
  w.scene.add(mi);
  wr.mirror.not.push(mi);
  /* and the moths. `n` of them are there */
  const N = Math.round(320 * Math.max(0.6, Math.min(1, E.q.dens))),
    mo = new Moths(N, { size: 0.085, glow: 0.22, c: '#ffe8c2' }),
    P: THREE.Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    const a = r() * PI * 2,
      R = 0.5 + 0.7 * Math.sqrt(r());
    P.push(V(Math.cos(a) * 5.6 * R, 4.05 + Math.sin(a) * 1.9 * R, 2.7 + r.r(0, 2.6)));
  }
  mo.centres(P, Math.ceil(N / 64));
  mo.m.uniforms.uWd.value = 1;
  w.scene.add(mo.mesh);
  w.obj.moths = mo;
  w.obj.count = (n: number) => (mo.m.uniforms.uOn.value = n / N);
  w.obj.look = [0, 2, 14, 0, 3.6, 0];
}

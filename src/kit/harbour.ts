// By the water: a fishing tug, a plywood cruiser that has never been wet, ice shanties on trailers, nets, a table for fish, a bandstand.
// Everything stands at (x, y, z) and faces +z before it is turned: bows and front doors point that way.
import { timber } from './shade';
import * as THREE from 'three';
import type { Builder } from '../gfx/builder';
import type { World, LightDef } from '../core/world';
import { mat } from '../gfx/materials';
import { glowsOf } from './glows';
import { cut, fit, F, stick } from './signs';
import { price, small } from './street';
import { clamp, lerp, PI, rng, TAU } from '../core/util';
const paint = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
const hullMat = () => mat('board', { side: THREE.DoubleSide, rough: 0.7, key: 'hull' });
const dark = () => mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' });

/** the outside of a boat: length, width, depth, how much the bow rises. y 0 is the keel */
export function hull(b: Builder, L: number, W: number, H: number, col: string, o: { rise?: number; bottom?: string; transom?: number } = {}) {
  const rise = o.rise ?? 0.35,
    tr = o.transom ?? 0.82,
    wide = (t: number) => (t < 0.45 ? lerp(tr, 1, t / 0.45) : Math.pow(1 - Math.pow((t - 0.45) / 0.55, 2.3), 0.72)),
    top = (t: number) => H * (1 + rise * Math.pow(t, 2.4) - 0.06 * Math.sin(t * PI)),
    at = (t: number, v: number, s: number) => {
      const a = v * v * (3 - 2 * v),
        w = (W / 2) * Math.max(0.008, wide(t)) * (0.16 + 0.84 * Math.pow(v, 0.62) + 0.06 * a);
      return [s * w, H * 0.14 * Math.pow(t, 3) + v * (top(t) - H * 0.14 * Math.pow(t, 3)), (t - 0.5) * L];
    };
  for (const s of [1, -1]) {
    b.use(hullMat(), o.bottom || '#7a3024');
    b.surf(18, 3, (u, v) => at(u, v * 0.42, s), { flip: s > 0, us: L / 2, vs: 0.4 });
    b.use(hullMat(), col);
    b.surf(18, 4, (u, v) => at(u, 0.42 + v * 0.58, s), { flip: s > 0, us: L / 2, vs: 0.8 });
    b.use(paint(), '#e8e2d2');
    b.tube(
      Array.from({ length: 15 }, (_, i) => at(i / 14, 1, s)),
      0.045,
      5,
    );
  }
  /* the flat end, and a deck a hand below the rail */
  b.use(hullMat(), col);
  b.surf(2, 5, (u, v) => {
    const p = at(0, v, 1);
    return [p[0] * (u * 2 - 1), p[1], p[2]];
  });
  b.use(mat('plank'), '#a89878');
  b.surf(2, 14, (u, v) => {
    const p = at(v * 0.97, 1, 1);
    return [p[0] * 0.97 * (u * 2 - 1), p[1] - 0.16, p[2]];
  }, { us: W, vs: L, flip: true }); // prettier-ignore
  return { at, top };
}
/** Captain Lund's tug: a closed deck house, a stack, tires along the side. 10 m. The lamp on its mast has a name of its own */
export function tug(w: World, x: number, y: number, z: number, yaw: number, o: { name?: string; on?: boolean; lit?: boolean } = {}) {
  const b = w.b,
    G = glowsOf(w);
  b.push().t(x, y, z).ry(yaw).rz(0.02);
  hull(b, 10, 3.3, 1.75, '#e4e0d2', { rise: 0.42, bottom: '#23303a', transom: 0.7 });
  b.use(hullMat(), '#e4e0d2').box(0, 1.6, -0.9, 2.5, 1.75, 6.2, { r: 0.05 });
  b.use(paint(), '#2f5a5a');
  b.box(0, 3.33, -0.9, 2.74, 0.1, 6.5);
  b.box(0, 2.0, 1.35, 2.56, 0.09, 1.7);
  b.use(hullMat(), '#e4e0d2').box(0, 3.4, 1.0, 1.7, 1.25, 1.7, { r: 0.04 });
  b.use(paint(), '#2f5a5a').box(0, 4.64, 1.0, 1.95, 0.09, 1.95);
  b.use(dark(), '#141c20');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.855, 4.08, 1.0)
      .ry((s * PI) / 2);
    b.pic(0, 0, 0, 1.2, 0.6);
    b.pop();
    for (let i = 0; i < 4; i++) {
      b.push()
        .t(s * 1.256, 2.65, -3.2 + i * 1.3)
        .ry((s * PI) / 2);
      b.pic(0, 0, 0, 0.44, 0.44);
      b.pop();
    }
  }
  b.pic(0, 4.08, 1.856, 1.3, 0.6);
  b.use(iron(), '#3a3f3e').cyl(0, 3.4, -1.2, 0.24, 0.2, 1.7, 10);
  b.col('#a8402c').cyl(0, 4.6, -1.2, 0.225, 0.215, 0.3, 10, { cap: false });
  b.use(timber(), '#c8b48c').cyl(0, 3.4, -3.2, 0.055, 0.035, 3.1, 7);
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#1c1712');
  b.bar(0, 6.4, -3.2, 0, 4.7, 1.8, 0.01, 3);
  b.bar(0, 6.4, -3.2, 0, 2.5, 4.7, 0.01, 3);
  b.use(mat(null, { rough: 0.85 }), '#1a1c1c');
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++) {
      b.push()
        .t(s * 1.66, 1.0, -3.4 + i * 2)
        .rz(PI / 2);
      b.lathe(0, -0.07, 0, [[0.18, 0], [0.32, 0.01], [0.34, 0.07], [0.32, 0.14], [0.18, 0.14], [0.18, 0]], 12); // prettier-ignore
      b.pop();
    }
  const nm = o.name ?? 'Second Wife',
    c = cut('boat' + nm, 330, 70, (g, a, h) => {
      g.fillStyle = '#23303a';
      fit(g, nm, a / 2, h * 0.42, a * 0.94, 46, F.cap);
      fit(g, 'Marrow, Mich.', a / 2, h * 0.86, a * 0.5, 15, F.ov, 700);
    });
  for (const s of [1, -1]) {
    b.push()
      .t(s * 1.262, 1.98, -1.2)
      .ry((s * PI) / 2);
    stick(b, c, 0, 0, 0, 1.75, 0.37);
    b.pop();
  }
  const p = b.world(0, 6.55, -3.2),
    l = w.light(0, 6.4, -3.2, '#ffe0a8', 12, 10, { tag: 'dock', moths: true, pri: 0.7 });
  l.on = !!o.on;
  G.bulbs.set(l, p);
  b.use(iron(), '#3a3f3e').cyl(0, 6.44, -3.2, 0.07, 0.07, 0.05, 7);
  G.panel(l, b, '#fff0cc', 5, (q) => q.sphere(0, 6.56, -3.2, 0.08, 0.09, 0.08, 8, 6), { off: 0.06 });
  G.halo(l, p, 2.4, '#ffd890', 0.85);
  if (o.lit)
    for (const s of [1, -1]) {
      b.push()
        .t(s * 0.86, 4.08, 1.0)
        .ry((s * PI) / 2);
      G.panel(l, b, '#e0a860', 1.1, (q) => q.pic(0, 0, 0, 1.2, 0.6));
      b.pop();
    }
  b.solid(0, 0, -0.4, 3.3, 5, 9.6);
  b.pop();
  return { light: l, top: p };
}
/** a cabin cruiser from a kit, on a trailer, on four bricks. `text`: what the cards in the window say */
export function cruiser(w: World, x: number, y: number, z: number, yaw: number, o: { col?: string; name?: string } = {}) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  /* the trailer */
  b.use(iron(), '#8a5a3a');
  for (const s of [1, -1]) b.bar(s * 0.62, 0.52, -2.6, s * 0.5, 0.52, 2.2, 0.045, 5);
  b.bar(-0.5, 0.52, 2.2, 0, 0.5, 3.9, 0.045, 5);
  b.bar(0.5, 0.52, 2.2, 0, 0.5, 3.9, 0.045, 5);
  for (const k of [-2.4, -0.8, 1.0]) b.bar(-0.62, 0.52, k, 0.62, 0.52, k, 0.04, 5);
  b.use(mat('brick')).box(0, 0, 3.7, 0.3, 0.42, 0.3);
  for (const s of [1, -1]) b.box(s * 0.6, 0, -2.4, 0.24, 0.46, 0.24);
  b.use(mat(null, { rough: 0.85 }), '#1a1c1c');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.98, 0.26, -0.8)
      .rz(PI / 2);
    b.cyl(0, -0.1, 0, 0.3, 0.3, 0.2, 14);
    b.col('#8a8a80').cyl(0, -0.105, 0, 0.17, 0.17, 0.21, 10);
    b.col('#1a1c1c');
    b.pop();
  }
  b.push().t(0, 0.6, 0);
  hull(b, 5.6, 2.1, 1.15, o.col || '#6a9a9a', { rise: 0.3, bottom: '#c8c0a8' });
  b.use(hullMat(), '#ddd6c0').box(0, 1.05, 0.7, 1.55, 0.7, 1.9, { r: 0.05 });
  b.use(timber(), '#7a4a2a').box(0, 1.74, 0.6, 1.7, 0.07, 2.3);
  b.use(dark(), '#141c20');
  for (const s of [1, -1]) {
    b.push()
      .t(s * 0.782, 1.4, 0.7)
      .ry((s * PI) / 2);
    b.pic(-0.42, 0, 0, 0.6, 0.32);
    b.pic(0.42, 0, 0, 0.6, 0.32);
    b.pop();
  }
  const nm = o.name ?? 'Someday',
    c = cut('boat' + nm, 260, 64, (g, a, h) => {
      g.fillStyle = '#7a2a20';
      fit(g, nm, a / 2, h / 2, a * 0.92, 52, F.cap);
    });
  for (const s of [1, -1]) {
    b.push()
      .t(s * 1.04, 0.86, -1.5)
      .ry((s * PI) / 2);
    stick(b, c, 0, 0, 0.04, 1.1, 0.27);
    b.pop();
  }
  b.pop();
  b.solid(0, 0, 0, 2.2, 2.4, 6);
  b.pop();
}
/** a hut for sitting on a frozen lake, waiting on its runners for the lake to be ready */
export function shanty(w: World, x: number, z: number, yaw: number, col: string, name: string, y = w.phys.height(x, z)) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), '#5a4a3a');
  for (const s of [1, -1]) {
    b.box(s * 0.62, 0.02, 0, 0.09, 0.14, 2.4);
    b.box(s * 0.62, 0.0, 0.7, 0.3, 0.04, 0.3);
  }
  b.use(mat('board'), col).box(0, 0.16, 0, 1.5, 1.75, 1.9);
  b.push().ry(PI / 2);
  b.prism([[-0.95, 1.9], [0.95, 1.9], [0.95, 2.02], [-0.95, 2.3]], -0.75, 0.75); // prettier-ignore
  b.pop();
  b.use(mat('shingle'), '#4a4a44');
  b.push().t(0, 2.2, 0).rx(0.146);
  b.box(0, 0, 0, 1.75, 0.05, 2.15);
  b.pop();
  b.use(paint(), '#e8e0cc').box(0, 0.24, 0.955, 0.72, 1.5, 0.03);
  b.use(timber(), '#7a6248').box(0, 0.26, 0.975, 0.64, 1.42, 0.02, { rot: true });
  b.use(iron(), '#4a4e4c').cyl(0.45, 2.1, -0.5, 0.06, 0.06, 0.8, 7);
  b.cyl(0.45, 2.9, -0.5, 0.11, 0.02, 0.09, 7);
  const c = cut('hut' + name, 230, 60, (g, a, h) => {
    g.fillStyle = '#efe6cc';
    g.fillRect(0, 0, a, h);
    g.fillStyle = '#7a2a20';
    fit(g, name, a / 2, h / 2, a * 0.92, 40, F.mk);
  });
  stick(b, c, 0, 1.86, 0.962, 1.1, 0.29);
  b.push()
    .t(0.752, 1.25, 0.1)
    .ry(PI / 2);
  b.use(dark(), '#141c20').pic(0, 0, 0, 0.34, 0.34);
  b.pop();
  b.solid(0, 0, 0, 1.6, 2.3, 2);
  b.pop();
}
/** cedar poles with a gill net over them, and the corks */
export function nets(b: Builder, x: number, y: number, z: number, yaw: number, L = 5) {
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), '#8a7a62');
  for (let i = 0; i <= 2; i++) {
    const X = -L / 2 + (i * L) / 2;
    b.cyl(X, -0.3, 0, 0.055, 0.045, 2.0, 6, { solid: { nocam: true } });
    b.box(X, 1.6, 0, 0.07, 0.07, 1.0);
  }
  for (const s of [1, -1]) b.bar(-L / 2, 1.68, s * 0.44, L / 2, 1.68, s * 0.44, 0.03, 5);
  b.use(mat('fabric', { side: THREE.DoubleSide, rough: 1, transparent: true, opacity: 0.55, key: 'net' }), '#5a6a58');
  for (const s of [1, -1])
    b.surf(16, 5, (u, v) => {
      const X = (u - 0.5) * L;
      return [X, 1.7 - v * (0.95 + 0.25 * Math.sin(X * 2.1 + s)), s * (0.44 + 0.12 * Math.sin(v * 2.4) + 0.05 * Math.sin(X * 5))];
    });
  small(b, () => {
    b.use(paint(), '#d8c8a0');
    for (let i = 0; i < 12; i++)
      for (const s of [1, -1])
        b.sphere(
          -L / 2 + 0.2 + (i * (L - 0.4)) / 11,
          0.72 - 0.25 * Math.sin((-L / 2 + 0.2 + (i * (L - 0.4)) / 11) * 2.1 + s),
          s * 0.52,
          0.045,
          0.035,
          0.035,
          6,
          4,
        );
  });
  b.pop();
}
/** where the catch is cleaned: a zinc top, a hose, a scale, a price list that has been argued with */
export function fishTable(w: World, x: number, y: number, z: number, yaw: number) {
  const b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(timber(), '#7a6a54');
  for (const s of [1, -1]) for (const q of [1, -1]) b.box(s * 0.85, 0, q * 0.3, 0.09, 0.84, 0.09);
  b.use(iron(), '#a8b0ae').box(0, 0.84, 0, 1.95, 0.05, 0.8, { r: 0.01 });
  b.box(0, 0.89, -0.39, 1.95, 0.16, 0.03);
  b.use(paint(), '#5a6a6e');
  for (let i = 0; i < 2; i++) {
    /* whitefish, laid side by side */
    b.push()
      .t(-0.55 + i * 0.06, 0.915, -0.08 + i * 0.17)
      .ry(1.5 + i * 0.1);
    b.tube([[0, 0, -0.24], [0, 0.01, -0.08], [0, 0.01, 0.1], [0, 0, 0.24]], (t) => 0.012 + 0.045 * Math.sin(PI * clamp(t * 1.1)), 7); // prettier-ignore
    b.col('#8a9a9a').prism([[0.24, 0], [0.33, 0.05], [0.33, -0.03]], -0.006, 0.006); // prettier-ignore
    b.col('#5a6a6e');
    b.pop();
  }
  b.use(iron(), '#c9cfcc');
  b.cyl(0.62, 0.89, -0.05, 0.03, 0.03, 0.52, 6);
  b.push()
    .t(0.62, 1.48, 0)
    .rx(PI / 2);
  b.use(paint(), '#e8e4d4').cyl(0, -0.03, 0, 0.16, 0.16, 0.06, 16);
  b.pop();
  b.use(iron(), '#c9cfcc').cyl(0.62, 1.04, 0.0, 0.2, 0.2, 0.02, 12);
  small(b, () => price(b, 'Whitefish 1.10|Smoked 2.40|Advice free|(it is not)', -0.1, 1.32, -0.36, 0.52, 0.44));
  b.use(timber(), '#7a6a54').box(-0.1, 0.86, -0.4, 0.05, 0.5, 0.03);
  b.solid(0, 0, 0, 2, 1, 0.8, { nocam: true });
  const p = b.world(0, 0, 1.1);
  b.pop();
  return p;
}
/**
 * The bandstand: eight posts, a floor two steps up, a roof like a witch's hat with bulbs along the eaves. 7 m across. The open side is +z.
 * `light` is the lamp in the middle, with the bulbs on it.
 */
export function bandstand(w: World, x: number, y: number, z: number, yaw: number, o: { on?: boolean; fest?: boolean } = {}) {
  const b = w.b,
    G = glowsOf(w),
    R = 3.5,
    fl = 0.62,
    H = 2.75;
  b.push().t(x, y, z).ry(yaw);
  const oct = (r: number, i: number) => [Math.sin(((i + 0.5) / 8) * TAU) * r, Math.cos(((i + 0.5) / 8) * TAU) * r];
  b.use(mat('stone'), '#b8b0a0');
  b.push().ry(PI / 8);
  b.cyl(0, -0.6, 0, R + 0.1, R + 0.05, fl + 0.5, 8);
  b.use(mat('plank'), '#a08a68').cyl(0, fl - 0.1, 0, R + 0.22, R + 0.22, 0.1, 8);
  b.pop();
  w.phys.cyl(b.world(0, 0, 0).x, b.world(0, 0, 0).z, R - 0.1, y - 1, y + fl);
  const white = '#e8e2d0';
  b.use(paint(), white);
  for (let i = 0; i < 8; i++) {
    const [X, Z] = oct(R, i),
      [X2, Z2] = oct(R, i + 1);
    b.use(paint(), white);
    b.cyl(X, fl, Z, 0.085, 0.075, H, 8, { solid: { nocam: true } });
    b.box(X, fl + H - 0.12, Z, 0.26, 0.12, 0.26);
    b.bar(X, fl + H, Z, X2, fl + H, Z2, 0.09, 6);
    /* brackets like gingerbread */
    for (const [ax, az, s] of [
      [X, Z, 1],
      [X2, Z2, -1],
    ]) {
      const dx = (X2 - X) * s,
        dz = (Z2 - Z) * s;
      b.bar(ax, fl + H - 0.5, az, ax + dx * 0.2, fl + H - 0.06, az + dz * 0.2, 0.03, 5);
    }
    /* rail all round, but not at the steps (i 7 is the side that looks at +z) */
    if (i !== 7) {
      b.bar(X, fl + 0.86, Z, X2, fl + 0.86, Z2, 0.045, 5);
      b.bar(X, fl + 0.12, Z, X2, fl + 0.12, Z2, 0.03, 5);
      for (let k = 1; k < 10; k++)
        b.bar(lerp(X, X2, k / 10), fl + 0.12, lerp(Z, Z2, k / 10), lerp(X, X2, k / 10), fl + 0.86, lerp(Z, Z2, k / 10), 0.016, 4);
      const m = b.world((X + X2) / 2, 0, (Z + Z2) / 2),
        e = b.world(X2, 0, Z2).sub(b.world(X, 0, Z));
      w.phys.box(m.x, m.z, e.length(), 0.12, y, y + fl + 0.95, Math.atan2(-e.z, e.x), { nocam: true });
    }
  }
  /* the hat */
  b.use(mat('shingle'), '#5a7a6a');
  b.push().ry(PI / 8);
  b.cyl(0, fl + H + 0.06, 0, R + 0.62, 0.42, 1.7, 8, { cap: false });
  b.use(paint(), white);
  b.cyl(0, fl + H - 0.02, 0, R + 0.64, R + 0.64, 0.1, 8);
  b.cyl(0, fl + H + 1.74, 0, 0.44, 0.44, 0.36, 8);
  b.use(mat('shingle'), '#5a7a6a').cyl(0, fl + H + 2.1, 0, 0.62, 0.03, 0.7, 8);
  b.pop();
  b.use(iron(), '#c8a24a').sphere(0, fl + H + 2.86, 0, 0.09, 0.09, 0.09, 8, 6);
  b.use(mat('board'), '#dcd6c4');
  b.push()
    .t(0, fl + H + 0.0, 0)
    .rx(PI);
  b.push().ry(PI / 8);
  b.cyl(0, 0, 0, R + 0.4, R + 0.4, 0.02, 8);
  b.pop();
  b.pop();
  /* steps at the front */
  b.use(timber(), '#8a7658');
  const f = R * Math.cos(PI / 8);
  for (let i = 0; i < 3; i++) b.box(0, 0, f + 0.2 + i * 0.32, 2.1, fl - 0.06 - (i + 0.5) * 0.18, 0.34);
  {
    const p = b.world(0, 0, f + 0.55),
      e = b.M.elements;
    w.phys.ramp(p.x, p.z, 2.1, 1.2, y + fl, y, Math.atan2(-e[2], e[0]));
  }
  const l = w.light(0, fl + 2.3, 0, '#ffcc88', 26, 12, { tag: 'bandstand', moths: true });
  l.on = !!o.on;
  const c = b.world(0, fl + 2.45, 0);
  G.bulbs.set(l, c);
  b.use(iron(), '#3a3f3c').bar(0, fl + H, 0, 0, fl + 2.55, 0, 0.012, 4);
  G.panel(l, b, '#ffd890', 6, (q) => q.sphere(0, fl + 2.46, 0, 0.07, 0.09, 0.07, 8, 6), { off: 0.05 });
  G.halo(l, c, 1.8, '#ffc070', 0.8);
  G.pool(l, [0, fl + 0.02, 0], 3.4, '#ffb060', 0.3);
  /* a string of bulbs under the eaves */
  G.panel(l, b, '#ffd28a', 5, (q) => {
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 4; k++) {
        const [X, Z] = oct(R + 0.55, i),
          [X2, Z2] = oct(R + 0.55, i + 1);
        q.sphere(lerp(X, X2, k / 4), fl + H - 0.08, lerp(Z, Z2, k / 4), 0.045, 0.055, 0.045, 5, 3);
      }
  }, { off: 0.22 }); // prettier-ignore
  G.halo(l, b.world(0, fl + H + 0.2, 0), 5.5, '#ffb060', 0.35);
  const out = { light: l, stage: b.world(0, fl, 0.4), y: y + fl };
  b.pop();
  return out;
}
/** posts from when the lake was nine feet higher, each with the dark ring where the water used to stand */
export function oldPosts(b: Builder, a: [x: number, y: number, z: number, h: number][]) {
  const r = rng(71);
  for (const [x, y, z, h] of a) {
    b.use(timber(), r.pick(['#8a7e6c', '#7a7060', '#968a74']));
    b.push().t(x, y, z).rx(r.r(-0.07, 0.07)).rz(r.r(-0.07, 0.07));
    b.cyl(0, -0.6, 0, 0.13, 0.11, h + 0.6, 7);
    b.use(timber(), '#3a3a30').cyl(0, h * 0.34, 0, 0.135, 0.128, h * 0.3, 7, { cap: false });
    b.pop();
  }
}
export type BoatLight = LightDef;

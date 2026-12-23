// The inside of buildings: walls with openings, doors, lamps, and furniture. Everything stands on its origin and looks towards +z.
// What people have at home (kettle, radio, piano, coats, beds that were slept in ...) is in the files passed on below; all of it is there as `N.something`.
import * as THREE from 'three';
import { Builder } from '../gfx/builder';
import { mat, glow } from '../gfx/materials';
import { halo } from '../gfx/fx';
import { paint } from './signs';
import { E } from '../core/engine';
import { lerp, PI, rng, TAU, V } from '../core/util';
import type { World, LightDef } from '../core/world';
import { at, blk, ch, fab, linen, lit, P, pt, small, wood } from './base';
import { pillow } from './rest';
export * from './door';
export * from './hide';
export * from './home';
export * from './wear';
export * from './rest';
export * from './paper';
export * from './photo';
export interface Op {
  u: number;
  w: number;
  y0?: number;
  y1?: number;
  k?: 'door' | 'win' | 'arch';
  night?: boolean;
  cur?: string;
  sky?: string;
  lit?: number;
}
/** a wall from a to b with openings. +normal side (left of a→b, i.e. local +z) gets `in_` */
export function wall(
  w: World,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  h: number,
  o: {
    in_?: THREE.Material;
    out?: THREE.Material;
    ic?: string;
    oc?: string;
    ops?: Op[];
    y?: number;
    t?: number;
    base?: string | null;
    rail?: boolean;
    trim?: string;
    solid?: boolean;
    /** the molding under the ceiling: on the inside, over every opening. 'both': also on the other side, for a wall between two rooms. false: none */
    crown?: boolean | 'both';
  } = {},
) {
  const b = w.b,
    L = Math.hypot(bx - ax, bz - az),
    yaw = Math.atan2(-(bz - az), bx - ax),
    t = o.t ?? 0.16,
    y = o.y ?? 0,
    tr = o.trim || '#e4dac2';
  b.push().t(ax, y, az).ry(yaw);
  const I = o.in_ || mat('plaster'),
    O = o.out || I;
  const seg = (u0: number, u1: number, y0: number, y1: number, full: boolean, col = true) => {
    if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
    const c = (u0 + u1) / 2,
      W = u1 - u0;
    b.use(I, o.ic || '#ffffff');
    b.box(c, y0, t / 4, W, y1 - y0, t / 2);
    b.use(O, o.oc || o.ic || '#ffffff');
    b.box(c, y0, -t / 4, W, y1 - y0, t / 2);
    if (col && o.solid !== false) b.solid(c, y0, 0, W, y1 - y0, t);
    if (full && o.base !== null) {
      b.use(pt(), o.base || tr);
      b.box(c, 0, t / 2 + 0.008, W, 0.13, 0.018);
      b.box(c, 0, -t / 2 - 0.008, W, 0.13, 0.018);
      if (o.rail) b.box(c, 0.92, t / 2 + 0.014, W, 0.06, 0.028);
    }
  };
  let u = 0;
  for (const p of (o.ops || []).slice().sort((p, q) => p.u - q.u)) {
    const y0 = p.y0 ?? (p.k === 'win' ? 0.92 : 0),
      y1 = p.y1 ?? (p.k === 'win' ? 2.1 : 2.06),
      a = p.u - p.w / 2,
      c = p.u + p.w / 2;
    seg(u, a, 0, h, true);
    seg(a, c, y1, h, false);
    if (y0 > 0) seg(a, c, 0, y0, true);
    b.use(pt(), tr);
    for (const s of [1, -1]) {
      const z = s * (t / 2 + 0.012);
      b.box(p.u, y1, z, p.w + 0.2, 0.1, 0.03);
      b.box(a - 0.05, y0, z, 0.1, y1 - y0, 0.03);
      b.box(c + 0.05, y0, z, 0.1, y1 - y0, 0.03);
      /* the sill stands two millimeters above the wall it lies on: two surfaces in one plane flicker */
      if (p.k === 'win') b.box(p.u, y0 - 0.05, z + s * 0.03, p.w + 0.24, 0.052, 0.12);
    }
    b.box(a + 0.008, y0, 0, 0.018, y1 - y0, t);
    b.box(c - 0.008, y0, 0, 0.018, y1 - y0, t);
    b.box(p.u, y1 - 0.016, 0, p.w, 0.018, t);
    if (p.k === 'win') {
      b.solid(p.u, y0, 0, p.w, y1 - y0, t, { nocam: false });
      b.box(p.u, (y0 + y1) / 2 - 0.02, 0, p.w, 0.04, 0.045);
      b.box(p.u, y0, 0, 0.026, y1 - y0, 0.03);
      if (p.sky) {
        b.use(glow(p.sky, p.lit ?? 1));
        b.push().t(0, 0, -0.03);
        b.pic(p.u, (y0 + y1) / 2, 0, p.w, y1 - y0);
        b.pop();
      } else {
        b.use(mat(null, { rough: 0.04, metal: 0.2, transparent: true, opacity: 0.2, env: 2.2, key: 'iglass' }), '#9ab4c0');
        b.pic(p.u, (y0 + y1) / 2, 0.004, p.w, y1 - y0);
        b.quad([p.u + p.w / 2, y0, -0.004], [p.u - p.w / 2, y0, -0.004], [p.u - p.w / 2, y1, -0.004], [p.u + p.w / 2, y1, -0.004]);
      }
      if (p.cur) curtains(b, p.u, y0, t / 2 + 0.09, p.w, y1 - y0, p.cur);
    }
    u = c;
  }
  seg(u, L, 0, h, true);
  if (h < 4 && o.base !== null && o.crown !== false) {
    /* in one piece from corner to corner; only an opening that goes up to the ceiling interrupts it */
    const cuts = (o.ops || [])
      .filter((p) => (p.y1 ?? (p.k === 'win' ? 2.1 : 2.06)) > h - 0.09)
      .map((p) => [p.u - p.w / 2, p.u + p.w / 2])
      .sort((p, q) => p[0] - q[0]);
    b.use(pt(), o.base || tr);
    let a = 0;
    for (const [c0, c1] of [...cuts, [L, L]]) {
      if (c0 - a > 0.02) for (const s of o.crown === 'both' ? [1, -1] : [1]) b.box((a + c0) / 2, h - 0.07, s * (t / 2 + 0.01), c0 - a, 0.068, 0.03);
      a = c1;
    }
  }
  b.pop();
}
export function curtains(b: Builder, x: number, y: number, z: number, W: number, H: number, col: string, open = 0.3) {
  b.use(ch(), '#a8905a');
  b.bar(x - W / 2 - 0.2, y + H + 0.13, z, x + W / 2 + 0.2, y + H + 0.13, z, 0.011, 6);
  b.use(mat('curtain', { side: THREE.DoubleSide, rough: 1 }), col);
  for (const s of [1, -1])
    b.surf(
      14,
      4,
      (u, v) => {
        const q = W * open * (1 - 0.18 * Math.sin(v * PI));
        return [x + s * (W / 2 + 0.13 - u * q), y + H + 0.12 - v * (H + 0.3), z + 0.028 * Math.sin(u * 26) * (0.6 + 0.4 * v)];
      },
      { us: 0.35, vs: 1 },
    );
}
export const floor = (w: World, x0: number, z0: number, x1: number, z1: number, y: number, m: THREE.Material, col = '#ffffff', solid = true) => {
  const b = w.b;
  b.use(m, col);
  b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
  if (solid) w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - 0.3, y);
};
export const ceil = (w: World, x0: number, z0: number, x1: number, z1: number, y: number, m: THREE.Material, col = '#ffffff') => {
  const b = w.b;
  b.use(m, col);
  b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
  w.phys.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y, y + 0.15);
};
// ---------- furniture. origin on the floor, facing +z
export const table = (w: World, p: P, W = 1.5, D = 0.9, H = 0.75, col = '#a8784a') =>
  at(w, p, (b) => {
    b.use(wood(), col);
    b.box(0, H - 0.04, 0, W, 0.04, D, { r: 0.012 });
    b.box(0, H - 0.13, 0, W - 0.18, 0.09, D - 0.18);
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.cyl(sx * (W / 2 - 0.09), 0, sz * (D / 2 - 0.09), 0.024, 0.036, H - 0.05, 9);
    b.solid(0, 0, 0, W, H, D, { nocam: true });
  });
export const chair = (w: World, p: P, col = '#a8784a', seat = '') =>
  at(w, p, (b) => {
    b.use(wood(), col);
    for (const sx of [1, -1]) {
      b.bar(sx * 0.19, 0, 0.19, sx * 0.17, 0.44, 0.17, 0.018, 7);
      b.bar(sx * 0.2, 0, -0.21, sx * 0.17, 0.44, -0.18, 0.018, 7);
      b.bar(sx * 0.17, 0.44, -0.18, sx * 0.19, 0.95, -0.27, 0.017, 7);
    }
    b.box(0, 0.43, 0, 0.42, 0.035, 0.42, { r: 0.012 });
    for (const y of [0.62, 0.76, 0.9]) b.box(0, y, -0.2 - (y - 0.44) * 0.17, 0.36, 0.055, 0.018, { r: 0.006 });
    if (seat) {
      b.use(fab(), seat);
      b.box(0, 0.462, 0, 0.38, 0.03, 0.38, { r: 0.014 });
    }
    b.solid(0, 0, 0, 0.4, 0.9, 0.42, { nocam: true });
  });
export const couch = (w: World, p: P, W = 2, col = '#8a5a3a') =>
  at(w, p, (b) => {
    b.use(fab(), col);
    b.box(0, 0.12, 0, W, 0.26, 0.88, { r: 0.04 });
    b.box(0, 0.36, -0.33, W - 0.06, 0.5, 0.24, { r: 0.08 });
    for (const s of [1, -1]) b.box(s * (W / 2 - 0.1), 0.12, 0, 0.21, 0.5, 0.9, { r: 0.07 });
    const n = W > 1.4 ? 3 : 1,
      cw = (W - 0.42) / n;
    for (let i = 0; i < n; i++) {
      b.box(-W / 2 + 0.21 + cw * (i + 0.5), 0.36, 0.07, cw - 0.015, 0.14, 0.64, { r: 0.05 });
      b.box(-W / 2 + 0.21 + cw * (i + 0.5), 0.5, -0.19, cw - 0.02, 0.36, 0.15, { r: 0.06 });
    }
    b.use(wood(), '#5a3a24');
    for (const sx of [1, -1]) for (const sz of [0.36, -0.36]) b.cyl(sx * (W / 2 - 0.1), 0, sz, 0.02, 0.03, 0.13, 8);
    b.solid(0, 0, 0, W, 0.8, 0.88, { nocam: true });
  });
/** `round`: a braided one. 'rag': woven from what the family has worn out, in stripes across (D is its length); no two are alike when their colors differ */
export const rug = (w: World, p: P, W: number, D: number, c1: string, c2: string, c3: string, round: boolean | 'rag' = false) => {
  const t = paint('rug' + c1 + c2 + c3 + round, 256, 256, (g, a, h) => {
    g.fillStyle = c1;
    g.fillRect(0, 0, a, h);
    if (round === 'rag') {
      const r = rng(parseInt(c1.slice(1, 5) + c3.slice(1, 5), 16) || 7),
        cols = [c1, c2, c3, c1, '#e0d6c0', c3, c1];
      for (let y = 0; y < h;) {
        const k = 2 + Math.floor(r() * r() * 13);
        g.fillStyle = r.pick(cols);
        g.fillRect(0, y, a, k);
        /* the weft goes over and under */
        for (let x = 0; x < a; x += 6) {
          g.fillStyle = (x / 6 + Math.floor(y / 3)) % 2 ? 'rgba(255,255,255,.07)' : 'rgba(20,10,0,.12)';
          g.fillRect(x, y, 6, k);
        }
        y += k;
      }
      g.fillStyle = '#d8ccb0';
      for (const y of [0, h - 5]) for (let x = 0; x < a; x += 5) g.fillRect(x, y, 3, 5);
    } else if (round) {
      for (let i = 9; i > 0; i--) {
        g.fillStyle = [c1, c2, c3][i % 3];
        g.beginPath();
        g.arc(a / 2, h / 2, (a / 2) * (i / 9), 0, 7);
        g.fill();
      }
    } else {
      g.strokeStyle = c2;
      g.lineWidth = 12;
      g.strokeRect(14, 14, a - 28, h - 28);
      g.lineWidth = 4;
      g.strokeStyle = c3;
      g.strokeRect(30, 30, a - 60, h - 60);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          g.fillStyle = (i + j) % 2 ? c2 : c3;
          g.save();
          g.translate(56 + i * 48, 56 + j * 48);
          g.rotate(PI / 4);
          g.fillRect(-13, -13, 26, 26);
          g.restore();
        }
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)';
      g.fillRect(Math.random() * a, Math.random() * h, 2, 5);
    }
  });
  at(w, p, (b) => {
    b.use(mat(null, { map: t, rough: 1, key: 'rug' + t.uuid, decal: true }));
    b.cast = false;
    if (round === true) {
      /* a disc with the target painted on it, not only the square that fits inside */
      const p = (i: number) => [(Math.sin((i / 18) * PI) * W) / 2, 0.012, (Math.cos((i / 18) * PI) * W) / 2];
      for (let i = 0; i < 36; i += 2) {
        const q = [[0, 0.012, 0], p(i), p(i + 1), p(i + 2)];
        b.quad(
          q[0],
          q[1],
          q[2],
          q[3],
          q.flatMap(([x, , z]) => [0.5 + x / W, 0.5 - z / W]),
        );
      }
    } else {
      b.quad([-W / 2, 0.012, D / 2], [W / 2, 0.012, D / 2], [W / 2, 0.012, -D / 2], [-W / 2, 0.012, -D / 2], [0, 0, 1, 0, 1, 1, 0, 1]);
    }
    b.cast = true;
  });
};
/** shaded lamp. kind: table | floor | ceil | desk | bare */
export function lamp(
  w: World,
  p: P,
  k: 'table' | 'floor' | 'ceil' | 'desk' | 'bare',
  o: {
    i?: number;
    r?: number;
    c?: string;
    on?: boolean;
    tag?: string;
    shade?: string;
    pri?: number;
    moths?: boolean;
    drop?: number;
    fl?: LightDef['fl'];
  } = {},
): LightDef {
  const c = o.c || '#ffbe78';
  let y = 0,
    cloth_: THREE.MeshStandardMaterial | null = null;
  at(w, p, (b) => {
    b.use(k === 'bare' ? blk() : ch(), k === 'table' ? '#8a6a4a' : '#9a8a5a');
    if (k === 'table') {
      b.use(pt(), o.shade ? '#6a7a6a' : '#7a4a34');
      b.lathe(
        0,
        0,
        0,
        [
          [0.08, 0],
          [0.085, 0.02],
          [0.05, 0.05],
          [0.09, 0.14],
          [0.075, 0.24],
          [0.02, 0.31],
          [0.015, 0.4],
        ],
        16,
      );
      y = 0.47;
    } else if (k === 'floor') {
      b.cyl(0, 0, 0, 0.15, 0.14, 0.025, 18);
      b.cyl(0, 0, 0, 0.013, 0.013, 1.42, 8);
      y = 1.5;
      b.solid(0, 0, 0, 0.2, 1.4, 0.2, { nocam: true });
    } else if (k === 'desk') {
      b.cyl(0, 0, 0, 0.09, 0.085, 0.02, 16);
      b.tube(
        [
          [0, 0.02, 0],
          [0, 0.26, -0.04],
          [0, 0.42, 0.1],
        ],
        0.009,
        6,
      );
      y = 0.4;
    } else {
      const d = o.drop ?? 0.5;
      b.use(blk(), '#1c1a17');
      b.bar(0, 0, 0, 0, -d, 0, 0.006, 5);
      b.cyl(0, -d - 0.02, 0, 0.03, 0.025, 0.07, 10);
      y = -d - 0.09;
    }
    if (k === 'table' || k === 'floor') {
      /* the shade shines because its lamp does, so every lamp has a shade of its own */
      const q = new Builder();
      q.M.copy(b.M);
      q.cast = false;
      cloth_ = mat('fabric', { rough: 1, side: THREE.DoubleSide, emissive: c, ei: 0.9, key: `shade ${c} ${w.lights.length}` });
      q.use(cloth_, o.shade || '#e8cf9a');
      q.lathe(
        0,
        y - 0.13,
        0,
        [
          [0.19, 0],
          [0.11, 0.24],
        ],
        20,
      );
      q.build(w.scene);
    }
    if (k === 'desk') {
      b.use(mat(null, { rough: 0.4, side: THREE.DoubleSide, key: 'enamel' }), o.shade || '#2f5a4a');
      b.push().t(0, 0.42, 0.13).rx(0.5);
      b.lathe(
        0,
        -0.06,
        0,
        [
          [0.1, 0],
          [0.085, 0.05],
          [0.03, 0.1],
          [0.001, 0.11],
        ],
        16,
      );
      b.pop();
    }
    if (k === 'ceil') {
      b.use(mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' }), o.shade || '#d8c49a');
      b.lathe(
        0,
        y - 0.02,
        0,
        [
          [0.24, -0.02],
          [0.2, 0.05],
          [0.07, 0.13],
          [0.02, 0.15],
        ],
        22,
      );
    }
  });
  const b = w.b,
    q = V(0, 0, 0);
  b.push().t(p[0], p[1], p[2]).ry(p[3]);
  q.copy(b.world(0, y + (k === 'desk' ? 0 : -0.02), k === 'desk' ? 0.14 : 0));
  b.pop();
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(k === 'bare' || k === 'ceil' ? 0.042 : 0.034, 12, 9), glow(c, 7));
  bulb.position.copy(q);
  w.scene.add(bulb);
  const h = halo(c, k === 'bare' || k === 'ceil' ? 0.9 : 0.6, 0.55);
  h.position.copy(q);
  w.scene.add(h);
  const l = w.light(0, 0, 0, c, o.i ?? 12, o.r ?? 8, { mesh: bulb, halo: h, tag: o.tag, pri: o.pri, moths: o.moths, fl: o.fl });
  l.p.copy(q);
  if (k === 'ceil' || k === 'bare') l.p.y -= 0.12;
  else if (k === 'desk') l.p.y -= 0.03;
  else l.p.y += 0.02;
  l.on = o.on !== false;
  if (cloth_) {
    const m = cloth_ as THREE.MeshStandardMaterial;
    m.emissiveIntensity = l.on ? 0.9 : 0;
    w.ups.push(() => (m.emissiveIntensity = 0.9 * l.v));
  }
  return l;
}
/** a layer that only the lamps with shadows look at. The camera never does */
const SHADE = 5;
const still = new Map<number, THREE.Material>();
/**
 * What was built in one go and stands still throws its shadow in one go: the casters of every such group are joined into one mesh that only the lamps see.
 * It looks the same, and a room costs one draw call in a shadow instead of one for every material in it. `daylight` does it for the whole level
 */
export function oneShadow(root: THREE.Object3D) {
  const all: THREE.Object3D[] = [],
    one = new THREE.Matrix4();
  root.traverse((o) => o.children.length > 1 && all.push(o));
  for (const g of all)
    for (const side of [THREE.FrontSide, THREE.DoubleSide] as THREE.Side[]) {
      const ms = (g.children as THREE.Mesh[]).filter((m) => {
        const q = m.material as THREE.Material;
        return (
          m.isMesh &&
          m.visible &&
          m.castShadow &&
          !m.matrixAutoUpdate &&
          m.matrix.equals(one) &&
          !(m as any).isInstancedMesh &&
          !(m as any).isSkinnedMesh &&
          !m.customDepthMaterial &&
          !!m.geometry.index &&
          !Array.isArray(q) &&
          q.side === side &&
          q.shadowSide === null &&
          !q.alphaTest
        );
      });
      if (ms.length < 2) continue;
      const nv = ms.reduce((n, m) => n + m.geometry.attributes.position.count, 0),
        ni = ms.reduce((n, m) => n + m.geometry.index!.count, 0),
        p = new Float32Array(nv * 3),
        ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let v = 0,
        k = 0;
      for (const m of ms) {
        const P = m.geometry.attributes.position,
          I = m.geometry.index!;
        for (let i = 0; i < I.count; i++) ix[k++] = I.getX(i) + v;
        for (let i = 0; i < P.count; i++, v++) ((p[v * 3] = P.getX(i)), (p[v * 3 + 1] = P.getY(i)), (p[v * 3 + 2] = P.getZ(i)));
        m.castShadow = false;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
      geo.setIndex(new THREE.BufferAttribute(ix, 1));
      geo.computeBoundingSphere();
      if (!still.has(side)) still.set(side, new THREE.MeshBasicMaterial({ side, name: 'one shadow' }));
      const m = new THREE.Mesh(geo, still.get(side)!);
      m.castShadow = true;
      m.matrixAutoUpdate = false;
      m.layers.set(SHADE);
      g.add(m);
    }
  for (const l of [E.pool?.sun, E.pool?.key, E.pool?.torch]) l?.shadow.camera.layers.enable(SHADE);
}
/**
 * Call it after `w.build()`: the sun comes in through the windows, because glass throws no shadow any more, floors, ceilings and carpets stop
 * throwing shadows that nobody can see, and everything else that stands still throws a single one
 */
export function daylight(w: World) {
  w.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (
      m.isMesh &&
      m.castShadow &&
      !Array.isArray(m.material) &&
      /^(iglass|dpane|dglass|mirror|lino|parquet|carpet|plaster|grass|asphalt|line|mb|hills|tape)/.test(m.material.name)
    )
      m.castShadow = false;
  });
  oneShadow(w.scene);
}
/** the one light of a level that throws shadows indoors (`w.key`) goes out together with its lamp */
export function tie(w: World, l: LightDef, key: NonNullable<World['key']>) {
  w.key = key;
  w.ups.push(() => {
    if (w.key === key && E.world === w && E.pool) E.pool.key.intensity = key.i * l.v;
  });
  return l;
}
export function tube(
  w: World,
  x: number,
  y: number,
  z: number,
  yaw: number,
  o: { L?: number; i?: number; r?: number; c?: string; tag?: string; fl?: LightDef['fl']; on?: boolean } = {},
) {
  const L = o.L ?? 1.2,
    c = o.c || '#dcefe2',
    b = w.b;
  b.push().t(x, y, z).ry(yaw);
  b.use(pt(), '#c8c8c0');
  b.box(0, -0.06, 0, L + 0.1, 0.06, 0.2);
  const p = b.world(0, -0.2, 0),
    q = new Builder();
  q.M.copy(b.M);
  q.use(glow(c, 3.2));
  for (const s of [1, -1]) {
    q.push()
      .t(-L / 2, -0.085, s * 0.05)
      .rz(-PI / 2);
    q.cyl(0, 0, 0, 0.017, 0.017, L, 8);
    q.pop();
  }
  const g = q.build(w.scene);
  b.pop();
  const l = w.light(0, 0, 0, c, o.i ?? 15, o.r ?? 8, { mesh: g.children as any, tag: o.tag, fl: o.fl });
  l.p.copy(p);
  l.on = o.on !== false;
  return l;
}
export const cabinet = (w: World, p: P, L: number, o: { sink?: number; col?: string; top?: string; upper?: boolean; H?: number } = {}) =>
  at(w, p, (b) => {
    const n = Math.max(1, Math.round(L / 0.5)),
      c = o.col || '#c9b48a',
      H = o.H ?? 0.9;
    b.use(blk(), '#1c1a17');
    b.box(0, 0, -0.02, L, 0.1, 0.5);
    b.use(pt(), c);
    const s = o.sink,
      hw = 0.27;
    if (s === undefined) b.box(0, 0.1, 0, L, H - 0.14, 0.58);
    else {
      /* open where the basin hangs in it */
      for (const [x0, x1] of [
        [-L / 2, s - hw - 0.01],
        [s + hw + 0.01, L / 2],
      ])
        if (x1 - x0 > 0.005) b.box((x0 + x1) / 2, 0.1, 0, x1 - x0, H - 0.14, 0.58);
      b.box(s, 0.1, 0.25, hw * 2 + 0.02, H - 0.14, 0.08);
    }
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (i + 0.5) * (L / n),
        d = new THREE.Color(c).multiplyScalar(0.94);
      b.use(pt(), d);
      b.box(x, 0.14, 0.295, L / n - 0.03, H - 0.36, 0.02, { r: 0.006 });
      b.box(x, H - 0.19, 0.295, L / n - 0.03, 0.13, 0.02, { r: 0.006 });
      b.use(ch(), '#b8a878');
      b.box(x + L / n / 2 - 0.07, H - 0.36, 0.313, 0.012, 0.08, 0.014);
      b.box(x, H - 0.13, 0.313, 0.08, 0.012, 0.014);
    }
    b.use(mat(null, { rough: 0.35, key: 'formica' }), o.top || '#d8c9a4');
    if (s === undefined) b.box(0, H - 0.04, 0.01, L + 0.02, 0.04, 0.63, { r: 0.012 });
    else {
      b.box(0, H - 0.04, 0.2575, L + 0.02, 0.04, 0.135, { r: 0.012 });
      b.box((s - hw - L / 2) / 2, H - 0.04, -0.0225, s - hw + L / 2, 0.04, 0.565);
      b.box((s + hw + L / 2) / 2, H - 0.04, -0.0225, L / 2 - s - hw, 0.04, 0.565);
      b.box(s, H - 0.04, -0.2175, hw * 2, 0.04, 0.175);
    }
    b.box(0, H, -0.285, L, 0.12, 0.02);
    b.solid(0, 0, 0, L, H, 0.6, { nocam: true });
    if (s !== undefined) {
      /* a steel basin, 0.17 deep, with its rim on the counter */
      const [l, r, f, k, y] = [s - hw + 0.004, s + hw - 0.004, 0.186, -0.126, H - 0.17];
      b.use(ch(), '#b8b8b0');
      b.box(s, H - 0.004, 0.213, 0.7, 0.011, 0.046, { r: 0.003 });
      b.box(s, H - 0.004, -0.165, 0.7, 0.011, 0.07, { r: 0.003 });
      for (const q of [-1, 1]) b.box(s + q * 0.31, H - 0.004, 0.03, 0.08, 0.011, 0.33, { r: 0.003 });
      b.col('#8f918c');
      b.quad([l, y, k], [r, y, k], [r, H, k], [l, H, k]);
      b.quad([r, y, f], [l, y, f], [l, H, f], [r, H, f]);
      b.quad([l, y, f], [l, y, k], [l, H, k], [l, H, f]);
      b.quad([r, y, k], [r, y, f], [r, H, f], [r, H, k]);
      b.col('#7c7e7a');
      b.quad([l, y, f], [r, y, f], [r, y, k], [l, y, k]);
      small(b, () => {
        b.use(blk(), '#22231f');
        b.cyl(s, y + 0.001, 0.02, 0.026, 0.026, 0.002, 12);
        b.use(ch(), '#c8c8c0');
        b.tube(
          [
            [s, H, -0.19],
            [s, H + 0.22, -0.19],
            [s, H + 0.27, -0.12],
            [s, H + 0.22, -0.02],
          ],
          0.013,
          8,
        );
        /* hot and cold */
        for (const q of [-1, 1]) {
          b.cyl(s + q * 0.1, H + 0.004, -0.185, 0.013, 0.016, 0.035, 8);
          b.bar(s + q * 0.1 - 0.024, H + 0.044, -0.185, s + q * 0.1 + 0.024, H + 0.044, -0.185, 0.006, 6);
        }
      });
    }
    if (o.upper) {
      b.use(pt(), c);
      b.box(0, 1.45, -0.12, L, 0.72, 0.34);
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + (i + 0.5) * (L / n);
        b.use(pt(), new THREE.Color(c).multiplyScalar(0.94));
        b.box(x, 1.48, 0.055, L / n - 0.03, 0.66, 0.02, { r: 0.006 });
        b.use(ch(), '#b8a878');
        b.box(x + L / n / 2 - 0.07, 1.52, 0.072, 0.012, 0.08, 0.014);
      }
    }
  });
export const fridge = (w: World, p: P, col = '#d8c47a', o: { bare?: boolean } = {}) =>
  at(w, p, (b) => {
    b.use(mat(null, { rough: 0.3, key: 'fridge' }), col);
    b.box(0, 0.05, 0, 0.76, 1.62, 0.66, { r: 0.05 });
    b.use(blk(), '#2a2620');
    b.box(0, 1.18, 0.332, 0.76, 0.012, 0.006);
    b.box(0, 0, 0, 0.7, 0.06, 0.6);
    b.use(ch(), '#c8c4b8');
    b.box(-0.3, 0.72, 0.36, 0.025, 0.4, 0.03, { r: 0.008 });
    b.box(-0.3, 1.26, 0.36, 0.025, 0.26, 0.03, { r: 0.008 });
    const r = rng(3);
    /* `bare`: you have real papers for its door */
    for (let i = 0; i < (o.bare ? 0 : 7); i++) {
      b.use(pt(), r.pick(['#efe6d0', '#c8502f', '#7fb8ae', '#e8b84a', '#f4efe0']));
      b.push().t(r.r(-0.2, 0.28), r.r(0.8, 1.5), 0.334).rz(r.r(-0.15, 0.15));
      b.box(0, 0, 0, r.r(0.05, 0.16), r.r(0.06, 0.18), 0.003);
      b.pop();
    }
    b.solid(0, 0, 0, 0.76, 1.7, 0.66, { nocam: true });
  });
/** `bare`: without the red pan. `clock`: [hours, minutes] on the dial in the back panel; then you get the clock back and can set it */
export const stove = (w: World, p: P, o: { bare?: boolean; clock?: [number, number] } = {}): Clock | undefined => {
  let c: Clock | undefined;
  at(w, p, (b) => {
    b.use(mat(null, { rough: 0.3, key: 'fridge' }), '#d8c47a');
    b.box(0, 0.05, 0, 0.74, 0.86, 0.6, { r: 0.02 });
    b.box(0, 0.9, -0.27, 0.74, 0.2, 0.06, { r: 0.015 });
    b.use(blk(), '#171614');
    b.box(0, 0.32, 0.302, 0.56, 0.34, 0.012, { r: 0.006 });
    for (const [x, z, r] of [
      [-0.18, 0.13, 0.09],
      [0.18, 0.13, 0.075],
      [-0.18, -0.12, 0.075],
      [0.18, -0.12, 0.09],
    ]) {
      b.cyl(x, 0.91, z, r, r, 0.012, 16);
      b.use(ch(), '#6a6660');
      b.cyl(x, 0.9, z, r + 0.02, r + 0.02, 0.008, 16);
      b.use(blk(), '#171614');
    }
    b.use(ch(), '#c8c4b8');
    b.box(0, 0.73, 0.335, 0.58, 0.022, 0.03, { r: 0.008 });
    for (let i = 0; i < 5; i++) {
      if (o.clock && i === 2) continue;
      b.push()
        .t(-0.26 + i * 0.13, 0.99, -0.235)
        .rx(PI / 2);
      b.cyl(0, 0, 0, 0.022, 0.02, 0.02, 10);
      b.pop();
    }
    if (o.clock) c = clock(w, [0, 1.004, -0.262, 0], o.clock[0], o.clock[1], 0.058, '#b8b4a8');
    if (!o.bare) {
      b.use(pt(), '#8c2f24');
      b.cyl(-0.18, 0.925, 0.13, 0.09, 0.105, 0.13, 16);
    }
    b.solid(0, 0, 0, 0.74, 1, 0.6, { nocam: true });
  });
  return c;
};
/**
 * `under`: there is room below it, for a shoe box or for somebody who does not want to be found.
 * `slept`: the cover is thrown back and the pillow has a dent. From W 1.2 on it has two pillows; `turn`: the cover is turned down on one side (1 = +x)
 */
export const bed = (
  w: World,
  p: P,
  o: {
    W?: number;
    c?: string;
    c2?: string;
    frame?: string;
    tidy?: boolean;
    under?: boolean;
    slept?: boolean;
    turn?: number;
    /** the colour of three stripes woven into the bedspread at the foot end */
    band?: string;
  } = {},
) =>
  at(w, p, (b) => {
    const W = o.W ?? 0.98,
      L = 1.98,
      two = W >= 1.2;
    b.use(wood(), o.frame || '#8a5a34');
    b.box(0, o.under ? 0.245 : 0.15, 0, W + 0.06, o.under ? 0.085 : 0.18, L);
    b.box(0, 0, -L / 2 - 0.02, W + 0.1, 0.95, 0.06, { r: 0.02 });
    b.box(0, 0, L / 2 + 0.02, W + 0.1, 0.55, 0.05, { r: 0.02 });
    b.use(fab(), '#e8e0cc');
    b.box(0, 0.3, 0, W, 0.18, L - 0.04, { r: 0.05 });
    b.use(linen(), o.c || '#5a7a8a');
    /* slept in: pushed down and over to the wall side by somebody who got up in a hurry */
    const cover = o.slept
      ? (u: number, v: number) => {
          const x = (u - 0.5) * (W + 0.2),
            e = Math.abs(u - 0.5) * 2,
            q = 1 - Math.abs(v - 0.18) * 3,
            z = lerp(-L * 0.02 - 0.24 * u, L / 2 - 0.02, v);
          return [
            x,
            0.52 + 0.075 * Math.max(0, q) * (0.6 + 0.4 * Math.sin(u * 14)) + 0.028 * Math.sin(v * 13 + u * 7) - (e > 0.88 ? (e - 0.88) * 2.4 : 0),
            z,
          ];
        }
      : (u: number, v: number) => {
          const x = (u - 0.5) * (W + 0.22),
            e = Math.abs(u - 0.5) * 2,
            z = lerp(-L * 0.2, L / 2 - 0.02, v);
          return [
            x,
            0.515 + 0.02 * Math.sin(u * 9 + v * 5) + (o.tidy ? 0 : 0.026 + 0.03 * Math.sin(v * 11 + u * 4)) - (e > 0.88 ? (e - 0.88) * 2.2 : 0),
            z,
          ];
        };
    const nu = o.slept ? 18 : 16,
      nv = o.slept ? 16 : 14;
    b.surf(nu, nv, cover, { flip: true, us: 1, vs: 1.4 });
    if (o.band) {
      b.col(o.band);
      for (const [v0, h] of [
        [0.7, 0.012],
        [0.735, 0.045],
        [0.803, 0.012],
      ])
        b.surf(
          nu,
          1,
          (u, v) => {
            const a = cover(u, v0 + v * h);
            return [a[0], a[1] + 0.0035, a[2]];
          },
          { flip: true, us: 1, vs: 0.06 },
        );
    }
    if (!o.slept) {
      b.use(fab(), o.c2 || '#d8cfb8');
      b.box(0, 0.5, -L * 0.23, W + 0.03, 0.045, 0.24, { r: 0.018 });
      if (o.turn) {
        /* a triangle of cover folded back: somebody is expected */
        const s = Math.sign(o.turn);
        b.push()
          .t(s * W * 0.27, 0.552, -L * 0.13)
          .ry(s * 0.42);
        b.box(0, 0, 0, W * 0.44, 0.03, 0.36, { r: 0.014 });
        b.pop();
      }
    }
    if (o.slept) pillow(b, 0.05, 0.49, -L * 0.37, 0.12, { c: '#f0e9d8', W: W * 0.7, D: 0.42, dent: 1 });
    else if (two) for (const s of [1, -1]) pillow(b, s * W * 0.245, 0.49, -L * 0.37, 0, { c: '#f0e9d8', W: W * 0.45, D: 0.42 });
    else {
      b.use(fab(), '#f0e9d8');
      b.push()
        .t(0, 0.49, -L * 0.37)
        .rx(-0.12);
      b.box(0, 0, 0, W * 0.72, 0.13, 0.4, { r: 0.06 });
      b.pop();
    }
    b.solid(0, 0, 0, W + 0.1, 0.5, L + 0.1, { nocam: true });
  });
export const dresser = (w: World, p: P, W = 1, n = 3, col = '#9a6a3e', H = 0.85) =>
  at(w, p, (b) => {
    b.use(wood(), col);
    b.box(0, 0.06, 0, W, H - 0.1, 0.44);
    b.box(0, H - 0.04, 0.01, W + 0.05, 0.04, 0.49, { r: 0.012 });
    for (let i = 0; i < n; i++) {
      const dh = (H - 0.16) / n;
      b.col(new THREE.Color(col).multiplyScalar(0.88));
      b.box(0, 0.09 + i * dh, 0.225, W - 0.07, dh - 0.03, 0.02, { r: 0.007 });
      b.use(ch(), '#b89a5a');
      for (const s of [1, -1]) b.sphere(s * W * 0.25, 0.09 + i * dh + dh / 2, 0.25, 0.018, 0.018, 0.018, 8, 6);
      b.use(wood(), col);
    }
    b.solid(0, 0, 0, W, H, 0.46, { nocam: true });
  });
export const shelf = (
  w: World,
  p: P,
  W: number,
  H: number,
  o: {
    n?: number;
    kind?: 'books' | 'records' | 'boxes' | 'mixed' | 'reels' | 'empty';
    col?: string;
    seed?: number;
    D?: number;
    metal?: boolean;
  } = {},
) =>
  at(w, p, (b) => {
    const n = o.n ?? 4,
      D = o.D ?? 0.3,
      r = rng(o.seed ?? W * 31 + H * 7 + p[0]),
      M = o.metal ? mat('metal', { rough: 0.8 }) : wood(),
      c = o.col || (o.metal ? '#6a746e' : '#8a6038');
    b.use(M, c);
    for (const s of [1, -1]) b.box(s * (W / 2 - 0.012), 0, 0, 0.025, H, D);
    if (!o.metal) b.box(0, 0, -D / 2 + 0.006, W, H, 0.012);
    for (let i = 0; i <= n; i++) b.box(0, i === 0 ? 0.05 : (i * (H - 0.03)) / n, 0, W - 0.04, 0.025, D);
    const cols = ['#7a2f2a', '#2f4a5a', '#c9a24a', '#e0d4b4', '#3f5a40', '#6a3f5a', '#c8602f', '#23282c', '#8a7a5a', '#a8b0a4'];
    for (let i = 0; i < n; i++) {
      const y = (i === 0 ? 0.05 : (i * (H - 0.03)) / n) + 0.025,
        sp = (H - 0.03) / n - 0.05;
      let x = -W / 2 + 0.05;
      const k = o.kind || 'books';
      while (k !== 'empty' && x < W / 2 - 0.07) {
        if (k === 'boxes' || (k === 'mixed' && r() < 0.18)) {
          const bw = r.r(0.24, 0.4);
          if (x + bw > W / 2 - 0.03) break;
          b.use(mat('kraft'), r.pick(['#ffffff', '#d8d0c0', '#c0a890']));
          b.box(x + bw / 2, y, 0, bw - 0.02, Math.min(sp * 0.9, r.r(0.18, 0.3)), D * 0.85);
          b.use(pt(), '#efe6d0');
          b.box(x + bw / 2, y + 0.07, D * 0.43, bw * 0.5, 0.06, 0.003);
          x += bw;
        } else if (k === 'reels') {
          b.use(mat('kraft'), r.pick(['#e8d8b0', '#a87a5a', '#7a8a84']));
          b.box(x + 0.014, y, 0, 0.026, Math.min(sp, 0.27), 0.27);
          x += 0.029;
        } else if (k === 'records') {
          b.use(pt(), r.pick(cols));
          b.box(x + 0.004, y, 0, 0.0065, Math.min(sp, 0.315), 0.3);
          x += 0.0085;
          if (r() < 0.012) x += 0.06;
        } else {
          const bw = r.r(0.016, 0.052),
            h = Math.min(sp, r.r(0.17, 0.29));
          b.use(pt(), r.pick(cols));
          b.box(x + bw / 2, y, r.r(-0.02, 0.02), bw - 0.002, h, D * 0.66);
          x += bw;
          if (r() < 0.05) x += r.r(0.05, 0.16);
        }
      }
    }
    b.solid(0, 0, 0, W, H, D, { nocam: false });
  });
export const files = (w: World, p: P, n = 1, H = 1.32, col = '#7a8478') =>
  at(w, p, (b) => {
    for (let i = 0; i < n; i++) {
      const x = i * 0.47;
      b.use(mat('metal', { rough: 0.75 }), col);
      b.box(x, 0, 0, 0.455, H, 0.62, { r: 0.008 });
      for (let k = 0; k < 4; k++) {
        const y = 0.05 + (k * (H - 0.08)) / 4;
        b.col(new THREE.Color(col).multiplyScalar(1.12));
        b.box(x, y, 0.312, 0.41, (H - 0.08) / 4 - 0.025, 0.014, { r: 0.005 });
        b.use(ch(), '#a8a89c');
        b.box(x, y + (H - 0.08) / 4 - 0.12, 0.33, 0.12, 0.018, 0.022);
        b.use(pt(), '#efe6d0');
        b.box(x, y + (H - 0.08) / 4 - 0.075, 0.321, 0.09, 0.035, 0.003);
        b.use(mat('metal', { rough: 0.75 }), col);
      }
    }
    b.solid(((n - 1) * 0.47) / 2, 0, 0, n * 0.47, H, 0.62, { nocam: true });
  });
export const picture = (
  w: World,
  p: P,
  W: number,
  H: number,
  key: string,
  f: (g: CanvasRenderingContext2D, a: number, h: number) => void,
  fr = '#5a3a22',
) =>
  at(w, p, (b) => {
    b.use(wood(), fr);
    b.box(0, -H / 2 - 0.03, 0.004, W + 0.06, H + 0.06, 0.022, { r: 0.006 });
    b.use(mat(null, { map: paint('pic' + key, 256, Math.round((256 * H) / W), f), rough: 0.4, key: 'pic' + key }));
    b.pic(0, 0, 0.0165, W, H);
  });
export const wallphone = (w: World, p: P, col = '#c9b48a') =>
  at(w, p, (b) => {
    b.use(mat(null, { rough: 0.35, key: 'bake' }), col);
    b.box(0, -0.11, 0.035, 0.115, 0.23, 0.07, { r: 0.018 });
    b.box(0, 0.075, 0.09, 0.062, 0.042, 0.2 * 0.3, { r: 0.014 });
    b.box(0, -0.07, 0.095, 0.048, 0.19, 0.035, { r: 0.012 });
    b.use(blk(), '#2a2620');
    for (let i = 0; i < 12; i++) b.box(-0.026 + (i % 3) * 0.026, -0.085 + Math.floor(i / 3) * 0.022, 0.0715, 0.018, 0.014, 0.004);
    b.use(mat(null, { rough: 0.5 }), col);
    const c: number[][] = [];
    for (let i = 0; i <= 70; i++) {
      const t = i / 70,
        a = i * 1.7;
      c.push([0.05 + 0.017 * Math.cos(a) + 0.04 * Math.sin(t * PI), -0.1 - 0.42 * Math.sin(t * PI), 0.06 + 0.017 * Math.sin(a)]);
    }
    b.tube(c, 0.0035, 4);
  });
export const deskphone = (w: World, p: P, col = '#1c1a18') =>
  at(w, p, (b) => {
    b.use(mat(null, { rough: 0.3, key: 'bake' }), col);
    b.push().rx(0.12);
    b.box(0, 0.005, 0, 0.2, 0.085, 0.19, { r: 0.03 });
    b.pop();
    b.box(0, 0.1, -0.05, 0.225, 0.034, 0.05, { r: 0.015 });
    for (const s of [1, -1]) b.box(s * 0.09, 0.075, -0.05, 0.055, 0.05, 0.058, { r: 0.018 });
    b.use(ch(), '#c8c4b8');
    b.push().t(0, 0.075, 0.055).rx(0.5);
    b.cyl(0, 0, 0, 0.042, 0.042, 0.008, 18);
    b.pop();
  });
/** a set on four legs. `tex`: what is on, from `tube()` in play/tv.ts; without it there is snow. The light you get back is the picture too: `l.on = false` turns it off */
export const tvset = (w: World, p: P, on = true, o: { tex?: THREE.Texture } = {}) => {
  const b = w.b;
  let l: LightDef | null = null;
  b.push().t(p[0], p[1], p[2]).ry(p[3]);
  b.use(wood(), '#7a4a28');
  b.box(0, 0.12, 0, 0.82, 0.56, 0.45, { r: 0.015 });
  for (const s of [1, -1]) b.bar(s * 0.34, 0, 0.12, s * 0.3, 0.12, 0.12, 0.015, 6);
  b.use(blk(), '#1a1816');
  b.box(-0.08, 0.18, 0.228, 0.58, 0.44, 0.012, { r: 0.02 });
  b.use(ch(), '#a89a70');
  for (const y of [0.55, 0.44]) {
    b.push()
      .t(0.31, y, 0.23)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.032, 0.03, 0.02, 14);
    b.pop();
  }
  b.box(0.31, 0.2, 0.228, 0.11, 0.16, 0.006);
  const q = new Builder();
  q.M.copy(b.M);
  const t =
    o.tex ||
    paint('tvstatic', 128, 96, (g, a, h) => {
      for (let i = 0; i < a * h * 0.4; i++) {
        const v = Math.random() * 255;
        g.fillStyle = `rgb(${v * 0.85},${v * 0.95},${v})`;
        g.fillRect(Math.random() * a, Math.random() * h, 2, 1.4);
      }
    });
  q.use(
    on ? glow('#cfe4ff', o.tex ? 1.25 : 1.5, { map: t }) : mat(null, { rough: 0.08, metal: 0.2, env: 2, key: 'dark tube' }),
    on ? '#ffffff' : '#1c2422',
  );
  q.pic(-0.08, 0.4, 0.236, 0.52, 0.39);
  const g = q.build(w.scene);
  if (on) {
    l = w.light(-0.05, 0.45, 0.8, '#a8c8ff', 7, 5, { fl: 'tv', mesh: g.children as any, tag: 'tv' });
    if (!o.tex) {
      w.ups.push(() => {
        t.offset.set(Math.random(), Math.random());
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
    }
  }
  b.use(ch(), '#a8a8a0');
  b.bar(-0.05, 0.68, -0.05, -0.3, 1.1, -0.08, 0.004, 4);
  b.bar(0.05, 0.68, -0.05, 0.26, 1.12, -0.08, 0.004, 4);
  b.solid(0, 0, 0, 0.82, 0.7, 0.45, { nocam: true });
  b.pop();
  return l;
};
const dialplate = (g: CanvasRenderingContext2D, a: number, hr: number, mn: number) => {
  const c = a / 2;
  g.fillStyle = '#efe6cf';
  g.fillRect(0, 0, a, a);
  g.fillStyle = '#231c14';
  /* four figures and a stroke for every hour between them */
  g.strokeStyle = '#231c14';
  g.font = '800 38px Overpass';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 1; i <= 60; i++) {
    const q = (i / 60) * TAU,
      x = Math.sin(q),
      y = -Math.cos(q);
    if (i % 15 === 0) g.fillText(String(i / 5), c + x * 88, c + y * 88 + 3);
    else {
      g.lineWidth = i % 5 ? 2 : 7;
      g.beginPath();
      g.moveTo(c + x * (i % 5 ? 104 : 88), c + y * (i % 5 ? 104 : 88));
      g.lineTo(c + x * 109, c + y * 109);
      g.stroke();
    }
  }
  g.lineCap = 'round';
  for (const [q, l, lw] of [
    [((hr % 12) + mn / 60) / 12, 54, 10],
    [mn / 60, 82, 6],
  ]) {
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(c, c);
    g.lineTo(c + Math.sin(q * TAU) * l, c - Math.cos(q * TAU) * l);
    g.stroke();
  }
};
export interface Clock {
  h: number;
  m: number;
  /** where it is */ p: THREE.Vector3;
  /** put the hands somewhere else; minutes may run past 60 or below 0 */
  set(h: number, m: number): void;
}
let clocks = 0;
export const clock = (w: World, p: P, hr: number, mn: number, R = 0.15, col = '#3a2a1c'): Clock => {
  const c: Clock = { h: hr, m: mn, p: new THREE.Vector3(), set() {} };
  at(w, p, (b) => {
    const t = paint('clk' + hr + '_' + mn, 256, 256, (g, a) => dialplate(g, a, hr, mn)),
      M = mat(null, { map: t, rough: 0.35, key: 'clk ' + ++clocks });
    b.use(pt(), col);
    b.push().rx(PI / 2);
    b.cyl(0, 0, 0, R + R * 0.13, R + R * 0.1, 0.045, 28);
    b.pop();
    b.use(M);
    b.push().t(0, 0, 0.0465);
    const n = 28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        e = ((i + 1) / n) * TAU,
        P2 = (q: number) => [Math.cos(q) * R, Math.sin(q) * R, 0],
        T = (q: number) => [0.5 + Math.cos(q) * 0.46, 0.5 + Math.sin(q) * 0.46];
      /* the middle comes last: a quad takes its direction from the first corner and its two neighbors */
      b.quad(P2(a), P2(e), [0, 0, 0], [0, 0, 0], [...T(a), ...T(e), 0.5, 0.5, 0.5, 0.5]);
    }
    b.pop();
    c.p.copy(b.world(0, 0, 0.05));
    let own: CanvasRenderingContext2D | null = null;
    c.set = (h, m) => {
      const q = ((((h * 60 + m) % 720) + 720) % 720) | 0;
      c.h = Math.floor(q / 60);
      c.m = q % 60;
      if (!own) {
        const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }),
          tx = new THREE.CanvasTexture(cv);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        own = cv.getContext('2d')!;
        (M as any).map = tx;
        M.needsUpdate = true;
      }
      dialplate(own, 256, c.h, c.m);
      (M as any).map.needsUpdate = true;
    };
  });
  return c;
};
export const plate = (b: Builder, x: number, y: number, z: number, col = '#efe8d6', rim = '#7fa0a0') => {
  b.use(mat(null, { rough: 0.25, key: 'china' }), col);
  b.lathe(
    x,
    y,
    z,
    [
      [0.001, 0],
      [0.07, 0.001],
      [0.124, 0.024],
      [0.12, 0.022],
      [0.075, 0.007],
      [0.001, 0.006],
    ],
    22,
  );
  b.col(rim);
  b.lathe(
    x,
    y + 0.0005,
    z,
    [
      [0.112, 0.0195],
      [0.105, 0.0165],
    ],
    22,
  );
  b.use(ch(), '#c8c4b8');
  b.box(x + 0.165, y, z, 0.014, 0.004, 0.17);
  b.box(x - 0.165, y, z, 0.018, 0.004, 0.17);
};
export const glass = (b: Builder, x: number, y: number, z: number, col = '#d8e4e0', milk = false) => {
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), col);
  b.cyl(x, y, z, 0.03, 0.036, 0.12, 14);
  if (milk) {
    b.use(pt(), '#f4efe2');
    b.cyl(x, y + 0.004, z, 0.027, 0.031, 0.075, 12);
  }
};
export const stool = (w: World, p: P, H = 0.62) =>
  at(w, p, (b) => {
    b.use(ch(), '#a8a8a0');
    b.cyl(0, 0, 0, 0.2, 0.19, 0.025, 18);
    b.cyl(0, 0, 0, 0.024, 0.024, H - 0.05, 9);
    b.use(mat(null, { rough: 0.45, key: 'vinyl' }), '#8c2f24');
    b.cyl(0, H - 0.06, 0, 0.18, 0.18, 0.07, 20);
    b.solid(0, 0, 0, 0.3, H, 0.3, { nocam: true });
  });
export const swivel = (w: World, p: P, col = '#5a3a2c') =>
  at(w, p, (b) => {
    b.use(ch(), '#8a8a82');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      b.bar(0, 0.09, 0, Math.sin(a) * 0.27, 0.05, Math.cos(a) * 0.27, 0.015, 6);
      b.sphere(Math.sin(a) * 0.27, 0.027, Math.cos(a) * 0.27, 0.026, 0.026, 0.026, 8, 6);
    }
    b.cyl(0, 0.08, 0, 0.022, 0.022, 0.34, 8);
    b.use(mat(null, { rough: 0.5, key: 'vinyl' }), col);
    b.box(0, 0.42, 0, 0.46, 0.08, 0.44, { r: 0.035 });
    b.box(0, 0.62, -0.23, 0.42, 0.34, 0.07, { r: 0.03 });
    b.use(ch(), '#8a8a82');
    b.bar(0, 0.44, -0.2, 0, 0.75, -0.26, 0.014, 6);
    b.solid(0, 0, 0, 0.44, 0.9, 0.44, { nocam: true });
  });
export const crate = (b: Builder, x: number, y: number, z: number, yaw: number, s = 0.45, h = 0.34) => {
  b.push().t(x, y, z).ry(yaw);
  b.use(mat('kraft'), '#ffffff');
  b.box(0, 0, 0, s, h, s * 0.8);
  b.use(pt(), '#c9b48a');
  b.box(0, h + 0.001, 0, s * 1.01, 0.002, 0.06);
  b.pop();
};
export const books = (b: Builder, x: number, y: number, z: number, n: number, seed = 1) => {
  const r = rng(seed);
  let h = y;
  for (let i = 0; i < n; i++) {
    const t = r.r(0.018, 0.045);
    b.push().t(x, h, z).ry(r.r(-0.35, 0.35));
    b.use(pt(), r.pick(['#7a2f2a', '#2f4a5a', '#c9a24a', '#3f5a40', '#6a3f5a', '#c8602f']));
    b.box(0, 0, 0, r.r(0.13, 0.17), t, r.r(0.19, 0.24));
    b.pop();
    h += t;
  }
};
export const paper = (b: Builder, x: number, y: number, z: number, yaw: number, W = 0.21, D = 0.28, col = '#efe8d4') => {
  b.push().t(x, y, z).ry(yaw);
  b.use(pt(), col);
  b.box(0, 0, 0, W, 0.002, D);
  b.use(blk(), '#5a564c');
  for (let i = 0; i < 7; i++) b.box(-W * 0.04, 0.0021, -D * 0.36 + i * D * 0.11, W * (0.6 + 0.2 * Math.sin(i * 3)), 0.0004, 0.004);
  b.pop();
};
export const pipe = (w: World, pts: number[][], r: number, col = '#5a6a5c', fl = 1.6) => {
  const b = w.b;
  b.use(mat('metal', { rough: 0.8 }), col);
  b.tube(pts, r, 10, false);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
      n = Math.floor(L / fl);
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1),
        e = 0.03 / L;
      b.tube(
        [
          [lerp(a[0], c[0], t - e), lerp(a[1], c[1], t - e), lerp(a[2], c[2], t - e)],
          [lerp(a[0], c[0], t + e), lerp(a[1], c[1], t + e), lerp(a[2], c[2], t + e)],
        ],
        r * 1.28,
        10,
      );
    }
  }
};
export const railing = (w: World, pts: number[][], y: number, col = '#c9a03a', H = 1.02) => {
  const b = w.b;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [cx, cz] = pts[i + 1],
      L = Math.hypot(cx - ax, cz - az),
      n = Math.max(1, Math.round(L / 1.3));
    b.use(mat('metal', { rough: 0.7 }), col);
    for (const q of [0.5, H]) b.bar(ax, y + q, az, cx, y + q, cz, 0.022, 7);
    for (let k = 0; k <= n; k++) b.bar(lerp(ax, cx, k / n), y, lerp(az, cz, k / n), lerp(ax, cx, k / n), y + H, lerp(az, cz, k / n), 0.02, 7);
    w.phys.box((ax + cx) / 2, (az + cz) / 2, L, 0.1, y - 0.2, y + H, Math.atan2(-(cz - az), cx - ax), { nocam: true });
  }
};
export const rack = (w: World, p: P, H = 2, o: { seed?: number; W?: number; col?: string } = {}) => {
  const b = w.b,
    r = rng(o.seed ?? p[0] * 17 + p[2] * 5 + 1),
    W = o.W ?? 0.56;
  b.push().t(p[0], p[1], p[2]).ry(p[3]);
  b.use(mat('metal', { rough: 0.8 }), o.col || '#4a5450');
  b.box(0, 0, 0, W, H, 0.5, { r: 0.01 });
  let y = 0.1;
  while (y < H - 0.12) {
    const h = Math.min(H - 0.06 - y, r.r(0.12, 0.34));
    b.use(mat('metal', { rough: 0.7 }), r.pick(['#2c3230', '#5a625c', '#3c4440', '#6a6a58']));
    b.box(0, y, 0.245, W - 0.05, h - 0.012, 0.022, { r: 0.004 });
    const k = r();
    if (k < 0.35) {
      const n = r.i(2, 5);
      for (let i = 0; i < n; i++) {
        b.use(blk(), '#14130f');
        b.push()
          .t(-W / 2 + 0.08 + (i * (W - 0.16)) / Math.max(1, n - 1), y + h * 0.5, 0.257)
          .rx(PI / 2);
        b.cyl(0, 0, 0, 0.02, 0.018, 0.022, 10);
        b.pop();
      }
    } else if (k < 0.6) {
      b.use(lit('#ffb860', 0.9));
      b.box(-W * 0.12, y + h * 0.28, 0.257, W * 0.4, h * 0.42, 0.003);
      b.use(blk(), '#2a1808');
      b.push()
        .t(-W * 0.12, y + h * 0.3, 0.2595)
        .rz(r.r(-0.8, 0.8));
      b.box(0, 0, 0, 0.004, h * 0.36, 0.002);
      b.pop();
    } else
      for (let i = 0; i < 7; i++) {
        b.use(lit(r.pick(['#ff4a2a', '#5aff8a', '#ffb03a']), r() < 0.5 ? 2.4 : 0.15));
        b.box(-W / 2 + 0.07 + i * ((W - 0.14) / 6), y + h * 0.5, 0.257, 0.012, 0.012, 0.004);
      }
    y += h;
  }
  b.solid(0, 0, 0, W, H, 0.5, { nocam: false });
  b.pop();
};

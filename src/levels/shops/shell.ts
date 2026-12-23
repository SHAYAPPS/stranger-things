// The part every shop you can walk into has in common: street front with real glass, a door with a bell on it, four walls, a floor, a ceiling,
// its own zone (camera, air, footsteps) and an inside that is only drawn when somebody is near enough to see it.
// Inside the callback you are standing on the doorstep looking out: +Z is the street, -Z is the back of the shop, X = 0 the middle of the front,
// Y = 0 the shop floor. The same for both sides of Main Street, so a shop can move to another lot without a change.
import * as THREE from 'three';
import type { World, LightDef, Room, Zone } from '../../core/world';
import type { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { Door } from '../../kit/int';
import * as X from '../../kit/ext';
import { paint } from '../../kit/signs';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { C, PI, rng, V } from '../../core/util';
export type When = 'day' | 'dusk' | 'night' | 'fest' | 'late' | 'final';
/** signs and shop windows are lit from dusk on, unless the whole town has gone out */
export const lit = (v: When) => v !== 'day' && v !== 'final';
export interface Lot {
  /** middle of the front, along Main Street */
  x: number;
  /** 1 = the north side (front at z -20.2, looking at the lake), -1 = the south side (front at z -3.8, looking at the hill) */
  side: 1 | -1;
}
export const FRONT = { 1: -20.2, [-1]: -3.8 } as Record<1 | -1, number>;
export interface ShellO extends X.ShopO {
  /** a short name; marks, zone, lights and interactions are called after it */
  id: string;
  /** inside height, 3.2 unless set */
  h?: number;
  /** middle of the doorway */
  door?: number;
  /** open for business? A shut shop's door is locked */
  open?: any;
  /** is it dark in the street? Then the sign, the neon and the rooms upstairs are lit too */
  dark?: boolean;
  amb?: string;
  surf?: string;
  exposure?: number;
  /** finishes */
  floor?: THREE.Material;
  floorCol?: string;
  wallIn?: THREE.Material;
  wallCol?: string;
  ceil?: THREE.Material;
  ceilCol?: string;
  /** height of the panel under the window */
  sill?: number;
  /** what you see through the window from far away, before the real inside is drawn */
  card?: string;
  /** how far away the inside starts being drawn */
  see?: number;
}
export interface Shop {
  id: string;
  W: number;
  D: number;
  H: number;
  open: boolean;
  lit: boolean;
  door: Door;
  zone: Zone;
  room: Room;
  /** a spot inside, in world coordinates */
  at(x: number, y: number, z: number): THREE.Vector3;
  /** which way something faces in the world if it faces `yaw` inside (0 = towards the street) */
  yaw(yaw: number): number;
  /** a named place to stand: "<id>.<name>" */
  mark(n: string, x: number, z: number, yaw?: number): void;
  /** lights that belong to the shop; they all share the tag `<id>` */
  light(x: number, y: number, z: number, c: string, i: number, r: number, o?: Partial<LightDef>): LightDef;
  /** everything else a scene may want to get hold of */
  obj: Record<string, any>;
  /** sold, broken, on fire: call to lock or unlock */
  lock(on: boolean): void;
}
const card = (name: string, tint: string, lit: boolean) =>
  paint('card' + name + lit, 256, 128, (g, a, h) => {
    const r = rng(name.length * 31 + 7),
      q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, tint);
    q.addColorStop(1, '#2a1c12');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
    for (let s = 0; s < 3; s++)
      for (let x = 4; x < a - 8;) {
        const bw = r.r(6, 18),
          bh = r.r(10, 26);
        g.fillStyle = r.pick(['#a83a2c', '#2f5a5a', '#d9a03a', '#e8dcc0', '#4a5a34', '#6a3a4a']);
        g.globalAlpha = 0.6;
        g.fillRect(x, 36 + s * 32 - bh, bw, bh);
        x += bw + r.r(2, 9);
      }
    g.globalAlpha = 1;
  });
/** build one. `inside` gets a builder standing in the shop; everything it makes is switched off when nobody is near */
export function shell(w: World, l: Lot, o: ShellO, inside: (b: Builder, c: Shop) => void): Shop {
  const W = o.w ?? 9,
    D = o.d ?? (l.side > 0 ? 11 : 9),
    H = o.h ?? 3.2,
    T = 0.22,
    z = FRONT[l.side],
    yaw = l.side > 0 ? 0 : PI,
    open = o.open !== false,
    lit = !!o.lit,
    dx = o.door ?? W / 2 - 1.5,
    dw = 1.0,
    dh = 2.15,
    sill = o.sill ?? 0.55,
    out = w.b;
  /* sign, awning, upper floor and neon come from the ordinary shopfront */
  const front = X.shop(w, l.x, z, yaw, { ...o, w: W, open: true, lit: !!o.dark });
  const y = front.y,
    brick = mat(o.wall || 'brick'),
    bc = o.brick || '#ffffff',
    paintM = mat(null, { rough: 0.62, key: 'wpaint' }),
    bg = o.bg || '#1f3b38',
    top = 3.7 + ((o.fl ?? 2) - 1) * 3.2 + 0.7;
  out.push().t(l.x, y, z).ry(yaw);
  /* walls: brick outside. The parts above the ceiling are one solid block */
  out.use(brick, bc);
  for (const s of [1, -1]) {
    out.box(s * (W / 2 - T / 2), -0.3, -D / 2, T, 3.6, D);
    out.solid(s * (W / 2 - T / 2), -1, -D / 2, T, 6, D);
  }
  out.box(0, -0.3, -D + T / 2, W, 3.6, T);
  out.solid(0, -1, -D + T / 2, W, 6, T);
  out.box(0, 3.3, -D / 2 - 0.7, W, top - 3.3, D - 1.4);
  out.solid(0, H, -D / 2, W, top - H, D);
  /* the front: a panel, two panes and the doorway */
  const panes: [number, number][] = [];
  const L = -W / 2 + 0.44,
    R = W / 2 - 0.44,
    a = dx - dw / 2 - 0.1,
    c = dx + dw / 2 + 0.1;
  if (a - L > 0.5) panes.push([L, a]);
  if (R - c > 0.5) panes.push([c, R]);
  out.use(paintM, bg);
  /* too narrow for a pane: a panel, so that nobody looks through a slot beside the door */
  for (const [p, q] of [
    [L, a],
    [c, R],
  ])
    if (q - p > 0.01 && q - p <= 0.5) out.box((p + q) / 2, -0.2, 0, q - p + 0.02, 2.92, 0.14);
  for (const [p, q] of panes) {
    const m = (p + q) / 2,
      pw = q - p;
    out.box(m, -0.2, 0, pw, sill + 0.2, 0.14);
    out.box(m, 2.68, 0, pw, 0.08, 0.12);
    const n = Math.max(1, Math.round(pw / 1.9));
    for (let i = 0; i <= n; i++) out.box(p + (pw * i) / n, sill, 0, 0.07, 2.72 - sill, 0.12);
    out.solid(m, -1, 0, pw, 3.8, 0.14, { nocam: true });
  }
  for (const s of [1, -1]) out.box(dx + s * (dw / 2 + 0.05), -0.02, 0, 0.1, dh + 0.06, 0.18);
  out.box(dx, dh, 0, dw + 0.2, 2.72 - dh, 0.14);
  out.solid(dx, dh, 0, dw + 0.2, 2, 0.14, { nocam: true });
  const cs = out.cast;
  out.cast = false;
  out.use(mat(null, { rough: 0.05, metal: 0.1, transparent: true, opacity: lit ? 0.1 : 0.2, env: 2.4, key: 'shellglass' + lit }), '#c4d4d4');
  for (const [p, q] of panes) out.pic((p + q) / 2, (sill + 2.7) / 2, 0.01, q - p, 2.7 - sill);
  out.cast = cs;
  /* the floor is always there, so nobody falls through a shop that is not being drawn */
  out.solid(0, -1, -D / 2, W, 1.012, D);
  const wall = o.wallIn || mat('plaster'),
    wc = o.wallCol || '#e8dcc4',
    p0 = out.world(0, 0, 0);
  /* in the last night the lamps in here wait for the one in the window */
  const sleeping: LightDef[] = [];
  const S: Shop = {
    id: o.id,
    W,
    D,
    H,
    open,
    lit,
    obj: {},
    at: (x, yy, zz) => V(p0.x + l.side * x, p0.y + yy, p0.z + l.side * zz),
    yaw: (k) => k + yaw,
    mark: (n, x, zz, k = 0) => {
      const p = S.at(x, 0.012, zz);
      w.mark(o.id + '.' + n, p.x, p.z, k + yaw, p.y);
    },
    light: (x, yy, zz, col, i, r, q = {}) => {
      const g = w.light(0, 0, 0, col, i, r, { tag: o.id, ...q });
      g.p.copy(S.at(x, yy, zz));
      g.on = q.on ?? lit;
      if (w.obj.asleep && q.on === undefined) sleeping.push(g);
      return g;
    },
    lock: (on) => {
      S.open = !on;
      if (on) S.door.close();
    },
  } as Shop;
  w.obj[o.id] = S;
  S.room = w.room(0, -D / 2, o.see ?? 24, (b) => {
    /* finishes: inner walls sit just inside the brick */
    b.use(o.floor || mat('tile'), o.floorCol || '#d8c8a8');
    b.quad([-W / 2 + T, 0.012, 0.05], [W / 2 - T, 0.012, 0.05], [W / 2 - T, 0.012, -D + T], [-W / 2 + T, 0.012, -D + T]);
    b.use(o.ceil || mat('ceiling'), o.ceilCol || '#e8e2d2');
    b.quad([-W / 2 + T, H, -D + T], [W / 2 - T, H, -D + T], [W / 2 - T, H, 0], [-W / 2 + T, H, 0]);
    b.use(wall, wc);
    for (const s of [1, -1]) b.box(s * (W / 2 - T - 0.015), 0, -D / 2, 0.03, H, D - 2 * T);
    b.box(0, 0, -D + T + 0.015, W - 2 * T, H, 0.03);
    b.box(0, 2.72, -0.1, W - 2 * T, H - 2.72, 0.05);
    for (const [p, q] of panes) b.box((p + q) / 2, 0, -0.1, q - p, sill, 0.03);
    b.push();
    /* whatever the shop is: its own function fills it in */
    const keep = w.b;
    w.b = b;
    try {
      inside(b, S);
    } finally {
      w.b = keep;
    }
    b.pop();
  });
  /* a painted view for when the inside is switched off */
  const alt = new THREE.Group(),
    cm = card(o.id, o.card || '#e8bd7c', lit);
  const dark = mat(null, { map: cm, rough: 0.9, color: '#55504a', vc: false, key: 'card' + o.id }),
    back = lit ? glow('#ffffff', 0.9, { map: cm }) : dark;
  for (const [p, q] of panes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(q - p, 2.7 - sill), back);
    m.position.copy(S.at((p + q) / 2, (sill + 2.7) / 2, -0.35));
    m.rotation.y = yaw;
    alt.add(m);
  }
  w.scene.add(alt);
  S.room.alt = alt;
  alt.visible = false;
  if (w.obj.asleep) {
    const bright = glow('#ffffff', 0.9, { map: card(o.id, o.card || '#e8bd7c', true) });
    let was = false;
    w.ups.push(() => {
      const on = front.light.on;
      if (on === was) return;
      was = on;
      for (const l of sleeping) l.on = on;
      for (const m of alt.children as THREE.Mesh[]) m.material = on ? bright : dark;
    });
  }
  out.pop();
  /* the door: it opens for whoever walks up to it, and rings */
  const dp = S.at(dx, 0, 0);
  const d = (S.door = new Door(w, dp.x, dp.y, dp.z, yaw, { w: dw, h: dh, col: o.bg || '#2f4a48', glass: true }));
  const sg = shopSign(open);
  sg.position.copy(S.at(dx, 1.5, 0.032));
  sg.rotation.y = yaw;
  w.scene.add(sg);
  let ajar = false,
    hush = 0;
  w.ups.push((dt) => {
    hush -= dt;
    const near = (q: THREE.Vector3, r: number) => Math.hypot(q.x - dp.x, q.z - dp.z) < r && Math.abs(q.y - dp.y) < 1.4;
    let want = false;
    if (S.open) {
      const r = ajar ? 2 : 1.25;
      if (E.player.mode !== 'none' && near(E.player.pos, r)) want = true;
      for (const q of w.actors) if (q.pos && q.speed > 0.2 && near(q.pos, r)) want = true;
    }
    if (want !== ajar) {
      ajar = want;
      if (want) {
        /* it opens away from whoever is coming */
        const q = E.player.pos;
        d.dir = (q.z - dp.z) * l.side > 0 ? 1 : -1;
        d.open(1.45);
        if (hush < 0) A.sfx('shopbell', { p: S.at(dx, 2.3, -0.1), v: 0.5 });
        hush = 1.2;
      } else d.close();
    }
    sg.visible = !ajar;
  });
  S.mark('door', dx, 1.3, PI);
  S.mark('in', dx, -1.5, PI);
  S.zone = w.zone(
    o.id,
    [
      Math.min(S.at(-W / 2, 0, 0).x, S.at(W / 2, 0, 0).x),
      Math.min(S.at(0, 0, 0.05).z, S.at(0, 0, -D).z),
      Math.max(S.at(-W / 2, 0, 0).x, S.at(W / 2, 0, 0).x),
      Math.max(S.at(0, 0, 0.05).z, S.at(0, 0, -D).z),
    ],
    { interior: true, amb: o.amb, surf: o.surf || 'tile', exposure: o.exposure ?? 1 },
  );
  return S;
}
const signs = new Map<boolean, THREE.Material>();
function shopSign(open: boolean) {
  let m = signs.get(open);
  if (!m) {
    const t = paint('shopsign' + open, 160, 96, (g, a, h) => {
      g.fillStyle = open ? '#f2e6c8' : '#2a2217';
      g.beginPath();
      g.roundRect(2, 2, a - 4, h - 4, 10);
      g.fill();
      g.fillStyle = open ? '#8c2f24' : '#e8dcc0';
      g.font = '800 44px Overpass';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(open ? 'Open' : 'Closed', a / 2, h / 2 + 4);
    });
    signs.set(open, (m = mat(null, { map: t, rough: 0.8, vc: false, key: 'shopsign' + open })));
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), m);
}
/** a shut front with nothing behind it, for the lots nobody can go into */
export const plain = (w: World, l: Lot, o: X.ShopO) => X.shop(w, l.x, FRONT[l.side], l.side > 0 ? 0 : PI, { seed: Math.abs(l.x) + 3, ...o });
void C;

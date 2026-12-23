// Besides the sun there is one light in the game that can throw shadows (`E.pool.key`), and in this house three want it: the headlight that the dominoes go
// round, the fire in the stove, and somebody with a flashlight under the floor. This decides whose turn it is, and carries the flashlight.
import * as THREE from 'three';
import { E } from '../../core/engine';
import { clamp, damp, V } from '../../core/util';
import type { LightDef, World } from '../../core/world';
import type { Actor } from '../../actors/actor';
import { cone, halo } from '../../gfx/fx';
import { F, LAMP, LoftV, ROUND, Z } from './plan';
import { SUN } from './shell';
import type { Shaft } from './shaft';
interface Src {
  p: THREE.Vector3;
  t: THREE.Vector3;
  c: string;
  i: number;
  ang: number;
  r: number;
}
export class Below {
  /** who it is, or null */
  who: Actor | null = null;
  /** a point he points it at. null: it wanders by itself, along the shelves, under things, over the ceiling */
  aim: THREE.Vector3 | null = null;
  /** 0 to 1: how much of it is on the ceiling just now. Near 1 there are stripes of light between the boards upstairs */
  up = 0;
  p = V();
  d = V(0, 0, 1);
  private t = 0;
  private c = cone('#fff0d0', 1.05, 5, 0.42, 0.04);
  private h = halo('#fff2d8', 0.55, 0.95);
  constructor(w: World) {
    this.c.visible = this.h.visible = false;
    w.scene.add(this.c, this.h);
  }
  follow(a: Actor | null) {
    this.who = a;
    this.c.visible = this.h.visible = !!a;
    return this;
  }
  step(dt: number) {
    const a = this.who!;
    this.t += dt;
    const t = this.t,
      y = a.yaw,
      f = V(Math.sin(y), 0, Math.cos(y)),
      hand = V(a.pos.x + f.x * 0.42 - f.z * 0.2, a.pos.y + 1.16, a.pos.z + f.z * 0.42 + f.x * 0.2),
      want = V();
    if (this.aim) want.copy(this.aim).sub(hand).normalize();
    else {
      /* level, then under the bench, then once over the ceiling, about every seven seconds */
      const k = Math.sin(t * 0.9),
        pitch = k > 0.35 ? 0.15 + (k - 0.35) * 1.65 : 0.15 + (k - 0.35) * 0.42,
        q = y + 0.55 * Math.sin(t * 0.61) + 0.2 * Math.sin(t * 1.7);
      want.set(Math.sin(q) * Math.cos(pitch), Math.sin(pitch), Math.cos(q) * Math.cos(pitch));
    }
    this.p.copy(hand);
    this.d.lerp(want, 1 - Math.exp(-5 * dt)).normalize();
    this.up = clamp((this.d.y - 0.35) / 0.35);
    this.c.position.copy(hand);
    this.c.quaternion.setFromUnitVectors(V(0, -1, 0), this.d);
    this.h.position.copy(hand).addScaledVector(this.d, 0.05);
  }
}
/** the daylight, all of it: the patch on the floor, the light in the air, and what the walls get. On Monday it only lasts nine minutes */
export interface Day {
  /** 1: as it is when the level opens. 0: gone */
  k: number;
  /** let it go to k in so many seconds */
  set(k: number, dur?: number): void;
}
function daylight(w: World, beam: Shaft | null): Day {
  const ls = w.lights.filter((l) => l.tag === 'daylight'),
    i0 = ls.map((l) => l.i),
    e = w.env;
  let to = 1,
    v = 0;
  const d: Day = {
    k: 1,
    set(k, dur = 0) {
      to = k;
      v = dur > 0 ? Math.abs(k - d.k) / dur : 1e9;
    },
  };
  w.ups.push((dt) => {
    if (d.k === to) return;
    d.k = d.k < to ? Math.min(to, d.k + v * dt) : Math.max(to, d.k - v * dt);
    ls.forEach((l, i) => (l.i = i0[i] * d.k));
    if (beam) beam.k = d.k;
    if (e.sun) {
      E.pool.sun.intensity = e.sun.i * d.k;
      E.pool.sun.shadow.autoUpdate = d.k > 0.004;
    }
    E.pool.hemi.intensity = e.hemi.i * (0.7 + 0.3 * d.k);
  });
  return d;
}
export function light(w: World, v: LoftV, o: { head: LightDef; stove: THREE.Vector3 | null; beam: Shaft | null }): { below: Below; day: Day } {
  const below = new Below(w),
    head: Src = { p: V(LAMP.x, F + 0.44, LAMP.z), t: V(LAMP.x, F, LAMP.z), c: '#ffbf78', i: 5.5, ang: 1.32, r: 5 },
    fire: Src | null = o.stove && {
      p: V(o.stove.x + 0.05, 0.62, o.stove.z + 0.62),
      t: V(o.stove.x + 0.9, 0.1, o.stove.z + 5),
      c: '#ff9448',
      i: 26,
      ang: 1.15,
      r: 9,
    },
    torch: Src = { p: below.p, t: V(), c: '#fff0d4', i: 95, ang: 0.36, r: 11 };
  w.key = { ...head, c: head.c, i: 0 } as any;
  let cur: Src | null = null,
    k = 0,
    t = 0;
  w.ups.push((dt) => {
    t += dt;
    if (below.who) below.step(dt);
    const want = below.who ? torch : E.cam.position.y < F - 0.15 ? fire : o.head.on ? head : null,
      key = E.pool.key;
    if (cur !== want) {
      k = damp(k, 0, 18, dt);
      if (k < 0.04 || !cur) {
        cur = want;
        k = 0;
      }
    } else k = damp(k, 1, 9, dt);
    /* a lamp that is off throws no shadows, so they are not drawn either */
    key.shadow.autoUpdate = !!cur && k > 0.004;
    if (!cur) {
      key.intensity = 0;
      return;
    }
    if (cur === torch) torch.t.copy(below.p).add(below.d);
    key.position.copy(cur.p);
    key.target.position.copy(cur.t);
    key.color.set(cur.c);
    key.angle = cur.ang;
    key.distance = cur.r;
    key.intensity = cur.i * k * (cur === fire ? 0.8 + 0.13 * Math.sin(t * 9.1) + 0.09 * Math.sin(t * 21.3) : 1);
  });
  // ---------- daylight does not stop where it lands: a warm place on the boards, a cool one at each opening
  const d = V(...(SUN[v] as [number, number, number])).normalize(),
    land = V(ROUND.x, F + ROUND.y, Z).addScaledVector(d, -Math.min(ROUND.y / d.y, 8));
  if (v === 'mon' || v === 'sat') {
    w.light(land.x, F + 0.42, land.z, v === 'mon' ? '#ffae62' : '#ffcf94', v === 'mon' ? 9 : 8, 6, { tag: 'daylight', pri: 1.3 });
    w.light(ROUND.x, F + 1.35, Z - 1.25, v === 'mon' ? '#ffe0b4' : '#fff0dc', 4, 5.5, { tag: 'daylight', pri: 1.1 });
    w.light(0.6, F + 1.15, -Z + 0.8, '#c4dcf4', 6, 5, { tag: 'daylight', pri: 1 });
  } else if (v === 'tue') {
    /* no sun to land anywhere: a grey that comes in, gets as far as the bridge, and gives up */
    w.light(ROUND.x, F + 0.95, Z - 1.75, '#c4dcee', 10, 7.5, { tag: 'daylight', pri: 1.2 });
    w.light(0.6, F + 1.0, -Z + 0.7, '#b4cee4', 3.6, 4.6, { tag: 'daylight', pri: 0.9 });
  } else if (v === 'night') {
    w.light(land.x, F + 0.7, land.z, '#86a6e4', 7, 8, { tag: 'daylight', pri: 1 });
    /* the street lamps are lower than the window, so what they send up lands under the roof */
    w.light(ROUND.x, F + 2.35, Z - 1.5, '#ffb566', 4.2, 6.5, { tag: 'daylight', pri: 1.05 });
    w.light(-2.2, F + 1.7, -0.6, '#8ea4d4', 3.2, 6.5, { tag: 'daylight', pri: 0.7 });
  }
  /**
   * Lights without shadows shine through floors. So each floor has its own: whoever is upstairs only gets as much of the garage as comes up through
   * the hatch, and nothing of the loft falls into the garage
   */
  const low = w.lights.filter((l) => l.p.y < F - 0.1 && l.p.y > -1 && l.p.z < Z),
    high = w.lights.filter((l) => l.p.y >= F - 0.1 && Math.abs(l.p.z) < Z + 0.1);
  let floor = -1;
  w.ups.push(() => {
    const f = E.cam.position.y < F - 0.12 ? 0 : 1;
    if (f === floor) return;
    floor = f;
    for (const l of low) l.noPool = !!f;
    for (const l of high) l.noPool = !f;
  });
  return { below, day: daylight(w, o.beam) };
}

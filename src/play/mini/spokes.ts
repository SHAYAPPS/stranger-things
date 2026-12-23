// The card in the spokes: held to the frame by a clothespin it stands in the way of eighteen spokes, one after the other, and the bicycle has an engine.
//
//     const c = spokeCard(s.w, bike, flag('card') ?? 25, { on: false });   // nothing there yet
//     await c.clip();                                                      // one key: the pin goes on, with a snap
//     await c.flap();                                                      // a hand turns the wheel until one spoke lets go of it: one single flap
//
// It follows the back wheel of the bicycle by itself, whoever turns that: slowly it ticks, fast it goes trrrr. While the player rides, the bicycle
// makes the noise (`wheels` in src/play/bike.ts) and the card keeps quiet.
import * as THREE from 'three';
import { A } from '../../core/audio';
import { E } from '../../core/engine';
import { damp, smooth, PI, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import type { Bike } from '../../actors/bike';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { cardModel } from './cards';
const SPOKES = 18,
  H = 0.088;
export interface SpokeCard {
  /** card and pin, in the space of the bicycle */
  obj: THREE.Group;
  /** it is on */
  on: boolean;
  /** spokes a second, now: 0 = the wheel stands still, 12 is walking pace, 45 a hurry */
  rate: number;
  /** where it is in the world: for a prompt, or for somebody to look at */
  readonly p: THREE.Vector3;
  /** a camera on the side where the card is, `d` metres away */
  view(d?: number): { from: THREE.Vector3; look: THREE.Vector3; fov: number };
  /** it goes on: the card comes from the side, the clothespin snaps. 0.7 s */
  clip(): Promise<void>;
  /** somebody turns the wheel a hand's breadth: it creaks, the card bends, and one spoke lets go of it. 1.7 s */
  flap(): Promise<void>;
  remove(): void;
}
export interface SpokeO {
  /** 0 to 1: how long it has been in the lake. Then it is limp and says "flap" lower */
  wet?: number;
  /** which side of the bicycle: 1 is the side that is up when it lies there with `lay()` */
  side?: 1 | -1;
  /** false: it is not there until `clip()` */
  on?: boolean;
  /** how loud, 0 to 1 */
  v?: number;
}
/** a clothespin with its jaws at 0, 0, 0, hanging down */
export function clothespin(b: Builder, wet = false) {
  b.use(mat('wood'), wet ? '#8f7f63' : '#d9b981');
  for (const s of [1, -1]) {
    b.push().t(s * 0.0072, -0.033, 0);
    b.rz(s * 0.1);
    b.box(0, 0, 0, 0.0052, 0.074, 0.0095, { r: 0.0012 });
    b.pop();
  }
  b.use(mat(null, { rough: 0.35, metal: 0.85 }), wet ? '#8a5a34' : '#c9ccc6');
  const ring: number[][] = [];
  for (let i = 0; i <= 22; i++) ring.push([Math.cos((i / 11) * PI) * 0.0052, -0.026 + Math.sin((i / 11) * PI) * 0.0052, (i / 22 - 0.5) * 0.0085]);
  b.tube(ring, 0.0009, 5);
  // prettier-ignore
  for (const s of [1, -1]) b.tube([[s * 0.0052, -0.026, s * 0.0043], [s * 0.0112, -0.014, s * 0.0052], [s * 0.0112, -0.012, -s * 0.0052]], 0.0009, 5);
}
/**
 * Every wheel comes with a plain card between two spokes, which would be one too many here. It is part of one mesh with the tire, so its corners go into
 * the hub, where nobody sees them: nothing else in a wheel has a corner halfway between the hub and the rim.
 */
function plain(bike: Bike, on: boolean) {
  for (const w of [bike.wr, bike.wf])
    w.traverse((m) => {
      const p = (m as THREE.Mesh).geometry?.attributes.position as THREE.BufferAttribute | undefined;
      if (!p) return;
      const u = m.userData as { card?: [number, number, number, number][] };
      if (on) for (const [i, x, y, z] of u.card || []) p.setXYZ(i, x, y, z);
      else if (!u.card) {
        u.card = [];
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i);
          if (Math.abs(x) < 0.01 && Math.abs(y - 0.115) < 0.055 && Math.abs(z - 0.03) < 0.04) (u.card.push([i, x, y, z]), p.setXYZ(i, 0, 0, 0));
        }
      } else return;
      if (on) delete u.card;
      p.needsUpdate = true;
    });
}
/** a hockey card in the back wheel of a bicycle. `n` is the number on its back */
export function spokeCard(w: World, bike: Bike, n: number, o: SpokeO = {}): SpokeCard {
  const side = o.side ?? 1,
    wet = o.wet ?? 0,
    loud = o.v ?? 1,
    obj = new THREE.Group(),
    hinge = new THREE.Group(),
    card = cardModel(n, { wet, bend: wet ? 0.3 : 0.05 }),
    REST = V(side * 0.044, 0.272, -0.28),
    LEAN = 0.5;
  plain(bike, false);
  card.rotation.y = (side * PI) / 2;
  hinge.add(card);
  obj.add(hinge);
  const pin = new Builder();
  clothespin(pin, wet > 0);
  const peg = pin.build(obj);
  peg.rotation.z = side * 0.42;
  bike.g.add(obj);
  const leaves = (card.children as THREE.Mesh[]).map((m) => {
      const p = m.geometry.attributes.position as THREE.BufferAttribute;
      return { m, p, z: Float32Array.from({ length: p.count }, (_, i) => p.getZ(i)) };
    }),
    /** bend it: `k` 1 = as far as a spoke takes it */
    flex = (k: number) => {
      for (const { m, p, z } of leaves) {
        for (let i = 0; i < p.count; i++) p.setZ(i, z[i] + k * 0.034 * (p.getY(i) / H) ** 2);
        p.needsUpdate = true;
        m.geometry.computeVertexNormals();
      }
      /* what is bent is shorter */
      hinge.rotation.z = side * (LEAN - 0.1 * k - wet * 0.12);
    };
  let ang = bike.wr.rotation.x,
    /* a tenth of the way from one spoke to the next: nothing touches it yet */
    off = 0.1 - (ang * SPOKES) / TAU,
    bend = 0,
    shown = 9,
    since = 9,
    coming = 0,
    turn = -1,
    out: any = null,
    outT = 0,
    done: (() => void) | null = null;
  const at = V(),
    tick = (when: number, r: number, v: number) => {
      if (!out || !A.c) return;
      const t = A.c.currentTime + 0.004 + when,
        p = wet ? 0.6 : 1;
      A.nz(out, t, wet ? 0.05 : 0.016, 0.85 * v, { f: (2300 + r * 14) * p, q: wet ? 0.7 : 1.2 });
      A.osc(out, t, (430 + r * 3) * p, wet ? 0.1 : 0.05, 0.34 * v, { w: 'triangle', to: 190 * p });
    },
    channel = () => {
      if (!A.c || A.c.state !== 'running' || E.ff > 1 || !loud) return void (out = null);
      out = A.node({ p: c.p.clone(), v: 0.5 * loud, rev: 0.08, ref: 2.2 }) as any;
      outT = 0.25;
    },
    end = () => {
      const f = done;
      done = null;
      f?.();
    },
    step = (dt: number) => {
      if (!c.on || dt <= 0) return;
      since += dt;
      outT -= dt;
      if (coming > 0) {
        /* out of a hand, from the side */
        const was = coming;
        coming = Math.max(0, coming - dt);
        const k = smooth(0.7, 0.24, coming);
        obj.position.set(REST.x + side * 0.16 * (1 - k), REST.y + 0.05 * (1 - k), REST.z - 0.03 * (1 - k));
        obj.rotation.set(0, side * 0.5 * (1 - k), -side * 0.3 * (1 - k));
        if (was > 0.22 && coming <= 0.22) {
          channel();
          tick(0, 40, 1);
          tick(0.035, 5, 0.5);
          since = 0;
        }
        if (!coming) end();
      }
      if (turn >= 0) {
        const a = smooth(0.15, 1.35, turn);
        turn += dt;
        bike.wr.rotation.x += ((smooth(0.15, 1.35, turn) - a) * 0.92 * TAU) / SPOKES;
        if (turn > 1.7) {
          turn = -1;
          end();
        }
      }
      const a = bike.wr.rotation.x,
        d = a - ang,
        u0 = (ang * SPOKES) / TAU + off,
        u1 = (a * SPOKES) / TAU + off;
      ang = a;
      /* somebody has put the wheel somewhere else: that was not a turn */
      if (Math.abs(d) > 2.5) return;
      c.rate = damp(c.rate, (Math.abs(d) * SPOKES) / TAU / dt, 16, dt);
      const fwd = d >= 0,
        f = fwd ? u1 - Math.floor(u1) : 1 - (u1 - Math.floor(u1)),
        /* a spoke lets go of it at 0.72 of the way */
        n = Math.abs(Math.floor(u1 - 0.72) - Math.floor(u0 - 0.72));
      if (n) {
        since = 0;
        /* the bicycle that the player rides makes its own noise */
        if (loud && E.player?.bike !== bike) {
          if (outT <= 0 || !out) channel();
          const m = Math.min(n, 3);
          for (let i = 0; i < m; i++) tick((i / m) * dt, c.rate, 0.55 + 0.45 * Math.random());
        }
      }
      const fast = c.rate > 15,
        k = fast
          ? 0.42 + 0.26 * Math.sin(ang * 31) + 0.12 * Math.sin(E.t * 71)
          : f < 0.72
            ? smooth(0.16, 0.72, f)
            : -0.42 * Math.exp(-since * 13) * Math.cos(since * 62);
      bend = f >= 0.72 && !fast ? k : damp(bend, k, fast ? 40 : 60, dt);
      if (Math.abs(bend - shown) > 0.004) flex((shown = bend));
    },
    c: SpokeCard = {
      obj,
      on: o.on !== false,
      rate: 0,
      get p() {
        bike.g.updateWorldMatrix(true, true);
        return at.set(0, 0.04, 0).applyMatrix4(obj.matrixWorld);
      },
      view(d = 0.62) {
        bike.g.updateWorldMatrix(true, true);
        const m = bike.g.matrixWorld,
          from = V(side * d, 0.42 + d * 0.16, -0.12 + d * 0.2).applyMatrix4(m),
          look = V(side * 0.02, 0.29, -0.33).applyMatrix4(m);
        return { from, look, fov: 34 };
      },
      clip() {
        end();
        c.on = obj.visible = true;
        coming = 0.7;
        return new Promise((f) => (done = f));
      },
      flap() {
        end();
        /* wherever the wheel stands: the next spoke is just about to touch it */
        off = 0.1 - (ang * SPOKES) / TAU;
        turn = 0;
        A.sfx('creak', { p: c.p.clone(), v: wet ? 0.5 : 0.16, r: 1.3 });
        return new Promise((f) => (done = f));
      },
      remove() {
        end();
        c.on = false;
        obj.removeFromParent();
        plain(bike, true);
        const i = w.ups.indexOf(step);
        if (i >= 0) w.ups.splice(i, 1);
      },
    };
  obj.position.copy(REST);
  obj.visible = c.on;
  flex(0);
  w.ups.push(step);
  return c;
}

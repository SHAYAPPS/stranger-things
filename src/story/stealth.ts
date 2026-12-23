import * as THREE from 'three';
import { E, settings } from '../core/engine';
import { ui } from '../ui/ui';
import { A } from '../core/audio';
import type { Dir } from './director';
import { clamp, damp, wrapA, V, PI } from '../core/util';
import type { Actor } from '../actors/actor';
import { cone, halo } from '../gfx/fx';
/** a person (or a truck's spotlight) with a cone of attention */
export class Watcher {
  m = 0;
  range: number;
  ang: number;
  on = true;
  a: { pos: THREE.Vector3; yaw: number };
  eye: number;
  seen = false;
  asleep = false;
  beam: THREE.Mesh | null = null;
  yawOff = 0;
  off: () => void;
  col: string;
  constructor(
    public s: Dir,
    a: { pos: THREE.Vector3; yaw: number },
    o: { range?: number; ang?: number; eye?: number; light?: boolean; onCaught?: () => void; col?: string } = {},
  ) {
    this.a = a;
    this.range = o.range ?? 9;
    this.ang = o.ang ?? 0.6;
    this.eye = o.eye ?? 1.6;
    this.col = o.col || '#ffe9c0';
    if (o.light) {
      const L = this.range * 0.95;
      this.beam = cone(this.col, Math.tan(this.ang * 0.62) * L, L, 0.16, 0.05);
      s.w.scene.add(this.beam);
    }
    s.w.ups.push((dt) => this.tick(dt, o.onCaught));
    this.off = () => {
      this.on = false;
      this.beam?.removeFromParent();
    };
  }
  private tick(dt: number, cb?: () => void) {
    if (!this.on) return;
    const P = E.player,
      p = this.a.pos,
      y = this.a.yaw + this.yawOff,
      e = V(p.x + Math.sin(y) * 0.3, p.y + this.eye, p.z + Math.cos(y) * 0.3);
    if (this.beam) {
      this.beam.position.copy(e).y -= 0.35;
      this.beam.rotation.set(-PI / 2 + 0.1, 0, 0);
      this.beam.rotation.order = 'YXZ';
      this.beam.rotation.set(-PI / 2 + 0.12, y, 0);
    }
    if (E.cine || P.mode === 'none') return;
    const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z),
      a = Math.abs(wrapA(Math.atan2(P.pos.x - p.x, P.pos.z - p.z) - y)),
      h = P.crouch ? 0.65 : 1.05;
    let v = 0;
    if (
      !P.hidden &&
      Math.abs(P.pos.y - p.y) < 2.5 &&
      d < this.range &&
      (a < this.ang || d < 1.5) &&
      this.s.w.phys.sees(e, V(P.pos.x, P.pos.y + h, P.pos.z))
    )
      v = (1.5 - d / this.range) * (P.crouch ? 0.62 : 1) * (d < 2 ? 3 : 1);
    if (d < 3.4 && P.noise > 0.35 && !P.hidden) v += 0.5;
    this.seen = v > 0;
    this.m = clamp(this.m + (v > 0 ? v * dt * 1.15 : -dt * 0.55));
    if (this.m > 0.04) {
      const q = V(p.x, p.y + 1.5, p.z).project(E.cam);
      ui.threat(this.m, 1, q.z > 1 ? 1 - clamp(q.x * 0.5 + 0.5) : clamp(q.x * 0.5 + 0.5));
    }
    if (this.m >= 1 && !settings.story) {
      this.m = 0;
      cb ? cb() : this.s.fail('seen');
    }
  }
}
/** walk an actor round and round */
export function patrol(s: Dir, a: Actor, pts: THREE.Vector3[], o: { v?: number; wait?: number; look?: boolean } = {}) {
  let i = 0,
    w = 0;
  s.hook((dt) => {
    if (a.path.length || E.cine) return;
    w -= dt;
    if (w > 0) {
      if (o.look !== false) a.faceT = null;
      return;
    }
    w = o.wait ?? 1.6;
    i = (i + 1) % pts.length;
    s.bg(a.walk(pts[i], o.v ?? 1.15));
  });
  s.bg(a.walk(pts[0], o.v ?? 1.15));
  return a;
}
export const beamHalo = () => halo('#ffe9c0', 0.8, 0.8);
void damp;
void A;

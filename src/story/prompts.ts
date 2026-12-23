// What the key is for right now. Of all the things around you one has words, the others are small lights.
// What the story waits for comes before everything else, and nothing is offered through a wall.
import * as THREE from 'three';
import type { Dir } from './director';
import type { Inter } from '../core/world';
import { E, settings } from '../core/engine';
import { A } from '../core/audio';
import { ui } from '../ui/ui';
import { clamp, damp, smooth, wrapA } from '../core/util';
type Kind = 'story' | 'side' | 'hide';
/** from how far off you can see that there is something */
const FAR: Record<Kind, number> = { story: 8, side: 5, hide: 5 };
interface Mark {
  p: THREE.Vector3;
  kind: Kind;
  k: number;
  to: number;
  /** nothing in the way, as far as we know, and when to look again */
  open: boolean;
  t: number;
}
const eye = new THREE.Vector3();
export class Prompts {
  /** for how long the game has been in the player's hands, without a cut, a paper or a panel */
  free = 0;
  /** the key is needed for something else for a while: nothing is offered */
  off = false;
  private seen = new Map<object, Mark>();
  private id = '';
  private filling = false;
  constructor(private s: Dir) {}
  /** is the scene waiting for this one? */
  must(n: Inter) {
    return !!n.must || (!!this.s.want?.id && this.s.want.id === n.id);
  }
  /** a wall counts when there is a way round it. A thing that nobody can walk up to (behind a window, in a hatch) is used from where you stand */
  private open(m: Mark, dt: number) {
    if ((m.t -= dt) > 0) return m.open;
    m.t = 0.2;
    const P = E.player.pos,
      ph = this.s.w.phys;
    eye.set(P.x, P.y + 1.1, P.z);
    if (!ph.wall(eye, m.p)) return (m.open = true);
    m.t = 0.7;
    const r = ph.path(P, m.p, 0.25, 6000);
    if (!r || r.length < 2) return (m.open = true);
    let l = 0;
    for (let i = 1; i < r.length; i++) l += r[i].distanceTo(r[i - 1]);
    const e = r[r.length - 1];
    return (m.open = Math.hypot(e.x - m.p.x, e.z - m.p.z) > 1.3 || l < Math.hypot(m.p.x - P.x, m.p.z - P.z) + 2.2);
  }
  private mark(o: object, kind: Kind, p: THREE.Vector3) {
    let m = this.seen.get(o);
    if (!m) this.seen.set(o, (m = { p: new THREE.Vector3(), kind, k: 0, to: 0, open: true, t: 0 }));
    m.kind = kind;
    m.p.copy(p);
    return m;
  }
  /** turn to a thing before you put your hand on it */
  private face(p: THREE.Vector3) {
    const P = E.player,
      dx = p.x - P.pos.x,
      dz = p.z - P.pos.z;
    if (P.a && !P.bike && Math.hypot(dx, dz) > 0.35) P.twist(clamp(wrapA(Math.atan2(dx, dz) - P.yaw), -1.2, 1.2) * 0.7);
  }
  step(dt: number) {
    const s = this.s,
      P = E.player,
      i = E.input,
      w = s.w,
      /* somebody who sits on a bench is offered nothing. That is what the bench is for */
      on = !this.off && !E.cine && !s.modal && P.mode !== 'none' && !ui.docOpen && !ui.holding && !P.rest;
    if (!on) {
      this.free = s.hold = 0;
      s.near = null;
      i.holds = false;
      if (this.seen.size) {
        this.seen.clear();
        ui.dots([]);
      }
      /* the words of a cut and of a paper are not ours to touch */
      ui.prompt(null);
      return;
    }
    /* somebody who has hurried the last line along does not mean the door they find themselves in front of */
    if ((this.free += dt) < 0.3) i.hit.delete('use');
    for (const m of this.seen.values()) m.to = 0;
    const fx = Math.sin(P.cy),
      fz = Math.cos(P.cy),
      fast = (P.bike && Math.abs(P.bike.v) > 1.5) || (P.truck && Math.abs(P.truck.v) > 1.5);
    const near: { n: Inter; m: Mark; must: boolean; q: number; off: number }[] = [];
    let best: Inter | null = null,
      bm: Mark | null = null,
      hide: (typeof w.hides)[0] | null = null;
    if (!P.hidden) {
      for (const n of w.inter) {
        if (!n.on || (n.hands && s.full)) continue;
        const p = n.obj ? n.obj.getWorldPosition(eye) : n.p,
          dx = p.x - P.pos.x,
          dz = p.z - P.pos.z,
          d = Math.hypot(dx, dz),
          must = this.must(n),
          kind = must ? 'story' : 'side',
          up = Math.abs(p.y - P.pos.y - 0.9);
        if (d > Math.max(n.r, FAR[kind]) || up > (d > n.r ? 2.6 : 1.9) || (fast && !must)) continue;
        const m = this.mark(n, kind, p);
        if (!this.open(m, dt)) continue;
        m.to = (must || (!n.quiet && !s.stealth) ? 1 : 0) * smooth(FAR[kind], FAR[kind] * 0.75, d);
        if (d > n.r) continue;
        const c = (dx * fx + dz * fz) / (d || 1);
        near.push({ n, m, must, q: d - 0.9 * c - (n === s.near ? 0.12 : 0), off: d < 0.35 ? 0 : Math.acos(clamp(c, -1, 1)) });
      }
      near.sort((a, b) => a.q - b.q);
      /* the story comes first, unless you have turned your back on it and are looking straight at something else */
      const one = near.find((x) => x.must),
        pick = one && !(near[0].off < 0.6 && one.off > 1.25) ? one : near[0];
      if (pick) {
        best = pick.n;
        bm = pick.m;
      }
      if (s.stealth && P.mode === 'foot')
        for (const q of w.hides) {
          const d = Math.hypot(q.p.x - P.pos.x, q.p.z - P.pos.z);
          if (d > FAR.hide || Math.abs(q.p.y - P.pos.y) > 1.2) continue;
          const m = this.mark(q, 'hide', eye.set(q.p.x, q.p.y + 0.9, q.p.z));
          if (!this.open(m, dt)) continue;
          m.to = smooth(FAR.hide, FAR.hide * 0.75, d);
          if (d < q.r) {
            hide = q;
            if (!best) bm = m;
          }
        }
    }
    s.near = best;
    const dots: Mark[] = [];
    for (const [o, m] of this.seen) {
      m.k = damp(m.k, m.to, 9, dt);
      if (m.k < 0.02 && !m.to) this.seen.delete(o);
      else if (m !== bm && m.k > 0.02) dots.push(m);
    }
    ui.dots(dots);
    this.key(dt, best, bm, hide);
  }
  /** the one thing the key is for */
  private key(dt: number, best: Inter | null, m: Mark | null, hide: any) {
    const s = this.s,
      P = E.player,
      i = E.input,
      hit = i.hit.has('use'),
      need = best?.hold && !settings.press ? best.hold : 0;
    if (this.id !== (best?.id || '')) {
      this.id = best?.id || '';
      s.hold = 0;
      this.filling = false;
    }
    i.holds = need > 0;
    if (P.hidden) {
      ui.prompt(eye.set(P.pos.x, P.pos.y + 1, P.pos.z), 'Step out');
      if (hit) {
        P.hide(null);
        A.sfx('creak', { v: 0.15 });
        i.hit.delete('use');
      }
    } else if (best) {
      const kind = m!.kind as 'story' | 'side';
      if (!need) {
        ui.prompt(m!.p, best.label, { kind });
        if (!hit) return;
        i.hit.delete('use');
        this.face(m!.p);
        if (kind === 'side') s.help.pause();
        best.cb();
        return;
      }
      /* one short press shows that this wants to be held: the ring starts, and falls back */
      if (hit) {
        i.hit.delete('use');
        s.hold = Math.max(s.hold, need * 0.2);
      }
      if (i.down.has('use')) {
        this.filling = true;
        s.hold += dt;
      } else {
        if (this.filling) A.sfx('click', { v: 0.12, r: 0.8 });
        this.filling = false;
        s.hold = Math.max(0, s.hold - dt * 2);
      }
      ui.prompt(m!.p, best.label, { kind, hold: clamp(s.hold / need) });
      if (s.hold > need) {
        s.hold = 0;
        this.filling = false;
        i.down.delete('use');
        i.buzz();
        this.face(m!.p);
        best.cb();
      }
    } else if (hide) {
      ui.prompt(m!.p, 'Hide');
      if (hit) {
        i.hit.delete('use');
        P.hide(hide);
        A.sfx('creak', { v: 0.12 });
      }
    } else ui.prompt(null);
  }
}

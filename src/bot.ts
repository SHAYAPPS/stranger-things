import * as THREE from 'three';
import { E } from './core/engine';
import { ui } from './ui/ui';
import type { Dir } from './story/director';
import { clamp, wrapA } from './core/util';
/** plays the whole season by itself: walks to each goal over the real collision map, uses what it is asked to use, solves the mini-games */
export function bot(get: () => Dir | null) {
  const q = new URLSearchParams(location.search);
  E.draw = q.has('see');
  E.ff = +(q.get('ff') || (E.draw ? 1 : 30));
  const i = E.input,
    st = ((window as any).__bot = { what: '', stuck: 0, tele: 0, dist: 0, notes: [] as string[] });
  let path: THREE.Vector3[] = [],
    k = 0,
    plan = 0,
    last = new THREE.Vector3(),
    slow = 0,
    goal = new THREE.Vector3(),
    tries = 0,
    lab = '',
    idle = 0,
    back = 0;
  i.virt = { x: 0, y: 0 };
  E.hooks.unshift((dt) => {
    const d = get(),
      P = E.player,
      V = i.virt!;
    V.x = V.y = 0;
    i.down.delete('use');
    i.down.delete('run');
    if (!d || d.dead) return;
    if (lab !== d.label) {
      lab = d.label;
      path = [];
      tries = 0;
      slow = 0;
      idle = 0;
    }
    if (ui.docOpen) {
      if ((idle += dt) > 1.5 || d.fast) i.hit.add('use');
      return;
    }
    const w = d.want;
    st.what = d.label + ' | ' + (w ? w.k + ' ' + (w.id || '') : E.cine ? 'cut' : 'none') + ' | ' + d.goalText;
    if (!w) {
      idle += dt;
      return;
    }
    idle = 0;
    if (w.k === 'mini') {
      if (d.fast || (tries += dt) > 2.5) w.auto?.();
      return;
    }
    if (E.cine || P.mode === 'none' || (P.frozen && !P.lookOnly)) return;
    if (P.hidden) {
      i.hit.add('use');
      return;
    }
    if (w.auto) w.auto();
    const p = w.p ? (typeof w.p === 'function' ? w.p() : w.p) : null;
    if (!p) return;
    const u = P.pos,
      L = Math.hypot(p.x - u.x, p.z - u.z);
    st.dist = L;
    if (w.k === 'use' && L < Math.min(w.r ?? 1.2, 1.6)) {
      P.cy = Math.atan2(p.x - u.x, p.z - u.z);
      i.hit.add('use');
      i.down.add('use');
      if (P.frozen || L < 0.5 || (tries += dt) < 1.2) return;
    }
    if (P.frozen) return;
    const R = P.mode === 'truck' ? 1.25 : P.mode === 'bike' ? 0.42 : P.mode === 'dog' ? 0.2 : 0.3;
    plan -= dt;
    if (goal.distanceTo(p) > 0.6 || plan <= 0 || !path.length) {
      goal.copy(p);
      plan = 2.5;
      const r = E.world!.phys.path(u, p, R, 40000) || E.world!.phys.path(u, p, 0.2, 60000);
      path = r && r.length > 1 ? r.slice(1) : [p.clone()];
      k = 0;
    }
    const near = P.mode === 'truck' ? 4 : P.mode === 'bike' ? 1.8 : 0.45;
    while (k < path.length - 1 && Math.hypot(path[k].x - u.x, path[k].z - u.z) < near) k++;
    const T = path[k],
      a = Math.atan2(T.x - u.x, T.z - u.z);
    if (P.mode === 'foot' || P.mode === 'dog') {
      P.cy = a;
      V.y = 1;
      if (!P.crouch && P.canRun) i.down.add('run');
    } else {
      const e = wrapA(a - P.yaw);
      if (back > 0) {
        back -= dt;
        V.y = -1;
        V.x = clamp(e, -1, 1);
      } else {
        V.x = clamp(-e * 2.2, -1, 1);
        V.y = Math.abs(e) > 1.1 ? 0.35 : 1;
      }
      P.cy = P.yaw;
    }
    if (last.distanceTo(u) < 0.02) slow += dt;
    else slow = Math.max(0, slow - dt * 2);
    last.copy(u);
    if (slow > 2.4) {
      slow = 0;
      st.stuck++;
      if (P.mode === 'bike' || P.mode === 'truck') back = 1.2;
      if (st.stuck % 3 === 0) {
        st.tele++;
        st.notes.push(
          `${d.label}: moved past a snag at ${u.x.toFixed(1)},${u.y.toFixed(1)},${u.z.toFixed(1)} toward ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`,
        );
        const j = path[Math.min(k + 1, path.length - 1)];
        u.set(j.x, E.world!.phys.ground(j.x, j.z, j.y + 0.5), j.z);
      }
      path = [];
    }
  });
}

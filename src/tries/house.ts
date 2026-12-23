// The Makis' house and the kit for rooms, by themselves.
//   ?try=house&v=tue&who=june&at=hall&with=wren     live in it. v is a day (evening night tue wed home sat midnight sun), `at` a mark or x,z,yaw
//   ?try=hideout                                    something with a lamp comes through the living room. Shut a door, get out of sight
//   ?try=piano&v=sat                                the eight keys, on Saturday with the middle that Wren wrote in
//   ?try=plates                                     the table is laid until the plates run out
//   ?try=touch&v=tue&who=june                       for tests, all days in one page: `await __touch.open('sat', 'ray', 'june,toby')`, `.ids`, `.stand(id)`, `.go(id)`,
//                                                   `.view([x,y,z], [x,y,z], fov)` for a still, `.play()` gives the camera back
//   ?try=kitroom                                    every piece of the kit in one room
import { Dir } from '../story/director';
import { house, houseLife, playPiano, type HouseV } from '../levels/house';
import type { Plates } from '../levels/house/table';
import { roomAt } from '../levels/house/plan';
import { E } from '../core/engine';
import type { World } from '../core/world';
import { V } from '../core/util';
import { ui } from '../ui/ui';
const q = new URLSearchParams(location.search);
const day = (d: HouseV = 'evening') => (q.get('v') || d) as HouseV;
/** a mark, or x,z,yaw */
function place(s: Dir, d: string): any {
  const t = q.get('at') || d;
  return t.includes(',') ? t.split(',').map(Number) : t;
}
async function enter(s: Dir, v: HouseV, d: string, id = q.get('who') || 'june', others = q.get('with') || '') {
  const w = await s.level(() => house(v)),
    a = place(s, d),
    p = typeof a === 'string' ? a : ([a[0], a[1]] as [number, number]),
    who = s.actor(id, p, typeof a === 'string' ? undefined : (a[2] ?? 0));
  if (typeof a !== 'string' && a[3]) who.put(a[0], w.obj.U, a[1], a[2]);
  s.play(who);
  others.split(',').forEach((o, i) => o && s.actor(o, ['chairA', 'hall', 'living', 'chairC'][i % 4]));
  return w;
}
async function live(s: Dir) {
  await enter(s, day(), 'frontin');
  houseLife(s);
  await s.fadeIn(0.3);
  await s.until(() => s.fast && s.t > 1);
}
async function hideout(s: Dir) {
  const w = await enter(s, day('night'), 'piano');
  await s.fadeIn(0.3);
  const L = s.hunter({ at: [-2.4, 0.9], yaw: 1.5, state: 'post', walk: 1.4, run: 3.2 });
  s.goal('Get out of sight');
  ui.hint([['use', 'Open and close doors, hide']], 6);
  await s.wait(4);
  L.hear(E.player.pos, 3);
  /* it keeps coming back to where you were last, so that every hiding place can be tried */
  s.hook(() => {
    if (L.state === 'search' && !L.path.length && s.t % 7 < 0.02) L.hear(E.player.hidden ? w.at('landing') : E.player.pos, 3);
  });
  await s.until(() => s.fast && s.t > 6);
}
async function piano(s: Dir) {
  await enter(s, day(), 'pianostool');
  await s.fadeIn(0.3);
  const r = await playPiano(s);
  ui.note(`${r.notes} keys`, r.middle ? 'the whole waltz' : r.tune ? 'the tune' : '');
  await s.wait(1.5);
  ui.noteOff();
}
async function plates(s: Dir) {
  const w = await enter(s, day(), '-3.1,0.3,3.1'),
    T = w.obj.plates as Plates;
  T.clear();
  await s.fadeIn(0.3);
  for (let i = 0; i < 6; i++) {
    let done = false;
    const off = s.side(T.at(i).setY(1), T.left > 0 ? 'Put down a plate' : 'Put down whatever there is', () => void (T.lay(i), (done = true)), {
      r: 9,
    });
    await s.until(() => done || s.fast);
    off();
    if (!done) T.lay(i);
    await s.wait(0.3);
  }
  await s.wait(1);
}
async function touch(s: Dir) {
  let d = new Dir(),
    w: World,
    over = false;
  const all = () => w.inter.filter((i) => i.id.startsWith('side ')),
    T = {
      /** another day, another person, in the same page. Gives back how long the house took to build and to set up, in milliseconds */
      async open(v: HouseV, id = 'june', others = '') {
        d.end();
        d = new Dir();
        const t0 = performance.now();
        w = await enter(d, v, 'hall', id, others);
        const ms = Math.round(performance.now() - t0);
        houseLife(d);
        ui.fade(0, 0);
        return ms;
      },
      get dir() {
        return d;
      },
      get ids() {
        return all().map((i) => [i.id.slice(5), i.label, i.p.x, i.p.y, i.p.z, i.r]);
      },
      /** stand in front of it, as near as the furniture allows. Gives back where, or null when it is not there, false when nobody can get near */
      stand(id: string) {
        const i = all().find((k) => k.id === 'side ' + id);
        if (!i) return null;
        const f = i.p.y > w.obj.U ? w.obj.U : 0;
        let best = 9,
          at = V();
        for (let r = 0.15; r < i.r; r += 0.1)
          for (let a = 0; a < 6.28; a += 0.3) {
            const x = i.p.x + Math.sin(a) * r,
              z = i.p.z + Math.cos(a) * r,
              y = w.phys.ground(x, z, f + 1),
              u = V(x, y, z);
            if (Math.abs(y - f) > (id === 'stairs' ? 9 : 0.3)) continue;
            w.phys.resolve(u, 0.24, 1.4);
            if (id !== 'stairs' && roomAt(u.x, f, u.z) !== roomAt(i.p.x, f, i.p.z)) continue;
            const m = Math.hypot(u.x - x, u.z - z) + r * 0.1;
            if (m < best) ((best = m), (at = u));
          }
        if (best > 8) return false;
        T.put(at.x, at.z, Math.atan2(i.p.x - at.x, i.p.z - at.z), at.y);
        return [at.x, at.y, at.z, best];
      },
      put(x: number, z: number, yaw: number, y = 0) {
        E.player.a!.put(x, y, z, yaw);
        E.player.pos.set(x, y, z);
        E.player.yaw = E.player.cy = yaw;
      },
      go(id: string) {
        all()
          .find((k) => k.id === 'side ' + id)
          ?.cb();
      },
      near: () => d.near?.id || '',
      busy: () => (d as any).cine > 0 || (d as any).modal > 0,
      /** a still, from anywhere */
      view(from: number[], look: number[], fov = 58) {
        E.cine = true;
        E.move({ from: from as any, look: look as any, fov, dur: 9999, hand: 0, dof: 0, range: 6 });
        for (let i = 0; i < 12; i++) E.step(1 / 30);
        for (let i = 0; i < 24; i++) E.pool.update(w, E.cam.position, E.aim, 0.05, E.t);
      },
      play() {
        E.cine = false;
        E.shot = null;
      },
      end: () => (over = true),
    };
  (window as any).__touch = T;
  await T.open(day(), q.get('who') || 'june', q.get('with') || '');
  await s.until(() => over || s.fast);
  d.end();
}
async function kitroom(s: Dir) {
  await s.level(() => house('kit'));
  s.play(s.actor(q.get('who') || 'june', [0, 0], 0));
  await s.fadeIn(0.3);
  await s.until(() => s.fast && s.t > 1);
}
export const tries = { house: live, hideout, piano, plates, touch, kitroom };

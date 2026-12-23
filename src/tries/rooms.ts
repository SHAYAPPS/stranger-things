// The school and the History Room by themselves.
//   ?try=school&day=tue&who=dez&at=start      walk about in it (day=mon: the Monday after; at= any mark)
//   ?try=schoolbell                            the bell, twice, from the middle of the corridor
//   ?try=schooltoys                            every small thing in the school, one after the other, by itself
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { schoolLife, schoolStaff } from '../levels/school';
const q = new URLSearchParams(location.search);
async function school(s: Dir) {
  const w = await s.level(() => LEVELS.school(q.get('day') || 'tue'));
  s.play(s.actor(q.get('who') || 'dez', q.get('at') || 'start'));
  schoolStaff(s);
  schoolLife(s, { bell: true });
  await w.obj.kids.fill('six');
  await s.fadeIn(0.4);
  await s.until(() => false);
}
/** the corridor changes: watch=1 and pictures at 2, 6, 12, 20 and 40 seconds show it */
async function schoolbell(s: Dir) {
  const w = await s.level(() => LEVELS.school('tue')),
    k = w.obj.kids;
  s.play(s.actor('dez', [-1.2, -1.7], -Math.PI / 2));
  schoolStaff(s);
  await Promise.all([k.fill('six'), k.fill('four')]);
  await s.fadeIn(0.2);
  E.cine = true;
  s.shot({ from: [1.6, 1.6, -1.9], to: [0.6, 1.55, -1.7], look: [-9, 1.0, -1.5], fov: 50, dur: 60, dof: 0 });
  await s.wait(2);
  k.bell('break');
  await s.wait(20);
  k.bell('lesson');
  await s.wait(22);
}
/** all the toys, tried by a machine: every one of them has to come back */
async function toys(s: Dir) {
  const w = s.w;
  for (let round = 0; round < 6; round++)
    for (const i of [...w.inter]) {
      const p = i.p,
        a = E.player.a!,
        /* stand where there is floor */ d = [
          [0, 0.9],
          [0, -0.9],
          [0.9, 0],
          [-0.9, 0],
        ]
          .map(([x, z]) => ({ x: p.x + x, z: p.z + z }))
          .find((k) => {
            const v = new THREE.Vector3(k.x, 0, k.z);
            w.phys.resolve(v, 0.25, 1.2);
            return Math.hypot(v.x - k.x, v.z - k.z) < 0.02 && Math.abs(w.phys.ground(k.x, k.z, 0.3)) < 0.05;
          }) || { x: p.x, z: p.z };
      a.put(d.x, 0, d.z, Math.atan2(p.x - d.x, p.z - d.z));
      await s.wait(0.2);
      const t = s.t;
      i.cb();
      await s.until(() => i.on || !w.inter.includes(i));
      console.warn('TOY', i.id, round, (s.t - t).toFixed(1) + 's');
    }
}
async function schooltoys(s: Dir) {
  const w = await s.level(() => LEVELS.school(q.get('day') || 'tue'));
  s.play(s.actor(q.get('who') || 'dez', 'start'));
  schoolStaff(s);
  schoolLife(s);
  await w.obj.kids.fill('six');
  await w.obj.kids.fill('four');
  await s.fadeIn(0.1);
  await toys(s);
}
export const tries = { school, schoolbell, schooltoys };

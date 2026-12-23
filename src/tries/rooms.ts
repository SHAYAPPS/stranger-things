// The school and the History Room by themselves.
//   ?try=school&day=tue&who=dez&at=start      walk about in it (day=mon: the Monday after; at= any mark)
//   ?try=schoolbell                            the bell, twice, from the middle of the corridor
//   ?try=schooltoys                            every small thing in the school, one after the other, by itself
//   ?try=museum&day=thu&who=wren&at=start      the History Room, with Mrs. Kivela at her desk (day=after: a morning in November)
//   ?try=museumtoys                            every small thing in there, and every card
//   ?try=museumglass                           Wren among the plaster children, Dr. Vale in front of the glass, Mrs. Kivela dusting
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { clipboard, schoolLife, schoolStaff } from '../levels/school';
import { museumCards, museumLife, museumRound, museumStaff } from '../levels/museum';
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
  s.play(s.actor('dez', [-1.2, 0, -1.7], -Math.PI / 2));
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
async function museum(s: Dir) {
  const w = await s.level(() => LEVELS.museum(q.get('day') || 'thu'));
  s.play(s.actor(q.get('who') || 'wren', q.get('at') || 'start'));
  museumStaff(s);
  museumLife(s);
  museumCards(s);
  /* what the scene does when a door has to open */
  s.side('case-door', 'Open the glass door', () => w.obj.school.door.open(w.obj.school.door.k < 0.5 ? 1 : 0), { again: true });
  s.side('archive-door', 'Open the archive', () => w.obj.archive.open(), { again: true });
  await s.fadeIn(0.4);
  await s.until(() => false);
}
async function museumtoys(s: Dir) {
  await s.level(() => LEVELS.museum(q.get('day') || 'thu'));
  s.play(s.actor(q.get('who') || 'wren', 'start'));
  museumStaff(s);
  if (!q.has('nocards')) museumCards(s);
  museumLife(s);
  await s.fadeIn(0.1);
  await toys(s);
}
/** the picture this room was built for. Pictures at 1, 5, 9, 13, 17 and 30 seconds */
async function museumglass(s: Dir) {
  const w = await s.level(() => LEVELS.museum('thu')),
    kivela = museumStaff(s).kivela;
  s.play(s.actor('wren', 'girl'));
  const vale = s.actor('vale', 'map');
  clipboard(vale);
  await s.fadeIn(0.1);
  await s.cut(async () => {
    const at = (m: string) => w.at(m).toArray(),
      g = w.at('girl').setY(1.35);
    s.shot({ from: at('cam-room'), look: g, fov: 46, dur: 4 });
    await s.wait(4);
    s.walk(vale, 'label', 1.1);
    s.shot({ from: at('cam-glass'), look: g, fov: 40, dur: 4 });
    await s.wait(4);
    vale.face(Math.PI);
    vale.lookAt(g);
    s.shot({ from: at('cam-label'), look: g, fov: 36, dur: 4 });
    await s.wait(4);
    s.shot({ from: at('cam-inside'), look: vale.headPos(), fov: 44, dur: 4 });
    await s.wait(4);
    const r = museumRound(s, kivela, { from: 6 });
    s.shot({ from: at('cam-door'), look: g, fov: 50, dur: 20 });
    await r.done;
    await s.wait(2);
  });
}
export const tries = { school, schoolbell, schooltoys, museum, museumtoys, museumglass };

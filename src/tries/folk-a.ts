// The people of folk-a, one day at a time. ?try=folka&day=wed puts all of them in the street with a companion; &id=koski only one; &who=dez walks up instead.
// ?try=folkline&id=koski,fern stands them in a row to look at.
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { V } from '../core/util';
import { populate, TOWN, type Day } from '../play/folk';
import { season } from '../play/state';
import { tag } from '../story/kit';
import '../play/folk/index';
const q = new URLSearchParams(location.search);
/** everybody this file is about */
export const MINE = Object.keys(TOWN);
const LIGHT: Record<Day, string> = { mon: 'day', tue: 'day', wed: 'dusk', fri: 'festival', sat: 'day', satdusk: 'dusk', week: 'festival' },
  WHO: Record<Day, [string, string]> = {
    mon: ['june', 'toby'],
    tue: ['ada', ''],
    wed: ['june', 'dez'],
    fri: ['wren', 'dez'],
    sat: ['toby', 'june'],
    satdusk: ['ada', ''],
    week: ['june', 'wren'],
  };
/** as long as the shops are not open in this branch: their people stand on the sidewalk in front of them, and what is `counter` there is in front of the door here */
const FRONT: Record<string, [number, number, number]> = {
  hardware: [-44.6, -19.3, 0],
  heron: [-34.4, -19.3, 0],
  peltier: [-24.2, -19.3, 0],
  arcade: [34, -19.3, 0],
  soundbarn: [-35.4, -4.7, Math.PI],
  barber: [-5.4, -4.7, Math.PI],
  reel: [3.4, -4.7, Math.PI],
  hobby: [12.6, -4.7, Math.PI],
  cleaners: [-26, -4.7, Math.PI],
  lanes: [-16, -4.7, Math.PI],
  roses: [-44, -4.7, Math.PI],
  drugs: [-54, -19.3, 0],
};
export function pretend(s: Dir) {
  for (const [id, [x, z, yaw]] of Object.entries(FRONT)) {
    const f = Math.cos(yaw);
    for (const [k, dx, dz] of [
      ['door', 1.6, 0.4],
      ['counter', 0, 0],
      ['till', 0, 1.9],
      ['a', 1.1, 0.4],
      ['b', -1.1, 0.4],
      ['c', -1.9, 0.6],
      ['work', 0.7, 0],
      ['seat1', -0.8, 0.2],
      ['seat2', 0.8, 0.2],
      ['ladder', 1.9, 0],
    ] as [string, number, number][])
      if (!s.w.marks[id + '.' + k]) s.w.mark(id + '.' + k, x + dx * f, z + dz * f, k === 'till' ? yaw + Math.PI : yaw, 0.14);
  }
}
async function folka(s: Dir) {
  const day = (q.get('day') || 'mon') as Day,
    ids = q.get('id')?.split(',') || MINE,
    [who, mate] = WHO[day],
    me = q.get('who') || who;
  if (q.has('fresh')) {
    season.met = {};
    season.fav = {};
    season.flags = {};
  }
  for (const k of (q.get('fav') || '').split(',').filter(Boolean)) season.fav[k.split(':')[0]] = +k.split(':')[1];
  for (const k of (q.get('flags') || '').split(',').filter(Boolean)) season.flags[k.split(':')[0]] = k.split(':')[1] || true;
  await s.level(() => (day === 'tue' ? LEVELS.shore(q.get('v') || 'day') : LEVELS.town(q.get('v') || LIGHT[day])));
  if (day !== 'tue') pretend(s);
  const first = TOWN[ids[0]].days[day],
    m = first && typeof first.at === 'string' ? s.w.at(first.at) : first ? s.pt(first.at as any) : V(0, 0, -12),
    side = m.z < -12 ? 1 : -1,
    at = (q.get('at') || `${m.x + 0.6},${m.z + side * 2.4}`).split(',').map(Number);
  const a = s.play(s.actor(me, [at[0], at[1]], Math.atan2(m.x - at[0], m.z - at[1]))) as any;
  void a;
  if (mate && mate !== me) tag(s.actor(mate, [at[0] + 1, at[1] + side * 0.6], 0), E.player.a!, 1.3, 0.7);
  populate(s, day, { only: ids });
  E.player.canLight = true;
  await s.fadeIn(0.3);
  await s.until(() => false);
}
/** in a row, in daylight: ?try=folkline&id=koski,fern&d=3 */
async function folkline(s: Dir) {
  const ids = q.get('id')?.split(',') || MINE,
    day = (q.get('day') || 'mon') as Day,
    dx = +(q.get('dx') || 0.95);
  await s.level(() => LEVELS.town(q.get('v') || 'day'));
  ids.forEach((id, i) => {
    const a = s.actor(id, [(i - (ids.length - 1) / 2) * dx, -12], +(q.get('yaw') || 0));
    TOWN[id]?.dress?.({ s, day, me: '', a });
  });
  const d = +(q.get('d') || 1.2 + ids.length * 0.62),
    h = +(q.get('h') || 1.0);
  s.bg(
    s.cut(
      async () =>
        void (await s.shot({
          from: [+(q.get('x') || 0), h + 0.25, -12 + d],
          look: [+(q.get('x') || 0), h, -12],
          fov: +(q.get('fov') || 40),
          dur: 900,
        })),
      { bars: false },
    ),
  );
  await s.fadeIn(0.2);
  await s.until(() => false);
}
export const tries = { folka, folkline };

// The radio station, the archive and the dam, to walk about in and to try what they can do.
import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { V } from '../core/util';
import { ui } from '../ui/ui';
import type { World } from '../core/world';
import { chalkRule, station, stationLife } from '../levels/station';
import { archive, archiveLife, bulbSings, fileStatement } from '../levels/archive';
import { dam, damLife, lampTest } from '../levels/dam';
const q = new URLSearchParams(location.search);
type Place = { open: (v: any) => World; v: string; life?: (s: Dir) => () => void; who: string; at: [number, number, number, number?] };
const PLACES: Record<string, Place> = {
  station: { open: station, v: 'night', life: stationLife, who: 'june', at: [5.6, 2.2, -1.6] },
  archive: { open: archive, v: 'four', life: archiveLife, who: 'ada', at: [0.9, 3.2, 1.9] },
  dam: { open: dam, v: 'inside', life: damLife, who: 'dez', at: [-19.2, 0, 1.57] },
};
/** into one of the three, with everything one can touch switched on: &v=<variant> &who=<cast id> &at=x,z,yaw[,y] */
async function enter(s: Dir, n: string) {
  const p = PLACES[n],
    w = await s.level(() => p.open(q.get('v') || p.v)),
    [x, z, yaw, y] = (q.get('at')?.split(',').map(Number) || p.at) as number[],
    a = s.actor(q.get('who') || p.who, y === undefined ? [x, z] : V(x, y, z), yaw);
  s.play(a);
  const inside = !(w.name === 'shaft' || w.name === 'gate');
  if (inside) p.life?.(s);
  await s.fadeIn(0.3);
  return { w, a };
}
const roam = (n: string) => async (s: Dir) => {
  await enter(s, n);
  await s.until(() => false);
};
/** Touches everything there is to touch, twice each, and says what it did: ?try=touchall&place=dam&who=wren */
async function touchall(s: Dir) {
  const n = q.get('place') || 'station',
    { w } = await enter(s, n),
    all = w.inter.filter((i) => i.id.startsWith(n === 'dam' ? 'dam ' : n + ' ')),
    P = E.player,
    plan = (w.obj.house || w.obj.plan) as { at(p: any): string } | undefined;
  const lost: string[] = [];
  for (const i of all)
    for (let k = 0; k < +(q.get('n') || 2); k++) {
      /* stand where one could reach it from: the nearest free floor in the same room */
      let to: number[] | null = null;
      for (const r of [0.55, 0.8, 1.05, 1.3])
        for (let a = 0; a < 12 && !to; a++) {
          const x = i.p.x + Math.sin(a * 0.524) * r,
            z = i.p.z + Math.cos(a * 0.524) * r,
            y = w.phys.ground(x, z, i.p.y - 0.7, 0.9),
            c = V(x, y, z);
          if (y < -7 || Math.abs(y + 0.9 - i.p.y) > 1.85) continue;
          if (plan && i.id.indexOf('door') < 0 && plan.at(V(x, y + 1, z)) !== plan.at(i.p)) continue;
          w.phys.resolve(c, 0.28, 1.6);
          if (Math.hypot(c.x - x, c.z - z) < 0.05) to = [x, y, z];
        }
      if (!to) {
        lost.push(i.id);
        break;
      }
      P.a!.put(to[0], to[1], to[2], Math.atan2(i.p.x - to[0], i.p.z - to[2]));
      P.pos.set(to[0], to[1], to[2]);
      await s.wait(0.1);
      const d = Math.hypot(i.p.x - P.pos.x, i.p.z - P.pos.z);
      if (d > (i.r || 0)) lost.push(`${i.id} (offered up to ${i.r}, stood ${d.toFixed(2)} away)`);
      const label = i.label;
      i.cb();
      const t = E.t;
      await s.until(() => i.on || E.t - t > 40);
      if (!i.on) lost.push(i.id + ' (never came back)');
      console.log('touched', i.id, '·', label, k ? '(again)' : '');
    }
  console.log(`TOUCHED ${all.length} in ${n}.`, lost.length ? 'OUT OF REACH: ' + lost.join(', ') : 'All within reach.');
  ui.note(`${all.length} things, ${lost.length} out of reach`);
  await s.wait(1);
  ui.noteOff();
}
export const tries = {
  station: roam('station'),
  archive: roam('archive'),
  dam: roam('dam'),
  touchall,
  /** the four rules, written on the blackboard one by one */
  rules: async (s: Dir) => {
    await s.level(() => station('night'));
    const l: [string, [number, number], number, string][] = [
      ['june', [-1.9, 2.6], 2.6, 'Warm lights *lie*.'],
      ['dez', [-0.4, 1.7], 2.8, 'Moths only come to real ones.'],
      ['wren', [-2.0, 1.6], 2.4, 'It hates bells.'],
      ['vic', [-1.1, 3.1], 3.0, 'And nobody sits down.'],
    ];
    for (const [id, p, yaw] of l) s.actor(id, p, yaw);
    const b = s.w.obj.board;
    await s.cut(async () => {
      s.shot({ from: b.clone().add(V(0.5, 0.15, -2.6)), to: b.clone().add(V(0.2, 0.1, -2.0)), look: b, fov: 40, dur: 14 });
      await s.fadeIn(0.3);
      for (const [i, [id, , , t]] of l.entries()) await Promise.all([s.say(id, t), chalkRule(s, i + 1)]);
      await s.wait(1);
    });
  },
  /** under the town hall: the statement goes back into its drawer, and then the bulb begins to sing */
  bulb: async (s: Dir) => {
    await s.level(() => archive('late'));
    const a = s.actor('ada', 'seat'),
      O = s.w.obj;
    s.play(a);
    await s.cut(async () => {
      const d = O.drawer.p;
      s.shot({ from: d.clone().add(V(-0.9, 0.7, 0.9)), to: d.clone().add(V(-0.7, 0.6, 0.7)), look: d, fov: 44, dur: 5 });
      await s.fadeIn(0.3);
      await fileStatement(s);
      const p = O.bulbP;
      s.shot({ from: p.clone().add(V(-1.5, -0.7, 1.4)), to: p.clone().add(V(-1.1, -0.5, 1.1)), look: p, fov: 40, dur: 9 });
      const stop = bulbSings(s, { answer: true, n: 1 });
      await s.wait(7);
      stop();
    });
  },
  /** every street lamp in town, and one that is not */
  lamptest: async (s: Dir) => {
    await s.level(() => dam('inside'));
    s.play(s.actor('dez', [-7.6, -4.3], -1.57));
    await s.cut(async () => {
      s.shot({ from: [-6.6, 1.6, -4.1], to: [-7.0, 1.6, -4.2], look: [-8.9, 1.6, -4.3], fov: 46, dur: 9 });
      await s.fadeIn(0.3);
      await s.wait(0.8);
      await lampTest(s);
      await s.wait(3);
    });
  },
};

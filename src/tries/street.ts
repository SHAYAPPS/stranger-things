// The town outdoors, tried out. All of them take &v=day-mon|day-wed|day-sat|dusk|night|fest|late|final and &who=june|toby|dez|wren
//   ?try=town&v=day-mon&at=clinic     walk about with everything that can be touched; `at` is a mark or x,z,yaw
//   ?try=touch&v=day-sat&who=toby     one thing after the other by itself; &only=horse,swing for some of them
//   ?try=telescope&first=home         straight to the telescope on the hill
//   ?try=lights&v=final&at=pierend    the last night: every house, shop and lamp by name, one after the other (&at=overlook)
//   ?try=lamps                        the lamps come on along Main Street at dusk
//   ?try=posters&v=day-wed            Toby's posters go up one after the other, or come down on Saturday
import { E } from '../core/engine';
import { LEVELS } from '../levels/index';
import type { Posters } from '../levels/town';
import type { Lights } from '../levels/town/lights';
import { lookThrough } from '../levels/town/telescope';
import { townLife } from '../levels/town/touch';
import type { Dir } from '../story/director';
import { tag } from '../story/kit';
import { ui } from '../ui/ui';
const q = new URLSearchParams(location.search),
  COMPANY: Record<string, string[]> = { mon: ['june', 'toby'], wed: ['june', 'dez'], fri: ['wren', 'june', 'dez'], sat: ['toby', 'june'] };
/** open the town, put somebody in it, and whoever is with them that day */
async function open(s: Dir, v0 = 'day-mon', at0 = 'marquee') {
  await s.level(() => LEVELS.town(q.get('v') || v0));
  const w = s.w,
    a = q.get('at') || at0,
    c = a.split(',').map(Number),
    at = c.length > 1 ? [c[0], c[1]] : a,
    [me, ...rest] = COMPANY[w.obj.day] || ['june'],
    p = s.play(s.actor(q.get('who') || me, at, c[2]));
  E.player.canLight = true;
  if (!q.get('who') && !q.has('alone'))
    rest.forEach((id, i) => {
      const o = s.pt(at);
      tag(s.actor(id, [o.x - 1.1 - i * 0.8, o.z + 0.9]), p as any, 1.5 + i * 0.7, i ? -0.7 : 0.6);
    });
  await s.fadeIn(0.3);
  return w;
}
async function town(s: Dir) {
  const w = await open(s);
  if (w.obj.life) w.obj.life.traffic = true;
  townLife(s);
  await s.until(() => s.fast && s.t > 2);
}
/** the player is put in front of each thing, it is used, and it has to be over some time */
async function touch(s: Dir) {
  const w = await open(s),
    life = townLife(s),
    only = q.get('only')?.split(',');
  for (const id of life.ids()) {
    if ((only && !only.includes(id)) || (!only && id.startsWith('phone'))) continue;
    const it = w.inter.find((x) => x.id === 'town.' + id);
    if (!it) continue;
    const P = E.player.pos,
      free = () => {
        for (let r = 0.9; r < it.r; r += 0.2)
          for (let k = 0; k < 16; k++) {
            const c = it.p.clone();
            c.x += Math.sin(k * 0.3927) * r;
            c.z += Math.cos(k * 0.3927) * r;
            c.y = w.phys.ground(c.x, c.z, it.p.y + 0.3);
            const o = c.clone();
            w.phys.resolve(o, 0.28, 1.5);
            if (o.distanceTo(c) < 0.02 && Math.abs(it.p.y - c.y - 0.9) < 1.9) return c;
          }
        return null;
      },
      c = free();
    if (!c) {
      console.error('nobody can stand at ' + id);
      continue;
    }
    P.copy(c);
    E.player.cy = E.player.yaw = Math.atan2(it.p.x - c.x, it.p.z - c.z);
    await s.wait(0.3);
    it.cb();
    const t = s.t;
    let press = t + 6;
    await s.until(() => {
      /* nobody is at the keys: what waits for one gets it after a while, between two frames like a real one */
      if (s.t > press && (s.modal || ui.docOpen)) {
        press = s.t + 1.5;
        queueMicrotask(() => {
          E.input.press('use');
          E.input.release('use');
        });
      }
      return it.on || !w.inter.includes(it) || s.t > t + 40;
    });
    if (!it.on && w.inter.includes(it)) console.error(id + ' never ends');
    await s.wait(0.4);
  }
}
async function telescope(s: Dir) {
  await open(s, 'day-mon', 'overlook');
  console.log('seen: ' + (await lookThrough(s, { first: q.get('first') || undefined })).join(' '));
}
async function lights(s: Dir) {
  const w = await open(s, 'final', 'overlook'),
    L = w.obj.lights as Lights;
  const p = E.player.pos,
    out = q.get('at') === 'pierend' ? [p.x - 1.6, 2.2, p.z + 1.4] : [p.x + 0.4, p.y + 1.9, p.z + 0.6],
    look = q.get('at') === 'pierend' ? [2, 6, -10] : [-2, 2, 20];
  await s.cut(async () => {
    s.shot({ from: out, look, fov: 50 });
    await s.wait(1.2);
    for (const k of ['house', 'shop', 'main', 'shore', 'third', 'place'] as const) await s.wait(L.wave(k, { gap: k === 'house' ? 0.7 : 0.18 }) + 0.5);
    await s.wait(3);
  });
}
async function lamps(s: Dir) {
  const w = await open(s, 'dusk', 'bank.side'),
    L = w.obj.lights as Lights;
  for (const l of [...w.obj.main, ...w.obj.lamps]) l.on = false;
  await s.cut(async () => {
    s.shot({ from: [-60, 1.7, -11.4], to: [-54, 1.7, -11.4], look: [10, 3.4, -10.5], fov: 44, dur: 9 });
    await s.wait(1.6);
    await s.wait(L.wave('main', { gap: 0.55, from: { x: -62, z: -7 } }) + 2);
  });
}
async function posters(s: Dir) {
  const w = await open(s, 'day-wed'),
    P = w.obj.posters as Posters,
    down = w.obj.day === 'sat';
  for (const id of P.ids) {
    const o = P.at(id)!;
    if (o.up !== down) continue;
    E.player.pos.copy(o.stand);
    E.player.cy = E.player.yaw = Math.atan2(o.p.x - o.stand.x, o.p.z - o.stand.z);
    await s.wait(0.8);
    if (down) o.take();
    else o.put();
    await s.wait(0.8);
  }
}
export const tries = { town, touch, telescope, lights, lamps, posters };

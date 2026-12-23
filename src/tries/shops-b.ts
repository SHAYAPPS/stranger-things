// The video shop, the hobby shop, the barber and the arcade by themselves:
//   ?try=reel&day=mon    also hobby, barber, quartermoon. day = mon, wed, sat; v = day, dusk, night, fest, final; who = june, toby, dez ...
//   ?try=shopsb          touches every optional thing in all four of them on all three days, by itself. &id=reel for one of them
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { fav, season } from '../play/state';
import type { Day } from '../levels/shops/common-b';
import type { Shop } from '../levels/shops/shell';
import { reelLife } from '../levels/shops/reel';
import { hobbyLife } from '../levels/shops/hobby';
import { barberLife } from '../levels/shops/barber';
import { arcadeLife } from '../levels/shops/arcade';
const q = new URLSearchParams(location.search);
const LIFE: Record<string, (s: Dir, when: Day) => { off(): void }> = { reel: reelLife, hobby: hobbyLife, barber: barberLife, arcade: arcadeLife };
const ready = () => ((window as any).__tryReady = true);
const enter = (id: string) => async (s: Dir) => {
  const day = (q.get('day') || 'mon') as Day;
  if (q.has('pelto')) season.fav.pelto = +q.get('pelto')!;
  const w = await s.level(() => LEVELS.town(q.get('v') || 'day'));
  const S = w.obj[id] as Shop,
    m = w.at(id + '.in');
  LIFE[id](s, day);
  s.play(s.actor(q.get('who') || 'june', [m.x, m.z], S.yaw(Math.PI)));
  E.player.canLight = true;
  await s.fadeIn(0.3);
  ready();
  await s.until(() => false);
};
/** every prompt there is, one after the other */
async function shopsb(s: Dir) {
  const only = q.get('id');
  const w = await s.level(() => LEVELS.town('day'));
  const ids = Object.keys(LIFE).filter((x) => !only || x === only);
  let n = 0;
  for (const id of ids) {
    const m = w.at(id + '.in');
    const a = s.actor('june', [m.x, m.z], 0);
    s.play(a);
    for (const day of ['mon', 'wed', 'sat'] as Day[])
      for (const pelto of day === 'sat' ? [0, 2] : [0]) {
        season.fav.pelto = pelto;
        const before = new Set(w.inter.map((i) => i.id)),
          life = LIFE[id](s, day),
          mine = w.inter.filter((i) => !before.has(i.id));
        await s.wait(0.1);
        for (const i of mine)
          for (let k = 0; k < 2; k++) {
            if (!w.inter.includes(i) || !i.on) continue;
            a.put(i.p.x, a.pos.y, i.p.z + 0.4);
            i.cb();
            n++;
            await s.until(() => i.on || !w.inter.includes(i));
            await s.wait(0.05);
          }
        life.off();
        const left = w.inter.filter((i) => !before.has(i.id));
        if (left.length) throw new Error(`${id} ${day}: ${left.map((i) => i.id)} still there after off()`);
      }
  }
  void fav;
  console.warn('LAB touched ' + n + ' things');
  ready();
}
/* ?try=arcade are the machines themselves (tries/arcade.ts); the room around them goes by its own name */
export const tries = { reel: enter('reel'), hobby: enter('hobby'), barber: enter('barber'), quartermoon: enter('arcade'), shopsb };

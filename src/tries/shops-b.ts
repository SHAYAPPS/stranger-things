// Second Reel, The Hobby Horse, Toivo's and the Quarter Moon, by themselves:
//   ?try=reel | hobby | barber | quartermoon   &day=mon|wed|sat (Monday and Saturday by daylight, Wednesday at dusk)   &v=night for another light
//   &who=dez plays somebody else   &alone=1 without the owner   &pelto=2 as if the two halves of the film had met   &at=x,z,yaw starts somewhere
//   in the shop's own coordinates
//   ?try=shopsb   touches every optional thing in all four of them on all three days, by itself, twice. &id=reel for one of them
import type { Dir } from '../story/director';
import { LEVELS } from '../levels/index';
import { E } from '../core/engine';
import { CAST, LOCALS, VOICE } from '../actors/cast';
import { populate } from '../play/folk';
import { season } from '../play/state';
import type { Day, LifeO } from '../levels/shops/common-b';
import type { Shop } from '../levels/shops/shell';
import { reelLife } from '../levels/shops/reel';
import { hobbyLife } from '../levels/shops/hobby';
import { barberLife } from '../levels/shops/barber';
import { arcadeLife } from '../levels/shops/arcade';
const q = new URLSearchParams(location.search);
const LIFE: Record<string, (s: Dir, day: string, o?: LifeO) => { off(): void }> = {
  reel: reelLife,
  hobby: hobbyLife,
  barber: barberLife,
  arcade: arcadeLife,
};
/** who runs the place. As long as somebody has no file of their own in play/folk/, another body stands in: [id, name, whose body, mark] */
const OWNER: Record<string, [string, string, string, string]> = {
  reel: ['tina', 'Tina', 'fern', 'reel.counter'],
  hobby: ['onni', 'Onni', 'koski', 'hobby.counter'],
  barber: ['toivo', 'Toivo', 'koski', 'barber.work'],
  arcade: ['curtis', 'Curtis', 'vic', 'arcade.counter'],
};
const ready = () => ((window as any).__tryReady = true);
/** everything there is to touch: each of them twice. It is wrong if something is left when the afternoon is over */
async function touch(s: Dir, id: string, day: string) {
  const w = s.w,
    was = new Set(w.inter),
    life = LIFE[id](s, day),
    mine = w.inter.filter((i) => !was.has(i) && i.id.startsWith(id + '.')).map((i) => i.id),
    a = E.player.a!;
  await s.wait(0.1);
  for (const k of [...mine, ...mine]) {
    /* some of them take themselves away and come back with another question */
    const i = w.inter.find((x) => x.id === k && x.on);
    if (!i) continue;
    s.label = `try ${k} on ${day}`;
    a.put(i.p.x, a.pos.y, i.p.z + 0.4, 0);
    i.cb();
    await s.until(() => i.on || !w.inter.includes(i));
    await s.wait(0.05);
  }
  life.off();
  const left = w.inter.filter((i) => !was.has(i) && i.id.startsWith(id + '.'));
  if (left.length) throw new Error(`${id} ${day}: ${left.map((i) => i.id)} still there after off()`);
  return mine.length;
}
const enter = (id: string) => async (s: Dir) => {
  const day = (q.get('day') || 'mon') as Day;
  if (q.has('pelto')) season.fav.pelto = +q.get('pelto')!;
  const w = await s.level(() => LEVELS.town((q.get('v') || (day === 'wed' ? 'dusk' : 'day')) + '-' + day));
  const S = w.obj[id] as Shop,
    [x, z, yaw] = (q.get('at') || '').split(',').map(Number),
    p = z ? S.at(x, 0.012, z) : w.at(id + '.in'),
    a = s.actor(q.get('who') || 'june', [p.x, p.y, p.z], z ? S.yaw(yaw || 0) : S.yaw(Math.PI));
  if (!q.has('alone')) {
    const [who, n, like, mark] = OWNER[id];
    populate(s, day, { only: [who] });
    if (!s.get(who)) {
      VOICE[who] ??= { n, c: '#e0cfa8', p: 0.8 };
      s.actor(who, mark, undefined, CAST[who] || LOCALS[who] || CAST[like] || LOCALS[like]).busy('stand');
    }
  }
  s.play(a);
  E.player.cy = a.yaw;
  E.player.canLight = true;
  if (s.fast) return void (await touch(s, id, day));
  LIFE[id](s, day);
  await s.fadeIn(0.3);
  ready();
  await s.until(() => false);
};
async function shopsb(s: Dir) {
  const only = q.get('id');
  let n = 0;
  await s.level(() => LEVELS.town('day-mon'));
  for (const id of Object.keys(LIFE).filter((x) => !only || x === only)) {
    s.play(s.actor('june', id + '.in'));
    for (const day of ['mon', 'wed', 'sat'] as Day[])
      for (const pelto of day === 'sat' ? [0, 2] : [0]) {
        season.fav.pelto = pelto;
        n += await touch(s, id, day);
      }
  }
  console.warn(`LAB touched ${n} things, each of them twice`);
  ready();
}
/* ?try=arcade are the machines themselves (tries/arcade.ts); the room around them goes by its own name */
export const tries = { reel: enter('reel'), hobby: enter('hobby'), barber: enter('barber'), quartermoon: enter('arcade'), shopsb };

// The Blue Heron, Sound Barn, Kivela's Hardware and Peltier & Son, by themselves:
// ?try=heron | barn | hardware | clocks   &day=mon|wed|sat (Monday and Saturday by daylight, Wednesday at dusk)   &v=night for another light
// &who=dez plays somebody else   &alone=1 without the owner   &at=x,z,yaw starts somewhere in the shop's own coordinates
import type { Dir } from '../story/director';
import type { Day3 } from '../levels/shops/a/parts';
import type { Shop } from '../levels/shops/shell';
import { LEVELS } from '../levels/index';
import { heronLife } from '../levels/shops/heron';
import { soundbarnLife } from '../levels/shops/soundbarn';
import { hardwareLife } from '../levels/shops/hardware';
import { peltierLife } from '../levels/shops/peltier';
import { CAST, VOICE } from '../actors/cast';
import { E } from '../core/engine';
import { populate } from '../play/folk';
const q = new URLSearchParams(location.search);
type Life = (s: Dir, when: Day3, o?: { skip?: string[] }) => void;
/** who is in there during the week. As long as somebody has no file of their own in play/folk/, another body stands in: [id, name, whose body, mark] */
const OWNER: Record<string, [string, string, string, string][]> = {
  heron: [
    ['fern', 'Fern', 'fern', 'heron.counter'],
    ['tess', 'Tess', 'gil', 'heron.seat3'],
  ],
  soundbarn: [['corinne', 'Corinne', 'vic', 'soundbarn.counter']],
  hardware: [
    ['arvo', 'Arvo', 'gil', 'hardware.counter'],
    ['kivela', 'Mrs. Kivela', 'fern', 'hardware.a'],
  ],
  peltier: [['peltier', 'Mr. Peltier', 'koski', 'peltier.counter']],
};
const shop = (id: string, life: Life) => async (s: Dir) => {
  const day = (q.get('day') || 'mon') as Day3;
  await s.level(() => LEVELS.town((q.get('v') || (day === 'wed' ? 'dusk' : 'day')) + '-' + day));
  const S = s.w.obj[id] as Shop,
    [one, two] = day === 'mon' ? ['june', 'toby'] : day === 'wed' ? ['june', 'dez'] : ['toby', 'june'],
    me = q.get('who') || one,
    [x, z, yaw] = (q.get('at') || '').split(',').map(Number),
    door = s.w.marks[id + '.in'],
    p0 = z ? S.at(x, 0.012, z) : s.w.at(id + '.in'),
    a = s.actor(me, [p0.x, p0.y, p0.z], z ? S.yaw(yaw || 0) : door[3]);
  s.play(a);
  E.player.cy = a.yaw;
  if (two !== me && !q.has('solo')) {
    const p = S.at(0, 0, 0.9).sub(S.at(0, 0, 0)),
      b = s.actor(two, [a.pos.x + p.x, a.pos.y, a.pos.z + p.z], a.yaw);
    b.follow = { a, d: 1.2 };
  }
  /* on Saturday all of them are out in the street */
  if (!q.has('alone')) {
    populate(s, day, { only: OWNER[id].map((o) => o[0]) });
    if (day !== 'sat')
      for (const [who, n, like, mark] of OWNER[id]) {
        if (s.get(who)) continue;
        VOICE[who] ??= { n, c: '#e0cfa8', p: 0.8 };
        const o = s.actor(who, mark, undefined, CAST[who] || CAST[like]);
        o.busy(mark.includes('seat') ? 'drink' : 'stand');
        if (mark.includes('seat')) o.an.mode = 'sit';
      }
  }
  life(s, day);
  await s.fadeIn(0.3);
  /* the test player tries everything once, one after the other, and stops when something goes wrong */
  if (!s.fast) return void (await s.until(() => false));
  for (const it of s.w.inter.filter((i) => i.id.startsWith(id + '.'))) {
    if (!it.on) continue;
    s.label = `try ${id}: ${it.id}`;
    it.cb();
    await s.until(() => it.on || !s.w.inter.includes(it));
    await s.wait(0.2);
  }
};
export const tries = {
  heron: shop('heron', heronLife),
  barn: shop('soundbarn', soundbarnLife),
  hardware: shop('hardware', hardwareLife),
  clocks: shop('peltier', peltierLife),
};

// The Whitlocks' house, the police station and Marrow Lanes, one at a time.
//   ?try=whitlock   &when=thu|dark        everything there is to touch, with Lorraine at home. Go out by the front door to end it
//   ?try=birthday                         find the date, then the evening falls and the curtain is drawn
//   ?try=police     &day=fri|sat          the front, and on Friday three people in the small room
//   ?try=lanes      &day=open|league      come in, look, bowl, go home
//   ?try=bowl       &frames=10            straight to lane four
//   ?try=thirtysix                        the plug, the lamps, thirty-six names, and people standing up
//   ?try=homes      &level=lanes:open     the test player touches every single thing once, as everybody in turn (&who=june,dez for only some)
// All of them take &who=.
import type { Dir } from '../story/director';
import { E } from '../core/engine';
import { LEVELS } from '../levels/index';
import { leaveBy } from '../play/talk';
import { sit } from '../story/kit';
import { PI } from '../core/util';
import { CAM as LANES } from '../levels/lanes';
import { drawCurtain, findBirthday, whitlockLife } from '../levels/whitlock';
import { policeLife } from '../levels/police';
import { lanesLife, jukebox, plugBy } from '../levels/lanes/life';
import { lanesVisit, rollSome } from '../levels/lanes/visit';
import { rise, seatOf } from '../levels/lanes/league';
import { bowler, type Team } from '../levels/lanes/people';
import type { Wall } from '../levels/lanes/wall';
const q = new URLSearchParams(location.search),
  who = (d: string) => q.get('who')?.split(',')[0] || d;
async function whitlock(s: Dir) {
  const dark = q.get('when') === 'dark';
  await s.level(() => LEVELS.whitlock(dark ? 'dark' : 'thu'));
  const o = s.w.obj;
  s.play(s.actor(who('dez'), 'door'));
  if (!dark) s.actor('lorraine', 'stove', undefined, o.looks.lorraine);
  whitlockLife(s);
  await s.fadeIn(0.5);
  await leaveBy(s, 'frontin', 'Go out', { goal: 'Look around', ask: 'Leave?' });
}
async function birthday(s: Dir) {
  await s.level(() => LEVELS.whitlock('thu'));
  const o = s.w.obj;
  s.play(s.actor('dez', 'table'));
  s.actor('lorraine', 'stove', undefined, o.looks.lorraine);
  sit(s, s.actor('marcus', 'marcus', undefined, o.looks.marcus), 'marcus', s.yawOf('marcus'));
  await s.fadeIn(0.5);
  const how = await findBirthday(s);
  console.log('found it on the ' + how);
  o.dusk(1, 3);
  await s.wait(3.2);
  o.extraLamp.show(true);
  await drawCurtain(s);
  await s.wait(1);
}
async function police(s: Dir) {
  const sat = q.get('day') === 'sat';
  await s.level(() => LEVELS.police(sat ? 'sat' : 'fri'));
  if (sat) sit(s, s.actor('ada', 'adadesk'), 'adadesk', s.yawOf('adadesk'));
  else {
    sit(s, s.actor('ada', 'ada'), 'ada', s.yawOf('ada'));
    sit(s, s.actor('vale', 'vale'), 'vale', s.yawOf('vale'));
  }
  if (sat) sit(s, s.actor('gil', 'gildesk'), 'gildesk', s.yawOf('gildesk'));
  else s.actor('gil', 'gil');
  s.play(s.actor(who('toby'), 'door'));
  policeLife(s);
  await s.fadeIn(0.5);
  await leaveBy(s, 'doorout', 'Go out', { goal: 'Look around', ask: 'Leave?' });
}
const lanes = (s: Dir) => lanesVisit(s, { who: who('june'), v: q.get('day') === 'league' ? 'league' : 'open' });
async function bowl(s: Dir) {
  await s.level(() => LEVELS.lanes(q.get('day') === 'league' ? 'league' : 'open'));
  s.play(s.actor(who('june'), 'rack'));
  s.actor('dot', 'dot');
  await s.fadeIn(0.4);
  const r = await rollSome(s, { frames: +(q.get('frames') || 10) });
  console.log(`${r.frames} frames, ${r.total} pins`);
  await s.wait(0.5);
}
/** only for this try. The real list, with what each of them left behind, is in src/play/finds */
const NAMES =
  'Elias Calloway,Wren Calloway,Walter Tunstall,Eino Koski,Mabel Trudeau,Harold Lindstrom,Elma Aalto,Irene Wojcik,Joseph Beaudry,George Nadeau,Betty Salo,Arvo Hautala,Ruth Ann Pell,Rosalind Tierney,Francis Deschenes,Peggy Sundberg,Gus Perotti,Marvin Teague,Hazel Quist,Dale Kemppainen,Janet Moberg,Dorothy Voss,Vernon Stroud,Marlene Lutz,Leonard Maskey,Frances Oyama,Raymond Tull,Gloria Hedman,Pete Dombrowski,Marguerite Gagnon,Nancy Ojala,Earl Stubbs,Thomas Achterberg,Yvonne Carter,Linnea Maki,Danny Pruett'.split(
    ',',
  );
const year = (i: number) => (i ? 1950 + i : 1951);
async function thirtysix(s: Dir) {
  await s.level(() => LEVELS.lanes('league'));
  const o = s.w.obj,
    W = o.wall as Wall,
    T: Team[] = ['night', 'bolts', 'order', 'press', 'shave', 'fees', 'dead', 'second'],
    ada = s.actor('ada', 'plug'),
    folks = Array.from({ length: +(q.get('n') || 16) }, (_, i) => {
      const a = s.actor('seat ' + (i + 1), 'seat' + (i + 1), undefined, bowler(40 + i * 7, T[(i >> 1) % 8]));
      a.an.mode = 'sit';
      return a;
    });
  s.actor('dot', 'dot');
  s.actor('vale', 'vale');
  s.play(ada);
  const J = jukebox(s),
    cam = (n: keyof typeof LANES, o: any = {}) => s.shot({ ...(LANES[n] as any), hand: 0.3, dur: 12, ...o });
  J.play('harbor', 0.4);
  await s.fadeIn(0.4);
  await s.cut(async () => {
    cam('in');
    await s.wait(2.2);
    cam('plug');
    const plug = await plugBy(s, ada);
    o.hush(true);
    await s.wait(1.4);
    await plug.up();
    ada.put(s.w.at('adawrites').x, 0, s.w.at('adawrites').z, s.yawOf('adawrites'));
    cam('people');
    o.house(0.12, 2);
    await s.wait(1.6);
    W.blank();
    cam('hand');
    ada.busy('write');
    const write = async (i: number, secs: number) => {
      A: for (let t = 0; ; t += 1 / 20) {
        W.write(i, NAMES[i], s.fast ? 1 : Math.min(1, t / secs), year(i));
        if (s.fast || t >= secs) break A;
        await s.wait(1 / 20);
      }
      const a = folks[(i * 5) % folks.length];
      if (i > 3 && a.an.mode === 'sit') s.bg(rise(s, a));
    };
    await write(0, 1.2);
    cam('adawall');
    await write(1, 1);
    await write(2, 0.8);
    cam('wall');
    for (let i = 3; i < 14; i++) await write(i, 0.4);
    cam('people');
    for (let i = 14; i < 24; i++) await write(i, 0.4);
    cam('oil');
    for (let i = 24; i < 35; i++) await write(i, 0.3);
    cam('adawall');
    await s.wait(1);
    await write(35, 1.4);
    cam('wall', { fov: 50 });
    await s.wait(2.5);
  });
  console.log('standing: ' + folks.filter((a) => a.an.mode !== 'sit').length + ' of ' + folks.length + ', first on seat ' + seatOf(s, folks[0]));
}
/** every offer in the place, taken once, by everybody. Whatever breaks, breaks here and not in somebody's episode */
async function homes(s: Dir) {
  const [l, v] = (q.get('level') || 'lanes:open').split(':'),
    all = (q.get('who') || 'june,dez,toby,ada,wren,vic,ray').split(','),
    life = { whitlock: whitlockLife, police: policeLife, lanes: lanesLife }[l]!;
  let n = 0;
  for (const id of all) {
    await s.level(() => LEVELS[l](v));
    s.play(s.actor(id, 'door'));
    if (l === 'lanes') s.actor('dot', 'dot');
    if (l === 'whitlock' && v !== 'dark' && id !== 'lorraine') s.actor('lorraine', 'stove', undefined, s.w.obj.looks.lorraine);
    if (l === 'police') s.actor('gil', 'gildesk');
    life(s);
    await s.fadeIn(0.1);
    const seen = new Set<string>();
    for (;;) {
      const i = s.w.inter.find((x) => x.on && !seen.has(x.id));
      if (!i) break;
      seen.add(i.id);
      const p = i.p,
        a = E.player.a!,
        /* beside it, on whatever floor is there */
        t = Math.atan2(a.pos.x - p.x, a.pos.z - p.z) || PI;
      const x = p.x + Math.sin(t) * 0.5,
        z = p.z + Math.cos(t) * 0.5;
      a.put(x, s.w.phys.ground(x, z, Math.min(p.y, 1)), z, t + PI);
      E.player.pos = a.root.position;
      i.cb();
      n++;
      await s.until(() => !s.w.inter.includes(i) || i.on);
      await s.wait(0.05);
    }
    console.log(`${id}: ${seen.size} things. ${[...seen].join(' | ')}`);
  }
  s.note('Touched', String(n));
}
export const tries = { whitlock, birthday, police, lanes, bowl, thirtysix, homes };

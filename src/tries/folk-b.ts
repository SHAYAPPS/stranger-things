// The neighbors of writer B by themselves: walk among them, hear a whole story, see their looks, their places and their porch lights.
// Everything here takes &flags=fav.gil:2,gil.coat:side (what has happened so far), &found=keep-1955,brandt-page (what is in the shoebox),
// &pick=1 (which answers are given) and &v=dusk (which town).
import type { Dir } from '../story/director';
import type { Actor } from '../actors/actor';
import { LEVELS } from '../levels/index';
import { emptyRoom } from '../levels/empty';
import { E } from '../core/engine';
import { V } from '../core/util';
import { ui } from '../ui/ui';
import { LIGHTS, populate, TOWN, type Day } from '../play/folk';
import { minds } from '../play/talk';
import { season } from '../play/state';
import { asker, bot } from '../play/folk/telling';
import { CALLS, DESK, nightCall } from '../play/folk/callers';
const q = new URLSearchParams(location.search);
const DAYS: Day[] = ['mon', 'tue', 'wed', 'fri', 'sat', 'satdusk', 'week'];
/** which version of the town a day is played in */
const TOWNS: Record<Day, string> = { mon: 'day', tue: 'shore', wed: 'dusk', fri: 'fest', sat: 'day', satdusk: 'dusk', week: 'fest' };
/** who walks about, and who comes along */
const PARTY: Record<Day, string[]> = {
  mon: ['june', 'toby'],
  tue: ['ada'],
  wed: ['june', 'dez'],
  fri: ['wren', 'june'],
  sat: ['toby', 'june'],
  satdusk: ['ada'],
  week: ['june', 'toby', 'wren'],
};
const DAY = (q.get('day') || 'mon') as Day;
const list = (k: string, d: string[]) => (q.get(k) ? q.get(k)!.split(',') : d);
/** the people of these files, each story in one group */
const GROUPS = [
  ['brandt'],
  ['helmi', 'lempi'],
  ['gil', 'nora'],
  ['posy', 'dunn'],
  ['vera'],
  ['lou'],
  ['lorraine', 'nettie', 'marcus', 'vera'],
  ['mayor'],
  ['aalto'],
  ['nora', 'arlo'],
  ['ines', 'marisol', 'tomas'],
  ['lund'],
  ['ochoa', 'krug'],
  ['swede'],
  ['ostrander'],
  ['rose'],
  ['nettie'],
  ['reino'],
  ['tess'],
];
const MINE = [...new Set(GROUPS.flat())];
/** a bare room with flat ground all round it: a town's worth of places to stand, and it takes no time to build */
const field = () => {
  const w = emptyRoom('folk', '');
  w.phys.bounds = [-95, -30, 95, 60];
  w.phys.height = () => 0;
  return w;
};
/** begin again without touching what is saved for good */
function clean(pick = +(q.get('pick') || 0)) {
  season.met = {};
  season.fav = {};
  season.flags = {};
  season.found = [...list('found', [])];
  for (const x of list('flags', [])) {
    const [k, v] = x.split(':');
    if (k.startsWith('fav.')) season.fav[k.slice(4)] = +v;
    else season.flags[k] = v === undefined ? true : isNaN(+v) ? v : +v;
  }
  bot.pick = pick;
}
async function street(s: Dir, day: Day, at: number[], ids: string[] | undefined, v = q.get('v') || TOWNS[day], party = list('me', PARTY[day])) {
  await s.level(() => (v === 'empty' ? field() : v === 'shore' ? LEVELS.shore('grey') : LEVELS.town(`${v}-${day === 'satdusk' ? 'sat' : day}`)));
  const a = s.actor(party[0], [at[0], at[1]], at[2] ?? 0);
  s.play(a);
  party.slice(1).forEach((id, i) => {
    const b = s.actor(id, [at[0] - 1.1 - i * 0.6, at[1] + 0.4], at[2] ?? 0);
    b.follow = { a, d: 1.7 + i * 0.6 };
  });
  E.player.canLight = true;
  const f = populate(s, day, { only: ids });
  for (const id of ids || []) f.get(id);
  return f;
}
/** every line that is said goes to the console */
function aloud(s: Dir) {
  const say = s.say.bind(s);
  s.say = (id, text, o = {}) =>
    say(id, text, {
      ...o,
      start: () => {
        console.log(`LAB ${id}: ${text}`);
        o.start?.();
      },
    });
  /* what is overheard hangs in the air and is no subtitle */
  const u = ui as unknown as { heard?: (text: string, ...x: unknown[]) => unknown },
    heard = u.heard?.bind(ui);
  if (heard) u.heard = (text, ...x) => (console.log(`LAB ~ ${text}`), heard(text, ...x));
}
/** put the player in front of somebody, looking at them */
function goTo(s: Dir, a: Actor, d = 1.8) {
  const x = a.pos.x + Math.sin(a.yaw) * d,
    z = a.pos.z + Math.cos(a.yaw) * d,
    m = E.player.a!;
  m.put(x, s.w.phys.ground(x, z, a.pos.y + 0.5), z, a.yaw + Math.PI);
  E.player.pos = m.root.position;
  E.player.yaw = E.player.cy = m.yaw;
}
/** everything somebody has to say on this day, one press after another, until there is nothing new */
async function listen(s: Dir, a: Actor | undefined) {
  if (!a) return;
  goTo(s, a);
  await s.wait(1.4);
  const M = minds(s),
    m = M.all.find((x) => x.a === a);
  for (let i = 0; m && i < 12; i++) {
    const w = m.next(s.t);
    if (!w || (m.n >= (m.says.talks?.length || 0) && m.b >= [m.says.after ?? []].flat().length)) break;
    await M.speak(m);
    await s.wait(0.5);
  }
}
/** ?try=folk-b&id=vera&day=wed: one person on their day, and everything they say. &walk=1: you do the talking. &me=toby */
async function one(s: Dir) {
  clean();
  const ids = list('id', ['brandt']),
    f = await street(s, DAY, [0, -12, 0], ids);
  if (f.get(ids[0])) goTo(s, f.get(ids[0])!, 2.1);
  await s.fadeIn(0.2);
  if (q.has('walk')) return s.until(() => false);
  for (const id of ids) await listen(s, f.get(id));
}
/** ?try=folk-b-day&day=mon: everybody who is out on that day, to walk about in. &at=x,z,yaw */
async function day(s: Dir) {
  clean();
  await street(
    s,
    DAY,
    (q.get('at') || (DAY === 'mon' ? '74,-12,-1.57' : DAY === 'tue' ? '4,-13,0' : '0,-12,1.57')).split(',').map(Number),
    undefined,
  );
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/**
 * ?try=folk-b-story&id=brandt: one story through all its days, in the town. &v=empty: in a bare room, which takes no time.
 * &id=all&pick=all: everybody, once with every answer. What is said is written to the console.
 */
async function story(s: Dir) {
  const ids = list('id', ['brandt']),
    groups = ids[0] === 'all' ? GROUPS : [ids],
    v = q.get('v') || (ids[0] === 'all' ? 'empty' : undefined);
  aloud(s);
  for (const pick of q.get('pick') === 'all' ? [0, 1, 2, 3] : [+(q.get('pick') || 0)])
    for (const g of groups) {
      clean(pick);
      for (const d of list('day', DAYS) as Day[]) {
        if (!g.some((i) => TOWN[i]?.days[d])) continue;
        console.log(`LAB == ${g[0]} ${d} ${pick}`);
        const f = await street(s, d, [0, -12, 0], g, v || (d === 'satdusk' ? 'empty' : undefined));
        await s.fadeIn(0.1);
        for (const i of g) await listen(s, f.get(i));
        /* and then they stand about for a while, near enough to hear what is not meant for them */
        for (const i of g)
          if (TOWN[i].here && f.get(i)) {
            goTo(s, f.get(i)!, 3.2);
            await s.wait(11);
          }
        await s.wait(0.4);
      }
      console.log(`LAB -- ${JSON.stringify({ fav: season.fav, flags: season.flags, found: season.found })}`);
    }
}
/** ?try=folk-b-look&ids=brandt,helmi&day=mon: people side by side on Main Street by day, dressed for that day, 4 seconds for each six. &back, &face, &yaw=0.8 */
async function look(s: Dir) {
  clean();
  const ids = list('ids', MINE).filter((i) => TOWN[i]),
    face = q.has('face'),
    per = face ? 4 : 6,
    gap = face ? 0.62 : 0.95;
  const X = 4,
    Z = -12.4;
  await s.level(() => (q.get('v') === 'empty' ? field() : LEVELS.town(q.get('v') || 'day-tue')));
  await s.fadeIn(0.05);
  await s.cut(async () => {
    for (let i = 0; i < ids.length; i += per) {
      const there = new Set(s.w.scene.children),
        l = ids.slice(i, i + per).map((id, k, L) => {
          const sp = TOWN[id].days[DAY] || Object.values(TOWN[id].days)[0],
            a = s.actor(id, [X + (k - (L.length - 1) / 2) * gap, Z], q.has('back') ? Math.PI : +(q.get('yaw') || 0)),
            sits = sp?.sits || ['sit', 'doze'].includes(sp?.do || '');
          a.busy(sp?.do && !sits ? sp.do : 'stand');
          TOWN[id].dress?.({ s, day: DAY, me: asker({ day: DAY, me: '' }), a });
          if (a.an.mode !== 'kneel') a.an.mode = 'loco';
          a.ground = true;
          return a;
        });
      console.log(`LAB ${l.map((a) => TOWN[a.id].name).join(', ')}`);
      s.shot(
        face
          ? { from: [X, 1.6, Z + 2.15], to: [X, 1.6, Z + 2.1], look: [X, 1.55, Z], fov: 34, dur: 30 }
          : { from: [X, 1.45, Z + 4.8], to: [X, 1.45, Z + 4.75], look: [X, 0.92, Z], fov: 38, dur: 30 },
      );
      await s.until(() => s.t > 2 + (i / per + 1) * 4);
      l.forEach((a) => a.remove());
      /* and what they had standing beside them, but not the mesh that everybody in the street shares */
      for (const o of [...s.w.scene.children]) if (!there.has(o) && o.name !== 'street') o.removeFromParent();
    }
  });
}
/** ?try=folk-b-places&day=mon&ids=...: everybody where they stand on that day, 3 seconds each from the third second on. &side=0.7 turns the camera round them */
async function places(s: Dir) {
  clean();
  const ids = list('ids', MINE).filter((i) => TOWN[i]?.days[DAY]),
    f = await street(s, DAY, [0, -12, 0], undefined);
  await f.ready();
  console.log(`LAB ${DAY}: ${ids.join(' ')}`);
  await s.fadeIn(0.05);
  await s.cut(
    async () => {
      for (const [i, id] of ids.entries()) {
        const a = f.get(id);
        if (a) {
          const y = a.yaw + +(q.get('side') || 0.45),
            d = +(q.get('d') || 3.4),
            h = a.pos.y + a.look.h * (a.an.mode === 'loco' ? 0.62 : 0.5),
            p = V(a.pos.x + Math.sin(y) * d, a.pos.y + 1.45, a.pos.z + Math.cos(y) * d);
          ui.note(`${TOWN[id].name}, ${DAY}`, `${TOWN[id].days[DAY]!.do || 'stand'} at ${a.pos.x.toFixed(1)}, ${a.pos.z.toFixed(1)}`);
          s.shot({ from: p, look: V(a.pos.x, h, a.pos.z), fov: 34, dur: 9, ease: 'lin' });
        }
        await s.until(() => s.t > 3 + (i + 1) * 3);
      }
    },
    { bars: false },
  );
}
/**
 * ?try=folk-b-check: every day once with everybody on it, and what is wrong with where they stand, in the console (LAB). &day=mon,wed for only these.
 * &all: the others too, not only mine
 * &map: a plan of Main Street first, two characters to the metre: # something stands there, . sidewalk, blank street, = a step up, @ somebody. And all marks
 */
async function check(s: Dir) {
  clean();
  for (const d of list('day', ['mon', 'tue', 'wed', 'fri', 'sat', 'week']) as Day[]) {
    const f = await street(s, d, d === 'tue' ? [4, -13, 0] : [0, -12, 0], undefined);
    await f.ready();
    await s.wait(0.3);
    const w = s.w,
      A = [...f.all.values()];
    if (q.has('map')) {
      console.log(`LAB marks ${Object.entries(w.marks).map(([k, m]) => `${k} ${(m as number[]).map((x) => +x.toFixed(2)).join(' ')}`).join(' | ')}`); // prettier-ignore
      console.log(`LAB map ${d}     x ${Array.from({ length: 15 }, (_, i) => String(i * 10 - 64).padEnd(20)).join('')}`);
      for (let z = -21; z <= -2.9; z += 0.5) {
        let l = '';
        for (let x = -64; x < 81; x += 0.5) {
          const p = V(x, w.phys.ground(x, z, 0.7), z),
            r = p.clone();
          w.phys.resolve(r, 0.28, 1.5);
          l += A.some((a) => Math.hypot(a.pos.x - x, a.pos.z - z) < 0.36)
            ? '@'
            : r.distanceTo(p) > 0.05
              ? '#'
              : p.y > 0.25
                ? '='
                : p.y > 0.07
                  ? '.'
                  : ' ';
        }
        console.log(`LAB map ${z.toFixed(1).padStart(6)} ${l}`);
      }
    }
    console.log(`LAB == ${d}: ${A.length} people. No place for: ${f.lost.join(', ') || 'nobody'}`);
    for (const id of q.has('all') ? f.all.keys() : MINE) {
      const a = f.all.get(id);
      if (!a) continue;
      const bad: string[] = [],
        q = a.pos.clone(),
        g = w.phys.ground(a.pos.x, a.pos.z, a.pos.y + 0.6),
        sits = a.an.mode !== 'loco';
      if (!sits && a.ground) w.phys.resolve(q, a.r, 1.5);
      if (q.distanceTo(a.pos) > 0.06) bad.push(`in something: out at ${q.x.toFixed(2)}, ${q.z.toFixed(2)}`);
      if (!sits && a.ground && Math.abs(g - a.pos.y) > 0.05) bad.push(`ground at ${g.toFixed(2)}`);
      /* somebody to talk to stands where you can get at them: a metre and a half in front there is floor */
      const p = V(a.pos.x + Math.sin(a.yaw) * 1.4, a.pos.y, a.pos.z + Math.cos(a.yaw) * 1.4),
        r = p.clone();
      w.phys.resolve(r, 0.3, 1.5);
      if (r.distanceTo(p) > 0.3) bad.push('no room in front');
      for (const b of A) {
        const n = b.pos.distanceTo(a.pos);
        if (b !== a && n < 0.75) bad.push(`${b.id} is ${n.toFixed(2)} m away`);
      }
      console.log(`LAB ${bad.length ? 'BAD' : 'ok '} ${id} ${a.pos.x.toFixed(1)}, ${a.pos.y.toFixed(2)}, ${a.pos.z.toFixed(1)} ${bad.join('; ')}`);
    }
  }
}
/** ?try=folk-b-lights&id=brandt: what each porch light says, never met; &flags=fav.brandt:3 and brought to its end */
async function lights(s: Dir) {
  clean();
  aloud(s);
  await s.level(() => LEVELS.town('final'));
  s.play(s.actor('vic', [0, -12], 0));
  await s.fadeIn(0.2);
  const l = Object.entries(LIGHTS)
    .filter(([id]) => !q.get('id') || q.get('id')!.split(',').includes(id))
    .sort((a, b) => +!a[1].known?.() - +!b[1].known?.() || (a[1].order ?? 50) - (b[1].order ?? 50));
  for (const [id, x] of l) {
    ui.note(id, String(x.light));
    const t = x.line();
    for (const [who, text, how] of x.call?.() || (t ? [[x.who || id, t] as [string, string]] : [])) await s.say(who, text, { ...how, radio: true });
    await s.wait(0.4);
  }
}
/** ?try=folk-b-calls: the night callers, all of them, out of one radio */
async function calls(s: Dir) {
  clean();
  aloud(s);
  await s.level(() => field());
  s.play(s.actor('ray', [0, 0], 0));
  await s.fadeIn(0.2);
  for (const e of Object.keys(CALLS)) {
    ui.note('episode ' + e);
    nightCall(s, +e);
    await s.until(() => !!season.flags['callers.' + e]);
    await s.wait(s.fast ? 1 : 1.5 + 4.5 * CALLS[+e].length);
  }
  for (const [who, text, name] of DESK) await s.say(who, text, { radio: true, name });
}
export const tries = {
  'folk-b': one,
  'folk-b-day': day,
  'folk-b-story': story,
  'folk-b-look': look,
  'folk-b-places': places,
  'folk-b-check': check,
  'folk-b-lights': lights,
  'folk-b-calls': calls,
};

// The neighbors of writer A by themselves: walk among them, hear a whole story, see their looks, their things, their places and their porch lights.
// Everything here takes &flags=fav.koski:2,koski.burner:in (what has happened so far), &pick=1 (which answers are given), &v=dusk (which town)
// and &me=toby,june (who walks up, and who is with them).
import type { Dir } from '../story/director';
import type { Actor } from '../actors/actor';
import { LEVELS } from '../levels/index';
import { VOICE } from '../actors/cast';
import { World } from '../core/world';
import { mat } from '../gfx/materials';
import { E } from '../core/engine';
import { PI, V } from '../core/util';
import { ui } from '../ui/ui';
import { thing } from '../story/kit';
import { LIGHTS, populate, TOWN, type Day } from '../play/folk';
import { minds } from '../play/talk';
import { season } from '../play/state';
import { FINDS, show } from '../play/finds';
import { asker, bot } from '../play/folk/kit-a';
import { splice } from '../play/folk/pelto';
import * as T from '../play/folk/things-a';
const q = new URLSearchParams(location.search);
const DAYS: Day[] = ['mon', 'tue', 'wed', 'fri', 'sat', 'satdusk', 'week'];
/** which version of the town a day is played in */
const TOWNS: Record<Day, string> = { mon: 'day', tue: 'shore', wed: 'dusk-wed', fri: 'fest', sat: 'day-sat', satdusk: 'lanes', week: 'fest-week' };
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
  ['koski'],
  ['fern'],
  ['wally', 'tina'],
  ['peltier', 'luc'],
  ['della'],
  ['toivo'],
  ['kivela', 'arvo'],
  ['corinne'],
  ['onni'],
  ['curtis'],
  ['dot'],
  ['kyle', 'connie'],
];
const MINE = GROUPS.flat();
/** flat ground and Monday's daylight: a town's worth of places to stand, and it takes no time to build */
const field = () => {
  const w = new World(0);
  w.name = 'folk';
  w.env = {
    sky: { top: '#3a6ba6', mid: '#8fb2ca', low: '#e8dcc4', sun: [-0.5, 0.5, 0.7], sunCol: '#fff0d0', sunSize: 0.3, cloud: 0.4 } as any,
    fog: { c: '#b2c0c8', d: 0.004, max: 0.8 },
    sun: { c: '#ffe0b4', i: 3.4, dir: [-0.5, 0.52, 0.69] },
    hemi: { s: '#a2c0e0', g: '#94785a', i: 1.4 },
    env: 0.85,
    amb: 'town',
    surface: 'concrete',
    post: { exposure: 0.95 },
  };
  w.phys.bounds = [-95, -30, 95, 60];
  w.phys.height = () => 0;
  w.b.use(mat('concrete'), '#a8a49c').box(0, -0.2, 15, 190, 0.2, 90);
  w.b.build(w.scene);
  return w;
};
/** begin again without touching what is saved for good */
function clean(pick = +(q.get('pick') || 0)) {
  season.met = {};
  season.fav = {};
  season.flags = {};
  season.found = list('found', []);
  for (const x of list('flags', [])) {
    const [k, v] = x.split(':');
    if (k.startsWith('fav.')) season.fav[k.slice(4)] = +v;
    else season.flags[k] = v === undefined ? true : isNaN(+v) ? v : +v;
  }
  bot.pick = pick;
}
/** everything that is said, in the console */
function log(s: Dir) {
  const say = s.say.bind(s);
  s.say = (id, text, o = {}) =>
    say(id, text, {
      ...o,
      start: () => {
        console.log(`LAB ${id}: ${text}`);
        o.start?.();
      },
    });
}
/** nobody has to answer: when a question has been up for a second and a half, &pick= does. The same goes for a telephone */
function answers(s: Dir) {
  let t = 0;
  s.hook((dt) => {
    const w = s.want;
    t = w?.k === 'mini' ? t + dt : 0;
    if (t > 1.5) {
      t = 0;
      w!.auto?.();
    }
  });
}
async function street(s: Dir, day: Day, at: number[], ids: string[] | undefined, v = q.get('v') || TOWNS[day], party = list('me', PARTY[day])) {
  /* the lanes are a level of their own; without them the league meets in the street */
  const lanes = v === 'lanes' && (LEVELS as any).lanes;
  await s.level(() =>
    v === 'empty' ? field() : v === 'shore' ? LEVELS.shore('grey') : lanes ? lanes('league') : LEVELS.town(v === 'lanes' ? 'dusk' : v),
  );
  const door = lanes && s.w.marks.door;
  if (door) at = [door[0], door[2], PI];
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
/** put the player in front of somebody, looking at them */
function goTo(s: Dir, a: Actor, d = 1.8, turn = 0) {
  const y = a.yaw + turn,
    x = a.pos.x + Math.sin(y) * d,
    z = a.pos.z + Math.cos(y) * d,
    m = E.player.a!;
  m.put(x, s.w.phys.ground(x, z, a.pos.y + 0.5), z, y + PI);
  E.player.pos = m.root.position;
  E.player.yaw = E.player.cy = m.yaw;
  for (const o of s.w.actors as Actor[]) if (o.follow?.a === m) o.put(x - Math.cos(y) * 0.9, m.pos.y, z + Math.sin(y) * 0.9 + 0.3, m.yaw);
}
/** everything somebody has to say on this day, and everything one can do with them, one press after another, until there is nothing new */
async function listen(s: Dir, a: Actor | undefined) {
  if (!a) return;
  goTo(s, a);
  await s.wait(1.4);
  const M = minds(s),
    m = M.all.find((x) => x.a === a);
  for (let i = 0; m && i < 14; i++) {
    await s.until(() => !E.cine && !s.modal);
    const it = s.w.inter.find((n) => n.on && n !== m.it && (n.obj === m.it.obj || n.p.distanceTo(a.pos) < 1.7) && !n.id.startsWith('talk '));
    if (it) {
      console.log(`LAB [${it.label}]`);
      it.cb();
      await s.wait(0.3);
      await s.until(() => !E.cine && !s.modal && !s.line);
      if (it.on && s.w.inter.includes(it)) it.on = false;
      continue;
    }
    const w = m.next(s.t);
    if (!w || (m.n >= (m.says.talks?.length || 0) && m.b >= [m.says.after ?? []].flat().length)) break;
    await M.speak(m);
    await s.wait(0.5);
  }
  /* and what is said on the way back */
  goTo(s, a, 7);
  await s.wait(1.5);
  await s.until(() => !s.line);
}
/** ?try=folk-a&id=koski&day=wed: one person on their day, and everything they say. &walk: you do the talking. &back: seen from the other side */
async function one(s: Dir) {
  clean();
  log(s);
  const ids = list('id', ['koski']),
    f = await street(s, DAY, DAY === 'tue' ? [4, -13, 0] : [0, -12, 0], q.has('all') ? undefined : ids);
  if (f.get(ids[0])) goTo(s, f.get(ids[0])!, 2.1, +(q.get('turn') || 0));
  await s.fadeIn(0.2);
  if (q.has('walk')) return s.until(() => false);
  answers(s);
  for (const id of ids) await listen(s, f.get(id));
}
/** ?try=folk-a-day&day=mon: everybody who is out on that day, to walk about in. &at=x,z,yaw */
async function day(s: Dir) {
  clean();
  await street(
    s,
    DAY,
    (q.get('at') || (DAY === 'mon' ? '-50,-12,1.57' : DAY === 'tue' ? '4,-13,0' : '-36,-12,1.57')).split(',').map(Number),
    undefined,
  );
  await s.fadeIn(0.2);
  await s.until(() => false);
}
/**
 * ?try=folk-a-story&id=koski: one story through all its days, in the town. &v=empty: in a bare room, which takes no time.
 * &id=all&pick=all: everybody, once with every answer, in the bare room unless &v=town. What is said is written to the console.
 */
async function story(s: Dir) {
  log(s);
  answers(s);
  const ids = list('id', ['koski']),
    groups = ids[0] === 'all' ? GROUPS : [ids],
    v = q.get('v') === 'town' ? undefined : q.get('v') || (ids[0] === 'all' ? 'empty' : undefined);
  for (const pick of q.get('pick') === 'all' ? [0, 1, 2] : [+(q.get('pick') || 0)])
    for (const g of groups) {
      clean(pick);
      for (const d of list('day', DAYS) as Day[]) {
        if (!g.some((i) => TOWN[i]?.days[d])) continue;
        console.log(`LAB == ${g[0]} ${d} ${pick}`);
        const f = await street(s, d, [0, -12, 0], g, v);
        await s.fadeIn(0.1);
        for (const i of g) await listen(s, f.get(i));
        if (d === 'wed' && g.includes('wally') && season.flags['pelto.can']) {
          season.flags['pelto.half'] = true;
          console.log('LAB -- Thursday, in the booth of the Vista');
          await splice(s);
        }
        await s.wait(0.4);
      }
      console.log(`LAB -- ${JSON.stringify({ fav: season.fav, flags: season.flags, found: season.found })}`);
      for (const i of [...g, ...(g[0] === 'della' ? ['tierney'] : [])])
        console.log(
          `LAB (${i}'s light) ${LIGHTS[i]?.line()} ${JSON.stringify(LIGHTS[i]?.then?.() || LIGHTS[i]?.call?.() || '')} known: ${LIGHTS[i]?.known?.()}`,
        );
    }
}
/** ?try=folk-a-look&ids=koski,fern&day=mon: people side by side in a plain room, dressed for that day, 4 seconds for each six. &back, &face, &yaw=0.8, &d=1.4 */
async function look(s: Dir) {
  clean();
  const ids = list('ids', MINE).filter((i) => TOWN[i]),
    face = q.has('face'),
    per = +(q.get('per') || (face ? 4 : 6)),
    gap = +(q.get('gap') || (face ? 0.62 : 0.95));
  await s.level(() => field());
  await s.fadeIn(0.05);
  await s.cut(async () => {
    for (let i = 0; i < ids.length; i += per) {
      const l = ids.slice(i, i + per).map((id, k, L) => {
        const n = TOWN[id],
          sp = n.days[DAY] || Object.values(n.days)[0],
          a = s.actor(id, [(k - (L.length - 1) / 2) * gap, 0, -1.4], q.has('back') ? PI : +(q.get('yaw') || 0)),
          sits = sp?.sits || ['sit', 'doze'].includes(sp?.do || '');
        a.busy(sp?.do && !sits ? sp.do : 'stand');
        n.dress?.({ s, day: DAY, me: asker({ day: DAY, me: '' }), a });
        a.an.mode = 'loco';
        a.ground = true;
        return a;
      });
      ui.note(DAY, l.map((a) => TOWN[a.id].name).join('   '));
      const dd = +(q.get('d') || (face ? 0.75 + 1.4 : 3.4 + 1.4)) - 1.4,
        hy = +(q.get('h') || (face ? 1.55 : 0.92)),
        x = +(q.get('x') || 0);
      s.shot({ from: [x, hy + (face ? 0.05 : 0.5), dd], to: [x, hy + (face ? 0.05 : 0.5), dd - 0.05], look: [x, hy, -1.4], fov: +(q.get('fov') || (face ? 34 : 38)), dur: 30 }); // prettier-ignore
      await s.until(() => s.t > 2 + (i / per + 1) * 4);
      l.forEach((a) => a.remove());
    }
  });
}
/** ?try=folk-a-places&day=mon&ids=...: everybody where they stand on that day, 3 seconds each from the third second on. &side=0.7 turns the camera round them, &d=3.4 */
async function places(s: Dir) {
  clean();
  const ids = list('ids', MINE).filter((i) => TOWN[i]?.days[DAY]),
    f = await street(s, DAY, DAY === 'tue' ? [40, -10, 0] : [90, -12, 0], q.has('only') ? ids : undefined);
  await f.ready();
  console.log(`LAB ${DAY}: ${ids.join(' ')}`);
  await s.fadeIn(0.05);
  await s.cut(
    async () => {
      for (const [i, id] of ids.entries()) {
        const a = f.get(id);
        if (a) {
          const d = +(q.get('d') || 3.4),
            h = a.pos.y + a.look.h * (a.an.mode === 'loco' ? 0.62 : 0.5),
            /* from the first side from which nothing is in the way */
            free = [+(q.get('side') || 0.45), -0.45, 0.05, 0.9, -0.9, 1.4, -1.4, 2.2, -2.2].map((side) => {
              const y = a.yaw + side,
                v = V(Math.sin(y), 0.16, Math.cos(y)).normalize(),
                at = V(a.pos.x, h + 0.25, a.pos.z);
              return { r: Math.min(d, s.w.phys.ray(at, v, d + 0.3, true) - 0.15), v, at };
            }),
            best = free.find((f) => f.r > d * 0.9) || free.sort((f, g) => g.r - f.r)[0],
            p = best.at.addScaledVector(best.v, best.r);
          ui.note(`${TOWN[id].name}, ${DAY}`, `${TOWN[id].days[DAY]!.do || 'stand'} at ${a.pos.x.toFixed(1)}, ${a.pos.z.toFixed(1)}`);
          s.shot({ from: p, look: V(a.pos.x, h, a.pos.z), fov: 34, dur: 9, ease: 'lin' });
        }
        await s.until(() => s.t > 3 + (i + 1) * 3);
      }
    },
    { bars: false },
  );
}
/** ?try=folk-a-check: every day once with everybody on it, and what is wrong with where they stand, in the console (LAB). &day=mon,wed for only these */
async function check(s: Dir) {
  clean();
  for (const d of list('day', ['mon', 'tue', 'wed', 'fri', 'sat', 'week']) as Day[]) {
    const f = await street(s, d, d === 'tue' ? [4, -13, 0] : [0, -12, 0], undefined);
    await f.ready();
    await s.wait(0.3);
    const w = s.w,
      A = [...f.all.values()];
    console.log(`LAB == ${d}: ${A.length} people. No place for: ${f.lost.join(', ') || 'nobody'}`);
    for (const id of MINE) {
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
        if (b === a) continue;
        if (n < 0.75) bad.push(`${b.id} is ${n.toFixed(2)} m away`);
        /* two voices that can be heard at the same time are told apart by their pitch */
        if (n < 6 && Math.abs(VOICE[b.id].p - VOICE[id].p) < 0.03) bad.push(`speaks as high as ${b.id}, ${n.toFixed(1)} m away`);
      }
      const job = TOWN[id].days[d]!.do;
      if (job && !['stand', 'sit'].includes(job) && !a.an.busy && !a.an.carry) bad.push(`hands do not know "${job}"`);
      const lamp = LIGHTS[id]?.light ?? TOWN[id].light;
      if (w.obj.lights && lamp !== undefined && !w.obj.lights.where(typeof lamp === 'number' ? 'house' + lamp : lamp)) bad.push(`no lamp "${lamp}"`);
      console.log(`LAB ${bad.length ? 'BAD' : 'ok '} ${id} ${a.pos.x.toFixed(1)}, ${a.pos.y.toFixed(2)}, ${a.pos.z.toFixed(1)} ${bad.join('; ')}`);
    }
  }
}
/** ?try=folk-a-lights&id=koski: what each porch light says, never met; &flags=fav.koski:3 and brought to its end */
async function lights(s: Dir) {
  clean();
  await s.level(() => field());
  s.play(s.actor('vic', [0, 0], 0));
  await s.fadeIn(0.2);
  const l = Object.entries(LIGHTS)
    .filter(([id]) => (q.get('id') ? q.get('id')!.split(',').includes(id) : MINE.includes(id) || id === 'tierney'))
    .sort((a, b) => +!a[1].known?.() - +!b[1].known?.() || (a[1].order ?? 50) - (b[1].order ?? 50));
  for (const [id, x] of l) {
    ui.note(id, String(x.light));
    const t = x.line();
    for (const [who, text, how] of x.call?.() || (t ? [[x.who || id, t] as [string, string], ...(x.then?.() || [])] : []))
      await s.say(who, text, { ...how, radio: true });
    await s.wait(0.4);
  }
}
/** everything they carry, wear or sit on, by name */
const PROPS: Record<string, [draw: (b: any) => void, size: number, y?: number]> = {
  'pie, apple': [(b) => T.pie(b, 'apple'), 0.5],
  'pie box': [T.pieBox, 0.55],
  'table lamp': [T.lamp, 0.7],
  shoebox: [T.shoebox, 0.6],
  burner: [T.burner, 0.2],
  'burner, 1953': [T.burner1953, 0.22],
  'film can': [(b) => T.filmCan(b, 2), 0.5],
  'paper bag': [T.bag, 0.55],
  pasty: [T.pasty, 0.32],
  napkins: [T.napkins, 0.3],
  'red coat': [T.redCoat, 1.6, 1.3],
  rack: [(b) => T.rack(b, { red: true }), 2.6],
  notebook: [T.notebook, 0.35],
  chair: [T.chair, 1.6],
  watch: [T.watch, 0.18],
  'four watches': [T.watches, 0.35],
  letter: [T.letter, 0.4],
  hanger: [T.hanger, 0.6, 0.3],
  'phone on a stool': [T.phoneOnStool, 1.4],
  pumpkins: [(b) => T.pumpkins(b, 5), 1.3],
  'under a blanket': [T.blanketed, 1.9],
  shoes: [T.shoes, 0.6, 0.45],
  'house balls': [T.balls, 1.8],
  poster: [T.poster, 0.7, 0.35],
};
/** ?try=folk-a-props&ids=chair,shoes: things by themselves, two seconds each from the second second on; six of them in one picture with &six */
async function props(s: Dir) {
  clean();
  const ids = list('ids', Object.keys(PROPS)).filter((i) => PROPS[i]),
    per = +(q.get('per') || 6);
  await s.level(() => field());
  await s.fadeIn(0.05);
  await s.cut(
    async () => {
      for (let i = 0; i < ids.length; i += per) {
        const g = ids.slice(i, i + per).map((id, k, L) => {
          const [draw, size, y = 0] = PROPS[id],
            o = thing(
              s.w,
              [((k % 3) - Math.min(1, (L.length - 1) / 2)) * 1.12, (k < 3 ? 1.12 : 0) + y / size, 0],
              draw as any,
              +(q.get('yaw') || 0.4),
            );
          o.scale.setScalar(1 / size);
          return o;
        });
        ui.note('', ids.slice(i, i + per).join(' · '));
        s.shot({ from: [0, 1.75, 3.6], look: [0, 1.02, 0], fov: 42, dur: 30 });
        await s.until(() => s.t > 2 + (i / per + 1) * 2);
        g.forEach((o) => o.removeFromParent());
      }
    },
    { bars: false },
  );
}
/** ?try=folk-a-notes&ids=fern-slip: the pages, slips and pictures of these people, held up as if they had just been found */
async function notes(s: Dir) {
  clean();
  await s.level(() => field());
  s.play(s.actor('june', [0, 0], 0));
  await s.fadeIn(0.1);
  for (const id of list('ids', ['fern-slip', 'pelto-frame', 'tierney-notebook'])) await show(s, FINDS.get(id)!, true);
}
export const tries = {
  'folk-a': one,
  'folk-a-day': day,
  'folk-a-story': story,
  'folk-a-look': look,
  'folk-a-places': places,
  'folk-a-check': check,
  'folk-a-lights': lights,
  'folk-a-props': props,
  'folk-a-notes': notes,
};

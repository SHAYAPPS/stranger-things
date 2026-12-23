// The loft by itself. For a person: ?try=loft&day=mon&who=toby&at=garage. For the machine: loft-ways, loft-line, loft-touch, loft-check.
import * as THREE from 'three';
import type { Dir } from '../story/director';
import { climb, loft, loftLife } from '../levels/loft';
import type { Domino } from '../levels/loft/domino';
import type { Beep } from '../levels/loft/things';
import type { Below } from '../levels/loft/light';
import type { Shelf } from '../levels/loft/shelf';
import type { Toy } from '../levels/loft/life';
import { playTape, TAPE } from '../levels/loft/toys';
import type { Inter, World } from '../core/world';
import type { Builder } from '../gfx/builder';
import { E } from '../core/engine';
import { A } from '../core/audio';
import { C, PI, rng, V } from '../core/util';
import { Dog } from '../actors/creatures';
import { define, type Kind } from '../play/finds';
import { season } from '../play/state';
import { mat } from '../gfx/materials';
import { ui } from '../ui/ui';
const q = new URLSearchParams(location.search),
  say = (...a: any[]) => console.log('LAB', ...a);
/** who is there on which day, where, and what they are doing */
const CAST: Record<string, [string, string, string?][]> = {
  mon: [['june', 'june', 'sit'], ['toby', 'toby', 'kneel'], ['dez', 'dez'], ['ray', 'bench']],
  tue: [['wren', 'bed', 'sit'], ['june', 'talk2'], ['dez', 'talk3']],
  sat: [['toby', 'last'], ['june', 'talk1'], ['dez', 'talk3'], ['ray', 'stove']],
  week: [['june', 'talk1'], ['toby', 'last'], ['dez', 'talk3'], ['wren', 'window'], ['ray', 'bench']],
  night: [['june', 'start']],
}; // prettier-ignore
/** all of them at their places, and Moose. `who` is the one you are */
async function open(s: Dir, day: string, who: string, at?: string) {
  const w = await s.level(() => loft(day)),
    all: Record<string, any> = {};
  for (const [id, m, mode] of CAST[day]) {
    if (id === who) continue;
    const a = (all[id] = s.actor(id, m));
    if (mode === 'sit' && m === 'bed') (a.put(-3.36, w.at('bed').y - 0.12, -2.9, PI / 2), (a.an.mode = 'sit'));
    else if (mode === 'kneel') a.an.mode = 'kneel';
  }
  const p = s.actor(who, at || (CAST[day].find((c) => c[0] === who)?.[1] ?? 'start'));
  s.play(p);
  E.player.canLight = true;
  const dog = new Dog().add(w).put(w.obj.attic.basket.p.x, w.at('basket').y, w.obj.attic.basket.p.z, 0.4);
  dog.sitT = 1;
  return { w, all, p, dog };
}
/** walk about, touch everything. &day= mon tue sat week night, &who=, &at= any mark (garage, foot, street, start) */
async function roam(s: Dir) {
  const day = q.get('day') || 'mon',
    { dog, w } = await open(s, day, q.get('who') || (day === 'tue' ? 'wren' : day === 'sat' ? 'toby' : 'june'), q.get('at') || undefined);
  if (q.has('finds')) made(+(q.get('finds') || 30), w);
  loftLife(s, { dog });
  await s.fadeIn(0.4);
  await s.until(() => false);
}
/** walks from point to point the way a person at the keys would, right up against things */
async function steer(s: Dir, to: [number, number][]) {
  const i = E.input,
    was = i.virt;
  let k = 0,
    t = 0;
  await s.p<void>((res) =>
    s.hook((dt) => {
      const p = E.player.pos;
      while (k < to.length && Math.hypot(to[k][0] - p.x, to[k][1] - p.z) < 0.12) (k++, (t = 0));
      if (k >= to.length || (t += dt) > 5) {
        i.virt = was && { x: 0, y: 0 };
        return res();
      }
      E.player.cy = Math.atan2(to[k][0] - p.x, to[k][1] - p.z);
      i.virt = { x: 0, y: 1 };
    }),
  );
}
/** down the ladder, under the workbench, out again, over the pit's edge, up the ladder */
async function ways(s: Dir) {
  const { w } = await open(s, 'mon', 'toby', 'start');
  let n = 0;
  w.obj.creaks.onCreak = (i: number) => say('creak', i, ++n);
  await s.fadeIn(0.2);
  await climb(s, false);
  await s.go('To the workbench', 'bench', 0.6);
  /* crawling needs a hand on the stick: the automated player looks for its way standing up */
  w.inter.find((i: any) => i.id === 'den')!.cb();
  await steer(s, [[-1.95, -3.3], [-1.95, -4.02], [-3.2, -4.02]]); // prettier-ignore
  const low = E.player.crouch;
  await steer(s, [[-4.25, -4.0], [-4.28, -3.55]]); // prettier-ignore
  say('in the other office at', E.player.pos.toArray().map((x) => x.toFixed(2)).join(' '), 'crouching below', low, 'and in there', E.player.crouch); // prettier-ignore
  if (!low || E.player.crouch || E.player.pos.x > -3.9) throw new Error('that was no crawling');
  await s.wait(0.5);
  E.player.crouch = true;
  await steer(s, [[-4.25, -4.0], [-1.95, -4.02], [-1.95, -3.2]]); // prettier-ignore
  say('out at', E.player.pos.x.toFixed(2), E.player.pos.z.toFixed(2), 'crouching', E.player.crouch);
  if (E.player.crouch || E.player.pos.z < -3.5) throw new Error('nobody came out');
  await climb(s, true);
  for (const c of w.obj.creaks.p) await s.go('Tread on it', [c.x, c.z], 0.25);
  await s.go('To the window', 'window', 0.6);
  if (n < 2) throw new Error('the boards do not creak: ' + n);
}
/** the whole line, first without its last piece, then with it */
async function line(s: Dir) {
  const { w } = await open(s, q.get('day') || 'sat', 'toby', 'last'),
    D: Domino = w.obj.domino,
    c = w.obj.cams;
  await s.fadeIn(0.2);
  if (!q.has('whole')) {
    D.setLast(false);
    const ok = await D.run(undefined, { from: D.n - 40, speed: 1.4 });
    if (ok) throw new Error('it rang although the last one is missing');
    await s.wait(0.6);
  }
  D.reset().setLast(true);
  let k = 0;
  const cuts: [number, any][] = [[0, c.first], [60, c.sofa], [150, c.line], [215, c.room], [300, c.last]]; // prettier-ignore
  const t0 = s.t;
  s.cut(async () => {
    const rang = await D.run((i, n) => {
      if (k < cuts.length && i >= cuts[k][0]) s.shot({ ...cuts[k++][1], dur: 9 });
      if (i === n - 1) say('last piece at', (s.t - t0).toFixed(1), 's of', n);
    });
    say('rang', rang);
    if (!rang) throw new Error('no bell');
  });
  await s.until(() => D.fallen && !D.running);
  await s.wait(2.5);
}
/** five things that beep, one after the other */
async function beeps(s: Dir) {
  const { w } = await open(s, 'tue', 'wren', 'start'),
    B: Record<string, Beep> = w.obj.beeps;
  await s.fadeIn(0.2);
  for (const b of Object.values(B)) {
    let t = 0,
      on = true;
    const off = s.hook((dt) => {
      t += dt;
      const o = t % 0.8 < 0.4;
      if (o !== on) {
        b.blink((on = o));
        if (o) A.sfx('coin', { p: b.p, v: 0.4, r: 1.6 });
      }
    });
    await s.go(b.name, b.stand, 0.6);
    say(
      b.id,
      'reached, it is',
      b.p.distanceTo(E.player.pos.clone().setY(b.p.y)).toFixed(2),
      'm away, height over the floor',
      (b.p.y - 3.1).toFixed(2),
    );
    await s.wait(1.6);
    off();
    b.blink(false);
  }
}
/** as many made-up finds as you like, spread over the kinds the way the real ones are */
function made(n: number, w: World) {
  const r = rng(5),
    kinds: [Kind, number][] = [['keep', 36], ['tape', 12], ['card', 24], ['loon', 9], ['lamp', 8], ['note', 6]], // prettier-ignore
    all = kinds.reduce((a, k) => a + k[1], 0),
    ids: string[] = [];
  for (const [kind, m] of kinds)
    for (let i = 0; i < m; i++) {
      const id = `made-${kind}-${i}`,
        col = '#' + C(['#a83a2c', '#c89a3c', '#3f6a5a', '#3f5a6a', '#d8c8a0', '#6a4a7a'][i % 6]).getHexString();
      define({
        id,
        kind,
        ep: 1 + (i % 8),
        name: `${kind} ${i + 1}`,
        text: 'Made up. It stands where a real one will.',
        ...(kind === 'keep' || kind === 'loon'
          ? {
              model: (b: Builder) => {
                b.use(mat(null, { rough: 0.5, key: 'ipaint' }), col);
                const s = r.r(0.03, 0.06);
                if (i % 3 === 0) b.sphere(0, s, 0, s, s, s, 14, 10);
                else if (i % 3 === 1) b.box(0, 0, 0, s * 2, s * 2.4, s * 1.4, { r: 0.006 });
                else b.lathe(0, 0, 0, [[s, 0], [s * 0.6, s], [s * 0.9, s * 2.4], [0.001, s * 2.6]], 14); // prettier-ignore
              },
            }
          : {
              art: (g: CanvasRenderingContext2D, W: number, H: number) => {
                g.fillStyle = col;
                g.fillRect(0, 0, W, H);
                g.fillStyle = '#f0e8d0';
                g.fillRect(W * 0.08, H * 0.08, W * 0.84, H * 0.5);
                g.fillStyle = '#2a2420';
                g.font = `${Math.round(H * 0.2)}px sans-serif`;
                g.fillText(String(i + 1), W * 0.14, H * 0.4);
              },
            }),
      } as any);
      if (r() < n / all) ids.push(id);
    }
  season.found = [...season.found.filter((f) => !f.startsWith('made-')), ...ids];
  (w.obj.shelf as Shelf).putFinds(season.found);
  return ids;
}
/** ?try=loft-shelf&n=95: the shelf, the rack, the line and the map with made-up things on them */
async function shelf(s: Dir) {
  const before = [...season.found],
    { w } = await open(s, q.get('day') || 'week', 'june', 'shelf');
  try {
    const ids = made(+(q.get('n') || 60), w),
      S = w.obj.shelf as Shelf;
    say(ids.length, 'things:', JSON.stringify(S.n), 'without a place:', ids.filter((i) => !S.at(i)).join(' ') || 'none');
    const life = loftLife(s, {});
    await s.fadeIn(0.2);
    if (q.has('stay')) await s.until(() => false);
    await life.touch('shelf');
    S.putFinds([]);
    await s.wait(0.5);
    S.putFinds(ids);
  } finally {
    season.found = before;
  }
}
/** somebody with a flashlight looks for Toby in the garage, seen from above */
async function below(s: Dir) {
  const { w } = await open(s, 'tue', 'wren', q.get('at') || 'spy'),
    B: Below = w.obj.below,
    gil = s.actor('gil', 'walk1');
  B.follow(gil);
  await s.fadeIn(0.2);
  let most = 0;
  const off = s.hook(() => (most = Math.max(most, B.up)));
  for (let i = 1; i <= 8; i++) {
    await s.walk(gil, 'walk' + i, 1.1);
    say('walk' + i, gil.pos.x.toFixed(2), gil.pos.z.toFixed(2));
    await s.wait(0.8);
  }
  off();
  say('most light on the ceiling', most.toFixed(2));
  if (q.has('stay')) await s.until(() => false);
}
/** everything that can be touched, one after the other. &day= &who= &only=jar,crystal &watch=1 to see it at its own pace */
async function touch(s: Dir) {
  const day = q.get('day') || 'mon',
    who = q.get('who') || 'june',
    only = (q.get('only') || '').split(',').filter(Boolean) as Toy[],
    { w, dog, p } = await open(s, day, who),
    was = JSON.stringify(season);
  if (q.has('finds')) made(30, w);
  const life = loftLife(s, { dog });
  await s.fadeIn(0.2);
  const list = only.length ? only : life.toys,
    bad: string[] = [];
  for (const t of list) {
    const it = w.inter.find((i: any) => i.id === 'loft.' + t);
    if (!it) {
      bad.push(t + ': no such prompt');
      continue;
    }
    /* stand where somebody would stand for it */
    const at = stand(w, it);
    if (!at) {
      bad.push(t + ': cannot be reached');
      continue;
    }
    p.put(at.x, at.y, at.z, Math.atan2(it.p.x - at.x, it.p.z - at.z));
    E.player.cy = E.player.yaw = p.yaw;
    await s.wait(0.3);
    const t0 = s.t,
      here = p.pos.clone();
    await life.touch(t);
    const left = [
      s.modal && 'the screen is still busy',
      E.player.frozen && 'the player is frozen',
      E.cine && 'the camera is still held',
      p.an.mode !== 'loco' && 'still ' + p.an.mode,
      p.pos.distanceTo(here) > 1.5 && 'moved ' + p.pos.distanceTo(here).toFixed(1) + ' m',
      Object.values(p.an.reach || {}).some(Boolean) && 'an arm is still out',
      ui.docOpen && 'a paper is still open',
    ].filter(Boolean);
    if (left.length) bad.push(t + ': ' + left.join(', '));
    say(t, (s.t - t0).toFixed(1) + ' s', left.join(', '));
    /* twice: the second time it says something else, or nothing */
    if (!only.length) await life.touch(t);
    await s.wait(0.2);
  }
  Object.assign(season, JSON.parse(was));
  if (bad.length) throw new Error(bad.join(' | '));
}
/** every tape in the shoe box, one after the other */
async function tapes(s: Dir) {
  await open(s, q.get('day') || 'mon', q.get('who') || 'june', 'june');
  await s.fadeIn(0.2);
  for (const [i, t] of TAPE.entries()) {
    say(t.name);
    await playTape(s, i);
    await s.wait(0.4);
  }
}
/** the best spot on the floor to use a prompt from: it can be walked to, and looking at the thing this is the prompt that is offered */
function stand(w: World, it: Inter): THREE.Vector3 | null {
  const p = it.obj ? it.obj.getWorldPosition(V()) : it.p,
    up = p.y > 2.9,
    from = up ? w.at('start') : w.at('garage'),
    P0 = V(from.x, up ? 3.1 : 0, from.z);
  let best: THREE.Vector3 | null = null,
    b = 1e9;
  for (let a = 0; a < 24; a++)
    for (const d of [0.3, 0.45, 0.6, 0.75, 0.9, 1.05, 1.2]) {
      if (d > it.r) continue;
      const x = p.x + Math.sin((a * PI) / 12) * d,
        z = p.z + Math.cos((a * PI) / 12) * d,
        y = w.phys.ground(x, z, P0.y + 0.3);
      if (Math.abs(y - P0.y) > 0.25 || Math.abs(d - 0.7) >= b) continue;
      const o = V(x, y, z);
      w.phys.resolve(o, 0.28, 1.35, 0.3);
      if (Math.hypot(o.x - x, o.z - z) > 0.03) continue;
      /* the way the director chooses */
      const f = [(p.x - x) / d, (p.z - z) / d];
      const score = (n: Inter) => {
        const q = n.obj ? n.obj.getWorldPosition(V()) : n.p,
          e = Math.hypot(q.x - x, q.z - z);
        return e > n.r || Math.abs(q.y - y - 0.9) > 1.9 ? 1e9 : e - (0.9 * ((q.x - x) * f[0] + (q.z - z) * f[1])) / (e || 1);
      };
      const mine = score(it);
      if (w.inter.some((n) => n !== it && n.on && score(n) < mine)) continue;
      if (!w.phys.path(P0, V(x, y, z), 0.24)) continue;
      b = Math.abs(d - 0.7);
      best = V(x, y, z);
    }
  return best;
}
/** can everything be walked to? Every mark, every prompt, on every day */
async function check(s: Dir) {
  const bad: string[] = [];
  for (const day of (q.get('day') || 'mon,tue,sat,week,night').split(',')) {
    const t0 = performance.now();
    const w = await s.level(() => loft(day));
    say(day, 'opens in', Math.round(performance.now() - t0), 'ms');
    s.play(s.actor(day === 'tue' ? 'wren' : 'toby', 'start'));
    await s.wait(0.2);
    for (const [k, [x, y, z]] of Object.entries(w.marks as Record<string, number[]>)) {
      /* seats, the dog's basket, the other office (on hands and knees), the street outside a shut door, and the bay when a truck stands in it */
      if (/^(sofa|armchair|basket|desk|den|street)/.test(k) || (w.obj.garage.truck && /^(bay|walk[23])$/.test(k))) continue;
      const up = y > 2,
        o = V(x, up ? 3.1 : 0, z),
        g = w.phys.ground(x, z, o.y + 0.3);
      w.phys.resolve(o, 0.22, 1.2, 0.3);
      const off = Math.hypot(o.x - x, o.z - z),
        a = up ? w.at('start') : w.at('garage'),
        P = w.phys.path(V(a.x, o.y, a.z), V(x, o.y, z), 0.24);
      if (Math.abs(g - o.y) > 0.3) bad.push(`${day} ${k}: the floor is at ${g.toFixed(2)}`);
      else if (off > 0.12) bad.push(`${day} ${k}: pushed ${off.toFixed(2)} m to ${o.x.toFixed(2)},${o.z.toFixed(2)}`);
      if (!P) bad.push(`${day} ${k}: no way there`);
    }
    const life = loftLife(s, { dog: new Dog().add(w).put(0.95, 3.1, 0.6, 0) });
    for (const t of life.toys) {
      const p = stand(
        w,
        w.inter.find((i) => i.id === 'loft.' + t)!,
      );
      if (!p) bad.push(`${day} ${t}: cannot be reached, or something else is always nearer`);
      else if (day === 'mon') say(t, 'from', p.x.toFixed(2), p.z.toFixed(2));
    }
  }
  for (const b of bad) say('BAD', b);
  if (bad.length) throw new Error(bad.length + ' places are wrong');
}
export const tries = {
  loft: roam,
  'loft-ways': ways,
  'loft-line': line,
  'loft-beeps': beeps,
  'loft-shelf': shelf,
  'loft-below': below,
  'loft-touch': touch,
  'loft-tapes': tapes,
  'loft-check': check,
};

// Is it fair? Players who can be caught, in every place where something is after you. docs/handbook/danger.md
//   npm run build && node tests/danger.mjs                 all places, ten runs each (long: 5 to 10 minutes)
//   node tests/danger.mjs 2.2,5.0 4                        these places, four runs each
//   HOW=runs,cares node tests/danger.mjs 2.2               only these players
// runs   holds Run and goes straight for the goal. Must be caught nearly always
// cares  crouches, waits for the light to go, hides, uses what it has been given. Must get through in at least eight of ten tries
// person reacts late, walks more than it crouches, does the act of a chase a little too early or too late. At most three tries on average
// novice has never played anything: goes straight for the goal, learns nothing, says yes to whoever offers help. Must get to the end, always
// stands stops dead as soon as it gets dangerous. Somebody has to say or show something within 50 seconds
import { fileURLToPath } from 'url';
const ALL = 'runs,cares,person,novice,stands';
/** the places: where, and which players make sense there */
export const PLACES = { 2.2: ALL, 3.3: ALL, 4.2: ALL, '5.0': ALL, 5.3: ALL, 6.1: ALL, 8.5: ALL };
/* runs inside the page (or anywhere the game's own objects are): puts window.__danger there */
export function players() {
  const g = window.__g,
    E = g.E,
    i = E.input,
    P = E.player;
  const rng = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    vec = (x, y, z) => P.pos.clone().set(x, y, z);
  const eyes = (d) => d.hooks.map((h) => h.eyes).filter((e) => e && e.on && !e.asleep);
  /** would somebody at q stand in this light? `m`: how much more careful than necessary */
  const lit = (W, q, m, sec = 0) => {
    const v = W.a.speed || 0,
      x = W.a.pos.x + Math.sin(W.a.yaw) * v * sec,
      z = W.a.pos.z + Math.cos(W.a.yaw) * v * sec,
      dx = q.x - x,
      dz = q.z - z,
      L = Math.hypot(dx, dz);
    if (L > W.range + m) return false;
    if (L > 1 && Math.abs(wrap(Math.atan2(dx, dz) - W.a.yaw - W.yawOff)) > W.ang + 0.1 + 0.2 * m) return false;
    return L < 0.7 || E.world.phys.ray(vec(x, W.a.pos.y + 0.62, z), vec(dx / L, 0, dz / L), L) > L - 0.3;
  };
  const clean = () => {
    for (const a of ['use', 'skip', 'run', 'crouch', 'act', 'left', 'right', 'up', 'down']) i.down.delete(a);
    i.virt = { x: 0, y: 0 };
  };
  window.__danger = async (at, how, seed = 1, o = {}) => {
    const [ep, sc] = at.split('.').map(Number),
      R = rng(seed * 7919 + 17),
      lim = o.lim || 420;
    g.settings.story = false;
    E.draw = false;
    if (g.dir()) g.dir().end();
    clean();
    g.play(ep, sc);
    for (let k = 0; k < 400 && !(g.dir()?.label || '').startsWith(at + ' '); k++) await new Promise((r) => setTimeout(r, 5));
    const d = g.dir(),
      out = { at, how, seed, ok: false, sec: 0, steps: {}, fails: 0, help: null, why: '' };
    if (!d) return ((out.why = 'never began'), out);
    /* what the player has in mind */
    let way = [],
      plan = 0,
      to = null,
      think = 0,
      act = 'go',
      spot = null,
      wait = 0,
      hold = 0,
      free = 0,
      used = 0,
      stood = 0,
      fails = 0,
      fuzz = 0,
      still = 0,
      look = 1,
      was = null,
      stuck = 0,
      aside = 0,
      side = 1.7;
    const late = how === 'person' ? 0.25 + R() * 0.35 : 0.12,
      care = how === 'person' ? 0.25 + R() * 0.5 : 0.8;
    /* these two run, and see nothing coming */
    const blind = how === 'runs' || how === 'novice';
    const go = (q, run) => {
      const u = P.pos;
      plan -= 1 / 30;
      if (!to || !way.length || hyp(to, q) > 0.5 || plan <= 0) {
        plan = 0.8;
        to = q.clone();
        const r = E.world.phys.path(u, q, 0.3, 30000);
        way = r && r.length > 1 ? r.slice(1) : [q.clone()];
      }
      while (way.length > 1 && hyp(way[0], u) < 0.45) way.shift();
      const T = way[0],
        far = hyp(T, u) > 0.3;
      /* a corner in the way: a step to the side, as anybody would */
      if (was && hyp(was, u) > 0.12) was = null;
      if (!was) ((was = u.clone()), (stuck = 0));
      if (far && (stuck += 1 / 30) > 0.7 && aside <= 0) ((aside = 0.55), (side = side > 0 ? -1.7 : 1.7), (stuck = 0));
      aside -= 1 / 30;
      P.cy = Math.atan2(T.x - u.x, T.z - u.z) + (how === 'person' ? fuzz : 0) + (aside > 0 ? side : 0);
      i.virt = { x: 0, y: hyp(T, u) < 0.12 ? 0 : 1 };
      if (run) i.down.add('run');
      else i.down.delete('run');
    };
    const duck = (on) => {
      if (P.canCrouch && !P.hidden && !!P.crouch !== on) i.hit.add('crouch');
    };
    /** the next steps on the way */
    const ahead = (k) => {
      const u = P.pos,
        T = way[0] || u,
        L = hyp(T, u) || 1;
      return vec(u.x + ((T.x - u.x) / L) * k, u.y, u.z + ((T.z - u.z) / L) * k);
    };
    /* what is said and shown at the beginning does not count, and neither do the calls of whoever is searching */
    const helped = (what) => {
      if (!out.help && stood > 10) out.help = { what, sec: +stood.toFixed(0) };
    };
    const theirs = (n) => d.hooks.some((h) => h.eyes?.name === n) || /over the|radio/i.test(n || '');
    const said = g.ui.sub.bind(g.ui),
      shown = g.ui.hint.bind(g.ui);
    if (how === 'stands') {
      g.ui.sub = (n, c, t) => (said(n, c, t), theirs(n) || helped('says: ' + t));
      g.ui.hint = (r, t) => (shown(r, t), helped('shows: ' + r.map((x) => x[1]).join(' / ')));
    }
    let t0 = E.t,
      last = '';
    while (!d.dead && E.t - t0 < lim) {
      const dt = 1 / 30,
        w = d.want,
        st = d.stepAt || '-';
      for (const a of ['use']) if (!hold) i.down.delete(a);
      if (d.fails > fails) {
        fails = d.fails;
        out.steps[last] = (out.steps[last] || 0) + 1;
        act = 'go';
        spot = null;
        way = [];
        used = wait = 0;
        i.down.delete('act');
        hold = 0;
        look = 0.3 + R() * (blind ? 1.5 : 5);
      }
      if (st !== last) {
        last = st;
        out.steps[st] ??= 0;
        used = wait = 0;
        look = 0.3 + R() * (blind ? 1.5 : 7);
      }
      if (g.ui.docOpen) i.hit.add('use');
      if (g.ui.chosen && g.ui.root.classList.contains('indark')) g.ui.chosen(how === 'runs' ? 1 : 0);
      const on = !E.cine && !d.failT && P.mode !== 'none' && !(P.frozen && !P.hidden) && !d.modal;
      if (E.cine) i.down.add('skip');
      else i.down.delete('skip');
      if (w?.k === 'mini' && !(how === 'stands' && d.stepAt)) w.auto?.();
      if (!on) {
        i.virt = { x: 0, y: 0 };
        i.down.delete('run');
      } else if (how === 'stands' && d.stepAt) {
        i.virt = { x: 0, y: 0 };
        stood += dt;
        if (out.help || stood > (o.stand || 90)) break;
      } else {
        const goal = w?.p ? (typeof w.p === 'function' ? w.p() : w.p) : null,
          W = eyes(d),
          L = d.lamp && d.lamp.w === d.w && d.lamp.vis && d.lamp.target ? d.lamp : null;
        i.virt = { x: 0, y: 0 };
        i.down.delete('run');
        /* everybody looks round first, for as long as nothing happens */
        if ((look -= dt) > 0 && !W.some((e) => e.mood !== 'calm') && !(L && L.state === 'hunt')) {
          duck(!blind && !!W.length);
          await o.step(dt);
          continue;
        }
        /* the act of a chase: a cue the helper gives, answered as well as this player can */
        d.cue?.play(blind ? 'runs' : how, R, dt);
        const aim = d.cue?.to || goal,
          ease = !!d.cue?.slow;
        if (blind) {
          duck(false);
          if (P.hidden) i.hit.add('use');
          else if (aim) {
            go(aim, true);
            if (w?.k === 'use' && hyp(goal, P.pos) < 1.3) (i.hit.add('use'), i.down.add('use'));
          }
        } else if (d.cue?.busy) {
          /* both hands full */
        } else {
          think -= dt;
          if (think <= 0) {
            think = late;
            fuzz = how === 'person' ? (R() - 0.5) * 0.3 : 0;
            const u = P.pos,
              /* do they look this way, with nothing in between? */
              facing = (e, wide) => {
                const D = hyp(e.a.pos, u) || 1,
                  q = vec((u.x - e.a.pos.x) / D, 0, (u.z - e.a.pos.z) / D);
                return (
                  D < e.range + 2 &&
                  Math.abs(wrap(Math.atan2(q.x, q.z) - e.a.yaw)) < wide &&
                  E.world.phys.ray(vec(e.a.pos.x, u.y + 0.62, e.a.pos.z), q, D) > D - 0.4
                );
              },
              up = W.filter((e) => e.mood === 'come' || e.mood === 'curious' || (e.mood === 'look' && (hyp(e.a.pos, u) < 2.5 || facing(e, 1.5)))),
              here = W.some((e) => lit(e, u, care, 0) || lit(e, u, care * 0.5, 1)),
              next = W.some((e) => [0.7, 1.5, 2.3].some((k) => lit(e, ahead(k), care, 0) || lit(e, ahead(k), care * 0.5, 1))),
              near = W.some((e) => facing(e, 1.15)),
              lampNear = L && hyp(L.pos, u) < 9 && (L.state === 'hunt' || L.state === 'search');
            const hides = [...E.world.hides].sort((a, b) => hyp(a.p, u) - hyp(b.p, u));
            const dark = () => {
              const c = [];
              for (const h of hides) if (hyp(h.p, u) < 9) c.push({ p: h.p, h, s: hyp(h.p, u) });
              for (let a = 0; a < 16; a++)
                for (const r of [1.5, 3, 5]) {
                  const q = vec(u.x + Math.sin(a * 0.3927) * r, u.y, u.z + Math.cos(a * 0.3927) * r);
                  if (E.world.phys.ray(vec(u.x, u.y + 0.6, u.z), vec(Math.sin(a * 0.3927), 0, Math.cos(a * 0.3927)), r + 0.4) < r + 0.3) continue;
                  c.push({ p: q, s: r + 3 });
                }
              const seen = (q) =>
                W.some(
                  (e) =>
                    E.world.phys.ray(
                      vec(e.a.pos.x, u.y + 0.62, e.a.pos.z),
                      vec((q.x - e.a.pos.x) / (hyp(q, e.a.pos) || 1), 0, (q.z - e.a.pos.z) / (hyp(q, e.a.pos) || 1)),
                      hyp(q, e.a.pos),
                    ) >
                      hyp(q, e.a.pos) - 0.3 && hyp(q, e.a.pos) < e.range + 3,
                );
              const s = c
                .filter((x) => x.h || !seen(x.p))
                .map((x) => ({ ...x, s: x.s + (seen(x.p) && !x.h ? 9 : 0) + W.reduce((a, e) => a + Math.max(0, 4 - hyp(e.a.pos, x.p)) * 2, 0) }));
              return s.sort((a, b) => a.s - b.s)[0] || null;
            };
            if (P.hidden) {
              const D = Math.min(...W.map((e) => hyp(e.a.pos, u)), 99),
                bag = wait > (how === 'person' ? 16 : 7) && g.ui.hasBell && !used && !!W.length,
                clear = !up.length && !lampNear && !W.some((e) => lit(e, u, 1, 0) || lit(e, u, 0.6, 1.2)) && !near && (D > 3.5 || bag);
              free = clear ? free + late : 0;
              still += late;
              if ((free > 0.5 && still > (used ? 5 : 1)) || still > 60) {
                i.hit.add('use');
                act = 'go';
                spot = null;
                free = still = 0;
              }
            } else if (act === 'hide' && spot) {
              /* on the way there */
              if (!up.length && !here && !near && !used) act = 'go';
              else if (!spot.h && hyp(spot.p, u) < 0.4 && !up.length && !here && !next) act = 'go';
            } else if (up.length || here) {
              spot = dark();
              act = spot ? 'hide' : 'go';
            } else if (next || (near && W.some((e) => lit(e, u, 2.5, 0.5)))) {
              act = 'wait';
              const h = hides[0];
              if (near && h && hyp(h.p, u) < 6) {
                spot = { p: h.p, h };
                act = 'hide';
              }
            } else act = 'go';
            /* waited long enough: is there something in the bag? */
            if (act === 'wait' || (P.hidden && !up.length)) wait += late;
            if (wait > (how === 'person' ? 16 : 7) && g.ui.hasBell && !used && W.length && !P.hidden && !here && !up.length) {
              used = 1;
              hold = 0.55;
              i.press('act');
            }
            if (wait > 70) act = 'go';
          }
          if (hold > 0) {
            hold -= dt;
            if (hold <= 0) {
              hold = 0;
              i.release('act');
              spot = [...E.world.hides].sort((a, b) => hyp(a.p, P.pos) - hyp(b.p, P.pos)).map((h) => ({ p: h.p, h }))[0];
              act = spot && hyp(spot.p, P.pos) < 9 ? 'hide' : 'wait';
              wait = 0;
            }
          } else if (P.hidden) {
            /* breathe */
          } else if (act === 'hide' && spot) {
            const D = hyp(spot.p, P.pos),
              scared = W.some((e) => e.mood === 'come');
            duck(!scared && how === 'cares');
            if (spot.h ? D < 0.9 : D < 0.3) {
              if (spot.h) i.hit.add('use');
            } else go(spot.p, scared);
          } else if (act === 'go' && aim) {
            const chased = L && L.state === 'hunt';
            duck(!chased && d.hooks.some((h) => h.eyes?.on) && (how === 'cares' || R() < 0.7 || P.crouch));
            go(aim, !ease && (chased || (!d.hooks.some((h) => h.eyes?.on) && !L)));
            if (w?.k === 'use' && hyp(goal, P.pos) < 1.3) (i.hit.add('use'), i.down.add('use'));
            if (w?.k === 'reach' && E.world.hides.some((h) => hyp(h.p, goal) < 0.3) && hyp(goal, P.pos) < 0.9) i.hit.add('use');
          }
        }
      }
      o.trace?.({ d, act, spot, wait, used, W: eyes(d), t: E.t - t0 });
      await o.step(dt);
    }
    g.ui.sub = said;
    g.ui.hint = shown;
    clean();
    out.fails = fails;
    out.sec = +(E.t - t0).toFixed(0);
    out.ok = d.dead;
    out.why = d.dead ? '' : `${d.stepAt || ''} | ${d.goalText}`;
    if (o.after) o.after(d);
    return out;
  };
}
/** one table out of many runs */
export function table(rs) {
  const by = {};
  for (const r of rs) (by[r.at + ' ' + r.how] ??= []).push(r);
  const bad = [];
  for (const [k, l] of Object.entries(by)) {
    const how = k.split(' ')[1],
      done = l.filter((r) => r.ok).length;
    let steps = 0,
      fails = 0;
    const per = {};
    for (const r of l)
      for (const [s, f] of Object.entries(r.steps)) {
        per[s] = (per[s] || 0) + f;
        fails += f;
        if (r.ok || s !== Object.keys(r.steps).at(-1)) steps++;
      }
    const rate = steps / (steps + fails || 1);
    if (how === 'stands') {
      const h = l.map((r) => r.help).filter(Boolean),
        worst = Math.max(...l.map((r) => r.help?.sec ?? 999));
      console.log(k.padEnd(12), h.length ? `helped after ${h.map((x) => x.sec).join(', ')} s: "${h[0].what}"` : `nobody helps: ${l[0].why}`);
      if (worst > 50) bad.push(k + ': nobody helps for ' + worst + ' s');
      continue;
    }
    console.log(
      k.padEnd(12),
      `${done}/${l.length} finished, ${(rate * 100).toFixed(0)}% of tries get through, ${(1 + fails / Math.max(1, steps)).toFixed(1)} tries a step, ${(l.reduce((a, r) => a + r.sec, 0) / l.length).toFixed(0)} s;`,
      Object.entries(per)
        .map(([s, f]) => `${s} ${f}`)
        .join(', '),
      l
        .filter((r) => !r.ok)
        .map((r) => `[${r.seed}: ${r.why}]`)
        .slice(0, 3)
        .join(' '),
    );
    const free = l.filter((r) => r.ok && !r.fails).length;
    if (how === 'runs' && free > l.length / 10) bad.push(`${k}: running straight through worked ${free} times out of ${l.length}`);
    if (how === 'cares' && rate < 0.8) bad.push(`${k}: care is rewarded in only ${(rate * 100).toFixed(0)}% of tries`);
    if (how === 'person' && 1 + fails / Math.max(1, steps) > 3) bad.push(`${k}: ${(1 + fails / steps).toFixed(1)} tries a step`);
    if (how === 'novice') {
      const most = Math.max(...l.flatMap((r) => Object.values(r.steps)));
      if (most > 5) bad.push(`${k}: caught ${most} times in the same place`);
    }
    if (how !== 'runs' && done < l.length) bad.push(`${k}: ${l.length - done} of ${l.length} never got through`);
  }
  return bad;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { open, finish } = await import('./lib.mjs');
  const [, , where = Object.keys(PLACES).join(), n = '10'] = process.argv,
    rs = [];
  for (const at of where.split(',')) {
    /* without bot=1: the bot cannot be caught */
    const p = await open('q=low&only=1&ep=1&sc=0', { view: { viewport: { width: 480, height: 270 } } });
    await p.waitForFunction(() => window.__g?.dir?.()?.w);
    await p.evaluate(`(${players})()`);
    for (const how of (process.env.HOW || PLACES[at] || ALL).split(','))
      for (let seed = 1; seed <= (how === 'stands' ? Math.min(2, +n) : +n); seed++)
        rs.push(
          await p.evaluate(
            ([at, how, seed]) => {
              let k = 0;
              return window.__danger(at, how, seed, {
                step: async (dt) => {
                  window.__g.E.step(dt);
                  if (++k % 40 === 0) await new Promise((r) => setTimeout(r, 0));
                  else await null;
                },
              });
            },
            [at, how, seed],
          ),
        );
    await p.close();
  }
  const bad = table(rs);
  if (bad.length) console.log('\nNOT FAIR YET\n' + bad.join('\n'));
  await finish(bad.length ? 1 : 0);
}

// The automated player: walks to each goal over the real collision map, uses what it is asked to use, solves the panels. ?bot=1, and &watch=1 at the game's own pace.
// It can also be somebody (&as=, or window.__bot.as while it runs). docs/handbook/gameplay.md, "Players"; tests/players.mjs makes a table of them.
//   curious   does every optional thing once before going on (&see=all is the same)
//   straight  towards every goal it first holds forward and Run and never steers, to see how far that gets you
//   still     does nothing at all until somebody helps
//   clumsy    lets go too early, presses too soon, walks past, hits the wrong keys, and is caught once in every dangerous place (&fail=1: only that)
//   person    needs a moment, looks around, jogs, stops to look at something, reads what there is to read
import * as THREE from 'three';
import { E } from './core/engine';
import { ui } from './ui/ui';
import { Fail, type Dir, type Want } from './story/director';
import type { Inter } from './core/world';
import { clamp, dampA, rng, wrapA } from './core/util';
export type As = 'bot' | 'curious' | 'straight' | 'still' | 'clumsy' | 'person';
/** plays the whole season by itself */
export function bot(get: () => Dir | null) {
  const q = new URLSearchParams(location.search),
    all = q.get('see') === 'all';
  E.draw = q.has('see') && !all;
  E.ff = +(q.get('ff') || (E.draw ? 1 : 30));
  const i = E.input,
    st = ((window as any).__bot = {
      as: (q.get('as') || (all ? 'curious' : 'bot')) as As,
      fail: q.has('fail'),
      /** how far away an optional thing may be for `curious` */
      far: +(q.get('far') || 45),
      what: '',
      stuck: 0,
      tele: 0,
      dist: 0,
      notes: [] as string[],
      /** for the tests: what `straight` reached with nothing but forward, when `still` was helped and how, what `curious` has done, who was made to fail where */
      straight: [] as { at: string; goal: string; k: string; ride: boolean; danger: boolean; far: number; left: number }[],
      helped: [] as { at: string; goal: string; sec: number; how: string }[],
      did: [] as string[],
      failed: [] as string[],
    });
  let path: THREE.Vector3[] = [],
    k = 0,
    plan = 0,
    lab = '',
    lev = 0,
    idle = 0,
    tries = 0,
    rnd = rng(1);
  const goal = new THREE.Vector3(),
    was = new THREE.Vector3();
  /* going nowhere: where we were a second ago */
  let chk = 0,
    slow = 0,
    back = 0,
    aside = 0,
    side = 1.7;
  /* what the story is waiting for, and how long already */
  let cur: Want | null = null,
    curT = 0,
    came = 0,
    quiet = 0,
    mood = 0,
    look = 1,
    run = false,
    begun = 0,
    leg: any = null,
    least = 0,
    leastT = 0,
    over = 0;
  /* an optional thing somebody has taken a fancy to */
  let toy: Inter | null = null,
    toyT = 0,
    rest = 0;
  const seen = new Set<string>(),
    fell = new Set<string>();
  const len = (r: THREE.Vector3[]) => r.reduce((l, p, n) => l + (n ? p.distanceTo(r[n - 1]) : 0), 0),
    radius = (P: typeof E.player) => (P.mode === 'truck' ? 1.25 : P.mode === 'bike' ? 0.62 : P.mode === 'dog' ? 0.2 : 0.3),
    way = (p: THREE.Vector3, n = 40000) => {
      const P = E.player,
        ph = E.world!.phys;
      return ph.path(P.pos, p, radius(P), n) || ph.path(P.pos, p, 0.2, Math.round(n * 1.5));
    };
  i.virt = { x: 0, y: 0 };
  /** one step towards p. True when it is close enough to put a hand on */
  const walk = (d: Dir, p: THREE.Vector3, r: number, dt: number) => {
    const P = E.player,
      V = i.virt!,
      u = P.pos,
      w = E.world!;
    plan -= dt;
    if (goal.distanceTo(p) > 0.6 || plan <= 0 || !path.length) {
      goal.copy(p);
      plan = 2.5;
      const q = way(p);
      path = q && q.length > 1 ? q.slice(1) : [p.clone()];
      k = 0;
    }
    const near = P.mode === 'truck' ? 4 : P.mode === 'bike' ? 1.8 : 0.45;
    while (k < path.length - 1 && Math.hypot(path[k].x - u.x, path[k].z - u.z) < near) k++;
    const T = path[k],
      /* a road that leads somewhere is followed, as everybody does, and not cut short through somebody's garden */
      a = (P.mode === 'bike' && Math.hypot(p.x - u.x, p.z - u.z) > 12 ? P.guide?.(u) : null) ?? Math.atan2(T.x - u.x, T.z - u.z);
    if (P.mode === 'foot' || P.mode === 'dog') {
      aside -= dt;
      if (st.as === 'person') {
        /* a head turns, it does not jump */
        P.cy = dampA(P.cy, a, 5, dt);
        V.y = Math.abs(wrapA(a - P.cy)) > 1 ? 0.35 : 1;
      } else {
        P.cy = a + (aside > 0 ? side : 0);
        V.y = 1;
      }
      if (aside > 0 && st.as === 'person') V.x = Math.sign(side);
      if (!P.crouch && P.canRun && (st.as !== 'person' || run || d.stealth)) i.down.add('run');
    } else {
      const e = wrapA(a - P.yaw);
      if (back > 0) {
        back -= dt;
        V.y = -1;
        V.x = clamp(e, -1, 1);
      } else {
        V.x = clamp(-e * 2.2, -1, 1);
        V.y = Math.abs(e) > 1.1 ? 0.35 : 1;
      }
      P.cy = P.yaw;
    }
    /* slow is not stuck: what counts is how far we have come in a second */
    chk += dt;
    if (chk < (P.mode === 'foot' || P.mode === 'dog' ? 1 : 2)) return;
    const got = Math.hypot(u.x - was.x, u.z - was.z);
    was.copy(u);
    chk = 0;
    if (got > 0.24 || P.maxV < 0.3) return void (slow = 0);
    slow++;
    st.stuck++;
    path = [];
    if (P.mode === 'bike' || P.mode === 'truck') back = 1.2;
    /* a corner, or somebody, in the way: a step to the side, as anybody would, then to the other side */
    aside = 0.6;
    side = -side;
    if (slow < 4) return;
    slow = 0;
    st.tele++;
    st.notes.push(`${d.label}: moved past a snag at ${u.x.toFixed(1)},${u.y.toFixed(1)},${u.z.toFixed(1)} toward ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); // prettier-ignore
    const j = (way(p) || [u, p])[1] || p;
    u.set(j.x, w.phys.ground(j.x, j.z, j.y + 0.5), j.z);
  };
  /** press, or hold, what is right in front */
  const press = (p: THREE.Vector3) => {
    const P = E.player;
    P.cy = Math.atan2(p.x - P.pos.x, p.z - P.pos.z);
    i.hit.add('use');
    /* let go halfway, once: nothing may happen, and nothing may break */
    if (st.as === 'clumsy' && curT < 6 && curT % 1.2 > 0.5) return;
    i.down.add('use');
  };
  /** the next optional thing: near, new, and with a way to it */
  const fancy = (d: Dir) => {
    const u = E.player.pos,
      ok = E.world!.inter.filter((n) => n.on && !d.prompts.must(n) && !seen.has(n.id) && !/^(chore |u|all\d)/.test(n.id))
        .map((n) => ({ n, l: Math.hypot(n.p.x - u.x, n.p.z - u.z) }))
        .filter((o) => o.l < (st.as === 'person' ? 6 : st.far))
        .sort((a, b) => a.l - b.l);
    for (const { n } of ok.slice(0, 5)) {
      const r = way(n.p, 24000),
        e = r?.[r.length - 1];
      if (r && e && Math.hypot(e.x - n.p.x, e.z - n.p.z) < n.r && len(r) < st.far * 1.5) return n;
      seen.add(n.id);
    }
    return null;
  };
  E.hooks.unshift((dt) => {
    const d = get(),
      P = E.player,
      V = i.virt!;
    V.x = V.y = 0;
    for (const a of ['use', 'run', 'skip', 'left', 'right', 'up', 'down'] as const) i.down.delete(a);
    if (!d || d.dead) return;
    const as = st.as,
      calm = !d.stealth && !d.fast;
    if (lab !== d.label || lev !== d.levels) {
      if (lab !== d.label) rnd = rng([...d.label].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7) >>> 0);
      lab = d.label;
      lev = d.levels;
      path = [];
      tries = slow = idle = chk = 0;
      cur = toy = null;
      seen.clear();
    }
    d.everything = as === 'curious';
    if (ui.docOpen) {
      if ((idle += dt) > (as === 'person' ? 6 : 1.5) || d.fast) i.hit.add('use');
      return;
    }
    const w = d.want;
    st.what = d.label + ' | ' + (w ? w.k + ' ' + (w.id || '') : E.cine ? 'cut' : 'none') + ' | ' + d.goalText;
    /* a restless hand during a cut: a tap must never skip it */
    if (as === 'clumsy' && E.cine && !d.fast && rnd() < dt * 0.4) i.down.add('skip');
    /* what `straight` was after has come true, if only because it was close enough */
    if (leg && w !== cur) {
      st.straight.push(leg);
      leg = null;
    }
    if (!w) {
      idle += dt;
      return;
    }
    idle = 0;
    if (w !== cur) {
      cur = w;
      curT = tries = begun = over = quiet = 0;
      came = d.help.came;
      /* before somebody sets off they look where they are */
      mood = as === 'person' && calm ? 0.4 + rnd() * 0.8 + (st.helped.length ? 0 : 0.6) : 0;
      look = rnd() < 0.5 ? -1 : 1;
      run = rnd() < 0.34;
    }
    curT += dt;
    if (!ui.speaking && !d.chats.size) quiet += dt;
    if (w.k === 'mini') {
      if (d.fast) return w.auto?.();
      if (as === 'still') {
        /* a panel has its own help: after a minute and a half somebody offers to do it */
        if (d.help.offered || curT > 130) {
          if (tries++ === 0)
            st.helped.push({ at: d.label, goal: 'a panel', sec: +curT.toFixed(0), how: d.help.offered ? 'offers to do it' : 'nobody' });
          w.auto?.();
        }
        return;
      }
      if (as === 'clumsy' && curT < 7) {
        const a = (['use', 'left', 'right', 'up', 'down', 'skip'] as const)[Math.floor(rnd() * 6)];
        if (rnd() < dt * 5) (i.hit.add(a), i.down.add(a));
        return;
      }
      if (curT > (as === 'person' ? 14 : 2.5)) w.auto?.();
      return;
    }
    if (E.cine || P.mode === 'none' || (P.frozen && !P.lookOnly)) return;
    if (P.hidden) {
      i.hit.add('use');
      return;
    }
    /* caught, once in every dangerous place */
    if ((st.fail || as === 'clumsy') && d.stealth && curT > 1.2) {
      const at = d.label + ' ' + ((d as any).stepAt || '');
      if (!fell.has(at)) {
        fell.add(at);
        st.failed.push(at);
        return d.caught(new Fail());
      }
    }
    if (w.auto) w.auto();
    const p = w.p ? (typeof w.p === 'function' ? w.p() : w.p) : null;
    if (!p) return;
    const u = P.pos,
      L = Math.hypot(p.x - u.x, p.z - u.z);
    st.dist = L;
    // ---- things that need not be done
    if ((as === 'curious' || (as === 'person' && calm)) && P.mode === 'foot' && !P.frozen && !d.stealth) {
      if (rest > 0) return void (rest -= dt);
      if (!toy && curT > 0.2) {
        toy = fancy(d);
        toyT = 0;
        if (toy) {
          seen.add(toy.id);
          /* a person does not try everything */
          if (as === 'person' && rnd() > 0.4) toy = null;
        }
      }
      if (toy) {
        const n = toy;
        toyT += dt;
        if (!n.on || !E.world!.inter.includes(n) || toyT > 25) {
          if (toyT > 25) st.notes.push(`${d.label}: could not do "${n.label}" (${n.id})`);
          else st.did.push(`${d.label}: ${n.label}`);
          toy = null;
          rest = d.fast ? 0.3 : 1.2;
          return;
        }
        if (Math.hypot(n.p.x - u.x, n.p.z - u.z) < Math.min(n.r * 0.8, 1.5) || (toyT > 6 && Math.hypot(n.p.x - u.x, n.p.z - u.z) < n.r)) {
          const h = n.hold || 0;
          press(n.p);
          /* what may be done again and again never goes away: once is enough */
          if (toyT > 3 + h && d.near === n) toyT = Math.max(toyT, 3 + h);
          if ((tries += dt) > 0.5 + h) {
            st.did.push(`${d.label}: ${n.label}`);
            tries = 0;
            toy = null;
            rest = d.fast ? 0.3 : 1.2;
          }
          return;
        }
        return walk(d, n.p, n.r, dt);
      }
    }
    // ---- who they are
    if (as === 'still' && calm && !tries) {
      /* while people talk nobody is left alone */
      const how = d.help.came > came ? 'helped' : quiet > 120 ? 'nobody' : '';
      if (!how) return;
      st.helped.push({ at: d.label, goal: d.goalText || w.id || '', sec: +quiet.toFixed(0), how });
      tries = 0.001;
    }
    if (as === 'straight' && begun >= 0 && !P.frozen) {
      if (!begun) {
        begun = 0.001;
        const r = way(p);
        leg = {
          at: d.label,
          goal: d.goalText || w.id || '',
          k: w.k,
          ride: P.mode === 'bike' || P.mode === 'truck',
          danger: d.stealth,
          far: +(r ? len(r) : L).toFixed(1),
          left: 0,
        };
        least = L;
        leastT = 0;
      }
      begun += dt;
      if (L < least - 0.4) ((least = L), (leastT = 0));
      leastT += dt;
      const there = L < Math.max(1, Math.min(w.r ?? 1.2, 1.6));
      if (there || leastT > 3.5 || begun > 90) {
        st.straight.push({ ...leg!, left: there ? 0 : +least.toFixed(1) });
        leg = null;
        begun = -1;
      } else {
        V.y = 1;
        if (P.canRun) i.down.add('run');
        return;
      }
    }
    if (mood > 0) {
      mood -= dt;
      P.cy += look * 0.9 * Math.min(1, mood) * dt;
      return;
    }
    if (as === 'person' && calm && P.mode === 'foot' && L > 6 && rnd() < dt / 16) {
      mood = 0.8 + rnd() * 1.4;
      look = -look;
      run = rnd() < 0.34;
    }
    // ---- there
    if (w.k === 'use' && (L < Math.min(w.r ?? 1.2, 1.6) || (P.frozen && d.near?.id === w.id))) {
      /* past it, and back again */
      if (as === 'clumsy' && !over && L < 0.9 && !P.frozen) over = 0.7;
      if (over > 0) {
        over -= dt;
        if (over <= 0) over = -1;
        V.y = 1;
        return;
      }
      press(p);
      if (P.frozen || L < 0.5 || (tries += dt) < 1.2) return;
    } else if (as === 'clumsy' && w.k === 'use' && L < 4 && rnd() < dt * 3) i.hit.add('use');
    if (P.frozen) return;
    walk(d, p, w.r ?? 1.2, dt);
  });
}

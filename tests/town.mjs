// Is everybody in Marrow where they belong, and has everybody something to say? Nobody draws anything: it runs in Node (nodraw.mjs) and needs no turn in the queue.
//   npx vite build && node tests/town.mjs            every day, two at a time (PAR=1: one)
//   node tests/town.mjs mon,wed                      these days
//   node tests/town.mjs mon walk                     only a part of it: places, walk, talk
//   node tests/town.mjs draw                         what the people cost, and whether three visits leave anything behind. In the browser, in one turn
// Fails when somebody has no place, stands in a wall or in somebody else, cannot be reached, has nothing to say or stands in the way of the story.
// "look at" is for what may be meant: two voices that sound alike side by side, a pair that is never close enough to be overheard, a flag nobody sets.
import { spawn } from 'child_process';
import { readdirSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const ME = fileURLToPath(import.meta.url),
  root = join(dirname(ME), '..'),
  DAYS = ['mon', 'tue', 'wed', 'fri', 'sat', 'satdusk', 'week'],
  args = process.argv.slice(2),
  one = args[0] === '--one' && !!args.shift(),
  [what = DAYS.join(), parts = 'places,walk,talk'] = args;

// ---------- one day, in a process of its own
async function day(d) {
  const { game } = await import('./nodraw.mjs'),
    g = await game(`bot=1&watch=1&q=high&try=census&day=${d}`),
    T = () => globalThis.__town,
    bad = [],
    look = [],
    about = {},
    does = (k) => parts.split(',').includes(k),
    DT = 1 / 30;
  if (!(await g.run(120, () => T()?.step === 1, DT)))
    return { d, bad: ['the street was never full: ' + (g.errors[0] || 'nobody came')], look, about };
  const { s, f, w, E, TOWN, VOICE, state, person } = T(),
    P = E.player,
    V3 = P.pos.constructor,
    P0 = P.pos.clone(),
    out = Object.keys(TOWN).filter((id) => TOWN[id].days[d]),
    flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    all = () => (w.actors || []).filter((a) => a.root?.parent && a.root.visible && a.an),
    at = (p) => `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
  about.people = f.all.size;
  about.children = f.kids.all.size;
  if (T().empty) look.push('nobody lives here yet: these are the stand-ins of src/tries/townlife.ts');
  for (const l of f.lost) bad.push(`has no place to stand: ${l}`);
  for (const e of g.errors.splice(0)) bad.push('error: ' + e.slice(0, 300));

  // ---- who they are, and all they could say on this day
  const reads = { flags: new Set(), fav: new Set() },
    spy = (o, set) => new Proxy(o, { get: (x, k) => (typeof k === 'string' && k !== 'toJSON' && set.add(k), x[k]) }),
    keep = { flags: state.season.flags, fav: state.season.fav, met: state.season.met };
  let loud = 0;
  const line = (of, who, text, before) => {
    const me = `${of}: "${text}"`;
    if (typeof text !== 'string') return bad.push(`${of}: a line that is not a text (${text})`);
    if (text.length > 90) bad.push(`${me} has ${text.length} characters (90)`);
    if (/\beleven/i.test(text)) bad.push(`${me} says eleven`);
    if (/\*\S/.test(text) && /\*\S/.test(before || '')) bad.push(`${me} is stressed, and so is the line before it`);
    if (who !== 'me' && !VOICE[who]) bad.push(`${me} is said by ${who}, whom nobody knows`);
  };
  for (const id of out) {
    const n = TOWN[id],
      a = f.all.get(id);
    if (!n.look) bad.push(`${id} has no look`);
    if (!VOICE[id]?.p) bad.push(`${id} has no voice`);
    if (n.light === undefined && !T().LIGHTS[id] && !['ostrander', 'reino'].includes(id)) look.push(`${id} has no light for the last night (light)`);
    if ((n.who || '').split(' ').length > 3) bad.push(`${id}: "${n.who}" is longer than three words`);
    if (!a) continue;
    const seen = new Map();
    let ever = 0;
    /* a stranger, and everybody the player could have become by now. A flag that is set is 1: some of them are the number of an answer */
    for (const step of [0, 1, 2, 3])
      for (const deed of [false, true]) {
        state.season.fav = spy(new Proxy({}, { get: (_, k) => (k === 'toJSON' ? undefined : step) }), reads.fav);
        state.season.flags = spy(new Proxy({}, { get: (_, k) => (k === 'toJSON' ? undefined : deed ? 1 : undefined) }), reads.flags);
        state.season.met = step ? { [id]: step } : {};
        let q = null;
        try {
          q = n.talk?.({ s, day: d, me: P.a.id, a }) ?? null;
        } catch (e) {
          bad.push(`${id}.talk fails at step ${step}${deed ? ' with every flag set' : ''}: ${String(e.message || e).slice(0, 160)}`);
        }
        if (!q) continue;
        const talks = (q.talks || []).filter(Array.isArray);
        if (q.talks?.length || q.after || q.hail) ever++;
        for (const t of talks)
          seen.set(
            t.map((l) => l[1]).join('|'),
            t.map((l) => [l[0], l[1]]),
          );
        for (const t of [q.hail, q.again, q.bye].filter(Boolean)) seen.set([t].flat()[0], [[id, [t].flat()[0]]]);
        for (const t of [q.after ?? []].flat()) seen.set(t, [[id, t]]);
      }
    Object.assign(state.season, keep);
    if (!ever && n.talk) bad.push(`${id} has nothing to say, whatever has happened`);
    else if (!ever) look.push(`${id} only nods`);
    for (const t of seen.values()) t.forEach(([who, text], i) => line(id, who, text, t[i - 1]?.[1]));
    about.lines = (about.lines || 0) + [...seen.values()].reduce((n, t) => n + t.length, 0);
    if (n.talk) for (const t of seen.values()) for (const l of t) loud += /\*\S/.test(l[1]);
  }
  if (loud > about.lines * 0.2) bad.push(`${loud} of ${about.lines} lines are stressed: one in five is the most`);
  /* what they say to each other */
  for (const [k, p] of Object.entries(T().PAIRS))
    if (p.days.includes(d)) p.say.forEach(([who, text], i) => line(`"${k}"`, who, text, p.say[i - 1]?.[1]));
  /* the last night, for somebody who has done nothing and for somebody who has done everything */
  for (const step of [0, 3]) {
    state.season.fav = new Proxy({}, { get: (_, k) => (k === 'toJSON' ? undefined : step) });
    state.season.flags = new Proxy({}, { get: (_, k) => (k === 'toJSON' ? undefined : step ? 1 : undefined) });
    const by = step ? 'after everything' : 'after nothing';
    try {
      const { speak, silent, last } = T().callers(),
        names = T().leftOn();
      if (!T().empty && speak[0]?.id !== 'posy') bad.push(`the porch lights, ${by}: the first is ${speak[0]?.id}, not posy`);
      if (last.id !== 'brandt') bad.push(`the porch lights, ${by}: the last is ${last.id}, not brandt`);
      for (const c of [...speak, last]) c.lines.forEach(([who, text], i) => line(`the porch light of ${c.id}`, who, text, c.lines[i - 1]?.[1]));
      for (const id of Object.keys(TOWN))
        if (TOWN[id].light !== undefined && !names.includes(TOWN[id].name)) look.push(`${id} is not on the page "Left a light on"`);
      about[step ? 'speak at most' : 'speak at least'] = speak.length;
      if (speak.length + silent.length < 20 && !T().empty)
        bad.push(`the porch lights, ${by}: only ${speak.length + silent.length} lamps with somebody at them`);
    } catch (e) {
      bad.push(`the porch lights, ${by}: ${String(e.message || e).slice(0, 200)}`);
    }
  }
  Object.assign(state.season, keep);
  /* what is asked for, and whether anybody ever says so */
  const src = [];
  (function read(dir) {
    for (const e of readdirSync(dir, { withFileTypes: true }))
      e.isDirectory() ? read(join(dir, e.name)) : /\.ts$/.test(e.name) && src.push(readFileSync(join(dir, e.name), 'utf8'));
  })(join(root, 'src'));
  const text = src.join('\n').replace(/^\s*(\/\/|\*|\/\*).*$/gm, ''),
    esc = (k) => k.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  for (const k of reads.flags) {
    /* its name turns up somewhere else than in a question, or is put together from two halves */
    const rest = text.replace(new RegExp(`\\bflag\\(\\s*(['"\`])${esc(k)}\\1\\s*\\)`, 'g'), '');
    if (!new RegExp(`(['"\`])${esc(k)}\\1`).test(rest) && !new RegExp(`(['"\`])${esc(k.replace(/[^.]*$/, ''))}(\\1 \\+|\\$\\{)`).test(rest))
      look.push(`a neighbor asks for the flag "${k}", and nobody sets it yet`);
  }
  for (const k of reads.fav)
    if (!new RegExp(`(advance\\(\\s*|story:\\s*)(['"\`])${esc(k)}\\2`).test(text))
      look.push(`a neighbor asks how far "${k}" has got, and nobody moves it on yet`);

  // ---- where they stand
  const q = new V3(),
    stuckIn = (a) => {
      q.copy(a.pos);
      w.phys.resolve(q, 0.2, 1.2);
      return flat(q, a.pos);
    };
  if (does('places')) {
    const still = [...f.all].filter(([id]) => !TOWN[id].days[d].path);
    for (const [id, a] of still) {
      const sits = a.an.mode === 'sit' || !a.ground;
      if (!sits && stuckIn(a) > 0.12) bad.push(`${id} stands in something solid at ${at(a.pos)}`);
      /* the door of a shop opens for whoever walks up to it. From out here it is a wall */
      const shop = T().shopAt(w, a.pos),
        inn = shop && w.marks[shop + '.in'],
        way = w.phys.path(inn ? new V3(inn[0], inn[1], inn[2]) : P0, a.pos, 0.28, 60000),
        end = way?.at(-1),
        r = TOWN[id].days[d].r ?? (String(TOWN[id].days[d].at).endsWith('.counter') ? 2.6 : 2);
      if (!end || flat(end, a.pos) > r + 0.25)
        bad.push(
          `${id} cannot be reached at ${at(a.pos)}${shop ? ` (${shop})` : ''}: ${end ? `the nearest place is ${flat(end, a.pos).toFixed(1)} m away, and they answer at ${r}` : 'there is no way'}`,
        );
      for (const h of w.hides || []) if (flat(h.p, a.pos) < 2 && Math.abs(h.p.y - a.pos.y) < 1.5) look.push(`${id} stands ${flat(h.p, a.pos).toFixed(1)} m from a hiding place`); // prettier-ignore
    }
  }
  // ---- a minute of watching: who bumps into whom, who gets stuck, who is ever close enough to be overheard
  const PAIRS = Object.entries(T().PAIRS).filter(([, p]) => p.days.includes(d)),
    near = new Map(PAIRS.map(([k]) => [k, Infinity])),
    close = new Map(),
    alike = new Map(),
    slow = new Map(),
    solid = new Map();
  let steps = 0;
  const watch = (dt) => {
    if (steps++ % 6) return;
    const l = all();
    for (let i = 0; i < l.length; i++) {
      const a = l[i];
      if (a === P.a) continue;
      if (a.path.length) {
        const m = slow.get(a) || { p: a.pos.clone(), t: 0 };
        if (flat(m.p, a.pos) > 0.35) (m.p.copy(a.pos), (m.t = 0));
        else m.t += dt * 6;
        slow.set(a, m);
        if (m.t > 6 && flat(P.pos, a.pos) > 1.6) (bad.push(`${a.id} walks and does not get anywhere at ${at(a.pos)}`), (m.t = -999));
        if (stuckIn(a) > 0.2) solid.set(a.id, (solid.get(a.id) || 0) + 1);
      }
      for (let j = i + 1; j < l.length; j++) {
        const b = l[j],
          m = flat(a.pos, b.pos);
        if (b === P.a || m > 6 || Math.abs(a.pos.y - b.pos.y) > 1.6) continue;
        const k = [a.id, b.id].sort().join(' and ');
        /* shoulder to shoulder is still beside each other; a child by the hand comes closer than a grown-up */
        if (m < 0.112 * (a.look.h + b.look.h)) close.set(k, (close.get(k) || 0) + 1);
        if (VOICE[a.id] && VOICE[b.id] && TOWN[a.id] && TOWN[b.id] && Math.abs(VOICE[a.id].p - VOICE[b.id].p) < 0.03 && m < (alike.get(k)?.[0] ?? 7)) alike.set(k, [m, VOICE[a.id].p, VOICE[b.id].p]); // prettier-ignore
      }
    }
    for (const [k, p] of PAIRS) {
      const ids = [...new Set(p.say.map((l) => l[0]))].map((id) => person(s, id));
      if (ids.every(Boolean)) near.set(k, Math.min(near.get(k), Math.max(...ids.map((a) => a.pos.distanceTo(ids[0].pos)))));
    }
  };
  E.hooks.push(watch);
  if (does('walk')) {
    /* from one end to the other, and nobody is spoken to */
    T().walk = true;
    const t = s.t,
      ok = await g.run(120, () => T().step === 2, DT);
    if (!ok) bad.push(`nobody gets through the street: after two minutes the test player was at ${at(P.pos)}`);
    about.walk = +(s.t - t).toFixed(1);
    if (s.t - t < 60) await g.run(60 - (s.t - t), () => false, DT);
    const n = steps / 6;
    for (const [k, c] of close) if (c / n > 0.12) look.push(`${k} stand in each other ${Math.round((c / n) * 100)}% of the time`);
    for (const [k, c] of solid) if (c > 8) bad.push(`${k} walks through something solid`);
    for (const [k, m] of near) if (m > (T().PAIRS[k].far ?? Math.max(6, T().PAIRS[k].r ?? 0))) look.push(`never overheard: "${k}" (${m === Infinity ? 'somebody is not here' : 'never closer than ' + m.toFixed(1) + ' m'})`); // prettier-ignore
    for (const [k, [m, a, b]] of alike) look.push(`${k} are ${m.toFixed(1)} m apart and sound alike (${a} and ${b})`);
    about.overheard = PAIRS.length;
  }
  // ---- and now with everybody, once
  if (does('talk')) {
    T().walk = true;
    await g.run(120, () => T().step === 2, DT);
    const said = [],
      sub = g.g.ui.sub.bind(g.g.ui);
    g.g.ui.sub = (n, c, t) => (said.push(t), sub(n, c, t));
    let mute = 0;
    for (const id of out) {
      const a = f.all.get(id);
      if (!a?.root.parent) continue;
      const r = TOWN[id].days[d].r ?? (String(TOWN[id].days[d].at).endsWith('.counter') ? 2.6 : 2),
        yaw = a.yaw;
      /* places in front of them, beside them and behind them where one can stand, with nothing in between. A player walks round somebody until it works */
      const places = [];
      for (let k = 0; k < 24 && places.length < 5; k++) {
        const e = yaw + (k % 12) * 0.52 * (k % 2 ? 1 : -1),
          m = k < 12 ? Math.min(1.45, r - 0.2) : r - 0.15,
          p = new V3(a.pos.x + Math.sin(e) * m, a.pos.y, a.pos.z + Math.cos(e) * m);
        p.y = w.phys.ground(p.x, p.z, a.pos.y + 0.5);
        q.copy(p);
        w.phys.resolve(q, 0.28, 1.2);
        if (flat(q, p) < 0.03 && Math.abs(p.y - a.pos.y) < 1 && w.phys.sees(new V3(p.x, p.y + 1.4, p.z), new V3(a.pos.x, a.pos.y + 1.4, a.pos.z)))
          places.push(p);
      }
      if (!places.length) {
        bad.push(`${id} has no room in front of them at ${at(a.pos)}`);
        continue;
      }
      const it = () => s.near?.obj && s.near.obj === a.B?.bones?.chest,
        n0 = said.length;
      let pressed = 0;
      const answered = () => said.length > n0 || E.cine;
      for (const p of places) {
        P.a.put(p.x, p.y, p.z, Math.atan2(a.pos.x - p.x, a.pos.z - p.z));
        P.pos = P.a.root.position;
        P.yaw = P.cy = P.a.yaw;
        await g.run(p === places[0] ? 2.4 : 1.6, () => {
          P.cy = Math.atan2(a.pos.x - P.pos.x, a.pos.z - P.pos.z);
          if (it() && !answered() && pressed++ < 3) E.input.hit.add('use');
          return answered();
        }, DT); // prettier-ignore
        if (answered() || (pressed && !TOWN[id].talk?.({ s, day: d, me: P.a.id, a }))) break;
      }
      if (!answered()) {
        /* somebody who only nods has nothing to ask for */
        if (TOWN[id].talk?.({ s, day: d, me: P.a.id, a }))
          (mute++, bad.push(`${id} does not answer at ${at(a.pos)} (${s.near ? 'the prompt is for ' + (s.near.label || s.near.id) : 'no prompt'})`));
        continue;
      }
      about.answered = (about.answered || 0) + 1;
      /* a conversation with a camera: to its end, as fast as one can press */
      if (E.cine) {
        const t = s.t,
          done = await g.run(90, () => {
            if (s.line && s.line.t > 0.3) s.line.done();
            if (g.g.ui.chosen) g.g.ui.chosen(0);
            s.want?.auto?.();
            return !E.cine;
          }, DT); // prettier-ignore
        if (!done) {
          bad.push(`the conversation with ${id} never ends (${(s.t - t).toFixed(0)} s)`);
          break;
        }
      } else {
        s.line?.done();
        await g.run(0.3, () => false, DT);
      }
    }
    T().over = true;
    if (!(await g.run(20, () => g.log.some?.((l) => l.done || l.n === 'census') || g.g.dir()?.dead, DT))) await g.run(1, () => false, DT);
  }
  for (const e of new Set(g.errors)) bad.push('error: ' + e.slice(0, 300));
  return { d, bad: [...new Set(bad)], look: [...new Set(look)], about };
}

// ---------- what it costs, in a real browser
async function draw() {
  const { finish, open } = await import('./lib.mjs'),
    p = await open('bot=1&watch=1&q=high&try=census&day=fri', { log: 'town' });
  let bad = 0;
  try {
    await p.waitForFunction(() => window.__town?.step === 1, null, { timeout: 240000 });
    const views = { west: [-58, -12, Math.PI / 2], middle: [0, -12, Math.PI / 2], back: [20, -12, -Math.PI / 2], stage: [40, -12, Math.PI / 2] };
    for (const [n, [x, z, yaw]] of Object.entries(views)) {
      const r = await p.evaluate(async ([x, z, yaw]) => {
        const T = window.__town, E = T.E, P = E.player, i = E.r.info.render;
        P.a.put(x, 0.05, z, yaw); P.pos = P.a.root.position; P.yaw = P.cy = yaw;
        const frame = () => new Promise((r) => { E.draw = true; requestAnimationFrame(() => requestAnimationFrame(() => r([i.calls, i.triangles]))); });
        for (let k = 0; k < 4; k++) await frame();
        const a = await frame(), l = [...T.w.actors, ...T.f.all.values()].filter((q) => q.root && q !== P.a), v = l.map((q) => q.root.visible);
        l.forEach((q) => { q.root.visible = false; q.root.scale.setScalar(0); });
        const b = await frame();
        l.forEach((q, k) => { q.root.visible = v[k]; q.root.scale.setScalar(1); });
        return [a[0] - b[0], a[1] - b[1], a[0], a[1], l.length];
      }, [x, z, yaw]); // prettier-ignore
      const over = r[0] > 90 || r[1] > 250000;
      bad += over;
      console.log(
        `${over ? 'FAIL' : 'ok  '} from the ${n}: ${r[4]} people cost ${r[0]} draw calls and ${Math.round(r[1] / 1000)}k triangles (90, 250k), of ${r[2]} and ${Math.round(r[3] / 1000)}k`,
      );
    }
    const mem = [];
    for (let k = 0; k < 3; k++) {
      await p.evaluate(() => window.__town.visit());
      mem.push(await p.evaluate(() => [window.__town.E.r.info.memory.geometries, window.__town.E.r.info.memory.textures]));
    }
    const leak = mem[2][0] > mem[1][0] + 4 || mem[2][1] > mem[1][1] + 2;
    bad += leak;
    console.log(`${leak ? 'FAIL' : 'ok  '} three visits: ${mem.map((m) => m.join(' geometries, ') + ' textures').join(' | ')}`);
    for (const e of new Set(p.errs)) (bad++, console.log('ERROR', e.slice(0, 300)));
  } catch (e) {
    bad++;
    console.log('FAIL', String(e.message || e).slice(0, 400));
  }
  await p.close();
  await finish(bad ? 1 : 0);
}

// ----------
if (one) {
  console.log('RESULT ' + JSON.stringify(await day(what)));
  process.exit(0);
} else if (what === 'draw') await draw();
else {
  const jobs = what.split(','),
    res = [],
    t0 = Date.now();
  await Promise.all(
    Array.from({ length: +(process.env.PAR || 2) }, async () => {
      for (let d; (d = jobs.shift());)
        await new Promise((ok) => {
          const p = spawn(process.execPath, ['--max-old-space-size=1500', ME, '--one', d, parts], { stdio: ['ignore', 'pipe', 'inherit'] });
          let o = '';
          p.stdout.on('data', (b) => (o += b));
          p.on('close', () => {
            const l = o.split('\n').find((x) => x.startsWith('RESULT ')),
              r = l ? JSON.parse(l.slice(7)) : { d, bad: ['it stopped: ' + o.slice(-400)], look: [], about: {} };
            res.push(r);
            console.log(
              `${r.bad.length ? 'FAIL' : 'ok  '} ${d}: ${Object.entries(r.about)
                .map(([k, v]) => `${v} ${k}`)
                .join(', ')}`,
            );
            for (const b of r.bad) console.log('     ', b);
            for (const b of r.look) console.log('      look at:', b);
            ok();
          });
        });
    }),
  );
  console.log(`${res.filter((r) => !r.bad.length).length} of ${res.length} days are as they should be (${Math.round((Date.now() - t0) / 1000)} s)`);
  process.exit(res.some((r) => r.bad.length) ? 1 : 0);
}

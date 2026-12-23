// Listens to the whole sound system on a clock that runs as fast as it can, and holds it to the level plan in src/core/sound/mix.ts.
//   node tests/sound.mjs                    everything
//   node tests/sound.mjs moments            one part, or several (names,steps): fx loops places steps voices doors moments cost names
//   node tests/sound.mjs fx till,ding       one part, only these
//   node tests/sound.mjs marks              builds every level: what is looking for a mark that is not there? (only when asked for: it takes minutes)
//   node tests/sound.mjs season [1,3]       whole episodes without a browser: what is left running, what breaks, what it costs (only when asked for)
//   node tests/sound.mjs trim [till,ding]   works out src/core/sound/trims.ts again, after an effect was changed or added
//   WAV=folder                              also writes what it heard, to look at or to listen to
// Numbers are LUFS over the loudest 0.4 seconds. "small" is what is left of it on a loudspeaker that has nothing below 250 Hz.
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { join } from 'path';
const [part = '', only = ''] = process.argv.slice(2),
  list = only ? only.split(',') : null,
  wav = process.env.WAV,
  bad = [],
  say = (...a) => console.log(...a),
  no = (s) => (bad.push(s), say('  !! ' + s));
if (wav) mkdirSync(wav, { recursive: true });
const want = (p) => !part || part.split(',').includes(p),
  file = (n) => (wav ? { wav: join(wav, n.replace(/\W+/g, '-') + '.wav') } : {}),
  pick = (a) => (list ? a.filter((x) => list.includes(x)) : a);
/** every .ts file of the game */
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.ts') ? [join(d, f)] : []));

if (part === 'season') {
  /* whole episodes, with the sound on, on a loudspeaker that makes none: no browser, no turn in the queue. One episode to a process */
  if (list?.length !== 1) {
    const { spawnSync } = await import('child_process');
    for (const n of list ?? ['1', '2', '3', '4', '5', '6', '7', '8'])
      if (spawnSync(process.execPath, ['--max-old-space-size=1500', process.argv[1], 'season', n], { stdio: 'inherit' }).status) bad.push(n);
    say(bad.length ? `\nlook at episode ${bad.join(', ')}` : '\nall within the plan');
    process.exit(bad.length ? 1 : 0);
  }
  const real = () => Number(process.hrtime.bigint()) / 1e6,
    until = real() + 1.5e6,
    { SILENT, Still } = await import('./still.mjs'),
    { game } = await import('./nodraw.mjs').catch(() => {
      say('This part needs tests/nodraw.mjs, the game without a browser');
      process.exit(1);
    }),
    T = await game(`bot=1&only=1&q=low&ep=${list[0]}`, { window: SILENT }),
    { A } = T.g,
    where = () => T.g.dir()?.label || 'before the first scene';
  T.win.dispatchEvent({ type: 'pointerdown' });
  const c = Still.last,
    desk = c.all,
    was = new Map(),
    quiet = [],
    left = new Set();
  let world = null,
    seen = 0,
    sec = 0,
    n = 0,
    ms = 0,
    most = 0,
    at = '';
  /* what a picture costs. What is done in little pieces looks at the clock, and the one of the game stands still during a picture */
  const frame = A.frame.bind(A),
    cpu = () => (process.threadCpuUsage ?? process.cpuUsage)().user / 1000;
  A.frame = (...a) => {
    const old = performance.now,
      t = cpu();
    performance.now = real;
    frame(...a);
    performance.now = old;
    ms += cpu() - t;
  };
  const step = T.E.step.bind(T.E);
  T.E.step = (dt) => {
    if (T.E.world !== world) {
      /* whatever goes on now belongs to the level that has just been closed */
      for (const l of A.going) was.set(l, where());
      world = T.E.world;
      seen = sec;
    }
    c.go(dt);
    step(dt);
    sec += dt;
    if (world && seen && sec - seen > 4) {
      for (const l of A.going) if (was.has(l)) left.add(`"${l.n}", begun in "${was.get(l)}", still goes on in "${where()}"`);
      seen = 0;
    }
    if (++n % 15) return;
    const k = c.alive(desk);
    if (k > most) [most, at] = [k, where()];
    if (!A.talk.loud && !A.cue && !T.E.cine) quiet.push(k);
  };
  await T.run(5400, () => T.log.some((l) => l.done) || real() > until, 1 / 30);
  const mid = quiet.sort((a, b) => a - b)[quiet.length >> 1];
  say(
    `episode ${list[0]}: ${sec.toFixed(0)} s, ${c.started} sounds and parts of sounds; ${desk.size} nodes are always there, ${mid ?? '-'} at work in a quiet moment, ${most} at the most (${at}); ${(ms / n).toFixed(2)} ms a picture`,
  );
  if (!T.log.some((l) => l.done)) no('it did not end');
  for (const x of [...left, ...new Set(T.errors)]) no(x);
  for (const l of T.log) if (l.n && !l.ok) no(`the scene "${l.n}" was not finished`);
  if (most > 600) no(`${most} nodes at work, meant to be 600 at the most`);
  if (ms / n > 1.5) no(`${(ms / n).toFixed(2)} ms a picture, meant to be 1.5 at the most`);
  process.exit(bad.length ? 1 : 0);
}
const lib = await import('./lib.mjs');
if (part === 'marks') {
  /* builds every level there is (once each, or in every version with MARKS=all) and lists the noises that look for a mark which is not there */
  const m = await lib.open('try=marks' + (process.env.MARKS ? '&all=1' : ''), { view: { viewport: { width: 320, height: 180 } } });
  await m.waitForFunction(() => window.__marks?.done, null, { timeout: 280000 });
  const r = await m.evaluate(() => window.__marks);
  for (const [l, x] of Object.entries(r.levels)) {
    say(`${l}: ${x.n} things make a noise of their own`);
    for (const q of x.miss) no(`${l}: ${q}`);
  }
  for (const x of m.errs || []) no(x);
  await m.close();
  say(bad.length ? `\n${bad.length} things to look at` : '\nevery mark is there');
  await lib.finish(bad.length ? 1 : 0);
}
const p = await lib.open('try=silence', { view: { viewport: { width: 320, height: 180 } } });
await p.waitForFunction(() => window.__g?.A && window.__g?.E, null, { timeout: 60000 });
const e = await (await import('./ear.mjs')).ear(p),
  N = await p.evaluate(() => window.__g.A.names);

/** somebody walks, or runs */
const walk = (f, run, gap, w) => `for (let i = 0; i < 9; i++) at(0.1 + i * ${gap}, () => X.step('${f}', ${run}, undefined, ${w}))`;
if (part === 'trim') {
  /* everything is multiplied until it is as loud as its table says, unless its first click would hurt before that */
  const F = 'src/core/sound/trims.ts',
    src = readFileSync(F, 'utf8'),
    part = (n) => src.slice(src.indexOf('export const ' + n)).split('};')[0],
    [T, ST, LT] = ['TRIM', 'STEPTRIM', 'LOOPTRIM'].map((n) =>
      Object.fromEntries([...part(n).matchAll(/^ {2}(\w+): ([\d.e-]+),/gm)].map((m) => [m[1], +m[2]])),
    );
  const find = async (n, T, lv, cap, sec, o, play) => {
    const was = T[n] ?? 1;
    for (let i = 0; i < 4; i++) {
      const r = await e.hear(sec, play((T[n] ?? 1) / was), o);
      if (r.mom < -90) {
        no(`${n} is silent`);
        break;
      }
      const k = Math.min(10 ** ((lv - r.mom) / 20), cap / r.peak);
      if (list) say(n, T[n] ?? 1, 'gives', r.mom, 'peak', r.peak, 'meant to be', lv);
      if (Math.abs(k - 1) < 0.03) break;
      T[n] = +((T[n] ?? 1) * k).toPrecision(3);
    }
  };
  for (const [n, [lv, big]] of Object.entries(N.fx))
    if (!list || list.includes(n)) await find(n, T, lv, big ? 0.75 : 0.5, big ? 5 : 3.6, {}, (v) => `X.sfx('${n}', { v: ${v} })`);
  /* loops are measured at a quarter, or their neighbors in the desk would squeeze them */
  for (const [n, [lv]] of Object.entries(N.loops))
    if (!list || list.includes(n)) await find(n, LT, lv - 12, 0.7, 8, { from: 1.2 }, (v) => `X.loop('${n}', { v: ${0.25 * v} })`);
  /* nine steps in a row, as somebody walks */
  for (const n of N.floors) if (!list || list.includes(n)) await find(n, ST, -35, 0.5, 5.2, {}, (v) => walk(n, 0, 0.55, 0.8 * v));
  const rows = (N, T) =>
    Object.keys(N)
      .filter((n) => T[n] !== undefined)
      .map((n) => `  ${n}: ${T[n]},`)
      .join('\n');
  writeFileSync(
    F,
    `// Written by \`node tests/sound.mjs trim\`, do not change by hand: what each effect is multiplied by, so that it is as loud as its table says.
export const TRIM: Record<string, number> = {\n${rows(N.fx, T)}\n};
/** for a step on each floor */
export const STEPTRIM: Record<string, number> = {\n${rows(Object.fromEntries(N.floors.map((n) => [n])), ST)}\n};
/** the same for the loops */
export const LOOPTRIM: Record<string, number> = {\n${rows(N.loops, LT)}\n};\n`,
  );
  say(`${Object.keys(T).length} effects, ${Object.keys(ST).length} floors, ${Object.keys(LT).length} loops`);
}
if (want('fx')) {
  let n = 0;
  for (const k of pick(Object.keys(N.fx))) {
    const [lv, big] = N.fx[k],
      r = await e.hear(big ? 6 : 4, `X.sfx('${k}')`, file(k));
    n++;
    if (list) say(k, r);
    if (r.mom < -90) no(`${k} is silent`);
    else if (r.mom > lv + 2.5) no(`${k} is too loud: ${r.mom}, meant to be ${lv}`);
    else if (r.mom < lv - 2.5 && r.peak < 0.42) no(`${k} is too quiet: ${r.mom}, meant to be ${lv}`);
    if (r.hot || r.peak >= 0.99) no(`${k} touches the ceiling`);
    if (lv >= -26 && r.small < r.mom - 13) no(`${k} is hardly there on a small loudspeaker: ${r.small}`);
  }
  say(`effects: ${n}`);
}
if (want('loops')) {
  let n = 0;
  for (const k of pick(Object.keys(N.loops))) {
    const [lv] = N.loops[k],
      r = await e.hear(10, `X.loop('${k}', { v: 0.25 })`, { from: 1.2, ...file('loop-' + k) });
    n++;
    if (list) say(k, r);
    if (Math.abs(r.mom + 12 - lv) > 3) no(`the loop ${k}: ${(r.mom + 12).toFixed(1)}, meant to be ${lv}`);
    if (r.nodes > 5) no(`the loop ${k} costs ${r.nodes} nodes`);
  }
  say(`loops: ${n}`);
}
if (want('places')) {
  let n = 0;
  for (const k of pick(N.places)) {
    if (k === 'silence') continue;
    /* only what goes on all the time; the small things now and then are effects like all the others */
    const r = await e.hear(9, `X.amb('${k}')`, { from: 4, ...file('place-' + k) });
    n++;
    if (list) say(k, r);
    if (r.avg > -29 || r.avg < -46) no(`the place ${k}: ${r.avg}, meant to be between -30 and -45`);
    if (r.lr < -0.25) no(`the place ${k} loses itself on one loudspeaker: ${r.lr}`);
  }
  say(`places: ${n}`);
}
if (want('steps')) {
  for (const f of pick(N.floors)) {
    const a = await e.hear(5.2, walk(f, 0, 0.55, 0.8), file('step-' + f)),
      b = await e.hear(3.6, walk(f, 1, 0.33, 0.8));
    if (list) say(f, a, b);
    if (Math.abs(a.mom + 35) > 2.5) no(`a step on ${f}: ${a.mom}, meant to be -35`);
    if (b.mom > -24 || b.mom < a.mom + 2) no(`running on ${f}: ${b.mom}, walking is ${a.mom}`);
  }
  say(`floors: ${N.floors.length}`);
}
if (want('doors'))
  for (const k of pick([
    'wood',
    'heavy',
    'metal',
    'glass',
    'screen',
    'sauna',
    'shop',
    'car',
    'truck',
    'cupboard',
    'locker',
    'fridge',
    'gate',
    'hatch',
    'garage',
  ])) {
    let s = k.padEnd(10);
    for (const q of ['open', 'shut', 'rattle', 'thump', 'burst']) {
      const r = await e.hear(3.2, `X.door('${k}', '${q}')`, file(`door-${k}-${q}`));
      s += ` ${q} ${r.mom}`;
      if (r.mom > -17 || r.mom < -38) no(`a door, ${k} ${q}: ${r.mom}`);
    }
    say(s);
  }
if (want('voices')) {
  const L = "It's not a light, Dez. It's *looking* for one.",
    at = (o) => `X.say(${o.p ?? 1}, ${JSON.stringify(L)}, 3.5, ${JSON.stringify(o)})`;
  for (const who of pick(['june', 'toby', 'wren', 'dez', 'vic', 'ada', 'ray', 'vale', 'koski', 'posy', 'fern', 'linnea', 'gil', 'mayor'])) {
    const r = await e.hear(4.4, at({ who }), file('voice-' + who));
    say(`${who.padEnd(8)} ${r.mom} small ${r.small} over at ${r.len} s`);
    if (Math.abs(r.mom + 18) > 2.5) no(`${who} speaks at ${r.mom}`);
  }
  const devs = ['radio', 'phone', 'pa', 'tape', 'tv', 'car', 'wall', 'water', 'can', 'drivein'].map((dev) => ({ dev }));
  for (const o of list ? [] : [{ whisper: true }, { shout: true }, ...devs]) {
    const r = await e.hear(4.4, at({ who: 'june', ...o }), file('voice-' + Object.keys(o)[0] + (o.dev || '')));
    say(`june ${JSON.stringify(o)} ${r.mom}`);
    /* what comes through a wall or a tin may be softer, but never louder */
    if (r.mom > -13 || r.mom < -25) no(`${JSON.stringify(o)}: ${r.mom}`);
  }
}
/* real moments of the game, everything together: [what, seconds, script, what to load first, may it be this loud] */
const LINE = `X.say(1, ${JSON.stringify("It's not a light, Dez. It's *looking* for one.")}, 3.5, { who: 'june' })`,
  MOMENTS = [
    ['a line alone', 4, LINE, { is: -18 }],
    ['the street at night, under a line', 6, `X.amb('night'); at(1.6, () => ${LINE})`, { from: 1.9, to: 5, is: -18 }],
    ['a bell under a line', 6, `at(0.5, () => X.sfx('bell', { v: 0.9, r: 0.5, rev: 0.7 })); at(1, () => ${LINE})`, {}],
    ['the church bell of the first minute (1)', 6, `X.amb('shorenight'); at(1, () => X.sfx('bell', { v: 0.9, r: 0.5, rev: 0.7 }))`, {}],
    [
      'the deep bell and the boom (5)',
      6,
      `X.amb('deep'); at(1, () => { X.sfx('deepbell', { v: 1.2, r: 0.8, rev: 1 }); X.sfx('boom', { v: 1 }); })`,
      {},
    ],
    ['the gate falls (5)', 6, `at(0.5, () => { X.sfx('rumble', { v: 1 }); X.sfx('slam', { v: 1 }); })`, {}],
    [
      'the crash (5)',
      6,
      `X.music('chase', 0.1); X.loop('engine', { v: 0.21 }); at(2, () => X.sfx('horn', { v: 1 })); at(2.6, () => X.sfx('crash', { v: 1.2 }))`,
      { load: ['chase'] },
    ],
    ['the last bell (8)', 6, `at(0.5, () => { X.sfx('bell', { v: 1, r: 0.5, rev: 0.9 }); X.sfx('deepbell', { v: 0.45 }); })`, {}],
    [
      'caught',
      7,
      `X.tension = 1; X.music('dread', 0.1); at(1.5, () => X.sfx('lamphunt', { v: 1.1 })); at(3, () => X.sfx('lamphunt', { v: 0.9 })); at(3.9, () => X.sfx('fail', { v: 1 }))`,
      { load: ['dread'] },
    ],
    ['somebody sleeps next door: a line', 4, LINE, { is: -18, set: { night: true } }],
    ['somebody sleeps next door: the biggest bell', 6, `X.sfx('bell', { v: 1, r: 0.5, rev: 0.9 })`, { is: -20, set: { night: true } }],
    ['one loudspeaker: the drowned town', 9, `X.amb('deep')`, { from: 4, is: -33, off: 4, set: { mono: true } }],
    [
      'a step, a door, a switch',
      4,
      `at(0.2, () => X.step('wood', 0)); at(0.7, () => X.step('wood', 0)); at(1.2, () => X.sfx('door')); at(2.4, () => X.sfx('switch'))`,
      {},
    ],
  ];
if (want('moments'))
  for (const [n, s, b, o] of MOMENTS) {
    if (only && !n.includes(only)) continue;
    const r = await e.hear(s, (o.load ? `await Promise.all(${JSON.stringify(o.load)}.map((x) => X.load(x)));` : '') + b, {
      ...o,
      async: true,
      ...file(n),
    });
    say(`${n}: ${r.mom}, small ${r.small}, average ${r.avg}, peak ${r.peak}`);
    if (r.mom > -11.5) no(`${n} is too loud: ${r.mom}, nothing may be above -12`);
    if (r.hot || r.peak >= 0.99) no(`${n} touches the ceiling: ${r.peak}`);
    if (o.is && Math.abs(r.mom - o.is) > (o.off ?? 1.5)) no(`${n}: ${r.mom}, meant to be ${o.is}`);
  }
if (want('cost')) {
  /* a quiet minute: a place, with nothing or with six things that hum nearby. Nobody talks. The desk itself has about forty nodes that are always there */
  const SIX = `['streetlamp', 'streetlamp', 'tube', 'fridge', 'soda', 'clock'].forEach((n, i) => X.loop(n, { p: V(3 + 2 * i, 1, i % 2 ? 4 : -4), v: 0.5, dull: 9000 }))`;
  for (const [n, b, max] of [
    ['a street at dusk', `X.amb('dusk')`, 60],
    ['a street at dusk with six things that hum', `X.amb('dusk'); ${SIX}`, 90],
    ['the drowned town', `X.amb('deep')`, 60],
  ]) {
    const r = await e.hear(20, b, { from: 1, fps: 5 });
    say(
      `${n}: ${r.nodes} nodes made in twenty seconds; every second costs ${(r.cpu / 20.7).toFixed(1)} ms beside the page and ${(r.work / 20.7).toFixed(1)} ms in it`,
    );
    if (r.nodes > max) no(`${n}: ${r.nodes} nodes, meant to be ${max} at the most`);
  }
}
if (want('names')) {
  /* everything the game calls by name has to be there */
  const src = files('src').map((f) => [f, readFileSync(f, 'utf8')]),
    look = (re, have, what) => {
      let n = 0;
      for (const [f, s] of src)
        for (const m of s.matchAll(re)) {
          const x = m[1] ?? m[2];
          n++;
          if (!have.has(x)) no(`${f}:${s.slice(0, m.index).split('\n').length} asks for the ${what} "${x}", which there is not`);
        }
      say(`${what}: ${n} calls`);
    };
  const fx = new Set(Object.keys(N.fx)),
    loops = new Set([...Object.keys(N.loops), 'counting']);
  look(/\bsfx\(\s*'(\w+)'/g, fx, 'effect');
  look(/\bloop\(\s*'(\w+)'|\bloop: '(\w+)'/g, loops, 'loop');
  look(/\bamb: '(\w+)'|\bamb\('(\w+)'\)/g, new Set([...N.places, ...N.same]), 'place');
  /* things that make a noise now and then: by their own name, or by another one */
  look(/\bsound\(\s*'(\w+)',(?![^;]*\b(?:loop|name): )[^;]*\bevery: /g, fx, 'thing');
  look(/\bevery: \[[^;{}]*\bname: '(\w+)'|\bname: '(\w+)', every: /g, fx, 'thing');
  for (const [who, kind, x] of N.asked) if (!(kind === 'fx' ? fx : loops).has(x)) no(`${who} asks for the ${kind} "${x}", which there is not`);
  say(`tables: ${N.asked.length} names`);
}
for (const x of p.errs || []) no(x);
await p.close();
say(bad.length ? `\n${bad.length} things to look at` : '\nall within the plan');
await lib.finish(bad.length ? 1 : 0);

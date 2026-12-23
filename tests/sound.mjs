// Listens to the whole sound system on a clock that runs as fast as it can, and holds it to the level plan in src/core/sound/mix.ts.
//   node tests/sound.mjs                    everything
//   node tests/sound.mjs moments            one part: fx loops places steps voices moments names
//   node tests/sound.mjs fx till,ding       one part, only these
//   node tests/sound.mjs marks              builds every level: what is looking for a mark that is not there? (only when asked for: it takes minutes)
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
const want = (p) => !part || part === p,
  file = (n) => (wav ? { wav: join(wav, n.replace(/\W+/g, '-') + '.wav') } : {}),
  pick = (a) => (list ? a.filter((x) => list.includes(x)) : a);
/** every .ts file of the game */
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.ts') ? [join(d, f)] : []));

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
  await lib.finish();
  say(bad.length ? `\n${bad.length} things to look at` : '\nevery mark is there');
  process.exit(bad.length ? 1 : 0);
}
const p = await lib.open('try=silence', { view: { viewport: { width: 320, height: 180 } } });
await p.waitForFunction(() => window.__g?.A && window.__g?.E, null, { timeout: 60000 });
const e = await (await import('./ear.mjs')).ear(p),
  N = await p.evaluate(() => window.__g.A.names);

if (part === 'trim') {
  /* everything is multiplied until it is as loud as its table says, unless its first click would hurt before that */
  const F = 'src/core/sound/trims.ts',
    src = readFileSync(F, 'utf8'),
    [T, LT] = src.split('LOOPTRIM').map((s) => Object.fromEntries([...s.matchAll(/^ {2}(\w+): ([\d.]+),/gm)].map((m) => [m[1], +m[2]])));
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
  const rows = (N, T) =>
    Object.keys(N)
      .filter((n) => T[n] !== undefined)
      .map((n) => `  ${n}: ${T[n]},`)
      .join('\n');
  writeFileSync(
    F,
    `// Written by \`node tests/sound.mjs trim\`, do not change by hand: what each effect is multiplied by, so that it is as loud as its table says.
export const TRIM: Record<string, number> = {\n${rows(N.fx, T)}\n};
/** the same for the loops */
export const LOOPTRIM: Record<string, number> = {\n${rows(N.loops, LT)}\n};\n`,
  );
  say(`${Object.keys(T).length} effects, ${Object.keys(LT).length} loops`);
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
if (want('voices')) {
  const L = "It's not a light, Dez. It's *looking* for one.",
    at = (o) => `X.say(${o.p ?? 1}, ${JSON.stringify(L)}, 3.5, ${JSON.stringify(o)})`;
  for (const who of pick(['june', 'toby', 'wren', 'dez', 'vic', 'ada', 'ray', 'vale', 'koski', 'posy', 'fern', 'linnea', 'gil', 'mayor'])) {
    const r = await e.hear(4.4, at({ who }), file('voice-' + who));
    say(`${who.padEnd(8)} ${r.mom} small ${r.small} over at ${r.len} s`);
    if (Math.abs(r.mom + 18) > 2.5) no(`${who} speaks at ${r.mom}`);
  }
  for (const o of [{ whisper: true }, { radio: true }, { dev: 'phone' }, { dev: 'pa' }]) {
    const r = await e.hear(4.4, at({ who: 'june', ...o }), file('voice-' + Object.keys(o)[0] + (o.dev || '')));
    say(`june ${JSON.stringify(o)} ${r.mom}`);
    if (Math.abs(r.mom + 18) > 5) no(`${JSON.stringify(o)}: ${r.mom}`);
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
    if (o.is && Math.abs(r.mom - o.is) > 1.5) no(`${n}: ${r.mom}, meant to be ${o.is}`);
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
  look(/\bA\.sfx\(\s*'(\w+)'/g, new Set(Object.keys(N.fx)), 'effect');
  look(/\b(?:A|s)\.loop\(\s*'(\w+)'|\bloop: '(\w+)'/g, new Set(Object.keys(N.loops)), 'loop');
}
for (const x of p.errs || []) no(x);
await p.close();
await lib.finish();
say(bad.length ? `\n${bad.length} things to look at` : '\nall within the plan');
process.exit(bad.length ? 1 : 0);

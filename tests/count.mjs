// How much every place asks of the graphics card, counted without one. No browser and no turn in the queue: the levels are built in plain Node, and the
// game's own renderer draws them on a card that only keeps the books (tests/count/page.js), so the numbers are the ones a browser would show.
//   node tests/count.mjs                        everything, High and Low
//   node tests/count.mjs ../shops-a             the same for another checkout
//   node tests/count.mjs --only=town:dusk,dam   some levels only (a name, or name:version)
//   node tests/count.mjs --why=town:dusk/west   what is drawn there, material by material: where to begin when a place is over (also 'inside heron'; --low)
//   node tests/count.mjs --all                  every version of every level (without it: the town in four, two of each of the others)
// One line for each place, seen in twelve directions: the worst picture of the twelve, and in brackets what has changed since the last run in the same
// checkout. Exit code 1 when a limit is broken. About twenty seconds of work for the processor, shared by four processes.
import { spawn } from 'child_process';
import { createHash } from 'crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { cpus, loadavg } from 'os';
import { dirname, join, resolve } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { bundle, ROOT } from './count/bundle.mjs';
/** one picture, with shadows and the lens (docs/handbook/README.md, section 5). `build`: seconds of level code; `mats`: different materials in one level */
const LIMIT = {
  high: { draws: 350, tris: 700, build: 2, mats: 300 },
  low: { draws: 350, tris: 250, build: 2, mats: 300 },
  /** everybody who is out on Lantern Night, on top of the street without them */
  crowd: { draws: 90, tris: 250 },
};
/** known to be over, with the number they had when it was written down: they may shrink, not grow. '<quality> <level>[:<version>] [<place>] <what>'; without a version or
 * a place it stands for all of them. Take a line out as soon as it is not needed */
const KNOWN = {
  'high town:fest shoreline road tris': 715,
  'high town:fest people tris': 350,
  'low town:fest people tris': 350,
  'low town tris': 663,
  'high station mats': 322,
  'low station mats': 322,
  'high station draws': 413,
  'low station draws': 410,
  'low station tris': 273,
};
/** where people really stand in the town */
const STREET = { west: [-40, -12], heron: [-30, -12], square: [0, -12], east: [34, -12], 'shoreline road': [-20, 32], alley: [0, -36] };
const ME = fileURLToPath(import.meta.url),
  arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3),
  flag = (k) => process.argv.includes('--' + k),
  files = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : /\.ts$/.test(e.name) ? [join(d, e.name)] : [])) : []); // prettier-ignore

/** every version of every level that a scene, a game or a sandbox asks for: read from the sources, so that nobody has to keep a list */
function versions(root) {
  const out = {};
  for (const f of ['story', 'play', 'tries'].flatMap((d) => files(join(root, 'src', d))).concat(join(root, 'src/main.ts')))
    for (const [, l, v, d] of readFileSync(f, 'utf8').matchAll(/\b([a-z]\w*)\(\s*'([a-z][\w-]*)'(?:,\s*'([a-z][\w-]*)')?\s*\)/g)) (out[l] ??= new Set()).add(v + (d ? '.' + d : '')); // prettier-ignore
  return out;
}
/** a light that is not in the pool changes the number of lights, and then every shader in the game is made again in the middle of a scene */
const lamps = (root) =>
  files(join(root, 'src')).flatMap((f) =>
    /gfx.light\.ts$|core.world\.ts$|src.(view|lab)\.ts$/.test(f)
      ? []
      : readFileSync(f, 'utf8')
          .split('\n')
          .flatMap((l, i) =>
            /new (THREE\.)?(Point|Spot|Directional|Hemisphere|Ambient|RectArea)Light\(/.test(l) ? [`${f.slice(root.length + 1)}:${i + 1}`] : [],
          ),
  );

// ---- one process: some levels at one quality. Prints a line of JSON for each thing it finds
async function work(file, q, jobs, why) {
  globalThis.__query = '?q=' + q;
  const say = (o) => process.stdout.write('@' + JSON.stringify(o) + '\n');
  console.log = console.warn = console.error = () => {};
  const { E, LEVELS, THREE, Dir, folk, ui, anybody } = await import(pathToFileURL(file).href),
    P = globalThis.__page,
    cpu = () => {
      const c = process.cpuUsage();
      return (c.user + c.system) / 1e6;
    };
  P.lean = true;
  E.init(document.createElement('div'));
  ui?.init(document.createElement('div'));
  const at = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    seen = new THREE.Vector3(),
    r = E.r,
    pl = E.player;
  let shadow = 0,
    list = null;
  const sm = r.shadowMap.render;
  r.shadowMap.render = (...a) => {
    const n = r.info.render.calls;
    if (list) list.in = 'shadow of ';
    sm.apply(r.shadowMap, a);
    if (list) list.in = '';
    shadow += r.info.render.calls - n;
  };
  const one = r.renderBufferDirect;
  r.renderBufferDirect = (cam, scene, geo, m, o, g) => {
    const n = r.info.render.calls,
      t = r.info.render.triangles;
    one.call(r, cam, scene, geo, m, o, g);
    if (!list) return;
    const real = (list.in && !Array.isArray(o.material) && o.material) || m,
      k = `${list.in}${real?.name || real?.type || '?'}${o.name ? ' (' + o.name + ')' : ''}${o.isInstancedMesh ? ' x' + o.count : ''}`,
      e = (list.of[k] ??= [0, 0]);
    e[0] += r.info.render.calls - n;
    e[1] += r.info.render.triangles - t;
  };
  pl.camera = (dt, c) => {
    c.position.copy(eye);
    c.fov = 50;
    c.lookAt(seen);
  };
  pl.focus = () => at;
  pl.update = () => {};
  /** stand at x, z and look in one direction, long enough for the rooms and the lamps to settle */
  const look = (w, x, z, a, back) => {
    const y = w.phys.ground(x, z, 50),
      s = Math.sin(a),
      c = Math.cos(a);
    at.set(x, y + 1.15, z);
    eye.set(x - s * back, y + 1.75, z - c * back);
    seen.set(x + s * 20, y + 1.15, z + c * 20);
    pl.pos.set(x, y, z);
    let d = 0,
      t = 0,
      h = 0;
    for (let i = 0; i < 2; i++) {
      shadow = 0;
      E.tick(0.3);
      const n = r.info.render;
      if (n.calls > d) ((d = n.calls), (h = shadow));
      t = Math.max(t, n.triangles);
    }
    return { a: Math.round((a * 180) / Math.PI), draws: d, shadow: h, tris: Math.round(t / 1000) };
  };
  const place = (w, lv, n, x, z, back, dirs = 12) => {
    const all = [];
    for (let i = 0; i < dirs; i++) all.push(look(w, x, z, (i * Math.PI * 2) / dirs, back));
    const by = all.slice().sort((p, q) => q.draws - p.draws),
      worst = { ...by[0], tris: Math.max(...all.map((o) => o.tris)), mid: by[dirs >> 1].draws };
    if (why === n) {
      list = { of: {}, in: '' };
      const o = look(w, x, z, (worst.a * Math.PI) / 180, back);
      say({ why: Object.entries(list.of).map(([k, v]) => [k, v[0] / 2, v[1] / 2000]), at: o });
      list = null;
    }
    return { place: n, ...worst, all };
  };
  const broken = (lv, e) => say({ lv, error: String(e?.stack || e).split('\n').slice(0, 5).join(' ') }); // prettier-ignore
  for (let lv of jobs) {
    const [l, v] = lv.split(':'),
      self = P.canvas.self,
      c0 = cpu();
    let w,
      dice = 7;
    /* the same numbers every time, whatever was built before */
    Math.random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
    E.t = 0;
    pl.mode = 'foot';
    try {
      w = LEVELS[l](...(v ? v.split('.') : [undefined]));
      const build = cpu() - c0;
      E.setWorld(w);
      const mats = new Set(),
        own = [],
        rows = [];
      let pieces = 0,
        casts = 0;
      w.scene.traverse((o) => {
        if (o.isLight) {
          for (let p = o; p; p = p.parent) if (p === E.pool.g) return;
          own.push(o.type);
        }
        if (!o.material) return;
        pieces++;
        if (o.castShadow) casts++;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
      });
      if (l === 'town') for (const n in STREET) rows.push(place(w, lv, n, ...STREET[n], 3.2));
      /* inside: the middle of every shop. Elsewhere: where the marks are, one for every ten metres */
      for (const z of [...w.zones].reverse())
        if (w.obj[z.n]?.room) rows.push(place(w, lv, 'inside ' + z.n, (z.box[0] + z.box[2]) / 2, (z.box[1] + z.box[3]) / 2, 2));
      if (l !== 'town') {
        const cell = new Set(),
          pts = [];
        for (const n in w.marks) {
          const [x, , z] = w.marks[n],
            k = Math.round(x / 10) + ' ' + Math.round(z / 10);
          if (!cell.has(k)) (cell.add(k), pts.push([n, x, z]));
        }
        const best = [];
        for (let i = 0; i < pts.length; i += Math.max(1, pts.length / 10)) best.push(place(w, lv, ...pts[Math.floor(i)], 2.4, 6));
        best.sort((p, q) => q.draws - p.draws);
        const t = best.slice().sort((p, q) => q.tris - p.tris)[0];
        if (best[0]) rows.push(best[0]);
        if (t && t !== best[0]) rows.push(t);
      }
      say({ lv, build, mats: mats.size, pieces, casts, lamps: own, self: P.canvas.self - self, how: P.canvas.last, rows, mem: { ...P.gpu }, prog: r.info.programs.length }); // prettier-ignore
      /* and the same street when everybody has come */
      if (v === 'fest' && Dir && folk?.populate) {
        lv += ' with everybody';
        const s = new Dir();
        let ready = false;
        s.level(() => w).then(() => (ready = true));
        /* the game stands still until everything is on the card */
        for (let i = 0; i < 900 && !ready; i++) (E.tick(0.1), await new Promise((f) => setTimeout(f)));
        pl.mode = 'none';
        folk.populate(s, 'fri', { from: [0, -12] });
        let n = 0;
        for (let i = 0; i < 400 && (i < 8 || w.actors.length > n); i++) {
          n = w.actors.length;
          for (let k = 0; k < 4; k++) E.step(0.05);
        }
        /* nobody has moved in yet on this branch: two dozen strangers in the middle of the street */
        for (let i = 0; w.actors.length < 24; i++) s.actor('walk' + i, [-11 + ((i * 1.9) % 23), -13.6 + (i % 3) * 1.6], i, anybody(700 + i));
        const with_ = [];
        for (const n of ['square', 'west', 'east']) {
          const p = place(w, lv, n, ...STREET[n], 3.2),
            was = rows.find((o) => o.place === n);
          let d = 0,
            t = 0;
          p.all.forEach((o, i) => ((d = Math.max(d, o.draws - was.all[i].draws)), (t = Math.max(t, o.tris - was.all[i].tris))));
          with_.push({ ...p, people: { draws: d, tris: t } });
        }
        say({ lv: l + ':' + v, crowd: w.actors.length, rows: with_ });
        s.end();
      }
    } catch (e) {
      broken(lv, e);
    }
  }
  process.exit(0);
}
if (arg('work')) await work(...JSON.parse(arg('work')));

// ---- the other one: shares out the work and prints
const t0 = performance.now(),
  root = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || ROOT),
  why = arg('why'),
  only = (why ? why.split('/')[0] : arg('only'))?.split(','),
  has = (f) => existsSync(join(root, 'src', f)),
  file = await bundle(root, `export { E } from '/src/core/engine'; export { LEVELS } from '/src/levels/index'; export * as THREE from 'three';` + (has('play/folk.ts') ? `export { Dir } from '/src/story/director'; export * as folk from '/src/play/folk'; export { ui } from '/src/ui/ui'; export { folk as anybody } from '/src/actors/cast';` : '')), // prettier-ignore
  names = [...(/LEVELS[^{]*\{([^}]*)\}/.exec(readFileSync(join(root, 'src/levels/index.ts'), 'utf8'))?.[1] || '').matchAll(/(\w+)\s*(?::\s*\w+\s*)?(?:,|$)/g)].map((m) => m[1]), // prettier-ignore
  known = versions(root);
const jobs = names.flatMap((l) => {
  let vs = l === 'town' ? ['dusk', 'day', 'night', 'fest'] : [...(known[l] || [''])];
  if (only) {
    const o = only.filter((x) => x.split(':')[0] === l);
    if (o.every((x) => x.includes(':'))) vs = o.map((x) => x.split(':')[1]);
  } else if (l !== 'town' && !flag('all')) vs = vs.slice(0, 2);
  return vs.map((v) => l + (v ? ':' + v : ''));
});
const town = jobs.filter((j) => j.startsWith('town')),
  rest = jobs.filter((j) => !j.startsWith('town')),
  /* Low: one version of each level is enough */
  first = (a) => (only ? a : a.filter((x, i) => a.findIndex((y) => y.split(':')[0] === x.split(':')[0]) === i)),
  parts = why ? [[flag('low') ? 'low' : 'high', jobs]] : [['high', town], ['high', rest], ['low', first(town)], ['low', first(rest)]]; // prettier-ignore
const run = ([q, list]) =>
  new Promise((done) => {
    const out = [];
    if (!list.length) return done({ q, out });
    const p = spawn(process.execPath, ['--max-old-space-size=1500', ME, '--work=' + JSON.stringify([file, q, list, why?.split('/')[1]])], { stdio: ['ignore', 'pipe', 'inherit'] }); // prettier-ignore
    let s = '';
    p.stdout.on('data', (b) => (s += b));
    p.on('close', (code) => {
      for (const l of s.split('\n')) if (l[0] === '@') out.push(JSON.parse(l.slice(1)));
      for (const lv of list) if (!out.some((o) => o.lv === lv || o.why)) out.push({ lv, error: 'the process stopped (' + code + ')' });
      done({ q, out });
    });
  });
const res = await Promise.all(parts.map(run));
rmSync(dirname(file), { recursive: true, force: true });

/* what it was the last time, for this checkout */
const box = join(realpathSync(join(root, 'node_modules')), '.cache', 'count'),
  shelf = join(box, createHash('md5').update(realpathSync(root)).digest('hex').slice(0, 12) + '.json'),
  before = existsSync(shelf) ? JSON.parse(readFileSync(shelf, 'utf8')) : {},
  now = { ...before },
  busy = loadavg()[0] > cpus().length * 1.5;
let bad = 0;
/** a number, how it has changed, and whether it is too much */
const show = (at, what, is, limit, unit, digits = 0) => {
  const key = [...at, what].join(' '),
    was = before[key],
    d = was === undefined ? 0 : is - was,
    /* a line of its own, one for the whole level, one for all its versions */
    k = KNOWN[key] ?? KNOWN[`${at[0]} ${at[1]} ${what}`] ?? KNOWN[`${at[0]} ${at[1].split(':')[0]} ${what}`];
  now[key] = is;
  /* seconds differ from run to run, the rest does not */
  let s = is.toFixed(digits) + unit + (d && !digits ? ` (${d > 0 ? '+' : ''}${d})` : '');
  if (is > limit) {
    if (k !== undefined && is <= k * 1.01) s += ` [over ${limit}, known]`;
    else (bad++, (s += ` [OVER ${limit}${k ? `, and more than the ${k} we knew of` : ''}]`));
  }
  return s;
};
for (const q of ['high', 'low']) {
  const L = LIMIT[q],
    all = res.filter((x) => x.q === q).flatMap((x) => x.out);
  if (!all.length) continue;
  console.log(`\n${q === 'high' ? 'High' : 'Low'}: at most ${L.draws} draws and ${L.tris}k triangles in one picture`);
  for (const o of all) {
    if (o.why) {
      console.log(`what is drawn at ${why}, ${o.at.a} degrees: ${o.at.draws} draws, ${o.at.tris}k triangles`);
      for (const [k, d, t] of o.why.sort((p, q) => q[1] - p[1] || q[2] - p[2]).slice(0, 70)) console.log(`  ${d.toFixed(0).padStart(4)}  ${t.toFixed(1).padStart(7)}k  ${k}`); // prettier-ignore
      continue;
    }
    if (o.error) {
      bad++;
      console.log(`${o.lv}  DOES NOT BUILD: ${o.error}`);
      continue;
    }
    const at = [q, o.lv];
    if (o.crowd) {
      console.log(`${o.lv} with ${o.crowd} people`);
      for (const p of o.rows)
        console.log(
          `    ${p.place.padEnd(20)} ${String(p.a).padStart(3)}°  ${p.draws} draws, ${p.tris}k; the people alone: ` +
            `${show([...at, p.place], 'people draws', p.people.draws, LIMIT.crowd.draws, ' draws')}, ${show([...at, p.place], 'people tris', p.people.tris, LIMIT.crowd.tris, 'k')}`,
        );
      continue;
    }
    console.log(
      `${o.lv.padEnd(14)} built in ${show(at, 'build', o.build, L.build * (busy ? 1.5 : 1), ' s', 2)}, ${show(at, 'mats', o.mats, L.mats, ' materials')}, ` +
        `${o.pieces} pieces, ${o.casts} of them cast; card: ${o.mem.textureMB.toFixed(0)} MB pictures, ${o.prog} shaders`,
    );
    if (o.lamps.length) (bad++, console.log(`    ${o.lamps.length} LIGHTS OF ITS OWN (${o.lamps}): use w.light(...)`));
    if (o.self) (bad++, console.log(`    ${o.self} TIMES A CANVAS IS DRAWN ONTO ITSELF, copy from a small one instead: ${o.how}`));
    for (const p of o.rows)
      console.log(
        `    ${p.place.padEnd(20)} ${String(p.a).padStart(3)}°  ${show([...at, p.place], 'draws', p.draws, L.draws, ' draws')}, ${p.shadow} of them shadow, mostly ${p.mid}; ` +
          `${show([...at, p.place], 'tris', p.tris, L.tris, 'k')}`,
      );
  }
}
if (!only)
  for (const l of lamps(root)) {
    const k = KNOWN['light ' + l];
    if (!k) bad++;
    console.log(
      `\n${l}  ${k ? 'a light of its own, known' : 'A LIGHT OF ITS OWN: every shader is made again when it comes or goes. Use w.light(...) or the pool'}`,
    );
  }
try {
  mkdirSync(box, { recursive: true });
  writeFileSync(shelf, JSON.stringify(now));
} catch {
  /* then nothing is remembered */
}
console.log(`\n${bad ? bad + (bad > 1 ? ' limits are' : ' limit is') + ' broken' : 'all within the limits'}, ${((performance.now() - t0) / 1000).toFixed(0)} s` + (busy ? ' (the computer is busy: times are allowed to be half as much again)' : '')); // prettier-ignore
process.exit(bad ? 1 : 0);

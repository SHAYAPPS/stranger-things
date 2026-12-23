// Does the game ever stand still while somebody is looking? Plays episodes in plain Node with the automated player and draws them on the card that only keeps the
// books (tests/count/page.js). A shader, a large shape or a large picture that is made for the first time while the black is open means a stop on a real machine.
//   npm run build && node tests/smooth.mjs     all eight episodes, about fifteen seconds of work each. No browser, no turn in the queue
//   node tests/smooth.mjs 2 5                  some of them
//   node tests/smooth.mjs 2.0                  one scene: by name, everything that came late (`--names`: for all of them)
//   node tests/smooth.mjs --q=low              at another quality (without it: high)
// What to do about something that comes late: tell the scene. `s.soon('truck')`, `s.soon(() => something)` (docs/handbook/performance.md).
// Exit code 1 when a limit is broken.
import { spawn } from 'child_process';
import { existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
/** what one picture may bring that was not there before: shaders, megabytes of shapes, megabytes of pictures */
const LIMIT = { shaders: 0, shapes: 1.5, pictures: 3 };
const ME = fileURLToPath(import.meta.url),
  HERE = dirname(ME),
  arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);

// ---- one process: one episode
async function work(ep, sc, q, all) {
  const { default: page } = await import('./count/page.js').then(() => ({ default: globalThis.__page })),
    Card = globalThis.HTMLCanvasElement,
    G = page.gpu,
    { game } = await import('./nodraw.mjs'),
    say = console.log;
  page.lean = true;
  let g = null,
    r = null;
  const sum = {};
  /** from the very first moment: always drawing, three steps to a picture, and every picture looked at */
  const watch = (E) => {
    r = E.r;
    const step = E.step.bind(E),
      draw = E.post.render.bind(E.post);
    Object.defineProperty(E, 'draw', { get: () => true, set() {} });
    Object.defineProperty(E, 'ff', { get: () => 3, set() {} });
    const name = (o) => {
      const l = [];
      for (let p = o; p && l.length < 4; p = p.parent) l.push(p.name || E.world?.actors.find((a) => a.root === p)?.id || p.type);
      return `${l.join(' in ')} (${(Array.isArray(o.material) ? o.material[0] : o.material)?.name || o.material?.type || '?'})`;
    };
    let late = null,
      k = 0,
      inside = false;
    const one = r.renderBufferDirect;
    r.renderBufferDirect = (cam, scene, geo, m, o, gr) => {
      const p = r.info.programs.length,
        b = G.bufferMB,
        u = G.uploadMB;
      one.call(r, cam, scene, geo, m, o, gr);
      if (!late) return;
      if (r.info.programs.length > p) late.push(`shader for ${name(o)}`);
      if (G.uploadMB - u > 1) late.push(`${(G.uploadMB - u).toFixed(1)} MB of pictures for ${name(o)}`);
      if (G.bufferMB - b > 0.1) late.push(`${(G.bufferMB - b).toFixed(1)} MB of shapes for ${name(o)}`);
    };
    E.post.render = (...a) => {
      const { ui, dir } = globalThis.__g,
        open = (ui?.fadeV ?? 0) < 1 && !E.opening && !E.cold;
      if (open && k++ % 2) return;
      const d = dir(),
        S = (sum[d?.label || '?'] ??= { pictures: 0, shaders: 0, shapes: 0, MB: 0, worst: [], bad: 0 }),
        p = r.info.programs.length,
        b = G.bufferMB,
        u = G.uploadMB;
      late = open ? [] : null;
      draw(...a);
      if (!open) return;
      S.pictures++;
      const now = { shaders: r.info.programs.length - p, shapes: Math.max(0, G.bufferMB - b), pictures: G.uploadMB - u };
      S.shaders += now.shaders;
      S.shapes += now.shapes;
      S.MB += now.pictures;
      const bad = Object.keys(LIMIT).some((i) => now[i] > LIMIT[i]);
      if (bad) S.bad++;
      if (bad || (all && late.length))
        S.worst.push(
          `at ${d?.t.toFixed(1)} s: ${now.shaders} shaders, ${now.shapes.toFixed(1)} MB of shapes, ${now.pictures.toFixed(1)} MB of pictures. ` + late.slice(0, all ? 40 : 4).join('; '), // prettier-ignore
        );
      late = null;
    };
    E.step = (dt) => {
      if (inside) return step(dt);
      inside = true;
      try {
        E.tick(dt);
      } finally {
        inside = false;
      }
    };
  };
  let made;
  Object.defineProperty(globalThis, '__g', {
    configurable: true,
    get: () => made,
    set: (v) => {
      made = v;
      watch(v.E);
    },
  });
  g = await game(`bot=1&only=1&ep=${ep}${sc ? '&sc=' + sc : ''}&q=${q}`, {
    window: {
      /* the page of nodraw.mjs, with our card in it */
      get __card() {
        const El = globalThis.HTMLCanvasElement,
          was = El.prototype.getContext;
        /* or three.js takes every canvas for a film */
        globalThis.HTMLVideoElement = class {};
        El.prototype.getContext = function (k) {
          return k === '2d' ? was.call(this, k) : (this.gl ??= new Card().getContext('webgl2'));
        };
        return 1;
      },
    },
  });
  let n = 0,
    bad = 0;
  await g.run(
    1500,
    () => {
      for (; n < g.log.length; n++) {
        const l = g.log[n];
        if (!l.n) continue;
        const S = sum[`${l.e}.${l.i} ${l.n}`];
        if (!l.ok || !S || S.bad) bad++;
        say(`${l.e}.${l.i} ${l.n}: ${l.ok ? '' : `DOES NOT PLAY: ${l.err}. `}${S ? `${S.pictures} pictures; first seen while looking: ${S.shaders} shaders, ${S.shapes.toFixed(1)} MB of shapes, ${S.MB.toFixed(1)} MB of pictures${S.bad ? `  [${S.bad} STOPS]` : ''}` : ''}`); // prettier-ignore
        for (const t of S?.worst || []) say('    ' + t);
      }
      return g.log.some((l) => l.done) || (!!sc && n > 0);
    },
    1 / 30,
  );
  if (!n) (bad++, say(`episode ${ep}: nothing was played`));
  say(`    on the card at the end: ${r.info.programs.length} shaders, ${G.textures} pictures (${G.textureMB.toFixed(0)} MB), ${r.info.memory.geometries} shapes (${G.bufferMB.toFixed(0)} MB)`); // prettier-ignore
  for (const e of [...new Set(g.errors)].slice(0, 4)) (bad++, say('    ERROR ' + e.slice(0, 500)));
  process.exit(bad ? 1 : 0);
}
if (arg('work')) await work(...JSON.parse(arg('work')));

if (!existsSync(join(HERE, 'nodraw.mjs'))) {
  console.log('tests/nodraw.mjs is missing (it comes with the branch wt/gameplay)');
  process.exit(2);
}
const jobs = process.argv.slice(2).filter((a) => /^\d/.test(a)),
  names = !!process.argv.includes('--names');
if (!jobs.length) for (let i = 1; i <= 8; i++) jobs.push(String(i));
const run = (j) =>
  new Promise((done) => {
    const [ep, sc] = j.split('.'),
      p = spawn(process.execPath, ['--max-old-space-size=2000', ME, '--work=' + JSON.stringify([+ep, sc, arg('q') || 'high', !!sc || names])], { stdio: ['ignore', 'pipe', 'inherit'] }); // prettier-ignore
    let s = '';
    p.stdout.on('data', (b) => (s += b));
    p.on('close', (code) => {
      console.log(s.trimEnd());
      done(code);
    });
  });
let bad = 0;
/* two at a time */
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) if (await run(j)) bad++; })); // prettier-ignore
console.log(bad ? '\nsomething stands still while somebody is looking' : '\nnothing stands still while somebody is looking');
process.exit(bad ? 1 : 0);

// The sound of the game without a browser. It offers what tests/lib.mjs offers, but the "page" is this process and webaudio.mjs is the sound card:
// no window, and no waiting for a turn on a machine that many share. For tests that only listen; whoever needs a picture needs a browser.
//   node tests/nobrowser.mjs sound.mjs moments      runs another test this way. tests/music.mjs does so by itself
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { registerHooks } from 'module';
import { tmpdir } from 'os';
import { join } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { build } from 'vite';
import { install } from './webaudio.mjs';
const g = globalThis,
  me = fileURLToPath(import.meta.url),
  root = join(me, '../..');
// ---- as much of a window as the sound system looks at
const nothing = () => {},
  el = () => ({ getContext: () => null, setAttribute: nothing, append: nothing, style: {} });
Object.assign(g, {
  window: g,
  location: { search: '?bot=1&q=low&try=silence', href: 'http://nowhere/' },
  document: { addEventListener: nothing, createElement: el, createElementNS: el, documentElement: el(), body: el(), hidden: false },
  addEventListener: nothing,
  localStorage: { getItem: () => null, setItem: nothing },
  matchMedia: () => ({ matches: false, addEventListener: nothing }),
});
install(g);
// ---- the game, without the game around it
const dir = mkdtempSync(join(tmpdir(), 'nobrowser-')),
  src = (f) => JSON.stringify(join(root, f));
writeFileSync(
  join(dir, 'entry.ts'),
  `export { E, settings } from ${src('src/core/engine.ts')};
export { A } from ${src('src/core/audio.ts')};
export * as THREE from ${JSON.stringify(import.meta.resolve('three'))};`,
);
await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    outDir: join(dir, 'out'),
    minify: false,
    target: 'esnext',
    lib: { entry: join(dir, 'entry.ts'), formats: ['es'], fileName: () => 'game.mjs' },
  },
});
g.__g = { ...(await import(pathToFileURL(join(dir, 'out/game.mjs')).href)) };
rmSync(dir, { recursive: true, force: true });
// ---- what lib.mjs offers
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const base = async () => 'http://nowhere/';
export const open = async () => ({
  errs: [],
  evaluate: async (f, x) => (typeof f === 'string' ? (0, eval)(f) : f(x)),
  waitForFunction: async () => {},
  setViewportSize: async () => {},
  close: async () => {},
  on: nothing,
});
/** one after the other: there is only one of us */
export async function each(items, _n, f) {
  for (const [i, x] of [...items].entries()) await f(x, i);
}
export async function finish(code = 0) {
  process.exitCode = code;
}
// ---- another test, with this in the place of lib.mjs
if (process.argv[1] === me) {
  const t = process.argv.splice(2, 1)[0];
  if (!t) throw new Error('Which test? node tests/nobrowser.mjs sound.mjs moments');
  registerHooks({ resolve: (s, c, next) => next(s === './lib.mjs' ? './nobrowser.mjs' : s, c) });
  process.argv[1] = join(root, 'tests', t);
  /* not awaited: the test itself waits for this file */
  import(pathToFileURL(process.argv[1]).href).catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
}

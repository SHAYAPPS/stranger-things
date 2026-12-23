// Turns the game's sources into one module that plain Node can run, with page.js in front of it. Works on any checkout:
//   const { E, LEVELS, THREE } = await load('/path/of/checkout');
import { createRequire } from 'module';
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, resolve } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..', '..');
/** the lines that every program of ours wants from the game */
export const ENTRY = `
export { E, settings } from '/src/core/engine';
export { LEVELS } from '/src/levels/index';
export * as THREE from 'three';`;
const req = (root) => createRequire(join(realpathSync(join(root, 'node_modules')), 'vite', 'package.json'));
/** writes the bundle and gives back its path. `entry`: a module's text; paths that begin with / are looked up in the checkout */
export async function bundle(root, entry = ENTRY, out = join(mkdtempSync(join(tmpdir(), 'marrow-')), 'game.mjs')) {
  root = resolve(root);
  const r = req(root),
    { rolldown } = await import(pathToFileURL(r.resolve('rolldown')).href),
    { viteImportGlobPlugin } = await import(pathToFileURL(r.resolve('rolldown/experimental')).href),
    text = `import ${JSON.stringify(join(here, 'page.js'))};\n${entry.replace(/(from|import) '\//g, (_, k) => `${k} '${root}/`)}`;
  const b = await rolldown({
    input: join(root, 'src', '__entry.ts'),
    platform: 'node',
    logLevel: 'silent',
    transform: { target: 'es2022', define: { 'import.meta.env': '({})' } },
    plugins: [
      {
        name: 'no-pictures',
        resolveId: (id) => (id.endsWith('__entry.ts') ? id : /\.(css|woff2?|ttf|svg|png|jpg)(\?.*)?$/.test(id) ? '\0nothing.js' : null),
        load: (id) => (id === '\0nothing.js' ? 'export default ""' : id.endsWith('__entry.ts') ? { code: text, moduleType: 'ts' } : null),
      },
      viteImportGlobPlugin({ root }),
    ],
  });
  await b.write({ file: out, format: 'esm', sourcemap: 'inline', codeSplitting: false });
  await b.close();
  return out;
}
/** the same, loaded. `query`: what stands behind the ? in the address */
export async function load(root = ROOT, o = {}) {
  globalThis.__query = o.query ? '?' + o.query : '';
  const f = await bundle(root, o.entry);
  try {
    return await import(pathToFileURL(f).href);
  } finally {
    rmSync(dirname(f), { recursive: true, force: true });
  }
}
export const has = (root, f) => existsSync(join(root, f));
export const write = writeFileSync;

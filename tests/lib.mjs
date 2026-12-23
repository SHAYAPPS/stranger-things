// Shared by every test: serves the built game, opens pages, joins pictures, and takes turns, so that
// several test runs at once (even from different checkouts that share node_modules) never overload the machine.
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import { createServer } from 'http';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'fs';
import { cpus } from 'os';
import { fileURLToPath } from 'url';
import { basename, dirname, join } from 'path';
const require = createRequire(import.meta.url),
  root = join(dirname(fileURLToPath(import.meta.url)), '..');
let pw;
for (const at of ['playwright', '/opt/node22/lib/node_modules/playwright', '/usr/local/lib/node_modules/playwright']) {
  try {
    pw = require(at);
    break;
  } catch {
    /* try the next place */
  }
}
if (!pw) throw new Error('These tests need Playwright with Chromium');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- taking turns: one page = one slot, SLOTS of them for the whole machine
// Whoever keeps a turn for more than LONG minutes moves aside (at most three at once), so that the others still have all of them.
const SLOTS = +(process.env.SLOTS || Math.max(2, Math.min(5, cpus().length))),
  LONG = +(process.env.LONG || 20) * 60000,
  held = new Set();
const slotDir = () => {
  const m = join(root, 'node_modules'),
    d = process.env.SLOTDIR || join(existsSync(m) ? realpathSync(m) : root, '.cache', 'porchlight-slots');
  mkdirSync(d, { recursive: true });
  return d;
};
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};
/* notice.txt beside the turns: a word to everybody who is testing on this computer at the moment, said once by every test */
let read = false;
const notice = (dir) => {
  if (read) return;
  read = true;
  try {
    console.log(readFileSync(join(dir, 'notice.txt'), 'utf8').trim());
  } catch {
    /* there is none */
  }
};
async function take() {
  const dir = slotDir();
  notice(dir);
  for (let told = 0, t0 = Date.now(); ;) {
    let aside = 0;
    for (const n of readdirSync(dir))
      if (n.startsWith('long.')) {
        if (alive(+n.split('.')[1])) aside++;
        else drop(join(dir, n));
      }
    for (let i = 0; i < SLOTS; i++) {
      const f = join(dir, String(i));
      try {
        writeFileSync(f, String(process.pid), { flag: 'wx' });
        held.add(f);
        return f;
      } catch {
        try {
          const pid = +readFileSync(f, 'utf8');
          if (pid && !alive(pid)) {
            const g = `${f}.old.${process.pid}`;
            renameSync(f, g);
            unlinkSync(g);
          } else if (pid && aside < 3 && Date.now() - statSync(f).mtimeMs > LONG) {
            renameSync(f, join(dir, `long.${pid}.${i}`));
            aside++;
          }
        } catch {
          /* somebody else got there first */
        }
      }
    }
    if (!told && Date.now() - t0 > 20000) {
      told = 1;
      console.log('(waiting for a free slot: other tests are running)');
    }
    await sleep(250 + Math.random() * 400);
  }
}
const drop = (f) => {
  try {
    unlinkSync(f);
  } catch {
    /* already gone */
  }
};
function give(f) {
  if (!held.delete(f)) return;
  try {
    if (+readFileSync(f, 'utf8') === process.pid) drop(f);
  } catch {
    /* it was moved aside */
  }
  drop(join(dirname(f), `long.${process.pid}.${basename(f)}`));
}
const giveAll = () => [...held].forEach(give);
process.on('exit', giveAll);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));

// ---- the game under test: BASE if set, otherwise dist/index.html of this checkout
let srv, url;
export async function base() {
  if (process.env.BASE) return process.env.BASE;
  if (url) return url;
  const f = join(root, 'dist', 'index.html');
  if (!existsSync(f)) {
    console.error('Run "npx vite build" first, or set BASE to a running server');
    process.exit(1);
  }
  const html = readFileSync(f);
  srv = createServer((_, r) => {
    r.setHeader('content-type', 'text/html');
    r.end(html);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return (url = `http://127.0.0.1:${srv.address().port}/`);
}
let br;
const browser = () =>
  (br ??= pw.chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  }));
/** open a page once there is room for it. `p.errs` collects everything that went wrong; `p.close()` lets the next one in */
export async function open(query = '', o = {}) {
  const slot = await take();
  try {
    const b = await browser(),
      ctx = await b.newContext({ viewport: { width: 640, height: 360 }, ...(o.view || {}) }),
      p = await ctx.newPage();
    p.errs = [];
    p.on('pageerror', (e) => p.errs.push('page error: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 4).join(' ')));
    p.on('console', (m) => {
      const t = m.text();
      if (m.type() === 'error') p.errs.push(t.slice(0, 700));
      else if (o.log && (t.startsWith('LAB') || (m.type() === 'warning' && !t.includes('ReadPixels')))) console.log(o.log, t.slice(0, 900));
    });
    if (o.init) await p.addInitScript(o.init, o.arg);
    p.on('close', () => give(slot));
    p.close = () =>
      ctx
        .close()
        .catch(() => 0)
        .then(() => give(slot));
    await p.goto((await base()) + (query ? '?' + query : ''));
    return p;
  } catch (e) {
    give(slot);
    throw e;
  }
}
/** do f to every item, n at a time */
export const each = (items, n, f) => {
  const q = [...items.entries()];
  return Promise.all(
    Array.from({ length: Math.min(n, q.length) }, async () => {
      for (let j; (j = q.shift());) await f(j[1], j[0]);
    }),
  );
};
export async function finish(code = 0) {
  if (br) await (await br).close().catch(() => 0);
  srv?.close();
  giveAll();
  process.exit(code);
}
/** let the lights finish fading in, draw a couple of good frames, then hold still for the picture */
export const settle = (p) =>
  p.evaluate(
    () =>
      new Promise((res) => {
        const E = window.__g.E;
        E.ff = 0;
        for (let k = 0; k < 24 && E.world; k++) E.pool.update(E.world, E.cam.position, E.shot && E.cine ? E.aim : E.player.focus(), 0.05, E.t);
        E.draw = true;
        const n = E.frame + 2,
          w = () => (E.frame >= n ? ((E.draw = false), res()) : setTimeout(w, 5));
        w();
      }),
  );
/** contact sheets: joins pictures of one size into out.jpg, out1.jpg... and says where they are */
export function sheets(files, out, cols = 3, rows = 4) {
  const per = cols * rows,
    made = [];
  for (let k = 0; k * per < files.length; k++) {
    const f = `${out}${k || ''}.jpg`;
    execFileSync('python3', [
      '-c',
      `import sys
from PIL import Image
c=int(sys.argv[1]);o=sys.argv[2];F=sys.argv[3:]
I=[Image.open(f).convert('RGB') for f in F]
w,h=I[0].size
S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
[S.paste(im.resize((w,h)) if im.size!=(w,h) else im,((i%c)*w,(i//c)*h)) for i,im in enumerate(I)]
S.save(o,quality=88)`,
      String(Math.min(cols, files.length)),
      f,
      ...files.slice(k * per, (k + 1) * per),
    ]);
    made.push(f);
  }
  return made;
}

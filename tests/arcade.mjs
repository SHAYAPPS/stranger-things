// Plays the machines of the Quarter Moon many times over, without a browser, with the pretend player that every game has built in, and says how long the games last.
// node tests/arcade.mjs [mothrun,sawmill] [games] [skills]      for example: node tests/arcade.mjs loonlake 40 0,0.5,1
// It fails if a game does not end, if it is usually over in less than one minute or goes on for more than five, if a beginner waits too long for a first success,
// or if a sound has not been written.
import { execFileSync } from 'child_process';
import { mkdtempSync, readdirSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'),
  src = join(root, 'src/play/arcade'),
  dir = mkdtempSync(join(tmpdir(), 'arcade-')),
  [ids = '', N = '20', skills = '0,0.5,1'] = process.argv.slice(2);
const load = (f) => {
  const out = join(dir, f.replace(/\W/g, '_') + '.mjs');
  execFileSync(join(root, 'node_modules/.bin/rolldown'), [join(src, f + '.ts'), '--file', out, '--format', 'esm', '--log-level', 'silent'], {
    stdio: 'pipe',
  });
  return import(out);
};
const mid = (l, p = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(p * l.length))],
  pad = (v, n) => String(v).padStart(n);
let bad = 0;
const no = (t) => (bad++, console.log('  WRONG: ' + t));
try {
  const { known } = await load('noises'),
    all = readdirSync(join(src, 'games')).map((f) => f.replace('.ts', '')),
    list = all.filter((f) => !ids || ids.split(',').includes(f));
  /* a name that nobody knows is a mistake, not a pass */
  for (const id of ids.split(',').filter((i) => i && !list.includes(i))) no('there is no machine ' + id + '. There are ' + all.join(', '));
  for (const id of list) {
    const cart = Object.values(await load('games/' + id)).find((c) => c?.id === id);
    if (!cart) no(id + ' has no cart of that name');
    if (cart) console.log(cart.name + (cart.dead || cart.shut ? ': out of order, there is nothing to play' : ''));
    if (!cart || cart.dead || cart.shut) continue;
    const quiet = new Set();
    for (const k of skills.split(',').map(Number)) {
      const T = [],
        S = [],
        first = [],
        lost = [];
      let saw = 0,
        stuck = 0;
      for (let g = 0; g < +N; g++) {
        const m = cart.make(1000 + g * 17 + Math.round(k * 100));
        let a = 0,
          b = 0,
          lives = m.lives;
        m.fx = (n) => known(id, n) || quiet.add(n);
        while (!m.over && m.t < 60 * 60 * 14) {
          m.tick(m.think(k));
          if (!a && m.score) a = m.t;
          if (!b && m.lives < lives) b = m.t;
          lives = Math.max(lives, m.lives);
        }
        if (!m.over) stuck++;
        T.push(m.t / 60);
        S.push(m.score);
        first.push((a || m.t) / 60);
        lost.push((b || m.t) / 60);
        if (m.saw) saw++;
      }
      console.log(
        `  skill ${k}: ${pad(mid(T).toFixed(0), 4)} s (${mid(T, 0.1).toFixed(0)} to ${mid(T, 0.9).toFixed(0)}), ${pad(mid(S), 6)} points, first points after ${mid(first).toFixed(1)} s, first life lost after ${mid(lost).toFixed(0)} s, last page ${saw} of ${N}`,
      );
      if (stuck) no(stuck + ' games never ended');
      if (k === 0 && mid(first) > 10) no('a beginner waits too long for the first points');
      if (mid(T) < 60) no('that was no quarter, that was a glance');
      if (mid(T) > 300) no('nobody else gets a turn');
    }
    if (quiet.size) no('no such sound: ' + [...quiet].join(', '));
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);

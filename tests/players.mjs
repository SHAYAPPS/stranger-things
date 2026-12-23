// Players who are not perfect, and one table that says what a scene is like. No browser and no turn in the queue: the game's logic runs in Node (nodraw.mjs).
//   npx vite build && node tests/players.mjs                 everybody, all eight episodes (a quarter of an hour on a quiet machine)
//   node tests/players.mjs 1,2 person,still                  these episodes, these players
//   SC=three-plates ONE=1 node tests/players.mjs 1 person    one scene only
// person    needs a moment, looks around, jogs, reads: how long a scene takes, how much of it belongs to the hands, how long nobody lets you do anything
// still     does nothing until somebody helps: a word after 45 seconds, a moth after 75, and a panel offers to solve itself after 90
// straight  holds forward and Run and never steers: how far that gets you. No ride, race or chase may be won like that
// curious   does every optional thing once: how much there is to touch, and whether it all works
// clumsy    lets go too early, presses too soon, walks past, hits the wrong keys, is caught once in every dangerous place, and still has to arrive
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
const ME = fileURLToPath(import.meta.url),
  WHO = ['person', 'still', 'straight', 'curious', 'clumsy'];
/** the numbers from the rules for writers: seconds until the first key (episodes 1 and 2, later ones), longest time without one, share that belongs to the hands */
export const FIRST = (ep) => (ep < 3 ? 15 : 25),
  GAP = 30,
  SHARE = 0.5;
/** what everybody can do when a scene begins */
const FRESH = { canRun: true, canCrouch: true, canLight: false, slow: 1, maxV: 99, autoV: 0, guide: false, stroll: false, easy: false };
/** hangs itself into a running game and counts, scene by scene. `m[label]`: seconds in all, in cuts, papers, panels, on the player's own feet; first key; longest time without one */
export function measure({ g, E }) {
  const M = {};
  let x = null,
    z = null;
  E.hooks.push((dt) => {
    const d = g.dir();
    if (!d || d.dead || !d.label || E.paused) return;
    const P = E.player;
    let m = M[d.label];
    if (!m) {
      const now = {
        canRun: P.canRun,
        canCrouch: P.canCrouch,
        canLight: P.canLight,
        slow: P.slow,
        maxV: P.maxV,
        autoV: P.autoV,
        guide: !!P.guide,
        stroll: d.stroll,
        easy: d.help.easy,
      };
      m = M[d.label] = { id: d.id, total: 0, cut: 0, doc: 0, mini: 0, free: 0, none: 0, first: null, gap: 0, run: 0, walked: 0, sides: 0, odd: Object.keys(FRESH).filter((k) => now[k] !== FRESH[k]).map((k) => `${k} ${now[k]}`), hooks: d.hooks.length }; // prettier-ignore
      x = null;
    }
    const doc = g.ui.docOpen,
      mini = d.modal > 0 && !doc,
      free = !E.cine && !doc && !mini && P.mode !== 'none' && (!P.frozen || P.lookOnly);
    m.total += dt;
    if (E.cine) m.cut += dt;
    else if (doc) m.doc += dt;
    else if (mini) m.mini += dt;
    else if (free) m.free += dt;
    else m.none += dt;
    if (free || mini) {
      m.first ??= m.total;
      m.run = 0;
    } else m.gap = Math.max(m.gap, (m.run += dt));
    if (free && x !== null) m.walked += Math.min(1, Math.hypot(P.pos.x - x, P.pos.z - z));
    x = free ? P.pos.x : null;
    z = P.pos.z;
    if (free) m.sides = Math.max(m.sides, E.world.inter.filter((n) => n.on && !d.prompts.must(n)).length);
  });
  return M;
}
/** one episode by one player, in a process of its own. Everything that was seen, as data */
export const play = (o) =>
  new Promise((res) => {
    const p = spawn(process.execPath, [ME, '--one', JSON.stringify(o)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    p.stdout.on('data', (b) => (out += b));
    p.on('close', () => {
      const l = out.split('\n').find((x) => x.startsWith('RESULT '));
      res(
        l
          ? JSON.parse(l.slice(7))
          : { ...o, dead: true, errors: ['it stopped: ' + out.slice(-600)], log: [], m: {}, bot: {}, lines: [], lost: [], notes: [] },
      );
    });
  });
async function one({ ep, as, sc = 0, only = false, lim = 5400, real = 900 }) {
  const { game } = await import('./nodraw.mjs'),
    t0 = process.hrtime.bigint(),
    G = await game(`bot=1&watch=1&only=1&q=low&ep=${ep}&sc=${sc}&as=${as}`, { window: { __lines: [], __lost: [], __cams: [] } });
  /* being caught for real is what tests/danger.mjs is about */
  G.g.settings.story = true;
  const m = measure(G),
    took = () => Number(process.hrtime.bigint() - t0) / 1e9,
    b = globalThis.__bot,
    ok = await G.run(lim, () => G.log.some((l) => l.done) || (only && G.log.length > 0) || took() > real, 1 / 30);
  const done = G.log.some((l) => l.done) || (only && G.log.length > 0);
  process.stdout.write(
    'RESULT ' +
      JSON.stringify({
        ep,
        as,
        ok,
        done,
        real: +took().toFixed(0),
        stopped: done ? '' : `${b.what} | ${G.E.player.mode} at ${G.E.player.pos.toArray().map((v) => v.toFixed(1))}`,
        errors: [...new Set(G.errors)].slice(0, 6),
        log: G.log.filter((l) => l.n),
        m,
        bot: b,
        lines: globalThis.__lines,
        lost: globalThis.__lost,
        shots: globalThis.__cams,
      }) +
      '\n',
    () => process.exit(0),
  );
}
const pad = (s, n) => String(s).padEnd(n).slice(0, n),
  num = (v, n = 4) => (v === null ? '-' : v.toFixed(0)).padStart(n);
/** what one run says, and what is wrong with it */
export const TABLE = {
  person(r, bad, wish) {
    console.log(`\nepisode ${r.ep}, somebody who takes their time\n   ${pad('', 34)} all  hands  first key  longest without  optional things`);
    let all = 0,
      hands = 0;
    for (const [k, m] of Object.entries(r.m)) {
      const h = m.free + m.mini,
        first = m.first ?? m.total,
        w = [first > FIRST(r.ep), m.gap > GAP, h / m.total < SHARE];
      all += m.total;
      hands += h;
      console.log(
        `   ${pad(k, 34)}${num(m.total)} s ${num((100 * h) / m.total)}%${w[2] ? '*' : ' '} ${num(first)} s${w[0] ? '*' : ' '} ${num(m.gap, 9)} s${w[1] ? '*' : ' '} ${num(m.sides, 9)}`,
      );
      if (m.odd.length) bad.push(`${k} begins with ${m.odd.join(', ')}: somebody has not put that back`);
      if (w[0] || w[1]) wish.push(`${k}: first key after ${first.toFixed(0)} s, longest time without one ${m.gap.toFixed(0)} s`);
    }
    console.log(`   ${pad('together', 34)}${num(all)} s ${num((100 * hands) / Math.max(1, all))}%    (* over the limits in the rules for writers)`);
  },
  still(r, bad) {
    const l = r.bot.helped || [],
      goals = l.filter((h) => h.goal !== 'a panel');
    console.log(
      `\nepisode ${r.ep}, somebody who does nothing\n   ${goals.length} goals, ${l.length - goals.length} panels; helped after ${[...new Set(l.map((h) => h.sec))].sort((a, b) => a - b).join(', ') || '-'} s`,
    );
    for (const h of l)
      if (h.how === 'nobody' || h.sec > (h.goal === 'a panel' ? 100 : 80))
        bad.push(`${h.at}: "${h.goal}": ${h.how === 'nobody' ? 'nobody ever helps' : `help only after ${h.sec} s`}`);
  },
  straight(r, bad) {
    const l = r.bot.straight || [],
      f = l.reduce((n, g) => n + g.far, 0);
    console.log(
      `\nepisode ${r.ep}, forward and nothing else\n   ${l.filter((g) => !g.left).length} of ${l.length} goals reached, ${((100 * l.reduce((n, g) => n + Math.max(0, g.far - g.left), 0)) / Math.max(1, f)).toFixed(0)}% of ${f.toFixed(0)} m; furthest: ${l
        .filter((g) => !g.left)
        .sort((a, b) => b.far - a.far)
        .slice(0, 3)
        .map((g) => `${g.far} m "${g.goal}"`)
        .join(', ')}`,
    );
    for (const g of l)
      if (!g.left && g.far > 40 && (g.ride || g.danger))
        bad.push(`${g.at}: "${g.goal}": ${g.far} m ${g.ride ? 'by wheel' : 'with something after you'}, done by holding forward`);
  },
  curious(r, bad) {
    const by = {};
    for (const x of r.bot.did || []) {
      const [, a, b] = /^(\S+ .*?): (.*)$/.exec(x) || ['', '', x];
      (by[a] ??= new Set()).add(b);
    }
    console.log(`\nepisode ${r.ep}, somebody who tries everything`);
    for (const k of Object.keys(r.m)) console.log(`   ${pad(k, 34)} ${by[k]?.size || 0}${by[k] ? ': ' + [...by[k]].join(', ').slice(0, 150) : ''}`);
    for (const n of r.bot.notes || []) if (/could not do/.test(n)) bad.push(n);
  },
  clumsy(r) {
    console.log(
      `\nepisode ${r.ep}, two left hands\n   caught in ${new Set(r.bot.failed || []).size} places; ${r.log.filter((l) => l.ok).length} scenes finished`,
    );
  },
};
async function main() {
  const eps = (process.argv[2] || '1,2,3,4,5,6,7,8').split(',').map(Number),
    who = (process.argv[3] || WHO.join()).split(','),
    jobs = eps.flatMap((ep) => who.map((as) => ({ ep, as, sc: process.env.SC, only: !!process.env.ONE, real: +(process.env.REAL || 900) }))),
    bad = [],
    wish = [],
    got = [];
  await Promise.all(
    Array.from({ length: +(process.env.PAR || 2) }, async () => {
      for (let j; (j = jobs.shift());) {
        const r = await play(j);
        got.push(r);
        TABLE[r.as]?.(r, bad, wish);
        const at = `episode ${r.ep}, ${r.as}`;
        if (!r.done) bad.push(`${at}: never finished: ${r.stopped || 'no answer'}`);
        for (const l of r.log) if (!l.ok) bad.push(`${at}: scene ${l.e}.${l.i} ${l.n} broke: ${l.err}`);
        for (const e of r.errors) bad.push(`${at}: ${e}`);
        for (const n of r.bot.notes || []) if (/moved past/.test(n)) bad.push(`${at}: ${n}`);
      }
    }),
  );
  if (process.env.JSON) (await import('fs')).writeFileSync(process.env.JSON, JSON.stringify(got));
  if (wish.length) console.log('\nTOO LONG WITHOUT A HAND IN IT\n' + wish.map((x) => '   ' + x).join('\n'));
  console.log(bad.length ? '\nNOT GOOD YET\n' + bad.map((x) => '   ' + x).join('\n') : '\nEverybody gets through.');
  process.exit(bad.length ? 1 : 0);
}
if (process.argv[1] === ME) {
  if (process.argv[2] === '--one') await one(JSON.parse(process.argv[3]));
  else await main();
}

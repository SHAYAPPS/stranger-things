// Plays the season with the built-in automated player; every scene must finish without an error.
// node tests/playthrough.mjs [episodes] [seconds]     e.g. node tests/playthrough.mjs 2,3
// Episode 2 is played with the sound on (its page is clicked once, as a person would); SOUND=1 does that for all of them, SOUND=0 for none.
// SC=three-plates starts at that scene (its id, or its number counted from 0). CAMS=1 also lists shots where somebody stood in the way of the camera. PAR=how many episodes at once.
import { each, finish, open, sleep } from './lib.mjs';
const eps = (process.argv[2] || '1,2,3,4,5,6,7,8').split(',').map(Number),
  limit = +(process.argv[3] || 300) * 1000;
let bad = 0;
await each(eps, +(process.env.PAR || 3), async (ep) => {
  const p = await open(`bot=1&q=low&only=1&ep=${ep}&sc=${process.env.SC || 0}`, {
      view: { viewport: { width: 320, height: 180 } },
      init: process.env.CAMS ? () => (window.__cams = []) : undefined,
    }),
    t0 = Date.now();
  if (process.env.SOUND ? +process.env.SOUND : ep === 2) await p.mouse.click(5, 5);
  let log = [],
    done = false,
    what = '',
    same = 0;
  while (!done && Date.now() - t0 < limit) {
    await sleep(1000);
    const s = await p.evaluate(() => ({ log: window.__log || [], bot: window.__bot || {} })).catch(() => null);
    if (!s) continue;
    log = s.log;
    done = log.some((l) => l.done);
    const w = (s.bot.what || '') + Math.round(s.bot.dist || 0) + log.length;
    same = w === what ? same + 1 : 0;
    what = w;
    if (same > +(process.env.STALL || 45)) break;
  }
  const bot = await p
    .evaluate(() => {
      const g = window.__g,
        P = g?.E.player;
      return { ...window.__bot, pos: P?.pos?.toArray?.().map((v) => +v.toFixed(2)), mode: P?.mode, cams: window.__cams || [] };
    })
    .catch(() => ({}));
  const sc = log.filter((l) => l.n),
    ok = done && !sc.some((l) => !l.ok) && !p.errs.length;
  if (!ok) bad++;
  const out = [
    `${ok ? 'PASS' : 'FAIL'} episode ${ep}: ${sc.filter((l) => l.ok).length} scenes in ${((Date.now() - t0) / 1000).toFixed(0)} s` +
      (done ? '' : `  STOPPED AT ${bot.what} pos ${bot.pos} ${bot.mode} dist ${(bot.dist || 0).toFixed?.(1)}`),
  ];
  for (const l of sc) out.push(`   ${l.ok ? 'ok  ' : 'FAIL'} ${l.e}.${l.i} ${l.n}${l.ok ? `  (${l.t} s of play)` : '\n' + l.err}`);
  for (const n of bot.notes || []) out.push('   note: ' + n);
  for (const c of bot.cams || []) out.push('   shot: ' + c);
  for (const e of [...new Set(p.errs)].slice(0, 6)) out.push('   error: ' + e);
  console.log(out.join('\n'));
  await p.close();
});
console.log(bad ? `${bad} episode(s) need work` : 'Every episode plays through.');
await finish(bad ? 1 : 0);

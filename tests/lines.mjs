// Can every line be read to its end? Plays the season at reading pace and looks at every spoken line. No browser, no turn in the queue (nodraw.mjs).
//   npx vite build && node tests/lines.mjs            all eight episodes, by somebody quick and by somebody who takes their time
//   node tests/lines.mjs 3 bot                        one episode, only the quick one
// Fails when a line is on the screen for less than 80 percent of the time it takes to read it, or when somebody finishes a sentence from before a cut.
// Lists what the quick player never hears: a cut ends every chat, so either the way is longer, or the talk is shorter, or the scene says `await s.talkDone()`.
import { play } from './players.mjs';
const eps = (process.argv[2] || '1,2,3,4,5,6,7,8').split(',').map(Number),
  who = (process.argv[3] || 'bot,person').split(','),
  jobs = eps.flatMap((ep) => who.map((as) => ({ ep, as, sc: process.env.SC, only: !!process.env.ONE, real: 900 }))),
  bad = [],
  lost = [],
  about = [];
let n = 0;
await Promise.all(
  Array.from({ length: +(process.env.PAR || 2) }, async () => {
    for (let j; (j = jobs.shift());) {
      const r = await play(j),
        by = r.as === 'person' ? ' (taking their time)' : '';
      n += r.lines.length;
      about.push(...(r.shots || []).filter((x) => x.includes('it should be')));
      if (!r.done) bad.push(`episode ${r.ep}${by} never finished: ${r.stopped || r.errors[0]}`);
      r.lines.forEach((l, k) => {
        /* the last thing said in a scene may go on into the dark */
        const end = r.lines[k + 1]?.at !== l.at;
        if (l.late) bad.push(`${l.at}, ${l.t} s${by}: ${l.id} says "${l.text}" from before the cut`);
        else if (l.shown < l.need * 0.8 && !end)
          bad.push(
            `${l.at}, ${l.t} s${by}: "${l.text}" (${l.id}) up for ${l.shown.toFixed(1)} of ${l.need.toFixed(1)} s, then ${r.lines[k + 1].id}: "${r.lines[k + 1].text}"`,
          );
      });
      for (const l of r.lost) lost.push(`${l.at}, ${l.t} s${by}: ${l.n} line${l.n > 1 ? 's' : ''}, from ${l.id}: "${l.text}"`);
      console.log(`episode ${r.ep}${by}: ${r.lines.length} lines`);
    }
  }),
);
const list = (t, l) => l.length && console.log(`\n${t}\n` + [...new Set(l)].map((x) => '   ' + x).join('\n'));
list('NEVER HEARD, because a cut came first', lost);
list('NOT IN THE PICTURE when it is talked about', about);
list('CUT OFF', bad);
console.log(bad.length ? `\n${bad.length} of ${n} lines need work.` : `\nAll ${n} lines can be read to the end.`);
process.exit(bad.length ? 1 : 0);

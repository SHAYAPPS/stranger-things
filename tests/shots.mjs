// Stills of a level or a character. node tests/shots.mjs outdir name1 "query1" name2 "query2" ...
// Levels:     "lab=town:dusk&at=x,y,z&look=x,y,z&fov=46&cast=june,x,z,yaw;dez,x,z,yaw"
// Characters: "view=cast&who=june,dez,f12&ry=0.4&cy=1.2&cd=4&fov=24&pose=expr:happy"     (f12 = townsperson number 12; &beast=1 = creatures)
// One level, many pictures: leave out "lab=..." and the picture is taken from another spot in the level of the one before it. That costs almost nothing:
//   node tests/shots.mjs outdir a "lab=town:day&at=0,1.6,-12&look=10,2,-12" b "at=20,1.6,-12&look=30,2,-20" c "at=..."
// W, H = size. SHEET=name also joins them all into one contact sheet (COL across).
import { each, finish, open, sheets } from './lib.mjs';
const [, , dir, ...a] = process.argv,
  W = +(process.env.W || 1280),
  H = +(process.env.H || 720),
  jobs = [],
  names = [];
for (let i = 0; i < a.length; i += 2) {
  names.push(a[i]);
  if (/(^|&)(lab|view)=/.test(a[i + 1]) || !jobs.length) jobs.push([[a[i], a[i + 1]]]);
  else jobs.at(-1).push([a[i], a[i + 1]]);
}
let bad = 0;
await each(jobs, +(process.env.PAR || 2), async (l) => {
  let p,
    n = l[0][0];
  try {
    for (const [i, [name, q]] of l.entries()) {
      const t = Date.now();
      n = name;
      if (!i) {
        p = await open(q, { view: { viewport: { width: W, height: H } }, log: n });
        await p.waitForFunction(() => window.__ready, null, { timeout: +(process.env.WAIT || 100) * 1000 });
      } else await p.evaluate((q) => window.__stand(q), q);
      await p.screenshot({ path: `${dir}/${n}.png` });
      console.log(n, ((Date.now() - t) / 1000).toFixed(1) + 's');
    }
  } catch (e) {
    bad++;
    console.log('FAIL', n, e.message.slice(0, 200));
  }
  for (const e of [...new Set(p?.errs || [])].slice(0, 5)) (bad++, console.log('ERROR', n, e));
  await p?.close();
});
if (process.env.SHEET)
  console.log(
    'sheets:',
    sheets(
      names.map((n) => `${dir}/${n}.png`),
      `${dir}/${process.env.SHEET}`,
      +(process.env.COL || 3),
    ).join(' '),
  );
await finish(bad ? 1 : 0);

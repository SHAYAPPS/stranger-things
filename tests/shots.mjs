// Stills of a level or a character. node tests/shots.mjs outdir name1 "query1" name2 "query2" ...
// Levels:     "lab=town:dusk&at=x,y,z&look=x,y,z&fov=46&cast=june,x,z,yaw;dez,x,z,yaw"
// Characters: "view=cast&who=june,dez,f12&ry=0.4&cy=1.2&cd=4&fov=24&pose=expr:happy"     (f12 = townsperson number 12; &beast=1 = creatures)
// W, H = size. SHEET=name also joins them all into one contact sheet (COL across).
import { each, finish, open, sheets } from './lib.mjs';
const [, , dir, ...a] = process.argv,
  W = +(process.env.W || 1280),
  H = +(process.env.H || 720),
  jobs = [];
for (let i = 0; i < a.length; i += 2) jobs.push([a[i], a[i + 1]]);
let bad = 0;
await each(jobs, +(process.env.PAR || 2), async ([n, q]) => {
  const t = Date.now();
  let p;
  try {
    p = await open(q, { view: { viewport: { width: W, height: H } }, log: n });
    await p.waitForFunction(() => window.__ready, null, { timeout: +(process.env.WAIT || 100) * 1000 });
    await p.screenshot({ path: `${dir}/${n}.png` });
    console.log(n, ((Date.now() - t) / 1000).toFixed(1) + 's');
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
      jobs.map((j) => `${dir}/${j[0]}.png`),
      `${dir}/${process.env.SHEET}`,
      +(process.env.COL || 3),
    ).join(' '),
  );
await finish(bad ? 1 : 0);

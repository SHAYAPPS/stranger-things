// How heavy is it? Draw calls, triangles, script time per frame, memory. node tests/perf.mjs "ep.sc@t" ...   (Q=low|medium|high)
import { each, finish, open } from './lib.mjs';
let bad = 0;
await each(process.argv.slice(2), +(process.env.PAR || 2), async (j) => {
  const [es, t] = j.split('@'),
    [ep, sc] = es.split('.');
  const p = await open(`bot=1&watch=1&only=1&q=${process.env.Q || 'high'}&ep=${ep}&sc=${sc}`, { view: { viewport: { width: 480, height: 270 } } });
  await p.waitForFunction(() => window.__g?.dir?.(), null, { timeout: 60000 });
  const r = await p.evaluate(
    ([t]) =>
      new Promise((res) => {
        const E = window.__g.E,
          T0 = performance.now();
        E.draw = false;
        E.ff = 40;
        const go = () => {
          const d = window.__g.dir();
          if (d && d.t < t && performance.now() - T0 < 40000) return setTimeout(go, 30);
          E.ff = 1;
          const i = E.r.info,
            st = E.step.bind(E);
          let js = 0,
            n = 0;
          for (let k = 0; k < 60; k++) {
            const a = performance.now();
            st(1 / 60);
            js += performance.now() - a;
          }
          E.draw = true;
          i.autoReset = false;
          const f = () => {
            if (++n < 3) return requestAnimationFrame(f);
            res({
              scene: d?.label,
              at: +(d?.t.toFixed(0) || 0),
              calls: i.render.calls,
              triangles: Math.round(i.render.triangles / 1000) + 'k',
              script: (js / 60).toFixed(2) + ' ms',
              actors: E.world.actors.length,
              geometries: i.memory.geometries,
              textures: i.memory.textures,
              shaders: i.programs.length,
            });
          };
          requestAnimationFrame(f);
        };
        go();
      }),
    [+t],
  );
  console.log(es, JSON.stringify(r));
  if (p.errs.length) (bad++, console.log('ERROR', es, p.errs[0]));
  await p.close();
});
await finish(bad ? 1 : 0);

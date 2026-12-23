// Can everything be seen? Goes to every place in every light it has, stands where people stand, looks where they look, and counts the dots that are nearly black.
// node tests/light.mjs [places] [limit]     e.g. node tests/light.mjs town:night,station:night 40
// A place fails when more than `limit` percent (45) of what you see from one of its marks is darker than 16 of 255. ALL=1 looks from every mark, not from six of them.
import { finish, open } from './lib.mjs';
const EVERY =
  'shore:gold,shore:fog,shore:grey,shore:night,shore:dawn,town:day,town:dusk,town:night,town:late,town:fest,town:final,house:evening,house:night,house:title,house:day,house:home,house:dawn,station:night,station:day,station:final,archive:,oldtown:bell,oldtown:flood,oldtown:deep,oldtown:hour,dam:inside,dam:shaft,dam:gate';
const want = (process.argv[2] || EVERY).split(','),
  limit = +(process.argv[3] || 45);
let bad = 0,
  p = null;
const view = { viewport: { width: 256, height: 144 } };
for (const id of want) {
  try {
    /* one page for all of them: surfaces and shaders are made once */
    if (!p) {
      p = await open(`lab=${id}&q=low`, { view });
      await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
    } else await p.evaluate((id) => window.__go(id, ''), id);
    const r = await p.evaluate((all) => {
      const E = window.E,
        w = E.world,
        c = document.createElement('canvas'),
        g = c.getContext('2d', { willReadFrequently: true });
      c.width = 128;
      c.height = 72;
      let m = Object.entries(w.marks);
      if (!all && m.length > 6) m = m.filter((_, i) => Math.floor((i * 6) / m.length) !== Math.floor(((i - 1) * 6) / m.length));
      return m.map(([n, [x, y0, z, yaw]]) => {
        const y = y0 + 1.5;
        window.__stand(`at=${x},${y},${z}&look=${x + Math.sin(yaw) * 4},${y - 0.35},${z + Math.cos(yaw) * 4}&fov=60`);
        g.drawImage(E.r.domElement, 0, 0, 128, 72);
        const d = g.getImageData(0, 0, 128, 72).data;
        let k = 0,
          s = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (Math.max(d[i], d[i + 1], d[i + 2]) < 16) k++;
          s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        }
        return { n, dark: Math.round((k * 400) / d.length), mid: Math.round((s * 4) / d.length) };
      });
    }, !!process.env.ALL);
    const worst = Math.max(...r.map((q) => q.dark)),
      ok = worst <= limit;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'DARK'} ${id.padEnd(16)} ${r.map((q) => `${q.n} ${q.dark}% (${q.mid})`).join('  ')}`);
    for (const e of [...new Set(p.errs)].slice(0, 3)) (bad++, console.log('ERROR', id, e));
    p.errs.length = 0;
  } catch (e) {
    bad++;
    console.log('FAIL', id, e.message.slice(0, 200));
    await p?.close();
    p = null;
  }
}
await p?.close();
console.log(bad ? `${bad} place(s) need light` : 'Nothing is lost in the dark.');
await finish(bad ? 1 : 0);

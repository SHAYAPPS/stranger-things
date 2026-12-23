// The last page of every machine, for the few who get there. June writes them down. It is one thing in the shoebox, not five: nobody has to be good at everything.
import type { Dir } from '../../story/director';
import { define, FINDS, object, picture, show } from '../finds';
import { store } from '../../core/engine';
import { has, keep } from '../state';
import { dice } from './game';
/** machine, what it says there, how June writes it on the line above */
const PAGES: [string, string, string[]][] = [
  ['mothrun', 'Moth Run', ['My mother says, if there are no moths', 'round it, keep walking.']],
  ['loonlake', 'Loon Dive', ['She dreams about a town', 'with water on it.']],
  ['nightmail', 'Rural Route', ['She still writes to a girl', 'who never moved.']],
  ['sawmill', 'Saw Mill', ['Her father cut the trees.', 'Nobody told him what for.']],
  ['rustbelt', 'Rust Belt', ['Her house came up the hill on a train', 'with the lights on.']],
];
/** which ones have been seen. Like the scores, they stay when the story is started again */
const seen = (id: string) => store.get('pages', [] as string[]).includes(id);
define({
  id: 'last-pages',
  kind: 'note',
  ep: 0,
  name: 'What it says at the end',
  text: 'If you get all the way through one of the machines, there is a page. They are all from the *same* letter.',
  ratio: 0.76,
  hint: 'The machines at the Quarter Moon do have an end.',
  art: (g, w, h) => {
    const d = dice(12);
    g.fillStyle = '#f3ecd6';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,120,170,.35)';
    g.lineWidth = Math.max(1, h * 0.002);
    const step = h * 0.0545,
      y0 = h * 0.135;
    for (let y = y0; y < h * 0.97; y += step) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    g.strokeStyle = 'rgba(200,70,60,.5)';
    g.beginPath();
    g.moveTo(w * 0.13, 0);
    g.lineTo(w * 0.13, h);
    g.stroke();
    for (const y of [0.12, 0.5, 0.88]) {
      g.fillStyle = '#5b4a3a';
      g.beginPath();
      g.arc(w * 0.06, h * y, w * 0.018, 0, 7);
      g.fill();
    }
    const put = (t: string, x: number, y: number, px: number, c: string) => {
      g.save();
      g.translate(x, y);
      g.rotate(d.r(-0.012, 0.008));
      g.fillStyle = c;
      g.font = `${px}px 'Permanent Marker',cursive`;
      const m = g.measureText(t).width;
      if (m > w * 0.97 - x) g.font = `${(px * (w * 0.97 - x)) / m}px 'Permanent Marker',cursive`;
      g.fillText(t, 0, 0);
      g.restore();
    };
    g.textBaseline = 'alphabetic';
    put('Korpela & daughter', w * 0.17, y0 - step * 0.35, step * 0.9, '#2c4f7c');
    PAGES.forEach(([id, name, l], i) => {
      const y = y0 + step * (1 + i * 3) - step * 0.14;
      put(name, w * 0.16, y, step * 0.5, '#a8402c');
      if (seen(id)) l.forEach((t, j) => put(t, w * 0.2, y + step * (j + 1), step * 0.66, '#23364f'));
      else put('?', w * 0.2, y + step, step * 0.7, 'rgba(35,54,79,.35)');
    });
    /* a cup stood on it */
    g.strokeStyle = 'rgba(140,90,40,.16)';
    g.lineWidth = w * 0.012;
    g.beginPath();
    g.arc(w * 0.82, h * 0.93, w * 0.13, 3.4, 8.6);
    g.stroke();
  },
});
/** somebody has just seen the last page of this machine: write it down, and look at it if it is the first */
export async function copyDown(s: Dir, id: string) {
  if (seen(id) || !PAGES.some((p) => p[0] === id)) return;
  store.set('pages', [...store.get('pages', [] as string[]), id]);
  const f = FINDS.get('last-pages')!,
    c = picture(f),
    first = !has(f.id);
  /* the picture is kept from the last time: write the new line on it */
  if (c) f.art!(c.getContext('2d')!, c.width, c.height);
  object(f).traverse((o: any) => {
    for (const m of Array.isArray(o.material) ? o.material : []) if (m.map) m.map.needsUpdate = true;
  });
  keep(f.id);
  await show(s, f, first);
}

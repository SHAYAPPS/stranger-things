// Every piece of the household kit on one floor, to look at: `?lab=house:kit` or `?try=kit`. The rows are named in docs/handbook/house.md
import { World } from '../../core/world';
import { mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { PI, V } from '../../core/util';
export function showroom(): World {
  const w = new World(0),
    b = w.b;
  w.name = 'house';
  w.env = {
    interior: true,
    sky: { top: '#6a7a8a', mid: '#a8b0b0', low: '#d8d0c0', cloud: 0.4, cloudCol: '#949c9c', cloudLit: '#d8dcd4' },
    fog: { c: '#8a8a88', d: 0.002, max: 0.5 },
    sun: { c: '#ffe8c8', i: 2.6, dir: [-0.5, 0.8, 0.7] },
    hemi: { s: '#c0c4cc', g: '#8a7460', i: 1.0 },
    env: 0.5,
    amb: 'house',
    post: { exposure: 1, bloom: 0.4, sat: 1.02, vig: 0.3 },
  };
  w.phys.height = () => 0;
  w.surf = () => 'wood';
  w.phys.bounds = [-7, -5, 7, 6];
  N.floor(w, -7, -5, 7, 6, 0, mat('plank'), '#c8a47c');
  N.wall(w, -7, -5, 7, -5, 2.6, { in_: mat('plaster', { bump: 0.2 }), ic: '#d8d0bc' });
  N.wall(w, 7, -5, 7, 6, 2.6, { in_: mat('plaster', { bump: 0.2 }), ic: '#d8d0bc' });
  // ---- back row: what stands on the floor
  w.obj.piano = N.piano(w, [-5.9, 0, -4.5, 0], { name: 'Ahlgren & Daughter', open: true });
  N.rocker(w, [-4.4, 0, -4.2, 0.4], { seat: '#8a4a3a' });
  w.obj.wardrobe = N.wardrobe(w, [-3.0, 0, -4.6, 0], { clothes: ['#7a3f4c', '#3f5a72', '#c8b48a', '#4a5a44'], k: 0.4 });
  N.freezer(w, [-1.6, 0, -4.6, 0]);
  N.casserole(b, -1.85, 0.86, -4.6, 0.2, { long: true });
  N.casserole(b, -1.45, 0.86, -4.55, 0, { col: '#3f6a72' });
  N.toilet(w, [-0.5, 0, -4.55, 0]);
  N.basin(w, [0.4, 0, -4.9, 0]);
  N.brushes(b, 0.6, 1.17, -4.8, ['#c8402c', '#3f6a9a', '#e8b84a', '#4a8a5a']);
  N.washer(w, [1.3, 0, -4.55, 0]);
  N.saunastove(w, [2.3, 0, -4.5, 0], true);
  N.bench(w, [3.5, 0, -4.6, 0], 1.3, 0.5, 0.45);
  N.bucket(b, 3.1, 0.45, -4.6, 0.3);
  N.whisk(b, 3.9, 1.7, -4.9);
  N.foldchair(w, [4.6, 0, -4.4, -0.3]);
  N.bed(w, [6.0, 0, -3.8, 0], { W: 1.36, c: '#7a5a6a' });
  // ---- on the wall
  N.pegs(w, [-1.2, 1.72, -4.9, 0], [{ c: '#3c5a6a' }, null, { c: '#a8322a', kind: 'plaid', L: 0.8, k: 1.1 }], { gap: 0.36, shelf: true });
  N.pegs(w, [0.9, 1.72, -4.9, 0], [], {});
  N.towel(b, 1.2, 1.7, -4.9, { c: '#c8502f', c2: '#f0e6d0' });
  N.towel(b, 1.6, 1.7, -4.9, { c: '#5a8a8a' });
  N.dress(b, 2.3, 2.2, -4.9, { pin: '#7a3f4c' });
  N.snowshoes(b, 3.0, 1.9, -4.9);
  N.eggs(b, 4.6, 1.8, -4.92);
  w.obj.wall = N.telephone(w, [5.2, 1.45, -4.92, 0], { wall: true });
  // ---- on a long table
  N.table(w, [0, 0, -1.6, 0], 5.2, 0.8, 0.75);
  const y = 0.75;
  N.kettle(b, -2.4, y, -1.6);
  N.percolator(b, -2.1, y, -1.6);
  N.toaster(b, -1.75, y, -1.6);
  w.obj.radio = N.radio(w, [-1.35, y, -1.6, 0.1]);
  N.dishrack(b, -0.85, y, -1.65);
  N.pie(b, -0.4, y, -1.5, 0.2);
  N.pie(b, -0.4, y, -1.8, 0.2, '#c8843c', { lattice: false });
  N.mug(b, -0.15, y, -1.5);
  N.bowl(b, -0.12, y, -1.75, '#c9a24a', 0.08, '#e8d8b0');
  for (let i = 0; i < 4; i++) N.jar(b, 0.05 + i * 0.09, y, -1.85, ['#8a2f3a', '#c8843c', '#5a7a34', '#c8a04a'][i], 0.15, i === 3 ? 0.4 : 0.92);
  N.saltpepper(b, 0.1, y, -1.5);
  N.bottle(b, 0.28, y, -1.5);
  w.obj.tel = N.telephone(w, [0.65, y, -1.6, 0]);
  N.metronome(b, 0.95, y, -1.6, 0.2);
  N.hurricane(w, [1.2, y, -1.6, 0], {});
  w.obj.vcr = N.vcr(w, [1.6, y, -1.6, 0]);
  N.plant(b, 2.0, y, -1.65, { bloom: '#c8402c' });
  N.alarm(b, 2.25, y, -1.5);
  N.binoculars(b, 2.4, y, -1.75, 0.3);
  // ---- on the floor in front
  N.boots(b, -2.4, 0, 0.2, 0.2, { kind: 'rubber' });
  N.boots(b, -2.0, 0, 0.2, 0, { kind: 'work' });
  N.boots(b, -1.6, 0, 0.2, 0, { kind: 'shoe', c: '#f2efe6', s: 0.88 });
  N.boots(b, -1.2, 0, 0.2, 0, { kind: 'sneaker', c: '#b8412f', s: 0.78 });
  N.boots(b, -0.8, 0, 0.2, 0, { kind: 'rubber', c: '#c89a2a', s: 0.66, tip: true });
  N.basket(b, -0.2, 0, 0.2, 0.2, { full: ['#c8502f', '#d8d0bc', '#4a6a7a'] });
  N.stick(b, 0.9, 0, 0.3, 0.1);
  N.broom(b, 1.8, 0, 0.1, 0.4);
  N.pillow(b, 2.6, 0.02, 0.2, 0.3, { dent: 1 });
  N.blanket(b, 3.9, 0.24, 0.2, 0, { c: '#7a5a3a', c2: '#d8b070' });
  N.tapedeck(b, -2.2, y, 1.6);
  N.table(w, [-1.8, 0, 1.6, 0], 1.6, 0.6, 0.75);
  N.cassettes(b, -1.8, y, 1.6, 6, 3);
  N.headphones(b, -1.45, y, 1.65);
  const S = N.papers();
  S.lie(b, 'letter', -1.15, y + 0.002, 1.6, 0.2, 0.1);
  // ---- the sheet
  b.use(mat('wood', { rough: 0.6 }), '#5a3a22');
  b.box(3.4, 0.9, 1.0, 3.2, 1.7, 0.03);
  S.pic(b, 'letter', 2.05, 2.2, 1.02, 0.36);
  S.pic(b, 'form', 2.45, 2.2, 1.02, 0.36);
  S.pic(b, 'news', 2.9, 2.18, 1.02, 0.4);
  S.pic(b, 'bill', 3.3, 2.25, 1.02, 0.28);
  S.pic(b, 'list', 3.56, 2.25, 1.02, 0.16);
  S.pic(b, 'bulletin', 3.82, 2.25, 1.02, 0.28);
  S.pic(b, 'seed', 4.08, 2.3, 1.02, 0.18);
  S.pic(b, 'receipt', 4.26, 2.24, 1.02, 0.12);
  S.pic(b, 'crayon1', 4.6, 2.3, 1.02, 0.4);
  S.pic(b, 'crayon2', 2.1, 1.7, 1.02, 0.34);
  S.pic(b, 'crayon3', 2.55, 1.72, 1.02, 0.42);
  S.pic(b, 'map', 3.1, 1.74, 1.02, 0.56);
  S.pic(b, 'postcard', 3.65, 1.75, 1.02, 0.34);
  S.pic(b, 'recipe', 4.05, 1.75, 1.02, 0.32);
  S.pic(b, 'envelope', 4.5, 1.75, 1.02, 0.36);
  S.pic(b, 'note', 2.1, 1.25, 1.02, 0.2);
  S.pic(b, 'coupon', 2.45, 1.25, 1.02, 0.26);
  S.pic(b, 'card', 2.8, 1.25, 1.02, 0.26);
  for (const [i, d] of (['mon', 'wed', 'sat'] as const).entries()) N.wallcalendar(b, d, 3.3 + i * 0.36, 1.2, 1.016, 0, 0.28);
  // ---- a week of newspapers
  N.table(w, [1.6, 0, 3.3, PI], 2.1, 0.5, 0.6);
  for (const [i, d] of (['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const).entries())
    N.newspaper(b, d, 2.42 - i * 0.33, 0.6, 3.3, PI + 0.05 * (i % 3) - 0.05);
  N.lamp(w, [-2.45, y, 1.75, 0], 'table', { on: true, i: 6, r: 4 });
  N.lamp(w, [2.55, y, -1.6, 0], 'table', { on: false, i: 6, r: 4 });
  // ---- doors that everybody may use
  N.wall(w, -7, 3.6, -1.4, 3.6, 2.4, {
    in_: mat('plaster', { bump: 0.2 }),
    ic: '#c8d0c0',
    ops: [
      { u: 1.2, w: 0.94, k: 'door' },
      { u: 2.8, w: 0.94, k: 'door' },
      { u: 4.4, w: 0.94, k: 'door' },
    ],
  });
  w.obj.d1 = new N.Door(w, -5.8, 0, 3.6, 0, { use: true, col: '#a8784c' });
  w.obj.d2 = new N.Door(w, -4.2, 0, 3.6, 0, { use: true, glass: true, col: '#d8cfb8' });
  w.obj.d3 = new N.Door(w, -2.6, 0, 3.6, 0, { use: true, kind: 'sauna' });
  w.mark('in', 0, 2.6, PI).mark('table', 0, -0.6, PI).mark('doors', -4.2, 2.6, 0).mark('paper', 3.3, 2.4, PI);
  w.obj.middle = V(0, 1, 0);
  w.build();
  return w;
}

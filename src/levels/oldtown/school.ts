// The school, red, one room. Miss Aalto rang the bell at eight for nineteen years.
import { mat } from '../../gfx/materials';
import * as N from '../../kit/int';
import { board, F, paint } from '../../kit/signs';
import { chalk } from '../station';
import { PI, V } from '../../core/util';
import { type Town, cloth, iron, matt, paint_, wood } from './common';
import { flat, pic, scrawl } from './art';
import './written';
import { wallPhone } from './home51';
import { inside } from './lindqvist';
import { schoolAdrift } from './drowned';
import { sill } from './lamps';
export function school(T: Town) {
  const { w, b, v, deep, y, wp, trim: tr } = T,
    H = 3.4,
    sid = mat('siding'),
    pl = mat('damp', { bump: 0.35 }),
    sc = wp('#b4462c'),
    st = T.stone;
  const win = (u: number, ww = 1.1): N.Op => ({ u, w: ww, k: 'win', y0: 1.05, y1: 2.75 });
  const o = (ops: N.Op[] = []) => ({ y, in_: pl, ic: wp('#d8d4bc'), out: sid, oc: sc, trim: tr, ops, rail: true });
  b.use(mat('stone'), st);
  b.box(13.5, -1, -2, 10.1, y + 0.99, 8.1);
  b.use(mat('plank'), wp('#a8845c'));
  b.box(13.5, y - 0.02, -2, 9.9, 0.02, 7.9);
  w.phys.box(13.5, -2, 10, 8, -1, y);
  N.wall(w, 8.5, 2, 8.5, -6, H, o([win(1.6), { u: 4, w: 1.2, k: 'door', y1: 2.2 }, win(6.4)]));
  N.wall(w, 18.5, -6, 18.5, 2, H, o());
  N.wall(w, 8.5, -6, 18.5, -6, H, o([win(2), win(4.6), win(7.2)]));
  N.wall(w, 18.5, 2, 8.5, 2, H, o([{ u: 1.2, w: 0.92, k: 'door' }, win(4.2), win(7.2)]));
  b.use(mat('damp', { bump: 0.3 }), wp('#d8d0bc'));
  b.box(13.5, y + H, -2, 10, 0.1, 8);
  w.phys.box(13.5, -2, 10, 8, y + H, y + H + 0.3);
  b.use(paint_(), tr);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(13.5 + sx * 5.03, y, -2 + sz * 4.03, 0.16, H, 0.16);
  b.use(sid, sc);
  b.push()
    .t(13.5, y + H + 0.1, -2)
    .ry(PI / 2);
  b.prism(
    [
      [-4.06, 0],
      [4.06, 0],
      [0, 2.7],
    ],
    -5.06,
    5.06,
  );
  b.use(mat('shingle'), T.roof);
  for (const s of [1, -1]) {
    b.push()
      .t(s * 2.2, 1.4, 0)
      .rz(-s * Math.atan(2.7 / 4.06));
    b.box(0, 0, 0, 5.4, 0.1, 10.9);
    b.pop();
  }
  b.pop();
  // the little belfry, with nothing in it: the bell was the first thing they carried up the hill
  b.use(paint_(), tr);
  b.box(9.6, y + H + 2.3, -2, 1.1, 0.35, 1.1);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(9.6 + sx * 0.47, y + H + 2.6, -2 + sz * 0.47, 0.13, 0.95, 0.13);
  b.box(9.6, y + H + 3.5, -2, 1.16, 0.12, 1.16);
  b.use(wood(), '#5a4028');
  b.bar(9.6, y + H + 3.3, -2.4, 9.6, y + H + 3.3, -1.6, 0.03, 5);
  b.use(mat('shingle'), T.roof);
  b.push()
    .t(9.6, y + H + 3.6, -2)
    .ry(PI / 4);
  b.cyl(0, 0, 0, 0.95, 0.02, 1.0, 4);
  b.pop();
  b.push()
    .t(8.36, y + 2.75, -2)
    .ry(-PI / 2);
  board(b, 0, 0, 0.02, 2.2, 0.4, 'Marrow School', { bg: deep ? '#dfe0cc' : '#efe6d0', fg: '#2a2a20', font: F.cap, frame: null, age: 1 });
  b.pop();
  b.use(mat('stone'), st);
  b.box(7.9, -0.2, -2, 1.2, y + 0.18, 2);
  w.phys.box(8.0, -2, 1.1, 2, -1, y);
  w.phys.ramp(7.0, -2, 2, 0.9, 0, y, PI / 2);
  w.phys.ramp(17.3, 2.6, 1.2, 1.0, 0, y, PI);
  w.obj.schoolD = new N.Door(w, 8.5, y, -2, -PI / 2, { w: 1.16, h: 2.16, col: wp('#6a4a30'), dir: -1 });
  if (deep) w.obj.schoolD.snap(1.4);
  w.obj.board = V(18.2, y + 1.7, -2);
  w.obj.desk = V(16.6, y + 0.8, -3.6);
  inside(T, 13.5, -2, 21, () => room(T));
  if (deep) {
    for (const z of [0.4, -4.4]) sill(T, 8.66, y + 1.06, z);
    for (const x of [10.5, 15.7]) sill(T, x, y + 1.06, -5.84);
  }
  if (v === 'deep') {
    w.light(13, y + 2.2, -2, '#74ccba', 9, 8.5);
    w.light(17, y + 2.2, -2, '#9ae0cc', 8, 6);
  } else if (v === 'hour') {
    w.light(13, y + 2.2, -2, '#e8e2c0', 8, 8.5);
  } else if (v === 'flood') w.light(13.5, y + 2.4, -2, '#7a96c0', 8, 8);
  w.hide(11.6, -5.3, 0, true);
  w.hide(17.7, -5.3, 0, true);
  w.hide(14.4, 1.4, PI, true);
  w.zone('school', [8.5, -6, 18.5, 2], { y0: -1, y1: y + H, surf: 'wood', exposure: 1.1 });
  w.mark('schoolin', 9.8, -2, PI / 2, y)
    .mark('schoolmid', 13.6, -1.9, PI / 2, y)
    .mark('board', 17.1, -1.6, PI / 2, y)
    .mark('desk', 15.7, -3.6, PI / 2, y)
    .mark('schoolback', 17.3, 1.3, 0, y)
    .mark('schoolrear', 17.3, 3.3, 0);
}
function room(T: Town) {
  const { w, b, v, deep, y, wp } = T;
  // line 4 of Halvorsen’s twelve
  wallPhone(b, [8.58, y + 1.2, -3.15, PI / 2], wp('#8a5a30'), true);
  {
    // from the year after the last lesson on, somebody has kept the board: four rules, and one stroke for everybody who came down
    const rules = deep;
    b.push()
      .t(18.38, y + 1.75, -2)
      .ry(-PI / 2);
    b.use(mat('wood'), wp('#8a5a34'));
    b.box(0, -0.78, 0, 4.5, 1.56, 0.04);
    b.box(0, -0.8, 0.06, 4.4, 0.03, 0.1);
    const t = paint('oldbd' + v, 1024, 340, (g, a, h) => {
      chalk(g, a, h, '#23332e');
      g.fillStyle = '#d8dcc8';
      g.textAlign = 'left';
      g.font = '50px "Permanent Marker"';
      if (rules) {
        ['1  It counts us.', '2  Warm lights lie.', '3  It hates bells.', '4  Don’t sit down.'].forEach((l, i) => g.fillText(l, 60, 78 + i * 72));
        g.lineWidth = 3;
        g.strokeStyle = '#c8ccb8';
        // in fives, fifteen to a row, so that a child can count them from the door
        for (let i = 0; i < (v === 'hour' ? 36 : 35); i++) {
          const x = 610 + (i % 15) * 26,
            yy = 34 + Math.floor(i / 15) * 84,
            j = Math.sin(i * 7.3) * 3;
          g.beginPath();
          if (i % 5 === 4) {
            g.moveTo(x - 114, yy + 48 + j);
            g.lineTo(x - 14, yy + 6 - j);
          } else if (i === 35) {
            // the last one is not in her hand
            g.lineWidth = 5;
            g.moveTo(x - 3, yy + 12);
            g.lineTo(x + 5, yy + 47);
          } else {
            g.moveTo(x, yy + j);
            g.lineTo(x + 2, yy + 54 + j);
          }
          g.stroke();
        }
        g.font = '30px "Permanent Marker"';
        g.fillText('Wren C.', 880, 318);
        if (v === 'hour') {
          g.font = '21px "Permanent Marker"';
          g.fillText('T.M. was here. Doesn’t count.', 584, 306);
        }
      } else {
        g.fillText('Goodbye, school.', 80, 110);
        g.fillText('Goodbye, bell.', 80, 200);
        g.font = '34px "Permanent Marker"';
        g.fillText('Monday: new school, up the hill', 80, 280);
      }
    });
    b.use(mat(null, { map: t, rough: 0.95, key: 'ob' + v }));
    b.pic(0, 0, 0.045, 4.3, 1.4);
    // chalk, three pieces, and a cloth somebody has washed
    b.use(matt(), '#f0ecdc');
    for (let i = 0; i < 3; i++) b.box(-0.6 + i * 0.16, -0.77, 0.07, 0.07, 0.014, 0.014);
    b.use(cloth(), wp('#a8b4b0'));
    b.box(0.9, -0.77, 0.07, 0.22, 0.03, 0.09, { r: 0.01 });
    b.pop();
  }
  N.table(w, [16.6, y, -3.6, -PI / 2], 1.5, 0.75, 0.76, wp('#8a5a34'));
  // the hand bell has left a ring in the dust, and an apple is as red as it was
  b.push().t(16.6, y + 0.76, -3.6);
  b.use(matt(), '#d8d2bc');
  b.cyl(-0.1, 0, 0.42, 0.07, 0.07, 0.0016, 18);
  b.use(matt(), wp('#8a5a34'));
  b.cyl(-0.1, 0, 0.42, 0.058, 0.058, 0.0022, 18);
  if (deep) {
    b.use(mat(null, { rough: 0.28, metal: 0.05, env: 1.1, key: 'oldshiny' }), '#c03424');
    b.sphere(-0.12, 0.036, -0.48, 0.04, 0.036, 0.04, 14, 9);
    b.use(wood(), '#4a3424');
    b.bar(-0.12, 0.066, -0.48, -0.112, 0.092, -0.478, 0.003, 4);
    b.use(matt(), '#7a3a30');
    b.box(0.12, 0, -0.1, 0.24, 0.03, 0.34);
    b.use(matt(), '#efe8d2');
    b.box(0.12, 0.03, -0.1, 0.225, 0.006, 0.325);
  }
  b.pop();
  thingChair(T);
  const seat = (x: number, z: number) => {
    b.push()
      .t(x, y, z)
      .ry(PI / 2);
    b.use(mat('wood'), wp('#a8784a'));
    b.box(0, 0.62, 0.18, 0.6, 0.03, 0.42, { r: 0.008 });
    b.box(0, 0.5, 0.18, 0.54, 0.1, 0.36);
    b.box(0, 0.36, -0.34, 0.44, 0.03, 0.3);
    b.box(0, 0.42, -0.48, 0.44, 0.36, 0.025);
    b.use(iron(), wp('#4a4a44'));
    for (const s of [1, -1]) {
      b.bar(s * 0.24, 0, 0.34, s * 0.24, 0.6, 0.3, 0.013, 5);
      b.bar(s * 0.2, 0, -0.44, s * 0.2, 0.4, -0.4, 0.013, 5);
      b.bar(s * 0.22, 0.02, 0.34, s * 0.2, 0.02, -0.44, 0.012, 5);
    }
    // an inkwell each
    b.use(matt(), '#1a1c28');
    b.cyl(0.24, 0.65, 0.33, 0.022, 0.022, 0.006, 8);
    b.solid(0, 0, -0.06, 0.6, 0.66, 0.85, { nocam: true });
    b.pop();
  };
  // thirteen desks. The one by the south door was Wren's, and says so
  let n = 0;
  const seats: [number, number][] = [];
  for (const z of [-4.6, -3.1, -0.7, 0.9])
    for (let i = 0; i < 4; i++) {
      if (z < -3 && i > (z < -4 ? 2 : 1)) continue;
      const x = 10.9 + i * 1.6;
      seat(x, z);
      seats.push([x, z]);
      if (deep && i < 3 && n++ % 3 === 1) flat(b, ['drawA', 'drawB', 'book'][n % 3], x + 0.18, y + 0.652, z, 0.24, 0.17, PI / 2 + 0.2);
    }
  if (v === 'deep') schoolAdrift(T, b, seats);
  flat(b, 'wrenc', 15.82, y + 0.6515, 0.98, 0.21, 0.07, PI / 2 + 0.06);
  // the door frame beside it is a wide one, and it is where they were measured
  b.use(paint_(), T.trim);
  b.box(16.735, y, 1.893, 0.21, 2.12, 0.022);
  w.obj.heights = V(16.735, y + 1.42, 1.88);
  w.mark('heights', 16.62, 1.18, 0.12, y);
  if (deep) {
    b.push()
      .t(16.735, y + 1.42, 1.8815)
      .ry(PI);
    scrawl(b, 'heights', 0, 0, 0, 0.2, 0.175);
    b.pop();
  }
  b.use(iron(), wp('#3a3a36'));
  b.cyl(17.6, y, 0.6, 0.3, 0.3, 0.85, 16, { solid: true });
  b.cyl(17.6, y + 0.85, 0.6, 0.07, 0.07, 2.5, 10);
  N.shelf(w, [10.4, y, 1.75, PI], 1.5, 1.2, { n: 3, seed: 12, col: wp('#7a5030') });
  if (!deep) return;
  // coat hooks: seven pegs, one muffler. Somebody will come back for it
  b.push()
    .t(12.55, y + 1.32, 1.9)
    .ry(PI);
  b.use(wood(), wp('#8a6040'));
  b.box(0, 0, 0, 1.6, 0.1, 0.03);
  for (let i = 0; i < 7; i++) b.bar(-0.66 + i * 0.22, 0.03, 0.02, -0.66 + i * 0.22, 0.06, 0.1, 0.009, 5);
  b.use(cloth(), '#4a6a58');
  b.box(-0.22, -0.5, 0.075, 0.11, 0.56, 0.03, { r: 0.012 });
  b.box(-0.2, -0.36, 0.1, 0.1, 0.43, 0.028, { r: 0.012 });
  b.col('#d8c88a');
  for (const h of [-0.46, -0.4]) b.box(-0.22, h, 0.0765, 0.113, 0.025, 0.031);
  b.pop();
  b.push()
    .t(8.6, y + 1.7, -0.62)
    .ry(PI / 2);
  pic(b, 'calendar', 0, 0, 0.02, 0.32, 0.4);
  b.pop();
}
/** the teacher's chair, pushed in */
function thingChair(T: Town) {
  N.chair(T.w, [17.25, T.y, -3.6, -PI / 2], T.wp('#7a4c2c'));
}

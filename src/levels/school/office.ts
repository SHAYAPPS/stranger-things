// The office. Mrs. Ollila knows where everybody is. Today that is the trouble.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { mat } from '../../gfx/materials';
import { damp, PI, rng } from '../../core/util';
import * as N from '../../kit/int';
import { type Ctx, H, OFFICE } from './plan';
import { COUNT, countCards, TRAYS } from './art';
import type { Skin } from './shell';
import { SelfDoor } from './shell';
import { schoolDoor, wallM } from './corridor';
import * as T from './stuff';
export const OFFW: Skin = {
  c: '#dfe0c8',
  get m() {
    return wallM();
  },
  low: '#ffffff',
  get lm() {
    return mat('panel', { rough: 1, key: 'counterpanel' });
  },
  lh: 1.02,
  cap: '#6a4422',
  base: '#2c2018',
};
const [X0, Z0, X1, Z1] = OFFICE;
/** the counter: its middle line, and how far it goes before the flap */
export const COUNTER = { z: -5.5, x0: X0, x1: 9.7, flap: 10.55, h: 1.02 };
/** middle of each tray on the counter, in the order of TRAYS */
export const TRAY_X = TRAYS.map((_, i) => 7.75 + i * 0.41);
export const seesOffice = (c: Ctx) => (p: THREE.Vector3) => {
  const inside = p.x > X0 - 0.1 && p.x < 12.2 && p.z < Z1 + 0.1 && p.z > Z0;
  return inside || (p.z <= 0.1 && p.z > -3.4 && p.x > (c.doors.office?.isOpen ? -4 : 1.5)) || (p.x >= 12 && p.x < 30 && p.z < -1);
};
export function office(c: Ctx) {
  const { w, art, mon } = c,
    see = seesOffice(c),
    r = rng(8);
  c.area('office', see, (b) => {
    // ---- the counter, worn pale where people lean on it
    const C = COUNTER,
      cx = (C.x0 + C.x1) / 2,
      cw = C.x1 - C.x0;
    b.use(mat('panel', { rough: 1, key: 'counterpanel' }), '#ffffff');
    b.box(cx, 0.08, C.z, cw, 0.9, 0.5);
    b.use(T.pnt(), '#2c2018');
    b.box(cx, 0, C.z, cw, 0.08, 0.44);
    b.use(T.wd(), '#b9854c');
    b.box(cx, 0.98, C.z, cw + 0.03, 0.04, 0.62, { r: 0.012 });
    b.solid(cx, 0, C.z, cw, 1.02, 0.56, { nocam: true });
    /* the flap is up, as always; it squeaks */
    b.push()
      .t(C.x1 + 0.03, 1.0, C.z)
      .rz(1.42);
    b.box(0.42, 0, 0, 0.82, 0.035, 0.58, { r: 0.01 });
    b.pop();
    b.use(mat('panel', { rough: 1, key: 'counterpanel' }), '#ffffff');
    b.box((C.flap + X1) / 2, 0.08, C.z, X1 - C.flap, 0.9, 0.5);
    b.use(T.wd(), '#b9854c');
    b.box((C.flap + X1) / 2, 0.98, C.z, X1 - C.flap, 0.04, 0.62, { r: 0.012 });
    b.solid((C.flap + X1) / 2, 0, C.z, X1 - C.flap, 1.02, 0.56, { nocam: true });
    /* five trays, and the slips of nine rooms in the first of them */
    TRAYS.forEach((_, i) => {
      const x = TRAY_X[i],
        z = C.z + 0.02;
      b.use(T.wd(), '#9a6a38');
      b.box(x, C.h, z, 0.34, 0.012, 0.27);
      for (const s of [1, -1]) {
        b.box(x + s * 0.165, C.h, z, 0.012, 0.075, 0.27);
        b.box(x, C.h, z + s * 0.13, 0.34, s > 0 ? 0.05 : 0.075, 0.012);
      }
      art.hang(b, 'tray' + i, x, C.h + 0.028, z + 0.1375, 0.32, 0.046);
      const n = [7, 1, 2, 0, 0][i];
      for (let k = 0; k < n; k++) art.lay(b, 'slip', x + r.r(-0.03, 0.03), C.h + 0.015 + k * 0.0035, z + r.r(-0.02, 0.02), 0.19, r.r(-0.25, 0.25));
      if (i === 4) {
        b.use(T.chr(), '#b8b4a8');
        for (let k = 0; k < 9; k++) b.cyl(x + r.r(-0.11, 0.11), C.h + 0.012 + k * 0.001, z + r.r(-0.08, 0.08), 0.0105, 0.0105, 0.0018, 9);
      }
    });
    /* a bell for service, a jar of pencils that write. Between them and the trays there is room for a clipboard */
    b.use(T.chr(), '#d0ccbc');
    b.cyl(6.3, C.h, C.z + 0.12, 0.04, 0.043, 0.012, 14);
    b.sphere(6.3, C.h + 0.012, C.z + 0.12, 0.034, 0.03, 0.034, 12, 6);
    b.sphere(6.3, C.h + 0.046, C.z + 0.12, 0.007, 0.007, 0.007, 6, 4);
    b.use(T.china(), '#7a5a3a');
    b.cyl(6.6, C.h, C.z - 0.05, 0.038, 0.045, 0.1, 12);
    for (let i = 0; i < 7; i++) {
      b.use(T.pnt(), ['#d8a03a', '#c8503a', '#3f6a8a', '#5a7a4a'][i % 4]);
      b.bar(
        6.6 + r.r(-0.02, 0.02),
        C.h + 0.03,
        C.z - 0.05 + r.r(-0.02, 0.02),
        6.6 + r.r(-0.055, 0.055),
        C.h + 0.2,
        C.z - 0.05 + r.r(-0.04, 0.04),
        0.0037,
        5,
      );
    }
    b.push().t(5.6, C.h, C.z);
    T.plant(b, 5, 0.46, '#5f7f48', '#b8b0a0');
    b.pop();
    /* the hall pass: a cowbell on a plank. Since 1961 nobody has been lost */
    b.push()
      .t(9.72, C.h + 0.003, C.z + 0.14)
      .ry(-0.4);
    b.use(T.wd(), '#c89858');
    b.box(-0.17, 0, 0, 0.32, 0.02, 0.1, { r: 0.006 });
    art.lay(b, 'pass', -0.18, 0.0212, 0, 0.27);
    b.pop();
    // ---- Mrs. Ollila's side
    T.at(b, 7.35, 0, -7.35, PI, () => {
      T.bigDesk(b, { col: '#77857a', W: 1.55 });
      /* typewriter */
      b.use(T.pnt(), '#5f7a80');
      b.box(0, 0.735, -0.06, 0.36, 0.06, 0.34, { r: 0.02 });
      b.box(0, 0.79, 0.05, 0.36, 0.08, 0.16, { r: 0.02 });
      b.use(T.blk(), '#1f1d1b');
      b.push()
        .t(-0.2, 0.885, 0.06)
        .rz(-PI / 2);
      b.cyl(0, 0, 0, 0.021, 0.021, 0.4, 10);
      b.pop();
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 10; i++) b.box(-0.135 + i * 0.03 + (j % 2) * 0.008, 0.797 + j * 0.006, -0.17 + j * 0.032, 0.02, 0.008, 0.02);
      b.use(T.pnt(), '#f0ead8');
      b.push().t(0, 0.89, 0.075).rx(-0.25);
      b.box(0, 0, 0, 0.21, 0.17, 0.002);
      b.pop();
      b.use(T.china(), '#c86a4a');
      b.cyl(0.42, 0.735, -0.12, 0.036, 0.042, 0.09, 12);
      b.push().t(-0.58, 0.735, 0.05);
      T.heap(b, 9, '#f0ead8', 12);
      b.pop();
      /* the microphone for the whole building, and today's words for it */
      b.use(T.chr(), '#b8b8ae');
      b.cyl(0.6, 0.735, 0.1, 0.06, 0.055, 0.025, 14);
      b.bar(0.6, 0.76, 0.1, 0.6, 0.93, 0.08, 0.008, 6);
      b.push().t(0.6, 0.93, 0.08).rx(-0.5);
      b.cyl(0, 0, 0, 0.022, 0.026, 0.07, 12);
      b.pop();
      art.lay(b, 'pa', 0.42, 0.7375, 0.14, 0.19, PI - 0.15);
    });
    N.deskphone(w, [6.75, 0.735, -7.2, 0.3]);
    N.swivel(w, [7.35, 0, -8.02, 0.25], '#6a4a3a');
    b.solid(7.35, 0, -8.02, 0.4, 0.9, 0.4, { nocam: true });
    // ---- the machine that makes everything purple
    T.at(b, 11.4, 0, -8.35, -PI / 2, () => {
      b.use(T.pnt(), '#77857a');
      b.box(0, 0, 0, 0.9, 0.72, 0.56, { r: 0.012 });
      b.col('#8b9a8e');
      b.box(0, 0.04, 0.283, 0.8, 0.62, 0.012, { r: 0.006 });
      b.solid(0, 0, 0, 0.92, 0.75, 0.6, { nocam: true });
      b.use(T.pnt(), '#3f4a4e');
      for (const s of [1, -1]) b.box(s * 0.21, 0.72, 0, 0.04, 0.34, 0.3, { r: 0.012 });
      b.box(0.44, 0.78, 0, 0.36, 0.02, 0.28);
      b.push().t(-0.42, 0.8, 0).rz(-0.24);
      b.box(0, 0, 0, 0.34, 0.02, 0.26);
      b.pop();
      b.push().t(-0.45, 0.83, 0).rz(-0.24);
      T.heap(b, 6, '#f4f0e4', 2, 0.26, 0.2);
      b.pop();
      b.push().t(0.44, 0.8, 0);
      T.heap(b, 3, '#ece4f0', 5, 0.26, 0.2);
      b.pop();
      art.lay(b, 'menu', 0.44, 0.838, 0, 0.2, -PI / 2);
      b.use(T.china(), '#7a5aa8');
      b.cyl(-0.3, 0.72, -0.2, 0.04, 0.04, 0.14, 12);
    });
    // ---- the wall of files, the keys, the only perfect record in the county
    N.files(w, [9.35, 0, Z0 + 0.3, 0], 4, 1.32, '#77857a');
    N.files(w, [10.1, 0, Z0 + 0.3, 0], 1, 1.32, '#6b786f');
    T.at(b, 0, 0, Z0 + 0.004, 0, () => {
      art.hang(b, 'today', 7.35, 1.98, 0.02, 0.86);
      b.use(T.wd(), '#7a4e28');
      b.box(7.35, 1.98 - 0.32, 0.008, 0.92, 0.64, 0.02);
      art.hang(b, 'cert', 8.55, 1.92, 0.006, 0.4);
      art.hang(b, 'bells', 6.6, 1.72, 0.006, 0.34);
      T.at(b, 10.9, 1.35, 0.03, 0, () => {
        b.use(T.pnt(), '#4a5a54');
        b.box(0, 0, 0, 0.5, 0.56, 0.06, { r: 0.006 });
        art.hang(b, 'keys', 0, 0.5, 0.032, 0.3);
        b.use(T.chr(), '#c9b27a');
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 7; i++) {
            if ((i * 3 + j * 5) % 9 === 4) continue;
            const x = -0.2 + i * 0.066,
              y = 0.4 - j * 0.1;
            b.bar(x, y, 0.03, x, y, 0.045, 0.0022, 4);
            b.box(x, y - 0.055, 0.036, 0.007, 0.045, 0.003);
            b.sphere(x, y - 0.008, 0.038, 0.011, 0.011, 0.003, 7, 4);
          }
      });
      /* the principal's door: the glass is frosted, and he is at the dam with the men */
      b.use(T.pnt(), '#d8ceb4');
      b.box(5.75, 2.1, 0.012, 1.1, 0.09, 0.03);
      for (const s of [1, -1]) b.box(5.75 + s * 0.505, 0, 0.012, 0.09, 2.1, 0.03);
      b.use(T.wd(), '#a87240');
      b.box(5.75, 0.01, 0.002, 0.92, 2.09, 0.03, { rot: true });
      art.hang(b, 'ranta', 5.75, 1.5, 0.0185, 0.66, 0.9);
      b.use(T.chr(), '#c9b27a');
      b.sphere(6.13, 1, 0.055, 0.028, 0.028, 0.028, 10, 7);
    });
    // ---- the public side: the chair for people in trouble, and the ones for people who are not
    T.at(b, X0 + 0.36, 0, -4.25, PI / 2, () => {
      T.woodChair(b, '#6b4a2c');
      art.lay(b, 'trouble', 0, 0.457, 0, 0.37, 0);
    });
    for (const x of [8.2, 8.75]) T.at(b, x, 0, Z1 - 0.3, PI, () => T.woodChair(b, '#9a6a3c'));
    N.clock(w, [X0 + 0.02, 2.4, -4.6, PI / 2], 9, 5, 0.16, '#3a2a1c');
    T.at(b, X0 + 0.004, 0, -6.6, PI / 2, () => {
      art.hang(b, 'cal', -0.2, 1.62, 0.006, 0.42);
      art.hang(b, 'first', 0.62, 1.66, 0.014, 0.6);
      b.use(T.wd(), '#4a2f1c');
      b.box(0.62, 1.66 - 0.21, 0.004, 0.66, 0.43, 0.012);
    });
    /* wet boots on the feed store's paper */
    b.use(T.pnt(), '#d8d0b8');
    b.box(10.9, 0.001, Z1 - 0.32, 0.9, 0.004, 0.44);
    T.at(b, 10.75, 0.005, Z1 - 0.32, PI + 0.2, () => T.boots(b, '#2f3a34', 1.1));
    T.at(b, 11.1, 0.005, Z1 - 0.3, PI - 0.3, () => T.boots(b, '#7a4a2a', 1.05));
    /* a coat stand: hers, and his */
    b.use(T.wd(), '#5a3a22');
    b.cyl(11.45, 0, -4.35, 0.15, 0.14, 0.03, 12);
    b.cyl(11.45, 0, -4.35, 0.024, 0.016, 1.8, 8);
    T.at(b, 11.42, 1.68, -4.32, -PI / 2 - 0.4, () => T.coat(b, '#7a3f4a', { L: 0.95, W: 0.21, seed: 14 }));
    b.solid(11.45, 0, -4.35, 0.25, 1.7, 0.25, { nocam: true });
    T.at(b, 11.35, 0, -6.4, 0, () => {
      /* tins from the paper drive, tied up since spring */
      for (let i = 0; i < 3; i++) {
        b.push().ry(r.r(-0.15, 0.15));
        b.use(T.pnt(), '#c8c0a8');
        b.box(0, i * 0.2, 0, 0.36, 0.195, 0.28);
        b.use(T.wd(), '#7a5a34');
        b.box(0, i * 0.2, 0, 0.012, 0.199, 0.284);
        b.box(0, i * 0.2, 0, 0.364, 0.199, 0.012);
        b.pop();
      }
      b.solid(0, 0, 0, 0.4, 0.6, 0.3, { nocam: true });
    });
  });
  c.area('office', see, (b) => {
    b.cast = false;
    for (const [x, z] of [
      [7.3, -4.3],
      [7.3, -7],
      [10.6, -7],
    ])
      T.at(b, x, H, z, 0, () => T.tubeLamp(b, 1.24));
  });
  w.light(7.3, H - 0.3, -4.5, '#eaf4e0', 8, 6.5, { tag: 'office' });
  w.light(8.6, H - 0.3, -7.1, '#eaf4e0', 9, 7, { tag: 'office' });
  c.doors.side = new SelfDoor(w, 12, 0, -7.6, PI / 2, { paint: schoolDoor(c, 'd-out', { col: '#a87240' }), w: 0.92, h: 2.09, dir: -1, near: 1.05 });
  // ---- a drum with a crank: one turn, one sheet
  const drum = new THREE.Group(),
    q = new Builder();
  q.use(T.chr(), '#a8aca4');
  q.push()
    .t(0, 0, 0.13)
    .rx(-PI / 2);
  q.cyl(0, 0, 0, 0.105, 0.105, 0.26, 20);
  q.pop();
  q.use(T.blk(), '#241f1c');
  q.bar(0, 0, 0.13, 0, 0, 0.2, 0.01, 6);
  q.bar(0, 0, 0.2, 0.09, 0.05, 0.2, 0.008, 6);
  q.bar(0.09, 0.05, 0.2, 0.09, 0.05, 0.27, 0.013, 7);
  q.use(T.pnt(), '#e8e0f4');
  q.box(0, 0.1, 0, 0.1, 0.008, 0.24);
  drum.add(q.build());
  drum.traverse((o: any) => {
    o.matrixAutoUpdate = true;
    if (o.isMesh) o.castShadow = false;
  });
  drum.position.set(11.4, 0.93, -8.35);
  drum.rotation.y = -PI / 2;
  w.scene.add(drum);
  let turn = 0,
    a = 0;
  w.ups.push((dt) => {
    drum.visible = c.areas.office![0].g.visible;
    if (Math.abs(turn - a) < 0.002) return;
    a = damp(a, turn, 3.4, dt);
    drum.rotation.z = -a;
  });
  return {
    mimeo: { at: new THREE.Vector3(11.2, 0.95, -8.35), crank: () => (turn += Math.PI * 2) },
    /** the number on the board behind the counter */
    count: (n: number) => art.redo('today', countCards(n)),
    today: mon ? COUNT.mon : COUNT.tue,
  };
}

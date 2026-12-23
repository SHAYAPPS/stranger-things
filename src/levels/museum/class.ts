// The glass schoolroom: a case as big as a room, four desks, three plaster children, and a hand that has been up since 1968.
import * as THREE from 'three';
import { damp, PI } from '../../core/util';
import { Builder } from '../../gfx/builder';
import { glow } from '../../gfx/materials';
import { at, blk, chr, cloth, hands, pnt, wd } from '../school/stuff';
import { SelfDoor } from '../school/shell';
import { slate } from './art';
import { arm, dummy, type Dummy, shoulder } from './dummy';
import { CLASS, type Ctx, DESKS, FRONT, N0 } from './plan';
import * as X from './things';
const OAK = '#6e4526',
  DARK = '#4e2f1a';
/** iron legs, a lid that slopes, an ink well: seat and desk in one piece, seat at the origin, looking along +z */
export function oldDesk(b: Builder) {
  b.use(blk(), '#2c2a28');
  for (const s of [1, -1]) {
    const x = s * 0.25;
    b.tube(
      [
        [x, 0.01, -0.2],
        [x, 0.2, -0.02],
        [x, 0.4, -0.13],
      ],
      0.013,
      5,
    );
    b.tube(
      [
        [x, 0.01, 0.06],
        [x, 0.2, -0.02],
        [x, 0.4, 0.1],
      ],
      0.013,
      5,
    );
    b.tube(
      [
        [x, 0.01, 0.26],
        [x, 0.3, 0.41],
        [x, 0.64, 0.3],
      ],
      0.013,
      5,
    );
    b.tube(
      [
        [x, 0.01, 0.56],
        [x, 0.3, 0.41],
        [x, 0.66, 0.54],
      ],
      0.013,
      5,
    );
    b.bar(x, 0.02, -0.2, x, 0.02, 0.56, 0.01, 5);
    b.tube(
      [
        [x, 0.4, -0.15],
        [x, 0.6, -0.2],
        [x, 0.76, -0.23],
      ],
      0.012,
      5,
    );
  }
  b.use(wd(), '#a8743e');
  b.box(0, 0.4, -0.02, 0.56, 0.026, 0.3, { r: 0.01 });
  for (const y of [0.52, 0.66]) {
    b.push()
      .t(0, y, -0.18 - (y - 0.4) * 0.15)
      .rx(-0.15);
    b.box(0, 0, 0, 0.54, 0.09, 0.018, { r: 0.006 });
    b.pop();
  }
  b.box(0, 0.57, 0.44, 0.56, 0.09, 0.3);
  b.push().t(0, 0.68, 0.41).rx(0.12);
  b.box(0, 0, 0, 0.6, 0.022, 0.36, { r: 0.008 });
  b.pop();
  b.box(0, 0.69, 0.61, 0.6, 0.022, 0.07, { r: 0.006 });
  b.use(blk(), '#14141a');
  b.cyl(0.22, 0.712, 0.61, 0.017, 0.017, 0.004, 10);
}
export function schoolroom(c: Ctx) {
  const { w, art, glass } = c,
    { x0, x1, z, y, h } = CLASS,
    W = x1 - x0,
    mid = (x0 + x1) / 2,
    D = z - N0,
    zm = (z + N0) / 2,
    lens = glow('#ffe2b0', 1.7);
  let bulb: THREE.Mesh | null = null;
  // ---- the case itself belongs to the room: you see it from everywhere
  const f0 = FRONT.x - FRONT.w / 2,
    f1 = FRONT.x + FRONT.w / 2;
  c.area(
    'case',
    () => true,
    (b) => {
      b.use(wd(), DARK);
      b.box(mid, 0, zm, W, y - 0.01, D, {});
      b.solid(mid, 0, zm, W, y, D);
      b.col('#8a6a48');
      b.box(mid, y - 0.01, zm, W - 0.06, 0.012, D - 0.06);
      b.col(OAK);
      /* posts, rails, a lintel with a little pride in it */
      for (const x of [x0, f0, f1, x1]) b.box(x, y, z, 0.07, h - y, 0.07, { r: 0.008 });
      b.box(mid, h, z, W + 0.1, 0.16, 0.12, { r: 0.012 });
      b.box(mid, h + 0.16, z + 0.02, W + 0.18, 0.035, 0.2, { r: 0.01 });
      for (const [a, d] of [
        [x0, f0],
        [f1, x1],
      ]) {
        b.box((a + d) / 2, y, z, d - a - 0.07, 0.2, 0.06);
        b.box((a + d) / 2, y + 0.2, z + 0.004, d - a - 0.07, 0.022, 0.075);
      }
      b.box(FRONT.x, y + FRONT.h, z, FRONT.w - 0.07, 0.06, 0.06);
      for (const x of [x0, x1]) {
        b.box(x, y, zm, 0.06, 0.2, D);
        b.box(x, h, zm, 0.08, 0.16, D);
        b.box(x, y, N0 + 0.04, 0.06, h - y, 0.06);
      }
      b.use(pnt(), '#c8bca0');
      b.quad([x0, h + 0.1, N0], [x1, h + 0.1, N0], [x1, h + 0.1, z], [x0, h + 0.1, z]);
      b.use(wd(), DARK);
      b.box(mid, h + 0.12, zm, W, 0.02, D);
      /* glass in the front and at both ends */
      const k = b.cast;
      b.cast = b.recv = false;
      b.use(glass.big);
      for (const [a, d] of [
        [x0, f0],
        [f1, x1],
      ])
        b.pic((a + d) / 2, (y + 0.22 + h) / 2, z, d - a - 0.06, h - y - 0.22);
      b.pic(FRONT.x, (y + FRONT.h + 0.06 + h) / 2, z, FRONT.w - 0.07, h - y - FRONT.h - 0.06);
      b.use(glass.m);
      for (const x of [x0, x1]) b.at(x, 0, zm, PI / 2, () => b.pic(0, (y + 0.2 + h) / 2, 0, D - 0.08, h - y - 0.2));
      b.cast = k;
      b.recv = true;
      for (const [a, d] of [
        [x0, f0],
        [f1, x1],
      ])
        b.solid((a + d) / 2, y, z, d - a, h - y, 0.07, { nocam: true });
      for (const x of [x0, x1]) b.solid(x, y, zm, 0.06, h - y, D, { nocam: true });
      b.solid(FRONT.x, y + FRONT.h, z, FRONT.w, h - y - FRONT.h, 0.07, { nocam: true });
      /* nobody is really six foot tall in here: keep the camera out of the lid */
      X.stands(b, art, 'w:tap', x1 - 0.86, y + 0.28, z + 0.05, 0, 0.16, 0.42);
    },
  );
  // ---- what is in it
  let bell: THREE.Object3D, seat: THREE.Object3D, hold: THREE.Object3D;
  const seen = (p: THREE.Vector3) => p.x < 3.5 || p.z > -0.4;
  c.area('case', seen, (b) => {
    const N = N0 + 0.012;
    b.use(pnt(), '#8fa890');
    b.quad([x0, y, N], [x1, y, N], [x1, 1.02, N], [x0, 1.02, N]);
    b.col('#e4dcc0');
    b.quad([x0, 1.02, N], [x1, 1.02, N], [x1, h, N], [x0, h, N]);
    b.use(wd(), OAK);
    b.box(mid, 1.0, N + 0.012, W - 0.06, 0.045, 0.024);
    /* the slate, a window that somebody has painted, the alphabet or most of it */
    art.hang(b, 'slate', mid - 0.02, 1.6, N + 0.024, 1.92);
    b.use(wd(), OAK);
    const sw = 1.92,
      sh = 1.92 / art.ratio('slate');
    for (const s of [1, -1]) {
      b.box(mid - 0.02, 1.6 + (s * sh) / 2 - 0.022, N + 0.02, sw + 0.09, 0.045, 0.036);
      b.box(mid - 0.02 + (s * sw) / 2, 1.6 - sh / 2, N + 0.02, 0.045, sh, 0.036);
    }
    b.box(mid - 0.02, 1.6 - sh / 2 - 0.05, N + 0.05, sw, 0.02, 0.08);
    b.use(pnt(), '#f0ece0');
    for (const [x, l] of [
      [-0.5, 0.07],
      [-0.38, 0.03],
      [0.62, 0.05],
    ])
      b.box(mid + x, 1.6 - sh / 2 - 0.03, N + 0.055, l, 0.012, 0.012);
    b.use(cloth(), '#4a4a4a');
    b.box(mid + 0.4, 1.6 - sh / 2 - 0.03, N + 0.055, 0.12, 0.03, 0.045, { r: 0.006 });
    art.hang(b, 'sky', x0 + 0.62, 1.62, N + 0.02, 0.62);
    b.use(cloth(), '#b84a34');
    for (const s of [1, -1])
      b.surf(10, 3, (u, v) => [x0 + 0.62 + s * (0.42 - u * 0.17), 2.08 - v * 0.98, N + 0.05 + 0.014 * Math.sin(u * 16 + v)], { flip: s > 0 });
    b.use(wd(), OAK);
    b.box(x0 + 0.62, 2.07, N + 0.05, 1.0, 0.03, 0.03);
    art.hang(b, 'abc', x1 - 0.56, 1.72, N + 0.02, 0.52);
    at(b, x1 - 0.56, 2.14, N + 0.012, 0, () => {
      art.hang(b, 'clock', 0, 0, 0.018, 0.24);
      hands(b, 3, 55, 0.12);
    });
    /* hooks, one cap, one lunch pail */
    b.use(wd(), OAK);
    b.box(x1 - 0.56, 1.2, N + 0.015, 0.8, 0.07, 0.022);
    b.use(chr(), '#8a867c');
    for (let i = 0; i < 4; i++) b.box(x1 - 0.86 + i * 0.2, 1.21, N + 0.05, 0.012, 0.012, 0.06);
    b.use(cloth(), '#3a4a5a');
    b.sphere(x1 - 0.86, 1.15, N + 0.08, 0.07, 0.09, 0.05, 10, 7);
    for (const [i, [x, dz]] of DESKS.entries()) {
      at(b, x, y, dz, 0, oldDesk);
      b.solid(x, y, dz + 0.2, 0.6, 0.72, 0.8, { nocam: true });
      const name = ['w:howard', '', 'w:doreen', 'w:other'][i];
      if (name) {
        /* she calls them by their names */
        const W = i === 3 ? 0.27 : 0.16;
        art.hang(b, name, x, y + 0.628, dz + 0.5915, W);
      }
      if (i !== 1) {
        b.use(pnt(), ['#7a3a2a', '', '#2f5a5a', '#c8a03a'][i]);
        b.push()
          .t(x - 0.05, y + 0.7, dz + 0.42)
          .ry(0.1 - i * 0.12)
          .rx(0.12);
        b.box(0, 0, 0, 0.3, 0.012, 0.21);
        b.col('#efe6cc');
        for (const s of [1, -1]) b.box(s * 0.073, 0.012, 0, 0.142, 0.008, 0.2);
        b.pop();
      }
    }
    // ---- the children
    const HOWARD: Dummy = {
        face: 0,
        h: 1.34,
        sit: 0.42,
        hair: 'part',
        hc: '#6a4a2a',
        top: '#3f5a4a',
        collar: '#e8dfc8',
        bottom: '#4a4038',
        head: [-0.05, 0.08, 0],
        L: [0.13, 0.735, 0.36],
        R: null,
      },
      DOREEN: Dummy = {
        face: 1,
        h: 1.72,
        sit: 0.42,
        hair: 'waves',
        hc: '#a86a34',
        /* not oatmeal and not wine red: those are Wren's, and she sits next to her */
        top: '#8fa5ad',
        collar: '#f0e8d4',
        bottom: '#4c5f78',
        skirt: true,
        lady: true,
        head: [-0.14, 0.62, 0.05],
        L: [0.3, 0.96, 0.24],
        R: [-0.16, 0.74, 0.4],
        aside: 0.1,
      },
      SIS: Dummy = {
        face: 2,
        h: 1.26,
        sit: 0.42,
        hair: 'bob',
        hc: '#b08c54',
        top: '#a87a3c',
        collar: '#f0e8d4',
        bottom: '#6a5240',
        skirt: true,
        head: [0.02, -0.1, 0.07],
        L: [0.12, 0.735, 0.36],
        R: [-0.12, 0.735, 0.36],
      };
    at(b, DESKS[0][0], y, DESKS[0][1], 0, () => dummy(b, art, HOWARD));
    at(b, DESKS[2][0], y, DESKS[2][1], 0, () => dummy(b, art, DOREEN));
    at(b, DESKS[3][0], y, DESKS[3][1], 0, () => dummy(b, art, SIS));
    /* the hand that goes up. A bicycle chain and the motor of a barber's pole */
    const g = (hold = new THREE.Group()),
      q = new Builder(),
      S = shoulder(HOWARD, -1);
    q.cast = false;
    arm(q, new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.012, -0.135, 0.365), -1, HOWARD.h, HOWARD.top, 0);
    q.build(g);
    g.position.set(DESKS[0][0] + S.x, y + S.y, DESKS[0][1] + S.z);
    /* a stove that has never been lit */
    at(b, x0 + 0.36, y, N0 + 0.42, 0, () => {
      b.use(blk(), '#2e2c2a');
      b.lathe(
        0,
        0.1,
        0,
        [
          [0.1, 0],
          [0.17, 0.08],
          [0.19, 0.26],
          [0.14, 0.4],
          [0.11, 0.5],
          [0.15, 0.53],
          [0.15, 0.56],
          [0.001, 0.57],
        ],
        18,
      );
      for (let i = 0; i < 3; i++) b.box(Math.sin(i * 2.1) * 0.12, 0, Math.cos(i * 2.1) * 0.12, 0.04, 0.13, 0.04);
      b.cyl(0, 0.66, -0.05, 0.05, 0.05, h - y - 0.7, 10, { cap: false });
      /* the fire is a paper one */
      b.use(pnt(), '#e8842c');
      b.box(0, 0.24, 0.183, 0.13, 0.1, 0.012);
      b.col('#f0b83c');
      for (const s of [-0.035, 0.005, 0.04]) b.sphere(s, 0.29, 0.192, 0.014, 0.036, 0.004, 6, 5);
    });
    /* a stool for the teacher: chalk, a wax apple */
    at(b, FRONT.x + 0.02, y, N0 + 0.5, 0, () => {
      b.use(wd(), '#8a5a30');
      b.box(0, 0.6, 0, 0.42, 0.028, 0.32, { r: 0.008 });
      for (const s of [1, -1]) for (const t of [1, -1]) b.bar(s * 0.17, 0, t * 0.13, s * 0.15, 0.6, t * 0.11, 0.014, 6);
      b.use(pnt(), '#c03a2a');
      b.sphere(0.12, 0.66, 0.05, 0.034, 0.031, 0.034, 10, 8);
    });
    /* the lamp that hides behind the lintel */
    b.use(pnt(), '#d8d0b8');
    b.box(mid, h - 0.1, z - 0.12, 2.4, 0.05, 0.12);
    const l = new Builder();
    l.use(lens);
    l.box(mid, h - 0.105, z - 0.12, 2.3, 0.006, 0.07);
    bulb = l.build(w.scene).children[0] as THREE.Mesh;
  });
  w.scene.add(hold!);
  hold!.traverse((o: any) => o.isMesh && (o.matrixAutoUpdate = true));
  const small = (f: (b: Builder) => void, x: number, py: number, pz: number, yaw = 0) => {
    const q = new Builder(),
      g = new THREE.Group();
    q.cast = false;
    f(q);
    g.add(q.build());
    g.position.set(x, py, pz);
    g.rotation.y = yaw;
    w.scene.add(g);
    return g;
  };
  bell = small(X.handbell, FRONT.x - 0.1, y + 0.628, N0 + 0.52, 0.4);
  seat = small((b) => X.stands(b, art, 'w:seat', 0, 0.05, 0, 0, 0.35, 0.26), DESKS[1][0], y + 0.7, DESKS[1][1] + 0.4);
  const lamp = w.light(mid + 0.1, h - 0.28, z - 0.42, '#ffd9a4', 7.5, 4.2, { mesh: bulb!, tag: 'case', pri: 1.3 });
  lamp.on = false;
  // ---- the door in the front, and what is written on it
  const door = new SelfDoor(w, FRONT.x, y, z, 0, {
    w: FRONT.w - 0.08,
    h: FRONT.h,
    dir: -1,
    near: 0,
    paint: (b, dw, dh) => {
      b.use(wd(), OAK);
      for (const x of [0.03, dw - 0.03]) b.box(x, 0.004, 0, 0.06, dh - 0.008, 0.04, { r: 0.006 });
      b.box(dw / 2, dh - 0.07, 0, dw - 0.12, 0.066, 0.04);
      b.box(dw / 2, 0.004, 0, dw - 0.12, 0.09, 0.04);
      b.box(dw / 2, 0.52, 0, dw - 0.12, 0.05, 0.044);
      b.col('#7a5030');
      b.box(dw / 2, 0.09, -0.004, dw - 0.12, 0.44, 0.02);
      b.use(chr(), X.BRASS);
      b.sphere(dw - 0.03, 0.95, 0.04, 0.02);
      /* a card at the height of somebody who is not tall herself */
      b.push()
        .t(dw / 2, 0.62, 0.075)
        .rx(-0.72);
      b.use(wd(), DARK);
      b.box(0, -0.105, -0.012, 0.62, 0.21, 0.012);
      b.box(0, -0.115, 0.004, 0.62, 0.014, 0.02);
      art.hang(b, 'w:class', 0, 0, 0.004, 0.58);
      b.pop();
      b.use(glass.big);
      b.pic(dw / 2, (0.57 + dh - 0.07) / 2, 0, dw - 0.12, dh - 0.64);
    },
  });
  door.auto = false;
  door.col.nocam = true;
  // ---- press for school
  const knob = small(
    (b) => {
      b.use(chr(), X.BRASS);
      b.box(0, -0.05, 0, 0.09, 0.1, 0.02, { r: 0.006 });
      b.use(pnt(), '#a8302a');
      b.push().rx(PI / 2);
      b.cyl(0, 0.008, 0, 0.022, 0.02, 0.018, 16);
      b.pop();
      art.hang(b, 'w:button', 0, -0.085, 0.004, 0.2);
    },
    f1,
    1.06,
    z + 0.036,
  );
  let up = 0,
    want = 0,
    left = 0,
    jam = 0;
  const S = {
    door,
    /** the light behind the lintel */
    lamp,
    /** the bell on the teacher's stool. Hide it when somebody has it in her hand */
    bell,
    /** the card on the empty desk */
    seat,
    knob,
    /** where the button is */
    at: new THREE.Vector3(f1, 1.06, z + 0.06),
    /** heads of the plaster children, from left to right as he sees them */
    heads: [DESKS[0], DESKS[2], DESKS[3]].map(([x, dz], i) => new THREE.Vector3(x, y + [1.08, 1.27, 1.03][i], dz + 0.03)),
    /** the light comes on, and Howard has something to say about the sum. For as long as the motor runs */
    press(secs = 40) {
      lamp.on = true;
      want = S.solved ? 0 : 1;
      left = secs;
    },
    off() {
      lamp.on = false;
      want = 0;
      left = 0;
    },
    /** his hand by itself: 0 on the desk, 1 up */
    howard(k: number) {
      want = k;
      left = Math.max(left, 1e3);
    },
    get hand() {
      return up;
    },
    get lit() {
      return lamp.on;
    },
    /** somebody has corrected the sum. The hand goes down, and stays there */
    solve() {
      S.solved = true;
      art.redo('slate', slate(true));
      want = 0;
    },
    solved: c.day === 'after',
  };
  w.ups.push((dt, t) => {
    if (left > 0 && (left -= dt) <= 0) S.off();
    /* it is an old motor. It stops once on the way, and thinks */
    jam = up > 0.42 && up < 0.5 && want > 0 && jam < 0.5 ? jam + dt : up < 0.3 ? 0 : jam;
    if (Math.abs(up - want) > 0.0005 && !(jam > 0 && jam < 0.5 && up > 0.44)) up = damp(up, want, want > up ? 1.7 : 2.4, dt);
    hold!.rotation.x = -(up * 1.86 + (up > 0.95 && left > 0 && lamp.on ? 0.025 * Math.sin(t * 5.1) : 0));
  });
  return S;
}

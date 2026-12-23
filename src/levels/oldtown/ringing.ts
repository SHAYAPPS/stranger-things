// The ringing room, at the foot of the tower, where the rope comes down: the first room of the game and the last one.
// `bell` and `hour` are the same down to the pencil on its string. In `deep` everything of wood has gone up to look for the bell.
import * as THREE from 'three';
import { mat } from '../../gfx/materials';
import type { Builder } from '../../gfx/builder';
import { PI, rng, TAU } from '../../core/util';
import { brass, cloth, iron, matt, paint_, shiny, type Town, wood } from './common';
import { flat, pic, scrawl, sign } from './art';
import { thing } from './carts';
import { hurricane, lanternBody } from './lantern';
import { slope } from './drowned';
import { inside } from './lindqvist';
import './written';
/** the middle of the room, and where its walls are */
export const RING = { x: 0, z: 31.2, w: -2.12, e: 2.12, n: 29.08, s: 33.305 };
const rope = () => mat(null, { rough: 1, key: 'rope' });
/** a crate for lamp glass, standing on its head, so that it is a table */
export function upturned(b: Builder, x: number, y: number, z: number, yaw: number, c = '#b08a58') {
  b.push().t(x, y, z).ry(yaw);
  b.use(matt(), '#1a130d');
  b.box(0, 0.01, 0, 0.56, 0.37, 0.32);
  b.use(wood(), c);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 0.285, 0, sz * 0.165, 0.035, 0.385, 0.035);
  for (let i = 0; i < 3; i++) {
    const h = 0.012 + i * 0.128;
    for (const s of [1, -1]) {
      b.box(0, h, s * 0.189, 0.605, 0.106, 0.013);
      b.box(s * 0.308, h, 0, 0.013, 0.106, 0.365);
    }
  }
  for (let i = 0; i < 4; i++) b.box(0, 0.385, -0.147 + i * 0.098, 0.622, 0.015, 0.09);
  b.push().t(0, 0.2, 0.1962).rz(PI);
  scrawl(b, 'sideup', 0, 0, 0, 0.44, 0.22);
  b.pop();
  b.pop();
}
/** a ladder of ash, its foot at 0,0,0, going up */
export function ladder(b: Builder, L: number, W = 0.4, c = '#a8875a') {
  b.use(wood(), c);
  for (const s of [1, -1]) b.box((s * W) / 2, 0, 0, 0.042, L, 0.072);
  const n = Math.floor((L - 0.3) / 0.3);
  for (let i = 0; i <= n; i++) b.bar(-W / 2, 0.26 + i * 0.3, 0, W / 2, 0.26 + i * 0.3, 0, 0.0145, 7);
}
/** a turned peg, sticking out of the wall behind it (z = 0) and a little up */
const peg = (b: Builder, x: number, y: number) => {
  b.use(wood(), '#7a5232');
  b.push()
    .t(x, y, 0.01)
    .rx(PI / 2 - 0.22);
  b.cyl(0, 0, 0, 0.011, 0.014, 0.075, 8);
  b.sphere(0, 0.08, 0, 0.017, 0.013, 0.017, 10, 6);
  b.pop();
};
/** a man's long coat on a peg at 0,0, the wall at z = 0. `up`: how it hangs when there is water in the room */
export function coat(b: Builder, c = '#39414f', up = 0) {
  const D = up ? -1 : 1,
    m = up ? mat('fabric', { side: THREE.DoubleSide, sway: true, rough: 1, key: 'sheet' }) : cloth();
  b.use(m, c);
  const L = 1.12,
    wd = (v: number) => (v < 0.13 ? 0.1 + (0.4 * v) / 0.13 : 0.5 + 0.12 * (v - 0.13)),
    dp = (v: number) => 0.035 + 0.075 * Math.min(1, v / 0.2) + 0.03 * v;
  const cut = (u: number, v: number) => {
    const a = (u - 0.5) * 2.9,
      f = Math.cos(u * 34 + 0.7) * 0.016 * Math.min(1, v * 2.2) + Math.cos(u * 13) * 0.012 * v;
    return [
      Math.sin(a) * (wd(v) / 2 + f),
      D * -(v * L + 0.055 * Math.sin(a) ** 2 * Math.max(0, 1 - Math.abs(v - 0.13) * 6)),
      0.012 + Math.max(0, Math.cos(a)) * (dp(v) + f),
    ];
  };
  b.surf(26, 16, (u, v) => cut(u, v) as any, { flip: !up, us: 1, vs: 1 });
  // sleeves, empty
  for (const s of [1, -1]) {
    const P = [
      [s * 0.205, -0.15, 0.06],
      [s * 0.262, -0.3, 0.075],
      [s * 0.284, -0.5, 0.07],
      [s * 0.276, -0.74, 0.062],
    ].map(([x, y, z]) => [x + (up ? s * 0.12 * -y : 0), D * y, z + (up ? 0.12 * -y : 0)]);
    b.tube(P, (t: number) => 0.062 - 0.014 * t, 9, true);
  }
  b.use(cloth(), new THREE.Color(c).multiplyScalar(0.72));
  // the collar and the line it is buttoned along
  b.tube(
    [
      [-0.075, D * -0.045, 0.03],
      [-0.05, D * -0.02, 0.07],
      [0, D * -0.05, 0.092],
      [0.05, D * -0.02, 0.07],
      [0.075, D * -0.045, 0.03],
    ],
    0.017,
    7,
    true,
  );
  if (up) return;
  b.bar(0.012, -0.1, 0.108, 0.014, -1.1, 0.148, 0.0045, 4);
  b.use(shiny(), '#1c1a18');
  for (let i = 0; i < 4; i++) b.sphere(0.036, -0.2 - i * 0.17, 0.123 + i * 0.006, 0.012, 0.012, 0.006, 8, 5);
}
/** Wren's satchel, hanging by its strap from a peg at 0,0 */
export function satchel(b: Builder, c = '#8a5a34') {
  const L = matt(),
    dk = new THREE.Color(c).multiplyScalar(0.7);
  b.use(L, dk);
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.012, 0.012, 0.052],
        [s * 0.05, -0.08, 0.05],
        [s * 0.135, -0.33, 0.046],
        [s * 0.152, -0.42, 0.046],
      ],
      0.0085,
      5,
      false,
    );
  b.use(L, c);
  b.box(0, -0.66, 0.055, 0.31, 0.25, 0.08, { r: 0.028 });
  // the flap comes over the top and down in front
  b.surf(
    8,
    8,
    (u, v) => {
      const x = (u - 0.5) * (0.322 - 0.03 * v * v),
        a = Math.min(1, v / 0.36) * (PI / 2);
      return v < 0.36
        ? [x, -0.448 + 0.044 * Math.sin(a) - 0.0, 0.055 + 0.0 + 0.047 * (1 - Math.cos(a)) + (v / 0.36) * 0.003]
        : [x, -0.404 - (v - 0.36) * 0.26 - 0.012 * Math.sin(u * PI), 0.105 + 0.004 * Math.sin(v * 6)];
    },
    { flip: true },
  );
  b.use(L, dk);
  for (const s of [1, -1]) b.box(s * 0.085, -0.62, 0.1085, 0.02, 0.15, 0.006);
  b.use(brass(), '#c8a45a');
  for (const s of [1, -1]) {
    b.box(s * 0.085, -0.575, 0.113, 0.032, 0.007, 0.004);
    b.box(s * 0.085, -0.545, 0.113, 0.032, 0.007, 0.004);
    for (const q of [1, -1]) b.box(s * 0.085 + q * 0.0145, -0.575, 0.113, 0.005, 0.037, 0.004);
  }
}
/** a syrup tin with a wire handle: what a child took her dinner to school in */
export function pail(b: Builder, c = '#a8473a') {
  b.use(iron(), '#8a8a80');
  b.tube(
    [
      [-0.066, -0.115, 0.075],
      [-0.055, -0.05, 0.07],
      [0, 0.004, 0.058],
      [0.055, -0.05, 0.07],
      [0.066, -0.115, 0.075],
    ],
    0.0024,
    5,
    false,
  );
  b.use(shiny(), c);
  b.lathe(
    0,
    -0.262,
    0.075,
    [
      [0.001, 0],
      [0.061, 0],
      [0.065, 0.005],
      [0.063, 0.012],
      [0.063, 0.146],
      [0.066, 0.152],
    ],
    18,
  );
  b.use(shiny(), '#ded2ae');
  b.lathe(
    0,
    -0.262,
    0.075,
    [
      [0.0645, 0.045],
      [0.0645, 0.108],
    ],
    18,
  );
  b.lathe(
    0,
    -0.112,
    0.075,
    [
      [0.067, 0],
      [0.067, 0.012],
      [0.052, 0.018],
      [0.001, 0.02],
    ],
    18,
  );
  b.use(shiny(), c);
  b.sphere(0, -0.09, 0.075, 0.011, 0.008, 0.011, 8, 5);
}
/** a dozen hymn books tied up with string, and where they are going */
export function bundle(b: Builder, x: number, y: number, z: number, yaw: number, seed = 1, tag = true) {
  const r = rng(seed * 7 + 3);
  b.push().t(x, y, z).ry(yaw);
  for (const s of [1, -1])
    for (let i = 0; i < 6; i++) {
      b.push()
        .t(s * 0.071 + r.r(-0.004, 0.004), i * 0.0245, r.r(-0.005, 0.005))
        .ry(r.r(-0.035, 0.035));
      b.use(matt(), r.pick(['#5a2f2c', '#4a2a30', '#6a3a30', '#3e2c34']));
      b.box(0, 0, 0, 0.13, 0.0235, 0.19, { r: 0.003 });
      b.use(matt(), '#e2d6b6');
      b.box(0, 0.0035, 0.0015, 0.1245, 0.0165, 0.1895);
      b.pop();
    }
  const h = 6 * 0.0245;
  b.use(rope(), '#cdb888');
  for (const s of [1, -1]) {
    b.box(s * 0.07, h, 0, 0.0045, 0.0035, 0.197);
    for (const q of [1, -1]) b.box(s * 0.07, 0, q * 0.0985, 0.0045, h + 0.003, 0.0035);
  }
  b.box(0, h + 0.001, 0, 0.279, 0.0035, 0.0045);
  for (const q of [1, -1]) b.box(q * 0.1385, 0, 0, 0.0035, h + 0.003, 0.0045);
  b.sphere(0.07, h + 0.005, 0, 0.011, 0.007, 0.011, 7, 5);
  if (tag) {
    b.push()
      .t(0.02, h * 0.5, 0.104)
      .rz(-0.07)
      .rx(-0.1);
    pic(b, 'uphill', 0, 0, 0, 0.17, 0.085);
    b.pop();
  }
  b.pop();
}
/** somebody has always just swept: a broom with its head at 0,0,0, handle up */
export function besom(b: Builder, L = 1.42) {
  b.use(wood(), '#b89a68');
  b.bar(0, 0.24, 0, 0, L, 0, 0.0125, 7);
  b.use(matt(), '#c8a45c');
  b.push().s(1, 1, 0.36);
  b.lathe(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.165, 0],
      [0.16, 0.03],
      [0.115, 0.17],
      [0.05, 0.29],
      [0.02, 0.33],
    ],
    14,
  );
  b.use(rope(), '#a8473a');
  for (const [h, q] of [
    [0.2, 0.101],
    [0.235, 0.084],
    [0.29, 0.053],
  ])
    b.cyl(0, h, 0, q, q - 0.002, 0.007, 14);
  b.pop();
}
const MAPLE = ['#c8622a', '#d88a34', '#a8442a', '#d8a848', '#8a3a28', '#b87434'];
/** leaves of 1951 in a neat heap */
export function heap(b: Builder, x: number, y: number, z: number, R = 0.24, n = 40, seed = 5) {
  const r = rng(seed);
  b.use(matt(), '#fff');
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r()) * R,
      s = r.r(0.032, 0.055),
      h = Math.max(0.004, 0.075 * (1 - q / R) * r.r(0.3, 1));
    b.col(r.pick(MAPLE));
    b.push()
      .t(x + Math.cos(a) * q, y + h, z + Math.sin(a) * q)
      .ry(r() * TAU)
      .rx(r.r(-0.5, 0.5))
      .rz(r.r(-0.5, 0.5));
    // a leaf is a kite with its corners turned up
    const p = [
      [0, 0.012, -s],
      [s * 0.9, 0.018 * r(), -s * 0.1],
      [0, 0, s],
      [-s * 0.9, 0.018 * r(), -s * 0.1],
    ];
    b.quad(p[2], p[1], p[0], p[3]);
    b.quad(p[3], p[0], p[1], p[2]);
    b.pop();
  }
}
/** boards up to the height of a chair back, with a rail on them. x, z: where the wall begins; n: which way it looks */
function dado(T: Town, b: Builder, x: number, z: number, nx: number, nz: number, L: number, c: string) {
  b.push().t(x, T.y, z).ry(Math.atan2(nx, nz));
  const n = Math.max(1, Math.round(L / 0.142)),
    d = L / n,
    r = rng(Math.round((x + z) * 10) + 99),
    k = new THREE.Color(T.wp(c));
  for (let i = 0; i < n; i++) {
    b.use(paint_(), k.clone().multiplyScalar(r.r(0.92, 1.05)));
    b.box((i + 0.5) * d, 0.12, 0.008, d - 0.007, 0.9, 0.016);
  }
  b.use(paint_(), k.clone().multiplyScalar(0.55));
  b.box(L / 2, 0.12, 0.003, L, 0.9, 0.005);
  b.use(paint_(), k.clone().multiplyScalar(1.08));
  b.box(L / 2, 1.02, 0.018, L, 0.034, 0.038);
  b.box(L / 2, 0.998, 0.012, L, 0.024, 0.026);
  b.pop();
}
/** the opening in the ceiling and everything round it. `y`: the underside of the boards */
function trap(T: Town, b: Builder, y: number) {
  const w0 = 0.45,
    z0 = 30.6,
    z1 = 31.6,
    tm = T.wp('#6a4c30');
  b.use(wood(), tm);
  // the beams that carry the floor above, and the two short ones that carry the hole
  for (const z of [29.75, z0 - 0.06, z1 + 0.06, 32.5]) b.box(0, y - 0.15, z, 4.24, 0.15, 0.115);
  for (const s of [1, -1]) b.box(s * (w0 + 0.055), y - 0.13, (z0 + z1) / 2, 0.1, 0.13, z1 - z0);
  // the trapdoor hangs open, with a bite out of it where the rope goes when it is shut
  b.push()
    .t(w0 + 0.002, y - 0.035, (z0 + z1) / 2)
    .rz(0.09);
  b.use(mat('plank'), T.wp('#a07c50'));
  for (const s of [1, -1]) b.box(-0.018, -0.86, s * 0.315, 0.026, 0.86, 0.29);
  b.box(-0.018, -0.72, 0, 0.026, 0.72, 0.33);
  b.use(wood(), tm);
  for (const h of [-0.2, -0.62]) b.box(-0.044, h, 0, 0.026, 0.09, 0.86);
  b.use(iron(), '#3c3a36');
  for (const s of [1, -1]) {
    b.box(-0.036, -0.3, s * 0.3, 0.008, 0.31, 0.032);
    b.cyl(-0.012, -0.002, s * 0.3 - 0.0, 0.013, 0.013, 0.03, 8);
  }
  b.pop();
  // two hooks for the ladder, on the side it is put up from
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.17, y - 0.02, z0 - 0.118],
        [s * 0.17, y - 0.03, z0 - 0.17],
        [s * 0.17, y - 0.09, z0 - 0.185],
        [s * 0.17, y - 0.1, z0 - 0.15],
      ],
      0.008,
      6,
      false,
    );
}
export function ringing(T: Town, H: number) {
  const { w, v, y, wp } = T,
    adrift = v === 'deep',
    later = T.deep,
    { w: W, e: E_, n: N_, s: S_ } = RING;
  // the lamp on the crate: the first light of the game that is a real one
  inside(T, 0, 31.2, 30, (b) => {
    const pl = mat('plaster'),
      green = '#6f8676';
    // the south wall was the outside of the nave once, before there was a tower. Somebody plastered it, down to the arch.
    // One-sided: a camera has stood inside this wall since the first day
    b.use(pl, wp('#d8d2c0'));
    const skin = (x0: number, x1: number, y0: number, y1: number) => b.quad([x1, y0, S_], [x0, y0, S_], [x0, y1, S_], [x1, y1, S_]);
    skin(0.99, 2.13, y, y + H);
    skin(-2.13, -0.99, y, y + H);
    skin(-0.99, 0.99, y + 2.68, y + H);
    dado(T, b, W, S_, 1, 0, S_ - N_, green);
    dado(T, b, E_, N_, -1, 0, S_ - N_, green);
    dado(T, b, W, N_, 0, 1, 1.16, green);
    dado(T, b, 0.96, N_, 0, 1, 1.16, green);
    dado(T, b, E_, S_, 0, -1, 1.11, green);
    dado(T, b, -1.01, S_, 0, -1, 1.11, green);
    trap(T, b, y + H);
    flat(b, 'worn', 0, y + 0.004, 30.68, 0.86, 0.86, 0);
    // the board of the ringers, on the west wall, where the lamp shines up at it
    b.push()
      .t(W, y + 1.86, 29.78)
      .ry(PI / 2);
    b.use(wood(), wp('#4a3220'));
    b.box(0, -0.8, 0.02, 1.12, 1.6, 0.04);
    for (const s of [1, -1]) {
      b.box(s * 0.545, -0.8, 0.045, 0.05, 1.6, 0.03, { r: 0.008 });
      b.box(0, s > 0 ? 0.755 : -0.805, 0.045, 1.14, 0.05, 0.034, { r: 0.008 });
    }
    b.box(0, 0.8, 0.035, 1.2, 0.045, 0.085, { r: 0.012 });
    b.prism(
      [
        [-0.56, 0.845],
        [0.56, 0.845],
        [0.12, 1.02],
        [-0.12, 1.02],
      ],
      0.012,
      0.045,
    );
    pic(b, 'ringers', 0, -0.0, 0.0425, 1.04, 1.5);
    b.pop();
    // the rules of the rope
    b.push().t(-1.53, y + 1.72, N_);
    b.use(wood(), wp('#3a2a1c'));
    b.box(0, -0.3, 0.01, 0.48, 0.6, 0.02);
    pic(b, 'notice', 0, 0, 0.0215, 0.43, 0.54);
    b.use(iron(), '#77736a');
    b.bar(-0.1, 0.3, 0.012, 0, 0.42, 0.012, 0.0018, 4);
    b.bar(0.1, 0.3, 0.012, 0, 0.42, 0.012, 0.0018, 4);
    b.sphere(0, 0.42, 0.012, 0.008, 0.008, 0.008, 6, 4);
    b.pop();
    // how many were still here, every night, after the bell
    b.push().t(1.5, y, S_).ry(PI);
    scrawl(b, later ? 'tally2' : 'tally', 0, 1.62, 0.005, 0.82, later ? 1.107 : 1.025);
    b.use(iron(), '#8a867a');
    b.sphere(-0.47, 1.94, 0.012, 0.006, 0.006, 0.01, 6, 4);
    b.use(matt(), '#a83a2c');
    b.tube(
      [
        [-0.47, 1.94, 0.016],
        [-0.474, 1.75, 0.014],
        [-0.468, 1.52, 0.013],
      ],
      0.0022,
      4,
      false,
    );
    b.use(matt(), '#d8a63c');
    b.bar(-0.468, 1.525, 0.013, -0.464, 1.415, 0.012, 0.0045, 6);
    b.use(matt(), '#e6cfa4');
    b.cyl(-0.4635, 1.4, 0.012, 0.0012, 0.0045, 0.015, 6);
    b.pop();
    // pegs: his, and lower down hers
    b.push()
      .t(E_, y, 32.02)
      .ry(-PI / 2);
    b.use(wood(), wp('#8a6440'));
    b.box(0, 1.74, 0.012, 0.52, 0.09, 0.024, { r: 0.006 });
    for (const s of [-0.13, 0.13]) peg(b, s, 1.785);
    pic(b, 'l_da', 0, 1.875, 0.004, 0.125, 0.047);
    b.push().t(-0.13, 1.79, 0.052);
    if (!adrift) coat(b);
    else coat(b, '#39414f', 1);
    b.pop();
    // a cap on the other one
    b.push().t(0.13, 1.77, 0.075).rx(-0.5);
    b.use(cloth(), '#5a5044');
    b.sphere(0, 0, 0, 0.115, 0.055, 0.105, 14, 7);
    b.push().t(0, -0.03, 0.09).rx(0.25);
    b.cyl(0, 0, 0, 0.085, 0.082, 0.009, 12);
    b.pop();
    b.pop();
    b.pop();
    b.push()
      .t(E_, y, 32.66)
      .ry(-PI / 2);
    b.use(wood(), wp('#8a6440'));
    b.box(0, 1.27, 0.012, 0.56, 0.08, 0.024, { r: 0.006 });
    for (const s of [-0.14, 0.16]) peg(b, s, 1.31);
    pic(b, 'l_wren', 0.0, 1.395, 0.004, 0.125, 0.047);
    b.push().t(-0.14, 1.318, 0.0);
    satchel(b);
    b.pop();
    b.push().t(0.16, 1.318, 0.0);
    pail(b);
    b.pop();
    b.pop();
    // a spare rope
    b.use(rope(), '#c8b48a');
    b.push()
      .t(W, y + 1.62, 32.84)
      .ry(PI / 2);
    peg(b, 0, 0);
    b.use(rope(), '#c8b48a');
    for (let i = 0; i < 5; i++) {
      const p: number[][] = [],
        rr = 0.15 + 0.006 * i,
        o = 0.016 + i * 0.013;
      for (let j = 0; j <= 18; j++) {
        const a = (j / 18) * TAU;
        p.push([Math.sin(a) * rr * 0.72, -rr + 0.02 + Math.cos(a) * rr, o + 0.004 * Math.sin(a * 2 + i)]);
      }
      b.tube(p, 0.0095, 6, false);
    }
    b.pop();
    // what stands on the floor
    if (!adrift) standing(T, b);
    else risen(T, b, H);
    // the hymn books are packed and tied. Nobody has come for them
    bundle(b, -1.24, y, 33.1, PI + 0.06, 1);
    bundle(b, -1.6, y, 33.1, PI - 0.08, 2);
    bundle(b, -1.4, y + 0.156, 33.11, PI + 0.22, 3);
    w.phys.box(-1.42, 33.12, 0.7, 0.24, y, y + 0.3, 0, { nocam: true });
  });
  // the lamp: on its crate, or, in the drowned town, where it came down
  if (v === 'bell' || v === 'hour') {
    w.obj.lantern = hurricane(w, [-1.79, y + 0.4, 29.42, 0.5], { i: v === 'bell' ? 8 : 7, r: 7, pri: 1.4, moths: true, tag: 'lantern' });
    w.mark('ringers', -1.54, 29.44, 0.6, y + 0.4);
  } else if (v === 'flood') {
    w.obj.lantern = hurricane(w, [-1.79, y + 0.4, 29.42, 0.5], { on: false, i: 7, r: 7, tag: 'lantern' });
    w.mark('ringers', -1.54, 29.44, 0.6, y + 0.4);
  } else w.mark('ringers', -1.5, 29.5, 0.6, y);
}
/** crate, chair, box, broom, ladder, where they belong */
function standing(T: Town, b: Builder) {
  const { w, y, wp } = T;
  upturned(b, -1.68, y, 29.42, 0.1);
  w.phys.box(-1.68, 29.42, 0.62, 0.38, y, y + 0.4, 0.1, { nocam: true });
  // the chair for whoever comes to listen. Ringers do not use it
  thing(b, 'chair', 1.52, y, 33.0, PI + 0.2, 0, wp('#7a4f2e'));
  b.push()
    .t(1.52, y + 0.476, 33.0)
    .ry(PI + 0.2);
  b.use(cloth(), '#b0543c');
  b.box(0, 0, 0.012, 0.37, 0.055, 0.35, { r: 0.026 });
  b.use(cloth(), '#d8b45a');
  b.sphere(0, 0.055, 0.012, 0.014, 0.006, 0.014, 8, 4);
  b.pop();
  w.phys.box(1.52, 33.0, 0.42, 0.42, y, y + 0.9, 0.2, { nocam: true });
  // hers, to stand on
  b.push()
    .t(-1.9, y, 31.25)
    .ry(PI / 2);
  b.use(wood(), wp('#a37a4a'));
  for (let i = 0; i < 3; i++) b.box(0, 0.145, -0.112 + i * 0.112, 0.54, 0.018, 0.106);
  b.box(0, 0, 0.152, 0.52, 0.145, 0.016);
  b.box(0, 0, -0.152, 0.52, 0.145, 0.016);
  for (const s of [1, -1]) b.box(s * 0.252, 0, 0, 0.016, 0.145, 0.29);
  scrawl(b, 'box', 0.02, 0.074, 0.1605, 0.26, 0.13);
  b.pop();
  w.phys.box(-1.9, 31.25, 0.34, 0.54, y, y + 0.163, 0, { nocam: true });
  b.push()
    .t(-1.86, y + 0.004, 32.36)
    .rz(0.105)
    .rx(0.1)
    .ry(0.7);
  besom(b);
  b.pop();
  heap(b, -1.72, y, 32.76, 0.2, 44);
  b.push().t(1.62, y, 29.6).rx(-0.094);
  ladder(b, 4.42);
  b.pop();
  w.phys.box(1.62, 29.5, 0.46, 0.2, y, y + 2, 0, { nocam: true });
}
/** the same things thirty-five years later: whatever is made of wood has gone up, and waits under the bell */
function risen(T: Town, b: Builder, H: number) {
  const { y, wp } = T,
    top = y + H - 0.15;
  b.push()
    .t(-1.2, top - 0.02, 30.1)
    .rx(PI + 0.05)
    .ry(0.7);
  upturned(b, 0, 0, 0, 0);
  b.pop();
  b.push()
    .t(1.35, top + 0.06, 32.1)
    .rx(PI - 0.12)
    .rz(0.1)
    .ry(1.1);
  thing(b, 'chair', 0, 0, 0, 0, 0, wp('#7a4f2e'));
  b.pop();
  b.push()
    .t(-1.5, top - 0.02, 32.0)
    .rx(PI)
    .ry(0.4);
  b.use(wood(), wp('#a37a4a'));
  for (let i = 0; i < 3; i++) b.box(0, 0.145, -0.112 + i * 0.112, 0.54, 0.018, 0.106);
  for (const s of [1, -1]) b.box(0, 0, s * 0.152, 0.52, 0.145, 0.016);
  b.pop();
  b.push()
    .t(1.35, top - 0.05, 29.3)
    .rx(PI / 2)
    .rz(0.12);
  ladder(b, 3.7);
  b.pop();
  b.push()
    .t(-0.95, top - 0.03, 32.95)
    .ry(2.0)
    .rx(PI / 2);
  besom(b);
  b.pop();
  // iron stays where it falls. Somebody has swept round it ever since
  b.push()
    .t(-1.72, y + 0.062, 29.62)
    .ry(1.1)
    .rx(PI / 2 - 0.12);
  lanternBody(b);
  b.pop();
  slope(b, y, -2.12, 30.3, -2.12, 29.08, 1, 0, 0.14, 0.45, 41);
  slope(b, y, 2.12, 33.3, 2.12, 32.2, -1, 0, 0.16, 0.5, 42);
}

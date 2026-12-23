// Lantern Night: two hundred and fifty paper lanterns with the names of the drowned houses on them, six stalls, a photo booth, a film on the
// wall of the town hall, a stage. Laid over Main Street when the town is built as 'fest'. The people come from `play/folk/lantern.ts`.
//
// The lane in the middle (z -13.5 to -10.5) stays free: people walk there, and in `quarter-moon` they run.
import { timber } from '../kit/shade';
import * as THREE from 'three';
import { mat, glow, U } from '../gfx/materials';
import * as X from '../kit/ext';
import { board, cut, fit, F, paint, stick } from '../kit/signs';
import { bottles, crate, price, small } from '../kit/street';
import { KERB, LAMPS, type Town } from './town/plan';
import type { LightDef } from '../core/world';
import { canvas, lerp, PI, rng, TAU, V } from '../core/util';
/** one lantern for every house the lake took, in the order of the old plat map (the same list as Lorraine Whitlock's) */
export const DROWNED = [
  ...['Aho', 'Aalto', 'Anttila', 'Arsenault', 'Beaudry', 'Bertoldi', 'Brandt', 'Cadotte', 'Calloway', 'Chenoweth'],
  ...['Dunn', 'Enstrom', 'Fontaine', 'Grgurich', 'Hale', 'Halvorsen', 'Harju', 'Heikkinen', 'Hosking', 'Jokela'],
  ...['Kallio', 'Kivela', 'Koski', 'Laine', 'Lindqvist', 'Loonsfoot', 'Lund', 'Maki', 'Mattson', 'Nankervis'],
  ...['Niemi', 'Oja', 'Peltier', 'Pelto', 'Penhale', 'Rautio', 'Rossetti', 'Tervo', 'Toivonen', 'Virtanen'],
];
const PA = () => mat(null, { rough: 0.62, key: 'wpaint' });
const iron = () => mat('metal', { rough: 0.7 });
const wire = () => mat(null, { rough: 0.8, key: 'wire' });
const cloth = () => mat('fabric', { side: THREE.DoubleSide, rough: 0.95 });
const CX = 8,
  CY = 5;
let sheet: THREE.Material | null = null;
/** every name on a lantern, front and back, brushed on by whoever had the brush */
const paper = () => {
  if (sheet) return sheet;
  const W = 256,
    H = 128,
    [c, g] = canvas(CX * W, CY * H),
    r = rng(1951);
  DROWNED.forEach((n, i) => {
    const x = (i % CX) * W,
      y = Math.floor(i / CX) * H;
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    g.translate(x, y);
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#d9782a');
    q.addColorStop(0.22, '#f0a850');
    q.addColorStop(0.5, '#ffdc9c');
    q.addColorStop(1, '#c4581c');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(90,36,10,.3)';
    for (let k = 0; k < 7; k++) g.fillRect(0, (k * H) / 7, W, 2);
    for (const s of [0.25, 0.75]) {
      g.save();
      g.translate(W * s, H * 0.53);
      g.rotate(r.r(-0.07, 0.07));
      g.fillStyle = 'rgba(70,24,10,.92)';
      fit(g, n, 0, 0, W * 0.3, 38, F.mk);
      g.restore();
    }
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = glow('#fff', 1.7, { map: t }),
    was = m.onBeforeCompile,
    key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, R) => {
    was.call(m, s, R);
    s.uniforms.uTime = U.uTime;
    s.vertexShader = ('attribute vec2 aCell;\n' + (/uniform float uTime/.test(s.vertexShader) ? '' : 'uniform float uTime;\n') + s.vertexShader)
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv=(vMapUv+aCell)/vec2(${CX}.,${CY}.);`)
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed=position;{float t=uTime*1.35+dot(aCell,vec2(1.7,2.9))+instanceMatrix[3].x*.9;transformed.xz+=(.42-position.y)*vec2(.1*sin(t),.05*sin(t*1.3));}`,
      );
  };
  m.customProgramCacheKey = () => key.call(m) + 'lanterns';
  return (sheet = m);
};
export function festival(T: Town) {
  const { w } = T;
  lanterns(T);
  stalls(T);
  photobooth(T);
  film(T);
  stage(T);
  warmth(T);
  /* where the light stops, and where the road is closed */
  w.mark('remote', -50, -12.6, PI / 2, 0.03)
    .mark('stage', 60, -12, PI / 2, 0.03)
    .mark('westend', -61, -12, PI / 2, 0.03)
    .mark('barrier', -61.6, -15.2, -PI / 2, 0.03)
    .mark('darkend', -59.4, -18.6, 0.6, 0.14);
  for (const z of [-15.6, -8.4]) X.barricade(T.b, -62.8, 0.03, z, PI / 2, 'Road closed');
  for (const z of [-15.7, -8.3]) X.barricade(T.b, 77.4, 0.03, z, -PI / 2, 'Road closed');
  /* doors that stay open when the lights go out */
  [
    [-30.2, -19.2, 0],
    [-7.7, -4.8, PI],
    [-41.8, -4.8, PI],
    [34, -19.2, 0],
  ].forEach(([x, z, yaw], i) => w.mark('doorway' + (i + 1), x, z, yaw, 0.14));
}

// ---------------------------------------------------------------- the lanterns
function lanterns(T: Town) {
  const { w, b, G } = T,
    r = rng(35),
    geo = new THREE.LatheGeometry(
      [
        [0.05, -0.2],
        [0.126, -0.165],
        [0.178, -0.088],
        [0.19, 0],
        [0.178, 0.088],
        [0.126, 0.165],
        [0.05, 0.2],
      ].map((p) => new THREE.Vector2(p[0], p[1])),
      12,
    ),
    pos: THREE.Vector3[] = [],
    who: number[] = [],
    yaw: number[] = [],
    size: number[] = [];
  const hang = (x: number, y: number, z: number, n: number, a: number, s: number) => {
    pos.push(V(x, y, z));
    who.push(n);
    yaw.push(a);
    size.push(s);
  };
  b.use(wire(), '#1c1712');
  const cs = b.cast;
  b.cast = false;
  let k = 0;
  /* over the street: twenty-one strings of ten */
  for (let i = 0; i < 21; i++) {
    const x = -58 + i * 5.4,
      sag: LightDef[] = [];
    let mid: LightDef | null = null;
    if (i % 2 === 0) {
      mid = w.light(x, 3.4, -12 + (i % 4 ? 2.6 : -2.6), '#ffb060', 46, 14, { tag: 'lantern', fl: 'fire', pri: 0.9 });
      sag.push(mid);
    }
    const p: number[][] = [];
    for (let j = 0; j <= 11; j++) {
      const t = j / 11,
        z = lerp(-20, -4, t),
        y = 5.1 - 1.15 * 4 * t * (1 - t) + 0.2 * Math.sin(i * 2.1);
      p.push([x + 0.6 * Math.sin(i), y, z]);
      /* the name looks up or down the street, so that you read it as you walk */
      if (j > 0 && j < 11) hang(x + 0.6 * Math.sin(i), y - 0.27, z, (k++ * 7) % 40, (r() < 0.5 ? 0 : PI) + r.r(-0.35, 0.35), r.r(0.8, 1.15));
    }
    b.tube(p, 0.009, 3, false);
    if (mid) G.halo(mid, V(x, 4.0, -12), 9, '#ff9a48', 0.2).pool(mid, V(x, 0.06, -12), 12, '#ffa850', 0.2);
  }
  /* The row: one for each house, at a height where you can read them, along the curb in front of the town hall. There is a gap in it */
  const A = 47.2,
    B = 66.2;
  const rowL = [0, 1].map((i) => w.light(lerp(A, B, 0.25 + i * 0.5), 2.3, -17.6, '#ffb868', 15, 8, { tag: 'lantern', fl: 'fire', pri: 0.8 }));
  for (const [q, z] of [-17.0, -18.95].entries()) {
    b.use(timber(), '#6a5a44');
    for (let i = 0; i <= 4; i++) {
      const x = lerp(A, B, i / 4);
      if (q && i === 2) continue;
      b.cyl(x, 0.14, z, 0.045, 0.035, 2.86, 6, { solid: { nocam: true } });
    }
    b.use(wire(), '#1c1712');
    for (let i = 0; i < 4; i++)
      b.tube(
        [0, 0.25, 0.5, 0.75, 1].map((t) => [lerp(A, B, (i + t) / 4), 2.96 - 0.1 * 4 * t * (1 - t), z]),
        0.008,
        3,
        false,
      );
    for (let i = 0; i < 20; i++) {
      const n = q * 20 + i,
        t = (i + 0.5) / 20,
        f = (t * 4) % 1,
        x = lerp(A, B, t),
        y = 2.96 - 0.4 * f * (1 - f) - 0.27;
      if (DROWNED[n] === 'Calloway') {
        w.obj.gap = V(x, y, z);
        small(b, () => {
          b.push().t(x, y + 0.1, z);
          price(b, 'Calloway:|by the door,|as always', 0, 0, 0.01, 0.3, 0.24);
          b.ry(PI);
          price(b, 'Calloway:|by the door,|as always', 0, 0, 0.01, 0.3, 0.24);
          b.pop();
          b.use(wire(), '#1c1712');
        });
        continue;
      }
      hang(x, y, z, n, PI / 2, 1);
    }
  }
  /* and this one has hung on the same hook, by the same door, for thirty-five years: older paper, darker, and it is always lit first */
  b.use(iron(), '#2a2e2c');
  b.tube([[58.6, 3.0, -21.02], [58.6, 3.06, -20.7], [58.6, 2.96, -20.5]], 0.016, 5); // prettier-ignore
  hang(58.6, 2.68, -20.5, 8, PI / 2, 1.15);
  w.obj.calloway = V(58.6, 2.68, -20.5);
  w.mark('calloway', 58.6, -19.4, PI).mark('row', A - 0.6, -17.9, PI / 2, 0.14);
  b.cast = cs;
  const n = pos.length,
    im = new THREE.InstancedMesh(geo, paper(), n),
    o = new THREE.Object3D(),
    c = new THREE.Color(),
    cell = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    o.position.copy(pos[i]);
    o.rotation.y = yaw[i];
    o.scale.setScalar(size[i]);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, c.set(i === n - 1 ? '#d8a070' : r.pick(['#ffffff', '#ffd8a8', '#ffc0a0', '#fff0c8'])));
    cell[i * 2] = who[i] % CX;
    cell[i * 2 + 1] = CY - 1 - Math.floor(who[i] / CX);
  }
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.name = 'lanterns';
  w.scene.add(im);
  w.obj.lanterns = im;
  w.obj.lanternPos = pos;
  /** the numbers of the lanterns with this name: the one in the row (or on the hook) first */
  w.obj.lanternsOf = (name: string) => {
    const q = DROWNED.indexOf(name),
      a = who.flatMap((k, i) => (k === q ? [i] : []));
    return a.reverse();
  };
  w.obj.lanternL = w.lights.filter((l) => l.tag === 'lantern' && l.r === 14);
  void rowL;
}

// ---------------------------------------------------------------- stalls
type Goods = (T: Town, l: LightDef) => void;
function stalls(T: Town) {
  const { w, b, G } = T;
  const stall = (id: string, x: number, z: number, yaw: number, nm: string, sub: string, c1: string, c2: string, goods: Goods) => {
    b.push().t(x, 0.03, z).ry(yaw);
    const l = w.light(0, 2, 0.4, '#ffb868', 13, 6, { tag: 'lantern', fl: 'fire' });
    b.use(timber(), '#8a6a4a');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 1.35, 0, sz * 0.75, 0.07, 2.3 + (sz > 0 ? 0 : 0.35), 0.07, { rot: true });
    b.use(timber(), '#a8845c');
    b.box(0, 0.88, 0.62, 2.7, 0.05, 0.6);
    for (let i = 0; i < 9; i++) b.box(-1.2 + i * 0.3, 0.06, 0.86, 0.27, 0.8, 0.02, { rot: true });
    b.use(cloth());
    for (let i = 0; i < 8; i++) {
      b.col(i % 2 ? c1 : c2);
      const a = -1.45 + i * 0.3625,
        e = a + 0.3625,
        m = (a + e) / 2;
      b.quad([a, 2.25, 1.05], [e, 2.25, 1.05], [e, 2.72, -0.8], [a, 2.72, -0.8]);
      /* a scalloped edge */
      b.quad([a, 2.1, 1.06], [m, 2.02, 1.065], [m, 2.25, 1.055], [a, 2.25, 1.05]);
      b.quad([m, 2.02, 1.065], [e, 2.1, 1.06], [e, 2.25, 1.05], [m, 2.25, 1.055]);
    }
    b.col(c1).quad([-1.35, 0.1, -0.78], [1.35, 0.1, -0.78], [1.35, 2.6, -0.78], [-1.35, 2.6, -0.78]);
    board(b, 0, 2.52, 1.1, 2.2, 0.46, nm, { bg: '#efe2c4', fg: '#2a2217', font: F.cap, frame: c1, sub });
    /* a row of bulbs under the edge, and one good lamp inside */
    G.panel(l, b, '#ffd28a', 5, (q) => {
      for (let i = 0; i < 9; i++) q.sphere(-1.36 + i * 0.34, 2.0 + 0.02 * (i % 2), 1.02, 0.032, 0.04, 0.032, 5, 3);
      q.sphere(0, 2.34, 0.2, 0.06, 0.08, 0.06, 7, 5);
    }, { off: 0.15 }); // prettier-ignore
    G.halo(l, [0, 2.1, 0.9], 3.6, '#ff9c4a', 0.4).pool(l, [0, 0.06, 1.3], 5.5, '#ffa850', 0.32);
    b.solid(0, 0, 0.62, 2.7, 1.0, 0.62, { nocam: true });
    for (const s of [1, -1]) b.solid(s * 1.35, 0, 0, 0.1, 1.4, 1.5, { nocam: true });
    small(b, () => goods(T, l));
    const k = b.world(0, 0, -0.25),
      p = b.world(-0.35, 0, 1.45),
      q = b.world(0.55, 0, 1.55);
    w.mark(id + '.keep', k.x, k.z, yaw, 0.03)
      .mark(id + '.line1', p.x, p.z, yaw + PI, 0.03)
      .mark(id + '.line2', q.x, q.z, yaw + PI, 0.03);
    b.pop();
  };
  stall('cider', -42, -14.9, 0.05, 'Hot cider', 'Capt. Lund · 25¢ · bring your own mug', '#8c2f24', '#efe2c4', cider);
  stall('pasties', -30, -9.0, PI - 0.05, 'Pasties', 'one kind. the right kind', '#2f5a5a', '#efe2c4', pasties);
  stall('rings', -14, -15, 0, 'Ring toss', 'three for a quarter', '#d9a03a', '#efe2c4', rings);
  stall('donuts', 2, -9.0, PI, 'Donuts', 'two hundred. ask her tomorrow', '#7a3a4a', '#efe2c4', donuts);
  stall('lanterns', 16, -15, 0.04, 'Paper lanterns', 'write somebody’s name on it', '#c8502f', '#efe2c4', lanternStall);
  stall('boats', 30.5, -9.0, PI + 0.03, 'Paper boats', 'folded while you wait', '#3a5a8a', '#efe2c4', boats);
  /* the bench beside the cider, for a man with a lamp in a shoebox */
  X.bench(b, -45.2, 0.03, -15.3, 0.25);
  w.mark('cider.bench', -45.2, -15.2, 0.25, 0.03);
}
const Y = 0.93;
const cider: Goods = ({ b, w }) => {
  /* a copper kettle that has been in the family longer than the boat */
  b.use(mat(null, { rough: 0.32, metal: 0.7, key: 'copper' }), '#c87a48');
  b.lathe(-0.7, Y + 0.08, 0.55, [[0.001, 0], [0.2, 0.02], [0.27, 0.14], [0.27, 0.3], [0.24, 0.36], [0.22, 0.345], [0.24, 0.28], [0.001, 0.27]], 16); // prettier-ignore
  b.tube([[-0.97, Y + 0.36, 0.55], [-0.94, Y + 0.6, 0.55], [-0.7, Y + 0.7, 0.55], [-0.46, Y + 0.6, 0.55], [-0.43, Y + 0.36, 0.55]], 0.012, 5); // prettier-ignore
  b.use(iron(), '#2a2e2c').cyl(-0.7, Y, 0.55, 0.2, 0.22, 0.08, 10);
  (w.obj.steam ||= []).push(b.world(-0.7, Y + 0.42, 0.55));
  b.use(PA());
  for (let i = 0; i < 9; i++) {
    const x = -0.1 + (i % 5) * 0.15,
      z = 0.48 + Math.floor(i / 5) * 0.17;
    b.col(['#e8e4d8', '#3f6a8a', '#e8e4d8', '#a8342c', '#4a6a4a'][(i * 3) % 5]).cyl(x, Y, z, 0.038, 0.042, 0.09, 9);
    b.tube([[x + 0.038, Y + 0.075, z], [x + 0.068, Y + 0.06, z], [x + 0.04, Y + 0.02, z]], 0.006, 4); // prettier-ignore
  }
  b.use(timber(), '#6a4a2c');
  for (const s of [1, -1]) b.box(0.9 + s * 0.15, Y, 0.46, 0.05, 0.07, 0.26);
  b.push()
    .t(0.9, Y + 0.215, 0.46)
    .rz(PI / 2);
  b.use(timber(), '#9a6a3e');
  b.lathe(0, -0.27, 0, [[0.001, 0.02], [0.115, 0.02], [0.12, 0], [0.155, 0.13], [0.165, 0.27], [0.155, 0.41], [0.12, 0.54], [0.115, 0.52], [0.001, 0.52]], 14); // prettier-ignore
  b.use(iron(), '#4a4e4c');
  for (const [q, R] of [[-0.225, 0.137], [-0.12, 0.159], [0.12, 0.159], [0.225, 0.137]]) b.cyl(0, q - 0.014, 0, R, R, 0.028, 14, { cap: false }); // prettier-ignore
  b.pop();
  /* the tap, and the cup that catches what it loses */
  b.use(iron(), '#c8a45a').bar(0.63, Y + 0.13, 0.46, 0.55, Y + 0.13, 0.46, 0.014, 5);
  b.bar(0.57, Y + 0.09, 0.46, 0.57, Y + 0.19, 0.46, 0.01, 5);
  b.use(PA(), '#3f6a8a').cyl(0.57, Y, 0.46, 0.03, 0.035, 0.07, 8);
  crate(b, 1.85, 0.0, 0.5, 0.15, 'apples', 11);
  crate(b, -1.0, 0.0, -0.3, 0, 'apples', 12);
};
const pasties: Goods = ({ b }) => {
  for (const [x, n] of [
    [-0.75, 9],
    [0.1, 6],
    [0.9, 3],
  ]) {
    // prettier-ignore
    b.use(iron(), '#8a8f8c').box(x, Y, 0.62, 0.72, 0.02, 0.46, { r: 0.006 });
    b.use(PA());
    for (let i = 0; i < n; i++) {
      /* a half moon with a crimped edge, handed over the counter in a napkin */
      const X0 = x - 0.23 + (i % 3) * 0.23,
        Z = 0.49 + Math.floor(i / 3) * 0.14;
      b.col(['#d9a45c', '#cc9148', '#e0b070'][i % 3]).sphere(X0, Y + 0.035, Z, 0.1, 0.045, 0.058, 8, 5);
      b.col('#c08238').tube([[X0 - 0.09, Y + 0.05, Z], [X0 - 0.04, Y + 0.082, Z], [X0 + 0.04, Y + 0.082, Z], [X0 + 0.09, Y + 0.05, Z]], 0.012, 5); // prettier-ignore
    }
  }
  small(b, () => price(b, 'Pasty $1.45|with rutabaga.|Do not start.', 0, 0.62, 0.875, 0.7, 0.42));
};
const rings: Goods = ({ b, w }) => {
  /* pegs on a sloping board, and what you can win: a loon, a loon, a bear, a loon */
  b.use(timber(), '#c8a46a').push().t(0, 0.95, 0.0).rx(0.35);
  b.box(0, 0, -0.05, 2.0, 0.04, 0.95);
  b.use(PA());
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++) {
      b.col(['#c8402c', '#e8dcc0', '#3f6a8a'][i]).cyl(-0.8 + j * 0.4, 0.04, -0.4 + i * 0.32, 0.024, 0.018, 0.17, 7);
    }
  b.col('#e8c24a');
  for (const [x, z] of [[-0.4, -0.08], [0.42, 0.25], [0.1, -0.33]]) // prettier-ignore
    b.tube(Array.from({ length: 13 }, (_, i) => [x + Math.cos((i / 12) * TAU) * 0.095, 0.055, z + Math.sin((i / 12) * TAU) * 0.095]), 0.011, 4); // prettier-ignore
  b.pop();
  b.use(PA());
  /* what you can win sits on a shelf at the back */
  b.use(timber(), '#c8a46a').box(0, 1.74, -0.62, 2.5, 0.035, 0.26);
  for (const x of [-1, 1]) b.box(x, 1.6, -0.7, 0.05, 0.14, 0.12);
  for (let i = 0; i < 6; i++) {
    b.push()
      .t(-1.02 + i * 0.41, 1.775, -0.6)
      .ry([0.35, -0.2, PI + 0.4, 0, 0.1, -0.5][i]);
    b.use(cloth());
    if (i === 3) {
      /* the bear, who has been here longest */
      b.col('#8a5a34').sphere(0, 0.09, 0, 0.085, 0.1, 0.075, 9, 6);
      b.sphere(0, 0.23, 0.01, 0.07, 0.066, 0.062, 9, 6);
      for (const s of [1, -1]) b.sphere(s * 0.052, 0.285, 0, 0.026, 0.026, 0.018, 6, 4).sphere(s * 0.06, 0.035, 0.075, 0.032, 0.032, 0.05, 6, 4).sphere(s * 0.09, 0.115, 0.03, 0.025, 0.055, 0.03, 6, 4); // prettier-ignore
      b.col('#d8b48a').sphere(0, 0.21, 0.06, 0.03, 0.024, 0.024, 6, 4);
    } else {
      b.col('#1c2024').sphere(0, 0.085, 0, 0.15, 0.085, 0.088, 10, 6);
      b.sphere(-0.15, 0.1, 0, 0.05, 0.022, 0.04, 6, 4);
      b.sphere(0.115, 0.17, 0, 0.042, 0.07, 0.04, 7, 5).sphere(0.128, 0.235, 0, 0.056, 0.046, 0.045, 8, 6);
      b.bar(0.165, 0.236, 0, 0.262, 0.222, 0, 0.013, 5);
      b.col('#ece6d6').sphere(0.055, 0.062, 0, 0.1, 0.062, 0.078, 9, 6);
      b.cyl(0.115, 0.135, 0, 0.047, 0.045, 0.02, 8, { cap: false });
      /* the checkered back, in buttons */
      for (let k = 0; k < 6; k++) {
        const u = -0.09 + Math.floor(k / 2) * 0.055,
          v = k % 2 ? 0.034 : -0.034;
        b.sphere(u, 0.085 + 0.085 * Math.sqrt(1 - (u / 0.15) ** 2 - (v / 0.088) ** 2), v, 0.012, 0.007, 0.012, 5, 3);
      }
      b.col('#c0341f');
      for (const s of [1, -1]) b.sphere(0.143, 0.245, s * 0.041, 0.011, 0.011, 0.007, 5, 3);
    }
    b.pop();
  }
  w.mark('rings.toss', b.world(0, 0, 2.1).x, b.world(0, 0, 2.1).z, PI, 0.03);
};
const donuts: Goods = ({ b, w }) => {
  const ring = (x: number, y: number, z: number, c: string, r = 0.052) => {
    b.use(PA(), c);
    b.tube(Array.from({ length: 10 }, (_, i) => [x + Math.cos((i / 9) * TAU) * r, y, z + Math.sin((i / 9) * TAU) * r]), 0.028, 5, false); // prettier-ignore
  };
  for (const [x, c] of [
    [-0.85, '#c88a48'],
    [-0.1, '#e8d8c0'],
    [0.62, '#5a3222'],
  ] as [number, string][]) {
    // prettier-ignore
    b.use(iron(), '#a8aeab').box(x, Y, 0.6, 0.62, 0.02, 0.5, { r: 0.006 });
    for (let i = 0; i < 12; i++) ring(x - 0.21 + (i % 4) * 0.14, Y + 0.05, 0.44 + Math.floor(i / 4) * 0.15, c);
  }
  ring(1.12, Y + 0.05, 0.5, '#c88a48');
  b.use(mat('kraft'), '#d8b88c');
  for (let i = 0; i < 4; i++) b.box(1.05 + (i % 2) * 0.13, Y, 0.66 + Math.floor(i / 2) * 0.1, 0.1, 0.2, 0.06);
  (w.obj.steam ||= []).push(b.world(-0.85, Y + 0.1, 0.5));
  small(b, () => price(b, 'Plain|Sugar|Plain with sugar', 0, 0.62, 0.875, 0.7, 0.42));
};
const lanternStall: Goods = ({ b, G }, l) => {
  /* blank ones wait on the line, folded ones in a box, pots of paint, a jar of brushes */
  const face = cut('blanklantern', 90, 90, (g, a, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#d9782a');
    q.addColorStop(0.5, '#ffe0a8');
    q.addColorStop(1, '#c4581c');
    g.fillStyle = q;
    g.fillRect(0, 0, a, h);
  });
  G.panel(
    l,
    b,
    '#ffffff',
    1.5,
    (q) => {
      for (let i = 0; i < 5; i++) {
        const x = -1.0 + i * 0.5;
        q.push().t(x, 1.8 + 0.03 * Math.sin(i * 2), 0.35);
        for (let k = 0; k < 6; k++) {
          q.push().ry((k * PI) / 3);
          q.pic(0, 0, 0.12, 0.14, 0.27);
          q.pop();
        }
        q.pop();
      }
    },
    { cut: face, off: 0.16 },
  );
  b.use(wire(), '#1c1712').bar(-1.35, 2.0, 0.35, 1.35, 2.0, 0.35, 0.005, 3);
  for (let i = 0; i < 5; i++) b.bar(-1.0 + i * 0.5, 2.0, 0.35, -1.0 + i * 0.5, 1.94, 0.35, 0.004, 3);
  b.use(PA());
  ['#a8342c', '#23405e', '#2a2217', '#c8902a'].forEach((c, i) => {
    b.col('#d8d4c8').cyl(-0.85 + i * 0.16, Y, 0.7, 0.05, 0.05, 0.08, 9);
    b.col(c).cyl(-0.85 + i * 0.16, Y + 0.08, 0.7, 0.045, 0.045, 0.004, 9);
  });
  b.use(mat(null, { rough: 0.18, metal: 0.1, env: 1.6, key: 'bottle' }), '#a8c0b8').cyl(0.0, Y, 0.66, 0.045, 0.05, 0.12, 9);
  b.use(timber(), '#b89468');
  for (let i = 0; i < 5; i++) b.bar(0.0, Y + 0.02, 0.66, Math.sin(i * 1.7) * 0.07, Y + 0.3, 0.66 + Math.cos(i * 1.7) * 0.05, 0.006, 4);
  b.use(mat('kraft'), '#d8b88c').box(0.72, Y, 0.62, 0.5, 0.16, 0.42);
  small(b, () => price(b, 'One for a name.|Free for a name|nobody has written yet', 0, 0.62, 0.875, 0.86, 0.42));
};
const boats: Goods = ({ b, w, G }, l) => {
  /* a zinc tub with a little lake in it, and a fleet; each has a birthday candle for a lamp */
  const tub = (x: number, z: number, y: number) => {
    b.use(iron(), '#9aa4a2');
    b.lathe(x, y, z, [[0.5, 0], [0.62, 0.02], [0.68, 0.34], [0.72, 0.36], [0.7, 0.33], [0.64, 0.3], [0.001, 0.27]], 20); // prettier-ignore
    b.use(mat(null, { rough: 0.05, metal: 0.4, env: 1.6, key: 'glassdark' }), '#1c3440').cyl(x, y + 0.26, z, 0.655, 0.655, 0.02, 20);
    b.use(PA());
    const at: number[][] = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3,
        r = 0.2 + 0.25 * ((i * 0.37) % 1),
        X0 = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r;
      b.push()
        .t(X0, y + 0.285, Z)
        .ry(a * 2.1);
      b.col(['#f2ecdc', '#e8d8b0', '#c8d4dc'][i % 3]);
      for (const s of [1, -1]) {
        b.quad([-0.1, 0.05, s * 0.0], [0, 0, s * 0.035], [0, 0.045, s * 0.05], [-0.1, 0.05, 0]);
        b.quad([0, 0, s * 0.035], [0.1, 0.05, 0], [0.1, 0.05, 0], [0, 0.045, s * 0.05]);
        b.quad([0, 0.045, s * 0.05], [0, 0, s * 0.035], [-0.1, 0.05, 0], [-0.1, 0.05, 0]);
      }
      b.prism([[-0.045, 0.02], [0.045, 0.02], [0, 0.1]], -0.006, 0.006); // prettier-ignore
      b.pop();
      at.push([X0, y + 0.4, Z]);
    }
    G.panel(l, b, '#ffd28a', 6, (q) => at.forEach(([p, h, k]) => q.sphere(p, h, k, 0.01, 0.018, 0.01, 5, 4)));
  };
  const [tx, tz] = [2.15, 0.6],
    at = b.world(tx, 0, tz);
  tub(tx, tz, 0);
  w.phys.cyl(at.x, at.z, 0.72, -1, 0.42);
  b.use(PA());
  for (let i = 0; i < 7; i++) {
    b.push()
      .t(-1.0 + i * 0.32, Y, 0.62 + 0.06 * Math.sin(i * 2))
      .ry(i);
    b.col(['#f2ecdc', '#e8d8b0', '#c8d4dc'][i % 3]).prism([[-0.1, 0.05], [0, 0], [0.1, 0.05], [0.045, 0.045], [0, 0.1], [-0.045, 0.045]], -0.02, 0.02); // prettier-ignore
    b.pop();
  }
  b.use(mat('kraft'), '#e8e0c8').box(0.95, Y, 0.6, 0.3, 0.07, 0.42);
  w.obj.tub = b.world(tx, 0.3, tz);
  const p = b.world(tx, 0, tz + 1.0);
  w.mark('boats.tub', p.x, p.z, 0, 0.03);
};

// ---------------------------------------------------------------- four pictures for a quarter
function photobooth(T: Town) {
  const { w, b, G } = T;
  b.push().t(-25.7, 0.14, -19.72);
  b.use(PA(), '#3f5a6a');
  b.box(-0.55, 0, 0, 0.86, 2.0, 0.86, { r: 0.02 });
  b.box(0.45, 0, -0.41, 1.16, 2.0, 0.04);
  b.box(1.0, 0, 0, 0.05, 2.0, 0.86);
  b.box(0.45, 1.98, 0, 1.2, 0.05, 0.86);
  b.col('#c8d0d0').box(0.45, 0, 0, 1.1, 0.04, 0.82);
  b.solid(-0.55, 0, 0, 0.86, 2.0, 0.86);
  b.solid(0.45, 0, -0.41, 1.16, 2, 0.06);
  b.solid(1.0, 0, 0, 0.06, 2, 0.86);
  /* a stool that turns, and a curtain that never closes all the way */
  b.use(iron(), '#8a908c').cyl(0.62, 0.04, -0.05, 0.05, 0.04, 0.42, 8);
  b.use(PA(), '#7a2a24').cyl(0.62, 0.46, -0.05, 0.17, 0.17, 0.05, 12);
  b.use(cloth(), '#8c3a2c');
  b.surf(20, 4, (u, v) => {
    const x = 0.3 + u * 0.72;
    return [x, 0.62 + v * 1.36, 0.42 + 0.035 * Math.sin(u * 34) * (1.15 - v * 0.5)];
  });
  const l = w.light(0.3, 1.7, 0.7, '#ffe8c0', 9, 5, { tag: 'lantern', fl: 'tube' });
  const top = cut('photosign', 420, 90, (g, a, h) => {
      g.fillStyle = '#f7ecd0';
      g.fillRect(0, 0, a, h);
      g.fillStyle = '#a8342c';
      fit(g, 'Photos', a * 0.3, h / 2 + 2, a * 0.5, 66, F.cap);
      g.fillStyle = '#23405a';
      fit(g, '4 for 25¢', a * 0.76, h / 2 + 2, a * 0.4, 38, F.ov, 800);
    }),
    strip = cut('photostrips', 220, 260, (g, a, h) => {
      g.fillStyle = '#23303a';
      g.fillRect(0, 0, a, h);
      const r = rng(4);
      for (let s = 0; s < 4; s++)
        for (let i = 0; i < 4; i++) {
          const x = 10 + s * 52,
            y = 8 + i * 62;
          g.fillStyle = '#ece6d8';
          g.fillRect(x - 3, y - 3, 48, 62);
          g.fillStyle = '#8a8478';
          g.fillRect(x, y, 42, 54);
          /* two heads that will not hold still, one that will */
          for (let k = 0; k < (s === 2 ? 1 : 2); k++) {
            g.fillStyle = r.pick(['#d8ccb8', '#c8b8a0', '#a89880']);
            const X0 = x + 13 + k * 16 + r.r(-4, 4),
              y0 = y + 24 + r.r(-6, 6);
            g.beginPath();
            g.ellipse(X0, y0, 8, 10, r.r(-0.4, 0.4), 0, 7);
            g.fill();
            g.fillStyle = r.pick(['#3a322a', '#6a5238', '#22201e']);
            g.beginPath();
            g.ellipse(X0, y0 - 6, 9, 7, 0, 0, 7);
            g.fill();
          }
        }
    });
  b.use(PA(), '#c8402c').box(0.2, 2.03, 0.3, 2.3, 0.36, 0.24, { r: 0.02 });
  G.panel(l, b, '#ffffff', 1.35, (q) => q.pic(0.2, 2.21, 0.426, 1.6, 0.32), { cut: top });
  G.panel(l, b, '#fff4d8', 1.4, (q) => q.pic(-0.1, 1.35, 0.44, 0.02, 0.9), {});
  stick(b, strip, -0.55, 1.25, 0.436, 0.62, 0.72);
  G.halo(l, [0.2, 2.2, 0.6], 2.6, '#ffd8a0', 0.4).pool(l, [0.2, 0.02, 0.9], 3.6, '#ffc880', 0.25);
  b.use(iron(), '#c9cfcc').box(-0.18, 1.0, 0.435, 0.1, 0.16, 0.02);
  b.use(PA(), '#101614').box(-0.18, 1.07, 0.447, 0.012, 0.05, 0.004);
  b.col('#1c1f20').box(-0.8, 0.62, 0.435, 0.12, 0.22, 0.03);
  small(b, () => price(b, 'Look at the light.|Not at each other.', -0.55, 0.42, 0.436, 0.5, 0.2, '#f6ecd2', '#23405a'));
  w.obj.photobooth = b.world(0.6, 1.0, 0);
  w.obj.photoslot = b.world(-0.18, 1.07, 0.45);
  b.pop();
  w.mark('photobooth', -25.4, -18.6, PI, 0.14).mark('photobooth.in', -25.08, -19.5, 0, 0.18);
}

// ---------------------------------------------------------------- the film
/** 1951, on two bedsheets. A cart, a projector, chairs from the church. `w.obj.film` has the pictures: `.show(k)`, `.run` */
function film(T: Town) {
  const { w, b, G } = T,
    X0 = 50.6,
    Z = -20.86;
  b.use(cloth(), '#e8e4d8');
  b.quad([X0 - 2.5, 1.55, Z], [X0 + 2.5, 1.5, Z], [X0 + 2.5, 5.0, Z - 0.02], [X0 - 2.5, 5.05, Z - 0.02]);
  b.use(wire(), '#1c1712').bar(X0 - 2.7, 5.08, Z, X0 + 2.7, 5.03, Z, 0.012, 4);
  const t = paint('film51', 1024, 384, (g, W, H) => {
    const w4 = W / 4,
      r = rng(51);
    for (let k = 0; k < 4; k++) {
      g.save();
      g.beginPath();
      g.rect(k * w4, 0, w4, H);
      g.clip();
      g.translate(k * w4, 0);
      const q = g.createLinearGradient(0, 0, 0, H);
      q.addColorStop(0, '#e8dcc0');
      q.addColorStop(0.6, '#b8a888');
      q.addColorStop(1, '#6a5c48');
      g.fillStyle = q;
      g.fillRect(0, 0, w4, H);
      g.fillStyle = '#4a3e30';
      if (k === 0) {
        /* a street going down to a river */
        for (let i = 0; i < 5; i++) {
          const x = i * 56 - 10,
            h = 70 + (i % 2) * 34;
          g.fillRect(x, 230 - h, 48, h + 20);
          g.beginPath();
          g.moveTo(x - 6, 232 - h);
          g.lineTo(x + 24, 200 - h);
          g.lineTo(x + 54, 232 - h);
          g.fill();
          g.fillStyle = '#d8ccb0';
          g.fillRect(x + 12, 250 - h, 9, 13);
          g.fillRect(x + 28, 250 - h, 9, 13);
          g.fillStyle = '#4a3e30';
        }
      } else if (k === 1) {
        /* the church, with a bell in it */
        g.fillRect(96, 130, 64, 160);
        g.fillRect(40, 220, 60, 70);
        g.beginPath();
        g.moveTo(90, 132);
        g.lineTo(128, 40);
        g.lineTo(166, 132);
        g.fill();
        g.fillStyle = '#e8dcc0';
        g.fillRect(114, 146, 28, 34);
        g.fillStyle = '#4a3e30';
        g.beginPath();
        g.arc(128, 162, 9, PI, 0);
        g.fill();
        g.fillRect(117, 162, 22, 6);
      } else {
        /* somebody waves, and somebody small, and a dog walks through */
        for (const [x, y, s] of k === 2
          ? [
              [90, 190, 1.2],
              [150, 206, 0.95],
              [196, 226, 0.7],
            ]
          : [[128, 176, 1.7]]) {
          // prettier-ignore
          g.beginPath();
          g.ellipse(x, y, 17 * s, 20 * s, 0, 0, 7);
          g.fill();
          g.fillRect(x - 21 * s, y + 18 * s, 42 * s, 90 * s);
          g.save();
          g.translate(x + 16 * s, y + 30 * s);
          g.rotate(-2.5 + 0.4 * Math.sin(x));
          g.fillRect(-6 * s, 0, 12 * s, 62 * s);
          g.restore();
        }
      }
      g.fillStyle = 'rgba(30,20,10,.55)';
      for (let i = 0; i < 26; i++) g.fillRect(r() * w4, r() * H, r.r(0.6, 1.6), r.r(4, 60));
      const v = g.createRadialGradient(w4 / 2, H / 2, 60, w4 / 2, H / 2, 230);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(20,12,4,.8)');
      g.fillStyle = v;
      g.fillRect(0, 0, w4, H);
      g.restore();
    }
  });
  const tex = t.clone();
  tex.repeat.set(0.25, 1);
  tex.needsUpdate = true;
  const m = glow('#ffe8c4', 1.05, { map: tex }),
    pic = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3.05), m),
    base = m.color.clone(),
    l = w.light(X0, 3.2, Z + 1.6, '#ffe8c4', 9, 8, { tag: 'lantern', fl: 'tv' });
  pic.position.set(X0, 3.28, Z + 0.03);
  w.scene.add(pic);
  w.disposables.push(tex);
  const F0 = {
    run: true,
    k: 0,
    mesh: pic,
    light: l,
    show(k: number) {
      this.k = k;
      tex.offset.x = (k % 4) * 0.25;
    },
  };
  w.obj.film = F0;
  let at = 0;
  w.ups.push((dt, time) => {
    pic.visible = l.on;
    if (!l.on) return;
    if (F0.run && (at += dt) > 3.4) {
      at = 0;
      F0.show(F0.k + 1);
    }
    /* it jumps a little, as it did then */
    pic.position.y = 3.28 + (Math.sin(time * 47) > 0.86 ? 0.02 : 0);
    m.color.copy(base).multiplyScalar(0.86 + 0.14 * Math.sin(time * 61) * Math.sin(time * 17));
  });
  /* the projector on a tea cart, a can of film, an extension cord that somebody has to hold */
  b.push().t(X0, 0.03, -14.35).ry(PI);
  b.use(iron(), '#8a908c');
  for (const s of [1, -1]) for (const q of [1, -1]) b.cyl(s * 0.35, 0.05, q * 0.22, 0.018, 0.018, 0.85, 6);
  b.use(timber(), '#8a5a34');
  b.box(0, 0.88, 0, 0.82, 0.03, 0.54);
  b.box(0, 0.3, 0, 0.8, 0.03, 0.5);
  b.solid(0, 0, 0, 0.85, 1.2, 0.56, { nocam: true });
  b.use(PA(), '#4a5450');
  b.box(0, 0.91, -0.02, 0.24, 0.32, 0.36, { r: 0.02 });
  b.push()
    .t(0, 1.12, 0.2)
    .rx(PI / 2);
  b.col('#1c1f20').cyl(0, 0, 0, 0.045, 0.05, 0.12, 10);
  b.pop();
  for (const [y, z] of [
    [1.42, 0.12],
    [1.36, -0.22],
  ]) {
    // prettier-ignore
    b.push().t(0.14, y, z).rz(PI / 2);
    b.use(iron(), '#9aa09c').cyl(0, -0.02, 0, 0.17, 0.17, 0.035, 18);
    b.use(PA(), '#2a241e').cyl(0, -0.025, 0, 0.13, 0.13, 0.045, 16);
    b.pop();
  }
  G.panel(l, b, '#fff4dc', 5, (q) => q.sphere(0, 1.12, 0.325, 0.035, 0.035, 0.012, 8, 5), { off: 0.03 });
  G.halo(l, b.world(0, 1.12, 0.36), 0.9, '#ffe8c0', 0.7);
  b.pop();
  w.obj.projector = V(X0, 1.12, -14.7);
  w.mark('projector.keep', X0 + 0.75, -14.1, PI, 0.03).mark('projector.plug', X0 - 1.3, -14.4, PI, 0.03);
  /* chairs, not quite in a row */
  const r = rng(6);
  for (let i = 0; i < 8; i++) {
    const x = X0 - 2.2 + (i % 4) * 1.35 + (i % 4 > 1 ? 0.5 : 0),
      z = -16.2 + Math.floor(i / 4) * 0.0;
    if (i > 3) break;
    b.push()
      .t(x, 0.03, z)
      .ry(PI + r.r(-0.2, 0.2));
    b.use(iron(), '#6a5a4a');
    b.box(0, 0.42, 0, 0.42, 0.025, 0.4, { r: 0.005 });
    for (const s of [1, -1]) {
      b.bar(s * 0.19, 0, 0.2, s * 0.19, 0.44, -0.12, 0.012, 4);
      b.bar(s * 0.19, 0, -0.24, s * 0.19, 0.86, -0.2, 0.012, 4);
    }
    b.box(0, 0.66, -0.21, 0.4, 0.2, 0.02, { r: 0.005 });
    b.solid(0, 0, 0, 0.42, 0.5, 0.42, { nocam: true });
    const p = b.world(0, 0, 0);
    w.mark('film.chair' + (i + 1), p.x, p.z, PI, 0.03);
    b.pop();
  }
}

// ---------------------------------------------------------------- the stage
function stage(T: Town) {
  const { w, b, G, cl } = T,
    top = 0.83;
  b.push()
    .t(68, 0.03, -12)
    .ry(-PI / 2);
  const l = w.light(0, 3.6, 1.9, '#ffd090', 32, 12, { tag: 'lantern' });
  b.use(mat('plank'), '#8a7a62');
  b.box(0, 0.66, 0, 7, 0.14, 4.4);
  b.use(timber(), '#6a5a48');
  for (let i = 0; i < 18; i++) b.box(-3.4 + i * 0.4, 0, 2.17, 0.36, 0.66, 0.03, { rot: true });
  b.solid(0, 0, 0, 7, 0.8, 4.4);
  /* two steps, at the end that is nearer to the curb */
  b.use(timber(), '#a8885c');
  b.box(2.6, 0, 2.95, 1.3, 0.28, 0.36);
  b.box(2.6, 0, 2.6, 1.3, 0.54, 0.4);
  const p = b.world(2.6, 0, 2.72),
    e = b.M.elements;
  w.phys.ramp(p.x, p.z, 1.3, 1.1, top, 0.03, Math.atan2(-e[2], e[0]));
  b.use(cloth(), '#7a2a24');
  b.surf(40, 3, (u, v) => [-3.4 + u * 6.8, 0.8 + v * 3.2, -2.05 + 0.07 * Math.sin(u * 70)]);
  b.solid(0, 0.8, -2.1, 7, 3.2, 0.1, { nocam: true });
  /* posts, a beam, bulbs, and a swag of cloth in the colors of whatever was left over from July */
  b.use(timber(), '#5a4a38');
  for (const s of [1, -1]) for (const z of [-2.05, 2.05]) b.box(s * 3.4, 0.6, z, 0.12, 3.9, 0.12, { rot: true });
  b.box(0, 4.42, 2.05, 7.0, 0.14, 0.14);
  b.box(0, 4.42, -2.05, 7.0, 0.14, 0.14);
  for (const s of [1, -1]) b.box(s * 3.4, 4.42, 0, 0.12, 0.12, 4.1);
  board(b, 0, 4.85, 2.12, 6.2, 0.72, '35 Years of Marrow', { bg: '#efe2c4', fg: '#8c2f24', font: F.cap, frame: '#8c2f24' });
  G.panel(l, b, '#ffd28a', 6, (q) => {
    for (let i = 0; i < 20; i++) q.sphere(-3.35 + i * 0.353, 4.36, 2.14, 0.04, 0.05, 0.04, 5, 3);
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) q.sphere(s * 3.48, 1.1 + i * 0.42, 2.1, 0.035, 0.045, 0.035, 5, 3);
  }, { off: 0.12 }); // prettier-ignore
  G.halo(l, [0, 3.8, 1.6], 8, '#ffb060', 0.3).pool(l, [0, 0.8, 0.2], 6, '#ffb868', 0.3).pool(l, [0, 0.05, 3.6], 7, '#ffa850', 0.3);
  for (let i = 0; i < 5; i++) {
    const x0 = -3.4 + i * 1.36,
      q = (x: number, y: number) => b.world(x, y, 2.24);
    cl.add([q(x0, 0.36), q(x0 + 1.36, 0.36), q(x0 + 1.36, 0.8), q(x0, 0.8)], null, { tint: i % 2 ? '#e8dcc0' : '#8c2f24', nu: 6, nv: 2, free: (_, v) => 0.05 * (1 - v), sag: 0.13 }); // prettier-ignore
  }
  /* a microphone, two boxes that hum, a stool for an accordion, a jug of water for the mayor */
  b.use(iron(), '#8a908c').cyl(0, 0.8, 1.35, 0.13, 0.14, 0.03, 12);
  b.cyl(0, 0.83, 1.35, 0.012, 0.012, 1.32, 6);
  b.use(PA(), '#23262a').sphere(0, 2.19, 1.38, 0.035, 0.05, 0.035, 8, 6);
  for (const s of [1, -1]) {
    b.use(PA(), '#2a2826').box(s * 2.85, 0.8, 1.45, 0.62, 1.05, 0.44, { r: 0.02 });
    b.col('#4a443c').box(s * 2.85, 0.88, 1.675, 0.54, 0.9, 0.01);
  }
  b.use(timber(), '#8a5a34').cyl(-1.5, 0.8, 0.5, 0.19, 0.19, 0.05, 12);
  b.box(-1.5, 1.22, 0.5, 0.38, 0.05, 0.38, { r: 0.02 });
  for (const s of [1, -1]) for (const q of [1, -1]) b.bar(-1.5 + s * 0.15, 0.8, 0.5 + q * 0.15, -1.5 + s * 0.11, 1.24, 0.5 + q * 0.11, 0.016, 4);
  w.obj.mic = b.world(0, 2.2, 1.4);
  const m = b.world(0, 0, 0.95),
    a = b.world(-1.5, 0, 0.5),
    s0 = b.world(2.6, 0, 3.7);
  b.pop();
  w.mark('stage.mic', m.x, m.z, -PI / 2, top)
    .mark('stage.stool', a.x, a.z, -PI / 2, top)
    .mark('stage.steps', s0.x, s0.z, PI / 2, 0.03);
  /* bales to sit on, for whoever came early */
  b.use(mat('grass'), '#d8b868');
  for (const [x, z, yaw] of [
    [61.6, -14.9, 0.1],
    [61.9, -9.2, -0.15],
    [60.0, -8.6, 0.05],
  ]) {
    // prettier-ignore
    b.push().t(x, 0.03, z).ry(yaw);
    b.box(0, 0, 0, 0.46, 0.42, 1.1, { r: 0.05 });
    b.solid(0, 0, 0, 0.46, 0.42, 1.1, { nocam: true });
    b.pop();
  }
  w.mark('bale1', 61.6, -14.9, PI / 2, 0.03).mark('bale2', 61.9, -9.2, PI / 2, 0.03);
  /* the great pumpkin weighing. A platform scale, a blanket, and a list nobody disputes */
  b.push().t(65.2, 0.14, -18.3).ry(-0.15);
  b.use(cloth(), '#7a3a34').box(-1.3, 0, 0, 1.8, 0.012, 1.4);
  b.use(cloth(), '#c8b890').box(-1.3, 0.004, 0, 1.5, 0.012, 1.1);
  [
    [-1.9, 0.3, 0.27],
    [-1.3, 0.25, 0.36],
    [-0.75, 0.35, 0.2],
    [-1.6, -0.25, 0.17],
    [-1.0, -0.3, 0.22],
  ].forEach(([x, z, r]) => X.pumpkin(b, x, 0.01, z, r));
  b.use(iron(), '#4a5a52').box(0.35, 0, 0, 0.62, 0.14, 0.8, { r: 0.01 });
  b.box(0.35, 0.14, -0.36, 0.1, 1.2, 0.08);
  b.box(0.35, 1.32, -0.34, 0.66, 0.07, 0.05);
  b.use(PA(), '#c8a24a').box(0.2, 1.3, -0.31, 0.07, 0.11, 0.05);
  b.use(iron(), '#23282a').cyl(0.66, 1.08, -0.34, 0.05, 0.05, 0.2, 8);
  X.pumpkin(b, 0.35, 0.14, 0.05, 0.31);
  small(b, () => price(b, 'Heaviest pumpkin|M. Kivela judges.|M. Kivela wins.', 0.35, 1.56, -0.34, 0.76, 0.34));
  b.solid(0.35, 0, 0, 0.62, 1.2, 0.9, { nocam: true });
  b.solid(-1.3, 0, 0, 1.7, 0.3, 1.2, { nocam: true });
  b.pop();
  w.obj.scales = V(65.5, 1.4, -18.6);
  w.mark('scales.keep', 66.5, -18.4, -0.4, 0.14).mark('scales', 64.6, -17.0, PI - 0.2, 0.14);
}

// ---------------------------------------------------------------- warm things
function warmth(T: Town) {
  const { w, b, G } = T;
  /* oil drums with birch in them */
  for (const [i, x, z] of [
    [1, -36.2, -8.1],
    [2, 23.6, -16.2],
    [3, 44.6, -8.0],
  ]) {
    b.use(iron(), '#6a4030');
    b.lathe(x, 0.03, z, [[0.27, 0], [0.29, 0.02], [0.28, 0.28], [0.295, 0.3], [0.28, 0.32], [0.28, 0.62], [0.295, 0.64], [0.28, 0.84], [0.25, 0.83], [0.24, 0.6], [0.001, 0.58]], 14); // prettier-ignore
    b.solid(x, 0, z, 0.6, 0.9, 0.6, { nocam: true });
    b.use(mat('birch'));
    for (let k = 0; k < 4; k++)
      b.bar(
        x + Math.sin(k * 1.7) * 0.14,
        0.62,
        z + Math.cos(k * 1.7) * 0.14,
        x - Math.sin(k * 1.7) * 0.2,
        1.12,
        z - Math.cos(k * 1.7) * 0.2,
        0.04,
        6,
      );
    const l = w.light(x, 1.3, z, '#ff8a3c', 20, 8, { tag: 'lantern', fl: 'fire', pri: 0.95 });
    G.panel(l, b, '#ff9a3c', 3.2, (q) => {
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9;
        q.cyl(x + Math.sin(a) * 0.11 * (k % 3), 0.7, z + Math.cos(a) * 0.11 * (k % 3), 0.07 - 0.006 * k, 0.004, 0.36 + 0.07 * ((k * 5) % 4), 6);
      }
    });
    G.halo(l, [x, 1.05, z], 3.4, '#ff7a30', 0.7).pool(l, [x, 0.06, z], 5.5, '#ff8a3c', 0.34);
    w.mark('fire' + i, x, z + (z < -12 ? 1.1 : -1.1), z < -12 ? PI : 0, 0.03);
    (w.obj.fires ||= []).push(l);
  }
  /* corn tied to the lamp posts, pumpkins under it */
  const stalks = (x: number, z: number) => {
    b.use(mat('grass'), '#c8a868');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      b.bar(x + Math.cos(a) * 0.3, 0.14, z + Math.sin(a) * 0.3, x + Math.cos(a) * 0.09, 1.25, z + Math.sin(a) * 0.09, 0.022, 4);
      b.bar(x + Math.cos(a) * 0.09, 1.25, z + Math.sin(a) * 0.09, x + Math.cos(a) * 0.3, 1.95, z + Math.sin(a) * 0.3, 0.014, 4);
    }
    b.use(cloth(), '#a8402c').cyl(x, 1.16, z, 0.13, 0.13, 0.14, 9, { cap: false });
    X.pumpkin(b, x + 0.42, 0.14, z + (z < -12 ? -0.28 : 0.28), 0.19);
    X.pumpkin(b, x - 0.4, 0.14, z + (z < -12 ? -0.2 : 0.2), 0.14);
  };
  LAMPS.forEach((x, i) => i % 9 && stalks(x, KERB[-1]));
  bottles(b, -38.9, 0.03, -15.6, 3, 71);
}
